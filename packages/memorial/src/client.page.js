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
      IconChevronLeftOutlineRegular, IconCloseOutlineRegular, IconCodeOutlineRegular,
      IconEditOutlineRegular, IconEllipsisOutlineRegular,
      IconEyeOffOutlineRegular, IconEyeOutlineRegular, IconFilesDiffOutlineRegular,
      IconNewChatOutlineRegular, IconPaperPlaneOutlineRegular, IconPaperclipOutlineRegular,
      IconPinOutlineRegular, IconPlanOutlineRegular,
      IconQuestionOutlineRegular, IconRefreshOutlineRegular, IconRightUpOutlineRegular,
      IconSearchOutlineRegular, IconSparkleRegular, IconTrashOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'memorial-page'

    const EN = {
      inboxTitle: 'Memorials',
      refresh: 'Refresh',
      searchPh: 'Search memorials…',
      filterLabel: 'Filter memorials',
      fAll: 'All',
      fPending: 'Pending',
      fDecision: 'Decision',
      fDone: 'Done',
      emptyInboxTitle: 'No Memorials Yet',
      emptyInboxDesc: 'Generate a clean Markdown brief from any conversation or let an agent publish via memorial_submit.',
      emptyFilter: 'No memorials match this filter.',
      emptySessionTitle: 'No Memorial for This Session Yet',
      emptySessionDesc: 'Generate a scannable Markdown brief with inline charts in the background, or collect existing plans and deliverables with zero tokens.',
      generateBtn: 'Generate Memorial',
      updateBtn: 'Update',
      generating: 'Generating…',
      cancelGen: 'Cancel',
      genCustomItem: 'Choose model or prompt…',
      collectBtn: 'Collect Artifacts',
      collecting: 'Collecting…',
      openInbox: 'All Memorials',
      backToList: 'Back',
      openChat: 'Chat',
      moreActions: 'More actions',
      copyMd: 'Copy Markdown',
      copied: 'Markdown copied',
      copyFailed: 'Could not copy',
      addFileBtn: 'Attach File…',
      recollectItem: 'Re-collect session artifacts',
      deleteMemorial: 'Delete Memorial',
      deleteConfirmTitle: 'Delete this Memorial?',
      deleteConfirmBody: 'Removes the stored memorial and annotations. Original chat and files stay untouched.',
      deleteBtn: 'Delete',
      cancel: 'Cancel',
      save: 'Save',
      add: 'Add',
      close: 'Close',
      done: 'Done',
      statusNeedsDecision: 'Decision',
      statusUnread: 'Unread',
      statusDone: 'Reviewed',
      rtRunning: 'Running',
      rtAttention: 'Needs attention',
      rtIdle: 'Idle',
      rtUnlinked: 'Standalone',
      versionSwitchLabel: 'v{v}',
      newVersionBanner: 'New revision v{latest} arrived while viewing v{viewed}.',
      switchToLatest: 'View v{latest}',
      tabsLabel: 'Document and attached artifacts',
      tabBrief: 'Brief',
      toolRead: 'Read / Select (V)',
      toolFreehand: 'Freehand Pen (P)',
      toolRect: 'Box Region (R)',
      toolEllipse: 'Circle (O)',
      toolArrow: 'Arrow (A)',
      toolPin: 'Pin Note (T)',
      toolUndo: 'Undo last mark',
      toolHideLayer: 'Hide annotations layer',
      toolShowLayer: 'Show annotations layer',
      colorVermilion: 'Vermilion ink',
      colorAmber: 'Amber highlight',
      colorBlue: 'Blue ink',
      annotateSelection: 'Annotate selection',
      notePh: 'Add a quick note (optional for drawings)…',
      intentFix: 'Fix',
      intentSpec: 'Spec',
      intentEvidence: 'Proof',
      intentQuestion: 'Ask',
      annStateDraft: 'Draft',
      annStateSent: 'Sent',
      annRequeue: 'Requeue',
      annDelete: 'Delete',
      annJump: 'Locate',
      trayToggle: 'Notes ({n})',
      trayClear: 'Clear drafts',
      traySentTitle: 'Sent ({n})',
      trayEmpty: 'Draw directly on the document or select text to add annotations.',
      trayEnableLabel: 'Include {id}',
      replyPh: 'Add a note or send directly with annotations (Enter to send)…',
      sendRevise: 'Send Revision',
      sendAsk: 'Ask Only',
      sendSideChat: 'Side Chat',
      sending: 'Sending…',
      queueHint: 'Session is active; message will queue cleanly.',
      needFeedback: 'Draw an annotation, select an option, or type a message first.',
      sentToast: 'Sent to conversation',
      viewInChat: 'View in chat',
      markReviewed: 'Mark Reviewed',
      reopenReview: 'Reopen',
      approvedToast: 'Marked as reviewed',
      reopenedToast: 'Reopened for review',
      collectedToast: 'Collected session artifacts',
      generatedToast: 'Updated to v{v} ({model})',
      chartSource: 'Source',
      chartPreview: 'Chart',
      chartParseErr: 'Could not render chart JSON',
      decisionTitle: 'Decision',
      decisionLocalHint: 'Select preference, then send back when ready',
      decisionRecommended: 'Recommended',
      addFileTitle: 'Attach Workspace File',
      addFilePathLabel: 'File path (workspace-relative or absolute)',
      addFilePathPh: 'e.g. docs/spec.md or .dsh/canvases/demo.canvas.tsx',
      addFileLabelLabel: 'Display label (optional)',
      addFileLabelPh: 'Defaults to file name',
      addFilePathReq: 'Enter a file path.',
      artifactLoading: 'Loading file…',
      artifactError: 'Could not load file',
      artifactTruncated: 'Truncated at 256 KB',
      artifactBinary: 'Binary file ({size}). Open in DSH right sidebar.',
      openInSidebar: 'Open in Sidebar',
      openCanvasInSidebar: 'Open Canvas',
      openDiffInSidebar: 'Open Native Diff',
      diffCardDesc: 'View file-level diffs in DSH native Changes Review.',
      diffFilesCount: '{n} files',
      removeAttachment: 'Remove attachment',
      genModalTitle: 'Generate with Custom Model or Prompt',
      genModelLabel: 'Model',
      genEffortLabel: 'Reasoning Effort',
      genPromptLabel: 'Prompt Override (optional for this run)',
      genPromptPh: 'Leave blank to use saved settings or built-in default…',
      genConfirm: 'Start Generating',
      modelFollowSession: 'Auto (default LLM)',
      effortDefault: 'Model default',
      modelMissing: '(unavailable)',
      settingsTitle: 'Memorial Generator',
      settingsDesc: 'Pick a dedicated model and custom prompt for generating Memorial briefs. Custom prompts also apply to the memorial skill.',
      settingsModelLabel: 'Default Generator Model',
      settingsEffortLabel: 'Reasoning Effort',
      settingsPromptLabel: 'Custom Memorial Prompt',
      settingsPromptPh: 'Leave empty to use the built-in Markdown + charts prompt…',
      settingsPromptNote: 'Applies to both background generation and the memorial skill.',
      settingsLoadDefault: 'Load Default',
      settingsClearPrompt: 'Reset to Built-In',
      settingsSaved: 'Saved.',
      settingsSaving: 'Saving…',
      settingsLoading: 'Loading…',
      settingsPartial: 'Some providers failed to load models.',
      copyCode: 'Copy',
      copiedCode: 'Copied',
      justNow: 'just now',
      minsAgo: '{n}m',
      hoursAgo: '{n}h',
      daysAgo: '{n}d',
      draftCountTag: '{n}',
      lastDispatchLabel: 'Sent: {summary}',
    }

    const ZH = {
      inboxTitle: '奏折箱',
      refresh: '刷新',
      searchPh: '搜索奏折…',
      filterLabel: '筛选奏折状态',
      fAll: '全部',
      fPending: '待阅',
      fDecision: '待批示',
      fDone: '已阅',
      emptyInboxTitle: '暂无奏折',
      emptyInboxDesc: '在任意会话中一键生成带图表的 Markdown 奏折，或由 Agent 调用 memorial_submit 呈报。',
      emptyFilter: '当前筛选下无奏折。',
      emptySessionTitle: '本会话暂无奏折',
      emptySessionDesc: '点一下即可在后台生成清爽的 Markdown + 图表奏折（不卡界面、不污染对话），或零 Token 收纳已有计划与产物。',
      generateBtn: '生成奏折',
      updateBtn: '更新奏折',
      generating: '生成中…',
      cancelGen: '取消',
      genCustomItem: '选择模型或自定义提示词…',
      collectBtn: '收纳已有产物',
      collecting: '收纳中…',
      openInbox: '全部奏折',
      backToList: '返回',
      openChat: '对话',
      moreActions: '更多操作',
      copyMd: '复制 Markdown',
      copied: '已复制 Markdown',
      copyFailed: '复制失败',
      addFileBtn: '关联文件…',
      recollectItem: '重新收纳本会话产物',
      deleteMemorial: '删除奏折',
      deleteConfirmTitle: '删除此份奏折？',
      deleteConfirmBody: '仅删除已存奏折与标注，不影响原对话与工作区文件。',
      deleteBtn: '删除',
      cancel: '取消',
      save: '保存',
      add: '添加',
      close: '关闭',
      done: '完成',
      statusNeedsDecision: '待批示',
      statusUnread: '未阅',
      statusDone: '已阅',
      rtRunning: '运行中',
      rtAttention: '待处理',
      rtIdle: '空闲',
      rtUnlinked: '独立',
      versionSwitchLabel: 'v{v}',
      newVersionBanner: '新版本 v{latest} 已呈递（当前正看 v{viewed}）。',
      switchToLatest: '查看 v{latest}',
      tabsLabel: '文档与关联产物',
      tabBrief: '正文',
      toolRead: '阅读 / 划词 (V)',
      toolFreehand: '自由红笔 (P)',
      toolRect: '画框 (R)',
      toolEllipse: '画圈 (O)',
      toolArrow: '箭头 (A)',
      toolPin: '图钉便签 (T)',
      toolUndo: '撤销上一笔',
      toolHideLayer: '隐藏批注层',
      toolShowLayer: '显示批注层',
      colorVermilion: '朱红',
      colorAmber: '琥珀黄',
      colorBlue: '标蓝',
      annotateSelection: '划词朱批',
      notePh: '写一句批示（纯画图可留空直接回车）…',
      intentFix: '修',
      intentSpec: '改需求',
      intentEvidence: '补证',
      intentQuestion: '追问',
      annStateDraft: '待发',
      annStateSent: '已发',
      annRequeue: '重发',
      annDelete: '删除',
      annJump: '定位',
      trayToggle: '朱批 ({n})',
      trayClear: '清空待发',
      traySentTitle: '已发 ({n})',
      trayEmpty: '可直接在文档或图表上自由画圈、框选、拉箭头，或划选文字批注。',
      trayEnableLabel: '包含 {id}',
      replyPh: '直接输入批示或留空按朱批发回（Enter 发送）…',
      sendRevise: '发回修改',
      sendAsk: '仅追问',
      sendSideChat: '侧聊',
      sending: '发送中…',
      queueHint: '原会话正在运行，发送后会自动排队处理。',
      needFeedback: '请先画标注、选择方案或输入批示内容。',
      sentToast: '已发回对话（对话中可点击胶囊跳回本页）',
      viewInChat: '去对话查看',
      markReviewed: '阅毕',
      reopenReview: '重新待阅',
      approvedToast: '已标为阅毕',
      reopenedToast: '已重新标为待阅',
      collectedToast: '已收纳本会话产物',
      generatedToast: '已更新到 v{v}（{model}）',
      chartSource: '源码',
      chartPreview: '图表',
      chartParseErr: '无法解析图表 JSON',
      decisionTitle: '需要拍板',
      decisionLocalHint: '点选偏好后，从底部一步发回即可',
      decisionRecommended: '推荐',
      addFileTitle: '关联工作区文件',
      addFilePathLabel: '文件路径（相对工作区或绝对路径）',
      addFilePathPh: '例如 docs/spec.md 或 .dsh/canvases/demo.canvas.tsx',
      addFileLabelLabel: '显示名称（可选）',
      addFileLabelPh: '默认使用文件名',
      addFilePathReq: '请输入文件路径。',
      artifactLoading: '正在加载文件…',
      artifactError: '加载文件失败',
      artifactTruncated: '超过 256 KB，已截断预览',
      artifactBinary: '二进制文件（{size}），请在右侧栏查看。',
      openInSidebar: '右侧栏打开',
      openCanvasInSidebar: '打开画布',
      openDiffInSidebar: '打开原生 Diff',
      diffCardDesc: '在 DSH 原生变更审阅页中查看完整文件 Diff。',
      diffFilesCount: '{n} 个文件',
      removeAttachment: '移除附件',
      genModalTitle: '指定模型或自定义提示词生成',
      genModelLabel: '模型',
      genEffortLabel: '推理强度',
      genPromptLabel: '本次临时提示词覆盖（可选）',
      genPromptPh: '留空则沿用设置中的提示词或内置默认…',
      genConfirm: '开始生成',
      modelFollowSession: '自动（默认模型）',
      effortDefault: '模型默认',
      modelMissing: '（不可用）',
      settingsTitle: '奏折生成设置',
      settingsDesc: '单独指定生成奏折所使用的模型与自定义提示词。自定义提示词会同时生效于主会话的 memorial 技能。',
      settingsModelLabel: '默认生成模型',
      settingsEffortLabel: '推理强度',
      settingsPromptLabel: '自定义奏折提示词',
      settingsPromptPh: '留空则使用内置的 Markdown + 图表提示词…',
      settingsPromptNote: '留空时使用内置默认模板，保存后同时作用于后台生成与 memorial 技能。',
      settingsLoadDefault: '填入默认',
      settingsClearPrompt: '恢复内置默认',
      settingsSaved: '已保存。',
      settingsSaving: '保存中…',
      settingsLoading: '加载中…',
      settingsPartial: '部分 provider 加载模型列表失败。',
      copyCode: '复制',
      copiedCode: '已复制',
      justNow: '刚刚',
      minsAgo: '{n}分钟',
      hoursAgo: '{n}小时',
      daysAgo: '{n}天',
      draftCountTag: '{n}',
      lastDispatchLabel: '已发回：{summary}',
    }

    const INTENTS = ['fix', 'spec', 'evidence', 'question']
    const SHAPE_COLORS = ['vermilion', 'amber', 'blue']
    const COLOR_CSS = {
      vermilion: 'var(--dsw-alias-state-error-primary)',
      amber: 'var(--dsw-alias-state-warn-primary)',
      blue: 'var(--dsw-alias-state-business-primary)',
    }
    const CHART_PALETTE = [
      'var(--dsw-alias-state-business-primary)',
      'var(--dsw-alias-state-success-primary)',
      'var(--dsw-alias-state-warn-primary)',
      'var(--dsw-alias-state-error-primary)',
      'var(--dsw-alias-label-secondary)',
    ]

    const tf = (t, key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), t(key))
    const isImeComposing = e => Boolean(e?.isComposing || e?.nativeEvent?.isComposing || e?.keyCode === 229)

    async function copyToClipboard(text) {
      if (typeof writeClipboard === 'function') {
        try { return (await writeClipboard(text)) !== false } catch {}
      }
      if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
        try { await navigator.clipboard.writeText(text); return true } catch {}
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
      if (!ts) return ''
      const diff = Math.max(0, Date.now() - ts)
      const mins = Math.floor(diff / 60_000)
      if (mins < 1) return t('justNow')
      if (mins < 60) return tf(t, 'minsAgo', { n: mins })
      const hours = Math.floor(mins / 60)
      if (hours < 24) return tf(t, 'hoursAgo', { n: hours })
      return tf(t, 'daysAgo', { n: Math.floor(hours / 24) })
    }

    function fileAddress(sessionId, path) {
      if (!sessionId || !path) return ''
      const normalized = String(path).replace(/\\/g, '/')
      const clean = normalized.startsWith('/') ? normalized : `/${normalized}`
      return `dsh-resource://file/session/${encodeURIComponent(sessionId)}${clean.split('/').map(encodeURIComponent).join('/')}`
    }

    function diffAddress(sessionId, att) {
      if (!sessionId) return ''
      return `dsh-resource://changes-review/session/${encodeURIComponent(sessionId)}/${att.seq ?? 0}/${att.turn ?? 0}`
    }

    function splitMarkdownSegments(markdown) {
      const text = String(markdown ?? '').replace(/\r\n?/g, '\n')
      const re = /```(chart|mermaid|mmd|svg)[ \t]*\n([\s\S]*?)```/gi
      const segments = []
      let last = 0
      let match
      let idx = 0
      while ((match = re.exec(text)) !== null) {
        if (match.index > last) {
          const chunk = text.slice(last, match.index).trim()
          if (chunk) segments.push({ key: `md-${idx++}`, kind: 'markdown', text: chunk })
        }
        const lang = match[1].toLowerCase()
        segments.push({
          key: `vis-${idx++}`,
          kind: lang === 'mmd' ? 'mermaid' : lang,
          code: match[2].trim(),
        })
        last = match.index + match[0].length
      }
      if (last < text.length) {
        const tail = text.slice(last).trim()
        if (tail) segments.push({ key: `md-${idx++}`, kind: 'markdown', text: tail })
      }
      return segments
    }

    function sanitizeSvgMarkup(raw) {
      const clean = String(raw ?? '').trim()
      if (!clean || !clean.includes('<svg')) return ''
      if (typeof DOMParser === 'undefined' || typeof XMLSerializer === 'undefined') return ''
      try {
        const doc = new DOMParser().parseFromString(clean, 'image/svg+xml')
        if (doc.querySelector('parsererror')) return ''
        const root = doc.documentElement
        if (!root || root.localName.toLowerCase() !== 'svg') return ''
        for (const bad of root.querySelectorAll('script,foreignObject,iframe,object,embed')) bad.remove()
        for (const el of root.querySelectorAll('*')) {
          const toRemove = []
          for (const attr of el.attributes) {
            const name = attr.name.toLowerCase()
            const val = attr.value.trim().toLowerCase()
            if (name.startsWith('on') || val.startsWith('javascript:')) toRemove.push(attr.name)
          }
          for (const name of toRemove) el.removeAttribute(name)
        }
        if (!root.getAttribute('xmlns')) root.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
        return new XMLSerializer().serializeToString(root)
      } catch {
        return ''
      }
    }

    function parseSimpleMermaidFlow(code) {
      const lines = String(code ?? '').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('%%'))
      if (lines.length === 0) return null
      const head = /^(?:flowchart|graph)\s+(LR|RL|TD|TB|BT)\b/i.exec(lines[0])
      if (!head) return null
      const dir = head[1].toUpperCase()
      const horizontal = dir === 'LR' || dir === 'RL'
      const nodes = new Map()
      const edges = []
      const parseNode = raw => {
        const s = raw.trim()
        const m = /^([A-Za-z0-9_.-]+)\s*(?:\[\s*"?([^"\]]+)"?\s*\]|\(\s*"?([^")]+)"?\s*\)|\{\s*"?([^"}]+)"?\s*\})?$/.exec(s)
        if (!m) return null
        const id = m[1]
        const label = (m[2] ?? m[3] ?? m[4] ?? id).trim()
        const shape = m[4] ? 'diamond' : (m[3] ? 'round' : 'rect')
        if (!nodes.has(id)) nodes.set(id, { id, label, shape })
        else if (m[2] || m[3] || m[4]) nodes.set(id, { id, label, shape })
        return id
      }
      for (const line of lines.slice(1)) {
        if (/^(?:subgraph|end|classDef|class|style|linkStyle)\b/i.test(line)) continue
        const edgeMatch = /^(.+?)\s*(?:-->|-\.->|==>)(?:\|([^|]+)\|)?\s*(.+)$/.exec(line)
        if (edgeMatch) {
          const from = parseNode(edgeMatch[1])
          const to = parseNode(edgeMatch[3])
          if (from && to) edges.push({ from, to, label: (edgeMatch[2] ?? '').trim() })
        } else {
          parseNode(line)
        }
      }
      if (nodes.size === 0 || nodes.size > 24) return null
      const depth = new Map([...nodes.keys()].map(id => [id, 0]))
      for (let pass = 0; pass < nodes.size; pass += 1) {
        let moved = false
        for (const e of edges) {
          const next = (depth.get(e.from) ?? 0) + 1
          if (next > (depth.get(e.to) ?? 0) && next < nodes.size) {
            depth.set(e.to, next)
            moved = true
          }
        }
        if (!moved) break
      }
      const columns = new Map()
      for (const node of nodes.values()) {
        const d = depth.get(node.id) ?? 0
        if (!columns.has(d)) columns.set(d, [])
        columns.get(d).push(node)
      }
      const positions = new Map()
      const nw = 148
      const nh = 42
      const gx = horizontal ? 56 : 28
      const gy = horizontal ? 24 : 52
      let maxW = 0
      let maxH = 0
      for (const [layer, list] of [...columns.entries()].toSorted((a, b) => a[0] - b[0])) {
        list.forEach((node, i) => {
          const x = horizontal ? 20 + layer * (nw + gx) : 20 + i * (nw + gx)
          const y = horizontal ? 20 + i * (nh + gy) : 20 + layer * (nh + gy)
          positions.set(node.id, { x, y, w: nw, h: nh, cx: x + nw / 2, cy: y + nh / 2, ...node })
          maxW = Math.max(maxW, x + nw + 20)
          maxH = Math.max(maxH, y + nh + 20)
        })
      }
      return { horizontal, positions, edges, width: Math.max(320, maxW), height: Math.max(120, maxH) }
    }

    function ChartBlock({ code, t }) {
      const [showSource, setShowSource] = React.useState(false)
      const [hoverIdx, setHoverIdx] = React.useState(-1)
      let spec = null
      let parseErr = ''
      try {
        spec = JSON.parse(code)
      } catch (e) {
        parseErr = e?.message || t('chartParseErr')
      }
      const items = Array.isArray(spec?.items)
        ? spec.items.filter(it => it && typeof it.label === 'string' && Number.isFinite(Number(it.value)))
        : []
      const kind = ['hbar', 'bar', 'line', 'donut'].includes(spec?.type) ? spec.type : 'hbar'
      const unit = typeof spec?.unit === 'string' ? spec.unit : ''
      const title = typeof spec?.title === 'string' ? spec.title : ''
      const summaryAttr = `${title || 'Chart'}: ${items.map(i => `${i.label}=${i.value}${unit}`).join(', ')}`

      if (showSource || parseErr || items.length === 0) {
        return h('div', { className: 'mmp-vis', 'data-chart-summary': summaryAttr },
          h('div', { className: 'mmp-vis-bar' },
            h('span', { className: 'mmp-vis-title' }, title || 'Chart'),
            !parseErr && items.length > 0 ? h(Button, {
              size: 'sm', variant: 'ghost', onClick: () => setShowSource(false),
            }, t('chartPreview')) : null),
          parseErr ? h('p', { className: 'mmp-err' }, `${t('chartParseErr')}: ${parseErr}`) : null,
          h(CodeBlock, { code, lang: 'json', showHeader: false, copyLabel: t('copyCode'), copiedLabel: t('copiedCode') }))
      }

      const maxVal = Math.max(1, ...items.map(i => Math.abs(Number(i.value))))
      const totalVal = Math.max(1, items.reduce((s, i) => s + Math.max(0, Number(i.value)), 0))
      let chartEl = null

      if (kind === 'hbar') {
        chartEl = h('div', { className: 'mmp-hbar-list' },
          items.map((it, i) => {
            const val = Number(it.value)
            const pct = Math.max(2, Math.round((Math.abs(val) / maxVal) * 100))
            const color = CHART_PALETTE[i % CHART_PALETTE.length]
            return h('div', {
              key: `${it.label}-${i}`,
              className: `mmp-hbar-row${hoverIdx === i ? ' is-hi' : ''}`,
              onMouseEnter: () => setHoverIdx(i),
              onMouseLeave: () => setHoverIdx(-1),
            },
            h('span', { className: 'mmp-hbar-lbl mmp-ellip', title: it.label }, it.label),
            h('div', { className: 'mmp-hbar-track' },
              h('div', { className: 'mmp-hbar-fill', style: { width: `${pct}%`, background: color } })),
            h('span', { className: 'mmp-hbar-val' }, `${val}${unit}`))
          }))
      } else if (kind === 'bar') {
        const w = Math.max(360, items.length * 76 + 40)
        const chartH = 160
        chartEl = h('div', { className: 'mmp-svg-scroll' },
          h('svg', { viewBox: `0 0 ${w} ${chartH + 46}`, className: 'mmp-chart-svg', role: 'img', 'aria-label': title || 'Bar chart' },
            h('line', { x1: 20, y1: chartH + 14, x2: w - 20, y2: chartH + 14, stroke: 'var(--dsw-alias-border-l2)', strokeWidth: 1 }),
            items.map((it, i) => {
              const val = Number(it.value)
              const bh = Math.max(4, Math.round((Math.abs(val) / maxVal) * (chartH - 18)))
              const x = 30 + i * 76
              const y = chartH + 14 - bh
              const color = CHART_PALETTE[i % CHART_PALETTE.length]
              return h('g', {
                key: `${it.label}-${i}`,
                onMouseEnter: () => setHoverIdx(i),
                onMouseLeave: () => setHoverIdx(-1),
              },
              h('rect', { x, y, width: 42, height: bh, rx: 5, fill: color, opacity: hoverIdx === -1 || hoverIdx === i ? 0.9 : 0.45 }),
              h('text', { x: x + 21, y: y - 6, textAnchor: 'middle', className: 'mmp-svg-val' }, `${val}${unit}`),
              h('text', { x: x + 21, y: chartH + 32, textAnchor: 'middle', className: 'mmp-svg-lbl' }, it.label.slice(0, 10)))
            })))
      } else if (kind === 'line') {
        const w = Math.max(380, items.length * 72 + 48)
        const chartH = 156
        const pts = items.map((it, i) => {
          const val = Number(it.value)
          const x = 34 + (items.length === 1 ? (w - 68) / 2 : (i * (w - 68)) / (items.length - 1))
          const y = 20 + (chartH - 20) * (1 - Math.abs(val) / maxVal)
          return { x, y, val, label: it.label }
        })
        const poly = pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
        chartEl = h('div', { className: 'mmp-svg-scroll' },
          h('svg', { viewBox: `0 0 ${w} ${chartH + 36}`, className: 'mmp-chart-svg', role: 'img', 'aria-label': title || 'Line chart' },
            h('line', { x1: 20, y1: chartH, x2: w - 20, y2: chartH, stroke: 'var(--dsw-alias-border-l2)', strokeWidth: 1 }),
            h('polyline', { fill: 'none', stroke: CHART_PALETTE[0], strokeWidth: 2.2, strokeLinejoin: 'round', strokeLinecap: 'round', points: poly }),
            pts.map((p, i) => h('g', {
              key: `${p.label}-${i}`,
              onMouseEnter: () => setHoverIdx(i),
              onMouseLeave: () => setHoverIdx(-1),
            },
            h('circle', { cx: p.x, cy: p.y, r: hoverIdx === i ? 5.5 : 4, fill: CHART_PALETTE[0], stroke: 'var(--dsw-alias-bg-base)', strokeWidth: 2 }),
            h('text', { x: p.x, y: p.y - 10, textAnchor: 'middle', className: 'mmp-svg-val' }, `${p.val}${unit}`),
            h('text', { x: p.x, y: chartH + 22, textAnchor: 'middle', className: 'mmp-svg-lbl' }, p.label.slice(0, 10))))))
      } else {
        const r = 56
        const c = 2 * Math.PI * r
        let offset = 0
        chartEl = h('div', { className: 'mmp-donut-wrap' },
          h('svg', { viewBox: '0 0 156 156', className: 'mmp-donut-svg', role: 'img', 'aria-label': title || 'Donut chart' },
            items.map((it, i) => {
              const frac = Math.max(0, Number(it.value)) / totalVal
              const seg = frac * c
              const curOffset = offset
              offset += seg
              return h('circle', {
                key: `${it.label}-${i}`,
                cx: 78, cy: 78, r,
                fill: 'none',
                stroke: CHART_PALETTE[i % CHART_PALETTE.length],
                strokeWidth: hoverIdx === i ? 22 : 18,
                strokeDasharray: `${seg} ${c}`,
                strokeDashoffset: -curOffset,
                transform: 'rotate(-90 78 78)',
                onMouseEnter: () => setHoverIdx(i),
                onMouseLeave: () => setHoverIdx(-1),
              })
            })),
          h('div', { className: 'mmp-donut-legend' },
            items.map((it, i) => {
              const pct = Math.round((Math.max(0, Number(it.value)) / totalVal) * 100)
              return h('div', {
                key: `${it.label}-${i}`,
                className: `mmp-donut-row${hoverIdx === i ? ' is-hi' : ''}`,
                onMouseEnter: () => setHoverIdx(i),
                onMouseLeave: () => setHoverIdx(-1),
              },
              h('span', { className: 'mmp-donut-dot', style: { background: CHART_PALETTE[i % CHART_PALETTE.length] } }),
              h('span', { className: 'mmp-ellip' }, it.label),
              h('span', { className: 'mmp-hbar-val' }, `${it.value}${unit} (${pct}%)`))
            })))
      }

      return h('figure', { className: 'mmp-vis', 'data-chart-summary': summaryAttr },
        h('figcaption', { className: 'mmp-vis-bar' },
          h('span', { className: 'mmp-vis-title' }, title || 'Chart'),
          h(Button, {
            size: 'sm', variant: 'ghost', icon: h(IconCodeOutlineRegular, { size: 13 }),
            onClick: () => setShowSource(true),
          }, t('chartSource'))),
        chartEl)
    }

    function MermaidBlock({ code, t }) {
      const [showSource, setShowSource] = React.useState(false)
      const parsed = React.useMemo(() => parseSimpleMermaidFlow(code), [code])
      const summaryAttr = parsed
        ? `Mermaid diagram: ${[...parsed.positions.values()].map(n => n.label).join(' -> ')}`
        : 'Mermaid diagram'
      if (showSource || !parsed) {
        return h('div', { className: 'mmp-vis', 'data-chart-summary': summaryAttr },
          h('div', { className: 'mmp-vis-bar' },
            h('span', { className: 'mmp-vis-title' }, 'Mermaid'),
            parsed ? h(Button, { size: 'sm', variant: 'ghost', onClick: () => setShowSource(false) }, t('chartPreview')) : null),
          h(CodeBlock, { code, lang: 'mermaid', showHeader: false, copyLabel: t('copyCode'), copiedLabel: t('copiedCode') }))
      }
      const markerId = React.useId()
      return h('figure', { className: 'mmp-vis', 'data-chart-summary': summaryAttr },
        h('figcaption', { className: 'mmp-vis-bar' },
          h('span', { className: 'mmp-vis-title' }, 'Mermaid'),
          h(Button, {
            size: 'sm', variant: 'ghost', icon: h(IconCodeOutlineRegular, { size: 13 }),
            onClick: () => setShowSource(true),
          }, t('chartSource'))),
        h('div', { className: 'mmp-svg-scroll' },
          h('svg', { viewBox: `0 0 ${parsed.width} ${parsed.height}`, className: 'mmp-chart-svg', role: 'img', 'aria-label': 'Mermaid diagram' },
            h('defs', null,
              h('marker', { id: markerId, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' },
                h('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: 'var(--dsw-alias-label-tertiary)' }))),
            parsed.edges.map((e, i) => {
              const a = parsed.positions.get(e.from)
              const b = parsed.positions.get(e.to)
              if (!a || !b) return null
              const x1 = parsed.horizontal ? a.x + a.w : a.cx
              const y1 = parsed.horizontal ? a.cy : a.y + a.h
              const x2 = parsed.horizontal ? b.x : b.cx
              const y2 = parsed.horizontal ? b.cy : b.y
              const mx = (x1 + x2) / 2
              const my = (y1 + y2) / 2
              return h('g', { key: `e-${i}` },
                h('path', {
                  d: parsed.horizontal ? `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}` : `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`,
                  fill: 'none', stroke: 'var(--dsw-alias-label-tertiary)', strokeWidth: 1.5, markerEnd: `url(#${markerId})`,
                }),
                e.label ? h('text', { x: mx, y: my - 4, textAnchor: 'middle', className: 'mmp-svg-lbl' }, e.label) : null)
            }),
            [...parsed.positions.values()].map(node => h('g', { key: node.id },
              h('rect', {
                x: node.x, y: node.y, width: node.w, height: node.h,
                rx: node.shape === 'round' ? 20 : 8,
                fill: 'var(--dsw-alias-bg-layer-2)',
                stroke: node.shape === 'diamond' ? 'var(--dsw-alias-state-warn-primary)' : 'var(--dsw-alias-border-l2)',
                strokeWidth: 1.2,
              }),
              h('text', { x: node.cx, y: node.cy + 4, textAnchor: 'middle', className: 'mmp-svg-node' }, node.label.slice(0, 18)))))))
    }

    function SvgBlock({ code, t }) {
      const [showSource, setShowSource] = React.useState(false)
      const safeMarkup = React.useMemo(() => sanitizeSvgMarkup(code), [code])
      const dataUrl = safeMarkup ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(safeMarkup)}` : ''
      if (showSource || !dataUrl) {
        return h('div', { className: 'mmp-vis', 'data-chart-summary': 'SVG diagram' },
          h('div', { className: 'mmp-vis-bar' },
            h('span', { className: 'mmp-vis-title' }, 'SVG'),
            dataUrl ? h(Button, { size: 'sm', variant: 'ghost', onClick: () => setShowSource(false) }, t('chartPreview')) : null),
          h(CodeBlock, { code, lang: 'svg', showHeader: false, copyLabel: t('copyCode'), copiedLabel: t('copiedCode') }))
      }
      return h('figure', { className: 'mmp-vis', 'data-chart-summary': 'SVG diagram' },
        h('figcaption', { className: 'mmp-vis-bar' },
          h('span', { className: 'mmp-vis-title' }, 'SVG'),
          h(Button, {
            size: 'sm', variant: 'ghost', icon: h(IconCodeOutlineRegular, { size: 13 }),
            onClick: () => setShowSource(true),
          }, t('chartSource'))),
        h('div', { className: 'mmp-svg-img-wrap' },
          h('img', { src: dataUrl, alt: 'SVG diagram', className: 'mmp-svg-img' })))
    }

    function RichMarkdown({ text, t }) {
      const segments = React.useMemo(() => splitMarkdownSegments(text), [text])
      return h('div', { className: 'mmp-doc-flow' },
        segments.map(seg => {
          if (seg.kind === 'chart') return h(ChartBlock, { key: seg.key, code: seg.code, t })
          if (seg.kind === 'mermaid') return h(MermaidBlock, { key: seg.key, code: seg.code, t })
          if (seg.kind === 'svg') return h(SvgBlock, { key: seg.key, code: seg.code, t })
          return h('div', { key: seg.key, className: 'mmp-md-seg' }, h(MarkdownText, { text: seg.text }))
        }))
    }

    function extractSpatialAnchor(paperEl, box) {
      if (!paperEl || typeof paperEl.getBoundingClientRect !== 'function') {
        return { quote: '', targetLabel: 'Document' }
      }
      const pRect = paperEl.getBoundingClientRect()
      const left = pRect.left + box.x * pRect.width
      const right = pRect.left + (box.x + Math.max(box.w, 0.04)) * pRect.width
      const top = pRect.top + box.y
      const bottom = pRect.top + box.y + Math.max(box.h, 24)
      const candidates = paperEl.querySelectorAll('[data-chart-summary], h1, h2, h3, h4, p, li, tr, blockquote, pre')
      const hits = []
      let heading = ''
      for (const el of candidates) {
        const r = el.getBoundingClientRect()
        if (r.width === 0 || r.height === 0) continue
        if (r.bottom < top - 8) {
          if (/^H[1-4]$/.test(el.tagName)) heading = (el.textContent || '').trim().slice(0, 60)
          continue
        }
        if (r.top > bottom + 8) continue
        if (r.right < left - 12 || r.left > right + 12) continue
        const txt = (el.getAttribute('data-chart-summary') || el.textContent || '').replace(/\s+/g, ' ').trim()
        if (txt && !hits.includes(txt)) hits.push(txt)
        if (hits.join(' ').length >= 240) break
      }
      const quote = hits.join(' · ').slice(0, 320)
      return {
        quote,
        targetLabel: heading || (quote ? quote.slice(0, 42) : 'Canvas mark'),
      }
    }

    function renderShapeSvg(shape, width, keyPrefix, markerId, active, highlighted) {
      if (!shape || width <= 0) return null
      const color = COLOR_CSS[shape.color] || COLOR_CSS.vermilion
      const sw = highlighted ? 3.5 : (active ? 2.8 : 2.2)
      const cls = highlighted ? 'mmp-shape-pulse' : undefined

      if (shape.kind === 'freehand' && Array.isArray(shape.points) && shape.points.length > 1) {
        const d = shape.points.map((pt, i) => `${i === 0 ? 'M' : 'L'} ${(pt[0] * width).toFixed(1)} ${pt[1].toFixed(1)}`).join(' ')
        return h('path', {
          key: keyPrefix,
          d,
          fill: 'none',
          stroke: color,
          strokeWidth: sw,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          className: cls,
        })
      }
      if (shape.kind === 'rect') {
        return h('rect', {
          key: keyPrefix,
          x: shape.x * width,
          y: shape.y,
          width: Math.max(12, (shape.w || 0) * width),
          height: Math.max(12, shape.h || 0),
          rx: 6,
          fill: color,
          fillOpacity: active || highlighted ? 0.14 : 0.08,
          stroke: color,
          strokeWidth: sw,
          className: cls,
        })
      }
      if (shape.kind === 'ellipse') {
        const rw = Math.max(8, ((shape.w || 0) * width) / 2)
        const rh = Math.max(8, (shape.h || 0) / 2)
        return h('ellipse', {
          key: keyPrefix,
          cx: shape.x * width + rw,
          cy: shape.y + rh,
          rx: rw,
          ry: rh,
          fill: color,
          fillOpacity: active || highlighted ? 0.14 : 0.07,
          stroke: color,
          strokeWidth: sw,
          className: cls,
        })
      }
      if (shape.kind === 'arrow') {
        const pts = shape.points
        const x1 = (pts?.[0]?.[0] ?? shape.x) * width
        const y1 = pts?.[0]?.[1] ?? shape.y
        const x2 = (pts?.[1]?.[0] ?? (shape.x + (shape.w || 0.08))) * width
        const y2 = pts?.[1]?.[1] ?? (shape.y + (shape.h || 24))
        return h('line', {
          key: keyPrefix,
          x1, y1, x2, y2,
          stroke: color,
          strokeWidth: sw,
          strokeLinecap: 'round',
          markerEnd: `url(#${markerId})`,
          className: cls,
        })
      }
      return null
    }

    function shapeAnchorPos(shape, width) {
      if (!shape) return { x: 16, y: 16 }
      if (shape.kind === 'freehand' && shape.points?.length) {
        return { x: shape.points[0][0] * width, y: shape.points[0][1] }
      }
      if (shape.kind === 'arrow' && shape.points?.length >= 2) {
        return { x: shape.points[0][0] * width, y: shape.points[0][1] }
      }
      return { x: shape.x * width, y: shape.y }
    }

    function IconTool({ kind, size = 14 }) {
      const common = { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
      if (kind === 'read') return h('svg', common, h('path', { d: 'M3.5 2.5L12.5 8l-4.2 1.1L6.8 13.5 3.5 2.5Z' }))
      if (kind === 'freehand') return h('svg', common, h('path', { d: 'M2.5 11.5c1.8-4.2 3.8-4.2 5.2-1 1.4 3.2 3.4 2.2 5.8-5' }))
      if (kind === 'rect') return h('svg', common, h('rect', { x: 2.5, y: 3.5, width: 11, height: 9, rx: 1.5 }))
      if (kind === 'ellipse') return h('svg', common, h('ellipse', { cx: 8, cy: 8, rx: 5.5, ry: 4.2 }))
      if (kind === 'arrow') return h('svg', common, h('path', { d: 'M3 13L13 3M7 3h6v6' }))
      return h(IconPinOutlineRegular, { size })
    }

    function createMemorialViews({ ctx, store, IconMemorial, useSlice, shallowEq }) {
      const disposeEn = ctx.locale.register(NS, 'en', EN)
      const disposeZh = ctx.locale.register(NS, 'zh', ZH)
      const useT = () => {
        React.useSyncExternalStore(
          fn => ctx.locale.subscribe(fn),
          () => ctx.locale.getSnapshot(),
        )
        return ctx.locale.bind(NS)
      }

      const wrapTip = (label, child, side = 'top') => (Tooltip
        ? h(Tooltip, { label, side, portal: true, delayMs: 300 }, child)
        : child)

      const hasSideChatTab = () => {
        const tabs = ctx.get?.('sidebarRightTabs')
        if (!tabs) return false
        if (typeof tabs.has === 'function') return Boolean(tabs.has('side-chat'))
        if (typeof tabs.list === 'function') return tabs.list().some(item => item?.key === 'side-chat' || item?.id === 'side-chat')
        if (typeof tabs.get === 'function') return Boolean(tabs.get('side-chat'))
        return false
      }

      const openFileInSidebar = (memorial, path) => {
        if (!memorial?.sessionId || !path) return
        ctx.sidebarRight?.openResource?.(fileAddress(memorial.sessionId, path))
      }

      const openAttachmentInSidebar = (memorial, att) => {
        if (!memorial?.sessionId || !att) return
        if (att.kind === 'diff') {
          ctx.sidebarRight?.openResource?.(diffAddress(memorial.sessionId, att))
          return
        }
        if (att.kind === 'canvas' && att.path) {
          const tabs = ctx.get?.('sidebarRightTabs')
          const hasCanvas = Boolean(tabs && (tabs.has?.('canvas') || tabs.get?.('canvas') || tabs.list?.().some(i => i?.key === 'canvas')))
          if (hasCanvas && typeof ctx.sidebarRight?.openTab === 'function') {
            ctx.sidebarRight.openTab('canvas', { params: { path: att.path } })
            return
          }
        }
        if (att.path) openFileInSidebar(memorial, att.path)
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

      function intentLabel(t, intent) {
        if (intent === 'spec') return t('intentSpec')
        if (intent === 'evidence') return t('intentEvidence')
        if (intent === 'question') return t('intentQuestion')
        return t('intentFix')
      }

      function InlineNotePopover({ item, pos, paperWidth, onUpdate, onDelete, onClose, t }) {
        const [note, setNote] = React.useState(item.note || '')
        const [intent, setIntent] = React.useState(item.intent || 'fix')
        const inputRef = React.useRef(null)

        React.useEffect(() => {
          setNote(item.note || '')
          setIntent(item.intent || 'fix')
        }, [item.id, item.note, item.intent])

        React.useEffect(() => {
          inputRef.current?.focus({ preventScroll: true })
        }, [item.id])

        const save = () => {
          const trimmed = note.trim()
          if (trimmed !== (item.note || '') || intent !== item.intent) {
            void onUpdate(item.id, { note: trimmed, intent })
          }
          onClose()
        }

        const onKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save() }
        }

        const left = Math.max(8, Math.min(Math.max(8, paperWidth - 310), pos.x + 14))
        const top = Math.max(8, pos.y + 8)

        return h('div', {
          className: 'mmp-pop',
          style: { left: `${left}px`, top: `${top}px` },
          onPointerDown: e => e.stopPropagation(),
        },
        h('div', { className: 'mmp-pop-head' },
          h('span', { className: 'mmp-pop-id' }, item.shortId),
          h('div', { className: 'mmp-pop-intents' },
            INTENTS.map(code => h(Button, {
              key: code,
              size: 'sm',
              variant: intent === code ? 'primary' : 'ghost',
              onClick: () => setIntent(code),
            }, intentLabel(t, code)))),
          h(Button, {
            size: 'sm', variant: 'ghost', 'aria-label': t('annDelete'),
            icon: h(IconTrashOutlineRegular, { size: 13 }),
            onClick: () => { void onDelete(item.id); onClose() },
          })),
        item.quote ? h('div', { className: 'mmp-pop-quote' }, h(QuotePreview, { text: item.quote })) : null,
        h('div', { className: 'mmp-pop-row' },
          h(Input, {
            ref: inputRef,
            value: note,
            placeholder: t('notePh'),
            onChange: e => setNote(e.target.value),
            onKeyDown,
          }),
          h(Button, { size: 'sm', variant: 'primary', onClick: save }, t('done'))))
      }

      function AttachFileModal({ onClose, onAdd, busy, t }) {
        const [path, setPath] = React.useState('')
        const [label, setLabel] = React.useState('')
        const [err, setErr] = React.useState('')
        const submit = async () => {
          const clean = path.trim()
          if (!clean) { setErr(t('addFilePathReq')); return }
          setErr('')
          await onAdd({ path: clean, label: label.trim() })
        }
        const onKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Escape') { e.preventDefault(); if (!busy) onClose(); return }
          if (e.key === 'Enter') { e.preventDefault(); if (!busy) void submit() }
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
            h(Input, { id: 'mmp-att-path', value: path, placeholder: t('addFilePathPh'), disabled: busy, onChange: e => { setPath(e.target.value); if (err) setErr('') }, onKeyDown })),
          h('div', { className: 'mmp-col mmp-gap-xs' },
            h('label', { className: 'mmp-field-lbl', htmlFor: 'mmp-att-lbl' }, t('addFileLabelLabel')),
            h(Input, { id: 'mmp-att-lbl', value: label, placeholder: t('addFileLabelPh'), disabled: busy, onChange: e => setLabel(e.target.value), onKeyDown })),
          err ? h('p', { className: 'mmp-err', role: 'alert' }, err) : null))
      }

      function CustomGenerateModal({ sessionId, memorialId, onClose, onStart, t }) {
        const [loadingCfg, setLoadingCfg] = React.useState(true)
        const [groups, setGroups] = React.useState([])
        const [routeVal, setRouteVal] = React.useState('')
        const [effort, setEffort] = React.useState('')
        const [promptOverride, setPromptOverride] = React.useState('')

        React.useEffect(() => {
          let alive = true
          store.getSettings().then(res => {
            if (!alive) return
            setGroups(res?.groups ?? [])
            const s = res?.settings ?? {}
            setRouteVal(routeKey(s.provider, s.model))
            setEffort(s.reasoningEffort ?? '')
            setLoadingCfg(false)
          }, () => { if (alive) setLoadingCfg(false) })
          return () => { alive = false }
        }, [])

        const efforts = effortsForRoute(groups, routeVal)
        const effortOptions = [{ value: '', label: t('effortDefault') }, ...efforts.map(e => ({ value: e.id, label: e.label || e.id }))]

        const trigger = () => {
          const [provider, model] = routeVal ? JSON.parse(routeVal) : ['', '']
          onClose()
          onStart({
            sessionId,
            ...(memorialId ? { memorialId } : {}),
            ...(provider && model ? { provider, model, ...(effort ? { reasoningEffort: effort } : {}) } : {}),
            ...(promptOverride.trim() ? { customPrompt: promptOverride.trim() } : {}),
          })
        }

        const onKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); trigger() }
        }

        return h(Modal, {
          open: true,
          onClose,
          title: t('genModalTitle'),
          closeLabel: t('close'),
          className: 'mmp-modal',
          contentClassName: 'mmp-modal-body',
          footer: h(React.Fragment, null,
            h(Button, { size: 'sm', variant: 'ghost', onClick: onClose }, t('cancel')),
            h(Button, { size: 'sm', variant: 'primary', disabled: loadingCfg, icon: h(IconSparkleRegular, { size: 14 }), onClick: trigger }, t('genConfirm'))),
        },
        h('div', { className: 'mmp-col mmp-gap-md' },
          h('div', { className: 'mmp-set-grid' },
            h('div', { className: 'mmp-col mmp-gap-xs' },
              h('span', { className: 'mmp-field-lbl' }, t('genModelLabel')),
              h(NativeSelect, {
                value: routeVal,
                options: buildModelOptions(groups, routeVal, t),
                disabled: loadingCfg,
                ariaLabel: t('genModelLabel'),
                onChange: next => { setRouteVal(next); setEffort('') },
              })),
            efforts.length > 0 ? h('div', { className: 'mmp-col mmp-gap-xs' },
              h('span', { className: 'mmp-field-lbl' }, t('genEffortLabel')),
              h(NativeSelect, {
                value: effort,
                options: effortOptions,
                disabled: loadingCfg,
                ariaLabel: t('genEffortLabel'),
                onChange: setEffort,
              })) : null),
          h('div', { className: 'mmp-col mmp-gap-xs' },
            h('label', { className: 'mmp-field-lbl', htmlFor: 'mmp-gen-prompt' }, t('genPromptLabel')),
            h('textarea', {
              id: 'mmp-gen-prompt',
              className: 'mmp-textarea',
              rows: 4,
              value: promptOverride,
              placeholder: t('genPromptPh'),
              onChange: e => setPromptOverride(e.target.value),
              onKeyDown,
            }))))
      }

      function MemorialReader({ memorial, rt, onBack, showInboxLink, focusTarget, generatingInfo, t }) {
        const [viewedVersionById, setViewedVersionById] = React.useState({})
        const [activeTab, setActiveTab] = React.useState('brief')
        const [versionMenuOpen, setVersionMenuOpen] = React.useState(false)
        const [moreMenuOpen, setMoreMenuOpen] = React.useState(false)
        const [genMenuOpen, setGenMenuOpen] = React.useState(false)
        const [artifactCache, setArtifactCache] = React.useState({})
        const [attachModal, setAttachModal] = React.useState(false)
        const [customGenModal, setCustomGenModal] = React.useState(false)
        const [deleteModal, setDeleteModal] = React.useState(false)
        const [tool, setTool] = React.useState('read')
        const [inkColor, setInkColor] = React.useState('vermilion')
        const [showLayer, setShowLayer] = React.useState(true)
        const [drawing, setDrawing] = React.useState(null)
        const [activeAnnId, setActiveAnnId] = React.useState(null)
        const [flashAnnId, setFlashAnnId] = React.useState(null)
        const [selectionPill, setSelectionPill] = React.useState(null)
        const [trayOpen, setTrayOpen] = React.useState(false)
        const [replyText, setReplyText] = React.useState('')
        const [sending, setSending] = React.useState(false)
        const [toast, setToast] = React.useState(null)
        const [paperWidth, setPaperWidth] = React.useState(760)
        const scrollRef = React.useRef(null)
        const paperRef = React.useRef(null)
        const toastSeqRef = React.useRef(0)
        const markerPrefix = React.useId()

        const showToast = (text, tone, action = null) => {
          toastSeqRef.current += 1
          setToast({ id: toastSeqRef.current, text, tone, action })
        }

        const revisions = memorial.revisions ?? []
        const latestRev = revisions[revisions.length - 1]
        const trackedVer = viewedVersionById[memorial.id]
        const viewedVersion = trackedVer && revisions.some(r => r.version === trackedVer)
          ? trackedVer
          : memorial.currentVersion
        const revision = revisions.find(r => r.version === viewedVersion) ?? latestRev
        const hasNewerVersion = memorial.currentVersion > viewedVersion
        const attachments = revision?.attachments ?? []
        const activeAtt = activeTab.startsWith('att:')
          ? attachments.find(a => `att:${a.id}` === activeTab) ?? null
          : null

        React.useEffect(() => {
          setViewedVersionById(prev => (prev[memorial.id] ? prev : { ...prev, [memorial.id]: memorial.currentVersion }))
          setActiveTab('brief')
          setActiveAnnId(null)
          setSelectionPill(null)
          setTool('read')
        }, [memorial.id])

        React.useEffect(() => {
          if (activeTab !== 'brief' && !activeAtt) setActiveTab('brief')
        }, [activeTab, activeAtt])

        React.useEffect(() => {
          const el = paperRef.current
          if (!el) return undefined
          const measure = () => {
            const w = el.clientWidth
            if (w > 0) setPaperWidth(w)
          }
          measure()
          if (typeof ResizeObserver === 'function') {
            const ro = new ResizeObserver(measure)
            ro.observe(el)
            return () => ro.disconnect()
          }
          return undefined
        }, [memorial.id, activeTab])

        React.useEffect(() => {
          if (!focusTarget || focusTarget.memorialId !== memorial.id) return
          if (focusTarget.version && revisions.some(r => r.version === focusTarget.version)) {
            setViewedVersionById(prev => ({ ...prev, [memorial.id]: focusTarget.version }))
          }
          setActiveTab('brief')
          setShowLayer(true)
          const wanted = focusTarget.focusIds?.[0]
          if (!wanted) return
          const hit = (memorial.annotations ?? []).find(a => a.shortId === wanted || a.id === wanted)
          if (!hit) return
          setActiveAnnId(hit.id)
          setFlashAnnId(hit.id)
          const timer = setTimeout(() => setFlashAnnId(cur => (cur === hit.id ? null : cur)), 2200)
          const scrollEl = scrollRef.current
          if (scrollEl && hit.shape?.y !== undefined) {
            scrollEl.scrollTo?.({ top: Math.max(0, hit.shape.y - 120), behavior: 'smooth' })
          }
          return () => clearTimeout(timer)
        }, [focusTarget?.seq, memorial.id])

        const allAnns = memorial.annotations ?? []
        const visibleAnns = allAnns.filter(a => a.observedVersion === viewedVersion)
        const canvasAnns = visibleAnns.filter(a => a.shape && ((activeTab === 'brief' && !a.targetId.startsWith('att:')) || a.targetId === activeTab))
        const draftAnns = allAnns.filter(a => a.state === 'draft')
        const enabledDrafts = draftAnns.filter(a => a.enabled)
        const sentAnns = allAnns.filter(a => a.state !== 'draft')
        const decisionSections = (revision?.sections ?? []).filter(s => s.type === 'decision' && s.options?.length > 0)

        const loadArtifact = React.useCallback((memorialId, attachmentId, version) => {
          const key = `${memorialId}:${version}:${attachmentId}`
          setArtifactCache(prev => (prev[key] ? prev : { ...prev, [key]: { loading: true, data: null, error: null } }))
          void store.readArtifact(memorialId, attachmentId, version).then(
            data => setArtifactCache(prev => ({ ...prev, [key]: { loading: false, data, error: null } })),
            error => setArtifactCache(prev => ({ ...prev, [key]: { loading: false, data: null, error: error?.message || t('artifactError') } })),
          )
        }, [t])

        React.useEffect(() => {
          if (!activeAtt || activeAtt.kind === 'diff') return
          const key = `${memorial.id}:${viewedVersion}:${activeAtt.id}`
          if (!artifactCache[key]) loadArtifact(memorial.id, activeAtt.id, viewedVersion)
        }, [activeAtt?.id, memorial.id, viewedVersion])

        const runGenerateBg = React.useCallback(payload => {
          void store.generate(payload).then(json => {
            if (json?.memorial?.currentVersion) {
              setViewedVersionById(prev => ({ ...prev, [json.memorial.id]: json.memorial.currentVersion }))
            }
            showToast(tf(t, 'generatedToast', {
              v: json?.memorial?.currentVersion ?? memorial.currentVersion,
              model: json?.route?.model || t('modelFollowSession'),
            }), 'success')
          }, err => {
            if (err?.name !== 'AbortError') showToast(err?.message || String(err))
          })
        }, [memorial.currentVersion, t])

        const undoLastDraft = React.useCallback(() => {
          const lastDraft = draftAnns[draftAnns.length - 1]
          if (!lastDraft) return
          void store.operate({ action: 'remove_annotation', memorialId: memorial.id, annotationId: lastDraft.id }).catch(e => showToast(e?.message || String(e)))
          if (activeAnnId === lastDraft.id) setActiveAnnId(null)
        }, [draftAnns, memorial.id, activeAnnId])

        React.useEffect(() => {
          if (typeof window === 'undefined') return undefined
          const onKeyDown = e => {
            if (isImeComposing(e)) return
            const tag = e.target?.tagName
            if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target?.isContentEditable) return
            if (document.querySelector('[role="dialog"]')) return
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
              if (draftAnns.length > 0) { e.preventDefault(); undoLastDraft() }
              return
            }
            if (e.metaKey || e.ctrlKey || e.altKey) return
            const k = e.key.toLowerCase()
            if (k === 'v') setTool('read')
            else if (k === 'p') { setTool('freehand'); setShowLayer(true) }
            else if (k === 'r') { setTool('rect'); setShowLayer(true) }
            else if (k === 'o') { setTool('ellipse'); setShowLayer(true) }
            else if (k === 'a') { setTool('arrow'); setShowLayer(true) }
            else if (k === 't') { setTool('pin'); setShowLayer(true) }
            else if (k === 'escape') { setTool('read'); setActiveAnnId(null); setSelectionPill(null) }
          }
          window.addEventListener('keydown', onKeyDown)
          return () => window.removeEventListener('keydown', onKeyDown)
        }, [draftAnns.length, undoLastDraft])

        const getPaperPoint = e => {
          const el = paperRef.current
          if (!el) return null
          const rect = el.getBoundingClientRect()
          if (rect.width <= 0) return null
          const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
          const y = Math.max(0, e.clientY - rect.top)
          return { x, y }
        }

        const onCanvasPointerDown = e => {
          if (tool === 'read' || e.button !== 0) return
          const pt = getPaperPoint(e)
          if (!pt) return
          e.preventDefault()
          setActiveAnnId(null)
          setSelectionPill(null)
          if (tool === 'pin') {
            const shape = { kind: 'pin', color: inkColor, x: pt.x, y: pt.y }
            const anchor = extractSpatialAnchor(paperRef.current, { x: Math.max(0, pt.x - 0.05), y: Math.max(0, pt.y - 12), w: 0.12, h: 28 })
            void store.operate({
              action: 'add_annotation',
              memorialId: memorial.id,
              observedVersion: viewedVersion,
              targetId: activeTab,
              targetLabel: anchor.targetLabel,
              quote: anchor.quote,
              intent: 'fix',
              note: '',
              shape,
            }).then(res => {
              if (res?.result?.annotation?.id) setActiveAnnId(res.result.annotation.id)
            }, err => showToast(err?.message || String(err)))
            return
          }
          e.currentTarget.setPointerCapture?.(e.pointerId)
          setDrawing({
            kind: tool,
            color: inkColor,
            startX: pt.x,
            startY: pt.y,
            x: pt.x,
            y: pt.y,
            w: 0,
            h: 0,
            points: tool === 'freehand' ? [[pt.x, pt.y]] : [[pt.x, pt.y], [pt.x, pt.y]],
          })
        }

        const onCanvasPointerMove = e => {
          if (!drawing) return
          const pt = getPaperPoint(e)
          if (!pt) return
          setDrawing(prev => {
            if (!prev) return null
            if (prev.kind === 'freehand') {
              const last = prev.points[prev.points.length - 1]
              if (last && Math.hypot((pt.x - last[0]) * paperWidth, pt.y - last[1]) < 4) return prev
              return { ...prev, points: [...prev.points, [pt.x, pt.y]] }
            }
            if (prev.kind === 'arrow') {
              return { ...prev, points: [[prev.startX, prev.startY], [pt.x, pt.y]] }
            }
            return {
              ...prev,
              x: Math.min(prev.startX, pt.x),
              y: Math.min(prev.startY, pt.y),
              w: Math.abs(pt.x - prev.startX),
              h: Math.abs(pt.y - prev.startY),
            }
          })
        }

        const onCanvasPointerUp = () => {
          if (!drawing) return
          const d = drawing
          setDrawing(null)
          let shape = null
          let box = { x: d.x, y: d.y, w: d.w, h: d.h }
          if (d.kind === 'freehand') {
            if (d.points.length < 2) return
            const xs = d.points.map(p => p[0])
            const ys = d.points.map(p => p[1])
            box = { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }
            shape = { kind: 'freehand', color: d.color, x: box.x, y: box.y, w: box.w, h: box.h, points: d.points }
          } else if (d.kind === 'arrow') {
            const p0 = d.points[0]
            const p1 = d.points[1]
            if (Math.hypot((p1[0] - p0[0]) * paperWidth, p1[1] - p0[1]) < 12) return
            box = { x: Math.min(p0[0], p1[0]), y: Math.min(p0[1], p1[1]), w: Math.abs(p1[0] - p0[0]), h: Math.abs(p1[1] - p0[1]) }
            shape = { kind: 'arrow', color: d.color, x: box.x, y: box.y, w: box.w, h: box.h, points: [p0, p1] }
          } else {
            if (d.w * paperWidth < 10 && d.h < 10) return
            shape = { kind: d.kind, color: d.color, x: d.x, y: d.y, w: d.w, h: d.h }
          }
          const anchor = extractSpatialAnchor(paperRef.current, box)
          void store.operate({
            action: 'add_annotation',
            memorialId: memorial.id,
            observedVersion: viewedVersion,
            targetId: activeTab,
            targetLabel: anchor.targetLabel,
            quote: anchor.quote,
            intent: 'fix',
            note: '',
            shape,
          }).then(res => {
            if (res?.result?.annotation?.id) setActiveAnnId(res.result.annotation.id)
          }, err => showToast(err?.message || String(err)))
        }

        const handleTextSelection = () => {
          if (tool !== 'read' || typeof window === 'undefined') return
          const paper = paperRef.current
          const sel = window.getSelection?.()
          if (!paper || !sel || sel.rangeCount === 0 || sel.isCollapsed) {
            setSelectionPill(null)
            return
          }
          const quote = sel.toString().trim()
          if (quote.length < 2 || !paper.contains(sel.anchorNode)) {
            setSelectionPill(null)
            return
          }
          const range = sel.getRangeAt(0)
          const rect = range.getBoundingClientRect?.()
          const pRect = paper.getBoundingClientRect?.()
          if (!rect || !pRect || pRect.width <= 0) { setSelectionPill(null); return }
          setSelectionPill({
            quote: quote.slice(0, 800),
            x: Math.min(0.95, Math.max(0.02, (rect.left - pRect.left) / pRect.width)),
            y: Math.max(4, rect.top - pRect.top),
            w: Math.min(1, Math.max(0.05, rect.width / pRect.width)),
            h: Math.max(18, rect.height),
          })
        }

        const addSelectionAnnotation = () => {
          if (!selectionPill) return
          const s = selectionPill
          setSelectionPill(null)
          setShowLayer(true)
          void store.operate({
            action: 'add_annotation',
            memorialId: memorial.id,
            observedVersion: viewedVersion,
            targetId: activeTab,
            targetLabel: s.quote.slice(0, 44),
            quote: s.quote,
            intent: 'fix',
            note: '',
            shape: { kind: 'rect', color: inkColor, x: s.x, y: s.y, w: s.w, h: s.h },
          }).then(res => {
            if (res?.result?.annotation?.id) setActiveAnnId(res.result.annotation.id)
          }, err => showToast(err?.message || String(err)))
        }

        const handleQuickDispatch = async mode => {
          if (!memorial.sessionId) return
          const hasPicked = Object.values(memorial.pickedOptions ?? {}).some(list => Array.isArray(list) && list.length > 0)
          if (enabledDrafts.length === 0 && !replyText.trim() && !(mode !== 'ask-only' && hasPicked)) {
            showToast(t('needFeedback'))
            return
          }
          setSending(true)
          try {
            await store.dispatch({
              memorialId: memorial.id,
              mode,
              extraNote: replyText.trim(),
              observedVersion: viewedVersion,
            })
            setReplyText('')
            setActiveAnnId(null)
            showToast(t('sentToast'), 'success', {
              label: t('viewInChat'),
              onClick: () => store.openSession(memorial.sessionId, 'chat'),
            })
          } catch (err) {
            showToast(err?.message || String(err))
          } finally {
            setSending(false)
          }
        }

        const onReplyKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            if (!sending) void handleQuickDispatch('revise')
          }
        }

        const isGenerating = Boolean(generatingInfo && generatingInfo.startedAt > 0)
        const docMarkdown = revision?.body || revision?.summary?.conclusion || ''
        const activeAnn = allAnns.find(a => a.id === activeAnnId) ?? null
        const isRunning = rt?.state === 'running' || rt?.state === 'needs_attention'
        const rtDot = rt?.state === 'running' ? 'running' : rt?.state === 'needs_attention' ? 'needs_attention' : 'idle'

        const tabItems = attachments.length > 0
          ? [
              { id: 'mmp-tab-brief', panelId: 'mmp-doc-panel', value: 'brief', label: t('tabBrief') },
              ...attachments.map(att => ({ id: `mmp-tab-${att.id}`, panelId: 'mmp-doc-panel', value: `att:${att.id}`, label: att.label })),
            ]
          : []

        const moreItems = [
          { id: 'copy', label: t('copyMd') },
          { id: 'attach', label: t('addFileBtn') },
          ...(memorial.sessionId ? [{ id: 'recollect', label: t('recollectItem') }] : []),
          { type: 'separator', id: 'sep-del' },
          { id: 'delete', label: t('deleteMemorial') },
        ]

        const onMoreSelect = id => {
          setMoreMenuOpen(false)
          if (id === 'copy') {
            void copyToClipboard(`# ${memorial.title}\n\n${docMarkdown}`).then(ok => showToast(ok ? t('copied') : t('copyFailed'), ok ? 'success' : undefined))
          } else if (id === 'attach') {
            setAttachModal(true)
          } else if (id === 'recollect' && memorial.sessionId) {
            void store.collect(memorial.sessionId).then(() => showToast(t('collectedToast'), 'success'), err => showToast(err?.message || String(err)))
          } else if (id === 'delete') {
            setDeleteModal(true)
          }
        }

        const renderArtifactBody = () => {
          if (!activeAtt) return null
          if (activeAtt.kind === 'diff') {
            return h('div', { className: 'mmp-att-diff' },
              h('div', { className: 'mmp-row' },
                h(IconFilesDiffOutlineRegular, { size: 16 }),
                h('strong', null, activeAtt.label),
                activeAtt.fileCount !== undefined ? h(Tag, { tone: 'quiet' }, tf(t, 'diffFilesCount', { n: activeAtt.fileCount })) : null),
              h('p', { className: 'mmp-body-note' }, t('diffCardDesc')),
              h('div', { className: 'mmp-row' },
                h(Button, { size: 'sm', variant: 'primary', icon: h(IconRightUpOutlineRegular, { size: 14 }), onClick: () => openAttachmentInSidebar(memorial, activeAtt) }, t('openDiffInSidebar')),
                h(Button, { size: 'sm', variant: 'ghost', onClick: () => void store.operate({ action: 'remove_attachment', memorialId: memorial.id, attachmentId: activeAtt.id }) }, t('removeAttachment'))))
          }
          const cacheKey = `${memorial.id}:${viewedVersion}:${activeAtt.id}`
          const entry = artifactCache[cacheKey]
          const art = entry?.data
          return h('div', { className: 'mmp-col mmp-gap-md' },
            h('div', { className: 'mmp-att-bar' },
              h('div', { className: 'mmp-row mmp-min0' },
                activeAtt.kind === 'plan' ? h(IconPlanOutlineRegular, { size: 15 }) : h(FileTypeIcon, { path: activeAtt.path || activeAtt.label, size: 15 }),
                activeAtt.path ? h(PathLabel, { path: activeAtt.path }) : h('span', { className: 'mmp-ellip' }, activeAtt.label),
                art?.truncated ? h(Tag, { tone: 'warning' }, t('artifactTruncated')) : null),
              h('div', { className: 'mmp-row' },
                activeAtt.path && memorial.sessionId ? h(Button, {
                  size: 'sm', variant: 'outline', icon: h(IconRightUpOutlineRegular, { size: 13 }),
                  onClick: () => openAttachmentInSidebar(memorial, activeAtt),
                }, activeAtt.kind === 'canvas' ? t('openCanvasInSidebar') : t('openInSidebar')) : null,
                h(Button, {
                  size: 'sm', variant: 'ghost', 'aria-label': t('removeAttachment'),
                  icon: h(IconTrashOutlineRegular, { size: 13 }),
                  onClick: () => void store.operate({ action: 'remove_attachment', memorialId: memorial.id, attachmentId: activeAtt.id }),
                }))),
            entry?.loading ? h('p', { className: 'mmp-caption' }, t('artifactLoading')) : null,
            entry?.error ? h('p', { className: 'mmp-err' }, entry.error) : null,
            art?.kind === 'binary' ? h('p', { className: 'mmp-body-note' }, tf(t, 'artifactBinary', { size: `${Math.round((art.size ?? 0) / 1024)} KB` })) : null,
            art?.kind === 'markdown' ? h(RichMarkdown, { text: art.content || '', t }) : null,
            art && art.kind !== 'markdown' && art.kind !== 'binary'
              ? h(CodeBlock, { code: art.content || '', lang: activeAtt.kind === 'canvas' ? 'tsx' : 'text', showHeader: false, copyLabel: t('copyCode'), copiedLabel: t('copiedCode') })
              : null)
        }

        const tools = [
          { id: 'read', label: t('toolRead') },
          { id: 'freehand', label: t('toolFreehand') },
          { id: 'rect', label: t('toolRect') },
          { id: 'ellipse', label: t('toolEllipse') },
          { id: 'arrow', label: t('toolArrow') },
          { id: 'pin', label: t('toolPin') },
        ]

        return h('div', { className: 'mmp-reader-shell' },
          toast && Toast ? h(Toast, {
            key: toast.id,
            text: toast.text,
            tone: toast.tone,
            holdMs: 3200,
            onDone: () => setToast(null),
          }) : null,

          h('header', { className: 'mmp-doc-topbar' },
            h('div', { className: 'mmp-row mmp-min0' },
              onBack ? h(Button, { size: 'sm', variant: 'ghost', className: 'mmp-mobile-back', icon: h(IconChevronLeftOutlineRegular, { size: 15 }), onClick: onBack }, t('backToList')) : null,
              showInboxLink ? h(Button, { size: 'sm', variant: 'ghost', icon: h(IconMemorial, { size: 14 }), onClick: () => store.openPanel(memorial.id) }, t('openInbox')) : null,
              revisions.length > 1 ? h(Menu, {
                open: versionMenuOpen,
                onClose: () => setVersionMenuOpen(false),
                portal: true,
                dense: true,
                selectedId: `v:${viewedVersion}`,
                anchor: h(Button, { size: 'sm', variant: 'ghost', onClick: () => setVersionMenuOpen(v => !v) },
                  tf(t, 'versionSwitchLabel', { v: viewedVersion }), h(IconChevronDownOutlineRegular, { size: 12 })),
                items: revisions.toReversed().map(r => ({ id: `v:${r.version}`, label: `v${r.version} · ${formatRelTime(r.capturedAt, t)}` })),
                onSelect: itemId => {
                  setVersionMenuOpen(false)
                  const nextV = Number.parseInt(itemId.replace(/^v:/, ''), 10)
                  if (Number.isInteger(nextV)) setViewedVersionById(prev => ({ ...prev, [memorial.id]: nextV }))
                },
              }) : h('span', { className: 'mmp-ver-pill' }, `v${viewedVersion}`),
              h(Tag, { tone: memorial.reviewStatus === 'done' ? 'success' : (memorial.reviewStatus === 'needs-decision' ? 'warning' : 'neutral') },
                memorial.reviewStatus === 'done' ? t('statusDone') : (memorial.reviewStatus === 'needs-decision' ? t('statusNeedsDecision') : t('statusUnread'))),
              h('span', { className: 'mmp-rt-pill' },
                h(StateDot, { state: rtDot, size: rtDot === 'running' ? 9 : 6 }),
                h('span', { className: 'mmp-hide-sm' }, rt?.state === 'running' ? t('rtRunning') : rt?.state === 'needs_attention' ? t('rtAttention') : t('rtIdle'))),
              revision?.capturedAt ? h('span', { className: 'mmp-caption mmp-hide-sm' }, formatRelTime(revision.capturedAt, t)) : null),

            h('div', { className: 'mmp-row' },
              memorial.sessionId ? (isGenerating
                ? h(Button, {
                  size: 'sm', variant: 'outline',
                  icon: h(IconCloseOutlineRegular, { size: 13 }),
                  onClick: () => store.cancelGenerate(memorial.sessionId),
                }, `${t('generating')} (${t('cancelGen')})`)
                : h('div', { className: 'mmp-split-btn' },
                  h(Button, {
                    size: 'sm', variant: 'outline',
                    icon: h(IconSparkleRegular, { size: 13 }),
                    onClick: () => runGenerateBg({ sessionId: memorial.sessionId, memorialId: memorial.id }),
                  }, t('updateBtn')),
                  h(Menu, {
                    open: genMenuOpen,
                    onClose: () => setGenMenuOpen(false),
                    portal: true,
                    dense: true,
                    anchor: h(Button, {
                      size: 'sm', variant: 'outline', 'aria-label': t('genCustomItem'),
                      icon: h(IconChevronDownOutlineRegular, { size: 12 }),
                      onClick: () => setGenMenuOpen(v => !v),
                    }),
                    items: [{ id: 'custom', label: t('genCustomItem') }],
                    onSelect: () => { setGenMenuOpen(false); setCustomGenModal(true) },
                  }))) : null,
              h(Button, {
                size: 'sm', variant: 'ghost',
                icon: h(IconCheckCircleOutlineRegular, { size: 14 }),
                onClick: () => {
                  const next = memorial.reviewStatus === 'done' ? 'unread' : 'done'
                  void store.operate({ action: 'set_review_status', memorialId: memorial.id, reviewStatus: next })
                    .then(() => showToast(next === 'done' ? t('approvedToast') : t('reopenedToast'), 'success'))
                },
              }, memorial.reviewStatus === 'done' ? t('reopenReview') : t('markReviewed')),
              memorial.sessionId ? h(Button, {
                size: 'sm', variant: 'ghost',
                icon: h(IconRightUpOutlineRegular, { size: 13 }),
                onClick: () => store.openSession(memorial.sessionId, 'chat'),
              }, t('openChat')) : null,
              h(Menu, {
                open: moreMenuOpen,
                onClose: () => setMoreMenuOpen(false),
                portal: true,
                dense: true,
                anchor: h(Button, {
                  size: 'sm', variant: 'ghost', 'aria-label': t('moreActions'),
                  icon: h(IconEllipsisOutlineRegular, { size: 15 }),
                  onClick: () => setMoreMenuOpen(v => !v),
                }),
                items: moreItems,
                onSelect: onMoreSelect,
              }))),

          hasNewerVersion ? h('div', { className: 'mmp-update-strip', role: 'status' },
            h('span', null, tf(t, 'newVersionBanner', { latest: memorial.currentVersion, viewed: viewedVersion })),
            h(Button, { size: 'sm', variant: 'primary', onClick: () => setViewedVersionById(prev => ({ ...prev, [memorial.id]: memorial.currentVersion })) }, tf(t, 'switchToLatest', { latest: memorial.currentVersion }))) : null,

          generatingInfo?.error ? h('div', { className: 'mmp-err-strip', role: 'alert' },
            h('span', null, generatingInfo.error),
            h(Button, { size: 'sm', variant: 'ghost', icon: h(IconCloseOutlineRegular, { size: 12 }), onClick: () => store.cancelGenerate(memorial.sessionId) })) : null,

          h('div', { className: 'mmp-tool-dock' },
            h('div', { className: 'mmp-tool-pill', role: 'toolbar', 'aria-label': 'Annotation tools' },
              tools.map(item => wrapTip(item.label, h(Button, {
                key: item.id,
                size: 'sm',
                variant: tool === item.id ? 'primary' : 'ghost',
                'aria-label': item.label,
                'aria-pressed': tool === item.id,
                icon: h(IconTool, { kind: item.id, size: 14 }),
                onClick: () => { setTool(item.id); if (item.id !== 'read') setShowLayer(true) },
              }), 'bottom')),
              h('span', { className: 'mmp-tool-sep', 'aria-hidden': true }),
              SHAPE_COLORS.map(c => wrapTip(t(c === 'amber' ? 'colorAmber' : c === 'blue' ? 'colorBlue' : 'colorVermilion'), h('button', {
                key: c,
                type: 'button',
                className: `mmp-color-dot${inkColor === c ? ' is-active' : ''}`,
                style: { '--ink': COLOR_CSS[c] },
                'aria-label': c,
                'aria-pressed': inkColor === c,
                onClick: () => setInkColor(c),
              }), 'bottom')),
              h('span', { className: 'mmp-tool-sep', 'aria-hidden': true }),
              wrapTip(t('toolUndo'), h(Button, {
                size: 'sm', variant: 'ghost', disabled: draftAnns.length === 0, 'aria-label': t('toolUndo'),
                icon: h(IconRefreshOutlineRegular, { size: 13 }),
                onClick: undoLastDraft,
              }), 'bottom'),
              wrapTip(showLayer ? t('toolHideLayer') : t('toolShowLayer'), h(Button, {
                size: 'sm', variant: 'ghost', 'aria-label': showLayer ? t('toolHideLayer') : t('toolShowLayer'),
                icon: h(showLayer ? IconEyeOutlineRegular : IconEyeOffOutlineRegular, { size: 14 }),
                onClick: () => setShowLayer(v => !v),
              }), 'bottom'))),

          h('div', { ref: scrollRef, className: 'mmp-doc-scroll' },
            h('article', {
              ref: paperRef,
              className: `mmp-paper${tool !== 'read' ? ' is-drawing' : ''}`,
              onMouseUp: handleTextSelection,
              onKeyUp: handleTextSelection,
            },
            h('div', { className: 'mmp-paper-head' },
              h('h1', { className: 'mmp-doc-title' }, memorial.title),
              tabItems.length > 0 ? h('div', { className: 'mmp-att-tabs' },
                h(SegmentedTabs, { size: 'sm', label: t('tabsLabel'), value: activeTab, items: tabItems, onChange: setActiveTab })) : null),

            h('div', { id: 'mmp-doc-panel', className: 'mmp-doc-body' },
              activeAtt ? renderArtifactBody() : h(RichMarkdown, { text: docMarkdown, t }),

              !activeAtt && decisionSections.length > 0 ? h('div', { className: 'mmp-decisions' },
                decisionSections.map(sec => {
                  const picked = Array.isArray(memorial.pickedOptions?.[sec.id]) ? memorial.pickedOptions[sec.id] : []
                  return h('div', { key: sec.id, className: 'mmp-dec-block' },
                    h('div', { className: 'mmp-row mmp-wrap' },
                      h('strong', null, sec.title || t('decisionTitle')),
                      h('span', { className: 'mmp-caption' }, sec.prompt || t('decisionLocalHint'))),
                    h('div', { className: 'mmp-dec-opts' },
                      sec.options.map(opt => {
                        const selected = picked.includes(opt.id)
                        return h(Button, {
                          key: opt.id,
                          size: 'sm',
                          variant: selected ? 'primary' : 'outline',
                          icon: selected ? h(IconCheckOutlineRegular, { size: 13 }) : undefined,
                          onClick: () => {
                            const next = sec.multiSelect
                              ? (selected ? picked.filter(id => id !== opt.id) : [...picked, opt.id])
                              : (selected ? [] : [opt.id])
                            void store.operate({ action: 'set_picked_options', memorialId: memorial.id, sectionId: sec.id, optionIds: next })
                          },
                        }, opt.title, opt.recommended ? ` · ${t('decisionRecommended')}` : '')
                      })))
                })) : null),

            selectionPill && tool === 'read' ? h('div', {
              className: 'mmp-sel-pop',
              style: { left: `${Math.max(8, Math.min(paperWidth - 140, selectionPill.x * paperWidth))}px`, top: `${Math.max(4, selectionPill.y - 36)}px` },
            },
            h(Button, {
              size: 'sm', variant: 'primary',
              icon: h(IconEditOutlineRegular, { size: 13 }),
              onMouseDown: e => e.preventDefault(),
              onClick: addSelectionAnnotation,
            }, t('annotateSelection'))) : null,

            showLayer ? h('div', {
              className: `mmp-overlay${tool !== 'read' ? ' is-active' : ''}`,
              onPointerDown: onCanvasPointerDown,
              onPointerMove: onCanvasPointerMove,
              onPointerUp: onCanvasPointerUp,
            },
            h('svg', { className: 'mmp-overlay-svg', width: '100%', height: '100%' },
              h('defs', null,
                SHAPE_COLORS.map(c => h('marker', {
                  key: c,
                  id: `${markerPrefix}-arr-${c}`,
                  viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse',
                }, h('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: COLOR_CSS[c] })))),
              canvasAnns.map(a => renderShapeSvg(
                a.shape,
                paperWidth,
                a.id,
                `${markerPrefix}-arr-${a.shape.color || 'vermilion'}`,
                activeAnnId === a.id,
                flashAnnId === a.id,
              )),
              drawing ? renderShapeSvg(
                drawing,
                paperWidth,
                'live-drawing',
                `${markerPrefix}-arr-${drawing.color || 'vermilion'}`,
                true,
                false,
              ) : null),
            canvasAnns.map(a => {
              const pos = shapeAnchorPos(a.shape, paperWidth)
              const color = COLOR_CSS[a.shape.color] || COLOR_CSS.vermilion
              return h('button', {
                key: `pin-${a.id}`,
                type: 'button',
                className: `mmp-pin-badge${activeAnnId === a.id ? ' is-open' : ''}${flashAnnId === a.id ? ' is-flash' : ''}${a.state !== 'draft' ? ' is-sent' : ''}`,
                style: { left: `${Math.max(4, Math.min(paperWidth - 30, pos.x - 10))}px`, top: `${Math.max(4, pos.y - 12)}px`, '--ink': color },
                title: a.note || a.quote || a.shortId,
                onPointerDown: e => e.stopPropagation(),
                onClick: () => setActiveAnnId(cur => (cur === a.id ? null : a.id)),
              }, a.shortId)
            }),
            activeAnn && activeAnn.shape ? h(InlineNotePopover, {
              item: activeAnn,
              pos: shapeAnchorPos(activeAnn.shape, paperWidth),
              paperWidth,
              onUpdate: (annId, patch) => store.operate({ action: 'update_annotation', memorialId: memorial.id, annotationId: annId, ...patch }),
              onDelete: annId => store.operate({ action: 'remove_annotation', memorialId: memorial.id, annotationId: annId }),
              onClose: () => setActiveAnnId(null),
              t,
            }) : null) : null)),

          h('footer', { className: 'mmp-reply-dock' },
            trayOpen ? h('div', { className: 'mmp-tray-sheet' },
              h('div', { className: 'mmp-tray-head' },
                h('span', { className: 'mmp-field-lbl' }, tf(t, 'trayToggle', { n: draftAnns.length })),
                draftAnns.length > 0 ? h(Button, {
                  size: 'sm', variant: 'ghost',
                  onClick: () => void store.operate({ action: 'clear_draft_annotations', memorialId: memorial.id }),
                }, t('trayClear')) : null),
              draftAnns.length === 0 ? h('p', { className: 'mmp-caption' }, t('trayEmpty')) : h('div', { className: 'mmp-tray-items' },
                draftAnns.map(a => h('div', { key: a.id, className: 'mmp-tray-row' },
                  h(Checkbox, {
                    checked: a.enabled,
                    label: tf(t, 'trayEnableLabel', { id: a.shortId }),
                    onChange: () => void store.operate({ action: 'toggle_annotation', memorialId: memorial.id, annotationId: a.id }),
                  }),
                  h('button', {
                    type: 'button',
                    className: 'mmp-tray-jump',
                    onClick: () => {
                      setShowLayer(true)
                      setActiveAnnId(a.id)
                      setFlashAnnId(a.id)
                      setTimeout(() => setFlashAnnId(cur => (cur === a.id ? null : cur)), 1800)
                      if (a.shape?.y !== undefined) scrollRef.current?.scrollTo?.({ top: Math.max(0, a.shape.y - 120), behavior: 'smooth' })
                    },
                  },
                  h('span', { className: 'mmp-tray-tag' }, `${a.shortId} · ${intentLabel(t, a.intent)}`),
                  h('span', { className: 'mmp-ellip' }, a.note || a.quote || a.targetLabel)),
                  h(Button, {
                    size: 'sm', variant: 'ghost', 'aria-label': t('annDelete'),
                    icon: h(IconTrashOutlineRegular, { size: 12 }),
                    onClick: () => void store.operate({ action: 'remove_annotation', memorialId: memorial.id, annotationId: a.id }),
                  })))),
              sentAnns.length > 0 ? h(DisclosureRow, { title: tf(t, 'traySentTitle', { n: sentAnns.length }), expandOnRowClick: true },
                h('div', { className: 'mmp-tray-items' },
                  sentAnns.map(a => h('div', { key: a.id, className: 'mmp-tray-row is-sent' },
                    h('span', { className: 'mmp-tray-tag' }, a.shortId),
                    h('span', { className: 'mmp-ellip' }, a.note || a.quote || a.targetLabel),
                    h(Button, { size: 'sm', variant: 'ghost', onClick: () => void store.operate({ action: 'requeue_annotation', memorialId: memorial.id, annotationId: a.id }) }, t('annRequeue')))))) : null) : null,

            h('div', { className: 'mmp-reply-bar' },
              h(Button, {
                size: 'sm',
                variant: enabledDrafts.length > 0 ? 'outline' : 'ghost',
                onClick: () => setTrayOpen(v => !v),
              }, tf(t, 'trayToggle', { n: enabledDrafts.length })),
              h('div', { className: 'mmp-reply-input-wrap' },
                h(Input, {
                  value: replyText,
                  disabled: sending || !memorial.sessionId,
                  placeholder: isRunning ? t('queueHint') : t('replyPh'),
                  onChange: e => setReplyText(e.target.value),
                  onKeyDown: onReplyKeyDown,
                })),
              h('div', { className: 'mmp-row' },
                hasSideChatTab() ? wrapTip(t('sendSideChat'), h(Button, {
                  size: 'sm', variant: 'ghost', 'aria-label': t('sendSideChat'),
                  icon: h(IconNewChatOutlineRegular, { size: 14 }),
                  onClick: () => ctx.sidebarRight?.openTab?.('side-chat'),
                })) : null,
                h(Button, {
                  size: 'sm', variant: 'outline', disabled: sending || !memorial.sessionId,
                  icon: h(IconQuestionOutlineRegular, { size: 13 }),
                  onClick: () => void handleQuickDispatch('ask-only'),
                }, t('sendAsk')),
                h(Button, {
                  size: 'sm', variant: 'primary', disabled: sending || !memorial.sessionId,
                  icon: h(IconPaperPlaneOutlineRegular, { size: 13 }),
                  onClick: () => void handleQuickDispatch('revise'),
                }, sending ? t('sending') : t('sendRevise'))))),

          toast?.action ? h('div', { className: 'mmp-toast-jump' },
            h(Button, { size: 'sm', variant: 'outline', icon: h(IconRightUpOutlineRegular, { size: 12 }), onClick: () => { toast.action.onClick(); setToast(null) } }, toast.action.label)) : null,

          attachModal ? h(AttachFileModal, {
            onClose: () => setAttachModal(false),
            onAdd: async ({ path, label }) => {
              await store.operate({ action: 'add_attachment', memorialId: memorial.id, path, label })
              setAttachModal(false)
            },
            busy: false, t,
          }) : null,

          customGenModal && memorial.sessionId ? h(CustomGenerateModal, {
            sessionId: memorial.sessionId,
            memorialId: memorial.id,
            onClose: () => setCustomGenModal(false),
            onStart: runGenerateBg,
            t,
          }) : null,

          deleteModal ? h(Modal, {
            open: true,
            onClose: () => setDeleteModal(false),
            title: t('deleteConfirmTitle'),
            tone: 'warning',
            closeLabel: t('cancel'),
            className: 'mmp-modal',
            contentClassName: 'mmp-modal-body',
            footer: h(React.Fragment, null,
              h(Button, { size: 'sm', variant: 'ghost', onClick: () => setDeleteModal(false) }, t('cancel')),
              h(Button, { size: 'sm', variant: 'primary', onClick: () => { void store.operate({ action: 'delete_memorial', memorialId: memorial.id }); setDeleteModal(false) } }, t('deleteBtn'))),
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
          focusTarget: s.focusTarget,
          generating: s.generating ?? {},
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
              || (latest?.body ?? '').toLowerCase().includes(q)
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
          if (e.key === 'Escape' && query) { e.preventDefault(); setQuery('') }
        }

        return h('section', {
          className: `mmp-inbox${mobileView === 'detail' && active ? ' is-detail' : ''}`,
          'aria-label': t('inboxTitle'),
        },
        h('aside', { className: 'mmp-sidebar' },
          h('div', { className: 'mmp-side-head' },
            h('div', { className: 'mmp-row' },
              h(IconMemorial, { size: 16 }),
              h('h2', { className: 'mmp-side-title' }, t('inboxTitle'))),
            wrapTip(t('refresh'), h(Button, {
              size: 'sm', variant: 'ghost', disabled: snap.loading, 'aria-label': t('refresh'),
              icon: h(IconRefreshOutlineRegular, { size: 14 }),
              onClick: () => void store.refresh({ force: true }),
            }))),
          h('div', { className: 'mmp-side-controls' },
            h(SegmentedTabs, { size: 'sm', label: t('filterLabel'), value: filter, items: filterItems, onChange: setFilter }),
            h('div', { className: 'mmp-search-wrap' },
              h(IconSearchOutlineRegular, { size: 14, className: 'mmp-search-ico' }),
              h(Input, { className: 'mmp-search-in', value: query, placeholder: t('searchPh'), 'aria-label': t('searchPh'), onChange: e => setQuery(e.target.value), onKeyDown: onSearchKeyDown }))),
          snap.error ? h('p', { className: 'mmp-err mmp-pad-x', role: 'alert' }, snap.error) : null,
          h('div', { id: 'mmp-inbox-list', className: 'mmp-list' },
            filtered.length === 0
              ? h('div', { className: 'mmp-empty-list' }, h('p', { className: 'mmp-caption' }, snap.memorials.length === 0 ? t('emptyInboxTitle') : t('emptyFilter')))
              : filtered.map(item => {
                const latest = item.revisions?.[item.revisions.length - 1]
                const draftCount = (item.annotations ?? []).filter(a => a.state === 'draft' && a.enabled).length
                const isSelected = active?.id === item.id
                const rtInfo = snap.runtime[item.sessionId]
                const dot = rtInfo?.state === 'running' ? 'running' : rtInfo?.state === 'needs_attention' ? 'needs_attention' : 'idle'
                return h('button', {
                  key: item.id,
                  type: 'button',
                  className: `mmp-list-item${isSelected ? ' is-active' : ''}`,
                  'aria-current': isSelected ? 'true' : undefined,
                  onClick: () => { store.selectMemorial(item.id); setMobileView('detail') },
                },
                h('div', { className: 'mmp-list-top' },
                  h('span', { className: 'mmp-list-title mmp-ellip' }, item.title),
                  h('span', { className: 'mmp-caption' }, formatRelTime(item.updatedAt, t))),
                latest?.summary?.conclusion ? h('p', { className: 'mmp-list-excerpt' }, latest.summary.conclusion) : null,
                h('div', { className: 'mmp-list-foot' },
                  h('span', { className: 'mmp-caption' }, `v${item.currentVersion}`),
                  item.reviewStatus !== 'done' ? h('span', { className: `mmp-dot-lbl${item.reviewStatus === 'needs-decision' ? ' is-warn' : ''}` },
                    item.reviewStatus === 'needs-decision' ? t('statusNeedsDecision') : t('statusUnread')) : null,
                  draftCount > 0 ? h('span', { className: 'mmp-dot-lbl is-ink' }, tf(t, 'trayToggle', { n: draftCount })) : null,
                  h(StateDot, { state: dot, size: dot === 'running' ? 8 : 5 })))
              }))),

        h('main', { className: 'mmp-detail' },
          active
            ? h(MemorialReader, {
              memorial: active,
              rt: snap.runtime[active.sessionId],
              onBack: () => setMobileView('list'),
              showInboxLink: false,
              focusTarget: snap.focusTarget,
              generatingInfo: snap.generating[active.sessionId] ?? null,
              t,
            })
            : h('div', { className: 'mmp-empty-state' },
              h(IconMemorial, { size: 28, className: 'mmp-empty-ico' }),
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
            focusTarget: s.focusTarget,
            generatingInfo: sessionId ? (s.generating?.[sessionId] ?? null) : null,
          }
        }, shallowEq)
        const [collecting, setCollecting] = React.useState(false)
        const [customOpen, setCustomOpen] = React.useState(false)
        const [err, setErr] = React.useState('')

        React.useEffect(() => {
          if (sessionId) void store.refresh({ sessionId })
        }, [sessionId])

        const handleCollect = async () => {
          if (!sessionId) return
          setCollecting(true)
          setErr('')
          try { await store.collect(sessionId) }
          catch (error) { setErr(error?.message || String(error)) }
          finally { setCollecting(false) }
        }

        const startGenerate = payload => {
          setErr('')
          void store.generate(payload).catch(error => {
            if (error?.name !== 'AbortError') setErr(error?.message || String(error))
          })
        }

        if (snap.memorial) {
          return h('section', { className: 'mmp-conv-root', 'aria-label': t('tabBrief') },
            h(MemorialReader, {
              memorial: snap.memorial,
              rt: snap.rt,
              onBack: null,
              showInboxLink: true,
              focusTarget: snap.focusTarget,
              generatingInfo: snap.generatingInfo,
              t,
            }))
        }

        const isGen = Boolean(snap.generatingInfo && snap.generatingInfo.startedAt > 0)
        return h('section', { className: 'mmp-conv-root mmp-empty-state', 'aria-label': t('tabBrief') },
          h(IconMemorial, { size: 28, className: 'mmp-empty-ico' }),
          h('h3', { className: 'mmp-empty-title' }, t('emptySessionTitle')),
          h('p', { className: 'mmp-empty-desc' }, t('emptySessionDesc')),
          (err || snap.generatingInfo?.error) ? h('p', { className: 'mmp-err', role: 'alert' }, err || snap.generatingInfo.error) : null,
          h('div', { className: 'mmp-row mmp-wrap' },
            isGen
              ? h(Button, { size: 'sm', variant: 'outline', icon: h(IconCloseOutlineRegular, { size: 13 }), onClick: () => store.cancelGenerate(sessionId) }, `${t('generating')} (${t('cancelGen')})`)
              : h(Button, {
                size: 'sm', variant: 'primary', disabled: collecting || !sessionId,
                icon: h(IconSparkleRegular, { size: 14 }),
                onClick: () => startGenerate({ sessionId }),
              }, t('generateBtn')),
            !isGen ? h(Button, { size: 'sm', variant: 'ghost', disabled: !sessionId, onClick: () => setCustomOpen(true) }, t('genCustomItem')) : null,
            h(Button, {
              size: 'sm', variant: 'outline', disabled: collecting || !sessionId,
              icon: h(IconPaperclipOutlineRegular, { size: 14 }),
              onClick: () => void handleCollect(),
            }, collecting ? t('collecting') : t('collectBtn')),
            h(Button, { size: 'sm', variant: 'ghost', icon: h(IconMemorial, { size: 14 }), onClick: () => store.openPanel(null) }, t('openInbox'))),
          customOpen && sessionId ? h(CustomGenerateModal, {
            sessionId,
            memorialId: null,
            onClose: () => setCustomOpen(false),
            onStart: startGenerate,
            t,
          }) : null)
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
        const effortOptions = [{ value: '', label: t('effortDefault') }, ...efforts.map(e => ({ value: e.id, label: e.label || e.id }))]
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
            h(Button, { size: 'sm', variant: 'ghost', disabled: loading || saving, icon: h(IconRefreshOutlineRegular, { size: 14 }), onClick: () => void load() }, t('refresh'))),
          loading ? h('p', { className: 'mmp-caption' }, t('settingsLoading')) : h('div', { className: 'mmp-col mmp-gap-md' },
            failures.length > 0 ? h('p', { className: 'mmp-caption' }, t('settingsPartial')) : null,
            h('div', { className: 'mmp-set-card' },
              h('div', { className: 'mmp-set-grid' },
                h('div', { className: 'mmp-col mmp-gap-xs' },
                  h('span', { className: 'mmp-field-lbl' }, t('settingsModelLabel')),
                  h(NativeSelect, { value: routeVal, options: buildModelOptions(groups, routeVal, t), disabled: saving, ariaLabel: t('settingsModelLabel'), onChange: next => { setRouteVal(next); setEffort(''); setStatusMsg('') } })),
                efforts.length > 0 ? h('div', { className: 'mmp-col mmp-gap-xs' },
                  h('span', { className: 'mmp-field-lbl' }, t('settingsEffortLabel')),
                  h(NativeSelect, { value: effort, options: effortOptions, disabled: saving, ariaLabel: t('settingsEffortLabel'), onChange: next => { setEffort(next); setStatusMsg('') } })) : null)),
            h('div', { className: 'mmp-set-card mmp-col mmp-gap-xs' },
              h('div', { className: 'mmp-sec-head' },
                h('label', { className: 'mmp-field-lbl', htmlFor: 'mmp-set-prompt' }, t('settingsPromptLabel')),
                h('div', { className: 'mmp-row' },
                  defaultPrompt ? h(Button, { size: 'sm', variant: 'ghost', disabled: saving, onClick: () => { setCustomPrompt(defaultPrompt); setStatusMsg('') } }, t('settingsLoadDefault')) : null,
                  customPrompt ? h(Button, { size: 'sm', variant: 'ghost', disabled: saving, onClick: () => { setCustomPrompt(''); setStatusMsg('') } }, t('settingsClearPrompt')) : null)),
              h('textarea', { id: 'mmp-set-prompt', className: 'mmp-textarea', rows: 8, disabled: saving, value: customPrompt, placeholder: t('settingsPromptPh'), onChange: e => { setCustomPrompt(e.target.value); setStatusMsg('') }, onKeyDown: onPromptKeyDown }),
              h('p', { className: 'mmp-caption' }, t('settingsPromptNote'))),
            h('div', { className: 'mmp-row mmp-wrap' },
              h(Button, { size: 'sm', variant: 'primary', disabled: saving || !dirty, onClick: () => void save() }, saving ? t('settingsSaving') : t('save')),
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
.mmp-row{display:flex;align-items:center;gap:6px;min-width:0}
.mmp-wrap{flex-wrap:wrap}
.mmp-min0{min-width:0}
.mmp-gap-xs{gap:6px}
.mmp-gap-md{gap:14px}
.mmp-pad-x{padding:0 14px}
.mmp-ellip{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.mmp-caption{font-size:12px;color:var(--dsw-alias-label-tertiary);line-height:1.45}
.mmp-err{margin:0;font-size:12px;color:var(--dsw-alias-state-error-primary)}
.mmp-body-note{margin:0;font-size:13px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
.mmp-field-lbl{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}

.mmp-inbox{display:grid;grid-template-columns:272px minmax(0,1fr);height:100%;min-height:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.mmp-conv-root{display:flex;flex-direction:column;height:100%;min-height:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.mmp-sidebar{display:flex;flex-direction:column;min-height:0;border-right:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.mmp-side-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:14px 12px 8px}
.mmp-side-title{margin:0;font-size:14.5px;font-weight:600;color:var(--dsw-alias-label-primary)}
.mmp-side-controls{display:flex;flex-direction:column;gap:8px;padding:0 12px 10px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.mmp-search-wrap{position:relative;display:flex;align-items:center}
.mmp-search-ico{position:absolute;left:10px;color:var(--dsw-alias-label-tertiary);pointer-events:none}
.mmp-search-in{width:100%;padding-left:30px}
.mmp-list{flex:1 1 auto;min-height:0;overflow-y:auto;padding:6px;display:flex;flex-direction:column;gap:2px}
.mmp-empty-list{padding:24px 12px;text-align:center}
.mmp-list-item{display:flex;flex-direction:column;gap:4px;width:100%;padding:9px 10px;border:0;border-radius:var(--dsw-radius-md,10px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background-color 120ms}
.mmp-list-item.is-active{background:var(--dsw-alias-interactive-bg-hover)}
.mmp-list-top{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.mmp-list-title{font-size:13.5px;font-weight:500;color:var(--dsw-alias-label-primary)}
.mmp-list-item.is-active .mmp-list-title{font-weight:600}
.mmp-list-excerpt{margin:0;font-size:12px;line-height:1.4;color:var(--dsw-alias-label-tertiary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.mmp-list-foot{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.mmp-dot-lbl{font-size:11px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.mmp-dot-lbl.is-warn{color:var(--dsw-alias-state-warn-primary)}
.mmp-dot-lbl.is-ink{color:var(--dsw-alias-state-error-primary)}

.mmp-detail{display:flex;flex-direction:column;min-width:0;min-height:0;background:var(--dsw-alias-bg-base)}
.mmp-reader-shell{position:relative;display:flex;flex-direction:column;flex:1 1 auto;min-height:0;min-width:0}
.mmp-doc-topbar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 18px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);flex-wrap:wrap}
.mmp-ver-pill{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary);padding:2px 6px}
.mmp-rt-pill{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--dsw-alias-label-tertiary)}
.mmp-split-btn{display:inline-flex;align-items:center;gap:2px}
.mmp-mobile-back{display:none}
.mmp-update-strip{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 18px;background:var(--dsw-alias-state-warn-tertiary);font-size:12.5px;color:var(--dsw-alias-label-primary)}
.mmp-err-strip{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 18px;background:var(--dsw-alias-state-error-tertiary,var(--dsw-alias-bg-layer-2));font-size:12.5px;color:var(--dsw-alias-state-error-primary)}

.mmp-tool-dock{display:flex;justify-content:center;padding:8px 14px 2px;pointer-events:none}
.mmp-tool-pill{pointer-events:auto;display:inline-flex;align-items:center;gap:2px;padding:3px 6px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-elevation-prominent);flex-wrap:wrap}
.mmp-tool-sep{width:.5px;height:16px;margin:0 4px;background:var(--dsw-alias-border-l2)}
.mmp-color-dot{width:16px;height:16px;padding:0;margin:0 2px;border:2px solid transparent;border-radius:999px;background:var(--ink);cursor:pointer;transition:transform 100ms}
.mmp-color-dot.is-active{border-color:var(--dsw-alias-label-primary);transform:scale(1.12)}

.mmp-doc-scroll{position:relative;flex:1 1 auto;min-height:0;overflow-y:auto;padding:12px 24px 48px}
.mmp-paper{position:relative;max-width:820px;margin:0 auto;padding:12px 16px 64px;min-height:100%}
.mmp-paper.is-drawing{user-select:none;-webkit-user-select:none}
.mmp-paper-head{display:flex;flex-direction:column;gap:12px;margin-bottom:20px;padding-bottom:14px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.mmp-doc-title{margin:0;font-size:24px;font-weight:650;line-height:1.3;letter-spacing:-0.015em;color:var(--dsw-alias-label-primary)}
.mmp-att-tabs{display:flex;overflow-x:auto}
.mmp-doc-body{display:flex;flex-direction:column;gap:14px}
.mmp-doc-flow{display:flex;flex-direction:column;gap:14px}
.mmp-md-seg{font-size:15px;line-height:1.75;color:var(--dsw-alias-label-primary)}

.mmp-vis{margin:4px 0;padding:12px 14px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1)}
.mmp-vis-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.mmp-vis-title{font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-secondary)}
.mmp-hbar-list{display:flex;flex-direction:column;gap:8px}
.mmp-hbar-row{display:grid;grid-template-columns:minmax(72px,140px) minmax(0,1fr) auto;align-items:center;gap:10px;font-size:13px;padding:2px 4px;border-radius:6px}
.mmp-hbar-row.is-hi{background:var(--dsw-alias-interactive-bg-hover)}
.mmp-hbar-lbl{color:var(--dsw-alias-label-primary)}
.mmp-hbar-track{height:12px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);overflow:hidden}
.mmp-hbar-fill{height:100%;border-radius:999px;transition:width 180ms ease}
.mmp-hbar-val{font-size:12px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.mmp-svg-scroll{overflow-x:auto}
.mmp-chart-svg{display:block;width:100%;max-height:300px;height:auto}
.mmp-svg-val{font-size:11px;font-weight:600;fill:var(--dsw-alias-label-primary)}
.mmp-svg-lbl{font-size:11px;fill:var(--dsw-alias-label-tertiary)}
.mmp-svg-node{font-size:12px;font-weight:500;fill:var(--dsw-alias-label-primary)}
.mmp-donut-wrap{display:flex;align-items:center;gap:20px;flex-wrap:wrap}
.mmp-donut-svg{width:144px;height:144px;flex:none}
.mmp-donut-legend{flex:1 1 180px;display:flex;flex-direction:column;gap:6px}
.mmp-donut-row{display:flex;align-items:center;gap:8px;font-size:12.5px;padding:2px 6px;border-radius:6px}
.mmp-donut-row.is-hi{background:var(--dsw-alias-interactive-bg-hover)}
.mmp-donut-dot{width:9px;height:9px;border-radius:999px;flex:none}
.mmp-svg-img-wrap{display:flex;justify-content:center;overflow-x:auto}
.mmp-svg-img{max-width:100%;height:auto}

.mmp-decisions{display:flex;flex-direction:column;gap:12px;margin-top:12px;padding-top:16px;border-top:.5px solid var(--dsw-alias-border-l1)}
.mmp-dec-block{display:flex;flex-direction:column;gap:8px}
.mmp-dec-opts{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.mmp-att-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.mmp-att-diff{display:flex;flex-direction:column;gap:10px;padding:16px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1)}

.mmp-overlay{position:absolute;inset:0;pointer-events:none;z-index:10}
.mmp-overlay.is-active{pointer-events:auto;cursor:crosshair;touch-action:none}
.mmp-overlay-svg{display:block;width:100%;height:100%;overflow:visible}
.mmp-pin-badge{position:absolute;pointer-events:auto;display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:20px;padding:0 5px;border:1.5px solid var(--dsw-alias-bg-base);border-radius:999px;background:var(--ink);color:#fff;font:600 10.5px/1 var(--ds-font-family-code,ui-monospace,monospace);cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.22);z-index:12;transition:transform 120ms}
.mmp-pin-badge.is-sent{opacity:.72}
.mmp-pin-badge.is-open{transform:scale(1.12)}
.mmp-pin-badge.is-flash,.mmp-shape-pulse{animation:mmp-pulse 1.8s ease-out}
@keyframes mmp-pulse{0%{filter:drop-shadow(0 0 8px var(--dsw-alias-state-error-primary))}100%{filter:none}}

.mmp-sel-pop{position:absolute;z-index:20;padding:3px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-elevation-prominent)}
.mmp-pop{position:absolute;z-index:25;width:min(300px,calc(100% - 16px));padding:10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-elevation-prominent);display:flex;flex-direction:column;gap:8px;pointer-events:auto}
.mmp-pop-head{display:flex;align-items:center;justify-content:space-between;gap:4px}
.mmp-pop-id{font:600 11.5px/1 var(--ds-font-family-code,ui-monospace,monospace);color:var(--dsw-alias-state-error-primary)}
.mmp-pop-intents{display:flex;align-items:center;gap:2px;flex-wrap:wrap}
.mmp-pop-quote{max-height:56px;overflow:hidden}
.mmp-pop-row{display:flex;align-items:center;gap:6px}
.mmp-pop-row>*:first-child{flex:1 1 auto;min-width:0}

.mmp-reply-dock{flex:none;border-top:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}
.mmp-reply-bar{max-width:852px;margin:0 auto;display:flex;align-items:center;gap:8px;padding:10px 16px;flex-wrap:wrap}
.mmp-reply-input-wrap{flex:1 1 220px;min-width:0}
.mmp-tray-sheet{max-width:852px;margin:0 auto;max-height:220px;overflow-y:auto;padding:10px 16px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;gap:8px}
.mmp-tray-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.mmp-tray-items{display:flex;flex-direction:column;gap:6px}
.mmp-tray-row{display:flex;align-items:center;gap:8px;min-width:0}
.mmp-tray-row.is-sent{opacity:.75}
.mmp-tray-jump{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:8px;padding:4px 6px;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;text-align:left;cursor:pointer}
.mmp-tray-tag{flex:none;font:600 11px/1 var(--ds-font-family-code,ui-monospace,monospace);color:var(--dsw-alias-state-error-primary)}
.mmp-toast-jump{position:fixed;right:20px;bottom:76px;z-index:40}

.mmp-empty-state{flex:1 1 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:36px 24px;text-align:center;max-width:500px;margin:0 auto}
.mmp-empty-ico{color:var(--dsw-alias-label-tertiary)}
.mmp-empty-title{margin:0;font-size:16px;font-weight:600;color:var(--dsw-alias-label-primary)}
.mmp-empty-desc{margin:0;font-size:13px;line-height:1.55;color:var(--dsw-alias-label-secondary)}

[role="dialog"].mmp-modal{box-sizing:border-box;width:min(500px,100%);max-height:calc(100dvh - 48px)}
.mmp-modal-body{min-height:0;overflow-y:auto}
.mmp-textarea{box-sizing:border-box;width:100%;min-width:0;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:1.5;resize:vertical}
.mmp-textarea:focus{border-color:var(--dsw-alias-state-business-primary);outline:none}
.mmp-set-root{display:flex;flex-direction:column;gap:14px;max-width:640px}
.mmp-set-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.mmp-set-title{margin:0;font-size:16px;font-weight:600;color:var(--dsw-alias-label-primary)}
.mmp-set-card{padding:14px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1)}
.mmp-set-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}
.mmp-sel-btn{width:100%;justify-content:space-between}
.mmp-sel-lbl{flex:1 1 auto;text-align:left}
.mmp-sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}

@media (hover:hover){
  .mmp-list-item:hover,.mmp-tray-jump:hover{background:var(--dsw-alias-interactive-bg-hover)}
  .mmp-pin-badge:hover{transform:scale(1.12)}
}
@media (max-width:860px){
  .mmp-inbox{grid-template-columns:minmax(0,1fr)}
  .mmp-inbox:not(.is-detail) .mmp-detail{display:none}
  .mmp-inbox.is-detail .mmp-sidebar{display:none}
  .mmp-mobile-back{display:inline-flex}
  .mmp-hide-sm{display:none}
  .mmp-doc-scroll{padding:8px 10px 40px}
  .mmp-paper{padding:8px 10px 56px}
  .mmp-reply-bar{padding:8px 12px}
}
@media (max-width:768px),(pointer:coarse){
  .mmp-textarea,.mmp-search-in{font-size:16px}
}
` },
    },
  }),
})
