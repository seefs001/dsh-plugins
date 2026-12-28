import React from 'react'
import {
  Button,
  DisclosureRow,
  IconClockOutlineRegular,
  IconEditOutlineRegular,
  IconPlusOutlineRegular,
  IconSearchOutlineRegular,
  IconSlidersTwoOutlineRegular,
  IconTrashOutlineRegular,
  Input,
  Modal,
  SegmentedTabs,
  Switch,
  Tag,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  ConfirmDialog,
  DEDUPE_PRESETS,
  DEFAULT_RULE_IDS,
  DELAY_PRESETS,
  DISPATCH_LIMIT_PRESETS,
  EVENTS_BY_SOURCE,
  formatRemaining,
  HOP_PRESETS,
  HOUR_OPTIONS,
  humanizeEventType,
  humanizeRuleTitle,
  humanizeSnoozeTarget,
  humanizeSource,
  LEVEL_TONE,
  LEVEL_VALUES,
  NativeSelect,
  SOURCES,
  useCoarsePointer,
} from './primitives.js'

const h = React.createElement

function splitCsv(text) {
  return [...new Set(String(text || '').split(/[,，\n]/u).map(s => s.trim()).filter(Boolean))]
}

function extractRuleForm(rule, defaultDeskId) {
  const m = rule?.match ?? {}
  const dr = rule?.deskRoute
  return {
    id: rule?.id,
    title: rule?.title ?? '',
    sources: rule ? m.sources ?? [] : ['task-board'],
    types: rule ? m.types ?? [] : ['board.session.needs_attention'],
    attention: rule?.attention ?? 'digest',
    stageCategories: m.stageCategories ?? [],
    dispatched: m.isDispatched === true ? 'yes' : m.isDispatched === false ? 'no' : 'any',
    keyword: m.summaryContains ?? '',
    triggersText: (m.triggers ?? m.triggerNames ?? []).join(', '),
    projectSlugsText: (m.projectSlugs ?? []).join(', '),
    deskRouteEnabled: Boolean(dr),
    deskId: dr?.deskId || defaultDeskId,
    deskDelivery: dr?.delivery ?? 'inbox',
    deskAllowL2: dr?.allowCosDispatchL2 === true,
    deskAllowedProjectsText: (dr?.allowedProjects ?? []).join(', '),
    deskMaxDispatches: dr?.maxDispatchesPerTurn ?? 1,
    deskRequireWorktree: dr?.requireWorktree !== false,
  }
}

function matchPatch(form, initial) {
  const patch = {}
  for (const key of ['sources', 'types', 'stageCategories']) {
    const prev = initial?.[key] ?? []
    if (prev.length !== form[key].length || prev.some(v => !form[key].includes(v))) patch[key] = form[key]
  }
  if (form.dispatched !== (initial?.dispatched ?? 'any')) {
    patch.isDispatched = form.dispatched === 'any' ? null : form.dispatched === 'yes'
  }
  const keyword = form.keyword.trim().slice(0, 120)
  if (keyword !== (initial?.keyword ?? '')) patch.summaryContains = keyword || null
  for (const key of ['triggers', 'projectSlugs']) {
    const field = `${key}Text`
    if (form[field] !== (initial?.[field] ?? '')) patch[key] = splitCsv(form[field])
  }
  return patch
}

function deskRouteFromForm(form) {
  if (!form.deskRouteEnabled) return null
  return {
    deskId: form.deskId,
    delivery: form.deskDelivery,
    allowCosDispatchL2: form.deskAllowL2,
    allowedProjects: splitCsv(form.deskAllowedProjectsText),
    maxDispatchesPerTurn: form.deskMaxDispatches,
    requireWorktree: form.deskRequireWorktree,
  }
}

function ScopeSelect({ values, choices, anyLabel, labelOf, onChange, ...props }) {
  const summary = values.length ? values.map(labelOf).join(' / ') : anyLabel
  return h(NativeSelect, {
    ...props,
    value: '',
    placeholder: summary,
    ariaLabel: `${props.ariaLabel}: ${summary}`,
    options: [
      { value: 'reset', label: anyLabel },
      ...[...new Set([...choices, ...values])].map(v => ({
        value: `item:${v}`,
        label: `${values.includes(v) ? '✓ ' : ''}${labelOf(v)}`,
      })),
    ],
    onChange: id => {
      if (id === 'reset') return onChange([])
      const next = id.slice(5)
      onChange(values.includes(next) ? values.filter(v => v !== next) : [...values, next])
    },
  })
}

function deskLabel(data, id) {
  return data.desks?.find(d => d.id === id)?.name || id
}

function projectLabel(projects, ref, byId = false) {
  const project = projects.find(p => p.id === ref) ?? (!byId && projects.find(p => p.key === ref))
  if (!project) return ref
  const key = project.key || project.id
  return project.name && project.name !== key ? `${project.name} (${key})` : key
}

function stageLabel(t, value) {
  const key = `stage_${value}`
  return t(key) === key ? value : t(key)
}

function scopeTitle(t, tf, match = {}) {
  const source = match.sources?.length ? match.sources.map(s => humanizeSource(t, s)).join(' / ') : t('src_all')
  const event = match.types?.length ? match.types.map(type => humanizeEventType(t, type)).join(' / ') : t('ev_any')
  return tf('ruleTitlePattern', { source, event })
}

function ruleTitle(t, tf, rule) {
  return rule.title || DEFAULT_RULE_IDS.has(rule.id)
    ? humanizeRuleTitle(t, tf, rule)
    : scopeTitle(t, tf, rule.match)
}

function readonlyScope(t, tf, m, data, projects) {
  const labels = []
  if (m.projectIds?.length) labels.push(tf('scopeTagProject', { val: m.projectIds.map(id => projectLabel(projects, id, true)).join(', ') }))
  if (m.deskIds?.length) labels.push(tf('scopeTagDesk', { val: m.deskIds.map(id => deskLabel(data, id)).join(', ') }))
  if (m.attentionReasons?.length) labels.push(tf('scopeTagReason', { val: m.attentionReasons.join(', ') }))
  if (m.outcomes?.length) labels.push(tf('scopeTagOutcome', { val: m.outcomes.join(', ') }))
  if (typeof m.unconfirmedOutputs === 'boolean') labels.push(t(m.unconfirmedOutputs ? 'scopeTagUnconfirmed' : 'scopeTagConfirmed'))
  return labels
}

function buildScopeTags(t, tf, rule, data, projects) {
  const m = rule.match ?? {}
  const tags = readonlyScope(t, tf, m, data, projects).map(text => ({ text, tone: 'quiet' }))
  if (rule.title || DEFAULT_RULE_IDS.has(rule.id)) tags.unshift({ text: scopeTitle(t, tf, m), tone: 'quiet' })
  if (Array.isArray(m.stageCategories) && m.stageCategories.length > 0) {
    const labels = m.stageCategories.map(s => stageLabel(t, s)).join(' / ')
    tags.push({ text: tf('scopeTagStage', { val: labels }), tone: 'quiet' })
  }
  if (m.isDispatched === true) tags.push({ text: t('scopeTagDispatched'), tone: 'quiet' })
  if (m.isDispatched === false) tags.push({ text: t('scopeTagNonDispatched'), tone: 'quiet' })
  const triggers = Array.isArray(m.triggers) ? m.triggers : (Array.isArray(m.triggerNames) ? m.triggerNames : [])
  if (triggers.length > 0) {
    tags.push({ text: tf('scopeTagTriggers', { val: triggers.join(', ') }), tone: 'quiet' })
  }
  if (Array.isArray(m.projectSlugs) && m.projectSlugs.length > 0) {
    tags.push({ text: tf('scopeTagProjectSlugs', { val: m.projectSlugs.join(', ') }), tone: 'quiet' })
  }
  if (typeof m.summaryContains === 'string' && m.summaryContains) {
    tags.push({ text: tf('scopeTagKeyword', { val: m.summaryContains }), tone: 'quiet' })
  }
  const dr = rule?.deskRoute
  if (dr && typeof dr === 'object') {
    const delivLabel = t(dr.delivery === 'inbox' ? 'deskDeliv_inbox' : 'deskDeliv_wake_once')
    tags.push({
      text: tf('scopeTagDeskRoute', { desk: deskLabel(data, dr.deskId || 'default'), delivery: delivLabel }),
      tone: 'neutral',
    })
    const projectsCount = Array.isArray(dr.allowedProjects) ? dr.allowedProjects.length : 0
    if (dr.delivery !== 'inbox' && dr.allowCosDispatchL2 === true && projectsCount > 0) {
      if (data.policy?.allowPaseoCosDispatchL2 === true) {
        tags.push({ text: tf('scopeTagDeskL2', { n: projectsCount }), tone: 'warning' })
      } else {
        tags.push({ text: t('scopeTagDeskL2Pending'), tone: 'neutral' })
      }
    } else {
      tags.push({ text: t('scopeTagDeskL3'), tone: 'info' })
    }
  }
  return tags
}

function ScopeSummary({ t, tf, rule, data, projects }) {
  const labels = [scopeTitle(t, tf, rule.match), ...buildScopeTags(t, tf, { match: rule.match }, data, projects).map(tag => tag.text)]
  return labels.join(' · ')
}

function DeskPreview({ app, data, projects, route, enabled, attention, exampleType }) {
  const { api, t, tf } = app
  const request = JSON.stringify({ action: 'preview', exampleType, rule: { enabled, attention, deskRoute: route } })
  const [preview, setPreview] = React.useState(null)
  const [retry, setRetry] = React.useState(0)
  const key = JSON.stringify([request, data.enabled, data.mode, data.policy?.allowPaseoCosDispatchL2,
    data.policy?.quietHours, data.bridges?.chiefOfStaff, Math.floor(Date.now() / 60000), retry])
  const invalid = route.allowCosDispatchL2 && (!route.allowedProjects.length || route.allowedProjects.includes('*'))
  React.useEffect(() => {
    if (invalid) return
    let active = true
    const timer = setTimeout(async () => {
      try {
        const result = await api('event-router/rules', JSON.parse(request))
        if (active) setPreview({ key, result })
      } catch {
        if (active) setPreview({ key, error: true })
      }
    }, 150)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [api, key, request, invalid])

  if (invalid) return h('div', { className: 'erp-hint' }, t('formDeskAllowedProjectsErr'))
  if (preview?.key !== key) return h('div', { className: 'erp-hint' }, t('loading'))
  if (!preview.result) return h('div', { className: 'erp-actions-row' },
    t('formDeskPreviewFailed'),
    h(Button, { size: 'sm', variant: 'outline', onClick: () => setRetry(n => n + 1) }, t('retry')))
  const result = preview.result
  const desk = data.desks?.find(item => item.id === route.deskId)
  const reasons = {
    disabled: 'formDeskDisabled',
    freeze: 'formDeskFrozen',
    unavailable: 'formDeskUnavailable',
    mode_quiet: 'formDeskQuiet',
    quiet_hours: 'formDeskNight',
  }
  const reason = reasons[result.reason || result.downgradeReason]
  const unresolved = route.allowedProjects.filter(ref => !projects.some(p => p.id === ref || p.key === ref))
  let outcome
  if (reason) outcome = t(reason)
  else if (result.effectiveDelivery === 'inbox') outcome = t('formDeskInbox')
  else if (desk?.paused) outcome = t('formDeskPaused')
  else if (!desk) outcome = t('formDeskMissing')
  else if (result.canMintL2 && unresolved.length === route.allowedProjects.length) outcome = t('formDeskUnverified')
  else if (result.canMintL2) outcome = tf('formDeskDispatch', {
    projects: route.allowedProjects.filter(ref => !unresolved.includes(ref)).map(ref => projectLabel(projects, ref)).join(', '),
  })
  else outcome = t('formDeskReport')
  return h('div', { className: 'erp-field', role: 'status' },
    h('span', { className: 'erp-label' }, t('formDeskPreview')),
    h('div', null, [exampleType && humanizeEventType(t, exampleType), desk?.name || route.deskId, outcome].filter(Boolean).join(' · ')),
    route.allowCosDispatchL2 && unresolved.length > 0
      ? h('div', { className: 'erp-hint' }, tf('formDeskUnknownProjects', { projects: unresolved.join(', ') })) : null,
    route.allowCosDispatchL2 && result.dispatchEnabled === false
      ? h('div', { className: 'erp-hint' }, t('formDeskL2GlobalOff')) : null,
    h('div', { className: 'erp-hint' }, t('formDeskRuntime')))
}

function RuleEditorModal({ rule, data, projects, app, onClose }) {
  const { t, tf, postRules, toast } = app
  const isEdit = Boolean(rule)
  const policy = data?.policy ?? {}
  const defaultDeskId = policy.defaultPaseoDeskId || 'default'
  const [initial] = React.useState(() => extractRuleForm(rule, defaultDeskId))
  const [form, setForm] = React.useState(initial)
  const [scopeOpen, setScopeOpen] = React.useState(() => Boolean(
    rule?.match?.stageCategories?.length
    || typeof rule?.match?.isDispatched === 'boolean'
    || rule?.match?.summaryContains
    || rule?.match?.triggers?.length
    || rule?.match?.triggerNames?.length
    || rule?.match?.projectSlugs?.length,
  ))
  const [deskOpen, setDeskOpen] = React.useState(() => Boolean(rule?.deskRoute))
  const [busy, setBusy] = React.useState(false)
  const [err, setErr] = React.useState('')

  const patch = changes => {
    setErr('')
    setForm(prev => ({ ...prev, ...changes }))
  }

  const availableEvents = form.sources.length
    ? form.sources.flatMap(source => EVENTS_BY_SOURCE[source] ?? [])
    : Object.values(EVENTS_BY_SOURCE).flat()

  const dispatchOptions = ['any', 'yes', 'no'].map(v => ({
    value: v,
    label: t(`disp_${v}`),
  }))

  const rawDesks = Array.isArray(data?.desks) && data.desks.length > 0
    ? data.desks
    : [{ id: 'default', name: 'default', isDefault: true }]
  const deskOptions = [
    ...rawDesks.map(d => ({ value: d.id, label: d.name && d.name !== d.id ? `${d.name} (${d.id})` : d.id })),
    ...(form.deskId && !rawDesks.some(d => d.id === form.deskId)
      ? [{ value: form.deskId, label: form.deskId }]
      : []),
  ]

  const dispatchLimitOptions = DISPATCH_LIMIT_PRESETS.map(n => ({
    value: String(n),
    label: tf('dispatchLimitFmt', { n }),
  }))

  const showPaseoFilters = !form.sources.length || form.sources.includes('paseo-hub')
    || form.types.some(type => type.startsWith('paseo.'))
    || Boolean(form.triggersText.trim() || form.projectSlugsText.trim())

  const match = matchPatch(form, isEdit ? initial : null)
  const matchChanged = Object.keys(match).length > 0
  const nextMatch = { ...rule?.match, ...match }
  const retained = readonlyScope(t, tf, nextMatch, data, projects)
  const deskRoute = deskRouteFromForm(form)
  const routeChanged = JSON.stringify(deskRoute) !== JSON.stringify(deskRouteFromForm(initial))
  const allowedProjects = deskRoute?.allowedProjects ?? []

  const submit = async () => {
    if (busy) return
    setErr('')
    if (routeChanged && deskRoute?.allowCosDispatchL2 && (!allowedProjects.length || allowedProjects.includes('*'))) {
      setErr(t('formDeskAllowedProjectsErr'))
      return
    }
    setBusy(true)
    try {
      const payload = isEdit
        ? {
            action: 'update',
            id: form.id,
            rule: {
              ...(form.title !== initial.title ? { title: form.title.trim() } : {}),
              ...(form.attention !== initial.attention ? { attention: form.attention } : {}),
              ...(matchChanged ? { match } : {}),
              ...(routeChanged ? { deskRoute } : {}),
            },
          }
        : {
            action: 'create',
            position: 'top',
            rule: {
              title: form.title.trim(),
              enabled: true,
              attention: form.attention,
              match,
              ...(deskRoute ? { deskRoute } : {}),
            },
          }
      await postRules(payload)
      toast('ok', t('ruleSaved'))
      onClose()
    } catch (error) {
      setErr(error?.message ?? String(error))
    } finally {
      setBusy(false)
    }
  }

  const onInputKeyDown = e => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing && e.keyCode !== 229) {
      e.preventDefault()
      void submit()
    }
  }

  return h(Modal, {
    open: true,
    onClose: () => { if (!busy) onClose() },
    title: isEdit ? t('editRule') : t('newRule'),
    closeLabel: t('cancel'),
    className: 'erp-modal',
    contentClassName: 'erp-modal-content',
    footer: h('div', { className: 'erp-modal-foot' },
      h(Button, { variant: 'outline', disabled: busy, 'data-modal-autofocus': true, onClick: onClose }, t('cancel')),
      h(Button, { variant: 'primary', disabled: busy, onClick: () => void submit() }, busy ? t('saving') : t('save'))),
  },
  h('div', { className: 'erp-form' },
    err ? h('div', { className: 'erp-err-box', role: 'alert' }, err) : null,
    h('div', { className: 'erp-field' },
      h('span', { className: 'erp-label' }, t('formWhenSource')),
      h(ScopeSelect, {
        values: form.sources,
        choices: SOURCES,
        anyLabel: t('src_all'),
        labelOf: source => humanizeSource(t, source),
        disabled: busy,
        ariaLabel: t('formWhenSource'),
        onChange: sources => {
          const resetDefault = !isEdit && form.types === initial.types && sources.length && !sources.includes('task-board')
          patch({ sources, ...(resetDefault ? { types: [] } : {}) })
        },
      })),
    h('div', { className: 'erp-field' },
      h('span', { className: 'erp-label' }, t('formWhenEvent')),
      h(ScopeSelect, {
        values: form.types,
        choices: availableEvents,
        anyLabel: t('ev_any'),
        labelOf: type => humanizeEventType(t, type),
        disabled: busy,
        ariaLabel: t('formWhenEvent'),
        onChange: types => patch({ types }),
      })),
    h('div', { className: 'erp-field' },
      h('span', { className: 'erp-label' }, t('formAction')),
      h(SegmentedTabs, {
        size: 'sm',
        label: t('formAction'),
        value: form.attention,
        onChange: attention => patch({ attention }),
        items: LEVEL_VALUES.map(v => ({ value: v, label: t(`lvl_${v}`) })),
      }),
      h('div', { className: 'erp-hint' }, t(`lvlDesc_${form.attention}`))),
    h('div', { className: 'erp-field' },
      h('label', { className: 'erp-label', htmlFor: 'erp-rule-title' }, t('formName')),
      h(Input, {
        id: 'erp-rule-title',
        value: form.title,
        disabled: busy,
        placeholder: t('formNamePh'),
        onChange: e => patch({ title: e.target.value }),
        onKeyDown: onInputKeyDown,
      })),
    h(DisclosureRow, {
      icon: h(IconSlidersTwoOutlineRegular, { size: 14 }),
      title: t('formScope'),
      open: scopeOpen,
      expandable: true,
      expandOnRowClick: true,
      keepContentWhenOpen: true,
      onToggle: () => setScopeOpen(v => !v),
    },
    scopeOpen ? h('div', { className: 'erp-disc-body' },
      showPaseoFilters ? h('div', { className: 'erp-two-col' },
        h('div', { className: 'erp-field' },
          h('label', { className: 'erp-label', htmlFor: 'erp-rule-triggers' }, t('formTriggers')),
          h(Input, {
            id: 'erp-rule-triggers',
            value: form.triggersText,
            disabled: busy,
            placeholder: t('formTriggersPh'),
            onChange: e => patch({ triggersText: e.target.value }),
            onKeyDown: onInputKeyDown,
          })),
        h('div', { className: 'erp-field' },
          h('label', { className: 'erp-label', htmlFor: 'erp-rule-pslugs' }, t('formProjectSlugs')),
          h(Input, {
            id: 'erp-rule-pslugs',
            value: form.projectSlugsText,
            disabled: busy,
            placeholder: t('formProjectSlugsPh'),
            onChange: e => patch({ projectSlugsText: e.target.value }),
            onKeyDown: onInputKeyDown,
          }))) : null,
      h('div', { className: 'erp-two-col' },
        h('div', { className: 'erp-field' },
          h('span', { className: 'erp-label' }, t('formStage')),
          h(ScopeSelect, {
            values: form.stageCategories,
            choices: ['unstarted', 'started', 'completed', 'cancelled'],
            anyLabel: t('stage_any'),
            labelOf: value => stageLabel(t, value),
            disabled: busy,
            ariaLabel: t('formStage'),
            onChange: stageCategories => patch({ stageCategories }),
          })),
        h('div', { className: 'erp-field' },
          h('span', { className: 'erp-label' }, t('formDispatch')),
          h(NativeSelect, {
            value: form.dispatched,
            options: dispatchOptions,
            disabled: busy,
            ariaLabel: t('formDispatch'),
            onChange: dispatched => patch({ dispatched }),
          }))),
      h('div', { className: 'erp-field' },
        h('label', { className: 'erp-label', htmlFor: 'erp-rule-kw' }, t('formKeyword')),
        h(Input, {
          id: 'erp-rule-kw',
          value: form.keyword,
          disabled: busy,
          placeholder: t('formKeywordPh'),
          onChange: e => patch({ keyword: e.target.value }),
          onKeyDown: onInputKeyDown,
        }))) : null),
    retained.length ? h('div', { className: 'erp-field' },
      h('span', { className: 'erp-label' }, t('formScopeReadonly')),
      h('div', { className: 'erp-hint' }, retained.join(' · '))) : null,
    h(DisclosureRow, {
      icon: h(IconSlidersTwoOutlineRegular, { size: 14 }),
      title: t('formDeskRoute'),
      open: deskOpen,
      expandable: true,
      expandOnRowClick: true,
      keepContentWhenOpen: true,
      onToggle: () => setDeskOpen(v => !v),
    },
    deskOpen ? h('div', { className: 'erp-disc-body' },
      h('label', { className: 'erp-switch-row' },
        h('span', { className: 'erp-label' }, t('formDeskRouteEnable')),
        h(Switch, {
          checked: form.deskRouteEnabled,
          disabled: busy,
          label: t('formDeskRouteEnable'),
          onChange: checked => patch({ deskRouteEnabled: checked }),
        })),
      h('div', { className: 'erp-hint' }, t('formDeskRouteHint')),
      form.deskRouteEnabled ? h(React.Fragment, null,
        h('div', { className: 'erp-field' },
          h('span', { className: 'erp-label' }, t('formDeskTarget')),
          h(NativeSelect, {
            value: form.deskId,
            options: deskOptions,
            disabled: busy,
            ariaLabel: t('formDeskTarget'),
            onChange: deskId => patch({ deskId }),
          })),
        h('div', { className: 'erp-field' },
          h('span', { className: 'erp-label' }, t('formDeskDelivery')),
          h(SegmentedTabs, {
            size: 'sm',
            label: t('formDeskDelivery'),
            value: form.deskDelivery,
            onChange: deskDelivery => patch({ deskDelivery }),
            items: ['wake_once', 'inbox'].map(v => ({ value: v, label: t(`deskDeliv_${v}`) })),
          })),
        h('div', { className: 'erp-divider' }),
        h('div', { className: 'erp-field' },
          h('span', { className: 'erp-label' }, t('formDeskPermission')),
          h(SegmentedTabs, {
            size: 'sm',
            label: t('formDeskPermission'),
            value: form.deskAllowL2 ? 'dispatch' : 'report',
            onChange: value => patch({ deskAllowL2: value === 'dispatch' }),
            items: [
              { value: 'report', label: t('scopeTagDeskL3') },
              { value: 'dispatch', label: t('formDeskL2') },
            ],
          }),
          h('div', { className: 'erp-hint' }, t('formDeskL2Hint'))),
        form.deskAllowL2 ? h(React.Fragment, null,
          h('div', { className: 'erp-field' },
            h('label', { className: 'erp-label', htmlFor: 'erp-desk-projects' }, t('formDeskAllowedProjects')),
            projects.length ? h(ScopeSelect, {
              values: allowedProjects,
              choices: projects.map(p => allowedProjects.includes(p.key) ? p.key : p.id),
              anyLabel: t('formDeskProjectsNone'),
              labelOf: ref => projectLabel(projects, ref),
              disabled: busy,
              ariaLabel: t('formDeskAllowedProjects'),
              onChange: refs => patch({ deskAllowedProjectsText: refs.join(', ') }),
            }) : null,
            h(Input, {
              id: 'erp-desk-projects',
              value: form.deskAllowedProjectsText,
              disabled: busy,
              placeholder: t('formDeskAllowedProjectsPh'),
              onChange: e => patch({ deskAllowedProjectsText: e.target.value }),
              onKeyDown: onInputKeyDown,
            })),
          h('div', { className: 'erp-field-row' },
            h('span', { className: 'erp-label' }, t('formDeskMaxDispatches')),
            h(NativeSelect, {
              value: String(form.deskMaxDispatches),
              options: dispatchLimitOptions,
              disabled: busy,
              ariaLabel: t('formDeskMaxDispatches'),
              onChange: v => patch({ deskMaxDispatches: Number(v) }),
            })),
          h('label', { className: 'erp-switch-row' },
            h('span', { className: 'erp-label' }, t('formDeskWorktree')),
            h(Switch, {
              checked: form.deskRequireWorktree,
              disabled: busy,
              label: t('formDeskWorktree'),
              onChange: checked => patch({ deskRequireWorktree: checked }),
            }))) : null) : null) : null),
    isEdit && matchChanged ? h('div', { className: 'erp-field' },
      h('span', { className: 'erp-label' }, t('formScopeBefore')),
      h('div', { className: 'erp-hint' }, h(ScopeSummary, { t, tf, rule, data, projects }))) : null,
    h('div', { className: 'erp-field' },
      h('span', { className: 'erp-label' }, t('formScopeAfter')),
      h('div', null, h(ScopeSummary, { t, tf, rule: { match: nextMatch }, data, projects }))),
    deskRoute ? h(DeskPreview, {
      app, data, projects, route: deskRoute, enabled: rule?.enabled !== false,
      attention: form.attention, exampleType: form.types.find(type => availableEvents.includes(type)),
    }) : h('div', { className: 'erp-hint' }, t('formDeskNone'))))
}

export function RulesTab({ data, app, newRuleNonce = 0, onConsumeNewRule, tabKeyHandlerRef }) {
  const { t, tf, api, postRules, postSnooze, toast } = app
  const [projects, setProjects] = React.useState([])
  React.useEffect(() => {
    let active = true
    void api('event-router/rules', { action: 'projects' }).then(result => {
      if (active && Array.isArray(result?.projects)) setProjects(result.projects)
    }).catch(() => {  })
    return () => { active = false }
  }, [api])
  const [editorState, setEditorState] = React.useState(null)
  const [deleteTarget, setDeleteTarget] = React.useState(null)
  const [busyId, setBusyId] = React.useState('')
  const [advOpen, setAdvOpen] = React.useState(false)
  const [advBusy, setAdvBusy] = React.useState(false)
  const coarse = useCoarsePointer()
  const searchPh = t(coarse ? 'filterRulesPhTouch' : 'filterRulesPh')
  const [query, setQuery] = React.useState('')
  const [focusIdx, setFocusIdx] = React.useState(-1)
  const listRef = React.useRef(null)

  React.useEffect(() => {
    if (newRuleNonce > 0) {
      onConsumeNewRule?.()
      setEditorState({ mode: 'create', rule: null })
    }
  }, [newRuleNonce, onConsumeNewRule])

  const policy = data?.policy ?? {}
  const [dedupeSec, setDedupeSec] = React.useState(policy.dedupeWindowSec ?? 60)
  const [maxHop, setMaxHop] = React.useState(policy.maxHop ?? 2)
  const [barkDelayMs, setBarkDelayMs] = React.useState(policy.barkDelayMs ?? 0)
  const [noticeBarkStrategy, setNoticeBarkStrategy] = React.useState(policy.noticeBarkStrategy || 'dsh_first')
  const [dshFirstBarkDelaySec, setDshFirstBarkDelaySec] = React.useState(policy.dshFirstBarkDelaySec ?? 20)
  const [quietEnabled, setQuietEnabled] = React.useState(policy.quietHours?.enabled === true)
  const [quietStart, setQuietStart] = React.useState(policy.quietHours?.start || '23:00')
  const [quietEnd, setQuietEnd] = React.useState(policy.quietHours?.end || '08:00')
  const [paseoL2Enabled, setPaseoL2Enabled] = React.useState(policy.allowPaseoCosDispatchL2 === true)
  const [defaultPaseoDeskId, setDefaultPaseoDeskId] = React.useState(policy.defaultPaseoDeskId || 'default')
  const encodeModelKey = m => (m?.provider && m?.model ? JSON.stringify({ provider: m.provider, model: m.model }) : '')
  const [triageModelKey, setTriageModelKey] = React.useState(() => encodeModelKey(policy.triageModel))

  React.useEffect(() => {
    setDedupeSec(policy.dedupeWindowSec ?? 60)
    setMaxHop(policy.maxHop ?? 2)
    setBarkDelayMs(policy.barkDelayMs ?? 0)
    setNoticeBarkStrategy(policy.noticeBarkStrategy || 'dsh_first')
    setDshFirstBarkDelaySec(policy.dshFirstBarkDelaySec ?? 20)
    setQuietEnabled(policy.quietHours?.enabled === true)
    setQuietStart(policy.quietHours?.start || '23:00')
    setQuietEnd(policy.quietHours?.end || '08:00')
    setPaseoL2Enabled(policy.allowPaseoCosDispatchL2 === true)
    setDefaultPaseoDeskId(policy.defaultPaseoDeskId || 'default')
    setTriageModelKey(encodeModelKey(policy.triageModel))
  }, [
    policy.dedupeWindowSec,
    policy.maxHop,
    policy.barkDelayMs,
    policy.noticeBarkStrategy,
    policy.dshFirstBarkDelaySec,
    policy.quietHours?.enabled,
    policy.quietHours?.start,
    policy.quietHours?.end,
    policy.allowPaseoCosDispatchL2,
    policy.defaultPaseoDeskId,
    policy.triageModel?.provider,
    policy.triageModel?.model,
  ])

  const rules = Array.isArray(data?.rules) ? data.rules : []
  const snoozes = Array.isArray(data?.snoozes) ? data.snoozes : []
  const needle = query.trim().toLowerCase()
  const visibleRules = React.useMemo(() => {
    if (!needle) return rules
    return rules.filter(rule => {
      const title = ruleTitle(t, tf, rule)
      const scopes = buildScopeTags(t, tf, rule, data, projects).map(s => s.text).join(' ')
      const hay = `${title} ${rule.id || ''} ${rule.attention || ''} ${scopes} ${rule.match?.summaryContains || ''}`.toLowerCase()
      return hay.includes(needle)
    })
  }, [rules, needle, t, tf, data, projects])

  React.useEffect(() => {
    setFocusIdx(prev => (visibleRules.length === 0 ? -1 : prev >= visibleRules.length ? visibleRules.length - 1 : prev))
  }, [visibleRules.length])

  React.useEffect(() => {
    if (focusIdx < 0) return
    listRef.current?.querySelector(`[data-erp-idx="${focusIdx}"]`)?.scrollIntoView?.({ block: 'nearest' })
  }, [focusIdx])

  React.useEffect(() => {
    if (!tabKeyHandlerRef) return undefined
    tabKeyHandlerRef.current = e => {
      const k = e.key.toLowerCase()
      if (k === 'escape') {
        if (query) { e.preventDefault(); setQuery(''); return }
        if (focusIdx >= 0) { e.preventDefault(); setFocusIdx(-1) }
        return
      }
      if (visibleRules.length === 0) return
      if (k === 'j' || k === 'arrowdown') {
        e.preventDefault()
        setFocusIdx(prev => (prev < 0 ? 0 : Math.min(visibleRules.length - 1, prev + 1)))
        return
      }
      if (k === 'k' || k === 'arrowup') {
        e.preventDefault()
        setFocusIdx(prev => (prev <= 0 ? 0 : prev - 1))
        return
      }
      if (k === 'enter' && focusIdx >= 0 && focusIdx < visibleRules.length) {
        if (e.target instanceof HTMLElement && e.target.closest('button, a, [role="switch"], [role="tab"], [role="button"], [role="menuitem"]')) return
        e.preventDefault()
        setEditorState({ mode: 'edit', rule: visibleRules[focusIdx] })
      }
    }
    return () => { if (tabKeyHandlerRef.current) tabKeyHandlerRef.current = null }
  }, [tabKeyHandlerRef, visibleRules, focusIdx, query])

  const advDirty = dedupeSec !== (policy.dedupeWindowSec ?? 60)
    || maxHop !== (policy.maxHop ?? 2)
    || barkDelayMs !== (policy.barkDelayMs ?? 0)
    || noticeBarkStrategy !== (policy.noticeBarkStrategy || 'dsh_first')
    || dshFirstBarkDelaySec !== (policy.dshFirstBarkDelaySec ?? 20)
    || quietEnabled !== (policy.quietHours?.enabled === true)
    || quietStart !== (policy.quietHours?.start || '23:00')
    || quietEnd !== (policy.quietHours?.end || '08:00')
    || paseoL2Enabled !== (policy.allowPaseoCosDispatchL2 === true)
    || defaultPaseoDeskId !== (policy.defaultPaseoDeskId || 'default')
    || triageModelKey !== encodeModelKey(policy.triageModel)

  const onToggleRule = async rule => {
    setBusyId(rule.id)
    try {
      await postRules({ action: 'toggle', id: rule.id, enabled: !rule.enabled })
      toast('ok', rule.enabled ? t('ruleToggledOff') : t('ruleToggledOn'))
    } catch (error) {
      toast('error', t('errPrefix') + (error?.message ?? String(error)))
    } finally {
      setBusyId('')
    }
  }

  const onDeleteRule = async () => {
    if (!deleteTarget) return
    setBusyId(deleteTarget.id)
    try {
      await postRules({ action: 'delete', id: deleteTarget.id })
      setDeleteTarget(null)
      toast('ok', t('ruleDeleted'))
    } catch (error) {
      toast('error', t('errPrefix') + (error?.message ?? String(error)))
    } finally {
      setBusyId('')
    }
  }

  const onEndSnooze = async snooze => {
    setBusyId(snooze.id)
    try {
      await postSnooze({ action: 'remove', id: snooze.id })
      toast('ok', t('snoozeEnded'))
    } catch (error) {
      toast('error', t('errPrefix') + (error?.message ?? String(error)))
    } finally {
      setBusyId('')
    }
  }

  const saveAdvanced = async () => {
    setAdvBusy(true)
    try {
      await postRules({
        action: 'update_policy',
        policy: {
          dedupeWindowSec: Number(dedupeSec),
          maxHop: Number(maxHop),
          barkDelayMs: Number(barkDelayMs),
          noticeBarkStrategy,
          dshFirstBarkDelaySec: Number(dshFirstBarkDelaySec),
          quietHours: {
            enabled: quietEnabled,
            start: quietStart,
            end: quietEnd,
          },
          allowPaseoCosDispatchL2: paseoL2Enabled,
          defaultPaseoDeskId,
          triageModel: triageModelKey ? JSON.parse(triageModelKey) : null,
        },
      })
      toast('ok', t('advSaved'))
    } catch (error) {
      toast('error', t('errPrefix') + (error?.message ?? String(error)))
    } finally {
      setAdvBusy(false)
    }
  }

  const dedupeOptions = [...new Set([...DEDUPE_PRESETS, dedupeSec])].toSorted((a, b) => a - b).map(sec => ({
    value: String(sec),
    label: sec >= 60 && sec % 60 === 0 ? tf('minFmt', { n: sec / 60 }) : tf('secFmt', { n: sec }),
  }))

  const hopOptions = [...new Set([...HOP_PRESETS, maxHop])].toSorted((a, b) => a - b).map(n => ({
    value: String(n),
    label: tf('hopFmt', { n }),
  }))

  const delayOptions = [...new Set([...DELAY_PRESETS, barkDelayMs])].toSorted((a, b) => a - b).map(ms => ({
    value: String(ms),
    label: ms === 0 ? t('delayOff') : tf('secFmt', { n: Math.round(ms / 1000) }),
  }))

  const noticeStrategyOptions = [
    { value: 'dsh_first', label: t('advNoticeStrategyDshFirst') },
    { value: 'always_both', label: t('advNoticeStrategyBoth') },
    { value: 'dsh_only', label: t('advNoticeStrategyDshOnly') },
  ]

  const dshFirstDelayOptions = [...new Set([15, 20, 30, 60, dshFirstBarkDelaySec])].toSorted((a, b) => a - b).map(sec => ({
    value: String(sec),
    label: tf('secFmt', { n: sec }),
  }))

  const hourSelectOptions = HOUR_OPTIONS.map(v => ({ value: v, label: v }))
  const rawDesks = Array.isArray(data?.desks) && data.desks.length > 0
    ? data.desks
    : [{ id: 'default', name: 'default', isDefault: true }]
  const defaultDeskOptions = [
    ...rawDesks.map(d => ({ value: d.id, label: d.name && d.name !== d.id ? `${d.name} (${d.id})` : d.id })),
    ...(defaultPaseoDeskId && !rawDesks.some(d => d.id === defaultPaseoDeskId)
      ? [{ value: defaultPaseoDeskId, label: defaultPaseoDeskId }]
      : []),
  ]
  const rawCatalogModels = Array.isArray(data?.availableModels) ? data.availableModels : []
  const triageModelOptions = [
    { value: '', label: t('advTriageModelOff') },
    ...rawCatalogModels.map(m => ({
      value: JSON.stringify({ provider: m.provider, model: m.model }),
      label: `${m.name || m.model} · ${m.provider}`,
    })),
    ...(triageModelKey && !rawCatalogModels.some(m => encodeModelKey(m) === triageModelKey)
      ? [{ value: triageModelKey, label: (() => { try { const p = JSON.parse(triageModelKey); return `${p.model} · ${p.provider}` } catch { return triageModelKey } })() }]
      : []),
  ]

  return h('div', { className: 'erp-stack' },
    snoozes.length > 0 ? h('section', { className: 'erp-card erp-snooze-card' },
      h('div', { className: 'erp-card-head' },
        h('div', { className: 'erp-titlerow' },
          h(IconClockOutlineRegular, { size: 15 }),
          h('h2', { className: 'erp-card-title' }, t('snoozesTitle')),
          h(Tag, { tone: 'warning' }, String(snoozes.length)))),
      h('div', { className: 'erp-list' }, snoozes.map(item => h('div', { key: item.id, className: 'erp-snooze-row' },
        h('div', { className: 'erp-snooze-main' },
          h('span', { className: 'erp-snooze-name', title: humanizeSnoozeTarget(t, item) }, humanizeSnoozeTarget(t, item)),
          h('span', { className: 'erp-snooze-meta' }, [
            tf('snoozeRemaining', { time: formatRemaining(t, tf, item.expiresAt) }),
            item.reason || '',
          ].filter(Boolean).join(' · '))),
        h(Button, {
          variant: 'outline',
          size: 'sm',
          disabled: busyId === item.id,
          onClick: () => void onEndSnooze(item),
        }, t('snoozeUnsnooze')))))) : null,

    h('section', { className: 'erp-card' },
      h('div', { className: 'erp-card-head' },
        h('div', { className: 'erp-titlerow' },
          h('h2', { className: 'erp-card-title' }, t('tab_rules')),
          rules.length > 0 ? h(Tag, { tone: 'neutral' }, String(rules.length)) : null),
        h('div', { className: 'erp-filter-right' },
          rules.length > 0 ? h(Input, {
            type: 'search',
            className: 'erp-search-in',
            icon: h(IconSearchOutlineRegular, { size: 14 }),
            value: query,
            placeholder: searchPh,
            'aria-label': searchPh,
            onChange: e => { setQuery(e.target.value); setFocusIdx(-1) },
            onKeyDown: e => {
              if (e.nativeEvent?.isComposing || e.isComposing || e.keyCode === 229) return
              if (e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
                if (query) setQuery('')
                else e.currentTarget.blur()
              }
            },
          }) : null,
          h(Button, {
            variant: 'primary',
            size: 'sm',
            icon: h(IconPlusOutlineRegular, { size: 14 }),
            onClick: () => setEditorState({ mode: 'create', rule: null }),
          }, t('newRule')))),
      visibleRules.length === 0
        ? h('div', { className: 'erp-empty' },
          h('p', { className: 'erp-empty-title' }, t(rules.length > 0 ? 'noRulesFiltered' : 'noRules')),
          rules.length === 0 ? h('p', { className: 'erp-empty-hint' }, t('noRulesHint')) : null)
        : h('div', { className: 'erp-list', ref: listRef }, visibleRules.map((rule, idx) => {
            const title = ruleTitle(t, tf, rule)
            const scopes = buildScopeTags(t, tf, rule, data, projects)
            const isBusy = busyId === rule.id
            return h('div', {
              key: rule.id,
              'data-erp-idx': idx,
              className: `erp-rule-row${rule.enabled ? '' : ' is-off'}${focusIdx === idx ? ' is-focus' : ''}`,
              onClick: () => setFocusIdx(idx),
            },
              h('div', {
                className: 'erp-rule-toggle',
                onClick: e => {
                  if (isBusy) return
                  if (e.target instanceof HTMLElement && e.target.closest('[role="switch"]')) return
                  e.stopPropagation()
                  void onToggleRule(rule)
                },
              },
              h(Switch, {
                checked: rule.enabled !== false,
                disabled: isBusy,
                label: tf('ruleEnabledToggle', { title }),
                onChange: () => void onToggleRule(rule),
              })),
              h('div', { className: 'erp-rule-main' },
                h('div', { className: 'erp-rule-top' },
                  h('span', { className: 'erp-rule-title', title }, title),
                  h(Tag, { tone: LEVEL_TONE[rule.attention] ?? 'neutral' }, t(`lvl_${rule.attention}`))),
                h('div', { className: 'erp-rule-bot' },
                  h('div', { className: 'erp-rule-meta' },
                    h('span', { className: 'erp-hits' }, tf('ruleHits', { n: rule.hitCount ?? 0 })),
                    scopes.map(tag => h(Tag, { key: tag.text, tone: tag.tone, className: 'erp-scope-tag' }, tag.text))),
                  h('div', { className: 'erp-rule-ops' },
                  h(Button, {
                    variant: 'ghost',
                    size: 'sm',
                    icon: h(IconEditOutlineRegular, { size: 13 }),
                    disabled: isBusy,
                    'aria-label': t('editRule'),
                    onClick: () => setEditorState({ mode: 'edit', rule }),
                  }, t('editRule')),
                  h(Button, {
                    variant: 'ghost',
                    size: 'sm',
                    icon: h(IconTrashOutlineRegular, { size: 13 }),
                    disabled: isBusy,
                    'aria-label': t('deleteRule'),
                    onClick: () => setDeleteTarget(rule),
                  })))))
          }))),

    h('section', { className: 'erp-card' },
      h(DisclosureRow, {
        icon: h(IconSlidersTwoOutlineRegular, { size: 14 }),
        title: t('advTitle'),
        open: advOpen,
        expandable: true,
        expandOnRowClick: true,
        keepContentWhenOpen: true,
        onToggle: () => setAdvOpen(v => !v),
      },
      advOpen ? h('div', { className: 'erp-disc-body' },
        h('p', { className: 'erp-hint', style: { margin: 0 } }, t('advDesc')),
        h('div', { className: 'erp-field-row' },
          h('span', { className: 'erp-label' }, t('advDedupe')),
          h(NativeSelect, {
            value: String(dedupeSec),
            options: dedupeOptions,
            disabled: advBusy,
            ariaLabel: t('advDedupe'),
            onChange: v => setDedupeSec(Number(v)),
          })),
        h('div', { className: 'erp-field-row' },
          h('span', { className: 'erp-label' }, t('advHop')),
          h(NativeSelect, {
            value: String(maxHop),
            options: hopOptions,
            disabled: advBusy,
            ariaLabel: t('advHop'),
            onChange: v => setMaxHop(Number(v)),
          })),
        h('div', { className: 'erp-field-row' },
          h('span', { className: 'erp-label' }, t('advDelay')),
          h(NativeSelect, {
            value: String(barkDelayMs),
            options: delayOptions,
            disabled: advBusy,
            ariaLabel: t('advDelay'),
            onChange: v => setBarkDelayMs(Number(v)),
          })),
        h('div', { className: 'erp-field-row' },
          h('span', { className: 'erp-label' }, t('advNoticeStrategy')),
          h(NativeSelect, {
            value: noticeBarkStrategy,
            options: noticeStrategyOptions,
            disabled: advBusy,
            ariaLabel: t('advNoticeStrategy'),
            onChange: setNoticeBarkStrategy,
          })),
        noticeBarkStrategy === 'dsh_first' ? h('div', { className: 'erp-field-row' },
          h('span', { className: 'erp-label' }, t('advDshFirstDelay')),
          h(NativeSelect, {
            value: String(dshFirstBarkDelaySec),
            options: dshFirstDelayOptions,
            disabled: advBusy,
            ariaLabel: t('advDshFirstDelay'),
            onChange: v => setDshFirstBarkDelaySec(Number(v)),
          })) : null,
        h('div', { className: 'erp-divider' }),
        h('label', { className: 'erp-switch-row' },
          h('span', { className: 'erp-label' }, t('advQuietHours')),
          h(Switch, {
            checked: quietEnabled,
            disabled: advBusy,
            label: t('advQuietHours'),
            onChange: setQuietEnabled,
          })),
        h('div', { className: 'erp-hint' }, t('advQuietHoursHint')),
        quietEnabled ? h('div', { className: 'erp-two-col' },
          h('div', { className: 'erp-field' },
            h('span', { className: 'erp-label' }, t('advQuietStart')),
            h(NativeSelect, {
              value: quietStart,
              options: hourSelectOptions,
              disabled: advBusy,
              ariaLabel: t('advQuietStart'),
              onChange: setQuietStart,
            })),
          h('div', { className: 'erp-field' },
            h('span', { className: 'erp-label' }, t('advQuietEnd')),
            h(NativeSelect, {
              value: quietEnd,
              options: hourSelectOptions,
              disabled: advBusy,
              ariaLabel: t('advQuietEnd'),
              onChange: setQuietEnd,
            }))) : null,
        h('div', { className: 'erp-divider' }),
        h('label', { className: 'erp-switch-row' },
          h('span', { className: 'erp-label' }, t('advPaseoL2')),
          h(Switch, {
            checked: paseoL2Enabled,
            disabled: advBusy,
            label: t('advPaseoL2'),
            onChange: setPaseoL2Enabled,
          })),
        h('div', { className: 'erp-hint' }, t('advPaseoL2Hint')),
        h('div', { className: 'erp-field-row' },
          h('span', { className: 'erp-label' }, t('advDefaultPaseoDesk')),
          h(NativeSelect, {
            value: defaultPaseoDeskId,
            options: defaultDeskOptions,
            disabled: advBusy,
            ariaLabel: t('advDefaultPaseoDesk'),
            onChange: setDefaultPaseoDeskId,
          })),
        h('div', { className: 'erp-divider' }),
        h('div', { className: 'erp-field-row' },
          h('span', { className: 'erp-label' }, t('advTriageModel')),
          h(NativeSelect, {
            value: triageModelKey,
            options: triageModelOptions,
            disabled: advBusy,
            ariaLabel: t('advTriageModel'),
            onChange: setTriageModelKey,
          })),
        h('div', { className: 'erp-hint' }, t('advTriageModelHint')),
        h('div', { className: 'erp-actions-row' },
          h(Button, {
            variant: 'primary',
            size: 'sm',
            disabled: advBusy || !advDirty,
            onClick: () => void saveAdvanced(),
          }, advBusy ? t('saving') : t('save')))) : null)),

    editorState ? h(RuleEditorModal, {
      rule: editorState.rule,
      data,
      projects,
      app,
      onClose: () => setEditorState(null),
    }) : null,

    h(ConfirmDialog, {
      open: deleteTarget !== null,
      title: t('deleteRuleTitle'),
      description: deleteTarget ? tf('deleteRuleDesc', { title: ruleTitle(t, tf, deleteTarget) }) : '',
      confirmLabel: t('deleteConfirm'),
      cancelLabel: t('cancel'),
      danger: true,
      busy: Boolean(deleteTarget && busyId === deleteTarget.id),
      onClose: () => setDeleteTarget(null),
      onConfirm: () => void onDeleteRule(),
    }))
}
