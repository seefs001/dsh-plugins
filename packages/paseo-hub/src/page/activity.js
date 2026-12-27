import React from 'react'
import {
  Button, JsonBlock, StateDot,
  IconCloseOutlineRegular, IconWarningTriangleOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { hasLocaleKey } from './i18n.js'
import {
  GROUPS, Pager, SearchBox, SelectMenu,
  useApp, useDebounced, useResource, useSlashFocus,
} from './primitives.js'
import { readStorage, runLabel, writeStorage } from './utils.js'

const h = React.createElement

export function EventRow({ event }) {
  const { t, fmt, ago, openSession, canOpen, goto } = useApp()
  const label = event.sessionId && runLabel(event.run, event.sessionId, t, fmt)
  const followUp = event.kind === 'run.message'
  const dotState = event.level === 'error' ? 'error' : event.level === 'warn' ? 'warning' : 'idle'
  const prefix = typeof event.kind === 'string' ? event.kind.split('.')[0] : ''
  const groupKey = `group_${prefix}`
  const groupLabel = hasLocaleKey(groupKey) ? t(groupKey) : event.kind
  return h('div', { className: 'ph-event', 'data-level': event.level },
    h('span', { className: 'ph-event-dot' }, h(StateDot, { state: dotState, size: 7 })),
    h('div', { className: 'ph-event-main' },
      h('p', { className: 'ph-event-msg' }, followUp && !event.detail ? t('followUp') : event.message),
      h('div', { className: 'ph-event-meta' },
        h('span', null, groupLabel),
        event.sessionId ? h(React.Fragment, null,
          h('span', { className: 'ph-sep', 'aria-hidden': true }, '·'),
          h('button', { type: 'button', className: 'ph-textlink', title: t('runActivity'), onClick: () => goto('activity', { sessionId: event.sessionId, label }) }, label),
          canOpen() ? h('button', { type: 'button', className: 'ph-textlink', onClick: () => openSession(event.sessionId) }, t('openSession')) : null) : null),
      followUp || (event.kind === 'api.dispatch' && event.detail)
        ? h(JsonBlock, {
          label: t(followUp ? 'followUp' : 'apiResult'), payload: event.detail ?? { preview: event.message },
          defaultOpen: false, truncatedLabel: t('truncated'),
        }) : null),
    h('time', { className: 'ph-event-time', dateTime: event.at, title: fmt(event.at) }, ago(event.at)))
}

export function ActivityTab({ initial }) {
  const { t, op, confirm, nonce, fmt } = useApp()
  const [q, setQ] = React.useState('')
  const [level, setLevel] = React.useState('all')
  const [group, setGroup] = React.useState('all')
  const [sessionId, setSessionId] = React.useState(initial?.sessionId ?? '')
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(() => Number(readStorage('local', 'paseo-hub:pageSize')) || 20)
  React.useEffect(() => { setSessionId(initial?.sessionId ?? '') }, [initial])
  const search = useDebounced(q)
  const inputRef = React.useRef(null)
  useSlashFocus(inputRef)
  React.useEffect(() => setPage(1), [search, level, group, sessionId, pageSize])
  const res = useResource('paseo-hub/events', { q: search, level, group, sessionId, page, pageSize, n: nonce })
  const data = res.data
  const setSize = n => { writeStorage('local', 'paseo-hub:pageSize', String(n)); setPageSize(n) }
  const filtered = search || level !== 'all' || group !== 'all' || sessionId
  const showFilters = !(data && data.total === 0 && !filtered)
  return h('div', { className: 'ph-stack' },
    showFilters ? h('div', { className: 'ph-filters' },
      h(SearchBox, { value: q, onChange: setQ, placeholder: t('searchActivity'), inputRef }),
      h(SelectMenu, {
        label: t('group'),
        value: group,
        options: GROUPS.map(key => ({ id: key, label: key === 'all' ? `${t('group')}: ${t('filter_all')}` : t(`group_${key}`) })),
        onChange: setGroup,
      }),
      h(SelectMenu, {
        label: t('level'),
        value: level,
        options: [
          { id: 'all', label: `${t('level')}: ${t('filter_all')}` },
          { id: 'problems', label: t('level_problems') },
        ],
        onChange: setLevel,
      }),
      h(Button, {
        size: 'sm', variant: 'ghost', className: 'ph-danger-text',
        disabled: !data || data.total === 0,
        onClick: () => confirm({
          title: t('clearActivityTitle'), text: t('clearActivityText'), confirmLabel: t('clear'), destructive: true,
          onConfirm: () => op({ action: 'clear-activity' }),
        }),
      }, t('clearActivity'))) : null,
    showFilters && sessionId ? h('div', { className: 'ph-chips' },
      h('button', { type: 'button', className: 'ph-chip ph-run-filter', 'aria-pressed': true, onClick: () => setSessionId(''), title: t('clearFilters') },
        initial?.label ?? runLabel(null, sessionId, t, fmt),
        h(IconCloseOutlineRegular, { size: 10 }))) : null,
    res.error ? h('div', { className: 'ph-banner', 'data-tone': 'error', role: 'alert' },
      h(IconWarningTriangleOutlineRegular, { size: 14 }),
      h('p', { className: 'ph-banner-body' }, res.error),
      h(Button, { size: 'sm', variant: 'outline', onClick: () => res.reload() }, t('retry'))) : null,
    data && data.total === 0
      ? h('div', { className: 'ph-empty' },
        h('p', null, filtered ? t('noMatches') : t('noActivity')),
        filtered ? h(Button, { size: 'sm', variant: 'ghost', onClick: () => { setQ(''); setLevel('all'); setGroup('all'); setSessionId('') } }, t('clearFilters')) : null)
      : data ? h('section', { className: 'ph-box', 'aria-busy': res.loading },
        data.items.map(event => h(EventRow, { key: event.id, event }))) : null,
    h(Pager, { data, onPage: setPage, onSize: setSize }))
}
