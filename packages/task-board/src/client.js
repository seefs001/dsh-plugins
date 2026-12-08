window.__ModuleLoader__.load({
  id: 'dsh-task-board',
  factory(require) {
    const React = require('react')
    const {
      Button, Checkbox, DisclosureRow, HoverCard, HoverCardGroup, Input, Menu, Modal, SegmentedTabs, Switch, TextShimmer, Tooltip,
      IconChevronDownOutlineRegular, IconCloseOutlineRegular, IconEditOutlineRegular,
      IconEllipsisOutlineRegular, IconInspectOutlineRegular, IconLinkOutlineRegular, IconPlusOutlineRegular,
      IconRightUpOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'task-board'
    const PANEL_ID = 'task-board'
    const CONV_SLOT = 'task-board/conversation'
    const PANEL_FOLD_LIMIT = 5
    const MUTED_DOT = 'var(--dsw-alias-label-tertiary)'
    const STAGE_CATS = ['unstarted', 'started', 'completed', 'cancelled']
    const PRIORITIES = ['none', 'low', 'medium', 'high', 'urgent']
    const PRIO_DISPLAY = ['urgent', 'high', 'medium', 'low', 'none']

    const EN = {
      panel: 'Task Board',
      loading: 'Loading…',
      loadFailed: 'Could not load Task Board',
      attn: '{n} tasks need attention',
      attnReady: '{n} tasks ready for review',
      attnBoth: '{a} need attention · {r} ready',
      tvRead: 'Task Board',
      tvWrite: 'Task Board write',
      tvRunning: 'Running',
      tvError: 'Error',
      tvStopped: 'Stopped',
      tvInspect: 'Inspect',
      tvIn: 'IN',
      tvOut: 'OUT',
      tvTasks: '{n} tasks',
      tvNew: '{n} created',
      tvUpd: '{n} updated',
      tvPrj: '{n} projects',
      stage: 'Stage',
      priority: 'Priority',
      p_none: 'No priority',
      p_low: 'Low',
      p_medium: 'Medium',
      p_high: 'High',
      p_urgent: 'Urgent',
      subtasks: 'Subtasks',
      openBoard: 'Open on Board',
      unlink: 'Unlink',
      bindChat: 'Bind',
      bindReplaceTip: 'Replace {id} with this task',
      mentioned: 'Mentioned',
      showMore: 'Show {n} more',
      showLess: 'Show less',
      foldName: '{label} {group}',
      linkOrNew: 'Link or create task…',
      newPh: 'New task title…',
      create: 'Create',
      saving: 'Saving…',
      cancel: 'Cancel',
      reload: 'Reload',
      linkEx: 'Link existing task',
      moreActs: 'Task actions',
      cnt: '{n} tasks',
      cnt1: '1 task',
      toBoard: 'To Board',
      toBoardTip: 'Create task or save note on Task Board',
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
      bindThis: 'Bind to this chat',
      bindReplaceHint: 'Currently bound to {id}; binding replaces it.',
      noTasks: 'No tasks yet.',
      saveNote: 'Save note',
      reqTitle: 'Title is required.',
      reqNote: 'Note is required.',
      reqTask: 'Select a task.',
      cmdBoard: 'Open Task Board',
      cmdTask: 'Task',
      cmdTaskD: 'Link, open, or create a task',
      cmdPh: 'Search tasks…',
      cmdEmpty: 'No tasks yet.',
      cmdNone: 'No matching tasks.',
      cmdNew: '+ New task',
      cmdNewD: 'Create task for this chat',
      cmdOpenBound: 'Open {id} on Board',
      cmdOpenBoundD: 'Jump to the bound task',
      cmdUnlinkBound: 'Unlink {id}',
      cmdUnlinkBoundD: 'Remove binding from this chat',
      gAct: 'Actions',
      gTasks: 'Open tasks',
      gClosed: 'Closed tasks',
      hashTitle: 'Tasks',
      hashAria: 'Hash references',
      setTitle: 'Task Board',
      setDesc: 'Configure automatic board behavior across DSH conversations.',
      setAutoReview: 'Auto-move In Progress task to Review on turn end',
      setAutoReviewHint: 'When a linked chat finishes a turn without errors, moves bound open tasks currently in the first In Progress stage to Review.',
      setOpenBoard: 'Open Task Board',
      setSaved: 'Saved',
      err_version_conflict: 'Updated elsewhere (version conflict). Reload and try again.',
      err_duplicate_project_key: 'Project key already exists.',
      err_duplicate_project_cwd: 'Another project already tracks this directory.',
      err_duplicate_stage: 'A stage with this name already exists.',
      err_duplicate_label: 'A label with this name already exists.',
      err_max_projects: 'Project limit reached.',
      err_max_stages: 'Stage limit reached.',
      err_max_labels: 'Label limit reached.',
      err_max_active_tasks: 'Active task limit reached.',
      err_invalid_due_date: 'Due date must use YYYY-MM-DD format.',
      err_invalid_project_key: 'Project key must be 2 to 12 uppercase letters, digits, or underscores starting with a letter.',
      err_stage_not_in_project: 'Selected stage does not belong to this project.',
      err_cross_project_parent: 'Parent task must belong to the same project.',
      err_invalid_parent: 'Cannot nest a task under itself or its descendant.',
      err_last_stage: 'Cannot delete the last stage.',
      err_last_project: 'Cannot delete the last project.',
      err_stage_has_tasks: 'Select a target stage to migrate existing tasks first.',
      err_project_has_tasks: 'Select a target project to migrate existing tasks first.',
      err_not_found: 'Target item no longer exists.',
      err_worktree_error: 'Could not create Git worktree.',
      err_max_links: 'Linked resource limit reached.',
      err_invalid_link_kind: 'Unsupported resource type.',
      err_invalid_link_ref: 'Resource path or ID is required.',
      err_forbidden_path: 'File path is outside the allowed workspace.',
    }

    const ZH = {
      panel: '任务看板',
      loading: '正在加载…',
      loadFailed: '加载任务看板失败',
      attn: '{n} 个任务待处理',
      attnReady: '{n} 个任务已就绪待查看',
      attnBoth: '{a} 个待处理 · {r} 个已就绪',
      tvRead: '任务看板',
      tvWrite: '任务看板写入',
      tvRunning: '运行中',
      tvError: '出错',
      tvStopped: '已中止',
      tvInspect: '查看',
      tvIn: '输入',
      tvOut: '输出',
      tvTasks: '{n} 个任务',
      tvNew: '新建 {n} 个',
      tvUpd: '更新 {n} 个',
      tvPrj: '{n} 个项目',
      stage: '阶段',
      priority: '优先级',
      p_none: '无优先级',
      p_low: '低',
      p_medium: '中',
      p_high: '高',
      p_urgent: '紧急',
      subtasks: '子任务',
      openBoard: '看板打开',
      unlink: '取消关联',
      bindChat: '绑定',
      bindReplaceTip: '替换当前绑定 {id}',
      mentioned: '提及任务',
      showMore: '展开其余 {n} 项',
      showLess: '收起',
      foldName: '{group}：{label}',
      linkOrNew: '关联或新建任务…',
      newPh: '输入新任务标题…',
      create: '创建',
      saving: '保存中…',
      cancel: '取消',
      reload: '刷新',
      linkEx: '关联已有任务',
      moreActs: '任务操作',
      cnt: '{n} 个任务',
      cnt1: '1 个任务',
      toBoard: '转到看板',
      toBoardTip: '创建任务或保存为任务笔记',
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
      bindThis: '绑定当前对话',
      bindReplaceHint: '当前已绑定 {id}，勾选将替换为新任务。',
      noTasks: '暂无任务。',
      saveNote: '保存笔记',
      reqTitle: '请输入标题。',
      reqNote: '请输入笔记。',
      reqTask: '请选择任务。',
      cmdBoard: '打开任务看板',
      cmdTask: '任务',
      cmdTaskD: '关联、打开或新建任务',
      cmdPh: '搜索任务…',
      cmdEmpty: '暂无任务。',
      cmdNone: '无匹配任务。',
      cmdNew: '+ 新建任务',
      cmdNewD: '新建并关联当前对话',
      cmdOpenBound: '在看板打开 {id}',
      cmdOpenBoundD: '跳转到当前已绑定的任务',
      cmdUnlinkBound: '取消关联 {id}',
      cmdUnlinkBoundD: '解除当前对话的任务绑定',
      gAct: '操作',
      gTasks: '开放任务',
      gClosed: '已关闭任务',
      hashTitle: '任务',
      hashAria: '任务与引用菜单',
      setTitle: '任务看板',
      setDesc: '配置任务看板与对话的联动行为。',
      setAutoReview: 'Agent 回合结束时自动移入 Review',
      setAutoReviewHint: '关联对话正常结束且无错误时，自动将处于首个进行中（In Progress）阶段的开放任务移入 Review。',
      setOpenBoard: '打开任务看板',
      setSaved: '已保存',
      err_version_conflict: '该内容已在别处更新（版本冲突），请刷新后重试。',
      err_duplicate_project_key: '项目代号已存在。',
      err_duplicate_project_cwd: '已有项目关联了该工作目录。',
      err_duplicate_stage: '同名阶段已存在。',
      err_duplicate_label: '同名标签已存在。',
      err_max_projects: '项目数量已达上限。',
      err_max_stages: '阶段数量已达上限。',
      err_max_labels: '标签数量已达上限。',
      err_max_active_tasks: '开放任务数量已达上限。',
      err_invalid_due_date: '截止日期须使用 YYYY-MM-DD 格式。',
      err_invalid_project_key: '项目代号须为 2 到 12 位以字母开头的大写字母、数字或下划线。',
      err_stage_not_in_project: '所选阶段不属于该项目。',
      err_cross_project_parent: '父任务须属于同一项目。',
      err_invalid_parent: '不能将任务设为自身或其子任务的父级。',
      err_last_stage: '无法删除最后一个阶段。',
      err_last_project: '无法删除最后一个项目。',
      err_stage_has_tasks: '请先选择迁移目标阶段再删除。',
      err_project_has_tasks: '请先选择迁移目标项目再删除。',
      err_not_found: '目标项已不存在。',
      err_worktree_error: '创建 Git Worktree 失败。',
      err_max_links: '关联文档/画布数量已达上限。',
      err_invalid_link_kind: '不支持的资源类型。',
      err_invalid_link_ref: '请输入有效的资源路径或 ID。',
      err_forbidden_path: '文件路径超出工作区允许范围。',
    }


    const IconBoard = ({ size = 16 }) => h('svg', {
      width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.1, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
    },
    h('rect', { x: 2, y: 2.5, width: 12, height: 11, rx: 2 }),
    h('path', { d: 'M5.25 5.25v5.5M8 5.25v3.5M10.75 5.25v5.5' }))

    const isClosed = cat => cat === 'completed' || cat === 'cancelled'
    const isComposingEvent = e => Boolean(e?.isComposing || e?.nativeEvent?.isComposing || e?.keyCode === 229)
    const errMsg = e => (e instanceof Error ? e.message : String(e))
    const formatOpError = (err, tr) => {
      const code = err?.code
      if (typeof code === 'string' && code) {
        const key = `err_${code}`
        const localized = tr(key)
        if (localized && localized !== key) return localized
      }
      return errMsg(err)
    }
    const taskIdent = (state, tk) => (!tk ? '' : tk.identifier || `${state?.projects?.find(p => p.id === tk.projectId)?.key ?? 'TASK'}-${tk.number ?? 0}`)
    const stagesFor = (state, pid) => {
      const all = state?.stages ?? []
      const own = pid ? all.filter(s => s.projectId === pid) : []
      return (own.length ? own : all.filter(s => s.projectId === null)).toSorted((a, b) =>
        (STAGE_CATS.indexOf(a.category) - STAGE_CATS.indexOf(b.category)) || (a.position - b.position) || a.id.localeCompare(b.id))
    }
    const openTasksOf = state => {
      if (!state) return []
      const byId = new Map(state.stages.map(s => [s.id, s]))
      return state.tasks.filter(tk => !isClosed(byId.get(tk.statusId)?.category)).toSorted((a, b) => (b.updatedAt - a.updatedAt) || (a.position - b.position))
    }
    const closedTasksOf = state => {
      if (!state) return []
      const byId = new Map(state.stages.map(s => [s.id, s]))
      return state.tasks.filter(tk => isClosed(byId.get(tk.statusId)?.category)).toSorted((a, b) => (b.updatedAt - a.updatedAt) || (a.position - b.position))
    }
    const prioritizeForCwd = (state, list, cwd) => {
      if (!cwd || !state?.projects?.length) return list
      const prj = state.projects.find(p => p.cwd === cwd) ?? state.projects.find(p => p.cwd && cwd.startsWith(`${p.cwd}/`))
      if (!prj) return list
      return [...list.filter(tk => tk.projectId === prj.id), ...list.filter(tk => tk.projectId !== prj.id)]
    }
    const resolveSession = (snap, sid) => {
      const state = snap.state
      const sctx = sid ? snap.sessionContexts?.[sid] : null
      const tasks = state?.tasks ?? []
      const aid = state
        ? (sid ? (state.sessionLinks?.[sid]?.activeTaskId ?? null) : null)
        : (sctx?.activeTaskId ?? sctx?.activeTask?.id ?? null)
      const activeTask = aid ? (tasks.find(tk => tk.id === aid) ?? (sctx?.activeTask?.id === aid ? sctx.activeTask : null)) : null
      const seen = new Set(activeTask ? [activeTask.id] : [])
      const mentionedTasks = []
      for (const id of Array.isArray(sctx?.mentionedTaskIds) ? sctx.mentionedTaskIds : []) {
        if (!id || seen.has(id)) continue
        seen.add(id)
        const hit = tasks.find(tk => tk.id === id)
        if (hit) mentionedTasks.push(hit)
      }
      return { activeTask, mentionedTasks }
    }
    const countAttnBreakdown = snap => {
      const state = snap.state
      if (!state) return { total: 0, attention: 0, ready: 0 }
      const stageById = new Map((state.stages ?? []).map(s => [s.id, s]))
      let attention = 0
      let ready = 0
      for (const tk of state.tasks ?? []) {
        if (isClosed(stageById.get(tk.statusId)?.category)) continue
        let hasAttn = false
        let hasReady = false
        for (const sid of tk.sessionIds ?? []) {
          const st = snap.runtime?.[sid]?.state
          if (st === 'needs_attention') hasAttn = true
          else if (st === 'ready') hasReady = true
        }
        if (hasAttn) attention += 1
        else if (hasReady) ready += 1
      }
      return { total: attention + ready, attention, ready }
    }
    const countAttn = snap => countAttnBreakdown(snap).total
    const shallowEq = (a, b) => Object.is(a, b) || (Boolean(a && b) && typeof a === 'object' && typeof b === 'object' && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => Object.is(a[k], b[k])))

    function hashMenuBus() {
      if (typeof window === 'undefined') return null
      if (!window.__DSH_HASH_MENU__) {
        const sources = new Map()
        const listeners = new Set()
        const hosts = new Set()
        let rev = 0
        const emit = () => { rev += 1; listeners.forEach(fn => fn()) }
        window.__DSH_HASH_MENU__ = {
          version: 2,
          register(src) {
            sources.set(src.id, src); emit()
            return () => { if (sources.get(src.id) === src) { sources.delete(src.id); emit() } }
          },
          registerHost(id) { hosts.add(id); emit(); return () => { hosts.delete(id); emit() } },
          isActiveHost: id => hosts.values().next().value === id,
          listSources: () => [...sources.values()].toSorted((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.id.localeCompare(b.id)),
          subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
          getSnapshot: () => rev,
        }
      }
      return window.__DSH_HASH_MENU__
    }

    function detectHash(card) {
      const sel = typeof window !== 'undefined' ? window.getSelection?.() : null
      if (!card || !sel || sel.rangeCount === 0 || !sel.isCollapsed || sel.anchorOffset <= 0) return null
      const node = sel.anchorNode
      if (!node || node.nodeType !== 3) return null
      const text = node.textContent ?? ''
      if (!text.includes('#') || !card.contains(node)) return null
      const m = /(^|\s)#([^\s#]*)$/u.exec(text.slice(0, sel.anchorOffset))
      if (!m || /^\d/u.test(m[2])) return null
      return { query: m[2], length: m[2].length + 1 }
    }

    function useSlice(store, sel, eq = Object.is) {
      const ref = React.useRef({ h: false, s: null, v: undefined })
      return React.useSyncExternalStore(store.subscribe, () => {
        const s = store.getSnapshot()
        const c = ref.current
        if (c.h && c.s === s) return c.v
        const v = sel(s)
        if (c.h && eq(c.v, v)) { c.s = s; return c.v }
        c.h = true; c.s = s; c.v = v
        return v
      })
    }

    function createBoardStore(ctx) {
      let snap = { loaded: false, loading: false, error: null, rev: 0, state: null, runtime: {}, capabilities: {}, selectedTaskId: null, sessionContexts: {} }
      const listeners = new Set()
      let channel = null
      let lastAt = 0
      let dirty = false
      let reqSeq = 0
      let inFlight = null
      let inFlightKey = ''
      let activeSessionId = ''
      let refreshTimer = null
      let disposed = false

      const emit = next => { snap = next; for (const fn of listeners) fn() }
      const getFetch = () => (typeof fetch === 'function' ? fetch : (ctx.get?.('fetch') ?? globalThis.fetch))
      const broadcast = rev => {
        if (channel && typeof BroadcastChannel === 'function') {
          try { BroadcastChannel.prototype.postMessage.call(channel, { type: 'sync', rev }) } catch {}
        }
      }

      const applyJson = (json, sid) => {
        if (!json || typeof json !== 'object') return
        const nextState = !json.unchanged && json.state ? json.state : snap.state
        let nextCtx = snap.sessionContexts
        const csid = sid || json.sessionContext?.sessionId || ''
        if (csid && json.sessionContext !== undefined) {
          const merged = { ...snap.sessionContexts, [csid]: json.sessionContext }
          const keys = Object.keys(merged)
          nextCtx = keys.length <= 64 ? merged : Object.fromEntries(keys.slice(-64).map(k => [k, merged[k]]))
        } else if (csid && nextState?.sessionLinks && snap.sessionContexts[csid]) {
          nextCtx = {
            ...snap.sessionContexts,
            [csid]: { ...snap.sessionContexts[csid], activeTaskId: nextState.sessionLinks[csid]?.activeTaskId ?? null },
          }
        }
        emit({
          ...snap,
          loaded: true,
          loading: false,
          error: null,
          rev: typeof json.rev === 'number' ? json.rev : (nextState?.rev ?? snap.rev),
          state: nextState,
          runtime: json.runtime && typeof json.runtime === 'object' ? json.runtime : snap.runtime,
          capabilities: json.capabilities && typeof json.capabilities === 'object' ? json.capabilities : snap.capabilities,
          sessionContexts: nextCtx,
        })
      }

      async function post(url, body) {
        const fn = getFetch()
        if (typeof fn !== 'function') throw new Error('fetch unavailable')
        const res = await fn(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}) })
        const json = await res.json().catch(() => null)
        if (!res.ok || json?.ok === false) {
          const error = new Error(json?.message || json?.error || `HTTP ${res.status}`)
          error.status = res.status
          error.code = json?.code
          throw error
        }
        return json
      }

      async function refresh({ force = false, sessionId = '' } = {}) {
        const fn = getFetch()
        if (typeof fn !== 'function') return snap
        const targetSid = sessionId || activeSessionId
        const key = `${force ? 1 : 0}:${targetSid}`
        if (inFlight && inFlightKey === key && !force) return inFlight
        const seq = ++reqSeq
        lastAt = Date.now()
        dirty = false
        if (!snap.loading) emit({ ...snap, loading: true })
        const p = new URLSearchParams()
        if (!force && snap.rev > 0 && snap.state) p.set('sinceRev', String(snap.rev))
        if (targetSid) p.set('sessionId', targetSid)
        const qs = p.toString()
        const run = (async () => {
          try {
            const res = await fn(qs ? `task-board/state?${qs}` : 'task-board/state', { cache: 'no-store' })
            const json = await res.json().catch(() => null)
            if (!res.ok || json?.ok === false) {
              const error = new Error(json?.message || json?.error || `HTTP ${res.status}`)
              error.status = res.status
              error.code = json?.code
              throw error
            }
            if (!disposed && seq >= reqSeq) applyJson(json, targetSid)
            return json
          } catch (err) {
            if (!disposed && seq >= reqSeq) emit({ ...snap, loading: false, error: errMsg(err) })
            return null
          } finally {
            if (inFlight === run) { inFlight = null; inFlightKey = '' }
          }
        })()
        inFlight = run
        inFlightKey = key
        return run
      }

      function scheduleRefresh(sessionId = '') {
        if (disposed) return
        if (refreshTimer) clearTimeout(refreshTimer)
        refreshTimer = setTimeout(() => {
          refreshTimer = null
          if (!disposed) void refresh({ force: true, sessionId })
        }, 220)
      }

      async function operate(op) {
        const json = await post('task-board/op', op)
        reqSeq += 1
        applyJson(json, op?.sessionId ?? '')
        broadcast(snap.rev)
        return json
      }

      async function ackRuntime(sessionId) {
        if (!sessionId) return null
        try {
          const json = await post('task-board/ack', { sessionId })
          if (json?.runtime && typeof json.runtime === 'object') emit({ ...snap, runtime: { ...snap.runtime, ...json.runtime } })
          else if (snap.runtime?.[sessionId]?.state === 'ready') emit({ ...snap, runtime: { ...snap.runtime, [sessionId]: { ...snap.runtime[sessionId], state: 'idle' } } })
          return json
        } catch { return null }
      }

      async function fetchMessageText(sessionId, messageId) {
        const fn = getFetch()
        if (typeof fn !== 'function' || !sessionId || !messageId) return ''
        try {
          const qs = new URLSearchParams({ sessionId, messageId }).toString()
          const res = await fn(`task-board/message?${qs}`, { cache: 'no-store' })
          const json = await res.json().catch(() => null)
          return res.ok && json?.ok && typeof json.text === 'string' ? json.text : ''
        } catch { return '' }
      }

      function setActiveSession(sessionId) {
        if (!sessionId) return
        const changed = activeSessionId !== sessionId
        activeSessionId = sessionId
        if (!snap.loaded || changed || !snap.sessionContexts?.[sessionId]) {
          void refresh({ sessionId })
        }
        const rt = snap.runtime?.[sessionId]
        if (rt && (rt.state === 'ready' || (rt.state === 'needs_attention' && rt.reason === 'error')) && !(typeof document !== 'undefined' && document.hidden)) {
          void ackRuntime(sessionId)
        }
      }

      function openSession(sessionId) {
        if (!sessionId) return
        activeSessionId = sessionId
        ctx.get('uiWorkspace')?.openSession?.(sessionId)
        void ackRuntime(sessionId)
      }

      async function startSession(payload) {
        const { stayOnBoard, ...reqBody } = payload ?? {}
        const json = await post('task-board/start-session', reqBody)
        reqSeq += 1
        applyJson(json, json?.sessionId ?? '')
        broadcast(snap.rev)
        if (json?.sessionId) {
          const sessions = ctx.get('sessions')
          void Promise.resolve(sessions?.refresh?.())
            .then(() => sessions?.refreshProjections?.(json.sessionId))
            .catch(() => {})
          if (!stayOnBoard) openSession(json.sessionId)
        }
        return json
      }

      function selectTask(taskId) {
        const nextId = taskId ?? null
        if (snap.selectedTaskId !== nextId) emit({ ...snap, selectedTaskId: nextId })
      }

      function openBoard(taskId) {
        if (taskId) selectTask(taskId)
        ctx.get('layout')?.selectPanel?.(PANEL_ID)
      }

      const onMsg = ev => {
        if (disposed || ev?.data?.type !== 'sync' || (typeof ev.data.rev === 'number' && ev.data.rev === snap.rev)) return
        if (typeof document !== 'undefined' && document.hidden) { dirty = true; return }
        void refresh({ force: true, sessionId: activeSessionId })
      }
      if (typeof BroadcastChannel === 'function') {
        try { channel = new BroadcastChannel('dsh-task-board'); channel.addEventListener?.('message', onMsg) } catch { channel = null }
      }

      const onWake = () => {
        if (disposed || (typeof document !== 'undefined' && document.hidden) || (!snap.loaded && listeners.size === 0)) return
        if (!dirty && Date.now() - lastAt < 2000) return
        void refresh({ force: dirty, sessionId: activeSessionId })
      }
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('focus', onWake)
      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') document.addEventListener('visibilitychange', onWake)

      return {
        getSnapshot: () => snap,
        subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn) } },
        refresh, scheduleRefresh, operate, startSession, ackRuntime, fetchMessageText, setActiveSession, selectTask, openBoard, openSession,
        dispose() {
          disposed = true
          if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null }
          listeners.clear()
          if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') window.removeEventListener('focus', onWake)
          if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') document.removeEventListener('visibilitychange', onWake)
          try { channel?.removeEventListener?.('message', onMsg); channel?.close?.() } catch {}
          channel = null
        },
      }
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.models'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'en', EN), 'task-board: en')
        ctx.effect(() => ctx.locale.register(NS, 'zh', ZH), 'task-board: zh')
        const t = ctx.locale.bind(NS)
        const tf = (tr, key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), tr(key))
        const cleanups = []
        const store = createBoardStore(ctx)
        cleanups.push(() => store.dispose())
        const syncedCalls = new Set()

        let modalState = null
        const modalSubs = new Set()
        const subModal = fn => { modalSubs.add(fn); return () => { modalSubs.delete(fn) } }
        const setModal = next => { modalState = next; for (const fn of modalSubs) fn() }

        ctx.effect(() => () => {
          modalSubs.clear()
          syncedCalls.clear()
          while (cleanups.length) cleanups.pop()?.()
        }, 'task-board: cleanup')

        const sessionEntryOf = sid => {
          if (!sid) return null
          try {
            const sessions = ctx.get('sessions')
            const byId = sessions?.list?.getSnapshot?.()?.byId
            if (byId && Object.hasOwn(byId, sid)) return byId[sid]
            return sessions?.get?.(sid) ?? null
          } catch { return null }
        }
        const cwdOf = sid => {
          const entry = sessionEntryOf(sid)
          const raw = entry?.cwd || store.getSnapshot().sessionContexts?.[sid]?.cwd || ''
          return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined
        }
        const sessionTitleOf = sid => {
          const entry = sessionEntryOf(sid)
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

        const field = (lbl, child, id) => h('div', { className: 'tbc-c tbc-fl' },
          id ? h('label', { className: 'tbc-fl-lbl', htmlFor: id }, lbl) : h('span', { className: 'tbc-fl-lbl' }, lbl),
          child)
        function SelectField({ id, value, options, onChange, disabled = false, placeholder = '', ariaLabel, align = 'start' }) {
          const [open, setOpen] = React.useState(false)
          const ref = React.useRef(null)
          const cur = value ?? ''
          const shown = open && !disabled
          const hit = options.find(o => (o.value ?? '') === cur) ?? null
          return h(Menu, {
            open: shown,
            onClose: () => setOpen(false),
            portal: true,
            dense: true,
            autoFocus: true,
            minWidthFromAnchor: true,
            align,
            className: 'tbc-sel-menu',
            selectedId: `o:${cur}`,
            anchor: h('button', {
              ref, id, type: 'button', className: 'tbc-sel-trigger', disabled,
              'aria-label': ariaLabel, 'aria-haspopup': 'menu', 'aria-expanded': shown,
              onClick: e => { e.stopPropagation(); if (!disabled) setOpen(v => !v) },
            },
            h('span', { className: 'tbc-sel-val' },
              hit?.icon ?? null,
              h('span', { className: 'tbc-sel-text' }, hit ? hit.label : placeholder)),
            h(IconChevronDownOutlineRegular, { size: 12, className: 'tbc-sel-chev' })),
            items: options.map(o => ({ id: `o:${o.value ?? ''}`, label: o.label, icon: o.icon, disabled: Boolean(o.disabled) })),
            onSelect: itemId => {
              setOpen(false)
              ref.current?.focus({ preventScroll: true })
              const next = itemId.startsWith('o:') ? itemId.slice(2) : itemId
              if (next !== cur) onChange(next)
            },
          })
        }
        const wrapTip = (label, child, side = 'bottom') => (Tooltip
          ? h(Tooltip, { label, side, portal: true, delayMs: 400 }, child)
          : child)

        function BoardToolRow({ toolName, phase, block, inspect, sessionId, useDisclosure, t: stT }) {
          const tr = stT ?? t
          const { expanded, toggle } = useDisclosure()
          const settled = phase === 'result' && block && 'kind' in block
          const call = settled ? block.call : block
          let args = {}
          try { const p = JSON.parse(call?.argsRaw ?? '{}'); if (p && typeof p === 'object' && !Array.isArray(p)) args = p } catch {}
          const text = settled && Array.isArray(block.content) ? block.content.filter(i => i.type === 'text').map(i => i.text).join('\n') : ''
          let payload = null
          if (text) { try { payload = JSON.parse(text) } catch {} }
          const action = typeof args.action === 'string' ? args.action : block?.args?.text?.('action') ?? ''
          const st = phase === 'preparing' ? 'preparing' : !settled ? 'running' : block.error?.code === 'interrupted' ? 'stopped' : (block.isError || payload?.ok === false) ? 'error' : 'ok'
          const write = toolName === 'board_write'

          React.useEffect(() => {
            if (!write || st !== 'ok') return
            const cid = call?.id || `${action}:${payload?.rev ?? ''}`
            if (syncedCalls.has(cid)) return
            syncedCalls.add(cid)
            if (syncedCalls.size > 120) {
              const first = syncedCalls.values().next().value
              if (first !== undefined) syncedCalls.delete(first)
            }
            store.scheduleRefresh(sessionId ?? '')
          }, [write, st, call?.id, action, payload?.rev, sessionId])

          let detail = st === 'stopped' ? tr('tvStopped') : st === 'error' ? (payload?.message || payload?.error || text.split('\n')[0] || '') : ''
          if (!detail && st !== 'stopped' && st !== 'error') {
            const parts = []
            const target = payload?.identifier || payload?.activeTask?.identifier || args.taskId || args.task || args.id || args.title || args.project || args.query
            if (typeof target === 'string' && target) parts.push(target)
            if (payload && typeof payload === 'object') {
              if (typeof payload.total === 'number') parts.push(tf(tr, 'tvTasks', { n: payload.total }))
              else if (Array.isArray(payload.tasks)) parts.push(tf(tr, 'tvTasks', { n: payload.tasks.length }))
              else if (Array.isArray(payload.created)) parts.push(tf(tr, 'tvNew', { n: payload.created.length }))
              else if (Array.isArray(payload.updated)) parts.push(tf(tr, 'tvUpd', { n: payload.updated.length }))
              else if (Array.isArray(payload.projects)) parts.push(tf(tr, 'tvPrj', { n: payload.projects.length }))
              else if (typeof payload.stage?.name === 'string') parts.push(payload.stage.name)
              else if (typeof payload.task?.title === 'string' && !parts.includes(payload.task.title)) parts.push(payload.task.title)
            }
            detail = parts.join(' · ')
          }
          const summary = st === 'error' || st === 'stopped' ? detail : [action, detail].filter(Boolean).join(' · ')
          const inText = Object.keys(args).length ? JSON.stringify(args, null, 2) : ''
          const outText = payload !== null ? JSON.stringify(payload, null, 2) : text
          const taskRefs = []
          if (payload && typeof payload === 'object') {
            if (payload.task?.id && payload.identifier) taskRefs.push({ id: payload.task.id, label: `${payload.identifier} · ${payload.task.title ?? ''}` })
            else if (payload.activeTask?.id && payload.activeTask?.identifier) taskRefs.push({ id: payload.activeTask.id, label: `${payload.activeTask.identifier} · ${payload.activeTask.title ?? ''}` })
            for (const list of [payload.tasks, payload.created, payload.updated]) {
              if (!Array.isArray(list)) continue
              for (const item of list.slice(0, 6)) {
                if (item?.id && item?.identifier) taskRefs.push({ id: item.id, label: item.title ? `${item.identifier} · ${item.title}` : item.identifier })
              }
            }
          }
          const expandable = st !== 'preparing' && Boolean(inText || outText)
          const open = expanded && expandable
          const srStatus = st === 'running' || st === 'preparing' ? tr('tvRunning') : st === 'error' ? tr('tvError') : st === 'stopped' ? tr('tvStopped') : ''
          return h('div', { className: 'tbc-c', 'data-inspect-scope': '', 'data-tool': toolName, 'data-state': st },
            srStatus ? h('span', { className: 'tbc-sr' }, srStatus) : null,
            h(DisclosureRow, {
              icon: write ? h(IconEditOutlineRegular, { size: 16 }) : h(IconBoard, { size: 16 }),
              title: tr(write ? 'tvWrite' : 'tvRead'),
              running: st === 'preparing' || st === 'running',
              open, expandable, expandOnRowClick: true, keepContentWhenOpen: true, onToggle: toggle,
              collapsedContent: st === 'preparing' || !summary ? null : h(React.Fragment, null,
                h('span', { className: 'tbc-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
                h('span', { className: `tbc-sum tbc-e${st === 'error' ? ' is-e' : st === 'stopped' ? ' is-s' : ''}` }, h(TextShimmer, null, summary))),
            },
            open ? h('div', { className: 'tbc-tv-body' },
              taskRefs.length > 0 ? h('div', { className: 'tbc-tv-pills' },
                taskRefs.map(ref => h('button', {
                  key: ref.id, type: 'button', className: 'tbc-tv-pill',
                  onClick: () => store.openBoard(ref.id),
                }, h('span', { className: 'tbc-e' }, ref.label), h(IconRightUpOutlineRegular, { size: 11 })))) : null,
              h('div', { className: 'tbc-io' },
                inText ? h('div', { className: 'tbc-is' }, h('span', { className: 'tbc-il' }, tr('tvIn')), h('span', { className: 'tbc-t' }, inText)) : null,
                inText && outText ? h('span', { className: 'tbc-idv', 'aria-hidden': true }) : null,
                outText ? h('div', { className: 'tbc-is' }, h('span', { className: 'tbc-il' }, tr('tvOut')), h('span', { className: 'tbc-t', 'data-error': st === 'error' || undefined }, outText)) : null),
              inspect ? h('button', { type: 'button', className: 'tbc-ins', onClick: inspect },
                h(IconInspectOutlineRegular, { size: 14 }), tr('tvInspect')) : null) : null))
        }

        function SidebarAttentionBadge({ wide, t: stT }) {
          const tr = stT ?? t
          const counts = useSlice(store, countAttnBreakdown, shallowEq)
          React.useEffect(() => { if (!store.getSnapshot().loaded && !(typeof document !== 'undefined' && document.hidden)) void store.refresh() }, [])
          if (counts.total <= 0) return null
          const tipText = counts.attention > 0 && counts.ready > 0
            ? tf(tr, 'attnBoth', { a: counts.attention, r: counts.ready })
            : counts.attention > 0
              ? tf(tr, 'attn', { n: counts.attention })
              : tf(tr, 'attnReady', { n: counts.ready })
          const badge = h('span', {
            className: 'tbc-bd',
            'data-wide': wide ? '' : undefined,
            'aria-label': tipText,
          }, counts.total > 99 ? '99+' : String(counts.total))
          return wrapTip(tipText, badge, 'right')
        }

        function SessionPanelActions({ sessionId, t: stT }) {
          const tr = stT ?? t
          const txt = useSlice(store, snap => {
            const { activeTask, mentionedTasks } = resolveSession(snap, sessionId)
            if (activeTask) {
              const id = taskIdent(snap.state, activeTask)
              const st = snap.state?.stages?.find(s => s.id === activeTask.statusId)?.name
              return st ? `${id} · ${st}` : id
            }
            return mentionedTasks.length ? (mentionedTasks.length === 1 ? tr('cnt1') : tf(tr, 'cnt', { n: mentionedTasks.length })) : ''
          })
          return txt ? h('span', { className: 'tbc-pg tbc-e' }, txt) : null
        }

        function SessionPanelSection({ sessionId, dismissOverlay, renderFactorySlot, t: stT }) {
          const tr = stT ?? t
          useSlice(store, snap => {
            const { activeTask, mentionedTasks } = resolveSession(snap, sessionId)
            return {
              loaded: snap.loaded,
              rev: snap.rev,
              activeId: activeTask?.id ?? '',
              mentionSig: mentionedTasks.map(m => m.id).join('|'),
            }
          }, shallowEq)

          const [quickOpen, setQuickOpen] = React.useState(false)
          const [draft, setDraft] = React.useState('')
          const [stageOpen, setStageOpen] = React.useState(false)
          const [prioOpen, setPrioOpen] = React.useState(false)
          const [actMenuOpen, setActMenuOpen] = React.useState(false)
          const [linkMenuOpen, setLinkMenuOpen] = React.useState(false)
          const [subsExpanded, setSubsExpanded] = React.useState(false)
          const [mentionsExpanded, setMentionsExpanded] = React.useState(false)
          const [hoverBusyId, setHoverBusyId] = React.useState('')
          const [busy, setBusy] = React.useState(false)
          const [err, setErr] = React.useState('')
          const [isConflict, setIsConflict] = React.useState(false)

          React.useEffect(() => {
            if (sessionId) store.setActiveSession(sessionId)
            setQuickOpen(false)
            setSubsExpanded(false)
            setMentionsExpanded(false)
            setHoverBusyId('')
            setErr('')
            setIsConflict(false)
          }, [sessionId])

          const snap = store.getSnapshot()
          const state = snap.state
          const { activeTask, mentionedTasks } = resolveSession(snap, sessionId)
          const stageById = new Map((state?.stages ?? []).map(s => [s.id, s]))
          const projectById = new Map((state?.projects ?? []).map(p => [p.id, p]))
          const multiProject = (state?.projects?.length ?? 0) > 1
          const subs = activeTask && state
            ? state.tasks.filter(tk => tk.parentTaskId === activeTask.id).toSorted((a, b) => (a.position - b.position) || (a.createdAt - b.createdAt))
            : []
          const activeStages = activeTask && state ? stagesFor(state, activeTask.projectId) : []
          const openTasks = prioritizeForCwd(state, openTasksOf(state), cwdOf(sessionId))

          const openOnBoard = taskId => {
            dismissOverlay?.()
            store.openBoard(taskId)
          }

          const runOp = async (op, ok) => {
            setBusy(true); setErr(''); setIsConflict(false)
            try {
              await store.operate(op)
              ok?.()
            } catch (e) {
              setIsConflict(e?.status === 409 || e?.code === 'version_conflict')
              setErr(formatOpError(e, tr))
            } finally { setBusy(false) }
          }

          const toggleSub = sub => {
            const stages = stagesFor(state, sub.projectId)
            const done = stageById.get(sub.statusId)?.category === 'completed'
            const target = done
              ? (stages.find(s => s.category === 'unstarted') ?? stages.find(s => !isClosed(s.category)) ?? stages[0])
              : (stages.find(s => s.category === 'completed') ?? stages.at(-1))
            if (target && target.id !== sub.statusId) void runOp({ action: 'update_task', taskId: sub.id, statusId: target.id, expectedVersion: sub.version })
          }

          const createQuick = e => {
            e?.preventDefault?.()
            const title = draft.trim()
            if (!title || busy) return
            const cwd = cwdOf(sessionId)
            void runOp({ action: 'create_task', title, sessionId, linkCurrentSession: true, ...(cwd ? { cwd } : {}) }, () => {
              setDraft('')
              setQuickOpen(false)
            })
          }

          const part = (p, o, ...c) => h('span', { 'data-row-part': p, ...o }, ...c)
          const dot = (bg, cls = 'tbc-dt') => h('span', { className: cls, style: { background: bg || MUTED_DOT }, 'aria-hidden': true })
          const panelRow = ({ kind, cls, lead, icon, title, titleCls, detail, onClick, bodyProps, trail, trailProps, menu }) => h('div', {
            'data-session-panel-row': '',
            ...(kind ? { 'data-tbc-row': kind } : {}),
            ...(cls ? { className: cls } : {}),
          },
          lead ?? null,
          h('button', { type: 'button', 'data-row-part': 'body', onClick, ...bodyProps },
            icon ? part('icon', { 'aria-hidden': true }, icon) : null,
            detail
              ? part('lines', null, part('content', titleCls ? { className: titleCls } : null, title), part('detail', null, detail))
              : part('content', titleCls ? { className: titleCls } : null, title)),
          trail ? part('trailing', trailProps, trail) : null,
          menu ? part('menu', null, menu) : null)

          const projectLabelOf = tk => {
            if (!multiProject) return ''
            const prj = projectById.get(tk.projectId)
            return prj?.name && prj.name !== prj.key ? prj.name : ''
          }

          const renderTaskDetails = (tk, extraLine = '') => {
            if (typeof renderFactorySlot !== 'function') return null
            const stage = stageById.get(tk.statusId) ?? null
            let stateDot = stage?.category === 'completed' ? 'done' : 'idle'
            for (const sid of tk.sessionIds ?? []) {
              const st = snap.runtime?.[sid]?.state
              if (st === 'needs_attention') { stateDot = 'warning'; break }
              if (st === 'running') stateDot = 'ongoing'
            }
            const metaLine = [taskIdent(state, tk), projectLabelOf(tk), tk.priority && tk.priority !== 'none' ? tr(`p_${tk.priority}`) : ''].filter(Boolean).join(' · ')
            const descLine = typeof tk.description === 'string' ? tk.description.replace(/\s+/g, ' ').trim().slice(0, 280) : ''
            return renderFactorySlot('conversation.session.panel.details', {
              title: tk.title,
              lines: [metaLine, extraLine, descLine].filter(Boolean),
              ...(stage?.name ? { status: { state: stateDot, label: stage.name } } : {}),
            })
          }

          const wrapHover = (anchor, content, disabled = false) => (HoverCard && content
            ? h(HoverCard, { grouped: true, disabled: Boolean(disabled), anchor, content })
            : anchor)

          const renderFold = (key, group, expanded, hidden, onToggle) => {
            if (typeof renderFactorySlot !== 'function') return null
            const label = expanded ? tr('showLess') : tf(tr, 'showMore', { n: hidden })
            return h('li', { key }, renderFactorySlot('conversation.session.panel.fold', {
              expanded, label, name: tf(tr, 'foldName', { label, group }), onToggle,
            }))
          }

          const activeStage = activeTask ? stageById.get(activeTask.statusId) ?? null : null
          const activeStageColor = activeStage?.color || MUTED_DOT
          const activeIdent = activeTask ? taskIdent(state, activeTask) : ''
          const subDone = subs.filter(s => stageById.get(s.statusId)?.category === 'completed').length
          const subsFoldable = subs.length > PANEL_FOLD_LIMIT + 1
          const shownSubs = subsFoldable && !subsExpanded ? subs.slice(0, PANEL_FOLD_LIMIT) : subs
          const mentionFoldable = mentionedTasks.length > PANEL_FOLD_LIMIT + 1
          const shownMentions = mentionFoldable && !mentionsExpanded ? mentionedTasks.slice(0, PANEL_FOLD_LIMIT) : mentionedTasks

          const activeRow = activeTask ? panelRow({
            kind: 'bound',
            icon: dot(activeStageColor, 'tbc-dt tbc-dt-row'),
            title: activeTask.title,
            detail: [activeIdent, projectLabelOf(activeTask)].filter(Boolean).join(' · '),
            onClick: () => openOnBoard(activeTask.id),
            menu: h(Menu, {
              open: actMenuOpen, onClose: () => setActMenuOpen(false), portal: true, dense: true, align: 'end',
              anchor: h('button', {
                type: 'button', 'aria-label': tr('moreActs'), 'aria-haspopup': 'menu', 'aria-expanded': actMenuOpen,
                onClick: e => { e.stopPropagation(); setActMenuOpen(v => !v) },
              }, h(IconEllipsisOutlineRegular, { size: 16 })),
              items: [
                { id: 'open', label: tr('openBoard'), icon: h(IconRightUpOutlineRegular, { size: 14 }) },
                { id: 'unlink', label: tr('unlink'), icon: h(IconCloseOutlineRegular, { size: 14 }), danger: true, disabled: busy },
              ],
              onSelect: id => {
                setActMenuOpen(false)
                if (id === 'open') openOnBoard(activeTask.id)
                else if (id === 'unlink') void runOp({ action: 'unlink_session', sessionId, taskId: activeTask.id })
              },
            }),
          }) : null

          const body = h('div', { className: 'tbc-c tbc-sc', 'data-task-board-section': '' },
            err ? h('div', { className: 'tbc-r', style: { padding: '2px 6px' } },
              h('p', { className: 'tbc-er', role: 'alert', style: { flex: 1 } }, err),
              isConflict ? h(Button, {
                size: 'sm', variant: 'outline', disabled: busy,
                onClick: () => { setErr(''); setIsConflict(false); void store.refresh({ force: true, sessionId }) },
              }, tr('reload')) : null) : null,
            activeTask ? h(React.Fragment, null,
              wrapHover(activeRow, renderTaskDetails(activeTask, subs.length > 0 ? `${tr('subtasks')} ${subDone}/${subs.length}` : ''), actMenuOpen),
              h('div', { className: 'tbc-props' },
                h(Menu, {
                  open: stageOpen, onClose: () => setStageOpen(false), portal: true, dense: true, align: 'start',
                  selectedId: activeTask.statusId,
                  anchor: h('button', {
                    type: 'button', className: 'tbc-pill-sel', disabled: busy,
                    'aria-label': tr('stage'), 'aria-haspopup': 'menu', 'aria-expanded': stageOpen,
                    onClick: () => setStageOpen(v => !v),
                  }, dot(activeStageColor), h('span', { className: 'tbc-e' }, activeStage?.name || tr('stage')), h(IconChevronDownOutlineRegular, { size: 12 })),
                  items: activeStages.map(st => ({ id: st.id, label: st.name, icon: dot(st.color) })),
                  onSelect: id => {
                    setStageOpen(false)
                    if (id !== activeTask.statusId) void runOp({ action: 'update_task', taskId: activeTask.id, statusId: id, expectedVersion: activeTask.version })
                  },
                }),
                h(Menu, {
                  open: prioOpen, onClose: () => setPrioOpen(false), portal: true, dense: true, align: 'start',
                  selectedId: activeTask.priority,
                  anchor: h('button', {
                    type: 'button', className: `tbc-pill-sel${activeTask.priority === 'none' ? ' is-muted' : ''}`, disabled: busy,
                    'aria-label': tr('priority'), 'aria-haspopup': 'menu', 'aria-expanded': prioOpen,
                    onClick: () => setPrioOpen(v => !v),
                  }, h('span', { className: 'tbc-e' }, tr(`p_${activeTask.priority}`)), h(IconChevronDownOutlineRegular, { size: 12 })),
                  items: PRIO_DISPLAY.map(p => ({ id: p, label: tr(`p_${p}`) })),
                  onSelect: id => {
                    setPrioOpen(false)
                    if (id !== activeTask.priority) void runOp({ action: 'update_task', taskId: activeTask.id, priority: id, expectedVersion: activeTask.version })
                  },
                })),
              subs.length > 0 ? h('div', { className: 'tbc-gr' },
                h('div', { className: 'tbc-sh' }, h('span', { className: 'tbc-e' }, tr('subtasks')), h('span', { className: 'tbc-scn' }, `${subDone}/${subs.length}`)),
                h('ul', { className: 'tbc-ls' },
                  shownSubs.map(sub => {
                    const done = stageById.get(sub.statusId)?.category === 'completed'
                    const subRow = panelRow({
                      kind: 'subtask',
                      lead: h('span', { className: 'tbc-ckw' },
                        Checkbox
                          ? h(Checkbox, { className: 'tbc-ck', checked: done, disabled: busy, label: sub.title, onChange: () => toggleSub(sub) })
                          : h('input', { type: 'checkbox', checked: done, disabled: busy, 'aria-label': sub.title, onChange: () => toggleSub(sub) })),
                      title: sub.title,
                      titleCls: done ? 'tbc-dn' : undefined,
                      onClick: () => openOnBoard(sub.id),
                    })
                    return h('li', { key: sub.id }, wrapHover(subRow, renderTaskDetails(sub)))
                  }),
                  subsFoldable ? renderFold('subs-fold', tr('subtasks'), subsExpanded, subs.length - PANEL_FOLD_LIMIT, () => setSubsExpanded(v => !v)) : null)) : null)
              : h(React.Fragment, null,
                panelRow({
                  cls: 'tbc-tr',
                  icon: h(IconPlusOutlineRegular, { size: 16 }),
                  title: tr('linkOrNew'),
                  onClick: () => setQuickOpen(v => !v),
                  bodyProps: { 'aria-expanded': quickOpen },
                }),
                quickOpen ? h('div', { className: 'tbc-quick' },
                  h('form', { className: 'tbc-r', onSubmit: createQuick },
                    h(Input, {
                      className: 'tbc-input', value: draft, disabled: busy, placeholder: tr('newPh'), 'aria-label': tr('newPh'),
                      onChange: e => setDraft(e.target.value),
                      onKeyDown: e => { if (e.key === 'Enter' && isComposingEvent(e)) e.preventDefault() },
                    }),
                    h(Button, { type: 'submit', size: 'sm', variant: 'primary', disabled: busy || !draft.trim() }, tr('create'))),
                  openTasks.length > 0 ? h(Menu, {
                    open: linkMenuOpen, onClose: () => setLinkMenuOpen(false), portal: true, dense: true, align: 'start',
                    anchor: h(Button, {
                      size: 'sm', variant: 'outline', disabled: busy,
                      icon: h(IconLinkOutlineRegular, { size: 13 }),
                      onClick: () => setLinkMenuOpen(v => !v),
                    }, tr('linkEx')),
                    items: openTasks.slice(0, 24).map(tk => ({ id: tk.id, label: `${taskIdent(state, tk)} · ${tk.title}`, icon: dot(stageById.get(tk.statusId)?.color) })),
                    onSelect: id => {
                      setLinkMenuOpen(false)
                      void runOp({ action: 'set_session_active_task', sessionId, taskId: id }, () => setQuickOpen(false))
                    },
                  }) : null) : null),
            mentionedTasks.length > 0 ? h('div', { className: 'tbc-gr' },
              h('div', { className: 'tbc-sh' }, h('span', { className: 'tbc-e' }, tr('mentioned')), h('span', { className: 'tbc-scn' }, String(mentionedTasks.length))),
              h('ul', { className: 'tbc-ls' },
                shownMentions.map(mt => {
                  const mtStage = stageById.get(mt.statusId) ?? null
                  const mtIdent = taskIdent(state, mt)
                  const mtDetail = [mtIdent, mtStage?.name ?? '', mt.priority && mt.priority !== 'none' ? tr(`p_${mt.priority}`) : ''].filter(Boolean).join(' · ')
                  const bindTip = activeTask ? tf(tr, 'bindReplaceTip', { id: activeIdent }) : tr('bindThis')
                  const mtRow = panelRow({
                    kind: 'mentioned',
                    icon: dot(mtStage?.color, 'tbc-dt tbc-dt-row'),
                    title: mt.title,
                    titleCls: isClosed(mtStage?.category) ? 'tbc-dn' : undefined,
                    detail: mtDetail,
                    onClick: () => openOnBoard(mt.id),
                    trailProps: {
                      className: 'tbc-ra',
                      onPointerEnter: () => setHoverBusyId(mt.id),
                      onPointerLeave: () => setHoverBusyId(cur => (cur === mt.id ? '' : cur)),
                    },
                    trail: wrapTip(bindTip, h('button', {
                      type: 'button', className: 'tbc-bb', disabled: busy, 'aria-label': `${tr('bindChat')} ${mtIdent}`,
                      onClick: e => { e.stopPropagation(); setHoverBusyId(''); void runOp({ action: 'set_session_active_task', sessionId, taskId: mt.id }) },
                    }, tr('bindChat')), 'top'),
                  })
                  return h('li', { key: mt.id }, wrapHover(mtRow, renderTaskDetails(mt), hoverBusyId === mt.id))
                }),
                mentionFoldable ? renderFold('mentions-fold', tr('mentioned'), mentionsExpanded, mentionedTasks.length - PANEL_FOLD_LIMIT, () => setMentionsExpanded(v => !v)) : null)) : null)

          return HoverCardGroup ? h(HoverCardGroup, null, body) : body
        }

        function ComposerDock({ sessionId, t: stT }) {
          const tr = stT ?? t
          const [menuOpen, setMenuOpen] = React.useState(false)
          React.useEffect(() => {
            if (sessionId) store.setActiveSession(sessionId)
            setMenuOpen(false)
          }, [sessionId])
          const bound = useSlice(store, snap => {
            const { activeTask } = resolveSession(snap, sessionId)
            if (!activeTask) return null
            const st = snap.state?.stages?.find(s => s.id === activeTask.statusId)
            return {
              id: activeTask.id,
              ident: taskIdent(snap.state, activeTask),
              title: activeTask.title,
              stage: st?.name ?? '',
              color: st?.color || MUTED_DOT,
            }
          }, shallowEq)
          if (!bound) return null
          return h('span', { className: 'tbc-dk', 'data-task-board-dock': bound.ident },
            wrapTip(`${bound.ident} · ${bound.title}`, h('button', {
              type: 'button', className: 'tbc-dp',
              onClick: () => store.openBoard(bound.id),
            },
            h('span', { className: 'tbc-dt', style: { background: bound.color }, 'aria-hidden': true }),
            h('span', { className: 'tbc-di' }, bound.ident),
            h('span', { className: 'tbc-sp tbc-dt-title', 'aria-hidden': true }, '·'),
            h('span', { className: 'tbc-e tbc-dt-title' }, bound.title),
            bound.stage ? h(React.Fragment, null, h('span', { className: 'tbc-sp tbc-dss', 'aria-hidden': true }, '·'), h('span', { className: 'tbc-ds' }, bound.stage)) : null), 'top'),
            h(Menu, {
              open: menuOpen,
              onClose: () => setMenuOpen(false),
              portal: true,
              dense: true,
              align: 'end',
              anchor: h('button', {
                type: 'button', className: 'tbc-dx', 'aria-label': tr('moreActs'),
                'aria-haspopup': 'menu', 'aria-expanded': menuOpen,
                onClick: e => { e.stopPropagation(); setMenuOpen(v => !v) },
              }, h(IconEllipsisOutlineRegular, { size: 12 })),
              items: [
                { id: 'open', label: tr('openBoard'), icon: h(IconRightUpOutlineRegular, { size: 14 }) },
                { id: 'unlink', label: tr('unlink'), icon: h(IconCloseOutlineRegular, { size: 14 }), danger: true },
              ],
              onSelect: id => {
                setMenuOpen(false)
                if (id === 'open') store.openBoard(bound.id)
                else if (id === 'unlink') void store.operate({ action: 'unlink_session', sessionId, taskId: bound.id }).catch(() => {})
              },
            }))
        }

        function TaskActionModal({ sessionId, messageId = '', initialTitle = '', initialBody = '', allowNote = true, onClose, t: stT }) {
          const tr = stT ?? t
          const snap = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
          const state = snap.state
          const { activeTask } = resolveSession(snap, sessionId)
          const openTasks = openTasksOf(state)
          const projects = state?.projects ?? []
          const cwd = cwdOf(sessionId)
          const matchedProject = cwd ? (projects.find(p => p.cwd === cwd) ?? projects.find(p => p.cwd && cwd.startsWith(`${p.cwd}/`)) ?? null) : null
          const defaultPrjId = matchedProject ? matchedProject.id : (cwd ? '' : (projects[0]?.id ?? ''))
          const choices = activeTask && !openTasks.some(tk => tk.id === activeTask.id) ? [activeTask, ...openTasks] : openTasks
          const defaultMode = allowNote && activeTask ? 'note' : 'create'
          const [mode, setMode] = React.useState(defaultMode)
          const [form, setForm] = React.useState(() => ({
            title: initialTitle, desc: initialBody, projectId: defaultPrjId, priority: 'none',
            bind: Boolean(sessionId) && !activeTask, targetId: activeTask?.id ?? openTasks[0]?.id ?? '', note: initialBody,
          }))
          const [loadingMsg, setLoadingMsg] = React.useState(Boolean(!initialBody && sessionId && messageId))
          const [busy, setBusy] = React.useState(false)
          const [err, setErr] = React.useState('')
          const patch = p => setForm(f => ({ ...f, ...p }))

          React.useEffect(() => { if (!snap.loaded) void store.refresh({ sessionId }) }, [snap.loaded, sessionId])
          React.useEffect(() => {
            if (!form.projectId && defaultPrjId) patch({ projectId: defaultPrjId })
          }, [form.projectId, defaultPrjId])
          React.useEffect(() => { if (!form.targetId && choices[0]?.id) patch({ targetId: choices[0].id }) }, [form.targetId, choices])
          React.useEffect(() => {
            if (initialBody || !sessionId || !messageId) return undefined
            let cancelled = false
            setLoadingMsg(true)
            void store.fetchMessageText(sessionId, messageId).then(bodyText => {
              if (cancelled) return
              setLoadingMsg(false)
              if (!bodyText) return
              const trimmed = bodyText.slice(0, 1600)
              const derivedTitle = trimmed.split('\n').map(s => s.replace(/^[#>*\-\d.\s]+/, '').trim()).find(Boolean)?.slice(0, 80) ?? ''
              setForm(f => ({
                ...f,
                title: f.title || derivedTitle,
                desc: f.desc || trimmed,
                note: f.note || trimmed,
              }))
            })
            return () => { cancelled = true }
          }, [initialBody, sessionId, messageId])

          const submit = async () => {
            setErr('')
            let op
            if (mode === 'create') {
              const title = form.title.trim()
              if (!title) { setErr(tr('reqTitle')); return }
              op = {
                action: 'create_task', title, description: form.desc.trim(), priority: form.priority,
                ...(form.projectId ? { projectId: form.projectId } : {}),
                ...(form.bind && sessionId ? { sessionId, linkCurrentSession: true } : {}),
                ...(cwd ? { cwd } : {}),
              }
            } else {
              const body = form.note.trim()
              if (!form.targetId) { setErr(tr('reqTask')); return }
              if (!body) { setErr(tr('reqNote')); return }
              op = { action: 'add_note', taskId: form.targetId, body, author: 'user', ...(sessionId ? { sessionId } : {}) }
            }
            setBusy(true)
            try { await store.operate(op); onClose() } catch (e) { setErr(formatOpError(e, tr)); setBusy(false) }
          }

          return h(Modal, {
            open: true, onClose: () => { if (!busy) onClose() },
            title: tr(allowNote ? 'modalTitle' : 'quickTitle'), closeLabel: tr('cancel'),
            className: 'tbc-modal', contentClassName: 'tbc-modal-content',
            footer: h(React.Fragment, null,
              h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, tr('cancel')),
              h(Button, { variant: 'primary', disabled: busy || loadingMsg || (mode === 'note' && !form.targetId), onClick: () => void submit() }, busy ? tr('saving') : tr(mode === 'create' ? 'create' : 'saveNote'))),
          },
          h('div', { className: 'tbc-c tbc-md', id: 'tbc-action-panel' },
            allowNote && SegmentedTabs ? h(SegmentedTabs, {
              size: 'sm',
              label: tr('modalTitle'),
              value: mode,
              items: [
                { id: 'tbc-mode-create', panelId: 'tbc-action-panel', value: 'create', label: tr('mCreate') },
                { id: 'tbc-mode-note', panelId: 'tbc-action-panel', value: 'note', label: tr('mNote') },
              ],
              onChange: next => { setMode(next); setErr('') },
            }) : null,
            loadingMsg ? h('p', { className: 'tbc-mt' }, tr('loadingMsg')) : null,
            mode === 'create' ? h(React.Fragment, null,
              field(tr('fTitle'), h(Input, { id: 'tbc-ta-title', className: 'tbc-input', value: form.title, disabled: busy, placeholder: tr('newPh'), onChange: e => patch({ title: e.target.value }) }), 'tbc-ta-title'),
              field(tr('fDesc'), h('textarea', { id: 'tbc-ta-desc', className: 'tbc-in', value: form.desc, disabled: busy, onChange: e => patch({ desc: e.target.value }) }), 'tbc-ta-desc'),
              h('div', { className: 'tbc-g2' },
                projects.length ? field(tr('fPrj'), h(SelectField, {
                  id: 'tbc-ta-prj',
                  value: form.projectId,
                  disabled: busy,
                  options: [
                    ...(cwd && !matchedProject ? [{ value: '', label: tr('fPrjAuto'), icon: h('span', { className: 'tbc-dt is-auto' }) }] : []),
                    ...projects.map(p => ({ value: p.id, label: `${p.key} · ${p.name}`, icon: h('span', { className: 'tbc-dt', style: { background: p.color } }) })),
                  ],
                  onChange: val => patch({ projectId: val }),
                }), 'tbc-ta-prj') : null,
                field(tr('priority'), h(SelectField, {
                  id: 'tbc-ta-prio',
                  value: form.priority,
                  disabled: busy,
                  options: PRIORITIES.map(p => ({ value: p, label: tr(`p_${p}`) })),
                  onChange: val => patch({ priority: val }),
                }), 'tbc-ta-prio')),
              sessionId ? h('div', { className: 'tbc-c', style: { gap: 4 } },
                Checkbox
                  ? h(Checkbox, { checked: form.bind, disabled: busy, label: tr('bindThis'), onChange: v => patch({ bind: v }) })
                  : h('label', { className: 'tbc-r tbc-fl' }, h('input', { type: 'checkbox', checked: form.bind, disabled: busy, onChange: e => patch({ bind: e.target.checked }) }), tr('bindThis')),
                activeTask && form.bind ? h('p', { className: 'tbc-mt' }, tf(tr, 'bindReplaceHint', { id: taskIdent(state, activeTask) })) : null) : null)
              : h(React.Fragment, null,
                choices.length === 0 ? h('p', { className: 'tbc-mt' }, tr('noTasks'))
                  : field(tr('fTask'), h(SelectField, {
                    id: 'tbc-ta-task',
                    value: form.targetId,
                    disabled: busy,
                    options: choices.map(tk => ({ value: tk.id, label: `${taskIdent(state, tk)} · ${tk.title}` })),
                    onChange: val => patch({ targetId: val }),
                  }), 'tbc-ta-task'),
                field(tr('fNote'), h('textarea', { id: 'tbc-ta-note', className: 'tbc-in', value: form.note, disabled: busy, onChange: e => patch({ note: e.target.value }) }), 'tbc-ta-note')),
            err ? h('p', { className: 'tbc-er', role: 'alert' }, err) : null))
        }

        function AssistantToBoardAction({ sessionId, messageId, t: stT }) {
          const tr = stT ?? t
          const [open, setOpen] = React.useState(false)
          const [seed, setSeed] = React.useState({ title: '', body: '' })
          const btn = h('button', {
            type: 'button', className: 'tbc-ac', 'aria-label': tr('toBoard'),
            onClick: () => {
              let body = ''
              try {
                body = (typeof window !== 'undefined' ? window.getSelection?.()?.toString?.()?.trim() : '')?.slice(0, 1600) ?? ''
              } catch {}
              const title = body.split('\n').map(s => s.replace(/^[#>*\-\d.\s]+/, '').trim()).find(Boolean)?.slice(0, 80) ?? ''
              setSeed({ title, body }); setOpen(true)
            },
          }, h(IconBoard, { size: 16 }), h('span', { className: 'tbc-sr' }, tr('toBoard')))
          return h(React.Fragment, null,
            wrapTip(tr('toBoardTip'), btn, 'bottom'),
            open ? h(TaskActionModal, { sessionId, messageId: messageId ?? '', initialTitle: seed.title, initialBody: seed.body, allowNote: true, onClose: () => setOpen(false), t: tr }) : null)
        }

        function QuickCreateOverlay({ t: stT }) {
          const active = React.useSyncExternalStore(subModal, () => modalState)
          return active ? h(TaskActionModal, { sessionId: active.sessionId ?? '', allowNote: false, onClose: () => setModal(null), t: stT ?? t }) : null
        }

        function SettingsSection({ close, t: stT }) {
          const tr = stT ?? t
          const autoReview = useSlice(store, snap => Boolean(snap.state?.settings?.autoMoveToReviewOnTurnEnd))
          const loaded = useSlice(store, snap => snap.loaded)
          const [busy, setBusy] = React.useState(false)
          const [status, setStatus] = React.useState('')
          const [err, setErr] = React.useState('')
          React.useEffect(() => { if (!store.getSnapshot().loaded) void store.refresh() }, [])

          const onToggle = async checked => {
            setBusy(true); setErr(''); setStatus('')
            try {
              await store.operate({ action: 'update_settings', autoMoveToReviewOnTurnEnd: checked })
              setStatus(tr('setSaved'))
            } catch (e) {
              setErr(formatOpError(e, tr))
            } finally { setBusy(false) }
          }

          return h('div', { className: 'tbc-set' },
            h('div', { className: 'tbc-set-head' },
              h('h3', null, tr('setTitle')),
              h('p', null, tr('setDesc'))),
            h('div', { className: 'tbc-set-card' },
              h('div', { className: 'tbc-set-copy' },
                h('strong', null, tr('setAutoReview')),
                h('span', null, tr('setAutoReviewHint'))),
              h(Switch, {
                checked: autoReview,
                disabled: busy || !loaded,
                label: tr('setAutoReview'),
                onChange: v => void onToggle(v),
              })),
            err ? h('p', { className: 'tbc-er', role: 'alert' }, err) : null,
            status ? h('p', { className: 'tbc-mt', role: 'status' }, status) : null,
            h('div', { className: 'tbc-r' },
              h(Button, { size: 'sm', variant: 'outline', icon: h(IconRightUpOutlineRegular, { size: 13 }), onClick: () => { close?.(); store.openBoard() } }, tr('setOpenBoard'))))
        }

        function HashMenuBody({ sessionId, useInput, inputActions, bus: activeBus, busRev }) {
          const localeSnap = React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
          const listId = React.useId()
          const draftRev = useInput(s => s.draftRev)
          const phase = useInput(s => s.phase)
          const anchorRef = React.useRef(null)
          const cardRef = React.useRef(null)
          const frameRef = React.useRef(0)
          const [hit, setHit] = React.useState(null)
          const openRef = React.useRef(false)
          openRef.current = hit !== null
          const [index, setIndex] = React.useState(0)
          const navigated = React.useRef(false)
          const [sourceTick, setSourceTick] = React.useState(0)
          const dismissed = React.useRef(null)

          const card = React.useCallback(() => {
            if (cardRef.current?.isConnected) return cardRef.current
            const next = anchorRef.current?.closest('[data-composer-card]') ?? null
            cardRef.current = next
            return next
          }, [])
          React.useLayoutEffect(() => {
            cardRef.current = anchorRef.current?.closest('[data-composer-card]') ?? null
          }, [])
          const recompute = React.useCallback(() => {
            frameRef.current = 0
            if (phase !== 'plain' && phase !== 'claimed') { setHit(null); return }
            const found = detectHash(card())
            if (!found) { dismissed.current = null; setHit(null); return }
            if (dismissed.current === found.query) { setHit(null); return }
            setHit(prev => (prev && prev.query === found.query && prev.length === found.length ? prev : found))
          }, [phase, card])
          const scheduleRecompute = React.useCallback(() => {
            if (frameRef.current) return
            frameRef.current = requestAnimationFrame(recompute)
          }, [recompute])
          React.useEffect(() => { scheduleRecompute() }, [scheduleRecompute, draftRev])
          React.useEffect(() => {
            const onSelectionChange = () => {
              if (!openRef.current) {
                const c = card()
                const active = typeof document !== 'undefined' ? document.activeElement : null
                if (!c || !active || !c.contains(active)) return
              }
              scheduleRecompute()
            }
            document.addEventListener('selectionchange', onSelectionChange)
            return () => {
              document.removeEventListener('selectionchange', onSelectionChange)
              if (frameRef.current) { cancelAnimationFrame(frameRef.current); frameRef.current = 0 }
            }
          }, [card, scheduleRecompute])

          const open = hit !== null
          const sources = React.useMemo(() => activeBus.listSources(), [activeBus, busRev])
          React.useEffect(() => {
            if (!open) return undefined
            const bump = () => setSourceTick(n => n + 1)
            const offs = sources.map(src => {
              src.onOpen?.(sessionId)
              return src.subscribe?.(sessionId, bump)
            }).filter(Boolean)
            return () => { for (const off of offs) off() }
          }, [open, sources, sessionId])

          const { sections, flat } = React.useMemo(() => {
            if (!open) return { sections: [], flat: [] }
            const nextSections = []
            const nextFlat = []
            for (const source of sources) {
              const items = source.getItems(sessionId, hit.query)
              if (!items.length) continue
              const mapped = items.map(item => {
                const entry = { source, item, flatIndex: nextFlat.length }
                nextFlat.push(entry)
                return entry
              })
              nextSections.push({ id: source.id, title: source.title(), items: mapped })
            }
            return { sections: nextSections, flat: nextFlat }
          }, [open, sources, sessionId, hit, sourceTick, localeSnap])

          React.useEffect(() => { setIndex(0); navigated.current = false }, [hit?.query])
          const visible = open && flat.length > 0
          const activeIndex = visible ? Math.min(index, flat.length - 1) : 0

          const pick = React.useCallback(entry => {
            if (!hit || !entry) return
            const caret = inputActions.captureInsertion()
            const span = { start: caret.end - hit.length, end: caret.end, draftRev: caret.draftRev }
            entry.source.pick(entry.item.raw, { sessionId, span, inputActions })
            setHit(null)
          }, [hit, inputActions, sessionId])

          const dismiss = React.useCallback(() => {
            if (hit) dismissed.current = hit.query
            setHit(null)
          }, [hit])

          React.useEffect(() => {
            if (!visible) return undefined
            const onKey = ev => {
              if (isComposingEvent(ev)) return
              const c = card()
              if (!c || !(ev.target instanceof Node) || !c.contains(ev.target)) return
              let handled = true
              if (ev.key === 'ArrowDown') { navigated.current = true; setIndex(i => (i + 1) % flat.length) }
              else if (ev.key === 'ArrowUp') { navigated.current = true; setIndex(i => (i - 1 + flat.length) % flat.length) }
              else if (ev.key === 'Tab' && !ev.shiftKey) pick(flat[Math.min(index, flat.length - 1)])
              else if (ev.key === 'Enter' && !ev.shiftKey && navigated.current) pick(flat[Math.min(index, flat.length - 1)])
              else if (ev.key === 'Escape') dismiss()
              else handled = false
              if (handled) { ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation() }
            }
            const onDown = ev => {
              const c = card()
              if (!(ev.target instanceof Node) || c?.contains(ev.target)) return
              dismiss()
            }
            window.addEventListener('keydown', onKey, true)
            document.addEventListener('pointerdown', onDown, true)
            return () => {
              window.removeEventListener('keydown', onKey, true)
              document.removeEventListener('pointerdown', onDown, true)
            }
          }, [visible, flat, index, pick, dismiss])

          React.useEffect(() => {
            if (visible) document.getElementById(`${listId}-opt-${activeIndex}`)?.scrollIntoView({ block: 'nearest' })
          }, [visible, activeIndex, listId])

          return h(React.Fragment, null,
            h('span', { ref: anchorRef, className: 'tbc-hm-anchor' }),
            visible ? h('div', { className: 'tbc-hm-menu', role: 'listbox', 'aria-label': t('hashAria'), 'aria-activedescendant': `${listId}-opt-${activeIndex}` },
              sections.map(sec => h(React.Fragment, { key: sec.id },
                h('div', { className: 'tbc-hm-title', role: 'presentation' }, sec.title),
                sec.items.map(entry => {
                  const it = entry.item
                  const i = entry.flatIndex
                  return h('button', {
                    key: it.key, id: `${listId}-opt-${i}`, type: 'button', role: 'option',
                    className: 'tbc-hm-item', 'aria-selected': i === activeIndex,
                    onMouseDown: ev => { ev.preventDefault(); pick(entry) },
                    onMouseMove: i === activeIndex ? undefined : () => setIndex(i),
                  },
                  h('span', { className: 'tbc-hm-hash', 'aria-hidden': true }, it.prefix ?? '#'),
                  h('span', { className: 'tbc-hm-name' }, it.name),
                  it.meta ? h('span', { className: 'tbc-hm-meta' }, it.meta) : null,
                  it.desc ? h('span', { className: 'tbc-hm-desc' }, it.desc) : null)
                })))) : null)
        }

        function HashMenu(props) {
          const activeBus = hashMenuBus()
          const busRev = React.useSyncExternalStore(
            fn => (activeBus ? activeBus.subscribe(fn) : () => {}),
            () => (activeBus ? activeBus.getSnapshot() : 0))
          if (!activeBus || !activeBus.isActiveHost(PANEL_ID)) return null
          return h(HashMenuBody, { ...props, bus: activeBus, busRev })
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

        const retainSession = (sessionId, signal) => {
          const sessions = ctx.get('sessions')
          return typeof sessions?.retain === 'function'
            ? sessions.retain(sessionId, { source: PANEL_ID, facets: { conversation: true }, signal })
            : null
        }
        const listConversationViews = () => {
          const out = []
          const devEnabled = ctx.get('configForms')?.developerTools?.enabled?.getSnapshot?.()
          for (const entry of ctx.slots.entries?.('conversation.view') ?? []) {
            const id = entry?.options?.id
            if (!id || (id === 'trajectory' && devEnabled === false)) continue
            const raw = typeof entry.options.label === 'function' ? entry.options.label() : entry.options.label
            out.push({ id, label: raw || id })
          }
          return out
        }
        const subscribeConversationViews = fn => {
          const offs = [
            ctx.slots.subscribe?.('conversation.view', fn),
            ctx.locale.subscribe(fn),
            ctx.get('configForms')?.developerTools?.enabled?.subscribe?.(fn),
          ].filter(f => typeof f === 'function')
          return () => { for (const off of offs) off() }
        }

        let PageComp = null
        let pagePromise = null
        const pageListeners = new Set()
        const api = {
          ctx, store, openSession: store.openSession, IconBoard, sessionTitleOf, listRecentSessions,
          formatOpError: err => formatOpError(err, t),
          convSlot: CONV_SLOT, retainSession, listConversationViews, subscribeConversationViews,
        }
        const initPage = mod => {
          if (!PageComp) {
            const factory = typeof mod === 'function' ? mod : (mod?.createBoardPage ?? mod?.createPage ?? mod?.default)
            const built = typeof factory === 'function' ? factory(api) : mod
            PageComp = typeof built === 'function' ? built : (built?.BoardPage ?? built?.Page ?? built?.default ?? null)
            if (typeof built?.dispose === 'function') cleanups.push(built.dispose)
          }
          return PageComp
        }
        const loadPage = () => {
          if (PageComp) return Promise.resolve(PageComp)
          if (!pagePromise && typeof require.async === 'function') {
            pagePromise = require.async('./client.board.js').then(mod => {
              const comp = initPage(mod)
              for (const fn of pageListeners) fn()
              return comp
            }, err => { pagePromise = null; throw err })
          }
          return pagePromise
        }
        function PageLoader(props) {
          const [err, setErr] = React.useState(null)
          const [, setTick] = React.useState(0)
          React.useEffect(() => {
            const onReady = () => setTick(n => n + 1)
            pageListeners.add(onReady)
            if (!PageComp) loadPage()?.catch(e => setErr(e?.message || t('loadFailed')))
            return () => { pageListeners.delete(onReady) }
          }, [])
          if (PageComp) return h(PageComp, props)
          return h('div', { style: { padding: 24, color: err ? 'var(--dsw-alias-state-error-primary)' : 'var(--dsw-alias-label-secondary)' } }, err || t('loading'))
        }
        function LazyBoardPage(props) {
          if (typeof require.syncChunk === 'function') {
            const Comp = initPage(require.syncChunk('./client.board.js'))
            return Comp ? Comp(props) : null
          }
          return PageComp ? h(PageComp, props) : h(PageLoader, props)
        }

        const bus = hashMenuBus()
        if (bus) {
          ctx.effect(() => bus.registerHost(PANEL_ID), 'task-board: hash menu host')
          ctx.effect(() => bus.register({
            id: PANEL_ID, order: 35, title: () => t('hashTitle'),
            onOpen(sessionId) { void store.refresh({ sessionId }) },
            subscribe(_s, fn) { const a = store.subscribe(fn); const b = ctx.locale.subscribe(fn); return () => { a(); b() } },
            getItems(_s, query) {
              const state = store.getSnapshot().state
              if (!state) return []
              const q = String(query ?? '').trim().toLowerCase()
              const byId = new Map(state.stages.map(s => [s.id, s]))
              const pool = q ? [...openTasksOf(state), ...closedTasksOf(state)] : openTasksOf(state)
              return pool
                .filter(tk => !q || taskIdent(state, tk).toLowerCase().includes(q) || tk.title.toLowerCase().includes(q))
                .slice(0, 12)
                .map(tk => {
                  const ident = taskIdent(state, tk)
                  return { key: `task:${tk.id}`, prefix: '#', name: ident, meta: byId.get(tk.statusId)?.name || undefined, desc: tk.title, raw: { id: tk.id, identifier: ident, title: tk.title } }
                })
            },
            pick(task, { span, inputActions } = {}) {
              if (!task?.identifier) return
              const text = `${task.identifier} `
              if (typeof inputActions?.insertText === 'function') inputActions.insertText(text, span ?? inputActions.captureInsertion?.())
              else if (typeof inputActions?.setDraft === 'function') inputActions.setDraft(text)
            },
          }), 'task-board: hash menu')
        }

        ctx.inject?.(['commandUi'], scope => {
          const reg = (primary, fallback, spec) => {
            try { return scope.commandUi.register({ name: primary, available: spec.available, ...spec }) }
            catch (e) {
              if (!String(e?.message ?? e).includes('duplicate contribution')) throw e
              return scope.commandUi.register({ name: fallback, available: spec.available, ...spec })
            }
          }
          scope.effect(() => reg('board', 'task-board', {
            label: () => t('panel'), description: () => t('cmdBoard'), icon: IconBoard, available: () => true,
            ui: { kind: 'action', run: () => { store.openBoard() } },
          }), 'task-board: /board')
          scope.effect(() => reg('task', 'board-task', {
            label: () => t('cmdTask'), description: () => t('cmdTaskD'), icon: IconBoard, available: () => true,
            ui: {
              kind: 'popupSelect',
              searchLabels: () => ({ placeholder: t('cmdPh'), empty: t('cmdEmpty'), noResults: t('cmdNone') }),
              async options(session) {
                const sid = session?.sessionId ?? ''
                try { await store.refresh({ sessionId: sid }) } catch {}
                const state = store.getSnapshot().state
                const aid = sid ? (state?.sessionLinks?.[sid]?.activeTaskId ?? null) : null
                const boundTask = aid && state ? state.tasks.find(tk => tk.id === aid) ?? null : null
                const items = [{ id: '__new__', label: t('cmdNew'), detail: t('cmdNewD'), group: { name: 'actions', label: t('gAct') } }]
                if (boundTask) {
                  const ident = taskIdent(state, boundTask)
                  items.push(
                    { id: '__open_bound__', label: tf(t, 'cmdOpenBound', { id: ident }), detail: t('cmdOpenBoundD'), group: { name: 'actions', label: t('gAct') } },
                    { id: '__unlink_bound__', label: tf(t, 'cmdUnlinkBound', { id: ident }), detail: t('cmdUnlinkBoundD'), group: { name: 'actions', label: t('gAct') } },
                  )
                }
                if (state) {
                  const byId = new Map(state.stages.map(s => [s.id, s]))
                  for (const tk of prioritizeForCwd(state, openTasksOf(state), cwdOf(sid))) {
                    const stName = byId.get(tk.statusId)?.name
                    const prioName = tk.priority !== 'none' ? t(`p_${tk.priority}`) : ''
                    const detail = [stName, prioName].filter(Boolean).join(' · ') || undefined
                    items.push({
                      id: tk.id, label: `${taskIdent(state, tk)} · ${tk.title}`, detail, active: aid === tk.id, group: { name: 'tasks', label: t('gTasks') },
                    })
                  }
                  for (const tk of closedTasksOf(state).slice(0, 20)) {
                    const stName = byId.get(tk.statusId)?.name
                    items.push({
                      id: tk.id, label: `${taskIdent(state, tk)} · ${tk.title}`, detail: stName || undefined, active: aid === tk.id, group: { name: 'closed', label: t('gClosed') },
                    })
                  }
                }
                return items
              },
              async onSelect(opt, session) {
                const sid = session?.sessionId ?? ''
                if (opt?.id === '__new__') { setModal({ sessionId: sid }); return }
                const aid = sid ? (store.getSnapshot().state?.sessionLinks?.[sid]?.activeTaskId ?? null) : null
                if (opt?.id === '__open_bound__') { if (aid) store.openBoard(aid); return }
                if (opt?.id === '__unlink_bound__') {
                  if (sid && aid) await store.operate({ action: 'unlink_session', sessionId: sid, taskId: aid })
                  return
                }
                if (!opt?.id) return
                if (sid && aid !== opt.id) {
                  await store.operate({ action: 'set_session_active_task', sessionId: sid, taskId: opt.id })
                } else {
                  store.openBoard(opt.id)
                }
              },
            },
          }), 'task-board: /task')
        })

        for (const key of ['board_read', 'board_write']) {
          ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({ name: 'tool.call.toolview', key, locale: NS, priority: -10 }, BoardToolRow))
        }
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 35, locale: NS, label: () => t('panel') }, ({ size }) => h(IconBoard, { size: size ?? 16 })))
        ctx.slots.inject('sidebar.panellist.trailing', () => ctx.slots.register({ name: 'sidebar.panellist.trailing', id: PANEL_ID, locale: NS }, SidebarAttentionBadge))
        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
          children: { [CONV_SLOT]: { kind: 'single', scope: 'session' } },
        }, LazyBoardPage))
        ctx.slots.inject(CONV_SLOT, () => ctx.slots.register({ name: CONV_SLOT }, EmbeddedConversation))
        ctx.slots.inject('conversation.session.panel.section', function* () {
          yield ctx.slots.register({ name: 'conversation.session.panel.section', id: PANEL_ID, order: 140, locale: NS, label: () => t('panel') }, SessionPanelSection)
          yield ctx.slots.register({ name: 'conversation.session.panel.section.actions', key: PANEL_ID, locale: NS }, SessionPanelActions)
        })
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({ name: 'conversation.composer.dock', id: PANEL_ID, order: 12, locale: NS }, ComposerDock))
        ctx.slots.inject('conversation.chat.assistant-actions', () => ctx.slots.register({ name: 'conversation.chat.assistant-actions', id: PANEL_ID, order: 35, locale: NS }, AssistantToBoardAction))
        ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
          name: 'conversation.input.overlay', id: PANEL_ID, order: 1010, locale: NS, label: () => t('hashTitle'),
          inject: sessionId => ({ sessionId }),
        }, HashMenu))
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section', id: PANEL_ID, order: 148, locale: NS, label: () => t('panel'),
        }, SettingsSection))
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon', id: PANEL_ID,
        }, ({ size = 16 }) => h(IconBoard, { size })))
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({ name: 'shell.overlay', id: `${PANEL_ID}-quick-create`, order: 1030, locale: NS }, QuickCreateOverlay))
      },
      _internal: { createBoardStore, taskIdent, stagesFor, openTasksOf, countAttn, countAttnBreakdown, hashMenuBus },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `.tbc-c,.tbc-bd,.tbc-pg,.tbc-dk,.tbc-ac,.tbc-set,.tbc-hm-menu{--c1:var(--dsw-alias-label-primary);--c2:var(--dsw-alias-label-secondary);--c3:var(--dsw-alias-label-tertiary);--b1:var(--dsw-alias-border-l1);--b2:var(--dsw-alias-border-l2);--bg1:var(--dsw-alias-bg-layer-1);--hv:var(--dsw-alias-interactive-bg-hover)}
.tbc-c,.tbc-gr,.tbc-ls,.tbc-tv-body,.tbc-quick,.tbc-set,.tbc-set-head,.tbc-set-copy{display:flex;flex-direction:column;min-width:0}
.tbc-r{display:flex;align-items:center;gap:6px;min-width:0}
.tbc-e,.tbc-sel-text,.tbc-hm-name,.tbc-hm-desc{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.tbc-tv-pill,.tbc-ins,.tbc-bd,.tbc-pill-sel,.tbc-ckw,.tbc-ra,.tbc-bb,.tbc-sel-val,.tbc-dk,.tbc-dp,.tbc-dx,.tbc-ac,.tbc-hm-meta{display:inline-flex;align-items:center}
.tbc-bd,.tbc-ckw,.tbc-bb,.tbc-dx,.tbc-ac{justify-content:center}
.tbc-sr,.tbc-ck>span:last-child{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.tbc-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:50%;background:var(--dsw-alias-label-caption)}
.tbc-sum{flex:1 1 auto;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.tbc-sum.is-e,.tbc-er,.tbc-t[data-error]{color:var(--dsw-alias-state-error-primary)}
.tbc-sum.is-s{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.tbc-tv-body{gap:6px;margin:4px 0 4px 4px}
.tbc-tv-pills{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.tbc-tv-pill{gap:4px;height:22px;padding:0 8px;border:.5px solid var(--b2);border-radius:var(--dsw-radius-sm);background:var(--bg1);color:var(--c1);font:inherit;font-size:11.5px;cursor:pointer;white-space:nowrap}
.tbc-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;border:.5px solid var(--b1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}
.tbc-is{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto}
.tbc-is::-webkit-scrollbar{width:6px;height:6px}.tbc-is::-webkit-scrollbar-track{margin:6px 0;background:transparent}.tbc-is::-webkit-scrollbar-thumb{border-radius:999px;background:var(--b2)}
.tbc-idv{grid-column:1/-1;height:.5px;background:var(--b2)}.tbc-il{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}
.tbc-t{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--c2)}
.tbc-ins{gap:4px;align-self:flex-start;height:24px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm);background:transparent;color:var(--c2);font:inherit;font-size:12px;cursor:pointer;opacity:0;transition:opacity 120ms,background-color 120ms,color 120ms}
[data-inspect-scope]:focus-within .tbc-ins,.tbc-ins:focus-visible{opacity:1}@media (pointer:coarse){.tbc-ins{opacity:1}}
.tbc-bd{min-width:16px;height:16px;padding:0 5px;border-radius:999px;background:var(--hv);color:var(--c2);font-weight:600;font-size:11px;line-height:1;font-variant-numeric:tabular-nums}
.tbc-bd:not([data-wide]){min-width:14px;height:14px;padding:0 3px;font-size:9.5px}
.tbc-sc{gap:0;color:var(--c1)}.tbc-pg{font:var(--dsw-font-xxs-12);color:var(--c3);font-variant-numeric:tabular-nums}
.tbc-dt{width:7px;height:7px;flex:none;border-radius:50%}.tbc-dt-row{width:8px;height:8px}.tbc-dt.is-auto{border:1.5px solid var(--c3);background:transparent}
[data-task-board-section] .tbc-tr{color:var(--c2)}[data-task-board-section] .tbc-tr [data-row-part=icon]{color:var(--c3)}[data-tbc-row] [data-row-part=detail]{font-variant-numeric:tabular-nums}[data-task-board-section] .tbc-dn{color:var(--c3);text-decoration:line-through}
.tbc-pill-sel{gap:5px;height:22px;padding:0 7px;border:.5px solid var(--b2);border-radius:var(--dsw-radius-xs);background:var(--bg1);color:var(--c1);font:var(--dsw-font-xxs-12);line-height:1;cursor:pointer;min-width:0;max-width:100%;overflow:hidden;white-space:nowrap}
.tbc-pill-sel.is-muted{color:var(--c3)}.tbc-props{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:0 6px 4px 30px}
.tbc-gr{margin-top:4px;padding-top:4px;border-top:.5px solid var(--b1)}.tbc-ls{margin:0;padding:0;list-style:none}
.tbc-sh{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:22px;padding:0 6px 2px;font:var(--dsw-font-xxs-12);color:var(--c3);font-variant-numeric:tabular-nums}.tbc-scn{flex:none;opacity:.85}
.tbc-ckw{position:relative;z-index:1;flex:none;width:16px;height:16px}.tbc-ck{gap:0;line-height:0}.tbc-ra{gap:4px}
.tbc-bb{height:22px;padding:0 8px;border:.5px solid var(--b2);border-radius:var(--dsw-radius-xs);background:var(--bg1);color:var(--c2);font:var(--dsw-font-xxs-12);font-weight:500;line-height:1;white-space:nowrap;cursor:pointer;transition:background-color 120ms,border-color 120ms,color 120ms}.tbc-bb:disabled{opacity:.45;cursor:default}
.tbc-quick{gap:6px;margin:2px 0 4px;padding:6px;border:.5px solid var(--b1);border-radius:var(--dsw-radius-md);background:var(--bg1)}
[role="presentation"]:has(>.tbc-modal){padding-bottom:max(24px,var(--dsh-frame-overlay-top,24px),env(safe-area-inset-bottom,0px))}
[role="dialog"].tbc-modal{box-sizing:border-box;width:min(500px,100%);max-height:100%}
.tbc-modal *,.tbc-modal *::before,.tbc-modal *::after{box-sizing:border-box}.tbc-modal-content{min-height:0;overflow-y:auto;overscroll-behavior:contain}
.tbc-fl>span,.tbc-g2>span{width:100%;min-width:0}.tbc-input.tbc-input{display:flex;width:100%;min-width:0}.tbc-quick .tbc-input{flex:1 1 0;width:auto}
.tbc-in,.tbc-sel-trigger{box-sizing:border-box;width:100%;min-width:0;height:32px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);background:var(--bg1);color:var(--c1);font:inherit;font-size:13px}
.tbc-in:focus,.tbc-sel-trigger[aria-expanded=true]{border-color:var(--dsw-alias-state-business-primary);outline:none}textarea.tbc-in{height:auto;min-height:88px;padding:8px 10px;resize:vertical;line-height:20px}
span.tbc-sel-menu{display:flex;width:100%;min-width:0}.tbc-sel-trigger{display:flex;align-items:center;justify-content:space-between;gap:6px;text-align:left;cursor:pointer;transition:border-color .12s,background-color .12s}.tbc-sel-trigger:disabled{opacity:.5;cursor:default}
.tbc-sel-val{gap:6px;flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap}
.tbc-sel-chev{flex:none;color:var(--c3);transition:transform .14s}.tbc-sel-trigger[aria-expanded=true] .tbc-sel-chev{transform:rotate(180deg)}.tbc-g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.tbc-dk{flex:0 1 auto;min-width:84px;max-width:280px;overflow:hidden;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(22px + var(--dsh-content-font-delta-secondary,0px))}
.tbc-dp{gap:5px;min-width:0;max-width:100%;overflow:hidden;padding:0 7px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--c3);font:inherit;line-height:inherit;white-space:nowrap;cursor:pointer}
.tbc-di{flex:none;white-space:nowrap;font-weight:500;color:var(--c2)}.tbc-sp{flex:none;color:var(--b2)}.tbc-ds{flex:none}
.tbc-dx,.tbc-ac{padding:0;border:0;background:transparent;color:var(--c3);cursor:pointer}
.tbc-dx{flex:none;width:20px;height:20px;border-radius:var(--dsw-radius-xs)}.tbc-ac{width:calc(28px + var(--dsh-content-font-delta,0px));height:calc(28px + var(--dsh-content-font-delta,0px));border-radius:var(--dsw-radius-sm)}
.tbc-md{gap:12px;padding-bottom:4px}.tbc-fl{gap:5px;font-size:12px;color:var(--c2)}.tbc-fl-lbl{font-size:12px;font-weight:500;color:var(--c2)}.tbc-er,.tbc-mt{margin:0;font-size:12px}.tbc-mt{color:var(--c3)}
.tbc-set{gap:14px;max-width:560px}.tbc-set-head{gap:4px}.tbc-set-head h3{margin:0;font-size:18px;font-weight:700;color:var(--c1)}.tbc-set-head p{margin:0;font-size:13px;color:var(--c2)}
.tbc-set-card{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:12px 14px;border:.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l4));border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-card-fill))}
.tbc-set-copy{gap:3px}.tbc-set-copy strong{font-size:13px;font-weight:500;color:var(--c1)}.tbc-set-copy span{font-size:12px;color:var(--c3);line-height:1.45}
.tbc-hm-anchor{display:none}.tbc-hm-menu{position:absolute;left:0;right:0;bottom:calc(100% + 4px);z-index:68;box-sizing:border-box;display:flex;flex-direction:column;max-height:min(320px,45dvh);overflow-y:auto;overscroll-behavior:contain;padding:4px;border-radius:var(--dsw-radius-md);background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);backdrop-filter:var(--dsw-menu-backdrop-filter);box-shadow:var(--dsw-elevation-prominent);--dsw-elevation-stroke-color:var(--b1)}
.tbc-hm-title{padding:5px 8px 2px;font-size:11px;line-height:15px;color:var(--c3)}.tbc-hm-title:not(:first-child){margin-top:4px;padding-top:7px;border-top:.5px solid var(--b1)}
.tbc-hm-item{display:flex;align-items:center;gap:6px;width:100%;min-height:34px;padding:6px 8px;border:0;border-radius:var(--dsw-radius-md);background:transparent;color:var(--c1);font:inherit;font-size:13px;line-height:20px;text-align:left;cursor:pointer}.tbc-hm-item[aria-selected=true]{background:var(--hv)}
.tbc-hm-hash{flex:none;width:18px;text-align:center;color:var(--dsw-alias-menu-icon,var(--c3))}.tbc-hm-name{flex:none;max-width:55%}
.tbc-hm-meta{flex:none;gap:4px;font-size:12px;color:var(--c3)}.tbc-hm-desc{flex:1;text-align:right;font-size:12px;color:var(--c3)}
@media (hover:hover){[data-inspect-scope]:hover .tbc-ins{opacity:1}[data-task-board-section] .tbc-tr:hover{color:var(--c1)}[data-task-board-section] .tbc-tr:hover [data-row-part=icon]{color:var(--c2)}[data-tbc-row=mentioned] .tbc-ra{display:none}[data-tbc-row=mentioned]:hover .tbc-ra,[data-tbc-row=mentioned]:focus-within .tbc-ra{display:inline-flex}.tbc-bb:hover:not(:disabled),.tbc-sel-trigger:hover:not(:disabled){border-color:var(--dsw-alias-border-l3);background:var(--hv);color:var(--c1)}.tbc-tv-pill:hover,.tbc-ins:hover,.tbc-pill-sel:hover,.tbc-dp:hover,.tbc-dx:hover,.tbc-ac:hover{background:var(--hv);color:var(--c1)}}
@media (pointer:coarse){.tbc-bb{height:26px;padding:0 10px}}
@media (max-width:768px),(pointer:coarse){.tbc-hm-menu{background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));backdrop-filter:none;-webkit-backdrop-filter:none}.tbc-input{min-height:36px}.tbc-input input,.tbc-in,.tbc-sel-trigger{font-size:16px}.tbc-in,.tbc-sel-trigger{min-height:36px}}
@media (max-width:768px){.tbc-dk,.tbc-dp{flex-shrink:0;min-width:max-content;max-width:none;white-space:nowrap}.tbc-dk{align-self:center;line-height:normal}.tbc-dp{padding:0 5px;gap:4px}.tbc-dt-title,.tbc-ds,.tbc-dss{display:none}}
@media (max-width:600px){.tbc-g2{gap:8px}}
@container (max-width:460px){.tbc-dk,.tbc-dp{flex-shrink:0;min-width:max-content;max-width:none;white-space:nowrap}.tbc-dk{align-self:center;line-height:normal}.tbc-dp{padding:0 5px;gap:4px}.tbc-dt-title,.tbc-ds,.tbc-dss{display:none}}
@media (prefers-reduced-motion:reduce){.tbc-ins,.tbc-bb,.tbc-sel-chev,.tbc-sel-trigger{transition:none}}
.tbc-ins:focus-visible,.tbc-bb:focus-visible,.tbc-pill-sel:focus-visible,.tbc-dp:focus-visible,.tbc-dx:focus-visible,.tbc-ac:focus-visible,.tbc-sel-trigger:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}` },
    },
  }),
})
