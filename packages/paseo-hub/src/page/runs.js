import React from 'react'
import {
  Button, PathLabel,
  IconChevronDownOutlineRegular, IconChevronRightOutlineRegular,
  IconCopyOutlineRegular, IconWarningTriangleOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  ActionMenu, Pager, RUN_FILTERS, STATUS_DOT, STATUS_TONE, SearchBox, StatusTag,
  useApp, useDebounced, useResource, useSlashFocus,
} from './primitives.js'
import { readStorage, runLabel, writeStorage } from './utils.js'

const h = React.createElement

function filterCount(stats, key) {
  if (!stats) return key === 'all' ? '' : 0
  if (key === 'all') return stats.total ?? 0
  if (key === 'attention') return stats.waitingAttention ?? 0
  if (key === 'done') return (stats.finished ?? 0) + (stats.completed ?? 0)
  return stats[key] ?? 0
}

export function RunRow({ run, compact }) {
  const { t, tf, fmt, ago, openSession, canOpen, runOp, confirm, copy, goto } = useApp()
  const [open, setOpen] = React.useState(false)
  const archived = run.status === 'archived'
  const needsAttention = run.requiresAttention === true
  const label = runLabel(run, run.sessionId, t, fmt)
  const attention = t(run.attentionKind === 'question' ? 'waitingAnswer' : 'waitingAttention')
  const perform = action => runOp(action, run.sessionId, label)
  const meta = [ago(run.createdAt), ...(run.title ? [run.projectSlug, run.trigger] : []), run.modeId, run.model, run.cwd].filter(Boolean)
  return h('li', { className: 'ph-row' },
    h('div', { className: 'ph-rowline' },
      h('div', { className: 'ph-rowmain' },
        h('button', { type: 'button', className: 'ph-rowtitle', 'aria-expanded': open, onClick: () => setOpen(v => !v), title: label },
          h(open ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 12 }),
          h('span', null, label)),
        h('div', { className: 'ph-rowmeta', title: fmt(run.createdAt) }, meta.flatMap((part, i) => [
          i ? h('span', { key: `s${i}`, className: 'ph-sep', 'aria-hidden': true }, '·') : null,
          h('span', { key: i }, part),
        ]))),
      h('div', { className: 'ph-rowend' },
        needsAttention ? h(StatusTag, { tone: 'warning', dotState: 'ongoing', title: run.attentionTitle || attention }, attention) : null,
        h(StatusTag, { tone: STATUS_TONE[run.status], dotState: STATUS_DOT[run.status] }, t(`status_${run.status}`)),
        run.running ? h(Button, {
          size: 'sm',
          variant: 'outline',
          onClick: () => confirm({
            title: t('stopTitle'),
            text: tf('stopText', { run: label }),
            confirmLabel: t('stop'),
            destructive: true,
            onConfirm: () => perform('cancel-run'),
          }),
        }, t('stop')) : null,
        canOpen() ? h(Button, {
          size: 'sm',
          variant: needsAttention ? 'primary' : 'outline',
          'data-primary': needsAttention || undefined,
          onClick: () => openSession(run.sessionId),
        }, t('openSession')) : null,
        compact ? null : h(ActionMenu, { items: [
          { label: t('copyId'), onSelect: () => copy(run.sessionId) },
          { label: t('copyPath'), onSelect: () => copy(run.cwd) },
          { label: t('runActivity'), onSelect: () => goto('activity', { sessionId: run.sessionId, label }) },
          '-',
          archived
            ? { label: t('restore'), onSelect: () => void perform('restore-run') }
            : {
              label: t('archive'),
              danger: run.running || undefined,
              onSelect: () => (run.running
                ? confirm({
                  title: t('archiveRunningTitle'),
                  text: tf('archiveRunningText', { run: label }),
                  confirmLabel: t('archive'),
                  destructive: true,
                  onConfirm: () => perform('archive-run'),
                })
                : void perform('archive-run')),
            },
          archived ? { label: t('forget'), danger: true, onSelect: () => confirm({
            title: t('forgetTitle'), text: tf('forgetText', { run: label }), confirmLabel: t('forget'), destructive: true,
            onConfirm: () => perform('forget-run'),
          }) } : null,
        ] }))),
    needsAttention && run.attentionTitle && !open ? h('p', { className: 'ph-rowattention' }, `${attention}: ${run.attentionTitle}`) : null,
    run.lastError && !open ? h('p', { className: 'ph-rowerror' }, run.lastError) : null,
    open ? h('div', { className: 'ph-detail' },
      h('dl', { className: 'ph-detail-grid' },
        needsAttention ? h('div', { className: 'ph-fact ph-detail-span' },
          h('dt', null, attention),
          h('dd', null, run.attentionTitle || attention)) : null,
        run.projectSlug ? h('div', { className: 'ph-fact' }, h('dt', null, t('runProject')), h('dd', null, run.projectSlug)) : null,
        run.trigger ? h('div', { className: 'ph-fact' }, h('dt', null, t('apiTrigger')), h('dd', null, run.trigger)) : null,
        h('div', { className: 'ph-fact' },
          h('dt', null, t('sessionId')),
          h('dd', null,
            h('code', { className: 'ph-code' }, run.sessionId),
            h(Button, { size: 'sm', variant: 'ghost', icon: h(IconCopyOutlineRegular, { size: 12 }), 'aria-label': t('copyId'), title: t('copyId'), onClick: () => copy(run.sessionId) }))),
        h('div', { className: 'ph-fact' },
          h('dt', null, t('directory')),
          h('dd', null,
            run.cwd ? h(PathLabel, { path: run.cwd }) : '—',
            run.cwd ? h(Button, { size: 'sm', variant: 'ghost', icon: h(IconCopyOutlineRegular, { size: 12 }), 'aria-label': t('copyPath'), title: t('copyPath'), onClick: () => copy(run.cwd) }) : null)),
        h('div', { className: 'ph-fact' },
          h('dt', null, t('mode')),
          h('dd', null, run.preset && run.preset !== run.modeId ? `${run.modeId} → ${run.preset}` : run.modeId ?? '—')),
        h('div', { className: 'ph-fact' },
          h('dt', null, t('model')),
          h('dd', null, run.model ?? t('deploymentDefault'))),
        run.thinkingOptionId ? h('div', { className: 'ph-fact' }, h('dt', null, t('effort')), h('dd', null, run.thinkingOptionId)) : null,
        run.worktree ? h('div', { className: 'ph-fact' }, h('dt', null, t('worktree')), h('dd', null, run.worktree.branch, h('span', { className: 'ph-sep', 'aria-hidden': true }, '·'), run.worktree.path)) : null,
        h('div', { className: 'ph-fact' }, h('dt', null, t('hubTools')), h('dd', null, run.hubTools ? t('mounted') : t('notMounted'))),
        h('div', { className: 'ph-fact' }, h('dt', null, t('createdAt')), h('dd', null, fmt(run.createdAt))),
        h('div', { className: 'ph-fact' }, h('dt', null, t('lastActivity')), h('dd', null, run.lastActivityAt ? h(React.Fragment, null, fmt(run.lastActivityAt), h('span', { className: 'ph-sep', 'aria-hidden': true }, '·'), tf('turns', { n: run.turns })) : '—')),
        run.finishedAt ? h('div', { className: 'ph-fact' }, h('dt', null, t('finishedAt')), h('dd', null, fmt(run.finishedAt))) : null,
        run.lastError ? h('div', { className: 'ph-fact ph-detail-span' }, h('dt', null, t('lastError')), h('dd', { className: 'ph-error' }, run.lastError)) : null)) : null)
}

export function RunsTab({ initial }) {
  const { t, nonce } = useApp()
  const [q, setQ] = React.useState('')
  const [status, setStatus] = React.useState(initial?.status ?? 'all')
  React.useEffect(() => { if (initial?.status) setStatus(initial.status) }, [initial])
  const [page, setPage] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(() => Number(readStorage('local', 'paseo-hub:pageSize')) || 20)
  const [pollMs, setPollMs] = React.useState(10_000)
  const search = useDebounced(q)
  const inputRef = React.useRef(null)
  useSlashFocus(inputRef)
  React.useEffect(() => setPage(1), [search, status, pageSize])
  const res = useResource('paseo-hub/runs', { q: search, status, page, pageSize, n: nonce }, pollMs)
  const data = res.data
  const stats = data?.stats
  const activePoll = (stats?.running ?? 0) > 0 || (stats?.waitingAttention ?? 0) > 0 ? 3_000 : 10_000
  React.useEffect(() => setPollMs(activePoll), [activePoll])
  const setSize = n => { writeStorage('local', 'paseo-hub:pageSize', String(n)); setPageSize(n) }
  const filtered = search || status !== 'all'
  const showFilters = !(data && data.total === 0 && !filtered)
  return h('div', { className: 'ph-stack' },
    showFilters ? h('div', { className: 'ph-filters' },
      h(SearchBox, { value: q, onChange: setQ, placeholder: t('searchRuns'), inputRef })) : null,
    showFilters ? h('div', { className: 'ph-chips', role: 'group', 'aria-label': t('status') },
      RUN_FILTERS.filter(key => key === 'all' || key === status || Number(filterCount(stats, key)) > 0).map(key =>
        h('button', { key, type: 'button', className: 'ph-chip', 'aria-pressed': status === key, onClick: () => setStatus(key) },
          key === 'all' ? t('filter_all') : t(`status_${key}`),
          h('b', null, filterCount(stats, key))))) : null,
    res.error ? h('div', { className: 'ph-banner', 'data-tone': 'error', role: 'alert' },
      h(IconWarningTriangleOutlineRegular, { size: 14 }),
      h('p', { className: 'ph-banner-body' }, res.error),
      h(Button, { size: 'sm', variant: 'outline', onClick: () => res.reload() }, t('retry'))) : null,
    data && data.total === 0
      ? h('div', { className: 'ph-empty' },
        h('p', null, filtered ? t('noMatches') : t('noRuns')),
        filtered ? h(Button, { size: 'sm', variant: 'ghost', onClick: () => { setQ(''); setStatus('all') } }, t('clearFilters')) : null)
      : data ? h('section', { className: 'ph-box', 'aria-busy': res.loading },
        h('ul', { className: 'ph-rows' }, data.items.map(run => h(RunRow, { key: run.sessionId, run })))) : null,
    h(Pager, { data, onPage: setPage, onSize: setSize }))
}
