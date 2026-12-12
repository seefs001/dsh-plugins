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
  DELAY_PRESETS,
  DISPATCH_LIMIT_PRESETS,
  EVENT_TO_SOURCE,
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

function extractRuleForm(rule, defaultDeskId = 'default') {
  if (!rule) {
    return {
      id: null,
      title: '',
      source: 'task-board',
      eventType: 'board.session.needs_attention',
      attention: 'digest',
      stageCategory: 'any',
      dispatched: 'any',
      keyword: '',
      triggersText: '',
      projectSlugsText: '',
      extraTypes: [],
      deskRouteEnabled: false,
      deskId: defaultDeskId || 'default',
      deskDelivery: 'wake_once',
      deskAllowL2: false,
      deskAllowedProjectsText: '',
      deskMaxDispatches: 1,
      deskRequireWorktree: true,
    }
  }
  const m = rule.match ?? {}
  const types = Array.isArray(m.types) ? m.types : []
  const firstType = types[0] || 'any'
  const firstSource = Array.isArray(m.sources) && m.sources.length > 0
    ? m.sources[0]
    : (firstType !== 'any' && EVENT_TO_SOURCE[firstType] ? EVENT_TO_SOURCE[firstType] : 'all')
  const stageCategory = Array.isArray(m.stageCategories) && m.stageCategories.length > 0 ? m.stageCategories[0] : 'any'
  const dispatched = m.isDispatched === true ? 'yes' : (m.isDispatched === false ? 'no' : 'any')
  const triggers = Array.isArray(m.triggers) ? m.triggers : (Array.isArray(m.triggerNames) ? m.triggerNames : [])
  const projectSlugs = Array.isArray(m.projectSlugs) ? m.projectSlugs : []
  const dr = rule.deskRoute && typeof rule.deskRoute === 'object' ? rule.deskRoute : null
  return {
    id: rule.id,
    title: typeof rule.title === 'string' ? rule.title : '',
    source: firstSource,
    eventType: firstType,
    attention: LEVEL_VALUES.includes(rule.attention) ? rule.attention : 'digest',
    stageCategory,
    dispatched,
    keyword: typeof m.summaryContains === 'string' ? m.summaryContains : '',
    triggersText: triggers.join(', '),
    projectSlugsText: projectSlugs.join(', '),
    extraTypes: types.slice(1),
    deskRouteEnabled: Boolean(dr),
    deskId: dr?.deskId || defaultDeskId || 'default',
    deskDelivery: dr?.delivery === 'inbox' ? 'inbox' : 'wake_once',
    deskAllowL2: dr?.allowCosDispatchL2 === true,
    deskAllowedProjectsText: Array.isArray(dr?.allowedProjects) ? dr.allowedProjects.join(', ') : '',
    deskMaxDispatches: typeof dr?.maxDispatchesPerTurn === 'number' ? dr.maxDispatchesPerTurn : 1,
    deskRequireWorktree: dr ? dr.requireWorktree !== false : true,
  }
}

function buildScopeTags(t, tf, rule, policy = {}) {
  const m = rule?.match ?? {}
  const tags = []
  if (Array.isArray(m.stageCategories) && m.stageCategories.length > 0) {
    const labels = m.stageCategories.map(s => t(`stage_${s}`)).join(' / ')
    tags.push({ text: tf('scopeTagStage', { val: labels }), tone: 'quiet' })
  }
  if (m.isDispatched === true) tags.push({ text: t('scopeTagDispatched'), tone: 'quiet' })
  if (m.isDispatched === false) tags.push({ text: t('scopeTagNonDispatched'), tone: 'quiet' })
  if (Array.isArray(m.projectIds) && m.projectIds.length > 0) {
    tags.push({ text: tf('scopeTagProject', { val: m.projectIds.join(', ') }), tone: 'quiet' })
  }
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
      text: tf('scopeTagDeskRoute', { desk: dr.deskId || 'default', delivery: delivLabel }),
      tone: 'neutral',
    })
    const projectsCount = Array.isArray(dr.allowedProjects) ? dr.allowedProjects.length : 0
    if (dr.allowCosDispatchL2 === true && projectsCount > 0) {
      if (policy?.allowPaseoCosDispatchL2 === true) {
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

function RuleEditorModal({ rule, data, app, onClose }) {
  const { t, tf, postRules, toast } = app
  const isEdit = Boolean(rule)
  const policy = data?.policy ?? {}
  const defaultDeskId = policy.defaultPaseoDeskId || 'default'
  const [form, setForm] = React.useState(() => extractRuleForm(rule, defaultDeskId))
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

  const sourceOptions = [
    { value: 'all', label: t('src_all') },
    ...SOURCES.map(src => ({ value: src, label: humanizeSource(t, src) })),
  ]

  const availableEvents = form.source === 'all'
    ? Object.values(EVENTS_BY_SOURCE).flat()
    : (EVENTS_BY_SOURCE[form.source] ?? [])

  const eventOptions = [
    { value: 'any', label: t('ev_any') },
    ...availableEvents.map(ev => ({ value: ev, label: humanizeEventType(t, ev) })),
    ...(form.eventType !== 'any' && !availableEvents.includes(form.eventType)
      ? [{ value: form.eventType, label: humanizeEventType(t, form.eventType) }]
      : []),
  ]

  const stageOptions = ['any', 'unstarted', 'started', 'completed', 'cancelled'].map(v => ({
    value: v,
    label: t(`stage_${v}`),
  }))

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

  const showPaseoFilters = form.source === 'paseo-hub'
    || form.source === 'all'
    || form.eventType.startsWith('paseo.')
    || Boolean(form.triggersText.trim())
    || Boolean(form.projectSlugsText.trim())

  const onSourceChange = nextSource => {
    const nextEvents = nextSource === 'all'
      ? Object.values(EVENTS_BY_SOURCE).flat()
      : (EVENTS_BY_SOURCE[nextSource] ?? [])
    const keepEvent = form.eventType === 'any' || nextEvents.includes(form.eventType)
    patch({
      source: nextSource,
      eventType: keepEvent ? form.eventType : (nextEvents[0] ?? 'any'),
      extraTypes: [],
    })
  }

  const submit = async () => {
    if (busy) return
    setErr('')
    const allowedProjects = splitCsv(form.deskAllowedProjectsText)
    if (form.deskRouteEnabled && form.deskAllowL2) {
      if (allowedProjects.length === 0 || allowedProjects.includes('*')) {
        setErr(t('formDeskAllowedProjectsErr'))
        return
      }
    }
    setBusy(true)
    try {
      const match = {}
      if (form.source !== 'all') match.sources = [form.source]
      if (form.eventType !== 'any') match.types = [form.eventType, ...form.extraTypes]
      if (form.stageCategory !== 'any') match.stageCategories = [form.stageCategory]
      if (form.dispatched === 'yes') match.isDispatched = true
      if (form.dispatched === 'no') match.isDispatched = false
      if (form.keyword.trim()) match.summaryContains = form.keyword.trim()
      const triggers = splitCsv(form.triggersText)
      if (triggers.length > 0) match.triggers = triggers
      const projectSlugs = splitCsv(form.projectSlugsText)
      if (projectSlugs.length > 0) match.projectSlugs = projectSlugs
      const deskRoute = form.deskRouteEnabled
        ? {
            deskId: form.deskId || 'default',
            delivery: form.deskDelivery === 'inbox' ? 'inbox' : 'wake_once',
            allowCosDispatchL2: form.deskAllowL2 === true,
            allowedProjects: form.deskAllowL2 ? allowedProjects : [],
            maxDispatchesPerTurn: form.deskMaxDispatches,
            requireWorktree: form.deskRequireWorktree !== false,
          }
        : null
      const payload = isEdit
        ? {
            action: 'update',
            id: form.id,
            rule: {
              title: form.title.trim(),
              attention: form.attention,
              match,
              deskRoute,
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
      h(NativeSelect, {
        value: form.source,
        options: sourceOptions,
        disabled: busy,
        ariaLabel: t('formWhenSource'),
        onChange: onSourceChange,
      })),
    h('div', { className: 'erp-field' },
      h('span', { className: 'erp-label' }, t('formWhenEvent')),
      h(NativeSelect, {
        value: form.eventType,
        options: eventOptions,
        disabled: busy,
        ariaLabel: t('formWhenEvent'),
        onChange: eventType => patch({ eventType, extraTypes: [] }),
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
          h(NativeSelect, {
            value: form.stageCategory,
            options: stageOptions,
            disabled: busy,
            ariaLabel: t('formStage'),
            onChange: stageCategory => patch({ stageCategory }),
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
        h('label', { className: 'erp-switch-row' },
          h('span', { className: 'erp-label' }, t('formDeskL2')),
          h(Switch, {
            checked: form.deskAllowL2,
            disabled: busy,
            label: t('formDeskL2'),
            onChange: checked => patch({ deskAllowL2: checked }),
          })),
        h('div', { className: 'erp-hint' }, t('formDeskL2Hint')),
        form.deskAllowL2 && policy.allowPaseoCosDispatchL2 !== true
          ? h('div', { className: 'erp-hint' }, t('formDeskL2GlobalOff'))
          : null,
        form.deskAllowL2 ? h(React.Fragment, null,
          h('div', { className: 'erp-field' },
            h('label', { className: 'erp-label', htmlFor: 'erp-desk-projects' }, t('formDeskAllowedProjects')),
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
            }))) : null) : null) : null)))
}

export function RulesTab({ data, app, newRuleNonce = 0, onConsumeNewRule, tabKeyHandlerRef }) {
  const { t, tf, postRules, postSnooze, toast } = app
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
  const [quietEnabled, setQuietEnabled] = React.useState(policy.quietHours?.enabled === true)
  const [quietStart, setQuietStart] = React.useState(policy.quietHours?.start || '23:00')
  const [quietEnd, setQuietEnd] = React.useState(policy.quietHours?.end || '08:00')
  const [paseoL2Enabled, setPaseoL2Enabled] = React.useState(policy.allowPaseoCosDispatchL2 === true)
  const [defaultPaseoDeskId, setDefaultPaseoDeskId] = React.useState(policy.defaultPaseoDeskId || 'default')

  React.useEffect(() => {
    setDedupeSec(policy.dedupeWindowSec ?? 60)
    setMaxHop(policy.maxHop ?? 2)
    setBarkDelayMs(policy.barkDelayMs ?? 0)
    setQuietEnabled(policy.quietHours?.enabled === true)
    setQuietStart(policy.quietHours?.start || '23:00')
    setQuietEnd(policy.quietHours?.end || '08:00')
    setPaseoL2Enabled(policy.allowPaseoCosDispatchL2 === true)
    setDefaultPaseoDeskId(policy.defaultPaseoDeskId || 'default')
  }, [
    policy.dedupeWindowSec,
    policy.maxHop,
    policy.barkDelayMs,
    policy.quietHours?.enabled,
    policy.quietHours?.start,
    policy.quietHours?.end,
    policy.allowPaseoCosDispatchL2,
    policy.defaultPaseoDeskId,
  ])

  const rules = Array.isArray(data?.rules) ? data.rules : []
  const snoozes = Array.isArray(data?.snoozes) ? data.snoozes : []
  const needle = query.trim().toLowerCase()
  const visibleRules = React.useMemo(() => {
    if (!needle) return rules
    return rules.filter(rule => {
      const title = humanizeRuleTitle(t, tf, rule)
      const scopes = buildScopeTags(t, tf, rule, policy).map(s => s.text).join(' ')
      const hay = `${title} ${rule.id || ''} ${rule.attention || ''} ${scopes} ${rule.match?.summaryContains || ''}`.toLowerCase()
      return hay.includes(needle)
    })
  }, [rules, needle, t, tf, policy])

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
        if (e.target instanceof HTMLElement && e.target.closest('button, a, [role="switch"], [role="tab"]')) return
        e.preventDefault()
        setEditorState({ mode: 'edit', rule: visibleRules[focusIdx] })
      }
    }
    return () => { if (tabKeyHandlerRef.current) tabKeyHandlerRef.current = null }
  }, [tabKeyHandlerRef, visibleRules, focusIdx, query])

  const advDirty = dedupeSec !== (policy.dedupeWindowSec ?? 60)
    || maxHop !== (policy.maxHop ?? 2)
    || barkDelayMs !== (policy.barkDelayMs ?? 0)
    || quietEnabled !== (policy.quietHours?.enabled === true)
    || quietStart !== (policy.quietHours?.start || '23:00')
    || quietEnd !== (policy.quietHours?.end || '08:00')
    || paseoL2Enabled !== (policy.allowPaseoCosDispatchL2 === true)
    || defaultPaseoDeskId !== (policy.defaultPaseoDeskId || 'default')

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
          quietHours: {
            enabled: quietEnabled,
            start: quietStart,
            end: quietEnd,
          },
          allowPaseoCosDispatchL2: paseoL2Enabled,
          defaultPaseoDeskId,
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

  return h('div', { className: 'erp-stack' },
    snoozes.length > 0 ? h('section', { className: 'erp-card erp-snooze-card' },
      h('div', { className: 'erp-card-head' },
        h('div', { className: 'erp-titlerow' },
          h(IconClockOutlineRegular, { size: 15 }),
          h('h2', { className: 'erp-card-title' }, t('snoozesTitle')),
          h(Tag, { tone: 'warning' }, String(snoozes.length)))),
      h('div', { className: 'erp-list' }, snoozes.map(item => h('div', { key: item.id, className: 'erp-snooze-row' },
        h('div', { className: 'erp-snooze-main' },
          h('span', { className: 'erp-snooze-name' }, humanizeSnoozeTarget(t, item)),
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
          h(Tag, { tone: 'neutral' }, String(rules.length))),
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
            const title = humanizeRuleTitle(t, tf, rule)
            const scopes = buildScopeTags(t, tf, rule, policy)
            const isBusy = busyId === rule.id
            return h('div', {
              key: rule.id,
              'data-erp-idx': idx,
              className: `erp-rule-row${rule.enabled ? '' : ' is-off'}${focusIdx === idx ? ' is-focus' : ''}`,
              onClick: () => setFocusIdx(idx),
            },
              h('div', { className: 'erp-rule-top' },
                h('span', { className: 'erp-rule-title', title }, title),
                h(Tag, { tone: LEVEL_TONE[rule.attention] ?? 'neutral' }, t(`lvl_${rule.attention}`))),
              h('div', { className: 'erp-rule-bot' },
                h('div', { className: 'erp-rule-meta' },
                  h(Switch, {
                    checked: rule.enabled !== false,
                    disabled: isBusy,
                    label: tf('ruleEnabledToggle', { title }),
                    onChange: () => void onToggleRule(rule),
                  }),
                  h('span', { className: 'erp-hits' }, tf('ruleHits', { n: rule.hitCount ?? 0 })),
                  scopes.map(tag => h(Tag, { key: tag.text, tone: tag.tone }, tag.text))),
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
                  }))))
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
      app,
      onClose: () => setEditorState(null),
    }) : null,

    h(ConfirmDialog, {
      open: deleteTarget !== null,
      title: t('deleteRuleTitle'),
      description: deleteTarget ? tf('deleteRuleDesc', { title: humanizeRuleTitle(t, tf, deleteTarget) }) : '',
      confirmLabel: t('deleteConfirm'),
      cancelLabel: t('cancel'),
      danger: true,
      busy: Boolean(deleteTarget && busyId === deleteTarget.id),
      onClose: () => setDeleteTarget(null),
      onConfirm: () => void onDeleteRule(),
    }))
}
