import {
  Button,
  HoverCardGroup,
  IconChecklistOutlineRegular,
  IconChevronDownOutlineRegular,
  IconChevronRightOutlineRegular,
  IconClockOutlineRegular,
  IconCloseOutlineRegular,
  IconFlatListOutlineRegular,
  IconLinkOutlineRegular,
  IconNewChatOutlineRegular,
  IconPlayOutlineRegular,
  IconPlusOutlineRegular,
  IconTrashOutlineRegular,
  IconWarningTriangleOutlineRegular,
  Input,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  EMPTY_ARR,
  EMPTY_IDLE_RT,
  EMPTY_SUBCOUNTS,
  PRIORITY_ORDER,
  React,
  VIEW_LIMITS,
  h,
  isErrorRuntime,
  useVirtualizer,
} from './client.constants.js'
import {
  KeyHint,
  PriorityIcon,
  StageIcon,
  dueTone,
  getTaskDependenciesInfo,
  getTaskRuntime,
  isClosedCategory,
  isComposingEvent,
} from './client.helpers.js'

export function renderBoardBody(boardState, boardView, boardActionsBag, tb) {
  const { store, t, tf, displayStageName, wrapTip } = tb

  const {
    SessionProvider, activeSessionByTask, addingStarterKey, boardBodyRef, boardMainRef,
    canEmbedChat, capabilities, collapsedLanes, detailActionsRef, detailKit, dragMetaRef,
    draggingId, drawerMode, dropTarget, effectiveRoutineFilter, filteredRoutines,
    focusDetailsOpen, focusQueueMobileMode, focusedTaskId, groupBy, labelById, labelsByTask,
    layout, listDelSubId, listQuickCreateBusy, listQuickCreateOpen, listQuickCreateText,
    listQuickInputRef, pinBusyId, primaryBusy, projectById, projectFilter,
    projectOnlyRoutines, projectStagesCache, pushUndo, quickAddBusy, quickAddColKey,
    quickAddTitle, renderSlot, routineTasksMap, routines, routinesNow, runtime,
    runtimeByTask, scopedRoutines, selectedRoutineId, selectedTaskId,
    setActiveSessionByTask, setCmdPaletteOpen, setCollapsedLanes, setDeleteRoutineTarget,
    setDeleteTaskTarget, setDrawerMode, setFocusDetailsOpen, setFocusQueueMobileMode,
    setFocusedTaskId, setLightbox, setListDelSubId, setListQuickCreateOpen,
    setListQuickCreateText, setMobileColKey, setProjectOnlyRoutines, setQuickAddColKey,
    setQuickAddTitle, setRoutineFilter, setRoutineFormState, setRunRoutineTarget, setSearch,
    setSelectedRoutineId, setShortcutsOpen, setStageFormState, showToast, snap, sortBy,
    specView, stageById, state, subtasksByParent, subtasksCount, tasksById,
  } = boardState

  const {
    bumpContainerLimit, columns, effectiveMobileColKey, handleChangePriority,
    handleChangeStage, handleDeleteSubtask, handleLinkSession, handleMoveOrder,
    handleOpenSession, handleQuickAddRoutineToBoard, handleQuickChat,
    handleQuickCreateStarter, handleSelectRoutine, handleSelectTask, handleTogglePinRoutine,
    handleToggleSubtask, hasActiveFacet, isColCollapsed, isListGroupCollapsed,
    isParentExpanded, lanes, openDuplicateRoutine, openNewRoutineModal,
    openSaveTaskAsRoutine, openSpecView, openStartChat, resetContainerLimit, sliceContainer,
    toggleColCollapse, toggleListGroupCollapse, toggleParentExpand, triageTasks,
    visibleTasks,
  } = boardView

  const {
    backSessionId, backSessionTip, executeDrop, handleCardDragEnd, handleCardDragOver,
    handleCardDragStart, handleCardDrop, handleCellDragOver, handleCopyAgentContext,
    handleRunSelectedPrimaryAction, handleZoneDragLeave, mainCls, openInlineListQuickCreate,
    openNewTaskForCol, openTaskContextMenu, renderColIcon, renderColumnActions,
    selectedPrimaryAction, selectedPrimaryActionLabel, selectedRoutine, selectedTask,
    specOpen, submitInlineListQuickCreate, submitQuickAdd, zoneDropState,
  } = boardActionsBag

  const renderCardNode = (tk, col, laneKey, idx, total) => {
    const st = stageById.get(tk.statusId)
    const proj = projectById.get(tk.projectId)
    const parent = tk.parentTaskId ? tasksById.get(tk.parentTaskId) ?? null : null
    const lbls = labelsByTask.get(tk.id) ?? EMPTY_ARR
    const subCounts = subtasksCount.get(tk.id) ?? EMPTY_SUBCOUNTS
    const childSubs = subtasksByParent.get(tk.id) ?? EMPTY_ARR
    const subsExp = childSubs.length > 0 && isParentExpanded(tk.id)
    const rt = runtimeByTask.get(tk.id) ?? EMPTY_IDLE_RT
    const dropMode = dropTarget && dropTarget.targetTaskId === tk.id && dropTarget.colKey === col.key && dropTarget.laneKey === laneKey
      ? dropTarget.mode
      : null
    const isClosedCol = Boolean(col.isStage && isClosedCategory(col.stage?.category))
    const allowOrder = sortBy === 'manual' && groupBy === 'stage' && !lanes && !isClosedCol
    return h(tb.TaskCard, {
      key: `${col.key}:${tk.id}`,
      task: tk,
      identifier: `${proj?.key ?? 'TASK'}-${tk.number}`,
      stage: st,
      project: proj,
      parentTask: parent,
      labels: lbls,
      subCounts,
      subtasks: childSubs,
      subtasksExpanded: subsExp,
      selectedTaskId: subsExp ? selectedTaskId : null,
      tasksById,
      stageById,
      projectById,
      subtasksByParent,
      rt,
      projectStages: projectStagesCache.get(tk.projectId) ?? EMPTY_ARR,
      projectStagesCache,
      showProjectBadge: projectFilter === 'all',
      canMoveUp: allowOrder && idx > 0,
      canMoveDown: allowOrder && idx < total - 1,
      selected: selectedTaskId === tk.id,
      focused: focusedTaskId === tk.id,
      dragging: draggingId === tk.id,
      dropMode,
      colKey: col.key,
      laneKey,
      onSelect: handleSelectTask,
      onSelectParent: handleSelectTask,
      onToggleSubtasksExpand: toggleParentExpand,
      onToggleSubtask: handleToggleSubtask,
      onDeleteSubtask: handleDeleteSubtask,
      onChangeStage: handleChangeStage,
      onChangePriority: handleChangePriority,
      onMoveOrder: handleMoveOrder,
      onQuickChat: handleQuickChat,
      onOpenSession: handleOpenSession,
      onContextMenu: openTaskContextMenu,
      onDragStart: handleCardDragStart,
      onDragOver: handleCardDragOver,
      onDrop: handleCardDrop,
      onDragEnd: handleCardDragEnd,
    })
  }

  const renderMoreBar = (slice, cls = '') => {
    if (slice.hidden === 0 && !slice.expanded) return null
    return h('div', { className: `tbp-more-bar${cls ? ` ${cls}` : ''}` },
      slice.hidden > 0 ? h('button', {
        type: 'button',
        className: 'tbp-more-btn',
        onClick: e => {
          e.stopPropagation()
          bumpContainerLimit(slice.containerKey, slice.baseLimit, slice.step)
        },
      }, tf('showMoreTasks', { n: slice.nextStep })) : null,
      slice.hidden > slice.nextStep ? h('button', {
        type: 'button',
        className: 'tbp-more-btn is-muted',
        onClick: e => {
          e.stopPropagation()
          bumpContainerLimit(slice.containerKey, slice.baseLimit, slice.step, Infinity)
        },
      }, tf('showAllTasks', { n: slice.total })) : null,
      slice.expanded ? h('button', {
        type: 'button',
        className: 'tbp-more-btn is-muted',
        onClick: e => {
          e.stopPropagation()
          resetContainerLimit(slice.containerKey)
        },
      }, t('showLessTasks')) : null)
  }

  const renderQuickAdd = col => {
    const quickCls = col.tasks.length > 0 ? 'tbp-col-quick has-items' : 'tbp-col-quick'
    if (quickAddColKey === col.key) {
      return h('div', { className: quickCls },
        h(Input, {
          className: 'tbp-input',
          value: quickAddTitle,
          autoFocus: true,
          disabled: quickAddBusy,
          placeholder: t('quickAddPlaceholder'),
          'aria-label': t('quickAddPlaceholder'),
          onChange: e => setQuickAddTitle(e.target.value),
          onKeyDown: e => {
            if (isComposingEvent(e)) return
            if (e.key === 'Enter') { e.preventDefault(); void submitQuickAdd(col) }
            else if (e.key === 'Escape') { e.preventDefault(); setQuickAddColKey(null); setQuickAddTitle('') }
          },
        }),
        h(Button, { size: 'sm', variant: 'primary', disabled: quickAddBusy || !quickAddTitle.trim(), onClick: () => void submitQuickAdd(col) }, t('quickAddSubmit')),
        h('button', {
          type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('cancel'),
          onClick: () => { setQuickAddColKey(null); setQuickAddTitle('') },
        }, h(IconCloseOutlineRegular, { size: 12 })))
    }
    return h('div', { className: quickCls },
      h('button', {
        type: 'button',
        className: 'tbp-col-quick-btn',
        onClick: () => { setQuickAddColKey(col.key); setQuickAddTitle('') },
      }, h(IconPlusOutlineRegular, { size: 13 }), t('addTaskInCol')))
  }

  return {
    mobileColsNode: (
    layout === 'board' && columns.length > 0 ? h('div', { className: 'tbp-mobile-cols', role: 'tablist', hidden: specOpen, 'aria-hidden': specOpen ? 'true' : undefined },
      columns.map(col => h('button', {
        key: col.key,
        type: 'button',
        role: 'tab',
        className: 'tbp-chip',
        'aria-selected': effectiveMobileColKey === col.key,
        onClick: () => setMobileColKey(col.key),
      }, renderColIcon(col), col.title, h('span', { style: { color: 'var(--tbp-t3)' } }, col.tasks.length)))) : null
    ),
    bodyNode: (
    h('div', { className: 'tbp-body', ref: boardBodyRef, hidden: specOpen, 'aria-hidden': specOpen ? 'true' : undefined },
      h('main', { id: 'tbp-main-view', ref: boardMainRef, className: mainCls },
        snap?.error ? h('div', { className: 'tbp-error-wrap', style: { padding: '12px 16px' } },
          h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' },
            h(IconWarningTriangleOutlineRegular, { size: 15 }),
            h('span', { style: { flex: 1 } }, `${t('loadFailed')}: ${snap.error}`),
            h(Button, { size: 'sm', variant: 'outline', onClick: () => void store.refresh?.({ force: true }) }, t('retry')))) : null,
        !state ? h('div', { className: 'tbp-empty-state' }, h('p', null, t('loadingBoard'))) : null,
        state && layout === 'board' && !lanes ? h(HoverCardGroup || 'div', { className: 'tbp-board' },
          columns.map(col => {
            const collapsed = isColCollapsed(col)
            const mobileHidden = col.key !== effectiveMobileColKey
            const colDropActive = zoneDropState(col.key, null)
            if (collapsed && mobileHidden) {
              return h('section', {
                key: col.key,
                className: 'tbp-col is-collapsed is-mobile-hidden',
                'data-drop-zone': 'col',
                'data-drop-active': colDropActive ?? undefined,
                onClick: () => toggleColCollapse(col),
                onDragOver: e => handleCellDragOver(e, col.key, null),
                onDragLeave: e => handleZoneDragLeave(e, col.key, null),
                onDrop: e => { e.preventDefault(); void executeDrop(col, null, 'append', null) },
              },
              renderColIcon(col),
              h('span', { className: 'tbp-col-count' }, col.tasks.length),
              h('span', { className: 'tbp-col-vert' }, col.title))
            }
            if (collapsed && !mobileHidden) {
              const isNarrow = typeof window !== 'undefined' && window.innerWidth <= 600
              if (!isNarrow) {
                return h('section', {
                  key: col.key,
                  className: 'tbp-col is-collapsed',
                  'data-drop-zone': 'col',
                  'data-drop-active': colDropActive ?? undefined,
                  onClick: () => toggleColCollapse(col),
                  onDragOver: e => handleCellDragOver(e, col.key, null),
                  onDragLeave: e => handleZoneDragLeave(e, col.key, null),
                  onDrop: e => { e.preventDefault(); void executeDrop(col, null, 'append', null) },
                },
                renderColIcon(col),
                h('span', { className: 'tbp-col-count' }, col.tasks.length),
                h('span', { className: 'tbp-col-vert' }, col.title))
              }
            }
            const isClosedCol = Boolean(col.isStage && isClosedCategory(col.stage?.category))
            const colSlice = sliceContainer(
              col.tasks,
              `board:${col.key}`,
              isClosedCol ? VIEW_LIMITS.board.closed : VIEW_LIMITS.board.open,
              VIEW_LIMITS.board.step,
            )
            const isAppendTarget = dropTarget?.mode === 'append' && dropTarget.colKey === col.key && dropTarget.laneKey === null
            return h('section', {
              key: col.key,
              className: `tbp-col${mobileHidden ? ' is-mobile-hidden' : ''}`,
              'aria-label': col.title,
              'data-drop-zone': 'col',
              'data-drop-active': colDropActive ?? undefined,
              onDragOver: e => handleCellDragOver(e, col.key, null),
              onDragLeave: e => handleZoneDragLeave(e, col.key, null),
              onDrop: e => {
                e.preventDefault()
                void executeDrop(col, null, 'append', null)
              },
            },
            h('div', { className: 'tbp-col-head' },
              renderColIcon(col),
              h('span', { className: 'tbp-col-title', title: col.title }, col.title),
              h('span', { className: 'tbp-col-count' }, col.tasks.length),
              h('div', { className: 'tbp-col-acts' },
                wrapTip(t('addTaskInCol'), h('button', {
                  type: 'button',
                  className: 'tbp-btn',
                  'data-ghost': 'true',
                  'aria-label': t('addTaskInCol'),
                  onClick: () => openNewTaskForCol(col),
                }, h(IconPlusOutlineRegular, { size: 13 }))),
                renderColumnActions(col))),
            useVirtualizer && colSlice.shown.length > tb.VIRTUAL_COL_THRESHOLD
              ? h(tb.VirtualColumnBody, {
                items: colSlice.shown,
                isAppendTarget,
                renderItem: (tk, idx) => renderCardNode(tk, col, null, idx, col.tasks.length),
                footer: renderMoreBar(colSlice),
              })
              : h('div', {
                className: 'tbp-col-body',
                'data-drop': isAppendTarget ? 'append' : undefined,
              },
              col.tasks.length === 0
                ? h('div', { className: 'tbp-col-empty' }, t('emptyColumn'))
                : h(React.Fragment, null,
                  colSlice.shown.map((tk, idx) => renderCardNode(tk, col, null, idx, col.tasks.length)),
                  renderMoreBar(colSlice))),
            renderQuickAdd(col))
          }),
          groupBy === 'stage' ? h('button', {
            type: 'button',
            className: 'tbp-add-stage-col',
            onClick: () => setStageFormState({ stage: null }),
          }, h(IconPlusOutlineRegular, { size: 14 }), t('addStage')) : null) : null,
        state && layout === 'board' && lanes ? h(HoverCardGroup || 'div', { className: 'tbp-swim-wrap' },
          h('div', { className: 'tbp-swim-cols-head' },
            columns.map(col => {
              const collapsed = isColCollapsed(col)
              const mobileHidden = col.key !== effectiveMobileColKey
              const swimHeadActive = Boolean(draggingId && dropTarget && dropTarget.colKey === col.key && dragMetaRef.current?.sourceColKey !== col.key)
              return h('div', {
                key: col.key,
                className: `tbp-swim-col-h${collapsed ? ' is-collapsed' : ''}${mobileHidden ? ' is-mobile-hidden' : ''}`,
                'data-drop-active': swimHeadActive ? 'target' : undefined,
                onClick: collapsed ? () => toggleColCollapse(col) : undefined,
              },
              renderColIcon(col),
              !collapsed ? h(React.Fragment, null,
                h('span', { className: 'tbp-col-title', title: col.title }, col.title),
                h('span', { className: 'tbp-col-count' }, col.tasks.length),
                wrapTip(t('addTaskInCol'), h('button', {
                  type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('addTaskInCol'),
                  onClick: () => openNewTaskForCol(col),
                }, h(IconPlusOutlineRegular, { size: 13 }))),
                renderColumnActions(col)) : null)
            }),
            groupBy === 'stage' ? h('button', {
              type: 'button',
              className: 'tbp-add-stage-col',
              style: { height: 34 },
              onClick: () => setStageFormState({ stage: null }),
            }, h(IconPlusOutlineRegular, { size: 13 }), t('addStage')) : null),
          lanes.map(lane => {
            const laneCollapsed = collapsedLanes.has(lane.key)
            const laneTasks = visibleTasks.filter(lane.match)
            return h('section', { key: lane.key, className: `tbp-lane${laneCollapsed ? ' is-collapsed' : ''}` },
              h('button', {
                type: 'button',
                className: 'tbp-lane-head',
                'aria-expanded': !laneCollapsed,
                onClick: () => setCollapsedLanes(prev => {
                  const next = new Set(prev)
                  if (next.has(lane.key)) next.delete(lane.key)
                  else next.add(lane.key)
                  return next
                }),
              },
              h(laneCollapsed ? IconChevronRightOutlineRegular : IconChevronDownOutlineRegular, { size: 13 }),
              lane.color ? h('span', { className: 'tbp-dot', style: { background: lane.color } }) : null,
              lane.priority ? h(PriorityIcon, { priority: lane.priority, size: 13 }) : null,
              h('span', null, lane.title),
              h('span', { className: 'tbp-col-count' }, laneTasks.length)),
              !laneCollapsed ? h('div', { className: 'tbp-lane-row' },
                columns.map(col => {
                  const colCollapsed = isColCollapsed(col)
                  const mobileHidden = col.key !== effectiveMobileColKey
                  const cellTasks = col.tasks.filter(lane.match)
                  const isClosedCol = Boolean(col.isStage && isClosedCategory(col.stage?.category))
                  const cellSlice = sliceContainer(
                    cellTasks,
                    `swim:${lane.key}:${col.key}`,
                    isClosedCol ? VIEW_LIMITS.swim.closed : VIEW_LIMITS.swim.open,
                    VIEW_LIMITS.swim.step,
                  )
                  const isAppendTarget = dropTarget?.mode === 'append' && dropTarget.colKey === col.key && dropTarget.laneKey === lane.key
                  const cellDropActive = zoneDropState(col.key, lane.key)
                  return h('div', {
                    key: `${lane.key}:${col.key}`,
                    className: `tbp-lane-cell${colCollapsed ? ' is-collapsed' : ''}${mobileHidden ? ' is-mobile-hidden' : ''}`,
                    'data-drop-zone': 'cell',
                    'data-drop-active': cellDropActive ?? undefined,
                    'data-drop': isAppendTarget ? 'append' : undefined,
                    onDragOver: e => handleCellDragOver(e, col.key, lane.key),
                    onDragLeave: e => handleZoneDragLeave(e, col.key, lane.key),
                    onDrop: e => {
                      e.preventDefault()
                      void executeDrop(col, lane, 'append', null)
                    },
                  },
                  colCollapsed
                    ? h('span', null, cellTasks.length)
                    : cellTasks.length === 0
                      ? h('div', { className: 'tbp-col-empty' }, t('emptyColumn'))
                      : h(React.Fragment, null,
                        cellSlice.shown.map((tk, idx) => renderCardNode(tk, col, lane.key, idx, cellTasks.length)),
                        renderMoreBar(cellSlice)))
                })) : null)
          })) : null,
        state && layout !== 'routines' && listQuickCreateOpen ? h('div', { className: 'tbp-list-quick-bar' },
          h(IconPlusOutlineRegular, { size: 13 }),
          h('input', {
            ref: listQuickInputRef,
            type: 'text',
            className: 'tbp-list-quick-in',
            value: listQuickCreateText,
            disabled: listQuickCreateBusy,
            placeholder: t('listQuickCreatePh'),
            'aria-label': t('listQuickCreateBtn'),
            onChange: e => setListQuickCreateText(e.target.value),
            onKeyDown: e => {
              if (isComposingEvent(e)) return
              if (e.key === 'Enter') {
                e.preventDefault()
                void submitInlineListQuickCreate()
              } else if (e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
                setListQuickCreateOpen(false)
                setListQuickCreateText('')
              }
            },
          }),
          h('span', { className: 'tbp-list-quick-hint' }, t('listQuickCreateHint')),
          h(Button, {
            size: 'sm',
            variant: 'primary',
            disabled: listQuickCreateBusy || !listQuickCreateText.trim(),
            onClick: () => void submitInlineListQuickCreate(),
          }, t('quickAddSubmit')),
          h('button', {
            type: 'button',
            className: 'tbp-btn',
            'data-ghost': 'true',
            'aria-label': t('cancel'),
            onClick: () => { setListQuickCreateOpen(false); setListQuickCreateText('') },
          }, h(IconCloseOutlineRegular, { size: 12 }))) : null,
        state && layout === 'list' ? h(HoverCardGroup || 'div', { className: 'tbp-list' },
          !listQuickCreateOpen ? h('div', { className: 'tbp-list-top-action' },
            h('button', {
              type: 'button',
              className: 'tbp-list-quick-trigger',
              onClick: openInlineListQuickCreate,
            },
            h(IconPlusOutlineRegular, { size: 12 }),
            h('span', null, t('listQuickCreateBtn')),
            h(KeyHint, { keys: ['N'] }))) : null,
          visibleTasks.length === 0 && columns.every(c => c.tasks.length === 0)
            ? h('div', { className: 'tbp-empty-state' },
              h(IconFlatListOutlineRegular, { size: 26 }),
              h('p', { style: { fontWeight: 500, color: 'var(--tbp-t2)' } }, t('emptyBoard')),
              h('p', { style: { fontSize: 12 } }, t('emptyBoardHint')))
            : columns.map(col => {
              const collapsed = isListGroupCollapsed(col)
              const isClosedCol = Boolean(col.isStage && isClosedCategory(col.stage?.category))
              const allowOrder = sortBy === 'manual' && groupBy === 'stage' && !isClosedCol
              const listDropActive = zoneDropState(col.key, null)
              const listSlice = sliceContainer(
                col.tasks,
                `list:${col.key}`,
                isClosedCol ? VIEW_LIMITS.list.closed : VIEW_LIMITS.list.open,
                VIEW_LIMITS.list.step,
              )
              return h('section', {
                key: col.key,
                className: `tbp-list-group${collapsed ? ' is-collapsed' : ''}`,
                'data-drop-zone': 'list-group',
                'data-drop-active': listDropActive ?? undefined,
                onDragOver: e => handleCellDragOver(e, col.key, null),
                onDragLeave: e => handleZoneDragLeave(e, col.key, null),
                onDrop: e => {
                  e.preventDefault()
                  void executeDrop(col, null, 'append', null)
                },
              },
                h('div', { className: 'tbp-list-ghead' },
                  h('button', {
                    type: 'button',
                    className: 'tbp-list-gtoggle',
                    'aria-expanded': !collapsed,
                    onClick: () => toggleListGroupCollapse(col),
                  },
                  h(collapsed ? IconChevronRightOutlineRegular : IconChevronDownOutlineRegular, { size: 13 }),
                  renderColIcon(col),
                  h('span', { title: col.title, style: { minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, col.title),
                  h('span', { className: 'tbp-col-count' }, col.tasks.length)),
                  wrapTip(t('addTaskInCol'), h('button', {
                    type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('addTaskInCol'),
                    onClick: () => openNewTaskForCol(col),
                  }, h(IconPlusOutlineRegular, { size: 13 })))),
                !collapsed ? h('div', { className: 'tbp-list-rows' },
                  col.tasks.length === 0
                    ? h('div', { className: 'tbp-col-empty' }, t('emptyColumn'))
                    : (() => {
                      const renderListRow = (tk, idx) => {
                        const st = stageById.get(tk.statusId)
                        const proj = projectById.get(tk.projectId)
                        const parent = tk.parentTaskId ? tasksById.get(tk.parentTaskId) ?? null : null
                        const lbls = tk.labelIds.map(id => labelById.get(id)).filter(Boolean)
                        const subCounts = subtasksCount.get(tk.id) ?? { total: 0, done: 0 }
                        const childSubs = subtasksByParent.get(tk.id) ?? []
                        const hasSubs = childSubs.length > 0
                        const subExpanded = hasSubs && isParentExpanded(tk.id)
                        const linksCount = Array.isArray(tk.links) ? tk.links.length : 0
                        const depInfo = getTaskDependenciesInfo(tk, tasksById, stageById, projectById)
                        const rt = getTaskRuntime(tk, runtime)
                        const dTone = dueTone(tk.dueAt, st ? isClosedCategory(st.category) : false)
                        const pStages = projectStagesCache.get(tk.projectId) ?? []
                        const hasSessions = tk.sessionIds.length > 0
                        const canMoveUp = allowOrder && idx > 0
                        const canMoveDown = allowOrder && idx < col.tasks.length - 1
                        const rowDropMode = dropTarget && dropTarget.targetTaskId === tk.id && dropTarget.colKey === col.key && dropTarget.laneKey === null
                          ? dropTarget.mode
                          : null
                        return h(React.Fragment, { key: `${col.key}:${tk.id}` },
                          h('div', {
                            'data-task-id': tk.id,
                            'data-drop': rowDropMode ?? undefined,
                            draggable: true,
                            className: `tbp-list-row${draggingId === tk.id ? ' is-dragging' : ''}${selectedTaskId === tk.id ? ' is-selected' : ''}${focusedTaskId === tk.id ? ' is-focused' : ''}`,
                            onClick: () => handleSelectTask(tk.id),
                            onContextMenu: e => openTaskContextMenu(e, tk, { canMoveUp, canMoveDown }),
                            onDragStart: e => handleCardDragStart(e, tk, col.key, null),
                            onDragOver: e => handleCardDragOver(e, tk, col.key, null),
                            onDrop: e => {
                              e.preventDefault()
                              e.stopPropagation()
                              const mode = dropTarget?.targetTaskId === tk.id ? dropTarget.mode : 'after'
                              void executeDrop(col, null, mode, tk)
                            },
                            onDragEnd: handleCardDragEnd,
                          },
                          h(tb.PortalMenu, {
                            selectedId: tk.statusId,
                            items: pStages.map(s => ({
                              key: s.id,
                              label: displayStageName(s.name),
                              icon: h(StageIcon, { category: s.category, color: s.color, size: 13 }),
                              onSelect: () => handleChangeStage(tk, s.id),
                            })),
                            trigger: ({ toggle }) => wrapTip(st ? displayStageName(st.name) : t('propStage'), h('button', {
                              type: 'button',
                              className: 'tbp-inline-trigger',
                              'aria-label': st ? displayStageName(st.name) : t('propStage'),
                              onClick: toggle,
                            }, h(StageIcon, { category: st?.category ?? 'unstarted', color: st?.color, size: 13 })), 'top'),
                          }),
                          h('span', { className: 'tbp-card-id tbp-list-id' }, `${proj?.key ?? 'TASK'}-${tk.number}`),
                          h('div', { className: 'tbp-list-main' },
                            parent ? h('button', {
                              type: 'button',
                              className: 'tbp-parent-crumb',
                              style: { flex: 'none', maxWidth: 160 },
                              onClick: e => { e.stopPropagation(); handleSelectTask(parent.id) },
                            }, `${parent.title} ›`) : null,
                            h('button', {
                              type: 'button',
                              className: 'tbp-list-title-btn',
                              title: tk.title,
                              onClick: e => { e.stopPropagation(); handleSelectTask(tk.id) },
                            }, tk.title)),
                          h('div', { className: 'tbp-list-end' },
                            h(tb.UnmetDepsBadge, { depInfo, closed: st ? isClosedCategory(st.category) : false, dragging: draggingId === tk.id }),
                            (rt && (rt.state === 'running' || rt.state === 'needs_attention'))
                              ? wrapTip(rt.state === 'needs_attention' && rt.reason ? t(`reason_${rt.reason}`) : t(`rt_${rt.state}`), h('button', {
                                type: 'button',
                                className: `tbp-list-live-dot is-${rt.state === 'running' ? 'running' : (isErrorRuntime(rt) ? 'error' : 'warn')}`,
                                'aria-label': t(`rt_${rt.state}`),
                                onClick: e => {
                                  e.stopPropagation()
                                  if (rt.sessionId) handleOpenSession(rt.sessionId)
                                },
                              }), 'top')
                              : null,
                            hasSubs ? wrapTip(t(subExpanded ? 'collapseSubtasksTip' : 'expandSubtasksTip'), h('button', {
                              type: 'button',
                              className: 'tbp-sub-toggle',
                              'data-tone': subCounts.total > 0 && subCounts.done === subCounts.total ? 'ok' : undefined,
                              'aria-expanded': subExpanded,
                              'aria-label': `${t(subExpanded ? 'collapseSubtasksTip' : 'expandSubtasksTip')} (${subCounts.total > 0 ? `${subCounts.done}/${subCounts.total}` : childSubs.length})`,
                              onClick: e => { e.stopPropagation(); toggleParentExpand(tk.id) },
                            },
                            h(subExpanded ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 11 }),
                            detailKit?.SubtaskProgressRing
                              ? h(detailKit.SubtaskProgressRing, { done: subCounts.done, total: subCounts.total || childSubs.length, size: 14 })
                              : h(IconChecklistOutlineRegular, { size: 11 }),
                            subCounts.total > 0 ? `${subCounts.done}/${subCounts.total}` : String(childSubs.length)), 'top') : null,
                            lbls.slice(0, 2).map(lbl => h('span', {
                              key: lbl.id,
                              className: 'tbp-label-pill',
                              style: { '--lbl-c': lbl.color },
                            }, h('span', { className: 'tbp-label-dot' }), lbl.name)),
                            lbls.length > 2 ? h('span', { className: 'tbp-list-lbl-more' }, `+${lbls.length - 2}`) : null,
                            linksCount > 0 ? wrapTip(linksCount === 1 ? t('linkCountOneTip') : tf('linkCountTip', { n: linksCount }), h('span', {
                              className: 'tbp-meta-item',
                            }, h(IconLinkOutlineRegular, { size: 11 }), linksCount), 'top') : null,
                            h(tb.PortalMenu, {
                              align: 'end',
                              selectedId: tk.priority,
                              items: PRIORITY_ORDER.map(p => ({
                                key: p,
                                label: t(`prio_${p}`),
                                icon: h(PriorityIcon, { priority: p, size: 12 }),
                                onSelect: () => handleChangePriority(tk, p),
                              })),
                              trigger: ({ toggle }) => wrapTip(t(`prio_${tk.priority}`), h('button', {
                                type: 'button',
                                className: 'tbp-inline-trigger',
                                'aria-label': t(`prio_${tk.priority}`),
                                onClick: toggle,
                              }, h(PriorityIcon, { priority: tk.priority, size: 12 })), 'top'),
                            }),
                            tk.dueAt ? h('span', {
                              className: 'tbp-meta-item tbp-list-due',
                              'data-tone': dTone ?? undefined,
                            }, h(IconClockOutlineRegular, { size: 11 }), tk.dueAt) : null,
                            wrapTip(hasSessions ? t('openChat') : t('startChat'), h('button', {
                              type: 'button',
                              className: 'tbp-inline-trigger tbp-quick-chat',
                              'aria-label': hasSessions ? t('openChat') : t('startChat'),
                              onClick: e => { e.stopPropagation(); handleQuickChat(tk, e) },
                            }, h(hasSessions ? IconNewChatOutlineRegular : IconPlayOutlineRegular, { size: 13 })), 'top')),
                          rowDropMode === 'nest' ? h('span', { className: 'tbp-nest-chip' }, t('nestAsSubtask')) : null),
                          subExpanded ? h('div', { className: 'tbp-list-subs' },
                            childSubs.map(sub => {
                              const subSt = stageById.get(sub.statusId)
                              const subProj = projectById.get(sub.projectId) ?? proj
                              const subIdent = `${subProj?.key ?? 'TASK'}-${sub.number}`
                              const subDone = subSt?.category === 'completed'
                              const subCancelled = subSt?.category === 'cancelled'
                              const subStages = projectStagesCache.get(sub.projectId) ?? []
                              const subRt = getTaskRuntime(sub, runtime)
                              const subHasSessions = sub.sessionIds.length > 0
                              const subNested = (subtasksByParent.get(sub.id)?.length ?? 0) > 0
                              const isConfirmDel = listDelSubId === sub.id
                              return h('div', {
                                key: sub.id,
                                'data-task-id': sub.id,
                                className: `tbp-list-row is-subtask${selectedTaskId === sub.id ? ' is-selected' : ''}${focusedTaskId === sub.id ? ' is-focused' : ''}${subCancelled ? ' is-cancelled' : ''}`,
                                onClick: () => handleSelectTask(sub.id),
                                onContextMenu: e => openTaskContextMenu(e, sub),
                              },
                              h('span', { className: 'tbp-card-sub-chk', onClick: e => e.stopPropagation() },
                                tb.subtaskCheckbox(sub, subStages, subDone, handleToggleSubtask)),
                              h(tb.PortalMenu, {
                                selectedId: sub.statusId,
                                items: subStages.map(s => ({
                                  key: s.id,
                                  label: displayStageName(s.name),
                                  icon: h(StageIcon, { category: s.category, color: s.color, size: 12 }),
                                  onSelect: () => handleChangeStage(sub, s.id),
                                })),
                                trigger: ({ toggle }) => wrapTip(subSt ? displayStageName(subSt.name) : t('propStage'), h('button', {
                                  type: 'button',
                                  className: 'tbp-inline-trigger',
                                  'aria-label': subSt ? displayStageName(subSt.name) : t('propStage'),
                                  onClick: toggle,
                                }, h(StageIcon, { category: subSt?.category ?? 'unstarted', color: subSt?.color, size: 12 })), 'top'),
                              }),
                              h('span', { className: 'tbp-card-id' }, subIdent),
                              h('div', { className: 'tbp-list-main' },
                                h('button', {
                                  type: 'button',
                                  className: `tbp-list-title-btn${subDone || subCancelled ? ' is-done' : ''}`,
                                  title: sub.title,
                                  onClick: e => { e.stopPropagation(); handleSelectTask(sub.id) },
                                }, sub.title)),
                              h('div', { className: 'tbp-list-end', onClick: e => e.stopPropagation() },
                                h(tb.RuntimeBadge, { rt: subRt, onClick: subRt?.sessionId ? () => handleOpenSession(subRt.sessionId) : undefined }),
                                isConfirmDel ? h('div', { className: 'tbp-sub-del-confirm' },
                                  h('button', {
                                    type: 'button',
                                    className: 'tbp-sub-del-yes',
                                    onClick: () => void handleDeleteSubtask(sub, { direct: true }),
                                  }, t('delete')),
                                  h('button', {
                                    type: 'button',
                                    className: 'tbp-sub-del-no',
                                    'aria-label': t('cancel'),
                                    onClick: () => setListDelSubId(null),
                                  }, h(IconCloseOutlineRegular, { size: 11 })))
                                  : h(React.Fragment, null,
                                    wrapTip(subHasSessions ? t('openChat') : t('startChat'), h('button', {
                                      type: 'button',
                                      className: 'tbp-inline-trigger tbp-quick-chat',
                                      'aria-label': subHasSessions ? t('openChat') : t('startChat'),
                                      onClick: e => { e.stopPropagation(); handleQuickChat(sub, e) },
                                    }, h(subHasSessions ? IconNewChatOutlineRegular : IconPlayOutlineRegular, { size: 12 })), 'top'),
                                    wrapTip(t('deleteSubtask'), h('button', {
                                      type: 'button',
                                      className: 'tbp-sub-del-btn',
                                      'aria-label': `${t('deleteSubtask')}: ${subIdent}`,
                                      onClick: () => {
                                        if (subNested) void handleDeleteSubtask(sub, { modal: true })
                                        else setListDelSubId(sub.id)
                                      },
                                    }, h(IconTrashOutlineRegular, { size: 12 })), 'top'))))
                            })) : null)
                      }
                      return h(React.Fragment, null,
                        useVirtualizer && listSlice.shown.length > tb.VIRTUAL_LIST_THRESHOLD
                          ? h(tb.VirtualListGroupRows, { items: listSlice.shown, renderRow: renderListRow })
                          : listSlice.shown.map(renderListRow),
                        renderMoreBar(listSlice, 'is-list'))
                    })(),
                  renderQuickAdd(col)) : null)
            })) : null,
        state && layout === 'focus' ? h(tb.TriageFocusView, {
          tasks: triageTasks,
          selectedTask,
          focusedTaskId,
          state,
          runtime,
          stageById,
          projectById,
          tasksById,
          capabilities,
          subtasksCount,
          subtasksByParent,
          isParentExpanded,
          onToggleParentExpand: toggleParentExpand,
          onToggleSubtask: handleToggleSubtask,
          onDeleteSubtask: handleDeleteSubtask,
          projectStagesCache,
          projectFilter,
          hasActiveFacet,
          activeSessionId: selectedTask ? (activeSessionByTask[selectedTask.id] ?? null) : null,
          onSelectSessionId: sid => {
            if (selectedTask) setActiveSessionByTask(prev => ({ ...prev, [selectedTask.id]: sid }))
          },
          detailsOpen: focusDetailsOpen,
          onToggleDetails: () => setFocusDetailsOpen(v => !v),
          mobileQueueMode: focusQueueMobileMode,
          onSetMobileQueueMode: setFocusQueueMobileMode,
          canEmbedChat,
          SessionProvider,
          renderSlot,
          onSelectTask: id => { setFocusedTaskId(id); store.selectTask(id) },
          onChangeStage: handleChangeStage,
          onChangePriority: handleChangePriority,
          onOpenSpecView: openSpecView,
          onPreviewImage: setLightbox,
          onOpenStartChat: (tk, opts) => openStartChat(tk, { stayOnBoard: canEmbedChat && (opts?.stayOnBoard ?? true) }),
          onLinkSession: handleLinkSession,
          onOpenSession: handleOpenSession,
          onTaskContextMenu: openTaskContextMenu,
          onDeleteTask: tk => setDeleteTaskTarget(tk),
          detailActionsRef,
          showToast,
        }) : null,
        state && layout === 'routines' ? h(tb.RoutinesView, {
          routines,
          scopedRoutines,
          filteredRoutines,
          routineTasksMap,
          projectById,
          labelById,
          stageById,
          runtime,
          now: routinesNow,
          projectFilter,
          routineFilter: effectiveRoutineFilter,
          onChangeRoutineFilter: setRoutineFilter,
          projectOnlyRoutines,
          onToggleProjectOnly: () => setProjectOnlyRoutines(v => !v),
          selectedRoutineId,
          pinBusyId,
          addingStarterKey,
          onSelectRoutine: handleSelectRoutine,
          onSelectTask: handleSelectTask,
          onRunRoutine: r => setRunRoutineTarget({ routine: r, initialMode: 'chat' }),
          onQuickAddToBoard: r => void handleQuickAddRoutineToBoard(r),
          onCreateRoutine: openNewRoutineModal,
          onQuickCreateStarter: st => void handleQuickCreateStarter(st),
          onEditRoutine: r => setRoutineFormState({ mode: 'edit', routine: r }),
          onDuplicateRoutine: openDuplicateRoutine,
          onTogglePin: r => void handleTogglePinRoutine(r),
          onDeleteRoutine: r => setDeleteRoutineTarget(r),
          onClearFilters: () => {
            setSearch('')
            setRoutineFilter('all')
            setProjectOnlyRoutines(false)
          },
        }) : null),
      layout !== 'focus' && selectedTask && state && !specView ? h(tb.TaskDetailDrawer, {
        task: selectedTask,
        state,
        runtime,
        tasksById,
        capabilities,
        drawerMode,
        onChangeDrawerMode: setDrawerMode,
        activeSessionId: activeSessionByTask[selectedTask.id] ?? null,
        onSelectSessionId: sid => setActiveSessionByTask(prev => ({ ...prev, [selectedTask.id]: sid })),
        canEmbedChat,
        SessionProvider,
        renderSlot,
        onClose: () => store.selectTask(null),
        onSelectTask: handleSelectTask,
        onOpenSpecView: openSpecView,
        onPreviewImage: setLightbox,
        onOpenStartChat: openStartChat,
        onLinkSession: handleLinkSession,
        onOpenSession: handleOpenSession,
        backSessionId,
        backSessionTip,
        onTaskContextMenu: openTaskContextMenu,
        onDeleteTask: tk => setDeleteTaskTarget(tk),
        onSaveAsRoutine: openSaveTaskAsRoutine,
        detailActionsRef,
        onOpenShortcuts: () => setShortcutsOpen(true),
        detailKit,
        pushUndo,
        primaryAction: selectedPrimaryAction,
        primaryActionLabel: selectedPrimaryActionLabel,
        primaryBusy,
        onRunPrimary: () => void handleRunSelectedPrimaryAction(),
        onOpenCommandPalette: () => setCmdPaletteOpen(true),
        onCopyAgentContext: handleCopyAgentContext,
        showToast,
      }) : null,
      layout === 'routines' && !selectedTask && selectedRoutine && state && !specView ? h(tb.RoutineDetailDrawer, {
        routine: selectedRoutine,
        runtime,
        tasks: routineTasksMap.get(selectedRoutine.id)?.all ?? [],
        stageById,
        projectById,
        labelById,
        now: routinesNow,
        pinBusy: pinBusyId === selectedRoutine.id,
        onClose: () => setSelectedRoutineId(null),
        onRunRoutine: r => setRunRoutineTarget({ routine: r, initialMode: 'chat' }),
        onQuickAddToBoard: r => void handleQuickAddRoutineToBoard(r),
        onEditRoutine: r => setRoutineFormState({ mode: 'edit', routine: r }),
        onDuplicateRoutine: openDuplicateRoutine,
        onTogglePin: r => void handleTogglePinRoutine(r),
        onDeleteRoutine: r => setDeleteRoutineTarget(r),
        onSelectTask: handleSelectTask,
        onPreviewImage: setLightbox,
      }) : null)
    ),
  }
}
