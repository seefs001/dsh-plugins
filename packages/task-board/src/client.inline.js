window.__ModuleLoader__.load({
  id: 'dsh-task-board',
  chunk: 'client.inline.js',
  factory(require) {
    const React = require('react')
    const primitives = require('@deepseek-ai/dsh-client-ui-primitives')
    const {
      Button, Checkbox, HoverCard, HoverCardGroup, Input, Menu, StateDot, TextShimmer, writeClipboard,
      IconChevronDownOutlineRegular, IconCloseOutlineRegular, IconEditOutlineRegular,
      IconEllipsisOutlineRegular, IconLinkOutlineRegular, IconPlusOutlineRegular,
      IconSparkleRegular, IconTrashOutlineRegular,
    } = primitives
    const h = React.createElement
    const MUTED_DOT = 'var(--dsw-alias-label-tertiary)'
    const PANEL_FOLD_LIMIT = 5
    const PRIO_DISPLAY = ['urgent', 'high', 'medium', 'low', 'none']
    const isFn = v => typeof v === 'function'
    const isStr = v => typeof v === 'string'
    const hBtn = (p, ...c) => h('button', { type: 'button', ...p }, ...c)
    const isComposingEvent = e => Boolean(e?.isComposing || e?.nativeEvent?.isComposing || e?.keyCode === 229)
    const IconBolt = () => h('svg', { viewBox: '0 0 16 16', width: 12, height: 12, 'aria-hidden': true },
      h('path', { d: 'M9.2 1.5 3.5 9h4l-.8 5.5L12.5 7h-4z', fill: 'currentColor' }))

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

    function createSessionPanelSection(api) {
      const {
        store, t, tf, cwdOf, resolveSession, openTasksOf, taskIdent, useSlice, shallowEq,
        peekTask, stagesFor, taskRtOf, isClosed, isErrReason, stageLbl, getLang, ATTN,
        formatOpError, useCos, wrapTip, setModal, getModalState, taskMenuItems,
      } = api

      return function SessionPanelSection({ sessionId, dismissOverlay, renderFactorySlot, t: stT }) {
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
          const curModal = getModalState()
          if (curModal?.kind === 'unlink' && curModal.sessionId !== sessionId) setModal(null)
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
        const activeStages = activeTask ? stagesFor(state, activeTask.projectId) : []
        const openTasks = openTasksOf(state)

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

        const toggleTarget = (sub, done) => {
          const stages = stagesFor(state, sub.projectId)
          return done ? stages.find(s => !isClosed(s.category)) : stages.find(s => s.category === 'completed')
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
          ? h(HoverCard, {
            grouped: true,
            side: 'start',
            gap: 16,
            surface: 'theme',
            disabled: Boolean(disabled),
            anchor,
            content,
          })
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
                }, dot(activeStageColor), h('span', { className: 'tbc-e' }, stageLbl(activeStage?.name) || tr('stage')), h(IconChevronDownOutlineRegular, { size: 12 })),
                items: activeStages.map(st => ({ id: st.id, label: stageLbl(st.name), icon: dot(st.color) })),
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
                  const target = toggleTarget(sub, done)
                  const reason = !target && (getLang() === 'zh'
                    ? done ? '请先配置开放阶段' : '请先配置完成阶段'
                    : done ? 'Add an open stage first' : 'Add a completed stage first')
                  const isDel = delSubId === sub.id
                  const subRow = panelRow({
                    kind: 'subtask',
                    lead: h('span', { className: 'tbc-ckw', title: reason || undefined },
                      h(Checkbox, { className: 'tbc-ck', checked: done, disabled: busy || !target, label: reason || sub.title,
                        onChange: () => target && void runOp({ action: 'update_task', taskId: sub.id, statusId: target.id, expectedVersion: sub.version }) })),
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
    }

    function createHashMenuBody(api) {
      const { ctx, t, detectHash } = api

      return function HashMenuBody({ sessionId, useInput, inputActions, bus: activeBus, busRev }) {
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

        React.useEffect(() => { setIndex(0) }, [hit?.query])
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
          const hasModalDialog = () => typeof document !== 'undefined' && Boolean(document.querySelector('[role="dialog"][aria-modal="true"], [data-menu-popup]'))
          if (hasModalDialog()) { dismiss(); return undefined }
          const onKey = ev => {
            if (ev.defaultPrevented || isComposingEvent(ev)) return
            if (hasModalDialog()) { dismiss(); return }
            if (ev.key === 'Escape') {
              dismiss()
              ev.preventDefault()
              ev.stopPropagation()
              ev.stopImmediatePropagation()
              return
            }
            const c = card()
            const target = ev.target
            if (!c || !(target instanceof Node) || !c.contains(target)) return
            const inEditable = target instanceof HTMLElement
              && (target.isContentEditable || Boolean(target.closest('input, textarea, [contenteditable="true"], .ProseMirror')))
            if (!inEditable || target.closest('[data-composer-composing]')) return
            let handled = true
            if (ev.key === 'ArrowDown') setIndex(i => (i + 1) % flat.length)
            else if (ev.key === 'ArrowUp') setIndex(i => (i - 1 + flat.length) % flat.length)
            else if (ev.key === 'Tab' && !ev.altKey && !ev.ctrlKey && !ev.metaKey) {
              if (ev.shiftKey) dismiss()
              else if (!ev.repeat) pick(flat[Math.min(index, flat.length - 1)])
            } else if (ev.key === 'Enter' && !ev.shiftKey && !ev.altKey && !ev.getModifierState?.('AltGraph') && !(ev.ctrlKey && ev.metaKey)) {
              if (!ev.repeat) pick(flat[Math.min(index, flat.length - 1)])
            } else handled = false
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
    }

    function createInlineViews(api) {
      return {
        pill: createInlinePill(api),
        SessionPanelSection: createSessionPanelSection(api),
        HashMenuBody: createHashMenuBody(api),
      }
    }

    return { createInlinePill, createInlineViews }
  },
  meta: () => ({
    stylesheets: {
      'client.inline.css': {
        text: () => `.tbi-pill{display:inline-flex;align-items:center;gap:4px;box-sizing:border-box;max-width:100%;min-width:0;height:20px;margin:0 1px;padding:0 6px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-xs,4px);background-color:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);font:inherit;font-family:var(--ds-font-family-code);font-size:0.84em;font-weight:500;font-variant-numeric:tabular-nums;line-height:18px;text-decoration:none;cursor:pointer;vertical-align:middle;overflow:hidden;transition:background-color 120ms ease,border-color 120ms ease}.tbi-pill.is-closed{color:var(--dsw-alias-label-tertiary)}.tbi-pill.is-closed .tbi-id{text-decoration:line-through}.tbi-pill:focus-visible{outline:none;box-shadow:0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}.tbi-id{flex:none;font-variant-numeric:tabular-nums;line-height:18px}.tbi-short{display:none;flex:0 1 auto;min-width:0;max-width:10em;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media(hover:none),(pointer:coarse){.tbi-short{display:inline-block}}.tbi-dot{display:inline-block;width:6px;height:6px;border-radius:50%;corner-shape:round;flex:none}.tbi-pulse{display:inline-block;width:5px;height:5px;border-radius:50%;corner-shape:round;flex:none}.tbi-pulse.is-running{background:var(--dsw-alias-state-business-primary);animation:tbi-breathe 1.6s ease-in-out infinite}.tbi-pulse.is-warn{background:var(--dsw-alias-state-warn-primary)}.tbi-pulse.is-error{background:var(--dsw-alias-state-error-primary)}@keyframes tbi-breathe{0%,100%{opacity:.35}50%{opacity:1}}.tbi-mdot{display:inline-block;width:7px;height:7px;border-radius:50%;corner-shape:round}.tbi-hc{display:flex;flex-direction:column;gap:6px;width:284px;max-width:100%;padding:2px;font-size:12px;line-height:17px;color:var(--dsw-alias-label-primary)}.tbi-hc-top{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}.tbi-hc-id{flex:0 0 auto;font-family:var(--ds-font-family-code);font-size:11px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);white-space:nowrap}.tbi-hc-stg{display:inline-flex;align-items:center;gap:4px;flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:11px;color:var(--dsw-alias-label-secondary)}.tbi-hc-ttl{font-size:13px;font-weight:600;line-height:18px;color:var(--dsw-alias-label-primary);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}.tbi-hc-meta{display:flex;align-items:center;flex-wrap:wrap;gap:6px;min-width:0;font-size:11px;color:var(--dsw-alias-label-secondary)}.tbi-hc-chip{flex:0 0 auto;padding:0 5px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-xs,4px);white-space:nowrap}.tbi-hc-prj{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--dsw-alias-label-tertiary)}.tbi-hc-rt{display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;white-space:nowrap;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary)}.tbi-hc-acts{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding-top:6px;border-top:0.5px solid var(--dsw-alias-border-l1)}.tbi-hc-btn{height:24px;padding:0 8px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-primary);font-size:12px;cursor:pointer;transition:background-color 120ms ease}@media (hover:hover){.tbi-pill:hover{background-color:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l2)}.tbi-hc-btn:hover{background-color:var(--dsw-alias-interactive-bg-hover)}}@media (prefers-reduced-motion:reduce){.tbi-pill,.tbi-hc-btn{transition:none}.tbi-pulse.is-running{animation:none}}.tbc-hm-menu{--c1:var(--dsw-alias-label-primary);--c2:var(--dsw-alias-label-secondary);--c3:var(--dsw-alias-label-tertiary);--b1:var(--dsw-alias-border-l1);--hv:var(--dsw-alias-interactive-bg-hover);--rm:var(--dsw-radius-md);display:flex;flex-direction:column;border-radius:var(--rm);box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;position:absolute;inset:auto 0 calc(100% + 4px) 0;z-index:68;max-height:min(320px,45dvh);padding:4px;background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);backdrop-filter:var(--dsw-menu-backdrop-filter);box-shadow:var(--dsw-elevation-prominent);--dsw-elevation-stroke-color:var(--b1)}.tbc-hm-anchor{display:none}.tbc-hm-title{padding:5px 8px 2px;font-size:11px;line-height:15px;color:var(--c3)}.tbc-hm-title:not(:first-child){margin-top:4px;padding-top:7px;border-top:.5px solid var(--b1)}.tbc-hm-item{display:flex;align-items:center;gap:6px;border-radius:var(--rm);border:0;background:0 0;cursor:pointer;width:100%;min-height:34px;padding:6px 8px;color:var(--c1);font:inherit;font-size:13px;line-height:20px;text-align:left}.tbc-hm-item[aria-selected=true]{background:var(--hv)}.tbc-hm-hash{flex:none;width:18px;text-align:center;color:var(--dsw-alias-menu-icon,var(--c3))}.tbc-hm-name{flex:none;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;max-width:55%}.tbc-hm-meta{display:inline-flex;align-items:center;flex:none;gap:4px;font-size:12px;color:var(--c3)}.tbc-hm-fast{display:inline-flex;align-items:center;color:var(--dsw-alias-state-warn-primary)}.tbc-hm-desc{flex:1;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;text-align:right;font-size:12px;color:var(--c3)}@media (max-width:768px),(pointer:coarse){.tbc-hm-menu{background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));backdrop-filter:none;-webkit-backdrop-filter:none}}`,
      },
    },
  }),
})
