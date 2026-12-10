window.__ModuleLoader__.load({
  id: 'dsh-task-board',
  chunk: 'client.inline.js',
  factory(require) {
    const React = require('react')
    const primitives = require('@deepseek-ai/dsh-client-ui-primitives')
    const { Button, HoverCard, Menu, StateDot } = primitives
    const h = React.createElement
    const MUTED_DOT = 'var(--dsw-alias-label-tertiary)'

    const EN = {
      openDetail: 'Open details',
      markDone: 'Mark done',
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
      markDone: '标记完成',
      handToCoS: '交给总控',
      moveStage: '切换阶段',
      rtRunning: '运行中',
      rtAttn: '待处理',
      rtError: '出错',
      rtReady: '待查看',
      rtIdle: '空闲',
    }

    function createInlinePill(api) {
      const { store, t, taskIdent, peekTask, stagesFor, taskRtOf, isClosed, isErrReason, stageLbl, getLang, ATTN } = api
      const il = k => (getLang() === 'zh' ? ZH[k] : EN[k]) ?? k

      return function TaskInlinePill({ text, token, fallback, sessionId, t: slotT }) {
        const anchorRef = React.useRef(null)
        const [menuOpen, setMenuOpen] = React.useState(false)
        const [busy, setBusy] = React.useState(false)
        const needle = String(token?.data?.identifier || text || '').trim().toUpperCase()

        const selector = React.useMemo(() => {
          let last = null
          return () => {
            const snap = store.getSnapshot()
            const state = snap.state
            const tasks = state?.tasks ?? []
            let task = null
            for (const tk of tasks) {
              if (taskIdent(state, tk).toUpperCase() === needle) { task = tk; break }
            }
            const stage = task ? (state?.stages?.find(s => s.id === task.statusId) ?? null) : null
            const project = task ? (state?.projects?.find(p => p.id === task.projectId) ?? null) : null
            const rt = task ? taskRtOf(task, snap.runtime) : null
            const loaded = Boolean(snap.loaded)
            const ident = task ? taskIdent(state, task) : ''
            if (
              last
              && last.task === task
              && last.stage === stage
              && last.project === project
              && last.rt === rt
              && last.loaded === loaded
              && last.ident === ident
            ) return last
            last = { task, stage, project, rt, loaded, ident }
            return last
          }
        }, [needle])

        const view = React.useSyncExternalStore(store.subscribe, selector)

        React.useEffect(() => {
          if (!view.loaded && !(typeof document !== 'undefined' && document.hidden)) {
            void store.refresh({ sessionId: sessionId || '' })
          }
        }, [view.loaded, sessionId])

        const { task, stage, project, rt, ident } = view
        if (!task) return fallback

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
          if (!stageId || stageId === task.statusId || busy) return
          setBusy(true)
          try {
            await store.operate({ action: 'update_task', taskId: task.id, statusId: stageId, expectedVersion: task.version })
          } catch {} finally {
            setBusy(false)
          }
        }

        const markDone = e => {
          e?.stopPropagation?.()
          setMenuOpen(false)
          const target = stagesFor(store.getSnapshot().state, task.projectId).find(s => s.category === 'completed')
          if (target) void moveToStage(target.id)
        }

        const handToCoS = e => {
          e?.stopPropagation?.()
          setMenuOpen(false)
          if (typeof window !== 'undefined' && typeof window.__DSH_COS__?.handTaskToCoS === 'function') {
            window.__DSH_COS__.handTaskToCoS({ identifier: ident, taskId: task.id, title: task.title, projectId: task.projectId })
          }
        }

        const anchor = h('button', {
          ref: anchorRef,
          type: 'button',
          className: closed ? 'tbi-pill is-closed' : 'tbi-pill',
          'aria-label': `${ident} ${task.title}`,
          onClick: openDetail,
          onContextMenu: e => {
            e.preventDefault()
            e.stopPropagation()
            setMenuOpen(true)
          },
        }, h('span', { className: 'tbi-dot', style: { background: stageColor }, 'aria-hidden': true }), ident)

        const actionBtn = (label, variant, onClick, disabled = false) => (Button
          ? h(Button, { size: 'sm', variant, disabled, onClick }, label)
          : h('button', { type: 'button', className: 'tbi-hc-btn', disabled, onClick }, label))

        const content = h('div', { className: 'tbi-hc' },
          h('div', { className: 'tbi-hc-top' },
            h('span', { className: 'tbi-hc-id' }, ident),
            stageName ? h('span', { className: 'tbi-hc-stg' },
              h('span', { className: 'tbi-dot', style: { background: stageColor }, 'aria-hidden': true }),
              h('span', null, stageName)) : null),
          h('div', { className: 'tbi-hc-ttl' }, task.title),
          prioLabel || projectName || hasSession ? h('div', { className: 'tbi-hc-meta' },
            prioLabel ? h('span', { className: 'tbi-hc-chip' }, prioLabel) : null,
            projectName ? h('span', { className: 'tbi-hc-prj' }, projectName) : null,
            hasSession ? h('span', { className: 'tbi-hc-rt' },
              StateDot ? h(StateDot, { state: rtDot, size: rtDot === 'ongoing' ? 10 : 8 }) : null,
              h('span', null, rtText)) : null) : null,
          h('div', { className: 'tbi-hc-acts' },
            actionBtn(il('openDetail'), 'outline', openDetail),
            !done ? actionBtn(il('markDone'), 'ghost', markDone, busy) : null,
            canCoS ? actionBtn(il('handToCoS'), 'ghost', handToCoS) : null))

        const pillNode = HoverCard
          ? h(HoverCard, { inline: true, fitContent: true, openDelayMs: 260, disabled: menuOpen, anchor, content })
          : anchor

        let menuEl = null
        if (menuOpen && Menu) {
          const stList = stagesFor(store.getSnapshot().state, task.projectId)
          const items = [
            { id: 'act:open', label: il('openDetail') },
            ...(!done ? [{ id: 'act:done', label: il('markDone'), disabled: busy }] : []),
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
        text: () => `.tbi-pill{display:inline;-webkit-box-decoration-break:clone;box-decoration-break:clone;box-sizing:border-box;margin:0;padding:1px 5px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm);background-color:var(--dsw-alias-markdown-inline-code);color:var(--dsw-alias-label-primary);font:inherit;font-family:var(--ds-font-family-code);font-size:0.875em;font-weight:500;line-height:inherit;text-decoration:none;cursor:pointer;vertical-align:baseline;transition:background-color 120ms,border-color 120ms}.tbi-pill.is-closed{color:var(--dsw-alias-label-tertiary);text-decoration:line-through}.tbi-pill:focus-visible{outline:none;box-shadow:0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}.tbi-dot{display:inline-block;width:6px;height:6px;border-radius:50%;vertical-align:0.08em;margin-right:4px}.tbi-mdot{display:inline-block;width:7px;height:7px;border-radius:50%}.tbi-hc{display:flex;flex-direction:column;gap:6px;width:276px;max-width:100%;padding:2px;font-size:12px;line-height:17px;color:var(--dsw-alias-label-primary)}.tbi-hc-top{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}.tbi-hc-id{flex:0 0 auto;font-family:var(--ds-font-family-code);font-size:11px;font-weight:500;color:var(--dsw-alias-label-tertiary);white-space:nowrap}.tbi-hc-stg{display:inline-flex;align-items:center;flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:11px;color:var(--dsw-alias-label-secondary)}.tbi-hc-stg .tbi-dot{vertical-align:middle}.tbi-hc-ttl{font-size:13px;font-weight:600;line-height:18px;color:var(--dsw-alias-label-primary);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}.tbi-hc-meta{display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0;font-size:11px;color:var(--dsw-alias-label-secondary)}.tbi-hc-chip{flex:0 0 auto;padding:0 5px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-xs);white-space:nowrap}.tbi-hc-prj{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--dsw-alias-label-tertiary)}.tbi-hc-rt{display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;white-space:nowrap;color:var(--dsw-alias-label-secondary)}.tbi-hc-acts{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding-top:6px;border-top:0.5px solid var(--dsw-alias-border-l1)}.tbi-hc-btn{height:24px;padding:0 8px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);font-size:12px;cursor:pointer}@media (hover:hover){.tbi-pill:hover{background-color:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l2)}.tbi-hc-btn:hover{background-color:var(--dsw-alias-interactive-bg-hover)}}@media (prefers-reduced-motion:reduce){.tbi-pill{transition:none}}`,
      },
    },
  }),
})
