import {
  EMPTY_ARR,
  PRIORITY_SCORE,
  React,
  VALID_LAYOUTS,
  VALID_ROUTINE_SORTS,
  runtimeRankOf,
} from './client.constants.js'
import {
  getRoutineFreshness,
  getTaskRuntime,
  isClosedCategory,
  isWaitingStage,
  labelsForProject,
  readPrefs,
  sortStages,
  stageKeyOf,
  stagesForProject,
  useMediaQuery,
  writePrefs,
} from './client.helpers.js'

export function useBoardState(props, tb) {
  const { store, t, displayProjectName } = tb

  const { SessionProvider, renderSlot } = props ?? {}

  const canEmbedChat = Boolean(SessionProvider && typeof renderSlot === 'function' && typeof tb.retainSession === 'function')

  tb.useLocale()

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

  const [deskFilter, setDeskFilter] = React.useState(
    typeof initialPrefs.deskFilter === 'string' && initialPrefs.deskFilter.trim()
      ? initialPrefs.deskFilter.trim()
      : 'all',
  )

  const projectCosDeskSig = cos => {
    if (!cos) return ''
    const desks = Array.isArray(cos.desks)
      ? cos.desks.map(d => `${d.id}|${d.name}|${d.color}|${d.scope}|${d.paused ? 1 : 0}|${Array.isArray(d.projectIds) ? d.projectIds.join(',') : ''}|${d.defaultProjectId ?? ''}`).join(';')
      : ''
    const claims = cos.projectClaimMap && typeof cos.projectClaimMap === 'object'
      ? Object.entries(cos.projectClaimMap).toSorted(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}:${v}`).join(',')
      : ''
    const disp = cos.dispatchedSessions && typeof cos.dispatchedSessions === 'object'
      ? Object.entries(cos.dispatchedSessions).toSorted(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}:${v}`).join(',')
      : ''
    return `${cos.loaded ? 1 : 0}#${cos.defaultDeskId ?? ''}#${desks}#${claims}#${disp}`
  }

  const [cosSnap, setCosSnap] = React.useState(() => (typeof window !== 'undefined' ? (window.__DSH_COS__?.getSnapshot?.() ?? null) : null))

  const cosSigRef = React.useRef(projectCosDeskSig(cosSnap))

  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined
    let off = null
    let requestedLoad = false
    const syncCos = () => {
      const bus = window.__DSH_COS__
      if (!off && typeof bus?.subscribe === 'function') {
        off = bus.subscribe(syncCos)
      }
      const nextSnap = bus?.getSnapshot?.() ?? null
      if (nextSnap && !nextSnap.loaded && !requestedLoad) {
        requestedLoad = true
        void bus?.refresh?.()
      }
      const nextSig = projectCosDeskSig(nextSnap)
      if (nextSig !== cosSigRef.current) {
        cosSigRef.current = nextSig
        setCosSnap(nextSnap)
      }
    }
    syncCos()
    window.addEventListener?.('dsh:cos', syncCos)
    return () => {
      off?.()
      off = null
      window.removeEventListener?.('dsh:cos', syncCos)
    }
  }, [])

  const cosDesks = React.useMemo(
    () => (Array.isArray(cosSnap?.desks) ? cosSnap.desks : EMPTY_ARR),
    [cosSnap],
  )

  const activeDeskObj = React.useMemo(
    () => (deskFilter !== 'all' ? (cosDesks.find(d => d.id === deskFilter) ?? null) : null),
    [deskFilter, cosDesks],
  )

  const claimedProjectIds = React.useMemo(() => {
    const map = cosSnap?.projectClaimMap
    if (map && typeof map === 'object') return new Set(Object.keys(map))
    const set = new Set()
    for (const d of cosDesks) {
      if (d.scope === 'projects') {
        for (const pid of d.projectIds ?? []) set.add(pid)
      } else if (d.scope === 'standalone' && d.defaultProjectId && d.defaultProjectId !== 'prj_general') {
        set.add(d.defaultProjectId)
      }
    }
    return set
  }, [cosSnap, cosDesks])

  const projectMatchesDesk = React.useCallback((pid, deskObj) => {
    if (!deskObj) return true
    if (!pid) return deskObj.scope === 'all'
    if (deskObj.scope === 'projects') {
      return Array.isArray(deskObj.projectIds) && deskObj.projectIds.includes(pid)
    }
    if (deskObj.scope === 'standalone') {
      return Boolean(deskObj.defaultProjectId && pid === deskObj.defaultProjectId)
    }
    return !claimedProjectIds.has(pid)
  }, [claimedProjectIds])

  const taskMatchesDesk = React.useCallback((tk, deskObj) => {
    if (!deskObj || !tk) return true
    const dispMap = cosSnap?.dispatchedSessions
    if (dispMap && Array.isArray(tk.sessionIds)) {
      for (const sid of tk.sessionIds) {
        const ownerId = dispMap[sid]
        if (ownerId) return ownerId === deskObj.id
      }
    }
    return projectMatchesDesk(tk.projectId, deskObj)
  }, [cosSnap, projectMatchesDesk])

  const scopedProjects = React.useMemo(() => {
    const all = state?.projects ?? []
    if (!activeDeskObj) return all
    return all.filter(p => projectMatchesDesk(p.id, activeDeskObj))
  }, [state, activeDeskObj, projectMatchesDesk])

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

  const [desktopToolsOpen, setDesktopToolsOpen] = React.useState(false)

  const [collapsedCols, setCollapsedCols] = React.useState(() => new Set(Array.isArray(initialPrefs.collapsedCols) ? initialPrefs.collapsedCols : []))

  const [expandedDefaults, setExpandedDefaults] = React.useState(() => new Set())

  const [collapsedLanes, setCollapsedLanes] = React.useState(() => new Set())

  const [collapsedListGroups, setCollapsedListGroups] = React.useState(() => new Set())

  const [expandedListDefaults, setExpandedListDefaults] = React.useState(() => new Set())

  const [mobileColKey, setMobileColKey] = React.useState(null)

  const [drawerMode, setDrawerMode] = React.useState('details')

  const [detailSurface, setDetailSurface] = React.useState(initialPrefs.detailSurface === 'drawer' ? 'drawer' : 'full')

  const [specRailPref, setSpecRailPref] = React.useState(initialPrefs.specRailOpen !== false)

  const [specView, setSpecView] = React.useState(null)

  const [shortcutsOpen, setShortcutsOpen] = React.useState(false)

  const [lightbox, setLightbox] = React.useState(null)

  const specDirtyRef = React.useRef(false)

  const specNonceRef = React.useRef(0)

  const specLeaveRef = React.useRef(null)

  const detailActionsRef = React.useRef(null)

  const deepLinkConsumedRef = React.useRef(false)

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

  const [dropAck, setDropAck] = React.useState(false)

  React.useEffect(() => {
    setDropAck(false)
  }, [pendingDrop])

  const [pendingForceComplete, setPendingForceComplete] = React.useState(null)

  const [forceCompleteBusy, setForceCompleteBusy] = React.useState(false)

  const [pendingUnmetDepsStart, setPendingUnmetDepsStart] = React.useState(null)

  const [unmetDepsStartBusy, setUnmetDepsStartBusy] = React.useState(false)

  const [ctxMenu, setCtxMenu] = React.useState(null)

  const [palette, setPalette] = React.useState(null)

  const [toast, setToast] = React.useState(null)

  const [cmdPaletteOpen, setCmdPaletteOpen] = React.useState(false)

  const [primaryBusy, setPrimaryBusy] = React.useState(false)

  const [listQuickCreateOpen, setListQuickCreateOpen] = React.useState(false)

  const [listQuickCreateText, setListQuickCreateText] = React.useState('')

  const [listQuickCreateBusy, setListQuickCreateBusy] = React.useState(false)

  const [draggingId, setDraggingId] = React.useState(null)

  const [dropTarget, setDropTarget] = React.useState(null)

  const ctxMenuSeqRef = React.useRef(0)

  const dragMetaRef = React.useRef(null)

  const pendingScrollIdRef = React.useRef(null)

  const rootRef = React.useRef(null)

  const boardBodyRef = React.useRef(null)

  const boardMainRef = React.useRef(null)

  const searchRef = React.useRef(null)

  const listQuickInputRef = React.useRef(null)

  const undoStackRef = React.useRef([])

  const undoBusyRef = React.useRef(false)

  const undoSeqRef = React.useRef(0)

  const detailKit = tb.useDetailKit()

  React.useEffect(() => {
    const mainEl = boardMainRef.current
    const bodyEl = boardBodyRef.current
    if (!mainEl || !bodyEl) return undefined
    const syncScrollFade = () => {
      if (!mainEl.classList.contains('is-board')) {
        delete bodyEl.dataset.scrollXLeft
        delete bodyEl.dataset.scrollXRight
        return
      }
      const maxLeft = mainEl.scrollWidth - mainEl.clientWidth
      if (maxLeft <= 2) {
        delete bodyEl.dataset.scrollXLeft
        delete bodyEl.dataset.scrollXRight
        return
      }
      if (mainEl.scrollLeft > 2) bodyEl.dataset.scrollXLeft = 'true'
      else delete bodyEl.dataset.scrollXLeft
      if (mainEl.scrollLeft < maxLeft - 2) bodyEl.dataset.scrollXRight = 'true'
      else delete bodyEl.dataset.scrollXRight
    }
    syncScrollFade()
    mainEl.addEventListener('scroll', syncScrollFade, { passive: true })
    window.addEventListener('resize', syncScrollFade)
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(syncScrollFade) : null
    ro?.observe(mainEl)
    if (mainEl.firstElementChild) ro?.observe(mainEl.firstElementChild)
    return () => {
      mainEl.removeEventListener('scroll', syncScrollFade)
      window.removeEventListener('resize', syncScrollFade)
      ro?.disconnect()
    }
  }, [layout, specView, state])

  const showToast = React.useCallback((text, tone = 'ok', opts = null) => {
    setToast({
      text,
      tone,
      id: Date.now() + Math.random(),
      holdMs: opts?.holdMs,
      actions: opts?.actions,
    })
  }, [])

  const runUndoEntry = React.useCallback(async entry => {
    if (!entry || undoBusyRef.current) return false
    undoBusyRef.current = true
    try {
      let ok = false
      if (typeof entry.onUndo === 'function') {
        ok = (await entry.onUndo()) !== false
      } else if (entry.undoOp) {
        let op = entry.undoOp
        if (op.taskId && Object.hasOwn(op, 'expectedVersion')) {
          const latestTask = store.getSnapshot().state?.tasks?.find(tk => tk.id === op.taskId)
          if (latestTask && Number.isFinite(latestTask.version)) {
            op = { ...op, expectedVersion: latestTask.version }
          }
        }
        const res = await tb.execOp(op)
        ok = Boolean(res?.ok)
        if (!ok && res?.message) showToast(`${t('opFailed')}: ${res.message}`, 'error')
      }
      if (ok) showToast(entry.undoneText || t('undoDoneToast'))
      return ok
    } finally {
      undoBusyRef.current = false
    }
  }, [showToast])

  const triggerUndoById = React.useCallback(id => {
    const now = Date.now()
    undoStackRef.current = undoStackRef.current.filter(item => item.expiresAt > now)
    const idx = undoStackRef.current.findIndex(item => item.id === id)
    if (idx < 0) return false
    const [entry] = undoStackRef.current.splice(idx, 1)
    void runUndoEntry(entry)
    return true
  }, [runUndoEntry])

  const triggerLatestUndo = React.useCallback(() => {
    const now = Date.now()
    undoStackRef.current = undoStackRef.current.filter(item => item.expiresAt > now)
    if (undoStackRef.current.length === 0) return false
    const entry = undoStackRef.current.pop()
    void runUndoEntry(entry)
    return true
  }, [runUndoEntry])

  const hasUndo = React.useCallback(() => {
    const now = Date.now()
    undoStackRef.current = undoStackRef.current.filter(item => item.expiresAt > now)
    return undoStackRef.current.length > 0
  }, [])

  const pushUndo = React.useCallback(({ label, undoOp = null, onUndo = null, undoneText = null }) => {
    const now = Date.now()
    undoStackRef.current = undoStackRef.current.filter(item => item.expiresAt > now)
    undoSeqRef.current += 1
    const id = undoSeqRef.current
    undoStackRef.current.push({
      id,
      label,
      undoOp,
      onUndo,
      undoneText,
      expiresAt: now + 5000,
    })
    if (undoStackRef.current.length > 10) {
      undoStackRef.current.splice(0, undoStackRef.current.length - 10)
    }
    const mod = detailKit?.MOD_KEY || (typeof navigator !== 'undefined' && /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent || '') ? '⌘' : 'Ctrl')
    showToast(label, 'success', {
      holdMs: 5000,
      actions: [{
        label: `${t('undoBtn')} (${mod}Z)`,
        onClick: () => { triggerUndoById(id) },
      }],
    })
    return id
  }, [detailKit, showToast, triggerUndoById])

  React.useEffect(() => {
    writePrefs({
      projectFilter,
      deskFilter,
      layout,
      groupBy,
      subGroupBy,
      sortBy,
      routineSort,
      showClosed,
      compact,
      expandAllSubtasks,
      detailSurface,
      specRailOpen: specRailPref,
      collapsedCols: [...collapsedCols],
    })
  }, [projectFilter, deskFilter, layout, groupBy, subGroupBy, sortBy, routineSort, showClosed, compact, expandAllSubtasks, detailSurface, specRailPref, collapsedCols])

  React.useEffect(() => {
    setExpandedLimits({})
  }, [projectFilter, deskFilter, layout, groupBy, subGroupBy, sortBy])

  React.useEffect(() => {
    if (cosSnap?.loaded && deskFilter !== 'all' && !cosDesks.some(d => d.id === deskFilter)) {
      setDeskFilter('all')
    }
  }, [cosSnap, deskFilter, cosDesks])

  React.useEffect(() => {
    if (activeDeskObj && projectFilter !== 'all' && !projectMatchesDesk(projectFilter, activeDeskObj)) {
      setProjectFilter('all')
    }
  }, [activeDeskObj, projectFilter, projectMatchesDesk])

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

  const labelsByTask = React.useMemo(() => {
    const map = new Map()
    for (const tk of state?.tasks ?? EMPTY_ARR) {
      if (!Array.isArray(tk.labelIds) || tk.labelIds.length === 0) continue
      const list = []
      for (const id of tk.labelIds) {
        const lbl = labelById.get(id)
        if (lbl) list.push(lbl)
      }
      if (list.length > 0) map.set(tk.id, list)
    }
    return map
  }, [state, labelById])

  const runtimeByTask = React.useMemo(() => {
    const map = new Map()
    for (const tk of state?.tasks ?? EMPTY_ARR) {
      map.set(tk.id, getTaskRuntime(tk, runtime))
    }
    return map
  }, [state, runtime])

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
      if (activeDeskObj) {
        if (r.projectId === null) {
          if (activeDeskObj.scope !== 'all') return false
        } else if (!projectMatchesDesk(r.projectId, activeDeskObj)) {
          return false
        }
      }
      if (projectFilter === 'all') return true
      if (projectOnlyRoutines) return r.projectId === projectFilter
      return r.projectId === projectFilter || r.projectId === null
    })
  }, [routines, activeDeskObj, projectMatchesDesk, projectFilter, projectOnlyRoutines])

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
        return String(a.title ?? '').localeCompare(String(b.title ?? ''), tb.langTag())
      }
      if (routineSort === 'recent') {
        const diff = (b.lastRunAt ?? -1) - (a.lastRunAt ?? -1)
        if (diff !== 0) return diff
        return (b.updatedAt - a.updatedAt) || String(a.title ?? '').localeCompare(String(b.title ?? ''), tb.langTag())
      }
      if (routineSort === 'title') {
        return String(a.title ?? '').localeCompare(String(b.title ?? ''), tb.langTag())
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
    () => availFilterStages.find(s => isWaitingStage(s))?.color || 'var(--dsw-alias-state-warn-primary)',
    [availFilterStages],
  )

  const waitingCount = React.useMemo(() => {
    if (!state) return 0
    let count = 0
    for (const tk of state.tasks) {
      if (activeDeskObj && !taskMatchesDesk(tk, activeDeskObj)) continue
      if (projectFilter !== 'all' && tk.projectId !== projectFilter) continue
      const st = stageById.get(tk.statusId)
      if (st && isWaitingStage(st)) count += 1
    }
    return count
  }, [state, activeDeskObj, taskMatchesDesk, projectFilter, stageById])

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
      if (activeDeskObj && !taskMatchesDesk(tk, activeDeskObj)) continue
      if (projectFilter !== 'all' && tk.projectId !== projectFilter) continue
      const st = stageById.get(tk.statusId)
      if (st && isClosedCategory(st.category)) continue
      const rt = getTaskRuntime(tk, runtime)
      if (rt.state === 'needs_attention' || rt.state === 'ready') count += 1
    }
    return count
  }, [state, activeDeskObj, taskMatchesDesk, projectFilter, stageById, runtime])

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

  return {
    SessionProvider, activeDeskObj, activeSessionByTask, addingStarterKey, attentionCount,
    attentionOnly, availFilterStages, boardBodyRef, boardMainRef, canEmbedChat,
    capabilities, cmdPaletteOpen, collapsedCols, collapsedLanes, collapsedListGroups,
    collapsedParents, compact, cosDesks, cosSnap, ctxMenu, ctxMenuSeqRef,
    deepLinkConsumedRef, deleteRoutineTarget, deleteStageState, deleteTaskTarget,
    deskFilter, desktopToolsOpen, detailActionsRef, detailKit, detailSurface, dragMetaRef,
    draggingId, drawerMode, dropAck, dropBusy, dropTarget, dueRoutineCount,
    effectiveRoutineFilter, expandAllSubtasks, expandedDefaults, expandedLimits,
    expandedListDefaults, expandedParents, filterBarOpen, filteredRoutines,
    focusDetailsOpen, focusQueueMobileMode, focusedTaskId, forceCompleteBusy, groupBy,
    hasUndo, isMobileFocus, labelById, labelFilters, labelsByTask, lastHandledNavSeqRef,
    layout, lightbox, listDelSubId, listQuickCreateBusy, listQuickCreateOpen,
    listQuickCreateText, listQuickInputRef, manageOpen, mobileColKey, mobileToolsOpen,
    navSeq, navTarget, newProjectOpen, newTaskInitial, palette, pendingDrop,
    pendingForceComplete, pendingScrollIdRef, pendingTaskRef, pendingUnmetDepsStart,
    pinBusyId, primaryBusy, priorityFilter, projectById, projectFilter, projectMatchesDesk,
    projectOnlyRoutines, projectStagesCache, pushUndo, quickAddBusy, quickAddColKey,
    quickAddTitle, renderSlot, rootRef, routineFilter, routineFormState, routineSort,
    routineTasksMap, routines, routinesById, routinesNow, runRoutineTarget, runtime,
    runtimeByTask, scopedProjects, scopedRoutines, search, searchRef, selectedRoutineId,
    selectedTaskId, setActiveSessionByTask, setAddingStarterKey, setAttentionOnly,
    setCmdPaletteOpen, setCollapsedCols, setCollapsedLanes, setCollapsedListGroups,
    setCollapsedParents, setCompact, setCtxMenu, setDeleteRoutineTarget,
    setDeleteStageState, setDeleteTaskTarget, setDeskFilter, setDesktopToolsOpen,
    setDetailSurface, setDraggingId, setDrawerMode, setDropAck, setDropBusy, setDropTarget,
    setExpandAllSubtasks, setExpandedDefaults, setExpandedLimits, setExpandedListDefaults,
    setExpandedParents, setFilterBarOpen, setFocusDetailsOpen, setFocusQueueMobileMode,
    setFocusedTaskId, setForceCompleteBusy, setGroupBy, setLabelFilters, setLayout,
    setLightbox, setListDelSubId, setListQuickCreateBusy, setListQuickCreateOpen,
    setListQuickCreateText, setManageOpen, setMobileColKey, setMobileToolsOpen,
    setNewProjectOpen, setNewTaskInitial, setPalette, setPendingDrop,
    setPendingForceComplete, setPendingUnmetDepsStart, setPinBusyId, setPrimaryBusy,
    setPriorityFilter, setProjectFilter, setProjectOnlyRoutines, setQuickAddBusy,
    setQuickAddColKey, setQuickAddTitle, setRoutineFilter, setRoutineFormState,
    setRoutineSort, setRunRoutineTarget, setSearch, setSelectedRoutineId, setShortcutsOpen,
    setShowClosed, setSortBy, setSpecRailPref, setSpecView, setStageFilters,
    setStageFormState, setStartChatReq, setSubGroupBy, setToast, setUnmetDepsStartBusy,
    shortcutsOpen, showClosed, showToast, snap, sortBy, sortTaskList, specDirtyRef,
    specLeaveRef, specNonceRef, specRailPref, specView, stageById, stageFilters,
    stageFormState, startChatReq, state, subGroupBy, subtasksByParent, subtasksCount,
    taskMatchesDesk, tasksById, toast, triggerLatestUndo, unmetDepsStartBusy, waitingCount,
    waitingOnlyActive, waitingStageColor, waitingStageKeys,
  }
}
