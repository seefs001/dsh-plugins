window.__ModuleLoader__.load({
  id: 'dsh-task-board',
  chunk: 'client.board.js',
  factory(require) {
    const React = require('react')
    const { Button, Input, Modal, Switch, Tag, StateDot } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const memo = typeof React.memo === 'function' ? React.memo : fn => fn
    const NS = 'task-board-page'
    const PREFS_KEY = 'dsh-task-board.prefs.v1'

    const STAGE_CATEGORIES = ['unstarted', 'started', 'completed', 'cancelled']
    const PRIORITY_ORDER = ['urgent', 'high', 'medium', 'low', 'none']
    const STAGE_COLORS = ['#8b8f98', '#5e6ad2', '#26b5ce', '#4cb782', '#f2c94c', '#f2994a', '#eb5757', '#a78bfa', '#ec4899']
    const LABEL_COLORS = ['#8b5cf6', '#6366f1', '#0ea5e9', '#10b981', '#eab308', '#f97316', '#ef4444', '#ec4899', '#64748b']
    const RUNTIME_RANK = { needs_attention: 3, running: 2, ready: 1, idle: 0 }

    const EN = {
      boardTitle: 'Task Board',
      allProjects: 'All',
      newProject: 'New project',
      searchPlaceholder: 'Search tasks…',
      searchLabel: 'Search tasks',
      clearSearch: 'Clear search',
      needsAttention: 'Needs attention ({n})',
      layoutBoard: 'Board',
      layoutList: 'List',
      groupBy: 'Group',
      group_stage: 'Stage',
      group_priority: 'Priority',
      group_project: 'Project',
      group_label: 'Label',
      swimlane: 'Swimlane',
      swim_none: 'No lanes',
      swim_project: 'Project',
      swim_priority: 'Priority',
      filters: 'Filters',
      manage: 'Manage',
      refresh: 'Refresh',
      newTask: 'New task',
      filterPriority: 'Priority',
      filterLabels: 'Labels',
      filterAll: 'All',
      showClosed: 'Show closed',
      clearFilters: 'Clear filters',
      addStage: 'Add stage',
      addTaskInCol: 'Add task',
      moreActions: 'Column actions',
      editStage: 'Edit stage',
      moveLeft: 'Move left',
      moveRight: 'Move right',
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
      openChat: 'Open chat',
      startChat: 'Start chat',
      chatCountOne: '1 chat',
      chatCountMany: '{n} chats',
      nestAsSubtask: 'Nest as subtask',
      nestedToast: 'Nested under {id}',
      emptyColumn: 'No tasks',
      emptyBoard: 'No tasks match the current view.',
      emptyBoardHint: 'Create a task with C or adjust filters.',
      loadingBoard: 'Loading task board…',
      loadFailed: 'Could not load task board',
      retry: 'Retry',
      opFailed: 'Action failed',
      saved: 'Saved',
      copiedId: 'Copied {id}',
      copyId: 'Copy ID',
      deleteTask: 'Delete task',
      deleteTaskConfirm: 'Delete {id}?',
      deleteTaskSubtasksHint: 'Subtasks will be promoted to the parent level.',
      close: 'Close',
      cancel: 'Cancel',
      save: 'Save',
      create: 'Create',
      delete: 'Delete',
      done: 'Done',
      reload: 'Reload',
      conflictBanner: 'This task was modified elsewhere (version conflict). Reload to see the latest version.',
      titlePlaceholder: 'Task title',
      descLabel: 'Description',
      descPlaceholder: 'Add markdown description, acceptance criteria, or links… (Cmd+Enter to save)',
      unsavedChanges: 'Unsaved',
      propStage: 'Stage',
      propPriority: 'Priority',
      propProject: 'Project',
      propDue: 'Due date',
      propParent: 'Parent task',
      propLabels: 'Labels',
      noParent: 'None',
      clearDue: 'Clear due date',
      addLabelPlaceholder: 'Add or create label…',
      openParent: 'Open parent',
      sectionChats: 'Conversations',
      startChatBrief: 'Start Chat (with brief)',
      openBlankChat: 'Open Blank Chat',
      newGitWorktree: 'New Git worktree',
      primarySession: 'Primary',
      open: 'Open',
      unlink: 'Unlink',
      noChats: 'No linked conversations yet. Start one with the task brief.',
      sectionSubtasks: 'Subtasks',
      addSubtaskPlaceholder: '+ Add subtask (Enter)',
      toggleSubtask: 'Toggle subtask completion',
      sectionNotes: 'Notes & deliverables',
      authorUser: 'You',
      authorAgent: 'Agent',
      openSourceChat: 'Open source chat',
      deleteNote: 'Delete note',
      notePlaceholder: 'Add a progress note or deliverable summary… (Cmd+Enter)',
      addNote: 'Add note',
      noNotes: 'No notes yet.',
      manageTitle: 'Manage board',
      tabStages: 'Stages',
      tabLabels: 'Labels',
      tabSettings: 'Settings',
      stageScope: 'Scope',
      scopeGlobal: 'Global stages',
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
      labelColor: 'Color',
      addLabelSubmit: 'Create label',
      deleteLabelConfirm: 'Delete label “{name}”?',
      noLabelsYet: 'No labels yet. Create one below.',
      autoMoveToReviewLabel: 'Auto-move task to Review when an agent turn ends',
      autoMoveToReviewHint: 'Automatically moves an open linked task from earlier stages into Review once the agent finishes a turn without errors.',
      projectName: 'Project name',
      projectKey: 'Key (optional)',
      projectKeyHint: '2–12 uppercase letters, digits, or underscores. Leave blank to auto-generate.',
      projectCwd: 'Workspace directory (optional)',
      projectColor: 'Color',
      createProjectTitle: 'New project',
      createTaskTitle: 'New task',
      editStageTitle: 'Edit stage',
      createStageTitle: 'New stage',
      palette_stage: 'Change stage',
      palette_priority: 'Change priority',
      palette_labels: 'Toggle labels',
      paletteFilter: 'Filter…',
      paletteCreateLabel: 'Create label “{name}”',
      overdue: 'Overdue',
      dueToday: 'Today',
      justNow: 'just now',
      shortcutsHint: 'C new · / search · J/K nav · S/P/L edit',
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
      sessionUnlinked: 'Unlinked chat',
      settingsSaved: 'Settings updated',
    }

    const ZH = {
      boardTitle: '任务看板',
      allProjects: '全部',
      newProject: '新建项目',
      searchPlaceholder: '搜索任务…',
      searchLabel: '搜索任务',
      clearSearch: '清除搜索',
      needsAttention: '待关注 ({n})',
      layoutBoard: '看板',
      layoutList: '列表',
      groupBy: '分组',
      group_stage: '阶段',
      group_priority: '优先级',
      group_project: '项目',
      group_label: '标签',
      swimlane: '泳道',
      swim_none: '无泳道',
      swim_project: '项目',
      swim_priority: '优先级',
      filters: '筛选',
      manage: '管理',
      refresh: '刷新',
      newTask: '新建任务',
      filterPriority: '优先级',
      filterLabels: '标签',
      filterAll: '全部',
      showClosed: '显示已关闭',
      clearFilters: '清除筛选',
      addStage: '添加阶段',
      addTaskInCol: '新建任务',
      moreActions: '列操作',
      editStage: '编辑阶段',
      moveLeft: '左移',
      moveRight: '右移',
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
      openChat: '打开对话',
      startChat: '发起对话',
      chatCountOne: '1 个对话',
      chatCountMany: '{n} 个对话',
      nestAsSubtask: '嵌套为子任务',
      nestedToast: '已嵌套至 {id}',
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
      deleteTaskSubtasksHint: '子任务将自动上移到父级。',
      close: '关闭',
      cancel: '取消',
      save: '保存',
      create: '创建',
      delete: '删除',
      done: '完成',
      reload: '重新加载',
      conflictBanner: '该任务已在别处更新（版本冲突），请重新加载获取最新内容。',
      titlePlaceholder: '任务标题',
      descLabel: '描述',
      descPlaceholder: '输入 Markdown 描述、验收标准或链接…（Cmd+Enter 保存）',
      unsavedChanges: '未保存',
      propStage: '阶段',
      propPriority: '优先级',
      propProject: '项目',
      propDue: '截止日期',
      propParent: '父任务',
      propLabels: '标签',
      noParent: '无',
      clearDue: '清除截止日期',
      addLabelPlaceholder: '输入标签名并回车创建…',
      openParent: '查看父任务',
      sectionChats: '关联对话',
      startChatBrief: '发起对话（含任务简报）',
      openBlankChat: '新建空白对话',
      newGitWorktree: '新建 Git Worktree',
      primarySession: '主对话',
      open: '打开',
      unlink: '解绑',
      noChats: '暂无关联对话，可直接携带任务简报发起对话。',
      sectionSubtasks: '子任务',
      addSubtaskPlaceholder: '+ 添加子任务（回车提交）',
      toggleSubtask: '切换子任务完成状态',
      sectionNotes: '备注与交付物',
      authorUser: '你',
      authorAgent: 'Agent',
      openSourceChat: '打开来源对话',
      deleteNote: '删除备注',
      notePlaceholder: '记录进展备注或交付摘要…（Cmd+Enter 提交）',
      addNote: '添加备注',
      noNotes: '暂无备注。',
      manageTitle: '看板管理',
      tabStages: '阶段',
      tabLabels: '标签',
      tabSettings: '设置',
      stageScope: '作用域',
      scopeGlobal: '全局阶段',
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
      labelColor: '颜色',
      addLabelSubmit: '创建标签',
      deleteLabelConfirm: '删除标签“{name}”？',
      noLabelsYet: '暂无标签，可在下方创建。',
      autoMoveToReviewLabel: 'Agent 回合结束时自动移入 Review',
      autoMoveToReviewHint: '关联对话正常结束回合且无错误时，自动将仍在前置阶段的开放任务移入 Review 阶段。',
      projectName: '项目名称',
      projectKey: '代号（可选）',
      projectKeyHint: '2–12 位大写字母、数字或下划线，留空则自动生成。',
      projectCwd: '工作目录路径（可选）',
      projectColor: '颜色',
      createProjectTitle: '新建项目',
      createTaskTitle: '新建任务',
      editStageTitle: '编辑阶段',
      createStageTitle: '新建阶段',
      palette_stage: '切换阶段',
      palette_priority: '设置优先级',
      palette_labels: '编辑标签',
      paletteFilter: '输入筛选…',
      paletteCreateLabel: '新建标签“{name}”',
      overdue: '已逾期',
      dueToday: '今天',
      justNow: '刚刚',
      shortcutsHint: 'C 新建 · / 搜索 · J/K 移动 · S/P/L 快捷编辑',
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
      sessionUnlinked: '已解绑对话',
      settingsSaved: '设置已更新',
    }

    const CSS = `
.tbp-root{--tbp-mono:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);--tbp-t1:var(--dsw-alias-label-primary);--tbp-t2:var(--dsw-alias-label-secondary);--tbp-t3:var(--dsw-alias-label-tertiary);--tbp-b1:var(--dsw-alias-border-l1);--tbp-b2:var(--dsw-alias-border-l2);--tbp-b3:var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));--tbp-hv:var(--dsw-alias-interactive-bg-hover);--tbp-act:var(--dsw-specific-sidebar-nav-item-active);--tbp-ac:var(--dsw-alias-state-business-primary);--tbp-ac-bg:var(--dsw-alias-state-business-tertiary);--tbp-wn:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));--tbp-wn-bg:var(--dsw-alias-state-warn-tertiary);--tbp-ok:var(--dsw-alias-state-success-primary);--tbp-ok-bg:var(--dsw-alias-state-success-tertiary);--tbp-er:var(--dsw-alias-state-error-primary);--tbp-er-bg:var(--dsw-alias-interactive-bg-hover-danger);--tbp-card:var(--dsw-alias-card-fill,var(--dsw-alias-bg-layer-1));--tbp-mp:var(--dsw-alias-bg-module-platform);--tbp-ring:var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));container-type:inline-size;display:flex;flex-direction:column;height:100%;width:100%;overflow:hidden;background:var(--dsw-alias-bg-base);color:var(--tbp-t1);font-size:13px;line-height:19px}
.tbp-root *,.tbp-root *::before,.tbp-root *::after{box-sizing:border-box}
.tbp-root :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--tbp-ring);outline-offset:-1px}
.tbp-top{flex:none;display:flex;flex-direction:column;gap:8px;padding:10px 16px;border-bottom:.5px solid var(--tbp-b1);background:var(--dsw-alias-bg-base)}
[data-platform=darwin] .tbp-top{padding-top:calc(10px + var(--dsh-frame-top-clearance,0px))}
.tbp-bar{display:flex;align-items:center;gap:8px 10px;flex-wrap:wrap;min-width:0}
.tbp-brand{display:inline-flex;align-items:center;gap:7px;flex:none;margin-right:4px}
.tbp-brand-title{margin:0;font-size:15px;line-height:22px;font-weight:600;letter-spacing:-.01em;white-space:nowrap}
.tbp-projects{display:flex;align-items:center;gap:4px;flex-wrap:wrap;min-width:0}
.tbp-proj-pill{display:inline-flex;align-items:center;gap:5px;height:26px;max-width:180px;min-width:0;padding:0 9px;border:.5px solid var(--tbp-b1);border-radius:999px;background:transparent;color:var(--tbp-t2);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;overflow:hidden;transition:background-color .12s,border-color .12s,color .12s}
@media (hover:hover){.tbp-proj-pill:hover{background:var(--tbp-hv);color:var(--tbp-t1)}}
.tbp-proj-pill[aria-pressed=true]{background:var(--tbp-act);border-color:var(--tbp-b3);color:var(--tbp-t1);font-weight:500}
.tbp-proj-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-proj-key{font-family:var(--tbp-mono);font-size:10px;color:var(--tbp-t3);flex:none}
.tbp-dot{width:7px;height:7px;border-radius:50%;flex:none}
.tbp-search-wrap{position:relative;flex:1 1 180px;min-width:140px;max-width:300px}
.tbp-search-end{position:absolute;right:6px;top:50%;transform:translateY(-50%);display:flex;align-items:center}
.tbp-kbd{min-width:18px;padding:0 5px;border:.5px solid var(--tbp-b2);border-radius:4px;font-family:var(--tbp-mono);font-size:10.5px;line-height:16px;text-align:center;color:var(--tbp-t3);pointer-events:none}
.tbp-controls{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-left:auto}
.tbp-attn-pill{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 10px;border:.5px solid color-mix(in srgb,var(--tbp-wn) 38%,transparent);border-radius:999px;background:var(--tbp-wn-bg);color:var(--tbp-wn);font:inherit;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s}
.tbp-attn-pill[aria-pressed=true]{border-color:var(--tbp-wn);box-shadow:inset 0 0 0 .5px var(--tbp-wn)}
.tbp-seg{display:inline-flex;align-items:center;padding:2px;border:.5px solid var(--tbp-b2);border-radius:8px;background:var(--tbp-mp)}
.tbp-seg-btn{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:0;border-radius:6px;background:transparent;color:var(--tbp-t2);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;transition:background-color .12s,color .12s}
.tbp-seg-btn[aria-pressed=true]{background:var(--dsw-alias-bg-base);color:var(--tbp-t1);font-weight:500;box-shadow:0 1px 2px rgba(0,0,0,.06)}
.tbp-select{height:28px;max-width:152px;min-width:0;padding:0 22px 0 8px;border:.5px solid var(--tbp-b2);border-radius:7px;background:var(--tbp-mp) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12' fill='none'%3E%3Cpath d='M3 4.5L6 7.5L9 4.5' stroke='%2381858C' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") no-repeat right 6px center/11px 11px;color:var(--tbp-t1);font:inherit;font-size:12px;cursor:pointer;appearance:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-select-full{max-width:none;width:100%;height:30px}
.tbp-icon-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:28px;min-width:28px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:7px;background:transparent;color:var(--tbp-t2);font:inherit;font-size:12px;cursor:pointer;white-space:nowrap;transition:background-color .12s,color .12s,border-color .12s}
@media (hover:hover){.tbp-icon-btn:hover:not(:disabled){background:var(--tbp-hv);color:var(--tbp-t1)}}
.tbp-icon-btn:disabled{opacity:.4;cursor:default}
.tbp-icon-btn[aria-pressed=true]{background:var(--tbp-act);border-color:var(--tbp-b3);color:var(--tbp-t1)}
.tbp-icon-btn[data-ghost=true]{border-color:transparent;padding:0 5px;height:24px;min-width:24px}
.tbp-badge-n{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:var(--tbp-ac);color:#fff;font-size:10px;font-weight:600;font-variant-numeric:tabular-nums}
.tbp-filters{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;padding-top:6px;border-top:.5px solid var(--tbp-b1);font-size:12px}
.tbp-filter-group{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-filter-label{font-size:11px;font-weight:500;color:var(--tbp-t3);text-transform:uppercase;letter-spacing:.03em;margin-right:2px}
.tbp-chip{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:999px;background:transparent;color:var(--tbp-t2);font:inherit;font-size:11.5px;cursor:pointer;white-space:nowrap;transition:background-color .12s,border-color .12s,color .12s}
@media (hover:hover){.tbp-chip:hover{background:var(--tbp-hv);color:var(--tbp-t1)}}
.tbp-chip[aria-pressed=true]{background:var(--tbp-act);border-color:var(--tbp-b3);color:var(--tbp-t1);font-weight:500}
.tbp-switch-inline{display:inline-flex;align-items:center;gap:6px;margin-left:auto}
.tbp-mobile-cols{display:none;gap:5px;overflow-x:auto;scrollbar-width:none;padding:8px 12px 4px;border-bottom:.5px solid var(--tbp-b1);flex:none}
.tbp-mobile-cols::-webkit-scrollbar{display:none}
.tbp-body{flex:1;min-height:0;display:flex;overflow:hidden;position:relative}
.tbp-main{flex:1;min-width:0;min-height:0;overflow:auto;overscroll-behavior:contain;position:relative}
.tbp-board{display:flex;align-items:stretch;gap:10px;padding:12px 16px 24px;min-height:100%;width:max-content;min-width:100%}
.tbp-col{display:flex;flex-direction:column;width:286px;flex:0 0 286px;min-height:240px;border-radius:10px;background:color-mix(in srgb,var(--tbp-mp) 55%,transparent);border:.5px solid var(--tbp-b1)}
.tbp-col.is-collapsed{width:40px;flex:0 0 40px;align-items:center;cursor:pointer;padding:10px 0;gap:10px}
@media (hover:hover){.tbp-col.is-collapsed:hover{background:var(--tbp-hv)}}
.tbp-col-vert{writing-mode:vertical-rl;text-orientation:mixed;font-size:12px;font-weight:500;color:var(--tbp-t2);white-space:nowrap;max-height:180px;overflow:hidden;text-overflow:ellipsis}
.tbp-col-head{display:flex;align-items:center;gap:6px;height:38px;padding:0 8px 0 10px;border-bottom:.5px solid var(--tbp-b1);flex:none;min-width:0}
.tbp-col-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:600;color:var(--tbp-t1)}
.tbp-col-count{flex:none;font-size:11px;color:var(--tbp-t3);font-variant-numeric:tabular-nums;padding:0 4px}
.tbp-col-acts{display:flex;align-items:center;gap:2px;flex:none}
.tbp-col-add{opacity:0;transition:opacity .12s}
.tbp-col-head:hover .tbp-col-add,.tbp-col-head:focus-within .tbp-col-add{opacity:1}
@media (pointer:coarse){.tbp-col-add{opacity:1}}
.tbp-col-body{flex:1;display:flex;flex-direction:column;gap:6px;padding:8px;min-height:120px;border-radius:0 0 10px 10px;transition:background-color .12s,box-shadow .12s}
.tbp-col-body[data-drop=append]{background:var(--tbp-ac-bg);box-shadow:inset 0 0 0 1.5px var(--tbp-ac)}
.tbp-col-empty{padding:18px 8px;text-align:center;font-size:11.5px;color:var(--tbp-t3)}
.tbp-add-stage-col{flex:0 0 180px;height:40px;display:inline-flex;align-items:center;justify-content:center;gap:6px;border:.5px dashed var(--tbp-b2);border-radius:10px;background:transparent;color:var(--tbp-t3);font:inherit;font-size:12.5px;cursor:pointer;transition:background-color .12s,color .12s,border-color .12s}
@media (hover:hover){.tbp-add-stage-col:hover{background:var(--tbp-hv);color:var(--tbp-t1);border-color:var(--tbp-b3)}}
.tbp-swim-wrap{display:flex;flex-direction:column;min-width:max-content;padding:12px 16px 24px;gap:10px}
.tbp-swim-cols-head{display:flex;gap:10px;position:sticky;top:0;z-index:5;background:var(--dsw-alias-bg-base);padding:4px 0 8px;border-bottom:.5px solid var(--tbp-b1)}
.tbp-swim-col-h{width:276px;flex:0 0 276px;display:flex;align-items:center;gap:6px;height:34px;padding:0 10px;border-radius:8px;background:var(--tbp-mp);border:.5px solid var(--tbp-b1);min-width:0}
.tbp-swim-col-h.is-collapsed{width:40px;flex:0 0 40px;justify-content:center;padding:0}
.tbp-lane{display:flex;flex-direction:column;border:.5px solid var(--tbp-b1);border-radius:10px;background:color-mix(in srgb,var(--tbp-mp) 35%,transparent)}
.tbp-lane-head{display:flex;align-items:center;gap:7px;height:36px;padding:0 12px;border:0;background:transparent;color:var(--tbp-t1);font:inherit;font-size:12.5px;font-weight:600;text-align:left;cursor:pointer;border-bottom:.5px solid var(--tbp-b1)}
.tbp-lane.is-collapsed .tbp-lane-head{border-bottom:0}
.tbp-lane-row{display:flex;gap:10px;padding:8px}
.tbp-lane-cell{width:276px;flex:0 0 276px;min-height:86px;display:flex;flex-direction:column;gap:6px;padding:6px;border-radius:8px;border:.5px solid var(--tbp-b1);background:var(--dsw-alias-bg-base);transition:background-color .12s,box-shadow .12s}
.tbp-lane-cell.is-collapsed{width:40px;flex:0 0 40px;align-items:center;justify-content:center;color:var(--tbp-t3);font-size:11px}
.tbp-lane-cell[data-drop=append]{background:var(--tbp-ac-bg);box-shadow:inset 0 0 0 1.5px var(--tbp-ac)}
.tbp-card{position:relative;display:flex;flex-direction:column;gap:5px;padding:9px 10px;border:.5px solid var(--tbp-b2);border-radius:9px;background:var(--tbp-card);cursor:pointer;user-select:none;transition:border-color .12s,background-color .12s,box-shadow .12s,opacity .12s}
@media (hover:hover){.tbp-card:hover{border-color:var(--tbp-b3)}}
.tbp-card.is-dragging{opacity:.42}
.tbp-card.is-selected{border-color:var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 6%,var(--tbp-card))}
.tbp-card.is-focused{box-shadow:0 0 0 1.5px var(--tbp-ac)}
.tbp-card[data-drop=nest]{box-shadow:inset 0 0 0 1.5px var(--tbp-ac);background:color-mix(in srgb,var(--tbp-ac) 10%,var(--tbp-card))}
.tbp-card[data-drop=before]::before,.tbp-card[data-drop=after]::after{content:'';position:absolute;left:2px;right:2px;height:2px;border-radius:2px;background:var(--tbp-ac);pointer-events:none;z-index:4}
.tbp-card[data-drop=before]::before{top:-4px}
.tbp-card[data-drop=after]::after{bottom:-4px}
.tbp-nest-chip{position:absolute;right:6px;bottom:6px;z-index:5;padding:1px 7px;border-radius:999px;background:var(--tbp-ac);color:#fff;font-size:10.5px;font-weight:600;line-height:16px;pointer-events:none;white-space:nowrap}
.tbp-card-top{display:flex;align-items:center;gap:5px;min-width:0;font-size:11px;line-height:16px;color:var(--tbp-t3)}
.tbp-card-id{font-family:var(--tbp-mono);font-size:11px;color:var(--tbp-t3);flex:none}
.tbp-card-top-right{display:flex;align-items:center;gap:3px;margin-left:auto;flex:none}
.tbp-inline-trigger{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;padding:0;border:0;border-radius:5px;background:transparent;color:inherit;cursor:pointer;flex:none;transition:background-color .12s}
@media (hover:hover){.tbp-inline-trigger:hover{background:var(--tbp-hv)}}
.tbp-quick-chat{opacity:0;transition:opacity .12s,background-color .12s}
.tbp-card:hover .tbp-quick-chat,.tbp-card:focus-within .tbp-quick-chat,.tbp-list-row:hover .tbp-quick-chat,.tbp-list-row:focus-within .tbp-quick-chat{opacity:1}
@media (pointer:coarse){.tbp-quick-chat{opacity:1}}
.tbp-rt-pill{display:inline-flex;align-items:center;gap:4px;padding:0 5px;height:17px;border-radius:999px;font-size:10.5px;font-weight:500;line-height:15px;white-space:nowrap;flex:none}
.tbp-rt-pill[data-rt=running]{background:var(--tbp-ac-bg);color:var(--tbp-ac)}
.tbp-rt-pill[data-rt=needs_attention]{background:var(--tbp-wn-bg);color:var(--tbp-wn)}
.tbp-rt-pill[data-rt=ready]{background:var(--tbp-ok-bg);color:var(--tbp-ok)}
.tbp-parent-crumb{display:inline-flex;align-items:center;gap:3px;max-width:100%;min-width:0;padding:0;border:0;background:none;color:var(--tbp-t3);font:inherit;font-size:11px;line-height:15px;text-align:left;cursor:pointer;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
@media (hover:hover){.tbp-parent-crumb:hover{color:var(--tbp-t1);text-decoration:underline}}
.tbp-card-title{font-size:13px;line-height:18px;font-weight:500;color:var(--tbp-t1);overflow-wrap:anywhere;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.tbp-card-labels{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.tbp-label-pill{display:inline-flex;align-items:center;gap:4px;height:18px;max-width:140px;min-width:0;padding:0 6px;border-radius:999px;border:.5px solid color-mix(in srgb,var(--lbl-c) 35%,transparent);background:color-mix(in srgb,var(--lbl-c) 12%,transparent);color:var(--tbp-t1);font-size:10.5px;line-height:16px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tbp-label-dot{width:5.5px;height:5.5px;border-radius:50%;flex:none;background:var(--lbl-c)}
.tbp-card-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-top:2px;font-size:11px;line-height:16px;color:var(--tbp-t3)}
.tbp-meta-item{display:inline-flex;align-items:center;gap:3px;white-space:nowrap;font-variant-numeric:tabular-nums}
.tbp-meta-item[data-tone=danger]{color:var(--tbp-er);font-weight:500}
.tbp-meta-item[data-tone=warn]{color:var(--tbp-wn);font-weight:500}
.tbp-meta-item[data-tone=ok]{color:var(--tbp-ok)}
.tbp-meta-btn{display:inline-flex;align-items:center;gap:3px;height:18px;padding:0 6px;border:.5px solid var(--tbp-b1);border-radius:999px;background:var(--tbp-mp);color:var(--tbp-t2);font:inherit;font-size:10.5px;cursor:pointer;white-space:nowrap;transition:background-color .12s,color .12s}
@media (hover:hover){.tbp-meta-btn:hover{background:var(--tbp-hv);color:var(--tbp-t1)}}
.tbp-list{display:flex;flex-direction:column;padding:12px 16px 32px;gap:12px;max-width:1180px;margin:0 auto;width:100%}
.tbp-list-group{border:.5px solid var(--tbp-b1);border-radius:10px;background:var(--tbp-card);overflow:hidden}
.tbp-list-ghead{display:flex;align-items:center;gap:7px;height:36px;padding:0 10px;background:var(--tbp-mp);border-bottom:.5px solid var(--tbp-b1)}
.tbp-list-group.is-collapsed .tbp-list-ghead{border-bottom:0}
.tbp-list-gtoggle{display:inline-flex;align-items:center;gap:7px;flex:1;min-width:0;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;font-size:12.5px;font-weight:600;text-align:left;cursor:pointer;overflow:hidden;white-space:nowrap}
.tbp-list-rows{display:flex;flex-direction:column}
.tbp-list-row{display:flex;align-items:center;gap:8px;min-height:36px;padding:5px 10px;border-top:.5px solid var(--tbp-b1);cursor:pointer;transition:background-color .1s}
.tbp-list-row:first-child{border-top:0}
@media (hover:hover){.tbp-list-row:hover{background:var(--tbp-hv)}}
.tbp-list-row.is-selected{background:color-mix(in srgb,var(--tbp-ac) 8%,transparent)}
.tbp-list-row.is-focused{box-shadow:inset 2px 0 0 var(--tbp-ac)}
.tbp-list-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:500;color:var(--tbp-t1)}
.tbp-list-end{display:flex;align-items:center;gap:6px;flex:none}
.tbp-pop-wrap{position:relative;display:inline-flex}
.tbp-pop{position:absolute;top:calc(100% + 4px);left:0;z-index:45;min-width:172px;max-height:260px;overflow-y:auto;padding:4px;border:.5px solid var(--tbp-b2);border-radius:10px;background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter);-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);box-shadow:var(--dsw-elevation-prominent)}
.tbp-pop[data-align=right]{left:auto;right:0}
.tbp-pop-item{display:flex;align-items:center;gap:7px;width:100%;height:28px;padding:0 8px;border:0;border-radius:6px;background:transparent;color:var(--tbp-t1);font:inherit;font-size:12px;text-align:left;cursor:pointer;white-space:nowrap}
@media (hover:hover){.tbp-pop-item:hover:not(:disabled){background:var(--tbp-hv)}}
.tbp-pop-item:disabled{opacity:.4;cursor:default}
.tbp-pop-item[data-active=true]{background:var(--tbp-act);font-weight:500}
.tbp-pop-item[data-danger=true]{color:var(--tbp-er)}
.tbp-pop-sep{height:.5px;margin:4px 6px;background:var(--tbp-b1)}
.tbp-drawer{width:clamp(360px,38vw,520px);flex:none;display:flex;flex-direction:column;border-left:.5px solid var(--tbp-b2);background:var(--dsw-alias-bg-base);overflow:hidden;z-index:20}
.tbp-drawer-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 14px;border-bottom:.5px solid var(--tbp-b1);flex:none}
.tbp-crumb{display:flex;align-items:center;gap:5px;min-width:0;font-size:12px;color:var(--tbp-t3);overflow:hidden;white-space:nowrap}
.tbp-crumb-btn{padding:0;border:0;background:none;color:var(--tbp-t2);font:inherit;cursor:pointer;max-width:130px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media (hover:hover){.tbp-crumb-btn:hover{color:var(--tbp-t1);text-decoration:underline}}
.tbp-drawer-body{flex:1;min-height:0;overflow-y:auto;padding:14px 16px 28px;display:flex;flex-direction:column;gap:16px}
.tbp-confirm-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:8px;border:.5px solid color-mix(in srgb,var(--tbp-er) 35%,transparent);background:var(--tbp-er-bg);color:var(--tbp-er);font-size:12px}
.tbp-banner{display:flex;align-items:center;gap:8px;padding:9px 11px;border-radius:8px;border:.5px solid var(--tbp-b2);background:var(--tbp-mp);font-size:12px;color:var(--tbp-t2)}
.tbp-banner[data-tone=warn]{border-color:color-mix(in srgb,var(--tbp-wn) 40%,transparent);background:var(--tbp-wn-bg);color:var(--tbp-wn)}
.tbp-banner[data-tone=error]{border-color:color-mix(in srgb,var(--tbp-er) 35%,transparent);background:var(--tbp-er-bg);color:var(--tbp-er)}
.tbp-title-input{width:100%;padding:4px 6px;margin:-4px -6px;border:.5px solid transparent;border-radius:7px;background:transparent;color:var(--tbp-t1);font:inherit;font-size:16px;line-height:23px;font-weight:600}
.tbp-title-input:hover{border-color:var(--tbp-b1)}
.tbp-title-input:focus{border-color:var(--tbp-ac);background:var(--tbp-mp);outline:none}
.tbp-desc{width:100%;min-height:92px;padding:9px 10px;border:.5px solid var(--tbp-b2);border-radius:8px;background:var(--tbp-mp);color:var(--tbp-t1);font:inherit;font-size:12.5px;line-height:19px;resize:vertical}
.tbp-desc:focus{border-color:var(--tbp-ac);background:var(--dsw-alias-bg-base);outline:none}
.tbp-props{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px;padding:10px 12px;border:.5px solid var(--tbp-b1);border-radius:9px;background:color-mix(in srgb,var(--tbp-mp) 55%,transparent)}
.tbp-prop{display:flex;flex-direction:column;gap:4px;min-width:0}
.tbp-prop-span{grid-column:1 / -1}
.tbp-prop-label{font-size:11px;font-weight:500;color:var(--tbp-t3)}
.tbp-due-row{display:flex;align-items:center;gap:4px}
.tbp-date-input{flex:1;min-width:0;height:30px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:7px;background:var(--tbp-mp);color:var(--tbp-t1);font:inherit;font-size:12px}
.tbp-labels-editor{display:flex;flex-direction:column;gap:7px}
.tbp-labels-grid{display:flex;align-items:center;gap:5px;flex-wrap:wrap}
.tbp-label-toggle{display:inline-flex;align-items:center;gap:5px;height:24px;padding:0 8px;border:.5px solid var(--tbp-b2);border-radius:999px;background:transparent;color:var(--tbp-t2);font:inherit;font-size:11.5px;cursor:pointer;transition:background-color .12s,border-color .12s,color .12s}
.tbp-label-toggle[aria-pressed=true]{border-color:color-mix(in srgb,var(--lbl-c) 55%,transparent);background:color-mix(in srgb,var(--lbl-c) 16%,transparent);color:var(--tbp-t1);font-weight:500}
.tbp-section{display:flex;flex-direction:column;gap:8px;padding-top:12px;border-top:.5px solid var(--tbp-b1)}
.tbp-sec-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.tbp-sec-title{margin:0;font-size:12px;font-weight:600;color:var(--tbp-t2);display:inline-flex;align-items:center;gap:6px}
.tbp-chat-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.tbp-worktree-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 10px;border:.5px solid var(--tbp-b1);border-radius:8px;background:var(--tbp-mp);font-size:12px}
.tbp-sess-list{display:flex;flex-direction:column;gap:6px}
.tbp-sess-row{display:flex;align-items:center;gap:8px;padding:7px 9px;border:.5px solid var(--tbp-b1);border-radius:8px;background:var(--tbp-card);min-width:0}
.tbp-sess-id{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:var(--tbp-t1)}
.tbp-sess-id[data-mono=true]{font-family:var(--tbp-mono);font-size:11.5px;color:var(--tbp-t2)}
.tbp-progress{height:4px;width:100%;border-radius:999px;background:var(--tbp-b1);overflow:hidden}
.tbp-progress-fill{height:100%;border-radius:999px;background:var(--tbp-ok);transition:width .18s}
.tbp-sub-list{display:flex;flex-direction:column;gap:4px}
.tbp-sub-row{display:flex;align-items:center;gap:7px;padding:5px 7px;border-radius:7px;border:.5px solid var(--tbp-b1);background:var(--tbp-card);min-width:0}
.tbp-sub-check{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;padding:0;border:1.5px solid var(--tbp-b3);border-radius:4px;background:transparent;color:#fff;cursor:pointer;flex:none}
.tbp-sub-check[aria-checked=true]{background:var(--tbp-ok);border-color:var(--tbp-ok)}
.tbp-sub-btn{flex:1;min-width:0;padding:0;border:0;background:none;color:var(--tbp-t1);font:inherit;font-size:12.5px;text-align:left;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tbp-sub-btn.is-done{color:var(--tbp-t3);text-decoration:line-through}
.tbp-notes-list{display:flex;flex-direction:column;gap:8px}
.tbp-note-card{display:flex;flex-direction:column;gap:5px;padding:8px 10px;border:.5px solid var(--tbp-b1);border-radius:8px;background:var(--tbp-card)}
.tbp-note-head{display:flex;align-items:center;gap:6px;font-size:11px;color:var(--tbp-t3)}
.tbp-note-body{margin:0;font-size:12.5px;line-height:18px;color:var(--tbp-t1);white-space:pre-wrap;overflow-wrap:anywhere}
.tbp-note-composer{display:flex;flex-direction:column;gap:6px}
.tbp-form{display:flex;flex-direction:column;gap:12px}
.tbp-form-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.tbp-field{display:flex;flex-direction:column;gap:4px;min-width:0}
.tbp-field>label,.tbp-field-label{font-size:12px;font-weight:500;color:var(--tbp-t2)}
.tbp-swatches{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.tbp-swatch{width:20px;height:20px;border-radius:50%;border:2px solid transparent;padding:0;cursor:pointer}
.tbp-swatch[aria-pressed=true]{box-shadow:0 0 0 2px var(--dsw-alias-bg-base),0 0 0 3.5px var(--tbp-t1)}
.tbp-manage-tabs{display:flex;gap:4px;border-bottom:.5px solid var(--tbp-b1);padding-bottom:8px;margin-bottom:10px}
.tbp-manage-list{display:flex;flex-direction:column;gap:6px;max-height:280px;overflow-y:auto}
.tbp-manage-row{display:flex;flex-direction:column;gap:8px;padding:8px 10px;border:.5px solid var(--tbp-b1);border-radius:8px;background:var(--tbp-mp)}
.tbp-manage-row-top{display:flex;align-items:center;gap:8px;min-width:0}
.tbp-manage-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500;font-size:13px}
.tbp-switch-card{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px;border:.5px solid var(--tbp-b1);border-radius:9px;background:var(--tbp-mp)}
.tbp-switch-copy{display:flex;flex-direction:column;gap:3px;min-width:0}
.tbp-switch-copy strong{font-size:13px;font-weight:500}
.tbp-switch-copy span{font-size:12px;color:var(--tbp-t2)}
.tbp-palette-backdrop{position:fixed;inset:0;z-index:60;background:rgba(0,0,0,.22);display:flex;align-items:flex-start;justify-content:center;padding-top:min(18vh,120px)}
.tbp-palette{width:min(360px,calc(100vw - 24px));display:flex;flex-direction:column;gap:6px;padding:10px;border:.5px solid var(--tbp-b2);border-radius:12px;background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter);-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);box-shadow:var(--dsw-elevation-prominent)}
.tbp-palette-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px;font-weight:600;color:var(--tbp-t2);padding:0 2px}
.tbp-palette-list{display:flex;flex-direction:column;gap:2px;max-height:240px;overflow-y:auto}
.tbp-toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);z-index:70;padding:6px 14px;border-radius:999px;background:var(--dsw-alias-toast-bg,var(--dsw-alias-label-primary));color:var(--dsw-alias-toast-label,var(--dsw-alias-bg-base));font-size:12px;line-height:18px;box-shadow:var(--dsw-elevation-panel);pointer-events:none;white-space:nowrap}
.tbp-empty-state{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:56px 20px;text-align:center;color:var(--tbp-t3)}
.tbp-empty-state p{margin:0}
.tbp-footer-hint{font-size:11px;color:var(--tbp-t3);padding:0 16px 8px;flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px}
.tbp-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:var(--dsw-alias-state-error-primary);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color,#fff);color:var(--dsw-alias-label-on-color,#fff)}
@media (max-width:768px),(pointer:coarse){.tbp-pop,.tbp-palette{background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));backdrop-filter:none;-webkit-backdrop-filter:none}.tbp-select,.tbp-date-input{min-height:34px;font-size:14px}}
@media (max-width:600px){.tbp-top{padding:8px 10px}.tbp-search-wrap{max-width:none;flex:1 1 100%}.tbp-controls{margin-left:0;width:100%}.tbp-mobile-cols{display:flex}.tbp-board{width:100%;padding:10px 10px 24px}.tbp-col{width:100%;flex:1 0 100%}.tbp-col.is-mobile-hidden,.tbp-add-stage-col{display:none}.tbp-drawer{position:fixed;inset:0;width:100%;border-left:0;z-index:50}.tbp-icon-btn,.tbp-proj-pill,.tbp-chip{min-height:34px}.tbp-footer-hint,.tbp-kbd{display:none}.tbp-list-end .tbp-label-pill{display:none}}
@container (max-width:600px){.tbp-mobile-cols{display:flex}.tbp-board{width:100%;padding:10px 10px 24px}.tbp-col{width:100%;flex:1 0 100%}.tbp-col.is-mobile-hidden,.tbp-add-stage-col{display:none}.tbp-drawer{position:absolute;inset:0;width:100%;border-left:0;z-index:35}.tbp-footer-hint,.tbp-kbd{display:none}}
`

    const isClosedCategory = cat => cat === 'completed' || cat === 'cancelled'
    const asciiLower = v => String(v ?? '').trim().toLowerCase()
    const stageKeyOf = s => `${s.category}:${asciiLower(s.name)}`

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

    function getTaskRuntime(task, runtime) {
      let best = null
      for (const sid of task.sessionIds ?? []) {
        const entry = runtime?.[sid]
        if (!entry) continue
        if (!best || (RUNTIME_RANK[entry.state] ?? 0) > (RUNTIME_RANK[best.state] ?? 0)) {
          best = { ...entry, sessionId: sid }
        }
      }
      return best ?? { state: 'idle', sessionId: task.primarySessionId ?? null }
    }

    function todayIso() {
      const d = new Date()
      const y = d.getFullYear()
      const m = String(d.getMonth() + 1).padStart(2, '0')
      const day = String(d.getDate()).padStart(2, '0')
      return `${y}-${m}-${day}`
    }

    function dueTone(dueAt, closed) {
      if (!dueAt || closed) return null
      const today = todayIso()
      if (dueAt < today) return 'danger'
      if (dueAt === today) return 'warn'
      return null
    }

    function readPrefs() {
      try {
        const raw = JSON.parse(localStorage.getItem(PREFS_KEY) ?? '{}')
        return raw && typeof raw === 'object' ? raw : {}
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

    const svgBase = (size, extra = {}) => ({
      width: size,
      height: size,
      viewBox: '0 0 16 16',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.5,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
      ...extra,
    })

    const IconBoardFallback = ({ size = 16 }) => h('svg', svgBase(size),
      h('rect', { x: 2, y: 2.5, width: 3.5, height: 11, rx: 1 }),
      h('rect', { x: 6.25, y: 2.5, width: 3.5, height: 7.5, rx: 1 }),
      h('rect', { x: 10.5, y: 2.5, width: 3.5, height: 9.5, rx: 1 }))

    const IconColumns = ({ size = 13 }) => h('svg', svgBase(size),
      h('rect', { x: 2, y: 2.5, width: 3.4, height: 11, rx: 0.8 }),
      h('rect', { x: 6.3, y: 2.5, width: 3.4, height: 8, rx: 0.8 }),
      h('rect', { x: 10.6, y: 2.5, width: 3.4, height: 9.5, rx: 0.8 }))

    const IconList = ({ size = 13 }) => h('svg', svgBase(size),
      h('path', { d: 'M5 4h9M5 8h9M5 12h9M2.2 4h.6M2.2 8h.6M2.2 12h.6' }))

    const IconPlus = ({ size = 13 }) => h('svg', svgBase(size),
      h('path', { d: 'M8 3.2v9.6M3.2 8h9.6' }))

    const IconSearch = ({ size = 13 }) => h('svg', svgBase(size),
      h('circle', { cx: 7.2, cy: 7.2, r: 4.4 }),
      h('path', { d: 'M10.5 10.5 13.5 13.5' }))

    const IconClose = ({ size = 12 }) => h('svg', svgBase(size),
      h('path', { d: 'M4 4l8 8M12 4l-8 8' }))

    const IconMore = ({ size = 14 }) => h('svg', svgBase(size, { fill: 'currentColor', stroke: 'none' }),
      h('circle', { cx: 3.5, cy: 8, r: 1.15 }),
      h('circle', { cx: 8, cy: 8, r: 1.15 }),
      h('circle', { cx: 12.5, cy: 8, r: 1.15 }))

    const IconPlay = ({ size = 11 }) => h('svg', svgBase(size, { fill: 'currentColor', stroke: 'none' }),
      h('path', { d: 'M4.3 3.2a.7.7 0 0 1 1.05-.6l7.2 4.8a.7.7 0 0 1 0 1.2l-7.2 4.8a.7.7 0 0 1-1.05-.6V3.2z' }))

    const IconFilter = ({ size = 13 }) => h('svg', svgBase(size),
      h('path', { d: 'M2.2 3.5h11.6L9.5 8.4v4l-3 1.4V8.4L2.2 3.5z' }))

    const IconSliders = ({ size = 13 }) => h('svg', svgBase(size),
      h('path', { d: 'M2.5 4.5h11M2.5 8h11M2.5 11.5h11' }),
      h('circle', { cx: 5.5, cy: 4.5, r: 1.3, fill: 'var(--dsw-alias-bg-base)' }),
      h('circle', { cx: 10.5, cy: 8, r: 1.3, fill: 'var(--dsw-alias-bg-base)' }),
      h('circle', { cx: 6.5, cy: 11.5, r: 1.3, fill: 'var(--dsw-alias-bg-base)' }))

    const IconRefresh = ({ size = 13 }) => h('svg', svgBase(size),
      h('path', { d: 'M13 8a5 5 0 1 1-1.3-3.4M13 2.8v2.7h-2.7' }))

    const IconChevron = ({ size = 12, open }) => h('svg', svgBase(size, {
      style: { transform: open ? 'rotate(90deg)' : 'none', transition: 'transform 120ms', flex: 'none' },
    }), h('path', { d: 'M6 4l4 4-4 4' }))

    const IconCopy = ({ size = 13 }) => h('svg', svgBase(size),
      h('rect', { x: 5.5, y: 5.5, width: 7.5, height: 7.5, rx: 1.3 }),
      h('path', { d: 'M3.5 10.5H3a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1h6.5a1 1 0 0 1 1 1v.5' }))

    const IconTrash = ({ size = 13 }) => h('svg', svgBase(size),
      h('path', { d: 'M3 4.5h10M6 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M4.5 4.5l.6 8.3a1 1 0 0 0 1 .9h3.8a1 1 0 0 0 1-.9l.6-8.3' }))

    const IconCalendar = ({ size = 11 }) => h('svg', svgBase(size),
      h('rect', { x: 2.3, y: 3.3, width: 11.4, height: 10.4, rx: 1.4 }),
      h('path', { d: 'M5 2v2.4M11 2v2.4M2.5 6.8h11' }))

    const IconSubtasks = ({ size = 11 }) => h('svg', svgBase(size),
      h('path', { d: 'M3.5 3.5v6a2 2 0 0 0 2 2h2.5M3.5 6.5h4.5' }),
      h('circle', { cx: 10.5, cy: 6.5, r: 1.6 }),
      h('circle', { cx: 10.5, cy: 11.5, r: 1.6 }))

    const IconChat = ({ size = 11 }) => h('svg', svgBase(size),
      h('path', { d: 'M2.8 4.2A1.7 1.7 0 0 1 4.5 2.5h7a1.7 1.7 0 0 1 1.7 1.7v5.2a1.7 1.7 0 0 1-1.7 1.7H6.6L3.4 13.5v-2.4H4.5a1.7 1.7 0 0 1-1.7-1.7V4.2z' }))

    const IconAlert = ({ size = 13 }) => h('svg', svgBase(size),
      h('path', { d: 'M8 2.4 14 13H2L8 2.4zM8 6.5v3M8 11.3h.01' }))

    const IconCheck = ({ size = 11 }) => h('svg', svgBase(size, { strokeWidth: 2 }),
      h('path', { d: 'M3.5 8.2 6.5 11.2 12.5 4.8' }))

    const IconUnlink = ({ size = 12 }) => h('svg', svgBase(size),
      h('path', { d: 'M6.5 9.5 9.5 6.5M5 7l-1.5 1.5a2.1 2.1 0 0 0 3 3L8 10M11 9l1.5-1.5a2.1 2.1 0 0 0-3-3L8 6M3 3l10 10' }))

    const IconEdit = ({ size = 12 }) => h('svg', svgBase(size),
      h('path', { d: 'M10.8 2.7a1.4 1.4 0 0 1 2 2L5.5 12l-2.8.8.8-2.8 7.3-7.3z' }))

    const IconBranch = ({ size = 13 }) => h('svg', svgBase(size),
      h('circle', { cx: 4.5, cy: 3.5, r: 1.5 }),
      h('circle', { cx: 11.5, cy: 5.5, r: 1.5 }),
      h('circle', { cx: 4.5, cy: 12.5, r: 1.5 }),
      h('path', { d: 'M4.5 5v6M11.5 7c0 2.5-2 3-7 3' }))

    const IconNote = ({ size = 13 }) => h('svg', svgBase(size),
      h('rect', { x: 2.5, y: 2.2, width: 11, height: 11.6, rx: 1.5 }),
      h('path', { d: 'M5 5.6h6M5 8.2h6M5 10.8h3.8' }))

    const IconArrow = ({ dir, size = 12 }) => {
      const paths = {
        left: 'M10 3.5 5.5 8 10 12.5',
        right: 'M6 3.5 10.5 8 6 12.5',
        up: 'M3.5 10 8 5.5 12.5 10',
        down: 'M3.5 6 8 10.5 12.5 6',
      }
      return h('svg', svgBase(size), h('path', { d: paths[dir] ?? paths.right }))
    }

    function StageIcon({ category, color = '#8b8f98', size = 14 }) {
      const c = color || '#8b8f98'
      if (category === 'completed') {
        return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none' } },
          h('circle', { cx: 8, cy: 8, r: 6.2, fill: c }),
          h('path', { d: 'M5.2 8.2 7.1 10.1 11 6', stroke: '#fff', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' }))
      }
      if (category === 'cancelled') {
        return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none' } },
          h('circle', { cx: 8, cy: 8, r: 5.8, stroke: c, strokeWidth: 1.4 }),
          h('path', { d: 'M4.5 11.5 11.5 4.5', stroke: c, strokeWidth: 1.4, strokeLinecap: 'round' }))
      }
      if (category === 'started') {
        return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none' } },
          h('circle', { cx: 8, cy: 8, r: 5.8, stroke: c, strokeWidth: 1.5 }),
          h('path', { d: 'M8 4a4 4 0 0 1 0 8V4z', fill: c }))
      }
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none' } },
        h('circle', { cx: 8, cy: 8, r: 5.8, stroke: c, strokeWidth: 1.5, strokeDasharray: '2.4 1.8' }))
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
          h('path', { d: 'M3 8h2M7 8h2M11 8h2', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }))
      }
      const bars = priority === 'high' ? 3 : priority === 'medium' ? 2 : 1
      const color = priority === 'high' ? '#f2994a' : priority === 'medium' ? '#f2c94c' : 'var(--dsw-alias-label-secondary)'
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', 'aria-hidden': true, style: { flex: 'none', color } },
        h('rect', { x: 2.5, y: 9.5, width: 2.6, height: 4, rx: 0.8, fill: 'currentColor', opacity: bars >= 1 ? 1 : 0.22 }),
        h('rect', { x: 6.7, y: 6.5, width: 2.6, height: 7, rx: 0.8, fill: 'currentColor', opacity: bars >= 2 ? 1 : 0.22 }),
        h('rect', { x: 10.9, y: 3.5, width: 2.6, height: 10, rx: 0.8, fill: 'currentColor', opacity: bars >= 3 ? 1 : 0.22 }))
    }

    function createBoardPage(api) {
      const { ctx, store, openSession, styleRef, IconBoard } = api
      const disposeEn = ctx.locale.register(NS, 'en', EN)
      const disposeZh = ctx.locale.register(NS, 'zh', ZH)

      let ownStyle = null
      const ensureStyles = () => {
        if (ownStyle || styleRef?.page || typeof document === 'undefined' || !document.head) return
        const el = document.createElement('style')
        el.textContent = CSS
        document.head.append(el)
        ownStyle = el
        if (styleRef) styleRef.page = el
      }

      const t = ctx.locale.bind(NS)
      const tf = (key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), t(key))
      const useLocale = () => React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
      const langTag = () => (ctx.locale.getSnapshot()?.active === 'zh' ? 'zh-CN' : ctx.locale.getSnapshot()?.active) || 'en'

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
        try {
          const item = ctx.get?.('sessions')?.get?.(sid)
          return typeof item?.title === 'string' && item.title.trim() ? item.title.trim() : null
        } catch {
          return null
        }
      }

      async function execOp(op) {
        try {
          const res = await store.operate(op)
          if (res && res.ok === false) {
            return { ok: false, status: res.status, code: res.code, message: res.message || t('opFailed') }
          }
          return { ok: true, data: res }
        } catch (err) {
          return {
            ok: false,
            status: err?.status,
            code: err?.code,
            message: String(err?.message ?? err ?? t('opFailed')),
          }
        }
      }

      const isConflictResult = res => Boolean(res && !res.ok && (
        res.status === 409
        || res.code === 'version_conflict'
        || /version conflict|409/i.test(String(res.message ?? ''))
      ))

      function InlineMenu({ trigger, items, align = 'left', ariaLabel }) {
        const [open, setOpen] = React.useState(false)
        const ref = React.useRef(null)
        React.useEffect(() => {
          if (!open) return undefined
          const onDown = e => { if (!ref.current?.contains(e.target)) setOpen(false) }
          const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false) } }
          document.addEventListener('pointerdown', onDown)
          document.addEventListener('keydown', onKey)
          return () => {
            document.removeEventListener('pointerdown', onDown)
            document.removeEventListener('keydown', onKey)
          }
        }, [open])
        return h('div', { className: 'tbp-pop-wrap', ref, onClick: e => e.stopPropagation() },
          trigger({ open, toggle: e => { e?.stopPropagation?.(); setOpen(v => !v) } }),
          open ? h('div', { className: 'tbp-pop', 'data-align': align, role: 'menu', 'aria-label': ariaLabel },
            items.filter(Boolean).map((item, idx) => item === '-'
              ? h('div', { key: `sep-${idx}`, className: 'tbp-pop-sep', role: 'separator' })
              : h('button', {
                key: item.key ?? item.label,
                type: 'button',
                role: 'menuitem',
                className: 'tbp-pop-item',
                disabled: item.disabled,
                'data-active': item.active ? 'true' : undefined,
                'data-danger': item.danger ? 'true' : undefined,
                onClick: e => {
                  e.stopPropagation()
                  setOpen(false)
                  item.onSelect()
                },
              }, item.icon ?? null, h('span', null, item.label)))) : null)
      }

      function RuntimeBadge({ rt }) {
        if (!rt || rt.state === 'idle') return null
        const dotState = rt.state === 'needs_attention' ? 'warning' : rt.state === 'running' ? 'ongoing' : 'done'
        const reasonLabel = rt.state === 'needs_attention' && rt.reason ? t(`reason_${rt.reason}`) : t(`rt_${rt.state}`)
        const tip = [reasonLabel, rt.detail].filter(Boolean).join(' — ')
        return h('span', { className: 'tbp-rt-pill', 'data-rt': rt.state, title: tip },
          h(StateDot, { state: dotState, size: 6 }),
          h('span', null, reasonLabel))
      }

      const TaskCard = memo(function TaskCard({
        task,
        identifier,
        stage,
        project,
        parentTask,
        labels,
        subCounts,
        rt,
        projectStages,
        showProjectBadge,
        selected,
        focused,
        dragging,
        dropMode,
        onSelect,
        onSelectParent,
        onChangeStage,
        onChangePriority,
        onQuickChat,
        onOpenSession,
        onDragStart,
        onDragOver,
        onDragLeave,
        onDrop,
        onDragEnd,
      }) {
        const closed = stage ? isClosedCategory(stage.category) : false
        const dTone = dueTone(task.dueAt, closed)
        const hasSessions = task.sessionIds.length > 0
        const hasMeta = subCounts.total > 0 || showProjectBadge || Boolean(task.dueAt) || hasSessions
        const stageItems = projectStages.map(st => ({
          key: st.id,
          label: st.name,
          active: st.id === task.statusId,
          icon: h(StageIcon, { category: st.category, color: st.color, size: 13 }),
          onSelect: () => onChangeStage(task, st.id),
        }))
        const priorityItems = PRIORITY_ORDER.map(p => ({
          key: p,
          label: t(`prio_${p}`),
          active: p === task.priority,
          icon: h(PriorityIcon, { priority: p, size: 12 }),
          onSelect: () => onChangePriority(task, p),
        }))
        const cls = [
          'tbp-card',
          dragging ? 'is-dragging' : '',
          selected ? 'is-selected' : '',
          focused ? 'is-focused' : '',
        ].filter(Boolean).join(' ')

        return h('div', {
          className: cls,
          'data-task-id': task.id,
          'data-drop': dropMode ?? undefined,
          draggable: true,
          role: 'button',
          tabIndex: focused ? 0 : -1,
          onClick: () => onSelect(task.id),
          onDragStart: e => onDragStart(e, task),
          onDragOver: e => onDragOver(e, task),
          onDragLeave: e => onDragLeave(e, task),
          onDrop: e => onDrop(e, task),
          onDragEnd,
        },
        h('div', { className: 'tbp-card-top' },
          h(InlineMenu, {
            ariaLabel: t('propStage'),
            items: stageItems,
            trigger: ({ toggle }) => h('button', {
              type: 'button',
              className: 'tbp-inline-trigger',
              title: stage?.name ?? t('propStage'),
              'aria-label': stage?.name ?? t('propStage'),
              onClick: toggle,
            }, h(StageIcon, { category: stage?.category ?? 'unstarted', color: stage?.color, size: 13 })),
          }),
          h('span', { className: 'tbp-card-id' }, identifier),
          h(RuntimeBadge, { rt }),
          h('div', { className: 'tbp-card-top-right' },
            h('button', {
              type: 'button',
              className: 'tbp-inline-trigger tbp-quick-chat',
              title: hasSessions ? t('openChat') : t('startChat'),
              'aria-label': hasSessions ? t('openChat') : t('startChat'),
              onClick: e => { e.stopPropagation(); onQuickChat(task) },
            }, h(IconPlay, { size: 11 })),
            h(InlineMenu, {
              align: 'right',
              ariaLabel: t('propPriority'),
              items: priorityItems,
              trigger: ({ toggle }) => h('button', {
                type: 'button',
                className: 'tbp-inline-trigger',
                title: t(`prio_${task.priority}`),
                'aria-label': t(`prio_${task.priority}`),
                onClick: toggle,
              }, h(PriorityIcon, { priority: task.priority, size: 12 })),
            }))),
        parentTask ? h('button', {
          type: 'button',
          className: 'tbp-parent-crumb',
          title: parentTask.title,
          onClick: e => { e.stopPropagation(); onSelectParent(parentTask.id) },
        }, `${parentTask.title} ›`) : null,
        h('div', { className: 'tbp-card-title' }, task.title),
        labels.length > 0 ? h('div', { className: 'tbp-card-labels' },
          labels.map(lbl => h('span', {
            key: lbl.id,
            className: 'tbp-label-pill',
            style: { '--lbl-c': lbl.color },
            title: lbl.name,
          }, h('span', { className: 'tbp-label-dot' }), lbl.name))) : null,
        hasMeta ? h('div', { className: 'tbp-card-meta' },
          subCounts.total > 0 ? h('span', {
            className: 'tbp-meta-item',
            'data-tone': subCounts.done === subCounts.total ? 'ok' : undefined,
          }, h(IconSubtasks, { size: 11 }), `${subCounts.done}/${subCounts.total}`) : null,
          showProjectBadge && project ? h('span', { className: 'tbp-meta-item' },
            h('span', { className: 'tbp-dot', style: { background: project.color } }),
            project.key) : null,
          task.dueAt ? h('span', {
            className: 'tbp-meta-item',
            'data-tone': dTone ?? undefined,
            title: dTone === 'danger' ? t('overdue') : dTone === 'warn' ? t('dueToday') : task.dueAt,
          }, h(IconCalendar, { size: 11 }), task.dueAt) : null,
          hasSessions ? h('button', {
            type: 'button',
            className: 'tbp-meta-btn',
            title: t('openChat'),
            onClick: e => {
              e.stopPropagation()
              onOpenSession(task.primarySessionId ?? task.sessionIds[0])
            },
          }, h(IconChat, { size: 10 }),
          task.sessionIds.length === 1 ? t('chatCountOne') : tf('chatCountMany', { n: task.sessionIds.length })) : null) : null,
        dropMode === 'nest' ? h('span', { className: 'tbp-nest-chip' }, t('nestAsSubtask')) : null)
      })

      function NewTaskModal({ state, initial, onClose, onCreated, showToast }) {
        const projects = state.projects
        const initProjectId = initial?.projectId ?? projects[0]?.id ?? ''
        const [projectId, setProjectId] = React.useState(initProjectId)
        const availStages = React.useMemo(() => stagesForProject(state, projectId), [state, projectId])
        const defaultStageId = React.useMemo(() => {
          if (initial?.statusId && availStages.some(s => s.id === initial.statusId)) return initial.statusId
          return availStages.find(s => s.category === 'unstarted')?.id ?? availStages[0]?.id ?? ''
        }, [availStages, initial])
        const [statusId, setStatusId] = React.useState(defaultStageId)
        const [title, setTitle] = React.useState('')
        const [description, setDescription] = React.useState('')
        const [priority, setPriority] = React.useState(initial?.priority ?? 'none')
        const [dueAt, setDueAt] = React.useState('')
        const [labelIds, setLabelIds] = React.useState(initial?.labelIds ?? [])
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)

        React.useEffect(() => {
          if (!availStages.some(s => s.id === statusId)) {
            setStatusId(availStages.find(s => s.category === 'unstarted')?.id ?? availStages[0]?.id ?? '')
          }
        }, [availStages, statusId])

        const availLabels = React.useMemo(() => labelsForProject(state, projectId), [state, projectId])
        const toggleLabel = id => setLabelIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))

        const submit = async e => {
          e?.preventDefault?.()
          if (!title.trim() || busy) return
          setBusy(true)
          setError(null)
          const res = await execOp({
            action: 'create_task',
            title: title.trim(),
            description,
            projectId,
            statusId,
            priority,
            dueAt: dueAt || null,
            labelIds,
          })
          setBusy(false)
          if (!res.ok) {
            setError(res.message)
            return
          }
          const idText = res.data?.result?.identifier ?? res.data?.identifier ?? ''
          showToast(idText ? tf('taskCreated', { id: idText }) : t('saved'))
          onCreated?.(res.data?.result?.task?.id ?? res.data?.task?.id ?? null)
          onClose()
        }

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: t('createTaskTitle'),
          closeLabel: t('cancel'),
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
            h(Button, { variant: 'primary', disabled: busy || !title.trim(), onClick: submit }, t('create'))),
        }, h('form', { className: 'tbp-form', onSubmit: submit },
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-nt-title' }, t('titlePlaceholder')),
            h(Input, {
              id: 'tbp-nt-title',
              value: title,
              placeholder: t('titlePlaceholder'),
              autoFocus: true,
              onChange: e => setTitle(e.target.value),
            })),
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-nt-desc' }, t('descLabel')),
            h('textarea', {
              id: 'tbp-nt-desc',
              className: 'tbp-desc',
              value: description,
              placeholder: t('descPlaceholder'),
              onChange: e => setDescription(e.target.value),
              onKeyDown: e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') void submit() },
            })),
          h('div', { className: 'tbp-form-grid' },
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-nt-proj' }, t('propProject')),
              h('select', {
                id: 'tbp-nt-proj',
                className: 'tbp-select tbp-select-full',
                value: projectId,
                onChange: e => setProjectId(e.target.value),
              }, projects.map(p => h('option', { key: p.id, value: p.id }, `${p.name} (${p.key})`)))),
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-nt-stage' }, t('propStage')),
              h('select', {
                id: 'tbp-nt-stage',
                className: 'tbp-select tbp-select-full',
                value: statusId,
                onChange: e => setStatusId(e.target.value),
              }, availStages.map(s => h('option', { key: s.id, value: s.id }, s.name)))),
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-nt-prio' }, t('propPriority')),
              h('select', {
                id: 'tbp-nt-prio',
                className: 'tbp-select tbp-select-full',
                value: priority,
                onChange: e => setPriority(e.target.value),
              }, PRIORITY_ORDER.map(p => h('option', { key: p, value: p }, t(`prio_${p}`))))),
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-nt-due' }, t('propDue')),
              h('input', {
                id: 'tbp-nt-due',
                type: 'date',
                className: 'tbp-date-input',
                value: dueAt,
                onChange: e => setDueAt(e.target.value),
              }))),
          availLabels.length > 0 ? h('div', { className: 'tbp-field' },
            h('span', { className: 'tbp-field-label' }, t('propLabels')),
            h('div', { className: 'tbp-labels-grid' },
              availLabels.map(lbl => h('button', {
                key: lbl.id,
                type: 'button',
                className: 'tbp-label-toggle',
                style: { '--lbl-c': lbl.color },
                'aria-pressed': labelIds.includes(lbl.id),
                onClick: () => toggleLabel(lbl.id),
              }, h('span', { className: 'tbp-label-dot' }), lbl.name)))) : null))
      }

      function NewProjectModal({ onClose, onCreated, showToast }) {
        const [name, setName] = React.useState('')
        const [key, setKey] = React.useState('')
        const [cwd, setCwd] = React.useState('')
        const [color, setColor] = React.useState(LABEL_COLORS[0])
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)

        const submit = async e => {
          e?.preventDefault?.()
          if (!name.trim() || busy) return
          setBusy(true)
          setError(null)
          const op = { action: 'create_project', name: name.trim(), color }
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
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
            h(Button, { variant: 'primary', disabled: busy || !name.trim(), onClick: submit }, t('create'))),
        }, h('form', { className: 'tbp-form', onSubmit: submit },
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-np-name' }, t('projectName')),
            h(Input, { id: 'tbp-np-name', value: name, autoFocus: true, onChange: e => setName(e.target.value) })),
          h('div', { className: 'tbp-form-grid' },
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-np-key' }, t('projectKey')),
              h(Input, { id: 'tbp-np-key', value: key, placeholder: 'APP', onChange: e => setKey(e.target.value.toUpperCase()) })),
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-np-cwd' }, t('projectCwd')),
              h(Input, { id: 'tbp-np-cwd', value: cwd, placeholder: '~/work/repo', onChange: e => setCwd(e.target.value) }))),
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
              }))))))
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
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
            h(Button, { variant: 'primary', disabled: busy || !name.trim(), onClick: submit }, t(isEdit ? 'save' : 'create'))),
        }, h('form', { className: 'tbp-form', onSubmit: submit },
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-sf-name' }, t('stageName')),
            h(Input, { id: 'tbp-sf-name', value: name, autoFocus: true, onChange: e => setName(e.target.value) })),
          h('div', { className: 'tbp-form-grid' },
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-sf-cat' }, t('stageCategory')),
              h('select', {
                id: 'tbp-sf-cat',
                className: 'tbp-select tbp-select-full',
                value: category,
                onChange: e => setCategory(e.target.value),
              }, STAGE_CATEGORIES.map(c => h('option', { key: c, value: c }, t(`cat_${c}`))))),
            !isEdit ? h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-sf-scope' }, t('stageScope')),
              h('select', {
                id: 'tbp-sf-scope',
                className: 'tbp-select tbp-select-full',
                value: scopeProjectId,
                onChange: e => setScopeProjectId(e.target.value),
              },
              h('option', { value: '' }, t('scopeGlobal')),
              projects.map(p => h('option', { key: p.id, value: p.id }, `${p.name} (${p.key})`)))) : null),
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
          h('div', { className: 'tbp-switch-card' },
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

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: tf('deleteStageTitle', { name: stage.name }),
          description: peers.length === 0
            ? t('cannotDeleteLastStage')
            : affectedCount > 0
              ? tf('deleteStageDesc', { n: affectedCount })
              : t('deleteStageEmptyDesc'),
          tone: 'warning',
          closeLabel: t('cancel'),
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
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
            h('select', {
              id: 'tbp-ds-target',
              className: 'tbp-select tbp-select-full',
              value: targetId,
              onChange: e => setTargetId(e.target.value),
            }, peers.map(p => h('option', { key: p.id, value: p.id }, `${p.name} (${t(`cat_${p.category}`)})`)))) : null))
      }

      function ManageModal({ state, initialScopeProjectId, onClose, showToast }) {
        const [tab, setTab] = React.useState('stages')
        const [scopeId, setScopeId] = React.useState(initialScopeProjectId && initialScopeProjectId !== 'all' ? initialScopeProjectId : '')
        const [editStageId, setEditStageId] = React.useState(null)
        const [stageDraft, setStageDraft] = React.useState(null)
        const [deleteStageTarget, setDeleteStageTarget] = React.useState(null)
        const [newStageName, setNewStageName] = React.useState('')
        const [newStageCat, setNewStageCat] = React.useState('started')
        const [newStageColor, setNewStageColor] = React.useState(STAGE_COLORS[1])
        const [newStageCollapsed, setNewStageCollapsed] = React.useState(false)

        const [editLabelId, setEditLabelId] = React.useState(null)
        const [labelDraft, setLabelDraft] = React.useState(null)
        const [confirmDelLabelId, setConfirmDelLabelId] = React.useState(null)
        const [newLabelName, setNewLabelName] = React.useState('')
        const [newLabelColor, setNewLabelColor] = React.useState(LABEL_COLORS[0])

        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)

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
          setBusy(true)
          setError(null)
          const res = await execOp({ action: 'reorder_stages', stageIds: ids })
          setBusy(false)
          if (!res.ok) setError(res.message)
        }

        const saveStageDraft = async stage => {
          if (!stageDraft?.name?.trim()) return
          setBusy(true)
          setError(null)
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
          setEditStageId(null)
          setStageDraft(null)
          showToast(t('stageUpdated'))
        }

        const createStage = async e => {
          e?.preventDefault?.()
          if (!newStageName.trim() || busy) return
          setBusy(true)
          setError(null)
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

        const createLabel = async e => {
          e?.preventDefault?.()
          if (!newLabelName.trim() || busy) return
          setBusy(true)
          setError(null)
          const res = await execOp({
            action: 'create_label',
            name: newLabelName.trim(),
            color: newLabelColor,
          })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setNewLabelName('')
          showToast(t('labelCreated'))
        }

        const saveLabelDraft = async lbl => {
          if (!labelDraft?.name?.trim()) return
          setBusy(true)
          setError(null)
          const res = await execOp({
            action: 'update_label',
            labelId: lbl.id,
            expectedVersion: lbl.version,
            name: labelDraft.name.trim(),
            color: labelDraft.color,
          })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setEditLabelId(null)
          setLabelDraft(null)
          showToast(t('labelUpdated'))
        }

        const deleteLabel = async lbl => {
          setBusy(true)
          setError(null)
          const res = await execOp({ action: 'delete_label', labelId: lbl.id })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setConfirmDelLabelId(null)
          showToast(t('labelDeleted'))
        }

        const toggleAutoReview = async checked => {
          setBusy(true)
          setError(null)
          const res = await execOp({ action: 'update_settings', autoMoveToReviewOnTurnEnd: checked })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          showToast(t('settingsSaved'))
        }

        return h(React.Fragment, null,
          h(Modal, {
            open: true,
            onClose: () => { if (!busy) onClose() },
            title: t('manageTitle'),
            closeLabel: t('close'),
            footer: h(Button, { variant: 'outline', onClick: onClose }, t('done')),
          },
          h('div', { className: 'tbp-manage-tabs', role: 'tablist' },
            ['stages', 'labels', 'settings'].map(key => h('button', {
              key,
              type: 'button',
              role: 'tab',
              className: 'tbp-chip',
              'aria-selected': tab === key,
              'aria-pressed': tab === key,
              onClick: () => { setTab(key); setError(null) },
            }, t(`tab${key[0].toUpperCase()}${key.slice(1)}`)))),
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert', style: { marginBottom: 10 } }, error) : null,
          tab === 'stages' ? h('div', { className: 'tbp-form' },
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-mg-scope' }, t('stageScope')),
              h('select', {
                id: 'tbp-mg-scope',
                className: 'tbp-select tbp-select-full',
                value: scopeId,
                onChange: e => { setScopeId(e.target.value); setEditStageId(null) },
              },
              h('option', { value: '' }, t('scopeGlobal')),
              state.projects.map(p => h('option', { key: p.id, value: p.id }, `${p.name} (${p.key})`)))),
            h('div', { className: 'tbp-manage-list' },
              scopedStages.map(st => {
                const count = taskCountByStage.get(st.id) ?? 0
                const editing = editStageId === st.id && stageDraft
                const { same, idx } = sameCatNeighbors(st)
                const peerCount = state.stages.filter(x => x.projectId === st.projectId).length
                return h('div', { key: st.id, className: 'tbp-manage-row' },
                  h('div', { className: 'tbp-manage-row-top' },
                    h(StageIcon, { category: st.category, color: st.color, size: 14 }),
                    h('span', { className: 'tbp-manage-name' }, st.name),
                    h(Tag, { tone: 'neutral' }, t(`cat_${st.category}`)),
                    h('span', { style: { fontSize: 11, color: 'var(--tbp-t3)', whiteSpace: 'nowrap' } }, tf('tasksCount', { n: count })),
                    h('button', {
                      type: 'button',
                      className: 'tbp-icon-btn',
                      'data-ghost': 'true',
                      disabled: busy || idx <= 0,
                      title: t('moveUp'),
                      'aria-label': t('moveUp'),
                      onClick: () => void reorderStage(st, -1),
                    }, h(IconArrow, { dir: 'up', size: 12 })),
                    h('button', {
                      type: 'button',
                      className: 'tbp-icon-btn',
                      'data-ghost': 'true',
                      disabled: busy || idx < 0 || idx >= same.length - 1,
                      title: t('moveDown'),
                      'aria-label': t('moveDown'),
                      onClick: () => void reorderStage(st, 1),
                    }, h(IconArrow, { dir: 'down', size: 12 })),
                    h('button', {
                      type: 'button',
                      className: 'tbp-icon-btn',
                      'data-ghost': 'true',
                      title: t('edit'),
                      'aria-label': t('edit'),
                      onClick: () => {
                        if (editing) { setEditStageId(null); setStageDraft(null) }
                        else {
                          setEditStageId(st.id)
                          setStageDraft({ name: st.name, category: st.category, color: st.color, collapsedByDefault: Boolean(st.collapsedByDefault) })
                        }
                      },
                    }, h(IconEdit, { size: 12 })),
                    h('button', {
                      type: 'button',
                      className: 'tbp-icon-btn',
                      'data-ghost': 'true',
                      disabled: busy || peerCount <= 1,
                      title: t('deleteStage'),
                      'aria-label': t('deleteStage'),
                      onClick: () => setDeleteStageTarget(st),
                    }, h(IconTrash, { size: 12 }))),
                  editing ? h('div', { className: 'tbp-form', style: { paddingTop: 4 } },
                    h('div', { className: 'tbp-form-grid' },
                      h(Input, {
                        value: stageDraft.name,
                        'aria-label': t('stageName'),
                        onChange: e => setStageDraft(d => ({ ...d, name: e.target.value })),
                      }),
                      h('select', {
                        className: 'tbp-select tbp-select-full',
                        value: stageDraft.category,
                        'aria-label': t('stageCategory'),
                        onChange: e => setStageDraft(d => ({ ...d, category: e.target.value })),
                      }, STAGE_CATEGORIES.map(c => h('option', { key: c, value: c }, t(`cat_${c}`))))),
                    h('div', { className: 'tbp-swatches' },
                      STAGE_COLORS.map(c => h('button', {
                        key: c,
                        type: 'button',
                        className: 'tbp-swatch',
                        style: { background: c },
                        'aria-label': c,
                        'aria-pressed': stageDraft.color === c,
                        onClick: () => setStageDraft(d => ({ ...d, color: c })),
                      }))),
                    h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' } },
                      h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 } },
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
            h('form', { className: 'tbp-form', onSubmit: createStage, style: { paddingTop: 8, borderTop: '.5px solid var(--tbp-b1)' } },
              h('div', { className: 'tbp-form-grid' },
                h(Input, {
                  value: newStageName,
                  placeholder: t('stageName'),
                  'aria-label': t('stageName'),
                  onChange: e => setNewStageName(e.target.value),
                }),
                h('select', {
                  className: 'tbp-select tbp-select-full',
                  value: newStageCat,
                  'aria-label': t('stageCategory'),
                  onChange: e => setNewStageCat(e.target.value),
                }, STAGE_CATEGORIES.map(c => h('option', { key: c, value: c }, t(`cat_${c}`))))),
              h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' } },
                h('div', { className: 'tbp-swatches' },
                  STAGE_COLORS.map(c => h('button', {
                    key: c,
                    type: 'button',
                    className: 'tbp-swatch',
                    style: { background: c },
                    'aria-label': c,
                    'aria-pressed': newStageColor === c,
                    onClick: () => setNewStageColor(c),
                  }))),
                h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12 } },
                  h(Switch, {
                    checked: newStageCollapsed,
                    onChange: setNewStageCollapsed,
                    label: t('collapsedByDefault'),
                  }),
                  h('span', null, t('collapsedByDefault'))),
                h(Button, { type: 'submit', size: 'sm', variant: 'primary', disabled: busy || !newStageName.trim() }, t('addStageSubmit'))))) : null,
          tab === 'labels' ? h('div', { className: 'tbp-form' },
            state.labels.length === 0
              ? h('p', { style: { margin: '6px 0', fontSize: 12, color: 'var(--tbp-t3)' } }, t('noLabelsYet'))
              : h('div', { className: 'tbp-manage-list' },
                state.labels.map(lbl => {
                  const editing = editLabelId === lbl.id && labelDraft
                  const confirming = confirmDelLabelId === lbl.id
                  const count = taskCountByLabel.get(lbl.id) ?? 0
                  return h('div', { key: lbl.id, className: 'tbp-manage-row' },
                    h('div', { className: 'tbp-manage-row-top' },
                      h('span', { className: 'tbp-dot', style: { background: lbl.color, width: 9, height: 9 } }),
                      h('span', { className: 'tbp-manage-name' }, lbl.name),
                      h('span', { style: { fontSize: 11, color: 'var(--tbp-t3)', whiteSpace: 'nowrap' } }, tf('tasksCount', { n: count })),
                      h('button', {
                        type: 'button',
                        className: 'tbp-icon-btn',
                        'data-ghost': 'true',
                        title: t('edit'),
                        'aria-label': t('edit'),
                        onClick: () => {
                          if (editing) { setEditLabelId(null); setLabelDraft(null) }
                          else { setEditLabelId(lbl.id); setLabelDraft({ name: lbl.name, color: lbl.color }); setConfirmDelLabelId(null) }
                        },
                      }, h(IconEdit, { size: 12 })),
                      h('button', {
                        type: 'button',
                        className: 'tbp-icon-btn',
                        'data-ghost': 'true',
                        title: t('delete'),
                        'aria-label': t('delete'),
                        onClick: () => { setConfirmDelLabelId(confirming ? null : lbl.id); setEditLabelId(null) },
                      }, h(IconTrash, { size: 12 }))),
                    editing ? h('div', { className: 'tbp-form' },
                      h(Input, {
                        value: labelDraft.name,
                        'aria-label': t('labelName'),
                        onChange: e => setLabelDraft(d => ({ ...d, name: e.target.value })),
                      }),
                      h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' } },
                        h('div', { className: 'tbp-swatches' },
                          LABEL_COLORS.map(c => h('button', {
                            key: c,
                            type: 'button',
                            className: 'tbp-swatch',
                            style: { background: c },
                            'aria-label': c,
                            'aria-pressed': labelDraft.color === c,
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
            h('form', { className: 'tbp-form', onSubmit: createLabel, style: { paddingTop: 8, borderTop: '.5px solid var(--tbp-b1)' } },
              h(Input, {
                value: newLabelName,
                placeholder: t('labelName'),
                'aria-label': t('labelName'),
                onChange: e => setNewLabelName(e.target.value),
              }),
              h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' } },
                h('div', { className: 'tbp-swatches' },
                  LABEL_COLORS.map(c => h('button', {
                    key: c,
                    type: 'button',
                    className: 'tbp-swatch',
                    style: { background: c },
                    'aria-label': c,
                    'aria-pressed': newLabelColor === c,
                    onClick: () => setNewLabelColor(c),
                  }))),
                h(Button, { type: 'submit', size: 'sm', variant: 'primary', disabled: busy || !newLabelName.trim() }, t('addLabelSubmit'))))) : null,
          tab === 'settings' ? h('div', { className: 'tbp-form' },
            h('div', { className: 'tbp-switch-card' },
              h('div', { className: 'tbp-switch-copy' },
                h('strong', null, t('autoMoveToReviewLabel')),
                h('span', null, t('autoMoveToReviewHint'))),
              h(Switch, {
                checked: Boolean(state.settings?.autoMoveToReviewOnTurnEnd),
                disabled: busy,
                onChange: val => void toggleAutoReview(val),
                label: t('autoMoveToReviewLabel'),
              }))) : null),
          deleteStageTarget ? h(DeleteStageModal, {
            stage: deleteStageTarget,
            state,
            onClose: () => setDeleteStageTarget(null),
            showToast,
          }) : null)
      }

      function QuickPalette({ mode, task, state, onClose, onMutate, showToast }) {
        const [query, setQuery] = React.useState('')
        const [activeIdx, setActiveIdx] = React.useState(0)
        const inputRef = React.useRef(null)

        React.useEffect(() => {
          inputRef.current?.focus()
        }, [])

        const q = query.trim().toLowerCase()
        const projectStages = React.useMemo(() => stagesForProject(state, task.projectId), [state, task.projectId])
        const availLabels = React.useMemo(() => labelsForProject(state, task.projectId), [state, task.projectId])

        const items = React.useMemo(() => {
          if (mode === 'stage') {
            return projectStages
              .filter(s => !q || s.name.toLowerCase().includes(q))
              .map(s => ({
                key: s.id,
                label: s.name,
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
          const matched = availLabels
            .filter(l => !q || l.name.toLowerCase().includes(q))
            .map(l => {
              const has = task.labelIds.includes(l.id)
              return {
                key: l.id,
                label: l.name,
                active: has,
                icon: h('span', { className: 'tbp-dot', style: { background: l.color } }),
                tail: has ? h(IconCheck, { size: 11 }) : null,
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
              icon: h(IconPlus, { size: 12 }),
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
        }, [mode, projectStages, availLabels, q, query, task, onMutate, onClose, showToast])

        React.useEffect(() => {
          setActiveIdx(0)
        }, [q, mode])

        const onKeyDown = e => {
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

        return h('div', { className: 'tbp-palette-backdrop', onClick: onClose },
          h('div', {
            className: 'tbp-palette',
            role: 'dialog',
            'aria-label': t(`palette_${mode}`),
            onClick: e => e.stopPropagation(),
            onKeyDown,
          },
          h('div', { className: 'tbp-palette-head' },
            h('span', null, `${t(`palette_${mode}`)} · ${task.title.slice(0, 32)}`),
            h('button', { type: 'button', className: 'tbp-icon-btn', 'data-ghost': 'true', 'aria-label': t('close'), onClick: onClose }, h(IconClose, { size: 12 }))),
          h(Input, {
            ref: inputRef,
            value: query,
            placeholder: t('paletteFilter'),
            'aria-label': t('paletteFilter'),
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
            item.tail ?? null)))))
      }

      function TaskDetailDrawer({
        task,
        state,
        runtime,
        capabilities,
        tasksById,
        onClose,
        onSelectTask,
        onStartSession,
        onOpenSession,
        showToast,
      }) {
        const project = state.projects.find(p => p.id === task.projectId) ?? state.projects[0]
        const identifier = `${project?.key ?? 'TASK'}-${task.number}`
        const parentTask = task.parentTaskId ? tasksById.get(task.parentTaskId) ?? null : null
        const projectStages = React.useMemo(() => stagesForProject(state, task.projectId), [state, task.projectId])
        const availLabels = React.useMemo(() => labelsForProject(state, task.projectId), [state, task.projectId])
        const stageById = React.useMemo(() => new Map(state.stages.map(s => [s.id, s])), [state.stages])

        const subtasks = React.useMemo(
          () => state.tasks
            .filter(tk => tk.parentTaskId === task.id)
            .toSorted((a, b) => (a.position - b.position) || (a.createdAt - b.createdAt)),
          [state.tasks, task.id],
        )
        const subtasksDone = subtasks.filter(s => stageById.get(s.statusId)?.category === 'completed').length

        const parentCandidates = React.useMemo(
          () => state.tasks
            .filter(tk => tk.id !== task.id && !isDescendant(tasksById, tk.id, task.id))
            .toSorted((a, b) => b.updatedAt - a.updatedAt),
          [state.tasks, task.id, tasksById],
        )

        const [title, setTitle] = React.useState(task.title)
        const [desc, setDesc] = React.useState(task.description)
        const [conflict, setConflict] = React.useState(false)
        const [confirmDelete, setConfirmDelete] = React.useState(false)
        const [newLabelText, setNewLabelText] = React.useState('')
        const [newSubtaskText, setNewSubtaskText] = React.useState('')
        const [noteText, setNoteText] = React.useState('')
        const [useWorktree, setUseWorktree] = React.useState(false)
        const [busy, setBusy] = React.useState(false)
        const [chatBusy, setChatBusy] = React.useState(false)

        const lastTaskIdRef = React.useRef(task.id)
        const lastVersionRef = React.useRef(task.version)

        React.useEffect(() => {
          if (lastTaskIdRef.current !== task.id) {
            lastTaskIdRef.current = task.id
            lastVersionRef.current = task.version
            setTitle(task.title)
            setDesc(task.description)
            setConflict(false)
            setConfirmDelete(false)
            setNewLabelText('')
            setNewSubtaskText('')
            setNoteText('')
          } else if (lastVersionRef.current !== task.version) {
            lastVersionRef.current = task.version
            setTitle(task.title)
            setDesc(task.description)
            setConflict(false)
          }
        }, [task.id, task.version, task.title, task.description])

        const mutate = async (op, toastMsg = null) => {
          setBusy(true)
          const res = await execOp(op)
          setBusy(false)
          if (!res.ok) {
            if (isConflictResult(res)) setConflict(true)
            else showToast(`${t('opFailed')}: ${res.message}`, 'error')
            return false
          }
          setConflict(false)
          if (toastMsg) showToast(toastMsg)
          return true
        }

        const saveTitle = async () => {
          const trimmed = title.trim()
          if (!trimmed) { setTitle(task.title); return }
          if (trimmed === task.title) return
          await mutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, title: trimmed })
        }

        const saveDesc = async () => {
          if (desc === task.description) return
          await mutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, description: desc }, t('saved'))
        }

        const handleReload = async () => {
          setBusy(true)
          try { await store.refresh?.({ force: true }) } catch {}
          setBusy(false)
          setConflict(false)
        }

        const copyIdentifier = async () => {
          try {
            await navigator.clipboard.writeText(identifier)
            showToast(tf('copiedId', { id: identifier }))
          } catch {
            showToast(t('opFailed'), 'error')
          }
        }

        const handleDelete = async () => {
          const ok = await mutate({ action: 'delete_task', taskId: task.id, expectedVersion: task.version })
          if (ok) {
            showToast(t('taskDeleted'))
            onClose()
          }
        }

        const toggleLabel = async id => {
          const nextIds = task.labelIds.includes(id)
            ? task.labelIds.filter(x => x !== id)
            : [...task.labelIds, id]
          await mutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, labelIds: nextIds })
        }

        const addInlineLabel = async e => {
          if (e.key !== 'Enter') return
          e.preventDefault()
          const name = newLabelText.trim()
          if (!name) return
          const ok = await mutate({
            action: 'update_task',
            taskId: task.id,
            expectedVersion: task.version,
            addLabels: [name],
            autoCreateLabels: true,
          })
          if (ok) setNewLabelText('')
        }

        const addSubtask = async e => {
          if (e.key !== 'Enter') return
          e.preventDefault()
          const text = newSubtaskText.trim()
          if (!text) return
          const ok = await mutate({ action: 'add_subtask', parentTaskId: task.id, title: text })
          if (ok) setNewSubtaskText('')
        }

        const toggleSubtask = async sub => {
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
          if (!body) return
          const ok = await mutate({ action: 'add_note', taskId: task.id, body })
          if (ok) setNoteText('')
        }

        const triggerChat = async kickoff => {
          if (chatBusy) return
          setChatBusy(true)
          try {
            await onStartSession(task, { kickoff, worktree: Boolean(capabilities?.worktrees && useWorktree) })
          } finally {
            setChatBusy(false)
          }
        }

        const descDirty = desc !== task.description

        return h('aside', { className: 'tbp-drawer', 'aria-label': identifier },
          h('div', { className: 'tbp-drawer-head' },
            h('div', { className: 'tbp-crumb' },
              project ? h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 5, flex: 'none' } },
                h('span', { className: 'tbp-dot', style: { background: project.color } }),
                project.name) : null,
              h('span', { 'aria-hidden': true }, '›'),
              parentTask ? h(React.Fragment, null,
                h('button', {
                  type: 'button',
                  className: 'tbp-crumb-btn',
                  title: parentTask.title,
                  onClick: () => onSelectTask(parentTask.id),
                }, parentTask.title),
                h('span', { 'aria-hidden': true }, '›')) : null,
              h('span', { style: { fontFamily: 'var(--tbp-mono)', color: 'var(--tbp-t1)', fontWeight: 500 } }, identifier)),
            h('div', { style: { display: 'flex', alignItems: 'center', gap: 4, flex: 'none' } },
              h('button', {
                type: 'button',
                className: 'tbp-icon-btn',
                'data-ghost': 'true',
                title: t('copyId'),
                'aria-label': t('copyId'),
                onClick: () => void copyIdentifier(),
              }, h(IconCopy, { size: 13 })),
              h('button', {
                type: 'button',
                className: 'tbp-icon-btn',
                'data-ghost': 'true',
                title: t('deleteTask'),
                'aria-label': t('deleteTask'),
                onClick: () => setConfirmDelete(v => !v),
              }, h(IconTrash, { size: 13 })),
              h('button', {
                type: 'button',
                className: 'tbp-icon-btn',
                'data-ghost': 'true',
                title: t('close'),
                'aria-label': t('close'),
                onClick: onClose,
              }, h(IconClose, { size: 13 })))),
          h('div', { className: 'tbp-drawer-body' },
            confirmDelete ? h('div', { className: 'tbp-confirm-bar', role: 'alert' },
              h('div', { style: { display: 'flex', flexDirection: 'column', gap: 2 } },
                h('strong', null, tf('deleteTaskConfirm', { id: identifier })),
                subtasks.length > 0 ? h('span', { style: { fontSize: 11 } }, t('deleteTaskSubtasksHint')) : null),
              h('div', { style: { display: 'flex', gap: 6 } },
                h(Button, { size: 'sm', variant: 'outline', onClick: () => setConfirmDelete(false) }, t('cancel')),
                h(Button, { size: 'sm', variant: 'primary', className: 'tbp-danger-fill', disabled: busy, onClick: () => void handleDelete() }, t('delete')))) : null,
            conflict ? h('div', { className: 'tbp-banner', 'data-tone': 'warn', role: 'alert' },
              h(IconAlert, { size: 14 }),
              h('span', { style: { flex: 1 } }, t('conflictBanner')),
              h(Button, { size: 'sm', variant: 'outline', disabled: busy, onClick: () => void handleReload() }, t('reload'))) : null,
            h('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } },
              h('input', {
                type: 'text',
                className: 'tbp-title-input',
                value: title,
                placeholder: t('titlePlaceholder'),
                'aria-label': t('titlePlaceholder'),
                onChange: e => setTitle(e.target.value),
                onBlur: () => void saveTitle(),
                onKeyDown: e => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } },
              }),
              h('textarea', {
                className: 'tbp-desc',
                value: desc,
                placeholder: t('descPlaceholder'),
                'aria-label': t('descLabel'),
                onChange: e => setDesc(e.target.value),
                onBlur: () => void saveDesc(),
                onKeyDown: e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); void saveDesc() } },
              }),
              descDirty ? h('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8 } },
                h('span', { style: { fontSize: 11, color: 'var(--tbp-t3)' } }, t('unsavedChanges')),
                h(Button, { size: 'sm', variant: 'primary', disabled: busy, onClick: () => void saveDesc() }, t('save'))) : null),
            h('div', { className: 'tbp-props' },
              h('div', { className: 'tbp-prop' },
                h('label', { className: 'tbp-prop-label', htmlFor: 'tbp-d-stage' }, t('propStage')),
                h('select', {
                  id: 'tbp-d-stage',
                  className: 'tbp-select tbp-select-full',
                  value: task.statusId,
                  onChange: e => void mutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, statusId: e.target.value }),
                }, projectStages.map(s => h('option', { key: s.id, value: s.id }, s.name)))),
              h('div', { className: 'tbp-prop' },
                h('label', { className: 'tbp-prop-label', htmlFor: 'tbp-d-prio' }, t('propPriority')),
                h('select', {
                  id: 'tbp-d-prio',
                  className: 'tbp-select tbp-select-full',
                  value: task.priority,
                  onChange: e => void mutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, priority: e.target.value }),
                }, PRIORITY_ORDER.map(p => h('option', { key: p, value: p }, t(`prio_${p}`))))),
              h('div', { className: 'tbp-prop' },
                h('label', { className: 'tbp-prop-label', htmlFor: 'tbp-d-proj' }, t('propProject')),
                h('select', {
                  id: 'tbp-d-proj',
                  className: 'tbp-select tbp-select-full',
                  value: task.projectId,
                  onChange: e => void mutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, projectId: e.target.value }),
                }, state.projects.map(p => h('option', { key: p.id, value: p.id }, `${p.name} (${p.key})`)))),
              h('div', { className: 'tbp-prop' },
                h('label', { className: 'tbp-prop-label', htmlFor: 'tbp-d-due' }, t('propDue')),
                h('div', { className: 'tbp-due-row' },
                  h('input', {
                    id: 'tbp-d-due',
                    type: 'date',
                    className: 'tbp-date-input',
                    value: task.dueAt ?? '',
                    onChange: e => void mutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, dueAt: e.target.value || null }),
                  }),
                  task.dueAt ? h('button', {
                    type: 'button',
                    className: 'tbp-icon-btn',
                    'data-ghost': 'true',
                    title: t('clearDue'),
                    'aria-label': t('clearDue'),
                    onClick: () => void mutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, dueAt: null }),
                  }, h(IconClose, { size: 11 })) : null)),
              h('div', { className: 'tbp-prop tbp-prop-span' },
                h('label', { className: 'tbp-prop-label', htmlFor: 'tbp-d-parent' }, t('propParent')),
                h('div', { className: 'tbp-due-row' },
                  h('select', {
                    id: 'tbp-d-parent',
                    className: 'tbp-select tbp-select-full',
                    value: task.parentTaskId ?? '',
                    onChange: e => void mutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, parentTaskId: e.target.value || null }),
                  },
                  h('option', { value: '' }, t('noParent')),
                  parentCandidates.map(cand => {
                    const cp = state.projects.find(p => p.id === cand.projectId)
                    return h('option', { key: cand.id, value: cand.id }, `${cp?.key ?? 'TASK'}-${cand.number} · ${cand.title}`)
                  })),
                  parentTask ? h(Button, { size: 'sm', variant: 'outline', onClick: () => onSelectTask(parentTask.id) }, t('openParent')) : null)),
              h('div', { className: 'tbp-prop tbp-prop-span' },
                h('span', { className: 'tbp-prop-label' }, t('propLabels')),
                h('div', { className: 'tbp-labels-editor' },
                  availLabels.length > 0 ? h('div', { className: 'tbp-labels-grid' },
                    availLabels.map(lbl => h('button', {
                      key: lbl.id,
                      type: 'button',
                      className: 'tbp-label-toggle',
                      style: { '--lbl-c': lbl.color },
                      'aria-pressed': task.labelIds.includes(lbl.id),
                      onClick: () => void toggleLabel(lbl.id),
                    }, h('span', { className: 'tbp-label-dot' }), lbl.name))) : null,
                  h(Input, {
                    value: newLabelText,
                    placeholder: t('addLabelPlaceholder'),
                    'aria-label': t('addLabelPlaceholder'),
                    onChange: e => setNewLabelText(e.target.value),
                    onKeyDown: e => void addInlineLabel(e),
                  })))),
            h('section', { className: 'tbp-section' },
              h('div', { className: 'tbp-sec-head' },
                h('h3', { className: 'tbp-sec-title' }, h(IconChat, { size: 13 }), t('sectionChats'),
                  task.sessionIds.length > 0 ? h(Tag, { tone: 'neutral' }, task.sessionIds.length) : null)),
              h('div', { className: 'tbp-chat-actions' },
                h(Button, { size: 'sm', variant: 'primary', disabled: chatBusy, onClick: () => void triggerChat(true) }, t('startChatBrief')),
                h(Button, { size: 'sm', variant: 'outline', disabled: chatBusy, onClick: () => void triggerChat(false) }, t('openBlankChat'))),
              capabilities?.worktrees ? h('div', { className: 'tbp-worktree-row' },
                h('span', { style: { display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--tbp-t2)' } },
                  h(IconBranch, { size: 13 }), t('newGitWorktree')),
                h(Switch, { checked: useWorktree, onChange: setUseWorktree, label: t('newGitWorktree') })) : null,
              task.sessionIds.length === 0
                ? h('p', { style: { margin: 0, fontSize: 12, color: 'var(--tbp-t3)' } }, t('noChats'))
                : h('div', { className: 'tbp-sess-list' },
                  task.sessionIds.map(sid => {
                    const rt = runtime?.[sid] ?? { state: 'idle' }
                    const dotState = rt.state === 'needs_attention' ? 'warning' : rt.state === 'running' ? 'ongoing' : rt.state === 'ready' ? 'done' : 'idle'
                    const rtLabel = rt.state === 'needs_attention' && rt.reason ? t(`reason_${rt.reason}`) : t(`rt_${rt.state}`)
                    const sTitle = sessionTitleOf(sid)
                    return h('div', { key: sid, className: 'tbp-sess-row' },
                      h(StateDot, { state: dotState, size: 7 }),
                      h('span', { className: 'tbp-sess-id', 'data-mono': sTitle ? undefined : 'true', title: sid }, sTitle ?? sid),
                      h(Tag, {
                        tone: rt.state === 'needs_attention' ? 'warning' : rt.state === 'running' ? 'info' : rt.state === 'ready' ? 'success' : 'neutral',
                        title: rt.detail ?? undefined,
                      }, rtLabel),
                      sid === task.primarySessionId ? h(Tag, { tone: 'outline' }, t('primarySession')) : null,
                      h(Button, { size: 'sm', variant: 'outline', onClick: () => onOpenSession(sid) }, t('open')),
                      h('button', {
                        type: 'button',
                        className: 'tbp-icon-btn',
                        'data-ghost': 'true',
                        title: t('unlink'),
                        'aria-label': t('unlink'),
                        onClick: () => void mutate({ action: 'unlink_session', taskId: task.id, sessionId: sid }, t('sessionUnlinked')),
                      }, h(IconUnlink, { size: 12 })))
                  }))),
            h('section', { className: 'tbp-section' },
              h('div', { className: 'tbp-sec-head' },
                h('h3', { className: 'tbp-sec-title' }, h(IconSubtasks, { size: 13 }), t('sectionSubtasks'),
                  subtasks.length > 0 ? h(Tag, { tone: subtasksDone === subtasks.length ? 'success' : 'neutral' }, `${subtasksDone}/${subtasks.length}`) : null)),
              subtasks.length > 0 ? h('div', { className: 'tbp-progress' },
                h('div', { className: 'tbp-progress-fill', style: { width: `${Math.round((subtasksDone / subtasks.length) * 100)}%` } })) : null,
              subtasks.length > 0 ? h('div', { className: 'tbp-sub-list' },
                subtasks.map(sub => {
                  const subStage = stageById.get(sub.statusId)
                  const done = subStage?.category === 'completed'
                  const subProj = state.projects.find(p => p.id === sub.projectId)
                  const subRt = getTaskRuntime(sub, runtime)
                  return h('div', { key: sub.id, className: 'tbp-sub-row' },
                    h('button', {
                      type: 'button',
                      role: 'checkbox',
                      'aria-checked': done,
                      'aria-label': t('toggleSubtask'),
                      className: 'tbp-sub-check',
                      onClick: () => void toggleSubtask(sub),
                    }, done ? h(IconCheck, { size: 10 }) : null),
                    h('span', { className: 'tbp-card-id' }, `${subProj?.key ?? 'TASK'}-${sub.number}`),
                    h('button', {
                      type: 'button',
                      className: `tbp-sub-btn${done ? ' is-done' : ''}`,
                      onClick: () => onSelectTask(sub.id),
                    }, sub.title),
                    h(RuntimeBadge, { rt: subRt }))
                })) : null,
              h(Input, {
                value: newSubtaskText,
                placeholder: t('addSubtaskPlaceholder'),
                'aria-label': t('addSubtaskPlaceholder'),
                onChange: e => setNewSubtaskText(e.target.value),
                onKeyDown: e => void addSubtask(e),
              })),
            h('section', { className: 'tbp-section' },
              h('div', { className: 'tbp-sec-head' },
                h('h3', { className: 'tbp-sec-title' }, h(IconNote, { size: 13 }), t('sectionNotes'),
                  task.notes.length > 0 ? h(Tag, { tone: 'neutral' }, task.notes.length) : null)),
              task.notes.length === 0
                ? h('p', { style: { margin: 0, fontSize: 12, color: 'var(--tbp-t3)' } }, t('noNotes'))
                : h('div', { className: 'tbp-notes-list' },
                  task.notes.map(note => h('div', { key: note.id, className: 'tbp-note-card' },
                    h('div', { className: 'tbp-note-head' },
                      h(Tag, { tone: note.author === 'agent' ? 'info' : 'neutral' }, t(note.author === 'agent' ? 'authorAgent' : 'authorUser')),
                      h('span', null, formatAgo(note.createdAt)),
                      note.sessionId ? h('button', {
                        type: 'button',
                        className: 'tbp-crumb-btn',
                        style: { marginLeft: 4 },
                        onClick: () => onOpenSession(note.sessionId),
                      }, t('openSourceChat')) : null,
                      h('button', {
                        type: 'button',
                        className: 'tbp-icon-btn',
                        'data-ghost': 'true',
                        style: { marginLeft: 'auto' },
                        title: t('deleteNote'),
                        'aria-label': t('deleteNote'),
                        onClick: () => void mutate({ action: 'delete_note', taskId: task.id, noteId: note.id }),
                      }, h(IconTrash, { size: 11 }))),
                    h('p', { className: 'tbp-note-body' }, note.body)))),
              h('div', { className: 'tbp-note-composer' },
                h('textarea', {
                  className: 'tbp-desc',
                  style: { minHeight: 66 },
                  value: noteText,
                  placeholder: t('notePlaceholder'),
                  'aria-label': t('notePlaceholder'),
                  onChange: e => setNoteText(e.target.value),
                  onKeyDown: e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); void addNote() } },
                }),
                h('div', { style: { display: 'flex', justifyContent: 'flex-end' } },
                  h(Button, { size: 'sm', variant: 'outline', disabled: busy || !noteText.trim(), onClick: () => void addNote() }, t('addNote')))))))
      }

      function BoardPage() {
        useLocale()
        const useStyleEffect = React.useLayoutEffect ?? React.useEffect
        useStyleEffect(ensureStyles, [])

        const snap = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
        const state = snap?.state ?? null
        const runtime = snap?.runtime ?? {}
        const capabilities = snap?.capabilities ?? {}
        const selectedTaskId = snap?.selectedTaskId ?? null

        React.useEffect(() => {
          if (!snap?.loaded && !snap?.loading) {
            void store.refresh?.()
          }
        }, [snap?.loaded, snap?.loading])

        const initialPrefs = React.useMemo(() => readPrefs(), [])
        const [projectFilter, setProjectFilter] = React.useState(initialPrefs.projectFilter ?? 'all')
        const [layout, setLayout] = React.useState(initialPrefs.layout === 'list' ? 'list' : 'board')
        const [groupBy, setGroupBy] = React.useState(['stage', 'priority', 'project', 'label'].includes(initialPrefs.groupBy) ? initialPrefs.groupBy : 'stage')
        const [subGroupBy, setSubGroupBy] = React.useState(['none', 'project', 'priority'].includes(initialPrefs.subGroupBy) ? initialPrefs.subGroupBy : 'none')
        const [showClosed, setShowClosed] = React.useState(initialPrefs.showClosed !== false)
        const [search, setSearch] = React.useState('')
        const [attentionOnly, setAttentionOnly] = React.useState(false)
        const [priorityFilter, setPriorityFilter] = React.useState('all')
        const [labelFilters, setLabelFilters] = React.useState([])
        const [filterBarOpen, setFilterBarOpen] = React.useState(false)
        const [collapsedCols, setCollapsedCols] = React.useState(() => new Set(Array.isArray(initialPrefs.collapsedCols) ? initialPrefs.collapsedCols : []))
        const [expandedDefaults, setExpandedDefaults] = React.useState(() => new Set())
        const [collapsedLanes, setCollapsedLanes] = React.useState(() => new Set())
        const [collapsedListGroups, setCollapsedListGroups] = React.useState(() => new Set())
        const [mobileColKey, setMobileColKey] = React.useState(null)

        const [focusedTaskId, setFocusedTaskId] = React.useState(null)
        const [newTaskInitial, setNewTaskInitial] = React.useState(null)
        const [newProjectOpen, setNewProjectOpen] = React.useState(false)
        const [manageOpen, setManageOpen] = React.useState(false)
        const [stageFormState, setStageFormState] = React.useState(null)
        const [deleteStageState, setDeleteStageState] = React.useState(null)
        const [palette, setPalette] = React.useState(null)
        const [toast, setToast] = React.useState(null)

        const [draggingId, setDraggingId] = React.useState(null)
        const [dropTarget, setDropTarget] = React.useState(null)
        const dragMetaRef = React.useRef(null)
        const rootRef = React.useRef(null)
        const searchRef = React.useRef(null)

        const showToast = React.useCallback((text, tone = 'ok') => {
          setToast({ text, tone, id: Date.now() })
        }, [])

        React.useEffect(() => {
          if (!toast) return undefined
          const id = setTimeout(() => setToast(null), toast.tone === 'error' ? 4200 : 2200)
          return () => clearTimeout(id)
        }, [toast])

        React.useEffect(() => {
          writePrefs({
            projectFilter,
            layout,
            groupBy,
            subGroupBy,
            showClosed,
            collapsedCols: [...collapsedCols],
          })
        }, [projectFilter, layout, groupBy, subGroupBy, showClosed, collapsedCols])

        React.useEffect(() => {
          if (state && projectFilter !== 'all' && !state.projects.some(p => p.id === projectFilter)) {
            setProjectFilter('all')
          }
        }, [state, projectFilter])

        const stageById = React.useMemo(() => new Map((state?.stages ?? []).map(s => [s.id, s])), [state])
        const projectById = React.useMemo(() => new Map((state?.projects ?? []).map(p => [p.id, p])), [state])
        const labelById = React.useMemo(() => new Map((state?.labels ?? []).map(l => [l.id, l])), [state])
        const tasksById = React.useMemo(() => new Map((state?.tasks ?? []).map(tk => [tk.id, tk])), [state])

        const subtasksCount = React.useMemo(() => {
          const map = new Map()
          for (const tk of state?.tasks ?? []) {
            if (!tk.parentTaskId) continue
            const entry = map.get(tk.parentTaskId) ?? { total: 0, done: 0 }
            entry.total += 1
            if (stageById.get(tk.statusId)?.category === 'completed') entry.done += 1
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

        const attentionCount = React.useMemo(() => {
          if (!state) return 0
          let count = 0
          for (const tk of state.tasks) {
            if (projectFilter !== 'all' && tk.projectId !== projectFilter) continue
            const st = stageById.get(tk.statusId)
            if (!showClosed && st && isClosedCategory(st.category)) continue
            const rt = getTaskRuntime(tk, runtime)
            if (rt.state === 'needs_attention' || rt.state === 'ready') count += 1
          }
          return count
        }, [state, projectFilter, showClosed, stageById, runtime])

        const visibleTasks = React.useMemo(() => {
          if (!state) return []
          const q = search.trim().toLowerCase()
          return state.tasks.filter(tk => {
            if (projectFilter !== 'all' && tk.projectId !== projectFilter) return false
            const st = stageById.get(tk.statusId)
            if (!showClosed && st && isClosedCategory(st.category)) return false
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
              const hitProj = proj && (proj.name.toLowerCase().includes(q) || proj.key.toLowerCase().includes(q))
              const hitLabel = tk.labelIds.some(id => labelById.get(id)?.name?.toLowerCase().includes(q))
              if (!hitTitle && !hitDesc && !hitId && !hitProj && !hitLabel) return false
            }
            return true
          }).toSorted((a, b) => (a.position - b.position) || (a.createdAt - b.createdAt))
        }, [state, projectFilter, showClosed, priorityFilter, labelFilters, attentionOnly, search, stageById, projectById, labelById, runtime])

        const columns = React.useMemo(() => {
          if (!state) return []
          if (groupBy === 'stage') {
            if (projectFilter !== 'all') {
              const list = stagesForProject(state, projectFilter).filter(s => showClosed || !isClosedCategory(s.category))
              return list.map(s => ({
                key: s.id,
                id: s.id,
                title: s.name,
                stage: s,
                isStage: true,
                stageIds: new Set([s.id]),
                stageKey: stageKeyOf(s),
                tasks: visibleTasks.filter(tk => tk.statusId === s.id),
              }))
            }
            const globals = sortStages(state.stages.filter(s => s.projectId === null))
            const byKey = new Map()
            for (const s of globals) {
              if (!showClosed && isClosedCategory(s.category)) continue
              const sk = stageKeyOf(s)
              byKey.set(sk, {
                key: sk,
                id: s.id,
                title: s.name,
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
                  title: s.name,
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
              title: p.name,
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
        }, [state, groupBy, projectFilter, showClosed, visibleTasks])

        const lanes = React.useMemo(() => {
          if (!state || layout !== 'board' || subGroupBy === 'none') return null
          if (subGroupBy === 'project') {
            const list = projectFilter === 'all' ? state.projects : state.projects.filter(p => p.id === projectFilter)
            return list.map(p => ({
              key: p.id,
              id: p.id,
              title: p.name,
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
        }, [state, layout, subGroupBy, projectFilter])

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

        const handleOpenSession = React.useCallback(sid => {
          if (!sid) return
          if (runtime?.[sid]?.state === 'ready' && openSession !== store.openSession) store.ackRuntime?.(sid)
          openSession?.(sid)
        }, [runtime])

        const handleStartSession = React.useCallback(async (task, opts = {}) => {
          const kickoff = opts.kickoff !== false
          const useWorktree = Boolean(opts.worktree)
          try {
            const res = await store.startSession({
              taskId: task.id,
              mode: kickoff ? 'brief' : 'blank',
              useWorktree,
            })
            if (res && res.ok === false) {
              showToast(`${t('opFailed')}: ${res.message ?? ''}`, 'error')
              return
            }
            showToast(t('sessionStarted'))
          } catch (err) {
            showToast(`${t('opFailed')}: ${String(err?.message ?? err)}`, 'error')
          }
        }, [showToast])

        const handleQuickChat = React.useCallback(task => {
          const sid = task.primarySessionId ?? task.sessionIds[0] ?? null
          if (sid) handleOpenSession(sid)
          else void handleStartSession(task, { kickoff: true, worktree: false })
        }, [handleOpenSession, handleStartSession])

        const runMutate = React.useCallback(async op => {
          const res = await execOp(op)
          if (!res.ok) {
            if (isConflictResult(res)) {
              showToast(t('conflictBanner'), 'error')
              void store.refresh?.({ force: true })
            } else {
              showToast(`${t('opFailed')}: ${res.message}`, 'error')
            }
            return false
          }
          return true
        }, [showToast])

        const handleChangeStage = React.useCallback((task, statusId) => {
          if (task.statusId === statusId) return
          void runMutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, statusId })
        }, [runMutate])

        const handleChangePriority = React.useCallback((task, priority) => {
          if (task.priority === priority) return
          void runMutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, priority })
        }, [runMutate])

        const resolveTargetStageId = (col, taskProjectId) => {
          if (!col.isStage) return null
          const pStages = projectStagesCache.get(taskProjectId) ?? []
          const exact = pStages.find(s => s.id === col.id)
          if (exact) return exact.id
          const byKey = pStages.find(s => stageKeyOf(s) === col.stageKey)
          if (byKey) return byKey.id
          return col.id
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

        const handleCardDragStart = React.useCallback((e, task, sourceColKey) => {
          dragMetaRef.current = { taskId: task.id, sourceColKey }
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

        const handleCardDragOver = React.useCallback((e, targetTask, colKey, laneKey) => {
          e.preventDefault()
          e.stopPropagation()
          const dragId = dragMetaRef.current?.taskId
          if (!dragId || dragId === targetTask.id) return
          const rect = e.currentTarget.getBoundingClientRect()
          const ratio = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.5
          if (ratio >= 0.25 && ratio <= 0.75 && !isDescendant(tasksById, targetTask.id, dragId)) {
            setDropIfChanged({ mode: 'nest', targetTaskId: targetTask.id, colKey, laneKey })
          } else if (ratio < 0.5) {
            setDropIfChanged({ mode: 'before', targetTaskId: targetTask.id, colKey, laneKey })
          } else {
            setDropIfChanged({ mode: 'after', targetTaskId: targetTask.id, colKey, laneKey })
          }
        }, [tasksById])

        const handleCellDragOver = React.useCallback((e, colKey, laneKey) => {
          e.preventDefault()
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

          if (mode === 'nest' && targetTask && targetTask.id !== dragTask.id && !isDescendant(tasksById, targetTask.id, dragTask.id)) {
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
            if (destStatusId) {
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
            }
          } else if (groupBy === 'priority') {
            op.priority = col.id
          } else if (groupBy === 'project') {
            op.projectId = col.id
          } else if (groupBy === 'label') {
            const srcCol = columns.find(c => c.key === meta.sourceColKey)
            if (col.id === '__unlabeled__') {
              if (srcCol?.label) op.removeLabels = [srcCol.label.id]
              else op.labelIds = []
            } else {
              if (srcCol?.label && srcCol.label.id !== col.id) op.removeLabels = [srcCol.label.id]
              op.addLabels = [col.id]
            }
          }
          await runMutate(op)
        }

        const openNewTaskForCol = col => {
          const init = {}
          if (projectFilter !== 'all') init.projectId = projectFilter
          if (col?.isStage) init.statusId = col.id
          if (col?.priority) init.priority = col.priority
          if (col?.project) init.projectId = col.project.id
          if (col?.label) init.labelIds = [col.label.id]
          setNewTaskInitial(init)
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
          if (col.isStage && state) {
            const st = col.stage
            const same = sortStages(state.stages.filter(s => s.projectId === st.projectId && s.category === st.category))
            const idx = same.findIndex(s => s.id === st.id)
            const peerCount = state.stages.filter(s => s.projectId === st.projectId).length
            items.push(
              { key: 'edit', label: t('editStage'), icon: h(IconEdit, { size: 12 }), onSelect: () => setStageFormState({ stage: st }) },
              { key: 'left', label: t('moveLeft'), icon: h(IconArrow, { dir: 'left', size: 12 }), disabled: idx <= 0, onSelect: () => void reorderStageColumn(st, -1) },
              { key: 'right', label: t('moveRight'), icon: h(IconArrow, { dir: 'right', size: 12 }), disabled: idx < 0 || idx >= same.length - 1, onSelect: () => void reorderStageColumn(st, 1) },
              '-',
              { key: 'collapse', label: t(isColCollapsed(col) ? 'expandCol' : 'collapseCol'), onSelect: () => toggleColCollapse(col) },
              '-',
              { key: 'delete', label: t('deleteStage'), icon: h(IconTrash, { size: 12 }), danger: true, disabled: peerCount <= 1, onSelect: () => setDeleteStageState(st) },
            )
          } else {
            items.push({ key: 'collapse', label: t(isColCollapsed(col) ? 'expandCol' : 'collapseCol'), onSelect: () => toggleColCollapse(col) })
          }
          return h(InlineMenu, {
            align: 'right',
            ariaLabel: t('moreActions'),
            items,
            trigger: ({ toggle }) => h('button', {
              type: 'button',
              className: 'tbp-icon-btn',
              'data-ghost': 'true',
              title: t('moreActions'),
              'aria-label': t('moreActions'),
              onClick: toggle,
            }, h(IconMore, { size: 13 })),
          })
        }

        React.useEffect(() => {
          const onKeyDown = e => {
            if (!rootRef.current?.isConnected) return
            if (e.key === 'Escape') {
              if (palette) { e.preventDefault(); setPalette(null); return }
              if (newTaskInitial || newProjectOpen || manageOpen || stageFormState || deleteStageState) return
              if (selectedTaskId) { e.preventDefault(); store.selectTask(null); return }
              return
            }
            if (palette || newTaskInitial || newProjectOpen || manageOpen || stageFormState || deleteStageState) return
            if (e.metaKey || e.ctrlKey || e.altKey) return
            const active = document.activeElement
            if (active && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName))) return

            if (e.key === '/') {
              e.preventDefault()
              searchRef.current?.focus()
              return
            }
            if (e.key === 'c' || e.key === 'C') {
              e.preventDefault()
              openNewTaskForCol(null)
              return
            }
            if (e.key === 's' || e.key === 'p' || e.key === 'l') {
              const tid = focusedTaskId ?? selectedTaskId
              if (tid && tasksById.has(tid)) {
                e.preventDefault()
                setPalette({ mode: e.key === 's' ? 'stage' : e.key === 'p' ? 'priority' : 'labels', taskId: tid })
              }
              return
            }
            if (e.key === 'Enter') {
              const tid = focusedTaskId
              if (!tid) return
              const tk = tasksById.get(tid)
              if (!tk) return
              e.preventDefault()
              if (e.shiftKey) handleQuickChat(tk)
              else store.selectTask(tid)
              return
            }

            const isVert = e.key === 'j' || e.key === 'k' || e.key === 'ArrowDown' || e.key === 'ArrowUp'
            const isHoriz = (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && layout === 'board'
            if (!isVert && !isHoriz) return
            e.preventDefault()

            if (layout === 'list') {
              const flat = columns.flatMap(c => (collapsedListGroups.has(c.key) ? [] : c.tasks))
              if (flat.length === 0) return
              const curIdx = flat.findIndex(tk => tk.id === focusedTaskId)
              const dir = (e.key === 'j' || e.key === 'ArrowDown') ? 1 : -1
              const nextIdx = curIdx < 0 ? 0 : Math.max(0, Math.min(flat.length - 1, curIdx + dir))
              setFocusedTaskId(flat[nextIdx].id)
              return
            }

            const activeCols = columns.filter(c => !isColCollapsed(c) && c.tasks.length > 0)
            if (activeCols.length === 0) return
            const colIdx = activeCols.findIndex(c => c.tasks.some(tk => tk.id === focusedTaskId))
            const rowIdx = colIdx >= 0 ? activeCols[colIdx].tasks.findIndex(tk => tk.id === focusedTaskId) : -1
            if (colIdx < 0) {
              setFocusedTaskId(activeCols[0].tasks[0].id)
              return
            }
            if (isVert) {
              const dir = (e.key === 'j' || e.key === 'ArrowDown') ? 1 : -1
              const list = activeCols[colIdx].tasks
              const nextRow = Math.max(0, Math.min(list.length - 1, rowIdx + dir))
              setFocusedTaskId(list[nextRow].id)
            } else {
              const dir = e.key === 'ArrowRight' ? 1 : -1
              const nextCol = Math.max(0, Math.min(activeCols.length - 1, colIdx + dir))
              const list = activeCols[nextCol].tasks
              const nextRow = Math.min(rowIdx, list.length - 1)
              setFocusedTaskId(list[nextRow].id)
            }
          }
          document.addEventListener('keydown', onKeyDown)
          return () => document.removeEventListener('keydown', onKeyDown)
        }, [
          palette, newTaskInitial, newProjectOpen, manageOpen, stageFormState, deleteStageState,
          selectedTaskId, focusedTaskId, tasksById, handleQuickChat, layout, columns, collapsedListGroups,
          projectFilter, collapsedCols, expandedDefaults,
        ])

        const activeFilterCount = (priorityFilter !== 'all' ? 1 : 0) + labelFilters.length + (!showClosed ? 1 : 0)
        const selectedTask = selectedTaskId ? tasksById.get(selectedTaskId) ?? null : null
        const paletteTask = palette ? tasksById.get(palette.taskId) ?? null : null
        const availFilterLabels = state ? labelsForProject(state, projectFilter) : []
        const BoardIcon = IconBoard ?? IconBoardFallback

        const renderCardNode = (tk, col, laneKey) => {
          const st = stageById.get(tk.statusId)
          const proj = projectById.get(tk.projectId)
          const parent = tk.parentTaskId ? tasksById.get(tk.parentTaskId) ?? null : null
          const lbls = tk.labelIds.map(id => labelById.get(id)).filter(Boolean)
          const subCounts = subtasksCount.get(tk.id) ?? { total: 0, done: 0 }
          const rt = getTaskRuntime(tk, runtime)
          const dropMode = dropTarget && dropTarget.targetTaskId === tk.id && dropTarget.colKey === col.key && dropTarget.laneKey === laneKey
            ? dropTarget.mode
            : null
          return h(TaskCard, {
            key: `${col.key}:${tk.id}`,
            task: tk,
            identifier: `${proj?.key ?? 'TASK'}-${tk.number}`,
            stage: st,
            project: proj,
            parentTask: parent,
            labels: lbls,
            subCounts,
            rt,
            projectStages: projectStagesCache.get(tk.projectId) ?? [],
            showProjectBadge: projectFilter === 'all',
            selected: selectedTaskId === tk.id,
            focused: focusedTaskId === tk.id,
            dragging: draggingId === tk.id,
            dropMode,
            onSelect: id => { setFocusedTaskId(id); store.selectTask(id) },
            onSelectParent: id => { setFocusedTaskId(id); store.selectTask(id) },
            onChangeStage: handleChangeStage,
            onChangePriority: handleChangePriority,
            onQuickChat: handleQuickChat,
            onOpenSession: handleOpenSession,
            onDragStart: (e, tObj) => handleCardDragStart(e, tObj, col.key),
            onDragOver: (e, tObj) => handleCardDragOver(e, tObj, col.key, laneKey),
            onDragLeave: e => {
              if (!e.currentTarget.contains(e.relatedTarget) && dropTarget?.targetTaskId === tk.id) setDropTarget(null)
            },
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

        return h('div', { className: 'tbp-root', ref: rootRef },
          h('header', { className: 'tbp-top' },
            h('div', { className: 'tbp-bar' },
              h('div', { className: 'tbp-brand' },
                h(BoardIcon, { size: 16 }),
                h('h1', { className: 'tbp-brand-title' }, t('boardTitle'))),
              state ? h('div', { className: 'tbp-projects', role: 'group', 'aria-label': t('propProject') },
                h('button', {
                  type: 'button',
                  className: 'tbp-proj-pill',
                  'aria-pressed': projectFilter === 'all',
                  onClick: () => setProjectFilter('all'),
                }, t('allProjects')),
                state.projects.map(p => h('button', {
                  key: p.id,
                  type: 'button',
                  className: 'tbp-proj-pill',
                  'aria-pressed': projectFilter === p.id,
                  title: p.cwd ? `${p.name} (${p.cwd})` : p.name,
                  onClick: () => setProjectFilter(p.id),
                },
                h('span', { className: 'tbp-dot', style: { background: p.color } }),
                h('span', { className: 'tbp-proj-name' }, p.name),
                h('span', { className: 'tbp-proj-key' }, p.key))),
                h('button', {
                  type: 'button',
                  className: 'tbp-icon-btn',
                  'data-ghost': 'true',
                  title: t('newProject'),
                  'aria-label': t('newProject'),
                  onClick: () => setNewProjectOpen(true),
                }, h(IconPlus, { size: 13 }))) : null,
              h('div', { className: 'tbp-search-wrap' },
                h(Input, {
                  ref: searchRef,
                  type: 'search',
                  icon: h(IconSearch, { size: 13 }),
                  value: search,
                  placeholder: t('searchPlaceholder'),
                  'aria-label': t('searchLabel'),
                  onChange: e => setSearch(e.target.value),
                  onKeyDown: e => { if (e.key === 'Escape' && search) { e.stopPropagation(); setSearch('') } },
                }),
                h('span', { className: 'tbp-search-end' }, search
                  ? h('button', {
                    type: 'button',
                    className: 'tbp-icon-btn',
                    'data-ghost': 'true',
                    'aria-label': t('clearSearch'),
                    onClick: () => setSearch(''),
                  }, h(IconClose, { size: 11 }))
                  : h('kbd', { className: 'tbp-kbd', 'aria-hidden': true }, '/'))),
              h('div', { className: 'tbp-controls' },
                (attentionCount > 0 || attentionOnly) ? h('button', {
                  type: 'button',
                  className: 'tbp-attn-pill',
                  'aria-pressed': attentionOnly,
                  onClick: () => setAttentionOnly(v => !v),
                }, h(StateDot, { state: 'warning', size: 6 }), tf('needsAttention', { n: attentionCount })) : null,
                h('div', { className: 'tbp-seg', role: 'group', 'aria-label': 'Layout' },
                  h('button', {
                    type: 'button',
                    className: 'tbp-seg-btn',
                    'aria-pressed': layout === 'board',
                    onClick: () => setLayout('board'),
                  }, h(IconColumns, { size: 12 }), t('layoutBoard')),
                  h('button', {
                    type: 'button',
                    className: 'tbp-seg-btn',
                    'aria-pressed': layout === 'list',
                    onClick: () => setLayout('list'),
                  }, h(IconList, { size: 12 }), t('layoutList'))),
                h('select', {
                  className: 'tbp-select',
                  'aria-label': t('groupBy'),
                  title: t('groupBy'),
                  value: groupBy,
                  onChange: e => setGroupBy(e.target.value),
                }, ['stage', 'priority', 'project', 'label'].map(g => h('option', { key: g, value: g }, `${t('groupBy')}: ${t(`group_${g}`)}`))),
                layout === 'board' ? h('select', {
                  className: 'tbp-select',
                  'aria-label': t('swimlane'),
                  title: t('swimlane'),
                  value: subGroupBy,
                  onChange: e => setSubGroupBy(e.target.value),
                }, ['none', 'project', 'priority'].map(s => h('option', { key: s, value: s }, t(`swim_${s}`)))) : null,
                h('button', {
                  type: 'button',
                  className: 'tbp-icon-btn',
                  'aria-pressed': filterBarOpen || activeFilterCount > 0,
                  onClick: () => setFilterBarOpen(v => !v),
                },
                h(IconFilter, { size: 12 }),
                t('filters'),
                activeFilterCount > 0 ? h('span', { className: 'tbp-badge-n' }, activeFilterCount) : null),
                h('button', {
                  type: 'button',
                  className: 'tbp-icon-btn',
                  disabled: !state,
                  onClick: () => setManageOpen(true),
                }, h(IconSliders, { size: 12 }), t('manage')),
                h('button', {
                  type: 'button',
                  className: 'tbp-icon-btn',
                  title: t('refresh'),
                  'aria-label': t('refresh'),
                  disabled: snap?.loading,
                  onClick: () => void store.refresh?.({ force: true }),
                }, h(IconRefresh, { size: 12 })),
                h(Button, {
                  size: 'sm',
                  variant: 'primary',
                  disabled: !state,
                  icon: h(IconPlus, { size: 12 }),
                  onClick: () => openNewTaskForCol(null),
                }, t('newTask')))),
            filterBarOpen ? h('div', { className: 'tbp-filters' },
              h('div', { className: 'tbp-filter-group' },
                h('span', { className: 'tbp-filter-label' }, t('filterPriority')),
                h('button', {
                  type: 'button',
                  className: 'tbp-chip',
                  'aria-pressed': priorityFilter === 'all',
                  onClick: () => setPriorityFilter('all'),
                }, t('filterAll')),
                PRIORITY_ORDER.map(p => h('button', {
                  key: p,
                  type: 'button',
                  className: 'tbp-chip',
                  'aria-pressed': priorityFilter === p,
                  onClick: () => setPriorityFilter(prev => (prev === p ? 'all' : p)),
                }, h(PriorityIcon, { priority: p, size: 11 }), t(`prio_${p}`)))),
              availFilterLabels.length > 0 ? h('div', { className: 'tbp-filter-group' },
                h('span', { className: 'tbp-filter-label' }, t('filterLabels')),
                availFilterLabels.map(lbl => {
                  const active = labelFilters.includes(lbl.id)
                  return h('button', {
                    key: lbl.id,
                    type: 'button',
                    className: 'tbp-chip',
                    'aria-pressed': active,
                    onClick: () => setLabelFilters(prev => (active ? prev.filter(id => id !== lbl.id) : [...prev, lbl.id])),
                  }, h('span', { className: 'tbp-dot', style: { background: lbl.color } }), lbl.name)
                })) : null,
              h('div', { className: 'tbp-switch-inline' },
                h(Switch, { checked: showClosed, onChange: setShowClosed, label: t('showClosed') }),
                h('span', { style: { fontSize: 12, color: 'var(--tbp-t2)' } }, t('showClosed')),
                (activeFilterCount > 0 || attentionOnly || search) ? h(Button, {
                  size: 'sm',
                  variant: 'ghost',
                  onClick: () => {
                    setPriorityFilter('all')
                    setLabelFilters([])
                    setShowClosed(true)
                    setAttentionOnly(false)
                    setSearch('')
                  },
                }, t('clearFilters')) : null)) : null),
          layout === 'board' && columns.length > 0 ? h('div', { className: 'tbp-mobile-cols', role: 'tablist' },
            columns.map(col => h('button', {
              key: col.key,
              type: 'button',
              role: 'tab',
              className: 'tbp-chip',
              'aria-selected': effectiveMobileColKey === col.key,
              'aria-pressed': effectiveMobileColKey === col.key,
              onClick: () => setMobileColKey(col.key),
            }, renderColIcon(col), col.title, h('span', { style: { color: 'var(--tbp-t3)' } }, col.tasks.length)))) : null,
          h('div', { className: 'tbp-body' },
            h('main', { className: 'tbp-main' },
              snap?.error ? h('div', { style: { padding: '12px 16px' } },
                h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' },
                  h(IconAlert, { size: 14 }),
                  h('span', { style: { flex: 1 } }, `${t('loadFailed')}: ${snap.error}`),
                  h(Button, { size: 'sm', variant: 'outline', onClick: () => void store.refresh?.({ force: true }) }, t('retry')))) : null,
              !state ? h('div', { className: 'tbp-empty-state' }, h('p', null, t('loadingBoard'))) : null,
              state && layout === 'board' && !lanes ? h('div', { className: 'tbp-board' },
                columns.map(col => {
                  const collapsed = isColCollapsed(col)
                  const mobileHidden = col.key !== effectiveMobileColKey
                  if (collapsed) {
                    return h('section', {
                      key: col.key,
                      className: `tbp-col is-collapsed${mobileHidden ? ' is-mobile-hidden' : ''}`,
                      title: `${col.title} (${col.tasks.length})`,
                      onClick: () => toggleColCollapse(col),
                      onDragOver: e => handleCellDragOver(e, col.key, null),
                      onDrop: e => { e.preventDefault(); void executeDrop(col, null, 'append', null) },
                    },
                    renderColIcon(col),
                    h('span', { className: 'tbp-col-count' }, col.tasks.length),
                    h('span', { className: 'tbp-col-vert' }, col.title))
                  }
                  const isAppendTarget = dropTarget?.mode === 'append' && dropTarget.colKey === col.key && dropTarget.laneKey === null
                  return h('section', {
                    key: col.key,
                    className: `tbp-col${mobileHidden ? ' is-mobile-hidden' : ''}`,
                    'aria-label': col.title,
                  },
                  h('div', { className: 'tbp-col-head' },
                    renderColIcon(col),
                    h('span', { className: 'tbp-col-title', title: col.title }, col.title),
                    h('span', { className: 'tbp-col-count' }, col.tasks.length),
                    h('div', { className: 'tbp-col-acts' },
                      h('button', {
                        type: 'button',
                        className: 'tbp-icon-btn tbp-col-add',
                        'data-ghost': 'true',
                        title: t('addTaskInCol'),
                        'aria-label': t('addTaskInCol'),
                        onClick: () => openNewTaskForCol(col),
                      }, h(IconPlus, { size: 12 })),
                      renderColumnActions(col))),
                  h('div', {
                    className: 'tbp-col-body',
                    'data-drop': isAppendTarget ? 'append' : undefined,
                    onDragOver: e => handleCellDragOver(e, col.key, null),
                    onDragLeave: e => {
                      if (!e.currentTarget.contains(e.relatedTarget) && isAppendTarget) setDropTarget(null)
                    },
                    onDrop: e => {
                      e.preventDefault()
                      void executeDrop(col, null, 'append', null)
                    },
                  },
                  col.tasks.length === 0
                    ? h('div', { className: 'tbp-col-empty' }, t('emptyColumn'))
                    : col.tasks.map(tk => renderCardNode(tk, col, null))))
                }),
                groupBy === 'stage' ? h('button', {
                  type: 'button',
                  className: 'tbp-add-stage-col',
                  onClick: () => setStageFormState({ stage: null }),
                }, h(IconPlus, { size: 13 }), t('addStage')) : null) : null,
              state && layout === 'board' && lanes ? h('div', { className: 'tbp-swim-wrap' },
                h('div', { className: 'tbp-swim-cols-head' },
                  columns.map(col => {
                    const collapsed = isColCollapsed(col)
                    return h('div', {
                      key: col.key,
                      className: `tbp-swim-col-h${collapsed ? ' is-collapsed' : ''}`,
                      onClick: collapsed ? () => toggleColCollapse(col) : undefined,
                    },
                    renderColIcon(col),
                    !collapsed ? h(React.Fragment, null,
                      h('span', { className: 'tbp-col-title', title: col.title }, col.title),
                      h('span', { className: 'tbp-col-count' }, col.tasks.length),
                      h('button', {
                        type: 'button',
                        className: 'tbp-icon-btn',
                        'data-ghost': 'true',
                        title: t('addTaskInCol'),
                        'aria-label': t('addTaskInCol'),
                        onClick: () => openNewTaskForCol(col),
                      }, h(IconPlus, { size: 12 })),
                      renderColumnActions(col)) : null)
                  }),
                  groupBy === 'stage' ? h('button', {
                    type: 'button',
                    className: 'tbp-add-stage-col',
                    style: { height: 34 },
                    onClick: () => setStageFormState({ stage: null }),
                  }, h(IconPlus, { size: 12 }), t('addStage')) : null),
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
                    h(IconChevron, { size: 12, open: !laneCollapsed }),
                    lane.color ? h('span', { className: 'tbp-dot', style: { background: lane.color } }) : null,
                    lane.priority ? h(PriorityIcon, { priority: lane.priority, size: 13 }) : null,
                    h('span', null, lane.title),
                    h('span', { className: 'tbp-col-count' }, laneTasks.length)),
                    !laneCollapsed ? h('div', { className: 'tbp-lane-row' },
                      columns.map(col => {
                        const colCollapsed = isColCollapsed(col)
                        const cellTasks = col.tasks.filter(lane.match)
                        const isAppendTarget = dropTarget?.mode === 'append' && dropTarget.colKey === col.key && dropTarget.laneKey === lane.key
                        return h('div', {
                          key: `${lane.key}:${col.key}`,
                          className: `tbp-lane-cell${colCollapsed ? ' is-collapsed' : ''}`,
                          'data-drop': isAppendTarget ? 'append' : undefined,
                          onDragOver: e => handleCellDragOver(e, col.key, lane.key),
                          onDragLeave: e => {
                            if (!e.currentTarget.contains(e.relatedTarget) && isAppendTarget) setDropTarget(null)
                          },
                          onDrop: e => {
                            e.preventDefault()
                            void executeDrop(col, lane, 'append', null)
                          },
                        },
                        colCollapsed
                          ? h('span', null, cellTasks.length)
                          : cellTasks.length === 0
                            ? h('div', { className: 'tbp-col-empty' }, t('emptyColumn'))
                            : cellTasks.map(tk => renderCardNode(tk, col, lane.key)))
                      })) : null)
                })) : null,
              state && layout === 'list' ? h('div', { className: 'tbp-list' },
                visibleTasks.length === 0 && columns.every(c => c.tasks.length === 0)
                  ? h('div', { className: 'tbp-empty-state' },
                    h(BoardIcon, { size: 26 }),
                    h('p', { style: { fontWeight: 500, color: 'var(--tbp-t2)' } }, t('emptyBoard')),
                    h('p', { style: { fontSize: 12 } }, t('emptyBoardHint')))
                  : columns.map(col => {
                    const collapsed = collapsedListGroups.has(col.key)
                    return h('section', { key: col.key, className: `tbp-list-group${collapsed ? ' is-collapsed' : ''}` },
                      h('div', { className: 'tbp-list-ghead' },
                        h('button', {
                          type: 'button',
                          className: 'tbp-list-gtoggle',
                          'aria-expanded': !collapsed,
                          onClick: () => setCollapsedListGroups(prev => {
                            const next = new Set(prev)
                            if (next.has(col.key)) next.delete(col.key)
                            else next.add(col.key)
                            return next
                          }),
                        },
                        h(IconChevron, { size: 12, open: !collapsed }),
                        renderColIcon(col),
                        h('span', { style: { overflow: 'hidden', textOverflow: 'ellipsis' } }, col.title),
                        h('span', { className: 'tbp-col-count' }, col.tasks.length)),
                        h('button', {
                          type: 'button',
                          className: 'tbp-icon-btn',
                          'data-ghost': 'true',
                          title: t('addTaskInCol'),
                          'aria-label': t('addTaskInCol'),
                          onClick: () => openNewTaskForCol(col),
                        }, h(IconPlus, { size: 12 }))),
                      !collapsed ? h('div', { className: 'tbp-list-rows' },
                        col.tasks.length === 0
                          ? h('div', { className: 'tbp-col-empty' }, t('emptyColumn'))
                          : col.tasks.map(tk => {
                            const st = stageById.get(tk.statusId)
                            const proj = projectById.get(tk.projectId)
                            const lbls = tk.labelIds.map(id => labelById.get(id)).filter(Boolean)
                            const subCounts = subtasksCount.get(tk.id) ?? { total: 0, done: 0 }
                            const rt = getTaskRuntime(tk, runtime)
                            const dTone = dueTone(tk.dueAt, st ? isClosedCategory(st.category) : false)
                            const pStages = projectStagesCache.get(tk.projectId) ?? []
                            const hasSessions = tk.sessionIds.length > 0
                            return h('div', {
                              key: `${col.key}:${tk.id}`,
                              className: `tbp-list-row${selectedTaskId === tk.id ? ' is-selected' : ''}${focusedTaskId === tk.id ? ' is-focused' : ''}`,
                              role: 'button',
                              tabIndex: focusedTaskId === tk.id ? 0 : -1,
                              onClick: () => { setFocusedTaskId(tk.id); store.selectTask(tk.id) },
                            },
                            h(InlineMenu, {
                              ariaLabel: t('propStage'),
                              items: pStages.map(s => ({
                                key: s.id,
                                label: s.name,
                                active: s.id === tk.statusId,
                                icon: h(StageIcon, { category: s.category, color: s.color, size: 13 }),
                                onSelect: () => handleChangeStage(tk, s.id),
                              })),
                              trigger: ({ toggle }) => h('button', {
                                type: 'button',
                                className: 'tbp-inline-trigger',
                                title: st?.name ?? t('propStage'),
                                'aria-label': st?.name ?? t('propStage'),
                                onClick: toggle,
                              }, h(StageIcon, { category: st?.category ?? 'unstarted', color: st?.color, size: 13 })),
                            }),
                            h('span', { className: 'tbp-card-id' }, `${proj?.key ?? 'TASK'}-${tk.number}`),
                            h('span', { className: 'tbp-list-title', title: tk.title }, tk.title),
                            h('div', { className: 'tbp-list-end' },
                              lbls.slice(0, 3).map(lbl => h('span', {
                                key: lbl.id,
                                className: 'tbp-label-pill',
                                style: { '--lbl-c': lbl.color },
                              }, h('span', { className: 'tbp-label-dot' }), lbl.name)),
                              subCounts.total > 0 ? h('span', {
                                className: 'tbp-meta-item',
                                'data-tone': subCounts.done === subCounts.total ? 'ok' : undefined,
                              }, h(IconSubtasks, { size: 11 }), `${subCounts.done}/${subCounts.total}`) : null,
                              h(InlineMenu, {
                                align: 'right',
                                ariaLabel: t('propPriority'),
                                items: PRIORITY_ORDER.map(p => ({
                                  key: p,
                                  label: t(`prio_${p}`),
                                  active: p === tk.priority,
                                  icon: h(PriorityIcon, { priority: p, size: 12 }),
                                  onSelect: () => handleChangePriority(tk, p),
                                })),
                                trigger: ({ toggle }) => h('button', {
                                  type: 'button',
                                  className: 'tbp-inline-trigger',
                                  title: t(`prio_${tk.priority}`),
                                  'aria-label': t(`prio_${tk.priority}`),
                                  onClick: toggle,
                                }, h(PriorityIcon, { priority: tk.priority, size: 12 })),
                              }),
                              tk.dueAt ? h('span', {
                                className: 'tbp-meta-item',
                                'data-tone': dTone ?? undefined,
                              }, h(IconCalendar, { size: 11 }), tk.dueAt) : null,
                              h(RuntimeBadge, { rt }),
                              h('button', {
                                type: 'button',
                                className: 'tbp-inline-trigger tbp-quick-chat',
                                title: hasSessions ? t('openChat') : t('startChat'),
                                'aria-label': hasSessions ? t('openChat') : t('startChat'),
                                onClick: e => { e.stopPropagation(); handleQuickChat(tk) },
                              }, h(IconPlay, { size: 11 }))))
                          })) : null)
                  })) : null),
            selectedTask && state ? h(TaskDetailDrawer, {
              task: selectedTask,
              state,
              runtime,
              capabilities,
              tasksById,
              onClose: () => store.selectTask(null),
              onSelectTask: id => { setFocusedTaskId(id); store.selectTask(id) },
              onStartSession: handleStartSession,
              onOpenSession: handleOpenSession,
              showToast,
            }) : null),
          h('div', { className: 'tbp-footer-hint' },
            h('span', null, t('shortcutsHint')),
            state ? h('span', null, tf('tasksCount', { n: visibleTasks.length })) : null),
          newTaskInitial && state ? h(NewTaskModal, {
            state,
            initial: newTaskInitial,
            onClose: () => setNewTaskInitial(null),
            onCreated: id => { if (id) setFocusedTaskId(id) },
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
            onClose: () => setPalette(null),
            onMutate: runMutate,
            showToast,
          }) : null,
          toast ? h('div', { className: 'tbp-toast', role: toast.tone === 'error' ? 'alert' : 'status' }, toast.text) : null)
      }

      return {
        BoardPage,
        dispose() {
          disposeEn?.()
          disposeZh?.()
          ownStyle?.remove()
          ownStyle = null
          if (styleRef && styleRef.page) styleRef.page = null
        },
      }
    }

    return { createBoardPage }
  },
})
