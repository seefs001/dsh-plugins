import {
  Button,
  HoverCard,
  IconChecklistOutlineRegular,
  IconChevronDownOutlineRegular,
  IconChevronRightOutlineRegular,
  IconCloseOutlineRegular,
  IconCompareSplitOutlineRegular,
  IconCopyOutlineRegular,
  IconDragDotsFillRegular,
  IconEditOutlineRegular,
  IconEyeOutlineRegular,
  IconFolderOpenOutlineRegular,
  IconLinkOutlineRegular,
  IconListPenOutlineRegular,
  IconNewChatOutlineRegular,
  IconPlayOutlineRegular,
  IconPlusOutlineRegular,
  IconRefreshOutlineRegular,
  IconRightUpOutlineRegular,
  IconTrashOutlineRegular,
  Input,
  Modal,
  PathLabel,
  Tag,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { React, h } from './client.constants.js'
import {
  IMAGE_EXT_RE,
  IconImageGlyph,
  MAX_ATTACHMENTS_PER_EVIDENCE,
  PATCH_EXT_RE,
  ResourceIcon,
  StageIcon,
  extractClipboardImageFiles,
  getTaskRuntime,
  isComposingEvent,
  isHttpUrl,
  resolveImageSrc,
  resolveResourceAbsPath,
  resolveTaskSessionId,
  stagesForProject,
} from './client.helpers.js'

export function renderDetailsSecondarySections(detailState, detailActions, detailPrimary, tb) {
  const { store, t, tf, displayStageName, wrapTip } = tb

  const {
    activeSessionId, applyAsBuiltPreview, asBuiltBusy, asBuiltPreview, busy, canEmbedChat,
    canUploadImage, capabilities, confirmDelNoteId, confirmDelSubId, confirmPublishSpec,
    confirmReload, confirmUnlinkTarget, detailKit, draftDescRef, dragOverSubId, dragSubId,
    editNoteId, editNoteInputRef, editNoteText, editingSubId, editingSubTitle, editorApiRef,
    evAttachments, evComposerOpen, evCustomKind, evEditId, evError, evFileInputRef, evKind,
    evSummary, evSummaryInputRef, evUploading, evUri, evUriOpen, evidencesSecRef,
    executePublishSpec, handleDeleteSubtaskOptimistic, handleGenerateAsBuilt, handleReload,
    handleReorderSubtask, hardBusy, identifier, isSectionCollapsed, isSpecLayout,
    linksSecRef, mutate, newSubtaskText, noteComposerOpen, noteFileInputRef, noteInputRef,
    noteText, noteUploadTargetRef, noteUploading, onDeleteTask, onFocusEmbeddedSession,
    onOpenPatch, onOpenSession, onOpenStartChat, onPreviewImage, onSelectTask,
    onTaskContextMenu, openSubtaskComposer, pendingForceComplete, pendingUnmetDepsStart,
    pickerState, previewTarget, project, runtime, setAsBuiltPreview, setConfirmDelNoteId,
    setConfirmDelSubId, setConfirmPublishSpec, setConfirmReload, setConfirmUnlinkTarget,
    setDragOverSubId, setDragSubId, setEditNoteId, setEditNoteText, setEditingSubId,
    setEditingSubTitle, setEvCustomKind, setEvError, setEvKind, setEvSummary, setEvUri,
    setEvUriOpen, setNewSubtaskText, setNoteComposerOpen, setNoteText,
    setPendingForceComplete, setPendingUnmetDepsStart, setPickerState, setPreviewTarget,
    setSubtaskComposerOpen, showToast, stageById, state, subRenameInputRef,
    subtaskComposerOpen, subtaskInputRef, subtasks, subtasksDone, subtasksSecRef,
    syncSpecBusy, task, timelineSecRef, title, titleRef, toggleSection,
  } = detailState

  const {
    addEvidenceAttachment, addNote, addSubtask, allTaskImages, canShowAsBuilt,
    changeSubtaskStage, closeEvidenceComposer, commitSubtaskRename, evidenceKindChoices,
    handleCopyEvidenceUri, handleCopyLinkRef, handleCreateSubtasksFromSpec,
    handleDeleteEvidence, handleLinkResource, handleOpenLink, handleOpenResourceUri,
    handleUnlinkResource, importableChecklistItems, insertResourceIntoNote,
    missingEvidences, missingTitle, openEvidenceComposer, openNoteComposer,
    openRichResource, removeEvidenceAttachment, requiredEvidenceSet, requiredEvidences,
    resourceTitle, saveEditNote, startSubtaskRename, submitEvidence, taskEvidences,
    taskHasAsBuilt, taskLinks, toggleSubtask, uploadEvidenceImages, uploadNoteImages,
    verifiedRequiredCount,
  } = detailActions

  const attachmentTypeLabel = att => {
    if (att.kind === 'artifact') return t('linkTypeArtifact')
    if (att.kind === 'image') return t('linkTypeImage')
    if (att.kind === 'url') return t('linkTypeUrl')
    return t('linkTypeFile')
  }

  const showSubtasksSec = subtasks.length > 0 || subtaskComposerOpen || Boolean(newSubtaskText) || importableChecklistItems.length > 0

  const showEvidencesSec = taskEvidences.length > 0 || requiredEvidences.length > 0 || evComposerOpen

  const showLinksSec = taskLinks.length > 0

  const showNotesSec = task.notes.length > 0 || noteComposerOpen || Boolean(noteText)

  const subtasksCollapsed = isSectionCollapsed('subtasks')

  const evidencesCollapsed = isSectionCollapsed('evidences')

  const linksCollapsed = isSectionCollapsed('links')

  const notesCollapsed = isSectionCollapsed('notes')

  const subtaskPct = subtasks.length > 0 ? Math.round((subtasksDone / subtasks.length) * 100) : 0

  const subtasksNode = showSubtasksSec ? h('section', { ref: subtasksSecRef, className: 'tbp-section tbp-stage-sec' },
    h('div', { className: 'tbp-sec-head' },
      h('button', {
        type: 'button',
        className: 'tbp-sec-collapse-btn',
        'aria-expanded': !subtasksCollapsed,
        'aria-label': t(subtasksCollapsed ? 'expandSection' : 'collapseSection'),
        onClick: () => toggleSection('subtasks'),
      },
      h(subtasksCollapsed ? IconChevronRightOutlineRegular : IconChevronDownOutlineRegular, { size: 12 }),
      h(IconChecklistOutlineRegular, { size: 14 }),
      h('span', { className: 'tbp-sec-title-txt' }, t('sectionSubtasks')),
      subtasks.length > 0 ? h('span', { className: 'tbp-sub-prog-inline' },
        detailKit?.SubtaskProgressRing
          ? h(detailKit.SubtaskProgressRing, { done: subtasksDone, total: subtasks.length, size: 14 })
          : h('span', { className: 'tbp-progress-inline', 'aria-hidden': true },
            h('span', { className: 'tbp-progress-fill', style: { width: `${subtaskPct}%` } })),
        h('span', { className: `tbp-sec-cnt${subtasksDone === subtasks.length ? ' is-ok' : ''}` }, `${subtasksDone}/${subtasks.length}`)) : null),
      h('div', { className: 'tbp-sec-acts' },
        importableChecklistItems.length > 0 ? h('button', {
          type: 'button',
          className: 'tbp-chain-pill',
          disabled: busy,
          onClick: () => void handleCreateSubtasksFromSpec(),
        }, h(IconPlusOutlineRegular, { size: 11 }), tf('specSubtasksFromSpec', { n: importableChecklistItems.length })) : null,
        !subtaskComposerOpen ? h(Button, {
          size: 'sm', variant: 'ghost', disabled: busy,
          icon: h(IconPlusOutlineRegular, { size: 12 }),
          onClick: openSubtaskComposer,
        }, t('addLabelBtn')) : null)),
    !subtasksCollapsed ? h(React.Fragment, null,
      subtasks.length > 0 ? h('div', { className: 'tbp-sub-list' },
        subtasks.map((sub, subIdx) => {
          const subStage = stageById.get(sub.statusId)
          const subStages = stagesForProject(state, sub.projectId)
          const done = subStage?.category === 'completed'
          const subProj = state.projects.find(p => p.id === sub.projectId)
          const subIdent = `${subProj?.key ?? 'TASK'}-${sub.number}`
          const subRt = getTaskRuntime(sub, runtime)
          const subSid = resolveTaskSessionId(sub, runtime)
          const subHasSessions = Boolean(subSid)
          const subHasChildren = state.tasks.some(tk => tk.parentTaskId === sub.id)
          const isConfirmDel = confirmDelSubId === sub.id
          const isRenaming = editingSubId === sub.id
          const isDragOver = dragOverSubId === sub.id && dragSubId && dragSubId !== sub.id
          return h('div', {
            key: sub.id,
            className: `tbp-sub-entry${dragSubId === sub.id ? ' is-dragging' : ''}${isDragOver ? ' is-drop-over' : ''}`,
            draggable: subtasks.length > 1 && !isRenaming,
            onDragStart: e => {
              if (subtasks.length <= 1 || isRenaming) return
              setDragSubId(sub.id)
              if (e.dataTransfer) {
                e.dataTransfer.effectAllowed = 'move'
                e.dataTransfer.setData('text/plain', sub.id)
              }
            },
            onDragOver: e => {
              if (!dragSubId || dragSubId === sub.id) return
              e.preventDefault()
              setDragOverSubId(sub.id)
            },
            onDragLeave: () => {
              if (dragOverSubId === sub.id) setDragOverSubId(null)
            },
            onDrop: e => {
              if (!dragSubId || dragSubId === sub.id) return
              e.preventDefault()
              const fromIdx = subtasks.findIndex(item => item.id === dragSubId)
              setDragSubId(null)
              setDragOverSubId(null)
              if (fromIdx >= 0 && fromIdx !== subIdx) void handleReorderSubtask(fromIdx, subIdx)
            },
            onDragEnd: () => {
              setDragSubId(null)
              setDragOverSubId(null)
            },
          },
          h('div', {
            className: `tbp-sub-row${done ? ' is-done' : ''}`,
            tabIndex: 0,
            onKeyDown: e => {
              if (isComposingEvent(e) || isRenaming) return
              if (e.altKey && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
                if (e.key === 'ArrowUp' && subIdx > 0) {
                  e.preventDefault()
                  e.stopPropagation()
                  void handleReorderSubtask(subIdx, subIdx - 1)
                } else if (e.key === 'ArrowDown' && subIdx < subtasks.length - 1) {
                  e.preventDefault()
                  e.stopPropagation()
                  void handleReorderSubtask(subIdx, subIdx + 1)
                }
              }
            },
            onContextMenu: onTaskContextMenu ? e => onTaskContextMenu(e, sub) : undefined,
          },
          subtasks.length > 1 ? wrapTip(t('subtaskReorderHint'), h('span', {
            className: 'tbp-sub-drag-handle',
            'aria-hidden': true,
          }, IconDragDotsFillRegular ? h(IconDragDotsFillRegular, { size: 12 }) : '⋮⋮'), 'top') : null,
          tb.subtaskCheckbox(sub, subStages, done, toggleSubtask, busy),
            h(tb.SearchableSelectMenu, {
              align: 'start',
              selectedId: sub.statusId,
              disabled: busy,
              searchPlaceholder: t('searchStagePh'),
              items: subStages.map(st => ({
                key: st.id,
                label: displayStageName(st.name),
                keywords: `${st.name} ${st.category}`,
                icon: h(StageIcon, { category: st.category, color: st.color, size: 13 }),
                onSelect: () => void changeSubtaskStage(sub, st.id),
              })),
              trigger: ({ toggle }) => wrapTip(subStage ? displayStageName(subStage.name) : t('subtaskStageAria'), h('button', {
                type: 'button',
                className: 'tbp-sub-stage-btn',
                disabled: busy,
                'aria-label': `${t('subtaskStageAria')}: ${subIdent}`,
                onClick: toggle,
              }, h(StageIcon, { category: subStage?.category ?? 'unstarted', color: subStage?.color, size: 12 })), 'top'),
            }),
            h('span', { className: 'tbp-card-id' }, subIdent),
            isRenaming
              ? h('input', {
                ref: subRenameInputRef,
                type: 'text',
                className: 'tbp-sub-rename-in',
                value: editingSubTitle,
                disabled: busy,
                placeholder: t('subtaskTitlePh'),
                'aria-label': t('renameSubtask'),
                onChange: e => setEditingSubTitle(e.target.value),
                onBlur: () => void commitSubtaskRename(sub),
                onKeyDown: e => {
                  if (isComposingEvent(e)) return
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void commitSubtaskRename(sub)
                  } else if (e.key === 'Escape') {
                    e.preventDefault()
                    e.stopPropagation()
                    setEditingSubId(null)
                    setEditingSubTitle('')
                  }
                },
              })
              : h('button', {
                type: 'button',
                className: `tbp-sub-btn${done ? ' is-done' : ''}`,
                onClick: () => onSelectTask(sub.id),
                onDoubleClick: e => {
                  e.preventDefault()
                  e.stopPropagation()
                  startSubtaskRename(sub)
                },
              }, sub.title),
            h(tb.RuntimeBadge, { rt: subRt, onClick: subRt?.sessionId ? () => onOpenSession?.(subRt.sessionId) : undefined }),
            h('div', { className: 'tbp-row-hover-acts' },
              !isRenaming ? wrapTip(t('renameSubtask'), h('button', {
                type: 'button',
                className: 'tbp-btn',
                'data-ghost': 'true',
                disabled: busy,
                'aria-label': `${t('renameSubtask')}: ${subIdent}`,
                onClick: e => {
                  e.stopPropagation()
                  startSubtaskRename(sub)
                },
              }, h(IconEditOutlineRegular, { size: 12 })), 'top') : null,
              wrapTip(subHasSessions ? t('openChat') : t('specStartSubtaskChat'), h('button', {
                type: 'button',
                className: 'tbp-btn',
                'data-ghost': 'true',
                'aria-label': subHasSessions ? t('openChat') : t('specStartSubtaskChat'),
                onClick: e => {
                  e.stopPropagation()
                  if (subSid) onOpenSession?.(subSid)
                  else onOpenStartChat(sub)
                },
              }, h(subHasSessions ? IconNewChatOutlineRegular : IconPlayOutlineRegular, { size: 12 })), 'top'),
              wrapTip(t('deleteSubtask'), h('button', {
                type: 'button',
                className: 'tbp-btn tbp-sub-del-ghost',
                'data-ghost': 'true',
                disabled: busy,
                'aria-label': `${t('deleteSubtask')}: ${subIdent}`,
                onClick: e => {
                  e.stopPropagation()
                  if (subHasChildren && onDeleteTask) onDeleteTask(sub)
                  else void handleDeleteSubtaskOptimistic(sub, subIdent)
                },
              }, h(IconTrashOutlineRegular, { size: 12 })), 'top'))),
            isConfirmDel ? h('div', { className: 'tbp-confirm-bar' },
              h('span', null, tf('deleteTaskConfirm', { id: subIdent })),
              h('div', { style: { display: 'flex', gap: 6 } },
                h(Button, { size: 'sm', variant: 'outline', onClick: () => setConfirmDelSubId(null) }, t('cancel')),
                h(Button, {
                  size: 'sm', variant: 'primary', className: 'tbp-danger-fill', disabled: busy,
                  onClick: async () => {
                    const ok = await mutate({ action: 'delete_task', taskId: sub.id, expectedVersion: sub.version }, t('taskDeleted'))
                    if (ok) setConfirmDelSubId(null)
                  },
                }, t('delete')))) : null)
        })) : null,
      (subtaskComposerOpen || newSubtaskText)
        ? h('div', { className: 'tbp-inline-add' },
          h(Input, {
            ref: subtaskInputRef,
            className: 'tbp-input',
            value: newSubtaskText,
            disabled: busy,
            placeholder: t('addSubtaskPlaceholder'),
            'aria-label': t('addSubtaskPlaceholder'),
            onChange: e => setNewSubtaskText(e.target.value),
            onBlur: () => { if (!newSubtaskText.trim()) setSubtaskComposerOpen(false) },
            onKeyDown: e => {
              if (isComposingEvent(e)) return
              if (e.key === 'Enter') {
                e.preventDefault()
                void addSubtask()
              } else if (e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
                setNewSubtaskText('')
                setSubtaskComposerOpen(false)
              }
            },
          }),
          h(Button, {
            size: 'sm',
            variant: 'outline',
            disabled: busy || !newSubtaskText.trim(),
            onMouseDown: e => e.preventDefault(),
            onClick: () => void addSubtask(),
          }, t('addSubtaskBtn')))
        : null) : null) : null

  const evidencesNode = showEvidencesSec ? h('section', { ref: evidencesSecRef, className: 'tbp-section tbp-stage-sec' },
    h('div', { className: 'tbp-sec-head' },
      h('button', {
        type: 'button',
        className: 'tbp-sec-collapse-btn',
        'aria-expanded': !evidencesCollapsed,
        'aria-label': t(evidencesCollapsed ? 'expandSection' : 'collapseSection'),
        onClick: () => toggleSection('evidences'),
      },
      h(evidencesCollapsed ? IconChevronRightOutlineRegular : IconChevronDownOutlineRegular, { size: 12 }),
      h(IconChecklistOutlineRegular, { size: 14 }),
      h('span', { className: 'tbp-sec-title-txt' }, t('sectionEvidences')),
      requiredEvidences.length > 0
        ? h(Tag, { tone: missingEvidences.length === 0 ? 'success' : 'warning' }, `${verifiedRequiredCount}/${requiredEvidences.length}`)
        : (taskEvidences.length > 0 ? h('span', { className: 'tbp-sec-cnt' }, taskEvidences.length) : null)),
      h('div', { className: 'tbp-sec-acts' },
        canShowAsBuilt ? wrapTip(t('asBuiltTip'), h(Button, {
          size: 'sm',
          variant: 'ghost',
          disabled: asBuiltBusy || hardBusy,
          icon: h(taskHasAsBuilt ? IconRefreshOutlineRegular : IconListPenOutlineRegular, { size: 12 }),
          onClick: () => void handleGenerateAsBuilt(),
        }, asBuiltBusy ? t('asBuiltRunning') : t(taskHasAsBuilt ? 'asBuiltRefreshBtn' : 'asBuiltWriteBtn'))) : null,
        !evComposerOpen ? h(Button, {
          size: 'sm', variant: 'ghost', disabled: busy,
          icon: h(IconPlusOutlineRegular, { size: 12 }),
          onClick: () => openEvidenceComposer(),
        }, t('addLabelBtn')) : null)),
    !evidencesCollapsed ? h(React.Fragment, null,
      missingEvidences.length > 0 ? h('div', { className: 'tbp-ev-missing-bar' },
        missingEvidences.map(kind => h('button', {
          key: kind,
          type: 'button',
          className: 'tbp-ev-missing-btn',
          disabled: busy,
          onClick: () => openEvidenceComposer(kind),
        }, h(IconPlusOutlineRegular, { size: 10 }), kind))) : null,
      taskEvidences.length > 0 ? h('div', { className: 'tbp-ev-list' },
        taskEvidences.map(ev => {
          const isReq = requiredEvidenceSet.has(ev.kind)
          const imgAtts = []
          const resAtts = []
          const seenKeys = new Set()
          for (const att of Array.isArray(ev.attachments) ? ev.attachments : []) {
            const key = `${att.kind}:${att.ref}`
            if (seenKeys.has(key)) continue
            seenKeys.add(key)
            const defaultFileCwd = project?.cwd || capabilities?.boardRoot || ''
            if (att.kind === 'image' || (att.kind === 'file' && IMAGE_EXT_RE.test(att.ref || ''))) {
              const src = resolveImageSrc(att.ref, att.cwd || defaultFileCwd)
              if (src) imgAtts.push({ ...att, src })
            } else {
              resAtts.push(att)
            }
          }
          if (ev.uri) {
            const defaultFileCwd = project?.cwd || capabilities?.boardRoot || ''
            const uri = String(ev.uri).trim()
            const alreadyIn = [...seenKeys].some(k => k.endsWith(`:${uri}`))
            if (uri && !alreadyIn) {
              if (uri.startsWith('/task-board/asset?id=') || uri.startsWith('/task-board/file-raw?') || IMAGE_EXT_RE.test(uri)) {
                const src = resolveImageSrc(uri, defaultFileCwd)
                if (src) imgAtts.push({ kind: 'image', ref: uri, title: ev.kind, src })
              } else if (isHttpUrl(uri)) {
                resAtts.push({ kind: 'url', ref: uri, title: uri })
              } else {
                resAtts.push({ kind: 'file', ref: uri, title: uri, cwd: defaultFileCwd })
              }
            }
          }
          return h('div', { key: ev.id, className: `tbp-ev-row${evEditId === ev.id && evComposerOpen ? ' is-editing' : ''}` },
            h('div', { className: 'tbp-ev-top' },
              h(Tag, { tone: isReq ? 'success' : 'neutral' }, ev.kind),
              h('span', { className: 'tbp-ev-meta' }, `${t(ev.author === 'agent' ? 'authorAgent' : 'authorUser')} · ${tb.formatAgo(ev.verifiedAt)}`),
              h('div', { className: 'tbp-row-hover-acts tbp-tl-acts' },
                wrapTip(t('evidenceEdit'), h('button', {
                  type: 'button', className: 'tbp-btn', 'data-ghost': 'true', disabled: busy, 'aria-label': t('evidenceEdit'),
                  onClick: () => openEvidenceComposer(ev.kind, ev),
                }, h(IconEditOutlineRegular, { size: 12 })), 'top'),
                ev.uri ? wrapTip(t('evidenceCopyUri'), h('button', {
                  type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('evidenceCopyUri'),
                  onClick: () => void handleCopyEvidenceUri(ev.uri),
                }, h(IconCopyOutlineRegular, { size: 12 })), 'top') : null,
                wrapTip(t('evidenceRemove'), h('button', {
                  type: 'button', className: 'tbp-btn', 'data-ghost': 'true', disabled: busy, 'aria-label': t('evidenceRemove'),
                  onClick: () => void handleDeleteEvidence(ev.id),
                }, h(IconTrashOutlineRegular, { size: 12 })), 'top'))),
            h('div', { className: 'tbp-ev-summary' }, ev.summary),
            imgAtts.length > 0 ? h('div', { className: `tbp-ev-thumbs tbp-ev-gallery${isSpecLayout ? ' is-wide' : ''}` },
              imgAtts.map((att, idx) => h('button', {
                key: `${att.ref}:${idx}`,
                type: 'button',
                className: 'tbp-ev-thumb-btn',
                title: att.title || att.ref,
                onClick: () => onPreviewImage?.({
                  src: att.src,
                  alt: att.title || ev.kind || '',
                  items: imgAtts.map(a => ({ src: a.src, alt: a.title || ev.kind || '' })),
                  index: idx,
                }),
              }, h('img', { src: att.src, alt: att.title || '', loading: 'lazy' })))) : null,
            resAtts.length > 0 ? h('div', { className: 'tbp-ev-atts' },
              resAtts.map((att, idx) => h('button', {
                key: `${att.kind}:${att.ref}:${idx}`,
                type: 'button',
                className: 'tbp-ev-att-chip',
                title: resourceTitle(att) === att.ref ? att.ref : `${resourceTitle(att)} (${att.ref})`,
                onClick: () => openRichResource(att),
              },
              h('span', { className: 'tbp-link-ico' }, h(ResourceIcon, { kind: att.kind, path: att.ref, size: 13 })),
              att.kind === 'file' && !att.title && PathLabel
                ? h(PathLabel, { path: att.ref, className: 'tbp-ev-att-title' })
                : h('span', { className: 'tbp-ev-att-title', title: att.ref }, resourceTitle(att)),
              h(Tag, { tone: att.kind === 'artifact' ? 'info' : 'neutral' }, attachmentTypeLabel(att))))) : null)
        })) : null,
      evComposerOpen ? h('div', {
        className: 'tbp-ev-composer',
        onDragOver: e => { if (canUploadImage && e.dataTransfer?.types?.includes?.('Files')) e.preventDefault() },
        onDrop: e => {
          if (!canUploadImage) return
          const imgs = extractClipboardImageFiles(e.dataTransfer)
          if (imgs.length > 0) {
            e.preventDefault()
            void uploadEvidenceImages(imgs)
          }
        },
      },
      canUploadImage ? h('input', {
        ref: evFileInputRef,
        type: 'file',
        accept: 'image/png,image/jpeg,image/webp,image/gif',
        multiple: true,
        style: { display: 'none' },
        onChange: e => {
          const files = Array.from(e.target.files ?? [])
          e.target.value = ''
          if (files.length > 0) void uploadEvidenceImages(files)
        },
      }) : null,
      h('div', { className: 'tbp-ev-form-row' },
        h(tb.SearchableSelectMenu, {
          align: 'start',
          selectedId: evKind,
          searchPlaceholder: t('searchEvidenceKindPh'),
          disabled: busy,
          items: [
            ...evidenceKindChoices.map(item => ({
              key: item.kind,
              label: item.required ? `${item.kind} (${t('evidenceRequiredTag')})` : item.kind,
              keywords: item.kind,
              onSelect: () => { setEvKind(item.kind); setEvError(null) },
            })),
            '-',
            {
              key: '__custom__',
              label: t('evidenceKindCustom'),
              keywords: 'custom',
              onSelect: () => { setEvKind('__custom__'); setEvError(null) },
            },
          ],
          trigger: ({ toggle }) => h('button', {
            type: 'button',
            className: 'tbp-btn tbp-ev-kind-btn',
            disabled: busy,
            'aria-label': t('evidenceKindLabel'),
            onClick: toggle,
          },
          h('span', { className: 'tbp-kv-mono' }, evKind === '__custom__' ? t('evidenceKindCustom') : evKind),
          h(IconChevronDownOutlineRegular, { size: 11 })),
        }),
        evKind === '__custom__' ? h(Input, {
          className: 'tbp-input',
          value: evCustomKind,
          disabled: busy,
          placeholder: t('customEvidencePh'),
          'aria-label': t('customEvidencePh'),
          onChange: e => { setEvCustomKind(e.target.value); if (evError) setEvError(null) },
          onKeyDown: e => {
            if (isComposingEvent(e)) return
            if (e.key === 'Escape') { e.preventDefault(); closeEvidenceComposer() }
          },
        }) : null),
      h('textarea', {
        ref: evSummaryInputRef,
        className: 'tbp-desc tbp-ev-summary-in',
        rows: 2,
        value: evSummary,
        disabled: busy,
        placeholder: t('evidenceSummaryPh'),
        'aria-label': t('evidenceSummaryPh'),
        onChange: e => setEvSummary(e.target.value),
        onPaste: e => {
          if (!canUploadImage) return
          const imgs = extractClipboardImageFiles(e.clipboardData)
          if (imgs.length > 0) {
            e.preventDefault()
            void uploadEvidenceImages(imgs)
          }
        },
        onKeyDown: e => {
          if (isComposingEvent(e)) return
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && evSummary.trim()) {
            e.preventDefault()
            void submitEvidence()
          } else if (e.key === 'Escape') {
            e.preventDefault()
            closeEvidenceComposer()
          }
        },
      }),
      (evUriOpen || evUri) ? h(Input, {
        className: 'tbp-input',
        value: evUri,
        disabled: busy,
        placeholder: t('evidenceUriPh'),
        'aria-label': t('evidenceUriPh'),
        onChange: e => setEvUri(e.target.value),
        onKeyDown: e => {
          if (isComposingEvent(e)) return
          if (e.key === 'Enter' && evSummary.trim()) {
            e.preventDefault()
            void submitEvidence()
          } else if (e.key === 'Escape') {
            e.preventDefault()
            closeEvidenceComposer()
          }
        },
      }) : null,
      evAttachments.length > 0 ? h('div', { className: 'tbp-ev-staged' },
        evAttachments.map((att, idx) => {
          const isImg = att.kind === 'image' || (att.kind === 'file' && IMAGE_EXT_RE.test(att.ref || ''))
          const src = isImg ? resolveImageSrc(att.ref, att.cwd || project?.cwd || '') : ''
          if (isImg && src) {
            return h('div', { key: `${att.kind}:${att.ref}:${idx}`, className: 'tbp-composer-thumb' },
              h('button', {
                type: 'button',
                className: 'tbp-composer-thumb-img',
                onClick: () => onPreviewImage?.({ src, alt: att.title || '' }),
              }, h('img', { src, alt: att.title || '' })),
              h('button', {
                type: 'button',
                className: 'tbp-composer-thumb-del',
                'aria-label': t('evidenceRemoveAttachment'),
                onClick: () => removeEvidenceAttachment(idx),
              }, h(IconCloseOutlineRegular, { size: 10 })))
          }
          return h('span', { key: `${att.kind}:${att.ref}:${idx}`, className: 'tbp-ev-stage-chip' },
            h(ResourceIcon, { kind: att.kind, size: 12 }),
            h('span', { className: 'tbp-ev-stage-title', title: att.ref }, `${attachmentTypeLabel(att)} · ${resourceTitle(att)}`),
            h('button', {
              type: 'button',
              className: 'tbp-ev-stage-del',
              'aria-label': t('evidenceRemoveAttachment'),
              onClick: () => removeEvidenceAttachment(idx),
            }, h(IconCloseOutlineRegular, { size: 10 })))
        })) : null,
      evError ? h('span', { className: 'tbp-policy-err', role: 'alert' }, evError) : null,
      h('div', { className: 'tbp-note-composer-foot' },
        h('div', { className: 'tbp-composer-tools' },
          canUploadImage ? h('button', {
            type: 'button',
            className: 'tbp-composer-slash-btn',
            disabled: busy || evUploading || evAttachments.length >= MAX_ATTACHMENTS_PER_EVIDENCE,
            onMouseDown: e => e.preventDefault(),
            onClick: () => evFileInputRef.current?.click(),
          }, h(IconImageGlyph, { size: 12 }), evUploading ? t('composerUploadingImage') : t('evidenceAttachImage')) : null,
          h('button', {
            type: 'button',
            className: 'tbp-composer-slash-btn',
            disabled: busy || evAttachments.length >= MAX_ATTACHMENTS_PER_EVIDENCE,
            onMouseDown: e => e.preventDefault(),
            onClick: () => setPickerState({ mode: 'pick', initialTab: 'artifact', allowImages: true, onPicked: addEvidenceAttachment }),
          }, h(IconLinkOutlineRegular, { size: 12 }), t('evidenceAttachResource')),
          (!evUriOpen && !evUri) ? h('button', {
            type: 'button',
            className: 'tbp-composer-slash-btn',
            disabled: busy,
            onMouseDown: e => e.preventDefault(),
            onClick: () => setEvUriOpen(true),
          }, t('evidenceToggleUri')) : null),
        h('div', { style: { display: 'flex', gap: 6 } },
          h(Button, { size: 'sm', variant: 'ghost', onClick: closeEvidenceComposer }, t('cancel')),
          h(Button, {
            size: 'sm',
            variant: 'primary',
            disabled: busy || evUploading || !evSummary.trim() || (evKind === '__custom__' && !evCustomKind.trim()),
            onClick: () => void submitEvidence(),
          }, t(evEditId ? 'evidenceSaveBtn' : 'evidenceAddBtn'))))) : null) : null) : null

  const linksNode = showLinksSec ? h('section', { ref: linksSecRef, className: 'tbp-section tbp-stage-sec' },
    h('div', { className: 'tbp-sec-head' },
      h('button', {
        type: 'button',
        className: 'tbp-sec-collapse-btn',
        'aria-expanded': !linksCollapsed,
        'aria-label': t(linksCollapsed ? 'expandSection' : 'collapseSection'),
        onClick: () => toggleSection('links'),
      },
      h(linksCollapsed ? IconChevronRightOutlineRegular : IconChevronDownOutlineRegular, { size: 12 }),
      h(IconLinkOutlineRegular, { size: 14 }),
      h('span', { className: 'tbp-sec-title-txt' }, t('sectionLinks')),
      h('span', { className: 'tbp-sec-cnt' }, taskLinks.length)),
      h(Button, {
        size: 'sm', variant: 'ghost', disabled: busy,
        icon: h(IconPlusOutlineRegular, { size: 12 }),
        onClick: () => setPickerState({ mode: 'link', initialTab: 'artifact', allowImages: true }),
      }, t('specLinkAction'))),
    !linksCollapsed ? h('div', { className: `tbp-links-list${isSpecLayout ? ' is-grid' : ''}` },
      taskLinks.map(raw => {
        const link = missingTitle(raw) ? { ...raw, title: resourceTitle(raw) } : raw
        const typeLabel = link.kind === 'github'
          ? t(link.subtype === 'pr' ? 'linkTypeGithubPr' : (link.subtype === 'issue' ? 'linkTypeGithubIssue' : 'linkTypeGithub'))
          : t(link.kind === 'artifact' ? 'linkTypeArtifact' : 'linkTypeFile')
        const typeTone = link.kind === 'file' ? 'neutral' : 'info'
        if (detailKit?.RichResourcePill) {
          const prDiff = link.kind === 'github' ? tb.githubPrDiffTargetForUrl(link.ref, link.subtype) : null
          const isPatchLink = link.kind === 'file' && PATCH_EXT_RE.test(link.ref)
          const canOpenNative = (link.kind === 'file' || Boolean(prDiff)) && typeof tb.openNativeDocumentPreview === 'function' && tb.canNativeDocumentPreview?.()
          const canPreview = link.kind === 'file'
          return h(detailKit.RichResourcePill, {
            key: link.id,
            link,
            typeLabel,
            typeTone,
            busy,
            onOpen: handleOpenLink,
            onCopy: item => void handleCopyLinkRef(item),
            onOpenDiff: prDiff && typeof onOpenPatch === 'function'
              ? item => onOpenPatch({
                kind: 'github-pr',
                url: item.ref,
                diffPath: prDiff.diffPath,
                title: `${prDiff.shortLabel} diff`,
                subtitle: prDiff.number ? `PR #${prDiff.number}` : '',
              })
              : null,
            onOpenNative: canOpenNative ? item => {
              const baseCwd = item.cwd || project?.cwd || capabilities?.boardRoot || ''
              const targetPath = prDiff
                ? prDiff.diffPath
                : resolveResourceAbsPath(item.ref, baseCwd, capabilities?.homeDir || '')
              const sid = activeSessionId || task.primarySessionId || task.sessionIds[0] || undefined
              if (tb.openNativeDocumentPreview(targetPath, { sessionId: sid, cwd: baseCwd })) showToast(t('previewNativeOpened'))
              else showToast(t('previewNativeUnavailable'), 'error')
            } : null,
            onPreview: canPreview ? item => {
              const target = { path: item.ref, cwd: item.cwd || project?.cwd || capabilities?.boardRoot || '', title: item.title }
              if (isPatchLink && typeof onOpenPatch === 'function') onOpenPatch({ kind: 'file', ...target })
              else setPreviewTarget(target)
            } : null,
            onUnlink: item => setConfirmUnlinkTarget({ kind: 'resource', link: item }),
            t,
            HoverCard,
            Tag,
            Button,
            ResourceIcon,
            PathLabel,
            IconCompareSplitOutlineRegular,
            IconEyeOutlineRegular: IconEyeOutlineRegular || IconFolderOpenOutlineRegular || IconRightUpOutlineRegular,
            IconCopyOutlineRegular,
            IconCloseOutlineRegular,
            IconRightUpOutlineRegular,
          })
        }
        const prDiffFallback = link.kind === 'github' ? tb.githubPrDiffTargetForUrl(link.ref, link.subtype) : null
        const isPatchLinkFallback = link.kind === 'file' && PATCH_EXT_RE.test(link.ref)
        return h('div', { key: link.id, className: 'tbp-link-row' },
          h('button', {
            type: 'button',
            className: 'tbp-link-main',
            title: link.title === link.ref ? link.ref : `${link.title} (${link.ref})`,
            onClick: () => handleOpenLink(link),
          },
          h('span', { className: 'tbp-link-ico' }, h(ResourceIcon, { kind: link.kind, subtype: link.subtype, path: link.ref, size: 14 })),
          h('span', { className: 'tbp-link-copy' },
            h('span', { className: 'tbp-link-title', title: link.title }, link.title),
            link.kind === 'file' && PathLabel
              ? h(PathLabel, { path: link.ref, className: 'tbp-link-ref' })
              : h('span', { className: 'tbp-link-ref', title: link.ref }, link.ref))),
          h(Tag, { tone: typeTone }, typeLabel),
          h('div', { className: 'tbp-row-hover-acts' },
            prDiffFallback && typeof onOpenPatch === 'function'
              ? wrapTip(t('patchOpenDiffBtn'), h('button', {
                type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('patchOpenDiffBtn'),
                onClick: () => onOpenPatch({
                  kind: 'github-pr',
                  url: link.ref,
                  diffPath: prDiffFallback.diffPath,
                  title: `${prDiffFallback.shortLabel} diff`,
                  subtitle: prDiffFallback.number ? `PR #${prDiffFallback.number}` : '',
                }),
              }, h(IconCompareSplitOutlineRegular, { size: 12 })), 'top') : null,
            (link.kind === 'file' || Boolean(prDiffFallback)) && typeof tb.openNativeDocumentPreview === 'function' && tb.canNativeDocumentPreview?.()
              ? wrapTip(t('previewOpenNative'), h('button', {
                type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('previewOpenNative'),
                onClick: () => {
                  const baseCwd = link.cwd || project?.cwd || capabilities?.boardRoot || ''
                  const targetPath = prDiffFallback
                    ? prDiffFallback.diffPath
                    : resolveResourceAbsPath(link.ref, baseCwd, capabilities?.homeDir || '')
                  const sid = activeSessionId || task.primarySessionId || task.sessionIds[0] || undefined
                  if (tb.openNativeDocumentPreview(targetPath, { sessionId: sid, cwd: baseCwd })) showToast(t('previewNativeOpened'))
                  else showToast(t('previewNativeUnavailable'), 'error')
                },
              }, h(IconEyeOutlineRegular || IconFolderOpenOutlineRegular || IconRightUpOutlineRegular, { size: 12 })), 'top') : null,
            link.kind === 'file' ? wrapTip(t('linkPreview'), h('button', {
              type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('linkPreview'),
              onClick: () => {
                const target = { path: link.ref, cwd: link.cwd || project?.cwd || capabilities?.boardRoot || '', title: link.title }
                if (isPatchLinkFallback && typeof onOpenPatch === 'function') onOpenPatch({ kind: 'file', ...target })
                else setPreviewTarget(target)
              },
            }, h(IconRightUpOutlineRegular, { size: 12 })), 'top') : null,
            wrapTip(t('linkCopyPath'), h('button', {
              type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('linkCopyPath'),
              onClick: () => void handleCopyLinkRef(link),
            }, h(IconCopyOutlineRegular, { size: 12 })), 'top'),
            wrapTip(t('unlink'), h('button', {
              type: 'button', className: 'tbp-btn', 'data-ghost': 'true', disabled: busy, 'aria-label': t('unlink'),
              onClick: () => setConfirmUnlinkTarget({ kind: 'resource', link }),
            }, h(IconCloseOutlineRegular, { size: 12 })), 'top')))
      })) : null) : null

  const taskVisualsRailNode = allTaskImages.length > 0 ? h('section', { className: 'tbp-section tbp-rail-section tbp-spec-imgs-sec' },
    h('div', { className: 'tbp-sec-head' },
      h('h3', { className: 'tbp-sec-title' }, h(IconImageGlyph, { size: 13 }), t('sectionVisualAssets'),
        h('span', { className: 'tbp-sec-cnt' }, allTaskImages.length))),
    h('div', { className: 'tbp-spec-thumbs' },
      allTaskImages.map((img, idx) => h('button', {
        key: img.src,
        type: 'button',
        className: 'tbp-spec-thumb-btn',
        'aria-label': `${t('specLightboxDialog')} ${idx + 1}`,
        onClick: () => onPreviewImage?.({
          src: img.src,
          alt: img.alt || '',
          items: allTaskImages.map(item => ({ src: item.src, alt: item.alt || '' })),
          index: idx,
        }),
      }, h('img', { src: img.src, alt: img.alt || '', loading: 'lazy' }))))) : null

  const notesNode = showNotesSec ? h('section', { ref: timelineSecRef, className: 'tbp-section tbp-stage-sec' },
    canUploadImage ? h('input', {
      ref: noteFileInputRef,
      type: 'file',
      accept: 'image/png,image/jpeg,image/webp,image/gif',
      multiple: true,
      style: { display: 'none' },
      onChange: e => {
        const files = Array.from(e.target.files ?? [])
        e.target.value = ''
        if (files.length > 0) void uploadNoteImages(files, noteUploadTargetRef.current)
      },
    }) : null,
    h('div', { className: 'tbp-sec-head' },
      h('button', {
        type: 'button',
        className: 'tbp-sec-collapse-btn',
        'aria-expanded': !notesCollapsed,
        'aria-label': t(notesCollapsed ? 'expandSection' : 'collapseSection'),
        onClick: () => toggleSection('notes'),
      },
      h(notesCollapsed ? IconChevronRightOutlineRegular : IconChevronDownOutlineRegular, { size: 12 }),
      h(IconListPenOutlineRegular, { size: 14 }),
      h('span', { className: 'tbp-sec-title-txt' }, t('sectionTimeline')),
      task.notes.length > 0 ? h('span', { className: 'tbp-sec-cnt' }, task.notes.length) : null),
      !noteComposerOpen && !noteText ? h(Button, {
        size: 'sm', variant: 'ghost', disabled: busy,
        icon: h(IconPlusOutlineRegular, { size: 12 }),
        onClick: openNoteComposer,
      }, t('specAddNoteBtn')) : null),
    !notesCollapsed ? h(React.Fragment, null,
      task.notes.length > 0 ? h('div', { className: 'tbp-timeline' },
        task.notes.map(note => {
          const isEditing = editNoteId === note.id
          const isConfirmDel = confirmDelNoteId === note.id
          const isAgent = note.author === 'agent'
          const srcTitle = note.sessionId ? tb.sessionTitleOf(note.sessionId) : null
          const handleOpenNoteSession = () => {
            if (!note.sessionId) return
            if (canEmbedChat && onFocusEmbeddedSession && task.sessionIds.includes(note.sessionId)) {
              onFocusEmbeddedSession(note.sessionId)
            } else {
              onOpenSession(note.sessionId)
            }
          }
          return h('div', { key: note.id, className: 'tbp-tl-item' },
            h('span', { className: 'tbp-tl-dot', 'data-author': isAgent ? 'agent' : 'user', 'aria-hidden': true }),
            h('div', { className: 'tbp-tl-main' },
              h('div', { className: 'tbp-tl-head' },
                h('span', { className: 'tbp-tl-author', 'data-author': isAgent ? 'agent' : 'user' }, t(isAgent ? 'authorAgent' : 'authorUser')),
                h('span', { className: 'tbp-tl-time' }, tb.formatAgo(note.createdAt)),
                note.sessionId ? h('button', {
                  type: 'button',
                  className: 'tbp-tl-sess-chip',
                  title: srcTitle,
                  onClick: handleOpenNoteSession,
                }, h(IconNewChatOutlineRegular, { size: 10 }), h('span', null, srcTitle)) : null,
                h('div', { className: 'tbp-row-hover-acts tbp-tl-acts' },
                  wrapTip(t('editNote'), h('button', {
                    type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('editNote'),
                    onClick: () => {
                      if (isEditing) { setEditNoteId(null); setEditNoteText('') }
                      else { setEditNoteId(note.id); setEditNoteText(note.body); setConfirmDelNoteId(null) }
                    },
                  }, h(IconEditOutlineRegular, { size: 12 })), 'top'),
                  wrapTip(t('deleteNote'), h('button', {
                    type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('deleteNote'),
                    onClick: () => { setConfirmDelNoteId(isConfirmDel ? null : note.id); setEditNoteId(null) },
                  }, h(IconTrashOutlineRegular, { size: 12 })), 'top'))),
              isConfirmDel ? h('div', { className: 'tbp-confirm-bar' },
                h('span', null, t('deleteNoteConfirm')),
                h('div', { style: { display: 'flex', gap: 6 } },
                  h(Button, { size: 'sm', variant: 'outline', onClick: () => setConfirmDelNoteId(null) }, t('cancel')),
                  h(Button, {
                    size: 'sm', variant: 'primary', className: 'tbp-danger-fill', disabled: busy,
                    onClick: async () => {
                      const ok = await mutate({ action: 'delete_note', taskId: task.id, noteId: note.id }, t('noteDeleted'))
                      if (ok) setConfirmDelNoteId(null)
                    },
                  }, t('delete')))) : null,
              isEditing ? h('div', {
                className: 'tbp-note-composer',
                onDragOver: e => { if (canUploadImage && e.dataTransfer?.types?.includes?.('Files')) e.preventDefault() },
                onDrop: e => {
                  if (!canUploadImage) return
                  const imgs = extractClipboardImageFiles(e.dataTransfer)
                  if (imgs.length > 0) {
                    e.preventDefault()
                    void uploadNoteImages(imgs, 'edit')
                  }
                },
              },
              h('textarea', {
                ref: editNoteInputRef,
                className: 'tbp-desc',
                style: { minHeight: 64 },
                value: editNoteText,
                disabled: busy,
                onChange: e => setEditNoteText(e.target.value),
                onPaste: e => {
                  if (!canUploadImage) return
                  const imgs = extractClipboardImageFiles(e.clipboardData)
                  if (imgs.length > 0) {
                    e.preventDefault()
                    void uploadNoteImages(imgs, 'edit')
                  }
                },
                onKeyDown: e => {
                  if (isComposingEvent(e)) return
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault()
                    void saveEditNote(note.id)
                  } else if (e.key === 'Escape') {
                    e.preventDefault()
                    setEditNoteId(null)
                    setEditNoteText('')
                  }
                },
              }),
              h('div', { className: 'tbp-note-composer-foot' },
                h('div', { className: 'tbp-composer-tools' },
                  canUploadImage ? h('button', {
                    type: 'button',
                    className: 'tbp-composer-slash-btn',
                    disabled: busy || noteUploading === 'edit',
                    onMouseDown: e => e.preventDefault(),
                    onClick: () => { noteUploadTargetRef.current = 'edit'; noteFileInputRef.current?.click() },
                  }, h(IconImageGlyph, { size: 12 }), noteUploading === 'edit' ? t('composerUploadingImage') : t('noteAttachImage')) : null,
                  h('button', {
                    type: 'button',
                    className: 'tbp-composer-slash-btn',
                    disabled: busy,
                    onMouseDown: e => e.preventDefault(),
                    onClick: () => setPickerState({ mode: 'pick', initialTab: 'artifact', allowImages: true, onPicked: item => insertResourceIntoNote('edit', item) }),
                  }, h(IconLinkOutlineRegular, { size: 12 }), t('noteAttachResource')),
                  h('span', { className: 'tbp-composer-hint' }, t('specNoteShortcutHint'))),
                h('div', { style: { display: 'flex', gap: 6 } },
                  h(Button, { size: 'sm', variant: 'outline', onClick: () => { setEditNoteId(null); setEditNoteText('') } }, t('cancel')),
                  h(Button, { size: 'sm', variant: 'primary', disabled: busy || !editNoteText.trim(), onClick: () => void saveEditNote(note.id) }, t('save')))))
                : h(tb.SpecMarkdownView, { text: note.body, variant: 'compact', className: 'tbp-note-md', onPreviewImage, onOpenResource: handleOpenResourceUri })))
        })) : null,
      (noteComposerOpen || noteText)
        ? h('div', {
          className: 'tbp-note-composer',
          onDragOver: e => { if (canUploadImage && e.dataTransfer?.types?.includes?.('Files')) e.preventDefault() },
          onDrop: e => {
            if (!canUploadImage) return
            const imgs = extractClipboardImageFiles(e.dataTransfer)
            if (imgs.length > 0) {
              e.preventDefault()
              void uploadNoteImages(imgs, 'new')
            }
          },
        },
        h('textarea', {
          ref: noteInputRef,
          className: 'tbp-desc',
          style: { minHeight: 68 },
          value: noteText,
          disabled: busy,
          placeholder: t('notePlaceholder'),
          'aria-label': t('notePlaceholder'),
          onChange: e => setNoteText(e.target.value),
          onPaste: e => {
            if (!canUploadImage) return
            const imgs = extractClipboardImageFiles(e.clipboardData)
            if (imgs.length > 0) {
              e.preventDefault()
              void uploadNoteImages(imgs, 'new')
            }
          },
          onKeyDown: e => {
            if (isComposingEvent(e)) return
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault()
              void addNote()
            } else if (e.key === 'Escape' && !noteText.trim()) {
              e.preventDefault()
              setNoteComposerOpen(false)
            }
          },
        }),
        h('div', { className: 'tbp-note-composer-foot' },
          h('div', { className: 'tbp-composer-tools' },
            canUploadImage ? h('button', {
              type: 'button',
              className: 'tbp-composer-slash-btn',
              disabled: busy || noteUploading === 'new',
              onMouseDown: e => e.preventDefault(),
              onClick: () => { noteUploadTargetRef.current = 'new'; noteFileInputRef.current?.click() },
            }, h(IconImageGlyph, { size: 12 }), noteUploading === 'new' ? t('composerUploadingImage') : t('noteAttachImage')) : null,
            h('button', {
              type: 'button',
              className: 'tbp-composer-slash-btn',
              disabled: busy,
              onMouseDown: e => e.preventDefault(),
              onClick: () => setPickerState({ mode: 'pick', initialTab: 'artifact', allowImages: true, onPicked: item => insertResourceIntoNote('new', item) }),
            }, h(IconLinkOutlineRegular, { size: 12 }), t('noteAttachResource')),
            h('span', { className: 'tbp-composer-hint' }, t('specNoteShortcutHint'))),
          h('div', { style: { display: 'flex', gap: 6 } },
            h(Button, { size: 'sm', variant: 'ghost', onClick: () => { setNoteText(''); setNoteComposerOpen(false) } }, t('cancel')),
            h(Button, { size: 'sm', variant: 'primary', disabled: busy || !noteText.trim(), onClick: () => void addNote() }, t('addNote')))))
        : null) : null) : null

  const emptyGhostActions = [
    !showSubtasksSec ? { key: 'sub', label: t('ghostAddSubtask'), onClick: openSubtaskComposer } : null,
    !showLinksSec ? { key: 'link', label: t('ghostAddLink'), onClick: () => setPickerState({ mode: 'link', initialTab: 'artifact', allowImages: true }) } : null,
    !showEvidencesSec ? { key: 'ev', label: t('ghostAddEvidence'), onClick: () => openEvidenceComposer() } : null,
    !showNotesSec ? { key: 'note', label: t('ghostAddNote'), onClick: openNoteComposer } : null,
  ].filter(Boolean)

  const emptyGhostBarNode = emptyGhostActions.length > 0 ? h('div', { className: 'tbp-ghost-bar' },
    emptyGhostActions.map(act => h('button', {
      key: act.key,
      type: 'button',
      className: 'tbp-ghost-bar-btn',
      disabled: busy,
      onClick: act.onClick,
    }, h(IconPlusOutlineRegular, { size: 11 }), h('span', null, act.label)))) : null

  const modalsNode = h(React.Fragment, null,
    pickerState ? h(tb.ResourcePickerModal, {
      task,
      project,
      mode: pickerState.mode,
      initialTab: pickerState.initialTab,
      allowImages: pickerState.allowImages !== false,
      onLink: handleLinkResource,
      onPick: pickerState.onPicked,
      onClose: () => setPickerState(null),
      showToast,
    }) : null,
    previewTarget ? h(tb.FilePreviewModal, {
      target: previewTarget,
      onPreviewImage,
      sessionId: activeSessionId || task.primarySessionId || task.sessionIds[0] || undefined,
      onClose: () => setPreviewTarget(null),
      showToast,
    }) : null,
    confirmReload ? (() => {
      const latestTask = store.getSnapshot().state?.tasks?.find(tk => tk.id === task.id) ?? task
      const localTitle = String(titleRef.current ?? title ?? '')
      const localDesc = String(editorApiRef.current?.getMarkdown?.() ?? draftDescRef.current ?? '')
      const reloadDiffs = []
      if (localTitle !== (latestTask.title ?? '')) {
        reloadDiffs.push({ path: `${identifier} · ${t('fTitle')}`, oldText: localTitle, newText: latestTask.title ?? '' })
      }
      if (localDesc !== (latestTask.description ?? '')) {
        reloadDiffs.push({ path: `${identifier} · Spec`, oldText: localDesc, newText: latestTask.description ?? '' })
      }
      return h(Modal, {
        open: true,
        tone: 'warning',
        title: t('reloadDiscardTitle'),
        description: t('reloadDiscardDesc'),
        closeLabel: t('cancel'),
        className: `tbp-modal ${reloadDiffs.length > 0 ? 'tbp-modal-lg' : 'tbp-modal-md'}`,
        contentClassName: 'tbp-modal-content',
        onClose: () => { if (!hardBusy) setConfirmReload(false) },
        footer: h(React.Fragment, null,
          h(Button, { variant: 'outline', disabled: hardBusy, 'data-modal-autofocus': true, onClick: () => setConfirmReload(false) }, t('cancel')),
          h(Button, {
            variant: 'primary',
            className: 'tbp-danger-fill',
            disabled: hardBusy,
            onClick: async () => {
              setConfirmReload(false)
              await handleReload()
            },
          }, t('reloadDiscardConfirm'))),
      }, tb.renderNativeDiff(reloadDiffs, 18))
    })() : null,
    confirmPublishSpec ? h(Modal, {
      open: true,
      title: tf('syncSpecModalTitle', { rev: confirmPublishSpec.rev }),
      description: t(confirmPublishSpec.missing ? 'missingBaseline' : 'syncSpecModalDesc'),
      closeLabel: t('cancel'),
      className: 'tbp-modal tbp-modal-lg',
      contentClassName: 'tbp-modal-content',
      onClose: () => { if (!syncSpecBusy) setConfirmPublishSpec(null) },
      footer: h(React.Fragment, null,
        h(Button, { variant: 'outline', disabled: syncSpecBusy, onClick: () => setConfirmPublishSpec(null) }, t('cancel')),
        h(Button, {
          variant: 'primary',
          disabled: syncSpecBusy,
          onClick: async () => {
            setConfirmPublishSpec(null)
            await executePublishSpec()
          },
        }, tf('syncSpecModalConfirm', { rev: confirmPublishSpec.rev }))),
    }, tb.renderNativeDiff(confirmPublishSpec.diffs, 20)) : null,
    asBuiltPreview ? h(Modal, {
      open: true,
      title: t('asBuiltModalTitle'),
      description: t('asBuiltModalDesc'),
      closeLabel: t('cancel'),
      className: 'tbp-modal tbp-modal-lg',
      contentClassName: 'tbp-modal-content',
      onClose: () => { if (!asBuiltBusy) setAsBuiltPreview(null) },
      footer: h(React.Fragment, null,
        h(Tag, { tone: 'outline', style: { marginRight: 'auto' } }, t(asBuiltPreview.source === 'llm' ? 'asBuiltSourceLlm' : 'asBuiltSourceFallback')),
        h(Button, { variant: 'outline', disabled: asBuiltBusy, onClick: () => setAsBuiltPreview(null) }, t('cancel')),
        h(Button, {
          variant: 'primary',
          disabled: asBuiltBusy,
          onClick: async () => {
            const preview = asBuiltPreview
            setAsBuiltPreview(null)
            await applyAsBuiltPreview(preview)
          },
        }, t('asBuiltApplyBtn'))),
    }, tb.renderNativeDiff([{
      path: `${identifier} · Spec`,
      oldText: asBuiltPreview.previousDescription,
      newText: asBuiltPreview.proposedDescription,
    }], 20)) : null,
    confirmUnlinkTarget ? h(Modal, {
      open: true,
      tone: 'warning',
      title: t(confirmUnlinkTarget.kind === 'session' ? 'unlinkSessionTitle' : 'unlinkResourceTitle'),
      description: confirmUnlinkTarget.kind === 'session'
        ? tf('unlinkSessionDesc', { name: confirmUnlinkTarget.label })
        : tf('unlinkResourceDesc', { name: confirmUnlinkTarget.link.title || confirmUnlinkTarget.link.ref }),
      closeLabel: t('cancel'),
      className: 'tbp-modal tbp-modal-md',
      contentClassName: 'tbp-modal-content',
      onClose: () => { if (!busy) setConfirmUnlinkTarget(null) },
      footer: h(React.Fragment, null,
        h(Button, { variant: 'outline', disabled: busy, 'data-modal-autofocus': true, onClick: () => setConfirmUnlinkTarget(null) }, t('cancel')),
        h(Button, {
          variant: 'primary',
          className: 'tbp-danger-fill',
          disabled: busy,
          onClick: async () => {
            const target = confirmUnlinkTarget
            setConfirmUnlinkTarget(null)
            if (target.kind === 'session') {
              await mutate({ action: 'unlink_session', taskId: task.id, sessionId: target.sid }, t('sessionUnlinked'))
            } else {
              await handleUnlinkResource(target.link)
            }
          },
        }, t('unlink'))),
    }) : null,
    h(tb.ForceCompleteModal, {
      pending: pendingForceComplete,
      busy,
      onCancel: () => setPendingForceComplete(null),
      onConfirm: async () => {
        const target = pendingForceComplete
        if (!target || busy) return
        setPendingForceComplete(null)
        await mutate({ ...target.op, forceComplete: true }, target.toastMsg)
      },
    }),
    h(tb.UnmetDepsConfirmModal, {
      pending: pendingUnmetDepsStart,
      busy,
      onCancel: () => setPendingUnmetDepsStart(null),
      onConfirm: async () => {
        const target = pendingUnmetDepsStart
        if (!target || busy) return
        setPendingUnmetDepsStart(null)
        await mutate({ ...target.op, _confirmUnmetDeps: true }, target.toastMsg)
      },
    }))

  return {
    emptyGhostBarNode, evidencesNode, linksNode, modalsNode, notesNode, subtasksNode,
    taskVisualsRailNode,
  }
}
