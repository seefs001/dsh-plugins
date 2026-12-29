import {
  PRIORITY_ORDER,
  PRIORITY_SCORE,
  React,
  STAGE_CATEGORIES,
  VALID_LAYOUTS,
  VIEW_LIMITS,
  triageRankOf,
} from './client.constants.js'
import {
  completionTarget,
  getMissingRequiredEvidences,
  getTaskDependenciesInfo,
  getTaskRuntime,
  isClosedCategory,
  isReviewStage,
  isWaitingStage,
  labelsForProject,
  pickTaskRuntime,
  resolveTaskSessionId,
  sortStages,
  stageKeyOf,
  stagesForProject,
} from './client.helpers.js'

export function useBoardViewModel(boardState, tb) {
  const { store, t, tf, activeLang, displayStageName, displayProjectName } = tb

  const {
    activeDeskObj, activeSessionByTask, addingStarterKey, attentionOnly, collapsedCols,
    collapsedLanes, collapsedListGroups, collapsedParents, cosDesks, cosSnap,
    deepLinkConsumedRef, detailSurface, drawerMode, expandAllSubtasks, expandedDefaults,
    expandedLimits, expandedListDefaults, expandedParents, filteredRoutines,
    focusQueueMobileMode, focusedTaskId, groupBy, isMobileFocus, labelById, labelFilters,
    lastHandledNavSeqRef, layout, mobileColKey, navSeq, navTarget, pendingScrollIdRef,
    pendingTaskRef, pinBusyId, priorityFilter, projectById, projectFilter,
    projectMatchesDesk, projectOnlyRoutines, projectStagesCache, pushUndo, rootRef,
    routineFilter, routinesById, runtime, search, selectedTaskId, setActiveSessionByTask,
    setAddingStarterKey, setAttentionOnly, setCollapsedCols, setCollapsedLanes,
    setCollapsedListGroups, setCollapsedParents, setDeleteTaskTarget, setDeskFilter,
    setDetailSurface, setDrawerMode, setExpandedDefaults, setExpandedLimits,
    setExpandedListDefaults, setExpandedParents, setFocusQueueMobileMode, setFocusedTaskId,
    setLabelFilters, setLayout, setListDelSubId, setPendingForceComplete,
    setPendingUnmetDepsStart, setPinBusyId, setPriorityFilter, setProjectFilter,
    setProjectOnlyRoutines, setRoutineFilter, setRoutineFormState, setRunRoutineTarget,
    setSearch, setSelectedRoutineId, setShowClosed, setSpecView, setStageFilters,
    setStartChatReq, showClosed, showToast, snap, sortBy, sortTaskList, specDirtyRef,
    specNonceRef, stageById, stageFilters, state, subGroupBy, subtasksByParent,
    taskMatchesDesk, tasksById,
  } = boardState

  const visibleView = React.useMemo(() => {
    if (!state) return { tasks: [], autoExpanded: new Set() }
    const q = search.trim().toLowerCase()
    const hasFacetFilter = Boolean(q || attentionOnly || stageFilters.length > 0 || priorityFilter !== 'all' || labelFilters.length > 0)
    const passesScope = tk => {
      if (activeDeskObj && !taskMatchesDesk(tk, activeDeskObj)) return false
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
  }, [state, activeDeskObj, taskMatchesDesk, projectFilter, showClosed, stageFilters, priorityFilter, labelFilters, attentionOnly, search, stageById, projectById, labelById, tasksById, runtime, sortTaskList])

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
      if (!tk) {
        if (pendingTaskRef || snap.loading) return
        lastHandledNavSeqRef.current = navSeq
        store.selectTask(null)
        const source = snap.source
        const returned = source?.panelId && tb.navigatePanel?.(source.panelId, source.target)
        tb.api.showOverlayToast?.(t('taskUnavailable') + (source && !returned ? ' ' + t('sourceUnavailable') : ''), 'error')
        return
      }
      let relaxed = false
      setSelectedRoutineId(null)
      if (layout === 'routines') { setLayout('board'); relaxed = true }
      if (activeDeskObj && !taskMatchesDesk(tk, activeDeskObj)) { setDeskFilter('all'); relaxed = true }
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
      if (activeDeskObj) {
        const rInDesk = rt.projectId === null ? activeDeskObj.scope === 'all' : projectMatchesDesk(rt.projectId, activeDeskObj)
        if (!rInDesk) { setDeskFilter('all'); relaxed = true }
      }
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
    if (navTarget.deskId) {
      if (!cosSnap?.loaded || cosDesks.some(d => d.id === navTarget.deskId)) {
        setDeskFilter(navTarget.deskId)
      }
      if (!navTarget.projectId) setProjectFilter('all')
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
  }, [navSeq, selectedTaskId, pendingTaskRef, navTarget, snap?.loading, state, tasksById, routinesById, filteredRoutines, routineFilter, projectOnlyRoutines, stageById, projectById, runtime, layout, detailSurface, projectFilter, activeDeskObj, taskMatchesDesk, projectMatchesDesk, cosSnap, cosDesks, showClosed, isParentExpanded, stageFilters, priorityFilter, labelFilters, attentionOnly, search, columns, lanes, expandedLimits, collapsedCols, expandedDefaults, collapsedListGroups, expandedListDefaults, collapsedLanes])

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
    if (runtime?.[sid]?.state === 'ready' && tb.openSession !== store.openSession) store.ackRuntime?.(sid)
    tb.openSession?.(sid)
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

  React.useEffect(() => {
    if (deepLinkConsumedRef.current || !state || !Array.isArray(state.tasks) || state.tasks.length === 0) return
    deepLinkConsumedRef.current = true
    if (typeof window === 'undefined' || !window.location?.search) return
    let rawRef = ''
    try { rawRef = String(new URLSearchParams(window.location.search).get('task') || '').trim() } catch {}
    if (!rawRef) return
    const target = state.tasks.find(tk => {
      if (tk.id === rawRef) return true
      const proj = state.projects.find(p => p.id === tk.projectId)
      return `${proj?.key ?? 'TASK'}-${tk.number}`.toLowerCase() === rawRef.toLowerCase()
    })
    if (target) handleSelectTask(target.id)
  }, [state, handleSelectTask])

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
    const res = await tb.execOp({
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
    const res = await tb.execOp({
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
    if (taskObj?.id) setFocusedTaskId(taskObj.id)
    tb.notifyCreated(showToast, tb.taskResult(state, res))
  }, [state, projectFilter, showToast])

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
    const isMoveOp = Boolean(op && (op.action === 'update_task' || op.action === 'move_task') && op.statusId)
    if (isMoveOp && state) {
      const targetTask = tasksById.get(op.taskId)
      const curSt = targetTask ? stageById.get(targetTask.statusId) : null
      const nextSt = stageById.get(op.statusId)
      if (targetTask && nextSt?.category === 'started' && curSt?.category === 'unstarted' && op._confirmUnmetDeps !== true) {
        const dInfo = getTaskDependenciesInfo(targetTask, tasksById, stageById, projectById)
        if (dInfo.unresolved.length > 0) {
          setPendingUnmetDepsStart({
            op,
            ...tb.taskDisplay(state, targetTask, op),
            unresolved: dInfo.unresolved,
            toastMsg,
          })
          return false
        }
      }
      if (targetTask && op.forceComplete !== true && nextSt?.category === 'completed' && curSt?.category !== 'completed') {
        const missing = getMissingRequiredEvidences(state, targetTask, op.projectId ?? targetTask.projectId)
        if (missing.length > 0) {
          setPendingForceComplete({
            op,
            ...tb.taskDisplay(state, targetTask, op),
            missing,
            toastMsg,
          })
          return false
        }
      }
    }
    const cleanOp = op && Object.hasOwn(op, '_confirmUnmetDeps')
      ? Object.fromEntries(Object.entries(op).filter(([k]) => k !== '_confirmUnmetDeps'))
      : op
    const res = await tb.execOp(cleanOp)
    if (!res.ok) {
      if (res.code === 'missing_evidences' && op && op.forceComplete !== true && state) {
        const targetTask = tasksById.get(op.taskId)
        const missing = targetTask ? getMissingRequiredEvidences(state, targetTask, op.projectId ?? targetTask.projectId) : []
        setPendingForceComplete({
          op,
          ...tb.taskDisplay(state, targetTask, op),
          missing: missing.length > 0 ? missing : [res.message],
          toastMsg,
        })
        return false
      }
      if (tb.isConflictResult(res)) {
        showToast(t('conflictBanner'), 'error')
        void store.refresh?.({ force: true })
      } else {
        showToast(`${t('opFailed')}: ${res.message}`, 'error')
      }
      return false
    }
    tb.notifyMutation(showToast, state, res, cleanOp, toastMsg)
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
    const prevPriority = task.priority
    void runMutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, priority }).then(ok => {
      if (ok) {
        pushUndo({
          label: tf('undoPriorityChanged', { priority: t(`prio_${priority}`) }),
          undoOp: { action: 'update_task', taskId: task.id, expectedVersion: task.version, priority: prevPriority },
        })
      }
    })
  }, [runMutate, pushUndo])

  const handleToggleSubtask = React.useCallback(sub => {
    if (!state || !sub) return
    const subStages = projectStagesCache.get(sub.projectId) ?? stagesForProject(state, sub.projectId)
    const curStage = stageById.get(sub.statusId)
    const isDone = curStage?.category === 'completed'
    const target = completionTarget(subStages, isDone)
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

  return {
    bumpContainerLimit, collapseToDrawer, columns, effectiveMobileColKey,
    handleChangePriority, handleChangeStage, handleDeleteSubtask, handleLinkSession,
    handleMoveOrder, handleOpenSession, handleQuickAddRoutineToBoard, handleQuickChat,
    handleQuickCreateStarter, handleSelectRoutine, handleSelectTask, handleSpecDirtyChange,
    handleTogglePinRoutine, handleToggleSubtask, hasActiveFacet, isColCollapsed,
    isListGroupCollapsed, isParentExpanded, lanes, openDuplicateRoutine,
    openNewRoutineModal, openSaveTaskAsRoutine, openSpecView, openStartChat,
    resetContainerLimit, revealTaskInView, runMutate, sliceContainer, toggleColCollapse,
    toggleListGroupCollapse, toggleParentExpand, triageTasks, visibleTasks,
  }
}
