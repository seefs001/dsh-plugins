import {
  Button,
  Checkbox,
  HoverCard,
  IconBranchOutlineRegular,
  IconChecklistOutlineRegular,
  IconChevronDownOutlineRegular,
  IconChevronRightOutlineRegular,
  IconChevronUpOutlineRegular,
  IconClockOutlineRegular,
  IconCloseOutlineRegular,
  IconEllipsisOutlineRegular,
  IconLinkOutlineRegular,
  IconNewChatOutlineRegular,
  IconPlayOutlineRegular,
  IconSlidersTwoOutlineRegular,
  IconSparkleRegular,
  IconTrashOutlineRegular,
  IconWarningTriangleOutlineRegular,
  Input,
  Modal,
  SegmentedTabs,
  StateDot,
  Switch,
  Tag,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  EMPTY_ARR,
  EMPTY_SUBCOUNTS,
  PRIORITY_ORDER,
  React,
  ReactDOM,
  dockkitMod,
  h,
  isErrorRuntime,
  memo,
  useVirtualizer,
} from './client.constants.js'
import {
  IconImageGlyph,
  KeyHint,
  PriorityIcon,
  StageIcon,
  completionTarget,
  dueTone,
  extractTaskAssetUrls,
  getTaskDependenciesInfo,
  isClosedCategory,
  isComposingEvent,
} from './client.helpers.js'

export function registerBoardCardsAndLaunch(tb) {
  const { ctx, store, t, tf, activeLang, displayStageName, wrapTip } = tb

  const dotStateOf = rt => {
    if (!rt) return 'idle'
    if (typeof rt === 'string') return rt === 'needs_attention' ? 'warning' : rt === 'running' ? 'ongoing' : rt === 'ready' ? 'done' : 'idle'
    if (isErrorRuntime(rt)) return 'error'
    return rt.state === 'needs_attention' ? 'warning' : rt.state === 'running' ? 'ongoing' : rt.state === 'ready' ? 'done' : 'idle'
  }

  function RuntimeBadge({ rt, onClick }) {
    if (!rt || rt.state === 'idle') return null
    const isErr = isErrorRuntime(rt)
    const dotState = dotStateOf(rt)
    const rtAttr = isErr ? 'error' : rt.state
    const reasonKey = rt.state === 'needs_attention' && rt.reason ? `reason_${rt.reason}` : `rt_${rt.state}`
    const reasonLabel = t(reasonKey)
    const tip = [reasonLabel, rt.detail].filter(Boolean).join(' · ')
    const clickable = typeof onClick === 'function'
    const pill = clickable
      ? h('button', {
        type: 'button',
        className: 'tbp-rt-pill is-clickable',
        'data-rt': rtAttr,
        'aria-label': `${reasonLabel} · ${t('openChat')}`,
        onClick: e => {
          e.stopPropagation()
          onClick(e)
        },
      },
      h(StateDot, { state: dotState, size: dotState === 'ongoing' ? undefined : 8 }),
      h('span', null, reasonLabel))
      : h('span', { className: 'tbp-rt-pill', 'data-rt': rtAttr },
        h(StateDot, { state: dotState, size: dotState === 'ongoing' ? undefined : 8 }),
        h('span', null, reasonLabel))
    return wrapTip(tip, pill, 'top')
  }

  const VIRTUAL_COL_THRESHOLD = 24

  const VIRTUAL_LIST_THRESHOLD = 30

  const VIRTUAL_FOCUS_THRESHOLD = 30

  const VIRTUAL_ROUTINE_THRESHOLD = 24

  function stripMdSnippet(text, maxLen = 220) {
    if (!text) return ''
    const cleaned = String(text)
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/`([^`]+)`/g, '$1')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/^[#>*\-\d.\s]+/gm, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (cleaned.length <= maxLen) return cleaned
    return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`
  }

  function VirtualColumnBody({ items, renderItem, isAppendTarget, footer }) {
    const scrollRef = React.useRef(null)
    const virtualizer = useVirtualizer({
      count: items.length,
      getScrollElement: () => scrollRef.current,
      estimateSize: () => 98,
      overscan: 6,
      gap: 6,
    })
    const vItems = virtualizer.getVirtualItems()
    return h('div', {
      ref: scrollRef,
      className: 'tbp-col-body tbp-vcol-scroll',
      'data-drop': isAppendTarget ? 'append' : undefined,
    },
    h('div', { className: 'tbp-vstage', style: { height: `${virtualizer.getTotalSize()}px` } },
      vItems.map(vRow => {
        const item = items[vRow.index]
        if (!item) return null
        return h('div', {
          key: vRow.key,
          'data-index': vRow.index,
          ref: virtualizer.measureElement,
          className: 'tbp-vitem',
          style: { transform: `translateY(${vRow.start}px)` },
        }, renderItem(item, vRow.index))
      })),
    footer ?? null)
  }

  function VirtualListGroupRows({ items, renderRow }) {
    const scrollRef = React.useRef(null)
    const virtualizer = useVirtualizer({
      count: items.length,
      getScrollElement: () => scrollRef.current,
      estimateSize: () => 42,
      overscan: 10,
    })
    const vItems = virtualizer.getVirtualItems()
    return h('div', { ref: scrollRef, className: 'tbp-vlist-scroll' },
      h('div', { className: 'tbp-vstage', style: { height: `${virtualizer.getTotalSize()}px` } },
        vItems.map(vRow => {
          const item = items[vRow.index]
          if (!item) return null
          return h('div', {
            key: vRow.key,
            'data-index': vRow.index,
            ref: virtualizer.measureElement,
            className: `tbp-vitem${vRow.index > 0 ? ' tbp-vlist-sep' : ''}`,
            style: { transform: `translateY(${vRow.start}px)` },
          }, renderRow(item, vRow.index))
        })))
  }

  function VirtualFocusRail({ items, ariaLabel, renderItem, footer }) {
    const scrollRef = React.useRef(null)
    const virtualizer = useVirtualizer({
      count: items.length,
      getScrollElement: () => scrollRef.current,
      estimateSize: () => 74,
      overscan: 8,
      gap: 6,
    })
    const vItems = virtualizer.getVirtualItems()
    return h('aside', { ref: scrollRef, className: 'tbp-focus-rail', 'aria-label': ariaLabel },
      h('div', { className: 'tbp-vstage', style: { height: `${virtualizer.getTotalSize()}px` } },
        vItems.map(vRow => {
          const item = items[vRow.index]
          if (!item) return null
          return h('div', {
            key: vRow.key,
            'data-index': vRow.index,
            ref: virtualizer.measureElement,
            className: 'tbp-vitem',
            style: { transform: `translateY(${vRow.start}px)` },
          }, renderItem(item, vRow.index))
        })),
      footer ?? null)
  }

  function TaskDockSplit({
    id,
    leftKind,
    leftTitle,
    leftIcon,
    rightKind,
    rightTitle,
    rightIcon,
    renderLeft,
    renderRight,
    className,
    fallback,
  }) {
    const locale = tb.useLocale()
    const DockController = dockkitMod?.DockController
    const DockLayout = dockkitMod?.DockLayout
    const dockPaneCount = dockkitMod?.dockPaneCount

    const [controller] = React.useState(() => {
      if (typeof DockController !== 'function') return null
      const ctrl = new DockController({
        makeInitialTab: tid => ({ id: tid, kind: leftKind, contentId: leftKind, title: leftTitle }),
        makePaneTab: tid => ({ id: tid, kind: rightKind, contentId: rightKind, title: rightTitle }),
        mode: 'push',
      })
      ctrl.setExpanded(true)
      ctrl.splitPane()
      return ctrl
    })

    const snap = React.useSyncExternalStore(
      controller ? controller.subscribe : () => () => {},
      controller ? controller.getSnapshot : () => null,
    )

    const dockLabels = React.useMemo(() => ({
      emptyPane: t('dockEmptyPane'),
      splitPane: t('dockSplitPane'),
      splitPaneDisabled: t('dockSplitLimit'),
      splitPaneNarrow: t('dockSplitNarrow'),
      closeTab: t('dockCloseTab'),
      addTab: t('dockAddTab'),
      dockFloat: t('dockFloat'),
      closeFloat: t('dockCloseFloat'),
      dropZone: {
        center: t('dockDropCenter'),
        left: t('dockDropLeft'),
        right: t('dockDropRight'),
        top: t('dockDropTop'),
        bottom: t('dockDropBottom'),
      },
    }), [locale])

    const renderTab = React.useCallback(tab => {
      if (tab.kind === leftKind) return renderLeft()
      if (tab.kind === rightKind) return renderRight()
      return null
    }, [leftKind, rightKind, renderLeft, renderRight])

    const renderTabTitle = React.useCallback(tab => {
      const isLeft = tab.kind === leftKind
      return h('span', { className: 'tbp-dock-tab-title' },
        isLeft ? leftIcon : rightIcon,
        h('span', { className: 'tbp-dock-tab-label' }, isLeft ? leftTitle : rightTitle))
    }, [leftKind, leftIcon, leftTitle, rightIcon, rightTitle])

    const noAdd = React.useCallback(() => false, [])
    const noClose = React.useCallback(() => false, [])
    const keepAll = React.useCallback(() => true, [])

    if (!controller || !DockLayout || !snap) return fallback
    const canSplitNow = typeof dockPaneCount === 'function' ? dockPaneCount(snap.state) < 2 : Boolean(snap.canSplit)
    return h('div', { id, className: ['tbp-dock-split', className].filter(Boolean).join(' ') },
      h(DockLayout, {
        state: snap.state,
        canSplit: canSplitNow,
        hideSplitWhenBlocked: true,
        dropZones: 'horizontal',
        minPaneFraction: 0.28,
        canAddTab: noAdd,
        canCloseTab: noClose,
        intents: controller,
        labels: dockLabels,
        renderTab,
        renderTabTitle,
        keepMounted: keepAll,
      }))
  }

  function UnmetDepsBadge({ depInfo, closed = false, dragging = false }) {
    if (closed || !depInfo || depInfo.unresolved.length === 0) return null
    const hasCancelled = depInfo.cancelled.length > 0
    const count = depInfo.unresolved.length
    const chipLabel = count === 1
      ? tf('depWaitingSingle', { id: depInfo.unresolved[0].identifier })
      : tf('depWaitingMany', { n: count })
    const chip = h('span', {
      className: 'tbp-dep-chip',
      'data-tone': hasCancelled ? 'danger' : 'warn',
    },
    h(hasCancelled ? IconWarningTriangleOutlineRegular : IconClockOutlineRegular, { size: 11 }),
    h('span', null, chipLabel))
    if (!HoverCard) {
      const tipLines = depInfo.unresolved
        .map(d => `${d.identifier} ${d.task.title} (${d.stage ? displayStageName(d.stage.name) : ''})`)
        .join(' · ')
      return wrapTip(tipLines, chip, 'top')
    }
    return h(HoverCard, {
      grouped: true,
      surface: 'theme',
      openDelayMs: 280,
      disabled: dragging,
      anchor: chip,
      content: h('div', { className: 'tbp-hover-card tbp-dep-hover' },
        h('div', { className: `tbp-dep-hover-head${hasCancelled ? ' is-danger' : ''}` },
          hasCancelled
            ? tf('depHoverCancelledTitle', { n: count })
            : tf('depHoverTitle', { n: count })),
        h('div', { className: 'tbp-dep-hover-list' },
          depInfo.unresolved.map(d => h('div', {
            key: d.id,
            className: `tbp-dep-hover-row${d.isCancelled ? ' is-cancelled' : ''}`,
          },
          h('span', { className: 'tbp-stage-dot', style: { background: d.stage?.color || 'var(--tbp-t3)' } }),
          h('span', { className: 'tbp-menu-mono' }, d.identifier),
          h('span', { className: 'tbp-dep-hover-title', title: d.task.title }, d.task.title),
          d.stage ? h('span', { className: `tbp-dep-hover-stage${d.isCancelled ? ' is-cancelled' : ''}` }, displayStageName(d.stage.name)) : null)))),
    })
  }

  function subtaskCheckbox(sub, stages, done, onToggle, busy = false) {
    const hint = completionTarget(stages, done) ? '' : t(done ? 'configureOpenStage' : 'configureCompletedStage')
    const checkbox = h(Checkbox, {
      checked: done,
      disabled: busy || Boolean(hint),
      className: 'tbp-compact-check',
      label: `${hint || t('toggleSubtask')}: ${sub.title}`,
      onChange: () => onToggle?.(sub),
    })
    return hint ? wrapTip(hint, h('span', { title: hint }, checkbox), 'top') : checkbox
  }

  const TaskCard = memo(function TaskCard({
    task,
    identifier,
    stage,
    project,
    parentTask,
    labels = EMPTY_ARR,
    subCounts = EMPTY_SUBCOUNTS,
    subtasks = EMPTY_ARR,
    subtasksExpanded = false,
    selectedTaskId = null,
    tasksById,
    stageById,
    projectById,
    subtasksByParent,
    rt,
    projectStages = EMPTY_ARR,
    projectStagesCache,
    showProjectBadge,
    canMoveUp,
    canMoveDown,
    selected,
    focused,
    dragging,
    dropMode,
    colKey,
    laneKey,
    onSelect,
    onSelectParent,
    onToggleSubtasksExpand,
    onToggleSubtask,
    onDeleteSubtask,
    onChangeStage,
    onChangePriority,
    onMoveOrder,
    onQuickChat,
    onOpenSession,
    onContextMenu,
    onDragStart,
    onDragOver,
    onDragLeave,
    onDrop,
    onDragEnd,
  }) {
    const [confirmDelSubId, setConfirmDelSubId] = React.useState(null)
    React.useEffect(() => {
      if (!subtasksExpanded) setConfirmDelSubId(null)
    }, [subtasksExpanded])
    const closed = stage ? isClosedCategory(stage.category) : false
    const dTone = dueTone(task.dueAt, closed)
    const hasSessions = task.sessionIds.length > 0
    const linksCount = Array.isArray(task.links) ? task.links.length : 0
    const hasSubs = subtasks.length > 0
    const depInfo = getTaskDependenciesInfo(task, tasksById, stageById, projectById)
    const hasUnmetDeps = !closed && depInfo.unresolved.length > 0
    const hasMeta = hasSubs || hasUnmetDeps || showProjectBadge || Boolean(task.dueAt) || hasSessions || linksCount > 0
    const stageItems = projectStages.map(st => ({
      key: st.id,
      label: displayStageName(st.name),
      icon: h(StageIcon, { category: st.category, color: st.color, size: 13 }),
      onSelect: () => onChangeStage(task, st.id),
    }))
    const priorityItems = PRIORITY_ORDER.map(p => ({
      key: p,
      label: t(`prio_${p}`),
      icon: h(PriorityIcon, { priority: p, size: 12 }),
      onSelect: () => onChangePriority(task, p),
    }))
    const moreItems = [
      canMoveUp ? { key: 'up', label: t('moveTaskUp'), icon: h(IconChevronUpOutlineRegular, { size: 13 }), onSelect: () => onMoveOrder(task, -1) } : null,
      canMoveDown ? { key: 'down', label: t('moveTaskDown'), icon: h(IconChevronDownOutlineRegular, { size: 13 }), onSelect: () => onMoveOrder(task, 1) } : null,
      (canMoveUp || canMoveDown) ? '-' : null,
      { key: 'chat', label: hasSessions ? t('openChat') : t('startChat'), icon: h(hasSessions ? IconNewChatOutlineRegular : IconPlayOutlineRegular, { size: 13 }), onSelect: () => onQuickChat(task) },
      (typeof window !== 'undefined' && typeof window.__DSH_COS__?.handTaskToCoS === 'function')
        ? { key: 'cos', label: t('handToCoS'), icon: h(IconSparkleRegular, { size: 13 }), onSelect: () => window.__DSH_COS__.handTaskToCoS({ identifier, taskId: task.id, title: task.title, projectId: task.projectId }) }
        : null,
    ].filter(Boolean)
    const cls = [
      'tbp-card',
      dragging ? 'is-dragging' : '',
      selected ? 'is-selected' : '',
      focused ? 'is-focused' : '',
    ].filter(Boolean).join(' ')

    const titleBtn = h('button', {
      type: 'button',
      className: 'tbp-card-title-btn',
      onClick: e => { e.stopPropagation(); onSelect(task.id) },
    }, task.title)
    const descPreview = HoverCard ? stripMdSnippet(task.description, 220) : ''
    const hoverLinks = HoverCard && Array.isArray(task.links) ? task.links.slice(0, 2) : []
    const hasHoverPreview = Boolean(HoverCard && (descPreview || rt?.detail || hoverLinks.length > 0 || task.title.length > 68))
    const titleNode = hasHoverPreview
      ? h(HoverCard, {
        grouped: true,
        surface: 'theme',
        openDelayMs: 420,
        disabled: dragging,
        anchor: titleBtn,
        content: h('div', { className: 'tbp-hover-card' },
          h('div', { className: 'tbp-hover-meta' },
            h('span', { className: 'tbp-hover-id' }, identifier),
            stage ? h('span', { className: 'tbp-hover-stage' }, displayStageName(stage.name)) : null,
            task.priority && task.priority !== 'none' ? h('span', { className: 'tbp-hover-prio' }, t(`prio_${task.priority}`)) : null),
          h('div', { className: 'tbp-hover-title' }, task.title),
          descPreview ? h('p', { className: 'tbp-hover-desc' }, descPreview) : null,
          (rt?.detail || isErrorRuntime(rt)) ? h('div', { className: 'tbp-hover-rt' },
            h(StateDot, { state: dotStateOf(rt), size: rt.state === 'running' ? undefined : 7 }),
            h('span', null, rt.detail || t(`reason_${rt.reason}`))) : null,
          hoverLinks.length > 0 ? h('div', { className: 'tbp-hover-links' },
            hoverLinks.map(lk => h('span', { key: lk.id, className: 'tbp-hover-link', title: lk.title || lk.target }, lk.title || lk.target))) : null),
      })
      : titleBtn
    return h('article', {
      className: cls,
      'data-task-id': task.id,
      'data-drop': dropMode ?? undefined,
      draggable: true,
      onClick: () => onSelect(task.id),
      onContextMenu: onContextMenu ? e => onContextMenu(e, task, { canMoveUp, canMoveDown }) : undefined,
      onDragStart: e => onDragStart(e, task, colKey, laneKey),
      onDragOver: e => onDragOver(e, task, colKey, laneKey),
      onDragLeave: onDragLeave ? e => onDragLeave(e, task, colKey, laneKey) : undefined,
      onDrop: e => onDrop(e, task, colKey, laneKey),
      onDragEnd,
    },
    h('div', { className: 'tbp-card-top' },
      h(tb.PortalMenu, {
        selectedId: task.statusId,
        items: stageItems,
        trigger: ({ toggle }) => wrapTip(stage ? displayStageName(stage.name) : t('propStage'), h('button', {
          type: 'button',
          className: 'tbp-inline-trigger',
          'aria-label': stage ? displayStageName(stage.name) : t('propStage'),
          onClick: toggle,
        }, h(StageIcon, { category: stage?.category ?? 'unstarted', color: stage?.color, size: 13 })), 'top'),
      }),
      h('span', { className: 'tbp-card-id' }, identifier),
      h(RuntimeBadge, { rt, onClick: rt?.sessionId && onOpenSession ? () => onOpenSession(rt.sessionId) : undefined }),
      h('div', { className: 'tbp-card-top-right' },
        wrapTip(hasSessions ? t('openChat') : t('startChat'), h('button', {
          type: 'button',
          className: 'tbp-inline-trigger tbp-quick-chat',
          'aria-label': hasSessions ? t('openChat') : t('startChat'),
          onClick: e => { e.stopPropagation(); onQuickChat(task, e) },
        }, h(hasSessions ? IconNewChatOutlineRegular : IconPlayOutlineRegular, { size: 13 })), 'top'),
        h(tb.PortalMenu, {
          align: 'end',
          selectedId: task.priority,
          items: priorityItems,
          trigger: ({ toggle }) => wrapTip(t(`prio_${task.priority}`), h('button', {
            type: 'button',
            className: 'tbp-inline-trigger',
            'aria-label': t(`prio_${task.priority}`),
            onClick: toggle,
          }, h(PriorityIcon, { priority: task.priority, size: 12 })), 'top'),
        }),
        (canMoveUp || canMoveDown) ? h(tb.PortalMenu, {
          align: 'end',
          items: moreItems,
          trigger: ({ toggle }) => h('button', {
            type: 'button',
            className: 'tbp-inline-trigger tbp-quick-chat',
            'aria-label': t('cardActions'),
            onClick: toggle,
          }, h(IconEllipsisOutlineRegular, { size: 13 })),
        }) : null)),
    parentTask ? h('button', {
      type: 'button',
      className: 'tbp-parent-crumb',
      onClick: e => { e.stopPropagation(); onSelectParent(parentTask.id) },
    }, `${parentTask.title} ›`) : null,
    titleNode,
    labels.length > 0 ? h('div', { className: 'tbp-card-labels' },
      labels.map(lbl => h('span', {
        key: lbl.id,
        className: 'tbp-label-pill',
        style: { '--lbl-c': lbl.color },
      }, h('span', { className: 'tbp-label-dot' }), lbl.name))) : null,
    hasMeta ? h('div', { className: 'tbp-card-meta' },
      hasSubs ? wrapTip(t(subtasksExpanded ? 'collapseSubtasksTip' : 'expandSubtasksTip'), h('button', {
        type: 'button',
        className: 'tbp-sub-toggle',
        'data-tone': subCounts.total > 0 && subCounts.done === subCounts.total ? 'ok' : undefined,
        'aria-expanded': subtasksExpanded,
        'aria-label': `${t(subtasksExpanded ? 'collapseSubtasksTip' : 'expandSubtasksTip')} (${subCounts.total > 0 ? `${subCounts.done}/${subCounts.total}` : subtasks.length})`,
        onClick: e => {
          e.stopPropagation()
          onToggleSubtasksExpand?.(task.id)
        },
      },
      h(subtasksExpanded ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 11 }),
      h(IconChecklistOutlineRegular, { size: 11 }),
      subCounts.total > 0 ? `${subCounts.done}/${subCounts.total}` : String(subtasks.length)), 'top') : null,
      showProjectBadge && project ? h('span', { className: 'tbp-meta-item' },
        h('span', { className: 'tbp-dot', style: { background: project.color } }),
        project.key) : null,
      hasUnmetDeps ? h(UnmetDepsBadge, { depInfo, closed, dragging }) : null,
      task.dueAt ? h('span', {
        className: 'tbp-meta-item',
        'data-tone': dTone ?? undefined,
      }, h(IconClockOutlineRegular, { size: 11 }), task.dueAt) : null,
      linksCount > 0 ? wrapTip(linksCount === 1 ? t('linkCountOneTip') : tf('linkCountTip', { n: linksCount }), h('span', {
        className: 'tbp-meta-item',
      }, h(IconLinkOutlineRegular, { size: 11 }), linksCount), 'top') : null,
      hasSessions ? wrapTip(t('openChat'), h('button', {
        type: 'button',
        className: 'tbp-meta-btn',
        onClick: e => {
          e.stopPropagation()
          onQuickChat(task, e)
        },
      }, h(IconNewChatOutlineRegular, { size: 11 }),
      task.sessionIds.length === 1 ? t('chatCountOne') : tf('chatCountMany', { n: task.sessionIds.length })), 'top') : null) : null,
    hasSubs && subtasksExpanded ? h('div', {
      className: 'tbp-card-subs',
      onClick: e => e.stopPropagation(),
    },
    subtasks.map(sub => {
      const subStage = stageById?.get(sub.statusId)
      const subDone = subStage?.category === 'completed'
      const subCancelled = subStage?.category === 'cancelled'
      const subProj = projectById?.get(sub.projectId) ?? project
      const subIdent = `${subProj?.key ?? 'TASK'}-${sub.number}`
      const subNested = (subtasksByParent?.get(sub.id)?.length ?? 0) > 0
      const subHasSessions = Array.isArray(sub.sessionIds) && sub.sessionIds.length > 0
      const isConfirmDel = confirmDelSubId === sub.id
      return h('div', {
        key: sub.id,
        'data-task-id': sub.id,
        className: `tbp-card-sub-row${selectedTaskId === sub.id ? ' is-selected' : ''}${subCancelled ? ' is-cancelled' : ''}`,
        onContextMenu: onContextMenu ? e => onContextMenu(e, sub) : undefined,
      },
      h('span', { className: 'tbp-card-sub-chk', onClick: e => e.stopPropagation() },
        subtaskCheckbox(sub, projectStagesCache.get(sub.projectId) ?? [], subDone, onToggleSubtask)),
      h('span', { className: 'tbp-card-sub-id' }, subIdent),
      h('button', {
        type: 'button',
        className: `tbp-card-sub-title${subDone || subCancelled ? ' is-done' : ''}`,
        title: sub.title,
        onClick: () => onSelect(sub.id),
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
        : h(React.Fragment, null,
          wrapTip(subHasSessions ? t('openChat') : t('startChat'), h('button', {
            type: 'button',
            className: 'tbp-sub-chat-btn',
            'aria-label': `${subHasSessions ? t('openChat') : t('startChat')}: ${subIdent}`,
            onClick: e => { e.stopPropagation(); onQuickChat(sub, e) },
          }, h(subHasSessions ? IconNewChatOutlineRegular : IconPlayOutlineRegular, { size: 11 })), 'top'),
          wrapTip(t('deleteSubtask'), h('button', {
            type: 'button',
            className: 'tbp-sub-del-btn',
            'aria-label': `${t('deleteSubtask')}: ${subIdent}`,
            onClick: () => {
              if (subNested) onDeleteSubtask?.(sub, { modal: true })
              else setConfirmDelSubId(sub.id)
            },
          }, h(IconTrashOutlineRegular, { size: 11 })), 'top')))
    })) : null,
    dropMode === 'nest' ? h('span', { className: 'tbp-nest-chip' }, t('nestAsSubtask')) : null)
  })

  const StartModelField = memo(function StartModelField({ selection, onChange, disabled, hint, idPrefix = 'tbp-sc' }) {
    tb.useLocale()
    const [choices, setChoices] = React.useState(null)
    React.useEffect(() => {
      let active = true
      async function loadChoices() {
        try {
          const response = await ctx.remote.models.catalog()
          if (!active) return
          if (!response.ok) throw new Error(response.error.message)
          const { default: fallback, groups } = response.value
          let defaultName = `${fallback.model} · ${fallback.provider}`
          const modelMap = new Map()
          const options = groups.flatMap(group => group.models.map(model => {
            const label = `${model.name} · ${group.name}`
            const key = JSON.stringify({ provider: group.id, model: model.id })
            if (group.id === fallback.provider && model.id === fallback.model) defaultName = label
            modelMap.set(key, model)
            return { value: key, label }
          }))
          setChoices({ defaultName, fallback, modelMap, options })
        } catch {
          if (active) setChoices({ options: [], modelMap: new Map() })
        }
      }
      void loadChoices()
      return () => { active = false }
    }, [])

    const defaultLabel = choices?.defaultName
      ? tf('startModelDefault', { name: choices.defaultName })
      : t(choices ? 'startModelUnavailable' : 'startModelLoading')

    const fallback = choices?.fallback ?? null
    const isDefaultRoute = !selection || (fallback && selection.provider === fallback.provider && selection.model === fallback.model)
    const modelValue = selection && !isDefaultRoute
      ? JSON.stringify({ provider: selection.provider, model: selection.model })
      : ''
    const activeKey = selection
      ? JSON.stringify({ provider: selection.provider, model: selection.model })
      : (fallback ? JSON.stringify({ provider: fallback.provider, model: fallback.model }) : '')
    const activeModel = activeKey ? choices?.modelMap?.get(activeKey) ?? null : null
    const efforts = Array.isArray(activeModel?.reasoning?.efforts) ? activeModel.reasoning.efforts : []
    const defaultEffortId = (isDefaultRoute ? fallback?.reasoningEffort : undefined) ?? activeModel?.reasoning?.defaultEffort
    const defaultEffortName = defaultEffortId
      ? (efforts.find(e => e.id === defaultEffortId)?.name ?? defaultEffortId)
      : ''
    const defaultEffortLabel = defaultEffortName
      ? tf('startEffortDefaultNamed', { name: defaultEffortName })
      : t('startEffortDefault')
    const effortValue = selection?.reasoningEffort ?? ''
    const rawOptions = choices?.options ?? []
    const hasModelOpt = !modelValue || rawOptions.some(o => o.value === modelValue)
    const selectOptions = [
      { value: '', label: defaultLabel },
      ...(hasModelOpt ? [] : [{ value: modelValue, label: `${selection.model} · ${selection.provider}` }]),
      ...rawOptions,
    ]

    const handleModelChange = value => {
      if (!value) {
        onChange(null)
        return
      }
      const next = JSON.parse(value)
      const nextModel = choices?.modelMap?.get(value)
      const nextEfforts = Array.isArray(nextModel?.reasoning?.efforts) ? nextModel.reasoning.efforts : []
      const keepEffort = effortValue && nextEfforts.some(e => e.id === effortValue)
      onChange(keepEffort ? { ...next, reasoningEffort: effortValue } : next)
    }

    const handleEffortChange = value => {
      if (!value) {
        if (!selection || isDefaultRoute) {
          onChange(null)
        } else {
          onChange({ provider: selection.provider, model: selection.model })
        }
        return
      }
      if (selection) {
        onChange({ provider: selection.provider, model: selection.model, reasoningEffort: value })
      } else if (fallback) {
        onChange({ provider: fallback.provider, model: fallback.model, reasoningEffort: value })
      }
    }

    return h(React.Fragment, null,
      h('div', { className: 'tbp-field' },
        h('label', { htmlFor: `${idPrefix}-model` }, t('startModelLabel')),
        h(tb.SelectField, {
          id: `${idPrefix}-model`,
          disabled: disabled || (rawOptions.length === 0 && !modelValue),
          options: selectOptions,
          value: modelValue,
          onChange: handleModelChange,
        }),
        selection ? h('span', { role: 'status', style: { fontSize: 11.5, color: 'var(--tbp-t3)' } }, hint ?? t('startModelHint')) : null),
      efforts.length > 0 ? h('div', { className: 'tbp-field' },
        h('label', { htmlFor: `${idPrefix}-effort` }, t('startEffortLabel')),
        h(tb.SelectField, {
          id: `${idPrefix}-effort`,
          disabled,
          options: [{ value: '', label: defaultEffortLabel }, ...efforts.map(e => ({ value: e.id, label: e.name || e.id }))],
          value: effortValue,
          onChange: handleEffortChange,
        })) : null)
  })

  function StartRoleField({ value, onChange, disabled = false, idPrefix = 'tbp-sc' }) {
    const [roles, setRoles] = React.useState([])
    React.useEffect(() => {
      let alive = true
      void tb.fetchRolesList().then(res => {
        if (alive && res.available) setRoles(res.items)
      })
      return () => { alive = false }
    }, [])
    if (roles.length === 0) return null
    const options = [
      { value: '', label: t('startRoleNone') },
      ...roles.map(r => ({ value: r.id, label: r.description ? `${r.name} · ${r.description.slice(0, 40)}` : r.name })),
    ]
    return h('div', { className: 'tbp-field' },
      h('label', { htmlFor: `${idPrefix}-role` }, t('startRoleLabel')),
      h(tb.SelectField, {
        id: `${idPrefix}-role`,
        disabled,
        options,
        value: value || '',
        onChange: next => onChange?.(next || ''),
      }))
  }

  function launchReceipt(label, result) {
    return [label, result?.worktreeCreated && t('isolated'), result?.cwd, result?.roleId, result?.modelSelection?.model]
      .filter(Boolean).join(' · ')
  }

  function StartChatModal({ task, state, capabilities, stayOnBoard = false, onClose, onStarted, showToast }) {
    const proj = state.projects.find(p => p.id === task.projectId)
    const identifier = `${proj?.key ?? 'TASK'}-${task.number}`
    const [mode, setMode] = React.useState('brief')
    const [modelSelection, setModelSelection] = React.useState(null)
    const [roleId, setRoleId] = React.useState('')
    const [prompt, setPrompt] = React.useState(() => tb.buildDefaultBrief(state, task))
    const [skills, setSkills] = React.useState([])
    const [editingTpl, setEditingTpl] = React.useState(false)
    const promptRef = React.useRef(null)
    const [useWorktree, setUseWorktree] = React.useState(false)
    const [branchName, setBranchName] = React.useState('')
    const [busy, setBusy] = React.useState(false)
    const [error, setError] = React.useState(null)
    const hasCustomTemplate = Boolean(tb.normalizeKickoffTemplate(state?.settings?.kickoffPromptTemplate))
    const depInfo = React.useMemo(() => {
      const tMap = new Map((state?.tasks ?? []).map(tk => [tk.id, tk]))
      const sMap = new Map((state?.stages ?? []).map(st => [st.id, st]))
      const pMap = new Map((state?.projects ?? []).map(pr => [pr.id, pr]))
      return getTaskDependenciesInfo(task, tMap, sMap, pMap)
    }, [task, state])
    const hasUnmetDeps = depInfo.unresolved.length > 0
    const blocked = useWorktree && !capabilities?.worktrees

    React.useEffect(() => {
      let alive = true
      void tb.fetchAvailableSkills({ projectId: task.projectId, cwd: proj?.cwd || '' }).then(list => {
        if (alive) setSkills(list)
      })
      return () => { alive = false }
    }, [task.projectId, proj?.cwd])

    const specImageCount = React.useMemo(() => {
      const urls = new Set([
        ...extractTaskAssetUrls(prompt),
        ...extractTaskAssetUrls(task.description),
      ])
      return urls.size
    }, [prompt, task.description])

    const triggerPromptSlash = () => {
      const el = promptRef.current
      if (!el || busy) return
      const start = el.selectionStart ?? prompt.length
      const end = el.selectionEnd ?? prompt.length
      const needSpace = start > 0 && !/[\s\n]/.test(prompt[start - 1])
      const ins = needSpace ? ' /' : '/'
      const next = prompt.slice(0, start) + ins + prompt.slice(end)
      const nextPos = start + ins.length
      setPrompt(next)
      requestAnimationFrame(() => {
        el.focus()
        el.setSelectionRange(nextPos, nextPos)
        el.dispatchEvent(new Event('click', { bubbles: true }))
      })
    }

    const launch = async e => {
      e?.preventDefault?.()
      if (busy || blocked) return
      setBusy(true)
      setError(null)
      try {
        const res = await store.startSession({
          taskId: task.id,
          mode,
          lang: activeLang(),
          ...(modelSelection ? { modelSelection } : {}),
          ...(roleId ? { roleId } : {}),
          ...(mode === 'brief' && prompt.trim() ? { prompt: prompt.trim() } : {}),
          useWorktree: Boolean(useWorktree),
          ...(useWorktree && branchName.trim() ? { branchName: branchName.trim() } : {}),
          ...(stayOnBoard ? { stayOnBoard: true } : {}),
        })
        if (res && res.ok === false) {
          setError(tb.formatOpError ? tb.formatOpError(res) : (res.message || t('opFailed')))
          setBusy(false)
          return
        }
        showToast(launchReceipt(t(res?.imagesFallback ? 'sessionStartedTextFallback' : 'sessionStarted'), res))
        onStarted?.(res)
        onClose()
      } catch (err) {
        setError(tb.formatOpError ? tb.formatOpError(err) : String(err?.message ?? err))
        setBusy(false)
      }
    }

    return h(Modal, {
      open: true,
      onClose: () => { if (!busy) onClose() },
      title: tf('startChatModalTitle', { id: `${identifier} · ${task.title}` }),
      closeLabel: t('cancel'),
      className: 'tbp-modal tbp-modal-lg',
      contentClassName: 'tbp-modal-content',
      footer: h(React.Fragment, null,
        h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
        h(Button, { variant: 'primary', disabled: busy || blocked, onClick: launch }, busy ? t('startingChat') : (hasUnmetDeps ? t('depStartAnyway') : t('startLaunch')))),
    }, h('form', { className: 'tbp-form', id: 'tbp-start-panel', onSubmit: launch },
      error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
      hasUnmetDeps ? h('div', { className: 'tbp-dep-warn-box', role: 'status' },
        h('div', { className: 'tbp-dep-warn-head' },
          h(IconWarningTriangleOutlineRegular, { size: 14 }),
          h('span', null, tf('depStartWarnDesc', { id: identifier, n: depInfo.unresolved.length }))),
        h('div', { className: 'tbp-dep-warn-list' },
          depInfo.unresolved.map(d => h('div', {
            key: d.id,
            className: `tbp-dep-warn-item${d.isCancelled ? ' is-cancelled' : ''}`,
          },
          h('span', { className: 'tbp-stage-dot', style: { background: d.stage?.color || 'var(--tbp-t3)' } }),
          h('span', { className: 'tbp-menu-mono' }, d.identifier),
          h('span', { className: 'tbp-dep-warn-item-title', title: d.task.title }, d.task.title),
          d.stage ? h(Tag, { tone: d.isCancelled ? 'danger' : 'neutral' }, displayStageName(d.stage.name)) : null)))) : null,
      SegmentedTabs ? h(SegmentedTabs, {
        size: 'sm',
        label: tf('startChatModalTitle', { id: identifier }),
        value: mode,
        items: [
          { id: 'tbp-start-brief', panelId: 'tbp-start-panel', value: 'brief', label: t('startModeBrief') },
          { id: 'tbp-start-blank', panelId: 'tbp-start-panel', value: 'blank', label: t('startModeBlank') },
        ],
        onChange: setMode,
      }) : null,
      h(StartModelField, { selection: modelSelection, onChange: setModelSelection, disabled: busy }),
      h(StartRoleField, { value: roleId, onChange: setRoleId, disabled: busy, idPrefix: 'tbp-sc' }),
      mode === 'brief' ? h('div', { className: 'tbp-field' },
        h('div', { className: 'tbp-field-head' },
          h('label', { htmlFor: 'tbp-sc-prompt' }, t('startBriefLabel')),
          h('button', {
            type: 'button',
            className: `tbp-tpl-trigger${editingTpl ? ' is-open' : ''}`,
            disabled: busy,
            'aria-expanded': editingTpl,
            onClick: () => setEditingTpl(v => !v),
          },
          h(IconSlidersTwoOutlineRegular, { size: 12 }),
          h('span', null, editingTpl ? t('kickoffTplCloseBtn') : t('kickoffTplConfigBtn')),
          hasCustomTemplate ? h('span', { className: 'tbp-tpl-dot', 'aria-hidden': true }) : null)),
        editingTpl ? h(tb.KickoffTemplateEditor, {
          state,
          task,
          projectId: task.projectId,
          cwd: proj?.cwd || '',
          skills,
          compact: true,
          disabled: busy,
          showToast,
          onSaved: nextTpl => {
            setPrompt(tb.buildDefaultBrief(state, task, { template: nextTpl }))
            setEditingTpl(false)
          },
          onCancel: () => setEditingTpl(false),
        }) : null,
        h('div', { className: 'tbp-composer-box' },
          h(SkillComposerTextarea, {
            id: 'tbp-sc-prompt',
            textareaRef: promptRef,
            value: prompt,
            disabled: busy,
            placeholder: t('startBriefPlaceholder'),
            skills,
            minHeight: 112,
            maxHeight: 280,
            onChange: setPrompt,
            onSubmit: () => void launch(),
          }),
          h('div', { className: 'tbp-composer-bar' },
            h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
              skills.length > 0 ? h('button', {
                type: 'button',
                className: 'tbp-composer-slash-btn',
                disabled: busy,
                onMouseDown: e => e.preventDefault(),
                onClick: triggerPromptSlash,
              }, h(KeyHint, { keys: ['/'] }), t('skillsHint')) : null),
            h('span', { className: 'tbp-composer-hint' }, h(KeyHint, { keys: ['⌘', '↵'] })))),
        capabilities?.attachments && specImageCount > 0 ? h('div', { className: 'tbp-start-images-hint' },
          h(IconImageGlyph, { size: 13 }),
          h('span', null, specImageCount === 1 ? t('startImagesHintOne') : tf('startImagesHint', { n: specImageCount }))) : null) : null,
      (capabilities?.worktrees || useWorktree) ? h(React.Fragment, null,
        blocked ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, t('noWorktree')) : null,
        h('label', { className: 'tbp-switch-card' },
          h('div', { className: 'tbp-switch-copy' },
            h('strong', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
              h(IconBranchOutlineRegular, { size: 14 }), t('startWorktreeLabel'))),
          h(Switch, { checked: useWorktree, disabled: busy, onChange: setUseWorktree, label: t('startWorktreeLabel') })),
        useWorktree ? h('div', { className: 'tbp-field' },
          h('label', { htmlFor: 'tbp-sc-branch' }, t('startBranchLabel')),
          h(Input, {
            id: 'tbp-sc-branch',
            className: 'tbp-input',
            value: branchName,
            disabled: busy,
            placeholder: t('startBranchPlaceholder'),
            onChange: e => setBranchName(e.target.value),
          })) : null) : null))
  }

  function fuzzySkillMatch(needle, haystack) {
    if (!needle) return true
    let ni = 0
    for (let hi = 0; hi < haystack.length && ni < needle.length; hi += 1) {
      if (haystack[hi] === needle[ni]) ni += 1
    }
    return ni === needle.length
  }

  function SkillComposerTextarea({
    id,
    value,
    onChange,
    onSubmit,
    onPaste,
    placeholder,
    ariaLabel,
    disabled = false,
    modalAutoFocus = false,
    skills = [],
    minHeight = 112,
    maxHeight = 280,
    textareaRef: externalRef,
  }) {
    const innerRef = React.useRef(null)
    const areaRef = React.useRef(null)
    const menuRef = React.useRef(null)
    const ref = externalRef || innerRef
    const [slashState, setSlashState] = React.useState(null)
    const [activeIdx, setActiveIdx] = React.useState(0)
    const [menuPos, setMenuPos] = React.useState(null)

    const syncHeight = React.useCallback(() => {
      const el = ref.current
      if (!el) return
      el.style.height = 'auto'
      el.style.height = `${Math.min(maxHeight, Math.max(minHeight, el.scrollHeight))}px`
    }, [ref, minHeight, maxHeight])

    React.useEffect(() => { syncHeight() }, [value, syncHeight])

    const detectSlash = React.useCallback((text, caret) => {
      const pos = typeof caret === 'number' ? caret : text.length
      const before = text.slice(0, pos)
      const m = before.match(/(?:^|[\s\n])\/([a-zA-Z0-9_.-]*)$/)
      if (!m) {
        setSlashState(null)
        return
      }
      const query = m[1]
      const start = pos - query.length - 1
      setSlashState({ start, end: pos, query })
      setActiveIdx(0)
    }, [])

    const matches = React.useMemo(() => {
      if (!slashState) return []
      const q = slashState.query.toLowerCase()
      const scored = []
      for (const sk of skills) {
        const name = String(sk.name || '')
        const nl = name.toLowerCase()
        const desc = String(sk.description || '')
        const dl = desc.toLowerCase()
        const wl = String(sk.whenToUse || '').toLowerCase()
        if (!q) {
          scored.push({ sk, rank: 0 })
        } else if (nl.startsWith(q)) {
          scored.push({ sk, rank: 1 })
        } else if (nl.includes(q)) {
          scored.push({ sk, rank: 2 })
        } else if (fuzzySkillMatch(q, nl)) {
          scored.push({ sk, rank: 3 })
        } else if (dl.includes(q) || wl.includes(q)) {
          scored.push({ sk, rank: 4 })
        }
      }
      scored.sort((a, b) => (a.rank - b.rank) || a.sk.name.localeCompare(b.sk.name))
      return scored.slice(0, 80).map(x => x.sk)
    }, [slashState, skills])

    const insertSkill = React.useCallback(skill => {
      if (!slashState) return
      const inserted = `/${skill.name} `
      const next = value.slice(0, slashState.start) + inserted + value.slice(slashState.end)
      const nextPos = slashState.start + inserted.length
      setSlashState(null)
      onChange(next)
      requestAnimationFrame(() => {
        const el = ref.current
        if (el) {
          el.focus()
          el.setSelectionRange(nextPos, nextPos)
        }
      })
    }, [slashState, value, onChange, ref])

    const menuOpen = Boolean(slashState && skills.length > 0)

    React.useEffect(() => {
      if (!menuOpen) return
      menuRef.current?.querySelector('.tbp-skill-item.is-active')?.scrollIntoView?.({ block: 'nearest' })
    }, [menuOpen, activeIdx])

    React.useEffect(() => {
      if (!menuOpen || typeof window === 'undefined') {
        setMenuPos(null)
        return undefined
      }
      const updatePos = () => {
        const area = areaRef.current
        if (!area) return
        const rect = area.getBoundingClientRect()
        const vh = window.innerHeight || 720
        const vw = window.innerWidth || 1024
        const spaceBelow = vh - rect.bottom - 8
        const spaceAbove = rect.top - 8
        const openAbove = spaceBelow < 160 && spaceAbove > spaceBelow
        const maxMenuHeight = Math.max(96, Math.min(220, (openAbove ? spaceAbove : spaceBelow) - 4))
        const width = Math.max(180, Math.min(rect.width - 16, vw - 16))
        const left = Math.max(8, Math.min(rect.left + 8, vw - width - 8))
        const inModal = Boolean(area.closest?.('[role="dialog"], .tbp-modal'))
        setMenuPos(openAbove
          ? { inModal, style: { left, width, maxHeight: maxMenuHeight, bottom: Math.max(8, vh - rect.top + 4) } }
          : { inModal, style: { left, width, maxHeight: maxMenuHeight, top: Math.max(8, rect.bottom + 4) } })
      }
      updatePos()
      window.addEventListener('resize', updatePos)
      window.addEventListener('scroll', updatePos, true)
      return () => {
        window.removeEventListener('resize', updatePos)
        window.removeEventListener('scroll', updatePos, true)
      }
    }, [menuOpen, value])

    const skillMenu = menuOpen && menuPos ? h('div', {
      ref: menuRef,
      className: `tbp-skill-menu${menuPos.inModal ? ' is-in-modal' : ''}`,
      role: 'listbox',
      'aria-label': 'Skills',
      style: menuPos.style,
    },
    matches.length === 0
      ? h('div', { className: 'tbp-skill-empty' }, t('skillsEmpty'))
      : matches.map((sk, idx) => {
        const secondary = sk.modelInvocable === false
          ? (sk.description ? `${t('skillsUserOnly')} · ${sk.description}` : t('skillsUserOnly'))
          : sk.description
        return h('button', {
          key: sk.name,
          type: 'button',
          role: 'option',
          'aria-selected': idx === activeIdx,
          className: `tbp-skill-item${idx === activeIdx ? ' is-active' : ''}`,
          onMouseDown: e => { e.preventDefault(); insertSkill(sk) },
          onMouseEnter: () => setActiveIdx(idx),
        },
        h('span', { className: 'tbp-skill-name' }, `/${sk.name}`),
        secondary ? h('span', { className: 'tbp-skill-desc', title: secondary }, secondary) : null)
      })) : null

    return h('div', { ref: areaRef, className: 'tbp-composer-area' },
      h('textarea', {
        ref,
        id,
        className: 'tbp-composer-input',
        style: { minHeight, maxHeight },
        value,
        disabled,
        'aria-label': ariaLabel || undefined,
        'data-modal-autofocus': modalAutoFocus || undefined,
        placeholder,
        onChange: e => {
          const next = e.target.value
          onChange(next)
          detectSlash(next, e.target.selectionStart)
        },
        onPaste,
        onClick: e => detectSlash(e.currentTarget.value, e.currentTarget.selectionStart),
        onKeyUp: e => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === 'Home' || e.key === 'End') {
            detectSlash(e.currentTarget.value, e.currentTarget.selectionStart)
          }
        },
        onKeyDown: e => {
          if (menuOpen && matches.length > 0 && !isComposingEvent(e)) {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActiveIdx(i => (i + 1) % matches.length)
              return
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActiveIdx(i => (i - 1 + matches.length) % matches.length)
              return
            }
            if (e.key === 'Enter' || e.key === 'Tab') {
              e.preventDefault()
              insertSkill(matches[Math.min(activeIdx, matches.length - 1)])
              return
            }
            if (e.key === 'Escape') {
              e.preventDefault()
              e.stopPropagation()
              setSlashState(null)
              return
            }
          }
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isComposingEvent(e)) {
            e.preventDefault()
            onSubmit?.()
          }
        },
        onBlur: () => {
          setTimeout(() => setSlashState(null), 150)
        },
      }),
      skillMenu && typeof ReactDOM?.createPortal === 'function' && typeof document !== 'undefined' && document.body
        ? ReactDOM.createPortal(skillMenu, document.body)
        : skillMenu)
  }

  Object.assign(tb, {
    RuntimeBadge,
    SkillComposerTextarea,
    StartChatModal,
    StartModelField,
    StartRoleField,
    TaskCard,
    TaskDockSplit,
    UnmetDepsBadge,
    VIRTUAL_COL_THRESHOLD,
    VIRTUAL_FOCUS_THRESHOLD,
    VIRTUAL_LIST_THRESHOLD,
    VIRTUAL_ROUTINE_THRESHOLD,
    VirtualColumnBody,
    VirtualFocusRail,
    VirtualListGroupRows,
    dotStateOf,
    launchReceipt,
    subtaskCheckbox,
  })
}
