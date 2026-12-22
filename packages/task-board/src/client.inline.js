window.__ModuleLoader__.load({
  id: 'dsh-task-board',
  chunk: 'client.inline.js',
  factory(require) {
    const React = require('react')
    const primitives = require('@deepseek-ai/dsh-client-ui-primitives')
    const { Button, HoverCard, Menu, StateDot, writeClipboard } = primitives
    const h = React.createElement
    const MUTED_DOT = 'var(--dsw-alias-label-tertiary)'

    async function copyText(text) {
      if (typeof writeClipboard === 'function') {
        try { return (await writeClipboard(text)) !== false } catch {}
      }
      if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
        try { await navigator.clipboard.writeText(text); return true } catch {}
      }
      if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false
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
      }
    }

    const EN = {
      openDetail: 'Open details',
      copyId: 'Copy ID',
      copied: 'Copied',
      markDone: 'Mark done',
      noCompleted: 'Add a completed stage first',
      missing_evidences: 'Required evidence missing. Add it in details.',
      unavailable: 'Task unavailable',
      handToCoS: 'Hand to CoS',
      moveStage: 'Move stage',
      rtRunning: 'Running',
      rtAttn: 'Needs attention',
      rtError: 'Error',
      rtReady: 'Ready',
      rtIdle: 'Idle',
    }

    const ZH = {
      openDetail: '打开详情',
      copyId: '复制编号',
      copied: '已复制',
      markDone: '标记完成',
      noCompleted: '请先配置完成阶段',
      missing_evidences: '缺少必需证据，请在详情中补充。',
      unavailable: '任务不可用',
      handToCoS: '交给总控',
      moveStage: '切换阶段',
      rtRunning: '运行中',
      rtAttn: '待处理',
      rtError: '出错',
      rtReady: '待查看',
      rtIdle: '空闲',
    }

    function createInlinePill(api) {
      const { store, t, taskIdent, peekTask, showOverlayToast, formatOpError, stagesFor, taskRtOf, isClosed, isErrReason, stageLbl, getLang, ATTN } = api
      const il = k => (getLang() === 'zh' ? ZH[k] : EN[k]) ?? k

      return function TaskInlinePill({ text, token, fallback, sessionId, t: slotT }) {
        const anchorRef = React.useRef(null)
        const [menuOpen, setMenuOpen] = React.useState(false)
        const [busy, setBusy] = React.useState(false)
        const [copied, setCopied] = React.useState(false)
        const copiedTimerRef = React.useRef(null)
        const ref = token?.data
        const needle = String(ref?.identifier || text || '').trim().toUpperCase()
        const uid = ref?.uid || ref?.taskId || ref?.id

        React.useEffect(() => () => {
          if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current)
        }, [])

        const selector = React.useMemo(() => {
          let last = null
          let pinnedId = uid
          let snapshot = ref?.title
          return () => {
            const snap = store.getSnapshot()
            const state = snap.state
            const tasks = state?.tasks ?? []
            let task = null
            for (const tk of tasks) {
              if (pinnedId ? tk.id === pinnedId : taskIdent(state, tk).toUpperCase() === needle) {
                task = tk
                pinnedId = tk.id
                snapshot ||= tk.title
                break
              }
            }
            const stage = task ? (state?.stages?.find(s => s.id === task.statusId) ?? null) : null
            const project = task ? (state?.projects?.find(p => p.id === task.projectId) ?? null) : null
            const rt = task ? taskRtOf(task, snap.runtime) : null
            const loaded = Boolean(snap.loaded)
            const ident = task ? taskIdent(state, task) : ''
            if (
              last
              && last.task === task
              && last.stages === state?.stages
              && last.stage === stage
              && last.project === project
              && last.rt === rt
              && last.loaded === loaded
              && last.ident === ident
            ) return last
            last = { task, stage, project, rt, loaded, ident, snapshot, stages: state?.stages }
            return last
          }
        }, [needle, uid, ref?.title])

        const view = React.useSyncExternalStore(store.subscribe, selector)

        React.useEffect(() => {
          if (!view.loaded && !(typeof document !== 'undefined' && document.hidden)) {
            void store.refresh({ sessionId: sessionId || '' })
          }
        }, [view.loaded, sessionId])

        const { task, stage, project, rt, ident } = view
        if (!task) return view.snapshot
          ? h('span', { className: 'tbi-id', title: view.loaded ? il('unavailable') : undefined }, [needle, view.snapshot].filter(Boolean).join(' · '))
          : fallback

        const stList = stagesFor(store.getSnapshot().state, task.projectId)
        const completed = stList.find(s => s.category === 'completed')
        const doneLabel = il(completed ? 'markDone' : 'noCompleted')

        const tr = typeof slotT === 'function' ? slotT : t
        const closed = isClosed(stage?.category)
        const done = stage?.category === 'completed'
        const stageColor = stage?.color || MUTED_DOT
        const stageName = stage?.name ? stageLbl(stage.name) : ''
        const prioLabel = task.priority && task.priority !== 'none' ? tr(`p_${task.priority}`) : ''
        const projectName = project?.name || ''
        const hasSession = Boolean(rt || (Array.isArray(task.sessionIds) && task.sessionIds.length > 0))
        const rtDot = rt?.state === ATTN
          ? (isErrReason(rt.reason) ? 'error' : 'warning')
          : rt?.state === 'running'
            ? 'ongoing'
            : rt?.state === 'ready'
              ? 'done'
              : 'idle'
        const rtText = rt?.state === ATTN
          ? il(isErrReason(rt.reason) ? 'rtError' : 'rtAttn')
          : rt?.state === 'running'
            ? il('rtRunning')
            : rt?.state === 'ready'
              ? il('rtReady')
              : il('rtIdle')
        const canCoS = typeof window !== 'undefined' && typeof window.__DSH_COS__?.handTaskToCoS === 'function'

        const openDetail = e => {
          e?.stopPropagation?.()
          setMenuOpen(false)
          peekTask(task.id, sessionId || '')
        }

        const moveToStage = async stageId => {
          if (busy || stageId === task.statusId || !stList.some(s => s.id === stageId)) return
          setBusy(true)
          try {
            await store.operate({ action: 'update_task', taskId: task.id, statusId: stageId, expectedVersion: task.version })
            const state = store.getSnapshot().state
            const current = state.tasks.find(tk => tk.id === task.id)
            const status = state.stages.find(s => s.id === current?.statusId)
            showOverlayToast([current ? taskIdent(state, current) : ident, current?.title || task.title, stageLbl(status?.name)].filter(Boolean).join(' · '))
          } catch (err) {
            const msg = err.code === 'missing_evidences' ? il(err.code) : formatOpError(err, tr)
            showOverlayToast(`${ident} · ${task.title} · ${msg}`, 'error', { actions: [{ label: il('openDetail'), onClick: openDetail }] })
            if (err.code === 'version_conflict') void store.refresh({ force: true, sessionId })
          } finally {
            setBusy(false)
          }
        }

        const markDone = e => {
          e?.stopPropagation?.()
          setMenuOpen(false)
          if (completed) void moveToStage(completed.id)
        }

        const handToCoS = e => {
          e?.stopPropagation?.()
          setMenuOpen(false)
          if (typeof window !== 'undefined' && typeof window.__DSH_COS__?.handTaskToCoS === 'function') {
            window.__DSH_COS__.handTaskToCoS({ identifier: ident, taskId: task.id, title: task.title, projectId: task.projectId })
          }
        }

        const copyIdent = e => {
          e?.stopPropagation?.()
          setMenuOpen(false)
          void copyText(ident).then(ok => {
            if (!ok) return
            setCopied(true)
            if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current)
            copiedTimerRef.current = setTimeout(() => setCopied(false), 1400)
          })
        }

        const isRunning = rt?.state === 'running'
        const isAttn = rt?.state === ATTN
        const isErr = isAttn && isErrReason(rt.reason)

        const anchor = h('button', {
          ref: anchorRef,
          type: 'button',
          className: `tbi-pill${closed ? ' is-closed' : ''}${isRunning ? ' is-live' : ''}`,
          'aria-label': `${ident} ${task.title}`,
          onClick: openDetail,
          onContextMenu: e => {
            e.preventDefault()
            e.stopPropagation()
            setMenuOpen(true)
          },
        },
        h('span', { className: 'tbi-dot', style: { background: stageColor }, 'aria-hidden': true }),
        h('span', { className: 'tbi-id' }, needle || ident),
        h('span', { className: 'tbi-short' }, task.title),
        isRunning || isAttn
          ? h('span', {
            className: `tbi-pulse${isRunning ? ' is-running' : (isErr ? ' is-error' : ' is-warn')}`,
            'aria-hidden': true,
          })
          : null)

        const actionBtn = (label, variant, onClick, disabled = false) => (Button
          ? h(Button, { size: 'sm', variant, disabled, onClick }, label)
          : h('button', { type: 'button', className: 'tbi-hc-btn', disabled, onClick }, label))

        const content = h('div', { className: 'tbi-hc' },
          h('div', { className: 'tbi-hc-top' },
            h('span', { className: 'tbi-hc-id' }, ident),
            stageName ? h('span', { className: 'tbi-hc-stg' },
              h('span', { className: 'tbi-dot', style: { background: stageColor }, 'aria-hidden': true }),
              h('span', null, stageName)) : null),
          h('div', { className: 'tbi-hc-ttl', title: task.title }, task.title),
          prioLabel || projectName || hasSession ? h('div', { className: 'tbi-hc-meta' },
            prioLabel ? h('span', { className: 'tbi-hc-chip' }, prioLabel) : null,
            projectName ? h('span', { className: 'tbi-hc-prj', title: projectName }, projectName) : null,
            hasSession ? h('span', { className: 'tbi-hc-rt' },
              StateDot ? h(StateDot, { state: rtDot, size: rtDot === 'ongoing' ? 10 : 8 }) : null,
              h('span', null, rtText)) : null) : null,
          h('div', { className: 'tbi-hc-acts' },
            actionBtn(il('openDetail'), 'outline', openDetail),
            actionBtn(copied ? il('copied') : il('copyId'), 'ghost', copyIdent),
            !done ? actionBtn(doneLabel, 'ghost', markDone, busy || !completed) : null,
            canCoS ? actionBtn(il('handToCoS'), 'ghost', handToCoS) : null))

        const pillNode = HoverCard
          ? h(HoverCard, { inline: true, fitContent: true, openDelayMs: 260, disabled: menuOpen, anchor, content })
          : anchor

        let menuEl = null
        if (menuOpen && Menu) {
          const items = [
            { type: 'label', id: 'lbl:task', text: `${ident} · ${task.title}` },
            { id: 'act:open', label: il('openDetail') },
            { id: 'act:copy', label: il('copyId') },
            ...(!done ? [{ id: 'act:done', label: doneLabel, disabled: busy || !completed }] : []),
            ...(canCoS ? [{ id: 'act:cos', label: il('handToCoS') }] : []),
            ...(stList.length > 0 ? [
              { type: 'separator', id: 'sep:stages' },
              { type: 'label', id: 'lbl:stages', text: il('moveStage') },
              ...stList.map(s => ({
                id: `stage:${s.id}`,
                label: stageLbl(s.name),
                icon: h('span', { className: 'tbi-mdot', style: { background: s.color || MUTED_DOT }, 'aria-hidden': true }),
              })),
            ] : []),
          ]
          menuEl = h(Menu, {
            open: true,
            portal: true,
            dense: true,
            contextual: true,
            autoFocus: true,
            anchorRef,
            items,
            selectedIds: [`stage:${task.statusId}`],
            onClose: () => setMenuOpen(false),
            onSelect: id => {
              setMenuOpen(false)
              if (id === 'act:open') openDetail()
              else if (id === 'act:copy') copyIdent()
              else if (id === 'act:done') markDone()
              else if (id === 'act:cos') handToCoS()
              else if (id.startsWith('stage:')) void moveToStage(id.slice(6))
            },
          })
        }

        return h(React.Fragment, null, pillNode, menuEl)
      }
    }

    return { createInlinePill }
  },
  meta: () => ({
    stylesheets: {
      'client.inline.css': {
        text: () => `.tbi-pill{display:inline-flex;align-items:center;gap:4px;box-sizing:border-box;height:20px;margin:0 1px;padding:0 6px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-xs,4px);background-color:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);font:inherit;font-family:var(--ds-font-family-code);font-size:0.84em;font-weight:500;font-variant-numeric:tabular-nums;line-height:20px;text-decoration:none;cursor:pointer;vertical-align:baseline;transition:background-color 120ms ease,border-color 120ms ease}.tbi-pill.is-closed{color:var(--dsw-alias-label-tertiary);text-decoration:line-through}.tbi-pill:focus-visible{outline:none;box-shadow:0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}.tbi-id{font-variant-numeric:tabular-nums}.tbi-short{display:none;max-width:12em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media(hover:none),(pointer:coarse){.tbi-short{display:block}}.tbi-dot{display:inline-block;width:6px;height:6px;border-radius:50%;corner-shape:round;flex:none}.tbi-pulse{display:inline-block;width:5px;height:5px;border-radius:50%;corner-shape:round;flex:none}.tbi-pulse.is-running{background:var(--dsw-alias-state-business-primary);animation:tbi-breathe 1.6s ease-in-out infinite}.tbi-pulse.is-warn{background:var(--dsw-alias-state-warn-primary)}.tbi-pulse.is-error{background:var(--dsw-alias-state-error-primary)}@keyframes tbi-breathe{0%,100%{opacity:.35}50%{opacity:1}}.tbi-mdot{display:inline-block;width:7px;height:7px;border-radius:50%;corner-shape:round}.tbi-hc{display:flex;flex-direction:column;gap:6px;width:284px;max-width:100%;padding:2px;font-size:12px;line-height:17px;color:var(--dsw-alias-label-primary)}.tbi-hc-top{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}.tbi-hc-id{flex:0 0 auto;font-family:var(--ds-font-family-code);font-size:11px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);white-space:nowrap}.tbi-hc-stg{display:inline-flex;align-items:center;gap:4px;flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:11px;color:var(--dsw-alias-label-secondary)}.tbi-hc-ttl{font-size:13px;font-weight:600;line-height:18px;color:var(--dsw-alias-label-primary);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}.tbi-hc-meta{display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0;font-size:11px;color:var(--dsw-alias-label-secondary)}.tbi-hc-chip{flex:0 0 auto;padding:0 5px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-xs,4px);white-space:nowrap}.tbi-hc-prj{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--dsw-alias-label-tertiary)}.tbi-hc-rt{display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;white-space:nowrap;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary)}.tbi-hc-acts{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding-top:6px;border-top:0.5px solid var(--dsw-alias-border-l1)}.tbi-hc-btn{height:24px;padding:0 8px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-primary);font-size:12px;cursor:pointer;transition:background-color 120ms ease}@media (hover:hover){.tbi-pill:hover{background-color:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l2)}.tbi-hc-btn:hover{background-color:var(--dsw-alias-interactive-bg-hover)}}@media (prefers-reduced-motion:reduce){.tbi-pill,.tbi-hc-btn{transition:none}.tbi-pulse.is-running{animation:none}}`,
      },
    },
  }),
})
