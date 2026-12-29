import {
  Button,
  IconAlarmClockOutlineRegular,
  IconBranchOutlineRegular,
  IconChevronDownOutlineRegular,
  IconChevronLeftOutlineRegular,
  IconChevronRightOutlineRegular,
  IconClockOutlineRegular,
  IconCloseOutlineRegular,
  IconCompactOutlineRegular,
  IconCopyOutlineRegular,
  IconEditOutlineRegular,
  IconFullscreenOutlineRegular,
  IconLinkOutlineRegular,
  IconPlayOutlineRegular,
  IconPlusOutlineRegular,
  IconQuestionOutlineRegular,
  IconRefreshOutlineRegular,
  IconSearchOutlineRegular,
  IconSettingsOutlineRegular,
  IconSlidersTwoOutlineRegular,
  IconSparkleRegular,
  IconTrashOutlineRegular,
  IconWarningTriangleOutlineRegular,
  ImageLightbox,
  Input,
  Menu,
  Modal,
  RiskConfirmation,
  SegmentedTabs,
  ShortcutKeys,
  StateDot,
  Switch,
  Toast,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { PRIORITY_ORDER, React, ReactDOM, VALID_ROUTINE_SORTS, h } from './client.constants.js'
import {
  FilterChip,
  IconCompact,
  KeyHint,
  PriorityIcon,
  StageIcon,
  hasUnpublishedSpec,
  isComposingEvent,
  stageKeyOf,
  stagesForProject,
} from './client.helpers.js'
import { useBoardState } from './client.board-state.js'
import { useBoardViewModel } from './client.board-view-model.js'
import { useBoardActions } from './client.board-actions.js'
import { renderBoardBody } from './client.board-body.js'

export function registerBoardPage(tb) {
  function BoardPage(props) {
    const boardState = useBoardState(props, tb)

    const boardView = useBoardViewModel(boardState, tb)

    const boardActionsBag = useBoardActions(boardState, boardView, tb)

    const { mobileColsNode, bodyNode } = renderBoardBody(boardState, boardView, boardActionsBag, tb)

    const { store, t, tf, displayStageName, displayProjectName, wrapTip } = tb

    const {
      SessionProvider, activeDeskObj, activeSessionByTask, attentionCount, attentionOnly,
      availFilterStages, canEmbedChat, capabilities, cmdPaletteOpen, compact, cosDesks,
      ctxMenu, deleteRoutineTarget, deleteStageState, deleteTaskTarget, deskFilter,
      desktopToolsOpen, detailActionsRef, detailKit, dropAck, dropBusy, expandAllSubtasks,
      filterBarOpen, filteredRoutines, focusQueueMobileMode, focusedTaskId, forceCompleteBusy,
      groupBy, isMobileFocus, labelFilters, layout, lightbox, manageOpen, mobileToolsOpen,
      newProjectOpen, newTaskInitial, palette, pendingDrop, pendingForceComplete,
      pendingUnmetDepsStart, primaryBusy, priorityFilter, projectById, projectFilter,
      projectMatchesDesk, projectStagesCache, pushUndo, renderSlot, rootRef, routineFormState,
      routineSort, routineTasksMap, routinesById, runRoutineTarget, runtime, scopedProjects,
      search, searchRef, selectedRoutineId, selectedTaskId, setActiveSessionByTask,
      setAttentionOnly, setCmdPaletteOpen, setCollapsedParents, setCompact, setCtxMenu,
      setDeleteRoutineTarget, setDeleteStageState, setDeleteTaskTarget, setDeskFilter,
      setDesktopToolsOpen, setDrawerMode, setDropAck, setDropBusy, setExpandAllSubtasks,
      setExpandedParents, setFilterBarOpen, setFocusQueueMobileMode, setFocusedTaskId,
      setForceCompleteBusy, setGroupBy, setLabelFilters, setLayout, setLightbox,
      setManageOpen, setMobileToolsOpen, setNewProjectOpen, setNewTaskInitial, setPalette,
      setPendingDrop, setPendingForceComplete, setPendingUnmetDepsStart, setPriorityFilter,
      setProjectFilter, setRoutineFormState, setRoutineSort, setRunRoutineTarget, setSearch,
      setSelectedRoutineId, setShortcutsOpen, setShowClosed, setSortBy, setSpecRailPref,
      setSpecView, setStageFilters, setStageFormState, setStartChatReq, setSubGroupBy,
      setToast, setUnmetDepsStartBusy, shortcutsOpen, showClosed, showToast, snap, sortBy,
      specLeaveRef, specRailPref, specView, stageById, stageFilters, stageFormState,
      startChatReq, state, subGroupBy, tasksById, toast, unmetDepsStartBusy, waitingCount,
      waitingOnlyActive, waitingStageColor, waitingStageKeys,
    } = boardState

    const {
      collapseToDrawer, handleLinkSession, handleOpenSession, handleSelectRoutine,
      handleSelectTask, handleSpecDirtyChange, openNewRoutineModal, openSaveTaskAsRoutine,
      openStartChat, runMutate, visibleTasks,
    } = boardView

    const {
      BoardIcon, activeFilterCount, availFilterLabels, backSessionId, backSessionTip,
      ctxMenuModel, handleCopyAgentContext, handleRunCommandPaletteAction,
      handleRunSelectedPrimaryAction, openNewTaskForCol, openTaskContextMenu, paletteTask,
      publishSelected, publishTarget, routinesTabLabel, selectedPrimaryAction,
      selectedPrimaryActionLabel, selectedTask, setPublishTarget, specOpen, swimOptions,
    } = boardActionsBag

    const boardActions = h(React.Fragment, null,
      wrapTip(t('shortcutsHint'), h('button', {
        type: 'button', className: 'tbp-btn tbp-shortcuts', 'data-ghost': 'true', 'aria-label': t('shortcutsLabel'),
        onClick: () => setShortcutsOpen(true),
      }, h(IconQuestionOutlineRegular, { size: 14 }))),
      wrapTip(t('refresh'), h('button', {
        type: 'button', className: 'tbp-btn', 'aria-label': t('refresh'),
        disabled: snap?.loading,
        onClick: () => void store.refresh?.({ force: true }),
      }, h(IconRefreshOutlineRegular, { size: 14 }))),
      h(Button, {
        size: 'sm', variant: 'outline', disabled: !state,
        icon: h(IconSettingsOutlineRegular, { size: 13 }),
        onClick: () => setManageOpen(true),
      }, t('manage')))

    const showTools = !isMobileFocus || mobileToolsOpen

    const activeProjectObj = projectFilter === 'all' ? null : (scopedProjects.find(p => p.id === projectFilter) || null)

    const useProjectDropdown = isMobileFocus || scopedProjects.length > 2

    const projectPickerMenu = state ? h(tb.PortalMenu, {
      align: 'start',
      selectedId: projectFilter,
      items: [
        ...(isMobileFocus && (cosDesks.length > 1 || Boolean(activeDeskObj)) ? [
          { type: 'label', key: 'lbl-desk', label: t('openCoS') },
          { key: 'desk:all', label: t('allDesks'), onSelect: () => setDeskFilter('all') },
          ...cosDesks.map(d => ({
            key: `desk:${d.id}`,
            label: d.name,
            icon: h('span', { className: 'tbp-dot', style: { background: d.color || 'var(--tbp-ac)' } }),
            onSelect: () => {
              setDeskFilter(d.id)
              if (projectFilter !== 'all' && !projectMatchesDesk(projectFilter, d)) setProjectFilter('all')
            },
          })),
          { type: 'separator', key: 'sep-desk' },
        ] : []),
        ...(scopedProjects.length > 1 ? [{
          key: 'all',
          label: tf('allProjectsMenu', { n: scopedProjects.length }),
          onSelect: () => setProjectFilter('all'),
        }] : []),
        ...scopedProjects.map(p => ({
          key: p.id,
          label: `${displayProjectName(p.name)} · ${p.key}`,
          icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
          onSelect: () => setProjectFilter(p.id),
        })),
        { type: 'separator', key: 'sep-new-proj' },
        {
          key: '__new_project__',
          label: t('newProject'),
          icon: h(IconPlusOutlineRegular, { size: 13 }),
          onSelect: () => setNewProjectOpen(true),
        },
      ],
      trigger: ({ toggle }) => h('button', {
        type: 'button',
        className: 'tbp-proj-pill tbp-proj-menu-btn',
        'aria-pressed': Boolean(activeProjectObj || (isMobileFocus && activeDeskObj)),
        'aria-label': t('propProject'),
        onClick: toggle,
      },
      activeProjectObj
        ? h('span', { className: 'tbp-dot', style: { background: activeProjectObj.color } })
        : (isMobileFocus && activeDeskObj ? h('span', { className: 'tbp-dot', style: { background: activeDeskObj.color || 'var(--tbp-ac)' } }) : null),
      h('span', { className: 'tbp-proj-name' }, activeProjectObj
        ? displayProjectName(activeProjectObj.name)
        : (isMobileFocus && activeDeskObj ? activeDeskObj.name : tf('allProjectsMenu', { n: scopedProjects.length }))),
      h(IconChevronDownOutlineRegular, { size: 11 })),
    }) : null

    return h('div', { className: 'tbp-root', 'data-density': compact ? 'compact' : undefined, ref: rootRef },
      h('header', {
        className: 'tbp-top',
        hidden: specOpen,
        'aria-hidden': specOpen ? 'true' : undefined,
        'data-window-drag': '',
        'data-focus-work': layout === 'focus' && selectedTask && !focusQueueMobileMode ? true : undefined,
      },
        h('div', { className: 'tbp-row-head' },
          h('div', { className: 'tbp-brand' },
            tb.renderBack(null, backSessionId, backSessionTip, handleOpenSession, ''),
            h(BoardIcon, { size: 18 }),
            h('h1', { className: 'tbp-brand-title' }, t('boardTitle'))),
          state && !isMobileFocus ? h('div', { className: 'tbp-projects', role: 'group', 'aria-label': t('propProject') },
            (cosDesks.length > 1 || Boolean(activeDeskObj)) ? h(tb.PortalMenu, {
              align: 'start',
              selectedId: deskFilter,
              items: [
                { key: 'all', label: t('allDesks'), onSelect: () => setDeskFilter('all') },
                ...cosDesks.map(d => {
                  const scopeKey = d.scope === 'projects' ? 'deskScopeProjects' : (d.scope === 'standalone' ? 'deskScopeStandalone' : 'deskScopeAll')
                  const meta = [t(scopeKey), d.paused ? t('deskPaused') : '', d.alertCount > 0 ? `!${d.alertCount}` : (d.runningCount > 0 ? `${d.runningCount}` : '')].filter(Boolean).join(' · ')
                  return {
                    key: d.id,
                    label: meta ? `${d.name} (${meta})` : d.name,
                    icon: h('span', { className: 'tbp-dot', style: { background: d.color || 'var(--tbp-ac)' } }),
                    onSelect: () => {
                      setDeskFilter(d.id)
                      if (projectFilter !== 'all' && !projectMatchesDesk(projectFilter, d)) setProjectFilter('all')
                    },
                  }
                }),
              ],
              trigger: ({ toggle }) => h('button', {
                type: 'button',
                className: 'tbp-desk-pill',
                'data-cos-desk-filter': deskFilter,
                'aria-label': t('deskFilterLabel'),
                'aria-pressed': Boolean(activeDeskObj),
                onClick: toggle,
              },
              activeDeskObj
                ? h('span', { className: 'tbp-dot', style: { background: activeDeskObj.color || 'var(--tbp-ac)' } })
                : h(IconSparkleRegular, { size: 12 }),
              h('span', { className: 'tbp-proj-name' }, activeDeskObj ? activeDeskObj.name : t('allDesks')),
              h(IconChevronDownOutlineRegular, { size: 11 })),
            }) : null,
            useProjectDropdown
              ? projectPickerMenu
              : h(React.Fragment, null,
                scopedProjects.length > 1 ? h('button', {
                  type: 'button',
                  className: 'tbp-proj-pill',
                  'aria-pressed': projectFilter === 'all',
                  onClick: () => setProjectFilter('all'),
                }, t('allProjects')) : null,
                scopedProjects.map(p => wrapTip(p.cwd ? `${displayProjectName(p.name)} · ${p.cwd}` : displayProjectName(p.name), h('button', {
                  key: p.id,
                  type: 'button',
                  className: 'tbp-proj-pill',
                  'aria-pressed': projectFilter === p.id || (scopedProjects.length === 1 && projectFilter === 'all'),
                  onClick: () => setProjectFilter(p.id),
                },
                h('span', { className: 'tbp-dot', style: { background: p.color } }),
                h('span', { className: 'tbp-proj-name', title: displayProjectName(p.name) }, displayProjectName(p.name)),
                h('span', { className: 'tbp-proj-key' }, p.key)))),
                wrapTip(t('newProject'), h('button', {
                  type: 'button',
                  className: 'tbp-btn',
                  'data-ghost': 'true',
                  'aria-label': t('newProject'),
                  onClick: () => setNewProjectOpen(true),
                }, h(IconPlusOutlineRegular, { size: 14 }))))) : null,
          h('div', { className: 'tbp-head-right' },
            ((waitingCount > 0 || waitingOnlyActive) && waitingStageKeys.length > 0) ? h('button', {
              type: 'button',
              className: 'tbp-wait-pill',
              'aria-pressed': waitingOnlyActive && layout !== 'routines',
              'aria-label': tf('needsMePill', { n: waitingCount }),
              onClick: () => {
                if (layout === 'routines') {
                  setSelectedRoutineId(null)
                  setLayout('board')
                  setStageFilters(waitingStageKeys)
                } else {
                  setStageFilters(waitingOnlyActive ? [] : waitingStageKeys)
                }
              },
            }, h('span', { className: 'tbp-dot', style: { background: waitingStageColor } }), isMobileFocus ? tf('needsMeShort', { n: waitingCount }) : tf('needsMePill', { n: waitingCount })) : null,
            (!isMobileFocus && (attentionCount > 0 || attentionOnly)) ? h('button', {
              type: 'button',
              className: 'tbp-attn-pill',
              'aria-pressed': attentionOnly && layout !== 'routines',
              'aria-label': tf('needsAttention', { n: attentionCount }),
              onClick: () => {
                if (layout === 'routines') {
                  setSelectedRoutineId(null)
                  setLayout('board')
                  setAttentionOnly(true)
                } else {
                  setAttentionOnly(v => !v)
                }
              },
            }, h(StateDot, { state: 'warning', size: 8 }), tf('needsAttention', { n: attentionCount })) : null,
            isMobileFocus ? null : boardActions,
            (!isMobileFocus && typeof window !== 'undefined' && typeof window.__DSH_COS__?.openDesk === 'function')
              ? h(Button, {
                size: 'sm', variant: 'ghost',
                icon: h(IconSparkleRegular, { size: 13 }),
                onClick: () => window.__DSH_COS__.openDesk(
                  activeDeskObj
                    ? { deskId: activeDeskObj.id }
                    : { projectId: projectFilter !== 'all' ? projectFilter : undefined },
                ),
              }, activeDeskObj ? activeDeskObj.name : t('openCoS'))
              : null,
            h(Button, {
              size: 'sm', variant: 'primary', disabled: !state,
              icon: h(IconPlusOutlineRegular, { size: 13 }),
              onClick: () => (layout === 'routines' ? openNewRoutineModal(null) : openNewTaskForCol(null)),
            }, t(isMobileFocus ? 'newCompact' : (layout === 'routines' ? 'newRoutine' : 'newTask'))))),
        h('div', { className: 'tbp-row-tools' },
          h('div', { className: 'tbp-search-wrap' },
            h(Input, {
              ref: searchRef,
              type: 'search',
              className: 'tbp-search-input',
              icon: h(IconSearchOutlineRegular, { size: 14 }),
              value: search,
              placeholder: t(layout === 'routines' ? 'routineSearchPlaceholder' : 'searchPlaceholder'),
              'aria-label': t(layout === 'routines' ? 'routineSearchLabel' : 'searchLabel'),
              onChange: e => setSearch(e.target.value),
              onKeyDown: e => { if (e.key === 'Escape' && search && !isComposingEvent(e)) { e.stopPropagation(); setSearch('') } },
            }),
            h('span', { className: 'tbp-search-end' }, search
              ? h('button', {
                type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('clearSearch'),
                onClick: () => setSearch(''),
              }, h(IconCloseOutlineRegular, { size: 12 }))
              : h(KeyHint, { keys: ['/'] }))),
          isMobileFocus ? projectPickerMenu : null,
          isMobileFocus ? h('button', {
            type: 'button', className: 'tbp-btn tbp-mob-opts-btn', 'aria-expanded': mobileToolsOpen,
            'aria-controls': 'tbp-controls', 'aria-label': t('viewOptions'), onClick: () => setMobileToolsOpen(v => !v),
          },
          h(IconSlidersTwoOutlineRegular, { size: 14 }),
          (activeFilterCount + (attentionCount > 0 ? 1 : 0)) > 0 ? h('span', { className: 'tbp-badge-n' }, activeFilterCount || attentionCount) : null) : null,
          h('div', { id: 'tbp-controls', className: 'tbp-controls', hidden: !showTools },
            isMobileFocus && (attentionCount > 0 || attentionOnly) ? h('button', {
              type: 'button',
              className: 'tbp-attn-pill',
              'aria-pressed': attentionOnly && layout !== 'routines',
              'aria-label': tf('needsAttention', { n: attentionCount }),
              onClick: () => {
                if (layout === 'routines') {
                  setSelectedRoutineId(null)
                  setLayout('board')
                  setAttentionOnly(true)
                } else {
                  setAttentionOnly(v => !v)
                }
              },
            }, h(StateDot, { state: 'warning', size: 8 }), tf('needsAttentionShort', { n: attentionCount })) : null,
            isMobileFocus && typeof window !== 'undefined' && typeof window.__DSH_COS__?.openDesk === 'function'
              ? h(Button, {
                size: 'sm', variant: 'ghost',
                icon: h(IconSparkleRegular, { size: 13 }),
                onClick: () => window.__DSH_COS__.openDesk(
                  activeDeskObj
                    ? { deskId: activeDeskObj.id }
                    : { projectId: projectFilter !== 'all' ? projectFilter : undefined },
                ),
              }, activeDeskObj ? activeDeskObj.name : t('openCoS'))
              : null,
            isMobileFocus ? boardActions : null,
            state ? h('span', { className: 'tbp-count-pill' },
              layout === 'routines'
                ? (filteredRoutines.length === 1 ? t('routineCountOne') : tf('routinesCount', { n: filteredRoutines.length }))
                : tf('tasksCount', { n: visibleTasks.length })) : null,
            SegmentedTabs ? h(SegmentedTabs, {
              size: 'sm',
              label: t('layoutLabel'),
              value: layout,
              items: [
                { id: 'tbp-layout-board', panelId: 'tbp-main-view', value: 'board', label: t('layoutBoard') },
                { id: 'tbp-layout-list', panelId: 'tbp-main-view', value: 'list', label: t('layoutList') },
                { id: 'tbp-layout-focus', panelId: 'tbp-main-view', value: 'focus', label: t('layoutFocus') },
                { id: 'tbp-layout-routines', panelId: 'tbp-main-view', value: 'routines', label: routinesTabLabel },
              ],
              onChange: next => {
                setLayout(next)
                if (next === 'focus') setFocusQueueMobileMode(false)
                if (next !== 'routines') setSelectedRoutineId(null)
              },
            }) : null,
            !isMobileFocus && layout !== 'routines' ? h('button', {
              type: 'button',
              className: 'tbp-btn',
              'aria-expanded': desktopToolsOpen,
              'aria-pressed': desktopToolsOpen || groupBy !== 'stage' || subGroupBy !== 'none' || sortBy !== 'manual' || compact,
              onClick: () => setDesktopToolsOpen(v => !v),
            }, h(IconSlidersTwoOutlineRegular, { size: 13 }), t('viewOptions')) : null,
            layout === 'routines'
              ? h(tb.PortalMenu, {
                align: 'end',
                selectedId: routineSort,
                items: VALID_ROUTINE_SORTS.map(s => ({
                  key: s, label: t(`routineSort_${s}`), onSelect: () => setRoutineSort(s),
                })),
                trigger: ({ toggle }) => h('button', { type: 'button', className: 'tbp-btn', onClick: toggle },
                  `${t('sortBy')}: ${t(`routineSort_${routineSort}_short`)}`, h(IconChevronDownOutlineRegular, { size: 12 })),
              })
              : h(React.Fragment, null,
                (isMobileFocus || desktopToolsOpen) ? h(React.Fragment, null,
                  layout !== 'focus' ? h(tb.PortalMenu, {
                    align: 'end',
                    selectedId: groupBy,
                    items: ['stage', 'priority', 'project', 'label'].map(g => ({
                      key: g, label: t(`group_${g}`), onSelect: () => setGroupBy(g),
                    })),
                    trigger: ({ toggle }) => h('button', { type: 'button', className: 'tbp-btn', onClick: toggle },
                      `${t('groupBy')}: ${t(`group_${groupBy}`)}`, h(IconChevronDownOutlineRegular, { size: 12 })),
                  }) : null,
                  layout === 'board' ? h(tb.PortalMenu, {
                    align: 'end',
                    selectedId: subGroupBy,
                    items: swimOptions.map(s => ({
                      key: s, label: t(`swim_${s}`), onSelect: () => setSubGroupBy(s),
                    })),
                    trigger: ({ toggle }) => h('button', { type: 'button', className: 'tbp-btn', onClick: toggle },
                      t(`swim_${subGroupBy}`), h(IconChevronDownOutlineRegular, { size: 12 })),
                  }) : null,
                  h(tb.PortalMenu, {
                    align: 'end',
                    selectedId: sortBy,
                    items: ['manual', 'priority', 'due', 'updated'].map(s => ({
                      key: s, label: t(`sort_${s}`), onSelect: () => setSortBy(s),
                    })),
                    trigger: ({ toggle }) => h('button', { type: 'button', className: 'tbp-btn', onClick: toggle },
                      `${t('sortBy')}: ${t(`sort_${sortBy}`)}`, h(IconChevronDownOutlineRegular, { size: 12 })),
                  }),
                  wrapTip(t(compact ? 'comfortableMode' : 'compactMode'), h('button', {
                    type: 'button',
                    className: 'tbp-btn tbp-density-btn',
                    'aria-pressed': compact,
                    'aria-label': t('compactMode'),
                    onClick: () => setCompact(v => !v),
                  }, h(IconCompact, { size: 14 })))) : null,
                h('button', {
                  type: 'button',
                  className: 'tbp-btn',
                  'aria-pressed': filterBarOpen || activeFilterCount > 0,
                  onClick: () => setFilterBarOpen(v => !v),
                },
                h(IconSlidersTwoOutlineRegular, { size: 13 }),
                t('filters'),
                activeFilterCount > 0 ? h('span', { className: 'tbp-badge-n' }, activeFilterCount) : null)))),
        showTools && filterBarOpen && layout !== 'routines' ? h('div', { className: 'tbp-filters' },
          cosDesks.length > 1 ? h('div', { className: 'tbp-filter-group' },
            h('span', { className: 'tbp-filter-label' }, t('openCoS')),
            h(FilterChip, {
              active: deskFilter === 'all',
              onClick: () => setDeskFilter('all'),
            }, t('allDesks')),
            cosDesks.map(d => h(FilterChip, {
              key: d.id,
              active: deskFilter === d.id,
              onClick: () => setDeskFilter(cur => (cur === d.id ? 'all' : d.id)),
            }, h('span', { className: 'tbp-dot', style: { background: d.color || 'var(--tbp-ac)' } }), d.name))) : null,
          availFilterStages.length > 0 ? h('div', { className: 'tbp-filter-group' },
            h('span', { className: 'tbp-filter-label' }, t('filterStages')),
            h(FilterChip, {
              active: stageFilters.length === 0,
              onClick: () => setStageFilters([]),
            }, t('filterAll')),
            availFilterStages.map(st => {
              const sk = stageKeyOf(st)
              const active = stageFilters.includes(sk)
              return h(FilterChip, {
                key: sk,
                active,
                onClick: () => setStageFilters(prev => (active ? prev.filter(k => k !== sk) : [...prev, sk])),
              }, h(StageIcon, { category: st.category, color: st.color, size: 11 }), displayStageName(st.name))
            })) : null,
          h('div', { className: 'tbp-filter-group' },
            h('span', { className: 'tbp-filter-label' }, t('filterPriority')),
            h(FilterChip, {
              active: priorityFilter === 'all',
              onClick: () => setPriorityFilter('all'),
            }, t('filterAll')),
            PRIORITY_ORDER.map(p => h(FilterChip, {
              key: p,
              active: priorityFilter === p,
              onClick: () => setPriorityFilter(prev => (prev === p ? 'all' : p)),
            }, h(PriorityIcon, { priority: p, size: 11 }), t(`prio_${p}`)))),
          availFilterLabels.length > 0 ? h('div', { className: 'tbp-filter-group' },
            h('span', { className: 'tbp-filter-label' }, t('filterLabels')),
            availFilterLabels.map(lbl => {
              const active = labelFilters.includes(lbl.id)
              return h(FilterChip, {
                key: lbl.id,
                active,
                onClick: () => setLabelFilters(prev => (active ? prev.filter(id => id !== lbl.id) : [...prev, lbl.id])),
              }, h('span', { className: 'tbp-dot', style: { background: lbl.color } }), lbl.name)
            })) : null,
          h('div', { className: 'tbp-filter-end' },
            h('label', { className: 'tbp-switch-row' },
              h(Switch, {
                checked: expandAllSubtasks,
                onChange: next => {
                  setExpandAllSubtasks(next)
                  setExpandedParents(new Set())
                  setCollapsedParents(new Set())
                },
                label: t('expandSubtasks'),
              }),
              h('span', null, t('expandSubtasks'))),
            h('label', { className: 'tbp-switch-row' },
              h(Switch, { checked: showClosed, onChange: setShowClosed, label: t('showClosed') }),
              h('span', null, t('showClosed'))),
            (activeFilterCount > 0 || attentionOnly || search) ? h(Button, {
              size: 'sm', variant: 'ghost',
              onClick: () => {
                setDeskFilter('all')
                setStageFilters([])
                setPriorityFilter('all')
                setLabelFilters([])
                setAttentionOnly(false)
                setSearch('')
                setShowClosed(true)
              },
            }, t('clearFilters')) : null)) : null),
      mobileColsNode,
      bodyNode,
      selectedTask && state && specView ? h(tb.TaskSpecView, {
        task: selectedTask,
        state,
        runtime,
        tasksById,
        capabilities,
        initialEdit: specView.edit,
        editNonce: specView.nonce,
        chatTriggerNonce: specView.chatTriggerNonce ?? 0,
        activeSessionId: activeSessionByTask[selectedTask.id] ?? null,
        onSelectSessionId: sid => setActiveSessionByTask(prev => ({ ...prev, [selectedTask.id]: sid })),
        canEmbedChat,
        SessionProvider,
        renderSlot,
        specRailPref,
        onChangeSpecRailPref: setSpecRailPref,
        onCollapseToDrawer: collapseToDrawer,
        onCloseTask: () => { setSpecView(null); store.selectTask(null) },
        onSelectTask: handleSelectTask,
        onPreviewImage: setLightbox,
        onOpenStartChat: openStartChat,
        onLinkSession: handleLinkSession,
        onOpenSession: handleOpenSession,
        backSessionId,
        backSessionTip,
        onTaskContextMenu: openTaskContextMenu,
        onDeleteTask: tk => setDeleteTaskTarget(tk),
        onSaveAsRoutine: openSaveTaskAsRoutine,
        onDirtyChange: handleSpecDirtyChange,
        leaveRef: specLeaveRef,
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
      routineFormState && state ? h(tb.RoutineFormModal, {
        mode: routineFormState.mode,
        routine: routineFormState.routine ? (routinesById.get(routineFormState.routine.id) ?? routineFormState.routine) : null,
        initial: routineFormState.initial ?? null,
        heading: routineFormState.heading ?? null,
        state,
        capabilities,
        onClose: () => setRoutineFormState(null),
        onSaved: saved => {
          if (saved?.id && layout === 'routines') handleSelectRoutine(saved.id)
        },
        showToast,
      }) : null,
      runRoutineTarget && state ? h(tb.RunRoutineModal, {
        routine: routinesById.get(runRoutineTarget.routine.id) ?? runRoutineTarget.routine,
        initialMode: runRoutineTarget.initialMode ?? 'chat',
        state,
        capabilities,
        stageById,
        projectFilter,
        activeTasks: routineTasksMap.get(runRoutineTarget.routine.id)?.active ?? [],
        onClose: () => setRunRoutineTarget(null),
        onSelectTask: handleSelectTask,
        onLaunched: ({ mode: launchMode, taskId, sessionId }) => {
          if (!taskId) return
          setFocusedTaskId(taskId)
          if (launchMode === 'chat') {
            setSelectedRoutineId(null)
            if (sessionId) {
              setActiveSessionByTask(prev => ({ ...prev, [taskId]: sessionId }))
            }
          }
        },
        showToast,
      }) : null,
      deleteRoutineTarget && state ? h(tb.DeleteRoutineModal, {
        routine: routinesById.get(deleteRoutineTarget.id) ?? deleteRoutineTarget,
        onClose: () => setDeleteRoutineTarget(null),
        onDeleted: deletedId => {
          if (selectedRoutineId === deletedId) setSelectedRoutineId(null)
        },
        showToast,
      }) : null,
      newTaskInitial && state ? h(tb.NewTaskModal, {
        state,
        capabilities,
        initial: newTaskInitial,
        onClose: () => setNewTaskInitial(null),
        onCreated: id => { if (id) setFocusedTaskId(id) },
        onPreviewImage: setLightbox,
        showToast,
      }) : null,
      startChatReq && state ? h(tb.StartChatModal, {
        task: startChatReq.task,
        state,
        capabilities,
        stayOnBoard: Boolean(canEmbedChat && startChatReq.stayOnBoard),
        onStarted: res => {
          const newSid = res?.sessionId
          if (!newSid) return
          const tid = startChatReq.task.id
          setFocusedTaskId(tid)
          setActiveSessionByTask(prev => ({ ...prev, [tid]: newSid }))
          if (!canEmbedChat || !startChatReq.stayOnBoard) return
          store.selectTask(tid)
          if (specView) {
            setSpecView(prev => (prev ? { ...prev, chatTriggerNonce: (prev.chatTriggerNonce ?? 0) + 1 } : prev))
          } else if (layout === 'focus') {
            setFocusQueueMobileMode(false)
          } else {
            setDrawerMode(prev => (prev === 'split' ? 'split' : 'chat'))
          }
        },
        onClose: () => setStartChatReq(null),
        showToast,
      }) : null,
      newProjectOpen ? h(tb.NewProjectModal, {
        onClose: () => setNewProjectOpen(false),
        onCreated: id => { if (id) setProjectFilter(id) },
        showToast,
      }) : null,
      stageFormState && state ? h(tb.StageFormModal, {
        stage: stageFormState.stage,
        defaultProjectId: projectFilter === 'all' ? '' : projectFilter,
        projects: state.projects,
        onClose: () => setStageFormState(null),
        showToast,
      }) : null,
      deleteStageState && state ? h(tb.DeleteStageModal, {
        stage: deleteStageState,
        state,
        onClose: () => setDeleteStageState(null),
        showToast,
      }) : null,
      deleteTaskTarget && state ? h(tb.DeleteTaskModal, {
        task: tasksById.get(deleteTaskTarget.id) ?? deleteTaskTarget,
        state,
        onClose: () => setDeleteTaskTarget(null),
        onDeleted: deletedId => {
          if (selectedTaskId === deletedId || (selectedTaskId && !store.getSnapshot().state?.tasks?.some(tk => tk.id === selectedTaskId))) {
            setSpecView(null)
            store.selectTask(null)
          }
          if (focusedTaskId === deletedId) setFocusedTaskId(null)
        },
        showToast,
      }) : null,
      pendingDrop ? (pendingDrop.danger && RiskConfirmation
        ? h(RiskConfirmation, {
          open: true,
          title: pendingDrop.title,
          description: pendingDrop.description,
          acknowledgeLabel: t('ackConfirmDrop'),
          acknowledged: dropAck,
          onAcknowledgedChange: setDropAck,
          confirmLabel: pendingDrop.confirmLabel,
          cancelLabel: t('cancel'),
          closeLabel: t('cancel'),
          disabled: dropBusy,
          onCancel: () => { if (!dropBusy) { setDropAck(false); setPendingDrop(null) } },
          onConfirm: async () => {
            const target = pendingDrop
            if (!target || dropBusy) return
            setDropBusy(true)
            try {
              await runMutate(target.op)
            } finally {
              setDropBusy(false)
              setDropAck(false)
              setPendingDrop(null)
            }
          },
        })
        : h(Modal, {
          open: true,
          tone: 'warning',
          title: pendingDrop.title,
          description: pendingDrop.description,
          closeLabel: t('cancel'),
          className: 'tbp-modal tbp-modal-md',
          contentClassName: 'tbp-modal-content',
          onClose: () => { if (!dropBusy) setPendingDrop(null) },
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: dropBusy, 'data-modal-autofocus': true, onClick: () => setPendingDrop(null) }, t('cancel')),
            h(Button, {
              variant: 'primary',
              className: pendingDrop.danger ? 'tbp-danger-fill' : undefined,
              disabled: dropBusy,
              onClick: async () => {
                const target = pendingDrop
                if (!target || dropBusy) return
                setDropBusy(true)
                try {
                  await runMutate(target.op)
                } finally {
                  setDropBusy(false)
                  setPendingDrop(null)
                }
              },
            }, pendingDrop.confirmLabel)),
        })) : null,
      h(tb.ForceCompleteModal, {
        pending: pendingForceComplete,
        busy: forceCompleteBusy,
        onCancel: () => setPendingForceComplete(null),
        onConfirm: async () => {
          const target = pendingForceComplete
          if (!target || forceCompleteBusy) return
          setForceCompleteBusy(true)
          try {
            await runMutate({ ...target.op, forceComplete: true }, target.toastMsg)
          } finally {
            setForceCompleteBusy(false)
            setPendingForceComplete(null)
          }
        },
      }),
      h(tb.UnmetDepsConfirmModal, {
        pending: pendingUnmetDepsStart,
        busy: unmetDepsStartBusy,
        onCancel: () => setPendingUnmetDepsStart(null),
        onConfirm: async () => {
          const target = pendingUnmetDepsStart
          if (!target || unmetDepsStartBusy) return
          setUnmetDepsStartBusy(true)
          try {
            await runMutate({ ...target.op, _confirmUnmetDeps: true }, target.toastMsg)
          } finally {
            setUnmetDepsStartBusy(false)
            setPendingUnmetDepsStart(null)
          }
        },
      }),
      h(tb.DetailShortcutsModal, {
        open: shortcutsOpen,
        onClose: () => setShortcutsOpen(false),
      }),
      manageOpen && state ? h(tb.ManageModal, {
        state,
        initialScopeProjectId: projectFilter,
        onClose: () => setManageOpen(false),
        showToast,
      }) : null,
      palette && paletteTask && state ? h(tb.QuickPalette, {
        mode: palette.mode,
        task: paletteTask,
        state,
        tasksById,
        anchorPoint: palette.anchorPoint,
        returnFocus: () => palette.triggerEl ?? null,
        onClose: () => setPalette(null),
        onMutate: runMutate,
        showToast,
      }) : null,
      ctxMenu && ctxMenuModel ? h(Menu, {
        key: `ctx-${ctxMenu.id}`,
        open: true,
        anchor: null,
        portal: true,
        dense: true,
        autoFocus: true,
        contextual: true,
        anchorPoint: { x: ctxMenu.x, y: ctxMenu.y },
        submenuBackLabel: t('menuBack'),
        returnFocus: () => ctxMenu.triggerEl,
        items: ctxMenuModel.items,
        onClose: () => setCtxMenu(null),
        onSelect: id => {
          setCtxMenu(null)
          ctxMenuModel.handlers.get(id)?.()
        },
      }) : null,
      publishTarget ? h(Modal, {
        open: true,
        title: tf('syncSpecModalTitle', { rev: publishTarget.specRev }),
        description: t('missingBaseline'),
        closeLabel: t('cancel'),
        onClose: () => setPublishTarget(null),
        footer: h(React.Fragment, null,
          h(Button, { variant: 'outline', onClick: () => setPublishTarget(null) }, t('cancel')),
          h(Button, {
            variant: 'primary',
            onClick: () => {
              setPublishTarget(null)
              void publishSelected(publishTarget)
            },
          }, tf('syncSpecModalConfirm', { rev: publishTarget.specRev }))),
      }, tb.taskLabel(tb.taskDisplay(state, publishTarget))) : null,
      cmdPaletteOpen && selectedTask && state && detailKit?.TaskCommandPalette ? h(detailKit.TaskCommandPalette, {
        open: true,
        onClose: () => setCmdPaletteOpen(false),
        task: selectedTask,
        identifier: `${(projectById.get(selectedTask.projectId) ?? state.projects[0])?.key ?? 'TASK'}-${selectedTask.number}`,
        projectStages: projectStagesCache.get(selectedTask.projectId) ?? stagesForProject(state, selectedTask.projectId),
        currentStage: stageById.get(selectedTask.statusId) ?? null,
        primaryAction: selectedPrimaryAction,
        primaryActionLabel: selectedPrimaryActionLabel,
        hasUnpublishedSpec: hasUnpublishedSpec(state, selectedTask),
        canCoS: typeof window !== 'undefined' && typeof window.__DSH_COS__?.handTaskToCoS === 'function',
        isSpecView: Boolean(specView),
        hasSessions: selectedTask.sessionIds.length > 0,
        t,
        tf,
        displayStageName,
        onRunCommand: handleRunCommandPaletteAction,
        Modal,
        ShortcutKeys,
        StageIcon,
        PriorityIcon,
        IconSearchOutlineRegular,
        IconPlayOutlineRegular,
        IconRefreshOutlineRegular,
        IconCopyOutlineRegular,
        IconLinkOutlineRegular,
        IconEditOutlineRegular,
        IconPlusOutlineRegular,
        IconClockOutlineRegular,
        IconSparkleRegular,
        IconTrashOutlineRegular,
        IconAlarmClockOutlineRegular,
        IconBranchOutlineRegular,
        IconSlidersTwoOutlineRegular,
        IconFullscreenOutlineRegular,
        IconCompactOutlineRegular,
      }) : null,
      lightbox && detailKit?.EvidenceLightbox && ImageLightbox
        ? h(detailKit.EvidenceLightbox, {
          lightbox,
          onChangeIndex: nextIdx => setLightbox(prev => (prev ? { ...prev, index: nextIdx } : null)),
          onClose: () => setLightbox(null),
          labels: { dialog: t('specLightboxDialog'), close: t('specLightboxClose') },
          t,
          ReactDOM,
          ImageLightbox,
          IconChevronLeftOutlineRegular,
          IconChevronRightOutlineRegular,
        })
        : (lightbox && ImageLightbox ? h(ImageLightbox, {
          src: lightbox.src,
          alt: lightbox.alt || '',
          labels: { dialog: t('specLightboxDialog'), close: t('specLightboxClose') },
          onClose: () => setLightbox(null),
        }) : null),
      toast && Toast ? h(Toast, {
        key: `tbp-toast-${toast.id}`,
        text: toast.text,
        tone: toast.tone === 'error' ? undefined : 'success',
        icon: toast.tone === 'error' ? h(IconWarningTriangleOutlineRegular, { size: 16 }) : undefined,
        holdMs: toast.holdMs,
        actions: toast.actions,
        onDone: () => setToast(null),
      }) : null
    )
  }
  Object.assign(tb, { BoardPage })
}
