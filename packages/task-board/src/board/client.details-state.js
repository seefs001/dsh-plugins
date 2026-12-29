import { DiffBlock } from '@deepseek-ai/dsh-client-ui-primitives'
import { React, copyToClipboard } from './client.constants.js'
import {
  getMissingRequiredEvidences,
  getTaskDependenciesInfo,
  isClosedCategory,
  labelsForProject,
  stagesForProject,
  toggleMarkdownChecklistItem,
} from './client.helpers.js'

export function useTaskDetailsState({
  task,
  state,
  runtime,
  tasksById,
  capabilities,
  variant = 'drawer',
  railOpen = true,
  isNarrowSpec = false,
  initialEditSpec = false,
  editSpecNonce = 0,
  onSpecDirtyChange,
  onSpecSaveStateChange,
  onDetailSaveStateChange,
  onActiveSpecChange,
  workspaceApiRef,
  detailActionsRef,
  showInlineSaveBadge = false,
  onOpenSpecView,
  onPreviewImage,
  canEmbedChat = false,
  activeSessionId = null,
  onSelectSessionId,
  onFocusEmbeddedSession,
  onSelectTask,
  onOpenStartChat,
  onOpenSession,
  onTaskContextMenu,
  onDeleteTask,
  detailKit = null,
  pushUndo = null,
  primaryAction = null,
  primaryActionLabel = '',
  primaryBusy = false,
  onRunPrimary = null,
  onCopyId = null,
  onOpenPatch = null,
  activePatchTarget = null,
  onQuickSnapshotPatch = null,
  snapshotPatchBusy = false,
  showToast,
  className = 'tbp-drawer-body',
}, tb) {
  const { store, t, tf, displayStageName } = tb

  const isSpecLayout = variant === 'spec'

  const canUploadImage = Boolean(capabilities?.attachments)

  const project = state.projects.find(p => p.id === task.projectId) ?? state.projects[0]

  const identifier = `${project?.key ?? 'TASK'}-${task.number}`

  const parentTask = task.parentTaskId ? tasksById.get(task.parentTaskId) ?? null : null

  const parentProj = parentTask ? (state.projects.find(p => p.id === parentTask.projectId) ?? project) : null

  const projectStages = React.useMemo(() => stagesForProject(state, task.projectId), [state, task.projectId])

  const availLabels = React.useMemo(() => labelsForProject(state, task.projectId), [state, task.projectId])

  const stageById = React.useMemo(() => new Map(state.stages.map(s => [s.id, s])), [state.stages])

  const [optimisticTask, setOptimisticTask] = React.useState(null)

  const [optimisticSubtasks, setOptimisticSubtasks] = React.useState({})

  const effStatusId = optimisticTask && Object.hasOwn(optimisticTask, 'statusId') ? optimisticTask.statusId : task.statusId

  const effPriority = optimisticTask && Object.hasOwn(optimisticTask, 'priority') ? optimisticTask.priority : task.priority

  const effDueAt = optimisticTask && Object.hasOwn(optimisticTask, 'dueAt') ? optimisticTask.dueAt : task.dueAt

  const effLabelIds = optimisticTask && Object.hasOwn(optimisticTask, 'labelIds') ? optimisticTask.labelIds : task.labelIds

  const currentStage = stageById.get(effStatusId) ?? null

  const isClosedTask = Boolean(currentStage && isClosedCategory(currentStage.category))

  const rawSubtasks = React.useMemo(
    () => state.tasks
      .filter(tk => tk.parentTaskId === task.id)
      .toSorted((a, b) => (a.position - b.position) || (a.createdAt - b.createdAt)),
    [state.tasks, task.id],
  )

  const [subtaskOrderOverride, setSubtaskOrderOverride] = React.useState(null)

  const [dragSubId, setDragSubId] = React.useState(null)

  const [dragOverSubId, setDragOverSubId] = React.useState(null)

  const subtasks = React.useMemo(() => {
    const base = rawSubtasks.map(sub => (optimisticSubtasks[sub.id] ? { ...sub, ...optimisticSubtasks[sub.id] } : sub))
    if (!Array.isArray(subtaskOrderOverride) || subtaskOrderOverride.length === 0) return base
    const rank = new Map(subtaskOrderOverride.map((id, idx) => [id, idx]))
    return base.toSorted((a, b) => {
      const ra = rank.has(a.id) ? rank.get(a.id) : 9999
      const rb = rank.has(b.id) ? rank.get(b.id) : 9999
      return ra - rb
    })
  }, [rawSubtasks, optimisticSubtasks, subtaskOrderOverride])

  const subtasksDone = subtasks.filter(s => stageById.get(s.statusId)?.category === 'completed').length

  const [title, setTitle] = React.useState(task.title)

  const [activeSpecMd, setActiveSpecMd] = React.useState(task.description)

  const [specSaveState, setSpecSaveState] = React.useState('idle')

  const [detailSaveState, setDetailSaveState] = React.useState('idle')

  const [specDirty, setSpecDirty] = React.useState(false)

  const [specTelemetry, setSpecTelemetry] = React.useState(null)

  const [drawerEditingSpec, setDrawerEditingSpec] = React.useState(false)

  const [confirmReload, setConfirmReload] = React.useState(false)

  const [confirmUnlinkTarget, setConfirmUnlinkTarget] = React.useState(null)

  const [editorNonce, setEditorNonce] = React.useState(0)

  const [conflict, setConflict] = React.useState(false)

  const [externalNotice, setExternalNotice] = React.useState(false)

  const [pendingProjectId, setPendingProjectId] = React.useState(null)

  const [subtaskComposerOpen, setSubtaskComposerOpen] = React.useState(false)

  const [newSubtaskText, setNewSubtaskText] = React.useState('')

  const [editingSubId, setEditingSubId] = React.useState(null)

  const [editingSubTitle, setEditingSubTitle] = React.useState('')

  const [noteComposerOpen, setNoteComposerOpen] = React.useState(false)

  const [noteText, setNoteText] = React.useState('')

  const [editNoteId, setEditNoteId] = React.useState(null)

  const [editNoteText, setEditNoteText] = React.useState('')

  const [confirmDelNoteId, setConfirmDelNoteId] = React.useState(null)

  const [confirmDelSubId, setConfirmDelSubId] = React.useState(null)

  const [sessionsExpanded, setSessionsExpanded] = React.useState(false)

  const [collapsedSections, setCollapsedSections] = React.useState({})

  const [compactMoreOpen, setCompactMoreOpen] = React.useState(false)

  const [availSkills, setAvailSkills] = React.useState([])

  const [skillsLoading, setSkillsLoading] = React.useState(false)

  const [skillsLoadedKey, setSkillsLoadedKey] = React.useState('')

  const [pickerState, setPickerState] = React.useState(null)

  const [previewTarget, setPreviewTarget] = React.useState(null)

  const [evComposerOpen, setEvComposerOpen] = React.useState(false)

  const [evEditId, setEvEditId] = React.useState(null)

  const [evKind, setEvKind] = React.useState('check')

  const [evCustomKind, setEvCustomKind] = React.useState('')

  const [evSummary, setEvSummary] = React.useState('')

  const [evUri, setEvUri] = React.useState('')

  const [evUriOpen, setEvUriOpen] = React.useState(false)

  const [evAttachments, setEvAttachments] = React.useState([])

  const [evUploading, setEvUploading] = React.useState(false)

  const [evError, setEvError] = React.useState(null)

  const [noteUploading, setNoteUploading] = React.useState(false)

  const [asBuiltFlash, setAsBuiltFlash] = React.useState(false)

  const [syncSpecBusy, setSyncSpecBusy] = React.useState(false)

  const [asBuiltBusy, setAsBuiltBusy] = React.useState(false)

  const [confirmPublishSpec, setConfirmPublishSpec] = React.useState(null)

  const [asBuiltPreview, setAsBuiltPreview] = React.useState(null)

  const [pendingForceComplete, setPendingForceComplete] = React.useState(null)

  const [pendingUnmetDepsStart, setPendingUnmetDepsStart] = React.useState(null)

  const [busy, setBusy] = React.useState(false)

  const [hardBusy, setHardBusy] = React.useState(false)

  const [smartPasteItem, setSmartPasteItem] = React.useState(null)

  const [smartPasteBusy, setSmartPasteBusy] = React.useState(false)

  const [wideContainerOk, setWideContainerOk] = React.useState(false)

  const [activeHeadingIdx, setActiveHeadingIdx] = React.useState(0)

  const lastTaskIdRef = React.useRef(task.id)

  const latestVersionRef = React.useRef(task.version)

  const lastSavedDescRef = React.useRef(task.description)

  const draftDescRef = React.useRef(task.description)

  const saveFlightRef = React.useRef({ inFlight: false, pending: null, waiters: [] })

  const autosaveTimerRef = React.useRef(null)

  const savedBadgeTimerRef = React.useRef(null)

  const detailSavedTimerRef = React.useRef(null)

  const titleDebounceRef = React.useRef(null)

  const asBuiltFlashTimerRef = React.useRef(null)

  const smartPasteTimerRef = React.useRef(null)

  const specSaveStateRef = React.useRef('idle')

  const detailSaveStateRef = React.useRef('idle')

  const isSpecLayoutRef = React.useRef(isSpecLayout)

  const drawerEditingSpecRef = React.useRef(drawerEditingSpec)

  const titleRef = React.useRef(title)

  const baseTitleRef = React.useRef(task.title)

  const savingTitleRef = React.useRef(false)

  const titleInputRef = React.useRef(null)

  const titleSentinelRef = React.useRef(null)

  const scrollContainerRef = React.useRef(null)

  const specBodyRef = React.useRef(null)

  const depAddTriggerRef = React.useRef(null)

  const editorApiRef = React.useRef(null)

  const subtaskInputRef = React.useRef(null)

  const subRenameInputRef = React.useRef(null)

  const noteInputRef = React.useRef(null)

  const editNoteInputRef = React.useRef(null)

  const noteFileInputRef = React.useRef(null)

  const noteUploadTargetRef = React.useRef('new')

  const evSummaryInputRef = React.useRef(null)

  const evFileInputRef = React.useRef(null)

  const specSecRef = React.useRef(null)

  const subtasksSecRef = React.useRef(null)

  const evidencesSecRef = React.useRef(null)

  const chatsSecRef = React.useRef(null)

  const linksSecRef = React.useRef(null)

  const timelineSecRef = React.useRef(null)

  titleRef.current = title

  isSpecLayoutRef.current = isSpecLayout

  drawerEditingSpecRef.current = drawerEditingSpec

  const isSectionCollapsed = key => Boolean(collapsedSections[key])

  const toggleSection = key => setCollapsedSections(prev => ({ ...prev, [key]: !prev[key] }))

  const expandSection = key => setCollapsedSections(prev => (prev[key] ? { ...prev, [key]: false } : prev))

  const clearSpecTimers = React.useCallback(() => {
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current)
      autosaveTimerRef.current = null
    }
    if (savedBadgeTimerRef.current) {
      clearTimeout(savedBadgeTimerRef.current)
      savedBadgeTimerRef.current = null
    }
    if (detailSavedTimerRef.current) {
      clearTimeout(detailSavedTimerRef.current)
      detailSavedTimerRef.current = null
    }
    if (titleDebounceRef.current) {
      clearTimeout(titleDebounceRef.current)
      titleDebounceRef.current = null
    }
    if (asBuiltFlashTimerRef.current) {
      clearTimeout(asBuiltFlashTimerRef.current)
      asBuiltFlashTimerRef.current = null
    }
  }, [])

  const markDetailSaveState = React.useCallback(next => {
    if (detailSavedTimerRef.current) {
      clearTimeout(detailSavedTimerRef.current)
      detailSavedTimerRef.current = null
    }
    detailSaveStateRef.current = next
    setDetailSaveState(next)
    onDetailSaveStateChange?.(next)
    if (next === 'saved') {
      detailSavedTimerRef.current = setTimeout(() => {
        detailSavedTimerRef.current = null
        if (detailSaveStateRef.current === 'saved') {
          detailSaveStateRef.current = 'idle'
          setDetailSaveState('idle')
          onDetailSaveStateChange?.('idle')
        }
      }, 2200)
    }
  }, [onDetailSaveStateChange])

  const updateSpecSaveState = React.useCallback(next => {
    if (savedBadgeTimerRef.current) {
      clearTimeout(savedBadgeTimerRef.current)
      savedBadgeTimerRef.current = null
    }
    specSaveStateRef.current = next
    setSpecSaveState(next)
    onSpecSaveStateChange?.(next)
    if (next === 'saving' || next === 'saved' || next === 'error') {
      markDetailSaveState(next)
    }
    const dirty = next === 'dirty' || next === 'saving' || next === 'error' || next === 'conflict'
    setSpecDirty(dirty)
    onSpecDirtyChange?.(dirty)
    if (next === 'saved') {
      savedBadgeTimerRef.current = setTimeout(() => {
        savedBadgeTimerRef.current = null
        if (specSaveStateRef.current === 'saved') {
          specSaveStateRef.current = 'idle'
          setSpecSaveState('idle')
          onSpecSaveStateChange?.('idle')
        }
      }, 2400)
    }
  }, [markDetailSaveState, onSpecDirtyChange, onSpecSaveStateChange])

  const waitForSpecFlight = React.useCallback(() => {
    if (!saveFlightRef.current.inFlight) return Promise.resolve()
    return new Promise(resolve => { saveFlightRef.current.waiters.push(resolve) })
  }, [])

  const flushSpecSave = React.useCallback(async explicitMd => {
    if (autosaveTimerRef.current) {
      clearTimeout(autosaveTimerRef.current)
      autosaveTimerRef.current = null
    }
    const taskId = lastTaskIdRef.current
    const rawMd = explicitMd !== undefined
      ? explicitMd
      : (editorApiRef.current?.getMarkdown?.() ?? draftDescRef.current)
    const targetMd = String(rawMd ?? '')
    draftDescRef.current = targetMd
    setActiveSpecMd(targetMd)
    onActiveSpecChange?.(targetMd)

    if (specSaveStateRef.current === 'conflict') return false
    if (targetMd === lastSavedDescRef.current && !saveFlightRef.current.inFlight && saveFlightRef.current.pending === null) {
      if (specSaveStateRef.current === 'dirty' || specSaveStateRef.current === 'error') updateSpecSaveState('idle')
      return true
    }

    if (saveFlightRef.current.inFlight) {
      saveFlightRef.current.pending = targetMd
      return new Promise(resolve => { saveFlightRef.current.waiters.push(resolve) })
    }

    saveFlightRef.current.inFlight = true
    let mdToSave = targetMd
    let overallOk = true
    try {
      while (mdToSave !== null) {
        if (lastTaskIdRef.current !== taskId) { overallOk = false; break }
        if (mdToSave === lastSavedDescRef.current) {
          mdToSave = saveFlightRef.current.pending
          saveFlightRef.current.pending = null
          continue
        }
        updateSpecSaveState('saving')
        const res = await tb.execOp({
          action: 'update_task',
          taskId,
          expectedVersion: latestVersionRef.current,
          description: mdToSave,
        })
        if (lastTaskIdRef.current !== taskId) { overallOk = false; break }
        if (!res.ok) {
          overallOk = false
          saveFlightRef.current.pending = null
          if (tb.isConflictResult(res)) {
            setConflict(true)
            updateSpecSaveState('conflict')
          } else {
            updateSpecSaveState('error')
            showToast(`${t('specSaveError')}: ${res.message}`, 'error')
          }
          break
        }
        const returnedTask = res.data?.result?.task
          ?? res.data?.state?.tasks?.find(tk => tk.id === taskId)
          ?? store.getSnapshot().state?.tasks?.find(tk => tk.id === taskId)
        if (returnedTask && Number.isFinite(returnedTask.version)) {
          latestVersionRef.current = Math.max(latestVersionRef.current, returnedTask.version)
        } else {
          latestVersionRef.current += 1
        }
        lastSavedDescRef.current = mdToSave
        setConflict(false)
        setExternalNotice(false)
        if (saveFlightRef.current.pending !== null && saveFlightRef.current.pending !== lastSavedDescRef.current) {
          mdToSave = saveFlightRef.current.pending
          saveFlightRef.current.pending = null
        } else {
          saveFlightRef.current.pending = null
          mdToSave = null
        }
      }
      if (overallOk && lastTaskIdRef.current === taskId) {
        if (draftDescRef.current === lastSavedDescRef.current) updateSpecSaveState('saved')
        else updateSpecSaveState('dirty')
      }
    } finally {
      saveFlightRef.current.inFlight = false
      const waiters = saveFlightRef.current.waiters.splice(0)
      for (const resolve of waiters) resolve(overallOk)
    }
    return overallOk
  }, [onActiveSpecChange, showToast, updateSpecSaveState])

  const handleSpecChange = React.useCallback(nextMd => {
    const normalized = String(nextMd ?? '')
    draftDescRef.current = normalized
    setActiveSpecMd(normalized)
    onActiveSpecChange?.(normalized)
    if (specSaveStateRef.current === 'conflict') return
    if (normalized === lastSavedDescRef.current && !saveFlightRef.current.inFlight && saveFlightRef.current.pending === null) {
      if (autosaveTimerRef.current) {
        clearTimeout(autosaveTimerRef.current)
        autosaveTimerRef.current = null
      }
      if (specSaveStateRef.current === 'dirty') updateSpecSaveState('idle')
      return
    }
    if (!saveFlightRef.current.inFlight) updateSpecSaveState('dirty')
    if (autosaveTimerRef.current) clearTimeout(autosaveTimerRef.current)
    autosaveTimerRef.current = setTimeout(() => {
      autosaveTimerRef.current = null
      void flushSpecSave()
    }, 900)
  }, [flushSpecSave, onActiveSpecChange, updateSpecSaveState])

  const handleEditorDirtyChange = React.useCallback(dirty => {
    if (!dirty && draftDescRef.current === lastSavedDescRef.current && specSaveStateRef.current === 'dirty') {
      updateSpecSaveState('idle')
    }
  }, [updateSpecSaveState])

  const handleToggleReadChecklist = React.useCallback(async idx => {
    if (hardBusy) return
    const baseMd = draftDescRef.current ?? task.description ?? ''
    const nextMd = toggleMarkdownChecklistItem(baseMd, idx)
    if (nextMd === null || nextMd === baseMd) return
    draftDescRef.current = nextMd
    setActiveSpecMd(nextMd)
    onActiveSpecChange?.(nextMd)
    const ok = await flushSpecSave(nextMd)
    if (!ok) {
      draftDescRef.current = lastSavedDescRef.current
      setActiveSpecMd(lastSavedDescRef.current)
      onActiveSpecChange?.(lastSavedDescRef.current)
    }
  }, [flushSpecSave, hardBusy, onActiveSpecChange, task.description])

  React.useEffect(() => {
    if (isSpecLayout && initialEditSpec) {
      const raf = typeof window !== 'undefined' && window.requestAnimationFrame
        ? window.requestAnimationFrame(() => editorApiRef.current?.focus?.())
        : 0
      return () => { if (raf) window.cancelAnimationFrame(raf) }
    }
    return undefined
  }, [isSpecLayout, initialEditSpec, editSpecNonce])

  React.useEffect(() => () => {
    clearSpecTimers()
    if (
      (isSpecLayoutRef.current || drawerEditingSpecRef.current)
      && draftDescRef.current !== lastSavedDescRef.current
      && specSaveStateRef.current !== 'conflict'
      && !saveFlightRef.current.inFlight
    ) {
      void tb.execOp({
        action: 'update_task',
        taskId: lastTaskIdRef.current,
        expectedVersion: latestVersionRef.current,
        description: draftDescRef.current,
      })
    }
    onSpecDirtyChange?.(false)
    onSpecSaveStateChange?.('idle')
    onDetailSaveStateChange?.('idle')
  }, [clearSpecTimers, onDetailSaveStateChange, onSpecDirtyChange, onSpecSaveStateChange])

  React.useEffect(() => {
    if (lastTaskIdRef.current !== task.id) {
      clearSpecTimers()
      saveFlightRef.current = { inFlight: false, pending: null, waiters: [] }
      lastTaskIdRef.current = task.id
      latestVersionRef.current = task.version
      lastSavedDescRef.current = task.description
      draftDescRef.current = task.description
      baseTitleRef.current = task.title
      setTitle(task.title)
      setActiveSpecMd(task.description)
      onActiveSpecChange?.(task.description)
      setOptimisticTask(null)
      setOptimisticSubtasks({})
      setSpecTelemetry(null)
      setDrawerEditingSpec(false)
      updateSpecSaveState('idle')
      markDetailSaveState('idle')
      setConfirmReload(false)
      setConfirmUnlinkTarget(null)
      setConflict(false)
      setExternalNotice(false)
      setPendingProjectId(null)
      setSubtaskComposerOpen(false)
      setNewSubtaskText('')
      setEditingSubId(null)
      setEditingSubTitle('')
      setNoteComposerOpen(false)
      setNoteText('')
      setEditNoteId(null)
      setConfirmDelNoteId(null)
      setConfirmDelSubId(null)
      setSessionsExpanded(false)
      setCompactMoreOpen(false)
      setPickerState(null)
      setPreviewTarget(null)
      setEvComposerOpen(false)
      setEvEditId(null)
      setEvCustomKind('')
      setEvSummary('')
      setEvUri('')
      setEvUriOpen(false)
      setEvAttachments([])
      setEvUploading(false)
      setEvError(null)
      setNoteUploading(false)
      setAsBuiltFlash(false)
      setPendingForceComplete(null)
      setPendingUnmetDepsStart(null)
    } else {
      const titleWasDirty = titleRef.current.trim() !== baseTitleRef.current
      baseTitleRef.current = task.title
      if (!titleWasDirty) setTitle(task.title)

      if (task.description === lastSavedDescRef.current) {
        if (task.version > latestVersionRef.current) {
          latestVersionRef.current = task.version
        }
      } else {
        const localSpecDirty = draftDescRef.current !== lastSavedDescRef.current
          || saveFlightRef.current.inFlight
          || saveFlightRef.current.pending !== null
        if (!localSpecDirty) {
          if (task.version > latestVersionRef.current) latestVersionRef.current = task.version
          lastSavedDescRef.current = task.description
          draftDescRef.current = task.description
          setActiveSpecMd(task.description)
          onActiveSpecChange?.(task.description)
          setExternalNotice(false)
          setConflict(false)
          if (specSaveStateRef.current !== 'idle') updateSpecSaveState('idle')
        } else {
          setExternalNotice(true)
        }
      }
    }
  }, [task.id, task.version, task.title, task.description, clearSpecTimers, markDetailSaveState, onActiveSpecChange, updateSpecSaveState])

  const mutate = React.useCallback(async (op, toastMsg = null) => {
    const isMoveOp = Boolean(op && (op.action === 'update_task' || op.action === 'move_task') && op.statusId)
    if (isMoveOp) {
      const targetTask = tasksById.get(op.taskId) ?? (op.taskId === task.id ? task : null)
      const curSt = targetTask ? stageById.get(targetTask.statusId) : null
      const nextSt = stageById.get(op.statusId)
      if (targetTask && nextSt?.category === 'started' && curSt?.category === 'unstarted' && op._confirmUnmetDeps !== true) {
        const pMap = new Map(state.projects.map(p => [p.id, p]))
        const dInfo = getTaskDependenciesInfo(targetTask, tasksById, stageById, pMap)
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
    setBusy(true)
    markDetailSaveState('saving')
    let nextOp = op && Object.hasOwn(op, '_confirmUnmetDeps')
      ? Object.fromEntries(Object.entries(op).filter(([k]) => k !== '_confirmUnmetDeps'))
      : op
    if (nextOp && nextOp.taskId === task.id && (nextOp.action === 'update_task' || nextOp.action === 'delete_task' || nextOp.action === 'publish_spec' || nextOp.action === 'add_evidence' || nextOp.action === 'delete_evidence')) {
      await waitForSpecFlight()
      if (Object.hasOwn(nextOp, 'expectedVersion')) {
        nextOp = { ...nextOp, expectedVersion: latestVersionRef.current }
      }
    }
    const res = await tb.execOp(nextOp)
    setBusy(false)
    if (!res.ok) {
      if (res.code === 'missing_evidences' && nextOp && nextOp.forceComplete !== true) {
        markDetailSaveState('idle')
        const targetTask = tasksById.get(nextOp.taskId) ?? (nextOp.taskId === task.id ? task : null)
        const missing = targetTask ? getMissingRequiredEvidences(state, targetTask, nextOp.projectId ?? targetTask.projectId) : []
        setPendingForceComplete({
          op: nextOp,
          ...tb.taskDisplay(state, targetTask, nextOp),
          missing: missing.length > 0 ? missing : [res.message],
          toastMsg,
        })
        return false
      }
      if (tb.isConflictResult(res)) {
        setConflict(true)
        markDetailSaveState('error')
        if (isSpecLayoutRef.current || drawerEditingSpecRef.current) updateSpecSaveState('conflict')
      } else {
        markDetailSaveState('error')
        showToast(`${t('opFailed')}: ${res.message}`, 'error')
      }
      return false
    }
    if (nextOp?.taskId === task.id) {
      const returnedTask = res.data?.result?.task
        ?? res.data?.state?.tasks?.find(tk => tk.id === task.id)
        ?? store.getSnapshot().state?.tasks?.find(tk => tk.id === task.id)
      if (returnedTask && Number.isFinite(returnedTask.version)) {
        latestVersionRef.current = Math.max(latestVersionRef.current, returnedTask.version)
      }
    }
    setConflict(false)
    markDetailSaveState('saved')
    tb.notifyMutation(showToast, state, res, nextOp, toastMsg)
    return true
  }, [task, state, tasksById, stageById, markDetailSaveState, waitForSpecFlight, showToast, updateSpecSaveState])

  const mutateTaskOptimistic = React.useCallback(async (patch, op, toastMsg = null) => {
    setOptimisticTask(prev => ({ ...prev, ...patch }))
    const ok = await mutate(op, toastMsg)
    setOptimisticTask(prev => {
      if (!prev) return null
      const next = { ...prev }
      for (const key of Object.keys(patch)) delete next[key]
      return Object.keys(next).length > 0 ? next : null
    })
    return ok
  }, [mutate])

  const titleDirty = title.trim() !== task.title

  React.useLayoutEffect(() => {
    const el = titleInputRef.current
    if (!el) return
    const resize = () => {
      el.style.height = '0px'
      el.style.height = `${Math.max(el.scrollHeight + el.offsetHeight - el.clientHeight, isSpecLayout ? 40 : 34)}px`
    }
    resize()
    const raf = typeof window !== 'undefined' && window.requestAnimationFrame ? window.requestAnimationFrame(resize) : 0
    if (typeof ResizeObserver !== 'function') {
      return () => { if (raf) window.cancelAnimationFrame(raf) }
    }
    let width = el.clientWidth
    const observer = new ResizeObserver(() => {
      if (width !== el.clientWidth) { width = el.clientWidth; resize() }
    })
    observer.observe(el)
    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      observer.disconnect()
    }
  }, [title, task.id, isSpecLayout])

  const saveTitle = React.useCallback(async () => {
    if (titleDebounceRef.current) {
      clearTimeout(titleDebounceRef.current)
      titleDebounceRef.current = null
    }
    if (savingTitleRef.current) return true
    const trimmed = titleRef.current.trim()
    if (!trimmed) { setTitle(task.title); return true }
    if (trimmed === baseTitleRef.current) return true
    savingTitleRef.current = true
    try {
      const ok = await mutate({ action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, title: trimmed })
      if (ok) {
        baseTitleRef.current = trimmed
        setTitle(trimmed)
        setExternalNotice(false)
      }
      return ok
    } finally {
      savingTitleRef.current = false
    }
  }, [mutate, task.id, task.title])

  const handleTitleChange = e => {
    const next = e.target.value.replace(/[\r\n]+/g, ' ')
    setTitle(next)
    if (titleDebounceRef.current) clearTimeout(titleDebounceRef.current)
    if (next.trim() && next.trim() !== baseTitleRef.current) {
      titleDebounceRef.current = setTimeout(() => {
        titleDebounceRef.current = null
        void saveTitle()
      }, 650)
    }
  }

  const focusBodyFromTitle = React.useCallback(() => {
    if (isSpecLayoutRef.current) {
      editorApiRef.current?.focus?.('start')
      return
    }
    setDrawerEditingSpec(true)
    const raf = typeof window !== 'undefined' && window.requestAnimationFrame
      ? window.requestAnimationFrame(() => editorApiRef.current?.focus?.('start'))
      : 0
    if (!raf) editorApiRef.current?.focus?.('start')
  }, [])

  const copySpecDraft = React.useCallback(async () => {
    const text = String(editorApiRef.current?.getMarkdown?.() ?? draftDescRef.current ?? '')
    if (!text) return
    if (await copyToClipboard(text)) showToast(t('specCopiedDraft'))
    else showToast(t('opFailed'), 'error')
  }, [showToast])

  const copySpecMarkdown = React.useCallback(async explicitMd => {
    const text = explicitMd !== undefined
      ? String(explicitMd ?? '')
      : String(editorApiRef.current?.getMarkdown?.() ?? draftDescRef.current ?? task.description ?? '')
    if (!text) return
    if (await copyToClipboard(text)) showToast(t('specCopiedMd'))
    else showToast(t('opFailed'), 'error')
  }, [showToast, task.description])

  const handleReload = async () => {
    clearSpecTimers()
    setHardBusy(true)
    setBusy(true)
    try { await store.refresh?.({ force: true }) } catch {}
    setBusy(false)
    setHardBusy(false)
    const fresh = store.getSnapshot().state?.tasks?.find(tk => tk.id === task.id)
    if (fresh) {
      latestVersionRef.current = fresh.version
      lastSavedDescRef.current = fresh.description
      draftDescRef.current = fresh.description
      baseTitleRef.current = fresh.title
      setTitle(fresh.title)
      setActiveSpecMd(fresh.description)
      onActiveSpecChange?.(fresh.description)
    }
    setOptimisticTask(null)
    setOptimisticSubtasks({})
    updateSpecSaveState('idle')
    markDetailSaveState('idle')
    setEditorNonce(n => n + 1)
    setConflict(false)
    setExternalNotice(false)
  }

  const requestReload = () => {
    if (hardBusy) return
    if (specDirty || titleDirty) {
      setConfirmReload(true)
      return
    }
    void handleReload()
  }

  const advanceToStage = React.useCallback(async targetStage => {
    if (!targetStage || targetStage.id === effStatusId || busy) return false
    return mutateTaskOptimistic(
      { statusId: targetStage.id },
      { action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, statusId: targetStage.id },
      tf('specMovedStage', { stage: displayStageName(targetStage.name) }),
    )
  }, [busy, effStatusId, mutateTaskOptimistic, task.id])

  const executePublishSpec = React.useCallback(async () => {
    if (syncSpecBusy || hardBusy) return false
    setSyncSpecBusy(true)
    try {
      const res = await tb.execOp({ action: 'publish_spec', taskId: task.id })
      if (!res.ok) {
        showToast(`${t('opFailed')}: ${res.message}`, 'error')
        return false
      }
      const pubRev = res.data?.result?.publishedSpecRev ?? res.data?.result?.task?.publishedSpecRev ?? task.specRev ?? 1
      const returnedTask = res.data?.result?.task
      if (returnedTask && Number.isFinite(returnedTask.version)) {
        latestVersionRef.current = Math.max(latestVersionRef.current, returnedTask.version)
      }
      showToast(tf('syncSpecDone', { rev: pubRev }))
      return true
    } finally {
      setSyncSpecBusy(false)
    }
  }, [syncSpecBusy, hardBusy, task.id, task.specRev, showToast])

  const handlePublishSpec = React.useCallback(async () => {
    if (syncSpecBusy || hardBusy) return false
    setSyncSpecBusy(true)
    try {
      await saveTitle()
      if (isSpecLayoutRef.current || drawerEditingSpecRef.current) {
        const saved = await flushSpecSave()
        if (!saved) return false
      }
    } finally {
      setSyncSpecBusy(false)
    }
    const latestTask = store.getSnapshot().state?.tasks?.find(tk => tk.id === task.id) ?? task
    const curTitle = String(titleRef.current ?? latestTask.title ?? '')
    const curDesc = String(editorApiRef.current?.getMarkdown?.() ?? draftDescRef.current ?? latestTask.description ?? '')
    const diffs = []
    if (typeof latestTask.publishedTitle === 'string' && latestTask.publishedTitle !== curTitle) {
      diffs.push({ path: `${identifier} · ${t('fTitle')}`, oldText: latestTask.publishedTitle, newText: curTitle })
    }
    if (typeof latestTask.publishedDescription === 'string' && latestTask.publishedDescription !== curDesc) {
      diffs.push({ path: `${identifier} · Spec`, oldText: latestTask.publishedDescription, newText: curDesc })
    }
    const missing = tb.missingBaseline(latestTask)
    if (missing || (diffs.length > 0 && DiffBlock)) {
      const nextRev = Number.isInteger(latestTask.specRev) && latestTask.specRev >= 1 ? latestTask.specRev : 1
      setConfirmPublishSpec({ rev: nextRev, diffs, missing })
      return true
    }
    return executePublishSpec()
  }, [syncSpecBusy, hardBusy, saveTitle, flushSpecSave, task, identifier, executePublishSpec])

  const applyAsBuiltPreview = React.useCallback(async preview => {
    if (!preview || asBuiltBusy || hardBusy) return false
    setAsBuiltBusy(true)
    try {
      const json = await tb.requestAsBuilt(task.id, { applySection: true, section: preview.section, source: preview.source })
      await store.refresh?.({ force: true })
      const updated = json?.task ?? store.getSnapshot().state?.tasks?.find(tk => tk.id === task.id)
      if (updated) {
        latestVersionRef.current = Math.max(latestVersionRef.current, updated.version ?? latestVersionRef.current)
        lastSavedDescRef.current = updated.description ?? ''
        draftDescRef.current = updated.description ?? ''
        setActiveSpecMd(updated.description ?? '')
        onActiveSpecChange?.(updated.description ?? '')
        setEditorNonce(n => n + 1)
        if (isSpecLayoutRef.current || drawerEditingSpecRef.current) {
          if (typeof window !== 'undefined' && window.requestAnimationFrame) {
            window.requestAnimationFrame(() => {
              window.requestAnimationFrame(() => {
                if (editorApiRef.current?.scrollToAsBuilt) editorApiRef.current.scrollToAsBuilt()
                else specSecRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'end' })
              })
            })
          }
        } else {
          specSecRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' })
          if (typeof window !== 'undefined' && window.requestAnimationFrame) {
            window.requestAnimationFrame(() => {
              setAsBuiltFlash(true)
              if (asBuiltFlashTimerRef.current) clearTimeout(asBuiltFlashTimerRef.current)
              asBuiltFlashTimerRef.current = setTimeout(() => {
                asBuiltFlashTimerRef.current = null
                setAsBuiltFlash(false)
              }, 1800)
            })
          }
        }
      }
      showToast(t(json?.source === 'llm' ? 'asBuiltSavedLlm' : 'asBuiltSavedFallback'))
      return true
    } catch (error) {
      showToast(`${t('asBuiltFailed')}: ${error?.message || String(error)}`, 'error')
      return false
    } finally {
      setAsBuiltBusy(false)
    }
  }, [asBuiltBusy, hardBusy, task.id, onActiveSpecChange, showToast])

  const handleGenerateAsBuilt = React.useCallback(async () => {
    if (asBuiltBusy || hardBusy) return false
    setAsBuiltBusy(true)
    try {
      await saveTitle()
      if (isSpecLayoutRef.current || drawerEditingSpecRef.current) {
        const saved = await flushSpecSave()
        if (!saved) return false
      }
      const json = await tb.requestAsBuilt(task.id, { dryRun: true })
      setAsBuiltPreview({
        section: json.section,
        source: json.source || 'fallback',
        previousDescription: json.previousDescription ?? '',
        proposedDescription: json.proposedDescription ?? '',
      })
      return true
    } catch (error) {
      showToast(`${t('asBuiltFailed')}: ${error?.message || String(error)}`, 'error')
      return false
    } finally {
      setAsBuiltBusy(false)
    }
  }, [asBuiltBusy, hardBusy, saveTitle, flushSpecSave, task.id, showToast])

  const openSubtaskComposer = React.useCallback(() => {
    expandSection('subtasks')
    setSubtaskComposerOpen(true)
    const focusNow = () => {
      subtasksSecRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' })
      subtaskInputRef.current?.focus({ preventScroll: true })
    }
    if (typeof window !== 'undefined' && window.requestAnimationFrame) {
      window.requestAnimationFrame(focusNow)
    } else {
      focusNow()
    }
  }, [])

  React.useEffect(() => {
    if (!workspaceApiRef) return
    workspaceApiRef.current = {
      flushBeforeLeave: async () => {
        await saveTitle()
        if (specSaveStateRef.current === 'conflict' || specSaveStateRef.current === 'error') return false
        const curMd = String(editorApiRef.current?.getMarkdown?.() ?? draftDescRef.current ?? '')
        if (curMd === lastSavedDescRef.current && !saveFlightRef.current.inFlight && saveFlightRef.current.pending === null) {
          return true
        }
        return flushSpecSave(curMd)
      },
      getSaveState: () => specSaveStateRef.current,
      getActiveMarkdown: () => String(editorApiRef.current?.getMarkdown?.() ?? draftDescRef.current ?? ''),
      copySpecMarkdown,
      copySpecDraft,
      advanceToStage,
      publishSpec: handlePublishSpec,
      generateAsBuilt: handleGenerateAsBuilt,
      focusEditor: pos => editorApiRef.current?.focus?.(pos),
      openSubtaskComposer,
    }
    return () => {
      if (workspaceApiRef) workspaceApiRef.current = null
    }
  }, [workspaceApiRef, saveTitle, flushSpecSave, copySpecMarkdown, copySpecDraft, advanceToStage, handlePublishSpec, handleGenerateAsBuilt, openSubtaskComposer])

  React.useEffect(() => {
    setSubtaskOrderOverride(null)
    setSmartPasteItem(null)
    setActiveHeadingIdx(0)
    if (smartPasteTimerRef.current) {
      clearTimeout(smartPasteTimerRef.current)
      smartPasteTimerRef.current = null
    }
  }, [task.id])

  React.useEffect(() => () => {
    if (smartPasteTimerRef.current) clearTimeout(smartPasteTimerRef.current)
  }, [])

  React.useEffect(() => {
    if (!isSpecLayout) {
      setWideContainerOk(false)
      return undefined
    }
    const el = specBodyRef.current
    const measure = () => {
      const w = el?.clientWidth || (typeof window !== 'undefined' ? window.innerWidth : 0)
      setWideContainerOk(w >= 1120)
    }
    measure()
    if (el && typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(measure)
      ro.observe(el)
      return () => ro.disconnect()
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', measure)
      return () => window.removeEventListener('resize', measure)
    }
    return undefined
  }, [isSpecLayout])

  const handleChangeDueDate = React.useCallback(async nextDue => {
    const prevDue = effDueAt ?? null
    const cleanNext = nextDue || null
    if (cleanNext === prevDue) return
    const ok = await mutateTaskOptimistic(
      { dueAt: cleanNext },
      { action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, dueAt: cleanNext },
    )
    if (ok && pushUndo) {
      pushUndo({
        label: t('undoDueChanged'),
        undoOp: { action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, dueAt: prevDue },
      })
    }
  }, [effDueAt, mutateTaskOptimistic, task.id, pushUndo])

  const handleSplitSelectionToSubtask = React.useCallback(async ({ title: subTitle, description: subDesc = '' }) => {
    const cleanTitle = String(subTitle ?? '').trim()
    if (!cleanTitle) return null
    const defaultStage = projectStages.find(s => s.category === 'unstarted') ?? projectStages[0]
    const res = await tb.execOp({
      action: 'create_task',
      projectId: task.projectId,
      parentTaskId: task.id,
      title: cleanTitle,
      ...(subDesc ? { description: subDesc } : {}),
      ...(defaultStage ? { statusId: defaultStage.id } : {}),
    })
    if (!res.ok) {
      showToast(`${t('opFailed')}: ${res.message}`, 'error')
      return null
    }
    const created = res.data?.result?.task ?? null
    const ident = res.data?.result?.identifier
      ?? (created ? `${project?.key ?? 'TASK'}-${created.number}` : '')
    expandSection('subtasks')
    if (created?.id && pushUndo) {
      pushUndo({
        label: tf('undoSubtaskSplit', { id: ident || cleanTitle }),
        undoOp: { action: 'delete_task', taskId: created.id, expectedVersion: created.version ?? 1 },
      })
    } else {
      showToast(tf('undoSubtaskSplit', { id: ident || cleanTitle }))
    }
    return created ? { id: created.id, identifier: ident, title: created.title } : null
  }, [projectStages, task.projectId, task.id, project?.key, pushUndo, showToast])

  const handleSmartPasteGithub = React.useCallback(rawText => {
    const parsed = detailKit?.extractGithubUrlFromText?.(rawText)
    if (!parsed) return
    const existingLinks = Array.isArray(task.links) ? task.links : []
    if (existingLinks.some(l => l.ref === parsed.url)) return
    setSmartPasteItem(parsed)
    if (smartPasteTimerRef.current) clearTimeout(smartPasteTimerRef.current)
    smartPasteTimerRef.current = setTimeout(() => {
      setSmartPasteItem(null)
      smartPasteTimerRef.current = null
    }, 6000)
  }, [detailKit, task.links])

  const handleAttachSmartPaste = React.useCallback(async item => {
    if (!item || smartPasteBusy) return
    setSmartPasteBusy(true)
    try {
      const res = await tb.execOp({
        action: 'link_resource',
        taskId: task.id,
        kind: 'github',
        ref: item.url,
        title: item.title,
        subtype: item.subtype,
      })
      if (res.ok) {
        expandSection('links')
        setSmartPasteItem(null)
        if (smartPasteTimerRef.current) {
          clearTimeout(smartPasteTimerRef.current)
          smartPasteTimerRef.current = null
        }
        showToast(t('linkAdded'))
      } else {
        showToast(`${t('opFailed')}: ${res.message}`, 'error')
      }
    } finally {
      setSmartPasteBusy(false)
    }
  }, [smartPasteBusy, task.id, showToast])

  const handleReorderSubtask = React.useCallback(async (fromIdx, toIdx) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= subtasks.length || toIdx >= subtasks.length) return
    const nextList = [...subtasks]
    const [moved] = nextList.splice(fromIdx, 1)
    nextList.splice(toIdx, 0, moved)
    const nextOrderIds = nextList.map(s => s.id)
    const prevOrderIds = subtasks.map(s => s.id)
    setSubtaskOrderOverride(nextOrderIds)
    const neighbor = nextList[toIdx > fromIdx ? toIdx - 1 : toIdx + 1]
    if (neighbor && neighbor.statusId === moved.statusId) {
      const stagePeers = state.tasks
        .filter(tk => tk.statusId === moved.statusId && tk.id !== moved.id)
        .toSorted((a, b) => (a.position - b.position) || (a.createdAt - b.createdAt))
      const neighborStageIdx = stagePeers.findIndex(tk => tk.id === neighbor.id)
      if (neighborStageIdx >= 0) {
        const targetPos = toIdx > fromIdx ? neighborStageIdx + 1 : neighborStageIdx
        const prevPos = moved.position
        const ok = await mutate({
          action: 'update_task',
          taskId: moved.id,
          expectedVersion: moved.version,
          position: targetPos,
        })
        if (ok) {
          setSubtaskOrderOverride(null)
          if (pushUndo) {
            pushUndo({
              label: t('undoSubtaskReordered'),
              undoOp: { action: 'update_task', taskId: moved.id, expectedVersion: moved.version, position: prevPos },
            })
          }
        } else {
          setSubtaskOrderOverride(prevOrderIds)
        }
      }
    }
  }, [subtasks, state.tasks, mutate, pushUndo])

  const handleDeleteSubtaskOptimistic = React.useCallback(async (sub, subIdent) => {
    if (!sub || busy) return
    const ok = await mutate({ action: 'delete_task', taskId: sub.id, expectedVersion: sub.version })
    if (!ok) return
    setConfirmDelSubId(null)
    if (pushUndo) {
      pushUndo({
        label: tf('undoSubtaskDeleted', { id: subIdent }),
        undoOp: {
          action: 'create_task',
          projectId: sub.projectId,
          parentTaskId: sub.parentTaskId ?? task.id,
          title: sub.title,
          description: sub.description || '',
          statusId: sub.statusId,
          priority: sub.priority || 'none',
          ...(sub.dueAt ? { dueAt: sub.dueAt } : {}),
          ...(Array.isArray(sub.labelIds) && sub.labelIds.length > 0 ? { labelIds: sub.labelIds } : {}),
        },
      })
    } else {
      showToast(t('taskDeleted'))
    }
  }, [busy, mutate, pushUndo, task.id, showToast])

  React.useEffect(() => {
    if (!detailActionsRef) return undefined
    detailActionsRef.current = {
      openSubtaskComposer,
      openDepPicker: () => depAddTriggerRef.current?.click?.(),
      setDueDate: next => void handleChangeDueDate(next),
      publishSpec: () => void handlePublishSpec(),
      flushSpec: () => flushSpecSave(),
      getActiveMarkdown: () => editorApiRef.current?.getMarkdown?.() ?? draftDescRef.current ?? task.description ?? '',
      focusEditor: () => {
        if (isSpecLayoutRef.current) editorApiRef.current?.focus?.()
        else {
          setDrawerEditingSpec(true)
          if (typeof window !== 'undefined' && window.requestAnimationFrame) {
            window.requestAnimationFrame(() => editorApiRef.current?.focus?.())
          }
        }
      },
      dismissLayer: () => {
        if (smartPasteItem) { setSmartPasteItem(null); return true }
        if (editorApiRef.current?.dismissFloating?.()) return true
        if (editingSubId) { setEditingSubId(null); setEditingSubTitle(''); return true }
        if (subtaskComposerOpen && !newSubtaskText.trim()) { setSubtaskComposerOpen(false); return true }
        if (evComposerOpen) { setEvComposerOpen(false); setEvEditId(null); return true }
        if (editNoteId) { setEditNoteId(null); setEditNoteText(''); return true }
        if (noteComposerOpen && !noteText.trim()) { setNoteComposerOpen(false); return true }
        if (drawerEditingSpec) {
          void flushSpecSave().then(() => setDrawerEditingSpec(false))
          return true
        }
        return false
      },
    }
    return () => {
      if (detailActionsRef) detailActionsRef.current = null
    }
  }, [
    detailActionsRef, openSubtaskComposer, handleChangeDueDate, handlePublishSpec, flushSpecSave,
    task.description, smartPasteItem, editingSubId, subtaskComposerOpen, newSubtaskText,
    evComposerOpen, editNoteId, noteComposerOpen, noteText, drawerEditingSpec,
  ])

  return {
    activeHeadingIdx, activePatchTarget, activeSessionId, activeSpecMd, applyAsBuiltPreview,
    asBuiltBusy, asBuiltFlash, asBuiltPreview, availLabels, availSkills, busy, canEmbedChat,
    canUploadImage, capabilities, chatsSecRef, className, compactMoreOpen, confirmDelNoteId,
    confirmDelSubId, confirmPublishSpec, confirmReload, confirmUnlinkTarget, conflict,
    copySpecDraft, copySpecMarkdown, currentStage, depAddTriggerRef, detailKit,
    detailSaveState, draftDescRef, dragOverSubId, dragSubId, drawerEditingSpec,
    drawerEditingSpecRef, editNoteId, editNoteInputRef, editNoteText, editingSubId,
    editingSubTitle, editorApiRef, editorNonce, effDueAt, effLabelIds, effPriority,
    effStatusId, evAttachments, evComposerOpen, evCustomKind, evEditId, evError,
    evFileInputRef, evKind, evSummary, evSummaryInputRef, evUploading, evUri, evUriOpen,
    evidencesSecRef, executePublishSpec, expandSection, externalNotice, flushSpecSave,
    focusBodyFromTitle, handleAttachSmartPaste, handleChangeDueDate,
    handleDeleteSubtaskOptimistic, handleEditorDirtyChange, handleGenerateAsBuilt,
    handlePublishSpec, handleReload, handleReorderSubtask, handleSmartPasteGithub,
    handleSpecChange, handleSplitSelectionToSubtask, handleTitleChange,
    handleToggleReadChecklist, hardBusy, identifier, initialEditSpec, isClosedTask,
    isNarrowSpec, isSectionCollapsed, isSpecLayout, isSpecLayoutRef, latestVersionRef,
    linksSecRef, mutate, mutateTaskOptimistic, newSubtaskText, noteComposerOpen,
    noteFileInputRef, noteInputRef, noteText, noteUploadTargetRef, noteUploading,
    onActiveSpecChange, onCopyId, onDeleteTask, onFocusEmbeddedSession, onOpenPatch,
    onOpenSession, onOpenSpecView, onOpenStartChat, onPreviewImage, onQuickSnapshotPatch,
    onRunPrimary, onSelectSessionId, onSelectTask, onTaskContextMenu, openSubtaskComposer,
    parentProj, parentTask, pendingForceComplete, pendingProjectId, pendingUnmetDepsStart,
    pickerState, previewTarget, primaryAction, primaryActionLabel, primaryBusy, project,
    projectStages, pushUndo, railOpen, requestReload, runtime, saveTitle,
    scrollContainerRef, sessionsExpanded, setActiveHeadingIdx, setActiveSpecMd,
    setAsBuiltPreview, setAvailSkills, setCompactMoreOpen, setConfirmDelNoteId,
    setConfirmDelSubId, setConfirmPublishSpec, setConfirmReload, setConfirmUnlinkTarget,
    setDragOverSubId, setDragSubId, setDrawerEditingSpec, setEditNoteId, setEditNoteText,
    setEditingSubId, setEditingSubTitle, setEditorNonce, setEvAttachments,
    setEvComposerOpen, setEvCustomKind, setEvEditId, setEvError, setEvKind, setEvSummary,
    setEvUploading, setEvUri, setEvUriOpen, setNewSubtaskText, setNoteComposerOpen,
    setNoteText, setNoteUploading, setOptimisticSubtasks, setPendingForceComplete,
    setPendingProjectId, setPendingUnmetDepsStart, setPickerState, setPreviewTarget,
    setSessionsExpanded, setSkillsLoadedKey, setSkillsLoading, setSmartPasteItem,
    setSpecTelemetry, setSubtaskComposerOpen, setTitle, showInlineSaveBadge, showToast,
    skillsLoadedKey, skillsLoading, smartPasteBusy, smartPasteItem, snapshotPatchBusy,
    specBodyRef, specDirty, specSaveState, specSecRef, specTelemetry, stageById, state,
    subRenameInputRef, subtaskComposerOpen, subtaskInputRef, subtasks, subtasksDone,
    subtasksSecRef, syncSpecBusy, task, tasksById, timelineSecRef, title, titleDebounceRef,
    titleDirty, titleInputRef, titleRef, titleSentinelRef, toggleSection, wideContainerOk,
  }
}
