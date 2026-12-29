import { IconSkillOutlineRegular, IconSparkleRegular } from '@deepseek-ai/dsh-client-ui-primitives'
import {
  EVIDENCE_KIND_RE,
  PRESET_EVIDENCE_KINDS,
  PRIORITY_ORDER,
  React,
  copyToClipboard,
  h,
} from './client.constants.js'
import {
  ARTIFACT_ID_RE,
  MAX_ATTACHMENTS_PER_EVIDENCE,
  MAX_DEPENDS_ON,
  PATCH_EXT_RE,
  PriorityIcon,
  StageIcon,
  collectDownstreamDependentIds,
  completionTarget,
  encodeResourceUri,
  extractAllTaskImageUrls,
  extractInlineImageUrls,
  extractSpecChecklist,
  extractTaskSkillNames,
  getMissingRequiredEvidences,
  getTaskDependenciesInfo,
  hasAsBuiltSection,
  hasUnpublishedSpec,
  insertSkillTokenIntoMarkdown,
  isHttpUrl,
  isReviewOrDoneStage,
  normalizeChecklistKey,
  parseResourceUri,
  removeSkillTokenFromMarkdown,
  resolveImageSrc,
  resolveResourceAbsPath,
  sortLinkedSessionIds,
  stagesForProject,
} from './client.helpers.js'

export function useTaskDetailsActions(detailState, tb) {
  const { t, tf, displayStageName, displayProjectName } = tb

  const {
    activeSessionId, activeSpecMd, availLabels, availSkills, busy, canUploadImage, capabilities,
    currentStage, draftDescRef, drawerEditingSpecRef, editNoteInputRef, editNoteText,
    editingSubTitle, editorApiRef, effLabelIds, effPriority, effStatusId, evAttachments,
    evCustomKind, evEditId, evKind, evSummary, evSummaryInputRef, evUploading, evUri,
    expandSection, flushSpecSave, hardBusy, isSpecLayoutRef, latestVersionRef, mutate,
    mutateTaskOptimistic, newSubtaskText, noteInputRef, noteText, onActiveSpecChange,
    onOpenPatch, onPreviewImage, onSelectTask, project, projectStages, pushUndo, runtime,
    setActiveSpecMd, setAvailSkills, setEditNoteId, setEditNoteText, setEditingSubId,
    setEditingSubTitle, setEditorNonce, setEvAttachments, setEvComposerOpen,
    setEvCustomKind, setEvEditId, setEvError, setEvKind, setEvSummary, setEvUploading,
    setEvUri, setEvUriOpen, setNewSubtaskText, setNoteComposerOpen, setNoteText,
    setNoteUploading, setOptimisticSubtasks, setPendingProjectId, setPickerState,
    setPreviewTarget, setSkillsLoadedKey, setSkillsLoading, showToast, skillsLoadedKey,
    specTelemetry, stageById, state, subRenameInputRef, subtaskInputRef, subtasks, task,
    tasksById,
  } = detailState

  const skillContextKey = `${task.projectId || ''}|${project?.cwd || ''}|${activeSessionId || ''}`

  const loadAvailableSkills = React.useCallback(async () => {
    if (skillsLoadedKey === skillContextKey && availSkills.length > 0) return
    setSkillsLoading(true)
    try {
      const list = await tb.fetchAvailableSkills({
        projectId: task.projectId,
        cwd: project?.cwd || '',
        sessionId: activeSessionId || task.primarySessionId || task.sessionIds[0] || '',
      })
      setAvailSkills(Array.isArray(list) ? list : [])
      setSkillsLoadedKey(skillContextKey)
    } finally {
      setSkillsLoading(false)
    }
  }, [availSkills.length, skillsLoadedKey, skillContextKey, task.projectId, project?.cwd, activeSessionId, task.primarySessionId, task.sessionIds])

  React.useEffect(() => {
    if (!activeSpecMd || !activeSpecMd.includes('/')) return
    if (skillsLoadedKey === skillContextKey) return
    void loadAvailableSkills()
  }, [activeSpecMd, skillContextKey, skillsLoadedKey, loadAvailableSkills])

  const knownSkillSet = React.useMemo(
    () => (availSkills.length > 0 ? new Set(availSkills.map(s => s.name)) : null),
    [availSkills],
  )

  const taskSkills = React.useMemo(
    () => extractTaskSkillNames(activeSpecMd, knownSkillSet),
    [activeSpecMd, knownSkillSet],
  )

  const addTaskSkill = React.useCallback(async skillName => {
    if (!skillName || hardBusy) return
    const curMd = String(editorApiRef.current?.getMarkdown?.() ?? draftDescRef.current ?? task.description ?? '')
    const nextMd = insertSkillTokenIntoMarkdown(curMd, skillName)
    if (nextMd === curMd) return
    draftDescRef.current = nextMd
    setActiveSpecMd(nextMd)
    onActiveSpecChange?.(nextMd)
    const ok = await flushSpecSave(nextMd)
    if (ok && (isSpecLayoutRef.current || drawerEditingSpecRef.current)) setEditorNonce(n => n + 1)
  }, [flushSpecSave, hardBusy, onActiveSpecChange, task.description])

  const removeTaskSkill = React.useCallback(async skillName => {
    if (!skillName || hardBusy) return
    const curMd = String(editorApiRef.current?.getMarkdown?.() ?? draftDescRef.current ?? task.description ?? '')
    const nextMd = removeSkillTokenFromMarkdown(curMd, skillName)
    if (nextMd === curMd) return
    draftDescRef.current = nextMd
    setActiveSpecMd(nextMd)
    onActiveSpecChange?.(nextMd)
    const ok = await flushSpecSave(nextMd)
    if (ok && (isSpecLayoutRef.current || drawerEditingSpecRef.current)) setEditorNonce(n => n + 1)
  }, [flushSpecSave, hardBusy, onActiveSpecChange, task.description])

  const toggleLabel = async id => {
    if (busy) return
    const nextIds = effLabelIds.includes(id)
      ? effLabelIds.filter(x => x !== id)
      : [...effLabelIds, id]
    await mutateTaskOptimistic(
      { labelIds: nextIds },
      { action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, labelIds: nextIds },
    )
  }

  const createAndAddLabel = async name => {
    if (!name || busy) return false
    return mutate({
      action: 'update_task',
      taskId: task.id,
      expectedVersion: latestVersionRef.current,
      addLabels: [name],
      autoCreateLabels: true,
    })
  }

  const countOtherTasksWithLabel = labelId => {
    let count = 0
    for (const tk of state.tasks) {
      if (tk.id !== task.id && tk.labelIds.includes(labelId)) count += 1
    }
    return count
  }

  const deleteLabelNow = async labelId => {
    if (busy) return false
    return mutate({ action: 'delete_label', labelId }, t('labelDeleted'))
  }

  const addSubtask = async () => {
    const text = newSubtaskText.trim()
    if (!text || busy) return
    const ok = await mutate({ action: 'add_subtask', parentTaskId: task.id, title: text })
    if (ok) {
      setNewSubtaskText('')
      const raf = typeof window !== 'undefined' && window.requestAnimationFrame
        ? window.requestAnimationFrame(() => subtaskInputRef.current?.focus({ preventScroll: true }))
        : 0
      if (!raf) subtaskInputRef.current?.focus({ preventScroll: true })
    }
  }

  const mutateSubtaskOptimistic = async (sub, patch, op) => {
    setOptimisticSubtasks(prev => ({ ...prev, [sub.id]: { ...prev[sub.id], ...patch } }))
    const ok = await mutate(op)
    setOptimisticSubtasks(prev => {
      if (!prev[sub.id]) return prev
      const next = { ...prev }
      delete next[sub.id]
      return next
    })
    return ok
  }

  const toggleSubtask = async sub => {
    if (busy) return
    const subStages = stagesForProject(state, sub.projectId)
    const curStage = stageById.get(sub.statusId)
    const isDone = curStage?.category === 'completed'
    const target = completionTarget(subStages, isDone)
    if (!target || target.id === sub.statusId) return
    await mutateSubtaskOptimistic(
      sub,
      { statusId: target.id },
      { action: 'update_task', taskId: sub.id, expectedVersion: sub.version, statusId: target.id },
    )
  }

  const changeSubtaskStage = async (sub, nextStageId) => {
    if (busy || !nextStageId || nextStageId === sub.statusId) return
    await mutateSubtaskOptimistic(
      sub,
      { statusId: nextStageId },
      { action: 'update_task', taskId: sub.id, expectedVersion: sub.version, statusId: nextStageId },
    )
  }

  const startSubtaskRename = sub => {
    if (busy) return
    setEditingSubId(sub.id)
    setEditingSubTitle(sub.title)
    const raf = typeof window !== 'undefined' && window.requestAnimationFrame
      ? window.requestAnimationFrame(() => {
        subRenameInputRef.current?.focus({ preventScroll: true })
        subRenameInputRef.current?.select?.()
      })
      : 0
    if (!raf) subRenameInputRef.current?.focus({ preventScroll: true })
  }

  const commitSubtaskRename = async sub => {
    const nextTitle = editingSubTitle.trim()
    setEditingSubId(null)
    setEditingSubTitle('')
    if (!nextTitle || nextTitle === sub.title) return
    await mutateSubtaskOptimistic(
      sub,
      { title: nextTitle },
      { action: 'update_task', taskId: sub.id, expectedVersion: sub.version, title: nextTitle },
    )
  }

  const addNote = async () => {
    const body = noteText.trim()
    if (!body || busy) return
    const ok = await mutate({ action: 'add_note', taskId: task.id, body })
    if (ok) {
      setNoteText('')
      setNoteComposerOpen(false)
    }
  }

  const saveEditNote = async noteId => {
    const body = editNoteText.trim()
    if (!body || busy) return
    const ok = await mutate({ action: 'update_note', taskId: task.id, noteId, body }, t('noteUpdated'))
    if (ok) { setEditNoteId(null); setEditNoteText('') }
  }

  const taskLinks = Array.isArray(task.links) ? task.links : []

  const taskEvidences = Array.isArray(task.evidences) ? task.evidences : []

  const missingTitle = item => !item.title?.trim() || item.title === item.ref

  const unnamedArtifact = item => item.kind === 'artifact' && missingTitle(item)

  const needsTitles = taskLinks.some(unnamedArtifact) || taskEvidences.some(ev => ev.attachments?.some(unnamedArtifact))

  const [artifactTitles, setArtifactTitles] = React.useState(null)

  React.useEffect(() => {
    if (!needsTitles) return
    let active = true
    void tb.fetchArtifactList().then(({ items }) => {
      if (active) setArtifactTitles(new Map(items.map(m => [m.id, m.title])))
    })
    return () => { active = false }
  }, [task.id, needsTitles])

  const resourceTitle = item => {
    if (!missingTitle(item)) return item.title
    if (item.kind === 'artifact') return artifactTitles?.get(item.ref) || item.ref
    if (item.kind === 'url') {
      try { return new URL(item.ref).hostname || item.ref } catch { return item.ref }
    }
    return item.ref.split(/[\\/]/).pop() || item.ref
  }

  const requiredEvidences = Array.isArray(project?.requiredEvidences) ? project.requiredEvidences : []

  const missingEvidences = React.useMemo(
    () => getMissingRequiredEvidences(state, task),
    [state, task],
  )

  const requiredEvidenceSet = React.useMemo(() => new Set(requiredEvidences), [requiredEvidences])

  const verifiedRequiredCount = requiredEvidences.length - missingEvidences.length

  const taskHasUnpublishedSpec = hasUnpublishedSpec(state, task)

  const taskHasAsBuilt = hasAsBuiltSection(activeSpecMd || task.description)

  const canShowAsBuilt = isReviewOrDoneStage(currentStage) || task.sessionIds.length > 0 || Boolean(project?.cwd)

  const evidenceKindChoices = React.useMemo(() => {
    const ordered = []
    const seen = new Set()
    for (const k of missingEvidences) {
      if (!seen.has(k)) { seen.add(k); ordered.push({ kind: k, required: true, missing: true }) }
    }
    for (const k of requiredEvidences) {
      if (!seen.has(k)) { seen.add(k); ordered.push({ kind: k, required: true, missing: false }) }
    }
    for (const k of PRESET_EVIDENCE_KINDS) {
      if (!seen.has(k)) { seen.add(k); ordered.push({ kind: k, required: false, missing: false }) }
    }
    return ordered
  }, [missingEvidences, requiredEvidences])

  const openEvidenceComposer = (preferredKind, existingEv = null) => {
    expandSection('evidences')
    if (existingEv) {
      setEvEditId(existingEv.id)
      if (evidenceKindChoices.some(item => item.kind === existingEv.kind)) {
        setEvKind(existingEv.kind)
        setEvCustomKind('')
      } else {
        setEvKind('__custom__')
        setEvCustomKind(existingEv.kind || '')
      }
      setEvSummary(existingEv.summary || '')
      setEvUri(existingEv.uri || '')
      setEvUriOpen(Boolean(existingEv.uri))
      setEvAttachments(Array.isArray(existingEv.attachments) ? existingEv.attachments.map(a => ({ ...a })) : [])
    } else {
      const nextKind = preferredKind || missingEvidences[0] || requiredEvidences[0] || PRESET_EVIDENCE_KINDS[0]
      setEvEditId(null)
      setEvKind(nextKind)
      setEvCustomKind('')
      setEvSummary('')
      setEvUri('')
      setEvUriOpen(false)
      setEvAttachments([])
    }
    setEvError(null)
    setEvComposerOpen(true)
    const raf = typeof window !== 'undefined' && window.requestAnimationFrame
      ? window.requestAnimationFrame(() => evSummaryInputRef.current?.focus({ preventScroll: true }))
      : 0
    if (!raf) evSummaryInputRef.current?.focus({ preventScroll: true })
  }

  const closeEvidenceComposer = () => {
    setEvComposerOpen(false)
    setEvEditId(null)
    setEvSummary('')
    setEvUri('')
    setEvUriOpen(false)
    setEvCustomKind('')
    setEvAttachments([])
    setEvError(null)
  }

  const addEvidenceAttachment = React.useCallback(item => {
    if (!item || !item.ref) return
    const kind = ['image', 'artifact', 'file', 'url'].includes(item.kind) ? item.kind : 'file'
    const clean = {
      kind,
      ref: String(item.ref).trim(),
      ...(item.title ? { title: String(item.title).trim() } : {}),
      ...((kind === 'file' || kind === 'image') && item.cwd ? { cwd: String(item.cwd).trim() } : {}),
    }
    if (!clean.ref) return
    setEvAttachments(prev => {
      const key = `${clean.kind}:${clean.ref}`
      if (prev.some(x => `${x.kind}:${x.ref}` === key)) return prev
      if (prev.length >= MAX_ATTACHMENTS_PER_EVIDENCE) {
        showToast(t('evidenceAttachmentsMax'), 'error')
        return prev
      }
      return [...prev, clean]
    })
  }, [showToast])

  const removeEvidenceAttachment = idx => {
    setEvAttachments(prev => prev.filter((_, i) => i !== idx))
  }

  const uploadEvidenceImages = async files => {
    if (!canUploadImage || !files || files.length === 0 || busy) return
    if (evAttachments.length >= MAX_ATTACHMENTS_PER_EVIDENCE) {
      showToast(t('evidenceAttachmentsMax'), 'error')
      return
    }
    setEvUploading(true)
    try {
      const room = Math.max(0, MAX_ATTACHMENTS_PER_EVIDENCE - evAttachments.length)
      const batch = files.slice(0, room)
      if (files.length > room) showToast(t('evidenceAttachmentsMax'), 'error')
      for (const file of batch) {
        try {
          const asset = await tb.uploadTaskImage(file)
          addEvidenceAttachment({ kind: 'image', ref: asset.url, title: asset.name || '' })
        } catch (err) {
          showToast(`${t('composerImageFailed')}: ${err?.message || String(err)}`, 'error')
        }
      }
    } finally {
      setEvUploading(false)
    }
  }

  const submitEvidence = async () => {
    if (busy || evUploading) return
    const resolvedKind = (evKind === '__custom__' ? evCustomKind : evKind).trim().toLowerCase()
    if (!EVIDENCE_KIND_RE.test(resolvedKind)) {
      setEvError(t('customEvidenceInvalid'))
      return
    }
    const summary = evSummary.trim()
    if (!summary) return
    setEvError(null)
    const cleanAttachments = evAttachments.slice(0, MAX_ATTACHMENTS_PER_EVIDENCE).map(att => ({
      kind: att.kind,
      ref: att.ref,
      ...(att.title ? { title: att.title } : {}),
      ...((att.kind === 'file' || att.kind === 'image') && att.cwd ? { cwd: att.cwd } : {}),
    }))
    const ok = await mutate({
      action: 'add_evidence',
      taskId: task.id,
      expectedVersion: latestVersionRef.current,
      ...(evEditId ? { evidenceId: evEditId } : {}),
      kind: resolvedKind,
      summary,
      uri: evUri.trim() || null,
      attachments: cleanAttachments,
      author: 'user',
    }, t(evEditId ? 'evidenceUpdated' : 'evidenceAdded'))
    if (ok) closeEvidenceComposer()
  }

  const insertNoteSnippet = (target, snippet) => {
    if (!snippet) return
    const el = target === 'edit' ? editNoteInputRef.current : noteInputRef.current
    const setVal = target === 'edit' ? setEditNoteText : setNoteText
    setVal(cur => {
      if (el && typeof el.selectionStart === 'number') {
        const start = el.selectionStart
        const end = el.selectionEnd ?? start
        const lead = start > 0 && !/[\s\n]/.test(cur[start - 1]) ? ' ' : ''
        const trail = end < cur.length && !/[\s\n]/.test(cur[end]) ? ' ' : ''
        const next = `${cur.slice(0, start)}${lead}${snippet}${trail}${cur.slice(end)}`
        const nextPos = start + lead.length + snippet.length + trail.length
        if (typeof window !== 'undefined' && window.requestAnimationFrame) {
          window.requestAnimationFrame(() => {
            el.focus()
            el.setSelectionRange(nextPos, nextPos)
          })
        }
        return next
      }
      return cur.trim() ? `${cur.trimEnd()}\n\n${snippet}` : snippet
    })
  }

  const uploadNoteImages = async (files, target) => {
    if (!canUploadImage || !files || files.length === 0 || busy) return
    setNoteUploading(target)
    try {
      const snippets = []
      for (const file of files) {
        try {
          const asset = await tb.uploadTaskImage(file)
          const alt = String(asset.alt || asset.name || '').replace(/[[\]]/g, '')
          snippets.push(`![${alt}](${asset.url})`)
        } catch (err) {
          showToast(`${t('composerImageFailed')}: ${err?.message || String(err)}`, 'error')
        }
      }
      if (snippets.length > 0) insertNoteSnippet(target, snippets.join('\n\n'))
    } finally {
      setNoteUploading(false)
    }
  }

  const insertResourceIntoNote = (target, item) => {
    if (!item || !item.ref) return
    if (item.kind === 'image' && item.rawUrl) {
      const alt = String(item.title || item.ref).replace(/[[\]]/g, '')
      insertNoteSnippet(target, `![${alt}](${item.rawUrl})`)
      return
    }
    const href = encodeResourceUri({
      kind: item.kind,
      ref: item.ref,
      title: item.title,
      cwd: item.cwd,
    })
    const label = String(item.title || item.ref).replace(/([[\]])/g, '\\$1')
    insertNoteSnippet(target, `[${label}](${href})`)
  }

  const handleDeleteEvidence = async evidenceId => {
    if (busy) return
    await mutate({
      action: 'delete_evidence',
      taskId: task.id,
      expectedVersion: latestVersionRef.current,
      evidenceId,
    }, t('evidenceDeleted'))
  }

  const handleCopyEvidenceUri = async uri => {
    if (!uri) return
    if (await copyToClipboard(uri)) showToast(t('linkCopiedPath'))
    else showToast(t('opFailed'), 'error')
  }

  const selectedLabels = React.useMemo(
    () => effLabelIds.map(id => availLabels.find(l => l.id === id)).filter(Boolean),
    [effLabelIds, availLabels],
  )

  const specChecklist = React.useMemo(() => extractSpecChecklist(activeSpecMd), [activeSpecMd])

  const specChecklistTotal = specTelemetry?.checklistTotal ?? specChecklist.length

  const specChecklistDone = specTelemetry?.checklistDone ?? specChecklist.filter(item => item.checked).length

  const specImageUrls = React.useMemo(() => extractInlineImageUrls(activeSpecMd), [activeSpecMd])

  const allTaskImages = React.useMemo(
    () => extractAllTaskImageUrls(task, activeSpecMd, project?.cwd || ''),
    [task, activeSpecMd, project?.cwd],
  )

  const importableChecklistItems = React.useMemo(() => {
    if (specChecklist.length === 0) return []
    const existingKeys = new Set(subtasks.map(s => normalizeChecklistKey(s.title)))
    const seen = new Set()
    const out = []
    for (const item of specChecklist) {
      if (item.checked) continue
      const key = normalizeChecklistKey(item.text)
      if (!key || existingKeys.has(key) || seen.has(key)) continue
      seen.add(key)
      out.push(item)
    }
    return out
  }, [specChecklist, subtasks])

  const handleCreateSubtasksFromSpec = async () => {
    if (importableChecklistItems.length === 0 || busy) return
    const batch = importableChecklistItems.slice(0, 20)
    const ok = await mutate({
      action: 'bulk_create',
      projectId: task.projectId,
      parentTaskId: task.id,
      items: batch.map(item => ({ title: item.text })),
    })
    if (ok) showToast(tf('specSubtasksSplitToast', { n: batch.length }))
  }

  const handleLinkResource = async payload => {
    const res = await tb.execOp({
      action: 'link_resource',
      taskId: task.id,
      ...payload,
    })
    if (!res.ok) {
      showToast(`${t('opFailed')}: ${res.message}`, 'error')
      return false
    }
    expandSection('links')
    return true
  }

  const handleUnlinkResource = async link => {
    if (busy) return
    await mutate({ action: 'unlink_resource', taskId: task.id, linkId: link.id }, t('linkRemoved'))
  }

  const handleCopyLinkRef = async link => {
    const val = (link.kind === 'artifact' || link.kind === 'github')
      ? link.ref
      : resolveResourceAbsPath(link.ref, link.cwd || project?.cwd || capabilities?.boardRoot || '', capabilities?.homeDir || '')
    if (await copyToClipboard(val || link.ref)) showToast(t('linkCopiedPath'))
    else showToast(t('opFailed'), 'error')
  }

  const openRichResource = React.useCallback(item => {
    if (!item || !item.ref) return
    if (item.kind === 'task') {
      onSelectTask?.(item.ref)
      return
    }
    const baseCwd = item.cwd || project?.cwd || capabilities?.boardRoot || ''
    if (item.kind === 'url' || item.kind === 'github') {
      if (isHttpUrl(item.ref)) {
        if (typeof window !== 'undefined' && typeof window.open === 'function') {
          window.open(item.ref, '_blank', 'noopener,noreferrer')
        }
      } else {
        void copyToClipboard(item.ref).then(ok => {
          if (ok) showToast(t('linkCopiedPath'))
        })
      }
      return
    }
    if (item.kind === 'image') {
      const src = resolveImageSrc(item.ref, baseCwd)
      if (src) onPreviewImage?.({ src, alt: item.title || item.ref })
      return
    }
    if (item.kind === 'artifact') {
      if (!ARTIFACT_ID_RE.test(item.ref)) {
        showToast(t('linkArtifactInvalid'), 'error')
        return
      }
      const sessionId = activeSessionId || task.primarySessionId || task.sessionIds[0] || undefined
      if (tb.navigatePanel?.('artifacts', { artifactId: item.ref, sessionId })) return
      void copyToClipboard(item.ref).then(ok => showToast(t(ok ? 'linkArtifactMissing' : 'linkArtifactUnavailable'), 'error'))
      return
    }
    if (PATCH_EXT_RE.test(item.ref) && typeof onOpenPatch === 'function') {
      onOpenPatch({
        kind: 'file',
        path: item.ref,
        cwd: baseCwd,
        title: item.title || item.ref,
      })
      return
    }
    setPreviewTarget({ path: item.ref, cwd: baseCwd, title: item.title || item.ref })
  }, [activeSessionId, task.primarySessionId, task.sessionIds, onSelectTask, project?.cwd, capabilities?.boardRoot, onPreviewImage, onOpenPatch, showToast])

  const handleOpenResourceUri = React.useCallback(href => {
    const parsed = parseResourceUri(href)
    if (parsed) openRichResource(parsed)
  }, [openRichResource])

  const handlePickResourceForSpec = React.useCallback((initialTab, onPicked) => {
    setPickerState({
      mode: 'pick',
      initialTab: initialTab || 'artifact',
      allowImages: true,
      onPicked: item => {
        const href = encodeResourceUri({
          kind: item.kind,
          ref: item.ref,
          title: item.title,
          cwd: item.cwd,
        })
        onPicked?.({ ...item, href })
      },
    })
  }, [])

  const handleOpenLink = link => openRichResource(link)

  const openNoteComposer = () => {
    expandSection('notes')
    setNoteComposerOpen(true)
    const raf = typeof window !== 'undefined' && window.requestAnimationFrame
      ? window.requestAnimationFrame(() => noteInputRef.current?.focus({ preventScroll: true }))
      : 0
    if (!raf) noteInputRef.current?.focus({ preventScroll: true })
  }

  const orderedSessionIds = React.useMemo(
    () => sortLinkedSessionIds(task.sessionIds, task.primarySessionId, runtime),
    [task.sessionIds, task.primarySessionId, runtime],
  )

  const projectByIdLocal = React.useMemo(
    () => new Map(state.projects.map(p => [p.id, p])),
    [state.projects],
  )

  const depInfo = React.useMemo(
    () => getTaskDependenciesInfo(task, tasksById, stageById, projectByIdLocal),
    [task, tasksById, stageById, projectByIdLocal],
  )

  const depExcludedIds = React.useMemo(() => {
    const currentDeps = Array.isArray(task.dependsOn) ? task.dependsOn : []
    const downstream = collectDownstreamDependentIds(state.tasks, task.id)
    return [...new Set([...currentDeps, ...downstream])]
  }, [state.tasks, task.id, task.dependsOn])

  const dependentTasks = React.useMemo(() => (
    state.tasks
      .filter(tk => Array.isArray(tk.dependsOn) && tk.dependsOn.includes(task.id))
      .map(tk => {
        const st = stageById.get(tk.statusId) ?? null
        const proj = projectByIdLocal.get(tk.projectId) ?? null
        return {
          task: tk,
          id: tk.id,
          identifier: `${proj?.key ?? 'TASK'}-${tk.number}`,
          stage: st,
          isDone: st?.category === 'completed',
          isCancelled: st?.category === 'cancelled',
        }
      })
  ), [state.tasks, task.id, stageById, projectByIdLocal])

  const addDependency = depId => {
    if (!depId || busy) return
    void mutate({
      action: 'update_task',
      taskId: task.id,
      expectedVersion: latestVersionRef.current,
      addDependsOn: [depId],
    })
  }

  const removeDependency = async depId => {
    if (!depId || busy) return
    const depEntry = depInfo.dependsOn.find(d => d.id === depId)
    const ok = await mutate({
      action: 'update_task',
      taskId: task.id,
      expectedVersion: latestVersionRef.current,
      removeDependsOn: [depId],
    })
    if (ok && pushUndo) {
      pushUndo({
        label: tf('undoDepRemoved', { id: depEntry?.identifier || depId }),
        undoOp: {
          action: 'update_task',
          taskId: task.id,
          expectedVersion: latestVersionRef.current,
          addDependsOn: [depId],
        },
      })
    }
  }

  const atDepLimit = depInfo.dependsOn.length >= MAX_DEPENDS_ON

  const depStageBadge = (_tk, entry) => (entry.stage ? displayStageName(entry.stage.name) : null)

  const stageMenuItems = React.useMemo(() => projectStages.map(s => ({
    key: s.id,
    label: displayStageName(s.name),
    keywords: `${s.name} ${s.category}`,
    icon: h(StageIcon, { category: s.category, color: s.color, size: 13 }),
    onSelect: async () => {
      if (s.id !== effStatusId) {
        const prevStatusId = effStatusId
        const ok = await mutateTaskOptimistic(
          { statusId: s.id },
          { action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, statusId: s.id },
        )
        if (ok && pushUndo) {
          pushUndo({
            label: tf('undoStageChanged', { stage: displayStageName(s.name) }),
            undoOp: { action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, statusId: prevStatusId },
          })
        }
      }
    },
  })), [projectStages, effStatusId, mutateTaskOptimistic, task.id, pushUndo])

  const priorityMenuItems = React.useMemo(() => PRIORITY_ORDER.map(p => ({
    key: p,
    label: t(`prio_${p}`),
    keywords: p,
    icon: h(PriorityIcon, { priority: p, size: 12 }),
    onSelect: async () => {
      if (p !== effPriority) {
        const prevPriority = effPriority
        const ok = await mutateTaskOptimistic(
          { priority: p },
          { action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, priority: p },
        )
        if (ok && pushUndo) {
          pushUndo({
            label: tf('undoPriorityChanged', { priority: t(`prio_${p}`) }),
            undoOp: { action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, priority: prevPriority },
          })
        }
      }
    },
  })), [effPriority, mutateTaskOptimistic, task.id, pushUndo])

  const projectMenuItems = React.useMemo(() => state.projects.map(p => ({
    key: p.id,
    label: displayProjectName(p.name),
    meta: p.key,
    keywords: `${p.name} ${p.key}`,
    icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
    onSelect: () => {
      if (p.id !== task.projectId) setPendingProjectId(p.id)
      else setPendingProjectId(null)
    },
  })), [state.projects, task.projectId])

  const skillMenuItems = React.useMemo(() => {
    const picked = new Set(taskSkills)
    const rows = availSkills
      .filter(s => s && s.name && !picked.has(s.name))
      .map(s => ({
        key: s.name,
        label: `/${s.name}`,
        meta: s.description ? String(s.description).slice(0, 42) : '',
        keywords: `${s.name} ${s.description || ''}`,
        icon: h(IconSkillOutlineRegular || IconSparkleRegular, { size: 13 }),
        onSelect: () => void addTaskSkill(s.name),
      }))
    return rows
  }, [availSkills, taskSkills, addTaskSkill])

  return {
    addDependency, addEvidenceAttachment, addNote, addSubtask, allTaskImages, atDepLimit,
    canShowAsBuilt, changeSubtaskStage, closeEvidenceComposer, commitSubtaskRename,
    countOtherTasksWithLabel, createAndAddLabel, deleteLabelNow, depExcludedIds, depInfo,
    depStageBadge, dependentTasks, evidenceKindChoices, handleCopyEvidenceUri,
    handleCopyLinkRef, handleCreateSubtasksFromSpec, handleDeleteEvidence,
    handleLinkResource, handleOpenLink, handleOpenResourceUri, handlePickResourceForSpec,
    handleUnlinkResource, importableChecklistItems, insertResourceIntoNote,
    loadAvailableSkills, missingEvidences, missingTitle, openEvidenceComposer,
    openNoteComposer, openRichResource, orderedSessionIds, priorityMenuItems,
    projectMenuItems, removeDependency, removeEvidenceAttachment, removeTaskSkill,
    requiredEvidenceSet, requiredEvidences, resourceTitle, saveEditNote, selectedLabels,
    skillMenuItems, specChecklistDone, specChecklistTotal, specImageUrls, stageMenuItems,
    startSubtaskRename, submitEvidence, taskEvidences, taskHasAsBuilt,
    taskHasUnpublishedSpec, taskLinks, taskSkills, toggleLabel, toggleSubtask,
    uploadEvidenceImages, uploadNoteImages, verifiedRequiredCount,
  }
}
