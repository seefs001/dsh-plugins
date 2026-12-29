import {
  Button,
  IconBranchOutlineRegular,
  IconCheckOutlineRegular,
  IconChecklistOutlineRegular,
  IconChevronDownOutlineRegular,
  IconChevronRightOutlineRegular,
  IconChevronUpOutlineRegular,
  IconClockOutlineRegular,
  IconCloseOutlineRegular,
  IconEditOutlineRegular,
  IconLinkOutlineRegular,
  IconNewChatOutlineRegular,
  IconPlusOutlineRegular,
  IconRefreshOutlineRegular,
  IconRightUpOutlineRegular,
  IconSkillOutlineRegular,
  IconSparkleRegular,
  IconWarningTriangleOutlineRegular,
  StateDot,
  Tag,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { React, ReactDOM, h, isErrorRuntime } from './client.constants.js'
import {
  IconCheck,
  IconExpand,
  IconImageGlyph,
  LINKED_SESSIONS_COLLAPSED_LIMIT,
  PriorityIcon,
  StageIcon,
  dueTone,
  isComposingEvent,
  isSessionStaleForTask,
} from './client.helpers.js'

export function renderDetailsPrimarySections(detailState, detailActions, tb) {
  const { t, tf, displayStageName, displayProjectName, wrapTip } = tb

  const {
    activeSessionId, activeSpecMd, asBuiltFlash, availLabels, busy, canEmbedChat,
    canUploadImage, chatsSecRef, conflict, copySpecDraft, copySpecMarkdown, currentStage,
    depAddTriggerRef, detailKit, detailSaveState, drawerEditingSpec, editorApiRef,
    editorNonce, effDueAt, effLabelIds, effPriority, effStatusId, externalNotice,
    flushSpecSave, focusBodyFromTitle, handleChangeDueDate, handleEditorDirtyChange,
    handlePublishSpec, handleSmartPasteGithub, handleSpecChange,
    handleSplitSelectionToSubtask, handleTitleChange, handleToggleReadChecklist, hardBusy,
    identifier, initialEditSpec, isClosedTask, isSpecLayout, latestVersionRef, mutate,
    onFocusEmbeddedSession, onOpenSession, onOpenSpecView, onOpenStartChat, onPreviewImage,
    onSelectSessionId, onSelectTask, parentProj, parentTask, pendingProjectId,
    primaryAction, project, requestReload, runtime, saveTitle, sessionsExpanded,
    setConfirmUnlinkTarget, setDrawerEditingSpec, setPendingProjectId, setSessionsExpanded,
    setSpecTelemetry, setTitle, showInlineSaveBadge, showToast, skillsLoading, specDirty,
    specSaveState, specSecRef, state, syncSpecBusy, task, tasksById, title,
    titleDebounceRef, titleDirty, titleInputRef, titleSentinelRef,
  } = detailState

  const {
    addDependency, atDepLimit, countOtherTasksWithLabel, createAndAddLabel, deleteLabelNow,
    depExcludedIds, depInfo, depStageBadge, dependentTasks, handleOpenResourceUri,
    handlePickResourceForSpec, loadAvailableSkills, orderedSessionIds, priorityMenuItems,
    projectMenuItems, removeDependency, removeTaskSkill, selectedLabels, skillMenuItems,
    specChecklistDone, specChecklistTotal, specImageUrls, stageMenuItems,
    taskHasUnpublishedSpec, taskSkills, toggleLabel,
  } = detailActions

  const renderWaitingOnDeps = (compact = false) => h('div', { className: 'tbp-dep-field' },
    depInfo.dependsOn.length > 0 ? h('div', { className: 'tbp-dep-list' },
      depInfo.dependsOn.map(dep => h('div', {
        key: dep.id,
        className: `tbp-dep-item${dep.isDone ? ' is-done' : ''}${dep.isCancelled ? ' is-cancelled' : ''}`,
      },
      wrapTip(`${dep.identifier} · ${dep.task.title}${dep.stage ? ` (${displayStageName(dep.stage.name)})` : ''}`, h('button', {
        type: 'button',
        className: 'tbp-dep-item-jump',
        onClick: () => onSelectTask(dep.id),
      },
      dep.isDone
        ? h('span', { className: 'tbp-dep-done-ico', 'aria-label': t('depCompletedAria') }, h(IconCheckOutlineRegular, { size: 12 }))
        : h('span', { className: 'tbp-stage-dot', style: { background: dep.stage?.color || 'var(--tbp-t3)' } }),
      h('span', { className: 'tbp-kv-mono' }, dep.identifier),
      h('span', { className: 'tbp-dep-item-title', title: dep.task.title }, dep.task.title)), 'top'),
      h('button', {
        type: 'button',
        className: 'tbp-dep-item-x',
        disabled: busy,
        'aria-label': `${t('depRemoveAria')}: ${dep.identifier}`,
        onClick: () => removeDependency(dep.id),
      }, h(IconCloseOutlineRegular, { size: 10 }))))) : null,
    h(tb.TaskPickerMenu, {
      tasks: state.tasks,
      projects: state.projects,
      stages: state.stages,
      tasksById,
      projectId: task.projectId,
      filterByProject: false,
      excludeTaskId: task.id,
      excludedIds: depExcludedIds,
      mode: 'multi',
      selectedIds: [],
      keepOpenOnSelect: true,
      badgeOf: depStageBadge,
      searchLabel: t('depSearchPlaceholder'),
      disabled: busy || atDepLimit,
      align: compact ? 'start' : 'end',
      onToggle: depId => addDependency(depId),
      trigger: ({ open: menuOpen, toggle }) => {
        const btnNode = h('button', {
          ref: compact ? undefined : depAddTriggerRef,
          type: 'button',
          className: depInfo.dependsOn.length === 0 ? 'tbp-kv-ghost-add' : 'tbp-kv-ghost-add is-inline',
          disabled: busy || atDepLimit,
          'aria-label': atDepLimit ? t('depLimitReached') : t('depAddTrigger'),
          'aria-haspopup': 'menu',
          'aria-expanded': menuOpen,
          onClick: toggle,
        }, h(IconPlusOutlineRegular, { size: 11 }), h('span', null, depInfo.dependsOn.length === 0 ? t('depAddTrigger') : t('depAddShort')))
        return atDepLimit ? wrapTip(t('depLimitReached'), btnNode, 'top') : btnNode
      },
    }),
    depInfo.cancelled.length > 0 ? h('div', { className: 'tbp-dep-warn-note', role: 'status' },
      h(IconWarningTriangleOutlineRegular, { size: 12 }),
      h('span', null, t('depCancelledHint'))) : null)

  const renderBlockingDeps = () => (dependentTasks.length > 0 ? h('div', { className: 'tbp-dep-sub' },
    h('div', { className: 'tbp-rail-subhead' },
      h('span', null, t('propBlocking')),
      h('span', { className: 'tbp-sec-cnt' }, dependentTasks.length)),
    h('div', { className: 'tbp-dep-list' },
      dependentTasks.map(dep => h('button', {
        key: dep.id,
        type: 'button',
        className: `tbp-dep-item is-blocking${dep.isDone ? ' is-done' : ''}${dep.isCancelled ? ' is-cancelled' : ''}`,
        onClick: () => onSelectTask(dep.id),
      },
      dep.isDone
        ? h('span', { className: 'tbp-dep-done-ico', 'aria-label': t('depCompletedAria') }, h(IconCheckOutlineRegular, { size: 12 }))
        : h('span', { className: 'tbp-stage-dot', style: { background: dep.stage?.color || 'var(--tbp-t3)' } }),
      h('span', { className: 'tbp-kv-mono' }, dep.identifier),
      h('span', { className: 'tbp-dep-item-title', title: dep.task.title }, dep.task.title))))) : null)

  const pendingProject = pendingProjectId ? state.projects.find(p => p.id === pendingProjectId) : null

  const dTone = dueTone(effDueAt, isClosedTask)

  const formattedDue = !effDueAt
    ? t('ghostAddDue')
    : dTone === 'danger'
      ? `${effDueAt} · ${t('overdue')}`
      : dTone === 'warn'
        ? `${effDueAt} · ${t('dueToday')}`
        : effDueAt

  const saveBadgeNode = showInlineSaveBadge && detailSaveState !== 'idle'
    ? h('span', { className: `tbp-save-pill is-${detailSaveState}`, role: 'status' },
      detailSaveState === 'saving' ? h('span', { className: 'tbp-save-dot', 'aria-hidden': true }) : null,
      detailSaveState === 'saved' ? h(IconCheckOutlineRegular, { size: 11 }) : null,
      t(detailSaveState === 'saving' ? 'detailSaving' : (detailSaveState === 'error' ? 'detailSaveError' : 'detailSaved')))
    : null

  const bannersNode = h(React.Fragment, null,
    (conflict || externalNotice) ? h('div', { className: 'tbp-banner', 'data-tone': 'warn', role: 'alert' },
      h(IconWarningTriangleOutlineRegular, { size: 15 }),
      h('span', { style: { flex: 1 } }, t(conflict ? 'specSaveConflict' : 'specUpdatedElsewhere')),
      (isSpecLayout || drawerEditingSpec) ? h(Button, {
        size: 'sm',
        variant: 'ghost',
        onClick: () => void copySpecDraft(),
      }, t('specCopyDraft')) : null,
      h(Button, {
        size: 'sm',
        variant: 'outline',
        disabled: hardBusy,
        onMouseDown: e => { if (titleDirty) e.preventDefault() },
        onClick: requestReload,
      }, t((specDirty || titleDirty) ? 'diffCompareBtn' : 'reload'))) : null,
    (isSpecLayout || drawerEditingSpec) && specSaveState === 'error' && !conflict ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' },
      h(IconWarningTriangleOutlineRegular, { size: 15 }),
      h('span', { style: { flex: 1 } }, t('specSaveError')),
      h(Button, { size: 'sm', variant: 'ghost', onClick: () => void copySpecDraft() }, t('specCopyDraft')),
      h(Button, { size: 'sm', variant: 'outline', onClick: () => void flushSpecSave() }, t('specRetrySave'))) : null,
    pendingProject ? h('div', { className: 'tbp-banner', 'data-tone': 'warn', role: 'alert' },
      h('span', { style: { flex: 1 } }, `${tb.taskLabel(tb.taskDisplay(state, task))} → ${tf('projectChangeWarn', { project: displayProjectName(pendingProject.name) })}`),
      h(Button, { size: 'sm', variant: 'outline', disabled: busy, onClick: () => setPendingProjectId(null) }, t('cancel')),
      h(Button, {
        size: 'sm', variant: 'primary', disabled: busy,
        onClick: async () => {
          const targetPid = pendingProjectId
          setPendingProjectId(null)
          await mutate({ action: 'update_task', taskId: task.id, expectedVersion: latestVersionRef.current, projectId: targetPid }, t('saved'))
        },
      }, t('confirmMoveProject'))) : null)

  const titleNode = h('div', { ref: titleSentinelRef, className: isSpecLayout ? 'tbp-spec-title-wrap' : 'tbp-drawer-title-wrap' },
    h('div', { className: 'tbp-title-row' },
      h('textarea', {
        ref: titleInputRef,
        rows: 1,
        className: isSpecLayout ? 'tbp-title-input is-spec' : 'tbp-title-input is-drawer',
        value: title,
        disabled: hardBusy,
        placeholder: t('titlePlaceholder'),
        'aria-label': t('titlePlaceholder'),
        onChange: handleTitleChange,
        onBlur: () => void saveTitle(),
        onKeyDown: e => {
          if (isComposingEvent(e)) return
          if (e.key === 'Enter') {
            e.preventDefault()
            void saveTitle().then(() => focusBodyFromTitle())
          } else if (e.key === 'Escape') {
            e.preventDefault()
            if (titleDebounceRef.current) {
              clearTimeout(titleDebounceRef.current)
              titleDebounceRef.current = null
            }
            setTitle(task.title)
            e.currentTarget.blur()
          }
        },
      }),
      saveBadgeNode),
    detailKit?.SpecRevisionStrip ? h(detailKit.SpecRevisionStrip, {
      task,
      identifier,
      activeSpecMd,
      hasUnpublished: taskHasUnpublishedSpec,
      showPublishAction: primaryAction?.kind !== 'publish',
      syncSpecBusy: syncSpecBusy || hardBusy,
      onPublish: () => void handlePublishSpec(),
      renderNativeDiff: tb.renderNativeDiff,
      Button,
      IconRefreshOutlineRegular,
      IconChevronDownOutlineRegular,
      IconChevronRightOutlineRegular,
      t,
      tf,
    }) : null)

  const specChecklistBadge = specChecklistTotal > 0
    ? h('span', {
      className: 'tbp-spec-meta-pill',
      'data-tone': specChecklistDone === specChecklistTotal ? 'ok' : undefined,
    }, h(IconChecklistOutlineRegular, { size: 11 }), `${specChecklistDone}/${specChecklistTotal}`)
    : null

  const specImageBadge = specImageUrls.length > 0
    ? h('span', { className: 'tbp-spec-meta-pill' },
      h(IconImageGlyph, { size: 11 }),
      specImageUrls.length === 1 ? t('specImageOne') : tf('specImageCount', { n: specImageUrls.length }))
    : null

  const showRichEditor = isSpecLayout || drawerEditingSpec

  const specNode = showRichEditor
    ? h('section', { ref: specSecRef, className: `tbp-spec-doc-sec${!isSpecLayout ? ' is-drawer-edit' : ''}` },
      !isSpecLayout ? h('div', { className: 'tbp-spec-drawer-bar' },
        h('span', { className: 'tbp-sec-title' }, t('specHeading')),
        h('div', { className: 'tbp-spec-preview-head-r' },
          taskHasUnpublishedSpec && !detailKit?.SpecRevisionStrip && primaryAction?.kind !== 'publish' ? h(Button, {
            size: 'sm', variant: 'outline', className: 'tbp-sync-spec-btn', disabled: hardBusy || syncSpecBusy,
            icon: h(IconRefreshOutlineRegular, { size: 12 }),
            onClick: () => void handlePublishSpec(),
          }, t('syncSpecBtn')) : null,
          h(Button, {
            size: 'sm', variant: 'ghost', disabled: hardBusy,
            icon: h(IconCheckOutlineRegular, { size: 12 }),
            onClick: () => void flushSpecSave().then(() => setDrawerEditingSpec(false)),
          }, t('specDoneEditing')))) : null,
      h(tb.SpecEditorHost, {
        key: `${task.id}:${editorNonce}:${isSpecLayout ? 'spec' : 'drawer'}`,
        initialMarkdown: activeSpecMd,
        externalMarkdown: task.description,
        externalVersion: task.version,
        busy: hardBusy,
        saveStatus: specSaveState,
        canUploadImage,
        onChange: handleSpecChange,
        onSave: flushSpecSave,
        onCancel: undefined,
        onDirtyChange: handleEditorDirtyChange,
        onTelemetryChange: setSpecTelemetry,
        onCopyMarkdown: copySpecMarkdown,
        onSplitSelectionToSubtask: handleSplitSelectionToSubtask,
        onPasteGithubUrl: handleSmartPasteGithub,
        onPreviewImage,
        onPickResource: handlePickResourceForSpec,
        onOpenResource: handleOpenResourceUri,
        showToast,
        autoFocus: Boolean(initialEditSpec || (!isSpecLayout && drawerEditingSpec)),
        editorApiRef,
      }))
    : h('section', { ref: specSecRef, className: 'tbp-spec-preview' },
      (activeSpecMd || taskHasUnpublishedSpec) ? h('div', { className: 'tbp-spec-preview-head' },
        h('div', { className: 'tbp-spec-preview-head-l' },
          h('span', { className: 'tbp-sec-title' }, t('specHeading')),
          specChecklistBadge,
          specImageBadge),
        h('div', { className: 'tbp-spec-preview-head-r' },
          taskHasUnpublishedSpec && !detailKit?.SpecRevisionStrip && primaryAction?.kind !== 'publish' ? h(Button, {
            size: 'sm', variant: 'outline', className: 'tbp-sync-spec-btn', disabled: hardBusy || syncSpecBusy,
            icon: h(IconRefreshOutlineRegular, { size: 12 }),
            onClick: () => void handlePublishSpec(),
          }, t('syncSpecBtn')) : null,
          h(Button, {
            size: 'sm', variant: 'ghost', disabled: hardBusy,
            icon: h(IconEditOutlineRegular, { size: 12 }),
            onClick: () => setDrawerEditingSpec(true),
          }, t('specEditInline')),
          onOpenSpecView ? h(Button, {
            size: 'sm', variant: 'ghost', disabled: hardBusy,
            icon: h(IconExpand, { size: 12 }),
            onClick: () => onOpenSpecView?.({ edit: false }),
          }, t('specFullscreenShortcut')) : null)) : null,
      activeSpecMd
        ? h(tb.SpecMarkdownView, {
          text: activeSpecMd,
          variant: 'body',
          className: `tbp-spec-preview-md${asBuiltFlash ? ' is-asbuilt-flash' : ''}`,
          onPreviewImage,
          onOpenResource: handleOpenResourceUri,
          onToggleChecklistItem: handleToggleReadChecklist,
          disabled: hardBusy,
        })
        : h('button', {
          type: 'button',
          className: 'tbp-spec-preview-empty',
          disabled: hardBusy,
          onClick: () => setDrawerEditingSpec(true),
        }, h(IconEditOutlineRegular, { size: 13 }), h('span', null, t('specDrawerEmptyPrompt'))))

  const skillsFieldNode = h('div', { className: 'tbp-kv-labels' },
    taskSkills.map(name => h('span', { key: name, className: 'tbp-skill-chip' },
      h(IconSkillOutlineRegular || IconSparkleRegular, { size: 11 }),
      h('span', { className: 'tbp-skill-chip-name', title: `/${name}` }, `/${name}`),
      h('button', {
        type: 'button',
        className: 'tbp-kv-label-x',
        disabled: hardBusy,
        'aria-label': `${t('removeSkillAria')}: /${name}`,
        onClick: () => void removeTaskSkill(name),
      }, h(IconCloseOutlineRegular, { size: 9 })))),
    h(tb.SearchableSelectMenu, {
      align: 'end',
      disabled: hardBusy,
      items: skillMenuItems,
      searchPlaceholder: t('searchSkillPh'),
      emptyMessage: skillsLoading ? t('skillsLoading') : t('skillsEmptyList'),
      onOpenChange: open => { if (open) void loadAvailableSkills() },
      trigger: ({ open: menuOpen, toggle }) => h('button', {
        type: 'button',
        className: taskSkills.length === 0 ? 'tbp-kv-ghost-add' : 'tbp-kv-add-lbl',
        disabled: hardBusy,
        'aria-haspopup': 'menu',
        'aria-expanded': menuOpen,
        'aria-label': t('propSkills'),
        onClick: toggle,
      }, h(IconPlusOutlineRegular, { size: 11 }), taskSkills.length === 0 ? h('span', null, t('ghostAddSkill')) : null),
    }))

  const railInspectorNode = h('div', { className: 'tbp-inspector-top' },
    h('div', { className: 'tbp-kv-list' },
      h('div', { className: 'tbp-kv-row' },
        h('span', { className: 'tbp-kv-key' }, t('propStage')),
        h('div', { className: 'tbp-kv-val' },
          h(tb.SearchableSelectMenu, {
            align: 'end',
            selectedId: effStatusId,
            items: stageMenuItems,
            searchPlaceholder: t('searchStagePh'),
            disabled: busy,
            trigger: ({ toggle }) => h('button', {
              type: 'button',
              className: 'tbp-kv-btn',
              disabled: busy,
              onClick: toggle,
            },
            h(StageIcon, { category: currentStage?.category ?? 'unstarted', color: currentStage?.color, size: 13 }),
            h('span', { className: 'tbp-kv-text' }, displayStageName(currentStage?.name ?? ''))),
          }))),
      h('div', { className: 'tbp-kv-row' },
        h('span', { className: 'tbp-kv-key' }, t('propPriority')),
        h('div', { className: 'tbp-kv-val' },
          h(tb.SearchableSelectMenu, {
            align: 'end',
            selectedId: effPriority,
            items: priorityMenuItems,
            searchPlaceholder: t('searchPriorityPh'),
            disabled: busy,
            trigger: ({ toggle }) => h('button', {
              type: 'button',
              className: `tbp-kv-btn${effPriority === 'none' ? ' is-empty' : ''}`,
              disabled: busy,
              onClick: toggle,
            },
            h(PriorityIcon, { priority: effPriority, size: 12 }),
            h('span', { className: 'tbp-kv-text' }, t(`prio_${effPriority}`))),
          }))),
      h('div', { className: 'tbp-kv-row' },
        h('span', { className: 'tbp-kv-key' }, t('propProject')),
        h('div', { className: 'tbp-kv-val' },
          h(tb.SearchableSelectMenu, {
            align: 'end',
            selectedId: pendingProjectId ?? task.projectId,
            items: projectMenuItems,
            searchPlaceholder: t('searchProjectPh'),
            disabled: busy,
            trigger: ({ toggle }) => {
              const shownProj = pendingProject ?? project
              return h('button', {
                type: 'button',
                className: 'tbp-kv-btn',
                disabled: busy,
                onClick: toggle,
              },
              shownProj ? h('span', { className: 'tbp-dot', style: { background: shownProj.color } }) : null,
              h('span', { className: 'tbp-kv-text' }, displayProjectName(shownProj?.name ?? '')),
              shownProj ? h('span', { className: 'tbp-kv-mono' }, shownProj.key) : null)
            },
          }))),
      h('div', { className: 'tbp-kv-row' },
        h('span', { className: 'tbp-kv-key' }, t('propDue')),
        detailKit?.DueDatePopover
          ? h(detailKit.DueDatePopover, {
            value: effDueAt,
            dueTone: dTone,
            formattedDue,
            disabled: busy,
            compact: false,
            align: 'end',
            onSelectDate: nextDue => void handleChangeDueDate(nextDue),
            onClear: () => void handleChangeDueDate(null),
            t,
            ReactDOM,
            IconClockOutlineRegular,
            IconPlusOutlineRegular,
            IconCloseOutlineRegular,
          })
          : h('div', { className: 'tbp-kv-val tbp-kv-due' },
            h('div', { className: `tbp-kv-due-wrap${effDueAt ? '' : ' is-empty'}`, 'data-tone': dTone ?? undefined },
              effDueAt ? h(IconClockOutlineRegular, { size: 12 }) : h(IconPlusOutlineRegular, { size: 11 }),
              h('span', { className: 'tbp-kv-text' }, formattedDue),
              h('input', {
                type: 'date',
                className: 'tbp-kv-date-native',
                value: effDueAt ?? '',
                disabled: busy,
                'aria-label': t('propDue'),
                onClick: e => { try { e.currentTarget.showPicker?.() } catch {} },
                onChange: e => void handleChangeDueDate(e.target.value || null),
              })),
            effDueAt ? wrapTip(t('clearDue'), h('button', {
              type: 'button',
              className: 'tbp-kv-clear',
              disabled: busy,
              'aria-label': t('clearDue'),
              onClick: () => void handleChangeDueDate(null),
            }, h(IconCloseOutlineRegular, { size: 11 })), 'top') : null)),
      h('div', { className: 'tbp-kv-row' },
        h('span', { className: 'tbp-kv-key' }, t('propParent')),
        h('div', { className: 'tbp-kv-val tbp-kv-parent' },
          h(tb.TaskPickerMenu, {
            tasks: state.tasks,
            projects: state.projects,
            stages: state.stages,
            tasksById,
            projectId: task.projectId,
            filterByProject: true,
            excludeTaskId: task.id,
            excludeDescendantsOf: task.id,
            selectedId: task.parentTaskId ?? null,
            clearLabel: t('clearParent'),
            disabled: busy,
            align: 'end',
            className: 'tbp-kv-parent-menu',
            onSelect: nextParentId => {
              void mutate({
                action: 'update_task',
                taskId: task.id,
                expectedVersion: latestVersionRef.current,
                parentTaskId: nextParentId,
              })
            },
            trigger: ({ open: menuOpen, toggle }) => h('button', {
              type: 'button',
              className: `tbp-kv-btn${parentTask ? '' : ' is-empty'}`,
              disabled: busy,
              'aria-haspopup': 'menu',
              'aria-expanded': menuOpen,
              onClick: toggle,
            },
            parentTask
              ? h(React.Fragment, null,
                h('span', { className: 'tbp-kv-mono' }, `${parentProj?.key ?? 'TASK'}-${parentTask.number}`),
                h('span', { className: 'tbp-kv-text' }, parentTask.title))
              : h(React.Fragment, null,
                h(IconPlusOutlineRegular, { size: 11 }),
                h('span', { className: 'tbp-kv-text' }, t('ghostAddParent')))),
          }),
          parentTask ? wrapTip(t('openParent'), h('button', {
            type: 'button',
            className: 'tbp-kv-clear',
            'aria-label': t('openParent'),
            onClick: () => onSelectTask(parentTask.id),
          }, h(IconRightUpOutlineRegular, { size: 12 })), 'top') : null)),
      h('div', { className: 'tbp-kv-row is-labels' },
        h('span', { className: 'tbp-kv-key' }, t('propLabels')),
        h('div', { className: 'tbp-kv-val tbp-kv-labels' },
          selectedLabels.map(lbl => h('span', {
            key: lbl.id,
            className: 'tbp-kv-label-pill',
            style: { '--lbl-c': lbl.color },
          },
          h('span', { className: 'tbp-label-dot' }),
          h('span', { className: 'tbp-kv-label-name', title: lbl.name }, lbl.name),
          h('button', {
            type: 'button',
            className: 'tbp-kv-label-x',
            disabled: busy,
            'aria-label': `${t('specLabelRemove')}: ${lbl.name}`,
            onClick: () => void toggleLabel(lbl.id),
          }, h(IconCloseOutlineRegular, { size: 9 })))),
          h(tb.LabelManagerPopover, {
            availLabels,
            selectedIds: effLabelIds,
            busy,
            onToggle: toggleLabel,
            onCreateAndAdd: createAndAddLabel,
            onDeleteLabel: deleteLabelNow,
            countOtherTasks: countOtherTasksWithLabel,
            triggerLabel: selectedLabels.length === 0 ? t('ghostAddLabel') : '',
          }))),
      h('div', { className: 'tbp-kv-row is-labels' },
        h('span', { className: 'tbp-kv-key' }, t('propSkills')),
        h('div', { className: 'tbp-kv-val' }, skillsFieldNode))),
    h('div', { className: 'tbp-rail-group' },
      h('div', { className: 'tbp-rail-subhead' },
        h('span', null, t('propWaitingOn')),
        depInfo.dependsOn.length > 0 ? h('span', { className: 'tbp-sec-cnt' }, depInfo.dependsOn.length) : null),
      renderWaitingOnDeps(false),
      renderBlockingDeps()))

  const compactPropStripNode = h('div', { className: 'tbp-kv-strip' },
    h('div', { className: 'tbp-prop-pills' },
      h(tb.SearchableSelectMenu, {
        align: 'start',
        selectedId: effStatusId,
        items: stageMenuItems,
        searchPlaceholder: t('searchStagePh'),
        disabled: busy,
        trigger: ({ toggle }) => h('button', {
          type: 'button',
          className: 'tbp-prop-pill is-stage',
          disabled: busy,
          'aria-label': t('propStage'),
          onClick: toggle,
        },
        h(StageIcon, { category: currentStage?.category ?? 'unstarted', color: currentStage?.color, size: 12 }),
        h('span', null, displayStageName(currentStage?.name ?? ''))),
      }),
      h(tb.SearchableSelectMenu, {
        align: 'start',
        selectedId: effPriority,
        items: priorityMenuItems,
        searchPlaceholder: t('searchPriorityPh'),
        disabled: busy,
        trigger: ({ toggle }) => h('button', {
          type: 'button',
          className: `tbp-prop-pill${effPriority === 'none' ? ' is-empty' : ''}`,
          disabled: busy,
          'aria-label': t('propPriority'),
          onClick: toggle,
        },
        h(PriorityIcon, { priority: effPriority, size: 11 }),
        h('span', null, t(`prio_${effPriority}`))),
      }),
      h(tb.SearchableSelectMenu, {
        align: 'start',
        selectedId: pendingProjectId ?? task.projectId,
        items: projectMenuItems,
        searchPlaceholder: t('searchProjectPh'),
        disabled: busy,
        trigger: ({ toggle }) => {
          const shownProj = pendingProject ?? project
          return h('button', {
            type: 'button',
            className: 'tbp-prop-pill',
            disabled: busy,
            'aria-label': t('propProject'),
            onClick: toggle,
          },
          shownProj ? h('span', { className: 'tbp-dot', style: { background: shownProj.color } }) : null,
          h('span', { className: 'tbp-kv-mono' }, shownProj?.key ?? ''))
        },
      }),
      detailKit?.DueDatePopover
        ? h(detailKit.DueDatePopover, {
          value: effDueAt,
          dueTone: dTone,
          formattedDue,
          disabled: busy,
          compact: true,
          align: 'start',
          onSelectDate: nextDue => void handleChangeDueDate(nextDue),
          onClear: () => void handleChangeDueDate(null),
          t,
          ReactDOM,
          IconClockOutlineRegular,
          IconPlusOutlineRegular,
          IconCloseOutlineRegular,
        })
        : h('span', { className: `tbp-prop-pill is-due${effDueAt ? '' : ' is-empty'}`, 'data-tone': dTone ?? undefined },
          effDueAt ? h(IconClockOutlineRegular, { size: 11 }) : h(IconPlusOutlineRegular, { size: 10 }),
          h('span', null, formattedDue),
          h('input', {
            type: 'date',
            className: 'tbp-kv-date-native',
            value: effDueAt ?? '',
            disabled: busy,
            'aria-label': t('propDue'),
            onClick: e => { try { e.currentTarget.showPicker?.() } catch {} },
            onChange: e => void handleChangeDueDate(e.target.value || null),
          }),
          effDueAt ? h('button', {
            type: 'button',
            className: 'tbp-kv-label-x is-due-x',
            disabled: busy,
            'aria-label': t('clearDue'),
            onClick: e => {
              e.stopPropagation()
              void handleChangeDueDate(null)
            },
          }, h(IconCloseOutlineRegular, { size: 9 })) : null),
      parentTask ? h('span', { className: 'tbp-prop-pill-group' },
        h(tb.TaskPickerMenu, {
          tasks: state.tasks,
          projects: state.projects,
          stages: state.stages,
          tasksById,
          projectId: task.projectId,
          filterByProject: true,
          excludeTaskId: task.id,
          excludeDescendantsOf: task.id,
          selectedId: task.parentTaskId ?? null,
          clearLabel: t('clearParent'),
          disabled: busy,
          align: 'start',
          onSelect: nextParentId => {
            void mutate({
              action: 'update_task',
              taskId: task.id,
              expectedVersion: latestVersionRef.current,
              parentTaskId: nextParentId,
            })
          },
          trigger: ({ open: menuOpen, toggle }) => h('button', {
            type: 'button',
            className: 'tbp-prop-pill',
            disabled: busy,
            'aria-haspopup': 'menu',
            'aria-expanded': menuOpen,
            onClick: toggle,
          }, h('span', { className: 'tbp-kv-mono' }, `↑ ${parentProj?.key ?? 'TASK'}-${parentTask.number}`)),
        }),
        wrapTip(t('openParent'), h('button', {
          type: 'button',
          className: 'tbp-prop-pill is-icon',
          'aria-label': t('openParent'),
          onClick: () => onSelectTask(parentTask.id),
        }, h(IconRightUpOutlineRegular, { size: 11 })), 'top'))
        : h(tb.TaskPickerMenu, {
          tasks: state.tasks,
          projects: state.projects,
          stages: state.stages,
          tasksById,
          projectId: task.projectId,
          filterByProject: true,
          excludeTaskId: task.id,
          excludeDescendantsOf: task.id,
          selectedId: null,
          clearLabel: t('clearParent'),
          disabled: busy,
          align: 'start',
          onSelect: nextParentId => {
            void mutate({
              action: 'update_task',
              taskId: task.id,
              expectedVersion: latestVersionRef.current,
              parentTaskId: nextParentId,
            })
          },
          trigger: ({ open: menuOpen, toggle }) => h('button', {
            type: 'button',
            className: 'tbp-prop-pill is-empty',
            disabled: busy,
            'aria-haspopup': 'menu',
            'aria-expanded': menuOpen,
            onClick: toggle,
          }, h(IconBranchOutlineRegular, { size: 11 }), h('span', null, t('propParent'))),
        }),
      selectedLabels.map(lbl => h('span', {
        key: lbl.id,
        className: 'tbp-kv-label-pill',
        style: { '--lbl-c': lbl.color },
      },
      h('span', { className: 'tbp-label-dot' }),
      h('span', { className: 'tbp-kv-label-name', title: lbl.name }, lbl.name),
      h('button', {
        type: 'button',
        className: 'tbp-kv-label-x',
        disabled: busy,
        'aria-label': `${t('specLabelRemove')}: ${lbl.name}`,
        onClick: () => void toggleLabel(lbl.id),
      }, h(IconCloseOutlineRegular, { size: 9 })))),
      h(tb.LabelManagerPopover, {
        availLabels,
        selectedIds: effLabelIds,
        busy,
        onToggle: toggleLabel,
        onCreateAndAdd: createAndAddLabel,
        onDeleteLabel: deleteLabelNow,
        countOtherTasks: countOtherTasksWithLabel,
        triggerLabel: selectedLabels.length === 0 ? t('propLabels') : '',
        compact: true,
      }),
      taskSkills.map(name => h('span', { key: name, className: 'tbp-skill-chip' },
        h(IconSkillOutlineRegular || IconSparkleRegular, { size: 11 }),
        h('span', { className: 'tbp-skill-chip-name', title: `/${name}` }, `/${name}`),
        h('button', {
          type: 'button',
          className: 'tbp-kv-label-x',
          disabled: hardBusy,
          'aria-label': `${t('removeSkillAria')}: /${name}`,
          onClick: () => void removeTaskSkill(name),
        }, h(IconCloseOutlineRegular, { size: 9 })))),
      h(tb.SearchableSelectMenu, {
        align: 'start',
        disabled: hardBusy,
        items: skillMenuItems,
        searchPlaceholder: t('searchSkillPh'),
        emptyMessage: skillsLoading ? t('skillsLoading') : t('skillsEmptyList'),
        onOpenChange: open => { if (open) void loadAvailableSkills() },
        trigger: ({ open: menuOpen, toggle }) => h('button', {
          type: 'button',
          className: 'tbp-prop-pill is-add',
          disabled: hardBusy,
          'aria-haspopup': 'menu',
          'aria-expanded': menuOpen,
          'aria-label': t('propSkills'),
          onClick: toggle,
        }, h(IconSkillOutlineRegular || IconSparkleRegular, { size: 11 }), taskSkills.length === 0 ? h('span', null, t('propSkills')) : null),
      }),
      depInfo.dependsOn.length === 0 ? h(tb.TaskPickerMenu, {
        tasks: state.tasks,
        projects: state.projects,
        stages: state.stages,
        tasksById,
        projectId: task.projectId,
        filterByProject: false,
        excludeTaskId: task.id,
        excludedIds: depExcludedIds,
        mode: 'multi',
        selectedIds: [],
        keepOpenOnSelect: true,
        badgeOf: depStageBadge,
        searchLabel: t('depSearchPlaceholder'),
        disabled: busy || atDepLimit,
        align: 'start',
        onToggle: depId => addDependency(depId),
        trigger: ({ open: menuOpen, toggle }) => h('button', {
          type: 'button',
          className: 'tbp-prop-pill is-add',
          disabled: busy || atDepLimit,
          'aria-haspopup': 'menu',
          'aria-expanded': menuOpen,
          onClick: toggle,
        }, h(IconPlusOutlineRegular, { size: 10 }), h('span', null, t('propWaitingOn'))),
      }) : null),
    (depInfo.dependsOn.length > 0 || dependentTasks.length > 0) ? h('div', { className: 'tbp-compact-deps' },
      depInfo.dependsOn.length > 0 ? h('div', { className: 'tbp-compact-deps-grp' },
        h('span', { className: 'tbp-drawer-deps-key' }, t('propWaitingOn')),
        renderWaitingOnDeps(true)) : null,
      renderBlockingDeps()) : null)

  const hiddenSessionsCount = Math.max(0, orderedSessionIds.length - LINKED_SESSIONS_COLLAPSED_LIMIT)

  const visibleSessionIds = hiddenSessionsCount > 0 && !sessionsExpanded
    ? orderedSessionIds.slice(0, LINKED_SESSIONS_COLLAPSED_LIMIT)
    : orderedSessionIds

  const chatsNode = h('section', { ref: chatsSecRef, className: 'tbp-section tbp-rail-section' },
    h('div', { className: 'tbp-sec-head' },
      h('h3', { className: 'tbp-sec-title' }, h(IconNewChatOutlineRegular, { size: 13 }), t('sectionChats'),
        orderedSessionIds.length > 0 ? h('span', { className: 'tbp-sec-cnt' }, orderedSessionIds.length) : null),
      h('div', { className: 'tbp-sec-acts' },
        orderedSessionIds.length > 0 ? h(Button, {
          size: 'sm', variant: 'ghost', disabled: busy,
          icon: h(IconPlusOutlineRegular, { size: 12 }),
          onClick: () => onOpenStartChat(task),
        }, t('specStartChatAction')) : null,
        h(tb.SessionLinkMenu, {
          excludeSessionIds: task.sessionIds,
          projectCwd: project?.cwd ?? '',
          runtime,
          disabled: busy,
          align: 'end',
          onSelect: id => {
            void mutate({ action: 'link_session', taskId: task.id, sessionId: id, setActive: true }, t('sessionLinked')).then(ok => {
              if (ok) onSelectSessionId?.(id)
            })
          },
          trigger: ({ toggle }) => h(Button, {
            size: 'sm', variant: 'ghost', disabled: busy,
            icon: h(IconLinkOutlineRegular, { size: 12 }),
            onClick: toggle,
          }, t('specLinkChatAction')),
        }))),
    orderedSessionIds.length === 0
      ? h('button', {
        type: 'button',
        className: 'tbp-ghost-add-btn',
        disabled: busy,
        onClick: () => onOpenStartChat(task),
      }, h(IconPlusOutlineRegular, { size: 12 }), h('span', null, t('ghostAddChat')))
      : h('div', { className: 'tbp-sess-list' },
        visibleSessionIds.map(sid => {
          const rt = runtime?.[sid] ?? { state: 'idle' }
          const dotState = tb.dotStateOf(rt)
          const rtTagTone = isErrorRuntime(rt) ? 'danger' : rt.state === 'needs_attention' ? 'warning' : rt.state === 'running' ? 'info' : 'success'
          const rtLabel = rt.state === 'needs_attention' && rt.reason ? t(`reason_${rt.reason}`) : t(`rt_${rt.state}`)
          const sTitle = tb.sessionTitleOf(sid)
          const isPrimary = sid === task.primarySessionId
          const canFocusEmbed = Boolean(canEmbedChat && onFocusEmbeddedSession)
          const isActive = canFocusEmbed && sid === activeSessionId
          const isStale = isSessionStaleForTask(state, runtime, task, sid)
          return h('div', { key: sid, className: `tbp-sess-row${isActive ? ' is-active' : ''}${isSpecLayout ? ' is-stacked' : ''}` },
            h('div', { className: 'tbp-sess-top' },
              h(StateDot, { state: dotState, size: rt.state === 'running' ? undefined : 7 }),
              h('button', {
                type: 'button',
                className: 'tbp-sess-focus-btn',
                'data-mono': sTitle ? undefined : 'true',
                title: sTitle || sid,
                onClick: () => (canFocusEmbed ? onFocusEmbeddedSession(sid) : onOpenSession(sid)),
              }, sTitle ?? sid),
              !isSpecLayout && isStale ? h(Tag, { tone: 'warning' }, t('specStaleBadge')) : null,
              !isSpecLayout && rt.state !== 'idle' ? h(Tag, { tone: rtTagTone }, rtLabel) : null,
              !isSpecLayout && isPrimary ? h(Tag, { tone: 'outline' }, t('primarySession')) : null,
              h('div', { className: 'tbp-row-hover-acts' },
                !isPrimary && task.sessionIds.length > 1 ? wrapTip(t('setPrimary'), h('button', {
                  type: 'button', className: 'tbp-btn', 'data-ghost': 'true', disabled: busy, 'aria-label': t('setPrimary'),
                  onClick: () => void mutate({ action: 'link_session', taskId: task.id, sessionId: sid, makePrimary: true, setActive: false }),
                }, h(IconCheck, { size: 12 })), 'top') : null,
                canFocusEmbed ? wrapTip(t('openFullChat'), h('button', {
                  type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('openFullChat'),
                  onClick: () => onOpenSession(sid),
                }, h(IconRightUpOutlineRegular, { size: 12 })), 'top') : null,
                wrapTip(t('unlink'), h('button', {
                  type: 'button', className: 'tbp-btn', 'data-ghost': 'true', disabled: busy, 'aria-label': t('unlink'),
                  onClick: () => setConfirmUnlinkTarget({ kind: 'session', sid, label: sTitle || sid }),
                }, h(IconCloseOutlineRegular, { size: 12 })), 'top'))),
            isSpecLayout && (isStale || rt.state !== 'idle' || isPrimary) ? h('div', { className: 'tbp-sess-badges' },
              isStale ? h(Tag, { tone: 'warning' }, t('specStaleBadge')) : null,
              rt.state !== 'idle' ? h(Tag, { tone: rtTagTone }, rtLabel) : null,
              isPrimary ? h(Tag, { tone: 'outline' }, t('primarySession')) : null) : null)
        }),
        hiddenSessionsCount > 0 ? h('button', {
          type: 'button',
          className: 'tbp-sess-more-btn',
          'aria-expanded': sessionsExpanded,
          onClick: () => setSessionsExpanded(v => !v),
        },
        h(sessionsExpanded ? IconChevronUpOutlineRegular : IconChevronDownOutlineRegular, { size: 12 }),
        h('span', null, sessionsExpanded ? t('collapseSessions') : tf('expandMoreSessions', { n: hiddenSessionsCount }))) : null))

  return {
    bannersNode, chatsNode, compactPropStripNode, railInspectorNode, specNode, titleNode,
  }
}
