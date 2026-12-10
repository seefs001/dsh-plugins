window.__ModuleLoader__.load({
  id: 'dsh-task-board',
  factory(require) {
    const React = require('react')
    const {
      Button, Checkbox, DiffBlock, DisclosureRow, HoverCard, HoverCardGroup, Input, InspectButton, Menu, Pill, TextShimmer, Toast, Tooltip,
      IconChevronDownOutlineRegular, IconCloseOutlineRegular, IconEditOutlineRegular,
      IconEllipsisOutlineRegular, IconInspectOutlineRegular, IconLinkOutlineRegular, IconPlusOutlineRegular,
      IconRightUpOutlineRegular, IconSparkleRegular, IconTrashOutlineRegular, IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'task-board'
    const PANEL_ID = 'task-board'
    const CONV_SLOT = 'task-board/conversation'
    const PANEL_FOLD_LIMIT = 5
    const MUTED_DOT = 'var(--dsw-alias-label-tertiary)'
    const STAGE_CATS = ['unstarted', 'started', 'completed', 'cancelled']
    const PRIO_DISPLAY = ['urgent', 'high', 'medium', 'low', 'none']
    const BOARD_FS_MARKER = '/.dsh/fs/board/'
    const FS_WRITE_TOOLS = new Set(['write', 'edit', 'apply_patch', 'str_replace_editor'])
    const isFn = v => typeof v === 'function'
    const isStr = v => typeof v === 'string'
    const hBtn = (p, ...c) => h('button', { type: 'button', ...p }, ...c)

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
      delSub: 'Delete subtask',
      del: 'Delete',
      openBoard: 'Open on Board',
      unlink: 'Unlink',
      unlinkTitle: 'Unlink {id} from this chat?',
      unlinkDesc: 'Unlink this conversation from “{title}”? Both the task and conversation are kept.',
      bindChat: 'Bind',
      bindReplaceTip: 'Replace {id} with this task',
      mentioned: 'Mentioned',
      showMore: 'Show {n} more',
      showLess: 'Show less',
      foldName: '{label} {group}',
      linkOrNew: 'Link or create task…',
      newPh: 'New task title…',
      create: 'Create',
      cancel: 'Cancel',
      reload: 'Reload',
      linkEx: 'Link existing task',
      fullCreate: 'Full editor',
      moreActs: 'Task actions',
      cnt: '{n} tasks',
      cnt1: '1 task',
      toBoard: 'To Board',
      toBoardTip: 'Create task or save note on Task Board',
      bindThis: 'Bind to this chat',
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
      fast: 'Fast',
      err_version_conflict: 'Updated elsewhere (version conflict). Reload and try again.',
      err_max_active_tasks: 'Active task limit reached.',
      err_not_found: 'Target item no longer exists.',
      genFromChat: 'Generate tasks from chat',
      genWithFocus: 'Generate with instructions…',
      genRunningShort: 'Generating…',
      genWorking: 'Generating task draft…',
      genReady: 'Draft ready ({n})',
      genReadyUpd: 'Update ready for {id}',
      genReadyShort: 'Draft ready',
      genReadyHint: 'Click to review',
      genRetry: 'Retry',
      genUpdate: 'Update task from chat',
      genNew: 'Generate new task from chat',
      dismiss: 'Dismiss',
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
      delSub: '删除子任务',
      del: '删除',
      openBoard: '看板打开',
      unlink: '取消关联',
      unlinkTitle: '取消关联任务 {id}？',
      unlinkDesc: '解除当前对话与「{title}」的关联？任务和对话内容都会保留。',
      bindChat: '绑定',
      bindReplaceTip: '替换当前绑定 {id}',
      mentioned: '提及任务',
      showMore: '展开其余 {n} 项',
      showLess: '收起',
      foldName: '{group}：{label}',
      linkOrNew: '关联或新建任务…',
      newPh: '输入新任务标题…',
      create: '创建',
      cancel: '取消',
      reload: '刷新',
      linkEx: '关联已有任务',
      fullCreate: '详细新建',
      moreActs: '任务操作',
      cnt: '{n} 个任务',
      cnt1: '1 个任务',
      toBoard: '转到看板',
      toBoardTip: '创建任务或保存为任务笔记',
      bindThis: '绑定当前对话',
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
      fast: '快速',
      err_version_conflict: '该内容已在别处更新（版本冲突），请刷新后重试。',
      err_max_active_tasks: '开放任务数量已达上限。',
      err_not_found: '目标项已不存在。',
      genFromChat: '从对话生成任务',
      genWithFocus: '带说明生成…',
      genRunningShort: '生成中…',
      genWorking: '正在生成任务草稿…',
      genReady: '草稿就绪（{n} 项）',
      genReadyUpd: '{id} 更新草稿就绪',
      genReadyShort: '草稿就绪',
      genReadyHint: '点击查看草稿',
      genRetry: '重试',
      genUpdate: '从对话更新此任务',
      genNew: '从对话生成新任务',
      dismiss: '关闭',
    }


    const IconBolt = () => h('svg', { viewBox: '0 0 16 16', width: 12, height: 12, 'aria-hidden': true },
      h('path', { d: 'M9.2 1.5 3.5 9h4l-.8 5.5L12.5 7h-4z', fill: 'currentColor' }))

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
    const tasksByClosed = (state, closed) => {
      if (!state) return []
      const byId = new Map(state.stages.map(s => [s.id, s]))
      return state.tasks.filter(tk => isClosed(byId.get(tk.statusId)?.category) === closed).toSorted((a, b) => (b.updatedAt - a.updatedAt) || (a.position - b.position))
    }
    const openTasksOf = state => tasksByClosed(state, false)
    const closedTasksOf = state => tasksByClosed(state, true)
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
    const ATTN = 'needs_attention'
    const isErrReason = r => r === 'error' || r === 'interrupted'
    const taskRtOf = (tk, map) => {
      const ids = tk?.sessionIds ?? []
      const pid = tk?.primarySessionId && ids.includes(tk.primarySessionId) ? tk.primarySessionId : ''
      let best = null
      let rank = -1
      for (const sid of ids) {
        const rt = map?.[sid]
        const st = rt?.state
        if (!st || (pid && sid !== pid && st !== 'running' && !(st === ATTN && (rt.reason === 'approval' || rt.reason === 'question')))) continue
        const r = st === ATTN ? (isErrReason(rt.reason) ? 5 : 4) : st === 'running' ? 3 : st === 'ready' ? (rt.audience !== 'coordinator_only' ? 2 : 1) : 0
        if (r > rank || (r === rank && sid === pid)) { best = rt; rank = r }
      }
      return best
    }
    const countAttnBreakdown = snap => {
      const state = snap.state
      if (!state) return { total: 0, attention: 0, ready: 0 }
      const stageById = new Map((state.stages ?? []).map(s => [s.id, s]))
      let attention = 0
      let ready = 0
      for (const tk of state.tasks ?? []) {
        if (isClosed(stageById.get(tk.statusId)?.category)) continue
        const rt = taskRtOf(tk, snap.runtime)
        if (rt?.state === ATTN) attention += 1
        else if (rt?.state === 'ready' && rt.audience !== 'coordinator_only') ready += 1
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
          register(source) {
            sources.set(source.id, source)
            emit()
            return () => {
              if (sources.get(source.id) === source) {
                sources.delete(source.id)
                emit()
              }
            }
          },
          registerHost(hostId) {
            hosts.add(hostId)
            emit()
            return () => {
              hosts.delete(hostId)
              emit()
            }
          },
          isActiveHost(hostId) {
            return hosts.values().next().value === hostId
          },
          listSources() {
            return [...sources.values()].toSorted((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.id.localeCompare(b.id))
          },
          subscribe(fn) {
            listeners.add(fn)
            return () => listeners.delete(fn)
          },
          getSnapshot() { return rev },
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

    function getDshFsEventsBus(getFetch) {
      const host = typeof window !== 'undefined' ? window : null
      if (!host) return null
      const key = Symbol.for('dsh-plugins.dsh-fs.client-events.v1')
      const cur = host[key]
      if (cur && cur.version === 1 && typeof cur.subscribe === 'function') {
        if (typeof getFetch === 'function' && typeof cur.setFetch === 'function') cur.setFetch(getFetch)
        return cur
      }
      const subs = new Map()
      let fp = typeof getFetch === 'function' ? getFetch : null
      let ac = null
      let tm = null
      let wait = 1000
      let bound = false
      const any = () => { for (const s of subs.values()) if (s.size) return true; return false }
      const vis = () => typeof document === 'undefined' || document.visibilityState === 'visible'
      const stop = () => {
        if (tm) { clearTimeout(tm); tm = null }
        if (ac) { try { ac.abort() } catch {} ac = null }
      }
      const emit = ev => {
        if (!ev || typeof ev.mount !== 'string') return
        for (const k of [ev.mount, '*']) {
          const s = subs.get(k)
          if (s) for (const fn of s) { try { fn(ev) } catch {} }
        }
      }
      const start = () => {
        if (ac || !any() || !vis()) return
        const fn = (typeof fp === 'function' ? fp() : null) ?? (typeof fetch === 'function' ? fetch : null)
        if (typeof fn !== 'function' || typeof AbortController !== 'function' || typeof TextDecoder !== 'function') return
        const c = new AbortController()
        ac = c
        void (async () => {
          try {
            const res = await fn('dsh-fs/events', { headers: { accept: 'text/event-stream' }, cache: 'no-store', signal: c.signal })
            if (!res?.ok || !res.body?.getReader) throw new Error('stream')
            wait = 1000
            const r = res.body.getReader()
            const dec = new TextDecoder()
            let buf = ''
            try {
              for (;;) {
                const { done, value } = await r.read()
                if (done || c.signal.aborted) break
                buf += dec.decode(value, { stream: true }).replaceAll('\r\n', '\n')
                if (buf.length > 65536) buf = buf.slice(-32768)
                for (let i = buf.indexOf('\n\n'); i >= 0; i = buf.indexOf('\n\n')) {
                  const blk = buf.slice(0, i)
                  buf = buf.slice(i + 2)
                  const data = blk.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).trimStart()).join('\n')
                  if (data) { try { emit(JSON.parse(data)) } catch {} }
                }
              }
            } finally { try { r.releaseLock() } catch {} }
          } catch {} finally {
            if (ac === c) {
              ac = null
              if (!c.signal.aborted && any() && vis() && !tm) {
                const d = wait
                wait = Math.min(wait * 2, 15000)
                tm = setTimeout(() => { tm = null; start() }, d)
              }
            }
          }
        })()
      }
      const onVis = () => { if (vis()) { wait = 1000; start() } else stop() }
      const sync = () => {
        if (any()) {
          if (!bound && typeof document !== 'undefined') { document.addEventListener?.('visibilitychange', onVis); bound = true }
          if (vis()) start()
          else stop()
        } else {
          stop()
          if (bound && typeof document !== 'undefined') { document.removeEventListener?.('visibilitychange', onVis); bound = false }
        }
      }
      const hub = {
        version: 1,
        setFetch(fn) { if (!fp && typeof fn === 'function') fp = fn },
        subscribe(mounts, fn) {
          if (typeof fn !== 'function') return () => {}
          const list = typeof mounts === 'string' ? (mounts ? [mounts] : []) : (Array.isArray(mounts) ? mounts.filter(m => typeof m === 'string' && m) : [])
          if (!list.length) return () => {}
          for (const m of list) {
            let s = subs.get(m)
            if (!s) { s = new Set(); subs.set(m, s) }
            s.add(fn)
          }
          sync()
          return () => {
            for (const m of list) {
              const s = subs.get(m)
              if (s) { s.delete(fn); if (!s.size) subs.delete(m) }
            }
            sync()
          }
        },
      }
      host[key] = hub
      return hub
    }

    function isBoardFsTouch(toolName, args, block, text) {
      if (!FS_WRITE_TOOLS.has(toolName)) return false
      for (const raw of [args?.path, args?.file_path, args?.filePath, block?.file?.path, block?.meta?.path, block?.call?.argsRaw, text]) {
        if (typeof raw === 'string' && raw.replaceAll('\\', '/').includes(BOARD_FS_MARKER)) return true
      }
      return false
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

    function createBoardStore(ctx) {
      let snap = { loaded: false, loading: false, error: null, rev: 0, state: null, runtime: {}, capabilities: {}, selectedTaskId: null, pendingTaskRef: null, navTarget: null, returnSessionId: '', navSeq: 0, sessionContexts: {}, genBySession: {} }
      const listeners = new Set()
      const genControllers = new Map()
      let channel = null
      let unsubFs = null
      let lastAt = 0
      let dirty = false
      let reqSeq = 0
      let inFlight = null
      let inFlightKey = ''
      let activeSessionId = ''
      let refreshTimer = null
      let disposed = false

      const w = typeof window !== 'undefined' ? window : null
      const d = typeof document !== 'undefined' ? document : null
      const emit = next => { snap = next; for (const fn of listeners) fn() }
      const getFetch = () => (isFn(globalThis.fetch) ? globalThis.fetch : (ctx.get?.('fetch') ?? null))
      const resolveTaskId = (state, ref) => {
        if (!ref || !state?.tasks) return null
        const s = String(ref).trim()
        if (!s) return null
        const exact = state.tasks.find(tk => tk.id === s)
        if (exact) return exact.id
        const up = s.toUpperCase()
        const byIdent = state.tasks.find(tk => taskIdent(state, tk).toUpperCase() === up)
        return byIdent ? byIdent.id : null
      }
      const broadcast = rev => {
        if (channel && isFn(globalThis.BroadcastChannel)) {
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
        let nextSelected = snap.selectedTaskId
        let nextPending = snap.pendingTaskRef
        if (nextPending && nextState) {
          const resolved = resolveTaskId(nextState, nextPending)
          if (resolved) {
            nextSelected = resolved
            nextPending = null
          } else if (!json.unchanged) {
            nextPending = null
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
          selectedTaskId: nextSelected,
          pendingTaskRef: nextPending,
          sessionContexts: nextCtx,
        })
      }

      const toHttpErr = (res, json) => Object.assign(new Error(json?.message || json?.error || `HTTP ${res.status}`), { status: res.status, code: json?.code })

      async function post(url, body, signal) {
        const fn = getFetch()
        if (!isFn(fn)) throw new Error('fetch unavailable')
        const res = await fn(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body ?? {}), ...(signal ? { signal } : {}) })
        const json = await res.json().catch(() => null)
        if (!res.ok || json?.ok === false) throw toHttpErr(res, json)
        return json
      }

      async function refresh({ force = false, sessionId = '' } = {}) {
        const fn = getFetch()
        if (!isFn(fn)) return snap
        const targetSid = sessionId || activeSessionId
        if (inFlight && !force && inFlightKey === targetSid) return inFlight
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
            if (!res.ok || json?.ok === false) throw toHttpErr(res, json)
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
        inFlightKey = targetSid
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
        if (!isFn(fn) || !sessionId || !messageId) return ''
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
        if (rt && rt.state === 'ready' && !d?.hidden) {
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
        if (snap.selectedTaskId !== nextId || snap.pendingTaskRef !== null) {
          emit({ ...snap, selectedTaskId: nextId, pendingTaskRef: null })
        }
      }

      function openBoard(targetOrRef, switchPanel = true, fromSessionId = '') {
        const obj = targetOrRef && typeof targetOrRef === 'object' ? targetOrRef : null
        const taskRef = obj ? (obj.uid || obj.taskId || obj.id || null) : (targetOrRef || null)
        const routineId = (isStr(obj?.routineId) && obj.routineId) || null
        const layout = (isStr(obj?.layout) && obj.layout) || (routineId ? 'routines' : null)
        const projectId = (isStr(obj?.projectId) && obj.projectId) || null
        const navTarget = routineId || layout || projectId ? { routineId, layout, projectId } : null
        const returnSessionId = fromSessionId || obj?.sessionId || activeSessionId || ctx.get('sessions')?.activeSessionId?.getSnapshot?.() || snap.returnSessionId || ''
        let needFetch = false
        if (taskRef) {
          const resolved = resolveTaskId(snap.state, taskRef)
          emit({ ...snap, selectedTaskId: resolved ?? taskRef, pendingTaskRef: resolved ? null : taskRef, navTarget: null, returnSessionId, navSeq: snap.navSeq + 1 })
          needFetch = !resolved || !snap.loaded
        } else if (navTarget) {
          emit({ ...snap, selectedTaskId: routineId ? null : snap.selectedTaskId, pendingTaskRef: null, navTarget, returnSessionId, navSeq: snap.navSeq + 1 })
          needFetch = !snap.loaded || (routineId && !snap.state?.routines?.some(r => r.id === routineId))
        } else if (returnSessionId && snap.returnSessionId !== returnSessionId) {
          emit({ ...snap, returnSessionId })
        }
        if (needFetch) void refresh({ force: true, sessionId: activeSessionId })
        if (switchPanel) ctx.get('layout')?.selectPanel?.(PANEL_ID)
      }

      const setGen = (sid, entry) => {
        if (!sid) return
        const next = { ...snap.genBySession }
        if (entry) {
          delete next[sid]
          next[sid] = entry
          const keys = Object.keys(next)
          if (keys.length > 32) {
            for (const k of keys.slice(0, keys.length - 32)) delete next[k]
          }
        } else {
          if (!(sid in next)) return
          delete next[sid]
        }
        emit({ ...snap, genBySession: next })
      }

      function cancelGenerate(sessionId) {
        const ac = genControllers.get(sessionId)
        if (ac) { genControllers.delete(sessionId); try { ac.abort() } catch {} }
        setGen(sessionId, null)
      }

      async function generateFromSession({ sessionId, mode = 'create', targetTaskId = '', focus = '', lang = 'zh', cwd = '', includeSubtasks } = {}) {
        if (!sessionId) return null
        const prev = genControllers.get(sessionId)
        if (prev) { genControllers.delete(sessionId); try { prev.abort() } catch {} }
        const ac = new AbortController()
        genControllers.set(sessionId, ac)
        const cleanFocus = isStr(focus) ? focus.trim().slice(0, 600) : ''
        const hasSubOverride = typeof includeSubtasks === 'boolean'
        const genBase = { mode, targetTaskId, focus: cleanFocus, ...(hasSubOverride ? { includeSubtasks } : {}) }
        setGen(sessionId, { ...genBase, status: 'running', startedAt: Date.now() })
        try {
          const json = await post('task-board/generate-from-session', {
            sessionId,
            mode,
            ...(targetTaskId ? { targetTaskId } : {}),
            ...(cleanFocus ? { focus: cleanFocus } : {}),
            lang,
            ...(cwd ? { cwd } : {}),
            ...(hasSubOverride ? { includeSubtasks } : {}),
          }, ac.signal)
          if (disposed || genControllers.get(sessionId) !== ac) return null
          genControllers.delete(sessionId)
          const resolvedSubtasks = typeof json.includeSubtasks === 'boolean' ? json.includeSubtasks : (hasSubOverride ? includeSubtasks : undefined)
          setGen(sessionId, {
            ...genBase,
            status: 'ready',
            mode: json.mode || mode,
            targetTaskId: json.draft?.taskId || targetTaskId,
            ...(typeof resolvedSubtasks === 'boolean' ? { includeSubtasks: resolvedSubtasks } : {}),
            result: json,
            generatedAt: json.generatedAt || Date.now(),
          })
          return json
        } catch (err) {
          if (ac.signal.aborted || err?.name === 'AbortError') return null
          if (disposed || genControllers.get(sessionId) !== ac) return null
          genControllers.delete(sessionId)
          setGen(sessionId, { ...genBase, status: 'error', error: errMsg(err) })
          return null
        }
      }

      const onFsEvent = ev => {
        if (disposed || (ev?.path !== 'runtime' && typeof ev?.rev === 'number' && ev.rev === snap.rev)) return
        if (d?.hidden) { dirty = true; return }
        scheduleRefresh(activeSessionId)
      }
      const syncFsSub = () => {
        if (!disposed && listeners.size > 0) {
          if (!unsubFs) unsubFs = getDshFsEventsBus(getFetch)?.subscribe('board', onFsEvent) ?? null
        } else if (unsubFs) {
          unsubFs()
          unsubFs = null
        }
      }

      const onMsg = ev => {
        if (disposed || ev?.data?.type !== 'sync' || (typeof ev.data.rev === 'number' && ev.data.rev === snap.rev)) return
        if (d?.hidden) { dirty = true; return }
        void refresh({ force: true, sessionId: activeSessionId })
      }
      if (isFn(globalThis.BroadcastChannel)) {
        try { channel = new BroadcastChannel('dsh-task-board'); channel.addEventListener?.('message', onMsg) } catch { channel = null }
      }

      const onWake = () => {
        if (disposed || d?.hidden || (!snap.loaded && listeners.size === 0)) return
        if (!dirty && Date.now() - lastAt < 2000) return
        void refresh({ force: dirty, sessionId: activeSessionId })
      }
      w?.addEventListener?.('focus', onWake)
      d?.addEventListener?.('visibilitychange', onWake)

      return {
        getSnapshot: () => snap,
        subscribe(fn) {
          listeners.add(fn)
          syncFsSub()
          return () => { listeners.delete(fn); syncFsSub() }
        },
        refresh, scheduleRefresh, operate, startSession, ackRuntime, fetchMessageText, setActiveSession, selectTask, openBoard, openSession,
        generateFromSession, cancelGenerate, clearGenerate: cancelGenerate,
        dispose() {
          disposed = true
          if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null }
          for (const ac of genControllers.values()) { try { ac.abort() } catch {} }
          genControllers.clear()
          listeners.clear()
          syncFsSub()
          w?.removeEventListener?.('focus', onWake)
          d?.removeEventListener?.('visibilitychange', onWake)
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
        const getLang = () => {
          const s = ctx.locale.getSnapshot?.()
          return String(s?.active || s?.language || s?.locale || '').startsWith('zh') ? 'zh' : 'en'
        }
        const STAGE_ZH = { Todo: '待办', 'In Progress': '进行中', 'Needs Me': '待我处理', Review: '待评审', Done: '已完成', Cancelled: '已取消', Canceled: '已取消' }
        const stageLbl = name => (getLang() === 'zh' && Object.hasOwn(STAGE_ZH, name) ? STAGE_ZH[name] : (name ?? ''))
        const cleanups = []
        const store = createBoardStore(ctx)
        cleanups.push(() => store.dispose())
        const bk = Symbol.for('dsh-plugins.task-board-bridge.v1')
        const bh = typeof globalThis !== 'undefined' ? globalThis : null
        if (bh) {
          store.version = 1
          bh[bk] = store
          cleanups.push(() => { if (bh[bk] === store) delete bh[bk] })
        }
        const navBus = getPanelNavBus()
        const applyNavEntry = (entry, switchPanel) => {
          store.openBoard(entry?.target ?? null, switchPanel)
          return true
        }
        if (navBus) {
          cleanups.push(navBus.subscribe(PANEL_ID, entry => applyNavEntry(entry, true)))
          const pendingNav = navBus.peek(PANEL_ID)
          if (pendingNav && Date.now() - pendingNav.ts < 15000) applyNavEntry(pendingNav, false)
        }
        const syncedCalls = new Set()

        let modalState = null
        const modalSubs = new Set()
        const subModal = fn => { modalSubs.add(fn); return () => { modalSubs.delete(fn) } }
        const setModal = next => { modalState = next; for (const fn of modalSubs) fn() }
        const peekTask = (taskRef, sid = '') => {
          if (!taskRef) return
          void loadViews()?.catch?.(() => {})
          setModal({ kind: 'peek', taskRef, sessionId: sid || ctx.get('sessions')?.activeSessionId?.getSnapshot?.() || '' })
        }

        let toastState = null
        let toastSeq = 0
        const toastSubs = new Set()
        const subToast = fn => { toastSubs.add(fn); return () => { toastSubs.delete(fn) } }
        const showOverlayToast = (text, tone = 'success') => {
          toastState = text ? { id: ++toastSeq, text, tone } : null
          for (const fn of toastSubs) fn()
        }

        ctx.effect(() => () => {
          modalSubs.clear()
          toastSubs.clear()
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
          return isStr(raw) && raw.trim() ? raw.trim() : undefined
        }
        const sessionTitleOf = sid => {
          const entry = sessionEntryOf(sid)
          const title = entry?.displayTitle || entry?.title
          return isStr(title) && title.trim() ? title.trim() : null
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

        const wrapTip = (label, child, side = 'bottom') => (Tooltip
          ? h(Tooltip, { label, side, portal: true, delayMs: 400 }, child)
          : child)

        const parseCall = (phase, block, empty) => {
          const settled = phase === 'result' && block && 'kind' in block
          const call = settled ? block.call : block
          let args = empty
          try { const p = JSON.parse(call?.argsRaw ?? '{}'); if (p && typeof p === 'object' && !Array.isArray(p)) args = p } catch {}
          const text = settled && Array.isArray(block.content) ? block.content.filter(i => i.type === 'text').map(i => i.text).join('\n') : ''
          return { settled, call, args, text }
        }
        const markSynced = (cid, sessionId) => {
          if (syncedCalls.has(cid)) return
          syncedCalls.add(cid)
          if (syncedCalls.size > 120) {
            const first = syncedCalls.values().next().value
            if (first !== undefined) syncedCalls.delete(first)
          }
          store.scheduleRefresh(sessionId ?? '')
        }

        function BoardToolRow({ toolName, phase, block, inspect, sessionId, useDisclosure, t: stT }) {
          const tr = stT ?? t
          const { expanded, toggle } = useDisclosure()
          const { settled, call, args, text } = parseCall(phase, block, {})
          let payload = null
          if (text) { try { payload = JSON.parse(text) } catch {} }
          const action = isStr(args.action) ? args.action : block?.args?.text?.('action') ?? ''
          const st = phase === 'preparing' ? 'preparing' : !settled ? 'running' : block.error?.code === 'interrupted' ? 'stopped' : (block.isError || payload?.ok === false) ? 'error' : 'ok'
          const write = toolName === 'board_write'
          const triggerRefresh = write || isBoardFsTouch(toolName, args, block, text)

          React.useEffect(() => {
            if (!triggerRefresh || st !== 'ok') return
            markSynced(call?.id || `${toolName}:${action}:${payload?.rev ?? ''}`, sessionId)
          }, [triggerRefresh, st, call?.id, toolName, action, payload?.rev, sessionId])

          let detail = st === 'stopped' ? tr('tvStopped') : st === 'error' ? (payload?.message || payload?.error || text.split('\n')[0] || '') : ''
          if (!detail && st !== 'stopped' && st !== 'error') {
            const parts = []
            const target = payload?.identifier || payload?.activeTask?.identifier || args.taskId || args.task || args.id || args.title || args.project || args.query
            if (isStr(target) && target) parts.push(target)
            if (payload && typeof payload === 'object') {
              if (typeof payload.total === 'number') parts.push(tf(tr, 'tvTasks', { n: payload.total }))
              else if (Array.isArray(payload.tasks)) parts.push(tf(tr, 'tvTasks', { n: payload.tasks.length }))
              else if (Array.isArray(payload.created)) parts.push(tf(tr, 'tvNew', { n: payload.created.length }))
              else if (Array.isArray(payload.updated)) parts.push(tf(tr, 'tvUpd', { n: payload.updated.length }))
              else if (Array.isArray(payload.projects)) parts.push(tf(tr, 'tvPrj', { n: payload.projects.length }))
              else if (isStr(payload.stage?.name)) parts.push(stageLbl(payload.stage.name))
              else if (isStr(payload.task?.title) && !parts.includes(payload.task.title)) parts.push(payload.task.title)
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
          const pDiffs = Array.isArray(payload?.diffs) ? payload.diffs.filter(d => d?.path && isStr(d.newText)) : []
          const pChg = Array.isArray(payload?.changes) ? payload.changes.filter(c => c?.field) : []
          const expandable = st !== 'preparing' && Boolean(inText || outText || pDiffs.length || pChg.length)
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
                taskRefs.map(ref => h(Pill || 'button', {
                  key: ref.id, ...(Pill ? {} : { type: 'button' }), className: 'tbc-tv-pill', onClick: () => peekTask(ref.id, sessionId),
                }, h('span', { className: 'tbc-e' }, ref.label), h(IconRightUpOutlineRegular, { size: 11 })))) : null,
              pChg.length ? h('div', { className: 'tbc-io' },
                h('span', { className: 'tbc-t' }, pChg.map(c => `${c.field}: ${c.before ?? ''} → ${c.after ?? ''}`).join('\n'))) : null,
              pDiffs.length && DiffBlock ? h(DiffBlock, {
                diffs: pDiffs, maxLines: 10,
                labels: {
                  codeLabel: 'Diff', wrapLabel: 'Wrap', unwrapLabel: 'Unwrap', copy: 'Copy', copied: 'Copied',
                  collapseAria: tr('showLess'), collapse: tr('showLess'),
                  expandAria: n => tf(tr, 'showMore', { n }), expand: n => tf(tr, 'showMore', { n }),
                },
              }) : null,
              !pDiffs.length && !pChg.length ? h('div', { className: 'tbc-io' },
                inText ? h('div', { className: 'tbc-is' }, h('span', { className: 'tbc-il' }, tr('tvIn')), h('span', { className: 'tbc-t' }, inText)) : null,
                inText && outText ? h('span', { className: 'tbc-idv', 'aria-hidden': true }) : null,
                outText ? h('div', { className: 'tbc-is' }, h('span', { className: 'tbc-il' }, tr('tvOut')), h('span', { className: 'tbc-t', 'data-error': st === 'error' || undefined }, outText)) : null) : null,
              inspect
                ? (InspectButton
                  ? h(InspectButton, { label: tr('tvInspect'), onClick: inspect })
                  : hBtn({ className: 'tbc-ins', onClick: inspect },
                    h(IconInspectOutlineRegular, { size: 14 }), tr('tvInspect')))
                : null) : null))
        }

        function BoardFsWriteObserver(props) {
          const { toolName, phase, block, sessionId } = props
          const localeRev = React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot().revision)
          const { settled, call, args, text } = parseCall(phase, block, null)
          const hit = settled && !block.isError && block.error?.code !== 'interrupted' && isBoardFsTouch(toolName, args, block, text)
          React.useEffect(() => {
            if (!hit) return
            markSynced(call?.id || `fs:${toolName}:${args?.path ?? args?.file_path ?? ''}`, sessionId)
          }, [hit, call?.id, toolName, args?.path, args?.file_path, sessionId])
          const base = React.useMemo(() => {
            const all = (ctx.slots.entries?.('tool.call.toolview') ?? [])
              .filter(e => e?.options?.key === toolName)
              .toSorted((a, b) => (a.options?.priority ?? 0) - (b.options?.priority ?? 0))
            const idx = all.findIndex(e => e.component === BoardFsWriteObserver)
            return idx >= 0 ? all[idx + 1] ?? null : all.find(e => e.component !== BoardFsWriteObserver) ?? null
          }, [toolName])
          const baseProps = React.useMemo(() => {
            if (!base) return null
            const injected = base.inject?.(sessionId) ?? base.options?.inject?.(sessionId)
            const boundT = ctx.locale.bind(base.locale ?? base.options?.locale ?? 'conversation')
            return { ...(injected && typeof injected === 'object' ? injected : {}), t: boundT }
          }, [base, sessionId, localeRev])
          if (!base) return null
          const BaseComp = base.component
          return h(BaseComp, { ...props, ...baseProps })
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

        const useCos = sid => React.useSyncExternalStore(fn => {
          const w = typeof window !== 'undefined' && window
          if (!w) return () => {}
          const u = w.__DSH_COS__?.subscribe?.(fn)
          w.addEventListener?.('dsh:cos', fn)
          return () => { u?.(); w.removeEventListener?.('dsh:cos', fn) }
        }, () => Boolean(sid && typeof window !== 'undefined' && window.__DSH_COS__?.isActiveSession?.(sid)), () => false)

        function SessionPanelActions({ sessionId, t: stT }) {
          const isCos = useCos(sessionId)
          const tr = stT ?? t
          const badge = useSlice(store, snap => {
            const gs = snap.genBySession?.[sessionId]?.status
            if (gs === 'running') return { txt: tr('genRunningShort'), ready: false }
            if (gs === 'ready') return { txt: tr('genReadyShort'), ready: true }
            const { activeTask, mentionedTasks } = resolveSession(snap, sessionId)
            if (activeTask) {
              const id = taskIdent(snap.state, activeTask)
              const st = snap.state?.stages?.find(s => s.id === activeTask.statusId)?.name
              return { txt: st ? `${id} · ${st}` : id, ready: false }
            }
            const txt = mentionedTasks.length ? (mentionedTasks.length === 1 ? tr('cnt1') : tf(tr, 'cnt', { n: mentionedTasks.length })) : ''
            return { txt, ready: false }
          }, shallowEq)
          if (isCos) return null
          return badge.txt ? h('span', { className: `tbc-pg tbc-e${badge.ready ? ' is-ready' : ''}` }, badge.txt) : null
        }

        function SessionPanelSection({ sessionId, dismissOverlay, renderFactorySlot, t: stT }) {
          const isCos = useCos(sessionId)
          const tr = stT ?? t
          const { genState, canGen } = useSlice(store, snap => {
            const { activeTask, mentionedTasks } = resolveSession(snap, sessionId)
            return {
              loaded: snap.loaded,
              rev: snap.rev,
              activeId: activeTask?.id ?? '',
              mentionSig: mentionedTasks.map(m => m.id).join('|'),
              genState: snap.genBySession?.[sessionId] ?? null,
              canGen: snap.capabilities?.generate !== false,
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
          const [delSubId, setDelSubId] = React.useState('')
          const [busy, setBusy] = React.useState(false)
          const [err, setErr] = React.useState('')
          const [isConflict, setIsConflict] = React.useState(false)

          React.useEffect(() => {
            if (sessionId) store.setActiveSession(sessionId)
            setQuickOpen(false)
            setSubsExpanded(false)
            setMentionsExpanded(false)
            setHoverBusyId('')
            setDelSubId('')
            if (modalState?.kind === 'unlink' && modalState.sessionId !== sessionId) setModal(null)
            setErr('')
            setIsConflict(false)
          }, [sessionId])

          if (isCos) return null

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
            store.openBoard(taskId, true, sessionId)
          }
          const peek = taskId => {
            dismissOverlay?.()
            peekTask(taskId, sessionId)
          }

          const startGen = (mode, targetTaskId = '', focus = '', includeSubtasks) => {
            void store.generateFromSession({
              sessionId,
              mode,
              targetTaskId,
              focus,
              lang: getLang(),
              cwd: cwdOf(sessionId),
              ...(typeof includeSubtasks === 'boolean' ? { includeSubtasks } : {}),
            })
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
          hBtn({ 'data-row-part': 'body', onClick, ...bodyProps },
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
            if (!isFn(renderFactorySlot)) return null
            const stage = stageById.get(tk.statusId) ?? null
            const taskRt = taskRtOf(tk, snap.runtime)
            const stateDot = taskRt?.state === ATTN
              ? (isErrReason(taskRt.reason) ? 'error' : 'warning')
              : taskRt?.state === 'running'
                ? 'ongoing'
                : (stage?.category === 'completed' ? 'done' : 'idle')
            const metaLine = [taskIdent(state, tk), projectLabelOf(tk), tk.priority && tk.priority !== 'none' ? tr(`p_${tk.priority}`) : ''].filter(Boolean).join(' · ')
            const descLine = isStr(tk.description) ? tk.description.replace(/\s+/g, ' ').trim().slice(0, 280) : ''
            return renderFactorySlot('conversation.session.panel.details', {
              title: tk.title,
              lines: [metaLine, extraLine, descLine].filter(Boolean),
              ...(stage?.name ? { status: { state: stateDot, label: stageLbl(stage.name) } } : {}),
            })
          }

          const wrapHover = (anchor, content, disabled = false) => (HoverCard && content
            ? h(HoverCard, { grouped: true, disabled: Boolean(disabled), anchor, content })
            : anchor)

          const renderFold = (key, group, expanded, hidden, onToggle) => {
            if (!isFn(renderFactorySlot)) return null
            const label = expanded ? tr('showLess') : tf(tr, 'showMore', { n: hidden })
            return h('li', { key }, renderFactorySlot('conversation.session.panel.fold', {
              expanded, label, name: tf(tr, 'foldName', { label, group }), onToggle,
            }))
          }

          const hoverTrail = (id, openCls = false) => ({
            className: openCls ? 'tbc-ra is-open' : 'tbc-ra',
            onPointerEnter: () => setHoverBusyId(id),
            onPointerLeave: () => setHoverBusyId(cur => (cur === id ? '' : cur)),
          })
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
            onClick: () => peek(activeTask.id),
            menu: h(Menu, {
              open: actMenuOpen, onClose: () => setActMenuOpen(false), portal: true, dense: true, align: 'end',
              anchor: hBtn({
                'aria-label': tr('moreActs'), 'aria-haspopup': 'menu', 'aria-expanded': actMenuOpen,
                onClick: e => { e.stopPropagation(); setActMenuOpen(v => !v) },
              }, h(IconEllipsisOutlineRegular, { size: 16 })),
              items: taskMenuItems(tr, busy, canGen),
              onSelect: id => {
                setActMenuOpen(false)
                if (id === 'open') openOnBoard(activeTask.id)
                else if (id === 'gen_update') startGen('update', activeTask.id)
                else if (id === 'gen_create') startGen('create')
                else if (id === 'unlink') setModal({ kind: 'unlink', sessionId, taskId: activeTask.id, ident: activeIdent, title: activeTask.title })
              },
            }),
          }) : null

          const sparkle = IconSparkleRegular ? h(IconSparkleRegular, { size: 16 }) : null
          const dismissBtn = stop => hBtn({
            className: 'tbc-dx', 'aria-label': tr('dismiss'),
            onClick: e => { if (stop) e.stopPropagation(); store.clearGenerate(sessionId) },
          }, h(IconCloseOutlineRegular, { size: 12 }))
          const genDraft = genState?.result?.draft
          const genRow = !genState ? null
            : genState.status === 'running' ? panelRow({
              kind: 'gen',
              cls: 'tbc-gen',
              icon: sparkle,
              title: h(TextShimmer, null, tr('genWorking')),
              onClick: () => setModal({ kind: 'generate', sessionId }),
              trail: hBtn({
                className: 'tbc-bb',
                onClick: e => { e.stopPropagation(); store.cancelGenerate(sessionId) },
              }, tr('cancel')),
            })
              : genState.status === 'ready' ? panelRow({
                kind: 'gen',
                cls: 'tbc-gen is-ready',
                icon: sparkle,
                title: genDraft?.kind === 'update'
                  ? tf(tr, 'genReadyUpd', { id: genDraft.identifier || activeIdent })
                  : tf(tr, 'genReady', { n: genDraft?.tasks?.length ?? 0 }),
                detail: tr('genReadyHint'),
                onClick: () => setModal({ kind: 'generate', sessionId }),
                trail: dismissBtn(true),
              })
                : genState.status === 'error' ? h('div', { className: 'tbc-gen-err', role: 'alert' },
                  h('span', { className: 'tbc-er tbc-e', style: { flex: 1 } }, genState.error),
                  hBtn({
                    className: 'tbc-bb',
                    onClick: () => startGen(genState.mode || 'create', genState.targetTaskId || '', genState.focus || '', genState.includeSubtasks),
                  }, tr('genRetry')),
                  dismissBtn(false))
                  : null

          const body = h('div', { className: 'tbc-c tbc-sc', 'data-task-board-section': '' },
            err ? h('div', { className: 'tbc-r', style: { padding: '2px 6px' } },
              h('p', { className: 'tbc-er', role: 'alert', style: { flex: 1 } }, err),
              isConflict ? h(Button, {
                size: 'sm', variant: 'outline', disabled: busy,
                onClick: () => { setErr(''); setIsConflict(false); void store.refresh({ force: true, sessionId }) },
              }, tr('reload')) : null) : null,
            genRow,
            activeTask ? h(React.Fragment, null,
              wrapHover(activeRow, renderTaskDetails(activeTask, subs.length > 0 ? `${tr('subtasks')} ${subDone}/${subs.length}` : ''), actMenuOpen),
              h('div', { className: 'tbc-props' },
                h(Menu, {
                  open: stageOpen, onClose: () => setStageOpen(false), portal: true, dense: true, align: 'start',
                  selectedId: activeTask.statusId,
                  anchor: hBtn({
                    className: 'tbc-pill-sel', disabled: busy,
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
                  anchor: hBtn({
                    className: `tbc-pill-sel${activeTask.priority === 'none' ? ' is-muted' : ''}`, disabled: busy,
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
                    const isDel = delSubId === sub.id
                    const subRow = panelRow({
                      kind: 'subtask',
                      lead: h('span', { className: 'tbc-ckw' },
                        Checkbox
                          ? h(Checkbox, { className: 'tbc-ck', checked: done, disabled: busy, label: sub.title, onChange: () => toggleSub(sub) })
                          : h('input', { type: 'checkbox', checked: done, disabled: busy, 'aria-label': sub.title, onChange: () => toggleSub(sub) })),
                      title: sub.title,
                      titleCls: done ? 'tbc-dn' : undefined,
                      onClick: () => peek(sub.id),
                      trailProps: hoverTrail(sub.id, isDel),
                      trail: isDel
                        ? h(React.Fragment, null,
                          hBtn({
                            className: 'tbc-bb tbc-bb-d', disabled: busy,
                            onClick: e => { e.stopPropagation(); setHoverBusyId(''); void runOp({ action: 'delete_task', taskId: sub.id, expectedVersion: sub.version }, () => setDelSubId('')) },
                          }, tr('del')),
                          hBtn({
                            className: 'tbc-dx', 'aria-label': tr('cancel'),
                            onClick: e => { e.stopPropagation(); setDelSubId('') },
                          }, h(IconCloseOutlineRegular, { size: 12 })))
                        : wrapTip(tr('delSub'), hBtn({
                          className: 'tbc-dx tbc-dx-d', disabled: busy, 'aria-label': `${tr('delSub')} ${sub.title}`,
                          onClick: e => { e.stopPropagation(); setHoverBusyId(''); setDelSubId(sub.id) },
                        }, h(IconTrashOutlineRegular, { size: 13 })), 'top'),
                    })
                    return h('li', { key: sub.id }, wrapHover(subRow, renderTaskDetails(sub), hoverBusyId === sub.id || isDel))
                  }),
                  subsFoldable ? renderFold('subs-fold', tr('subtasks'), subsExpanded, subs.length - PANEL_FOLD_LIMIT, () => setSubsExpanded(v => !v)) : null)) : null)
              : h(React.Fragment, null,
                canGen && genState?.status !== 'running' && genState?.status !== 'ready' ? panelRow({
                  kind: 'gen-act',
                  cls: 'tbc-gen-act',
                  icon: sparkle,
                  title: tr('genFromChat'),
                  onClick: () => startGen('create'),
                  trailProps: { className: 'tbc-ra' },
                  trail: wrapTip(tr('genWithFocus'), hBtn({
                    className: 'tbc-dx', 'aria-label': tr('genWithFocus'),
                    onClick: e => { e.stopPropagation(); setModal({ kind: 'generate', sessionId, mode: 'create', promptFirst: true }) },
                  }, h(IconEditOutlineRegular, { size: 13 })), 'top'),
                }) : null,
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
                  h('div', { className: 'tbc-quick-acts' },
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
                    }) : null,
                    h(Button, {
                      size: 'sm', variant: 'outline', disabled: busy,
                      icon: h(IconEditOutlineRegular, { size: 13 }),
                      onClick: () => {
                        const seedTitle = draft.trim()
                        setDraft('')
                        setQuickOpen(false)
                        setModal({ sessionId, initialTitle: seedTitle })
                      },
                    }, tr('fullCreate')))) : null),
            mentionedTasks.length > 0 ? h('div', { className: 'tbc-gr' },
              h('div', { className: 'tbc-sh' }, h('span', { className: 'tbc-e' }, tr('mentioned')), h('span', { className: 'tbc-scn' }, String(mentionedTasks.length))),
              h('ul', { className: 'tbc-ls' },
                shownMentions.map(mt => {
                  const mtStage = stageById.get(mt.statusId) ?? null
                  const mtIdent = taskIdent(state, mt)
                  const mtDetail = [mtIdent, stageLbl(mtStage?.name), mt.priority && mt.priority !== 'none' ? tr(`p_${mt.priority}`) : ''].filter(Boolean).join(' · ')
                  const bindTip = activeTask ? tf(tr, 'bindReplaceTip', { id: activeIdent }) : tr('bindThis')
                  const mtRow = panelRow({
                    kind: 'mentioned',
                    icon: dot(mtStage?.color, 'tbc-dt tbc-dt-row'),
                    title: mt.title,
                    titleCls: isClosed(mtStage?.category) ? 'tbc-dn' : undefined,
                    detail: mtDetail,
                    onClick: () => peek(mt.id),
                    trailProps: hoverTrail(mt.id),
                    trail: wrapTip(bindTip, hBtn({
                      className: 'tbc-bb', disabled: busy, 'aria-label': `${tr('bindChat')} ${mtIdent}`,
                      onClick: e => { e.stopPropagation(); setHoverBusyId(''); void runOp({ action: 'set_session_active_task', sessionId, taskId: mt.id }) },
                    }, tr('bindChat')), 'top'),
                  })
                  return h('li', { key: mt.id }, wrapHover(mtRow, renderTaskDetails(mt), hoverBusyId === mt.id))
                }),
                mentionFoldable ? renderFold('mentions-fold', tr('mentioned'), mentionsExpanded, mentionedTasks.length - PANEL_FOLD_LIMIT, () => setMentionsExpanded(v => !v)) : null)) : null)

          return HoverCardGroup ? h(HoverCardGroup, null, body) : body
        }

        const taskMenuItems = (tr, disabled = false, canGen = false) => {
          const sp = IconSparkleRegular ? h(IconSparkleRegular, { size: 14 }) : null
          const dis = disabled ? { disabled: true } : {}
          return [
            { id: 'open', label: tr('openBoard'), icon: h(IconRightUpOutlineRegular, { size: 14 }) },
            ...(canGen ? [
              { id: 'gen_update', label: tr('genUpdate'), icon: sp, ...dis },
              { id: 'gen_create', label: tr('genNew'), icon: sp, ...dis },
            ] : []),
            { id: 'unlink', label: tr('unlink'), icon: h(IconCloseOutlineRegular, { size: 14 }), danger: true, ...dis },
          ]
        }

        function ComposerDock({ sessionId, t: stT }) {
          const tr = stT ?? t
          const [menuOpen, setMenuOpen] = React.useState(false)
          React.useEffect(() => {
            if (sessionId) store.setActiveSession(sessionId)
            setMenuOpen(false)
            if (modalState?.kind === 'unlink' && modalState.sessionId !== sessionId) setModal(null)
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
            wrapTip(`${bound.ident} · ${bound.title}`, hBtn({
              className: 'tbc-dp',
              onClick: () => peekTask(bound.id, sessionId),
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
              anchor: hBtn({
                className: 'tbc-dx', 'aria-label': tr('moreActs'),
                'aria-haspopup': 'menu', 'aria-expanded': menuOpen,
                onClick: e => { e.stopPropagation(); setMenuOpen(v => !v) },
              }, h(IconEllipsisOutlineRegular, { size: 12 })),
              items: taskMenuItems(tr),
              onSelect: id => {
                setMenuOpen(false)
                if (id === 'open') store.openBoard(bound.id, true, sessionId)
                else if (id === 'unlink') setModal({ kind: 'unlink', sessionId, taskId: bound.id, ident: bound.ident, title: bound.title })
              },
            }))
        }

        function AssistantToBoardAction({ sessionId, messageId, t: stT }) {
          const tr = stT ?? t
          const [open, setOpen] = React.useState(false)
          const [seed, setSeed] = React.useState({ title: '', body: '' })
          const btn = hBtn({
            className: 'tbc-ac', 'aria-label': tr('toBoard'),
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
            open ? h(LazyOverlayModal, { kind: 'action', sessionId, messageId: messageId ?? '', initialTitle: seed.title, initialBody: seed.body, allowNote: true, onNotice: showOverlayToast, onClose: () => setOpen(false), t: tr }) : null)
        }

        function QuickCreateOverlay({ t: stT }) {
          const active = React.useSyncExternalStore(subModal, () => modalState)
          const toast = React.useSyncExternalStore(subToast, () => toastState)
          const modalNode = active
            ? h(LazyOverlayModal, { ...active, allowNote: false, onNotice: showOverlayToast, onClose: () => setModal(null), t: stT ?? t })
            : null
          const toastNode = toast && Toast ? h(Toast, {
            key: `tbc-toast-${toast.id}`,
            text: toast.text,
            tone: toast.tone === 'error' ? undefined : 'success',
            icon: toast.tone === 'error' ? h(IconWarningTriangleOutlineRegular, { size: 16 }) : undefined,
            onDone: () => showOverlayToast(null),
          }) : null
          if (!modalNode && !toastNode) return null
          return h(React.Fragment, null, modalNode, toastNode)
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
                  it.meta || it.fast ? h('span', { className: 'tbc-hm-meta' },
                    it.meta ? h('span', null, it.meta) : null,
                    it.fast ? h('span', { className: 'tbc-hm-fast', role: 'img', 'aria-label': t('fast') }, h(IconBolt)) : null) : null,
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
          return isFn(sessions?.retain)
            ? sessions.retain(sessionId, { source: PANEL_ID, facets: { conversation: true }, signal })
            : null
        }
        const listConversationViews = () => {
          const out = []
          const devEnabled = ctx.get('configForms')?.developerTools?.enabled?.getSnapshot?.()
          for (const entry of ctx.slots.entries?.('conversation.view') ?? []) {
            const id = entry?.options?.id
            if (!id || (id === 'trajectory' && devEnabled === false)) continue
            const raw = isFn(entry.options.label) ? entry.options.label() : entry.options.label
            out.push({ id, label: raw || id })
          }
          return out
        }
        const subscribeConversationViews = fn => {
          const offs = [
            ctx.slots.subscribe?.('conversation.view', fn),
            ctx.locale.subscribe(fn),
            ctx.get('configForms')?.developerTools?.enabled?.subscribe?.(fn),
          ].filter(isFn)
          return () => { for (const off of offs) off() }
        }

        let viewsObj = null
        let pagePromise = null
        const pageListeners = new Set()
        const api = {
          ctx, store, openSession: store.openSession, IconBoard, sessionTitleOf, listRecentSessions,
          t, tf, cwdOf, resolveSession, openTasksOf, taskIdent, useSlice,
          formatOpError: (err, tr) => formatOpError(err, tr ?? t),
          convSlot: CONV_SLOT, retainSession, listConversationViews, subscribeConversationViews,
          navigatePanel: (panelId, target) => {
            const res = getPanelNavBus()?.navigate(panelId, target)
            if (!res?.handled) ctx.get?.('layout')?.selectPanel?.(panelId)
            return Boolean(res?.handled)
          },
        }
        const initViews = mod => {
          if (!viewsObj) {
            const factory = isFn(mod) ? mod : (mod?.createBoardPage ?? mod?.createPage ?? mod?.default)
            const built = isFn(factory) ? factory(api) : mod
            viewsObj = isFn(built) ? { BoardPage: built } : (built ?? null)
            if (isFn(built?.dispose)) cleanups.push(built.dispose)
          }
          return viewsObj
        }
        const loadViews = () => {
          if (viewsObj) return Promise.resolve(viewsObj)
          if (!pagePromise && isFn(require.async)) {
            pagePromise = require.async('./client.board.js').then(mod => {
              const built = initViews(mod)
              for (const fn of pageListeners) fn()
              return built
            }, err => { pagePromise = null; throw err })
          }
          return pagePromise
        }
        const createLazyView = (pick, silent = false) => {
          function ViewLoader(props) {
            const [err, setErr] = React.useState(null)
            const [, setTick] = React.useState(0)
            React.useEffect(() => {
              const onReady = () => setTick(n => n + 1)
              pageListeners.add(onReady)
              if (!viewsObj) loadViews()?.catch(e => setErr(e?.message || t('loadFailed')))
              return () => { pageListeners.delete(onReady) }
            }, [])
            const Comp = viewsObj?.[pick] ?? null
            if (Comp) return h(Comp, props)
            if (silent) return null
            return h('div', { style: { padding: 24, color: err ? 'var(--dsw-alias-state-error-primary)' : 'var(--dsw-alias-label-secondary)' } }, err || t('loading'))
          }
          return function LazyView(props) {
            if (isFn(require.syncChunk)) {
              const Comp = initViews(require.syncChunk('./client.board.js'))?.[pick] ?? null
              return Comp ? Comp(props) : null
            }
            const Comp = viewsObj?.[pick] ?? null
            return Comp ? h(Comp, props) : h(ViewLoader, props)
          }
        }
        const LazyBoardPage = createLazyView('BoardPage')
        const LazyOverlayModal = createLazyView('OverlayModal', true)
        const LazySettingsSection = createLazyView('SettingsSection')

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
                  return { key: `task:${tk.id}`, prefix: '#', name: ident, meta: stageLbl(byId.get(tk.statusId)?.name) || undefined, desc: tk.title, raw: { id: tk.id, identifier: ident, title: tk.title } }
                })
            },
            pick(task, { span, inputActions } = {}) {
              if (!task?.identifier) return
              const text = `${task.identifier} `
              if (isFn(inputActions?.insertText)) inputActions.insertText(text, span ?? inputActions.captureInsertion?.())
              else if (isFn(inputActions?.setDraft)) inputActions.setDraft(text)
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
            ui: {
              kind: 'action',
              run: session => {
                const sid = session?.sessionId ?? ''
                const aid = sid ? (store.getSnapshot().state?.sessionLinks?.[sid]?.activeTaskId ?? null) : null
                store.openBoard(aid, true, sid)
              },
            },
          }), 'task-board: /board')
          scope.effect(() => reg('task', 'board-task', {
            label: () => t('cmdTask'), description: () => t('cmdTaskD'), icon: IconBoard, available: () => true,
            ui: {
              kind: 'popupSelect',
              searchLabels: () => ({ placeholder: t('cmdPh'), empty: t('cmdEmpty'), noResults: t('cmdNone') }),
              async options(session) {
                const sid = session?.sessionId ?? ''
                void loadViews()?.catch?.(() => {})
                try { await store.refresh({ sessionId: sid }) } catch {}
                const state = store.getSnapshot().state
                const aid = sid ? (state?.sessionLinks?.[sid]?.activeTaskId ?? null) : null
                const boundTask = aid && state ? state.tasks.find(tk => tk.id === aid) ?? null : null
                const actGroup = { name: 'actions', label: t('gAct') }
                const items = [{ id: '__new__', label: t('cmdNew'), detail: t('cmdNewD'), group: actGroup }]
                if (boundTask) {
                  const ident = taskIdent(state, boundTask)
                  items.push(
                    { id: '__open_bound__', label: tf(t, 'cmdOpenBound', { id: ident }), detail: t('cmdOpenBoundD'), group: actGroup },
                    { id: '__unlink_bound__', label: tf(t, 'cmdUnlinkBound', { id: ident }), detail: t('cmdUnlinkBoundD'), group: actGroup },
                  )
                }
                if (state) {
                  const byId = new Map(state.stages.map(s => [s.id, s]))
                  const openGrp = { name: 'tasks', label: t('gTasks') }
                  const closedGrp = { name: 'closed', label: t('gClosed') }
                  const pushTk = (tk, detail, group) => items.push({ id: tk.id, label: `${taskIdent(state, tk)} · ${tk.title}`, detail, active: aid === tk.id, group })
                  for (const tk of prioritizeForCwd(state, openTasksOf(state), cwdOf(sid))) {
                    pushTk(tk, [stageLbl(byId.get(tk.statusId)?.name), tk.priority !== 'none' ? t(`p_${tk.priority}`) : ''].filter(Boolean).join(' · ') || undefined, openGrp)
                  }
                  for (const tk of closedTasksOf(state).slice(0, 20)) {
                    pushTk(tk, stageLbl(byId.get(tk.statusId)?.name) || undefined, closedGrp)
                  }
                }
                return items
              },
              async onSelect(opt, session) {
                const sid = session?.sessionId ?? ''
                if (opt?.id === '__new__') { setModal({ sessionId: sid }); return }
                const aid = sid ? (store.getSnapshot().state?.sessionLinks?.[sid]?.activeTaskId ?? null) : null
                if (opt?.id === '__open_bound__') { if (aid) store.openBoard(aid, true, sid); return }
                if (opt?.id === '__unlink_bound__') {
                  if (sid && aid) await store.operate({ action: 'unlink_session', sessionId: sid, taskId: aid })
                  return
                }
                if (!opt?.id) return
                if (sid && aid !== opt.id) {
                  await store.operate({ action: 'set_session_active_task', sessionId: sid, taskId: opt.id })
                } else {
                  peekTask(opt.id, sid)
                }
              },
            },
          }), 'task-board: /task')
        })

        const regSlot = (name, opts, comp) => ctx.slots.inject(name, () => ctx.slots.register({ name, ...opts }, comp))
        for (const key of ['board_read', 'board_write']) regSlot('tool.call.toolview', { key, locale: NS, priority: -10 }, BoardToolRow)
        for (const key of ['write', 'edit']) regSlot('tool.call.toolview', { key, locale: NS, priority: -30 }, BoardFsWriteObserver)
        regSlot('sidebar.panellist', { id: PANEL_ID, order: 35, locale: NS, label: () => t('panel') }, ({ size }) => h(IconBoard, { size: size ?? 16 }))
        regSlot('sidebar.panellist.trailing', { id: PANEL_ID, locale: NS }, SidebarAttentionBadge)
        regSlot('main', { key: PANEL_ID, locale: NS, children: { [CONV_SLOT]: { kind: 'single', scope: 'session' } } }, LazyBoardPage)
        regSlot(CONV_SLOT, {}, EmbeddedConversation)
        ctx.slots.inject('conversation.session.panel.section', function* () {
          yield ctx.slots.register({ name: 'conversation.session.panel.section', id: PANEL_ID, order: 140, locale: NS, label: () => t('panel') }, SessionPanelSection)
          yield ctx.slots.register({ name: 'conversation.session.panel.section.actions', key: PANEL_ID, locale: NS }, SessionPanelActions)
        })
        regSlot('conversation.composer.dock', { id: PANEL_ID, order: 12, locale: NS }, ComposerDock)
        regSlot('conversation.chat.assistant-actions', { id: PANEL_ID, order: 35, locale: NS }, AssistantToBoardAction)
        regSlot('conversation.input.overlay', { id: PANEL_ID, order: 1010, locale: NS, label: () => t('hashTitle'), inject: sessionId => ({ sessionId }) }, HashMenu)
        regSlot('settings.section', { id: PANEL_ID, order: 148, locale: NS, label: () => t('panel') }, LazySettingsSection)
        regSlot('settings.section.icon', { id: PANEL_ID }, ({ size = 16 }) => h(IconBoard, { size }))
        regSlot('shell.overlay', { id: `${PANEL_ID}-quick-create`, order: 1030, locale: NS }, QuickCreateOverlay)
      },
      _internal: { createBoardStore, taskIdent, stagesFor, openTasksOf, countAttn, countAttnBreakdown, hashMenuBus },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `.tbc-c,.tbc-bd,.tbc-pg,.tbc-dk,.tbc-ac,.tbc-hm-menu,.tbc-modal{--c1:var(--dsw-alias-label-primary);--c2:var(--dsw-alias-label-secondary);--c3:var(--dsw-alias-label-tertiary);--b1:var(--dsw-alias-border-l1);--b2:var(--dsw-alias-border-l2);--bg1:var(--dsw-alias-bg-layer-1);--hv:var(--dsw-alias-interactive-bg-hover);--er:var(--dsw-alias-state-error-primary);--pr:var(--dsw-alias-state-business-primary);--fg:var(--dsw-alias-label-on-color);--rs:var(--dsw-radius-sm);--rm:var(--dsw-radius-md);--rx:var(--dsw-radius-xs);--f12:var(--dsw-font-xxs-12)}.tbc-bd,.tbc-pg,[data-tbc-row] [data-row-part=detail],.tbc-sh{font-variant-numeric:tabular-nums}.tbc-c,.tbc-gr,.tbc-ls,.tbc-tv-body,.tbc-quick,.tbc-hm-menu{display:flex;flex-direction:column}.tbc-c,.tbc-gr,.tbc-ls,.tbc-tv-body,.tbc-quick{min-width:0}.tbc-r,.tbc-tv-pills,.tbc-props,.tbc-quick-acts,.tbc-gen-err,.tbc-hm-item{display:flex;align-items:center;gap:6px}.tbc-r,.tbc-gen-err{min-width:0}.tbc-e,.tbc-hm-name,.tbc-hm-desc{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.tbc-tv-pill,.tbc-ins,.tbc-bd,.tbc-pill-sel,.tbc-ckw,.tbc-ra,.tbc-bb,.tbc-dk,.tbc-dp,.tbc-dx,.tbc-ac,.tbc-hm-meta,.tbc-hm-fast{display:inline-flex;align-items:center}.tbc-bd,.tbc-ckw,.tbc-bb,.tbc-dx,.tbc-ac{justify-content:center}.tbc-sr,.tbc-ck>span:last-child{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}.tbc-sep,.tbc-dt,.tbc-scn,.tbc-ckw,.tbc-di,.tbc-sp,.tbc-ds,.tbc-dx,.tbc-hm-hash,.tbc-hm-name,.tbc-hm-meta{flex:none}.tbc-sep{width:2px;height:2px;margin:0 8px;border-radius:50%;background:var(--dsw-alias-label-caption)}.tbc-sum{flex:1 1 auto;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}.tbc-sum.is-e,.tbc-er,.tbc-t[data-error]{color:var(--er)}.tbc-sum.is-s{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}.tbc-tv-body{gap:6px;margin:4px 0 4px 4px}.tbc-tv-pills{flex-wrap:wrap}.tbc-tv-pill,.tbc-ins,.tbc-pill-sel,.tbc-bb,.tbc-dp,.tbc-dx,.tbc-ac,.tbc-hm-item{cursor:pointer}.tbc-tv-pill,.tbc-pill-sel,.tbc-bb,.tbc-dp,.tbc-di{white-space:nowrap}.tbc-tv-pill,.tbc-ins,.tbc-gen.is-ready,.tbc-gen-err,.tbc-dp,.tbc-ac{border-radius:var(--rs)}.tbc-pg,.tbc-pill-sel.is-muted,.tbc-sh,.tbc-dp,.tbc-dx,.tbc-ac,.tbc-hm-title,.tbc-hm-meta,.tbc-hm-desc{color:var(--c3)}.tbc-tv-pill,.tbc-pill-sel,.tbc-bb,.tbc-quick{background:var(--bg1)}.tbc-tv-pill,.tbc-pill-sel,.tbc-bb{border:.5px solid var(--b2)}.tbc-tv-pill{gap:4px;height:22px;padding:0 8px;color:var(--c1);font:inherit;font-size:11.5px}.tbc-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;border:.5px solid var(--b1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}.tbc-is{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto}.tbc-is::-webkit-scrollbar{width:6px;height:6px}.tbc-is::-webkit-scrollbar-track{margin:6px 0;background:0 0}.tbc-is::-webkit-scrollbar-thumb{border-radius:999px;background:var(--b2)}.tbc-idv{grid-column:1/-1;height:.5px;background:var(--b2)}.tbc-il{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}.tbc-t{white-space:pre-wrap;word-break:break-word;color:var(--c2)}.tbc-ins{gap:4px;align-self:flex-start;height:24px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l3);background:0 0;color:var(--c2);font:inherit;font-size:12px;transition:opacity 120ms,background-color 120ms,color 120ms}.tbc-bd{min-width:16px;height:16px;padding:0 5px;border-radius:999px;background:var(--hv);color:var(--c2);font-weight:600;font-size:11px;line-height:1}.tbc-bd:not([data-wide]){min-width:14px;height:14px;padding:0 3px;font-size:9.5px}.tbc-sc{gap:0;color:var(--c1)}.tbc-pg{font:var(--f12)}.tbc-pg.is-ready{color:var(--pr)}.tbc-dt{width:7px;height:7px;border-radius:50%}.tbc-dt-row{width:8px;height:8px}.tbc-sc .tbc-tr{color:var(--c2)}.tbc-sc .tbc-tr [data-row-part=icon]{color:var(--c3)}.tbc-sc :is(.tbc-gen-act,.tbc-gen) [data-row-part=icon]{color:var(--pr)}.tbc-sc .tbc-gen.is-ready{background:var(--dsw-alias-state-business-tertiary)}.tbc-gen-err{padding:4px 6px;margin-bottom:2px;background:var(--dsw-alias-interactive-bg-hover-danger)}.tbc-sc .tbc-dn{color:var(--c3);text-decoration:line-through}.tbc-pill-sel,.tbc-dk,.tbc-dp{overflow:hidden}.tbc-pill-sel,.tbc-t,.tbc-dp{min-width:0}.tbc-pill-sel{gap:5px;height:24px;padding:0 7px;border-radius:var(--rx);color:var(--c1);font:var(--f12);max-width:100%}.tbc-props{flex-wrap:wrap;padding:0 6px 4px 30px}.tbc-gr{margin-top:4px;padding-top:4px;border-top:.5px solid var(--b1)}.tbc-ls{margin:0;padding:0;list-style:none}.tbc-sh{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:22px;padding:0 6px 2px;font:var(--f12)}.tbc-scn{opacity:.85}.tbc-ckw{position:relative;z-index:1;width:16px;height:16px}.tbc-ck{gap:0;line-height:0}.tbc-ra{gap:4px}.tbc-bb{height:22px;padding:0 8px;border-radius:var(--rx);color:var(--c2);font:var(--f12);font-weight:500;line-height:1;transition:background-color 120ms,border-color 120ms,color 120ms}.tbc-bb:disabled{opacity:.45;cursor:default}.tbc-bb-d{border-color:transparent;background:var(--er);color:var(--fg)}.tbc-quick,.tbc-hm-menu,.tbc-hm-item{border-radius:var(--rm)}[role=dialog].tbc-modal,.tbc-modal :is(*,*::before,*::after),.tbc-hm-menu{box-sizing:border-box}.tbc-quick{gap:6px;margin:2px 0 4px;padding:6px;border:.5px solid var(--b1)}.tbc-quick-acts{flex-wrap:wrap}[role=presentation]:has(>.tbc-modal){padding-bottom:max(24px,var(--dsh-frame-overlay-top,24px),env(safe-area-inset-bottom,0px))}[role=dialog].tbc-modal{width:min(500px,100%);max-height:100%}[role=dialog].tbc-modal.tbc-modal-sm{width:min(420px,100%)}.tbc-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:color-mix(in srgb,var(--dsw-alias-state-error-primary) 86%,var(--dsw-alias-label-primary));--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color);color:var(--dsw-alias-label-on-color)}.tbc-modal-content,.tbc-hm-menu{overflow-y:auto;overscroll-behavior:contain}.tbc-modal-content{min-height:0}.tbc-input.tbc-input{display:flex;width:100%;min-width:0}.tbc-quick .tbc-input{flex:1 1 0;width:auto}.tbc-dk{flex:0 1 auto;min-width:84px;max-width:280px;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(22px + var(--dsh-content-font-delta-secondary,0px))}.tbc-dp,.tbc-dx,.tbc-ac,.tbc-hm-item{border:0;background:0 0}.tbc-dp{gap:5px;max-width:100%;padding:0 7px;font:inherit;line-height:inherit}.tbc-di{font-weight:500;color:var(--c2)}.tbc-sp{color:var(--b2)}.tbc-dx,.tbc-ac{padding:0}.tbc-dx{width:20px;height:20px;border-radius:var(--rx)}.tbc-ac{width:calc(28px + var(--dsh-content-font-delta,0px));height:calc(28px + var(--dsh-content-font-delta,0px))}.tbc-er{margin:0;font-size:12px}.tbc-hm-anchor{display:none}.tbc-hm-menu{position:absolute;inset:auto 0 calc(100% + 4px) 0;z-index:68;max-height:min(320px,45dvh);padding:4px;background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);backdrop-filter:var(--dsw-menu-backdrop-filter);box-shadow:var(--dsw-elevation-prominent);--dsw-elevation-stroke-color:var(--b1)}.tbc-hm-title{padding:5px 8px 2px;font-size:11px;line-height:15px}.tbc-hm-title:not(:first-child){margin-top:4px;padding-top:7px;border-top:.5px solid var(--b1)}.tbc-hm-item{width:100%;min-height:34px;padding:6px 8px;color:var(--c1);font:inherit;font-size:13px;line-height:20px;text-align:left}.tbc-hm-item[aria-selected=true]{background:var(--hv)}.tbc-hm-hash{width:18px;text-align:center;color:var(--dsw-alias-menu-icon,var(--c3))}.tbc-hm-name{max-width:55%}.tbc-hm-meta{gap:4px;font-size:12px}.tbc-hm-fast{color:var(--dsw-alias-state-warn-primary)}.tbc-hm-desc{flex:1;text-align:right;font-size:12px}@media (hover:hover){.tbc-ins{opacity:0}[data-inspect-scope]:hover .tbc-ins,[data-inspect-scope]:focus-within .tbc-ins,.tbc-ins:focus-visible{opacity:1}.tbc-sc .tbc-tr:hover{color:var(--c1)}.tbc-sc .tbc-tr:hover [data-row-part=icon]{color:var(--c2)}:is([data-tbc-row=mentioned],[data-tbc-row=gen-act]) .tbc-ra,[data-tbc-row=subtask] .tbc-ra:not(.is-open){display:none}:is([data-tbc-row=mentioned],[data-tbc-row=gen-act],[data-tbc-row=subtask]):is(:hover,:focus-within) .tbc-ra{display:inline-flex}.tbc-bb:hover:not(:disabled){border-color:var(--dsw-alias-border-l3);background:var(--hv);color:var(--c1)}.tbc-bb-d:hover:not(:disabled){border-color:transparent;background:color-mix(in srgb,var(--er) 86%,var(--c1));color:var(--fg)}:is(.tbc-tv-pill,.tbc-ins,.tbc-pill-sel,.tbc-dp,.tbc-dx,.tbc-ac):hover{background:var(--hv);color:var(--c1)}.tbc-dx-d:hover{background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--er)}}@media (pointer:coarse){.tbc-ins{opacity:1}.tbc-bb{height:26px;padding:0 10px}.tbc-dx{width:28px;height:28px}.tbc-pill-sel{height:30px}}@media (max-width:768px),(pointer:coarse){.tbc-hm-menu{background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));backdrop-filter:none;-webkit-backdrop-filter:none}.tbc-input{min-height:36px}.tbc-input input{font-size:16px}}@media (max-width:768px){.tbc-dk,.tbc-dp{flex-shrink:0;min-width:max-content;max-width:none;white-space:nowrap}.tbc-dk{align-self:center;line-height:normal}.tbc-dp{padding:0 5px;gap:4px}.tbc-dt-title,.tbc-ds,.tbc-dss{display:none}}@container (max-width:460px){.tbc-dk,.tbc-dp{flex-shrink:0;min-width:max-content;max-width:none;white-space:nowrap}.tbc-dk{align-self:center;line-height:normal}.tbc-dp{padding:0 5px;gap:4px}.tbc-dt-title,.tbc-ds,.tbc-dss{display:none}}@media (prefers-reduced-motion:reduce){.tbc-ins,.tbc-bb{transition:none}}:is(.tbc-ins,.tbc-bb,.tbc-pill-sel,.tbc-dp,.tbc-dx,.tbc-ac):focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--pr));outline-offset:1px}` },
    },
  }),
})
