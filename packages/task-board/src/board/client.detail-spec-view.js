import {
  Button,
  CodeBlock,
  DiffBlock,
  HoverCard,
  IconAlarmClockOutlineRegular,
  IconArchiveOutlineRegular,
  IconBranchOutlineRegular,
  IconCheckOutlineRegular,
  IconChevronLeftOutlineRegular,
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
  IconCollapse,
  IconPanelRight,
  StageIcon,
  buildTaskDeepLink,
  getMissingRequiredEvidences,
  getNextLogicalStage,
  getTaskDependenciesInfo,
  getTaskRuntime,
  hasAsBuiltSection,
  hasUnpublishedSpec,
  isClosedCategory,
  isReviewOrDoneStage,
  isReviewStage,
  resolveResourceAbsPath,
  resolveTaskSessionId,
  stagesForProject,
  useMediaQuery,
} from './client.helpers.js'

export function registerDetailSpecView(tb) {
  const { store, t, tf, displayStageName, displayProjectName, wrapTip } = tb

  function TaskSpecView({
    task,
    state,
    runtime,
    tasksById,
    capabilities,
    initialEdit = false,
    editNonce = 0,
    chatTriggerNonce = 0,
    activeSessionId,
    onSelectSessionId,
    canEmbedChat,
    SessionProvider,
    renderSlot,
    specRailPref = true,
    onChangeSpecRailPref,
    onCollapseToDrawer,
    onCloseTask,
    onSelectTask,
    onPreviewImage,
    onOpenStartChat,
    onLinkSession,
    onOpenSession,
    backSessionId = '',
    backSessionTip = '',
    onTaskContextMenu,
    onDeleteTask,
    onSaveAsRoutine,
    onDirtyChange,
    leaveRef,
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
    const nextStage = React.useMemo(
      () => getNextLogicalStage(projectStages, currentStage),
      [projectStages, currentStage],
    )
    const cancelledStage = React.useMemo(
      () => projectStages.find(s => s.category === 'cancelled') ?? null,
      [projectStages],
    )
    const canCancelTask = Boolean(cancelledStage && currentStage?.category !== 'cancelled')

    const isWideRail = useMediaQuery('(min-width: 920px)', true)
    const isSplitWide = useMediaQuery('(min-width: 1120px)', false)
    const [specRailOpen, setSpecRailOpen] = React.useState(() => (isWideRail ? Boolean(specRailPref) : false))
    const [splitRailOpen, setSplitRailOpen] = React.useState(false)
    React.useEffect(() => {
      if (!isWideRail) setSpecRailOpen(false)
      else setSpecRailOpen(Boolean(specRailPref))
    }, [isWideRail, specRailPref])
    const [viewMode, setViewMode] = React.useState(() => (
      chatTriggerNonce > 0 && canEmbedChat ? (isSplitWide ? 'split' : 'chat') : 'spec'
    ))
    const [pendingLeave, setPendingLeave] = React.useState(null)
    const [activeSpecMd, setActiveSpecMd] = React.useState(task.description)
    const [detailSaveState, setDetailSaveState] = React.useState('idle')
    const [syncSpecBusy, setSyncSpecBusy] = React.useState(false)
    const [asBuiltBusy, setAsBuiltBusy] = React.useState(false)
    const [confirmCancelOpen, setConfirmCancelOpen] = React.useState(false)
    const [cancelBusy, setCancelBusy] = React.useState(false)
    const [patchTarget, setPatchTarget] = React.useState(null)
    const [rightSidePane, setRightSidePane] = React.useState('chat')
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
      setPatchTarget(null)
      setRightSidePane('chat')
    }, [task.id])

    const openPatchInSpec = React.useCallback(nextTarget => {
      if (!nextTarget) return
      setPatchTarget(nextTarget)
      setRightSidePane('patch')
    }, [])

    const closePatchInSpec = React.useCallback(() => {
      setPatchTarget(null)
      setRightSidePane('chat')
    }, [])

    const handleOpenPatchSidebarInSpec = React.useCallback((absPath, opts = {}) => {
      const sid = opts.sessionId || activeSessionId || task.primarySessionId || task.sessionIds[0] || undefined
      const ok = tb.openNativeDocumentPreview(absPath, { ...opts, sessionId: sid, cwd: opts.cwd || project?.cwd || capabilities?.boardRoot || '' })
      if (ok) showToast(t('previewNativeOpened'))
      else showToast(t('previewNativeUnavailable'), 'error')
      return ok
    }, [activeSessionId, task.primarySessionId, task.sessionIds, project?.cwd, capabilities?.boardRoot, showToast])

    const { snapBusy, snapshotTaskPatch, retrySnapshotLink } = tb.usePatchSnapshots({
      task, activeSessionId, reviewStage, openPatch: openPatchInSpec, showToast,
    })
    const handleQuickSnapshotInSpec = () => snapshotTaskPatch()
    const handleMoveReviewSnapshotInSpec = () => snapshotTaskPatch({ move: true })
    const [topbarPublishSpec, setTopbarPublishSpec] = React.useState(null)
    const [topbarAsBuiltPreview, setTopbarAsBuiltPreview] = React.useState(null)
    const [pendingForceComplete, setPendingForceComplete] = React.useState(null)
    const [pendingUnmetDepsStart, setPendingUnmetDepsStart] = React.useState(null)
    const saveStateRef = React.useRef('idle')
    const workspaceApiRef = React.useRef(null)
    const prevTaskIdRef = React.useRef(task.id)
    const lastChatTriggerRef = React.useRef(chatTriggerNonce)

    React.useEffect(() => {
      if (prevTaskIdRef.current !== task.id) {
        prevTaskIdRef.current = task.id
        if (chatTriggerNonce === lastChatTriggerRef.current) setViewMode('spec')
        setConfirmCancelOpen(false)
      }
      setActiveSpecMd(task.description)
    }, [task.id])

    React.useEffect(() => {
      if (initialEdit) {
        setViewMode(prev => (prev === 'chat' ? 'spec' : prev))
      }
    }, [initialEdit, editNonce])

    const handleDirty = React.useCallback(next => {
      onDirtyChange?.(Boolean(next))
    }, [onDirtyChange])

    const handleSaveState = React.useCallback(next => {
      saveStateRef.current = next
    }, [])

    React.useEffect(() => () => { onDirtyChange?.(false) }, [onDirtyChange])

    const guardAction = React.useCallback(fn => {
      const curState = workspaceApiRef.current?.getSaveState?.() ?? saveStateRef.current
      if (curState === 'conflict' || curState === 'error') {
        setPendingLeave(() => fn)
        return
      }
      const flush = workspaceApiRef.current?.flushBeforeLeave
      if (typeof flush === 'function') {
        void flush().then(ok => {
          if (ok) fn()
          else setPendingLeave(() => fn)
        })
        return
      }
      fn()
    }, [])

    React.useEffect(() => {
      if (!leaveRef) return undefined
      leaveRef.current = () => guardAction(() => onCloseTask?.())
      return () => { leaveRef.current = null }
    }, [leaveRef, guardAction, onCloseTask])

    React.useEffect(() => {
      if (chatTriggerNonce === lastChatTriggerRef.current) return
      lastChatTriggerRef.current = chatTriggerNonce
      if (!canEmbedChat) return
      if (isSplitWide) setViewMode('split')
      else guardAction(() => setViewMode('chat'))
    }, [chatTriggerNonce, canEmbedChat, isSplitWide, guardAction])

    const effectiveMode = !canEmbedChat
      ? 'spec'
      : (viewMode === 'split' && !isSplitWide ? (task.sessionIds.length > 0 ? 'chat' : 'spec') : viewMode)
    const activeRailOpen = effectiveMode === 'split' ? splitRailOpen : specRailOpen
    const toggleActiveRail = () => {
      if (effectiveMode === 'split') setSplitRailOpen(v => !v)
      else {
        setSpecRailOpen(v => {
          const next = !v
          onChangeSpecRailPref?.(next)
          return next
        })
      }
    }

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
      const md = workspaceApiRef.current?.getActiveMarkdown?.() ?? activeSpecMd
      if (!md) return
      if (await copyToClipboard(md)) showToast(t('specCopiedMd'))
      else showToast(t('opFailed'), 'error')
    }

    const copyBrief = async () => {
      const md = workspaceApiRef.current?.getActiveMarkdown?.() ?? activeSpecMd
      const brief = tb.buildDefaultBrief(state, { ...task, description: md })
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

    const focusSessionInSpec = sid => {
      if (sid) onSelectSessionId?.(sid)
      if (!canEmbedChat) {
        if (sid) onOpenSession?.(sid)
        return
      }
      if (isSplitWide) setViewMode('split')
      else guardAction(() => setViewMode('chat'))
    }

    const handleAdvanceStageFromTopbar = async (confirmUnmet = false) => {
      if (!nextStage) return
      if (workspaceApiRef.current?.advanceToStage && !confirmUnmet) {
        await workspaceApiRef.current.advanceToStage(nextStage)
        return
      }
      if (!confirmUnmet && nextStage.category === 'started' && currentStage?.category === 'unstarted') {
        const sMap = new Map((state?.stages ?? []).map(s => [s.id, s]))
        const pMap = new Map((state?.projects ?? []).map(p => [p.id, p]))
        const dInfo = getTaskDependenciesInfo(task, tasksById, sMap, pMap)
        if (dInfo.unresolved.length > 0) {
          setPendingUnmetDepsStart({
            op: { action: 'update_task', taskId: task.id, expectedVersion: task.version, statusId: nextStage.id },
            ...tb.taskDisplay(state, task, { statusId: nextStage.id }),
            unresolved: dInfo.unresolved,
            toastMsg: tf('specMovedStage', { stage: displayStageName(nextStage.name) }),
          })
          return
        }
      }
      if (nextStage.category === 'completed' && currentStage?.category !== 'completed') {
        const missing = getMissingRequiredEvidences(state, task)
        if (missing.length > 0) {
          setPendingForceComplete({
            op: { action: 'update_task', taskId: task.id, expectedVersion: task.version, statusId: nextStage.id },
            ...tb.taskDisplay(state, task, { statusId: nextStage.id }),
            missing,
            toastMsg: tf('specMovedStage', { stage: displayStageName(nextStage.name) }),
          })
          return
        }
      }
      const res = await tb.execOp({
        action: 'update_task',
        taskId: task.id,
        expectedVersion: task.version,
        statusId: nextStage.id,
      })
      if (res.ok) tb.notifyMoved(showToast, state, res)
      else if (res.code === 'missing_evidences') {
        const missing = getMissingRequiredEvidences(state, task)
        setPendingForceComplete({
          op: { action: 'update_task', taskId: task.id, expectedVersion: task.version, statusId: nextStage.id },
          ...tb.taskDisplay(state, task, { statusId: nextStage.id }),
          missing: missing.length > 0 ? missing : [res.message],
          toastMsg: tf('specMovedStage', { stage: displayStageName(nextStage.name) }),
        })
      } else showToast(`${t('opFailed')}: ${res.message}`, 'error')
    }

    const executeTopbarPublishSpec = async () => {
      setSyncSpecBusy(true)
      try {
        const res = await tb.execOp({ action: 'publish_spec', taskId: task.id })
        if (res.ok) {
          const pubRev = res.data?.result?.publishedSpecRev ?? task.specRev ?? 1
          showToast(tf('syncSpecDone', { rev: pubRev }))
        } else {
          showToast(`${t('opFailed')}: ${res.message}`, 'error')
        }
      } finally {
        setSyncSpecBusy(false)
      }
    }

    const handleSyncSpecFromTopbar = async () => {
      if (syncSpecBusy) return
      if (workspaceApiRef.current?.publishSpec) {
        setSyncSpecBusy(true)
        try { await workspaceApiRef.current.publishSpec() } finally { setSyncSpecBusy(false) }
        return
      }
      const diffs = []
      if (typeof task.publishedTitle === 'string' && task.publishedTitle !== task.title) {
        diffs.push({ path: `${identifier} · ${t('fTitle')}`, oldText: task.publishedTitle, newText: task.title })
      }
      if (typeof task.publishedDescription === 'string' && task.publishedDescription !== (task.description ?? '')) {
        diffs.push({ path: `${identifier} · Spec`, oldText: task.publishedDescription, newText: task.description ?? '' })
      }
      const missing = tb.missingBaseline(task)
      if (missing || (diffs.length > 0 && DiffBlock)) {
        const nextRev = Number.isInteger(task.specRev) && task.specRev >= 1 ? task.specRev : 1
        setTopbarPublishSpec({ rev: nextRev, diffs, missing })
        return
      }
      await executeTopbarPublishSpec()
    }

    const applyTopbarAsBuilt = async preview => {
      if (!preview || asBuiltBusy) return
      setAsBuiltBusy(true)
      try {
        const json = await tb.requestAsBuilt(task.id, { applySection: true, section: preview.section, source: preview.source })
        await store.refresh?.({ force: true })
        if (json?.task?.description !== undefined) setActiveSpecMd(json.task.description)
        showToast(t(json?.source === 'llm' ? 'asBuiltSavedLlm' : 'asBuiltSavedFallback'))
      } catch (error) {
        showToast(`${t('asBuiltFailed')}: ${error?.message || String(error)}`, 'error')
      } finally {
        setAsBuiltBusy(false)
      }
    }

    const handleAsBuiltFromTopbar = async () => {
      if (asBuiltBusy) return
      if (workspaceApiRef.current?.generateAsBuilt) {
        setAsBuiltBusy(true)
        try { await workspaceApiRef.current.generateAsBuilt() } finally { setAsBuiltBusy(false) }
        return
      }
      setAsBuiltBusy(true)
      try {
        const json = await tb.requestAsBuilt(task.id, { dryRun: true })
        setTopbarAsBuiltPreview({
          section: json.section,
          source: json.source || 'fallback',
          previousDescription: json.previousDescription ?? '',
          proposedDescription: json.proposedDescription ?? '',
        })
      } catch (error) {
        showToast(`${t('asBuiltFailed')}: ${error?.message || String(error)}`, 'error')
      } finally {
        setAsBuiltBusy(false)
      }
    }

    const taskHasUnpublishedSpec = hasUnpublishedSpec(state, task)
    const taskHasAsBuilt = hasAsBuiltSection(activeSpecMd || task.description)
    const canShowAsBuilt = isReviewOrDoneStage(currentStage) || task.sessionIds.length > 0 || Boolean(project?.cwd)

    const modeTabs = React.useMemo(() => {
      const items = [{ id: 'tbp-sv-spec', panelId: 'tbp-spec-panel', value: 'spec', label: t('specTabDoc') }]
      if (isSplitWide) {
        items.push({ id: 'tbp-sv-split', panelId: 'tbp-spec-panel', value: 'split', label: t('specTabSplit') })
      }
      items.push({ id: 'tbp-sv-chat', panelId: 'tbp-spec-panel', value: 'chat', label: chatTabLabel })
      return items
    }, [isSplitWide, chatTabLabel])

    const liveActionLabel = taskRt.state === 'needs_attention' && taskRt.reason
      ? t(`reason_${taskRt.reason}`)
      : t(`rt_${taskRt.state}`)

    const contextualActionNode = primaryAction && primaryActionLabel && onRunPrimary
      ? (primaryAction.tone === 'live'
        ? h('button', {
          type: 'button',
          className: 'tbp-spec-live-btn',
          'data-rt': isErrorRuntime(taskRt) ? 'error' : taskRt.state,
          disabled: primaryBusy,
          onClick: onRunPrimary,
        },
        h(StateDot, { state: tb.dotStateOf(taskRt), size: taskRt.state === 'running' ? undefined : 7 }),
        h('span', null, primaryActionLabel),
        primaryAction.shortcut && ShortcutKeys
          ? h(ShortcutKeys, { keys: primaryAction.shortcut, className: 'tbd-primary-kbd' })
          : null)
        : h(Button, {
          size: 'sm',
          variant: primaryAction.tone === 'primary' ? 'primary' : 'outline',
          disabled: primaryBusy || syncSpecBusy,
          icon: primaryAction.kind === 'publish'
            ? h(IconRefreshOutlineRegular, { size: 12 })
            : primaryAction.kind === 'dep'
              ? h(IconBranchOutlineRegular, { size: 12 })
              : primaryAction.kind === 'done'
                ? h(IconCheckOutlineRegular, { size: 12 })
                : primaryAction.kind === 'advance' && nextStage
                  ? h(StageIcon, { category: nextStage.category, color: nextStage.color, size: 12 })
                  : h(IconPlayOutlineRegular, { size: 12 }),
          onClick: onRunPrimary,
        },
        h('span', null, primaryActionLabel),
        primaryAction.shortcut && ShortcutKeys
          ? h(ShortcutKeys, {
            keys: primaryAction.shortcut,
            className: primaryAction.tone === 'primary' ? 'tbd-primary-kbd is-on-primary' : 'tbd-primary-kbd',
          })
          : null))
      : (task.sessionIds.length === 0
        ? h(Button, {
          size: 'sm',
          variant: 'primary',
          icon: h(IconPlayOutlineRegular, { size: 12 }),
          onClick: () => onOpenStartChat(task),
        }, t('startChat'))
        : (taskRt.state === 'needs_attention' || taskRt.state === 'running')
          ? h('button', {
            type: 'button',
            className: 'tbp-spec-live-btn',
            'data-rt': isErrorRuntime(taskRt) ? 'error' : taskRt.state,
            onClick: () => {
              const sid = resolveTaskSessionId(task, runtime, activeSessionId)
              if (!sid) return
              if (effectiveMode === 'split') focusSessionInSpec(sid)
              else onOpenSession?.(sid)
            },
          },
          h(StateDot, { state: tb.dotStateOf(taskRt), size: taskRt.state === 'running' ? undefined : 7 }),
          h('span', null, liveActionLabel))
          : nextStage
            ? h(Button, {
              size: 'sm',
              variant: 'outline',
              icon: h(StageIcon, { category: nextStage.category, color: nextStage.color, size: 12 }),
              onClick: () => void handleAdvanceStageFromTopbar(),
            }, tf('specQuickAdvance', { stage: displayStageName(nextStage.name) }))
            : h(Button, {
              size: 'sm',
              variant: 'outline',
              icon: h(IconPlayOutlineRegular, { size: 12 }),
              onClick: () => onOpenStartChat(task),
            }, t('startChat')))

    const overflowItems = [
      {
        key: 'new-chat',
        label: t('newLinkedChat'),
        icon: h(IconPlayOutlineRegular, { size: 13 }),
        onSelect: () => onOpenStartChat(task),
      },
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
        disabled: !(workspaceApiRef.current?.getActiveMarkdown?.() ?? activeSpecMd),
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
      ...(canShowAsBuilt
        ? [{
            key: 'as-built',
            label: asBuiltBusy ? t('asBuiltRunning') : t(taskHasAsBuilt ? 'asBuiltRefreshBtn' : 'asBuiltWriteBtn'),
            icon: h(taskHasAsBuilt ? IconRefreshOutlineRegular : IconListPenOutlineRegular, { size: 13 }),
            disabled: asBuiltBusy,
            onSelect: () => void handleAsBuiltFromTopbar(),
          }]
        : []),
      (project?.cwd || task.sessionIds.length > 0) ? {
        key: 'view-diff',
        label: t('patchViewLiveDiff'),
        icon: h(IconCompareSplitOutlineRegular, { size: 13 }),
        onSelect: () => openPatchInSpec({ kind: 'live', mode: 'auto', title: tf('patchLiveTitle', { id: identifier }) }),
      } : null,
      (project?.cwd || task.sessionIds.length > 0) ? {
        key: 'snapshot-patch',
        label: snapBusy ? t('patchSnapshotting') : t('patchSnapshotBtn'),
        icon: h(IconPlusOutlineRegular, { size: 13 }),
        disabled: snapBusy,
        onSelect: () => void handleQuickSnapshotInSpec(),
      } : null,
      canMoveToReviewSnapshot ? {
        key: 'move-review-snapshot',
        label: t('patchMoveReviewSnapshot'),
        icon: h(StageIcon, { category: reviewStage.category, color: reviewStage.color, size: 12 }),
        disabled: snapBusy,
        onSelect: () => void handleMoveReviewSnapshotInSpec(),
      } : null,
      onSaveAsRoutine ? {
        key: 'save-routine',
        label: t('saveAsRoutine'),
        icon: h(IconAlarmClockOutlineRegular, { size: 13 }),
        onSelect: () => onSaveAsRoutine({
          ...task,
          description: workspaceApiRef.current?.getActiveMarkdown?.() ?? activeSpecMd ?? task.description,
        }),
      } : null,
      onCollapseToDrawer ? {
        key: 'collapse-drawer',
        label: t('specCollapse'),
        icon: h(IconCollapse, { size: 13 }),
        onSelect: () => guardAction(() => onCollapseToDrawer?.()),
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

    return h('section', { className: 'tbp-spec-view', role: 'region', 'aria-label': task.title ? `${identifier} · ${task.title}` : identifier },
      h('div', { className: 'tbp-spec-top', 'data-window-drag': '' },
        h('div', { className: 'tbp-spec-top-left' },
          tb.renderBack(task, backSessionId, backSessionTip, onOpenSession, 'tbp-spec-back-btn', guardAction),
          h('button', {
            type: 'button',
            className: 'tbp-btn tbp-spec-back-btn',
            'data-ghost': 'true',
            'aria-label': t('specBackToBoard'),
            onClick: () => guardAction(() => onCloseTask?.()),
          }, h(IconChevronLeftOutlineRegular, { size: 13 }), h('span', null, t('specBoardShort'))),
          h('span', { className: 'tbp-vsep', 'aria-hidden': true }),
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
                onClick: () => guardAction(() => onSelectTask(parentTask.id)),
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
                if (effectiveMode === 'split') focusSessionInSpec(sid)
                else onOpenSession?.(sid)
              },
              t,
              HoverCard,
              IconNewChatOutlineRegular,
            }) : null,
            detailSaveState !== 'idle' ? h('span', { className: `tbp-save-pill is-${detailSaveState}`, role: 'status' },
              detailSaveState === 'saving' ? h('span', { className: 'tbp-save-dot', 'aria-hidden': true }) : null,
              detailSaveState === 'saved' ? h(IconCheckOutlineRegular, { size: 11 }) : null,
              t(detailSaveState === 'saving' ? 'detailSaving' : (detailSaveState === 'error' ? 'detailSaveError' : 'detailSaved'))) : null)),
        canEmbedChat && SegmentedTabs ? h('div', { className: 'tbp-spec-top-center' },
          h(SegmentedTabs, {
            size: 'sm',
            label: t('drawerViewLabel'),
            value: effectiveMode,
            items: modeTabs,
            onChange: next => {
              if (next === effectiveMode) return
              if (next === 'chat' && effectiveMode !== 'chat') {
                guardAction(() => setViewMode('chat'))
              } else {
                setViewMode(next)
              }
            },
          })) : null,
        h('div', { className: 'tbp-spec-top-right' },
          taskHasUnpublishedSpec && primaryAction?.kind !== 'publish' ? wrapTip(t('syncSpecTip'), h(Button, {
            size: 'sm',
            variant: 'outline',
            className: 'tbp-sync-spec-btn',
            disabled: syncSpecBusy,
            icon: h(IconRefreshOutlineRegular, { size: 12 }),
            onClick: () => void handleSyncSpecFromTopbar(),
          }, t('syncSpecBtn'))) : null,
          contextualActionNode,
          onOpenCommandPalette ? wrapTip(`${t('cmdPaletteHint')} (${detailKit?.MOD_KEY || '⌘'}K)`, h('button', {
            type: 'button',
            className: 'tbp-btn tbp-shortcuts',
            'data-ghost': 'true',
            'aria-label': t('cmdPaletteTitle'),
            onClick: onOpenCommandPalette,
          }, h(IconSearchOutlineRegular, { size: 13 }))) : null,
          effectiveMode !== 'chat' && isWideRail ? wrapTip(t('specToggleRail'), h('button', {
            type: 'button',
            className: 'tbp-btn',
            'data-ghost': 'true',
            'aria-label': t('specToggleRail'),
            'aria-pressed': activeRailOpen,
            onClick: toggleActiveRail,
          }, h(IconPanelRight, { size: 14 }))) : null,
          wrapTip(t('specCollapse'), h('button', {
            type: 'button', className: 'tbp-btn tbp-spec-collapse-btn', 'data-ghost': 'true', 'aria-label': t('specCollapse'),
            onClick: () => guardAction(() => onCollapseToDrawer?.()),
          }, h(IconCollapse, { size: 14 }))),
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
            type: 'button', className: 'tbp-btn tbp-spec-close-btn', 'data-ghost': 'true', 'aria-label': t('close'),
            onClick: () => guardAction(() => onCloseTask?.()),
          }, h(IconCloseOutlineRegular, { size: 14 }))))),
      effectiveMode === 'chat' && canEmbedChat
        ? h('div', { id: 'tbp-spec-panel', className: 'tbp-spec-chat-wrap' },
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
        : ((effectiveMode === 'split' && canEmbedChat) || Boolean(patchTarget))
          ? (() => {
            const hasChatInSplit = effectiveMode === 'split' && canEmbedChat
            const showSpecPatch = Boolean(patchTarget) && (!hasChatInSplit || rightSidePane === 'patch')
            const specDetails = h(tb.TaskDetailsBody, {
              task,
              state,
              runtime,
              tasksById,
              capabilities,
              variant: 'spec',
              railOpen: activeRailOpen,
              isNarrowSpec: !isWideRail,
              initialEditSpec: initialEdit,
              editSpecNonce: editNonce,
              onSpecDirtyChange: handleDirty,
              onSpecSaveStateChange: handleSaveState,
              onDetailSaveStateChange: setDetailSaveState,
              onActiveSpecChange: setActiveSpecMd,
              workspaceApiRef,
              detailActionsRef,
              onPreviewImage,
              canEmbedChat,
              activeSessionId,
              onSelectSessionId,
              onFocusEmbeddedSession: sid => {
                setRightSidePane('chat')
                focusSessionInSpec(sid)
              },
              onSelectTask: id => guardAction(() => onSelectTask(id)),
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
              onOpenPatch: openPatchInSpec,
              activePatchTarget: showSpecPatch ? patchTarget : null,
              onQuickSnapshotPatch: handleQuickSnapshotInSpec,
              snapshotPatchBusy: snapBusy,
              showToast,
            })
            const chatPane = hasChatInSplit ? h(tb.EmbeddedSessionPane, {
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
            }) : null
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
                patchCoverageText: tb.patchCoverageText,
                onOpenInSidebar: handleOpenPatchSidebarInSpec,
                canOpenInSidebar: tb.canNativeDocumentPreview(),
                onSwitchToChat: hasChatInSplit ? () => setRightSidePane('chat') : null,
                hasChatSplit: hasChatInSplit,
                onClose: closePatchInSpec,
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
            const activeRightPane = showSpecPatch ? patchPane : chatPane
            return h(tb.TaskDockSplit, {
              id: 'tbp-spec-panel',
              className: 'tbp-spec-dock',
              leftKind: 'spec',
              leftTitle: t('dockTabSpec'),
              leftIcon: h(IconListPenOutlineRegular, { size: 12 }),
              rightKind: 'side',
              rightTitle: showSpecPatch ? (patchTarget?.title || t('patchTabTitle')) : t('dockTabChat'),
              rightIcon: h(showSpecPatch ? IconCompareSplitOutlineRegular : IconNewChatOutlineRegular, { size: 12 }),
              renderLeft: () => h('div', { className: 'tbp-dock-pane' }, specDetails),
              renderRight: () => h('div', { className: 'tbp-dock-pane' }, activeRightPane),
              fallback: h('div', { id: 'tbp-spec-panel', className: 'tbp-spec-panel is-split' },
                h('div', { className: 'tbp-spec-work-pane' }, specDetails),
                h('div', { className: 'tbp-spec-split-chat' }, activeRightPane)),
            })
          })()
          : h('div', { id: 'tbp-spec-panel', className: 'tbp-spec-panel' },
            h('div', { className: 'tbp-spec-work-pane' },
              h(tb.TaskDetailsBody, {
                task,
                state,
                runtime,
                tasksById,
                capabilities,
                variant: 'spec',
                railOpen: activeRailOpen,
                isNarrowSpec: !isWideRail,
                initialEditSpec: initialEdit,
                editSpecNonce: editNonce,
                onSpecDirtyChange: handleDirty,
                onSpecSaveStateChange: handleSaveState,
                onDetailSaveStateChange: setDetailSaveState,
                onActiveSpecChange: setActiveSpecMd,
                workspaceApiRef,
                detailActionsRef,
                onPreviewImage,
                canEmbedChat,
                activeSessionId,
                onSelectSessionId,
                onFocusEmbeddedSession: null,
                onSelectTask: id => guardAction(() => onSelectTask(id)),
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
                onOpenPatch: openPatchInSpec,
                activePatchTarget: null,
                onQuickSnapshotPatch: handleQuickSnapshotInSpec,
                snapshotPatchBusy: snapBusy,
                showToast,
              }))),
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
      }) : null,
      pendingLeave ? h(Modal, {
        open: true,
        tone: 'warning',
        title: t('specDiscardTitle'),
        description: t(saveStateRef.current === 'conflict' ? 'specSaveConflict' : 'specSaveError'),
        closeLabel: t('specKeepEditing'),
        className: 'tbp-modal tbp-modal-md',
        contentClassName: 'tbp-modal-content',
        onClose: () => setPendingLeave(null),
        footer: h(React.Fragment, null,
          h(Button, { size: 'sm', variant: 'ghost', onClick: () => void workspaceApiRef.current?.copySpecDraft?.() }, t('specCopyDraft')),
          h(Button, { size: 'sm', variant: 'outline', 'data-modal-autofocus': true, onClick: () => setPendingLeave(null) }, t('specKeepEditing')),
          h(Button, {
            size: 'sm',
            variant: 'primary',
            className: 'tbp-danger-fill',
            onClick: () => {
              const fn = pendingLeave
              setPendingLeave(null)
              handleDirty(false)
              fn?.()
            },
          }, t('specDiscard'))),
      }) : null,
      topbarPublishSpec ? h(Modal, {
        open: true,
        title: tf('syncSpecModalTitle', { rev: topbarPublishSpec.rev }),
        description: t(topbarPublishSpec.missing ? 'missingBaseline' : 'syncSpecModalDesc'),
        closeLabel: t('cancel'),
        className: 'tbp-modal tbp-modal-lg',
        contentClassName: 'tbp-modal-content',
        onClose: () => { if (!syncSpecBusy) setTopbarPublishSpec(null) },
        footer: h(React.Fragment, null,
          h(Button, { variant: 'outline', disabled: syncSpecBusy, onClick: () => setTopbarPublishSpec(null) }, t('cancel')),
          h(Button, {
            variant: 'primary',
            disabled: syncSpecBusy,
            onClick: async () => {
              setTopbarPublishSpec(null)
              await executeTopbarPublishSpec()
            },
          }, tf('syncSpecModalConfirm', { rev: topbarPublishSpec.rev }))),
      }, tb.renderNativeDiff(topbarPublishSpec.diffs, 20)) : null,
      topbarAsBuiltPreview ? h(Modal, {
        open: true,
        title: t('asBuiltModalTitle'),
        description: t('asBuiltModalDesc'),
        closeLabel: t('cancel'),
        className: 'tbp-modal tbp-modal-lg',
        contentClassName: 'tbp-modal-content',
        onClose: () => { if (!asBuiltBusy) setTopbarAsBuiltPreview(null) },
        footer: h(React.Fragment, null,
          h(Tag, { tone: 'outline', style: { marginRight: 'auto' } }, t(topbarAsBuiltPreview.source === 'llm' ? 'asBuiltSourceLlm' : 'asBuiltSourceFallback')),
          h(Button, { variant: 'outline', disabled: asBuiltBusy, onClick: () => setTopbarAsBuiltPreview(null) }, t('cancel')),
          h(Button, {
            variant: 'primary',
            disabled: asBuiltBusy,
            onClick: async () => {
              const preview = topbarAsBuiltPreview
              setTopbarAsBuiltPreview(null)
              await applyTopbarAsBuilt(preview)
            },
          }, t('asBuiltApplyBtn'))),
      }, tb.renderNativeDiff([{
        path: `${identifier} · Spec`,
        oldText: topbarAsBuiltPreview.previousDescription,
        newText: topbarAsBuiltPreview.proposedDescription,
      }], 20)) : null,
      h(tb.ForceCompleteModal, {
        pending: pendingForceComplete,
        busy: false,
        onCancel: () => setPendingForceComplete(null),
        onConfirm: async () => {
          const target = pendingForceComplete
          if (!target) return
          setPendingForceComplete(null)
          const res = await tb.execOp({ ...target.op, forceComplete: true })
          if (res.ok) tb.notifyMutation(showToast, state, res, target.op, target.toastMsg)
          else if (!res.ok) showToast(`${t('opFailed')}: ${res.message}`, 'error')
        },
      }),
      h(tb.UnmetDepsConfirmModal, {
        pending: pendingUnmetDepsStart,
        busy: false,
        onCancel: () => setPendingUnmetDepsStart(null),
        onConfirm: async () => {
          const target = pendingUnmetDepsStart
          if (!target) return
          setPendingUnmetDepsStart(null)
          const res = await tb.execOp(target.op)
          if (res.ok) tb.notifyMutation(showToast, state, res, target.op, target.toastMsg)
          else if (!res.ok) showToast(`${t('opFailed')}: ${res.message}`, 'error')
        },
      }))
  }

  Object.assign(tb, {
    TaskSpecView,
  })
}
