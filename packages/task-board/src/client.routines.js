window.__ModuleLoader__.load({
  id: 'dsh-task-board',
  chunk: 'client.routines.js',
  factory(require) {
    const React = require('react')
    const {
      Button, Input, Modal, RiskConfirmation, SegmentedTabs, Switch, IconAlarmClockOutlineRegular, IconBranchOutlineRegular, IconCloseOutlineRegular, IconCopyOutlineRegular, IconEditOutlineRegular, IconEllipsisOutlineRegular, IconPinFillRegular, IconPinOutlineRegular, IconPlayOutlineRegular, IconPlusOutlineRegular, IconQueueOutlineRegular, IconTrashOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const memo = typeof React.memo === 'function' ? React.memo : fn => fn

    function createRoutinesViews(deps) {
      const {
        store, t, tf, activeLang, formatOpError, wrapTip, useVirtualizer, isComposingEvent, isConflictResult, renderNativeDiff, execOp, fetchAvailableSkills, taskResult, notifyCreated, launchReceipt, displayProjectName, displayStageName, stagesForProject, labelsForProject, getTaskRuntime, extractRoutineSnippet, extractTaskAssetUrls, formatCadenceLabel, formatCadenceShort, formatRelativeDays, getRoutineFreshness, CADENCE_PRESETS, PRIORITY_ORDER, STARTER_ROUTINES, VIRTUAL_ROUTINE_THRESHOLD, FilterChip, KeyHint, PortalMenu, PriorityIcon, RuntimeBadge, SelectField, SkillComposerTextarea, SpecMarkdownView, StageIcon, StartModelField, StartRoleField, IconImageGlyph,
      } = deps

      function VirtualRoutineGrid({ items, renderCard }) {
        const scrollRef = React.useRef(null)
        const [cols, setCols] = React.useState(2)
        React.useEffect(() => {
          const el = scrollRef.current
          if (!el) return undefined
          const update = () => {
            const w = el.clientWidth || 720
            setCols(Math.max(1, Math.floor((w + 12) / 342)))
          }
          update()
          if (typeof ResizeObserver === 'function') {
            const ro = new ResizeObserver(update)
            ro.observe(el)
            return () => ro.disconnect()
          }
          return undefined
        }, [])
        const rows = React.useMemo(() => {
          const out = []
          for (let i = 0; i < items.length; i += cols) {
            out.push(items.slice(i, i + cols))
          }
          return out
        }, [items, cols])
        const virtualizer = useVirtualizer({
          count: rows.length,
          getScrollElement: () => scrollRef.current,
          estimateSize: () => 192,
          overscan: 4,
          gap: 12,
        })
        const vItems = virtualizer.getVirtualItems()
        return h('div', { ref: scrollRef, className: 'tbp-routine-vscroll' },
          h('div', { className: 'tbp-vstage', style: { height: `${virtualizer.getTotalSize()}px` } },
            vItems.map(vRow => {
              const row = rows[vRow.index]
              if (!row) return null
              return h('div', {
                key: vRow.key,
                'data-index': vRow.index,
                ref: virtualizer.measureElement,
                className: 'tbp-vitem tbp-vgrid-row',
                style: {
                  transform: `translateY(${vRow.start}px)`,
                  gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`,
                },
              }, row.map(item => renderCard(item)))
            })))
      }


      function RoutineFormModal({
        mode = 'create',
        routine = null,
        initial = null,
        heading = null,
        state,
        capabilities,
        onClose,
        onSaved,
        showToast,
      }) {
        const projects = state?.projects ?? []
        const seed = mode === 'edit' && routine ? routine : (initial ?? {})
        const [title, setTitle] = React.useState(() => (typeof seed.title === 'string' ? seed.title : ''))
        const [description, setDescription] = React.useState(() => (typeof seed.description === 'string' ? seed.description : ''))
        const [projectId, setProjectId] = React.useState(() => (seed.projectId && projects.some(p => p.id === seed.projectId) ? seed.projectId : ''))
        const [cadenceStr, setCadenceStr] = React.useState(() => (Number.isInteger(seed.cadenceDays) && seed.cadenceDays > 0 ? String(seed.cadenceDays) : ''))
        const [priority, setPriority] = React.useState(() => (PRIORITY_ORDER.includes(seed.priority) ? seed.priority : 'none'))
        const [pinned, setPinned] = React.useState(() => Boolean(seed.pinned))
        const [labelIds, setLabelIds] = React.useState(() => (Array.isArray(seed.labelIds) ? [...seed.labelIds] : []))
        const [modelSelection, setModelSelection] = React.useState(() => (
          seed.modelSelection && seed.modelSelection.provider && seed.modelSelection.model
            ? { ...seed.modelSelection }
            : null
        ))
        const [useWorktree, setUseWorktree] = React.useState(() => Boolean(seed.useWorktree))
        const [skills, setSkills] = React.useState([])
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)
        const descRef = React.useRef(null)

        const selectedProject = React.useMemo(() => projects.find(p => p.id === projectId) ?? null, [projects, projectId])
        const availLabels = React.useMemo(() => {
          if (!state) return []
          if (!projectId) return state.labels.filter(l => l.projectId === null)
          return labelsForProject(state, projectId)
        }, [state, projectId])

        React.useEffect(() => {
          const valid = new Set(availLabels.map(l => l.id))
          setLabelIds(prev => (prev.every(id => valid.has(id)) ? prev : prev.filter(id => valid.has(id))))
        }, [availLabels])

        React.useEffect(() => {
          let alive = true
          void fetchAvailableSkills({ projectId, cwd: selectedProject?.cwd || '' }).then(list => {
            if (alive) setSkills(list)
          })
          return () => { alive = false }
        }, [projectId, selectedProject?.cwd])

        const cadenceOptions = React.useMemo(() => {
          const list = CADENCE_PRESETS.map(d => ({
            value: d == null ? '' : String(d),
            label: formatCadenceLabel(d, t, tf),
          }))
          if (cadenceStr && !list.some(opt => opt.value === cadenceStr)) {
            const n = Number(cadenceStr)
            if (Number.isInteger(n) && n > 0) list.push({ value: cadenceStr, label: formatCadenceLabel(n, t, tf) })
          }
          return list
        }, [cadenceStr])

        const scopeOptions = React.useMemo(() => [
          { value: '', label: t('routineScopeGlobal'), icon: h('span', { className: 'tbp-dot is-global' }) },
          ...projects.map(p => ({
            value: p.id,
            label: `${displayProjectName(p.name)} (${p.key})`,
            icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
          })),
        ], [projects, activeLang()])

        const toggleLabel = id => setLabelIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))

        const triggerSlashButton = () => {
          const el = descRef.current
          if (!el || busy) return
          const start = el.selectionStart ?? description.length
          const end = el.selectionEnd ?? description.length
          const needSpace = start > 0 && !/[\s\n]/.test(description[start - 1])
          const ins = needSpace ? ' /' : '/'
          const next = description.slice(0, start) + ins + description.slice(end)
          const nextPos = start + ins.length
          setDescription(next)
          requestAnimationFrame(() => {
            el.focus()
            el.setSelectionRange(nextPos, nextPos)
            el.dispatchEvent(new Event('click', { bubbles: true }))
          })
        }

        const [conflictRemote, setConflictRemote] = React.useState(null)

        const submit = async e => {
          e?.preventDefault?.()
          if (busy) return
          const trimmedTitle = title.trim().slice(0, 200)
          if (!trimmedTitle) { setError(t('reqTitle')); return }
          const cadenceDays = cadenceStr ? Number(cadenceStr) : null
          const validIds = labelIds.filter(id => availLabels.some(l => l.id === id))
          setBusy(true)
          setError(null)
          setConflictRemote(null)
          const op = mode === 'edit' && routine
            ? {
                action: 'update_routine',
                routineId: routine.id,
                expectedVersion: routine.version,
                title: trimmedTitle,
                description,
                projectId: projectId || null,
                priority,
                labelIds: validIds,
                cadenceDays,
                useWorktree: Boolean(useWorktree),
                modelSelection: modelSelection ?? null,
                pinned: Boolean(pinned),
              }
            : {
                action: 'create_routine',
                title: trimmedTitle,
                description,
                ...(projectId ? { projectId } : {}),
                priority,
                labelIds: validIds,
                ...(cadenceDays != null ? { cadenceDays } : {}),
                useWorktree: Boolean(useWorktree),
                ...(modelSelection ? { modelSelection } : {}),
                pinned: Boolean(pinned),
              }
          const res = await execOp(op)
          setBusy(false)
          if (!res.ok) {
            if (isConflictResult(res)) {
              setError(t('routineConflictBanner'))
              try { await store.refresh?.({ force: true }) } catch {}
              const fresh = routine ? store.getSnapshot().state?.routines?.find(r => r.id === routine.id) ?? null : null
              setConflictRemote(fresh)
            } else {
              setError(res.message)
            }
            return
          }
          showToast(t(mode === 'edit' ? 'routineUpdated' : 'routineCreated'))
          onSaved?.(res.data?.result?.routine ?? res.data?.routine ?? null)
          onClose()
        }

        const modalTitle = heading || t(mode === 'edit' ? 'routineEditTitle' : 'routineCreateTitle')
        const routineConflictDiffs = conflictRemote ? [
          ...(conflictRemote.title !== title ? [{ path: t('routineTitleLabel'), oldText: conflictRemote.title ?? '', newText: title }] : []),
          ...((conflictRemote.description ?? '') !== description ? [{ path: t('routineConflictDiffLabel'), oldText: conflictRemote.description ?? '', newText: description }] : []),
        ] : []

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: modalTitle,
          closeLabel: t('cancel'),
          className: 'tbp-modal tbp-modal-lg',
          contentClassName: 'tbp-modal-content',
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
            h(Button, { variant: 'primary', disabled: busy || !title.trim(), onClick: submit }, busy ? t('saving') : t(mode === 'edit' ? 'save' : 'create'))),
        }, h('form', { className: 'tbp-form', onSubmit: submit },
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' },
            h('span', { style: { flex: 1 } }, error),
            conflictRemote ? h(Button, {
              type: 'button',
              size: 'sm',
              variant: 'outline',
              onClick: () => {
                setTitle(conflictRemote.title ?? '')
                setDescription(conflictRemote.description ?? '')
                setProjectId(conflictRemote.projectId ?? '')
                setPriority(conflictRemote.priority ?? 'none')
                setLabelIds(Array.isArray(conflictRemote.labelIds) ? conflictRemote.labelIds : [])
                setCadenceStr(conflictRemote.cadenceDays != null ? String(conflictRemote.cadenceDays) : '')
                setUseWorktree(Boolean(conflictRemote.useWorktree))
                setModelSelection(conflictRemote.modelSelection ?? null)
                setPinned(Boolean(conflictRemote.pinned))
                setConflictRemote(null)
                setError(null)
              },
            }, t('routineUseLatestBtn')) : null) : null,
          routineConflictDiffs.length > 0 ? renderNativeDiff(routineConflictDiffs, 14) : null,
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-rf-title' }, t('routineTitleLabel')),
            h(Input, {
              id: 'tbp-rf-title',
              className: 'tbp-input',
              value: title,
              maxLength: 200,
              disabled: busy,
              placeholder: t('routineTitlePlaceholder'),
              onChange: e => setTitle(e.target.value),
              onKeyDown: e => {
                if (e.key === 'Enter' && !isComposingEvent(e)) {
                  e.preventDefault()
                  if (e.metaKey || e.ctrlKey) void submit()
                  else descRef.current?.focus()
                }
              },
            })),
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-rf-desc' }, t('routinePromptLabel')),
            h('div', { className: 'tbp-composer-box' },
              h(SkillComposerTextarea, {
                id: 'tbp-rf-desc',
                textareaRef: descRef,
                value: description,
                disabled: busy,
                placeholder: t('routinePromptPlaceholder'),
                skills,
                minHeight: 108,
                maxHeight: 260,
                onChange: setDescription,
                onSubmit: () => void submit(),
              }),
              h('div', { className: 'tbp-composer-bar' },
                h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                  skills.length > 0 ? h('button', {
                    type: 'button',
                    className: 'tbp-composer-slash-btn',
                    disabled: busy,
                    onMouseDown: e => e.preventDefault(),
                    onClick: triggerSlashButton,
                  }, h(KeyHint, { keys: ['/'] }), t('skillsHint')) : null),
                h('span', { className: 'tbp-composer-hint' }, h(KeyHint, { keys: ['⌘', '↵'] }))))),
          h('div', { className: 'tbp-form-grid' },
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-rf-scope' }, t('routineFieldScope')),
              h(SelectField, {
                id: 'tbp-rf-scope',
                value: projectId,
                disabled: busy,
                options: scopeOptions,
                onChange: setProjectId,
              })),
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-rf-cadence' }, t('routineCadenceLabel')),
              h(SelectField, {
                id: 'tbp-rf-cadence',
                value: cadenceStr,
                disabled: busy,
                options: cadenceOptions,
                onChange: setCadenceStr,
              }))),
          h('div', { className: 'tbp-form-grid' },
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-rf-prio' }, t('propPriority')),
              h(SelectField, {
                id: 'tbp-rf-prio',
                value: priority,
                disabled: busy,
                options: PRIORITY_ORDER.map(p => ({
                  value: p,
                  label: t(`prio_${p}`),
                  icon: h(PriorityIcon, { priority: p, size: 12 }),
                })),
                onChange: setPriority,
              })),
            h('div', { className: 'tbp-field' },
              h('span', { className: 'tbp-field-label' }, t('routinePinnedLabel')),
              h('label', { className: 'tbp-switch-card is-compact' },
                h('span', { className: 'tbp-switch-inline-copy' },
                  h(pinned ? IconPinFillRegular : IconPinOutlineRegular, { size: 13 }),
                  h('span', null, t('routinePinnedLabel'))),
                h(Switch, { checked: pinned, disabled: busy, onChange: setPinned, label: t('routinePinnedLabel') })))),
          availLabels.length > 0 ? h('div', { className: 'tbp-field' },
            h('span', { className: 'tbp-field-label' }, t('propLabels')),
            h('div', { className: 'tbp-labels-grid' },
              availLabels.map(lbl => h('button', {
                key: lbl.id,
                type: 'button',
                className: 'tbp-label-toggle',
                style: { '--lbl-c': lbl.color },
                'aria-pressed': labelIds.includes(lbl.id),
                disabled: busy,
                onClick: () => toggleLabel(lbl.id),
              }, h('span', { className: 'tbp-label-dot' }), lbl.name)))) : null,
          h(StartModelField, {
            selection: modelSelection,
            onChange: setModelSelection,
            disabled: busy,
            hint: t('routineModelHint'),
            idPrefix: 'tbp-rf',
          }),
          (capabilities?.worktrees || useWorktree) ? h('label', { className: 'tbp-switch-card' },
            h('div', { className: 'tbp-switch-copy' },
              h('strong', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                h(IconBranchOutlineRegular, { size: 14 }), t('routineWorktreeLabel'))),
            h(Switch, { checked: useWorktree, disabled: busy, onChange: setUseWorktree, label: t('routineWorktreeLabel') })) : null))
      }

      function RunRoutineModal({
        routine,
        initialMode = 'chat',
        state,
        capabilities,
        stageById,
        projectFilter,
        activeTasks = [],
        onClose,
        onSelectTask,
        onLaunched,
        showToast,
      }) {
        const projects = state?.projects ?? []
        const defaultProjectId = routine.projectId && projects.some(p => p.id === routine.projectId)
          ? routine.projectId
          : (projectFilter !== 'all' && projects.some(p => p.id === projectFilter)
            ? projectFilter
            : (projects[0]?.id ?? ''))
        const [mode, setMode] = React.useState(initialMode === 'board' ? 'board' : 'chat')
        const [projectId, setProjectId] = React.useState(defaultProjectId)
        const availStages = React.useMemo(() => stagesForProject(state, projectId), [state, projectId])
        const [statusId, setStatusId] = React.useState(() => (
          availStages.find(s => s.category === 'unstarted')?.id ?? availStages[0]?.id ?? ''
        ))
        const [title, setTitle] = React.useState(routine.title || '')
        const [description, setDescription] = React.useState(routine.description || '')
        const [modelSelection, setModelSelection] = React.useState(() => (
          routine.modelSelection && routine.modelSelection.provider && routine.modelSelection.model
            ? { ...routine.modelSelection }
            : null
        ))
        const [roleId, setRoleId] = React.useState('')
        const [useWorktree, setUseWorktree] = React.useState(Boolean(routine.useWorktree))
        const [branchName, setBranchName] = React.useState('')
        const [skills, setSkills] = React.useState([])
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)
        const [createdTask, setCreatedTask] = React.useState(null)
        const createdRef = React.useRef(null)
        const blocked = mode === 'chat' && useWorktree && !capabilities?.worktrees
        const descRef = React.useRef(null)

        const targetProject = React.useMemo(() => projects.find(p => p.id === projectId) ?? null, [projects, projectId])
        const validLabelIds = React.useMemo(() => new Set(labelsForProject(state, projectId).map(l => l.id)), [state, projectId])
        const specImageCount = React.useMemo(() => extractTaskAssetUrls(description).length, [description])

        React.useEffect(() => {
          if (!availStages.some(s => s.id === statusId)) {
            setStatusId(availStages.find(s => s.category === 'unstarted')?.id ?? availStages[0]?.id ?? '')
          }
        }, [availStages, statusId])

        React.useEffect(() => {
          let alive = true
          void fetchAvailableSkills({ projectId, cwd: targetProject?.cwd || '' }).then(list => {
            if (alive) setSkills(list)
          })
          return () => { alive = false }
        }, [projectId, targetProject?.cwd])

        const triggerSlashButton = () => {
          const el = descRef.current
          if (!el || busy || createdTask) return
          const start = el.selectionStart ?? description.length
          const end = el.selectionEnd ?? description.length
          const needSpace = start > 0 && !/[\s\n]/.test(description[start - 1])
          const ins = needSpace ? ' /' : '/'
          const next = description.slice(0, start) + ins + description.slice(end)
          const nextPos = start + ins.length
          setDescription(next)
          requestAnimationFrame(() => {
            el.focus()
            el.setSelectionRange(nextPos, nextPos)
            el.dispatchEvent(new Event('click', { bubbles: true }))
          })
        }

        const launch = async e => {
          e?.preventDefault?.()
          if (busy) return
          const trimmedTitle = title.trim().slice(0, 200)
          if (!trimmedTitle) { setError(t('reqTitle')); return }
          if (!projectId) { setError(t('routineReqProject')); return }
          if (blocked) return
          setBusy(true)
          setError(null)
          try {
            let created = createdRef.current
            if (!created) {
              const scopedLabels = Array.isArray(routine.labelIds)
                ? routine.labelIds.filter(id => validLabelIds.has(id))
                : []
              const res = await execOp({
                action: 'run_routine',
                routineId: routine.id,
                projectId,
                ...(mode === 'board' && statusId ? { statusId } : {}),
                title: trimmedTitle,
                description,
                priority: routine.priority ?? 'none',
                labelIds: scopedLabels,
              })
              if (!res.ok) {
                setError(res.message)
                setBusy(false)
                return
              }
              const taskObj = res.data?.result?.task ?? res.data?.task ?? null
              const taskId = taskObj?.id ?? null
              const identifier = res.data?.result?.identifier ?? res.data?.identifier
                ?? (taskObj ? `${targetProject?.key ?? 'TASK'}-${taskObj.number}` : '')
              if (!taskId) {
                setError(t('opFailed'))
                setBusy(false)
                return
              }
              created = { taskId, identifier, display: taskResult(state, res) }
              createdRef.current = created
              setCreatedTask(created)
            }

            if (mode === 'board') {
              notifyCreated(showToast, created.display)
              onLaunched?.({ mode: 'board', taskId: created.taskId, identifier: created.identifier })
              onClose()
              return
            }

            const startRes = await store.startSession({
              taskId: created.taskId,
              mode: 'brief',
              lang: activeLang(),
              ...(modelSelection ? { modelSelection } : {}),
              ...(roleId ? { roleId } : {}),
              useWorktree: Boolean(useWorktree),
              ...(useWorktree && branchName.trim() ? { branchName: branchName.trim() } : {}),
            })
            if (startRes && startRes.ok === false) {
              setError(formatOpError ? formatOpError(startRes) : (startRes.message || t('opFailed')))
              setBusy(false)
              return
            }
            const toastText = startRes?.imagesFallback
              ? t('sessionStartedTextFallback')
              : (created.identifier ? tf('routineChatStarted', { id: created.identifier }) : t('sessionStarted'))
            showToast(launchReceipt(toastText, startRes))
            onLaunched?.({
              mode: 'chat',
              taskId: created.taskId,
              identifier: created.identifier,
              sessionId: startRes?.sessionId ?? null,
            })
            onClose()
          } catch (err) {
            setError(formatOpError ? formatOpError(err) : String(err?.message ?? err))
            setBusy(false)
          }
        }

        const latestActive = activeTasks[0] ?? null
        const latestActiveProj = latestActive ? projects.find(p => p.id === latestActive.projectId) : null
        const latestActiveIdent = latestActive ? `${latestActiveProj?.key ?? 'TASK'}-${latestActive.number}` : ''
        const latestActiveStage = latestActive ? stageById.get(latestActive.statusId) : null
        const lockedTaskFields = busy || Boolean(createdTask)
        const submitLabel = busy
          ? t('runLaunching')
          : (createdTask
            ? t('runRetryChat')
            : t(mode === 'chat' ? 'runLaunchChat' : 'runLaunchBoard'))

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: tf('runRoutineTitle', { title: routine.title }),
          closeLabel: t('cancel'),
          className: 'tbp-modal tbp-modal-lg',
          contentClassName: 'tbp-modal-content',
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
            h(Button, {
              variant: 'primary',
              disabled: busy || blocked || !title.trim() || !projectId,
              icon: h(mode === 'chat' ? IconPlayOutlineRegular : IconPlusOutlineRegular, { size: 12 }),
              onClick: launch,
            }, submitLabel)),
        }, h('form', { className: 'tbp-form', id: 'tbp-run-routine-panel', onSubmit: launch },
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
          createdTask ? h('div', { className: 'tbp-banner', role: 'status' },
            h('span', { style: { flex: 1 } }, tf('routineRetryHint', { id: createdTask.identifier || createdTask.taskId }))) : null,
          !createdTask && latestActive ? h('div', { className: 'tbp-banner tbp-routine-active-banner' },
            h(StageIcon, { category: latestActiveStage?.category ?? 'started', color: latestActiveStage?.color, size: 13 }),
            h('span', { className: 'tbp-routine-active-copy' },
              activeTasks.length === 1
                ? tf('routineActiveBannerOne', { id: latestActiveIdent, title: latestActive.title })
                : tf('routineActiveBannerMany', { n: activeTasks.length, id: latestActiveIdent })),
            h(Button, {
              size: 'sm',
              variant: 'outline',
              disabled: busy,
              onClick: () => {
                onSelectTask?.(latestActive.id)
                onClose()
              },
            }, tf('routineOpenActive', { id: latestActiveIdent }))) : null,
          SegmentedTabs && !createdTask ? h(SegmentedTabs, {
            size: 'sm',
            label: tf('runRoutineTitle', { title: routine.title }),
            value: mode,
            items: [
              { id: 'tbp-rr-chat', panelId: 'tbp-run-routine-panel', value: 'chat', label: t('runModeChat') },
              { id: 'tbp-rr-board', panelId: 'tbp-run-routine-panel', value: 'board', label: t('runModeBoard') },
            ],
            onChange: next => { setMode(next); setError(null) },
          }) : null,
          h('div', { className: mode === 'board' ? 'tbp-form-grid' : 'tbp-field' },
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-rr-proj' }, t('runTargetProject')),
              h(SelectField, {
                id: 'tbp-rr-proj',
                value: projectId,
                disabled: lockedTaskFields || projects.length === 0,
                options: projects.map(p => ({
                  value: p.id,
                  label: `${displayProjectName(p.name)} (${p.key})`,
                  icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
                })),
                onChange: setProjectId,
              })),
            mode === 'board' ? h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-rr-stage' }, t('propStage')),
              h(SelectField, {
                id: 'tbp-rr-stage',
                value: statusId,
                disabled: lockedTaskFields || availStages.length === 0,
                options: availStages.map(s => ({
                  value: s.id,
                  label: displayStageName(s.name),
                  icon: h(StageIcon, { category: s.category, color: s.color, size: 13 }),
                })),
                onChange: setStatusId,
              })) : null),
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-rr-title' }, t('runTaskTitle')),
            h(Input, {
              id: 'tbp-rr-title',
              className: 'tbp-input',
              value: title,
              maxLength: 200,
              disabled: lockedTaskFields,
              placeholder: t('titlePlaceholder'),
              onChange: e => setTitle(e.target.value),
              onKeyDown: e => {
                if (e.key === 'Enter' && !isComposingEvent(e)) {
                  e.preventDefault()
                  if (e.metaKey || e.ctrlKey) void launch()
                  else descRef.current?.focus()
                }
              },
            })),
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-rr-desc' }, t('runInstructionsLabel')),
            h('div', { className: 'tbp-composer-box' },
              h(SkillComposerTextarea, {
                id: 'tbp-rr-desc',
                textareaRef: descRef,
                value: description,
                disabled: lockedTaskFields,
                placeholder: t('routinePromptPlaceholder'),
                skills,
                minHeight: 108,
                maxHeight: 260,
                onChange: setDescription,
                onSubmit: () => void launch(),
              }),
              h('div', { className: 'tbp-composer-bar' },
                h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                  skills.length > 0 && !createdTask ? h('button', {
                    type: 'button',
                    className: 'tbp-composer-slash-btn',
                    disabled: lockedTaskFields,
                    onMouseDown: e => e.preventDefault(),
                    onClick: triggerSlashButton,
                  }, h(KeyHint, { keys: ['/'] }), t('skillsHint')) : null),
                h('span', { className: 'tbp-composer-hint' }, h(KeyHint, { keys: ['⌘', '↵'] })))),
            mode === 'chat' && capabilities?.attachments && specImageCount > 0 ? h('div', { className: 'tbp-start-images-hint' },
              h(IconImageGlyph, { size: 13 }),
              h('span', null, specImageCount === 1 ? t('startImagesHintOne') : tf('startImagesHint', { n: specImageCount }))) : null),
          mode === 'chat' ? h(React.Fragment, null,
            h(StartModelField, {
              selection: modelSelection,
              onChange: setModelSelection,
              disabled: busy,
              idPrefix: 'tbp-rr',
            }),
            h(StartRoleField, {
              value: roleId,
              onChange: setRoleId,
              disabled: busy,
              idPrefix: 'tbp-rr',
            }),
            (capabilities?.worktrees || useWorktree) ? h(React.Fragment, null,
              blocked ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, t('noWorktree')) : null,
              h('label', { className: 'tbp-switch-card' },
                h('div', { className: 'tbp-switch-copy' },
                  h('strong', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                    h(IconBranchOutlineRegular, { size: 14 }), t('startWorktreeLabel'))),
                h(Switch, { checked: useWorktree, disabled: busy, onChange: setUseWorktree, label: t('startWorktreeLabel') })),
              useWorktree ? h('div', { className: 'tbp-field' },
                h('label', { htmlFor: 'tbp-rr-branch' }, t('startBranchLabel')),
                h(Input, {
                  id: 'tbp-rr-branch',
                  className: 'tbp-input',
                  value: branchName,
                  disabled: busy,
                  placeholder: t('startBranchPlaceholder'),
                  onChange: e => setBranchName(e.target.value),
                })) : null) : null) : null))
      }

      function DeleteRoutineModal({ routine, onClose, onDeleted, showToast }) {
        const [ack, setAck] = React.useState(false)
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)

        const confirm = async () => {
          if (busy) return
          setBusy(true)
          setError(null)
          const res = await execOp({
            action: 'delete_routine',
            routineId: routine.id,
            expectedVersion: routine.version,
          })
          setBusy(false)
          if (!res.ok) {
            if (isConflictResult(res)) {
              setError(t('routineConflictBanner'))
              void store.refresh?.({ force: true })
            } else {
              setError(res.message)
            }
            return
          }
          showToast(t('routineDeleted'))
          onDeleted?.(routine.id)
          onClose()
        }

        if (RiskConfirmation && !error) {
          return h(RiskConfirmation, {
            open: true,
            title: t('deleteRoutineTitle'),
            description: `${routine.title} · ${t('deleteRoutineHint')}`,
            acknowledgeLabel: t('ackDeleteRoutine'),
            cancelLabel: t('cancel'),
            closeLabel: t('cancel'),
            confirmLabel: t('delete'),
            acknowledged: ack,
            disabled: busy,
            onAcknowledgedChange: setAck,
            onCancel: () => { if (!busy) onClose() },
            onConfirm: () => { void confirm() },
          })
        }

        return h(Modal, {
          open: true,
          onClose: () => { if (!busy) onClose() },
          title: t('deleteRoutineTitle'),
          description: routine.title,
          tone: 'warning',
          closeLabel: t('cancel'),
          className: 'tbp-modal tbp-modal-md',
          contentClassName: 'tbp-modal-content',
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: busy, 'data-modal-autofocus': true, onClick: onClose }, t('cancel')),
            h(Button, {
              variant: 'primary',
              className: 'tbp-danger-fill',
              disabled: busy,
              onClick: confirm,
            }, t('delete'))),
        }, h('div', { className: 'tbp-form' },
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
          h('span', { style: { fontSize: 12, color: 'var(--tbp-t2)' } }, t('deleteRoutineHint'))))
      }

      function RoutineDetailDrawer({
        routine,
        runtime,
        tasks = [],
        stageById,
        projectById,
        labelById,
        now,
        pinBusy = false,
        onClose,
        onRunRoutine,
        onQuickAddToBoard,
        onEditRoutine,
        onDuplicateRoutine,
        onTogglePin,
        onDeleteRoutine,
        onSelectTask,
        onPreviewImage,
      }) {
        const proj = routine.projectId ? projectById.get(routine.projectId) ?? null : null
        const labels = (Array.isArray(routine.labelIds) ? routine.labelIds : [])
          .map(id => labelById.get(id))
          .filter(Boolean)
        const freshness = getRoutineFreshness(routine, now)
        const cadenceLabel = formatCadenceLabel(routine.cadenceDays, t, tf)
        const lastRunAgo = routine.lastRunAt ? formatRelativeDays(routine.lastRunAt, t, tf, now) : ''
        const runCount = Number.isInteger(routine.runCount) && routine.runCount >= 0 ? routine.runCount : 0
        const runsSummary = routine.lastRunAt
          ? (runCount <= 1
            ? tf('routineLastRunSummaryOne', { ago: lastRunAgo })
            : tf('routineLastRunSummaryMany', { ago: lastRunAgo, n: runCount }))
          : (runCount > 0
            ? (runCount === 1 ? t('routineRunsOne') : tf('routineRunsMany', { n: runCount }))
            : t('routineNeverRun'))

        const overflowItems = [
          {
            key: 'add-board',
            label: t('routineAddBoardAction'),
            icon: h(IconPlusOutlineRegular, { size: 13 }),
            onSelect: () => onQuickAddToBoard(routine),
          },
          {
            key: 'duplicate',
            label: t('routineDuplicateAction'),
            icon: h(IconCopyOutlineRegular, { size: 13 }),
            onSelect: () => onDuplicateRoutine(routine),
          },
          '-',
          {
            key: 'delete',
            label: t('routineDeleteAction'),
            icon: h(IconTrashOutlineRegular, { size: 13 }),
            danger: true,
            onSelect: () => onDeleteRoutine(routine),
          },
        ]

        return h('aside', { className: 'tbp-drawer tbp-routine-drawer', 'aria-label': routine.title },
          h('div', { className: 'tbp-drawer-head' },
            h('div', { className: 'tbp-crumb' },
              proj
                ? h('span', { className: 'tbp-crumb-project' },
                  h('span', { className: 'tbp-dot', style: { background: proj.color } }),
                  h('span', null, displayProjectName(proj.name)))
                : h('span', { className: 'tbp-crumb-project' },
                  h('span', { className: 'tbp-dot is-global' }),
                  h('span', null, t('routineScopeGlobalShort'))),
              proj ? h('span', { className: 'tbp-proj-key' }, proj.key) : null),
            h('div', { className: 'tbp-drawer-head-end' },
              wrapTip(t(routine.pinned ? 'routineUnpinAction' : 'routinePinAction'), h('button', {
                type: 'button',
                className: `tbp-btn${routine.pinned ? ' is-pinned' : ''}`,
                'data-ghost': 'true',
                disabled: pinBusy,
                'aria-pressed': Boolean(routine.pinned),
                'aria-label': t(routine.pinned ? 'routineUnpinAction' : 'routinePinAction'),
                onClick: () => onTogglePin(routine),
              }, h(routine.pinned ? IconPinFillRegular : IconPinOutlineRegular, { size: 14 }))),
              h(Button, {
                size: 'sm',
                variant: 'primary',
                icon: h(IconPlayOutlineRegular, { size: 12 }),
                onClick: () => onRunRoutine(routine),
              }, t('routineRunBtn')),
              h(Button, {
                size: 'sm',
                variant: 'outline',
                icon: h(IconEditOutlineRegular, { size: 12 }),
                onClick: () => onEditRoutine(routine),
              }, t('edit')),
              h(PortalMenu, {
                align: 'end',
                items: overflowItems,
                trigger: ({ toggle }) => wrapTip(t('specMoreActions'), h('button', {
                  type: 'button',
                  className: 'tbp-btn',
                  'data-ghost': 'true',
                  'aria-label': t('specMoreActions'),
                  onClick: toggle,
                }, h(IconEllipsisOutlineRegular, { size: 14 }))),
              }),
              wrapTip(t('close'), h('button', {
                type: 'button',
                className: 'tbp-btn',
                'data-ghost': 'true',
                'aria-label': t('close'),
                onClick: onClose,
              }, h(IconCloseOutlineRegular, { size: 14 }))))),
          h('div', { className: 'tbp-drawer-body' },
            h('h2', { className: 'tbp-rd-title' }, routine.title),
            freshness.state === 'due' ? h('div', { className: 'tbp-banner', 'data-tone': 'warn' },
              h(IconAlarmClockOutlineRegular, { size: 15, style: { flex: 'none' } }),
              h('span', { style: { flex: 1 } },
                freshness.daysSince === null
                  ? tf('routineDueBannerNever', { cadence: cadenceLabel })
                  : tf('routineDueBannerOverdue', { cadence: cadenceLabel, ago: lastRunAgo }))) : null,
            h('div', { className: 'tbp-kv-list tbp-rd-meta' },
              h('div', { className: 'tbp-kv-row' },
                h('span', { className: 'tbp-kv-key' }, t('routineFieldScope')),
                h('div', { className: 'tbp-kv-val tbp-rd-kv-static' },
                  proj
                    ? h(React.Fragment, null,
                      h('span', { className: 'tbp-dot', style: { background: proj.color } }),
                      h('span', { className: 'tbp-kv-text' }, displayProjectName(proj.name)),
                      h('span', { className: 'tbp-kv-mono' }, proj.key))
                    : h(React.Fragment, null,
                      h('span', { className: 'tbp-dot is-global' }),
                      h('span', { className: 'tbp-kv-text' }, t('routineScopeGlobal'))))),
              h('div', { className: 'tbp-kv-row' },
                h('span', { className: 'tbp-kv-key' }, t('routineFieldCadence')),
                h('div', { className: 'tbp-kv-val tbp-rd-kv-static' },
                  h(IconAlarmClockOutlineRegular, { size: 12, style: { flex: 'none', color: 'var(--tbp-t3)' } }),
                  h('span', { className: 'tbp-kv-text' }, cadenceLabel),
                  freshness.state === 'fresh' ? h('span', { className: 'tbp-rd-sub-note' }, tf('routineNextDueIn', { n: freshness.nextInDays })) : null)),
              h('div', { className: 'tbp-kv-row' },
                h('span', { className: 'tbp-kv-key' }, t('routineFieldPriority')),
                h('div', { className: 'tbp-kv-val tbp-rd-kv-static' },
                  h(PriorityIcon, { priority: routine.priority || 'none', size: 12 }),
                  h('span', { className: 'tbp-kv-text' }, t(`prio_${routine.priority || 'none'}`)))),
              h('div', { className: 'tbp-kv-row' },
                h('span', { className: 'tbp-kv-key' }, t('routineFieldRuns')),
                h('div', { className: 'tbp-kv-val tbp-rd-kv-static' },
                  h('span', { className: 'tbp-kv-text' }, runsSummary))),
              routine.modelSelection?.model ? h('div', { className: 'tbp-kv-row' },
                h('span', { className: 'tbp-kv-key' }, t('routineFieldModel')),
                h('div', { className: 'tbp-kv-val tbp-rd-kv-static' },
                  h('span', { className: 'tbp-kv-mono tbp-rd-model-val' },
                    routine.modelSelection.reasoningEffort
                      ? `${routine.modelSelection.model} (${routine.modelSelection.reasoningEffort})`
                      : routine.modelSelection.model))) : null,
              routine.useWorktree ? h('div', { className: 'tbp-kv-row' },
                h('span', { className: 'tbp-kv-key' }, t('routineFieldWorktree')),
                h('div', { className: 'tbp-kv-val tbp-rd-kv-static' },
                  h(IconBranchOutlineRegular, { size: 12, style: { flex: 'none', color: 'var(--tbp-t3)' } }),
                  h('span', { className: 'tbp-kv-text' }, t('routineWorktreeEnabled')))) : null,
              labels.length > 0 ? h('div', { className: 'tbp-kv-row is-labels' },
                h('span', { className: 'tbp-kv-key' }, t('propLabels')),
                h('div', { className: 'tbp-kv-val tbp-kv-labels' },
                  labels.map(lbl => h('span', {
                    key: lbl.id,
                    className: 'tbp-label-pill',
                    style: { '--lbl-c': lbl.color },
                  }, h('span', { className: 'tbp-label-dot' }), lbl.name)))) : null),
            h('section', { className: 'tbp-section' },
              h('div', { className: 'tbp-sec-head' },
                h('h3', { className: 'tbp-sec-title' }, t('routinePromptSection')),
                h('div', { className: 'tbp-sec-acts' },
                  h('button', {
                    type: 'button',
                    className: 'tbp-btn',
                    'data-ghost': 'true',
                    onClick: () => onEditRoutine(routine),
                  }, h(IconEditOutlineRegular, { size: 12 }), t('edit')))),
              routine.description && routine.description.trim()
                ? h(SpecMarkdownView, {
                  text: routine.description,
                  className: 'tbp-spec-md tbp-rd-md',
                  onPreviewImage,
                })
                : h('button', {
                  type: 'button',
                  className: 'tbp-spec-preview-empty',
                  onClick: () => onEditRoutine(routine),
                }, h(IconEditOutlineRegular, { size: 13 }), t('routinePromptEmpty'))),
            h('section', { className: 'tbp-section' },
              h('div', { className: 'tbp-sec-head' },
                h('h3', { className: 'tbp-sec-title' },
                  t('routineHistorySection'),
                  h('span', { className: 'tbp-sec-cnt' }, tasks.length))),
              tasks.length === 0
                ? h('p', { className: 'tbp-rd-empty-runs' }, t('routineHistoryEmpty'))
                : h('div', { className: 'tbp-rd-runs' },
                  tasks.map(tk => {
                    const st = stageById.get(tk.statusId)
                    const tkProj = projectById.get(tk.projectId)
                    const ident = `${tkProj?.key ?? 'TASK'}-${tk.number}`
                    const rt = getTaskRuntime(tk, runtime)
                    return h('button', {
                      key: tk.id,
                      type: 'button',
                      className: 'tbp-rd-run-row',
                      onClick: () => onSelectTask(tk.id),
                    },
                    h(StageIcon, { category: st?.category ?? 'unstarted', color: st?.color, size: 13 }),
                    h('span', { className: 'tbp-card-id' }, ident),
                    h('span', { className: 'tbp-rd-run-title', title: tk.title }, tk.title),
                    h(RuntimeBadge, { rt }),
                    h('span', { className: 'tbp-rd-run-time' }, formatRelativeDays(tk.createdAt, t, tf, now)))
                  })))))
      }

      const RoutineCard = memo(function RoutineCard({
        routine,
        project,
        labels,
        activeTasks,
        stageById,
        projectById,
        runtime,
        now,
        selected,
        pinBusy,
        onSelect,
        onSelectTask,
        onRun,
        onQuickAddToBoard,
        onEdit,
        onDuplicate,
        onTogglePin,
        onDelete,
      }) {
        const freshness = getRoutineFreshness(routine, now)
        const snippet = extractRoutineSnippet(routine.description)
        const hasMeta = labels.length > 0 || Boolean(routine.useWorktree) || Boolean(routine.modelSelection?.model)
        const activeTk = activeTasks[0] ?? null
        const activeSt = activeTk ? stageById.get(activeTk.statusId) : null
        const activeProj = activeTk ? projectById.get(activeTk.projectId) : null
        const activeIdent = activeTk ? `${activeProj?.key ?? 'TASK'}-${activeTk.number}` : ''
        const activeRt = activeTk ? getTaskRuntime(activeTk, runtime) : null

        const cadenceBadge = (() => {
          if (freshness.state === 'on_demand') return null
          if (freshness.state === 'due') {
            const label = freshness.daysSince === null
              ? t('routineDueNow')
              : (freshness.overdueDays > 0
                ? tf('routineOverdueDays', { n: freshness.overdueDays })
                : tf('routineDueSince', { n: freshness.daysSince }))
            return wrapTip(formatCadenceLabel(routine.cadenceDays, t, tf), h('span', {
              className: 'tbp-rc-cadence',
              'data-state': 'due',
            }, h(IconAlarmClockOutlineRegular, { size: 11 }), h('span', null, label)), 'top')
          }
          return wrapTip(tf('routineNextDueIn', { n: freshness.nextInDays }), h('span', {
            className: 'tbp-rc-cadence',
            'data-state': 'fresh',
          }, h(IconAlarmClockOutlineRegular, { size: 11 }), h('span', null, formatCadenceShort(routine.cadenceDays, t, tf))), 'top')
        })()

        const runCount = Number.isInteger(routine.runCount) && routine.runCount >= 0 ? routine.runCount : 0
        const recencyText = routine.lastRunAt
          ? (runCount <= 1
            ? tf('routineLastRunSummaryOne', { ago: formatRelativeDays(routine.lastRunAt, t, tf, now) })
            : tf('routineLastRunSummaryMany', { ago: formatRelativeDays(routine.lastRunAt, t, tf, now), n: runCount }))
          : (runCount > 0
            ? (runCount === 1 ? t('routineRunsOne') : tf('routineRunsMany', { n: runCount }))
            : t('routineNeverRun'))

        const menuItems = [
          { key: 'run', label: t('routineRunAction'), icon: h(IconPlayOutlineRegular, { size: 13 }), onSelect: () => onRun(routine) },
          { key: 'board', label: t('routineAddBoardAction'), icon: h(IconPlusOutlineRegular, { size: 13 }), onSelect: () => onQuickAddToBoard(routine) },
          { key: 'edit', label: t('edit'), icon: h(IconEditOutlineRegular, { size: 13 }), onSelect: () => onEdit(routine) },
          {
            key: 'pin',
            label: t(routine.pinned ? 'routineUnpinAction' : 'routinePinAction'),
            icon: h(routine.pinned ? IconPinFillRegular : IconPinOutlineRegular, { size: 13 }),
            onSelect: () => onTogglePin(routine),
          },
          { key: 'duplicate', label: t('routineDuplicateAction'), icon: h(IconCopyOutlineRegular, { size: 13 }), onSelect: () => onDuplicate(routine) },
          '-',
          { key: 'delete', label: t('delete'), icon: h(IconTrashOutlineRegular, { size: 13 }), danger: true, onSelect: () => onDelete(routine) },
        ]

        const cardCls = [
          'tbp-routine-card',
          selected ? 'is-selected' : '',
          freshness.state === 'due' ? 'is-due' : '',
        ].filter(Boolean).join(' ')

        return h('article', {
          className: cardCls,
          'data-routine-id': routine.id,
          onClick: () => onSelect(routine.id),
        },
        h('div', { className: 'tbp-rc-top' },
          h('div', { className: 'tbp-rc-top-l' },
            h('span', { className: 'tbp-rc-scope' },
              project
                ? h(React.Fragment, null,
                  h('span', { className: 'tbp-dot', style: { background: project.color } }),
                  h('span', { className: 'tbp-rc-scope-name' }, displayProjectName(project.name)),
                  h('span', { className: 'tbp-proj-key' }, project.key))
                : h(React.Fragment, null,
                  h('span', { className: 'tbp-dot is-global' }),
                  h('span', { className: 'tbp-rc-scope-name' }, t('routineScopeGlobalShort')))),
            routine.priority && routine.priority !== 'none'
              ? wrapTip(t(`prio_${routine.priority}`), h('span', { className: 'tbp-rc-prio' },
                h(PriorityIcon, { priority: routine.priority, size: 12 })), 'top')
              : null,
            cadenceBadge),
          h('div', { className: 'tbp-rc-top-r' },
            wrapTip(t(routine.pinned ? 'routineUnpinAction' : 'routinePinAction'), h('button', {
              type: 'button',
              className: `tbp-inline-trigger tbp-rc-pin${routine.pinned ? ' is-pinned' : ''}`,
              disabled: pinBusy,
              'aria-pressed': Boolean(routine.pinned),
              'aria-label': t(routine.pinned ? 'routineUnpinAction' : 'routinePinAction'),
              onClick: e => { e.stopPropagation(); onTogglePin(routine) },
            }, h(routine.pinned ? IconPinFillRegular : IconPinOutlineRegular, { size: 13 })), 'top'),
            h(PortalMenu, {
              align: 'end',
              items: menuItems,
              trigger: ({ toggle }) => h('button', {
                type: 'button',
                className: 'tbp-inline-trigger',
                'aria-label': t('specMoreActions'),
                onClick: toggle,
              }, h(IconEllipsisOutlineRegular, { size: 13 })),
            }))),
        h('button', {
          type: 'button',
          className: 'tbp-rc-body-btn',
          onClick: e => { e.stopPropagation(); onSelect(routine.id) },
        },
        h('span', { className: 'tbp-rc-title', title: routine.title }, routine.title),
        snippet ? h('span', { className: 'tbp-rc-snippet', title: snippet }, snippet) : null),
        hasMeta ? h('div', { className: 'tbp-rc-meta' },
          labels.slice(0, 3).map(lbl => h('span', {
            key: lbl.id,
            className: 'tbp-label-pill',
            style: { '--lbl-c': lbl.color },
          }, h('span', { className: 'tbp-label-dot' }), lbl.name)),
          labels.length > 3 ? h('span', { className: 'tbp-rc-pill' }, `+${labels.length - 3}`) : null,
          routine.useWorktree ? h('span', { className: 'tbp-rc-pill' },
            h(IconBranchOutlineRegular, { size: 11 }), t('routineFieldWorktree')) : null,
          routine.modelSelection?.model ? h('span', { className: 'tbp-rc-pill is-mono', title: routine.modelSelection.model }, routine.modelSelection.model) : null) : null,
        h('div', { className: 'tbp-rc-foot' },
          h('div', { className: 'tbp-rc-foot-l' },
            activeTk
              ? h('button', {
                type: 'button',
                className: 'tbp-rc-active-chip',
                onClick: e => { e.stopPropagation(); onSelectTask(activeTk.id) },
              },
              h(StageIcon, { category: activeSt?.category ?? 'started', color: activeSt?.color, size: 12 }),
              h('span', { className: 'tbp-card-id' }, activeIdent),
              h(RuntimeBadge, { rt: activeRt }),
              activeTasks.length > 1 ? h('span', { className: 'tbp-rc-active-more' }, `+${activeTasks.length - 1}`) : null)
              : h('span', { className: 'tbp-rc-recency' }, recencyText)),
          h(Button, {
            size: 'sm',
            variant: freshness.state === 'due' ? 'primary' : 'outline',
            icon: h(IconPlayOutlineRegular, { size: 12 }),
            onClick: e => { e.stopPropagation(); onRun(routine) },
          }, t('routineRunBtn'))))
      })

      function RoutinesView({
        routines,
        scopedRoutines,
        filteredRoutines,
        routineTasksMap,
        projectById,
        labelById,
        stageById,
        runtime,
        now,
        projectFilter,
        routineFilter,
        onChangeRoutineFilter,
        projectOnlyRoutines,
        onToggleProjectOnly,
        selectedRoutineId,
        pinBusyId,
        addingStarterKey,
        onSelectRoutine,
        onSelectTask,
        onRunRoutine,
        onQuickAddToBoard,
        onCreateRoutine,
        onQuickCreateStarter,
        onEditRoutine,
        onDuplicateRoutine,
        onTogglePin,
        onDeleteRoutine,
        onClearFilters,
      }) {
        const starters = STARTER_ROUTINES[activeLang()] ?? STARTER_ROUTINES.en
        const counts = React.useMemo(() => {
          let due = 0
          let active = 0
          let pinned = 0
          for (const r of scopedRoutines) {
            if (getRoutineFreshness(r, now).state === 'due') due += 1
            if ((routineTasksMap.get(r.id)?.active?.length ?? 0) > 0) active += 1
            if (r.pinned) pinned += 1
          }
          return { total: scopedRoutines.length, due, active, pinned }
        }, [scopedRoutines, routineTasksMap, now])

        if (routines.length === 0) {
          return h('div', { className: 'tbp-routines' },
            h('section', { className: 'tbp-routines-hero' },
              h('div', { className: 'tbp-routines-hero-ico', 'aria-hidden': true },
                h(IconQueueOutlineRegular, { size: 24 })),
              h('h2', { className: 'tbp-routines-hero-title' }, t('routineEmptyTitle')),
              h('p', { className: 'tbp-routines-hero-hint' }, t('routineEmptyHint')),
              h(Button, {
                variant: 'primary',
                icon: h(IconPlusOutlineRegular, { size: 13 }),
                onClick: () => onCreateRoutine(null),
              }, t('newRoutine'))),
            h('section', { className: 'tbp-starter-sec' },
              h('h3', { className: 'tbp-starter-heading' }, t('routineStarterHeading')),
              h('div', { className: 'tbp-starter-grid' },
                starters.map(st => {
                  const isAdding = addingStarterKey === st.key
                  return h('div', { key: st.key, className: 'tbp-starter-card' },
                    h('div', { className: 'tbp-starter-top' },
                      h('span', { className: 'tbp-rc-cadence', 'data-state': 'fresh' },
                        h(IconAlarmClockOutlineRegular, { size: 11 }),
                        h('span', null, formatCadenceShort(st.cadenceDays, t, tf))),
                      h(PriorityIcon, { priority: st.priority, size: 12 })),
                    h('button', {
                      type: 'button',
                      className: 'tbp-starter-body-btn',
                      onClick: () => onCreateRoutine({
                        title: st.title,
                        description: st.description,
                        cadenceDays: st.cadenceDays,
                        priority: st.priority,
                      }),
                    },
                    h('span', { className: 'tbp-rc-title', title: st.title }, st.title),
                    h('span', { className: 'tbp-rc-snippet', title: st.description }, st.description)),
                    h('div', { className: 'tbp-starter-foot' },
                      h(Button, {
                        size: 'sm',
                        variant: 'ghost',
                        disabled: Boolean(addingStarterKey),
                        onClick: () => onCreateRoutine({
                          title: st.title,
                          description: st.description,
                          cadenceDays: st.cadenceDays,
                          priority: st.priority,
                        }),
                      }, t('routineStarterCustomize')),
                      h(Button, {
                        size: 'sm',
                        variant: 'outline',
                        disabled: Boolean(addingStarterKey),
                        icon: h(IconPlusOutlineRegular, { size: 12 }),
                        onClick: () => onQuickCreateStarter(st),
                      }, isAdding ? t('saving') : t('routineStarterAdd'))))
                }))))
        }

        const showStrip = counts.due > 0 || counts.active > 0 || counts.pinned > 0 || projectFilter !== 'all'

        return h('div', { className: 'tbp-routines' },
          showStrip ? h('div', { className: 'tbp-routines-strip' },
            h('div', { className: 'tbp-routines-strip-l', role: 'group', 'aria-label': t('filters') },
              h(FilterChip, {
                active: routineFilter === 'all',
                onClick: () => onChangeRoutineFilter('all'),
              }, t('routineFilterAll'), h('span', { className: 'tbp-strip-cnt' }, counts.total)),
              counts.due > 0 ? h(FilterChip, {
                active: routineFilter === 'due',
                onClick: () => onChangeRoutineFilter(routineFilter === 'due' ? 'all' : 'due'),
              },
              h('span', { className: 'tbp-routine-due-dot', 'aria-hidden': true }),
              t('routineFilterDue'),
              h('span', { className: 'tbp-strip-cnt' }, counts.due)) : null,
              counts.active > 0 ? h(FilterChip, {
                active: routineFilter === 'active',
                onClick: () => onChangeRoutineFilter(routineFilter === 'active' ? 'all' : 'active'),
              }, t('routineFilterActive'), h('span', { className: 'tbp-strip-cnt' }, counts.active)) : null,
              counts.pinned > 0 ? h(FilterChip, {
                active: routineFilter === 'pinned',
                onClick: () => onChangeRoutineFilter(routineFilter === 'pinned' ? 'all' : 'pinned'),
              }, t('routineFilterPinned'), h('span', { className: 'tbp-strip-cnt' }, counts.pinned)) : null),
            projectFilter !== 'all' ? h(FilterChip, {
              className: 'tbp-routines-proj-only',
              active: projectOnlyRoutines,
              onClick: onToggleProjectOnly,
            }, t('routineProjectOnly')) : null) : null,
          filteredRoutines.length === 0
            ? h('div', { className: 'tbp-empty-state' },
              h(IconQueueOutlineRegular, { size: 24 }),
              h('p', { style: { fontWeight: 500, color: 'var(--tbp-t2)' } }, t('routineNoMatches')),
              h(Button, { size: 'sm', variant: 'outline', onClick: onClearFilters }, t('clearFilters')))
            : (() => {
              const renderRoutineCard = r => {
                const proj = r.projectId ? projectById.get(r.projectId) ?? null : null
                const lbls = (Array.isArray(r.labelIds) ? r.labelIds : [])
                  .map(id => labelById.get(id))
                  .filter(Boolean)
                const activeList = routineTasksMap.get(r.id)?.active ?? []
                return h(RoutineCard, {
                  key: r.id,
                  routine: r,
                  project: proj,
                  labels: lbls,
                  activeTasks: activeList,
                  stageById,
                  projectById,
                  runtime,
                  now,
                  selected: selectedRoutineId === r.id,
                  pinBusy: pinBusyId === r.id,
                  onSelect: onSelectRoutine,
                  onSelectTask,
                  onRun: onRunRoutine,
                  onQuickAddToBoard,
                  onEdit: onEditRoutine,
                  onDuplicate: onDuplicateRoutine,
                  onTogglePin,
                  onDelete: onDeleteRoutine,
                })
              }
              if (useVirtualizer && filteredRoutines.length > VIRTUAL_ROUTINE_THRESHOLD) {
                return h(VirtualRoutineGrid, { items: filteredRoutines, renderCard: renderRoutineCard })
              }
              return h('div', { className: 'tbp-routine-grid' }, filteredRoutines.map(renderRoutineCard))
            })())
      }


      return {
        RoutineFormModal,
        RunRoutineModal,
        DeleteRoutineModal,
        RoutineDetailDrawer,
        RoutineCard,
        RoutinesView,
      }
    }

    return { createRoutinesViews }
  },
})
