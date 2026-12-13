window.__ModuleLoader__.load({
  id: 'dsh-memorial',
  chunk: 'client.page.js',
  factory(require) {
    const React = require('react')
    const {
      Button, Checkbox, CodeBlock, DiffBlock, DisclosureRow, ImageLightbox, Input, MarkdownText,
      Menu, Modal, SegmentedTabs, StateDot, Switch, Tag, Toast, Tooltip,
      isBehindModal, writeClipboard,
      IconCheckCircleOutlineRegular, IconCheckOutlineRegular, IconChevronDownOutlineRegular,
      IconChevronLeftOutlineRegular, IconCloseOutlineRegular, IconCodeOutlineRegular,
      IconEditOutlineRegular, IconEllipsisOutlineRegular,
      IconEyeOffOutlineRegular, IconEyeOutlineRegular, IconFilesDiffOutlineRegular,
      IconNewChatOutlineRegular, IconPaperPlaneOutlineRegular, IconPaperclipOutlineRegular,
      IconPinOutlineRegular,
      IconQuestionOutlineRegular, IconRefreshOutlineRegular, IconRightUpOutlineRegular,
      IconSearchOutlineRegular, IconSparkleRegular, IconTrashOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'memorial-page'

    const EN = {
      inboxTitle: 'Memorials',
      openAsBoard: 'Open as free canvas',
      backToDoc: 'Back to document',
      newBoardItem: 'New blank canvas',
      newCompareBoardItem: 'New comparison review canvas',
      newFlowBoardItem: 'New flow canvas',
      boardTemplateBtn: 'From template',
      tplOriginal: 'Original',
      tplRevised: 'Revised',
      tplReview: 'Differences & conclusion',
      tplStep: 'Step {n}',
      boardCreatedToast: 'Blank canvas created',
      templateBoardCreatedToast: 'Canvas created from template',
      boardLoading: 'Loading canvas…',
      boardTag: 'Canvas',
      refresh: 'Refresh',
      searchPh: 'Search memorials…',
      filterLabel: 'Filter memorials',
      fAll: 'All',
      fPending: 'Pending',
      fDecision: 'Decision',
      fDone: 'Done',
      emptyInboxTitle: 'No Memorials Yet',
      emptyInboxDesc: 'Write a document here, or generate a brief in a conversation.',
      loadingMemorials: 'Loading memorials…',
      failedMemorials: 'Could not load memorials: {msg}',
      retryLoad: 'Retry',
      locating: 'Finding memorial…',
      missing: 'This memorial or revision is unavailable.',
      sourceBack: 'Back to source',
      sourceTask: 'Back to task',
      sourceChat: 'Back to conversation',
      navUnavailable: 'Could not open the destination. You are still here.',
      boundChat: 'Open linked conversation',
      reviewFirst: 'Open to review',
      compareLatest: 'Compare v{v}',
      staleChoice: 'These draft choices are for an older revision. Review the latest before deciding.',
      staleReply: 'Draft for v{v}. Review the latest version, then copy and rewrite the draft.',
      staleRecipient: 'The linked conversation changed. Copy and rewrite this draft before sending.',
      boardNotReady: 'Wait for the board to finish loading and saving, then review it before approving.',
      reviewConflict: 'The memorial changed. Review the latest version and try again.',
      directLink: 'Direct link',
      sessionTask: 'Current conversation task',
      unavailableSession: 'Unavailable · {id}',
      sendTarget: 'To: {title}',
      queuedToast: 'Queued for {title}',
      promptCopied: 'Question copied, not sent. Paste it into the conversation.',
      promptFailed: 'Copy failed. Nothing was sent.',
      stageTodo: 'Todo', stageProgress: 'In Progress', stageNeedsMe: 'Needs Me', stageReview: 'Review', stageDone: 'Done', stageCancelled: 'Cancelled',
      memorialActions: 'Actions for {title}',
      sessionActions: 'Actions for group {title}',
      bulkReviewGroup: 'Mark all standalone memorials reviewed',
      emptyFilter: 'No memorials match this filter.',
      resetFilter: 'Show all',
      emptySessionTitle: 'No Memorial for This Session Yet',
      emptySessionDesc: 'Write a document, summarize this conversation, collect its files, or start with a canvas.',
      createFocusLabel: 'Focus topic (optional)',
      createFocusPh: 'Optional focus or topic (e.g. latency analysis, design trade-offs)…',
      createQuietHint: 'Generation runs in the background without adding messages to this conversation.',
      creatingSilentStatus: 'Generating silently in the background…',
      generateBtn: 'Generate Memorial',
      updateBtn: 'Update',
      updateConfirmTitle: 'Update Memorial?',
      updateConfirmDesc: 'Runs a background model call to generate a new revision for “{title}” and resets its review and pin state.',
      updateConfirmBtn: 'Update Memorial',
      newMemorialBtn: 'New Memorial',
      writeDocument: 'Write a document',
      editDocument: 'Edit text',
      editingDocument: 'Edit {title} · v{v}',
      editorLoading: 'Loading editor…',
      savedDocToast: 'Document saved',
      shareExport: 'Share & Export',
      shareExportShort: 'Export',
      exportIncludeAnn: 'Include annotations',
      exportIncludeDec: 'Include decisions',
      exportSectionsTitle: 'Content to include',
      exportPresetAll: 'All content',
      exportPresetBody: 'Body only',
      exportPresetBoardCore: 'Cards & overview',
      exportFormatTitle: 'Export format',
      exportSelectedCount: '{n} of {total} selected',
      exportEmptyOmitted: 'No content on this memorial (omitted): {items}',
      exportNoneSelected: 'Select at least one section to export.',
      exportFooterHint: 'Applies to every export format above',
      exportSecMeta: 'Title & status',
      exportSecMetaDesc: 'Document title, version, status, and timestamp',
      exportSecBody: 'Main body',
      exportSecBodyDesc: 'Brief narrative, tables, and diagrams',
      exportSecComparisons: 'Option comparisons',
      exportSecEvidence: 'Verification evidence',
      exportSecDecisions: 'Decisions & choices',
      exportSecAnnotations: 'Annotations',
      exportSecAttachments: 'Attachments & references',
      exportSecRevisionNotes: 'Revision notes',
      exportSecBoardMap: 'Canvas visual overview',
      exportSecBoardMapDesc: 'Visual board diagram in HTML, PDF, and PNG',
      exportSecBoardCards: 'Cards, media & text',
      exportSecBoardStickies: 'Sticky notes',
      exportSecBoardShapes: 'Shapes & sketches',
      exportSecBoardConnections: 'Connections',
      exportChaptersToggle: 'Filter chapters',
      exportChaptersSelectAll: 'Select all',
      exportChaptersClear: 'Clear',
      exportIntroChapter: 'Overview',
      exportItemCount: '{n} items',
      exportItemCountOne: '1 item',
      exportChapterCount: '{n}/{total} chapters',
      exportCopyMd: 'Copy Markdown',
      exportCopyMdDesc: 'Copy selected content as Markdown text',
      exportDownloadMd: 'Export Markdown (.md)',
      exportDownloadMdDesc: 'Download clean Markdown file',
      exportDownloadHtml: 'Export Standalone HTML',
      exportDownloadHtmlDesc: 'Single offline file with theme switch',
      exportPdf: 'Export PDF / Print',
      exportPdfDesc: 'Print-formatted pages via browser print',
      exportPng: 'Export Long PNG',
      exportPngDesc: 'High-DPI image of selected content',
      exportingStatus: 'Exporting…',
      exportedMdToast: 'Exported Markdown (.md)',
      exportedHtmlToast: 'Exported standalone HTML',
      exportedPngToast: 'Exported PNG image',
      exportFailedToast: 'Export failed: {msg}',
      markdownBody: 'Markdown text',
      editorWrite: 'Edit',
      editorPreview: 'Preview',
      previewEmpty: 'Nothing to preview yet.',
      documentPlaceholder: '# Title\n\nStart writing here…',
      saveVersion: 'Save new version',
      discardChanges: 'Discard changes?',
      discardDraft: 'Discard',
      keepEditing: 'Keep editing',
      documentConflict: 'A newer version exists. Copy your draft, then open the latest version to merge your changes.',
      copyDraft: 'Copy draft',
      documentTooLarge: 'This document exceeds the 64 KiB limit.',
      generating: 'Generating…',
      cancelGen: 'Cancel',
      updateCustomItem: 'Update with custom model/prompt…',
      sessionSwitcherLabel: 'Memorials in this session',
      siblingCountBtn: '{n} in session',
      fromSessionCount: '{title} · {n} briefs',
      collectBtn: 'Collect Artifacts',
      collecting: 'Collecting…',
      openInbox: 'All Memorials',
      backToList: 'Back',
      openChat: 'Chat',
      moreActions: 'More actions',
      readerCreate: 'Create',
      copyMd: 'Copy Markdown',
      copied: 'Markdown copied',
      copyFailed: 'Could not copy',
      addFileBtn: 'Attach File…',
      readerFiles: 'Attachments',
      uploadAssetBtn: 'Upload Image / Asset…',
      uploadBtnShort: 'Upload',
      uploadingToast: 'Uploading…',
      fileTooLarge: '“{name}” exceeds the 10 MiB upload limit.',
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
      linkedTaskTip: 'Open {id} in Task Board: {title}',
      linkedTasksMore: '{n} linked tasks',
      linkedTasksTitle: 'Linked tasks',
      rtRunning: 'Running',
      rtAttention: 'Needs attention',
      rtIdle: 'Idle',
      rtUnlinked: 'Standalone',
      versionSwitchLabel: 'v{v}',
      compareBtn: 'Compare',
      compareVersionsItem: 'Compare versions…',
      viewChangesBtn: 'View changes',
      diffLoading: 'Loading version comparison…',
      authorAgent: 'AI',
      authorUser: 'You',
      authorCollected: 'Collected',
      newVersionBanner: 'New revision v{latest} arrived while viewing v{viewed}.',
      revisionNotes: 'Addressed annotations:',
      switchToLatest: 'View v{latest}',
      revisionNoNotes: 'No annotations linked to this revision.',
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
      toolAnnotate: 'Annotate',
      annotationTools: 'Annotation tools',
      widthMenuLabel: 'Reading width',
      readerView: 'Reading options',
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
      selAsk: 'Add question',
      selCopy: 'Copy quote',
      selCopied: 'Quote copied',
      selToolbarLabel: 'Selection actions',
      notePh: 'Add a quick note (optional for drawings)…',
      marginNotesLabel: 'Margin annotations',
      clickToEditNote: 'Click to edit note',
      intentFix: 'Fix',
      intentSpec: 'Spec',
      intentEvidence: 'Proof',
      intentQuestion: 'Question',
      annStateDraft: 'Draft',
      annStateSent: 'Sent',
      annRequeue: 'Return to drafts',
      requeued: 'Returned to drafts',
      annDelete: 'Delete',
      annJump: 'Locate',
      trayToggle: 'Notes ({n})',
      trayClear: 'Clear drafts',
      clearDraftsConfirm: 'Delete all {n} draft annotations? Sent annotations will be kept.',
      traySentTitle: 'Sent ({n})',
      trayEmpty: 'Draw directly on the document or select text to add annotations.',
      trayEnableLabel: 'Include {id}',
      replyPh: 'Add a note or send directly with annotations…',
      sendRevise: 'Send Revision',
      sendAsk: 'Ask Only',
      askOnlyHint: 'Send a question without requesting changes',
      sendSideChat: 'Side Chat',
      sending: 'Sending…',
      queueHint: 'Session is active; message will queue cleanly.',
      needFeedback: 'Draw an annotation, select an option, or type a message first.',
      sentToast: 'Sent to {title}',
      viewInChat: 'View in chat',
      markReviewed: 'Mark Reviewed',
      reopenReview: 'Reopen',
      approvedToast: 'Marked as reviewed',
      approvedNextToast: 'Marked as reviewed · next',
      approvedAllDoneToast: 'All caught up in this view',
      reopenedToast: 'Reopened for review',
      pickedCountTag: '{n} selected',
      convComposerHint: 'Chat also attaches unsent notes not already queued or withdrawn',
      collectedToast: 'Collected session artifacts',
      generatedToast: 'Updated to v{v} ({model})',
      generatedAgentToast: 'Requested update via session model ({model})',
      createdToast: 'Created Memorial ({model})',
      createdAgentToast: 'Requested new Memorial via session model ({model})',
      chartSource: 'Source',
      chartPreview: 'Chart',
      chartParseErr: 'Could not render chart data',
      mermaidAlignLabel: 'Mermaid alignment',
      mermaidAlignLeft: 'Align left',
      mermaidAlignCenter: 'Align center',
      mermaidAlignRight: 'Align right',
      mermaidFit: 'Fit width',
      mermaidActual: '1:1',
      decisionTitle: 'Decision',
      decisionOptionsTitle: 'Options',
      decisionDefaultPrompt: 'Choose the preferred option',
      decisionMultiHint: 'Multi-select',
      decisionLocalHint: 'Select preference, then send back when ready',
      decisionFreezeHint: 'Pick options above, then Approve & Freeze to lock this version.',
      decisionFrozenHint: 'Locked at v{v}. Unfreeze to change options.',
      decisionRecommended: 'Recommended',
      approveFreeze: 'Approve & Freeze',
      approveFreezeShort: 'Freeze',
      unfreeze: 'Unfreeze',
      freezing: 'Freezing…',
      unfreezing: 'Unfreezing…',
      frozenBadge: 'Frozen v{v}',
      frozenBanner: 'v{v} is approved and frozen. Agents cannot modify this document; ask questions below or unfreeze to continue revising.',
      frozenBannerBoard: 'v{v} is approved and frozen. Agents cannot modify this board; unfreeze to continue editing.',
      frozenToast: 'Approved and frozen v{v}',
      unfrozenToast: 'Memorial unfrozen',
      replyPhFrozen: 'Ask a read-only question about this frozen memorial…',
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
      removeAttConfirmTitle: 'Remove attachment?',
      removeAttConfirmDesc: 'Remove “{name}” from this Memorial? The original file on disk will not be deleted.',
      genModalTitle: 'Generate with Custom Model or Prompt',
      genModalCreateTitle: 'New Memorial',
      genModalUpdateTitle: 'Update Memorial (Custom Model or Prompt)',
      genAdvancedOptions: 'Advanced: model & prompt',
      genModelLabel: 'Model',
      modelLoadFailed: 'Could not load model choices: {msg}',
      genEffortLabel: 'Reasoning Effort',
      genPromptLabel: 'Prompt Override (optional for this run)',
      genPromptPh: 'Leave blank to use saved settings or built-in default…',
      genCreatePromptPh: 'Describe the topic or focus for this new Memorial (optional)…',
      genConfirm: 'Start Generating',
      modelFollowSession: 'Follow session model',
      modelFollowSessionNamed: 'Follow session ({model})',
      effortDefault: 'Model default',
      modelMissing: '(unavailable)',
      settingsTitle: 'Memorials',
      settingsDesc: 'Configure review behavior and Memorial Generator defaults. Custom prompts also apply when generating from chat.',
      settingsAutoAdvanceLabel: 'Auto-advance after Mark Reviewed',
      settingsAutoAdvanceHint: 'Off by default so marking a memorial reviewed keeps it open. Turn on to open the next unread memorial automatically in Inbox and Conversation view.',
      settingsModelLabel: 'Default Generator Model',
      settingsModelHint: 'Uses the session model when available, or another available model. Choose a model here to always use it. Generation does not post to chat.',
      settingsEffortLabel: 'Reasoning Effort',
      settingsPromptLabel: 'Custom Memorial Prompt',
      settingsPromptPh: 'Leave empty to use the built-in Markdown + charts prompt…',
      settingsPromptNote: 'Applies to both background generation and chat-triggered generation.',
      settingsLoadDefault: 'Load Default',
      settingsClearPrompt: 'Reset to Built-In',
      settingsDiffShow: 'Diff',
      settingsDiffHide: 'Hide diff',
      settingsLoadDefaultTitle: 'Replace custom prompt with built-in default?',
      settingsLoadDefaultDesc: 'Review the differences below before replacing your draft prompt.',
      settingsLoadDefaultConfirm: 'Load default',
      viewChangesPair: 'View changes (v{from} → v{to})',
      restoredVersionToast: 'Restored v{from} as v{to}',
      diffCodeLabel: 'Diff',
      diffWrapLabel: 'Wrap lines',
      diffUnwrapLabel: 'No wrap',
      diffCopy: 'Copy diff',
      diffCopied: 'Copied',
      diffCollapseAria: 'Collapse diff',
      diffExpandAria: 'Expand {n} hidden lines',
      diffCollapse: 'Show less',
      diffExpand: 'Show {n} more lines',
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
      inboxShortcutsHint: '/ search · J/K navigate · Enter open · M mark reviewed',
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
      bulkReviewSessionDesc: 'Mark {n} unread or pending-decision memorial(s) in this session as reviewed?',
      bulkReviewGroupDesc: 'Mark {n} unread or pending-decision standalone memorial(s) as reviewed?',
      bulkReviewedToast: 'Marked {n} memorial(s) reviewed',
      menuBack: 'Back',
      dropToStatusHint: 'Drop onto status tab',
      dropFilesToCard: 'Drop to attach',
      movedStatusToast: 'Moved to {status}',
      reorderedToast: 'Order updated',
      sessionFilterClear: 'Show all sessions',
      dropStatusPending: 'Unread',
      dropStatusDecision: 'Decision',
      dropStatusDone: 'Reviewed',
      quadTopLeft: 'top-left',
      quadTopCenter: 'top-center',
      quadTopRight: 'top-right',
      quadMiddleLeft: 'middle-left',
      quadCenter: 'center',
      quadMiddleRight: 'middle-right',
      quadBottomLeft: 'bottom-left',
      quadBottomCenter: 'bottom-center',
      quadBottomRight: 'bottom-right',
      imageRegionLabel: 'Image · {quad} ({x1}-{x2}%, {y1}-{y2}%)',
      dragNoteHint: 'Drag to move note (double-click to reset)',
      resetNotePos: 'Reset position',
    }

    const ZH = {
      inboxTitle: '奏折箱',
      openAsBoard: '在自由画布中展开',
      backToDoc: '回到文档',
      newBoardItem: '新建空白画布',
      newCompareBoardItem: '新建对比评审画布',
      newFlowBoardItem: '新建流程画布',
      boardTemplateBtn: '从模板新建',
      tplOriginal: '原版',
      tplRevised: '新版',
      tplReview: '差异与结论',
      tplStep: '步骤 {n}',
      boardCreatedToast: '已新建空白画布',
      templateBoardCreatedToast: '已按模板新建画布',
      boardLoading: '正在加载画布…',
      boardTag: '画布',
      refresh: '刷新',
      searchPh: '搜索奏折…',
      filterLabel: '筛选奏折状态',
      fAll: '全部',
      fPending: '待阅',
      fDecision: '待决策',
      fDone: '已阅',
      emptyInboxTitle: '暂无奏折',
      emptyInboxDesc: '可以直接手写文档，或在会话中生成奏折。',
      loadingMemorials: '正在加载奏折…',
      failedMemorials: '加载奏折失败：{msg}',
      retryLoad: '重试',
      locating: '正在定位奏折…',
      missing: '这份奏折或指定版本已失效。',
      sourceBack: '返回来源',
      sourceTask: '返回任务',
      sourceChat: '返回对话',
      navUnavailable: '无法打开目标，已留在当前页面。',
      boundChat: '打开绑定对话',
      reviewFirst: '打开审阅',
      compareLatest: '对比 v{v}',
      staleChoice: '旧版选择草稿已过期，请核对新版后重新选择。',
      staleReply: '草稿写于 v{v}，请核对新版后复制并重新撰写。',
      staleRecipient: '绑定对话已变更。请复制草稿，确认新收件方后重新撰写。',
      boardNotReady: '请等待画布加载并保存完成，核对后再拍板。',
      reviewConflict: '奏折已变更，请重新审阅后再试。',
      directLink: '直接关联',
      sessionTask: '当前会话任务',
      unavailableSession: '不可用 · {id}',
      sendTarget: '发往：{title}',
      queuedToast: '已排队，等待发送至 {title}',
      promptCopied: '问题已复制，尚未发送。请在对话中粘贴。',
      promptFailed: '复制失败，未发送。',
      stageTodo: '待办', stageProgress: '进行中', stageNeedsMe: '待我处理', stageReview: '待评审', stageDone: '已完成', stageCancelled: '已取消',
      memorialActions: '「{title}」的操作',
      sessionActions: '「{title}」分组操作',
      bulkReviewGroup: '全部独立奏折标为已阅',
      emptyFilter: '当前筛选下无奏折。',
      resetFilter: '查看全部',
      emptySessionTitle: '本会话暂无奏折',
      emptySessionDesc: '可以手写文档、总结对话、收纳文件，或从空白画布开始。',
      createFocusLabel: '聚焦主题（可选）',
      createFocusPh: '可选：指定想聚焦的主题（如「性能排查」「方案取舍」），留空则整场总结…',
      createQuietHint: '生成奏折在后台进行，不会向对话发送消息。',
      creatingSilentStatus: '正在后台静默生成奏折，不影响原对话…',
      generateBtn: '生成奏折',
      updateBtn: '更新奏折',
      updateConfirmTitle: '更新这份奏折？',
      updateConfirmDesc: '将在后台调用模型为「{title}」生成新版本，并重置其阅览状态与置顶状态。',
      updateConfirmBtn: '开始更新',
      newMemorialBtn: '新建奏折',
      writeDocument: '手写新文档',
      editDocument: '编辑正文',
      editingDocument: '编辑《{title}》· v{v}',
      editorLoading: '正在加载编辑器…',
      savedDocToast: '文档已保存',
      shareExport: '分享与导出',
      shareExportShort: '导出',
      exportIncludeAnn: '包含批注（朱批）',
      exportIncludeDec: '包含待拍板决策',
      exportSectionsTitle: '选择要保留的内容',
      exportPresetAll: '全部内容',
      exportPresetBody: '仅保留正文',
      exportPresetBoardCore: '仅保留画布内容',
      exportFormatTitle: '选择导出方式',
      exportSelectedCount: '已选 {n}/{total} 项',
      exportEmptyOmitted: '当前无内容（已省略）：{items}',
      exportNoneSelected: '请至少选择一项要导出的内容。',
      exportFooterHint: '所选内容范围对全部导出方式生效',
      exportSecMeta: '标题与状态信息',
      exportSecMetaDesc: '文档标题、版本、阅批状态与更新时间',
      exportSecBody: '正文内容',
      exportSecBodyDesc: '奏折主体论述、表格、图表与核心结论',
      exportSecComparisons: '方案对比',
      exportSecEvidence: '验证证据',
      exportSecDecisions: '待拍板决策',
      exportSecAnnotations: '朱批批注',
      exportSecAttachments: '附件与关联材料',
      exportSecRevisionNotes: '本版修订回应',
      exportSecBoardMap: '画布总览图',
      exportSecBoardMapDesc: '在 HTML、PDF 与长图中附带画布全景图',
      exportSecBoardCards: '内容卡片与文本',
      exportSecBoardStickies: '便签标注',
      exportSecBoardShapes: '图形与手绘标注',
      exportSecBoardConnections: '连线关系',
      exportChaptersToggle: '按章节筛选',
      exportChaptersSelectAll: '全选',
      exportChaptersClear: '清空',
      exportIntroChapter: '导语与摘要',
      exportItemCount: '{n} 项',
      exportItemCountOne: '1 项',
      exportChapterCount: '{n}/{total} 章节',
      exportCopyMd: '复制 Markdown',
      exportCopyMdDesc: '复制所选内容的 Markdown 文本',
      exportDownloadMd: '导出 Markdown (.md)',
      exportDownloadMdDesc: '下载独立的 Markdown 文件',
      exportDownloadHtml: '导出独立 HTML',
      exportDownloadHtmlDesc: '离线单文件，自带明暗切换',
      exportPdf: '导出 PDF / 打印',
      exportPdfDesc: '按所选内容调用打印排版生成 PDF',
      exportPng: '导出长图 PNG',
      exportPngDesc: '按所选内容生成高清长图（适配当前主题）',
      exportingStatus: '导出中…',
      exportedMdToast: '已导出 Markdown (.md)',
      exportedHtmlToast: '已导出独立 HTML',
      exportedPngToast: '已导出高清 PNG',
      exportFailedToast: '导出失败：{msg}',
      markdownBody: 'Markdown 正文',
      editorWrite: '编辑',
      editorPreview: '预览',
      previewEmpty: '暂无正文可预览。',
      documentPlaceholder: '# 标题\n\n从这里开始写…',
      saveVersion: '保存新版本',
      discardChanges: '放弃未保存的修改？',
      discardDraft: '放弃修改',
      keepEditing: '继续编辑',
      documentConflict: '已有更新版本。请复制草稿，打开最新版本后合并修改。',
      copyDraft: '复制草稿',
      documentTooLarge: '文档超过 64 KiB 上限。',
      generating: '生成中…',
      cancelGen: '取消',
      updateCustomItem: '指定模型或提示词更新当前奏折…',
      sessionSwitcherLabel: '本会话奏折列表',
      siblingCountBtn: '同会话 {n} 份',
      fromSessionCount: '{title} · {n} 份',
      collectBtn: '收纳已有产物',
      collecting: '收纳中…',
      openInbox: '全部奏折',
      backToList: '返回',
      openChat: '对话',
      moreActions: '更多操作',
      readerCreate: '新建',
      copyMd: '复制 Markdown',
      copied: '已复制 Markdown',
      copyFailed: '复制失败',
      addFileBtn: '关联文件…',
      readerFiles: '附件',
      uploadAssetBtn: '上传图片 / 资产…',
      uploadBtnShort: '上传',
      uploadingToast: '正在上传…',
      fileTooLarge: '“{name}”超过 10 MiB 上传限制。',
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
      statusNeedsDecision: '待决策',
      statusUnread: '未阅',
      statusAwaiting: '待修订',
      statusDone: '已阅',
      rtRunning: '运行中',
      rtAttention: '待处理',
      rtIdle: '空闲',
      rtUnlinked: '独立',
      versionSwitchLabel: 'v{v}',
      compareBtn: '对比',
      compareVersionsItem: '对比版本…',
      viewChangesBtn: '查看改动',
      diffLoading: '正在加载版本对比…',
      authorAgent: 'AI',
      authorUser: '你',
      authorCollected: '整理',
      newVersionBanner: '新版本 v{latest} 已呈递（当前正看 v{viewed}）。',
      revisionNotes: '本版已处理的朱批：',
      switchToLatest: '查看 v{latest}',
      revisionNoNotes: '本版没有关联的朱批。',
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
      toolHideLayer: '隐藏朱批',
      toolShowLayer: '显示朱批',
      toolDrag: '拖动移动位置（双击复位）',
      toolCollapse: '折叠工具栏',
      toolAnnotate: '朱批',
      annotationTools: '朱批工具栏',
      widthMenuLabel: '阅读宽度',
      readerView: '阅读选项',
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
      selAsk: '标记问题',
      selCopy: '复制摘录',
      selCopied: '已复制摘录',
      selToolbarLabel: '划词操作',
      notePh: '写下朱批（仅画图可留空）…',
      marginNotesLabel: '页边朱批',
      clickToEditNote: '编辑朱批',
      intentFix: '修',
      intentSpec: '改需求',
      intentEvidence: '补证',
      intentQuestion: '问题',
      annStateDraft: '待发',
      annStateSent: '已发',
      annRequeue: '移回待发',
      requeued: '已移回待发朱批',
      annDelete: '删除',
      annJump: '定位',
      trayToggle: '朱批 ({n})',
      trayClear: '清空待发',
      clearDraftsConfirm: '删除全部 {n} 条待发朱批？已发送的朱批会保留。',
      traySentTitle: '已发 ({n})',
      trayEmpty: '在文档或图表上画圈、框选、拉箭头，或选中文字添加朱批。',
      trayEnableLabel: '包含 {id}',
      replyPh: '补充说明，或直接发回朱批…',
      sendRevise: '发回修改',
      sendAsk: '仅提问',
      askOnlyHint: '只提问，不要求修改',
      sendSideChat: '侧聊',
      sending: '发送中…',
      queueHint: '原会话正在运行，发送后会自动排队处理。',
      needFeedback: '请先添加朱批、选择方案或输入说明。',
      sentToast: '已发回对话：{title}',
      viewInChat: '去对话查看',
      markReviewed: '阅毕',
      reopenReview: '重新待阅',
      approvedToast: '已标为阅毕',
      linkedTaskTip: '在任务看板中打开 {id}：{title}',
      linkedTasksMore: '共关联 {n} 个任务',
      linkedTasksTitle: '关联任务',
      approvedNextToast: '已标为阅毕，已切至下一份',
      approvedAllDoneToast: '当前列表已全部阅毕',
      reopenedToast: '已重新标为待阅',
      pickedCountTag: '已选 {n} 项',
      convComposerHint: '在对话中发言会自动附带未发送的批注，不含已排队或已撤回的批注',
      collectedToast: '已收纳本会话产物',
      generatedToast: '已更新到 v{v}（{model}）',
      generatedAgentToast: '已交由当前会话模型（{model}）更新奏折',
      createdToast: '已新建奏折（{model}）',
      createdAgentToast: '已交由当前会话模型（{model}）新建奏折',
      chartSource: '源码',
      chartPreview: '图表',
      chartParseErr: '无法解析图表数据',
      mermaidAlignLabel: 'Mermaid 对齐',
      mermaidAlignLeft: '左对齐',
      mermaidAlignCenter: '居中',
      mermaidAlignRight: '右对齐',
      mermaidFit: '适应宽度',
      mermaidActual: '原尺寸',
      decisionTitle: '待决策',
      decisionOptionsTitle: '待选方案',
      decisionDefaultPrompt: '请选择倾向的方案',
      decisionMultiHint: '可多选',
      decisionLocalHint: '选择方案后，点「发回修改」。',
      decisionFreezeHint: '选定方案后可一键拍板并冻结，锁定当前版本。',
      decisionFrozenHint: '已随 v{v} 冻结锁定，解冻后可修改选项。',
      decisionRecommended: '推荐',
      approveFreeze: '拍板并冻结',
      approveFreezeShort: '冻结',
      unfreeze: '解冻',
      freezing: '冻结中…',
      unfreezing: '解冻中…',
      frozenBadge: '已冻结 v{v}',
      frozenBanner: '当前已拍板并冻结 v{v}，AI 不可修改正文或画布。可继续仅提问，或点击解冻恢复修订。',
      frozenBannerBoard: '当前已拍板并冻结 v{v}，AI 不可修改此画布。点击解冻可恢复修订。',
      frozenToast: '已拍板并冻结 v{v}',
      unfrozenToast: '已解冻，可继续修订',
      replyPhFrozen: '针对已冻结奏折提问（仅解答，不改动文件）…',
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
      removeAttConfirmTitle: '移除此附件？',
      removeAttConfirmDesc: '将「{name}」从此奏折中移除？磁盘上的原文件不会被删除。',
      genModalTitle: '指定模型或自定义提示词生成',
      genModalCreateTitle: '新建奏折',
      genModalUpdateTitle: '更新当前奏折（指定模型或提示词）',
      genAdvancedOptions: '高级：切换模型或自定义提示词',
      genModelLabel: '模型',
      modelLoadFailed: '未能载入模型选项：{msg}',
      genEffortLabel: '推理强度',
      genPromptLabel: '本次临时提示词覆盖（可选）',
      genPromptPh: '留空则沿用设置中的提示词或内置默认…',
      genCreatePromptPh: '说明这份新奏折的主题或侧重点（留空沿用默认提示词）…',
      genConfirm: '开始生成',
      modelFollowSession: '跟随当前会话模型',
      modelFollowSessionNamed: '跟随会话模型（{model}）',
      effortDefault: '模型默认',
      modelMissing: '（不可用）',
      settingsTitle: '奏折',
      settingsDesc: '配置阅毕后的跳转行为，以及默认奏折生成模型与自定义提示词。自定义提示词同样适用于在对话中生成的奏折。',
      settingsAutoAdvanceLabel: '阅毕后自动跳至下一份',
      settingsAutoAdvanceHint: '默认关闭，标为阅毕后留在当前奏折。开启后，在奏折箱和会话视图中阅毕后自动打开下一份未阅奏折。',
      settingsModelLabel: '默认生成模型',
      settingsModelHint: '默认沿用会话模型；不可用时会选择其他可用模型。也可在这里指定固定模型。生成奏折不会向对话发送消息。',
      settingsEffortLabel: '推理强度',
      settingsPromptLabel: '自定义奏折提示词',
      settingsPromptPh: '留空则使用内置的 Markdown + 图表提示词…',
      settingsPromptNote: '留空时使用内置默认模板，保存后同时作用于后台生成与对话生成。',
      settingsLoadDefault: '填入默认',
      settingsClearPrompt: '恢复内置默认',
      settingsDiffShow: '对比差异',
      settingsDiffHide: '收起差异',
      settingsLoadDefaultTitle: '用内置默认提示词覆盖当前草稿？',
      settingsLoadDefaultDesc: '请先确认下方差异，再将自定义提示词替换为默认模板。',
      settingsLoadDefaultConfirm: '加载默认',
      viewChangesPair: '查看变更 (v{from} → v{to})',
      restoredVersionToast: '已将 v{from} 恢复为 v{to}',
      diffCodeLabel: '差异',
      diffWrapLabel: '自动换行',
      diffUnwrapLabel: '取消换行',
      diffCopy: '复制差异',
      diffCopied: '已复制',
      diffCollapseAria: '收起差异',
      diffExpandAria: '展开其余 {n} 行',
      diffCollapse: '收起',
      diffExpand: '展开其余 {n} 行',
      settingsSaved: '已保存。',
      settingsSaving: '保存中…',
      settingsLoading: '加载中…',
      settingsPartial: '部分模型列表未能载入。',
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
      inboxShortcutsHint: '/ 搜索 · J/K 切换 · Enter 打开 · M 切换已阅',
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
      markNeedsDecision: '标为待决策',
      markUnread: '标为未阅',
      filterThisSession: '仅看此会话奏折',
      bulkReviewSession: '本会话全部标为阅毕',
      bulkReviewSessionDesc: '将本会话中 {n} 份未阅或待决策的奏折全部标为已阅？',
      bulkReviewGroupDesc: '将 {n} 份未阅或待决策的独立奏折全部标为已阅？',
      bulkReviewedToast: '已将 {n} 份奏折标为阅毕',
      menuBack: '返回',
      dropToStatusHint: '拖到状态栏改状态',
      dropFilesToCard: '松开即可附加到该奏折',
      movedStatusToast: '已切换为「{status}」',
      reorderedToast: '排序已更新',
      sessionFilterClear: '清除会话筛选',
      dropStatusPending: '标为未阅',
      dropStatusDecision: '标为待决策',
      dropStatusDone: '标为已阅',
      quadTopLeft: '左上',
      quadTopCenter: '中上',
      quadTopRight: '右上',
      quadMiddleLeft: '左中',
      quadCenter: '正中',
      quadMiddleRight: '右中',
      quadBottomLeft: '左下',
      quadBottomCenter: '中下',
      quadBottomRight: '右下',
      imageRegionLabel: '图片 · {quad}（横向 {x1}-{x2}%，纵向 {y1}-{y2}%）',
      dragNoteHint: '拖动朱批位置（双击复位）',
      resetNotePos: '复位位置',
    }

    const INTENTS = ['fix', 'spec', 'evidence', 'question']
    const COLOR_LABELS = { vermilion: 'colorVermilion', amber: 'colorAmber', blue: 'colorBlue' }
    const SHAPE_COLORS = Object.keys(COLOR_LABELS)
    const MEMORIAL_DRAG_MIME = 'application/x-dsh-memorial'
    const STORAGE_WIDTH = 'dsh.memorial.paperWidth'
    const STORAGE_MERMAID_ALIGN = 'dsh.memorial.mermaidAlign'
    const STORAGE_TOOLBAR_POS = 'dsh.memorial.toolbarPos'
    const STORAGE_NOTE_POS = 'dsh.memorial.noteCardPos'
    const STORAGE_TOC_OPEN = 'dsh.memorial.tocOpen'
    const STORAGE_SIDEBAR_COLLAPSED = 'dsh.memorial.sidebarCollapsed'
    const STORAGE_SIDEBAR_WIDTH = 'dsh.memorial.sidebarWidth'
    const STORAGE_INBOX_GROUP = 'dsh-memorial-inbox-group'
    const STORAGE_EXPORT_SECTIONS = 'dsh.memorial.exportSections'
    const DOC_EXPORT_KEYS = ['meta', 'revisionNotes', 'body', 'comparisons', 'evidence', 'attachments', 'decisions', 'annotations']
    const BOARD_EXPORT_KEYS = ['meta', 'boardMap', 'boardCards', 'boardStickies', 'boardShapes', 'boardConnections']
    const BOARD_NODE_EXPORT_KEYS = ['boardCards', 'boardStickies', 'boardShapes', 'boardConnections']
    const MERMAID_ALIGN_DEFAULT = 'center'
    const MERMAID_ALIGNS = ['left', 'center', 'right']
    const MERMAID_ALIGN_PRESETS = [
      { id: 'left', key: 'mermaidAlignLeft', icon: 'align-left' },
      { id: 'center', key: 'mermaidAlignCenter', icon: 'align-center' },
      { id: 'right', key: 'mermaidAlignRight', icon: 'align-right' },
    ]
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

    function readStoredNotePos() {
      if (typeof localStorage === 'undefined') return {}
      try {
        const raw = localStorage.getItem(STORAGE_NOTE_POS)
        if (!raw) return {}
        const parsed = JSON.parse(raw)
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
        const out = {}
        const entries = Object.entries(parsed).slice(-200)
        for (const [k, v] of entries) {
          if (v && Number.isFinite(v.x) && Number.isFinite(v.y)) {
            out[k] = { x: Math.round(v.x), y: Math.round(v.y) }
          }
        }
        return out
      } catch {}
      return {}
    }

    function writeStoredNotePos(map) {
      if (typeof localStorage === 'undefined') return
      try {
        const entries = Object.entries(map || {}).slice(-200)
        if (entries.length === 0) localStorage.removeItem(STORAGE_NOTE_POS)
        else localStorage.setItem(STORAGE_NOTE_POS, JSON.stringify(Object.fromEntries(entries)))
      } catch {}
    }

    function connectRects(shapeBox, cardBox) {
      const sCx = shapeBox.x + shapeBox.w / 2
      const sCy = shapeBox.y + Math.min(shapeBox.h, 28) / 2
      const cCx = cardBox.x + cardBox.w / 2
      const cCy = cardBox.y + Math.min(cardBox.h, 36) / 2
      if (cardBox.x >= shapeBox.x + shapeBox.w - 4) {
        return { x1: shapeBox.x + shapeBox.w + 2, y1: sCy, x2: cardBox.x, y2: cCy }
      }
      if (cardBox.x + cardBox.w <= shapeBox.x + 4) {
        return { x1: shapeBox.x - 2, y1: sCy, x2: cardBox.x + cardBox.w, y2: cCy }
      }
      if (cardBox.y >= shapeBox.y + shapeBox.h - 4) {
        return { x1: sCx, y1: shapeBox.y + shapeBox.h + 2, x2: cCx, y2: cardBox.y }
      }
      if (cardBox.y + cardBox.h <= shapeBox.y + 4) {
        return { x1: sCx, y1: shapeBox.y - 2, x2: cCx, y2: cardBox.y + cardBox.h }
      }
      return null
    }

    function writeStored(key, value) {
      if (typeof localStorage === 'undefined') return
      try {
        if (value == null) localStorage.removeItem(key)
        else localStorage.setItem(key, String(value))
      } catch {}
    }

    function defaultExportKindPrefs(keys) {
      const out = {}
      for (const key of keys) out[key] = true
      return out
    }

    function readStoredExportPrefs() {
      const defaults = {
        doc: defaultExportKindPrefs(DOC_EXPORT_KEYS),
        board: defaultExportKindPrefs(BOARD_EXPORT_KEYS),
      }
      if (typeof localStorage === 'undefined') return defaults
      try {
        const raw = localStorage.getItem(STORAGE_EXPORT_SECTIONS)
        if (!raw) return defaults
        const parsed = JSON.parse(raw)
        if (!parsed || typeof parsed !== 'object') return defaults
        if (parsed.doc && typeof parsed.doc === 'object') {
          for (const key of DOC_EXPORT_KEYS) {
            if (typeof parsed.doc[key] === 'boolean') defaults.doc[key] = parsed.doc[key]
          }
        }
        if (parsed.board && typeof parsed.board === 'object') {
          for (const key of BOARD_EXPORT_KEYS) {
            if (typeof parsed.board[key] === 'boolean') defaults.board[key] = parsed.board[key]
          }
        }
      } catch {}
      return defaults
    }

    function writeStoredExportPrefs(kind, patch) {
      const current = readStoredExportPrefs()
      const keys = kind === 'board' ? BOARD_EXPORT_KEYS : DOC_EXPORT_KEYS
      const nextKind = { ...current[kind] }
      for (const key of keys) {
        if (typeof patch?.[key] === 'boolean') nextKind[key] = patch[key]
      }
      writeStored(STORAGE_EXPORT_SECTIONS, JSON.stringify({ ...current, [kind]: nextKind }))
    }

    function stripExportInlineTitle(raw) {
      return String(raw ?? '')
        .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/[*_`~]/g, '')
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim()
    }

    function extractExportBodyChapters(memorial, revision, t) {
      const rawBody = stripLeadingH1(revision?.body || '', memorial?.title || '')
      const cleanBody = String(rawBody ?? '').replace(/\r\n?/g, '\n').trim()
      const introTitle = t('exportIntroChapter')
      const chapters = []
      if (cleanBody) {
        const lines = cleanBody.split('\n')
        const markers = []
        let fence = null
        for (let i = 0; i < lines.length; i += 1) {
          const line = lines[i]
          const fm = /^ {0,3}(`{3,}|~{3,})/.exec(line)
          if (fm) {
            if (!fence) fence = fm[1][0]
            else if (line.trim().startsWith(fence.repeat(3))) fence = null
            continue
          }
          if (fence) continue
          const hm = /^ {0,3}(#{2,3})[ \t]+(.+?)[ \t]*#*$/.exec(line)
          if (hm) markers.push({ lineIdx: i, level: hm[1].length, rawTitle: hm[2].trim() })
        }
        const h2Markers = markers.filter(m => m.level === 2)
        const h3Markers = markers.filter(m => m.level === 3)
        const chosen = h2Markers.length > 0 ? h2Markers : (h3Markers.length >= 2 ? h3Markers : [])
        if (chosen.length === 0) {
          chapters.push({ id: 'body-main', title: introTitle, isIntro: true })
        } else {
          const introText = lines.slice(0, chosen[0].lineIdx).join('\n').trim()
          if (introText) chapters.push({ id: 'body-intro', title: introTitle, isIntro: true })
          for (let idx = 0; idx < chosen.length; idx += 1) {
            const start = chosen[idx].lineIdx
            const end = idx + 1 < chosen.length ? chosen[idx + 1].lineIdx : lines.length
            const block = lines.slice(start, end).join('\n').trim()
            if (!block) continue
            chapters.push({
              id: `body-h-${idx}`,
              title: stripExportInlineTitle(chosen[idx].rawTitle) || chosen[idx].rawTitle,
              isIntro: false,
            })
          }
        }
      } else if (revision?.summary && (revision.summary.conclusion || revision.summary.impact || revision.summary.unverified)) {
        chapters.push({ id: 'body-summary', title: introTitle, isIntro: true })
      }
      const sections = Array.isArray(revision?.sections) ? revision.sections : []
      for (const sec of sections) {
        if (!sec || sec.type !== 'markdown' || !sec.body) continue
        if (!cleanBody || !cleanBody.includes(sec.body.slice(0, 40))) {
          chapters.push({
            id: `sec-md-${sec.id}`,
            title: sec.title || 'Section',
            isIntro: false,
          })
        }
      }
      return { cleanBody, chapters }
    }

    function analyzeMemorialExport(memorial, revision, viewedVersion, t) {
      if (memorial?.kind === 'board') {
        const nodes = Array.isArray(memorial?.board?.nodes) ? memorial.board.nodes : []
        const cardCount = nodes.filter(n => ['markdown', 'text', 'image', 'canvas'].includes(n?.type)).length
        const stickyCount = nodes.filter(n => n?.type === 'sticky').length
        const shapeCount = nodes.filter(n => ['rect', 'ellipse', 'freehand'].includes(n?.type)).length
        const connCount = nodes.filter(n => n?.type === 'arrow' || n?.type === 'line').length
        const allItems = [
          { id: 'meta', label: t('exportSecMeta'), desc: t('exportSecMetaDesc'), count: 1, showCount: false, empty: false, showInEmptyHint: false },
          { id: 'boardMap', label: t('exportSecBoardMap'), desc: t('exportSecBoardMapDesc'), count: nodes.length, showCount: false, empty: nodes.length === 0, showInEmptyHint: false },
          { id: 'boardCards', label: t('exportSecBoardCards'), desc: '', count: cardCount, showCount: true, empty: cardCount === 0, showInEmptyHint: true },
          { id: 'boardStickies', label: t('exportSecBoardStickies'), desc: '', count: stickyCount, showCount: true, empty: stickyCount === 0, showInEmptyHint: true },
          { id: 'boardShapes', label: t('exportSecBoardShapes'), desc: '', count: shapeCount, showCount: true, empty: shapeCount === 0, showInEmptyHint: true },
          { id: 'boardConnections', label: t('exportSecBoardConnections'), desc: '', count: connCount, showCount: true, empty: connCount === 0, showInEmptyHint: true },
        ]
        return {
          kind: 'board',
          items: allItems.filter(it => !it.empty),
          omittedEmptyLabels: allItems.filter(it => it.empty && it.showInEmptyHint).map(it => it.label),
          bodyChapters: [],
        }
      }

      const { cleanBody, chapters } = extractExportBodyChapters(memorial, revision, t)
      const sections = Array.isArray(revision?.sections) ? revision.sections : []
      const evidence = Array.isArray(revision?.evidence) ? revision.evidence : []
      const compCount = sections.filter(sec => sec?.type === 'comparison' && Array.isArray(sec.candidates) && sec.candidates.length > 0).length
      const explicitEvSecs = sections.filter(sec => sec?.type === 'evidence-list')
      let evCount = 0
      if (evidence.length > 0) {
        if (explicitEvSecs.length > 0) {
          for (const sec of explicitEvSecs) {
            const idSet = new Set(sec.evidenceIds ?? [])
            evCount += idSet.size > 0 ? evidence.filter(e => idSet.has(e.id)).length : evidence.length
          }
        } else if (!cleanBody || !cleanBody.includes(String(evidence[0]?.claim || '').slice(0, 32))) {
          evCount = evidence.length
        }
      }
      const decCount = sections.filter(sec => sec?.type === 'decision' && Array.isArray(sec.options) && sec.options.length > 0).length
      const annCount = (memorial?.annotations ?? []).filter(a => a && a.observedVersion === viewedVersion).length
      const attCount = Array.isArray(revision?.attachments) ? revision.attachments.length : 0
      const revNoteCount = revision && revision.version > 1 && Array.isArray(revision.addressedAnnotations)
        ? revision.addressedAnnotations.length
        : 0

      const allItems = [
        { id: 'meta', label: t('exportSecMeta'), desc: t('exportSecMetaDesc'), count: 1, showCount: false, empty: false, showInEmptyHint: false },
        { id: 'revisionNotes', label: t('exportSecRevisionNotes'), desc: '', count: revNoteCount, showCount: true, empty: revNoteCount === 0, showInEmptyHint: false },
        { id: 'body', label: t('exportSecBody'), desc: t('exportSecBodyDesc'), count: chapters.length, showCount: false, empty: chapters.length === 0, showInEmptyHint: false },
        { id: 'comparisons', label: t('exportSecComparisons'), desc: '', count: compCount, showCount: true, empty: compCount === 0, showInEmptyHint: false },
        { id: 'evidence', label: t('exportSecEvidence'), desc: '', count: evCount, showCount: true, empty: evCount === 0, showInEmptyHint: false },
        { id: 'attachments', label: t('exportSecAttachments'), desc: '', count: attCount, showCount: true, empty: attCount === 0, showInEmptyHint: true },
        { id: 'decisions', label: t('exportSecDecisions'), desc: '', count: decCount, showCount: true, empty: decCount === 0, showInEmptyHint: true },
        { id: 'annotations', label: t('exportSecAnnotations'), desc: '', count: annCount, showCount: true, empty: annCount === 0, showInEmptyHint: true },
      ]
      return {
        kind: 'doc',
        items: allItems.filter(it => !it.empty),
        omittedEmptyLabels: allItems.filter(it => it.empty && it.showInEmptyHint).map(it => it.label),
        bodyChapters: chapters,
      }
    }

    function initExportSelectionForAnalysis(analysis) {
      const stored = readStoredExportPrefs()[analysis.kind]
      const next = { ...stored }
      const availableIds = new Set(analysis.items.map(it => it.id))
      if (analysis.kind === 'board') {
        const anyNodeSelected = BOARD_NODE_EXPORT_KEYS.some(k => availableIds.has(k) && next[k])
        const anyExportable = (availableIds.has('meta') && next.meta) || anyNodeSelected
        if (!anyExportable) {
          for (const it of analysis.items) next[it.id] = true
        }
      } else {
        const anySelected = analysis.items.some(it => next[it.id])
        if (!anySelected) {
          for (const it of analysis.items) next[it.id] = true
        }
      }
      return next
    }

    function normalizeMermaidAlign(raw) {
      return MERMAID_ALIGNS.includes(raw) ? raw : MERMAID_ALIGN_DEFAULT
    }

    function readStoredMermaidAlign() {
      if (typeof localStorage === 'undefined') return MERMAID_ALIGN_DEFAULT
      try {
        return normalizeMermaidAlign(localStorage.getItem(STORAGE_MERMAID_ALIGN))
      } catch {}
      return MERMAID_ALIGN_DEFAULT
    }

    const mermaidAlignListeners = new Set()
    let cachedMermaidAlign = null

    function getMermaidAlignSnapshot() {
      if (cachedMermaidAlign === null) cachedMermaidAlign = readStoredMermaidAlign()
      return cachedMermaidAlign
    }

    function setMermaidAlignPreference(next) {
      const clean = normalizeMermaidAlign(next)
      if (cachedMermaidAlign === clean) return
      cachedMermaidAlign = clean
      writeStored(STORAGE_MERMAID_ALIGN, clean)
      for (const fn of mermaidAlignListeners) fn()
    }

    function subscribeMermaidAlign(fn) {
      if (mermaidAlignListeners.size === 0) cachedMermaidAlign = readStoredMermaidAlign()
      mermaidAlignListeners.add(fn)
      return () => mermaidAlignListeners.delete(fn)
    }

    function useMermaidAlign() {
      return React.useSyncExternalStore(subscribeMermaidAlign, getMermaidAlignSnapshot, () => MERMAID_ALIGN_DEFAULT)
    }
    const COLOR_CSS = {
      vermilion: 'var(--dsw-alias-state-error-primary)',
      amber: 'var(--dsw-alias-state-warn-primary)',
      blue: 'var(--dsw-alias-state-business-primary)',
    }
    const COLOR_HEX = {
      vermilion: '#e03e3e',
      amber: '#d97706',
      blue: '#2563eb',
    }
    const QUADRANT_KEYS = {
      'top-left': 'quadTopLeft',
      'top-center': 'quadTopCenter',
      'top-right': 'quadTopRight',
      'middle-left': 'quadMiddleLeft',
      center: 'quadCenter',
      'middle-right': 'quadMiddleRight',
      'bottom-left': 'quadBottomLeft',
      'bottom-center': 'quadBottomCenter',
      'bottom-right': 'quadBottomRight',
    }
    const CHART_PALETTE = [
      'var(--dsw-alias-state-business-primary)',
      'var(--dsw-alias-state-success-primary)',
      'var(--dsw-alias-state-warn-primary)',
      'var(--dsw-alias-state-error-primary)',
      'var(--dsw-alias-label-secondary)',
    ]

    const tf = (t, key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), t(key))
    const boardTemplateNodes = (kind, t) => {
      const card = (id, x, y, w, hh, title) => ({ id, type: 'markdown', x, y, w, h: hh, zIndex: 1, color: 'slate', title, text: '' })
      if (kind === 'compare') {
        return [
          { id: 'tpl_original', type: 'frame', x: 40, y: 40, w: 440, h: 320, zIndex: 0, color: 'slate', title: t('tplOriginal') },
          { id: 'tpl_revised', type: 'frame', x: 520, y: 40, w: 440, h: 320, zIndex: 0, color: 'blue', title: t('tplRevised') },
          card('tpl_review', 40, 400, 920, 240, t('tplReview')),
        ]
      }
      if (kind === 'flow') {
        return [
          card('tpl_step1', 40, 40, 320, 200, tf(t, 'tplStep', { n: 1 })),
          card('tpl_step2', 456, 40, 320, 200, tf(t, 'tplStep', { n: 2 })),
          {
            id: 'tpl_link', type: 'arrow', x: 360, y: 140, w: 96, h: 8, zIndex: 2, color: 'slate', strokeWidth: 2.5,
            points: [[360, 140], [456, 140]],
            fromBinding: { nodeId: 'tpl_step1', anchor: 'auto' },
            toBinding: { nodeId: 'tpl_step2', anchor: 'auto' },
          },
        ]
      }
      return null
    }
    const BOARD_TEMPLATES = [{ id: 'compare', key: 'newCompareBoardItem' }, { id: 'flow', key: 'newFlowBoardItem' }]
    const isImeComposing = e => Boolean(e?.isComposing || e?.nativeEvent?.isComposing || e?.keyCode === 229)

    function isAwaitingRevision(item) {
      return Boolean(
        item
        && item.reviewStatus !== 'done'
        && item.lastDispatch
        && item.lastDispatch.mode === 'revise'
        && item.lastDispatch.observedVersion >= (item.revisions?.at(-1)?.baseVersion ?? item.currentVersion),
      )
    }

    function isVisibleOverlayEl(el) {
      if (!el || typeof el !== 'object') return false
      if (el.hidden || el.getAttribute?.('aria-hidden') === 'true') return false
      if (el.closest?.('[hidden], [inert], [aria-hidden="true"]')) return false
      if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
        try {
          const cs = window.getComputedStyle(el)
          if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return false
        } catch {}
      }
      if (typeof el.getClientRects === 'function' && typeof el.getBoundingClientRect === 'function') {
        const rects = el.getClientRects()
        if (!rects || rects.length === 0) return false
        const rect = el.getBoundingClientRect()
        if (rect && rect.width <= 0 && rect.height <= 0) return false
      }
      return true
    }

    function hasVisibleOverlay(selector) {
      if (typeof document === 'undefined') return false
      if (typeof document.querySelectorAll === 'function') {
        for (const el of document.querySelectorAll(selector)) {
          if (isVisibleOverlayEl(el)) return true
        }
        return false
      }
      return isVisibleOverlayEl(document.querySelector(selector))
    }

    function shouldIgnoreShortcut(e, allowListCard = false, scopeEl = null) {
      if (e.defaultPrevented || isImeComposing(e)) return true
      const activeEl = typeof document !== 'undefined' ? document.activeElement : null
      for (const el of [e.target, activeEl]) {
        if (!el || (allowListCard && el.closest?.('button.mmp-list-item'))) continue
        if (el.isContentEditable || el.closest?.('input, textarea, select, button, a, [role=button], [role=menuitem], [contenteditable=true], .ProseMirror, .xterm')) {
          return true
        }
      }
      if (scopeEl && typeof isBehindModal === 'function' && isBehindModal(scopeEl)) return true
      if (hasVisibleOverlay('dialog[open], [role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], [role="dialog"], [data-menu-popup], [role="menu"]')) {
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

    function formatAuthorLabel(author, t) {
      if (author === 'user') return t('authorUser')
      if (author === 'collected') return t('authorCollected')
      return t('authorAgent')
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

    function readFileAsDataUrl(file, t) {
      if (file.size > 10 * 1024 * 1024) throw new Error(tf(t, 'fileTooLarge', { name: file.name }))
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

    function findNextUnreadMemorial(list, memorialId) {
      if (!Array.isArray(list) || list.length === 0) return null
      const isUnread = m => Boolean(m && m.id !== memorialId && m.reviewStatus !== 'done')
      const idx = list.findIndex(m => m?.id === memorialId)
      if (idx >= 0) {
        for (let i = idx + 1; i < list.length; i += 1) {
          if (isUnread(list[i])) return list[i]
        }
        for (let i = idx - 1; i >= 0; i -= 1) {
          if (isUnread(list[i])) return list[i]
        }
        return null
      }
      return list.find(isUnread) ?? null
    }

    function memorialMarkdownText(memorial) {
      if (memorial?.kind === 'board') {
        const nodes = Array.isArray(memorial?.board?.nodes) ? memorial.board.nodes : []
        const parts = [`# ${memorial?.title || 'Board'}`]
        for (const n of nodes) {
          if (n.type === 'markdown' && (n.title || n.text)) {
            parts.push([n.title ? `## ${n.title}` : '', n.text || ''].filter(Boolean).join('\n\n'))
          } else if (n.type === 'sticky' && n.text) {
            parts.push(String(n.text).split('\n').map(l => `> ${l}`).join('\n'))
          } else if (n.type === 'text' && n.text) {
            parts.push(String(n.text))
          }
        }
        return parts.filter(Boolean).join('\n\n')
      }
      const rev = memorial?.revisions?.[memorial.revisions.length - 1]
      const body = stripLeadingH1(rev?.body || rev?.summary?.conclusion || '', memorial?.title || '')
      return `# ${memorial?.title || 'Memorial'}\n\n${body}`
    }

    function encodeFileSegment(segment) {
      return encodeURIComponent(String(segment)).replace(/%3A/gi, ':')
    }

    function resolveWorkspaceFilePath(path, workspacePath) {
      const normalized = String(path ?? '').trim().replace(/\\/g, '/')
      if (!normalized) return ''
      if (normalized.startsWith('/') || /^[A-Za-z]:\//.test(normalized)) return normalized
      const base = typeof workspacePath === 'string' ? workspacePath.trim().replace(/\\/g, '/').replace(/\/+$/, '') : ''
      const cleanRel = normalized.replace(/^(?:\.\/)+/, '')
      return base ? `${base}/${cleanRel}` : cleanRel
    }

    function fileAddress(sessionId, path, workspacePath = '') {
      if (!sessionId || !path) return ''
      const resolved = resolveWorkspaceFilePath(path, workspacePath)
      if (!resolved) return ''
      return `dsh-resource://file/session/${encodeFileSegment(sessionId)}/${resolved.split('/').map(encodeFileSegment).join('/')}`
    }

    function diffAddress(sessionId, att) {
      if (!sessionId || !Number.isInteger(att?.turn) || att.turn < 1) return ''
      const seq = Number.isInteger(att?.seq) && att.seq >= 0 ? att.seq : 0
      return `dsh-resource://changes-review/session/${encodeFileSegment(sessionId)}/${seq}/${att.turn}`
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
          const chunk = text.slice(last, match.index)
          if (chunk.trim()) segments.push({ key: `md-${idx++}`, kind: 'markdown', text: chunk })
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
        const tail = text.slice(last)
        if (tail.trim()) segments.push({ key: `md-${idx++}`, kind: 'markdown', text: tail })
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

    function measureTextPx(str, fontSize = 12.5) {
      const scale = fontSize / 12.5
      let w = 0
      for (const ch of String(str ?? '')) {
        if (/[\u2e80-\uffff]/.test(ch)) w += 13.4
        else if (ch === ' ') w += 4.2
        else if (/[ilI1|!.,;:'`()[\]]/.test(ch)) w += 4.6
        else if (/[MW@#%&+=~]/.test(ch)) w += 10.6
        else if (/[A-Z]/.test(ch)) w += 8.8
        else w += 7.6
      }
      return w * scale
    }

    function wrapTextLines(label, maxPx = 184, maxLines = 3, fontSize = 12.5) {
      const rawParagraphs = String(label ?? '')
        .replace(/<br\s*\/?>/gi, '\n')
        .split('\n')
        .map(part => part.trim())
        .filter(Boolean)
      if (rawParagraphs.length === 0) return ['']
      const out = []
      const breakRe = /[\s/:,，、;；·|\-–—(（]/
      const pushWrapped = text => {
        let rest = text
        while (rest && out.length < maxLines) {
          if (measureTextPx(rest, fontSize) <= maxPx) {
            out.push(rest)
            rest = ''
            break
          }
          const remainingSlots = maxLines - out.length
          if (remainingSlots === 1) {
            let cut = rest
            while (cut.length > 1 && measureTextPx(`${cut}…`, fontSize) > maxPx) cut = cut.slice(0, -1)
            out.push(`${cut.trimEnd()}…`)
            rest = ''
            break
          }
          const totalPx = measureTextPx(rest, fontSize)
          const target = Math.min(maxPx, Math.max(maxPx * 0.62, totalPx / remainingSlots))
          const chars = [...rest]
          let acc = ''
          let idx = 0
          let lastBreak = -1
          while (idx < chars.length && measureTextPx(acc + chars[idx], fontSize) <= target) {
            acc += chars[idx]
            if (breakRe.test(chars[idx]) && measureTextPx(acc, fontSize) >= target * 0.45) {
              lastBreak = idx + 1
            }
            idx += 1
          }
          if (idx === 0) idx = 1
          const splitAt = lastBreak > 0 && lastBreak < chars.length ? lastBreak : idx
          const head = chars.slice(0, splitAt).join('').trim()
          out.push(head || chars[0])
          rest = chars.slice(splitAt).join('').trim()
        }
      }
      for (const para of rawParagraphs) {
        if (out.length >= maxLines) break
        pushWrapped(para)
      }
      return out.length > 0 ? out : ['']
    }

    function cubicPoint(p0, p1, p2, p3, t) {
      const u = 1 - t
      const u2 = u * u
      const t2 = t * t
      const a = u2 * u
      const b = 3 * u2 * t
      const c = 3 * u * t2
      const d = t2 * t
      return {
        x: a * p0.x + b * p1.x + c * p2.x + d * p3.x,
        y: a * p0.y + b * p1.y + c * p2.y + d * p3.y,
      }
    }

    function rectOverlapArea(a, b, margin = 0) {
      const ox = Math.min(a.x + a.w + margin, b.x + b.w) - Math.max(a.x - margin, b.x)
      if (ox <= 0) return 0
      const oy = Math.min(a.y + a.h + margin, b.y + b.h) - Math.max(a.y - margin, b.y)
      if (oy <= 0) return 0
      return ox * oy
    }

    function segmentIntersectsRect(x1, y1, x2, y2, r, margin = 6) {
      const minX = Math.min(x1, x2)
      const maxX = Math.max(x1, x2)
      const minY = Math.min(y1, y2)
      const maxY = Math.max(y1, y2)
      const rx1 = r.x - margin
      const ry1 = r.y - margin
      const rx2 = r.x + r.w + margin
      const ry2 = r.y + r.h + margin
      if (maxX < rx1 || minX > rx2 || maxY < ry1 || minY > ry2) return false
      for (let s = 1; s < 16; s += 1) {
        const t = s / 16
        const px = x1 + (x2 - x1) * t
        const py = y1 + (y2 - y1) * t
        if (px >= rx1 && px <= rx2 && py >= ry1 && py <= ry2) return true
      }
      return false
    }

    function parseSimpleMermaidFlow(code) {
      const lines = String(code ?? '').split('\n').map(l => l.trim()).filter(l => l && !l.startsWith('%%'))
      if (lines.length === 0) return null
      const head = /^(?:flowchart|graph)\s+(LR|RL|TD|TB|BT)\b/i.exec(lines[0])
      if (!head) return null
      const dir = head[1].toUpperCase()
      const horizontal = dir === 'LR' || dir === 'RL'
      const reversed = dir === 'RL' || dir === 'BT'
      const nodes = new Map()
      const rawEdges = []
      const nodeRe = /^([A-Za-z0-9_.-]+)\s*(?:\[(?:"([^"]+)"|([^"\]]+))\]|\((?:"([^"]+)"|([^")]+))\)|\{(?:"([^"]+)"|([^"}]+))\})?$/
      const parseNode = raw => {
        const s = raw.trim()
        const m = nodeRe.exec(s)
        if (!m) return null
        const id = m[1]
        const rectLabel = m[2] ?? m[3]
        const roundLabel = m[4] ?? m[5]
        const diamondLabel = m[6] ?? m[7]
        const explicitLabel = rectLabel ?? roundLabel ?? diamondLabel
        const label = (explicitLabel ?? id).trim()
        const shape = diamondLabel !== undefined ? 'diamond' : (roundLabel !== undefined ? 'round' : 'rect')
        const wrapped = wrapTextLines(label, 184, 3, 12.5)
        const maxLineW = Math.max(...wrapped.map(l => measureTextPx(l, 12.5)))
        const nw = Math.max(108, Math.min(224, Math.ceil(maxLineW + 32)))
        const nh = Math.max(42, wrapped.length * 17 + 24)
        if (!nodes.has(id) || explicitLabel !== undefined) {
          nodes.set(id, { id, label, lines: wrapped, shape, w: nw, h: nh })
        }
        return id
      }
      const edgePatterns = [
        { re: /^(.+?)\s*-\.\s*([^.][^\n]*?)\s*\.->\s*(.+)$/, style: 'dotted', labelIdx: 2, toIdx: 3 },
        { re: /^(.+?)\s*--\s+([^-\n>][^-\n>]*?)\s+-->\s*(.+)$/, style: 'solid', labelIdx: 2, toIdx: 3 },
        { re: /^(.+?)\s*==\s+([^=\n>][^=\n>]*?)\s+==>\s*(.+)$/, style: 'thick', labelIdx: 2, toIdx: 3 },
        { re: /^(.+?)\s*(-\.->|==>|-->|---)\s*(?:\|([^|]+)\|)?\s*(.+)$/, style: null, labelIdx: 3, toIdx: 4 },
      ]
      for (const line of lines.slice(1)) {
        if (/^(?:subgraph|end|classDef|class|style|linkStyle|direction)\b/i.test(line)) continue
        let matchedEdge = null
        for (const pat of edgePatterns) {
          const m = pat.re.exec(line)
          if (!m) continue
          const rawFrom = m[1].trim()
          const rawTo = m[pat.toIdx].trim()
          if (!nodeRe.test(rawFrom) || !nodeRe.test(rawTo)) continue
          const style = pat.style || (m[2] === '-.->' ? 'dotted' : (m[2] === '==>' ? 'thick' : 'solid'))
          matchedEdge = { rawFrom, rawTo, label: (m[pat.labelIdx] ?? '').trim(), style }
          break
        }
        if (matchedEdge) {
          const from = parseNode(matchedEdge.rawFrom)
          const to = parseNode(matchedEdge.rawTo)
          if (from && to) {
            const label = matchedEdge.label
            const labelLines = label ? wrapTextLines(label, 124, 2, 11) : []
            const labelW = labelLines.length > 0 ? Math.ceil(Math.max(...labelLines.map(l => measureTextPx(l, 11))) + 16) : 0
            const labelH = labelLines.length > 0 ? labelLines.length * 14 + 8 : 0
            rawEdges.push({ from, to, label, style: matchedEdge.style, labelLines, labelW, labelH })
          }
        } else {
          parseNode(line)
        }
      }
      if (nodes.size === 0 || nodes.size > 24) return null
      const depth = new Map([...nodes.keys()].map(id => [id, 0]))
      for (let pass = 0; pass < nodes.size; pass += 1) {
        let moved = false
        for (const e of rawEdges) {
          if (e.from === e.to) continue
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
      const sortedLayers = [...columns.entries()].toSorted((a, b) => a[0] - b[0]).map(([, list]) => list)
      if (reversed) sortedLayers.reverse()
      const layerIndexOf = new Map()
      sortedLayers.forEach((list, li) => {
        for (const node of list) layerIndexOf.set(node.id, li)
      })
      for (let sweep = 0; sweep < 2; sweep += 1) {
        for (let li = 1; li < sortedLayers.length; li += 1) {
          const prevOrder = new Map(sortedLayers[li - 1].map((n, idx) => [n.id, idx]))
          const curOrder = new Map(sortedLayers[li].map((n, idx) => [n.id, idx]))
          sortedLayers[li].sort((a, b) => {
            const avg = node => {
              const peers = []
              for (const e of rawEdges) {
                if (e.to === node.id && prevOrder.has(e.from)) peers.push(prevOrder.get(e.from))
                if (e.from === node.id && prevOrder.has(e.to)) peers.push(prevOrder.get(e.to))
              }
              return peers.length > 0 ? peers.reduce((s, v) => s + v, 0) / peers.length : curOrder.get(node.id)
            }
            return avg(a) - avg(b)
          })
        }
        for (let li = sortedLayers.length - 2; li >= 0; li -= 1) {
          const nextOrder = new Map(sortedLayers[li + 1].map((n, idx) => [n.id, idx]))
          const curOrder = new Map(sortedLayers[li].map((n, idx) => [n.id, idx]))
          sortedLayers[li].sort((a, b) => {
            const avg = node => {
              const peers = []
              for (const e of rawEdges) {
                if (e.from === node.id && nextOrder.has(e.to)) peers.push(nextOrder.get(e.to))
                if (e.to === node.id && nextOrder.has(e.from)) peers.push(nextOrder.get(e.from))
              }
              return peers.length > 0 ? peers.reduce((s, v) => s + v, 0) / peers.length : curOrder.get(node.id)
            }
            return avg(a) - avg(b)
          })
        }
      }
      const orderIndexOf = new Map()
      sortedLayers.forEach(list => {
        list.forEach((node, oi) => orderIndexOf.set(node.id, oi))
      })
      const crossingEdgeIndices = new Set()
      const layerHasCrossing = new Set()
      const layerGaps = []
      for (let li = 0; li < sortedLayers.length - 1; li += 1) {
        const crossing = []
        rawEdges.forEach((e, idx) => {
          const la = layerIndexOf.get(e.from)
          const lb = layerIndexOf.get(e.to)
          if (Math.min(la, lb) === li && Math.max(la, lb) === li + 1) crossing.push({ e, idx })
        })
        const labeled = crossing.filter(item => item.e.labelW > 0)
        let crossingsCount = 0
        for (let i = 0; i < labeled.length; i += 1) {
          for (let j = i + 1; j < labeled.length; j += 1) {
            const e1 = labeled[i].e
            const e2 = labeled[j].e
            const a1 = layerIndexOf.get(e1.from) === li ? orderIndexOf.get(e1.from) : orderIndexOf.get(e1.to)
            const b1 = layerIndexOf.get(e1.from) === li ? orderIndexOf.get(e1.to) : orderIndexOf.get(e1.from)
            const a2 = layerIndexOf.get(e2.from) === li ? orderIndexOf.get(e2.from) : orderIndexOf.get(e2.to)
            const b2 = layerIndexOf.get(e2.from) === li ? orderIndexOf.get(e2.to) : orderIndexOf.get(e2.from)
            if ((a1 - a2) * (b1 - b2) < 0) {
              crossingsCount += 1
              crossingEdgeIndices.add(labeled[i].idx)
              crossingEdgeIndices.add(labeled[j].idx)
              layerHasCrossing.add(li)
              layerHasCrossing.add(li + 1)
            }
          }
        }
        if (horizontal) {
          const maxLW = labeled.reduce((m, item) => Math.max(m, item.e.labelW), 0)
          const extraCross = crossingsCount > 0 ? Math.max(48, Math.ceil(maxLW * 0.9) + 24) : 0
          layerGaps.push(labeled.length > 0 ? Math.max(64, maxLW + 42 + extraCross) : 56)
        } else {
          const maxLH = labeled.reduce((m, item) => Math.max(m, item.e.labelH), 0)
          const extraMulti = labeled.length >= 2 ? 14 : 0
          const extraCross = crossingsCount > 0 ? Math.max(44, maxLH * 2 + 12) : 0
          layerGaps.push(labeled.length > 0 ? Math.max(60, maxLH + 38 + extraMulti + extraCross) : 52)
        }
      }
      const incidentLabeledTo = nodeId => rawEdges.filter(e => e.labelW > 0 && (e.from === nodeId || e.to === nodeId))
      const siblingGapsPerLayer = sortedLayers.map((list, li) => {
        const gaps = []
        for (let k = 0; k < list.length - 1; k += 1) {
          const leftNode = list[k]
          const rightNode = list[k + 1]
          const sameLayerEdges = rawEdges.filter(e =>
            (e.from === leftNode.id && e.to === rightNode.id) || (e.from === rightNode.id && e.to === leftNode.id),
          )
          if (horizontal) {
            const adjacentLabeled = rawEdges.filter(e => {
              if (e.labelH <= 0) return false
              const la = layerIndexOf.get(e.from)
              const lb = layerIndexOf.get(e.to)
              return Math.abs(la - lb) === 1 && (la === li || lb === li)
            })
            const maxLH = adjacentLabeled.reduce((m, e) => Math.max(m, e.labelH), 0)
            const sameLayerLH = sameLayerEdges.reduce((m, e) => Math.max(m, e.labelH), 0)
            let gap = 28
            if (adjacentLabeled.length >= 2) gap = Math.max(gap, Math.ceil(maxLH * 1.8))
            if (layerHasCrossing.has(li) && maxLH > 0) gap = Math.max(gap, maxLH * 2 + 26)
            if (sameLayerEdges.length > 0) gap = Math.max(gap, sameLayerLH > 0 ? sameLayerLH + 34 : 44)
            gaps.push(gap)
          } else {
            const leftLabels = incidentLabeledTo(leftNode.id).filter(e => Math.abs(layerIndexOf.get(e.from) - layerIndexOf.get(e.to)) === 1)
            const rightLabels = incidentLabeledTo(rightNode.id).filter(e => Math.abs(layerIndexOf.get(e.from) - layerIndexOf.get(e.to)) === 1)
            const leftMaxW = leftLabels.reduce((m, e) => Math.max(m, e.labelW), 0)
            const rightMaxW = rightLabels.reduce((m, e) => Math.max(m, e.labelW), 0)
            const sameLayerLW = sameLayerEdges.reduce((m, e) => Math.max(m, e.labelW), 0)
            let gap = 32
            if (leftMaxW > 0 && rightMaxW > 0) {
              gap = Math.max(gap, Math.ceil(leftMaxW + rightMaxW + 32 - (leftNode.w + rightNode.w) / 2))
            } else if (leftMaxW > 0 || rightMaxW > 0) {
              gap = Math.max(gap, 42)
            }
            if (layerHasCrossing.has(li)) gap = Math.max(gap, Math.max(leftMaxW, rightMaxW) + 28)
            if (sameLayerEdges.length > 0) gap = Math.max(gap, sameLayerLW > 0 ? sameLayerLW + 36 : 48)
            gaps.push(gap)
          }
        }
        return gaps
      })
      const positions = new Map()
      const pad = 24
      if (horizontal) {
        const colHeights = sortedLayers.map((list, li) =>
          list.reduce((sum, n) => sum + n.h, 0) + siblingGapsPerLayer[li].reduce((sum, g) => sum + g, 0),
        )
        const contentH = Math.max(0, ...colHeights)
        let cursorX = pad
        sortedLayers.forEach((list, li) => {
          const colW = Math.max(...list.map(n => n.w))
          let cursorY = pad + Math.round((contentH - colHeights[li]) / 2)
          list.forEach((node, k) => {
            const x = cursorX + Math.round((colW - node.w) / 2)
            const y = cursorY
            positions.set(node.id, { ...node, x, y, cx: x + node.w / 2, cy: y + node.h / 2, layer: li, order: k })
            cursorY += node.h + (siblingGapsPerLayer[li][k] ?? 0)
          })
          cursorX += colW + (layerGaps[li] ?? 0)
        })
      } else {
        const rowWidths = sortedLayers.map((list, li) =>
          list.reduce((sum, n) => sum + n.w, 0) + siblingGapsPerLayer[li].reduce((sum, g) => sum + g, 0),
        )
        const contentW = Math.max(0, ...rowWidths)
        let cursorY = pad
        sortedLayers.forEach((list, li) => {
          const rowH = Math.max(...list.map(n => n.h))
          let cursorX = pad + Math.round((contentW - rowWidths[li]) / 2)
          list.forEach((node, k) => {
            const x = cursorX
            const y = cursorY + Math.round((rowH - node.h) / 2)
            positions.set(node.id, { ...node, x, y, cx: x + node.w / 2, cy: y + node.h / 2, layer: li, order: k })
            cursorX += node.w + (siblingGapsPerLayer[li][k] ?? 0)
          })
          cursorY += rowH + (layerGaps[li] ?? 0)
        })
      }
      const allNodes = [...positions.values()]
      const minNodeX = Math.min(...allNodes.map(n => n.x))
      const maxNodeX = Math.max(...allNodes.map(n => n.x + n.w))
      const minNodeY = Math.min(...allNodes.map(n => n.y))
      const maxNodeY = Math.max(...allNodes.map(n => n.y + n.h))
      const pairBuckets = new Map()
      rawEdges.forEach((e, idx) => {
        const key = e.from < e.to ? `${e.from}\0${e.to}` : `${e.to}\0${e.from}`
        if (!pairBuckets.has(key)) pairBuckets.set(key, [])
        pairBuckets.get(key).push(idx)
      })
      const outPorts = new Map()
      const inPorts = new Map()
      rawEdges.forEach((e, idx) => {
        const a = positions.get(e.from)
        const b = positions.get(e.to)
        if (!a || !b) return
        const layerDiff = b.layer - a.layer
        if (layerDiff === 1 || layerDiff === -1) {
          const outKey = `${e.from}:${layerDiff > 0 ? 'fwd' : 'bwd'}`
          const inKey = `${e.to}:${layerDiff > 0 ? 'fwd' : 'bwd'}`
          if (!outPorts.has(outKey)) outPorts.set(outKey, [])
          if (!inPorts.has(inKey)) inPorts.set(inKey, [])
          outPorts.get(outKey).push({ idx, peerPos: horizontal ? b.cy : b.cx })
          inPorts.get(inKey).push({ idx, peerPos: horizontal ? a.cy : a.cx })
        }
      })
      for (const list of outPorts.values()) list.sort((u, v) => u.peerPos - v.peerPos)
      for (const list of inPorts.values()) list.sort((u, v) => u.peerPos - v.peerPos)
      const portOffset = (bucket, idx, span) => {
        if (!bucket || bucket.length <= 1) return 0
        const pos = bucket.findIndex(item => item.idx === idx)
        if (pos < 0) return 0
        const maxOffset = Math.min(10, span * 0.24)
        return ((pos / (bucket.length - 1)) - 0.5) * 2 * maxOffset
      }
      let topTrack = 0
      let bottomTrack = 0
      const routedEdges = rawEdges.map((e, idx) => {
        const a = positions.get(e.from)
        const b = positions.get(e.to)
        if (!a || !b) return null
        const pairKey = e.from < e.to ? `${e.from}\0${e.to}` : `${e.to}\0${e.from}`
        const bucket = pairBuckets.get(pairKey) ?? [idx]
        const pairPos = bucket.indexOf(idx)
        const spread = bucket.length > 1 ? pairPos - (bucket.length - 1) / 2 : 0
        const layerDiff = b.layer - a.layer
        let p0
        let p1
        let p2
        let p3
        if (e.from === e.to) {
          const loop = 46 + Math.abs(spread) * 24 + (e.labelH > 0 ? e.labelH : 0)
          p0 = { x: a.cx - 14, y: a.y }
          p1 = { x: a.cx - 34, y: a.y - loop }
          p2 = { x: a.cx + 34, y: a.y - loop }
          p3 = { x: a.cx + 14, y: a.y - 4 }
        } else if (layerDiff === 0) {
          const orderDiff = b.order - a.order
          if (horizontal) {
            if (Math.abs(orderDiff) === 1) {
              const down = orderDiff > 0
              const xOff = spread * 24
              p0 = { x: a.cx + xOff, y: down ? a.y + a.h : a.y }
              p3 = { x: b.cx + xOff, y: down ? b.y - 4 : b.y + b.h + 4 }
              const bend = spread * 22
              p1 = { x: p0.x + bend, y: (p0.y + p3.y) / 2 }
              p2 = { x: p3.x + bend, y: (p0.y + p3.y) / 2 }
            } else {
              const sideX = maxNodeX + 34 + (bottomTrack++) * 34
              p0 = { x: a.x + a.w, y: a.cy }
              p3 = { x: b.x + b.w + 4, y: b.cy }
              p1 = { x: sideX, y: a.cy }
              p2 = { x: sideX, y: b.cy }
            }
          } else if (Math.abs(orderDiff) === 1) {
            const right = orderDiff > 0
            const yOff = spread * 18
            p0 = { x: right ? a.x + a.w : a.x, y: a.cy + yOff }
            p3 = { x: right ? b.x - 4 : b.x + b.w + 4, y: b.cy + yOff }
            const bend = spread * 20
            p1 = { x: (p0.x + p3.x) / 2, y: p0.y + bend }
            p2 = { x: (p0.x + p3.x) / 2, y: p3.y + bend }
          } else {
            const sideY = maxNodeY + 34 + (bottomTrack++) * 34
            p0 = { x: a.cx, y: a.y + a.h }
            p3 = { x: b.cx, y: b.y + b.h + 4 }
            p1 = { x: a.cx, y: sideY }
            p2 = { x: b.cx, y: sideY }
          }
        } else if (Math.abs(layerDiff) === 1 && (layerDiff > 0 || bucket.length > 1)) {
          const forward = layerDiff > 0
          const outOff = portOffset(outPorts.get(`${e.from}:${forward ? 'fwd' : 'bwd'}`), idx, horizontal ? a.h : a.w)
          const inOff = portOffset(inPorts.get(`${e.to}:${forward ? 'fwd' : 'bwd'}`), idx, horizontal ? b.h : b.w)
          const bow = spread * Math.max(26, (horizontal ? e.labelH : e.labelW * 0.45) + 14)
          if (horizontal) {
            const x1 = forward ? a.x + a.w : a.x
            const x2 = forward ? b.x - 4 : b.x + b.w + 4
            const y1 = a.cy + outOff + spread * 6
            const y2 = b.cy + inOff + spread * 6
            const mx = (x1 + x2) / 2
            p0 = { x: x1, y: y1 }
            p1 = { x: mx, y: y1 + bow }
            p2 = { x: mx, y: y2 + bow }
            p3 = { x: x2, y: y2 }
          } else {
            const x1 = a.cx + outOff + spread * 8
            const x2 = b.cx + inOff + spread * 8
            const y1 = forward ? a.y + a.h : a.y
            const y2 = forward ? b.y - 4 : b.y + b.h + 4
            const my = (y1 + y2) / 2
            p0 = { x: x1, y: y1 }
            p1 = { x: x1 + bow, y: my }
            p2 = { x: x2 + bow, y: my }
            p3 = { x: x2, y: y2 }
          }
        } else {
          const forward = layerDiff > 0
          const straightX1 = horizontal ? (forward ? a.x + a.w : a.x) : a.cx
          const straightY1 = horizontal ? a.cy : (forward ? a.y + a.h : a.y)
          const straightX2 = horizontal ? (forward ? b.x - 4 : b.x + b.w + 4) : b.cx
          const straightY2 = horizontal ? b.cy : (forward ? b.y - 4 : b.y + b.h + 4)
          const blocked = !forward || allNodes.some(n => n.id !== a.id && n.id !== b.id && segmentIntersectsRect(straightX1, straightY1, straightX2, straightY2, n, 10))
          if (!blocked) {
            const mx = (straightX1 + straightX2) / 2
            const my = (straightY1 + straightY2) / 2
            p0 = { x: straightX1, y: straightY1 }
            p1 = horizontal ? { x: mx, y: straightY1 } : { x: straightX1, y: my }
            p2 = horizontal ? { x: mx, y: straightY2 } : { x: straightX2, y: my }
            p3 = { x: straightX2, y: straightY2 }
          } else {
            const useTop = forward ? topTrack <= bottomTrack : false
            const trackStep = (e.labelH > 0 ? e.labelH : 20) + 24
            if (horizontal) {
              const track = useTop ? topTrack++ : bottomTrack++
              const laneY = useTop ? minNodeY - 30 - track * trackStep : maxNodeY + 30 + track * trackStep
              p0 = { x: a.cx, y: useTop ? a.y : a.y + a.h }
              p3 = { x: b.cx, y: useTop ? b.y - 4 : b.y + b.h + 4 }
              p1 = { x: a.cx, y: laneY }
              p2 = { x: b.cx, y: laneY }
            } else {
              const track = useTop ? topTrack++ : bottomTrack++
              const laneX = useTop
                ? minNodeX - 34 - track * (Math.max(44, e.labelW * 0.55) + 18)
                : maxNodeX + 34 + track * (Math.max(44, e.labelW * 0.55) + 18)
              p0 = { x: useTop ? a.x : a.x + a.w, y: a.cy }
              p3 = { x: useTop ? b.x - 4 : b.x + b.w + 4, y: b.cy }
              p1 = { x: laneX, y: a.cy }
              p2 = { x: laneX, y: b.cy }
            }
          }
        }
        return { ...e, isCrossing: crossingEdgeIndices.has(idx), p0, p1, p2, p3, labelBox: null }
      }).filter(Boolean)
      const nodeObstacles = allNodes.map(n => ({ x: n.x - 6, y: n.y - 6, w: n.w + 12, h: n.h + 12 }))
      const placedLabels = []
      const labeledIndices = routedEdges
        .map((e, idx) => ({ idx, len: Math.hypot(e.p3.x - e.p0.x, e.p3.y - e.p0.y), has: e.labelW > 0, crossing: e.isCrossing }))
        .filter(item => item.has)
        .toSorted((u, v) => Number(u.crossing) - Number(v.crossing) || u.len - v.len)
      const defaultTSteps = [0.5, 0.4, 0.6, 0.32, 0.68, 0.24, 0.76]
      const crossingTSteps = [0.34, 0.66, 0.28, 0.72, 0.5, 0.42, 0.58]
      const perpSteps = [0, -1, 1, -2, 2, -3, 3]
      for (const { idx } of labeledIndices) {
        const edge = routedEdges[idx]
        const lw = edge.labelW
        const lh = edge.labelH
        const tSteps = edge.isCrossing ? crossingTSteps : defaultTSteps
        const ideal = cubicPoint(edge.p0, edge.p1, edge.p2, edge.p3, edge.isCrossing ? 0.34 : 0.5)
        let best = null
        const evalCandidate = (cx, cy, penalty) => {
          const rect = { x: cx - lw / 2, y: cy - lh / 2, w: lw, h: lh }
          let overlap = 0
          for (const obs of nodeObstacles) overlap += rectOverlapArea(rect, obs, 0) * 4
          for (const prev of placedLabels) overlap += rectOverlapArea(rect, prev, 6) * 3
          const score = overlap * 1000 + penalty
          if (!best || score < best.score) best = { score, overlap, rect, cx, cy }
          return overlap === 0
        }
        for (const t of tSteps) {
          const pt = cubicPoint(edge.p0, edge.p1, edge.p2, edge.p3, t)
          const ptA = cubicPoint(edge.p0, edge.p1, edge.p2, edge.p3, Math.max(0.02, t - 0.04))
          const ptB = cubicPoint(edge.p0, edge.p1, edge.p2, edge.p3, Math.min(0.98, t + 0.04))
          const dx = ptB.x - ptA.x
          const dy = ptB.y - ptA.y
          const mag = Math.hypot(dx, dy) || 1
          const nx = -dy / mag
          const ny = dx / mag
          const stepDist = Math.max(14, Math.min(lw, lh) * 0.72)
          for (const pStep of perpSteps) {
            const cx = pt.x + nx * pStep * stepDist
            const cy = pt.y + ny * pStep * stepDist
            const drift = Math.hypot(cx - ideal.x, cy - ideal.y) + Math.abs(pStep) * 12 + Math.abs(t - 0.5) * 35
            const clear = evalCandidate(cx, cy, drift)
            if (clear && pStep === 0 && t === tSteps[0]) break
          }
          if (best && best.overlap === 0 && t === tSteps[0]) break
        }
        if (best && best.overlap > 0) {
          const mid = cubicPoint(edge.p0, edge.p1, edge.p2, edge.p3, 0.5)
          for (let ring = 1; ring <= 6 && best.overlap > 0; ring += 1) {
            const rY = ring * (lh + 6)
            const rX = ring * (lw * 0.5 + 8)
            for (const [ox, oy] of [[0, -rY], [0, rY], [-rX, 0], [rX, 0], [-rX, -rY], [rX, -rY], [-rX, rY], [rX, rY]]) {
              evalCandidate(mid.x + ox, mid.y + oy, 120 + Math.hypot(ox, oy))
            }
          }
        }
        if (best) {
          placedLabels.push(best.rect)
          edge.labelBox = { x: best.rect.x, y: best.rect.y, w: lw, h: lh, cx: best.cx, cy: best.cy, lines: edge.labelLines }
        }
      }
      let minX = minNodeX
      let minY = minNodeY
      let maxX = maxNodeX
      let maxY = maxNodeY
      for (const edge of routedEdges) {
        for (let s = 0; s <= 12; s += 1) {
          const pt = cubicPoint(edge.p0, edge.p1, edge.p2, edge.p3, s / 12)
          minX = Math.min(minX, pt.x - 6)
          minY = Math.min(minY, pt.y - 6)
          maxX = Math.max(maxX, pt.x + 6)
          maxY = Math.max(maxY, pt.y + 6)
        }
        if (edge.labelBox) {
          minX = Math.min(minX, edge.labelBox.x)
          minY = Math.min(minY, edge.labelBox.y)
          maxX = Math.max(maxX, edge.labelBox.x + edge.labelBox.w)
          maxY = Math.max(maxY, edge.labelBox.y + edge.labelBox.h)
        }
      }
      const shiftX = Math.round(pad - minX)
      const shiftY = Math.round(pad - minY)
      if (shiftX !== 0 || shiftY !== 0) {
        for (const node of positions.values()) {
          node.x += shiftX
          node.y += shiftY
          node.cx += shiftX
          node.cy += shiftY
        }
        for (const edge of routedEdges) {
          for (const p of [edge.p0, edge.p1, edge.p2, edge.p3]) {
            p.x += shiftX
            p.y += shiftY
          }
          if (edge.labelBox) {
            edge.labelBox.x += shiftX
            edge.labelBox.y += shiftY
            edge.labelBox.cx += shiftX
            edge.labelBox.cy += shiftY
          }
        }
      }
      const edges = routedEdges.map(edge => ({
        from: edge.from,
        to: edge.to,
        label: edge.label,
        style: edge.style,
        pathD: `M ${edge.p0.x.toFixed(1)} ${edge.p0.y.toFixed(1)} C ${edge.p1.x.toFixed(1)} ${edge.p1.y.toFixed(1)}, ${edge.p2.x.toFixed(1)} ${edge.p2.y.toFixed(1)}, ${edge.p3.x.toFixed(1)} ${edge.p3.y.toFixed(1)}`,
        labelBox: edge.labelBox,
      }))
      return {
        horizontal,
        positions,
        edges,
        width: Math.max(120, Math.ceil(maxX - minX + pad * 2)),
        height: Math.max(90, Math.ceil(maxY - minY + pad * 2)),
      }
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
        ? spec.items.filter(it => it && typeof it.label === 'string' && (typeof it.value === 'number' ? Number.isFinite(it.value) : (typeof it.value === 'string' && it.value.trim() !== '' && Number.isFinite(Number(it.value)))))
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
      const [actualSize, setActualSize] = React.useState(false)
      const parsed = React.useMemo(() => parseSimpleMermaidFlow(code), [code])
      const markerId = React.useId()
      const align = useMermaidAlign()
      const canToggleScale = Boolean(parsed && parsed.width > 640)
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
      return h('figure', { className: 'mmp-vis', 'data-chart-summary': summaryAttr, 'data-mermaid-align': align },
        h('figcaption', { className: 'mmp-vis-bar' },
          h('span', { className: 'mmp-vis-title' }, 'Mermaid'),
          h('div', { className: 'mmp-vis-acts' },
            h('div', { className: 'mmp-align-grp', role: 'group', 'aria-label': t('mermaidAlignLabel') },
              MERMAID_ALIGN_PRESETS.map(p => {
                const active = align === p.id
                const btn = h('button', {
                  ...(Tooltip ? {} : { key: p.id }),
                  type: 'button',
                  className: `mmp-align-btn${active ? ' is-active' : ''}`,
                  'aria-label': t(p.key),
                  'aria-pressed': active,
                  onClick: () => setMermaidAlignPreference(p.id),
                }, h(IconTool, { kind: p.icon, size: 13 }))
                return Tooltip ? h(Tooltip, { key: p.id, label: t(p.key), side: 'top', portal: true, delayMs: 300 }, btn) : btn
              })),
            canToggleScale ? h(Button, {
              size: 'sm', variant: 'ghost',
              'aria-pressed': actualSize,
              onClick: () => setActualSize(v => !v),
            }, t(actualSize ? 'mermaidFit' : 'mermaidActual')) : null,
            h(Button, {
              size: 'sm', variant: 'ghost', icon: h(IconCodeOutlineRegular, { size: 13 }),
              onClick: () => setShowSource(true),
            }, t('chartSource')))),
        h('div', { className: `mmp-svg-scroll${actualSize ? ' is-actual' : ''}` },
          h('svg', {
            viewBox: `0 0 ${parsed.width} ${parsed.height}`,
            width: parsed.width,
            height: parsed.height,
            className: `mmp-mermaid-svg is-align-${align}${actualSize ? ' is-actual' : ''}`,
            role: 'img',
            'aria-label': 'Mermaid diagram',
          },
          h('defs', null,
            h('marker', { id: markerId, viewBox: '0 0 10 10', refX: 8, refY: 5, markerWidth: 6.5, markerHeight: 6.5, orient: 'auto-start-reverse' },
              h('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: 'var(--dsw-alias-label-tertiary)' }))),
          parsed.edges.map((e, i) => h('path', {
            key: `e-${i}`,
            d: e.pathD,
            fill: 'none',
            stroke: 'var(--dsw-alias-label-tertiary)',
            strokeWidth: e.style === 'thick' ? 2.2 : 1.5,
            strokeDasharray: e.style === 'dotted' ? '5 4' : undefined,
            markerEnd: `url(#${markerId})`,
          })),
          [...parsed.positions.values()].map(node => {
            const lineY0 = node.cy - ((node.lines.length - 1) * 17) / 2 + 4.2
            return h('g', { key: node.id },
              h('rect', {
                x: node.x, y: node.y, width: node.w, height: node.h,
                rx: node.shape === 'round' ? 20 : 10,
                fill: 'var(--dsw-alias-bg-base)',
                stroke: node.shape === 'diamond' ? 'var(--dsw-alias-state-warn-primary)' : 'var(--dsw-alias-border-l2)',
                strokeWidth: 1.35,
              }),
              node.lines.length > 1
                ? h('text', { x: node.cx, y: lineY0, textAnchor: 'middle', className: 'mmp-svg-node' },
                  node.lines.map((line, li) => h('tspan', { key: li, x: node.cx, dy: li === 0 ? 0 : 17 }, line)))
                : h('text', { x: node.cx, y: lineY0, textAnchor: 'middle', className: 'mmp-svg-node' }, node.lines[0]))
          }),
          parsed.edges.map((e, i) => {
            const box = e.labelBox
            if (!box) return null
            const textY0 = box.cy - ((box.lines.length - 1) * 14) / 2 + 3.7
            return h('g', { key: `el-${i}` },
              h('rect', {
                x: box.x, y: box.y, width: box.w, height: box.h, rx: 6,
                fill: 'var(--dsw-alias-bg-layer-1)',
              }),
              box.lines.length > 1
                ? h('text', { x: box.cx, y: textY0, textAnchor: 'middle', className: 'mmp-svg-edge-lbl' },
                  box.lines.map((line, li) => h('tspan', { key: li, x: box.cx, dy: li === 0 ? 0 : 14 }, line)))
                : h('text', { x: box.cx, y: textY0, textAnchor: 'middle', className: 'mmp-svg-edge-lbl' }, box.lines[0]))
          }))))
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

    function stripLeadingH1(markdown, title = '') {
      const src = String(markdown ?? '').replace(/\r\n?/g, '\n')
      const match = /^(?:[ \t]*\n)* {0,3}#[ \t]+([^\n]+)(?:\n|$)/.exec(src)
      if (!match) return src
      const heading = match[1].trim()
      return heading === title || heading.replace(/\*\*/g, '') === title
        ? src.slice(match[0].length)
        : src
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

    function computeQuadrant(region) {
      const cx = region.x + region.w / 2
      const cy = region.y + region.h / 2
      const col = cx < 1 / 3 ? 'left' : (cx > 2 / 3 ? 'right' : 'center')
      const row = cy < 1 / 3 ? 'top' : (cy > 2 / 3 ? 'bottom' : 'middle')
      return row === 'middle' && col === 'center' ? 'center' : `${row}-${col}`
    }

    function extractImagePathFromSrc(rawSrc) {
      if (typeof rawSrc !== 'string') return ''
      const trimmed = rawSrc.trim()
      if (!trimmed || /^(?:data|blob):/i.test(trimmed)) return ''
      const base = typeof document !== 'undefined' && document.baseURI ? document.baseURI : 'http://localhost/'
      try {
        const u = new URL(trimmed, base)
        if (u.pathname.endsWith('/memorial/asset') || u.pathname.endsWith('/api/file')) {
          return (u.searchParams.get('path') || '').trim().slice(0, 512)
        }
        if (u.protocol === 'http:' || u.protocol === 'https:') {
          return u.href.slice(0, 512)
        }
      } catch {}
      return trimmed.slice(0, 512)
    }

    function formatImageRegion(t, imageAnchor) {
      if (!imageAnchor?.region) return ''
      const pct = n => Math.round(Math.min(1, Math.max(0, Number(n) || 0)) * 100)
      const qKey = QUADRANT_KEYS[imageAnchor.quadrant] || 'quadCenter'
      return tf(t, 'imageRegionLabel', {
        quad: t(qKey),
        x1: pct(imageAnchor.region.x),
        x2: pct(imageAnchor.region.x + imageAnchor.region.w),
        y1: pct(imageAnchor.region.y),
        y2: pct(imageAnchor.region.y + imageAnchor.region.h),
      })
    }

    function extractSpatialAnchor(paperEl, box) {
      if (!paperEl || typeof paperEl.getBoundingClientRect !== 'function') {
        return { quote: '', targetLabel: 'Document', imageAnchor: null }
      }
      const pRect = paperEl.getBoundingClientRect()
      const left = pRect.left + box.x * pRect.width
      const right = pRect.left + (box.x + Math.max(box.w, 0.04)) * pRect.width
      const top = pRect.top + box.y
      const bottom = pRect.top + box.y + Math.max(box.h, 24)
      const candidates = paperEl.querySelectorAll('[data-chart-summary], [data-asset-label], .mmp-md-seg img, .mmp-asset-card img, h1, h2, h3, h4, p, li, tr, blockquote, pre')
      const hits = []
      let heading = ''
      let bestImgArea = 0
      let imageAnchor = null
      for (const el of candidates) {
        const r = el.getBoundingClientRect()
        if (r.width === 0 || r.height === 0) continue
        if (r.bottom < top - 8) {
          if (/^H[1-4]$/.test(el.tagName)) heading = (el.textContent || '').trim().slice(0, 60)
          continue
        }
        if (r.top > bottom + 8) continue
        if (r.right < left - 12 || r.left > right + 12) continue
        if (el.tagName === 'IMG') {
          const ix1 = Math.max(r.left, left)
          const iy1 = Math.max(r.top, top)
          const ix2 = Math.min(r.right, right)
          const iy2 = Math.min(r.bottom, bottom)
          const area = ix2 > ix1 && iy2 > iy1 ? (ix2 - ix1) * (iy2 - iy1) : 1
          if (area > bestImgArea) {
            const imgPath = extractImagePathFromSrc(el.getAttribute('src') || el.currentSrc || el.src || '')
            if (imgPath) {
              bestImgArea = area
              const rx = Math.max(0, Math.min(0.995, (ix1 - r.left) / r.width))
              const ry = Math.max(0, Math.min(0.995, (iy1 - r.top) / r.height))
              const rw = Math.max(0.005, Math.min(1 - rx, Math.max(0, ix2 - ix1) / r.width))
              const rh = Math.max(0.005, Math.min(1 - ry, Math.max(0, iy2 - iy1) / r.height))
              const round3 = v => Math.round(v * 1000) / 1000
              const region = { x: round3(rx), y: round3(ry), w: round3(rw), h: round3(rh) }
              const alt = (el.getAttribute('alt') || '').replace(/\s+/g, ' ').trim().slice(0, 200)
              imageAnchor = {
                path: imgPath,
                ...(alt ? { alt } : {}),
                region,
                quadrant: computeQuadrant(region),
              }
            }
          }
        }
        if (hits.join(' ').length < 240) {
          const txt = (
            el.getAttribute('data-chart-summary')
            || el.getAttribute('data-asset-label')
            || (el.tagName === 'IMG' ? (el.getAttribute('alt') || 'Image') : el.textContent)
            || ''
          ).replace(/\s+/g, ' ').trim()
          if (txt && !hits.includes(txt)) hits.push(txt)
        }
      }
      const quote = hits.join(' · ').slice(0, 320)
      return {
        quote,
        targetLabel: heading || (quote ? quote.slice(0, 42) : 'Canvas mark'),
        imageAnchor,
      }
    }

    function captureAnnotatedSnapshots(paperEl, anns, paperWidth) {
      if (!paperEl || !Array.isArray(anns) || anns.length === 0 || paperWidth <= 0) return []
      if (typeof document === 'undefined' || typeof paperEl.getBoundingClientRect !== 'function') return []
      const imgAnns = anns.filter(a => a?.shape && a?.imageAnchor?.path)
      if (imgAnns.length === 0) return []
      const pRect = paperEl.getBoundingClientRect()
      const imgEls = [...paperEl.querySelectorAll('.mmp-md-seg img, .mmp-asset-card img')]
        .map(el => {
          const r = el.getBoundingClientRect()
          const path = extractImagePathFromSrc(el.getAttribute('src') || el.currentSrc || el.src || '')
          if (!path || !el.complete || !el.naturalWidth || !el.naturalHeight || r.width < 16 || r.height < 16) return null
          return {
            el,
            path,
            left: r.left - pRect.left,
            top: r.top - pRect.top,
            width: r.width,
            height: r.height,
          }
        })
        .filter(Boolean)
      if (imgEls.length === 0) return []

      const groups = new Map()
      for (const ann of imgAnns) {
        const matches = imgEls.filter(item => item.path === ann.imageAnchor.path)
        if (matches.length === 0) continue
        let best = matches[0]
        if (matches.length > 1) {
          const b = shapeBounds(ann.shape, paperWidth)
          let bestOverlap = -1
          for (const cand of matches) {
            const ox = Math.max(0, Math.min(b.x + b.w, cand.left + cand.width) - Math.max(b.x, cand.left))
            const oy = Math.max(0, Math.min(b.y + b.h, cand.top + cand.height) - Math.max(b.y, cand.top))
            const ov = ox * oy
            if (ov > bestOverlap) { bestOverlap = ov; best = cand }
          }
        }
        const existing = groups.get(best.el)
        if (existing) existing.anns.push(ann)
        else groups.set(best.el, { info: best, anns: [ann] })
      }

      const snapshots = []
      const MAX_SNAPS = 3
      const MAX_EDGE = 1280
      const MAX_PNG_B64 = 1_200_000
      for (const group of groups.values()) {
        if (snapshots.length >= MAX_SNAPS) break
        const { info, anns: list } = group
        try {
          const natW = info.el.naturalWidth
          const natH = info.el.naturalHeight
          const baseW = Math.max(natW, Math.round(info.width))
          const baseH = Math.max(1, Math.round(baseW * (natH / natW)))
          const scale = Math.min(1, MAX_EDGE / Math.max(baseW, baseH))
          const cw = Math.max(32, Math.round(baseW * scale))
          const ch = Math.max(32, Math.round(baseH * scale))
          const canvas = document.createElement('canvas')
          canvas.width = cw
          canvas.height = ch
          const ctx2d = canvas.getContext?.('2d')
          if (!ctx2d) continue
          ctx2d.fillStyle = '#ffffff'
          ctx2d.fillRect(0, 0, cw, ch)
          ctx2d.drawImage(info.el, 0, 0, cw, ch)

          const tx = px => ((px - info.left) / info.width) * cw
          const ty = py => ((py - info.top) / info.height) * ch
          const strokeW = Math.max(2.5, Math.round(Math.max(cw, ch) / 260))

          for (const ann of list) {
            const shp = ann.shape
            const hex = COLOR_HEX[shp.color] || COLOR_HEX.vermilion
            ctx2d.save()
            ctx2d.strokeStyle = hex
            ctx2d.fillStyle = hex
            ctx2d.lineWidth = strokeW
            ctx2d.lineCap = 'round'
            ctx2d.lineJoin = 'round'

            if (shp.kind === 'freehand' && Array.isArray(shp.points) && shp.points.length >= 2) {
              ctx2d.beginPath()
              ctx2d.moveTo(tx(shp.points[0][0] * paperWidth), ty(shp.points[0][1]))
              for (let i = 1; i < shp.points.length; i += 1) {
                ctx2d.lineTo(tx(shp.points[i][0] * paperWidth), ty(shp.points[i][1]))
              }
              ctx2d.stroke()
            } else if (shp.kind === 'rect') {
              const rx = tx(shp.x * paperWidth)
              const ry = ty(shp.y)
              const rw = ((shp.w || 0) * paperWidth / info.width) * cw
              const rh = ((shp.h || 0) / info.height) * ch
              ctx2d.save()
              ctx2d.globalAlpha = 0.1
              ctx2d.fillRect(rx, ry, rw, rh)
              ctx2d.restore()
              ctx2d.strokeRect(rx, ry, rw, rh)
            } else if (shp.kind === 'ellipse') {
              const rx = tx(shp.x * paperWidth)
              const ry = ty(shp.y)
              const rw = ((shp.w || 0) * paperWidth / info.width) * cw
              const rh = ((shp.h || 0) / info.height) * ch
              ctx2d.beginPath()
              ctx2d.ellipse(rx + rw / 2, ry + rh / 2, Math.max(2, rw / 2), Math.max(2, rh / 2), 0, 0, Math.PI * 2)
              ctx2d.save()
              ctx2d.globalAlpha = 0.1
              ctx2d.fill()
              ctx2d.restore()
              ctx2d.stroke()
            } else if (shp.kind === 'arrow' && Array.isArray(shp.points) && shp.points.length >= 2) {
              const x1 = tx(shp.points[0][0] * paperWidth)
              const y1 = ty(shp.points[0][1])
              const x2 = tx(shp.points[1][0] * paperWidth)
              const y2 = ty(shp.points[1][1])
              ctx2d.beginPath()
              ctx2d.moveTo(x1, y1)
              ctx2d.lineTo(x2, y2)
              ctx2d.stroke()
              const angle = Math.atan2(y2 - y1, x2 - x1)
              const head = Math.max(10, strokeW * 3.5)
              ctx2d.beginPath()
              ctx2d.moveTo(x2, y2)
              ctx2d.lineTo(x2 - head * Math.cos(angle - Math.PI / 6), y2 - head * Math.sin(angle - Math.PI / 6))
              ctx2d.lineTo(x2 - head * Math.cos(angle + Math.PI / 6), y2 - head * Math.sin(angle + Math.PI / 6))
              ctx2d.closePath()
              ctx2d.fill()
            } else if (shp.kind === 'pin') {
              const cx = tx(shp.x * paperWidth)
              const cy = ty(shp.y)
              const rad = Math.max(8, strokeW * 2.8)
              ctx2d.beginPath()
              ctx2d.arc(cx, cy, rad, 0, Math.PI * 2)
              ctx2d.save()
              ctx2d.globalAlpha = 0.18
              ctx2d.fill()
              ctx2d.restore()
              ctx2d.stroke()
              ctx2d.beginPath()
              ctx2d.arc(cx, cy, Math.max(3, strokeW), 0, Math.PI * 2)
              ctx2d.fill()
            }

            const b = shapeBounds(shp, paperWidth)
            const label = String(ann.shortId || 'Z')
            const fontSize = Math.max(12, Math.round(Math.max(cw, ch) / 48))
            ctx2d.font = `700 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, sans-serif`
            const textW = ctx2d.measureText(label).width
            const padX = Math.round(fontSize * 0.45)
            const badgeW = Math.round(textW + padX * 2)
            const badgeH = Math.round(fontSize * 1.45)
            const bx = Math.max(4, Math.min(cw - badgeW - 4, tx(b.x)))
            const by = Math.max(4, Math.min(ch - badgeH - 4, ty(b.y) - badgeH - 4))
            const rad = Math.min(badgeH / 2, 8)
            ctx2d.beginPath()
            ctx2d.moveTo(bx + rad, by)
            ctx2d.lineTo(bx + badgeW - rad, by)
            ctx2d.quadraticCurveTo(bx + badgeW, by, bx + badgeW, by + rad)
            ctx2d.lineTo(bx + badgeW, by + badgeH - rad)
            ctx2d.quadraticCurveTo(bx + badgeW, by + badgeH, bx + badgeW - rad, by + badgeH)
            ctx2d.lineTo(bx + rad, by + badgeH)
            ctx2d.quadraticCurveTo(bx, by + badgeH, bx, by + badgeH - rad)
            ctx2d.lineTo(bx, by + rad)
            ctx2d.quadraticCurveTo(bx, by, bx + rad, by)
            ctx2d.closePath()
            ctx2d.fillStyle = hex
            ctx2d.fill()
            ctx2d.fillStyle = '#ffffff'
            ctx2d.textBaseline = 'middle'
            ctx2d.fillText(label, bx + padX, by + badgeH / 2 + 0.5)
            ctx2d.restore()
          }

          let mediaType = 'image/png'
          let dataUrl = canvas.toDataURL('image/png')
          let b64 = dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : ''
          if (!b64 || b64.length > MAX_PNG_B64) {
            mediaType = 'image/jpeg'
            dataUrl = canvas.toDataURL('image/jpeg', 0.85)
            b64 = dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : ''
          }
          if (!b64) continue
          const rawBase = info.path.split(/[\\/]/).pop()?.replace(/\.[^.]+$/, '') || 'image'
          const ext = mediaType === 'image/jpeg' ? 'jpg' : 'png'
          snapshots.push({
            mediaType,
            data: b64,
            name: `${rawBase.slice(0, 48)}-annotated.${ext}`,
            annotationShortIds: list.map(a => a.shortId).filter(Boolean),
          })
        } catch {}
      }
      return snapshots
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
      if (kind === 'share') return h('svg', common, h('path', { d: 'M8 10V2.6M5.2 5.2L8 2.4l2.8 2.8M3 9.8v2.4A1.3 1.3 0 0 0 4.3 13.5h7.4A1.3 1.3 0 0 0 13 12.2V9.8' }))
      if (kind === 'download') return h('svg', common, h('path', { d: 'M8 2.6v7.6M5.2 7.6L8 10.4l2.8-2.8M3 12.8h10' }))
      if (kind === 'html') return h('svg', common, h('path', { d: 'M5.5 4.8L2.5 8l3 3.2M10.5 4.8L13.5 8l-3 3.2M8.8 3.6l-1.6 8.8' }))
      if (kind === 'printer') return h('svg', common, h('path', { d: 'M4.5 6V2.8h7V6M4.5 11.2H3.2A1.2 1.2 0 0 1 2 10V7.2A1.2 1.2 0 0 1 3.2 6h9.6A1.2 1.2 0 0 1 14 7.2V10a1.2 1.2 0 0 1-1.2 1.2h-1.3' }), h('rect', { x: 4.5, y: 9.2, width: 7, height: 4.2, rx: 0.8 }))
      if (kind === 'group') return h('svg', common, h('rect', { x: 2.2, y: 2.5, width: 11.6, height: 4.5, rx: 1.2 }), h('rect', { x: 2.2, y: 9, width: 11.6, height: 4.5, rx: 1.2 }), h('path', { d: 'M5 4.75h6M5 11.25h4' }))
      if (kind === 'align-left') return h('svg', common, h('path', { d: 'M2.5 4h11M2.5 8h7.5M2.5 12h9.5' }))
      if (kind === 'align-center') return h('svg', common, h('path', { d: 'M2.5 4h11M4.25 8h7.5M3.25 12h9.5' }))
      if (kind === 'align-right') return h('svg', common, h('path', { d: 'M2.5 4h11M6 8h7.5M4 12h9.5' }))
      if (kind === 'lock') return h('svg', common, h('rect', { x: 3.2, y: 7.2, width: 9.6, height: 6.4, rx: 1.5 }), h('path', { d: 'M5.2 7.2V5.3a2.8 2.8 0 0 1 5.6 0v1.9' }))
      if (kind === 'unlock') return h('svg', common, h('rect', { x: 3.2, y: 7.2, width: 9.6, height: 6.4, rx: 1.5 }), h('path', { d: 'M5.2 7.2V5.3a2.8 2.8 0 0 1 5.2-1.4' }))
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

    const reviewStamp = (m, version = m.currentVersion) => ({
      expectedVersion: version,
      expectedRev: m.rev,
      expectedBoardUpdatedAt: m.board?.updatedAt ?? 0,
    })
    const sessionLabel = (m, t) => m.sessionTitle?.trim() || tf(t, 'unavailableSession', {
      id: m.sessionId.replace(/^session-/, '').slice(-6),
    })
    const stageLabels = {
      Todo: 'stageTodo', 'In Progress': 'stageProgress', 'Needs Me': 'stageNeedsMe',
      Review: 'stageReview', Done: 'stageDone', Cancelled: 'stageCancelled', Canceled: 'stageCancelled',
    }
    function taskStage(name, t) {
      return Object.hasOwn(stageLabels, name) ? t(stageLabels[name]) : name
    }

    function sourceHop(source) {
      if (!source?.panelId) return null
      const target = { ...source.target }
      delete target.source
      return { panelId: source.panelId, target }
    }

    function createMemorialViews({ ctx, store, IconMemorial, useSlice, shallowEq }) {
      const panelNav = () => globalThis[Symbol.for('dsh-plugins.panel-nav.v1')]
      function SourceButton({ source, t, onError }) {
        if (!source?.panelId) return null
        const chat = source.panelId === 'chat'
        const back = () => {
          try {
            if (chat && source.target?.sessionId) {
              if (store.openSession(source.target.sessionId, 'chat')) return
            } else if (panelNav()?.navigate?.(source.panelId, source.target)?.handled) return
          } catch {}
          onError(t('navUnavailable'))
        }
        return h(Button, { size: 'sm', variant: 'ghost', onClick: back },
          t(chat ? 'sourceChat' : source.panelId === 'task-board' ? 'sourceTask' : 'sourceBack'))
      }
      function TargetNotice({ snap, onRetry, onList, t }) {
        const [error, setError] = React.useState('')
        const busy = snap.loading || (!snap.loaded && !snap.error)
        return h('div', { className: 'mmp-empty-state', role: 'status' },
          h('h3', { className: 'mmp-empty-title' }, t(busy ? 'locating' : 'missing')),
          (error || snap.error) ? h('p', null, error || snap.error) : null,
          h('div', { className: 'mmp-row' },
            h(SourceButton, { source: snap.focusTarget?.source, t, onError: setError }),
            !busy ? h(Button, { size: 'sm', variant: 'outline', onClick: onRetry }, t('retryLoad')) : null,
            h(Button, { size: 'sm', variant: 'outline', onClick: onList }, t('backToList'))))
      }
      function resolveTarget(items, target) {
        const hit = items.find(m => m.id === target.memorialId)
        if (!hit || (target.version && !hit.revisions?.some(r => r.version === target.version))) return null
        return hit
      }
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

      let boardViews = null
      let boardPromise = null
      const initBoard = mod => {
        if (!boardViews) {
          const factory = mod?.createBoardViews ?? mod?.default?.createBoardViews
          if (typeof factory === 'function') boardViews = factory({ ctx, store, shouldIgnoreShortcut })
        }
        return boardViews
      }
      const loadBoard = () => {
        if (boardViews) return Promise.resolve(boardViews)
        if (!boardPromise) {
          boardPromise = require.async('./client.board.js').then(initBoard, err => { boardPromise = null; throw err })
        }
        return boardPromise
      }

      let editorViews = null
      let editorPromise = null
      const initEditor = mod => {
        if (!editorViews) {
          const factory = mod?.createEditorViews ?? mod?.default?.createEditorViews
          if (typeof factory === 'function') editorViews = factory({ ctx, copyToClipboard, resolveMemorialAssetUrl })
        }
        return editorViews
      }
      const loadEditor = () => {
        if (editorViews) return Promise.resolve(editorViews)
        if (!editorPromise) {
          editorPromise = require.async('./client.editor.js').then(initEditor, err => { editorPromise = null; throw err })
        }
        return editorPromise
      }

      let exportTools = null
      let exportPromise = null
      const initExporter = mod => {
        if (!exportTools) {
          const factory = mod?.createExportTools ?? mod?.default?.createExportTools
          if (typeof factory === 'function') exportTools = factory()
          else if (mod && typeof mod.buildExportHtml === 'function') exportTools = mod
        }
        return exportTools
      }
      const loadExporter = () => {
        if (exportTools) return Promise.resolve(exportTools)
        if (!exportPromise) {
          exportPromise = require.async('./client.export.js').then(initExporter, err => { exportPromise = null; throw err })
        }
        return exportPromise
      }

      let diffViews = null
      let diffPromise = null
      const initDiff = mod => {
        if (!diffViews) {
          const factory = mod?.createDiffViews ?? mod?.default?.createDiffViews
          if (typeof factory === 'function') diffViews = factory({ ctx, copyToClipboard, stripLeadingH1 })
        }
        return diffViews
      }
      const loadDiff = () => {
        if (diffViews) return Promise.resolve(diffViews)
        if (!diffPromise) {
          diffPromise = require.async('./client.diff.js').then(initDiff, err => { diffPromise = null; throw err })
        }
        return diffPromise
      }

      function BoardHost({ memorial, onToast, onOpenCanvas, feedback, t }) {
        const [, setReady] = React.useState(0)
        const [err, setErr] = React.useState('')
        const synced = !boardViews && typeof require.syncChunk === 'function' ? initBoard(require.syncChunk('./client.board.js')) : boardViews
        React.useEffect(() => {
          if (synced) return
          let alive = true
          loadBoard().then(() => { if (alive) setReady(n => n + 1) }, e => { if (alive) setErr(e?.message || String(e)) })
          return () => { alive = false }
        }, [synced])
        const Workspace = synced?.BoardWorkspace
        return h('div', { className: 'mmp-board-host' },
          Workspace
            ? h(Workspace, { key: memorial.id, memorial, onToast, onOpenCanvas, feedback })
            : h('div', { className: 'mmp-board-loading' }, err || t('boardLoading')))
      }

      function DiffHost({ memorial, fromVersion, toVersion, paperMaxWidth, isConvView, shellWidth, onChangePair, onExit, onRestoreVersion, onJumpAnnotation, onToast, t }) {
        const [, setReady] = React.useState(0)
        const [err, setErr] = React.useState('')
        const synced = !diffViews && typeof require.syncChunk === 'function' ? initDiff(require.syncChunk('./client.diff.js')) : diffViews
        React.useEffect(() => {
          if (synced) return undefined
          let alive = true
          loadDiff().then(() => { if (alive) setReady(n => n + 1) }, e => { if (alive) setErr(e?.message || String(e)) })
          return () => { alive = false }
        }, [synced])
        const DiffView = synced?.MemorialDiffView
        return h('div', { className: `mmp-diff-host${isConvView ? ' is-conv' : ''}` },
          DiffView
            ? h(DiffView, {
              key: memorial.id,
              memorial,
              fromVersion,
              toVersion,
              paperMaxWidth,
              isConvView,
              shellWidth,
              onChangePair,
              onExit,
              onRestoreVersion,
              onJumpAnnotation,
              onToast,
            })
            : h('div', { className: 'mmp-board-loading' }, err ? h('span', { className: 'mmp-err' }, err) : t('diffLoading')))
      }

      const hasSideChatTab = () => {
        const tabs = ctx.get?.('sidebarRightTabs')
        if (!tabs) return false
        if (typeof tabs.has === 'function') return Boolean(tabs.has('side-chat'))
        if (typeof tabs.list === 'function') return tabs.list().some(item => item?.key === 'side-chat' || item?.id === 'side-chat')
        if (typeof tabs.get === 'function') return Boolean(tabs.get('side-chat'))
        return false
      }

      const hasCanvasTab = () => {
        const tabs = ctx.get?.('sidebarRightTabs')
        return Boolean(
          (tabs && (tabs.has?.('dsh-canvas') || tabs.get?.('dsh-canvas') || tabs.list?.().some(i => i?.key === 'dsh-canvas' || i?.id === 'dsh-canvas')))
          || ctx.slots?.entries?.('sidebar.right.pane.tab')?.some(e => e?.options?.key === 'dsh-canvas'),
        )
      }

      const runInSessionSidebar = (sessionId, run) => {
        const sr = ctx.get?.('sidebarRight') ?? ctx.sidebarRight
        if (!sr || !sessionId || typeof run !== 'function') return false
        const mountedSid = sr.mounted?.getSnapshot?.() || ''
        if (mountedSid === sessionId) {
          try { run(sr); return true } catch {}
        }
        if (typeof store?.openSession === 'function') store.openSession(sessionId, 'chat')
        const tryRun = () => {
          try {
            if (sr.mounted?.getSnapshot?.() === sessionId) { run(sr); return true }
          } catch {}
          return false
        }
        if (tryRun()) return true
        if (typeof sr.mounted?.subscribe === 'function') {
          let done = false
          let timer = null
          const unsub = sr.mounted.subscribe(() => {
            if (done || sr.mounted.getSnapshot?.() !== sessionId) return
            done = true
            if (timer) clearTimeout(timer)
            unsub()
            if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => { tryRun() })
            else tryRun()
          })
          timer = setTimeout(() => { if (!done) { done = true; unsub(); tryRun() } }, 1500)
          return true
        }
        setTimeout(() => { tryRun() }, 80)
        return true
      }

      const openFileInSidebar = (memorial, path) => {
        const addr = fileAddress(memorial?.sessionId, path, memorial?.workspacePath)
        if (!addr) return false
        return runInSessionSidebar(memorial.sessionId, sr => {
          if (typeof sr.openResource === 'function') sr.openResource(addr)
        })
      }

      const openSideChat = memorial => {
        const sid = memorial?.sessionId
        if (!sid) return false
        const sr = ctx.get?.('sidebarRight') ?? ctx.sidebarRight
        const sideChat = typeof window !== 'undefined' ? window.__DSH_SIDE_CHAT__ : null
        const picked = typeof window !== 'undefined' ? window.getSelection?.()?.toString().trim() ?? '' : ''
        if (sr?.mounted?.getSnapshot?.() === sid && sideChat?.canBtw?.(sid) && typeof sideChat.btw === 'function') {
          try { sideChat.btw(sid, picked); return true } catch {}
        }
        return runInSessionSidebar(sid, targetSr => {
          if (typeof targetSr.openTab === 'function') targetSr.openTab('sidechat')
        })
      }

      const openAttachmentInSidebar = (memorial, att, opts = {}) => {
        if (!att) return false
        if (att.kind === 'diff') {
          const addr = diffAddress(memorial?.sessionId, att)
          if (!addr) return false
          return runInSessionSidebar(memorial.sessionId, sr => {
            if (typeof sr.openResource === 'function') sr.openResource(addr)
          })
        }
        if (att.kind === 'canvas' && att.path) {
          const absPath = resolveWorkspaceFilePath(att.path, memorial?.workspacePath)
          const bridge = typeof window !== 'undefined' ? window.__DSH_CANVAS_PREVIEW__ : null
          if (!opts.preferSidebar && typeof opts.onPreviewCanvas === 'function' && bridge?.Sandbox && typeof bridge.fetchDetail === 'function') {
            opts.onPreviewCanvas({
              path: absPath || att.path,
              cwd: memorial?.workspacePath || '',
              title: att.label || att.path,
              sessionId: memorial?.sessionId || '',
            })
            return true
          }
          if (memorial?.sessionId && hasCanvasTab()) {
            return runInSessionSidebar(memorial.sessionId, sr => {
              const optsTab = { params: { path: absPath || att.path } }
              if (typeof sr.openTabIn === 'function') sr.openTabIn(memorial.sessionId, 'dsh-canvas', optsTab)
              else if (typeof sr.openTab === 'function') sr.openTab('dsh-canvas', optsTab)
            })
          }
        }
        if (att.path && memorial?.sessionId) return openFileInSidebar(memorial, att.path)
        return false
      }

      function CanvasPreviewModal({ target, onOpenSidebar, onOpenFile, onToast, onClose, t }) {
        const bridge = typeof window !== 'undefined' ? window.__DSH_CANVAS_PREVIEW__ : null
        const hasBridge = Boolean(bridge?.Sandbox && typeof bridge.fetchDetail === 'function')
        const [loading, setLoading] = React.useState(true)
        const [error, setError] = React.useState('')
        const [detail, setDetail] = React.useState(null)
        const [runtimeErr, setRuntimeErr] = React.useState('')
        const [scheme, setScheme] = React.useState(() => ctx.get?.('theme')?.getTheme?.()?.active ?? 'light')
        React.useEffect(() => {
          if (!hasBridge) return undefined
          const syncTheme = () => setScheme(ctx.get?.('theme')?.getTheme?.()?.active ?? 'light')
          syncTheme()
          return ctx.on?.('theme/change', syncTheme)
        }, [hasBridge])
        const effectiveCwd = (() => {
          if (target.cwd) return target.cwd
          if (target.path && target.path.startsWith('/')) {
            const idx = target.path.indexOf('/.dsh/canvases/')
            if (idx > 0) return target.path.slice(0, idx)
            const slash = target.path.lastIndexOf('/')
            if (slash > 0) return target.path.slice(0, slash)
          }
          return ''
        })()
        React.useEffect(() => {
          if (!hasBridge) return undefined
          let alive = true
          setLoading(true)
          setError('')
          setRuntimeErr('')
          void bridge.fetchDetail({
            ...(effectiveCwd ? { cwd: effectiveCwd } : (target.sessionId ? { sessionId: target.sessionId } : {})),
            path: target.path,
          }).then(
            rec => { if (alive) { setDetail(rec); setLoading(false) } },
            err => { if (alive) { setDetail(null); setError(String(err?.message ?? err ?? t('artifactError'))); setLoading(false) } },
          )
          return () => { alive = false }
        }, [hasBridge, bridge, target.path, effectiveCwd, target.sessionId])
        if (!hasBridge) return null
        const handleCanvasAction = action => {
          if (!action || typeof action !== 'object') return
          if ((action.type === 'openFile' || action.type === 'previewDocument') && typeof action.path === 'string' && typeof onOpenFile === 'function') {
            onClose?.()
            onOpenFile(action.path)
          } else if (action.type === 'showToast' && typeof action.text === 'string') {
            onToast?.(action.text.slice(0, 240), action.tone === 'warning' ? 'error' : 'success')
          } else if (action.type === 'copyText' && typeof action.text === 'string') {
            void copyToClipboard(action.text).then(ok => onToast?.(t(ok ? 'copiedCode' : 'copyFailed'), ok ? 'success' : 'error'))
          } else if (action.type === 'askInChat' && typeof action.prompt === 'string') {
            void copyToClipboard(action.prompt).then(ok => {
              if (!ok) return onToast?.(t('promptFailed'), 'error')
              onToast?.(t('promptCopied'), 'success')
              if (target.sessionId && typeof store?.openSession === 'function') {
                onClose?.()
                store.openSession(target.sessionId, 'chat')
              }
            })
          }
        }
        return h(Modal, {
          open: true,
          onClose,
          title: target.title || detail?.title || detail?.name || t('assetKindCanvas'),
          closeLabel: t('close'),
          className: 'mmp-modal mmp-modal-lg',
          contentClassName: 'mmp-modal-body',
          footer: h(React.Fragment, null,
            typeof onOpenSidebar === 'function' ? h(Button, {
              size: 'sm',
              variant: 'outline',
              icon: h(IconRightUpOutlineRegular, { size: 13 }),
              onClick: () => { onClose?.(); onOpenSidebar(detail?.path || target.path) },
            }, t('openCanvasInSidebar')) : null,
            h(Button, { size: 'sm', variant: 'primary', onClick: onClose }, t('close'))),
        },
        loading ? h('div', { className: 'mmp-caption', role: 'status' }, t('artifactLoading')) : null,
        !loading && error ? h('div', { className: 'mmp-err', role: 'alert' }, error) : null,
        !loading && !error && runtimeErr ? h('div', { className: 'mmp-err', role: 'alert' }, runtimeErr) : null,
        !loading && !error && detail ? h('div', { style: { width: '100%', minHeight: 'min(420px, 52dvh)', height: '62dvh', display: 'flex', flexDirection: 'column' } },
          h(bridge.Sandbox, {
            canvas: detail,
            scheme,
            visible: true,
            queryData: subs => bridge.queryData({
              ...(effectiveCwd ? { cwd: effectiveCwd } : (target.sessionId ? { sessionId: target.sessionId } : {})),
              path: detail.path,
              subscriptions: subs,
            }),
            onAction: handleCanvasAction,
            onRuntimeError: msg => setRuntimeErr(msg || ''),
            onEscape: onClose,
          })) : null)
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
          className: 'mmp-sel-menu',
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

      function MarginNoteCard({
        item,
        editing,
        active,
        highlighted,
        floating = false,
        dragging = false,
        customPos = false,
        style,
        onStartDrag,
        onResetPos,
        onStartEdit,
        onUpdate,
        onDelete,
        onRequeue,
        onClose,
        onEnter,
        onLeave,
        t,
      }) {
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

        const save = async () => {
          const trimmed = note.trim()
          if (trimmed !== (item.note || '') || intent !== item.intent) {
            if (!await onUpdate(item.id, { note: trimmed, intent })) return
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
        const imgLoc = item.imageAnchor ? formatImageRegion(t, item.imageAnchor) : ''

        if (editing) {
          return h('div', {
            className: `mmp-margin-card is-editing${floating ? ' is-floating' : ''}${dragging ? ' is-dragging' : ''}${highlighted ? ' is-flash' : ''}`,
            style: { ...style, '--ink': color },
            onPointerDown: e => e.stopPropagation(),
            onClick: e => e.stopPropagation(),
            onPointerEnter: onEnter,
            onPointerLeave: onLeave,
          },
          h('div', {
            className: `mmp-margin-head${floating ? ' is-draggable' : ''}`,
            title: floating ? t('dragNoteHint') : undefined,
            onPointerDown: floating ? e => { e.stopPropagation(); onStartDrag?.(e) } : undefined,
            onDoubleClick: floating && customPos ? e => { e.stopPropagation(); onResetPos?.() } : undefined,
          },
            floating ? h('span', { className: 'mmp-margin-grip', 'aria-hidden': true }, h(IconTool, { kind: 'grip', size: 11 })) : null,
            h('span', { className: 'mmp-margin-id' }, item.shortId),
            h('div', { className: 'mmp-pop-intents' },
              INTENTS.map(code => h(Button, {
                key: code,
                size: 'sm',
                variant: intent === code ? 'primary' : 'ghost',
                'aria-pressed': intent === code,
                onClick: () => setIntent(code),
              }, intentLabel(t, code)))),
            customPos ? h(Button, {
              size: 'sm', variant: 'ghost', 'aria-label': t('resetNotePos'), title: t('resetNotePos'),
              icon: h(IconRefreshOutlineRegular, { size: 11 }),
              onClick: e => { e.stopPropagation(); onResetPos?.() },
            }) : null,
            h(Button, {
              size: 'sm', variant: 'ghost', 'aria-label': t('annDelete'),
              icon: h(IconTrashOutlineRegular, { size: 12 }),
              onClick: () => void onDelete(item.id),
            })),
          imgLoc ? h('div', { className: 'mmp-margin-img-loc mmp-ellip', title: item.imageAnchor.path }, imgLoc) : null,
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
          className: `mmp-margin-card${floating ? ' is-floating' : ''}${dragging ? ' is-dragging' : ''}${active ? ' is-active' : ''}${highlighted ? ' is-flash' : ''}${isSent ? ' is-sent' : ''}`,
          style: { ...style, '--ink': color },
          title: floating ? `${t('clickToEditNote')} · ${t('dragNoteHint')}` : t('clickToEditNote'),
          onPointerDown: e => {
            e.stopPropagation()
            if (floating) onStartDrag?.(e)
          },
          onClick: e => { e.stopPropagation(); onStartEdit() },
          onDoubleClick: floating && customPos ? e => { e.stopPropagation(); onResetPos?.() } : undefined,
          onPointerEnter: onEnter,
          onPointerLeave: onLeave,
        },
        h('div', { className: `mmp-margin-head${floating ? ' is-draggable' : ''}` },
          h('div', { className: 'mmp-row mmp-min0' },
            floating ? h('span', { className: 'mmp-margin-grip', 'aria-hidden': true }, h(IconTool, { kind: 'grip', size: 11 })) : null,
            h('span', { className: 'mmp-margin-id' }, item.shortId),
            h('span', { className: 'mmp-margin-intent' }, intentLabel(t, item.intent)),
            isSent ? h('span', { className: 'mmp-margin-sent' }, t('annStateSent')) : null),
          h('div', { className: 'mmp-margin-acts' },
            customPos ? h(Button, {
              size: 'sm', variant: 'ghost', 'aria-label': t('resetNotePos'), title: t('resetNotePos'),
              icon: h(IconRefreshOutlineRegular, { size: 11 }),
              onClick: e => { e.stopPropagation(); onResetPos?.() },
            }) : null,
            isSent ? h(Button, {
              size: 'sm', variant: 'ghost',
              onClick: e => { e.stopPropagation(); onRequeue(item.id) },
            }, t('annRequeue')) : null,
            h(Button, {
              size: 'sm', variant: 'ghost', 'aria-label': t('annDelete'),
              icon: h(IconTrashOutlineRegular, { size: 12 }),
              onClick: e => { e.stopPropagation(); void onDelete(item.id) },
            }))),
        imgLoc ? h('div', { className: 'mmp-margin-img-loc mmp-ellip', title: item.imageAnchor.path }, imgLoc) : null,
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

        const save = async () => {
          const trimmed = note.trim()
          if (trimmed !== (item.note || '') || intent !== item.intent) {
            if (!await onUpdate(item.id, { note: trimmed, intent })) return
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

        const imgLoc = item.imageAnchor ? formatImageRegion(t, item.imageAnchor) : ''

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
              'aria-pressed': intent === code,
              onClick: () => setIntent(code),
            }, intentLabel(t, code)))),
          h(Button, {
            size: 'sm', variant: 'ghost', 'aria-label': t('annDelete'),
            icon: h(IconTrashOutlineRegular, { size: 13 }),
            onClick: () => void onDelete(item.id),
          })),
        imgLoc ? h('div', { className: 'mmp-margin-img-loc mmp-ellip', title: item.imageAnchor.path }, imgLoc) : null,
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
            h(Button, { size: 'sm', variant: 'outline', disabled: busy, 'data-modal-autofocus': true, onClick: onClose }, t('cancel')),
            h(Button, { size: 'sm', variant: 'primary', className: 'mmp-danger-fill', disabled: busy, onClick: () => void handleConfirm() },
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

      function InlineEditorHost({ target, paperMaxWidth, onClose, onSaved, onDirtyChange, t }) {
        const [, setReady] = React.useState(0)
        const [loadErr, setLoadErr] = React.useState('')
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)
        const pending = React.useRef(false)
        const liveSnap = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
        const synced = !editorViews && typeof require.syncChunk === 'function' ? initEditor(require.syncChunk('./client.editor.js')) : editorViews

        React.useEffect(() => {
          if (synced) return undefined
          let alive = true
          loadEditor().then(() => { if (alive) setReady(n => n + 1) }, e => { if (alive) setLoadErr(e?.message || String(e)) })
          return () => { alive = false }
        }, [synced])

        const handleSave = async ({ title, body }) => {
          if (pending.current || !body?.trim()) return
          pending.current = true
          setBusy(true)
          setError(null)
          try {
            const cleanTitle = String(title ?? '').trim()
            const op = target.memorialId
              ? {
                  action: 'edit_document',
                  memorialId: target.memorialId,
                  expectedVersion: target.expectedVersion,
                  body,
                  ...(cleanTitle ? { title: cleanTitle } : {}),
                }
              : {
                  action: 'create_document',
                  sessionId: target.sessionId,
                  body,
                  ...(cleanTitle ? { title: cleanTitle } : {}),
                }
            const { result } = await store.operate(op)
            onSaved(result.memorial)
          } catch (err) {
            setError(err)
            if (err?.code === 'document_conflict') void store.refresh({ force: true })
          } finally {
            pending.current = false
            setBusy(false)
          }
        }

        const EditorComp = synced?.InlineDocumentEditor
        if (!EditorComp) {
          return h('div', { className: 'mmp-editor-host' },
            h('div', { className: 'mmp-editor-loading' },
              h('span', null, loadErr || t('editorLoading')),
              h(Button, { size: 'sm', variant: 'ghost', onClick: onClose }, t('cancel'))))
        }
        const liveMem = target.memorialId ? (liveSnap.state?.memorials ?? []).find(m => m.id === target.memorialId) : null
        const liveLatestRev = liveMem?.revisions?.[liveMem.revisions.length - 1] ?? null
        return h('div', { className: 'mmp-editor-host' },
          h(EditorComp, {
            key: `${target.memorialId || 'new'}:${target.expectedVersion || 0}:${target.openSeq || 0}`,
            memorialId: target.memorialId || '',
            expectedVersion: target.expectedVersion || 1,
            initialTitle: target.title || '',
            initialBody: target.body || '',
            latestTitle: liveMem?.title || '',
            latestBody: liveLatestRev?.body || '',
            workspacePath: target.workspacePath || '',
            paperMaxWidth,
            isNew: !target.memorialId,
            busy,
            error,
            onSave: handleSave,
            onCancel: onClose,
            onDirtyChange,
          }))
      }

      function useInlineDocumentEditor(t, afterSave) {
        const [target, setTarget] = React.useState(null)
        const [pendingAction, setPendingAction] = React.useState(null)
        const dirtyRef = React.useRef(false)
        const seqRef = React.useRef(0)

        const onDirtyChange = React.useCallback(nextDirty => {
          dirtyRef.current = Boolean(nextDirty)
        }, [])

        const open = React.useCallback(next => {
          const openNow = () => {
            seqRef.current += 1
            dirtyRef.current = false
            setTarget({ ...next, openSeq: seqRef.current })
          }
          if (dirtyRef.current) {
            setPendingAction(() => openNow)
            return
          }
          openNow()
        }, [])

        const guardAction = React.useCallback(fn => {
          if (!dirtyRef.current) {
            setTarget(null)
            fn()
            return
          }
          setPendingAction(() => () => {
            dirtyRef.current = false
            setTarget(null)
            fn()
          })
        }, [])

        const close = React.useCallback(() => {
          dirtyRef.current = false
          setTarget(null)
        }, [])

        const handleSaved = React.useCallback(saved => {
          dirtyRef.current = false
          store.setFocusTarget({ memorialId: saved.id, version: saved.currentVersion })
          setTarget(null)
          afterSave?.(saved)
        }, [afterSave])

        const discardModal = pendingAction ? h(Modal, {
          open: true,
          tone: 'warning',
          title: t('discardChanges'),
          closeLabel: t('keepEditing'),
          className: 'mmp-modal mmp-modal-sm',
          contentClassName: 'mmp-modal-body',
          onClose: () => setPendingAction(null),
          footer: h(React.Fragment, null,
            h(Button, { size: 'sm', variant: 'outline', 'data-modal-autofocus': true, onClick: () => setPendingAction(null) }, t('keepEditing')),
            h(Button, {
              size: 'sm',
              variant: 'primary',
              className: 'mmp-danger-fill',
              onClick: () => {
                const run = pendingAction
                setPendingAction(null)
                run()
              },
            }, t('discardDraft'))),
        }) : null

        const renderHost = (paperMaxWidth = readStoredPaperWidth()) => (target ? h(InlineEditorHost, {
          target,
          paperMaxWidth,
          onClose: close,
          onSaved: handleSaved,
          onDirtyChange,
          t,
        }) : null)

        return {
          isEditing: Boolean(target),
          open,
          close,
          guardAction,
          discardModal,
          renderHost,
        }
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

      function AttachFileModal({ onClose, onAdd, t }) {
        const [busy, setBusy] = React.useState(false)
        const [path, setPath] = React.useState('')
        const [label, setLabel] = React.useState('')
        const [err, setErr] = React.useState('')
        const submit = async () => {
          const clean = path.trim()
          if (!clean) { setErr(t('addFilePathReq')); return }
          setErr('')
          if (busy) return
          setBusy(true)
          try {
            await onAdd({ path: clean, label: label.trim() })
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
        const [modelError, setModelError] = React.useState('')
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
          }, error => {
            if (alive) {
              setLoadingCfg(false)
              setModelError(error?.message || String(error))
            }
          })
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
          modelError ? h('p', { className: 'mmp-err', role: 'alert' }, tf(t, 'modelLoadFailed', { msg: modelError })) : null,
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

      function renderUpdateConfirmModal({ target, t, onClose, onConfirm }) {
        if (!target) return null
        return h(Modal, {
          open: true,
          tone: 'warning',
          title: t('updateConfirmTitle'),
          description: tf(t, 'updateConfirmDesc', { title: target.title }),
          closeLabel: t('cancel'),
          className: 'mmp-modal mmp-modal-sm',
          contentClassName: 'mmp-modal-body',
          onClose,
          footer: h(React.Fragment, null,
            h(Button, { size: 'sm', variant: 'outline', 'data-modal-autofocus': true, onClick: onClose }, t('cancel')),
            h(Button, { size: 'sm', variant: 'primary', icon: h(IconSparkleRegular, { size: 13 }), onClick: onConfirm }, t('updateConfirmBtn'))),
        })
      }

      function ExportModal({ memorial, revision, viewedVersion, isBoard, busy, onClose, onExport, t }) {
        const analysis = React.useMemo(
          () => analyzeMemorialExport(memorial, revision, viewedVersion, t),
          [memorial, revision, viewedVersion, t],
        )
        const [sectionSel, setSectionSel] = React.useState(() => initExportSelectionForAnalysis(analysis))
        const [selectedChapters, setSelectedChapters] = React.useState(() => analysis.bodyChapters.map(ch => ch.id))
        const [chaptersOpen, setChaptersOpen] = React.useState(false)

        React.useEffect(() => {
          void loadExporter().catch(() => {})
        }, [])

        const chapterSet = React.useMemo(() => new Set(selectedChapters), [selectedChapters])
        const hasChapters = !isBoard && analysis.bodyChapters.length >= 2
        const availableIds = React.useMemo(() => new Set(analysis.items.map(it => it.id)), [analysis.items])

        const hasSelectedBoardNode = isBoard
          && BOARD_NODE_EXPORT_KEYS.some(k => availableIds.has(k) && sectionSel[k])

        const effectiveSections = React.useMemo(() => {
          const out = {}
          const keys = isBoard ? BOARD_EXPORT_KEYS : DOC_EXPORT_KEYS
          for (const key of keys) {
            if (!availableIds.has(key)) {
              out[key] = false
            } else if (key === 'boardMap') {
              out[key] = Boolean(sectionSel[key] && hasSelectedBoardNode)
            } else if (key === 'body') {
              out[key] = Boolean(sectionSel.body && (!hasChapters || selectedChapters.length > 0))
            } else {
              out[key] = Boolean(sectionSel[key])
            }
          }
          return out
        }, [isBoard, availableIds, sectionSel, hasSelectedBoardNode, hasChapters, selectedChapters.length])

        const activeItems = analysis.items
        const selectedCount = activeItems.filter(it => effectiveSections[it.id]).length
        const totalCount = activeItems.length
        const hasExportable = isBoard
          ? Boolean(effectiveSections.meta || hasSelectedBoardNode)
          : selectedCount > 0

        const allChaptersSelected = !hasChapters || selectedChapters.length === analysis.bodyChapters.length
        const isPresetAll = totalCount > 0 && selectedCount === totalCount && allChaptersSelected
        const hasCorePreset = isBoard ? availableIds.has('boardCards') : availableIds.has('body')
        const isPresetCore = hasCorePreset && (isBoard
          ? activeItems.every(it => (it.id === 'boardCards' || it.id === 'boardMap' ? effectiveSections[it.id] : !effectiveSections[it.id]))
          : (activeItems.every(it => (it.id === 'body' ? effectiveSections.body : !effectiveSections[it.id])) && allChaptersSelected))

        const applyPresetAll = () => {
          const patch = defaultExportKindPrefs(isBoard ? BOARD_EXPORT_KEYS : DOC_EXPORT_KEYS)
          setSectionSel(patch)
          if (hasChapters) setSelectedChapters(analysis.bodyChapters.map(ch => ch.id))
          writeStoredExportPrefs(analysis.kind, patch)
        }

        const applyPresetCore = () => {
          const keys = isBoard ? BOARD_EXPORT_KEYS : DOC_EXPORT_KEYS
          const patch = {}
          for (const key of keys) {
            patch[key] = isBoard ? (key === 'boardCards' || key === 'boardMap') : key === 'body'
          }
          setSectionSel(patch)
          if (hasChapters) setSelectedChapters(analysis.bodyChapters.map(ch => ch.id))
          writeStoredExportPrefs(analysis.kind, patch)
        }

        const toggleSection = (id, checked) => {
          const nextChecked = Boolean(checked)
          setSectionSel(prev => ({ ...prev, [id]: nextChecked }))
          writeStoredExportPrefs(analysis.kind, { [id]: nextChecked })
          if (id === 'body' && nextChecked && hasChapters && selectedChapters.length === 0) {
            setSelectedChapters(analysis.bodyChapters.map(ch => ch.id))
          }
          if (id === 'body' && !nextChecked) {
            setChaptersOpen(false)
          }
        }

        const toggleChapter = (chapterId, checked) => {
          const nextChecked = Boolean(checked)
          const set = new Set(selectedChapters)
          if (nextChecked) set.add(chapterId)
          else set.delete(chapterId)
          const nextList = analysis.bodyChapters.map(ch => ch.id).filter(id => set.has(id))
          setSelectedChapters(nextList)
          if (nextList.length === 0) {
            setSectionSel(s => ({ ...s, body: false }))
            writeStoredExportPrefs('doc', { body: false })
          } else if (!sectionSel.body) {
            setSectionSel(s => ({ ...s, body: true }))
            writeStoredExportPrefs('doc', { body: true })
          }
        }

        const selectAllChapters = () => {
          setSelectedChapters(analysis.bodyChapters.map(ch => ch.id))
          if (!sectionSel.body) {
            setSectionSel(s => ({ ...s, body: true }))
            writeStoredExportPrefs('doc', { body: true })
          }
        }

        const clearAllChapters = () => {
          setSelectedChapters([])
          setSectionSel(s => ({ ...s, body: false }))
          writeStoredExportPrefs('doc', { body: false })
        }

        const triggerExport = kind => {
          if (busy || !hasExportable) return
          const payload = {
            sections: effectiveSections,
            bodyChapterIds: hasChapters && effectiveSections.body && !allChaptersSelected ? selectedChapters : null,
          }
          void onExport(kind, payload)
        }

        const formatCount = n => (n === 1 ? t('exportItemCountOne') : tf(t, 'exportItemCount', { n }))
        const exportActions = [
          { kind: 'copy-md', icon: 'copy', label: t('exportCopyMd'), desc: t('exportCopyMdDesc') },
          { kind: 'dl-md', icon: 'download', label: t('exportDownloadMd'), desc: t('exportDownloadMdDesc') },
          { kind: 'dl-html', icon: 'html', label: t('exportDownloadHtml'), desc: t('exportDownloadHtmlDesc') },
          { kind: 'pdf', icon: 'printer', label: t('exportPdf'), desc: t('exportPdfDesc') },
          { kind: 'png', icon: 'image', label: t('exportPng'), desc: t('exportPngDesc') },
        ]

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: t('shareExport'),
          closeLabel: t('close'),
          className: 'mmp-modal mmp-export-modal',
          contentClassName: 'mmp-export-modal-ct',
          footer: h('div', { className: 'mmp-exp-foot' },
            h('span', { className: 'mmp-caption mmp-ellip' }, busy ? t('exportingStatus') : t('exportFooterHint')),
            h(Button, { size: 'sm', variant: 'ghost', disabled: busy, onClick: onClose }, t('close'))),
        },
        h('div', { className: 'mmp-exp-body' },
          h('div', { className: 'mmp-exp-summary' },
            h('span', { className: 'mmp-exp-doc-title mmp-ellip', title: memorial?.title || '' }, memorial?.title || t('inboxTitle')),
            h('div', { className: 'mmp-exp-badges' },
              h(Tag, { tone: 'neutral' }, isBoard ? t('boardTag') : `v${viewedVersion}`),
              h(Tag, { tone: hasExportable ? 'neutral' : 'warning' }, tf(t, 'exportSelectedCount', { n: selectedCount, total: totalCount })))),

          h('div', { className: 'mmp-exp-card' },
            h('div', { className: 'mmp-exp-card-head' },
              h('span', { className: 'mmp-field-lbl' }, t('exportSectionsTitle')),
              h('div', { className: 'mmp-exp-presets' },
                h(Button, {
                  size: 'sm',
                  variant: isPresetAll ? 'primary' : 'outline',
                  disabled: busy,
                  'aria-pressed': isPresetAll,
                  onClick: applyPresetAll,
                }, t('exportPresetAll')),
                hasCorePreset ? h(Button, {
                  size: 'sm',
                  variant: isPresetCore ? 'primary' : 'outline',
                  disabled: busy,
                  'aria-pressed': isPresetCore,
                  onClick: applyPresetCore,
                }, isBoard ? t('exportPresetBoardCore') : t('exportPresetBody')) : null)),

            h('div', { className: 'mmp-exp-list' },
              activeItems.map(item => {
                const isBoardMapDisabled = item.id === 'boardMap' && !hasSelectedBoardNode
                const checked = effectiveSections[item.id]
                const rightBadge = item.id === 'body' && hasChapters
                  ? tf(t, 'exportChapterCount', { n: checked ? selectedChapters.length : 0, total: analysis.bodyChapters.length })
                  : (item.showCount ? formatCount(item.count) : '')
                return h('div', { key: item.id, className: `mmp-exp-row${isBoardMapDisabled ? ' is-muted' : ''}` },
                  h('div', { className: 'mmp-exp-row-main' },
                    h('div', { className: 'mmp-exp-row-chk' },
                      h(Checkbox, {
                        checked,
                        disabled: busy || isBoardMapDisabled,
                        label: item.label,
                        onChange: val => toggleSection(item.id, val),
                      }),
                      item.desc ? h('span', { className: 'mmp-exp-row-desc' }, item.desc) : null),
                    rightBadge ? h('span', { className: 'mmp-exp-cnt' }, rightBadge) : null),
                  item.id === 'body' && hasChapters && checked ? h('div', { className: 'mmp-exp-sub' },
                    h('div', { className: 'mmp-exp-sub-head' },
                      h('button', {
                        type: 'button',
                        className: 'mmp-exp-sub-toggle',
                        disabled: busy,
                        'aria-expanded': chaptersOpen,
                        onClick: () => setChaptersOpen(v => !v),
                      },
                      h(IconChevronDownOutlineRegular, { size: 12, className: `mmp-exp-chev${chaptersOpen ? ' is-open' : ''}` }),
                      h('span', null, t('exportChaptersToggle')),
                      h('span', { className: `mmp-exp-sub-ratio${!allChaptersSelected ? ' is-filtered' : ''}` }, `${selectedChapters.length}/${analysis.bodyChapters.length}`)),
                      chaptersOpen ? h('div', { className: 'mmp-exp-sub-acts' },
                        !allChaptersSelected ? h('button', {
                          type: 'button',
                          className: 'mmp-exp-sub-act',
                          disabled: busy,
                          onClick: selectAllChapters,
                        }, t('exportChaptersSelectAll')) : null,
                        selectedChapters.length > 0 ? h('button', {
                          type: 'button',
                          className: 'mmp-exp-sub-act',
                          disabled: busy,
                          onClick: clearAllChapters,
                        }, t('exportChaptersClear')) : null) : null),
                    chaptersOpen ? h('div', { className: 'mmp-exp-chapters' },
                      analysis.bodyChapters.map(ch => h('div', { key: ch.id, className: 'mmp-exp-ch-row' },
                        h(Checkbox, {
                          checked: chapterSet.has(ch.id),
                          disabled: busy,
                          label: ch.title,
                          onChange: val => toggleChapter(ch.id, val),
                        })))) : null) : null)
              })),

            analysis.omittedEmptyLabels.length > 0 ? h('p', { className: 'mmp-exp-empty-hint' },
              tf(t, 'exportEmptyOmitted', { items: analysis.omittedEmptyLabels.join(t('exportPresetAll') === '全部内容' ? '、' : ', ') })) : null),

          !hasExportable ? h('p', { className: 'mmp-exp-warn', role: 'status' }, t('exportNoneSelected')) : null,

          h('div', { className: 'mmp-exp-formats' },
            h('span', { className: 'mmp-field-lbl' }, t('exportFormatTitle')),
            h('div', { className: 'mmp-export-list' },
              exportActions.map(act => h('button', {
                key: act.kind,
                type: 'button',
                className: 'mmp-export-item',
                disabled: busy || !hasExportable,
                onClick: () => triggerExport(act.kind),
              },
              h('span', { className: 'mmp-export-ico', 'aria-hidden': true }, h(IconTool, { kind: act.icon, size: 14 })),
              h('span', { className: 'mmp-export-meta' },
                h('span', { className: 'mmp-export-lbl' }, act.label),
                h('span', { className: 'mmp-export-desc', title: act.desc }, act.desc))))))))
      }

      function MemorialReader({ memorial, inbox, reviewedRef, openDocumentEditor, sessionMemorials = [], onSelectSessionMemorial = null, onAfterMarkReviewed = null, rt, onBack, showInboxLink, onExpandSidebar, focusTarget, generatingInfo, newGeneratingInfo = null, t }) {
        const [viewedVersionById, setViewedVersionById] = React.useState({})
        const [diffState, setDiffState] = React.useState(null)
        const [versionMenuOpen, setVersionMenuOpen] = React.useState(false)
        const [moreMenuOpen, setMoreMenuOpen] = React.useState(false)
        const [exportOpen, setExportOpen] = React.useState(false)
        const [exportBusy, setExportBusy] = React.useState(false)
        const [confirmClear, setConfirmClear] = React.useState(false)
        const [clearingDrafts, setClearingDrafts] = React.useState(false)
        const [sessionJumpMenuOpen, setSessionJumpMenuOpen] = React.useState(false)
        const [attachModal, setAttachModal] = React.useState(false)
        const [customGenModal, setCustomGenModal] = React.useState(null)
        const [updateConfirmTarget, setUpdateConfirmTarget] = React.useState(null)
        const [removeAttTarget, setRemoveAttTarget] = React.useState(null)
        const [removingAtt, setRemovingAtt] = React.useState(false)
        const [deleteTarget, setDeleteTarget] = React.useState(null)
        const [renameTarget, setRenameTarget] = React.useState(null)
        const [editingTitle, setEditingTitle] = React.useState(false)
        const [titleDraft, setTitleDraft] = React.useState('')
        const [savingTitle, setSavingTitle] = React.useState(false)
        const [tabDragId, setTabDragId] = React.useState(null)
        const [tabDropTarget, setTabDropTarget] = React.useState(null)
        const [readerCtx, setReaderCtx] = React.useState(null)
        const [lightbox, setLightbox] = React.useState(null)
        const [canvasPreview, setCanvasPreview] = React.useState(null)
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
        const [replies, setReplies] = React.useState({})
        const reply = replies[memorial.id]
        const replyText = reply?.text ?? ''
        const [pending, setPending] = React.useState({})
        const sending = Boolean(pending[memorial.id])
        const recipient = memorial.sessionId ? sessionLabel(memorial, t) : ''
        const [freezeBusy, setFreezeBusy] = React.useState(false)
        const [choices, setChoices] = React.useState({})
        const [toast, setToast] = React.useState(null)
        const [paperWidth, setPaperWidth] = React.useState(760)
        const [paperMaxWidth, setPaperMaxWidth] = React.useState(readStoredPaperWidth)
        const mermaidAlign = useMermaidAlign()
        const [resizingWidth, setResizingWidth] = React.useState(false)
        const [toolbarCollapsed, setToolbarCollapsed] = React.useState(true)
        const [toolbarPos, setToolbarPos] = React.useState(readStoredToolbarPos)
        const [toolbarDragging, setToolbarDragging] = React.useState(false)
        const [notePosMap, setNotePosMap] = React.useState(readStoredNotePos)
        const [draggingCardId, setDraggingCardId] = React.useState(null)
        const dragMovedCardRef = React.useRef(null)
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
        const openedMemorialRef = React.useRef(null)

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
          setToolbarCollapsed(false)
        }, [])

        const toggleToolbarCollapse = React.useCallback(() => {
          setToolbarCollapsed(prev => {
            const next = !prev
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
        const canCompare = memorial.kind !== 'board' && revisions.length > 1
        const activeDiff = React.useMemo(() => {
          if (!diffState || diffState.memorialId !== memorial.id || !canCompare) return null
          const versions = revisions.map(r => r.version)
          const latestV = versions[versions.length - 1]
          const toV = versions.includes(diffState.toVersion) ? diffState.toVersion : latestV
          const fromV = versions.includes(diffState.fromVersion)
            ? diffState.fromVersion
            : (versions.filter(v => v < toV).at(-1) ?? versions[0])
          return { memorialId: memorial.id, fromVersion: fromV, toVersion: toV }
        }, [diffState, memorial.id, canCompare, revisions])
        const isDiffOpen = Boolean(activeDiff)
        const openVersionDiff = React.useCallback((fromV, toV) => {
          if (!canCompare) return
          const versions = revisions.map(r => r.version)
          const latestV = versions[versions.length - 1]
          let targetV = toV
          let baseV = fromV
          if (!Number.isInteger(targetV) || !versions.includes(targetV)) {
            targetV = viewedVersion < memorial.currentVersion ? memorial.currentVersion : viewedVersion
            if (!versions.includes(targetV)) targetV = latestV
          }
          if (!Number.isInteger(baseV) || !versions.includes(baseV)) {
            if (viewedVersion < targetV && versions.includes(viewedVersion)) {
              baseV = viewedVersion
            } else {
              const targetRev = revisions.find(r => r.version === targetV)
              if (targetRev?.baseVersion && versions.includes(targetRev.baseVersion)) {
                baseV = targetRev.baseVersion
              } else {
                const idx = versions.indexOf(targetV)
                baseV = idx > 0 ? versions[idx - 1] : versions[0]
              }
            }
          }
          setEditingAnnId(null)
          setSelectedAnnId(null)
          setSelectionPill(null)
          setTocPopoverOpen(false)
          setDiffState({ memorialId: memorial.id, fromVersion: baseV, toVersion: targetV })
        }, [canCompare, revisions, viewedVersion, memorial.currentVersion, memorial.id])
        const exitVersionDiff = React.useCallback(nextVersion => {
          setDiffState(null)
          if (Number.isInteger(nextVersion) && revisions.some(r => r.version === nextVersion)) {
            setViewedVersionById(prev => ({ ...prev, [memorial.id]: nextVersion }))
          }
        }, [memorial.id, revisions])
        const attachments = revision?.attachments ?? []
        const visualAssets = React.useMemo(
          () => attachments.map(att => ({ att, visualKind: classifyVisualAsset(att) })).filter(item => Boolean(item.visualKind)),
          [attachments],
        )

        React.useLayoutEffect(() => {
          const target = focusTarget?.memorialId === memorial.id ? focusTarget : null
          if (!target && openedMemorialRef.current === memorial.id) return
          openedMemorialRef.current = memorial.id
          const version = target?.version && revisions.some(r => r.version === target.version) ? target.version : null
          setViewedVersionById(prev => {
            const next = version ?? prev[memorial.id] ?? memorial.currentVersion
            return prev[memorial.id] === next ? prev : { ...prev, [memorial.id]: next }
          })
          const wanted = target?.focusIds?.[0]
          const hit = wanted && memorial.annotations?.find(a => a.shortId === wanted || a.id === wanted)
          if (hit) setShowLayer(true)
          setFlashAnnId(hit?.id ?? null)
          setToolbarCollapsed(true)
          setDrawing(null)
          setDragOp(null)
          setTrayOpen(false)
          setSelectedAnnId(null)
          setEditingAnnId(null)
          setHoveredAnnId(null)
          setPreviewShapes({})
          setSelectionPill(null)
          setLightbox(null)
          setCanvasPreview(null)
          setEditingTitle(false)
          setReaderCtx(null)
          setExportOpen(false)
          setTabDragId(null)
          setTabDropTarget(null)
          setConfirmClear(false)
          setUpdateConfirmTarget(null)
          setRemoveAttTarget(null)
          setDragOver(false)
          dragDepthRef.current = 0
          if (
            Number.isInteger(target?.diffFrom)
            && Number.isInteger(target?.diffTo)
            && memorial.kind !== 'board'
            && revisions.length > 1
          ) {
            setDiffState({ memorialId: memorial.id, fromVersion: target.diffFrom, toVersion: target.diffTo })
          } else {
            setDiffState(null)
          }
          setTool('read')
        }, [memorial.id, focusTarget?.seq])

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
            setEditingTitle(false)
          } catch (err) {
            titleCommittedRef.current = false
            showToast(err?.message || String(err))
          } finally {
            setSavingTitle(false)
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
          if (focusTarget?.memorialId === memorial.id && focusTarget.focusIds?.length) return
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
          if (!flashAnnId) return undefined
          const anchor = document.getElementById(`${markerPrefix}-pin-${flashAnnId}`) ?? paperRef.current?.querySelector('.mmp-shape-pulse')
          anchor?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
          const timer = setTimeout(() => setFlashAnnId(null), 2200)
          return () => clearTimeout(timer)
        }, [flashAnnId, viewedVersion, markerPrefix, focusTarget?.seq])

        const draftKey = `${memorial.id}@${viewedVersion}`
        const pickedDraft = choices[draftKey] ?? (hasNewerVersion ? {} : memorial.pickedOptions ?? {})
        const setPickedDraft = update => setChoices(prev => ({
          ...prev, [draftKey]: update(prev[draftKey] ?? pickedDraft),
        }))
        const stamp = reviewStamp(memorial, viewedVersion)
        React.useLayoutEffect(() => {
          if (!reviewedRef) return
          reviewedRef.current = { id: memorial.id, stamp }
          return () => { reviewedRef.current = null }
        }, [reviewedRef, memorial, viewedVersion])
        const setReplyText = text => {
          const next = text ? { text, version: reply?.version ?? viewedVersion, sessionId: reply?.sessionId ?? memorial.sessionId } : null
          setReplies(prev => ({ ...prev, [memorial.id]: next }))
        }
        const clearReply = () => setReplies(prev => prev[memorial.id] === reply ? { ...prev, [memorial.id]: null } : prev)
        const staleReply = !reply ? '' : reply.sessionId !== memorial.sessionId
          ? t('staleRecipient') : (reply.version !== viewedVersion || hasNewerVersion) ? tf(t, 'staleReply', { v: reply.version }) : ''
        const targetLabel = recipient ? tf(t, 'sendTarget', { title: recipient }) : ''
        const dispatchLabel = targetLabel ? h('span', { className: 'mmp-caption mmp-ellip', title: targetLabel }, targetLabel) : null

        const allAnns = memorial.annotations ?? []
        const visibleAnns = allAnns.filter(a => a.observedVersion === viewedVersion)
        const canvasAnns = visibleAnns.filter(a => Boolean(a.shape))
        const draftAnns = allAnns.filter(a => a.state === 'draft')
        const enabledDrafts = draftAnns.filter(a => a.enabled)
        const sentAnns = allAnns.filter(a => a.state !== 'draft')
        const decisionSections = (revision?.sections ?? []).filter(s => s.type === 'decision' && s.options?.length > 0)
        const isFrozen = Boolean(memorial.frozen)
        const frozenVer = Number.isInteger(memorial.frozenVersion) && memorial.frozenVersion > 0
          ? memorial.frozenVersion
          : memorial.currentVersion
        const pickedCount = Object.values(pickedDraft ?? {}).reduce((sum, arr) => sum + (Array.isArray(arr) ? arr.length : 0), 0)
        const canAsk = enabledDrafts.length > 0 || Boolean(replyText.trim())
        const hasPendingFeedback = canAsk || pickedCount > 0
        const awaitingRevision = isAwaitingRevision(memorial)

        const compareLabel = !hasNewerVersion ? '' : canCompare
          ? tf(t, 'compareLatest', { v: memorial.currentVersion })
          : tf(t, 'switchToLatest', { latest: memorial.currentVersion })
        const handleFreeze = async () => {
          if (freezeBusy) return
          if (hasNewerVersion) return canCompare ? openVersionDiff(viewedVersion, memorial.currentVersion) : exitVersionDiff(memorial.currentVersion)
          if (isDiffOpen) return showToast(t('reviewFirst'))
          if (memorial.kind === 'board' && !boardViews?.readyForReview(memorial)) return showToast(t('boardNotReady'))
          setFreezeBusy(true)
          try {
            const op = {
              action: 'freeze',
              memorialId: memorial.id,
              ...stamp,
              ...(decisionSections.length > 0 ? { pickedOptions: pickedDraft } : {}),
            }
            const res = await store.operate(op)
            const ver = res?.result?.memorial?.frozenVersion ?? memorial.currentVersion
            setTool('read')
            setToolbarCollapsed(true)
            setEditingAnnId(null)
            setSelectedAnnId(null)
            setSelectionPill(null)
            showToast(tf(t, 'frozenToast', { v: ver }), 'success')
          } catch (err) {
            showToast(err?.code === 'review_conflict' ? t('reviewConflict') : err?.message || String(err))
          } finally {
            setFreezeBusy(false)
          }
        }

        const handleUnfreeze = React.useCallback(async () => {
          if (freezeBusy) return
          setFreezeBusy(true)
          try {
            await store.operate({ action: 'unfreeze', memorialId: memorial.id })
            showToast(t('unfrozenToast'), 'success')
          } catch (err) {
            showToast(err?.message || String(err))
          } finally {
            setFreezeBusy(false)
          }
        }, [freezeBusy, memorial.id, t])

        const runGenerateBg = React.useCallback(payload => {
          const prevVer = memorial.currentVersion
          void store.generate(payload).then(json => {
            const isCreated = Boolean(payload?.createNew || json?.created)
            const nextVer = json?.memorial?.currentVersion ?? prevVer
            if (json?.memorial?.currentVersion) {
              setViewedVersionById(prev => ({ ...prev, [json.memorial.id]: json.memorial.currentVersion }))
            }
            const diffAction = !isCreated && json?.memorial?.id === memorial.id && nextVer > prevVer && memorial.kind !== 'board'
              ? {
                  label: tf(t, 'viewChangesPair', { from: prevVer, to: nextVer }),
                  onClick: () => setDiffState({ memorialId: memorial.id, fromVersion: prevVer, toVersion: nextVer }),
                }
              : null
            showToast(tf(t, isCreated ? 'createdToast' : 'generatedToast', {
              v: nextVer,
              model: json?.routeLabel || json?.route?.model || t('modelFollowSession'),
            }), 'success', diffAction)
          }, err => {
            if (err?.name !== 'AbortError') showToast(err?.message || String(err))
          })
        }, [memorial.id, memorial.kind, memorial.currentVersion, t])

        const handleRestoreVersion = React.useCallback(async fromV => {
          const srcRev = revisions.find(r => r.version === fromV)
          if (!srcRev) return
          try {
            const { result } = await store.operate({
              action: 'edit_document',
              memorialId: memorial.id,
              expectedVersion: memorial.currentVersion,
              body: srcRev.body,
              title: srcRev.title || memorial.title,
            })
            const nextVer = result?.memorial?.currentVersion ?? (memorial.currentVersion + 1)
            setDiffState(null)
            setViewedVersionById(prev => ({ ...prev, [memorial.id]: nextVer }))
            showToast(tf(t, 'restoredVersionToast', { from: fromV, to: nextVer }), 'success')
          } catch (err) {
            showToast(err?.message || String(err))
          }
        }, [revisions, memorial.id, memorial.currentVersion, memorial.title, t])

        const tryEdit = React.useCallback(async op => {
          try {
            await store.operate({ ...op, memorialId: memorial.id })
            return true
          } catch (err) {
            showToast(err?.message || String(err))
            return false
          }
        }, [memorial.id])

        const updateAnn = (annotationId, patch) => tryEdit({ action: 'update_annotation', annotationId, ...patch })
        const requeueAnn = async annotationId => {
          if (await tryEdit({ action: 'requeue_annotation', annotationId })) showToast(t('requeued'), 'success')
        }
        const removeAnn = React.useCallback(async annId => {
          if (!annId || !await tryEdit({ action: 'remove_annotation', annotationId: annId })) return
          setSelectedAnnId(cur => (cur === annId ? null : cur))
          setEditingAnnId(cur => (cur === annId ? null : cur))
          setHoveredAnnId(cur => (cur === annId ? null : cur))
          setNotePosMap(prev => {
            if (!prev[annId]) return prev
            const next = { ...prev }
            delete next[annId]
            writeStoredNotePos(next)
            return next
          })
        }, [tryEdit])

        const undoLastDraft = React.useCallback(() => {
          const lastDraft = draftAnns[draftAnns.length - 1]
          if (!lastDraft) return
          removeAnn(lastDraft.id)
        }, [draftAnns, removeAnn])

        React.useEffect(() => {
          if (memorial.kind === 'board' || typeof window === 'undefined') return undefined
          const onKeyDown = e => {
            if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return
            const target = e.target
            if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [contenteditable="true"], .ProseMirror, .xterm'))) return
            const scopeEl = shellRef.current
            if (!scopeEl || scopeEl.getClientRects().length === 0) return
            if ((typeof isBehindModal === 'function' && isBehindModal(scopeEl)) || document.querySelector('[role="dialog"][aria-modal="true"], [data-menu-popup], [role="menu"]')) return
            if (shouldIgnoreShortcut(e, false, scopeEl)) return
            if (isDiffOpen) {
              if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.toLowerCase() === 'escape') {
                e.preventDefault()
                exitVersionDiff(activeDiff?.toVersion)
              }
              return
            }
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
              if (!isFrozen && draftAnns.length > 0) { e.preventDefault(); undoLastDraft() }
              return
            }
            if (e.metaKey || e.ctrlKey || e.altKey) return
            const k = e.key.toLowerCase()
            if (k === 'v') { setTool('read'); setEditingAnnId(null) }
            else if (!isFrozen && k === 'p') { expandToolbar(); setTool('freehand'); setShowLayer(true); setEditingAnnId(null) }
            else if (!isFrozen && k === 'r') { expandToolbar(); setTool('rect'); setShowLayer(true); setEditingAnnId(null) }
            else if (!isFrozen && k === 'o') { expandToolbar(); setTool('ellipse'); setShowLayer(true); setEditingAnnId(null) }
            else if (!isFrozen && k === 'a') { expandToolbar(); setTool('arrow'); setShowLayer(true); setEditingAnnId(null) }
            else if (!isFrozen && k === 't') { expandToolbar(); setTool('pin'); setShowLayer(true); setEditingAnnId(null) }
            else if (!isFrozen && k === 'e') {
              e.preventDefault()
              expandToolbar()
              setTool('eraser')
              setShowLayer(true)
              setEditingAnnId(null)
              setSelectedAnnId(null)
            } else if (!isFrozen && (k === 'delete' || k === 'backspace') && selectedAnnId && !editingAnnId) {
              e.preventDefault()
              removeAnn(selectedAnnId)
            } else if (!isFrozen && k === 'enter' && selectedAnnId && !editingAnnId) {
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
        }, [draftAnns.length, undoLastDraft, selectedAnnId, editingAnnId, removeAnn, tocPopoverOpen, expandToolbar, memorial.kind, isDiffOpen, isFrozen, activeDiff?.toVersion, exitVersionDiff])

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
              void tryEdit({
                action: 'update_annotation',
                annotationId: annId,
                shape: finalShape,
                quote: anchor.quote,
                targetLabel: anchor.targetLabel,
                imageAnchor: anchor.imageAnchor ?? null,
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
        }, [dragOp, paperWidth, tryEdit])

        const onCanvasPointerDown = e => {
          if (isFrozen || tool === 'read' || e.button !== 0) return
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
              ...(anchor.imageAnchor ? { imageAnchor: anchor.imageAnchor } : {}),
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
            ...(anchor.imageAnchor ? { imageAnchor: anchor.imageAnchor } : {}),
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
              const dataUrl = await readFileAsDataUrl(file, t)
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
          if (!memorial.sessionId || sending) return
          if (staleReply) return showToast(staleReply)
          const hasPicked = Object.values(memorial.pickedOptions ?? {}).some(list => Array.isArray(list) && list.length > 0)
          if (enabledDrafts.length === 0 && !replyText.trim() && !(mode !== 'ask-only' && hasPicked)) {
            showToast(t('needFeedback'))
            return
          }
          setPending(prev => ({ ...prev, [memorial.id]: true }))
          try {
            const snapshots = captureAnnotatedSnapshots(
              paperRef.current,
              enabledDrafts.filter(a => a.observedVersion === viewedVersion),
              paperWidth,
            )
            const result = await store.dispatch({
              memorialId: memorial.id,
              ...stamp,
              expectedSessionId: memorial.sessionId,
              mode,
              extraNote: replyText.trim(),
              observedVersion: viewedVersion,
              ...(snapshots.length > 0 ? { snapshots } : {}),
            })
            clearReply()
            if (openedMemorialRef.current === memorial.id) {
              setEditingAnnId(null)
              setSelectedAnnId(null)
            }
            showToast(tf(t, result.queued ? 'queuedToast' : 'sentToast', { title: recipient }), 'success', {
              label: t('viewInChat'),
              onClick: () => store.openSession(memorial.sessionId, 'chat'),
            })
          } catch (err) {
            showToast(err?.message || String(err))
          } finally {
            setPending(prev => ({ ...prev, [memorial.id]: false }))
          }
        }

        const onReplyKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            if (!sending) void handleQuickDispatch(isFrozen ? 'ask-only' : 'revise')
          }
        }

        const getTaskBoardBridge = () => {
          const host = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : null)
          const b = host?.[Symbol.for('dsh-plugins.task-board-bridge.v1')]
          return b && b.version === 1 && typeof b.getSnapshot === 'function' ? b : null
        }

        const [taskBridgeTick, setTaskBridgeTick] = React.useState(0)
        React.useEffect(() => {
          let unsub = null
          let cancelled = false
          const attach = () => {
            if (cancelled) return
            const b = getTaskBoardBridge()
            if (!b) return
            if (!b.getSnapshot?.()?.loaded && !(typeof document !== 'undefined' && document.hidden)) {
              void b.refresh?.().catch(() => {})
            }
            unsub = b.subscribe?.(() => setTaskBridgeTick(n => n + 1)) ?? null
            setTaskBridgeTick(n => n + 1)
          }
          attach()
          if (!unsub && typeof queueMicrotask === 'function') queueMicrotask(() => { if (!unsub) attach() })
          return () => { cancelled = true; unsub?.() }
        }, [])

        const [taskMenuOpen, setTaskMenuOpen] = React.useState(false)
        const linkedTasks = React.useMemo(() => {
          void taskBridgeTick
          const b = getTaskBoardBridge()
          const st = b?.getSnapshot?.()?.state
          if (!st || !Array.isArray(st.tasks)) return []
          const projById = new Map((st.projects ?? []).map(p => [p.id, p]))
          const stageById = new Map((st.stages ?? []).map(s => [s.id, s]))
          const activeTaskId = memorial.sessionId ? (st.sessionLinks?.[memorial.sessionId]?.activeTaskId ?? null) : null
          const direct = []
          const sessionBound = []
          const seen = new Set()
          const toEntry = (tk, relation) => {
            const proj = projById.get(tk.projectId)
            const stg = stageById.get(tk.statusId)
            return {
              id: tk.id,
              ident: `${proj?.key ?? 'TASK'}-${tk.number}`,
              title: tk.title || '',
              stageName: taskStage(stg?.name || '', t),
              relation: t(relation),
              stageColor: stg?.color || 'var(--dsw-alias-state-business-primary)',
            }
          }
          for (const tk of st.tasks) {
            if (!tk || seen.has(tk.id)) continue
            const hasDirect = Array.isArray(tk.links) && tk.links.some(l => l && l.kind === 'memorial' && l.ref === memorial.id)
            if (hasDirect) {
              seen.add(tk.id)
              direct.push(toEntry(tk, 'directLink'))
            } else if (activeTaskId && tk.id === activeTaskId) {
              seen.add(tk.id)
              sessionBound.push(toEntry(tk, 'sessionTask'))
            }
          }
          return [...direct, ...sessionBound]
        }, [taskBridgeTick, memorial.id, memorial.sessionId, t])

        const source = focusTarget?.memorialId === memorial.id ? focusTarget.source : null
        const openLinkedTask = taskId => {
          if (!taskId) return
          const sessionId = memorial.sessionId || ''
          const target = {
            memorialId: memorial.id, sessionId, version: viewedVersion,
            focusIds: selectedAnnId ? [selectedAnnId] : focusTarget?.focusIds ?? [],
            ...(activeDiff ? { diffFrom: activeDiff.fromVersion, diffTo: activeDiff.toVersion } : {}),
            ...(showInboxLink ? { conversation: true } : { inbox }),
            source: sourceHop(source),
          }
          try {
            const result = panelNav()?.navigate?.('task-board', {
              taskId, sessionId, source: { panelId: 'memorial', target },
            })
            if (result?.handled) return
            const bridge = getTaskBoardBridge()
            if (bridge?.openBoard && bridge.openBoard(taskId, true, sessionId, { panelId: 'memorial', target }) !== false) return
          } catch {}
          showToast(t('navUnavailable'))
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
        const sideMarginWidth = Math.max(0, Math.floor((shellWidth - paperWidth) / 2))
        const hasWideRightMargin = sideMarginWidth >= 224
        const floatingCardW = hasWideRightMargin
          ? Math.min(256, sideMarginWidth - 22)
          : Math.min(228, Math.max(188, paperWidth - 32))
        const defaultCardX = hasWideRightMargin
          ? paperWidth + 14
          : Math.max(8, paperWidth + sideMarginWidth - floatingCardW - 10)
        const minCardX = -sideMarginWidth + 8

        const resetNoteCardPos = React.useCallback(annId => {
          setNotePosMap(prev => {
            if (!prev[annId]) return prev
            const next = { ...prev }
            delete next[annId]
            writeStoredNotePos(next)
            return next
          })
        }, [])

        const startNoteCardDrag = (e, card) => {
          if (e.button !== 0 || typeof window === 'undefined') return
          if (e.target?.closest?.('button, input, textarea')) return
          const startClientX = e.clientX
          const startClientY = e.clientY
          const originX = card.x
          const originY = card.y
          const cardWidth = card.w
          const hiX = Math.max(minCardX, paperWidth + sideMarginWidth - cardWidth - 8)
          let moved = false
          let latest = { x: originX, y: originY }
          const onMove = ev => {
            const dx = ev.clientX - startClientX
            const dy = ev.clientY - startClientY
            if (!moved && Math.hypot(dx, dy) < 4) return
            if (!moved) {
              moved = true
              setDraggingCardId(card.ann.id)
              setSelectedAnnId(card.ann.id)
            }
            latest = {
              x: Math.round(Math.min(hiX, Math.max(minCardX, originX + dx))),
              y: Math.round(Math.max(8, originY + dy)),
            }
            setNotePosMap(prev => ({ ...prev, [card.ann.id]: latest }))
          }
          const onUp = () => {
            window.removeEventListener('pointermove', onMove)
            window.removeEventListener('pointerup', onUp)
            setDraggingCardId(null)
            if (moved) {
              dragMovedCardRef.current = card.ann.id
              setTimeout(() => {
                if (dragMovedCardRef.current === card.ann.id) dragMovedCardRef.current = null
              }, 0)
              setNotePosMap(prev => {
                const next = { ...prev, [card.ann.id]: latest }
                writeStoredNotePos(next)
                return next
              })
            }
          }
          window.addEventListener('pointermove', onMove)
          window.addEventListener('pointerup', onUp)
        }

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
            const noteChars = (entry.ann.note || '').length
            const estLines = Math.min(6, Math.max(1, Math.ceil(noteChars / 14)))
            const imgExtra = entry.ann.imageAnchor ? 20 : 0
            const estH = entry.editing
              ? (entry.ann.quote ? 136 : 112) + imgExtra
              : (46 + (entry.ann.quote ? 22 : 0) + imgExtra + estLines * 19)
            const w = entry.editing
              ? Math.max(floatingCardW, Math.min(256, paperWidth - 16))
              : floatingCardW
            const hiX = Math.max(minCardX, paperWidth + sideMarginWidth - w - 8)
            const custom = notePosMap[entry.ann.id]
            let x
            let y
            if (custom) {
              x = Math.round(Math.min(hiX, Math.max(minCardX, custom.x)))
              y = Math.round(Math.max(8, custom.y))
            } else {
              y = Math.max(8, Math.max(entry.bounds.y - 4, cursor))
              x = Math.round(Math.min(hiX, Math.max(minCardX, defaultCardX)))
              cursor = y + estH + 10
            }
            const card = { ...entry, x, y, top: y, w, estH, customPos: Boolean(custom) }
            cards.push(card)
            byId.set(entry.ann.id, card)
          }
          return { cards, byId }
        }, [canvasAnns, editingAnnId, previewShapes, paperWidth, notePosMap, floatingCardW, defaultCardX, minCardX, sideMarginWidth])
        const hasFloatingNotes = showLayer && shellWidth >= 560 && marginLayout.cards.length > 0
        const hasTocMargin = paperMaxWidth !== 'full' && shellWidth >= paperMaxWidth + 256
        const rightMarginWidth = Math.max(0, sideMarginWidth - 12)
        const tocDockedVisible = hasToc && hasTocMargin && tocOpen
        const tocMiniVisible = hasToc && hasTocMargin && !tocOpen
        const tocPopoverVisible = hasToc && !hasTocMargin && tocPopoverOpen
        const tocRailWidth = hasTocMargin ? Math.min(208, Math.max(156, Math.floor((shellWidth - paperMaxWidth) / 2) - 20)) : 244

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
        const editingAnn = visibleAnns.find(a => a.id === editingAnnId) ?? null
        const selectedAnn = canvasAnns.find(a => a.id === selectedAnnId) ?? null
        const isRunning = rt?.state === 'running' || rt?.state === 'needs_attention'
        const rtDot = rt?.state === 'running' ? 'ongoing' : rt?.state === 'needs_attention' ? ((rt.reason === 'error' || rt.reason === 'interrupted') ? 'error' : 'warning') : 'idle'

        const isBoard = memorial.kind === 'board'
        const hasDocBody = Boolean(String(memorial.revisions?.at(-1)?.body ?? '').trim())
        const switchKind = kind => {
          void store.operate({ action: 'set_memorial_kind', memorialId: memorial.id, kind })
            .catch(err => showToast(err?.message || String(err)))
        }
        const createBlankBoard = template => {
          if (!memorial.sessionId) return
          const nodes = template ? boardTemplateNodes(template, t) : null
          void store.operate({ action: 'create_board', sessionId: memorial.sessionId, ...(nodes ? { nodes } : {}) })
            .then(res => {
              const createdId = res?.result?.memorial?.id
              if (createdId) onSelectSessionMemorial?.(createdId)
              showToast(t(nodes ? 'templateBoardCreatedToast' : 'boardCreatedToast'), 'success')
            }, err => showToast(err?.message || String(err)))
        }

        const compact = shellWidth <= 600
        const viewItems = [
          ...(hasDocBody ? [{ id: 'kind', label: isBoard ? t('backToDoc') : t('openAsBoard') }] : []),
          ...(!isBoard && hasToc ? [{ id: 'toc', label: tocDockedVisible || tocPopoverVisible ? t('tocHide') : t('tocShow') }] : []),
          ...(!isBoard ? [
            { type: 'label', id: 'width-label', text: t('widthMenuLabel') },
            ...WIDTH_PRESETS.map(p => ({ id: `width:${p.id}`, label: `${t(p.key)} · ${p.detail}${paperMaxWidth === p.value ? ' ✓' : ''}` })),
            { type: 'separator', id: 'sep-mermaid-align' },
            { type: 'label', id: 'mermaid-align-label', text: t('mermaidAlignLabel') },
            ...MERMAID_ALIGN_PRESETS.map(p => ({ id: `mermaid-align:${p.id}`, label: `${t(p.key)}${mermaidAlign === p.id ? ' ✓' : ''}` })),
          ] : []),
        ]
        const moreItems = [
          ...(!isBoard || memorial.sessionId ? [{ id: 'create', label: t('readerCreate'), submenu: [
            ...(!isBoard ? [{ id: 'new-document', label: t('writeDocument') }] : []),
            ...(memorial.sessionId ? [
              { id: isCreatingNew ? 'cancel-new' : 'new', label: isCreatingNew ? `${t('generating')} (${t('cancelGen')})` : t(isBoard ? 'newMemorialBtn' : 'generateBtn') },
              { id: 'new-board', label: t('newBoardItem') },
              ...BOARD_TEMPLATES.map(tpl => ({ id: `new-board:${tpl.id}`, label: t(tpl.key) })),
            ] : []),
          ] }] : []),
          ...(compact ? [
            ...(!isDiffOpen ? [{ id: isFrozen ? 'unfreeze' : 'freeze', label: isFrozen ? t('unfreeze') : compareLabel || t('approveFreeze') }] : []),
            { id: 'review', label: memorial.reviewStatus === 'done' ? t('reopenReview') : t('markReviewed') },
          ] : []),
          ...(!isBoard && !isFrozen && memorial.sessionId ? [{ id: 'update', label: isGenerating ? t('cancelGen') : t('updateBtn') }] : []),
          ...(!isBoard && !isFrozen && memorial.sessionId && !isGenerating ? [{ id: 'update-custom', label: t('updateCustomItem') }] : []),
          ...(viewItems.length ? [{ id: 'view', label: t('readerView'), submenu: viewItems }] : []),
          ...(!isBoard || attachments.length ? [{ id: 'files', label: t('readerFiles'), submenu: [
            ...(!isBoard && !isFrozen ? [
              { id: 'upload', label: t('uploadAssetBtn') },
              { id: 'attach', label: t('addFileBtn') },
              ...(memorial.sessionId ? [{ id: 'recollect', label: t('recollectItem') }] : []),
            ] : []),
            ...attachments.map(att => ({ id: `att:${att.id}`, label: att.label })),
          ] }] : []),
          ...(!showInboxLink && memorial.sessionId ? [{ id: 'chat', label: `${t('boundChat')} · ${recipient}` }] : []),
          { type: 'separator', id: 'sep-edit' },
          { id: 'pin', label: memorial.pinned ? t('unpinItem') : t('pinItem') },
          { id: 'rename', label: t('renameItem') },
          ...(isBoard ? [] : [{ id: 'copy', label: t('copyMd') }]),
          { id: 'delete', label: t('deleteMemorial'), danger: true },
        ]

        const onMoreSelect = id => {
          setMoreMenuOpen(false)
          if (id === 'freeze') {
            void handleFreeze()
          } else if (id === 'unfreeze') {
            void handleUnfreeze()
          } else if (id === 'review') {
            const next = memorial.reviewStatus === 'done' ? 'unread' : 'done'
            void store.operate({ action: 'set_review_status', memorialId: memorial.id, reviewStatus: next, ...stamp })
              .then(() => {
                if (typeof onAfterMarkReviewed === 'function') onAfterMarkReviewed(memorial.id, next, false, showToast)
                else showToast(next === 'done' ? t('approvedToast') : t('reopenedToast'), 'success')
              }, err => showToast(err?.message || String(err)))
          } else if (id === 'pin') {
            const nextPinned = !memorial.pinned
            void store.operate({ action: 'pin_memorial', memorialId: memorial.id, pinned: nextPinned })
              .then(() => showToast(nextPinned ? t('pinnedToast') : t('unpinnedToast'), 'success'), err => showToast(err?.message || String(err)))
          } else if (id === 'rename') {
            setRenameTarget(memorial)
          } else if (id === 'kind') {
            switchKind(isBoard ? 'doc' : 'board')
          } else if (id === 'toc') {
            toggleToc()
          } else if (id === 'new-document') {
            openDocumentEditor({ sessionId: memorial.sessionId || '' })
          } else if (id === 'new') {
            setCustomGenModal('create')
          } else if (id === 'cancel-new') {
            store.cancelGenerate(`new:${memorial.sessionId}`)
          } else if (id === 'update') {
            if (isGenerating) store.cancelGenerate(memorial.id)
            else setUpdateConfirmTarget(memorial)
          } else if (id === 'update-custom') {
            setCustomGenModal('update')
          } else if (id === 'chat') {
            store.openSession(memorial.sessionId, 'chat')
          } else if (id === 'new-board') {
            createBlankBoard()
          } else if (id.startsWith('new-board:')) {
            createBlankBoard(id.slice(10))
          } else if (id === 'copy') {
            void copyToClipboard(`# ${memorial.title}\n\n${docMarkdown}`).then(ok => showToast(ok ? t('copied') : t('copyFailed'), ok ? 'success' : undefined))
          } else if (id === 'upload') {
            fileInputRef.current?.click?.()
          } else if (id === 'attach') {
            setAttachModal(true)
          } else if (id === 'recollect' && memorial.sessionId) {
            const prevVer = memorial.currentVersion
            void store.collect(memorial.sessionId, { memorialId: memorial.id }).then(json => {
              const nextVer = json?.memorial?.currentVersion ?? prevVer
              const diffAction = nextVer > prevVer && memorial.kind !== 'board'
                ? {
                    label: tf(t, 'viewChangesPair', { from: prevVer, to: nextVer }),
                    onClick: () => setDiffState({ memorialId: memorial.id, fromVersion: prevVer, toVersion: nextVer }),
                  }
                : null
              showToast(t('collectedToast'), 'success', diffAction)
            }, err => showToast(err?.message || String(err)))
          } else if (id.startsWith('width:')) {
            const presetId = id.slice(6)
            const picked = WIDTH_PRESETS.find(p => p.id === presetId)
            if (picked) updatePaperMaxWidth(picked.value)
          } else if (id.startsWith('mermaid-align:')) {
            setMermaidAlignPreference(id.slice(14))
          } else if (id.startsWith('att:')) {
            const hit = attachments.find(a => `att:${a.id}` === id)
            if (hit) openAttachmentInSidebar(memorial, hit, { onPreviewCanvas: setCanvasPreview })
          } else if (id === 'delete') {
            setDeleteTarget(memorial)
          }
        }

        const runExportAction = async (kind, selection = null) => {
          if (exportBusy) return
          setExportBusy(true)
          try {
            const tools = await loadExporter()
            const locale = ctx.locale?.getSnapshot?.()?.active === 'zh' ? 'zh' : 'en'
            const sourceEl = isBoard ? shellRef.current?.querySelector('.mmb-stage') : paperRef.current
            const sections = selection?.sections ?? null
            const exportOpts = {
              version: viewedVersion,
              includeAnnotations: sections ? Boolean(sections.annotations) : true,
              includeDecisions: sections ? Boolean(sections.decisions) : true,
              ...(sections ? { sections } : {}),
              ...(Array.isArray(selection?.bodyChapterIds) ? { bodyChapterIds: selection.bodyChapterIds } : {}),
              mermaidAlign,
              locale,
              sourceEl,
            }
            if (kind === 'copy-md') {
              const md = tools.buildExportMarkdown(memorial, exportOpts)
              const ok = await copyToClipboard(md)
              showToast(ok ? t('copied') : t('copyFailed'), ok ? 'success' : undefined)
            } else if (kind === 'dl-md') {
              tools.downloadMarkdown(memorial, exportOpts)
              showToast(t('exportedMdToast'), 'success')
            } else if (kind === 'dl-html') {
              tools.downloadHtml(memorial, exportOpts)
              showToast(t('exportedHtmlToast'), 'success')
            } else if (kind === 'pdf') {
              const ok = tools.printToPdf(memorial, exportOpts)
              if (!ok) showToast(tf(t, 'exportFailedToast', { msg: 'print' }))
            } else if (kind === 'png') {
              const res = await tools.exportLongPng(memorial, exportOpts)
              if (res?.ok) showToast(t('exportedPngToast'), 'success')
              else showToast(tf(t, 'exportFailedToast', { msg: res?.reason || 'png' }))
            }
            setExportOpen(false)
          } catch (err) {
            showToast(tf(t, 'exportFailedToast', { msg: err?.message || String(err) }))
          } finally {
            setExportBusy(false)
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
                const seen = target.id === memorial.id ? stamp : reviewStamp(readerCtx.memorial)
                void store.operate({ action: 'set_review_status', memorialId: target.id, reviewStatus: 'done', ...seen })
                  .then(() => {
                    if (target.id === memorial.id && typeof onAfterMarkReviewed === 'function') {
                      onAfterMarkReviewed(target.id, 'done', false, showToast)
                    } else {
                      showToast(t('approvedToast'), 'success')
                    }
                  }, err => showToast(err?.message || String(err)))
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
            items.push({
              id: target.frozen ? 'unfreeze' : 'freeze',
              label: target.frozen ? t('unfreeze') : t('reviewFirst'),
              icon: target.frozen ? h(IconTool, { kind: 'unlock', size: 13 }) : h(IconCheckCircleOutlineRegular, { size: 13 }),
            })
            handlers.set(target.frozen ? 'unfreeze' : 'freeze', () => {
              if (target.frozen) {
                void store.operate({ action: 'unfreeze', memorialId: target.id })
                  .then(() => showToast(t('unfrozenToast'), 'success'), err => showToast(err?.message || String(err)))
              } else {
                onSelectSessionMemorial?.(target.id)
              }
            })
            items.push({ id: 'rename', label: t('renameItem'), icon: h(IconEditOutlineRegular, { size: 13 }) })
            handlers.set('rename', () => setRenameTarget(target))
            if (target.sessionId && !target.frozen) {
              const targetGen = Boolean(store.getSnapshot()?.generating?.[target.id]?.startedAt > 0)
              items.push({ id: 'update', label: targetGen ? t('cancelGen') : t('updateBtn'), icon: h(IconSparkleRegular, { size: 13 }) })
              handlers.set('update', () => {
                if (targetGen) store.cancelGenerate(target.id)
                else setUpdateConfirmTarget(target)
              })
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
              handlers.set('sidebar', () => openAttachmentInSidebar(memorial, att, { preferSidebar: true }))
            }
            if (items.length > 0) items.push({ type: 'separator', id: 'sep-asset-del' })
            items.push({ id: 'remove', label: t('removeAttachment'), icon: h(IconTrashOutlineRegular, { size: 13 }), danger: true })
            handlers.set('remove', () => setRemoveAttTarget(att))
          }
          return items.length > 0 ? { items, handlers } : null
        }, [readerCtx, sessionMemorials, memorial, t, viewedVersion, onSelectSessionMemorial])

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

        const jumpToAnnotation = item => {
          setDiffState(null)
          setViewedVersionById(prev => ({ ...prev, [memorial.id]: item.observedVersion }))
          setShowLayer(true)
          setTool('read')
          setSelectedAnnId(null)
          setEditingAnnId(null)
          setFlashAnnId(item.id)
        }
        const renderRevisionNotes = rev => {
          if (!rev || rev.version <= 1) return null
          const notes = rev.addressedAnnotations ?? []
          return h('span', { className: 'mmp-revision-notes' },
            notes.length ? t('revisionNotes') : t('revisionNoNotes'),
            notes.map(ref => {
              const item = allAnns.find(a => a.id === ref.id)
              const text = (item?.note || item?.quote || '').trim()
              const label = text ? `${ref.shortId} · ${text.length > 48 ? `${text.slice(0, 48)}…` : text}` : ref.shortId
              return item?.shape && revisions.some(r => r.version === item.observedVersion)
                ? h('button', { type: 'button', key: ref.id, title: text || ref.shortId, onClick: () => jumpToAnnotation(item) }, label)
                : h('span', { key: ref.id }, label)
            }))
        }

        const renderTraySheet = () => h('div', { className: `mmp-tray-sheet${isConvView ? ' is-top' : ''}`, style: alignedContainerStyle },
          h('div', { className: 'mmp-tray-head' },
            h('span', { className: 'mmp-field-lbl' }, tf(t, 'trayToggle', { n: draftAnns.length })),
            draftAnns.length > 0 ? h(Button, {
              size: 'sm', variant: 'ghost',
              onClick: () => setConfirmClear(true),
            }, t('trayClear')) : null),
          draftAnns.length === 0 ? h('p', { className: 'mmp-caption' }, t('trayEmpty')) : h('div', { className: 'mmp-tray-items' },
            draftAnns.map(a => h('div', { key: a.id, className: 'mmp-tray-row' },
              h(Checkbox, {
                checked: a.enabled,
                label: tf(t, 'trayEnableLabel', { id: a.shortId }),
                onChange: () => void tryEdit({ action: 'toggle_annotation', annotationId: a.id }),
              }),
              h('button', {
                type: 'button',
                className: 'mmp-tray-jump',
                onClick: () => jumpToAnnotation(a),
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
                h(Button, { size: 'sm', variant: 'ghost', onClick: () => void requeueAnn(a.id) }, t('annRequeue')))))) : null)

        return h('div', {
          ref: shellRef,
          className: `mmp-reader-shell${toolbarDragging || resizingWidth ? ' is-dragging-ui' : ''}`,
          onPaste: handleShellPaste,
        },
        h('input', {
          ref: fileInputRef,
          type: 'file',
          multiple: true,
          accept: '.png,.jpg,.jpeg,.webp,.gif,.avif,.bmp,.ico,.svg,.pdf,.mp4,.webm,.md,.txt',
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
                  m.frozen ? h(IconTool, { kind: 'lock', size: 11, className: 'mmp-frozen-tab-ico' }) : null,
                  m.pinned ? h(IconPinOutlineRegular, { size: 11, className: 'mmp-pin-ico', 'aria-hidden': true }) : null,
                  h('span', { className: 'mmp-sess-tab-title', title: m.title }, m.title),
                  h('span', { className: 'mmp-ver-chip' }, `v${m.currentVersion}`),
                  draftCnt > 0 ? h('span', { className: 'mmp-dot-lbl is-ink' }, tf(t, 'draftCountTag', { n: draftCnt })) : null)
                }))) : null,

            h('header', { className: 'mmp-doc-topbar' },
              h('div', { className: 'mmp-row mmp-min0' },
                h(SourceButton, { source, t, onError: showToast }),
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
                  selectedId: isDiffOpen ? undefined : `v:${viewedVersion}`,
                  anchor: h(Button, { size: 'sm', variant: 'ghost', onClick: () => setVersionMenuOpen(v => !v) },
                    tf(t, 'versionSwitchLabel', { v: viewedVersion }), h(IconChevronDownOutlineRegular, { size: 12 })),
                  items: [
                    ...revisions.toReversed().map(r => {
                      const rel = formatRelTime(r.capturedAt, t)
                      const parts = [`v${r.version}`, formatAuthorLabel(r.author, t), rel].filter(Boolean)
                      return { id: `v:${r.version}`, label: parts.join(' · ') }
                    }),
                    ...(canCompare ? [
                      { type: 'separator', id: 'sep-compare' },
                      { id: 'compare', label: t('compareVersionsItem'), icon: h(IconFilesDiffOutlineRegular, { size: 13 }) },
                    ] : []),
                  ],
                  onSelect: itemId => {
                    setVersionMenuOpen(false)
                    if (itemId === 'compare') {
                      openVersionDiff()
                      return
                    }
                    const nextV = Number.parseInt(itemId.replace(/^v:/, ''), 10)
                    if (Number.isInteger(nextV)) {
                      setDiffState(null)
                      setViewedVersionById(prev => ({ ...prev, [memorial.id]: nextV }))
                    }
                  },
                }) : h('span', { className: 'mmp-ver-pill' }, `v${viewedVersion}`),
                canCompare ? wrapTip(t('compareBtn'), h(Button, {
                  size: 'sm',
                  variant: isDiffOpen ? 'outline' : 'ghost',
                  'aria-pressed': isDiffOpen,
                  'aria-label': t('compareBtn'),
                  icon: h(IconFilesDiffOutlineRegular, { size: 14 }),
                  onClick: () => {
                    if (isDiffOpen) exitVersionDiff(activeDiff.toVersion)
                    else openVersionDiff()
                  },
                }, h('span', { className: 'mmp-hide-sm' }, t('compareBtn'))), 'bottom') : null,
                isFrozen ? h('span', { className: 'mmp-frozen-pill' },
                  h(IconTool, { kind: 'lock', size: 11 }),
                  tf(t, 'frozenBadge', { v: frozenVer })) : null,
                !(isFrozen && memorial.reviewStatus === 'done') ? h(Tag, {
                  tone: memorial.reviewStatus === 'done' ? 'success' : (awaitingRevision ? 'neutral' : (memorial.reviewStatus === 'needs-decision' ? 'warning' : 'neutral')),
                  className: awaitingRevision ? 'is-awaiting' : undefined,
                }, memorial.reviewStatus === 'done' ? t('statusDone') : (awaitingRevision ? t('statusAwaiting') : (memorial.reviewStatus === 'needs-decision' ? t('statusNeedsDecision') : t('statusUnread')))) : null,
                isRunning ? h('span', { className: 'mmp-rt-pill' },
                  h(StateDot, { state: rtDot, size: rtDot === 'ongoing' ? undefined : 6 }),
                  h('span', { className: 'mmp-hide-sm' }, rt?.state === 'running' ? t('rtRunning') : t('rtAttention'))) : null,
                linkedTasks.length > 0 ? h('span', { className: 'mmp-task-group' },
                  wrapTip(
                    tf(t, 'linkedTaskTip', { id: linkedTasks[0].ident, title: linkedTasks[0].title }),
                    h('button', {
                      type: 'button',
                      className: 'mmp-task-chip',
                      'aria-label': tf(t, 'linkedTaskTip', { id: linkedTasks[0].ident, title: linkedTasks[0].title }),
                      onClick: () => openLinkedTask(linkedTasks[0].id),
                    },
                    h('span', { className: 'mmp-task-dot', style: { background: linkedTasks[0].stageColor }, 'aria-hidden': true }),
                    h('span', null, linkedTasks[0].relation),
                    h('span', { className: 'mmp-task-id', title: linkedTasks[0].title }, linkedTasks[0].title),
                    h('span', null, linkedTasks[0].ident),
                    linkedTasks[0].stageName ? h('span', null, linkedTasks[0].stageName) : null),
                    'bottom',
                  ),
                  linkedTasks.length > 1 ? h(Menu, {
                    open: taskMenuOpen,
                    onClose: () => setTaskMenuOpen(false),
                    portal: true,
                    align: 'start',
                    side: 'bottom',
                    anchor: h('button', {
                      type: 'button',
                      className: 'mmp-task-more',
                      'aria-label': tf(t, 'linkedTasksMore', { n: linkedTasks.length }),
                      'aria-expanded': taskMenuOpen,
                      onClick: () => setTaskMenuOpen(v => !v),
                    }, `+${linkedTasks.length - 1}`),
                    items: linkedTasks.map(tk => ({
                      id: tk.id,
                      label: [tk.relation, tk.title, tk.ident, tk.stageName].filter(Boolean).join(' · '),
                    })),
                    onSelect: id => {
                      setTaskMenuOpen(false)
                      openLinkedTask(id)
                    },
                  }) : null) : null,
                revision?.capturedAt ? h('span', { className: 'mmp-caption mmp-hide-sm' }, formatRelTime(revision.capturedAt, t)) : null),

              h('div', { className: 'mmp-doc-acts' },
                h('div', { className: 'mmp-doc-act-primary' },
                  !isBoard && !isDiffOpen && !isFrozen && revision?.version === memorial.currentVersion ? h(Button, {
                    size: 'sm', variant: 'outline',
                    onClick: () => openDocumentEditor({
                      memorialId: memorial.id, expectedVersion: revision.version, title: memorial.title,
                      workspacePath: memorial.workspacePath, body: revision.body ?? revision.summary?.conclusion ?? '',
                    }),
                  }, t('editDocument')) : null,
                  isBoard || isDiffOpen || isFrozen ? null : h(Button, {
                    size: 'sm',
                    variant: 'outline',
                    className: !toolbarCollapsed ? 'mmp-btn-toggled' : undefined,
                    'aria-pressed': !toolbarCollapsed,
                    icon: h(IconEditOutlineRegular, { size: 13 }),
                    onClick: toggleToolbarCollapse,
                  }, t('toolAnnotate')),
                  !compact && !isBoard && !isFrozen && memorial.sessionId && isGenerating ? h(Button, {
                    size: 'sm', variant: 'outline',
                    icon: h(IconCloseOutlineRegular, { size: 13 }),
                    onClick: () => onMoreSelect('update'),
                  }, `${t('generating')} (${t('cancelGen')})`) : null),
                h('div', { className: 'mmp-doc-act-cluster' },
                  !compact && !isFrozen && !isDiffOpen ? wrapTip(compareLabel || t('approveFreeze'), h(Button, {
                    size: 'sm',
                    variant: 'ghost',
                    disabled: freezeBusy,
                    icon: hasNewerVersion ? h(IconFilesDiffOutlineRegular, { size: 13 }) : h(IconTool, { kind: 'lock', size: 13 }),
                    onClick: () => void handleFreeze(),
                  }, freezeBusy ? t('freezing') : compareLabel || t('approveFreezeShort')), 'bottom') : null,
                  !compact ? h(Button, {
                    size: 'sm', variant: 'ghost',
                    icon: h(IconCheckCircleOutlineRegular, { size: 14 }),
                    'aria-pressed': memorial.reviewStatus === 'done',
                    onClick: () => onMoreSelect('review'),
                  }, memorial.reviewStatus === 'done' ? t('reopenReview') : t('markReviewed')) : null,
                  wrapTip(t('shareExport'), h(Button, {
                    size: 'sm',
                    variant: exportOpen ? 'outline' : 'ghost',
                    'aria-label': t('shareExport'),
                    'aria-haspopup': 'dialog',
                    'aria-expanded': exportOpen,
                    icon: h(IconTool, { kind: 'share', size: 14 }),
                    onClick: () => setExportOpen(true),
                  }, h('span', { className: 'mmp-hide-sm' }, t('shareExportShort'))), 'bottom'),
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
                  submenuBackLabel: t('menuBack'),
                  onSelect: onMoreSelect,
                })))),

            !isBoard && !isDiffOpen && isConvView && (isFrozen ? (canAsk || allAnns.length > 0 || trayOpen) : (hasPendingFeedback || allAnns.length > 0 || trayOpen)) ? h('div', { className: 'mmp-conv-dispatch' },
              h('div', { className: 'mmp-conv-dispatch-inner', style: alignedContainerStyle },
                h('div', { className: 'mmp-row mmp-min0 mmp-wrap' },
                  dispatchLabel,
                  (draftAnns.length > 0 || sentAnns.length > 0 || trayOpen) ? h(Button, {
                    size: 'sm',
                    variant: enabledDrafts.length > 0 || trayOpen ? 'outline' : 'ghost',
                    'aria-expanded': trayOpen,
                    onClick: () => setTrayOpen(v => !v),
                  }, tf(t, 'trayToggle', { n: enabledDrafts.length })) : null,
                  !isFrozen && pickedCount > 0 ? h(Tag, { tone: 'neutral', className: 'mmp-picked-tag' }, tf(t, 'pickedCountTag', { n: pickedCount })) : null,
                  !isFrozen ? h('span', { className: 'mmp-caption mmp-hide-sm mmp-ellip' }, t('convComposerHint')) : null),
                h('div', { className: 'mmp-row' },
                  hasSideChatTab() && memorial.sessionId ? wrapTip(t('sendSideChat'), h(Button, {
                    size: 'sm', variant: 'ghost', 'aria-label': t('sendSideChat'),
                    icon: h(IconNewChatOutlineRegular, { size: 14 }),
                    onClick: () => openSideChat(memorial),
                  }), 'bottom') : null,
                  h(Button, {
                    size: 'sm', variant: isFrozen ? 'primary' : 'outline', className: 'mmp-reply-btn', disabled: sending || !memorial.sessionId || !canAsk,
                    title: t('askOnlyHint'),
                    icon: h(IconQuestionOutlineRegular, { size: 13 }),
                    onClick: () => void handleQuickDispatch('ask-only'),
                  }, t('sendAsk')),
                  !isFrozen ? h(Button, {
                    size: 'sm', variant: 'primary', className: 'mmp-reply-btn', disabled: sending || !memorial.sessionId || !hasPendingFeedback,
                    icon: h(IconPaperPlaneOutlineRegular, { size: 13 }),
                    onClick: () => void handleQuickDispatch('revise'),
                  }, sending ? t('sending') : t('sendRevise')) : null))) : null,

            !isDiffOpen && isConvView && trayOpen ? renderTraySheet() : null,

            hasNewerVersion && !isDiffOpen ? h('div', { className: 'mmp-update-strip', role: 'status' },
              h('div', { className: 'mmp-col' },
                h('span', null, tf(t, 'newVersionBanner', { latest: memorial.currentVersion, viewed: viewedVersion })),
                renderRevisionNotes(latestRev)),
              h('div', { className: 'mmp-update-acts' },
                canCompare ? h(Button, {
                  size: 'sm',
                  variant: 'outline',
                  icon: h(IconFilesDiffOutlineRegular, { size: 13 }),
                  onClick: () => openVersionDiff(viewedVersion, memorial.currentVersion),
                }, t('viewChangesBtn')) : null,
                h(Button, { size: 'sm', variant: 'primary', onClick: () => setViewedVersionById(prev => ({ ...prev, [memorial.id]: memorial.currentVersion })) }, tf(t, 'switchToLatest', { latest: memorial.currentVersion })))) : null,

            generatingInfo?.error ? h('div', { className: 'mmp-err-strip', role: 'alert' },
              h('span', null, generatingInfo.error),
              h(Button, { size: 'sm', variant: 'ghost', 'aria-label': t('close'), icon: h(IconCloseOutlineRegular, { size: 12 }), onClick: () => store.cancelGenerate(memorial.id) })) : null,

            newGeneratingInfo?.error && memorial.sessionId ? h('div', { className: 'mmp-err-strip', role: 'alert' },
              h('span', null, newGeneratingInfo.error),
              h(Button, { size: 'sm', variant: 'ghost', 'aria-label': t('close'), icon: h(IconCloseOutlineRegular, { size: 12 }), onClick: () => store.cancelGenerate(`new:${memorial.sessionId}`) })) : null,

            isFrozen && !isDiffOpen ? h('div', { className: 'mmp-frozen-strip', role: 'status' },
              h('div', { className: 'mmp-row mmp-min0' },
                h('span', { className: 'mmp-frozen-ico', 'aria-hidden': true }, h(IconTool, { kind: 'lock', size: 13 })),
                h('span', { className: 'mmp-frozen-msg' }, tf(t, isBoard ? 'frozenBannerBoard' : 'frozenBanner', { v: frozenVer }))),
              h('div', { className: 'mmp-update-acts' },
                h(Button, {
                  size: 'sm',
                  variant: 'outline',
                  disabled: freezeBusy,
                  icon: h(IconTool, { kind: 'unlock', size: 13 }),
                  onClick: () => void handleUnfreeze(),
                }, freezeBusy ? t('unfreezing') : t('unfreeze')))) : null,

            !isBoard && !isDiffOpen && !isFrozen && !toolbarCollapsed ? h('div', {
              ref: dockRef,
              className: 'mmp-tool-dock',
            },
            h('div', {
              ref: pillRef,
              className: `mmp-tool-pill${toolbarDragging ? ' is-dragging' : ''}`,
              role: 'toolbar',
              'aria-label': t('annotationTools'),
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
            SHAPE_COLORS.map(c => wrapTip(t(COLOR_LABELS[c]), h('button', {
              key: c,
              type: 'button',
              className: `mmp-color-dot${inkColor === c ? ' is-active' : ''}`,
              style: { '--ink': COLOR_CSS[c] },
              'aria-label': t(COLOR_LABELS[c]),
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
              'aria-pressed': showLayer,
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
            !isBoard && !isDiffOpen && hasToc ? h('div', { className: `mmp-toc-anchor${tocPopoverVisible ? ' is-pop' : ''}` },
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

          isBoard ? h(BoardHost, {
            memorial,
            feedback: { replyText, setReplyText, clearReply, staleReply, targetLabel, recipient, stamp },
            onToast: showToast,
            onOpenCanvas: node => openAttachmentInSidebar(memorial, { kind: 'canvas', path: node?.path, label: node?.title || node?.path }, { onPreviewCanvas: setCanvasPreview }),
            t,
          }) : (isDiffOpen ? h(DiffHost, {
            memorial,
            fromVersion: activeDiff.fromVersion,
            toVersion: activeDiff.toVersion,
            paperMaxWidth,
            isConvView,
            shellWidth,
            onChangePair: (fromV, toV) => setDiffState({ memorialId: memorial.id, fromVersion: fromV, toVersion: toV }),
            onExit: exitVersionDiff,
            onRestoreVersion: handleRestoreVersion,
            onJumpAnnotation: jumpToAnnotation,
            onToast: showToast,
            t,
          }) : h('div', {
            ref: scrollRef,
            className: `mmp-doc-scroll${isConvView ? ' is-conv' : ''}${hasFloatingBar ? ' has-float-bar' : ''}`,
          },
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
                }, memorial.title),
              renderRevisionNotes(revision)),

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
                            onClick: () => openAttachmentInSidebar(memorial, att, { onPreviewCanvas: setCanvasPreview }),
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
                            onClick: () => openAttachmentInSidebar(memorial, att, { preferSidebar: true }),
                          }, h(IconRightUpOutlineRegular, { size: 13 })), 'top') : null,
                          wrapTip(t('assetRemove'), h('button', {
                            type: 'button',
                            className: 'mmp-asset-btn',
                            'aria-label': t('assetRemove'),
                            onClick: () => setRemoveAttTarget(att),
                          }, h(IconTrashOutlineRegular, { size: 12 })), 'top'))))
                  }))) : null,

              decisionSections.length > 0 ? h('section', { className: 'mmp-decisions', 'aria-label': t('decisionTitle') },
                decisionSections.map(sec => {
                  const picked = Array.isArray(pickedDraft?.[sec.id]) ? pickedDraft[sec.id] : []
                  const rawTitle = typeof sec.title === 'string' ? sec.title.trim() : ''
                  const titleText = !rawTitle || rawTitle.toLowerCase() === 'options' ? t('decisionOptionsTitle') : rawTitle
                  const rawPrompt = typeof sec.prompt === 'string' ? sec.prompt.trim() : ''
                  const promptText = !rawPrompt || rawPrompt.toLowerCase() === 'choose the preferred option'
                    ? t('decisionDefaultPrompt')
                    : rawPrompt
                  return h('div', { key: sec.id, className: 'mmp-dec-block' },
                    h('div', { className: 'mmp-dec-head' },
                      h('div', { className: 'mmp-dec-head-row' },
                        h('h3', { className: 'mmp-dec-title' }, titleText),
                        sec.multiSelect ? h('span', { className: 'mmp-dec-mode' }, t('decisionMultiHint')) : null),
                      promptText ? h('p', { className: 'mmp-dec-prompt' }, promptText) : null),
                    h('div', {
                      className: 'mmp-dec-opts',
                      role: sec.multiSelect ? 'group' : 'radiogroup',
                      'aria-label': titleText,
                    },
                    sec.options.map(opt => {
                      const selected = picked.includes(opt.id)
                      const optDesc = typeof opt.description === 'string' ? opt.description.trim() : ''
                      return h('button', {
                        key: opt.id,
                        type: 'button',
                        className: `mmp-dec-opt${selected ? ' is-selected' : ''}`,
                        role: sec.multiSelect ? 'checkbox' : 'radio',
                        'aria-checked': selected,
                        disabled: isFrozen || freezeBusy || hasNewerVersion,
                        onClick: () => {
                          if (isFrozen) return
                          const next = sec.multiSelect
                            ? (selected ? picked.filter(id => id !== opt.id) : [...picked, opt.id])
                            : (selected ? [] : [opt.id])
                          setPickedDraft(prev => {
                            const updated = { ...prev }
                            if (next.length === 0) delete updated[sec.id]
                            else updated[sec.id] = next
                            return updated
                          })
                          void tryEdit({ action: 'set_picked_options', sectionId: sec.id, optionIds: next, ...stamp })
                        },
                      },
                      h('span', {
                        className: `mmp-dec-ind ${sec.multiSelect ? 'is-check' : 'is-radio'}${selected ? ' is-selected' : ''}`,
                        'aria-hidden': true,
                      }, sec.multiSelect && selected ? h(IconCheckOutlineRegular, { size: 11 }) : null),
                      h('span', { className: 'mmp-dec-copy' },
                        h('span', { className: 'mmp-dec-line' },
                          h('span', { className: 'mmp-dec-opt-title' }, opt.title),
                          opt.recommended ? h('span', { className: 'mmp-dec-rec' }, t('decisionRecommended')) : null),
                        optDesc ? h('span', { className: 'mmp-dec-opt-desc' }, optDesc) : null))
                    })))
                }),
                h('div', { className: 'mmp-dec-foot' },
                  h('span', { className: 'mmp-dec-foot-hint' },
                    isFrozen
                      ? tf(t, 'decisionFrozenHint', { v: frozenVer })
                      : t(hasNewerVersion ? 'staleChoice' : 'decisionFreezeHint')),
                  isFrozen
                    ? h(Button, {
                      size: 'sm',
                      variant: 'outline',
                      className: 'mmp-dec-cta',
                      disabled: freezeBusy,
                      icon: h(IconTool, { kind: 'unlock', size: 13 }),
                      onClick: () => void handleUnfreeze(),
                    }, freezeBusy ? t('unfreezing') : t('unfreeze'))
                    : h(Button, {
                      size: 'sm',
                      variant: 'primary',
                      className: 'mmp-dec-cta',
                      disabled: freezeBusy,
                      icon: h(IconCheckCircleOutlineRegular, { size: 13 }),
                      onClick: () => void handleFreeze(),
                    }, freezeBusy ? t('freezing') : compareLabel || t('approveFreeze')))) : null),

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
            !isFrozen ? h('button', {
              type: 'button',
              className: 'mmp-sel-act is-ink',
              onMouseDown: e => e.preventDefault(),
              onClick: () => addSelectionAnnotation('fix'),
            },
            h('span', { className: 'mmp-sel-dot', 'aria-hidden': true }),
            h(IconEditOutlineRegular, { size: 13 }),
            h('span', null, t('selAnnotate'))) : null,
            !isFrozen ? h('button', {
              type: 'button',
              className: 'mmp-sel-act',
              onMouseDown: e => e.preventDefault(),
              onClick: () => addSelectionAnnotation('question'),
            },
            h(IconQuestionOutlineRegular, { size: 13 }),
            h('span', null, t('selAsk'))) : null,
            !isFrozen ? h('span', { className: 'mmp-sel-sep', 'aria-hidden': true }) : null,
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
              hasFloatingNotes ? marginLayout.cards.map(card => {
                const isFocused = card.ann.id === editingAnnId || card.ann.id === hoveredAnnId || card.ann.id === selectedAnnId || card.ann.id === draggingCardId
                if (!isFocused && !card.customPos) return null
                const seg = connectRects(card.bounds, { x: card.x, y: card.y, w: card.w, h: card.estH })
                if (!seg) return null
                const color = COLOR_CSS[card.ann.shape?.color] || COLOR_CSS.vermilion
                return h('line', {
                  key: `conn-${card.ann.id}`,
                  x1: seg.x1,
                  y1: seg.y1,
                  x2: seg.x2,
                  y2: seg.y2,
                  stroke: color,
                  strokeWidth: isFocused ? 1.35 : 1.1,
                  strokeDasharray: '3 3',
                  opacity: isFocused ? 0.72 : 0.28,
                  pointerEvents: 'none',
                })
              }) : (editingAnn && editingAnn.shape && rightMarginWidth >= 244 ? (() => {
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
              if (hasFloatingNotes && isSel && marginLayout.byId.has(a.id)) return null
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
                id: `${markerPrefix}-pin-${a.id}`,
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
            hasFloatingNotes ? marginLayout.cards.map(card => h(MarginNoteCard, {
              key: `mc-${card.ann.id}`,
              item: card.ann,
              editing: card.editing,
              active: hoveredAnnId === card.ann.id || selectedAnnId === card.ann.id,
              highlighted: flashAnnId === card.ann.id,
              floating: true,
              dragging: draggingCardId === card.ann.id,
              customPos: card.customPos,
              style: { left: `${card.x}px`, top: `${card.y}px`, width: `${card.w}px` },
              onStartDrag: e => startNoteCardDrag(e, card),
              onResetPos: () => resetNoteCardPos(card.ann.id),
              onStartEdit: () => {
                if (dragMovedCardRef.current === card.ann.id) return
                setSelectedAnnId(card.ann.id)
                setEditingAnnId(card.ann.id)
              },
              onUpdate: updateAnn,
              onDelete: removeAnn,
              onRequeue: requeueAnn,
              onClose: () => setEditingAnnId(null),
              onEnter: () => setHoveredAnnId(card.ann.id),
              onLeave: () => setHoveredAnnId(cur => (cur === card.ann.id ? null : cur)),
              t,
            })) : null,
            !hasFloatingNotes && editingAnn && editingAnn.shape ? h(InlineNotePopover, {
              item: editingAnn,
              bounds: shapeBounds(effectiveShapeOf(editingAnn), paperWidth),
              paperWidth,
              rightMargin: rightMarginWidth,
              onUpdate: updateAnn,
              onDelete: removeAnn,
              onClose: () => setEditingAnnId(null),
              t,
            }) : null) : null),
          !hasFloatingNotes && showLayer && marginLayout.cards.some(c => Boolean(c.ann.note)) ? h('section', {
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
              onUpdate: updateAnn,
              onDelete: removeAnn,
              onRequeue: requeueAnn,
              onClose: () => setEditingAnnId(null),
              onEnter: () => setHoveredAnnId(card.ann.id),
              onLeave: () => setHoveredAnnId(cur => (cur === card.ann.id ? null : cur)),
              t,
            })))) : null)),

          !isConvView && !isBoard && !isDiffOpen ? h('footer', { className: 'mmp-reply-dock' },
            trayOpen ? renderTraySheet() : null,
            h('div', { className: 'mmp-reply-bar', style: alignedContainerStyle },
              dispatchLabel,
              staleReply ? h('span', { className: 'mmp-caption', role: 'status' }, staleReply) : null,
              h(Button, {
                size: 'sm',
                variant: enabledDrafts.length > 0 ? 'outline' : 'ghost',
                'aria-expanded': trayOpen,
                onClick: () => setTrayOpen(v => !v),
              }, tf(t, 'trayToggle', { n: enabledDrafts.length })),
              pickedCount > 0 ? h(Tag, { tone: 'neutral', className: 'mmp-picked-tag' }, tf(t, 'pickedCountTag', { n: pickedCount })) : null,
              h('div', { className: 'mmp-reply-input-wrap' },
                h(Input, {
                  value: replyText,
                  disabled: !memorial.sessionId,
                  placeholder: isFrozen ? t('replyPhFrozen') : (isRunning ? t('queueHint') : t('replyPh')),
                  onChange: e => setReplyText(e.target.value),
                  onKeyDown: onReplyKeyDown,
                })),
              h('div', { className: 'mmp-row' },
                hasSideChatTab() && memorial.sessionId ? wrapTip(t('sendSideChat'), h(Button, {
                  size: 'sm', variant: 'ghost', 'aria-label': t('sendSideChat'),
                  icon: h(IconNewChatOutlineRegular, { size: 14 }),
                  onClick: () => openSideChat(memorial),
                })) : null,
                h(Button, {
                  size: 'sm', variant: isFrozen ? 'primary' : 'outline', className: 'mmp-reply-btn', disabled: sending || !memorial.sessionId || !canAsk || Boolean(staleReply),
                  title: t('askOnlyHint'),
                  icon: h(IconQuestionOutlineRegular, { size: 13 }),
                  onClick: () => void handleQuickDispatch('ask-only'),
                }, t('sendAsk')),
                !isFrozen ? h(Button, {
                  size: 'sm', variant: 'primary', className: 'mmp-reply-btn', disabled: sending || !memorial.sessionId || !hasPendingFeedback || Boolean(staleReply),
                  icon: h(IconPaperPlaneOutlineRegular, { size: 13 }),
                  onClick: () => void handleQuickDispatch('revise'),
                }, sending ? t('sending') : t('sendRevise')) : null))) : null,

          toast?.action ? h('div', { className: 'mmp-toast-jump' },
            h(Button, { size: 'sm', variant: 'outline', icon: h(IconRightUpOutlineRegular, { size: 12 }), onClick: () => { toast.action.onClick(); setToast(null) } }, toast.action.label)) : null,

          canvasPreview ? h(CanvasPreviewModal, {
            target: canvasPreview,
            onOpenSidebar: memorial.sessionId && hasCanvasTab()
              ? path => openAttachmentInSidebar(memorial, { kind: 'canvas', path }, { preferSidebar: true })
              : null,
            onOpenFile: memorial.sessionId
              ? path => openFileInSidebar(memorial, path)
              : null,
            onToast: showToast,
            onClose: () => setCanvasPreview(null),
            t,
          }) : null,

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

          confirmClear && draftAnns.length ? h(Modal, {
            open: true,
            title: t('trayClear'),
            tone: 'warning',
            closeLabel: t('cancel'),
            className: 'mmp-modal mmp-modal-sm',
            contentClassName: 'mmp-modal-body',
            onClose: () => { if (!clearingDrafts) setConfirmClear(false) },
            footer: h(React.Fragment, null,
              h(Button, { size: 'sm', variant: 'outline', disabled: clearingDrafts, 'data-modal-autofocus': true, onClick: () => setConfirmClear(false) }, t('cancel')),
              h(Button, { size: 'sm', variant: 'primary', className: 'mmp-danger-fill', disabled: clearingDrafts, onClick: async () => {
                setClearingDrafts(true)
                await tryEdit({ action: 'clear_draft_annotations' })
                setClearingDrafts(false)
                setConfirmClear(false)
              } }, t('trayClear'))),
          }, tf(t, 'clearDraftsConfirm', { n: draftAnns.length })) : null,

          attachModal ? h(AttachFileModal, {
            onClose: () => setAttachModal(false),
            onAdd: async ({ path, label }) => {
              await store.operate({ action: 'add_attachment', memorialId: memorial.id, path, label })
              setAttachModal(false)
            },
            t,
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

          renderUpdateConfirmModal({
            target: updateConfirmTarget,
            t,
            onClose: () => setUpdateConfirmTarget(null),
            onConfirm: () => {
              const target = updateConfirmTarget
              setUpdateConfirmTarget(null)
              if (target?.sessionId) runGenerateBg({ sessionId: target.sessionId, memorialId: target.id })
            },
          }),

          removeAttTarget ? h(Modal, {
            open: true,
            tone: 'warning',
            title: t('removeAttConfirmTitle'),
            description: tf(t, 'removeAttConfirmDesc', { name: removeAttTarget.label || removeAttTarget.path || removeAttTarget.id }),
            closeLabel: t('cancel'),
            className: 'mmp-modal mmp-modal-sm',
            contentClassName: 'mmp-modal-body',
            onClose: () => { if (!removingAtt) setRemoveAttTarget(null) },
            footer: h(React.Fragment, null,
              h(Button, { size: 'sm', variant: 'outline', disabled: removingAtt, 'data-modal-autofocus': true, onClick: () => setRemoveAttTarget(null) }, t('cancel')),
              h(Button, {
                size: 'sm',
                variant: 'primary',
                className: 'mmp-danger-fill',
                disabled: removingAtt,
                onClick: async () => {
                  const att = removeAttTarget
                  if (!att || removingAtt) return
                  setRemovingAtt(true)
                  try {
                    await store.operate({ action: 'remove_attachment', memorialId: memorial.id, attachmentId: att.id })
                    setRemoveAttTarget(null)
                  } catch (err) {
                    showToast(err?.message || String(err))
                  } finally {
                    setRemovingAtt(false)
                  }
                },
              }, t('removeAttachment'))),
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

          exportOpen ? h(ExportModal, {
            key: `${memorial.id}:${viewedVersion}:${isBoard ? 'board' : 'doc'}`,
            memorial,
            revision,
            viewedVersion,
            isBoard,
            busy: exportBusy,
            onClose: () => { if (!exportBusy) setExportOpen(false) },
            onExport: runExportAction,
            t,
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

      function MemorialLoadNotice({ error, onRetry, t }) {
        return h('div', { className: 'mmp-load-notice' },
          error ? h(React.Fragment, null,
            h('p', { role: 'alert', className: 'mmp-err' }, tf(t, 'failedMemorials', { msg: error })),
            h(Button, { size: 'sm', variant: 'outline', onClick: onRetry }, t('retryLoad')))
            : h('p', { role: 'status', className: 'mmp-caption' }, t('loadingMemorials')))
      }

      function InboxPage() {
        const t = useT()
        const snap = useSlice(store, s => ({
          loaded: s.loaded,
          loading: s.loading,
          error: s.error,
          memorials: s.state?.memorials ?? [],
          autoAdvanceOnReview: Boolean(s.state?.settings?.autoAdvanceOnReview),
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
        const [updateConfirmTarget, setUpdateConfirmTarget] = React.useState(null)
        const [bulkDoneConfirm, setBulkDoneConfirm] = React.useState(null)
        const [bulkDoneBusy, setBulkDoneBusy] = React.useState(false)
        const listRef = React.useRef(null)
        const [inboxToast, setInboxToast] = React.useState(null)
        const inboxToastSeqRef = React.useRef(0)
        const ctxSeqRef = React.useRef(0)
        const reviewedRef = React.useRef(null)
        const dragStamp = React.useRef(null)
        const seenStamp = m => reviewedRef.current?.id === m.id ? reviewedRef.current.stamp : reviewStamp(m)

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
              const dataUrl = await readFileAsDataUrl(file, t)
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
            showInboxToast(tf(t, 'generatedToast', {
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

        const matchesFilter = React.useMemo(() => {
          const q = query.trim().toLowerCase()
          const sfId = sessionFilter?.id || ''
          return item => {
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
          }
        }, [filter, query, sessionFilter?.id])
        const filtered = React.useMemo(() => snap.memorials.filter(matchesFilter), [snap.memorials, matchesFilter])
        const lastNavSeqRef = React.useRef(0)
        const focusRequest = snap.focusTarget?.navigate && snap.focusTarget.memorialId ? snap.focusTarget : null
        const requested = focusRequest ? resolveTarget(snap.memorials, focusRequest) : null
        const missing = Boolean(focusRequest && !requested)
        React.useLayoutEffect(() => {
          if (!focusRequest || !requested || !(focusRequest.seq > lastNavSeqRef.current)) return
          const hit = requested
          lastNavSeqRef.current = focusRequest.seq
          if (focusRequest.inbox) {
            setFilter(focusRequest.inbox.filter ?? 'all')
            setQuery(focusRequest.inbox.query ?? '')
            setSessionFilter(focusRequest.inbox.sessionFilter ?? null)
          } else if (!matchesFilter(hit)) {
            setFilter('all')
            setQuery('')
            setSessionFilter(null)
          }
          setMobileView('detail')
          const scrollCard = () => {
            if (typeof document === 'undefined') return
            document.getElementById(`mmp-card-${hit.id}`)?.scrollIntoView?.({ block: 'nearest' })
          }
          if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
            window.requestAnimationFrame(scrollCard)
          } else {
            scrollCard()
          }
        }, [focusRequest, requested, matchesFilter])
        const editorCtrl = useInlineDocumentEditor(t, saved => {
          if (!matchesFilter(saved)) { setFilter('all'); setQuery(''); setSessionFilter(null) }
          store.selectMemorial(saved.id)
          setMobileView('detail')
          showInboxToast(t('savedDocToast'), 'success')
        })
        const openDocumentEditor = editorCtrl.open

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
                title: item.sessionId ? sessionLabel(item, t) : t('rtUnlinked'),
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

        const filterKey = `${filter}\0${query}\0${sessionFilter?.id || ''}`
        const lastActiveRef = React.useRef({ id: null, filterKey: '', selectedId: null })
        const active = missing ? null : (focusRequest?.seq > lastNavSeqRef.current ? requested : null)
          ?? filtered.find(m => m.id === snap.selectedId)
          ?? (lastActiveRef.current.filterKey === filterKey
              && lastActiveRef.current.selectedId === snap.selectedId
              && lastActiveRef.current.id
            ? snap.memorials.find(m => m.id === lastActiveRef.current.id) ?? null
            : null)
          ?? displayList[0]
          ?? null
        React.useLayoutEffect(() => {
          lastActiveRef.current = { id: active?.id ?? null, filterKey, selectedId: snap.selectedId }
        }, [active?.id, filterKey, snap.selectedId])

        const activeSessionMemorials = React.useMemo(
          () => (active?.sessionId ? snap.memorials.filter(m => m.sessionId === active.sessionId) : []),
          [active?.sessionId, snap.memorials],
        )

        const onAfterMarkReviewed = React.useCallback((memorialId, nextStatus, focusNext = false, _notify = null, isCurrent = true) => {
          if (nextStatus !== 'done') {
            showInboxToast(t('reopenedToast'), 'success')
            return
          }
          if (!snap.autoAdvanceOnReview) {
            showInboxToast(t('approvedToast'), 'success')
            return
          }
          const nextItem = findNextUnreadMemorial(displayList, memorialId)
          if (isCurrent && nextItem) {
            store.selectMemorial(nextItem.id)
            if (focusNext) document.getElementById(`mmp-card-${nextItem.id}`)?.focus()
            showInboxToast(t('approvedNextToast'), 'success')
          } else if (!nextItem) {
            showInboxToast(t('approvedAllDoneToast'), 'success')
          } else {
            showInboxToast(t('approvedToast'), 'success')
          }
        }, [snap.autoAdvanceOnReview, displayList, showInboxToast, t])

        React.useEffect(() => {
          if (typeof window === 'undefined' || editorCtrl.isEditing || missing) return undefined
          const runInboxAction = (list, step) => {
            const cards = list.querySelectorAll('button.mmp-list-item')
            const focusedIdx = cards ? Array.prototype.indexOf.call(cards, document.activeElement) : -1
            const current = displayList[focusedIdx] ?? active
            if (!current) return false
            if (step) {
              if (displayList.length === 0) return false
              const idx = focusedIdx >= 0 ? focusedIdx : displayList.indexOf(current)
              const nextIdx = Math.max(0, Math.min(displayList.length - 1, idx + step))
              store.selectMemorial(displayList[nextIdx].id)
              if (focusedIdx >= 0) cards[nextIdx]?.focus()
              else cards[nextIdx]?.scrollIntoView?.({ block: 'nearest' })
            } else {
              const next = current.reviewStatus === 'done' ? 'unread' : 'done'
              void store.operate({ action: 'set_review_status', memorialId: current.id, reviewStatus: next, ...seenStamp(current) })
                .then(() => onAfterMarkReviewed(current.id, next, focusedIdx >= 0, null, current.id === active?.id || focusedIdx >= 0), err => showInboxToast(err?.message || String(err)))
            }
            return true
          }
          const onInboxKeyDown = e => {
            if (e.defaultPrevented || e.isComposing || e.keyCode === 229 || e.metaKey || e.ctrlKey || e.altKey) return
            const target = e.target
            if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [contenteditable="true"], .ProseMirror, .xterm'))) return
            const list = listRef.current
            const root = list?.closest('.mmp-inbox')
            if (!root || root.closest('[inert], [hidden], [aria-hidden="true"]') || !root.getClientRects().length) return
            if ((typeof isBehindModal === 'function' && isBehindModal(root)) || document.querySelector('[role="dialog"][aria-modal="true"], [data-menu-popup], [role="menu"]')) return
            if (target !== document.body && !root.contains(target)) return
            if (e.key === '/' && !e.shiftKey) {
              if (shouldIgnoreShortcut(e, true, root)) return
              const searchEl = root.querySelector('.mmp-search-wrap input')
              if (searchEl instanceof HTMLElement && searchEl.getClientRects().length > 0) {
                e.preventDefault()
                searchEl.focus()
                searchEl.select?.()
              }
              return
            }
            if (e.shiftKey) return
            const k = e.key.toLowerCase()
            if (k === 'escape' && query && list.contains(target)) { e.preventDefault(); setQuery(''); return }
            if (k === 'enter') {
              if (shouldIgnoreShortcut(e, false, root) || (active?.kind === 'board' && !list.contains(target)) || !active) return
              e.preventDefault()
              editorCtrl.guardAction(() => { store.selectMemorial(active.id); setMobileView('detail') })
              return
            }
            const step = k === 'j' || k === 'arrowdown' ? 1 : (k === 'k' || k === 'arrowup' ? -1 : 0)
            if ((!step && k !== 'm') || (k === 'm' && e.repeat) || shouldIgnoreShortcut(e, true, root)) return
            if (active?.kind === 'board' && !list.contains(target)) return
            if (runInboxAction(list, step)) e.preventDefault()
          }
          window.addEventListener('keydown', onInboxKeyDown)
          return () => window.removeEventListener('keydown', onInboxKeyDown)
        }, [displayList, active, query, editorCtrl, onAfterMarkReviewed, showInboxToast, missing])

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
                void store.operate({ action: 'set_review_status', memorialId: m.id, reviewStatus: 'done', ...seenStamp(ctxMenu.memorial) })
                  .then(() => onAfterMarkReviewed(m.id, 'done', false, null, m.id === active?.id), err => showInboxToast(err?.message || String(err)))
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
            items.push({
              id: m.frozen ? 'unfreeze' : 'freeze',
              label: m.frozen ? t('unfreeze') : t('reviewFirst'),
              icon: m.frozen ? h(IconTool, { kind: 'unlock', size: 13 }) : h(IconCheckCircleOutlineRegular, { size: 13 }),
            })
            handlers.set(m.frozen ? 'unfreeze' : 'freeze', () => {
              if (m.frozen) {
                void store.operate({ action: 'unfreeze', memorialId: m.id })
                  .then(() => showInboxToast(t('unfrozenToast'), 'success'), err => showInboxToast(err?.message || String(err)))
              } else {
                editorCtrl.guardAction(() => { store.selectMemorial(m.id); setMobileView('detail') })
              }
            })
            items.push({ id: 'rename', label: t('renameItem'), icon: h(IconEditOutlineRegular, { size: 13 }) })
            handlers.set('rename', () => setRenameTarget(m))
            if (m.sessionId && !m.frozen) {
              const mGen = Boolean(snap.generating?.[m.id]?.startedAt > 0)
              items.push({ id: 'update', label: mGen ? t('cancelGen') : t('updateBtn'), icon: h(IconSparkleRegular, { size: 13 }) })
              handlers.set('update', () => {
                if (mGen) store.cancelGenerate(m.id)
                else setUpdateConfirmTarget(m)
              })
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
              handlers.set('only-sess', () => setSessionFilter({ id: m.sessionId, title: sessionLabel(m, t) }))
            }
            items.push({ type: 'separator', id: 'sep-in-3' })
            items.push({ id: 'delete', label: t('deleteMemorial'), icon: h(IconTrashOutlineRegular, { size: 13 }), danger: true })
            handlers.set('delete', () => setDeleteTarget(m))
          } else if (ctxMenu.kind === 'group') {
            if (ctxMenu.sessionId) {
              items.push({ id: 'grp-chat', label: t('openChat'), icon: h(IconRightUpOutlineRegular, { size: 13 }) })
              handlers.set('grp-chat', () => store.openSession(ctxMenu.sessionId, 'chat'))
            }
          }
          const sessionId = ctxMenu.memorial?.sessionId || ctxMenu.sessionId
          if (sessionId || ctxMenu.kind === 'group') {
            const pending = snap.memorials.filter(m => (m.sessionId || '') === (sessionId || '') && m.reviewStatus !== 'done')
            const pendingIds = pending.map(m => m.id)
            items.push({
              id: 'bulk-done',
              label: t(sessionId ? 'bulkReviewSession' : 'bulkReviewGroup'),
              icon: h(IconCheckCircleOutlineRegular, { size: 13 }),
              ...(pendingIds.length === 0 ? { disabled: true } : {}),
            })
            handlers.set('bulk-done', () => {
              if (pendingIds.length === 0) return
              const expectedById = Object.fromEntries(pending.map(m => [m.id, seenStamp(m)]))
              setBulkDoneConfirm({ ids: pendingIds, expectedById, isSession: Boolean(sessionId) })
            })
          }
          return items.length > 0 ? { items, handlers } : null
        }, [ctxMenu, snap.memorials, snap.generating, active?.id, onAfterMarkReviewed, showInboxToast, t])

        const onSearchKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Escape' && query) { e.preventDefault(); setQuery('') }
        }

        const openInboxMenu = (e, target) => {
          e.preventDefault()
          e.stopPropagation()
          const triggerEl = e.currentTarget
          const { left, bottom } = triggerEl.getBoundingClientRect()
          const atPointer = e.type === 'contextmenu' && (e.clientX || e.clientY)
          setCtxMenu({ id: ++ctxSeqRef.current, ...target, x: atPointer ? e.clientX : left, y: atPointer ? e.clientY : bottom, triggerEl })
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
          const label = item.sessionId ? sessionLabel(item, t) : ''
          const showSessLabel = !hideSessionLabel && Boolean(label && (sessCount > 1 || label !== item.title))
          const sessLabelText = sessCount > 1
            ? tf(t, 'fromSessionCount', { title: label, n: sessCount })
            : label
          const isDragging = dragId === item.id
          const isFileDrop = fileDropCardId === item.id
          const dropCls = dropTarget?.id === item.id ? ` is-drop-${dropTarget.pos}` : ''
          const menuTarget = { kind: 'memorial', memorial: item }
          return h('div', { key: item.id, className: 'mmp-card-row' }, h('button', {
            id: `mmp-card-${item.id}`, type: 'button',
            draggable: true,
            className: `mmp-list-item${isSelected ? ' is-active' : ''}${isActionable ? ' is-unread' : ''}${isDragging ? ' is-dragging' : ''}${dropCls}${isFileDrop ? ' is-file-drop' : ''}`,
            'aria-current': isSelected ? 'true' : undefined,
            onClick: () => editorCtrl.guardAction(() => { store.selectMemorial(item.id); setMobileView('detail') }),
            onDragStart: e => {
              dragStamp.current = { id: item.id, ...seenStamp(item) }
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
            onContextMenu: e => openInboxMenu(e, menuTarget),
          },
          h('div', { className: 'mmp-list-head' },
            isActionable ? h('span', { className: `mmp-status-dot is-${statusTone}`, 'aria-hidden': true }) : null,
            item.pinned ? h(IconPinOutlineRegular, { size: 12, className: 'mmp-pin-ico', 'aria-hidden': true }) : null,
            h('span', { className: 'mmp-list-title', title: item.title }, item.title)),
          isFileDrop ? h('span', { className: 'mmp-card-drop-hint' }, t('dropFilesToCard')) : null,
          showSessLabel ? h('span', { className: 'mmp-list-sess mmp-ellip', title: sessLabelText }, sessLabelText) : null,
          latest?.summary?.conclusion ? h('p', { className: 'mmp-list-excerpt', title: latest.summary.conclusion }, latest.summary.conclusion) : null,
          h('div', { className: 'mmp-list-foot' },
            h('div', { className: 'mmp-list-meta' },
              item.frozen ? h('span', { className: 'mmp-status-chip is-frozen' },
                h(IconTool, { kind: 'lock', size: 10 }),
                tf(t, 'frozenBadge', { v: item.frozenVersion ?? item.currentVersion })) : null,
              !(item.frozen && statusTone === 'done') ? h('span', { className: `mmp-status-chip is-${statusTone}` },
                statusTone === 'decision'
                  ? t('statusNeedsDecision')
                  : (statusTone === 'unread' ? t('statusUnread') : (statusTone === 'awaiting' ? t('statusAwaiting') : t('statusDone')))) : null,
              h('span', { className: 'mmp-ver-chip' }, `v${item.currentVersion}`),
              draftCount > 0 ? h('span', { className: 'mmp-dot-lbl is-ink' }, tf(t, 'trayToggle', { n: draftCount })) : null,
              activeRt ? h('span', { className: 'mmp-rt-mini' },
                h(StateDot, { state: rtInfo.state === 'running' ? 'ongoing' : (rtInfo.reason === 'error' || rtInfo.reason === 'interrupted') ? 'error' : 'warning', size: rtInfo.state === 'running' ? undefined : 7 }),
                rtInfo.state === 'running' ? t('rtRunning') : t('rtAttention')) : null),
            h('span', { className: 'mmp-list-time' }, formatRelTime(item.updatedAt, t)))),
          h(Button, {
            className: 'mmp-card-menu', size: 'sm', variant: 'ghost',
            'aria-label': tf(t, 'memorialActions', { title: item.title }),
            'aria-haspopup': 'menu', 'aria-expanded': ctxMenu?.memorial?.id === item.id,
            icon: h(IconEllipsisOutlineRegular, { size: 14 }),
            onClick: e => openInboxMenu(e, menuTarget),
          }))
        }

        const retryLoad = () => void store.refresh({ force: true })
        if (missing && !editorCtrl.isEditing) return h(TargetNotice, {
          snap, onRetry: retryLoad, t,
          onList: () => { store.selectMemorial(null); setMobileView('list'); setSidebarCollapsed(false) },
        })
        if (!snap.loaded) return h(MemorialLoadNotice, { error: snap.error, onRetry: retryLoad, t })
        return h('div', { className: 'mmp-inbox-frame' },
          snap.error ? h(MemorialLoadNotice, { error: snap.error, onRetry: retryLoad, t }) : null,
          editorCtrl.discardModal,
          h('section', {
          className: `mmp-inbox${mobileView === 'detail' && (active || editorCtrl.isEditing) ? ' is-detail' : ''}${sidebarCollapsed ? ' is-collapsed' : ''}${resizingSide ? ' is-resizing-side' : ''}`,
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
              h(IconMemorial, { size: 18 }),
              h('h1', { className: 'mmp-side-title' }, t('inboxTitle')),
              snap.memorials.length > 0 ? h('span', { className: 'mmp-side-count' }, String(snap.memorials.length)) : null),
            h('div', { className: 'mmp-row mmp-side-actions' },
              wrapTip(t('writeDocument'), h(Button, {
                size: 'sm', variant: 'ghost', 'aria-label': t('writeDocument'),
                icon: h(IconNewChatOutlineRegular, { size: 14 }),
                onClick: () => { setMobileView('detail'); openDocumentEditor({ sessionId: sessionFilter?.id || '' }) },
              }), 'bottom'),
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
                    if (dragStamp.current?.id !== srcId) return
                    void store.operate({ action: 'set_review_status', memorialId: srcId, reviewStatus: st.key, ...dragStamp.current })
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
          h('div', { id: 'mmp-inbox-list', ref: listRef, className: 'mmp-list', role: 'tabpanel', 'aria-labelledby': `mmp-f-${filter}` },
            filtered.length === 0
              ? h('div', { className: 'mmp-empty-list' },
                h('p', { className: 'mmp-caption' }, snap.memorials.length === 0 ? t('emptyInboxTitle') : t('emptyFilter')),
                snap.memorials.length === 0 ? h(Button, { size: 'sm', variant: 'outline', onClick: () => { setMobileView('detail'); openDocumentEditor({ sessionId: '' }) } }, t('writeDocument')) : null)
              : (groupedSections
                ? groupedSections.map(grp => {
                  const grpRt = grp.sessionId ? snap.runtime[grp.sessionId] : null
                  const grpActiveRt = grpRt?.state === 'running' || grpRt?.state === 'needs_attention'
                  return h('div', { key: grp.key, className: 'mmp-group' },
                    h('button', {
                      type: 'button', className: 'mmp-group-head',
                      'aria-label': tf(t, 'sessionActions', { title: grp.title }),
                      'aria-haspopup': 'menu', 'aria-expanded': ctxMenu?.kind === 'group' && ctxMenu.sessionId === grp.sessionId,
                      onClick: e => openInboxMenu(e, { kind: 'group', sessionId: grp.sessionId }),
                      onContextMenu: e => openInboxMenu(e, { kind: 'group', sessionId: grp.sessionId }),
                    },
                      grpActiveRt ? h(StateDot, { state: grpRt.state === 'running' ? 'ongoing' : (grpRt.reason === 'error' || grpRt.reason === 'interrupted') ? 'error' : 'warning', size: grpRt.state === 'running' ? undefined : 7 }) : null,
                      h('span', { className: 'mmp-group-title mmp-ellip', title: grp.title }, grp.title),
                      h('span', { className: 'mmp-group-count' }, String(grp.items.length)),
                      h(IconEllipsisOutlineRegular, { size: 14, 'aria-hidden': true })),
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
          editorCtrl.isEditing
            ? editorCtrl.renderHost(readStoredPaperWidth())
            : (active
              ? h(MemorialReader, {
                memorial: active, openDocumentEditor, reviewedRef,
                inbox: { filter, query, sessionFilter },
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
                  h('p', { className: 'mmp-empty-desc' }, t('emptyInboxDesc')))))),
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
        }) : null,
        renderUpdateConfirmModal({
          target: updateConfirmTarget,
          t,
          onClose: () => setUpdateConfirmTarget(null),
          onConfirm: () => {
            const target = updateConfirmTarget
            setUpdateConfirmTarget(null)
            if (target?.sessionId) runInboxGenerate({ sessionId: target.sessionId, memorialId: target.id })
          },
        }),
        bulkDoneConfirm ? h(Modal, {
          open: true,
          tone: 'warning',
          title: t(bulkDoneConfirm.isSession ? 'bulkReviewSession' : 'bulkReviewGroup'),
          description: tf(t, bulkDoneConfirm.isSession ? 'bulkReviewSessionDesc' : 'bulkReviewGroupDesc', { n: bulkDoneConfirm.ids.length }),
          closeLabel: t('cancel'),
          className: 'mmp-modal mmp-modal-sm',
          contentClassName: 'mmp-modal-body',
          onClose: () => { if (!bulkDoneBusy) setBulkDoneConfirm(null) },
          footer: h(React.Fragment, null,
            h(Button, { size: 'sm', variant: 'outline', disabled: bulkDoneBusy, 'data-modal-autofocus': true, onClick: () => setBulkDoneConfirm(null) }, t('cancel')),
            h(Button, {
              size: 'sm',
              variant: 'primary',
              disabled: bulkDoneBusy,
              onClick: async () => {
                const ids = bulkDoneConfirm.ids
                if (!ids?.length || bulkDoneBusy) return
                setBulkDoneBusy(true)
                try {
                  const res = await store.operate({ action: 'bulk_review_status', memorialIds: ids, reviewStatus: 'done', expectedById: bulkDoneConfirm.expectedById })
                  setBulkDoneConfirm(null)
                  const n = res?.result?.updatedCount ?? ids.length
                  if (n > 0) showInboxToast(tf(t, 'bulkReviewedToast', { n }), 'success')
                } catch (err) {
                  showInboxToast(err?.message || String(err))
                } finally {
                  setBulkDoneBusy(false)
                }
              },
            }, t('markReviewed'))),
        }) : null))
      }

      const sameMemorialList = (a, b) => a === b
        || (Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((item, idx) => Object.is(item, b[idx])))

      const convSnapEq = (a, b) => Object.is(a, b)
        || (Boolean(a && b)
          && Object.is(a.loaded, b.loaded)
          && Object.is(a.loading, b.loading)
          && Object.is(a.missing, b.missing)
          && Object.is(a.error, b.error)
          && Object.is(a.memorial, b.memorial)
          && Object.is(a.autoAdvanceOnReview, b.autoAdvanceOnReview)
          && Object.is(a.rt, b.rt)
          && Object.is(a.focusTarget, b.focusTarget)
          && Object.is(a.generatingInfo, b.generatingInfo)
          && Object.is(a.newGeneratingInfo, b.newGeneratingInfo)
          && sameMemorialList(a.sessionMemorials, b.sessionMemorials))

      function ConversationMemorialView({ sessionId }) {
        return h(SessionMemorialView, { key: sessionId, sessionId })
      }

      function SessionMemorialView({ sessionId }) {
        const t = useT()
        const snap = useSlice(store, s => {
          const sessionMemorials = sessionId ? (s.state?.memorials ?? []).filter(m => m.sessionId === sessionId) : []
          const preferredId = sessionId ? (s.selectedBySession?.[sessionId] ?? null) : null
          const target = s.focusTarget?.navigate && s.focusTarget.sessionId === sessionId && s.focusTarget.memorialId ? s.focusTarget : null
          const active = target ? resolveTarget(sessionMemorials, target)
            : (preferredId ? sessionMemorials.find(m => m.id === preferredId) : null) ?? sessionMemorials[0] ?? null
          return {
            loaded: s.loaded,
            loading: s.loading,
            missing: Boolean(target && !active),
            error: s.error,
            memorial: active,
            autoAdvanceOnReview: Boolean(s.state?.settings?.autoAdvanceOnReview),
            sessionMemorials,
            rt: sessionId ? (s.runtime?.[sessionId] ?? null) : null,
            focusTarget: s.focusTarget,
            generatingInfo: active ? (s.generating?.[active.id] ?? null) : null,
            newGeneratingInfo: sessionId ? (s.generating?.[`new:${sessionId}`] ?? null) : null,
          }
        }, convSnapEq)
        const [collecting, setCollecting] = React.useState(false)
        const [customOpen, setCustomOpen] = React.useState(false)
        const editorCtrl = useInlineDocumentEditor(t, saved => {
          if (sessionId) store.selectSessionMemorial(sessionId, saved.id)
        })
        const openDocumentEditor = editorCtrl.open
        const [templateMenuOpen, setTemplateMenuOpen] = React.useState(false)
        const [err, setErr] = React.useState('')

        const onSessionMarkReviewed = React.useCallback((memorialId, nextStatus, _focusNext = false, notify = null) => {
          if (nextStatus !== 'done') {
            notify?.(t('reopenedToast'), 'success')
            return
          }
          if (!snap.autoAdvanceOnReview) {
            notify?.(t('approvedToast'), 'success')
            return
          }
          const nextItem = findNextUnreadMemorial(snap.sessionMemorials, memorialId)
          if (nextItem) {
            store.selectSessionMemorial(sessionId, nextItem.id)
            notify?.(t('approvedNextToast'), 'success')
          } else {
            notify?.(snap.sessionMemorials.length > 1 ? t('approvedAllDoneToast') : t('approvedToast'), 'success')
          }
        }, [snap.autoAdvanceOnReview, snap.sessionMemorials, sessionId, t])
        const createBoard = template => {
          if (!sessionId) return
          const nodes = template ? boardTemplateNodes(template, t) : null
          void store.operate({ action: 'create_board', sessionId, ...(nodes ? { nodes } : {}) })
            .then(res => {
              const createdId = res?.result?.memorial?.id
              if (createdId) store.selectSessionMemorial(sessionId, createdId)
            }, error => setErr(error?.message || String(error)))
        }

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
          void store.generate(payload).catch(error => {
            if (error?.name !== 'AbortError') setErr(error?.message || String(error))
          })
        }

        const retryLoad = () => void store.refresh({ force: true, sessionId })
        if (snap.missing && !editorCtrl.isEditing) return h(TargetNotice, {
          snap, onRetry: retryLoad, t, onList: () => store.openPanel(null),
        })
        if (!snap.loaded) return h(MemorialLoadNotice, { error: snap.error, onRetry: retryLoad, t })
        const loadError = snap.error ? h(MemorialLoadNotice, { error: snap.error, onRetry: retryLoad, t }) : null
        if (editorCtrl.isEditing) {
          return h('section', { className: 'mmp-conv-root', 'aria-label': t('inboxTitle') },
            loadError,
            editorCtrl.renderHost(readStoredPaperWidth()),
            editorCtrl.discardModal)
        }
        if (snap.memorial) {
          return h('section', { className: 'mmp-conv-root', 'aria-label': t('inboxTitle') },
            loadError, editorCtrl.discardModal,
            h(MemorialReader, {
              memorial: snap.memorial, openDocumentEditor,
              sessionMemorials: snap.sessionMemorials,
              onSelectSessionMemorial: id => store.setFocusTarget({ sessionId, memorialId: id }),
              onAfterMarkReviewed: onSessionMarkReviewed,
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
        return h('section', { className: 'mmp-conv-root mmp-create-wrap', 'aria-label': t('inboxTitle') },
          loadError, editorCtrl.discardModal,
          h('div', { className: 'mmp-create-card' },
            h('div', { className: 'mmp-create-head' },
              h('div', { className: 'mmp-create-badge', 'aria-hidden': true }, h(IconMemorial, { size: 20 })),
              h('div', { className: 'mmp-col mmp-gap-xs' },
                h('h3', { className: 'mmp-create-title' }, t('emptySessionTitle')),
                h('p', { className: 'mmp-create-desc' }, t('emptySessionDesc')))),
            isGen
              ? h('div', { className: 'mmp-create-progress', role: 'status' },
                h('div', { className: 'mmp-row mmp-min0' },
                  h(StateDot, { state: 'ongoing' }),
                  h('span', { className: 'mmp-create-status' }, t('creatingSilentStatus'))),
                h(Button, {
                  size: 'sm', variant: 'outline',
                  icon: h(IconCloseOutlineRegular, { size: 13 }),
                  onClick: () => store.cancelGenerate(`new:${sessionId}`),
                }, t('cancelGen'))) : null,
            h('div', { className: 'mmp-row mmp-wrap' },
              h(Button, {
                size: 'sm', variant: 'primary', disabled: !sessionId,
                icon: h(IconEditOutlineRegular, { size: 14 }),
                onClick: () => openDocumentEditor({ sessionId }),
              }, t('writeDocument')),
              !isGen ? h(React.Fragment, null,
                h(Button, {
                  size: 'sm', variant: 'outline', disabled: collecting || !sessionId,
                  icon: h(IconSparkleRegular, { size: 14 }),
                  onClick: () => setCustomOpen(true),
                }, t('generateBtn')),
                h(Button, {
                  size: 'sm', variant: 'outline', disabled: collecting || !sessionId,
                  icon: h(IconPaperclipOutlineRegular, { size: 14 }),
                  onClick: () => void handleCollect(),
                }, collecting ? t('collecting') : t('collectBtn')),
                h(Button, {
                  size: 'sm', variant: 'outline', disabled: collecting || !sessionId,
                  onClick: () => createBoard(),
                }, t('newBoardItem')),
                h(Menu, {
                  open: templateMenuOpen,
                  onClose: () => setTemplateMenuOpen(false),
                  portal: true,
                  dense: true,
                  anchor: h(Button, {
                    size: 'sm', variant: 'ghost', disabled: collecting || !sessionId,
                    'aria-haspopup': 'menu', 'aria-expanded': templateMenuOpen,
                    onClick: () => setTemplateMenuOpen(v => !v),
                  }, t('boardTemplateBtn'), h(IconChevronDownOutlineRegular, { size: 12 })),
                  items: BOARD_TEMPLATES.map(tpl => ({ id: tpl.id, label: t(tpl.key) })),
                  onSelect: id => {
                    setTemplateMenuOpen(false)
                    createBoard(id)
                  },
                })) : null),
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
            t,
          }) : null)
      }

      function SettingsSection() {
        const t = useT()
        const [loading, setLoading] = React.useState(true)
        const [saving, setSaving] = React.useState(false)
        const [savingToggle, setSavingToggle] = React.useState(false)
        const [groups, setGroups] = React.useState([])
        const [failures, setFailures] = React.useState([])
        const [defaultPrompt, setDefaultPrompt] = React.useState('')
        const [routeVal, setRouteVal] = React.useState('')
        const [effort, setEffort] = React.useState('')
        const [customPrompt, setCustomPrompt] = React.useState('')
        const [autoAdvanceOnReview, setAutoAdvanceOnReview] = React.useState(false)
        const [savedSnap, setSavedSnap] = React.useState({ routeVal: '', effort: '', customPrompt: '' })
        const [statusMsg, setStatusMsg] = React.useState('')
        const [err, setErr] = React.useState('')
        const [toggleStatusMsg, setToggleStatusMsg] = React.useState('')
        const [toggleErr, setToggleErr] = React.useState('')

        const load = React.useCallback(async () => {
          setLoading(true)
          setErr('')
          setToggleErr('')
          setToggleStatusMsg('')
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
            setAutoAdvanceOnReview(Boolean(s.autoAdvanceOnReview))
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

        const saveAutoAdvance = async next => {
          setSavingToggle(true)
          setToggleErr('')
          setToggleStatusMsg('')
          try {
            const res = await store.saveSettings({ autoAdvanceOnReview: Boolean(next) })
            setAutoAdvanceOnReview(Boolean(res?.settings?.autoAdvanceOnReview))
            setToggleStatusMsg(t('settingsSaved'))
          } catch (error) {
            setToggleErr(error?.message || String(error))
          } finally {
            setSavingToggle(false)
          }
        }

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

        const [promptDiffOpen, setPromptDiffOpen] = React.useState(false)
        const [confirmLoadDefault, setConfirmLoadDefault] = React.useState(false)

        const onPromptKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
            e.preventDefault()
            if (dirty && !saving) void save()
          }
        }

        const promptDiffBase = customPrompt !== savedSnap.customPrompt
          ? (savedSnap.customPrompt || defaultPrompt)
          : defaultPrompt
        const hasPromptDiff = Boolean(DiffBlock && promptDiffBase && customPrompt !== promptDiffBase)
        const settingsDiffLabels = {
          codeLabel: t('diffCodeLabel'),
          wrapLabel: t('diffWrapLabel'),
          unwrapLabel: t('diffUnwrapLabel'),
          copy: t('diffCopy'),
          copied: t('diffCopied'),
          collapseAria: t('diffCollapseAria'),
          expandAria: n => tf(t, 'diffExpandAria', { n }),
          collapse: t('diffCollapse'),
          expand: n => tf(t, 'diffExpand', { n }),
        }

        return h('section', { className: 'mmp-set-root', 'aria-label': t('settingsTitle') },
          h('div', { className: 'mmp-set-head' },
            h('div', { className: 'mmp-col mmp-gap-xs mmp-min0' },
              h('h3', { className: 'mmp-set-title' }, t('settingsTitle')),
              h('p', { className: 'mmp-body-note' }, t('settingsDesc'))),
            h('div', { className: 'mmp-set-head-acts' },
              h(Button, { size: 'sm', variant: 'outline', disabled: loading || saving || savingToggle, icon: h(IconRefreshOutlineRegular, { size: 14 }), onClick: () => void load() }, t('refresh')),
              h(Button, { size: 'sm', variant: 'primary', disabled: loading || saving || !dirty, onClick: () => void save() }, saving ? t('settingsSaving') : t('save')))),
          statusMsg ? h('span', { className: 'mmp-caption', role: 'status' }, statusMsg) : null,
          err ? h('p', { className: 'mmp-err', role: 'alert' }, err) : null,
          loading ? h('p', { className: 'mmp-caption' }, t('settingsLoading')) : h('div', { className: 'mmp-col mmp-gap-md' },
            failures.length > 0 ? h('p', { className: 'mmp-caption' }, t('settingsPartial')) : null,
            h('div', { className: 'mmp-set-card mmp-col mmp-gap-xs' },
              h('div', { className: 'mmp-set-switch-row' },
                h('div', { className: 'mmp-col mmp-gap-xs mmp-min0 mmp-set-switch-copy' },
                  h('span', { className: 'mmp-field-lbl' }, t('settingsAutoAdvanceLabel')),
                  h('p', { id: 'mmp-set-auto-advance-hint', className: 'mmp-caption' }, t('settingsAutoAdvanceHint'))),
                h(Switch, {
                  checked: autoAdvanceOnReview,
                  disabled: savingToggle || saving,
                  label: t('settingsAutoAdvanceLabel'),
                  describedBy: 'mmp-set-auto-advance-hint',
                  onChange: next => void saveAutoAdvance(next),
                })),
              toggleStatusMsg ? h('span', { className: 'mmp-caption' }, toggleStatusMsg) : null,
              toggleErr ? h('p', { className: 'mmp-err', role: 'alert' }, toggleErr) : null),
            h('div', { className: 'mmp-set-card mmp-col mmp-gap-md' },
              h('div', { className: 'mmp-set-row' },
                h('div', { className: 'mmp-col mmp-gap-xs mmp-min0' },
                  h('span', { className: 'mmp-field-lbl' }, t('settingsModelLabel')),
                  h('p', { className: 'mmp-caption' }, t('settingsModelHint'))),
                h('div', { className: 'mmp-set-ctrl' },
                  h(NativeSelect, { value: routeVal, options: buildModelOptions(groups, routeVal, t), disabled: saving, ariaLabel: t('settingsModelLabel'), onChange: next => { setRouteVal(next); setEffort(''); setStatusMsg('') } }))),
              efforts.length > 0 ? h('div', { className: 'mmp-set-row is-div' },
                h('span', { className: 'mmp-field-lbl' }, t('settingsEffortLabel')),
                h('div', { className: 'mmp-set-ctrl' },
                  h(NativeSelect, { value: effort, options: effortOptions, disabled: saving, ariaLabel: t('settingsEffortLabel'), onChange: next => { setEffort(next); setStatusMsg('') } }))) : null),
            h('div', { className: 'mmp-set-card mmp-col mmp-gap-xs' },
              h('div', { className: 'mmp-sec-head' },
                h('label', { className: 'mmp-field-lbl', htmlFor: 'mmp-set-prompt' }, t('settingsPromptLabel')),
                h('div', { className: 'mmp-row' },
                  hasPromptDiff ? h(Button, { size: 'sm', variant: promptDiffOpen ? 'outline' : 'ghost', disabled: saving, onClick: () => setPromptDiffOpen(v => !v) }, t(promptDiffOpen ? 'settingsDiffHide' : 'settingsDiffShow')) : null,
                  defaultPrompt ? h(Button, {
                    size: 'sm',
                    variant: 'ghost',
                    disabled: saving,
                    onClick: () => {
                      if (customPrompt.trim() && customPrompt !== defaultPrompt) setConfirmLoadDefault(true)
                      else { setCustomPrompt(defaultPrompt); setStatusMsg('') }
                    },
                  }, t('settingsLoadDefault')) : null,
                  customPrompt ? h(Button, { size: 'sm', variant: 'ghost', disabled: saving, onClick: () => { setCustomPrompt(''); setStatusMsg('') } }, t('settingsClearPrompt')) : null)),
              promptDiffOpen && hasPromptDiff ? h(DiffBlock, {
                diffs: [{ path: t('settingsPromptLabel'), oldText: promptDiffBase, newText: customPrompt }],
                maxLines: 16,
                labels: settingsDiffLabels,
              }) : null,
              h('textarea', { id: 'mmp-set-prompt', className: 'mmp-textarea', rows: 8, disabled: saving, value: customPrompt, placeholder: t('settingsPromptPh'), onChange: e => { setCustomPrompt(e.target.value); setStatusMsg('') }, onKeyDown: onPromptKeyDown }),
              h('p', { className: 'mmp-caption' }, t('settingsPromptNote'))),
            confirmLoadDefault ? h(Modal, {
              open: true,
              tone: 'warning',
              title: t('settingsLoadDefaultTitle'),
              description: t('settingsLoadDefaultDesc'),
              closeLabel: t('cancel'),
              onClose: () => setConfirmLoadDefault(false),
              footer: h(React.Fragment, null,
                h(Button, { size: 'sm', variant: 'outline', onClick: () => setConfirmLoadDefault(false) }, t('cancel')),
                h(Button, {
                  size: 'sm',
                  variant: 'primary',
                  onClick: () => {
                    setCustomPrompt(defaultPrompt)
                    setStatusMsg('')
                    setConfirmLoadDefault(false)
                  },
                }, t('settingsLoadDefaultConfirm'))),
            }, DiffBlock ? h(DiffBlock, {
              diffs: [{ path: t('settingsPromptLabel'), oldText: customPrompt, newText: defaultPrompt }],
              maxLines: 16,
              labels: settingsDiffLabels,
            }) : null) : null))
      }

      return {
        InboxPage,
        ConversationMemorialView,
        SettingsSection,
        dispose() {
          disposeEn?.()
          disposeZh?.()
          boardViews?.dispose?.()
          editorViews?.dispose?.()
          diffViews?.dispose?.()
        },
      }
    }

    return { createMemorialViews, _internal: { findNextUnreadMemorial } }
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

.mmp-inbox-frame{container:mmp-inbox / inline-size;display:flex;flex-direction:column;width:100%;height:100%;min-height:0;min-width:0}
[data-platform=darwin] .mmp-inbox-frame{box-sizing:border-box;padding-top:var(--dsh-frame-top-clearance,0px)}
.mmp-load-notice{flex:none;display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:12px 16px;overflow-wrap:anywhere}
.mmp-load-notice p{margin:0}
.mmp-inbox{flex:1 1 auto;display:grid;grid-template-columns:var(--mmp-side-w,328px) minmax(0,1fr);height:100%;min-height:0;overflow:hidden;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.mmp-inbox.is-collapsed{grid-template-columns:minmax(0,1fr)}
.mmp-inbox.is-collapsed .mmp-sidebar{display:none}
.mmp-inbox.is-resizing-side{user-select:none;-webkit-user-select:none;cursor:col-resize}
.mmp-conv-root{display:flex;flex-direction:column;flex:1 0 auto;min-height:100%;width:100%;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.mmp-sidebar{position:relative;display:flex;flex-direction:column;min-height:0;border-right:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.mmp-side-resizer{position:absolute;top:0;right:-4px;bottom:0;width:9px;cursor:col-resize;z-index:20;touch-action:none}
.mmp-side-resizer::after{content:'';position:absolute;top:0;bottom:0;left:4px;width:2px;background:transparent;transition:background-color 140ms}
.mmp-inbox.is-resizing-side .mmp-side-resizer::after{background:var(--dsw-alias-state-business-primary)}
.mmp-side-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:12px 12px 8px}
.mmp-side-actions{gap:2px;flex:none}
.mmp-side-actions button{width:26px;height:26px;min-width:26px;padding:0}
.mmp-side-title{margin:0;white-space:nowrap;flex-shrink:0;font-size:20px;line-height:28px;font-weight:500;letter-spacing:-.015em;color:var(--dsw-alias-label-primary)}
.mmp-side-count{font-size:11.5px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);padding:1px 6px;border-radius:999px;background:var(--dsw-alias-bg-layer-2)}
.mmp-side-controls{display:flex;flex-direction:column;gap:8px;padding:0 12px 10px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.mmp-side-controls [role="tab"]{white-space:nowrap;padding-inline:8px;font-variant-numeric:tabular-nums}
.mmp-drop-statuses{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.mmp-drop-pill{display:flex;align-items:center;justify-content:center;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;height:28px;padding:0 6px;border:1px dashed var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11.5px;font-weight:500;transition:border-color 110ms,background-color 110ms,color 110ms}
.mmp-drop-pill.is-over{border-style:solid;border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-tertiary,var(--dsw-alias-interactive-bg-hover));color:var(--dsw-alias-state-business-primary)}
.mmp-drop-pill.is-decision.is-over{border-color:var(--dsw-alias-state-warn-primary);background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.mmp-drop-pill.is-done.is-over{border-color:var(--dsw-alias-state-success-primary);background:var(--dsw-alias-state-success-tertiary,var(--dsw-alias-interactive-bg-hover));color:var(--dsw-alias-state-success-primary)}
.mmp-sess-filter-bar{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0;padding:4px 8px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-2);font-size:12px;color:var(--dsw-alias-label-secondary)}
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
.mmp-group-head{display:flex;align-items:center;gap:6px;padding:2px 8px;min-height:32px;width:100%;min-width:0;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;text-align:left;cursor:pointer}
.mmp-group-title{flex:1 1 auto;font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-secondary)}
.mmp-group-count{flex:none;font-size:11px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);padding:0 5px;border-radius:999px;background:var(--dsw-alias-bg-layer-2)}
.mmp-empty-list{padding:24px 12px;text-align:center}
.mmp-card-row{position:relative;min-width:0}
.mmp-card-menu{position:absolute;right:5px;top:5px}
.mmp-list-item{position:relative;display:flex;flex-direction:column;gap:6px;width:100%;padding:11px 12px 11px 14px;border:0;border-radius:var(--dsw-radius-md,11px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background-color 120ms,opacity 120ms}
.mmp-list-item.is-active{background:var(--dsw-alias-bg-layer-2)}
.mmp-list-item.is-active::before{content:'';position:absolute;left:4px;top:12px;bottom:12px;width:2.5px;border-radius:999px;background:var(--dsw-alias-state-business-primary)}
.mmp-list-item.is-dragging{opacity:.42}
.mmp-list-item.is-drop-before::after,.mmp-list-item.is-drop-after::after{content:'';position:absolute;left:8px;right:8px;height:2px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-state-business-primary);pointer-events:none;z-index:2}
.mmp-list-item.is-drop-before::after{top:-4px}
.mmp-list-item.is-drop-after::after{bottom:-4px}
.mmp-list-item.is-file-drop{outline:1px dashed var(--dsw-alias-state-business-primary);outline-offset:-1px;background:var(--dsw-alias-state-business-tertiary,var(--dsw-alias-interactive-bg-hover))}
.mmp-card-drop-hint{font-size:11.5px;font-weight:500;color:var(--dsw-alias-state-business-primary)}
.mmp-pin-ico{flex:none;margin-top:3px;color:var(--dsw-alias-state-business-primary)}
.mmp-list-head{display:flex;align-items:flex-start;gap:7px;padding-right:24px;min-width:0}
.mmp-status-dot{flex:none;width:6px;height:6px;margin-top:6px;border-radius:999px;background:var(--dsw-alias-state-business-primary)}
.mmp-status-dot.is-decision{background:var(--dsw-alias-state-warn-primary)}
.mmp-list-title{flex:1 1 auto;min-width:0;font-size:13.5px;font-weight:500;line-height:1.42;color:var(--dsw-alias-label-primary);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
.mmp-list-item.is-unread .mmp-list-title,.mmp-list-item.is-active .mmp-list-title{font-weight:600}
.mmp-list-sess{display:block;font-size:11.5px;line-height:1.35;color:var(--dsw-alias-label-tertiary)}
.mmp-list-excerpt{margin:0;font-size:12px;line-height:1.48;color:var(--dsw-alias-label-tertiary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
.mmp-list-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;padding-top:2px}
.mmp-list-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.mmp-status-chip{font-size:11px;font-weight:500;line-height:1.2;padding:2px 6px;border-radius:var(--dsw-radius-xs,4px);white-space:nowrap}
.mmp-status-chip.is-done{color:var(--dsw-alias-label-tertiary);background:transparent;padding-inline:0}
.mmp-status-chip.is-unread{color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-interactive-bg-hover)}
.mmp-status-chip.is-decision{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));background:var(--dsw-alias-state-warn-tertiary)}
.mmp-status-chip.is-awaiting{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-layer-2)}
.mmp-status-chip.is-frozen{display:inline-flex;align-items:center;gap:4px;color:var(--dsw-alias-state-success-primary);background:var(--dsw-alias-state-success-tertiary,var(--dsw-alias-bg-layer-2));font-variant-numeric:tabular-nums}
.mmp-ver-chip{font-size:11px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}
.mmp-rt-mini{display:inline-flex;align-items:center;gap:4px;font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.mmp-list-time{flex:none;font-size:11px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.mmp-dot-lbl{font-size:11px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary)}
.mmp-dot-lbl.is-warn{color:var(--dsw-alias-state-warn-primary)}
.mmp-dot-lbl.is-ink{color:var(--dsw-alias-state-error-primary)}

.mmp-detail{display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden;background:var(--dsw-alias-bg-base)}
.mmp-reader-shell{container:mmp-reader / inline-size;position:relative;display:flex;flex-direction:column;flex:1 1 auto;min-height:0;min-width:0}
.mmp-reader-shell.is-dragging-ui{user-select:none;-webkit-user-select:none}
.mmp-sticky-top{position:sticky;top:0;z-index:30;flex:none;background:var(--dsw-alias-bg-base);will-change:transform}
.mmp-doc-topbar{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 18px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);flex-wrap:wrap}
.mmp-doc-acts{display:inline-flex;align-items:center;gap:8px;flex:none;flex-wrap:wrap}
.mmp-doc-act-primary{display:inline-flex;align-items:center;gap:6px;flex:none}
.mmp-doc-act-primary:empty{display:none}
.mmp-doc-act-cluster{display:inline-flex;align-items:center;gap:2px;flex:none}
.mmp-doc-act-primary:not(:empty)+.mmp-doc-act-cluster{padding-left:8px;border-left:.5px solid var(--dsw-alias-border-l2)}
.mmp-btn-toggled{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));color:var(--dsw-alias-label-primary)}
.mmp-sess-strip{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 18px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);min-width:0}
.mmp-sess-tabs{display:flex;align-items:center;gap:4px;flex:1 1 auto;min-width:0;overflow-x:auto;scrollbar-width:none}
.mmp-sess-tabs::-webkit-scrollbar{display:none}
.mmp-sess-tab{position:relative;flex:none;display:inline-flex;align-items:center;gap:6px;max-width:260px;height:28px;padding:0 10px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;line-height:18px;cursor:pointer;transition:background-color 120ms,color 120ms,opacity 120ms}
.mmp-sess-tab.is-active{background:var(--dsw-alias-bg-base);box-shadow:var(--dsw-shadow-lv1);color:var(--dsw-alias-label-primary);font-weight:500}
.mmp-sess-tab.is-dragging{opacity:.42}
.mmp-sess-tab.is-drop-left::before,.mmp-sess-tab.is-drop-right::after{content:'';position:absolute;top:4px;bottom:4px;width:2px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-state-business-primary);pointer-events:none;z-index:2}
.mmp-sess-tab.is-drop-left::before{left:-3px}
.mmp-sess-tab.is-drop-right::after{right:-3px}
.mmp-sess-tab:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.mmp-sess-tab .mmp-status-dot,.mmp-sess-tab .mmp-pin-ico{margin-top:0}
.mmp-sess-tab-title{max-width:220px;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.mmp-ver-pill{font-size:12px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);padding:2px 6px}
.mmp-frozen-pill{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 8px;border-radius:999px;background:var(--dsw-alias-state-success-tertiary,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-state-success-primary);font-size:11.5px;font-weight:500;font-variant-numeric:tabular-nums;line-height:1;white-space:nowrap}
.mmp-frozen-tab-ico{flex:none;color:var(--dsw-alias-state-success-primary)}
.mmp-frozen-strip{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 18px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);font-size:12.5px;color:var(--dsw-alias-label-secondary)}
.mmp-frozen-ico{flex:none;display:inline-flex;align-items:center;color:var(--dsw-alias-state-success-primary)}
.mmp-frozen-msg{min-width:0;line-height:1.45}
.mmp-rt-pill{display:inline-flex;align-items:center;gap:5px;font-size:12px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.mmp-mobile-back{display:none}
.mmp-conv-dispatch{border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.mmp-conv-dispatch-inner{width:100%;margin:0;display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 32px;flex-wrap:wrap;box-sizing:border-box}
.mmp-picked-tag{flex:none}
.mmp-revision-notes{display:inline-flex;align-items:center;flex-wrap:wrap;gap:4px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.mmp-revision-notes button{border:0;border-radius:var(--dsw-radius-xs,4px);padding:2px 4px;font:inherit;text-decoration:underline;color:var(--dsw-alias-state-business-primary);background:transparent;cursor:pointer}
.mmp-update-strip{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 18px;background:var(--dsw-alias-state-warn-tertiary);font-size:12.5px;color:var(--dsw-alias-label-primary)}
.mmp-update-acts{display:inline-flex;align-items:center;gap:6px;flex:none;flex-wrap:wrap}
.mmp-err-strip{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 18px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,var(--dsw-alias-bg-layer-1));font-size:12.5px;color:var(--dsw-alias-state-error-primary)}

.mmp-tool-dock{position:relative;z-index:32;display:flex;justify-content:center;align-items:flex-start;height:0;overflow:visible;pointer-events:none}
.mmp-tool-pill{pointer-events:auto;margin-top:10px;display:inline-flex;align-items:center;gap:2px;padding:4px 7px;border:0;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-panel);flex-wrap:wrap;max-width:calc(100% - 20px)}
.mmp-tool-pill.is-dragging{box-shadow:var(--dsw-elevation-prominent)}
.mmp-tool-grip{display:inline-flex;align-items:center;justify-content:center;width:20px;height:26px;padding:0;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:grab;touch-action:none;flex:none}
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
.mmp-toc-card.is-popover{top:10px;width:min(264px,calc(100% - 28px));padding:10px;border:0;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent)}
.mmp-toc-head{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:0 4px 2px 8px}
.mmp-toc-lbl{font-size:11.5px;font-weight:600;letter-spacing:.02em;color:var(--dsw-alias-label-tertiary)}
.mmp-toc-list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:1px;overflow-y:auto;border-left:1px solid var(--dsw-alias-border-l1)}
.mmp-toc-item{min-width:0}
.mmp-toc-btn{position:relative;display:flex;align-items:center;width:100%;padding:5px 8px 5px 11px;border:0;border-radius:0 var(--dsw-radius-sm,8px) var(--dsw-radius-sm,8px) 0;background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:12.5px;line-height:1.35;text-align:left;cursor:pointer;transition:color 120ms,background-color 120ms}
.mmp-toc-item.is-l3 .mmp-toc-btn{padding-left:20px;font-size:12px}
.mmp-toc-btn.is-active{color:var(--dsw-alias-label-primary);font-weight:500}
.mmp-toc-btn.is-active::before{content:'';position:absolute;left:-1px;top:5px;bottom:5px;width:2px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-state-business-primary)}
.mmp-toc-mini{pointer-events:auto;position:absolute;left:14px;top:18px;display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:10px 8px;border:0;border-radius:var(--dsw-radius-md,12px);background:transparent;cursor:pointer;transition:background-color 120ms}
.mmp-toc-mini.is-with-bar{top:64px}
.mmp-toc-tick{display:block;height:2px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-border-l2);transition:background-color 120ms,width 120ms}
.mmp-toc-tick.is-l2{width:16px}
.mmp-toc-tick.is-l3{width:10px}
.mmp-toc-tick.is-active{background:var(--dsw-alias-label-primary);width:20px}

.mmp-board-host{position:relative;display:flex;flex:1 1 auto;min-height:0;min-width:0}
.mmp-board-host>*{flex:1 1 auto;min-height:0;min-width:0}
.mmp-diff-host{position:relative;display:flex;flex-direction:column;flex:1 1 auto;min-height:0;min-width:0;overflow:hidden}
.mmp-diff-host.is-conv{flex:1 0 auto;min-height:auto;overflow:visible}
.mmp-board-loading{display:flex;align-items:center;justify-content:center;flex:1 1 auto;color:var(--dsw-alias-label-tertiary);font-size:13px}
.mmp-doc-scroll{position:relative;flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:18px 32px calc(184px + env(safe-area-inset-bottom))}
.mmp-doc-scroll.has-float-bar{padding-top:58px}
.mmp-doc-scroll.is-conv{flex:0 0 auto;overflow:visible;padding-bottom:calc(224px + env(safe-area-inset-bottom))}
.mmp-paper{position:relative;width:100%;max-width:920px;margin:0 auto;padding:10px 16px 136px;min-height:100%;box-sizing:border-box}
.mmp-paper.is-drawing,.mmp-paper.is-resizing{user-select:none;-webkit-user-select:none}
.mmp-paper.is-drag-over{outline:1.5px dashed var(--dsw-alias-state-business-primary);outline-offset:-4px;border-radius:var(--dsw-radius-md,12px)}
.mmp-drop-banner{position:sticky;top:64px;z-index:26;display:flex;align-items:center;justify-content:center;gap:8px;padding:10px 16px;margin-bottom:12px;border:1px dashed var(--dsw-alias-state-business-primary);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-state-business-primary);font-size:13px;font-weight:500;pointer-events:none}
.mmp-width-rail{position:absolute;top:0;bottom:0;width:14px;cursor:ew-resize;z-index:15;touch-action:none}
.mmp-width-rail.is-left{left:-10px}
.mmp-width-rail.is-right{right:-10px}
.mmp-width-rail::after{content:'';position:absolute;top:24px;bottom:24px;left:50%;width:2px;margin-left:-1px;border-radius:var(--dsw-radius-xs,4px);background:transparent;transition:background-color 140ms}
.mmp-paper.is-resizing .mmp-width-rail::after{background:var(--dsw-alias-state-business-primary)}
.mmp-paper-head{display:flex;flex-direction:column;gap:12px;margin-bottom:20px;padding-bottom:14px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.mmp-doc-title{margin:0;font-size:24px;font-weight:650;line-height:1.3;letter-spacing:-0.015em;color:var(--dsw-alias-label-primary);cursor:text}
.mmp-title-edit{display:flex;align-items:center;width:100%}
.mmp-title-edit>*{width:100%;min-width:0}
.mmp-title-input{font-size:20px;font-weight:600}
.mmp-att-tabs{display:flex;overflow-x:auto}
.mmp-doc-body{display:flex;flex-direction:column;gap:14px;min-width:0}
.mmp-doc-flow{display:flex;flex-direction:column;gap:14px;min-width:0}
.mmp-md-seg{min-width:0;font-size:15px;line-height:1.75;color:var(--dsw-alias-label-primary)}
.mmp-md-seg img{display:block;max-width:100%;height:auto;margin:10px 0;border-radius:var(--dsw-radius-md,10px);border:.5px solid var(--dsw-alias-border-l1);cursor:zoom-in}
.mmp-paper.is-drawing .mmp-md-seg img{cursor:crosshair}

.mmp-assets{display:flex;flex-direction:column;gap:10px;margin-top:8px;padding-top:14px;border-top:.5px solid var(--dsw-alias-border-l1)}
.mmp-assets-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.mmp-assets-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(176px,100%),1fr));gap:10px}
.mmp-asset-card{display:flex;flex-direction:column;min-width:0;overflow:hidden;border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-card-fill)}
.mmp-asset-thumb{position:relative;display:flex;align-items:center;justify-content:center;width:100%;aspect-ratio:16/10;padding:0;border:0;background:var(--dsw-alias-bg-layer-2);overflow:hidden;cursor:zoom-in}
.mmp-asset-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.mmp-asset-video{width:100%;aspect-ratio:16/10;background:var(--dsw-alias-bg-presentation-stage,var(--dsw-alias-bg-mask-1));display:block;object-fit:contain}
.mmp-asset-doc{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;aspect-ratio:16/10;padding:12px;border:0;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;font-weight:500;cursor:pointer}
.mmp-asset-foot{display:flex;align-items:center;justify-content:space-between;gap:4px;padding:6px 8px;min-width:0}
.mmp-asset-name{flex:1 1 auto;font-size:12px;color:var(--dsw-alias-label-primary)}
.mmp-asset-acts{display:inline-flex;align-items:center;gap:2px;flex:none}
.mmp-asset-btn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;transition:background-color 110ms,color 110ms}
.mmp-asset-btn:focus-visible,.mmp-asset-thumb:focus-visible,.mmp-asset-doc:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-1px}
.mmp-lightbox-fallback{display:block;max-width:100%;max-height:70dvh;margin:0 auto;border-radius:var(--dsw-radius-sm,8px)}

.mmp-vis{min-width:0;max-width:100%;box-sizing:border-box;margin:4px 0;padding:14px 16px;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-card-fill)}
.mmp-vis-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;flex-wrap:wrap}
.mmp-vis-title{font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-secondary)}
.mmp-vis-acts{display:inline-flex;align-items:center;gap:6px;flex:none}
.mmp-align-grp{display:inline-flex;align-items:center;gap:1px;padding:2px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-2);flex:none}
.mmp-align-btn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:22px;padding:0;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;transition:background-color 110ms,color 110ms}
.mmp-align-btn.is-active{background:var(--dsw-alias-bg-base);box-shadow:var(--dsw-shadow-lv1);color:var(--dsw-alias-label-primary)}
.mmp-align-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-1px}
.mmp-hbar-list{display:flex;flex-direction:column;gap:8px}
.mmp-hbar-row{display:grid;grid-template-columns:minmax(72px,140px) minmax(0,1fr) auto;align-items:center;gap:10px;font-size:13px;padding:2px 4px;border-radius:var(--dsw-radius-xs,4px)}
.mmp-hbar-row.is-hi{background:var(--dsw-alias-interactive-bg-hover)}
.mmp-hbar-lbl{color:var(--dsw-alias-label-primary)}
.mmp-hbar-track{height:12px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);overflow:hidden}
.mmp-hbar-fill{height:100%;border-radius:999px;transition:width 120ms ease}
.mmp-hbar-val{font-size:12px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.mmp-svg-scroll{width:100%;min-width:0;max-width:100%;box-sizing:border-box;overflow-x:auto;scrollbar-width:thin;padding-bottom:8px;overscroll-behavior-x:contain}
.mmp-chart-svg{display:block;width:100%;max-height:300px;height:auto}
.mmp-mermaid-svg{display:block;flex:none;max-width:100%;height:auto;margin:0 auto}
.mmp-mermaid-svg.is-actual{max-width:none}
.mmp-mermaid-svg.is-align-left{margin:0 auto 0 0}
.mmp-mermaid-svg.is-align-center{margin:0 auto}
.mmp-mermaid-svg.is-align-right{margin:0 0 0 auto}
.mmp-svg-val{font-size:11px;font-weight:600;font-variant-numeric:tabular-nums;fill:var(--dsw-alias-label-primary)}
.mmp-svg-lbl{font-size:11px;fill:var(--dsw-alias-label-tertiary)}
.mmp-svg-edge-lbl{font-size:11px;fill:var(--dsw-alias-label-secondary)}
.mmp-svg-node{font-size:12.5px;font-weight:500;fill:var(--dsw-alias-label-primary)}
.mmp-donut-wrap{display:flex;align-items:center;gap:20px;flex-wrap:wrap}
.mmp-donut-svg{width:144px;height:144px;flex:none}
.mmp-donut-legend{flex:1 1 180px;display:flex;flex-direction:column;gap:6px}
.mmp-donut-row{display:flex;align-items:center;gap:8px;font-size:12.5px;font-variant-numeric:tabular-nums;padding:2px 6px;border-radius:var(--dsw-radius-xs,4px)}
.mmp-donut-row.is-hi{background:var(--dsw-alias-interactive-bg-hover)}
.mmp-donut-dot{width:9px;height:9px;border-radius:999px;flex:none}
.mmp-svg-img-wrap{display:flex;justify-content:center;overflow-x:auto}
.mmp-svg-img{max-width:100%;height:auto}

.mmp-decisions{display:flex;flex-direction:column;gap:16px;margin:20px 0 12px;padding:18px 20px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg,14px);background:var(--dsw-alias-bg-layer-1)}
.mmp-dec-block{display:flex;flex-direction:column;gap:10px;min-width:0}
.mmp-dec-block+.mmp-dec-block{padding-top:14px;border-top:.5px solid var(--dsw-alias-border-l1)}
.mmp-dec-head{display:flex;flex-direction:column;gap:3px;min-width:0}
.mmp-dec-head-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.mmp-dec-title{margin:0;font-size:14.5px;font-weight:600;line-height:1.4;color:var(--dsw-alias-label-primary)}
.mmp-dec-mode{display:inline-flex;align-items:center;height:19px;padding:0 7px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11px;font-weight:500;line-height:1;white-space:nowrap}
.mmp-dec-prompt{margin:0;font-size:12.5px;line-height:1.5;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.mmp-dec-opts{display:flex;flex-direction:column;gap:8px;width:100%;min-width:0}
.mmp-dec-opt{display:flex;align-items:flex-start;gap:12px;width:100%;min-width:0;box-sizing:border-box;height:auto;min-height:44px;padding:12px 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease,box-shadow 120ms ease}
.mmp-dec-opt.is-selected{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-tertiary,var(--dsw-alias-interactive-bg-hover));box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-state-business-primary) 40%,transparent)}
.mmp-dec-opt:disabled{cursor:default}
.mmp-dec-opt:disabled:not(.is-selected){opacity:.62}
.mmp-dec-opt:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.mmp-dec-ind{position:relative;flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;margin-top:3px;box-sizing:border-box;border:1.5px solid var(--dsw-alias-border-l4);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-on-color,var(--dsw-alias-label-primary-foreground));transition:background-color 120ms ease,border-color 120ms ease}
.mmp-dec-ind.is-radio{border-radius:999px}
.mmp-dec-ind.is-radio::after{content:'';width:6px;height:6px;border-radius:999px;background:var(--dsw-alias-label-on-color,var(--dsw-alias-label-primary-foreground));opacity:0;transform:scale(.5);transition:opacity 120ms ease,transform 120ms ease}
.mmp-dec-ind.is-check{border-radius:var(--dsw-radius-xs,4px)}
.mmp-dec-ind.is-selected{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-primary)}
.mmp-dec-ind.is-radio.is-selected::after{opacity:1;transform:scale(1)}
.mmp-dec-copy{display:flex;flex-direction:column;gap:4px;flex:1 1 auto;min-width:0}
.mmp-dec-line{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;min-width:0}
.mmp-dec-opt-title{flex:1 1 auto;min-width:0;font-size:13.5px;font-weight:500;line-height:1.55;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere;word-break:break-word}
.mmp-dec-opt.is-selected .mmp-dec-opt-title{font-weight:600}
.mmp-dec-rec{flex:none;display:inline-flex;align-items:center;height:20px;margin-top:1px;padding:0 7px;border-radius:999px;background:var(--dsw-alias-state-business-tertiary,var(--dsw-alias-interactive-bg-hover));color:var(--dsw-alias-state-business-primary);font-size:11px;font-weight:500;line-height:1;white-space:nowrap}
.mmp-dec-opt.is-selected .mmp-dec-rec{background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 18%,transparent)}
.mmp-dec-opt-desc{display:block;font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere;white-space:pre-wrap}
.mmp-dec-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-top:14px;border-top:.5px solid var(--dsw-alias-border-l1)}
.mmp-dec-foot-hint{flex:1 1 200px;min-width:0;font-size:12.5px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.mmp-dec-cta{flex:none;white-space:nowrap}
.mmp-att-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.mmp-att-diff{display:flex;flex-direction:column;gap:10px;padding:16px;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-card-fill)}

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
.mmp-pin-badge{position:absolute;pointer-events:auto;display:inline-flex;align-items:center;justify-content:center;min-width:19px;height:18px;padding:0 5px;border:1.5px solid var(--dsw-alias-bg-base);border-radius:999px;background:var(--ink);color:var(--dsw-alias-label-on-color,var(--dsw-alias-label-primary-foreground));font:600 10px/1 var(--ds-font-family-code,ui-monospace,monospace);font-variant-numeric:tabular-nums;cursor:pointer;box-shadow:var(--dsw-shadow-lv1);z-index:12;transition:transform 120ms}
.mmp-pin-badge.is-sent{opacity:.72}
.mmp-pin-badge.is-open{transform:scale(1.12)}
.mmp-pin-badge.is-flash{animation:mmp-soft-ring 150ms ease-out 1 forwards}
.mmp-shape-pulse{animation:mmp-shape-hi 150ms ease-out 1}
@keyframes mmp-soft-ring{0%{box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-business-primary) 50%,transparent)}100%{box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-state-business-primary) 26%,transparent)}}
@keyframes mmp-shape-hi{0%{filter:drop-shadow(0 0 4px color-mix(in srgb,var(--dsw-alias-state-business-primary) 55%,transparent))}100%{filter:none}}

.mmp-sel-pop{position:absolute;z-index:22;display:inline-flex;align-items:center;gap:2px;padding:3px 4px;border:0;border-radius:999px;background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);transform:translateX(-50%);animation:mmp-sel-in 120ms cubic-bezier(.2,.8,.2,1);white-space:nowrap}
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
.mmp-margin-card{position:relative;display:flex;flex-direction:column;gap:5px;padding:8px 10px 8px 12px;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);cursor:pointer;box-sizing:border-box;transition:background-color 120ms}
.mmp-margin-card.is-floating{position:absolute;pointer-events:auto;z-index:16;border:0;--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-panel);transition:background-color 120ms,box-shadow 120ms;touch-action:none}
.mmp-margin-card.is-floating:not(.is-editing){cursor:grab}
.mmp-margin-card::before{content:'';position:absolute;left:0;top:8px;bottom:8px;width:2.5px;border-radius:0 var(--dsw-radius-xs,4px) var(--dsw-radius-xs,4px) 0;background:var(--ink)}
.mmp-margin-card.is-active,.mmp-margin-card.is-editing{z-index:24;border:0;background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-prominent)}
.mmp-margin-card.is-editing{cursor:default;gap:6px}
.mmp-margin-card.is-dragging{z-index:28;cursor:grabbing !important;user-select:none;-webkit-user-select:none;transition:none;border:0;background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-state-business-primary);box-shadow:var(--dsw-elevation-prominent)}
.mmp-margin-card.is-sent{opacity:.76}
.mmp-margin-card.is-flash{animation:mmp-soft-ring 150ms ease-out 1 forwards}
.mmp-margin-head{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
.mmp-margin-head.is-draggable{cursor:grab;user-select:none;-webkit-user-select:none}
.mmp-margin-card.is-dragging .mmp-margin-head.is-draggable{cursor:grabbing}
.mmp-margin-grip{flex:none;display:inline-flex;align-items:center;color:var(--dsw-alias-label-tertiary);margin-right:-2px}
.mmp-margin-id{flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:17px;padding:0 5px;border-radius:999px;background:var(--ink);color:var(--dsw-alias-label-on-color,var(--dsw-alias-label-primary-foreground));font:600 10px/1 var(--ds-font-family-code,ui-monospace,monospace);font-variant-numeric:tabular-nums}
.mmp-margin-intent{font-size:11px;font-weight:500;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.mmp-margin-sent{font-size:10.5px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.mmp-margin-acts{display:inline-flex;align-items:center;gap:2px;transition:opacity 110ms}
.mmp-margin-img-loc{font-size:11px;line-height:1.35;color:var(--dsw-alias-label-secondary)}
.mmp-margin-quote{padding:2px 6px;border-left:2px solid var(--dsw-alias-border-l2);font-size:11px;line-height:1.35;color:var(--dsw-alias-label-tertiary)}
.mmp-margin-text{margin:0;font-size:12.5px;line-height:1.5;color:var(--dsw-alias-label-primary);white-space:pre-wrap;word-break:break-word}
.mmp-inline-notes{width:100%;margin-top:8px;padding:12px 16px 0;border-top:.5px solid var(--dsw-alias-border-l1);display:flex;flex-direction:column;gap:8px;box-sizing:border-box}
.mmp-inline-notes-head{display:flex;align-items:center;justify-content:space-between}
.mmp-inline-notes-list{display:flex;flex-direction:column;gap:8px}
.mmp-pop{position:absolute;z-index:25;padding:8px 10px;border:0;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);display:flex;flex-direction:column;gap:6px;pointer-events:auto}
.mmp-pop.is-margin{box-shadow:var(--dsw-elevation-panel)}
.mmp-pop-head{display:flex;align-items:center;justify-content:space-between;gap:4px}
.mmp-pop-intents{display:flex;align-items:center;gap:2px;flex-wrap:wrap}
.mmp-pop-quote-line{padding:3px 7px;border-left:2px solid var(--dsw-alias-border-l2);font-size:11.5px;line-height:1.35;color:var(--dsw-alias-label-tertiary)}
.mmp-pop-row{display:flex;align-items:center;gap:6px}
.mmp-pop-row>*:first-child{flex:1 1 auto;min-width:0}
.mmp-pop-row>*:last-child{flex:none;white-space:nowrap}

.mmp-reply-dock{position:sticky;bottom:0;z-index:30;flex:none;padding-bottom:max(10px,env(safe-area-inset-bottom));border-top:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base)}
.mmp-reply-bar{width:100%;margin:0;display:flex;align-items:center;gap:8px;padding:10px 32px;flex-wrap:wrap;box-sizing:border-box}
.mmp-reply-input-wrap{flex:1 1 220px;min-width:0;display:flex}
.mmp-reply-input-wrap>*{width:100%;min-width:0}
.mmp-reply-bar .mmp-reply-btn:disabled,.mmp-conv-dispatch .mmp-reply-btn:disabled{opacity:1;background:var(--dsw-alias-bg-layer-2);border:.5px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);--dsw-alias-button-primary-fill:var(--dsw-alias-bg-layer-2);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-secondary)}
.mmp-tray-sheet{width:100%;margin:0;max-height:220px;overflow-y:auto;padding:10px 32px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);display:flex;flex-direction:column;gap:8px;box-sizing:border-box}
.mmp-tray-sheet.is-top{border-top:.5px solid var(--dsw-alias-border-l1);box-shadow:var(--dsw-shadow-lv2)}
.mmp-tray-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.mmp-tray-items{display:flex;flex-direction:column;gap:6px}
.mmp-tray-row{display:flex;align-items:center;gap:8px;min-width:0}
.mmp-tray-row.is-sent{opacity:.75}
.mmp-tray-jump{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:8px;padding:4px 6px;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;text-align:left;cursor:pointer}
.mmp-tray-tag{flex:none;font:600 11px/1 var(--ds-font-family-code,ui-monospace,monospace);font-variant-numeric:tabular-nums;color:var(--dsw-alias-state-error-primary)}
.mmp-toast-jump{position:fixed;right:20px;bottom:76px;z-index:40}

.mmp-empty-state{flex:1 1 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:36px 24px;text-align:center;max-width:500px;margin:0 auto}
.mmp-empty-ico{color:var(--dsw-alias-label-tertiary)}
.mmp-empty-title{margin:0;font-size:16px;font-weight:600;color:var(--dsw-alias-label-primary)}
.mmp-empty-desc{margin:0;font-size:13px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
.mmp-create-wrap{align-items:center;justify-content:center;padding:36px 20px;box-sizing:border-box}
.mmp-create-card{width:min(520px,100%);display:flex;flex-direction:column;gap:16px;padding:22px 24px;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-card-fill);box-sizing:border-box}
.mmp-create-head{display:flex;align-items:flex-start;gap:12px}
.mmp-create-badge{flex:none;width:40px;height:40px;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);display:inline-flex;align-items:center;justify-content:center}
.mmp-create-title{margin:0;font-size:15.5px;font-weight:600;line-height:1.35;color:var(--dsw-alias-label-primary)}
.mmp-create-desc{margin:0;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.mmp-create-progress{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-2)}
.mmp-create-status{font-size:13px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary)}
.mmp-create-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding-top:12px;border-top:.5px solid var(--dsw-alias-border-l1);flex-wrap:wrap}

[role="presentation"]:has(>.mmp-modal){padding-bottom:max(24px,var(--dsh-frame-overlay-top,24px),env(safe-area-inset-bottom,0px))}
[role="dialog"].mmp-modal{box-sizing:border-box;width:min(500px,100%);max-height:100%}
[role="dialog"].mmp-modal.mmp-modal-sm{width:min(420px,100%)}
[role="dialog"].mmp-modal.mmp-modal-lg{width:min(960px,100%)}
[role="dialog"].mmp-modal.mmp-export-modal{width:min(540px,100%)}
.mmp-export-modal-ct{flex:1 1 auto;min-height:0;overflow:hidden}
.mmp-export-modal-ct>:first-child{flex:none}
.mmp-export-modal-ct>:not(:first-child):last-child{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding-block:2px}
.mmp-export-modal-ct+*{flex:none}
.mmp-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:color-mix(in srgb,var(--dsw-alias-state-error-primary) 86%,var(--dsw-alias-label-primary));--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color);color:var(--dsw-alias-label-on-color)}
.mmp-editor-host{flex:1 1 auto;min-width:0;min-height:0;display:flex;flex-direction:column}
.mmp-editor-loading{flex:1 1 auto;display:flex;align-items:center;justify-content:center;gap:12px;padding:32px;font-size:13px;color:var(--dsw-alias-label-secondary)}
.mmp-exp-body{display:flex;flex-direction:column;gap:14px}
.mmp-exp-summary{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;min-width:0}
.mmp-exp-doc-title{flex:1 1 180px;min-width:0;font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary)}
.mmp-exp-badges{display:inline-flex;align-items:center;gap:6px;flex:none}
.mmp-exp-card{display:flex;flex-direction:column;gap:10px;padding:12px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-card-fill)}
.mmp-exp-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.mmp-exp-presets{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap}
.mmp-exp-list{display:flex;flex-direction:column;gap:8px}
.mmp-exp-row{display:flex;flex-direction:column;gap:6px;min-width:0}
.mmp-exp-row.is-muted{opacity:.55}
.mmp-exp-row-main{display:flex;align-items:flex-start;justify-content:space-between;gap:10px;min-width:0}
.mmp-exp-row-chk{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px}
.mmp-exp-row-desc{padding-left:24px;font-size:11.5px;line-height:1.4;color:var(--dsw-alias-label-tertiary)}
.mmp-exp-cnt{flex:none;font-size:11.5px;line-height:18px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.mmp-exp-sub{margin-left:8px;padding-left:14px;border-left:1.5px solid var(--dsw-alias-border-l2);display:flex;flex-direction:column;gap:6px}
.mmp-exp-sub-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.mmp-exp-sub-toggle{display:inline-flex;align-items:center;gap:5px;padding:3px 6px;margin-left:-6px;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;font-weight:500;cursor:pointer}
.mmp-exp-sub-toggle:disabled{opacity:.55;cursor:default}
.mmp-exp-sub-toggle:focus-visible,.mmp-exp-sub-act:focus-visible,.mmp-export-item:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.mmp-exp-chev{flex:none;transform:rotate(-90deg);transition:transform .14s ease}
.mmp-exp-chev.is-open{transform:rotate(0deg)}
.mmp-exp-sub-ratio{font-size:11.5px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}
.mmp-exp-sub-ratio.is-filtered{color:var(--dsw-alias-state-business-primary);font-weight:600}
.mmp-exp-sub-acts{display:inline-flex;align-items:center;gap:6px}
.mmp-exp-sub-act{padding:2px 6px;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;cursor:pointer}
.mmp-exp-sub-act:disabled{opacity:.55;cursor:default}
.mmp-exp-chapters{display:flex;flex-direction:column;gap:5px;padding:2px 0 4px}
.mmp-exp-ch-row{min-width:0}
.mmp-exp-empty-hint{margin:2px 0 0;padding-top:8px;border-top:.5px solid var(--dsw-alias-border-l1);font-size:11.5px;line-height:1.45;color:var(--dsw-alias-label-tertiary)}
.mmp-exp-warn{margin:0;padding:8px 10px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-state-warn-primary);font-size:12px;line-height:1.45}
.mmp-exp-formats{display:flex;flex-direction:column;gap:8px}
.mmp-exp-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;min-width:0}
.mmp-export-list{display:flex;flex-direction:column;gap:4px}
.mmp-export-item{display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer}
.mmp-export-item:disabled{opacity:.5;cursor:default}
.mmp-export-ico{flex:none;width:28px;height:28px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);display:inline-flex;align-items:center;justify-content:center}
.mmp-export-meta{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px}
.mmp-export-lbl{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary)}
.mmp-export-desc{min-width:0;font-size:11.5px;color:var(--dsw-alias-label-tertiary);overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.mmp-modal-body{min-height:0;overflow-y:auto;overscroll-behavior:contain}
.mmp-foot-left{margin-right:auto}
.mmp-adv-box{border-top:.5px solid var(--dsw-alias-border-l1);padding-top:10px}
.mmp-adv-body{padding-top:10px}
.mmp-del-files{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-card-fill)}
.mmp-del-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.mmp-del-list{display:flex;flex-direction:column;gap:6px;max-height:180px;overflow-y:auto}
.mmp-del-row{display:flex;flex-direction:column;gap:2px;min-width:0}
.mmp-del-path{padding-left:24px;font:11.5px/1.35 var(--ds-font-family-code,ui-monospace,monospace);color:var(--dsw-alias-label-tertiary)}
.mmp-textarea{box-sizing:border-box;width:100%;min-width:0;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:1.5;resize:vertical}
.mmp-textarea:focus{border-color:var(--dsw-alias-state-business-primary);outline:none}
.mmp-set-root{container:mmp-settings / inline-size;display:flex;flex-direction:column;gap:14px;max-width:640px}
.mmp-set-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px}
.mmp-set-head-acts{display:inline-flex;align-items:center;gap:8px;flex:none}
.mmp-set-head button,.mmp-doc-topbar button{white-space:nowrap;flex-shrink:0}
.mmp-set-title{margin:0;font-size:18px;font-weight:600;color:var(--dsw-alias-label-primary)}
.mmp-set-card{padding:16px;border:.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l4));border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-card-fill))}
.mmp-set-card .mmp-field-lbl{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary)}
.mmp-set-switch-row{display:flex;align-items:center;justify-content:space-between;gap:14px}
.mmp-set-switch-copy{flex:1 1 auto}
.mmp-set-switch-row>button{flex-shrink:0}
.mmp-set-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(180px,240px);gap:14px;align-items:center;min-width:0}
.mmp-set-row.is-div{padding-top:12px;border-top:.5px solid var(--dsw-alias-border-l2)}
.mmp-set-ctrl{width:100%;min-width:0;justify-self:end}
span.mmp-sel-menu,.mmp-set-ctrl>*{display:flex;width:100%;min-width:0}
.mmp-set-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr));gap:10px}
.mmp-sel-btn.mmp-sel-btn{width:100%;min-width:0;justify-content:space-between}
.mmp-sel-lbl{flex:1 1 auto;text-align:left}
.mmp-sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}

@media (hover:hover){
  .mmp-group-head:hover,.mmp-list-item:hover,.mmp-tray-jump:hover,.mmp-tool-grip:hover,.mmp-toc-btn:hover,.mmp-toc-mini:hover,.mmp-search-clr:hover,.mmp-sess-filter-clr:hover,.mmp-sess-tab:not(.is-active):hover,.mmp-sel-act:hover,.mmp-asset-btn:hover,.mmp-asset-doc:hover,.mmp-export-item:not(:disabled):hover,.mmp-exp-sub-toggle:not(:disabled):hover,.mmp-exp-sub-act:not(:disabled):hover{background:var(--dsw-alias-interactive-bg-hover)}
  .mmp-exp-sub-toggle:not(:disabled):hover,.mmp-exp-sub-act:not(:disabled):hover{color:var(--dsw-alias-label-primary)}
  .mmp-margin-card:not(.is-editing):hover{background:var(--dsw-alias-bg-layer-2)}
  .mmp-margin-acts{opacity:0}
  .mmp-margin-card:hover .mmp-margin-acts,.mmp-margin-card.is-active .mmp-margin-acts,.mmp-margin-card:focus-within .mmp-margin-acts{opacity:1}
  .mmp-toc-btn:hover,.mmp-search-clr:hover,.mmp-sess-filter-clr:hover,.mmp-sess-tab:not(.is-active):hover,.mmp-sel-act:hover,.mmp-asset-btn:hover,.mmp-asset-doc:hover{color:var(--dsw-alias-label-primary)}
  .mmp-align-btn:not(.is-active):hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
  .mmp-pin-badge:hover{transform:scale(1.12)}
  .mmp-width-rail:hover::after,.mmp-side-resizer:hover::after{background:var(--dsw-alias-border-l2)}
  .mmp-task-chip:hover,.mmp-task-more:hover{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l3);color:var(--dsw-alias-label-primary)}
  .mmp-dec-opt:not(:disabled):not(.is-selected):hover{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l3)}
  .mmp-dec-opt:not(:disabled):not(.is-selected):hover .mmp-dec-ind{border-color:var(--dsw-alias-label-secondary)}
}
.mmp-task-group{display:inline-flex;align-items:center;gap:3px;min-width:0;max-width:min(100%,32rem)}
.mmp-doc-topbar .mmp-task-chip{flex-shrink:1}
.mmp-task-chip,.mmp-task-more{display:inline-flex;align-items:center;gap:5px;height:20px;padding:0 6px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;line-height:16px;white-space:nowrap;cursor:pointer;min-width:0;overflow:hidden}
.mmp-task-more{padding:0 6px;color:var(--dsw-alias-label-tertiary)}
.mmp-task-dot{width:6px;height:6px;border-radius:50%;flex:none}
.mmp-task-id{min-width:0;font-weight:500;font-variant-numeric:tabular-nums;overflow:hidden;text-overflow:ellipsis}
.mmp-task-chip:focus-visible,.mmp-task-more:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@container mmp-settings (max-width:460px){
  .mmp-set-head{flex-wrap:wrap;align-items:flex-start;gap:8px}
  .mmp-set-row,.mmp-set-grid{grid-template-columns:minmax(0,1fr);gap:8px}
}
@container mmp-inbox (max-width:860px){
  .mmp-inbox,.mmp-inbox.is-collapsed{grid-template-columns:minmax(0,1fr)}
  .mmp-inbox.is-collapsed .mmp-sidebar{display:flex}
  .mmp-inbox:not(.is-detail) .mmp-detail{display:none}
  .mmp-inbox.is-detail .mmp-sidebar{display:none}
  .mmp-mobile-back{display:inline-flex}
  .mmp-inbox .mmp-hide-sm,.mmp-side-resizer{display:none}
}
@container mmp-reader (max-width:860px){
  .mmp-width-rail{display:none}
  .mmp-sess-strip{padding:6px 10px}
  .mmp-sess-tab{max-width:190px;padding:0 8px}
  .mmp-sess-tab-title{max-width:140px}
  .mmp-doc-scroll{padding:14px 10px calc(140px + env(safe-area-inset-bottom))}
  .mmp-doc-scroll.has-float-bar{padding-top:58px}
  .mmp-paper{padding:8px 10px 88px}
  .mmp-assets-grid{grid-template-columns:repeat(auto-fill,minmax(min(140px,100%),1fr))}
  .mmp-reply-bar,.mmp-conv-dispatch-inner,.mmp-tray-sheet{padding:8px 12px}
}
@container mmp-reader (max-width:600px){
  .mmp-doc-topbar{padding:6px 8px;gap:4px}
  .mmp-doc-act-primary:not(:empty)+.mmp-doc-act-cluster{padding-left:0;border-left:0}
  .mmp-doc-topbar>.mmp-row{flex-wrap:wrap;gap:2px}
  .mmp-doc-topbar .mmp-caption,.mmp-doc-topbar .mmp-hide-sm,.mmp-rt-pill .mmp-hide-sm,.mmp-conv-dispatch .mmp-hide-sm{display:none}
  .mmp-tool-pill{gap:0;max-width:calc(100% - 8px);padding:3px;box-sizing:border-box}
  .mmp-update-strip,.mmp-frozen-strip{align-items:flex-start;flex-wrap:wrap}
  .mmp-frozen-strip{padding:7px 10px}
  .mmp-assets-grid{grid-template-columns:repeat(auto-fill,minmax(min(140px,100%),1fr))}
  .mmp-reply-input-wrap{flex:1 1 140px}
  .mmp-decisions{padding:14px 12px;gap:12px}
  .mmp-dec-opt{padding:10px 12px;gap:10px}
  .mmp-dec-foot{flex-direction:column;align-items:stretch;gap:10px}
  .mmp-dec-cta{width:100%}
}
@media (max-width:768px){
  .mmp-inbox-frame{height:min(100%,100dvh)}
  [data-platform=darwin] .mmp-inbox-frame{padding-top:0}
  .mmp-side-head{padding:8px 12px 6px}
  .mmp-doc-acts{gap:4px}
}
@media (prefers-reduced-motion:reduce){
  .mmp-inbox *,.mmp-reader-shell *{animation:none;transition:none}
}
@media (pointer:coarse){
  .mmp-side-actions button,.mmp-doc-topbar button,.mmp-reply-bar button,.mmp-side-controls button,.mmp-set-head button{min-width:36px;min-height:36px}
  .mmp-export-item{min-height:44px}
  .mmp-dec-opt{min-height:48px}
  .mmp-exp-sub-toggle,.mmp-exp-sub-act{min-height:32px}
  .mmp-align-btn{min-width:30px;min-height:30px}
  .mmp-width-rail,.mmp-side-resizer{display:none}
  .mmp-margin-acts{opacity:1}
}
@media (max-width:768px),(pointer:coarse){
  .mmp-textarea,.mmp-search-in,.mmp-gen-focus,.mmp-title-input,.mmp-rename-input,.mmp-margin-input,.mmp-reader-shell input:not([type]),.mmp-reader-shell input[type="text"],.mmp-modal input:not([type]),.mmp-modal input[type="text"]{font-size:16px}
}
` },
    },
  }),
})
