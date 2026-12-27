window.__ModuleLoader__.load({
  id: 'dsh-task-board',
  chunk: 'client.manage.js',
  factory(require) {
    const React = require('react')
    const {
      Button, Checkbox, DiffBlock, Input, Modal, SegmentedTabs, Switch, Tag, TextShimmer, IconChevronDownOutlineRegular, IconChevronUpOutlineRegular, IconCloseOutlineRegular, IconEditOutlineRegular, IconPlusOutlineRegular, IconRefreshOutlineRegular, IconRightUpOutlineRegular, IconSparkleRegular, IconTrashOutlineRegular, IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement

    function createManageViews(deps) {
      const {
        api, ctx, store, t, tf, activeLang, useLocale, formatOpError, wrapTip, isComposingEvent, renderNativeDiff, safeDiffTotals, execOp, displayProjectName, displayStageName, stagesForProject, labelsForProject, projectHasCustomStages, sortStages, resolveTurnEndMove, taskDisplay, taskLabel, STAGE_CATEGORIES, STAGE_COLORS, LABEL_COLORS, PRIORITY_ORDER, DeleteStageModal, KickoffTemplateEditor, ProjectPolicyFields, PriorityIcon, ResourceIcon, SelectField, StageIcon, TaskPickerMenu,
      } = deps

      function ManageModal({ state, initialScopeProjectId, onClose, showToast }) {
        const [tab, setTab] = React.useState('stages')
        const [scopeId, setScopeId] = React.useState(initialScopeProjectId && initialScopeProjectId !== 'all' ? initialScopeProjectId : '')
        const [editStageId, setEditStageId] = React.useState(null)
        const [stageDraft, setStageDraft] = React.useState(null)
        const [deleteStageTarget, setDeleteStageTarget] = React.useState(null)
        const [confirmResetStages, setConfirmResetStages] = React.useState(false)
        const [newStageName, setNewStageName] = React.useState('')
        const [newStageCat, setNewStageCat] = React.useState('started')
        const [newStageColor, setNewStageColor] = React.useState(STAGE_COLORS[1])
        const [newStageCollapsed, setNewStageCollapsed] = React.useState(false)

        const [editLabelId, setEditLabelId] = React.useState(null)
        const [labelDraft, setLabelDraft] = React.useState(null)
        const [confirmDelLabelId, setConfirmDelLabelId] = React.useState(null)
        const [newLabelName, setNewLabelName] = React.useState('')
        const [newLabelScope, setNewLabelScope] = React.useState('')
        const [newLabelColor, setNewLabelColor] = React.useState(LABEL_COLORS[0])

        const [editProjId, setEditProjId] = React.useState(null)
        const [projDraft, setProjDraft] = React.useState(null)
        const [confirmDelProjId, setConfirmDelProjId] = React.useState(null)
        const [migrateProjId, setMigrateProjId] = React.useState('')

        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState(null)

        const hasCustomStages = scopeId ? projectHasCustomStages(state, scopeId) : true
        const inheritingGlobal = Boolean(scopeId && !hasCustomStages)
        const scopedStages = React.useMemo(
          () => (scopeId ? stagesForProject(state, scopeId) : sortStages(state.stages.filter(s => s.projectId === null))),
          [state, scopeId],
        )

        const taskCountByStage = React.useMemo(() => {
          const map = new Map()
          for (const tk of state.tasks) map.set(tk.statusId, (map.get(tk.statusId) ?? 0) + 1)
          return map
        }, [state.tasks])

        const taskCountByLabel = React.useMemo(() => {
          const map = new Map()
          for (const tk of state.tasks) {
            for (const lid of tk.labelIds) map.set(lid, (map.get(lid) ?? 0) + 1)
          }
          return map
        }, [state.tasks])

        const taskCountByProject = React.useMemo(() => {
          const map = new Map()
          for (const tk of state.tasks) map.set(tk.projectId, (map.get(tk.projectId) ?? 0) + 1)
          return map
        }, [state.tasks])

        const sameCatNeighbors = stage => {
          const same = scopedStages.filter(s => s.category === stage.category && s.projectId === stage.projectId)
          const idx = same.findIndex(s => s.id === stage.id)
          return { same, idx }
        }

        const reorderStage = async (stage, dir) => {
          const { same, idx } = sameCatNeighbors(stage)
          const nextIdx = idx + dir
          if (idx < 0 || nextIdx < 0 || nextIdx >= same.length) return
          const ids = same.map(s => s.id)
          const [moved] = ids.splice(idx, 1)
          ids.splice(nextIdx, 0, moved)
          setBusy(true); setError(null)
          const res = await execOp({ action: 'reorder_stages', stageIds: ids })
          setBusy(false)
          if (!res.ok) setError(res.message)
        }

        const saveStageDraft = async stage => {
          if (!stageDraft?.name?.trim()) return
          setBusy(true); setError(null)
          const res = await execOp({
            action: 'update_stage',
            stageId: stage.id,
            expectedVersion: stage.version,
            name: stageDraft.name.trim(),
            category: stageDraft.category,
            color: stageDraft.color,
            collapsedByDefault: stageDraft.collapsedByDefault,
          })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setEditStageId(null); setStageDraft(null)
          showToast(t('stageUpdated'))
        }

        const createStage = async e => {
          e?.preventDefault?.()
          if (!newStageName.trim() || busy) return
          setBusy(true); setError(null)
          const res = await execOp({
            action: 'create_stage',
            name: newStageName.trim(),
            category: newStageCat,
            color: newStageColor,
            collapsedByDefault: newStageCollapsed,
            projectId: scopeId || null,
          })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setNewStageName('')
          showToast(t('stageCreated'))
        }

        const resetProjectStages = async () => {
          if (!scopeId || busy) return
          setBusy(true); setError(null)
          const res = await execOp({ action: 'reset_project_stages', projectId: scopeId })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setConfirmResetStages(false)
          setEditStageId(null)
          showToast(t('stagesReset'))
        }

        const createLabel = async e => {
          e?.preventDefault?.()
          if (!newLabelName.trim() || busy) return
          setBusy(true); setError(null)
          const res = await execOp({
            action: 'create_label',
            name: newLabelName.trim(),
            color: newLabelColor,
            ...(newLabelScope ? { projectId: newLabelScope } : {}),
          })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setNewLabelName('')
          showToast(t('labelCreated'))
        }

        const saveLabelDraft = async lbl => {
          if (!labelDraft?.name?.trim()) return
          setBusy(true); setError(null)
          const res = await execOp({
            action: 'update_label',
            labelId: lbl.id,
            expectedVersion: lbl.version,
            name: labelDraft.name.trim(),
            color: labelDraft.color,
          })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setEditLabelId(null); setLabelDraft(null)
          showToast(t('labelUpdated'))
        }

        const deleteLabel = async lbl => {
          setBusy(true); setError(null)
          const res = await execOp({ action: 'delete_label', labelId: lbl.id })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setConfirmDelLabelId(null)
          showToast(t('labelDeleted'))
        }

        const saveProjDraft = async prj => {
          if (!projDraft?.name?.trim()) return
          setBusy(true); setError(null)
          const res = await execOp({
            action: 'update_project',
            projectId: prj.id,
            expectedVersion: prj.version,
            name: projDraft.name.trim(),
            key: projDraft.key.trim().toUpperCase(),
            cwd: projDraft.cwd.trim() || null,
            color: projDraft.color,
            staleGate: projDraft.staleGate ?? 'block',
            requiredEvidences: Array.isArray(projDraft.requiredEvidences) ? projDraft.requiredEvidences : [],
          })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setEditProjId(null); setProjDraft(null)
          showToast(t('projectUpdated'))
        }

        const deleteProject = async prj => {
          const count = taskCountByProject.get(prj.id) ?? 0
          setBusy(true); setError(null)
          const res = await execOp({
            action: 'delete_project',
            projectId: prj.id,
            ...(count > 0 && migrateProjId ? { moveToProjectId: migrateProjId } : {}),
          })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          setConfirmDelProjId(null)
          showToast(t('projectDeleted'))
        }

        const updateTurnEndMove = async mode => {
          setBusy(true); setError(null)
          const res = await execOp({ action: 'update_settings', turnEndMove: mode })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          showToast(t('settingsSaved'))
        }

        const updateSnapshotPatchOnReview = async enabled => {
          setBusy(true); setError(null)
          const res = await execOp({ action: 'update_settings', snapshotPatchOnReview: Boolean(enabled) })
          setBusy(false)
          if (!res.ok) { setError(res.message); return }
          showToast(t('settingsSaved'))
        }

        const tabItems = [
          { value: 'stages', label: t('tabStages'), id: 'tbp-mg-stages', panelId: 'tbp-mg-stages-p' },
          { value: 'labels', label: t('tabLabels'), id: 'tbp-mg-labels', panelId: 'tbp-mg-labels-p' },
          { value: 'projects', label: t('tabProjects'), id: 'tbp-mg-projects', panelId: 'tbp-mg-projects-p' },
          { value: 'settings', label: t('tabSettings'), id: 'tbp-mg-settings', panelId: 'tbp-mg-settings-p' },
        ]

        return h(React.Fragment, null,
          h(Modal, {
            open: true,
            onClose: () => { if (!busy) onClose() },
            title: t('manageTitle'),
            closeLabel: t('close'),
            className: 'tbp-modal tbp-modal-xl',
            contentClassName: 'tbp-modal-content',
            footer: h(Button, { variant: 'outline', onClick: onClose }, t('done')),
          },
          h('div', { style: { marginBottom: 12 } },
            SegmentedTabs ? h(SegmentedTabs, {
              size: 'sm',
              label: t('manageTitle'),
              value: tab,
              items: tabItems,
              onChange: next => { setTab(next); setError(null) },
            }) : null),
          error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert', style: { marginBottom: 10 } }, error) : null,
          tab === 'stages' ? h('div', { className: 'tbp-form', id: 'tbp-mg-stages-p' },
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-mg-scope' }, t('stageScope')),
              h(SelectField, {
                id: 'tbp-mg-scope',
                value: scopeId,
                disabled: busy,
                options: [
                  { value: '', label: t('scopeGlobalStages'), icon: h('span', { className: 'tbp-dot is-global' }) },
                  ...state.projects.map(p => ({
                    value: p.id,
                    label: `${displayProjectName(p.name)} (${p.key})`,
                    icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
                  })),
                ],
                onChange: val => { setScopeId(val); setEditStageId(null); setConfirmResetStages(false) },
              })),
            scopeId ? h('div', { className: 'tbp-banner', 'data-tone': inheritingGlobal ? undefined : 'warn' },
              h('span', { style: { flex: 1 } }, inheritingGlobal ? t('scopeInheritedNote') : t('scopeCustomNote')),
              !inheritingGlobal && !confirmResetStages ? h(Button, {
                size: 'sm', variant: 'outline', disabled: busy,
                onClick: () => setConfirmResetStages(true),
              }, t('resetToGlobalStages')) : null) : null,
            confirmResetStages ? h('div', { className: 'tbp-confirm-bar' },
              h('span', null, t('resetStagesConfirm')),
              h('div', { style: { display: 'flex', gap: 6 } },
                h(Button, { size: 'sm', variant: 'outline', onClick: () => setConfirmResetStages(false) }, t('cancel')),
                h(Button, { size: 'sm', variant: 'primary', className: 'tbp-danger-fill', disabled: busy, onClick: () => void resetProjectStages() }, t('resetToGlobalStages')))) : null,
            h('span', { style: { fontSize: 11.5, color: 'var(--tbp-t3)' } }, t('stageOrderHint')),
            h('div', { className: 'tbp-manage-list' },
              scopedStages.map(st => {
                const count = taskCountByStage.get(st.id) ?? 0
                const editing = !inheritingGlobal && editStageId === st.id && stageDraft
                const { same, idx } = sameCatNeighbors(st)
                const peerCount = state.stages.filter(x => x.projectId === st.projectId).length
                return h('div', { key: st.id, className: 'tbp-manage-row' },
                  h('div', { className: 'tbp-manage-row-top' },
                    h(StageIcon, { category: st.category, color: st.color, size: 14 }),
                    h('span', { className: 'tbp-manage-name', title: displayStageName(st.name) }, displayStageName(st.name)),
                    h('div', { className: 'tbp-manage-meta' },
                      h(Tag, { tone: 'neutral' }, t(`cat_${st.category}`)),
                      h('span', { className: 'tbp-manage-count' }, tf('tasksCount', { n: count }))),
                    !inheritingGlobal ? h('div', { className: 'tbp-manage-acts' },
                      wrapTip(t('moveUp'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true',
                        disabled: busy || idx <= 0, 'aria-label': t('moveUp'),
                        onClick: () => void reorderStage(st, -1),
                      }, h(IconChevronUpOutlineRegular, { size: 13 })), 'top'),
                      wrapTip(t('moveDown'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true',
                        disabled: busy || idx < 0 || idx >= same.length - 1, 'aria-label': t('moveDown'),
                        onClick: () => void reorderStage(st, 1),
                      }, h(IconChevronDownOutlineRegular, { size: 13 })), 'top'),
                      wrapTip(t('edit'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('edit'),
                        onClick: () => {
                          if (editing) { setEditStageId(null); setStageDraft(null) }
                          else {
                            setEditStageId(st.id)
                            setStageDraft({ name: st.name, category: st.category, color: st.color, collapsedByDefault: Boolean(st.collapsedByDefault) })
                          }
                        },
                      }, h(IconEditOutlineRegular, { size: 13 })), 'top'),
                      wrapTip(t('deleteStage'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true',
                        disabled: busy || peerCount <= 1, 'aria-label': t('deleteStage'),
                        onClick: () => setDeleteStageTarget(st),
                      }, h(IconTrashOutlineRegular, { size: 13 })), 'top')) : h(Tag, { tone: 'outline' }, t('scopeGlobal'))),
                  editing ? h('div', { className: 'tbp-manage-edit' },
                    h('div', { className: 'tbp-manage-input-row' },
                      h(Input, {
                        className: 'tbp-input',
                        value: stageDraft.name, 'aria-label': t('stageName'),
                        onChange: e => setStageDraft(d => ({ ...d, name: e.target.value })),
                      }),
                      h(SelectField, {
                        value: stageDraft.category,
                        disabled: busy,
                        ariaLabel: t('stageCategory'),
                        options: STAGE_CATEGORIES.map(c => ({
                          value: c,
                          label: t(`cat_${c}`),
                          icon: h(StageIcon, { category: c, color: stageDraft.color, size: 13 }),
                        })),
                        onChange: val => setStageDraft(d => ({ ...d, category: val })),
                      })),
                    h('div', { className: 'tbp-swatches' },
                      STAGE_COLORS.map(c => h('button', {
                        key: c, type: 'button', className: 'tbp-swatch', style: { background: c },
                        'aria-label': c, 'aria-pressed': stageDraft.color === c,
                        onClick: () => setStageDraft(d => ({ ...d, color: c })),
                      }))),
                    h('div', { className: 'tbp-manage-foot-row' },
                      h('label', { className: 'tbp-switch-row' },
                        h(Switch, {
                          checked: stageDraft.collapsedByDefault,
                          onChange: val => setStageDraft(d => ({ ...d, collapsedByDefault: val })),
                          label: t('collapsedByDefault'),
                        }),
                        h('span', null, t('collapsedByDefault'))),
                      h('div', { style: { display: 'flex', gap: 6 } },
                        h(Button, { size: 'sm', variant: 'outline', onClick: () => { setEditStageId(null); setStageDraft(null) } }, t('cancel')),
                        h(Button, { size: 'sm', variant: 'primary', disabled: busy, onClick: () => void saveStageDraft(st) }, t('save'))))) : null)
              })),
            h('form', { className: 'tbp-manage-add', onSubmit: createStage },
              h('div', { className: 'tbp-manage-input-row' },
                h(Input, {
                  className: 'tbp-input',
                  value: newStageName, placeholder: t('stageName'), 'aria-label': t('stageName'),
                  onChange: e => setNewStageName(e.target.value),
                }),
                h(SelectField, {
                  value: newStageCat,
                  disabled: busy,
                  ariaLabel: t('stageCategory'),
                  options: STAGE_CATEGORIES.map(c => ({
                    value: c,
                    label: t(`cat_${c}`),
                    icon: h(StageIcon, { category: c, color: newStageColor, size: 13 }),
                  })),
                  onChange: setNewStageCat,
                })),
              h('div', { className: 'tbp-swatches' },
                STAGE_COLORS.map(c => h('button', {
                  key: c, type: 'button', className: 'tbp-swatch', style: { background: c },
                  'aria-label': c, 'aria-pressed': newStageColor === c,
                  onClick: () => setNewStageColor(c),
                }))),
              h('div', { className: 'tbp-manage-foot-row' },
                h('label', { className: 'tbp-switch-row' },
                  h(Switch, { checked: newStageCollapsed, onChange: setNewStageCollapsed, label: t('collapsedByDefault') }),
                  h('span', null, t('collapsedByDefault'))),
                h(Button, { type: 'submit', size: 'sm', variant: 'primary', disabled: busy || !newStageName.trim() }, t('addStageSubmit'))))) : null,
          tab === 'labels' ? h('div', { className: 'tbp-form', id: 'tbp-mg-labels-p' },
            state.labels.length === 0
              ? h('p', { style: { margin: '6px 0', fontSize: 12, color: 'var(--tbp-t3)' } }, t('noLabelsYet'))
              : h('div', { className: 'tbp-manage-list' },
                state.labels.map(lbl => {
                  const editing = editLabelId === lbl.id && labelDraft
                  const confirming = confirmDelLabelId === lbl.id
                  const count = taskCountByLabel.get(lbl.id) ?? 0
                  const scopeProj = lbl.projectId ? state.projects.find(p => p.id === lbl.projectId) : null
                  return h('div', { key: lbl.id, className: 'tbp-manage-row' },
                    h('div', { className: 'tbp-manage-row-top' },
                      h('span', { className: 'tbp-dot', style: { background: lbl.color, width: 9, height: 9 } }),
                      h('span', { className: 'tbp-manage-name', title: lbl.name }, lbl.name),
                      h('div', { className: 'tbp-manage-meta' },
                        h(Tag, { tone: 'neutral' }, scopeProj ? scopeProj.key : t('scopeGlobal')),
                        h('span', { className: 'tbp-manage-count' }, tf('tasksCount', { n: count }))),
                      h('div', { className: 'tbp-manage-acts' },
                        wrapTip(t('edit'), h('button', {
                          type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('edit'),
                          onClick: () => {
                            if (editing) { setEditLabelId(null); setLabelDraft(null) }
                            else { setEditLabelId(lbl.id); setLabelDraft({ name: lbl.name, color: lbl.color }); setConfirmDelLabelId(null) }
                          },
                        }, h(IconEditOutlineRegular, { size: 13 })), 'top'),
                        wrapTip(t('delete'), h('button', {
                          type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('delete'),
                          onClick: () => { setConfirmDelLabelId(confirming ? null : lbl.id); setEditLabelId(null) },
                        }, h(IconTrashOutlineRegular, { size: 13 })), 'top'))),
                    editing ? h('div', { className: 'tbp-manage-edit' },
                      h(Input, {
                        className: 'tbp-input',
                        value: labelDraft.name, 'aria-label': t('labelName'),
                        onChange: e => setLabelDraft(d => ({ ...d, name: e.target.value })),
                      }),
                      h('div', { className: 'tbp-manage-foot-row' },
                        h('div', { className: 'tbp-swatches' },
                          LABEL_COLORS.map(c => h('button', {
                            key: c, type: 'button', className: 'tbp-swatch', style: { background: c },
                            'aria-label': c, 'aria-pressed': labelDraft.color === c,
                            onClick: () => setLabelDraft(d => ({ ...d, color: c })),
                          }))),
                        h('div', { style: { display: 'flex', gap: 6 } },
                          h(Button, { size: 'sm', variant: 'outline', onClick: () => { setEditLabelId(null); setLabelDraft(null) } }, t('cancel')),
                          h(Button, { size: 'sm', variant: 'primary', disabled: busy, onClick: () => void saveLabelDraft(lbl) }, t('save'))))) : null,
                    confirming ? h('div', { className: 'tbp-confirm-bar' },
                      h('span', null, tf('deleteLabelConfirm', { name: lbl.name })),
                      h('div', { style: { display: 'flex', gap: 6 } },
                        h(Button, { size: 'sm', variant: 'outline', onClick: () => setConfirmDelLabelId(null) }, t('cancel')),
                        h(Button, { size: 'sm', variant: 'primary', className: 'tbp-danger-fill', disabled: busy, onClick: () => void deleteLabel(lbl) }, t('delete')))) : null)
                })),
            h('form', { className: 'tbp-manage-add', onSubmit: createLabel },
              h('div', { className: 'tbp-manage-input-row' },
                h(Input, {
                  className: 'tbp-input',
                  value: newLabelName, placeholder: t('labelName'), 'aria-label': t('labelName'),
                  onChange: e => setNewLabelName(e.target.value),
                }),
                h(SelectField, {
                  value: newLabelScope,
                  disabled: busy,
                  ariaLabel: t('labelScope'),
                  options: [
                    { value: '', label: t('scopeGlobal'), icon: h('span', { className: 'tbp-dot is-global' }) },
                    ...state.projects.map(p => ({
                      value: p.id,
                      label: `${displayProjectName(p.name)} (${p.key})`,
                      icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
                    })),
                  ],
                  onChange: setNewLabelScope,
                })),
              h('div', { className: 'tbp-manage-foot-row' },
                h('div', { className: 'tbp-swatches' },
                  LABEL_COLORS.map(c => h('button', {
                    key: c, type: 'button', className: 'tbp-swatch', style: { background: c },
                    'aria-label': c, 'aria-pressed': newLabelColor === c,
                    onClick: () => setNewLabelColor(c),
                  }))),
                h(Button, { type: 'submit', size: 'sm', variant: 'primary', disabled: busy || !newLabelName.trim() }, t('addLabelSubmit'))))) : null,
          tab === 'projects' ? h('div', { className: 'tbp-form', id: 'tbp-mg-projects-p' },
            h('div', { className: 'tbp-manage-list' },
              state.projects.map(prj => {
                const editing = editProjId === prj.id && projDraft
                const confirming = confirmDelProjId === prj.id
                const count = taskCountByProject.get(prj.id) ?? 0
                const otherProjects = state.projects.filter(p => p.id !== prj.id)
                return h('div', { key: prj.id, className: 'tbp-manage-row' },
                  h('div', { className: 'tbp-manage-row-top' },
                    h('span', { className: 'tbp-dot', style: { background: prj.color, width: 9, height: 9 } }),
                    h('span', { className: 'tbp-manage-name', title: displayProjectName(prj.name) }, displayProjectName(prj.name)),
                    h('div', { className: 'tbp-manage-meta' },
                      h(Tag, { tone: 'neutral' }, prj.key),
                      Array.isArray(prj.requiredEvidences) && prj.requiredEvidences.length > 0
                        ? h(Tag, { tone: 'outline' }, tf('projEvidencesBadge', { n: prj.requiredEvidences.length }))
                        : null,
                      prj.staleGate && prj.staleGate !== 'block'
                        ? h(Tag, { tone: 'outline' }, t(`staleGate_${prj.staleGate}`))
                        : null,
                      h('span', { className: 'tbp-manage-count' }, tf('tasksCount', { n: count }))),
                    h('div', { className: 'tbp-manage-acts' },
                      wrapTip(t('edit'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true', 'aria-label': t('edit'),
                        onClick: () => {
                          if (editing) { setEditProjId(null); setProjDraft(null) }
                          else {
                            setEditProjId(prj.id)
                            setProjDraft({
                              name: prj.name,
                              key: prj.key,
                              cwd: prj.cwd ?? '',
                              color: prj.color,
                              staleGate: prj.staleGate ?? 'block',
                              requiredEvidences: Array.isArray(prj.requiredEvidences) ? [...prj.requiredEvidences] : [],
                            })
                            setConfirmDelProjId(null)
                          }
                        },
                      }, h(IconEditOutlineRegular, { size: 13 })), 'top'),
                      wrapTip(t('deleteProject'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true',
                        disabled: busy || state.projects.length <= 1, 'aria-label': t('deleteProject'),
                        onClick: () => {
                          if (confirming) setConfirmDelProjId(null)
                          else {
                            setConfirmDelProjId(prj.id)
                            setMigrateProjId(otherProjects[0]?.id ?? '')
                            setEditProjId(null)
                          }
                        },
                      }, h(IconTrashOutlineRegular, { size: 13 })), 'top'))),
                  prj.cwd && !editing ? h('span', { title: prj.cwd, style: { fontSize: 11, fontFamily: 'var(--tbp-mono)', color: 'var(--tbp-t3)', minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } }, prj.cwd) : null,
                  editing ? h('div', { className: 'tbp-manage-edit' },
                    h('div', { className: 'tbp-manage-input-row' },
                      h(Input, { className: 'tbp-input', value: projDraft.name, placeholder: t('projectName'), 'aria-label': t('projectName'), onChange: e => setProjDraft(d => ({ ...d, name: e.target.value })) }),
                      h(Input, { className: 'tbp-input', value: projDraft.key, placeholder: 'KEY', 'aria-label': t('projectKey'), onChange: e => setProjDraft(d => ({ ...d, key: e.target.value.toUpperCase() })) })),
                    h(Input, { className: 'tbp-input', value: projDraft.cwd, placeholder: '~/work/repo', 'aria-label': t('projectCwd'), onChange: e => setProjDraft(d => ({ ...d, cwd: e.target.value })) }),
                    h(ProjectPolicyFields, {
                      staleGate: projDraft.staleGate ?? 'block',
                      onChangeStaleGate: val => setProjDraft(d => ({ ...d, staleGate: val })),
                      requiredEvidences: projDraft.requiredEvidences ?? [],
                      onChangeRequiredEvidences: next => setProjDraft(d => ({ ...d, requiredEvidences: next })),
                      disabled: busy,
                      idPrefix: `tbp-ep-${prj.id}`,
                    }),
                    h('div', { className: 'tbp-manage-foot-row' },
                      h('div', { className: 'tbp-swatches' },
                        LABEL_COLORS.map(c => h('button', {
                          key: c, type: 'button', className: 'tbp-swatch', style: { background: c },
                          'aria-label': c, 'aria-pressed': projDraft.color === c,
                          onClick: () => setProjDraft(d => ({ ...d, color: c })),
                        }))),
                      h('div', { style: { display: 'flex', gap: 6 } },
                        h(Button, { size: 'sm', variant: 'outline', onClick: () => { setEditProjId(null); setProjDraft(null) } }, t('cancel')),
                        h(Button, { size: 'sm', variant: 'primary', disabled: busy, onClick: () => void saveProjDraft(prj) }, t('save'))))) : null,
                  confirming ? h('div', { className: 'tbp-confirm-bar' },
                    h('div', { className: 'tbp-form', style: { flex: 1, gap: 6 } },
                      h('strong', null, tf('deleteProjectConfirm', { name: displayProjectName(prj.name) })),
                      count > 0 && otherProjects.length > 0 ? h('div', { className: 'tbp-field' },
                        h('label', { style: { color: 'inherit' } }, t('migrateToProject')),
                        h(SelectField, {
                          value: migrateProjId,
                          disabled: busy,
                          ariaLabel: t('migrateToProject'),
                          options: otherProjects.map(op => ({
                            value: op.id,
                            label: `${displayProjectName(op.name)} (${op.key})`,
                            icon: h('span', { className: 'tbp-dot', style: { background: op.color } }),
                          })),
                          onChange: setMigrateProjId,
                        })) : null),
                    h('div', { style: { display: 'flex', gap: 6 } },
                      h(Button, { size: 'sm', variant: 'outline', onClick: () => setConfirmDelProjId(null) }, t('cancel')),
                      h(Button, { size: 'sm', variant: 'primary', className: 'tbp-danger-fill', disabled: busy || (count > 0 && !migrateProjId), onClick: () => void deleteProject(prj) }, t('delete')))) : null)
              }))) : null,
          tab === 'settings' ? h('div', { className: 'tbp-form', id: 'tbp-mg-settings-p' },
            h('div', { className: 'tbp-switch-card is-select' },
              h('div', { className: 'tbp-switch-copy' },
                h('strong', null, t('turnEndMoveLabel')),
                h('span', null, t('turnEndMoveHint'))),
              h('div', { className: 'tbp-set-select' },
                h(SelectField, {
                  value: resolveTurnEndMove(state.settings),
                  disabled: busy,
                  align: 'end',
                  ariaLabel: t('turnEndMoveLabel'),
                  options: [
                    { value: 'off', label: t('turnEndMove_off') },
                    { value: 'waiting', label: t('turnEndMove_waiting') },
                    { value: 'review', label: t('turnEndMove_review') },
                  ],
                  onChange: val => void updateTurnEndMove(val),
                }))),
            h('div', { className: 'tbp-switch-card' },
              h('div', { className: 'tbp-switch-copy' },
                h('strong', null, t('snapshotPatchOnReviewLabel')),
                h('span', null, t('snapshotPatchOnReviewHint'))),
              h(Switch, {
                checked: state.settings?.snapshotPatchOnReview === true,
                disabled: busy,
                label: t('snapshotPatchOnReviewLabel'),
                onChange: val => void updateSnapshotPatchOnReview(val),
              })),
            h(GenerateTaskSettings, {
              state,
              disabled: busy,
              showToast,
            }),
            h(KickoffTemplateEditor, {
              state,
              projectId: scopeId || '',
              cwd: state.projects.find(p => p.id === scopeId)?.cwd || '',
              disabled: busy,
              showToast,
            })) : null),
          deleteStageTarget ? h(DeleteStageModal, {
            stage: deleteStageTarget,
            state,
            onClose: () => setDeleteStageTarget(null),
            showToast,
          }) : null)
      }




      function GenerateTaskSettings({ state, disabled = false, showToast, onSaved, onError }) {
        useLocale()
        const [choices, setChoices] = React.useState(null)
        const [saving, setSaving] = React.useState(false)
        React.useEffect(() => {
          let active = true
          async function loadChoices() {
            try {
              const response = await ctx.remote.models.catalog()
              if (!active) return
              if (!response.ok) throw new Error(response.error.message)
              const groups = Array.isArray(response.value?.groups) ? response.value.groups : []
              const nativeGroups = groups.filter(g => g && !String(g.id ?? '').startsWith('acp-'))
              const modelMap = new Map()
              const options = nativeGroups.flatMap(group => (Array.isArray(group.models) ? group.models : []).map(model => {
                const label = `${model.name} · ${group.name}`
                const key = JSON.stringify({ provider: group.id, model: model.id })
                modelMap.set(key, model)
                return { value: key, label }
              }))
              setChoices({ modelMap, options })
            } catch {
              if (active) setChoices({ modelMap: new Map(), options: [] })
            }
          }
          void loadChoices()
          return () => { active = false }
        }, [])

        const saved = state?.settings?.generateModel ?? null
        const generateSubtasks = Boolean(state?.settings?.generateSubtasks)
        const modelValue = saved?.provider && saved?.model
          ? JSON.stringify({ provider: saved.provider, model: saved.model })
          : ''
        const autoLabel = choices === null
          ? t('genModelLoading')
          : choices.options.length > 0
            ? t('genModelAuto')
            : t('genModelUnavailable')
        const rawOptions = choices?.options ?? []
        const hasSavedInOpts = !modelValue || rawOptions.some(o => o.value === modelValue)
        const modelOptions = [
          { value: '', label: autoLabel },
          ...(!hasSavedInOpts && saved ? [{ value: modelValue, label: `${saved.model} · ${saved.provider}` }] : []),
          ...rawOptions,
        ]
        const activeModel = modelValue ? (choices?.modelMap?.get(modelValue) ?? null) : null
        const efforts = Array.isArray(activeModel?.reasoning?.efforts) ? activeModel.reasoning.efforts : []
        const defaultEffortId = activeModel?.reasoning?.defaultEffort
        const defaultEffortName = defaultEffortId
          ? (efforts.find(e => e.id === defaultEffortId)?.name ?? defaultEffortId)
          : ''
        const defaultEffortLabel = defaultEffortName
          ? tf('startEffortDefaultNamed', { name: defaultEffortName })
          : t('startEffortDefault')
        const effortValue = saved?.reasoningEffort ?? ''

        const saveSetting = async patch => {
          setSaving(true)
          try {
            await store.operate({ action: 'update_settings', ...patch })
            showToast?.(t('settingsSaved'))
            onSaved?.()
          } catch (err) {
            const msg = formatOpError(err, api.t)
            showToast?.(msg, 'error')
            onError?.(msg)
          } finally {
            setSaving(false)
          }
        }

        const handleModelChange = value => {
          if (!value) {
            void saveSetting({ generateModel: null })
            return
          }
          const parsed = JSON.parse(value)
          const nextModel = choices?.modelMap?.get(value)
          const nextEfforts = Array.isArray(nextModel?.reasoning?.efforts) ? nextModel.reasoning.efforts : []
          const keepEffort = effortValue && nextEfforts.some(e => e.id === effortValue)
          void saveSetting({ generateModel: keepEffort ? { ...parsed, reasoningEffort: effortValue } : parsed })
        }

        const handleEffortChange = value => {
          if (!saved?.provider || !saved?.model) return
          const next = value
            ? { provider: saved.provider, model: saved.model, reasoningEffort: value }
            : { provider: saved.provider, model: saved.model }
          void saveSetting({ generateModel: next })
        }

        const lock = disabled || saving
        return h('div', { className: 'tbp-tpl-card' },
          h('div', { className: 'tbp-tpl-head' },
            h('div', { className: 'tbp-tpl-head-row' },
              h('strong', null, t('genSettingsTitle'))),
            h('span', { className: 'tbp-tpl-sub' }, t('genSettingsHint'))),
          h('div', { className: 'tbp-set-row' },
            h('label', { htmlFor: 'tbp-gen-model', className: 'tbp-set-lbl' }, t('genModelLabel')),
            h('div', { className: 'tbp-set-select' },
              h(SelectField, {
                id: 'tbp-gen-model',
                ariaLabel: t('genModelLabel'),
                disabled: lock || (!choices?.options.length && !modelValue),
                options: modelOptions,
                value: modelValue,
                onChange: handleModelChange,
              }))),
          modelValue && efforts.length > 0 ? h('div', { className: 'tbp-set-row' },
            h('label', { htmlFor: 'tbp-gen-effort', className: 'tbp-set-lbl' }, t('startEffortLabel')),
            h('div', { className: 'tbp-set-select' },
              h(SelectField, {
                id: 'tbp-gen-effort',
                ariaLabel: t('startEffortLabel'),
                disabled: lock,
                options: [{ value: '', label: defaultEffortLabel }, ...efforts.map(e => ({ value: e.id, label: e.name || e.id }))],
                value: effortValue,
                onChange: handleEffortChange,
              }))) : null,
          h('div', { className: 'tbp-tpl-switch' },
            h('div', { className: 'tbp-tpl-head' },
              h('strong', null, t('genSubtasksLabel')),
              h('span', { className: 'tbp-tpl-sub' }, t('genSubtasksHint'))),
            h(Switch, {
              checked: generateSubtasks,
              disabled: lock,
              label: t('genSubtasksLabel'),
              onChange: val => void saveSetting({ generateSubtasks: val }),
            })))
      }

      function TaskGenerateModal({ sessionId, mode: initMode = 'create', targetTaskId: initTargetId = '', promptFirst = false, onClose, t: stT }) {
        useLocale()
        const tr = stT ?? api.t
        const snap = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
        const state = snap.state
        const genState = sessionId ? (snap.genBySession?.[sessionId] ?? null) : null
        const { activeTask } = api.resolveSession(snap, sessionId)
        const projects = state?.projects ?? []
        const cwd = api.cwdOf(sessionId)
        const stageById = React.useMemo(() => new Map((state?.stages ?? []).map(s => [s.id, s])), [state])
        const tasksById = React.useMemo(() => new Map((state?.tasks ?? []).map(tk => [tk.id, tk])), [state])
        const activeIdent = activeTask ? api.taskIdent(state, activeTask) : ''

        const validProjectId = pid => {
          if (!projects.length) return pid || ''
          return projects.some(p => p.id === pid) ? pid : projects[0].id
        }
        const resolveStage = (pid, curSid) => {
          if (!state?.stages?.length) return curSid || ''
          const stages = stagesForProject(state, pid)
          if (curSid && stages.some(s => s.id === curSid)) return curSid
          const prevCat = curSid ? stageById.get(curSid)?.category : null
          return (prevCat ? stages.find(s => s.category === prevCat)?.id : null)
            ?? stages.find(s => s.category === 'unstarted')?.id
            ?? stages[0]?.id
            ?? ''
        }
        const validLabelIds = (pid, ids) => {
          const list = Array.isArray(ids) ? ids.filter(Boolean) : []
          if (!state?.labels) return list
          const avail = new Set(labelsForProject(state, pid).map(l => l.id))
          return list.filter(id => avail.has(id))
        }
        const normalizeSubtasks = list => (Array.isArray(list) ? list : []).map((s, idx) => ({
          key: s?.key || `sub_${idx + 1}`,
          selected: s?.selected !== false,
          title: typeof s?.title === 'string' ? s.title : '',
          description: typeof s?.description === 'string' ? s.description : '',
          priority: PRIORITY_ORDER.includes(s?.priority) ? s.priority : 'none',
        }))
        const normalizeLinks = list => (Array.isArray(list) ? list : []).map((l, idx) => ({
          key: `${l?.kind || 'file'}:${l?.ref || idx}`,
          kind: l?.kind || 'file',
          ref: typeof l?.ref === 'string' ? l.ref : '',
          subtype: typeof l?.subtype === 'string' ? l.subtype : '',
          title: typeof l?.title === 'string' && l.title ? l.title : (l?.ref || ''),
          cwd: typeof l?.cwd === 'string' ? l.cwd : '',
          selected: l?.selected !== false,
        })).filter(l => l.ref)
        const normalizeNewLabels = list => (Array.isArray(list) ? list : [])
          .filter(l => l && typeof l.name === 'string' && l.name.trim())
          .map(l => ({ name: l.name.trim(), selected: Boolean(l.selected) }))

        const buildCreateTasks = d => {
          let boundUsed = false
          return (Array.isArray(d?.tasks) ? d.tasks : []).map((item, idx) => {
            const pid = validProjectId(item?.projectId)
            const sid = resolveStage(pid, item?.statusId)
            const sel = item?.selected !== false
            const wantsBind = Boolean(item?.bindSession) && Boolean(sessionId) && !boundUsed
            if (wantsBind && sel) boundUsed = true
            const rawParent = typeof item?.parentTaskId === 'string' ? item.parentTaskId : ''
            const parentOk = !rawParent || !state?.tasks?.length || tasksById.get(rawParent)?.projectId === pid
            return {
              key: item?.key || `draft_${idx + 1}`,
              selected: sel,
              title: typeof item?.title === 'string' ? item.title : '',
              description: typeof item?.description === 'string' ? item.description : '',
              projectId: pid,
              statusId: sid,
              priority: PRIORITY_ORDER.includes(item?.priority) ? item.priority : 'none',
              labelIds: validLabelIds(pid, item?.labelIds),
              suggestedNewLabels: normalizeNewLabels(item?.suggestedNewLabels),
              parentTaskId: parentOk ? rawParent : '',
              dueAt: typeof item?.dueAt === 'string' ? item.dueAt : '',
              subtasks: normalizeSubtasks(item?.subtasks),
              links: normalizeLinks(item?.links),
              bindSession: wantsBind,
            }
          })
        }

        const buildUpdateDraft = d => {
          const base = d?.base ?? {}
          const prop = d?.proposed ?? {}
          const pid = validProjectId(prop.projectId ?? base.projectId)
          const sid = resolveStage(pid, prop.statusId ?? base.statusId)
          const noteText = typeof prop.note === 'string' ? prop.note : ''
          return {
            title: typeof prop.title === 'string' ? prop.title : (base.title ?? ''),
            description: typeof prop.description === 'string' ? prop.description : (base.description ?? ''),
            projectId: pid,
            statusId: sid,
            priority: PRIORITY_ORDER.includes(prop.priority) ? prop.priority : (base.priority ?? 'none'),
            labelIds: validLabelIds(pid, prop.labelIds ?? base.labelIds),
            suggestedNewLabels: normalizeNewLabels(prop.suggestedNewLabels),
            dueAt: prop.dueAt === null ? '' : typeof prop.dueAt === 'string' ? prop.dueAt : (typeof base.dueAt === 'string' ? base.dueAt : ''),
            newSubtasks: normalizeSubtasks(prop.newSubtasks),
            newLinks: normalizeLinks(prop.newLinks),
            note: noteText,
            includeNote: Boolean(noteText.trim()),
          }
        }

        const genReady = genState?.status === 'ready' && genState.result?.draft
        const draft = genReady ? genState.result.draft : null
        const genAt = genReady ? (genState.generatedAt || genState.result?.generatedAt || 0) : 0
        const initSyncKey = draft ? `${genAt}:${draft.kind}:${draft.taskId ?? ''}:${state ? 1 : 0}` : ''
        const defaultIncludeSubtasks = Boolean(state?.settings?.generateSubtasks)

        const [preflight, setPreflight] = React.useState(Boolean(promptFirst))
        const [reqMode, setReqMode] = React.useState(initMode === 'update' && (initTargetId || activeTask) ? 'update' : 'create')
        const [focusInput, setFocusInput] = React.useState(genState?.focus ?? '')
        const [focusDraft, setFocusDraft] = React.useState(genState?.focus ?? '')
        const [includeSubtasks, setIncludeSubtasks] = React.useState(() => (
          typeof genState?.includeSubtasks === 'boolean' ? genState.includeSubtasks : defaultIncludeSubtasks
        ))
        const [createTasks, setCreateTasks] = React.useState(() => (draft?.kind === 'create' ? buildCreateTasks(draft) : []))
        const [activeIdx, setActiveIdx] = React.useState(0)
        const [updateDraft, setUpdateDraft] = React.useState(() => (draft?.kind === 'update' ? buildUpdateDraft(draft) : null))
        const [specViewMode, setSpecViewMode] = React.useState('diff')
        const [submitting, setSubmitting] = React.useState(false)
        const [commitErr, setCommitErr] = React.useState('')
        const [isConflict, setIsConflict] = React.useState(false)
        const syncedRef = React.useRef({ key: initSyncKey, dirty: false })
        const subtasksTouchedRef = React.useRef(false)
        const subSeqRef = React.useRef(1)

        React.useEffect(() => { if (!snap.loaded) void store.refresh({ sessionId }) }, [snap.loaded, sessionId])

        React.useEffect(() => {
          if (preflight && !subtasksTouchedRef.current && typeof genState?.includeSubtasks !== 'boolean') {
            setIncludeSubtasks(defaultIncludeSubtasks)
          }
        }, [preflight, defaultIncludeSubtasks, genState?.includeSubtasks])

        React.useEffect(() => {
          if (genState?.status === 'running') {
            setPreflight(false)
            setCommitErr('')
            setIsConflict(false)
          } else if (genState?.status === 'error') {
            setPreflight(false)
            setFocusInput(genState.focus ?? '')
            if (typeof genState.includeSubtasks === 'boolean') setIncludeSubtasks(genState.includeSubtasks)
          }
        }, [genState?.status, genState?.focus, genState?.includeSubtasks])

        React.useEffect(() => {
          if (!draft) return
          const syncKey = `${genAt}:${draft.kind}:${draft.taskId ?? ''}`
          const hydratedKey = `${syncKey}:${state ? 1 : 0}`
          if (syncedRef.current.key === hydratedKey) return
          if (syncedRef.current.key.startsWith(`${syncKey}:`) && syncedRef.current.dirty) return
          syncedRef.current = { key: hydratedKey, dirty: false }
          subtasksTouchedRef.current = false
          setFocusDraft(genState?.focus ?? '')
          setIncludeSubtasks(
            typeof genState?.includeSubtasks === 'boolean' ? genState.includeSubtasks : defaultIncludeSubtasks,
          )
          setCommitErr('')
          setIsConflict(false)
          if (draft.kind === 'create') {
            setCreateTasks(buildCreateTasks(draft))
            setActiveIdx(0)
            setUpdateDraft(null)
          } else if (draft.kind === 'update') {
            setUpdateDraft(buildUpdateDraft(draft))
            setSpecViewMode('diff')
            setCreateTasks([])
          }
        }, [draft, genAt, state, sessionId, genState?.focus, genState?.includeSubtasks, defaultIncludeSubtasks])

        const view = preflight && genState?.status !== 'running'
          ? 'preflight'
          : genState?.status === 'running'
            ? 'running'
            : genState?.status === 'error'
              ? 'error'
              : draft
                ? 'ready'
                : 'preflight'

        const triggerGenerate = (mode, targetTaskId, focus, withSubtasks = includeSubtasks) => {
          setPreflight(false)
          setCommitErr('')
          setIsConflict(false)
          syncedRef.current = { key: '', dirty: false }
          void store.generateFromSession({
            sessionId,
            mode,
            targetTaskId,
            focus,
            lang: activeLang(),
            cwd,
            includeSubtasks: Boolean(withSubtasks),
          })
        }

        const startFromPreflight = () => {
          const targetId = reqMode === 'update' ? (initTargetId || activeTask?.id || '') : ''
          triggerGenerate(targetId ? 'update' : 'create', targetId, focusInput, includeSubtasks)
        }

        const regenerate = () => {
          if (!draft || submitting) return
          const isUpd = draft.kind === 'update'
          triggerGenerate(isUpd ? 'update' : 'create', isUpd ? (draft.taskId || activeTask?.id || '') : '', focusDraft, includeSubtasks)
        }

        const markDirty = () => { syncedRef.current.dirty = true }

        const patchCreateTask = (idx, updater) => {
          markDirty()
          setCommitErr('')
          setCreateTasks(prev => prev.map((tk, i) => (i === idx ? updater(tk) : tk)))
        }

        const toggleCreateSelected = (idx, checked) => {
          markDirty()
          setCommitErr('')
          setCreateTasks(prev => prev.map((tk, i) => (i === idx ? { ...tk, selected: checked, bindSession: checked ? tk.bindSession : false } : tk)))
        }

        const setCreateBind = (idx, checked) => {
          markDirty()
          setCreateTasks(prev => prev.map((tk, i) => ({ ...tk, bindSession: i === idx ? checked : false })))
        }

        const changeCreateProject = (idx, nextPid) => {
          patchCreateTask(idx, tk => ({
            ...tk,
            projectId: nextPid,
            statusId: resolveStage(nextPid, tk.statusId),
            labelIds: validLabelIds(nextPid, tk.labelIds),
            parentTaskId: tk.parentTaskId && tasksById.get(tk.parentTaskId)?.projectId === nextPid ? tk.parentTaskId : '',
          }))
        }

        const patchUpdate = updater => {
          markDirty()
          setCommitErr('')
          setIsConflict(false)
          setUpdateDraft(prev => (prev ? updater(prev) : prev))
        }

        const changeUpdateProject = nextPid => {
          patchUpdate(u => ({
            ...u,
            projectId: nextPid,
            statusId: resolveStage(nextPid, u.statusId),
            labelIds: validLabelIds(nextPid, u.labelIds),
          }))
        }

        const updateDiff = React.useMemo(() => {
          if (!draft || draft.kind !== 'update' || !updateDraft) return null
          const base = draft.base ?? {}
          const sameIds = (a, b) => {
            const sa = [...(a ?? [])].toSorted()
            const sb = [...(b ?? [])].toSorted()
            return sa.length === sb.length && sa.every((v, i) => v === sb[i])
          }
          const title = (updateDraft.title ?? '') !== (base.title ?? '')
          const description = (updateDraft.description ?? '') !== (base.description ?? '')
          const projectId = (updateDraft.projectId ?? '') !== (base.projectId ?? '')
          const statusId = (updateDraft.statusId ?? '') !== (base.statusId ?? '')
          const priority = (updateDraft.priority ?? 'none') !== (base.priority ?? 'none')
          const dueAt = (updateDraft.dueAt || null) !== (base.dueAt || null)
          const hasNewLabels = updateDraft.suggestedNewLabels.some(l => l.selected)
          const labels = !sameIds(updateDraft.labelIds, validLabelIds(updateDraft.projectId, base.labelIds)) || hasNewLabels
          const subtasks = updateDraft.newSubtasks.some(s => s.selected && s.title.trim())
          const links = updateDraft.newLinks.some(l => l.selected && l.ref)
          const note = Boolean(updateDraft.includeNote && updateDraft.note.trim())
          const changedList = [
            title && 'title',
            description && 'description',
            projectId && 'projectId',
            statusId && 'statusId',
            priority && 'priority',
            dueAt && 'dueAt',
            labels && 'labels',
            subtasks && 'subtasks',
            links && 'links',
            note && 'note',
          ].filter(Boolean)
          return { title, description, projectId, statusId, priority, dueAt, labels, subtasks, links, note, changedList }
        }, [draft, updateDraft, state])

        const selectedCreateTasks = createTasks.filter(tk => tk.selected)
        const createValid = selectedCreateTasks.length > 0 && selectedCreateTasks.every(tk => tk.title.trim().length > 0)
        const updateValid = Boolean(updateDraft && updateDraft.title.trim().length > 0 && updateDiff && updateDiff.changedList.length > 0)
        const canSubmit = view === 'ready' && (draft?.kind === 'create' ? createValid : draft?.kind === 'update' ? updateValid : false)

        const handleCommit = async () => {
          if (!draft || submitting) return
          setCommitErr('')
          setIsConflict(false)
          if (draft.kind === 'create') {
            if (selectedCreateTasks.length === 0) { setCommitErr(t('genNeedSelection')); return }
            const badIdx = createTasks.findIndex(tk => tk.selected && !tk.title.trim())
            if (badIdx >= 0) { setActiveIdx(badIdx); setCommitErr(t('genNeedTitle')); return }
            setSubmitting(true)
            try {
              await store.operate({
                action: 'commit_generated_draft',
                kind: 'create',
                sessionId,
                ...(cwd ? { cwd } : {}),
                tasks: selectedCreateTasks.map(tk => ({
                  title: tk.title.trim(),
                  description: tk.description,
                  ...(tk.projectId ? { projectId: tk.projectId } : {}),
                  ...(tk.statusId ? { statusId: tk.statusId } : {}),
                  priority: tk.priority,
                  dueAt: tk.dueAt.trim() || null,
                  labelIds: tk.labelIds,
                  newLabels: tk.suggestedNewLabels.filter(l => l.selected && l.name.trim()).map(l => l.name.trim()),
                  parentTaskId: tk.parentTaskId || null,
                  links: tk.links.filter(l => l.selected && l.ref).map(l => ({
                    kind: l.kind,
                    ref: l.ref,
                    ...(l.subtype ? { subtype: l.subtype } : {}),
                    ...(l.title ? { title: l.title } : {}),
                    ...(l.cwd ? { cwd: l.cwd } : {}),
                  })),
                  bindSession: Boolean(tk.bindSession),
                  subtasks: tk.subtasks.filter(s => s.selected && s.title.trim()).map(s => ({
                    title: s.title.trim(),
                    description: s.description || '',
                    priority: s.priority || 'none',
                  })),
                })),
              })
              store.clearGenerate(sessionId)
              onClose()
            } catch (err) {
              setCommitErr(formatOpError(err, tr))
              setSubmitting(false)
            }
            return
          }
          if (draft.kind === 'update' && updateDraft && updateDiff) {
            if (!updateDraft.title.trim()) { setCommitErr(t('reqTitle')); return }
            if (updateDiff.changedList.length === 0) { setCommitErr(t('genNoChanges')); return }
            const patch = {}
            if (updateDiff.title) patch.title = updateDraft.title.trim()
            if (updateDiff.description) patch.description = updateDraft.description
            if (updateDiff.projectId && updateDraft.projectId) patch.projectId = updateDraft.projectId
            if (updateDiff.statusId && updateDraft.statusId) patch.statusId = updateDraft.statusId
            if (updateDiff.priority) patch.priority = updateDraft.priority
            if (updateDiff.dueAt) patch.dueAt = updateDraft.dueAt.trim() || null
            const newLabels = updateDraft.suggestedNewLabels.filter(l => l.selected && l.name.trim()).map(l => l.name.trim())
            if (updateDiff.labels || newLabels.length > 0) {
              patch.labelIds = updateDraft.labelIds
              if (newLabels.length > 0) patch.newLabels = newLabels
            }
            setSubmitting(true)
            try {
              await store.operate({
                action: 'commit_generated_draft',
                kind: 'update',
                taskId: draft.taskId,
                expectedVersion: draft.expectedVersion,
                sessionId,
                patch,
                newSubtasks: updateDraft.newSubtasks.filter(s => s.selected && s.title.trim()).map(s => ({
                  title: s.title.trim(),
                  description: s.description || '',
                  priority: s.priority || 'none',
                })),
                newLinks: updateDraft.newLinks.filter(l => l.selected && l.ref).map(l => ({
                  kind: l.kind,
                  ref: l.ref,
                  ...(l.subtype ? { subtype: l.subtype } : {}),
                  ...(l.title ? { title: l.title } : {}),
                  ...(l.cwd ? { cwd: l.cwd } : {}),
                })),
                note: updateDraft.includeNote ? updateDraft.note.trim() : '',
              })
              store.clearGenerate(sessionId)
              onClose()
            } catch (err) {
              setIsConflict(err?.status === 409 || err?.code === 'version_conflict')
              setCommitErr(formatOpError(err, tr))
              setSubmitting(false)
            }
          }
        }

        const handleConflictRegen = async () => {
          if (!draft || submitting) return
          setSubmitting(true)
          try { await store.refresh({ force: true, sessionId }) } catch {}
          setSubmitting(false)
          triggerGenerate('update', draft.taskId || activeTask?.id || '', focusDraft, includeSubtasks)
        }

        const onModalKeyDown = e => {
          if (isComposingEvent(e)) return
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            if (view === 'ready' && canSubmit && !submitting) {
              e.preventDefault()
              void handleCommit()
            } else if (view === 'preflight' && !submitting) {
              e.preventDefault()
              startFromPreflight()
            }
          }
        }

        const renderFieldHead = (label, htmlFor, modified, onRevert) => h('div', { className: 'tbp-gen-fhead' },
          h('span', { className: 'tbp-gen-flbl' },
            htmlFor ? h('label', { htmlFor }, label) : h('span', null, label),
            modified ? h('span', { className: 'tbp-gen-mod-dot', 'aria-hidden': true }) : null),
          modified && onRevert ? h('button', {
            type: 'button', className: 'tbp-gen-revert', disabled: submitting, onClick: onRevert,
          }, t('genRevert')) : null)

        const renderSubtasksEditor = (list, setList, heading) => h('div', { className: 'tbp-gen-sec' },
          h('div', { className: 'tbp-gen-sec-head' },
            h('span', { className: 'tbp-field-label' },
              heading,
              list.length > 0 ? h('span', { className: 'tbp-sec-cnt', style: { marginLeft: 6 } }, `${list.filter(s => s.selected).length}/${list.length}`) : null),
            h('button', {
              type: 'button',
              className: 'tbp-gen-add-btn',
              disabled: submitting,
              onClick: () => {
                const key = `sub_add_${subSeqRef.current++}`
                setList(prev => [...prev, { key, selected: true, title: '', description: '', priority: 'none' }])
              },
            }, h(IconPlusOutlineRegular, { size: 12 }), t('genAddSubtask'))),
          list.length > 0 ? h('div', { className: 'tbp-gen-sublist' },
            list.map((sub, si) => h('div', { key: sub.key, className: `tbp-gen-subrow${sub.selected ? '' : ' is-off'}` },
              h(Checkbox, {
                className: 'tbp-compact-check',
                checked: sub.selected,
                disabled: submitting,
                label: sub.title || t('genSubtaskPh'),
                onChange: v => setList(prev => prev.map((x, j) => (j === si ? { ...x, selected: v } : x))),
              }),
              h(Input, {
                className: 'tbp-input tbp-gen-sub-in',
                value: sub.title,
                disabled: submitting,
                placeholder: t('genSubtaskPh'),
                'aria-label': t('genSubtaskPh'),
                onChange: e => setList(prev => prev.map((x, j) => (j === si ? { ...x, title: e.target.value } : x))),
              }),
              h('div', { className: 'tbp-gen-sub-prio' },
                h(SelectField, {
                  value: sub.priority,
                  disabled: submitting,
                  ariaLabel: t('propPriority'),
                  align: 'end',
                  options: PRIORITY_ORDER.map(p => ({
                    value: p,
                    label: t(`prio_${p}`),
                    icon: h(PriorityIcon, { priority: p, size: 11 }),
                  })),
                  onChange: val => setList(prev => prev.map((x, j) => (j === si ? { ...x, priority: val } : x))),
                })),
              h('button', {
                type: 'button',
                className: 'tbp-gen-del-btn',
                disabled: submitting,
                'aria-label': t('genRemoveSubtask'),
                onClick: () => setList(prev => prev.filter((_, j) => j !== si)),
              }, h(IconCloseOutlineRegular, { size: 12 }))))) : null)

        const renderLinksEditor = (list, setList, heading) => {
          if (!list.length) return null
          return h('div', { className: 'tbp-gen-sec' },
            h('div', { className: 'tbp-gen-sec-head' },
              h('span', { className: 'tbp-field-label' },
                heading,
                h('span', { className: 'tbp-sec-cnt', style: { marginLeft: 6 } }, `${list.filter(l => l.selected).length}/${list.length}`))),
            h('div', { className: 'tbp-gen-linklist' },
              list.map((lnk, li) => h('div', { key: lnk.key, className: `tbp-gen-linkrow${lnk.selected ? '' : ' is-off'}` },
                h(Checkbox, {
                  className: 'tbp-compact-check',
                  checked: lnk.selected,
                  disabled: submitting,
                  label: lnk.title || lnk.ref,
                  onChange: v => setList(prev => prev.map((x, j) => (j === li ? { ...x, selected: v } : x))),
                }),
                h(ResourceIcon, { kind: lnk.kind, subtype: lnk.subtype, size: 14 }),
                h('div', { className: 'tbp-gen-link-txt' },
                  h('span', { className: 'tbp-gen-link-title', title: lnk.title }, lnk.title),
                  lnk.ref !== lnk.title ? h('span', { className: 'tbp-gen-link-ref', title: lnk.ref }, lnk.ref) : null)))))
        }

        const renderLabelsPicker = (pid, labelIds, suggestedNewLabels, onToggleExisting, onToggleSuggested, headEl) => {
          const availLabels = labelsForProject(state, pid)
          if (availLabels.length === 0 && suggestedNewLabels.length === 0) return null
          return h('div', { className: 'tbp-field' },
            headEl ?? h('span', { className: 'tbp-field-label' }, t('propLabels')),
            h('div', { className: 'tbp-labels-grid' },
              availLabels.map(lbl => h('button', {
                key: lbl.id,
                type: 'button',
                className: 'tbp-label-toggle',
                style: { '--lbl-c': lbl.color },
                'aria-pressed': labelIds.includes(lbl.id),
                disabled: submitting,
                onClick: () => onToggleExisting(lbl.id),
              }, h('span', { className: 'tbp-label-dot' }), lbl.name)),
              suggestedNewLabels.map((nl, ni) => h('button', {
                key: `new:${nl.name}`,
                type: 'button',
                className: 'tbp-label-toggle is-suggested',
                'aria-pressed': nl.selected,
                disabled: submitting,
                onClick: () => onToggleSuggested(ni),
              }, `+ ${t('genNewLabelPrefix')}${nl.name}`))))
        }

        const renderSubtasksOption = disabled => h(Checkbox, {
          className: 'tbp-gen-subopt',
          checked: includeSubtasks,
          disabled,
          label: t('genSubtasksLabel'),
          onChange: v => { subtasksTouchedRef.current = true; setIncludeSubtasks(v) },
        })

        const sp14 = IconSparkleRegular ? h(IconSparkleRegular, { size: 14 }) : null
        const modalTitle = view === 'ready' && draft?.kind === 'update'
          ? (draft.identifier ? tf('genUpdateTitleId', { id: draft.identifier }) : t('genUpdateTitle'))
          : view === 'preflight' && reqMode === 'update' && activeIdent
            ? tf('genUpdateTitleId', { id: activeIdent })
            : t('genTitle')

        let footer = null
        if (view === 'preflight') {
          footer = h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: submitting, onClick: onClose }, t('cancel')),
            h(Button, { variant: 'primary', icon: sp14, disabled: submitting, onClick: startFromPreflight }, t('genStartBtn')))
        } else if (view === 'running') {
          footer = h(React.Fragment, null,
            h(Button, { variant: 'outline', onClick: onClose }, t('genKeepBg')),
            h(Button, { variant: 'outline', onClick: () => { store.cancelGenerate(sessionId); onClose() } }, t('genCancelBtn')))
        } else if (view === 'error') {
          footer = h(React.Fragment, null,
            h(Button, { variant: 'outline', onClick: () => { store.clearGenerate(sessionId); onClose() } }, t('genDismiss')),
            h(Button, {
              variant: 'primary',
              icon: h(IconRefreshOutlineRegular, { size: 13 }),
              onClick: () => triggerGenerate(genState?.mode || initMode, genState?.targetTaskId || initTargetId || '', focusInput, includeSubtasks),
            }, t('genRetry')))
        } else if (view === 'ready') {
          const primaryLabel = submitting
            ? t('genSubmitting')
            : draft?.kind === 'update'
              ? t('genApplyUpdate')
              : selectedCreateTasks.length > 1
                ? tf('genCreateMany', { n: selectedCreateTasks.length })
                : t('genCreateOne')
          footer = h(React.Fragment, null,
            h(Button, {
              variant: 'ghost',
              className: 'tbp-gen-discard',
              disabled: submitting,
              onClick: () => { store.clearGenerate(sessionId); onClose() },
            }, t('genDiscard')),
            h(Button, { variant: 'outline', disabled: submitting, onClick: onClose }, t('genLater')),
            h(Button, { variant: 'primary', disabled: submitting || !canSubmit, onClick: () => void handleCommit() }, primaryLabel))
        }

        const curCreate = draft?.kind === 'create' ? (createTasks[Math.min(activeIdx, Math.max(0, createTasks.length - 1))] ?? null) : null
        const curCreateIdx = curCreate ? createTasks.indexOf(curCreate) : -1
        const resultMeta = genState?.result

        return h(Modal, {
          open: true,
          title: modalTitle,
          closeLabel: t('close'),
          className: `tbp-modal ${view === 'ready' ? 'tbp-modal-gen' : 'tbp-modal-lg'}`,
          contentClassName: 'tbp-modal-content',
          onClose: () => { if (!submitting) onClose() },
          footer,
        },
        h('div', { className: 'tbp-gen-body', onKeyDown: onModalKeyDown },
          view === 'preflight' ? h('div', { className: 'tbp-form', id: 'tbp-gen-preflight-panel' },
            activeTask && SegmentedTabs ? h(SegmentedTabs, {
              size: 'sm',
              label: t('genModeLabel'),
              value: reqMode,
              items: [
                { id: 'tbp-gm-create', panelId: 'tbp-gen-preflight-panel', value: 'create', label: t('genModeCreate') },
                { id: 'tbp-gm-update', panelId: 'tbp-gen-preflight-panel', value: 'update', label: tf('genModeUpdate', { id: activeIdent || activeTask.title }) },
              ],
              onChange: setReqMode,
            }) : null,
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-gen-pre-focus' }, t('genFocusLabel')),
              h(Input, {
                id: 'tbp-gen-pre-focus',
                className: 'tbp-input',
                value: focusInput,
                maxLength: 600,
                placeholder: t('genFocusPh'),
                onChange: e => setFocusInput(e.target.value),
                onKeyDown: e => {
                  if (e.key === 'Enter' && !isComposingEvent(e)) {
                    e.preventDefault()
                    startFromPreflight()
                  }
                },
              }),
              h('span', { className: 'tbp-tpl-hint' }, t('genPreflightHint'))),
            renderSubtasksOption(submitting)) : null,

          view === 'running' ? h('div', { className: 'tbp-gen-running' },
            h('div', { className: 'tbp-gen-run-head' },
              h('span', { className: 'tbp-gen-spark' }, IconSparkleRegular ? h(IconSparkleRegular, { size: 18 }) : null),
              h(TextShimmer, null, t('genRunningTitle'))),
            genState?.focus ? h('div', { className: 'tbp-gen-focus-echo' }, genState.focus) : null,
            h('p', { className: 'tbp-gen-hint' }, t('genRunningHint'))) : null,

          view === 'error' ? h('div', { className: 'tbp-form' },
            h('div', { className: 'tbp-gen-alert', role: 'alert' },
              h(IconWarningTriangleOutlineRegular, { size: 15 }),
              h('span', null, genState?.error || t('opFailed'))),
            h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-gen-err-focus' }, t('genFocusLabel')),
              h(Input, {
                id: 'tbp-gen-err-focus',
                className: 'tbp-input',
                value: focusInput,
                maxLength: 600,
                placeholder: t('genFocusPh'),
                onChange: e => setFocusInput(e.target.value),
                onKeyDown: e => {
                  if (e.key === 'Enter' && !isComposingEvent(e)) {
                    e.preventDefault()
                    triggerGenerate(genState?.mode || initMode, genState?.targetTaskId || initTargetId || '', focusInput, includeSubtasks)
                  }
                },
              })),
            renderSubtasksOption(submitting)) : null,

          view === 'ready' && draft ? h(React.Fragment, null,
            (resultMeta?.routeLabel || resultMeta?.summary) ? h('div', { className: 'tbp-gen-meta' },
              resultMeta?.routeLabel ? h(Tag, { tone: 'neutral', className: 'tbp-gen-route' },
                h('span', { className: 'tbp-gen-route-in' }, sp14, resultMeta.routeLabel)) : null,
              resultMeta?.summary ? h('span', { className: 'tbp-gen-summary' }, resultMeta.summary) : null) : null,

            h('div', { className: 'tbp-gen-refine' },
              h(Input, {
                className: 'tbp-input tbp-gen-refine-in',
                value: focusDraft,
                maxLength: 600,
                disabled: submitting,
                placeholder: t('genRefinePh'),
                'aria-label': t('genRefinePh'),
                onChange: e => setFocusDraft(e.target.value),
                onKeyDown: e => {
                  if (e.key === 'Enter' && !isComposingEvent(e)) {
                    e.preventDefault()
                    regenerate()
                  }
                },
              }),
              renderSubtasksOption(submitting),
              h(Button, {
                size: 'sm',
                variant: 'outline',
                disabled: submitting,
                icon: h(IconRefreshOutlineRegular, { size: 13 }),
                onClick: regenerate,
              }, t('genRegenerate'))),

            commitErr ? h('div', { className: 'tbp-gen-alert', role: 'alert' },
              h(IconWarningTriangleOutlineRegular, { size: 15 }),
              h('span', { style: { flex: 1 } }, commitErr),
              isConflict && draft.kind === 'update' ? h(Button, {
                size: 'sm', variant: 'outline', disabled: submitting, onClick: () => void handleConflictRegen(),
              }, t('genConflictRegen')) : null) : null,
            isConflict && draft.kind === 'update' && updateDraft ? (() => {
              const liveTask = tasksById.get(draft.taskId)
              if (!liveTask) return null
              const cDiffs = []
              if (liveTask.title !== updateDraft.title) {
                cDiffs.push({ path: `${draft.identifier || liveTask.id} · ${t('fTitle')}`, oldText: liveTask.title ?? '', newText: updateDraft.title })
              }
              if ((liveTask.description ?? '') !== (updateDraft.description ?? '')) {
                cDiffs.push({ path: t('genConflictDiffTitle'), oldText: liveTask.description ?? '', newText: updateDraft.description ?? '' })
              }
              return cDiffs.length > 0 ? renderNativeDiff(cDiffs, 14) : null
            })() : null,

            draft.kind === 'create' ? (
              createTasks.length === 0 ? h('div', { className: 'tbp-gen-empty' }, t('genEmptyDraft'))
                : h(React.Fragment, null,
                  createTasks.length > 1 ? h('div', { className: 'tbp-gen-strip-wrap' },
                    h('div', { className: 'tbp-gen-strip-meta' },
                      h('span', null, tf('genSelectedCount', { m: selectedCreateTasks.length, n: createTasks.length }))),
                    h('div', { className: 'tbp-gen-strip' },
                      createTasks.map((tk, idx) => h('div', {
                        key: tk.key,
                        className: 'tbp-gen-tab',
                        'data-active': idx === curCreateIdx ? 'true' : undefined,
                        'data-excluded': !tk.selected ? 'true' : undefined,
                      },
                      h(Checkbox, {
                        className: 'tbp-compact-check',
                        checked: tk.selected,
                        disabled: submitting,
                        label: tk.title || tf('genTaskNum', { n: idx + 1 }),
                        onChange: v => toggleCreateSelected(idx, v),
                      }),
                      h('button', {
                        type: 'button',
                        className: 'tbp-gen-tab-btn',
                        onClick: () => setActiveIdx(idx),
                      }, tk.title.trim() || tf('genTaskNum', { n: idx + 1 })))))) : null,

                  curCreate ? h('div', { className: 'tbp-form tbp-gen-editor' },
                    h('div', { className: 'tbp-field' },
                      h('label', { htmlFor: 'tbp-gc-title' }, t('fTitle')),
                      h(Input, {
                        id: 'tbp-gc-title',
                        className: 'tbp-input',
                        value: curCreate.title,
                        disabled: submitting,
                        placeholder: t('titlePlaceholder'),
                        onChange: e => patchCreateTask(curCreateIdx, tk => ({ ...tk, title: e.target.value })),
                      })),
                    h('div', { className: 'tbp-form-grid' },
                      projects.length > 0 ? h('div', { className: 'tbp-field' },
                        h('label', { htmlFor: 'tbp-gc-proj' }, t('propProject')),
                        h(SelectField, {
                          id: 'tbp-gc-proj',
                          value: curCreate.projectId,
                          disabled: submitting,
                          options: projects.map(p => ({
                            value: p.id,
                            label: `${displayProjectName(p.name)} (${p.key})`,
                            icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
                          })),
                          onChange: val => changeCreateProject(curCreateIdx, val),
                        })) : null,
                      h('div', { className: 'tbp-field' },
                        h('label', { htmlFor: 'tbp-gc-stage' }, t('propStage')),
                        h(SelectField, {
                          id: 'tbp-gc-stage',
                          value: curCreate.statusId,
                          disabled: submitting,
                          options: stagesForProject(state, curCreate.projectId).map(s => ({
                            value: s.id,
                            label: displayStageName(s.name),
                            icon: h(StageIcon, { category: s.category, color: s.color, size: 13 }),
                          })),
                          onChange: val => patchCreateTask(curCreateIdx, tk => ({ ...tk, statusId: val })),
                        })),
                      h('div', { className: 'tbp-field' },
                        h('label', { htmlFor: 'tbp-gc-prio' }, t('propPriority')),
                        h(SelectField, {
                          id: 'tbp-gc-prio',
                          value: curCreate.priority,
                          disabled: submitting,
                          options: PRIORITY_ORDER.map(p => ({
                            value: p,
                            label: t(`prio_${p}`),
                            icon: h(PriorityIcon, { priority: p, size: 12 }),
                          })),
                          onChange: val => patchCreateTask(curCreateIdx, tk => ({ ...tk, priority: val })),
                        })),
                      h('div', { className: 'tbp-field' },
                        h('label', { htmlFor: 'tbp-gc-due' }, t('propDue')),
                        h('div', { className: 'tbp-due-row' },
                          h('input', {
                            id: 'tbp-gc-due',
                            type: 'date',
                            className: 'tbp-date-input',
                            'data-empty': curCreate.dueAt ? undefined : 'true',
                            value: curCreate.dueAt,
                            disabled: submitting,
                            onChange: e => patchCreateTask(curCreateIdx, tk => ({ ...tk, dueAt: e.target.value })),
                          }),
                          curCreate.dueAt ? wrapTip(t('clearDue'), h('button', {
                            type: 'button', className: 'tbp-btn', 'data-ghost': 'true', disabled: submitting, 'aria-label': t('clearDue'),
                            onClick: () => patchCreateTask(curCreateIdx, tk => ({ ...tk, dueAt: '' })),
                          }, h(IconCloseOutlineRegular, { size: 12 }))) : null))),
                    h('div', { className: 'tbp-field' },
                      h('label', { htmlFor: 'tbp-gc-parent' }, t('propParent')),
                      h(TaskPickerMenu, {
                        tasks: state?.tasks ?? [],
                        projects: state?.projects ?? [],
                        stages: state?.stages ?? [],
                        tasksById,
                        projectId: curCreate.projectId || null,
                        filterByProject: Boolean(curCreate.projectId),
                        selectedId: curCreate.parentTaskId || null,
                        boostTaskId: activeTask?.id ?? null,
                        badgeOf: tk => (activeTask && tk.id === activeTask.id ? t('genBoundTag') : null),
                        clearLabel: t('genNoParent'),
                        disabled: submitting,
                        minWidthFromAnchor: true,
                        className: 'tbp-select-menu',
                        onSelect: val => patchCreateTask(curCreateIdx, tk => ({ ...tk, parentTaskId: val ?? '' })),
                        trigger: ({ open: menuOpen, toggle }) => {
                          const selParent = curCreate.parentTaskId ? tasksById.get(curCreate.parentTaskId) ?? null : null
                          const selStage = selParent ? stageById.get(selParent.statusId) ?? null : null
                          const selLabel = selParent
                            ? `${api.taskIdent(state, selParent)} · ${selParent.title}${activeTask && selParent.id === activeTask.id ? ` (${t('genBoundTag')})` : ''}`
                            : t('genNoParent')
                          return h('button', {
                            id: 'tbp-gc-parent',
                            type: 'button',
                            className: 'tbp-select-trigger',
                            disabled: submitting,
                            'aria-haspopup': 'menu',
                            'aria-expanded': menuOpen,
                            onClick: toggle,
                          },
                          h('span', { className: 'tbp-select-val' },
                            selStage ? h('span', { className: 'tbp-stage-dot', style: { background: selStage.color || 'var(--tbp-t3)' } }) : null,
                            h('span', { className: 'tbp-select-text', title: selLabel }, selLabel)),
                          h(IconChevronDownOutlineRegular, { size: 12, className: 'tbp-select-chev' }))
                        },
                      })),
                    renderLabelsPicker(
                      curCreate.projectId,
                      curCreate.labelIds,
                      curCreate.suggestedNewLabels,
                      lblId => patchCreateTask(curCreateIdx, tk => ({
                        ...tk,
                        labelIds: tk.labelIds.includes(lblId) ? tk.labelIds.filter(x => x !== lblId) : [...tk.labelIds, lblId],
                      })),
                      nlIdx => patchCreateTask(curCreateIdx, tk => ({
                        ...tk,
                        suggestedNewLabels: tk.suggestedNewLabels.map((x, j) => (j === nlIdx ? { ...x, selected: !x.selected } : x)),
                      })),
                    ),
                    h('div', { className: 'tbp-field' },
                      h('label', { htmlFor: 'tbp-gc-spec' }, t('genSpecLabel')),
                      h('textarea', {
                        id: 'tbp-gc-spec',
                        className: 'tbp-desc tbp-gen-spec',
                        rows: 6,
                        value: curCreate.description,
                        disabled: submitting,
                        placeholder: t('genSpecPh'),
                        onChange: e => patchCreateTask(curCreateIdx, tk => ({ ...tk, description: e.target.value })),
                      })),
                    renderSubtasksEditor(
                      curCreate.subtasks,
                      fn => patchCreateTask(curCreateIdx, tk => ({ ...tk, subtasks: fn(tk.subtasks) })),
                      t('sectionSubtasks'),
                    ),
                    renderLinksEditor(
                      curCreate.links,
                      fn => patchCreateTask(curCreateIdx, tk => ({ ...tk, links: fn(tk.links) })),
                      t('sectionLinks'),
                    ),
                    sessionId ? h('div', { className: 'tbp-gen-bind' },
                      h(Checkbox, {
                        checked: curCreate.bindSession,
                        disabled: submitting || !curCreate.selected,
                        label: t('genBindSession'),
                        onChange: v => setCreateBind(curCreateIdx, v),
                      }),
                      activeTask && curCreate.bindSession ? h('p', { className: 'tbp-gen-warn' }, tf('bindReplaceHint', { id: taskLabel(taskDisplay(state, activeTask)) })) : null) : null) : null)
            ) : null,

            draft.kind === 'update' && updateDraft && updateDiff ? (() => {
              const baseProj = projects.find(p => p.id === draft.base?.projectId)
              const nextProj = projects.find(p => p.id === updateDraft.projectId)
              const baseStage = stageById.get(draft.base?.statusId)
              const nextStage = stageById.get(updateDraft.statusId)
              const labelNameById = new Map((state?.labels ?? []).map(l => [l.id, l.name]))
              const baseLblNames = validLabelIds(updateDraft.projectId, draft.base?.labelIds).map(id => labelNameById.get(id) || id)
              const nextLblNames = [
                ...updateDraft.labelIds.map(id => labelNameById.get(id) || id),
                ...updateDraft.suggestedNewLabels.filter(l => l.selected).map(l => `+${l.name}`),
              ]
              const specDiffEntry = updateDiff.description
                ? [{ path: `${draft.identifier || 'Task'} · Spec`, oldText: draft.base?.description ?? '', newText: updateDraft.description ?? '' }]
                : []
              const specTotals = safeDiffTotals(specDiffEntry)
              const renderDelta = (beforeText, afterText) => h('div', { className: 'tbp-gen-delta' },
                h('span', { className: 'tbp-gen-delta-old' }, `${t('genWasPrefix')} ${beforeText || t('diffEmptyValue')}`),
                afterText !== undefined ? h('span', { className: 'tbp-gen-delta-arr', 'aria-hidden': true }, '→') : null,
                afterText !== undefined ? h('span', { className: 'tbp-gen-delta-new' }, afterText || t('diffEmptyValue')) : null)
              return h('div', { className: 'tbp-form tbp-gen-editor' },
                h('div', { className: 'tbp-gen-upd-head' },
                  draft.identifier ? h(Tag, { tone: 'info' }, draft.identifier) : null,
                  updateDiff.changedList.length > 0 ? h('div', { className: 'tbp-gen-chips' },
                    h('span', { className: 'tbp-gen-chips-lbl' }, t('genChangedPrefix')),
                    updateDiff.changedList.map(k => h(Tag, { key: k, tone: 'outline' }, t(`genField_${k}`)))) : h('span', { className: 'tbp-tpl-hint' }, t('genNoChanges'))),
                h('div', { className: 'tbp-field' },
                  renderFieldHead(t('fTitle'), 'tbp-gu-title', updateDiff.title, () => patchUpdate(u => ({ ...u, title: draft.base?.title ?? '' }))),
                  updateDiff.title ? renderDelta(draft.base?.title ?? '') : null,
                  h(Input, {
                    id: 'tbp-gu-title',
                    className: 'tbp-input',
                    value: updateDraft.title,
                    disabled: submitting,
                    placeholder: t('titlePlaceholder'),
                    onChange: e => patchUpdate(u => ({ ...u, title: e.target.value })),
                  })),
                h('div', { className: 'tbp-form-grid' },
                  projects.length > 0 ? h('div', { className: 'tbp-field' },
                    renderFieldHead(t('propProject'), 'tbp-gu-proj', updateDiff.projectId, () => patchUpdate(u => {
                      const bPid = draft.base?.projectId ?? ''
                      return {
                        ...u,
                        projectId: bPid,
                        statusId: resolveStage(bPid, draft.base?.statusId),
                        labelIds: validLabelIds(bPid, u.labelIds),
                      }
                    })),
                    updateDiff.projectId ? renderDelta(baseProj ? `${baseProj.name} (${baseProj.key})` : '', nextProj ? `${nextProj.name} (${nextProj.key})` : '') : null,
                    h(SelectField, {
                      id: 'tbp-gu-proj',
                      value: updateDraft.projectId,
                      disabled: submitting,
                      options: projects.map(p => ({
                        value: p.id,
                        label: `${displayProjectName(p.name)} (${p.key})`,
                        icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
                      })),
                      onChange: changeUpdateProject,
                    })) : null,
                  h('div', { className: 'tbp-field' },
                    renderFieldHead(
                      t('propStage'),
                      'tbp-gu-stage',
                      updateDiff.statusId,
                      stagesForProject(state, updateDraft.projectId).some(s => s.id === draft.base?.statusId)
                        ? () => patchUpdate(u => ({ ...u, statusId: draft.base?.statusId ?? u.statusId }))
                        : null,
                    ),
                    updateDiff.statusId ? renderDelta(displayStageName(baseStage?.name ?? ''), displayStageName(nextStage?.name ?? '')) : null,
                    h(SelectField, {
                      id: 'tbp-gu-stage',
                      value: updateDraft.statusId,
                      disabled: submitting,
                      options: stagesForProject(state, updateDraft.projectId).map(s => ({
                        value: s.id,
                        label: displayStageName(s.name),
                        icon: h(StageIcon, { category: s.category, color: s.color, size: 13 }),
                      })),
                      onChange: val => patchUpdate(u => ({ ...u, statusId: val })),
                    })),
                  h('div', { className: 'tbp-field' },
                    renderFieldHead(t('propPriority'), 'tbp-gu-prio', updateDiff.priority, () => patchUpdate(u => ({ ...u, priority: draft.base?.priority ?? 'none' }))),
                    updateDiff.priority ? renderDelta(t(`prio_${draft.base?.priority ?? 'none'}`), t(`prio_${updateDraft.priority}`)) : null,
                    h(SelectField, {
                      id: 'tbp-gu-prio',
                      value: updateDraft.priority,
                      disabled: submitting,
                      options: PRIORITY_ORDER.map(p => ({
                        value: p,
                        label: t(`prio_${p}`),
                        icon: h(PriorityIcon, { priority: p, size: 12 }),
                      })),
                      onChange: val => patchUpdate(u => ({ ...u, priority: val })),
                    })),
                  h('div', { className: 'tbp-field' },
                    renderFieldHead(t('propDue'), 'tbp-gu-due', updateDiff.dueAt, () => patchUpdate(u => ({ ...u, dueAt: draft.base?.dueAt ?? '' }))),
                    updateDiff.dueAt ? renderDelta(draft.base?.dueAt || '', updateDraft.dueAt || '') : null,
                    h('div', { className: 'tbp-due-row' },
                      h('input', {
                        id: 'tbp-gu-due',
                        type: 'date',
                        className: 'tbp-date-input',
                        'data-empty': updateDraft.dueAt ? undefined : 'true',
                        value: updateDraft.dueAt,
                        disabled: submitting,
                        onChange: e => patchUpdate(u => ({ ...u, dueAt: e.target.value })),
                      }),
                      updateDraft.dueAt ? wrapTip(t('clearDue'), h('button', {
                        type: 'button', className: 'tbp-btn', 'data-ghost': 'true', disabled: submitting, 'aria-label': t('clearDue'),
                        onClick: () => patchUpdate(u => ({ ...u, dueAt: '' })),
                      }, h(IconCloseOutlineRegular, { size: 12 }))) : null))),
                renderLabelsPicker(
                  updateDraft.projectId,
                  updateDraft.labelIds,
                  updateDraft.suggestedNewLabels,
                  lblId => patchUpdate(u => ({
                    ...u,
                    labelIds: u.labelIds.includes(lblId) ? u.labelIds.filter(x => x !== lblId) : [...u.labelIds, lblId],
                  })),
                  nlIdx => patchUpdate(u => ({
                    ...u,
                    suggestedNewLabels: u.suggestedNewLabels.map((x, j) => (j === nlIdx ? { ...x, selected: !x.selected } : x)),
                  })),
                  h(React.Fragment, null,
                    renderFieldHead(t('propLabels'), null, updateDiff.labels, () => patchUpdate(u => ({
                      ...u,
                      labelIds: validLabelIds(u.projectId, draft.base?.labelIds),
                      suggestedNewLabels: u.suggestedNewLabels.map(x => ({ ...x, selected: false })),
                    }))),
                    updateDiff.labels ? renderDelta(baseLblNames.join(', '), nextLblNames.join(', ')) : null),
                ),
                h('div', { className: 'tbp-field' },
                  h('div', { className: 'tbp-gen-fhead' },
                    h('span', { className: 'tbp-gen-flbl' },
                      h('label', { htmlFor: 'tbp-gu-spec' }, t('genSpecLabel')),
                      updateDiff.description ? h('span', { className: 'tbp-gen-mod-dot', 'aria-hidden': true }) : null,
                      specTotals ? h('span', { className: 'tbp-diff-stats' },
                        specTotals.added > 0 ? h('span', { className: 'tbp-diff-add' }, `+${specTotals.added}`) : null,
                        specTotals.removed > 0 ? h('span', { className: 'tbp-diff-del' }, `-${specTotals.removed}`) : null) : null),
                    h('div', { className: 'tbp-gen-fhead-acts' },
                      updateDiff.description && DiffBlock ? h('div', { className: 'tbp-gen-mode-tabs', role: 'tablist' },
                        h('button', {
                          type: 'button',
                          role: 'tab',
                          'aria-selected': specViewMode === 'diff',
                          className: `tbp-gen-mode-btn${specViewMode === 'diff' ? ' is-active' : ''}`,
                          onClick: () => setSpecViewMode('diff'),
                        }, t('genViewDiff')),
                        h('button', {
                          type: 'button',
                          role: 'tab',
                          'aria-selected': specViewMode === 'edit',
                          className: `tbp-gen-mode-btn${specViewMode === 'edit' ? ' is-active' : ''}`,
                          onClick: () => setSpecViewMode('edit'),
                        }, t('genViewEdit'))) : null,
                      updateDiff.description ? h('button', {
                        type: 'button',
                        className: 'tbp-gen-revert',
                        disabled: submitting,
                        onClick: () => patchUpdate(u => ({ ...u, description: draft.base?.description ?? '' })),
                      }, t('genRevert')) : null)),
                  updateDiff.description && DiffBlock && specViewMode === 'diff'
                    ? renderNativeDiff(specDiffEntry, 18)
                    : h('textarea', {
                      id: 'tbp-gu-spec',
                      className: 'tbp-desc tbp-gen-spec',
                      rows: 6,
                      value: updateDraft.description,
                      disabled: submitting,
                      placeholder: t('genSpecPh'),
                      onChange: e => patchUpdate(u => ({ ...u, description: e.target.value })),
                    })),
                renderSubtasksEditor(
                  updateDraft.newSubtasks,
                  fn => patchUpdate(u => ({ ...u, newSubtasks: fn(u.newSubtasks) })),
                  t('genNewSubtasks'),
                ),
                renderLinksEditor(
                  updateDraft.newLinks,
                  fn => patchUpdate(u => ({ ...u, newLinks: fn(u.newLinks) })),
                  t('genNewLinks'),
                ),
                (draft.proposed?.note || updateDraft.note) ? h('div', { className: 'tbp-gen-sec' },
                  h(Checkbox, {
                    checked: updateDraft.includeNote,
                    disabled: submitting,
                    label: t('genAppendNote'),
                    onChange: v => patchUpdate(u => ({ ...u, includeNote: v })),
                  }),
                  h('textarea', {
                    className: 'tbp-desc',
                    rows: 3,
                    value: updateDraft.note,
                    disabled: submitting || !updateDraft.includeNote,
                    placeholder: t('genNotePh'),
                    'aria-label': t('genAppendNote'),
                    onChange: e => patchUpdate(u => ({ ...u, note: e.target.value })),
                  })) : null)
            })() : null) : null))
      }


      function SettingsSection({ close, t: stT }) {
        useLocale()
        const tr = stT ?? api.t
        const state = api.useSlice(store, snap => snap.state)
        const turnEndMove = resolveTurnEndMove(state?.settings)
        const loaded = api.useSlice(store, snap => snap.loaded)
        const [busy, setBusy] = React.useState(false)
        const [status, setStatus] = React.useState('')
        const [err, setErr] = React.useState('')
        React.useEffect(() => { if (!store.getSnapshot().loaded) void store.refresh() }, [])

        const onChangeTurnEnd = async mode => {
          setBusy(true); setErr(''); setStatus('')
          try {
            await store.operate({ action: 'update_settings', turnEndMove: mode })
            setStatus(t('setSaved'))
          } catch (e) {
            setErr(formatOpError(e, tr))
          } finally { setBusy(false) }
        }

        const onChangeSnapshotOnReview = async enabled => {
          setBusy(true); setErr(''); setStatus('')
          try {
            await store.operate({ action: 'update_settings', snapshotPatchOnReview: Boolean(enabled) })
            setStatus(t('setSaved'))
          } catch (e) {
            setErr(formatOpError(e, tr))
          } finally { setBusy(false) }
        }

        return h('div', { className: 'tbc-set' },
          h('div', { className: 'tbc-set-head' },
            h('h3', null, t('setTitle')),
            h('p', null, t('setDesc'))),
          h('div', { className: 'tbc-set-card tbp-set-row' },
            h('div', { className: 'tbc-set-copy' },
              h('strong', null, t('setTurnEndMove')),
              h('span', null, t('setTurnEndMoveHint'))),
            h('div', { className: 'tbp-set-select' },
              h(SelectField, {
                value: turnEndMove,
                disabled: busy || !loaded,
                align: 'end',
                ariaLabel: t('setTurnEndMove'),
                options: [
                  { value: 'off', label: t('turnEndMove_off') },
                  { value: 'waiting', label: t('turnEndMove_waiting') },
                  { value: 'review', label: t('turnEndMove_review') },
                ],
                onChange: v => void onChangeTurnEnd(v),
              }))),
          h('div', { className: 'tbc-set-card tbp-set-row' },
            h('div', { className: 'tbc-set-copy' },
              h('strong', null, t('snapshotPatchOnReviewLabel')),
              h('span', null, t('snapshotPatchOnReviewHint'))),
            h(Switch, {
              checked: state?.settings?.snapshotPatchOnReview === true,
              disabled: busy || !loaded,
              label: t('snapshotPatchOnReviewLabel'),
              onChange: v => void onChangeSnapshotOnReview(v),
            })),
          h(GenerateTaskSettings, {
            state,
            disabled: busy || !loaded,
            onSaved: () => { setErr(''); setStatus(t('setSaved')) },
            onError: msg => { setStatus(''); setErr(msg) },
          }),
          h(KickoffTemplateEditor, {
            state,
            disabled: busy || !loaded,
            onSaved: () => { setErr(''); setStatus(t('setSaved')) },
          }),
          err ? h('p', { className: 'tbc-er', role: 'alert' }, err) : null,
          status ? h('p', { className: 'tbc-mt', role: 'status' }, status) : null,
          h('div', { className: 'tbc-r' },
            h(Button, { size: 'sm', variant: 'outline', icon: h(IconRightUpOutlineRegular, { size: 13 }), onClick: () => { close?.(); store.openBoard() } }, t('setOpenBoard'))))
      }


      return {
        ManageModal,
        GenerateTaskSettings,
        TaskGenerateModal,
        SettingsSection,
      }
    }

    return { createManageViews }
  },
})
