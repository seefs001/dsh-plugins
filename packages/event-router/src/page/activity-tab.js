import React from 'react'
import {
  Button,
  DisclosureRow,
  IconClockOutlineRegular,
  IconRefreshOutlineRegular,
  IconRightUpOutlineRegular,
  IconSearchOutlineRegular,
  IconSlidersTwoOutlineRegular,
  Input,
  SegmentedTabs,
  Tag,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  formatRelTime,
  humanizeEventType,
  humanizeSource,
  LEVEL_DOT_CLASS,
  LEVEL_TONE,
  LEVEL_VALUES,
  NativeSelect,
  SOURCES,
  useCoarsePointer,
} from './primitives.js'

const h = React.createElement

function formatDeliverySummary(delivery) {
  if (!delivery) return ''
  const parts = [delivery.status]
  if (delivery.httpStatus) parts.push(`HTTP ${delivery.httpStatus}`)
  if (typeof delivery.latencyMs === 'number') parts.push(`${delivery.latencyMs}ms`)
  if (delivery.attempt > 1) parts.push(`#${delivery.attempt}`)
  if (delivery.targetHost) parts.push(delivery.targetHost)
  if (delivery.error) parts.push(delivery.error)
  return parts.join(' · ')
}

function EventRow({ ev, app, busyKey, onQuickRule, onSnooze2h, idx, focused, onFocus, detailOpen, onToggleDetail }) {
  const { t, tf, openEntity } = app
  const dotCls = LEVEL_DOT_CLASS[ev.attention] || 'is-silent'
  const ref = ev.entityRef ?? {}
  const entityLink = ref.kind === 'task' && (ref.id || ref.identifier)
    ? { label: t('actViewTask'), action: () => openEntity('task', ref) }
    : ref.kind === 'memorial' && ref.id
      ? { label: t('actViewMemorial'), action: () => openEntity('memorial', ref) }
      : ref.kind === 'run'
        ? { label: t('actViewRun'), action: () => openEntity('run', ref) }
        : ref.sessionId && app.canOpenSession()
          ? { label: t('actOpenChat'), action: () => openEntity('session', ref) }
          : null
  const showSessionLink = Boolean(ref.sessionId && app.canOpenSession() && entityLink && ref.kind !== 'session')
  const isBusy = busyKey === ev.eventId

  return h('div', {
    className: `erp-ev-row${focused ? ' is-focus' : ''}`,
    'data-erp-idx': idx,
    onClick: onFocus,
  },
    h('span', { className: `erp-dot ${dotCls}`, 'aria-hidden': true }),
    h('div', { className: 'erp-ev-main' },
      h('div', { className: 'erp-ev-head' },
        h('span', { className: 'erp-ev-summary' }, ev.summary || humanizeEventType(t, ev.type)),
        h('span', { className: 'erp-ev-time' }, formatRelTime(t, tf, ev.ts))),
      h('div', { className: 'erp-ev-tags' },
        h(Tag, { tone: LEVEL_TONE[ev.attention] ?? 'quiet' }, t(`lvl_${ev.attention}`)),
        h(Tag, { tone: 'neutral' }, humanizeSource(t, ev.source)),
        h(Tag, { tone: 'quiet' }, humanizeEventType(t, ev.type)),
        ev.snoozedBy ? h(Tag, { tone: 'warning' }, t('snoozedBadge')) : null,
        ev.barkNotified ? h(Tag, { tone: 'success' }, t('barkSent')) : null,
        ev.deskRoute?.queued
          ? h(Tag, { tone: ev.deskRoute.grantIssued ? 'warning' : 'info' },
            tf('deskRoutedBadge', { desk: ev.deskRoute.deskId || 'default', tier: ev.deskRoute.grantMode || 'L3' }))
          : null,
        ev.delivery
          ? h(Tag, { tone: ev.delivery.status === 'ok' ? 'success' : 'danger' },
            t(ev.delivery.status === 'ok' ? 'delivOk' : 'delivErr'))
          : (ev.webhookQueued ? h(Tag, { tone: 'neutral' }, t('delivQueued')) : null)),
      h('div', { className: 'erp-ev-actions' },
        ev.attention !== 'digest' ? h(Button, {
          variant: 'outline',
          size: 'sm',
          disabled: isBusy,
          onClick: () => void onQuickRule(ev, 'digest'),
        }, t('actToDigest')) : null,
        ev.attention !== 'silent' ? h(Button, {
          variant: 'outline',
          size: 'sm',
          disabled: isBusy,
          onClick: () => void onQuickRule(ev, 'silent'),
        }, t('actToSilent')) : null,
        h(Button, {
          variant: 'outline',
          size: 'sm',
          icon: h(IconClockOutlineRegular, { size: 13 }),
          disabled: isBusy,
          onClick: () => void onSnooze2h(ev),
        }, t('actSnooze2h')),
        entityLink ? h(Button, {
          variant: 'ghost',
          size: 'sm',
          icon: h(IconRightUpOutlineRegular, { size: 13 }),
          onClick: entityLink.action,
        }, entityLink.label) : null,
        showSessionLink ? h(Button, {
          variant: 'ghost',
          size: 'sm',
          icon: h(IconRightUpOutlineRegular, { size: 13 }),
          onClick: () => openEntity('session', ref),
        }, t('actOpenChat')) : null),
      h(DisclosureRow, {
        icon: h(IconSlidersTwoOutlineRegular, { size: 13 }),
        title: t('detailsToggle'),
        open: detailOpen,
        expandable: true,
        expandOnRowClick: true,
        keepContentWhenOpen: true,
        onToggle: onToggleDetail,
      },
      detailOpen ? h('div', { className: 'erp-ev-detail' },
        h('span', { className: 'erp-dk' }, t('detEventId')),
        h('span', { className: 'erp-dv' }, ev.eventId || t('detNone')),
        h('span', { className: 'erp-dk' }, t('detType')),
        h('span', { className: 'erp-dv' }, ev.type || t('detNone')),
        h('span', { className: 'erp-dk' }, t('detRule')),
        h('span', { className: 'erp-dv' }, ev.matchedRuleId || t('detNone')),
        h('span', { className: 'erp-dk' }, t('detReason')),
        h('span', { className: 'erp-dv' }, ev.guardReason || t('detNone')),
        h('span', { className: 'erp-dk' }, t('detCausation')),
        h('span', { className: 'erp-dv' }, ev.causationId || t('detNone')),
        h('span', { className: 'erp-dk' }, t('detCorrelation')),
        h('span', { className: 'erp-dv' }, ev.correlationId || t('detNone')),
        h('span', { className: 'erp-dk' }, t('detHop')),
        h('span', { className: 'erp-dv' }, String(ev.hop ?? 0)),
        h('span', { className: 'erp-dk' }, t('detDedupe')),
        h('span', { className: 'erp-dv' }, ev.dedupeKey || t('detNone')),
        h('span', { className: 'erp-dk' }, t('detEntity')),
        h('span', { className: 'erp-dv' }, [ref.kind, ref.identifier || ref.id, ref.sessionId].filter(Boolean).join(' · ') || t('detNone')),
        h('span', { className: 'erp-dk' }, t('detDelivery')),
        h('span', { className: 'erp-dv' }, formatDeliverySummary(ev.delivery) || t('detNone')),
        ev.deskRoute ? h(React.Fragment, null,
          h('span', { className: 'erp-dk' }, t('detDeskRoute')),
          h('span', { className: 'erp-dv' }, [
            ev.deskRoute.deskId || 'default',
            ev.deskRoute.effectiveDelivery || ev.deskRoute.delivery || (ev.deskRoute.queued ? 'queued' : 'blocked'),
            ev.deskRoute.grantMode || 'L3',
            ev.deskRoute.downgradeReason || ev.deskRoute.reason || ev.deskRoute.error || '',
          ].filter(Boolean).join(' · '))) : null) : null)))
}

export function ActivityTab({ initial, app, tabKeyHandlerRef }) {
  const { t, api, postRules, postSnooze, toast, refreshNonce } = app
  const [level, setLevel] = React.useState(() => initial?.attention || 'all')
  const [source, setSource] = React.useState(() => initial?.source || 'all')
  const [query, setQuery] = React.useState('')
  const [result, setResult] = React.useState(null)
  const [loading, setLoading] = React.useState(true)
  const [err, setErr] = React.useState('')
  const [busyKey, setBusyKey] = React.useState('')
  const [localNonce, setLocalNonce] = React.useState(0)
  const [focusIdx, setFocusIdx] = React.useState(-1)
  const coarse = useCoarsePointer()
  const searchPh = t(coarse ? 'filterActivityPhTouch' : 'filterActivityPh')
  const [expandedIds, setExpandedIds] = React.useState(() => new Set())
  const listRef = React.useRef(null)

  React.useEffect(() => {
    if (initial?.attention) setLevel(initial.attention)
    if (initial?.source) setSource(initial.source)
  }, [initial?.attention, initial?.source, initial?.seq])

  React.useEffect(() => {
    let alive = true
    setLoading(true)
    setErr('')
    const params = new URLSearchParams()
    params.set('limit', '80')
    if (level !== 'all') params.set('attention', level)
    if (source !== 'all') params.set('source', source)
    api(`event-router/events?${params.toString()}`)
      .then(res => {
        if (!alive) return
        setResult(res)
      })
      .catch(error => {
        if (!alive) return
        setErr(error?.message ?? String(error))
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => { alive = false }
  }, [api, level, source, refreshNonce, localNonce])

  const onQuickRule = async (ev, attention) => {
    setBusyKey(ev.eventId)
    try {
      await postRules({
        action: 'from_event',
        eventId: ev.eventId,
        event: { type: ev.type, source: ev.source, entityRef: ev.entityRef },
        attention,
      })
      toast('ok', attention === 'silent' ? t('ruleQuickSilentOk') : t('ruleQuickDigestOk'))
      setLocalNonce(n => n + 1)
    } catch (error) {
      toast('error', t('errPrefix') + (error?.message ?? String(error)))
    } finally {
      setBusyKey('')
    }
  }

  const onSnooze2h = async ev => {
    setBusyKey(ev.eventId)
    try {
      await postSnooze({
        action: 'add',
        eventId: ev.eventId,
        type: ev.type,
        source: ev.source,
        ttlMinutes: 120,
        reason: humanizeEventType(t, ev.type),
      })
      toast('ok', t('snoozeAdded'))
      setLocalNonce(n => n + 1)
    } catch (error) {
      toast('error', t('errPrefix') + (error?.message ?? String(error)))
    } finally {
      setBusyKey('')
    }
  }

  const sourcePool = [...new Set([...SOURCES, ...(result?.availableSources ?? [])])]
  const sourceOptions = [
    { value: 'all', label: t('src_all') },
    ...sourcePool.map(src => ({ value: src, label: humanizeSource(t, src) })),
  ]

  const items = Array.isArray(result?.items) ? result.items : []
  const needle = query.trim().toLowerCase()
  const visibleItems = React.useMemo(() => {
    if (!needle) return items
    return items.filter(ev => {
      const ref = ev.entityRef ?? {}
      const hay = `${ev.summary || ''} ${ev.eventId || ''} ${ev.type || ''} ${ev.source || ''} ${ev.matchedRuleId || ''} ${ref.identifier || ''} ${ref.id || ''}`.toLowerCase()
      return hay.includes(needle)
    })
  }, [items, needle])
  const filtered = level !== 'all' || source !== 'all' || Boolean(needle)

  const toggleDetail = React.useCallback(eventId => {
    setExpandedIds(prev => {
      const next = new Set(prev)
      if (next.has(eventId)) next.delete(eventId)
      else next.add(eventId)
      return next
    })
  }, [])

  React.useEffect(() => {
    setFocusIdx(prev => (visibleItems.length === 0 ? -1 : prev >= visibleItems.length ? visibleItems.length - 1 : prev))
  }, [visibleItems.length])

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
      if (visibleItems.length === 0) return
      if (k === 'j' || k === 'arrowdown') {
        e.preventDefault()
        setFocusIdx(prev => (prev < 0 ? 0 : Math.min(visibleItems.length - 1, prev + 1)))
        return
      }
      if (k === 'k' || k === 'arrowup') {
        e.preventDefault()
        setFocusIdx(prev => (prev <= 0 ? 0 : prev - 1))
        return
      }
      if (k === 'enter' && focusIdx >= 0 && focusIdx < visibleItems.length) {
        if (e.target instanceof HTMLElement && e.target.closest('button, a, [role="tab"]')) return
        e.preventDefault()
        toggleDetail(visibleItems[focusIdx].eventId)
      }
    }
    return () => { if (tabKeyHandlerRef.current) tabKeyHandlerRef.current = null }
  }, [tabKeyHandlerRef, visibleItems, focusIdx, query, toggleDetail])

  return h('div', { className: 'erp-stack' },
    h('div', { className: 'erp-filter-bar' },
      h(SegmentedTabs, {
        size: 'sm',
        label: t('filterLevel'),
        value: level,
        onChange: next => { setLevel(next); setFocusIdx(-1) },
        items: ['all', ...LEVEL_VALUES].map(v => ({ value: v, label: t(`lvl_${v}`) })),
      }),
      h('div', { className: 'erp-filter-right' },
        h(Input, {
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
        }),
        h(NativeSelect, {
          value: source,
          options: sourceOptions,
          ariaLabel: t('filterSource'),
          className: 'erp-src-select',
          onChange: next => { setSource(next); setFocusIdx(-1) },
        }),
        h(Button, {
          variant: 'outline',
          size: 'sm',
          icon: h(IconRefreshOutlineRegular, { size: 13 }),
          disabled: loading,
          onClick: () => setLocalNonce(n => n + 1),
        }, t('refresh')))),
    err ? h('div', { className: 'erp-err-box', role: 'alert' }, t('errPrefix') + err) : null,
    loading && !result
      ? h('div', { className: 'erp-empty' }, h('p', { className: 'erp-empty-hint' }, t('loading')))
      : visibleItems.length === 0
        ? h('div', { className: 'erp-empty' },
          h('p', { className: 'erp-empty-title' }, t(filtered ? 'noActivityFiltered' : 'noActivity')),
          h('p', { className: 'erp-empty-hint' }, t(filtered ? 'noActivityFilteredHint' : 'noActivityHint')),
          filtered ? h(Button, {
            variant: 'outline',
            size: 'sm',
            onClick: () => { setLevel('all'); setSource('all'); setQuery('') },
          }, t('clearFilters')) : null)
        : h('section', { className: 'erp-card erp-ev-card' },
          h('div', { className: 'erp-list', ref: listRef }, visibleItems.map((ev, idx) => h(EventRow, {
            key: ev.eventId,
            ev,
            app,
            busyKey,
            onQuickRule,
            onSnooze2h,
            idx,
            focused: focusIdx === idx,
            onFocus: () => setFocusIdx(idx),
            detailOpen: expandedIds.has(ev.eventId),
            onToggleDetail: () => toggleDetail(ev.eventId),
          })))))
}
