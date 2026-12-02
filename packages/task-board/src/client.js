window.__ModuleLoader__.load({
  id: 'dsh-task-board',
  factory(require) {
    const React = require('react')
    const {
      Button, DisclosureRow, Input, InspectButton, Modal, TextShimmer,
      IconCloseOutlineRegular, IconEditOutlineRegular, IconPlusOutlineRegular, IconRightUpOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'task-board'
    const PANEL_ID = 'task-board'
    const STAGE_CATS = ['unstarted', 'started', 'completed', 'cancelled']
    const PRIORITIES = ['none', 'low', 'medium', 'high', 'urgent']

    const EN = {
      panel: 'Task Board',
      loading: 'Loading…',
      loadFailed: 'Could not load Task Board',
      attn: '{n} tasks need attention',
      tvRead: 'Task Board',
      tvWrite: 'Task Board write',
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
      mentioned: 'Mentioned',
      newPh: 'New task title…',
      create: 'Create',
      saving: 'Saving…',
      cancel: 'Cancel',
      linkEx: 'Link existing task…',
      cnt: '{n} tasks',
      cnt1: '1 task',
      toBoard: 'To Board',
      toBoardTip: 'Create task or save note on Task Board',
      modalTitle: 'Send to Task Board',
      quickTitle: 'New Task',
      mCreate: 'Create Task',
      mNote: 'Save as Note',
      fTitle: 'Title',
      fDesc: 'Description',
      fPrj: 'Project',
      fPrjAuto: 'Current workspace (auto)',
      fTask: 'Target task',
      fNote: 'Note',
      bindThis: 'Bind to this chat',
      noTasks: 'No tasks yet.',
      saveNote: 'Save note',
      reqTitle: 'Title is required.',
      reqNote: 'Note is required.',
      reqTask: 'Select a task.',
      cmdBoard: 'Open Task Board',
      cmdTask: 'Task',
      cmdTaskD: 'Link, open, or create a task',
      cmdPh: 'Search open tasks…',
      cmdEmpty: 'No open tasks.',
      cmdNone: 'No matching tasks.',
      cmdNew: '+ New task',
      cmdNewD: 'Create task for this chat',
      gAct: 'Actions',
      gTasks: 'Open tasks',
      hashTitle: 'Tasks',
    }

    const ZH = {
      panel: '任务看板',
      loading: '正在加载…',
      loadFailed: '加载任务看板失败',
      attn: '{n} 个待处理',
      tvRead: '任务看板',
      tvWrite: '任务看板写入',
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
      mentioned: '提及任务',
      newPh: '输入新任务标题…',
      create: '创建',
      saving: '保存中…',
      cancel: '取消',
      linkEx: '关联已有任务…',
      cnt: '{n} 个任务',
      cnt1: '1 个任务',
      toBoard: '转到看板',
      toBoardTip: '创建任务或保存为任务笔记',
      modalTitle: '发送到任务看板',
      quickTitle: '新建任务',
      mCreate: '创建任务',
      mNote: '存为笔记',
      fTitle: '标题',
      fDesc: '描述',
      fPrj: '项目',
      fPrjAuto: '当前工作区（自动）',
      fTask: '目标任务',
      fNote: '笔记',
      bindThis: '绑定当前对话',
      noTasks: '暂无任务。',
      saveNote: '保存笔记',
      reqTitle: '请输入标题。',
      reqNote: '请输入笔记。',
      reqTask: '请选择任务。',
      cmdBoard: '打开任务看板',
      cmdTask: '任务',
      cmdTaskD: '关联、打开或新建任务',
      cmdPh: '搜索未完成任务…',
      cmdEmpty: '暂无未完成任务。',
      cmdNone: '无匹配任务。',
      cmdNew: '+ 新建任务',
      cmdNewD: '新建并关联当前对话',
      gAct: '操作',
      gTasks: '进行中任务',
      hashTitle: '任务',
    }

    const CSS = '.tbc-c{display:flex;flex-direction:column;min-width:0}.tbc-r{display:flex;align-items:center;gap:6px;min-width:0}.tbc-e{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.tbc-b0{margin:0;padding:0;border:0;background:0 0;font:inherit;cursor:pointer}.tbc-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}.tbc-sum{flex:1 1 auto;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}.tbc-sum.is-e,.tbc-er,.tbc-t[data-error]{color:var(--dsw-alias-state-error-primary)}.tbc-sum.is-s{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}.tbc-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}.tbc-is{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto}.tbc-idv{grid-column:1/-1;height:.5px;background:var(--dsw-alias-border-l2)}.tbc-il{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}.tbc-t{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}.tbc-bd{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 5px;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#f2994a) 20%,transparent);color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary,#f2994a));font:600 11px/1 inherit;font-variant-numeric:tabular-nums}.tbc-bd:not([data-wide]){position:absolute;top:2px;right:2px;min-width:14px;height:14px;padding:0 3px;font-size:10px}.tbc-sc{gap:8px;font-size:12px;color:var(--dsw-alias-label-primary)}.tbc-pg,.tbc-sh,.tbc-mt,.tbc-ds{color:var(--dsw-alias-label-tertiary)}.tbc-pg{font-size:11px;max-width:140px}.tbc-cd{gap:8px;padding:10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-module-platform)}.tbc-id{flex:none;font:600 11px/1 var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);color:var(--dsw-alias-label-tertiary)}.tbc-ti{flex:1;font-size:13px;font-weight:500}.tbc-dt{width:7px;height:7px;flex:none;border-radius:50%}.tbc-g2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.tbc-in{box-sizing:border-box;width:100%;min-width:0;height:28px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px}textarea.tbc-in{height:auto;min-height:84px;padding:8px 10px;resize:vertical;line-height:1.5}.tbc-sb{gap:4px;padding-top:4px;border-top:.5px solid var(--dsw-alias-border-l1)}.tbc-sh{display:flex;justify-content:space-between;font-size:11px}.tbc-sb input[type=checkbox]{margin:0;flex:none;cursor:pointer;accent-color:var(--dsw-alias-brand-primary)}.tbc-sbb{flex:1;text-align:left;color:var(--dsw-alias-label-primary)}.tbc-sbb.is-d{color:var(--dsw-alias-label-tertiary);text-decoration:line-through}.tbc-mn{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,6px);background:0 0;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;cursor:pointer;white-space:nowrap}.tbc-mn:disabled{opacity:.45;cursor:not-allowed}.tbc-mr{padding:5px 7px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-module-platform)}.tbc-mb{display:flex;align-items:center;gap:5px;flex:1;color:inherit;text-align:left}.tbc-dk{display:inline-flex;align-items:center;min-width:0;max-width:280px;overflow:hidden;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-bg-module-platform);font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:20px}.tbc-dp{display:inline-flex;align-items:center;gap:5px;flex:1;padding:1px 6px 1px 8px;color:var(--dsw-alias-label-secondary);line-height:inherit}.tbc-di{flex:none;font-weight:600;color:var(--dsw-alias-label-primary)}.tbc-dx{display:inline-flex;align-items:center;justify-content:center;flex:none;width:20px;height:20px;margin-right:2px;border-radius:var(--dsw-radius-xs,4px);color:var(--dsw-alias-label-tertiary)}.tbc-sp{flex:none;color:var(--dsw-alias-label-caption)}.tbc-ds{flex:none}.tbc-ac{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 8px;border-radius:var(--dsw-radius-sm,8px);color:var(--dsw-alias-label-secondary);font-size:12px;white-space:nowrap}.tbc-md{gap:10px}.tbc-ts{display:inline-flex;gap:4px;padding:3px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-module-platform);align-self:flex-start}.tbc-tb{padding:4px 10px;border-radius:var(--dsw-radius-xs,6px);color:var(--dsw-alias-label-secondary);font-size:12px}.tbc-tb[aria-pressed=true]{background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-weight:500}.tbc-fl{gap:5px;font-size:12px;color:var(--dsw-alias-label-secondary)}.tbc-er,.tbc-mt{margin:0;font-size:12px}@media (hover:hover){.tbc-mn:hover:not(:disabled),.tbc-dp:hover,.tbc-dx:hover,.tbc-ac:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.tbc-ac{opacity:.55;transition:opacity 120ms}[data-turn-tail]:is(:hover,:focus-within) .tbc-ac,.tbc-ac:is(:hover,:focus-visible){opacity:1}}@media (max-width:600px){.tbc-dk{max-width:168px}.tbc-ds,.tbc-dss{display:none}}.tbc-b0:focus-visible,.tbc-mn:focus-visible,.tbc-in:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}'

    const IconBoard = ({ size = 16 }) => h('svg', {
      width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
    },
    h('rect', { x: 3, y: 3.5, width: 18, height: 17, rx: 2.5 }),
    h('rect', { x: 6, y: 7, width: 3.5, height: 9.5, rx: 1 }),
    h('rect', { x: 10.25, y: 7, width: 3.5, height: 6.5, rx: 1 }),
    h('rect', { x: 14.5, y: 7, width: 3.5, height: 10.5, rx: 1 }))

    const isClosed = cat => cat === 'completed' || cat === 'cancelled'
    const errMsg = e => (e instanceof Error ? e.message : String(e))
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
    const resolveSession = (snap, sid) => {
      const state = snap.state
      const sctx = sid ? snap.sessionContexts?.[sid] : null
      const tasks = state?.tasks ?? []
      const aid = (sid ? state?.sessionLinks?.[sid]?.activeTaskId : null) ?? sctx?.activeTaskId ?? sctx?.activeTask?.id ?? null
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
    const countAttn = snap => (snap.state?.tasks ?? []).reduce((n, tk) =>
      n + (tk.sessionIds?.some(s => snap.runtime?.[s]?.state === 'needs_attention' || snap.runtime?.[s]?.state === 'ready') ? 1 : 0), 0)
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
        const csid = sid || json.sessionContext?.sessionId
        if (csid && json.sessionContext !== undefined) {
          const merged = { ...snap.sessionContexts, [csid]: json.sessionContext }
          const keys = Object.keys(merged)
          nextCtx = keys.length <= 64 ? merged : Object.fromEntries(keys.slice(-64).map(k => [k, merged[k]]))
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
        if (!res.ok || json?.ok === false) throw new Error(json?.error || json?.message || `HTTP ${res.status}`)
        return json
      }

      async function refresh({ force = false, sessionId = '' } = {}) {
        const fn = getFetch()
        if (typeof fn !== 'function') return snap
        const key = `${force ? 1 : 0}:${sessionId}`
        if (inFlight && inFlightKey === key && !force) return inFlight
        const seq = ++reqSeq
        lastAt = Date.now()
        dirty = false
        if (!snap.loading) emit({ ...snap, loading: true })
        const p = new URLSearchParams()
        if (!force && snap.rev > 0 && snap.state) p.set('sinceRev', String(snap.rev))
        if (sessionId) p.set('sessionId', sessionId)
        const qs = p.toString()
        const run = (async () => {
          try {
            const res = await fn(qs ? `task-board/state?${qs}` : 'task-board/state', { cache: 'no-store' })
            const json = await res.json().catch(() => null)
            if (!res.ok || json?.ok === false) throw new Error(json?.error || json?.message || `HTTP ${res.status}`)
            if (!disposed && seq >= reqSeq) applyJson(json, sessionId)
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

      async function operate(op) {
        const json = await post('task-board/op', op)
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

      function openSession(sessionId) {
        if (!sessionId) return
        ctx.get('uiWorkspace')?.openSession?.(sessionId)
        void ackRuntime(sessionId)
      }

      async function startSession(payload) {
        const json = await post('task-board/start-session', payload)
        applyJson(json, json?.sessionId ?? '')
        broadcast(snap.rev)
        if (json?.sessionId) openSession(json.sessionId)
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
        void refresh({ force: true })
      }
      if (typeof BroadcastChannel === 'function') {
        try { channel = new BroadcastChannel('dsh-task-board'); channel.addEventListener?.('message', onMsg) } catch { channel = null }
      }

      const onWake = () => {
        if (disposed || (typeof document !== 'undefined' && document.hidden) || (!snap.loaded && listeners.size === 0)) return
        if (!dirty && Date.now() - lastAt < 2000) return
        void refresh({ force: dirty })
      }
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('focus', onWake)
      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') document.addEventListener('visibilitychange', onWake)

      return {
        getSnapshot: () => snap,
        subscribe(fn) { listeners.add(fn); return () => { listeners.delete(fn) } },
        refresh, operate, startSession, ackRuntime, selectTask, openBoard, openSession,
        dispose() {
          disposed = true
          listeners.clear()
          if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') window.removeEventListener('focus', onWake)
          if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') document.removeEventListener('visibilitychange', onWake)
          try { channel?.removeEventListener?.('message', onMsg); channel?.close?.() } catch {}
          channel = null
        },
      }
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'en', EN), 'task-board: en')
        ctx.effect(() => ctx.locale.register(NS, 'zh', ZH), 'task-board: zh')
        const t = ctx.locale.bind(NS)
        const styleRef = { core: null, board: null, page: null }
        const cleanups = []
        const ensureStyles = () => {
          if (styleRef.core || typeof document === 'undefined' || !document.head) return
          styleRef.core = document.createElement('style')
          styleRef.core.textContent = CSS
          document.head.append(styleRef.core)
        }
        const useStyle = () => { (React.useLayoutEffect ?? React.useEffect)(ensureStyles, []) }
        const store = createBoardStore(ctx)
        cleanups.push(() => store.dispose())

        let modalState = null
        const modalSubs = new Set()
        const subModal = fn => { modalSubs.add(fn); return () => { modalSubs.delete(fn) } }
        const setModal = next => { modalState = next; for (const fn of modalSubs) fn() }

        ctx.effect(() => () => {
          styleRef.core?.remove(); styleRef.core = null
          styleRef.board?.remove(); styleRef.board = null
          styleRef.page?.remove(); styleRef.page = null
          modalSubs.clear()
          while (cleanups.length) cleanups.pop()?.()
        }, 'task-board: cleanup')

        const cwdOf = sid => { try { return sid ? (ctx.get('sessions')?.get?.(sid)?.cwd || undefined) : undefined } catch { return undefined } }
        const prioOpts = tr => PRIORITIES.map(p => h('option', { key: p, value: p }, tr(`p_${p}`)))
        const field = (lbl, child) => h('label', { className: 'tbc-c tbc-fl' }, lbl, child)

        function BoardToolRow({ toolName, phase, block, inspect, useDisclosure, t: stT }) {
          useStyle()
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
          let detail = st === 'stopped' ? tr('tvStopped') : st === 'error' ? (payload?.message || payload?.error || text.split('\n')[0] || '') : ''
          if (!detail && st !== 'stopped' && st !== 'error') {
            const parts = []
            const target = payload?.identifier || payload?.activeTask?.identifier || args.taskId || args.task || args.id || args.title || args.project || args.query
            if (typeof target === 'string' && target) parts.push(target)
            if (payload && typeof payload === 'object') {
              if (typeof payload.total === 'number') parts.push(tr('tvTasks', { n: payload.total }))
              else if (Array.isArray(payload.tasks)) parts.push(tr('tvTasks', { n: payload.tasks.length }))
              else if (Array.isArray(payload.created)) parts.push(tr('tvNew', { n: payload.created.length }))
              else if (Array.isArray(payload.updated)) parts.push(tr('tvUpd', { n: payload.updated.length }))
              else if (Array.isArray(payload.projects)) parts.push(tr('tvPrj', { n: payload.projects.length }))
              else if (typeof payload.stage?.name === 'string') parts.push(payload.stage.name)
              else if (typeof payload.task?.title === 'string' && !parts.includes(payload.task.title)) parts.push(payload.task.title)
            }
            detail = parts.join(' · ')
          }
          const summary = st === 'error' || st === 'stopped' ? detail : [action, detail].filter(Boolean).join(' · ')
          const inText = Object.keys(args).length ? JSON.stringify(args, null, 2) : ''
          const outText = payload !== null ? JSON.stringify(payload, null, 2) : text
          const expandable = st !== 'preparing' && Boolean(inText || outText)
          const open = expanded && expandable
          return h('div', { className: 'tbc-c', 'data-inspect-scope': '', 'data-tool': toolName, 'data-state': st },
            h(DisclosureRow, {
              icon: write ? h(IconEditOutlineRegular, { size: 14 }) : h(IconBoard, { size: 14 }),
              title: tr(write ? 'tvWrite' : 'tvRead'),
              running: st === 'preparing' || st === 'running',
              open, expandable, expandOnRowClick: true, keepContentWhenOpen: true, onToggle: toggle,
              collapsedContent: st === 'preparing' || !summary ? null : h(React.Fragment, null,
                h('span', { className: 'tbc-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
                h('span', { className: `tbc-sum tbc-e${st === 'error' ? ' is-e' : st === 'stopped' ? ' is-s' : ''}` }, h(TextShimmer, null, summary))),
            },
            open ? h('div', { className: 'tbc-c' },
              h('div', { className: 'tbc-io' },
                inText ? h('div', { className: 'tbc-is' }, h('span', { className: 'tbc-il' }, tr('tvIn')), h('span', { className: 'tbc-t' }, inText)) : null,
                inText && outText ? h('span', { className: 'tbc-idv', 'aria-hidden': true }) : null,
                outText ? h('div', { className: 'tbc-is' }, h('span', { className: 'tbc-il' }, tr('tvOut')), h('span', { className: 'tbc-t', 'data-error': st === 'error' || undefined }, outText)) : null),
              inspect ? h(InspectButton, { label: tr('tvInspect'), onClick: inspect }) : null) : null))
        }

        function SidebarAttentionBadge({ wide, t: stT }) {
          useStyle()
          const n = useSlice(store, countAttn)
          React.useEffect(() => { if (!store.getSnapshot().loaded && !(typeof document !== 'undefined' && document.hidden)) void store.refresh() }, [])
          return n > 0 ? h('span', { className: 'tbc-bd', 'data-wide': wide ? '' : undefined, title: (stT ?? t)('attn', { n }) }, n > 99 ? '99+' : String(n)) : null
        }

        function SessionPanelActions({ sessionId, t: stT }) {
          useStyle()
          const tr = stT ?? t
          const txt = useSlice(store, snap => {
            const { activeTask, mentionedTasks } = resolveSession(snap, sessionId)
            if (activeTask) {
              const id = taskIdent(snap.state, activeTask)
              const st = snap.state?.stages?.find(s => s.id === activeTask.statusId)?.name
              return st ? `${id} · ${st}` : id
            }
            return mentionedTasks.length ? (mentionedTasks.length === 1 ? tr('cnt1') : tr('cnt', { n: mentionedTasks.length })) : ''
          })
          return txt ? h('span', { className: 'tbc-pg tbc-e' }, txt) : null
        }

        function SessionPanelSection({ sessionId, t: stT }) {
          useStyle()
          const tr = stT ?? t
          const snap = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
          const [draft, setDraft] = React.useState('')
          const [busy, setBusy] = React.useState(false)
          const [err, setErr] = React.useState('')
          React.useEffect(() => { if (sessionId) void store.refresh({ sessionId }) }, [sessionId])

          const state = snap.state
          const { activeTask, mentionedTasks } = resolveSession(snap, sessionId)
          const subs = activeTask && state ? state.tasks.filter(tk => tk.parentTaskId === activeTask.id).toSorted((a, b) => (a.position - b.position) || (a.createdAt - b.createdAt)) : []
          const activeStages = activeTask && state ? stagesFor(state, activeTask.projectId) : []
          const activeStage = activeTask && state ? state.stages.find(s => s.id === activeTask.statusId) : null
          const openTasks = openTasksOf(state)
          const runOp = async (op, ok) => {
            setBusy(true); setErr('')
            try { await store.operate(op); ok?.() } catch (e) { setErr(errMsg(e)) } finally { setBusy(false) }
          }
          const toggleSub = sub => {
            const stages = stagesFor(state, sub.projectId)
            const done = state?.stages?.find(s => s.id === sub.statusId)?.category === 'completed'
            const target = done ? (stages.find(s => s.category === 'unstarted') ?? stages.find(s => !isClosed(s.category)) ?? stages[0]) : (stages.find(s => s.category === 'completed') ?? stages.at(-1))
            if (target && target.id !== sub.statusId) void runOp({ action: 'update_task', taskId: sub.id, statusId: target.id, expectedVersion: sub.version })
          }

          return h('div', { className: 'tbc-c tbc-sc', 'data-task-board-section': '' },
            err ? h('p', { className: 'tbc-er', role: 'alert' }, err) : null,
            activeTask ? h('div', { className: 'tbc-c tbc-cd' },
              h('div', { className: 'tbc-r' },
                h('span', { className: 'tbc-dt', style: { background: activeStage?.color || '#8b8f98' }, 'aria-hidden': true }),
                h('span', { className: 'tbc-id' }, taskIdent(state, activeTask)),
                h('span', { className: 'tbc-ti tbc-e', title: activeTask.title }, activeTask.title)),
              h('div', { className: 'tbc-g2' },
                h('select', {
                  className: 'tbc-in', 'aria-label': tr('stage'), value: activeTask.statusId, disabled: busy,
                  onChange: e => void runOp({ action: 'update_task', taskId: activeTask.id, statusId: e.target.value, expectedVersion: activeTask.version }),
                }, activeStages.map(st => h('option', { key: st.id, value: st.id }, st.name))),
                h('select', {
                  className: 'tbc-in', 'aria-label': tr('priority'), value: activeTask.priority, disabled: busy,
                  onChange: e => void runOp({ action: 'update_task', taskId: activeTask.id, priority: e.target.value, expectedVersion: activeTask.version }),
                }, prioOpts(tr))),
              subs.length ? h('div', { className: 'tbc-c tbc-sb' },
                h('div', { className: 'tbc-sh' }, h('span', null, tr('subtasks')), h('span', null, `${subs.filter(s => state?.stages?.find(st => st.id === s.statusId)?.category === 'completed').length}/${subs.length}`)),
                subs.map(sub => {
                  const done = state?.stages?.find(st => st.id === sub.statusId)?.category === 'completed'
                  return h('div', { key: sub.id, className: 'tbc-r' },
                    h('input', { type: 'checkbox', checked: done, disabled: busy, 'aria-label': sub.title, onChange: () => toggleSub(sub) }),
                    h('button', { type: 'button', className: `tbc-b0 tbc-sbb tbc-e${done ? ' is-d' : ''}`, title: sub.title, onClick: () => store.openBoard(sub.id) }, sub.title))
                })) : null,
              h('div', { className: 'tbc-r' },
                h('button', { type: 'button', className: 'tbc-mn', onClick: () => store.openBoard(activeTask.id) }, h(IconRightUpOutlineRegular, { size: 12 }), tr('openBoard')),
                h('button', { type: 'button', className: 'tbc-mn', disabled: busy, onClick: () => void runOp({ action: 'unlink_session', sessionId, taskId: activeTask.id }) }, tr('unlink'))))
              : h('div', { className: 'tbc-c tbc-cd' },
                h('form', {
                  className: 'tbc-r',
                  onSubmit: e => {
                    e.preventDefault()
                    const title = draft.trim()
                    if (!title) return
                    const cwd = cwdOf(sessionId)
                    void runOp({ action: 'create_task', title, sessionId, linkCurrentSession: true, ...(cwd ? { cwd } : {}) }, () => setDraft(''))
                  },
                },
                h('input', { className: 'tbc-in', type: 'text', value: draft, disabled: busy, placeholder: tr('newPh'), 'aria-label': tr('newPh'), onChange: e => setDraft(e.target.value) }),
                h(Button, { type: 'submit', size: 'sm', disabled: busy || !draft.trim() }, h(IconPlusOutlineRegular, { size: 12 }), tr('create'))),
                openTasks.length ? h('select', {
                  className: 'tbc-in', 'aria-label': tr('linkEx'), value: '', disabled: busy,
                  onChange: e => { if (e.target.value) void runOp({ action: 'set_session_active_task', sessionId, taskId: e.target.value }) },
                }, h('option', { value: '' }, tr('linkEx')), openTasks.map(tk => h('option', { key: tk.id, value: tk.id }, `${taskIdent(state, tk)} · ${tk.title}`))) : null),
            mentionedTasks.length ? h('div', { className: 'tbc-c', style: { gap: 4 } },
              h('div', { className: 'tbc-sh' }, tr('mentioned')),
              mentionedTasks.map(mt => h('div', { key: mt.id, className: 'tbc-r tbc-mr' },
                h('button', { type: 'button', className: 'tbc-b0 tbc-mb', title: mt.title, onClick: () => store.openBoard(mt.id) },
                  h('span', { className: 'tbc-id' }, taskIdent(state, mt)), h('span', { className: 'tbc-e' }, mt.title)),
                h('button', { type: 'button', className: 'tbc-mn', disabled: busy, onClick: () => void runOp({ action: 'set_session_active_task', sessionId, taskId: mt.id }) }, tr('bindChat'))))) : null)
        }

        function ComposerDock({ sessionId, t: stT }) {
          useStyle()
          const tr = stT ?? t
          React.useEffect(() => { if (sessionId && !store.getSnapshot().loaded) void store.refresh({ sessionId }) }, [sessionId])
          const bound = useSlice(store, snap => {
            const { activeTask } = resolveSession(snap, sessionId)
            if (!activeTask) return null
            const st = snap.state?.stages?.find(s => s.id === activeTask.statusId)
            return { id: activeTask.id, ident: taskIdent(snap.state, activeTask), title: activeTask.title, stage: st?.name ?? '', color: st?.color || '#8b8f98' }
          }, shallowEq)
          if (!bound) return null
          return h('span', { className: 'tbc-dk', 'data-task-board-dock': bound.ident },
            h('button', { type: 'button', className: 'tbc-b0 tbc-dp tbc-e', title: `${bound.ident} · ${bound.title}`, onClick: () => store.openBoard(bound.id) },
              h('span', { className: 'tbc-dt', style: { background: bound.color }, 'aria-hidden': true }),
              h('span', { className: 'tbc-di' }, bound.ident),
              h('span', { className: 'tbc-sp', 'aria-hidden': true }, '·'),
              h('span', { className: 'tbc-e' }, bound.title),
              bound.stage ? h(React.Fragment, null, h('span', { className: 'tbc-sp tbc-dss', 'aria-hidden': true }, '·'), h('span', { className: 'tbc-ds' }, bound.stage)) : null),
            h('button', {
              type: 'button', className: 'tbc-b0 tbc-dx', 'aria-label': tr('unlink'), title: tr('unlink'),
              onClick: e => { e.stopPropagation(); void store.operate({ action: 'unlink_session', sessionId, taskId: bound.id }).catch(() => {}) },
            }, h(IconCloseOutlineRegular, { size: 11 })))
        }

        function TaskActionModal({ sessionId, initialTitle = '', initialBody = '', allowNote = true, onClose, t: stT }) {
          useStyle()
          const tr = stT ?? t
          const snap = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
          const state = snap.state
          const { activeTask } = resolveSession(snap, sessionId)
          const openTasks = openTasksOf(state)
          const projects = state?.projects ?? []
          const cwd = cwdOf(sessionId)
          const matchedProject = cwd ? projects.find(p => p.cwd === cwd) : null
          const defaultPrjId = matchedProject ? matchedProject.id : (cwd ? '' : (projects[0]?.id ?? ''))
          const choices = activeTask && !openTasks.some(tk => tk.id === activeTask.id) ? [activeTask, ...openTasks] : openTasks
          const [mode, setMode] = React.useState('create')
          const [form, setForm] = React.useState(() => ({
            title: initialTitle, desc: initialBody, projectId: defaultPrjId, priority: 'none',
            bind: Boolean(sessionId), targetId: activeTask?.id ?? openTasks[0]?.id ?? '', note: initialBody,
          }))
          const [busy, setBusy] = React.useState(false)
          const [err, setErr] = React.useState('')
          const patch = p => setForm(f => ({ ...f, ...p }))

          React.useEffect(() => { if (!snap.loaded) void store.refresh({ sessionId }) }, [snap.loaded, sessionId])
          React.useEffect(() => {
            if (!form.projectId && defaultPrjId) patch({ projectId: defaultPrjId })
          }, [form.projectId, defaultPrjId])
          React.useEffect(() => { if (!form.targetId && choices[0]?.id) patch({ targetId: choices[0].id }) }, [form.targetId, choices])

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
            try { await store.operate(op); onClose() } catch (e) { setErr(errMsg(e)); setBusy(false) }
          }

          return h(Modal, {
            open: true, onClose: () => { if (!busy) onClose() },
            title: tr(allowNote ? 'modalTitle' : 'quickTitle'), closeLabel: tr('cancel'),
            footer: h(React.Fragment, null,
              h(Button, { variant: 'ghost', disabled: busy, onClick: onClose }, tr('cancel')),
              h(Button, { variant: 'primary', disabled: busy || (mode === 'note' && !form.targetId), onClick: () => void submit() }, busy ? tr('saving') : tr(mode === 'create' ? 'create' : 'saveNote'))),
          },
          h('div', { className: 'tbc-c tbc-md' },
            allowNote ? h('div', { className: 'tbc-ts', role: 'group' },
              h('button', { type: 'button', className: 'tbc-b0 tbc-tb', 'aria-pressed': mode === 'create', onClick: () => { setMode('create'); setErr('') } }, tr('mCreate')),
              h('button', { type: 'button', className: 'tbc-b0 tbc-tb', 'aria-pressed': mode === 'note', onClick: () => { setMode('note'); setErr('') } }, tr('mNote'))) : null,
            mode === 'create' ? h(React.Fragment, null,
              field(tr('fTitle'), h(Input, { value: form.title, disabled: busy, placeholder: tr('newPh'), onChange: e => patch({ title: e.target.value }) })),
              field(tr('fDesc'), h('textarea', { className: 'tbc-in', value: form.desc, disabled: busy, onChange: e => patch({ desc: e.target.value }) })),
              h('div', { className: 'tbc-g2' },
                projects.length ? field(tr('fPrj'), h('select', { className: 'tbc-in', value: form.projectId, disabled: busy, onChange: e => patch({ projectId: e.target.value }) },
                  cwd && !matchedProject ? h('option', { value: '' }, tr('fPrjAuto')) : null,
                  projects.map(p => h('option', { key: p.id, value: p.id }, `${p.key} · ${p.name}`)))) : null,
                field(tr('priority'), h('select', { className: 'tbc-in', value: form.priority, disabled: busy, onChange: e => patch({ priority: e.target.value }) }, prioOpts(tr)))),
              sessionId ? h('label', { className: 'tbc-r tbc-fl' }, h('input', { type: 'checkbox', checked: form.bind, disabled: busy, onChange: e => patch({ bind: e.target.checked }) }), tr('bindThis')) : null)
              : h(React.Fragment, null,
                choices.length === 0 ? h('p', { className: 'tbc-mt' }, tr('noTasks'))
                  : field(tr('fTask'), h('select', { className: 'tbc-in', value: form.targetId, disabled: busy, onChange: e => patch({ targetId: e.target.value }) },
                    choices.map(tk => h('option', { key: tk.id, value: tk.id }, `${taskIdent(state, tk)} · ${tk.title}`)))),
                field(tr('fNote'), h('textarea', { className: 'tbc-in', value: form.note, disabled: busy, onChange: e => patch({ note: e.target.value }) }))),
            err ? h('p', { className: 'tbc-er', role: 'alert' }, err) : null))
        }

        function AssistantToBoardAction({ sessionId, t: stT }) {
          useStyle()
          const tr = stT ?? t
          const [open, setOpen] = React.useState(false)
          const [seed, setSeed] = React.useState({ title: '', body: '' })
          return h(React.Fragment, null,
            h('button', {
              type: 'button', className: 'tbc-b0 tbc-ac', title: tr('toBoardTip'), 'aria-label': tr('toBoard'),
              onClick: e => {
                let body = ''
                try {
                  const sel = typeof window !== 'undefined' ? window.getSelection?.()?.toString?.()?.trim() : ''
                  body = (sel || e.currentTarget?.closest?.('[data-turn-tail]')?.previousElementSibling?.innerText || '').trim().slice(0, 1200)
                } catch {}
                const title = body.split('\n').map(s => s.replace(/^[#>*\-\d.\s]+/, '').trim()).find(Boolean)?.slice(0, 80) ?? ''
                setSeed({ title, body }); setOpen(true)
              },
            }, h(IconBoard, { size: 14 }), tr('toBoard')),
            open ? h(TaskActionModal, { sessionId, initialTitle: seed.title, initialBody: seed.body, allowNote: true, onClose: () => setOpen(false), t: tr }) : null)
        }

        function QuickCreateOverlay({ t: stT }) {
          const active = React.useSyncExternalStore(subModal, () => modalState)
          return active ? h(TaskActionModal, { sessionId: active.sessionId ?? '', allowNote: false, onClose: () => setModal(null), t: stT ?? t }) : null
        }

        let PageComp = null
        let pagePromise = null
        const pageListeners = new Set()
        const api = { ctx, store, openSession: store.openSession, styleRef, IconBoard }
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
          ctx.effect(() => bus.register({
            id: PANEL_ID, order: 35, title: () => t('hashTitle'),
            onOpen(sessionId) { if (!store.getSnapshot().loaded) void store.refresh({ sessionId }) },
            subscribe(_s, fn) { const a = store.subscribe(fn); const b = ctx.locale.subscribe(fn); return () => { a(); b() } },
            getItems(_s, query) {
              const state = store.getSnapshot().state
              if (!state) return []
              const q = String(query ?? '').trim().toLowerCase()
              const byId = new Map(state.stages.map(s => [s.id, s]))
              return openTasksOf(state)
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
            label: () => t('panel'), description: () => t('cmdBoard'), available: () => true,
            ui: { kind: 'action', run: () => { store.openBoard() } },
          }), 'task-board: /board')
          scope.effect(() => reg('task', 'board-task', {
            label: () => t('cmdTask'), description: () => t('cmdTaskD'), available: () => true,
            ui: {
              kind: 'popupSelect',
              searchLabels: () => ({ placeholder: t('cmdPh'), empty: t('cmdEmpty'), noResults: t('cmdNone') }),
              async options(session) {
                const sid = session?.sessionId ?? ''
                if (!store.getSnapshot().loaded) { try { await store.refresh({ sessionId: sid }) } catch {} }
                const state = store.getSnapshot().state
                const aid = sid ? (state?.sessionLinks?.[sid]?.activeTaskId ?? null) : null
                const items = [{ id: '__new__', label: t('cmdNew'), detail: t('cmdNewD'), group: { name: 'actions', label: t('gAct') } }]
                if (state) {
                  const byId = new Map(state.stages.map(s => [s.id, s]))
                  for (const tk of openTasksOf(state)) {
                    items.push({
                      id: tk.id, label: `${taskIdent(state, tk)} · ${tk.title}`, badge: byId.get(tk.statusId)?.name || undefined,
                      detail: tk.priority !== 'none' ? t(`p_${tk.priority}`) : undefined, active: aid === tk.id, group: { name: 'tasks', label: t('gTasks') },
                    })
                  }
                }
                return items
              },
              async onSelect(opt, session) {
                const sid = session?.sessionId ?? ''
                if (opt?.id === '__new__') { setModal({ sessionId: sid }); return }
                if (!opt?.id) return
                if (sid && store.getSnapshot().state?.sessionLinks?.[sid]?.activeTaskId !== opt.id) {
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
        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, LazyBoardPage))
        ctx.slots.inject('conversation.session.panel.section', function* () {
          yield ctx.slots.register({ name: 'conversation.session.panel.section', id: PANEL_ID, order: 140, locale: NS, label: () => t('panel') }, SessionPanelSection)
          yield ctx.slots.register({ name: 'conversation.session.panel.section.actions', key: PANEL_ID, locale: NS }, SessionPanelActions)
        })
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({ name: 'conversation.composer.dock', id: PANEL_ID, order: 12, locale: NS }, ComposerDock))
        ctx.slots.inject('conversation.chat.assistant-actions', () => ctx.slots.register({ name: 'conversation.chat.assistant-actions', id: PANEL_ID, order: 35, locale: NS }, AssistantToBoardAction))
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({ name: 'shell.overlay', id: `${PANEL_ID}-quick-create`, order: 1030, locale: NS }, QuickCreateOverlay))
      },
      _internal: { createBoardStore, taskIdent, stagesFor, openTasksOf, countAttn, hashMenuBus },
    }
  },
})
