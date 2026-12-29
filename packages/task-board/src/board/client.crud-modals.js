import {
  Button,
  Checkbox,
  IconCloseOutlineRegular,
  Input,
  Modal,
  RiskConfirmation,
  SegmentedControl,
  SegmentedTabs,
  Switch,
  Tag,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  EVIDENCE_KIND_RE,
  LABEL_COLORS,
  MAX_REQUIRED_EVIDENCES,
  PRESET_EVIDENCE_KINDS,
  React,
  STAGE_CATEGORIES,
  STAGE_COLORS,
  STALE_GATES,
  h,
} from './client.constants.js'
import { FilterChip, StageIcon, isComposingEvent, sortStages } from './client.helpers.js'

export function registerBoardCrudModals(tb) {
  const { store, t, tf, displayStageName, displayProjectName } = tb

  function ProjectPolicyFields({ staleGate, onChangeStaleGate, requiredEvidences, onChangeRequiredEvidences, disabled, idPrefix }) {
    const [customSlug, setCustomSlug] = React.useState('')
    const [slugError, setSlugError] = React.useState(null)
    const list = Array.isArray(requiredEvidences) ? requiredEvidences : []
    const customActive = list.filter(item => !PRESET_EVIDENCE_KINDS.includes(item))

    const toggleEvidence = slug => {
      if (disabled) return
      setSlugError(null)
      if (list.includes(slug)) {
        onChangeRequiredEvidences(list.filter(item => item !== slug))
        return
      }
      if (list.length >= MAX_REQUIRED_EVIDENCES) return
      onChangeRequiredEvidences([...list, slug])
    }

    const addCustomEvidence = () => {
      if (disabled) return
      const slug = customSlug.trim().toLowerCase()
      if (!slug) return
      if (!EVIDENCE_KIND_RE.test(slug)) {
        setSlugError(t('customEvidenceInvalid'))
        return
      }
      if (list.includes(slug)) {
        setCustomSlug('')
        setSlugError(null)
        return
      }
      if (list.length >= MAX_REQUIRED_EVIDENCES) return
      onChangeRequiredEvidences([...list, slug])
      setCustomSlug('')
      setSlugError(null)
    }

    const gateItems = STALE_GATES.map(mode => ({
      id: `${idPrefix}-sg-${mode}`,
      panelId: `${idPrefix}-sg-panel`,
      value: mode,
      label: t(`staleGate_${mode}`),
    }))

    return h('div', { className: 'tbp-policy-box', id: `${idPrefix}-sg-panel` },
      h('div', { className: 'tbp-field' },
        h('span', { className: 'tbp-field-label' }, t('staleGateLabel')),
        SegmentedControl
          ? h(SegmentedControl, {
            id: `${idPrefix}-stale-gate`,
            label: t('staleGateLabel'),
            value: STALE_GATES.includes(staleGate) ? staleGate : 'block',
            disabled,
            options: STALE_GATES.map(mode => ({ value: mode, label: t(`staleGate_${mode}`) })),
            onChange: val => { if (!disabled) onChangeStaleGate(val) },
          })
          : SegmentedTabs
            ? h(SegmentedTabs, {
              size: 'sm',
              label: t('staleGateLabel'),
              value: STALE_GATES.includes(staleGate) ? staleGate : 'block',
              items: gateItems,
              onChange: val => { if (!disabled) onChangeStaleGate(val) },
            })
            : h('div', { className: 'tbp-policy-chips' },
              STALE_GATES.map(mode => h(FilterChip, {
                key: mode,
                disabled,
                active: staleGate === mode,
                onClick: () => onChangeStaleGate(mode),
              }, t(`staleGate_${mode}`)))),
        h('span', { className: 'tbp-policy-hint' }, t('staleGateHint'))),
      h('div', { className: 'tbp-field' },
        h('span', { className: 'tbp-field-label' }, t('requiredEvidencesLabel')),
        h('div', { className: 'tbp-policy-chips' },
          PRESET_EVIDENCE_KINDS.map(kind => {
            const active = list.includes(kind)
            return h(FilterChip, {
              key: kind,
              className: 'tbp-ev-chip',
              disabled: disabled || (!active && list.length >= MAX_REQUIRED_EVIDENCES),
              active,
              onClick: () => toggleEvidence(kind),
            }, kind)
          }),
          customActive.map(kind => h(FilterChip, {
            key: kind,
            className: 'tbp-ev-chip',
            disabled,
            active: true,
            onClick: () => toggleEvidence(kind),
          }, kind, h(IconCloseOutlineRegular, { size: 10 })))),
        h('div', { className: 'tbp-inline-add' },
          h(Input, {
            id: `${idPrefix}-custom-ev`,
            className: 'tbp-input',
            value: customSlug,
            disabled: disabled || list.length >= MAX_REQUIRED_EVIDENCES,
            placeholder: t('customEvidencePh'),
            'aria-label': t('customEvidencePh'),
            onChange: e => { setCustomSlug(e.target.value); if (slugError) setSlugError(null) },
            onKeyDown: e => {
              if (isComposingEvent(e)) return
              if (e.key === 'Enter') {
                e.preventDefault()
                addCustomEvidence()
              } else if (e.key === 'Escape' && customSlug) {
                e.preventDefault()
                e.stopPropagation()
                setCustomSlug('')
                setSlugError(null)
              }
            },
          }),
          h(Button, {
            size: 'sm',
            variant: 'outline',
            disabled: disabled || !customSlug.trim() || list.length >= MAX_REQUIRED_EVIDENCES,
            onClick: addCustomEvidence,
          }, t('addLabelBtn'))),
        slugError
          ? h('span', { className: 'tbp-policy-err', role: 'alert' }, slugError)
          : h('span', { className: 'tbp-policy-hint' }, tf('requiredEvidencesHint', { n: list.length }))))
  }

  function taskDisplay(state, task, op = {}, identifier = '') {
    const projectId = op.projectId ?? task?.projectId
    const statusId = op.statusId ?? (projectId === task?.projectId ? task?.statusId : null)
    return {
      uid: task?.id ?? op.taskId,
      title: task?.title,
      identifier: identifier || (task ? tb.api.taskIdent(state, task) : ''),
      projectName: displayProjectName(state?.projects.find(p => p.id === projectId)?.name),
      stageName: displayStageName(state?.stages.find(s => s.id === statusId)?.name),
    }
  }

  const taskLabel = info => [info.identifier, info.title].filter(Boolean).join(' · ')

  const taskDestination = info => [info.projectName, info.stageName].filter(Boolean).join(' / ')

  function taskResult(state, res) {
    const result = res.data?.result ?? res.data
    return taskDisplay(res.data?.state ?? state, result?.task, {}, result?.identifier)
  }

  function notifyTask(showToast, info, message, destination = taskDestination(info)) {
    const text = [message, destination].filter(Boolean).join(' · ')
    showToast?.(text, 'ok', info.uid ? {
      actions: [{ label: t('peekOpenBoard'), onClick: () => store.openBoard(info.uid, true) }],
    } : null)
  }

  function notifyCreated(showToast, info) {
    const id = taskLabel(info)
    notifyTask(showToast, info, id ? tf('taskCreated', { id }) : t('saved'))
  }

  function notifyMoved(showToast, state, res) {
    const info = taskResult(state, res)
    const stage = taskDestination(info)
    notifyTask(showToast, info, taskLabel(info), stage ? tf('specMovedStage', { stage }) : t('saved'))
  }

  function notifyMutation(showToast, state, res, op, toastMsg) {
    if ((op.action === 'update_task' || op.action === 'move_task') && (op.projectId || op.statusId)) {
      if (op.projectId || toastMsg || state.stages.some(s => s.id === op.statusId && s.category === 'completed')) {
        notifyMoved(showToast, state, res)
      }
    } else if (toastMsg) showToast(toastMsg)
  }

  function ForceCompleteModal({ pending, busy, onCancel, onConfirm }) {
    const [ack, setAck] = React.useState(false)
    React.useEffect(() => { setAck(false) }, [pending])
    if (!pending) return null
    const subject = { id: taskLabel(pending), stage: taskDestination(pending) }
    const missingList = (pending.missing ?? []).join(', ')
    const desc = `${tf('forceCompleteDesc', subject)}${missingList ? ` (${missingList})` : ''}`
    if (RiskConfirmation) {
      return h(RiskConfirmation, {
        open: true,
        title: t('forceCompleteTitle'),
        description: desc,
        acknowledgeLabel: t('ackForceComplete'),
        cancelLabel: t('cancel'),
        closeLabel: t('cancel'),
        confirmLabel: t('forceCompleteConfirm'),
        acknowledged: ack,
        disabled: busy,
        onAcknowledgedChange: setAck,
        onCancel: () => { if (!busy) onCancel() },
        onConfirm,
      })
    }
    return h(Modal, {
      open: true,
      tone: 'warning',
      title: t('forceCompleteTitle'),
      description: tf('forceCompleteDesc', subject),
      closeLabel: t('cancel'),
      className: 'tbp-modal tbp-modal-md',
      contentClassName: 'tbp-modal-content',
      onClose: () => { if (!busy) onCancel() },
      footer: h(React.Fragment, null,
        h(Button, { variant: 'outline', disabled: busy, 'data-modal-autofocus': true, onClick: onCancel }, t('cancel')),
        h(Button, { variant: 'primary', disabled: busy, onClick: onConfirm }, t('forceCompleteConfirm'))),
    },
    h('div', { className: 'tbp-missing-ev-list' },
      (pending.missing ?? []).map(kind => h(Tag, { key: kind, tone: 'warning' }, kind))))
  }

  function UnmetDepsConfirmModal({ pending, busy, onCancel, onConfirm }) {
    if (!pending) return null
    return h(Modal, {
      open: true,
      tone: 'warning',
      title: t('depStartWarnTitle'),
      description: tf('depStartWarnMoveDesc', {
        id: taskLabel(pending),
        n: pending.unresolved.length,
        stage: taskDestination(pending),
      }),
      closeLabel: t('cancel'),
      className: 'tbp-modal tbp-modal-md',
      contentClassName: 'tbp-modal-content',
      onClose: () => { if (!busy) onCancel() },
      footer: h(React.Fragment, null,
        h(Button, { variant: 'outline', disabled: busy, 'data-modal-autofocus': true, onClick: onCancel }, t('cancel')),
        h(Button, { variant: 'primary', disabled: busy, onClick: onConfirm }, t('depMoveAnyway'))),
    },
    h('div', { className: 'tbp-dep-warn-list' },
      pending.unresolved.map(d => h('div', {
        key: d.id,
        className: `tbp-dep-warn-item${d.isCancelled ? ' is-cancelled' : ''}`,
      },
      h('span', { className: 'tbp-stage-dot', style: { background: d.stage?.color || 'var(--tbp-t3)' } }),
      h('span', { className: 'tbp-menu-mono' }, d.identifier),
      h('span', { className: 'tbp-dep-warn-item-title', title: d.task.title }, d.task.title),
      d.stage ? h(Tag, { tone: d.isCancelled ? 'danger' : 'neutral' }, displayStageName(d.stage.name)) : null))))
  }

  function NewProjectModal({ onClose, onCreated, showToast }) {
    const [name, setName] = React.useState('')
    const [key, setKey] = React.useState('')
    const [cwd, setCwd] = React.useState('')
    const [color, setColor] = React.useState(LABEL_COLORS[0])
    const [staleGate, setStaleGate] = React.useState('block')
    const [requiredEvidences, setRequiredEvidences] = React.useState([])
    const [busy, setBusy] = React.useState(false)
    const [error, setError] = React.useState(null)

    const submit = async e => {
      e?.preventDefault?.()
      if (!name.trim() || busy) return
      setBusy(true)
      setError(null)
      const op = { action: 'create_project', name: name.trim(), color, staleGate, requiredEvidences }
      if (key.trim()) op.key = key.trim().toUpperCase()
      if (cwd.trim()) op.cwd = cwd.trim()
      const res = await tb.execOp(op)
      setBusy(false)
      if (!res.ok) { setError(res.message); return }
      showToast(t('projectCreated'))
      const newId = res.data?.result?.project?.id ?? res.data?.project?.id ?? null
      onCreated?.(newId)
      onClose()
    }

    return h(Modal, {
      open: true,
      onClose: () => { if (!busy) onClose() },
      title: t('createProjectTitle'),
      closeLabel: t('cancel'),
      className: 'tbp-modal tbp-modal-md',
      contentClassName: 'tbp-modal-content',
      footer: h(React.Fragment, null,
        h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
        h(Button, { variant: 'primary', disabled: busy || !name.trim(), onClick: submit }, t('create'))),
    }, h('form', { className: 'tbp-form', onSubmit: submit },
      error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
      h('div', { className: 'tbp-field' },
        h('label', { htmlFor: 'tbp-np-name' }, t('projectName')),
        h(Input, { id: 'tbp-np-name', className: 'tbp-input', value: name, 'data-modal-autofocus': true, onChange: e => setName(e.target.value) })),
      h('div', { className: 'tbp-form-grid' },
        h('div', { className: 'tbp-field' },
          h('label', { htmlFor: 'tbp-np-key' }, t('projectKey')),
          h(Input, { id: 'tbp-np-key', className: 'tbp-input', value: key, placeholder: 'APP', onChange: e => setKey(e.target.value.toUpperCase()) })),
        h('div', { className: 'tbp-field' },
          h('label', { htmlFor: 'tbp-np-cwd' }, t('projectCwd')),
          h(Input, { id: 'tbp-np-cwd', className: 'tbp-input', value: cwd, placeholder: '~/work/repo', onChange: e => setCwd(e.target.value) }))),
      h('span', { style: { fontSize: 11.5, color: 'var(--tbp-t3)' } }, t('projectKeyHint')),
      h('div', { className: 'tbp-field' },
        h('span', { className: 'tbp-field-label' }, t('projectColor')),
        h('div', { className: 'tbp-swatches' },
          LABEL_COLORS.map(c => h('button', {
            key: c,
            type: 'button',
            className: 'tbp-swatch',
            style: { background: c },
            'aria-label': c,
            'aria-pressed': color === c,
            onClick: () => setColor(c),
          })))),
      h(ProjectPolicyFields, {
        staleGate,
        onChangeStaleGate: setStaleGate,
        requiredEvidences,
        onChangeRequiredEvidences: setRequiredEvidences,
        disabled: busy,
        idPrefix: 'tbp-np',
      })))
  }

  function StageFormModal({ stage, defaultProjectId, projects, onClose, showToast }) {
    const isEdit = Boolean(stage)
    const [name, setName] = React.useState(stage?.name ?? '')
    const [category, setCategory] = React.useState(stage?.category ?? 'started')
    const [color, setColor] = React.useState(stage?.color ?? STAGE_COLORS[1])
    const [collapsedByDefault, setCollapsedByDefault] = React.useState(Boolean(stage?.collapsedByDefault))
    const [scopeProjectId, setScopeProjectId] = React.useState(stage?.projectId ?? defaultProjectId ?? '')
    const [busy, setBusy] = React.useState(false)
    const [error, setError] = React.useState(null)

    const submit = async e => {
      e?.preventDefault?.()
      if (!name.trim() || busy) return
      setBusy(true)
      setError(null)
      const op = isEdit
        ? {
            action: 'update_stage',
            stageId: stage.id,
            expectedVersion: stage.version,
            name: name.trim(),
            category,
            color,
            collapsedByDefault,
          }
        : {
            action: 'create_stage',
            name: name.trim(),
            category,
            color,
            collapsedByDefault,
            projectId: scopeProjectId || null,
          }
      const res = await tb.execOp(op)
      setBusy(false)
      if (!res.ok) { setError(res.message); return }
      showToast(t(isEdit ? 'stageUpdated' : 'stageCreated'))
      onClose()
    }

    return h(Modal, {
      open: true,
      onClose: () => { if (!busy) onClose() },
      title: t(isEdit ? 'editStageTitle' : 'createStageTitle'),
      closeLabel: t('cancel'),
      className: 'tbp-modal tbp-modal-md',
      contentClassName: 'tbp-modal-content',
      footer: h(React.Fragment, null,
        h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
        h(Button, { variant: 'primary', disabled: busy || !name.trim(), onClick: submit }, t(isEdit ? 'save' : 'create'))),
    }, h('form', { className: 'tbp-form', onSubmit: submit },
      error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
      h('div', { className: 'tbp-field' },
        h('label', { htmlFor: 'tbp-sf-name' }, t('stageName')),
        h(Input, { id: 'tbp-sf-name', className: 'tbp-input', value: name, 'data-modal-autofocus': true, onChange: e => setName(e.target.value) })),
      h('div', { className: 'tbp-form-grid' },
        h('div', { className: 'tbp-field' },
          h('label', { htmlFor: 'tbp-sf-cat' }, t('stageCategory')),
          h(tb.SelectField, {
            id: 'tbp-sf-cat',
            value: category,
            disabled: busy,
            options: STAGE_CATEGORIES.map(c => ({
              value: c,
              label: t(`cat_${c}`),
              icon: h(StageIcon, { category: c, color, size: 13 }),
            })),
            onChange: setCategory,
          })),
        !isEdit ? h('div', { className: 'tbp-field' },
          h('label', { htmlFor: 'tbp-sf-scope' }, t('stageScope')),
          h(tb.SelectField, {
            id: 'tbp-sf-scope',
            value: scopeProjectId,
            disabled: busy,
            options: [
              { value: '', label: t('scopeGlobalStages'), icon: h('span', { className: 'tbp-dot is-global' }) },
              ...projects.map(p => ({
                value: p.id,
                label: `${displayProjectName(p.name)} (${p.key})`,
                icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
              })),
            ],
            onChange: setScopeProjectId,
          })) : null),
      h('div', { className: 'tbp-field' },
        h('span', { className: 'tbp-field-label' }, t('stageColor')),
        h('div', { className: 'tbp-swatches' },
          STAGE_COLORS.map(c => h('button', {
            key: c,
            type: 'button',
            className: 'tbp-swatch',
            style: { background: c },
            'aria-label': c,
            'aria-pressed': color === c,
            onClick: () => setColor(c),
          })))),
      h('label', { className: 'tbp-switch-card' },
        h('div', { className: 'tbp-switch-copy' }, h('strong', null, t('collapsedByDefault'))),
        h(Switch, { checked: collapsedByDefault, onChange: setCollapsedByDefault, label: t('collapsedByDefault') }))))
  }

  function DeleteStageModal({ stage, state, onClose, showToast }) {
    const peers = React.useMemo(
      () => sortStages(state.stages.filter(s => s.projectId === stage.projectId && s.id !== stage.id)),
      [state.stages, stage],
    )
    const affectedCount = React.useMemo(
      () => state.tasks.filter(tk => tk.statusId === stage.id).length,
      [state.tasks, stage.id],
    )
    const [targetId, setTargetId] = React.useState(peers[0]?.id ?? '')
    const [ack, setAck] = React.useState(false)
    const [busy, setBusy] = React.useState(false)
    const [error, setError] = React.useState(null)

    const confirm = async () => {
      if (busy || peers.length === 0) return
      if (affectedCount > 0 && !targetId) return
      setBusy(true)
      setError(null)
      const res = await tb.execOp({
        action: 'delete_stage',
        stageId: stage.id,
        expectedVersion: stage.version,
        ...(affectedCount > 0 ? { moveToStageId: targetId } : {}),
      })
      setBusy(false)
      if (!res.ok) { setError(res.message); return }
      showToast(t('stageDeleted'))
      onClose()
    }

    if (RiskConfirmation && peers.length > 0 && affectedCount === 0 && !error) {
      return h(RiskConfirmation, {
        open: true,
        title: tf('deleteStageTitle', { name: displayStageName(stage.name) }),
        description: t('deleteStageEmptyDesc'),
        acknowledgeLabel: t('ackDeleteStage'),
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
      title: tf('deleteStageTitle', { name: displayStageName(stage.name) }),
      description: peers.length === 0
        ? t('cannotDeleteLastStage')
        : affectedCount > 0
          ? tf('deleteStageDesc', { n: affectedCount })
          : t('deleteStageEmptyDesc'),
      tone: 'warning',
      closeLabel: t('cancel'),
      className: 'tbp-modal tbp-modal-md',
      contentClassName: 'tbp-modal-content',
      footer: h(React.Fragment, null,
        h(Button, { variant: 'outline', disabled: busy, 'data-modal-autofocus': true, onClick: onClose }, t('cancel')),
        peers.length > 0 ? h(Button, {
          variant: 'primary',
          className: 'tbp-danger-fill',
          disabled: busy || (affectedCount > 0 && !targetId),
          onClick: confirm,
        }, t('delete')) : null),
    }, h('div', { className: 'tbp-form' },
      error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
      affectedCount > 0 && peers.length > 0 ? h('div', { className: 'tbp-field' },
        h('label', { htmlFor: 'tbp-ds-target' }, t('migrateToStage')),
        h(tb.SelectField, {
          id: 'tbp-ds-target',
          value: targetId,
          disabled: busy,
          options: peers.map(p => ({
            value: p.id,
            label: `${displayStageName(p.name)} (${t(`cat_${p.category}`)})`,
            icon: h(StageIcon, { category: p.category, color: p.color, size: 13 }),
          })),
          onChange: setTargetId,
        })) : null))
  }

  function DeleteTaskModal({ task, state, onClose, onDeleted, showToast }) {
    const proj = state.projects.find(p => p.id === task.projectId)
    const identifier = `${proj?.key ?? 'TASK'}-${task.number}`
    const subtaskCount = React.useMemo(
      () => state.tasks.filter(tk => tk.parentTaskId === task.id).length,
      [state.tasks, task.id],
    )
    const [cascade, setCascade] = React.useState(false)
    const [ack, setAck] = React.useState(false)
    const [busy, setBusy] = React.useState(false)
    const [error, setError] = React.useState(null)

    const confirm = async () => {
      if (busy) return
      setBusy(true)
      setError(null)
      const res = await tb.execOp({
        action: 'delete_task',
        taskId: task.id,
        expectedVersion: task.version,
        cascade,
      })
      setBusy(false)
      if (!res.ok) { setError(res.message); return }
      showToast(t('taskDeleted'))
      onDeleted?.(task.id)
      onClose()
    }

    if (RiskConfirmation && subtaskCount === 0 && !error) {
      return h(RiskConfirmation, {
        open: true,
        title: tf('deleteTaskConfirm', { id: identifier }),
        description: task.title,
        acknowledgeLabel: t('ackDeleteTask'),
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
      title: tf('deleteTaskConfirm', { id: identifier }),
      description: task.title,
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
    }, (error || subtaskCount > 0) ? h('div', { className: 'tbp-form' },
      error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
      subtaskCount > 0 ? h(React.Fragment, null,
        h('span', { style: { fontSize: 12, color: 'var(--tbp-t2)' } }, t('deleteTaskSubtasksHint')),
        h(Checkbox, { checked: cascade, disabled: busy, onChange: setCascade, label: tf('deleteTaskCascade', { n: subtaskCount }) })) : null) : null)
  }

  Object.assign(tb, {
    DeleteStageModal,
    DeleteTaskModal,
    ForceCompleteModal,
    NewProjectModal,
    ProjectPolicyFields,
    StageFormModal,
    UnmetDepsConfirmModal,
    notifyCreated,
    notifyMoved,
    notifyMutation,
    notifyTask,
    taskDestination,
    taskDisplay,
    taskLabel,
    taskResult,
  })
}
