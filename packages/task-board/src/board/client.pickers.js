import {
  Button,
  IconChevronDownOutlineRegular,
  IconCloseOutlineRegular,
  IconLinkOutlineRegular,
  IconNewChatOutlineRegular,
  IconPlayOutlineRegular,
  IconPlusOutlineRegular,
  IconRightUpOutlineRegular,
  IconWarningTriangleOutlineRegular,
  Menu,
  SegmentedTabs,
  StateDot,
  Tag,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { PRIORITY_ORDER, React, h } from './client.constants.js'
import {
  EMBED_BAR_NARROW_PX,
  EMBED_TABS_MAX,
  PriorityIcon,
  StageIcon,
  buildSessionLinkModel,
  buildTaskPickerModel,
  filterLinkedSessionIds,
  labelsForProject,
  pathBaseName,
  sortLinkedSessionIds,
  stagesForProject,
} from './client.helpers.js'

export function registerBoardPickers(tb) {
  const { store, t, tf, displayStageName, wrapTip } = tb

  function buildTaskPickerMenuEntries(model, badgeOf = null) {
    return model.entries.map(entry => {
      if (entry.kind === 'label') {
        return { type: 'label', id: entry.id, text: t(entry.groupKey) }
      }
      const badgeText = badgeOf ? badgeOf(entry.task, entry) : null
      const trailingText = badgeText || (entry.isClosed && entry.stage ? displayStageName(entry.stage.name) : '')
      return {
        id: entry.task.id,
        icon: h('span', { className: 'tbp-stage-dot', style: { background: entry.stage?.color || 'var(--tbp-t3)' } }),
        label: h('span', { className: `tbp-menu-row${entry.isClosed ? ' is-closed' : ''}` },
          h('span', { className: 'tbp-menu-mono' }, entry.ident),
          h('span', { className: 'tbp-menu-title', title: entry.task.title }, entry.task.title),
          trailingText ? h('span', { className: 'tbp-menu-meta' }, trailingText) : null),
      }
    })
  }

  function buildTaskPickerFooter(model, clearLabel) {
    const footer = []
    if (clearLabel && model.hasSelection) {
      footer.push({ id: '__clear__', label: clearLabel, icon: h(IconCloseOutlineRegular, { size: 13 }) })
    }
    let summaryText = ''
    if (model.query) {
      if (model.truncated) {
        summaryText = tf('pickerFooterMatchesTruncated', { matched: model.matchedCount, shown: model.renderedCount })
      } else if (model.matchedCount > 0) {
        summaryText = tf('pickerFooterMatches', { matched: model.matchedCount, total: model.totalCount })
      }
    } else if (model.truncated) {
      summaryText = tf('pickerFooterTruncated', { total: model.totalCount, shown: model.renderedCount })
    } else if (model.totalCount > 8) {
      summaryText = tf('pickerFooterTotal', { total: model.totalCount })
    }
    if (summaryText) {
      footer.push({ type: 'label', id: '__summary__', text: summaryText })
    }
    return footer.length > 0 ? footer : undefined
  }

  function TaskPickerMenu({
    tasks = [],
    projects = [],
    stages = [],
    tasksById = null,
    projectId = null,
    filterByProject = true,
    excludeTaskId = null,
    excludeDescendantsOf = null,
    excludedIds = null,
    mode = 'single',
    selectedId = null,
    selectedIds = null,
    boostTaskId = null,
    badgeOf = null,
    onSelect,
    onToggle,
    onClear,
    clearLabel = null,
    searchLabel = null,
    emptyMessage = null,
    noCandidatesMessage = null,
    align = 'start',
    side = 'bottom',
    disabled = false,
    keepOpenOnSelect = null,
    minWidthFromAnchor = false,
    className,
    listClassName = 'tbp-picker-menu',
    trigger = null,
    open: controlledOpen,
    onOpenChange,
    anchorPoint,
    returnFocus,
  }) {
    const [innerOpen, setInnerOpen] = React.useState(false)
    const [query, setQuery] = React.useState('')
    const isControlled = typeof controlledOpen === 'boolean'
    const open = isControlled ? controlledOpen : innerOpen
    const shown = open && !disabled
    const isMulti = mode === 'multi'
    const keepOpen = keepOpenOnSelect ?? isMulti

    const setOpen = React.useCallback(next => {
      const val = typeof next === 'function' ? next(open) : next
      if (!isControlled) setInnerOpen(val)
      onOpenChange?.(val)
      if (!val) setQuery('')
    }, [open, isControlled, onOpenChange])

    React.useEffect(() => {
      if (!shown) setQuery('')
    }, [shown])

    const model = React.useMemo(() => {
      if (!shown) {
        return {
          totalCount: 0,
          matchedCount: 0,
          renderedCount: 0,
          truncated: false,
          hasSelection: false,
          query: '',
          entries: [],
        }
      }
      return buildTaskPickerModel({
        tasks,
        projects,
        stages,
        tasksById,
        projectId,
        filterByProject,
        excludeTaskId,
        excludeDescendantsOf,
        excludedIds,
        selectedId,
        selectedIds,
        boostTaskId,
        query,
      })
    }, [shown, tasks, projects, stages, tasksById, projectId, filterByProject, excludeTaskId, excludeDescendantsOf, excludedIds, selectedId, selectedIds, boostTaskId, query])

    const items = React.useMemo(
      () => (shown ? buildTaskPickerMenuEntries(model, badgeOf) : []),
      [shown, model, badgeOf],
    )
    const footer = React.useMemo(
      () => (shown ? buildTaskPickerFooter(model, clearLabel) : undefined),
      [shown, model, clearLabel],
    )
    const selectedSet = React.useMemo(() => {
      const set = new Set(selectedIds ?? [])
      if (selectedId) set.add(selectedId)
      return set
    }, [selectedId, selectedIds])

    const handleClose = React.useCallback(() => setOpen(false), [setOpen])
    const handleToggle = React.useCallback(e => {
      e?.stopPropagation?.()
      if (!disabled) setOpen(v => !v)
    }, [disabled, setOpen])

    const resolvedEmpty = model.totalCount === 0
      ? (noCandidatesMessage ?? t('taskPickerNoCandidates'))
      : (emptyMessage ?? t('taskPickerEmpty'))

    return h(Menu, {
      open: shown,
      onClose: handleClose,
      portal: true,
      dense: true,
      align,
      side,
      maxVisibleRows: 8,
      selection: 'check',
      selectedId: isMulti ? undefined : (selectedId ?? undefined),
      selectedIds: isMulti ? (selectedIds ?? []) : undefined,
      minWidthFromAnchor,
      anchor: typeof trigger === 'function' ? trigger({ open: shown, toggle: handleToggle }) : trigger,
      anchorPoint,
      returnFocus,
      className,
      listClassName,
      search: {
        label: searchLabel ?? t('taskPickerSearch'),
        clearLabel: t('clearSearch'),
        value: query,
        onChange: setQuery,
        emptyMessage: resolvedEmpty,
        skipAutoFocusOnTouch: true,
      },
      items,
      footer,
      onSelect: id => {
        if (id === '__clear__') {
          if (!keepOpen) setOpen(false)
          if (onClear) void onClear()
          else void onSelect?.(null)
          return
        }
        if (!keepOpen) setOpen(false)
        if (isMulti) {
          const nextSelected = !selectedSet.has(id)
          if (onToggle) void onToggle(id, nextSelected)
          else void onSelect?.(id)
          return
        }
        if (id !== selectedId) void onSelect?.(id)
      },
    })
  }

  function SessionLinkMenu({
    excludeSessionIds = [],
    projectCwd = '',
    runtime = null,
    onSelect,
    disabled = false,
    align = 'end',
    side = 'bottom',
    className,
    trigger,
  }) {
    const [open, setOpen] = React.useState(false)
    const [query, setQuery] = React.useState('')
    const shown = open && !disabled

    React.useEffect(() => {
      if (!shown) setQuery('')
    }, [shown])

    const rawSessions = shown && typeof tb.listRecentSessions === 'function' ? tb.listRecentSessions() : []
    const model = React.useMemo(() => {
      if (!shown) {
        return {
          totalCount: 0,
          matchedCount: 0,
          renderedCount: 0,
          truncated: false,
          query: '',
          sameProject: [],
          other: [],
        }
      }
      return buildSessionLinkModel({
        sessions: rawSessions,
        excludeSessionIds,
        projectCwd,
        runtime,
        query,
      })
    }, [shown, rawSessions, excludeSessionIds, projectCwd, runtime, query])

    const projectBase = pathBaseName(projectCwd)
    const renderSessionItem = (s, inProjGroup) => {
      const dotState = tb.dotStateOf(s.runtime)
      const ago = s.activityAt ? tb.formatAgo(s.activityAt) : ''
      const showDir = s.dirBase && (!inProjGroup || s.dirBase !== projectBase)
      const metaText = [showDir ? s.dirBase : '', ago].filter(Boolean).join(' · ')
      return {
        id: s.id,
        icon: h(StateDot, { state: dotState, size: dotState === 'ongoing' ? undefined : 8 }),
        label: h('span', { className: 'tbp-menu-row' },
          h('span', { className: `tbp-menu-title${s.title ? '' : ' is-mono'}`, title: s.title || s.id }, s.title || s.id),
          metaText ? h('span', { className: 'tbp-menu-meta' }, metaText) : null),
      }
    }

    const items = []
    if (shown) {
      if (model.sameProject.length > 0) {
        items.push({ type: 'label', id: '__grp_proj__', text: t('sessionGroupProject') })
        for (const s of model.sameProject) items.push(renderSessionItem(s, true))
      }
      if (model.other.length > 0) {
        if (model.sameProject.length > 0) {
          items.push({ type: 'label', id: '__grp_other__', text: t('sessionGroupOther') })
        }
        for (const s of model.other) items.push(renderSessionItem(s, false))
      }
    }

    let footerText = ''
    if (shown) {
      if (model.query) {
        if (model.truncated) {
          footerText = tf('sessionFooterMatchesTruncated', { matched: model.matchedCount, shown: model.renderedCount })
        } else if (model.matchedCount > 0) {
          footerText = tf('sessionFooterMatches', { matched: model.matchedCount, total: model.totalCount })
        }
      } else if (model.truncated) {
        footerText = tf('sessionFooterTruncated', { total: model.totalCount, shown: model.renderedCount })
      } else if (model.totalCount > 8) {
        footerText = tf('sessionFooterTotalFilter', { total: model.totalCount })
      } else if (model.totalCount > 0) {
        footerText = tf('sessionFooterTotal', { total: model.totalCount })
      }
    }
    const footer = footerText ? [{ type: 'label', id: '__sess_summary__', text: footerText }] : undefined

    const handleClose = React.useCallback(() => {
      setOpen(false)
      setQuery('')
    }, [])
    const handleToggle = React.useCallback(e => {
      e?.stopPropagation?.()
      if (!disabled) setOpen(v => !v)
    }, [disabled])

    return h(Menu, {
      open: shown,
      onClose: handleClose,
      portal: true,
      dense: true,
      align,
      side,
      maxVisibleRows: 8,
      className,
      listClassName: 'tbp-picker-menu',
      anchor: typeof trigger === 'function' ? trigger({ open: shown, toggle: handleToggle }) : trigger,
      search: {
        label: t('sessionPickerSearch'),
        clearLabel: t('clearSearch'),
        value: query,
        onChange: setQuery,
        emptyMessage: model.totalCount === 0 ? t('noAvailableChats') : t('noMatchingChats'),
        skipAutoFocusOnTouch: true,
      },
      items,
      footer,
      onSelect: id => {
        setOpen(false)
        setQuery('')
        void onSelect?.(id)
      },
    })
  }

  function QuickPalette({ mode, task, state, tasksById, anchorPoint, returnFocus, onClose, onMutate, showToast }) {
    const [query, setQuery] = React.useState('')

    React.useEffect(() => {
      setQuery('')
    }, [mode, task.id])

    const q = query.trim().toLowerCase()
    const projectStages = React.useMemo(() => stagesForProject(state, task.projectId), [state, task.projectId])
    const availLabels = React.useMemo(() => labelsForProject(state, task.projectId), [state, task.projectId])

    if (mode === 'parent') {
      return h(TaskPickerMenu, {
        open: true,
        onOpenChange: next => { if (!next) onClose() },
        anchorPoint,
        returnFocus,
        tasks: state.tasks,
        projects: state.projects,
        stages: state.stages,
        tasksById,
        projectId: task.projectId,
        filterByProject: true,
        excludeTaskId: task.id,
        excludeDescendantsOf: task.id,
        selectedId: task.parentTaskId ?? null,
        clearLabel: t('clearParent'),
        searchLabel: `${t('palette_parent')} · ${task.title.slice(0, 24)}`,
        onSelect: nextParentId => {
          void onMutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, parentTaskId: nextParentId })
        },
      })
    }

    let items = []
    if (mode === 'stage') {
      items = projectStages
        .filter(s => !q || s.name.toLowerCase().includes(q) || displayStageName(s.name).toLowerCase().includes(q))
        .map(s => ({
          id: s.id,
          label: displayStageName(s.name),
          icon: h(StageIcon, { category: s.category, color: s.color, size: 13 }),
        }))
    } else if (mode === 'priority') {
      items = PRIORITY_ORDER
        .filter(p => !q || t(`prio_${p}`).toLowerCase().includes(q) || p.includes(q))
        .map(p => ({
          id: p,
          label: t(`prio_${p}`),
          icon: h(PriorityIcon, { priority: p, size: 12 }),
        }))
    } else {
      items = availLabels
        .filter(l => !q || l.name.toLowerCase().includes(q))
        .map(l => ({
          id: l.id,
          label: l.name,
          icon: h('span', { className: 'tbp-dot', style: { background: l.color } }),
        }))
      const exact = availLabels.some(l => l.name.toLowerCase() === q)
      if (q && !exact) {
        items.push({
          id: '__create__',
          label: tf('paletteCreateLabel', { name: query.trim() }),
          icon: h(IconPlusOutlineRegular, { size: 13 }),
        })
      }
    }

    return h(Menu, {
      open: true,
      onClose,
      portal: true,
      dense: true,
      maxVisibleRows: 8,
      selection: 'check',
      selectedId: mode === 'stage' ? task.statusId : mode === 'priority' ? task.priority : undefined,
      selectedIds: mode === 'labels' ? task.labelIds : undefined,
      anchor: null,
      anchorPoint,
      returnFocus,
      listClassName: 'tbp-picker-menu',
      search: {
        label: `${t(`palette_${mode}`)} · ${task.title.slice(0, 24)}`,
        clearLabel: t('clearSearch'),
        value: query,
        onChange: setQuery,
        emptyMessage: t('paletteEmpty'),
        skipAutoFocusOnTouch: true,
      },
      items,
      onSelect: id => {
        if (mode === 'stage') {
          onClose()
          if (id !== task.statusId) {
            void onMutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, statusId: id })
          }
          return
        }
        if (mode === 'priority') {
          onClose()
          if (id !== task.priority) {
            void onMutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, priority: id })
          }
          return
        }
        if (id === '__create__') {
          const name = query.trim()
          if (!name) return
          void onMutate({
            action: 'update_task',
            taskId: task.id,
            expectedVersion: task.version,
            addLabels: [name],
            autoCreateLabels: true,
          }).then(ok => {
            if (ok) {
              setQuery('')
              showToast(t('labelCreated'))
            }
          })
          return
        }
        const has = task.labelIds.includes(id)
        const nextIds = has ? task.labelIds.filter(x => x !== id) : [...task.labelIds, id]
        void onMutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, labelIds: nextIds })
      },
    })
  }

  function EmbeddedSessionPane({
    task,
    sessionId,
    onSelectSessionId,
    runtime,
    projectCwd = '',
    SessionProvider,
    renderSlot,
    onOpenSession,
    onOpenStartChat,
    onLinkSession,
    busy = false,
  }) {
    const canEmbed = Boolean(SessionProvider && typeof renderSlot === 'function' && typeof tb.retainSession === 'function' && tb.convSlot)
    const sessionIds = task?.sessionIds ?? []
    const orderedSessionIds = React.useMemo(
      () => sortLinkedSessionIds(sessionIds, task?.primarySessionId, runtime),
      [sessionIds, task?.primarySessionId, runtime],
    )
    const activeSessionId = sessionId && sessionIds.includes(sessionId)
      ? sessionId
      : (task?.primarySessionId && sessionIds.includes(task.primarySessionId) ? task.primarySessionId : (orderedSessionIds[0] ?? null))

    const views = tb.useConversationViews()
    const [activeView, setActiveView] = React.useState('chat')
    const [retention, setRetention] = React.useState({ status: 'idle' })
    const [retryNonce, setRetryNonce] = React.useState(0)
    const [switchOpen, setSwitchOpen] = React.useState(false)
    const [switchQuery, setSwitchQuery] = React.useState('')
    const [isNarrowBar, setIsNarrowBar] = React.useState(false)
    const barRef = React.useRef(null)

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
      setSwitchOpen(false)
      setSwitchQuery('')
    }, [task?.id])

    const hasSessions = orderedSessionIds.length > 0
    React.useEffect(() => {
      if (!hasSessions) return undefined
      const el = barRef.current
      const updateWidth = width => {
        if (typeof width === 'number' && width > 0) {
          setIsNarrowBar(width < EMBED_BAR_NARROW_PX)
        } else if (typeof window !== 'undefined' && typeof window.innerWidth === 'number') {
          setIsNarrowBar(window.innerWidth <= 520)
        }
      }
      updateWidth(el?.getBoundingClientRect?.().width ?? 0)
      if (el && typeof ResizeObserver === 'function') {
        const ro = new ResizeObserver(entries => {
          const w = entries[0]?.contentRect?.width ?? el.getBoundingClientRect?.().width ?? 0
          updateWidth(w)
        })
        ro.observe(el)
        return () => ro.disconnect()
      }
      if (typeof window !== 'undefined') {
        const onResize = () => updateWidth(el?.getBoundingClientRect?.().width ?? 0)
        window.addEventListener('resize', onResize)
        return () => window.removeEventListener('resize', onResize)
      }
      return undefined
    }, [hasSessions])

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
        acquired = tb.retainSession(activeSessionId, controller.signal)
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

    if (orderedSessionIds.length === 0) {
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
            h(SessionLinkMenu, {
              excludeSessionIds: sessionIds,
              projectCwd,
              runtime,
              disabled: busy,
              align: 'start',
              onSelect: id => void onLinkSession?.(task, id),
              trigger: ({ toggle }) => h(Button, {
                size: 'sm',
                variant: 'outline',
                disabled: busy,
                icon: h(IconLinkOutlineRegular, { size: 13 }),
                onClick: toggle,
              }, t('linkExistingChat')),
            }))))
    }

    const singleTitle = activeSessionId ? tb.sessionTitleOf(activeSessionId) : ''
    const activeIsPrimary = Boolean(activeSessionId && activeSessionId === task?.primarySessionId)
    const activeIsStale = Boolean(activeRt?.binding?.taskId === task?.id && activeRt?.binding?.stale === true && activeRt?.binding?.staleGate !== 'off')
    const useDropdownSwitcher = orderedSessionIds.length > EMBED_TABS_MAX || (orderedSessionIds.length > 1 && isNarrowBar)
    const filteredSwitchIds = useDropdownSwitcher && switchOpen
      ? filterLinkedSessionIds(orderedSessionIds, switchQuery, tb.sessionTitleOf)
      : []

    return h('div', { className: 'tbp-embed' },
      h('div', { ref: barRef, className: 'tbp-embed-bar' },
        h('div', {
          className: 'tbp-embed-sessions',
          role: !useDropdownSwitcher && orderedSessionIds.length > 1 ? 'tablist' : undefined,
          'aria-label': !useDropdownSwitcher && orderedSessionIds.length > 1 ? t('sectionChats') : undefined,
        },
        useDropdownSwitcher
          ? h(Menu, {
            open: switchOpen,
            onClose: () => { setSwitchOpen(false); setSwitchQuery('') },
            portal: true,
            dense: true,
            align: 'start',
            maxVisibleRows: 8,
            selection: 'check',
            selectedId: activeSessionId ?? undefined,
            className: 'tbp-embed-switcher-wrap',
            listClassName: 'tbp-picker-menu',
            anchor: h('button', {
              type: 'button',
              className: 'tbp-embed-switcher',
              title: tb.sessionTitleOf(activeSessionId) || activeSessionId || '',
              'aria-haspopup': 'menu',
              'aria-expanded': switchOpen,
              'aria-label': tf('sessionSwitchLabel', { n: orderedSessionIds.length }),
              onClick: () => setSwitchOpen(v => !v),
            },
            h(StateDot, { state: tb.dotStateOf(activeRt), size: activeRtState === 'running' ? undefined : 8 }),
            h('span', { className: 'tbp-embed-tab-txt', title: singleTitle }, singleTitle),
            activeIsPrimary && !isNarrowBar ? h('span', { className: 'tbp-embed-primary-tag' }, t('primarySession')) : null,
            activeIsStale ? h(Tag, { tone: 'warning' }, t('specStaleBadge')) : null,
            h('span', { className: 'tbp-embed-count' }, orderedSessionIds.length),
            h(IconChevronDownOutlineRegular, { size: 12, className: 'tbp-embed-chev' })),
            search: {
              label: t('sessionSwitchSearch'),
              clearLabel: t('clearSearch'),
              value: switchQuery,
              onChange: setSwitchQuery,
              emptyMessage: t('noMatchingChats'),
              skipAutoFocusOnTouch: true,
            },
            items: filteredSwitchIds.map(sid => {
              const rt = runtime?.[sid] ?? { state: 'idle' }
              const sTitle = tb.sessionTitleOf(sid)
              const isPrimary = sid === task?.primarySessionId
              const isStale = rt.binding?.taskId === task?.id && rt.binding?.stale === true && rt.binding?.staleGate !== 'off'
              const dotState = tb.dotStateOf(rt)
              return {
                id: sid,
                icon: h(StateDot, { state: dotState, size: dotState === 'ongoing' ? undefined : 8 }),
                label: h('span', { className: 'tbp-menu-row' },
                  h('span', { className: `tbp-menu-title${sTitle ? '' : ' is-mono'}`, title: sTitle || sid }, sTitle || sid),
                  isPrimary ? h('span', { className: 'tbp-menu-badge' }, t('primarySession')) : null,
                  isStale ? h('span', { className: 'tbp-menu-badge is-warn' }, t('specStaleBadge')) : null),
              }
            }),
            footer: [{ type: 'label', id: '__switch_cnt__', text: tf('sessionSwitchFooter', { n: orderedSessionIds.length }) }],
            onSelect: sid => {
              setSwitchOpen(false)
              setSwitchQuery('')
              onSelectSessionId?.(sid)
            },
          })
          : orderedSessionIds.length > 1
            ? orderedSessionIds.map(sid => {
              const rt = runtime?.[sid] ?? { state: 'idle' }
              const sTitle = tb.sessionTitleOf(sid)
              const label = sTitle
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
              h(StateDot, { state: tb.dotStateOf(rt), size: rt.state === 'running' ? undefined : 7 }),
              h('span', { className: 'tbp-embed-tab-txt', title: label }, label),
              isStale ? h(Tag, { tone: 'warning' }, t('specStaleBadge')) : null)
            })
            : h('div', { className: 'tbp-embed-single', title: tb.sessionTitleOf(activeSessionId) || activeSessionId || '' },
              h(StateDot, { state: tb.dotStateOf(activeRt), size: activeRtState === 'running' ? undefined : 7 }),
              h('span', { className: 'tbp-embed-tab-txt', title: singleTitle }, singleTitle),
              activeIsStale ? h(Tag, { tone: 'warning' }, t('specStaleBadge')) : null),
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
                renderSlot(tb.convSlot, { view: effectiveView }))
              : h('div', { className: 'tbp-embed-status' }, h('span', null, t('loadingChat')))))
  }

  Object.assign(tb, {
    EmbeddedSessionPane,
    QuickPalette,
    SessionLinkMenu,
    TaskPickerMenu,
  })
}
