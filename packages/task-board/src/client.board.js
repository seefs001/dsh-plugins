window.__ModuleLoader__.load({
  id: 'dsh-task-board',
  chunk: 'client.board.js',
  factory(require) {
    const React = require('react')
    let ReactDOM = null
    try { ReactDOM = require('react-dom') } catch {}
    let virtualMod = null
    try { virtualMod = require('@tanstack/react-virtual') } catch {}
    const useVirtualizer = typeof virtualMod?.useVirtualizer === 'function' ? virtualMod.useVirtualizer : null
    let dockkitMod = null
    try { dockkitMod = require('@deepseek-ai/dsh-client-ui-dockkit') } catch {}
    const {
      Button, Checkbox, CodeBlock, DetailDocument, DiffBlock, FileTypeIcon, HoverCard, HoverCardGroup, ImageLightbox, Input, JsonTree,
      MarkdownText, Menu, Modal, PathLabel, Pill, RiskConfirmation, SegmentedControl, SegmentedTabs, ShortcutKeys, StateDot, Switch, Tag,
      TextShimmer, Toast, Tooltip, diffTotals, fileSizeText, languageForPath, useDetailDocumentLabels, writeClipboard,
      IconAlarmClockOutlineRegular, IconBranchOutlineRegular, IconCheckOutlineRegular, IconChecklistOutlineRegular, IconChevronDownOutlineRegular,
      IconChevronLeftOutlineRegular, IconChevronRightOutlineRegular, IconChevronUpOutlineRegular, IconClockOutlineRegular, IconCloseOutlineRegular,
      IconCompactOutlineRegular, IconCompareSplitOutlineRegular, IconCopyOutlineRegular, IconEditOutlineRegular, IconEllipsisOutlineRegular,
      IconEyeOutlineRegular, IconFlatListOutlineRegular, IconFolderOpenOutlineRegular, IconFullscreenOutlineRegular, IconLayersOutlineRegular,
      IconLinkOutlineRegular, IconListPenOutlineRegular, IconNewChatOutlineRegular, IconPanelLeftOutlineRegular, IconPinFillRegular,
      IconPinOutlineRegular, IconPlayOutlineRegular, IconPlusOutlineRegular, IconQuestionOutlineRegular, IconQueueOutlineRegular, IconRefreshOutlineRegular,
      IconRightUpOutlineRegular, IconSearchOutlineRegular, IconSettingsOutlineRegular, IconSlidersTwoOutlineRegular, IconSparkleRegular,
      IconTrashOutlineRegular, IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const memo = typeof React.memo === 'function' ? React.memo : fn => fn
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
    const NS = 'task-board-page'
    const PREFS_KEY = 'dsh-task-board.prefs.v3'
    const PREV_PREFS_KEY = 'dsh-task-board.prefs.v2'
    const MIGRATED_PREF_KEYS = ['projectFilter', 'layout', 'groupBy', 'subGroupBy', 'sortBy', 'collapsedCols']

    const VALID_LAYOUTS = ['board', 'list', 'focus', 'routines']
    const VALID_ROUTINE_SORTS = ['smart', 'overdue', 'recent', 'title']
    const VIEW_LIMITS = {
      board: { open: 24, closed: 8, step: 20 },
      swim: { open: 6, closed: 4, step: 12 },
      list: { open: 12, closed: 8, step: 20 },
      focus: { closed: 15, step: 20 },
    }
    const CADENCE_PRESETS = [null, 1, 3, 7, 14, 30]
    const DAY_MS = 86_400_000
    const STARTER_ROUTINES = {
      zh: [
        {
          key: 'perf',
          title: '优化最近新增的代码性能',
          description: '检查最近新增的提交与变更，排查热路径中的冗余计算、重复渲染、低效 I/O 或内存分配，给出实测对比后落地安全优化。',
          cadenceDays: 7,
          priority: 'medium',
        },
        {
          key: 'review',
          title: '审查近期改动的质量与边界隐患',
          description: '回看最近一周的改动，重点核对错误处理、空值与并发边界、权限校验及状态一致性，列出真实问题并逐项修复。',
          cadenceDays: 7,
          priority: 'medium',
        },
        {
          key: 'cleanup',
          title: '清理死代码与文档同步检查',
          description: '扫描近期改动涉及的模块，清理未使用的导出、废弃分支与过时配置，并核对 README 与协作文档是否与当前实现一致。',
          cadenceDays: 14,
          priority: 'low',
        },
      ],
      en: [
        {
          key: 'perf',
          title: 'Optimize recently added code performance',
          description: 'Inspect recent commits for redundant work on hot paths, extra re-renders, slow I/O, or avoidable allocations. Measure before and after, then land safe optimizations.',
          cadenceDays: 7,
          priority: 'medium',
        },
        {
          key: 'review',
          title: 'Audit recent changes for edge cases and quality',
          description: 'Review the past week of changes for error handling, null and concurrency edge cases, permission checks, and state consistency. Report concrete issues and fix them.',
          cadenceDays: 7,
          priority: 'medium',
        },
        {
          key: 'cleanup',
          title: 'Clean up dead code and sync documentation',
          description: 'Scan recently touched modules for unused exports, stale branches, or obsolete config, and check that README and team docs match current behavior.',
          cadenceDays: 14,
          priority: 'low',
        },
      ],
    }
    const STAGE_CATEGORIES = ['unstarted', 'started', 'completed', 'cancelled']
    const STALE_GATES = ['off', 'warn', 'block']
    const PRESET_EVIDENCE_KINDS = ['check', 'runtime_verify', 'merge', 'staging_preview', 'staging_verify']
    const EVIDENCE_KIND_RE = /^[a-z0-9][a-z0-9_-]{0,31}$/
    const MAX_REQUIRED_EVIDENCES = 8
    const PRIORITY_ORDER = ['urgent', 'high', 'medium', 'low', 'none']
    const PRIORITY_SCORE = { urgent: 0, high: 1, medium: 2, low: 3, none: 4 }
    const STAGE_COLORS = ['#6b7280', '#4f46e5', '#0891b2', '#16a34a', '#d97706', '#ea580c', '#dc2626', '#7c3aed', '#db2777']
    const LABEL_COLORS = ['#7c3aed', '#4f46e5', '#0284c7', '#059669', '#ca8a04', '#ea580c', '#dc2626', '#db2777', '#475569']
    const RUNTIME_RANK = { needs_attention: 3, running: 2, ready: 1, idle: 0 }
    const TRIAGE_RANK = { needs_attention: 3, ready: 2, running: 1, idle: 0 }
    const isErrorRuntime = rt => Boolean(rt && rt.state === 'needs_attention' && (rt.reason === 'error' || rt.reason === 'interrupted'))
    const isLiveAttentionRuntime = rt => Boolean(rt && rt.state === 'needs_attention' && (rt.reason === 'approval' || rt.reason === 'question'))
    const runtimeRankOf = rt => (isErrorRuntime(rt) ? 4 : (RUNTIME_RANK[rt?.state] ?? 0))
    const triageRankOf = rt => (isErrorRuntime(rt) ? 4 : (TRIAGE_RANK[rt?.state] ?? 0))

    let mdLabelsCache = { key: '', value: null }
    const markdownLabels = t => {
      const key = `${t('mdCopyCode')}|${t('mdFootnotes')}`
      if (mdLabelsCache.key !== key) {
        mdLabelsCache = {
          key,
          value: {
            code: {
              copyLabel: t('mdCopyCode'),
              copiedLabel: t('mdCopiedCode'),
              toolbarLabels: { codeLabel: t('mdCodeLabel'), wrapLabel: t('mdWrap'), unwrapLabel: t('mdUnwrap') },
            },
            footnotes: t('mdFootnotes'),
          },
        }
      }
      return mdLabelsCache.value
    }

    const EN = {
      mdCopyCode: 'Copy code', mdCopiedCode: 'Copied', mdCodeLabel: 'Code', mdWrap: 'Wrap lines', mdUnwrap: 'Unwrap lines', mdFootnotes: 'Footnotes',
      boardTitle: 'Task Board',
      allProjects: 'All',
      newProject: 'New project',
      searchPlaceholder: 'Search tasks…',
      searchLabel: 'Search tasks',
      clearSearch: 'Clear search',
      needsAttention: 'Attention ({n})',
      needsAttentionShort: 'Alert {n}',
      needsMePill: 'Needs me ({n})',
      needsMeShort: 'Me {n}',
      layoutBoard: 'Board',
      layoutList: 'List',
      layoutFocus: 'Focus',
      layoutLabel: 'View layout',
      groupBy: 'Group',
      group_stage: 'Stage',
      group_priority: 'Priority',
      group_project: 'Project',
      group_label: 'Label',
      swimlane: 'Swimlane',
      swim_none: 'No lanes',
      swim_project: 'Project',
      swim_priority: 'Priority',
      sortBy: 'Sort',
      sort_manual: 'Manual',
      sort_priority: 'Priority',
      sort_due: 'Due date',
      sort_updated: 'Updated',
      filters: 'Filters',
      manage: 'Manage',
      refresh: 'Refresh',
      newTask: 'New task',
      newCompact: 'New',
      openCoS: 'Chief of Staff',
      handToCoS: 'Hand to Chief of Staff',
      viewOptions: 'View options',
      filterStages: 'Stage',
      filterPriority: 'Priority',
      filterLabels: 'Labels',
      filterAll: 'All',
      showClosed: 'Show closed',
      compactMode: 'Compact density',
      comfortableMode: 'Comfortable density',
      showMoreTasks: 'Show {n} more',
      showAllTasks: 'All ({n})',
      showLessTasks: 'Show less',
      focusClosedGroup: 'Completed ({n})',
      focusActiveClear: 'No active tasks in this view',
      expandSubtasks: 'Expand subtasks',
      expandSubtasksTip: 'Expand subtasks',
      collapseSubtasksTip: 'Collapse subtasks',
      deleteSubtask: 'Delete subtask',
      clearFilters: 'Clear filters',
      addStage: 'Add stage',
      addTaskInCol: 'Add task',
      quickAddPlaceholder: 'Task title… (Enter to add)',
      quickAddSubmit: 'Add',
      moreActions: 'Column actions',
      cardActions: 'Task actions',
      editStage: 'Edit stage',
      moveLeft: 'Move left',
      moveRight: 'Move right',
      moveTaskUp: 'Move up',
      moveTaskDown: 'Move down',
      collapseCol: 'Collapse column',
      expandCol: 'Expand column',
      deleteStage: 'Delete stage',
      unlabeled: 'Unlabeled',
      cat_unstarted: 'Unstarted',
      cat_started: 'In progress',
      cat_completed: 'Completed',
      cat_cancelled: 'Cancelled',
      prio_urgent: 'Urgent',
      prio_high: 'High',
      prio_medium: 'Medium',
      prio_low: 'Low',
      prio_none: 'No priority',
      rt_running: 'Running',
      rt_needs_attention: 'Attention',
      rt_ready: 'Ready',
      rt_idle: 'Idle',
      reason_approval: 'Approval',
      reason_question: 'Question',
      reason_error: 'Error',
      reason_interrupted: 'Interrupted',
      reason_blocked: 'Blocked',
      reason_max_tokens: 'Max tokens',
      openChat: 'Open chat',
      startChat: 'Start chat',
      chatCountOne: '1 chat',
      chatCountMany: '{n} chats',
      nestAsSubtask: 'Nest as subtask (Alt)',
      nestedToast: 'Nested under {id}',
      dropIncompatibleStage: 'This stage belongs to another project. Change the task project first.',
      emptyColumn: 'No tasks',
      emptyBoard: 'No tasks match the current view.',
      emptyBoardHint: 'Press C to create a task, or adjust filters.',
      loadingBoard: 'Loading task board…',
      loadFailed: 'Could not load task board',
      retry: 'Retry',
      opFailed: 'Action failed',
      saved: 'Saved',
      copiedId: 'Copied {id}',
      copyId: 'Copy ID',
      deleteTask: 'Delete task',
      deleteTaskConfirm: 'Delete {id}?',
      deleteTaskSubtasksHint: 'By default subtasks are promoted to the parent level.',
      deleteTaskCascade: 'Also delete {n} subtask(s)',
      close: 'Close',
      cancel: 'Cancel',
      save: 'Save',
      create: 'Create',
      delete: 'Delete',
      done: 'Done',
      reload: 'Reload',
      reloadDiscardTitle: 'Discard unsaved edits and reload?',
      reloadDiscardDesc: 'Reloading will overwrite your unsaved title or Spec changes with the latest version from the board.',
      reloadDiscardConfirm: 'Discard & reload',
      conflictBanner: 'This task was modified elsewhere (version conflict). Reload to see the latest version.',
      draftNotice: 'Updated elsewhere while you were editing. Save to overwrite or reload.',
      titlePlaceholder: 'Task title',
      titleOptionalPh: 'Task title (optional, auto-filled from first line)',
      genTitleBtn: 'AI title',
      genTitleBusy: 'Generating…',
      genTitleTip: 'Generate a concise title from description with AI',
      genTitleRegenTip: 'Regenerate title from description',
      genTitleEmptyTip: 'Enter a task description first to generate a title',
      genTitleCancelTip: 'Click to cancel title generation',
      genTitleFailed: 'Failed to generate title',
      descLabel: 'Description',
      descPlaceholder: 'Add markdown description, acceptance criteria, or links…',
      composerPlaceholder: 'Describe the task, type / to invoke skills…',
      skillsHint: 'Type / for skills',
      skillsEmpty: 'No matching skills',
      editTitle: 'Edit title',
      descEmpty: 'Click to add description…',
      preview: 'Preview',
      unsavedChanges: 'Unsaved',
      propStage: 'Stage',
      propPriority: 'Priority',
      propProject: 'Project',
      propDue: 'Due date',
      propParent: 'Parent task',
      propLabels: 'Labels',
      noParent: 'None',
      clearDue: 'Clear due date',
      addLabelPlaceholder: 'New label name…',
      addLabelBtn: 'Add',
      openParent: 'Open parent',
      projectChangeWarn: 'Moving to {project} will assign a new identifier and detach cross-project links or private labels.',
      confirmMoveProject: 'Move project',
      moveProjectTitle: 'Move {id} to {project}?',
      moveProjectDropWarn: 'Moving to {project} will renumber this task, strip project-scoped labels, and detach any parent or subtask links.',
      clearLabelsTitle: 'Remove all labels from {id}?',
      clearLabelsDesc: 'Dropping onto Unlabeled will remove all {n} label(s) from this task.',
      clearLabelsConfirm: 'Remove labels',
      sectionChats: 'Conversations',
      startChatBrief: 'Start chat…',
      linkExistingChat: 'Link chat',
      noAvailableChats: 'No other recent chats found.',
      setPrimary: 'Set primary',
      primarySession: 'Primary',
      open: 'Open',
      unlink: 'Unlink',
      unlinkSessionTitle: 'Unlink conversation?',
      unlinkSessionDesc: 'Remove the link to “{name}” from this task? The conversation itself will not be deleted.',
      unlinkResourceTitle: 'Unlink resource?',
      unlinkResourceDesc: 'Remove “{name}” from this task’s linked resources? The underlying file or memorial will not be deleted.',
      noChats: 'No linked conversations yet.',
      startChatModalTitle: 'Start conversation for {id}',
      startModeBrief: 'With task brief',
      startModeBlank: 'Blank chat',
      startBriefLabel: 'Initial message (editable)',
      startModelLabel: 'Model',
      startModelDefault: 'Default: {name}',
      startModelLoading: 'Default model (loading choices…)',
      startModelUnavailable: 'Default model (choices unavailable)',
      startEffortLabel: 'Reasoning effort',
      startEffortDefault: 'Default',
      startEffortDefaultNamed: 'Default: {name}',
      startModelHint: 'Applies to this conversation only (does not change your default model).',
      startWorktreeLabel: 'Create isolated Git worktree',
      startBranchLabel: 'Branch name (optional)',
      startBranchPlaceholder: 'Auto-generated from task ID',
      startLaunch: 'Start chat',
      startingChat: 'Starting…',
      sectionSubtasks: 'Subtasks',
      addSubtaskPlaceholder: 'Add subtask…',
      addSubtaskBtn: 'Add',
      toggleSubtask: 'Toggle subtask completion',
      sectionNotes: 'Notes & deliverables',
      authorUser: 'You',
      authorAgent: 'Agent',
      openSourceChat: 'Open source chat',
      editNote: 'Edit note',
      deleteNote: 'Delete note',
      deleteNoteConfirm: 'Delete this note?',
      notePlaceholder: 'Add a progress note or deliverable summary…',
      addNote: 'Add note',
      noNotes: 'No notes yet.',
      manageTitle: 'Manage board',
      tabStages: 'Stages',
      tabLabels: 'Labels',
      tabProjects: 'Projects',
      tabSettings: 'Settings',
      stageScope: 'Scope',
      scopeGlobal: 'Global',
      scopeGlobalStages: 'Global stages',
      scopeInheritedNote: 'This project inherits Global stages. Edit Global stages directly, or add a stage below to fork project-specific stages.',
      scopeCustomNote: 'This project uses its own stages.',
      resetToGlobalStages: 'Revert to global stages',
      resetStagesConfirm: 'Remove project-specific stages and map tasks back to global stages?',
      stageOrderHint: 'Stages stay grouped by category: Unstarted, In progress, Completed, Cancelled. Reordering moves within the same category.',
      stageName: 'Stage name',
      stageCategory: 'Category',
      stageColor: 'Color',
      collapsedByDefault: 'Collapse column by default',
      addStageSubmit: 'Add stage',
      moveUp: 'Move up',
      moveDown: 'Move down',
      tasksCount: '{n} tasks',
      deleteStageTitle: 'Delete stage “{name}”',
      deleteStageDesc: 'Select a target stage to migrate {n} task(s) before deleting.',
      deleteStageEmptyDesc: 'Remove this stage from the board?',
      migrateToStage: 'Move tasks to',
      cannotDeleteLastStage: 'Cannot delete the last stage.',
      labelName: 'Label name',
      labelScope: 'Scope',
      labelColor: 'Color',
      addLabelSubmit: 'Create label',
      deleteLabel: 'Delete label',
      deleteLabelAria: 'Delete label “{name}”',
      deleteLabelConfirm: 'Delete label “{name}”?',
      deleteLabelBoardConfirm: 'Permanently delete label “{name}” from the board? This removes the label definition itself, not just from this task.',
      deleteLabelUsedConfirm: 'Label “{name}” is used by {n} other task(s). Delete it?',
      noLabelsYet: 'No labels yet. Create one below.',
      turnEndMoveLabel: 'Auto-move In Progress task on turn end',
      turnEndMoveHint: 'When a linked chat finishes normally while the task is in the first In Progress stage, move it automatically. Abnormal interruptions always move it to Needs Me; replying pulls Todo or Needs Me back to In Progress.',
      turnEndMove_off: 'Off',
      turnEndMove_waiting: 'Move to Needs Me',
      turnEndMove_review: 'Move to Review',
      projectName: 'Project name',
      projectKey: 'Key (optional)',
      projectKeyHint: '2 to 12 uppercase letters, digits, or underscores. Leave blank to auto-generate.',
      projectCwd: 'Workspace directory (optional)',
      projectColor: 'Color',
      createProjectTitle: 'New project',
      deleteProject: 'Delete project',
      deleteProjectConfirm: 'Delete project “{name}”?',
      migrateToProject: 'Move tasks to project',
      projectUpdated: 'Project updated',
      projectDeleted: 'Project deleted',
      stagesReset: 'Reverted to global stages',
      createTaskTitle: 'New task',
      editStageTitle: 'Edit stage',
      createStageTitle: 'New stage',
      palette_stage: 'Change stage',
      palette_priority: 'Change priority',
      palette_labels: 'Toggle labels',
      palette_parent: 'Select parent task',
      paletteFilter: 'Filter…',
      paletteCreateLabel: 'Create label “{name}”',
      overdue: 'Overdue',
      dueToday: 'Today',
      justNow: 'just now',
      shortcutsLabel: 'Keyboard shortcuts',
      shortcutsHint: 'C new · / search · J/K nav · S stage · P priority · L labels · Alt+drag nest',
      edit: 'Edit',
      stageUpdated: 'Stage updated',
      stageCreated: 'Stage created',
      stageDeleted: 'Stage deleted',
      labelCreated: 'Label created',
      labelUpdated: 'Label updated',
      labelDeleted: 'Label deleted',
      projectCreated: 'Project created',
      taskCreated: 'Created {id}',
      taskDeleted: 'Task deleted',
      sessionStarted: 'Started chat',
      sessionLinked: 'Linked chat',
      sessionUnlinked: 'Unlinked chat',
      settingsSaved: 'Settings updated',
      noteUpdated: 'Note updated',
      noteDeleted: 'Note deleted',
      tabDetails: 'Details',
      tabChat: 'Chat',
      splitView: 'Split',
      exitSplit: 'Exit split',
      openFullChat: 'Open in full chat',
      focusInPane: 'View chat',
      loadingChat: 'Loading conversation…',
      chatLoadFailed: 'Could not load conversation',
      noLinkedChatTitle: 'No conversation linked yet',
      noLinkedChatHint: 'Start a new agent chat with this task brief, or link an existing session.',
      newLinkedChat: 'Start another chat',
      backToQueue: 'Queue',
      markDone: 'Mark done',
      markedDone: 'Marked done',
      toggleDetails: 'Details',
      focusEmptyTitle: 'No tasks in focus queue',
      focusEmptyHint: 'Press C to create a task, or adjust filters above.',
      focusPickTask: 'Select a task from the queue',
      embedUnavailable: 'Embedded conversation is unavailable in this host. Open in full chat instead.',
      convViewLabel: 'Conversation view',
      drawerViewLabel: 'Task view',
      openDetails: 'Open details',
      menuBack: 'Back',
      sectionLinks: 'Linked Docs & Canvases',
      linkResourceBtn: 'Link doc / canvas',
      linkResourceModalTitle: 'Link Docs & Canvases',
      pickResourceModalTitle: 'Insert canvas or resource',
      pickResourceManualBtn: 'Insert path',
      linkTabMemorial: 'Memorials & Boards',
      linkTabCanvas: 'Canvases',
      linkTabFile: 'Workspace Files',
      linkTabImage: 'Images',
      linkTabGithub: 'GitHub PR / Issue',
      linkSearchPlaceholder: 'Filter by title or path…',
      linkLoading: 'Loading resources…',
      linkMemorialUnavailable: 'Memorial plugin is not installed or unavailable.',
      linkNoMemorials: 'No memorials or spatial boards yet.',
      linkNoCanvases: 'No canvases found in this workspace.',
      linkNoFiles: 'No matching workspace documents found.',
      linkNoImages: 'No matching images found in this workspace.',
      linkManualCanvasPh: 'Canvas path (e.g. .dsh/canvases/demo.canvas.tsx)…',
      linkManualFilePh: 'Relative or absolute file path…',
      linkManualImagePh: 'Image path (e.g. docs/screenshot.png)…',
      linkManualGithubPh: 'GitHub PR/Issue URL or owner/repo#123…',
      linkGithubTitlePh: 'Optional custom title…',
      linkGithubHint: 'Paste a GitHub PR or Issue URL (or owner/repo#123) to link it to this task.',
      linkGithubInvalid: 'Enter a valid http(s) GitHub URL or owner/repo#123.',
      linkAddManual: 'Link path',
      linkAddGithub: 'Link GitHub',
      linkAdded: 'Resource linked',
      linkRemoved: 'Resource unlinked',
      linkAlreadyLinked: 'Linked',
      linkTypeDoc: 'Brief',
      linkTypeBoard: 'Board',
      linkTypeCanvas: 'Canvas',
      linkTypeFile: 'File',
      linkTypeImage: 'Image',
      linkTypeUrl: 'Link',
      linkTypeGithub: 'GitHub',
      linkTypeGithubPr: 'PR',
      linkTypeGithubIssue: 'Issue',
      startRoleLabel: 'Role (optional)',
      startRoleNone: 'No role (default)',
      linkCountTip: '{n} linked resources',
      linkCountOneTip: '1 linked resource',
      linkCopyPath: 'Copy path / ID',
      linkCopiedPath: 'Copied path',
      linkPreview: 'Preview',
      linkOpen: 'Open',
      linkMemorialMissing: 'Memorial plugin is not installed; ID copied.',
      previewTitle: 'Document Preview',
      previewLoading: 'Loading preview…',
      previewFailed: 'Could not preview file',
      previewBinary: 'Binary file cannot be rendered as text. Copy the path to open it externally.',
      previewTruncated: 'Showing first 64 KiB of {size}.',
      previewRendered: 'Rendered',
      previewRaw: 'Source',
      previewCopyPath: 'Copy path',
      previewZoomImage: 'Zoom image',
      canvasPreviewTitle: 'Canvas Preview',
      canvasTabPreview: 'Preview',
      canvasTabSource: 'Source',
      canvasOpenSidebar: 'Open in canvas sidebar',
      canvasLoadFailed: 'Failed to load canvas',
      canvasCompileErrors: '{n} compile error(s) in canvas',
      canvasRuntimeError: 'Canvas runtime error',
      linkDone: 'Done',
      linkRefresh: 'Refresh',
      specHeading: 'Spec',
      specEdit: 'Edit Spec',
      specExpand: 'Expand Spec view',
      specCollapse: 'Collapse to drawer',
      specBackToBoard: 'Back to board',
      specToggleRail: 'Toggle details panel',
      specTabDoc: 'Spec',
      specEmptyPrompt: 'Write a structured spec with headings, checklists, tables, and screenshots…',
      specStartWriting: 'Write Spec',
      specCopyMd: 'Copy Markdown',
      specCopiedMd: 'Spec Markdown copied',
      specEditorLoading: 'Loading spec editor…',
      specDiscardTitle: 'Discard unsaved spec changes?',
      specKeepEditing: 'Keep editing',
      specDiscard: 'Discard',
      specImageCount: '{n} images',
      specImageOne: '1 image',
      specLightboxDialog: 'Image preview',
      specLightboxClose: 'Close image preview',
      composerAttachImage: 'Image',
      composerUploadingImage: 'Uploading…',
      composerImageFailed: 'Image upload failed',
      composerRemoveImage: 'Remove image',
      startImagesHint: 'Will attach {n} spec images for vision-capable models (auto-falls back to text if unsupported).',
      startImagesHintOne: 'Will attach 1 spec image for vision-capable models (auto-falls back to text if unsupported).',
      sessionStartedTextFallback: 'Chat started (model does not accept images; sent text-only)',
      skillsUserOnly: 'User only',
      startBriefPlaceholder: 'Edit the launch message, type / to invoke skills…',
      kickoffTplTitle: 'Task launch prompt template',
      kickoffTplHint: 'Default initial message when starting a chat from a task. Leave blank for the built-in template; type / to insert skills.',
      kickoffTplConfigBtn: 'Configure template',
      kickoffTplCloseBtn: 'Hide template',
      kickoffTplCustomBadge: 'Custom',
      kickoffTplDefaultBadge: 'Built-in default',
      kickoffTplVarsLabel: 'Insert variable',
      kickoffTplMoreVars: 'More',
      kickoffTplLessVars: 'Less',
      kickoffTplCondHint: 'Wrap optional blocks with {{#field}}…{{/field}} to omit them when empty.',
      kickoffTplPlaceholder: 'Write a launch prompt template, click chips to insert variables, or type / for skills…',
      kickoffTplPreviewShow: 'Preview',
      kickoffTplPreviewHide: 'Hide preview',
      kickoffTplSave: 'Save template',
      kickoffTplSaveApply: 'Save & apply',
      kickoffTplReset: 'Reset to default',
      kickoffTplSaved: 'Launch template saved',
      kickoffTplResetDone: 'Reverted to built-in default template',
      tplVar_id: 'ID',
      tplVar_title: 'Title',
      tplVar_description: 'Description',
      tplVar_subtasks: 'Subtasks',
      tplVar_links: 'Linked resources',
      tplVar_path: 'Task file path',
      tplVar_project: 'Project',
      tplVar_stage: 'Stage',
      tplVar_priority: 'Priority',
      tplVar_labels: 'Labels',
      tplVar_due: 'Due date',
      tplVar_notes: 'Notes',
      specBoardShort: 'Board',
      specTabSplit: 'Split',
      specCopyMdFull: 'Copy Spec Markdown',
      specCopyBrief: 'Copy task brief',
      specCopiedBrief: 'Task brief copied',
      specCopyDraft: 'Copy draft',
      specCopiedDraft: 'Spec draft copied',
      specUpdatedElsewhere: 'Spec updated elsewhere. Copy your draft or reload to see the latest version.',
      specSaveError: 'Failed to save Spec',
      specSaveConflict: 'Spec version conflict. Copy your draft or reload to pull the latest version.',
      specQuickAdvance: 'Move to {stage}',
      specMovedStage: 'Moved to {stage}',
      specPulseChecklist: 'Checklist {done}/{total}',
      specPulseSubtasks: 'Subtasks {done}/{total}',
      specPulseChats: '{n} chats',
      specPulseChatsOne: '1 chat',
      specPulseDeliverables: 'Deliverables {n}',
      specSetDue: 'Set due date',
      specSetParent: 'Set parent',
      specAddLabel: 'Add label',
      specLabelFilterPh: 'Filter or create label…',
      specLabelCreateRow: 'Create “{name}”',
      specLabelEmpty: 'No labels yet',
      specLabelRemove: 'Remove label',
      specSubtasksFromSpec: 'Create {n} from Spec',
      specSubtasksSplitToast: 'Created {n} subtask(s) from Spec',
      specAddSubtaskTrigger: 'Add subtask',
      specStartSubtaskChat: 'Start chat for subtask',
      specStartChatAction: 'Start',
      specLinkChatAction: 'Link',
      specEmptyChatRow: 'Start an Agent chat with this Spec',
      specEmptyLinksRow: 'Link a memorial, canvas, or workspace doc',
      specLinkAction: 'Link',
      sectionSpecImages: 'Spec images',
      sectionVisualAssets: 'Visual assets',
      sectionTimeline: 'Activity & deliverables',
      specAddNoteTrigger: 'Log progress or deliverable note',
      specAddNoteBtn: 'Log progress',
      specNoteShortcutHint: '⌘↵ to post',
      noteAttachImage: 'Image',
      noteAttachResource: 'Canvas / Doc',
      drawerFullViewBtn: 'Full view',
      wsNavSpec: 'Spec',
      wsNavSubtasks: 'Subtasks',
      wsNavAcceptance: 'Verification & Deliverables',
      wsNavActivity: 'Activity & Notes',
      specEditShortcut: 'Edit (E)',
      specFullscreenShortcut: 'Workspace (F)',
      specDrawerEmptyPrompt: 'Write a Spec, acceptance checklist, or paste screenshots…',
      specMoreActions: 'More actions',
      specStagePipeline: 'Delivery stages',
      specRetrySave: 'Retry save',
      staleGateLabel: 'Spec drift gate',
      staleGateHint: 'Controls how linked sessions react after you publish Spec edits.',
      staleGate_off: 'Off',
      staleGate_warn: 'Warn',
      staleGate_block: 'Block',
      requiredEvidencesLabel: 'Required completion evidences',
      requiredEvidencesHint: 'Agents must attach these evidence kinds before moving tasks to Done ({n}/8).',
      customEvidencePh: 'Custom slug (e.g. e2e_pass)…',
      customEvidenceInvalid: 'Use lowercase letters, digits, _ or - (max 32 chars).',
      syncSpecBtn: 'Sync spec',
      syncSpecTip: 'Publish latest Spec revision to linked sessions',
      syncSpecDone: 'Published Spec v{rev} to linked sessions',
      specStaleBadge: 'Spec stale',
      sectionEvidences: 'Verification evidences',
      evidenceAddTrigger: 'Add verification evidence',
      evidenceAddBtn: 'Add evidence',
      evidenceKindLabel: 'Kind',
      evidenceKindCustom: 'Custom kind…',
      evidenceRequiredTag: 'Required',
      evidenceSummaryPh: 'Concise verification summary (command, result, scope)…',
      evidenceUriPh: 'Optional link, log path, or URL…',
      evidenceAdded: 'Verification evidence added',
      evidenceUpdated: 'Verification evidence updated',
      evidenceDeleted: 'Verification evidence removed',
      evidenceEdit: 'Edit evidence',
      evidenceSaveBtn: 'Save evidence',
      evidenceAttachImage: 'Image',
      evidenceAttachResource: 'Canvas / Doc',
      evidenceToggleUri: 'Add link / path',
      evidenceAttachmentsMax: 'At most 6 attachments per evidence.',
      evidenceRemoveAttachment: 'Remove attachment',
      evidenceCopyUri: 'Copy URI / path',
      evidenceOpenUri: 'Open link',
      evidenceRemove: 'Remove evidence',
      evidenceMissingHint: 'Missing: {kinds}',
      evidencePulse: 'Evidences {done}/{total}',
      evidencePulseCount: 'Evidences {n}',
      forceCompleteTitle: 'Missing required evidences',
      forceCompleteDesc: '{id} is missing required verification evidences before moving to “{stage}”. Complete anyway?',
      forceCompleteConfirm: 'Complete anyway',
      asBuiltWriteBtn: 'Summarize changes',
      asBuiltRefreshBtn: 'Refresh summary',
      asBuiltRunning: 'Summarizing…',
      asBuiltSavedLlm: 'Summary written to end of Spec',
      asBuiltSavedFallback: 'Structured summary written to end of Spec',
      asBuiltFailed: 'Failed to summarize changes',
      asBuiltTip: 'Summarize workspace diffs, evidences, and session conclusions at the end of the Spec',
      projEvidencesBadge: '{n} req. ev.',
      saving: 'Saving…',
      modalTitle: 'Send to Task Board',
      quickTitle: 'New Task',
      loadingMsg: 'Loading message…',
      mCreate: 'Create Task',
      mNote: 'Save as Note',
      fTitle: 'Title',
      fDesc: 'Description',
      fPrj: 'Project',
      fPrjAuto: 'Current workspace (auto)',
      fTask: 'Target task',
      fNote: 'Note',
      bindReplaceHint: 'Currently bound to {id}; binding replaces it.',
      noTasks: 'No tasks yet.',
      saveNote: 'Save note',
      noteSaved: 'Note saved',
      reqTitle: 'Title is required.',
      reqNote: 'Note is required.',
      reqTask: 'Select a task.',
      err_duplicate_project_key: 'Project key already exists.',
      err_duplicate_project_cwd: 'Another project already tracks this directory.',
      err_duplicate_stage: 'A stage with this name already exists.',
      err_duplicate_label: 'A label with this name already exists.',
      err_max_projects: 'Project limit reached.',
      err_max_stages: 'Stage limit reached.',
      err_max_labels: 'Label limit reached.',
      err_invalid_due_date: 'Due date must use YYYY-MM-DD format.',
      err_invalid_project_key: 'Project key must be 2 to 12 uppercase letters, digits, or underscores starting with a letter.',
      err_stage_not_in_project: 'Selected stage does not belong to this project.',
      err_cross_project_parent: 'Parent task must belong to the same project.',
      err_invalid_parent: 'Cannot nest a task under itself or its descendant.',
      err_last_stage: 'Cannot delete the last stage.',
      err_last_project: 'Cannot delete the last project.',
      err_stage_has_tasks: 'Select a target stage to migrate existing tasks first.',
      err_project_has_tasks: 'Select a target project to migrate existing tasks first.',
      err_worktree_error: 'Could not create Git worktree.',
      err_max_links: 'Linked resource limit reached.',
      err_max_evidence_attachments: 'At most 6 attachments allowed per evidence.',
      err_invalid_link_kind: 'Unsupported resource type.',
      err_invalid_link_ref: 'Resource path or ID is required.',
      err_forbidden_path: 'File path is outside the allowed workspace.',
      err_missing_description: 'Please enter a task description first.',
      err_no_model_available: 'No background model available. Configure one in Task Board settings.',
      err_llm_unavailable: 'Background LLM service is unavailable in this profile.',
      err_generate_timeout: 'Generation timed out. Please retry.',
      setTitle: 'Task Board',
      setDesc: 'Configure automatic board behavior across DSH conversations.',
      setTurnEndMove: 'Auto-move In Progress task on turn end',
      setTurnEndMoveHint: 'When a linked chat finishes normally while the task is in the first In Progress stage, move it automatically. Abnormal interruptions always move it to Needs Me; replying pulls Todo or Needs Me back to In Progress.',
      setOpenBoard: 'Open Task Board',
      setSaved: 'Saved',
      genTitle: 'Generate tasks from chat',
      genUpdateTitle: 'Update task from chat',
      genUpdateTitleId: 'Update {id} from chat',
      genPreflightHint: 'Optional instructions to steer how tasks are extracted or updated from this conversation.',
      genModeLabel: 'Generation mode',
      genModeCreate: 'Create new task(s)',
      genModeUpdate: 'Update {id}',
      genFocusLabel: 'Instructions (optional)',
      genFocusPh: 'e.g. Split into backend & frontend tasks, focus on API contract…',
      genStartBtn: 'Start generating',
      genRunningTitle: 'Analyzing conversation and drafting tasks…',
      genRunningHint: 'You can close this dialog and keep working; a ready banner will appear in the sidebar.',
      genKeepBg: 'Continue in background',
      genCancelBtn: 'Cancel generation',
      genRefinePh: 'Refine instructions and regenerate…',
      genRegenerate: 'Regenerate',
      genEmptyDraft: 'No tasks were extracted from this conversation. Add instructions above and regenerate.',
      genSelectedCount: '{m} of {n} selected',
      genTaskNum: 'Task {n}',
      genNoParent: 'None (top-level task)',
      genBoundTag: 'Current chat',
      genNewLabelPrefix: 'New: ',
      genSpecLabel: 'Spec (Markdown)',
      genSpecPh: 'Task details, context, acceptance criteria…',
      genAddSubtask: 'Add subtask',
      genSubtaskPh: 'Subtask title…',
      genRemoveSubtask: 'Remove subtask',
      genBindSession: 'Create and bind current conversation',
      genDiscard: 'Discard draft',
      genLater: 'Review later',
      genCreateOne: 'Create task',
      genCreateMany: 'Create {n} tasks',
      genApplyUpdate: 'Apply updates',
      genSubmitting: 'Applying…',
      genNeedTitle: 'All selected tasks require a title.',
      genNeedSelection: 'Select at least one task to create.',
      genRevert: 'Revert',
      genChangedPrefix: 'Changed',
      genNewSubtasks: 'New subtasks',
      genNewLinks: 'New linked resources',
      genAppendNote: 'Append task note',
      genNotePh: 'Summary or decision to record as a note…',
      genNoChanges: 'No changes to apply.',
      genConflictRegen: 'Refresh & regenerate',
      genField_title: 'Title',
      genField_description: 'Spec',
      genField_projectId: 'Project',
      genField_statusId: 'Stage',
      genField_priority: 'Priority',
      genField_dueAt: 'Due date',
      genField_labels: 'Labels',
      genField_subtasks: 'Subtasks',
      genField_links: 'Links',
      genField_note: 'Note',
      genSettingsTitle: 'AI task generation',
      genSettingsHint: 'Defaults used when generating or updating task drafts from a conversation.',
      genModelLabel: 'Model',
      genModelAuto: 'Follow current conversation (default)',
      genModelLoading: 'Follow current conversation (loading models…)',
      genModelUnavailable: 'Follow current conversation (choices unavailable)',
      genSubtasksLabel: 'Generate subtasks',
      genSubtasksHint: 'Off by default to create main tasks only. Turn on to let AI break tasks down into subtasks.',
      genRetry: 'Retry',
      genDismiss: 'Dismiss',
      genBindThis: 'Bind to this chat',
      layoutRoutines: 'Routines',
      newRoutine: 'New routine',
      routineSearchPlaceholder: 'Search routines…',
      routineSearchLabel: 'Search routines',
      routinesCount: '{n} routines',
      routineCountOne: '1 routine',
      routineSort_smart: 'Smart · Pinned & due first',
      routineSort_smart_short: 'Smart',
      routineSort_overdue: 'Longest since run',
      routineSort_overdue_short: 'Longest ago',
      routineSort_recent: 'Recently run',
      routineSort_recent_short: 'Recent',
      routineSort_title: 'Title',
      routineSort_title_short: 'Title',
      routineFilterAll: 'All',
      routineFilterDue: 'Due',
      routineFilterActive: 'Active',
      routineFilterPinned: 'Pinned',
      routineProjectOnly: 'This project only',
      routineScopeGlobal: 'All projects (Global)',
      routineScopeGlobalShort: 'Global',
      routineCadenceLabel: 'Suggested cadence',
      routineCadenceNone: 'On-demand (no reminder)',
      routineCadence1: 'Daily',
      routineCadence3: 'Every 3 days',
      routineCadence7: 'Weekly (7 days)',
      routineCadence14: 'Biweekly (14 days)',
      routineCadence30: 'Monthly (30 days)',
      routineCadenceCustom: 'Every {n} days',
      routineCadenceShort1: 'Daily',
      routineCadenceShort3: 'Every 3d',
      routineCadenceShort7: 'Weekly',
      routineCadenceShort14: 'Biweekly',
      routineCadenceShort30: 'Monthly',
      routineCadenceShortCustom: 'Every {n}d',
      routineDueNow: 'Due now',
      routineOverdueDays: '{n}d overdue',
      routineDueSince: 'Due · {n}d ago',
      routineNextDueIn: 'Next suggested in {n}d',
      routineDueBannerNever: 'Suggested {cadence}. This routine has not been run yet.',
      routineDueBannerOverdue: 'Suggested {cadence}. Last run {ago}.',
      routineNeverRun: 'Never run',
      routineRunsOne: '1 run',
      routineRunsMany: '{n} runs',
      routineLastRunSummaryOne: 'Last: {ago} · 1 run',
      routineLastRunSummaryMany: 'Last: {ago} · {n} runs',
      rtJustNow: 'Just now',
      rtHoursAgo: '{n}h ago',
      rtYesterday: 'Yesterday',
      rtDaysAgo: '{n}d ago',
      routineRunBtn: 'Run',
      routineRunAction: 'Run…',
      routineAddBoardAction: 'Add to board',
      routinePinAction: 'Pin',
      routineUnpinAction: 'Unpin',
      routineDuplicateAction: 'Duplicate',
      routineDeleteAction: 'Delete routine',
      routineCopySuffix: ' (Copy)',
      routineEmptyTitle: 'Build your routine library',
      routineEmptyHint: 'Save recurring work you run periodically, track cadence freshness, and launch a board task or Agent chat in one click.',
      routineStarterHeading: 'Quick start templates (customize or add directly)',
      routineStarterCustomize: 'Customize…',
      routineStarterAdd: 'Add',
      routineNoMatches: 'No routines match the current filter.',
      routineDrawerTitle: 'Routine',
      routineFieldScope: 'Scope',
      routineFieldCadence: 'Cadence',
      routineFieldPriority: 'Priority',
      routineFieldRuns: 'Runs',
      routineFieldModel: 'Default model',
      routineFieldWorktree: 'Worktree',
      routineWorktreeEnabled: 'Create isolated Git worktree',
      routinePromptSection: 'Prompt & instructions',
      routinePromptEmpty: 'Click to add instructions or /skill prompts…',
      routineHistorySection: 'Run history',
      routineHistoryEmpty: 'No board tasks created from this routine yet.',
      routineCreateTitle: 'New routine',
      routineEditTitle: 'Edit routine',
      routineDuplicateTitle: 'Duplicate routine',
      saveAsRoutine: 'Save as routine',
      saveAsRoutineTitle: 'Save as routine',
      routineTitleLabel: 'Routine name',
      routineTitlePlaceholder: 'e.g. Optimize recently added code performance',
      routinePromptLabel: 'Task instructions / prompt',
      routinePromptPlaceholder: 'Describe what to check or execute each run, type / to invoke skills…',
      routinePinnedLabel: 'Pin to top',
      routinePinnedHint: 'Keep this routine ahead of others in Smart sort.',
      routineWorktreeLabel: 'Use isolated Git worktree by default',
      routineModelHint: 'Used by default when starting a chat from this routine; can be overridden per run.',
      routineCreated: 'Routine created',
      routineUpdated: 'Routine updated',
      routineDeleted: 'Routine deleted',
      routinePinnedToast: 'Pinned routine',
      routineUnpinnedToast: 'Unpinned routine',
      routineConflictBanner: 'This routine was updated elsewhere (version conflict). Reloaded latest data.',
      deleteRoutineTitle: 'Delete routine?',
      deleteRoutineHint: 'Tasks and conversations already created from this routine will remain on the board.',
      runRoutineTitle: 'Run “{title}”',
      runModeChat: 'Create task & start chat',
      runModeBoard: 'Add to board only',
      runTargetProject: 'Target project',
      runTaskTitle: 'Task title',
      runInstructionsLabel: 'Run instructions (editable)',
      runLaunchChat: 'Create & start chat',
      runLaunchBoard: 'Add to board',
      runLaunching: 'Launching…',
      runRetryChat: 'Retry start chat',
      routineActiveBannerOne: 'Active task {id} (“{title}”) is already open on the board.',
      routineActiveBannerMany: '{n} active tasks from this routine are open on the board (latest: {id}).',
      routineOpenActive: 'Open {id}',
      routineRetryHint: 'Task {id} was created. Retrying starts chat for {id} without creating a duplicate task.',
      routineChatStarted: 'Created {id} and started chat',
      routineReqProject: 'Select a target project.',
      err_max_routines: 'Routine limit reached.',
      err_invalid_cadence_days: 'Cadence must be a positive number of days (1–365).',
      err_routine_not_found: 'Routine no longer exists.',
      err_invalid_routine: 'Invalid routine data.',
      previewJsonTree: 'Tree',
      previewCode: 'Code',
      previewOpenNative: 'Open in DSH Preview',
      previewNativeOpened: 'Opened in DSH document preview',
      previewNativeUnavailable: 'No active session available for DSH sidebar preview.',
      jsonCopyValue: 'Copy value',
      jsonCopyJson: 'Copy JSON',
      jsonCopyPath: 'Copy path',
      jsonCopyPretty: 'Copy formatted JSON',
      jsonCopyCompact: 'Copy compact JSON',
      jsonCopied: 'Copied',
      jsonCopyFailed: 'Copy failed',
      jsonCollapse: 'Collapse node',
      jsonExpand: 'Expand node',
      ackForceComplete: 'I confirm marking this task complete despite missing evidence.',
      ackDeleteTask: 'I understand this permanently deletes this task.',
      ackDeleteStage: 'I understand this removes this stage from the workflow.',
      ackDeleteRoutine: 'I understand this permanently deletes this routine.',
      ackConfirmDrop: 'I understand and want to apply this change.',
      paletteHintNav: 'Navigate',
      paletteHintSelect: 'Select',
      paletteHintClose: 'Close',
      dockEmptyPane: 'Empty pane',
      dockSplitPane: 'Split pane',
      dockSplitLimit: 'Pane limit reached',
      dockSplitNarrow: 'Widen panel to split',
      dockCloseTab: 'Close tab',
      dockAddTab: 'Add tab',
      dockFloat: 'Dock panel',
      dockCloseFloat: 'Close floating panel',
      dockDropCenter: 'Move here',
      dockDropLeft: 'Split left',
      dockDropRight: 'Split right',
      dockDropTop: 'Split top',
      dockDropBottom: 'Split bottom',
      dockTabSpec: 'Spec',
      dockTabDetails: 'Details',
      dockTabChat: 'Chat',
      backToChat: 'Back to chat',
      backToChatNamed: 'Back to chat · {title}',
      peekOpenBoard: 'Open on Board',
      peekBindChat: 'Bind to this chat',
      peekBoundChat: 'Bound to this chat',
      peekBackPrev: 'Back to {id}',
      peekNotFound: 'Task not found or already deleted.',
      peekBoundToast: 'Bound to current chat',
      diffCodeLabel: 'Diff',
      diffWrapLabel: 'Wrap lines',
      diffUnwrapLabel: 'No wrap',
      diffCopy: 'Copy diff',
      diffCopied: 'Copied',
      diffCollapseAria: 'Collapse diff',
      diffExpandAria: 'Expand {n} hidden lines',
      diffCollapse: 'Show less',
      diffExpand: 'Show {n} more lines',
      genViewEdit: 'Edit',
      genViewDiff: 'Diff',
      genConflictDiffTitle: 'Board latest vs your draft',
      genWasPrefix: 'Before:',
      diffCompareBtn: 'Compare diff',
      diffEmptyValue: '(empty)',
      syncSpecModalTitle: 'Publish Spec v{rev} to linked sessions?',
      syncSpecModalDesc: 'Review changes since the last published Spec revision before syncing to linked sessions.',
      syncSpecModalConfirm: 'Publish Spec v{rev}',
      asBuiltModalTitle: 'Preview As-built summary',
      asBuiltModalDesc: 'Review the generated summary diff before updating this task’s Spec.',
      asBuiltApplyBtn: 'Apply summary',
      asBuiltSourceLlm: 'AI distilled',
      asBuiltSourceFallback: 'Structured summary',
      kickoffResetModalTitle: 'Revert to built-in default template?',
      kickoffResetModalDesc: 'This will replace your custom kickoff prompt template with the built-in default.',
      kickoffResetConfirm: 'Revert to default',
      routineConflictDiffLabel: 'Latest saved vs your edits',
      routineUseLatestBtn: 'Load latest',
    }

    const ZH = {
      mdCopyCode: '复制代码', mdCopiedCode: '已复制', mdCodeLabel: '代码', mdWrap: '自动换行', mdUnwrap: '取消换行', mdFootnotes: '脚注',
      boardTitle: '任务看板',
      allProjects: '全部',
      newProject: '新建项目',
      searchPlaceholder: '搜索任务…',
      searchLabel: '搜索任务',
      clearSearch: '清除搜索',
      needsAttention: '待关注 ({n})',
      needsAttentionShort: '关注 {n}',
      needsMePill: '需要我 ({n})',
      needsMeShort: '待我 {n}',
      layoutBoard: '看板',
      layoutList: '列表',
      layoutFocus: '专注',
      layoutLabel: '视图布局',
      groupBy: '分组',
      group_stage: '阶段',
      group_priority: '优先级',
      group_project: '项目',
      group_label: '标签',
      swimlane: '泳道',
      swim_none: '无泳道',
      swim_project: '项目',
      swim_priority: '优先级',
      sortBy: '排序',
      sort_manual: '手动顺序',
      sort_priority: '优先级',
      sort_due: '截止日期',
      sort_updated: '最近更新',
      filters: '筛选',
      manage: '管理',
      refresh: '刷新',
      newTask: '新建任务',
      newCompact: '新建',
      openCoS: '总控',
      handToCoS: '交给总控处理',
      viewOptions: '视图选项',
      filterStages: '阶段',
      filterPriority: '优先级',
      filterLabels: '标签',
      filterAll: '全部',
      showClosed: '显示已关闭',
      compactMode: '紧凑视图',
      comfortableMode: '标准视图',
      showMoreTasks: '展开更多 {n} 条',
      showAllTasks: '全部 ({n})',
      showLessTasks: '收起',
      focusClosedGroup: '已关闭 ({n})',
      focusActiveClear: '当前没有活跃任务',
      expandSubtasks: '展开子任务',
      expandSubtasksTip: '展开子任务',
      collapseSubtasksTip: '收起子任务',
      deleteSubtask: '删除子任务',
      clearFilters: '清除筛选',
      addStage: '添加阶段',
      addTaskInCol: '新建任务',
      quickAddPlaceholder: '输入任务标题，回车直接创建…',
      quickAddSubmit: '添加',
      moreActions: '列操作',
      cardActions: '任务操作',
      editStage: '编辑阶段',
      moveLeft: '左移',
      moveRight: '右移',
      moveTaskUp: '上移',
      moveTaskDown: '下移',
      collapseCol: '折叠列',
      expandCol: '展开列',
      deleteStage: '删除阶段',
      unlabeled: '无标签',
      cat_unstarted: '未开始',
      cat_started: '进行中',
      cat_completed: '已完成',
      cat_cancelled: '已取消',
      prio_urgent: '紧急',
      prio_high: '高',
      prio_medium: '中',
      prio_low: '低',
      prio_none: '无优先级',
      rt_running: '运行中',
      rt_needs_attention: '待处理',
      rt_ready: '已就绪',
      rt_idle: '空闲',
      reason_approval: '待审批',
      reason_question: '待回答',
      reason_error: '报错',
      reason_interrupted: '异常中断',
      reason_blocked: '阻塞',
      reason_max_tokens: '达上限',
      openChat: '打开对话',
      startChat: '发起对话',
      chatCountOne: '1 个对话',
      chatCountMany: '{n} 个对话',
      nestAsSubtask: '松手嵌套为子任务（Alt）',
      nestedToast: '已嵌套至 {id}',
      dropIncompatibleStage: '该阶段属于其他项目，请先修改任务所属项目。',
      emptyColumn: '暂无任务',
      emptyBoard: '当前视图下没有匹配的任务。',
      emptyBoardHint: '按 C 新建任务，或调整筛选条件。',
      loadingBoard: '正在加载任务看板…',
      loadFailed: '加载任务看板失败',
      retry: '重试',
      opFailed: '操作失败',
      saved: '已保存',
      copiedId: '已复制 {id}',
      copyId: '复制编号',
      deleteTask: '删除任务',
      deleteTaskConfirm: '确认删除 {id}？',
      deleteTaskSubtasksHint: '默认会将子任务保留并上移到父级。',
      deleteTaskCascade: '同时删除 {n} 个子任务',
      close: '关闭',
      cancel: '取消',
      save: '保存',
      create: '创建',
      delete: '删除',
      done: '完成',
      reload: '重新加载',
      reloadDiscardTitle: '放弃未保存修改并重新加载？',
      reloadDiscardDesc: '重新加载会丢弃当前未保存的标题或 Spec 修改，并替换为看板中的最新版本。',
      reloadDiscardConfirm: '放弃并加载',
      conflictBanner: '该任务已在别处更新（版本冲突），请重新加载获取最新内容。',
      draftNotice: '编辑期间该任务在别处有更新，可保存覆盖或重新加载。',
      titlePlaceholder: '任务标题',
      titleOptionalPh: '任务标题（可选，留空自动取首行）',
      genTitleBtn: 'AI 生成',
      genTitleBusy: '生成中…',
      genTitleTip: '根据描述用 AI 生成简洁标题',
      genTitleRegenTip: '根据当前描述重新生成标题',
      genTitleEmptyTip: '请先填写任务描述，再用 AI 总结标题',
      genTitleCancelTip: '点击取消生成',
      genTitleFailed: 'AI 生成标题失败',
      descLabel: '描述',
      descPlaceholder: '输入 Markdown 描述、验收标准或链接…',
      composerPlaceholder: '描述任务内容，输入 / 调用 Skills…',
      skillsHint: '输入 / 提示 Skills',
      skillsEmpty: '没有匹配的 Skill',
      editTitle: '编辑标题',
      descEmpty: '点击添加 Markdown 描述…',
      preview: '预览',
      unsavedChanges: '未保存',
      propStage: '阶段',
      propPriority: '优先级',
      propProject: '项目',
      propDue: '截止日期',
      propParent: '父任务',
      propLabels: '标签',
      noParent: '无',
      clearDue: '清除截止日期',
      addLabelPlaceholder: '输入标签名…',
      addLabelBtn: '添加',
      openParent: '查看父任务',
      projectChangeWarn: '移动到「{project}」会重新分配任务编号，并解除跨项目父子关联与旧项目私有标签。',
      confirmMoveProject: '确认移动',
      moveProjectTitle: '将 {id} 移动到「{project}」？',
      moveProjectDropWarn: '移动到「{project}」会重新分配任务编号、移除旧项目私有标签，并解除父任务与子任务关联。',
      clearLabelsTitle: '清除 {id} 的全部标签？',
      clearLabelsDesc: '拖入「无标签」列会清除该任务上的全部 {n} 个标签。',
      clearLabelsConfirm: '清除标签',
      sectionChats: '关联对话',
      startChatBrief: '发起对话…',
      linkExistingChat: '关联已有对话',
      noAvailableChats: '暂无其他可关联的近期对话。',
      setPrimary: '设为主对话',
      primarySession: '主对话',
      open: '打开',
      unlink: '解绑',
      unlinkSessionTitle: '取消关联此对话？',
      unlinkSessionDesc: '将「{name}」从当前任务解绑？原对话内容不会被删除。',
      unlinkResourceTitle: '取消关联此资源？',
      unlinkResourceDesc: '将「{name}」从当前任务的关联列表中移除？原文件或奏折不会被删除。',
      noChats: '暂无关联对话。',
      startChatModalTitle: '为 {id} 发起对话',
      startModeBrief: '携带任务简报',
      startModeBlank: '空白对话',
      startBriefLabel: '首条消息（可编辑）',
      startModelLabel: '模型',
      startModelDefault: '默认：{name}',
      startModelLoading: '默认模型（正在加载可选模型…）',
      startModelUnavailable: '默认模型（无法加载可选模型）',
      startEffortLabel: '思考强度',
      startEffortDefault: '默认',
      startEffortDefaultNamed: '默认：{name}',
      startModelHint: '仅作用于本次发起的对话，不会修改全局默认模型。',
      startWorktreeLabel: '新建独立 Git Worktree',
      startBranchLabel: '分支名（可选）',
      startBranchPlaceholder: '默认按任务编号自动生成',
      startLaunch: '发起对话',
      startingChat: '正在发起…',
      sectionSubtasks: '子任务',
      addSubtaskPlaceholder: '添加子任务…',
      addSubtaskBtn: '添加',
      toggleSubtask: '切换子任务完成状态',
      sectionNotes: '备注与交付物',
      authorUser: '你',
      authorAgent: 'Agent',
      openSourceChat: '打开来源对话',
      editNote: '编辑备注',
      deleteNote: '删除备注',
      deleteNoteConfirm: '确认删除这条备注？',
      notePlaceholder: '记录进展备注或交付摘要…',
      addNote: '添加备注',
      noNotes: '暂无备注。',
      manageTitle: '看板管理',
      tabStages: '阶段',
      tabLabels: '标签',
      tabProjects: '项目',
      tabSettings: '设置',
      stageScope: '作用域',
      scopeGlobal: '全局',
      scopeGlobalStages: '全局阶段',
      scopeInheritedNote: '该项目当前继承全局阶段。如需修改全局阶段请切换上方作用域；或在下方新增阶段以启用该项目专属阶段。',
      scopeCustomNote: '该项目已启用专属阶段配置。',
      resetToGlobalStages: '恢复使用全局阶段',
      resetStagesConfirm: '确认删除该项目专属阶段，并将任务自动映射回全局阶段？',
      stageOrderHint: '阶段按「未开始、进行中、已完成、已取消」四类分段排列，调整顺序仅在同分类内生效。',
      stageName: '阶段名称',
      stageCategory: '分类',
      stageColor: '颜色',
      collapsedByDefault: '默认折叠该列',
      addStageSubmit: '添加阶段',
      moveUp: '上移',
      moveDown: '下移',
      tasksCount: '{n} 个任务',
      deleteStageTitle: '删除阶段“{name}”',
      deleteStageDesc: '该阶段下仍有 {n} 个任务，请选择迁移目标阶段。',
      deleteStageEmptyDesc: '确认从看板中删除此阶段？',
      migrateToStage: '迁移任务至',
      cannotDeleteLastStage: '无法删除最后一个阶段。',
      labelName: '标签名称',
      labelScope: '作用域',
      labelColor: '颜色',
      addLabelSubmit: '创建标签',
      deleteLabel: '删除标签',
      deleteLabelAria: '删除标签“{name}”',
      deleteLabelConfirm: '删除标签“{name}”？',
      deleteLabelBoardConfirm: '确认从看板永久删除标签“{name}”？这会删除该标签本身，而不仅是从当前任务移除。',
      deleteLabelUsedConfirm: '标签“{name}”还用于其他 {n} 个任务，确认删除？',
      noLabelsYet: '暂无标签，可在下方创建。',
      turnEndMoveLabel: 'Agent 回合结束时自动流转',
      turnEndMoveHint: '关联对话正常结束且任务处于首个进行中阶段时自动移出；异常中断始终会移入待我处理；回复继续对话时会将待办或待我处理拉回进行中。',
      turnEndMove_off: '关闭',
      turnEndMove_waiting: '移入待我处理',
      turnEndMove_review: '移入待评审',
      projectName: '项目名称',
      projectKey: '代号（可选）',
      projectKeyHint: '2 到 12 位以字母开头的大写字母、数字或下划线，留空则自动生成。',
      projectCwd: '工作目录路径（可选，支持 ~）',
      projectColor: '颜色',
      createProjectTitle: '新建项目',
      deleteProject: '删除项目',
      deleteProjectConfirm: '确认删除项目“{name}”？',
      migrateToProject: '迁移任务至项目',
      projectUpdated: '项目已更新',
      projectDeleted: '项目已删除',
      stagesReset: '已恢复为全局阶段',
      createTaskTitle: '新建任务',
      editStageTitle: '编辑阶段',
      createStageTitle: '新建阶段',
      palette_stage: '切换阶段',
      palette_priority: '设置优先级',
      palette_labels: '编辑标签',
      palette_parent: '选择父任务',
      paletteFilter: '输入筛选…',
      paletteCreateLabel: '新建标签“{name}”',
      overdue: '已逾期',
      dueToday: '今天',
      justNow: '刚刚',
      shortcutsLabel: '键盘快捷键',
      shortcutsHint: 'C 新建 · / 搜索 · J/K 移动 · S 阶段 · P 优先级 · L 标签 · 按住 Alt 拖拽嵌套',
      edit: '编辑',
      stageUpdated: '阶段已更新',
      stageCreated: '阶段已创建',
      stageDeleted: '阶段已删除',
      labelCreated: '标签已创建',
      labelUpdated: '标签已更新',
      labelDeleted: '标签已删除',
      projectCreated: '项目已创建',
      taskCreated: '已创建 {id}',
      taskDeleted: '任务已删除',
      sessionStarted: '已发起对话',
      sessionLinked: '已关联对话',
      sessionUnlinked: '已解绑对话',
      settingsSaved: '设置已更新',
      noteUpdated: '备注已更新',
      noteDeleted: '备注已删除',
      tabDetails: '详情',
      tabChat: '对话',
      splitView: '并排',
      exitSplit: '退出并排',
      openFullChat: '在主对话中打开',
      focusInPane: '查看对话',
      loadingChat: '正在加载对话…',
      chatLoadFailed: '无法加载对话',
      noLinkedChatTitle: '尚未关联对话',
      noLinkedChatHint: '携带当前任务简报发起新对话，或关联已有对话。',
      newLinkedChat: '发起新对话',
      backToQueue: '任务列表',
      markDone: '标记完成',
      markedDone: '已标记完成',
      toggleDetails: '详情',
      focusEmptyTitle: '专注队列暂无任务',
      focusEmptyHint: '按 C 新建任务，或调整上方筛选条件。',
      focusPickTask: '从左侧队列选择一个任务',
      embedUnavailable: '当前宿主不支持内嵌对话，请在主对话中打开。',
      convViewLabel: '对话视图',
      drawerViewLabel: '任务视图',
      openDetails: '打开详情',
      menuBack: '返回',
      sectionLinks: '关联文档与画布',
      linkResourceBtn: '关联文档/画布',
      linkResourceModalTitle: '关联文档与画布',
      pickResourceModalTitle: '插入画布或资源',
      pickResourceManualBtn: '插入路径',
      linkTabMemorial: '奏折与画板',
      linkTabCanvas: '交互画布',
      linkTabFile: '工作区文件',
      linkTabImage: '工作区图片',
      linkTabGithub: 'GitHub PR / Issue',
      linkSearchPlaceholder: '按标题或路径筛选…',
      linkLoading: '正在加载资源…',
      linkMemorialUnavailable: '未安装或未启用奏折插件（dsh-memorial）。',
      linkNoMemorials: '暂无奏折或空间画板。',
      linkNoCanvases: '当前工作区下未发现交互画布。',
      linkNoFiles: '当前工作区下未找到匹配文档。',
      linkNoImages: '当前工作区下未找到匹配图片。',
      linkManualCanvasPh: '输入画布路径（如 .dsh/canvases/demo.canvas.tsx）…',
      linkManualFilePh: '输入工作区相对路径或绝对路径…',
      linkManualImagePh: '输入图片路径（如 docs/screenshot.png）…',
      linkManualGithubPh: '输入 GitHub PR/Issue 链接或 owner/repo#123…',
      linkGithubTitlePh: '可选自定义标题…',
      linkGithubHint: '粘贴 GitHub PR 或 Issue 链接（或 owner/repo#123）即可关联到当前任务。',
      linkGithubInvalid: '请输入有效的 http(s) GitHub 链接或 owner/repo#123。',
      linkAddManual: '关联路径',
      linkAddGithub: '关联 GitHub',
      linkAdded: '已关联资源',
      linkRemoved: '已取消关联',
      linkAlreadyLinked: '已关联',
      linkTypeDoc: '奏折',
      linkTypeBoard: '画板',
      linkTypeCanvas: '画布',
      linkTypeFile: '文件',
      linkTypeImage: '图片',
      linkTypeUrl: '链接',
      linkTypeGithub: 'GitHub',
      linkTypeGithubPr: 'PR',
      linkTypeGithubIssue: 'Issue',
      startRoleLabel: '角色（可选）',
      startRoleNone: '不指定角色（默认）',
      linkCountTip: '已关联 {n} 项文档/画布',
      linkCountOneTip: '已关联 1 项文档/画布',
      linkCopyPath: '复制路径 / ID',
      linkCopiedPath: '已复制路径',
      linkPreview: '预览',
      linkOpen: '打开',
      linkMemorialMissing: '未安装奏折插件，已复制奏折 ID。',
      previewTitle: '文档预览',
      previewLoading: '正在加载预览…',
      previewFailed: '无法预览该文件',
      previewBinary: '该文件为二进制格式，暂不支持文本预览，可复制路径在外部打开。',
      previewTruncated: '文件较大，仅展示前 64 KiB（共 {size}）。',
      previewRendered: '渲染',
      previewRaw: '源码',
      previewCopyPath: '复制路径',
      previewZoomImage: '放大查看',
      canvasPreviewTitle: '画布预览',
      canvasTabPreview: '预览',
      canvasTabSource: '源码',
      canvasOpenSidebar: '在侧边栏画布打开',
      canvasLoadFailed: '画布加载失败',
      canvasCompileErrors: '画布存在 {n} 处编译错误',
      canvasRuntimeError: '画布运行错误',
      linkDone: '完成',
      linkRefresh: '刷新',
      specHeading: 'Spec 描述',
      specEdit: '编辑 Spec',
      specExpand: '展开 Spec 视图',
      specCollapse: '收起为抽屉',
      specBackToBoard: '返回看板',
      specToggleRail: '切换右侧属性栏',
      specTabDoc: 'Spec 文档',
      specEmptyPrompt: '撰写完整 Spec（支持标题、验收清单、表格与粘贴截图）…',
      specStartWriting: '开始撰写 Spec',
      specCopyMd: '复制 Markdown',
      specCopiedMd: '已复制 Spec Markdown',
      specEditorLoading: '正在加载 Spec 编辑器…',
      specDiscardTitle: '放弃未保存的 Spec 改动？',
      specKeepEditing: '继续编辑',
      specDiscard: '放弃改动',
      specImageCount: '{n} 张图片',
      specImageOne: '1 张图片',
      specLightboxDialog: '图片预览',
      specLightboxClose: '关闭图片预览',
      composerAttachImage: '图片',
      composerUploadingImage: '上传中…',
      composerImageFailed: '图片上传失败',
      composerRemoveImage: '移除图片',
      startImagesHint: '将自动附带 {n} 张 Spec 图片给多模态模型（不支持视觉时自动降级为纯文本）。',
      startImagesHintOne: '将自动附带 1 张 Spec 图片给多模态模型（不支持视觉时自动降级为纯文本）。',
      sessionStartedTextFallback: '已发起对话（当前模型不支持图片，已自动降级为纯文本）',
      skillsUserOnly: '仅限用户',
      startBriefPlaceholder: '编辑首条消息，输入 / 调用 Skills…',
      kickoffTplTitle: '发起任务内容模板',
      kickoffTplHint: '从任务发起新对话时的默认首条消息；留空使用内置模板，支持输入 / 插入技能。',
      kickoffTplConfigBtn: '配置模板',
      kickoffTplCloseBtn: '收起模板',
      kickoffTplCustomBadge: '已自定义',
      kickoffTplDefaultBadge: '内置默认',
      kickoffTplVarsLabel: '插入变量',
      kickoffTplMoreVars: '更多',
      kickoffTplLessVars: '收起',
      kickoffTplCondHint: '用 {{#字段}}…{{/字段}} 包裹可选区块，字段为空时自动省略。',
      kickoffTplPlaceholder: '编写发起任务内容模板，点击上方变量插入占位符，或输入 / 调用技能…',
      kickoffTplPreviewShow: '预览效果',
      kickoffTplPreviewHide: '收起预览',
      kickoffTplSave: '保存模板',
      kickoffTplSaveApply: '保存并应用',
      kickoffTplReset: '恢复默认',
      kickoffTplSaved: '发起任务模板已保存',
      kickoffTplResetDone: '已恢复内置默认模板',
      tplVar_id: '编号',
      tplVar_title: '标题',
      tplVar_description: '任务详情',
      tplVar_subtasks: '子任务',
      tplVar_links: '关联资源',
      tplVar_path: '任务文件路径',
      tplVar_project: '项目',
      tplVar_stage: '阶段',
      tplVar_priority: '优先级',
      tplVar_labels: '标签',
      tplVar_due: '截止日期',
      tplVar_notes: '备注',
      specBoardShort: '看板',
      specTabSplit: '分屏联调',
      specCopyMdFull: '复制 Spec Markdown',
      specCopyBrief: '复制任务上下文简报',
      specCopiedBrief: '已复制任务上下文简报',
      specCopyDraft: '复制草稿',
      specCopiedDraft: '已复制 Spec 草稿',
      specUpdatedElsewhere: 'Spec 已在别处更新，可复制草稿或重新加载最新版本。',
      specSaveError: 'Spec 保存失败',
      specSaveConflict: 'Spec 存在版本冲突，请复制草稿或重新加载最新版本。',
      specQuickAdvance: '推进至 {stage}',
      specMovedStage: '已移入 {stage}',
      specPulseChecklist: '验收 {done}/{total}',
      specPulseSubtasks: '子任务 {done}/{total}',
      specPulseChats: '对话 {n}',
      specPulseChatsOne: '对话 1',
      specPulseDeliverables: '产物 {n}',
      specSetDue: '设置截止日期',
      specSetParent: '设置父任务',
      specAddLabel: '添加标签',
      specLabelFilterPh: '筛选或输入新标签…',
      specLabelCreateRow: '新建并添加「{name}」',
      specLabelEmpty: '暂无标签',
      specLabelRemove: '移除标签',
      specSubtasksFromSpec: '从 Spec 拆解 ({n})',
      specSubtasksSplitToast: '已拆解 {n} 个子任务',
      specAddSubtaskTrigger: '添加子任务',
      specStartSubtaskChat: '为子任务发起对话',
      specStartChatAction: '发起',
      specLinkChatAction: '关联',
      specEmptyChatRow: '携带 Spec 发起 Agent 对话',
      specEmptyLinksRow: '关联奏折、画布或代码文档',
      specLinkAction: '关联',
      sectionSpecImages: 'Spec 图片',
      sectionVisualAssets: '视觉成果',
      sectionTimeline: '交付动态与备注',
      specAddNoteTrigger: '记录交付进展或备注',
      specAddNoteBtn: '记录进展',
      specNoteShortcutHint: '⌘↵ 提交',
      noteAttachImage: '插入图片',
      noteAttachResource: '画布 / 文档',
      drawerFullViewBtn: '大屏',
      wsNavSpec: '需求说明',
      wsNavSubtasks: '子任务',
      wsNavAcceptance: '验收与成果',
      wsNavActivity: '动态与备注',
      specEditShortcut: '编辑 (E)',
      specFullscreenShortcut: '全屏 (F)',
      specDrawerEmptyPrompt: '撰写 Spec、验收清单或粘贴截图…',
      specMoreActions: '更多操作',
      specStagePipeline: '交付阶段',
      specRetrySave: '重试保存',
      staleGateLabel: 'Spec 变更阻断',
      staleGateHint: '控制发布 Spec 变更后，对已关联未同步会话的约束方式。',
      staleGate_off: '关闭',
      staleGate_warn: '仅提醒',
      staleGate_block: '阻断',
      requiredEvidencesLabel: '完工必填验证证据',
      requiredEvidencesHint: 'Agent 将任务移入完成阶段前须补齐这些验证证据（{n}/8）。',
      customEvidencePh: '自定义标识（如 e2e_pass）…',
      customEvidenceInvalid: '请使用小写字母、数字、下划线或短横线（最多 32 字符）。',
      syncSpecBtn: '同步变更给会话',
      syncSpecTip: '向已关联会话发布最新 Spec 版本',
      syncSpecDone: '已向关联会话发布 Spec v{rev}',
      specStaleBadge: '待同步',
      sectionEvidences: '验证证据',
      evidenceAddTrigger: '添加验证证据',
      evidenceAddBtn: '添加证据',
      evidenceKindLabel: '类型',
      evidenceKindCustom: '自定义类型…',
      evidenceRequiredTag: '必填',
      evidenceSummaryPh: '简明验证结论（命令、结果、范围）…',
      evidenceUriPh: '可选链接、日志路径或 URL…',
      evidenceAdded: '已添加验证证据',
      evidenceUpdated: '已更新验证证据',
      evidenceDeleted: '已移除验证证据',
      evidenceEdit: '编辑证据',
      evidenceSaveBtn: '保存证据',
      evidenceAttachImage: '图片',
      evidenceAttachResource: '画布 / 文档',
      evidenceToggleUri: '添加链接 / 路径',
      evidenceAttachmentsMax: '每条证据最多附加 6 项交付物。',
      evidenceRemoveAttachment: '移除附件',
      evidenceCopyUri: '复制链接 / 路径',
      evidenceOpenUri: '打开链接',
      evidenceRemove: '移除证据',
      evidenceMissingHint: '待补齐：{kinds}',
      evidencePulse: '证据 {done}/{total}',
      evidencePulseCount: '证据 {n}',
      forceCompleteTitle: '缺少必填验证证据',
      forceCompleteDesc: '{id} 移入「{stage}」前尚缺以下必填验证证据，仍要标记完成吗？',
      forceCompleteConfirm: '仍标记完成',
      asBuiltWriteBtn: '总结实际改动',
      asBuiltRefreshBtn: '更新改动总结',
      asBuiltRunning: '正在总结改动…',
      asBuiltSavedLlm: '已总结实际改动并写入详情末尾',
      asBuiltSavedFallback: '已汇总变更并写入详情末尾（结构化摘要）',
      asBuiltFailed: '生成改动总结失败',
      asBuiltTip: '汇总代码变更、验证证据与会话结论，写入任务详情末尾',
      projEvidencesBadge: '{n} 项证据',
      saving: '保存中…',
      modalTitle: '发送到任务看板',
      quickTitle: '新建任务',
      loadingMsg: '正在读取消息正文…',
      mCreate: '创建任务',
      mNote: '存为笔记',
      fTitle: '标题',
      fDesc: '描述',
      fPrj: '项目',
      fPrjAuto: '当前工作区（自动）',
      fTask: '目标任务',
      fNote: '笔记',
      bindReplaceHint: '当前已绑定 {id}，勾选将替换为新任务。',
      noTasks: '暂无任务。',
      saveNote: '保存笔记',
      noteSaved: '已保存笔记',
      reqTitle: '请输入标题。',
      reqNote: '请输入笔记。',
      reqTask: '请选择任务。',
      err_duplicate_project_key: '项目代号已存在。',
      err_duplicate_project_cwd: '已有项目关联了该工作目录。',
      err_duplicate_stage: '同名阶段已存在。',
      err_duplicate_label: '同名标签已存在。',
      err_max_projects: '项目数量已达上限。',
      err_max_stages: '阶段数量已达上限。',
      err_max_labels: '标签数量已达上限。',
      err_invalid_due_date: '截止日期须使用 YYYY-MM-DD 格式。',
      err_invalid_project_key: '项目代号须为 2 到 12 位以字母开头的大写字母、数字或下划线。',
      err_stage_not_in_project: '所选阶段不属于该项目。',
      err_cross_project_parent: '父任务须属于同一项目。',
      err_invalid_parent: '不能将任务设为自身或其子任务的父级。',
      err_last_stage: '无法删除最后一个阶段。',
      err_last_project: '无法删除最后一个项目。',
      err_stage_has_tasks: '请先选择迁移目标阶段再删除。',
      err_project_has_tasks: '请先选择迁移目标项目再删除。',
      err_worktree_error: '创建 Git Worktree 失败。',
      err_max_links: '关联文档/画布数量已达上限。',
      err_max_evidence_attachments: '每条验证证据最多附加 6 项交付物。',
      err_invalid_link_kind: '不支持的资源类型。',
      err_invalid_link_ref: '请输入有效的资源路径或 ID。',
      err_forbidden_path: '文件路径超出工作区允许范围。',
      err_missing_description: '请先填写任务描述。',
      err_no_model_available: '暂无可用的后台生成模型，请在任务看板设置中选择模型。',
      err_llm_unavailable: '当前配置未启用后台模型服务。',
      err_generate_timeout: '生成超时，请重试。',
      setTitle: '任务看板',
      setDesc: '配置任务看板与对话的联动行为。',
      setTurnEndMove: 'Agent 回合结束时自动流转',
      setTurnEndMoveHint: '关联对话正常结束且任务处于首个进行中阶段时自动移出；异常中断始终会移入待我处理；回复继续对话时会将待办或待我处理拉回进行中。',
      setOpenBoard: '打开任务看板',
      setSaved: '已保存',
      genTitle: '从对话生成任务',
      genUpdateTitle: '从对话更新任务',
      genUpdateTitleId: '从对话更新 {id}',
      genPreflightHint: '可选补充说明，用于引导从当前对话提取或更新任务的方式。',
      genModeLabel: '生成模式',
      genModeCreate: '新建任务',
      genModeUpdate: '更新 {id}',
      genFocusLabel: '生成说明（可选）',
      genFocusPh: '例如：拆分为前后端任务、聚焦某项需求或指定目标项目（可选）…',
      genStartBtn: '开始生成',
      genRunningTitle: '正在分析对话并生成任务草稿…',
      genRunningHint: '可先关闭弹窗继续工作，生成完成后右侧任务栏会出现就绪提示。',
      genKeepBg: '后台继续',
      genCancelBtn: '取消生成',
      genRefinePh: '补充或调整说明，回车重新生成…',
      genRegenerate: '重新生成',
      genEmptyDraft: '未能从当前对话提取出任务，可在上方补充说明后重新生成。',
      genSelectedCount: '已选 {m} / {n} 项',
      genTaskNum: '任务 {n}',
      genNoParent: '无（顶级任务）',
      genBoundTag: '当前对话',
      genNewLabelPrefix: '新建：',
      genSpecLabel: '任务描述（Markdown）',
      genSpecPh: '任务背景、具体要求与验收标准…',
      genAddSubtask: '添加子任务',
      genSubtaskPh: '输入子任务标题…',
      genRemoveSubtask: '移除子任务',
      genBindSession: '创建并绑定当前对话',
      genDiscard: '丢弃草稿',
      genLater: '稍后处理',
      genCreateOne: '创建任务',
      genCreateMany: '创建 {n} 个任务',
      genApplyUpdate: '应用更新',
      genSubmitting: '正在提交…',
      genNeedTitle: '所有已勾选的任务均须填写标题。',
      genNeedSelection: '请至少勾选一个要创建的任务。',
      genRevert: '还原',
      genChangedPrefix: '变更',
      genNewSubtasks: '新增子任务',
      genNewLinks: '新增关联资源',
      genAppendNote: '追加任务笔记',
      genNotePh: '要记录为任务笔记的进展或决策摘要…',
      genNoChanges: '当前没有需要应用的变更。',
      genConflictRegen: '刷新并重新生成',
      genField_title: '标题',
      genField_description: '描述',
      genField_projectId: '项目',
      genField_statusId: '阶段',
      genField_priority: '优先级',
      genField_dueAt: '截止日期',
      genField_labels: '标签',
      genField_subtasks: '子任务',
      genField_links: '关联',
      genField_note: '笔记',
      genSettingsTitle: '从对话生成任务',
      genSettingsHint: '配置从对话自动生成或更新任务草稿的默认行为。',
      genModelLabel: '生成模型',
      genModelAuto: '自动跟随当前会话（默认）',
      genModelLoading: '自动跟随当前会话（正在加载模型…）',
      genModelUnavailable: '自动跟随当前会话（可选模型暂不可用）',
      genSubtasksLabel: '同时生成子任务',
      genSubtasksHint: '默认关闭，仅生成主任务；开启后 AI 会自动拆分并建议子任务。',
      genRetry: '重试',
      genDismiss: '关闭',
      genBindThis: '绑定当前对话',
      layoutRoutines: '常用',
      newRoutine: '新建常用任务',
      routineSearchPlaceholder: '搜索常用任务…',
      routineSearchLabel: '搜索常用任务',
      routinesCount: '{n} 个常用任务',
      routineCountOne: '1 个常用任务',
      routineSort_smart: '默认 · 置顶与待运行优先',
      routineSort_smart_short: '智能',
      routineSort_overdue: '最久未运行',
      routineSort_overdue_short: '最久未运行',
      routineSort_recent: '最近运行',
      routineSort_recent_short: '最近运行',
      routineSort_title: '名称',
      routineSort_title_short: '名称',
      routineFilterAll: '全部',
      routineFilterDue: '建议运行',
      routineFilterActive: '进行中',
      routineFilterPinned: '已置顶',
      routineProjectOnly: '仅当前项目',
      routineScopeGlobal: '所有项目（通用）',
      routineScopeGlobalShort: '通用',
      routineCadenceLabel: '建议频率',
      routineCadenceNone: '按需（不提醒）',
      routineCadence1: '每天',
      routineCadence3: '每 3 天',
      routineCadence7: '每周（7 天）',
      routineCadence14: '每两周（14 天）',
      routineCadence30: '每月（30 天）',
      routineCadenceCustom: '每 {n} 天',
      routineCadenceShort1: '每天',
      routineCadenceShort3: '每 3 天',
      routineCadenceShort7: '每周',
      routineCadenceShort14: '每两周',
      routineCadenceShort30: '每月',
      routineCadenceShortCustom: '每 {n} 天',
      routineDueNow: '建议运行',
      routineOverdueDays: '已过 {n} 天',
      routineDueSince: '建议运行 · {n} 天前',
      routineNextDueIn: '约 {n} 天后建议运行',
      routineDueBannerNever: '按「{cadence}」节奏，该常用任务尚未运行过。',
      routineDueBannerOverdue: '按「{cadence}」节奏，上次运行于 {ago}，建议现在运行一次。',
      routineNeverRun: '从未运行',
      routineRunsOne: '1 次运行',
      routineRunsMany: '{n} 次运行',
      routineLastRunSummaryOne: '上次：{ago} · 1 次',
      routineLastRunSummaryMany: '上次：{ago} · {n} 次',
      rtJustNow: '刚刚',
      rtHoursAgo: '{n} 小时前',
      rtYesterday: '昨天',
      rtDaysAgo: '{n} 天前',
      routineRunBtn: '运行',
      routineRunAction: '运行…',
      routineAddBoardAction: '直接加入看板',
      routinePinAction: '置顶',
      routineUnpinAction: '取消置顶',
      routineDuplicateAction: '复制',
      routineDeleteAction: '删除常用任务',
      routineCopySuffix: '（副本）',
      routineEmptyTitle: '建立你的常用任务库',
      routineEmptyHint: '保存值得周期性执行的工作项，直观掌握运行节奏，一键创建任务或直接发起 Agent 对话。',
      routineStarterHeading: '快速开始（点击自定义，或一键添加）',
      routineStarterCustomize: '修改后创建',
      routineStarterAdd: '添加',
      routineNoMatches: '当前筛选条件下没有匹配的常用任务。',
      routineDrawerTitle: '常用任务',
      routineFieldScope: '适用范围',
      routineFieldCadence: '建议频率',
      routineFieldPriority: '优先级',
      routineFieldRuns: '运行统计',
      routineFieldModel: '默认模型',
      routineFieldWorktree: '工作树',
      routineWorktreeEnabled: '默认新建独立 Git Worktree',
      routinePromptSection: '任务说明 / 提示词',
      routinePromptEmpty: '点击添加任务说明或 /Skill 提示词…',
      routineHistorySection: '运行记录',
      routineHistoryEmpty: '还没有由此常用任务创建的看板任务。',
      routineCreateTitle: '新建常用任务',
      routineEditTitle: '编辑常用任务',
      routineDuplicateTitle: '复制常用任务',
      saveAsRoutine: '存为常用任务',
      saveAsRoutineTitle: '存为常用任务',
      routineTitleLabel: '常用任务名称',
      routineTitlePlaceholder: '例如：优化最近新增的代码性能',
      routinePromptLabel: '任务说明 / 提示词',
      routinePromptPlaceholder: '描述每次运行需要检查或执行的事项，输入 / 调用 Skills…',
      routinePinnedLabel: '置顶显示',
      routinePinnedHint: '在智能排序中优先排在最前面。',
      routineWorktreeLabel: '默认新建独立 Git Worktree',
      routineModelHint: '从此常用任务发起对话时的默认模型，每次运行时仍可临时调整。',
      routineCreated: '已创建常用任务',
      routineUpdated: '已更新常用任务',
      routineDeleted: '已删除常用任务',
      routinePinnedToast: '已置顶',
      routineUnpinnedToast: '已取消置顶',
      routineConflictBanner: '该常用任务已在别处修改（版本冲突），已重新加载最新数据。',
      deleteRoutineTitle: '确认删除常用任务？',
      deleteRoutineHint: '此前由此常用任务创建的看板任务与关联对话都会保留，不受影响。',
      runRoutineTitle: '运行「{title}」',
      runModeChat: '创建任务并开对话',
      runModeBoard: '仅加入看板',
      runTargetProject: '目标项目',
      runTaskTitle: '任务标题',
      runInstructionsLabel: '本次运行说明（可临时调整）',
      runLaunchChat: '创建并开对话',
      runLaunchBoard: '加入看板',
      runLaunching: '正在创建…',
      runRetryChat: '重试发起对话',
      routineActiveBannerOne: '看板上已有进行中的任务 {id}（「{title}」）。',
      routineActiveBannerMany: '看板上已有 {n} 个由此常用任务创建的进行中任务（最新：{id}）。',
      routineOpenActive: '查看 {id}',
      routineRetryHint: '任务 {id} 已创建。点击重试将直接为其发起对话，不会重复创建任务。',
      routineChatStarted: '已创建 {id} 并发起对话',
      routineReqProject: '请选择目标项目。',
      err_max_routines: '常用任务数量已达上限。',
      err_invalid_cadence_days: '建议频率须为 1–365 之间的正整数天数。',
      err_routine_not_found: '该常用任务不存在或已被删除。',
      err_invalid_routine: '常用任务参数无效。',
      previewJsonTree: '树形',
      previewCode: '源码',
      previewOpenNative: '在 DSH 侧栏预览',
      previewNativeOpened: '已在 DSH 原生文档预览中打开',
      previewNativeUnavailable: '当前无可用会话，无法打开 DSH 侧栏预览。',
      jsonCopyValue: '复制值',
      jsonCopyJson: '复制 JSON',
      jsonCopyPath: '复制路径',
      jsonCopyPretty: '复制格式化 JSON',
      jsonCopyCompact: '复制紧凑 JSON',
      jsonCopied: '已复制',
      jsonCopyFailed: '复制失败',
      jsonCollapse: '折叠节点',
      jsonExpand: '展开节点',
      ackForceComplete: '我确认跳过缺失的验证证据并强制完成此任务。',
      ackDeleteTask: '我了解此操作会永久删除该任务。',
      ackDeleteStage: '我了解此操作会从工作流移除该阶段。',
      ackDeleteRoutine: '我了解此操作会永久删除该常用任务。',
      ackConfirmDrop: '我已确认并执行此变更。',
      paletteHintNav: '切换',
      paletteHintSelect: '确认',
      paletteHintClose: '关闭',
      dockEmptyPane: '空窗格',
      dockSplitPane: '分屏',
      dockSplitLimit: '已达分屏上限',
      dockSplitNarrow: '窗口过窄，无法分屏',
      dockCloseTab: '关闭标签',
      dockAddTab: '新增标签',
      dockFloat: '停靠回窗格',
      dockCloseFloat: '关闭浮动窗格',
      dockDropCenter: '移至此处',
      dockDropLeft: '向左分屏',
      dockDropRight: '向右分屏',
      dockDropTop: '向上分屏',
      dockDropBottom: '向下分屏',
      dockTabSpec: '方案',
      dockTabDetails: '详情',
      dockTabChat: '对话',
      backToChat: '返回对话',
      backToChatNamed: '返回对话 · {title}',
      peekOpenBoard: '去看板查看',
      peekBindChat: '绑定当前对话',
      peekBoundChat: '已绑定当前对话',
      peekBackPrev: '返回 {id}',
      peekNotFound: '任务不存在或已被删除。',
      peekBoundToast: '已绑定到当前对话',
      diffCodeLabel: '差异',
      diffWrapLabel: '自动换行',
      diffUnwrapLabel: '取消换行',
      diffCopy: '复制差异',
      diffCopied: '已复制',
      diffCollapseAria: '收起差异',
      diffExpandAria: '展开其余 {n} 行',
      diffCollapse: '收起',
      diffExpand: '展开其余 {n} 行',
      genViewEdit: '编辑',
      genViewDiff: '差异对比',
      genConflictDiffTitle: '看板最新版本 vs 当前草稿',
      genWasPrefix: '原值：',
      diffCompareBtn: '对比差异',
      diffEmptyValue: '（空）',
      syncSpecModalTitle: '向关联会话发布 Spec v{rev}？',
      syncSpecModalDesc: '请先确认自上次发布以来的 Spec 改动，再同步通知已关联会话。',
      syncSpecModalConfirm: '发布 Spec v{rev}',
      asBuiltModalTitle: '预览收尾摘要变更',
      asBuiltModalDesc: '确认下方 Spec 变更差异后再写入任务说明。',
      asBuiltApplyBtn: '应用摘要',
      asBuiltSourceLlm: 'AI 总结',
      asBuiltSourceFallback: '结构化摘要',
      kickoffResetModalTitle: '恢复为内置默认模板？',
      kickoffResetModalDesc: '将用内置默认模板覆盖你当前的自定义启动提示词模板。',
      kickoffResetConfirm: '恢复默认',
      routineConflictDiffLabel: '最新保存版本 vs 当前编辑',
      routineUseLatestBtn: '加载最新',
    }


    const isClosedCategory = cat => cat === 'completed' || cat === 'cancelled'
    const isComposingEvent = e => Boolean(e?.isComposing || e?.nativeEvent?.isComposing || e?.keyCode === 229)
    const asciiLower = v => String(v ?? '').trim().toLowerCase()
    const stageKeyOf = s => `${s.category}:${asciiLower(s.name)}`
    const WAITING_STAGE_NAME_RE = /needs?\s*me|needs?\s*input|waiting|blocked|需要我|等待|阻塞|待回复|待确认/i
    const REVIEW_STAGE_NAME_RE = /review|验收|审查/i
    const isWaitingStage = s => Boolean(s && s.category === 'started' && (s.id === 'stg_waiting' || WAITING_STAGE_NAME_RE.test(s.name)))
    const isReviewStage = s => Boolean(s && s.category === 'started' && (s.id === 'stg_review' || REVIEW_STAGE_NAME_RE.test(s.name)))
    const resolveTurnEndMove = settings => (
      ['off', 'waiting', 'review'].includes(settings?.turnEndMove)
        ? settings.turnEndMove
        : (settings?.autoMoveToReviewOnTurnEnd === true ? 'review' : 'off')
    )

    function sortStages(stages) {
      return stages.toSorted((a, b) => {
        const diff = STAGE_CATEGORIES.indexOf(a.category) - STAGE_CATEGORIES.indexOf(b.category)
        if (diff !== 0) return diff
        return (a.position - b.position) || String(a.id).localeCompare(String(b.id))
      })
    }

    function stagesForProject(state, projectId) {
      if (!state) return []
      if (projectId) {
        const own = state.stages.filter(s => s.projectId === projectId)
        if (own.length > 0) return sortStages(own)
      }
      return sortStages(state.stages.filter(s => s.projectId === null))
    }

    function projectHasCustomStages(state, projectId) {
      return Boolean(state && projectId && state.stages.some(s => s.projectId === projectId))
    }

    function labelsForProject(state, projectId) {
      if (!state) return []
      if (!projectId || projectId === 'all') return state.labels
      return state.labels.filter(l => l.projectId === null || l.projectId === projectId)
    }

    function isDescendant(tasksById, candidateId, ancestorId) {
      let cur = candidateId
      let depth = 0
      while (cur && depth < 64) {
        if (cur === ancestorId) return true
        cur = tasksById.get(cur)?.parentTaskId ?? null
        depth += 1
      }
      return false
    }

    function pickTaskRuntime(task, runtime, rankOf = runtimeRankOf) {
      const ids = Array.isArray(task?.sessionIds) ? task.sessionIds : []
      const primaryId = typeof task?.primarySessionId === 'string' && task.primarySessionId && ids.includes(task.primarySessionId)
        ? task.primarySessionId
        : null
      let best = null
      const consider = sid => {
        const entry = runtime?.[sid]
        if (!entry) return
        if (!best || rankOf(entry) > rankOf(best)) {
          best = { ...entry, sessionId: sid }
        }
      }
      if (primaryId) {
        consider(primaryId)
        for (const sid of ids) {
          if (sid === primaryId) continue
          const entry = runtime?.[sid]
          if (isLiveAttentionRuntime(entry) || entry?.state === 'running') consider(sid)
        }
      } else {
        for (const sid of ids) consider(sid)
      }
      return best
    }

    function getTaskRuntime(task, runtime) {
      return pickTaskRuntime(task, runtime, runtimeRankOf) ?? { state: 'idle', sessionId: task.primarySessionId ?? null }
    }

    function resolveTaskSessionId(task, runtime, rememberedId = null) {
      const ids = Array.isArray(task?.sessionIds) ? task.sessionIds : []
      if (ids.length === 0) return null
      const rt = getTaskRuntime(task, runtime)
      if (rt && rt.state !== 'idle' && rt.sessionId && ids.includes(rt.sessionId)) return rt.sessionId
      if (rememberedId && ids.includes(rememberedId)) return rememberedId
      if (task.primarySessionId && ids.includes(task.primarySessionId)) return task.primarySessionId
      return ids[0]
    }

    function hasUnpublishedSpec(state, task) {
      if (!state || !task) return false
      const stage = state.stages?.find(s => s.id === task.statusId) ?? null
      if (stage && (stage.category === 'completed' || stage.category === 'cancelled')) return false
      const project = state.projects?.find(p => p.id === task.projectId) ?? null
      if (project?.staleGate === 'off') return false
      const specRev = Number.isInteger(task.specRev) && task.specRev >= 1 ? task.specRev : 1
      const published = Number.isInteger(task.publishedSpecRev) && task.publishedSpecRev >= 1 ? task.publishedSpecRev : 1
      if (specRev <= published) return false
      const links = state.sessionLinks
      if (!links || typeof links !== 'object') return false
      for (const link of Object.values(links)) {
        if (link?.activeTaskId !== task.id) continue
        const bound = Number.isInteger(link.boundSpecRev) && link.boundSpecRev >= 1 ? link.boundSpecRev : published
        if (bound < specRev) return true
      }
      return false
    }

    function isSessionStaleForTask(state, runtime, task, sid) {
      if (!task || !sid) return false
      const stage = state?.stages?.find(s => s.id === task.statusId) ?? null
      if (stage && (stage.category === 'completed' || stage.category === 'cancelled')) return false
      const project = state?.projects?.find(p => p.id === task.projectId) ?? null
      if (project?.staleGate === 'off') return false
      const binding = runtime?.[sid]?.binding
      if (binding && binding.taskId === task.id) return binding.stale === true && binding.staleGate !== 'off'
      const link = state?.sessionLinks?.[sid]
      if (!link || link.activeTaskId !== task.id) return false
      const published = Number.isInteger(task.publishedSpecRev) && task.publishedSpecRev >= 1 ? task.publishedSpecRev : 1
      const bound = Number.isInteger(link.boundSpecRev) && link.boundSpecRev >= 1 ? link.boundSpecRev : published
      return bound < published
    }

    function getMissingRequiredEvidences(state, task, targetProjectId = null) {
      if (!state || !task) return []
      const pid = targetProjectId ?? task.projectId
      const project = state.projects.find(p => p.id === pid)
      const required = Array.isArray(project?.requiredEvidences) ? project.requiredEvidences : []
      if (required.length === 0) return []
      const present = new Set(
        (Array.isArray(task.evidences) ? task.evidences : [])
          .map(item => String(item?.kind ?? '').trim().toLowerCase())
          .filter(Boolean),
      )
      return required.filter(kind => !present.has(kind))
    }

    function hasAsBuiltSection(md) {
      return /^##\s+As-built\s*·\s*Deviations from Plan[ \t]*$/im.test(String(md ?? ''))
    }

    function isReviewOrDoneStage(stage) {
      if (!stage) return false
      if (stage.category === 'completed') return true
      return stage.category === 'started' && /review|验收|审查/i.test(stage.name ?? '')
    }

    function isHttpUrl(raw) {
      return /^https?:\/\/\S+$/i.test(String(raw ?? '').trim())
    }

    function todayIso() {
      const d = new Date()
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    }

    function dueTone(dueAt, closed) {
      if (!dueAt || closed) return null
      const today = todayIso()
      if (dueAt < today) return 'danger'
      if (dueAt === today) return 'warn'
      return null
    }

    function getRoutineFreshness(routine, now = Date.now()) {
      const cadence = Number.isInteger(routine?.cadenceDays) && routine.cadenceDays > 0 ? routine.cadenceDays : null
      if (!cadence) return { state: 'on_demand', daysSince: null, overdueDays: 0, nextInDays: 0 }
      const last = Number.isFinite(routine?.lastRunAt) && routine.lastRunAt > 0 ? routine.lastRunAt : null
      if (!last) return { state: 'due', daysSince: null, overdueDays: 0, nextInDays: 0 }
      const elapsedMs = Math.max(0, now - last)
      const cadenceMs = cadence * DAY_MS
      const daysSince = Math.floor(elapsedMs / DAY_MS)
      if (elapsedMs >= cadenceMs) {
        const overdueDays = Math.floor((elapsedMs - cadenceMs) / DAY_MS)
        return { state: 'due', daysSince, overdueDays, nextInDays: 0 }
      }
      const nextInDays = Math.max(1, Math.ceil((cadenceMs - elapsedMs) / DAY_MS))
      return { state: 'fresh', daysSince, overdueDays: 0, nextInDays }
    }

    function formatRelativeDays(ts, t, tf, now = Date.now()) {
      if (!Number.isFinite(ts) || ts <= 0) return ''
      const diffMs = Math.max(0, now - ts)
      const hours = Math.floor(diffMs / 3_600_000)
      if (hours < 1) return t('rtJustNow')
      if (hours < 24) return tf('rtHoursAgo', { n: hours })
      const days = Math.floor(diffMs / DAY_MS)
      if (days === 1) return t('rtYesterday')
      return tf('rtDaysAgo', { n: days })
    }

    function formatCadenceLabel(days, t, tf) {
      if (!Number.isInteger(days) || days <= 0) return t('routineCadenceNone')
      if (days === 1) return t('routineCadence1')
      if (days === 3) return t('routineCadence3')
      if (days === 7) return t('routineCadence7')
      if (days === 14) return t('routineCadence14')
      if (days === 30) return t('routineCadence30')
      return tf('routineCadenceCustom', { n: days })
    }

    function formatCadenceShort(days, t, tf) {
      if (!Number.isInteger(days) || days <= 0) return ''
      if (days === 1) return t('routineCadenceShort1')
      if (days === 3) return t('routineCadenceShort3')
      if (days === 7) return t('routineCadenceShort7')
      if (days === 14) return t('routineCadenceShort14')
      if (days === 30) return t('routineCadenceShort30')
      return tf('routineCadenceShortCustom', { n: days })
    }

    function extractRoutineSnippet(description) {
      if (typeof description !== 'string' || !description.trim()) return ''
      return description
        .replace(/```[^\n]*\n?/g, ' ')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/(?:^|\n)\s{0,3}(?:#{1,6}\s+|>\s*|[-*+]\s+(?:\[[ xX]\]\s+)?|\d+\.\s+)/g, ' ')
        .replace(/[*_~]+/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, 220)
    }

    function readPrefs() {
      try {
        const rawText = localStorage.getItem(PREFS_KEY)
        if (rawText) {
          const raw = JSON.parse(rawText)
          if (raw && typeof raw === 'object' && Object.keys(raw).length > 0) return raw
        }
        const prevText = localStorage.getItem(PREV_PREFS_KEY)
        if (prevText) {
          const prev = JSON.parse(prevText)
          if (prev && typeof prev === 'object') {
            const carried = {}
            for (const key of MIGRATED_PREF_KEYS) {
              if (key in prev) carried[key] = prev[key]
            }
            return carried
          }
        }
        return {}
      } catch {
        return {}
      }
    }

    function writePrefs(patch) {
      try {
        const cur = readPrefs()
        localStorage.setItem(PREFS_KEY, JSON.stringify({ ...cur, ...patch }))
      } catch {}
    }

    const IconColumns = ({ size = 14 }) => h('svg', {
      width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.15, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
    },
    h('rect', { x: 2, y: 2.5, width: 3.3, height: 11, rx: 0.8 }),
    h('rect', { x: 6.35, y: 2.5, width: 3.3, height: 8, rx: 0.8 }),
    h('rect', { x: 10.7, y: 2.5, width: 3.3, height: 9.5, rx: 0.8 }))

    const IconSplit = ({ size = 14 }) => (IconCompareSplitOutlineRegular
      ? h(IconCompareSplitOutlineRegular, { size, 'aria-hidden': true })
      : h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('rect', { x: 2, y: 2.5, width: 12, height: 11, rx: 1.6 }),
      h('line', { x1: 7, y1: 2.5, x2: 7, y2: 13.5 })))

    const IconCompact = ({ size = 14 }) => h('svg', {
      width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
    },
    h('path', { d: 'M2.5 3.5h11M2.5 6.5h11M2.5 9.5h11M2.5 12.5h11' }))

    const IconCheck = ({ size = 13 }) => (IconCheckOutlineRegular
      ? h(IconCheckOutlineRegular, { size, 'aria-hidden': true })
      : h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('path', { d: 'M3.5 8.5 6.5 11.5 12.5 5' })))

    const IconExpand = ({ size = 14 }) => (IconFullscreenOutlineRegular
      ? h(IconFullscreenOutlineRegular, { size, 'aria-hidden': true })
      : h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      }, h('path', { d: 'M9.5 2.5h4v4M13.5 2.5L8.8 7.2M6.5 13.5h-4v-4M2.5 13.5l4.7-4.7' })))

    const IconCollapse = ({ size = 14 }) => (IconCompactOutlineRegular
      ? h(IconCompactOutlineRegular, { size, 'aria-hidden': true })
      : h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      }, h('path', { d: 'M13.5 6.5h-4v-4M9.5 6.5l4-4M2.5 9.5h4v4M6.5 9.5l-4 4' })))

    const IconPanelRight = ({ size = 14 }) => (IconPanelLeftOutlineRegular
      ? h(IconPanelLeftOutlineRegular, { size, 'aria-hidden': true })
      : h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      }, h('rect', { x: 2, y: 2.5, width: 12, height: 11, rx: 1.8 }), h('line', { x1: 10.2, y1: 2.5, x2: 10.2, y2: 13.5 })))

    const IconImageGlyph = ({ size = 14 }) => h('svg', {
      width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
    }, h('rect', { x: 2, y: 2.8, width: 12, height: 10.4, rx: 1.8 }), h('circle', { cx: 5.6, cy: 6.2, r: 1.1 }), h('path', { d: 'M2.5 11.4l3.1-3 2.4 2.2 2.2-2.2 3.3 3' }))

    const MAX_ATTACHMENTS_PER_EVIDENCE = 6
    const IMAGE_EXT_RE = /\.(?:png|jpe?g|webp|gif|svg)$/i
    const CANVAS_REF_RE = /\.canvas\.(?:tsx|html|svg)$/i
    const TASK_ASSET_URL_RE = /\/task-board\/asset\?id=([A-Za-z0-9%._:-]+)/g
    const TASK_RAW_IMAGE_URL_RE = /\/task-board\/file-raw\?[^\s)"'<>]+/g

    function resolveResourceAbsPath(ref, cwd) {
      if (!ref) return ''
      if (ref.startsWith('/') || ref.startsWith('~') || /^[A-Za-z]:[\\/]/.test(ref)) return ref
      const base = typeof cwd === 'string' ? cwd.trim().replace(/\/+$/, '') : ''
      if (!base) return ref
      return `${base}/${ref.replace(/^\.?\//, '')}`
    }

    function encodeResourceUri({ kind, ref, title, subtype, cwd }) {
      const k = String(kind || 'file').trim().toLowerCase()
      const p = new URLSearchParams()
      if (ref) p.set('ref', String(ref))
      if (title) p.set('title', String(title))
      if (k === 'memorial' && subtype) p.set('subtype', String(subtype))
      if (cwd) p.set('cwd', String(cwd))
      const qs = p.toString().replace(/\(/g, '%28').replace(/\)/g, '%29')
      return `dsh-resource://${encodeURIComponent(k)}?${qs}`
    }

    function parseResourceUri(href) {
      const raw = String(href ?? '').trim()
      if (!raw.startsWith('dsh-resource://')) return null
      const rest = raw.slice('dsh-resource://'.length)
      const qIdx = rest.indexOf('?')
      const kindRaw = (qIdx >= 0 ? rest.slice(0, qIdx) : rest).replace(/\/+$/, '')
      let kind = kindRaw
      try { kind = decodeURIComponent(kindRaw) } catch {}
      kind = kind.trim().toLowerCase()
      if (!['canvas', 'memorial', 'file', 'image', 'url'].includes(kind)) return null
      const params = new URLSearchParams(qIdx >= 0 ? rest.slice(qIdx + 1) : '')
      const ref = (params.get('ref') || '').trim()
      if (!ref) return null
      const title = (params.get('title') || '').trim()
      const subtype = (params.get('subtype') || '').trim()
      const cwd = (params.get('cwd') || '').trim()
      return {
        kind,
        ref,
        ...(title ? { title } : {}),
        ...(kind === 'memorial' && subtype ? { subtype } : {}),
        ...(cwd ? { cwd } : {}),
      }
    }

    function resolveImageSrc(ref, cwd) {
      const raw = String(ref ?? '').trim()
      if (!raw) return ''
      if (raw.startsWith('/task-board/asset?id=') || raw.startsWith('/task-board/file-raw?') || /^https?:\/\//i.test(raw)) {
        return raw
      }
      const abs = resolveResourceAbsPath(raw, cwd)
      if (!abs) return ''
      const p = new URLSearchParams({ path: abs })
      if (cwd && !abs.startsWith('/') && !abs.startsWith('~')) p.set('cwd', cwd)
      return `/task-board/file-raw?${p.toString()}`
    }

    function extractTaskAssetUrls(text) {
      if (typeof text !== 'string' || !text.includes('/task-board/asset?id=')) return []
      const seen = new Set()
      const out = []
      TASK_ASSET_URL_RE.lastIndex = 0
      for (const m of text.matchAll(TASK_ASSET_URL_RE)) {
        const url = m[0]
        if (seen.has(url)) continue
        seen.add(url)
        out.push(url)
      }
      return out
    }

    function extractInlineImageUrls(text) {
      if (typeof text !== 'string' || !text) return []
      const seen = new Set()
      const out = []
      const push = url => {
        if (!url || seen.has(url)) return
        seen.add(url)
        out.push(url)
      }
      if (text.includes('/task-board/asset?id=')) {
        TASK_ASSET_URL_RE.lastIndex = 0
        for (const m of text.matchAll(TASK_ASSET_URL_RE)) push(m[0])
      }
      if (text.includes('/task-board/file-raw?')) {
        TASK_RAW_IMAGE_URL_RE.lastIndex = 0
        for (const m of text.matchAll(TASK_RAW_IMAGE_URL_RE)) push(m[0])
      }
      return out
    }

    function extractAllTaskImageUrls(task, activeSpecMd, projectCwd) {
      const seen = new Set()
      const out = []
      const push = (src, alt = '') => {
        if (!src || seen.has(src)) return
        seen.add(src)
        out.push({ src, alt })
      }
      for (const url of extractInlineImageUrls(activeSpecMd ?? task?.description ?? '')) {
        push(url, '')
      }
      for (const ev of Array.isArray(task?.evidences) ? task.evidences : []) {
        for (const att of Array.isArray(ev.attachments) ? ev.attachments : []) {
          if (att.kind === 'image' || (att.kind === 'file' && IMAGE_EXT_RE.test(att.ref || ''))) {
            push(resolveImageSrc(att.ref, att.cwd || projectCwd || ''), att.title || ev.kind || '')
          }
        }
        if (typeof ev.uri === 'string' && ev.uri) {
          if (ev.uri.startsWith('/task-board/asset?id=') || ev.uri.startsWith('/task-board/file-raw?') || IMAGE_EXT_RE.test(ev.uri)) {
            push(resolveImageSrc(ev.uri, projectCwd || ''), ev.kind || '')
          }
        }
      }
      for (const note of Array.isArray(task?.notes) ? task.notes : []) {
        for (const url of extractInlineImageUrls(note.body || '')) {
          push(url, '')
        }
      }
      return out
    }

    const normalizeChecklistKey = text => String(text ?? '').trim().replace(/\s+/g, ' ').toLowerCase()

    function extractSpecChecklist(md) {
      if (typeof md !== 'string' || !md) return []
      const lines = md.replace(/\r\n?/g, '\n').split('\n')
      const out = []
      let inFence = false
      let fenceChar = ''
      let fenceLen = 0
      for (const line of lines) {
        const trimmed = line.trimStart()
        const fenceMatch = /^(`{3,}|~{3,})/.exec(trimmed)
        if (fenceMatch) {
          const ch = fenceMatch[1][0]
          const len = fenceMatch[1].length
          if (!inFence) {
            inFence = true
            fenceChar = ch
            fenceLen = len
          } else if (ch === fenceChar && len >= fenceLen && trimmed.slice(len).trim() === '') {
            inFence = false
          }
          continue
        }
        if (inFence) continue
        const match = /^\s*[-*+]\s+\[([ xX])\]\s+(.+?)\s*$/.exec(line)
        if (!match) continue
        const text = match[2].replace(/\s+/g, ' ').trim()
        if (!text) continue
        out.push({ checked: match[1].toLowerCase() === 'x', text })
      }
      return out
    }

    function getNextLogicalStage(projectStages, currentStage) {
      if (!Array.isArray(projectStages) || projectStages.length === 0) return null
      if (currentStage && isClosedCategory(currentStage.category)) return null
      const pipeline = projectStages.filter(s => s.category !== 'cancelled')
      if (pipeline.length === 0) return null
      const idx = currentStage ? pipeline.findIndex(s => s.id === currentStage.id) : -1
      if (idx < 0) return pipeline[0]
      return idx + 1 < pipeline.length ? pipeline[idx + 1] : null
    }

    const specPathImages = {
      resolve(value) {
        const raw = String(value ?? '').trim()
        if (!raw) return undefined
        if (raw.startsWith('/task-board/asset?id=') || raw.startsWith('/task-board/file-raw?')) {
          try {
            if (typeof window !== 'undefined' && window.location?.origin) {
              return new URL(raw, window.location.origin).href
            }
          } catch {}
        }
        return undefined
      },
    }

    function fileToDataBase64(file) {
      return new Promise((resolve, reject) => {
        if (typeof FileReader !== 'function') {
          reject(new Error('FileReader unavailable'))
          return
        }
        const reader = new FileReader()
        reader.addEventListener('load', () => {
          const res = typeof reader.result === 'string' ? reader.result : ''
          const comma = res.indexOf(',')
          resolve(comma >= 0 ? res.slice(comma + 1) : res)
        }, { once: true })
        reader.addEventListener('error', () => reject(reader.error || new Error('Failed to read image file')), { once: true })
        reader.readAsDataURL(file)
      })
    }

    function guessImageMediaType(file) {
      const t0 = String(file?.type || '').trim().toLowerCase()
      if (t0 === 'image/jpg') return 'image/jpeg'
      if (t0 === 'image/png' || t0 === 'image/jpeg' || t0 === 'image/webp' || t0 === 'image/gif') return t0
      const name = String(file?.name || '').toLowerCase()
      if (name.endsWith('.jpg') || name.endsWith('.jpeg')) return 'image/jpeg'
      if (name.endsWith('.webp')) return 'image/webp'
      if (name.endsWith('.gif')) return 'image/gif'
      return 'image/png'
    }

    function extractClipboardImageFiles(dataTransfer) {
      if (!dataTransfer) return []
      const out = []
      if (dataTransfer.items && dataTransfer.items.length > 0) {
        for (const item of dataTransfer.items) {
          if (item.kind === 'file' && /^image\/(?:png|jpeg|jpg|webp|gif)$/i.test(item.type || '')) {
            const f = item.getAsFile?.()
            if (f) out.push(f)
          }
        }
      }
      if (out.length === 0 && dataTransfer.files && dataTransfer.files.length > 0) {
        for (const f of dataTransfer.files) {
          if (/^image\/(?:png|jpeg|jpg|webp|gif)$/i.test(f.type || '') || /\.(?:png|jpe?g|webp|gif)$/i.test(f.name || '')) {
            out.push(f)
          }
        }
      }
      return out
    }

    function useMediaQuery(query, fallback = false) {
      const [matches, setMatches] = React.useState(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return fallback
        try { return Boolean(window.matchMedia(query).matches) } catch { return fallback }
      })
      React.useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
        const mq = window.matchMedia(query)
        const onChange = e => setMatches(Boolean(e.matches))
        setMatches(Boolean(mq.matches))
        mq.addEventListener?.('change', onChange)
        return () => mq.removeEventListener?.('change', onChange)
      }, [query])
      return matches
    }

    function StageIcon({ category, color, size = 14 }) {
      const c = color || 'var(--dsw-alias-label-tertiary)'
      if (category === 'completed') {
        return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none' } },
          h('circle', { cx: 8, cy: 8, r: 6.2, fill: c }),
          h('path', { d: 'M5.2 8.2 7.1 10.1 11 6', stroke: '#fff', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }))
      }
      if (category === 'cancelled') {
        return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none' } },
          h('circle', { cx: 8, cy: 8, r: 5.8, stroke: c, strokeWidth: 1.3 }),
          h('path', { d: 'M4.5 11.5 11.5 4.5', stroke: c, strokeWidth: 1.3, strokeLinecap: 'round' }))
      }
      if (category === 'started') {
        return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none' } },
          h('circle', { cx: 8, cy: 8, r: 5.8, stroke: c, strokeWidth: 1.3 }),
          h('path', { d: 'M8 4a4 4 0 0 1 0 8V4z', fill: c }))
      }
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none' } },
        h('circle', { cx: 8, cy: 8, r: 5.8, stroke: c, strokeWidth: 1.3, strokeDasharray: '2.4 1.8' }))
    }

    function PriorityIcon({ priority, size = 13 }) {
      if (priority === 'urgent') {
        return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none', color: 'var(--dsw-alias-state-error-primary)' } },
          h('rect', { x: 2, y: 2, width: 12, height: 12, rx: 3, fill: 'currentColor' }),
          h('path', { d: 'M8 4.8v4', stroke: '#fff', strokeWidth: 1.7, strokeLinecap: 'round' }),
          h('circle', { cx: 8, cy: 11.2, r: 0.9, fill: '#fff' }))
      }
      if (priority === 'none') {
        return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none', color: 'var(--dsw-alias-label-tertiary)' } },
          h('path', { d: 'M3 8h2M7 8h2M11 8h2', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }))
      }
      const bars = priority === 'high' ? 3 : priority === 'medium' ? 2 : 1
      const color = priority === 'high'
        ? 'var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))'
        : priority === 'medium'
          ? 'var(--dsw-alias-state-business-primary)'
          : 'var(--dsw-alias-label-secondary)'
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none', color } },
        h('rect', { x: 2.5, y: 9.5, width: 2.6, height: 4, rx: 0.8, fill: 'currentColor', opacity: bars >= 1 ? 1 : 0.22 }),
        h('rect', { x: 6.7, y: 6.5, width: 2.6, height: 7, rx: 0.8, fill: 'currentColor', opacity: bars >= 2 ? 1 : 0.22 }),
        h('rect', { x: 10.9, y: 3.5, width: 2.6, height: 10, rx: 0.8, fill: 'currentColor', opacity: bars >= 3 ? 1 : 0.22 }))
    }

    function ResourceIcon({ kind, subtype, path, size = 14 }) {
      if (kind === 'file' && path && FileTypeIcon) {
        return h(FileTypeIcon, { path, size })
      }
      if (kind === 'canvas' && IconLayersOutlineRegular) {
        return h(IconLayersOutlineRegular, { size, 'aria-hidden': true })
      }
      if (kind === 'memorial' && subtype === 'board') {
        return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { flex: 'none' } },
          h('rect', { x: 2, y: 2.5, width: 12, height: 11, rx: 1.8 }),
          h('rect', { x: 4, y: 4.5, width: 3.5, height: 3, rx: 0.5 }),
          h('rect', { x: 8.8, y: 4.5, width: 3.2, height: 4.5, rx: 0.5 }),
          h('path', { d: 'M4 10h3.5' }))
      }
      if (kind === 'memorial') {
        return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { flex: 'none' } },
          h('rect', { x: 2.5, y: 2, width: 11, height: 12, rx: 1.5 }),
          h('path', { d: 'M5.5 2v12M7.8 5.8h3.4M7.8 8.4h3.4M7.8 11h2' }))
      }
      if (kind === 'canvas') {
        return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { flex: 'none' } },
          h('rect', { x: 2, y: 2.5, width: 12, height: 11, rx: 2 }),
          h('path', { d: 'M5 10.5 7.4 7.5 9.6 9.5 11.4 6.2' }),
          h('circle', { cx: 5.2, cy: 5.5, r: 0.9, fill: 'currentColor', stroke: 'none' }))
      }
      if (kind === 'image') {
        return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { flex: 'none' } },
          h('rect', { x: 2, y: 2.8, width: 12, height: 10.4, rx: 1.8 }),
          h('circle', { cx: 5.6, cy: 6.2, r: 1.1 }),
          h('path', { d: 'M2.5 11.4l3.1-3 2.4 2.2 2.2-2.2 3.3 3' }))
      }
      if (kind === 'github') {
        if (subtype === 'pr') {
          return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { flex: 'none' } },
            h('circle', { cx: 4.5, cy: 4, r: 1.5 }),
            h('circle', { cx: 4.5, cy: 12, r: 1.5 }),
            h('circle', { cx: 11.5, cy: 12, r: 1.5 }),
            h('path', { d: 'M4.5 5.5v5M11.5 10.5V6.5a2 2 0 0 0-2-2H8m1-1.5L7.5 4.5 9 6' }))
        }
        return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { flex: 'none' } },
          h('circle', { cx: 8, cy: 8, r: 5.5 }),
          h('circle', { cx: 8, cy: 8, r: 1.2, fill: 'currentColor', stroke: 'none' }))
      }
      if (kind === 'url') {
        return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { flex: 'none' } },
          h('path', { d: 'M6.8 9.2l2.4-2.4M5.3 7.3L3.9 8.7a2.4 2.4 0 1 0 3.4 3.4l1.4-1.4M10.7 8.7l1.4-1.4a2.4 2.4 0 1 0-3.4-3.4L7.3 5.3' }))
      }
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, style: { flex: 'none' } },
        h('path', { d: 'M4 2.2h5.2L12.5 5.5v8.3a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V3.2a1 1 0 0 1 1-1Z' }),
        h('path', { d: 'M9 2.3v3.4h3.4M5.4 8.2h5.2M5.4 10.8h3.6' }))
    }

    function formatBytes(n) {
      if (!Number.isFinite(n) || n < 0) return ''
      if (typeof fileSizeText === 'function') return fileSizeText(n)
      if (n < 1024) return `${n} B`
      if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`
      return `${(n / (1024 * 1024)).toFixed(1)} MiB`
    }

    function KeyHint({ keys, className }) {
      const list = Array.isArray(keys) ? keys : [keys]
      if (ShortcutKeys) return h(ShortcutKeys, { keys: list, className: className || 'tbp-sk' })
      return h('kbd', { className: ['tbp-kbd', className].filter(Boolean).join(' '), 'aria-hidden': true }, list.join(' '))
    }

    function FilterChip({ active, onClick, className, disabled, children }) {
      if (Pill) {
        return h(Pill, {
          active: Boolean(active),
          disabled,
          className: ['tbp-pill-chip', className].filter(Boolean).join(' '),
          'aria-pressed': Boolean(active),
          onClick,
        }, children)
      }
      return h('button', {
        type: 'button',
        disabled,
        className: ['tbp-chip', className].filter(Boolean).join(' '),
        'aria-pressed': Boolean(active),
        onClick,
      }, children)
    }

    function createBoardPage(api) {
      const {
        ctx, store, openSession, IconBoard, sessionEntryOf, formatOpError: hostFormatOpError,
        convSlot, navigatePanel,
      } = api
      const isFnLocal = v => typeof v === 'function'
      const hostSessionTitle = sid => {
        const entry = sessionEntryOf?.(sid)
        const title = entry?.displayTitle || entry?.title
        return typeof title === 'string' && title.trim() ? title.trim() : null
      }
      const listRecentSessions = () => {
        try {
          const snap = ctx.get('sessions')?.list?.getSnapshot?.()
          if (!snap?.byId) return []
          const ids = Array.isArray(snap.ids) ? snap.ids : Object.keys(snap.byId)
          return ids.map(id => {
            const item = snap.byId[id]
            if (!item) return null
            return { id, title: (item.displayTitle || item.title || '').trim(), cwd: item.cwd || '' }
          }).filter(Boolean).slice(0, 40)
        } catch { return [] }
      }
      const retainSession = (sessionId, signal) => {
        const sessions = ctx.get('sessions')
        return isFnLocal(sessions?.retain)
          ? sessions.retain(sessionId, { source: 'task-board', facets: { conversation: true }, signal })
          : null
      }
      const listConversationViews = () => {
        const out = []
        const devEnabled = ctx.get('configForms')?.developerTools?.enabled?.getSnapshot?.()
        for (const entry of ctx.slots.entries?.('conversation.view') ?? []) {
          const id = entry?.options?.id
          if (!id || (id === 'trajectory' && devEnabled === false)) continue
          const raw = isFnLocal(entry.options.label) ? entry.options.label() : entry.options.label
          out.push({ id, label: raw || id })
        }
        return out
      }
      const subscribeConversationViews = fn => {
        const offs = [
          ctx.slots.subscribe?.('conversation.view', fn),
          ctx.locale.subscribe(fn),
          ctx.get('configForms')?.developerTools?.enabled?.subscribe?.(fn),
        ].filter(isFnLocal)
        return () => { for (const off of offs) off() }
      }
      function EmbeddedConversation({ sessionId, view, useSession, useConversation, renderFactorySlot }) {
        const session = useSession(v => v)
        const conversation = useConversation(v => v)
        const active = (conversation?.activeTargets?.size ?? 0) > 0
          || (!session?.blank && !session?.awaitingFirstTurn)
          || Boolean(session?.running)
        const settling = !active && !session?.promptAttempted && session?.openState === 'loading'
        const hero = !active && !session?.promptAttempted && session?.openState === 'open'
        const phase = settling ? 'settling' : hero ? 'hero' : 'active'
        React.useEffect(() => {
          if (sessionId && view) ctx.get('uiConversation')?.binding?.(sessionId)?.activate?.(view)
        }, [sessionId, view])
        const views = React.useMemo(() => (p => p.renderSlot('conversation.session', view ? { view } : {})), [view])
        return renderFactorySlot('conversation.content', {
          variant: 'embedded',
          phase,
          hero,
          onWorkspaceSelected: () => Promise.resolve(),
        }, { slots: { views } })
      }
      const openNativeDocumentPreview = (absPath, opts = {}) => {
        const sr = ctx.get?.('sidebarRight')
        if (!sr || !absPath) return false
        const norm = String(absPath).replace(/\\/g, '/')
        const mountedSid = sr.mounted?.getSnapshot?.() || ''
        const sid = opts.sessionId || mountedSid || ctx.get?.('sessions')?.activeSessionId?.getSnapshot?.() || listRecentSessions()[0]?.id || ''
        if (!sid) return false
        const encSeg = seg => encodeURIComponent(seg).replace(/%3A/gi, ':')
        const addr = `dsh-resource://file/session/${encSeg(sid)}/${norm.split('/').map(encSeg).join('/')}`
        const openOpts = {}
        if (opts.destination === 'sidebar' || opts.destination === 'float') openOpts.destination = opts.destination
        if (Number.isInteger(opts.line)) {
          openOpts.params = { line: opts.line, ...(Number.isInteger(opts.column) ? { column: opts.column } : {}) }
        }
        const callOpts = Object.keys(openOpts).length ? openOpts : undefined
        if (mountedSid === sid && typeof sr.openResource === 'function') {
          openSession(sid)
          try { sr.openResource(addr, callOpts); return true } catch {}
        }
        openSession(sid)
        const tryOpen = () => {
          try {
            if (sr.mounted?.getSnapshot?.() === sid && typeof sr.openResource === 'function') { sr.openResource(addr, callOpts); return true }
            if (typeof sr.openResourceIn === 'function') { sr.openResourceIn(sid, addr, callOpts); return true }
          } catch {}
          return false
        }
        if (tryOpen()) return true
        if (typeof sr.mounted?.subscribe === 'function') {
          let done = false
          let timer = null
          const unsub = sr.mounted.subscribe(() => {
            if (done || sr.mounted.getSnapshot?.() !== sid) return
            done = true
            if (timer) clearTimeout(timer)
            unsub()
            requestAnimationFrame(() => { tryOpen() })
          })
          timer = setTimeout(() => { if (!done) { done = true; unsub(); tryOpen() } }, 1500)
          return true
        }
        setTimeout(tryOpen, 80)
        return true
      }
      const canNativeDocumentPreview = () => Boolean(ctx.get?.('sidebarRight'))
      const disposeEn = ctx.locale.register(NS, 'en', EN)
      const disposeZh = ctx.locale.register(NS, 'zh', ZH)

      const t = ctx.locale.bind(NS)
      const tf = (key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), t(key))
      const formatOpError = (err, fallbackTr) => {
        const code = err?.code
        if (typeof code === 'string' && code) {
          const key = `err_${code}`
          const local = t(key)
          if (local && local !== key) return local
        }
        return hostFormatOpError ? hostFormatOpError(err, fallbackTr) : String(err?.message ?? err ?? t('opFailed'))
      }
      const useLocale = () => React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
      const activeLang = () => {
        const s = ctx.locale.getSnapshot?.()
        return String(s?.active || s?.language || s?.locale || '').startsWith('zh') ? 'zh' : 'en'
      }
      const langTag = () => (activeLang() === 'zh' ? 'zh-CN' : 'en')
      const BUILTIN_STAGE_ZH = {
        'Todo': '待办',
        'In Progress': '进行中',
        'Needs Me': '待我处理',
        'Review': '待评审',
        'Done': '已完成',
        'Cancelled': '已取消',
        'Canceled': '已取消',
      }
      const BUILTIN_PROJECT_ZH = {
        'General': '默认',
      }
      const displayStageName = name => (activeLang() === 'zh' && typeof name === 'string' && Object.hasOwn(BUILTIN_STAGE_ZH, name) ? BUILTIN_STAGE_ZH[name] : (name ?? ''))
      const displayProjectName = name => (activeLang() === 'zh' && typeof name === 'string' && Object.hasOwn(BUILTIN_PROJECT_ZH, name) ? BUILTIN_PROJECT_ZH[name] : (name ?? ''))
      const wrapTip = (label, child, side = 'bottom') => (Tooltip
        ? h(Tooltip, { ...(child?.key != null ? { key: child.key } : {}), label, side, portal: true, delayMs: 400 }, child)
        : child)

      function formatAgo(ms) {
        if (!ms) return ''
        const sec = Math.round((ms - Date.now()) / 1000)
        if (Math.abs(sec) < 45) return t('justNow')
        const rtf = new Intl.RelativeTimeFormat(langTag(), { numeric: 'auto', style: 'narrow' })
        for (const [unit, size] of [['day', 86400], ['hour', 3600], ['minute', 60]]) {
          if (Math.abs(sec) >= size) return rtf.format(Math.round(sec / size), unit)
        }
        return rtf.format(sec, 'second')
      }

      function sessionTitleOf(sid) {
        if (!sid) return null
        if (typeof hostSessionTitle === 'function') return hostSessionTitle(sid)
        try {
          const item = ctx.get?.('sessions')?.list?.getSnapshot?.()?.byId?.[sid]
          const raw = item?.displayTitle || item?.title
          return typeof raw === 'string' && raw.trim() ? raw.trim() : null
        } catch {
          return null
        }
      }

      const DEFAULT_KICKOFF_TEMPLATES = {
        zh: [
          '请处理任务看板中的任务 [{{id}}] {{title}}。',
          '{{#description}}',
          '',
          '任务详情：',
          '{{description}}',
          '{{/description}}{{#subtasks}}',
          '',
          '子任务：',
          '{{subtasks}}',
          '{{/subtasks}}{{#links}}',
          '',
          '关联文档与画布：',
          '{{links}}',
          '{{/links}}',
          '',
          '阶段推进、子任务完成时请同步 `~/.dsh/fs/board/tasks/{{id}}.md`；仅在任务未完成且被我的回答、方案拍板或前置授权阻塞时移至 Needs Me；主交付与检查全部完成后直接移至 Review（末尾例行询问 diff 验收、提交、重启或可选后续不算阻塞）。',
        ].join('\n'),
        en: [
          'Work on board task [{{id}}] {{title}}.',
          '{{#description}}',
          '',
          'Task details:',
          '{{description}}',
          '{{/description}}{{#subtasks}}',
          '',
          'Subtasks:',
          '{{subtasks}}',
          '{{/subtasks}}{{#links}}',
          '',
          'Linked resources:',
          '{{links}}',
          '{{/links}}',
          '',
          'Keep `~/.dsh/fs/board/tasks/{{id}}.md` in sync as milestones complete; move to Needs Me only when work is incomplete or blocked on my answer, decision, or approval to proceed; move to Review once the requested deliverable and checks are complete (routine post-delivery sign-offs such as diff review, commit/push, restart, or optional follow-ups still belong in Review).',
        ].join('\n'),
      }

      const KICKOFF_PRIORITY_LABELS = {
        en: { urgent: 'Urgent', high: 'High', medium: 'Medium', low: 'Low', none: '' },
        zh: { urgent: '紧急', high: '高', medium: '中', low: '低', none: '' },
      }

      const KICKOFF_PRIMARY_VARS = ['id', 'title', 'description', 'subtasks', 'links', 'path']
      const KICKOFF_EXTRA_VARS = ['project', 'stage', 'priority', 'labels', 'due', 'notes']

      function defaultKickoffTemplate(lang = activeLang()) {
        return lang === 'zh' ? DEFAULT_KICKOFF_TEMPLATES.zh : DEFAULT_KICKOFF_TEMPLATES.en
      }

      function normalizeKickoffTemplate(raw) {
        if (typeof raw !== 'string') return ''
        return raw.replace(/\r\n?/g, '\n').trim()
      }

      function replaceKickoffVars(text, values) {
        return text.replace(/\{\{([a-z_]+)\}\}/g, (full, key) => (Object.hasOwn(values, key) ? values[key] : full))
      }

      function renderKickoffTemplate(template, values) {
        const renderSegment = input => {
          let out = ''
          let cursor = 0
          const sectionRe = /\{\{#([a-z_]+)\}\}/g
          while (cursor < input.length) {
            sectionRe.lastIndex = cursor
            const match = sectionRe.exec(input)
            if (!match) {
              out += replaceKickoffVars(input.slice(cursor), values)
              break
            }
            const key = match[1]
            if (!Object.hasOwn(values, key)) {
              out += replaceKickoffVars(input.slice(cursor, match.index + match[0].length), values)
              cursor = match.index + match[0].length
              continue
            }
            const closeTag = `{{/${key}}}`
            const closeIdx = input.indexOf(closeTag, match.index + match[0].length)
            if (closeIdx < 0) {
              out += replaceKickoffVars(input.slice(cursor, match.index + match[0].length), values)
              cursor = match.index + match[0].length
              continue
            }
            out += replaceKickoffVars(input.slice(cursor, match.index), values)
            const inner = input.slice(match.index + match[0].length, closeIdx)
            if (values[key]) out += renderSegment(inner)
            cursor = closeIdx + closeTag.length
          }
          return out
        }
        return renderSegment(String(template ?? '')).replace(/\n{3,}/g, '\n\n').trim()
      }

      const GITHUB_FS_PATH_RE = /^\/([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)\/(pull|issues)\/([1-9]\d{0,9})(?:\/.*)?$/i

      function safeGithubPathSegment(raw) {
        const text = typeof raw === 'string' ? raw.trim().toLowerCase() : ''
        if (!text) return ''
        return text.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '_').slice(0, 120)
      }

      function githubFsPathForUrl(rawUrl, subtype) {
        if (typeof rawUrl !== 'string') return null
        const trimmed = rawUrl.trim()
        if (!trimmed) return null
        let parsed
        try {
          parsed = new URL(trimmed)
        } catch {
          return null
        }
        if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
        const match = GITHUB_FS_PATH_RE.exec(parsed.pathname)
        if (!match) return null
        const [, rawOwner, rawRepo, rawSegment, rawNumber] = match
        if (rawOwner === '.' || rawOwner === '..' || rawRepo === '.' || rawRepo === '..') return null
        const rawHost = parsed.port ? `${parsed.hostname}:${parsed.port}` : parsed.hostname
        const host = safeGithubPathSegment(rawHost)
        const owner = safeGithubPathSegment(rawOwner)
        const repo = safeGithubPathSegment(rawRepo)
        if (!host || !owner || !repo) return null
        const kind = subtype === 'pr' || subtype === 'issue'
          ? subtype
          : (rawSegment.toLowerCase() === 'pull' ? 'pr' : 'issue')
        const bucket = kind === 'pr' ? 'prs' : 'issues'
        return `~/.dsh/ro/github/${host}/${owner}/${repo}/${bucket}/${rawNumber}/detail.md`
      }

      function buildDefaultBrief(state, task, opts = {}) {
        const lang = opts.lang === 'zh' || opts.lang === 'en' ? opts.lang : activeLang()
        const proj = state.projects.find(p => p.id === task.projectId) ?? null
        const stage = state.stages.find(s => s.id === task.statusId) ?? null
        const ident = `${proj?.key ?? 'TASK'}-${task.number}`
        const subs = state.tasks.filter(tk => tk.parentTaskId === task.id)
        const links = Array.isArray(task.links) ? task.links : []
        const notes = Array.isArray(task.notes) ? task.notes : []
        const stageById = new Map(state.stages.map(s => [s.id, s]))
        const labelNames = (Array.isArray(task.labelIds) ? task.labelIds : [])
          .map(id => state.labels.find(l => l.id === id)?.name)
          .filter(Boolean)
        const values = {
          id: ident,
          title: typeof task.title === 'string' ? task.title : '',
          description: typeof task.description === 'string' ? task.description.trim() : '',
          subtasks: subs.map(s => `- [${stageById.get(s.statusId)?.category === 'completed' ? 'x' : ' '}] ${proj?.key ?? 'TASK'}-${s.number} ${s.title}`).join('\n'),
          links: links.slice(0, 12).map(l => {
            const tag = l.kind === 'memorial'
              ? `memorial/${l.subtype ?? 'doc'}`
              : (l.kind === 'github' && l.subtype ? `github/${l.subtype}` : l.kind)
            const fsPath = l.kind === 'github' ? githubFsPathForUrl(l.ref, l.subtype) : null
            const refPart = fsPath ? `${l.ref} | ${fsPath}` : l.ref
            return `- [${tag}] ${l.title} (${refPart})`
          }).join('\n'),
          notes: notes.slice(-5).map(n => `- (${n.author}) ${String(n.body ?? '').slice(0, 300)}`).join('\n'),
          project: proj?.name ?? '',
          project_key: proj?.key ?? 'TASK',
          stage: stage?.name ?? '',
          priority: KICKOFF_PRIORITY_LABELS[lang][task.priority] ?? '',
          labels: labelNames.join(', '),
          due: task.dueAt ?? '',
          path: `~/.dsh/fs/board/tasks/${ident}.md`,
        }
        const rawTpl = opts.template !== undefined
          ? normalizeKickoffTemplate(opts.template)
          : normalizeKickoffTemplate(state.settings?.kickoffPromptTemplate)
        const activeTpl = rawTpl || defaultKickoffTemplate(lang)
        return renderKickoffTemplate(activeTpl, values)
      }

      function buildKickoffPreview(state, templateText, task) {
        const lang = activeLang()
        if (state && task) {
          return buildDefaultBrief(state, task, { lang, template: templateText })
        }
        const sampleTask = state?.tasks?.find(tk => !tk.parentTaskId) ?? state?.tasks?.[0] ?? null
        if (state && sampleTask) {
          return buildDefaultBrief(state, sampleTask, { lang, template: templateText })
        }
        const isZh = lang === 'zh'
        const sampleValues = isZh ? {
          id: 'PROJ-12',
          title: '优化发起任务体验',
          description: '支持配置发起任务提示词模板，并对齐对话侧 Skills 列表。',
          subtasks: '- [ ] PROJ-13 补齐模板设置界面\n- [x] PROJ-14 修复预设作用域查询',
          links: '- [file] docs/spec.md (docs/spec.md)',
          notes: '- (user) 优先保持界面简洁',
          project: '默认项目',
          project_key: 'PROJ',
          stage: '进行中',
          priority: '高',
          labels: '体验优化',
          due: '2026-12-20',
          path: '~/.dsh/fs/board/tasks/PROJ-12.md',
        } : {
          id: 'PROJ-12',
          title: 'Improve task launch workflow',
          description: 'Allow configuring the kickoff prompt template and align skills discovery with chat.',
          subtasks: '- [ ] PROJ-13 Add template settings UI\n- [x] PROJ-14 Fix preset-scoped skills lookup',
          links: '- [file] docs/spec.md (docs/spec.md)',
          notes: '- (user) Keep the UI compact',
          project: 'General',
          project_key: 'PROJ',
          stage: 'In Progress',
          priority: 'High',
          labels: 'ux',
          due: '2026-12-20',
          path: '~/.dsh/fs/board/tasks/PROJ-12.md',
        }
        const tpl = normalizeKickoffTemplate(templateText) || defaultKickoffTemplate(lang)
        return renderKickoffTemplate(tpl, sampleValues)
      }

      const getFetch = () => (typeof fetch === 'function' ? fetch : (ctx.get?.('fetch') ?? globalThis.fetch))

      async function fetchRolesList() {
        const fn = getFetch()
        if (typeof fn !== 'function') return { available: false, items: [] }
        try {
          const res = await fn('/roles/state', { cache: 'no-store' })
          if (!res.ok) return { available: false, items: [] }
          const json = await res.json().catch(() => null)
          if (!json || !Array.isArray(json.roles)) return { available: false, items: [] }
          const items = json.roles
            .filter(r => r && typeof r.id === 'string' && r.id && typeof r.name === 'string' && r.name)
            .map(r => ({
              id: r.id,
              name: r.name.trim(),
              description: typeof r.description === 'string' ? r.description.trim() : '',
            }))
          return { available: true, items }
        } catch {
          return { available: false, items: [] }
        }
      }

      async function fetchMemorialList() {
        const fn = getFetch()
        if (typeof fn !== 'function') return { available: false, items: [] }
        try {
          const res = await fn('/memorial/state', { cache: 'no-store' })
          if (!res.ok) return { available: false, items: [] }
          const json = await res.json().catch(() => null)
          if (!json || json.ok === false || !Array.isArray(json.state?.memorials)) {
            return { available: false, items: [] }
          }
          const items = json.state.memorials.map(m => ({
            id: m.id,
            subtype: m.kind === 'board' ? 'board' : 'doc',
            title: (typeof m.title === 'string' && m.title.trim()) ? m.title.trim() : m.id,
            sessionId: typeof m.sessionId === 'string' ? m.sessionId : '',
            workspacePath: typeof m.workspacePath === 'string' ? m.workspacePath : '',
            updatedAt: Number.isFinite(m.updatedAt) ? m.updatedAt : 0,
          }))
          return { available: true, items }
        } catch {
          return { available: false, items: [] }
        }
      }

      async function fetchWorkspaceResources({ projectId, cwd, q }) {
        const fn = getFetch()
        if (typeof fn !== 'function') return { cwd: cwd || '', canvases: [], files: [], images: [] }
        const p = new URLSearchParams()
        if (projectId) p.set('projectId', projectId)
        if (cwd) p.set('cwd', cwd)
        if (q) p.set('q', q)
        const qs = p.toString()
        const res = await fn(qs ? `task-board/resources?${qs}` : 'task-board/resources', { cache: 'no-store' })
        const json = await res.json().catch(() => null)
        if (!res.ok || !json || json.ok === false) {
          throw new Error(json?.message || `HTTP ${res.status}`)
        }
        return {
          cwd: json.cwd || cwd || '',
          canvases: Array.isArray(json.canvases) ? json.canvases : [],
          files: Array.isArray(json.files) ? json.files : [],
          images: Array.isArray(json.images) ? json.images : [],
        }
      }

      const SKILLS_CACHE_TTL_MS = 20_000
      const skillsCache = new Map()

      async function fetchAvailableSkills({ projectId, cwd, sessionId } = {}) {
        const key = `${projectId || ''}|${cwd || ''}|${sessionId || ''}`
        const cached = skillsCache.get(key)
        if (cached && (Date.now() - cached.at) < SKILLS_CACHE_TTL_MS) return cached.list
        const fn = getFetch()
        if (typeof fn !== 'function') return []
        try {
          const p = new URLSearchParams()
          if (projectId) p.set('projectId', projectId)
          if (cwd) p.set('cwd', cwd)
          if (sessionId) p.set('sessionId', sessionId)
          const qs = p.toString()
          const res = await fn(qs ? `task-board/skills?${qs}` : 'task-board/skills', { cache: 'no-store' })
          const json = await res.json().catch(() => null)
          if (!res.ok || !json || json.ok === false || !Array.isArray(json.skills)) return []
          const list = json.skills
          if (skillsCache.size >= 20) skillsCache.delete(skillsCache.keys().next().value)
          skillsCache.set(key, { list, at: Date.now() })
          return list
        } catch {
          return []
        }
      }

      async function fetchFilePreview({ path, cwd }) {
        const fn = getFetch()
        if (typeof fn !== 'function') throw new Error('fetch unavailable')
        const p = new URLSearchParams({ path })
        if (cwd) p.set('cwd', cwd)
        const res = await fn(`task-board/file-preview?${p.toString()}`, { cache: 'no-store' })
        const json = await res.json().catch(() => null)
        if (!res.ok || !json || json.ok === false || !json.preview) {
          const err = new Error(json?.message || `HTTP ${res.status}`)
          err.code = json?.code
          throw err
        }
        return json.preview
      }

      async function uploadTaskImage(file) {
        const fn = getFetch()
        if (typeof fn !== 'function') throw new Error('fetch unavailable')
        const dataBase64 = await fileToDataBase64(file)
        const mediaType = guessImageMediaType(file)
        const res = await fn('task-board/upload', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            filename: file?.name || '',
            mediaType,
            dataBase64,
          }),
        })
        const json = await res.json().catch(() => null)
        if (!res.ok || !json || json.ok === false || !json.asset?.url) {
          const err = new Error(json?.message || `HTTP ${res.status}`)
          err.code = json?.code
          throw err
        }
        return {
          ...json.asset,
          alt: json.asset.name ? json.asset.name.replace(/\.[^.]+$/, '') : '',
        }
      }

      async function generateTaskTitleRequest({ description, projectId = '', sessionId = '', lang = '', previousTitle = '', signal } = {}) {
        const fn = getFetch()
        if (typeof fn !== 'function') throw new Error('fetch unavailable')
        const res = await fn('task-board/generate-title', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            description,
            ...(projectId ? { projectId } : {}),
            ...(sessionId ? { sessionId } : {}),
            ...(lang ? { lang } : {}),
            ...(previousTitle ? { previousTitle } : {}),
          }),
          signal,
        })
        const json = await res.json().catch(() => null)
        if (!res.ok || !json || json.ok === false || typeof json.title !== 'string' || !json.title.trim()) {
          const err = new Error(json?.message || `HTTP ${res.status}`)
          err.code = json?.code
          err.status = res.status
          throw err
        }
        return json
      }

      async function requestAsBuilt(taskId, opts = {}) {
        const fn = getFetch()
        if (typeof fn !== 'function') throw new Error('fetch unavailable')
        const payload = { taskId }
        if (opts.dryRun) payload.dryRun = true
        if (opts.applySection && typeof opts.section === 'string') {
          payload.applySection = true
          payload.section = opts.section
          if (opts.source) payload.source = opts.source
        }
        const res = await fn('task-board/as-built', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
        })
        const json = await res.json().catch(() => null)
        if (!res.ok || !json || json.ok === false) {
          const err = new Error(json?.message || `HTTP ${res.status}`)
          err.code = json?.code
          throw err
        }
        return json
      }

      function buildDiffLabels(tr = t, tff = tf) {
        return {
          codeLabel: tr('diffCodeLabel'),
          wrapLabel: tr('diffWrapLabel'),
          unwrapLabel: tr('diffUnwrapLabel'),
          copy: tr('diffCopy'),
          copied: tr('diffCopied'),
          collapseAria: tr('diffCollapseAria'),
          expandAria: n => tff('diffExpandAria', { n }),
          collapse: tr('diffCollapse'),
          expand: n => tff('diffExpand', { n }),
        }
      }

      function safeDiffTotals(diffs) {
        if (!Array.isArray(diffs) || diffs.length === 0 || typeof diffTotals !== 'function') return null
        try {
          const res = diffTotals(diffs)
          return {
            added: Number(res?.added ?? res?.additions ?? 0) || 0,
            removed: Number(res?.removed ?? res?.deletions ?? 0) || 0,
          }
        } catch {
          return null
        }
      }

      function renderNativeDiff(diffs, maxLines = 18, tr = t, tff = tf) {
        if (!DiffBlock || !Array.isArray(diffs) || diffs.length === 0) return null
        return h('div', { className: 'tbp-diff-wrap' },
          h(DiffBlock, { diffs, labels: buildDiffLabels(tr, tff), maxLines }))
      }

      let specEditorViews = null
      let specEditorPromise = null
      const initSpecEditor = mod => {
        if (specEditorViews) return specEditorViews
        const factory = mod?.createSpecEditorViews ?? mod?.default?.createSpecEditorViews
        if (typeof factory === 'function') specEditorViews = factory(ctx)
        return specEditorViews
      }
      const loadSpecEditor = () => {
        if (specEditorViews) return Promise.resolve(specEditorViews)
        if (!specEditorPromise) {
          specEditorPromise = require.async('./client.editor.js').then(initSpecEditor, err => {
            specEditorPromise = null
            throw err
          })
        }
        return specEditorPromise
      }

      function SpecEditorHost({
        initialMarkdown,
        externalMarkdown,
        externalVersion,
        busy,
        saveStatus = 'idle',
        canUploadImage,
        onChange,
        onSave,
        onCancel,
        onDirtyChange,
        onTelemetryChange,
        onCopyMarkdown,
        onPreviewImage,
        onPickResource,
        onOpenResource,
        showToast,
        autoFocus = false,
        editorApiRef,
      }) {
        const [, setReady] = React.useState(0)
        const [loadErr, setLoadErr] = React.useState('')
        const synced = !specEditorViews && typeof require.syncChunk === 'function'
          ? initSpecEditor(require.syncChunk('./client.editor.js'))
          : specEditorViews

        React.useEffect(() => {
          if (synced) return undefined
          let alive = true
          loadSpecEditor().then(
            () => { if (alive) setReady(n => n + 1) },
            err => { if (alive) setLoadErr(err?.message || String(err)) },
          )
          return () => { alive = false }
        }, [synced])

        const EditorComp = synced?.SpecEditor
        if (!EditorComp) {
          return h('div', { className: 'tbp-spec-loading' },
            h('span', null, loadErr || t('specEditorLoading')),
            onCancel ? h(Button, { size: 'sm', variant: 'ghost', onClick: onCancel }, t('cancel')) : null)
        }
        return h(EditorComp, {
          initialMarkdown,
          externalMarkdown,
          externalVersion,
          busy,
          saveStatus,
          canUploadImage,
          onUploadImage: uploadTaskImage,
          onPreviewImage,
          onPickResource,
          onOpenResource,
          onChange,
          onSave,
          onCancel,
          onDirtyChange,
          onTelemetryChange,
          onCopyMarkdown,
          onToast: showToast,
          autoFocus,
          editorApiRef,
        })
      }

      function SpecMarkdownView({ text, variant = 'body', className = 'tbp-spec-md', onPreviewImage, onOpenResource }) {
        return h('div', {
          className,
          onClick: e => {
            const anchor = e.target?.closest?.('a[href]')
            const href = anchor?.getAttribute?.('href') || ''
            if (href.startsWith('dsh-resource://')) {
              e.preventDefault()
              e.stopPropagation()
              onOpenResource?.(href)
              return
            }
            const img = e.target?.closest?.('img')
            if (!img || !img.src) return
            if (img.closest?.('a, button')) return
            e.preventDefault()
            onPreviewImage?.({ src: img.src, alt: img.alt || '' })
          },
        },
        MarkdownText
          ? h(MarkdownText, { text, variant, labels: markdownLabels(t), pathImages: specPathImages })
          : h('p', { className: 'tbp-note-body' }, text))
      }

      function isMemorialPluginInstalled() {
        try {
          return Boolean(
            ctx.slots?.entries?.('main')?.some(e => e?.options?.key === 'memorial')
            || ctx.slots?.entries?.('sidebar.panellist')?.some(e => e?.options?.id === 'memorial'),
          )
        } catch {
          return false
        }
      }

      function isCanvasPluginInstalled() {
        try {
          return Boolean(ctx.slots?.entries?.('sidebar.right.pane.tab')?.some(e => e?.options?.key === 'dsh-canvas'))
        } catch {
          return false
        }
      }

      async function execOp(op) {
        try {
          const res = await store.operate(op)
          if (res && res.ok === false) {
            return { ok: false, status: res.status, code: res.code, message: formatOpError ? formatOpError(res) : (res.message || t('opFailed')) }
          }
          return { ok: true, data: res }
        } catch (err) {
          return {
            ok: false,
            status: err?.status,
            code: err?.code,
            message: formatOpError ? formatOpError(err) : String(err?.message ?? err ?? t('opFailed')),
          }
        }
      }

      const isConflictResult = res => Boolean(res && !res.ok && (
        res.code === 'version_conflict'
        || (res.status === 409 && res.code !== 'missing_evidences' && res.code !== 'stale_spec')
        || /version conflict/i.test(String(res.message ?? ''))
      ))

      function PortalMenu({ trigger, items, align = 'start', selectedId }) {
        const [open, setOpen] = React.useState(false)
        const normalized = items.filter(Boolean).map((item, idx) => (item === '-'
          ? { type: 'separator', id: `sep-${idx}` }
          : { id: String(item.key ?? item.label), label: item.label, icon: item.icon, danger: item.danger, disabled: item.disabled }))
        return h(Menu, {
          open,
          onClose: () => setOpen(false),
          portal: true,
          dense: true,
          autoFocus: true,
          align: align === 'right' ? 'end' : align === 'left' ? 'start' : align,
          selectedId,
          anchor: trigger({ open, toggle: e => { e?.stopPropagation?.(); setOpen(v => !v) } }),
          items: normalized,
          onSelect: id => {
            setOpen(false)
            const hit = items.find(it => it && it !== '-' && String(it.key ?? it.label) === id)
            hit?.onSelect?.()
          },
        })
      }

      function SelectField({ id, value, options, onChange, disabled = false, placeholder = '', ariaLabel, align = 'start' }) {
        const [open, setOpen] = React.useState(false)
        const triggerRef = React.useRef(null)
        const strVal = value ?? ''
        const shown = open && !disabled
        const selected = options.find(opt => (opt.value ?? '') === strVal) ?? null
        const items = options.map(opt => ({
          id: `o:${opt.value ?? ''}`,
          label: opt.label,
          icon: opt.icon,
          disabled: Boolean(opt.disabled),
        }))
        return h(Menu, {
          open: shown,
          onClose: () => setOpen(false),
          portal: true,
          dense: true,
          autoFocus: true,
          minWidthFromAnchor: true,
          align,
          className: 'tbp-select-menu',
          selectedId: `o:${strVal}`,
          anchor: h('button', {
            ref: triggerRef,
            id,
            type: 'button',
            className: 'tbp-select-trigger',
            disabled,
            'aria-label': ariaLabel,
            'aria-haspopup': 'menu',
            'aria-expanded': shown,
            onClick: e => { e.stopPropagation(); if (!disabled) setOpen(v => !v) },
          },
          h('span', { className: 'tbp-select-val' },
            selected?.icon ?? null,
            h('span', { className: 'tbp-select-text' }, selected ? selected.label : placeholder)),
          h(IconChevronDownOutlineRegular, { size: 12, className: 'tbp-select-chev' })),
          items,
          onSelect: itemId => {
            setOpen(false)
            triggerRef.current?.focus({ preventScroll: true })
            const nextVal = itemId.startsWith('o:') ? itemId.slice(2) : itemId
            if (nextVal !== strVal) onChange(nextVal)
          },
        })
      }

      function useConversationViews() {
        const cacheRef = React.useRef([])
        const sub = React.useCallback(fn => (typeof subscribeConversationViews === 'function' ? subscribeConversationViews(fn) : () => {}), [])
        const getSnap = React.useCallback(() => {
          const next = typeof listConversationViews === 'function' ? listConversationViews() : []
          const prev = cacheRef.current
          if (prev.length === next.length && prev.every((v, i) => v.id === next[i].id && v.label === next[i].label)) {
            return prev
          }
          cacheRef.current = next
          return next
        }, [])
        return React.useSyncExternalStore(sub, getSnap)
      }

      const dotStateOf = rt => {
        if (!rt) return 'idle'
        if (typeof rt === 'string') return rt === 'needs_attention' ? 'warning' : rt === 'running' ? 'ongoing' : rt === 'ready' ? 'done' : 'idle'
        if (isErrorRuntime(rt)) return 'error'
        return rt.state === 'needs_attention' ? 'warning' : rt.state === 'running' ? 'ongoing' : rt.state === 'ready' ? 'done' : 'idle'
      }

      function RuntimeBadge({ rt, onClick }) {
        if (!rt || rt.state === 'idle') return null
        const isErr = isErrorRuntime(rt)
        const dotState = dotStateOf(rt)
        const rtAttr = isErr ? 'error' : rt.state
        const reasonKey = rt.state === 'needs_attention' && rt.reason ? `reason_${rt.reason}` : `rt_${rt.state}`
        const reasonLabel = t(reasonKey)
        const tip = [reasonLabel, rt.detail].filter(Boolean).join(' · ')
        const clickable = typeof onClick === 'function'
        const pill = clickable
          ? h('button', {
            type: 'button',
            className: 'tbp-rt-pill is-clickable',
            'data-rt': rtAttr,
            'aria-label': `${reasonLabel} · ${t('openChat')}`,
            onClick: e => {
              e.stopPropagation()
              onClick(e)
            },
          },
          h(StateDot, { state: dotState, size: dotState === 'ongoing' ? undefined : 8 }),
          h('span', null, reasonLabel))
          : h('span', { className: 'tbp-rt-pill', 'data-rt': rtAttr },
            h(StateDot, { state: dotState, size: dotState === 'ongoing' ? undefined : 8 }),
            h('span', null, reasonLabel))
        return wrapTip(tip, pill, 'top')
      }

      const VIRTUAL_COL_THRESHOLD = 24
      const VIRTUAL_LIST_THRESHOLD = 30
      const VIRTUAL_FOCUS_THRESHOLD = 30
      const VIRTUAL_ROUTINE_THRESHOLD = 24

      function stripMdSnippet(text, maxLen = 220) {
        if (!text) return ''
        const cleaned = String(text)
          .replace(/```[\s\S]*?```/g, ' ')
          .replace(/`([^`]+)`/g, '$1')
          .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
          .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
          .replace(/^[#>*\-\d.\s]+/gm, '')
          .replace(/\s+/g, ' ')
          .trim()
        if (cleaned.length <= maxLen) return cleaned
        return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`
      }

      function VirtualColumnBody({ items, renderItem, isAppendTarget, footer }) {
        const scrollRef = React.useRef(null)
        const virtualizer = useVirtualizer({
          count: items.length,
          getScrollElement: () => scrollRef.current,
          estimateSize: () => 98,
          overscan: 6,
          gap: 6,
        })
        const vItems = virtualizer.getVirtualItems()
        return h('div', {
          ref: scrollRef,
          className: 'tbp-col-body tbp-vcol-scroll',
          'data-drop': isAppendTarget ? 'append' : undefined,
        },
        h('div', { className: 'tbp-vstage', style: { height: `${virtualizer.getTotalSize()}px` } },
          vItems.map(vRow => {
            const item = items[vRow.index]
            if (!item) return null
            return h('div', {
              key: vRow.key,
              'data-index': vRow.index,
              ref: virtualizer.measureElement,
              className: 'tbp-vitem',
              style: { transform: `translateY(${vRow.start}px)` },
            }, renderItem(item, vRow.index))
          })),
        footer ?? null)
      }

      function VirtualListGroupRows({ items, renderRow }) {
        const scrollRef = React.useRef(null)
        const virtualizer = useVirtualizer({
          count: items.length,
          getScrollElement: () => scrollRef.current,
          estimateSize: () => 42,
          overscan: 10,
        })
        const vItems = virtualizer.getVirtualItems()
        return h('div', { ref: scrollRef, className: 'tbp-vlist-scroll' },
          h('div', { className: 'tbp-vstage', style: { height: `${virtualizer.getTotalSize()}px` } },
            vItems.map(vRow => {
              const item = items[vRow.index]
              if (!item) return null
              return h('div', {
                key: vRow.key,
                'data-index': vRow.index,
                ref: virtualizer.measureElement,
                className: `tbp-vitem${vRow.index > 0 ? ' tbp-vlist-sep' : ''}`,
                style: { transform: `translateY(${vRow.start}px)` },
              }, renderRow(item, vRow.index))
            })))
      }

      function VirtualFocusRail({ items, ariaLabel, renderItem, footer }) {
        const scrollRef = React.useRef(null)
        const virtualizer = useVirtualizer({
          count: items.length,
          getScrollElement: () => scrollRef.current,
          estimateSize: () => 74,
          overscan: 8,
          gap: 6,
        })
        const vItems = virtualizer.getVirtualItems()
        return h('aside', { ref: scrollRef, className: 'tbp-focus-rail', 'aria-label': ariaLabel },
          h('div', { className: 'tbp-vstage', style: { height: `${virtualizer.getTotalSize()}px` } },
            vItems.map(vRow => {
              const item = items[vRow.index]
              if (!item) return null
              return h('div', {
                key: vRow.key,
                'data-index': vRow.index,
                ref: virtualizer.measureElement,
                className: 'tbp-vitem',
                style: { transform: `translateY(${vRow.start}px)` },
              }, renderItem(item, vRow.index))
            })),
          footer ?? null)
      }

      function VirtualRoutineGrid({ items, renderCard }) {
        const scrollRef = React.useRef(null)
        const [cols, setCols] = React.useState(2)
        React.useEffect(() => {
          const el = scrollRef.current
          if (!el) return undefined
          const update = () => {
            const w = el.clientWidth || 720
            setCols(Math.max(1, Math.floor((w + 12) / 342)))
          }
          update()
          if (typeof ResizeObserver === 'function') {
            const ro = new ResizeObserver(update)
            ro.observe(el)
            return () => ro.disconnect()
          }
          return undefined
        }, [])
        const rows = React.useMemo(() => {
          const out = []
          for (let i = 0; i < items.length; i += cols) {
            out.push(items.slice(i, i + cols))
          }
          return out
        }, [items, cols])
        const virtualizer = useVirtualizer({
          count: rows.length,
          getScrollElement: () => scrollRef.current,
          estimateSize: () => 192,
          overscan: 4,
          gap: 12,
        })
        const vItems = virtualizer.getVirtualItems()
        return h('div', { ref: scrollRef, className: 'tbp-routine-vscroll' },
          h('div', { className: 'tbp-vstage', style: { height: `${virtualizer.getTotalSize()}px` } },
            vItems.map(vRow => {
              const row = rows[vRow.index]
              if (!row) return null
              return h('div', {
                key: vRow.key,
                'data-index': vRow.index,
                ref: virtualizer.measureElement,
                className: 'tbp-vitem tbp-vgrid-row',
                style: {
                  transform: `translateY(${vRow.start}px)`,
                  gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                },
              }, row.map(item => renderCard(item)))
            })))
      }

      function TaskDockSplit({
        id,
        leftKind,
        leftTitle,
        leftIcon,
        rightKind,
        rightTitle,
        rightIcon,
        renderLeft,
        renderRight,
        className,
        fallback,
      }) {
        const locale = useLocale()
        const DockController = dockkitMod?.DockController
        const DockLayout = dockkitMod?.DockLayout
        const dockPaneCount = dockkitMod?.dockPaneCount

        const [controller] = React.useState(() => {
          if (typeof DockController !== 'function') return null
          const ctrl = new DockController({
            makeInitialTab: tid => ({ id: tid, kind: leftKind, contentId: leftKind, title: leftTitle }),
            makePaneTab: tid => ({ id: tid, kind: rightKind, contentId: rightKind, title: rightTitle }),
            mode: 'push',
          })
          ctrl.setExpanded(true)
          ctrl.splitPane()
          return ctrl
        })

        const snap = React.useSyncExternalStore(
          controller ? controller.subscribe : () => () => {},
          controller ? controller.getSnapshot : () => null,
        )

        const dockLabels = React.useMemo(() => ({
          emptyPane: t('dockEmptyPane'),
          splitPane: t('dockSplitPane'),
          splitPaneDisabled: t('dockSplitLimit'),
          splitPaneNarrow: t('dockSplitNarrow'),
          closeTab: t('dockCloseTab'),
          addTab: t('dockAddTab'),
          dockFloat: t('dockFloat'),
          closeFloat: t('dockCloseFloat'),
          dropZone: {
            center: t('dockDropCenter'),
            left: t('dockDropLeft'),
            right: t('dockDropRight'),
            top: t('dockDropTop'),
            bottom: t('dockDropBottom'),
          },
        }), [locale])

        const renderTab = React.useCallback(tab => {
          if (tab.kind === leftKind) return renderLeft()
          if (tab.kind === rightKind) return renderRight()
          return null
        }, [leftKind, rightKind, renderLeft, renderRight])

        const renderTabTitle = React.useCallback(tab => {
          const isLeft = tab.kind === leftKind
          return h('span', { className: 'tbp-dock-tab-title' },
            isLeft ? leftIcon : rightIcon,
            h('span', { className: 'tbp-dock-tab-label' }, isLeft ? leftTitle : rightTitle))
        }, [leftKind, leftIcon, leftTitle, rightIcon, rightTitle])

        const noAdd = React.useCallback(() => false, [])
        const noClose = React.useCallback(() => false, [])
        const keepAll = React.useCallback(() => true, [])

        if (!controller || !DockLayout || !snap) return fallback
        const canSplitNow = typeof dockPaneCount === 'function' ? dockPaneCount(snap.state) < 2 : Boolean(snap.canSplit)
        return h('div', { id, className: ['tbp-dock-split', className].filter(Boolean).join(' ') },
          h(DockLayout, {
            state: snap.state,
            canSplit: canSplitNow,
            hideSplitWhenBlocked: true,
            dropZones: 'horizontal',
            minPaneFraction: 0.28,
            canAddTab: noAdd,
            canCloseTab: noClose,
            intents: controller,
            labels: dockLabels,
            renderTab,
            renderTabTitle,
            keepMounted: keepAll,
          }))
      }

      const TaskCard = memo(function TaskCard({
        task,
        identifier,
        stage,
        project,
        parentTask,
        labels,
        subCounts,
        subtasks = [],
        subtasksExpanded = false,
        selectedTaskId = null,
        stageById,
        projectById,
        subtasksByParent,
        rt,
        projectStages,
        showProjectBadge,
        canMoveUp,
        canMoveDown,
        selected,
        focused,
        dragging,
        dropMode,
        onSelect,
        onSelectParent,
        onToggleSubtasksExpand,
        onToggleSubtask,
        onDeleteSubtask,
        onChangeStage,
        onChangePriority,
        onMoveOrder,
        onQuickChat,
        onOpenSession,
        onContextMenu,
        onDragStart,
        onDragOver,
        onDragLeave,
        onDrop,
        onDragEnd,
      }) {
        const [confirmDelSubId, setConfirmDelSubId] = React.useState(null)
        React.useEffect(() => {
          if (!subtasksExpanded) setConfirmDelSubId(null)
        }, [subtasksExpanded])
        const closed = stage ? isClosedCategory(stage.category) : false
        const dTone = dueTone(task.dueAt, closed)
        const hasSessions = task.sessionIds.length > 0
        const linksCount = Array.isArray(task.links) ? task.links.length : 0
        const hasSubs = subtasks.length > 0
        const hasMeta = hasSubs || showProjectBadge || Boolean(task.dueAt) || hasSessions || linksCount > 0
        const stageItems = projectStages.map(st => ({
          key: st.id,
          label: displayStageName(st.name),
          icon: h(StageIcon, { category: st.category, color: st.color, size: 13 }),
          onSelect: () => onChangeStage(task, st.id),
        }))
        const priorityItems = PRIORITY_ORDER.map(p => ({
          key: p,
          label: t(`prio_${p}`),
          icon: h(PriorityIcon, { priority: p, size: 12 }),
          onSelect: () => onChangePriority(task, p),
        }))
        const moreItems = [
          canMoveUp ? { key: 'up', label: t('moveTaskUp'), icon: h(IconChevronUpOutlineRegular, { size: 13 }), onSelect: () => onMoveOrder(task, -1) } : null,
          canMoveDown ? { key: 'down', label: t('moveTaskDown'), icon: h(IconChevronDownOutlineRegular, { size: 13 }), onSelect: () => onMoveOrder(task, 1) } : null,
          (canMoveUp || canMoveDown) ? '-' : null,
          { key: 'chat', label: hasSessions ? t('openChat') : t('startChat'), icon: h(hasSessions ? IconNewChatOutlineRegular : IconPlayOutlineRegular, { size: 13 }), onSelect: () => onQuickChat(task) },
          (typeof window !== 'undefined' && typeof window.__DSH_COS__?.handTaskToCoS === 'function')
            ? { key: 'cos', label: t('handToCoS'), icon: h(IconSparkleRegular, { size: 13 }), onSelect: () => window.__DSH_COS__.handTaskToCoS({ identifier, taskId: task.id, title: task.title, projectId: task.projectId }) }
            : null,
        ].filter(Boolean)
        const cls = [
          'tbp-card',
          dragging ? 'is-dragging' : '',
          selected ? 'is-selected' : '',
          focused ? 'is-focused' : '',
        ].filter(Boolean).join(' ')

        const titleBtn = h('button', {
          type: 'button',
          className: 'tbp-card-title-btn',
          onClick: e => { e.stopPropagation(); onSelect(task.id) },
        }, task.title)
        const descPreview = HoverCard ? stripMdSnippet(task.description, 220) : ''
        const hoverLinks = HoverCard && Array.isArray(task.links) ? task.links.slice(0, 2) : []
        const hasHoverPreview = Boolean(HoverCard && (descPreview || rt?.detail || hoverLinks.length > 0 || task.title.length > 68))
        const titleNode = hasHoverPreview
          ? h(HoverCard, {
            grouped: true,
            openDelayMs: 420,
            disabled: dragging,
            anchor: titleBtn,
            content: h('div', { className: 'tbp-hover-card' },
              h('div', { className: 'tbp-hover-meta' },
                h('span', { className: 'tbp-hover-id' }, identifier),
                stage ? h('span', { className: 'tbp-hover-stage' }, displayStageName(stage.name)) : null,
                task.priority && task.priority !== 'none' ? h('span', { className: 'tbp-hover-prio' }, t(`prio_${task.priority}`)) : null),
              h('div', { className: 'tbp-hover-title' }, task.title),
              descPreview ? h('p', { className: 'tbp-hover-desc' }, descPreview) : null,
              (rt?.detail || isErrorRuntime(rt)) ? h('div', { className: 'tbp-hover-rt' },
                h(StateDot, { state: dotStateOf(rt), size: rt.state === 'running' ? undefined : 7 }),
                h('span', null, rt.detail || t(`reason_${rt.reason}`))) : null,
              hoverLinks.length > 0 ? h('div', { className: 'tbp-hover-links' },
                hoverLinks.map(lk => h('span', { key: lk.id, className: 'tbp-hover-link' }, lk.title || lk.target))) : null),
          })
          : titleBtn
        return h('article', {
          className: cls,
          'data-task-id': task.id,
          'data-drop': dropMode ?? undefined,
          draggable: true,
          onClick: () => onSelect(task.id),
          onContextMenu: onContextMenu ? e => onContextMenu(e, task, { canMoveUp, canMoveDown }) : undefined,
          onDragStart: e => onDragStart(e, task),
          onDragOver: e => onDragOver(e, task),
          onDragLeave: onDragLeave ? e => onDragLeave(e, task) : undefined,
          onDrop: e => onDrop(e, task),
          onDragEnd,
        },
        h('div', { className: 'tbp-card-top' },
          h(PortalMenu, {
            selectedId: task.statusId,
            items: stageItems,
            trigger: ({ toggle }) => wrapTip(stage ? displayStageName(stage.name) : t('propStage'), h('button', {
              type: 'button',
              className: 'tbp-inline-trigger',
              'aria-label': stage ? displayStageName(stage.name) : t('propStage'),
              onClick: toggle,
            }, h(StageIcon, { category: stage?.category ?? 'unstarted', color: stage?.color, size: 13 })), 'top'),
          }),
          h('span', { className: 'tbp-card-id' }, identifier),
          h(RuntimeBadge, { rt, onClick: rt?.sessionId && onOpenSession ? () => onOpenSession(rt.sessionId) : undefined }),
          h('div', { className: 'tbp-card-top-right' },
            wrapTip(hasSessions ? t('openChat') : t('startChat'), h('button', {
              type: 'button',
              className: 'tbp-inline-trigger tbp-quick-chat',
              'aria-label': hasSessions ? t('openChat') : t('startChat'),
              onClick: e => { e.stopPropagation(); onQuickChat(task, e) },
            }, h(hasSessions ? IconNewChatOutlineRegular : IconPlayOutlineRegular, { size: 13 })), 'top'),
            h(PortalMenu, {
              align: 'end',
              selectedId: task.priority,
              items: priorityItems,
              trigger: ({ toggle }) => wrapTip(t(`prio_${task.priority}`), h('button', {
                type: 'button',
                className: 'tbp-inline-trigger',
                'aria-label': t(`prio_${task.priority}`),
                onClick: toggle,
              }, h(PriorityIcon, { priority: task.priority, size: 12 })), 'top'),
            }),
            (canMoveUp || canMoveDown) ? h(PortalMenu, {
              align: 'end',
              items: moreItems,
              trigger: ({ toggle }) => h('button', {
                type: 'button',
                className: 'tbp-inline-trigger tbp-quick-chat',
                'aria-label': t('cardActions'),
                onClick: toggle,
              }, h(IconEllipsisOutlineRegular, { size: 13 })),
            }) : null)),
        parentTask ? h('button', {
          type: 'button',
          className: 'tbp-parent-crumb',
          onClick: e => { e.stopPropagation(); onSelectParent(parentTask.id) },
        }, `${parentTask.title} ›`) : null,
        titleNode,
        labels.length > 0 ? h('div', { className: 'tbp-card-labels' },
          labels.map(lbl => h('span', {
            key: lbl.id,
            className: 'tbp-label-pill',
            style: { '--lbl-c': lbl.color },
          }, h('span', { className: 'tbp-label-dot' }), lbl.name))) : null,
        hasMeta ? h('div', { className: 'tbp-card-meta' },
          hasSubs ? wrapTip(t(subtasksExpanded ? 'collapseSubtasksTip' : 'expandSubtasksTip'), h('button', {
            type: 'button',
            className: 'tbp-sub-toggle',
            'data-tone': subCounts.total > 0 && subCounts.done === subCounts.total ? 'ok' : undefined,
            'aria-expanded': subtasksExpanded,
            'aria-label': `${t(subtasksExpanded ? 'collapseSubtasksTip' : 'expandSubtasksTip')} (${subCounts.total > 0 ? `${subCounts.done}/${subCounts.total}` : subtasks.length})`,
            onClick: e => {
              e.stopPropagation()
              onToggleSubtasksExpand?.(task.id)
            },
          },
          h(subtasksExpanded ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 11 }),
          h(IconChecklistOutlineRegular, { size: 11 }),
          subCounts.total > 0 ? `${subCounts.done}/${subCounts.total}` : String(subtasks.length)), 'top') : null,
          showProjectBadge && project ? h('span', { className: 'tbp-meta-item' },
            h('span', { className: 'tbp-dot', style: { background: project.color } }),
            project.key) : null,
          task.dueAt ? h('span', {
            className: 'tbp-meta-item',
            'data-tone': dTone ?? undefined,
          }, h(IconClockOutlineRegular, { size: 11 }), task.dueAt) : null,
          linksCount > 0 ? wrapTip(linksCount === 1 ? t('linkCountOneTip') : tf('linkCountTip', { n: linksCount }), h('span', {
            className: 'tbp-meta-item',
          }, h(IconLinkOutlineRegular, { size: 11 }), linksCount), 'top') : null,
          hasSessions ? wrapTip(t('openChat'), h('button', {
            type: 'button',
            className: 'tbp-meta-btn',
            onClick: e => {
              e.stopPropagation()
              onQuickChat(task, e)
            },
          }, h(IconNewChatOutlineRegular, { size: 11 }),
          task.sessionIds.length === 1 ? t('chatCountOne') : tf('chatCountMany', { n: task.sessionIds.length })), 'top') : null) : null,
        hasSubs && subtasksExpanded ? h('div', {
          className: 'tbp-card-subs',
          onClick: e => e.stopPropagation(),
        },
        subtasks.map(sub => {
          const subStage = stageById?.get(sub.statusId)
          const subDone = subStage?.category === 'completed'
          const subCancelled = subStage?.category === 'cancelled'
          const subProj = projectById?.get(sub.projectId) ?? project
          const subIdent = `${subProj?.key ?? 'TASK'}-${sub.number}`
          const subNested = (subtasksByParent?.get(sub.id)?.length ?? 0) > 0
          const subHasSessions = Array.isArray(sub.sessionIds) && sub.sessionIds.length > 0
          const isConfirmDel = confirmDelSubId === sub.id
          return h('div', {
            key: sub.id,
            'data-task-id': sub.id,
            className: `tbp-card-sub-row${selectedTaskId === sub.id ? ' is-selected' : ''}${subCancelled ? ' is-cancelled' : ''}`,
            onContextMenu: onContextMenu ? e => onContextMenu(e, sub) : undefined,
          },
          h('span', { className: 'tbp-card-sub-chk', onClick: e => e.stopPropagation() },
            Checkbox
              ? h(Checkbox, { checked: subDone, label: '', 'aria-label': `${t('toggleSubtask')}: ${sub.title}`, onChange: () => onToggleSubtask?.(sub) })
              : h('input', { type: 'checkbox', checked: subDone, 'aria-label': sub.title, onChange: () => onToggleSubtask?.(sub) })),
          h('span', { className: 'tbp-card-sub-id' }, subIdent),
          h('button', {
            type: 'button',
            className: `tbp-card-sub-title${subDone || subCancelled ? ' is-done' : ''}`,
            title: sub.title,
            onClick: () => onSelect(sub.id),
          }, sub.title),
          isConfirmDel ? h('div', { className: 'tbp-sub-del-confirm' },
            h('button', {
              type: 'button',
              className: 'tbp-sub-del-yes',
              onClick: () => {
                setConfirmDelSubId(null)
                onDeleteSubtask?.(sub, { direct: true })
              },
            }, t('delete')),
            h('button', {
              type: 'button',
              className: 'tbp-sub-del-no',
              'aria-label': t('cancel'),
              onClick: () => setConfirmDelSubId(null),
            }, h(IconCloseOutlineRegular, { size: 11 })))
            : h(React.Fragment, null,
              wrapTip(subHasSessions ? t('openChat') : t('startChat'), h('button', {
                type: 'button',
                className: 'tbp-sub-chat-btn',
                'aria-label': `${subHasSessions ? t('openChat') : t('startChat')}: ${subIdent}`,
                onClick: e => { e.stopPropagation(); onQuickChat(sub, e) },
              }, h(subHasSessions ? IconNewChatOutlineRegular : IconPlayOutlineRegular, { size: 11 })), 'top'),
              wrapTip(t('deleteSubtask'), h('button', {
                type: 'button',
                className: 'tbp-sub-del-btn',
                'aria-label': `${t('deleteSubtask')}: ${subIdent}`,
                onClick: () => {
                  if (subNested) onDeleteSubtask?.(sub, { modal: true })
                  else setConfirmDelSubId(sub.id)
                },
              }, h(IconTrashOutlineRegular, { size: 11 })), 'top')))
        })) : null,
        dropMode === 'nest' ? h('span', { className: 'tbp-nest-chip' }, t('nestAsSubtask')) : null)
      })

      const StartModelField = memo(function StartModelField({ selection, onChange, disabled, hint, idPrefix = 'tbp-sc' }) {
        useLocale()
        const [choices, setChoices] = React.useState(null)
        React.useEffect(() => {
          let active = true
          async function loadChoices() {
            try {
              const response = await ctx.remote.models.catalog()
              if (!active) return
              if (!response.ok) throw new Error(response.error.message)
              const { default: fallback, groups } = response.value
              let defaultName = `${fallback.model} · ${fallback.provider}`
              const modelMap = new Map()
              const options = groups.flatMap(group => group.models.map(model => {
                const label = `${model.name} · ${group.name}`
                const key = JSON.stringify({ provider: group.id, model: model.id })
                if (group.id === fallback.provider && model.id === fallback.model) defaultName = label
                modelMap.set(key, model)
                return { value: key, label }
              }))
              setChoices({ defaultName, fallback, modelMap, options })
            } catch {
              if (active) setChoices({ options: [], modelMap: new Map() })
            }
          }
          void loadChoices()
          return () => { active = false }
        }, [])

        const defaultLabel = choices?.defaultName
          ? tf('startModelDefault', { name: choices.defaultName })
          : t(choices ? 'startModelUnavailable' : 'startModelLoading')

        const fallback = choices?.fallback ?? null
        const isDefaultRoute = !selection || (fallback && selection.provider === fallback.provider && selection.model === fallback.model)
        const modelValue = selection && !isDefaultRoute
          ? JSON.stringify({ provider: selection.provider, model: selection.model })
          : ''
        const activeKey = selection
          ? JSON.stringify({ provider: selection.provider, model: selection.model })
          : (fallback ? JSON.stringify({ provider: fallback.provider, model: fallback.model }) : '')
        const activeModel = activeKey ? choices?.modelMap?.get(activeKey) ?? null : null
        const efforts = Array.isArray(activeModel?.reasoning?.efforts) ? activeModel.reasoning.efforts : []
        const defaultEffortId = (isDefaultRoute ? fallback?.reasoningEffort : undefined) ?? activeModel?.reasoning?.defaultEffort
        const defaultEffortName = defaultEffortId
          ? (efforts.find(e => e.id === defaultEffortId)?.name ?? defaultEffortId)
          : ''
        const defaultEffortLabel = defaultEffortName
          ? tf('startEffortDefaultNamed', { name: defaultEffortName })
          : t('startEffortDefault')
        const effortValue = selection?.reasoningEffort ?? ''
        const rawOptions = choices?.options ?? []
        const hasModelOpt = !modelValue || rawOptions.some(o => o.value === modelValue)
        const selectOptions = [
          { value: '', label: defaultLabel },
          ...(hasModelOpt ? [] : [{ value: modelValue, label: `${selection.model} · ${selection.provider}` }]),
          ...rawOptions,
        ]

        const handleModelChange = value => {
          if (!value) {
            onChange(null)
            return
          }
          const next = JSON.parse(value)
          const nextModel = choices?.modelMap?.get(value)
          const nextEfforts = Array.isArray(nextModel?.reasoning?.efforts) ? nextModel.reasoning.efforts : []
          const keepEffort = effortValue && nextEfforts.some(e => e.id === effortValue)
          onChange(keepEffort ? { ...next, reasoningEffort: effortValue } : next)
        }

        const handleEffortChange = value => {
          if (!value) {
            if (!selection || isDefaultRoute) {
              onChange(null)
            } else {
              onChange({ provider: selection.provider, model: selection.model })
            }
            return
          }
          if (selection) {
            onChange({ provider: selection.provider, model: selection.model, reasoningEffort: value })
          } else if (fallback) {
            onChange({ provider: fallback.provider, model: fallback.model, reasoningEffort: value })
          }
        }

        return h(React.Fragment, null,
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: `${idPrefix}-model` }, t('startModelLabel')),
            h(SelectField, {
              id: `${idPrefix}-model`,
              disabled: disabled || (rawOptions.length === 0 && !modelValue),
              options: selectOptions,
              value: modelValue,
              onChange: handleModelChange,
            }),
            selection ? h('span', { role: 'status', style: { fontSize: 11.5, color: 'var(--tbp-t3)' } }, hint ?? t('startModelHint')) : null),
          efforts.length > 0 ? h('div', { className: 'tbp-field' },
            h('label', { htmlFor: `${idPrefix}-effort` }, t('startEffortLabel')),
            h(SelectField, {
              id: `${idPrefix}-effort`,
              disabled,
              options: [{ value: '', label: defaultEffortLabel }, ...efforts.map(e => ({ value: e.id, label: e.name || e.id }))],
              value: effortValue,
              onChange: handleEffortChange,
            })) : null)
      })

      function StartRoleField({ value, onChange, disabled = false, idPrefix = 'tbp-sc' }) {
        const [roles, setRoles] = React.useState([])
        React.useEffect(() => {
          let alive = true
          void fetchRolesList().then(res => {
            if (alive && res.available) setRoles(res.items)
          })
          return () => { alive = false }
        }, [])
        if (roles.length === 0) return null
        const options = [
          { value: '', label: t('startRoleNone') },
          ...roles.map(r => ({ value: r.id, label: r.description ? `${r.name} · ${r.description.slice(0, 40)}` : r.name })),
        ]
        return h('div', { className: 'tbp-field' },
          h('label', { htmlFor: `${idPrefix}-role` }, t('startRoleLabel')),
          h(SelectField, {
            id: `${idPrefix}-role`,
            disabled,
            options,
            value: value || '',
            onChange: next => onChange?.(next || ''),
          }))
      }

      function StartChatModal({ task, state, capabilities, stayOnBoard = false, onClose, onStarted, showToast }) {
        const proj = state.projects.find(p => p.id === task.projectId)
        const identifier = `${proj?.key ?? 'TASK'}-${task.number}`
        const [mode, setMode] = React.useState('brief')
        const [modelSelection, setModelSelection] = React.useState(null)
        const [roleId, setRoleId] = React.useState('')
        const [prompt, setPrompt] = React.useState(() => buildDefaultBrief(state, task))
        const [skills, setSkills] = React.useState([])
        const [editingTpl, setEditingTpl] = React.useState(false)
        const promptRef = React.useRef(null)
        const [useWorktree, setUseWorktree] = React.useState(false)
        const [branchName, setBranchName] = React.useState('')
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)
        const hasCustomTemplate = Boolean(normalizeKickoffTemplate(state?.settings?.kickoffPromptTemplate))

        React.useEffect(() => {
          let alive = true
          void fetchAvailableSkills({ projectId: task.projectId, cwd: proj?.cwd || '' }).then(list => {
            if (alive) setSkills(list)
          })
          return () => { alive = false }
        }, [task.projectId, proj?.cwd])

        const specImageCount = React.useMemo(() => {
          const urls = new Set([
            ...extractTaskAssetUrls(prompt),
            ...extractTaskAssetUrls(task.description),
          ])
          return urls.size
        }, [prompt, task.description])

        const triggerPromptSlash = () => {
          const el = promptRef.current
          if (!el || busy) return
          const start = el.selectionStart ?? prompt.length
          const end = el.selectionEnd ?? prompt.length
          const needSpace = start > 0 && !/[\s\n]/.test(prompt[start - 1])
          const ins = needSpace ? ' /' : '/'
          const next = prompt.slice(0, start) + ins + prompt.slice(end)
          const nextPos = start + ins.length
          setPrompt(next)
          requestAnimationFrame(() => {
            el.focus()
            el.setSelectionRange(nextPos, nextPos)
            el.dispatchEvent(new Event('click', { bubbles: true }))
          })
        }

        const launch = async e => {
          e?.preventDefault?.()
          if (busy) return
          setBusy(true)
          setError(null)
          try {
            const res = await store.startSession({
              taskId: task.id,
              mode,
              lang: activeLang(),
              ...(modelSelection ? { modelSelection } : {}),
              ...(roleId ? { roleId } : {}),
              ...(mode === 'brief' && prompt.trim() ? { prompt: prompt.trim() } : {}),
              useWorktree: Boolean(capabilities?.worktrees && useWorktree),
              ...(useWorktree && branchName.trim() ? { branchName: branchName.trim() } : {}),
              ...(stayOnBoard ? { stayOnBoard: true } : {}),
            })
            if (res && res.ok === false) {
              setError(formatOpError ? formatOpError(res) : (res.message || t('opFailed')))
              setBusy(false)
              return
            }
            showToast(res?.imagesFallback ? t('sessionStartedTextFallback') : t('sessionStarted'))
            onStarted?.(res)
            onClose()
          } catch (err) {
            setError(formatOpError ? formatOpError(err) : String(err?.message ?? err))
            setBusy(false)
          }
        }

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: tf('startChatModalTitle', { id: identifier }),
          closeLabel: t('cancel'),
          className: 'tbp-modal tbp-modal-lg',
          contentClassName: 'tbp-modal-content',
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
            h(Button, { variant: 'primary', disabled: busy, onClick: launch }, busy ? t('startingChat') : t('startLaunch'))),
        }, h('form', { className: 'tbp-form', id: 'tbp-start-panel', onSubmit: launch },
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
          SegmentedTabs ? h(SegmentedTabs, {
            size: 'sm',
            label: tf('startChatModalTitle', { id: identifier }),
            value: mode,
            items: [
              { id: 'tbp-start-brief', panelId: 'tbp-start-panel', value: 'brief', label: t('startModeBrief') },
              { id: 'tbp-start-blank', panelId: 'tbp-start-panel', value: 'blank', label: t('startModeBlank') },
            ],
            onChange: setMode,
          }) : null,
          h(StartModelField, { selection: modelSelection, onChange: setModelSelection, disabled: busy }),
          h(StartRoleField, { value: roleId, onChange: setRoleId, disabled: busy, idPrefix: 'tbp-sc' }),
          mode === 'brief' ? h('div', { className: 'tbp-field' },
            h('div', { className: 'tbp-field-head' },
              h('label', { htmlFor: 'tbp-sc-prompt' }, t('startBriefLabel')),
              h('button', {
                type: 'button',
                className: `tbp-tpl-trigger${editingTpl ? ' is-open' : ''}`,
                disabled: busy,
                'aria-expanded': editingTpl,
                onClick: () => setEditingTpl(v => !v),
              },
              h(IconSlidersTwoOutlineRegular, { size: 12 }),
              h('span', null, editingTpl ? t('kickoffTplCloseBtn') : t('kickoffTplConfigBtn')),
              hasCustomTemplate ? h('span', { className: 'tbp-tpl-dot', 'aria-hidden': true }) : null)),
            editingTpl ? h(KickoffTemplateEditor, {
              state,
              task,
              projectId: task.projectId,
              cwd: proj?.cwd || '',
              skills,
              compact: true,
              disabled: busy,
              showToast,
              onSaved: nextTpl => {
                setPrompt(buildDefaultBrief(state, task, { template: nextTpl }))
                setEditingTpl(false)
              },
              onCancel: () => setEditingTpl(false),
            }) : null,
            h('div', { className: 'tbp-composer-box' },
              h(SkillComposerTextarea, {
                id: 'tbp-sc-prompt',
                textareaRef: promptRef,
                value: prompt,
                disabled: busy,
                placeholder: t('startBriefPlaceholder'),
                skills,
                minHeight: 112,
                maxHeight: 280,
                onChange: setPrompt,
                onSubmit: () => void launch(),
              }),
              h('div', { className: 'tbp-composer-bar' },
                h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                  skills.length > 0 ? h('button', {
                    type: 'button',
                    className: 'tbp-composer-slash-btn',
                    disabled: busy,
                    onMouseDown: e => e.preventDefault(),
                    onClick: triggerPromptSlash,
                  }, h(KeyHint, { keys: ['/'] }), t('skillsHint')) : null),
                h('span', { className: 'tbp-composer-hint' }, h(KeyHint, { keys: ['⌘', '↵'] })))),
            capabilities?.attachments && specImageCount > 0 ? h('div', { className: 'tbp-start-images-hint' },
              h(IconImageGlyph, { size: 13 }),
              h('span', null, specImageCount === 1 ? t('startImagesHintOne') : tf('startImagesHint', { n: specImageCount }))) : null) : null,
          capabilities?.worktrees ? h(React.Fragment, null,
            h('label', { className: 'tbp-switch-card' },
              h('div', { className: 'tbp-switch-copy' },
                h('strong', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                  h(IconBranchOutlineRegular, { size: 14 }), t('startWorktreeLabel'))),
              h(Switch, { checked: useWorktree, disabled: busy, onChange: setUseWorktree, label: t('startWorktreeLabel') })),
            useWorktree ? h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-sc-branch' }, t('startBranchLabel')),
              h(Input, {
                id: 'tbp-sc-branch',
                className: 'tbp-input',
                value: branchName,
                disabled: busy,
                placeholder: t('startBranchPlaceholder'),
                onChange: e => setBranchName(e.target.value),
              })) : null) : null))
      }

      function fuzzySkillMatch(needle, haystack) {
        if (!needle) return true
        let ni = 0
        for (let hi = 0; hi < haystack.length && ni < needle.length; hi += 1) {
          if (haystack[hi] === needle[ni]) ni += 1
        }
        return ni === needle.length
      }

      function SkillComposerTextarea({
        id,
        value,
        onChange,
        onSubmit,
        onPaste,
        placeholder,
        ariaLabel,
        disabled = false,
        modalAutoFocus = false,
        skills = [],
        minHeight = 112,
        maxHeight = 280,
        textareaRef: externalRef,
      }) {
        const innerRef = React.useRef(null)
        const areaRef = React.useRef(null)
        const menuRef = React.useRef(null)
        const ref = externalRef || innerRef
        const [slashState, setSlashState] = React.useState(null)
        const [activeIdx, setActiveIdx] = React.useState(0)
        const [menuPos, setMenuPos] = React.useState(null)

        const syncHeight = React.useCallback(() => {
          const el = ref.current
          if (!el) return
          el.style.height = 'auto'
          el.style.height = `${Math.min(maxHeight, Math.max(minHeight, el.scrollHeight))}px`
        }, [ref, minHeight, maxHeight])

        React.useEffect(() => { syncHeight() }, [value, syncHeight])

        const detectSlash = React.useCallback((text, caret) => {
          const pos = typeof caret === 'number' ? caret : text.length
          const before = text.slice(0, pos)
          const m = before.match(/(?:^|[\s\n])\/([a-zA-Z0-9_.-]*)$/)
          if (!m) {
            setSlashState(null)
            return
          }
          const query = m[1]
          const start = pos - query.length - 1
          setSlashState({ start, end: pos, query })
          setActiveIdx(0)
        }, [])

        const matches = React.useMemo(() => {
          if (!slashState) return []
          const q = slashState.query.toLowerCase()
          const scored = []
          for (const sk of skills) {
            const name = String(sk.name || '')
            const nl = name.toLowerCase()
            const desc = String(sk.description || '')
            const dl = desc.toLowerCase()
            const wl = String(sk.whenToUse || '').toLowerCase()
            if (!q) {
              scored.push({ sk, rank: 0 })
            } else if (nl.startsWith(q)) {
              scored.push({ sk, rank: 1 })
            } else if (nl.includes(q)) {
              scored.push({ sk, rank: 2 })
            } else if (fuzzySkillMatch(q, nl)) {
              scored.push({ sk, rank: 3 })
            } else if (dl.includes(q) || wl.includes(q)) {
              scored.push({ sk, rank: 4 })
            }
          }
          scored.sort((a, b) => (a.rank - b.rank) || a.sk.name.localeCompare(b.sk.name))
          return scored.slice(0, 80).map(x => x.sk)
        }, [slashState, skills])

        const insertSkill = React.useCallback(skill => {
          if (!slashState) return
          const inserted = `/${skill.name} `
          const next = value.slice(0, slashState.start) + inserted + value.slice(slashState.end)
          const nextPos = slashState.start + inserted.length
          setSlashState(null)
          onChange(next)
          requestAnimationFrame(() => {
            const el = ref.current
            if (el) {
              el.focus()
              el.setSelectionRange(nextPos, nextPos)
            }
          })
        }, [slashState, value, onChange, ref])

        const menuOpen = Boolean(slashState && skills.length > 0)

        React.useEffect(() => {
          if (!menuOpen) return
          menuRef.current?.querySelector('.tbp-skill-item.is-active')?.scrollIntoView?.({ block: 'nearest' })
        }, [menuOpen, activeIdx])

        React.useEffect(() => {
          if (!menuOpen || typeof window === 'undefined') {
            setMenuPos(null)
            return undefined
          }
          const updatePos = () => {
            const area = areaRef.current
            if (!area) return
            const rect = area.getBoundingClientRect()
            const vh = window.innerHeight || 720
            const vw = window.innerWidth || 1024
            const spaceBelow = vh - rect.bottom - 8
            const spaceAbove = rect.top - 8
            const openAbove = spaceBelow < 160 && spaceAbove > spaceBelow
            const maxMenuHeight = Math.max(96, Math.min(220, (openAbove ? spaceAbove : spaceBelow) - 4))
            const width = Math.max(180, Math.min(rect.width - 16, vw - 16))
            const left = Math.max(8, Math.min(rect.left + 8, vw - width - 8))
            const inModal = Boolean(area.closest?.('[role="dialog"], .tbp-modal'))
            setMenuPos(openAbove
              ? { inModal, style: { left, width, maxHeight: maxMenuHeight, bottom: Math.max(8, vh - rect.top + 4) } }
              : { inModal, style: { left, width, maxHeight: maxMenuHeight, top: Math.max(8, rect.bottom + 4) } })
          }
          updatePos()
          window.addEventListener('resize', updatePos)
          window.addEventListener('scroll', updatePos, true)
          return () => {
            window.removeEventListener('resize', updatePos)
            window.removeEventListener('scroll', updatePos, true)
          }
        }, [menuOpen, value])

        const skillMenu = menuOpen && menuPos ? h('div', {
          ref: menuRef,
          className: `tbp-skill-menu${menuPos.inModal ? ' is-in-modal' : ''}`,
          role: 'listbox',
          'aria-label': 'Skills',
          style: menuPos.style,
        },
        matches.length === 0
          ? h('div', { className: 'tbp-skill-empty' }, t('skillsEmpty'))
          : matches.map((sk, idx) => {
            const secondary = sk.modelInvocable === false
              ? (sk.description ? `${t('skillsUserOnly')} · ${sk.description}` : t('skillsUserOnly'))
              : sk.description
            return h('button', {
              key: sk.name,
              type: 'button',
              role: 'option',
              'aria-selected': idx === activeIdx,
              className: `tbp-skill-item${idx === activeIdx ? ' is-active' : ''}`,
              onMouseDown: e => { e.preventDefault(); insertSkill(sk) },
              onMouseEnter: () => setActiveIdx(idx),
            },
            h('span', { className: 'tbp-skill-name' }, `/${sk.name}`),
            secondary ? h('span', { className: 'tbp-skill-desc' }, secondary) : null)
          })) : null

        return h('div', { ref: areaRef, className: 'tbp-composer-area' },
          h('textarea', {
            ref,
            id,
            className: 'tbp-composer-input',
            style: { minHeight, maxHeight },
            value,
            disabled,
            'aria-label': ariaLabel || undefined,
            'data-modal-autofocus': modalAutoFocus || undefined,
            placeholder,
            onChange: e => {
              const next = e.target.value
              onChange(next)
              detectSlash(next, e.target.selectionStart)
            },
            onPaste,
            onClick: e => detectSlash(e.currentTarget.value, e.currentTarget.selectionStart),
            onKeyUp: e => {
              if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') {
                detectSlash(e.currentTarget.value, e.currentTarget.selectionStart)
              }
            },
            onKeyDown: e => {
              if (menuOpen && matches.length > 0 && !isComposingEvent(e)) {
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  setActiveIdx(i => (i + 1) % matches.length)
                  return
                }
                if (e.key === 'ArrowUp') {
                  e.preventDefault()
                  setActiveIdx(i => (i - 1 + matches.length) % matches.length)
                  return
                }
                if (e.key === 'Enter' || e.key === 'Tab') {
                  e.preventDefault()
                  insertSkill(matches[Math.min(activeIdx, matches.length - 1)])
                  return
                }
                if (e.key === 'Escape') {
                  e.preventDefault()
                  e.stopPropagation()
                  setSlashState(null)
                  return
                }
              }
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isComposingEvent(e)) {
                e.preventDefault()
                onSubmit?.()
              }
            },
            onBlur: () => {
              setTimeout(() => setSlashState(null), 150)
            },
          }),
          skillMenu && typeof ReactDOM?.createPortal === 'function' && typeof document !== 'undefined' && document.body
            ? ReactDOM.createPortal(skillMenu, document.body)
            : skillMenu)
      }

      function KickoffTemplateEditor({
        state,
        task = null,
        projectId = '',
        cwd = '',
        skills: externalSkills = null,
        compact = false,
        disabled = false,
        onSaved,
        onCancel,
        showToast,
      }) {
        useLocale()
        const lang = activeLang()
        const savedTemplate = normalizeKickoffTemplate(state?.settings?.kickoffPromptTemplate)
        const fallbackTemplate = defaultKickoffTemplate(lang)
        const [draft, setDraft] = React.useState(() => savedTemplate || fallbackTemplate)
        const syncedRef = React.useRef({ saved: savedTemplate, fallback: fallbackTemplate })
        const [localSkills, setLocalSkills] = React.useState([])
        const [moreVars, setMoreVars] = React.useState(false)
        const [previewOpen, setPreviewOpen] = React.useState(false)
        const [saving, setSaving] = React.useState(false)
        const [error, setError] = React.useState('')
        const taRef = React.useRef(null)
        const taId = React.useId()

        React.useEffect(() => {
          const prev = syncedRef.current
          if (prev.saved === savedTemplate && prev.fallback === fallbackTemplate) return
          const prevBaseline = prev.saved || prev.fallback
          syncedRef.current = { saved: savedTemplate, fallback: fallbackTemplate }
          setDraft(cur => (normalizeKickoffTemplate(cur) === prevBaseline ? (savedTemplate || fallbackTemplate) : cur))
        }, [savedTemplate, fallbackTemplate])

        React.useEffect(() => {
          if (Array.isArray(externalSkills)) return undefined
          let alive = true
          void fetchAvailableSkills({ projectId, cwd }).then(list => {
            if (alive) setLocalSkills(list)
          })
          return () => { alive = false }
        }, [externalSkills, projectId, cwd])

        const skills = Array.isArray(externalSkills) ? externalSkills : localSkills
        const normalizedDraft = normalizeKickoffTemplate(draft)
        const effectiveBaseline = savedTemplate || fallbackTemplate
        const isDirty = normalizedDraft !== effectiveBaseline
        const isCustom = Boolean(savedTemplate)
        const isBusy = disabled || saving

        const insertToken = token => {
          if (isBusy) return
          const el = taRef.current
          const start = el ? (el.selectionStart ?? draft.length) : draft.length
          const end = el ? (el.selectionEnd ?? draft.length) : draft.length
          const next = draft.slice(0, start) + token + draft.slice(end)
          const nextPos = start + token.length
          setDraft(next)
          requestAnimationFrame(() => {
            const cur = taRef.current
            if (cur) {
              cur.focus()
              cur.setSelectionRange(nextPos, nextPos)
            }
          })
        }

        const triggerSlash = () => {
          const el = taRef.current
          if (!el || isBusy) return
          const start = el.selectionStart ?? draft.length
          const end = el.selectionEnd ?? draft.length
          const needSpace = start > 0 && !/[\s\n]/.test(draft[start - 1])
          const ins = needSpace ? ' /' : '/'
          const next = draft.slice(0, start) + ins + draft.slice(end)
          const nextPos = start + ins.length
          setDraft(next)
          requestAnimationFrame(() => {
            el.focus()
            el.setSelectionRange(nextPos, nextPos)
            el.dispatchEvent(new Event('click', { bubbles: true }))
          })
        }

        const saveTemplate = async () => {
          if (isBusy || !isDirty) return
          const nextValue = !normalizedDraft || (!isCustom && normalizedDraft === fallbackTemplate)
            ? ''
            : normalizedDraft
          setSaving(true)
          setError('')
          try {
            await store.operate({ action: 'update_settings', kickoffPromptTemplate: nextValue })
            syncedRef.current = { saved: nextValue, fallback: fallbackTemplate }
            setDraft(nextValue || fallbackTemplate)
            showToast?.(nextValue ? t('kickoffTplSaved') : t('kickoffTplResetDone'))
            onSaved?.(nextValue)
          } catch (err) {
            setError(formatOpError ? formatOpError(err) : String(err?.message ?? err))
          } finally {
            setSaving(false)
          }
        }

        const [confirmResetOpen, setConfirmResetOpen] = React.useState(false)

        const resetTemplate = async () => {
          if (isBusy) return
          if (!isCustom) {
            setDraft(fallbackTemplate)
            setError('')
            return
          }
          setSaving(true)
          setError('')
          try {
            await store.operate({ action: 'update_settings', kickoffPromptTemplate: '' })
            syncedRef.current = { saved: '', fallback: fallbackTemplate }
            setDraft(fallbackTemplate)
            showToast?.(t('kickoffTplResetDone'))
            onSaved?.('')
          } catch (err) {
            setError(formatOpError ? formatOpError(err) : String(err?.message ?? err))
          } finally {
            setSaving(false)
          }
        }

        const requestResetTemplate = () => {
          if (isBusy) return
          if (draft !== fallbackTemplate) {
            setConfirmResetOpen(true)
            return
          }
          void resetTemplate()
        }

        const visibleVars = moreVars
          ? [...KICKOFF_PRIMARY_VARS, ...KICKOFF_EXTRA_VARS]
          : KICKOFF_PRIMARY_VARS

        const previewText = React.useMemo(
          () => (previewOpen ? buildKickoffPreview(state, draft, task) : ''),
          [previewOpen, state, draft, task],
        )

        return h('div', { className: `tbp-tpl-card${compact ? ' is-compact' : ''}` },
          h('div', { className: 'tbp-tpl-head' },
            h('div', { className: 'tbp-tpl-head-row' },
              h('strong', null, t('kickoffTplTitle')),
              h('span', { className: `tbp-tpl-badge${isCustom ? ' is-custom' : ''}` },
                isCustom ? t('kickoffTplCustomBadge') : t('kickoffTplDefaultBadge'))),
            !compact ? h('span', { className: 'tbp-tpl-sub' }, t('kickoffTplHint')) : null),
          h('div', { className: 'tbp-tpl-vars', role: 'group', 'aria-label': t('kickoffTplVarsLabel') },
            visibleVars.map(varKey => wrapTip(`{{${varKey}}}`, h('button', {
              key: varKey,
              type: 'button',
              className: 'tbp-tpl-var-chip',
              disabled: isBusy,
              onMouseDown: e => e.preventDefault(),
              onClick: () => insertToken(`{{${varKey}}}`),
            }, t(`tplVar_${varKey}`)))),
            h('button', {
              type: 'button',
              className: 'tbp-tpl-var-chip is-toggle',
              disabled: isBusy,
              onClick: () => setMoreVars(v => !v),
            }, moreVars ? t('kickoffTplLessVars') : `+ ${t('kickoffTplMoreVars')}`)),
          h('div', { className: 'tbp-composer-box' },
            h(SkillComposerTextarea, {
              id: taId,
              textareaRef: taRef,
              value: draft,
              disabled: isBusy,
              ariaLabel: t('kickoffTplTitle'),
              placeholder: t('kickoffTplPlaceholder'),
              skills,
              minHeight: compact ? 104 : 132,
              maxHeight: compact ? 220 : 300,
              onChange: setDraft,
              onSubmit: () => void saveTemplate(),
            }),
            h('div', { className: 'tbp-composer-bar' },
              h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                skills.length > 0 ? h('button', {
                  type: 'button',
                  className: 'tbp-composer-slash-btn',
                  disabled: isBusy,
                  onMouseDown: e => e.preventDefault(),
                  onClick: triggerSlash,
                }, h(KeyHint, { keys: ['/'] }), t('skillsHint')) : null),
              h('span', { className: 'tbp-composer-hint' }, h(KeyHint, { keys: ['⌘', '↵'] })))),
          h('span', { className: 'tbp-tpl-hint' }, t('kickoffTplCondHint')),
          previewOpen ? h('pre', { className: 'tbp-tpl-preview' }, previewText) : null,
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
          h('div', { className: 'tbp-tpl-foot' },
            h('button', {
              type: 'button',
              className: 'tbp-tpl-preview-btn',
              disabled: isBusy,
              'aria-expanded': previewOpen,
              onClick: () => setPreviewOpen(v => !v),
            }, previewOpen ? t('kickoffTplPreviewHide') : t('kickoffTplPreviewShow')),
            h('div', { className: 'tbp-tpl-acts' },
              (isCustom || isDirty) ? h(Button, {
                type: 'button',
                size: 'sm',
                variant: 'outline',
                disabled: isBusy,
                onClick: requestResetTemplate,
              }, t('kickoffTplReset')) : null,
              onCancel ? h(Button, {
                type: 'button',
                size: 'sm',
                variant: 'outline',
                disabled: isBusy,
                onClick: onCancel,
              }, t('cancel')) : null,
              h(Button, {
                type: 'button',
                size: 'sm',
                variant: 'primary',
                disabled: isBusy || !isDirty,
                onClick: () => void saveTemplate(),
              }, compact ? t('kickoffTplSaveApply') : t('kickoffTplSave')))),
          confirmResetOpen ? h(Modal, {
            open: true,
            tone: 'warning',
            title: t('kickoffResetModalTitle'),
            description: t('kickoffResetModalDesc'),
            closeLabel: t('cancel'),
            className: 'tbp-modal tbp-modal-lg',
            contentClassName: 'tbp-modal-content',
            onClose: () => { if (!isBusy) setConfirmResetOpen(false) },
            footer: h(React.Fragment, null,
              h(Button, { variant: 'outline', disabled: isBusy, onClick: () => setConfirmResetOpen(false) }, t('cancel')),
              h(Button, {
                variant: 'primary',
                className: 'tbp-danger-fill',
                disabled: isBusy,
                onClick: async () => {
                  setConfirmResetOpen(false)
                  await resetTemplate()
                },
              }, t('kickoffResetConfirm'))),
          }, renderNativeDiff([{ path: t('kickoffTplTitle'), oldText: draft, newText: fallbackTemplate }], 16)) : null)
      }

      function TaskComposerModal({
        state,
        capabilities,
        initial,
        sessionId = '',
        cwd = '',
        activeTask = null,
        allowNote = false,
        messageId = '',
        onClose,
        onCreated,
        onPreviewImage,
        showToast,
      }) {
        const projects = state?.projects ?? []
        const matchedProject = React.useMemo(() => {
          if (!cwd) return null
          return projects.find(p => p.cwd === cwd)
            ?? projects.find(p => p.cwd && cwd.startsWith(`${p.cwd}/`))
            ?? null
        }, [projects, cwd])
        const hasAutoWorkspace = Boolean(cwd && !matchedProject)
        const defaultProjectId = initial?.projectId ?? (matchedProject ? matchedProject.id : (cwd ? '' : (projects[0]?.id ?? '')))
        const openTasks = React.useMemo(() => (allowNote ? api.openTasksOf(state) : []), [allowNote, state])
        const noteChoices = React.useMemo(() => {
          if (!allowNote) return []
          return activeTask && !openTasks.some(tk => tk.id === activeTask.id) ? [activeTask, ...openTasks] : openTasks
        }, [allowNote, activeTask, openTasks])
        const stageById = React.useMemo(() => new Map((state?.stages ?? []).map(s => [s.id, s])), [state])

        const deriveTitleFromDesc = text => {
          for (const rawLine of String(text ?? '').split(/[\r\n]+/)) {
            const line = rawLine.trim()
            if (!line || /^!\[[^\]]*\]\([^)]+\)$/.test(line)) continue
            return line.replace(/^[#>*\-\d.\s]+/, '').slice(0, 200)
          }
          return ''
        }

        const initTitle = typeof initial?.title === 'string' ? initial.title : ''
        const initDesc = typeof initial?.description === 'string' ? initial.description : ''
        const [mode, setMode] = React.useState(() => (allowNote && activeTask ? 'note' : 'create'))
        const [projectId, setProjectId] = React.useState(defaultProjectId)
        const projectTouched = React.useRef(false)
        const availStages = React.useMemo(() => stagesForProject(state, projectId), [state, projectId])
        const defaultStageId = React.useMemo(() => {
          if (initial?.statusId && availStages.some(s => s.id === initial.statusId)) return initial.statusId
          return availStages.find(s => s.category === 'unstarted')?.id ?? availStages[0]?.id ?? ''
        }, [availStages, initial])
        const [statusId, setStatusId] = React.useState(defaultStageId)
        const [title, setTitle] = React.useState(() => initTitle || deriveTitleFromDesc(initDesc))
        const [description, setDescription] = React.useState(initDesc)
        const manualTitle = React.useRef(Boolean(initTitle.trim() && initTitle.trim() !== deriveTitleFromDesc(initDesc)))
        const composerRef = React.useRef(null)
        const noteComposerRef = React.useRef(null)
        const imageInputRef = React.useRef(null)
        const [priority, setPriority] = React.useState(initial?.priority ?? 'none')
        const [dueAt, setDueAt] = React.useState('')
        const [labelIds, setLabelIds] = React.useState(initial?.labelIds ?? [])
        const [bind, setBind] = React.useState(() => Boolean(sessionId) && !activeTask)
        const bindTouched = React.useRef(false)
        const [targetId, setTargetId] = React.useState(() => activeTask?.id ?? noteChoices[0]?.id ?? '')
        const [note, setNote] = React.useState(initDesc)
        const [loadingMsg, setLoadingMsg] = React.useState(Boolean(allowNote && !initDesc && sessionId && messageId))
        const [skills, setSkills] = React.useState([])
        const [uploadingImg, setUploadingImg] = React.useState(false)
        const [genTitleBusy, setGenTitleBusy] = React.useState(false)
        const genTitleCtrlRef = React.useRef(null)
        const aiTitleRef = React.useRef('')
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)
        const canUploadImage = Boolean(capabilities?.attachments)
        const canGenerateTitle = Boolean(capabilities?.generateTitle)

        const selectedProject = React.useMemo(() => projects.find(p => p.id === projectId) ?? null, [projects, projectId])
        const availLabels = React.useMemo(() => {
          if (!state) return []
          if (!projectId) return state.labels.filter(l => l.projectId === null)
          return labelsForProject(state, projectId)
        }, [state, projectId])
        const attachedImages = React.useMemo(() => extractTaskAssetUrls(description), [description])
        const attachedNoteImages = React.useMemo(() => extractTaskAssetUrls(note), [note])

        React.useEffect(() => {
          if (!projectTouched.current && defaultProjectId && !projectId) setProjectId(defaultProjectId)
        }, [defaultProjectId, projectId])

        React.useEffect(() => {
          if (!bindTouched.current && sessionId) setBind(!activeTask)
        }, [sessionId, activeTask])

        React.useEffect(() => {
          if (allowNote && !targetId && noteChoices[0]?.id) setTargetId(noteChoices[0].id)
        }, [allowNote, targetId, noteChoices])

        React.useEffect(() => {
          if (!allowNote || initDesc || !sessionId || !messageId) return undefined
          let cancelled = false
          setLoadingMsg(true)
          void store.fetchMessageText(sessionId, messageId).then(bodyText => {
            if (cancelled) return
            setLoadingMsg(false)
            if (!bodyText) return
            const trimmed = bodyText.slice(0, 1600)
            const derived = deriveTitleFromDesc(trimmed)
            setDescription(prev => prev || trimmed)
            setTitle(prev => prev || derived)
            setNote(prev => prev || trimmed)
          })
          return () => { cancelled = true }
        }, [allowNote, initDesc, sessionId, messageId])

        React.useEffect(() => {
          let alive = true
          void fetchAvailableSkills({
            projectId,
            cwd: selectedProject?.cwd || cwd || '',
            sessionId: sessionId || '',
          }).then(list => {
            if (alive) setSkills(list)
          })
          return () => { alive = false }
        }, [projectId, selectedProject?.cwd, cwd, sessionId])

        React.useEffect(() => {
          if (!availStages.some(s => s.id === statusId)) {
            setStatusId(availStages.find(s => s.category === 'unstarted')?.id ?? availStages[0]?.id ?? '')
          }
        }, [availStages, statusId])

        React.useEffect(() => {
          const valid = new Set(availLabels.map(l => l.id))
          setLabelIds(prev => (prev.every(id => valid.has(id)) ? prev : prev.filter(id => valid.has(id))))
        }, [availLabels])

        const toggleLabel = id => setLabelIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))

        const abortTitleGen = React.useCallback(() => {
          const prev = genTitleCtrlRef.current
          if (prev) {
            genTitleCtrlRef.current = null
            try { prev.abort() } catch {}
          }
          setGenTitleBusy(false)
        }, [])

        React.useEffect(() => () => abortTitleGen(), [abortTitleGen])

        React.useEffect(() => {
          if (mode !== 'create') abortTitleGen()
        }, [mode, abortTitleGen])

        const hasDescText = React.useMemo(
          () => String(description ?? '').replace(/!\[[^\]]*\]\([^)]+\)/g, ' ').trim().length > 0,
          [description],
        )

        const handleGenerateTitle = async () => {
          if (genTitleBusy) {
            abortTitleGen()
            return
          }
          if (!canGenerateTitle || busy || loadingMsg || !hasDescText) return
          const ac = new AbortController()
          genTitleCtrlRef.current = ac
          setGenTitleBusy(true)
          setError(null)
          try {
            const currentTrimmed = title.trim()
            const previousTitle = aiTitleRef.current && aiTitleRef.current === currentTrimmed
              ? aiTitleRef.current
              : ''
            const res = await generateTaskTitleRequest({
              description,
              projectId,
              sessionId,
              lang: activeLang(),
              previousTitle,
              signal: ac.signal,
            })
            if (ac.signal.aborted || genTitleCtrlRef.current !== ac) return
            const nextTitle = res.title.trim()
            if (nextTitle) {
              manualTitle.current = true
              aiTitleRef.current = nextTitle
              setTitle(nextTitle)
            }
          } catch (err) {
            if (ac.signal.aborted || err?.name === 'AbortError' || genTitleCtrlRef.current !== ac) return
            setError(formatOpError(err, t) || t('genTitleFailed'))
          } finally {
            if (genTitleCtrlRef.current === ac) {
              genTitleCtrlRef.current = null
              setGenTitleBusy(false)
            }
          }
        }

        const effectiveTitle = title.trim() || deriveTitleFromDesc(description)

        const uploadComposerImages = async (files, targetMode = mode) => {
          if (!canUploadImage || !files || files.length === 0 || busy) return
          setUploadingImg(true)
          try {
            const snippets = []
            for (const file of files) {
              try {
                const asset = await uploadTaskImage(file)
                const alt = String(asset.alt || asset.name || '').replace(/[[\]]/g, '')
                snippets.push(`![${alt}](${asset.url})`)
              } catch (err) {
                const msg = `${t('composerImageFailed')}: ${err?.message || String(err)}`
                if (showToast) showToast(msg, 'error')
                else setError(msg)
              }
            }
            if (snippets.length > 0) {
              const block = snippets.join('\n\n')
              if (targetMode === 'note') {
                setNote(prev => (prev.trim() ? `${prev.trimEnd()}\n\n${block}` : block))
              } else {
                setDescription(prev => {
                  const next = prev.trim() ? `${prev.trimEnd()}\n\n${block}` : block
                  if (!manualTitle.current) setTitle(deriveTitleFromDesc(next))
                  return next
                })
              }
            }
          } finally {
            setUploadingImg(false)
          }
        }

        const removeAttachedImage = (url, targetMode = 'create') => {
          const escaped = url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
          const re = new RegExp(`!\\[[^\\]]*\\]\\(${escaped}\\)\\s*`, 'g')
          if (targetMode === 'note') {
            setNote(prev => prev.replace(re, '').replace(/\n{3,}/g, '\n\n').trim())
            return
          }
          setDescription(prev => {
            const next = prev.replace(re, '').replace(/\n{3,}/g, '\n\n').trim()
            if (!manualTitle.current) setTitle(deriveTitleFromDesc(next))
            return next
          })
        }

        const triggerSlashButton = () => {
          const el = composerRef.current
          if (!el || busy) return
          const start = el.selectionStart ?? description.length
          const end = el.selectionEnd ?? description.length
          const needSpace = start > 0 && !/[\s\n]/.test(description[start - 1])
          const ins = needSpace ? ' /' : '/'
          const next = description.slice(0, start) + ins + description.slice(end)
          const nextPos = start + ins.length
          setDescription(next)
          if (!manualTitle.current) setTitle(deriveTitleFromDesc(next))
          requestAnimationFrame(() => {
            el.focus()
            el.setSelectionRange(nextPos, nextPos)
            el.dispatchEvent(new Event('click', { bubbles: true }))
          })
        }

        const submit = async e => {
          e?.preventDefault?.()
          if (busy || loadingMsg || genTitleBusy) return
          if (mode === 'create') {
            if (!effectiveTitle) return
            setBusy(true)
            setError(null)
            const res = await execOp({
              action: 'create_task',
              title: effectiveTitle,
              description,
              ...(projectId ? { projectId } : (cwd ? { cwd } : {})),
              ...(statusId ? { statusId } : {}),
              priority,
              dueAt: dueAt || null,
              labelIds,
              ...(bind && sessionId ? { sessionId, linkCurrentSession: true } : {}),
            })
            setBusy(false)
            if (!res.ok) {
              setError(res.message)
              return
            }
            const idText = res.data?.result?.identifier ?? res.data?.identifier ?? ''
            showToast?.(idText ? tf('taskCreated', { id: idText }) : t('saved'))
            onCreated?.(res.data?.result?.task?.id ?? res.data?.task?.id ?? null)
            onClose()
            return
          }
          const body = note.trim()
          if (!targetId) { setError(t('reqTask')); return }
          if (!body) { setError(t('reqNote')); return }
          setBusy(true)
          setError(null)
          const res = await execOp({
            action: 'add_note',
            taskId: targetId,
            body,
            author: 'user',
            ...(sessionId ? { sessionId } : {}),
          })
          setBusy(false)
          if (!res.ok) {
            setError(res.message)
            return
          }
          showToast?.(t('noteSaved'))
          onClose()
        }

        const projectOptions = [
          ...(hasAutoWorkspace ? [{ value: '', label: t('fPrjAuto'), icon: h('span', { className: 'tbp-dot is-global' }) }] : []),
          ...projects.map(p => ({
            value: p.id,
            label: `${displayProjectName(p.name)} (${p.key})`,
            icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
          })),
        ]
        const canSubmit = mode === 'create'
          ? Boolean(effectiveTitle && !genTitleBusy)
          : Boolean(targetId && note.trim())
        const genTitleTipText = genTitleBusy
          ? t('genTitleCancelTip')
          : !hasDescText
            ? t('genTitleEmptyTip')
            : (aiTitleRef.current && aiTitleRef.current === title.trim() ? t('genTitleRegenTip') : t('genTitleTip'))

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: allowNote ? t('modalTitle') : t('createTaskTitle'),
          closeLabel: t('cancel'),
          className: 'tbp-modal tbp-modal-lg',
          contentClassName: 'tbp-modal-content',
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
            h(Button, { variant: 'primary', disabled: busy || loadingMsg || !canSubmit, onClick: submit }, busy ? t('saving') : (mode === 'create' ? t('create') : t('saveNote')))),
        }, h('form', { id: 'tbp-action-panel', className: 'tbp-form', onSubmit: submit },
          canUploadImage ? h('input', {
            ref: imageInputRef,
            type: 'file',
            accept: 'image/png,image/jpeg,image/webp,image/gif',
            multiple: true,
            style: { display: 'none' },
            onChange: e => {
              const files = Array.from(e.target.files ?? [])
              e.target.value = ''
              if (files.length > 0) void uploadComposerImages(files, mode)
            },
          }) : null,
          allowNote && SegmentedTabs ? h(SegmentedTabs, {
            size: 'sm',
            label: t('modalTitle'),
            value: mode,
            items: [
              { id: 'tbp-mode-create', panelId: 'tbp-action-panel', value: 'create', label: t('mCreate') },
              { id: 'tbp-mode-note', panelId: 'tbp-action-panel', value: 'note', label: t('mNote') },
            ],
            onChange: next => { setMode(next); setError(null) },
          }) : null,
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
          loadingMsg ? h('p', { className: 'tbp-composer-loading' }, t('loadingMsg')) : null,
          mode === 'create' ? h(React.Fragment, null,
            h('div', {
              className: 'tbp-composer-box',
              onDragOver: e => { if (canUploadImage && e.dataTransfer?.types?.includes?.('Files')) e.preventDefault() },
              onDrop: e => {
                if (!canUploadImage) return
                const imgs = extractClipboardImageFiles(e.dataTransfer)
                if (imgs.length > 0) {
                  e.preventDefault()
                  void uploadComposerImages(imgs, 'create')
                }
              },
            },
              h('div', { className: 'tbp-composer-title-row' },
                h('input', {
                  id: 'tbp-nt-title',
                  type: 'text',
                  className: 'tbp-composer-title',
                  value: title,
                  disabled: busy,
                  placeholder: t('titleOptionalPh'),
                  'aria-label': t('titlePlaceholder'),
                  onChange: e => {
                    const value = e.target.value
                    if (genTitleBusy) abortTitleGen()
                    manualTitle.current = Boolean(value.trim())
                    aiTitleRef.current = ''
                    setTitle(value)
                  },
                  onKeyDown: e => {
                    if (e.key === 'Enter' && !isComposingEvent(e)) {
                      e.preventDefault()
                      if (e.metaKey || e.ctrlKey) void submit()
                      else composerRef.current?.focus()
                    }
                  },
                }),
                canGenerateTitle ? wrapTip(genTitleTipText, h('span', { className: 'tbp-composer-ai-wrap' },
                  h('button', {
                    type: 'button',
                    className: `tbp-composer-ai-btn${genTitleBusy ? ' is-busy' : ''}`,
                    disabled: busy || loadingMsg || (!genTitleBusy && !hasDescText),
                    'aria-busy': genTitleBusy || undefined,
                    'aria-label': genTitleTipText,
                    onClick: () => void handleGenerateTitle(),
                  },
                  IconSparkleRegular ? h(IconSparkleRegular, { size: 13, 'aria-hidden': true }) : null,
                  genTitleBusy
                    ? (TextShimmer ? h(TextShimmer, null, t('genTitleBusy')) : h('span', null, t('genTitleBusy')))
                    : h('span', null, t('genTitleBtn')))), 'bottom') : null),
              h(SkillComposerTextarea, {
                id: 'tbp-nt-desc',
                textareaRef: composerRef,
                value: description,
                disabled: busy,
                modalAutoFocus: mode === 'create',
                placeholder: t('composerPlaceholder'),
                skills,
                onChange: value => {
                  setDescription(value)
                  if (!manualTitle.current) setTitle(deriveTitleFromDesc(value))
                },
                onPaste: e => {
                  if (!canUploadImage) return
                  const imgs = extractClipboardImageFiles(e.clipboardData)
                  if (imgs.length > 0) {
                    e.preventDefault()
                    void uploadComposerImages(imgs)
                  }
                },
                onSubmit: () => void submit(),
              }),
              attachedImages.length > 0 ? h('div', { className: 'tbp-composer-imgs' },
                attachedImages.map(url => h('div', { key: url, className: 'tbp-composer-thumb' },
                  h('button', {
                    type: 'button',
                    className: 'tbp-composer-thumb-img',
                    onClick: () => onPreviewImage?.({ src: url, alt: '' }),
                  }, h('img', { src: url, alt: '' })),
                  h('button', {
                    type: 'button',
                    className: 'tbp-composer-thumb-del',
                    'aria-label': t('composerRemoveImage'),
                    onClick: () => removeAttachedImage(url),
                  }, h(IconCloseOutlineRegular, { size: 10 }))))) : null,
              h('div', { className: 'tbp-composer-bar' },
                h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                  skills.length > 0 ? h('button', {
                    type: 'button',
                    className: 'tbp-composer-slash-btn',
                    disabled: busy,
                    onMouseDown: e => e.preventDefault(),
                    onClick: triggerSlashButton,
                  }, h(KeyHint, { keys: ['/'] }), t('skillsHint')) : null,
                  canUploadImage ? h('button', {
                    type: 'button',
                    className: 'tbp-composer-slash-btn',
                    disabled: busy || uploadingImg,
                    onMouseDown: e => e.preventDefault(),
                    onClick: () => imageInputRef.current?.click(),
                  }, h(IconImageGlyph, { size: 13 }), uploadingImg ? t('composerUploadingImage') : t('composerAttachImage')) : null),
                h('span', { className: 'tbp-composer-hint' }, h(KeyHint, { keys: ['⌘', '↵'] })))),
            h('div', { className: 'tbp-form-grid tbp-create-fields' },
              projectOptions.length > 0 ? h('div', { className: 'tbp-field' },
                h('label', { htmlFor: 'tbp-nt-proj' }, t('propProject')),
                h(SelectField, {
                  id: 'tbp-nt-proj',
                  value: projectId,
                  disabled: busy,
                  options: projectOptions,
                  onChange: val => { projectTouched.current = true; setProjectId(val) },
                })) : null,
              availStages.length > 0 ? h('div', { className: 'tbp-field' },
                h('label', { htmlFor: 'tbp-nt-stage' }, t('propStage')),
                h(SelectField, {
                  id: 'tbp-nt-stage',
                  value: statusId,
                  disabled: busy,
                  options: availStages.map(s => ({
                    value: s.id,
                    label: displayStageName(s.name),
                    icon: h(StageIcon, { category: s.category, color: s.color, size: 13 }),
                  })),
                  onChange: setStatusId,
                })) : null,
              h('div', { className: 'tbp-field' },
                h('label', { htmlFor: 'tbp-nt-prio' }, t('propPriority')),
                h(SelectField, {
                  id: 'tbp-nt-prio',
                  value: priority,
                  disabled: busy,
                  options: PRIORITY_ORDER.map(p => ({
                    value: p,
                    label: t(`prio_${p}`),
                    icon: h(PriorityIcon, { priority: p, size: 12 }),
                  })),
                  onChange: setPriority,
                })),
              h('div', { className: 'tbp-field' },
                h('label', { htmlFor: 'tbp-nt-due' }, t('propDue')),
                h('div', { className: 'tbp-due-row' },
                  h('input', {
                    id: 'tbp-nt-due',
                    type: 'date',
                    className: 'tbp-date-input',
                    'data-empty': dueAt ? undefined : 'true',
                    value: dueAt,
                    disabled: busy,
                    onChange: e => setDueAt(e.target.value),
                  }),
                  dueAt ? wrapTip(t('clearDue'), h('button', {
                    type: 'button', className: 'tbp-btn', 'data-ghost': 'true', disabled: busy, 'aria-label': t('clearDue'),
                    onClick: () => setDueAt(''),
                  }, h(IconCloseOutlineRegular, { size: 12 }))) : null))),
            availLabels.length > 0 ? h('div', { className: 'tbp-field' },
              h('span', { className: 'tbp-field-label' }, t('propLabels')),
              h('div', { className: 'tbp-labels-grid' },
                availLabels.map(lbl => h('button', {
                  key: lbl.id,
                  type: 'button',
                  className: 'tbp-label-toggle',
                  style: { '--lbl-c': lbl.color },
                  'aria-pressed': labelIds.includes(lbl.id),
                  disabled: busy,
                  onClick: () => toggleLabel(lbl.id),
                }, h('span', { className: 'tbp-label-dot' }), lbl.name)))) : null,
            sessionId ? h('div', { className: 'tbp-bind-row' },
              Checkbox
                ? h(Checkbox, { checked: bind, disabled: busy, label: t('genBindThis'), onChange: v => { bindTouched.current = true; setBind(v) } })
                : h('label', { className: 'tbp-bind-fallback' }, h('input', { type: 'checkbox', checked: bind, disabled: busy, onChange: e => { bindTouched.current = true; setBind(e.target.checked) } }), t('genBindThis')),
              activeTask && bind ? h('p', { className: 'tbp-bind-hint' }, tf('bindReplaceHint', { id: api.taskIdent(state, activeTask) })) : null) : null)
            : h(React.Fragment, null,
              noteChoices.length === 0 ? h('p', { className: 'tbp-composer-loading' }, t('noTasks'))
                : h('div', { className: 'tbp-field' },
                  h('label', { htmlFor: 'tbp-ta-task' }, t('fTask')),
                  h(SelectField, {
                    id: 'tbp-ta-task',
                    value: targetId,
                    disabled: busy,
                    options: noteChoices.map(tk => {
                      const st = stageById.get(tk.statusId)
                      return {
                        value: tk.id,
                        label: `${api.taskIdent(state, tk)} · ${tk.title}`,
                        icon: st ? h(StageIcon, { category: st.category, color: st.color, size: 13 }) : undefined,
                      }
                    }),
                    onChange: setTargetId,
                  })),
              h('div', { className: 'tbp-field' },
                h('label', { htmlFor: 'tbp-ta-note' }, t('fNote')),
                h('div', {
                  className: 'tbp-composer-box',
                  onDragOver: e => { if (canUploadImage && e.dataTransfer?.types?.includes?.('Files')) e.preventDefault() },
                  onDrop: e => {
                    if (!canUploadImage) return
                    const imgs = extractClipboardImageFiles(e.dataTransfer)
                    if (imgs.length > 0) {
                      e.preventDefault()
                      void uploadComposerImages(imgs, 'note')
                    }
                  },
                },
                  h('textarea', {
                    ref: noteComposerRef,
                    id: 'tbp-ta-note',
                    className: 'tbp-composer-input',
                    value: note,
                    disabled: busy,
                    'data-modal-autofocus': mode === 'note' ? true : undefined,
                    onChange: e => setNote(e.target.value),
                    onPaste: e => {
                      if (!canUploadImage) return
                      const imgs = extractClipboardImageFiles(e.clipboardData)
                      if (imgs.length > 0) {
                        e.preventDefault()
                        void uploadComposerImages(imgs, 'note')
                      }
                    },
                    onKeyDown: e => {
                      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !isComposingEvent(e)) {
                        e.preventDefault()
                        void submit()
                      }
                    },
                  }),
                  attachedNoteImages.length > 0 ? h('div', { className: 'tbp-composer-imgs' },
                    attachedNoteImages.map(url => h('div', { key: url, className: 'tbp-composer-thumb' },
                      h('button', {
                        type: 'button',
                        className: 'tbp-composer-thumb-img',
                        onClick: () => onPreviewImage?.({ src: url, alt: '' }),
                      }, h('img', { src: url, alt: '' })),
                      h('button', {
                        type: 'button',
                        className: 'tbp-composer-thumb-del',
                        'aria-label': t('composerRemoveImage'),
                        onClick: () => removeAttachedImage(url, 'note'),
                      }, h(IconCloseOutlineRegular, { size: 10 }))))) : null,
                  h('div', { className: 'tbp-composer-bar' },
                    h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                      canUploadImage ? h('button', {
                        type: 'button',
                        className: 'tbp-composer-slash-btn',
                        disabled: busy || uploadingImg,
                        onMouseDown: e => e.preventDefault(),
                        onClick: () => imageInputRef.current?.click(),
                      }, h(IconImageGlyph, { size: 13 }), uploadingImg ? t('composerUploadingImage') : t('composerAttachImage')) : null),
                    h('span', { className: 'tbp-composer-hint' }, h(KeyHint, { keys: ['⌘', '↵'] }))))))))
      }

      function NewTaskModal(props) {
        return h(TaskComposerModal, props)
      }

      function ProjectPolicyFields({ staleGate, onChangeStaleGate, requiredEvidences, onChangeRequiredEvidences, disabled, idPrefix }) {
        const [customSlug, setCustomSlug] = React.useState('')
        const [slugError, setSlugError] = React.useState(null)
        const list = Array.isArray(requiredEvidences) ? requiredEvidences : []
        const customActive = list.filter(item => !PRESET_EVIDENCE_KINDS.includes(item))

        const toggleEvidence = slug => {
          if (disabled) return
          setSlugError(null)
          if (list.includes(slug)) {
            onChangeRequiredEvidences(list.filter(item => item !== slug))
            return
          }
          if (list.length >= MAX_REQUIRED_EVIDENCES) return
          onChangeRequiredEvidences([...list, slug])
        }

        const addCustomEvidence = () => {
          if (disabled) return
          const slug = customSlug.trim().toLowerCase()
          if (!slug) return
          if (!EVIDENCE_KIND_RE.test(slug)) {
            setSlugError(t('customEvidenceInvalid'))
            return
          }
          if (list.includes(slug)) {
            setCustomSlug('')
            setSlugError(null)
            return
          }
          if (list.length >= MAX_REQUIRED_EVIDENCES) return
          onChangeRequiredEvidences([...list, slug])
          setCustomSlug('')
          setSlugError(null)
        }

        const gateItems = STALE_GATES.map(mode => ({
          id: `${idPrefix}-sg-${mode}`,
          panelId: `${idPrefix}-sg-panel`,
          value: mode,
          label: t(`staleGate_${mode}`),
        }))

        return h('div', { className: 'tbp-policy-box', id: `${idPrefix}-sg-panel` },
          h('div', { className: 'tbp-field' },
            h('span', { className: 'tbp-field-label' }, t('staleGateLabel')),
            SegmentedControl
              ? h(SegmentedControl, {
                id: `${idPrefix}-stale-gate`,
                label: t('staleGateLabel'),
                value: STALE_GATES.includes(staleGate) ? staleGate : 'block',
                disabled,
                options: STALE_GATES.map(mode => ({ value: mode, label: t(`staleGate_${mode}`) })),
                onChange: val => { if (!disabled) onChangeStaleGate(val) },
              })
              : SegmentedTabs
                ? h(SegmentedTabs, {
                  size: 'sm',
                  label: t('staleGateLabel'),
                  value: STALE_GATES.includes(staleGate) ? staleGate : 'block',
                  items: gateItems,
                  onChange: val => { if (!disabled) onChangeStaleGate(val) },
                })
                : h('div', { className: 'tbp-policy-chips' },
                  STALE_GATES.map(mode => h(FilterChip, {
                    key: mode,
                    disabled,
                    active: staleGate === mode,
                    onClick: () => onChangeStaleGate(mode),
                  }, t(`staleGate_${mode}`)))),
            h('span', { className: 'tbp-policy-hint' }, t('staleGateHint'))),
          h('div', { className: 'tbp-field' },
            h('span', { className: 'tbp-field-label' }, t('requiredEvidencesLabel')),
            h('div', { className: 'tbp-policy-chips' },
              PRESET_EVIDENCE_KINDS.map(kind => {
                const active = list.includes(kind)
                return h(FilterChip, {
                  key: kind,
                  className: 'tbp-ev-chip',
                  disabled: disabled || (!active && list.length >= MAX_REQUIRED_EVIDENCES),
                  active,
                  onClick: () => toggleEvidence(kind),
                }, kind)
              }),
              customActive.map(kind => h(FilterChip, {
                key: kind,
                className: 'tbp-ev-chip',
                disabled,
                active: true,
                onClick: () => toggleEvidence(kind),
              }, kind, h(IconCloseOutlineRegular, { size: 10 })))),
            h('div', { className: 'tbp-inline-add' },
              h(Input, {
                id: `${idPrefix}-custom-ev`,
                className: 'tbp-input',
                value: customSlug,
                disabled: disabled || list.length >= MAX_REQUIRED_EVIDENCES,
                placeholder: t('customEvidencePh'),
                'aria-label': t('customEvidencePh'),
                onChange: e => { setCustomSlug(e.target.value); if (slugError) setSlugError(null) },
                onKeyDown: e => {
                  if (isComposingEvent(e)) return
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    addCustomEvidence()
                  } else if (e.key === 'Escape' && customSlug) {
                    e.preventDefault()
                    e.stopPropagation()
                    setCustomSlug('')
                    setSlugError(null)
                  }
                },
              }),
              h(Button, {
                size: 'sm',
                variant: 'outline',
                disabled: disabled || !customSlug.trim() || list.length >= MAX_REQUIRED_EVIDENCES,
                onClick: addCustomEvidence,
              }, t('addLabelBtn'))),
            slugError
              ? h('span', { className: 'tbp-policy-err', role: 'alert' }, slugError)
              : h('span', { className: 'tbp-policy-hint' }, tf('requiredEvidencesHint', { n: list.length }))))
      }

      function ForceCompleteModal({ pending, busy, onCancel, onConfirm }) {
        const [ack, setAck] = React.useState(false)
        React.useEffect(() => { setAck(false) }, [pending])
        if (!pending) return null
        const missingList = (pending.missing ?? []).join(', ')
        const desc = `${tf('forceCompleteDesc', { id: pending.identifier, stage: pending.stageName })}${missingList ? ` (${missingList})` : ''}`
        if (RiskConfirmation) {
          return h(RiskConfirmation, {
            open: true,
            title: t('forceCompleteTitle'),
            description: desc,
            acknowledgeLabel: t('ackForceComplete'),
            cancelLabel: t('cancel'),
            closeLabel: t('cancel'),
            confirmLabel: t('forceCompleteConfirm'),
            acknowledged: ack,
            disabled: busy,
            onAcknowledgedChange: setAck,
            onCancel: () => { if (!busy) onCancel() },
            onConfirm,
          })
        }
        return h(Modal, {
          open: true,
          tone: 'warning',
          title: t('forceCompleteTitle'),
          description: tf('forceCompleteDesc', { id: pending.identifier, stage: pending.stageName }),
          closeLabel: t('cancel'),
          className: 'tbp-modal tbp-modal-md',
          contentClassName: 'tbp-modal-content',
          onClose: () => { if (!busy) onCancel() },
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, 'data-modal-autofocus': true, onClick: onCancel }, t('cancel')),
            h(Button, { variant: 'primary', disabled: busy, onClick: onConfirm }, t('forceCompleteConfirm'))),
        },
        h('div', { className: 'tbp-missing-ev-list' },
          (pending.missing ?? []).map(kind => h(Tag, { key: kind, tone: 'warning' }, kind))))
      }

      function NewProjectModal({ onClose, onCreated, showToast }) {
        const [name, setName] = React.useState('')
        const [key, setKey] = React.useState('')
        const [cwd, setCwd] = React.useState('')
        const [color, setColor] = React.useState(LABEL_COLORS[0])
        const [staleGate, setStaleGate] = React.useState('block')
        const [requiredEvidences, setRequiredEvidences] = React.useState([])
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)

        const submit = async e => {
          e?.preventDefault?.()
          if (!name.trim() || busy) return
          setBusy(true)
          setError(null)
          const op = { action: 'create_project', name: name.trim(), color, staleGate, requiredEvidences }
          if (key.trim()) op.key = key.trim().toUpperCase()
          if (cwd.trim()) op.cwd = cwd.trim()
          const res = await execOp(op)
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          showToast(t('projectCreated'))
          const newId = res.data?.result?.project?.id ?? res.data?.project?.id ?? null
          onCreated?.(newId)
          onClose()
        }

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: t('createProjectTitle'),
          closeLabel: t('cancel'),
          className: 'tbp-modal tbp-modal-md',
          contentClassName: 'tbp-modal-content',
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
            h(Button, { variant: 'primary', disabled: busy || !name.trim(), onClick: submit }, t('create'))),
        }, h('form', { className: 'tbp-form', onSubmit: submit },
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-np-name' }, t('projectName')),
            h(Input, { id: 'tbp-np-name', className: 'tbp-input', value: name, 'data-modal-autofocus': true, onChange: e => setName(e.target.value) })),
          h('div', { className: 'tbp-form-grid' },
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-np-key' }, t('projectKey')),
              h(Input, { id: 'tbp-np-key', className: 'tbp-input', value: key, placeholder: 'APP', onChange: e => setKey(e.target.value.toUpperCase()) })),
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-np-cwd' }, t('projectCwd')),
              h(Input, { id: 'tbp-np-cwd', className: 'tbp-input', value: cwd, placeholder: '~/work/repo', onChange: e => setCwd(e.target.value) }))),
          h('span', { style: { fontSize: 11.5, color: 'var(--tbp-t3)' } }, t('projectKeyHint')),
          h('div', { className: 'tbp-field' },
            h('span', { className: 'tbp-field-label' }, t('projectColor')),
            h('div', { className: 'tbp-swatches' },
              LABEL_COLORS.map(c => h('button', {
                key: c,
                type: 'button',
                className: 'tbp-swatch',
                style: { background: c },
                'aria-label': c,
                'aria-pressed': color === c,
                onClick: () => setColor(c),
              })))),
          h(ProjectPolicyFields, {
            staleGate,
            onChangeStaleGate: setStaleGate,
            requiredEvidences,
            onChangeRequiredEvidences: setRequiredEvidences,
            disabled: busy,
            idPrefix: 'tbp-np',
          })))
      }

      function StageFormModal({ stage, defaultProjectId, projects, onClose, showToast }) {
        const isEdit = Boolean(stage)
        const [name, setName] = React.useState(stage?.name ?? '')
        const [category, setCategory] = React.useState(stage?.category ?? 'started')
        const [color, setColor] = React.useState(stage?.color ?? STAGE_COLORS[1])
        const [collapsedByDefault, setCollapsedByDefault] = React.useState(Boolean(stage?.collapsedByDefault))
        const [scopeProjectId, setScopeProjectId] = React.useState(stage?.projectId ?? defaultProjectId ?? '')
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)

        const submit = async e => {
          e?.preventDefault?.()
          if (!name.trim() || busy) return
          setBusy(true)
          setError(null)
          const op = isEdit
            ? {
                action: 'update_stage',
                stageId: stage.id,
                expectedVersion: stage.version,
                name: name.trim(),
                category,
                color,
                collapsedByDefault,
              }
            : {
                action: 'create_stage',
                name: name.trim(),
                category,
                color,
                collapsedByDefault,
                projectId: scopeProjectId || null,
              }
          const res = await execOp(op)
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          showToast(t(isEdit ? 'stageUpdated' : 'stageCreated'))
          onClose()
        }

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: t(isEdit ? 'editStageTitle' : 'createStageTitle'),
          closeLabel: t('cancel'),
          className: 'tbp-modal tbp-modal-md',
          contentClassName: 'tbp-modal-content',
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
            h(Button, { variant: 'primary', disabled: busy || !name.trim(), onClick: submit }, t(isEdit ? 'save' : 'create'))),
        }, h('form', { className: 'tbp-form', onSubmit: submit },
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-sf-name' }, t('stageName')),
            h(Input, { id: 'tbp-sf-name', className: 'tbp-input', value: name, 'data-modal-autofocus': true, onChange: e => setName(e.target.value) })),
          h('div', { className: 'tbp-form-grid' },
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-sf-cat' }, t('stageCategory')),
              h(SelectField, {
                id: 'tbp-sf-cat',
                value: category,
                disabled: busy,
                options: STAGE_CATEGORIES.map(c => ({
                  value: c,
                  label: t(`cat_${c}`),
                  icon: h(StageIcon, { category: c, color, size: 13 }),
                })),
                onChange: setCategory,
              })),
            !isEdit ? h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-sf-scope' }, t('stageScope')),
              h(SelectField, {
                id: 'tbp-sf-scope',
                value: scopeProjectId,
                disabled: busy,
                options: [
                  { value: '', label: t('scopeGlobalStages'), icon: h('span', { className: 'tbp-dot is-global' }) },
                  ...projects.map(p => ({
                    value: p.id,
                    label: `${displayProjectName(p.name)} (${p.key})`,
                    icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
                  })),
                ],
                onChange: setScopeProjectId,
              })) : null),
          h('div', { className: 'tbp-field' },
            h('span', { className: 'tbp-field-label' }, t('stageColor')),
            h('div', { className: 'tbp-swatches' },
              STAGE_COLORS.map(c => h('button', {
                key: c,
                type: 'button',
                className: 'tbp-swatch',
                style: { background: c },
                'aria-label': c,
                'aria-pressed': color === c,
                onClick: () => setColor(c),
              })))),
          h('label', { className: 'tbp-switch-card' },
            h('div', { className: 'tbp-switch-copy' }, h('strong', null, t('collapsedByDefault'))),
            h(Switch, { checked: collapsedByDefault, onChange: setCollapsedByDefault, label: t('collapsedByDefault') }))))
      }

      function DeleteStageModal({ stage, state, onClose, showToast }) {
        const peers = React.useMemo(
          () => sortStages(state.stages.filter(s => s.projectId === stage.projectId && s.id !== stage.id)),
          [state.stages, stage],
        )
        const affectedCount = React.useMemo(
          () => state.tasks.filter(tk => tk.statusId === stage.id).length,
          [state.tasks, stage.id],
        )
        const [targetId, setTargetId] = React.useState(peers[0]?.id ?? '')
        const [ack, setAck] = React.useState(false)
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)

        const confirm = async () => {
          if (busy || peers.length === 0) return
          if (affectedCount > 0 && !targetId) return
          setBusy(true)
          setError(null)
          const res = await execOp({
            action: 'delete_stage',
            stageId: stage.id,
            expectedVersion: stage.version,
            ...(affectedCount > 0 ? { moveToStageId: targetId } : {}),
          })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          showToast(t('stageDeleted'))
          onClose()
        }

        if (RiskConfirmation && peers.length > 0 && affectedCount === 0 && !error) {
          return h(RiskConfirmation, {
            open: true,
            title: tf('deleteStageTitle', { name: displayStageName(stage.name) }),
            description: t('deleteStageEmptyDesc'),
            acknowledgeLabel: t('ackDeleteStage'),
            cancelLabel: t('cancel'),
            closeLabel: t('cancel'),
            confirmLabel: t('delete'),
            acknowledged: ack,
            disabled: busy,
            onAcknowledgedChange: setAck,
            onCancel: () => { if (!busy) onClose() },
            onConfirm: () => { void confirm() },
          })
        }

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: tf('deleteStageTitle', { name: displayStageName(stage.name) }),
          description: peers.length === 0
            ? t('cannotDeleteLastStage')
            : affectedCount > 0
              ? tf('deleteStageDesc', { n: affectedCount })
              : t('deleteStageEmptyDesc'),
          tone: 'warning',
          closeLabel: t('cancel'),
          className: 'tbp-modal tbp-modal-md',
          contentClassName: 'tbp-modal-content',
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, 'data-modal-autofocus': true, onClick: onClose }, t('cancel')),
            peers.length > 0 ? h(Button, {
              variant: 'primary',
              className: 'tbp-danger-fill',
              disabled: busy || (affectedCount > 0 && !targetId),
              onClick: confirm,
            }, t('delete')) : null),
        }, h('div', { className: 'tbp-form' },
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
          affectedCount > 0 && peers.length > 0 ? h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-ds-target' }, t('migrateToStage')),
            h(SelectField, {
              id: 'tbp-ds-target',
              value: targetId,
              disabled: busy,
              options: peers.map(p => ({
                value: p.id,
                label: `${displayStageName(p.name)} (${t(`cat_${p.category}`)})`,
                icon: h(StageIcon, { category: p.category, color: p.color, size: 13 }),
              })),
              onChange: setTargetId,
            })) : null))
      }

      function DeleteTaskModal({ task, state, onClose, onDeleted, showToast }) {
        const proj = state.projects.find(p => p.id === task.projectId)
        const identifier = `${proj?.key ?? 'TASK'}-${task.number}`
        const subtaskCount = React.useMemo(
          () => state.tasks.filter(tk => tk.parentTaskId === task.id).length,
          [state.tasks, task.id],
        )
        const [cascade, setCascade] = React.useState(false)
        const [ack, setAck] = React.useState(false)
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)

        const confirm = async () => {
          if (busy) return
          setBusy(true)
          setError(null)
          const res = await execOp({
            action: 'delete_task',
            taskId: task.id,
            expectedVersion: task.version,
            cascade,
          })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          showToast(t('taskDeleted'))
          onDeleted?.(task.id)
          onClose()
        }

        if (RiskConfirmation && subtaskCount === 0 && !error) {
          return h(RiskConfirmation, {
            open: true,
            title: tf('deleteTaskConfirm', { id: identifier }),
            description: task.title,
            acknowledgeLabel: t('ackDeleteTask'),
            cancelLabel: t('cancel'),
            closeLabel: t('cancel'),
            confirmLabel: t('delete'),
            acknowledged: ack,
            disabled: busy,
            onAcknowledgedChange: setAck,
            onCancel: () => { if (!busy) onClose() },
            onConfirm: () => { void confirm() },
          })
        }

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: tf('deleteTaskConfirm', { id: identifier }),
          description: task.title,
          tone: 'warning',
          closeLabel: t('cancel'),
          className: 'tbp-modal tbp-modal-md',
          contentClassName: 'tbp-modal-content',
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, 'data-modal-autofocus': true, onClick: onClose }, t('cancel')),
            h(Button, {
              variant: 'primary',
              className: 'tbp-danger-fill',
              disabled: busy,
              onClick: confirm,
            }, t('delete'))),
        }, (error || subtaskCount > 0) ? h('div', { className: 'tbp-form' },
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
          subtaskCount > 0 ? h(React.Fragment, null,
            h('span', { style: { fontSize: 12, color: 'var(--tbp-t2)' } }, t('deleteTaskSubtasksHint')),
            Checkbox
              ? h(Checkbox, { checked: cascade, disabled: busy, onChange: setCascade, label: tf('deleteTaskCascade', { n: subtaskCount }) })
              : null) : null) : null)
      }

      function ManageModal({ state, initialScopeProjectId, onClose, showToast }) {
        const [tab, setTab] = React.useState('stages')
        const [scopeId, setScopeId] = React.useState(initialScopeProjectId && initialScopeProjectId !== 'all' ? initialScopeProjectId : '')
        const [editStageId, setEditStageId] = React.useState(null)
        const [stageDraft, setStageDraft] = React.useState(null)
        const [deleteStageTarget, setDeleteStageTarget] = React.useState(null)
        const [confirmResetStages, setConfirmResetStages] = React.useState(false)
        const [newStageName, setNewStageName] = React.useState('')
        const [newStageCat, setNewStageCat] = React.useState('started')
        const [newStageColor, setNewStageColor] = React.useState(STAGE_COLORS[1])
        const [newStageCollapsed, setNewStageCollapsed] = React.useState(false)

        const [editLabelId, setEditLabelId] = React.useState(null)
        const [labelDraft, setLabelDraft] = React.useState(null)
        const [confirmDelLabelId, setConfirmDelLabelId] = React.useState(null)
        const [newLabelName, setNewLabelName] = React.useState('')
        const [newLabelScope, setNewLabelScope] = React.useState('')
        const [newLabelColor, setNewLabelColor] = React.useState(LABEL_COLORS[0])

        const [editProjId, setEditProjId] = React.useState(null)
        const [projDraft, setProjDraft] = React.useState(null)
        const [confirmDelProjId, setConfirmDelProjId] = React.useState(null)
        const [migrateProjId, setMigrateProjId] = React.useState('')

        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)

        const hasCustomStages = scopeId ? projectHasCustomStages(state, scopeId) : true
        const inheritingGlobal = Boolean(scopeId && !hasCustomStages)
        const scopedStages = React.useMemo(
          () => (scopeId ? stagesForProject(state, scopeId) : sortStages(state.stages.filter(s => s.projectId === null))),
          [state, scopeId],
        )

        const taskCountByStage = React.useMemo(() => {
          const map = new Map()
          for (const tk of state.tasks) map.set(tk.statusId, (map.get(tk.statusId) ?? 0) + 1)
          return map
        }, [state.tasks])

        const taskCountByLabel = React.useMemo(() => {
          const map = new Map()
          for (const tk of state.tasks) {
            for (const lid of tk.labelIds) map.set(lid, (map.get(lid) ?? 0) + 1)
          }
          return map
        }, [state.tasks])

        const taskCountByProject = React.useMemo(() => {
          const map = new Map()
          for (const tk of state.tasks) map.set(tk.projectId, (map.get(tk.projectId) ?? 0) + 1)
          return map
        }, [state.tasks])

        const sameCatNeighbors = stage => {
          const same = scopedStages.filter(s => s.category === stage.category && s.projectId === stage.projectId)
          const idx = same.findIndex(s => s.id === stage.id)
          return { same, idx }
        }

        const reorderStage = async (stage, dir) => {
          const { same, idx } = sameCatNeighbors(stage)
          const nextIdx = idx + dir
          if (idx < 0 || nextIdx < 0 || nextIdx >= same.length) return
          const ids = same.map(s => s.id)
          const [moved] = ids.splice(idx, 1)
          ids.splice(nextIdx, 0, moved)
          setBusy(true); setError(null)
          const res = await execOp({ action: 'reorder_stages', stageIds: ids })
          setBusy(false)
          if (!res.ok) setError(res.message)
        }

        const saveStageDraft = async stage => {
          if (!stageDraft?.name?.trim()) return
          setBusy(true); setError(null)
          const res = await execOp({
            action: 'update_stage',
            stageId: stage.id,
            expectedVersion: stage.version,
            name: stageDraft.name.trim(),
            category: stageDraft.category,
            color: stageDraft.color,
            collapsedByDefault: stageDraft.collapsedByDefault,
          })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setEditStageId(null); setStageDraft(null)
          showToast(t('stageUpdated'))
        }

        const createStage = async e => {
          e?.preventDefault?.()
          if (!newStageName.trim() || busy) return
          setBusy(true); setError(null)
          const res = await execOp({
            action: 'create_stage',
            name: newStageName.trim(),
            category: newStageCat,
            color: newStageColor,
            collapsedByDefault: newStageCollapsed,
            projectId: scopeId || null,
          })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setNewStageName('')
          showToast(t('stageCreated'))
        }

        const resetProjectStages = async () => {
          if (!scopeId || busy) return
          setBusy(true); setError(null)
          const res = await execOp({ action: 'reset_project_stages', projectId: scopeId })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setConfirmResetStages(false)
          setEditStageId(null)
          showToast(t('stagesReset'))
        }

        const createLabel = async e => {
          e?.preventDefault?.()
          if (!newLabelName.trim() || busy) return
          setBusy(true); setError(null)
          const res = await execOp({
            action: 'create_label',
            name: newLabelName.trim(),
            color: newLabelColor,
            ...(newLabelScope ? { projectId: newLabelScope } : {}),
          })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setNewLabelName('')
          showToast(t('labelCreated'))
        }

        const saveLabelDraft = async lbl => {
          if (!labelDraft?.name?.trim()) return
          setBusy(true); setError(null)
          const res = await execOp({
            action: 'update_label',
            labelId: lbl.id,
            expectedVersion: lbl.version,
            name: labelDraft.name.trim(),
            color: labelDraft.color,
          })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setEditLabelId(null); setLabelDraft(null)
          showToast(t('labelUpdated'))
        }

        const deleteLabel = async lbl => {
          setBusy(true); setError(null)
          const res = await execOp({ action: 'delete_label', labelId: lbl.id })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setConfirmDelLabelId(null)
          showToast(t('labelDeleted'))
        }

        const saveProjDraft = async prj => {
          if (!projDraft?.name?.trim()) return
          setBusy(true); setError(null)
          const res = await execOp({
            action: 'update_project',
            projectId: prj.id,
            expectedVersion: prj.version,
            name: projDraft.name.trim(),
            key: projDraft.key.trim().toUpperCase(),
            cwd: projDraft.cwd.trim() || null,
            color: projDraft.color,
            staleGate: projDraft.staleGate ?? 'block',
            requiredEvidences: Array.isArray(projDraft.requiredEvidences) ? projDraft.requiredEvidences : [],
          })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setEditProjId(null); setProjDraft(null)
          showToast(t('projectUpdated'))
        }

        const deleteProject = async prj => {
          const count = taskCountByProject.get(prj.id) ?? 0
          setBusy(true); setError(null)
          const res = await execOp({
            action: 'delete_project',
            projectId: prj.id,
            ...(count > 0 && migrateProjId ? { moveToProjectId: migrateProjId } : {}),
          })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setConfirmDelProjId(null)
          showToast(t('projectDeleted'))
        }

        const updateTurnEndMove = async mode => {
          setBusy(true); setError(null)
          const res = await execOp({ action: 'update_settings', turnEndMove: mode })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          showToast(t('settingsSaved'))
        }

        const tabItems = [
          { value: 'stages', label: t('tabStages'), id: 'tbp-mg-stages', panelId: 'tbp-mg-stages-p' },
          { value: 'labels', label: t('tabLabels'), id: 'tbp-mg-labels', panelId: 'tbp-mg-labels-p' },
          { value: 'projects', label: t('tabProjects'), id: 'tbp-mg-projects', panelId: 'tbp-mg-projects-p' },
          { value: 'settings', label: t('tabSettings'), id: 'tbp-mg-settings', panelId: 'tbp-mg-settings-p' },
        ]

        return h(React.Fragment, null,
          h(Modal, {
            open: true,
            onClose: () => { if (!busy) onClose() },
            title: t('manageTitle'),
            closeLabel: t('close'),
            className: 'tbp-modal tbp-modal-xl',
            contentClassName: 'tbp-modal-content',
            footer: h(Button, { variant: 'outline', onClick: onClose }, t('done')),
          },
          h('div', { style: { marginBottom: 12 } },
            SegmentedTabs ? h(SegmentedTabs, {
              size: 'sm',
              label: t('manageTitle'),
              value: tab,
              items: tabItems,
              onChange: next => { setTab(next); setError(null) },
            }) : null),
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert', style: { marginBottom: 10 } }, error) : null,
          tab === 'stages' ? h('div', { className: 'tbp-form', id: 'tbp-mg-stages-p' },
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-mg-scope' }, t('stageScope')),
              h(SelectField, {
                id: 'tbp-mg-scope',
                value: scopeId,
                disabled: busy,
                options: [
                  { value: '', label: t('scopeGlobalStages'), icon: h('span', { className: 'tbp-dot is-global' }) },
                  ...state.projects.map(p => ({
                    value: p.id,
                    label: `${displayProjectName(p.name)} (${p.key})`,
                    icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
                  })),
                ],
                onChange: val => { setScopeId(val); setEditStageId(null); setConfirmResetStages(false) },
              })),
            scopeId ? h('div', { className: 'tbp-banner', 'data-tone': inheritingGlobal ? undefined : 'warn' },
              h('span', { style: { flex: 1 } }, inheritingGlobal ? t('scopeInheritedNote') : t('scopeCustomNote')),
              !inheritingGlobal && !confirmResetStages ? h(Button, {
                size: 'sm', variant: 'outline', disabled: busy,
                onClick: () => setConfirmResetStages(true),
              }, t('resetToGlobalStages')) : null) : null,
            confirmResetStages ? h('div', { className: 'tbp-confirm-bar' },
              h('span', null, t('resetStagesConfirm')),
              h('div', { style: { display: 'flex', gap: 6 } },
                h(Button, { size: 'sm', variant: 'outline', onClick: () => setConfirmResetStages(false) }, t('cancel')),
                h(Button, { size: 'sm', variant: 'primary', className: 'tbp-danger-fill', disabled: busy, onClick: () => void resetProjectStages() }, t('resetToGlobalStages')))) : null,
            h('span', { style: { fontSize: 11.5, color: 'var(--tbp-t3)' } }, t('stageOrderHint')),
            h('div', { className: 'tbp-manage-list' },
              scopedStages.map(st => {
                const count = taskCountByStage.get(st.id) ?? 0
                const editing = !inheritingGlobal && editStageId === st.id && stageDraft
                const { same, idx } = sameCatNeighbors(st)
                const peerCount = state.stages.filter(x => x.projectId === st.projectId).length
                return h('div', { key: st.id, className: 'tbp-manage-row' },
                  h('div', { className: 'tbp-manage-row-top' },
                    h(StageIcon, { category: st.category, color: st.color, size: 14 }),
                    h('span', { className: 'tbp-manage-name' }, displayStageName(st.name)),
                    h('div', { className: 'tbp-manage-meta' },
                      h(Tag, { tone: 'neutral' }, t(`cat_${st.category}`)),
                      h('span', { className: 'tbp-manage-count' }, tf('tasksCount', { n: count }))),
                    !inheritingGlobal ? h('div', { className: 'tbp-manage-acts' },
                      wrapTip(t('moveUp'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true',
                        disabled: busy || idx <= 0, 'aria-label': t('moveUp'),
                        onClick: () => void reorderStage(st, -1),
                      }, h(IconChevronUpOutlineRegular, { size: 13 })), 'top'),
                      wrapTip(t('moveDown'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true',
                        disabled: busy || idx < 0 || idx >= same.length - 1, 'aria-label': t('moveDown'),
                        onClick: () => void reorderStage(st, 1),
                      }, h(IconChevronDownOutlineRegular, { size: 13 })), 'top'),
                      wrapTip(t('edit'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('edit'),
                        onClick: () => {
                          if (editing) { setEditStageId(null); setStageDraft(null) }
                          else {
                            setEditStageId(st.id)
                            setStageDraft({ name: st.name, category: st.category, color: st.color, collapsedByDefault: Boolean(st.collapsedByDefault) })
                          }
                        },
                      }, h(IconEditOutlineRegular, { size: 13 })), 'top'),
                      wrapTip(t('deleteStage'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true',
                        disabled: busy || peerCount <= 1, 'aria-label': t('deleteStage'),
                        onClick: () => setDeleteStageTarget(st),
                      }, h(IconTrashOutlineRegular, { size: 13 })), 'top')) : h(Tag, { tone: 'outline' }, t('scopeGlobal'))),
                  editing ? h('div', { className: 'tbp-manage-edit' },
                    h('div', { className: 'tbp-manage-input-row' },
                      h(Input, {
                        className: 'tbp-input',
                        value: stageDraft.name, 'aria-label': t('stageName'),
                        onChange: e => setStageDraft(d => ({ ...d, name: e.target.value })),
                      }),
                      h(SelectField, {
                        value: stageDraft.category,
                        disabled: busy,
                        ariaLabel: t('stageCategory'),
                        options: STAGE_CATEGORIES.map(c => ({
                          value: c,
                          label: t(`cat_${c}`),
                          icon: h(StageIcon, { category: c, color: stageDraft.color, size: 13 }),
                        })),
                        onChange: val => setStageDraft(d => ({ ...d, category: val })),
                      })),
                    h('div', { className: 'tbp-swatches' },
                      STAGE_COLORS.map(c => h('button', {
                        key: c, type: 'button', className: 'tbp-swatch', style: { background: c },
                        'aria-label': c, 'aria-pressed': stageDraft.color === c,
                        onClick: () => setStageDraft(d => ({ ...d, color: c })),
                      }))),
                    h('div', { className: 'tbp-manage-foot-row' },
                      h('label', { className: 'tbp-switch-row' },
                        h(Switch, {
                          checked: stageDraft.collapsedByDefault,
                          onChange: val => setStageDraft(d => ({ ...d, collapsedByDefault: val })),
                          label: t('collapsedByDefault'),
                        }),
                        h('span', null, t('collapsedByDefault'))),
                      h('div', { style: { display: 'flex', gap: 6 } },
                        h(Button, { size: 'sm', variant: 'outline', onClick: () => { setEditStageId(null); setStageDraft(null) } }, t('cancel')),
                        h(Button, { size: 'sm', variant: 'primary', disabled: busy, onClick: () => void saveStageDraft(st) }, t('save'))))) : null)
              })),
            h('form', { className: 'tbp-manage-add', onSubmit: createStage },
              h('div', { className: 'tbp-manage-input-row' },
                h(Input, {
                  className: 'tbp-input',
                  value: newStageName, placeholder: t('stageName'), 'aria-label': t('stageName'),
                  onChange: e => setNewStageName(e.target.value),
                }),
                h(SelectField, {
                  value: newStageCat,
                  disabled: busy,
                  ariaLabel: t('stageCategory'),
                  options: STAGE_CATEGORIES.map(c => ({
                    value: c,
                    label: t(`cat_${c}`),
                    icon: h(StageIcon, { category: c, color: newStageColor, size: 13 }),
                  })),
                  onChange: setNewStageCat,
                })),
              h('div', { className: 'tbp-swatches' },
                STAGE_COLORS.map(c => h('button', {
                  key: c, type: 'button', className: 'tbp-swatch', style: { background: c },
                  'aria-label': c, 'aria-pressed': newStageColor === c,
                  onClick: () => setNewStageColor(c),
                }))),
              h('div', { className: 'tbp-manage-foot-row' },
                h('label', { className: 'tbp-switch-row' },
                  h(Switch, { checked: newStageCollapsed, onChange: setNewStageCollapsed, label: t('collapsedByDefault') }),
                  h('span', null, t('collapsedByDefault'))),
                h(Button, { type: 'submit', size: 'sm', variant: 'primary', disabled: busy || !newStageName.trim() }, t('addStageSubmit'))))) : null,
          tab === 'labels' ? h('div', { className: 'tbp-form', id: 'tbp-mg-labels-p' },
            state.labels.length === 0
              ? h('p', { style: { margin: '6px 0', fontSize: 12, color: 'var(--tbp-t3)' } }, t('noLabelsYet'))
              : h('div', { className: 'tbp-manage-list' },
                state.labels.map(lbl => {
                  const editing = editLabelId === lbl.id && labelDraft
                  const confirming = confirmDelLabelId === lbl.id
                  const count = taskCountByLabel.get(lbl.id) ?? 0
                  const scopeProj = lbl.projectId ? state.projects.find(p => p.id === lbl.projectId) : null
                  return h('div', { key: lbl.id, className: 'tbp-manage-row' },
                    h('div', { className: 'tbp-manage-row-top' },
                      h('span', { className: 'tbp-dot', style: { background: lbl.color, width: 9, height: 9 } }),
                      h('span', { className: 'tbp-manage-name' }, lbl.name),
                      h('div', { className: 'tbp-manage-meta' },
                        h(Tag, { tone: 'neutral' }, scopeProj ? scopeProj.key : t('scopeGlobal')),
                        h('span', { className: 'tbp-manage-count' }, tf('tasksCount', { n: count }))),
                      h('div', { className: 'tbp-manage-acts' },
                        wrapTip(t('edit'), h('button', {
                          type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('edit'),
                          onClick: () => {
                            if (editing) { setEditLabelId(null); setLabelDraft(null) }
                            else { setEditLabelId(lbl.id); setLabelDraft({ name: lbl.name, color: lbl.color }); setConfirmDelLabelId(null) }
                          },
                        }, h(IconEditOutlineRegular, { size: 13 })), 'top'),
                        wrapTip(t('delete'), h('button', {
                          type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('delete'),
                          onClick: () => { setConfirmDelLabelId(confirming ? null : lbl.id); setEditLabelId(null) },
                        }, h(IconTrashOutlineRegular, { size: 13 })), 'top'))),
                    editing ? h('div', { className: 'tbp-manage-edit' },
                      h(Input, {
                        className: 'tbp-input',
                        value: labelDraft.name, 'aria-label': t('labelName'),
                        onChange: e => setLabelDraft(d => ({ ...d, name: e.target.value })),
                      }),
                      h('div', { className: 'tbp-manage-foot-row' },
                        h('div', { className: 'tbp-swatches' },
                          LABEL_COLORS.map(c => h('button', {
                            key: c, type: 'button', className: 'tbp-swatch', style: { background: c },
                            'aria-label': c, 'aria-pressed': labelDraft.color === c,
                            onClick: () => setLabelDraft(d => ({ ...d, color: c })),
                          }))),
                        h('div', { style: { display: 'flex', gap: 6 } },
                          h(Button, { size: 'sm', variant: 'outline', onClick: () => { setEditLabelId(null); setLabelDraft(null) } }, t('cancel')),
                          h(Button, { size: 'sm', variant: 'primary', disabled: busy, onClick: () => void saveLabelDraft(lbl) }, t('save'))))) : null,
                    confirming ? h('div', { className: 'tbp-confirm-bar' },
                      h('span', null, tf('deleteLabelConfirm', { name: lbl.name })),
                      h('div', { style: { display: 'flex', gap: 6 } },
                        h(Button, { size: 'sm', variant: 'outline', onClick: () => setConfirmDelLabelId(null) }, t('cancel')),
                        h(Button, { size: 'sm', variant: 'primary', className: 'tbp-danger-fill', disabled: busy, onClick: () => void deleteLabel(lbl) }, t('delete')))) : null)
                })),
            h('form', { className: 'tbp-manage-add', onSubmit: createLabel },
              h('div', { className: 'tbp-manage-input-row' },
                h(Input, {
                  className: 'tbp-input',
                  value: newLabelName, placeholder: t('labelName'), 'aria-label': t('labelName'),
                  onChange: e => setNewLabelName(e.target.value),
                }),
                h(SelectField, {
                  value: newLabelScope,
                  disabled: busy,
                  ariaLabel: t('labelScope'),
                  options: [
                    { value: '', label: t('scopeGlobal'), icon: h('span', { className: 'tbp-dot is-global' }) },
                    ...state.projects.map(p => ({
                      value: p.id,
                      label: `${displayProjectName(p.name)} (${p.key})`,
                      icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
                    })),
                  ],
                  onChange: setNewLabelScope,
                })),
              h('div', { className: 'tbp-manage-foot-row' },
                h('div', { className: 'tbp-swatches' },
                  LABEL_COLORS.map(c => h('button', {
                    key: c, type: 'button', className: 'tbp-swatch', style: { background: c },
                    'aria-label': c, 'aria-pressed': newLabelColor === c,
                    onClick: () => setNewLabelColor(c),
                  }))),
                h(Button, { type: 'submit', size: 'sm', variant: 'primary', disabled: busy || !newLabelName.trim() }, t('addLabelSubmit'))))) : null,
          tab === 'projects' ? h('div', { className: 'tbp-form', id: 'tbp-mg-projects-p' },
            h('div', { className: 'tbp-manage-list' },
              state.projects.map(prj => {
                const editing = editProjId === prj.id && projDraft
                const confirming = confirmDelProjId === prj.id
                const count = taskCountByProject.get(prj.id) ?? 0
                const otherProjects = state.projects.filter(p => p.id !== prj.id)
                return h('div', { key: prj.id, className: 'tbp-manage-row' },
                  h('div', { className: 'tbp-manage-row-top' },
                    h('span', { className: 'tbp-dot', style: { background: prj.color, width: 9, height: 9 } }),
                    h('span', { className: 'tbp-manage-name' }, displayProjectName(prj.name)),
                    h('div', { className: 'tbp-manage-meta' },
                      h(Tag, { tone: 'neutral' }, prj.key),
                      Array.isArray(prj.requiredEvidences) && prj.requiredEvidences.length > 0
                        ? h(Tag, { tone: 'outline' }, tf('projEvidencesBadge', { n: prj.requiredEvidences.length }))
                        : null,
                      prj.staleGate && prj.staleGate !== 'block'
                        ? h(Tag, { tone: 'outline' }, t(`staleGate_${prj.staleGate}`))
                        : null,
                      h('span', { className: 'tbp-manage-count' }, tf('tasksCount', { n: count }))),
                    h('div', { className: 'tbp-manage-acts' },
                      wrapTip(t('edit'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('edit'),
                        onClick: () => {
                          if (editing) { setEditProjId(null); setProjDraft(null) }
                          else {
                            setEditProjId(prj.id)
                            setProjDraft({
                              name: prj.name,
                              key: prj.key,
                              cwd: prj.cwd ?? '',
                              color: prj.color,
                              staleGate: prj.staleGate ?? 'block',
                              requiredEvidences: Array.isArray(prj.requiredEvidences) ? [...prj.requiredEvidences] : [],
                            })
                            setConfirmDelProjId(null)
                          }
                        },
                      }, h(IconEditOutlineRegular, { size: 13 })), 'top'),
                      wrapTip(t('deleteProject'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true',
                        disabled: busy || state.projects.length <= 1, 'aria-label': t('deleteProject'),
                        onClick: () => {
                          if (confirming) setConfirmDelProjId(null)
                          else {
                            setConfirmDelProjId(prj.id)
                            setMigrateProjId(otherProjects[0]?.id ?? '')
                            setEditProjId(null)
                          }
                        },
                      }, h(IconTrashOutlineRegular, { size: 13 })), 'top'))),
                  prj.cwd && !editing ? h('span', { style: { fontSize: 11, fontFamily: 'var(--tbp-mono)', color: 'var(--tbp-t3)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, prj.cwd) : null,
                  editing ? h('div', { className: 'tbp-manage-edit' },
                    h('div', { className: 'tbp-manage-input-row' },
                      h(Input, { className: 'tbp-input', value: projDraft.name, placeholder: t('projectName'), 'aria-label': t('projectName'), onChange: e => setProjDraft(d => ({ ...d, name: e.target.value })) }),
                      h(Input, { className: 'tbp-input', value: projDraft.key, placeholder: 'KEY', 'aria-label': t('projectKey'), onChange: e => setProjDraft(d => ({ ...d, key: e.target.value.toUpperCase() })) })),
                    h(Input, { className: 'tbp-input', value: projDraft.cwd, placeholder: '~/work/repo', 'aria-label': t('projectCwd'), onChange: e => setProjDraft(d => ({ ...d, cwd: e.target.value })) }),
                    h(ProjectPolicyFields, {
                      staleGate: projDraft.staleGate ?? 'block',
                      onChangeStaleGate: val => setProjDraft(d => ({ ...d, staleGate: val })),
                      requiredEvidences: projDraft.requiredEvidences ?? [],
                      onChangeRequiredEvidences: next => setProjDraft(d => ({ ...d, requiredEvidences: next })),
                      disabled: busy,
                      idPrefix: `tbp-ep-${prj.id}`,
                    }),
                    h('div', { className: 'tbp-manage-foot-row' },
                      h('div', { className: 'tbp-swatches' },
                        LABEL_COLORS.map(c => h('button', {
                          key: c, type: 'button', className: 'tbp-swatch', style: { background: c },
                          'aria-label': c, 'aria-pressed': projDraft.color === c,
                          onClick: () => setProjDraft(d => ({ ...d, color: c })),
                        }))),
                      h('div', { style: { display: 'flex', gap: 6 } },
                        h(Button, { size: 'sm', variant: 'outline', onClick: () => { setEditProjId(null); setProjDraft(null) } }, t('cancel')),
                        h(Button, { size: 'sm', variant: 'primary', disabled: busy, onClick: () => void saveProjDraft(prj) }, t('save'))))) : null,
                  confirming ? h('div', { className: 'tbp-confirm-bar' },
                    h('div', { className: 'tbp-form', style: { flex: 1, gap: 6 } },
                      h('strong', null, tf('deleteProjectConfirm', { name: displayProjectName(prj.name) })),
                      count > 0 && otherProjects.length > 0 ? h('div', { className: 'tbp-field' },
                        h('label', { style: { color: 'inherit' } }, t('migrateToProject')),
                        h(SelectField, {
                          value: migrateProjId,
                          disabled: busy,
                          ariaLabel: t('migrateToProject'),
                          options: otherProjects.map(op => ({
                            value: op.id,
                            label: `${displayProjectName(op.name)} (${op.key})`,
                            icon: h('span', { className: 'tbp-dot', style: { background: op.color } }),
                          })),
                          onChange: setMigrateProjId,
                        })) : null),
                    h('div', { style: { display: 'flex', gap: 6 } },
                      h(Button, { size: 'sm', variant: 'outline', onClick: () => setConfirmDelProjId(null) }, t('cancel')),
                      h(Button, { size: 'sm', variant: 'primary', className: 'tbp-danger-fill', disabled: busy || (count > 0 && !migrateProjId), onClick: () => void deleteProject(prj) }, t('delete')))) : null)
              }))) : null,
          tab === 'settings' ? h('div', { className: 'tbp-form', id: 'tbp-mg-settings-p' },
            h('div', { className: 'tbp-switch-card is-select' },
              h('div', { className: 'tbp-switch-copy' },
                h('strong', null, t('turnEndMoveLabel')),
                h('span', null, t('turnEndMoveHint'))),
              h('div', { className: 'tbp-set-select' },
                h(SelectField, {
                  value: resolveTurnEndMove(state.settings),
                  disabled: busy,
                  align: 'end',
                  ariaLabel: t('turnEndMoveLabel'),
                  options: [
                    { value: 'off', label: t('turnEndMove_off') },
                    { value: 'waiting', label: t('turnEndMove_waiting') },
                    { value: 'review', label: t('turnEndMove_review') },
                  ],
                  onChange: val => void updateTurnEndMove(val),
                }))),
            h(GenerateTaskSettings, {
              state,
              disabled: busy,
              showToast,
            }),
            h(KickoffTemplateEditor, {
              state,
              projectId: scopeId || '',
              cwd: state.projects.find(p => p.id === scopeId)?.cwd || '',
              disabled: busy,
              showToast,
            })) : null),
          deleteStageTarget ? h(DeleteStageModal, {
            stage: deleteStageTarget,
            state,
            onClose: () => setDeleteStageTarget(null),
            showToast,
          }) : null)
      }

      function QuickPalette({ mode, task, state, tasksById, onClose, onMutate, showToast }) {
        const [query, setQuery] = React.useState('')
        const [activeIdx, setActiveIdx] = React.useState(0)

        const q = query.trim().toLowerCase()
        const projectStages = React.useMemo(() => stagesForProject(state, task.projectId), [state, task.projectId])
        const availLabels = React.useMemo(() => labelsForProject(state, task.projectId), [state, task.projectId])

        const items = React.useMemo(() => {
          if (mode === 'stage') {
            return projectStages
              .filter(s => !q || s.name.toLowerCase().includes(q) || displayStageName(s.name).toLowerCase().includes(q))
              .map(s => ({
                key: s.id,
                label: displayStageName(s.name),
                active: s.id === task.statusId,
                icon: h(StageIcon, { category: s.category, color: s.color, size: 13 }),
                run: async () => {
                  await onMutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, statusId: s.id })
                  onClose()
                },
              }))
          }
          if (mode === 'priority') {
            return PRIORITY_ORDER
              .filter(p => !q || t(`prio_${p}`).toLowerCase().includes(q) || p.includes(q))
              .map(p => ({
                key: p,
                label: t(`prio_${p}`),
                active: p === task.priority,
                icon: h(PriorityIcon, { priority: p, size: 12 }),
                run: async () => {
                  await onMutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, priority: p })
                  onClose()
                },
              }))
          }
          if (mode === 'parent') {
            const proj = state.projects.find(p => p.id === task.projectId)
            const out = [{
              key: '__none__',
              label: t('noParent'),
              active: !task.parentTaskId,
              icon: h(IconCloseOutlineRegular, { size: 12 }),
              run: async () => {
                await onMutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, parentTaskId: null })
                onClose()
              },
            }]
            const cands = state.tasks
              .filter(tk => tk.id !== task.id && tk.projectId === task.projectId && !isDescendant(tasksById, tk.id, task.id))
              .toSorted((a, b) => b.updatedAt - a.updatedAt)
            for (const c of cands) {
              const ident = `${proj?.key ?? 'TASK'}-${c.number}`
              if (q && !ident.toLowerCase().includes(q) && !c.title.toLowerCase().includes(q)) continue
              out.push({
                key: c.id,
                label: `${ident} · ${c.title}`,
                active: c.id === task.parentTaskId,
                icon: h(IconChecklistOutlineRegular, { size: 12 }),
                run: async () => {
                  await onMutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, parentTaskId: c.id })
                  onClose()
                },
              })
            }
            return out.slice(0, 40)
          }
          const matched = availLabels
            .filter(l => !q || l.name.toLowerCase().includes(q))
            .map(l => {
              const has = task.labelIds.includes(l.id)
              return {
                key: l.id,
                label: l.name,
                active: has,
                icon: h('span', { className: 'tbp-dot', style: { background: l.color } }),
                tail: has ? h(IconChecklistOutlineRegular, { size: 12 }) : null,
                run: async () => {
                  const nextIds = has ? task.labelIds.filter(id => id !== l.id) : [...task.labelIds, l.id]
                  await onMutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, labelIds: nextIds })
                },
              }
            })
          const exact = availLabels.some(l => l.name.toLowerCase() === q)
          if (q && !exact) {
            matched.push({
              key: '__create__',
              label: tf('paletteCreateLabel', { name: query.trim() }),
              icon: h(IconPlusOutlineRegular, { size: 12 }),
              run: async () => {
                const ok = await onMutate({
                  action: 'update_task',
                  taskId: task.id,
                  expectedVersion: task.version,
                  addLabels: [query.trim()],
                  autoCreateLabels: true,
                })
                if (ok) {
                  setQuery('')
                  showToast(t('labelCreated'))
                }
              },
            })
          }
          return matched
        }, [mode, projectStages, availLabels, q, query, task, state, tasksById, onMutate, onClose, showToast])

        React.useEffect(() => {
          setActiveIdx(0)
        }, [q, mode])

        const onKeyDown = e => {
          if (isComposingEvent(e)) return
          if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); return }
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setActiveIdx(i => (items.length ? (i + 1) % items.length : 0))
            return
          }
          if (e.key === 'ArrowUp') {
            e.preventDefault()
            setActiveIdx(i => (items.length ? (i - 1 + items.length) % items.length : 0))
            return
          }
          if (e.key === 'Enter' && items[activeIdx]) {
            e.preventDefault()
            void items[activeIdx].run()
          }
        }

        const paletteBody = h('div', {
          className: 'tbp-palette-inner',
          onKeyDown,
        },
        h('div', { className: 'tbp-palette-head' },
          h('span', null, `${t(`palette_${mode}`)} · ${task.title.slice(0, 32)}`),
          h(Button, { size: 'sm', variant: 'ghost', 'aria-label': t('close'), icon: h(IconCloseOutlineRegular, { size: 13 }), onClick: onClose })),
        h(Input, {
          className: 'tbp-input',
          value: query,
          placeholder: t('paletteFilter'),
          'aria-label': t('paletteFilter'),
          'data-modal-autofocus': true,
          onChange: e => setQuery(e.target.value),
        }),
        h('div', { className: 'tbp-palette-list', role: 'listbox' },
          items.map((item, idx) => h('button', {
            key: item.key,
            type: 'button',
            role: 'option',
            'aria-selected': idx === activeIdx,
            className: 'tbp-pop-item',
            'data-active': idx === activeIdx || item.active ? 'true' : undefined,
            onMouseEnter: () => setActiveIdx(idx),
            onClick: () => void item.run(),
          },
          item.icon,
          h('span', { style: { flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' } }, item.label),
          item.tail ?? null))),
        h('div', { className: 'tbp-palette-foot' },
          h('span', { className: 'tbp-palette-hint' }, h(KeyHint, { keys: ['↑', '↓'] }), t('paletteHintNav')),
          h('span', { className: 'tbp-palette-hint' }, h(KeyHint, { keys: ['↵'] }), t('paletteHintSelect')),
          h('span', { className: 'tbp-palette-hint' }, h(KeyHint, { keys: ['Esc'] }), t('paletteHintClose'))))

        if (Modal) {
          return h(Modal, {
            open: true,
            headless: true,
            title: t(`palette_${mode}`),
            className: 'tbp-modal tbp-palette-modal',
            contentClassName: 'tbp-palette-content',
            onClose,
          }, paletteBody)
        }

        return h('div', { className: 'tbp-palette-backdrop', onClick: onClose },
          h('div', {
            className: 'tbp-palette',
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': t(`palette_${mode}`),
            onClick: e => e.stopPropagation(),
          }, paletteBody))
      }

      function EmbeddedSessionPane({
        task,
        sessionId,
        onSelectSessionId,
        runtime,
        SessionProvider,
        renderSlot,
        onOpenSession,
        onOpenStartChat,
        onLinkSession,
        busy = false,
      }) {
        const canEmbed = Boolean(SessionProvider && typeof renderSlot === 'function' && typeof retainSession === 'function' && convSlot)
        const sessionIds = task?.sessionIds ?? []
        const activeSessionId = sessionId && sessionIds.includes(sessionId)
          ? sessionId
          : (task?.primarySessionId && sessionIds.includes(task.primarySessionId) ? task.primarySessionId : (sessionIds[0] ?? null))

        const views = useConversationViews()
        const [activeView, setActiveView] = React.useState('chat')
        const [retention, setRetention] = React.useState({ status: 'idle' })
        const [retryNonce, setRetryNonce] = React.useState(0)
        const [linkOpen, setLinkOpen] = React.useState(false)

        const defaultView = views.some(v => v.id === 'chat') ? 'chat' : (views[0]?.id ?? 'chat')
        const effectiveView = views.length === 0
          ? 'chat'
          : (views.some(v => v.id === activeView) ? activeView : defaultView)

        React.useEffect(() => {
          if (views.length > 0 && !views.some(v => v.id === activeView)) {
            setActiveView(defaultView)
          }
        }, [views, activeView, defaultView])

        React.useEffect(() => {
          if (!activeSessionId || !canEmbed) {
            setRetention({ status: 'idle' })
            return undefined
          }
          let alive = true
          const controller = new AbortController()
          let acquired = null
          setRetention({ status: 'loading', sessionId: activeSessionId })
          try {
            acquired = retainSession(activeSessionId, controller.signal)
          } catch (err) {
            if (alive) setRetention({ status: 'error', sessionId: activeSessionId, message: err instanceof Error ? err.message : String(err) })
            return undefined
          }
          if (!acquired) {
            setRetention({ status: 'error', sessionId: activeSessionId, message: t('chatLoadFailed') })
            return undefined
          }
          const readyPromise = acquired.ready && typeof acquired.ready.then === 'function'
            ? acquired.ready
            : Promise.resolve(acquired.binding)
          readyPromise.then(
            () => {
              if (!alive) return
              setRetention({ status: 'ready', sessionId: activeSessionId, reference: acquired })
            },
            err => {
              if (!alive || controller.signal.aborted) return
              setRetention({ status: 'error', sessionId: activeSessionId, message: err instanceof Error ? err.message : String(err) })
            },
          )
          return () => {
            alive = false
            controller.abort()
            try { acquired?.release?.() } catch {}
          }
        }, [activeSessionId, retryNonce, canEmbed])

        const activeRt = activeSessionId ? runtime?.[activeSessionId] : null
        const activeRtState = activeRt?.state ?? 'idle'
        const activeRtReason = activeRt?.reason ?? ''

        React.useEffect(() => {
          if (retention.status !== 'ready' || !activeSessionId || retention.sessionId !== activeSessionId) return
          if (typeof document !== 'undefined' && document.hidden) return
          if (activeRtState === 'ready') {
            void store.ackRuntime?.(activeSessionId)
          }
        }, [retention.status, retention.sessionId, activeSessionId, activeRtState, activeRtReason])

        const recentSessions = linkOpen && typeof listRecentSessions === 'function'
          ? listRecentSessions().filter(s => !sessionIds.includes(s.id))
          : []

        if (sessionIds.length === 0) {
          return h('div', { className: 'tbp-embed' },
            h('div', { className: 'tbp-embed-empty' },
              h(IconNewChatOutlineRegular, { size: 24 }),
              h('strong', { style: { fontSize: 13.5, color: 'var(--tbp-t1)' } }, t('noLinkedChatTitle')),
              h('p', null, t('noLinkedChatHint')),
              h('div', { className: 'tbp-embed-empty-acts' },
                h(Button, {
                  size: 'sm',
                  variant: 'primary',
                  disabled: busy,
                  icon: h(IconPlayOutlineRegular, { size: 13 }),
                  onClick: () => onOpenStartChat(task, { stayOnBoard: true }),
                }, t('startChatBrief')),
                h(Menu, {
                  open: linkOpen,
                  onClose: () => setLinkOpen(false),
                  portal: true,
                  dense: true,
                  align: 'start',
                  anchor: h(Button, {
                    size: 'sm',
                    variant: 'outline',
                    disabled: busy,
                    icon: h(IconLinkOutlineRegular, { size: 13 }),
                    onClick: () => setLinkOpen(v => !v),
                  }, t('linkExistingChat')),
                  items: recentSessions.length > 0
                    ? recentSessions.slice(0, 20).map(s => ({ id: s.id, label: s.title || s.id }))
                    : [{ id: '__empty__', label: t('noAvailableChats'), disabled: true }],
                  onSelect: id => {
                    setLinkOpen(false)
                    if (id !== '__empty__') void onLinkSession?.(task, id)
                  },
                }))))
        }

        const singleTitle = activeSessionId ? (sessionTitleOf(activeSessionId) || activeSessionId.slice(0, 12)) : ''

        return h('div', { className: 'tbp-embed' },
          h('div', { className: 'tbp-embed-bar' },
            h('div', {
              className: 'tbp-embed-sessions',
              role: sessionIds.length > 1 ? 'tablist' : undefined,
              'aria-label': sessionIds.length > 1 ? t('sectionChats') : undefined,
            },
            sessionIds.length > 1
              ? sessionIds.map(sid => {
                const rt = runtime?.[sid] ?? { state: 'idle' }
                const sTitle = sessionTitleOf(sid)
                const label = sTitle || sid.slice(0, 8)
                const selected = sid === activeSessionId
                const isStale = rt.binding?.taskId === task?.id && rt.binding?.stale === true && rt.binding?.staleGate !== 'off'
                return h('button', {
                  key: sid,
                  type: 'button',
                  role: 'tab',
                  className: 'tbp-embed-tab',
                  'aria-selected': selected,
                  title: sTitle || sid,
                  onClick: () => onSelectSessionId?.(sid),
                },
                h(StateDot, { state: dotStateOf(rt), size: rt.state === 'running' ? undefined : 7 }),
                h('span', { className: 'tbp-embed-tab-txt' }, label),
                isStale ? h(Tag, { tone: 'warning' }, t('specStaleBadge')) : null)
              })
              : h('div', { className: 'tbp-embed-single', title: sessionTitleOf(activeSessionId) || activeSessionId || '' },
                h(StateDot, { state: dotStateOf(activeRt), size: activeRtState === 'running' ? undefined : 7 }),
                h('span', { className: 'tbp-embed-tab-txt' }, singleTitle),
                activeRt?.binding?.taskId === task?.id && activeRt?.binding?.stale === true && activeRt?.binding?.staleGate !== 'off'
                  ? h(Tag, { tone: 'warning' }, t('specStaleBadge'))
                  : null),
            wrapTip(t('newLinkedChat'), h('button', {
              type: 'button',
              className: 'tbp-btn',
              'data-ghost': 'true',
              disabled: busy,
              'aria-label': t('newLinkedChat'),
              onClick: () => onOpenStartChat(task, { stayOnBoard: true }),
            }, h(IconPlusOutlineRegular, { size: 13 })))),
            h('div', { className: 'tbp-embed-tools' },
              canEmbed && views.length > 1 && SegmentedTabs ? h(SegmentedTabs, {
                size: 'sm',
                label: t('convViewLabel'),
                value: effectiveView,
                items: views.map(v => ({
                  id: `tbp-cv-${v.id}`,
                  panelId: 'tbp-embed-body',
                  value: v.id,
                  label: v.label,
                })),
                onChange: setActiveView,
              }) : null,
              activeSessionId ? wrapTip(t('openFullChat'), h('button', {
                type: 'button',
                className: 'tbp-btn',
                'data-ghost': 'true',
                'aria-label': t('openFullChat'),
                onClick: () => onOpenSession(activeSessionId),
              }, h(IconRightUpOutlineRegular, { size: 14 }))) : null)),
          h('div', { id: 'tbp-embed-body', className: 'tbp-embed-body' },
            !canEmbed
              ? h('div', { className: 'tbp-embed-status' },
                h('span', null, t('embedUnavailable')),
                activeSessionId ? h(Button, { size: 'sm', variant: 'outline', onClick: () => onOpenSession(activeSessionId) }, t('openFullChat')) : null)
              : retention.status === 'error'
                ? h('div', { className: 'tbp-embed-status' },
                  h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert', style: { maxWidth: 420 } },
                    h(IconWarningTriangleOutlineRegular, { size: 15 }),
                    h('span', { style: { flex: 1, textAlign: 'left' } }, retention.message || t('chatLoadFailed'))),
                  h('div', { style: { display: 'flex', gap: 8 } },
                    h(Button, { size: 'sm', variant: 'outline', onClick: () => setRetryNonce(n => n + 1) }, t('retry')),
                    activeSessionId ? h(Button, { size: 'sm', variant: 'primary', onClick: () => onOpenSession(activeSessionId) }, t('openFullChat')) : null))
                : retention.status === 'ready' && retention.sessionId === activeSessionId
                  ? h(SessionProvider, { key: retention.sessionId, session: retention.reference },
                    renderSlot(convSlot, { view: effectiveView }))
                  : h('div', { className: 'tbp-embed-status' }, h('span', null, t('loadingChat')))))
      }

      function FilePreviewModal({ target, sessionId, onPreviewImage, onClose, showToast }) {
        const [loading, setLoading] = React.useState(true)
        const [error, setError] = React.useState('')
        const [preview, setPreview] = React.useState(null)
        const [viewMode, setViewMode] = React.useState('rendered')
        const [reloadSeq, setReloadSeq] = React.useState(0)

        React.useEffect(() => {
          let active = true
          setLoading(true)
          setError('')
          setPreview(null)
          setViewMode('rendered')
          void fetchFilePreview({ path: target.path, cwd: target.cwd || '' }).then(
            data => {
              if (!active) return
              setPreview(data)
              setLoading(false)
            },
            err => {
              if (!active) return
              setError(formatOpError ? formatOpError(err) : String(err?.message ?? err))
              setLoading(false)
            },
          )
          return () => { active = false }
        }, [target.path, target.cwd, reloadSeq])

        const displayPath = preview?.path || resolveResourceAbsPath(target.path, target.cwd) || target.path
        const isJsonFile = Boolean(preview && !preview.binary && /\.json$/i.test(displayPath))
        const parsedJson = React.useMemo(() => {
          if (!isJsonFile || !preview?.content) return null
          try {
            const val = JSON.parse(preview.content)
            return val && typeof val === 'object' ? val : { value: val }
          } catch { return null }
        }, [isJsonFile, preview?.content])
        const isDiffFile = Boolean(preview && !preview.binary && /\.(?:diff|patch)$/i.test(displayPath))
        const canRenderMd = Boolean(preview && !preview.binary && preview.isMarkdown && (DetailDocument || MarkdownText))
        const canRenderJson = Boolean(parsedJson && JsonTree)
        const codeLang = typeof languageForPath === 'function' ? languageForPath(displayPath) : undefined
        const codeToolbarLabels = React.useMemo(() => ({
          codeLabel: t('mdCodeLabel'),
          wrapLabel: t('mdWrap'),
          unwrapLabel: t('mdUnwrap'),
        }), [])
        const detailDocLabels = typeof useDetailDocumentLabels === 'function'
          ? useDetailDocumentLabels({
            title: target.title || preview?.name || t('previewTitle'),
            loading: t('previewLoading'),
            retry: t('retry'),
            copy: t('mdCopyCode'),
            copied: t('mdCopiedCode'),
            codeBlock: t('mdCodeLabel'),
            wrap: t('mdWrap'),
            unwrap: t('mdUnwrap'),
            footnotes: t('mdFootnotes'),
          })
          : null
        const jsonTreeLabels = React.useMemo(() => ({
          copyValue: t('jsonCopyValue'),
          copyJson: t('jsonCopyJson'),
          copyPath: t('jsonCopyPath'),
          copyPrettyJson: t('jsonCopyPretty'),
          copyCompactJson: t('jsonCopyCompact'),
          copied: t('jsonCopied'),
          copyFailed: t('jsonCopyFailed'),
          collapseNode: t('jsonCollapse'),
          expandNode: t('jsonExpand'),
          copyButtonTitle: action => action,
        }), [])

        const copyPath = async () => {
          if (await copyToClipboard(displayPath)) showToast(t('linkCopiedPath'))
          else showToast(t('opFailed'), 'error')
        }

        const isImage = Boolean(preview?.isImage && preview?.rawUrl)
        const isSvgWithSource = Boolean(isImage && preview.ext === '.svg' && preview.content)
        const nativeAvailable = Boolean(typeof openNativeDocumentPreview === 'function' && canNativeDocumentPreview?.())
        const openInNativeSidebar = () => {
          const ok = openNativeDocumentPreview?.(displayPath, { sessionId })
          if (ok) {
            showToast(t('previewNativeOpened'))
            onClose()
          } else {
            showToast(t('previewNativeUnavailable'), 'error')
          }
        }

        const modeOptions = canRenderMd
          ? [{ value: 'rendered', label: t('previewRendered') }, { value: 'raw', label: t('previewCode') }]
          : isSvgWithSource
            ? [{ value: 'rendered', label: t('previewRendered') }, { value: 'raw', label: t('previewRaw') }]
            : canRenderJson
              ? [{ value: 'rendered', label: t('previewJsonTree') }, { value: 'raw', label: t('previewCode') }]
              : null

        const renderCodeSurface = () => (CodeBlock
          ? h(CodeBlock, {
            code: preview.content,
            lang: isDiffFile ? 'diff' : codeLang,
            diff: isDiffFile || undefined,
            lineNumbers: true,
            copyLabel: t('mdCopyCode'),
            copiedLabel: t('mdCopiedCode'),
            toolbarLabels: codeToolbarLabels,
            className: 'tbp-preview-code',
          })
          : h('pre', { className: 'tbp-preview-pre' }, preview.content))

        return h(Modal, {
          open: true,
          onClose,
          title: target.title || preview?.name || t('previewTitle'),
          closeLabel: t('close'),
          className: 'tbp-modal tbp-modal-xl',
          contentClassName: 'tbp-modal-content',
          footer: h(React.Fragment, null,
            isImage && onPreviewImage ? h(Button, {
              size: 'sm',
              variant: 'outline',
              icon: h(IconExpand, { size: 13 }),
              onClick: () => onPreviewImage({ src: preview.rawUrl, alt: preview.name || target.title || '' }),
            }, t('previewZoomImage')) : null,
            h(Button, { size: 'sm', variant: 'outline', icon: h(IconCopyOutlineRegular, { size: 13 }), onClick: () => void copyPath() }, t('previewCopyPath')),
            nativeAvailable ? h(Button, {
              size: 'sm',
              variant: 'outline',
              icon: h(IconEyeOutlineRegular || IconRightUpOutlineRegular, { size: 13 }),
              onClick: openInNativeSidebar,
            }, t('previewOpenNative')) : null,
            h(Button, { size: 'sm', variant: 'primary', onClick: onClose }, t('close'))),
        }, h('div', { className: 'tbp-preview-wrap' },
          h('div', { className: 'tbp-preview-meta' },
            FileTypeIcon ? h(FileTypeIcon, { path: displayPath, size: 16 }) : null,
            PathLabel
              ? h(PathLabel, { path: displayPath, className: 'tbp-preview-path' })
              : h('span', { className: 'tbp-preview-path', title: displayPath }, displayPath),
            preview?.size !== undefined ? h(Tag, { tone: 'neutral' }, formatBytes(preview.size)) : null,
            modeOptions && SegmentedControl
              ? h(SegmentedControl, {
                id: 'tbp-pv-mode',
                label: t('previewTitle'),
                value: viewMode,
                options: modeOptions,
                onChange: setViewMode,
              })
              : modeOptions && SegmentedTabs
                ? h(SegmentedTabs, {
                  size: 'sm',
                  label: t('previewTitle'),
                  value: viewMode,
                  items: modeOptions.map(opt => ({ id: `tbp-pv-${opt.value}`, panelId: 'tbp-pv-body', value: opt.value, label: opt.label })),
                  onChange: setViewMode,
                })
                : null),
          loading ? h('div', { className: 'tbp-preview-empty', role: 'status' }, t('previewLoading')) : null,
          !loading && error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, `${t('previewFailed')}: ${error}`) : null,
          !loading && !error && preview?.truncated && !isImage ? h('div', { className: 'tbp-banner', 'data-tone': 'warn' },
            tf('previewTruncated', { size: formatBytes(preview.size) })) : null,
          !loading && !error && preview?.binary && !isImage ? h('div', { className: 'tbp-preview-empty tbp-preview-bin' },
            h('p', null, t('previewBinary')),
            nativeAvailable ? h(Button, {
              size: 'sm',
              variant: 'primary',
              icon: h(IconEyeOutlineRegular || IconRightUpOutlineRegular, { size: 13 }),
              onClick: openInNativeSidebar,
            }, t('previewOpenNative')) : null) : null,
          !loading && !error && preview && (!preview.binary || isImage) ? h('div', { id: 'tbp-pv-body', className: 'tbp-preview-body' },
            isImage && (viewMode !== 'raw' || !isSvgWithSource)
              ? h('div', { className: 'tbp-preview-img-wrap' },
                h('img', {
                  src: preview.rawUrl,
                  alt: preview.name || target.title || '',
                  className: 'tbp-preview-img',
                  onClick: () => onPreviewImage?.({ src: preview.rawUrl, alt: preview.name || target.title || '' }),
                }))
              : canRenderMd && viewMode === 'rendered'
                ? (DetailDocument && detailDocLabels && !String(preview.content || '').includes('/task-board/')
                  ? h('div', { className: 'tbp-preview-md' }, h(DetailDocument, {
                    state: { status: 'found', markdown: preview.content },
                    labels: detailDocLabels,
                    onRetry: () => setReloadSeq(n => n + 1),
                  }))
                  : h('div', { className: 'tbp-preview-md' }, h(MarkdownText, { text: preview.content, variant: 'compact', labels: markdownLabels(t), pathImages: specPathImages })))
                : canRenderJson && viewMode === 'rendered'
                  ? h('div', { className: 'tbp-preview-json' }, h(JsonTree, {
                    data: parsedJson,
                    label: target.title || preview?.name || t('previewTitle'),
                    expandTopLevel: true,
                    copyable: true,
                    labels: jsonTreeLabels,
                  }))
                  : renderCodeSurface()) : null))
      }

      function CanvasPreviewModal({ target, sessionId = null, onOpenInSidebar, onPreviewImage, onClose, showToast }) {
        const bridge = typeof window !== 'undefined' ? window.__DSH_CANVAS_PREVIEW__ : null
        const hasBridge = Boolean(bridge?.Sandbox && typeof bridge.fetchDetail === 'function')
        const [loading, setLoading] = React.useState(true)
        const [error, setError] = React.useState('')
        const [detail, setDetail] = React.useState(null)
        const [runtimeErr, setRuntimeErr] = React.useState('')
        const [tab, setTab] = React.useState('preview')
        const [reloadTick, setReloadTick] = React.useState(0)
        const [scheme, setScheme] = React.useState(() => ctx.get?.('theme')?.getTheme?.()?.active ?? 'light')

        React.useEffect(() => {
          if (!hasBridge) return undefined
          const syncTheme = () => setScheme(ctx.get?.('theme')?.getTheme?.()?.active ?? 'light')
          syncTheme()
          return ctx.on?.('theme/change', syncTheme)
        }, [hasBridge])

        const absPath = resolveResourceAbsPath(target.path, target.cwd || '')
        const effectiveCwd = (() => {
          if (target.cwd) return target.cwd
          if (absPath && absPath.startsWith('/')) {
            const marker = '/.dsh/canvases/'
            const idx = absPath.indexOf(marker)
            if (idx > 0) return absPath.slice(0, idx)
            const slash = absPath.lastIndexOf('/')
            if (slash > 0) return absPath.slice(0, slash)
          }
          return ''
        })()
        React.useEffect(() => {
          if (!hasBridge) return undefined
          let active = true
          setLoading(true)
          setError('')
          setRuntimeErr('')
          void bridge.fetchDetail({
            ...(effectiveCwd ? { cwd: effectiveCwd } : (sessionId ? { sessionId } : {})),
            path: absPath || target.path,
          }).then(
            record => {
              if (!active) return
              setDetail(record)
              setLoading(false)
            },
            err => {
              if (!active) return
              setDetail(null)
              setError(String(err?.message ?? err ?? t('canvasLoadFailed')))
              setLoading(false)
            },
          )
          return () => { active = false }
        }, [hasBridge, bridge, target.path, effectiveCwd, absPath, sessionId, reloadTick])

        if (!hasBridge) {
          return h(FilePreviewModal, { target, onPreviewImage, onClose, showToast })
        }

        const copyPath = async () => {
          const toCopy = detail?.path || absPath || target.path
          if (await copyToClipboard(toCopy)) showToast(t('linkCopiedPath'))
          else showToast(t('opFailed'), 'error')
        }

        const displayPath = detail?.relativePath || detail?.path || target.path
        const canOpenSidebar = Boolean(isCanvasPluginInstalled() && typeof onOpenInSidebar === 'function')
        const firstDiag = Array.isArray(detail?.diagnostics) && detail.diagnostics.length > 0
          ? (detail.diagnostics.find(d => d.severity === 'error') ?? detail.diagnostics[0])
          : null

        return h(Modal, {
          open: true,
          onClose,
          title: target.title || detail?.title || detail?.name || t('canvasPreviewTitle'),
          closeLabel: t('close'),
          className: 'tbp-modal tbp-modal-xl',
          contentClassName: 'tbp-modal-content',
          footer: h(React.Fragment, null,
            h(Button, { size: 'sm', variant: 'ghost', icon: h(IconRefreshOutlineRegular, { size: 13 }), onClick: () => setReloadTick(n => n + 1) }, t('refresh')),
            h(Button, { size: 'sm', variant: 'outline', icon: h(IconCopyOutlineRegular, { size: 13 }), onClick: () => void copyPath() }, t('previewCopyPath')),
            canOpenSidebar ? h(Button, {
              size: 'sm',
              variant: 'outline',
              icon: h(IconRightUpOutlineRegular, { size: 13 }),
              onClick: () => {
                onClose?.()
                onOpenInSidebar(detail?.path || absPath || target.path, target.cwd || '')
              },
            }, t('canvasOpenSidebar')) : null,
            h(Button, { size: 'sm', variant: 'primary', onClick: onClose }, t('close'))),
        }, h('div', { className: 'tbp-preview-wrap' },
          h('div', { className: 'tbp-preview-meta' },
            h('span', { className: 'tbp-preview-path', title: detail?.path || displayPath }, displayPath),
            detail?.kind ? h(Tag, { tone: 'info' }, detail.kind) : null,
            detail && SegmentedTabs ? h(SegmentedTabs, {
              size: 'sm',
              label: t('canvasPreviewTitle'),
              value: tab,
              items: [
                { id: 'tbp-cv-pv', panelId: 'tbp-cv-body', value: 'preview', label: t('canvasTabPreview') },
                { id: 'tbp-cv-src', panelId: 'tbp-cv-body', value: 'source', label: t('canvasTabSource') },
              ],
              onChange: setTab,
            }) : null),
          loading ? h('div', { className: 'tbp-preview-empty', role: 'status' }, t('previewLoading')) : null,
          !loading && error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, `${t('canvasLoadFailed')}: ${error}`) : null,
          !loading && !error && detail?.errorCount > 0 ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' },
            `${tf('canvasCompileErrors', { n: detail.errorCount })}${firstDiag?.message ? ` · ${firstDiag.message}` : ''}`) : null,
          !loading && !error && runtimeErr ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' },
            `${t('canvasRuntimeError')}: ${runtimeErr}`) : null,
          !loading && !error && detail ? h('div', { id: 'tbp-cv-body', className: 'tbp-canvas-body' },
            h('div', { className: 'tbp-canvas-stage', style: { display: tab === 'preview' ? 'flex' : 'none' } },
              h(bridge.Sandbox, {
                canvas: detail,
                scheme,
                visible: tab === 'preview',
                queryData: subs => bridge.queryData({
                  ...(effectiveCwd ? { cwd: effectiveCwd } : (sessionId ? { sessionId } : {})),
                  path: detail.path,
                  subscriptions: subs,
                }),
                onRuntimeError: msg => setRuntimeErr(msg || ''),
                onEscape: onClose,
              })),
            tab === 'source' ? h('div', { className: 'tbp-preview-body' },
              h('pre', { className: 'tbp-preview-pre' }, detail.source || '')) : null) : null))
      }

      function ResourcePickerModal({ task, project, mode = 'link', initialTab = 'memorial', allowImages = true, onLink, onPick, onClose, showToast }) {
        const isPickMode = mode === 'pick'
        const normalizedInitTab = initialTab === 'image' && !allowImages ? 'file' : (initialTab || 'memorial')
        const [tab, setTab] = React.useState(normalizedInitTab)
        const [query, setQuery] = React.useState('')
        const [manualPath, setManualPath] = React.useState('')
        const [manualTitle, setManualTitle] = React.useState('')
        const [memState, setMemState] = React.useState({ loading: true, available: true, items: [] })
        const [wsState, setWsState] = React.useState({ loading: true, error: '', cwd: project?.cwd || '', canvases: [], files: [], images: [] })
        const [linkingKey, setLinkingKey] = React.useState('')

        const linkedKeys = React.useMemo(() => {
          const set = new Set()
          if (isPickMode) return set
          for (const item of Array.isArray(task?.links) ? task.links : []) {
            set.add(`${item.kind}:${item.ref}`)
          }
          return set
        }, [task?.links, isPickMode])

        const loadAll = React.useCallback(() => {
          setMemState(prev => ({ ...prev, loading: true }))
          setWsState(prev => ({ ...prev, loading: true, error: '' }))
          void fetchMemorialList().then(res => {
            setMemState({ loading: false, available: res.available, items: res.items })
          })
          void fetchWorkspaceResources({ projectId: task?.projectId, cwd: project?.cwd || '' }).then(
            res => setWsState({ loading: false, error: '', cwd: res.cwd || project?.cwd || '', canvases: res.canvases, files: res.files, images: res.images }),
            err => setWsState(prev => ({ ...prev, loading: false, error: String(err?.message ?? err) })),
          )
        }, [task?.projectId, project?.cwd])

        React.useEffect(() => {
          loadAll()
        }, [loadAll])

        const q = query.trim().toLowerCase()
        const filteredMemorials = React.useMemo(() => memState.items.filter(m => !q
          || m.title.toLowerCase().includes(q)
          || m.id.toLowerCase().includes(q)
          || m.subtype.includes(q)), [memState.items, q])
        const filteredCanvases = React.useMemo(() => wsState.canvases.filter(c => !q
          || c.title.toLowerCase().includes(q)
          || c.ref.toLowerCase().includes(q)), [wsState.canvases, q])
        const filteredFiles = React.useMemo(() => wsState.files.filter(f => !q
          || f.title.toLowerCase().includes(q)
          || f.ref.toLowerCase().includes(q)), [wsState.files, q])
        const filteredImages = React.useMemo(() => wsState.images.filter(img => !q
          || img.title.toLowerCase().includes(q)
          || img.ref.toLowerCase().includes(q)), [wsState.images, q])

        const submitChoice = async payload => {
          if (isPickMode) {
            onPick?.(payload)
            onClose?.()
            return
          }
          const linkPayload = payload.kind === 'image'
            ? { kind: 'file', ref: payload.ref, title: payload.title, ...(payload.cwd ? { cwd: payload.cwd } : {}) }
            : payload
          const key = `${linkPayload.kind}:${linkPayload.ref}`
          if (linkingKey) return
          setLinkingKey(key)
          try {
            const ok = await onLink?.(linkPayload)
            if (ok) showToast(t('linkAdded'))
          } finally {
            setLinkingKey('')
          }
        }

        const submitManual = async e => {
          e?.preventDefault?.()
          const raw = manualPath.trim()
          if (!raw || linkingKey) return
          if (tab === 'github') {
            const shortMatch = /^([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)#(\d+)$/.exec(raw)
            const ref = shortMatch ? `https://github.com/${shortMatch[1]}/issues/${shortMatch[2]}` : raw
            if (!/^https?:\/\/\S/i.test(ref)) {
              showToast(t('linkGithubInvalid'), 'error')
              return
            }
            const subtype = /\/pull\/\d+/i.test(ref) ? 'pr' : (/\/issues\/\d+/i.test(ref) ? 'issue' : undefined)
            const cleanTitle = manualTitle.trim()
            const ok = await onLink?.({
              kind: 'github',
              ref,
              ...(subtype ? { subtype } : {}),
              ...(cleanTitle ? { title: cleanTitle } : {}),
            })
            if (ok) {
              setManualPath('')
              setManualTitle('')
              showToast(t('linkAdded'))
            }
            return
          }
          const resolvedCwd = wsState.cwd || project?.cwd || undefined
          if (isPickMode) {
            const kind = tab === 'canvas' ? 'canvas' : (tab === 'image' ? 'image' : 'file')
            const title = raw.split(/[\\/]/).pop() || raw
            onPick?.({
              kind,
              ref: raw,
              title,
              ...(resolvedCwd ? { cwd: resolvedCwd } : {}),
              ...(kind === 'image' ? { rawUrl: resolveImageSrc(raw, resolvedCwd || '') } : {}),
            })
            onClose?.()
            return
          }
          const kind = tab === 'canvas' ? 'canvas' : 'file'
          const ok = await onLink?.({
            kind,
            ref: raw,
            cwd: resolvedCwd,
          })
          if (ok) {
            setManualPath('')
            showToast(t('linkAdded'))
          }
        }

        const renderRow = ({ key, kind, subtype, title, subtitle, thumbUrl, payload }) => {
          const checkKind = !isPickMode && kind === 'image' ? 'file' : kind
          const linked = !isPickMode && linkedKeys.has(`${checkKind}:${payload.ref}`)
          const isBusy = linkingKey === `${checkKind}:${payload.ref}`
          return h('button', {
            key,
            type: 'button',
            className: `tbp-res-item${linked ? ' is-linked' : ''}`,
            disabled: Boolean(linkingKey),
            onClick: () => void submitChoice(payload),
          },
          thumbUrl
            ? h('span', { className: 'tbp-res-thumb' }, h('img', { src: thumbUrl, alt: '', loading: 'lazy' }))
            : h('span', { className: 'tbp-res-ico' }, h(ResourceIcon, { kind, subtype, size: 15 })),
          h('span', { className: 'tbp-res-copy' },
            h('span', { className: 'tbp-res-title' }, title),
            subtitle ? h('span', { className: 'tbp-res-sub' }, subtitle) : null),
          h('span', { className: 'tbp-res-tail' },
            kind === 'memorial' ? h(Tag, { tone: subtype === 'board' ? 'info' : 'neutral' }, t(subtype === 'board' ? 'linkTypeBoard' : 'linkTypeDoc')) : null,
            linked ? h(Tag, { tone: 'success' }, t('linkAlreadyLinked')) : null,
            isBusy ? h('span', { className: 'tbp-count-pill' }, '…') : null))
        }

        const tabItems = [
          { id: 'tbp-lk-mem', panelId: 'tbp-lk-panel', value: 'memorial', label: t('linkTabMemorial') },
          { id: 'tbp-lk-cv', panelId: 'tbp-lk-panel', value: 'canvas', label: t('linkTabCanvas') },
          { id: 'tbp-lk-file', panelId: 'tbp-lk-panel', value: 'file', label: t('linkTabFile') },
          ...(allowImages ? [{ id: 'tbp-lk-img', panelId: 'tbp-lk-panel', value: 'image', label: t('linkTabImage') }] : []),
          ...(!isPickMode ? [{ id: 'tbp-lk-gh', panelId: 'tbp-lk-panel', value: 'github', label: t('linkTabGithub') }] : []),
        ]

        return h(Modal, {
          open: true,
          onClose,
          title: t(isPickMode ? 'pickResourceModalTitle' : 'linkResourceModalTitle'),
          closeLabel: t('close'),
          className: 'tbp-modal tbp-modal-lg',
          contentClassName: 'tbp-modal-content',
          footer: h(React.Fragment, null,
            h(Button, { size: 'sm', variant: 'ghost', icon: h(IconRefreshOutlineRegular, { size: 13 }), onClick: loadAll }, t('linkRefresh')),
            h(Button, { size: 'sm', variant: isPickMode ? 'outline' : 'primary', onClick: onClose }, t(isPickMode ? 'cancel' : 'linkDone'))),
        }, h('div', { className: 'tbp-picker' },
          SegmentedTabs ? h(SegmentedTabs, {
            size: 'sm',
            label: t(isPickMode ? 'pickResourceModalTitle' : 'linkResourceModalTitle'),
            value: tab,
            items: tabItems,
            onChange: next => { setTab(next); setManualPath(''); setManualTitle('') },
          }) : null,
          tab !== 'github' ? h('div', { className: 'tbp-picker-search' },
            h(Input, {
              className: 'tbp-input',
              value: query,
              placeholder: t('linkSearchPlaceholder'),
              'aria-label': t('linkSearchPlaceholder'),
              icon: h(IconSearchOutlineRegular, { size: 13 }),
              onChange: e => setQuery(e.target.value),
            })) : null,
          h('div', { id: 'tbp-lk-panel', className: 'tbp-picker-list' },
            tab === 'memorial' ? (
              memState.loading
                ? h('div', { className: 'tbp-picker-empty', role: 'status' }, t('linkLoading'))
                : !memState.available
                  ? h('div', { className: 'tbp-picker-empty' }, t('linkMemorialUnavailable'))
                  : filteredMemorials.length === 0
                    ? h('div', { className: 'tbp-picker-empty' }, t('linkNoMemorials'))
                    : filteredMemorials.map(m => renderRow({
                      key: `mem:${m.id}`,
                      kind: 'memorial',
                      subtype: m.subtype,
                      title: m.title,
                      subtitle: m.id,
                      payload: {
                        kind: 'memorial',
                        ref: m.id,
                        title: m.title,
                        subtype: m.subtype,
                        ...(m.workspacePath ? { cwd: m.workspacePath } : {}),
                      },
                    }))
            ) : null,
            tab === 'canvas' ? (
              wsState.loading
                ? h('div', { className: 'tbp-picker-empty', role: 'status' }, t('linkLoading'))
                : wsState.error
                  ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, wsState.error)
                  : filteredCanvases.length === 0
                    ? h('div', { className: 'tbp-picker-empty' }, t('linkNoCanvases'))
                    : filteredCanvases.map(c => renderRow({
                      key: `cv:${c.ref}`,
                      kind: 'canvas',
                      title: c.title,
                      subtitle: c.ref,
                      payload: { kind: 'canvas', ref: c.ref, title: c.title, cwd: c.cwd || wsState.cwd || undefined },
                    }))
            ) : null,
            tab === 'file' ? (
              wsState.loading
                ? h('div', { className: 'tbp-picker-empty', role: 'status' }, t('linkLoading'))
                : wsState.error
                  ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, wsState.error)
                  : filteredFiles.length === 0
                    ? h('div', { className: 'tbp-picker-empty' }, t('linkNoFiles'))
                    : filteredFiles.map(f => renderRow({
                      key: `file:${f.ref}`,
                      kind: 'file',
                      title: f.title,
                      subtitle: f.ref,
                      payload: { kind: 'file', ref: f.ref, title: f.title, cwd: f.cwd || wsState.cwd || undefined },
                    }))
            ) : null,
            tab === 'image' && allowImages ? (
              wsState.loading
                ? h('div', { className: 'tbp-picker-empty', role: 'status' }, t('linkLoading'))
                : wsState.error
                  ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, wsState.error)
                  : filteredImages.length === 0
                    ? h('div', { className: 'tbp-picker-empty' }, t('linkNoImages'))
                    : filteredImages.map(img => renderRow({
                      key: `img:${img.ref}`,
                      kind: 'image',
                      title: img.title,
                      subtitle: img.ref,
                      thumbUrl: img.rawUrl,
                      payload: {
                        kind: 'image',
                        ref: img.ref,
                        title: img.title,
                        cwd: img.cwd || wsState.cwd || undefined,
                        rawUrl: img.rawUrl,
                      },
                    }))
            ) : null,
            tab === 'github' && !isPickMode ? h('div', { className: 'tbp-picker-empty' }, t('linkGithubHint')) : null),
          tab === 'github' && !isPickMode ? h('form', { className: 'tbp-form', onSubmit: submitManual },
            h(Input, {
              className: 'tbp-input',
              value: manualPath,
              disabled: Boolean(linkingKey),
              placeholder: t('linkManualGithubPh'),
              'aria-label': t('linkManualGithubPh'),
              onChange: e => setManualPath(e.target.value),
              onKeyDown: e => { if (e.key === 'Enter' && !isComposingEvent(e)) { e.preventDefault(); void submitManual() } },
            }),
            h('div', { className: 'tbp-inline-add' },
              h(Input, {
                className: 'tbp-input',
                value: manualTitle,
                disabled: Boolean(linkingKey),
                placeholder: t('linkGithubTitlePh'),
                'aria-label': t('linkGithubTitlePh'),
                onChange: e => setManualTitle(e.target.value),
                onKeyDown: e => { if (e.key === 'Enter' && !isComposingEvent(e)) { e.preventDefault(); void submitManual() } },
              }),
              h(Button, { size: 'sm', variant: 'primary', disabled: Boolean(linkingKey) || !manualPath.trim(), onClick: () => void submitManual() }, t('linkAddGithub')))) : null,
          tab !== 'memorial' && tab !== 'github' ? h('form', { className: 'tbp-inline-add', onSubmit: submitManual },
            h(Input, {
              className: 'tbp-input',
              value: manualPath,
              disabled: Boolean(linkingKey),
              placeholder: tab === 'canvas' ? t('linkManualCanvasPh') : (tab === 'image' ? t('linkManualImagePh') : t('linkManualFilePh')),
              'aria-label': tab === 'canvas' ? t('linkManualCanvasPh') : (tab === 'image' ? t('linkManualImagePh') : t('linkManualFilePh')),
              onChange: e => setManualPath(e.target.value),
              onKeyDown: e => { if (e.key === 'Enter' && !isComposingEvent(e)) { e.preventDefault(); void submitManual() } },
            }),
            h(Button, { size: 'sm', variant: 'outline', disabled: Boolean(linkingKey) || !manualPath.trim(), onClick: () => void submitManual() }, t(isPickMode ? 'pickResourceManualBtn' : 'linkAddManual'))) : null))
      }

      function LabelManagerPopover({
        availLabels,
        selectedIds,
        busy,
        onToggle,
        onCreateAndAdd,
        onDeleteLabel,
        countOtherTasks,
        triggerLabel,
        compact = false,
      }) {
        const [open, setOpen] = React.useState(false)
        const [query, setQuery] = React.useState('')
        const [confirmDelId, setConfirmDelId] = React.useState(null)
        const [pos, setPos] = React.useState(null)
        const triggerRef = React.useRef(null)
        const popRef = React.useRef(null)
        const inputRef = React.useRef(null)

        const closePopover = React.useCallback((returnFocus = false) => {
          setOpen(false)
          setQuery('')
          setConfirmDelId(null)
          if (returnFocus) triggerRef.current?.focus({ preventScroll: true })
        }, [])

        const updatePos = React.useCallback(() => {
          const el = triggerRef.current
          if (!el || typeof window === 'undefined') return
          const rect = el.getBoundingClientRect()
          const vw = window.innerWidth || 1024
          const vh = window.innerHeight || 768
          const popW = Math.min(248, Math.max(180, vw - 24))
          const maxH = Math.min(360, Math.max(160, vh - 32))
          const popH = Math.min(popRef.current?.offsetHeight || 296, maxH)
          let left = rect.left
          if (left + popW > vw - 12) left = Math.max(12, rect.right - popW)
          if (left < 12) left = 12
          const spaceBelow = vh - rect.bottom - 12
          const openUp = spaceBelow < Math.min(210, popH) && rect.top > spaceBelow
          const top = openUp
            ? Math.max(12, rect.top - Math.min(popH, rect.top - 12) - 6)
            : Math.max(12, Math.min(vh - popH - 12, rect.bottom + 6))
          const inModal = Boolean(el.closest?.('[role="dialog"], .tbp-modal'))
          setPos({ left, top, width: popW, inModal })
        }, [])

        React.useEffect(() => {
          if (!open) return undefined
          updatePos()
          const raf = typeof window !== 'undefined' && window.requestAnimationFrame
            ? window.requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }))
            : 0
          const onPointerDown = e => {
            const target = e.target
            if (popRef.current?.contains(target) || triggerRef.current?.contains(target)) return
            closePopover(false)
          }
          const onKeyDown = e => {
            if (isComposingEvent(e)) return
            if (e.key === 'Escape') {
              e.preventDefault()
              e.stopPropagation()
              closePopover(true)
            }
          }
          const onReposition = () => updatePos()
          document.addEventListener('pointerdown', onPointerDown, true)
          window.addEventListener('keydown', onKeyDown, true)
          window.addEventListener('resize', onReposition)
          window.addEventListener('scroll', onReposition, true)
          return () => {
            if (raf) window.cancelAnimationFrame(raf)
            document.removeEventListener('pointerdown', onPointerDown, true)
            window.removeEventListener('keydown', onKeyDown, true)
            window.removeEventListener('resize', onReposition)
            window.removeEventListener('scroll', onReposition, true)
          }
        }, [open, updatePos, closePopover])

        const trimmed = query.trim()
        const lower = trimmed.toLowerCase()
        const filtered = lower
          ? availLabels.filter(l => l.name.toLowerCase().includes(lower))
          : availLabels
        const exactMatch = lower ? availLabels.find(l => l.name.toLowerCase() === lower) ?? null : null
        const confirmDelLabel = confirmDelId ? availLabels.find(l => l.id === confirmDelId) ?? null : null
        const confirmOtherCount = confirmDelLabel ? countOtherTasks(confirmDelLabel.id) : 0

        const handleSubmitQuery = async () => {
          if (!trimmed || busy) return
          if (exactMatch) {
            await onToggle(exactMatch.id)
            setQuery('')
            return
          }
          const ok = await onCreateAndAdd(trimmed)
          if (ok) setQuery('')
        }

        const popoverNode = open ? h('div', {
          ref: popRef,
          className: `tbp-lbl-pop${pos?.inModal ? ' is-in-modal' : ''}`,
          role: 'dialog',
          'aria-label': t('propLabels'),
          style: pos ? { left: `${pos.left}px`, top: `${pos.top}px`, width: `${pos.width}px` } : undefined,
        },
        h('div', { className: 'tbp-lbl-pop-search' },
          h(Input, {
            ref: inputRef,
            className: 'tbp-input',
            value: query,
            disabled: busy,
            placeholder: t('specLabelFilterPh'),
            'aria-label': t('specLabelFilterPh'),
            onChange: e => setQuery(e.target.value),
            onKeyDown: e => {
              if (isComposingEvent(e)) return
              if (e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
                closePopover(true)
              } else if (e.key === 'Enter') {
                e.preventDefault()
                void handleSubmitQuery()
              }
            },
          })),
        confirmDelLabel ? h('div', { className: 'tbp-lbl-pop-confirm', role: 'alert' },
          h('span', null, confirmOtherCount > 0
            ? tf('deleteLabelUsedConfirm', { name: confirmDelLabel.name, n: confirmOtherCount })
            : tf('deleteLabelBoardConfirm', { name: confirmDelLabel.name })),
          h('div', { className: 'tbp-lbl-pop-confirm-acts' },
            h(Button, { size: 'sm', variant: 'outline', onClick: () => setConfirmDelId(null) }, t('cancel')),
            h(Button, {
              size: 'sm',
              variant: 'primary',
              className: 'tbp-danger-fill',
              disabled: busy,
              onClick: async () => {
                const ok = await onDeleteLabel(confirmDelLabel.id)
                if (ok) setConfirmDelId(null)
              },
            }, t('delete')))) : null,
        h('div', { className: 'tbp-lbl-pop-list' },
          filtered.length === 0 && !trimmed
            ? h('div', { className: 'tbp-lbl-pop-empty' }, t('specLabelEmpty'))
            : filtered.map(lbl => {
              const selected = selectedIds.includes(lbl.id)
              return h('div', { key: lbl.id, className: `tbp-lbl-pop-row${selected ? ' is-selected' : ''}` },
                h('button', {
                  type: 'button',
                  className: 'tbp-lbl-pop-toggle',
                  disabled: busy,
                  'aria-pressed': selected,
                  onClick: () => void onToggle(lbl.id),
                },
                h('span', { className: 'tbp-label-dot', style: { '--lbl-c': lbl.color } }),
                h('span', { className: 'tbp-lbl-pop-name' }, lbl.name),
                selected ? h('span', { className: 'tbp-lbl-pop-chk' }, h(IconCheck, { size: 12 })) : null),
                wrapTip(t('deleteLabel'), h('button', {
                  type: 'button',
                  className: 'tbp-lbl-pop-del',
                  disabled: busy,
                  'aria-label': tf('deleteLabelAria', { name: lbl.name }),
                  onClick: e => {
                    e.stopPropagation()
                    setConfirmDelId(prev => (prev === lbl.id ? null : lbl.id))
                  },
                }, h(IconTrashOutlineRegular, { size: 11 })), 'top'))
            })),
        trimmed && !exactMatch ? h('button', {
          type: 'button',
          className: 'tbp-lbl-pop-create',
          disabled: busy,
          onClick: () => void handleSubmitQuery(),
        }, h(IconPlusOutlineRegular, { size: 12 }), tf('specLabelCreateRow', { name: trimmed })) : null) : null

        return h(React.Fragment, null,
          h('button', {
            ref: triggerRef,
            type: 'button',
            className: compact ? 'tbp-prop-pill is-add' : 'tbp-kv-add-lbl',
            disabled: busy,
            'aria-haspopup': 'dialog',
            'aria-expanded': open,
            'aria-label': t('specAddLabel'),
            onClick: e => {
              e.stopPropagation()
              if (open) closePopover(false)
              else { setOpen(true); setConfirmDelId(null) }
            },
          }, h(IconPlusOutlineRegular, { size: 11 }), triggerLabel ? h('span', null, triggerLabel) : null),
          popoverNode && ReactDOM && typeof document !== 'undefined' && document.body
            ? ReactDOM.createPortal(popoverNode, document.body)
            : popoverNode)
      }

      function TaskDetailsBody({
        task,
        state,
        runtime,
        tasksById,
        capabilities,
        variant = 'drawer',
        railOpen = true,
        initialEditSpec = false,
        editSpecNonce = 0,
        onSpecDirtyChange,
        onSpecSaveStateChange,
        onActiveSpecChange,
        workspaceApiRef,
        onOpenSpecView,
        onPreviewImage,
        canEmbedChat = false,
        activeSessionId = null,
        onSelectSessionId,
        onFocusEmbeddedSession,
        onSelectTask,
        onOpenStartChat,
        onOpenParentPalette,
        onOpenSession,
        onTaskContextMenu,
        onDeleteTask,
        showToast,
        className = 'tbp-drawer-body',
      }) {
        const isSpecLayout = variant === 'spec'
        const canUploadImage = Boolean(capabilities?.attachments)
        const project = state.projects.find(p => p.id === task.projectId) ?? state.projects[0]
        const identifier = `${project?.key ?? 'TASK'}-${task.number}`
        const parentTask = task.parentTaskId ? tasksById.get(task.parentTaskId) ?? null : null
        const projectStages = React.useMemo(() => stagesForProject(state, task.projectId), [state, task.projectId])
        const availLabels = React.useMemo(() => labelsForProject(state, task.projectId), [state, task.projectId])
        const stageById = React.useMemo(() => new Map(state.stages.map(s => [s.id, s])), [state.stages])
        const currentStage = stageById.get(task.statusId) ?? null
        const isClosedTask = Boolean(currentStage && isClosedCategory(currentStage.category))
        const pipelineStages = React.useMemo(
          () => projectStages.filter(s => s.category !== 'cancelled'),
          [projectStages],
        )
        const nextLogicalStage = React.useMemo(
          () => getNextLogicalStage(projectStages, currentStage),
          [projectStages, currentStage],
        )
        const taskRt = getTaskRuntime(task, runtime)

        const subtasks = React.useMemo(
          () => state.tasks
            .filter(tk => tk.parentTaskId === task.id)
            .toSorted((a, b) => (a.position - b.position) || (a.createdAt - b.createdAt)),
          [state.tasks, task.id],
        )
        const subtasksDone = subtasks.filter(s => stageById.get(s.statusId)?.category === 'completed').length

        const [title, setTitle] = React.useState(task.title)
        const [activeSpecMd, setActiveSpecMd] = React.useState(task.description)
        const [specSaveState, setSpecSaveState] = React.useState('idle')
        const [specDirty, setSpecDirty] = React.useState(false)
        const [specTelemetry, setSpecTelemetry] = React.useState(null)
        const [confirmReload, setConfirmReload] = React.useState(false)
        const [confirmUnlinkTarget, setConfirmUnlinkTarget] = React.useState(null)
        const [editorNonce, setEditorNonce] = React.useState(0)
        const [conflict, setConflict] = React.useState(false)
        const [externalNotice, setExternalNotice] = React.useState(false)
        const [pendingProjectId, setPendingProjectId] = React.useState(null)
        const [subtaskComposerOpen, setSubtaskComposerOpen] = React.useState(false)
        const [newSubtaskText, setNewSubtaskText] = React.useState('')
        const [noteComposerOpen, setNoteComposerOpen] = React.useState(false)
        const [noteText, setNoteText] = React.useState('')
        const [editNoteId, setEditNoteId] = React.useState(null)
        const [editNoteText, setEditNoteText] = React.useState('')
        const [confirmDelNoteId, setConfirmDelNoteId] = React.useState(null)
        const [confirmDelSubId, setConfirmDelSubId] = React.useState(null)
        const [linkChatOpen, setLinkChatOpen] = React.useState(false)
        const [pickerState, setPickerState] = React.useState(null)
        const [previewTarget, setPreviewTarget] = React.useState(null)
        const [canvasPreviewTarget, setCanvasPreviewTarget] = React.useState(null)
        const [evComposerOpen, setEvComposerOpen] = React.useState(false)
        const [evEditId, setEvEditId] = React.useState(null)
        const [evKind, setEvKind] = React.useState('check')
        const [evCustomKind, setEvCustomKind] = React.useState('')
        const [evSummary, setEvSummary] = React.useState('')
        const [evUri, setEvUri] = React.useState('')
        const [evUriOpen, setEvUriOpen] = React.useState(false)
        const [evAttachments, setEvAttachments] = React.useState([])
        const [evUploading, setEvUploading] = React.useState(false)
        const [evError, setEvError] = React.useState(null)
        const [noteUploading, setNoteUploading] = React.useState(false)
        const [asBuiltFlash, setAsBuiltFlash] = React.useState(false)
        const [syncSpecBusy, setSyncSpecBusy] = React.useState(false)
        const [asBuiltBusy, setAsBuiltBusy] = React.useState(false)
        const [confirmPublishSpec, setConfirmPublishSpec] = React.useState(null)
        const [asBuiltPreview, setAsBuiltPreview] = React.useState(null)
        const [pendingForceComplete, setPendingForceComplete] = React.useState(null)
        const [busy, setBusy] = React.useState(false)
        const [hardBusy, setHardBusy] = React.useState(false)

        const lastTaskIdRef = React.useRef(task.id)
        const latestVersionRef = React.useRef(task.version)
        const lastSavedDescRef = React.useRef(task.description)
        const draftDescRef = React.useRef(task.description)
        const saveFlightRef = React.useRef({ inFlight: false, pending: null, waiters: [] })
        const autosaveTimerRef = React.useRef(null)
        const savedBadgeTimerRef = React.useRef(null)
        const asBuiltFlashTimerRef = React.useRef(null)
        const specSaveStateRef = React.useRef('idle')
        const isSpecLayoutRef = React.useRef(isSpecLayout)
        const titleRef = React.useRef(title)
        const baseTitleRef = React.useRef(task.title)
        const savingTitleRef = React.useRef(false)
        const titleInputRef = React.useRef(null)
        const editorApiRef = React.useRef(null)
        const subtaskInputRef = React.useRef(null)
        const noteInputRef = React.useRef(null)
        const editNoteInputRef = React.useRef(null)
        const noteFileInputRef = React.useRef(null)
        const noteUploadTargetRef = React.useRef('new')
        const evSummaryInputRef = React.useRef(null)
        const evFileInputRef = React.useRef(null)
        const specSecRef = React.useRef(null)
        const subtasksSecRef = React.useRef(null)
        const acceptanceSecRef = React.useRef(null)
        const evidencesSecRef = React.useRef(null)
        const chatsSecRef = React.useRef(null)
        const linksSecRef = React.useRef(null)
        const timelineSecRef = React.useRef(null)

        titleRef.current = title
        isSpecLayoutRef.current = isSpecLayout

        const clearSpecTimers = React.useCallback(() => {
          if (autosaveTimerRef.current) {
            clearTimeout(autosaveTimerRef.current)
            autosaveTimerRef.current = null
          }
          if (savedBadgeTimerRef.current) {
            clearTimeout(savedBadgeTimerRef.current)
            savedBadgeTimerRef.current = null
          }
          if (asBuiltFlashTimerRef.current) {
            clearTimeout(asBuiltFlashTimerRef.current)
            asBuiltFlashTimerRef.current = null
          }
        }, [])

        const updateSpecSaveState = React.useCallback(next => {
          if (savedBadgeTimerRef.current) {
            clearTimeout(savedBadgeTimerRef.current)
            savedBadgeTimerRef.current = null
          }
          specSaveStateRef.current = next
          setSpecSaveState(next)
          onSpecSaveStateChange?.(next)
          const dirty = next === 'dirty' || next === 'saving' || next === 'error' || next === 'conflict'
          setSpecDirty(dirty)
          onSpecDirtyChange?.(dirty)
          if (next === 'saved') {
            savedBadgeTimerRef.current = setTimeout(() => {
              savedBadgeTimerRef.current = null
              if (specSaveStateRef.current === 'saved') {
                specSaveStateRef.current = 'idle'
                setSpecSaveState('idle')
                onSpecSaveStateChange?.('idle')
              }
            }, 2400)
          }
        }, [onSpecDirtyChange, onSpecSaveStateChange])

        const waitForSpecFlight = React.useCallback(() => {
          if (!saveFlightRef.current.inFlight) return Promise.resolve()
          return new Promise(resolve => { saveFlightRef.current.waiters.push(resolve) })
        }, [])

        const flushSpecSave = React.useCallback(async explicitMd => {
          if (autosaveTimerRef.current) {
            clearTimeout(autosaveTimerRef.current)
            autosaveTimerRef.current = null
          }
          const taskId = lastTaskIdRef.current
          const rawMd = explicitMd !== undefined
            ? explicitMd
            : (editorApiRef.current?.getMarkdown?.() ?? draftDescRef.current)
          const targetMd = String(rawMd ?? '')
          draftDescRef.current = targetMd
          setActiveSpecMd(targetMd)
          onActiveSpecChange?.(targetMd)

          if (specSaveStateRef.current === 'conflict') return false
          if (targetMd === lastSavedDescRef.current && !saveFlightRef.current.inFlight && saveFlightRef.current.pending === null) {
            if (specSaveStateRef.current === 'dirty' || specSaveStateRef.current === 'error') updateSpecSaveState('idle')
            return true
          }

          if (saveFlightRef.current.inFlight) {
            saveFlightRef.current.pending = targetMd
            return new Promise(resolve => { saveFlightRef.current.waiters.push(resolve) })
          }

          saveFlightRef.current.inFlight = true
          let mdToSave = targetMd
          let overallOk = true
          try {
            while (mdToSave !== null) {
              if (lastTaskIdRef.current !== taskId) { overallOk = false; break }
              if (mdToSave === lastSavedDescRef.current) {
                mdToSave = saveFlightRef.current.pending
                saveFlightRef.current.pending = null
                continue
              }
              updateSpecSaveState('saving')
              const res = await execOp({
                action: 'update_task',
                taskId,
                expectedVersion: latestVersionRef.current,
                description: mdToSave,
              })
              if (lastTaskIdRef.current !== taskId) { overallOk = false; break }
              if (!res.ok) {
                overallOk = false
                saveFlightRef.current.pending = null
                if (isConflictResult(res)) {
                  setConflict(true)
                  updateSpecSaveState('conflict')
                } else {
                  updateSpecSaveState('error')
                  showToast(`${t('specSaveError')}: ${res.message}`, 'error')
                }
                break
              }
              const returnedTask = res.data?.result?.task
                ?? res.data?.state?.tasks?.find(tk => tk.id === taskId)
                ?? store.getSnapshot().state?.tasks?.find(tk => tk.id === taskId)
              if (returnedTask && Number.isFinite(returnedTask.version)) {
                latestVersionRef.current = Math.max(latestVersionRef.current, returnedTask.version)
              } else {
                latestVersionRef.current += 1
              }
              lastSavedDescRef.current = mdToSave
              setConflict(false)
              setExternalNotice(false)
              if (saveFlightRef.current.pending !== null && saveFlightRef.current.pending !== lastSavedDescRef.current) {
                mdToSave = saveFlightRef.current.pending
                saveFlightRef.current.pending = null
              } else {
                saveFlightRef.current.pending = null
                mdToSave = null
              }
            }
            if (overallOk && lastTaskIdRef.current === taskId) {
              if (draftDescRef.current === lastSavedDescRef.current) updateSpecSaveState('saved')
              else updateSpecSaveState('dirty')
            }
          } finally {
            saveFlightRef.current.inFlight = false
            const waiters = saveFlightRef.current.waiters.splice(0)
            for (const resolve of waiters) resolve(overallOk)
          }
          return overallOk
        }, [onActiveSpecChange, showToast, updateSpecSaveState])

        const handleSpecChange = React.useCallback(nextMd => {
          const normalized = String(nextMd ?? '')
          draftDescRef.current = normalized
          setActiveSpecMd(normalized)
          onActiveSpecChange?.(normalized)
          if (specSaveStateRef.current === 'conflict') return
          if (normalized === lastSavedDescRef.current && !saveFlightRef.current.inFlight && saveFlightRef.current.pending === null) {
            if (autosaveTimerRef.current) {
              clearTimeout(autosaveTimerRef.current)
              autosaveTimerRef.current = null
            }
            if (specSaveStateRef.current === 'dirty') updateSpecSaveState('idle')
            return
          }
          if (!saveFlightRef.current.inFlight) updateSpecSaveState('dirty')
          if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current)
          autosaveTimerRef.current = setTimeout(() => {
            autosaveTimerRef.current = null
            void flushSpecSave()
          }, 1200)
        }, [flushSpecSave, onActiveSpecChange, updateSpecSaveState])

        const handleEditorDirtyChange = React.useCallback(dirty => {
          if (!dirty && draftDescRef.current === lastSavedDescRef.current && specSaveStateRef.current === 'dirty') {
            updateSpecSaveState('idle')
          }
        }, [updateSpecSaveState])

        React.useEffect(() => {
          if (isSpecLayout && initialEditSpec) {
            const raf = typeof window !== 'undefined' && window.requestAnimationFrame
              ? window.requestAnimationFrame(() => editorApiRef.current?.focus?.())
              : 0
            return () => { if (raf) window.cancelAnimationFrame(raf) }
          }
          return undefined
        }, [isSpecLayout, initialEditSpec, editSpecNonce])

        React.useEffect(() => () => {
          clearSpecTimers()
          if (
            isSpecLayoutRef.current
            && draftDescRef.current !== lastSavedDescRef.current
            && specSaveStateRef.current !== 'conflict'
            && !saveFlightRef.current.inFlight
          ) {
            void execOp({
              action: 'update_task',
              taskId: lastTaskIdRef.current,
              expectedVersion: latestVersionRef.current,
              description: draftDescRef.current,
            })
          }
          onSpecDirtyChange?.(false)
          onSpecSaveStateChange?.('idle')
        }, [clearSpecTimers, onSpecDirtyChange, onSpecSaveStateChange])

        React.useEffect(() => {
          if (lastTaskIdRef.current !== task.id) {
            clearSpecTimers()
            saveFlightRef.current = { inFlight: false, pending: null, waiters: [] }
            lastTaskIdRef.current = task.id
            latestVersionRef.current = task.version
            lastSavedDescRef.current = task.description
            draftDescRef.current = task.description
            baseTitleRef.current = task.title
            setTitle(task.title)
            setActiveSpecMd(task.description)
            onActiveSpecChange?.(task.description)
            setSpecTelemetry(null)
            updateSpecSaveState('idle')
            setConfirmReload(false)
            setConfirmUnlinkTarget(null)
            setConflict(false)
            setExternalNotice(false)
            setPendingProjectId(null)
            setSubtaskComposerOpen(false)
            setNewSubtaskText('')
            setNoteComposerOpen(false)
            setNoteText('')
            setEditNoteId(null)
            setConfirmDelNoteId(null)
            setConfirmDelSubId(null)
            setPickerState(null)
            setPreviewTarget(null)
            setCanvasPreviewTarget(null)
            setEvComposerOpen(false)
            setEvEditId(null)
            setEvCustomKind('')
            setEvSummary('')
            setEvUri('')
            setEvUriOpen(false)
            setEvAttachments([])
            setEvUploading(false)
            setEvError(null)
            setNoteUploading(false)
            setAsBuiltFlash(false)
            setPendingForceComplete(null)
          } else {
            const titleWasDirty = titleRef.current.trim() !== baseTitleRef.current
            baseTitleRef.current = task.title
            if (!titleWasDirty) setTitle(task.title)

            if (task.description === lastSavedDescRef.current) {
              if (task.version > latestVersionRef.current) {
                latestVersionRef.current = task.version
              }
            } else {
              const localSpecDirty = draftDescRef.current !== lastSavedDescRef.current
                || saveFlightRef.current.inFlight
                || saveFlightRef.current.pending !== null
              if (!localSpecDirty) {
                if (task.version > latestVersionRef.current) latestVersionRef.current = task.version
                lastSavedDescRef.current = task.description
                draftDescRef.current = task.description
                setActiveSpecMd(task.description)
                onActiveSpecChange?.(task.description)
                setExternalNotice(false)
                setConflict(false)
                if (specSaveStateRef.current !== 'idle') updateSpecSaveState('idle')
              } else {
                setExternalNotice(true)
              }
            }
          }
        }, [task.id, task.version, task.title, task.description, clearSpecTimers, onActiveSpecChange, updateSpecSaveState])

        const mutate = React.useCallback(async (op, toastMsg = null) => {
          const isMoveOp = Boolean(op && (op.action === 'update_task' || op.action === 'move_task') && op.statusId && op.forceComplete !== true)
          if (isMoveOp) {
            const targetTask = tasksById.get(op.taskId) ?? (op.taskId === task.id ? task : null)
            const curSt = targetTask ? stageById.get(targetTask.statusId) : null
            const nextSt = stageById.get(op.statusId)
            if (targetTask && nextSt?.category === 'completed' && curSt?.category !== 'completed') {
              const missing = getMissingRequiredEvidences(state, targetTask, op.projectId ?? targetTask.projectId)
              if (missing.length > 0) {
                const targetProj = state.projects.find(p => p.id === (op.projectId ?? targetTask.projectId))
                setPendingForceComplete({
                  op,
                  identifier: `${targetProj?.key ?? 'TASK'}-${targetTask.number}`,
                  stageName: displayStageName(nextSt.name),
                  missing,
                  toastMsg,
                })
                return false
              }
            }
          }
          setBusy(true)
          let nextOp = op
          if (nextOp && nextOp.taskId === task.id && (nextOp.action === 'update_task' || nextOp.action === 'delete_task' || nextOp.action === 'publish_spec' || nextOp.action === 'add_evidence' || nextOp.action === 'delete_evidence')) {
            await waitForSpecFlight()
            if (Object.hasOwn(nextOp, 'expectedVersion')) {
              nextOp = { ...nextOp, expectedVersion: latestVersionRef.current }
            }
          }
          const res = await execOp(nextOp)
          setBusy(false)
          if (!res.ok) {
            if (res.code === 'missing_evidences' && nextOp && nextOp.forceComplete !== true) {
              const targetTask = tasksById.get(nextOp.taskId) ?? (nextOp.taskId === task.id ? task : null)
              const nextSt = nextOp.statusId ? stageById.get(nextOp.statusId) : null
              const targetProj = targetTask ? state.projects.find(p => p.id === (nextOp.projectId ?? targetTask.projectId)) : null
              const missing = targetTask ? getMissingRequiredEvidences(state, targetTask, nextOp.projectId ?? targetTask.projectId) : []
              setPendingForceComplete({
                op: nextOp,
                identifier: targetTask ? `${targetProj?.key ?? 'TASK'}-${targetTask.number}` : identifier,
                stageName: displayStageName(nextSt?.name ?? ''),
                missing: missing.length > 0 ? missing : [res.message],
                toastMsg,
              })
              return false
            }
            if (isConflictResult(res)) {
              setConflict(true)
              if (isSpecLayoutRef.current) updateSpecSaveState('conflict')
            } else {
              showToast(`${t('opFailed')}: ${res.message}`, 'error')
            }
            return false
          }
          if (nextOp?.taskId === task.id) {
            const returnedTask = res.data?.result?.task
              ?? res.data?.state?.tasks?.find(tk => tk.id === task.id)
              ?? store.getSnapshot().state?.tasks?.find(tk => tk.id === task.id)
            if (returnedTask && Number.isFinite(returnedTask.version)) {
              latestVersionRef.current = Math.max(latestVersionRef.current, returnedTask.version)
            }
          }
          setConflict(false)
          if (toastMsg) showToast(toastMsg)
          return true
        }, [task, state, tasksById, stageById, identifier, waitForSpecFlight, showToast, updateSpecSaveState])

        const titleDirty = title.trim() !== task.title

        React.useLayoutEffect(() => {
          const el = titleInputRef.current
          if (!el) return
          const resize = () => {
            el.style.height = '0px'
            el.style.height = `${Math.max(el.scrollHeight + el.offsetHeight - el.clientHeight, isSpecLayout ? 40 : 30)}px`
          }
          resize()
          const raf = typeof window !== 'undefined' && window.requestAnimationFrame ? window.requestAnimationFrame(resize) : 0
          if (typeof ResizeObserver !== 'function') {
            return () => { if (raf) window.cancelAnimationFrame(raf) }
          }
          let width = el.clientWidth
          const observer = new ResizeObserver(() => {
            if (width !== el.clientWidth) { width = el.clientWidth; resize() }
          })
          observer.observe(el)
          return () => {
            if (raf) window.cancelAnimationFrame(raf)
            observer.disconnect()
          }
        }, [title, task.id, isSpecLayout])

        const saveTitle = React.useCallback(async () => {
          if (savingTitleRef.current) return true
          const trimmed = titleRef.current.trim()
          if (!trimmed) { setTitle(task.title); return true }
          if (trimmed === task.title) return true
          savingTitleRef.current = true
          try {
            const ok = await mutate({ action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, title: trimmed })
            if (ok) {
              baseTitleRef.current = trimmed
              setTitle(trimmed)
              setExternalNotice(false)
            }
            return ok
          } finally {
            savingTitleRef.current = false
          }
        }, [mutate, task.id, task.title])

        const copySpecDraft = React.useCallback(async () => {
          const text = String(editorApiRef.current?.getMarkdown?.() ?? draftDescRef.current ?? '')
          if (!text) return
          if (await copyToClipboard(text)) showToast(t('specCopiedDraft'))
          else showToast(t('opFailed'), 'error')
        }, [showToast])

        const copySpecMarkdown = React.useCallback(async explicitMd => {
          const text = explicitMd !== undefined
            ? String(explicitMd ?? '')
            : String(editorApiRef.current?.getMarkdown?.() ?? draftDescRef.current ?? task.description ?? '')
          if (!text) return
          if (await copyToClipboard(text)) showToast(t('specCopiedMd'))
          else showToast(t('opFailed'), 'error')
        }, [showToast, task.description])

        const handleReload = async () => {
          clearSpecTimers()
          setHardBusy(true)
          setBusy(true)
          try { await store.refresh?.({ force: true }) } catch {}
          setBusy(false)
          setHardBusy(false)
          const fresh = store.getSnapshot().state?.tasks?.find(tk => tk.id === task.id)
          if (fresh) {
            latestVersionRef.current = fresh.version
            lastSavedDescRef.current = fresh.description
            draftDescRef.current = fresh.description
            baseTitleRef.current = fresh.title
            setTitle(fresh.title)
            setActiveSpecMd(fresh.description)
            onActiveSpecChange?.(fresh.description)
          }
          updateSpecSaveState('idle')
          setEditorNonce(n => n + 1)
          setConflict(false)
          setExternalNotice(false)
        }

        const requestReload = () => {
          if (hardBusy) return
          if (specDirty || titleDirty) {
            setConfirmReload(true)
            return
          }
          void handleReload()
        }

        const advanceToStage = React.useCallback(async targetStage => {
          if (!targetStage || targetStage.id === task.statusId || busy) return false
          return mutate(
            { action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, statusId: targetStage.id },
            tf('specMovedStage', { stage: displayStageName(targetStage.name) }),
          )
        }, [busy, mutate, task.id, task.statusId])

        const executePublishSpec = React.useCallback(async () => {
          if (syncSpecBusy || hardBusy) return false
          setSyncSpecBusy(true)
          try {
            const res = await execOp({ action: 'publish_spec', taskId: task.id })
            if (!res.ok) {
              showToast(`${t('opFailed')}: ${res.message}`, 'error')
              return false
            }
            const pubRev = res.data?.result?.publishedSpecRev ?? res.data?.result?.task?.publishedSpecRev ?? task.specRev ?? 1
            const returnedTask = res.data?.result?.task
            if (returnedTask && Number.isFinite(returnedTask.version)) {
              latestVersionRef.current = Math.max(latestVersionRef.current, returnedTask.version)
            }
            showToast(tf('syncSpecDone', { rev: pubRev }))
            return true
          } finally {
            setSyncSpecBusy(false)
          }
        }, [syncSpecBusy, hardBusy, task.id, task.specRev, showToast])

        const handlePublishSpec = React.useCallback(async () => {
          if (syncSpecBusy || hardBusy) return false
          setSyncSpecBusy(true)
          try {
            await saveTitle()
            if (isSpecLayoutRef.current) {
              const saved = await flushSpecSave()
              if (!saved) return false
            }
          } finally {
            setSyncSpecBusy(false)
          }
          const latestTask = store.getSnapshot().state?.tasks?.find(tk => tk.id === task.id) ?? task
          const curTitle = String(titleRef.current ?? latestTask.title ?? '')
          const curDesc = String(editorApiRef.current?.getMarkdown?.() ?? draftDescRef.current ?? latestTask.description ?? '')
          const diffs = []
          if (typeof latestTask.publishedTitle === 'string' && latestTask.publishedTitle !== curTitle) {
            diffs.push({ path: `${identifier} · ${t('fTitle')}`, oldText: latestTask.publishedTitle, newText: curTitle })
          }
          if (typeof latestTask.publishedDescription === 'string' && latestTask.publishedDescription !== curDesc) {
            diffs.push({ path: `${identifier} · Spec`, oldText: latestTask.publishedDescription, newText: curDesc })
          }
          if (diffs.length > 0 && DiffBlock) {
            const nextRev = Number.isInteger(latestTask.specRev) && latestTask.specRev >= 1 ? latestTask.specRev : 1
            setConfirmPublishSpec({ rev: nextRev, diffs })
            return true
          }
          return executePublishSpec()
        }, [syncSpecBusy, hardBusy, saveTitle, flushSpecSave, task, identifier, executePublishSpec])

        const applyAsBuiltPreview = React.useCallback(async preview => {
          if (!preview || asBuiltBusy || hardBusy) return false
          setAsBuiltBusy(true)
          try {
            const json = await requestAsBuilt(task.id, { applySection: true, section: preview.section, source: preview.source })
            await store.refresh?.({ force: true })
            const updated = json?.task ?? store.getSnapshot().state?.tasks?.find(tk => tk.id === task.id)
            if (updated) {
              latestVersionRef.current = Math.max(latestVersionRef.current, updated.version ?? latestVersionRef.current)
              lastSavedDescRef.current = updated.description ?? ''
              draftDescRef.current = updated.description ?? ''
              setActiveSpecMd(updated.description ?? '')
              onActiveSpecChange?.(updated.description ?? '')
              setEditorNonce(n => n + 1)
              if (isSpecLayoutRef.current) {
                if (typeof window !== 'undefined' && window.requestAnimationFrame) {
                  window.requestAnimationFrame(() => {
                    window.requestAnimationFrame(() => {
                      if (editorApiRef.current?.scrollToAsBuilt) editorApiRef.current.scrollToAsBuilt()
                      else specSecRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' })
                    })
                  })
                }
              } else {
                specSecRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' })
                if (typeof window !== 'undefined' && window.requestAnimationFrame) {
                  window.requestAnimationFrame(() => {
                    const mdEl = specSecRef.current?.querySelector?.('.tbp-spec-preview-md')
                    if (mdEl) mdEl.scrollTop = mdEl.scrollHeight
                    setAsBuiltFlash(true)
                    if (asBuiltFlashTimerRef.current) clearTimeout(asBuiltFlashTimerRef.current)
                    asBuiltFlashTimerRef.current = setTimeout(() => {
                      asBuiltFlashTimerRef.current = null
                      setAsBuiltFlash(false)
                    }, 1800)
                  })
                }
              }
            }
            showToast(t(json?.source === 'llm' ? 'asBuiltSavedLlm' : 'asBuiltSavedFallback'))
            return true
          } catch (error) {
            showToast(`${t('asBuiltFailed')}: ${error?.message || String(error)}`, 'error')
            return false
          } finally {
            setAsBuiltBusy(false)
          }
        }, [asBuiltBusy, hardBusy, task.id, onActiveSpecChange, showToast])

        const handleGenerateAsBuilt = React.useCallback(async () => {
          if (asBuiltBusy || hardBusy) return false
          setAsBuiltBusy(true)
          try {
            await saveTitle()
            if (isSpecLayoutRef.current) {
              const saved = await flushSpecSave()
              if (!saved) return false
            }
            const json = await requestAsBuilt(task.id, { dryRun: true })
            setAsBuiltPreview({
              section: json.section,
              source: json.source || 'fallback',
              previousDescription: json.previousDescription ?? '',
              proposedDescription: json.proposedDescription ?? '',
            })
            return true
          } catch (error) {
            showToast(`${t('asBuiltFailed')}: ${error?.message || String(error)}`, 'error')
            return false
          } finally {
            setAsBuiltBusy(false)
          }
        }, [asBuiltBusy, hardBusy, saveTitle, flushSpecSave, task.id, showToast])

        React.useEffect(() => {
          if (!workspaceApiRef) return
          workspaceApiRef.current = {
            flushBeforeLeave: async () => {
              await saveTitle()
              if (specSaveStateRef.current === 'conflict' || specSaveStateRef.current === 'error') return false
              const curMd = String(editorApiRef.current?.getMarkdown?.() ?? draftDescRef.current ?? '')
              if (curMd === lastSavedDescRef.current && !saveFlightRef.current.inFlight && saveFlightRef.current.pending === null) {
                return true
              }
              return flushSpecSave(curMd)
            },
            getSaveState: () => specSaveStateRef.current,
            getActiveMarkdown: () => String(editorApiRef.current?.getMarkdown?.() ?? draftDescRef.current ?? ''),
            copySpecMarkdown,
            copySpecDraft,
            advanceToStage,
            publishSpec: handlePublishSpec,
            generateAsBuilt: handleGenerateAsBuilt,
            focusEditor: () => editorApiRef.current?.focus?.(),
          }
          return () => {
            if (workspaceApiRef) workspaceApiRef.current = null
          }
        }, [workspaceApiRef, saveTitle, flushSpecSave, copySpecMarkdown, copySpecDraft, advanceToStage, handlePublishSpec, handleGenerateAsBuilt])

        const toggleLabel = async id => {
          if (busy) return
          const nextIds = task.labelIds.includes(id)
            ? task.labelIds.filter(x => x !== id)
            : [...task.labelIds, id]
          await mutate({ action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, labelIds: nextIds })
        }

        const createAndAddLabel = async name => {
          if (!name || busy) return false
          return mutate({
            action: 'update_task',
            taskId: task.id,
            expectedVersion: latestVersionRef.current,
            addLabels: [name],
            autoCreateLabels: true,
          })
        }

        const countOtherTasksWithLabel = labelId => {
          let count = 0
          for (const tk of state.tasks) {
            if (tk.id !== task.id && tk.labelIds.includes(labelId)) count += 1
          }
          return count
        }

        const deleteLabelNow = async labelId => {
          if (busy) return false
          return mutate({ action: 'delete_label', labelId }, t('labelDeleted'))
        }

        const addSubtask = async () => {
          const text = newSubtaskText.trim()
          if (!text || busy) return
          const ok = await mutate({ action: 'add_subtask', parentTaskId: task.id, title: text })
          if (ok) {
            setNewSubtaskText('')
            const raf = typeof window !== 'undefined' && window.requestAnimationFrame
              ? window.requestAnimationFrame(() => subtaskInputRef.current?.focus({ preventScroll: true }))
              : 0
            if (!raf) subtaskInputRef.current?.focus({ preventScroll: true })
          }
        }

        const toggleSubtask = async sub => {
          if (busy) return
          const subStages = stagesForProject(state, sub.projectId)
          const curStage = stageById.get(sub.statusId)
          const isDone = curStage?.category === 'completed'
          const target = isDone
            ? (subStages.find(s => s.category === 'unstarted') ?? subStages[0])
            : (subStages.find(s => s.category === 'completed') ?? subStages[subStages.length - 1])
          if (!target || target.id === sub.statusId) return
          await mutate({ action: 'update_task', taskId: sub.id, expectedVersion: sub.version, statusId: target.id })
        }

        const addNote = async () => {
          const body = noteText.trim()
          if (!body || busy) return
          const ok = await mutate({ action: 'add_note', taskId: task.id, body })
          if (ok) {
            setNoteText('')
            setNoteComposerOpen(false)
          }
        }

        const saveEditNote = async noteId => {
          const body = editNoteText.trim()
          if (!body || busy) return
          const ok = await mutate({ action: 'update_note', taskId: task.id, noteId, body }, t('noteUpdated'))
          if (ok) { setEditNoteId(null); setEditNoteText('') }
        }

        const taskLinks = Array.isArray(task.links) ? task.links : []
        const taskEvidences = Array.isArray(task.evidences) ? task.evidences : []
        const requiredEvidences = Array.isArray(project?.requiredEvidences) ? project.requiredEvidences : []
        const missingEvidences = React.useMemo(
          () => getMissingRequiredEvidences(state, task),
          [state, task],
        )
        const requiredEvidenceSet = React.useMemo(() => new Set(requiredEvidences), [requiredEvidences])
        const verifiedRequiredCount = requiredEvidences.length - missingEvidences.length
        const taskHasUnpublishedSpec = hasUnpublishedSpec(state, task)
        const taskHasAsBuilt = hasAsBuiltSection(activeSpecMd || task.description)
        const canShowAsBuilt = isReviewOrDoneStage(currentStage) || task.sessionIds.length > 0 || Boolean(project?.cwd)

        const evidenceKindChoices = React.useMemo(() => {
          const ordered = []
          const seen = new Set()
          for (const k of missingEvidences) {
            if (!seen.has(k)) { seen.add(k); ordered.push({ kind: k, required: true, missing: true }) }
          }
          for (const k of requiredEvidences) {
            if (!seen.has(k)) { seen.add(k); ordered.push({ kind: k, required: true, missing: false }) }
          }
          for (const k of PRESET_EVIDENCE_KINDS) {
            if (!seen.has(k)) { seen.add(k); ordered.push({ kind: k, required: false, missing: false }) }
          }
          return ordered
        }, [missingEvidences, requiredEvidences])

        const openEvidenceComposer = (preferredKind, existingEv = null) => {
          if (existingEv) {
            setEvEditId(existingEv.id)
            if (evidenceKindChoices.some(item => item.kind === existingEv.kind)) {
              setEvKind(existingEv.kind)
              setEvCustomKind('')
            } else {
              setEvKind('__custom__')
              setEvCustomKind(existingEv.kind || '')
            }
            setEvSummary(existingEv.summary || '')
            setEvUri(existingEv.uri || '')
            setEvUriOpen(Boolean(existingEv.uri))
            setEvAttachments(Array.isArray(existingEv.attachments) ? existingEv.attachments.map(a => ({ ...a })) : [])
          } else {
            const nextKind = preferredKind || missingEvidences[0] || requiredEvidences[0] || PRESET_EVIDENCE_KINDS[0]
            setEvEditId(null)
            setEvKind(nextKind)
            setEvCustomKind('')
            setEvSummary('')
            setEvUri('')
            setEvUriOpen(false)
            setEvAttachments([])
          }
          setEvError(null)
          setEvComposerOpen(true)
          const raf = typeof window !== 'undefined' && window.requestAnimationFrame
            ? window.requestAnimationFrame(() => evSummaryInputRef.current?.focus({ preventScroll: true }))
            : 0
          if (!raf) evSummaryInputRef.current?.focus({ preventScroll: true })
        }

        const closeEvidenceComposer = () => {
          setEvComposerOpen(false)
          setEvEditId(null)
          setEvSummary('')
          setEvUri('')
          setEvUriOpen(false)
          setEvCustomKind('')
          setEvAttachments([])
          setEvError(null)
        }

        const addEvidenceAttachment = React.useCallback(item => {
          if (!item || !item.ref) return
          const kind = ['image', 'canvas', 'memorial', 'file', 'url'].includes(item.kind) ? item.kind : 'file'
          const clean = {
            kind,
            ref: String(item.ref).trim(),
            ...(item.title ? { title: String(item.title).trim() } : {}),
            ...(kind === 'memorial' && item.subtype ? { subtype: item.subtype === 'board' ? 'board' : 'doc' } : {}),
            ...((kind === 'canvas' || kind === 'file' || kind === 'image') && item.cwd ? { cwd: String(item.cwd).trim() } : {}),
          }
          if (!clean.ref) return
          setEvAttachments(prev => {
            const key = `${clean.kind}:${clean.ref}`
            if (prev.some(x => `${x.kind}:${x.ref}` === key)) return prev
            if (prev.length >= MAX_ATTACHMENTS_PER_EVIDENCE) {
              showToast(t('evidenceAttachmentsMax'), 'error')
              return prev
            }
            return [...prev, clean]
          })
        }, [showToast])

        const removeEvidenceAttachment = idx => {
          setEvAttachments(prev => prev.filter((_, i) => i !== idx))
        }

        const uploadEvidenceImages = async files => {
          if (!canUploadImage || !files || files.length === 0 || busy) return
          if (evAttachments.length >= MAX_ATTACHMENTS_PER_EVIDENCE) {
            showToast(t('evidenceAttachmentsMax'), 'error')
            return
          }
          setEvUploading(true)
          try {
            const room = Math.max(0, MAX_ATTACHMENTS_PER_EVIDENCE - evAttachments.length)
            const batch = files.slice(0, room)
            if (files.length > room) showToast(t('evidenceAttachmentsMax'), 'error')
            for (const file of batch) {
              try {
                const asset = await uploadTaskImage(file)
                addEvidenceAttachment({ kind: 'image', ref: asset.url, title: asset.name || '' })
              } catch (err) {
                showToast(`${t('composerImageFailed')}: ${err?.message || String(err)}`, 'error')
              }
            }
          } finally {
            setEvUploading(false)
          }
        }

        const submitEvidence = async () => {
          if (busy || evUploading) return
          const resolvedKind = (evKind === '__custom__' ? evCustomKind : evKind).trim().toLowerCase()
          if (!EVIDENCE_KIND_RE.test(resolvedKind)) {
            setEvError(t('customEvidenceInvalid'))
            return
          }
          const summary = evSummary.trim()
          if (!summary) return
          setEvError(null)
          const cleanAttachments = evAttachments.slice(0, MAX_ATTACHMENTS_PER_EVIDENCE).map(att => ({
            kind: att.kind,
            ref: att.ref,
            ...(att.title ? { title: att.title } : {}),
            ...(att.kind === 'memorial' && att.subtype ? { subtype: att.subtype } : {}),
            ...((att.kind === 'canvas' || att.kind === 'file' || att.kind === 'image') && att.cwd ? { cwd: att.cwd } : {}),
          }))
          const ok = await mutate({
            action: 'add_evidence',
            taskId: task.id,
            expectedVersion: latestVersionRef.current,
            ...(evEditId ? { evidenceId: evEditId } : {}),
            kind: resolvedKind,
            summary,
            uri: evUri.trim() || null,
            attachments: cleanAttachments,
            author: 'user',
          }, t(evEditId ? 'evidenceUpdated' : 'evidenceAdded'))
          if (ok) closeEvidenceComposer()
        }

        const insertNoteSnippet = (target, snippet) => {
          if (!snippet) return
          const el = target === 'edit' ? editNoteInputRef.current : noteInputRef.current
          const setVal = target === 'edit' ? setEditNoteText : setNoteText
          setVal(cur => {
            if (el && typeof el.selectionStart === 'number') {
              const start = el.selectionStart
              const end = el.selectionEnd ?? start
              const lead = start > 0 && !/[\s\n]/.test(cur[start - 1]) ? ' ' : ''
              const trail = end < cur.length && !/[\s\n]/.test(cur[end]) ? ' ' : ''
              const next = `${cur.slice(0, start)}${lead}${snippet}${trail}${cur.slice(end)}`
              const nextPos = start + lead.length + snippet.length + trail.length
              if (typeof window !== 'undefined' && window.requestAnimationFrame) {
                window.requestAnimationFrame(() => {
                  el.focus()
                  el.setSelectionRange(nextPos, nextPos)
                })
              }
              return next
            }
            return cur.trim() ? `${cur.trimEnd()}\n\n${snippet}` : snippet
          })
        }

        const uploadNoteImages = async (files, target) => {
          if (!canUploadImage || !files || files.length === 0 || busy) return
          setNoteUploading(target)
          try {
            const snippets = []
            for (const file of files) {
              try {
                const asset = await uploadTaskImage(file)
                const alt = String(asset.alt || asset.name || '').replace(/[[\]]/g, '')
                snippets.push(`![${alt}](${asset.url})`)
              } catch (err) {
                showToast(`${t('composerImageFailed')}: ${err?.message || String(err)}`, 'error')
              }
            }
            if (snippets.length > 0) insertNoteSnippet(target, snippets.join('\n\n'))
          } finally {
            setNoteUploading(false)
          }
        }

        const insertResourceIntoNote = (target, item) => {
          if (!item || !item.ref) return
          if (item.kind === 'image' && item.rawUrl) {
            const alt = String(item.title || item.ref).replace(/[[\]]/g, '')
            insertNoteSnippet(target, `![${alt}](${item.rawUrl})`)
            return
          }
          const href = encodeResourceUri({
            kind: item.kind,
            ref: item.ref,
            title: item.title,
            subtype: item.subtype,
            cwd: item.cwd,
          })
          const label = String(item.title || item.ref).replace(/([[\]])/g, '\\$1')
          insertNoteSnippet(target, `[${label}](${href})`)
        }

        const handleDeleteEvidence = async evidenceId => {
          if (busy) return
          await mutate({
            action: 'delete_evidence',
            taskId: task.id,
            expectedVersion: latestVersionRef.current,
            evidenceId,
          }, t('evidenceDeleted'))
        }

        const handleCopyEvidenceUri = async uri => {
          if (!uri) return
          if (await copyToClipboard(uri)) showToast(t('linkCopiedPath'))
          else showToast(t('opFailed'), 'error')
        }

        const selectedLabels = React.useMemo(
          () => task.labelIds.map(id => availLabels.find(l => l.id === id)).filter(Boolean),
          [task.labelIds, availLabels],
        )

        const specChecklist = React.useMemo(() => extractSpecChecklist(activeSpecMd), [activeSpecMd])
        const specChecklistTotal = specTelemetry?.checklistTotal ?? specChecklist.length
        const specChecklistDone = specTelemetry?.checklistDone ?? specChecklist.filter(item => item.checked).length
        const specImageUrls = React.useMemo(() => extractInlineImageUrls(activeSpecMd), [activeSpecMd])
        const allTaskImages = React.useMemo(
          () => extractAllTaskImageUrls(task, activeSpecMd, project?.cwd || ''),
          [task, activeSpecMd, project?.cwd],
        )

        const importableChecklistItems = React.useMemo(() => {
          if (specChecklist.length === 0) return []
          const existingKeys = new Set(subtasks.map(s => normalizeChecklistKey(s.title)))
          const seen = new Set()
          const out = []
          for (const item of specChecklist) {
            if (item.checked) continue
            const key = normalizeChecklistKey(item.text)
            if (!key || existingKeys.has(key) || seen.has(key)) continue
            seen.add(key)
            out.push(item)
          }
          return out
        }, [specChecklist, subtasks])

        const handleCreateSubtasksFromSpec = async () => {
          if (importableChecklistItems.length === 0 || busy) return
          const batch = importableChecklistItems.slice(0, 20)
          const ok = await mutate({
            action: 'bulk_create',
            projectId: task.projectId,
            parentTaskId: task.id,
            items: batch.map(item => ({ title: item.text })),
          })
          if (ok) showToast(tf('specSubtasksSplitToast', { n: batch.length }))
        }

        const handleLinkResource = async payload => {
          const res = await execOp({
            action: 'link_resource',
            taskId: task.id,
            ...payload,
          })
          if (!res.ok) {
            showToast(`${t('opFailed')}: ${res.message}`, 'error')
            return false
          }
          return true
        }

        const handleUnlinkResource = async link => {
          if (busy) return
          await mutate({ action: 'unlink_resource', taskId: task.id, linkId: link.id }, t('linkRemoved'))
        }

        const handleCopyLinkRef = async link => {
          const val = (link.kind === 'memorial' || link.kind === 'github') ? link.ref : resolveResourceAbsPath(link.ref, link.cwd || project?.cwd || '')
          if (await copyToClipboard(val || link.ref)) showToast(t('linkCopiedPath'))
          else showToast(t('opFailed'), 'error')
        }

        const openCanvasInSidebar = React.useCallback((ref, cwd) => {
          const sr = ctx.get?.('sidebarRight')
          const mountedSid = sr?.mounted?.getSnapshot?.() || ''
          const targetSid = activeSessionId || task.primarySessionId || task.sessionIds[0] || mountedSid || ''
          const absPath = resolveResourceAbsPath(ref, cwd || project?.cwd || '')
          if (!isCanvasPluginInstalled() || !sr || !targetSid || typeof sr.openTab !== 'function') return false
          const callOpts = { params: { path: absPath } }
          if (mountedSid === targetSid) {
            onOpenSession?.(targetSid)
            try { sr.openTab('dsh-canvas', callOpts); return true } catch {}
          }
          onOpenSession?.(targetSid)
          const tryOpen = () => {
            try {
              if (sr.mounted?.getSnapshot?.() === targetSid) { sr.openTab('dsh-canvas', callOpts); return true }
              if (typeof sr.openTabIn === 'function') { sr.openTabIn(targetSid, 'dsh-canvas', callOpts); return true }
            } catch {}
            return false
          }
          if (tryOpen()) return true
          if (typeof sr.mounted?.subscribe === 'function') {
            let done = false
            let timer = null
            const unsub = sr.mounted.subscribe(() => {
              if (done || sr.mounted.getSnapshot?.() !== targetSid) return
              done = true
              if (timer) clearTimeout(timer)
              unsub()
              if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => { tryOpen() })
              else tryOpen()
            })
            timer = setTimeout(() => { if (!done) { done = true; unsub(); tryOpen() } }, 1500)
            return true
          }
          setTimeout(() => { tryOpen() }, 80)
          return true
        }, [activeSessionId, task.primarySessionId, task.sessionIds, project?.cwd, onOpenSession])

        const openRichResource = React.useCallback(item => {
          if (!item || !item.ref) return
          const baseCwd = item.cwd || project?.cwd || ''
          if (item.kind === 'url' || item.kind === 'github') {
            if (isHttpUrl(item.ref)) {
              if (typeof window !== 'undefined' && typeof window.open === 'function') {
                window.open(item.ref, '_blank', 'noopener,noreferrer')
              }
            } else {
              void copyToClipboard(item.ref).then(() => showToast(t('linkCopiedPath')))
            }
            return
          }
          if (item.kind === 'image') {
            const src = resolveImageSrc(item.ref, baseCwd)
            if (src) onPreviewImage?.({ src, alt: item.title || item.ref })
            return
          }
          if (item.kind === 'memorial') {
            if (isMemorialPluginInstalled() && typeof navigatePanel === 'function') {
              navigatePanel('memorial', { memorialId: item.ref })
              return
            }
            void copyToClipboard(item.ref).then(() => showToast(t('linkMemorialMissing')))
            return
          }
          if (item.kind === 'canvas' || CANVAS_REF_RE.test(item.ref)) {
            setCanvasPreviewTarget({ path: item.ref, cwd: baseCwd, title: item.title || item.ref })
            return
          }
          setPreviewTarget({ path: item.ref, cwd: baseCwd, title: item.title || item.ref })
        }, [project?.cwd, onPreviewImage, showToast])

        const handleOpenResourceUri = React.useCallback(href => {
          const parsed = parseResourceUri(href)
          if (parsed) openRichResource(parsed)
        }, [openRichResource])

        const handlePickResourceForSpec = React.useCallback((initialTab, onPicked) => {
          setPickerState({
            mode: 'pick',
            initialTab: initialTab || 'canvas',
            allowImages: true,
            onPicked: item => {
              const href = encodeResourceUri({
                kind: item.kind,
                ref: item.ref,
                title: item.title,
                subtype: item.subtype,
                cwd: item.cwd,
              })
              onPicked?.({ ...item, href })
            },
          })
        }, [])

        const handleOpenLink = link => openRichResource(link)

        const scrollToRef = ref => {
          ref?.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' })
        }

        const openSubtaskComposer = () => {
          setSubtaskComposerOpen(true)
          const raf = typeof window !== 'undefined' && window.requestAnimationFrame
            ? window.requestAnimationFrame(() => subtaskInputRef.current?.focus({ preventScroll: true }))
            : 0
          if (!raf) subtaskInputRef.current?.focus({ preventScroll: true })
        }

        const openNoteComposer = () => {
          setNoteComposerOpen(true)
          const raf = typeof window !== 'undefined' && window.requestAnimationFrame
            ? window.requestAnimationFrame(() => noteInputRef.current?.focus({ preventScroll: true }))
            : 0
          if (!raf) noteInputRef.current?.focus({ preventScroll: true })
        }

        const recentSessions = linkChatOpen && typeof listRecentSessions === 'function'
          ? listRecentSessions().filter(s => !task.sessionIds.includes(s.id))
          : []
        const pendingProject = pendingProjectId ? state.projects.find(p => p.id === pendingProjectId) : null
        const dTone = dueTone(task.dueAt, isClosedTask)
        const formattedDue = !task.dueAt
          ? t('specSetDue')
          : dTone === 'danger'
            ? `${task.dueAt} · ${t('overdue')}`
            : dTone === 'warn'
              ? `${task.dueAt} · ${t('dueToday')}`
              : task.dueAt
        const deliverablesCount = taskLinks.length + task.notes.length
        const currentPipelineIdx = pipelineStages.findIndex(s => s.id === currentStage?.id)

        const bannersNode = h(React.Fragment, null,
          (conflict || externalNotice) ? h('div', { className: 'tbp-banner', 'data-tone': 'warn', role: 'alert' },
            h(IconWarningTriangleOutlineRegular, { size: 15 }),
            h('span', { style: { flex: 1 } }, t(conflict ? 'specSaveConflict' : 'specUpdatedElsewhere')),
            isSpecLayout ? h(Button, {
              size: 'sm',
              variant: 'ghost',
              onClick: () => void copySpecDraft(),
            }, t('specCopyDraft')) : null,
            h(Button, {
              size: 'sm',
              variant: 'outline',
              disabled: hardBusy,
              onMouseDown: e => { if (titleDirty) e.preventDefault() },
              onClick: requestReload,
            }, t((specDirty || titleDirty) ? 'diffCompareBtn' : 'reload'))) : null,
          isSpecLayout && specSaveState === 'error' && !conflict ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' },
            h(IconWarningTriangleOutlineRegular, { size: 15 }),
            h('span', { style: { flex: 1 } }, t('specSaveError')),
            h(Button, { size: 'sm', variant: 'ghost', onClick: () => void copySpecDraft() }, t('specCopyDraft')),
            h(Button, { size: 'sm', variant: 'outline', onClick: () => void flushSpecSave() }, t('specRetrySave'))) : null,
          pendingProject ? h('div', { className: 'tbp-banner', 'data-tone': 'warn', role: 'alert' },
            h('span', { style: { flex: 1 } }, tf('projectChangeWarn', { project: pendingProject.name })),
            h(Button, { size: 'sm', variant: 'outline', disabled: busy, onClick: () => setPendingProjectId(null) }, t('cancel')),
            h(Button, {
              size: 'sm', variant: 'primary', disabled: busy,
              onClick: async () => {
                const targetPid = pendingProjectId
                setPendingProjectId(null)
                await mutate({ action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, projectId: targetPid }, t('saved'))
              },
            }, t('confirmMoveProject'))) : null)

        const titleNode = h('div', { className: isSpecLayout ? 'tbp-spec-title-wrap' : 'tbp-drawer-title-wrap' },
          h('textarea', {
            ref: titleInputRef,
            rows: 1,
            className: isSpecLayout ? 'tbp-title-input is-spec' : 'tbp-title-input',
            value: title,
            disabled: hardBusy,
            placeholder: t('titlePlaceholder'),
            'aria-label': t('titlePlaceholder'),
            onChange: e => setTitle(e.target.value.replace(/[\r\n]+/g, ' ')),
            onBlur: () => void saveTitle(),
            onKeyDown: e => {
              if (isComposingEvent(e)) return
              if (e.key === 'Enter') {
                e.preventDefault()
                void saveTitle().then(() => titleInputRef.current?.blur())
              } else if (e.key === 'Escape') {
                e.preventDefault()
                setTitle(task.title)
                e.currentTarget.blur()
              }
            },
          }))

        const pipelineNode = pipelineStages.length > 0 ? h('div', {
          className: isSpecLayout ? 'tbp-pipeline' : 'tbp-pipeline is-compact',
          role: 'group',
          'aria-label': t('specStagePipeline'),
        },
        h('div', { className: 'tbp-pipe-track' },
          pipelineStages.map((st, idx) => {
            const isActive = st.id === currentStage?.id
            const isDone = currentStage?.category === 'completed' || (currentPipelineIdx >= 0 && idx < currentPipelineIdx)
            const stepState = isActive ? 'active' : isDone ? 'done' : 'todo'
            return wrapTip(displayStageName(st.name), h('button', {
              key: st.id,
              type: 'button',
              className: 'tbp-pipe-step',
              'data-state': stepState,
              'aria-label': displayStageName(st.name),
              'aria-current': isActive ? 'step' : undefined,
              disabled: busy,
              style: { '--stg-c': st.color || 'var(--tbp-ac)' },
              onClick: () => { if (!isActive) void advanceToStage(st) },
            }), 'top')
          })),
        h('div', { className: 'tbp-pipe-foot' },
          isSpecLayout
            ? h('span', { className: 'tbp-pipe-cur' },
              h(StageIcon, { category: currentStage?.category ?? 'unstarted', color: currentStage?.color, size: 13 }),
              h('span', { className: 'tbp-pipe-cur-name' }, displayStageName(currentStage?.name ?? '')))
            : h(PortalMenu, {
              align: 'start',
              selectedId: task.statusId,
              items: projectStages.map(s => ({
                key: s.id,
                label: displayStageName(s.name),
                icon: h(StageIcon, { category: s.category, color: s.color, size: 13 }),
                onSelect: () => { if (s.id !== task.statusId) void mutate({ action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, statusId: s.id }) },
              })),
              trigger: ({ toggle }) => h('button', {
                type: 'button',
                className: 'tbp-pipe-cur-btn',
                disabled: busy,
                'aria-label': t('propStage'),
                onClick: toggle,
              },
              h(StageIcon, { category: currentStage?.category ?? 'unstarted', color: currentStage?.color, size: 13 }),
              h('span', { className: 'tbp-pipe-cur-name' }, displayStageName(currentStage?.name ?? '')),
              h(IconChevronDownOutlineRegular, { size: 11 })),
            }),
          nextLogicalStage ? h('button', {
            type: 'button',
            className: 'tbp-pipe-next',
            disabled: busy,
            onClick: () => void advanceToStage(nextLogicalStage),
          }, tf('specQuickAdvance', { stage: displayStageName(nextLogicalStage.name) }), h(IconChevronRightOutlineRegular, { size: 11 })) : null)) : null

        const pulseNode = h('div', { className: 'tbp-pulse' },
          specChecklistTotal > 0 ? h('button', {
            type: 'button',
            className: 'tbp-pulse-pill',
            'data-tone': specChecklistDone === specChecklistTotal ? 'ok' : undefined,
            onClick: () => scrollToRef(specSecRef),
          }, tf('specPulseChecklist', { done: specChecklistDone, total: specChecklistTotal })) : null,
          h('button', {
            type: 'button',
            className: 'tbp-pulse-pill',
            'data-tone': subtasks.length > 0 && subtasksDone === subtasks.length ? 'ok' : undefined,
            onClick: () => scrollToRef(subtasksSecRef),
          }, tf('specPulseSubtasks', { done: subtasksDone, total: subtasks.length })),
          h('button', {
            type: 'button',
            className: 'tbp-pulse-pill',
            'data-tone': isErrorRuntime(taskRt) ? 'danger' : taskRt.state === 'needs_attention' ? 'warn' : taskRt.state === 'running' ? 'info' : taskRt.state === 'ready' ? 'ok' : undefined,
            onClick: () => {
              const sid = resolveTaskSessionId(task, runtime, activeSessionId)
              if (sid) {
                if (canEmbedChat && onFocusEmbeddedSession) onFocusEmbeddedSession(sid)
                else onOpenSession?.(sid)
              } else {
                scrollToRef(chatsSecRef)
              }
            },
          },
          taskRt.state !== 'idle' ? h(StateDot, { state: dotStateOf(taskRt), size: taskRt.state === 'running' ? undefined : 7 }) : null,
          task.sessionIds.length === 1 ? t('specPulseChatsOne') : tf('specPulseChats', { n: task.sessionIds.length })),
          h('button', {
            type: 'button',
            className: 'tbp-pulse-pill',
            onClick: () => scrollToRef(taskLinks.length > 0 ? linksSecRef : timelineSecRef),
          }, tf('specPulseDeliverables', { n: deliverablesCount })),
          (requiredEvidences.length > 0 || taskEvidences.length > 0) ? h('button', {
            type: 'button',
            className: 'tbp-pulse-pill',
            'data-tone': requiredEvidences.length > 0 ? (missingEvidences.length === 0 ? 'ok' : 'warn') : undefined,
            onClick: () => scrollToRef(evidencesSecRef),
          }, requiredEvidences.length > 0
            ? tf('evidencePulse', { done: verifiedRequiredCount, total: requiredEvidences.length })
            : tf('evidencePulseCount', { n: taskEvidences.length })) : null)

        const specChecklistBadge = specChecklistTotal > 0
          ? h('span', {
            className: 'tbp-spec-meta-pill',
            'data-tone': specChecklistDone === specChecklistTotal ? 'ok' : undefined,
          }, h(IconChecklistOutlineRegular, { size: 11 }), tf('specPulseChecklist', { done: specChecklistDone, total: specChecklistTotal }))
          : null

        const specImageBadge = specImageUrls.length > 0
          ? h('span', { className: 'tbp-spec-meta-pill' },
            h(IconImageGlyph, { size: 11 }),
            specImageUrls.length === 1 ? t('specImageOne') : tf('specImageCount', { n: specImageUrls.length }))
          : null

        const wsNavNode = isSpecLayout ? h('nav', { className: 'tbp-ws-nav', 'aria-label': t('drawerViewLabel') },
          h('button', {
            type: 'button',
            className: 'tbp-ws-nav-btn',
            onClick: () => scrollToRef(specSecRef),
          },
          h('span', null, t('wsNavSpec')),
          specChecklistTotal > 0 ? h('span', {
            className: 'tbp-ws-nav-cnt',
            'data-tone': specChecklistDone === specChecklistTotal ? 'ok' : undefined,
          }, `${specChecklistDone}/${specChecklistTotal}`) : null),
          h('button', {
            type: 'button',
            className: 'tbp-ws-nav-btn',
            onClick: () => scrollToRef(subtasksSecRef),
          },
          h('span', null, t('wsNavSubtasks')),
          subtasks.length > 0 ? h('span', {
            className: 'tbp-ws-nav-cnt',
            'data-tone': subtasksDone === subtasks.length ? 'ok' : undefined,
          }, `${subtasksDone}/${subtasks.length}`) : null),
          h('button', {
            type: 'button',
            className: 'tbp-ws-nav-btn',
            'data-tone': missingEvidences.length > 0 ? 'warn' : (requiredEvidences.length > 0 ? 'ok' : undefined),
            onClick: () => scrollToRef(acceptanceSecRef),
          },
          h('span', null, t('wsNavAcceptance')),
          (taskEvidences.length + taskLinks.length) > 0 || requiredEvidences.length > 0
            ? h('span', {
              className: 'tbp-ws-nav-cnt',
              'data-tone': missingEvidences.length > 0 ? 'warn' : (requiredEvidences.length > 0 ? 'ok' : undefined),
            }, taskEvidences.length + taskLinks.length)
            : null),
          h('button', {
            type: 'button',
            className: 'tbp-ws-nav-btn',
            onClick: () => scrollToRef(timelineSecRef),
          },
          h('span', null, t('wsNavActivity')),
          task.notes.length > 0 ? h('span', { className: 'tbp-ws-nav-cnt' }, task.notes.length) : null)) : null

        const specNode = isSpecLayout
          ? h('section', { ref: specSecRef, className: 'tbp-spec-doc-sec' },
            h(SpecEditorHost, {
              key: `${task.id}:${editorNonce}`,
              initialMarkdown: task.description,
              externalMarkdown: task.description,
              externalVersion: task.version,
              busy: hardBusy,
              saveStatus: specSaveState,
              canUploadImage,
              onChange: handleSpecChange,
              onSave: flushSpecSave,
              onCancel: undefined,
              onDirtyChange: handleEditorDirtyChange,
              onTelemetryChange: setSpecTelemetry,
              onCopyMarkdown: copySpecMarkdown,
              onPreviewImage,
              onPickResource: handlePickResourceForSpec,
              onOpenResource: handleOpenResourceUri,
              showToast,
              autoFocus: Boolean(initialEditSpec),
              editorApiRef,
            }))
          : h('section', { ref: specSecRef, className: 'tbp-spec-preview' },
            h('div', { className: 'tbp-spec-preview-head' },
              h('div', { className: 'tbp-spec-preview-head-l' },
                h('span', { className: 'tbp-sec-title' }, t('specHeading')),
                specChecklistBadge,
                specImageBadge),
              h('div', { className: 'tbp-spec-preview-head-r' },
                taskHasUnpublishedSpec ? h(Button, {
                  size: 'sm', variant: 'outline', className: 'tbp-sync-spec-btn', disabled: hardBusy || syncSpecBusy,
                  icon: h(IconRefreshOutlineRegular, { size: 12 }),
                  onClick: () => void handlePublishSpec(),
                }, t('syncSpecBtn')) : null,
                h(Button, {
                  size: 'sm', variant: 'ghost', disabled: hardBusy,
                  icon: h(IconEditOutlineRegular, { size: 12 }),
                  onClick: () => onOpenSpecView?.({ edit: true }),
                }, t('specEditShortcut')),
                h(Button, {
                  size: 'sm', variant: 'ghost', disabled: hardBusy,
                  icon: h(IconExpand, { size: 12 }),
                  onClick: () => onOpenSpecView?.({ edit: false }),
                }, t('specFullscreenShortcut')))),
            task.description
              ? h(SpecMarkdownView, {
                text: task.description,
                variant: 'compact',
                className: `tbp-spec-preview-md${asBuiltFlash ? ' is-asbuilt-flash' : ''}`,
                onPreviewImage,
                onOpenResource: handleOpenResourceUri,
              })
              : h('button', {
                type: 'button',
                className: 'tbp-spec-preview-empty',
                disabled: hardBusy,
                onClick: () => onOpenSpecView?.({ edit: true }),
              }, h(IconEditOutlineRegular, { size: 12 }), h('span', null, t('specDrawerEmptyPrompt'))))

        const railInspectorNode = h('div', { className: 'tbp-inspector-top' },
          pipelineNode,
          pulseNode,
          h('div', { className: 'tbp-kv-list' },
            h('div', { className: 'tbp-kv-row' },
              h('span', { className: 'tbp-kv-key' }, t('propStage')),
              h('div', { className: 'tbp-kv-val' },
                h(PortalMenu, {
                  align: 'end',
                  selectedId: task.statusId,
                  items: projectStages.map(s => ({
                    key: s.id,
                    label: displayStageName(s.name),
                    icon: h(StageIcon, { category: s.category, color: s.color, size: 13 }),
                    onSelect: () => { if (s.id !== task.statusId) void mutate({ action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, statusId: s.id }) },
                  })),
                  trigger: ({ toggle }) => h('button', {
                    type: 'button',
                    className: 'tbp-kv-btn',
                    disabled: busy,
                    onClick: toggle,
                  },
                  h(StageIcon, { category: currentStage?.category ?? 'unstarted', color: currentStage?.color, size: 13 }),
                  h('span', { className: 'tbp-kv-text' }, displayStageName(currentStage?.name ?? ''))),
                }))),
            h('div', { className: 'tbp-kv-row' },
              h('span', { className: 'tbp-kv-key' }, t('propPriority')),
              h('div', { className: 'tbp-kv-val' },
                h(PortalMenu, {
                  align: 'end',
                  selectedId: task.priority,
                  items: PRIORITY_ORDER.map(p => ({
                    key: p,
                    label: t(`prio_${p}`),
                    icon: h(PriorityIcon, { priority: p, size: 12 }),
                    onSelect: () => { if (p !== task.priority) void mutate({ action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, priority: p }) },
                  })),
                  trigger: ({ toggle }) => h('button', {
                    type: 'button',
                    className: 'tbp-kv-btn',
                    disabled: busy,
                    onClick: toggle,
                  },
                  h(PriorityIcon, { priority: task.priority, size: 12 }),
                  h('span', { className: 'tbp-kv-text' }, t(`prio_${task.priority}`))),
                }))),
            h('div', { className: 'tbp-kv-row' },
              h('span', { className: 'tbp-kv-key' }, t('propProject')),
              h('div', { className: 'tbp-kv-val' },
                h(PortalMenu, {
                  align: 'end',
                  selectedId: pendingProjectId ?? task.projectId,
                  items: state.projects.map(p => ({
                    key: p.id,
                    label: `${displayProjectName(p.name)} (${p.key})`,
                    icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
                    onSelect: () => {
                      if (p.id !== task.projectId) setPendingProjectId(p.id)
                      else setPendingProjectId(null)
                    },
                  })),
                  trigger: ({ toggle }) => {
                    const shownProj = pendingProject ?? project
                    return h('button', {
                      type: 'button',
                      className: 'tbp-kv-btn',
                      disabled: busy,
                      onClick: toggle,
                    },
                    shownProj ? h('span', { className: 'tbp-dot', style: { background: shownProj.color } }) : null,
                    h('span', { className: 'tbp-kv-text' }, displayProjectName(shownProj?.name ?? '')),
                    shownProj ? h('span', { className: 'tbp-kv-mono' }, shownProj.key) : null)
                  },
                }))),
            h('div', { className: 'tbp-kv-row' },
              h('span', { className: 'tbp-kv-key' }, t('propDue')),
              h('div', { className: 'tbp-kv-val tbp-kv-due' },
                h('div', { className: `tbp-kv-due-wrap${task.dueAt ? '' : ' is-empty'}`, 'data-tone': dTone ?? undefined },
                  h(IconClockOutlineRegular, { size: 12 }),
                  h('span', { className: 'tbp-kv-text' }, formattedDue),
                  h('input', {
                    type: 'date',
                    className: 'tbp-kv-date-native',
                    value: task.dueAt ?? '',
                    disabled: busy,
                    'aria-label': t('propDue'),
                    onClick: e => { try { e.currentTarget.showPicker?.() } catch {} },
                    onChange: e => void mutate({ action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, dueAt: e.target.value || null }),
                  })),
                task.dueAt ? wrapTip(t('clearDue'), h('button', {
                  type: 'button',
                  className: 'tbp-kv-clear',
                  disabled: busy,
                  'aria-label': t('clearDue'),
                  onClick: () => void mutate({ action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, dueAt: null }),
                }, h(IconCloseOutlineRegular, { size: 11 })), 'top') : null)),
            h('div', { className: 'tbp-kv-row' },
              h('span', { className: 'tbp-kv-key' }, t('propParent')),
              h('div', { className: 'tbp-kv-val tbp-kv-parent' },
                h('button', {
                  type: 'button',
                  className: `tbp-kv-btn${parentTask ? '' : ' is-empty'}`,
                  disabled: busy,
                  onClick: () => onOpenParentPalette(task.id),
                },
                parentTask
                  ? h(React.Fragment, null,
                    h('span', { className: 'tbp-kv-mono' }, `${project?.key ?? 'TASK'}-${parentTask.number}`),
                    h('span', { className: 'tbp-kv-text' }, parentTask.title))
                  : h('span', { className: 'tbp-kv-text' }, t('specSetParent'))),
                parentTask ? wrapTip(t('openParent'), h('button', {
                  type: 'button',
                  className: 'tbp-kv-clear',
                  'aria-label': t('openParent'),
                  onClick: () => onSelectTask(parentTask.id),
                }, h(IconRightUpOutlineRegular, { size: 12 })), 'top') : null)),
            h('div', { className: 'tbp-kv-row is-labels' },
              h('span', { className: 'tbp-kv-key' }, t('propLabels')),
              h('div', { className: 'tbp-kv-val tbp-kv-labels' },
                selectedLabels.map(lbl => h('span', {
                  key: lbl.id,
                  className: 'tbp-kv-label-pill',
                  style: { '--lbl-c': lbl.color },
                },
                h('span', { className: 'tbp-label-dot' }),
                h('span', { className: 'tbp-kv-label-name' }, lbl.name),
                h('button', {
                  type: 'button',
                  className: 'tbp-kv-label-x',
                  disabled: busy,
                  'aria-label': `${t('specLabelRemove')}: ${lbl.name}`,
                  onClick: () => void toggleLabel(lbl.id),
                }, h(IconCloseOutlineRegular, { size: 9 })))),
                h(LabelManagerPopover, {
                  availLabels,
                  selectedIds: task.labelIds,
                  busy,
                  onToggle: toggleLabel,
                  onCreateAndAdd: createAndAddLabel,
                  onDeleteLabel: deleteLabelNow,
                  countOtherTasks: countOtherTasksWithLabel,
                  triggerLabel: selectedLabels.length === 0 ? t('specAddLabel') : '',
                })))))

        const drawerPropStripNode = h('div', { className: 'tbp-kv-strip' },
          pipelineNode,
          h('div', { className: 'tbp-prop-pills' },
            h(PortalMenu, {
              align: 'start',
              selectedId: task.priority,
              items: PRIORITY_ORDER.map(p => ({
                key: p,
                label: t(`prio_${p}`),
                icon: h(PriorityIcon, { priority: p, size: 12 }),
                onSelect: () => { if (p !== task.priority) void mutate({ action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, priority: p }) },
              })),
              trigger: ({ toggle }) => h('button', {
                type: 'button',
                className: 'tbp-prop-pill',
                disabled: busy,
                'aria-label': t('propPriority'),
                onClick: toggle,
              },
              h(PriorityIcon, { priority: task.priority, size: 11 }),
              h('span', null, t(`prio_${task.priority}`))),
            }),
            h(PortalMenu, {
              align: 'start',
              selectedId: pendingProjectId ?? task.projectId,
              items: state.projects.map(p => ({
                key: p.id,
                label: `${displayProjectName(p.name)} (${p.key})`,
                icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
                onSelect: () => {
                  if (p.id !== task.projectId) setPendingProjectId(p.id)
                  else setPendingProjectId(null)
                },
              })),
              trigger: ({ toggle }) => {
                const shownProj = pendingProject ?? project
                return h('button', {
                  type: 'button',
                  className: 'tbp-prop-pill',
                  disabled: busy,
                  'aria-label': t('propProject'),
                  onClick: toggle,
                },
                shownProj ? h('span', { className: 'tbp-dot', style: { background: shownProj.color } }) : null,
                h('span', { className: 'tbp-kv-mono' }, shownProj?.key ?? ''))
              },
            }),
            h('span', { className: `tbp-prop-pill is-due${task.dueAt ? '' : ' is-empty'}`, 'data-tone': dTone ?? undefined },
              h(IconClockOutlineRegular, { size: 11 }),
              h('span', null, formattedDue),
              h('input', {
                type: 'date',
                className: 'tbp-kv-date-native',
                value: task.dueAt ?? '',
                disabled: busy,
                'aria-label': t('propDue'),
                onClick: e => { try { e.currentTarget.showPicker?.() } catch {} },
                onChange: e => void mutate({ action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, dueAt: e.target.value || null }),
              }),
              task.dueAt ? h('button', {
                type: 'button',
                className: 'tbp-kv-label-x is-due-x',
                disabled: busy,
                'aria-label': t('clearDue'),
                onClick: e => {
                  e.stopPropagation()
                  void mutate({ action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, dueAt: null })
                },
              }, h(IconCloseOutlineRegular, { size: 9 })) : null),
            parentTask ? h('span', { className: 'tbp-prop-pill-group' },
              h('button', {
                type: 'button',
                className: 'tbp-prop-pill',
                disabled: busy,
                onClick: () => onOpenParentPalette(task.id),
              }, h('span', { className: 'tbp-kv-mono' }, `↑ ${project?.key ?? 'TASK'}-${parentTask.number}`)),
              wrapTip(t('openParent'), h('button', {
                type: 'button',
                className: 'tbp-prop-pill is-icon',
                'aria-label': t('openParent'),
                onClick: () => onSelectTask(parentTask.id),
              }, h(IconRightUpOutlineRegular, { size: 11 })), 'top'))
              : h('button', {
                type: 'button',
                className: 'tbp-prop-pill is-empty',
                disabled: busy,
                onClick: () => onOpenParentPalette(task.id),
              }, h(IconBranchOutlineRegular, { size: 11 }), h('span', null, t('propParent'))),
            selectedLabels.map(lbl => h('span', {
              key: lbl.id,
              className: 'tbp-kv-label-pill',
              style: { '--lbl-c': lbl.color },
            },
            h('span', { className: 'tbp-label-dot' }),
            h('span', { className: 'tbp-kv-label-name' }, lbl.name),
            h('button', {
              type: 'button',
              className: 'tbp-kv-label-x',
              disabled: busy,
              'aria-label': `${t('specLabelRemove')}: ${lbl.name}`,
              onClick: () => void toggleLabel(lbl.id),
            }, h(IconCloseOutlineRegular, { size: 9 })))),
            h(LabelManagerPopover, {
              availLabels,
              selectedIds: task.labelIds,
              busy,
              onToggle: toggleLabel,
              onCreateAndAdd: createAndAddLabel,
              onDeleteLabel: deleteLabelNow,
              countOtherTasks: countOtherTasksWithLabel,
              triggerLabel: selectedLabels.length === 0 ? t('propLabels') : '',
              compact: true,
            })))

        const chatsNode = h('section', { ref: chatsSecRef, className: 'tbp-section' },
          h('div', { className: 'tbp-sec-head' },
            h('h3', { className: 'tbp-sec-title' }, h(IconNewChatOutlineRegular, { size: 14 }), t('sectionChats'),
              task.sessionIds.length > 0 ? h('span', { className: 'tbp-sec-cnt' }, task.sessionIds.length) : null),
            h('div', { className: 'tbp-sec-acts' },
              h(Button, {
                size: 'sm', variant: 'ghost', disabled: busy,
                icon: h(IconPlusOutlineRegular, { size: 12 }),
                onClick: () => onOpenStartChat(task),
              }, t('specStartChatAction')),
              h(Menu, {
                open: linkChatOpen,
                onClose: () => setLinkChatOpen(false),
                portal: true,
                dense: true,
                align: 'end',
                anchor: h(Button, {
                  size: 'sm', variant: 'ghost', disabled: busy,
                  icon: h(IconLinkOutlineRegular, { size: 12 }),
                  onClick: () => setLinkChatOpen(v => !v),
                }, t('specLinkChatAction')),
                items: recentSessions.length > 0
                  ? recentSessions.slice(0, 20).map(s => ({ id: s.id, label: s.title || s.id }))
                  : [{ id: '__empty__', label: t('noAvailableChats'), disabled: true }],
                onSelect: id => {
                  setLinkChatOpen(false)
                  if (id !== '__empty__') {
                    void mutate({ action: 'link_session', taskId: task.id, sessionId: id, setActive: true }, t('sessionLinked')).then(ok => {
                      if (ok) onSelectSessionId?.(id)
                    })
                  }
                },
              }))),
          task.sessionIds.length === 0
            ? h('button', {
              type: 'button',
              className: 'tbp-empty-action-row',
              disabled: busy,
              onClick: () => onOpenStartChat(task),
            }, h(IconPlayOutlineRegular, { size: 12 }), h('span', null, t('specEmptyChatRow')))
            : h('div', { className: 'tbp-sess-list' },
              task.sessionIds.map(sid => {
                const rt = runtime?.[sid] ?? { state: 'idle' }
                const dotState = dotStateOf(rt)
                const rtTagTone = isErrorRuntime(rt) ? 'danger' : rt.state === 'needs_attention' ? 'warning' : rt.state === 'running' ? 'info' : 'success'
                const rtLabel = rt.state === 'needs_attention' && rt.reason ? t(`reason_${rt.reason}`) : t(`rt_${rt.state}`)
                const sTitle = sessionTitleOf(sid)
                const isPrimary = sid === task.primarySessionId
                const canFocusEmbed = Boolean(canEmbedChat && onFocusEmbeddedSession)
                const isActive = canFocusEmbed && sid === activeSessionId
                const isStale = isSessionStaleForTask(state, runtime, task, sid)
                return h('div', { key: sid, className: `tbp-sess-row${isActive ? ' is-active' : ''}${isSpecLayout ? ' is-stacked' : ''}` },
                  h('div', { className: 'tbp-sess-top' },
                    h(StateDot, { state: dotState, size: rt.state === 'running' ? undefined : 7 }),
                    h('button', {
                      type: 'button',
                      className: 'tbp-sess-focus-btn',
                      'data-mono': sTitle ? undefined : 'true',
                      title: sTitle || sid,
                      onClick: () => (canFocusEmbed ? onFocusEmbeddedSession(sid) : onOpenSession(sid)),
                    }, sTitle ?? sid),
                    !isSpecLayout && isStale ? h(Tag, { tone: 'warning' }, t('specStaleBadge')) : null,
                    !isSpecLayout && rt.state !== 'idle' ? h(Tag, {
                      tone: rtTagTone,
                    }, rtLabel) : null,
                    !isSpecLayout && isPrimary ? h(Tag, { tone: 'outline' }, t('primarySession')) : null,
                    h('div', { className: 'tbp-row-hover-acts' },
                      !isPrimary && task.sessionIds.length > 1 ? wrapTip(t('setPrimary'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true', disabled: busy, 'aria-label': t('setPrimary'),
                        onClick: () => void mutate({ action: 'link_session', taskId: task.id, sessionId: sid, makePrimary: true, setActive: false }),
                      }, h(IconCheck, { size: 12 })), 'top') : null,
                      canFocusEmbed ? wrapTip(t('openFullChat'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('openFullChat'),
                        onClick: () => onOpenSession(sid),
                      }, h(IconRightUpOutlineRegular, { size: 12 })), 'top') : null,
                      wrapTip(t('unlink'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true', disabled: busy, 'aria-label': t('unlink'),
                        onClick: () => setConfirmUnlinkTarget({ kind: 'session', sid, label: sTitle || sid }),
                      }, h(IconCloseOutlineRegular, { size: 12 })), 'top'))),
                  isSpecLayout && (isStale || rt.state !== 'idle' || isPrimary) ? h('div', { className: 'tbp-sess-badges' },
                    isStale ? h(Tag, { tone: 'warning' }, t('specStaleBadge')) : null,
                    rt.state !== 'idle' ? h(Tag, {
                      tone: rtTagTone,
                    }, rtLabel) : null,
                    isPrimary ? h(Tag, { tone: 'outline' }, t('primarySession')) : null) : null)
              })))

        const attachmentTypeLabel = att => {
          if (att.kind === 'memorial') return t(att.subtype === 'board' ? 'linkTypeBoard' : 'linkTypeDoc')
          if (att.kind === 'canvas') return t('linkTypeCanvas')
          if (att.kind === 'image') return t('linkTypeImage')
          if (att.kind === 'url') return t('linkTypeUrl')
          return t('linkTypeFile')
        }

        const evidencesNode = h('section', { ref: evidencesSecRef, className: 'tbp-section' },
          h('div', { className: 'tbp-sec-head' },
            h('h3', { className: 'tbp-sec-title' },
              h(IconChecklistOutlineRegular, { size: 14 }),
              t('sectionEvidences'),
              requiredEvidences.length > 0
                ? h(Tag, { tone: missingEvidences.length === 0 ? 'success' : 'warning' }, `${verifiedRequiredCount}/${requiredEvidences.length}`)
                : (taskEvidences.length > 0 ? h('span', { className: 'tbp-sec-cnt' }, taskEvidences.length) : null)),
            h('div', { className: 'tbp-sec-acts' },
              canShowAsBuilt ? wrapTip(t('asBuiltTip'), h(Button, {
                size: 'sm',
                variant: 'outline',
                disabled: asBuiltBusy || hardBusy,
                icon: h(taskHasAsBuilt ? IconRefreshOutlineRegular : IconListPenOutlineRegular, { size: 12 }),
                onClick: () => void handleGenerateAsBuilt(),
              }, asBuiltBusy ? t('asBuiltRunning') : t(taskHasAsBuilt ? 'asBuiltRefreshBtn' : 'asBuiltWriteBtn'))) : null,
              (taskEvidences.length > 0 || requiredEvidences.length > 0) && !evComposerOpen ? h(Button, {
                size: 'sm', variant: 'ghost', disabled: busy,
                icon: h(IconPlusOutlineRegular, { size: 12 }),
                onClick: () => openEvidenceComposer(),
              }, t('addLabelBtn')) : null)),
          missingEvidences.length > 0 ? h('div', { className: 'tbp-ev-missing-bar' },
            missingEvidences.map(kind => h('button', {
              key: kind,
              type: 'button',
              className: 'tbp-ev-missing-btn',
              disabled: busy,
              onClick: () => openEvidenceComposer(kind),
            }, h(IconPlusOutlineRegular, { size: 10 }), kind))) : null,
          taskEvidences.length > 0 ? h('div', { className: 'tbp-ev-list' },
            taskEvidences.map(ev => {
              const isReq = requiredEvidenceSet.has(ev.kind)
              const imgAtts = []
              const resAtts = []
              const seenKeys = new Set()
              for (const att of Array.isArray(ev.attachments) ? ev.attachments : []) {
                const key = `${att.kind}:${att.ref}`
                if (seenKeys.has(key)) continue
                seenKeys.add(key)
                if (att.kind === 'image' || (att.kind === 'file' && IMAGE_EXT_RE.test(att.ref || ''))) {
                  const src = resolveImageSrc(att.ref, att.cwd || project?.cwd || '')
                  if (src) imgAtts.push({ ...att, src })
                } else {
                  resAtts.push(att)
                }
              }
              if (ev.uri) {
                const uri = String(ev.uri).trim()
                const alreadyIn = [...seenKeys].some(k => k.endsWith(`:${uri}`))
                if (uri && !alreadyIn) {
                  if (uri.startsWith('/task-board/asset?id=') || uri.startsWith('/task-board/file-raw?') || IMAGE_EXT_RE.test(uri)) {
                    const src = resolveImageSrc(uri, project?.cwd || '')
                    if (src) imgAtts.push({ kind: 'image', ref: uri, title: ev.kind, src })
                  } else if (isHttpUrl(uri)) {
                    resAtts.push({ kind: 'url', ref: uri, title: uri })
                  } else if (CANVAS_REF_RE.test(uri)) {
                    resAtts.push({ kind: 'canvas', ref: uri, title: uri.split(/[\\/]/).pop() || uri, cwd: project?.cwd || '' })
                  } else {
                    resAtts.push({ kind: 'file', ref: uri, title: uri, cwd: project?.cwd || '' })
                  }
                }
              }
              return h('div', { key: ev.id, className: `tbp-ev-row${evEditId === ev.id && evComposerOpen ? ' is-editing' : ''}` },
                h('div', { className: 'tbp-ev-top' },
                  h(Tag, { tone: isReq ? 'success' : 'neutral' }, ev.kind),
                  h('span', { className: 'tbp-ev-meta' }, `${t(ev.author === 'agent' ? 'authorAgent' : 'authorUser')} · ${formatAgo(ev.verifiedAt)}`),
                  h('div', { className: 'tbp-row-hover-acts tbp-tl-acts' },
                    wrapTip(t('evidenceEdit'), h('button', {
                      type: 'button', className: 'tbp-btn', 'data-ghost': 'true', disabled: busy, 'aria-label': t('evidenceEdit'),
                      onClick: () => openEvidenceComposer(ev.kind, ev),
                    }, h(IconEditOutlineRegular, { size: 12 })), 'top'),
                    ev.uri ? wrapTip(t('evidenceCopyUri'), h('button', {
                      type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('evidenceCopyUri'),
                      onClick: () => void handleCopyEvidenceUri(ev.uri),
                    }, h(IconCopyOutlineRegular, { size: 12 })), 'top') : null,
                    wrapTip(t('evidenceRemove'), h('button', {
                      type: 'button', className: 'tbp-btn', 'data-ghost': 'true', disabled: busy, 'aria-label': t('evidenceRemove'),
                      onClick: () => void handleDeleteEvidence(ev.id),
                    }, h(IconTrashOutlineRegular, { size: 12 })), 'top'))),
                h('div', { className: 'tbp-ev-summary' }, ev.summary),
                imgAtts.length > 0 ? h('div', { className: `tbp-ev-thumbs${isSpecLayout ? ' is-wide' : ''}` },
                  imgAtts.map((att, idx) => h('button', {
                    key: `${att.ref}:${idx}`,
                    type: 'button',
                    className: 'tbp-ev-thumb-btn',
                    title: att.title || att.ref,
                    onClick: () => onPreviewImage?.({ src: att.src, alt: att.title || ev.kind || '' }),
                  }, h('img', { src: att.src, alt: att.title || '', loading: 'lazy' })))) : null,
                resAtts.length > 0 ? h('div', { className: 'tbp-ev-atts' },
                  resAtts.map((att, idx) => h('button', {
                    key: `${att.kind}:${att.ref}:${idx}`,
                    type: 'button',
                    className: 'tbp-ev-att-chip',
                    title: `${att.title || att.ref} (${att.ref})`,
                    onClick: () => openRichResource(att),
                  },
                  h('span', { className: 'tbp-link-ico' }, h(ResourceIcon, { kind: att.kind, subtype: att.subtype, target: att.ref, size: 13 })),
                  att.kind === 'file' && !att.title && PathLabel
                    ? h(PathLabel, { path: att.ref, className: 'tbp-ev-att-title' })
                    : h('span', { className: 'tbp-ev-att-title' }, att.title || att.ref),
                  h(Tag, { tone: att.kind === 'canvas' ? 'info' : 'neutral' }, attachmentTypeLabel(att))))) : null)
            })) : null,
          evComposerOpen ? h('div', {
            className: 'tbp-ev-composer',
            onDragOver: e => { if (canUploadImage && e.dataTransfer?.types?.includes?.('Files')) e.preventDefault() },
            onDrop: e => {
              if (!canUploadImage) return
              const imgs = extractClipboardImageFiles(e.dataTransfer)
              if (imgs.length > 0) {
                e.preventDefault()
                void uploadEvidenceImages(imgs)
              }
            },
          },
          canUploadImage ? h('input', {
            ref: evFileInputRef,
            type: 'file',
            accept: 'image/png,image/jpeg,image/webp,image/gif',
            multiple: true,
            style: { display: 'none' },
            onChange: e => {
              const files = Array.from(e.target.files ?? [])
              e.target.value = ''
              if (files.length > 0) void uploadEvidenceImages(files)
            },
          }) : null,
          h('div', { className: 'tbp-ev-form-row' },
            h(PortalMenu, {
              align: 'start',
              selectedId: evKind,
              items: [
                ...evidenceKindChoices.map(item => ({
                  key: item.kind,
                  label: item.required ? `${item.kind} (${t('evidenceRequiredTag')})` : item.kind,
                  onSelect: () => { setEvKind(item.kind); setEvError(null) },
                })),
                '-',
                {
                  key: '__custom__',
                  label: t('evidenceKindCustom'),
                  onSelect: () => { setEvKind('__custom__'); setEvError(null) },
                },
              ],
              trigger: ({ toggle }) => h('button', {
                type: 'button',
                className: 'tbp-btn tbp-ev-kind-btn',
                disabled: busy,
                'aria-label': t('evidenceKindLabel'),
                onClick: toggle,
              },
              h('span', { className: 'tbp-kv-mono' }, evKind === '__custom__' ? t('evidenceKindCustom') : evKind),
              h(IconChevronDownOutlineRegular, { size: 11 })),
            }),
            evKind === '__custom__' ? h(Input, {
              className: 'tbp-input',
              value: evCustomKind,
              disabled: busy,
              placeholder: t('customEvidencePh'),
              'aria-label': t('customEvidencePh'),
              onChange: e => { setEvCustomKind(e.target.value); if (evError) setEvError(null) },
              onKeyDown: e => {
                if (isComposingEvent(e)) return
                if (e.key === 'Escape') { e.preventDefault(); closeEvidenceComposer() }
              },
            }) : null),
          h('textarea', {
            ref: evSummaryInputRef,
            className: 'tbp-desc tbp-ev-summary-in',
            rows: 2,
            value: evSummary,
            disabled: busy,
            placeholder: t('evidenceSummaryPh'),
            'aria-label': t('evidenceSummaryPh'),
            onChange: e => setEvSummary(e.target.value),
            onPaste: e => {
              if (!canUploadImage) return
              const imgs = extractClipboardImageFiles(e.clipboardData)
              if (imgs.length > 0) {
                e.preventDefault()
                void uploadEvidenceImages(imgs)
              }
            },
            onKeyDown: e => {
              if (isComposingEvent(e)) return
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && evSummary.trim()) {
                e.preventDefault()
                void submitEvidence()
              } else if (e.key === 'Escape') {
                e.preventDefault()
                closeEvidenceComposer()
              }
            },
          }),
          (evUriOpen || evUri) ? h(Input, {
            className: 'tbp-input',
            value: evUri,
            disabled: busy,
            placeholder: t('evidenceUriPh'),
            'aria-label': t('evidenceUriPh'),
            onChange: e => setEvUri(e.target.value),
            onKeyDown: e => {
              if (isComposingEvent(e)) return
              if (e.key === 'Enter' && evSummary.trim()) {
                e.preventDefault()
                void submitEvidence()
              } else if (e.key === 'Escape') {
                e.preventDefault()
                closeEvidenceComposer()
              }
            },
          }) : null,
          evAttachments.length > 0 ? h('div', { className: 'tbp-ev-staged' },
            evAttachments.map((att, idx) => {
              const isImg = att.kind === 'image' || (att.kind === 'file' && IMAGE_EXT_RE.test(att.ref || ''))
              const src = isImg ? resolveImageSrc(att.ref, att.cwd || project?.cwd || '') : ''
              if (isImg && src) {
                return h('div', { key: `${att.kind}:${att.ref}:${idx}`, className: 'tbp-composer-thumb' },
                  h('button', {
                    type: 'button',
                    className: 'tbp-composer-thumb-img',
                    onClick: () => onPreviewImage?.({ src, alt: att.title || '' }),
                  }, h('img', { src, alt: att.title || '' })),
                  h('button', {
                    type: 'button',
                    className: 'tbp-composer-thumb-del',
                    'aria-label': t('evidenceRemoveAttachment'),
                    onClick: () => removeEvidenceAttachment(idx),
                  }, h(IconCloseOutlineRegular, { size: 10 })))
              }
              return h('span', { key: `${att.kind}:${att.ref}:${idx}`, className: 'tbp-ev-stage-chip' },
                h(ResourceIcon, { kind: att.kind, subtype: att.subtype, size: 12 }),
                h('span', { className: 'tbp-ev-stage-title', title: att.ref }, att.title || att.ref),
                h('button', {
                  type: 'button',
                  className: 'tbp-ev-stage-del',
                  'aria-label': t('evidenceRemoveAttachment'),
                  onClick: () => removeEvidenceAttachment(idx),
                }, h(IconCloseOutlineRegular, { size: 10 })))
            })) : null,
          evError ? h('span', { className: 'tbp-policy-err', role: 'alert' }, evError) : null,
          h('div', { className: 'tbp-note-composer-foot' },
            h('div', { className: 'tbp-composer-tools' },
              canUploadImage ? h('button', {
                type: 'button',
                className: 'tbp-composer-slash-btn',
                disabled: busy || evUploading || evAttachments.length >= MAX_ATTACHMENTS_PER_EVIDENCE,
                onMouseDown: e => e.preventDefault(),
                onClick: () => evFileInputRef.current?.click(),
              }, h(IconImageGlyph, { size: 12 }), evUploading ? t('composerUploadingImage') : t('evidenceAttachImage')) : null,
              h('button', {
                type: 'button',
                className: 'tbp-composer-slash-btn',
                disabled: busy || evAttachments.length >= MAX_ATTACHMENTS_PER_EVIDENCE,
                onMouseDown: e => e.preventDefault(),
                onClick: () => setPickerState({ mode: 'pick', initialTab: 'canvas', allowImages: true, onPicked: addEvidenceAttachment }),
              }, h(IconLinkOutlineRegular, { size: 12 }), t('evidenceAttachResource')),
              (!evUriOpen && !evUri) ? h('button', {
                type: 'button',
                className: 'tbp-composer-slash-btn',
                disabled: busy,
                onMouseDown: e => e.preventDefault(),
                onClick: () => setEvUriOpen(true),
              }, t('evidenceToggleUri')) : null),
            h('div', { style: { display: 'flex', gap: 6 } },
              h(Button, { size: 'sm', variant: 'ghost', onClick: closeEvidenceComposer }, t('cancel')),
              h(Button, {
                size: 'sm',
                variant: 'primary',
                disabled: busy || evUploading || !evSummary.trim() || (evKind === '__custom__' && !evCustomKind.trim()),
                onClick: () => void submitEvidence(),
              }, t(evEditId ? 'evidenceSaveBtn' : 'evidenceAddBtn')))))
            : (taskEvidences.length === 0 && requiredEvidences.length === 0 ? h('button', {
              type: 'button',
              className: 'tbp-ghost-add-btn',
              disabled: busy,
              onClick: () => openEvidenceComposer(),
            }, h(IconPlusOutlineRegular, { size: 12 }), h('span', null, t('evidenceAddTrigger'))) : null))

        const linksNode = h('section', { ref: linksSecRef, className: 'tbp-section' },
          h('div', { className: 'tbp-sec-head' },
            h('h3', { className: 'tbp-sec-title' }, h(IconLinkOutlineRegular, { size: 14 }), t('sectionLinks'),
              taskLinks.length > 0 ? h('span', { className: 'tbp-sec-cnt' }, taskLinks.length) : null),
            h(Button, {
              size: 'sm', variant: 'ghost', disabled: busy,
              icon: h(IconPlusOutlineRegular, { size: 12 }),
              onClick: () => setPickerState({ mode: 'link', initialTab: 'memorial', allowImages: true }),
            }, t('specLinkAction'))),
          taskLinks.length === 0
            ? h('button', {
              type: 'button',
              className: 'tbp-empty-action-row',
              disabled: busy,
              onClick: () => setPickerState({ mode: 'link', initialTab: 'memorial', allowImages: true }),
            }, h(IconPlusOutlineRegular, { size: 12 }), h('span', null, t('specEmptyLinksRow')))
            : h('div', { className: `tbp-links-list${isSpecLayout ? ' is-grid' : ''}` },
              taskLinks.map(link => {
                const typeLabel = link.kind === 'memorial'
                  ? t(link.subtype === 'board' ? 'linkTypeBoard' : 'linkTypeDoc')
                  : link.kind === 'github'
                    ? t(link.subtype === 'pr' ? 'linkTypeGithubPr' : (link.subtype === 'issue' ? 'linkTypeGithubIssue' : 'linkTypeGithub'))
                    : t(link.kind === 'canvas' ? 'linkTypeCanvas' : 'linkTypeFile')
                const typeTone = link.kind === 'canvas'
                  ? 'info'
                  : (link.kind === 'github' ? 'info' : (link.kind === 'memorial' && link.subtype === 'board' ? 'warning' : 'neutral'))
                return h('div', { key: link.id, className: 'tbp-link-row' },
                  h('button', {
                    type: 'button',
                    className: 'tbp-link-main',
                    title: `${link.title} (${link.ref})`,
                    onClick: () => handleOpenLink(link),
                  },
                  h('span', { className: 'tbp-link-ico' }, h(ResourceIcon, { kind: link.kind, subtype: link.subtype, path: link.ref, size: 14 })),
                  h('span', { className: 'tbp-link-copy' },
                    h('span', { className: 'tbp-link-title' }, link.title),
                    link.kind === 'file' && PathLabel
                      ? h(PathLabel, { path: link.ref, className: 'tbp-link-ref' })
                      : h('span', { className: 'tbp-link-ref' }, link.ref))),
                  h(Tag, { tone: typeTone }, typeLabel),
                  h('div', { className: 'tbp-row-hover-acts' },
                    link.kind === 'file' && typeof openNativeDocumentPreview === 'function' && canNativeDocumentPreview?.()
                      ? wrapTip(t('previewOpenNative'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('previewOpenNative'),
                        onClick: () => {
                          const abs = resolveResourceAbsPath(link.ref, link.cwd || project?.cwd || '')
                          const sid = activeSessionId || task.primarySessionId || task.sessionIds[0] || undefined
                          if (openNativeDocumentPreview(abs, { sessionId: sid })) showToast(t('previewNativeOpened'))
                          else showToast(t('previewNativeUnavailable'), 'error')
                        },
                      }, h(IconEyeOutlineRegular || IconFolderOpenOutlineRegular || IconRightUpOutlineRegular, { size: 12 })), 'top') : null,
                    link.kind !== 'memorial' && link.kind !== 'github' ? wrapTip(t('linkPreview'), h('button', {
                      type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('linkPreview'),
                      onClick: () => {
                        const target = { path: link.ref, cwd: link.cwd || project?.cwd || '', title: link.title }
                        if (link.kind === 'canvas') setCanvasPreviewTarget(target)
                        else setPreviewTarget(target)
                      },
                    }, h(IconRightUpOutlineRegular, { size: 12 })), 'top') : null,
                    wrapTip(t('linkCopyPath'), h('button', {
                      type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('linkCopyPath'),
                      onClick: () => void handleCopyLinkRef(link),
                    }, h(IconCopyOutlineRegular, { size: 12 })), 'top'),
                    wrapTip(t('unlink'), h('button', {
                      type: 'button', className: 'tbp-btn', 'data-ghost': 'true', disabled: busy, 'aria-label': t('unlink'),
                      onClick: () => setConfirmUnlinkTarget({ kind: 'resource', link }),
                    }, h(IconCloseOutlineRegular, { size: 12 })), 'top')))
              })))

        const taskVisualsRailNode = allTaskImages.length > 0 ? h('section', { className: 'tbp-section tbp-spec-imgs-sec' },
          h('div', { className: 'tbp-sec-head' },
            h('h3', { className: 'tbp-sec-title' }, h(IconImageGlyph, { size: 13 }), t('sectionVisualAssets'),
              h('span', { className: 'tbp-sec-cnt' }, allTaskImages.length))),
          h('div', { className: 'tbp-spec-thumbs' },
            allTaskImages.map((img, idx) => h('button', {
              key: img.src,
              type: 'button',
              className: 'tbp-spec-thumb-btn',
              'aria-label': `${t('specLightboxDialog')} ${idx + 1}`,
              onClick: () => onPreviewImage?.({ src: img.src, alt: img.alt || '' }),
            }, h('img', { src: img.src, alt: img.alt || '', loading: 'lazy' }))))) : null

        const subtasksNode = h('section', { ref: subtasksSecRef, className: 'tbp-section' },
          h('div', { className: 'tbp-sec-head' },
            h('h3', { className: 'tbp-sec-title' }, h(IconChecklistOutlineRegular, { size: 14 }), t('sectionSubtasks'),
              subtasks.length > 0 ? h(Tag, { tone: subtasksDone === subtasks.length ? 'success' : 'neutral' }, `${subtasksDone}/${subtasks.length}`) : null),
            importableChecklistItems.length > 0 ? h('button', {
              type: 'button',
              className: 'tbp-chain-pill',
              disabled: busy,
              onClick: () => void handleCreateSubtasksFromSpec(),
            }, h(IconPlusOutlineRegular, { size: 11 }), tf('specSubtasksFromSpec', { n: importableChecklistItems.length })) : null),
          subtasks.length > 0 ? h('div', { className: 'tbp-progress' },
            h('div', { className: 'tbp-progress-fill', style: { width: `${Math.round((subtasksDone / subtasks.length) * 100)}%` } })) : null,
          subtasks.length > 0 ? h('div', { className: 'tbp-sub-list' },
            subtasks.map(sub => {
              const subStage = stageById.get(sub.statusId)
              const done = subStage?.category === 'completed'
              const subProj = state.projects.find(p => p.id === sub.projectId)
              const subIdent = `${subProj?.key ?? 'TASK'}-${sub.number}`
              const subRt = getTaskRuntime(sub, runtime)
              const subSid = resolveTaskSessionId(sub, runtime)
              const subHasSessions = Boolean(subSid)
              const subHasChildren = state.tasks.some(tk => tk.parentTaskId === sub.id)
              const isConfirmDel = confirmDelSubId === sub.id
              return h('div', { key: sub.id, className: 'tbp-sub-entry' },
                h('div', {
                  className: 'tbp-sub-row',
                  onContextMenu: onTaskContextMenu ? e => onTaskContextMenu(e, sub) : undefined,
                },
                  Checkbox
                    ? h(Checkbox, { checked: done, disabled: busy, label: '', 'aria-label': `${t('toggleSubtask')}: ${sub.title}`, onChange: () => void toggleSubtask(sub) })
                    : h('input', { type: 'checkbox', checked: done, disabled: busy, 'aria-label': sub.title, onChange: () => void toggleSubtask(sub) }),
                  h('span', { className: 'tbp-card-id' }, subIdent),
                  h('button', {
                    type: 'button',
                    className: `tbp-sub-btn${done ? ' is-done' : ''}`,
                    onClick: () => onSelectTask(sub.id),
                  }, sub.title),
                  h(RuntimeBadge, { rt: subRt, onClick: subRt?.sessionId ? () => onOpenSession?.(subRt.sessionId) : undefined }),
                  h('div', { className: 'tbp-row-hover-acts' },
                    wrapTip(subHasSessions ? t('openChat') : t('specStartSubtaskChat'), h('button', {
                      type: 'button',
                      className: 'tbp-btn',
                      'data-ghost': 'true',
                      'aria-label': subHasSessions ? t('openChat') : t('specStartSubtaskChat'),
                      onClick: e => {
                        e.stopPropagation()
                        if (subSid) onOpenSession?.(subSid)
                        else onOpenStartChat(sub)
                      },
                    }, h(subHasSessions ? IconNewChatOutlineRegular : IconPlayOutlineRegular, { size: 12 })), 'top'),
                    wrapTip(t('deleteSubtask'), h('button', {
                      type: 'button',
                      className: 'tbp-btn tbp-sub-del-ghost',
                      'data-ghost': 'true',
                      disabled: busy,
                      'aria-label': `${t('deleteSubtask')}: ${subIdent}`,
                      onClick: e => {
                        e.stopPropagation()
                        if (subHasChildren && onDeleteTask) onDeleteTask(sub)
                        else setConfirmDelSubId(cur => (cur === sub.id ? null : sub.id))
                      },
                    }, h(IconTrashOutlineRegular, { size: 12 })), 'top'))),
                isConfirmDel ? h('div', { className: 'tbp-confirm-bar' },
                  h('span', null, tf('deleteTaskConfirm', { id: subIdent })),
                  h('div', { style: { display: 'flex', gap: 6 } },
                    h(Button, { size: 'sm', variant: 'outline', onClick: () => setConfirmDelSubId(null) }, t('cancel')),
                    h(Button, {
                      size: 'sm', variant: 'primary', className: 'tbp-danger-fill', disabled: busy,
                      onClick: async () => {
                        const ok = await mutate({ action: 'delete_task', taskId: sub.id, expectedVersion: sub.version }, t('taskDeleted'))
                        if (ok) setConfirmDelSubId(null)
                      },
                    }, t('delete')))) : null)
            })) : null,
          (subtaskComposerOpen || newSubtaskText)
            ? h('div', { className: 'tbp-inline-add' },
              h(Input, {
                ref: subtaskInputRef,
                className: 'tbp-input',
                value: newSubtaskText,
                disabled: busy,
                placeholder: t('addSubtaskPlaceholder'),
                'aria-label': t('addSubtaskPlaceholder'),
                onChange: e => setNewSubtaskText(e.target.value),
                onBlur: () => { if (!newSubtaskText.trim()) setSubtaskComposerOpen(false) },
                onKeyDown: e => {
                  if (isComposingEvent(e)) return
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void addSubtask()
                  } else if (e.key === 'Escape' && !newSubtaskText.trim()) {
                    e.preventDefault()
                    setSubtaskComposerOpen(false)
                  }
                },
              }),
              h(Button, {
                size: 'sm',
                variant: 'outline',
                disabled: busy || !newSubtaskText.trim(),
                onMouseDown: e => e.preventDefault(),
                onClick: () => void addSubtask(),
              }, t('addSubtaskBtn')))
            : h('button', {
              type: 'button',
              className: 'tbp-ghost-add-btn',
              disabled: busy,
              onClick: openSubtaskComposer,
            }, h(IconPlusOutlineRegular, { size: 12 }), h('span', null, t('specAddSubtaskTrigger'))))

        const notesNode = h('section', { ref: timelineSecRef, className: 'tbp-section' },
          canUploadImage ? h('input', {
            ref: noteFileInputRef,
            type: 'file',
            accept: 'image/png,image/jpeg,image/webp,image/gif',
            multiple: true,
            style: { display: 'none' },
            onChange: e => {
              const files = Array.from(e.target.files ?? [])
              e.target.value = ''
              if (files.length > 0) void uploadNoteImages(files, noteUploadTargetRef.current)
            },
          }) : null,
          h('div', { className: 'tbp-sec-head' },
            h('h3', { className: 'tbp-sec-title' }, h(IconListPenOutlineRegular, { size: 14 }), t('sectionTimeline'),
              task.notes.length > 0 ? h('span', { className: 'tbp-sec-cnt' }, task.notes.length) : null),
            task.notes.length > 0 && !noteComposerOpen && !noteText ? h(Button, {
              size: 'sm', variant: 'ghost', disabled: busy,
              icon: h(IconPlusOutlineRegular, { size: 12 }),
              onClick: openNoteComposer,
            }, t('specAddNoteBtn')) : null),
          task.notes.length > 0 ? h('div', { className: 'tbp-timeline' },
            task.notes.map(note => {
              const isEditing = editNoteId === note.id
              const isConfirmDel = confirmDelNoteId === note.id
              const isAgent = note.author === 'agent'
              const srcTitle = note.sessionId ? (sessionTitleOf(note.sessionId) || note.sessionId.slice(0, 8)) : null
              const handleOpenNoteSession = () => {
                if (!note.sessionId) return
                if (canEmbedChat && onFocusEmbeddedSession && task.sessionIds.includes(note.sessionId)) {
                  onFocusEmbeddedSession(note.sessionId)
                } else {
                  onOpenSession(note.sessionId)
                }
              }
              return h('div', { key: note.id, className: 'tbp-tl-item' },
                h('span', { className: 'tbp-tl-dot', 'data-author': isAgent ? 'agent' : 'user', 'aria-hidden': true }),
                h('div', { className: 'tbp-tl-main' },
                  h('div', { className: 'tbp-tl-head' },
                    h('span', { className: 'tbp-tl-author', 'data-author': isAgent ? 'agent' : 'user' }, t(isAgent ? 'authorAgent' : 'authorUser')),
                    h('span', { className: 'tbp-tl-time' }, formatAgo(note.createdAt)),
                    note.sessionId ? h('button', {
                      type: 'button',
                      className: 'tbp-tl-sess-chip',
                      title: sessionTitleOf(note.sessionId) || note.sessionId,
                      onClick: handleOpenNoteSession,
                    }, h(IconNewChatOutlineRegular, { size: 10 }), h('span', null, srcTitle)) : null,
                    h('div', { className: 'tbp-row-hover-acts tbp-tl-acts' },
                      wrapTip(t('editNote'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('editNote'),
                        onClick: () => {
                          if (isEditing) { setEditNoteId(null); setEditNoteText('') }
                          else { setEditNoteId(note.id); setEditNoteText(note.body); setConfirmDelNoteId(null) }
                        },
                      }, h(IconEditOutlineRegular, { size: 12 })), 'top'),
                      wrapTip(t('deleteNote'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('deleteNote'),
                        onClick: () => { setConfirmDelNoteId(isConfirmDel ? null : note.id); setEditNoteId(null) },
                      }, h(IconTrashOutlineRegular, { size: 12 })), 'top'))),
                  isConfirmDel ? h('div', { className: 'tbp-confirm-bar' },
                    h('span', null, t('deleteNoteConfirm')),
                    h('div', { style: { display: 'flex', gap: 6 } },
                      h(Button, { size: 'sm', variant: 'outline', onClick: () => setConfirmDelNoteId(null) }, t('cancel')),
                      h(Button, {
                        size: 'sm', variant: 'primary', className: 'tbp-danger-fill', disabled: busy,
                        onClick: async () => {
                          const ok = await mutate({ action: 'delete_note', taskId: task.id, noteId: note.id }, t('noteDeleted'))
                          if (ok) setConfirmDelNoteId(null)
                        },
                      }, t('delete')))) : null,
                  isEditing ? h('div', {
                    className: 'tbp-note-composer',
                    onDragOver: e => { if (canUploadImage && e.dataTransfer?.types?.includes?.('Files')) e.preventDefault() },
                    onDrop: e => {
                      if (!canUploadImage) return
                      const imgs = extractClipboardImageFiles(e.dataTransfer)
                      if (imgs.length > 0) {
                        e.preventDefault()
                        void uploadNoteImages(imgs, 'edit')
                      }
                    },
                  },
                  h('textarea', {
                    ref: editNoteInputRef,
                    className: 'tbp-desc',
                    style: { minHeight: 64 },
                    value: editNoteText,
                    disabled: busy,
                    onChange: e => setEditNoteText(e.target.value),
                    onPaste: e => {
                      if (!canUploadImage) return
                      const imgs = extractClipboardImageFiles(e.clipboardData)
                      if (imgs.length > 0) {
                        e.preventDefault()
                        void uploadNoteImages(imgs, 'edit')
                      }
                    },
                    onKeyDown: e => {
                      if (isComposingEvent(e)) return
                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                        e.preventDefault()
                        void saveEditNote(note.id)
                      } else if (e.key === 'Escape') {
                        e.preventDefault()
                        setEditNoteId(null)
                        setEditNoteText('')
                      }
                    },
                  }),
                  h('div', { className: 'tbp-note-composer-foot' },
                    h('div', { className: 'tbp-composer-tools' },
                      canUploadImage ? h('button', {
                        type: 'button',
                        className: 'tbp-composer-slash-btn',
                        disabled: busy || noteUploading === 'edit',
                        onMouseDown: e => e.preventDefault(),
                        onClick: () => { noteUploadTargetRef.current = 'edit'; noteFileInputRef.current?.click() },
                      }, h(IconImageGlyph, { size: 12 }), noteUploading === 'edit' ? t('composerUploadingImage') : t('noteAttachImage')) : null,
                      h('button', {
                        type: 'button',
                        className: 'tbp-composer-slash-btn',
                        disabled: busy,
                        onMouseDown: e => e.preventDefault(),
                        onClick: () => setPickerState({ mode: 'pick', initialTab: 'canvas', allowImages: true, onPicked: item => insertResourceIntoNote('edit', item) }),
                      }, h(IconLinkOutlineRegular, { size: 12 }), t('noteAttachResource')),
                      h('span', { className: 'tbp-composer-hint' }, t('specNoteShortcutHint'))),
                    h('div', { style: { display: 'flex', gap: 6 } },
                      h(Button, { size: 'sm', variant: 'outline', onClick: () => { setEditNoteId(null); setEditNoteText('') } }, t('cancel')),
                      h(Button, { size: 'sm', variant: 'primary', disabled: busy || !editNoteText.trim(), onClick: () => void saveEditNote(note.id) }, t('save')))))
                    : h(SpecMarkdownView, { text: note.body, variant: 'compact', className: 'tbp-note-md', onPreviewImage, onOpenResource: handleOpenResourceUri })))
            })) : null,
          (noteComposerOpen || noteText)
            ? h('div', {
              className: 'tbp-note-composer',
              onDragOver: e => { if (canUploadImage && e.dataTransfer?.types?.includes?.('Files')) e.preventDefault() },
              onDrop: e => {
                if (!canUploadImage) return
                const imgs = extractClipboardImageFiles(e.dataTransfer)
                if (imgs.length > 0) {
                  e.preventDefault()
                  void uploadNoteImages(imgs, 'new')
                }
              },
            },
            h('textarea', {
              ref: noteInputRef,
              className: 'tbp-desc',
              style: { minHeight: 68 },
              value: noteText,
              disabled: busy,
              placeholder: t('notePlaceholder'),
              'aria-label': t('notePlaceholder'),
              onChange: e => setNoteText(e.target.value),
              onPaste: e => {
                if (!canUploadImage) return
                const imgs = extractClipboardImageFiles(e.clipboardData)
                if (imgs.length > 0) {
                  e.preventDefault()
                  void uploadNoteImages(imgs, 'new')
                }
              },
              onKeyDown: e => {
                if (isComposingEvent(e)) return
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault()
                  void addNote()
                } else if (e.key === 'Escape' && !noteText.trim()) {
                  e.preventDefault()
                  setNoteComposerOpen(false)
                }
              },
            }),
            h('div', { className: 'tbp-note-composer-foot' },
              h('div', { className: 'tbp-composer-tools' },
                canUploadImage ? h('button', {
                  type: 'button',
                  className: 'tbp-composer-slash-btn',
                  disabled: busy || noteUploading === 'new',
                  onMouseDown: e => e.preventDefault(),
                  onClick: () => { noteUploadTargetRef.current = 'new'; noteFileInputRef.current?.click() },
                }, h(IconImageGlyph, { size: 12 }), noteUploading === 'new' ? t('composerUploadingImage') : t('noteAttachImage')) : null,
                h('button', {
                  type: 'button',
                  className: 'tbp-composer-slash-btn',
                  disabled: busy,
                  onMouseDown: e => e.preventDefault(),
                  onClick: () => setPickerState({ mode: 'pick', initialTab: 'canvas', allowImages: true, onPicked: item => insertResourceIntoNote('new', item) }),
                }, h(IconLinkOutlineRegular, { size: 12 }), t('noteAttachResource')),
                h('span', { className: 'tbp-composer-hint' }, t('specNoteShortcutHint'))),
              h('div', { style: { display: 'flex', gap: 6 } },
                h(Button, { size: 'sm', variant: 'ghost', onClick: () => { setNoteText(''); setNoteComposerOpen(false) } }, t('cancel')),
                h(Button, { size: 'sm', variant: 'primary', disabled: busy || !noteText.trim(), onClick: () => void addNote() }, t('addNote')))))
            : h('button', {
              type: 'button',
              className: 'tbp-ghost-add-btn',
              disabled: busy,
              onClick: openNoteComposer,
            }, h(IconPlusOutlineRegular, { size: 12 }), h('span', null, t('specAddNoteTrigger'))))

        const modalsNode = h(React.Fragment, null,
          pickerState ? h(ResourcePickerModal, {
            task,
            project,
            mode: pickerState.mode,
            initialTab: pickerState.initialTab,
            allowImages: pickerState.allowImages !== false,
            onLink: handleLinkResource,
            onPick: pickerState.onPicked,
            onClose: () => setPickerState(null),
            showToast,
          }) : null,
          canvasPreviewTarget ? h(CanvasPreviewModal, {
            target: canvasPreviewTarget,
            sessionId: activeSessionId || task.primarySessionId || task.sessionIds[0] || null,
            onOpenInSidebar: (activeSessionId || task.primarySessionId || task.sessionIds[0]) ? openCanvasInSidebar : null,
            onPreviewImage,
            onClose: () => setCanvasPreviewTarget(null),
            showToast,
          }) : null,
          previewTarget ? h(FilePreviewModal, {
            target: previewTarget,
            onPreviewImage,
            sessionId: activeSessionId || task.primarySessionId || task.sessionIds[0] || undefined,
            onClose: () => setPreviewTarget(null),
            showToast,
          }) : null,
          confirmReload ? (() => {
            const latestTask = store.getSnapshot().state?.tasks?.find(tk => tk.id === task.id) ?? task
            const localTitle = String(titleRef.current ?? title ?? '')
            const localDesc = String(editorApiRef.current?.getMarkdown?.() ?? draftDescRef.current ?? '')
            const reloadDiffs = []
            if (localTitle !== (latestTask.title ?? '')) {
              reloadDiffs.push({ path: `${identifier} · ${t('fTitle')}`, oldText: localTitle, newText: latestTask.title ?? '' })
            }
            if (localDesc !== (latestTask.description ?? '')) {
              reloadDiffs.push({ path: `${identifier} · Spec`, oldText: localDesc, newText: latestTask.description ?? '' })
            }
            return h(Modal, {
              open: true,
              tone: 'warning',
              title: t('reloadDiscardTitle'),
              description: t('reloadDiscardDesc'),
              closeLabel: t('cancel'),
              className: `tbp-modal ${reloadDiffs.length > 0 ? 'tbp-modal-lg' : 'tbp-modal-md'}`,
              contentClassName: 'tbp-modal-content',
              onClose: () => { if (!hardBusy) setConfirmReload(false) },
              footer: h(React.Fragment, null,
                h(Button, { variant: 'outline', disabled: hardBusy, 'data-modal-autofocus': true, onClick: () => setConfirmReload(false) }, t('cancel')),
                h(Button, {
                  variant: 'primary',
                  className: 'tbp-danger-fill',
                  disabled: hardBusy,
                  onClick: async () => {
                    setConfirmReload(false)
                    await handleReload()
                  },
                }, t('reloadDiscardConfirm'))),
            }, renderNativeDiff(reloadDiffs, 18))
          })() : null,
          confirmPublishSpec ? h(Modal, {
            open: true,
            title: tf('syncSpecModalTitle', { rev: confirmPublishSpec.rev }),
            description: t('syncSpecModalDesc'),
            closeLabel: t('cancel'),
            className: 'tbp-modal tbp-modal-lg',
            contentClassName: 'tbp-modal-content',
            onClose: () => { if (!syncSpecBusy) setConfirmPublishSpec(null) },
            footer: h(React.Fragment, null,
              h(Button, { variant: 'outline', disabled: syncSpecBusy, onClick: () => setConfirmPublishSpec(null) }, t('cancel')),
              h(Button, {
                variant: 'primary',
                disabled: syncSpecBusy,
                onClick: async () => {
                  setConfirmPublishSpec(null)
                  await executePublishSpec()
                },
              }, tf('syncSpecModalConfirm', { rev: confirmPublishSpec.rev }))),
          }, renderNativeDiff(confirmPublishSpec.diffs, 20)) : null,
          asBuiltPreview ? h(Modal, {
            open: true,
            title: t('asBuiltModalTitle'),
            description: t('asBuiltModalDesc'),
            closeLabel: t('cancel'),
            className: 'tbp-modal tbp-modal-lg',
            contentClassName: 'tbp-modal-content',
            onClose: () => { if (!asBuiltBusy) setAsBuiltPreview(null) },
            footer: h(React.Fragment, null,
              h(Tag, { tone: 'outline', style: { marginRight: 'auto' } }, t(asBuiltPreview.source === 'llm' ? 'asBuiltSourceLlm' : 'asBuiltSourceFallback')),
              h(Button, { variant: 'outline', disabled: asBuiltBusy, onClick: () => setAsBuiltPreview(null) }, t('cancel')),
              h(Button, {
                variant: 'primary',
                disabled: asBuiltBusy,
                onClick: async () => {
                  const preview = asBuiltPreview
                  setAsBuiltPreview(null)
                  await applyAsBuiltPreview(preview)
                },
              }, t('asBuiltApplyBtn'))),
          }, renderNativeDiff([{
            path: `${identifier} · Spec`,
            oldText: asBuiltPreview.previousDescription,
            newText: asBuiltPreview.proposedDescription,
          }], 20)) : null,
          confirmUnlinkTarget ? h(Modal, {
            open: true,
            tone: 'warning',
            title: t(confirmUnlinkTarget.kind === 'session' ? 'unlinkSessionTitle' : 'unlinkResourceTitle'),
            description: confirmUnlinkTarget.kind === 'session'
              ? tf('unlinkSessionDesc', { name: confirmUnlinkTarget.label })
              : tf('unlinkResourceDesc', { name: confirmUnlinkTarget.link.title || confirmUnlinkTarget.link.ref }),
            closeLabel: t('cancel'),
            className: 'tbp-modal tbp-modal-md',
            contentClassName: 'tbp-modal-content',
            onClose: () => { if (!busy) setConfirmUnlinkTarget(null) },
            footer: h(React.Fragment, null,
              h(Button, { variant: 'outline', disabled: busy, 'data-modal-autofocus': true, onClick: () => setConfirmUnlinkTarget(null) }, t('cancel')),
              h(Button, {
                variant: 'primary',
                className: 'tbp-danger-fill',
                disabled: busy,
                onClick: async () => {
                  const target = confirmUnlinkTarget
                  setConfirmUnlinkTarget(null)
                  if (target.kind === 'session') {
                    await mutate({ action: 'unlink_session', taskId: task.id, sessionId: target.sid }, t('sessionUnlinked'))
                  } else {
                    await handleUnlinkResource(target.link)
                  }
                },
              }, t('unlink'))),
          }) : null,
          h(ForceCompleteModal, {
            pending: pendingForceComplete,
            busy,
            onCancel: () => setPendingForceComplete(null),
            onConfirm: async () => {
              const target = pendingForceComplete
              if (!target || busy) return
              setPendingForceComplete(null)
              await mutate({ ...target.op, forceComplete: true }, target.toastMsg)
            },
          }))

        if (isSpecLayout) {
          return h('div', { className: `tbp-spec-body${railOpen ? '' : ' is-rail-closed'}` },
            h('div', { className: 'tbp-spec-main' },
              h('article', { className: 'tbp-spec-paper' },
                bannersNode,
                titleNode,
                wsNavNode,
                specNode,
                subtasksNode,
                h('div', { ref: acceptanceSecRef, className: 'tbp-ws-acceptance' },
                  evidencesNode,
                  linksNode),
                notesNode)),
            railOpen ? h('aside', { className: 'tbp-spec-rail' },
              railInspectorNode,
              chatsNode,
              taskVisualsRailNode) : null,
            modalsNode)
        }

        return h('div', { className },
          bannersNode,
          titleNode,
          drawerPropStripNode,
          specNode,
          subtasksNode,
          chatsNode,
          evidencesNode,
          linksNode,
          notesNode,
          modalsNode)
      }

      function TaskDetailDrawer({
        task,
        state,
        runtime,
        tasksById,
        capabilities,
        drawerMode,
        onChangeDrawerMode,
        activeSessionId,
        onSelectSessionId,
        canEmbedChat,
        SessionProvider,
        renderSlot,
        onClose,
        onSelectTask,
        onOpenSpecView,
        onPreviewImage,
        onOpenStartChat,
        onLinkSession,
        onOpenParentPalette,
        onOpenSession,
        backSessionId = '',
        backSessionTip = '',
        onTaskContextMenu,
        onDeleteTask,
        onSaveAsRoutine,
        showToast,
      }) {
        const project = state.projects.find(p => p.id === task.projectId) ?? state.projects[0]
        const identifier = `${project?.key ?? 'TASK'}-${task.number}`
        const parentTask = task.parentTaskId ? tasksById.get(task.parentTaskId) ?? null : null
        const isWide = useMediaQuery('(min-width: 1240px)', false)

        const effectiveMode = !canEmbedChat
          ? 'details'
          : (drawerMode === 'split' && !isWide ? (task.sessionIds.length > 0 ? 'chat' : 'details') : drawerMode)

        const taskRt = getTaskRuntime(task, runtime)
        const chatTabLabel = task.sessionIds.length > 0
          ? h('span', { className: 'tbp-tab-lbl' },
            taskRt.state !== 'idle' ? h(StateDot, { state: dotStateOf(taskRt), size: taskRt.state === 'running' ? undefined : 7 }) : null,
            t('tabChat'),
            h('span', { className: 'tbp-tab-cnt' }, task.sessionIds.length))
          : t('tabChat')

        const copyIdentifier = async () => {
          if (await copyToClipboard(identifier)) showToast(tf('copiedId', { id: identifier }))
          else showToast(t('opFailed'), 'error')
        }

        const copySpecMd = async () => {
          if (!task.description) return
          if (await copyToClipboard(task.description)) showToast(t('specCopiedMd'))
          else showToast(t('opFailed'), 'error')
        }

        const copyBrief = async () => {
          const brief = buildDefaultBrief(state, task)
          if (await copyToClipboard(brief)) showToast(t('specCopiedBrief'))
          else showToast(t('opFailed'), 'error')
        }

        const focusSessionInDrawer = sid => {
          onSelectSessionId?.(sid)
          if (effectiveMode !== 'split') onChangeDrawerMode?.('chat')
        }

        const overflowItems = [
          {
            key: 'start-chat',
            label: task.sessionIds.length > 0 ? t('newLinkedChat') : t('startChat'),
            icon: h(IconPlayOutlineRegular, { size: 13 }),
            onSelect: () => onOpenStartChat(task),
          },
          {
            key: 'copy-id',
            label: t('copyId'),
            icon: h(IconCopyOutlineRegular, { size: 13 }),
            onSelect: () => void copyIdentifier(),
          },
          {
            key: 'copy-md',
            label: t('specCopyMdFull'),
            icon: h(IconCopyOutlineRegular, { size: 13 }),
            disabled: !task.description,
            onSelect: () => void copySpecMd(),
          },
          {
            key: 'copy-brief',
            label: t('specCopyBrief'),
            icon: h(IconListPenOutlineRegular, { size: 13 }),
            onSelect: () => void copyBrief(),
          },
          onSaveAsRoutine ? {
            key: 'save-routine',
            label: t('saveAsRoutine'),
            icon: h(IconAlarmClockOutlineRegular, { size: 13 }),
            onSelect: () => onSaveAsRoutine(task),
          } : null,
          '-',
          {
            key: 'delete',
            label: t('deleteTask'),
            icon: h(IconTrashOutlineRegular, { size: 13 }),
            danger: true,
            onSelect: () => onDeleteTask?.(task),
          },
        ]

        const drawerCls = `tbp-drawer${effectiveMode === 'split' ? ' is-split' : effectiveMode === 'chat' ? ' is-chat' : ''}`

        return h('aside', { className: drawerCls, 'aria-label': identifier },
          h('div', { className: 'tbp-drawer-head' },
            backSessionId ? wrapTip(backSessionTip || t('backToChat'), h('button', {
              type: 'button',
              className: 'tbp-btn tbp-back-chat-btn tbp-drawer-back-chat',
              'data-ghost': 'true',
              'aria-label': backSessionTip || t('backToChat'),
              onClick: () => onOpenSession?.(backSessionId),
            }, h(IconChevronLeftOutlineRegular, { size: 13 }), h('span', null, t('backToChat')))) : null,
            h('div', { className: 'tbp-crumb' },
              project ? h('span', { className: 'tbp-crumb-project' },
                h('span', { className: 'tbp-dot', style: { background: project.color } }),
                h('span', null, displayProjectName(project.name))) : null,
              project ? h('span', { className: 'tbp-crumb-project-sep', 'aria-hidden': true }, '›') : null,
              parentTask ? h(React.Fragment, null,
                h('button', {
                  type: 'button',
                  className: 'tbp-crumb-btn',
                  onClick: () => onSelectTask(parentTask.id),
                }, parentTask.title),
                h('span', { 'aria-hidden': true }, '›')) : null,
              wrapTip(t('copyId'), h('button', {
                type: 'button',
                className: 'tbp-id-pill',
                'aria-label': `${t('copyId')}: ${identifier}`,
                onClick: () => void copyIdentifier(),
              }, identifier))),
            h('div', { className: 'tbp-drawer-head-end' },
              canEmbedChat && SegmentedTabs ? h(SegmentedTabs, {
                size: 'sm',
                label: t('drawerViewLabel'),
                value: effectiveMode === 'split' ? 'chat' : effectiveMode,
                items: [
                  { id: 'tbp-dw-details', panelId: 'tbp-drawer-panel', value: 'details', label: t('tabDetails') },
                  { id: 'tbp-dw-chat', panelId: 'tbp-drawer-panel', value: 'chat', label: chatTabLabel },
                ],
                onChange: next => onChangeDrawerMode?.(next),
              }) : null,
              canEmbedChat && isWide ? wrapTip(t(effectiveMode === 'split' ? 'exitSplit' : 'splitView'), h('button', {
                type: 'button',
                className: 'tbp-btn',
                'data-ghost': 'true',
                'aria-label': t(effectiveMode === 'split' ? 'exitSplit' : 'splitView'),
                'aria-pressed': effectiveMode === 'split',
                onClick: () => onChangeDrawerMode?.(effectiveMode === 'split' ? 'chat' : 'split'),
              }, h(IconSplit, { size: 14 }))) : null,
              wrapTip(t('specFullscreenShortcut'), h('button', {
                type: 'button', className: 'tbp-btn tbp-drawer-full-btn', 'data-ghost': 'true', 'aria-label': t('specExpand'),
                onClick: () => onOpenSpecView?.({ edit: false }),
              }, h(IconExpand, { size: 13 }), h('span', { className: 'tbp-drawer-full-lbl' }, t('drawerFullViewBtn')))),
              h(PortalMenu, {
                align: 'end',
                items: overflowItems,
                trigger: ({ toggle }) => wrapTip(t('specMoreActions'), h('button', {
                  type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('specMoreActions'),
                  onClick: toggle,
                }, h(IconEllipsisOutlineRegular, { size: 14 }))),
              }),
              wrapTip(t('close'), h('button', {
                type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('close'),
                onClick: onClose,
              }, h(IconCloseOutlineRegular, { size: 14 }))))),
          effectiveMode === 'split'
            ? (() => {
              const renderDetails = cls => h(TaskDetailsBody, {
                task,
                state,
                runtime,
                tasksById,
                capabilities,
                onOpenSpecView,
                onPreviewImage,
                canEmbedChat,
                activeSessionId,
                onSelectSessionId,
                onFocusEmbeddedSession: focusSessionInDrawer,
                onSelectTask,
                onOpenStartChat,
                onOpenParentPalette,
                onOpenSession,
                onTaskContextMenu,
                onDeleteTask,
                showToast,
                className: cls,
              })
              const chatPane = h(EmbeddedSessionPane, {
                task,
                sessionId: activeSessionId,
                onSelectSessionId,
                runtime,
                SessionProvider,
                renderSlot,
                onOpenSession,
                onOpenStartChat,
                onLinkSession,
              })
              return h(TaskDockSplit, {
                id: 'tbp-drawer-panel',
                leftKind: 'details',
                leftTitle: t('dockTabDetails'),
                leftIcon: h(IconSlidersTwoOutlineRegular, { size: 12 }),
                rightKind: 'chat',
                rightTitle: t('dockTabChat'),
                rightIcon: h(IconNewChatOutlineRegular, { size: 12 }),
                renderLeft: () => h('div', { className: 'tbp-dock-pane' }, renderDetails('tbp-drawer-body')),
                renderRight: () => h('div', { className: 'tbp-dock-pane' }, chatPane),
                fallback: h('div', { id: 'tbp-drawer-panel', className: 'tbp-drawer-split' },
                  renderDetails('tbp-drawer-split-details'),
                  h('div', { className: 'tbp-drawer-split-chat' }, chatPane)),
              })
            })()
            : effectiveMode === 'chat'
              ? h('div', { id: 'tbp-drawer-panel', className: 'tbp-drawer-split-chat' },
                h(EmbeddedSessionPane, {
                  task,
                  sessionId: activeSessionId,
                  onSelectSessionId,
                  runtime,
                  SessionProvider,
                  renderSlot,
                  onOpenSession,
                  onOpenStartChat,
                  onLinkSession,
                }))
              : h(TaskDetailsBody, {
                task,
                state,
                runtime,
                tasksById,
                capabilities,
                onOpenSpecView,
                onPreviewImage,
                canEmbedChat,
                activeSessionId,
                onSelectSessionId,
                onFocusEmbeddedSession: null,
                onSelectTask,
                onOpenStartChat,
                onOpenParentPalette,
                onOpenSession,
                onTaskContextMenu,
                onDeleteTask,
                showToast,
                className: 'tbp-drawer-body',
              }))
      }

      function TaskSpecView({
        task,
        state,
        runtime,
        tasksById,
        capabilities,
        initialEdit = false,
        editNonce = 0,
        chatTriggerNonce = 0,
        activeSessionId,
        onSelectSessionId,
        canEmbedChat,
        SessionProvider,
        renderSlot,
        onCollapseToDrawer,
        onCloseTask,
        onSelectTask,
        onPreviewImage,
        onOpenStartChat,
        onLinkSession,
        onOpenParentPalette,
        onOpenSession,
        backSessionId = '',
        backSessionTip = '',
        onTaskContextMenu,
        onDeleteTask,
        onSaveAsRoutine,
        onDirtyChange,
        leaveRef,
        showToast,
      }) {
        const project = state.projects.find(p => p.id === task.projectId) ?? state.projects[0]
        const identifier = `${project?.key ?? 'TASK'}-${task.number}`
        const parentTask = task.parentTaskId ? tasksById.get(task.parentTaskId) ?? null : null
        const projectStages = React.useMemo(() => stagesForProject(state, task.projectId), [state, task.projectId])
        const currentStage = React.useMemo(
          () => state.stages.find(s => s.id === task.statusId) ?? null,
          [state.stages, task.statusId],
        )
        const nextStage = React.useMemo(
          () => getNextLogicalStage(projectStages, currentStage),
          [projectStages, currentStage],
        )

        const isWideRail = useMediaQuery('(min-width: 960px)', true)
        const isSplitWide = useMediaQuery('(min-width: 1120px)', false)
        const [specRailOpen, setSpecRailOpen] = React.useState(isWideRail)
        const [splitRailOpen, setSplitRailOpen] = React.useState(false)
        React.useEffect(() => {
          if (!isWideRail) setSpecRailOpen(false)
        }, [isWideRail])
        const [viewMode, setViewMode] = React.useState(() => (
          chatTriggerNonce > 0 && canEmbedChat ? (isSplitWide ? 'split' : 'chat') : 'spec'
        ))
        const [pendingLeave, setPendingLeave] = React.useState(null)
        const [activeSpecMd, setActiveSpecMd] = React.useState(task.description)
        const [syncSpecBusy, setSyncSpecBusy] = React.useState(false)
        const [asBuiltBusy, setAsBuiltBusy] = React.useState(false)
        const [topbarPublishSpec, setTopbarPublishSpec] = React.useState(null)
        const [topbarAsBuiltPreview, setTopbarAsBuiltPreview] = React.useState(null)
        const [pendingForceComplete, setPendingForceComplete] = React.useState(null)
        const saveStateRef = React.useRef('idle')
        const workspaceApiRef = React.useRef(null)
        const prevTaskIdRef = React.useRef(task.id)
        const lastChatTriggerRef = React.useRef(chatTriggerNonce)

        React.useEffect(() => {
          if (prevTaskIdRef.current !== task.id) {
            prevTaskIdRef.current = task.id
            if (chatTriggerNonce === lastChatTriggerRef.current) setViewMode('spec')
          }
          setActiveSpecMd(task.description)
        }, [task.id])

        React.useEffect(() => {
          if (initialEdit) {
            setViewMode(prev => (prev === 'chat' ? 'spec' : prev))
          }
        }, [initialEdit, editNonce])

        const handleDirty = React.useCallback(next => {
          onDirtyChange?.(Boolean(next))
        }, [onDirtyChange])

        const handleSaveState = React.useCallback(next => {
          saveStateRef.current = next
        }, [])

        React.useEffect(() => () => { onDirtyChange?.(false) }, [onDirtyChange])

        const guardAction = React.useCallback(fn => {
          const curState = workspaceApiRef.current?.getSaveState?.() ?? saveStateRef.current
          if (curState === 'conflict' || curState === 'error') {
            setPendingLeave(() => fn)
            return
          }
          const flush = workspaceApiRef.current?.flushBeforeLeave
          if (typeof flush === 'function') {
            void flush().then(ok => {
              if (ok) fn()
              else setPendingLeave(() => fn)
            })
            return
          }
          fn()
        }, [])

        React.useEffect(() => {
          if (!leaveRef) return undefined
          leaveRef.current = () => guardAction(() => onCloseTask?.())
          return () => { leaveRef.current = null }
        }, [leaveRef, guardAction, onCloseTask])

        React.useEffect(() => {
          if (chatTriggerNonce === lastChatTriggerRef.current) return
          lastChatTriggerRef.current = chatTriggerNonce
          if (!canEmbedChat) return
          if (isSplitWide) setViewMode('split')
          else guardAction(() => setViewMode('chat'))
        }, [chatTriggerNonce, canEmbedChat, isSplitWide, guardAction])

        const effectiveMode = !canEmbedChat
          ? 'spec'
          : (viewMode === 'split' && !isSplitWide ? (task.sessionIds.length > 0 ? 'chat' : 'spec') : viewMode)
        const activeRailOpen = effectiveMode === 'split' ? splitRailOpen : specRailOpen
        const toggleActiveRail = () => {
          if (effectiveMode === 'split') setSplitRailOpen(v => !v)
          else setSpecRailOpen(v => !v)
        }

        const taskRt = getTaskRuntime(task, runtime)
        const chatTabLabel = task.sessionIds.length > 0
          ? h('span', { className: 'tbp-tab-lbl' },
            taskRt.state !== 'idle' ? h(StateDot, { state: dotStateOf(taskRt), size: taskRt.state === 'running' ? undefined : 7 }) : null,
            t('tabChat'),
            h('span', { className: 'tbp-tab-cnt' }, task.sessionIds.length))
          : t('tabChat')

        const copyIdentifier = async () => {
          if (await copyToClipboard(identifier)) showToast(tf('copiedId', { id: identifier }))
          else showToast(t('opFailed'), 'error')
        }

        const copySpecMd = async () => {
          const md = workspaceApiRef.current?.getActiveMarkdown?.() ?? activeSpecMd
          if (!md) return
          if (await copyToClipboard(md)) showToast(t('specCopiedMd'))
          else showToast(t('opFailed'), 'error')
        }

        const copyBrief = async () => {
          const md = workspaceApiRef.current?.getActiveMarkdown?.() ?? activeSpecMd
          const brief = buildDefaultBrief(state, { ...task, description: md })
          if (await copyToClipboard(brief)) showToast(t('specCopiedBrief'))
          else showToast(t('opFailed'), 'error')
        }

        const focusSessionInSpec = sid => {
          if (sid) onSelectSessionId?.(sid)
          if (!canEmbedChat) {
            if (sid) onOpenSession?.(sid)
            return
          }
          if (isSplitWide) setViewMode('split')
          else guardAction(() => setViewMode('chat'))
        }

        const handleAdvanceStageFromTopbar = async () => {
          if (!nextStage) return
          if (workspaceApiRef.current?.advanceToStage) {
            await workspaceApiRef.current.advanceToStage(nextStage)
            return
          }
          if (nextStage.category === 'completed' && currentStage?.category !== 'completed') {
            const missing = getMissingRequiredEvidences(state, task)
            if (missing.length > 0) {
              setPendingForceComplete({
                op: { action: 'update_task', taskId: task.id, expectedVersion: task.version, statusId: nextStage.id },
                identifier,
                stageName: displayStageName(nextStage.name),
                missing,
                toastMsg: tf('specMovedStage', { stage: displayStageName(nextStage.name) }),
              })
              return
            }
          }
          const res = await execOp({
            action: 'update_task',
            taskId: task.id,
            expectedVersion: task.version,
            statusId: nextStage.id,
          })
          if (res.ok) showToast(tf('specMovedStage', { stage: displayStageName(nextStage.name) }))
          else if (res.code === 'missing_evidences') {
            const missing = getMissingRequiredEvidences(state, task)
            setPendingForceComplete({
              op: { action: 'update_task', taskId: task.id, expectedVersion: task.version, statusId: nextStage.id },
              identifier,
              stageName: displayStageName(nextStage.name),
              missing: missing.length > 0 ? missing : [res.message],
              toastMsg: tf('specMovedStage', { stage: displayStageName(nextStage.name) }),
            })
          } else showToast(`${t('opFailed')}: ${res.message}`, 'error')
        }

        const executeTopbarPublishSpec = async () => {
          setSyncSpecBusy(true)
          try {
            const res = await execOp({ action: 'publish_spec', taskId: task.id })
            if (res.ok) {
              const pubRev = res.data?.result?.publishedSpecRev ?? task.specRev ?? 1
              showToast(tf('syncSpecDone', { rev: pubRev }))
            } else {
              showToast(`${t('opFailed')}: ${res.message}`, 'error')
            }
          } finally {
            setSyncSpecBusy(false)
          }
        }

        const handleSyncSpecFromTopbar = async () => {
          if (syncSpecBusy) return
          if (workspaceApiRef.current?.publishSpec) {
            setSyncSpecBusy(true)
            try { await workspaceApiRef.current.publishSpec() } finally { setSyncSpecBusy(false) }
            return
          }
          const diffs = []
          if (typeof task.publishedTitle === 'string' && task.publishedTitle !== task.title) {
            diffs.push({ path: `${identifier} · ${t('fTitle')}`, oldText: task.publishedTitle, newText: task.title })
          }
          if (typeof task.publishedDescription === 'string' && task.publishedDescription !== (task.description ?? '')) {
            diffs.push({ path: `${identifier} · Spec`, oldText: task.publishedDescription, newText: task.description ?? '' })
          }
          if (diffs.length > 0 && DiffBlock) {
            const nextRev = Number.isInteger(task.specRev) && task.specRev >= 1 ? task.specRev : 1
            setTopbarPublishSpec({ rev: nextRev, diffs })
            return
          }
          await executeTopbarPublishSpec()
        }

        const applyTopbarAsBuilt = async preview => {
          if (!preview || asBuiltBusy) return
          setAsBuiltBusy(true)
          try {
            const json = await requestAsBuilt(task.id, { applySection: true, section: preview.section, source: preview.source })
            await store.refresh?.({ force: true })
            if (json?.task?.description !== undefined) setActiveSpecMd(json.task.description)
            showToast(t(json?.source === 'llm' ? 'asBuiltSavedLlm' : 'asBuiltSavedFallback'))
          } catch (error) {
            showToast(`${t('asBuiltFailed')}: ${error?.message || String(error)}`, 'error')
          } finally {
            setAsBuiltBusy(false)
          }
        }

        const handleAsBuiltFromTopbar = async () => {
          if (asBuiltBusy) return
          if (workspaceApiRef.current?.generateAsBuilt) {
            setAsBuiltBusy(true)
            try { await workspaceApiRef.current.generateAsBuilt() } finally { setAsBuiltBusy(false) }
            return
          }
          setAsBuiltBusy(true)
          try {
            const json = await requestAsBuilt(task.id, { dryRun: true })
            setTopbarAsBuiltPreview({
              section: json.section,
              source: json.source || 'fallback',
              previousDescription: json.previousDescription ?? '',
              proposedDescription: json.proposedDescription ?? '',
            })
          } catch (error) {
            showToast(`${t('asBuiltFailed')}: ${error?.message || String(error)}`, 'error')
          } finally {
            setAsBuiltBusy(false)
          }
        }

        const taskHasUnpublishedSpec = hasUnpublishedSpec(state, task)
        const taskHasAsBuilt = hasAsBuiltSection(activeSpecMd || task.description)
        const canShowAsBuilt = isReviewOrDoneStage(currentStage) || task.sessionIds.length > 0 || Boolean(project?.cwd)

        const modeTabs = React.useMemo(() => {
          const items = [{ id: 'tbp-sv-spec', panelId: 'tbp-spec-panel', value: 'spec', label: t('specTabDoc') }]
          if (isSplitWide) {
            items.push({ id: 'tbp-sv-split', panelId: 'tbp-spec-panel', value: 'split', label: t('specTabSplit') })
          }
          items.push({ id: 'tbp-sv-chat', panelId: 'tbp-spec-panel', value: 'chat', label: chatTabLabel })
          return items
        }, [isSplitWide, chatTabLabel])

        const liveActionLabel = taskRt.state === 'needs_attention' && taskRt.reason
          ? t(`reason_${taskRt.reason}`)
          : t(`rt_${taskRt.state}`)

        const contextualActionNode = task.sessionIds.length === 0
          ? h(Button, {
            size: 'sm',
            variant: 'primary',
            icon: h(IconPlayOutlineRegular, { size: 12 }),
            onClick: () => onOpenStartChat(task),
          }, t('startChat'))
          : (taskRt.state === 'needs_attention' || taskRt.state === 'running')
            ? h('button', {
              type: 'button',
              className: 'tbp-spec-live-btn',
              'data-rt': isErrorRuntime(taskRt) ? 'error' : taskRt.state,
              onClick: () => {
                const sid = resolveTaskSessionId(task, runtime, activeSessionId)
                if (!sid) return
                if (effectiveMode === 'split') focusSessionInSpec(sid)
                else onOpenSession?.(sid)
              },
            },
            h(StateDot, { state: dotStateOf(taskRt), size: taskRt.state === 'running' ? undefined : 7 }),
            h('span', null, liveActionLabel))
            : nextStage
              ? h(Button, {
                size: 'sm',
                variant: 'outline',
                icon: h(StageIcon, { category: nextStage.category, color: nextStage.color, size: 12 }),
                onClick: () => void handleAdvanceStageFromTopbar(),
              }, tf('specQuickAdvance', { stage: displayStageName(nextStage.name) }))
              : h(Button, {
                size: 'sm',
                variant: 'outline',
                icon: h(IconPlayOutlineRegular, { size: 12 }),
                onClick: () => onOpenStartChat(task),
              }, t('startChat'))

        const overflowItems = [
          {
            key: 'new-chat',
            label: t('newLinkedChat'),
            icon: h(IconPlayOutlineRegular, { size: 13 }),
            onSelect: () => onOpenStartChat(task),
          },
          {
            key: 'copy-id',
            label: t('copyId'),
            icon: h(IconCopyOutlineRegular, { size: 13 }),
            onSelect: () => void copyIdentifier(),
          },
          {
            key: 'copy-md',
            label: t('specCopyMdFull'),
            icon: h(IconCopyOutlineRegular, { size: 13 }),
            disabled: !(workspaceApiRef.current?.getActiveMarkdown?.() ?? activeSpecMd),
            onSelect: () => void copySpecMd(),
          },
          {
            key: 'copy-brief',
            label: t('specCopyBrief'),
            icon: h(IconListPenOutlineRegular, { size: 13 }),
            onSelect: () => void copyBrief(),
          },
          ...(canShowAsBuilt
            ? [{
                key: 'as-built',
                label: asBuiltBusy ? t('asBuiltRunning') : t(taskHasAsBuilt ? 'asBuiltRefreshBtn' : 'asBuiltWriteBtn'),
                icon: h(taskHasAsBuilt ? IconRefreshOutlineRegular : IconListPenOutlineRegular, { size: 13 }),
                disabled: asBuiltBusy,
                onSelect: () => void handleAsBuiltFromTopbar(),
              }]
            : []),
          onSaveAsRoutine ? {
            key: 'save-routine',
            label: t('saveAsRoutine'),
            icon: h(IconAlarmClockOutlineRegular, { size: 13 }),
            onSelect: () => onSaveAsRoutine({
              ...task,
              description: workspaceApiRef.current?.getActiveMarkdown?.() ?? activeSpecMd ?? task.description,
            }),
          } : null,
          onCollapseToDrawer ? {
            key: 'collapse-drawer',
            label: t('specCollapse'),
            icon: h(IconCollapse, { size: 13 }),
            onSelect: () => guardAction(() => onCollapseToDrawer?.()),
          } : null,
          '-',
          {
            key: 'delete',
            label: t('deleteTask'),
            icon: h(IconTrashOutlineRegular, { size: 13 }),
            danger: true,
            onSelect: () => onDeleteTask?.(task),
          },
        ]

        return h('section', { className: 'tbp-spec-view', 'aria-label': identifier },
          h('div', { className: 'tbp-spec-top', 'data-window-drag': '' },
            h('div', { className: 'tbp-spec-top-left' },
              backSessionId ? wrapTip(backSessionTip || t('backToChat'), h('button', {
                type: 'button',
                className: 'tbp-btn tbp-spec-back-btn tbp-back-chat-btn',
                'data-ghost': 'true',
                'aria-label': backSessionTip || t('backToChat'),
                onClick: () => guardAction(() => onOpenSession?.(backSessionId)),
              }, h(IconChevronLeftOutlineRegular, { size: 13 }), h('span', null, t('backToChat')))) : null,
              h('button', {
                type: 'button',
                className: 'tbp-btn tbp-spec-back-btn',
                'data-ghost': 'true',
                'aria-label': t('specBackToBoard'),
                onClick: () => guardAction(() => onCloseTask?.()),
              }, h(IconChevronLeftOutlineRegular, { size: 13 }), h('span', null, t('specBoardShort'))),
              h('span', { className: 'tbp-vsep', 'aria-hidden': true }),
              h('div', { className: 'tbp-crumb' },
                project ? h('span', { className: 'tbp-crumb-project' },
                  h('span', { className: 'tbp-dot', style: { background: project.color } }),
                  h('span', null, displayProjectName(project.name))) : null,
                project ? h('span', { className: 'tbp-crumb-project-sep', 'aria-hidden': true }, '›') : null,
                parentTask ? h(React.Fragment, null,
                  h('button', {
                    type: 'button',
                    className: 'tbp-crumb-btn',
                    onClick: () => guardAction(() => onSelectTask(parentTask.id)),
                  }, parentTask.title),
                  h('span', { 'aria-hidden': true }, '›')) : null,
                wrapTip(t('copyId'), h('button', {
                  type: 'button',
                  className: 'tbp-id-pill',
                  'aria-label': `${t('copyId')}: ${identifier}`,
                  onClick: () => void copyIdentifier(),
                }, identifier)))),
            canEmbedChat && SegmentedTabs ? h('div', { className: 'tbp-spec-top-center' },
              h(SegmentedTabs, {
                size: 'sm',
                label: t('drawerViewLabel'),
                value: effectiveMode,
                items: modeTabs,
                onChange: next => {
                  if (next === effectiveMode) return
                  if (next === 'chat' && effectiveMode !== 'chat') {
                    guardAction(() => setViewMode('chat'))
                  } else {
                    setViewMode(next)
                  }
                },
              })) : null,
            h('div', { className: 'tbp-spec-top-right' },
              taskHasUnpublishedSpec ? wrapTip(t('syncSpecTip'), h(Button, {
                size: 'sm',
                variant: 'outline',
                className: 'tbp-sync-spec-btn',
                disabled: syncSpecBusy,
                icon: h(IconRefreshOutlineRegular, { size: 12 }),
                onClick: () => void handleSyncSpecFromTopbar(),
              }, t('syncSpecBtn'))) : null,
              contextualActionNode,
              effectiveMode !== 'chat' ? wrapTip(t('specToggleRail'), h('button', {
                type: 'button',
                className: 'tbp-btn',
                'data-ghost': 'true',
                'aria-label': t('specToggleRail'),
                'aria-pressed': activeRailOpen,
                onClick: toggleActiveRail,
              }, h(IconPanelRight, { size: 14 }))) : null,
              wrapTip(t('specCollapse'), h('button', {
                type: 'button', className: 'tbp-btn tbp-spec-collapse-btn', 'data-ghost': 'true', 'aria-label': t('specCollapse'),
                onClick: () => guardAction(() => onCollapseToDrawer?.()),
              }, h(IconCollapse, { size: 14 }))),
              h(PortalMenu, {
                align: 'end',
                items: overflowItems,
                trigger: ({ toggle }) => wrapTip(t('specMoreActions'), h('button', {
                  type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('specMoreActions'),
                  onClick: toggle,
                }, h(IconEllipsisOutlineRegular, { size: 14 }))),
              }),
              wrapTip(t('close'), h('button', {
                type: 'button', className: 'tbp-btn tbp-spec-close-btn', 'data-ghost': 'true', 'aria-label': t('close'),
                onClick: () => guardAction(() => onCloseTask?.()),
              }, h(IconCloseOutlineRegular, { size: 14 }))))),
          effectiveMode === 'chat' && canEmbedChat
            ? h('div', { id: 'tbp-spec-panel', className: 'tbp-spec-chat-wrap' },
              h(EmbeddedSessionPane, {
                task,
                sessionId: activeSessionId,
                onSelectSessionId,
                runtime,
                SessionProvider,
                renderSlot,
                onOpenSession,
                onOpenStartChat,
                onLinkSession,
              }))
            : effectiveMode === 'split' && canEmbedChat
              ? (() => {
                const specDetails = h(TaskDetailsBody, {
                  task,
                  state,
                  runtime,
                  tasksById,
                  capabilities,
                  variant: 'spec',
                  railOpen: activeRailOpen,
                  initialEditSpec: initialEdit,
                  editSpecNonce: editNonce,
                  onSpecDirtyChange: handleDirty,
                  onSpecSaveStateChange: handleSaveState,
                  onActiveSpecChange: setActiveSpecMd,
                  workspaceApiRef,
                  onPreviewImage,
                  canEmbedChat,
                  activeSessionId,
                  onSelectSessionId,
                  onFocusEmbeddedSession: focusSessionInSpec,
                  onSelectTask: id => guardAction(() => onSelectTask(id)),
                  onOpenStartChat,
                  onOpenParentPalette,
                  onOpenSession,
                  onTaskContextMenu,
                  onDeleteTask,
                  showToast,
                })
                const chatPane = h(EmbeddedSessionPane, {
                  task,
                  sessionId: activeSessionId,
                  onSelectSessionId,
                  runtime,
                  SessionProvider,
                  renderSlot,
                  onOpenSession,
                  onOpenStartChat,
                  onLinkSession,
                })
                return h(TaskDockSplit, {
                  id: 'tbp-spec-panel',
                  className: 'tbp-spec-dock',
                  leftKind: 'spec',
                  leftTitle: t('dockTabSpec'),
                  leftIcon: h(IconListPenOutlineRegular, { size: 12 }),
                  rightKind: 'chat',
                  rightTitle: t('dockTabChat'),
                  rightIcon: h(IconNewChatOutlineRegular, { size: 12 }),
                  renderLeft: () => h('div', { className: 'tbp-dock-pane' }, specDetails),
                  renderRight: () => h('div', { className: 'tbp-dock-pane' }, chatPane),
                  fallback: h('div', { id: 'tbp-spec-panel', className: 'tbp-spec-panel is-split' },
                    h('div', { className: 'tbp-spec-work-pane' }, specDetails),
                    h('div', { className: 'tbp-spec-split-chat' }, chatPane)),
                })
              })()
              : h('div', { id: 'tbp-spec-panel', className: 'tbp-spec-panel' },
                h('div', { className: 'tbp-spec-work-pane' },
                  h(TaskDetailsBody, {
                    task,
                    state,
                    runtime,
                    tasksById,
                    capabilities,
                    variant: 'spec',
                    railOpen: activeRailOpen,
                    initialEditSpec: initialEdit,
                    editSpecNonce: editNonce,
                    onSpecDirtyChange: handleDirty,
                    onSpecSaveStateChange: handleSaveState,
                    onActiveSpecChange: setActiveSpecMd,
                    workspaceApiRef,
                    onPreviewImage,
                    canEmbedChat,
                    activeSessionId,
                    onSelectSessionId,
                    onFocusEmbeddedSession: null,
                    onSelectTask: id => guardAction(() => onSelectTask(id)),
                    onOpenStartChat,
                    onOpenParentPalette,
                    onOpenSession,
                    onTaskContextMenu,
                    onDeleteTask,
                    showToast,
                  }))),
          pendingLeave ? h(Modal, {
            open: true,
            tone: 'warning',
            title: t('specDiscardTitle'),
            description: t(saveStateRef.current === 'conflict' ? 'specSaveConflict' : 'specSaveError'),
            closeLabel: t('specKeepEditing'),
            className: 'tbp-modal tbp-modal-md',
            contentClassName: 'tbp-modal-content',
            onClose: () => setPendingLeave(null),
            footer: h(React.Fragment, null,
              h(Button, { size: 'sm', variant: 'ghost', onClick: () => void workspaceApiRef.current?.copySpecDraft?.() }, t('specCopyDraft')),
              h(Button, { size: 'sm', variant: 'outline', 'data-modal-autofocus': true, onClick: () => setPendingLeave(null) }, t('specKeepEditing')),
              h(Button, {
                size: 'sm',
                variant: 'primary',
                className: 'tbp-danger-fill',
                onClick: () => {
                  const fn = pendingLeave
                  setPendingLeave(null)
                  handleDirty(false)
                  fn?.()
                },
              }, t('specDiscard'))),
          }) : null,
          topbarPublishSpec ? h(Modal, {
            open: true,
            title: tf('syncSpecModalTitle', { rev: topbarPublishSpec.rev }),
            description: t('syncSpecModalDesc'),
            closeLabel: t('cancel'),
            className: 'tbp-modal tbp-modal-lg',
            contentClassName: 'tbp-modal-content',
            onClose: () => { if (!syncSpecBusy) setTopbarPublishSpec(null) },
            footer: h(React.Fragment, null,
              h(Button, { variant: 'outline', disabled: syncSpecBusy, onClick: () => setTopbarPublishSpec(null) }, t('cancel')),
              h(Button, {
                variant: 'primary',
                disabled: syncSpecBusy,
                onClick: async () => {
                  setTopbarPublishSpec(null)
                  await executeTopbarPublishSpec()
                },
              }, tf('syncSpecModalConfirm', { rev: topbarPublishSpec.rev }))),
          }, renderNativeDiff(topbarPublishSpec.diffs, 20)) : null,
          topbarAsBuiltPreview ? h(Modal, {
            open: true,
            title: t('asBuiltModalTitle'),
            description: t('asBuiltModalDesc'),
            closeLabel: t('cancel'),
            className: 'tbp-modal tbp-modal-lg',
            contentClassName: 'tbp-modal-content',
            onClose: () => { if (!asBuiltBusy) setTopbarAsBuiltPreview(null) },
            footer: h(React.Fragment, null,
              h(Tag, { tone: 'outline', style: { marginRight: 'auto' } }, t(topbarAsBuiltPreview.source === 'llm' ? 'asBuiltSourceLlm' : 'asBuiltSourceFallback')),
              h(Button, { variant: 'outline', disabled: asBuiltBusy, onClick: () => setTopbarAsBuiltPreview(null) }, t('cancel')),
              h(Button, {
                variant: 'primary',
                disabled: asBuiltBusy,
                onClick: async () => {
                  const preview = topbarAsBuiltPreview
                  setTopbarAsBuiltPreview(null)
                  await applyTopbarAsBuilt(preview)
                },
              }, t('asBuiltApplyBtn'))),
          }, renderNativeDiff([{
            path: `${identifier} · Spec`,
            oldText: topbarAsBuiltPreview.previousDescription,
            newText: topbarAsBuiltPreview.proposedDescription,
          }], 20)) : null,
          h(ForceCompleteModal, {
            pending: pendingForceComplete,
            busy: false,
            onCancel: () => setPendingForceComplete(null),
            onConfirm: async () => {
              const target = pendingForceComplete
              if (!target) return
              setPendingForceComplete(null)
              const res = await execOp({ ...target.op, forceComplete: true })
              if (res.ok && target.toastMsg) showToast(target.toastMsg)
              else if (!res.ok) showToast(`${t('opFailed')}: ${res.message}`, 'error')
            },
          }))
      }

      function TriageFocusView({
        tasks,
        selectedTask,
        focusedTaskId,
        state,
        runtime,
        stageById,
        projectById,
        tasksById,
        capabilities,
        subtasksCount,
        subtasksByParent,
        isParentExpanded,
        onToggleParentExpand,
        onToggleSubtask,
        onDeleteSubtask,
        projectStagesCache,
        projectFilter,
        hasActiveFacet = false,
        activeSessionId,
        onSelectSessionId,
        detailsOpen,
        onToggleDetails,
        mobileQueueMode,
        onSetMobileQueueMode,
        canEmbedChat,
        SessionProvider,
        renderSlot,
        onSelectTask,
        onChangeStage,
        onChangePriority,
        onOpenSpecView,
        onPreviewImage,
        onOpenStartChat,
        onLinkSession,
        onOpenParentPalette,
        onOpenSession,
        onTaskContextMenu,
        onDeleteTask,
        showToast,
      }) {
        const isWide = useMediaQuery('(min-width: 1240px)', false)
        const [confirmDelSubId, setConfirmDelSubId] = React.useState(null)
        const [closedOpen, setClosedOpen] = React.useState(false)
        const [closedLimit, setClosedLimit] = React.useState(VIEW_LIMITS.focus.closed)

        React.useEffect(() => {
          setClosedLimit(VIEW_LIMITS.focus.closed)
        }, [projectFilter])

        const selectedProject = selectedTask ? projectById.get(selectedTask.projectId) : null
        const selectedIdent = selectedTask ? `${selectedProject?.key ?? 'TASK'}-${selectedTask.number}` : ''
        const selectedStage = selectedTask ? stageById.get(selectedTask.statusId) : null
        const selectedStages = selectedTask ? (projectStagesCache.get(selectedTask.projectId) ?? []) : []
        const completedStage = selectedStages.find(s => s.category === 'completed') ?? null
        const canMarkDone = Boolean(selectedTask && completedStage && selectedStage?.category !== 'completed')
        const selectedSubCounts = selectedTask ? (subtasksCount.get(selectedTask.id) ?? { total: 0, done: 0 }) : { total: 0, done: 0 }

        const mobileCls = selectedTask && !mobileQueueMode ? ' is-mobile-work' : ' is-mobile-queue'

        const { openTasks, closedTasks } = React.useMemo(() => {
          const open = []
          const closed = []
          for (const tk of tasks) {
            const st = stageById.get(tk.statusId)
            if (st && isClosedCategory(st.category)) closed.push(tk)
            else open.push(tk)
          }
          return { openTasks: open, closedTasks: closed }
        }, [tasks, stageById])

        const selectedClosedIdx = React.useMemo(() => {
          if (!selectedTask || closedTasks.length === 0) return -1
          let root = selectedTask
          const seen = new Set([root.id])
          while (root.parentTaskId && tasksById.has(root.parentTaskId) && !seen.has(root.parentTaskId)) {
            seen.add(root.parentTaskId)
            root = tasksById.get(root.parentTaskId)
          }
          return closedTasks.findIndex(tk => tk.id === root.id)
        }, [selectedTask, tasksById, closedTasks])

        React.useEffect(() => {
          if (selectedClosedIdx >= 0) setClosedOpen(true)
        }, [selectedTask?.id, selectedClosedIdx])

        const showClosedList = closedOpen || hasActiveFacet
        const effClosedLimit = hasActiveFacet
          ? closedTasks.length
          : (closedLimit === Infinity ? closedTasks.length : Math.max(closedLimit, selectedClosedIdx >= 0 ? selectedClosedIdx + 1 : 0))
        const shownClosedTasks = closedTasks.length > effClosedLimit ? closedTasks.slice(0, effClosedLimit) : closedTasks
        const hiddenClosedCount = Math.max(0, closedTasks.length - shownClosedTasks.length)
        const nextClosedStep = Math.min(hiddenClosedCount, VIEW_LIMITS.focus.step)
        const closedExpanded = !hasActiveFacet && closedLimit > VIEW_LIMITS.focus.closed && closedTasks.length > VIEW_LIMITS.focus.closed

        const renderFocusItem = tk => {
          const st = stageById.get(tk.statusId)
          const proj = projectById.get(tk.projectId)
          const rt = getTaskRuntime(tk, runtime)
          const subCounts = subtasksCount.get(tk.id) ?? { total: 0, done: 0 }
          const childSubs = subtasksByParent?.get(tk.id) ?? []
          const hasSubs = childSubs.length > 0
          const subExpanded = hasSubs && Boolean(isParentExpanded?.(tk.id))
          const dTone = dueTone(tk.dueAt, st ? isClosedCategory(st.category) : false)
          const selected = selectedTask?.id === tk.id
          const focused = focusedTaskId === tk.id
          const linksCount = Array.isArray(tk.links) ? tk.links.length : 0
          const hasMeta = projectFilter === 'all' || hasSubs || tk.sessionIds.length > 0 || linksCount > 0 || Boolean(tk.dueAt)
          return h('div', { key: tk.id, className: 'tbp-focus-group' },
            h('div', {
              'data-task-id': tk.id,
              className: `tbp-focus-item${selected ? ' is-selected' : ''}${focused ? ' is-focused' : ''}`,
              'aria-current': selected ? 'true' : undefined,
              onClick: () => {
                onSelectTask(tk.id)
                onSetMobileQueueMode(false)
              },
              onContextMenu: onTaskContextMenu ? e => onTaskContextMenu(e, tk) : undefined,
            },
            h('div', { className: 'tbp-focus-item-top' },
              h(StageIcon, { category: st?.category ?? 'unstarted', color: st?.color, size: 13 }),
              h('span', { className: 'tbp-card-id' }, `${proj?.key ?? 'TASK'}-${tk.number}`),
              h(RuntimeBadge, { rt }),
              h('span', { className: 'tbp-focus-item-top-end' },
                h(PriorityIcon, { priority: tk.priority, size: 12 }))),
            h('button', {
              type: 'button',
              className: 'tbp-focus-item-title-btn',
              title: tk.title,
              onClick: e => {
                e.stopPropagation()
                onSelectTask(tk.id)
                onSetMobileQueueMode(false)
              },
            }, tk.title),
            hasMeta ? h('div', { className: 'tbp-focus-item-meta' },
              projectFilter === 'all' && proj ? h('span', { className: 'tbp-meta-item' },
                h('span', { className: 'tbp-dot', style: { background: proj.color } }),
                proj.key) : null,
              hasSubs ? h('button', {
                type: 'button',
                className: 'tbp-sub-toggle',
                'data-tone': subCounts.total > 0 && subCounts.done === subCounts.total ? 'ok' : undefined,
                'aria-expanded': subExpanded,
                'aria-label': `${t(subExpanded ? 'collapseSubtasksTip' : 'expandSubtasksTip')} (${subCounts.total > 0 ? `${subCounts.done}/${subCounts.total}` : childSubs.length})`,
                onClick: e => {
                  e.stopPropagation()
                  onToggleParentExpand?.(tk.id)
                },
              },
              h(subExpanded ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 11 }),
              h(IconChecklistOutlineRegular, { size: 11 }),
              subCounts.total > 0 ? `${subCounts.done}/${subCounts.total}` : String(childSubs.length)) : null,
              tk.sessionIds.length > 0 ? h('span', { className: 'tbp-meta-item' },
                h(IconNewChatOutlineRegular, { size: 11 }), tk.sessionIds.length) : null,
              linksCount > 0 ? h('span', { className: 'tbp-meta-item' },
                h(IconLinkOutlineRegular, { size: 11 }), linksCount) : null,
              tk.dueAt ? h('span', {
                className: 'tbp-meta-item',
                'data-tone': dTone ?? undefined,
              }, h(IconClockOutlineRegular, { size: 11 }), tk.dueAt) : null) : null),
            subExpanded ? h('div', { className: 'tbp-focus-subs' },
              childSubs.map(sub => {
                const subSt = stageById.get(sub.statusId)
                const subDone = subSt?.category === 'completed'
                const subCancelled = subSt?.category === 'cancelled'
                const subProj = projectById.get(sub.projectId) ?? proj
                const subIdent = `${subProj?.key ?? 'TASK'}-${sub.number}`
                const subSelected = selectedTask?.id === sub.id
                const subNested = (subtasksByParent?.get(sub.id)?.length ?? 0) > 0
                const isConfirmDel = confirmDelSubId === sub.id
                return h('div', {
                  key: sub.id,
                  'data-task-id': sub.id,
                  className: `tbp-card-sub-row tbp-focus-sub-row${subSelected ? ' is-selected' : ''}${subCancelled ? ' is-cancelled' : ''}`,
                  onContextMenu: onTaskContextMenu ? e => onTaskContextMenu(e, sub) : undefined,
                },
                h('span', { className: 'tbp-card-sub-chk', onClick: e => e.stopPropagation() },
                  Checkbox
                    ? h(Checkbox, { checked: subDone, label: '', 'aria-label': `${t('toggleSubtask')}: ${sub.title}`, onChange: () => onToggleSubtask?.(sub) })
                    : h('input', { type: 'checkbox', checked: subDone, 'aria-label': sub.title, onChange: () => onToggleSubtask?.(sub) })),
                h('span', { className: 'tbp-card-sub-id' }, subIdent),
                h('button', {
                  type: 'button',
                  className: `tbp-card-sub-title${subDone || subCancelled ? ' is-done' : ''}`,
                  title: sub.title,
                  onClick: () => {
                    onSelectTask(sub.id)
                    onSetMobileQueueMode(false)
                  },
                }, sub.title),
                isConfirmDel ? h('div', { className: 'tbp-sub-del-confirm' },
                  h('button', {
                    type: 'button',
                    className: 'tbp-sub-del-yes',
                    onClick: () => {
                      setConfirmDelSubId(null)
                      onDeleteSubtask?.(sub, { direct: true })
                    },
                  }, t('delete')),
                  h('button', {
                    type: 'button',
                    className: 'tbp-sub-del-no',
                    'aria-label': t('cancel'),
                    onClick: () => setConfirmDelSubId(null),
                  }, h(IconCloseOutlineRegular, { size: 11 })))
                  : wrapTip(t('deleteSubtask'), h('button', {
                    type: 'button',
                    className: 'tbp-sub-del-btn',
                    'aria-label': `${t('deleteSubtask')}: ${subIdent}`,
                    onClick: () => {
                      if (subNested) onDeleteSubtask?.(sub, { modal: true })
                      else setConfirmDelSubId(sub.id)
                    },
                  }, h(IconTrashOutlineRegular, { size: 11 })), 'top'))
              })) : null)
        }

        const closedSectionNode = closedTasks.length > 0 ? h(React.Fragment, null,
          h('button', {
            type: 'button',
            className: 'tbp-focus-closed-toggle',
            'aria-expanded': showClosedList,
            onClick: () => setClosedOpen(v => !v),
          },
          h(showClosedList ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 12 }),
          h('span', null, tf('focusClosedGroup', { n: closedTasks.length }))),
          showClosedList ? h(React.Fragment, null,
            shownClosedTasks.map(renderFocusItem),
            (hiddenClosedCount > 0 || closedExpanded) ? h('div', { className: 'tbp-more-bar' },
              hiddenClosedCount > 0 ? h('button', {
                type: 'button',
                className: 'tbp-more-btn',
                onClick: () => setClosedLimit(prev => (prev === Infinity ? Infinity : prev + VIEW_LIMITS.focus.step)),
              }, tf('showMoreTasks', { n: nextClosedStep })) : null,
              hiddenClosedCount > nextClosedStep ? h('button', {
                type: 'button',
                className: 'tbp-more-btn is-muted',
                onClick: () => setClosedLimit(Infinity),
              }, tf('showAllTasks', { n: closedTasks.length })) : null,
              closedExpanded ? h('button', {
                type: 'button',
                className: 'tbp-more-btn is-muted',
                onClick: () => setClosedLimit(VIEW_LIMITS.focus.closed),
              }, t('showLessTasks')) : null) : null) : null) : null

        const railNode = tasks.length === 0
          ? h('aside', { className: 'tbp-focus-rail', 'aria-label': t('layoutFocus') },
            h('div', { className: 'tbp-empty-state', style: { padding: '40px 16px' } },
              h(IconFlatListOutlineRegular, { size: 22 }),
              h('p', { style: { fontWeight: 500, color: 'var(--tbp-t2)' } }, t('focusEmptyTitle')),
              h('p', { style: { fontSize: 12 } }, t('focusEmptyHint'))))
          : (useVirtualizer && openTasks.length > VIRTUAL_FOCUS_THRESHOLD
            ? h(VirtualFocusRail, {
              items: openTasks,
              ariaLabel: t('layoutFocus'),
              renderItem: tk => renderFocusItem(tk),
              footer: closedSectionNode,
            })
            : h('aside', { className: 'tbp-focus-rail', 'aria-label': t('layoutFocus') },
              openTasks.length === 0 && closedTasks.length > 0
                ? h('div', { className: 'tbp-focus-clear-note' }, t('focusActiveClear'))
                : openTasks.map(renderFocusItem),
              closedSectionNode))

        return h('div', { className: `tbp-focus${mobileCls}` },
          railNode,
          h('section', { className: 'tbp-focus-work', 'aria-label': selectedIdent || t('layoutFocus') },
            !selectedTask
              ? h('div', { className: 'tbp-empty-state', style: { flex: 1 } },
                h('p', null, t('focusPickTask')))
              : h(React.Fragment, null,
                h('div', { className: 'tbp-focus-bar' },
                  h('button', {
                    type: 'button',
                    className: 'tbp-btn tbp-focus-back',
                    onClick: () => onSetMobileQueueMode(true),
                  }, h(IconChevronLeftOutlineRegular, { size: 13 }), t('backToQueue')),
                  h('div', { className: 'tbp-focus-head-info' },
                    h('span', { className: 'tbp-card-id' }, selectedIdent),
                    h('span', { className: 'tbp-focus-title', title: selectedTask.title }, selectedTask.title)),
                  h('div', { className: 'tbp-focus-acts' },
                    h(PortalMenu, {
                      align: 'end',
                      selectedId: selectedTask.statusId,
                      items: selectedStages.map(st => ({
                        key: st.id,
                        label: displayStageName(st.name),
                        icon: h(StageIcon, { category: st.category, color: st.color, size: 13 }),
                        onSelect: () => onChangeStage(selectedTask, st.id),
                      })),
                      trigger: ({ toggle }) => h('button', {
                        type: 'button',
                        className: 'tbp-btn',
                        'aria-label': t('propStage'),
                        onClick: toggle,
                      },
                      h(StageIcon, { category: selectedStage?.category ?? 'unstarted', color: selectedStage?.color, size: 13 }),
                      h('span', null, selectedStage ? displayStageName(selectedStage.name) : t('propStage')),
                      h(IconChevronDownOutlineRegular, { size: 12 })),
                    }),
                    h(PortalMenu, {
                      align: 'end',
                      selectedId: selectedTask.priority,
                      items: PRIORITY_ORDER.map(p => ({
                        key: p,
                        label: t(`prio_${p}`),
                        icon: h(PriorityIcon, { priority: p, size: 12 }),
                        onSelect: () => onChangePriority(selectedTask, p),
                      })),
                      trigger: ({ toggle }) => h('button', {
                        type: 'button',
                        className: 'tbp-btn',
                        'aria-label': t('propPriority'),
                        onClick: toggle,
                      },
                      h(PriorityIcon, { priority: selectedTask.priority, size: 12 }),
                      h('span', null, t(`prio_${selectedTask.priority}`)),
                      h(IconChevronDownOutlineRegular, { size: 12 })),
                    }),
                    canMarkDone ? h('button', {
                      type: 'button',
                      className: 'tbp-btn',
                      onClick: () => {
                        onChangeStage(selectedTask, completedStage.id, t('markedDone'))
                      },
                    }, h(IconCheck, { size: 13 }), t('markDone')) : null,
                    selectedSubCounts.total > 0 ? h('button', {
                      type: 'button',
                      className: 'tbp-btn',
                      'aria-pressed': detailsOpen,
                      onClick: onToggleDetails,
                    }, h(IconChecklistOutlineRegular, { size: 13 }), `${selectedSubCounts.done}/${selectedSubCounts.total}`) : null,
                    h('button', {
                      type: 'button',
                      className: 'tbp-btn',
                      'aria-pressed': detailsOpen,
                      onClick: onToggleDetails,
                    }, h(IconSlidersTwoOutlineRegular, { size: 13 }), t('toggleDetails')))),
                h('div', { className: 'tbp-focus-main' },
                  detailsOpen && isWide && canEmbedChat
                    ? (() => {
                      const focusChat = h(EmbeddedSessionPane, {
                        task: selectedTask,
                        sessionId: activeSessionId,
                        onSelectSessionId,
                        runtime,
                        SessionProvider,
                        renderSlot,
                        onOpenSession,
                        onOpenStartChat,
                        onLinkSession,
                      })
                      const renderFocusDetails = cls => h(TaskDetailsBody, {
                        task: selectedTask,
                        state,
                        runtime,
                        tasksById,
                        capabilities,
                        onOpenSpecView,
                        onPreviewImage,
                        canEmbedChat,
                        activeSessionId,
                        onSelectSessionId,
                        onFocusEmbeddedSession: sid => {
                          onSelectSessionId?.(sid)
                          if (!isWide) onToggleDetails()
                        },
                        onSelectTask: id => {
                          onSelectTask(id)
                          onSetMobileQueueMode(false)
                        },
                        onOpenStartChat,
                        onOpenParentPalette,
                        onOpenSession,
                        onTaskContextMenu,
                        onDeleteTask,
                        showToast,
                        className: cls,
                      })
                      return h(TaskDockSplit, {
                        leftKind: 'chat',
                        leftTitle: t('dockTabChat'),
                        leftIcon: h(IconNewChatOutlineRegular, { size: 12 }),
                        rightKind: 'details',
                        rightTitle: t('dockTabDetails'),
                        rightIcon: h(IconSlidersTwoOutlineRegular, { size: 12 }),
                        renderLeft: () => h('div', { className: 'tbp-dock-pane' }, focusChat),
                        renderRight: () => h('div', { className: 'tbp-dock-pane' }, renderFocusDetails('tbp-focus-details-full')),
                        fallback: h(React.Fragment, null, focusChat, renderFocusDetails('tbp-focus-details-side')),
                      })
                    })()
                    : h(React.Fragment, null,
                      (!detailsOpen || isWide) ? h(EmbeddedSessionPane, {
                        task: selectedTask,
                        sessionId: activeSessionId,
                        onSelectSessionId,
                        runtime,
                        SessionProvider,
                        renderSlot,
                        onOpenSession,
                        onOpenStartChat,
                        onLinkSession,
                      }) : null,
                      detailsOpen ? h(TaskDetailsBody, {
                        task: selectedTask,
                        state,
                        runtime,
                        tasksById,
                        capabilities,
                        onOpenSpecView,
                        onPreviewImage,
                        canEmbedChat,
                        activeSessionId,
                        onSelectSessionId,
                        onFocusEmbeddedSession: sid => {
                          onSelectSessionId?.(sid)
                          if (!isWide) onToggleDetails()
                        },
                        onSelectTask: id => {
                          onSelectTask(id)
                          onSetMobileQueueMode(false)
                        },
                        onOpenStartChat,
                        onOpenParentPalette,
                        onOpenSession,
                        onTaskContextMenu,
                        onDeleteTask,
                        showToast,
                        className: isWide ? 'tbp-focus-details-side' : 'tbp-focus-details-full',
                      }) : null)))))
      }

      function RoutineFormModal({
        mode = 'create',
        routine = null,
        initial = null,
        heading = null,
        state,
        capabilities,
        onClose,
        onSaved,
        showToast,
      }) {
        const projects = state?.projects ?? []
        const seed = mode === 'edit' && routine ? routine : (initial ?? {})
        const [title, setTitle] = React.useState(() => (typeof seed.title === 'string' ? seed.title : ''))
        const [description, setDescription] = React.useState(() => (typeof seed.description === 'string' ? seed.description : ''))
        const [projectId, setProjectId] = React.useState(() => (seed.projectId && projects.some(p => p.id === seed.projectId) ? seed.projectId : ''))
        const [cadenceStr, setCadenceStr] = React.useState(() => (Number.isInteger(seed.cadenceDays) && seed.cadenceDays > 0 ? String(seed.cadenceDays) : ''))
        const [priority, setPriority] = React.useState(() => (PRIORITY_ORDER.includes(seed.priority) ? seed.priority : 'none'))
        const [pinned, setPinned] = React.useState(() => Boolean(seed.pinned))
        const [labelIds, setLabelIds] = React.useState(() => (Array.isArray(seed.labelIds) ? [...seed.labelIds] : []))
        const [modelSelection, setModelSelection] = React.useState(() => (
          seed.modelSelection && seed.modelSelection.provider && seed.modelSelection.model
            ? { ...seed.modelSelection }
            : null
        ))
        const [useWorktree, setUseWorktree] = React.useState(() => Boolean(seed.useWorktree))
        const [skills, setSkills] = React.useState([])
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)
        const descRef = React.useRef(null)

        const selectedProject = React.useMemo(() => projects.find(p => p.id === projectId) ?? null, [projects, projectId])
        const availLabels = React.useMemo(() => {
          if (!state) return []
          if (!projectId) return state.labels.filter(l => l.projectId === null)
          return labelsForProject(state, projectId)
        }, [state, projectId])

        React.useEffect(() => {
          const valid = new Set(availLabels.map(l => l.id))
          setLabelIds(prev => (prev.every(id => valid.has(id)) ? prev : prev.filter(id => valid.has(id))))
        }, [availLabels])

        React.useEffect(() => {
          let alive = true
          void fetchAvailableSkills({ projectId, cwd: selectedProject?.cwd || '' }).then(list => {
            if (alive) setSkills(list)
          })
          return () => { alive = false }
        }, [projectId, selectedProject?.cwd])

        const cadenceOptions = React.useMemo(() => {
          const list = CADENCE_PRESETS.map(d => ({
            value: d == null ? '' : String(d),
            label: formatCadenceLabel(d, t, tf),
          }))
          if (cadenceStr && !list.some(opt => opt.value === cadenceStr)) {
            const n = Number(cadenceStr)
            if (Number.isInteger(n) && n > 0) list.push({ value: cadenceStr, label: formatCadenceLabel(n, t, tf) })
          }
          return list
        }, [cadenceStr])

        const scopeOptions = React.useMemo(() => [
          { value: '', label: t('routineScopeGlobal'), icon: h('span', { className: 'tbp-dot is-global' }) },
          ...projects.map(p => ({
            value: p.id,
            label: `${displayProjectName(p.name)} (${p.key})`,
            icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
          })),
        ], [projects, activeLang()])

        const toggleLabel = id => setLabelIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))

        const triggerSlashButton = () => {
          const el = descRef.current
          if (!el || busy) return
          const start = el.selectionStart ?? description.length
          const end = el.selectionEnd ?? description.length
          const needSpace = start > 0 && !/[\s\n]/.test(description[start - 1])
          const ins = needSpace ? ' /' : '/'
          const next = description.slice(0, start) + ins + description.slice(end)
          const nextPos = start + ins.length
          setDescription(next)
          requestAnimationFrame(() => {
            el.focus()
            el.setSelectionRange(nextPos, nextPos)
            el.dispatchEvent(new Event('click', { bubbles: true }))
          })
        }

        const [conflictRemote, setConflictRemote] = React.useState(null)

        const submit = async e => {
          e?.preventDefault?.()
          if (busy) return
          const trimmedTitle = title.trim().slice(0, 200)
          if (!trimmedTitle) { setError(t('reqTitle')); return }
          const cadenceDays = cadenceStr ? Number(cadenceStr) : null
          const validIds = labelIds.filter(id => availLabels.some(l => l.id === id))
          setBusy(true)
          setError(null)
          setConflictRemote(null)
          const op = mode === 'edit' && routine
            ? {
                action: 'update_routine',
                routineId: routine.id,
                expectedVersion: routine.version,
                title: trimmedTitle,
                description,
                projectId: projectId || null,
                priority,
                labelIds: validIds,
                cadenceDays,
                useWorktree: Boolean(useWorktree),
                modelSelection: modelSelection ?? null,
                pinned: Boolean(pinned),
              }
            : {
                action: 'create_routine',
                title: trimmedTitle,
                description,
                ...(projectId ? { projectId } : {}),
                priority,
                labelIds: validIds,
                ...(cadenceDays != null ? { cadenceDays } : {}),
                useWorktree: Boolean(useWorktree),
                ...(modelSelection ? { modelSelection } : {}),
                pinned: Boolean(pinned),
              }
          const res = await execOp(op)
          setBusy(false)
          if (!res.ok) {
            if (isConflictResult(res)) {
              setError(t('routineConflictBanner'))
              try { await store.refresh?.({ force: true }) } catch {}
              const fresh = routine ? store.getSnapshot().state?.routines?.find(r => r.id === routine.id) ?? null : null
              setConflictRemote(fresh)
            } else {
              setError(res.message)
            }
            return
          }
          showToast(t(mode === 'edit' ? 'routineUpdated' : 'routineCreated'))
          onSaved?.(res.data?.result?.routine ?? res.data?.routine ?? null)
          onClose()
        }

        const modalTitle = heading || t(mode === 'edit' ? 'routineEditTitle' : 'routineCreateTitle')
        const routineConflictDiffs = conflictRemote ? [
          ...(conflictRemote.title !== title ? [{ path: t('routineTitleLabel'), oldText: conflictRemote.title ?? '', newText: title }] : []),
          ...((conflictRemote.description ?? '') !== description ? [{ path: t('routineConflictDiffLabel'), oldText: conflictRemote.description ?? '', newText: description }] : []),
        ] : []

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: modalTitle,
          closeLabel: t('cancel'),
          className: 'tbp-modal tbp-modal-lg',
          contentClassName: 'tbp-modal-content',
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
            h(Button, { variant: 'primary', disabled: busy || !title.trim(), onClick: submit }, busy ? t('saving') : t(mode === 'edit' ? 'save' : 'create'))),
        }, h('form', { className: 'tbp-form', onSubmit: submit },
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' },
            h('span', { style: { flex: 1 } }, error),
            conflictRemote ? h(Button, {
              type: 'button',
              size: 'sm',
              variant: 'outline',
              onClick: () => {
                setTitle(conflictRemote.title ?? '')
                setDescription(conflictRemote.description ?? '')
                setProjectId(conflictRemote.projectId ?? '')
                setPriority(conflictRemote.priority ?? 'none')
                setLabelIds(Array.isArray(conflictRemote.labelIds) ? conflictRemote.labelIds : [])
                setCadenceStr(conflictRemote.cadenceDays != null ? String(conflictRemote.cadenceDays) : '')
                setUseWorktree(Boolean(conflictRemote.useWorktree))
                setModelSelection(conflictRemote.modelSelection ?? null)
                setPinned(Boolean(conflictRemote.pinned))
                setConflictRemote(null)
                setError(null)
              },
            }, t('routineUseLatestBtn')) : null) : null,
          routineConflictDiffs.length > 0 ? renderNativeDiff(routineConflictDiffs, 14) : null,
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-rf-title' }, t('routineTitleLabel')),
            h(Input, {
              id: 'tbp-rf-title',
              className: 'tbp-input',
              value: title,
              maxLength: 200,
              disabled: busy,
              placeholder: t('routineTitlePlaceholder'),
              onChange: e => setTitle(e.target.value),
              onKeyDown: e => {
                if (e.key === 'Enter' && !isComposingEvent(e)) {
                  e.preventDefault()
                  if (e.metaKey || e.ctrlKey) void submit()
                  else descRef.current?.focus()
                }
              },
            })),
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-rf-desc' }, t('routinePromptLabel')),
            h('div', { className: 'tbp-composer-box' },
              h(SkillComposerTextarea, {
                id: 'tbp-rf-desc',
                textareaRef: descRef,
                value: description,
                disabled: busy,
                placeholder: t('routinePromptPlaceholder'),
                skills,
                minHeight: 108,
                maxHeight: 260,
                onChange: setDescription,
                onSubmit: () => void submit(),
              }),
              h('div', { className: 'tbp-composer-bar' },
                h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                  skills.length > 0 ? h('button', {
                    type: 'button',
                    className: 'tbp-composer-slash-btn',
                    disabled: busy,
                    onMouseDown: e => e.preventDefault(),
                    onClick: triggerSlashButton,
                  }, h(KeyHint, { keys: ['/'] }), t('skillsHint')) : null),
                h('span', { className: 'tbp-composer-hint' }, h(KeyHint, { keys: ['⌘', '↵'] }))))),
          h('div', { className: 'tbp-form-grid' },
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-rf-scope' }, t('routineFieldScope')),
              h(SelectField, {
                id: 'tbp-rf-scope',
                value: projectId,
                disabled: busy,
                options: scopeOptions,
                onChange: setProjectId,
              })),
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-rf-cadence' }, t('routineCadenceLabel')),
              h(SelectField, {
                id: 'tbp-rf-cadence',
                value: cadenceStr,
                disabled: busy,
                options: cadenceOptions,
                onChange: setCadenceStr,
              }))),
          h('div', { className: 'tbp-form-grid' },
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-rf-prio' }, t('propPriority')),
              h(SelectField, {
                id: 'tbp-rf-prio',
                value: priority,
                disabled: busy,
                options: PRIORITY_ORDER.map(p => ({
                  value: p,
                  label: t(`prio_${p}`),
                  icon: h(PriorityIcon, { priority: p, size: 12 }),
                })),
                onChange: setPriority,
              })),
            h('div', { className: 'tbp-field' },
              h('span', { className: 'tbp-field-label' }, t('routinePinnedLabel')),
              h('label', { className: 'tbp-switch-card is-compact' },
                h('span', { className: 'tbp-switch-inline-copy' },
                  h(pinned ? IconPinFillRegular : IconPinOutlineRegular, { size: 13 }),
                  h('span', null, t('routinePinnedLabel'))),
                h(Switch, { checked: pinned, disabled: busy, onChange: setPinned, label: t('routinePinnedLabel') })))),
          availLabels.length > 0 ? h('div', { className: 'tbp-field' },
            h('span', { className: 'tbp-field-label' }, t('propLabels')),
            h('div', { className: 'tbp-labels-grid' },
              availLabels.map(lbl => h('button', {
                key: lbl.id,
                type: 'button',
                className: 'tbp-label-toggle',
                style: { '--lbl-c': lbl.color },
                'aria-pressed': labelIds.includes(lbl.id),
                disabled: busy,
                onClick: () => toggleLabel(lbl.id),
              }, h('span', { className: 'tbp-label-dot' }), lbl.name)))) : null,
          h(StartModelField, {
            selection: modelSelection,
            onChange: setModelSelection,
            disabled: busy,
            hint: t('routineModelHint'),
            idPrefix: 'tbp-rf',
          }),
          capabilities?.worktrees ? h('label', { className: 'tbp-switch-card' },
            h('div', { className: 'tbp-switch-copy' },
              h('strong', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                h(IconBranchOutlineRegular, { size: 14 }), t('routineWorktreeLabel'))),
            h(Switch, { checked: useWorktree, disabled: busy, onChange: setUseWorktree, label: t('routineWorktreeLabel') })) : null))
      }

      function RunRoutineModal({
        routine,
        initialMode = 'chat',
        state,
        capabilities,
        stageById,
        projectFilter,
        activeTasks = [],
        onClose,
        onSelectTask,
        onLaunched,
        showToast,
      }) {
        const projects = state?.projects ?? []
        const defaultProjectId = routine.projectId && projects.some(p => p.id === routine.projectId)
          ? routine.projectId
          : (projectFilter !== 'all' && projects.some(p => p.id === projectFilter)
            ? projectFilter
            : (projects[0]?.id ?? ''))
        const [mode, setMode] = React.useState(initialMode === 'board' ? 'board' : 'chat')
        const [projectId, setProjectId] = React.useState(defaultProjectId)
        const availStages = React.useMemo(() => stagesForProject(state, projectId), [state, projectId])
        const [statusId, setStatusId] = React.useState(() => (
          availStages.find(s => s.category === 'unstarted')?.id ?? availStages[0]?.id ?? ''
        ))
        const [title, setTitle] = React.useState(routine.title || '')
        const [description, setDescription] = React.useState(routine.description || '')
        const [modelSelection, setModelSelection] = React.useState(() => (
          routine.modelSelection && routine.modelSelection.provider && routine.modelSelection.model
            ? { ...routine.modelSelection }
            : null
        ))
        const [roleId, setRoleId] = React.useState('')
        const [useWorktree, setUseWorktree] = React.useState(Boolean(routine.useWorktree))
        const [branchName, setBranchName] = React.useState('')
        const [skills, setSkills] = React.useState([])
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)
        const [createdTask, setCreatedTask] = React.useState(null)
        const createdRef = React.useRef(null)
        const descRef = React.useRef(null)

        const targetProject = React.useMemo(() => projects.find(p => p.id === projectId) ?? null, [projects, projectId])
        const validLabelIds = React.useMemo(() => new Set(labelsForProject(state, projectId).map(l => l.id)), [state, projectId])
        const specImageCount = React.useMemo(() => extractTaskAssetUrls(description).length, [description])

        React.useEffect(() => {
          if (!availStages.some(s => s.id === statusId)) {
            setStatusId(availStages.find(s => s.category === 'unstarted')?.id ?? availStages[0]?.id ?? '')
          }
        }, [availStages, statusId])

        React.useEffect(() => {
          let alive = true
          void fetchAvailableSkills({ projectId, cwd: targetProject?.cwd || '' }).then(list => {
            if (alive) setSkills(list)
          })
          return () => { alive = false }
        }, [projectId, targetProject?.cwd])

        const triggerSlashButton = () => {
          const el = descRef.current
          if (!el || busy || createdTask) return
          const start = el.selectionStart ?? description.length
          const end = el.selectionEnd ?? description.length
          const needSpace = start > 0 && !/[\s\n]/.test(description[start - 1])
          const ins = needSpace ? ' /' : '/'
          const next = description.slice(0, start) + ins + description.slice(end)
          const nextPos = start + ins.length
          setDescription(next)
          requestAnimationFrame(() => {
            el.focus()
            el.setSelectionRange(nextPos, nextPos)
            el.dispatchEvent(new Event('click', { bubbles: true }))
          })
        }

        const launch = async e => {
          e?.preventDefault?.()
          if (busy) return
          const trimmedTitle = title.trim().slice(0, 200)
          if (!trimmedTitle) { setError(t('reqTitle')); return }
          if (!projectId) { setError(t('routineReqProject')); return }
          setBusy(true)
          setError(null)
          try {
            let created = createdRef.current
            if (!created) {
              const scopedLabels = Array.isArray(routine.labelIds)
                ? routine.labelIds.filter(id => validLabelIds.has(id))
                : []
              const res = await execOp({
                action: 'run_routine',
                routineId: routine.id,
                projectId,
                ...(mode === 'board' && statusId ? { statusId } : {}),
                title: trimmedTitle,
                description,
                priority: routine.priority ?? 'none',
                labelIds: scopedLabels,
              })
              if (!res.ok) {
                setError(res.message)
                setBusy(false)
                return
              }
              const taskObj = res.data?.result?.task ?? res.data?.task ?? null
              const taskId = taskObj?.id ?? null
              const identifier = res.data?.result?.identifier ?? res.data?.identifier
                ?? (taskObj ? `${targetProject?.key ?? 'TASK'}-${taskObj.number}` : '')
              if (!taskId) {
                setError(t('opFailed'))
                setBusy(false)
                return
              }
              created = { taskId, identifier }
              createdRef.current = created
              setCreatedTask(created)
            }

            if (mode === 'board') {
              showToast(created.identifier ? tf('taskCreated', { id: created.identifier }) : t('saved'))
              onLaunched?.({ mode: 'board', taskId: created.taskId, identifier: created.identifier })
              onClose()
              return
            }

            const startRes = await store.startSession({
              taskId: created.taskId,
              mode: 'brief',
              lang: activeLang(),
              ...(modelSelection ? { modelSelection } : {}),
              ...(roleId ? { roleId } : {}),
              useWorktree: Boolean(capabilities?.worktrees && useWorktree),
              ...(useWorktree && branchName.trim() ? { branchName: branchName.trim() } : {}),
            })
            if (startRes && startRes.ok === false) {
              setError(formatOpError ? formatOpError(startRes) : (startRes.message || t('opFailed')))
              setBusy(false)
              return
            }
            const toastText = startRes?.imagesFallback
              ? t('sessionStartedTextFallback')
              : (created.identifier ? tf('routineChatStarted', { id: created.identifier }) : t('sessionStarted'))
            showToast(toastText)
            onLaunched?.({
              mode: 'chat',
              taskId: created.taskId,
              identifier: created.identifier,
              sessionId: startRes?.sessionId ?? null,
            })
            onClose()
          } catch (err) {
            setError(formatOpError ? formatOpError(err) : String(err?.message ?? err))
            setBusy(false)
          }
        }

        const latestActive = activeTasks[0] ?? null
        const latestActiveProj = latestActive ? projects.find(p => p.id === latestActive.projectId) : null
        const latestActiveIdent = latestActive ? `${latestActiveProj?.key ?? 'TASK'}-${latestActive.number}` : ''
        const latestActiveStage = latestActive ? stageById.get(latestActive.statusId) : null
        const lockedTaskFields = busy || Boolean(createdTask)
        const submitLabel = busy
          ? t('runLaunching')
          : (createdTask
            ? t('runRetryChat')
            : t(mode === 'chat' ? 'runLaunchChat' : 'runLaunchBoard'))

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: tf('runRoutineTitle', { title: routine.title }),
          closeLabel: t('cancel'),
          className: 'tbp-modal tbp-modal-lg',
          contentClassName: 'tbp-modal-content',
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
            h(Button, {
              variant: 'primary',
              disabled: busy || !title.trim() || !projectId,
              icon: h(mode === 'chat' ? IconPlayOutlineRegular : IconPlusOutlineRegular, { size: 12 }),
              onClick: launch,
            }, submitLabel)),
        }, h('form', { className: 'tbp-form', id: 'tbp-run-routine-panel', onSubmit: launch },
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
          createdTask ? h('div', { className: 'tbp-banner', role: 'status' },
            h('span', { style: { flex: 1 } }, tf('routineRetryHint', { id: createdTask.identifier || createdTask.taskId }))) : null,
          !createdTask && latestActive ? h('div', { className: 'tbp-banner tbp-routine-active-banner' },
            h(StageIcon, { category: latestActiveStage?.category ?? 'started', color: latestActiveStage?.color, size: 13 }),
            h('span', { className: 'tbp-routine-active-copy' },
              activeTasks.length === 1
                ? tf('routineActiveBannerOne', { id: latestActiveIdent, title: latestActive.title })
                : tf('routineActiveBannerMany', { n: activeTasks.length, id: latestActiveIdent })),
            h(Button, {
              size: 'sm',
              variant: 'outline',
              disabled: busy,
              onClick: () => {
                onSelectTask?.(latestActive.id)
                onClose()
              },
            }, tf('routineOpenActive', { id: latestActiveIdent }))) : null,
          SegmentedTabs && !createdTask ? h(SegmentedTabs, {
            size: 'sm',
            label: tf('runRoutineTitle', { title: routine.title }),
            value: mode,
            items: [
              { id: 'tbp-rr-chat', panelId: 'tbp-run-routine-panel', value: 'chat', label: t('runModeChat') },
              { id: 'tbp-rr-board', panelId: 'tbp-run-routine-panel', value: 'board', label: t('runModeBoard') },
            ],
            onChange: next => { setMode(next); setError(null) },
          }) : null,
          h('div', { className: mode === 'board' ? 'tbp-form-grid' : 'tbp-field' },
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-rr-proj' }, t('runTargetProject')),
              h(SelectField, {
                id: 'tbp-rr-proj',
                value: projectId,
                disabled: lockedTaskFields || projects.length === 0,
                options: projects.map(p => ({
                  value: p.id,
                  label: `${displayProjectName(p.name)} (${p.key})`,
                  icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
                })),
                onChange: setProjectId,
              })),
            mode === 'board' ? h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-rr-stage' }, t('propStage')),
              h(SelectField, {
                id: 'tbp-rr-stage',
                value: statusId,
                disabled: lockedTaskFields || availStages.length === 0,
                options: availStages.map(s => ({
                  value: s.id,
                  label: displayStageName(s.name),
                  icon: h(StageIcon, { category: s.category, color: s.color, size: 13 }),
                })),
                onChange: setStatusId,
              })) : null),
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-rr-title' }, t('runTaskTitle')),
            h(Input, {
              id: 'tbp-rr-title',
              className: 'tbp-input',
              value: title,
              maxLength: 200,
              disabled: lockedTaskFields,
              placeholder: t('titlePlaceholder'),
              onChange: e => setTitle(e.target.value),
              onKeyDown: e => {
                if (e.key === 'Enter' && !isComposingEvent(e)) {
                  e.preventDefault()
                  if (e.metaKey || e.ctrlKey) void launch()
                  else descRef.current?.focus()
                }
              },
            })),
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-rr-desc' }, t('runInstructionsLabel')),
            h('div', { className: 'tbp-composer-box' },
              h(SkillComposerTextarea, {
                id: 'tbp-rr-desc',
                textareaRef: descRef,
                value: description,
                disabled: lockedTaskFields,
                placeholder: t('routinePromptPlaceholder'),
                skills,
                minHeight: 108,
                maxHeight: 260,
                onChange: setDescription,
                onSubmit: () => void launch(),
              }),
              h('div', { className: 'tbp-composer-bar' },
                h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                  skills.length > 0 && !createdTask ? h('button', {
                    type: 'button',
                    className: 'tbp-composer-slash-btn',
                    disabled: lockedTaskFields,
                    onMouseDown: e => e.preventDefault(),
                    onClick: triggerSlashButton,
                  }, h(KeyHint, { keys: ['/'] }), t('skillsHint')) : null),
                h('span', { className: 'tbp-composer-hint' }, h(KeyHint, { keys: ['⌘', '↵'] })))),
            mode === 'chat' && capabilities?.attachments && specImageCount > 0 ? h('div', { className: 'tbp-start-images-hint' },
              h(IconImageGlyph, { size: 13 }),
              h('span', null, specImageCount === 1 ? t('startImagesHintOne') : tf('startImagesHint', { n: specImageCount }))) : null),
          mode === 'chat' ? h(React.Fragment, null,
            h(StartModelField, {
              selection: modelSelection,
              onChange: setModelSelection,
              disabled: busy,
              idPrefix: 'tbp-rr',
            }),
            h(StartRoleField, {
              value: roleId,
              onChange: setRoleId,
              disabled: busy,
              idPrefix: 'tbp-rr',
            }),
            capabilities?.worktrees ? h(React.Fragment, null,
              h('label', { className: 'tbp-switch-card' },
                h('div', { className: 'tbp-switch-copy' },
                  h('strong', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                    h(IconBranchOutlineRegular, { size: 14 }), t('startWorktreeLabel'))),
                h(Switch, { checked: useWorktree, disabled: busy, onChange: setUseWorktree, label: t('startWorktreeLabel') })),
              useWorktree ? h('div', { className: 'tbp-field' },
                h('label', { htmlFor: 'tbp-rr-branch' }, t('startBranchLabel')),
                h(Input, {
                  id: 'tbp-rr-branch',
                  className: 'tbp-input',
                  value: branchName,
                  disabled: busy,
                  placeholder: t('startBranchPlaceholder'),
                  onChange: e => setBranchName(e.target.value),
                })) : null) : null) : null))
      }

      function DeleteRoutineModal({ routine, onClose, onDeleted, showToast }) {
        const [ack, setAck] = React.useState(false)
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)

        const confirm = async () => {
          if (busy) return
          setBusy(true)
          setError(null)
          const res = await execOp({
            action: 'delete_routine',
            routineId: routine.id,
            expectedVersion: routine.version,
          })
          setBusy(false)
          if (!res.ok) {
            if (isConflictResult(res)) {
              setError(t('routineConflictBanner'))
              void store.refresh?.({ force: true })
            } else {
              setError(res.message)
            }
            return
          }
          showToast(t('routineDeleted'))
          onDeleted?.(routine.id)
          onClose()
        }

        if (RiskConfirmation && !error) {
          return h(RiskConfirmation, {
            open: true,
            title: t('deleteRoutineTitle'),
            description: `${routine.title} · ${t('deleteRoutineHint')}`,
            acknowledgeLabel: t('ackDeleteRoutine'),
            cancelLabel: t('cancel'),
            closeLabel: t('cancel'),
            confirmLabel: t('delete'),
            acknowledged: ack,
            disabled: busy,
            onAcknowledgedChange: setAck,
            onCancel: () => { if (!busy) onClose() },
            onConfirm: () => { void confirm() },
          })
        }

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: t('deleteRoutineTitle'),
          description: routine.title,
          tone: 'warning',
          closeLabel: t('cancel'),
          className: 'tbp-modal tbp-modal-md',
          contentClassName: 'tbp-modal-content',
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, 'data-modal-autofocus': true, onClick: onClose }, t('cancel')),
            h(Button, {
              variant: 'primary',
              className: 'tbp-danger-fill',
              disabled: busy,
              onClick: confirm,
            }, t('delete'))),
        }, h('div', { className: 'tbp-form' },
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
          h('span', { style: { fontSize: 12, color: 'var(--tbp-t2)' } }, t('deleteRoutineHint'))))
      }

      function RoutineDetailDrawer({
        routine,
        runtime,
        tasks = [],
        stageById,
        projectById,
        labelById,
        now,
        pinBusy = false,
        onClose,
        onRunRoutine,
        onQuickAddToBoard,
        onEditRoutine,
        onDuplicateRoutine,
        onTogglePin,
        onDeleteRoutine,
        onSelectTask,
        onPreviewImage,
      }) {
        const proj = routine.projectId ? projectById.get(routine.projectId) ?? null : null
        const labels = (Array.isArray(routine.labelIds) ? routine.labelIds : [])
          .map(id => labelById.get(id))
          .filter(Boolean)
        const freshness = getRoutineFreshness(routine, now)
        const cadenceLabel = formatCadenceLabel(routine.cadenceDays, t, tf)
        const lastRunAgo = routine.lastRunAt ? formatRelativeDays(routine.lastRunAt, t, tf, now) : ''
        const runCount = Number.isInteger(routine.runCount) && routine.runCount >= 0 ? routine.runCount : 0
        const runsSummary = routine.lastRunAt
          ? (runCount <= 1
            ? tf('routineLastRunSummaryOne', { ago: lastRunAgo })
            : tf('routineLastRunSummaryMany', { ago: lastRunAgo, n: runCount }))
          : (runCount > 0
            ? (runCount === 1 ? t('routineRunsOne') : tf('routineRunsMany', { n: runCount }))
            : t('routineNeverRun'))

        const overflowItems = [
          {
            key: 'add-board',
            label: t('routineAddBoardAction'),
            icon: h(IconPlusOutlineRegular, { size: 13 }),
            onSelect: () => onQuickAddToBoard(routine),
          },
          {
            key: 'duplicate',
            label: t('routineDuplicateAction'),
            icon: h(IconCopyOutlineRegular, { size: 13 }),
            onSelect: () => onDuplicateRoutine(routine),
          },
          '-',
          {
            key: 'delete',
            label: t('routineDeleteAction'),
            icon: h(IconTrashOutlineRegular, { size: 13 }),
            danger: true,
            onSelect: () => onDeleteRoutine(routine),
          },
        ]

        return h('aside', { className: 'tbp-drawer tbp-routine-drawer', 'aria-label': routine.title },
          h('div', { className: 'tbp-drawer-head' },
            h('div', { className: 'tbp-crumb' },
              proj
                ? h('span', { className: 'tbp-crumb-project' },
                  h('span', { className: 'tbp-dot', style: { background: proj.color } }),
                  h('span', null, displayProjectName(proj.name)))
                : h('span', { className: 'tbp-crumb-project' },
                  h('span', { className: 'tbp-dot is-global' }),
                  h('span', null, t('routineScopeGlobalShort'))),
              proj ? h('span', { className: 'tbp-proj-key' }, proj.key) : null),
            h('div', { className: 'tbp-drawer-head-end' },
              wrapTip(t(routine.pinned ? 'routineUnpinAction' : 'routinePinAction'), h('button', {
                type: 'button',
                className: `tbp-btn${routine.pinned ? ' is-pinned' : ''}`,
                'data-ghost': 'true',
                disabled: pinBusy,
                'aria-pressed': Boolean(routine.pinned),
                'aria-label': t(routine.pinned ? 'routineUnpinAction' : 'routinePinAction'),
                onClick: () => onTogglePin(routine),
              }, h(routine.pinned ? IconPinFillRegular : IconPinOutlineRegular, { size: 14 }))),
              h(Button, {
                size: 'sm',
                variant: 'primary',
                icon: h(IconPlayOutlineRegular, { size: 12 }),
                onClick: () => onRunRoutine(routine),
              }, t('routineRunBtn')),
              h(Button, {
                size: 'sm',
                variant: 'outline',
                icon: h(IconEditOutlineRegular, { size: 12 }),
                onClick: () => onEditRoutine(routine),
              }, t('edit')),
              h(PortalMenu, {
                align: 'end',
                items: overflowItems,
                trigger: ({ toggle }) => wrapTip(t('specMoreActions'), h('button', {
                  type: 'button',
                  className: 'tbp-btn',
                  'data-ghost': 'true',
                  'aria-label': t('specMoreActions'),
                  onClick: toggle,
                }, h(IconEllipsisOutlineRegular, { size: 14 }))),
              }),
              wrapTip(t('close'), h('button', {
                type: 'button',
                className: 'tbp-btn',
                'data-ghost': 'true',
                'aria-label': t('close'),
                onClick: onClose,
              }, h(IconCloseOutlineRegular, { size: 14 }))))),
          h('div', { className: 'tbp-drawer-body' },
            h('h2', { className: 'tbp-rd-title' }, routine.title),
            freshness.state === 'due' ? h('div', { className: 'tbp-banner', 'data-tone': 'warn' },
              h(IconAlarmClockOutlineRegular, { size: 15, style: { flex: 'none' } }),
              h('span', { style: { flex: 1 } },
                freshness.daysSince === null
                  ? tf('routineDueBannerNever', { cadence: cadenceLabel })
                  : tf('routineDueBannerOverdue', { cadence: cadenceLabel, ago: lastRunAgo }))) : null,
            h('div', { className: 'tbp-kv-list tbp-rd-meta' },
              h('div', { className: 'tbp-kv-row' },
                h('span', { className: 'tbp-kv-key' }, t('routineFieldScope')),
                h('div', { className: 'tbp-kv-val tbp-rd-kv-static' },
                  proj
                    ? h(React.Fragment, null,
                      h('span', { className: 'tbp-dot', style: { background: proj.color } }),
                      h('span', { className: 'tbp-kv-text' }, displayProjectName(proj.name)),
                      h('span', { className: 'tbp-kv-mono' }, proj.key))
                    : h(React.Fragment, null,
                      h('span', { className: 'tbp-dot is-global' }),
                      h('span', { className: 'tbp-kv-text' }, t('routineScopeGlobal'))))),
              h('div', { className: 'tbp-kv-row' },
                h('span', { className: 'tbp-kv-key' }, t('routineFieldCadence')),
                h('div', { className: 'tbp-kv-val tbp-rd-kv-static' },
                  h(IconAlarmClockOutlineRegular, { size: 12, style: { flex: 'none', color: 'var(--tbp-t3)' } }),
                  h('span', { className: 'tbp-kv-text' }, cadenceLabel),
                  freshness.state === 'fresh' ? h('span', { className: 'tbp-rd-sub-note' }, tf('routineNextDueIn', { n: freshness.nextInDays })) : null)),
              h('div', { className: 'tbp-kv-row' },
                h('span', { className: 'tbp-kv-key' }, t('routineFieldPriority')),
                h('div', { className: 'tbp-kv-val tbp-rd-kv-static' },
                  h(PriorityIcon, { priority: routine.priority || 'none', size: 12 }),
                  h('span', { className: 'tbp-kv-text' }, t(`prio_${routine.priority || 'none'}`)))),
              h('div', { className: 'tbp-kv-row' },
                h('span', { className: 'tbp-kv-key' }, t('routineFieldRuns')),
                h('div', { className: 'tbp-kv-val tbp-rd-kv-static' },
                  h('span', { className: 'tbp-kv-text' }, runsSummary))),
              routine.modelSelection?.model ? h('div', { className: 'tbp-kv-row' },
                h('span', { className: 'tbp-kv-key' }, t('routineFieldModel')),
                h('div', { className: 'tbp-kv-val tbp-rd-kv-static' },
                  h('span', { className: 'tbp-kv-mono tbp-rd-model-val' },
                    routine.modelSelection.reasoningEffort
                      ? `${routine.modelSelection.model} (${routine.modelSelection.reasoningEffort})`
                      : routine.modelSelection.model))) : null,
              routine.useWorktree ? h('div', { className: 'tbp-kv-row' },
                h('span', { className: 'tbp-kv-key' }, t('routineFieldWorktree')),
                h('div', { className: 'tbp-kv-val tbp-rd-kv-static' },
                  h(IconBranchOutlineRegular, { size: 12, style: { flex: 'none', color: 'var(--tbp-t3)' } }),
                  h('span', { className: 'tbp-kv-text' }, t('routineWorktreeEnabled')))) : null,
              labels.length > 0 ? h('div', { className: 'tbp-kv-row is-labels' },
                h('span', { className: 'tbp-kv-key' }, t('propLabels')),
                h('div', { className: 'tbp-kv-val tbp-kv-labels' },
                  labels.map(lbl => h('span', {
                    key: lbl.id,
                    className: 'tbp-label-pill',
                    style: { '--lbl-c': lbl.color },
                  }, h('span', { className: 'tbp-label-dot' }), lbl.name)))) : null),
            h('section', { className: 'tbp-section' },
              h('div', { className: 'tbp-sec-head' },
                h('h3', { className: 'tbp-sec-title' }, t('routinePromptSection')),
                h('div', { className: 'tbp-sec-acts' },
                  h('button', {
                    type: 'button',
                    className: 'tbp-btn',
                    'data-ghost': 'true',
                    onClick: () => onEditRoutine(routine),
                  }, h(IconEditOutlineRegular, { size: 12 }), t('edit')))),
              routine.description && routine.description.trim()
                ? h(SpecMarkdownView, {
                  text: routine.description,
                  className: 'tbp-spec-md tbp-rd-md',
                  onPreviewImage,
                })
                : h('button', {
                  type: 'button',
                  className: 'tbp-spec-preview-empty',
                  onClick: () => onEditRoutine(routine),
                }, h(IconEditOutlineRegular, { size: 13 }), t('routinePromptEmpty'))),
            h('section', { className: 'tbp-section' },
              h('div', { className: 'tbp-sec-head' },
                h('h3', { className: 'tbp-sec-title' },
                  t('routineHistorySection'),
                  h('span', { className: 'tbp-sec-cnt' }, tasks.length))),
              tasks.length === 0
                ? h('p', { className: 'tbp-rd-empty-runs' }, t('routineHistoryEmpty'))
                : h('div', { className: 'tbp-rd-runs' },
                  tasks.map(tk => {
                    const st = stageById.get(tk.statusId)
                    const tkProj = projectById.get(tk.projectId)
                    const ident = `${tkProj?.key ?? 'TASK'}-${tk.number}`
                    const rt = getTaskRuntime(tk, runtime)
                    return h('button', {
                      key: tk.id,
                      type: 'button',
                      className: 'tbp-rd-run-row',
                      onClick: () => onSelectTask(tk.id),
                    },
                    h(StageIcon, { category: st?.category ?? 'unstarted', color: st?.color, size: 13 }),
                    h('span', { className: 'tbp-card-id' }, ident),
                    h('span', { className: 'tbp-rd-run-title' }, tk.title),
                    h(RuntimeBadge, { rt }),
                    h('span', { className: 'tbp-rd-run-time' }, formatRelativeDays(tk.createdAt, t, tf, now)))
                  })))))
      }

      const RoutineCard = memo(function RoutineCard({
        routine,
        project,
        labels,
        activeTasks,
        stageById,
        projectById,
        runtime,
        now,
        selected,
        pinBusy,
        onSelect,
        onSelectTask,
        onRun,
        onQuickAddToBoard,
        onEdit,
        onDuplicate,
        onTogglePin,
        onDelete,
      }) {
        const freshness = getRoutineFreshness(routine, now)
        const snippet = extractRoutineSnippet(routine.description)
        const hasMeta = labels.length > 0 || Boolean(routine.useWorktree) || Boolean(routine.modelSelection?.model)
        const activeTk = activeTasks[0] ?? null
        const activeSt = activeTk ? stageById.get(activeTk.statusId) : null
        const activeProj = activeTk ? projectById.get(activeTk.projectId) : null
        const activeIdent = activeTk ? `${activeProj?.key ?? 'TASK'}-${activeTk.number}` : ''
        const activeRt = activeTk ? getTaskRuntime(activeTk, runtime) : null

        const cadenceBadge = (() => {
          if (freshness.state === 'on_demand') return null
          if (freshness.state === 'due') {
            const label = freshness.daysSince === null
              ? t('routineDueNow')
              : (freshness.overdueDays > 0
                ? tf('routineOverdueDays', { n: freshness.overdueDays })
                : tf('routineDueSince', { n: freshness.daysSince }))
            return wrapTip(formatCadenceLabel(routine.cadenceDays, t, tf), h('span', {
              className: 'tbp-rc-cadence',
              'data-state': 'due',
            }, h(IconAlarmClockOutlineRegular, { size: 11 }), h('span', null, label)), 'top')
          }
          return wrapTip(tf('routineNextDueIn', { n: freshness.nextInDays }), h('span', {
            className: 'tbp-rc-cadence',
            'data-state': 'fresh',
          }, h(IconAlarmClockOutlineRegular, { size: 11 }), h('span', null, formatCadenceShort(routine.cadenceDays, t, tf))), 'top')
        })()

        const runCount = Number.isInteger(routine.runCount) && routine.runCount >= 0 ? routine.runCount : 0
        const recencyText = routine.lastRunAt
          ? (runCount <= 1
            ? tf('routineLastRunSummaryOne', { ago: formatRelativeDays(routine.lastRunAt, t, tf, now) })
            : tf('routineLastRunSummaryMany', { ago: formatRelativeDays(routine.lastRunAt, t, tf, now), n: runCount }))
          : (runCount > 0
            ? (runCount === 1 ? t('routineRunsOne') : tf('routineRunsMany', { n: runCount }))
            : t('routineNeverRun'))

        const menuItems = [
          { key: 'run', label: t('routineRunAction'), icon: h(IconPlayOutlineRegular, { size: 13 }), onSelect: () => onRun(routine) },
          { key: 'board', label: t('routineAddBoardAction'), icon: h(IconPlusOutlineRegular, { size: 13 }), onSelect: () => onQuickAddToBoard(routine) },
          { key: 'edit', label: t('edit'), icon: h(IconEditOutlineRegular, { size: 13 }), onSelect: () => onEdit(routine) },
          {
            key: 'pin',
            label: t(routine.pinned ? 'routineUnpinAction' : 'routinePinAction'),
            icon: h(routine.pinned ? IconPinFillRegular : IconPinOutlineRegular, { size: 13 }),
            onSelect: () => onTogglePin(routine),
          },
          { key: 'duplicate', label: t('routineDuplicateAction'), icon: h(IconCopyOutlineRegular, { size: 13 }), onSelect: () => onDuplicate(routine) },
          '-',
          { key: 'delete', label: t('delete'), icon: h(IconTrashOutlineRegular, { size: 13 }), danger: true, onSelect: () => onDelete(routine) },
        ]

        const cardCls = [
          'tbp-routine-card',
          selected ? 'is-selected' : '',
          freshness.state === 'due' ? 'is-due' : '',
        ].filter(Boolean).join(' ')

        return h('article', {
          className: cardCls,
          'data-routine-id': routine.id,
          onClick: () => onSelect(routine.id),
        },
        h('div', { className: 'tbp-rc-top' },
          h('div', { className: 'tbp-rc-top-l' },
            h('span', { className: 'tbp-rc-scope' },
              project
                ? h(React.Fragment, null,
                  h('span', { className: 'tbp-dot', style: { background: project.color } }),
                  h('span', { className: 'tbp-rc-scope-name' }, displayProjectName(project.name)),
                  h('span', { className: 'tbp-proj-key' }, project.key))
                : h(React.Fragment, null,
                  h('span', { className: 'tbp-dot is-global' }),
                  h('span', { className: 'tbp-rc-scope-name' }, t('routineScopeGlobalShort')))),
            routine.priority && routine.priority !== 'none'
              ? wrapTip(t(`prio_${routine.priority}`), h('span', { className: 'tbp-rc-prio' },
                h(PriorityIcon, { priority: routine.priority, size: 12 })), 'top')
              : null,
            cadenceBadge),
          h('div', { className: 'tbp-rc-top-r' },
            wrapTip(t(routine.pinned ? 'routineUnpinAction' : 'routinePinAction'), h('button', {
              type: 'button',
              className: `tbp-inline-trigger tbp-rc-pin${routine.pinned ? ' is-pinned' : ''}`,
              disabled: pinBusy,
              'aria-pressed': Boolean(routine.pinned),
              'aria-label': t(routine.pinned ? 'routineUnpinAction' : 'routinePinAction'),
              onClick: e => { e.stopPropagation(); onTogglePin(routine) },
            }, h(routine.pinned ? IconPinFillRegular : IconPinOutlineRegular, { size: 13 })), 'top'),
            h(PortalMenu, {
              align: 'end',
              items: menuItems,
              trigger: ({ toggle }) => h('button', {
                type: 'button',
                className: 'tbp-inline-trigger',
                'aria-label': t('specMoreActions'),
                onClick: toggle,
              }, h(IconEllipsisOutlineRegular, { size: 13 })),
            }))),
        h('button', {
          type: 'button',
          className: 'tbp-rc-body-btn',
          onClick: e => { e.stopPropagation(); onSelect(routine.id) },
        },
        h('span', { className: 'tbp-rc-title' }, routine.title),
        snippet ? h('span', { className: 'tbp-rc-snippet' }, snippet) : null),
        hasMeta ? h('div', { className: 'tbp-rc-meta' },
          labels.slice(0, 3).map(lbl => h('span', {
            key: lbl.id,
            className: 'tbp-label-pill',
            style: { '--lbl-c': lbl.color },
          }, h('span', { className: 'tbp-label-dot' }), lbl.name)),
          labels.length > 3 ? h('span', { className: 'tbp-rc-pill' }, `+${labels.length - 3}`) : null,
          routine.useWorktree ? h('span', { className: 'tbp-rc-pill' },
            h(IconBranchOutlineRegular, { size: 11 }), t('routineFieldWorktree')) : null,
          routine.modelSelection?.model ? h('span', { className: 'tbp-rc-pill is-mono' }, routine.modelSelection.model) : null) : null,
        h('div', { className: 'tbp-rc-foot' },
          h('div', { className: 'tbp-rc-foot-l' },
            activeTk
              ? h('button', {
                type: 'button',
                className: 'tbp-rc-active-chip',
                onClick: e => { e.stopPropagation(); onSelectTask(activeTk.id) },
              },
              h(StageIcon, { category: activeSt?.category ?? 'started', color: activeSt?.color, size: 12 }),
              h('span', { className: 'tbp-card-id' }, activeIdent),
              h(RuntimeBadge, { rt: activeRt }),
              activeTasks.length > 1 ? h('span', { className: 'tbp-rc-active-more' }, `+${activeTasks.length - 1}`) : null)
              : h('span', { className: 'tbp-rc-recency' }, recencyText)),
          h(Button, {
            size: 'sm',
            variant: freshness.state === 'due' ? 'primary' : 'outline',
            icon: h(IconPlayOutlineRegular, { size: 12 }),
            onClick: e => { e.stopPropagation(); onRun(routine) },
          }, t('routineRunBtn'))))
      })

      function RoutinesView({
        routines,
        scopedRoutines,
        filteredRoutines,
        routineTasksMap,
        projectById,
        labelById,
        stageById,
        runtime,
        now,
        projectFilter,
        routineFilter,
        onChangeRoutineFilter,
        projectOnlyRoutines,
        onToggleProjectOnly,
        selectedRoutineId,
        pinBusyId,
        addingStarterKey,
        onSelectRoutine,
        onSelectTask,
        onRunRoutine,
        onQuickAddToBoard,
        onCreateRoutine,
        onQuickCreateStarter,
        onEditRoutine,
        onDuplicateRoutine,
        onTogglePin,
        onDeleteRoutine,
        onClearFilters,
      }) {
        const starters = STARTER_ROUTINES[activeLang()] ?? STARTER_ROUTINES.en
        const counts = React.useMemo(() => {
          let due = 0
          let active = 0
          let pinned = 0
          for (const r of scopedRoutines) {
            if (getRoutineFreshness(r, now).state === 'due') due += 1
            if ((routineTasksMap.get(r.id)?.active?.length ?? 0) > 0) active += 1
            if (r.pinned) pinned += 1
          }
          return { total: scopedRoutines.length, due, active, pinned }
        }, [scopedRoutines, routineTasksMap, now])

        if (routines.length === 0) {
          return h('div', { className: 'tbp-routines' },
            h('section', { className: 'tbp-routines-hero' },
              h('div', { className: 'tbp-routines-hero-ico', 'aria-hidden': true },
                h(IconQueueOutlineRegular, { size: 24 })),
              h('h2', { className: 'tbp-routines-hero-title' }, t('routineEmptyTitle')),
              h('p', { className: 'tbp-routines-hero-hint' }, t('routineEmptyHint')),
              h(Button, {
                variant: 'primary',
                icon: h(IconPlusOutlineRegular, { size: 13 }),
                onClick: () => onCreateRoutine(null),
              }, t('newRoutine'))),
            h('section', { className: 'tbp-starter-sec' },
              h('h3', { className: 'tbp-starter-heading' }, t('routineStarterHeading')),
              h('div', { className: 'tbp-starter-grid' },
                starters.map(st => {
                  const isAdding = addingStarterKey === st.key
                  return h('div', { key: st.key, className: 'tbp-starter-card' },
                    h('div', { className: 'tbp-starter-top' },
                      h('span', { className: 'tbp-rc-cadence', 'data-state': 'fresh' },
                        h(IconAlarmClockOutlineRegular, { size: 11 }),
                        h('span', null, formatCadenceShort(st.cadenceDays, t, tf))),
                      h(PriorityIcon, { priority: st.priority, size: 12 })),
                    h('button', {
                      type: 'button',
                      className: 'tbp-starter-body-btn',
                      onClick: () => onCreateRoutine({
                        title: st.title,
                        description: st.description,
                        cadenceDays: st.cadenceDays,
                        priority: st.priority,
                      }),
                    },
                    h('span', { className: 'tbp-rc-title' }, st.title),
                    h('span', { className: 'tbp-rc-snippet' }, st.description)),
                    h('div', { className: 'tbp-starter-foot' },
                      h(Button, {
                        size: 'sm',
                        variant: 'ghost',
                        disabled: Boolean(addingStarterKey),
                        onClick: () => onCreateRoutine({
                          title: st.title,
                          description: st.description,
                          cadenceDays: st.cadenceDays,
                          priority: st.priority,
                        }),
                      }, t('routineStarterCustomize')),
                      h(Button, {
                        size: 'sm',
                        variant: 'outline',
                        disabled: Boolean(addingStarterKey),
                        icon: h(IconPlusOutlineRegular, { size: 12 }),
                        onClick: () => onQuickCreateStarter(st),
                      }, isAdding ? t('saving') : t('routineStarterAdd'))))
                }))))
        }

        const showStrip = counts.due > 0 || counts.active > 0 || counts.pinned > 0 || projectFilter !== 'all'

        return h('div', { className: 'tbp-routines' },
          showStrip ? h('div', { className: 'tbp-routines-strip' },
            h('div', { className: 'tbp-routines-strip-l', role: 'group', 'aria-label': t('filters') },
              h(FilterChip, {
                active: routineFilter === 'all',
                onClick: () => onChangeRoutineFilter('all'),
              }, t('routineFilterAll'), h('span', { className: 'tbp-strip-cnt' }, counts.total)),
              counts.due > 0 ? h(FilterChip, {
                active: routineFilter === 'due',
                onClick: () => onChangeRoutineFilter(routineFilter === 'due' ? 'all' : 'due'),
              },
              h('span', { className: 'tbp-routine-due-dot', 'aria-hidden': true }),
              t('routineFilterDue'),
              h('span', { className: 'tbp-strip-cnt' }, counts.due)) : null,
              counts.active > 0 ? h(FilterChip, {
                active: routineFilter === 'active',
                onClick: () => onChangeRoutineFilter(routineFilter === 'active' ? 'all' : 'active'),
              }, t('routineFilterActive'), h('span', { className: 'tbp-strip-cnt' }, counts.active)) : null,
              counts.pinned > 0 ? h(FilterChip, {
                active: routineFilter === 'pinned',
                onClick: () => onChangeRoutineFilter(routineFilter === 'pinned' ? 'all' : 'pinned'),
              }, t('routineFilterPinned'), h('span', { className: 'tbp-strip-cnt' }, counts.pinned)) : null),
            projectFilter !== 'all' ? h(FilterChip, {
              className: 'tbp-routines-proj-only',
              active: projectOnlyRoutines,
              onClick: onToggleProjectOnly,
            }, t('routineProjectOnly')) : null) : null,
          filteredRoutines.length === 0
            ? h('div', { className: 'tbp-empty-state' },
              h(IconQueueOutlineRegular, { size: 24 }),
              h('p', { style: { fontWeight: 500, color: 'var(--tbp-t2)' } }, t('routineNoMatches')),
              h(Button, { size: 'sm', variant: 'outline', onClick: onClearFilters }, t('clearFilters')))
            : (() => {
              const renderRoutineCard = r => {
                const proj = r.projectId ? projectById.get(r.projectId) ?? null : null
                const lbls = (Array.isArray(r.labelIds) ? r.labelIds : [])
                  .map(id => labelById.get(id))
                  .filter(Boolean)
                const activeList = routineTasksMap.get(r.id)?.active ?? []
                return h(RoutineCard, {
                  key: r.id,
                  routine: r,
                  project: proj,
                  labels: lbls,
                  activeTasks: activeList,
                  stageById,
                  projectById,
                  runtime,
                  now,
                  selected: selectedRoutineId === r.id,
                  pinBusy: pinBusyId === r.id,
                  onSelect: onSelectRoutine,
                  onSelectTask,
                  onRun: onRunRoutine,
                  onQuickAddToBoard,
                  onEdit: onEditRoutine,
                  onDuplicate: onDuplicateRoutine,
                  onTogglePin,
                  onDelete: onDeleteRoutine,
                })
              }
              if (useVirtualizer && filteredRoutines.length > VIRTUAL_ROUTINE_THRESHOLD) {
                return h(VirtualRoutineGrid, { items: filteredRoutines, renderCard: renderRoutineCard })
              }
              return h('div', { className: 'tbp-routine-grid' }, filteredRoutines.map(renderRoutineCard))
            })())
      }

      function BoardPage(props) {
        const { SessionProvider, renderSlot } = props ?? {}
        const canEmbedChat = Boolean(SessionProvider && typeof renderSlot === 'function' && typeof retainSession === 'function')
        useLocale()

        const snap = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
        const state = snap?.state ?? null
        const runtime = snap?.runtime ?? {}
        const capabilities = snap?.capabilities ?? {}
        const selectedTaskId = snap?.selectedTaskId ?? null
        const pendingTaskRef = snap?.pendingTaskRef ?? null
        const navTarget = snap?.navTarget ?? null
        const navSeq = snap?.navSeq ?? 0
        const lastHandledNavSeqRef = React.useRef(0)

        React.useEffect(() => {
          void store.refresh?.({ force: false })
        }, [])

        const initialPrefs = React.useMemo(() => readPrefs(), [])
        const [projectFilter, setProjectFilter] = React.useState(initialPrefs.projectFilter ?? 'all')
        const [layout, setLayout] = React.useState(VALID_LAYOUTS.includes(initialPrefs.layout) ? initialPrefs.layout : 'board')
        const [groupBy, setGroupBy] = React.useState(['stage', 'priority', 'project', 'label'].includes(initialPrefs.groupBy) ? initialPrefs.groupBy : 'stage')
        const [subGroupBy, setSubGroupBy] = React.useState(['none', 'project', 'priority'].includes(initialPrefs.subGroupBy) ? initialPrefs.subGroupBy : 'none')
        const [sortBy, setSortBy] = React.useState(['manual', 'priority', 'due', 'updated'].includes(initialPrefs.sortBy) ? initialPrefs.sortBy : 'manual')
        const [routineSort, setRoutineSort] = React.useState(VALID_ROUTINE_SORTS.includes(initialPrefs.routineSort) ? initialPrefs.routineSort : 'smart')
        const [routineFilter, setRoutineFilter] = React.useState('all')
        const [projectOnlyRoutines, setProjectOnlyRoutines] = React.useState(false)
        const [selectedRoutineId, setSelectedRoutineId] = React.useState(null)
        const [routineFormState, setRoutineFormState] = React.useState(null)
        const [runRoutineTarget, setRunRoutineTarget] = React.useState(null)
        const [deleteRoutineTarget, setDeleteRoutineTarget] = React.useState(null)
        const [pinBusyId, setPinBusyId] = React.useState(null)
        const [addingStarterKey, setAddingStarterKey] = React.useState(null)
        const [showClosed, setShowClosed] = React.useState(initialPrefs.showClosed !== false)
        const [compact, setCompact] = React.useState(initialPrefs.compact === true)
        const [expandAllSubtasks, setExpandAllSubtasks] = React.useState(initialPrefs.expandAllSubtasks === true)
        const [expandedParents, setExpandedParents] = React.useState(() => new Set())
        const [collapsedParents, setCollapsedParents] = React.useState(() => new Set())
        const [expandedLimits, setExpandedLimits] = React.useState(() => ({}))
        const [listDelSubId, setListDelSubId] = React.useState(null)
        const [search, setSearch] = React.useState('')
        const [attentionOnly, setAttentionOnly] = React.useState(false)
        const [stageFilters, setStageFilters] = React.useState([])
        const [priorityFilter, setPriorityFilter] = React.useState('all')
        const [labelFilters, setLabelFilters] = React.useState([])
        const [filterBarOpen, setFilterBarOpen] = React.useState(false)
        const [mobileToolsOpen, setMobileToolsOpen] = React.useState(false)
        const [collapsedCols, setCollapsedCols] = React.useState(() => new Set(Array.isArray(initialPrefs.collapsedCols) ? initialPrefs.collapsedCols : []))
        const [expandedDefaults, setExpandedDefaults] = React.useState(() => new Set())
        const [collapsedLanes, setCollapsedLanes] = React.useState(() => new Set())
        const [collapsedListGroups, setCollapsedListGroups] = React.useState(() => new Set())
        const [expandedListDefaults, setExpandedListDefaults] = React.useState(() => new Set())
        const [mobileColKey, setMobileColKey] = React.useState(null)
        const [drawerMode, setDrawerMode] = React.useState('details')
        const [detailSurface, setDetailSurface] = React.useState(initialPrefs.detailSurface === 'drawer' ? 'drawer' : 'full')
        const [specView, setSpecView] = React.useState(null)
        const [lightbox, setLightbox] = React.useState(null)
        const specDirtyRef = React.useRef(false)
        const specNonceRef = React.useRef(0)
        const specLeaveRef = React.useRef(null)
        const [activeSessionByTask, setActiveSessionByTask] = React.useState({})
        const [focusDetailsOpen, setFocusDetailsOpen] = React.useState(false)
        const [focusQueueMobileMode, setFocusQueueMobileMode] = React.useState(false)
        const isMobileFocus = useMediaQuery('(max-width: 768px)', false)

        const [quickAddColKey, setQuickAddColKey] = React.useState(null)
        const [quickAddTitle, setQuickAddTitle] = React.useState('')
        const [quickAddBusy, setQuickAddBusy] = React.useState(false)

        const [focusedTaskId, setFocusedTaskId] = React.useState(null)
        const [newTaskInitial, setNewTaskInitial] = React.useState(null)
        const [startChatReq, setStartChatReq] = React.useState(null)
        const [newProjectOpen, setNewProjectOpen] = React.useState(false)
        const [manageOpen, setManageOpen] = React.useState(false)
        const [stageFormState, setStageFormState] = React.useState(null)
        const [deleteStageState, setDeleteStageState] = React.useState(null)
        const [deleteTaskTarget, setDeleteTaskTarget] = React.useState(null)
        const [pendingDrop, setPendingDrop] = React.useState(null)
        const [dropBusy, setDropBusy] = React.useState(false)
        const [pendingForceComplete, setPendingForceComplete] = React.useState(null)
        const [forceCompleteBusy, setForceCompleteBusy] = React.useState(false)
        const [ctxMenu, setCtxMenu] = React.useState(null)
        const [palette, setPalette] = React.useState(null)
        const [toast, setToast] = React.useState(null)

        const [draggingId, setDraggingId] = React.useState(null)
        const [dropTarget, setDropTarget] = React.useState(null)
        const ctxMenuSeqRef = React.useRef(0)
        const dragMetaRef = React.useRef(null)
        const pendingScrollIdRef = React.useRef(null)
        const rootRef = React.useRef(null)
        const searchRef = React.useRef(null)

        const showToast = React.useCallback((text, tone = 'ok') => {
          setToast({ text, tone, id: Date.now() })
        }, [])

        React.useEffect(() => {
          writePrefs({
            projectFilter,
            layout,
            groupBy,
            subGroupBy,
            sortBy,
            routineSort,
            showClosed,
            compact,
            expandAllSubtasks,
            detailSurface,
            collapsedCols: [...collapsedCols],
          })
        }, [projectFilter, layout, groupBy, subGroupBy, sortBy, routineSort, showClosed, compact, expandAllSubtasks, detailSurface, collapsedCols])

        React.useEffect(() => {
          setExpandedLimits({})
        }, [projectFilter, layout, groupBy, subGroupBy, sortBy])

        React.useEffect(() => {
          if (selectedTaskId) setSelectedRoutineId(null)
        }, [selectedTaskId])

        React.useEffect(() => {
          if (projectFilter === 'all' && projectOnlyRoutines) setProjectOnlyRoutines(false)
        }, [projectFilter, projectOnlyRoutines])

        React.useEffect(() => {
          if (state && projectFilter !== 'all' && !state.projects.some(p => p.id === projectFilter)) {
            setProjectFilter('all')
          }
        }, [state, projectFilter])

        React.useEffect(() => {
          if ((groupBy === 'project' && subGroupBy === 'project') || (groupBy === 'priority' && subGroupBy === 'priority')) {
            setSubGroupBy('none')
          }
        }, [groupBy, subGroupBy])

        React.useEffect(() => {
          if (!state || labelFilters.length === 0) return
          const valid = new Set(labelsForProject(state, projectFilter).map(l => l.id))
          setLabelFilters(prev => (prev.every(id => valid.has(id)) ? prev : prev.filter(id => valid.has(id))))
        }, [state, projectFilter, labelFilters.length])

        React.useEffect(() => {
          if (!focusedTaskId || !rootRef.current) return
          const el = rootRef.current.querySelector(`[data-task-id="${focusedTaskId}"]`)
          if (el) el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
        }, [focusedTaskId])

        React.useEffect(() => {
          const targetId = pendingScrollIdRef.current
          if (!targetId || !rootRef.current) return
          const el = rootRef.current.querySelector(`[data-task-id="${targetId}"]`)
          if (el) {
            pendingScrollIdRef.current = null
            el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
          }
        }, [expandedLimits, collapsedCols, expandedDefaults, collapsedListGroups, expandedListDefaults, collapsedLanes])

        const stageById = React.useMemo(() => new Map((state?.stages ?? []).map(s => [s.id, s])), [state])
        const projectById = React.useMemo(() => new Map((state?.projects ?? []).map(p => [p.id, p])), [state])
        const labelById = React.useMemo(() => new Map((state?.labels ?? []).map(l => [l.id, l])), [state])
        const tasksById = React.useMemo(() => new Map((state?.tasks ?? []).map(tk => [tk.id, tk])), [state])
        const routines = React.useMemo(() => (Array.isArray(state?.routines) ? state.routines : []), [state])
        const routinesById = React.useMemo(() => new Map(routines.map(r => [r.id, r])), [routines])
        const routinesNow = React.useMemo(() => Date.now(), [state, layout, selectedRoutineId])

        const routineTasksMap = React.useMemo(() => {
          const map = new Map()
          for (const tk of state?.tasks ?? []) {
            if (!tk.routineId) continue
            let entry = map.get(tk.routineId)
            if (!entry) {
              entry = { all: [], active: [] }
              map.set(tk.routineId, entry)
            }
            entry.all.push(tk)
            const st = stageById.get(tk.statusId)
            if (!st || !isClosedCategory(st.category)) entry.active.push(tk)
          }
          for (const entry of map.values()) {
            entry.all.sort((a, b) => (b.createdAt - a.createdAt) || (b.number - a.number))
            entry.active.sort((a, b) => {
              const rankDiff = runtimeRankOf(getTaskRuntime(b, runtime)) - runtimeRankOf(getTaskRuntime(a, runtime))
              if (rankDiff !== 0) return rankDiff
              return (b.createdAt - a.createdAt) || (b.number - a.number)
            })
          }
          return map
        }, [state, stageById, runtime])

        const dueRoutineCount = React.useMemo(() => {
          let count = 0
          for (const r of routines) {
            if (projectFilter !== 'all' && r.projectId !== null && r.projectId !== projectFilter) continue
            if (getRoutineFreshness(r, routinesNow).state === 'due') count += 1
          }
          return count
        }, [routines, projectFilter, routinesNow])

        const scopedRoutines = React.useMemo(() => {
          return routines.filter(r => {
            if (projectFilter === 'all') return true
            if (projectOnlyRoutines) return r.projectId === projectFilter
            return r.projectId === projectFilter || r.projectId === null
          })
        }, [routines, projectFilter, projectOnlyRoutines])

        const effectiveRoutineFilter = React.useMemo(() => {
          if (routineFilter === 'all') return 'all'
          for (const r of scopedRoutines) {
            if (routineFilter === 'due' && getRoutineFreshness(r, routinesNow).state === 'due') return 'due'
            if (routineFilter === 'active' && (routineTasksMap.get(r.id)?.active?.length ?? 0) > 0) return 'active'
            if (routineFilter === 'pinned' && r.pinned) return 'pinned'
          }
          return 'all'
        }, [routineFilter, scopedRoutines, routineTasksMap, routinesNow])

        const filteredRoutines = React.useMemo(() => {
          const q = search.trim().toLowerCase()
          const matched = scopedRoutines.filter(r => {
            if (effectiveRoutineFilter === 'due' && getRoutineFreshness(r, routinesNow).state !== 'due') return false
            if (effectiveRoutineFilter === 'active' && (routineTasksMap.get(r.id)?.active?.length ?? 0) === 0) return false
            if (effectiveRoutineFilter === 'pinned' && !r.pinned) return false
            if (q) {
              const proj = r.projectId ? projectById.get(r.projectId) : null
              const hitTitle = String(r.title ?? '').toLowerCase().includes(q)
              const hitDesc = String(r.description ?? '').toLowerCase().includes(q)
              const hitProj = proj
                ? (proj.name.toLowerCase().includes(q) || displayProjectName(proj.name).toLowerCase().includes(q) || proj.key.toLowerCase().includes(q))
                : (t('routineScopeGlobalShort').toLowerCase().includes(q) || t('routineScopeGlobal').toLowerCase().includes(q))
              const hitLabel = Array.isArray(r.labelIds) && r.labelIds.some(id => labelById.get(id)?.name?.toLowerCase().includes(q))
              const hitModel = String(r.modelSelection?.model ?? '').toLowerCase().includes(q)
              if (!hitTitle && !hitDesc && !hitProj && !hitLabel && !hitModel) return false
            }
            return true
          })
          return matched.toSorted((a, b) => {
            if (routineSort === 'overdue') {
              const diff = (a.lastRunAt ?? 0) - (b.lastRunAt ?? 0)
              if (diff !== 0) return diff
              const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)
              if (pinDiff !== 0) return pinDiff
              return String(a.title ?? '').localeCompare(String(b.title ?? ''), langTag())
            }
            if (routineSort === 'recent') {
              const diff = (b.lastRunAt ?? -1) - (a.lastRunAt ?? -1)
              if (diff !== 0) return diff
              return (b.updatedAt - a.updatedAt) || String(a.title ?? '').localeCompare(String(b.title ?? ''), langTag())
            }
            if (routineSort === 'title') {
              return String(a.title ?? '').localeCompare(String(b.title ?? ''), langTag())
            }
            const pinDiff = (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0)
            if (pinDiff !== 0) return pinDiff
            const aDue = getRoutineFreshness(a, routinesNow).state === 'due' ? 1 : 0
            const bDue = getRoutineFreshness(b, routinesNow).state === 'due' ? 1 : 0
            if (aDue !== bDue) return bDue - aDue
            if (aDue === 1 && bDue === 1) {
              const runDiff = (a.lastRunAt ?? 0) - (b.lastRunAt ?? 0)
              if (runDiff !== 0) return runDiff
            }
            const aAct = (routineTasksMap.get(a.id)?.active?.length ?? 0) > 0 ? 1 : 0
            const bAct = (routineTasksMap.get(b.id)?.active?.length ?? 0) > 0 ? 1 : 0
            if (aAct !== bAct) return bAct - aAct
            return ((a.position ?? 0) - (b.position ?? 0)) || (a.createdAt - b.createdAt)
          })
        }, [scopedRoutines, effectiveRoutineFilter, search, routineSort, routineTasksMap, projectById, labelById, routinesNow])

        const subtasksByParent = React.useMemo(() => {
          const map = new Map()
          for (const tk of state?.tasks ?? []) {
            if (!tk.parentTaskId) continue
            let list = map.get(tk.parentTaskId)
            if (!list) {
              list = []
              map.set(tk.parentTaskId, list)
            }
            list.push(tk)
          }
          for (const [pid, list] of map.entries()) {
            map.set(pid, list.toSorted((a, b) => (a.position - b.position) || (a.createdAt - b.createdAt)))
          }
          return map
        }, [state])

        const subtasksCount = React.useMemo(() => {
          const map = new Map()
          for (const tk of state?.tasks ?? []) {
            if (!tk.parentTaskId) continue
            const st = stageById.get(tk.statusId)
            if (st?.category === 'cancelled') continue
            const entry = map.get(tk.parentTaskId) ?? { total: 0, done: 0 }
            entry.total += 1
            if (st?.category === 'completed') entry.done += 1
            map.set(tk.parentTaskId, entry)
          }
          return map
        }, [state, stageById])

        const projectStagesCache = React.useMemo(() => {
          const map = new Map()
          if (!state) return map
          for (const p of state.projects) map.set(p.id, stagesForProject(state, p.id))
          return map
        }, [state])

        const availFilterStages = React.useMemo(() => {
          if (!state) return []
          if (projectFilter !== 'all') {
            return stagesForProject(state, projectFilter).filter(s => showClosed || !isClosedCategory(s.category))
          }
          const byKey = new Map()
          for (const s of sortStages(state.stages.filter(item => item.projectId === null))) {
            if (!showClosed && isClosedCategory(s.category)) continue
            byKey.set(stageKeyOf(s), s)
          }
          for (const s of state.stages) {
            if (s.projectId === null) continue
            if (!showClosed && isClosedCategory(s.category)) continue
            const sk = stageKeyOf(s)
            if (!byKey.has(sk)) byKey.set(sk, s)
          }
          return sortStages([...byKey.values()])
        }, [state, projectFilter, showClosed])

        const waitingStageKeys = React.useMemo(
          () => availFilterStages.filter(s => isWaitingStage(s)).map(s => stageKeyOf(s)),
          [availFilterStages],
        )

        const waitingStageColor = React.useMemo(
          () => availFilterStages.find(s => isWaitingStage(s))?.color || '#ea580c',
          [availFilterStages],
        )

        const waitingCount = React.useMemo(() => {
          if (!state) return 0
          let count = 0
          for (const tk of state.tasks) {
            if (projectFilter !== 'all' && tk.projectId !== projectFilter) continue
            const st = stageById.get(tk.statusId)
            if (st && isWaitingStage(st)) count += 1
          }
          return count
        }, [state, projectFilter, stageById])

        const waitingOnlyActive = waitingStageKeys.length > 0
          && stageFilters.length === waitingStageKeys.length
          && waitingStageKeys.every(k => stageFilters.includes(k))

        React.useEffect(() => {
          if (!state || stageFilters.length === 0) return
          const valid = new Set(availFilterStages.map(s => stageKeyOf(s)))
          setStageFilters(prev => (prev.every(k => valid.has(k)) ? prev : prev.filter(k => valid.has(k))))
        }, [state, availFilterStages, stageFilters.length])

        const attentionCount = React.useMemo(() => {
          if (!state) return 0
          let count = 0
          for (const tk of state.tasks) {
            if (projectFilter !== 'all' && tk.projectId !== projectFilter) continue
            const st = stageById.get(tk.statusId)
            if (st && isClosedCategory(st.category)) continue
            const rt = getTaskRuntime(tk, runtime)
            if (rt.state === 'needs_attention' || rt.state === 'ready') count += 1
          }
          return count
        }, [state, projectFilter, stageById, runtime])

        const sortTaskList = React.useCallback(list => {
          return list.toSorted((a, b) => {
            if (sortBy === 'priority') {
              const diff = (PRIORITY_SCORE[a.priority] ?? 4) - (PRIORITY_SCORE[b.priority] ?? 4)
              if (diff !== 0) return diff
            } else if (sortBy === 'due') {
              const da = a.dueAt || '9999-99-99'
              const db = b.dueAt || '9999-99-99'
              if (da !== db) return da.localeCompare(db)
            } else if (sortBy === 'updated') {
              if (a.updatedAt !== b.updatedAt) return b.updatedAt - a.updatedAt
            }
            return (a.position - b.position) || (a.createdAt - b.createdAt)
          })
        }, [sortBy])

        const visibleView = React.useMemo(() => {
          if (!state) return { tasks: [], autoExpanded: new Set() }
          const q = search.trim().toLowerCase()
          const hasFacetFilter = Boolean(q || attentionOnly || stageFilters.length > 0 || priorityFilter !== 'all' || labelFilters.length > 0)
          const passesScope = tk => {
            if (projectFilter !== 'all' && tk.projectId !== projectFilter) return false
            const st = stageById.get(tk.statusId)
            if (!showClosed && st && isClosedCategory(st.category)) return false
            return true
          }
          const matchesTask = tk => {
            if (!passesScope(tk)) return false
            if (stageFilters.length > 0) {
              const st = stageById.get(tk.statusId)
              if (!st || !stageFilters.includes(stageKeyOf(st))) return false
            }
            if (priorityFilter !== 'all' && tk.priority !== priorityFilter) return false
            if (labelFilters.length > 0 && !labelFilters.every(id => tk.labelIds.includes(id))) return false
            if (attentionOnly) {
              const rt = getTaskRuntime(tk, runtime)
              if (rt.state !== 'needs_attention' && rt.state !== 'ready') return false
            }
            if (q) {
              const proj = projectById.get(tk.projectId)
              const ident = `${proj?.key ?? 'TASK'}-${tk.number}`.toLowerCase()
              const hitTitle = tk.title.toLowerCase().includes(q)
              const hitDesc = tk.description.toLowerCase().includes(q)
              const hitId = ident.includes(q)
              const hitProj = proj && (proj.name.toLowerCase().includes(q) || displayProjectName(proj.name).toLowerCase().includes(q) || proj.key.toLowerCase().includes(q))
              const hitLabel = tk.labelIds.some(id => labelById.get(id)?.name?.toLowerCase().includes(q))
              if (!hitTitle && !hitDesc && !hitId && !hitProj && !hitLabel) return false
            }
            return true
          }
          const includedIds = new Set()
          const autoExpanded = new Set()
          for (const tk of state.tasks) {
            if (!matchesTask(tk)) continue
            if (!tk.parentTaskId || !tasksById.has(tk.parentTaskId)) {
              includedIds.add(tk.id)
              continue
            }
            const chain = []
            let cur = tasksById.get(tk.parentTaskId)
            let scopeBroken = false
            const seen = new Set([tk.id])
            while (cur && !seen.has(cur.id)) {
              seen.add(cur.id)
              if (!passesScope(cur)) {
                scopeBroken = true
                break
              }
              chain.push(cur)
              cur = cur.parentTaskId ? tasksById.get(cur.parentTaskId) ?? null : null
            }
            if (scopeBroken || chain.length === 0) {
              includedIds.add(tk.id)
            } else {
              const root = chain[chain.length - 1]
              includedIds.add(root.id)
              if (hasFacetFilter) {
                for (const ancestor of chain) autoExpanded.add(ancestor.id)
              }
            }
          }
          const topList = state.tasks.filter(tk => includedIds.has(tk.id))
          return { tasks: sortTaskList(topList), autoExpanded }
        }, [state, projectFilter, showClosed, stageFilters, priorityFilter, labelFilters, attentionOnly, search, stageById, projectById, labelById, tasksById, runtime, sortTaskList])

        const visibleTasks = visibleView.tasks
        const autoExpandedParents = visibleView.autoExpanded

        const isParentExpanded = React.useCallback(taskId => {
          if (expandAllSubtasks || autoExpandedParents.has(taskId)) return !collapsedParents.has(taskId)
          return expandedParents.has(taskId)
        }, [expandAllSubtasks, autoExpandedParents, collapsedParents, expandedParents])

        const toggleParentExpand = React.useCallback(taskId => {
          if (expandAllSubtasks || autoExpandedParents.has(taskId)) {
            setCollapsedParents(prev => {
              const next = new Set(prev)
              if (next.has(taskId)) next.delete(taskId)
              else next.add(taskId)
              return next
            })
            return
          }
          setExpandedParents(prev => {
            const next = new Set(prev)
            if (next.has(taskId)) next.delete(taskId)
            else next.add(taskId)
            return next
          })
        }, [expandAllSubtasks, autoExpandedParents])

        const hasActiveFacet = Boolean(search.trim() || attentionOnly || stageFilters.length > 0 || priorityFilter !== 'all' || labelFilters.length > 0)

        const columns = React.useMemo(() => {
          if (!state) return []
          const sortClosedRecent = list => list.toSorted((a, b) => (
            ((b.completedAt ?? b.updatedAt ?? 0) - (a.completedAt ?? a.updatedAt ?? 0))
            || (b.number - a.number)
          ))
          if (groupBy === 'stage') {
            if (projectFilter !== 'all') {
              const list = stagesForProject(state, projectFilter).filter(s => showClosed || !isClosedCategory(s.category))
              return list.map(s => {
                const raw = visibleTasks.filter(tk => tk.statusId === s.id)
                return {
                  key: s.id,
                  id: s.id,
                  title: displayStageName(s.name),
                  stage: s,
                  isStage: true,
                  stageIds: new Set([s.id]),
                  stageKey: stageKeyOf(s),
                  tasks: sortBy === 'manual' && isClosedCategory(s.category) ? sortClosedRecent(raw) : raw,
                }
              })
            }
            const globals = sortStages(state.stages.filter(s => s.projectId === null))
            const byKey = new Map()
            for (const s of globals) {
              if (!showClosed && isClosedCategory(s.category)) continue
              const sk = stageKeyOf(s)
              byKey.set(sk, {
                key: sk,
                id: s.id,
                title: displayStageName(s.name),
                stage: s,
                isStage: true,
                stageIds: new Set([s.id]),
                stageKey: sk,
                tasks: [],
              })
            }
            for (const s of state.stages) {
              if (s.projectId === null) continue
              if (!showClosed && isClosedCategory(s.category)) continue
              const sk = stageKeyOf(s)
              if (byKey.has(sk)) {
                byKey.get(sk).stageIds.add(s.id)
              } else {
                byKey.set(sk, {
                  key: sk,
                  id: s.id,
                  title: displayStageName(s.name),
                  stage: s,
                  isStage: true,
                  stageIds: new Set([s.id]),
                  stageKey: sk,
                  tasks: [],
                })
              }
            }
            const cols = [...byKey.values()].toSorted((a, b) => {
              const catDiff = STAGE_CATEGORIES.indexOf(a.stage.category) - STAGE_CATEGORIES.indexOf(b.stage.category)
              if (catDiff !== 0) return catDiff
              return (a.stage.position - b.stage.position) || a.title.localeCompare(b.title)
            })
            for (const tk of visibleTasks) {
              const hit = cols.find(c => c.stageIds.has(tk.statusId))
              if (hit) hit.tasks.push(tk)
            }
            if (sortBy === 'manual') {
              for (const col of cols) {
                if (isClosedCategory(col.stage.category)) col.tasks = sortClosedRecent(col.tasks)
              }
            }
            return cols
          }
          if (groupBy === 'priority') {
            return PRIORITY_ORDER.map(p => ({
              key: `prio:${p}`,
              id: p,
              title: t(`prio_${p}`),
              priority: p,
              tasks: visibleTasks.filter(tk => tk.priority === p),
            }))
          }
          if (groupBy === 'project') {
            const list = projectFilter === 'all' ? state.projects : state.projects.filter(p => p.id === projectFilter)
            return list.map(p => ({
              key: `proj:${p.id}`,
              id: p.id,
              title: displayProjectName(p.name),
              project: p,
              tasks: visibleTasks.filter(tk => tk.projectId === p.id),
            }))
          }
          const labels = labelsForProject(state, projectFilter)
          const cols = labels.map(l => ({
            key: `lbl:${l.id}`,
            id: l.id,
            title: l.name,
            label: l,
            tasks: visibleTasks.filter(tk => tk.labelIds.includes(l.id)),
          }))
          cols.push({
            key: 'lbl:__unlabeled__',
            id: '__unlabeled__',
            title: t('unlabeled'),
            label: null,
            tasks: visibleTasks.filter(tk => tk.labelIds.length === 0),
          })
          return cols
        }, [state, groupBy, projectFilter, showClosed, sortBy, visibleTasks, activeLang()])

        const lanes = React.useMemo(() => {
          if (!state || layout !== 'board' || subGroupBy === 'none') return null
          if (subGroupBy === 'project') {
            const list = projectFilter === 'all' ? state.projects : state.projects.filter(p => p.id === projectFilter)
            return list.map(p => ({
              key: p.id,
              id: p.id,
              title: displayProjectName(p.name),
              color: p.color,
              match: tk => tk.projectId === p.id,
            }))
          }
          return PRIORITY_ORDER.map(p => ({
            key: p,
            id: p,
            title: t(`prio_${p}`),
            priority: p,
            match: tk => tk.priority === p,
          }))
        }, [state, layout, subGroupBy, projectFilter, activeLang()])

        const effectiveMobileColKey = columns.some(c => c.key === mobileColKey) ? mobileColKey : (columns[0]?.key ?? null)

        const isColCollapsed = col => {
          if (collapsedCols.has(col.key)) return true
          if (col.stage?.collapsedByDefault && !expandedDefaults.has(col.key)) return true
          return false
        }

        const toggleColCollapse = col => {
          if (isColCollapsed(col)) {
            setCollapsedCols(prev => { const next = new Set(prev); next.delete(col.key); return next })
            if (col.stage?.collapsedByDefault) {
              setExpandedDefaults(prev => { const next = new Set(prev); next.add(col.key); return next })
            }
          } else {
            setCollapsedCols(prev => { const next = new Set(prev); next.add(col.key); return next })
          }
        }

        const isListGroupDefaultCollapsed = col => Boolean(
          col.stage?.collapsedByDefault
          || (col.isStage && isClosedCategory(col.stage?.category)),
        )

        const isListGroupCollapsed = col => {
          if (collapsedListGroups.has(col.key)) return true
          if (hasActiveFacet && col.tasks.length > 0) return false
          if (isListGroupDefaultCollapsed(col) && !expandedListDefaults.has(col.key)) return true
          return false
        }

        const toggleListGroupCollapse = col => {
          if (isListGroupCollapsed(col)) {
            setCollapsedListGroups(prev => { const next = new Set(prev); next.delete(col.key); return next })
            if (isListGroupDefaultCollapsed(col)) {
              setExpandedListDefaults(prev => { const next = new Set(prev); next.add(col.key); return next })
            }
          } else {
            setCollapsedListGroups(prev => { const next = new Set(prev); next.add(col.key); return next })
          }
        }

        const limitForContainer = React.useCallback((containerKey, baseLimit, total) => {
          if (hasActiveFacet) return total
          const custom = expandedLimits[containerKey]
          if (custom === Infinity) return total
          return Number.isFinite(custom) ? custom : baseLimit
        }, [hasActiveFacet, expandedLimits])

        const bumpContainerLimit = React.useCallback((containerKey, baseLimit, step, targetLimit = null) => {
          setExpandedLimits(prev => {
            const cur = prev[containerKey]
            if (targetLimit === Infinity) return cur === Infinity ? prev : { ...prev, [containerKey]: Infinity }
            const curNum = cur === Infinity ? Infinity : (Number.isFinite(cur) ? cur : baseLimit)
            const nextVal = Number.isFinite(targetLimit) ? Math.max(curNum, targetLimit) : (curNum + step)
            if (cur === nextVal) return prev
            return { ...prev, [containerKey]: nextVal }
          })
        }, [])

        const resetContainerLimit = React.useCallback(containerKey => {
          setExpandedLimits(prev => {
            if (!(containerKey in prev)) return prev
            const next = { ...prev }
            delete next[containerKey]
            return next
          })
        }, [])

        const sliceContainer = (list, containerKey, baseLimit, step) => {
          const limit = limitForContainer(containerKey, baseLimit, list.length)
          const shown = list.length > limit ? list.slice(0, limit) : list
          const hidden = Math.max(0, list.length - shown.length)
          const expanded = !hasActiveFacet && (containerKey in expandedLimits) && list.length > baseLimit
          return { shown, hidden, total: list.length, nextStep: Math.min(hidden, step), expanded, baseLimit, step, containerKey }
        }

        const revealTaskInView = targetTaskId => {
          const tk = tasksById.get(targetTaskId)
          if (!tk) return false
          let root = tk
          const seen = new Set([root.id])
          while (root.parentTaskId && tasksById.has(root.parentTaskId) && !seen.has(root.parentTaskId)) {
            seen.add(root.parentTaskId)
            root = tasksById.get(root.parentTaskId)
          }
          let changed = false
          if (layout === 'list') {
            const col = columns.find(c => c.tasks.some(item => item.id === root.id))
            if (!col) return false
            if (isListGroupCollapsed(col)) {
              toggleListGroupCollapse(col)
              changed = true
            }
            const idx = col.tasks.findIndex(item => item.id === root.id)
            const isClosedCol = Boolean(col.isStage && isClosedCategory(col.stage?.category))
            const base = isClosedCol ? VIEW_LIMITS.list.closed : VIEW_LIMITS.list.open
            const cKey = `list:${col.key}`
            if (idx >= limitForContainer(cKey, base, col.tasks.length)) {
              bumpContainerLimit(cKey, base, VIEW_LIMITS.list.step, idx + 1)
              changed = true
            }
            return changed
          }
          if (layout === 'board') {
            const col = columns.find(c => c.tasks.some(item => item.id === root.id))
            if (!col) return false
            if (isColCollapsed(col)) {
              toggleColCollapse(col)
              changed = true
            }
            const isClosedCol = Boolean(col.isStage && isClosedCategory(col.stage?.category))
            if (lanes) {
              const lane = lanes.find(l => l.match(root))
              if (lane) {
                if (collapsedLanes.has(lane.key)) {
                  setCollapsedLanes(prev => { const next = new Set(prev); next.delete(lane.key); return next })
                  changed = true
                }
                const cellTasks = col.tasks.filter(lane.match)
                const idx = cellTasks.findIndex(item => item.id === root.id)
                const base = isClosedCol ? VIEW_LIMITS.swim.closed : VIEW_LIMITS.swim.open
                const cKey = `swim:${lane.key}:${col.key}`
                if (idx >= limitForContainer(cKey, base, cellTasks.length)) {
                  bumpContainerLimit(cKey, base, VIEW_LIMITS.swim.step, idx + 1)
                  changed = true
                }
              }
              return changed
            }
            const idx = col.tasks.findIndex(item => item.id === root.id)
            const base = isClosedCol ? VIEW_LIMITS.board.closed : VIEW_LIMITS.board.open
            const cKey = `board:${col.key}`
            if (idx >= limitForContainer(cKey, base, col.tasks.length)) {
              bumpContainerLimit(cKey, base, VIEW_LIMITS.board.step, idx + 1)
              changed = true
            }
            return changed
          }
          return false
        }

        const triageUrgencyOf = React.useCallback(tk => {
          const rtRank = triageRankOf(pickTaskRuntime(tk, runtime, triageRankOf))
          if (rtRank >= 3) return 5
          const st = stageById.get(tk.statusId)
          if (isWaitingStage(st)) return 4
          if (rtRank === 2) return 3
          if (isReviewStage(st)) return 2
          if (rtRank === 1) return 1
          return 0
        }, [runtime, stageById])

        const triageTasks = React.useMemo(() => {
          if (layout !== 'focus' || sortBy !== 'manual') return visibleTasks
          return visibleTasks.toSorted((a, b) => {
            const aClosed = isClosedCategory(stageById.get(a.statusId)?.category) ? 1 : 0
            const bClosed = isClosedCategory(stageById.get(b.statusId)?.category) ? 1 : 0
            if (aClosed !== bClosed) return aClosed - bClosed
            const rtDiff = triageUrgencyOf(b) - triageUrgencyOf(a)
            if (rtDiff !== 0) return rtDiff
            const prioDiff = (PRIORITY_SCORE[a.priority] ?? 4) - (PRIORITY_SCORE[b.priority] ?? 4)
            if (prioDiff !== 0) return prioDiff
            return (b.updatedAt - a.updatedAt) || (a.position - b.position)
          })
        }, [layout, sortBy, visibleTasks, stageById, triageUrgencyOf])

        React.useEffect(() => {
          if (!state || !(navSeq > lastHandledNavSeqRef.current)) return
          if (selectedTaskId) {
            const tk = tasksById.get(selectedTaskId)
            if (!tk) return
            let relaxed = false
            setSelectedRoutineId(null)
            if (layout === 'routines') { setLayout('board'); relaxed = true }
            if (projectFilter !== 'all' && tk.projectId !== projectFilter) { setProjectFilter('all'); relaxed = true }
            const st = stageById.get(tk.statusId)
            if (!showClosed && st && isClosedCategory(st.category)) { setShowClosed(true); relaxed = true }
            if (tk.parentTaskId && tasksById.has(tk.parentTaskId)) {
              const ancestors = []
              const seen = new Set([tk.id])
              let cur = tasksById.get(tk.parentTaskId)
              while (cur && !seen.has(cur.id)) {
                seen.add(cur.id)
                ancestors.push(cur)
                const aSt = stageById.get(cur.statusId)
                if (!showClosed && aSt && isClosedCategory(aSt.category)) { setShowClosed(true); relaxed = true }
                cur = cur.parentTaskId ? tasksById.get(cur.parentTaskId) ?? null : null
              }
              if (ancestors.length > 0) {
                const needExpand = ancestors.some(a => !isParentExpanded(a.id))
                if (needExpand) {
                  setExpandedParents(prev => {
                    const next = new Set(prev)
                    for (const a of ancestors) next.add(a.id)
                    return next
                  })
                  setCollapsedParents(prev => {
                    let changed = false
                    const next = new Set(prev)
                    for (const a of ancestors) {
                      if (next.delete(a.id)) changed = true
                    }
                    return changed ? next : prev
                  })
                  relaxed = true
                }
              }
            }
            if (stageFilters.length > 0 && (!st || !stageFilters.includes(stageKeyOf(st)))) { setStageFilters([]); relaxed = true }
            if (priorityFilter !== 'all' && tk.priority !== priorityFilter) { setPriorityFilter('all'); relaxed = true }
            if (labelFilters.length > 0 && !labelFilters.every(id => tk.labelIds.includes(id))) { setLabelFilters([]); relaxed = true }
            if (attentionOnly) {
              const rt = getTaskRuntime(tk, runtime)
              if (rt.state !== 'needs_attention' && rt.state !== 'ready') { setAttentionOnly(false); relaxed = true }
            }
            if (search.trim()) {
              const q = search.trim().toLowerCase()
              const proj = projectById.get(tk.projectId)
              const ident = `${proj?.key ?? 'TASK'}-${tk.number}`.toLowerCase()
              const hit = ident.includes(q) || tk.title.toLowerCase().includes(q) || (tk.description || '').toLowerCase().includes(q)
              if (!hit) { setSearch(''); relaxed = true }
            }
            setFocusedTaskId(tk.id)
            setFocusQueueMobileMode(false)
            if (layout !== 'focus' && detailSurface === 'full') {
              specNonceRef.current += 1
              setSpecView(prev => prev ?? { edit: false, nonce: specNonceRef.current, chatTriggerNonce: 0 })
            }
            if (relaxed) return
            if (revealTaskInView(tk.id)) {
              pendingScrollIdRef.current = tk.id
              return
            }
            lastHandledNavSeqRef.current = navSeq
            const el = rootRef.current?.querySelector?.(`[data-task-id="${tk.id}"]`)
            el?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
            return
          }
          if (!navTarget) return
          if (navTarget.routineId) {
            const rt = routinesById.get(navTarget.routineId)
            if (!rt) {
              if (snap?.loading) return
              if (layout !== 'routines') setLayout('routines')
              setSpecView(null)
              lastHandledNavSeqRef.current = navSeq
              return
            }
            let relaxed = false
            setSpecView(null)
            if (layout !== 'routines') { setLayout('routines'); relaxed = true }
            if (projectFilter !== 'all') {
              if (rt.projectId === null && projectOnlyRoutines) { setProjectOnlyRoutines(false); relaxed = true }
              else if (rt.projectId !== null && rt.projectId !== projectFilter) { setProjectFilter(rt.projectId); relaxed = true }
            }
            if (routineFilter !== 'all' && !filteredRoutines.some(item => item.id === rt.id)) { setRoutineFilter('all'); relaxed = true }
            if (search.trim() && !filteredRoutines.some(item => item.id === rt.id)) { setSearch(''); relaxed = true }
            setSelectedRoutineId(rt.id)
            if (relaxed) return
            lastHandledNavSeqRef.current = navSeq
            const el = rootRef.current?.querySelector?.(`[data-routine-id="${rt.id}"]`)
            el?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
            return
          }
          if (navTarget.projectId && state.projects.some(p => p.id === navTarget.projectId)) {
            setProjectFilter(navTarget.projectId)
          }
          if (navTarget.layout && VALID_LAYOUTS.includes(navTarget.layout)) {
            if (navTarget.layout === 'routines') {
              setSpecView(null)
              store.selectTask(null)
            }
            setLayout(navTarget.layout)
          }
          lastHandledNavSeqRef.current = navSeq
        }, [navSeq, selectedTaskId, navTarget, snap?.loading, state, tasksById, routinesById, filteredRoutines, routineFilter, projectOnlyRoutines, stageById, projectById, runtime, layout, detailSurface, projectFilter, showClosed, isParentExpanded, stageFilters, priorityFilter, labelFilters, attentionOnly, search, columns, lanes, expandedLimits, collapsedCols, expandedDefaults, collapsedListGroups, expandedListDefaults, collapsedLanes])

        React.useEffect(() => {
          if (layout !== 'focus' || !state) return
          if (pendingTaskRef || ((selectedTaskId || navTarget) && navSeq > lastHandledNavSeqRef.current)) return
          if (triageTasks.length === 0) return
          if (focusQueueMobileMode && isMobileFocus) return
          let rootId = selectedTaskId
          if (rootId && tasksById.has(rootId)) {
            const seen = new Set([rootId])
            let cur = tasksById.get(rootId)
            while (cur?.parentTaskId && tasksById.has(cur.parentTaskId) && !seen.has(cur.parentTaskId)) {
              seen.add(cur.parentTaskId)
              cur = tasksById.get(cur.parentTaskId)
            }
            if (cur) rootId = cur.id
          }
          const hasValid = Boolean(selectedTaskId && triageTasks.some(tk => tk.id === selectedTaskId || tk.id === rootId))
          if (!hasValid) {
            const firstId = triageTasks[0].id
            setFocusedTaskId(firstId)
            store.selectTask(firstId)
          }
        }, [layout, state, triageTasks, tasksById, selectedTaskId, pendingTaskRef, navTarget, navSeq, focusQueueMobileMode, isMobileFocus])

        const handleOpenSession = React.useCallback(sid => {
          if (!sid) return
          if (runtime?.[sid]?.state === 'ready' && openSession !== store.openSession) store.ackRuntime?.(sid)
          openSession?.(sid)
        }, [runtime])

        const openSpecView = React.useCallback(({ edit = false } = {}) => {
          setDetailSurface('full')
          specNonceRef.current += 1
          setSpecView(prev => ({ edit: Boolean(edit), nonce: specNonceRef.current, chatTriggerNonce: prev?.chatTriggerNonce ?? 0 }))
        }, [])

        const collapseToDrawer = React.useCallback(() => {
          setDetailSurface('drawer')
          setSpecView(null)
        }, [])

        const handleSpecDirtyChange = React.useCallback(dirty => {
          specDirtyRef.current = Boolean(dirty)
        }, [])

        React.useEffect(() => {
          if (!selectedTaskId) {
            setSpecView(null)
            specDirtyRef.current = false
          }
        }, [selectedTaskId])

        const handleSelectTask = React.useCallback(id => {
          setSelectedRoutineId(null)
          setFocusedTaskId(id)
          if (!selectedTaskId && drawerMode === 'chat') setDrawerMode('details')
          store.selectTask(id)
          if (id && layout !== 'focus' && detailSurface === 'full') {
            specNonceRef.current += 1
            setSpecView(prev => prev ?? { edit: false, nonce: specNonceRef.current, chatTriggerNonce: 0 })
          }
        }, [selectedTaskId, drawerMode, layout, detailSurface])

        const handleSelectRoutine = React.useCallback(id => {
          if (id) {
            store.selectTask(null)
            setSpecView(null)
          }
          setSelectedRoutineId(id)
        }, [])

        const openNewRoutineModal = React.useCallback((prefill = null) => {
          const base = prefill ? { ...prefill } : {}
          if (base.projectId === undefined && projectFilter !== 'all') base.projectId = projectFilter
          setRoutineFormState({ mode: 'create', initial: base })
        }, [projectFilter])

        const openSaveTaskAsRoutine = React.useCallback(task => {
          if (!task) return
          setRoutineFormState({
            mode: 'create',
            heading: t('saveAsRoutineTitle'),
            initial: {
              title: task.title,
              description: task.description,
              projectId: task.projectId,
              priority: task.priority,
              labelIds: Array.isArray(task.labelIds) ? [...task.labelIds] : [],
            },
          })
        }, [])

        const openDuplicateRoutine = React.useCallback(routine => {
          if (!routine) return
          setRoutineFormState({
            mode: 'create',
            heading: t('routineDuplicateTitle'),
            initial: {
              title: `${routine.title}${t('routineCopySuffix')}`.slice(0, 200),
              description: routine.description ?? '',
              projectId: routine.projectId ?? null,
              priority: routine.priority ?? 'none',
              labelIds: Array.isArray(routine.labelIds) ? [...routine.labelIds] : [],
              cadenceDays: routine.cadenceDays ?? null,
              useWorktree: Boolean(routine.useWorktree),
              modelSelection: routine.modelSelection ? { ...routine.modelSelection } : null,
              pinned: false,
            },
          })
        }, [])

        const handleQuickCreateStarter = React.useCallback(async starter => {
          if (!starter || addingStarterKey) return
          setAddingStarterKey(starter.key)
          const res = await execOp({
            action: 'create_routine',
            title: starter.title,
            description: starter.description,
            ...(projectFilter !== 'all' ? { projectId: projectFilter } : {}),
            priority: starter.priority ?? 'none',
            ...(starter.cadenceDays != null ? { cadenceDays: starter.cadenceDays } : {}),
          })
          setAddingStarterKey(null)
          if (!res.ok) {
            showToast(`${t('opFailed')}: ${res.message}`, 'error')
            return
          }
          showToast(t('routineCreated'))
        }, [addingStarterKey, projectFilter, showToast])

        const handleQuickAddRoutineToBoard = React.useCallback(async routine => {
          if (!state || !routine) return
          const projects = state.projects ?? []
          const targetPid = routine.projectId && projects.some(p => p.id === routine.projectId)
            ? routine.projectId
            : (projectFilter !== 'all' && projects.some(p => p.id === projectFilter)
              ? projectFilter
              : (projects.length === 1 ? projects[0].id : null))
          if (!targetPid) {
            setRunRoutineTarget({ routine, initialMode: 'board' })
            return
          }
          const validLbls = new Set(labelsForProject(state, targetPid).map(l => l.id))
          const scopedLabels = Array.isArray(routine.labelIds)
            ? routine.labelIds.filter(id => validLbls.has(id))
            : []
          const res = await execOp({
            action: 'run_routine',
            routineId: routine.id,
            projectId: targetPid,
            title: routine.title,
            description: routine.description ?? '',
            priority: routine.priority ?? 'none',
            labelIds: scopedLabels,
          })
          if (!res.ok) {
            showToast(`${t('opFailed')}: ${res.message}`, 'error')
            return
          }
          const taskObj = res.data?.result?.task ?? res.data?.task ?? null
          const proj = projectById.get(targetPid)
          const idText = res.data?.result?.identifier ?? res.data?.identifier
            ?? (taskObj ? `${proj?.key ?? 'TASK'}-${taskObj.number}` : '')
          if (taskObj?.id) setFocusedTaskId(taskObj.id)
          showToast(idText ? tf('taskCreated', { id: idText }) : t('saved'))
        }, [state, projectFilter, projectById, showToast])

        const openStartChat = React.useCallback((task, opts = null) => {
          if (!task) return
          setStartChatReq({ task, stayOnBoard: Boolean(opts?.stayOnBoard) })
        }, [])

        const handleQuickChat = React.useCallback(task => {
          const sid = resolveTaskSessionId(task, runtime, activeSessionByTask[task?.id])
          if (!sid) {
            openStartChat(task)
            return
          }
          handleOpenSession(sid)
        }, [runtime, activeSessionByTask, openStartChat, handleOpenSession])

        const runMutate = React.useCallback(async (op, toastMsg = null) => {
          const isMoveOp = Boolean(op && (op.action === 'update_task' || op.action === 'move_task') && op.statusId && op.forceComplete !== true)
          if (isMoveOp && state) {
            const targetTask = tasksById.get(op.taskId)
            const curSt = targetTask ? stageById.get(targetTask.statusId) : null
            const nextSt = stageById.get(op.statusId)
            if (targetTask && nextSt?.category === 'completed' && curSt?.category !== 'completed') {
              const missing = getMissingRequiredEvidences(state, targetTask, op.projectId ?? targetTask.projectId)
              if (missing.length > 0) {
                const targetProj = projectById.get(op.projectId ?? targetTask.projectId)
                setPendingForceComplete({
                  op,
                  identifier: `${targetProj?.key ?? 'TASK'}-${targetTask.number}`,
                  stageName: displayStageName(nextSt.name),
                  missing,
                  toastMsg,
                })
                return false
              }
            }
          }
          const res = await execOp(op)
          if (!res.ok) {
            if (res.code === 'missing_evidences' && op && op.forceComplete !== true && state) {
              const targetTask = tasksById.get(op.taskId)
              const nextSt = op.statusId ? stageById.get(op.statusId) : null
              const targetProj = targetTask ? projectById.get(op.projectId ?? targetTask.projectId) : null
              const missing = targetTask ? getMissingRequiredEvidences(state, targetTask, op.projectId ?? targetTask.projectId) : []
              setPendingForceComplete({
                op,
                identifier: targetTask ? `${targetProj?.key ?? 'TASK'}-${targetTask.number}` : String(op.taskId ?? ''),
                stageName: displayStageName(nextSt?.name ?? ''),
                missing: missing.length > 0 ? missing : [res.message],
                toastMsg,
              })
              return false
            }
            if (isConflictResult(res)) {
              showToast(t('conflictBanner'), 'error')
              void store.refresh?.({ force: true })
            } else {
              showToast(`${t('opFailed')}: ${res.message}`, 'error')
            }
            return false
          }
          if (toastMsg) showToast(toastMsg)
          return true
        }, [state, tasksById, stageById, projectById, showToast])

        const handleTogglePinRoutine = React.useCallback(async routine => {
          if (!routine || pinBusyId === routine.id) return
          setPinBusyId(routine.id)
          try {
            await runMutate({
              action: 'update_routine',
              routineId: routine.id,
              expectedVersion: routine.version,
              pinned: !routine.pinned,
            }, t(routine.pinned ? 'routineUnpinnedToast' : 'routinePinnedToast'))
          } finally {
            setPinBusyId(prev => (prev === routine.id ? null : prev))
          }
        }, [pinBusyId, runMutate])

        const handleLinkSession = React.useCallback(async (task, sid) => {
          const ok = await runMutate({ action: 'link_session', taskId: task.id, sessionId: sid, setActive: true })
          if (ok) {
            setActiveSessionByTask(prev => ({ ...prev, [task.id]: sid }))
            showToast(t('sessionLinked'))
          }
        }, [runMutate, showToast])

        const handleChangeStage = React.useCallback((task, statusId, toastMsg = null) => {
          if (task.statusId === statusId) return
          void runMutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, statusId }, toastMsg)
        }, [runMutate])

        const handleChangePriority = React.useCallback((task, priority) => {
          if (task.priority === priority) return
          void runMutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, priority })
        }, [runMutate])

        const handleToggleSubtask = React.useCallback(sub => {
          if (!state || !sub) return
          const subStages = projectStagesCache.get(sub.projectId) ?? stagesForProject(state, sub.projectId)
          const curStage = stageById.get(sub.statusId)
          const isDone = curStage?.category === 'completed'
          const target = isDone
            ? (subStages.find(s => s.category === 'unstarted') ?? subStages[0])
            : (subStages.find(s => s.category === 'completed') ?? subStages[subStages.length - 1])
          if (!target || target.id === sub.statusId) return
          void runMutate({ action: 'update_task', taskId: sub.id, expectedVersion: sub.version, statusId: target.id })
        }, [state, projectStagesCache, stageById, runMutate])

        const handleDeleteSubtask = React.useCallback(async (sub, opts = {}) => {
          if (!sub) return
          if (opts.modal || (subtasksByParent.get(sub.id)?.length ?? 0) > 0) {
            setDeleteTaskTarget(sub)
            return
          }
          const ok = await runMutate({ action: 'delete_task', taskId: sub.id, expectedVersion: sub.version }, t('taskDeleted'))
          if (ok) {
            if (selectedTaskId === sub.id) store.selectTask(null)
            if (focusedTaskId === sub.id) setFocusedTaskId(null)
            setListDelSubId(prev => (prev === sub.id ? null : prev))
          }
        }, [subtasksByParent, runMutate, selectedTaskId, focusedTaskId])

        const handleMoveOrder = React.useCallback((task, dir) => {
          if (!state) return
          const peers = state.tasks
            .filter(tk => tk.statusId === task.statusId)
            .toSorted((a, b) => (a.position - b.position) || (a.createdAt - b.createdAt))
          const idx = peers.findIndex(tk => tk.id === task.id)
          const nextIdx = idx + dir
          if (idx < 0 || nextIdx < 0 || nextIdx >= peers.length) return
          void runMutate({ action: 'move_task', taskId: task.id, expectedVersion: task.version, statusId: task.statusId, position: nextIdx })
        }, [state, runMutate])

        const openTaskContextMenu = React.useCallback((e, task, opts = {}) => {
          e.preventDefault()
          e.stopPropagation()
          setFocusedTaskId(task.id)
          setCtxMenu({
            id: ++ctxMenuSeqRef.current,
            taskId: task.id,
            x: e.clientX,
            y: e.clientY,
            canMoveUp: Boolean(opts.canMoveUp),
            canMoveDown: Boolean(opts.canMoveDown),
            triggerEl: e.currentTarget ?? null,
          })
        }, [])

        const buildTaskContextMenu = (task, meta) => {
          const proj = projectById.get(task.projectId)
          const identifier = `${proj?.key ?? 'TASK'}-${task.number}`
          const stage = stageById.get(task.statusId)
          const projectStages = projectStagesCache.get(task.projectId) ?? []
          const completedStage = projectStages.find(s => s.category === 'completed') ?? null
          const hasSessions = task.sessionIds.length > 0
          const items = []
          const handlers = new Map()

          items.push({ id: 'open', label: t('openDetails'), icon: h(IconEditOutlineRegular, { size: 13 }) })
          handlers.set('open', () => {
            if (layout === 'focus') {
              setFocusedTaskId(task.id)
              store.selectTask(task.id)
              setFocusDetailsOpen(true)
              setFocusQueueMobileMode(false)
            } else {
              setDrawerMode(prev => (prev === 'split' ? 'split' : 'details'))
              handleSelectTask(task.id)
            }
          })

          items.push({
            id: 'chat',
            label: hasSessions ? t('openChat') : t('startChat'),
            icon: h(hasSessions ? IconNewChatOutlineRegular : IconPlayOutlineRegular, { size: 13 }),
          })
          handlers.set('chat', () => handleQuickChat(task))

          items.push({ type: 'separator', id: 'sep-nav' })

          if (completedStage && stage?.category !== 'completed') {
            items.push({ id: 'mark-done', label: t('markDone'), icon: h(IconCheck, { size: 13 }) })
            handlers.set('mark-done', () => {
              void runMutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, statusId: completedStage.id }, t('markedDone'))
            })
          }

          items.push({
            id: 'stage',
            label: t('propStage'),
            icon: h(StageIcon, { category: stage?.category ?? 'unstarted', color: stage?.color, size: 13 }),
            submenu: projectStages.map(st => {
              const sid = `stage:${st.id}`
              handlers.set(sid, () => handleChangeStage(task, st.id))
              return {
                id: sid,
                label: st.id === task.statusId ? `${displayStageName(st.name)} ✓` : displayStageName(st.name),
                icon: h(StageIcon, { category: st.category, color: st.color, size: 13 }),
                disabled: st.id === task.statusId,
              }
            }),
          })

          items.push({
            id: 'priority',
            label: t('propPriority'),
            icon: h(PriorityIcon, { priority: task.priority, size: 12 }),
            submenu: PRIORITY_ORDER.map(p => {
              const pid = `prio:${p}`
              handlers.set(pid, () => handleChangePriority(task, p))
              return {
                id: pid,
                label: p === task.priority ? `${t(`prio_${p}`)} ✓` : t(`prio_${p}`),
                icon: h(PriorityIcon, { priority: p, size: 12 }),
                disabled: p === task.priority,
              }
            }),
          })

          items.push({ id: 'labels', label: t('propLabels'), icon: h(IconSlidersTwoOutlineRegular, { size: 13 }) })
          handlers.set('labels', () => setPalette({ mode: 'labels', taskId: task.id }))

          items.push({ id: 'parent', label: t('propParent'), icon: h(IconLinkOutlineRegular, { size: 13 }) })
          handlers.set('parent', () => setPalette({ mode: 'parent', taskId: task.id }))

          items.push({ type: 'separator', id: 'sep-edit' })

          if (meta.canMoveUp) {
            items.push({ id: 'move-up', label: t('moveTaskUp'), icon: h(IconChevronUpOutlineRegular, { size: 13 }) })
            handlers.set('move-up', () => handleMoveOrder(task, -1))
          }
          if (meta.canMoveDown) {
            items.push({ id: 'move-down', label: t('moveTaskDown'), icon: h(IconChevronDownOutlineRegular, { size: 13 }) })
            handlers.set('move-down', () => handleMoveOrder(task, 1))
          }

          items.push({ id: 'copy-id', label: `${t('copyId')} (${identifier})`, icon: h(IconCopyOutlineRegular, { size: 13 }) })
          handlers.set('copy-id', () => {
            void (async () => {
              if (await copyToClipboard(identifier)) showToast(tf('copiedId', { id: identifier }))
              else showToast(t('opFailed'), 'error')
            })()
          })

          items.push({ id: 'save-routine', label: t('saveAsRoutine'), icon: h(IconAlarmClockOutlineRegular, { size: 13 }) })
          handlers.set('save-routine', () => openSaveTaskAsRoutine(task))

          items.push({ type: 'separator', id: 'sep-danger' })

          items.push({ id: 'delete', label: t('deleteTask'), icon: h(IconTrashOutlineRegular, { size: 13 }), danger: true })
          handlers.set('delete', () => setDeleteTaskTarget(task))

          return { items, handlers }
        }

        const resolveTargetStageId = (col, taskProjectId) => {
          if (!col.isStage) return null
          const pStages = projectStagesCache.get(taskProjectId) ?? []
          const exact = pStages.find(s => s.id === col.id)
          if (exact) return exact.id
          const byKey = pStages.find(s => stageKeyOf(s) === col.stageKey)
          if (byKey) return byKey.id
          return null
        }

        const setDropIfChanged = next => {
          setDropTarget(prev => {
            if (prev === next) return prev
            if (prev && next
              && prev.mode === next.mode
              && prev.targetTaskId === next.targetTaskId
              && prev.colKey === next.colKey
              && prev.laneKey === next.laneKey) {
              return prev
            }
            return next
          })
        }

        const handleCardDragStart = React.useCallback((e, task, sourceColKey, sourceLaneKey = null) => {
          dragMetaRef.current = { taskId: task.id, sourceColKey, sourceLaneKey }
          setDraggingId(task.id)
          try {
            e.dataTransfer.effectAllowed = 'move'
            e.dataTransfer.setData('text/plain', task.id)
          } catch {}
        }, [])

        const handleCardDragEnd = React.useCallback(() => {
          dragMetaRef.current = null
          setDraggingId(null)
          setDropTarget(null)
        }, [])

        React.useEffect(() => {
          if (!draggingId || typeof window === 'undefined') return undefined
          const cleanup = () => handleCardDragEnd()
          window.addEventListener('dragend', cleanup)
          window.addEventListener('drop', cleanup)
          return () => {
            window.removeEventListener('dragend', cleanup)
            window.removeEventListener('drop', cleanup)
          }
        }, [draggingId, handleCardDragEnd])

        const zoneDropState = (colKey, laneKey) => {
          if (!draggingId || !dropTarget) return null
          if (dropTarget.colKey !== colKey || dropTarget.laneKey !== laneKey) return null
          const src = dragMetaRef.current
          if (src && src.sourceColKey === colKey && src.sourceLaneKey === laneKey) return 'same'
          return 'target'
        }

        const handleZoneDragLeave = React.useCallback((e, colKey, laneKey) => {
          const rel = e.relatedTarget
          if (rel && e.currentTarget.contains(rel)) return
          if (rel && typeof rel.closest === 'function' && rel.closest('[data-drop-zone]')) return
          const rect = e.currentTarget.getBoundingClientRect()
          if (e.clientX > rect.left && e.clientX < rect.right && e.clientY > rect.top && e.clientY < rect.bottom) return
          setDropTarget(prev => (prev && prev.colKey === colKey && prev.laneKey === laneKey ? null : prev))
        }, [])

        const handleCardDragOver = React.useCallback((e, targetTask, colKey, laneKey) => {
          e.preventDefault()
          e.stopPropagation()
          try { if (e.dataTransfer) e.dataTransfer.dropEffect = 'move' } catch {}
          const dragId = dragMetaRef.current?.taskId
          if (!dragId) return
          if (dragId === targetTask.id) {
            setDropIfChanged(null)
            return
          }
          const dragTask = tasksById.get(dragId)
          const rect = e.currentTarget.getBoundingClientRect()
          const ratio = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.5
          if (e.altKey && dragTask && dragTask.projectId === targetTask.projectId && !isDescendant(tasksById, targetTask.id, dragId)) {
            setDropIfChanged({ mode: 'nest', targetTaskId: targetTask.id, colKey, laneKey })
          } else if (ratio < 0.5) {
            setDropIfChanged({ mode: 'before', targetTaskId: targetTask.id, colKey, laneKey })
          } else {
            setDropIfChanged({ mode: 'after', targetTaskId: targetTask.id, colKey, laneKey })
          }
        }, [tasksById])

        const handleCellDragOver = React.useCallback((e, colKey, laneKey) => {
          e.preventDefault()
          try { if (e.dataTransfer) e.dataTransfer.dropEffect = 'move' } catch {}
          if (!dragMetaRef.current?.taskId) return
          setDropIfChanged({ mode: 'append', targetTaskId: null, colKey, laneKey })
        }, [])

        const executeDrop = async (col, lane, mode, targetTask) => {
          const meta = dragMetaRef.current
          dragMetaRef.current = null
          setDraggingId(null)
          setDropTarget(null)
          if (!meta || !state) return
          const dragTask = tasksById.get(meta.taskId)
          if (!dragTask) return

          if (mode === 'nest' && targetTask && targetTask.id !== dragTask.id && targetTask.projectId === dragTask.projectId && !isDescendant(tasksById, targetTask.id, dragTask.id)) {
            const ok = await runMutate({
              action: 'move_task',
              taskId: dragTask.id,
              expectedVersion: dragTask.version,
              parentTaskId: targetTask.id,
            })
            if (ok) {
              const p = projectById.get(targetTask.projectId)
              showToast(tf('nestedToast', { id: `${p?.key ?? 'TASK'}-${targetTask.number}` }))
            }
            return
          }

          const op = { action: 'move_task', taskId: dragTask.id, expectedVersion: dragTask.version }
          if (lane) {
            if (subGroupBy === 'project' && dragTask.projectId !== lane.id) op.projectId = lane.id
            if (subGroupBy === 'priority' && dragTask.priority !== lane.id) op.priority = lane.id
          }
          const destProjectId = op.projectId ?? dragTask.projectId

          if (groupBy === 'stage') {
            const destStatusId = resolveTargetStageId(col, destProjectId)
            if (!destStatusId) {
              showToast(t('dropIncompatibleStage'), 'error')
              return
            }
            op.statusId = destStatusId
            const inDest = state.tasks
              .filter(tk => tk.statusId === destStatusId && tk.id !== dragTask.id)
              .toSorted((a, b) => (a.position - b.position) || (a.createdAt - b.createdAt))
            if (targetTask && (mode === 'before' || mode === 'after')) {
              const idx = inDest.findIndex(tk => tk.id === targetTask.id)
              op.position = idx >= 0 ? (mode === 'before' ? idx : idx + 1) : inDest.length
            } else {
              op.position = inDest.length
            }
          } else if (groupBy === 'priority') {
            op.priority = col.id
          } else if (groupBy === 'project') {
            op.projectId = col.id
          } else if (groupBy === 'label') {
            const srcCol = columns.find(c => c.key === meta.sourceColKey)
            if (col.id === '__unlabeled__') {
              op.labelIds = []
            } else {
              if (srcCol?.label && srcCol.label.id !== col.id) op.removeLabels = [srcCol.label.id]
              op.addLabels = [col.id]
            }
          }
          const isCrossProject = Boolean(op.projectId && op.projectId !== dragTask.projectId)
          const isClearLabels = Boolean(groupBy === 'label' && col.id === '__unlabeled__' && dragTask.labelIds.length > 0)
          if (isCrossProject || isClearLabels) {
            const dragProj = projectById.get(dragTask.projectId)
            const dragIdent = `${dragProj?.key ?? 'TASK'}-${dragTask.number}`
            if (isCrossProject) {
              const targetProj = projectById.get(op.projectId)
              const targetName = targetProj ? displayProjectName(targetProj.name) : op.projectId
              const baseDesc = tf('moveProjectDropWarn', { project: targetName })
              const description = isClearLabels
                ? `${baseDesc} ${tf('clearLabelsDesc', { n: dragTask.labelIds.length })}`
                : baseDesc
              setPendingDrop({
                op,
                title: tf('moveProjectTitle', { id: dragIdent, project: targetName }),
                description,
                confirmLabel: t('confirmMoveProject'),
                danger: false,
              })
            } else {
              setPendingDrop({
                op,
                title: tf('clearLabelsTitle', { id: dragIdent }),
                description: tf('clearLabelsDesc', { n: dragTask.labelIds.length }),
                confirmLabel: t('clearLabelsConfirm'),
                danger: true,
              })
            }
            return
          }
          await runMutate(op)
        }

        const openNewTaskForCol = col => {
          const init = {}
          if (projectFilter !== 'all') init.projectId = projectFilter
          else if (col?.isStage && col.stage?.projectId) init.projectId = col.stage.projectId
          if (col?.isStage) init.statusId = col.id
          if (col?.priority) init.priority = col.priority
          if (col?.project) init.projectId = col.project.id
          if (col?.label) init.labelIds = [col.label.id]
          setNewTaskInitial(init)
        }

        const submitQuickAdd = async col => {
          const title = quickAddTitle.trim()
          if (!title || quickAddBusy || !state) return
          const targetProjectId = col?.project?.id
            ?? (projectFilter !== 'all' ? projectFilter : (col?.isStage && col.stage?.projectId ? col.stage.projectId : state.projects[0]?.id))
          const destStatusId = col?.isStage ? resolveTargetStageId(col, targetProjectId) : null
          setQuickAddBusy(true)
          const res = await execOp({
            action: 'create_task',
            title,
            projectId: targetProjectId,
            ...(destStatusId ? { statusId: destStatusId } : {}),
            ...(col?.priority ? { priority: col.priority } : {}),
            ...(col?.label ? { labelIds: [col.label.id] } : {}),
          })
          setQuickAddBusy(false)
          if (!res.ok) {
            showToast(`${t('opFailed')}: ${res.message}`, 'error')
            return
          }
          setQuickAddTitle('')
          const idText = res.data?.result?.identifier ?? res.data?.identifier ?? ''
          showToast(idText ? tf('taskCreated', { id: idText }) : t('saved'))
        }

        const reorderStageColumn = async (stage, dir) => {
          if (!state) return
          const same = sortStages(state.stages.filter(s => s.projectId === stage.projectId && s.category === stage.category))
          const idx = same.findIndex(s => s.id === stage.id)
          const nextIdx = idx + dir
          if (idx < 0 || nextIdx < 0 || nextIdx >= same.length) return
          const ids = same.map(s => s.id)
          const [moved] = ids.splice(idx, 1)
          ids.splice(nextIdx, 0, moved)
          await runMutate({ action: 'reorder_stages', stageIds: ids })
        }

        const renderColIcon = col => {
          if (col.isStage) return h(StageIcon, { category: col.stage.category, color: col.stage.color, size: 14 })
          if (col.priority) return h(PriorityIcon, { priority: col.priority, size: 13 })
          if (col.project) return h('span', { className: 'tbp-dot', style: { background: col.project.color } })
          if (col.label) return h('span', { className: 'tbp-dot', style: { background: col.label.color } })
          return h('span', { className: 'tbp-dot', style: { background: 'var(--tbp-t3)' } })
        }

        const renderColumnActions = col => {
          const items = []
          const canEditStage = col.isStage && state && (projectFilter !== 'all' || col.stage.projectId === null || col.stageIds.size === 1)
          if (canEditStage) {
            const st = col.stage
            const same = sortStages(state.stages.filter(s => s.projectId === st.projectId && s.category === st.category))
            const idx = same.findIndex(s => s.id === st.id)
            const peerCount = state.stages.filter(s => s.projectId === st.projectId).length
            items.push(
              { key: 'edit', label: t('editStage'), icon: h(IconEditOutlineRegular, { size: 13 }), onSelect: () => setStageFormState({ stage: st }) },
              { key: 'left', label: t('moveLeft'), icon: h(IconChevronLeftOutlineRegular, { size: 13 }), disabled: idx <= 0, onSelect: () => void reorderStageColumn(st, -1) },
              { key: 'right', label: t('moveRight'), icon: h(IconChevronRightOutlineRegular, { size: 13 }), disabled: idx < 0 || idx >= same.length - 1, onSelect: () => void reorderStageColumn(st, 1) },
              '-',
              { key: 'collapse', label: t(isColCollapsed(col) ? 'expandCol' : 'collapseCol'), onSelect: () => toggleColCollapse(col) },
              '-',
              { key: 'delete', label: t('deleteStage'), icon: h(IconTrashOutlineRegular, { size: 13 }), danger: true, disabled: peerCount <= 1, onSelect: () => setDeleteStageState(st) },
            )
          } else {
            items.push({ key: 'collapse', label: t(isColCollapsed(col) ? 'expandCol' : 'collapseCol'), onSelect: () => toggleColCollapse(col) })
          }
          return h(PortalMenu, {
            align: 'end',
            items,
            trigger: ({ toggle }) => wrapTip(t('moreActions'), h('button', {
              type: 'button',
              className: 'tbp-btn',
              'data-ghost': 'true',
              'aria-label': t('moreActions'),
              onClick: toggle,
            }, h(IconEllipsisOutlineRegular, { size: 14 }))),
          })
        }

        React.useEffect(() => {
          const onKeyDown = e => {
            if (!rootRef.current?.isConnected || isComposingEvent(e)) return
            const active = document.activeElement
            const inEmbeddedChat = Boolean(active?.closest?.('[data-conversation-content]'))
            if (inEmbeddedChat) return
            const inEditable = Boolean(active && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)))
            const ctxMenuOpen = Boolean(ctxMenu && tasksById.has(ctxMenu.taskId))
            const hasOpenModal = Boolean(
              palette || newTaskInitial || startChatReq || newProjectOpen || manageOpen || stageFormState || deleteStageState
              || deleteTaskTarget || pendingDrop || ctxMenuOpen
              || routineFormState || runRoutineTarget || deleteRoutineTarget
              || document.querySelector('[role="dialog"][aria-modal="true"]'),
            )

            if (e.key === 'Escape') {
              if (lightbox) { e.preventDefault(); setLightbox(null); return }
              if (ctxMenuOpen) {
                if (!e.defaultPrevented) { e.preventDefault(); setCtxMenu(null) }
                return
              }
              if (palette) { e.preventDefault(); setPalette(null); return }
              if (quickAddColKey) { e.preventDefault(); setQuickAddColKey(null); setQuickAddTitle(''); return }
              if (inEditable) { active.blur?.(); return }
              if (hasOpenModal) return
              if (specView) {
                e.preventDefault()
                if (specLeaveRef.current) specLeaveRef.current()
                else if (!specDirtyRef.current) setSpecView(null)
                return
              }
              if (layout === 'focus') {
                if (focusDetailsOpen) { e.preventDefault(); setFocusDetailsOpen(false) }
                return
              }
              if (selectedTaskId) { e.preventDefault(); store.selectTask(null); return }
              if (selectedRoutineId) { e.preventDefault(); setSelectedRoutineId(null); return }
              return
            }
            if (hasOpenModal || inEditable || lightbox) return
            if (e.metaKey || e.ctrlKey || e.altKey) return
            const inInteractive = Boolean(active && (
              /^(BUTTON|A)$/.test(active.tagName)
              || active.closest?.('[role="menu"], [role="listbox"], [role="tablist"]')
            ))
            const lower = e.key.toLowerCase()

            if (specView) {
              if (lower === 'e' && !inInteractive) {
                e.preventDefault()
                openSpecView({ edit: true })
              }
              return
            }

            if ((lower === 'e' || lower === 'f') && !inInteractive && selectedTaskId && tasksById.has(selectedTaskId)) {
              e.preventDefault()
              openSpecView({ edit: lower === 'e' })
              return
            }

            if (e.key === '/') {
              e.preventDefault()
              searchRef.current?.focus()
              return
            }
            if (lower === 'c' && !inInteractive) {
              e.preventDefault()
              if (layout === 'routines') openNewRoutineModal(null)
              else openNewTaskForCol(null)
              return
            }
            if (layout === 'routines') return
            if ((lower === 's' || lower === 'p' || lower === 'l') && !inInteractive) {
              const tid = focusedTaskId ?? selectedTaskId
              if (tid && tasksById.has(tid)) {
                e.preventDefault()
                setPalette({ mode: lower === 's' ? 'stage' : lower === 'p' ? 'priority' : 'labels', taskId: tid })
              }
              return
            }
            if (e.key === 'Enter' && !inInteractive) {
              const tid = focusedTaskId
              if (!tid) return
              const tk = tasksById.get(tid)
              if (!tk) return
              e.preventDefault()
              if (e.shiftKey) handleQuickChat(tk)
              else handleSelectTask(tid)
              return
            }

            if (inInteractive) return
            const isVert = lower === 'j' || lower === 'k' || e.key === 'ArrowDown' || e.key === 'ArrowUp'
            const isHoriz = (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && layout === 'board'
            if (!isVert && !isHoriz) return
            e.preventDefault()

            if (layout === 'focus') {
              if (triageTasks.length === 0) return
              const curId = focusedTaskId ?? selectedTaskId
              const curIdx = triageTasks.findIndex(tk => tk.id === curId)
              const dir = (lower === 'j' || e.key === 'ArrowDown') ? 1 : -1
              const nextIdx = curIdx < 0 ? 0 : Math.max(0, Math.min(triageTasks.length - 1, curIdx + dir))
              const nextId = triageTasks[nextIdx].id
              setFocusedTaskId(nextId)
              store.selectTask(nextId)
              setFocusQueueMobileMode(false)
              return
            }

            if (layout === 'list') {
              const flat = columns.flatMap(c => (isListGroupCollapsed(c) ? [] : c.tasks))
              if (flat.length === 0) return
              const curIdx = flat.findIndex(tk => tk.id === focusedTaskId)
              const dir = (lower === 'j' || e.key === 'ArrowDown') ? 1 : -1
              const nextIdx = curIdx < 0 ? 0 : Math.max(0, Math.min(flat.length - 1, curIdx + dir))
              const nextId = flat[nextIdx].id
              if (revealTaskInView(nextId)) pendingScrollIdRef.current = nextId
              setFocusedTaskId(nextId)
              return
            }

            const activeCols = columns.filter(c => !isColCollapsed(c) && c.tasks.length > 0)
            if (activeCols.length === 0) return
            const colIdx = activeCols.findIndex(c => c.tasks.some(tk => tk.id === focusedTaskId))
            const rowIdx = colIdx >= 0 ? activeCols[colIdx].tasks.findIndex(tk => tk.id === focusedTaskId) : -1
            if (colIdx < 0) {
              const firstId = activeCols[0].tasks[0].id
              if (revealTaskInView(firstId)) pendingScrollIdRef.current = firstId
              setFocusedTaskId(firstId)
              return
            }
            if (isVert) {
              const dir = (lower === 'j' || e.key === 'ArrowDown') ? 1 : -1
              const list = activeCols[colIdx].tasks
              const nextRow = Math.max(0, Math.min(list.length - 1, rowIdx + dir))
              const nextId = list[nextRow].id
              if (revealTaskInView(nextId)) pendingScrollIdRef.current = nextId
              setFocusedTaskId(nextId)
            } else {
              const dir = e.key === 'ArrowRight' ? 1 : -1
              const nextCol = Math.max(0, Math.min(activeCols.length - 1, colIdx + dir))
              const list = activeCols[nextCol].tasks
              const nextRow = Math.min(rowIdx, list.length - 1)
              const nextId = list[nextRow].id
              if (revealTaskInView(nextId)) pendingScrollIdRef.current = nextId
              setFocusedTaskId(nextId)
            }
          }
          document.addEventListener('keydown', onKeyDown)
          return () => document.removeEventListener('keydown', onKeyDown)
        }, [
          palette, quickAddColKey, newTaskInitial, startChatReq, newProjectOpen, manageOpen, stageFormState, deleteStageState,
          deleteTaskTarget, pendingDrop, ctxMenu, selectedTaskId, focusedTaskId, tasksById, handleQuickChat, handleSelectTask, layout, columns, lanes,
          collapsedListGroups, expandedListDefaults, projectFilter, collapsedCols, expandedDefaults, collapsedLanes, expandedLimits, hasActiveFacet,
          triageTasks, focusDetailsOpen,
          specView, lightbox, openSpecView, routineFormState, runRoutineTarget, deleteRoutineTarget, selectedRoutineId, openNewRoutineModal,
        ])

        const activeFilterCount = stageFilters.length + (priorityFilter !== 'all' ? 1 : 0) + labelFilters.length + (showClosed ? 0 : 1)
        const selectedTask = selectedTaskId ? tasksById.get(selectedTaskId) ?? null : null
        const selectedRoutine = selectedRoutineId ? routinesById.get(selectedRoutineId) ?? null : null
        const routinesTabLabel = dueRoutineCount > 0
          ? h('span', { className: 'tbp-tab-lbl' },
            t('layoutRoutines'),
            h('span', { className: 'tbp-routine-due-dot', 'aria-hidden': true }))
          : t('layoutRoutines')
        const paletteTask = palette ? tasksById.get(palette.taskId) ?? null : null
        const ctxMenuTask = ctxMenu ? tasksById.get(ctxMenu.taskId) ?? null : null
        const ctxMenuModel = ctxMenu && ctxMenuTask ? buildTaskContextMenu(ctxMenuTask, ctxMenu) : null
        const availFilterLabels = state ? labelsForProject(state, projectFilter) : []
        const BoardIcon = IconBoard ?? IconColumns
        const swimOptions = ['none', 'project', 'priority'].filter(opt => opt === 'none' || opt !== groupBy)

        const renderCardNode = (tk, col, laneKey, idx, total) => {
          const st = stageById.get(tk.statusId)
          const proj = projectById.get(tk.projectId)
          const parent = tk.parentTaskId ? tasksById.get(tk.parentTaskId) ?? null : null
          const lbls = tk.labelIds.map(id => labelById.get(id)).filter(Boolean)
          const subCounts = subtasksCount.get(tk.id) ?? { total: 0, done: 0 }
          const childSubs = subtasksByParent.get(tk.id) ?? []
          const rt = getTaskRuntime(tk, runtime)
          const dropMode = dropTarget && dropTarget.targetTaskId === tk.id && dropTarget.colKey === col.key && dropTarget.laneKey === laneKey
            ? dropTarget.mode
            : null
          const isClosedCol = Boolean(col.isStage && isClosedCategory(col.stage?.category))
          const allowOrder = sortBy === 'manual' && groupBy === 'stage' && !lanes && !isClosedCol
          return h(TaskCard, {
            key: `${col.key}:${tk.id}`,
            task: tk,
            identifier: `${proj?.key ?? 'TASK'}-${tk.number}`,
            stage: st,
            project: proj,
            parentTask: parent,
            labels: lbls,
            subCounts,
            subtasks: childSubs,
            subtasksExpanded: childSubs.length > 0 && isParentExpanded(tk.id),
            selectedTaskId,
            stageById,
            projectById,
            subtasksByParent,
            rt,
            projectStages: projectStagesCache.get(tk.projectId) ?? [],
            showProjectBadge: projectFilter === 'all',
            canMoveUp: allowOrder && idx > 0,
            canMoveDown: allowOrder && idx < total - 1,
            selected: selectedTaskId === tk.id,
            focused: focusedTaskId === tk.id,
            dragging: draggingId === tk.id,
            dropMode,
            onSelect: handleSelectTask,
            onSelectParent: handleSelectTask,
            onToggleSubtasksExpand: toggleParentExpand,
            onToggleSubtask: handleToggleSubtask,
            onDeleteSubtask: handleDeleteSubtask,
            onChangeStage: handleChangeStage,
            onChangePriority: handleChangePriority,
            onMoveOrder: handleMoveOrder,
            onQuickChat: handleQuickChat,
            onOpenSession: handleOpenSession,
            onContextMenu: openTaskContextMenu,
            onDragStart: (e, tObj) => handleCardDragStart(e, tObj, col.key, laneKey),
            onDragOver: (e, tObj) => handleCardDragOver(e, tObj, col.key, laneKey),
            onDrop: (e, tObj) => {
              e.preventDefault()
              e.stopPropagation()
              const mode = dropTarget?.targetTaskId === tObj.id ? dropTarget.mode : 'after'
              const laneObj = lanes?.find(l => l.key === laneKey) ?? null
              void executeDrop(col, laneObj, mode, tObj)
            },
            onDragEnd: handleCardDragEnd,
          })
        }

        const renderMoreBar = (slice, cls = '') => {
          if (slice.hidden === 0 && !slice.expanded) return null
          return h('div', { className: `tbp-more-bar${cls ? ` ${cls}` : ''}` },
            slice.hidden > 0 ? h('button', {
              type: 'button',
              className: 'tbp-more-btn',
              onClick: e => {
                e.stopPropagation()
                bumpContainerLimit(slice.containerKey, slice.baseLimit, slice.step)
              },
            }, tf('showMoreTasks', { n: slice.nextStep })) : null,
            slice.hidden > slice.nextStep ? h('button', {
              type: 'button',
              className: 'tbp-more-btn is-muted',
              onClick: e => {
                e.stopPropagation()
                bumpContainerLimit(slice.containerKey, slice.baseLimit, slice.step, Infinity)
              },
            }, tf('showAllTasks', { n: slice.total })) : null,
            slice.expanded ? h('button', {
              type: 'button',
              className: 'tbp-more-btn is-muted',
              onClick: e => {
                e.stopPropagation()
                resetContainerLimit(slice.containerKey)
              },
            }, t('showLessTasks')) : null)
        }

        const renderQuickAdd = col => {
          const quickCls = col.tasks.length > 0 ? 'tbp-col-quick has-items' : 'tbp-col-quick'
          if (quickAddColKey === col.key) {
            return h('div', { className: quickCls },
              h(Input, {
                className: 'tbp-input',
                value: quickAddTitle,
                autoFocus: true,
                disabled: quickAddBusy,
                placeholder: t('quickAddPlaceholder'),
                'aria-label': t('quickAddPlaceholder'),
                onChange: e => setQuickAddTitle(e.target.value),
                onKeyDown: e => {
                  if (isComposingEvent(e)) return
                  if (e.key === 'Enter') { e.preventDefault(); void submitQuickAdd(col) }
                  else if (e.key === 'Escape') { e.preventDefault(); setQuickAddColKey(null); setQuickAddTitle('') }
                },
              }),
              h(Button, { size: 'sm', variant: 'primary', disabled: quickAddBusy || !quickAddTitle.trim(), onClick: () => void submitQuickAdd(col) }, t('quickAddSubmit')),
              h('button', {
                type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('cancel'),
                onClick: () => { setQuickAddColKey(null); setQuickAddTitle('') },
              }, h(IconCloseOutlineRegular, { size: 12 })))
          }
          return h('div', { className: quickCls },
            h('button', {
              type: 'button',
              className: 'tbp-col-quick-btn',
              onClick: () => { setQuickAddColKey(col.key); setQuickAddTitle('') },
            }, h(IconPlusOutlineRegular, { size: 13 }), t('addTaskInCol')))
        }

        const boardActions = h(React.Fragment, null,
          wrapTip(t('shortcutsHint'), h('button', {
            type: 'button', className: 'tbp-btn tbp-shortcuts', 'data-ghost': 'true', 'aria-label': t('shortcutsLabel'),
            onClick: () => showToast(t('shortcutsHint')),
          }, h(IconQuestionOutlineRegular, { size: 14 }))),
          wrapTip(t('refresh'), h('button', {
            type: 'button', className: 'tbp-btn', 'aria-label': t('refresh'),
            disabled: snap?.loading,
            onClick: () => void store.refresh?.({ force: true }),
          }, h(IconRefreshOutlineRegular, { size: 14 }))),
          h(Button, {
            size: 'sm', variant: 'outline', disabled: !state,
            icon: h(IconSettingsOutlineRegular, { size: 13 }),
            onClick: () => setManageOpen(true),
          }, t('manage')))
        const showTools = !isMobileFocus || mobileToolsOpen
        const backSessionId = snap?.returnSessionId || ctx.get?.('sessions')?.activeSessionId?.getSnapshot?.() || ''
        const backSessionTitle = backSessionId ? (sessionTitleOf(backSessionId) || '') : ''
        const backSessionTip = backSessionTitle ? tf('backToChatNamed', { title: backSessionTitle }) : t('backToChat')
        const mainCls = layout === 'focus'
          ? 'tbp-main is-focus'
          : (layout === 'board' && !lanes ? 'tbp-main is-board' : 'tbp-main')
        return h('div', { className: 'tbp-root', 'data-density': compact ? 'compact' : undefined, ref: rootRef },
          h('header', { className: 'tbp-top', 'data-window-drag': '', 'data-focus-work': layout === 'focus' && selectedTask && !focusQueueMobileMode ? true : undefined },
            h('div', { className: 'tbp-row-head' },
              h('div', { className: 'tbp-brand' },
                backSessionId ? wrapTip(backSessionTip, h('button', {
                  type: 'button',
                  className: 'tbp-btn tbp-back-chat-btn',
                  'aria-label': backSessionTip,
                  onClick: () => handleOpenSession(backSessionId),
                }, h(IconChevronLeftOutlineRegular, { size: 13 }), h('span', null, t('backToChat')))) : null,
                h(BoardIcon, { size: 18 }),
                h('h1', { className: 'tbp-brand-title' }, t('boardTitle'))),
              state ? h('div', { className: 'tbp-projects', role: 'group', 'aria-label': t('propProject') },
                state.projects.length > 1 ? h('button', {
                  type: 'button',
                  className: 'tbp-proj-pill',
                  'aria-pressed': projectFilter === 'all',
                  onClick: () => setProjectFilter('all'),
                }, t('allProjects')) : null,
                state.projects.map(p => wrapTip(p.cwd ? `${displayProjectName(p.name)} · ${p.cwd}` : displayProjectName(p.name), h('button', {
                  key: p.id,
                  type: 'button',
                  className: 'tbp-proj-pill',
                  'aria-pressed': projectFilter === p.id || (state.projects.length === 1 && projectFilter === 'all'),
                  onClick: () => setProjectFilter(p.id),
                },
                h('span', { className: 'tbp-dot', style: { background: p.color } }),
                h('span', { className: 'tbp-proj-name' }, displayProjectName(p.name)),
                h('span', { className: 'tbp-proj-key' }, p.key)))),
                wrapTip(t('newProject'), h('button', {
                  type: 'button',
                  className: 'tbp-btn',
                  'data-ghost': 'true',
                  'aria-label': t('newProject'),
                  onClick: () => setNewProjectOpen(true),
                }, h(IconPlusOutlineRegular, { size: 14 })))) : null,
              h('div', { className: 'tbp-head-right' },
                ((waitingCount > 0 || waitingOnlyActive) && waitingStageKeys.length > 0) ? h('button', {
                  type: 'button',
                  className: 'tbp-wait-pill',
                  'aria-pressed': waitingOnlyActive && layout !== 'routines',
                  'aria-label': tf('needsMePill', { n: waitingCount }),
                  onClick: () => {
                    if (layout === 'routines') {
                      setSelectedRoutineId(null)
                      setLayout('board')
                      setStageFilters(waitingStageKeys)
                    } else {
                      setStageFilters(waitingOnlyActive ? [] : waitingStageKeys)
                    }
                  },
                }, h('span', { className: 'tbp-dot', style: { background: waitingStageColor } }), isMobileFocus ? tf('needsMeShort', { n: waitingCount }) : tf('needsMePill', { n: waitingCount })) : null,
                (attentionCount > 0 || attentionOnly) ? h('button', {
                  type: 'button',
                  className: 'tbp-attn-pill',
                  'aria-pressed': attentionOnly && layout !== 'routines',
                  'aria-label': tf('needsAttention', { n: attentionCount }),
                  onClick: () => {
                    if (layout === 'routines') {
                      setSelectedRoutineId(null)
                      setLayout('board')
                      setAttentionOnly(true)
                    } else {
                      setAttentionOnly(v => !v)
                    }
                  },
                }, h(StateDot, { state: 'warning', size: 8 }), isMobileFocus ? tf('needsAttentionShort', { n: attentionCount }) : tf('needsAttention', { n: attentionCount })) : null,
                isMobileFocus ? null : boardActions,
                (typeof window !== 'undefined' && typeof window.__DSH_COS__?.openDesk === 'function')
                  ? h(Button, {
                    size: 'sm', variant: 'ghost',
                    icon: h(IconSparkleRegular, { size: 13 }),
                    onClick: () => window.__DSH_COS__.openDesk({ projectId: projectFilter !== 'all' ? projectFilter : undefined }),
                  }, t('openCoS'))
                  : null,
                h(Button, {
                  size: 'sm', variant: 'primary', disabled: !state,
                  icon: h(IconPlusOutlineRegular, { size: 13 }),
                  onClick: () => (layout === 'routines' ? openNewRoutineModal(null) : openNewTaskForCol(null)),
                }, t(isMobileFocus ? 'newCompact' : (layout === 'routines' ? 'newRoutine' : 'newTask'))))),
            h('div', { className: 'tbp-row-tools' },
              h('div', { className: 'tbp-search-wrap' },
                h(Input, {
                  ref: searchRef,
                  type: 'search',
                  className: 'tbp-search-input',
                  icon: h(IconSearchOutlineRegular, { size: 14 }),
                  value: search,
                  placeholder: t(layout === 'routines' ? 'routineSearchPlaceholder' : 'searchPlaceholder'),
                  'aria-label': t(layout === 'routines' ? 'routineSearchLabel' : 'searchLabel'),
                  onChange: e => setSearch(e.target.value),
                  onKeyDown: e => { if (e.key === 'Escape' && search && !isComposingEvent(e)) { e.stopPropagation(); setSearch('') } },
                }),
                h('span', { className: 'tbp-search-end' }, search
                  ? h('button', {
                    type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('clearSearch'),
                    onClick: () => setSearch(''),
                  }, h(IconCloseOutlineRegular, { size: 12 }))
                  : h(KeyHint, { keys: ['/'] }))),
              isMobileFocus ? h('button', {
                type: 'button', className: 'tbp-btn', 'aria-expanded': mobileToolsOpen,
                'aria-controls': 'tbp-controls', onClick: () => setMobileToolsOpen(v => !v),
              }, h(IconSlidersTwoOutlineRegular, { size: 14 }), t('viewOptions')) : null,
              h('div', { id: 'tbp-controls', className: 'tbp-controls', hidden: !showTools },
                isMobileFocus ? boardActions : null,
                state ? h('span', { className: 'tbp-count-pill' },
                  layout === 'routines'
                    ? (filteredRoutines.length === 1 ? t('routineCountOne') : tf('routinesCount', { n: filteredRoutines.length }))
                    : tf('tasksCount', { n: visibleTasks.length })) : null,
                SegmentedTabs ? h(SegmentedTabs, {
                  size: 'sm',
                  label: t('layoutLabel'),
                  value: layout,
                  items: [
                    { id: 'tbp-layout-board', panelId: 'tbp-main-view', value: 'board', label: t('layoutBoard') },
                    { id: 'tbp-layout-list', panelId: 'tbp-main-view', value: 'list', label: t('layoutList') },
                    { id: 'tbp-layout-focus', panelId: 'tbp-main-view', value: 'focus', label: t('layoutFocus') },
                    { id: 'tbp-layout-routines', panelId: 'tbp-main-view', value: 'routines', label: routinesTabLabel },
                  ],
                  onChange: next => {
                    setLayout(next)
                    if (next === 'focus') setFocusQueueMobileMode(false)
                    if (next !== 'routines') setSelectedRoutineId(null)
                  },
                }) : null,
                layout === 'routines'
                  ? h(PortalMenu, {
                    align: 'end',
                    selectedId: routineSort,
                    items: VALID_ROUTINE_SORTS.map(s => ({
                      key: s, label: t(`routineSort_${s}`), onSelect: () => setRoutineSort(s),
                    })),
                    trigger: ({ toggle }) => h('button', { type: 'button', className: 'tbp-btn', onClick: toggle },
                      `${t('sortBy')}: ${t(`routineSort_${routineSort}_short`)}`, h(IconChevronDownOutlineRegular, { size: 12 })),
                  })
                  : h(React.Fragment, null,
                    layout !== 'focus' ? h(PortalMenu, {
                      align: 'end',
                      selectedId: groupBy,
                      items: ['stage', 'priority', 'project', 'label'].map(g => ({
                        key: g, label: t(`group_${g}`), onSelect: () => setGroupBy(g),
                      })),
                      trigger: ({ toggle }) => h('button', { type: 'button', className: 'tbp-btn', onClick: toggle },
                        `${t('groupBy')}: ${t(`group_${groupBy}`)}`, h(IconChevronDownOutlineRegular, { size: 12 })),
                    }) : null,
                    layout === 'board' ? h(PortalMenu, {
                      align: 'end',
                      selectedId: subGroupBy,
                      items: swimOptions.map(s => ({
                        key: s, label: t(`swim_${s}`), onSelect: () => setSubGroupBy(s),
                      })),
                      trigger: ({ toggle }) => h('button', { type: 'button', className: 'tbp-btn', onClick: toggle },
                        t(`swim_${subGroupBy}`), h(IconChevronDownOutlineRegular, { size: 12 })),
                    }) : null,
                    h(PortalMenu, {
                      align: 'end',
                      selectedId: sortBy,
                      items: ['manual', 'priority', 'due', 'updated'].map(s => ({
                        key: s, label: t(`sort_${s}`), onSelect: () => setSortBy(s),
                      })),
                      trigger: ({ toggle }) => h('button', { type: 'button', className: 'tbp-btn', onClick: toggle },
                        `${t('sortBy')}: ${t(`sort_${sortBy}`)}`, h(IconChevronDownOutlineRegular, { size: 12 })),
                    }),
                    wrapTip(t(compact ? 'comfortableMode' : 'compactMode'), h('button', {
                      type: 'button',
                      className: 'tbp-btn tbp-density-btn',
                      'aria-pressed': compact,
                      'aria-label': t('compactMode'),
                      onClick: () => setCompact(v => !v),
                    }, h(IconCompact, { size: 14 }))),
                    h('button', {
                      type: 'button',
                      className: 'tbp-btn',
                      'aria-pressed': filterBarOpen || activeFilterCount > 0,
                      onClick: () => setFilterBarOpen(v => !v),
                    },
                    h(IconSlidersTwoOutlineRegular, { size: 13 }),
                    t('filters'),
                    activeFilterCount > 0 ? h('span', { className: 'tbp-badge-n' }, activeFilterCount) : null)))),
            showTools && filterBarOpen && layout !== 'routines' ? h('div', { className: 'tbp-filters' },
              availFilterStages.length > 0 ? h('div', { className: 'tbp-filter-group' },
                h('span', { className: 'tbp-filter-label' }, t('filterStages')),
                h(FilterChip, {
                  active: stageFilters.length === 0,
                  onClick: () => setStageFilters([]),
                }, t('filterAll')),
                availFilterStages.map(st => {
                  const sk = stageKeyOf(st)
                  const active = stageFilters.includes(sk)
                  return h(FilterChip, {
                    key: sk,
                    active,
                    onClick: () => setStageFilters(prev => (active ? prev.filter(k => k !== sk) : [...prev, sk])),
                  }, h(StageIcon, { category: st.category, color: st.color, size: 11 }), displayStageName(st.name))
                })) : null,
              h('div', { className: 'tbp-filter-group' },
                h('span', { className: 'tbp-filter-label' }, t('filterPriority')),
                h(FilterChip, {
                  active: priorityFilter === 'all',
                  onClick: () => setPriorityFilter('all'),
                }, t('filterAll')),
                PRIORITY_ORDER.map(p => h(FilterChip, {
                  key: p,
                  active: priorityFilter === p,
                  onClick: () => setPriorityFilter(prev => (prev === p ? 'all' : p)),
                }, h(PriorityIcon, { priority: p, size: 11 }), t(`prio_${p}`)))),
              availFilterLabels.length > 0 ? h('div', { className: 'tbp-filter-group' },
                h('span', { className: 'tbp-filter-label' }, t('filterLabels')),
                availFilterLabels.map(lbl => {
                  const active = labelFilters.includes(lbl.id)
                  return h(FilterChip, {
                    key: lbl.id,
                    active,
                    onClick: () => setLabelFilters(prev => (active ? prev.filter(id => id !== lbl.id) : [...prev, lbl.id])),
                  }, h('span', { className: 'tbp-dot', style: { background: lbl.color } }), lbl.name)
                })) : null,
              h('div', { className: 'tbp-filter-end' },
                h('label', { className: 'tbp-switch-row' },
                  h(Switch, {
                    checked: expandAllSubtasks,
                    onChange: next => {
                      setExpandAllSubtasks(next)
                      setExpandedParents(new Set())
                      setCollapsedParents(new Set())
                    },
                    label: t('expandSubtasks'),
                  }),
                  h('span', null, t('expandSubtasks'))),
                h('label', { className: 'tbp-switch-row' },
                  h(Switch, { checked: showClosed, onChange: setShowClosed, label: t('showClosed') }),
                  h('span', null, t('showClosed'))),
                (activeFilterCount > 0 || attentionOnly || search) ? h(Button, {
                  size: 'sm', variant: 'ghost',
                  onClick: () => {
                    setStageFilters([])
                    setPriorityFilter('all')
                    setLabelFilters([])
                    setAttentionOnly(false)
                    setSearch('')
                    setShowClosed(true)
                  },
                }, t('clearFilters')) : null)) : null),
          layout === 'board' && columns.length > 0 ? h('div', { className: 'tbp-mobile-cols', role: 'tablist' },
            columns.map(col => h('button', {
              key: col.key,
              type: 'button',
              role: 'tab',
              className: 'tbp-chip',
              'aria-selected': effectiveMobileColKey === col.key,
              onClick: () => setMobileColKey(col.key),
            }, renderColIcon(col), col.title, h('span', { style: { color: 'var(--tbp-t3)' } }, col.tasks.length)))) : null,
          h('div', { className: 'tbp-body' },
            h('main', { id: 'tbp-main-view', className: mainCls },
              snap?.error ? h('div', { className: 'tbp-error-wrap', style: { padding: '12px 16px' } },
                h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' },
                  h(IconWarningTriangleOutlineRegular, { size: 15 }),
                  h('span', { style: { flex: 1 } }, `${t('loadFailed')}: ${snap.error}`),
                  h(Button, { size: 'sm', variant: 'outline', onClick: () => void store.refresh?.({ force: true }) }, t('retry')))) : null,
              !state ? h('div', { className: 'tbp-empty-state' }, h('p', null, t('loadingBoard'))) : null,
              state && layout === 'board' && !lanes ? h(HoverCardGroup || 'div', { className: 'tbp-board' },
                columns.map(col => {
                  const collapsed = isColCollapsed(col)
                  const mobileHidden = col.key !== effectiveMobileColKey
                  const colDropActive = zoneDropState(col.key, null)
                  if (collapsed && mobileHidden) {
                    return h('section', {
                      key: col.key,
                      className: 'tbp-col is-collapsed is-mobile-hidden',
                      'data-drop-zone': 'col',
                      'data-drop-active': colDropActive ?? undefined,
                      onClick: () => toggleColCollapse(col),
                      onDragOver: e => handleCellDragOver(e, col.key, null),
                      onDragLeave: e => handleZoneDragLeave(e, col.key, null),
                      onDrop: e => { e.preventDefault(); void executeDrop(col, null, 'append', null) },
                    },
                    renderColIcon(col),
                    h('span', { className: 'tbp-col-count' }, col.tasks.length),
                    h('span', { className: 'tbp-col-vert' }, col.title))
                  }
                  if (collapsed && !mobileHidden) {
                    const isNarrow = typeof window !== 'undefined' && window.innerWidth <= 600
                    if (!isNarrow) {
                      return h('section', {
                        key: col.key,
                        className: 'tbp-col is-collapsed',
                        'data-drop-zone': 'col',
                        'data-drop-active': colDropActive ?? undefined,
                        onClick: () => toggleColCollapse(col),
                        onDragOver: e => handleCellDragOver(e, col.key, null),
                        onDragLeave: e => handleZoneDragLeave(e, col.key, null),
                        onDrop: e => { e.preventDefault(); void executeDrop(col, null, 'append', null) },
                      },
                      renderColIcon(col),
                      h('span', { className: 'tbp-col-count' }, col.tasks.length),
                      h('span', { className: 'tbp-col-vert' }, col.title))
                    }
                  }
                  const isClosedCol = Boolean(col.isStage && isClosedCategory(col.stage?.category))
                  const colSlice = sliceContainer(
                    col.tasks,
                    `board:${col.key}`,
                    isClosedCol ? VIEW_LIMITS.board.closed : VIEW_LIMITS.board.open,
                    VIEW_LIMITS.board.step,
                  )
                  const isAppendTarget = dropTarget?.mode === 'append' && dropTarget.colKey === col.key && dropTarget.laneKey === null
                  return h('section', {
                    key: col.key,
                    className: `tbp-col${mobileHidden ? ' is-mobile-hidden' : ''}`,
                    'aria-label': col.title,
                    'data-drop-zone': 'col',
                    'data-drop-active': colDropActive ?? undefined,
                    onDragOver: e => handleCellDragOver(e, col.key, null),
                    onDragLeave: e => handleZoneDragLeave(e, col.key, null),
                    onDrop: e => {
                      e.preventDefault()
                      void executeDrop(col, null, 'append', null)
                    },
                  },
                  h('div', { className: 'tbp-col-head' },
                    renderColIcon(col),
                    h('span', { className: 'tbp-col-title' }, col.title),
                    h('span', { className: 'tbp-col-count' }, col.tasks.length),
                    h('div', { className: 'tbp-col-acts' },
                      wrapTip(t('addTaskInCol'), h('button', {
                        type: 'button',
                        className: 'tbp-btn',
                        'data-ghost': 'true',
                        'aria-label': t('addTaskInCol'),
                        onClick: () => openNewTaskForCol(col),
                      }, h(IconPlusOutlineRegular, { size: 13 }))),
                      renderColumnActions(col))),
                  useVirtualizer && colSlice.shown.length > VIRTUAL_COL_THRESHOLD
                    ? h(VirtualColumnBody, {
                      items: colSlice.shown,
                      isAppendTarget,
                      renderItem: (tk, idx) => renderCardNode(tk, col, null, idx, col.tasks.length),
                      footer: renderMoreBar(colSlice),
                    })
                    : h('div', {
                      className: 'tbp-col-body',
                      'data-drop': isAppendTarget ? 'append' : undefined,
                    },
                    col.tasks.length === 0
                      ? h('div', { className: 'tbp-col-empty' }, t('emptyColumn'))
                      : h(React.Fragment, null,
                        colSlice.shown.map((tk, idx) => renderCardNode(tk, col, null, idx, col.tasks.length)),
                        renderMoreBar(colSlice))),
                  renderQuickAdd(col))
                }),
                groupBy === 'stage' ? h('button', {
                  type: 'button',
                  className: 'tbp-add-stage-col',
                  onClick: () => setStageFormState({ stage: null }),
                }, h(IconPlusOutlineRegular, { size: 14 }), t('addStage')) : null) : null,
              state && layout === 'board' && lanes ? h(HoverCardGroup || 'div', { className: 'tbp-swim-wrap' },
                h('div', { className: 'tbp-swim-cols-head' },
                  columns.map(col => {
                    const collapsed = isColCollapsed(col)
                    const mobileHidden = col.key !== effectiveMobileColKey
                    const swimHeadActive = Boolean(draggingId && dropTarget && dropTarget.colKey === col.key && dragMetaRef.current?.sourceColKey !== col.key)
                    return h('div', {
                      key: col.key,
                      className: `tbp-swim-col-h${collapsed ? ' is-collapsed' : ''}${mobileHidden ? ' is-mobile-hidden' : ''}`,
                      'data-drop-active': swimHeadActive ? 'target' : undefined,
                      onClick: collapsed ? () => toggleColCollapse(col) : undefined,
                    },
                    renderColIcon(col),
                    !collapsed ? h(React.Fragment, null,
                      h('span', { className: 'tbp-col-title' }, col.title),
                      h('span', { className: 'tbp-col-count' }, col.tasks.length),
                      wrapTip(t('addTaskInCol'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('addTaskInCol'),
                        onClick: () => openNewTaskForCol(col),
                      }, h(IconPlusOutlineRegular, { size: 13 }))),
                      renderColumnActions(col)) : null)
                  }),
                  groupBy === 'stage' ? h('button', {
                    type: 'button',
                    className: 'tbp-add-stage-col',
                    style: { height: 34 },
                    onClick: () => setStageFormState({ stage: null }),
                  }, h(IconPlusOutlineRegular, { size: 13 }), t('addStage')) : null),
                lanes.map(lane => {
                  const laneCollapsed = collapsedLanes.has(lane.key)
                  const laneTasks = visibleTasks.filter(lane.match)
                  return h('section', { key: lane.key, className: `tbp-lane${laneCollapsed ? ' is-collapsed' : ''}` },
                    h('button', {
                      type: 'button',
                      className: 'tbp-lane-head',
                      'aria-expanded': !laneCollapsed,
                      onClick: () => setCollapsedLanes(prev => {
                        const next = new Set(prev)
                        if (next.has(lane.key)) next.delete(lane.key)
                        else next.add(lane.key)
                        return next
                      }),
                    },
                    h(laneCollapsed ? IconChevronRightOutlineRegular : IconChevronDownOutlineRegular, { size: 13 }),
                    lane.color ? h('span', { className: 'tbp-dot', style: { background: lane.color } }) : null,
                    lane.priority ? h(PriorityIcon, { priority: lane.priority, size: 13 }) : null,
                    h('span', null, lane.title),
                    h('span', { className: 'tbp-col-count' }, laneTasks.length)),
                    !laneCollapsed ? h('div', { className: 'tbp-lane-row' },
                      columns.map(col => {
                        const colCollapsed = isColCollapsed(col)
                        const mobileHidden = col.key !== effectiveMobileColKey
                        const cellTasks = col.tasks.filter(lane.match)
                        const isClosedCol = Boolean(col.isStage && isClosedCategory(col.stage?.category))
                        const cellSlice = sliceContainer(
                          cellTasks,
                          `swim:${lane.key}:${col.key}`,
                          isClosedCol ? VIEW_LIMITS.swim.closed : VIEW_LIMITS.swim.open,
                          VIEW_LIMITS.swim.step,
                        )
                        const isAppendTarget = dropTarget?.mode === 'append' && dropTarget.colKey === col.key && dropTarget.laneKey === lane.key
                        const cellDropActive = zoneDropState(col.key, lane.key)
                        return h('div', {
                          key: `${lane.key}:${col.key}`,
                          className: `tbp-lane-cell${colCollapsed ? ' is-collapsed' : ''}${mobileHidden ? ' is-mobile-hidden' : ''}`,
                          'data-drop-zone': 'cell',
                          'data-drop-active': cellDropActive ?? undefined,
                          'data-drop': isAppendTarget ? 'append' : undefined,
                          onDragOver: e => handleCellDragOver(e, col.key, lane.key),
                          onDragLeave: e => handleZoneDragLeave(e, col.key, lane.key),
                          onDrop: e => {
                            e.preventDefault()
                            void executeDrop(col, lane, 'append', null)
                          },
                        },
                        colCollapsed
                          ? h('span', null, cellTasks.length)
                          : cellTasks.length === 0
                            ? h('div', { className: 'tbp-col-empty' }, t('emptyColumn'))
                            : h(React.Fragment, null,
                              cellSlice.shown.map((tk, idx) => renderCardNode(tk, col, lane.key, idx, cellTasks.length)),
                              renderMoreBar(cellSlice)))
                      })) : null)
                })) : null,
              state && layout === 'list' ? h(HoverCardGroup || 'div', { className: 'tbp-list' },
                visibleTasks.length === 0 && columns.every(c => c.tasks.length === 0)
                  ? h('div', { className: 'tbp-empty-state' },
                    h(IconFlatListOutlineRegular, { size: 26 }),
                    h('p', { style: { fontWeight: 500, color: 'var(--tbp-t2)' } }, t('emptyBoard')),
                    h('p', { style: { fontSize: 12 } }, t('emptyBoardHint')))
                  : columns.map(col => {
                    const collapsed = isListGroupCollapsed(col)
                    const isClosedCol = Boolean(col.isStage && isClosedCategory(col.stage?.category))
                    const allowOrder = sortBy === 'manual' && groupBy === 'stage' && !isClosedCol
                    const listDropActive = zoneDropState(col.key, null)
                    const listSlice = sliceContainer(
                      col.tasks,
                      `list:${col.key}`,
                      isClosedCol ? VIEW_LIMITS.list.closed : VIEW_LIMITS.list.open,
                      VIEW_LIMITS.list.step,
                    )
                    return h('section', {
                      key: col.key,
                      className: `tbp-list-group${collapsed ? ' is-collapsed' : ''}`,
                      'data-drop-zone': 'list-group',
                      'data-drop-active': listDropActive ?? undefined,
                      onDragOver: e => handleCellDragOver(e, col.key, null),
                      onDragLeave: e => handleZoneDragLeave(e, col.key, null),
                      onDrop: e => {
                        e.preventDefault()
                        void executeDrop(col, null, 'append', null)
                      },
                    },
                      h('div', { className: 'tbp-list-ghead' },
                        h('button', {
                          type: 'button',
                          className: 'tbp-list-gtoggle',
                          'aria-expanded': !collapsed,
                          onClick: () => toggleListGroupCollapse(col),
                        },
                        h(collapsed ? IconChevronRightOutlineRegular : IconChevronDownOutlineRegular, { size: 13 }),
                        renderColIcon(col),
                        h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis' } }, col.title),
                        h('span', { className: 'tbp-col-count' }, col.tasks.length)),
                        wrapTip(t('addTaskInCol'), h('button', {
                          type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('addTaskInCol'),
                          onClick: () => openNewTaskForCol(col),
                        }, h(IconPlusOutlineRegular, { size: 13 })))),
                      !collapsed ? h('div', { className: 'tbp-list-rows' },
                        col.tasks.length === 0
                          ? h('div', { className: 'tbp-col-empty' }, t('emptyColumn'))
                          : (() => {
                            const renderListRow = (tk, idx) => {
                              const st = stageById.get(tk.statusId)
                              const proj = projectById.get(tk.projectId)
                              const parent = tk.parentTaskId ? tasksById.get(tk.parentTaskId) ?? null : null
                              const lbls = tk.labelIds.map(id => labelById.get(id)).filter(Boolean)
                              const subCounts = subtasksCount.get(tk.id) ?? { total: 0, done: 0 }
                              const childSubs = subtasksByParent.get(tk.id) ?? []
                              const hasSubs = childSubs.length > 0
                              const subExpanded = hasSubs && isParentExpanded(tk.id)
                              const linksCount = Array.isArray(tk.links) ? tk.links.length : 0
                              const rt = getTaskRuntime(tk, runtime)
                              const dTone = dueTone(tk.dueAt, st ? isClosedCategory(st.category) : false)
                              const pStages = projectStagesCache.get(tk.projectId) ?? []
                              const hasSessions = tk.sessionIds.length > 0
                              const canMoveUp = allowOrder && idx > 0
                              const canMoveDown = allowOrder && idx < col.tasks.length - 1
                              const rowDropMode = dropTarget && dropTarget.targetTaskId === tk.id && dropTarget.colKey === col.key && dropTarget.laneKey === null
                                ? dropTarget.mode
                                : null
                              return h(React.Fragment, { key: `${col.key}:${tk.id}` },
                                h('div', {
                                  'data-task-id': tk.id,
                                  'data-drop': rowDropMode ?? undefined,
                                  draggable: true,
                                  className: `tbp-list-row${draggingId === tk.id ? ' is-dragging' : ''}${selectedTaskId === tk.id ? ' is-selected' : ''}${focusedTaskId === tk.id ? ' is-focused' : ''}`,
                                  onClick: () => handleSelectTask(tk.id),
                                  onContextMenu: e => openTaskContextMenu(e, tk, { canMoveUp, canMoveDown }),
                                  onDragStart: e => handleCardDragStart(e, tk, col.key, null),
                                  onDragOver: e => handleCardDragOver(e, tk, col.key, null),
                                  onDrop: e => {
                                    e.preventDefault()
                                    e.stopPropagation()
                                    const mode = dropTarget?.targetTaskId === tk.id ? dropTarget.mode : 'after'
                                    void executeDrop(col, null, mode, tk)
                                  },
                                  onDragEnd: handleCardDragEnd,
                                },
                                h(PortalMenu, {
                                  selectedId: tk.statusId,
                                  items: pStages.map(s => ({
                                    key: s.id,
                                    label: displayStageName(s.name),
                                    icon: h(StageIcon, { category: s.category, color: s.color, size: 13 }),
                                    onSelect: () => handleChangeStage(tk, s.id),
                                  })),
                                  trigger: ({ toggle }) => wrapTip(st ? displayStageName(st.name) : t('propStage'), h('button', {
                                    type: 'button',
                                    className: 'tbp-inline-trigger',
                                    'aria-label': st ? displayStageName(st.name) : t('propStage'),
                                    onClick: toggle,
                                  }, h(StageIcon, { category: st?.category ?? 'unstarted', color: st?.color, size: 13 })), 'top'),
                                }),
                                h('span', { className: 'tbp-card-id' }, `${proj?.key ?? 'TASK'}-${tk.number}`),
                                h('div', { className: 'tbp-list-main' },
                                  parent ? h('button', {
                                    type: 'button',
                                    className: 'tbp-parent-crumb',
                                    style: { flex: 'none', maxWidth: 160 },
                                    onClick: e => { e.stopPropagation(); handleSelectTask(parent.id) },
                                  }, `${parent.title} ›`) : null,
                                  h('button', {
                                    type: 'button',
                                    className: 'tbp-list-title-btn',
                                    title: tk.title,
                                    onClick: e => { e.stopPropagation(); handleSelectTask(tk.id) },
                                  }, tk.title)),
                                h('div', { className: 'tbp-list-end' },
                                  lbls.slice(0, 3).map(lbl => h('span', {
                                    key: lbl.id,
                                    className: 'tbp-label-pill',
                                    style: { '--lbl-c': lbl.color },
                                  }, h('span', { className: 'tbp-label-dot' }), lbl.name)),
                                  linksCount > 0 ? wrapTip(linksCount === 1 ? t('linkCountOneTip') : tf('linkCountTip', { n: linksCount }), h('span', {
                                    className: 'tbp-meta-item',
                                  }, h(IconLinkOutlineRegular, { size: 11 }), linksCount), 'top') : null,
                                  hasSubs ? wrapTip(t(subExpanded ? 'collapseSubtasksTip' : 'expandSubtasksTip'), h('button', {
                                    type: 'button',
                                    className: 'tbp-sub-toggle',
                                    'data-tone': subCounts.total > 0 && subCounts.done === subCounts.total ? 'ok' : undefined,
                                    'aria-expanded': subExpanded,
                                    'aria-label': `${t(subExpanded ? 'collapseSubtasksTip' : 'expandSubtasksTip')} (${subCounts.total > 0 ? `${subCounts.done}/${subCounts.total}` : childSubs.length})`,
                                    onClick: e => { e.stopPropagation(); toggleParentExpand(tk.id) },
                                  },
                                  h(subExpanded ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 11 }),
                                  h(IconChecklistOutlineRegular, { size: 11 }),
                                  subCounts.total > 0 ? `${subCounts.done}/${subCounts.total}` : String(childSubs.length)), 'top') : null,
                                  h(PortalMenu, {
                                    align: 'end',
                                    selectedId: tk.priority,
                                    items: PRIORITY_ORDER.map(p => ({
                                      key: p,
                                      label: t(`prio_${p}`),
                                      icon: h(PriorityIcon, { priority: p, size: 12 }),
                                      onSelect: () => handleChangePriority(tk, p),
                                    })),
                                    trigger: ({ toggle }) => wrapTip(t(`prio_${tk.priority}`), h('button', {
                                      type: 'button',
                                      className: 'tbp-inline-trigger',
                                      'aria-label': t(`prio_${tk.priority}`),
                                      onClick: toggle,
                                    }, h(PriorityIcon, { priority: tk.priority, size: 12 })), 'top'),
                                  }),
                                  tk.dueAt ? h('span', {
                                    className: 'tbp-meta-item',
                                    'data-tone': dTone ?? undefined,
                                  }, h(IconClockOutlineRegular, { size: 11 }), tk.dueAt) : null,
                                  h(RuntimeBadge, { rt, onClick: rt?.sessionId ? () => handleOpenSession(rt.sessionId) : undefined }),
                                  wrapTip(hasSessions ? t('openChat') : t('startChat'), h('button', {
                                    type: 'button',
                                    className: 'tbp-inline-trigger tbp-quick-chat',
                                    'aria-label': hasSessions ? t('openChat') : t('startChat'),
                                    onClick: e => { e.stopPropagation(); handleQuickChat(tk, e) },
                                  }, h(hasSessions ? IconNewChatOutlineRegular : IconPlayOutlineRegular, { size: 13 })), 'top')),
                                rowDropMode === 'nest' ? h('span', { className: 'tbp-nest-chip' }, t('nestAsSubtask')) : null),
                                subExpanded ? h('div', { className: 'tbp-list-subs' },
                                  childSubs.map(sub => {
                                    const subSt = stageById.get(sub.statusId)
                                    const subProj = projectById.get(sub.projectId) ?? proj
                                    const subIdent = `${subProj?.key ?? 'TASK'}-${sub.number}`
                                    const subDone = subSt?.category === 'completed'
                                    const subCancelled = subSt?.category === 'cancelled'
                                    const subStages = projectStagesCache.get(sub.projectId) ?? pStages
                                    const subRt = getTaskRuntime(sub, runtime)
                                    const subHasSessions = sub.sessionIds.length > 0
                                    const subNested = (subtasksByParent.get(sub.id)?.length ?? 0) > 0
                                    const isConfirmDel = listDelSubId === sub.id
                                    return h('div', {
                                      key: sub.id,
                                      'data-task-id': sub.id,
                                      className: `tbp-list-row is-subtask${selectedTaskId === sub.id ? ' is-selected' : ''}${focusedTaskId === sub.id ? ' is-focused' : ''}${subCancelled ? ' is-cancelled' : ''}`,
                                      onClick: () => handleSelectTask(sub.id),
                                      onContextMenu: e => openTaskContextMenu(e, sub),
                                    },
                                    h('span', { className: 'tbp-card-sub-chk', onClick: e => e.stopPropagation() },
                                      Checkbox
                                        ? h(Checkbox, { checked: subDone, label: '', 'aria-label': `${t('toggleSubtask')}: ${sub.title}`, onChange: () => handleToggleSubtask(sub) })
                                        : h('input', { type: 'checkbox', checked: subDone, 'aria-label': sub.title, onChange: () => handleToggleSubtask(sub) })),
                                    h(PortalMenu, {
                                      selectedId: sub.statusId,
                                      items: subStages.map(s => ({
                                        key: s.id,
                                        label: displayStageName(s.name),
                                        icon: h(StageIcon, { category: s.category, color: s.color, size: 12 }),
                                        onSelect: () => handleChangeStage(sub, s.id),
                                      })),
                                      trigger: ({ toggle }) => wrapTip(subSt ? displayStageName(subSt.name) : t('propStage'), h('button', {
                                        type: 'button',
                                        className: 'tbp-inline-trigger',
                                        'aria-label': subSt ? displayStageName(subSt.name) : t('propStage'),
                                        onClick: toggle,
                                      }, h(StageIcon, { category: subSt?.category ?? 'unstarted', color: subSt?.color, size: 12 })), 'top'),
                                    }),
                                    h('span', { className: 'tbp-card-id' }, subIdent),
                                    h('div', { className: 'tbp-list-main' },
                                      h('button', {
                                        type: 'button',
                                        className: `tbp-list-title-btn${subDone || subCancelled ? ' is-done' : ''}`,
                                        onClick: e => { e.stopPropagation(); handleSelectTask(sub.id) },
                                      }, sub.title)),
                                    h('div', { className: 'tbp-list-end', onClick: e => e.stopPropagation() },
                                      h(RuntimeBadge, { rt: subRt, onClick: subRt?.sessionId ? () => handleOpenSession(subRt.sessionId) : undefined }),
                                      isConfirmDel ? h('div', { className: 'tbp-sub-del-confirm' },
                                        h('button', {
                                          type: 'button',
                                          className: 'tbp-sub-del-yes',
                                          onClick: () => void handleDeleteSubtask(sub, { direct: true }),
                                        }, t('delete')),
                                        h('button', {
                                          type: 'button',
                                          className: 'tbp-sub-del-no',
                                          'aria-label': t('cancel'),
                                          onClick: () => setListDelSubId(null),
                                        }, h(IconCloseOutlineRegular, { size: 11 })))
                                        : h(React.Fragment, null,
                                          wrapTip(subHasSessions ? t('openChat') : t('startChat'), h('button', {
                                            type: 'button',
                                            className: 'tbp-inline-trigger tbp-quick-chat',
                                            'aria-label': subHasSessions ? t('openChat') : t('startChat'),
                                            onClick: e => { e.stopPropagation(); handleQuickChat(sub, e) },
                                          }, h(subHasSessions ? IconNewChatOutlineRegular : IconPlayOutlineRegular, { size: 12 })), 'top'),
                                          wrapTip(t('deleteSubtask'), h('button', {
                                            type: 'button',
                                            className: 'tbp-sub-del-btn',
                                            'aria-label': `${t('deleteSubtask')}: ${subIdent}`,
                                            onClick: () => {
                                              if (subNested) void handleDeleteSubtask(sub, { modal: true })
                                              else setListDelSubId(sub.id)
                                            },
                                          }, h(IconTrashOutlineRegular, { size: 12 })), 'top'))))
                                  })) : null)
                            }
                            return h(React.Fragment, null,
                              useVirtualizer && listSlice.shown.length > VIRTUAL_LIST_THRESHOLD
                                ? h(VirtualListGroupRows, { items: listSlice.shown, renderRow: renderListRow })
                                : listSlice.shown.map(renderListRow),
                              renderMoreBar(listSlice, 'is-list'))
                          })(),
                        renderQuickAdd(col)) : null)
                  })) : null,
              state && layout === 'focus' ? h(TriageFocusView, {
                tasks: triageTasks,
                selectedTask,
                focusedTaskId,
                state,
                runtime,
                stageById,
                projectById,
                tasksById,
                capabilities,
                subtasksCount,
                subtasksByParent,
                isParentExpanded,
                onToggleParentExpand: toggleParentExpand,
                onToggleSubtask: handleToggleSubtask,
                onDeleteSubtask: handleDeleteSubtask,
                projectStagesCache,
                projectFilter,
                hasActiveFacet,
                activeSessionId: selectedTask ? (activeSessionByTask[selectedTask.id] ?? null) : null,
                onSelectSessionId: sid => {
                  if (selectedTask) setActiveSessionByTask(prev => ({ ...prev, [selectedTask.id]: sid }))
                },
                detailsOpen: focusDetailsOpen,
                onToggleDetails: () => setFocusDetailsOpen(v => !v),
                mobileQueueMode: focusQueueMobileMode,
                onSetMobileQueueMode: setFocusQueueMobileMode,
                canEmbedChat,
                SessionProvider,
                renderSlot,
                onSelectTask: id => { setFocusedTaskId(id); store.selectTask(id) },
                onChangeStage: handleChangeStage,
                onChangePriority: handleChangePriority,
                onOpenSpecView: openSpecView,
                onPreviewImage: setLightbox,
                onOpenStartChat: (tk, opts) => openStartChat(tk, { stayOnBoard: canEmbedChat && (opts?.stayOnBoard ?? true) }),
                onLinkSession: handleLinkSession,
                onOpenParentPalette: tid => setPalette({ mode: 'parent', taskId: tid }),
                onOpenSession: handleOpenSession,
                onTaskContextMenu: openTaskContextMenu,
                onDeleteTask: tk => setDeleteTaskTarget(tk),
                showToast,
              }) : null,
              state && layout === 'routines' ? h(RoutinesView, {
                routines,
                scopedRoutines,
                filteredRoutines,
                routineTasksMap,
                projectById,
                labelById,
                stageById,
                runtime,
                now: routinesNow,
                projectFilter,
                routineFilter: effectiveRoutineFilter,
                onChangeRoutineFilter: setRoutineFilter,
                projectOnlyRoutines,
                onToggleProjectOnly: () => setProjectOnlyRoutines(v => !v),
                selectedRoutineId,
                pinBusyId,
                addingStarterKey,
                onSelectRoutine: handleSelectRoutine,
                onSelectTask: handleSelectTask,
                onRunRoutine: r => setRunRoutineTarget({ routine: r, initialMode: 'chat' }),
                onQuickAddToBoard: r => void handleQuickAddRoutineToBoard(r),
                onCreateRoutine: openNewRoutineModal,
                onQuickCreateStarter: st => void handleQuickCreateStarter(st),
                onEditRoutine: r => setRoutineFormState({ mode: 'edit', routine: r }),
                onDuplicateRoutine: openDuplicateRoutine,
                onTogglePin: r => void handleTogglePinRoutine(r),
                onDeleteRoutine: r => setDeleteRoutineTarget(r),
                onClearFilters: () => {
                  setSearch('')
                  setRoutineFilter('all')
                  setProjectOnlyRoutines(false)
                },
              }) : null),
            layout !== 'focus' && selectedTask && state && !specView ? h(TaskDetailDrawer, {
              task: selectedTask,
              state,
              runtime,
              tasksById,
              capabilities,
              drawerMode,
              onChangeDrawerMode: setDrawerMode,
              activeSessionId: activeSessionByTask[selectedTask.id] ?? null,
              onSelectSessionId: sid => setActiveSessionByTask(prev => ({ ...prev, [selectedTask.id]: sid })),
              canEmbedChat,
              SessionProvider,
              renderSlot,
              onClose: () => store.selectTask(null),
              onSelectTask: handleSelectTask,
              onOpenSpecView: openSpecView,
              onPreviewImage: setLightbox,
              onOpenStartChat: openStartChat,
              onLinkSession: handleLinkSession,
              onOpenParentPalette: tid => setPalette({ mode: 'parent', taskId: tid }),
              onOpenSession: handleOpenSession,
              backSessionId,
              backSessionTip,
              onTaskContextMenu: openTaskContextMenu,
              onDeleteTask: tk => setDeleteTaskTarget(tk),
              onSaveAsRoutine: openSaveTaskAsRoutine,
              showToast,
            }) : null,
            layout === 'routines' && !selectedTask && selectedRoutine && state && !specView ? h(RoutineDetailDrawer, {
              routine: selectedRoutine,
              runtime,
              tasks: routineTasksMap.get(selectedRoutine.id)?.all ?? [],
              stageById,
              projectById,
              labelById,
              now: routinesNow,
              pinBusy: pinBusyId === selectedRoutine.id,
              onClose: () => setSelectedRoutineId(null),
              onRunRoutine: r => setRunRoutineTarget({ routine: r, initialMode: 'chat' }),
              onQuickAddToBoard: r => void handleQuickAddRoutineToBoard(r),
              onEditRoutine: r => setRoutineFormState({ mode: 'edit', routine: r }),
              onDuplicateRoutine: openDuplicateRoutine,
              onTogglePin: r => void handleTogglePinRoutine(r),
              onDeleteRoutine: r => setDeleteRoutineTarget(r),
              onSelectTask: handleSelectTask,
              onPreviewImage: setLightbox,
            }) : null),
          selectedTask && state && specView ? h(TaskSpecView, {
            task: selectedTask,
            state,
            runtime,
            tasksById,
            capabilities,
            initialEdit: specView.edit,
            editNonce: specView.nonce,
            chatTriggerNonce: specView.chatTriggerNonce ?? 0,
            activeSessionId: activeSessionByTask[selectedTask.id] ?? null,
            onSelectSessionId: sid => setActiveSessionByTask(prev => ({ ...prev, [selectedTask.id]: sid })),
            canEmbedChat,
            SessionProvider,
            renderSlot,
            onCollapseToDrawer: collapseToDrawer,
            onCloseTask: () => { setSpecView(null); store.selectTask(null) },
            onSelectTask: handleSelectTask,
            onPreviewImage: setLightbox,
            onOpenStartChat: openStartChat,
            onLinkSession: handleLinkSession,
            onOpenParentPalette: tid => setPalette({ mode: 'parent', taskId: tid }),
            onOpenSession: handleOpenSession,
            backSessionId,
            backSessionTip,
            onTaskContextMenu: openTaskContextMenu,
            onDeleteTask: tk => setDeleteTaskTarget(tk),
            onSaveAsRoutine: openSaveTaskAsRoutine,
            onDirtyChange: handleSpecDirtyChange,
            leaveRef: specLeaveRef,
            showToast,
          }) : null,
          routineFormState && state ? h(RoutineFormModal, {
            mode: routineFormState.mode,
            routine: routineFormState.routine ? (routinesById.get(routineFormState.routine.id) ?? routineFormState.routine) : null,
            initial: routineFormState.initial ?? null,
            heading: routineFormState.heading ?? null,
            state,
            capabilities,
            onClose: () => setRoutineFormState(null),
            onSaved: saved => {
              if (saved?.id && layout === 'routines') handleSelectRoutine(saved.id)
            },
            showToast,
          }) : null,
          runRoutineTarget && state ? h(RunRoutineModal, {
            routine: routinesById.get(runRoutineTarget.routine.id) ?? runRoutineTarget.routine,
            initialMode: runRoutineTarget.initialMode ?? 'chat',
            state,
            capabilities,
            stageById,
            projectFilter,
            activeTasks: routineTasksMap.get(runRoutineTarget.routine.id)?.active ?? [],
            onClose: () => setRunRoutineTarget(null),
            onSelectTask: handleSelectTask,
            onLaunched: ({ mode: launchMode, taskId, sessionId }) => {
              if (!taskId) return
              setFocusedTaskId(taskId)
              if (launchMode === 'chat') {
                setSelectedRoutineId(null)
                if (sessionId) {
                  setActiveSessionByTask(prev => ({ ...prev, [taskId]: sessionId }))
                }
              }
            },
            showToast,
          }) : null,
          deleteRoutineTarget && state ? h(DeleteRoutineModal, {
            routine: routinesById.get(deleteRoutineTarget.id) ?? deleteRoutineTarget,
            onClose: () => setDeleteRoutineTarget(null),
            onDeleted: deletedId => {
              if (selectedRoutineId === deletedId) setSelectedRoutineId(null)
            },
            showToast,
          }) : null,
          newTaskInitial && state ? h(NewTaskModal, {
            state,
            capabilities,
            initial: newTaskInitial,
            onClose: () => setNewTaskInitial(null),
            onCreated: id => { if (id) setFocusedTaskId(id) },
            onPreviewImage: setLightbox,
            showToast,
          }) : null,
          startChatReq && state ? h(StartChatModal, {
            task: startChatReq.task,
            state,
            capabilities,
            stayOnBoard: Boolean(canEmbedChat && startChatReq.stayOnBoard),
            onStarted: res => {
              const newSid = res?.sessionId
              if (!newSid) return
              const tid = startChatReq.task.id
              setFocusedTaskId(tid)
              setActiveSessionByTask(prev => ({ ...prev, [tid]: newSid }))
              if (!canEmbedChat || !startChatReq.stayOnBoard) return
              store.selectTask(tid)
              if (specView) {
                setSpecView(prev => (prev ? { ...prev, chatTriggerNonce: (prev.chatTriggerNonce ?? 0) + 1 } : prev))
              } else if (layout === 'focus') {
                setFocusQueueMobileMode(false)
              } else {
                setDrawerMode(prev => (prev === 'split' ? 'split' : 'chat'))
              }
            },
            onClose: () => setStartChatReq(null),
            showToast,
          }) : null,
          newProjectOpen ? h(NewProjectModal, {
            onClose: () => setNewProjectOpen(false),
            onCreated: id => { if (id) setProjectFilter(id) },
            showToast,
          }) : null,
          stageFormState && state ? h(StageFormModal, {
            stage: stageFormState.stage,
            defaultProjectId: projectFilter === 'all' ? '' : projectFilter,
            projects: state.projects,
            onClose: () => setStageFormState(null),
            showToast,
          }) : null,
          deleteStageState && state ? h(DeleteStageModal, {
            stage: deleteStageState,
            state,
            onClose: () => setDeleteStageState(null),
            showToast,
          }) : null,
          deleteTaskTarget && state ? h(DeleteTaskModal, {
            task: tasksById.get(deleteTaskTarget.id) ?? deleteTaskTarget,
            state,
            onClose: () => setDeleteTaskTarget(null),
            onDeleted: deletedId => {
              if (selectedTaskId === deletedId || (selectedTaskId && !store.getSnapshot().state?.tasks?.some(tk => tk.id === selectedTaskId))) {
                setSpecView(null)
                store.selectTask(null)
              }
              if (focusedTaskId === deletedId) setFocusedTaskId(null)
            },
            showToast,
          }) : null,
          pendingDrop ? (pendingDrop.danger && RiskConfirmation
            ? h(RiskConfirmation, {
              open: true,
              title: pendingDrop.title,
              description: pendingDrop.description,
              acknowledgeLabel: t('ackConfirmDrop'),
              confirmLabel: pendingDrop.confirmLabel,
              cancelLabel: t('cancel'),
              busy: dropBusy,
              onCancel: () => { if (!dropBusy) setPendingDrop(null) },
              onConfirm: async () => {
                const target = pendingDrop
                if (!target || dropBusy) return
                setDropBusy(true)
                try {
                  await runMutate(target.op)
                } finally {
                  setDropBusy(false)
                  setPendingDrop(null)
                }
              },
            })
            : h(Modal, {
              open: true,
              tone: 'warning',
              title: pendingDrop.title,
              description: pendingDrop.description,
              closeLabel: t('cancel'),
              className: 'tbp-modal tbp-modal-md',
              contentClassName: 'tbp-modal-content',
              onClose: () => { if (!dropBusy) setPendingDrop(null) },
              footer: h(React.Fragment, null,
                h(Button, { variant: 'outline', disabled: dropBusy, 'data-modal-autofocus': true, onClick: () => setPendingDrop(null) }, t('cancel')),
                h(Button, {
                  variant: 'primary',
                  className: pendingDrop.danger ? 'tbp-danger-fill' : undefined,
                  disabled: dropBusy,
                  onClick: async () => {
                    const target = pendingDrop
                    if (!target || dropBusy) return
                    setDropBusy(true)
                    try {
                      await runMutate(target.op)
                    } finally {
                      setDropBusy(false)
                      setPendingDrop(null)
                    }
                  },
                }, pendingDrop.confirmLabel)),
            })) : null,
          h(ForceCompleteModal, {
            pending: pendingForceComplete,
            busy: forceCompleteBusy,
            onCancel: () => setPendingForceComplete(null),
            onConfirm: async () => {
              const target = pendingForceComplete
              if (!target || forceCompleteBusy) return
              setForceCompleteBusy(true)
              try {
                await runMutate({ ...target.op, forceComplete: true }, target.toastMsg)
              } finally {
                setForceCompleteBusy(false)
                setPendingForceComplete(null)
              }
            },
          }),
          manageOpen && state ? h(ManageModal, {
            state,
            initialScopeProjectId: projectFilter,
            onClose: () => setManageOpen(false),
            showToast,
          }) : null,
          palette && paletteTask && state ? h(QuickPalette, {
            mode: palette.mode,
            task: paletteTask,
            state,
            tasksById,
            onClose: () => setPalette(null),
            onMutate: runMutate,
            showToast,
          }) : null,
          ctxMenu && ctxMenuModel ? h(Menu, {
            key: `ctx-${ctxMenu.id}`,
            open: true,
            anchor: null,
            portal: true,
            dense: true,
            autoFocus: true,
            contextual: true,
            anchorPoint: { x: ctxMenu.x, y: ctxMenu.y },
            submenuBackLabel: t('menuBack'),
            returnFocus: () => ctxMenu.triggerEl,
            items: ctxMenuModel.items,
            onClose: () => setCtxMenu(null),
            onSelect: id => {
              setCtxMenu(null)
              ctxMenuModel.handlers.get(id)?.()
            },
          }) : null,
          lightbox && ImageLightbox ? h(ImageLightbox, {
            src: lightbox.src,
            alt: lightbox.alt || '',
            labels: { dialog: t('specLightboxDialog'), close: t('specLightboxClose') },
            onClose: () => setLightbox(null),
          }) : null,
          toast && Toast ? h(Toast, {
            key: `tbp-toast-${toast.id}`,
            text: toast.text,
            tone: toast.tone === 'error' ? undefined : 'success',
            icon: toast.tone === 'error' ? h(IconWarningTriangleOutlineRegular, { size: 16 }) : undefined,
            onDone: () => setToast(null),
          }) : null)
      }

      function GenerateTaskSettings({ state, disabled = false, showToast, onSaved, onError }) {
        useLocale()
        const [choices, setChoices] = React.useState(null)
        const [saving, setSaving] = React.useState(false)
        React.useEffect(() => {
          let active = true
          async function loadChoices() {
            try {
              const response = await ctx.remote.models.catalog()
              if (!active) return
              if (!response.ok) throw new Error(response.error.message)
              const groups = Array.isArray(response.value?.groups) ? response.value.groups : []
              const nativeGroups = groups.filter(g => g && !String(g.id ?? '').startsWith('acp-'))
              const modelMap = new Map()
              const options = nativeGroups.flatMap(group => (Array.isArray(group.models) ? group.models : []).map(model => {
                const label = `${model.name} · ${group.name}`
                const key = JSON.stringify({ provider: group.id, model: model.id })
                modelMap.set(key, model)
                return { value: key, label }
              }))
              setChoices({ modelMap, options })
            } catch {
              if (active) setChoices({ modelMap: new Map(), options: [] })
            }
          }
          void loadChoices()
          return () => { active = false }
        }, [])

        const saved = state?.settings?.generateModel ?? null
        const generateSubtasks = Boolean(state?.settings?.generateSubtasks)
        const modelValue = saved?.provider && saved?.model
          ? JSON.stringify({ provider: saved.provider, model: saved.model })
          : ''
        const autoLabel = choices === null
          ? t('genModelLoading')
          : choices.options.length > 0
            ? t('genModelAuto')
            : t('genModelUnavailable')
        const rawOptions = choices?.options ?? []
        const hasSavedInOpts = !modelValue || rawOptions.some(o => o.value === modelValue)
        const modelOptions = [
          { value: '', label: autoLabel },
          ...(!hasSavedInOpts && saved ? [{ value: modelValue, label: `${saved.model} · ${saved.provider}` }] : []),
          ...rawOptions,
        ]
        const activeModel = modelValue ? (choices?.modelMap?.get(modelValue) ?? null) : null
        const efforts = Array.isArray(activeModel?.reasoning?.efforts) ? activeModel.reasoning.efforts : []
        const defaultEffortId = activeModel?.reasoning?.defaultEffort
        const defaultEffortName = defaultEffortId
          ? (efforts.find(e => e.id === defaultEffortId)?.name ?? defaultEffortId)
          : ''
        const defaultEffortLabel = defaultEffortName
          ? tf('startEffortDefaultNamed', { name: defaultEffortName })
          : t('startEffortDefault')
        const effortValue = saved?.reasoningEffort ?? ''

        const saveSetting = async patch => {
          setSaving(true)
          try {
            await store.operate({ action: 'update_settings', ...patch })
            showToast?.(t('settingsSaved'))
            onSaved?.()
          } catch (err) {
            const msg = formatOpError(err, api.t)
            showToast?.(msg, 'error')
            onError?.(msg)
          } finally {
            setSaving(false)
          }
        }

        const handleModelChange = value => {
          if (!value) {
            void saveSetting({ generateModel: null })
            return
          }
          const parsed = JSON.parse(value)
          const nextModel = choices?.modelMap?.get(value)
          const nextEfforts = Array.isArray(nextModel?.reasoning?.efforts) ? nextModel.reasoning.efforts : []
          const keepEffort = effortValue && nextEfforts.some(e => e.id === effortValue)
          void saveSetting({ generateModel: keepEffort ? { ...parsed, reasoningEffort: effortValue } : parsed })
        }

        const handleEffortChange = value => {
          if (!saved?.provider || !saved?.model) return
          const next = value
            ? { provider: saved.provider, model: saved.model, reasoningEffort: value }
            : { provider: saved.provider, model: saved.model }
          void saveSetting({ generateModel: next })
        }

        const lock = disabled || saving
        return h('div', { className: 'tbp-tpl-card' },
          h('div', { className: 'tbp-tpl-head' },
            h('div', { className: 'tbp-tpl-head-row' },
              h('strong', null, t('genSettingsTitle'))),
            h('span', { className: 'tbp-tpl-sub' }, t('genSettingsHint'))),
          h('div', { className: 'tbp-set-row' },
            h('label', { htmlFor: 'tbp-gen-model', className: 'tbp-set-lbl' }, t('genModelLabel')),
            h('div', { className: 'tbp-set-select' },
              h(SelectField, {
                id: 'tbp-gen-model',
                ariaLabel: t('genModelLabel'),
                disabled: lock || (!choices?.options.length && !modelValue),
                options: modelOptions,
                value: modelValue,
                onChange: handleModelChange,
              }))),
          modelValue && efforts.length > 0 ? h('div', { className: 'tbp-set-row' },
            h('label', { htmlFor: 'tbp-gen-effort', className: 'tbp-set-lbl' }, t('startEffortLabel')),
            h('div', { className: 'tbp-set-select' },
              h(SelectField, {
                id: 'tbp-gen-effort',
                ariaLabel: t('startEffortLabel'),
                disabled: lock,
                options: [{ value: '', label: defaultEffortLabel }, ...efforts.map(e => ({ value: e.id, label: e.name || e.id }))],
                value: effortValue,
                onChange: handleEffortChange,
              }))) : null,
          h('div', { className: 'tbp-tpl-switch' },
            h('div', { className: 'tbp-tpl-head' },
              h('strong', null, t('genSubtasksLabel')),
              h('span', { className: 'tbp-tpl-sub' }, t('genSubtasksHint'))),
            h(Switch, {
              checked: generateSubtasks,
              disabled: lock,
              label: t('genSubtasksLabel'),
              onChange: val => void saveSetting({ generateSubtasks: val }),
            })))
      }

      function TaskGenerateModal({ sessionId, mode: initMode = 'create', targetTaskId: initTargetId = '', promptFirst = false, onClose, t: stT }) {
        useLocale()
        const tr = stT ?? api.t
        const snap = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
        const state = snap.state
        const genState = sessionId ? (snap.genBySession?.[sessionId] ?? null) : null
        const { activeTask } = api.resolveSession(snap, sessionId)
        const projects = state?.projects ?? []
        const cwd = api.cwdOf(sessionId)
        const stageById = React.useMemo(() => new Map((state?.stages ?? []).map(s => [s.id, s])), [state])
        const tasksById = React.useMemo(() => new Map((state?.tasks ?? []).map(tk => [tk.id, tk])), [state])
        const activeIdent = activeTask ? api.taskIdent(state, activeTask) : ''

        const validProjectId = pid => {
          if (!projects.length) return pid || ''
          return projects.some(p => p.id === pid) ? pid : projects[0].id
        }
        const resolveStage = (pid, curSid) => {
          if (!state?.stages?.length) return curSid || ''
          const stages = stagesForProject(state, pid)
          if (curSid && stages.some(s => s.id === curSid)) return curSid
          const prevCat = curSid ? stageById.get(curSid)?.category : null
          return (prevCat ? stages.find(s => s.category === prevCat)?.id : null)
            ?? stages.find(s => s.category === 'unstarted')?.id
            ?? stages[0]?.id
            ?? ''
        }
        const validLabelIds = (pid, ids) => {
          const list = Array.isArray(ids) ? ids.filter(Boolean) : []
          if (!state?.labels) return list
          const avail = new Set(labelsForProject(state, pid).map(l => l.id))
          return list.filter(id => avail.has(id))
        }
        const normalizeSubtasks = list => (Array.isArray(list) ? list : []).map((s, idx) => ({
          key: s?.key || `sub_${idx + 1}`,
          selected: s?.selected !== false,
          title: typeof s?.title === 'string' ? s.title : '',
          description: typeof s?.description === 'string' ? s.description : '',
          priority: PRIORITY_ORDER.includes(s?.priority) ? s.priority : 'none',
        }))
        const normalizeLinks = list => (Array.isArray(list) ? list : []).map((l, idx) => ({
          key: `${l?.kind || 'file'}:${l?.ref || idx}`,
          kind: l?.kind || 'file',
          ref: typeof l?.ref === 'string' ? l.ref : '',
          subtype: typeof l?.subtype === 'string' ? l.subtype : '',
          title: typeof l?.title === 'string' && l.title ? l.title : (l?.ref || ''),
          cwd: typeof l?.cwd === 'string' ? l.cwd : '',
          selected: l?.selected !== false,
        })).filter(l => l.ref)
        const normalizeNewLabels = list => (Array.isArray(list) ? list : [])
          .filter(l => l && typeof l.name === 'string' && l.name.trim())
          .map(l => ({ name: l.name.trim(), selected: Boolean(l.selected) }))

        const buildCreateTasks = d => {
          let boundUsed = false
          return (Array.isArray(d?.tasks) ? d.tasks : []).map((item, idx) => {
            const pid = validProjectId(item?.projectId)
            const sid = resolveStage(pid, item?.statusId)
            const sel = item?.selected !== false
            const wantsBind = Boolean(item?.bindSession) && Boolean(sessionId) && !boundUsed
            if (wantsBind && sel) boundUsed = true
            const rawParent = typeof item?.parentTaskId === 'string' ? item.parentTaskId : ''
            const parentOk = !rawParent || !state?.tasks?.length || tasksById.get(rawParent)?.projectId === pid
            return {
              key: item?.key || `draft_${idx + 1}`,
              selected: sel,
              title: typeof item?.title === 'string' ? item.title : '',
              description: typeof item?.description === 'string' ? item.description : '',
              projectId: pid,
              statusId: sid,
              priority: PRIORITY_ORDER.includes(item?.priority) ? item.priority : 'none',
              labelIds: validLabelIds(pid, item?.labelIds),
              suggestedNewLabels: normalizeNewLabels(item?.suggestedNewLabels),
              parentTaskId: parentOk ? rawParent : '',
              dueAt: typeof item?.dueAt === 'string' ? item.dueAt : '',
              subtasks: normalizeSubtasks(item?.subtasks),
              links: normalizeLinks(item?.links),
              bindSession: wantsBind,
            }
          })
        }

        const buildUpdateDraft = d => {
          const base = d?.base ?? {}
          const prop = d?.proposed ?? {}
          const pid = validProjectId(prop.projectId ?? base.projectId)
          const sid = resolveStage(pid, prop.statusId ?? base.statusId)
          const noteText = typeof prop.note === 'string' ? prop.note : ''
          return {
            title: typeof prop.title === 'string' ? prop.title : (base.title ?? ''),
            description: typeof prop.description === 'string' ? prop.description : (base.description ?? ''),
            projectId: pid,
            statusId: sid,
            priority: PRIORITY_ORDER.includes(prop.priority) ? prop.priority : (base.priority ?? 'none'),
            labelIds: validLabelIds(pid, prop.labelIds ?? base.labelIds),
            suggestedNewLabels: normalizeNewLabels(prop.suggestedNewLabels),
            dueAt: prop.dueAt === null ? '' : typeof prop.dueAt === 'string' ? prop.dueAt : (typeof base.dueAt === 'string' ? base.dueAt : ''),
            newSubtasks: normalizeSubtasks(prop.newSubtasks),
            newLinks: normalizeLinks(prop.newLinks),
            note: noteText,
            includeNote: Boolean(noteText.trim()),
          }
        }

        const genReady = genState?.status === 'ready' && genState.result?.draft
        const draft = genReady ? genState.result.draft : null
        const genAt = genReady ? (genState.generatedAt || genState.result?.generatedAt || 0) : 0
        const initSyncKey = draft ? `${genAt}:${draft.kind}:${draft.taskId ?? ''}:${state ? 1 : 0}` : ''
        const defaultIncludeSubtasks = Boolean(state?.settings?.generateSubtasks)

        const [preflight, setPreflight] = React.useState(Boolean(promptFirst))
        const [reqMode, setReqMode] = React.useState(initMode === 'update' && (initTargetId || activeTask) ? 'update' : 'create')
        const [focusInput, setFocusInput] = React.useState(genState?.focus ?? '')
        const [focusDraft, setFocusDraft] = React.useState(genState?.focus ?? '')
        const [includeSubtasks, setIncludeSubtasks] = React.useState(() => (
          typeof genState?.includeSubtasks === 'boolean' ? genState.includeSubtasks : defaultIncludeSubtasks
        ))
        const [createTasks, setCreateTasks] = React.useState(() => (draft?.kind === 'create' ? buildCreateTasks(draft) : []))
        const [activeIdx, setActiveIdx] = React.useState(0)
        const [updateDraft, setUpdateDraft] = React.useState(() => (draft?.kind === 'update' ? buildUpdateDraft(draft) : null))
        const [specViewMode, setSpecViewMode] = React.useState('diff')
        const [submitting, setSubmitting] = React.useState(false)
        const [commitErr, setCommitErr] = React.useState('')
        const [isConflict, setIsConflict] = React.useState(false)
        const syncedRef = React.useRef({ key: initSyncKey, dirty: false })
        const subtasksTouchedRef = React.useRef(false)
        const subSeqRef = React.useRef(1)

        React.useEffect(() => { if (!snap.loaded) void store.refresh({ sessionId }) }, [snap.loaded, sessionId])

        React.useEffect(() => {
          if (preflight && !subtasksTouchedRef.current && typeof genState?.includeSubtasks !== 'boolean') {
            setIncludeSubtasks(defaultIncludeSubtasks)
          }
        }, [preflight, defaultIncludeSubtasks, genState?.includeSubtasks])

        React.useEffect(() => {
          if (genState?.status === 'running') {
            setPreflight(false)
            setCommitErr('')
            setIsConflict(false)
          } else if (genState?.status === 'error') {
            setPreflight(false)
            setFocusInput(genState.focus ?? '')
            if (typeof genState.includeSubtasks === 'boolean') setIncludeSubtasks(genState.includeSubtasks)
          }
        }, [genState?.status, genState?.focus, genState?.includeSubtasks])

        React.useEffect(() => {
          if (!draft) return
          const syncKey = `${genAt}:${draft.kind}:${draft.taskId ?? ''}`
          const hydratedKey = `${syncKey}:${state ? 1 : 0}`
          if (syncedRef.current.key === hydratedKey) return
          if (syncedRef.current.key.startsWith(`${syncKey}:`) && syncedRef.current.dirty) return
          syncedRef.current = { key: hydratedKey, dirty: false }
          subtasksTouchedRef.current = false
          setFocusDraft(genState?.focus ?? '')
          setIncludeSubtasks(
            typeof genState?.includeSubtasks === 'boolean' ? genState.includeSubtasks : defaultIncludeSubtasks,
          )
          setCommitErr('')
          setIsConflict(false)
          if (draft.kind === 'create') {
            setCreateTasks(buildCreateTasks(draft))
            setActiveIdx(0)
            setUpdateDraft(null)
          } else if (draft.kind === 'update') {
            setUpdateDraft(buildUpdateDraft(draft))
            setSpecViewMode('diff')
            setCreateTasks([])
          }
        }, [draft, genAt, state, sessionId, genState?.focus, genState?.includeSubtasks, defaultIncludeSubtasks])

        const view = preflight && genState?.status !== 'running'
          ? 'preflight'
          : genState?.status === 'running'
            ? 'running'
            : genState?.status === 'error'
              ? 'error'
              : draft
                ? 'ready'
                : 'preflight'

        const triggerGenerate = (mode, targetTaskId, focus, withSubtasks = includeSubtasks) => {
          setPreflight(false)
          setCommitErr('')
          setIsConflict(false)
          syncedRef.current = { key: '', dirty: false }
          void store.generateFromSession({
            sessionId,
            mode,
            targetTaskId,
            focus,
            lang: activeLang(),
            cwd,
            includeSubtasks: Boolean(withSubtasks),
          })
        }

        const startFromPreflight = () => {
          const targetId = reqMode === 'update' ? (initTargetId || activeTask?.id || '') : ''
          triggerGenerate(targetId ? 'update' : 'create', targetId, focusInput, includeSubtasks)
        }

        const regenerate = () => {
          if (!draft || submitting) return
          const isUpd = draft.kind === 'update'
          triggerGenerate(isUpd ? 'update' : 'create', isUpd ? (draft.taskId || activeTask?.id || '') : '', focusDraft, includeSubtasks)
        }

        const markDirty = () => { syncedRef.current.dirty = true }

        const patchCreateTask = (idx, updater) => {
          markDirty()
          setCommitErr('')
          setCreateTasks(prev => prev.map((tk, i) => (i === idx ? updater(tk) : tk)))
        }

        const toggleCreateSelected = (idx, checked) => {
          markDirty()
          setCommitErr('')
          setCreateTasks(prev => prev.map((tk, i) => (i === idx ? { ...tk, selected: checked, bindSession: checked ? tk.bindSession : false } : tk)))
        }

        const setCreateBind = (idx, checked) => {
          markDirty()
          setCreateTasks(prev => prev.map((tk, i) => ({ ...tk, bindSession: i === idx ? checked : false })))
        }

        const changeCreateProject = (idx, nextPid) => {
          patchCreateTask(idx, tk => ({
            ...tk,
            projectId: nextPid,
            statusId: resolveStage(nextPid, tk.statusId),
            labelIds: validLabelIds(nextPid, tk.labelIds),
            parentTaskId: tk.parentTaskId && tasksById.get(tk.parentTaskId)?.projectId === nextPid ? tk.parentTaskId : '',
          }))
        }

        const patchUpdate = updater => {
          markDirty()
          setCommitErr('')
          setIsConflict(false)
          setUpdateDraft(prev => (prev ? updater(prev) : prev))
        }

        const changeUpdateProject = nextPid => {
          patchUpdate(u => ({
            ...u,
            projectId: nextPid,
            statusId: resolveStage(nextPid, u.statusId),
            labelIds: validLabelIds(nextPid, u.labelIds),
          }))
        }

        const updateDiff = React.useMemo(() => {
          if (!draft || draft.kind !== 'update' || !updateDraft) return null
          const base = draft.base ?? {}
          const sameIds = (a, b) => {
            const sa = [...(a ?? [])].toSorted()
            const sb = [...(b ?? [])].toSorted()
            return sa.length === sb.length && sa.every((v, i) => v === sb[i])
          }
          const title = (updateDraft.title ?? '') !== (base.title ?? '')
          const description = (updateDraft.description ?? '') !== (base.description ?? '')
          const projectId = (updateDraft.projectId ?? '') !== (base.projectId ?? '')
          const statusId = (updateDraft.statusId ?? '') !== (base.statusId ?? '')
          const priority = (updateDraft.priority ?? 'none') !== (base.priority ?? 'none')
          const dueAt = (updateDraft.dueAt || null) !== (base.dueAt || null)
          const hasNewLabels = updateDraft.suggestedNewLabels.some(l => l.selected)
          const labels = !sameIds(updateDraft.labelIds, validLabelIds(updateDraft.projectId, base.labelIds)) || hasNewLabels
          const subtasks = updateDraft.newSubtasks.some(s => s.selected && s.title.trim())
          const links = updateDraft.newLinks.some(l => l.selected && l.ref)
          const note = Boolean(updateDraft.includeNote && updateDraft.note.trim())
          const changedList = [
            title && 'title',
            description && 'description',
            projectId && 'projectId',
            statusId && 'statusId',
            priority && 'priority',
            dueAt && 'dueAt',
            labels && 'labels',
            subtasks && 'subtasks',
            links && 'links',
            note && 'note',
          ].filter(Boolean)
          return { title, description, projectId, statusId, priority, dueAt, labels, subtasks, links, note, changedList }
        }, [draft, updateDraft, state])

        const selectedCreateTasks = createTasks.filter(tk => tk.selected)
        const createValid = selectedCreateTasks.length > 0 && selectedCreateTasks.every(tk => tk.title.trim().length > 0)
        const updateValid = Boolean(updateDraft && updateDraft.title.trim().length > 0 && updateDiff && updateDiff.changedList.length > 0)
        const canSubmit = view === 'ready' && (draft?.kind === 'create' ? createValid : draft?.kind === 'update' ? updateValid : false)

        const handleCommit = async () => {
          if (!draft || submitting) return
          setCommitErr('')
          setIsConflict(false)
          if (draft.kind === 'create') {
            if (selectedCreateTasks.length === 0) { setCommitErr(t('genNeedSelection')); return }
            const badIdx = createTasks.findIndex(tk => tk.selected && !tk.title.trim())
            if (badIdx >= 0) { setActiveIdx(badIdx); setCommitErr(t('genNeedTitle')); return }
            setSubmitting(true)
            try {
              await store.operate({
                action: 'commit_generated_draft',
                kind: 'create',
                sessionId,
                ...(cwd ? { cwd } : {}),
                tasks: selectedCreateTasks.map(tk => ({
                  title: tk.title.trim(),
                  description: tk.description,
                  ...(tk.projectId ? { projectId: tk.projectId } : {}),
                  ...(tk.statusId ? { statusId: tk.statusId } : {}),
                  priority: tk.priority,
                  dueAt: tk.dueAt.trim() || null,
                  labelIds: tk.labelIds,
                  newLabels: tk.suggestedNewLabels.filter(l => l.selected && l.name.trim()).map(l => l.name.trim()),
                  parentTaskId: tk.parentTaskId || null,
                  links: tk.links.filter(l => l.selected && l.ref).map(l => ({
                    kind: l.kind,
                    ref: l.ref,
                    ...(l.subtype ? { subtype: l.subtype } : {}),
                    ...(l.title ? { title: l.title } : {}),
                    ...(l.cwd ? { cwd: l.cwd } : {}),
                  })),
                  bindSession: Boolean(tk.bindSession),
                  subtasks: tk.subtasks.filter(s => s.selected && s.title.trim()).map(s => ({
                    title: s.title.trim(),
                    description: s.description || '',
                    priority: s.priority || 'none',
                  })),
                })),
              })
              store.clearGenerate(sessionId)
              onClose()
            } catch (err) {
              setCommitErr(formatOpError(err, tr))
              setSubmitting(false)
            }
            return
          }
          if (draft.kind === 'update' && updateDraft && updateDiff) {
            if (!updateDraft.title.trim()) { setCommitErr(t('reqTitle')); return }
            if (updateDiff.changedList.length === 0) { setCommitErr(t('genNoChanges')); return }
            const patch = {}
            if (updateDiff.title) patch.title = updateDraft.title.trim()
            if (updateDiff.description) patch.description = updateDraft.description
            if (updateDiff.projectId && updateDraft.projectId) patch.projectId = updateDraft.projectId
            if (updateDiff.statusId && updateDraft.statusId) patch.statusId = updateDraft.statusId
            if (updateDiff.priority) patch.priority = updateDraft.priority
            if (updateDiff.dueAt) patch.dueAt = updateDraft.dueAt.trim() || null
            const newLabels = updateDraft.suggestedNewLabels.filter(l => l.selected && l.name.trim()).map(l => l.name.trim())
            if (updateDiff.labels || newLabels.length > 0) {
              patch.labelIds = updateDraft.labelIds
              if (newLabels.length > 0) patch.newLabels = newLabels
            }
            setSubmitting(true)
            try {
              await store.operate({
                action: 'commit_generated_draft',
                kind: 'update',
                taskId: draft.taskId,
                expectedVersion: draft.expectedVersion,
                sessionId,
                patch,
                newSubtasks: updateDraft.newSubtasks.filter(s => s.selected && s.title.trim()).map(s => ({
                  title: s.title.trim(),
                  description: s.description || '',
                  priority: s.priority || 'none',
                })),
                newLinks: updateDraft.newLinks.filter(l => l.selected && l.ref).map(l => ({
                  kind: l.kind,
                  ref: l.ref,
                  ...(l.subtype ? { subtype: l.subtype } : {}),
                  ...(l.title ? { title: l.title } : {}),
                  ...(l.cwd ? { cwd: l.cwd } : {}),
                })),
                note: updateDraft.includeNote ? updateDraft.note.trim() : '',
              })
              store.clearGenerate(sessionId)
              onClose()
            } catch (err) {
              setIsConflict(err?.status === 409 || err?.code === 'version_conflict')
              setCommitErr(formatOpError(err, tr))
              setSubmitting(false)
            }
          }
        }

        const handleConflictRegen = async () => {
          if (!draft || submitting) return
          setSubmitting(true)
          try { await store.refresh({ force: true, sessionId }) } catch {}
          setSubmitting(false)
          triggerGenerate('update', draft.taskId || activeTask?.id || '', focusDraft, includeSubtasks)
        }

        const onModalKeyDown = e => {
          if (isComposingEvent(e)) return
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            if (view === 'ready' && canSubmit && !submitting) {
              e.preventDefault()
              void handleCommit()
            } else if (view === 'preflight' && !submitting) {
              e.preventDefault()
              startFromPreflight()
            }
          }
        }

        const renderFieldHead = (label, htmlFor, modified, onRevert) => h('div', { className: 'tbp-gen-fhead' },
          h('span', { className: 'tbp-gen-flbl' },
            htmlFor ? h('label', { htmlFor }, label) : h('span', null, label),
            modified ? h('span', { className: 'tbp-gen-mod-dot', 'aria-hidden': true }) : null),
          modified && onRevert ? h('button', {
            type: 'button', className: 'tbp-gen-revert', disabled: submitting, onClick: onRevert,
          }, t('genRevert')) : null)

        const renderSubtasksEditor = (list, setList, heading) => h('div', { className: 'tbp-gen-sec' },
          h('div', { className: 'tbp-gen-sec-head' },
            h('span', { className: 'tbp-field-label' },
              heading,
              list.length > 0 ? h('span', { className: 'tbp-sec-cnt', style: { marginLeft: 6 } }, `${list.filter(s => s.selected).length}/${list.length}`) : null),
            h('button', {
              type: 'button',
              className: 'tbp-gen-add-btn',
              disabled: submitting,
              onClick: () => {
                const key = `sub_add_${subSeqRef.current++}`
                setList(prev => [...prev, { key, selected: true, title: '', description: '', priority: 'none' }])
              },
            }, h(IconPlusOutlineRegular, { size: 12 }), t('genAddSubtask'))),
          list.length > 0 ? h('div', { className: 'tbp-gen-sublist' },
            list.map((sub, si) => h('div', { key: sub.key, className: `tbp-gen-subrow${sub.selected ? '' : ' is-off'}` },
              Checkbox
                ? h(Checkbox, {
                  className: 'tbp-gen-ck',
                  checked: sub.selected,
                  disabled: submitting,
                  label: sub.title || t('genSubtaskPh'),
                  onChange: v => setList(prev => prev.map((x, j) => (j === si ? { ...x, selected: v } : x))),
                })
                : h('input', {
                  type: 'checkbox',
                  checked: sub.selected,
                  disabled: submitting,
                  'aria-label': sub.title || t('genSubtaskPh'),
                  onChange: e => setList(prev => prev.map((x, j) => (j === si ? { ...x, selected: e.target.checked } : x))),
                }),
              h(Input, {
                className: 'tbp-input tbp-gen-sub-in',
                value: sub.title,
                disabled: submitting,
                placeholder: t('genSubtaskPh'),
                'aria-label': t('genSubtaskPh'),
                onChange: e => setList(prev => prev.map((x, j) => (j === si ? { ...x, title: e.target.value } : x))),
              }),
              h('div', { className: 'tbp-gen-sub-prio' },
                h(SelectField, {
                  value: sub.priority,
                  disabled: submitting,
                  ariaLabel: t('propPriority'),
                  align: 'end',
                  options: PRIORITY_ORDER.map(p => ({
                    value: p,
                    label: t(`prio_${p}`),
                    icon: h(PriorityIcon, { priority: p, size: 11 }),
                  })),
                  onChange: val => setList(prev => prev.map((x, j) => (j === si ? { ...x, priority: val } : x))),
                })),
              h('button', {
                type: 'button',
                className: 'tbp-gen-del-btn',
                disabled: submitting,
                'aria-label': t('genRemoveSubtask'),
                onClick: () => setList(prev => prev.filter((_, j) => j !== si)),
              }, h(IconCloseOutlineRegular, { size: 12 }))))) : null)

        const renderLinksEditor = (list, setList, heading) => {
          if (!list.length) return null
          return h('div', { className: 'tbp-gen-sec' },
            h('div', { className: 'tbp-gen-sec-head' },
              h('span', { className: 'tbp-field-label' },
                heading,
                h('span', { className: 'tbp-sec-cnt', style: { marginLeft: 6 } }, `${list.filter(l => l.selected).length}/${list.length}`))),
            h('div', { className: 'tbp-gen-linklist' },
              list.map((lnk, li) => h('div', { key: lnk.key, className: `tbp-gen-linkrow${lnk.selected ? '' : ' is-off'}` },
                Checkbox
                  ? h(Checkbox, {
                    className: 'tbp-gen-ck',
                    checked: lnk.selected,
                    disabled: submitting,
                    label: lnk.title || lnk.ref,
                    onChange: v => setList(prev => prev.map((x, j) => (j === li ? { ...x, selected: v } : x))),
                  })
                  : h('input', {
                    type: 'checkbox',
                    checked: lnk.selected,
                    disabled: submitting,
                    'aria-label': lnk.title || lnk.ref,
                    onChange: e => setList(prev => prev.map((x, j) => (j === li ? { ...x, selected: e.target.checked } : x))),
                  }),
                h(ResourceIcon, { kind: lnk.kind, subtype: lnk.subtype, size: 14 }),
                h('div', { className: 'tbp-gen-link-txt' },
                  h('span', { className: 'tbp-gen-link-title' }, lnk.title),
                  lnk.ref !== lnk.title ? h('span', { className: 'tbp-gen-link-ref' }, lnk.ref) : null)))))
        }

        const renderLabelsPicker = (pid, labelIds, suggestedNewLabels, onToggleExisting, onToggleSuggested, headEl) => {
          const availLabels = labelsForProject(state, pid)
          if (availLabels.length === 0 && suggestedNewLabels.length === 0) return null
          return h('div', { className: 'tbp-field' },
            headEl ?? h('span', { className: 'tbp-field-label' }, t('propLabels')),
            h('div', { className: 'tbp-labels-grid' },
              availLabels.map(lbl => h('button', {
                key: lbl.id,
                type: 'button',
                className: 'tbp-label-toggle',
                style: { '--lbl-c': lbl.color },
                'aria-pressed': labelIds.includes(lbl.id),
                disabled: submitting,
                onClick: () => onToggleExisting(lbl.id),
              }, h('span', { className: 'tbp-label-dot' }), lbl.name)),
              suggestedNewLabels.map((nl, ni) => h('button', {
                key: `new:${nl.name}`,
                type: 'button',
                className: 'tbp-label-toggle is-suggested',
                'aria-pressed': nl.selected,
                disabled: submitting,
                onClick: () => onToggleSuggested(ni),
              }, `+ ${t('genNewLabelPrefix')}${nl.name}`))))
        }

        const parentOptionsFor = (pid, curParentId) => {
          const open = api.openTasksOf(state).filter(tk => (!pid || tk.projectId === pid))
          const list = []
          const seen = new Set()
          if (activeTask && (!pid || activeTask.projectId === pid)) {
            seen.add(activeTask.id)
            list.push(activeTask)
          }
          for (const tk of open) {
            if (seen.has(tk.id)) continue
            seen.add(tk.id)
            list.push(tk)
          }
          if (curParentId && !seen.has(curParentId)) {
            const existing = tasksById.get(curParentId)
            if (existing && (!pid || existing.projectId === pid)) list.push(existing)
          }
          return [
            { value: '', label: t('genNoParent') },
            ...list.slice(0, 60).map(tk => {
              const ident = api.taskIdent(state, tk)
              const suffix = activeTask && tk.id === activeTask.id ? ` (${t('genBoundTag')})` : ''
              return { value: tk.id, label: `${ident} · ${tk.title}${suffix}` }
            }),
          ]
        }

        const renderSubtasksOption = disabled => (Checkbox
          ? h(Checkbox, {
            className: 'tbp-gen-subopt',
            checked: includeSubtasks,
            disabled,
            label: t('genSubtasksLabel'),
            onChange: v => { subtasksTouchedRef.current = true; setIncludeSubtasks(v) },
          })
          : h('label', { className: 'tbp-gen-chk-lbl tbp-gen-subopt' },
            h('input', {
              type: 'checkbox',
              checked: includeSubtasks,
              disabled,
              onChange: e => { subtasksTouchedRef.current = true; setIncludeSubtasks(e.target.checked) },
            }),
            t('genSubtasksLabel')))

        const sp14 = IconSparkleRegular ? h(IconSparkleRegular, { size: 14 }) : null
        const modalTitle = view === 'ready' && draft?.kind === 'update'
          ? (draft.identifier ? tf('genUpdateTitleId', { id: draft.identifier }) : t('genUpdateTitle'))
          : view === 'preflight' && reqMode === 'update' && activeIdent
            ? tf('genUpdateTitleId', { id: activeIdent })
            : t('genTitle')

        let footer = null
        if (view === 'preflight') {
          footer = h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: submitting, onClick: onClose }, t('cancel')),
            h(Button, { variant: 'primary', icon: sp14, disabled: submitting, onClick: startFromPreflight }, t('genStartBtn')))
        } else if (view === 'running') {
          footer = h(React.Fragment, null,
            h(Button, { variant: 'outline', onClick: onClose }, t('genKeepBg')),
            h(Button, { variant: 'outline', onClick: () => { store.cancelGenerate(sessionId); onClose() } }, t('genCancelBtn')))
        } else if (view === 'error') {
          footer = h(React.Fragment, null,
            h(Button, { variant: 'outline', onClick: () => { store.clearGenerate(sessionId); onClose() } }, t('genDismiss')),
            h(Button, {
              variant: 'primary',
              icon: h(IconRefreshOutlineRegular, { size: 13 }),
              onClick: () => triggerGenerate(genState?.mode || initMode, genState?.targetTaskId || initTargetId || '', focusInput, includeSubtasks),
            }, t('genRetry')))
        } else if (view === 'ready') {
          const primaryLabel = submitting
            ? t('genSubmitting')
            : draft?.kind === 'update'
              ? t('genApplyUpdate')
              : selectedCreateTasks.length > 1
                ? tf('genCreateMany', { n: selectedCreateTasks.length })
                : t('genCreateOne')
          footer = h(React.Fragment, null,
            h(Button, {
              variant: 'ghost',
              className: 'tbp-gen-discard',
              disabled: submitting,
              onClick: () => { store.clearGenerate(sessionId); onClose() },
            }, t('genDiscard')),
            h(Button, { variant: 'outline', disabled: submitting, onClick: onClose }, t('genLater')),
            h(Button, { variant: 'primary', disabled: submitting || !canSubmit, onClick: () => void handleCommit() }, primaryLabel))
        }

        const curCreate = draft?.kind === 'create' ? (createTasks[Math.min(activeIdx, Math.max(0, createTasks.length - 1))] ?? null) : null
        const curCreateIdx = curCreate ? createTasks.indexOf(curCreate) : -1
        const resultMeta = genState?.result

        return h(Modal, {
          open: true,
          title: modalTitle,
          closeLabel: t('close'),
          className: `tbp-modal ${view === 'ready' ? 'tbp-modal-gen' : 'tbp-modal-lg'}`,
          contentClassName: 'tbp-modal-content',
          onClose: () => { if (!submitting) onClose() },
          footer,
        },
        h('div', { className: 'tbp-gen-body', onKeyDown: onModalKeyDown },
          view === 'preflight' ? h('div', { className: 'tbp-form', id: 'tbp-gen-preflight-panel' },
            activeTask && SegmentedTabs ? h(SegmentedTabs, {
              size: 'sm',
              label: t('genModeLabel'),
              value: reqMode,
              items: [
                { id: 'tbp-gm-create', panelId: 'tbp-gen-preflight-panel', value: 'create', label: t('genModeCreate') },
                { id: 'tbp-gm-update', panelId: 'tbp-gen-preflight-panel', value: 'update', label: tf('genModeUpdate', { id: activeIdent || activeTask.title }) },
              ],
              onChange: setReqMode,
            }) : null,
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-gen-pre-focus' }, t('genFocusLabel')),
              h(Input, {
                id: 'tbp-gen-pre-focus',
                className: 'tbp-input',
                value: focusInput,
                maxLength: 600,
                placeholder: t('genFocusPh'),
                onChange: e => setFocusInput(e.target.value),
                onKeyDown: e => {
                  if (e.key === 'Enter' && !isComposingEvent(e)) {
                    e.preventDefault()
                    startFromPreflight()
                  }
                },
              }),
              h('span', { className: 'tbp-tpl-hint' }, t('genPreflightHint'))),
            renderSubtasksOption(submitting)) : null,

          view === 'running' ? h('div', { className: 'tbp-gen-running' },
            h('div', { className: 'tbp-gen-run-head' },
              h('span', { className: 'tbp-gen-spark' }, IconSparkleRegular ? h(IconSparkleRegular, { size: 18 }) : null),
              h(TextShimmer, null, t('genRunningTitle'))),
            genState?.focus ? h('div', { className: 'tbp-gen-focus-echo' }, genState.focus) : null,
            h('p', { className: 'tbp-gen-hint' }, t('genRunningHint'))) : null,

          view === 'error' ? h('div', { className: 'tbp-form' },
            h('div', { className: 'tbp-gen-alert', role: 'alert' },
              h(IconWarningTriangleOutlineRegular, { size: 15 }),
              h('span', null, genState?.error || t('opFailed'))),
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-gen-err-focus' }, t('genFocusLabel')),
              h(Input, {
                id: 'tbp-gen-err-focus',
                className: 'tbp-input',
                value: focusInput,
                maxLength: 600,
                placeholder: t('genFocusPh'),
                onChange: e => setFocusInput(e.target.value),
                onKeyDown: e => {
                  if (e.key === 'Enter' && !isComposingEvent(e)) {
                    e.preventDefault()
                    triggerGenerate(genState?.mode || initMode, genState?.targetTaskId || initTargetId || '', focusInput, includeSubtasks)
                  }
                },
              })),
            renderSubtasksOption(submitting)) : null,

          view === 'ready' && draft ? h(React.Fragment, null,
            (resultMeta?.routeLabel || resultMeta?.summary) ? h('div', { className: 'tbp-gen-meta' },
              resultMeta?.routeLabel ? h(Tag, { tone: 'neutral', className: 'tbp-gen-route' },
                h('span', { className: 'tbp-gen-route-in' }, sp14, resultMeta.routeLabel)) : null,
              resultMeta?.summary ? h('span', { className: 'tbp-gen-summary' }, resultMeta.summary) : null) : null,

            h('div', { className: 'tbp-gen-refine' },
              h(Input, {
                className: 'tbp-input tbp-gen-refine-in',
                value: focusDraft,
                maxLength: 600,
                disabled: submitting,
                placeholder: t('genRefinePh'),
                'aria-label': t('genRefinePh'),
                onChange: e => setFocusDraft(e.target.value),
                onKeyDown: e => {
                  if (e.key === 'Enter' && !isComposingEvent(e)) {
                    e.preventDefault()
                    regenerate()
                  }
                },
              }),
              renderSubtasksOption(submitting),
              h(Button, {
                size: 'sm',
                variant: 'outline',
                disabled: submitting,
                icon: h(IconRefreshOutlineRegular, { size: 13 }),
                onClick: regenerate,
              }, t('genRegenerate'))),

            commitErr ? h('div', { className: 'tbp-gen-alert', role: 'alert' },
              h(IconWarningTriangleOutlineRegular, { size: 15 }),
              h('span', { style: { flex: 1 } }, commitErr),
              isConflict && draft.kind === 'update' ? h(Button, {
                size: 'sm', variant: 'outline', disabled: submitting, onClick: () => void handleConflictRegen(),
              }, t('genConflictRegen')) : null) : null,
            isConflict && draft.kind === 'update' && updateDraft ? (() => {
              const liveTask = tasksById.get(draft.taskId)
              if (!liveTask) return null
              const cDiffs = []
              if (liveTask.title !== updateDraft.title) {
                cDiffs.push({ path: `${draft.identifier || liveTask.id} · ${t('fTitle')}`, oldText: liveTask.title ?? '', newText: updateDraft.title })
              }
              if ((liveTask.description ?? '') !== (updateDraft.description ?? '')) {
                cDiffs.push({ path: t('genConflictDiffTitle'), oldText: liveTask.description ?? '', newText: updateDraft.description ?? '' })
              }
              return cDiffs.length > 0 ? renderNativeDiff(cDiffs, 14) : null
            })() : null,

            draft.kind === 'create' ? (
              createTasks.length === 0 ? h('div', { className: 'tbp-gen-empty' }, t('genEmptyDraft'))
                : h(React.Fragment, null,
                  createTasks.length > 1 ? h('div', { className: 'tbp-gen-strip-wrap' },
                    h('div', { className: 'tbp-gen-strip-meta' },
                      h('span', null, tf('genSelectedCount', { m: selectedCreateTasks.length, n: createTasks.length }))),
                    h('div', { className: 'tbp-gen-strip' },
                      createTasks.map((tk, idx) => h('div', {
                        key: tk.key,
                        className: 'tbp-gen-tab',
                        'data-active': idx === curCreateIdx ? 'true' : undefined,
                        'data-excluded': !tk.selected ? 'true' : undefined,
                      },
                      Checkbox
                        ? h(Checkbox, {
                          className: 'tbp-gen-ck',
                          checked: tk.selected,
                          disabled: submitting,
                          label: tk.title || tf('genTaskNum', { n: idx + 1 }),
                          onChange: v => toggleCreateSelected(idx, v),
                        })
                        : h('input', {
                          type: 'checkbox',
                          checked: tk.selected,
                          disabled: submitting,
                          'aria-label': tk.title || tf('genTaskNum', { n: idx + 1 }),
                          onChange: e => toggleCreateSelected(idx, e.target.checked),
                        }),
                      h('button', {
                        type: 'button',
                        className: 'tbp-gen-tab-btn',
                        onClick: () => setActiveIdx(idx),
                      }, tk.title.trim() || tf('genTaskNum', { n: idx + 1 })))))) : null,

                  curCreate ? h('div', { className: 'tbp-form tbp-gen-editor' },
                    h('div', { className: 'tbp-field' },
                      h('label', { htmlFor: 'tbp-gc-title' }, t('fTitle')),
                      h(Input, {
                        id: 'tbp-gc-title',
                        className: 'tbp-input',
                        value: curCreate.title,
                        disabled: submitting,
                        placeholder: t('titlePlaceholder'),
                        onChange: e => patchCreateTask(curCreateIdx, tk => ({ ...tk, title: e.target.value })),
                      })),
                    h('div', { className: 'tbp-form-grid' },
                      projects.length > 0 ? h('div', { className: 'tbp-field' },
                        h('label', { htmlFor: 'tbp-gc-proj' }, t('propProject')),
                        h(SelectField, {
                          id: 'tbp-gc-proj',
                          value: curCreate.projectId,
                          disabled: submitting,
                          options: projects.map(p => ({
                            value: p.id,
                            label: `${displayProjectName(p.name)} (${p.key})`,
                            icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
                          })),
                          onChange: val => changeCreateProject(curCreateIdx, val),
                        })) : null,
                      h('div', { className: 'tbp-field' },
                        h('label', { htmlFor: 'tbp-gc-stage' }, t('propStage')),
                        h(SelectField, {
                          id: 'tbp-gc-stage',
                          value: curCreate.statusId,
                          disabled: submitting,
                          options: stagesForProject(state, curCreate.projectId).map(s => ({
                            value: s.id,
                            label: displayStageName(s.name),
                            icon: h(StageIcon, { category: s.category, color: s.color, size: 13 }),
                          })),
                          onChange: val => patchCreateTask(curCreateIdx, tk => ({ ...tk, statusId: val })),
                        })),
                      h('div', { className: 'tbp-field' },
                        h('label', { htmlFor: 'tbp-gc-prio' }, t('propPriority')),
                        h(SelectField, {
                          id: 'tbp-gc-prio',
                          value: curCreate.priority,
                          disabled: submitting,
                          options: PRIORITY_ORDER.map(p => ({
                            value: p,
                            label: t(`prio_${p}`),
                            icon: h(PriorityIcon, { priority: p, size: 12 }),
                          })),
                          onChange: val => patchCreateTask(curCreateIdx, tk => ({ ...tk, priority: val })),
                        })),
                      h('div', { className: 'tbp-field' },
                        h('label', { htmlFor: 'tbp-gc-due' }, t('propDue')),
                        h('div', { className: 'tbp-due-row' },
                          h('input', {
                            id: 'tbp-gc-due',
                            type: 'date',
                            className: 'tbp-date-input',
                            'data-empty': curCreate.dueAt ? undefined : 'true',
                            value: curCreate.dueAt,
                            disabled: submitting,
                            onChange: e => patchCreateTask(curCreateIdx, tk => ({ ...tk, dueAt: e.target.value })),
                          }),
                          curCreate.dueAt ? wrapTip(t('clearDue'), h('button', {
                            type: 'button', className: 'tbp-btn', 'data-ghost': 'true', disabled: submitting, 'aria-label': t('clearDue'),
                            onClick: () => patchCreateTask(curCreateIdx, tk => ({ ...tk, dueAt: '' })),
                          }, h(IconCloseOutlineRegular, { size: 12 }))) : null))),
                    h('div', { className: 'tbp-field' },
                      h('label', { htmlFor: 'tbp-gc-parent' }, t('propParent')),
                      h(SelectField, {
                        id: 'tbp-gc-parent',
                        value: curCreate.parentTaskId,
                        disabled: submitting,
                        options: parentOptionsFor(curCreate.projectId, curCreate.parentTaskId),
                        onChange: val => patchCreateTask(curCreateIdx, tk => ({ ...tk, parentTaskId: val })),
                      })),
                    renderLabelsPicker(
                      curCreate.projectId,
                      curCreate.labelIds,
                      curCreate.suggestedNewLabels,
                      lblId => patchCreateTask(curCreateIdx, tk => ({
                        ...tk,
                        labelIds: tk.labelIds.includes(lblId) ? tk.labelIds.filter(x => x !== lblId) : [...tk.labelIds, lblId],
                      })),
                      nlIdx => patchCreateTask(curCreateIdx, tk => ({
                        ...tk,
                        suggestedNewLabels: tk.suggestedNewLabels.map((x, j) => (j === nlIdx ? { ...x, selected: !x.selected } : x)),
                      })),
                    ),
                    h('div', { className: 'tbp-field' },
                      h('label', { htmlFor: 'tbp-gc-spec' }, t('genSpecLabel')),
                      h('textarea', {
                        id: 'tbp-gc-spec',
                        className: 'tbp-desc tbp-gen-spec',
                        rows: 6,
                        value: curCreate.description,
                        disabled: submitting,
                        placeholder: t('genSpecPh'),
                        onChange: e => patchCreateTask(curCreateIdx, tk => ({ ...tk, description: e.target.value })),
                      })),
                    renderSubtasksEditor(
                      curCreate.subtasks,
                      fn => patchCreateTask(curCreateIdx, tk => ({ ...tk, subtasks: fn(tk.subtasks) })),
                      t('sectionSubtasks'),
                    ),
                    renderLinksEditor(
                      curCreate.links,
                      fn => patchCreateTask(curCreateIdx, tk => ({ ...tk, links: fn(tk.links) })),
                      t('sectionLinks'),
                    ),
                    sessionId ? h('div', { className: 'tbp-gen-bind' },
                      Checkbox
                        ? h(Checkbox, {
                          checked: curCreate.bindSession,
                          disabled: submitting || !curCreate.selected,
                          label: t('genBindSession'),
                          onChange: v => setCreateBind(curCreateIdx, v),
                        })
                        : h('label', { className: 'tbp-gen-chk-lbl' },
                          h('input', {
                            type: 'checkbox',
                            checked: curCreate.bindSession,
                            disabled: submitting || !curCreate.selected,
                            onChange: e => setCreateBind(curCreateIdx, e.target.checked),
                          }),
                          t('genBindSession')),
                      activeTask && curCreate.bindSession ? h('p', { className: 'tbp-gen-warn' }, tf('bindReplaceHint', { id: activeIdent })) : null) : null) : null)
            ) : null,

            draft.kind === 'update' && updateDraft && updateDiff ? (() => {
              const baseProj = projects.find(p => p.id === draft.base?.projectId)
              const nextProj = projects.find(p => p.id === updateDraft.projectId)
              const baseStage = stageById.get(draft.base?.statusId)
              const nextStage = stageById.get(updateDraft.statusId)
              const labelNameById = new Map((state?.labels ?? []).map(l => [l.id, l.name]))
              const baseLblNames = validLabelIds(updateDraft.projectId, draft.base?.labelIds).map(id => labelNameById.get(id) || id)
              const nextLblNames = [
                ...updateDraft.labelIds.map(id => labelNameById.get(id) || id),
                ...updateDraft.suggestedNewLabels.filter(l => l.selected).map(l => `+${l.name}`),
              ]
              const specDiffEntry = updateDiff.description
                ? [{ path: `${draft.identifier || 'Task'} · Spec`, oldText: draft.base?.description ?? '', newText: updateDraft.description ?? '' }]
                : []
              const specTotals = safeDiffTotals(specDiffEntry)
              const renderDelta = (beforeText, afterText) => h('div', { className: 'tbp-gen-delta' },
                h('span', { className: 'tbp-gen-delta-old' }, `${t('genWasPrefix')} ${beforeText || t('diffEmptyValue')}`),
                afterText !== undefined ? h('span', { className: 'tbp-gen-delta-arr', 'aria-hidden': true }, '→') : null,
                afterText !== undefined ? h('span', { className: 'tbp-gen-delta-new' }, afterText || t('diffEmptyValue')) : null)
              return h('div', { className: 'tbp-form tbp-gen-editor' },
                h('div', { className: 'tbp-gen-upd-head' },
                  draft.identifier ? h(Tag, { tone: 'info' }, draft.identifier) : null,
                  updateDiff.changedList.length > 0 ? h('div', { className: 'tbp-gen-chips' },
                    h('span', { className: 'tbp-gen-chips-lbl' }, t('genChangedPrefix')),
                    updateDiff.changedList.map(k => h(Tag, { key: k, tone: 'outline' }, t(`genField_${k}`)))) : h('span', { className: 'tbp-tpl-hint' }, t('genNoChanges'))),
                h('div', { className: 'tbp-field' },
                  renderFieldHead(t('fTitle'), 'tbp-gu-title', updateDiff.title, () => patchUpdate(u => ({ ...u, title: draft.base?.title ?? '' }))),
                  updateDiff.title ? renderDelta(draft.base?.title ?? '') : null,
                  h(Input, {
                    id: 'tbp-gu-title',
                    className: 'tbp-input',
                    value: updateDraft.title,
                    disabled: submitting,
                    placeholder: t('titlePlaceholder'),
                    onChange: e => patchUpdate(u => ({ ...u, title: e.target.value })),
                  })),
                h('div', { className: 'tbp-form-grid' },
                  projects.length > 0 ? h('div', { className: 'tbp-field' },
                    renderFieldHead(t('propProject'), 'tbp-gu-proj', updateDiff.projectId, () => patchUpdate(u => {
                      const bPid = draft.base?.projectId ?? ''
                      return {
                        ...u,
                        projectId: bPid,
                        statusId: resolveStage(bPid, draft.base?.statusId),
                        labelIds: validLabelIds(bPid, u.labelIds),
                      }
                    })),
                    updateDiff.projectId ? renderDelta(baseProj ? `${baseProj.name} (${baseProj.key})` : '', nextProj ? `${nextProj.name} (${nextProj.key})` : '') : null,
                    h(SelectField, {
                      id: 'tbp-gu-proj',
                      value: updateDraft.projectId,
                      disabled: submitting,
                      options: projects.map(p => ({
                        value: p.id,
                        label: `${displayProjectName(p.name)} (${p.key})`,
                        icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
                      })),
                      onChange: changeUpdateProject,
                    })) : null,
                  h('div', { className: 'tbp-field' },
                    renderFieldHead(
                      t('propStage'),
                      'tbp-gu-stage',
                      updateDiff.statusId,
                      stagesForProject(state, updateDraft.projectId).some(s => s.id === draft.base?.statusId)
                        ? () => patchUpdate(u => ({ ...u, statusId: draft.base?.statusId ?? u.statusId }))
                        : null,
                    ),
                    updateDiff.statusId ? renderDelta(displayStageName(baseStage?.name ?? ''), displayStageName(nextStage?.name ?? '')) : null,
                    h(SelectField, {
                      id: 'tbp-gu-stage',
                      value: updateDraft.statusId,
                      disabled: submitting,
                      options: stagesForProject(state, updateDraft.projectId).map(s => ({
                        value: s.id,
                        label: displayStageName(s.name),
                        icon: h(StageIcon, { category: s.category, color: s.color, size: 13 }),
                      })),
                      onChange: val => patchUpdate(u => ({ ...u, statusId: val })),
                    })),
                  h('div', { className: 'tbp-field' },
                    renderFieldHead(t('propPriority'), 'tbp-gu-prio', updateDiff.priority, () => patchUpdate(u => ({ ...u, priority: draft.base?.priority ?? 'none' }))),
                    updateDiff.priority ? renderDelta(t(`prio_${draft.base?.priority ?? 'none'}`), t(`prio_${updateDraft.priority}`)) : null,
                    h(SelectField, {
                      id: 'tbp-gu-prio',
                      value: updateDraft.priority,
                      disabled: submitting,
                      options: PRIORITY_ORDER.map(p => ({
                        value: p,
                        label: t(`prio_${p}`),
                        icon: h(PriorityIcon, { priority: p, size: 12 }),
                      })),
                      onChange: val => patchUpdate(u => ({ ...u, priority: val })),
                    })),
                  h('div', { className: 'tbp-field' },
                    renderFieldHead(t('propDue'), 'tbp-gu-due', updateDiff.dueAt, () => patchUpdate(u => ({ ...u, dueAt: draft.base?.dueAt ?? '' }))),
                    updateDiff.dueAt ? renderDelta(draft.base?.dueAt || '', updateDraft.dueAt || '') : null,
                    h('div', { className: 'tbp-due-row' },
                      h('input', {
                        id: 'tbp-gu-due',
                        type: 'date',
                        className: 'tbp-date-input',
                        'data-empty': updateDraft.dueAt ? undefined : 'true',
                        value: updateDraft.dueAt,
                        disabled: submitting,
                        onChange: e => patchUpdate(u => ({ ...u, dueAt: e.target.value })),
                      }),
                      updateDraft.dueAt ? wrapTip(t('clearDue'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true', disabled: submitting, 'aria-label': t('clearDue'),
                        onClick: () => patchUpdate(u => ({ ...u, dueAt: '' })),
                      }, h(IconCloseOutlineRegular, { size: 12 }))) : null))),
                renderLabelsPicker(
                  updateDraft.projectId,
                  updateDraft.labelIds,
                  updateDraft.suggestedNewLabels,
                  lblId => patchUpdate(u => ({
                    ...u,
                    labelIds: u.labelIds.includes(lblId) ? u.labelIds.filter(x => x !== lblId) : [...u.labelIds, lblId],
                  })),
                  nlIdx => patchUpdate(u => ({
                    ...u,
                    suggestedNewLabels: u.suggestedNewLabels.map((x, j) => (j === nlIdx ? { ...x, selected: !x.selected } : x)),
                  })),
                  h(React.Fragment, null,
                    renderFieldHead(t('propLabels'), null, updateDiff.labels, () => patchUpdate(u => ({
                      ...u,
                      labelIds: validLabelIds(u.projectId, draft.base?.labelIds),
                      suggestedNewLabels: u.suggestedNewLabels.map(x => ({ ...x, selected: false })),
                    }))),
                    updateDiff.labels ? renderDelta(baseLblNames.join(', '), nextLblNames.join(', ')) : null),
                ),
                h('div', { className: 'tbp-field' },
                  h('div', { className: 'tbp-gen-fhead' },
                    h('span', { className: 'tbp-gen-flbl' },
                      h('label', { htmlFor: 'tbp-gu-spec' }, t('genSpecLabel')),
                      updateDiff.description ? h('span', { className: 'tbp-gen-mod-dot', 'aria-hidden': true }) : null,
                      specTotals ? h('span', { className: 'tbp-diff-stats' },
                        specTotals.added > 0 ? h('span', { className: 'tbp-diff-add' }, `+${specTotals.added}`) : null,
                        specTotals.removed > 0 ? h('span', { className: 'tbp-diff-del' }, `-${specTotals.removed}`) : null) : null),
                    h('div', { className: 'tbp-gen-fhead-acts' },
                      updateDiff.description && DiffBlock ? h('div', { className: 'tbp-gen-mode-tabs', role: 'tablist' },
                        h('button', {
                          type: 'button',
                          role: 'tab',
                          'aria-selected': specViewMode === 'diff',
                          className: `tbp-gen-mode-btn${specViewMode === 'diff' ? ' is-active' : ''}`,
                          onClick: () => setSpecViewMode('diff'),
                        }, t('genViewDiff')),
                        h('button', {
                          type: 'button',
                          role: 'tab',
                          'aria-selected': specViewMode === 'edit',
                          className: `tbp-gen-mode-btn${specViewMode === 'edit' ? ' is-active' : ''}`,
                          onClick: () => setSpecViewMode('edit'),
                        }, t('genViewEdit'))) : null,
                      updateDiff.description ? h('button', {
                        type: 'button',
                        className: 'tbp-gen-revert',
                        disabled: submitting,
                        onClick: () => patchUpdate(u => ({ ...u, description: draft.base?.description ?? '' })),
                      }, t('genRevert')) : null)),
                  updateDiff.description && DiffBlock && specViewMode === 'diff'
                    ? renderNativeDiff(specDiffEntry, 18)
                    : h('textarea', {
                      id: 'tbp-gu-spec',
                      className: 'tbp-desc tbp-gen-spec',
                      rows: 6,
                      value: updateDraft.description,
                      disabled: submitting,
                      placeholder: t('genSpecPh'),
                      onChange: e => patchUpdate(u => ({ ...u, description: e.target.value })),
                    })),
                renderSubtasksEditor(
                  updateDraft.newSubtasks,
                  fn => patchUpdate(u => ({ ...u, newSubtasks: fn(u.newSubtasks) })),
                  t('genNewSubtasks'),
                ),
                renderLinksEditor(
                  updateDraft.newLinks,
                  fn => patchUpdate(u => ({ ...u, newLinks: fn(u.newLinks) })),
                  t('genNewLinks'),
                ),
                (draft.proposed?.note || updateDraft.note) ? h('div', { className: 'tbp-gen-sec' },
                  Checkbox
                    ? h(Checkbox, {
                      checked: updateDraft.includeNote,
                      disabled: submitting,
                      label: t('genAppendNote'),
                      onChange: v => patchUpdate(u => ({ ...u, includeNote: v })),
                    })
                    : h('label', { className: 'tbp-gen-chk-lbl' },
                      h('input', {
                        type: 'checkbox',
                        checked: updateDraft.includeNote,
                        disabled: submitting,
                        onChange: e => patchUpdate(u => ({ ...u, includeNote: e.target.checked })),
                      }),
                      t('genAppendNote')),
                  h('textarea', {
                    className: 'tbp-desc',
                    rows: 3,
                    value: updateDraft.note,
                    disabled: submitting || !updateDraft.includeNote,
                    placeholder: t('genNotePh'),
                    'aria-label': t('genAppendNote'),
                    onChange: e => patchUpdate(u => ({ ...u, note: e.target.value })),
                  })) : null)
            })() : null) : null))
      }

      function TaskActionModal({ sessionId = '', messageId = '', initialTitle = '', initialBody = '', allowNote = true, onClose, onNotice }) {
        useLocale()
        const snap = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
        const { activeTask } = api.resolveSession(snap, sessionId)
        const cwd = api.cwdOf(sessionId) ?? ''
        const [lightbox, setLightbox] = React.useState(null)

        React.useEffect(() => { if (!snap.loaded) void store.refresh({ sessionId }) }, [snap.loaded, sessionId])

        const initial = React.useMemo(
          () => ({ title: initialTitle, description: initialBody }),
          [initialTitle, initialBody],
        )

        return h(React.Fragment, null,
          h(TaskComposerModal, {
            state: snap.state,
            capabilities: snap.capabilities,
            initial,
            sessionId,
            cwd,
            activeTask,
            allowNote,
            messageId,
            onClose,
            onPreviewImage: setLightbox,
            showToast: onNotice,
          }),
          lightbox && ImageLightbox ? h(ImageLightbox, {
            src: lightbox.src,
            alt: lightbox.alt || '',
            labels: { dialog: t('specLightboxDialog'), close: t('specLightboxClose') },
            onClose: () => setLightbox(null),
          }) : null)
      }

      function TaskPeekModal({ taskRef, sessionId = '', onClose, onNotice }) {
        useLocale()
        const snap = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
        const state = snap?.state ?? null
        const runtime = snap?.runtime ?? {}
        const capabilities = snap?.capabilities ?? {}
        const [curRef, setCurRef] = React.useState(taskRef)
        const [history, setHistory] = React.useState([])
        const [lightbox, setLightbox] = React.useState(null)
        const [startChatTask, setStartChatTask] = React.useState(null)
        const [parentPaletteId, setParentPaletteId] = React.useState(null)
        const [deleteTaskTarget, setDeleteTaskTarget] = React.useState(null)
        const [bindBusy, setBindBusy] = React.useState(false)

        React.useEffect(() => {
          setCurRef(taskRef)
          setHistory([])
        }, [taskRef])

        const tasksById = React.useMemo(
          () => new Map((state?.tasks ?? []).map(tk => [tk.id, tk])),
          [state],
        )
        const task = React.useMemo(() => {
          if (!state?.tasks || !curRef) return null
          const key = String(curRef).trim()
          if (!key) return null
          const direct = tasksById.get(key)
          if (direct) return direct
          const up = key.toUpperCase()
          const projById = new Map((state.projects ?? []).map(p => [p.id, p]))
          return state.tasks.find(tk => `${projById.get(tk.projectId)?.key ?? 'TASK'}-${tk.number}`.toUpperCase() === up) ?? null
        }, [state, tasksById, curRef])

        React.useEffect(() => {
          if (!snap?.loaded || (!task && curRef)) {
            void store.refresh?.({ force: !task, sessionId })
          }
        }, [snap?.loaded, task, curRef, sessionId])

        const project = task && state
          ? (state.projects.find(p => p.id === task.projectId) ?? state.projects[0] ?? null)
          : null
        const identifier = task ? `${project?.key ?? 'TASK'}-${task.number}` : String(curRef ?? '')
        const modalTitle = task
          ? (project?.name ? `${displayProjectName(project.name)} · ${identifier}` : identifier)
          : (snap?.loading || !snap?.loaded ? t('loading') : identifier || t('boardTitle'))

        const prevId = history.length > 0 ? history[history.length - 1] : null
        const prevTask = prevId ? tasksById.get(prevId) ?? null : null
        const prevProj = prevTask && state ? (state.projects.find(p => p.id === prevTask.projectId) ?? null) : null
        const prevIdent = prevTask ? `${prevProj?.key ?? 'TASK'}-${prevTask.number}` : ''

        const activeBoundTaskId = sessionId && state?.sessionLinks?.[sessionId]?.activeTaskId
          ? state.sessionLinks[sessionId].activeTaskId
          : null
        const isBoundToCurrent = Boolean(task && sessionId && activeBoundTaskId === task.id)

        const pushPeekTask = nextId => {
          if (!nextId || nextId === task?.id) return
          if (task?.id) setHistory(prev => [...prev.slice(-15), task.id])
          setCurRef(nextId)
        }
        const popPeekTask = () => {
          if (history.length === 0) return
          const prev = history[history.length - 1]
          setHistory(hList => hList.slice(0, -1))
          setCurRef(prev)
        }
        const jumpToBoard = () => {
          const targetId = task?.id ?? curRef
          onClose?.()
          store.openBoard(targetId, true, sessionId)
        }
        const handleBindCurrent = async () => {
          if (!task || !sessionId || bindBusy) return
          setBindBusy(true)
          const res = await execOp({ action: 'set_session_active_task', sessionId, taskId: task.id })
          setBindBusy(false)
          if (!res.ok) onNotice?.(`${t('opFailed')}: ${res.message}`, 'error')
          else onNotice?.(t('peekBoundToast'))
        }
        const handlePeekMutate = async (op, toastMsg = null) => {
          const res = await execOp(op)
          if (!res.ok) {
            onNotice?.(`${t('opFailed')}: ${res.message}`, 'error')
            return false
          }
          if (toastMsg) onNotice?.(toastMsg)
          return true
        }
        const parentPaletteTask = parentPaletteId ? tasksById.get(parentPaletteId) ?? null : null

        return h(React.Fragment, null,
          h(Modal, {
            open: true,
            title: modalTitle,
            closeLabel: t('close'),
            className: 'tbp-modal tbp-modal-gen tbp-peek-modal',
            contentClassName: 'tbp-modal-content tbp-peek-content',
            onClose,
            footer: h('div', { className: 'tbp-peek-foot' },
              h('div', { className: 'tbp-peek-foot-l' },
                task && sessionId
                  ? (isBoundToCurrent
                    ? h(Tag, { tone: 'info' }, t('peekBoundChat'))
                    : h(Button, {
                      size: 'sm',
                      variant: 'ghost',
                      disabled: bindBusy,
                      icon: h(IconLinkOutlineRegular, { size: 12 }),
                      onClick: () => void handleBindCurrent(),
                    }, t('peekBindChat')))
                  : null),
              h('div', { className: 'tbp-peek-foot-r' },
                h(Button, { size: 'sm', variant: 'outline', onClick: onClose }, t('close')),
                h(Button, {
                  size: 'sm',
                  variant: 'primary',
                  icon: h(IconRightUpOutlineRegular, { size: 12 }),
                  onClick: jumpToBoard,
                }, t('peekOpenBoard')))),
          },
          prevIdent ? h('div', { className: 'tbp-peek-hist' },
            h('button', {
              type: 'button',
              className: 'tbp-btn tbp-spec-back-btn',
              'data-ghost': 'true',
              onClick: popPeekTask,
            }, h(IconChevronLeftOutlineRegular, { size: 13 }), tf('peekBackPrev', { id: prevIdent }))) : null,
          task && state
            ? h(TaskDetailsBody, {
              task,
              state,
              runtime,
              tasksById,
              capabilities,
              onOpenSpecView: jumpToBoard,
              onPreviewImage: setLightbox,
              canEmbedChat: false,
              activeSessionId: sessionId || null,
              onFocusEmbeddedSession: null,
              onSelectTask: pushPeekTask,
              onOpenStartChat: tk => setStartChatTask(tk),
              onOpenParentPalette: tid => setParentPaletteId(tid),
              onOpenSession: sid => {
                onClose?.()
                if (sid && sid !== sessionId) openSession?.(sid)
              },
              onDeleteTask: tk => setDeleteTaskTarget(tk),
              showToast: onNotice,
              className: 'tbp-peek-body',
            })
            : h('div', { className: 'tbp-peek-empty' }, (!snap?.loaded || snap?.loading) ? t('loading') : t('peekNotFound'))),
          startChatTask && state ? h(StartChatModal, {
            task: startChatTask,
            state,
            capabilities,
            stayOnBoard: false,
            onStarted: () => {
              setStartChatTask(null)
              onClose?.()
            },
            onClose: () => setStartChatTask(null),
            showToast: onNotice,
          }) : null,
          parentPaletteTask && state ? h(QuickPalette, {
            mode: 'parent',
            task: parentPaletteTask,
            state,
            tasksById,
            onClose: () => setParentPaletteId(null),
            onMutate: handlePeekMutate,
            showToast: onNotice,
          }) : null,
          deleteTaskTarget && state ? h(DeleteTaskModal, {
            task: tasksById.get(deleteTaskTarget.id) ?? deleteTaskTarget,
            state,
            onClose: () => setDeleteTaskTarget(null),
            onDeleted: deletedId => {
              if (deletedId === task?.id) {
                if (history.length > 0) popPeekTask()
                else onClose?.()
              }
            },
            showToast: onNotice,
          }) : null,
          lightbox && ImageLightbox ? h(ImageLightbox, {
            src: lightbox.src,
            alt: lightbox.alt || '',
            labels: { dialog: t('specLightboxDialog'), close: t('specLightboxClose') },
            onClose: () => setLightbox(null),
          }) : null)
      }

      function UnlinkConfirmModal({ sessionId, taskId, ident, title, onClose, t: stT }) {
        const tr = stT ?? api.t
        const [busy, setBusy] = React.useState(false)
        const [err, setErr] = React.useState('')
        const confirm = async () => {
          if (busy) return
          setBusy(true); setErr('')
          try {
            await store.operate({ action: 'unlink_session', sessionId, taskId })
            onClose()
          } catch (e) {
            setErr(formatOpError(e, tr))
            setBusy(false)
          }
        }
        return h(Modal, {
          open: true,
          tone: 'warning',
          title: api.tf(tr, 'unlinkTitle', { id: ident }),
          description: api.tf(tr, 'unlinkDesc', { title }),
          closeLabel: tr('cancel'),
          className: 'tbc-modal tbc-modal-sm',
          contentClassName: 'tbc-modal-content',
          onClose: () => { if (!busy) onClose() },
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, 'data-modal-autofocus': true, onClick: onClose }, tr('cancel')),
            h(Button, { variant: 'primary', className: 'tbc-danger-fill', disabled: busy, onClick: () => void confirm() }, tr('unlink'))),
        }, err ? h('p', { className: 'tbc-er', role: 'alert' }, err) : null)
      }

      function OverlayModal(props) {
        if (props?.kind === 'unlink') return h(UnlinkConfirmModal, props)
        if (props?.kind === 'generate') return h(TaskGenerateModal, props)
        if (props?.kind === 'peek') return h(TaskPeekModal, { key: String(props.taskRef ?? ''), ...props })
        return h(TaskActionModal, props)
      }

      function SettingsSection({ close, t: stT }) {
        useLocale()
        const tr = stT ?? api.t
        const state = api.useSlice(store, snap => snap.state)
        const turnEndMove = resolveTurnEndMove(state?.settings)
        const loaded = api.useSlice(store, snap => snap.loaded)
        const [busy, setBusy] = React.useState(false)
        const [status, setStatus] = React.useState('')
        const [err, setErr] = React.useState('')
        React.useEffect(() => { if (!store.getSnapshot().loaded) void store.refresh() }, [])

        const onChangeTurnEnd = async mode => {
          setBusy(true); setErr(''); setStatus('')
          try {
            await store.operate({ action: 'update_settings', turnEndMove: mode })
            setStatus(t('setSaved'))
          } catch (e) {
            setErr(formatOpError(e, tr))
          } finally { setBusy(false) }
        }

        return h('div', { className: 'tbc-set' },
          h('div', { className: 'tbc-set-head' },
            h('h3', null, t('setTitle')),
            h('p', null, t('setDesc'))),
          h('div', { className: 'tbc-set-card tbp-set-row' },
            h('div', { className: 'tbc-set-copy' },
              h('strong', null, t('setTurnEndMove')),
              h('span', null, t('setTurnEndMoveHint'))),
            h('div', { className: 'tbp-set-select' },
              h(SelectField, {
                value: turnEndMove,
                disabled: busy || !loaded,
                align: 'end',
                ariaLabel: t('setTurnEndMove'),
                options: [
                  { value: 'off', label: t('turnEndMove_off') },
                  { value: 'waiting', label: t('turnEndMove_waiting') },
                  { value: 'review', label: t('turnEndMove_review') },
                ],
                onChange: v => void onChangeTurnEnd(v),
              }))),
          h(GenerateTaskSettings, {
            state,
            disabled: busy || !loaded,
            onSaved: () => { setErr(''); setStatus(t('setSaved')) },
            onError: msg => { setStatus(''); setErr(msg) },
          }),
          h(KickoffTemplateEditor, {
            state,
            disabled: busy || !loaded,
            onSaved: () => { setErr(''); setStatus(t('setSaved')) },
          }),
          err ? h('p', { className: 'tbc-er', role: 'alert' }, err) : null,
          status ? h('p', { className: 'tbc-mt', role: 'status' }, status) : null,
          h('div', { className: 'tbc-r' },
            h(Button, { size: 'sm', variant: 'outline', icon: h(IconRightUpOutlineRegular, { size: 13 }), onClick: () => { close?.(); store.openBoard() } }, t('setOpenBoard'))))
      }

      return {
        BoardPage,
        EmbeddedConversation,
        TaskActionModal,
        TaskGenerateModal,
        TaskPeekModal,
        OverlayModal,
        SettingsSection,
        dispose() {
          specEditorViews?.dispose?.()
          specEditorViews = null
          specEditorPromise = null
          disposeEn?.()
          disposeZh?.()
        },
      }
    }

    return { createBoardPage }
  },
  meta: () => ({
    stylesheets: {
      'client.board.css': { text: () => `
.tbp-root,.tbp-modal,.tbp-tpl-card,.tbp-lbl-pop,.tbc-set{--tbp-mono:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);--tbp-t1:var(--dsw-alias-label-primary);--tbp-t2:var(--dsw-alias-label-secondary);--tbp-t3:var(--dsw-alias-label-tertiary);--tbp-b1:var(--dsw-alias-border-l1);--tbp-b2:var(--dsw-alias-border-l2);--tbp-b3:var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));--tbp-hv:var(--dsw-alias-interactive-bg-hover);--tbp-act:var(--dsw-specific-sidebar-nav-item-active);--tbp-ac:var(--dsw-alias-state-business-primary);--tbp-ac-bg:var(--dsw-alias-state-business-tertiary);--tbp-wn:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));--tbp-wn-bg:var(--dsw-alias-state-warn-tertiary);--tbp-ok:var(--dsw-alias-state-success-primary);--tbp-ok-bg:var(--dsw-alias-state-success-tertiary);--tbp-er:var(--dsw-alias-state-error-primary);--tbp-er-bg:var(--dsw-alias-interactive-bg-hover-danger);--tbp-col-bg:color-mix(in srgb,var(--dsw-alias-label-primary) 3.5%,var(--dsw-alias-bg-base));--tbp-card:var(--dsw-alias-bg-layer-2);--tbp-mp:var(--dsw-alias-bg-layer-1);--tbp-ring:var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}
.tbc-set{container:tbc-settings / inline-size;--c1:var(--tbp-t1);--c2:var(--tbp-t2);--c3:var(--tbp-t3);--b1:var(--tbp-b1);--b2:var(--tbp-b2);--bg1:var(--dsw-alias-bg-layer-1);--hv:var(--tbp-hv);--er:var(--tbp-er);display:flex;flex-direction:column;min-width:0;gap:14px;max-width:640px}
.tbc-set-head,.tbc-set-copy{display:flex;flex-direction:column;min-width:0}
.tbc-set-head{gap:4px}.tbc-set-head h3{margin:0;font-size:18px;font-weight:700;color:var(--c1)}.tbc-set-head p{margin:0;font-size:13px;color:var(--c2)}
.tbc-set-card{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 14px;border:.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l4));border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-card-fill))}
.tbc-set-card.is-wrap{flex-wrap:wrap}
.tbp-set-row,.tbc-set-card.tbp-set-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(180px,240px);gap:14px;align-items:center;min-width:0}
.tbp-set-lbl{font-size:13px;font-weight:500;color:var(--tbp-t1)}
.tbp-set-select{width:100%;min-width:0}
.tbc-set-copy{gap:3px}.tbc-set-copy strong{font-size:13px;font-weight:500;color:var(--c1)}.tbc-set-copy span{font-size:12px;color:var(--c3);line-height:1.45}
.tbc-fl>span,.tbc-g2>span{width:100%;min-width:0}
.tbc-in{box-sizing:border-box;width:100%;min-width:0;height:32px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px}
.tbc-in:focus{border-color:var(--dsw-alias-state-business-primary);outline:none}
textarea.tbc-in{height:auto;min-height:88px;padding:8px 10px;resize:vertical;line-height:20px}
.tbc-g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.tbc-md{gap:12px;padding-bottom:4px}.tbc-fl{gap:5px;font-size:12px;color:var(--dsw-alias-label-secondary)}.tbc-fl-lbl{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}.tbc-mt{margin:0;font-size:12px;color:var(--dsw-alias-label-tertiary)}
.tbp-root{position:relative;container-type:inline-size;display:flex;flex-direction:column;height:100%;width:100%;overflow:hidden;background:var(--dsw-alias-bg-base);color:var(--tbp-t1);font-size:13px;line-height:19px}
[role="presentation"]:has(>.tbp-modal){padding-bottom:max(24px,var(--dsh-frame-overlay-top,24px),env(safe-area-inset-bottom,0px))}
[role="dialog"].tbp-modal{max-height:100%;overscroll-behavior:contain;color:var(--tbp-t1);font-size:13px;line-height:19px}
[role="dialog"].tbp-modal.tbp-modal-md{width:min(460px,100%)}
[role="dialog"].tbp-modal.tbp-modal-lg{width:min(540px,100%)}
[role="dialog"].tbp-modal.tbp-modal-xl{width:min(600px,100%)}
[role="dialog"].tbp-modal.tbp-modal-gen{width:min(680px,100%)}
.tbp-modal-content{min-height:0;overflow-y:auto;overscroll-behavior:contain}
.tbp-root *,.tbp-root *::before,.tbp-root *::after,.tbp-modal *,.tbp-modal *::before,.tbp-modal *::after,.tbp-tpl-card,.tbp-tpl-card *,.tbp-tpl-card *::before,.tbp-tpl-card *::after,.tbp-lbl-pop,.tbp-lbl-pop *,.tbp-lbl-pop *::before,.tbp-lbl-pop *::after{box-sizing:border-box}
.tbp-proj-pill:focus-visible,.tbp-wait-pill:focus-visible,.tbp-attn-pill:focus-visible,.tbp-btn:focus-visible,.tbp-select-trigger:focus-visible,.tbp-chip:focus-visible,.tbp-col.is-collapsed:focus-visible,.tbp-col-quick-btn:focus-visible,.tbp-add-stage-col:focus-visible,.tbp-more-btn:focus-visible,.tbp-focus-closed-toggle:focus-visible,.tbp-lane-head:focus-visible,.tbp-inline-trigger:focus-visible,.tbp-parent-crumb:focus-visible,.tbp-card-title-btn:focus-visible,.tbp-meta-btn:focus-visible,.tbp-sub-toggle:focus-visible,.tbp-card-sub-title:focus-visible,.tbp-sub-chat-btn:focus-visible,.tbp-sub-del-btn:focus-visible,.tbp-rt-pill.is-clickable:focus-visible,.tbp-sub-del-yes:focus-visible,.tbp-sub-del-no:focus-visible,.tbp-list-gtoggle:focus-visible,.tbp-list-title-btn:focus-visible,.tbp-embed-tab:focus-visible,.tbp-focus-item:focus-visible,.tbp-focus-item-title-btn:focus-visible,.tbp-crumb-btn:focus-visible,.tbp-sess-focus-btn:focus-visible,.tbp-label-toggle:focus-visible,.tbp-sub-btn:focus-visible,.tbp-swatch:focus-visible,.tbp-pop-item:focus-visible,.tbp-switch-card:focus-visible,.tbp-link-main:focus-visible,.tbp-res-item:focus-visible,.tbp-tpl-trigger:focus-visible,.tbp-tpl-var-chip:focus-visible,.tbp-tpl-preview-btn:focus-visible,.tbp-composer-slash-btn:focus-visible,.tbp-composer-ai-btn:focus-visible,.tbp-id-pill:focus-visible,.tbp-spec-live-btn:focus-visible,.tbp-pipe-step:focus-visible,.tbp-pipe-cur-btn:focus-visible,.tbp-pipe-next:focus-visible,.tbp-pulse-pill:focus-visible,.tbp-kv-btn:focus-visible,.tbp-kv-clear:focus-visible,.tbp-kv-label-x:focus-visible,.tbp-kv-add-lbl:focus-visible,.tbp-prop-pill:focus-visible,.tbp-lbl-pop-toggle:focus-visible,.tbp-lbl-pop-del:focus-visible,.tbp-lbl-pop-create:focus-visible,.tbp-spec-preview-empty:focus-visible,.tbp-empty-action-row:focus-visible,.tbp-ghost-add-btn:focus-visible,.tbp-chain-pill:focus-visible,.tbp-spec-thumb-btn:focus-visible,.tbp-tl-sess-chip:focus-visible,.tbp-ev-missing-btn:focus-visible,.tbp-ev-uri:focus-visible,.tbp-ev-kind-btn:focus-visible,.tbp-kv-due-wrap:has(:focus-visible),.tbp-prop-pill.is-due:has(:focus-visible),.tbp-gen-tab-btn:focus-visible,.tbp-gen-revert:focus-visible,.tbp-gen-add-btn:focus-visible,.tbp-gen-del-btn:focus-visible,.tbp-rc-body-btn:focus-visible,.tbp-rc-active-chip:focus-visible,.tbp-starter-body-btn:focus-visible,.tbp-rd-run-row:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--tbp-ring);outline-offset:-1px}
.tbp-root input[type=search]{-webkit-appearance:none;appearance:none}
.tbp-root input[type=search]::-webkit-search-cancel-button{-webkit-appearance:none;appearance:none}
.tbp-input.tbp-input{display:flex;width:100%;min-width:0}
.tbp-search-input{display:flex;width:100%;min-width:0;padding-right:30px}
.tbp-col-quick .tbp-input,.tbp-inline-add .tbp-input{flex:1 1 0;width:auto}
.tbp-top{flex:none;display:flex;flex-direction:column;gap:8px;padding:12px 16px 10px;border-bottom:.5px solid var(--tbp-b1);background:var(--dsw-alias-bg-base)}
[data-platform=darwin] .tbp-top{padding-top:calc(12px + var(--dsh-frame-top-clearance,0px))}
.tbp-row-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-width:0}
.tbp-row-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.tbp-brand{display:inline-flex;align-items:center;gap:8px;flex:none}
.tbp-brand-title{margin:0;font-size:20px;line-height:28px;font-weight:500;letter-spacing:-.015em;white-space:nowrap}
.tbp-projects{display:flex;align-items:center;gap:4px;flex-wrap:wrap;min-width:0}
.tbp-proj-pill{display:inline-flex;align-items:center;gap:5px;height:28px;max-width:180px;min-width:0;padding:0 10px;border:.5px solid var(--tbp-b1);border-radius:999px;background:transparent;color:var(--tbp-t2);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;overflow:hidden;transition:background-color .12s,border-color .12s,color .12s}
.tbp-proj-pill[aria-pressed=true]{background:var(--tbp-act);border-color:var(--tbp-b3);color:var(--tbp-t1);font-weight:500}
.tbp-proj-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-proj-key{font-family:var(--tbp-mono);font-size:10px;color:var(--tbp-t3);flex:none}
.tbp-dot{width:7px;height:7px;border-radius:50%;flex:none}
.tbp-dot.is-global{border:1.5px solid var(--dsw-alias-label-tertiary);background:transparent}
.tbp-head-right{display:flex;align-items:center;gap:6px;margin-left:auto;flex-wrap:wrap}
.tbp-search-wrap{position:relative;flex:1 1 200px;min-width:150px;max-width:320px}
.tbp-search-end{position:absolute;right:6px;top:50%;transform:translateY(-50%);display:flex;align-items:center}
.tbp-kbd{min-width:18px;padding:0 5px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-xs,4px);font-family:var(--tbp-mono);font-size:10.5px;line-height:16px;text-align:center;color:var(--tbp-t3);pointer-events:none}
.tbp-controls{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-left:auto}
.tbp-wait-pill{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 10px;border:.5px solid var(--tbp-b2);border-radius:999px;background:var(--tbp-mp);color:var(--tbp-t1);font:inherit;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-wait-pill[aria-pressed=true]{border-color:var(--tbp-wn);background:var(--tbp-wn-bg);color:var(--tbp-wn);box-shadow:inset 0 0 0 .5px var(--tbp-wn)}
@media (hover: hover){.tbp-wait-pill:hover{background:var(--tbp-hv);border-color:var(--tbp-b3)}.tbp-wait-pill[aria-pressed=true]:hover{background:var(--tbp-wn-bg);border-color:var(--tbp-wn)}}
.tbp-attn-pill{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 10px;border:.5px solid color-mix(in srgb,var(--tbp-wn) 38%,transparent);border-radius:999px;background:var(--tbp-wn-bg);color:var(--tbp-wn);font:inherit;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s}
.tbp-attn-pill[aria-pressed=true]{border-color:var(--tbp-wn);box-shadow:inset 0 0 0 .5px var(--tbp-wn)}
.tbp-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:28px;min-width:28px;padding:0 9px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;transition:background-color .12s,color .12s,border-color .12s}
.tbp-btn:disabled{opacity:.4;cursor:default}
.tbp-btn[aria-pressed=true]{background:var(--tbp-act);border-color:var(--tbp-b3);color:var(--tbp-t1)}
.tbp-btn[data-ghost=true]{border-color:transparent;padding:0 5px;height:24px;min-width:24px}
.tbp-btn.tbp-shortcuts{width:28px;height:28px;min-width:28px;padding:0;color:var(--tbp-t2)}
.tbp-density-btn{padding:0 7px}
span.tbp-select-menu{display:flex;width:100%;min-width:0}
.tbp-select-trigger{display:flex;align-items:center;justify-content:space-between;gap:6px;height:32px;width:100%;min-width:0;padding:0 10px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);color:var(--tbp-t1);font:inherit;font-size:13px;text-align:left;cursor:pointer;transition:border-color .12s,background-color .12s}
.tbp-select-trigger[aria-expanded=true]{border-color:var(--tbp-ac)}
.tbp-select-trigger:disabled{opacity:.5;cursor:default}
.tbp-select-val{display:inline-flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap}
.tbp-select-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-select-chev{flex:none;color:var(--tbp-t3);transition:transform .14s}
.tbp-select-trigger[aria-expanded=true] .tbp-select-chev{transform:rotate(180deg)}
.tbp-badge-n{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);font-size:10px;font-weight:600;font-variant-numeric:tabular-nums}
.tbp-count-pill{font-size:11.5px;color:var(--tbp-t3);font-variant-numeric:tabular-nums;white-space:nowrap}
.tbp-filters{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;padding-top:8px;border-top:.5px solid var(--tbp-b1);font-size:12px}
.tbp-filter-group{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-filter-label{font-size:11px;font-weight:500;color:var(--tbp-t3);margin-right:2px}
.tbp-chip{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:999px;background:transparent;color:var(--tbp-t2);font:inherit;font-size:11.5px;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-chip[aria-pressed=true]{background:var(--tbp-act);border-color:var(--tbp-b3);color:var(--tbp-t1);font-weight:500}
.tbp-switch-row{display:inline-flex;align-items:center;gap:6px;cursor:pointer;font-size:12px;color:var(--tbp-t2);user-select:none}
.tbp-filter-end{display:inline-flex;align-items:center;gap:12px;margin-left:auto;flex-wrap:wrap}
.tbp-mobile-cols{display:none;gap:5px;overflow-x:auto;scrollbar-width:none;padding:8px 28px 6px 12px;border-bottom:.5px solid var(--tbp-b1);flex:none;-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 28px),transparent);mask-image:linear-gradient(to right,#000 calc(100% - 28px),transparent)}
.tbp-mobile-cols::-webkit-scrollbar{display:none}
.tbp-body{flex:1;min-height:0;display:flex;overflow:hidden;position:relative}
.tbp-main{flex:1;min-width:0;min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-gutter:stable;position:relative}
.tbp-main.is-board{display:flex;flex-direction:column;align-items:flex-start;overflow-x:auto;overflow-y:hidden;scrollbar-gutter:auto}
.tbp-main.is-board>.tbp-error-wrap{width:100%;flex:none}
.tbp-board{display:flex;align-items:stretch;gap:10px;padding:12px 16px 14px;flex:1 1 0;min-height:0;width:max-content;min-width:100%}
.tbp-col{display:flex;flex-direction:column;width:clamp(220px,calc((100cqw - 136px) / 4),300px);min-width:0;flex:0 0 auto;height:100%;max-height:100%;min-height:0;overflow:hidden;border-radius:var(--dsw-radius-md,12px);background:var(--tbp-col-bg);border:.5px solid var(--tbp-b1);transition:border-color .14s,background-color .14s,box-shadow .14s}
.tbp-col[data-drop-active=target]{border-color:var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 10%,var(--tbp-col-bg));box-shadow:inset 0 0 0 1.5px var(--tbp-ac),0 0 0 2px color-mix(in srgb,var(--tbp-ac) 16%,transparent)}
.tbp-col[data-drop-active=target] .tbp-col-head{background:color-mix(in srgb,var(--tbp-ac) 12%,transparent);border-bottom-color:color-mix(in srgb,var(--tbp-ac) 35%,transparent)}
.tbp-col[data-drop-active=same]{border-color:color-mix(in srgb,var(--tbp-ac) 55%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tbp-ac) 40%,transparent)}
.tbp-col.is-collapsed{width:42px;flex:0 0 42px;align-items:center;cursor:pointer;padding:10px 0;gap:10px}
.tbp-col.is-collapsed[data-drop-active=target]{color:var(--tbp-ac)}
.tbp-col.is-collapsed[data-drop-active=target] .tbp-col-vert{color:var(--tbp-ac);font-weight:600}
.tbp-col-vert{writing-mode:vertical-rl;text-orientation:mixed;font-size:12px;font-weight:500;color:var(--tbp-t2);white-space:nowrap;max-height:180px;overflow:hidden;text-overflow:ellipsis}
.tbp-col-head{display:flex;align-items:center;gap:6px;height:38px;padding:0 8px 0 11px;border-bottom:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md,12px) var(--dsw-radius-md,12px) 0 0;flex:none;min-width:0;transition:background-color .14s,border-color .14s}
.tbp-col-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:600;color:var(--tbp-t1)}
.tbp-col-count{flex:none;font-size:11px;color:var(--tbp-t3);font-variant-numeric:tabular-nums;padding:0 4px}
.tbp-col-acts{display:flex;align-items:center;gap:2px;flex:none}
.tbp-col-body{flex:0 1 auto;display:flex;flex-direction:column;gap:6px;padding:8px;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-gutter:stable;transition:background-color .12s,box-shadow .12s}
.tbp-col-body[data-drop=append]{background:color-mix(in srgb,var(--tbp-ac) 7%,transparent)}
.tbp-col-empty{padding:18px 8px;text-align:center;font-size:11.5px;color:var(--tbp-t3)}
.tbp-col-quick{flex:none;display:flex;align-items:center;gap:5px;padding:6px 8px 8px}
.tbp-col-quick.has-items{border-top:.5px solid var(--tbp-b1)}
.tbp-col-quick-btn{display:flex;align-items:center;gap:5px;width:100%;height:28px;padding:0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--tbp-t3);font:inherit;font-size:12px;cursor:pointer;text-align:left;transition:background-color .12s,color .12s}
.tbp-add-stage-col{flex:0 0 180px;align-self:flex-start;height:40px;display:inline-flex;align-items:center;justify-content:center;gap:6px;border:.5px dashed var(--tbp-b2);border-radius:var(--dsw-radius-md,12px);background:transparent;color:var(--tbp-t3);font:inherit;font-size:12.5px;cursor:pointer;transition:background-color .12s,color .12s,border-color .12s}
.tbp-more-bar{display:flex;align-items:center;justify-content:center;gap:6px;flex-wrap:wrap;padding:4px 2px 2px}
.tbp-more-bar.is-list{justify-content:flex-start;padding:6px 10px;border-top:.5px solid var(--tbp-b1);background:color-mix(in srgb,var(--tbp-col-bg) 55%,var(--tbp-card))}
.tbp-more-btn{display:inline-flex;align-items:center;justify-content:center;height:26px;padding:0 10px;border:.5px solid var(--tbp-b2);border-radius:999px;background:var(--tbp-card);color:var(--tbp-t2);font:inherit;font-size:11.5px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-more-btn.is-muted{border-color:transparent;background:transparent;color:var(--tbp-t3);font-weight:400;padding:0 7px}
.tbp-focus-clear-note{padding:12px 10px;text-align:center;font-size:12px;color:var(--tbp-t3)}
.tbp-focus-closed-toggle{display:flex;align-items:center;gap:6px;width:100%;height:32px;margin-top:4px;padding:0 8px;border:0;border-top:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:12px;font-weight:500;text-align:left;cursor:pointer;transition:background-color .12s,color .12s}
.tbp-swim-wrap{display:flex;flex-direction:column;min-width:max-content;padding:12px 16px 24px;gap:10px}
.tbp-swim-cols-head{display:flex;gap:10px;position:sticky;top:0;z-index:5;background:var(--dsw-alias-bg-base);padding:4px 0 8px;border-bottom:.5px solid var(--tbp-b1)}
.tbp-swim-col-h{width:clamp(220px,calc((100cqw - 136px) / 4),300px);flex:0 0 auto;display:flex;align-items:center;gap:6px;height:34px;padding:0 10px;border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-col-bg);border:.5px solid var(--tbp-b1);min-width:0;transition:border-color .14s,background-color .14s}
.tbp-swim-col-h[data-drop-active=target]{border-color:var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 12%,var(--tbp-col-bg))}
.tbp-swim-col-h.is-collapsed{width:42px;flex:0 0 42px;justify-content:center;padding:0}
.tbp-lane{display:flex;flex-direction:column;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md,12px);background:var(--tbp-col-bg)}
.tbp-lane-head{display:flex;align-items:center;gap:7px;height:36px;padding:0 12px;border:0;background:transparent;color:var(--tbp-t1);font:inherit;font-size:12.5px;font-weight:600;text-align:left;cursor:pointer;border-bottom:.5px solid var(--tbp-b1)}
.tbp-lane.is-collapsed .tbp-lane-head{border-bottom:0}
.tbp-lane-row{display:flex;gap:10px;padding:8px}
.tbp-lane-cell{width:clamp(220px,calc((100cqw - 136px) / 4),300px);flex:0 0 auto;min-height:86px;max-height:460px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;display:flex;flex-direction:column;gap:6px;padding:6px;border-radius:var(--dsw-radius-sm,8px);border:.5px solid var(--tbp-b1);background:var(--dsw-alias-bg-base);transition:border-color .14s,background-color .14s,box-shadow .14s}
.tbp-lane-cell.is-collapsed{width:42px;flex:0 0 42px;align-items:center;justify-content:center;color:var(--tbp-t3);font-size:11px}
.tbp-lane-cell[data-drop-active=target]{border-color:var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 11%,var(--dsw-alias-bg-base));box-shadow:inset 0 0 0 1.5px var(--tbp-ac),0 0 0 2px color-mix(in srgb,var(--tbp-ac) 15%,transparent)}
.tbp-lane-cell[data-drop-active=same]{border-color:color-mix(in srgb,var(--tbp-ac) 55%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tbp-ac) 40%,transparent)}
.tbp-lane-cell[data-drop=append]{background:color-mix(in srgb,var(--tbp-ac) 12%,var(--dsw-alias-bg-base))}
.tbp-card{position:relative;display:flex;flex-direction:column;gap:4px;padding:8px 10px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-card);cursor:pointer;user-select:none;transition:border-color .12s,background-color .12s,box-shadow .12s,opacity .12s}
.tbp-card.is-dragging{opacity:.42}
.tbp-card.is-selected{border-color:var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 6%,var(--tbp-card))}
.tbp-card.is-focused{box-shadow:0 0 0 1.5px var(--tbp-ac)}
.tbp-card[data-drop=nest]{box-shadow:inset 0 0 0 1.5px var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 10%,var(--tbp-card))}
.tbp-card[data-drop=before]::before,.tbp-card[data-drop=after]::after{content:'';position:absolute;left:2px;right:2px;height:2.5px;border-radius:var(--dsw-radius-xs,4px);background:var(--tbp-ac);box-shadow:0 0 0 1px color-mix(in srgb,var(--tbp-ac) 24%,transparent);pointer-events:none;z-index:4}
.tbp-card[data-drop=before]::before{top:-4px}
.tbp-card[data-drop=after]::after{bottom:-4px}
.tbp-nest-chip{position:absolute;right:6px;bottom:6px;z-index:5;padding:1px 8px;border-radius:999px;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);font-size:10.5px;font-weight:600;line-height:16px;pointer-events:none;white-space:nowrap}
.tbp-card-top{display:flex;align-items:center;gap:5px;min-width:0;font-size:11px;line-height:16px;color:var(--tbp-t3)}
.tbp-card-id{font-family:var(--tbp-mono);font-size:11px;color:var(--tbp-t3);flex:none}
.tbp-card-top-right{display:flex;align-items:center;gap:2px;margin-left:auto;flex:none}
.tbp-inline-trigger{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;padding:0;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:inherit;cursor:pointer;flex:none;transition:background-color .12s}
.tbp-quick-chat{transition:opacity .12s,background-color .12s}
.tbp-rt-pill{display:inline-flex;align-items:center;gap:4px;padding:0 6px;height:18px;border-radius:999px;font-size:10.5px;font-weight:500;line-height:16px;white-space:nowrap;flex:none}
.tbp-rt-pill[data-rt=running]{background:var(--tbp-ac-bg);color:var(--tbp-ac)}
.tbp-rt-pill[data-rt=needs_attention]{background:var(--tbp-wn-bg);color:var(--tbp-wn)}
.tbp-rt-pill[data-rt=error]{background:var(--tbp-er-bg);color:var(--tbp-er)}
.tbp-rt-pill[data-rt=ready]{background:var(--tbp-ok-bg);color:var(--tbp-ok)}
.tbp-rt-pill.is-clickable{border:0;font-family:inherit;cursor:pointer;transition:filter .12s}
.tbp-parent-crumb{display:inline-flex;align-items:center;gap:3px;max-width:100%;min-width:0;padding:0;border:0;background:none;color:var(--tbp-t3);font:inherit;font-size:11px;line-height:15px;text-align:left;cursor:pointer;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tbp-card-title-btn{display:block;width:100%;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;font-size:13px;line-height:18px;font-weight:500;text-align:left;cursor:pointer;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tbp-card-labels{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.tbp-label-pill{display:inline-flex;align-items:center;gap:4px;height:18px;max-width:140px;min-width:0;padding:0 6px;border-radius:999px;border:.5px solid color-mix(in srgb,var(--lbl-c) 35%,transparent);background:color-mix(in srgb,var(--lbl-c) 12%,transparent);color:var(--tbp-t1);font-size:10.5px;line-height:16px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tbp-label-dot{width:5.5px;height:5.5px;border-radius:50%;flex:none;background:var(--lbl-c)}
.tbp-card-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-top:2px;font-size:11px;line-height:16px;color:var(--tbp-t3)}
.tbp-meta-item{display:inline-flex;align-items:center;gap:3px;white-space:nowrap;font-variant-numeric:tabular-nums}
.tbp-meta-item[data-tone=danger]{color:var(--tbp-er);font-weight:500}
.tbp-meta-item[data-tone=warn]{color:var(--tbp-wn);font-weight:500}
.tbp-meta-item[data-tone=ok]{color:var(--tbp-ok)}
.tbp-meta-btn{display:inline-flex;align-items:center;gap:3px;height:18px;padding:0 6px;border:.5px solid var(--tbp-b1);border-radius:999px;background:var(--tbp-col-bg);color:var(--tbp-t2);font:inherit;font-size:10.5px;cursor:pointer;white-space:nowrap;transition:background-color .12s,color .12s}
.tbp-sub-toggle{display:inline-flex;align-items:center;gap:3px;height:19px;padding:0 6px 0 4px;border:.5px solid var(--tbp-b1);border-radius:999px;background:var(--tbp-col-bg);color:var(--tbp-t2);font:inherit;font-size:10.5px;font-variant-numeric:tabular-nums;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-sub-toggle[data-tone=ok]{color:var(--tbp-ok);border-color:color-mix(in srgb,var(--tbp-ok) 32%,transparent);background:var(--tbp-ok-bg)}
.tbp-sub-toggle[aria-expanded=true]{border-color:var(--tbp-b3);color:var(--tbp-t1)}
.tbp-card-subs{display:flex;flex-direction:column;gap:1px;margin-top:4px;padding-top:6px;border-top:.5px solid var(--tbp-b1);max-height:240px;overflow-y:auto;overscroll-behavior:contain}
.tbp-card-sub-row{display:flex;align-items:center;gap:5px;min-height:24px;padding:2px 4px;margin:0 -4px;border-radius:var(--dsw-radius-xs,4px);min-width:0;transition:background-color .1s}
.tbp-card-sub-row.is-selected{background:color-mix(in srgb,var(--tbp-ac) 10%,transparent)}
.tbp-card-sub-row.is-cancelled{opacity:.65}
.tbp-card-sub-chk{display:inline-flex;align-items:center;justify-content:center;flex:none}
.tbp-card-sub-id{font-family:var(--tbp-mono);font-size:10px;color:var(--tbp-t3);flex:none}
.tbp-card-sub-title{flex:1 1 auto;min-width:0;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;font-size:11.5px;line-height:16px;text-align:left;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-card-sub-title.is-done,.tbp-list-title-btn.is-done{color:var(--tbp-t3);text-decoration:line-through}
.tbp-sub-chat-btn,.tbp-sub-del-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:20px;height:20px;padding:0;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--tbp-t3);cursor:pointer;transition:opacity .12s,background-color .12s,color .12s}
.tbp-sub-del-confirm{display:inline-flex;align-items:center;gap:3px;flex:none}
.tbp-sub-del-yes{height:20px;padding:0 7px;border:0;border-radius:var(--dsw-radius-xs,4px);background:var(--tbp-er);color:var(--dsw-alias-label-on-color);font:inherit;font-size:10.5px;font-weight:500;line-height:1;white-space:nowrap;cursor:pointer}
.tbp-sub-del-no{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-xs,4px);background:var(--tbp-card);color:var(--tbp-t2);cursor:pointer}
.tbp-list-subs{display:flex;flex-direction:column;position:relative;background:color-mix(in srgb,var(--tbp-col-bg) 55%,var(--tbp-card))}
.tbp-list-subs::before{content:'';position:absolute;left:18px;top:0;bottom:8px;width:1px;background:var(--tbp-b1);pointer-events:none}
.tbp-list-row.is-subtask{min-height:32px;padding:3px 10px 3px 32px}
.tbp-list-row.is-subtask.is-cancelled{opacity:.65}
.tbp-focus-group{display:flex;flex-direction:column;gap:2px}
.tbp-focus-item-title-btn{width:100%;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;font-size:12.5px;line-height:17px;font-weight:500;text-align:left;cursor:pointer;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tbp-focus-subs{display:flex;flex-direction:column;gap:1px;margin:0 2px 2px 14px;padding:4px 6px 4px 10px;border-left:1px solid var(--tbp-b2)}
.tbp-focus-sub-row{min-height:26px}
.tbp-sub-entry{display:flex;flex-direction:column;gap:4px;border-bottom:.5px solid var(--tbp-b1)}
.tbp-sub-entry:last-child{border-bottom:0}
.tbp-sub-entry>.tbp-sub-row{border-bottom:0}
.tbp-list{display:flex;flex-direction:column;padding:12px 16px 32px;gap:12px;max-width:1180px;margin:0 auto;width:100%}
.tbp-list-group{border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md,12px);background:var(--tbp-card);transition:border-color .14s,background-color .14s,box-shadow .14s}
.tbp-list-group[data-drop-active=target]{border-color:var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 7%,var(--tbp-card));box-shadow:inset 0 0 0 1.5px var(--tbp-ac),0 0 0 2px color-mix(in srgb,var(--tbp-ac) 16%,transparent)}
.tbp-list-group[data-drop-active=target] .tbp-list-ghead{background:color-mix(in srgb,var(--tbp-ac) 14%,var(--tbp-col-bg));border-bottom-color:color-mix(in srgb,var(--tbp-ac) 35%,transparent)}
.tbp-list-group[data-drop-active=same]{border-color:color-mix(in srgb,var(--tbp-ac) 55%,transparent);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--tbp-ac) 40%,transparent)}
.tbp-list-ghead{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:7px;height:36px;padding:0 10px;background:var(--tbp-col-bg);border-bottom:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md,12px) var(--dsw-radius-md,12px) 0 0;transition:background-color .14s,border-color .14s}
.tbp-list-group.is-collapsed .tbp-list-ghead{border-bottom:0;border-radius:var(--dsw-radius-md,12px)}
.tbp-list-gtoggle{display:inline-flex;align-items:center;gap:7px;flex:1;min-width:0;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;font-size:12.5px;font-weight:600;text-align:left;cursor:pointer;overflow:hidden;white-space:nowrap}
.tbp-list-rows{display:flex;flex-direction:column}
.tbp-list-row{position:relative;display:flex;align-items:center;gap:8px;min-height:38px;padding:5px 10px;border-top:.5px solid var(--tbp-b1);cursor:pointer;user-select:none;transition:background-color .1s,opacity .12s}
.tbp-list-row:first-child{border-top:0}
.tbp-list-row.is-dragging{opacity:.42}
.tbp-list-row[data-drop=nest]{box-shadow:inset 0 0 0 1.5px var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 10%,var(--tbp-card))}
.tbp-list-row[data-drop=before]::before,.tbp-list-row[data-drop=after]::after{content:'';position:absolute;left:8px;right:8px;height:2.5px;border-radius:var(--dsw-radius-xs,4px);background:var(--tbp-ac);box-shadow:0 0 0 1px color-mix(in srgb,var(--tbp-ac) 24%,transparent);pointer-events:none;z-index:4}
.tbp-list-row[data-drop=before]::before{top:-1px}
.tbp-list-row[data-drop=after]::after{bottom:-1px}
.tbp-list-row.is-selected{background:color-mix(in srgb,var(--tbp-ac) 8%,transparent)}
.tbp-list-row.is-focused{box-shadow:inset 2px 0 0 var(--tbp-ac)}
.tbp-list-main{display:flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;overflow:hidden}
.tbp-list-title-btn{flex:1 1 auto;min-width:0;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;font-size:13px;font-weight:500;text-align:left;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-list-end{display:flex;align-items:center;gap:6px;flex:none}
.tbp-drawer{width:clamp(370px,40vw,540px);flex:none;display:flex;flex-direction:column;border-left:.5px solid var(--tbp-b2);background:var(--dsw-alias-bg-base);overflow:hidden;z-index:20}
.tbp-drawer.is-chat{width:clamp(420px,46vw,680px)}
.tbp-drawer.is-split{width:clamp(680px,58vw,960px)}
.tbp-drawer-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:46px;padding:8px 12px 8px 14px;border-bottom:.5px solid var(--tbp-b1);flex:none}
.tbp-drawer-head-end{display:flex;align-items:center;gap:4px;flex:none}
.tbp-tab-lbl{display:inline-flex;align-items:center;gap:5px}
.tbp-tab-cnt{font-size:10.5px;color:var(--tbp-t3);font-variant-numeric:tabular-nums}
.tbp-drawer-split{flex:1;min-height:0;display:flex;overflow:hidden}
.tbp-drawer-split-details{width:min(340px,100%);flex:none;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;border-right:.5px solid var(--tbp-b1);padding:14px 16px 28px;display:flex;flex-direction:column;gap:16px}
.tbp-drawer-split-chat{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.tbp-embed{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden;background:var(--dsw-alias-bg-base)}
.tbp-embed-bar{flex:none;display:flex;align-items:center;gap:8px;min-height:40px;padding:6px 10px;border-bottom:.5px solid var(--tbp-b1);background:var(--tbp-col-bg)}
.tbp-embed-sessions{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:4px;overflow-x:auto;scrollbar-width:none}
.tbp-embed-sessions::-webkit-scrollbar{display:none}
.tbp-embed-tab{display:inline-flex;align-items:center;gap:5px;flex:none;max-width:190px;min-width:0;height:26px;padding:0 9px;border:.5px solid var(--tbp-b1);border-radius:999px;background:transparent;color:var(--tbp-t2);font:inherit;font-size:12px;cursor:pointer;overflow:hidden;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-embed-tab[aria-selected=true]{background:var(--tbp-act);border-color:var(--tbp-b3);color:var(--tbp-t1);font-weight:500}
.tbp-embed-tab-txt{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-embed-single{display:inline-flex;align-items:center;gap:6px;min-width:0;overflow:hidden;white-space:nowrap;font-size:12.5px;font-weight:500;color:var(--tbp-t1)}
.tbp-embed-tools{display:inline-flex;align-items:center;gap:6px;flex:none;margin-left:auto}
.tbp-embed-body{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden;position:relative}
.tbp-embed-body>*{flex:1;min-height:0}
.tbp-embed-empty{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:32px 24px;text-align:center;color:var(--tbp-t2)}
.tbp-embed-empty p{margin:0;max-width:340px;font-size:12.5px;color:var(--tbp-t3)}
.tbp-embed-empty-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:center;margin-top:4px}
.tbp-embed-status{flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:28px 20px;text-align:center;color:var(--tbp-t3);font-size:12.5px}
.tbp-sess-focus-btn{flex:1;min-width:0;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;font-size:12px;text-align:left;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-sess-focus-btn[data-mono=true]{font-family:var(--tbp-mono);font-size:11.5px;color:var(--tbp-t2)}
.tbp-main.is-focus{overflow:hidden;display:flex;flex-direction:column}
.tbp-focus{flex:1;min-height:0;display:flex;overflow:hidden}
.tbp-focus-rail{width:clamp(260px,26vw,340px);flex:0 0 clamp(260px,26vw,340px);min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;border-right:.5px solid var(--tbp-b1);background:var(--tbp-col-bg);padding:8px;display:flex;flex-direction:column;gap:6px}
.tbp-focus-item{display:flex;flex-direction:column;gap:4px;width:100%;padding:9px 10px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-card);color:var(--tbp-t1);font:inherit;text-align:left;cursor:pointer;transition:border-color .12s,background-color .12s,box-shadow .12s}
.tbp-focus-item.is-selected{border-color:var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 7%,var(--tbp-card))}
.tbp-focus-item.is-focused{box-shadow:0 0 0 1px var(--tbp-ac)}
.tbp-focus-item-top{display:flex;align-items:center;gap:5px;min-width:0}
.tbp-focus-item-top-end{display:inline-flex;align-items:center;gap:4px;margin-left:auto;flex:none}
.tbp-focus-item-title{font-size:12.5px;line-height:17px;font-weight:500;color:var(--tbp-t1);overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tbp-focus-item-meta{display:flex;align-items:center;gap:7px;flex-wrap:wrap;font-size:11px;line-height:15px;color:var(--tbp-t3)}
.tbp-focus-work{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden;background:var(--dsw-alias-bg-base)}
.tbp-focus-bar{flex:none;display:flex;align-items:center;gap:8px;min-height:44px;padding:6px 12px;border-bottom:.5px solid var(--tbp-b1);background:var(--dsw-alias-bg-base)}
.tbp-focus-back{display:none}
.tbp-focus-head-info{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:7px;overflow:hidden}
.tbp-focus-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13.5px;font-weight:600;color:var(--tbp-t1)}
.tbp-focus-acts{display:flex;align-items:center;gap:5px;flex:none;flex-wrap:wrap}
.tbp-focus-main{flex:1;min-height:0;display:flex;overflow:hidden}
.tbp-focus-details-side{width:min(340px,100%);flex:none;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;border-left:.5px solid var(--tbp-b1);padding:14px 16px 28px;display:flex;flex-direction:column;gap:16px;background:var(--dsw-alias-bg-base)}
.tbp-focus-details-full{flex:1;min-width:0;min-height:0;overflow-y:auto;scrollbar-gutter:stable;padding:14px 16px 28px;display:flex;flex-direction:column;gap:16px;background:var(--dsw-alias-bg-base)}
.tbp-crumb{display:flex;align-items:center;gap:5px;flex:1 1 auto;min-width:0;font-size:12px;color:var(--tbp-t3);overflow:hidden;white-space:nowrap}
.tbp-crumb-project{display:inline-flex;align-items:center;gap:5px;min-width:0;overflow:hidden}
.tbp-crumb-project>span:last-child{overflow:hidden;text-overflow:ellipsis}
.tbp-crumb-key{flex:none;white-space:nowrap;font-family:var(--tbp-mono);color:var(--tbp-t1);font-weight:500}
.tbp-crumb-btn{padding:0;border:0;background:none;color:var(--tbp-t2);font:inherit;cursor:pointer;max-width:130px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-drawer-body{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;padding:14px 16px 28px;display:flex;flex-direction:column;gap:16px}
.tbp-confirm-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:9px 11px;border-radius:var(--dsw-radius-sm,8px);border:.5px solid color-mix(in srgb,var(--tbp-er) 35%,transparent);background:var(--tbp-er-bg);color:var(--tbp-er);font-size:12px}
.tbp-banner{display:flex;align-items:center;gap:8px;padding:9px 11px;border-radius:var(--dsw-radius-sm,8px);border:.5px solid var(--tbp-b2);background:var(--tbp-col-bg);font-size:12px;color:var(--tbp-t2)}
.tbp-banner[data-tone=warn]{border-color:color-mix(in srgb,var(--tbp-wn) 40%,transparent);background:var(--tbp-wn-bg);color:var(--tbp-wn)}
.tbp-banner[data-tone=error]{border-color:color-mix(in srgb,var(--tbp-er) 35%,transparent);background:var(--tbp-er-bg);color:var(--tbp-er)}
.tbp-title-input{width:100%;padding:3px 4px;margin:0 -4px;border:.5px solid transparent;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--tbp-t1);font:inherit;font-size:17px;line-height:1.35;font-weight:640;letter-spacing:-.012em;resize:none;height:auto;min-height:30px;overflow:hidden;overflow-wrap:anywhere;flex:none;cursor:text;transition:background-color .12s,border-color .12s}
.tbp-title-input.is-spec{font-size:26px;line-height:1.3;font-weight:680;letter-spacing:-.02em;min-height:40px;padding:4px 6px;margin:0 -6px}
.tbp-title-input:focus{border-color:var(--tbp-b2);background:var(--tbp-col-bg);outline:none}
.tbp-title-input:focus-visible{border-color:var(--tbp-ac);box-shadow:0 0 0 var(--dsw-focus-ring-width,2px) color-mix(in srgb,var(--tbp-ring) 28%,transparent)}
.tbp-drawer-title-wrap,.tbp-spec-title-wrap{display:flex;flex:none;flex-direction:column;gap:4px}
.tbp-spec-title-wrap{padding-bottom:2px}
.tbp-vsep{width:.5px;height:14px;background:var(--tbp-b2);flex:none}
.tbp-spec-back-btn{padding:0 7px 0 4px;height:26px;font-weight:500;color:var(--tbp-t2)}
.tbp-back-chat-btn{padding:0 8px 0 5px;height:26px;font-weight:500;color:var(--tbp-t2)}
.tbp-drawer-back-chat{display:none}
.tbp-peek-body{display:flex;flex-direction:column;gap:14px}
.tbp-peek-hist{display:flex;align-items:center;padding-bottom:8px;margin-bottom:4px;border-bottom:.5px solid var(--tbp-b1)}
.tbp-peek-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;flex-wrap:wrap}
.tbp-peek-foot-l,.tbp-peek-foot-r{display:flex;align-items:center;gap:6px}
.tbp-peek-foot-r{margin-left:auto}
.tbp-peek-empty{padding:20px 0;text-align:center;color:var(--tbp-t2);font-size:13px}
.tbp-id-pill{display:inline-flex;align-items:center;flex:none;height:22px;padding:0 7px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-xs,4px);background:var(--tbp-col-bg);color:var(--tbp-t1);font-family:var(--tbp-mono);font-size:11px;font-weight:550;letter-spacing:.01em;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s}
.tbp-spec-live-btn{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 10px;border-radius:999px;border:.5px solid transparent;font:inherit;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s}
.tbp-spec-live-btn[data-rt=running]{background:var(--tbp-ac-bg);border-color:color-mix(in srgb,var(--tbp-ac) 32%,transparent);color:var(--tbp-ac)}
.tbp-spec-live-btn[data-rt=needs_attention]{background:var(--tbp-wn-bg);border-color:color-mix(in srgb,var(--tbp-wn) 38%,transparent);color:var(--tbp-wn)}
.tbp-spec-live-btn[data-rt=error]{background:var(--tbp-er-bg);border-color:color-mix(in srgb,var(--tbp-er) 38%,transparent);color:var(--tbp-er)}
.tbp-spec-preview{display:flex;flex-direction:column;gap:8px;padding:12px 0;border-top:.5px solid var(--tbp-b1);border-bottom:.5px solid var(--tbp-b1)}
.tbp-spec-preview-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.tbp-spec-preview-head-l,.tbp-spec-preview-head-r{display:inline-flex;align-items:center;gap:5px;min-width:0}
.tbp-spec-meta-pill{display:inline-flex;align-items:center;gap:3px;height:19px;padding:0 6px;border-radius:999px;background:var(--tbp-col-bg);border:.5px solid var(--tbp-b1);font-size:10.5px;font-variant-numeric:tabular-nums;color:var(--tbp-t2);white-space:nowrap}
.tbp-spec-meta-pill[data-tone=ok]{color:var(--tbp-ok);background:var(--tbp-ok-bg);border-color:color-mix(in srgb,var(--tbp-ok) 30%,transparent)}
.tbp-spec-preview-md{font-size:13px;line-height:20px;max-height:360px;overflow-y:auto;overscroll-behavior:contain}
.tbp-spec-preview-md.is-asbuilt-flash{border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-state-business-tertiary);transition:background-color .6s ease}
.tbp-spec-preview-md img,.tbp-spec-doc-md img,.tbp-note-md img{max-width:100%;height:auto;border-radius:var(--dsw-radius-sm,8px);border:.5px solid var(--tbp-b1);cursor:zoom-in}
.tbp-spec-preview-md img{max-height:220px}
.tbp-note-md img{max-height:280px;margin:6px 0}
.tbp-spec-doc-md img{max-height:520px;margin:10px 0}
:is(.tbp-spec-preview-md,.tbp-note-md,.tbp-spec-md) a[href^="dsh-resource://"]{display:inline-flex;align-items:center;gap:4px;padding:1px 7px;margin:0 1px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,6px);background:var(--tbp-col-bg);color:var(--tbp-t1);text-decoration:none;font-size:.92em;line-height:1.45;cursor:pointer;vertical-align:baseline;transition:background-color .12s,border-color .12s,color .12s}
.tbp-drawer-full-btn{padding:0 7px;gap:4px;font-size:12px;font-weight:500}
.tbp-spec-preview-empty{display:inline-flex;align-items:center;gap:6px;width:100%;padding:8px 6px;margin:0 -6px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--tbp-t3);font:inherit;font-size:12.5px;text-align:left;cursor:pointer;transition:background-color .12s,color .12s}
.tbp-spec-view{position:absolute;inset:0;z-index:40;display:flex;flex-direction:column;background:var(--dsw-alias-bg-base);overflow:hidden}
.tbp-spec-top{flex:none;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:10px;min-height:48px;padding:7px 14px;border-bottom:.5px solid var(--tbp-b1);background:var(--dsw-alias-bg-base)}
[data-platform=darwin] .tbp-spec-top{padding-top:calc(8px + var(--dsh-frame-top-clearance,0px))}
.tbp-spec-top-left{grid-column:1;display:flex;align-items:center;gap:8px;min-width:0}
.tbp-spec-top-center{grid-column:2;justify-self:center;display:flex;align-items:center}
.tbp-spec-top-right{grid-column:3;justify-self:end;display:flex;align-items:center;gap:4px;flex:none}
.tbp-spec-panel{flex:1;min-height:0;display:flex;overflow:hidden}
.tbp-spec-work-pane{flex:1 1 auto;min-width:0;min-height:0;display:flex;overflow:hidden}
.tbp-spec-panel.is-split .tbp-spec-work-pane{flex:1 1 54%;min-width:0}
.tbp-spec-panel.is-split .tbp-spec-main{padding:20px 38px 56px}
.tbp-spec-split-chat{flex:1 1 46%;min-width:380px;min-height:0;display:flex;flex-direction:column;overflow:hidden;border-left:.5px solid var(--tbp-b1)}
.tbp-spec-chat-wrap{flex:1;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.tbp-spec-body{flex:1;min-height:0;display:flex;overflow:hidden;width:100%}
.tbp-spec-main{flex:1 1 auto;min-width:0;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;padding:24px 40px 72px}
.tbp-spec-paper{width:100%;max-width:960px;margin:0 auto;display:flex;flex-direction:column;gap:20px}
.tbp-spec-rail{width:min(292px,100%);flex:0 0 min(292px,100%);min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;border-left:.5px solid var(--tbp-b1);background:var(--dsw-alias-bg-base);padding:14px 16px 36px;display:flex;flex-direction:column;gap:16px}
.tbp-ws-nav{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-bottom:8px;border-bottom:.5px solid var(--tbp-b1)}
.tbp-ws-nav-btn{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 10px;border:.5px solid var(--tbp-b1);border-radius:999px;background:var(--tbp-col-bg);color:var(--tbp-t2);font:inherit;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-ws-nav-btn[data-tone=warn]{border-color:color-mix(in srgb,var(--tbp-wn) 42%,transparent);background:var(--tbp-wn-bg);color:var(--tbp-wn)}
.tbp-ws-nav-btn[data-tone=ok]{border-color:color-mix(in srgb,var(--tbp-ok) 34%,transparent);background:var(--tbp-ok-bg);color:var(--tbp-ok)}
.tbp-ws-nav-cnt{font-size:10.5px;font-variant-numeric:tabular-nums;color:var(--tbp-t3)}
.tbp-ws-nav-cnt[data-tone=warn]{color:var(--tbp-wn)}
.tbp-ws-nav-cnt[data-tone=ok]{color:var(--tbp-ok)}
.tbp-ws-acceptance{display:flex;flex-direction:column;gap:16px}
.tbp-spec-doc-sec{display:flex;flex-direction:column;gap:10px}
.tbp-spec-doc-md{font-size:14.5px;line-height:1.72;color:var(--tbp-t1)}
.tbp-spec-loading{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:18px 16px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md,12px);background:var(--tbp-col-bg);color:var(--tbp-t2);font-size:13px}
.tbp-inspector-top{display:flex;flex-direction:column;gap:12px}
.tbp-pipeline{display:flex;flex-direction:column;gap:7px}
.tbp-pipeline.is-compact{gap:5px}
.tbp-pipe-track{display:flex;align-items:center;gap:3px;width:100%}
.tbp-pipe-step{flex:1 1 0;height:5px;padding:0;border:0;border-radius:999px;background:var(--tbp-b2);cursor:pointer;transition:background-color .14s,height .12s,opacity .14s}
.tbp-pipe-step[data-state=done]{background:color-mix(in srgb,var(--stg-c) 46%,var(--tbp-b2))}
.tbp-pipe-step[data-state=active]{background:var(--stg-c);height:6px}
.tbp-pipe-step:disabled{opacity:.5;cursor:default}
.tbp-pipe-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.tbp-pipe-cur{display:inline-flex;align-items:center;gap:5px;min-width:0;font-size:12px;font-weight:550;color:var(--tbp-t1)}
.tbp-pipe-cur-btn{display:inline-flex;align-items:center;gap:5px;min-width:0;height:24px;padding:0 6px;margin-left:-6px;border:0;border-radius:var(--dsw-radius-xs,5px);background:transparent;color:var(--tbp-t1);font:inherit;font-size:12px;font-weight:550;cursor:pointer;overflow:hidden;white-space:nowrap;transition:background-color .12s}
.tbp-pipe-cur-btn:disabled{opacity:.5;cursor:default}
.tbp-pipe-cur-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-pipe-next{display:inline-flex;align-items:center;gap:3px;flex:none;height:22px;padding:0 7px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-xs,5px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:11px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color .12s,color .12s,border-color .12s}
.tbp-pipe-next:disabled{opacity:.45;cursor:default}
.tbp-pulse{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-pulse-pill{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 7px;border:.5px solid var(--tbp-b1);border-radius:999px;background:var(--tbp-col-bg);color:var(--tbp-t2);font:inherit;font-size:11px;font-variant-numeric:tabular-nums;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-pulse-pill[data-tone=ok]{color:var(--tbp-ok);background:var(--tbp-ok-bg);border-color:color-mix(in srgb,var(--tbp-ok) 30%,transparent)}
.tbp-pulse-pill[data-tone=warn]{color:var(--tbp-wn);background:var(--tbp-wn-bg);border-color:color-mix(in srgb,var(--tbp-wn) 34%,transparent)}
.tbp-pulse-pill[data-tone=danger]{color:var(--tbp-er);background:var(--tbp-er-bg);border-color:color-mix(in srgb,var(--tbp-er) 34%,transparent)}
.tbp-pulse-pill[data-tone=info]{color:var(--tbp-ac);background:var(--tbp-ac-bg);border-color:color-mix(in srgb,var(--tbp-ac) 30%,transparent)}
.tbp-kv-list{display:flex;flex-direction:column;gap:2px;padding-top:8px;border-top:.5px solid var(--tbp-b1)}
.tbp-kv-row{display:grid;grid-template-columns:68px minmax(0,1fr);align-items:center;gap:6px;min-height:30px}
.tbp-kv-row.is-labels{align-items:start;padding-top:3px}
.tbp-kv-key{font-size:11.5px;font-weight:500;color:var(--tbp-t3);line-height:24px;user-select:none}
.tbp-kv-val{display:flex;align-items:center;gap:4px;min-width:0}
.tbp-kv-val:not(.tbp-kv-labels):not(.tbp-kv-due):not(.tbp-kv-parent)>span{display:flex;width:100%;min-width:0}
.tbp-kv-btn{display:inline-flex;align-items:center;gap:6px;flex:1 1 auto;width:100%;min-width:0;height:28px;padding:0 7px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--tbp-t1);font:inherit;font-size:12.5px;text-align:left;cursor:pointer;overflow:hidden;white-space:nowrap;transition:background-color .12s,color .12s}
.tbp-kv-btn.is-empty{color:var(--tbp-t3)}
.tbp-kv-btn:disabled{opacity:.5;cursor:default}
.tbp-kv-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-kv-mono{font-family:var(--tbp-mono);font-size:11px;color:var(--tbp-t3);flex:none}
.tbp-kv-due-wrap{position:relative;display:inline-flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;height:28px;padding:0 7px;border-radius:var(--dsw-radius-sm,6px);color:var(--tbp-t1);font-size:12.5px;overflow:hidden;white-space:nowrap;transition:background-color .12s}
.tbp-kv-due-wrap.is-empty{color:var(--tbp-t3)}
.tbp-kv-due-wrap[data-tone=danger]{color:var(--tbp-er);font-weight:500}
.tbp-kv-due-wrap[data-tone=warn]{color:var(--tbp-wn);font-weight:500}
.tbp-kv-date-native{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer;margin:0;padding:0;border:0}
.tbp-kv-clear{display:inline-flex;align-items:center;justify-content:center;flex:none;width:22px;height:22px;padding:0;border:0;border-radius:var(--dsw-radius-xs,5px);background:transparent;color:var(--tbp-t3);cursor:pointer;transition:opacity .12s,background-color .12s,color .12s}
.tbp-kv-labels{display:flex;align-items:center;gap:4px;flex-wrap:wrap;min-height:28px;padding:2px 0}
.tbp-kv-label-pill{display:inline-flex;align-items:center;gap:4px;height:22px;max-width:100%;min-width:0;padding:0 5px 0 7px;border-radius:999px;border:.5px solid color-mix(in srgb,var(--lbl-c) 38%,transparent);background:color-mix(in srgb,var(--lbl-c) 12%,transparent);color:var(--tbp-t1);font-size:11.5px;line-height:16px}
.tbp-kv-label-name{min-width:0;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-kv-label-x{display:inline-flex;align-items:center;justify-content:center;flex:none;width:14px;height:14px;padding:0;border:0;border-radius:999px;background:transparent;color:var(--tbp-t3);cursor:pointer;opacity:.55;transition:opacity .12s,background-color .12s,color .12s}
.tbp-kv-label-x.is-due-x{position:relative;z-index:2}
.tbp-kv-add-lbl{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 7px;border:.5px dashed var(--tbp-b2);border-radius:999px;background:transparent;color:var(--tbp-t3);font:inherit;font-size:11.5px;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.tbp-kv-strip{display:flex;flex-direction:column;gap:8px}
.tbp-prop-pills{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-prop-pill-group{display:inline-flex;align-items:center;gap:2px}
.tbp-prop-pill{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--tbp-t1);font:inherit;font-size:11.5px;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-prop-pill.is-empty{color:var(--tbp-t3)}
.tbp-prop-pill.is-icon{padding:0 5px;color:var(--tbp-t3)}
.tbp-prop-pill.is-add{border-style:dashed;color:var(--tbp-t3)}
.tbp-prop-pill.is-due{position:relative}
.tbp-prop-pill.is-due[data-tone=danger]{color:var(--tbp-er);border-color:color-mix(in srgb,var(--tbp-er) 35%,transparent);background:var(--tbp-er-bg)}
.tbp-prop-pill.is-due[data-tone=warn]{color:var(--tbp-wn);border-color:color-mix(in srgb,var(--tbp-wn) 38%,transparent);background:var(--tbp-wn-bg)}
.tbp-lbl-pop{position:fixed;z-index:68;display:flex;flex-direction:column;gap:6px;width:min(248px,calc(100vw - 24px));max-width:calc(100vw - 24px);max-height:min(360px,calc(100dvh - 32px));overflow:hidden;padding:8px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));color:var(--tbp-t1);box-shadow:var(--dsw-elevation-prominent);font-size:12.5px}
.tbp-lbl-pop.is-in-modal{z-index:1020}
.tbp-lbl-pop-search{display:flex;min-width:0}
.tbp-lbl-pop-list{flex:1 1 auto;min-height:0;display:flex;flex-direction:column;gap:1px;max-height:200px;overflow-y:auto;overscroll-behavior:contain}
.tbp-lbl-pop-row{display:flex;align-items:center;gap:3px;border-radius:var(--dsw-radius-sm,6px);min-width:0}
.tbp-lbl-pop-toggle{display:flex;align-items:center;gap:7px;flex:1 1 auto;min-width:0;height:28px;padding:0 7px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--tbp-t1);font:inherit;font-size:12px;text-align:left;cursor:pointer;overflow:hidden;white-space:nowrap}
.tbp-lbl-pop-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-lbl-pop-chk{flex:none;color:var(--tbp-ac);display:inline-flex}
.tbp-lbl-pop-del{display:inline-flex;align-items:center;justify-content:center;flex:none;width:22px;height:22px;padding:0;border:0;border-radius:var(--dsw-radius-xs,5px);background:transparent;color:var(--tbp-t3);cursor:pointer;transition:opacity .12s,background-color .12s,color .12s}
.tbp-lbl-pop-create{display:flex;align-items:center;gap:6px;width:100%;height:28px;padding:0 8px;border:0;border-top:.5px solid var(--tbp-b1);border-radius:0 0 var(--dsw-radius-sm,6px) var(--dsw-radius-sm,6px);background:transparent;color:var(--tbp-ac);font:inherit;font-size:12px;font-weight:500;text-align:left;cursor:pointer}
.tbp-lbl-pop-empty{padding:10px 6px;text-align:center;font-size:11.5px;color:var(--tbp-t3)}
.tbp-lbl-pop-confirm{display:flex;flex-direction:column;gap:6px;padding:7px 8px;border-radius:var(--dsw-radius-sm,6px);border:.5px solid color-mix(in srgb,var(--tbp-er) 35%,transparent);background:var(--tbp-er-bg);color:var(--tbp-er);font-size:11.5px;line-height:1.4}
.tbp-lbl-pop-confirm-acts{display:flex;justify-content:flex-end;gap:5px}
.tbp-composer-imgs{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 10px 8px;border-top:.5px solid var(--tbp-b1)}
.tbp-composer-thumb{position:relative;width:54px;height:54px;border-radius:var(--dsw-radius-sm,8px);border:.5px solid var(--tbp-b2);background:var(--tbp-col-bg);overflow:hidden;flex:none}
.tbp-composer-thumb-img{display:block;width:100%;height:100%;padding:0;border:0;background:none;cursor:zoom-in}
.tbp-composer-thumb-img img{width:100%;height:100%;object-fit:cover;display:block}
.tbp-composer-thumb-del{position:absolute;top:2px;right:2px;width:18px;height:18px;border:0;border-radius:999px;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);display:inline-flex;align-items:center;justify-content:center;cursor:pointer;padding:0}
.tbp-start-images-hint{display:flex;align-items:center;gap:6px;margin-top:4px;padding:6px 9px;border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-col-bg);border:.5px solid var(--tbp-b1);color:var(--tbp-t2);font-size:11.5px}
.tbp-composer-box{position:relative;display:flex;flex-direction:column;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1);transition:border-color .14s,box-shadow .14s}
.tbp-composer-box:focus-within{border-color:var(--tbp-ring);box-shadow:0 0 0 var(--dsw-focus-ring-width,2px) var(--tbp-ring)}
.tbp-composer-title-row{display:flex;align-items:center;gap:6px;padding-right:8px;border-bottom:.5px solid var(--tbp-b1)}
.tbp-composer-title{flex:1 1 auto;min-width:0;width:100%;padding:10px 4px 6px 12px;border:0;background:transparent;color:var(--tbp-t1);font:inherit;font-size:14px;font-weight:600;line-height:20px;outline:none}
.tbp-composer-title::placeholder{color:var(--tbp-t3);font-weight:400}
.tbp-composer-ai-wrap{display:inline-flex;flex:none}
.tbp-composer-ai-btn{display:inline-flex;align-items:center;gap:4px;flex:none;height:26px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:11.5px;font-weight:500;line-height:1;white-space:nowrap;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.tbp-composer-ai-btn.is-busy{border-color:color-mix(in srgb,var(--tbp-ac) 45%,transparent);background:var(--tbp-ac-bg);color:var(--tbp-ac)}
.tbp-composer-ai-btn:disabled{opacity:.78;border-color:var(--tbp-b2);background:var(--tbp-col-bg);color:var(--tbp-t2);cursor:default}
@media (hover: hover){.tbp-composer-ai-btn:hover:not(:disabled){border-color:var(--tbp-b3);background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-composer-ai-btn.is-busy:hover:not(:disabled){border-color:var(--tbp-ac);background:var(--tbp-ac-bg);color:var(--tbp-ac)}}
.tbp-composer-area{position:relative;display:flex;flex-direction:column}
.tbp-composer-input{width:100%;min-height:112px;max-height:280px;padding:10px 12px;border:0;background:transparent;color:var(--tbp-t1);font:inherit;font-size:13.5px;line-height:21px;resize:none;outline:none}
.tbp-composer-input::placeholder{color:var(--tbp-t3)}
.tbp-composer-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-top:.5px solid var(--tbp-b1)}
.tbp-composer-loading{margin:0;font-size:12px;color:var(--tbp-t3)}
.tbp-bind-row{display:flex;flex-direction:column;gap:4px;padding-top:2px}
.tbp-bind-fallback{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:var(--tbp-t2);cursor:pointer}
.tbp-bind-hint{margin:0;font-size:11.5px;color:var(--tbp-t3);padding-left:22px}
.tbp-composer-slash-btn{display:inline-flex;align-items:center;gap:6px;padding:3px 8px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:11.5px;cursor:pointer;transition:background-color .12s,color .12s}
@media (hover: hover){.tbp-composer-slash-btn:hover:not(:disabled){background:var(--tbp-hv);color:var(--tbp-t1)}}
.tbp-composer-hint{font-size:11px;color:var(--tbp-t3);font-family:var(--tbp-mono)}
.tbp-skill-menu{position:fixed;max-height:220px;overflow-y:auto;overscroll-behavior:contain;padding:4px;border:0;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-primary);font-size:13px;line-height:19px;--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);z-index:68;display:flex;flex-direction:column;gap:2px;box-sizing:border-box}
.tbp-skill-menu.is-in-modal{z-index:1010}
.tbp-skill-item{display:flex;align-items:baseline;gap:8px;width:100%;padding:6px 9px;border:0;border-radius:var(--dsw-radius-sm,7px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;text-align:left;cursor:pointer}
.tbp-skill-item.is-active{background:var(--dsw-alias-interactive-bg-hover)}
@media (hover: hover){.tbp-skill-item:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.tbp-skill-name{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-weight:600;color:var(--dsw-alias-state-business-primary);flex:none}
.tbp-skill-desc{color:var(--dsw-alias-label-secondary);font-size:11.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.tbp-skill-empty{padding:8px 10px;font-size:12px;color:var(--dsw-alias-label-tertiary)}
.tbp-desc{width:100%;min-height:96px;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);color:var(--tbp-t1);font:inherit;font-size:13px;line-height:20px;resize:vertical}
.tbp-desc::placeholder{color:var(--tbp-t3)}
.tbp-desc:focus{border-color:var(--tbp-ac);outline:none}
.tbp-due-row{display:flex;align-items:center;gap:4px}
.tbp-date-input{flex:1;width:100%;min-width:0;height:32px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);color:var(--tbp-t1);font:inherit;font-size:13px;line-height:30px;font-variant-numeric:tabular-nums;color-scheme:inherit;transition:border-color .12s,background-color .12s,color .12s}
.tbp-date-input[data-empty=true]{color:var(--tbp-t3)}
.tbp-date-input::-webkit-calendar-picker-indicator{opacity:.52;cursor:pointer}
.tbp-date-input:focus{border-color:var(--tbp-ac);outline:none}
@media (hover:hover){.tbp-date-input:hover:not(:disabled){border-color:var(--tbp-b3)}.tbp-date-input::-webkit-calendar-picker-indicator:hover{opacity:.85}}
.tbp-labels-grid{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-label-toggle{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:999px;background:transparent;color:var(--tbp-t2);font:inherit;font-size:11.5px;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.tbp-label-toggle[aria-pressed=true]{border-color:color-mix(in srgb,var(--lbl-c) 55%,transparent);background:color-mix(in srgb,var(--lbl-c) 16%,transparent);color:var(--tbp-t1);font-weight:500}
.tbp-label-toggle.is-suggested{border-style:dashed;color:var(--tbp-t2)}
.tbp-label-toggle.is-suggested[aria-pressed=true]{border-style:solid;border-color:color-mix(in srgb,var(--tbp-ac) 50%,transparent);background:var(--tbp-ac-bg);color:var(--tbp-ac)}
.tbp-gen-body{display:flex;flex-direction:column;gap:12px;min-width:0;padding-bottom:4px}
.tbp-gen-running{display:flex;flex-direction:column;align-items:center;gap:10px;padding:28px 16px;text-align:center}
.tbp-gen-run-head{display:inline-flex;align-items:center;gap:8px;font-size:14px;font-weight:500;color:var(--tbp-t1)}
.tbp-gen-spark{display:inline-flex;color:var(--tbp-ac)}
.tbp-gen-focus-echo{max-width:100%;padding:6px 10px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-col-bg);color:var(--tbp-t2);font-size:12px;overflow-wrap:anywhere}
.tbp-gen-hint{margin:0;font-size:12px;color:var(--tbp-t3);max-width:420px;line-height:1.5}
.tbp-gen-alert{display:flex;align-items:center;gap:8px;padding:8px 10px;border:.5px solid color-mix(in srgb,var(--tbp-er) 35%,transparent);border-radius:var(--dsw-radius-md,10px);background:var(--tbp-er-bg);color:var(--tbp-er);font-size:12.5px;line-height:1.45}
.tbp-gen-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md,10px);background:var(--tbp-col-bg)}
.tbp-gen-route{flex:none}
.tbp-gen-route-in{display:inline-flex;align-items:center;gap:4px}
.tbp-gen-summary{flex:1 1 200px;min-width:0;font-size:12px;color:var(--tbp-t2);line-height:1.45}
.tbp-gen-refine{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.tbp-gen-refine-in{flex:1 1 200px;min-width:0}
.tbp-gen-subopt{flex:none}
.tbp-gen-empty{padding:24px 12px;text-align:center;color:var(--tbp-t3);font-size:12.5px}
.tbp-gen-strip-wrap{display:flex;flex-direction:column;gap:6px;min-width:0}
.tbp-gen-strip-meta{display:flex;align-items:center;justify-content:space-between;font-size:11.5px;color:var(--tbp-t3);font-variant-numeric:tabular-nums}
.tbp-gen-strip{display:flex;align-items:center;gap:6px;overflow-x:auto;padding-bottom:2px;overscroll-behavior-x:contain}
.tbp-gen-tab{display:inline-flex;align-items:center;gap:6px;flex:none;max-width:220px;min-width:0;height:30px;padding:0 9px 0 7px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1);transition:border-color .12s,background-color .12s}
.tbp-gen-tab[data-active=true]{border-color:var(--tbp-ac);background:var(--tbp-ac-bg)}
.tbp-gen-tab[data-excluded=true]{opacity:.55}
.tbp-gen-tab-btn{flex:1 1 auto;min-width:0;padding:0;border:0;background:transparent;color:var(--tbp-t1);font:inherit;font-size:12px;font-weight:500;text-align:left;cursor:pointer;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tbp-gen-editor{gap:12px}
.tbp-gen-spec{min-height:132px;font-family:var(--tbp-mono);font-size:12.5px}
.tbp-gen-sec{display:flex;flex-direction:column;gap:6px;padding-top:8px;border-top:.5px solid var(--tbp-b1)}
.tbp-gen-sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:22px}
.tbp-gen-add-btn{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,7px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:11.5px;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.tbp-gen-add-btn:disabled{opacity:.45;cursor:default}
.tbp-gen-sublist,.tbp-gen-linklist{display:flex;flex-direction:column;gap:6px}
.tbp-gen-subrow{display:flex;align-items:center;gap:6px;min-width:0}
.tbp-gen-subrow.is-off,.tbp-gen-linkrow.is-off{opacity:.55}
.tbp-gen-sub-in{flex:1 1 0;min-width:0}
.tbp-gen-sub-prio{flex:none;width:116px}
.tbp-gen-del-btn{display:inline-flex;align-items:center;justify-content:center;flex:none;width:24px;height:24px;padding:0;border:0;border-radius:var(--dsw-radius-xs,5px);background:transparent;color:var(--tbp-t3);cursor:pointer;transition:background-color .12s,color .12s}
.tbp-gen-del-btn:disabled{opacity:.4;cursor:default}
.tbp-gen-linkrow{display:flex;align-items:center;gap:8px;padding:6px 8px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1);min-width:0}
.tbp-gen-link-txt{display:flex;flex-direction:column;flex:1 1 auto;min-width:0;gap:1px}
.tbp-gen-link-title{font-size:12.5px;color:var(--tbp-t1);min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tbp-gen-link-ref{font-size:11px;font-family:var(--tbp-mono);color:var(--tbp-t3);min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tbp-gen-bind{display:flex;flex-direction:column;gap:4px;padding-top:6px;border-top:.5px solid var(--tbp-b1)}
.tbp-gen-chk-lbl{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;color:var(--tbp-t1);cursor:pointer}
.tbp-gen-warn{margin:0;font-size:11.5px;color:var(--tbp-wn)}
.tbp-gen-upd-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.tbp-gen-chips{display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-gen-chips-lbl{font-size:11.5px;color:var(--tbp-t3)}
.tbp-gen-fhead{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:18px}
.tbp-gen-fhead-acts{display:inline-flex;align-items:center;gap:6px;flex:none}
.tbp-gen-flbl{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:500;color:var(--tbp-t2)}
.tbp-gen-mod-dot{width:6px;height:6px;border-radius:50%;background:var(--tbp-ac);flex:none}
.tbp-gen-delta{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:11px;line-height:1.4;color:var(--tbp-t3);min-width:0}
.tbp-gen-delta-old{text-decoration:line-through;color:var(--dsw-alias-state-error-primary);opacity:.85;word-break:break-word}
.tbp-gen-delta-arr{color:var(--tbp-t3);flex:none}
.tbp-gen-delta-new{color:var(--dsw-alias-state-success-primary);font-weight:500;word-break:break-word}
.tbp-gen-mode-tabs{display:inline-flex;align-items:center;padding:1px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-xs,5px);background:var(--tbp-col-bg)}
.tbp-gen-mode-btn{padding:1px 7px;height:18px;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:11px;cursor:pointer;transition:background-color .12s,color .12s}
.tbp-gen-mode-btn.is-active{background:var(--dsw-alias-bg-layer-1);color:var(--tbp-t1);font-weight:500}
.tbp-diff-stats{display:inline-flex;align-items:center;gap:4px;font-family:var(--tbp-mono);font-size:11px;font-variant-numeric:tabular-nums}
.tbp-diff-add{color:var(--dsw-alias-state-success-primary)}
.tbp-diff-del{color:var(--dsw-alias-state-error-primary)}
.tbp-diff-wrap{margin-top:4px;min-width:0;max-width:100%}
.tbp-gen-revert{padding:0 5px;height:19px;border:0;border-radius:var(--dsw-radius-xs,5px);background:transparent;color:var(--tbp-ac);font:inherit;font-size:11px;cursor:pointer;transition:background-color .12s}
.tbp-gen-revert:disabled{opacity:.45;cursor:default}
.tbp-gen-discard{margin-right:auto}
.tbp-gen-ck{gap:0;line-height:0}
.tbp-gen-ck>span:last-child{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.tbp-section{display:flex;flex-direction:column;gap:8px;padding-top:12px;border-top:.5px solid var(--tbp-b1)}
.tbp-sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:24px;flex-wrap:wrap}
.tbp-sec-title{margin:0;font-size:12px;font-weight:600;color:var(--tbp-t2);display:inline-flex;align-items:center;gap:6px}
.tbp-sec-cnt{font-size:11px;font-weight:500;color:var(--tbp-t3);font-variant-numeric:tabular-nums}
.tbp-sec-acts{display:inline-flex;align-items:center;gap:2px;flex:none}
.tbp-row-hover-acts{display:inline-flex;align-items:center;gap:1px;flex:none;transition:opacity .12s}
.tbp-empty-action-row{display:inline-flex;align-items:center;gap:6px;width:100%;padding:7px 9px;border:.5px dashed var(--tbp-b2);border-radius:var(--dsw-radius-sm,7px);background:transparent;color:var(--tbp-t3);font:inherit;font-size:12px;text-align:left;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.tbp-ghost-add-btn{display:inline-flex;align-items:center;gap:5px;align-self:flex-start;height:26px;padding:0 7px;margin-left:-7px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--tbp-t3);font:inherit;font-size:12px;cursor:pointer;transition:background-color .12s,color .12s}
.tbp-chain-pill{display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 8px;border:.5px solid color-mix(in srgb,var(--tbp-ac) 38%,transparent);border-radius:999px;background:var(--tbp-ac-bg);color:var(--tbp-ac);font:inherit;font-size:11px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s}
.tbp-chain-pill:disabled{opacity:.45;cursor:default}
.tbp-sess-list{display:flex;flex-direction:column;gap:2px}
.tbp-sess-row{display:flex;flex-direction:column;gap:4px;padding:6px 7px;margin:0 -7px;border:.5px solid transparent;border-radius:var(--dsw-radius-sm,7px);background:transparent;min-width:0;transition:background-color .12s,border-color .12s}
.tbp-sess-row.is-active{border-color:color-mix(in srgb,var(--tbp-ac) 38%,transparent);background:var(--tbp-ac-bg)}
.tbp-sess-top{display:flex;align-items:center;gap:6px;min-width:0}
.tbp-sess-badges{display:flex;align-items:center;gap:4px;flex-wrap:wrap;padding-left:17px}
.tbp-sess-id{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:var(--tbp-t1)}
.tbp-sess-id[data-mono=true]{font-family:var(--tbp-mono);font-size:11.5px;color:var(--tbp-t2)}
.tbp-links-list{display:flex;flex-direction:column;gap:2px}
.tbp-links-list.is-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.tbp-links-list.is-grid .tbp-link-row{margin:0;padding:8px 10px;border-color:var(--tbp-b1);background:var(--tbp-col-bg)}
.tbp-link-row{display:flex;align-items:center;gap:6px;padding:6px 7px;margin:0 -7px;border:.5px solid transparent;border-radius:var(--dsw-radius-sm,7px);background:transparent;min-width:0;transition:border-color .12s,background-color .12s}
.tbp-spec-thumbs{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
.tbp-spec-thumb-btn{display:block;width:100%;aspect-ratio:16/10;padding:0;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,7px);background:var(--tbp-col-bg);overflow:hidden;cursor:zoom-in;transition:border-color .12s,transform .12s}
.tbp-spec-thumb-btn img{width:100%;height:100%;object-fit:cover;display:block}
.tbp-link-main{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:8px;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;text-align:left;cursor:pointer;overflow:hidden}
.tbp-link-ico{flex:none;display:inline-flex;align-items:center;justify-content:center;color:var(--tbp-t2)}
.tbp-link-copy{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px;overflow:hidden}
.tbp-link-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:500;color:var(--tbp-t1)}
.tbp-link-ref{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--tbp-mono);font-size:11px;color:var(--tbp-t3)}
.tbp-picker{display:flex;flex-direction:column;gap:10px;min-width:0}
.tbp-picker-search{display:flex;min-width:0}
.tbp-picker-list{display:flex;flex-direction:column;gap:4px;max-height:280px;overflow-y:auto;overscroll-behavior:contain;padding:2px}
.tbp-picker-empty{padding:28px 12px;text-align:center;font-size:12.5px;color:var(--tbp-t3)}
.tbp-res-item{display:flex;align-items:center;gap:9px;width:100%;padding:7px 9px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1);color:var(--tbp-t1);font:inherit;text-align:left;cursor:pointer;min-width:0;transition:border-color .12s,background-color .12s}
.tbp-res-item:disabled{opacity:.55;cursor:default}
.tbp-res-item.is-linked{border-color:color-mix(in srgb,var(--tbp-ok) 45%,transparent);background:color-mix(in srgb,var(--tbp-ok) 6%,var(--dsw-alias-bg-layer-1))}
.tbp-res-ico{flex:none;display:inline-flex;align-items:center;justify-content:center;color:var(--tbp-t2)}
.tbp-res-thumb{flex:none;width:34px;height:24px;border-radius:var(--dsw-radius-xs,4px);border:.5px solid var(--tbp-b1);background:var(--tbp-col-bg);overflow:hidden;display:inline-flex;align-items:center;justify-content:center}
.tbp-res-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.tbp-res-copy{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:1px;overflow:hidden}
.tbp-res-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:500;color:var(--tbp-t1)}
.tbp-res-sub{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--tbp-mono);font-size:11px;color:var(--tbp-t3)}
.tbp-res-tail{display:inline-flex;align-items:center;gap:5px;flex:none}
.tbp-preview-wrap{display:flex;flex-direction:column;gap:10px;min-width:0}
.tbp-preview-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.tbp-preview-path{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--tbp-mono);font-size:11.5px;color:var(--tbp-t3)}
.tbp-preview-body{max-height:min(60dvh,520px);overflow:auto;overscroll-behavior:contain;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-col-bg)}
.tbp-preview-md{padding:14px 16px;font-size:13px;line-height:20px}
.tbp-preview-pre{margin:0;padding:12px 14px;font-family:var(--tbp-mono);font-size:12px;line-height:18px;color:var(--tbp-t1);white-space:pre-wrap;overflow-wrap:anywhere}
.tbp-preview-img-wrap{display:flex;align-items:center;justify-content:center;padding:16px;min-height:220px;background:var(--tbp-col-bg)}
.tbp-preview-img{max-width:100%;max-height:min(56dvh,480px);width:auto;height:auto;border-radius:var(--dsw-radius-sm,8px);border:.5px solid var(--tbp-b1);cursor:zoom-in;display:block}
.tbp-canvas-body{display:flex;flex-direction:column;min-height:0}
.tbp-canvas-stage{display:flex;flex-direction:column;height:min(66dvh,620px);min-height:360px;overflow:hidden;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base)}
.tbp-canvas-stage>.cv-frame-wrap{flex:1 1 0;min-height:0}
.tbp-preview-empty{padding:28px 12px;text-align:center;font-size:12.5px;color:var(--tbp-t3)}
.tbp-progress{height:3px;width:100%;border-radius:999px;background:var(--tbp-b1);overflow:hidden}
.tbp-progress-fill{height:100%;border-radius:999px;background:var(--tbp-ok);transition:width .18s}
.tbp-sub-list{display:flex;flex-direction:column;gap:0}
.tbp-sub-row{display:flex;align-items:center;gap:7px;padding:6px;margin:0 -6px;border:0;border-bottom:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-xs,5px);background:transparent;min-width:0;transition:background-color .1s}
.tbp-sub-row:last-child{border-bottom:0}
.tbp-sub-btn{flex:1;min-width:0;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;font-size:12.5px;text-align:left;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-sub-btn.is-done{color:var(--tbp-t3);text-decoration:line-through}
.tbp-inline-add{display:flex;align-items:center;gap:6px}
.tbp-timeline{position:relative;display:flex;flex-direction:column;gap:12px;padding-left:16px}
.tbp-timeline::before{content:'';position:absolute;left:4px;top:8px;bottom:8px;width:1px;background:var(--tbp-b1)}
.tbp-tl-item{position:relative;display:flex;flex-direction:column;gap:4px;min-width:0}
.tbp-tl-dot{position:absolute;left:-15px;top:6px;width:7px;height:7px;border-radius:50%;background:var(--tbp-t3);box-shadow:0 0 0 2.5px var(--dsw-alias-bg-base)}
.tbp-tl-dot[data-author=agent]{background:var(--tbp-ac)}
.tbp-tl-main{display:flex;flex-direction:column;gap:4px;min-width:0}
.tbp-tl-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-height:20px;font-size:11.5px;color:var(--tbp-t3)}
.tbp-tl-author{font-weight:600;color:var(--tbp-t2)}
.tbp-tl-author[data-author=agent]{color:var(--tbp-ac)}
.tbp-tl-time{font-size:11px;color:var(--tbp-t3)}
.tbp-tl-sess-chip{display:inline-flex;align-items:center;gap:3px;max-width:180px;min-width:0;height:19px;padding:0 6px;border:.5px solid var(--tbp-b1);border-radius:999px;background:var(--tbp-col-bg);color:var(--tbp-t2);font:inherit;font-size:10.5px;cursor:pointer;overflow:hidden;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
.tbp-tl-sess-chip>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-tl-acts{margin-left:auto}
.tbp-note-body{margin:0;font-size:12.5px;line-height:18px;color:var(--tbp-t1);white-space:pre-wrap;overflow-wrap:anywhere}
.tbp-note-composer{display:flex;flex-direction:column;gap:6px}
.tbp-note-composer-foot{display:flex;align-items:center;justify-content:space-between;gap:8px}
.tbp-form{display:flex;flex-direction:column;gap:14px;padding-bottom:4px}
.tbp-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.tbp-field{display:flex;flex-direction:column;gap:5px;min-width:0}
.tbp-field>span,.tbp-form-grid>span,.tbp-manage-input-row>span,.tbp-manage-edit>span{width:100%;min-width:0}
.tbp-field>label,.tbp-field-label{font-size:12px;font-weight:500;color:var(--tbp-t2)}
.tbp-swatches{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.tbp-swatch{width:20px;height:20px;border-radius:50%;border:2px solid transparent;padding:0;cursor:pointer}
.tbp-swatch[aria-pressed=true]{box-shadow:0 0 0 2px var(--dsw-alias-bg-layer-1),0 0 0 3.5px var(--tbp-t1)}
.tbp-manage-list{display:flex;flex-direction:column;gap:6px;max-height:300px;overflow-y:auto;padding-right:2px}
.tbp-manage-row{display:flex;flex-direction:column;gap:10px;padding:9px 10px 9px 12px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1)}
.tbp-manage-row-top{display:flex;align-items:center;gap:8px;min-width:0}
.tbp-manage-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500;font-size:13px;color:var(--tbp-t1)}
.tbp-manage-meta{display:inline-flex;align-items:center;gap:8px;flex:none}
.tbp-manage-count{min-width:54px;text-align:right;font-size:11.5px;color:var(--tbp-t3);font-variant-numeric:tabular-nums;white-space:nowrap}
.tbp-manage-acts{display:inline-flex;align-items:center;gap:2px;flex:none}
.tbp-manage-edit{display:flex;flex-direction:column;gap:10px;padding-top:10px;border-top:.5px solid var(--tbp-b1)}
.tbp-manage-add{display:flex;flex-direction:column;gap:10px;padding:12px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1)}
.tbp-manage-input-row{display:grid;grid-template-columns:minmax(0,1fr) 156px;gap:8px;align-items:center}
.tbp-manage-foot-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.tbp-switch-card{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 14px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);cursor:pointer}
.tbp-switch-card.is-select{cursor:default;flex-wrap:wrap}
.tbp-switch-copy{display:flex;flex-direction:column;gap:3px;min-width:0}
.tbp-switch-copy strong{font-size:13px;font-weight:500}
.tbp-switch-copy span{font-size:12px;color:var(--tbp-t2)}
.tbp-field-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.tbp-field-head>label{font-size:12px;font-weight:500;color:var(--tbp-t2)}
.tbp-tpl-trigger{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:11.5px;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.tbp-tpl-trigger.is-open{background:var(--tbp-hv);border-color:var(--tbp-b3);color:var(--tbp-t1)}
.tbp-tpl-trigger:disabled{opacity:.5;cursor:default}
.tbp-tpl-dot{width:6px;height:6px;border-radius:50%;background:var(--tbp-ac);flex:none}
.tbp-tpl-card{display:flex;flex-direction:column;gap:10px;padding:12px 14px;border:.5px solid var(--dsw-alias-settings-card-stroke,var(--tbp-b1));border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-bg-layer-1));color:var(--tbp-t1);font-size:13px;line-height:19px}
.tbp-tpl-card.is-compact{padding:10px 12px;border-radius:var(--dsw-radius-md,10px);background:var(--tbp-col-bg)}
.tbp-tpl-switch{display:flex;align-items:center;justify-content:space-between;gap:12px;padding-top:10px;border-top:.5px solid var(--tbp-b1)}
.tbp-tpl-head{display:flex;flex-direction:column;gap:3px;min-width:0}
.tbp-tpl-head-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.tbp-tpl-head-row strong{font-size:13px;font-weight:500;color:var(--tbp-t1)}
.tbp-tpl-sub{font-size:12px;color:var(--tbp-t3);line-height:1.45}
.tbp-tpl-badge{display:inline-flex;align-items:center;height:20px;padding:0 7px;border-radius:999px;border:.5px solid var(--tbp-b2);background:var(--dsw-alias-bg-layer-1);color:var(--tbp-t3);font-size:11px;font-weight:500;white-space:nowrap}
.tbp-tpl-badge.is-custom{border-color:color-mix(in srgb,var(--tbp-ac) 40%,transparent);background:var(--tbp-ac-bg);color:var(--tbp-ac)}
.tbp-tpl-vars{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-tpl-var-chip{display:inline-flex;align-items:center;height:24px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:999px;background:var(--dsw-alias-bg-layer-1);color:var(--tbp-t2);font:inherit;font-size:11.5px;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.tbp-tpl-var-chip.is-toggle{border-style:dashed;background:transparent;color:var(--tbp-t3)}
.tbp-tpl-var-chip:disabled{opacity:.45;cursor:default}
.tbp-tpl-hint{font-size:11.5px;color:var(--tbp-t3);line-height:1.45}
.tbp-tpl-preview{margin:0;padding:10px 12px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-col-bg);color:var(--tbp-t2);font:inherit;font-size:12px;line-height:18px;white-space:pre-wrap;overflow-wrap:anywhere;max-height:180px;overflow-y:auto;overscroll-behavior:contain}
.tbp-tpl-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.tbp-tpl-acts{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;margin-left:auto}
.tbp-tpl-preview-btn{display:inline-flex;align-items:center;height:28px;padding:0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--tbp-t2);font:inherit;font-size:12px;cursor:pointer;transition:background-color .12s,color .12s}
.tbp-tpl-preview-btn:disabled{opacity:.45;cursor:default}
@media (hover:hover){.tbp-tpl-trigger:hover:not(:disabled),.tbp-tpl-var-chip:hover:not(:disabled),.tbp-gen-add-btn:hover:not(:disabled),.tbp-gen-tab:hover{border-color:var(--tbp-b3);background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-tpl-preview-btn:hover:not(:disabled),.tbp-gen-revert:hover:not(:disabled){background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-gen-del-btn:hover:not(:disabled){background:var(--tbp-er-bg);color:var(--tbp-er)}}
.tbp-palette-backdrop{position:fixed;inset:0;z-index:68;background:var(--dsw-alias-bg-mask-1);display:flex;align-items:flex-start;justify-content:center;padding-top:min(18dvh,120px)}
[role="presentation"]:has(>.tbp-palette-modal){padding-bottom:max(24px,var(--dsh-frame-overlay-top,24px),env(safe-area-inset-bottom,0px))}
[role="dialog"].tbp-modal.tbp-palette-modal{width:min(400px,100%);max-height:100%;padding:0;gap:0;overscroll-behavior:contain;color:var(--tbp-t1);font-size:13px;line-height:19px}
.tbp-palette-content{padding:0;min-height:0;overflow:hidden}
.tbp-palette-inner{display:flex;flex-direction:column;gap:8px;padding:12px;min-width:0}
.tbp-palette-foot{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:6px 4px 0;border-top:.5px solid var(--tbp-b1);font-size:11px;color:var(--tbp-t3)}
.tbp-palette-hint{display:inline-flex;align-items:center;gap:4px}
.tbp-sk{display:inline-flex;align-items:center;gap:2px}
.tbp-preview-code{margin:0;border:0;border-radius:0}
.tbp-preview-json{padding:10px 12px;font-size:12px}
.tbp-preview-bin{display:flex;flex-direction:column;align-items:center;gap:10px}
.tbp-inline-editor{width:100%;min-width:0}
.tbp-pill-chip{height:24px;font-size:11.5px}
.tbp-hover-card{display:flex;flex-direction:column;gap:5px;min-width:0;color:var(--dsw-alias-hovercard-label-primary)}
.tbp-hover-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11px;line-height:15px;color:var(--dsw-alias-hovercard-label-tertiary)}
.tbp-hover-id{font-family:var(--tbp-mono)}
.tbp-hover-title{font-size:12.5px;line-height:18px;font-weight:600;color:var(--dsw-alias-hovercard-label-primary);overflow-wrap:anywhere}
.tbp-hover-desc{margin:0;font-size:11.5px;line-height:17px;color:var(--dsw-alias-hovercard-label-secondary);overflow-wrap:anywhere}
.tbp-hover-rt{display:inline-flex;align-items:center;gap:5px;font-size:11px;line-height:16px;color:var(--dsw-alias-hovercard-label-secondary)}
.tbp-hover-links{display:flex;flex-direction:column;gap:2px;padding-top:2px;font-size:11px;line-height:16px;color:var(--dsw-alias-hovercard-label-tertiary)}
.tbp-hover-link{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-vcol-scroll{max-height:min(74dvh,760px);overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable}
.tbp-vlist-scroll{max-height:min(64dvh,640px);overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable}
.tbp-routine-vscroll{max-height:min(74dvh,760px);overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable;padding-right:2px}
.tbp-vstage{position:relative;width:100%;flex:none}
.tbp-vitem{position:absolute;top:0;left:0;width:100%}
.tbp-vlist-sep .tbp-list-row{border-top:.5px solid var(--tbp-b1)}
.tbp-vgrid-row{display:grid;gap:12px;align-items:stretch}
.tbp-dock-split{flex:1;min-width:0;min-height:0;display:flex;flex-direction:column;overflow:hidden}
.tbp-dock-pane{flex:1;min-width:0;min-height:0;width:100%;height:100%;display:flex;flex-direction:column;overflow:hidden}
.tbp-dock-tab-title{display:inline-flex;align-items:center;gap:5px;min-width:0}
.tbp-dock-tab-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-spec-dock .tbp-spec-main{padding:20px 32px 56px}
.tbp-palette{width:min(380px,calc(100vw - 24px));display:flex;flex-direction:column;gap:6px;padding:10px;border:0;border-radius:var(--dsw-radius-md,12px);background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter);-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent)}
.tbp-palette-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:600;color:var(--tbp-t2);padding:0 2px}
.tbp-palette-list{display:flex;flex-direction:column;gap:2px;max-height:240px;overflow-y:auto;overscroll-behavior:contain}
.tbp-pop-item{display:flex;align-items:center;gap:7px;width:100%;height:30px;padding:0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--tbp-t1);font:inherit;font-size:12.5px;text-align:left;cursor:pointer;white-space:nowrap}
.tbp-pop-item[data-active=true]{background:var(--tbp-act);font-weight:500}
.tbp-empty-state{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:56px 20px;text-align:center;color:var(--tbp-t3)}
.tbp-empty-state p{margin:0}
.tbp-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:color-mix(in srgb,var(--dsw-alias-state-error-primary) 86%,var(--dsw-alias-label-primary));--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color);color:var(--dsw-alias-label-on-color)}
.tbp-policy-box{display:flex;flex-direction:column;gap:12px;padding:10px 12px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md);background:var(--tbp-col-bg)}
.tbp-policy-chips{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-ev-chip{font-family:var(--tbp-mono);font-size:11px}
.tbp-policy-hint{font-size:11.5px;color:var(--tbp-t3);line-height:1.45}
.tbp-policy-err{font-size:11.5px;color:var(--tbp-er)}
.tbp-missing-ev-list{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-top:4px}
.tbp-sync-spec-btn{border-color:color-mix(in srgb,var(--tbp-wn) 45%,transparent);background:var(--tbp-wn-bg);color:var(--tbp-wn)}
.tbp-ev-missing-bar{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-ev-missing-btn{display:inline-flex;align-items:center;gap:3px;height:21px;padding:0 7px;border:.5px dashed color-mix(in srgb,var(--tbp-wn) 48%,transparent);border-radius:999px;background:var(--tbp-wn-bg);color:var(--tbp-wn);font:inherit;font-family:var(--tbp-mono);font-size:10.5px;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s}
.tbp-ev-missing-btn:disabled{opacity:.45;cursor:default}
.tbp-ev-list{display:flex;flex-direction:column;gap:4px}
.tbp-ev-row{display:flex;flex-direction:column;gap:5px;padding:8px 10px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,7px);background:var(--tbp-col-bg);min-width:0;transition:border-color .12s,background-color .12s}
.tbp-ev-row.is-editing{border-color:var(--tbp-ac)}
.tbp-ev-top{display:flex;align-items:center;gap:6px;min-width:0}
.tbp-ev-meta{font-size:11px;color:var(--tbp-t3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.tbp-ev-summary{font-size:12.5px;line-height:18px;color:var(--tbp-t1);white-space:pre-wrap;overflow-wrap:anywhere}
.tbp-ev-summary-in{min-height:56px}
.tbp-ev-thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:6px;padding-top:3px}
.tbp-ev-thumbs.is-wide{grid-template-columns:repeat(auto-fill,minmax(136px,1fr));gap:8px}
.tbp-ev-thumb-btn{display:block;width:100%;aspect-ratio:16/10;padding:0;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,7px);background:var(--dsw-alias-bg-base);overflow:hidden;cursor:zoom-in;transition:border-color .12s}
.tbp-ev-thumb-btn img{width:100%;height:100%;object-fit:cover;display:block}
.tbp-ev-atts{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-top:3px}
.tbp-ev-att-chip{display:inline-flex;align-items:center;gap:6px;max-width:100%;min-width:0;padding:4px 8px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,7px);background:var(--dsw-alias-bg-base);color:var(--tbp-t1);font:inherit;font-size:12px;cursor:pointer;overflow:hidden;white-space:nowrap;transition:border-color .12s,background-color .12s}
.tbp-ev-att-title{min-width:0;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-ev-staged{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-top:2px}
.tbp-ev-stage-chip{display:inline-flex;align-items:center;gap:5px;max-width:100%;min-width:0;height:26px;padding:0 5px 0 8px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,7px);background:var(--dsw-alias-bg-base);color:var(--tbp-t1);font-size:11.5px;overflow:hidden;white-space:nowrap}
.tbp-ev-stage-title{min-width:0;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-ev-stage-del{display:inline-flex;align-items:center;justify-content:center;flex:none;width:16px;height:16px;padding:0;border:0;border-radius:999px;background:transparent;color:var(--tbp-t3);cursor:pointer}
.tbp-composer-tools{display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}
.tbp-ev-uri{display:inline-flex;align-items:center;gap:4px;align-self:flex-start;max-width:100%;min-width:0;padding:0;border:0;background:none;color:var(--tbp-ac);font:inherit;font-family:var(--tbp-mono);font-size:11px;text-decoration:none;cursor:pointer;overflow:hidden;white-space:nowrap}
.tbp-ev-uri>span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-ev-composer{display:flex;flex-direction:column;gap:7px;padding:8px 9px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-col-bg)}
.tbp-ev-form-row{display:flex;align-items:center;gap:6px;min-width:0}
.tbp-ev-kind-btn{flex:none;height:30px;padding:0 8px}
.tbp-asbuilt-row{display:flex;align-items:center;gap:6px;padding-top:4px;flex-wrap:wrap}
.tbp-routine-due-dot{width:6px;height:6px;border-radius:50%;background:var(--tbp-wn);flex:none}
.tbp-routines{display:flex;flex-direction:column;gap:14px;padding:16px 16px 36px;max-width:1180px;margin:0 auto;width:100%}
.tbp-routines-hero{display:flex;flex-direction:column;align-items:center;text-align:center;gap:10px;padding:34px 20px 26px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-lg,14px);background:var(--tbp-col-bg)}
.tbp-routines-hero-ico{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:var(--dsw-radius-md,12px);border:.5px solid var(--tbp-b2);background:var(--tbp-card);color:var(--tbp-t2)}
.tbp-routines-hero-title{margin:0;font-size:16px;line-height:22px;font-weight:600;color:var(--tbp-t1)}
.tbp-routines-hero-hint{margin:0;max-width:480px;font-size:13px;line-height:20px;color:var(--tbp-t2)}
.tbp-starter-sec{display:flex;flex-direction:column;gap:10px}
.tbp-starter-heading{margin:0;font-size:12px;font-weight:600;color:var(--tbp-t2)}
.tbp-starter-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:12px}
.tbp-starter-card{display:flex;flex-direction:column;gap:10px;padding:14px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md,12px);background:var(--tbp-card);transition:border-color .12s,background-color .12s}
.tbp-starter-top{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
.tbp-starter-body-btn{display:flex;flex-direction:column;gap:5px;width:100%;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;text-align:left;cursor:pointer;flex:1 1 auto}
.tbp-starter-foot{display:flex;align-items:center;justify-content:flex-end;gap:6px;padding-top:8px;border-top:.5px solid var(--tbp-b1)}
.tbp-routines-strip{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.tbp-routines-strip-l{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.tbp-strip-cnt{font-size:10.5px;color:var(--tbp-t3);font-variant-numeric:tabular-nums}
.tbp-routines-proj-only{margin-left:auto}
.tbp-routine-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:12px}
.tbp-routine-card{display:flex;flex-direction:column;gap:10px;padding:13px 14px;border:.5px solid var(--tbp-b2);border-radius:var(--dsw-radius-md,12px);background:var(--tbp-card);cursor:pointer;transition:border-color .12s,background-color .12s,box-shadow .12s}
.tbp-routine-card.is-due{border-color:color-mix(in srgb,var(--tbp-wn) 36%,var(--tbp-b2))}
.tbp-routine-card.is-selected{border-color:var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 6%,var(--tbp-card))}
.tbp-rc-top{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
.tbp-rc-top-l{display:flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;overflow:hidden}
.tbp-rc-top-r{display:flex;align-items:center;gap:2px;flex:none;color:var(--tbp-t3)}
.tbp-rc-scope{display:inline-flex;align-items:center;gap:5px;min-width:0;overflow:hidden;white-space:nowrap;font-size:11.5px;color:var(--tbp-t2)}
.tbp-rc-scope-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-rc-prio{display:inline-flex;align-items:center;flex:none}
.tbp-rc-cadence{display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 7px;border-radius:999px;font-size:11px;font-weight:500;line-height:16px;white-space:nowrap;flex:none}
.tbp-rc-cadence[data-state=due]{background:var(--tbp-wn-bg);border:.5px solid color-mix(in srgb,var(--tbp-wn) 38%,transparent);color:var(--tbp-wn)}
.tbp-rc-cadence[data-state=fresh]{background:var(--tbp-col-bg);border:.5px solid var(--tbp-b1);color:var(--tbp-t3)}
.tbp-rc-pin{transition:opacity .12s,background-color .12s,color .12s}
.tbp-rc-pin.is-pinned{color:var(--tbp-ac)}
.tbp-btn.is-pinned{color:var(--tbp-ac)}
.tbp-rc-body-btn{display:flex;flex-direction:column;gap:4px;width:100%;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;text-align:left;cursor:pointer;flex:1 1 auto}
.tbp-rc-title{font-size:14px;line-height:20px;font-weight:600;color:var(--tbp-t1);overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tbp-rc-snippet{font-size:12.5px;line-height:18px;color:var(--tbp-t2);overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.tbp-rc-meta{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}
.tbp-rc-pill{display:inline-flex;align-items:center;gap:4px;height:19px;max-width:160px;min-width:0;padding:0 6px;border:.5px solid var(--tbp-b1);border-radius:999px;background:var(--tbp-col-bg);color:var(--tbp-t2);font-size:10.5px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tbp-rc-pill.is-mono{font-family:var(--tbp-mono);font-size:10px}
.tbp-rc-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;padding-top:9px;border-top:.5px solid var(--tbp-b1);min-width:0}
.tbp-rc-foot-l{display:flex;align-items:center;gap:5px;flex:1 1 auto;min-width:0;overflow:hidden}
.tbp-rc-recency{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;color:var(--tbp-t3);font-variant-numeric:tabular-nums}
.tbp-rc-active-chip{display:inline-flex;align-items:center;gap:5px;max-width:100%;min-width:0;height:24px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:999px;background:var(--tbp-col-bg);color:var(--tbp-t1);font:inherit;font-size:11.5px;cursor:pointer;overflow:hidden;white-space:nowrap;transition:background-color .12s,border-color .12s}
.tbp-rc-active-more{font-size:10.5px;color:var(--tbp-t3);font-variant-numeric:tabular-nums;flex:none}
.tbp-switch-card.is-compact{height:32px;padding:0 10px;border-color:var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md)}
.tbp-switch-inline-copy{display:inline-flex;align-items:center;gap:6px;min-width:0;overflow:hidden;white-space:nowrap;font-size:12.5px;color:var(--tbp-t1)}
.tbp-routine-active-banner{justify-content:space-between;flex-wrap:wrap}
.tbp-routine-active-copy{flex:1 1 200px;min-width:0}
.tbp-rd-title{margin:0;font-size:17px;line-height:1.35;font-weight:640;letter-spacing:-.012em;color:var(--tbp-t1);overflow-wrap:anywhere}
.tbp-rd-meta{padding-top:10px}
.tbp-rd-kv-static{gap:6px;font-size:12.5px;color:var(--tbp-t1);min-height:28px;overflow:hidden}
.tbp-rd-sub-note{font-size:11.5px;color:var(--tbp-t3);white-space:nowrap;flex:none}
.tbp-rd-model-val{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--tbp-t1)}
.tbp-rd-md{font-size:13px;line-height:20px}
.tbp-rd-empty-runs{margin:0;font-size:12px;color:var(--tbp-t3)}
.tbp-rd-runs{display:flex;flex-direction:column;gap:4px}
.tbp-rd-run-row{display:flex;align-items:center;gap:7px;width:100%;min-height:34px;padding:5px 8px;border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-sm,8px);background:var(--tbp-col-bg);color:var(--tbp-t1);font:inherit;font-size:12.5px;text-align:left;cursor:pointer;min-width:0;overflow:hidden;white-space:nowrap;transition:background-color .12s,border-color .12s}
.tbp-rd-run-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-rd-run-time{flex:none;font-size:11px;color:var(--tbp-t3);font-variant-numeric:tabular-nums;white-space:nowrap}
@media (hover:hover){.tbp-routine-card:hover,.tbp-starter-card:hover{border-color:var(--tbp-b3)}.tbp-rc-pin{opacity:0}.tbp-rc-pin.is-pinned,.tbp-routine-card:hover .tbp-rc-pin,.tbp-routine-card:focus-within .tbp-rc-pin{opacity:1}.tbp-rc-active-chip:hover,.tbp-rd-run-row:hover{border-color:var(--tbp-b3);background:var(--tbp-hv)}}
@container (max-width:720px){.tbp-routine-grid,.tbp-starter-grid,.tbp-links-list.is-grid{grid-template-columns:minmax(0,1fr)}}
@media (hover:hover){.tbp-ev-row:hover{border-color:var(--tbp-b3)}.tbp-ev-row:hover .tbp-row-hover-acts{opacity:1}.tbp-ev-missing-btn:hover:not(:disabled){border-color:var(--tbp-wn)}.tbp-ev-uri:hover{text-decoration:underline}.tbp-ws-nav-btn:hover,.tbp-ev-att-chip:hover{border-color:var(--tbp-b3);background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-ev-thumb-btn:hover{border-color:var(--tbp-b3)}.tbp-ev-stage-del:hover{background:var(--tbp-er-bg);color:var(--tbp-er)}:is(.tbp-spec-preview-md,.tbp-note-md,.tbp-spec-md) a[href^="dsh-resource://"]:hover{background:var(--tbp-hv);border-color:var(--tbp-b3);color:var(--tbp-ac)}}
.tbp-root[data-density=compact] .tbp-col-body{gap:4px;padding:6px}
.tbp-root[data-density=compact] .tbp-lane-cell{gap:4px;padding:5px}
.tbp-root[data-density=compact] .tbp-card{padding:6px 8px;gap:2px}
.tbp-root[data-density=compact] .tbp-card-top{gap:4px;font-size:10.5px;line-height:15px}
.tbp-root[data-density=compact] .tbp-card .tbp-inline-trigger{width:18px;height:18px}
.tbp-root[data-density=compact] .tbp-card-title-btn{font-size:12.5px;line-height:16.5px;-webkit-line-clamp:1}
.tbp-root[data-density=compact] .tbp-card-labels{gap:3px}
.tbp-root[data-density=compact] .tbp-label-pill{height:16px;padding:0 5px;font-size:10px;line-height:14px}
.tbp-root[data-density=compact] .tbp-card-meta{gap:5px;padding-top:1px;font-size:10.5px;line-height:14px}
.tbp-root[data-density=compact] .tbp-list-row{min-height:30px;padding:2px 10px;gap:6px}
.tbp-root[data-density=compact] .tbp-list-row.is-subtask{min-height:26px;padding:2px 10px 2px 30px}
.tbp-root[data-density=compact] .tbp-focus-rail{gap:4px;padding:6px}
.tbp-root[data-density=compact] .tbp-focus-item{padding:6px 8px;gap:2px}
.tbp-root[data-density=compact] .tbp-focus-item-title-btn{font-size:12px;line-height:16px;-webkit-line-clamp:1}
@media (hover:hover){.tbp-more-btn:hover{border-color:var(--tbp-b3);background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-more-btn.is-muted:hover{border-color:transparent;background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-focus-closed-toggle:hover{background:var(--tbp-hv);color:var(--tbp-t1)}}
@media (hover:hover){.tbp-proj-pill:hover,.tbp-btn:hover:not(:disabled),.tbp-chip:hover,.tbp-col.is-collapsed:hover,.tbp-col-quick-btn:hover,.tbp-add-stage-col:hover,.tbp-inline-trigger:hover,.tbp-meta-btn:hover,.tbp-sub-toggle:hover,.tbp-card-sub-row:hover,.tbp-list-row:hover,.tbp-pop-item:hover:not(:disabled),.tbp-embed-tab:hover,.tbp-res-item:hover:not(:disabled),.tbp-kv-btn:hover:not(:disabled),.tbp-kv-due-wrap:hover,.tbp-lbl-pop-row:hover,.tbp-lbl-pop-create:hover:not(:disabled),.tbp-spec-preview-empty:hover:not(:disabled),.tbp-ghost-add-btn:hover:not(:disabled),.tbp-sub-row:hover,.tbp-sess-row:hover,.tbp-link-row:hover,.tbp-pipe-cur-btn:hover:not(:disabled){background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-select-trigger:hover:not(:disabled),.tbp-id-pill:hover,.tbp-pipe-next:hover:not(:disabled),.tbp-pulse-pill:hover,.tbp-prop-pill:hover:not(:disabled),.tbp-kv-add-lbl:hover:not(:disabled),.tbp-empty-action-row:hover:not(:disabled),.tbp-tl-sess-chip:hover,.tbp-sub-del-no:hover{border-color:var(--tbp-b3);background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-spec-live-btn:hover,.tbp-rt-pill.is-clickable:hover,.tbp-chain-pill:hover:not(:disabled){filter:brightness(1.06)}.tbp-pipe-step:hover:not(:disabled){opacity:.85;height:6px}.tbp-card:hover,.tbp-focus-item:hover,.tbp-res-item:hover:not(:disabled),.tbp-spec-thumb-btn:hover{border-color:var(--tbp-b3)}.tbp-link-main:hover .tbp-link-title{text-decoration:underline}.tbp-quick-chat,.tbp-sub-chat-btn,.tbp-sub-del-btn,.tbp-kv-clear,.tbp-lbl-pop-del,.tbp-row-hover-acts{opacity:0}.tbp-card:hover .tbp-quick-chat,.tbp-card:focus-within .tbp-quick-chat,.tbp-list-row:hover .tbp-quick-chat,.tbp-list-row:focus-within .tbp-quick-chat,.tbp-card-sub-row:hover .tbp-sub-chat-btn,.tbp-card-sub-row:focus-within .tbp-sub-chat-btn,.tbp-card-sub-row:hover .tbp-sub-del-btn,.tbp-card-sub-row:focus-within .tbp-sub-del-btn,.tbp-list-row.is-subtask:hover .tbp-sub-del-btn,.tbp-list-row.is-subtask:focus-within .tbp-sub-del-btn,.tbp-sub-row:hover .tbp-row-hover-acts,.tbp-sub-row:focus-within .tbp-row-hover-acts,.tbp-sess-row:hover .tbp-row-hover-acts,.tbp-sess-row:focus-within .tbp-row-hover-acts,.tbp-link-row:hover .tbp-row-hover-acts,.tbp-link-row:focus-within .tbp-row-hover-acts,.tbp-tl-item:hover .tbp-row-hover-acts,.tbp-tl-item:focus-within .tbp-row-hover-acts,.tbp-ev-row:hover .tbp-row-hover-acts,.tbp-ev-row:focus-within .tbp-row-hover-acts,.tbp-kv-row:hover .tbp-kv-clear,.tbp-kv-row:focus-within .tbp-kv-clear,.tbp-lbl-pop-row:hover .tbp-lbl-pop-del,.tbp-lbl-pop-row:focus-within .tbp-lbl-pop-del{opacity:1}.tbp-sub-chat-btn:hover,.tbp-kv-clear:hover:not(:disabled){background:var(--tbp-hv);color:var(--tbp-t1)}.tbp-kv-label-x:hover:not(:disabled),.tbp-lbl-pop-del:hover:not(:disabled),.tbp-sub-del-btn:hover,.tbp-sub-del-ghost:hover:not(:disabled){opacity:1;background:var(--tbp-er-bg);color:var(--tbp-er)}.tbp-parent-crumb:hover,.tbp-crumb-btn:hover,.tbp-sess-focus-btn:hover{color:var(--tbp-t1);text-decoration:underline}.tbp-title-input:hover:not(:focus):not(:disabled){background:var(--tbp-hv)}}
@media (max-width:1120px){.tbp-spec-top{display:flex;flex-wrap:wrap;justify-content:space-between}.tbp-spec-split-chat{min-width:0}}
@media (max-width:900px){.tbp-spec-body{flex-direction:column}.tbp-spec-main{padding:16px 14px 36px}.tbp-spec-rail{width:100%;flex:none;border-left:0;border-top:.5px solid var(--tbp-b1);max-height:46dvh}}
@media (max-width:768px){.tbp-focus-rail{width:100%;flex:1 1 auto;border-right:0}.tbp-focus.is-mobile-work .tbp-focus-rail{display:none}.tbp-focus.is-mobile-queue .tbp-focus-work{display:none}.tbp-focus-back{display:inline-flex}.tbp-focus-bar{flex-wrap:wrap;gap:6px}.tbp-col,.tbp-swim-col-h,.tbp-lane-cell{width:min(280px,calc(100vw - 32px))}}
@media (max-width:768px),(pointer:coarse){.tbp-palette{background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));backdrop-filter:none;-webkit-backdrop-filter:none}.tbp-select-trigger,.tbp-date-input,.tbp-desc,.tbp-title-input,.tbp-composer-input,.tbp-composer-title,.tbc-in{font-size:16px}.tbp-select-trigger,.tbp-date-input,.tbp-desc,.tbp-title-input,.tbc-in{min-height:36px}.tbp-shortcuts,.tbp-kbd,.tbp-sk,.tbp-composer-hint{display:none}}
@container tbc-settings (max-width:460px){.tbp-set-row,.tbc-set-card.tbp-set-row{grid-template-columns:minmax(0,1fr);gap:8px}}
@media (max-width:520px){.tbp-form-grid,.tbp-manage-input-row,.tbc-g2,.tbp-set-row,.tbc-set-card.tbp-set-row{grid-template-columns:minmax(0,1fr);gap:8px}.tbp-gen-subrow{flex-wrap:wrap}.tbp-gen-sub-prio{width:100%}}
@media (max-width:600px){.tbp-routines{padding:10px 10px 28px}.tbp-mobile-cols{display:flex}.tbp-main.is-board{overflow:hidden}.tbp-board{width:100%;min-width:0;padding:8px 10px 10px}.tbp-col,.tbp-col.is-collapsed{width:100%;flex:1 0 100%;padding:0;align-items:stretch}.tbp-col.is-mobile-hidden,.tbp-swim-col-h.is-mobile-hidden,.tbp-lane-cell.is-mobile-hidden,.tbp-add-stage-col,.tbp-spec-collapse-btn,.tbp-spec-close-btn{display:none}.tbp-swim-wrap{min-width:100%;padding:10px}.tbp-swim-col-h,.tbp-lane-cell{width:100%;flex:1 0 100%}.tbp-btn,.tbp-proj-pill,.tbp-chip{min-height:34px}.tbp-kbd,.tbp-sk{display:none}.tbp-list-end .tbp-label-pill{display:none}.tbp-spec-top{gap:6px}.tbp-spec-top-left{gap:6px}.tbp-drawer-head{gap:4px;padding:max(8px,env(safe-area-inset-top)) 10px 8px 10px}.tbp-drawer-head-end{gap:3px;flex-wrap:nowrap}.tbp-drawer-back-chat span{display:none}}
@container (max-width:600px){.tbp-mobile-cols{display:flex}.tbp-main.is-board{overflow:hidden}.tbp-board{width:100%;min-width:0;padding:8px 10px 10px}.tbp-col,.tbp-col.is-collapsed{width:100%;flex:1 0 100%;padding:0;align-items:stretch}.tbp-col.is-mobile-hidden,.tbp-swim-col-h.is-mobile-hidden,.tbp-lane-cell.is-mobile-hidden,.tbp-add-stage-col{display:none}.tbp-drawer,.tbp-drawer.is-chat,.tbp-drawer.is-split{position:absolute;inset:0;width:100%;border-left:0;z-index:35}.tbp-drawer-back-chat{display:inline-flex}.tbp-kbd,.tbp-sk{display:none}}
@media (max-width:768px){
.tbp-root{container-type:normal}
.tbp-top,[data-platform=darwin] .tbp-top{padding:8px 10px;gap:6px;max-height:60dvh;overflow-y:auto;overscroll-behavior:contain}
.tbp-top[data-focus-work=true]{display:none}
.tbp-focus-bar{display:grid;grid-template-columns:auto minmax(0,1fr)}
.tbp-focus-title{white-space:normal;overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;line-height:1.35}
.tbp-focus-acts{grid-column:1/-1;flex-wrap:nowrap;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none}
.tbp-focus-acts>*{flex:none}
.tbp-row-head{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px}
.tbp-brand-title{font-size:18px}
.tbp-projects{grid-column:1/-1;grid-row:2;flex-wrap:nowrap;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;padding:1px}
.tbp-projects>*{flex:none}
.tbp-head-right{grid-column:2;grid-row:1;flex-wrap:nowrap}
.tbp-wait-pill,.tbp-attn-pill{padding-inline:8px}
.tbp-search-wrap{min-width:0;max-width:none;flex:1 1 0}
.tbp-controls{margin:0;flex:0 0 100%;padding:8px;background:var(--dsw-alias-bg-layer-1);border:.5px solid var(--tbp-b1);border-radius:var(--dsw-radius-md)}
.tbp-controls[hidden]{display:none}
.tbp-drawer,.tbp-drawer.is-chat,.tbp-drawer.is-split{position:fixed;inset:0;width:100%;height:100dvh;z-index:65;padding-bottom:env(safe-area-inset-bottom);border-left:0;overscroll-behavior:contain}
.tbp-drawer-head{flex-wrap:wrap;padding:max(10px,env(safe-area-inset-top)) 12px 10px 12px}
html[data-platform="darwin"] .tbp-drawer-head{padding-left:max(12px,var(--dsh-frame-leading-clearance,0px))}
.tbp-drawer-head-end{margin-left:auto;flex-wrap:wrap;min-width:0;max-width:100%}
.tbp-spec-view{position:fixed;inset:0;width:100%;height:100dvh;z-index:66;padding-bottom:env(safe-area-inset-bottom);overscroll-behavior:contain}
.tbp-spec-top{display:flex;flex-wrap:wrap;padding:max(10px,env(safe-area-inset-top)) 12px 10px 12px}
html[data-platform="darwin"] .tbp-spec-top{padding-top:max(10px,env(safe-area-inset-top));padding-left:max(12px,var(--dsh-frame-leading-clearance,0px))}
.tbp-spec-top-right{flex-wrap:wrap;max-width:100%;justify-content:flex-end;margin-left:auto}
.tbp-spec-top-center{order:3;width:100%;display:flex;justify-content:center}
.tbp-routine-grid,.tbp-starter-grid,.tbp-links-list.is-grid{grid-template-columns:minmax(0,1fr)}
.tbp-routines{padding:12px 10px 28px}
}
@media (max-width:600px){.tbp-form-grid.tbp-create-fields{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}}
@media (max-width:460px){.tbp-drawer:not(.tbp-routine-drawer) .tbp-crumb-project,.tbp-drawer:not(.tbp-routine-drawer) .tbp-crumb-project-sep,.tbp-spec-top .tbp-crumb-project,.tbp-spec-top .tbp-crumb-project-sep,.tbp-drawer-full-lbl{display:none}}
@media (pointer:coarse){
.tbp-shortcuts,.tbp-kbd,.tbp-sk,.tbp-composer-hint{display:none}
.tbp-quick-chat,.tbp-row-hover-acts,.tbp-kv-clear,.tbp-lbl-pop-del,.tbp-rc-pin,.tbp-sub-chat-btn,.tbp-sub-del-btn{opacity:1}
.tbp-switch-card.is-compact{min-height:36px;height:auto}
.tbp-pop-item{min-height:36px;height:auto}
.tbp-lbl-pop-del{min-width:36px}
.tbp-top button,.tbp-mobile-cols button,.tbp-drawer-head button,.tbp-spec-top button,.tbp-focus-bar button,.tbp-modal button:not(.tbp-swatch):not(.tbp-composer-thumb-del),.tbp-lbl-pop button,.tbp-embed-tab,.tbp-kv-btn,.tbp-prop-pill:not(.is-icon),.tbp-rc-active-chip,.tbp-rd-run-row,.tbp-routines-strip button,.tbp-rc-foot button,.tbp-starter-foot button{min-height:36px}
.tbp-root :is(input,textarea),.tbp-modal :is(input,textarea),.tbp-tpl-card :is(input,textarea),.tbp-lbl-pop :is(input,textarea){font-size:16px}
}
@media (prefers-reduced-motion:reduce){.tbp-root *,.tbp-root *::before,.tbp-root *::after,.tbp-modal *,.tbp-modal *::before,.tbp-modal *::after,.tbp-lbl-pop *,.tbp-lbl-pop *::before,.tbp-lbl-pop *::after{transition-duration:0.01ms !important;animation-duration:0.01ms !important}}
[role=dialog].tbc-modal,.tbc-modal :is(*,*::before,*::after){box-sizing:border-box}
[role=presentation]:has(>.tbc-modal){padding-bottom:max(24px,var(--dsh-frame-overlay-top,24px),env(safe-area-inset-bottom,0px))}
[role=dialog].tbc-modal{width:min(500px,100%);max-height:100%}
[role=dialog].tbc-modal.tbc-modal-sm{width:min(420px,100%)}
.tbc-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:color-mix(in srgb,var(--dsw-alias-state-error-primary) 86%,var(--dsw-alias-label-primary));--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color);color:var(--dsw-alias-label-on-color)}
.tbc-modal-content{min-height:0;overflow-y:auto;overscroll-behavior:contain}
` },
    },
  }),
})
