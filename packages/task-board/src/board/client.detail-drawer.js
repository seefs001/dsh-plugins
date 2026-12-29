import {
  Button,
  CodeBlock,
  HoverCard,
  IconAlarmClockOutlineRegular,
  IconArchiveOutlineRegular,
  IconBranchOutlineRegular,
  IconCheckOutlineRegular,
  IconCloseOutlineRegular,
  IconCompareSplitOutlineRegular,
  IconCopyOutlineRegular,
  IconEllipsisOutlineRegular,
  IconEyeOutlineRegular,
  IconKeyboardOutlineRegular,
  IconLinkOutlineRegular,
  IconListPenOutlineRegular,
  IconNewChatOutlineRegular,
  IconPlayOutlineRegular,
  IconPlusOutlineRegular,
  IconQuestionOutlineRegular,
  IconRefreshOutlineRegular,
  IconRightUpOutlineRegular,
  IconSearchOutlineRegular,
  IconSlidersTwoOutlineRegular,
  IconTrashOutlineRegular,
  IconWarningTriangleOutlineRegular,
  Modal,
  SegmentedTabs,
  ShortcutKeys,
  StateDot,
  Tag,
  Tooltip,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { React, copyToClipboard, h, isErrorRuntime } from './client.constants.js'
import {
  IconExpand,
  IconSplit,
  StageIcon,
  buildTaskDeepLink,
  getTaskRuntime,
  isClosedCategory,
  isReviewStage,
  resolveResourceAbsPath,
  resolveTaskSessionId,
  stagesForProject,
  useMediaQuery,
} from './client.helpers.js'

export function registerDetailDrawer(tb) {
  const { t, tf, displayProjectName, wrapTip } = tb

  function patchCoverageText({ covered, total }) {
    return tf('patchCoverage', { covered, total, missing: total - covered })
  }

  function usePatchSnapshots({ task, activeSessionId, reviewStage, openPatch, showToast }) {
    const [snapBusy, setSnapBusy] = React.useState(false)
    const sessionId = activeSessionId || task.primarySessionId || task.sessionIds[0] || ''
    const currentTask = React.useRef(task.id)
    React.useEffect(() => { currentTask.current = task.id }, [task.id])
    const snapshotTaskPatch = async ({ move = false, mode = 'auto', base = '', openInSidebar = false } = {}) => {
      if (snapBusy || (move && !reviewStage)) return
      setSnapBusy(true)
      const steps = []
      try {
        let snap
        let refreshFailed = false
        if (move) {
          const res = await tb.execOp({
            action: 'update_task',
            taskId: task.id,
            expectedVersion: task.version,
            statusId: reviewStage.id,
            snapshotPatch: true,
            ...(sessionId ? { sessionId } : {}),
          })
          if (!res.ok) {
            showToast(`${t('opFailed')}: ${res.message}`, 'error')
            return
          }
          steps.push(t('patchMovedReview'))
          snap = res.data?.snapshot
        } else {
          const res = await tb.requestSnapshotPatch({ taskId: task.id, mode, base, sessionId, skipIfEmpty: true })
          snap = res.created ? res.snapshot : res
          refreshFailed = res.refreshFailed
        }
        const path = snap?.displayPath || snap?.path
        if (!path) {
          const reason = snap?.reason
          const message = {
            empty_diff: t('patchEmptySnapshot'),
            partial_diff: t('patchNoPreview'),
            no_workspace: t('patchNoWorkspace'),
            not_git_repo: t('patchNotGitRepo'),
          }[reason] || [t('patchSnapshotFailed'), snap?.error].filter(Boolean).join(': ')
          showToast([...steps, message].join(' · '), reason === 'empty_diff' ? 'info' : 'error')
          return
        }
        const linked = Boolean(snap.link && !snap.linkError)
        const partial = snap.coverage?.partial || snap.truncated
        steps.push(tf(partial ? 'patchPartialSaved' : 'patchSnapshotCreated', { name: snap.fileName }))
        steps.push(t(linked ? 'linkAlreadyLinked' : 'patchNotLinked'))
        if (refreshFailed) steps.push(t('patchRefreshFailed'))
        if (currentTask.current === task.id) openPatch({
          kind: 'file',
          path,
          title: snap.title || snap.fileName,
          isSnapshot: true,
          coverage: snap.coverage,
          unlinked: !linked,
          linkError: snap.linkError,
        })
        let sidebarFailed = false
        if (openInSidebar && currentTask.current === task.id) {
          try { sidebarFailed = !tb.openNativeDocumentPreview(snap.path || path, { sessionId }) } catch { sidebarFailed = true }
          if (sidebarFailed) steps.push(t('previewNativeUnavailable'))
        }
        showToast(steps.join(' · '), linked && !partial && !refreshFailed && !sidebarFailed ? 'ok' : 'error')
      } catch (err) {
        showToast([...steps, `${t('patchSnapshotFailed')}: ${tb.formatOpError(err)}`].join(' · '), 'error')
      } finally {
        setSnapBusy(false)
      }
    }

    const retrySnapshotLink = async target => {
      if (snapBusy) return
      setSnapBusy(true)
      try {
        const res = await tb.execOp({
          action: 'link_resource', taskId: task.id, kind: 'file', ref: target.path, title: target.title,
        })
        if (!res.ok) showToast(`${t('patchNotLinked')}: ${res.message}`, 'error')
        else showToast(t('linkAdded'))
      } finally {
        setSnapBusy(false)
      }
    }

    return { snapBusy, snapshotTaskPatch, retrySnapshotLink }
  }

  function TaskDetailDrawer({
    task,
    state,
    runtime,
    tasksById,
    capabilities,
    drawerMode,
    onChangeDrawerMode,
    activeSessionId,
    onSelectSessionId,
    canEmbedChat,
    SessionProvider,
    renderSlot,
    onClose,
    onSelectTask,
    onOpenSpecView,
    onPreviewImage,
    onOpenStartChat,
    onLinkSession,
    onOpenSession,
    backSessionId = '',
    backSessionTip = '',
    onTaskContextMenu,
    onDeleteTask,
    onSaveAsRoutine,
    detailActionsRef,
    onOpenShortcuts,
    detailKit = null,
    pushUndo = null,
    primaryAction = null,
    primaryActionLabel = '',
    primaryBusy = false,
    onRunPrimary = null,
    onOpenCommandPalette = null,
    onCopyAgentContext = null,
    showToast,
  }) {
    const project = state.projects.find(p => p.id === task.projectId) ?? state.projects[0]
    const identifier = `${project?.key ?? 'TASK'}-${task.number}`
    const parentTask = task.parentTaskId ? tasksById.get(task.parentTaskId) ?? null : null
    const parentProj = parentTask ? (state.projects.find(p => p.id === parentTask.projectId) ?? project) : null
    const projectStages = React.useMemo(() => stagesForProject(state, task.projectId), [state, task.projectId])
    const currentStage = React.useMemo(
      () => state.stages.find(s => s.id === task.statusId) ?? null,
      [state.stages, task.statusId],
    )
    const cancelledStage = React.useMemo(
      () => projectStages.find(s => s.category === 'cancelled') ?? null,
      [projectStages],
    )
    const canCancelTask = Boolean(cancelledStage && currentStage?.category !== 'cancelled')
    const [detailSaveState, setDetailSaveState] = React.useState('idle')
    const [confirmCancelOpen, setConfirmCancelOpen] = React.useState(false)
    const [cancelBusy, setCancelBusy] = React.useState(false)
    const [patchTarget, setPatchTarget] = React.useState(null)
    const [rightSidePane, setRightSidePane] = React.useState('chat')
    const isWide = useMediaQuery('(min-width: 1240px)', false)
    const reviewStage = React.useMemo(
      () => projectStages.find(s => isReviewStage(s)) ?? null,
      [projectStages],
    )
    const canMoveToReviewSnapshot = Boolean(
      reviewStage
      && currentStage?.id !== reviewStage.id
      && !isClosedCategory(currentStage?.category)
      && (project?.cwd || task.sessionIds.length > 0),
    )

    React.useEffect(() => {
      setConfirmCancelOpen(false)
      setPatchTarget(null)
      setRightSidePane('chat')
    }, [task.id])

    const effectiveMode = !canEmbedChat
      ? 'details'
      : (drawerMode === 'split' && !isWide ? (task.sessionIds.length > 0 ? 'chat' : 'details') : drawerMode)

    const openPatchInDrawer = React.useCallback(nextTarget => {
      if (!nextTarget) return
      setPatchTarget(nextTarget)
      setRightSidePane('patch')
    }, [])

    const closePatchInDrawer = React.useCallback(() => {
      setPatchTarget(null)
      setRightSidePane('chat')
    }, [])

    const handleOpenPatchSidebar = React.useCallback((absPath, opts = {}) => {
      const sid = opts.sessionId || activeSessionId || task.primarySessionId || task.sessionIds[0] || undefined
      const ok = tb.openNativeDocumentPreview(absPath, { ...opts, sessionId: sid, cwd: opts.cwd || project?.cwd || capabilities?.boardRoot || '' })
      if (ok) showToast(t('previewNativeOpened'))
      else showToast(t('previewNativeUnavailable'), 'error')
      return ok
    }, [activeSessionId, task.primarySessionId, task.sessionIds, project?.cwd, capabilities?.boardRoot, showToast])

    const { snapBusy, snapshotTaskPatch, retrySnapshotLink } = usePatchSnapshots({
      task, activeSessionId, reviewStage, openPatch: openPatchInDrawer, showToast,
    })
    const handleQuickSnapshotInDrawer = () => snapshotTaskPatch()
    const handleMoveReviewSnapshotInDrawer = () => snapshotTaskPatch({ move: true })

    const taskRt = getTaskRuntime(task, runtime)
    const chatTabLabel = task.sessionIds.length > 0
      ? h('span', { className: 'tbp-tab-lbl' },
        taskRt.state !== 'idle' ? h(StateDot, { state: tb.dotStateOf(taskRt), size: taskRt.state === 'running' ? undefined : 7 }) : null,
        t('tabChat'),
        h('span', { className: 'tbp-tab-cnt' }, task.sessionIds.length))
      : t('tabChat')

    const copyIdentifier = async () => {
      if (await copyToClipboard(identifier)) showToast(tf('copiedId', { id: identifier }))
      else showToast(t('opFailed'), 'error')
    }

    const copyDeepLink = async () => {
      const link = buildTaskDeepLink(identifier)
      if (!link) return
      if (await copyToClipboard(link)) showToast(tf('copiedDeepLink', { id: identifier }))
      else showToast(t('opFailed'), 'error')
    }

    const copySpecMd = async () => {
      if (!task.description) return
      if (await copyToClipboard(task.description)) showToast(t('specCopiedMd'))
      else showToast(t('opFailed'), 'error')
    }

    const copyBrief = async () => {
      const brief = tb.buildDefaultBrief(state, task)
      if (await copyToClipboard(brief)) showToast(t('specCopiedBrief'))
      else showToast(t('opFailed'), 'error')
    }

    const executeCancelTask = async () => {
      if (!cancelledStage || cancelBusy) return
      setCancelBusy(true)
      try {
        const res = await tb.execOp({
          action: 'update_task',
          taskId: task.id,
          expectedVersion: task.version,
          statusId: cancelledStage.id,
        })
        if (res.ok) {
          setConfirmCancelOpen(false)
          const info = tb.taskResult(state, res)
          tb.notifyTask(showToast, info, tf('taskCancelledToast', { id: tb.taskLabel(info) }))
        } else {
          showToast(`${t('opFailed')}: ${res.message}`, 'error')
        }
      } finally {
        setCancelBusy(false)
      }
    }

    const focusSessionInDrawer = sid => {
      onSelectSessionId?.(sid)
      setRightSidePane('chat')
      if (effectiveMode !== 'split') onChangeDrawerMode?.('chat')
    }

    const overflowItems = [
      {
        key: 'start-chat',
        label: task.sessionIds.length > 0 ? t('newLinkedChat') : t('startChat'),
        icon: h(IconPlayOutlineRegular, { size: 13 }),
        onSelect: () => onOpenStartChat(task),
      },
      (project?.cwd || task.sessionIds.length > 0) ? {
        key: 'view-diff',
        label: t('patchViewLiveDiff'),
        icon: h(IconCompareSplitOutlineRegular, { size: 13 }),
        onSelect: () => openPatchInDrawer({ kind: 'live', mode: 'auto', title: tf('patchLiveTitle', { id: identifier }) }),
      } : null,
      (project?.cwd || task.sessionIds.length > 0) ? {
        key: 'snapshot-patch',
        label: snapBusy ? t('patchSnapshotting') : t('patchSnapshotBtn'),
        icon: h(IconPlusOutlineRegular, { size: 13 }),
        disabled: snapBusy,
        onSelect: () => void handleQuickSnapshotInDrawer(),
      } : null,
      canMoveToReviewSnapshot ? {
        key: 'move-review-snapshot',
        label: t('patchMoveReviewSnapshot'),
        icon: h(StageIcon, { category: reviewStage.category, color: reviewStage.color, size: 12 }),
        disabled: snapBusy,
        onSelect: () => void handleMoveReviewSnapshotInDrawer(),
      } : null,
      {
        key: 'copy-id',
        label: t('copyId'),
        icon: h(IconCopyOutlineRegular, { size: 13 }),
        onSelect: () => void copyIdentifier(),
      },
      {
        key: 'copy-deep-link',
        label: t('copyDeepLink'),
        icon: h(IconLinkOutlineRegular, { size: 13 }),
        onSelect: () => void copyDeepLink(),
      },
      {
        key: 'copy-md',
        label: t('specCopyMdFull'),
        icon: h(IconCopyOutlineRegular, { size: 13 }),
        disabled: !task.description,
        onSelect: () => void copySpecMd(),
      },
      {
        key: 'copy-agent-context',
        label: t('cmdCopyAgentMd'),
        icon: h(IconCopyOutlineRegular, { size: 13 }),
        onSelect: () => {
          if (onCopyAgentContext) onCopyAgentContext(task)
          else void copyBrief()
        },
      },
      {
        key: 'copy-brief',
        label: t('specCopyBrief'),
        icon: h(IconListPenOutlineRegular, { size: 13 }),
        onSelect: () => void copyBrief(),
      },
      onSaveAsRoutine ? {
        key: 'save-routine',
        label: t('saveAsRoutine'),
        icon: h(IconAlarmClockOutlineRegular, { size: 13 }),
        onSelect: () => onSaveAsRoutine(task),
      } : null,
      '-',
      canCancelTask ? {
        key: 'cancel-task',
        label: t('cancelTask'),
        icon: h(IconArchiveOutlineRegular || IconCloseOutlineRegular, { size: 13 }),
        onSelect: () => setConfirmCancelOpen(true),
      } : null,
      {
        key: 'delete',
        label: t('deleteTask'),
        icon: h(IconTrashOutlineRegular, { size: 13 }),
        danger: true,
        onSelect: () => onDeleteTask?.(task),
      },
    ]

    const showDrawerPatch = Boolean(patchTarget) && (effectiveMode !== 'split' || rightSidePane === 'patch')
    const showDrawerDock = effectiveMode === 'split' || Boolean(patchTarget)
    const drawerCls = `tbp-drawer${showDrawerDock ? ' is-split' : effectiveMode === 'chat' ? ' is-chat' : ''}`

    return h('aside', { className: drawerCls, 'aria-label': identifier },
      h('div', { className: 'tbp-drawer-head' },
        tb.renderBack(task, backSessionId, backSessionTip, onOpenSession, 'tbp-drawer-back-chat'),
        h('div', { className: 'tbp-crumb' },
          project ? h('span', { className: 'tbp-crumb-project' },
            h('span', { className: 'tbp-dot', style: { background: project.color } }),
            h('span', null, displayProjectName(project.name))) : null,
          project ? h('span', { className: 'tbp-crumb-project-sep', 'aria-hidden': true }, '›') : null,
          parentTask ? h(React.Fragment, null,
            h('button', {
              type: 'button',
              className: 'tbp-crumb-btn',
              title: `${parentProj?.key ?? 'TASK'}-${parentTask.number} · ${parentTask.title}`,
              onClick: () => onSelectTask(parentTask.id),
            }, `${parentProj?.key ?? 'TASK'}-${parentTask.number} ${parentTask.title}`),
            h('span', { 'aria-hidden': true }, '›')) : null,
          wrapTip(t('copyId'), h('button', {
            type: 'button',
            className: 'tbp-id-pill',
            'aria-label': `${t('copyId')}: ${identifier}`,
            onClick: () => void copyIdentifier(),
          }, identifier)),
          detailKit?.LiveSessionPill ? h(detailKit.LiveSessionPill, {
            taskRt,
            isError: isErrorRuntime(taskRt),
            sessionId: resolveTaskSessionId(task, runtime, activeSessionId),
            sessionTitle: tb.sessionTitleOf(resolveTaskSessionId(task, runtime, activeSessionId) || ''),
            onOpenSession: sid => {
              if (effectiveMode === 'split') focusSessionInDrawer(sid)
              else onOpenSession?.(sid)
            },
            t,
            HoverCard,
            IconNewChatOutlineRegular,
          }) : null,
          detailSaveState !== 'idle' ? h('span', { className: `tbp-save-pill is-${detailSaveState}`, role: 'status' },
            detailSaveState === 'saving' ? h('span', { className: 'tbp-save-dot', 'aria-hidden': true }) : null,
            detailSaveState === 'saved' ? h(IconCheckOutlineRegular, { size: 11 }) : null,
            t(detailSaveState === 'saving' ? 'detailSaving' : (detailSaveState === 'error' ? 'detailSaveError' : 'detailSaved'))) : null),
        h('div', { className: 'tbp-drawer-head-end' },
          primaryAction && primaryActionLabel && onRunPrimary ? h(Button, {
            size: 'sm',
            variant: primaryAction.tone === 'primary' ? 'primary' : 'outline',
            className: 'tbp-drawer-primary-act',
            disabled: primaryBusy,
            onClick: onRunPrimary,
          },
          h('span', null, primaryActionLabel),
          primaryAction.shortcut && ShortcutKeys
            ? h(ShortcutKeys, {
              keys: primaryAction.shortcut,
              className: primaryAction.tone === 'primary' ? 'tbd-primary-kbd is-on-primary' : 'tbd-primary-kbd',
            })
            : null) : null,
          onOpenCommandPalette ? wrapTip(`${t('cmdPaletteHint')} (${detailKit?.MOD_KEY || '⌘'}K)`, h('button', {
            type: 'button',
            className: 'tbp-btn tbp-shortcuts',
            'data-ghost': 'true',
            'aria-label': t('cmdPaletteTitle'),
            onClick: onOpenCommandPalette,
          }, h(IconSearchOutlineRegular, { size: 13 }))) : null,
          canEmbedChat && SegmentedTabs ? h(SegmentedTabs, {
            size: 'sm',
            label: t('drawerViewLabel'),
            value: effectiveMode === 'split' ? 'chat' : effectiveMode,
            items: [
              { id: 'tbp-dw-details', panelId: 'tbp-drawer-panel', value: 'details', label: t('tabDetails') },
              { id: 'tbp-dw-chat', panelId: 'tbp-drawer-panel', value: 'chat', label: chatTabLabel },
            ],
            onChange: next => onChangeDrawerMode?.(next),
          }) : null,
          canEmbedChat && isWide ? wrapTip(t(effectiveMode === 'split' ? 'exitSplit' : 'splitView'), h('button', {
            type: 'button',
            className: 'tbp-btn',
            'data-ghost': 'true',
            'aria-label': t(effectiveMode === 'split' ? 'exitSplit' : 'splitView'),
            'aria-pressed': effectiveMode === 'split',
            onClick: () => onChangeDrawerMode?.(effectiveMode === 'split' ? 'chat' : 'split'),
          }, h(IconSplit, { size: 14 }))) : null,
          wrapTip(t('specFullscreenShortcut'), h('button', {
            type: 'button', className: 'tbp-btn tbp-drawer-full-btn', 'data-ghost': 'true', 'aria-label': t('specExpand'),
            onClick: () => onOpenSpecView?.({ edit: false }),
          }, h(IconExpand, { size: 13 }), h('span', { className: 'tbp-drawer-full-lbl' }, t('drawerFullViewBtn')))),
          onOpenShortcuts ? wrapTip(t('scShortcutsHint'), h('button', {
            type: 'button', className: 'tbp-btn tbp-shortcuts', 'data-ghost': 'true', 'aria-label': t('shortcutsLabel'),
            onClick: onOpenShortcuts,
          }, h(IconKeyboardOutlineRegular || IconQuestionOutlineRegular, { size: 14 }))) : null,
          h(tb.PortalMenu, {
            align: 'end',
            items: overflowItems,
            trigger: ({ toggle }) => wrapTip(t('specMoreActions'), h('button', {
              type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('specMoreActions'),
              onClick: toggle,
            }, h(IconEllipsisOutlineRegular, { size: 14 }))),
          }),
          wrapTip(t('close'), h('button', {
            type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('close'),
            onClick: onClose,
          }, h(IconCloseOutlineRegular, { size: 14 }))))),
      showDrawerDock
        ? (() => {
          const renderDetails = cls => h(tb.TaskDetailsBody, {
            task,
            state,
            runtime,
            tasksById,
            capabilities,
            onDetailSaveStateChange: setDetailSaveState,
            detailActionsRef,
            onOpenSpecView,
            onPreviewImage,
            canEmbedChat,
            activeSessionId,
            onSelectSessionId,
            onFocusEmbeddedSession: focusSessionInDrawer,
            onSelectTask,
            onOpenStartChat,
            onOpenSession,
            onTaskContextMenu,
            onDeleteTask,
            detailKit,
            pushUndo,
            primaryAction,
            primaryActionLabel,
            primaryBusy,
            onRunPrimary,
            onCopyId: () => void copyIdentifier(),
            onOpenPatch: openPatchInDrawer,
            activePatchTarget: showDrawerPatch ? patchTarget : null,
            onQuickSnapshotPatch: handleQuickSnapshotInDrawer,
            snapshotPatchBusy: snapBusy,
            showToast,
            className: cls,
          })
          const chatPane = h(tb.EmbeddedSessionPane, {
            task,
            sessionId: activeSessionId,
            onSelectSessionId,
            runtime,
            projectCwd: project?.cwd ?? '',
            SessionProvider,
            renderSlot,
            onOpenSession,
            onOpenStartChat,
            onLinkSession,
          })
          const patchPane = patchTarget && detailKit?.PatchDockPane
            ? h(detailKit.PatchDockPane, {
              target: patchTarget,
              task,
              identifier,
              projectCwd: project?.cwd ?? '',
              sessionId: activeSessionId || task.primarySessionId || task.sessionIds[0] || '',
              fetchTaskDiff: tb.fetchTaskDiff,
              fetchFilePreview: tb.fetchFilePreview,
              snapshotTaskPatch,
              snapBusy,
              retrySnapshotLink,
              copyToClipboard,
              patchCoverageText,
              onOpenInSidebar: handleOpenPatchSidebar,
              canOpenInSidebar: tb.canNativeDocumentPreview(),
              onSwitchToChat: effectiveMode === 'split' ? () => setRightSidePane('chat') : null,
              hasChatSplit: effectiveMode === 'split',
              onClose: closePatchInDrawer,
              showToast,
              t,
              tf,
              resolveAbsPath: (p, c) => resolveResourceAbsPath(p, c || capabilities?.boardRoot || '', capabilities?.homeDir || ''),
              Button,
              CodeBlock,
              Tag,
              Tooltip,
              IconBranchOutlineRegular,
              IconCloseOutlineRegular,
              IconCompareSplitOutlineRegular,
              IconEyeOutlineRegular,
              IconNewChatOutlineRegular,
              IconPlusOutlineRegular,
              IconRefreshOutlineRegular,
              IconRightUpOutlineRegular,
              IconWarningTriangleOutlineRegular,
            })
            : h('div', { className: 'tbp-embed-status' }, h('span', null, t('patchLoading')))
          const activeRightPane = showDrawerPatch ? patchPane : chatPane
          return h(tb.TaskDockSplit, {
            id: 'tbp-drawer-panel',
            leftKind: 'details',
            leftTitle: t('dockTabDetails'),
            leftIcon: h(IconSlidersTwoOutlineRegular, { size: 12 }),
            rightKind: 'side',
            rightTitle: showDrawerPatch ? (patchTarget?.title || t('patchTabTitle')) : t('dockTabChat'),
            rightIcon: h(showDrawerPatch ? IconCompareSplitOutlineRegular : IconNewChatOutlineRegular, { size: 12 }),
            renderLeft: () => h('div', { className: 'tbp-dock-pane' }, renderDetails('tbp-drawer-body')),
            renderRight: () => h('div', { className: 'tbp-dock-pane' }, activeRightPane),
            fallback: h('div', { id: 'tbp-drawer-panel', className: 'tbp-drawer-split' },
              renderDetails('tbp-drawer-split-details'),
              h('div', { className: 'tbp-drawer-split-chat' }, activeRightPane)),
          })
        })()
        : effectiveMode === 'chat'
          ? h('div', { id: 'tbp-drawer-panel', className: 'tbp-drawer-split-chat' },
            h(tb.EmbeddedSessionPane, {
              task,
              sessionId: activeSessionId,
              onSelectSessionId,
              runtime,
              projectCwd: project?.cwd ?? '',
              SessionProvider,
              renderSlot,
              onOpenSession,
              onOpenStartChat,
              onLinkSession,
            }))
          : h(tb.TaskDetailsBody, {
            task,
            state,
            runtime,
            tasksById,
            capabilities,
            onDetailSaveStateChange: setDetailSaveState,
            detailActionsRef,
            onOpenSpecView,
            onPreviewImage,
            canEmbedChat,
            activeSessionId,
            onSelectSessionId,
            onFocusEmbeddedSession: null,
            onSelectTask,
            onOpenStartChat,
            onOpenSession,
            onTaskContextMenu,
            onDeleteTask,
            detailKit,
            pushUndo,
            primaryAction,
            primaryActionLabel,
            primaryBusy,
            onRunPrimary,
            onCopyId: () => void copyIdentifier(),
            onOpenPatch: openPatchInDrawer,
            activePatchTarget: null,
            onQuickSnapshotPatch: handleQuickSnapshotInDrawer,
            snapshotPatchBusy: snapBusy,
            showToast,
            className: 'tbp-drawer-body',
          }),
      confirmCancelOpen ? h(Modal, {
        open: true,
        tone: 'warning',
        title: tf('cancelTaskConfirmTitle', { id: tb.taskLabel(tb.taskDisplay(state, task)) }),
        description: `${tb.taskDestination(tb.taskDisplay(state, task, { statusId: cancelledStage?.id }))} · ${t('cancelTaskConfirmDesc')}`,
        closeLabel: t('cancel'),
        className: 'tbp-modal tbp-modal-md',
        contentClassName: 'tbp-modal-content',
        onClose: () => { if (!cancelBusy) setConfirmCancelOpen(false) },
        footer: h(React.Fragment, null,
          h(Button, { variant: 'outline', disabled: cancelBusy, 'data-modal-autofocus': true, onClick: () => setConfirmCancelOpen(false) }, t('cancel')),
          h(Button, {
            variant: 'primary',
            className: 'tbp-danger-fill',
            disabled: cancelBusy,
            onClick: () => void executeCancelTask(),
          }, t('cancelTaskConfirmBtn'))),
      }) : null)
  }

  Object.assign(tb, {
    TaskDetailDrawer,
    patchCoverageText,
    usePatchSnapshots,
  })
}
