import {
  IconAlarmClockOutlineRegular,
  IconChevronDownOutlineRegular,
  IconChevronLeftOutlineRegular,
  IconChevronRightOutlineRegular,
  IconChevronUpOutlineRegular,
  IconCopyOutlineRegular,
  IconEditOutlineRegular,
  IconEllipsisOutlineRegular,
  IconLinkOutlineRegular,
  IconNewChatOutlineRegular,
  IconPlayOutlineRegular,
  IconSlidersTwoOutlineRegular,
  IconTrashOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { EMPTY_ARR, PRIORITY_ORDER, React, copyToClipboard, h } from './client.constants.js'
import {
  IconCheck,
  IconColumns,
  PriorityIcon,
  StageIcon,
  buildTaskDeepLink,
  getMissingRequiredEvidences,
  getNextLogicalStage,
  getTaskDependenciesInfo,
  getTaskRuntime,
  hasUnpublishedSpec,
  isDescendant,
  labelsForProject,
  resolveTaskSessionId,
  sortStages,
  stageKeyOf,
  stagesForProject,
} from './client.helpers.js'

export function useBoardActions(boardState, boardView, tb) {
  const { ctx, store, t, tf, displayStageName, wrapTip } = tb

  const {
    activeDeskObj, activeSessionByTask, cmdPaletteOpen, collapsedCols, collapsedLanes,
    collapsedListGroups, ctxMenu, ctxMenuSeqRef, deleteRoutineTarget, deleteStageState,
    deleteTaskTarget, detailActionsRef, detailKit, dragMetaRef, draggingId, dropTarget,
    dueRoutineCount, expandedDefaults, expandedLimits, expandedListDefaults,
    focusDetailsOpen, focusedTaskId, groupBy, hasUndo, labelFilters, layout, lightbox,
    listQuickCreateBusy, listQuickCreateOpen, listQuickCreateText, listQuickInputRef,
    manageOpen, newProjectOpen, newTaskInitial, palette, pendingDrop, pendingScrollIdRef,
    primaryBusy, priorityFilter, projectById, projectFilter, projectStagesCache, pushUndo,
    quickAddBusy, quickAddColKey, quickAddTitle, rootRef, routineFormState, routinesById,
    runRoutineTarget, runtime, scopedProjects, search, searchRef, selectedRoutineId,
    selectedTaskId, setCmdPaletteOpen, setCtxMenu, setDeleteStageState, setDeleteTaskTarget,
    setDraggingId, setDrawerMode, setDropTarget, setFocusDetailsOpen,
    setFocusQueueMobileMode, setFocusedTaskId, setLightbox, setListQuickCreateBusy,
    setListQuickCreateOpen, setListQuickCreateText, setNewTaskInitial, setPalette,
    setPendingDrop, setPrimaryBusy, setQuickAddBusy, setQuickAddColKey, setQuickAddTitle,
    setSearch, setSelectedRoutineId, setShortcutsOpen, setSpecView, setStageFormState,
    shortcutsOpen, showClosed, showToast, snap, specDirtyRef, specLeaveRef, specView,
    stageById, stageFilters, stageFormState, startChatReq, state, subGroupBy, tasksById,
    triggerLatestUndo,
  } = boardState

  const {
    collapseToDrawer, columns, handleChangePriority, handleChangeStage, handleMoveOrder,
    handleOpenSession, handleQuickChat, handleSelectTask, hasActiveFacet, isColCollapsed,
    isListGroupCollapsed, lanes, openNewRoutineModal, openSaveTaskAsRoutine, openSpecView,
    openStartChat, revealTaskInView, runMutate, toggleColCollapse, triageTasks,
  } = boardView

  const openTaskContextMenu = React.useCallback((e, task, opts = {}) => {
    e.preventDefault()
    e.stopPropagation()
    setFocusedTaskId(task.id)
    setCtxMenu({
      id: ++ctxMenuSeqRef.current,
      taskId: task.id,
      x: e.clientX,
      y: e.clientY,
      canMoveUp: Boolean(opts.canMoveUp),
      canMoveDown: Boolean(opts.canMoveDown),
      triggerEl: e.currentTarget ?? null,
    })
  }, [])

  const buildTaskContextMenu = (task, meta) => {
    const proj = projectById.get(task.projectId)
    const identifier = `${proj?.key ?? 'TASK'}-${task.number}`
    const stage = stageById.get(task.statusId)
    const projectStages = projectStagesCache.get(task.projectId) ?? []
    const completedStage = projectStages.find(s => s.category === 'completed') ?? null
    const hasSessions = task.sessionIds.length > 0
    const items = []
    const handlers = new Map()

    items.push({ id: 'open', label: t('openDetails'), icon: h(IconEditOutlineRegular, { size: 13 }) })
    handlers.set('open', () => {
      if (layout === 'focus') {
        setFocusedTaskId(task.id)
        store.selectTask(task.id)
        setFocusDetailsOpen(true)
        setFocusQueueMobileMode(false)
      } else {
        setDrawerMode(prev => (prev === 'split' ? 'split' : 'details'))
        handleSelectTask(task.id)
      }
    })

    items.push({
      id: 'chat',
      label: hasSessions ? t('openChat') : t('startChat'),
      icon: h(hasSessions ? IconNewChatOutlineRegular : IconPlayOutlineRegular, { size: 13 }),
    })
    handlers.set('chat', () => handleQuickChat(task))

    items.push({ type: 'separator', id: 'sep-nav' })

    if (stage?.category !== 'completed') {
      items.push({
        id: 'mark-done',
        label: completedStage ? t('markDone') : t('configureCompletedStage'),
        disabled: !completedStage,
        icon: h(IconCheck, { size: 13 }),
      })
      if (completedStage) handlers.set('mark-done', () => {
        void runMutate({ action: 'update_task', taskId: task.id, expectedVersion: task.version, statusId: completedStage.id }, t('markedDone'))
      })
    }

    items.push({
      id: 'stage',
      label: t('propStage'),
      icon: h(StageIcon, { category: stage?.category ?? 'unstarted', color: stage?.color, size: 13 }),
      submenu: projectStages.map(st => {
        const sid = `stage:${st.id}`
        handlers.set(sid, () => handleChangeStage(task, st.id))
        return {
          id: sid,
          label: st.id === task.statusId ? `${displayStageName(st.name)} ✓` : displayStageName(st.name),
          icon: h(StageIcon, { category: st.category, color: st.color, size: 13 }),
          disabled: st.id === task.statusId,
        }
      }),
    })

    items.push({
      id: 'priority',
      label: t('propPriority'),
      icon: h(PriorityIcon, { priority: task.priority, size: 12 }),
      submenu: PRIORITY_ORDER.map(p => {
        const pid = `prio:${p}`
        handlers.set(pid, () => handleChangePriority(task, p))
        return {
          id: pid,
          label: p === task.priority ? `${t(`prio_${p}`)} ✓` : t(`prio_${p}`),
          icon: h(PriorityIcon, { priority: p, size: 12 }),
          disabled: p === task.priority,
        }
      }),
    })

    items.push({ id: 'labels', label: t('propLabels'), icon: h(IconSlidersTwoOutlineRegular, { size: 13 }) })
    handlers.set('labels', () => setPalette({ mode: 'labels', taskId: task.id, anchorPoint: { x: meta.x, y: meta.y }, triggerEl: meta.triggerEl }))

    items.push({ id: 'parent', label: t('propParent'), icon: h(IconLinkOutlineRegular, { size: 13 }) })
    handlers.set('parent', () => setPalette({ mode: 'parent', taskId: task.id, anchorPoint: { x: meta.x, y: meta.y }, triggerEl: meta.triggerEl }))

    items.push({ type: 'separator', id: 'sep-edit' })

    if (meta.canMoveUp) {
      items.push({ id: 'move-up', label: t('moveTaskUp'), icon: h(IconChevronUpOutlineRegular, { size: 13 }) })
      handlers.set('move-up', () => handleMoveOrder(task, -1))
    }
    if (meta.canMoveDown) {
      items.push({ id: 'move-down', label: t('moveTaskDown'), icon: h(IconChevronDownOutlineRegular, { size: 13 }) })
      handlers.set('move-down', () => handleMoveOrder(task, 1))
    }

    items.push({ id: 'copy-id', label: `${t('copyId')} (${identifier})`, icon: h(IconCopyOutlineRegular, { size: 13 }) })
    handlers.set('copy-id', () => {
      void (async () => {
        if (await copyToClipboard(identifier)) showToast(tf('copiedId', { id: identifier }))
        else showToast(t('opFailed'), 'error')
      })()
    })

    items.push({ id: 'save-routine', label: t('saveAsRoutine'), icon: h(IconAlarmClockOutlineRegular, { size: 13 }) })
    handlers.set('save-routine', () => openSaveTaskAsRoutine(task))

    items.push({ type: 'separator', id: 'sep-danger' })

    items.push({ id: 'delete', label: t('deleteTask'), icon: h(IconTrashOutlineRegular, { size: 13 }), danger: true })
    handlers.set('delete', () => setDeleteTaskTarget(task))

    return { items, handlers }
  }

  const resolveTargetStageId = (col, taskProjectId) => {
    if (!col.isStage) return null
    const pStages = projectStagesCache.get(taskProjectId) ?? []
    const exact = pStages.find(s => s.id === col.id)
    if (exact) return exact.id
    const byKey = pStages.find(s => stageKeyOf(s) === col.stageKey)
    if (byKey) return byKey.id
    return null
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

  const handleCardDragStart = React.useCallback((e, task, sourceColKey, sourceLaneKey = null) => {
    dragMetaRef.current = { taskId: task.id, sourceColKey, sourceLaneKey }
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

  React.useEffect(() => {
    if (!draggingId || typeof window === 'undefined') return undefined
    const cleanup = () => handleCardDragEnd()
    window.addEventListener('dragend', cleanup)
    window.addEventListener('drop', cleanup)
    return () => {
      window.removeEventListener('dragend', cleanup)
      window.removeEventListener('drop', cleanup)
    }
  }, [draggingId, handleCardDragEnd])

  const zoneDropState = (colKey, laneKey) => {
    if (!draggingId || !dropTarget) return null
    if (dropTarget.colKey !== colKey || dropTarget.laneKey !== laneKey) return null
    const src = dragMetaRef.current
    if (src && src.sourceColKey === colKey && src.sourceLaneKey === laneKey) return 'same'
    return 'target'
  }

  const handleZoneDragLeave = React.useCallback((e, colKey, laneKey) => {
    const rel = e.relatedTarget
    if (rel && e.currentTarget.contains(rel)) return
    if (rel && typeof rel.closest === 'function' && rel.closest('[data-drop-zone]')) return
    const rect = e.currentTarget.getBoundingClientRect()
    if (e.clientX > rect.left && e.clientX < rect.right && e.clientY > rect.top && e.clientY < rect.bottom) return
    setDropTarget(prev => (prev && prev.colKey === colKey && prev.laneKey === laneKey ? null : prev))
  }, [])

  const handleCardDragOver = React.useCallback((e, targetTask, colKey, laneKey) => {
    e.preventDefault()
    e.stopPropagation()
    try { if (e.dataTransfer) e.dataTransfer.dropEffect = 'move' } catch {}
    const dragId = dragMetaRef.current?.taskId
    if (!dragId) return
    if (dragId === targetTask.id) {
      setDropIfChanged(null)
      return
    }
    const dragTask = tasksById.get(dragId)
    const rect = e.currentTarget.getBoundingClientRect()
    const ratio = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.5
    if (e.altKey && dragTask && dragTask.projectId === targetTask.projectId && !isDescendant(tasksById, targetTask.id, dragId)) {
      setDropIfChanged({ mode: 'nest', targetTaskId: targetTask.id, colKey, laneKey })
    } else if (ratio < 0.5) {
      setDropIfChanged({ mode: 'before', targetTaskId: targetTask.id, colKey, laneKey })
    } else {
      setDropIfChanged({ mode: 'after', targetTaskId: targetTask.id, colKey, laneKey })
    }
  }, [tasksById])

  const handleCellDragOver = React.useCallback((e, colKey, laneKey) => {
    e.preventDefault()
    try { if (e.dataTransfer) e.dataTransfer.dropEffect = 'move' } catch {}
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

    if (mode === 'nest' && targetTask && targetTask.id !== dragTask.id && targetTask.projectId === dragTask.projectId && !isDescendant(tasksById, targetTask.id, dragTask.id)) {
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
      if (!destStatusId) {
        showToast(t('dropIncompatibleStage'), 'error')
        return
      }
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
    } else if (groupBy === 'priority') {
      op.priority = col.id
    } else if (groupBy === 'project') {
      op.projectId = col.id
    } else if (groupBy === 'label') {
      const srcCol = columns.find(c => c.key === meta.sourceColKey)
      if (col.id === '__unlabeled__') {
        op.labelIds = []
      } else {
        if (srcCol?.label && srcCol.label.id !== col.id) op.removeLabels = [srcCol.label.id]
        op.addLabels = [col.id]
      }
    }
    const isCrossProject = Boolean(op.projectId && op.projectId !== dragTask.projectId)
    const isClearLabels = Boolean(groupBy === 'label' && col.id === '__unlabeled__' && dragTask.labelIds.length > 0)
    if (isCrossProject || isClearLabels) {
      const moving = tb.taskDisplay(state, dragTask, op)
      const dragIdent = tb.taskLabel(moving)
      if (isCrossProject) {
        const targetName = moving.projectName || op.projectId
        const baseDesc = tf('moveProjectDropWarn', { project: targetName })
        const description = isClearLabels
          ? `${baseDesc} ${tf('clearLabelsDesc', { n: dragTask.labelIds.length })}`
          : baseDesc
        setPendingDrop({
          op,
          title: tf('moveProjectTitle', { id: dragIdent, project: tb.taskDestination(moving) || targetName }),
          description,
          confirmLabel: t('confirmMoveProject'),
          danger: false,
        })
      } else {
        setPendingDrop({
          op,
          title: tf('clearLabelsTitle', { id: dragIdent }),
          description: tf('clearLabelsDesc', { n: dragTask.labelIds.length }),
          confirmLabel: t('clearLabelsConfirm'),
          danger: true,
        })
      }
      return
    }
    await runMutate(op)
  }

  const openNewTaskForCol = col => {
    const init = {}
    if (projectFilter !== 'all') init.projectId = projectFilter
    else if (activeDeskObj) {
      const deskDefaultProj = activeDeskObj.defaultProjectId && scopedProjects.some(p => p.id === activeDeskObj.defaultProjectId)
        ? activeDeskObj.defaultProjectId
        : scopedProjects[0]?.id
      if (deskDefaultProj) init.projectId = deskDefaultProj
    } else if (col?.isStage && col.stage?.projectId) init.projectId = col.stage.projectId
    if (col?.isStage) init.statusId = col.id
    if (col?.priority) init.priority = col.priority
    if (col?.project) init.projectId = col.project.id
    if (col?.label) init.labelIds = [col.label.id]
    setNewTaskInitial(init)
  }

  const submitQuickAdd = async col => {
    const title = quickAddTitle.trim()
    if (!title || quickAddBusy || !state) return
    const deskDefaultProj = activeDeskObj
      ? (activeDeskObj.defaultProjectId && scopedProjects.some(p => p.id === activeDeskObj.defaultProjectId)
        ? activeDeskObj.defaultProjectId
        : scopedProjects[0]?.id)
      : null
    const targetProjectId = col?.project?.id
      ?? (projectFilter !== 'all' ? projectFilter : (deskDefaultProj || (col?.isStage && col.stage?.projectId ? col.stage.projectId : state.projects[0]?.id)))
    const destStatusId = col?.isStage ? resolveTargetStageId(col, targetProjectId) : null
    setQuickAddBusy(true)
    const res = await tb.execOp({
      action: 'create_task',
      title,
      projectId: targetProjectId,
      ...(destStatusId ? { statusId: destStatusId } : {}),
      ...(col?.priority ? { priority: col.priority } : {}),
      ...(col?.label ? { labelIds: [col.label.id] } : {}),
    })
    setQuickAddBusy(false)
    if (!res.ok) {
      showToast(`${t('opFailed')}: ${res.message}`, 'error')
      return
    }
    setQuickAddTitle('')
    tb.notifyCreated(showToast, tb.taskResult(state, res))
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
    const canEditStage = col.isStage && state && (projectFilter !== 'all' || col.stage.projectId === null || col.stageIds.size === 1)
    if (canEditStage) {
      const st = col.stage
      const same = sortStages(state.stages.filter(s => s.projectId === st.projectId && s.category === st.category))
      const idx = same.findIndex(s => s.id === st.id)
      const peerCount = state.stages.filter(s => s.projectId === st.projectId).length
      items.push(
        { key: 'edit', label: t('editStage'), icon: h(IconEditOutlineRegular, { size: 13 }), onSelect: () => setStageFormState({ stage: st }) },
        { key: 'left', label: t('moveLeft'), icon: h(IconChevronLeftOutlineRegular, { size: 13 }), disabled: idx <= 0, onSelect: () => void reorderStageColumn(st, -1) },
        { key: 'right', label: t('moveRight'), icon: h(IconChevronRightOutlineRegular, { size: 13 }), disabled: idx < 0 || idx >= same.length - 1, onSelect: () => void reorderStageColumn(st, 1) },
        '-',
        { key: 'collapse', label: t(isColCollapsed(col) ? 'expandCol' : 'collapseCol'), onSelect: () => toggleColCollapse(col) },
        '-',
        { key: 'delete', label: t('deleteStage'), icon: h(IconTrashOutlineRegular, { size: 13 }), danger: true, disabled: peerCount <= 1, onSelect: () => setDeleteStageState(st) },
      )
    } else {
      items.push({ key: 'collapse', label: t(isColCollapsed(col) ? 'expandCol' : 'collapseCol'), onSelect: () => toggleColCollapse(col) })
    }
    return h(tb.PortalMenu, {
      align: 'end',
      items,
      trigger: ({ toggle }) => wrapTip(t('moreActions'), h('button', {
        type: 'button',
        className: 'tbp-btn',
        'data-ghost': 'true',
        'aria-label': t('moreActions'),
        onClick: toggle,
      }, h(IconEllipsisOutlineRegular, { size: 14 }))),
    })
  }

  const orderedTaskIds = React.useMemo(() => {
    if (layout === 'focus') return triageTasks.map(tk => tk.id)
    if (layout === 'list') {
      return columns.flatMap(c => (isListGroupCollapsed(c) ? [] : c.tasks.map(tk => tk.id)))
    }
    return columns.flatMap(c => (isColCollapsed(c) ? [] : c.tasks.map(tk => tk.id)))
  }, [layout, triageTasks, columns, collapsedListGroups, expandedListDefaults, collapsedCols, expandedDefaults, hasActiveFacet])

  const selectedTask = selectedTaskId ? tasksById.get(selectedTaskId) ?? null : null

  const stepSelectedTask = React.useCallback(dir => {
    if (orderedTaskIds.length === 0) return
    const curId = selectedTaskId ?? focusedTaskId
    const curIdx = orderedTaskIds.indexOf(curId)
    const nextIdx = curIdx < 0
      ? (dir > 0 ? 0 : orderedTaskIds.length - 1)
      : Math.max(0, Math.min(orderedTaskIds.length - 1, curIdx + dir))
    const nextId = orderedTaskIds[nextIdx]
    if (!nextId || nextId === curId) return
    const doStep = () => {
      if (revealTaskInView(nextId)) pendingScrollIdRef.current = nextId
      setFocusedTaskId(nextId)
      store.selectTask(nextId)
      if (typeof window !== 'undefined' && window.requestAnimationFrame) {
        window.requestAnimationFrame(() => {
          const rowEl = rootRef.current?.querySelector?.(`[data-task-id="${nextId}"]`)
          rowEl?.scrollIntoView?.({ block: 'nearest' })
        })
      }
    }
    const flush = detailActionsRef.current?.flushSpec
    if (typeof flush === 'function') {
      void Promise.resolve(flush()).then(() => doStep(), () => doStep())
    } else {
      doStep()
    }
  }, [orderedTaskIds, selectedTaskId, focusedTaskId, revealTaskInView])

  const handleCopyAgentContext = React.useCallback(async tk => {
    if (!tk || !state) return
    const proj = projectById.get(tk.projectId) ?? state.projects[0]
    const ident = `${proj?.key ?? 'TASK'}-${tk.number}`
    const activeMd = tk.id === selectedTaskId
      ? (detailActionsRef.current?.getActiveMarkdown?.() ?? tk.description)
      : tk.description
    const text = typeof detailKit?.buildAgentContextMarkdown === 'function'
      ? detailKit.buildAgentContextMarkdown({
        task: tk,
        state,
        tasksById,
        stageById,
        projectById,
        activeSpecMd: activeMd,
        displayStageName,
        prioLabel: tk.priority && tk.priority !== 'none' ? t(`prio_${tk.priority}`) : '',
      })
      : tb.buildDefaultBrief(state, { ...tk, description: activeMd })
    if (await copyToClipboard(text)) showToast(tf('copiedAgentContext', { id: ident }))
    else showToast(t('opFailed'), 'error')
  }, [state, projectById, selectedTaskId, detailKit, tasksById, stageById, showToast])

  const selectedPrimaryAction = React.useMemo(() => {
    if (!selectedTask || !state || typeof detailKit?.resolvePrimaryAction !== 'function') return null
    const pStages = projectStagesCache.get(selectedTask.projectId) ?? stagesForProject(state, selectedTask.projectId)
    const curStage = stageById.get(selectedTask.statusId) ?? null
    const depInfo = getTaskDependenciesInfo(selectedTask, tasksById, stageById, projectById)
    const taskRt = getTaskRuntime(selectedTask, runtime)
    const missingEv = getMissingRequiredEvidences(state, selectedTask)
    const nextSt = getNextLogicalStage(pStages, curStage)
    return detailKit.resolvePrimaryAction({
      task: selectedTask,
      hasUnpublished: hasUnpublishedSpec(state, selectedTask),
      taskRt,
      depInfo,
      currentStage: curStage,
      projectStages: pStages,
      missingEvidences: missingEv,
      activeSessionId: activeSessionByTask[selectedTask.id] ?? null,
      nextStage: nextSt,
      resolveSessionId: (tk, remembered) => resolveTaskSessionId(tk, runtime, remembered),
    })
  }, [selectedTask, state, detailKit, projectStagesCache, stageById, tasksById, projectById, runtime, activeSessionByTask])

  const selectedPrimaryActionLabel = React.useMemo(() => {
    if (!selectedPrimaryAction) return ''
    if (selectedPrimaryAction.kind === 'dep') {
      return tf('primaryGoDep', { id: selectedPrimaryAction.identifier || '' })
    }
    if (selectedPrimaryAction.kind === 'advance') {
      return tf('specQuickAdvance', { stage: displayStageName(selectedPrimaryAction.stageName || '') })
    }
    if (selectedPrimaryAction.kind === 'session' && selectedPrimaryAction.rt) {
      const rt = selectedPrimaryAction.rt
      return rt.state === 'needs_attention' && rt.reason ? t(`reason_${rt.reason}`) : t('primaryOpenLive')
    }
    return t(selectedPrimaryAction.labelKey)
  }, [selectedPrimaryAction])

  const [publishTarget, setPublishTarget] = React.useState(null)

  const publishSelected = async target => {
    const res = await tb.execOp({ action: 'publish_spec', taskId: target.id, expectedVersion: target.version })
    if (res.ok) showToast(tf('syncSpecDone', { rev: res.data?.result?.publishedSpecRev ?? target.specRev ?? 1 }))
    else showToast(`${t('opFailed')}: ${res.message}`, 'error')
  }

  const handleRunSelectedPrimaryAction = React.useCallback(async () => {
    if (!selectedTask || !selectedPrimaryAction || primaryBusy) return
    const act = selectedPrimaryAction
    if (act.kind === 'dep' && act.targetTaskId) {
      handleSelectTask(act.targetTaskId)
      return
    }
    if (act.kind === 'publish') {
      setPrimaryBusy(true)
      try {
        if (detailActionsRef.current?.publishSpec) {
          await detailActionsRef.current.publishSpec()
        } else if (tb.missingBaseline(selectedTask)) {
          setPublishTarget(selectedTask)
        } else await publishSelected(selectedTask)
      } finally {
        setPrimaryBusy(false)
      }
      return
    }
    if (act.kind === 'session' && act.sessionId) {
      handleOpenSession(act.sessionId)
      return
    }
    if ((act.kind === 'done' || act.kind === 'advance') && act.stageId) {
      const prevStatusId = selectedTask.statusId
      setPrimaryBusy(true)
      try {
        const ok = await runMutate({
          action: 'update_task',
          taskId: selectedTask.id,
          expectedVersion: selectedTask.version,
          statusId: act.stageId,
        })
        if (ok) {
          pushUndo({
            label: tf('undoStageChanged', { stage: displayStageName(act.stageName || '') }),
            undoOp: {
              action: 'update_task',
              taskId: selectedTask.id,
              expectedVersion: selectedTask.version,
              statusId: prevStatusId,
            },
          })
        }
      } finally {
        setPrimaryBusy(false)
      }
      return
    }
    openStartChat(selectedTask)
  }, [selectedTask, selectedPrimaryAction, primaryBusy, handleSelectTask, handleOpenSession, runMutate, pushUndo, openStartChat, showToast])

  const handleRunCommandPaletteAction = React.useCallback(cmdId => {
    if (!selectedTask || !state) return
    const proj = projectById.get(selectedTask.projectId) ?? state.projects[0]
    const ident = `${proj?.key ?? 'TASK'}-${selectedTask.number}`
    if (cmdId === 'primary') { void handleRunSelectedPrimaryAction(); return }
    if (cmdId === 'edit-spec') { detailActionsRef.current?.focusEditor?.(); return }
    if (cmdId === 'add-subtask') { detailActionsRef.current?.openSubtaskComposer?.(); return }
    if (cmdId === 'labels') {
      setPalette({
        mode: 'labels',
        taskId: selectedTask.id,
        anchorPoint: typeof window !== 'undefined'
          ? { x: Math.max(12, Math.round((window.innerWidth - 340) / 2)), y: Math.min(Math.round(window.innerHeight * 0.18), 140) }
          : undefined,
      })
      return
    }
    if (cmdId === 'add-dep') { detailActionsRef.current?.openDepPicker?.(); return }
    if (cmdId === 'publish-spec') { void detailActionsRef.current?.publishSpec?.(); return }
    if (cmdId === 'copy-agent') { void handleCopyAgentContext(selectedTask); return }
    if (cmdId === 'copy-id') {
      void copyToClipboard(ident).then(ok => {
        if (ok) showToast(tf('copiedId', { id: ident }))
        else showToast(t('opFailed'), 'error')
      })
      return
    }
    if (cmdId === 'copy-link') {
      const link = buildTaskDeepLink(ident)
      if (link) {
        void copyToClipboard(link).then(ok => {
          if (ok) showToast(tf('copiedDeepLink', { id: ident }))
          else showToast(t('opFailed'), 'error')
        })
      }
      return
    }
    if (cmdId === 'open-session') {
      const sid = resolveTaskSessionId(selectedTask, runtime, activeSessionByTask[selectedTask.id] ?? null)
      if (sid) handleOpenSession(sid)
      else openStartChat(selectedTask)
      return
    }
    if (cmdId === 'new-session') { openStartChat(selectedTask); return }
    if (cmdId === 'hand-cos') {
      if (typeof window !== 'undefined' && typeof window.__DSH_COS__?.handTaskToCoS === 'function') {
        window.__DSH_COS__.handTaskToCoS({
          identifier: ident,
          taskId: selectedTask.id,
          title: selectedTask.title,
          projectId: selectedTask.projectId,
        })
      }
      return
    }
    if (cmdId === 'toggle-surface') {
      if (specView) collapseToDrawer()
      else openSpecView({ edit: false })
      return
    }
    if (cmdId === 'save-routine') { openSaveTaskAsRoutine(selectedTask); return }
    if (cmdId === 'delete-task') { setDeleteTaskTarget(selectedTask); return }
    if (cmdId.startsWith('stage:')) {
      const targetStageId = cmdId.slice(6)
      const targetStage = stageById.get(targetStageId)
      const prevStatusId = selectedTask.statusId
      void runMutate({ action: 'update_task', taskId: selectedTask.id, expectedVersion: selectedTask.version, statusId: targetStageId }).then(ok => {
        if (ok) {
          pushUndo({
            label: tf('undoStageChanged', { stage: displayStageName(targetStage?.name || '') }),
            undoOp: { action: 'update_task', taskId: selectedTask.id, expectedVersion: selectedTask.version, statusId: prevStatusId },
          })
        }
      })
      return
    }
    if (cmdId.startsWith('prio:')) {
      handleChangePriority(selectedTask, cmdId.slice(5))
      return
    }
    if (cmdId === 'due:clear') {
      detailActionsRef.current?.setDueDate?.(null)
      return
    }
    if (cmdId.startsWith('due:')) {
      detailActionsRef.current?.setDueDate?.(cmdId.slice(4))
    }
  }, [
    selectedTask, state, projectById, handleRunSelectedPrimaryAction, handleCopyAgentContext,
    showToast, runtime, activeSessionByTask, handleOpenSession, openStartChat,
    specView, collapseToDrawer, openSpecView, openSaveTaskAsRoutine, stageById,
    runMutate, pushUndo, handleChangePriority,
  ])

  const openInlineListQuickCreate = React.useCallback(() => {
    setListQuickCreateOpen(true)
    if (typeof window !== 'undefined' && window.requestAnimationFrame) {
      window.requestAnimationFrame(() => listQuickInputRef.current?.focus?.({ preventScroll: true }))
    }
  }, [])

  const submitInlineListQuickCreate = React.useCallback(async () => {
    const raw = listQuickCreateText.trim()
    if (!raw || listQuickCreateBusy || !state) return
    const targetProjectId = projectFilter !== 'all' ? projectFilter : state.projects[0]?.id
    const availLbls = labelsForProject(state, targetProjectId)
    const parsed = typeof detailKit?.parseQuickCreateInput === 'function'
      ? detailKit.parseQuickCreateInput(raw, { labels: availLbls })
      : { title: raw, priority: null, labelIds: [] }
    const cleanTitle = parsed.title || raw
    const projStages = stagesForProject(state, targetProjectId)
    const defaultStage = projStages.find(s => s.category === 'unstarted') ?? projStages[0]
    setListQuickCreateBusy(true)
    try {
      const res = await tb.execOp({
        action: 'create_task',
        title: cleanTitle,
        projectId: targetProjectId,
        ...(defaultStage ? { statusId: defaultStage.id } : {}),
        ...(parsed.priority ? { priority: parsed.priority } : {}),
        ...(parsed.labelIds.length > 0 ? { labelIds: parsed.labelIds } : {}),
      })
      if (!res.ok) {
        showToast(`${t('opFailed')}: ${res.message}`, 'error')
        return
      }
      setListQuickCreateText('')
      const createdId = res.data?.result?.task?.id ?? null
      if (createdId) setFocusedTaskId(createdId)
      tb.notifyCreated(showToast, tb.taskResult(state, res))
      if (typeof window !== 'undefined' && window.requestAnimationFrame) {
        window.requestAnimationFrame(() => listQuickInputRef.current?.focus?.({ preventScroll: true }))
      }
    } finally {
      setListQuickCreateBusy(false)
    }
  }, [listQuickCreateText, listQuickCreateBusy, state, projectFilter, detailKit, showToast])

  React.useEffect(() => {
    const detailOpenNow = Boolean(selectedTaskId && tasksById.has(selectedTaskId) && (specView || layout !== 'focus' || focusDetailsOpen))
    if (!detailOpenNow) {
      setCmdPaletteOpen(false)
      return undefined
    }
    const onCmdK = e => {
      if (e.isComposing || e.keyCode === 229) return
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'k') return
      const target = e.target
      const inForeignEditable = Boolean(
        target
        && !rootRef.current?.contains(target)
        && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)),
      )
      if (inForeignEditable) return
      const upperModal = Boolean(
        shortcutsOpen || newTaskInitial || startChatReq || newProjectOpen || manageOpen
        || stageFormState || deleteStageState || deleteTaskTarget || pendingDrop || lightbox
        || routineFormState || runRoutineTarget || deleteRoutineTarget,
      )
      const openDialog = document.querySelector('[role="dialog"][aria-modal="true"]')
      if (upperModal || (openDialog && !cmdPaletteOpen)) return
      e.preventDefault()
      e.stopPropagation()
      setCmdPaletteOpen(v => !v)
    }
    window.addEventListener('keydown', onCmdK, true)
    return () => window.removeEventListener('keydown', onCmdK, true)
  }, [
    selectedTaskId, tasksById, specView, layout, focusDetailsOpen, cmdPaletteOpen,
    shortcutsOpen, newTaskInitial, startChatReq, newProjectOpen, manageOpen,
    stageFormState, deleteStageState, deleteTaskTarget, pendingDrop, lightbox,
    routineFormState, runRoutineTarget, deleteRoutineTarget,
  ])

  React.useEffect(() => {
    const handleBoardKeyDown = (e, active, inEditable, hasDomModal) => {
      if (!rootRef.current?.isConnected) return
      const inEmbeddedChat = Boolean(active?.closest?.('[data-conversation-content]'))
      if (inEmbeddedChat) return
      const ctxMenuOpen = Boolean(ctxMenu && tasksById.has(ctxMenu.taskId))
      const hasOpenModal = Boolean(
        cmdPaletteOpen || palette || shortcutsOpen || newTaskInitial || startChatReq || newProjectOpen || manageOpen || stageFormState || deleteStageState
        || deleteTaskTarget || pendingDrop || ctxMenuOpen
        || routineFormState || runRoutineTarget || deleteRoutineTarget
        || hasDomModal,
      )
      const detailOpen = Boolean(selectedTaskId && tasksById.has(selectedTaskId) && (specView || layout !== 'focus' || focusDetailsOpen))

      if (e.key === 'Escape') {
        if (lightbox) { e.preventDefault(); setLightbox(null); return }
        if (cmdPaletteOpen) { e.preventDefault(); setCmdPaletteOpen(false); return }
        if (shortcutsOpen) { e.preventDefault(); setShortcutsOpen(false); return }
        if (ctxMenuOpen) {
          if (!e.defaultPrevented) { e.preventDefault(); setCtxMenu(null) }
          return
        }
        if (palette) {
          if (!e.defaultPrevented) { e.preventDefault(); setPalette(null) }
          return
        }
        if (detailOpen && detailActionsRef.current?.dismissLayer?.()) {
          e.preventDefault()
          return
        }
        if (listQuickCreateOpen) { e.preventDefault(); setListQuickCreateOpen(false); setListQuickCreateText(''); return }
        if (quickAddColKey) { e.preventDefault(); setQuickAddColKey(null); setQuickAddTitle(''); return }
        if (inEditable) { active.blur?.(); return }
        if (hasOpenModal) return
        if (specView) {
          e.preventDefault()
          if (specLeaveRef.current) specLeaveRef.current()
          else if (!specDirtyRef.current) setSpecView(null)
          return
        }
        if (layout === 'focus') {
          if (focusDetailsOpen) { e.preventDefault(); setFocusDetailsOpen(false) }
          return
        }
        if (selectedTaskId) { e.preventDefault(); store.selectTask(null); return }
        if (selectedRoutineId) { e.preventDefault(); setSelectedRoutineId(null); return }
        if (search) { e.preventDefault(); setSearch(''); return }
        if (focusedTaskId) { e.preventDefault(); setFocusedTaskId(null) }
        return
      }
      if (hasOpenModal || inEditable || lightbox) return

      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key === 'Enter') {
        if (detailOpen && selectedPrimaryAction && !document.querySelector('[data-approval-card]')) {
          e.preventDefault()
          void handleRunSelectedPrimaryAction()
        }
        return
      }

      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'z') {
        if (hasUndo()) {
          e.preventDefault()
          triggerLatestUndo()
        }
        return
      }

      if ((e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && e.key.toLowerCase() === 'm') {
        const tid = detailOpen ? selectedTaskId : (focusedTaskId ?? selectedTaskId)
        const tk = tid ? tasksById.get(tid) : null
        if (tk) {
          e.preventDefault()
          void handleCopyAgentContext(tk)
        }
        return
      }

      if ((e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && e.key.toLowerCase() === 'c') {
        const tid = detailOpen ? selectedTaskId : (focusedTaskId ?? selectedTaskId)
        const tk = tid ? tasksById.get(tid) : null
        if (tk) {
          e.preventDefault()
          const proj = projectById.get(tk.projectId)
          const ident = `${proj?.key ?? 'TASK'}-${tk.number}`
          void copyToClipboard(ident).then(ok => {
            if (ok) showToast(tf('copiedId', { id: ident }))
            else showToast(t('opFailed'), 'error')
          })
        }
        return
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const inInteractive = Boolean(active && (
        /^(BUTTON|A)$/.test(active.tagName)
        || active.closest?.('[role="menu"], [role="listbox"], [role="tablist"]')
      ))
      const lower = e.key.toLowerCase()

      if (e.key === '?' && !inInteractive) {
        e.preventDefault()
        setShortcutsOpen(v => !v)
        return
      }

      const prioDigitMap = { 1: 'urgent', 2: 'high', 3: 'medium', 4: 'low', 0: 'none' }
      if (!inInteractive && Object.hasOwn(prioDigitMap, e.key) && layout !== 'routines') {
        const tid = detailOpen ? selectedTaskId : (focusedTaskId ?? selectedTaskId)
        const tk = tid ? tasksById.get(tid) : null
        if (tk) {
          e.preventDefault()
          handleChangePriority(tk, prioDigitMap[e.key])
          return
        }
      }

      if (detailOpen && !inInteractive && (lower === 'j' || lower === 'k' || e.key === '[' || e.key === ']')) {
        e.preventDefault()
        stepSelectedTask((lower === 'j' || e.key === ']') ? 1 : -1)
        return
      }

      const openQuickPropPalette = (modeName, tid) => {
        let anchorPoint
        if (typeof window !== 'undefined') {
          const el = !specView ? rootRef.current?.querySelector?.(`[data-task-id="${tid}"]`) : null
          const rect = el?.getBoundingClientRect?.()
          if (rect && rect.width > 0 && rect.height > 0) {
            anchorPoint = {
              x: Math.max(12, Math.min(Math.round(rect.left + 16), window.innerWidth - 280)),
              y: Math.max(12, Math.min(Math.round(rect.top + 32), window.innerHeight - 120)),
            }
          } else {
            anchorPoint = {
              x: Math.max(12, Math.round((window.innerWidth - 340) / 2)),
              y: Math.min(Math.round(window.innerHeight * 0.18), 140),
            }
          }
        }
        const triggerEl = typeof HTMLElement !== 'undefined' && active instanceof HTMLElement ? active : null
        setPalette({ mode: modeName, taskId: tid, anchorPoint, triggerEl })
      }

      if (specView) {
        if (!inInteractive && selectedTaskId && tasksById.has(selectedTaskId)) {
          if (lower === 'e') {
            e.preventDefault()
            detailActionsRef.current?.focusEditor?.()
            return
          }
          if (lower === 'c') {
            e.preventDefault()
            detailActionsRef.current?.openSubtaskComposer?.()
            return
          }
          if (lower === 's' || lower === 'p' || lower === 'l') {
            e.preventDefault()
            openQuickPropPalette(lower === 's' ? 'stage' : lower === 'p' ? 'priority' : 'labels', selectedTaskId)
            return
          }
        }
        return
      }

      if ((lower === 'e' || lower === 'f') && !inInteractive && selectedTaskId && tasksById.has(selectedTaskId)) {
        e.preventDefault()
        if (lower === 'e' && detailOpen && detailActionsRef.current?.focusEditor) {
          detailActionsRef.current.focusEditor()
        } else {
          openSpecView({ edit: lower === 'e' })
        }
        return
      }

      if (e.key === '/') {
        e.preventDefault()
        searchRef.current?.focus()
        return
      }
      if (lower === 'n' && !inInteractive && !detailOpen && layout !== 'routines') {
        e.preventDefault()
        openInlineListQuickCreate()
        return
      }
      if (lower === 'c' && !inInteractive) {
        e.preventDefault()
        if (detailOpen && detailActionsRef.current?.openSubtaskComposer) {
          detailActionsRef.current.openSubtaskComposer()
        } else if (layout === 'routines') {
          openNewRoutineModal(null)
        } else {
          openNewTaskForCol(null)
        }
        return
      }
      if (layout === 'routines') return
      if ((lower === 's' || lower === 'p' || lower === 'l') && !inInteractive) {
        const tid = detailOpen ? selectedTaskId : (focusedTaskId ?? selectedTaskId)
        if (tid && tasksById.has(tid)) {
          e.preventDefault()
          openQuickPropPalette(lower === 's' ? 'stage' : lower === 'p' ? 'priority' : 'labels', tid)
        }
        return
      }
      if (e.key === 'Enter' && !inInteractive) {
        const tid = focusedTaskId
        if (!tid) return
        const tk = tasksById.get(tid)
        if (!tk) return
        e.preventDefault()
        if (e.shiftKey) handleQuickChat(tk)
        else handleSelectTask(tid)
        return
      }

      if (inInteractive) return
      const isVert = lower === 'j' || lower === 'k' || e.key === 'ArrowDown' || e.key === 'ArrowUp'
      const isHoriz = (e.key === 'ArrowLeft' || e.key === 'ArrowRight') && layout === 'board'
      if (!isVert && !isHoriz) return
      e.preventDefault()

      if (layout === 'focus') {
        if (triageTasks.length === 0) return
        const curId = focusedTaskId ?? selectedTaskId
        const curIdx = triageTasks.findIndex(tk => tk.id === curId)
        const dir = (lower === 'j' || e.key === 'ArrowDown') ? 1 : -1
        const nextIdx = curIdx < 0 ? 0 : Math.max(0, Math.min(triageTasks.length - 1, curIdx + dir))
        const nextId = triageTasks[nextIdx].id
        setFocusedTaskId(nextId)
        store.selectTask(nextId)
        setFocusQueueMobileMode(false)
        return
      }

      if (layout === 'list') {
        const flat = columns.flatMap(c => (isListGroupCollapsed(c) ? [] : c.tasks))
        if (flat.length === 0) return
        const curIdx = flat.findIndex(tk => tk.id === focusedTaskId)
        const dir = (lower === 'j' || e.key === 'ArrowDown') ? 1 : -1
        const nextIdx = curIdx < 0 ? 0 : Math.max(0, Math.min(flat.length - 1, curIdx + dir))
        const nextId = flat[nextIdx].id
        if (revealTaskInView(nextId)) pendingScrollIdRef.current = nextId
        setFocusedTaskId(nextId)
        return
      }

      const activeCols = columns.filter(c => !isColCollapsed(c) && c.tasks.length > 0)
      if (activeCols.length === 0) return
      const colIdx = activeCols.findIndex(c => c.tasks.some(tk => tk.id === focusedTaskId))
      const rowIdx = colIdx >= 0 ? activeCols[colIdx].tasks.findIndex(tk => tk.id === focusedTaskId) : -1
      if (colIdx < 0) {
        const firstId = activeCols[0].tasks[0].id
        if (revealTaskInView(firstId)) pendingScrollIdRef.current = firstId
        setFocusedTaskId(firstId)
        return
      }
      if (isVert) {
        const dir = (lower === 'j' || e.key === 'ArrowDown') ? 1 : -1
        const list = activeCols[colIdx].tasks
        const nextRow = Math.max(0, Math.min(list.length - 1, rowIdx + dir))
        const nextId = list[nextRow].id
        if (revealTaskInView(nextId)) pendingScrollIdRef.current = nextId
        setFocusedTaskId(nextId)
      } else {
        const dir = e.key === 'ArrowRight' ? 1 : -1
        const nextCol = Math.max(0, Math.min(activeCols.length - 1, colIdx + dir))
        const list = activeCols[nextCol].tasks
        const nextRow = Math.min(rowIdx, list.length - 1)
        const nextId = list[nextRow].id
        if (revealTaskInView(nextId)) pendingScrollIdRef.current = nextId
        setFocusedTaskId(nextId)
      }
    }
    const onKeyDown = e => {
      if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return
      const active = document.activeElement
      const inEditable = Boolean(active && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) || active.closest?.('.ProseMirror, .xterm')))
      const hasDomModal = Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'))
      handleBoardKeyDown(e, active, inEditable, hasDomModal)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [
    cmdPaletteOpen, palette, shortcutsOpen, listQuickCreateOpen, quickAddColKey, newTaskInitial, startChatReq, newProjectOpen, manageOpen, stageFormState, deleteStageState,
    deleteTaskTarget, pendingDrop, ctxMenu, selectedTaskId, focusedTaskId, tasksById, projectById, handleQuickChat, handleSelectTask, handleChangePriority,
    handleRunSelectedPrimaryAction, selectedPrimaryAction, handleCopyAgentContext, stepSelectedTask, hasUndo, triggerLatestUndo, openInlineListQuickCreate,
    layout, columns, lanes, collapsedListGroups, expandedListDefaults, projectFilter, collapsedCols, expandedDefaults, collapsedLanes, expandedLimits, hasActiveFacet,
    triageTasks, focusDetailsOpen, showToast, search,
    specView, lightbox, openSpecView, routineFormState, runRoutineTarget, deleteRoutineTarget, selectedRoutineId, openNewRoutineModal,
  ])

  const activeFilterCount = stageFilters.length + (priorityFilter !== 'all' ? 1 : 0) + labelFilters.length + (showClosed ? 0 : 1) + (activeDeskObj ? 1 : 0)

  const selectedRoutine = selectedRoutineId ? routinesById.get(selectedRoutineId) ?? null : null

  const routinesTabLabel = dueRoutineCount > 0
    ? h('span', { className: 'tbp-tab-lbl' },
      t('layoutRoutines'),
      h('span', { className: 'tbp-routine-due-dot', 'aria-hidden': true }))
    : t('layoutRoutines')

  const paletteTask = palette ? tasksById.get(palette.taskId) ?? null : null

  const ctxMenuTask = ctxMenu ? tasksById.get(ctxMenu.taskId) ?? null : null

  const ctxMenuModel = ctxMenu && ctxMenuTask ? buildTaskContextMenu(ctxMenuTask, ctxMenu) : null

  const availFilterLabels = state ? labelsForProject(state, projectFilter) : []

  const BoardIcon = tb.IconBoard ?? IconColumns

  const swimOptions = ['none', 'project', 'priority'].filter(opt => opt === 'none' || opt !== groupBy)

  const dropCtxRef = React.useRef({ columns: EMPTY_ARR, lanes: null, dropTarget: null, executeDrop: null })

  dropCtxRef.current = { columns, lanes, dropTarget, executeDrop }

  const handleCardDrop = React.useCallback((e, tObj, colKey, laneKey) => {
    e.preventDefault()
    e.stopPropagation()
    const cur = dropCtxRef.current
    const col = cur.columns?.find(c => c.key === colKey) ?? null
    if (!col || !cur.executeDrop) return
    const mode = cur.dropTarget?.targetTaskId === tObj.id ? cur.dropTarget.mode : 'after'
    const laneObj = cur.lanes?.find(l => l.key === laneKey) ?? null
    void cur.executeDrop(col, laneObj, mode, tObj)
  }, [])

  const backSessionId = snap?.returnSessionId || ctx.get?.('sessions')?.activeSessionId?.getSnapshot?.() || ''

  const backSessionTitle = backSessionId ? (tb.sessionTitleOf(backSessionId) || '') : ''

  const backSessionTip = backSessionTitle ? tf('backToChatNamed', { title: backSessionTitle }) : t('backToChat')

  const specOpen = Boolean(selectedTask && state && specView)

  const mainCls = layout === 'focus'
    ? 'tbp-main is-focus'
    : (layout === 'board' && !lanes ? 'tbp-main is-board' : 'tbp-main')

  return {
    BoardIcon, activeFilterCount, availFilterLabels, backSessionId, backSessionTip,
    ctxMenuModel, executeDrop, handleCardDragEnd, handleCardDragOver, handleCardDragStart,
    handleCardDrop, handleCellDragOver, handleCopyAgentContext,
    handleRunCommandPaletteAction, handleRunSelectedPrimaryAction, handleZoneDragLeave,
    mainCls, openInlineListQuickCreate, openNewTaskForCol, openTaskContextMenu, paletteTask,
    publishSelected, publishTarget, renderColIcon, renderColumnActions, routinesTabLabel,
    selectedPrimaryAction, selectedPrimaryActionLabel, selectedRoutine, selectedTask,
    setPublishTarget, specOpen, submitInlineListQuickCreate, submitQuickAdd, swimOptions,
    zoneDropState,
  }
}
