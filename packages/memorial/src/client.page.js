window.__ModuleLoader__.load({
  id: 'dsh-memorial',
  chunk: 'client.page.js',
  factory(require) {
    const React = require('react')
    const {
      Button, Checkbox, CodeBlock, DisclosureRow, ImageLightbox, Input, MarkdownText,
      Menu, Modal, SegmentedTabs, StateDot, Tag, Toast, Tooltip,
      writeClipboard,
      IconCheckCircleOutlineRegular, IconCheckOutlineRegular, IconChevronDownOutlineRegular,
      IconChevronLeftOutlineRegular, IconCloseOutlineRegular, IconCodeOutlineRegular,
      IconEditOutlineRegular, IconEllipsisOutlineRegular,
      IconEyeOffOutlineRegular, IconEyeOutlineRegular,
      IconNewChatOutlineRegular, IconPaperPlaneOutlineRegular, IconPaperclipOutlineRegular,
      IconPinOutlineRegular,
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
      resetFilter: 'Show all',
      emptySessionTitle: 'No Memorial for This Session Yet',
      emptySessionDesc: 'Generate a clean Markdown brief silently in the background without posting to this chat.',
      createFocusLabel: 'Focus topic (optional)',
      createFocusPh: 'Optional focus or topic (e.g. latency analysis, design trade-offs)…',
      createQuietHint: 'Runs silently in the background without modifying this conversation.',
      creatingSilentStatus: 'Generating silently in the background…',
      generateBtn: 'Generate Memorial',
      updateBtn: 'Update',
      newMemorialBtn: 'New Memorial',
      newMemorialTip: 'Generate another Memorial in this session',
      generating: 'Generating…',
      cancelGen: 'Cancel',
      genCustomItem: 'Choose model or prompt…',
      updateCustomItem: 'Update with custom model/prompt…',
      newMemorialCollectItem: 'Collect artifacts as new Memorial',
      sessionSwitcherLabel: 'Memorials in this session',
      sessionCountBadge: '{n} briefs',
      siblingCountBtn: '{n} in session',
      fromSessionCount: '{title} · {n} briefs',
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
      uploadAssetBtn: 'Upload Image / Asset…',
      uploadBtnShort: 'Upload',
      uploadingToast: 'Uploading…',
      uploadedToast: 'Uploaded {name}',
      uploadFailedToast: 'Upload failed: {msg}',
      dropAssetHint: 'Drop image or file to attach to this Memorial',
      lightboxDialog: 'Image preview',
      assetsTitle: 'Assets ({n})',
      assetCopyMd: 'Copy Markdown link',
      assetCopiedMd: 'Markdown link copied',
      assetOpenLightbox: 'Preview image',
      assetOpenSidebar: 'Open in sidebar',
      assetRemove: 'Remove asset',
      assetKindCanvas: 'Canvas',
      assetKindPdf: 'PDF',
      assetKindVideo: 'Video',
      recollectItem: 'Re-collect session artifacts',
      deleteMemorial: 'Delete Memorial',
      deleteConfirmTitle: 'Delete this Memorial?',
      deleteConfirmBody: 'Removes the stored memorial and annotations. Original chat stays untouched.',
      deleteFilesTitle: 'Also delete linked workspace files (optional)',
      deleteFilesSelectAll: 'Select all',
      deleteFilesClearAll: 'Clear',
      deleteFilesWarn: 'Permanently deletes {n} selected local file(s). This cannot be undone.',
      deleteBtn: 'Delete',
      deleteBtnWithFiles: 'Delete & remove {n} file(s)',
      deletePartialFail: 'Memorial deleted, but {n} file(s) could not be removed.',
      cancel: 'Cancel',
      save: 'Save',
      add: 'Add',
      close: 'Close',
      done: 'Done',
      statusNeedsDecision: 'Decision',
      statusUnread: 'Unread',
      statusAwaiting: 'Awaiting revision',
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
      toolRead: 'Select / Read (V)',
      toolFreehand: 'Freehand Pen (P)',
      toolRect: 'Rectangle (R)',
      toolEllipse: 'Ellipse (O)',
      toolArrow: 'Arrow (A)',
      toolPin: 'Pin Note (T)',
      toolEraser: 'Eraser (E)',
      toolDeleteSel: 'Delete selected (Del)',
      toolUndo: 'Undo last mark (⌘Z)',
      toolHideLayer: 'Hide annotations layer',
      toolShowLayer: 'Show annotations layer',
      toolDrag: 'Drag to move (double-click to reset)',
      toolCollapse: 'Collapse toolbar',
      toolExpand: 'Expand annotation tools',
      toolAnnotate: 'Annotate',
      widthMenuLabel: 'Reading width',
      widthNarrow: 'Narrow',
      widthMedium: 'Comfortable',
      widthWide: 'Wide',
      widthFull: 'Full',
      widthDragHint: 'Drag edge to adjust reading width (double-click to reset)',
      colorVermilion: 'Vermilion ink',
      colorAmber: 'Amber highlight',
      colorBlue: 'Blue ink',
      annotateSelection: 'Annotate selection',
      selAnnotate: 'Annotate',
      selAsk: 'Ask',
      selCopy: 'Copy quote',
      selCopied: 'Quote copied',
      selToolbarLabel: 'Selection actions',
      notePh: 'Add a quick note (optional for drawings)…',
      marginNotesLabel: 'Margin annotations',
      clickToEditNote: 'Click to edit note',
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
      approvedNextToast: 'Marked as reviewed · next',
      approvedAllDoneToast: 'All caught up in this view',
      reopenedToast: 'Reopened for review',
      pickedCountTag: '{n} selected',
      convComposerHint: 'Typing in chat below also attaches these notes',
      collectedToast: 'Collected session artifacts',
      generatedToast: 'Updated to v{v} ({model})',
      generatedAgentToast: 'Requested update via session model ({model})',
      createdToast: 'Created Memorial ({model})',
      createdAgentToast: 'Requested new Memorial via session model ({model})',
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
      genModalCreateTitle: 'New Memorial',
      genModalUpdateTitle: 'Update Memorial (Custom Model or Prompt)',
      genAdvancedOptions: 'Advanced: model & prompt',
      genModelLabel: 'Model',
      genEffortLabel: 'Reasoning Effort',
      genPromptLabel: 'Prompt Override (optional for this run)',
      genPromptPh: 'Leave blank to use saved settings or built-in default…',
      genCreatePromptPh: 'Describe the topic or focus for this new Memorial (optional)…',
      genConfirm: 'Start Generating',
      modelFollowSession: 'Follow session model',
      modelFollowSessionNamed: 'Follow session ({model})',
      effortDefault: 'Model default',
      modelMissing: '(unavailable)',
      settingsTitle: 'Memorial Generator',
      settingsDesc: 'Follow each session’s active model by default, or pick a dedicated model and custom prompt. Custom prompts also apply to the memorial skill.',
      settingsModelLabel: 'Default Generator Model',
      settingsModelHint: 'Follows each session’s model silently in the background (ACP sessions match or fall back to a standard background LLM without posting to chat). Pick a fixed model to always use it.',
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
      codeLabel: 'Code',
      codeWrap: 'Wrap lines',
      codeUnwrap: 'Disable wrap',
      footnotesLabel: 'Footnotes',
      tocTitle: 'Outline',
      tocShow: 'Show outline',
      tocHide: 'Collapse outline',
      sidebarCollapse: 'Collapse list',
      sidebarExpand: 'Show list',
      sidebarResizeHint: 'Drag to resize list (double-click to reset)',
      inboxGroupView: 'Group by session',
      inboxFlatView: 'Ungrouped list',
      inboxShortcutsHint: 'J/K navigate · E review',
      clearSearch: 'Clear search',
      justNow: 'just now',
      minsAgo: '{n}m',
      hoursAgo: '{n}h',
      daysAgo: '{n}d',
      draftCountTag: '{n}',
      lastDispatchLabel: 'Sent: {summary}',
      pinItem: 'Pin to top',
      unpinItem: 'Unpin',
      pinnedToast: 'Pinned to top',
      unpinnedToast: 'Unpinned',
      renameItem: 'Rename…',
      renameTitle: 'Rename Memorial',
      renamePh: 'Enter a clear title…',
      renameReq: 'Title cannot be empty.',
      renameHint: 'Double-click to rename',
      renamedToast: 'Renamed',
      markNeedsDecision: 'Flag for Decision',
      markUnread: 'Mark Unread',
      filterThisSession: 'Only this session',
      bulkReviewSession: 'Mark all in session reviewed',
      bulkReviewedToast: 'Marked {n} memorial(s) reviewed',
      menuBack: 'Back',
      dropToStatusHint: 'Drop onto status tab',
      dropFilesToCard: 'Drop to attach',
      movedStatusToast: 'Moved to {status}',
      reorderedToast: 'Order updated',
      newInSessionItem: 'New Memorial in this session…',
      sessionFilterClear: 'Show all sessions',
      dropStatusPending: 'Unread',
      dropStatusDecision: 'Decision',
      dropStatusDone: 'Reviewed',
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
      resetFilter: '查看全部',
      emptySessionTitle: '本会话暂无奏折',
      emptySessionDesc: '后台静默提炼成清晰可读的 Markdown 奏折，不向原对话发送任何消息。',
      createFocusLabel: '聚焦主题（可选）',
      createFocusPh: '可选：指定想聚焦的主题（如「性能排查」「方案取舍」），留空则整场总结…',
      createQuietHint: '全程在后台静默生成，不会污染原对话记录。',
      creatingSilentStatus: '正在后台静默生成奏折，不影响原对话…',
      generateBtn: '生成奏折',
      updateBtn: '更新奏折',
      newMemorialBtn: '新建奏折',
      newMemorialTip: '在本会话新建一份奏折',
      generating: '生成中…',
      cancelGen: '取消',
      genCustomItem: '选择模型或自定义提示词…',
      updateCustomItem: '指定模型或提示词更新当前奏折…',
      newMemorialCollectItem: '收纳产物为新奏折',
      sessionSwitcherLabel: '本会话奏折列表',
      sessionCountBadge: '{n} 份',
      siblingCountBtn: '同会话 {n} 份',
      fromSessionCount: '{title} · {n} 份',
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
      uploadAssetBtn: '上传图片 / 资产…',
      uploadBtnShort: '上传',
      uploadingToast: '正在上传…',
      uploadedToast: '已上传 {name}',
      uploadFailedToast: '上传失败：{msg}',
      dropAssetHint: '松开即可上传图片或资产到此奏折',
      lightboxDialog: '图片预览',
      assetsTitle: '资产 ({n})',
      assetCopyMd: '复制 Markdown 引用',
      assetCopiedMd: '已复制 Markdown 引用',
      assetOpenLightbox: '放大预览',
      assetOpenSidebar: '右侧栏打开',
      assetRemove: '移除资产',
      assetKindCanvas: '画布',
      assetKindPdf: 'PDF',
      assetKindVideo: '视频',
      recollectItem: '重新收纳本会话产物',
      deleteMemorial: '删除奏折',
      deleteConfirmTitle: '删除此份奏折？',
      deleteConfirmBody: '仅删除已存奏折与标注，不影响原对话。',
      deleteFilesTitle: '同时删除关联本地文件（可选）',
      deleteFilesSelectAll: '全选',
      deleteFilesClearAll: '取消全选',
      deleteFilesWarn: '将永久删除选中的 {n} 个本地文件，无法撤销。',
      deleteBtn: '删除奏折',
      deleteBtnWithFiles: '删除奏折并删 {n} 个文件',
      deletePartialFail: '奏折已删除，但有 {n} 个文件未能删除。',
      cancel: '取消',
      save: '保存',
      add: '添加',
      close: '关闭',
      done: '完成',
      statusNeedsDecision: '待批示',
      statusUnread: '未阅',
      statusAwaiting: '待修订',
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
      toolRead: '选择 / 阅读 (V)',
      toolFreehand: '自由画笔 (P)',
      toolRect: '矩形框选 (R)',
      toolEllipse: '椭圆圈画 (O)',
      toolArrow: '箭头指引 (A)',
      toolPin: '图钉便签 (T)',
      toolEraser: '橡皮擦 (E)',
      toolDeleteSel: '删除选中 (Del)',
      toolUndo: '撤销上一笔 (⌘Z)',
      toolHideLayer: '隐藏批注层',
      toolShowLayer: '显示批注层',
      toolDrag: '拖动移动位置（双击复位）',
      toolCollapse: '折叠工具栏',
      toolExpand: '展开批注工具栏',
      toolAnnotate: '批注',
      widthMenuLabel: '阅读宽度',
      widthNarrow: '窄版',
      widthMedium: '适中',
      widthWide: '宽版',
      widthFull: '全宽',
      widthDragHint: '拖动边缘调节阅读宽度（双击恢复适中）',
      colorVermilion: '朱红',
      colorAmber: '琥珀黄',
      colorBlue: '标蓝',
      annotateSelection: '划词朱批',
      selAnnotate: '朱批',
      selAsk: '追问',
      selCopy: '复制摘录',
      selCopied: '已复制摘录',
      selToolbarLabel: '划词操作',
      notePh: '写一句批示（纯画图可留空直接回车）…',
      marginNotesLabel: '旁批朱批',
      clickToEditNote: '点击编辑批示',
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
      approvedNextToast: '已标为阅毕，已切至下一份',
      approvedAllDoneToast: '当前列表已全部阅毕',
      reopenedToast: '已重新标为待阅',
      pickedCountTag: '已选 {n} 项',
      convComposerHint: '在下方对话输入框直接发言也会自动附带',
      collectedToast: '已收纳本会话产物',
      generatedToast: '已更新到 v{v}（{model}）',
      generatedAgentToast: '已交由当前会话模型（{model}）更新奏折',
      createdToast: '已新建奏折（{model}）',
      createdAgentToast: '已交由当前会话模型（{model}）新建奏折',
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
      genModalCreateTitle: '新建奏折',
      genModalUpdateTitle: '更新当前奏折（指定模型或提示词）',
      genAdvancedOptions: '高级：切换模型或自定义提示词',
      genModelLabel: '模型',
      genEffortLabel: '推理强度',
      genPromptLabel: '本次临时提示词覆盖（可选）',
      genPromptPh: '留空则沿用设置中的提示词或内置默认…',
      genCreatePromptPh: '说明这份新奏折的主题或侧重点（留空沿用默认提示词）…',
      genConfirm: '开始生成',
      modelFollowSession: '跟随当前会话模型',
      modelFollowSessionNamed: '跟随会话模型（{model}）',
      effortDefault: '模型默认',
      modelMissing: '（不可用）',
      settingsTitle: '奏折生成设置',
      settingsDesc: '默认跟随各会话当前使用的模型，也可单独指定固定模型与自定义提示词。自定义提示词会同时生效于主会话的 memorial 技能。',
      settingsModelLabel: '默认生成模型',
      settingsModelHint: '留空则自动匹配后台模型静默生成（原生会话沿用当前模型，ACP 会话自动映射或回退到可用后台 LLM，绝不向原对话发消息）。也可固定指定独立模型。',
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
      codeLabel: '代码',
      codeWrap: '自动换行',
      codeUnwrap: '取消换行',
      footnotesLabel: '脚注',
      tocTitle: '目录',
      tocShow: '展开目录',
      tocHide: '收起目录',
      sidebarCollapse: '收起奏折列表',
      sidebarExpand: '展开奏折列表',
      sidebarResizeHint: '拖动调节列表宽度（双击恢复默认）',
      inboxGroupView: '按会话分组',
      inboxFlatView: '取消分组',
      inboxShortcutsHint: 'J/K 切换 · E 阅毕',
      clearSearch: '清空搜索',
      justNow: '刚刚',
      minsAgo: '{n}分钟',
      hoursAgo: '{n}小时',
      daysAgo: '{n}天',
      draftCountTag: '{n}',
      lastDispatchLabel: '已发回：{summary}',
      pinItem: '置顶',
      unpinItem: '取消置顶',
      pinnedToast: '已置顶',
      unpinnedToast: '已取消置顶',
      renameItem: '重命名…',
      renameTitle: '重命名奏折',
      renamePh: '输入新的奏折标题…',
      renameReq: '标题不能为空。',
      renameHint: '双击可重命名标题',
      renamedToast: '已重命名',
      markNeedsDecision: '标为待批示',
      markUnread: '标为未阅',
      filterThisSession: '仅看此会话奏折',
      bulkReviewSession: '本会话全部标为阅毕',
      bulkReviewedToast: '已将 {n} 份奏折标为阅毕',
      menuBack: '返回',
      dropToStatusHint: '拖到状态栏改状态',
      dropFilesToCard: '松开即可附加到该奏折',
      movedStatusToast: '已切换为「{status}」',
      reorderedToast: '排序已更新',
      newInSessionItem: '在此会话新建奏折…',
      sessionFilterClear: '清除会话筛选',
      dropStatusPending: '标为待阅',
      dropStatusDecision: '标为待批示',
      dropStatusDone: '标为已阅',
    }

    const INTENTS = ['fix', 'spec', 'evidence', 'question']
    const SHAPE_COLORS = ['vermilion', 'amber', 'blue']
    const MEMORIAL_DRAG_MIME = 'application/x-dsh-memorial'
    const STORAGE_WIDTH = 'dsh.memorial.paperWidth'
    const STORAGE_TOOLBAR_COLLAPSED = 'dsh.memorial.toolbarCollapsed'
    const STORAGE_TOOLBAR_POS = 'dsh.memorial.toolbarPos'
    const STORAGE_TOC_OPEN = 'dsh.memorial.tocOpen'
    const STORAGE_SIDEBAR_COLLAPSED = 'dsh.memorial.sidebarCollapsed'
    const STORAGE_SIDEBAR_WIDTH = 'dsh.memorial.sidebarWidth'
    const STORAGE_INBOX_GROUP = 'dsh-memorial-inbox-group'
    const SIDEBAR_DEFAULT = 328
    const SIDEBAR_MIN = 256
    const SIDEBAR_MAX = 460
    const WIDTH_DEFAULT = 920
    const WIDTH_MIN = 560
    const WIDTH_MAX = 1600
    const WIDTH_PRESETS = [
      { id: '720', value: 720, key: 'widthNarrow', detail: '720px' },
      { id: '920', value: 920, key: 'widthMedium', detail: '920px' },
      { id: '1160', value: 1160, key: 'widthWide', detail: '1160px' },
      { id: 'full', value: 'full', key: 'widthFull', detail: '100%' },
    ]

    function readStoredPaperWidth() {
      if (typeof localStorage === 'undefined') return WIDTH_DEFAULT
      try {
        const raw = localStorage.getItem(STORAGE_WIDTH)
        if (!raw) return WIDTH_DEFAULT
        if (raw === 'full') return 'full'
        const n = Number(raw)
        if (Number.isFinite(n) && n >= WIDTH_MIN && n <= WIDTH_MAX) return Math.round(n)
      } catch {}
      return WIDTH_DEFAULT
    }

    function readStoredSidebarWidth() {
      if (typeof localStorage === 'undefined') return SIDEBAR_DEFAULT
      try {
        const n = Number(localStorage.getItem(STORAGE_SIDEBAR_WIDTH))
        if (Number.isFinite(n) && n >= SIDEBAR_MIN && n <= SIDEBAR_MAX) return Math.round(n)
      } catch {}
      return SIDEBAR_DEFAULT
    }

    function readStoredBool(key, fallback = false) {
      if (typeof localStorage === 'undefined') return fallback
      try {
        const raw = localStorage.getItem(key)
        if (raw === '1') return true
        if (raw === '0') return false
      } catch {}
      return fallback
    }

    function readStoredToolbarPos() {
      if (typeof localStorage === 'undefined') return null
      try {
        const raw = localStorage.getItem(STORAGE_TOOLBAR_POS)
        if (!raw) return null
        const parsed = JSON.parse(raw)
        if (parsed && Number.isFinite(parsed.x) && Number.isFinite(parsed.y)) {
          return { x: Math.round(parsed.x), y: Math.round(parsed.y) }
        }
      } catch {}
      return null
    }

    function writeStored(key, value) {
      if (typeof localStorage === 'undefined') return
      try {
        if (value == null) localStorage.removeItem(key)
        else localStorage.setItem(key, String(value))
      } catch {}
    }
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

    function isAwaitingRevision(item) {
      return Boolean(
        item
        && item.reviewStatus !== 'done'
        && item.lastDispatch
        && item.lastDispatch.mode === 'revise'
        && item.lastDispatch.observedVersion >= item.currentVersion,
      )
    }

    function shouldIgnoreShortcut(e) {
      if (isImeComposing(e)) return true
      const activeEl = typeof document !== 'undefined' ? document.activeElement : null
      for (const el of [e.target, activeEl]) {
        if (!el) continue
        const tag = el.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A' || el.isContentEditable) {
          return true
        }
      }
      if (typeof document !== 'undefined' && document.querySelector('[role="dialog"], [role="menu"]')) {
        return true
      }
      return false
    }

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

    const IMAGE_EXT_RE = /\.(?:png|jpe?g|webp|gif|avif|bmp|ico)$/i
    const VIDEO_EXT_RE = /\.(?:mp4|webm)$/i
    const PDF_EXT_RE = /\.pdf$/i
    const CANVAS_EXT_RE = /\.canvas\.(?:tsx|html|svg)$/i
    const MEMORIAL_ASSETS_DIR_RE = /(?:^|[\\/])\.dsh[\\/]memorial-assets[\\/]/
    const REMOTE_URL_RE = /^(?:https?|data|blob|mailto|javascript):/i

    function resolveMemorialAssetUrl(memorialId, value, workspacePath) {
      if (typeof value !== 'string') return undefined
      const stripped = value.trim().split(/[?#]/u)[0] ?? ''
      if (!stripped) return undefined
      let cleanPath
      try { cleanPath = decodeURIComponent(stripped) } catch { return undefined }
      if (!cleanPath || REMOTE_URL_RE.test(cleanPath)) return undefined
      const base = typeof document !== 'undefined' && document.baseURI ? document.baseURI : 'http://localhost/'
      try {
        if (base.startsWith('dsh-app://app/')) {
          const isAbs = cleanPath.startsWith('/') || /^[A-Za-z]:[/\\]/.test(cleanPath)
          const abs = isAbs
            ? cleanPath
            : (workspacePath ? `${String(workspacePath).replace(/[/\\]+$/, '')}/${cleanPath.replace(/^\.\//, '')}` : '')
          if (!abs) return undefined
          return new URL(`api/file?path=${encodeURIComponent(abs)}`, base).href
        }
        if (!memorialId) return undefined
        return new URL(`/memorial/asset?memorialId=${encodeURIComponent(memorialId)}&path=${encodeURIComponent(cleanPath)}`, base).href
      } catch {
        return undefined
      }
    }

    function toRelativeAssetPath(filePath, workspacePath) {
      const normPath = String(filePath ?? '').replace(/\\/g, '/')
      const normWs = String(workspacePath ?? '').replace(/\\/g, '/').replace(/\/+$/, '')
      if (normWs && normPath.startsWith(`${normWs}/`)) return normPath.slice(normWs.length + 1)
      return normPath
    }

    function classifyVisualAsset(att) {
      if (!att || typeof att !== 'object') return ''
      const p = typeof att.path === 'string' ? att.path.trim() : ''
      if (att.kind === 'canvas' || (p && CANVAS_EXT_RE.test(p))) return 'canvas'
      if (p && (att.kind === 'image' || IMAGE_EXT_RE.test(p))) return 'image'
      if (p && VIDEO_EXT_RE.test(p)) return 'video'
      if (p && PDF_EXT_RE.test(p)) return 'pdf'
      return ''
    }

    function extractBodyAssetPaths(markdown) {
      const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n')
      const out = []
      let fence = null
      const imgRe = /!\[[^\]]*\]\(\s*(?:<([^>\n]+)>|([^\s)]+))(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g
      for (const rawLine of lines) {
        const trimmed = rawLine.trim()
        const fenceMatch = /^(`{3,}|~{3,})/.exec(trimmed)
        if (fenceMatch) {
          if (!fence) fence = fenceMatch[1][0]
          else if (trimmed.startsWith(fence.repeat(3))) fence = null
          continue
        }
        if (fence) continue
        imgRe.lastIndex = 0
        let m
        while ((m = imgRe.exec(rawLine)) !== null) {
          const rawDest = (m[1] ?? m[2] ?? '').trim().split(/[?#]/u)[0] ?? ''
          if (!rawDest || REMOTE_URL_RE.test(rawDest)) continue
          let decoded = rawDest
          try { decoded = decodeURIComponent(rawDest) } catch {}
          if (MEMORIAL_ASSETS_DIR_RE.test(decoded)) out.push(decoded)
        }
      }
      return out
    }

    function readFileAsDataUrl(file) {
      return new Promise((resolve, reject) => {
        if (typeof FileReader !== 'function') {
          reject(new Error('FileReader unavailable'))
          return
        }
        const reader = new FileReader()
        reader.addEventListener('load', () => resolve(String(reader.result || '')), { once: true })
        reader.addEventListener('error', () => reject(reader.error || new Error('Failed to read file')), { once: true })
        reader.readAsDataURL(file)
      })
    }

    function hasDraggedFiles(e) {
      const types = e?.dataTransfer?.types
      if (!types) return false
      return Array.from(types).includes('Files')
    }

    function buildReorderedIds(list, srcId, targetId, pos) {
      const ids = list.map(m => m.id).filter(id => id !== srcId)
      const targetIdx = ids.indexOf(targetId)
      if (targetIdx < 0) return null
      ids.splice(pos === 'after' ? targetIdx + 1 : targetIdx, 0, srcId)
      return ids
    }

    function memorialMarkdownText(memorial) {
      const rev = memorial?.revisions?.[memorial.revisions.length - 1]
      const body = stripLeadingH1(rev?.body || rev?.summary?.conclusion || '', memorial?.title || '')
      return `# ${memorial?.title || 'Memorial'}\n\n${body}`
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

    function measureTextPx(str) {
      let w = 0
      for (const ch of String(str ?? '')) {
        w += /[\u2e80-\uffff]/.test(ch) ? 13 : 7.4
      }
      return w
    }

    function wrapNodeLabel(label, maxPx = 168) {
      const clean = String(label ?? '').trim()
      if (!clean) return ['']
      if (measureTextPx(clean) <= maxPx) return [clean]
      const chars = [...clean]
      const totalPx = measureTextPx(clean)
      const targetFirst = Math.min(maxPx, Math.max(maxPx * 0.55, totalPx / 2))
      let line1 = ''
      let idx = 0
      while (idx < chars.length && measureTextPx(line1 + chars[idx]) <= targetFirst) {
        line1 += chars[idx]
        idx += 1
      }
      if (!line1) { line1 = chars[0]; idx = 1 }
      let line2 = chars.slice(idx).join('').trim()
      if (measureTextPx(line2) > maxPx) {
        while (line2.length > 1 && measureTextPx(`${line2}…`) > maxPx) line2 = line2.slice(0, -1)
        line2 = `${line2}…`
      }
      return line2 ? [line1.trim(), line2] : [line1.trim()]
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
        const wrapped = wrapNodeLabel(label, 168)
        const maxLineW = Math.max(...wrapped.map(measureTextPx))
        const nw = Math.max(116, Math.min(204, Math.ceil(maxLineW + 30)))
        const nh = wrapped.length > 1 ? 56 : 42
        if (!nodes.has(id) || m[2] || m[3] || m[4]) {
          nodes.set(id, { id, label, lines: wrapped, shape, w: nw, h: nh })
        }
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
      const sortedLayers = [...columns.entries()].toSorted((a, b) => a[0] - b[0])
      const positions = new Map()
      const gx = horizontal ? 52 : 28
      const gy = horizontal ? 24 : 48
      let maxW = 0
      let maxH = 0
      if (horizontal) {
        let cursorX = 24
        for (const [, list] of sortedLayers) {
          const colW = Math.max(...list.map(n => n.w))
          let cursorY = 24
          for (const node of list) {
            const x = cursorX + Math.round((colW - node.w) / 2)
            const y = cursorY
            positions.set(node.id, { ...node, x, y, cx: x + node.w / 2, cy: y + node.h / 2 })
            cursorY += node.h + gy
            maxW = Math.max(maxW, x + node.w + 24)
            maxH = Math.max(maxH, y + node.h + 24)
          }
          cursorX += colW + gx
        }
      } else {
        let cursorY = 24
        for (const [, list] of sortedLayers) {
          const rowH = Math.max(...list.map(n => n.h))
          let cursorX = 24
          for (const node of list) {
            const x = cursorX
            const y = cursorY + Math.round((rowH - node.h) / 2)
            positions.set(node.id, { ...node, x, y, cx: x + node.w / 2, cy: y + node.h / 2 })
            cursorX += node.w + gx
            maxW = Math.max(maxW, x + node.w + 24)
            maxH = Math.max(maxH, y + node.h + 24)
          }
          cursorY += rowH + gy
        }
      }
      return { horizontal, positions, edges, width: Math.max(320, maxW), height: Math.max(108, maxH) }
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
      const markerId = React.useId()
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
      return h('figure', { className: 'mmp-vis', 'data-chart-summary': summaryAttr },
        h('figcaption', { className: 'mmp-vis-bar' },
          h('span', { className: 'mmp-vis-title' }, 'Mermaid'),
          h(Button, {
            size: 'sm', variant: 'ghost', icon: h(IconCodeOutlineRegular, { size: 13 }),
            onClick: () => setShowSource(true),
          }, t('chartSource'))),
        h('div', { className: 'mmp-svg-scroll' },
          h('svg', {
            viewBox: `0 0 ${parsed.width} ${parsed.height}`,
            width: parsed.width,
            height: parsed.height,
            className: 'mmp-mermaid-svg',
            role: 'img',
            'aria-label': 'Mermaid diagram',
          },
          h('defs', null,
            h('marker', { id: markerId, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6.5, markerHeight: 6.5, orient: 'auto-start-reverse' },
              h('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: 'var(--dsw-alias-label-tertiary)' }))),
          parsed.edges.map((e, i) => {
            const a = parsed.positions.get(e.from)
            const b = parsed.positions.get(e.to)
            if (!a || !b) return null
            const x1 = parsed.horizontal ? a.x + a.w : a.cx
            const y1 = parsed.horizontal ? a.cy : a.y + a.h
            const x2 = parsed.horizontal ? b.x - 4 : b.cx
            const y2 = parsed.horizontal ? b.cy : b.y - 4
            const mx = (x1 + x2) / 2
            const my = (y1 + y2) / 2
            return h('g', { key: `e-${i}` },
              h('path', {
                d: parsed.horizontal ? `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}` : `M ${x1} ${y1} C ${x1} ${my}, ${x2} ${my}, ${x2} ${y2}`,
                fill: 'none', stroke: 'var(--dsw-alias-label-tertiary)', strokeWidth: 1.5, markerEnd: `url(#${markerId})`,
              }),
              e.label ? h('text', { x: mx, y: my - 6, textAnchor: 'middle', className: 'mmp-svg-lbl' }, e.label) : null)
          }),
          [...parsed.positions.values()].map(node => h('g', { key: node.id },
            h('rect', {
              x: node.x, y: node.y, width: node.w, height: node.h,
              rx: node.shape === 'round' ? 20 : 10,
              fill: 'var(--dsw-alias-bg-base)',
              stroke: node.shape === 'diamond' ? 'var(--dsw-alias-state-warn-primary)' : 'var(--dsw-alias-border-l2)',
              strokeWidth: 1.35,
            }),
            node.lines.length > 1
              ? h('text', { x: node.cx, y: node.cy - 5, textAnchor: 'middle', className: 'mmp-svg-node' },
                h('tspan', { x: node.cx, dy: 0 }, node.lines[0]),
                h('tspan', { x: node.cx, dy: 16 }, node.lines[1]))
              : h('text', { x: node.cx, y: node.cy + 4.5, textAnchor: 'middle', className: 'mmp-svg-node' }, node.lines[0]))))))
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

    function normalizeHeadingText(text) {
      return String(text ?? '')
        .replace(/[`*_~#]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase()
    }

    function stripLeadingH1(markdown, title = '') {
      const src = String(markdown ?? '').replace(/\r\n?/g, '\n').trim()
      const match = /^#\s+([^\n]+?)\s*(?:\n+|$)/.exec(src)
      if (!match) return src
      const rest = src.slice(match[0].length).trim()
      if (!rest) return src
      const h1Norm = normalizeHeadingText(match[1])
      const titleNorm = normalizeHeadingText(title)
      if (!titleNorm || h1Norm === titleNorm || titleNorm.includes(h1Norm) || h1Norm.includes(titleNorm)) {
        return rest
      }
      return `## ${match[1].trim()}\n\n${rest}`
    }

    function extractMarkdownHeadings(markdown) {
      const lines = String(markdown ?? '').replace(/\r\n?/g, '\n').split('\n')
      const out = []
      let fence = null
      for (const rawLine of lines) {
        const trimmed = rawLine.trim()
        const fenceMatch = /^(`{3,}|~{3,})/.exec(trimmed)
        if (fenceMatch) {
          if (!fence) fence = fenceMatch[1][0]
          else if (trimmed.startsWith(fence.repeat(3))) fence = null
          continue
        }
        if (fence) continue
        const m = /^(#{2,3})\s+(.+?)\s*#*$/.exec(trimmed)
        if (!m) continue
        const text = m[2]
          .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
          .replace(/[`*_~]/g, '')
          .replace(/\s+/g, ' ')
          .trim()
        if (!text) continue
        out.push({ id: `toc-${out.length}`, level: m[1].length, text, index: out.length })
      }
      return out
    }

    function RichMarkdown({ text, memorialId, workspacePath, t }) {
      const segments = React.useMemo(() => splitMarkdownSegments(text), [text])
      const mdLabels = React.useMemo(() => ({
        code: {
          copyLabel: t('copyCode'),
          copiedLabel: t('copiedCode'),
          toolbarLabels: {
            codeLabel: t('codeLabel'),
            wrapLabel: t('codeWrap'),
            unwrapLabel: t('codeUnwrap'),
          },
        },
        footnotes: t('footnotesLabel'),
      }), [t])
      const pathImages = React.useMemo(() => ({
        resolve: value => resolveMemorialAssetUrl(memorialId, value, workspacePath),
      }), [memorialId, workspacePath])
      return h('div', { className: 'mmp-doc-flow' },
        segments.map(seg => {
          if (seg.kind === 'chart') return h(ChartBlock, { key: seg.key, code: seg.code, t })
          if (seg.kind === 'mermaid') return h(MermaidBlock, { key: seg.key, code: seg.code, t })
          if (seg.kind === 'svg') return h(SvgBlock, { key: seg.key, code: seg.code, t })
          return h('div', { key: seg.key, className: 'mmp-md-seg' }, h(MarkdownText, { text: seg.text, labels: mdLabels, pathImages }))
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
      const candidates = paperEl.querySelectorAll('[data-chart-summary], [data-asset-label], .mmp-md-seg img, h1, h2, h3, h4, p, li, tr, blockquote, pre')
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
        const txt = (
          el.getAttribute('data-chart-summary')
          || el.getAttribute('data-asset-label')
          || (el.tagName === 'IMG' ? (el.getAttribute('alt') || 'Image') : el.textContent)
          || ''
        ).replace(/\s+/g, ' ').trim()
        if (txt && !hits.includes(txt)) hits.push(txt)
        if (hits.join(' ').length >= 240) break
      }
      const quote = hits.join(' · ').slice(0, 320)
      return {
        quote,
        targetLabel: heading || (quote ? quote.slice(0, 42) : 'Canvas mark'),
      }
    }

    function smoothFreehandPath(points, width) {
      if (!Array.isArray(points) || points.length < 2) return ''
      const coords = points.map(pt => [pt[0] * width, pt[1]])
      if (coords.length === 2) {
        return `M ${coords[0][0].toFixed(1)} ${coords[0][1].toFixed(1)} L ${coords[1][0].toFixed(1)} ${coords[1][1].toFixed(1)}`
      }
      let d = `M ${coords[0][0].toFixed(1)} ${coords[0][1].toFixed(1)}`
      for (let i = 1; i < coords.length - 1; i += 1) {
        const [x1, y1] = coords[i]
        const [x2, y2] = coords[i + 1]
        const mx = (x1 + x2) / 2
        const my = (y1 + y2) / 2
        d += ` Q ${x1.toFixed(1)} ${y1.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`
      }
      const last = coords[coords.length - 1]
      return `${d} L ${last[0].toFixed(1)} ${last[1].toFixed(1)}`
    }

    function shapeBounds(shape, width) {
      if (!shape || width <= 0) return { x: 16, y: 16, w: 32, h: 32 }
      if (shape.kind === 'freehand' && Array.isArray(shape.points) && shape.points.length > 0) {
        const xs = shape.points.map(p => p[0] * width)
        const ys = shape.points.map(p => p[1])
        const minX = Math.min(...xs)
        const minY = Math.min(...ys)
        return { x: minX, y: minY, w: Math.max(20, Math.max(...xs) - minX), h: Math.max(20, Math.max(...ys) - minY) }
      }
      if (shape.kind === 'arrow' && Array.isArray(shape.points) && shape.points.length >= 2) {
        const x1 = shape.points[0][0] * width
        const y1 = shape.points[0][1]
        const x2 = shape.points[1][0] * width
        const y2 = shape.points[1][1]
        return { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.max(20, Math.abs(x2 - x1)), h: Math.max(20, Math.abs(y2 - y1)) }
      }
      if (shape.kind === 'pin') {
        return { x: shape.x * width - 14, y: shape.y - 14, w: 28, h: 28 }
      }
      return {
        x: shape.x * width,
        y: shape.y,
        w: Math.max(16, (shape.w || 0) * width),
        h: Math.max(16, shape.h || 0),
      }
    }

    function translateShape(shape, dxNorm, dyPx) {
      const clampX = v => Math.min(0.98, Math.max(0.005, v))
      const clampY = v => Math.max(4, v)
      if (shape.kind === 'freehand' || shape.kind === 'arrow') {
        const pts = (shape.points ?? []).map(([px, py]) => [clampX(px + dxNorm), clampY(py + dyPx)])
        const xs = pts.map(p => p[0])
        const ys = pts.map(p => p[1])
        return {
          ...shape,
          x: xs.length ? Math.min(...xs) : clampX(shape.x + dxNorm),
          y: ys.length ? Math.min(...ys) : clampY(shape.y + dyPx),
          points: pts,
        }
      }
      return {
        ...shape,
        x: Math.min(Math.max(0, 1 - (shape.w || 0.04)), Math.max(0, shape.x + dxNorm)),
        y: clampY(shape.y + dyPx),
      }
    }

    function renderShapeSvg(shape, width, keyPrefix, markerId, { selected, hovered, highlighted, interactive, erasing, isTextHighlight, onPointerDown, onDoubleClick, onEnter, onLeave } = {}) {
      if (!shape || width <= 0) return null
      const color = erasing && hovered ? 'var(--dsw-alias-state-error-primary)' : (COLOR_CSS[shape.color] || COLOR_CSS.vermilion)
      const sw = highlighted ? 3.2 : (selected ? 2.5 : (hovered ? 2.4 : 2))
      const cls = [
        highlighted ? 'mmp-shape-pulse' : '',
        interactive ? 'mmp-shape-hit' : '',
        erasing && hovered ? 'mmp-shape-erase' : '',
      ].filter(Boolean).join(' ') || undefined
      const strokeCls = [
        highlighted ? 'mmp-shape-pulse' : '',
        interactive ? (erasing ? 'mmp-shape-hit' : 'mmp-shape-hit-stroke') : '',
        erasing && hovered ? 'mmp-shape-erase' : '',
      ].filter(Boolean).join(' ') || undefined
      const handlers = interactive ? {
        onPointerDown,
        onClick: e => e.stopPropagation(),
        onDoubleClick,
        onPointerEnter: onEnter,
        onPointerLeave: onLeave,
      } : {}

      if (shape.kind === 'freehand' && Array.isArray(shape.points) && shape.points.length > 1) {
        const d = smoothFreehandPath(shape.points, width)
        return h('g', { key: keyPrefix, className: cls, ...handlers },
          interactive ? h('path', { d, fill: 'none', stroke: 'transparent', strokeWidth: 16, strokeLinecap: 'round', strokeLinejoin: 'round' }) : null,
          h('path', {
            d,
            fill: 'none',
            stroke: color,
            strokeWidth: sw,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
            opacity: erasing && hovered ? 0.55 : 0.92,
          }))
      }
      if (shape.kind === 'rect') {
        const rx = shape.x * width
        const ry = shape.y
        const rw = Math.max(12, (shape.w || 0) * width)
        const rh = Math.max(12, shape.h || 0)
        if (isTextHighlight) {
          const ulY = ry + rh
          return h('g', { key: keyPrefix, className: highlighted ? 'mmp-shape-pulse' : undefined },
            h('rect', {
              x: rx,
              y: ry,
              width: rw,
              height: rh,
              rx: 3,
              fill: color,
              fillOpacity: erasing && hovered ? 0.2 : (selected || highlighted ? 0.14 : (hovered ? 0.11 : 0.08)),
              stroke: 'none',
              pointerEvents: erasing ? 'all' : 'none',
              ...(erasing ? handlers : {}),
            }),
            interactive ? h('line', {
              x1: rx, y1: ulY, x2: rx + rw, y2: ulY,
              stroke: 'transparent',
              strokeWidth: 10,
              className: erasing ? 'mmp-shape-hit' : 'mmp-shape-ul-hit',
              ...handlers,
            }) : null,
            h('line', {
              x1: rx, y1: ulY, x2: rx + rw, y2: ulY,
              stroke: color,
              strokeWidth: selected || highlighted ? 2.2 : (hovered ? 2 : 1.6),
              strokeLinecap: 'round',
              opacity: erasing && hovered ? 0.6 : 0.88,
              pointerEvents: 'none',
            }))
        }
        return h('rect', {
          key: keyPrefix,
          x: rx,
          y: ry,
          width: rw,
          height: rh,
          rx: 8,
          fill: color,
          fillOpacity: erasing && hovered ? 0.16 : (selected || highlighted ? 0.06 : (hovered ? 0.05 : 0.02)),
          stroke: color,
          strokeWidth: sw,
          className: strokeCls,
          ...handlers,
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
          fillOpacity: erasing && hovered ? 0.16 : (selected || highlighted ? 0.06 : (hovered ? 0.05 : 0.02)),
          stroke: color,
          strokeWidth: sw,
          className: strokeCls,
          ...handlers,
        })
      }
      if (shape.kind === 'arrow') {
        const pts = shape.points
        const x1 = (pts?.[0]?.[0] ?? shape.x) * width
        const y1 = pts?.[0]?.[1] ?? shape.y
        const x2 = (pts?.[1]?.[0] ?? (shape.x + (shape.w || 0.08))) * width
        const y2 = pts?.[1]?.[1] ?? (shape.y + (shape.h || 24))
        return h('g', { key: keyPrefix, className: cls, ...handlers },
          interactive ? h('line', { x1, y1, x2, y2, stroke: 'transparent', strokeWidth: 16, strokeLinecap: 'round' }) : null,
          h('line', {
            x1, y1, x2, y2,
            stroke: color,
            strokeWidth: sw,
            strokeLinecap: 'round',
            markerEnd: `url(#${markerId})`,
            opacity: erasing && hovered ? 0.55 : 0.95,
          }))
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
      if (kind === 'eraser') return h('svg', common, h('path', { d: 'M3.2 10.5l5.4-5.4a1.4 1.4 0 0 1 2 0l2.2 2.2a1.4 1.4 0 0 1 0 2L9.5 12.6H5.3L3.2 10.5Z' }), h('path', { d: 'M7 6.8l3.2 3.2M2.5 12.6h11' }))
      if (kind === 'grip') return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'currentColor', 'aria-hidden': true },
        h('circle', { cx: 6, cy: 4, r: 1.15 }),
        h('circle', { cx: 10, cy: 4, r: 1.15 }),
        h('circle', { cx: 6, cy: 8, r: 1.15 }),
        h('circle', { cx: 10, cy: 8, r: 1.15 }),
        h('circle', { cx: 6, cy: 12, r: 1.15 }),
        h('circle', { cx: 10, cy: 12, r: 1.15 }))
      if (kind === 'collapse') return h('svg', common, h('path', { d: 'M4 10l4-4 4 4' }))
      if (kind === 'width') return h('svg', common, h('path', { d: 'M2.5 8h11M5.5 5L2.5 8l3 3M10.5 5l3 3-3 3' }))
      if (kind === 'toc') return h('svg', common, h('path', { d: 'M2.5 4h11M5.5 8h8M5.5 12h6.5' }))
      if (kind === 'sidebar') return h('svg', common, h('rect', { x: 2, y: 2.5, width: 12, height: 11, rx: 2 }), h('path', { d: 'M6 2.5v11' }))
      if (kind === 'plus') return h('svg', common, h('path', { d: 'M8 3.2v9.6M3.2 8h9.6' }))
      if (kind === 'image') return h('svg', common, h('rect', { x: 2.2, y: 2.8, width: 11.6, height: 10.4, rx: 1.8 }), h('circle', { cx: 5.8, cy: 6.2, r: 1.1 }), h('path', { d: 'M2.6 11.4l3.2-3.1 2.4 2.2 2-1.8 3.2 2.7' }))
      if (kind === 'upload') return h('svg', common, h('path', { d: 'M8 10.5V3M5 5.8L8 2.8l3 3M2.8 11.2v1.3a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1v-1.3' }))
      if (kind === 'copy') return h('svg', common, h('rect', { x: 5.4, y: 5.4, width: 8, height: 8, rx: 1.5 }), h('path', { d: 'M3.6 10.6H3.2a1.2 1.2 0 0 1-1.2-1.2V3.2A1.2 1.2 0 0 1 3.2 2h6.2a1.2 1.2 0 0 1 1.2 1.2v.4' }))
      if (kind === 'group') return h('svg', common, h('rect', { x: 2.2, y: 2.5, width: 11.6, height: 4.5, rx: 1.2 }), h('rect', { x: 2.2, y: 9, width: 11.6, height: 4.5, rx: 1.2 }), h('path', { d: 'M5 4.75h6M5 11.25h4' }))
      return h(IconPinOutlineRegular, { size })
    }

    function findScrollContainer(el) {
      let cur = el
      while (cur && cur !== document.body) {
        if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
          const ov = window.getComputedStyle(cur).overflowY
          if ((ov === 'auto' || ov === 'scroll') && cur.scrollHeight > cur.clientHeight + 4) return cur
        }
        cur = cur.parentElement
      }
      return el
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

      function buildModelOptions(groups, currentKey, t, sessionRouteLabel = '') {
        const defaultLabel = sessionRouteLabel
          ? tf(t, 'modelFollowSessionNamed', { model: sessionRouteLabel })
          : t('modelFollowSession')
        const options = [{ value: '', label: defaultLabel }]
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

      function MarginNoteCard({ item, editing, active, highlighted, style, onStartEdit, onUpdate, onDelete, onRequeue, onClose, onEnter, onLeave, t }) {
        const [note, setNote] = React.useState(item.note || '')
        const [intent, setIntent] = React.useState(item.intent || 'fix')
        const inputRef = React.useRef(null)

        React.useEffect(() => {
          setNote(item.note || '')
          setIntent(item.intent || 'fix')
        }, [item.id, item.note, item.intent])

        React.useEffect(() => {
          if (editing) inputRef.current?.focus({ preventScroll: true })
        }, [editing, item.id])

        const save = () => {
          const trimmed = note.trim()
          if (trimmed !== (item.note || '') || intent !== item.intent) {
            void onUpdate(item.id, { note: trimmed, intent })
          }
          onClose()
        }

        const onKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Escape') { e.preventDefault(); save(); return }
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save() }
        }

        const color = COLOR_CSS[item.shape?.color] || COLOR_CSS.vermilion
        const isSent = item.state !== 'draft'

        if (editing) {
          return h('div', {
            className: `mmp-margin-card is-editing${highlighted ? ' is-flash' : ''}`,
            style: { ...style, '--ink': color },
            onPointerDown: e => e.stopPropagation(),
            onClick: e => e.stopPropagation(),
            onPointerEnter: onEnter,
            onPointerLeave: onLeave,
          },
          h('div', { className: 'mmp-margin-head' },
            h('span', { className: 'mmp-margin-id' }, item.shortId),
            h('div', { className: 'mmp-pop-intents' },
              INTENTS.map(code => h(Button, {
                key: code,
                size: 'sm',
                variant: intent === code ? 'primary' : 'ghost',
                onClick: () => {
                  setIntent(code)
                  void onUpdate(item.id, { intent: code })
                },
              }, intentLabel(t, code)))),
            h(Button, {
              size: 'sm', variant: 'ghost', 'aria-label': t('annDelete'),
              icon: h(IconTrashOutlineRegular, { size: 12 }),
              onClick: () => { void onDelete(item.id); onClose() },
            })),
          item.quote ? h('div', { className: 'mmp-margin-quote mmp-ellip', title: item.quote }, item.quote) : null,
          h('div', { className: 'mmp-pop-row' },
            h(Input, {
              ref: inputRef,
              className: 'mmp-margin-input',
              value: note,
              placeholder: t('notePh'),
              onChange: e => setNote(e.target.value),
              onKeyDown,
            }),
            h(Button, { size: 'sm', variant: 'primary', onClick: save }, t('done'))))
        }

        return h('div', {
          className: `mmp-margin-card${active ? ' is-active' : ''}${highlighted ? ' is-flash' : ''}${isSent ? ' is-sent' : ''}`,
          style: { ...style, '--ink': color },
          title: t('clickToEditNote'),
          onPointerDown: e => e.stopPropagation(),
          onClick: e => { e.stopPropagation(); onStartEdit() },
          onPointerEnter: onEnter,
          onPointerLeave: onLeave,
        },
        h('div', { className: 'mmp-margin-head' },
          h('div', { className: 'mmp-row mmp-min0' },
            h('span', { className: 'mmp-margin-id' }, item.shortId),
            h('span', { className: 'mmp-margin-intent' }, intentLabel(t, item.intent)),
            isSent ? h('span', { className: 'mmp-margin-sent' }, t('annStateSent')) : null),
          h('div', { className: 'mmp-margin-acts' },
            isSent ? h(Button, {
              size: 'sm', variant: 'ghost',
              onClick: e => { e.stopPropagation(); onRequeue(item.id) },
            }, t('annRequeue')) : null,
            h(Button, {
              size: 'sm', variant: 'ghost', 'aria-label': t('annDelete'),
              icon: h(IconTrashOutlineRegular, { size: 12 }),
              onClick: e => { e.stopPropagation(); void onDelete(item.id) },
            }))),
        item.quote ? h('div', { className: 'mmp-margin-quote mmp-ellip', title: item.quote }, item.quote) : null,
        h('p', { className: 'mmp-margin-text' }, item.note))
      }

      function InlineNotePopover({ item, bounds, paperWidth, rightMargin = 0, onUpdate, onDelete, onClose, t }) {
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
          if (e.key === 'Escape') { e.preventDefault(); save(); return }
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save() }
        }

        const dockRight = rightMargin >= 244
        const popWidth = dockRight
          ? Math.min(296, Math.max(232, rightMargin - 12))
          : Math.min(316, Math.max(240, paperWidth - 16))
        const left = dockRight
          ? paperWidth + 14
          : Math.max(8, Math.min(Math.max(8, paperWidth - popWidth - 8), bounds.x))
        const top = dockRight
          ? Math.max(8, bounds.y - 6)
          : Math.max(8, bounds.y + bounds.h + 10)

        return h('div', {
          className: `mmp-pop${dockRight ? ' is-margin' : ''}`,
          style: { left: `${left}px`, top: `${top}px`, width: `${popWidth}px` },
          onPointerDown: e => e.stopPropagation(),
          onClick: e => e.stopPropagation(),
        },
        h('div', { className: 'mmp-pop-head' },
          h('div', { className: 'mmp-pop-intents' },
            INTENTS.map(code => h(Button, {
              key: code,
              size: 'sm',
              variant: intent === code ? 'primary' : 'ghost',
              onClick: () => {
                setIntent(code)
                void onUpdate(item.id, { intent: code })
              },
            }, intentLabel(t, code)))),
          h(Button, {
            size: 'sm', variant: 'ghost', 'aria-label': t('annDelete'),
            icon: h(IconTrashOutlineRegular, { size: 13 }),
            onClick: () => { void onDelete(item.id); onClose() },
          })),
        item.quote ? h('div', { className: 'mmp-pop-quote-line mmp-ellip', title: item.quote }, item.quote) : null,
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

      function DeleteMemorialModal({ memorial, onClose, onConfirm, t }) {
        const fileAttachments = React.useMemo(() => {
          const out = []
          const seen = new Set()
          for (const rev of (memorial?.revisions ?? []).toReversed()) {
            for (const att of rev?.attachments ?? []) {
              const p = typeof att?.path === 'string' ? att.path.trim() : ''
              if (!p || seen.has(p)) continue
              seen.add(p)
              out.push({ path: p, label: att.label || p })
            }
            for (const p of extractBodyAssetPaths(rev?.body)) {
              if (!p || seen.has(p)) continue
              seen.add(p)
              const segs = p.split(/[/\\]/)
              out.push({ path: p, label: segs[segs.length - 1] || p })
            }
          }
          return out
        }, [memorial?.id, memorial?.revisions])
        const [selected, setSelected] = React.useState(() => fileAttachments.filter(f => MEMORIAL_ASSETS_DIR_RE.test(f.path)).map(f => f.path))
        const [busy, setBusy] = React.useState(false)

        const selectedSet = new Set(selected)
        const allPicked = fileAttachments.length > 0 && selected.length === fileAttachments.length

        const togglePath = (path, checked) => {
          setSelected(prev => {
            if (checked) return prev.includes(path) ? prev : [...prev, path]
            return prev.filter(p => p !== path)
          })
        }

        const handleConfirm = async () => {
          if (busy) return
          setBusy(true)
          try {
            await onConfirm(selected)
          } finally {
            setBusy(false)
          }
        }

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: t('deleteConfirmTitle'),
          tone: 'warning',
          closeLabel: t('cancel'),
          className: 'mmp-modal',
          contentClassName: 'mmp-modal-body',
          footer: h(React.Fragment, null,
            h(Button, { size: 'sm', variant: 'ghost', disabled: busy, onClick: onClose }, t('cancel')),
            h(Button, { size: 'sm', variant: 'primary', disabled: busy, onClick: () => void handleConfirm() },
              selected.length > 0 ? tf(t, 'deleteBtnWithFiles', { n: selected.length }) : t('deleteBtn'))),
        },
        h('div', { className: 'mmp-col mmp-gap-md' },
          h('p', { className: 'mmp-body-note' }, t('deleteConfirmBody')),
          fileAttachments.length > 0 ? h('div', { className: 'mmp-del-files' },
            h('div', { className: 'mmp-del-head' },
              h('span', { className: 'mmp-field-lbl' }, t('deleteFilesTitle')),
              fileAttachments.length > 1 ? h(Button, {
                size: 'sm',
                variant: 'ghost',
                disabled: busy,
                onClick: () => setSelected(allPicked ? [] : fileAttachments.map(f => f.path)),
              }, allPicked ? t('deleteFilesClearAll') : t('deleteFilesSelectAll')) : null),
            h('div', { className: 'mmp-del-list' },
              fileAttachments.map(f => h('div', { key: f.path, className: 'mmp-del-row' },
                h(Checkbox, {
                  checked: selectedSet.has(f.path),
                  disabled: busy,
                  label: f.label,
                  onChange: checked => togglePath(f.path, checked),
                }),
                f.path !== f.label ? h('span', { className: 'mmp-del-path mmp-ellip', title: f.path }, f.path) : null))),
            selected.length > 0 ? h('p', { className: 'mmp-err', role: 'alert' }, tf(t, 'deleteFilesWarn', { n: selected.length })) : null) : null))
      }

      function RenameModal({ memorial, onClose, onSave, t }) {
        const [title, setTitle] = React.useState(memorial?.title || '')
        const [busy, setBusy] = React.useState(false)
        const [err, setErr] = React.useState('')
        const inputRef = React.useRef(null)

        React.useEffect(() => {
          const el = inputRef.current
          if (el) {
            el.focus?.({ preventScroll: true })
            el.select?.()
          }
        }, [memorial?.id])

        const submit = async () => {
          if (busy) return
          const clean = title.trim()
          if (!clean) { setErr(t('renameReq')); return }
          if (clean === memorial?.title) { onClose(); return }
          setBusy(true)
          setErr('')
          try {
            await onSave(clean)
          } catch (error) {
            setErr(error?.message || String(error))
          } finally {
            setBusy(false)
          }
        }

        const onKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Escape') { e.preventDefault(); if (!busy) onClose(); return }
          if (e.key === 'Enter') { e.preventDefault(); if (!busy) void submit() }
        }

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: t('renameTitle'),
          closeLabel: t('close'),
          className: 'mmp-modal mmp-modal-sm',
          contentClassName: 'mmp-modal-body',
          footer: h(React.Fragment, null,
            h(Button, { size: 'sm', variant: 'ghost', disabled: busy, onClick: onClose }, t('cancel')),
            h(Button, { size: 'sm', variant: 'primary', disabled: busy, onClick: () => void submit() }, t('save'))),
        },
        h('div', { className: 'mmp-col mmp-gap-xs' },
          h(Input, {
            ref: inputRef,
            className: 'mmp-rename-input',
            value: title,
            disabled: busy,
            placeholder: t('renamePh'),
            'aria-label': t('renameTitle'),
            onChange: e => { setTitle(e.target.value); if (err) setErr('') },
            onKeyDown,
          }),
          err ? h('p', { className: 'mmp-err', role: 'alert' }, err) : null))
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

      function CustomGenerateModal({ sessionId, memorialId, mode = 'update', onClose, onStart, onCollectNew = null, t }) {
        const isCreate = mode === 'create' || !memorialId
        const [loadingCfg, setLoadingCfg] = React.useState(true)
        const [groups, setGroups] = React.useState([])
        const [sessionRouteLabel, setSessionRouteLabel] = React.useState('')
        const [routeVal, setRouteVal] = React.useState('')
        const [effort, setEffort] = React.useState('')
        const [focusInput, setFocusInput] = React.useState('')
        const [promptOverride, setPromptOverride] = React.useState('')
        const [advOpen, setAdvOpen] = React.useState(!isCreate)
        const focusRef = React.useRef(null)

        React.useEffect(() => {
          if (isCreate) focusRef.current?.focus?.({ preventScroll: true })
        }, [isCreate])

        React.useEffect(() => {
          let alive = true
          store.getSettings(sessionId).then(res => {
            if (!alive) return
            setGroups(res?.groups ?? [])
            setSessionRouteLabel(res?.sessionRouteLabel ?? '')
            const s = res?.settings ?? {}
            setRouteVal(routeKey(s.provider, s.model))
            setEffort(s.reasoningEffort ?? '')
            setLoadingCfg(false)
          }, () => { if (alive) setLoadingCfg(false) })
          return () => { alive = false }
        }, [sessionId])

        const efforts = effortsForRoute(groups, routeVal)
        const effortOptions = [{ value: '', label: t('effortDefault') }, ...efforts.map(e => ({ value: e.id, label: e.label || e.id }))]

        const trigger = () => {
          const [provider, model] = routeVal ? JSON.parse(routeVal) : ['', '']
          onClose()
          onStart({
            sessionId,
            ...(isCreate ? { createNew: true } : { memorialId }),
            ...(isCreate && focusInput.trim() ? { focus: focusInput.trim() } : {}),
            ...(provider && model ? { provider, model, ...(effort ? { reasoningEffort: effort } : {}) } : {}),
            ...(promptOverride.trim() ? { customPrompt: promptOverride.trim() } : {}),
          })
        }

        const onFocusKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
          if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); trigger() }
        }

        const onKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Escape') { e.preventDefault(); onClose(); return }
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); trigger() }
        }

        const renderAdvancedFields = () => h('div', { className: 'mmp-col mmp-gap-md' },
          h('div', { className: 'mmp-set-grid' },
            h('div', { className: 'mmp-col mmp-gap-xs' },
              h('span', { className: 'mmp-field-lbl' }, t('genModelLabel')),
              h(NativeSelect, {
                value: routeVal,
                options: buildModelOptions(groups, routeVal, t, sessionRouteLabel),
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
              placeholder: isCreate ? t('genCreatePromptPh') : t('genPromptPh'),
              onChange: e => setPromptOverride(e.target.value),
              onKeyDown,
            })))

        return h(Modal, {
          open: true,
          onClose,
          title: isCreate ? t('genModalCreateTitle') : t('genModalUpdateTitle'),
          closeLabel: t('close'),
          className: 'mmp-modal',
          contentClassName: 'mmp-modal-body',
          footer: h(React.Fragment, null,
            isCreate && typeof onCollectNew === 'function' ? h(Button, {
              size: 'sm',
              variant: 'ghost',
              className: 'mmp-foot-left',
              icon: h(IconPaperclipOutlineRegular, { size: 13 }),
              onClick: () => { onClose(); onCollectNew() },
            }, t('collectBtn')) : null,
            h(Button, { size: 'sm', variant: 'ghost', onClick: onClose }, t('cancel')),
            h(Button, { size: 'sm', variant: 'primary', disabled: !isCreate && loadingCfg, icon: h(IconSparkleRegular, { size: 14 }), onClick: trigger }, t('genConfirm'))),
        },
        isCreate
          ? h('div', { className: 'mmp-col mmp-gap-md' },
            h('div', { className: 'mmp-col mmp-gap-xs' },
              h('label', { className: 'mmp-field-lbl', htmlFor: 'mmp-gen-focus' }, t('createFocusLabel')),
              h(Input, {
                ref: focusRef,
                id: 'mmp-gen-focus',
                className: 'mmp-gen-focus',
                value: focusInput,
                placeholder: t('createFocusPh'),
                onChange: e => setFocusInput(e.target.value),
                onKeyDown: onFocusKeyDown,
              }),
              h('span', { className: 'mmp-caption' }, t('createQuietHint'))),
            h('div', { className: 'mmp-adv-box' },
              h(DisclosureRow, {
                title: t('genAdvancedOptions'),
                open: advOpen,
                expandable: true,
                expandOnRowClick: true,
                onToggle: () => setAdvOpen(v => !v),
              }, advOpen ? h('div', { className: 'mmp-adv-body' }, renderAdvancedFields()) : null)))
          : renderAdvancedFields())
      }

      function MemorialReader({ memorial, sessionMemorials = [], onSelectSessionMemorial = null, onAfterMarkReviewed = null, rt, onBack, showInboxLink, onExpandSidebar, focusTarget, generatingInfo, newGeneratingInfo = null, t }) {
        const [viewedVersionById, setViewedVersionById] = React.useState({})
        const [versionMenuOpen, setVersionMenuOpen] = React.useState(false)
        const [moreMenuOpen, setMoreMenuOpen] = React.useState(false)
        const [genMenuOpen, setGenMenuOpen] = React.useState(false)
        const [sessionJumpMenuOpen, setSessionJumpMenuOpen] = React.useState(false)
        const [attachModal, setAttachModal] = React.useState(false)
        const [customGenModal, setCustomGenModal] = React.useState(null)
        const [deleteTarget, setDeleteTarget] = React.useState(null)
        const [renameTarget, setRenameTarget] = React.useState(null)
        const [editingTitle, setEditingTitle] = React.useState(false)
        const [titleDraft, setTitleDraft] = React.useState('')
        const [savingTitle, setSavingTitle] = React.useState(false)
        const [tabDragId, setTabDragId] = React.useState(null)
        const [tabDropTarget, setTabDropTarget] = React.useState(null)
        const [readerCtx, setReaderCtx] = React.useState(null)
        const [lightbox, setLightbox] = React.useState(null)
        const [uploading, setUploading] = React.useState(false)
        const [dragOver, setDragOver] = React.useState(false)
        const [tool, setTool] = React.useState('read')
        const [inkColor, setInkColor] = React.useState('vermilion')
        const [showLayer, setShowLayer] = React.useState(true)
        const [drawing, setDrawing] = React.useState(null)
        const [selectedAnnId, setSelectedAnnId] = React.useState(null)
        const [editingAnnId, setEditingAnnId] = React.useState(null)
        const [hoveredAnnId, setHoveredAnnId] = React.useState(null)
        const [dragOp, setDragOp] = React.useState(null)
        const [previewShapes, setPreviewShapes] = React.useState({})
        const [flashAnnId, setFlashAnnId] = React.useState(null)
        const [selectionPill, setSelectionPill] = React.useState(null)
        const [trayOpen, setTrayOpen] = React.useState(false)
        const [replyText, setReplyText] = React.useState('')
        const [sending, setSending] = React.useState(false)
        const [toast, setToast] = React.useState(null)
        const [paperWidth, setPaperWidth] = React.useState(760)
        const [paperMaxWidth, setPaperMaxWidth] = React.useState(readStoredPaperWidth)
        const [resizingWidth, setResizingWidth] = React.useState(false)
        const [toolbarCollapsed, setToolbarCollapsed] = React.useState(() => readStoredBool(STORAGE_TOOLBAR_COLLAPSED, true))
        const [toolbarPos, setToolbarPos] = React.useState(readStoredToolbarPos)
        const [toolbarDragging, setToolbarDragging] = React.useState(false)
        const [tocOpen, setTocOpen] = React.useState(() => readStoredBool(STORAGE_TOC_OPEN, true))
        const [tocPopoverOpen, setTocPopoverOpen] = React.useState(false)
        const [shellWidth, setShellWidth] = React.useState(1280)
        const [activeHeadingIdx, setActiveHeadingIdx] = React.useState(0)
        const shellRef = React.useRef(null)
        const stickyTopRef = React.useRef(null)
        const dockRef = React.useRef(null)
        const pillRef = React.useRef(null)
        const scrollRef = React.useRef(null)
        const paperRef = React.useRef(null)
        const fileInputRef = React.useRef(null)
        const dragDepthRef = React.useRef(0)
        const headingElsRef = React.useRef([])
        const toastSeqRef = React.useRef(0)
        const ctxSeqRef = React.useRef(0)
        const titleInputRef = React.useRef(null)
        const titleCommittedRef = React.useRef(false)
        const erasingDragRef = React.useRef(false)
        const markerPrefix = React.useId()

        React.useEffect(() => {
          const el = shellRef.current
          if (!el) return undefined
          const measure = () => {
            const w = Math.round(el.clientWidth)
            if (w > 0) setShellWidth(prev => (Math.abs(prev - w) >= 4 ? w : prev))
          }
          measure()
          if (typeof ResizeObserver === 'function') {
            const ro = new ResizeObserver(measure)
            ro.observe(el)
            return () => ro.disconnect()
          }
          return undefined
        }, [])

        const clampToolbarPos = React.useCallback((x, y) => {
          if (typeof window === 'undefined') return { x: Math.round(x), y: Math.round(y) }
          const shell = shellRef.current?.getBoundingClientRect()
          const dock = dockRef.current?.getBoundingClientRect()
          const pill = pillRef.current?.getBoundingClientRect()
          if (!shell || !dock) return { x: Math.round(x), y: Math.round(y) }
          const halfW = (pill?.width || 220) / 2
          const centerX = dock.left + dock.width / 2
          const minX = Math.min(0, (shell.left + 8 + halfW) - centerX)
          const maxX = Math.max(0, (shell.right - 8 - halfW) - centerX)
          const minY = -2
          const pillH = pill?.height || 40
          const maxY = Math.max(0, (window.innerHeight - pillH - 20) - (dock.top + 10))
          return {
            x: Math.round(Math.min(maxX, Math.max(minX, x))),
            y: Math.round(Math.min(maxY, Math.max(minY, y))),
          }
        }, [])

        React.useEffect(() => {
          if (!toolbarPos || typeof window === 'undefined') return undefined
          const onResize = () => {
            setToolbarPos(prev => {
              if (!prev) return null
              const next = clampToolbarPos(prev.x, prev.y)
              return next.x === prev.x && next.y === prev.y ? prev : next
            })
          }
          window.addEventListener('resize', onResize)
          return () => window.removeEventListener('resize', onResize)
        }, [Boolean(toolbarPos), clampToolbarPos])

        const expandToolbar = React.useCallback(() => {
          setToolbarCollapsed(prev => {
            if (!prev) return prev
            writeStored(STORAGE_TOOLBAR_COLLAPSED, '0')
            return false
          })
        }, [])

        const toggleToolbarCollapse = React.useCallback(() => {
          setToolbarCollapsed(prev => {
            const next = !prev
            writeStored(STORAGE_TOOLBAR_COLLAPSED, next ? '1' : '0')
            if (next) setTool('read')
            return next
          })
        }, [])

        const resetToolbarPos = React.useCallback(() => {
          setToolbarPos(null)
          writeStored(STORAGE_TOOLBAR_POS, null)
        }, [])

        const startToolbarDrag = e => {
          if (e.button !== 0 || typeof window === 'undefined') return
          e.preventDefault()
          e.stopPropagation()
          const dock = dockRef.current?.getBoundingClientRect()
          const pill = pillRef.current?.getBoundingClientRect()
          const baseX = toolbarPos
            ? toolbarPos.x
            : (dock && pill ? Math.round((pill.left + pill.width / 2) - (dock.left + dock.width / 2)) : 0)
          const baseY = toolbarPos ? toolbarPos.y : 0
          const startClientX = e.clientX
          const startClientY = e.clientY
          let moved = false
          let latest = { x: baseX, y: baseY }
          setToolbarDragging(true)
          const onMove = ev => {
            const dx = ev.clientX - startClientX
            const dy = ev.clientY - startClientY
            if (!moved && Math.hypot(dx, dy) < 3) return
            moved = true
            latest = clampToolbarPos(baseX + dx, baseY + dy)
            setToolbarPos(latest)
          }
          const onUp = () => {
            setToolbarDragging(false)
            window.removeEventListener('pointermove', onMove)
            window.removeEventListener('pointerup', onUp)
            if (moved) writeStored(STORAGE_TOOLBAR_POS, JSON.stringify(latest))
          }
          window.addEventListener('pointermove', onMove)
          window.addEventListener('pointerup', onUp)
        }

        const updatePaperMaxWidth = React.useCallback(next => {
          setPaperMaxWidth(next)
          writeStored(STORAGE_WIDTH, next)
        }, [])

        const startWidthResize = (e, side) => {
          if (e.button !== 0 || typeof window === 'undefined') return
          const paper = paperRef.current
          if (!paper) return
          e.preventDefault()
          e.stopPropagation()
          const startX = e.clientX
          const startW = paper.offsetWidth
          const availW = Math.max(WIDTH_MIN, (scrollRef.current?.clientWidth || window.innerWidth) - 48)
          const upper = Math.min(WIDTH_MAX, availW)
          let latest = paperMaxWidth
          setResizingWidth(true)
          const onMove = ev => {
            const delta = (side === 'right' ? 1 : -1) * (ev.clientX - startX) * 2
            const raw = Math.round(startW + delta)
            if (raw >= availW - 24) latest = 'full'
            else latest = Math.min(upper, Math.max(WIDTH_MIN, raw))
            setPaperMaxWidth(latest)
          }
          const onUp = () => {
            setResizingWidth(false)
            window.removeEventListener('pointermove', onMove)
            window.removeEventListener('pointerup', onUp)
            writeStored(STORAGE_WIDTH, latest)
          }
          window.addEventListener('pointermove', onMove)
          window.addEventListener('pointerup', onUp)
        }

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
        const visualAssets = React.useMemo(
          () => attachments.map(att => ({ att, visualKind: classifyVisualAsset(att) })).filter(item => Boolean(item.visualKind)),
          [attachments],
        )

        React.useEffect(() => {
          setViewedVersionById(prev => (prev[memorial.id] ? prev : { ...prev, [memorial.id]: memorial.currentVersion }))
          setSelectedAnnId(null)
          setEditingAnnId(null)
          setHoveredAnnId(null)
          setPreviewShapes({})
          setSelectionPill(null)
          setLightbox(null)
          setEditingTitle(false)
          setReaderCtx(null)
          setTabDragId(null)
          setTabDropTarget(null)
          setDragOver(false)
          dragDepthRef.current = 0
          setTool('read')
        }, [memorial.id])

        React.useEffect(() => {
          if (!editingTitle) return
          const el = titleInputRef.current
          if (el) {
            el.focus?.({ preventScroll: true })
            el.select?.()
          }
        }, [editingTitle])

        const startInlineTitleEdit = () => {
          titleCommittedRef.current = false
          setTitleDraft(memorial.title)
          setEditingTitle(true)
        }

        const commitInlineTitle = async () => {
          if (titleCommittedRef.current || savingTitle) return
          titleCommittedRef.current = true
          const clean = titleDraft.trim()
          if (!clean || clean === memorial.title) {
            setEditingTitle(false)
            return
          }
          setSavingTitle(true)
          try {
            await store.operate({ action: 'rename_memorial', memorialId: memorial.id, title: clean })
            showToast(t('renamedToast'), 'success')
          } catch (err) {
            showToast(err?.message || String(err))
          } finally {
            setSavingTitle(false)
            setEditingTitle(false)
          }
        }

        const onInlineTitleKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Escape') {
            e.preventDefault()
            titleCommittedRef.current = true
            setEditingTitle(false)
            return
          }
          if (e.key === 'Enter') {
            e.preventDefault()
            void commitInlineTitle()
          }
        }

        React.useEffect(() => {
          if (!selectionPill || typeof document === 'undefined' || typeof window === 'undefined') return undefined
          const onSelectionChange = () => {
            const paper = paperRef.current
            const sel = window.getSelection?.()
            if (!paper || !sel || sel.rangeCount === 0 || sel.isCollapsed || sel.toString().trim().length < 2 || !paper.contains(sel.anchorNode)) {
              setSelectionPill(null)
            }
          }
          document.addEventListener('selectionchange', onSelectionChange)
          return () => document.removeEventListener('selectionchange', onSelectionChange)
        }, [Boolean(selectionPill)])

        React.useEffect(() => {
          if (focusTarget?.memorialId === memorial.id) return
          if (!showInboxLink) return
          const target = findScrollContainer(scrollRef.current)
          if (target && typeof target.scrollTo === 'function') {
            target.scrollTo({ top: 0 })
          }
        }, [memorial.id, showInboxLink])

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
        }, [memorial.id])

        React.useEffect(() => {
          if (!focusTarget || focusTarget.memorialId !== memorial.id) return
          if (focusTarget.version && revisions.some(r => r.version === focusTarget.version)) {
            setViewedVersionById(prev => ({ ...prev, [memorial.id]: focusTarget.version }))
          }
          setShowLayer(true)
          const wanted = focusTarget.focusIds?.[0]
          if (!wanted) return
          const hit = (memorial.annotations ?? []).find(a => a.shortId === wanted || a.id === wanted)
          if (!hit) return
          expandToolbar()
          setSelectedAnnId(hit.id)
          setEditingAnnId(hit.id)
          setFlashAnnId(hit.id)
          const timer = setTimeout(() => setFlashAnnId(cur => (cur === hit.id ? null : cur)), 2200)
          const scrollEl = findScrollContainer(scrollRef.current)
          if (scrollEl && hit.shape?.y !== undefined) {
            scrollEl.scrollTo?.({ top: Math.max(0, hit.shape.y - 160), behavior: 'smooth' })
          }
          return () => clearTimeout(timer)
        }, [focusTarget?.seq, memorial.id])

        const allAnns = memorial.annotations ?? []
        const visibleAnns = allAnns.filter(a => a.observedVersion === viewedVersion)
        const canvasAnns = visibleAnns.filter(a => Boolean(a.shape))
        const draftAnns = allAnns.filter(a => a.state === 'draft')
        const enabledDrafts = draftAnns.filter(a => a.enabled)
        const sentAnns = allAnns.filter(a => a.state !== 'draft')
        const decisionSections = (revision?.sections ?? []).filter(s => s.type === 'decision' && s.options?.length > 0)
        const pickedCount = Object.values(memorial.pickedOptions ?? {}).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0)
        const hasPendingFeedback = enabledDrafts.length > 0 || pickedCount > 0
        const awaitingRevision = isAwaitingRevision(memorial)

        const runGenerateBg = React.useCallback(payload => {
          void store.generate(payload).then(json => {
            const isCreated = Boolean(payload?.createNew || json?.created)
            if (json?.memorial?.currentVersion) {
              setViewedVersionById(prev => ({ ...prev, [json.memorial.id]: json.memorial.currentVersion }))
            }
            showToast(tf(t, isCreated ? 'createdToast' : 'generatedToast', {
              v: json?.memorial?.currentVersion ?? memorial.currentVersion,
              model: json?.routeLabel || json?.route?.model || t('modelFollowSession'),
            }), 'success')
          }, err => {
            if (err?.name !== 'AbortError') showToast(err?.message || String(err))
          })
        }, [memorial.currentVersion, t])

        const removeAnn = React.useCallback(annId => {
          if (!annId) return
          void store.operate({ action: 'remove_annotation', memorialId: memorial.id, annotationId: annId })
            .catch(e => showToast(e?.message || String(e)))
          setSelectedAnnId(cur => (cur === annId ? null : cur))
          setEditingAnnId(cur => (cur === annId ? null : cur))
          setHoveredAnnId(cur => (cur === annId ? null : cur))
        }, [memorial.id])

        const undoLastDraft = React.useCallback(() => {
          const lastDraft = draftAnns[draftAnns.length - 1]
          if (!lastDraft) return
          removeAnn(lastDraft.id)
        }, [draftAnns, removeAnn])

        React.useEffect(() => {
          if (typeof window === 'undefined') return undefined
          const onKeyDown = e => {
            if (shouldIgnoreShortcut(e)) return
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
              if (draftAnns.length > 0) { e.preventDefault(); undoLastDraft() }
              return
            }
            if (e.metaKey || e.ctrlKey || e.altKey) return
            const k = e.key.toLowerCase()
            if (k === 'v') { setTool('read'); setEditingAnnId(null) }
            else if (k === 'p') { expandToolbar(); setTool('freehand'); setShowLayer(true); setEditingAnnId(null) }
            else if (k === 'r') { expandToolbar(); setTool('rect'); setShowLayer(true); setEditingAnnId(null) }
            else if (k === 'o') { expandToolbar(); setTool('ellipse'); setShowLayer(true); setEditingAnnId(null) }
            else if (k === 'a') { expandToolbar(); setTool('arrow'); setShowLayer(true); setEditingAnnId(null) }
            else if (k === 't') { expandToolbar(); setTool('pin'); setShowLayer(true); setEditingAnnId(null) }
            else if (k === 'e' && (showInboxLink || !toolbarCollapsed)) {
              expandToolbar()
              setTool('eraser')
              setShowLayer(true)
              setEditingAnnId(null)
              setSelectedAnnId(null)
            } else if ((k === 'delete' || k === 'backspace') && selectedAnnId && !editingAnnId) {
              e.preventDefault()
              removeAnn(selectedAnnId)
            } else if (k === 'enter' && selectedAnnId && !editingAnnId) {
              e.preventDefault()
              setEditingAnnId(selectedAnnId)
            } else if (k === 'escape') {
              if (tocPopoverOpen) setTocPopoverOpen(false)
              else if (editingAnnId) setEditingAnnId(null)
              else if (selectedAnnId) setSelectedAnnId(null)
              else { setTool('read'); setSelectionPill(null) }
            }
          }
          window.addEventListener('keydown', onKeyDown)
          return () => window.removeEventListener('keydown', onKeyDown)
        }, [draftAnns.length, undoLastDraft, selectedAnnId, editingAnnId, removeAnn, tocPopoverOpen, expandToolbar, showInboxLink, toolbarCollapsed])

        const getPaperPoint = e => {
          const el = paperRef.current
          if (!el) return null
          const rect = el.getBoundingClientRect()
          if (rect.width <= 0) return null
          const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width))
          const y = Math.max(0, e.clientY - rect.top)
          return { x, y }
        }

        const startShapeDrag = (e, ann, mode) => {
          if (e.button !== 0) return
          e.stopPropagation()
          if (tool === 'eraser') {
            e.preventDefault()
            removeAnn(ann.id)
            return
          }
          const pt = getPaperPoint(e)
          if (!pt || !ann.shape) return
          e.preventDefault()
          expandToolbar()
          setSelectedAnnId(ann.id)
          if (editingAnnId && editingAnnId !== ann.id) setEditingAnnId(null)
          setSelectionPill(null)
          setDragOp({
            annId: ann.id,
            mode,
            startX: pt.x,
            startY: pt.y,
            origShape: ann.shape,
            moved: false,
          })
        }

        React.useEffect(() => {
          if (!dragOp || typeof window === 'undefined') return undefined
          const onMove = e => {
            const pt = getPaperPoint(e)
            if (!pt) return
            const dxNorm = pt.x - dragOp.startX
            const dyPx = pt.y - dragOp.startY
            if (!dragOp.moved && Math.hypot(dxNorm * paperWidth, dyPx) < 3) return
            let nextShape = dragOp.origShape
            const orig = dragOp.origShape
            if (dragOp.mode === 'move') {
              nextShape = translateShape(orig, dxNorm, dyPx)
            } else if (dragOp.mode === 'arrow-start' && orig.kind === 'arrow') {
              const p1 = orig.points?.[1] ?? [orig.x + (orig.w || 0.08), orig.y + (orig.h || 24)]
              nextShape = {
                ...orig,
                x: Math.min(pt.x, p1[0]),
                y: Math.min(pt.y, p1[1]),
                w: Math.abs(p1[0] - pt.x),
                h: Math.abs(p1[1] - pt.y),
                points: [[pt.x, pt.y], p1],
              }
            } else if (dragOp.mode === 'arrow-end' && orig.kind === 'arrow') {
              const p0 = orig.points?.[0] ?? [orig.x, orig.y]
              nextShape = {
                ...orig,
                x: Math.min(p0[0], pt.x),
                y: Math.min(p0[1], pt.y),
                w: Math.abs(pt.x - p0[0]),
                h: Math.abs(pt.y - p0[1]),
                points: [p0, [pt.x, pt.y]],
              }
            } else if (dragOp.mode.startsWith('resize-')) {
              const corner = dragOp.mode.slice(7)
              let left = orig.x
              let right = orig.x + (orig.w || 0.06)
              let top = orig.y
              let bottom = orig.y + (orig.h || 24)
              if (corner.includes('w')) left = Math.min(right - 0.025, Math.max(0, pt.x))
              if (corner.includes('e')) right = Math.max(left + 0.025, Math.min(1, pt.x))
              if (corner.includes('n')) top = Math.min(bottom - 16, Math.max(4, pt.y))
              if (corner.includes('s')) bottom = Math.max(top + 16, pt.y)
              nextShape = { ...orig, x: left, y: top, w: right - left, h: bottom - top }
            }
            dragOp.moved = true
            dragOp.latestShape = nextShape
            setPreviewShapes(prev => ({ ...prev, [dragOp.annId]: nextShape }))
          }
          const onUp = () => {
            const finalShape = dragOp.latestShape
            const annId = dragOp.annId
            setDragOp(null)
            if (dragOp.moved && finalShape) {
              const box = {
                x: finalShape.x,
                y: finalShape.y,
                w: finalShape.w || 0.08,
                h: finalShape.h || 24,
              }
              const anchor = extractSpatialAnchor(paperRef.current, box)
              void store.operate({
                action: 'update_annotation',
                memorialId: memorial.id,
                annotationId: annId,
                shape: finalShape,
                quote: anchor.quote,
                targetLabel: anchor.targetLabel,
              }).finally(() => {
                setPreviewShapes(prev => {
                  const next = { ...prev }
                  delete next[annId]
                  return next
                })
              })
            }
          }
          window.addEventListener('pointermove', onMove)
          window.addEventListener('pointerup', onUp)
          return () => {
            window.removeEventListener('pointermove', onMove)
            window.removeEventListener('pointerup', onUp)
          }
        }, [dragOp, paperWidth, memorial.id])

        const onCanvasPointerDown = e => {
          if (tool === 'read' || e.button !== 0) return
          if (tool === 'eraser') {
            erasingDragRef.current = true
            return
          }
          const pt = getPaperPoint(e)
          if (!pt) return
          e.preventDefault()
          setEditingAnnId(null)
          setSelectedAnnId(null)
          setSelectionPill(null)
          if (tool === 'pin') {
            const shape = { kind: 'pin', color: inkColor, x: pt.x, y: pt.y }
            const anchor = extractSpatialAnchor(paperRef.current, { x: Math.max(0, pt.x - 0.05), y: Math.max(0, pt.y - 12), w: 0.12, h: 28 })
            void store.operate({
              action: 'add_annotation',
              memorialId: memorial.id,
              observedVersion: viewedVersion,
              targetId: 'brief',
              targetLabel: anchor.targetLabel,
              quote: anchor.quote,
              intent: 'fix',
              note: '',
              shape,
            }).then(res => {
              const nid = res?.result?.annotation?.id
              if (nid) { expandToolbar(); setSelectedAnnId(nid); setEditingAnnId(nid) }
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
          erasingDragRef.current = false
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
            targetId: 'brief',
            targetLabel: anchor.targetLabel,
            quote: anchor.quote,
            intent: 'fix',
            note: '',
            shape,
          }).then(res => {
            const nid = res?.result?.annotation?.id
            if (nid) { expandToolbar(); setSelectedAnnId(nid); setEditingAnnId(nid) }
          }, err => showToast(err?.message || String(err)))
        }

        const handlePaperClick = e => {
          if (tocPopoverOpen) setTocPopoverOpen(false)
          if (tool !== 'read' || dragOp) return
          const sel = typeof window !== 'undefined' ? window.getSelection?.() : null
          if (sel && !sel.isCollapsed && sel.toString().trim().length >= 2) return
          const img = e?.target?.closest?.('.mmp-md-seg img')
          if (img && (img.currentSrc || img.src)) {
            setLightbox({ src: img.currentSrc || img.src, alt: img.alt || '' })
            return
          }
          if (editingAnnId) setEditingAnnId(null)
          if (selectedAnnId) setSelectedAnnId(null)
        }

        const uploadFiles = React.useCallback(async fileList => {
          const files = Array.from(fileList || []).filter(Boolean)
          if (files.length === 0) return
          setUploading(true)
          let lastOkName = ''
          let uploadedCount = 0
          try {
            for (const file of files) {
              const dataUrl = await readFileAsDataUrl(file)
              const res = await store.uploadAsset({
                memorialId: memorial.id,
                filename: file.name || 'image.png',
                mime: file.type || '',
                dataBase64: dataUrl,
              })
              uploadedCount += 1
              lastOkName = res?.asset?.label || file.name || 'asset'
            }
            if (uploadedCount > 0) {
              showToast(tf(t, 'uploadedToast', { name: uploadedCount > 1 ? `${lastOkName} (+${uploadedCount - 1})` : lastOkName }), 'success')
            }
          } catch (err) {
            showToast(tf(t, 'uploadFailedToast', { msg: err?.message || String(err) }))
          } finally {
            setUploading(false)
          }
        }, [memorial.id, t])

        const handlePaperDragEnter = e => {
          if (!hasDraggedFiles(e)) return
          e.preventDefault()
          dragDepthRef.current += 1
          setDragOver(true)
        }

        const handlePaperDragOver = e => {
          if (!hasDraggedFiles(e)) return
          e.preventDefault()
          if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
          if (!dragOver) setDragOver(true)
        }

        const handlePaperDragLeave = e => {
          if (!hasDraggedFiles(e)) return
          dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
          if (dragDepthRef.current === 0) setDragOver(false)
        }

        const handlePaperDrop = e => {
          if (!hasDraggedFiles(e)) return
          e.preventDefault()
          dragDepthRef.current = 0
          setDragOver(false)
          if (e.dataTransfer?.files?.length) void uploadFiles(e.dataTransfer.files)
        }

        const handleShellPaste = e => {
          if (e?.target?.closest?.('[role="dialog"]')) return
          const dt = e?.clipboardData
          if (!dt) return
          const imgs = []
          if (dt.items && dt.items.length > 0) {
            for (const item of Array.from(dt.items)) {
              if (item.kind === 'file' && item.type.startsWith('image/')) {
                const f = item.getAsFile?.()
                if (f) imgs.push(f)
              }
            }
          } else if (dt.files && dt.files.length > 0) {
            for (const f of Array.from(dt.files)) {
              if (f.type?.startsWith('image/')) imgs.push(f)
            }
          }
          if (imgs.length === 0) return
          e.preventDefault()
          void uploadFiles(imgs)
        }

        const handleFileInputChange = e => {
          const files = e?.target?.files
          if (files?.length) void uploadFiles(files)
          if (e?.target) e.target.value = ''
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
          if (!rect || !pRect || pRect.width <= 0 || (rect.width === 0 && rect.height === 0)) {
            setSelectionPill(null)
            return
          }
          setSelectionPill({
            quote: quote.slice(0, 800),
            x: Math.min(0.95, Math.max(0.01, (rect.left - pRect.left) / pRect.width)),
            cx: Math.min(0.96, Math.max(0.04, (rect.left + rect.width / 2 - pRect.left) / pRect.width)),
            y: Math.max(4, rect.top - pRect.top),
            w: Math.min(0.98, Math.max(0.04, rect.width / pRect.width)),
            h: Math.max(20, rect.height),
            flipBelow: (rect.top - pRect.top) < 56,
          })
        }

        const addSelectionAnnotation = (intent = 'fix') => {
          if (!selectionPill) return
          const s = selectionPill
          setSelectionPill(null)
          setShowLayer(true)
          if (typeof window !== 'undefined') window.getSelection?.()?.removeAllRanges?.()
          void store.operate({
            action: 'add_annotation',
            memorialId: memorial.id,
            observedVersion: viewedVersion,
            targetId: 'sel',
            targetLabel: s.quote.slice(0, 44),
            quote: s.quote,
            intent,
            note: '',
            shape: { kind: 'rect', color: inkColor, x: s.x, y: s.y, w: s.w, h: s.h },
          }).then(res => {
            const nid = res?.result?.annotation?.id
            if (nid) { setSelectedAnnId(nid); setEditingAnnId(nid) }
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
            setEditingAnnId(null)
            setSelectedAnnId(null)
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
        const isCreatingNew = Boolean(newGeneratingInfo && newGeneratingInfo.startedAt > 0)
        const isConvView = Boolean(showInboxLink)
        const hasSessionStrip = Boolean(showInboxLink && sessionMemorials.length > 1)
        const docMarkdown = React.useMemo(
          () => stripLeadingH1(revision?.body || revision?.summary?.conclusion || '', memorial.title),
          [revision?.body, revision?.summary?.conclusion, memorial.title],
        )
        const headings = React.useMemo(() => extractMarkdownHeadings(docMarkdown), [docMarkdown])
        const hasToc = headings.length >= 2
        const effectiveShapeOf = ann => previewShapes[ann.id] ?? ann.shape
        const marginLayout = React.useMemo(() => {
          const candidates = canvasAnns
            .filter(a => Boolean(a.note) || a.id === editingAnnId)
            .map(a => {
              const shp = previewShapes[a.id] ?? a.shape
              return { ann: a, bounds: shapeBounds(shp, paperWidth), editing: a.id === editingAnnId }
            })
            .toSorted((a, b) => (a.bounds.y - b.bounds.y) || ((a.ann.createdAt ?? 0) - (b.ann.createdAt ?? 0)))
          const cards = []
          const byId = new Map()
          let cursor = 8
          for (const entry of candidates) {
            const top = Math.max(8, Math.max(entry.bounds.y - 4, cursor))
            const noteChars = (entry.ann.note || '').length
            const estLines = Math.min(6, Math.max(1, Math.ceil(noteChars / 14)))
            const estH = entry.editing
              ? (entry.ann.quote ? 136 : 112)
              : (46 + (entry.ann.quote ? 22 : 0) + estLines * 19)
            const card = { ...entry, top, estH }
            cards.push(card)
            byId.set(entry.ann.id, card)
            cursor = top + estH + 10
          }
          return { cards, byId, minHeight: cards.length > 0 ? cursor + 24 : 0 }
        }, [canvasAnns, editingAnnId, previewShapes, paperWidth])
        const hasMarginRail = showLayer && shellWidth >= 760 && marginLayout.cards.length > 0
        const marginRailW = shellWidth >= 1140 ? 264 : 228
        const stageMaxW = paperMaxWidth === 'full' ? shellWidth : (paperMaxWidth + (hasMarginRail ? marginRailW + 18 : 0))
        const hasTocMargin = paperMaxWidth !== 'full' && shellWidth >= stageMaxW + 256
        const rightMarginWidth = paperMaxWidth !== 'full' && !hasMarginRail ? Math.max(0, Math.floor((shellWidth - paperWidth) / 2) - 12) : 0
        const tocDockedVisible = hasToc && hasTocMargin && tocOpen
        const tocMiniVisible = hasToc && hasTocMargin && !tocOpen
        const tocPopoverVisible = hasToc && !hasTocMargin && tocPopoverOpen
        const tocRailWidth = hasTocMargin ? Math.min(208, Math.max(156, Math.floor((shellWidth - stageMaxW) / 2) - 20)) : 244

        React.useEffect(() => {
          setActiveHeadingIdx(0)
          setTocPopoverOpen(false)
        }, [memorial.id, viewedVersion])

        React.useEffect(() => {
          if (!hasToc || typeof window === 'undefined') {
            headingElsRef.current = []
            return undefined
          }
          const collect = () => {
            const paper = paperRef.current
            if (!paper) return []
            const els = Array.from(paper.querySelectorAll('.mmp-md-seg h2, .mmp-md-seg h3'))
            headingElsRef.current = els
            return els
          }
          collect()
          const scroller = findScrollContainer(scrollRef.current)
          if (!scroller || typeof scroller.addEventListener !== 'function') return undefined
          let raf = 0
          const syncActive = () => {
            raf = 0
            if (typeof document !== 'undefined' && document.hidden) return
            const els = headingElsRef.current.length ? headingElsRef.current : collect()
            if (els.length === 0) return
            const stickyH = stickyTopRef.current?.offsetHeight || (hasSessionStrip ? 88 : 48)
            const barExtra = !toolbarCollapsed && !toolbarPos ? 56 : 16
            const topRef = scroller.getBoundingClientRect ? scroller.getBoundingClientRect().top + stickyH + barExtra : (stickyH + barExtra)
            let next = 0
            for (let i = 0; i < els.length; i += 1) {
              const r = els[i].getBoundingClientRect?.()
              if (r && r.top <= topRef) next = i
              else break
            }
            setActiveHeadingIdx(prev => (prev === next ? prev : next))
          }
          const onScroll = () => {
            if (!raf && typeof window.requestAnimationFrame === 'function') {
              raf = window.requestAnimationFrame(syncActive)
            }
          }
          scroller.addEventListener('scroll', onScroll, { passive: true })
          return () => {
            scroller.removeEventListener('scroll', onScroll)
            if (raf && typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(raf)
          }
        }, [hasToc, hasSessionStrip, docMarkdown, memorial.id, viewedVersion])

        const toggleToc = React.useCallback(() => {
          if (hasTocMargin) {
            setTocOpen(prev => {
              const next = !prev
              writeStored(STORAGE_TOC_OPEN, next ? '1' : '0')
              return next
            })
          } else {
            setTocPopoverOpen(prev => !prev)
          }
        }, [hasTocMargin])

        const jumpToHeading = React.useCallback(idx => {
          const paper = paperRef.current
          if (!paper) return
          const els = headingElsRef.current.length ? headingElsRef.current : Array.from(paper.querySelectorAll('.mmp-md-seg h2, .mmp-md-seg h3'))
          headingElsRef.current = els
          const el = els[idx]
          if (!el) return
          setActiveHeadingIdx(idx)
          const scroller = findScrollContainer(scrollRef.current)
          if (scroller && typeof scroller.scrollTo === 'function' && el.getBoundingClientRect && scroller.getBoundingClientRect) {
            const stickyH = stickyTopRef.current?.offsetHeight || (hasSessionStrip ? 88 : 48)
            const barExtra = !toolbarCollapsed && !toolbarPos ? 56 : 16
            const top = scroller.scrollTop + (el.getBoundingClientRect().top - scroller.getBoundingClientRect().top) - (stickyH + barExtra)
            scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
          } else if (typeof el.scrollIntoView === 'function') {
            el.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }
          if (!hasTocMargin) setTocPopoverOpen(false)
        }, [hasTocMargin, hasSessionStrip, toolbarCollapsed, toolbarPos])
        const editingAnn = allAnns.find(a => a.id === editingAnnId) ?? null
        const selectedAnn = canvasAnns.find(a => a.id === selectedAnnId) ?? null
        const isRunning = rt?.state === 'running' || rt?.state === 'needs_attention'
        const rtDot = rt?.state === 'running' ? 'running' : rt?.state === 'needs_attention' ? 'needs_attention' : 'idle'

        const moreItems = [
          { id: 'pin', label: memorial.pinned ? t('unpinItem') : t('pinItem') },
          { id: 'rename', label: t('renameItem') },
          { type: 'separator', id: 'sep-edit' },
          { id: 'copy', label: t('copyMd') },
          { id: 'upload', label: t('uploadAssetBtn') },
          { id: 'attach', label: t('addFileBtn') },
          ...(memorial.sessionId ? [{ id: 'recollect', label: t('recollectItem') }] : []),
          { type: 'separator', id: 'sep-w' },
          ...WIDTH_PRESETS.map(p => ({
            id: `width:${p.id}`,
            label: `${t(p.key)} · ${p.detail}${paperMaxWidth === p.value ? ' ✓' : ''}`,
          })),
          ...(attachments.length > 0 ? [{ type: 'separator', id: 'sep-att' }, ...attachments.map(att => ({ id: `att:${att.id}`, label: att.label }))] : []),
          { type: 'separator', id: 'sep-del' },
          { id: 'delete', label: t('deleteMemorial'), danger: true },
        ]

        const onMoreSelect = id => {
          setMoreMenuOpen(false)
          if (id === 'pin') {
            const nextPinned = !memorial.pinned
            void store.operate({ action: 'pin_memorial', memorialId: memorial.id, pinned: nextPinned })
              .then(() => showToast(nextPinned ? t('pinnedToast') : t('unpinnedToast'), 'success'), err => showToast(err?.message || String(err)))
          } else if (id === 'rename') {
            setRenameTarget(memorial)
          } else if (id === 'copy') {
            void copyToClipboard(`# ${memorial.title}\n\n${docMarkdown}`).then(ok => showToast(ok ? t('copied') : t('copyFailed'), ok ? 'success' : undefined))
          } else if (id === 'upload') {
            fileInputRef.current?.click?.()
          } else if (id === 'attach') {
            setAttachModal(true)
          } else if (id === 'recollect' && memorial.sessionId) {
            void store.collect(memorial.sessionId, { memorialId: memorial.id }).then(() => showToast(t('collectedToast'), 'success'), err => showToast(err?.message || String(err)))
          } else if (id.startsWith('width:')) {
            const presetId = id.slice(6)
            const picked = WIDTH_PRESETS.find(p => p.id === presetId)
            if (picked) updatePaperMaxWidth(picked.value)
          } else if (id.startsWith('att:')) {
            const hit = attachments.find(a => `att:${a.id}` === id)
            if (hit) openAttachmentInSidebar(memorial, hit)
          } else if (id === 'delete') {
            setDeleteTarget(memorial)
          }
        }

        const readerCtxModel = React.useMemo(() => {
          if (!readerCtx) return null
          const items = []
          const handlers = new Map()
          if (readerCtx.kind === 'tab' && readerCtx.memorial) {
            const target = sessionMemorials.find(x => x.id === readerCtx.memorial.id) ?? readerCtx.memorial
            const targetAwaiting = isAwaitingRevision(target)
            items.push({ id: 'pin', label: target.pinned ? t('unpinItem') : t('pinItem'), icon: h(IconPinOutlineRegular, { size: 13 }) })
            handlers.set('pin', () => {
              const nextPinned = !target.pinned
              void store.operate({ action: 'pin_memorial', memorialId: target.id, pinned: nextPinned })
                .then(() => showToast(nextPinned ? t('pinnedToast') : t('unpinnedToast'), 'success'), err => showToast(err?.message || String(err)))
            })
            if (target.reviewStatus !== 'done') {
              items.push({ id: 'status-done', label: t('markReviewed'), icon: h(IconCheckCircleOutlineRegular, { size: 13 }) })
              handlers.set('status-done', () => {
                void store.operate({ action: 'set_review_status', memorialId: target.id, reviewStatus: 'done' })
                  .then(() => showToast(t('approvedToast'), 'success'), err => showToast(err?.message || String(err)))
              })
            }
            if (target.reviewStatus !== 'unread' || targetAwaiting) {
              items.push({ id: 'status-unread', label: t('markUnread'), icon: h(IconCheckOutlineRegular, { size: 13 }) })
              handlers.set('status-unread', () => {
                void store.operate({ action: 'set_review_status', memorialId: target.id, reviewStatus: 'unread' })
                  .then(() => showToast(tf(t, 'movedStatusToast', { status: t('statusUnread') }), 'success'), err => showToast(err?.message || String(err)))
              })
            }
            if (target.reviewStatus !== 'needs-decision' || targetAwaiting) {
              items.push({ id: 'status-decision', label: t('markNeedsDecision'), icon: h(IconQuestionOutlineRegular, { size: 13 }) })
              handlers.set('status-decision', () => {
                void store.operate({ action: 'set_review_status', memorialId: target.id, reviewStatus: 'needs-decision' })
                  .then(() => showToast(tf(t, 'movedStatusToast', { status: t('statusNeedsDecision') }), 'success'), err => showToast(err?.message || String(err)))
              })
            }
            items.push({ type: 'separator', id: 'sep-tab-1' })
            items.push({ id: 'rename', label: t('renameItem'), icon: h(IconEditOutlineRegular, { size: 13 }) })
            handlers.set('rename', () => setRenameTarget(target))
            if (target.sessionId) {
              items.push({ id: 'update', label: t('updateBtn'), icon: h(IconSparkleRegular, { size: 13 }) })
              handlers.set('update', () => runGenerateBg({ sessionId: target.sessionId, memorialId: target.id }))
            }
            items.push({ id: 'copy', label: t('copyMd'), icon: h(IconTool, { kind: 'copy', size: 13 }) })
            handlers.set('copy', () => {
              void copyToClipboard(memorialMarkdownText(target)).then(ok => showToast(ok ? t('copied') : t('copyFailed'), ok ? 'success' : undefined))
            })
            items.push({ type: 'separator', id: 'sep-tab-2' })
            items.push({ id: 'delete', label: t('deleteMemorial'), icon: h(IconTrashOutlineRegular, { size: 13 }), danger: true })
            handlers.set('delete', () => setDeleteTarget(target))
          } else if (readerCtx.kind === 'asset' && readerCtx.att) {
            const { att, visualKind, url, mdSnippet } = readerCtx
            if (visualKind === 'image' && url) {
              items.push({ id: 'preview', label: t('assetOpenLightbox'), icon: h(IconEyeOutlineRegular, { size: 13 }) })
              handlers.set('preview', () => setLightbox({ src: url, alt: att.label }))
            }
            if (att.path) {
              items.push({ id: 'copy-md', label: t('assetCopyMd'), icon: h(IconTool, { kind: 'copy', size: 13 }) })
              handlers.set('copy-md', () => {
                void copyToClipboard(mdSnippet).then(ok => showToast(ok ? t('assetCopiedMd') : t('copyFailed'), ok ? 'success' : undefined))
              })
            }
            if (memorial.sessionId) {
              items.push({ id: 'sidebar', label: t('assetOpenSidebar'), icon: h(IconRightUpOutlineRegular, { size: 13 }) })
              handlers.set('sidebar', () => openAttachmentInSidebar(memorial, att))
            }
            if (items.length > 0) items.push({ type: 'separator', id: 'sep-asset-del' })
            items.push({ id: 'remove', label: t('removeAttachment'), icon: h(IconTrashOutlineRegular, { size: 13 }), danger: true })
            handlers.set('remove', () => {
              void store.operate({ action: 'remove_attachment', memorialId: memorial.id, attachmentId: att.id })
                .catch(err => showToast(err?.message || String(err)))
            })
          }
          return items.length > 0 ? { items, handlers } : null
        }, [readerCtx, sessionMemorials, memorial, runGenerateBg, t])

        const tools = [
          { id: 'read', label: t('toolRead') },
          { id: 'freehand', label: t('toolFreehand') },
          { id: 'rect', label: t('toolRect') },
          { id: 'ellipse', label: t('toolEllipse') },
          { id: 'arrow', label: t('toolArrow') },
          { id: 'pin', label: t('toolPin') },
          { id: 'eraser', label: t('toolEraser') },
        ]

        const renderSelectionBox = () => {
          if (!selectedAnn || tool !== 'read' || selectedAnn.targetId === 'sel') return null
          const shp = effectiveShapeOf(selectedAnn)
          if (!shp || shp.kind === 'pin') return null
          const b = shapeBounds(shp, paperWidth)
          const pad = 5
          if (shp.kind === 'arrow' && Array.isArray(shp.points) && shp.points.length >= 2) {
            const p0 = [shp.points[0][0] * paperWidth, shp.points[0][1]]
            const p1 = [shp.points[1][0] * paperWidth, shp.points[1][1]]
            return h('g', { key: `sel-${selectedAnn.id}`, className: 'mmp-sel-chrome' },
              h('circle', {
                cx: p0[0], cy: p0[1], r: 5.5,
                className: 'mmp-handle',
                onClick: e => e.stopPropagation(),
                onPointerDown: e => startShapeDrag(e, selectedAnn, 'arrow-start'),
              }),
              h('circle', {
                cx: p1[0], cy: p1[1], r: 5.5,
                className: 'mmp-handle',
                onClick: e => e.stopPropagation(),
                onPointerDown: e => startShapeDrag(e, selectedAnn, 'arrow-end'),
              }))
          }
          const resizable = shp.kind === 'rect' || shp.kind === 'ellipse'
          const corners = resizable ? [
            ['nw', b.x - pad, b.y - pad],
            ['ne', b.x + b.w + pad, b.y - pad],
            ['sw', b.x - pad, b.y + b.h + pad],
            ['se', b.x + b.w + pad, b.y + b.h + pad],
          ] : []
          return h('g', { key: `sel-${selectedAnn.id}`, className: 'mmp-sel-chrome' },
            h('rect', {
              x: b.x - pad, y: b.y - pad, width: b.w + pad * 2, height: b.h + pad * 2,
              rx: 6, fill: 'none', stroke: 'var(--dsw-alias-state-business-primary)',
              strokeWidth: 1.25, strokeDasharray: '4 3', pointerEvents: 'none',
            }),
            corners.map(([dir, cx, cy]) => h('rect', {
              key: dir,
              x: cx - 4.5, y: cy - 4.5, width: 9, height: 9, rx: 2,
              className: `mmp-handle mmp-handle-${dir}`,
              onClick: e => e.stopPropagation(),
              onPointerDown: e => startShapeDrag(e, selectedAnn, `resize-${dir}`),
            })))
        }

        const alignedContainerStyle = paperMaxWidth === 'full' ? undefined : { maxWidth: `${paperMaxWidth + 64}px`, marginInline: 'auto' }
        const hasFloatingBar = !toolbarCollapsed && !toolbarPos

        const renderTraySheet = () => h('div', { className: `mmp-tray-sheet${isConvView ? ' is-top' : ''}`, style: alignedContainerStyle },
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
                  setSelectedAnnId(a.id)
                  setEditingAnnId(a.id)
                  setFlashAnnId(a.id)
                  setTimeout(() => setFlashAnnId(cur => (cur === a.id ? null : cur)), 1800)
                  const scroller = findScrollContainer(scrollRef.current)
                  if (a.shape?.y !== undefined) scroller?.scrollTo?.({ top: Math.max(0, a.shape.y - 160), behavior: 'smooth' })
                },
              },
              h('span', { className: 'mmp-tray-tag' }, `${a.shortId} · ${intentLabel(t, a.intent)}`),
              h('span', { className: 'mmp-ellip' }, a.note || a.quote || a.targetLabel)),
              h(Button, {
                size: 'sm', variant: 'ghost', 'aria-label': t('annDelete'),
                icon: h(IconTrashOutlineRegular, { size: 12 }),
                onClick: () => removeAnn(a.id),
              })))),
          sentAnns.length > 0 ? h(DisclosureRow, { title: tf(t, 'traySentTitle', { n: sentAnns.length }), expandOnRowClick: true },
            h('div', { className: 'mmp-tray-items' },
              sentAnns.map(a => h('div', { key: a.id, className: 'mmp-tray-row is-sent' },
                h('span', { className: 'mmp-tray-tag' }, a.shortId),
                h('span', { className: 'mmp-ellip' }, a.note || a.quote || a.targetLabel),
                h(Button, { size: 'sm', variant: 'ghost', onClick: () => void store.operate({ action: 'requeue_annotation', memorialId: memorial.id, annotationId: a.id }) }, t('annRequeue')))))) : null)

        return h('div', {
          ref: shellRef,
          className: `mmp-reader-shell${toolbarDragging || resizingWidth ? ' is-dragging-ui' : ''}`,
          onPaste: handleShellPaste,
        },
        h('input', {
          ref: fileInputRef,
          type: 'file',
          multiple: true,
          accept: 'image/*,.svg,.pdf,.mp4,.webm,.md,.txt',
          className: 'mmp-sr',
          tabIndex: -1,
          'aria-hidden': true,
          onChange: handleFileInputChange,
        }),
          toast && Toast ? h(Toast, {
            key: toast.id,
            text: toast.text,
            tone: toast.tone,
            holdMs: 3200,
            onDone: () => setToast(null),
          }) : null,

          h('div', { ref: stickyTopRef, className: 'mmp-sticky-top' },
            hasSessionStrip ? h('div', { className: 'mmp-sess-strip' },
              h('div', { className: 'mmp-sess-tabs', role: 'tablist', 'aria-label': t('sessionSwitcherLabel') },
                sessionMemorials.map(m => {
                  const isActive = m.id === memorial.id
                  const draftCnt = (m.annotations ?? []).filter(a => a.state === 'draft' && a.enabled).length
                  const stTone = m.reviewStatus === 'done'
                    ? 'done'
                    : (isAwaitingRevision(m) ? 'awaiting' : (m.reviewStatus === 'needs-decision' ? 'decision' : 'unread'))
                  return h('button', {
                    key: m.id,
                    type: 'button',
                    role: 'tab',
                    draggable: true,
                    'aria-selected': isActive,
                    className: `mmp-sess-tab${isActive ? ' is-active' : ''}${tabDragId === m.id ? ' is-dragging' : ''}${tabDropTarget?.id === m.id ? ` is-drop-${tabDropTarget.pos}` : ''}`,
                    title: m.title,
                    onClick: () => onSelectSessionMemorial?.(m.id),
                    onDragStart: e => {
                      setTabDragId(m.id)
                      setTabDropTarget(null)
                      e.dataTransfer?.setData?.(MEMORIAL_DRAG_MIME, m.id)
                      if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
                    },
                    onDragOver: e => {
                      if (!tabDragId || tabDragId === m.id) return
                      e.preventDefault()
                      if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'
                      const rect = e.currentTarget.getBoundingClientRect()
                      const pos = e.clientX < rect.left + rect.width / 2 ? 'left' : 'right'
                      setTabDropTarget(prev => (prev && prev.id === m.id && prev.pos === pos ? prev : { id: m.id, pos }))
                    },
                    onDragLeave: e => {
                      if (!e.currentTarget.contains(e.relatedTarget) && tabDropTarget?.id === m.id) setTabDropTarget(null)
                    },
                    onDrop: e => {
                      e.preventDefault()
                      const srcId = tabDragId || e.dataTransfer?.getData?.(MEMORIAL_DRAG_MIME) || ''
                      const pos = tabDropTarget?.id === m.id ? tabDropTarget.pos : 'left'
                      setTabDragId(null)
                      setTabDropTarget(null)
                      if (!srcId || srcId === m.id) return
                      const orderedIds = buildReorderedIds(sessionMemorials, srcId, m.id, pos === 'right' ? 'after' : 'before')
                      if (!orderedIds) return
                      const srcItem = sessionMemorials.find(x => x.id === srcId)
                      const sameOrder = orderedIds.every((id, idx) => sessionMemorials[idx]?.id === id)
                      if (sameOrder && Boolean(srcItem?.pinned) === Boolean(m.pinned)) return
                      void store.operate({ action: 'reorder_memorials', orderedIds, movedId: srcId, pinned: Boolean(m.pinned) })
                        .then(() => showToast(t('reorderedToast'), 'success'), err => showToast(err?.message || String(err)))
                    },
                    onDragEnd: () => {
                      setTabDragId(null)
                      setTabDropTarget(null)
                    },
                    onContextMenu: e => {
                      e.preventDefault()
                      e.stopPropagation()
                      ctxSeqRef.current += 1
                      setReaderCtx({ id: ctxSeqRef.current, kind: 'tab', memorial: m, x: e.clientX, y: e.clientY, triggerEl: e.currentTarget })
                    },
                  },
                  stTone === 'decision' || stTone === 'unread' ? h('span', { className: `mmp-status-dot is-${stTone}`, 'aria-hidden': true }) : null,
                  m.pinned ? h(IconPinOutlineRegular, { size: 11, className: 'mmp-pin-ico', 'aria-hidden': true }) : null,
                  h('span', { className: 'mmp-sess-tab-title' }, m.title),
                  h('span', { className: 'mmp-ver-chip' }, `v${m.currentVersion}`),
                  draftCnt > 0 ? h('span', { className: 'mmp-dot-lbl is-ink' }, tf(t, 'draftCountTag', { n: draftCnt })) : null)
                })),
              h('div', { className: 'mmp-sess-strip-end' },
                sessionMemorials.length >= 4 ? h(Menu, {
                  open: sessionJumpMenuOpen,
                  onClose: () => setSessionJumpMenuOpen(false),
                  portal: true,
                  dense: true,
                  selectedId: memorial.id,
                  anchor: h(Button, {
                    size: 'sm',
                    variant: 'ghost',
                    onClick: () => setSessionJumpMenuOpen(v => !v),
                  }, tf(t, 'sessionCountBadge', { n: sessionMemorials.length }), h(IconChevronDownOutlineRegular, { size: 12 })),
                  items: sessionMemorials.map(m => ({ id: m.id, label: `${m.title} · v${m.currentVersion}` })),
                  onSelect: id => {
                    setSessionJumpMenuOpen(false)
                    onSelectSessionMemorial?.(id)
                  },
                }) : null,
                memorial.sessionId ? (isCreatingNew
                  ? h(Button, {
                    size: 'sm',
                    variant: 'outline',
                    icon: h(IconCloseOutlineRegular, { size: 13 }),
                    onClick: () => store.cancelGenerate(`new:${memorial.sessionId}`),
                  }, `${t('generating')} (${t('cancelGen')})`)
                  : h(Button, {
                    size: 'sm',
                    variant: 'ghost',
                    icon: h(IconTool, { kind: 'plus', size: 13 }),
                    onClick: () => setCustomGenModal('create'),
                  }, t('newMemorialBtn'))) : null)) : null,

            h('header', { className: 'mmp-doc-topbar' },
              h('div', { className: 'mmp-row mmp-min0' },
                onBack ? h(Button, { size: 'sm', variant: 'ghost', className: 'mmp-mobile-back', icon: h(IconChevronLeftOutlineRegular, { size: 15 }), onClick: onBack }, t('backToList')) : null,
                onExpandSidebar ? wrapTip(t('sidebarExpand'), h(Button, {
                  size: 'sm',
                  variant: 'ghost',
                  className: 'mmp-hide-sm',
                  'aria-label': t('sidebarExpand'),
                  icon: h(IconTool, { kind: 'sidebar', size: 14 }),
                  onClick: onExpandSidebar,
                }), 'bottom') : null,
                showInboxLink ? h(Button, { size: 'sm', variant: 'ghost', icon: h(IconMemorial, { size: 14 }), onClick: () => store.openPanel(memorial.id) }, t('openInbox')) : null,
                !showInboxLink && sessionMemorials.length > 1 ? h(Menu, {
                  open: sessionJumpMenuOpen,
                  onClose: () => setSessionJumpMenuOpen(false),
                  portal: true,
                  dense: true,
                  selectedId: memorial.id,
                  anchor: h(Button, {
                    size: 'sm',
                    variant: 'ghost',
                    onClick: () => setSessionJumpMenuOpen(v => !v),
                  }, tf(t, 'siblingCountBtn', { n: sessionMemorials.length }), h(IconChevronDownOutlineRegular, { size: 12 })),
                  items: sessionMemorials.map(m => ({ id: m.id, label: `${m.title} · v${m.currentVersion}` })),
                  onSelect: id => {
                    setSessionJumpMenuOpen(false)
                    onSelectSessionMemorial?.(id)
                  },
                }) : null,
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
                h(Tag, {
                  tone: memorial.reviewStatus === 'done' ? 'success' : (awaitingRevision ? 'neutral' : (memorial.reviewStatus === 'needs-decision' ? 'warning' : 'neutral')),
                  className: awaitingRevision ? 'is-awaiting' : undefined,
                }, memorial.reviewStatus === 'done' ? t('statusDone') : (awaitingRevision ? t('statusAwaiting') : (memorial.reviewStatus === 'needs-decision' ? t('statusNeedsDecision') : t('statusUnread')))),
                isRunning ? h('span', { className: 'mmp-rt-pill' },
                  h(StateDot, { state: rtDot, size: rtDot === 'running' ? 9 : 6 }),
                  h('span', { className: 'mmp-hide-sm' }, rt?.state === 'running' ? t('rtRunning') : t('rtAttention'))) : null,
                revision?.capturedAt ? h('span', { className: 'mmp-caption mmp-hide-sm' }, formatRelTime(revision.capturedAt, t)) : null),

              h('div', { className: 'mmp-row' },
                hasToc ? h(Button, {
                  size: 'sm',
                  variant: tocDockedVisible || tocPopoverVisible ? 'outline' : 'ghost',
                  title: tocDockedVisible || tocPopoverVisible ? t('tocHide') : t('tocShow'),
                  'aria-label': tocDockedVisible || tocPopoverVisible ? t('tocHide') : t('tocShow'),
                  'aria-expanded': tocDockedVisible || tocPopoverVisible,
                  icon: h(IconTool, { kind: 'toc', size: 13 }),
                  onClick: toggleToc,
                }, t('tocTitle')) : null,
                h(Button, {
                  size: 'sm',
                  variant: toolbarCollapsed ? 'ghost' : 'outline',
                  'aria-pressed': !toolbarCollapsed,
                  icon: h(IconEditOutlineRegular, { size: 13 }),
                  onClick: toggleToolbarCollapse,
                }, t('toolAnnotate')),
                memorial.sessionId ? (isGenerating
                  ? h(Button, {
                    size: 'sm', variant: 'outline',
                    icon: h(IconCloseOutlineRegular, { size: 13 }),
                    onClick: () => store.cancelGenerate(memorial.id),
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
                      items: [
                        { id: 'new', label: t('newMemorialBtn') },
                        { id: 'update-custom', label: t('updateCustomItem') },
                        { type: 'separator', id: 'sep-gen' },
                        { id: 'new-collect', label: t('newMemorialCollectItem') },
                      ],
                      onSelect: itemId => {
                        setGenMenuOpen(false)
                        if (itemId === 'new') {
                          setCustomGenModal('create')
                        } else if (itemId === 'update-custom') {
                          setCustomGenModal('update')
                        } else if (itemId === 'new-collect') {
                          void store.collect(memorial.sessionId, { createNew: true })
                            .then(() => showToast(t('collectedToast'), 'success'), err => showToast(err?.message || String(err)))
                        }
                      },
                    }))) : null,
                showInboxLink && sessionMemorials.length === 1 && memorial.sessionId
                  ? (isCreatingNew
                    ? h(Button, {
                      size: 'sm', variant: 'outline',
                      icon: h(IconCloseOutlineRegular, { size: 13 }),
                      onClick: () => store.cancelGenerate(`new:${memorial.sessionId}`),
                    }, `${t('generating')} (${t('cancelGen')})`)
                    : wrapTip(t('newMemorialTip'), h(Button, {
                      size: 'sm', variant: 'ghost',
                      'aria-label': t('newMemorialTip'),
                      icon: h(IconTool, { kind: 'plus', size: 14 }),
                      onClick: () => setCustomGenModal('create'),
                    }), 'bottom'))
                  : null,
                h(Button, {
                  size: 'sm', variant: 'ghost',
                  icon: h(IconCheckCircleOutlineRegular, { size: 14 }),
                  onClick: () => {
                    const next = memorial.reviewStatus === 'done' ? 'unread' : 'done'
                    void store.operate({ action: 'set_review_status', memorialId: memorial.id, reviewStatus: next })
                      .then(() => {
                        if (typeof onAfterMarkReviewed === 'function') onAfterMarkReviewed(memorial.id, next)
                        else showToast(next === 'done' ? t('approvedToast') : t('reopenedToast'), 'success')
                      }, err => showToast(err?.message || String(err)))
                  },
                }, memorial.reviewStatus === 'done' ? t('reopenReview') : t('markReviewed')),
                memorial.sessionId && !showInboxLink ? h(Button, {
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

            isConvView && (hasPendingFeedback || trayOpen) ? h('div', { className: 'mmp-conv-dispatch' },
              h('div', { className: 'mmp-conv-dispatch-inner', style: alignedContainerStyle },
                h('div', { className: 'mmp-row mmp-min0 mmp-wrap' },
                  (draftAnns.length > 0 || sentAnns.length > 0 || trayOpen) ? h(Button, {
                    size: 'sm',
                    variant: enabledDrafts.length > 0 || trayOpen ? 'outline' : 'ghost',
                    onClick: () => setTrayOpen(v => !v),
                  }, tf(t, 'trayToggle', { n: enabledDrafts.length })) : null,
                  pickedCount > 0 ? h(Tag, { tone: 'neutral', className: 'mmp-picked-tag' }, tf(t, 'pickedCountTag', { n: pickedCount })) : null,
                  h('span', { className: 'mmp-caption mmp-hide-sm mmp-ellip' }, t('convComposerHint'))),
                h('div', { className: 'mmp-row' },
                  hasSideChatTab() ? wrapTip(t('sendSideChat'), h(Button, {
                    size: 'sm', variant: 'ghost', 'aria-label': t('sendSideChat'),
                    icon: h(IconNewChatOutlineRegular, { size: 14 }),
                    onClick: () => ctx.sidebarRight?.openTab?.('side-chat'),
                  }), 'bottom') : null,
                  h(Button, {
                    size: 'sm', variant: 'outline', disabled: sending || !memorial.sessionId,
                    icon: h(IconQuestionOutlineRegular, { size: 13 }),
                    onClick: () => void handleQuickDispatch('ask-only'),
                  }, t('sendAsk')),
                  h(Button, {
                    size: 'sm', variant: 'primary', disabled: sending || !memorial.sessionId,
                    icon: h(IconPaperPlaneOutlineRegular, { size: 13 }),
                    onClick: () => void handleQuickDispatch('revise'),
                  }, sending ? t('sending') : t('sendRevise'))))) : null,

            isConvView && trayOpen ? renderTraySheet() : null,

            hasNewerVersion ? h('div', { className: 'mmp-update-strip', role: 'status' },
              h('span', null, tf(t, 'newVersionBanner', { latest: memorial.currentVersion, viewed: viewedVersion })),
              h(Button, { size: 'sm', variant: 'primary', onClick: () => setViewedVersionById(prev => ({ ...prev, [memorial.id]: memorial.currentVersion })) }, tf(t, 'switchToLatest', { latest: memorial.currentVersion }))) : null,

            generatingInfo?.error ? h('div', { className: 'mmp-err-strip', role: 'alert' },
              h('span', null, generatingInfo.error),
              h(Button, { size: 'sm', variant: 'ghost', icon: h(IconCloseOutlineRegular, { size: 12 }), onClick: () => store.cancelGenerate(memorial.id) })) : null,

            newGeneratingInfo?.error && memorial.sessionId ? h('div', { className: 'mmp-err-strip', role: 'alert' },
              h('span', null, newGeneratingInfo.error),
              h(Button, { size: 'sm', variant: 'ghost', icon: h(IconCloseOutlineRegular, { size: 12 }), onClick: () => store.cancelGenerate(`new:${memorial.sessionId}`) })) : null,

            !toolbarCollapsed ? h('div', {
              ref: dockRef,
              className: 'mmp-tool-dock',
            },
            h('div', {
              ref: pillRef,
              className: `mmp-tool-pill${toolbarDragging ? ' is-dragging' : ''}`,
              role: 'toolbar',
              'aria-label': 'Annotation tools',
              style: toolbarPos ? { transform: `translate3d(${toolbarPos.x}px, ${toolbarPos.y}px, 0)` } : undefined,
            },
            wrapTip(t('toolDrag'), h('button', {
              type: 'button',
              className: 'mmp-tool-grip',
              'aria-label': t('toolDrag'),
              onPointerDown: startToolbarDrag,
              onDoubleClick: resetToolbarPos,
            }, h(IconTool, { kind: 'grip', size: 14 })), 'bottom'),
            tools.map(item => wrapTip(item.label, h(Button, {
              key: item.id,
              size: 'sm',
              variant: tool === item.id ? 'primary' : 'ghost',
              'aria-label': item.label,
              'aria-pressed': tool === item.id,
              icon: h(IconTool, { kind: item.id, size: 14 }),
              onClick: () => {
                setTool(item.id)
                setEditingAnnId(null)
                if (item.id !== 'read') { setShowLayer(true); setSelectedAnnId(null) }
              },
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
            selectedAnn ? wrapTip(t('toolDeleteSel'), h(Button, {
              size: 'sm', variant: 'ghost', 'aria-label': t('toolDeleteSel'),
              icon: h(IconTrashOutlineRegular, { size: 13 }),
              onClick: () => removeAnn(selectedAnn.id),
            }), 'bottom') : null,
            wrapTip(t('toolUndo'), h(Button, {
              size: 'sm', variant: 'ghost', disabled: draftAnns.length === 0, 'aria-label': t('toolUndo'),
              icon: h(IconRefreshOutlineRegular, { size: 13 }),
              onClick: undoLastDraft,
            }), 'bottom'),
            wrapTip(showLayer ? t('toolHideLayer') : t('toolShowLayer'), h(Button, {
              size: 'sm', variant: 'ghost', 'aria-label': showLayer ? t('toolHideLayer') : t('toolShowLayer'),
              icon: h(showLayer ? IconEyeOutlineRegular : IconEyeOffOutlineRegular, { size: 14 }),
              onClick: () => setShowLayer(v => !v),
            }), 'bottom'),
            h('span', { className: 'mmp-tool-sep', 'aria-hidden': true }),
            wrapTip(t('toolCollapse'), h(Button, {
              size: 'sm',
              variant: 'ghost',
              'aria-label': t('toolCollapse'),
              icon: h(IconTool, { kind: 'collapse', size: 14 }),
              onClick: toggleToolbarCollapse,
            }), 'bottom'))) : null,
            hasToc ? h('div', { className: `mmp-toc-anchor${tocPopoverVisible ? ' is-pop' : ''}` },
              tocDockedVisible || tocPopoverVisible ? h('nav', {
                className: `mmp-toc-card${tocPopoverVisible ? ' is-popover' : ' is-docked'}${hasFloatingBar && !tocPopoverVisible ? ' is-with-bar' : ''}${hasSessionStrip && !tocPopoverVisible ? ' is-with-strip' : ''}`,
                'aria-label': t('tocTitle'),
                style: tocDockedVisible ? { width: `${tocRailWidth}px` } : undefined,
                onClick: e => e.stopPropagation(),
              },
              h('div', { className: 'mmp-toc-head' },
                h('span', { className: 'mmp-toc-lbl' }, t('tocTitle')),
                h(Button, {
                  size: 'sm',
                  variant: 'ghost',
                  'aria-label': t('tocHide'),
                  icon: h(IconChevronLeftOutlineRegular, { size: 13 }),
                  onClick: toggleToc,
                })),
              h('ol', { className: 'mmp-toc-list' },
                headings.map(item => h('li', { key: item.id, className: `mmp-toc-item is-l${item.level}` },
                  h('button', {
                    type: 'button',
                    className: `mmp-toc-btn${activeHeadingIdx === item.index ? ' is-active' : ''}`,
                    title: item.text,
                    onClick: () => jumpToHeading(item.index),
                  }, h('span', { className: 'mmp-ellip' }, item.text)))))) : null,
              tocMiniVisible ? wrapTip(t('tocShow'), h('button', {
                type: 'button',
                className: `mmp-toc-mini${hasFloatingBar ? ' is-with-bar' : ''}${hasSessionStrip ? ' is-with-strip' : ''}`,
                'aria-label': t('tocShow'),
                onClick: toggleToc,
              }, headings.slice(0, 14).map(item => h('span', {
                key: item.id,
                className: `mmp-toc-tick is-l${item.level}${activeHeadingIdx === item.index ? ' is-active' : ''}`,
              }))), 'right') : null) : null),

          h('div', {
            ref: scrollRef,
            className: `mmp-doc-scroll${isConvView ? ' is-conv' : ''}${hasFloatingBar ? ' has-float-bar' : ''}`,
          },
          h('div', { className: `mmp-stage${hasMarginRail ? ' has-margin' : ''}` },
          h('article', {
            ref: paperRef,
            className: `mmp-paper${tool !== 'read' ? ' is-drawing' : ''}${tool === 'eraser' ? ' is-erasing' : ''}${resizingWidth ? ' is-resizing' : ''}${dragOver ? ' is-drag-over' : ''}`,
            style: { maxWidth: paperMaxWidth === 'full' ? 'none' : `${paperMaxWidth}px` },
            onClick: handlePaperClick,
            onMouseUp: handleTextSelection,
            onKeyUp: handleTextSelection,
            onDragEnter: handlePaperDragEnter,
            onDragOver: handlePaperDragOver,
            onDragLeave: handlePaperDragLeave,
            onDrop: handlePaperDrop,
          },
          dragOver ? h('div', { className: 'mmp-drop-banner', role: 'status' },
            h(IconTool, { kind: 'upload', size: 15 }),
            h('span', null, t('dropAssetHint'))) : null,
          h('div', {
            className: 'mmp-width-rail is-left',
            title: t('widthDragHint'),
            'aria-hidden': true,
            onClick: e => e.stopPropagation(),
            onPointerDown: e => startWidthResize(e, 'left'),
            onDoubleClick: () => updatePaperMaxWidth(WIDTH_DEFAULT),
          }),
          h('div', {
            className: 'mmp-width-rail is-right',
            title: t('widthDragHint'),
            'aria-hidden': true,
            onClick: e => e.stopPropagation(),
            onPointerDown: e => startWidthResize(e, 'right'),
            onDoubleClick: () => updatePaperMaxWidth(WIDTH_DEFAULT),
          }),
            h('div', { className: 'mmp-paper-head' },
              editingTitle
                ? h('div', { className: 'mmp-title-edit', onClick: e => e.stopPropagation() },
                  h(Input, {
                    ref: titleInputRef,
                    className: 'mmp-title-input',
                    value: titleDraft,
                    disabled: savingTitle,
                    placeholder: t('renamePh'),
                    'aria-label': t('renameTitle'),
                    onChange: e => setTitleDraft(e.target.value),
                    onKeyDown: onInlineTitleKeyDown,
                    onBlur: () => { if (!titleCommittedRef.current) void commitInlineTitle() },
                  }))
                : h('h1', {
                  className: 'mmp-doc-title',
                  title: t('renameHint'),
                  onDoubleClick: e => { e.stopPropagation(); startInlineTitleEdit() },
                }, memorial.title)),

            h('div', { id: 'mmp-doc-panel', className: 'mmp-doc-body' },
              h(RichMarkdown, { text: docMarkdown, memorialId: memorial.id, workspacePath: memorial.workspacePath, t }),

              visualAssets.length > 0 ? h('section', { className: 'mmp-assets', 'aria-label': tf(t, 'assetsTitle', { n: visualAssets.length }) },
                h('div', { className: 'mmp-assets-head' },
                  h('span', { className: 'mmp-field-lbl' }, tf(t, 'assetsTitle', { n: visualAssets.length })),
                  h(Button, {
                    size: 'sm',
                    variant: 'ghost',
                    disabled: uploading,
                    icon: h(IconTool, { kind: 'upload', size: 13 }),
                    onClick: () => fileInputRef.current?.click?.(),
                  }, uploading ? t('uploadingToast') : t('uploadBtnShort'))),
                h('div', { className: 'mmp-assets-grid' },
                  visualAssets.map(({ att, visualKind }) => {
                    const url = att.path ? resolveMemorialAssetUrl(memorial.id, att.path, memorial.workspacePath) : ''
                    const relPath = toRelativeAssetPath(att.path, memorial.workspacePath)
                    const mdSnippet = visualKind === 'image' ? `![${att.label}](${relPath})` : `[${att.label}](${relPath})`
                    return h('div', {
                      key: att.id,
                      className: 'mmp-asset-card',
                      'data-asset-label': att.label,
                      onContextMenu: e => {
                        e.preventDefault()
                        e.stopPropagation()
                        ctxSeqRef.current += 1
                        setReaderCtx({ id: ctxSeqRef.current, kind: 'asset', att, visualKind, url, mdSnippet, x: e.clientX, y: e.clientY, triggerEl: e.currentTarget })
                      },
                    },
                      visualKind === 'image' && url
                        ? h('button', {
                          type: 'button',
                          className: 'mmp-asset-thumb',
                          title: t('assetOpenLightbox'),
                          'aria-label': `${t('assetOpenLightbox')}: ${att.label}`,
                          onClick: () => setLightbox({ src: url, alt: att.label }),
                        }, h('img', { src: url, alt: att.label, loading: 'lazy' }))
                        : visualKind === 'video' && url
                          ? h('video', { className: 'mmp-asset-video', controls: true, preload: 'metadata', src: url })
                          : h('button', {
                            type: 'button',
                            className: 'mmp-asset-doc',
                            onClick: () => openAttachmentInSidebar(memorial, att),
                          },
                          h(IconTool, { kind: visualKind === 'image' ? 'image' : 'sidebar', size: 15 }),
                          h('span', null, visualKind === 'canvas' ? t('assetKindCanvas') : (visualKind === 'pdf' ? t('assetKindPdf') : t('assetKindVideo')))),
                      h('div', { className: 'mmp-asset-foot' },
                        h('span', { className: 'mmp-asset-name mmp-ellip', title: att.path || att.label }, att.label),
                        h('div', { className: 'mmp-asset-acts' },
                          att.path ? wrapTip(t('assetCopyMd'), h('button', {
                            type: 'button',
                            className: 'mmp-asset-btn',
                            'aria-label': t('assetCopyMd'),
                            onClick: () => void copyToClipboard(mdSnippet).then(ok => showToast(ok ? t('assetCopiedMd') : t('copyFailed'), ok ? 'success' : undefined)),
                          }, h(IconTool, { kind: 'copy', size: 13 })), 'top') : null,
                          memorial.sessionId ? wrapTip(t('assetOpenSidebar'), h('button', {
                            type: 'button',
                            className: 'mmp-asset-btn',
                            'aria-label': t('assetOpenSidebar'),
                            onClick: () => openAttachmentInSidebar(memorial, att),
                          }, h(IconRightUpOutlineRegular, { size: 13 })), 'top') : null,
                          wrapTip(t('assetRemove'), h('button', {
                            type: 'button',
                            className: 'mmp-asset-btn',
                            'aria-label': t('assetRemove'),
                            onClick: () => void store.operate({ action: 'remove_attachment', memorialId: memorial.id, attachmentId: att.id })
                              .catch(err => showToast(err?.message || String(err))),
                          }, h(IconTrashOutlineRegular, { size: 12 })), 'top'))))
                  }))) : null,

              decisionSections.length > 0 ? h('div', { className: 'mmp-decisions' },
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
              className: `mmp-sel-pop${selectionPill.flipBelow ? ' is-below' : ''}`,
              role: 'toolbar',
              'aria-label': t('selToolbarLabel'),
              style: {
                left: `${Math.max(108, Math.min(Math.max(108, paperWidth - 108), selectionPill.cx * paperWidth))}px`,
                top: selectionPill.flipBelow
                  ? `${selectionPill.y + selectionPill.h + 10}px`
                  : `${Math.max(4, selectionPill.y - 44)}px`,
              },
              onPointerDown: e => e.stopPropagation(),
              onMouseUp: e => e.stopPropagation(),
            },
            h('button', {
              type: 'button',
              className: 'mmp-sel-act is-ink',
              onMouseDown: e => e.preventDefault(),
              onClick: () => addSelectionAnnotation('fix'),
            },
            h('span', { className: 'mmp-sel-dot', 'aria-hidden': true }),
            h(IconEditOutlineRegular, { size: 13 }),
            h('span', null, t('selAnnotate'))),
            h('button', {
              type: 'button',
              className: 'mmp-sel-act',
              onMouseDown: e => e.preventDefault(),
              onClick: () => addSelectionAnnotation('question'),
            },
            h(IconQuestionOutlineRegular, { size: 13 }),
            h('span', null, t('selAsk'))),
            h('span', { className: 'mmp-sel-sep', 'aria-hidden': true }),
            wrapTip(t('selCopy'), h('button', {
              type: 'button',
              className: 'mmp-sel-act is-icon',
              'aria-label': t('selCopy'),
              onMouseDown: e => e.preventDefault(),
              onClick: () => {
                const quote = selectionPill.quote
                setSelectionPill(null)
                if (typeof window !== 'undefined') window.getSelection?.()?.removeAllRanges?.()
                void copyToClipboard(quote).then(ok => showToast(ok ? t('selCopied') : t('copyFailed'), ok ? 'success' : undefined))
              },
            }, h(IconTool, { kind: 'copy', size: 13 })), selectionPill.flipBelow ? 'bottom' : 'top')) : null,

            showLayer ? h('div', {
              className: `mmp-overlay${tool !== 'read' ? ' is-active' : ''}${tool === 'eraser' ? ' is-erasing' : ''}`,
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
              canvasAnns.map(a => {
                const shp = effectiveShapeOf(a)
                const isSel = a.targetId === 'sel' && shp?.kind === 'rect'
                return renderShapeSvg(
                  shp,
                  paperWidth,
                  a.id,
                  `${markerPrefix}-arr-${shp?.color || 'vermilion'}`,
                  {
                    selected: selectedAnnId === a.id || editingAnnId === a.id,
                    hovered: hoveredAnnId === a.id,
                    highlighted: flashAnnId === a.id,
                    interactive: tool === 'read' || tool === 'eraser',
                    erasing: tool === 'eraser',
                    isTextHighlight: isSel,
                    onPointerDown: e => {
                      if (isSel && tool === 'read') {
                        e.stopPropagation()
                        setSelectedAnnId(a.id)
                        setEditingAnnId(cur => (cur === a.id ? null : a.id))
                        return
                      }
                      startShapeDrag(e, a, 'move')
                    },
                    onDoubleClick: e => {
                      e.stopPropagation()
                      if (tool === 'eraser') return
                      if (!isSel) expandToolbar()
                      setSelectedAnnId(a.id)
                      setEditingAnnId(a.id)
                    },
                    onEnter: () => {
                      setHoveredAnnId(a.id)
                      if (tool === 'eraser' && erasingDragRef.current) removeAnn(a.id)
                    },
                    onLeave: () => setHoveredAnnId(cur => (cur === a.id ? null : cur)),
                  },
                )
              }),
              renderSelectionBox(),
              hasMarginRail ? (() => {
                const connId = editingAnnId || hoveredAnnId || selectedAnnId
                const card = connId ? marginLayout.byId.get(connId) : null
                if (!card) return null
                const color = COLOR_CSS[card.ann.shape?.color] || COLOR_CSS.vermilion
                return h('line', {
                  key: `conn-${card.ann.id}`,
                  x1: Math.min(paperWidth, card.bounds.x + card.bounds.w + 2),
                  y1: card.bounds.y + Math.min(card.bounds.h, 24) / 2,
                  x2: paperWidth + 18,
                  y2: card.top + 18,
                  stroke: color,
                  strokeWidth: 1.25,
                  strokeDasharray: '3 3',
                  opacity: 0.65,
                  pointerEvents: 'none',
                })
              })() : (editingAnn && editingAnn.shape && rightMarginWidth >= 244 ? (() => {
                const b = shapeBounds(effectiveShapeOf(editingAnn), paperWidth)
                const color = COLOR_CSS[editingAnn.shape?.color] || COLOR_CSS.vermilion
                return h('line', {
                  key: `conn-${editingAnn.id}`,
                  x1: Math.min(paperWidth, b.x + b.w + 2),
                  y1: b.y + Math.min(b.h, 24) / 2,
                  x2: paperWidth + 14,
                  y2: Math.max(14, b.y + 8),
                  stroke: color,
                  strokeWidth: 1.2,
                  strokeDasharray: '3 3',
                  opacity: 0.55,
                  pointerEvents: 'none',
                })
              })() : null),
              drawing ? renderShapeSvg(
                drawing,
                paperWidth,
                'live-drawing',
                `${markerPrefix}-arr-${drawing.color || 'vermilion'}`,
                { selected: true },
              ) : null),
            canvasAnns.map(a => {
              const shp = effectiveShapeOf(a)
              const b = shapeBounds(shp, paperWidth)
              const pos = shapeAnchorPos(shp, paperWidth)
              const color = COLOR_CSS[shp?.color] || COLOR_CSS.vermilion
              const isPin = shp?.kind === 'pin'
              const isSel = a.targetId === 'sel' && shp?.kind === 'rect'
              if (hasMarginRail && isSel && marginLayout.byId.has(a.id)) return null
              const hasOuterSlot = rightMarginWidth >= 34
              const badgeLeft = isPin
                ? Math.max(4, Math.min(paperWidth - 26, pos.x - 10))
                : isSel
                  ? (hasOuterSlot ? paperWidth + 8 : Math.max(4, paperWidth - 26))
                  : Math.max(4, Math.min(hasOuterSlot ? paperWidth + 8 : paperWidth - 26, b.x + b.w + 4))
              const badgeTop = isPin
                ? Math.max(4, pos.y - 10)
                : isSel
                  ? Math.max(2, b.y + 1)
                  : Math.max(2, b.y - 9)
              return h('button', {
                key: `pin-${a.id}`,
                type: 'button',
                className: `mmp-pin-badge${editingAnnId === a.id || selectedAnnId === a.id ? ' is-open' : ''}${flashAnnId === a.id ? ' is-flash' : ''}${a.state !== 'draft' ? ' is-sent' : ''}`,
                style: { left: `${badgeLeft}px`, top: `${badgeTop}px`, '--ink': color },
                title: a.note || a.quote || a.shortId,
                onPointerDown: e => {
                  e.stopPropagation()
                  if (tool === 'eraser') { removeAnn(a.id); return }
                  if (isPin && tool === 'read') startShapeDrag(e, a, 'move')
                },
                onClick: e => {
                  e.stopPropagation()
                  if (tool === 'eraser') return
                  if (!isSel) expandToolbar()
                  setSelectedAnnId(a.id)
                  setEditingAnnId(cur => (cur === a.id ? null : a.id))
                },
              }, a.shortId)
            }),
            !hasMarginRail && editingAnn && editingAnn.shape ? h(InlineNotePopover, {
              item: editingAnn,
              bounds: shapeBounds(effectiveShapeOf(editingAnn), paperWidth),
              paperWidth,
              rightMargin: rightMarginWidth,
              onUpdate: (annId, patch) => store.operate({ action: 'update_annotation', memorialId: memorial.id, annotationId: annId, ...patch }),
              onDelete: removeAnn,
              onClose: () => setEditingAnnId(null),
              t,
            }) : null) : null),
          hasMarginRail ? h('aside', {
            className: 'mmp-margin-rail',
            'aria-label': t('marginNotesLabel'),
            style: { width: `${marginRailW}px`, minHeight: `${marginLayout.minHeight}px` },
          },
          marginLayout.cards.map(card => h(MarginNoteCard, {
            key: `mc-${card.ann.id}`,
            item: card.ann,
            editing: card.editing,
            active: hoveredAnnId === card.ann.id || selectedAnnId === card.ann.id,
            highlighted: flashAnnId === card.ann.id,
            style: { top: `${card.top}px` },
            onStartEdit: () => { setSelectedAnnId(card.ann.id); setEditingAnnId(card.ann.id) },
            onUpdate: (annId, patch) => store.operate({ action: 'update_annotation', memorialId: memorial.id, annotationId: annId, ...patch }),
            onDelete: removeAnn,
            onRequeue: annId => void store.operate({ action: 'requeue_annotation', memorialId: memorial.id, annotationId: annId }),
            onClose: () => setEditingAnnId(null),
            onEnter: () => setHoveredAnnId(card.ann.id),
            onLeave: () => setHoveredAnnId(cur => (cur === card.ann.id ? null : cur)),
            t,
          }))) : null),
          !hasMarginRail && showLayer && marginLayout.cards.some(c => Boolean(c.ann.note)) ? h('section', {
            className: 'mmp-inline-notes',
            style: alignedContainerStyle,
            'aria-label': t('marginNotesLabel'),
          },
          h('div', { className: 'mmp-inline-notes-head' },
            h('span', { className: 'mmp-field-lbl' }, `${t('marginNotesLabel')} (${marginLayout.cards.filter(c => Boolean(c.ann.note)).length})`)),
          h('div', { className: 'mmp-inline-notes-list' },
            marginLayout.cards.filter(c => Boolean(c.ann.note)).map(card => h(MarginNoteCard, {
              key: `in-${card.ann.id}`,
              item: card.ann,
              editing: false,
              active: hoveredAnnId === card.ann.id || selectedAnnId === card.ann.id,
              highlighted: flashAnnId === card.ann.id,
              style: null,
              onStartEdit: () => {
                setSelectedAnnId(card.ann.id)
                setEditingAnnId(card.ann.id)
                const scroller = findScrollContainer(scrollRef.current)
                if (card.bounds?.y !== undefined) scroller?.scrollTo?.({ top: Math.max(0, card.bounds.y - 160), behavior: 'smooth' })
              },
              onUpdate: (annId, patch) => store.operate({ action: 'update_annotation', memorialId: memorial.id, annotationId: annId, ...patch }),
              onDelete: removeAnn,
              onRequeue: annId => void store.operate({ action: 'requeue_annotation', memorialId: memorial.id, annotationId: annId }),
              onClose: () => setEditingAnnId(null),
              onEnter: () => setHoveredAnnId(card.ann.id),
              onLeave: () => setHoveredAnnId(cur => (cur === card.ann.id ? null : cur)),
              t,
            })))) : null),

          !isConvView ? h('footer', { className: 'mmp-reply-dock' },
            trayOpen ? renderTraySheet() : null,
            h('div', { className: 'mmp-reply-bar', style: alignedContainerStyle },
              h(Button, {
                size: 'sm',
                variant: enabledDrafts.length > 0 ? 'outline' : 'ghost',
                onClick: () => setTrayOpen(v => !v),
              }, tf(t, 'trayToggle', { n: enabledDrafts.length })),
              pickedCount > 0 ? h(Tag, { tone: 'neutral', className: 'mmp-picked-tag' }, tf(t, 'pickedCountTag', { n: pickedCount })) : null,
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
                }, sending ? t('sending') : t('sendRevise'))))) : null,

          toast?.action ? h('div', { className: 'mmp-toast-jump' },
            h(Button, { size: 'sm', variant: 'outline', icon: h(IconRightUpOutlineRegular, { size: 12 }), onClick: () => { toast.action.onClick(); setToast(null) } }, toast.action.label)) : null,

          lightbox ? (ImageLightbox
            ? h(ImageLightbox, {
              src: lightbox.src,
              alt: lightbox.alt || '',
              labels: { dialog: t('lightboxDialog'), close: t('close') },
              onClose: () => setLightbox(null),
            })
            : h(Modal, {
              open: true,
              onClose: () => setLightbox(null),
              title: lightbox.alt || t('lightboxDialog'),
              closeLabel: t('close'),
              className: 'mmp-modal',
              contentClassName: 'mmp-modal-body',
            }, h('img', { src: lightbox.src, alt: lightbox.alt || '', className: 'mmp-lightbox-fallback' }))) : null,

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
            memorialId: customGenModal === 'create' ? null : memorial.id,
            mode: customGenModal,
            onClose: () => setCustomGenModal(null),
            onStart: runGenerateBg,
            onCollectNew: customGenModal === 'create'
              ? () => {
                void store.collect(memorial.sessionId, { createNew: true })
                  .then(() => showToast(t('collectedToast'), 'success'), err => showToast(err?.message || String(err)))
              }
              : null,
            t,
          }) : null,

          readerCtx && readerCtxModel ? h(Menu, {
            key: `rctx-${readerCtx.id}`,
            open: true,
            anchor: null,
            portal: true,
            dense: true,
            autoFocus: true,
            contextual: true,
            anchorPoint: { x: readerCtx.x, y: readerCtx.y },
            submenuBackLabel: t('menuBack'),
            returnFocus: () => readerCtx.triggerEl,
            items: readerCtxModel.items,
            onClose: () => setReaderCtx(null),
            onSelect: id => {
              setReaderCtx(null)
              readerCtxModel.handlers.get(id)?.()
            },
          }) : null,

          renameTarget ? h(RenameModal, {
            memorial: renameTarget,
            onClose: () => setRenameTarget(null),
            onSave: async title => {
              await store.operate({ action: 'rename_memorial', memorialId: renameTarget.id, title })
              setRenameTarget(null)
              showToast(t('renamedToast'), 'success')
            },
            t,
          }) : null,

          deleteTarget ? h(DeleteMemorialModal, {
            memorial: deleteTarget,
            onClose: () => setDeleteTarget(null),
            onConfirm: async deleteFilePaths => {
              try {
                const res = await store.operate({
                  action: 'delete_memorial',
                  memorialId: deleteTarget.id,
                  ...(deleteFilePaths.length > 0 ? { deleteFilePaths } : {}),
                })
                setDeleteTarget(null)
                const failedCount = res?.result?.fileCleanup?.failed?.length ?? 0
                if (failedCount > 0) showToast(tf(t, 'deletePartialFail', { n: failedCount }))
              } catch (err) {
                showToast(err?.message || String(err))
              }
            },
            t,
          }) : null)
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
        const [sessionFilter, setSessionFilter] = React.useState(null)
        const [mobileView, setMobileView] = React.useState('list')
        const [sidebarCollapsed, setSidebarCollapsed] = React.useState(() => readStoredBool(STORAGE_SIDEBAR_COLLAPSED, false))
        const [sidebarWidth, setSidebarWidth] = React.useState(readStoredSidebarWidth)
        const [resizingSide, setResizingSide] = React.useState(false)
        const [groupBySession, setGroupBySession] = React.useState(() => readStoredBool(STORAGE_INBOX_GROUP, false))
        const [dragId, setDragId] = React.useState(null)
        const [dropTarget, setDropTarget] = React.useState(null)
        const [dropStatus, setDropStatus] = React.useState(null)
        const [fileDropCardId, setFileDropCardId] = React.useState(null)
        const [ctxMenu, setCtxMenu] = React.useState(null)
        const [renameTarget, setRenameTarget] = React.useState(null)
        const [deleteTarget, setDeleteTarget] = React.useState(null)
        const [createSessionTarget, setCreateSessionTarget] = React.useState(null)
        const [inboxToast, setInboxToast] = React.useState(null)
        const inboxToastSeqRef = React.useRef(0)
        const ctxSeqRef = React.useRef(0)

        const showInboxToast = React.useCallback((text, tone) => {
          inboxToastSeqRef.current += 1
          setInboxToast({ id: inboxToastSeqRef.current, text, tone })
        }, [])

        const clearDragState = React.useCallback(() => {
          setDragId(null)
          setDropTarget(null)
          setDropStatus(null)
          setFileDropCardId(null)
        }, [])

        const uploadFilesToCard = React.useCallback(async (memorialId, fileList) => {
          const files = Array.from(fileList || []).filter(Boolean)
          if (files.length === 0) return
          let lastOkName = ''
          let uploadedCount = 0
          try {
            for (const file of files) {
              const dataUrl = await readFileAsDataUrl(file)
              const res = await store.uploadAsset({
                memorialId,
                filename: file.name || 'image.png',
                mime: file.type || '',
                dataBase64: dataUrl,
              })
              uploadedCount += 1
              lastOkName = res?.asset?.label || file.name || 'asset'
            }
            if (uploadedCount > 0) {
              showInboxToast(tf(t, 'uploadedToast', { name: uploadedCount > 1 ? `${lastOkName} (+${uploadedCount - 1})` : lastOkName }), 'success')
            }
          } catch (err) {
            showInboxToast(tf(t, 'uploadFailedToast', { msg: err?.message || String(err) }))
          }
        }, [showInboxToast, t])

        const runInboxGenerate = React.useCallback(payload => {
          void store.generate(payload).then(json => {
            const isCreated = Boolean(payload?.createNew || json?.created)
            showInboxToast(tf(t, isCreated ? 'createdToast' : 'generatedToast', {
              v: json?.memorial?.currentVersion ?? 1,
              model: json?.routeLabel || json?.route?.model || t('modelFollowSession'),
            }), 'success')
          }, err => {
            if (err?.name !== 'AbortError') showInboxToast(err?.message || String(err))
          })
        }, [showInboxToast, t])

        React.useEffect(() => {
          if (!store.getSnapshot().loaded) void store.refresh()
        }, [])

        const toggleSidebar = React.useCallback(() => {
          setSidebarCollapsed(prev => {
            const next = !prev
            writeStored(STORAGE_SIDEBAR_COLLAPSED, next ? '1' : '0')
            return next
          })
        }, [])

        const toggleGroupBySession = React.useCallback(() => {
          setGroupBySession(prev => {
            const next = !prev
            writeStored(STORAGE_INBOX_GROUP, next ? '1' : '0')
            return next
          })
        }, [])

        const startSidebarResize = e => {
          if (e.button !== 0 || typeof window === 'undefined') return
          e.preventDefault()
          e.stopPropagation()
          const startX = e.clientX
          const startW = sidebarWidth
          let latest = startW
          setResizingSide(true)
          const onMove = ev => {
            latest = Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, Math.round(startW + (ev.clientX - startX))))
            setSidebarWidth(latest)
          }
          const onUp = () => {
            setResizingSide(false)
            window.removeEventListener('pointermove', onMove)
            window.removeEventListener('pointerup', onUp)
            writeStored(STORAGE_SIDEBAR_WIDTH, latest)
          }
          window.addEventListener('pointermove', onMove)
          window.addEventListener('pointerup', onUp)
        }

        const resetSidebarWidth = () => {
          setSidebarWidth(SIDEBAR_DEFAULT)
          writeStored(STORAGE_SIDEBAR_WIDTH, SIDEBAR_DEFAULT)
        }

        const countBySession = React.useMemo(() => {
          const map = new Map()
          for (const item of snap.memorials) {
            if (!item.sessionId) continue
            map.set(item.sessionId, (map.get(item.sessionId) ?? 0) + 1)
          }
          return map
        }, [snap.memorials])

        const filterCounts = React.useMemo(() => {
          let pending = 0
          let decision = 0
          let done = 0
          for (const item of snap.memorials) {
            if (item.reviewStatus === 'done') {
              done += 1
              continue
            }
            if (isAwaitingRevision(item)) continue
            pending += 1
            if (item.reviewStatus === 'needs-decision') decision += 1
          }
          return { pending, decision, done }
        }, [snap.memorials])

        const filtered = React.useMemo(() => {
          const q = query.trim().toLowerCase()
          const sfId = sessionFilter?.id || ''
          return snap.memorials.filter(item => {
            if (sfId && item.sessionId !== sfId) return false
            const awaiting = isAwaitingRevision(item)
            if (filter === 'pending' && (item.reviewStatus === 'done' || awaiting)) return false
            if (filter === 'decision' && (item.reviewStatus !== 'needs-decision' || awaiting)) return false
            if (filter === 'done' && item.reviewStatus !== 'done') return false
            if (!q) return true
            const latest = item.revisions?.[item.revisions.length - 1]
            return item.title.toLowerCase().includes(q)
              || (item.sessionTitle ?? '').toLowerCase().includes(q)
              || (latest?.summary?.conclusion ?? '').toLowerCase().includes(q)
              || (latest?.body ?? '').toLowerCase().includes(q)
          })
        }, [snap.memorials, filter, query, sessionFilter?.id])

        const groupedSections = React.useMemo(() => {
          if (!groupBySession) return null
          const map = new Map()
          for (const item of filtered) {
            const key = item.sessionId || '__standalone__'
            let grp = map.get(key)
            if (!grp) {
              grp = {
                key,
                sessionId: item.sessionId || '',
                title: item.sessionId ? (item.sessionTitle || item.title) : t('rtUnlinked'),
                latestAt: item.updatedAt || 0,
                items: [],
              }
              map.set(key, grp)
            }
            grp.items.push(item)
            if ((item.updatedAt || 0) > grp.latestAt) grp.latestAt = item.updatedAt || 0
          }
          return [...map.values()].toSorted((a, b) => b.latestAt - a.latestAt)
        }, [groupBySession, filtered, t])

        const displayList = React.useMemo(
          () => (groupedSections ? groupedSections.flatMap(g => g.items) : filtered),
          [groupedSections, filtered],
        )

        const active = filtered.find(m => m.id === snap.selectedId) ?? displayList[0] ?? null

        const activeSessionMemorials = React.useMemo(
          () => (active?.sessionId ? snap.memorials.filter(m => m.sessionId === active.sessionId) : []),
          [active?.sessionId, snap.memorials],
        )

        const onAfterMarkReviewed = React.useCallback((memorialId, nextStatus) => {
          if (nextStatus !== 'done') {
            showInboxToast(t('reopenedToast'), 'success')
            return
          }
          const idx = displayList.findIndex(m => m.id === memorialId)
          const nextItem = idx >= 0 ? (displayList[idx + 1] ?? displayList[idx - 1] ?? null) : null
          if (nextItem && nextItem.id !== memorialId) {
            store.selectMemorial(nextItem.id)
            showInboxToast(t('approvedNextToast'), 'success')
          } else {
            showInboxToast(filter !== 'all' ? t('approvedAllDoneToast') : t('approvedToast'), 'success')
          }
        }, [displayList, filter, showInboxToast, t])

        React.useEffect(() => {
          if (typeof window === 'undefined') return undefined
          const onKeyDown = e => {
            if (shouldIgnoreShortcut(e)) return
            if (e.metaKey || e.ctrlKey || e.altKey) return
            const k = e.key.toLowerCase()
            if (k === 'j' || e.key === 'ArrowDown') {
              if (displayList.length === 0) return
              e.preventDefault()
              const idx = active ? displayList.findIndex(m => m.id === active.id) : -1
              const nextIdx = idx < 0 ? 0 : Math.min(displayList.length - 1, idx + 1)
              store.selectMemorial(displayList[nextIdx].id)
            } else if (k === 'k' || e.key === 'ArrowUp') {
              if (displayList.length === 0) return
              e.preventDefault()
              const idx = active ? displayList.findIndex(m => m.id === active.id) : -1
              const prevIdx = idx < 0 ? 0 : Math.max(0, idx - 1)
              store.selectMemorial(displayList[prevIdx].id)
            } else if (k === 'e') {
              if (!active) return
              if (typeof document !== 'undefined' && document.querySelector('.mmp-tool-pill')) return
              e.preventDefault()
              const next = active.reviewStatus === 'done' ? 'unread' : 'done'
              void store.operate({ action: 'set_review_status', memorialId: active.id, reviewStatus: next })
                .then(() => onAfterMarkReviewed(active.id, next), err => showInboxToast(err?.message || String(err)))
            }
          }
          window.addEventListener('keydown', onKeyDown)
          return () => window.removeEventListener('keydown', onKeyDown)
        }, [displayList, active, onAfterMarkReviewed, showInboxToast])

        const filterItems = [
          { id: 'mmp-f-all', panelId: 'mmp-inbox-list', value: 'all', label: t('fAll') },
          { id: 'mmp-f-pending', panelId: 'mmp-inbox-list', value: 'pending', label: filterCounts.pending > 0 ? `${t('fPending')} ${filterCounts.pending}` : t('fPending') },
          { id: 'mmp-f-decision', panelId: 'mmp-inbox-list', value: 'decision', label: filterCounts.decision > 0 ? `${t('fDecision')} ${filterCounts.decision}` : t('fDecision') },
          { id: 'mmp-f-done', panelId: 'mmp-inbox-list', value: 'done', label: t('fDone') },
        ]

        const statusDropTargets = [
          { key: 'unread', tone: 'unread', label: t('dropStatusPending'), statusName: t('statusUnread') },
          { key: 'needs-decision', tone: 'decision', label: t('dropStatusDecision'), statusName: t('statusNeedsDecision') },
          { key: 'done', tone: 'done', label: t('dropStatusDone'), statusName: t('statusDone') },
        ]

        const inboxCtxModel = React.useMemo(() => {
          if (!ctxMenu) return null
          const items = []
          const handlers = new Map()
          if (ctxMenu.kind === 'memorial' && ctxMenu.memorial) {
            const m = snap.memorials.find(x => x.id === ctxMenu.memorial.id) ?? ctxMenu.memorial
            const awaiting = isAwaitingRevision(m)
            items.push({ id: 'pin', label: m.pinned ? t('unpinItem') : t('pinItem'), icon: h(IconPinOutlineRegular, { size: 13 }) })
            handlers.set('pin', () => {
              const nextPinned = !m.pinned
              void store.operate({ action: 'pin_memorial', memorialId: m.id, pinned: nextPinned })
                .then(() => showInboxToast(nextPinned ? t('pinnedToast') : t('unpinnedToast'), 'success'), err => showInboxToast(err?.message || String(err)))
            })
            if (m.reviewStatus !== 'done') {
              items.push({ id: 'status-done', label: t('markReviewed'), icon: h(IconCheckCircleOutlineRegular, { size: 13 }) })
              handlers.set('status-done', () => {
                void store.operate({ action: 'set_review_status', memorialId: m.id, reviewStatus: 'done' })
                  .then(() => onAfterMarkReviewed(m.id, 'done'), err => showInboxToast(err?.message || String(err)))
              })
            }
            if (m.reviewStatus !== 'unread' || awaiting) {
              items.push({ id: 'status-unread', label: t('markUnread'), icon: h(IconCheckOutlineRegular, { size: 13 }) })
              handlers.set('status-unread', () => {
                void store.operate({ action: 'set_review_status', memorialId: m.id, reviewStatus: 'unread' })
                  .then(() => showInboxToast(tf(t, 'movedStatusToast', { status: t('statusUnread') }), 'success'), err => showInboxToast(err?.message || String(err)))
              })
            }
            if (m.reviewStatus !== 'needs-decision' || awaiting) {
              items.push({ id: 'status-decision', label: t('markNeedsDecision'), icon: h(IconQuestionOutlineRegular, { size: 13 }) })
              handlers.set('status-decision', () => {
                void store.operate({ action: 'set_review_status', memorialId: m.id, reviewStatus: 'needs-decision' })
                  .then(() => showInboxToast(tf(t, 'movedStatusToast', { status: t('statusNeedsDecision') }), 'success'), err => showInboxToast(err?.message || String(err)))
              })
            }
            items.push({ type: 'separator', id: 'sep-in-1' })
            items.push({ id: 'rename', label: t('renameItem'), icon: h(IconEditOutlineRegular, { size: 13 }) })
            handlers.set('rename', () => setRenameTarget(m))
            if (m.sessionId) {
              items.push({ id: 'update', label: t('updateBtn'), icon: h(IconSparkleRegular, { size: 13 }) })
              handlers.set('update', () => runInboxGenerate({ sessionId: m.sessionId, memorialId: m.id }))
              items.push({ id: 'new-in-sess', label: t('newInSessionItem'), icon: h(IconTool, { kind: 'plus', size: 13 }) })
              handlers.set('new-in-sess', () => setCreateSessionTarget(m.sessionId))
            }
            items.push({ id: 'copy', label: t('copyMd'), icon: h(IconTool, { kind: 'copy', size: 13 }) })
            handlers.set('copy', () => {
              void copyToClipboard(memorialMarkdownText(m)).then(ok => showInboxToast(ok ? t('copied') : t('copyFailed'), ok ? 'success' : undefined))
            })
            if (m.sessionId) {
              items.push({ type: 'separator', id: 'sep-in-2' })
              items.push({ id: 'open-chat', label: t('openChat'), icon: h(IconRightUpOutlineRegular, { size: 13 }) })
              handlers.set('open-chat', () => store.openSession(m.sessionId, 'chat'))
              items.push({ id: 'only-sess', label: t('filterThisSession'), icon: h(IconSearchOutlineRegular, { size: 13 }) })
              handlers.set('only-sess', () => setSessionFilter({ id: m.sessionId, title: m.sessionTitle || m.title }))
            }
            items.push({ type: 'separator', id: 'sep-in-3' })
            items.push({ id: 'delete', label: t('deleteMemorial'), icon: h(IconTrashOutlineRegular, { size: 13 }), danger: true })
            handlers.set('delete', () => setDeleteTarget(m))
          } else if (ctxMenu.kind === 'group') {
            const grpItems = Array.isArray(ctxMenu.items) ? ctxMenu.items : []
            const pendingIds = grpItems.filter(m => m.reviewStatus !== 'done').map(m => m.id)
            items.push({
              id: 'bulk-done',
              label: t('bulkReviewSession'),
              icon: h(IconCheckCircleOutlineRegular, { size: 13 }),
              ...(pendingIds.length === 0 ? { disabled: true } : {}),
            })
            handlers.set('bulk-done', () => {
              if (pendingIds.length === 0) return
              void store.operate({ action: 'bulk_review_status', memorialIds: pendingIds, reviewStatus: 'done' })
                .then(res => {
                  const n = res?.result?.updatedCount ?? pendingIds.length
                  if (n > 0) showInboxToast(tf(t, 'bulkReviewedToast', { n }), 'success')
                }, err => showInboxToast(err?.message || String(err)))
            })
            if (ctxMenu.sessionId) {
              items.push({ id: 'grp-new', label: t('newInSessionItem'), icon: h(IconTool, { kind: 'plus', size: 13 }) })
              handlers.set('grp-new', () => setCreateSessionTarget(ctxMenu.sessionId))
              items.push({ id: 'grp-chat', label: t('openChat'), icon: h(IconRightUpOutlineRegular, { size: 13 }) })
              handlers.set('grp-chat', () => store.openSession(ctxMenu.sessionId, 'chat'))
            }
          }
          return items.length > 0 ? { items, handlers } : null
        }, [ctxMenu, snap.memorials, onAfterMarkReviewed, runInboxGenerate, showInboxToast, t])

        const onSearchKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Escape' && query) { e.preventDefault(); setQuery('') }
        }

        const renderCard = (item, hideSessionLabel = false) => {
          const latest = item.revisions?.[item.revisions.length - 1]
          const draftCount = (item.annotations ?? []).filter(a => a.state === 'draft' && a.enabled).length
          const isSelected = active?.id === item.id
          const rtInfo = snap.runtime[item.sessionId]
          const activeRt = rtInfo?.state === 'running' || rtInfo?.state === 'needs_attention'
          const awaiting = isAwaitingRevision(item)
          const statusTone = item.reviewStatus === 'done'
            ? 'done'
            : (awaiting ? 'awaiting' : (item.reviewStatus === 'needs-decision' ? 'decision' : 'unread'))
          const isActionable = statusTone === 'decision' || statusTone === 'unread'
          const sessCount = item.sessionId ? (countBySession.get(item.sessionId) ?? 0) : 0
          const showSessLabel = !hideSessionLabel && Boolean(item.sessionTitle && (sessCount > 1 || item.sessionTitle !== item.title))
          const sessLabelText = sessCount > 1
            ? tf(t, 'fromSessionCount', { title: item.sessionTitle, n: sessCount })
            : item.sessionTitle
          const isDragging = dragId === item.id
          const isFileDrop = fileDropCardId === item.id
          const dropCls = dropTarget?.id === item.id ? ` is-drop-${dropTarget.pos}` : ''
          return h('button', {
            key: item.id,
            type: 'button',
            draggable: true,
            className: `mmp-list-item${isSelected ? ' is-active' : ''}${isActionable ? ' is-unread' : ''}${isDragging ? ' is-dragging' : ''}${dropCls}${isFileDrop ? ' is-file-drop' : ''}`,
            'aria-current': isSelected ? 'true' : undefined,
            onClick: () => { store.selectMemorial(item.id); setMobileView('detail') },
            onDragStart: e => {
              setDragId(item.id)
              setDropTarget(null)
              setDropStatus(null)
              setFileDropCardId(null)
              e.dataTransfer?.setData?.(MEMORIAL_DRAG_MIME, item.id)
              if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move'
            },
            onDragEnd: clearDragState,
            onDragOver: e => {
              if (!dragId && hasDraggedFiles(e)) {
                e.preventDefault()
                if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
                if (fileDropCardId !== item.id) setFileDropCardId(item.id)
                return
              }
              if (dragId && dragId !== item.id) {
                e.preventDefault()
                if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'
                const rect = e.currentTarget.getBoundingClientRect()
                const pos = e.clientY < rect.top + rect.height / 2 ? 'before' : 'after'
                setDropTarget(prev => (prev && prev.id === item.id && prev.pos === pos ? prev : { id: item.id, pos }))
              }
            },
            onDragLeave: e => {
              if (!e.currentTarget.contains(e.relatedTarget)) {
                if (dropTarget?.id === item.id) setDropTarget(null)
                if (fileDropCardId === item.id) setFileDropCardId(null)
              }
            },
            onDrop: e => {
              if (!dragId && hasDraggedFiles(e)) {
                e.preventDefault()
                setFileDropCardId(null)
                if (e.dataTransfer?.files?.length) void uploadFilesToCard(item.id, e.dataTransfer.files)
                return
              }
              e.preventDefault()
              const srcId = dragId || e.dataTransfer?.getData?.(MEMORIAL_DRAG_MIME) || ''
              const pos = dropTarget?.id === item.id ? dropTarget.pos : 'before'
              clearDragState()
              if (!srcId || srcId === item.id) return
              const orderedIds = buildReorderedIds(displayList, srcId, item.id, pos)
              if (!orderedIds) return
              const srcItem = displayList.find(m => m.id === srcId)
              const sameOrder = orderedIds.every((id, idx) => displayList[idx]?.id === id)
              if (sameOrder && Boolean(srcItem?.pinned) === Boolean(item.pinned)) return
              void store.operate({ action: 'reorder_memorials', orderedIds, movedId: srcId, pinned: Boolean(item.pinned) })
                .then(() => showInboxToast(t('reorderedToast'), 'success'), err => showInboxToast(err?.message || String(err)))
            },
            onContextMenu: e => {
              e.preventDefault()
              e.stopPropagation()
              ctxSeqRef.current += 1
              setCtxMenu({ id: ctxSeqRef.current, kind: 'memorial', memorial: item, x: e.clientX, y: e.clientY, triggerEl: e.currentTarget })
            },
          },
          h('div', { className: 'mmp-list-head' },
            isActionable ? h('span', { className: `mmp-status-dot is-${statusTone}`, 'aria-hidden': true }) : null,
            item.pinned ? h(IconPinOutlineRegular, { size: 12, className: 'mmp-pin-ico', 'aria-hidden': true }) : null,
            h('span', { className: 'mmp-list-title', title: item.title }, item.title)),
          isFileDrop ? h('span', { className: 'mmp-card-drop-hint' }, t('dropFilesToCard')) : null,
          showSessLabel ? h('span', { className: 'mmp-list-sess mmp-ellip', title: sessLabelText }, sessLabelText) : null,
          latest?.summary?.conclusion ? h('p', { className: 'mmp-list-excerpt' }, latest.summary.conclusion) : null,
          h('div', { className: 'mmp-list-foot' },
            h('div', { className: 'mmp-list-meta' },
              h('span', { className: `mmp-status-chip is-${statusTone}` },
                statusTone === 'decision'
                  ? t('statusNeedsDecision')
                  : (statusTone === 'unread' ? t('statusUnread') : (statusTone === 'awaiting' ? t('statusAwaiting') : t('statusDone')))),
              h('span', { className: 'mmp-ver-chip' }, `v${item.currentVersion}`),
              draftCount > 0 ? h('span', { className: 'mmp-dot-lbl is-ink' }, tf(t, 'trayToggle', { n: draftCount })) : null,
              activeRt ? h('span', { className: 'mmp-rt-mini' },
                h(StateDot, { state: rtInfo.state, size: 7 }),
                rtInfo.state === 'running' ? t('rtRunning') : t('rtAttention')) : null),
            h('span', { className: 'mmp-list-time' }, formatRelTime(item.updatedAt, t))))
        }

        return h('section', {
          className: `mmp-inbox${mobileView === 'detail' && active ? ' is-detail' : ''}${sidebarCollapsed ? ' is-collapsed' : ''}${resizingSide ? ' is-resizing-side' : ''}`,
          style: sidebarCollapsed ? undefined : { '--mmp-side-w': `${sidebarWidth}px` },
          'aria-label': t('inboxTitle'),
        },
        inboxToast && Toast ? h(Toast, {
          key: inboxToast.id,
          text: inboxToast.text,
          tone: inboxToast.tone,
          holdMs: 3200,
          onDone: () => setInboxToast(null),
        }) : null,
        h('aside', { className: 'mmp-sidebar' },
          h('div', { className: 'mmp-side-head' },
            h('div', { className: 'mmp-row mmp-min0' },
              h(IconMemorial, { size: 16 }),
              h('h2', { className: 'mmp-side-title' }, t('inboxTitle')),
              snap.memorials.length > 0 ? h('span', { className: 'mmp-side-count' }, String(snap.memorials.length)) : null),
            h('div', { className: 'mmp-row' },
              wrapTip(groupBySession ? t('inboxFlatView') : t('inboxGroupView'), h(Button, {
                size: 'sm',
                variant: groupBySession ? 'outline' : 'ghost',
                'aria-label': groupBySession ? t('inboxFlatView') : t('inboxGroupView'),
                'aria-pressed': groupBySession,
                icon: h(IconTool, { kind: 'group', size: 14 }),
                onClick: toggleGroupBySession,
              }), 'bottom'),
              wrapTip(t('refresh'), h(Button, {
                size: 'sm', variant: 'ghost', disabled: snap.loading, 'aria-label': t('refresh'),
                icon: h(IconRefreshOutlineRegular, { size: 14 }),
                onClick: () => void store.refresh({ force: true }),
              }), 'bottom'),
              wrapTip(t('sidebarCollapse'), h(Button, {
                size: 'sm', variant: 'ghost', className: 'mmp-hide-sm', 'aria-label': t('sidebarCollapse'),
                icon: h(IconTool, { kind: 'sidebar', size: 14 }),
                onClick: toggleSidebar,
              }), 'bottom'))),
          h('div', { className: 'mmp-side-controls' },
            dragId
              ? h('div', { className: 'mmp-drop-statuses', role: 'group', 'aria-label': t('dropToStatusHint') },
                statusDropTargets.map(st => h('div', {
                  key: st.key,
                  className: `mmp-drop-pill is-${st.tone}${dropStatus === st.key ? ' is-over' : ''}`,
                  onDragOver: e => {
                    e.preventDefault()
                    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'
                    if (dropStatus !== st.key) setDropStatus(st.key)
                  },
                  onDragLeave: e => {
                    if (!e.currentTarget.contains(e.relatedTarget) && dropStatus === st.key) setDropStatus(null)
                  },
                  onDrop: e => {
                    e.preventDefault()
                    const srcId = dragId || e.dataTransfer?.getData?.(MEMORIAL_DRAG_MIME) || ''
                    clearDragState()
                    if (!srcId) return
                    void store.operate({ action: 'set_review_status', memorialId: srcId, reviewStatus: st.key })
                      .then(() => showInboxToast(tf(t, 'movedStatusToast', { status: st.statusName }), 'success'), err => showInboxToast(err?.message || String(err)))
                  },
                }, st.label)))
              : h(SegmentedTabs, { size: 'sm', label: t('filterLabel'), value: filter, items: filterItems, onChange: setFilter }),
            h('div', { className: 'mmp-search-wrap' },
              h(IconSearchOutlineRegular, { size: 14, className: 'mmp-search-ico' }),
              h(Input, { className: 'mmp-search-in', value: query, placeholder: t('searchPh'), 'aria-label': t('searchPh'), onChange: e => setQuery(e.target.value), onKeyDown: onSearchKeyDown }),
              query ? h('button', {
                type: 'button',
                className: 'mmp-search-clr',
                'aria-label': t('clearSearch'),
                onClick: () => setQuery(''),
              }, h(IconCloseOutlineRegular, { size: 12 })) : null),
            sessionFilter ? h('div', { className: 'mmp-sess-filter-bar' },
              h('span', { className: 'mmp-ellip', title: sessionFilter.title }, sessionFilter.title),
              wrapTip(t('sessionFilterClear'), h('button', {
                type: 'button',
                className: 'mmp-sess-filter-clr',
                'aria-label': t('sessionFilterClear'),
                onClick: () => setSessionFilter(null),
              }, h(IconCloseOutlineRegular, { size: 12 })), 'top')) : null),
          snap.error ? h('p', { className: 'mmp-err mmp-pad-x', role: 'alert' }, snap.error) : null,
          h('div', { id: 'mmp-inbox-list', className: 'mmp-list' },
            filtered.length === 0
              ? h('div', { className: 'mmp-empty-list' }, h('p', { className: 'mmp-caption' }, snap.memorials.length === 0 ? t('emptyInboxTitle') : t('emptyFilter')))
              : (groupedSections
                ? groupedSections.map(grp => {
                  const grpRt = grp.sessionId ? snap.runtime[grp.sessionId] : null
                  const grpActiveRt = grpRt?.state === 'running' || grpRt?.state === 'needs_attention'
                  return h('div', { key: grp.key, className: 'mmp-group' },
                    h('div', {
                      className: 'mmp-group-head',
                      onContextMenu: e => {
                        e.preventDefault()
                        e.stopPropagation()
                        ctxSeqRef.current += 1
                        setCtxMenu({
                          id: ctxSeqRef.current,
                          kind: 'group',
                          sessionId: grp.sessionId,
                          sessionTitle: grp.title,
                          items: grp.items,
                          x: e.clientX,
                          y: e.clientY,
                          triggerEl: e.currentTarget,
                        })
                      },
                    },
                      grpActiveRt ? h(StateDot, { state: grpRt.state, size: 7 }) : null,
                      h('span', { className: 'mmp-group-title mmp-ellip', title: grp.title }, grp.title),
                      h('span', { className: 'mmp-group-count' }, String(grp.items.length))),
                    grp.items.map(item => renderCard(item, true)))
                })
                : filtered.map(item => renderCard(item, false)))),
          h('div', { className: 'mmp-side-foot mmp-hide-sm' }, t('inboxShortcutsHint')),
          h('div', {
            className: 'mmp-side-resizer',
            title: t('sidebarResizeHint'),
            'aria-hidden': true,
            onPointerDown: startSidebarResize,
            onDoubleClick: resetSidebarWidth,
          })),

        h('main', { className: 'mmp-detail' },
          active
            ? h(MemorialReader, {
              memorial: active,
              sessionMemorials: activeSessionMemorials,
              onSelectSessionMemorial: id => store.selectMemorial(id),
              onAfterMarkReviewed,
              rt: snap.runtime[active.sessionId],
              onBack: () => setMobileView('list'),
              showInboxLink: false,
              onExpandSidebar: sidebarCollapsed ? toggleSidebar : null,
              focusTarget: snap.focusTarget,
              generatingInfo: snap.generating[active.id] ?? null,
              newGeneratingInfo: active.sessionId ? (snap.generating[`new:${active.sessionId}`] ?? null) : null,
              t,
            })
            : (snap.memorials.length > 0
              ? h('div', { className: 'mmp-empty-state' },
                sidebarCollapsed ? h(Button, { size: 'sm', variant: 'outline', icon: h(IconTool, { kind: 'sidebar', size: 14 }), onClick: toggleSidebar }, t('sidebarExpand')) : null,
                h(IconMemorial, { size: 28, className: 'mmp-empty-ico' }),
                h('h3', { className: 'mmp-empty-title' }, t('emptyFilter')),
                h(Button, { size: 'sm', variant: 'outline', onClick: () => { setFilter('all'); setQuery(''); setSessionFilter(null) } }, t('resetFilter')))
              : h('div', { className: 'mmp-empty-state' },
                sidebarCollapsed ? h(Button, { size: 'sm', variant: 'outline', icon: h(IconTool, { kind: 'sidebar', size: 14 }), onClick: toggleSidebar }, t('sidebarExpand')) : null,
                h(IconMemorial, { size: 28, className: 'mmp-empty-ico' }),
                h('h3', { className: 'mmp-empty-title' }, t('emptyInboxTitle')),
                h('p', { className: 'mmp-empty-desc' }, t('emptyInboxDesc'))))),
        ctxMenu && inboxCtxModel ? h(Menu, {
          key: `ictx-${ctxMenu.id}`,
          open: true,
          anchor: null,
          portal: true,
          dense: true,
          autoFocus: true,
          contextual: true,
          anchorPoint: { x: ctxMenu.x, y: ctxMenu.y },
          submenuBackLabel: t('menuBack'),
          returnFocus: () => ctxMenu.triggerEl,
          items: inboxCtxModel.items,
          onClose: () => setCtxMenu(null),
          onSelect: id => {
            setCtxMenu(null)
            inboxCtxModel.handlers.get(id)?.()
          },
        }) : null,
        renameTarget ? h(RenameModal, {
          memorial: renameTarget,
          onClose: () => setRenameTarget(null),
          onSave: async title => {
            await store.operate({ action: 'rename_memorial', memorialId: renameTarget.id, title })
            setRenameTarget(null)
            showInboxToast(t('renamedToast'), 'success')
          },
          t,
        }) : null,
        createSessionTarget ? h(CustomGenerateModal, {
          sessionId: createSessionTarget,
          memorialId: null,
          mode: 'create',
          onClose: () => setCreateSessionTarget(null),
          onStart: runInboxGenerate,
          onCollectNew: () => {
            void store.collect(createSessionTarget, { createNew: true })
              .then(() => showInboxToast(t('collectedToast'), 'success'), err => showInboxToast(err?.message || String(err)))
          },
          t,
        }) : null,
        deleteTarget ? h(DeleteMemorialModal, {
          memorial: deleteTarget,
          onClose: () => setDeleteTarget(null),
          onConfirm: async deleteFilePaths => {
            try {
              const res = await store.operate({
                action: 'delete_memorial',
                memorialId: deleteTarget.id,
                ...(deleteFilePaths.length > 0 ? { deleteFilePaths } : {}),
              })
              setDeleteTarget(null)
              const failedCount = res?.result?.fileCleanup?.failed?.length ?? 0
              if (failedCount > 0) showInboxToast(tf(t, 'deletePartialFail', { n: failedCount }))
            } catch (err) {
              showInboxToast(err?.message || String(err))
            }
          },
          t,
        }) : null)
      }

      const sameMemorialList = (a, b) => a === b
        || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, idx) => Object.is(item, b[idx])))

      const convSnapEq = (a, b) => Object.is(a, b)
        || (Boolean(a && b)
          && Object.is(a.loaded, b.loaded)
          && Object.is(a.memorial, b.memorial)
          && Object.is(a.rt, b.rt)
          && Object.is(a.focusTarget, b.focusTarget)
          && Object.is(a.generatingInfo, b.generatingInfo)
          && Object.is(a.newGeneratingInfo, b.newGeneratingInfo)
          && sameMemorialList(a.sessionMemorials, b.sessionMemorials))

      function ConversationMemorialView({ sessionId }) {
        const t = useT()
        const snap = useSlice(store, s => {
          const sessionMemorials = sessionId ? (s.state?.memorials ?? []).filter(m => m.sessionId === sessionId) : []
          const preferredId = sessionId ? (s.selectedBySession?.[sessionId] ?? null) : null
          const active = (preferredId ? sessionMemorials.find(m => m.id === preferredId) : null) ?? sessionMemorials[0] ?? null
          return {
            loaded: s.loaded,
            memorial: active,
            sessionMemorials,
            rt: sessionId ? (s.runtime?.[sessionId] ?? null) : null,
            focusTarget: s.focusTarget,
            generatingInfo: active ? (s.generating?.[active.id] ?? null) : null,
            newGeneratingInfo: sessionId ? (s.generating?.[`new:${sessionId}`] ?? null) : null,
          }
        }, convSnapEq)
        const [collecting, setCollecting] = React.useState(false)
        const [customOpen, setCustomOpen] = React.useState(false)
        const [focusInput, setFocusInput] = React.useState('')
        const [err, setErr] = React.useState('')

        React.useEffect(() => {
          if (sessionId) void store.refresh({ sessionId })
        }, [sessionId])

        const handleCollect = async () => {
          if (!sessionId) return
          setCollecting(true)
          setErr('')
          try { await store.collect(sessionId, { createNew: true }) }
          catch (error) { setErr(error?.message || String(error)) }
          finally { setCollecting(false) }
        }

        const startGenerate = payload => {
          setErr('')
          void store.generate(payload).then(() => {
            setFocusInput('')
          }, error => {
            if (error?.name !== 'AbortError') setErr(error?.message || String(error))
          })
        }

        const onFocusKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Enter' && !e.shiftKey && sessionId && !collecting) {
            e.preventDefault()
            startGenerate({
              sessionId,
              createNew: true,
              ...(focusInput.trim() ? { focus: focusInput.trim() } : {}),
            })
          }
        }

        if (snap.memorial) {
          return h('section', { className: 'mmp-conv-root', 'aria-label': t('tabBrief') },
            h(MemorialReader, {
              memorial: snap.memorial,
              sessionMemorials: snap.sessionMemorials,
              onSelectSessionMemorial: id => store.selectSessionMemorial(sessionId, id),
              rt: snap.rt,
              onBack: null,
              showInboxLink: true,
              focusTarget: snap.focusTarget,
              generatingInfo: snap.generatingInfo,
              newGeneratingInfo: snap.newGeneratingInfo,
              t,
            }))
        }

        const isGen = Boolean(snap.newGeneratingInfo && snap.newGeneratingInfo.startedAt > 0)
        return h('section', { className: 'mmp-conv-root mmp-create-wrap', 'aria-label': t('tabBrief') },
          h('div', { className: 'mmp-create-card' },
            h('div', { className: 'mmp-create-head' },
              h('div', { className: 'mmp-create-badge', 'aria-hidden': true }, h(IconMemorial, { size: 20 })),
              h('div', { className: 'mmp-col mmp-gap-xs' },
                h('h3', { className: 'mmp-create-title' }, t('emptySessionTitle')),
                h('p', { className: 'mmp-create-desc' }, t('emptySessionDesc')))),
            isGen
              ? h('div', { className: 'mmp-create-progress', role: 'status' },
                h('div', { className: 'mmp-row mmp-min0' },
                  h(StateDot, { state: 'running', size: 9 }),
                  h('span', { className: 'mmp-create-status' }, t('creatingSilentStatus'))),
                h(Button, {
                  size: 'sm', variant: 'outline',
                  icon: h(IconCloseOutlineRegular, { size: 13 }),
                  onClick: () => store.cancelGenerate(`new:${sessionId}`),
                }, t('cancelGen')))
              : h(React.Fragment, null,
                h('div', { className: 'mmp-create-input-row' },
                  h(Input, {
                    className: 'mmp-create-input',
                    value: focusInput,
                    disabled: collecting || !sessionId,
                    placeholder: t('createFocusPh'),
                    'aria-label': t('createFocusPh'),
                    onChange: e => setFocusInput(e.target.value),
                    onKeyDown: onFocusKeyDown,
                  })),
                h('div', { className: 'mmp-create-actions' },
                  h('div', { className: 'mmp-row mmp-wrap' },
                    h(Button, {
                      size: 'sm', variant: 'primary', disabled: collecting || !sessionId,
                      icon: h(IconSparkleRegular, { size: 14 }),
                      onClick: () => startGenerate({
                        sessionId,
                        createNew: true,
                        ...(focusInput.trim() ? { focus: focusInput.trim() } : {}),
                      }),
                    }, t('generateBtn')),
                    h(Button, {
                      size: 'sm', variant: 'outline', disabled: collecting || !sessionId,
                      icon: h(IconPaperclipOutlineRegular, { size: 14 }),
                      onClick: () => void handleCollect(),
                    }, collecting ? t('collecting') : t('collectBtn'))),
                  h(Button, {
                    size: 'sm', variant: 'ghost', disabled: !sessionId,
                    onClick: () => setCustomOpen(true),
                  }, t('genCustomItem')))),
            (err || snap.newGeneratingInfo?.error)
              ? h('p', { className: 'mmp-err', role: 'alert' }, err || snap.newGeneratingInfo.error)
              : null,
            h('div', { className: 'mmp-create-foot' },
              h('span', { className: 'mmp-caption' }, t('createQuietHint')),
              h(Button, {
                size: 'sm', variant: 'ghost',
                icon: h(IconMemorial, { size: 13 }),
                onClick: () => store.openPanel(null),
              }, t('openInbox')))),
          customOpen && sessionId ? h(CustomGenerateModal, {
            sessionId,
            memorialId: null,
            mode: 'create',
            onClose: () => setCustomOpen(false),
            onStart: startGenerate,
            onCollectNew: () => void handleCollect(),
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
            h('div', { className: 'mmp-set-card mmp-col mmp-gap-xs' },
              h('div', { className: 'mmp-set-grid' },
                h('div', { className: 'mmp-col mmp-gap-xs' },
                  h('span', { className: 'mmp-field-lbl' }, t('settingsModelLabel')),
                  h(NativeSelect, { value: routeVal, options: buildModelOptions(groups, routeVal, t), disabled: saving, ariaLabel: t('settingsModelLabel'), onChange: next => { setRouteVal(next); setEffort(''); setStatusMsg('') } })),
                efforts.length > 0 ? h('div', { className: 'mmp-col mmp-gap-xs' },
                  h('span', { className: 'mmp-field-lbl' }, t('settingsEffortLabel')),
                  h(NativeSelect, { value: effort, options: effortOptions, disabled: saving, ariaLabel: t('settingsEffortLabel'), onChange: next => { setEffort(next); setStatusMsg('') } })) : null),
              h('p', { className: 'mmp-caption' }, t('settingsModelHint'))),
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
.mmp-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.mmp-caption{font-size:12px;color:var(--dsw-alias-label-tertiary);line-height:1.45}
.mmp-err{margin:0;font-size:12px;color:var(--dsw-alias-state-error-primary)}
.mmp-body-note{margin:0;font-size:13px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
.mmp-field-lbl{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}

.mmp-inbox{display:grid;grid-template-columns:var(--mmp-side-w,328px) minmax(0,1fr);height:100%;min-height:0;overflow:hidden;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.mmp-inbox.is-collapsed{grid-template-columns:minmax(0,1fr)}
.mmp-inbox.is-collapsed .mmp-sidebar{display:none}
.mmp-inbox.is-resizing-side{user-select:none;-webkit-user-select:none;cursor:col-resize}
.mmp-conv-root{display:flex;flex-direction:column;flex:1 0 auto;min-height:100%;width:100%;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.mmp-sidebar{position:relative;display:flex;flex-direction:column;min-height:0;border-right:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.mmp-side-resizer{position:absolute;top:0;right:-4px;bottom:0;width:9px;cursor:col-resize;z-index:20;touch-action:none}
.mmp-side-resizer::after{content:'';position:absolute;top:0;bottom:0;left:4px;width:2px;background:transparent;transition:background-color 140ms}
.mmp-inbox.is-resizing-side .mmp-side-resizer::after{background:var(--dsw-alias-state-business-primary)}
.mmp-side-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 12px 8px}
.mmp-side-title{margin:0;font-size:14.5px;font-weight:600;color:var(--dsw-alias-label-primary)}
.mmp-side-count{font-size:11.5px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);padding:1px 6px;border-radius:999px;background:var(--dsw-alias-bg-layer-2)}
.mmp-side-controls{display:flex;flex-direction:column;gap:8px;padding:0 12px 10px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.mmp-side-controls [role="tab"]{white-space:nowrap;padding-inline:8px}
.mmp-drop-statuses{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.mmp-drop-pill{display:flex;align-items:center;justify-content:center;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;height:28px;padding:0 6px;border:1px dashed var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));border-radius:8px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11.5px;font-weight:500;transition:border-color 110ms,background-color 110ms,color 110ms}
.mmp-drop-pill.is-over{border-style:solid;border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-tertiary,var(--dsw-alias-interactive-bg-hover));color:var(--dsw-alias-state-business-primary)}
.mmp-drop-pill.is-decision.is-over{border-color:var(--dsw-alias-state-warn-primary);background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.mmp-drop-pill.is-done.is-over{border-color:var(--dsw-alias-state-success-primary);background:var(--dsw-alias-state-success-tertiary,var(--dsw-alias-interactive-bg-hover));color:var(--dsw-alias-state-success-primary)}
.mmp-sess-filter-bar{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0;padding:4px 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-bg-layer-2);font-size:12px;color:var(--dsw-alias-label-secondary)}
.mmp-sess-filter-clr{flex:none;display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;padding:0;border:0;border-radius:999px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer}
.mmp-search-wrap{position:relative;display:flex;align-items:center;width:100%}
.mmp-search-wrap>*{width:100%;min-width:0}
.mmp-search-ico{position:absolute;left:10px;width:auto;color:var(--dsw-alias-label-tertiary);pointer-events:none;z-index:1}
.mmp-search-in{width:100%;padding-left:30px;padding-right:26px}
.mmp-search-clr{position:absolute;right:6px;width:20px;height:20px;padding:0;border:0;border-radius:999px;background:transparent;color:var(--dsw-alias-label-tertiary);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;z-index:1}
.mmp-list{flex:1 1 auto;min-height:0;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:6px}
.mmp-side-foot{flex:none;padding:6px 12px;border-top:.5px solid var(--dsw-alias-border-l1);font-size:11px;color:var(--dsw-alias-label-tertiary);text-align:center}
.mmp-group{display:flex;flex-direction:column;gap:4px}
.mmp-group+.mmp-group{margin-top:6px;padding-top:8px;border-top:.5px solid var(--dsw-alias-border-l1)}
.mmp-group-head{display:flex;align-items:center;gap:6px;padding:2px 8px 4px;min-width:0}
.mmp-group-title{flex:1 1 auto;font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-secondary)}
.mmp-group-count{flex:none;font-size:11px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);padding:0 5px;border-radius:999px;background:var(--dsw-alias-bg-layer-2)}
.mmp-empty-list{padding:24px 12px;text-align:center}
.mmp-list-item{position:relative;display:flex;flex-direction:column;gap:6px;width:100%;padding:11px 12px;border:.5px solid transparent;border-radius:var(--dsw-radius-md,11px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background-color 120ms,border-color 120ms,opacity 120ms}
.mmp-list-item.is-active{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l2)}
.mmp-list-item.is-active::before{content:'';position:absolute;left:0;top:10px;bottom:10px;width:2.5px;border-radius:0 2px 2px 0;background:var(--dsw-alias-state-business-primary)}
.mmp-list-item.is-dragging{opacity:.42}
.mmp-list-item.is-drop-before::after,.mmp-list-item.is-drop-after::after{content:'';position:absolute;left:8px;right:8px;height:2px;border-radius:2px;background:var(--dsw-alias-state-business-primary);pointer-events:none;z-index:2}
.mmp-list-item.is-drop-before::after{top:-4px}
.mmp-list-item.is-drop-after::after{bottom:-4px}
.mmp-list-item.is-file-drop{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-tertiary,var(--dsw-alias-interactive-bg-hover))}
.mmp-card-drop-hint{font-size:11.5px;font-weight:500;color:var(--dsw-alias-state-business-primary)}
.mmp-pin-ico{flex:none;margin-top:3px;color:var(--dsw-alias-state-business-primary)}
.mmp-list-head{display:flex;align-items:flex-start;gap:7px;min-width:0}
.mmp-status-dot{flex:none;width:6px;height:6px;margin-top:6px;border-radius:999px;background:var(--dsw-alias-state-business-primary)}
.mmp-status-dot.is-decision{background:var(--dsw-alias-state-warn-primary)}
.mmp-list-title{flex:1 1 auto;min-width:0;font-size:13.5px;font-weight:500;line-height:1.42;color:var(--dsw-alias-label-primary);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
.mmp-list-item.is-unread .mmp-list-title,.mmp-list-item.is-active .mmp-list-title{font-weight:600}
.mmp-list-sess{display:block;font-size:11.5px;line-height:1.35;color:var(--dsw-alias-label-tertiary)}
.mmp-list-excerpt{margin:0;font-size:12px;line-height:1.48;color:var(--dsw-alias-label-tertiary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
.mmp-list-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;padding-top:2px}
.mmp-list-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.mmp-status-chip{font-size:11px;font-weight:500;line-height:1.2;padding:2px 6px;border-radius:6px;white-space:nowrap}
.mmp-status-chip.is-done{color:var(--dsw-alias-label-tertiary);background:transparent;padding-inline:0}
.mmp-status-chip.is-unread{color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-interactive-bg-hover)}
.mmp-status-chip.is-decision{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));background:var(--dsw-alias-state-warn-tertiary)}
.mmp-status-chip.is-awaiting{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2);border:.5px solid var(--dsw-alias-border-l2)}
.mmp-ver-chip{font-size:11px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}
.mmp-rt-mini{display:inline-flex;align-items:center;gap:4px;font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.mmp-list-time{flex:none;font-size:11px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.mmp-dot-lbl{font-size:11px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.mmp-dot-lbl.is-warn{color:var(--dsw-alias-state-warn-primary)}
.mmp-dot-lbl.is-ink{color:var(--dsw-alias-state-error-primary)}

.mmp-detail{display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden;background:var(--dsw-alias-bg-base)}
.mmp-reader-shell{position:relative;display:flex;flex-direction:column;flex:1 1 auto;min-height:0;min-width:0}
.mmp-reader-shell.is-dragging-ui{user-select:none;-webkit-user-select:none}
.mmp-sticky-top{position:sticky;top:0;z-index:30;flex:none;background:var(--dsw-alias-bg-base);will-change:transform}
.mmp-doc-topbar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 18px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);flex-wrap:wrap}
.mmp-sess-strip{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 18px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);min-width:0}
.mmp-sess-tabs{display:flex;align-items:center;gap:4px;flex:1 1 auto;min-width:0;overflow-x:auto;scrollbar-width:none}
.mmp-sess-tabs::-webkit-scrollbar{display:none}
.mmp-sess-tab{position:relative;flex:none;display:inline-flex;align-items:center;gap:6px;max-width:260px;height:28px;padding:0 10px;border:.5px solid transparent;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;line-height:1;cursor:pointer;transition:background-color 120ms,border-color 120ms,color 120ms,opacity 120ms}
.mmp-sess-tab.is-active{background:var(--dsw-alias-bg-base);border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary);font-weight:500}
.mmp-sess-tab.is-dragging{opacity:.42}
.mmp-sess-tab.is-drop-left::before,.mmp-sess-tab.is-drop-right::after{content:'';position:absolute;top:4px;bottom:4px;width:2px;border-radius:2px;background:var(--dsw-alias-state-business-primary);pointer-events:none;z-index:2}
.mmp-sess-tab.is-drop-left::before{left:-3px}
.mmp-sess-tab.is-drop-right::after{right:-3px}
.mmp-sess-tab:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.mmp-sess-tab .mmp-status-dot,.mmp-sess-tab .mmp-pin-ico{margin-top:0}
.mmp-sess-tab-title{max-width:220px;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.mmp-sess-strip-end{flex:none;display:inline-flex;align-items:center;gap:4px}
.mmp-ver-pill{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary);padding:2px 6px}
.mmp-rt-pill{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.mmp-split-btn{display:inline-flex;align-items:center;gap:2px}
.mmp-mobile-back{display:none}
.mmp-conv-dispatch{border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.mmp-conv-dispatch-inner{width:100%;margin:0;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 32px;flex-wrap:wrap;box-sizing:border-box}
.mmp-picked-tag{flex:none}
.mmp-update-strip{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 18px;background:var(--dsw-alias-state-warn-tertiary);font-size:12.5px;color:var(--dsw-alias-label-primary)}
.mmp-err-strip{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 18px;background:var(--dsw-alias-state-error-tertiary,var(--dsw-alias-bg-layer-2));font-size:12.5px;color:var(--dsw-alias-state-error-primary)}

.mmp-tool-dock{position:relative;z-index:32;display:flex;justify-content:center;align-items:flex-start;height:0;overflow:visible;pointer-events:none}
.mmp-tool-pill{pointer-events:auto;margin-top:10px;display:inline-flex;align-items:center;gap:2px;padding:4px 7px;border:.5px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-2);box-shadow:0 4px 18px rgba(0,0,0,.08),0 1px 3px rgba(0,0,0,.05);flex-wrap:wrap;max-width:calc(100% - 20px)}
.mmp-tool-pill.is-dragging{box-shadow:0 12px 28px rgba(0,0,0,.16),0 2px 6px rgba(0,0,0,.08)}
.mmp-tool-grip{display:inline-flex;align-items:center;justify-content:center;width:20px;height:26px;padding:0;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:grab;touch-action:none;flex:none}
.mmp-tool-grip:active,.mmp-tool-pill.is-dragging .mmp-tool-grip{cursor:grabbing;color:var(--dsw-alias-label-primary)}
.mmp-tool-sep{width:.5px;height:18px;margin:0 5px;background:var(--dsw-alias-border-l2)}
.mmp-color-dot{width:17px;height:17px;padding:0;margin:0 2px;border:2px solid var(--dsw-alias-bg-layer-2);box-shadow:0 0 0 1px transparent;border-radius:999px;background:var(--ink);cursor:pointer;transition:transform 110ms,box-shadow 110ms}
.mmp-color-dot.is-active{box-shadow:0 0 0 1.5px var(--dsw-alias-label-primary);transform:scale(1.12)}

.mmp-toc-anchor{position:relative;z-index:29;height:0;overflow:visible;pointer-events:none}
.mmp-toc-anchor.is-pop{z-index:35}
.mmp-toc-card{pointer-events:auto;position:absolute;left:14px;display:flex;flex-direction:column;gap:4px;max-height:calc(100dvh - 180px);box-sizing:border-box}
.mmp-toc-card.is-docked{top:14px;padding:6px 4px;background:transparent}
.mmp-toc-card.is-docked.is-with-bar{top:58px}
.mmp-toc-card.is-docked.is-with-strip{max-height:calc(100dvh - 216px)}
.mmp-toc-card.is-popover{top:10px;width:min(264px,calc(100% - 28px));padding:10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:14px;background:var(--dsw-alias-bg-layer-2);box-shadow:0 12px 32px rgba(0,0,0,.14),0 2px 6px rgba(0,0,0,.06)}
.mmp-toc-head{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:0 4px 2px 8px}
.mmp-toc-lbl{font-size:11.5px;font-weight:600;letter-spacing:.02em;color:var(--dsw-alias-label-tertiary)}
.mmp-toc-list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:1px;overflow-y:auto;border-left:1px solid var(--dsw-alias-border-l1)}
.mmp-toc-item{min-width:0}
.mmp-toc-btn{position:relative;display:flex;align-items:center;width:100%;padding:5px 8px 5px 11px;border:0;border-radius:0 8px 8px 0;background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:12.5px;line-height:1.35;text-align:left;cursor:pointer;transition:color 120ms,background-color 120ms}
.mmp-toc-item.is-l3 .mmp-toc-btn{padding-left:20px;font-size:12px}
.mmp-toc-btn.is-active{color:var(--dsw-alias-label-primary);font-weight:500}
.mmp-toc-btn.is-active::before{content:'';position:absolute;left:-1px;top:5px;bottom:5px;width:2px;border-radius:2px;background:var(--dsw-alias-state-business-primary)}
.mmp-toc-mini{pointer-events:auto;position:absolute;left:14px;top:18px;display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:10px 8px;border:0;border-radius:10px;background:transparent;cursor:pointer;transition:background-color 120ms}
.mmp-toc-mini.is-with-bar{top:64px}
.mmp-toc-tick{display:block;height:2px;border-radius:2px;background:var(--dsw-alias-border-l2);transition:background-color 120ms,width 120ms}
.mmp-toc-tick.is-l2{width:16px}
.mmp-toc-tick.is-l3{width:10px}
.mmp-toc-tick.is-active{background:var(--dsw-alias-label-primary);width:20px}

.mmp-doc-scroll{position:relative;flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:18px 32px 64px}
.mmp-doc-scroll.has-float-bar{padding-top:58px}
.mmp-doc-scroll.is-conv{flex:0 0 auto;overflow:visible;padding-bottom:180px}
.mmp-paper{position:relative;width:100%;max-width:920px;margin:0 auto;padding:10px 16px 80px;min-height:100%;box-sizing:border-box}
.mmp-paper.is-drawing,.mmp-paper.is-resizing{user-select:none;-webkit-user-select:none}
.mmp-paper.is-drag-over{outline:1.5px dashed var(--dsw-alias-state-business-primary);outline-offset:-4px;border-radius:var(--dsw-radius-md,12px)}
.mmp-drop-banner{position:sticky;top:64px;z-index:26;display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 16px;margin-bottom:12px;border:1px dashed var(--dsw-alias-state-business-primary);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-state-business-primary);font-size:13px;font-weight:500;pointer-events:none}
.mmp-width-rail{position:absolute;top:0;bottom:0;width:14px;cursor:ew-resize;z-index:15;touch-action:none}
.mmp-width-rail.is-left{left:-10px}
.mmp-width-rail.is-right{right:-10px}
.mmp-width-rail::after{content:'';position:absolute;top:24px;bottom:24px;left:50%;width:2px;margin-left:-1px;border-radius:2px;background:transparent;transition:background-color 140ms}
.mmp-paper.is-resizing .mmp-width-rail::after{background:var(--dsw-alias-state-business-primary)}
.mmp-paper-head{display:flex;flex-direction:column;gap:12px;margin-bottom:20px;padding-bottom:14px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.mmp-doc-title{margin:0;font-size:24px;font-weight:650;line-height:1.3;letter-spacing:-0.015em;color:var(--dsw-alias-label-primary);cursor:text}
.mmp-title-edit{display:flex;align-items:center;width:100%}
.mmp-title-edit>*{width:100%;min-width:0}
.mmp-title-input{font-size:20px;font-weight:600}
.mmp-att-tabs{display:flex;overflow-x:auto}
.mmp-doc-body{display:flex;flex-direction:column;gap:14px}
.mmp-doc-flow{display:flex;flex-direction:column;gap:14px}
.mmp-md-seg{font-size:15px;line-height:1.75;color:var(--dsw-alias-label-primary)}
.mmp-md-seg img{display:block;max-width:100%;height:auto;margin:10px 0;border-radius:var(--dsw-radius-md,10px);border:.5px solid var(--dsw-alias-border-l1);cursor:zoom-in}
.mmp-paper.is-drawing .mmp-md-seg img{cursor:crosshair}

.mmp-assets{display:flex;flex-direction:column;gap:10px;margin-top:8px;padding-top:14px;border-top:.5px solid var(--dsw-alias-border-l1)}
.mmp-assets-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.mmp-assets-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(176px,1fr));gap:10px}
.mmp-asset-card{display:flex;flex-direction:column;min-width:0;overflow:hidden;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-1)}
.mmp-asset-thumb{position:relative;display:flex;align-items:center;justify-content:center;width:100%;aspect-ratio:16/10;padding:0;border:0;background:var(--dsw-alias-bg-layer-2);overflow:hidden;cursor:zoom-in}
.mmp-asset-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.mmp-asset-video{width:100%;aspect-ratio:16/10;background:#000;display:block;object-fit:contain}
.mmp-asset-doc{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;aspect-ratio:16/10;padding:12px;border:0;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;font-weight:500;cursor:pointer}
.mmp-asset-foot{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:6px 8px;min-width:0;border-top:.5px solid var(--dsw-alias-border-l1)}
.mmp-asset-name{flex:1 1 auto;font-size:12px;color:var(--dsw-alias-label-primary)}
.mmp-asset-acts{display:inline-flex;align-items:center;gap:2px;flex:none}
.mmp-asset-btn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:6px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;transition:background-color 110ms,color 110ms}
.mmp-asset-btn:focus-visible,.mmp-asset-thumb:focus-visible,.mmp-asset-doc:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-1px}
.mmp-lightbox-fallback{display:block;max-width:100%;max-height:70dvh;margin:0 auto;border-radius:8px}

.mmp-vis{margin:4px 0;padding:14px 16px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1)}
.mmp-vis-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px}
.mmp-vis-title{font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-secondary)}
.mmp-hbar-list{display:flex;flex-direction:column;gap:8px}
.mmp-hbar-row{display:grid;grid-template-columns:minmax(72px,140px) minmax(0,1fr) auto;align-items:center;gap:10px;font-size:13px;padding:2px 4px;border-radius:6px}
.mmp-hbar-row.is-hi{background:var(--dsw-alias-interactive-bg-hover)}
.mmp-hbar-lbl{color:var(--dsw-alias-label-primary)}
.mmp-hbar-track{height:12px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);overflow:hidden}
.mmp-hbar-fill{height:100%;border-radius:999px;transition:width 180ms ease}
.mmp-hbar-val{font-size:12px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.mmp-svg-scroll{overflow-x:auto;padding-bottom:4px}
.mmp-chart-svg{display:block;width:100%;max-height:300px;height:auto}
.mmp-mermaid-svg{display:block;flex:none;max-width:none}
.mmp-svg-val{font-size:11px;font-weight:600;fill:var(--dsw-alias-label-primary)}
.mmp-svg-lbl{font-size:11px;fill:var(--dsw-alias-label-tertiary)}
.mmp-svg-node{font-size:12.5px;font-weight:500;fill:var(--dsw-alias-label-primary)}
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
.mmp-overlay.is-erasing{cursor:not-allowed}
.mmp-overlay-svg{display:block;width:100%;height:100%;overflow:visible}
.mmp-shape-hit{pointer-events:all;cursor:grab}
.mmp-shape-hit:active,.mmp-shape-hit-stroke:active{cursor:grabbing}
.mmp-shape-hit-stroke{pointer-events:stroke;cursor:grab}
.mmp-shape-ul-hit{pointer-events:stroke;cursor:pointer}
.mmp-overlay.is-erasing .mmp-shape-hit,.mmp-overlay.is-erasing .mmp-shape-hit-stroke,.mmp-overlay.is-erasing .mmp-shape-ul-hit{cursor:pointer}
.mmp-shape-erase{filter:drop-shadow(0 0 4px var(--dsw-alias-state-error-primary))}
.mmp-handle{fill:var(--dsw-alias-bg-base);stroke:var(--dsw-alias-state-business-primary);stroke-width:1.5;pointer-events:all;cursor:grab}
.mmp-handle-nw,.mmp-handle-se{cursor:nwse-resize}
.mmp-handle-ne,.mmp-handle-sw{cursor:nesw-resize}
.mmp-pin-badge{position:absolute;pointer-events:auto;display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:18px;padding:0 5px;border:1.5px solid var(--dsw-alias-bg-base);border-radius:999px;background:var(--ink);color:#fff;font:600 10px/1 var(--ds-font-family-code,ui-monospace,monospace);cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.18);z-index:12;transition:transform 120ms}
.mmp-pin-badge.is-sent{opacity:.72}
.mmp-pin-badge.is-open{transform:scale(1.12)}
.mmp-pin-badge.is-flash,.mmp-shape-pulse{animation:mmp-pulse 1.8s ease-out}
@keyframes mmp-pulse{0%{filter:drop-shadow(0 0 8px var(--dsw-alias-state-error-primary))}100%{filter:none}}

.mmp-sel-pop{position:absolute;z-index:22;display:inline-flex;align-items:center;gap:2px;padding:3px 4px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-2);box-shadow:0 8px 24px rgba(0,0,0,.14),0 2px 6px rgba(0,0,0,.06);transform:translateX(-50%);animation:mmp-sel-in 120ms cubic-bezier(.2,.8,.2,1);white-space:nowrap}
.mmp-sel-pop::after{content:'';position:absolute;left:50%;bottom:-4.5px;width:8px;height:8px;background:var(--dsw-alias-bg-layer-2);border-right:.5px solid var(--dsw-alias-border-l2);border-bottom:.5px solid var(--dsw-alias-border-l2);transform:translateX(-50%) rotate(45deg);pointer-events:none}
.mmp-sel-pop.is-below{animation-name:mmp-sel-in-below}
.mmp-sel-pop.is-below::after{top:-4.5px;bottom:auto;border-right:0;border-bottom:0;border-left:.5px solid var(--dsw-alias-border-l2);border-top:.5px solid var(--dsw-alias-border-l2)}
@keyframes mmp-sel-in{from{opacity:0;transform:translateX(-50%) translateY(3px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
@keyframes mmp-sel-in-below{from{opacity:0;transform:translateX(-50%) translateY(-3px)}to{opacity:1;transform:translateX(-50%) translateY(0)}}
.mmp-sel-act{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 10px;border:0;border-radius:999px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;font-weight:500;line-height:1;cursor:pointer;transition:background-color 110ms,color 110ms}
.mmp-sel-act.is-icon{width:28px;padding:0;justify-content:center;color:var(--dsw-alias-label-secondary)}
.mmp-sel-act:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-1px}
.mmp-sel-dot{width:6px;height:6px;border-radius:999px;background:var(--dsw-alias-state-error-primary);flex:none}
.mmp-sel-sep{width:.5px;height:16px;margin:0 2px;background:var(--dsw-alias-border-l2);flex:none}
.mmp-stage{display:flex;align-items:flex-start;justify-content:center;width:100%;min-width:0}
.mmp-stage.has-margin{gap:18px}
.mmp-stage.has-margin .mmp-paper{flex:1 1 0;min-width:0;margin:0}
.mmp-margin-rail{position:relative;flex:none;box-sizing:border-box}
.mmp-margin-rail .mmp-margin-card{position:absolute;left:0;right:0;transition:top 140ms ease,border-color 120ms,background-color 120ms,box-shadow 120ms}
.mmp-margin-card{position:relative;display:flex;flex-direction:column;gap:5px;padding:8px 10px 8px 12px;border:.5px solid var(--dsw-alias-border-l1);border-radius:11px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);cursor:pointer;box-sizing:border-box}
.mmp-margin-card::before{content:'';position:absolute;left:0;top:8px;bottom:8px;width:2.5px;border-radius:0 2px 2px 0;background:var(--ink)}
.mmp-margin-card.is-active,.mmp-margin-card.is-editing{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);box-shadow:0 4px 16px rgba(0,0,0,.08),0 1px 3px rgba(0,0,0,.04)}
.mmp-margin-card.is-editing{cursor:default;z-index:20;gap:6px}
.mmp-margin-card.is-sent{opacity:.76}
.mmp-margin-card.is-flash{animation:mmp-pulse 1.8s ease-out}
.mmp-margin-head{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
.mmp-margin-id{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:17px;padding:0 5px;border-radius:999px;background:var(--ink);color:#fff;font:600 10px/1 var(--ds-font-family-code,ui-monospace,monospace)}
.mmp-margin-intent{font-size:11px;font-weight:500;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.mmp-margin-sent{font-size:10.5px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.mmp-margin-acts{display:inline-flex;align-items:center;gap:2px;opacity:0;transition:opacity 110ms}
.mmp-margin-card.is-active .mmp-margin-acts,.mmp-margin-card:focus-within .mmp-margin-acts{opacity:1}
.mmp-margin-quote{padding:2px 6px;border-left:2px solid var(--dsw-alias-border-l2);font-size:11px;line-height:1.35;color:var(--dsw-alias-label-tertiary)}
.mmp-margin-text{margin:0;font-size:12.5px;line-height:1.5;color:var(--dsw-alias-label-primary);white-space:pre-wrap;word-break:break-word}
.mmp-inline-notes{width:100%;margin-top:8px;padding:12px 16px 0;border-top:.5px solid var(--dsw-alias-border-l1);display:flex;flex-direction:column;gap:8px;box-sizing:border-box}
.mmp-inline-notes-head{display:flex;align-items:center;justify-content:space-between}
.mmp-inline-notes-list{display:flex;flex-direction:column;gap:8px}
.mmp-pop{position:absolute;z-index:25;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:12px;background:var(--dsw-alias-bg-layer-2);box-shadow:0 10px 28px rgba(0,0,0,.12),0 2px 6px rgba(0,0,0,.06);display:flex;flex-direction:column;gap:6px;pointer-events:auto}
.mmp-pop.is-margin{box-shadow:0 4px 16px rgba(0,0,0,.08),0 1px 3px rgba(0,0,0,.05)}
.mmp-pop-head{display:flex;align-items:center;justify-content:space-between;gap:4px}
.mmp-pop-intents{display:flex;align-items:center;gap:2px;flex-wrap:wrap}
.mmp-pop-quote-line{padding:3px 7px;border-left:2px solid var(--dsw-alias-border-l2);font-size:11.5px;line-height:1.35;color:var(--dsw-alias-label-tertiary)}
.mmp-pop-row{display:flex;align-items:center;gap:6px}
.mmp-pop-row>*:first-child{flex:1 1 auto;min-width:0}
.mmp-pop-row>*:last-child{flex:none;white-space:nowrap}

.mmp-reply-dock{position:sticky;bottom:0;z-index:30;flex:none;border-top:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}
.mmp-reply-bar{width:100%;margin:0;display:flex;align-items:center;gap:8px;padding:10px 32px;flex-wrap:wrap;box-sizing:border-box}
.mmp-reply-input-wrap{flex:1 1 220px;min-width:0;display:flex}
.mmp-reply-input-wrap>*{width:100%;min-width:0}
.mmp-tray-sheet{width:100%;margin:0;max-height:220px;overflow-y:auto;padding:10px 32px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;gap:8px;box-sizing:border-box}
.mmp-tray-sheet.is-top{border-top:.5px solid var(--dsw-alias-border-l1);box-shadow:0 8px 24px rgba(0,0,0,.08)}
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
.mmp-create-wrap{align-items:center;justify-content:center;padding:36px 20px;box-sizing:border-box}
.mmp-create-card{width:min(520px,100%);display:flex;flex-direction:column;gap:16px;padding:22px 24px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-bg-layer-1);box-sizing:border-box}
.mmp-create-head{display:flex;align-items:flex-start;gap:12px}
.mmp-create-badge{flex:none;width:40px;height:40px;border-radius:12px;border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);display:inline-flex;align-items:center;justify-content:center}
.mmp-create-title{margin:0;font-size:15.5px;font-weight:600;line-height:1.35;color:var(--dsw-alias-label-primary)}
.mmp-create-desc{margin:0;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.mmp-create-input-row{display:flex;width:100%}
.mmp-create-input-row>*{width:100%;min-width:0}
.mmp-create-actions{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.mmp-create-progress{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-2)}
.mmp-create-status{font-size:13px;color:var(--dsw-alias-label-primary)}
.mmp-create-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:12px;border-top:.5px solid var(--dsw-alias-border-l1);flex-wrap:wrap}

[role="dialog"].mmp-modal{box-sizing:border-box;width:min(500px,100%);max-height:calc(100dvh - 48px)}
[role="dialog"].mmp-modal.mmp-modal-sm{width:min(420px,100%)}
.mmp-modal-body{min-height:0;overflow-y:auto}
.mmp-foot-left{margin-right:auto}
.mmp-adv-box{border-top:.5px solid var(--dsw-alias-border-l1);padding-top:10px}
.mmp-adv-body{padding-top:10px}
.mmp-del-files{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-1)}
.mmp-del-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.mmp-del-list{display:flex;flex-direction:column;gap:6px;max-height:180px;overflow-y:auto}
.mmp-del-row{display:flex;flex-direction:column;gap:2px;min-width:0}
.mmp-del-path{padding-left:24px;font:11.5px/1.35 var(--ds-font-family-code,ui-monospace,monospace);color:var(--dsw-alias-label-tertiary)}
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
  .mmp-list-item:hover,.mmp-tray-jump:hover,.mmp-tool-grip:hover,.mmp-toc-btn:hover,.mmp-toc-mini:hover,.mmp-search-clr:hover,.mmp-sess-filter-clr:hover,.mmp-sess-tab:not(.is-active):hover,.mmp-sel-act:hover,.mmp-asset-btn:hover,.mmp-asset-doc:hover{background:var(--dsw-alias-interactive-bg-hover)}
  .mmp-margin-card:not(.is-editing):hover{border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2)}
  .mmp-margin-card:hover .mmp-margin-acts{opacity:1}
  .mmp-toc-btn:hover,.mmp-search-clr:hover,.mmp-sess-filter-clr:hover,.mmp-sess-tab:not(.is-active):hover,.mmp-sel-act:hover,.mmp-asset-btn:hover,.mmp-asset-doc:hover{color:var(--dsw-alias-label-primary)}
  .mmp-pin-badge:hover{transform:scale(1.12)}
  .mmp-width-rail:hover::after,.mmp-side-resizer:hover::after{background:var(--dsw-alias-border-l2)}
}
@media (max-width:860px){
  .mmp-inbox,.mmp-inbox.is-collapsed{grid-template-columns:minmax(0,1fr)}
  .mmp-inbox.is-collapsed .mmp-sidebar{display:flex}
  .mmp-inbox:not(.is-detail) .mmp-detail{display:none}
  .mmp-inbox.is-detail .mmp-sidebar{display:none}
  .mmp-mobile-back{display:inline-flex}
  .mmp-hide-sm,.mmp-side-resizer{display:none}
  .mmp-width-rail{display:none}
  .mmp-sess-strip{padding:6px 10px}
  .mmp-sess-tab{max-width:190px;padding:0 8px}
  .mmp-sess-tab-title{max-width:140px}
  .mmp-doc-scroll{padding:14px 10px 40px}
  .mmp-doc-scroll.has-float-bar{padding-top:58px}
  .mmp-paper{padding:8px 10px 56px}
  .mmp-assets-grid{grid-template-columns:repeat(auto-fill,minmax(140px,1fr))}
  .mmp-reply-bar,.mmp-conv-dispatch-inner{padding:8px 12px}
}
@media (pointer:coarse){
  .mmp-width-rail,.mmp-side-resizer{display:none}
  .mmp-margin-acts{opacity:1}
}
@media (max-width:768px),(pointer:coarse){
  .mmp-textarea,.mmp-search-in,.mmp-create-input,.mmp-gen-focus,.mmp-title-input,.mmp-rename-input,.mmp-margin-input{font-size:16px}
}
` },
    },
  }),
})
