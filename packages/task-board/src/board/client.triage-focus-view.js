import {
  IconChecklistOutlineRegular,
  IconChevronDownOutlineRegular,
  IconChevronLeftOutlineRegular,
  IconChevronRightOutlineRegular,
  IconClockOutlineRegular,
  IconCloseOutlineRegular,
  IconFlatListOutlineRegular,
  IconLinkOutlineRegular,
  IconNewChatOutlineRegular,
  IconSlidersTwoOutlineRegular,
  IconTrashOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { PRIORITY_ORDER, React, VIEW_LIMITS, h, useVirtualizer } from './client.constants.js'
import {
  IconCheck,
  PriorityIcon,
  StageIcon,
  dueTone,
  getTaskRuntime,
  isClosedCategory,
  useMediaQuery,
} from './client.helpers.js'

export function registerTriageFocusView(tb) {
  const { t, tf, displayStageName, wrapTip } = tb

  function TriageFocusView({
    tasks,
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
    onToggleParentExpand,
    onToggleSubtask,
    onDeleteSubtask,
    projectStagesCache,
    projectFilter,
    hasActiveFacet = false,
    activeSessionId,
    onSelectSessionId,
    detailsOpen,
    onToggleDetails,
    mobileQueueMode,
    onSetMobileQueueMode,
    canEmbedChat,
    SessionProvider,
    renderSlot,
    onSelectTask,
    onChangeStage,
    onChangePriority,
    onOpenSpecView,
    onPreviewImage,
    onOpenStartChat,
    onLinkSession,
    onOpenSession,
    onTaskContextMenu,
    onDeleteTask,
    detailActionsRef,
    showToast,
  }) {
    const isWide = useMediaQuery('(min-width: 1240px)', false)
    const [confirmDelSubId, setConfirmDelSubId] = React.useState(null)
    const [closedOpen, setClosedOpen] = React.useState(false)
    const [closedLimit, setClosedLimit] = React.useState(VIEW_LIMITS.focus.closed)

    React.useEffect(() => {
      setClosedLimit(VIEW_LIMITS.focus.closed)
    }, [projectFilter])

    const selectedProject = selectedTask ? projectById.get(selectedTask.projectId) : null
    const selectedIdent = selectedTask ? `${selectedProject?.key ?? 'TASK'}-${selectedTask.number}` : ''
    const selectedStage = selectedTask ? stageById.get(selectedTask.statusId) : null
    const selectedStages = selectedTask ? (projectStagesCache.get(selectedTask.projectId) ?? []) : []
    const completedStage = selectedStages.find(s => s.category === 'completed') ?? null
    const showMarkDone = Boolean(selectedTask && selectedStage?.category !== 'completed')
    const selectedSubCounts = selectedTask ? (subtasksCount.get(selectedTask.id) ?? { total: 0, done: 0 }) : { total: 0, done: 0 }

    const mobileCls = selectedTask && !mobileQueueMode ? ' is-mobile-work' : ' is-mobile-queue'

    const { openTasks, closedTasks } = React.useMemo(() => {
      const open = []
      const closed = []
      for (const tk of tasks) {
        const st = stageById.get(tk.statusId)
        if (st && isClosedCategory(st.category)) closed.push(tk)
        else open.push(tk)
      }
      return { openTasks: open, closedTasks: closed }
    }, [tasks, stageById])

    const selectedClosedIdx = React.useMemo(() => {
      if (!selectedTask || closedTasks.length === 0) return -1
      let root = selectedTask
      const seen = new Set([root.id])
      while (root.parentTaskId && tasksById.has(root.parentTaskId) && !seen.has(root.parentTaskId)) {
        seen.add(root.parentTaskId)
        root = tasksById.get(root.parentTaskId)
      }
      return closedTasks.findIndex(tk => tk.id === root.id)
    }, [selectedTask, tasksById, closedTasks])

    React.useEffect(() => {
      if (selectedClosedIdx >= 0) setClosedOpen(true)
    }, [selectedTask?.id, selectedClosedIdx])

    const showClosedList = closedOpen || hasActiveFacet
    const effClosedLimit = hasActiveFacet
      ? closedTasks.length
      : (closedLimit === Infinity ? closedTasks.length : Math.max(closedLimit, selectedClosedIdx >= 0 ? selectedClosedIdx + 1 : 0))
    const shownClosedTasks = closedTasks.length > effClosedLimit ? closedTasks.slice(0, effClosedLimit) : closedTasks
    const hiddenClosedCount = Math.max(0, closedTasks.length - shownClosedTasks.length)
    const nextClosedStep = Math.min(hiddenClosedCount, VIEW_LIMITS.focus.step)
    const closedExpanded = !hasActiveFacet && closedLimit > VIEW_LIMITS.focus.closed && closedTasks.length > VIEW_LIMITS.focus.closed

    const renderFocusItem = tk => {
      const st = stageById.get(tk.statusId)
      const proj = projectById.get(tk.projectId)
      const rt = getTaskRuntime(tk, runtime)
      const subCounts = subtasksCount.get(tk.id) ?? { total: 0, done: 0 }
      const childSubs = subtasksByParent?.get(tk.id) ?? []
      const hasSubs = childSubs.length > 0
      const subExpanded = hasSubs && Boolean(isParentExpanded?.(tk.id))
      const dTone = dueTone(tk.dueAt, st ? isClosedCategory(st.category) : false)
      const selected = selectedTask?.id === tk.id
      const focused = focusedTaskId === tk.id
      const linksCount = Array.isArray(tk.links) ? tk.links.length : 0
      const hasMeta = projectFilter === 'all' || hasSubs || tk.sessionIds.length > 0 || linksCount > 0 || Boolean(tk.dueAt)
      return h('div', { key: tk.id, className: 'tbp-focus-group' },
        h('div', {
          'data-task-id': tk.id,
          className: `tbp-focus-item${selected ? ' is-selected' : ''}${focused ? ' is-focused' : ''}`,
          'aria-current': selected ? 'true' : undefined,
          onClick: () => {
            onSelectTask(tk.id)
            onSetMobileQueueMode(false)
          },
          onContextMenu: onTaskContextMenu ? e => onTaskContextMenu(e, tk) : undefined,
        },
        h('div', { className: 'tbp-focus-item-top' },
          h(StageIcon, { category: st?.category ?? 'unstarted', color: st?.color, size: 13 }),
          h('span', { className: 'tbp-card-id' }, `${proj?.key ?? 'TASK'}-${tk.number}`),
          h(tb.RuntimeBadge, { rt }),
          h('span', { className: 'tbp-focus-item-top-end' },
            h(PriorityIcon, { priority: tk.priority, size: 12 }))),
        h('button', {
          type: 'button',
          className: 'tbp-focus-item-title-btn',
          title: tk.title,
          onClick: e => {
            e.stopPropagation()
            onSelectTask(tk.id)
            onSetMobileQueueMode(false)
          },
        }, tk.title),
        hasMeta ? h('div', { className: 'tbp-focus-item-meta' },
          projectFilter === 'all' && proj ? h('span', { className: 'tbp-meta-item' },
            h('span', { className: 'tbp-dot', style: { background: proj.color } }),
            proj.key) : null,
          hasSubs ? h('button', {
            type: 'button',
            className: 'tbp-sub-toggle',
            'data-tone': subCounts.total > 0 && subCounts.done === subCounts.total ? 'ok' : undefined,
            'aria-expanded': subExpanded,
            'aria-label': `${t(subExpanded ? 'collapseSubtasksTip' : 'expandSubtasksTip')} (${subCounts.total > 0 ? `${subCounts.done}/${subCounts.total}` : childSubs.length})`,
            onClick: e => {
              e.stopPropagation()
              onToggleParentExpand?.(tk.id)
            },
          },
          h(subExpanded ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 11 }),
          h(IconChecklistOutlineRegular, { size: 11 }),
          subCounts.total > 0 ? `${subCounts.done}/${subCounts.total}` : String(childSubs.length)) : null,
          tk.sessionIds.length > 0 ? h('span', { className: 'tbp-meta-item' },
            h(IconNewChatOutlineRegular, { size: 11 }), tk.sessionIds.length) : null,
          linksCount > 0 ? h('span', { className: 'tbp-meta-item' },
            h(IconLinkOutlineRegular, { size: 11 }), linksCount) : null,
          tk.dueAt ? h('span', {
            className: 'tbp-meta-item',
            'data-tone': dTone ?? undefined,
          }, h(IconClockOutlineRegular, { size: 11 }), tk.dueAt) : null) : null),
        subExpanded ? h('div', { className: 'tbp-focus-subs' },
          childSubs.map(sub => {
            const subSt = stageById.get(sub.statusId)
            const subDone = subSt?.category === 'completed'
            const subCancelled = subSt?.category === 'cancelled'
            const subProj = projectById.get(sub.projectId) ?? proj
            const subIdent = `${subProj?.key ?? 'TASK'}-${sub.number}`
            const subSelected = selectedTask?.id === sub.id
            const subNested = (subtasksByParent?.get(sub.id)?.length ?? 0) > 0
            const isConfirmDel = confirmDelSubId === sub.id
            return h('div', {
              key: sub.id,
              'data-task-id': sub.id,
              className: `tbp-card-sub-row tbp-focus-sub-row${subSelected ? ' is-selected' : ''}${subCancelled ? ' is-cancelled' : ''}`,
              onContextMenu: onTaskContextMenu ? e => onTaskContextMenu(e, sub) : undefined,
            },
            h('span', { className: 'tbp-card-sub-chk', onClick: e => e.stopPropagation() },
              tb.subtaskCheckbox(sub, projectStagesCache.get(sub.projectId) ?? [], subDone, onToggleSubtask)),
            h('span', { className: 'tbp-card-sub-id' }, subIdent),
            h('button', {
              type: 'button',
              className: `tbp-card-sub-title${subDone || subCancelled ? ' is-done' : ''}`,
              title: sub.title,
              onClick: () => {
                onSelectTask(sub.id)
                onSetMobileQueueMode(false)
              },
            }, sub.title),
            isConfirmDel ? h('div', { className: 'tbp-sub-del-confirm' },
              h('button', {
                type: 'button',
                className: 'tbp-sub-del-yes',
                onClick: () => {
                  setConfirmDelSubId(null)
                  onDeleteSubtask?.(sub, { direct: true })
                },
              }, t('delete')),
              h('button', {
                type: 'button',
                className: 'tbp-sub-del-no',
                'aria-label': t('cancel'),
                onClick: () => setConfirmDelSubId(null),
              }, h(IconCloseOutlineRegular, { size: 11 })))
              : wrapTip(t('deleteSubtask'), h('button', {
                type: 'button',
                className: 'tbp-sub-del-btn',
                'aria-label': `${t('deleteSubtask')}: ${subIdent}`,
                onClick: () => {
                  if (subNested) onDeleteSubtask?.(sub, { modal: true })
                  else setConfirmDelSubId(sub.id)
                },
              }, h(IconTrashOutlineRegular, { size: 11 })), 'top'))
          })) : null)
    }

    const closedSectionNode = closedTasks.length > 0 ? h(React.Fragment, null,
      h('button', {
        type: 'button',
        className: 'tbp-focus-closed-toggle',
        'aria-expanded': showClosedList,
        onClick: () => setClosedOpen(v => !v),
      },
      h(showClosedList ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 12 }),
      h('span', null, tf('focusClosedGroup', { n: closedTasks.length }))),
      showClosedList ? h(React.Fragment, null,
        shownClosedTasks.map(renderFocusItem),
        (hiddenClosedCount > 0 || closedExpanded) ? h('div', { className: 'tbp-more-bar' },
          hiddenClosedCount > 0 ? h('button', {
            type: 'button',
            className: 'tbp-more-btn',
            onClick: () => setClosedLimit(prev => (prev === Infinity ? Infinity : prev + VIEW_LIMITS.focus.step)),
          }, tf('showMoreTasks', { n: nextClosedStep })) : null,
          hiddenClosedCount > nextClosedStep ? h('button', {
            type: 'button',
            className: 'tbp-more-btn is-muted',
            onClick: () => setClosedLimit(Infinity),
          }, tf('showAllTasks', { n: closedTasks.length })) : null,
          closedExpanded ? h('button', {
            type: 'button',
            className: 'tbp-more-btn is-muted',
            onClick: () => setClosedLimit(VIEW_LIMITS.focus.closed),
          }, t('showLessTasks')) : null) : null) : null) : null

    const railNode = tasks.length === 0
      ? h('aside', { className: 'tbp-focus-rail', 'aria-label': t('layoutFocus') },
        h('div', { className: 'tbp-empty-state', style: { padding: '40px 16px' } },
          h(IconFlatListOutlineRegular, { size: 22 }),
          h('p', { style: { fontWeight: 500, color: 'var(--tbp-t2)' } }, t('focusEmptyTitle')),
          h('p', { style: { fontSize: 12 } }, t('focusEmptyHint'))))
      : (useVirtualizer && openTasks.length > tb.VIRTUAL_FOCUS_THRESHOLD
        ? h(tb.VirtualFocusRail, {
          items: openTasks,
          ariaLabel: t('layoutFocus'),
          renderItem: tk => renderFocusItem(tk),
          footer: closedSectionNode,
        })
        : h('aside', { className: 'tbp-focus-rail', 'aria-label': t('layoutFocus') },
          openTasks.length === 0 && closedTasks.length > 0
            ? h('div', { className: 'tbp-focus-clear-note' }, t('focusActiveClear'))
            : openTasks.map(renderFocusItem),
          closedSectionNode))

    return h('div', { className: `tbp-focus${mobileCls}` },
      railNode,
      h('section', { className: 'tbp-focus-work', 'aria-label': selectedIdent || t('layoutFocus') },
        !selectedTask
          ? h('div', { className: 'tbp-empty-state', style: { flex: 1 } },
            h('p', null, t('focusPickTask')))
          : h(React.Fragment, null,
            h('div', { className: 'tbp-focus-bar' },
              h('button', {
                type: 'button',
                className: 'tbp-btn tbp-focus-back',
                onClick: () => onSetMobileQueueMode(true),
              }, h(IconChevronLeftOutlineRegular, { size: 13 }), t('backToQueue')),
              h('div', { className: 'tbp-focus-head-info' },
                h('span', { className: 'tbp-card-id' }, selectedIdent),
                h('span', { className: 'tbp-focus-title', title: selectedTask.title }, selectedTask.title)),
              h('div', { className: 'tbp-focus-acts' },
                h(tb.PortalMenu, {
                  align: 'end',
                  selectedId: selectedTask.statusId,
                  items: selectedStages.map(st => ({
                    key: st.id,
                    label: displayStageName(st.name),
                    icon: h(StageIcon, { category: st.category, color: st.color, size: 13 }),
                    onSelect: () => onChangeStage(selectedTask, st.id),
                  })),
                  trigger: ({ toggle }) => h('button', {
                    type: 'button',
                    className: 'tbp-btn',
                    'aria-label': t('propStage'),
                    onClick: toggle,
                  },
                  h(StageIcon, { category: selectedStage?.category ?? 'unstarted', color: selectedStage?.color, size: 13 }),
                  h('span', null, selectedStage ? displayStageName(selectedStage.name) : t('propStage')),
                  h(IconChevronDownOutlineRegular, { size: 12 })),
                }),
                h(tb.PortalMenu, {
                  align: 'end',
                  selectedId: selectedTask.priority,
                  items: PRIORITY_ORDER.map(p => ({
                    key: p,
                    label: t(`prio_${p}`),
                    icon: h(PriorityIcon, { priority: p, size: 12 }),
                    onSelect: () => onChangePriority(selectedTask, p),
                  })),
                  trigger: ({ toggle }) => h('button', {
                    type: 'button',
                    className: 'tbp-btn',
                    'aria-label': t('propPriority'),
                    onClick: toggle,
                  },
                  h(PriorityIcon, { priority: selectedTask.priority, size: 12 }),
                  h('span', null, t(`prio_${selectedTask.priority}`)),
                  h(IconChevronDownOutlineRegular, { size: 12 })),
                }),
                showMarkDone ? h('button', {
                  type: 'button',
                  className: 'tbp-btn',
                  disabled: !completedStage,
                  title: completedStage ? undefined : t('configureCompletedStage'),
                  onClick: () => {
                    if (completedStage) onChangeStage(selectedTask, completedStage.id, t('markedDone'))
                  },
                }, h(IconCheck, { size: 13 }), t('markDone')) : null,
                selectedSubCounts.total > 0 ? h('button', {
                  type: 'button',
                  className: 'tbp-btn',
                  'aria-pressed': detailsOpen,
                  onClick: onToggleDetails,
                }, h(IconChecklistOutlineRegular, { size: 13 }), `${selectedSubCounts.done}/${selectedSubCounts.total}`) : null,
                h('button', {
                  type: 'button',
                  className: 'tbp-btn',
                  'aria-pressed': detailsOpen,
                  onClick: onToggleDetails,
                }, h(IconSlidersTwoOutlineRegular, { size: 13 }), t('toggleDetails')))),
            h('div', { className: 'tbp-focus-main' },
              detailsOpen && isWide && canEmbedChat
                ? (() => {
                  const focusChat = h(tb.EmbeddedSessionPane, {
                    task: selectedTask,
                    sessionId: activeSessionId,
                    onSelectSessionId,
                    runtime,
                    projectCwd: selectedProject?.cwd ?? '',
                    SessionProvider,
                    renderSlot,
                    onOpenSession,
                    onOpenStartChat,
                    onLinkSession,
                  })
                  const renderFocusDetails = cls => h(tb.TaskDetailsBody, {
                    task: selectedTask,
                    state,
                    runtime,
                    tasksById,
                    capabilities,
                    detailActionsRef,
                    showInlineSaveBadge: true,
                    onOpenSpecView,
                    onPreviewImage,
                    canEmbedChat,
                    activeSessionId,
                    onSelectSessionId,
                    onFocusEmbeddedSession: sid => {
                      onSelectSessionId?.(sid)
                      if (!isWide) onToggleDetails()
                    },
                    onSelectTask: id => {
                      onSelectTask(id)
                      onSetMobileQueueMode(false)
                    },
                    onOpenStartChat,
                    onOpenSession,
                    onTaskContextMenu,
                    onDeleteTask,
                    showToast,
                    className: cls,
                  })
                  return h(tb.TaskDockSplit, {
                    leftKind: 'chat',
                    leftTitle: t('dockTabChat'),
                    leftIcon: h(IconNewChatOutlineRegular, { size: 12 }),
                    rightKind: 'details',
                    rightTitle: t('dockTabDetails'),
                    rightIcon: h(IconSlidersTwoOutlineRegular, { size: 12 }),
                    renderLeft: () => h('div', { className: 'tbp-dock-pane' }, focusChat),
                    renderRight: () => h('div', { className: 'tbp-dock-pane' }, renderFocusDetails('tbp-focus-details-full')),
                    fallback: h(React.Fragment, null, focusChat, renderFocusDetails('tbp-focus-details-side')),
                  })
                })()
                : h(React.Fragment, null,
                  (!detailsOpen || isWide) ? h(tb.EmbeddedSessionPane, {
                    task: selectedTask,
                    sessionId: activeSessionId,
                    onSelectSessionId,
                    runtime,
                    projectCwd: selectedProject?.cwd ?? '',
                    SessionProvider,
                    renderSlot,
                    onOpenSession,
                    onOpenStartChat,
                    onLinkSession,
                  }) : null,
                  detailsOpen ? h(tb.TaskDetailsBody, {
                    task: selectedTask,
                    state,
                    runtime,
                    tasksById,
                    capabilities,
                    detailActionsRef,
                    showInlineSaveBadge: true,
                    onOpenSpecView,
                    onPreviewImage,
                    canEmbedChat,
                    activeSessionId,
                    onSelectSessionId,
                    onFocusEmbeddedSession: sid => {
                      onSelectSessionId?.(sid)
                      if (!isWide) onToggleDetails()
                    },
                    onSelectTask: id => {
                      onSelectTask(id)
                      onSetMobileQueueMode(false)
                    },
                    onOpenStartChat,
                    onOpenSession,
                    onTaskContextMenu,
                    onDeleteTask,
                    showToast,
                    className: isWide ? 'tbp-focus-details-side' : 'tbp-focus-details-full',
                  }) : null)))))
  }

  Object.assign(tb, {
    TriageFocusView,
  })
}
