import React from 'react'
import {
  Button, DiffBlock, Input, JsonBlock, Menu, Modal, StateDot, Tag,
  IconChevronDownOutlineRegular, IconChevronLeftOutlineRegular, IconChevronRightOutlineRegular,
  IconCloseOutlineRegular, IconCopyOutlineRegular, IconEllipsisOutlineRegular, IconSearchOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { calcDiffTotals, qs, request } from './utils.js'

const h = React.createElement

export const PAGE_SIZES = [10, 20, 50]
export const STATE_TONE = { connected: 'success', connecting: 'warning', reconnecting: 'warning', signing_in: 'warning', revoked: 'danger', not_connected: 'outline' }
export const STATE_DOT = { connected: 'done', connecting: 'ongoing', reconnecting: 'ongoing', signing_in: 'ongoing', revoked: 'error', not_connected: 'idle' }
export const STATUS_TONE = { running: 'info', finished: 'success', completed: 'success', failed: 'danger', canceled: 'warning', idle: 'neutral', archived: 'outline' }
export const STATUS_DOT = { running: 'ongoing', finished: 'done', completed: 'done', failed: 'error', canceled: 'warning', idle: 'idle', archived: 'idle' }
export const RUN_FILTERS = ['all', 'running', 'attention', 'done', 'finished', 'completed', 'failed', 'canceled', 'idle', 'archived']
export const GROUPS = ['all', 'connection', 'run', 'op', 'hub', 'api']

export const AppCtx = React.createContext(null)
export const useApp = () => React.useContext(AppCtx)

const svgProps = size => ({
  width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
})

export const IconMachine = ({ kind, size = 13 }) => {
  const p = svgProps(size)
  switch (kind) {
    case 'laptop':
      return h('svg', p, h('rect', { x: 4, y: 5, width: 16, height: 11, rx: 2 }), h('path', { d: 'M2 19h20' }))
    case 'desktop':
      return h('svg', p, h('rect', { x: 3, y: 4, width: 18, height: 12, rx: 2 }), h('path', { d: 'M8 20h8M12 16v4' }))
    case 'mini':
      return h('svg', p, h('rect', { x: 3, y: 7, width: 18, height: 10, rx: 2.5 }), h('circle', { cx: 17, cy: 12, r: 1 }))
    case 'workstation':
      return h('svg', p, h('rect', { x: 6, y: 3, width: 12, height: 18, rx: 2 }), h('path', { d: 'M9 7h6M9 11h6' }), h('circle', { cx: 12, cy: 16.5, r: 1 }))
    case 'cloud':
      return h('svg', p, h('path', { d: 'M7 18h10a4 4 0 0 0 .8-7.9A5.5 5.5 0 0 0 7.2 8.7 4 4 0 0 0 7 18Z' }))
    case 'container':
      return h('svg', p, h('path', { d: 'M12 3 4 7.5v9L12 21l8-4.5v-9L12 3Z' }), h('path', { d: 'M4 7.5 12 12l8-4.5M12 12v9' }))
    case 'board':
      return h('svg', p, h('rect', { x: 6, y: 6, width: 12, height: 12, rx: 2 }), h('path', { d: 'M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4' }))
    default:
      return h('svg', p, h('rect', { x: 3, y: 4, width: 18, height: 6, rx: 1.5 }), h('rect', { x: 3, y: 14, width: 18, height: 6, rx: 1.5 }), h('circle', { cx: 7, cy: 7, r: 0.7 }), h('circle', { cx: 7, cy: 17, r: 0.7 }))
  }
}

export const IconChannel = ({ kind, size = 12 }) => {
  const p = svgProps(size)
  if (kind === 'local') {
    return h('svg', p, h('rect', { x: 3, y: 4, width: 18, height: 12, rx: 2 }), h('path', { d: 'M8 20h8M12 16v4' }))
  }
  if (kind === 'tailscale') {
    return h('svg', p,
      h('circle', { cx: 6, cy: 12, r: 1.5 }),
      h('circle', { cx: 12, cy: 12, r: 1.5 }),
      h('circle', { cx: 18, cy: 12, r: 1.5 }),
      h('circle', { cx: 12, cy: 6, r: 1.5 }),
      h('circle', { cx: 12, cy: 18, r: 1.5 }))
  }
  return h('svg', p, h('circle', { cx: 12, cy: 12, r: 9 }), h('path', { d: 'M3 12h18M12 3a13 13 0 0 1 0 18M12 3a13 13 0 0 0 0 18' }))
}

export const IconLatency = ({ size = 12 }) => h('svg', svgProps(size), h('path', { d: 'M3 12h4l2.5-6 5 12 2.5-6H21' }))

export function usePoll(load, deps, intervalMs) {
  React.useEffect(() => {
    const controller = new AbortController()
    let timer = null
    let inFlight = false
    let pendingVisible = false
    const schedule = () => {
      if (controller.signal.aborted) return
      clearTimeout(timer)
      timer = setTimeout(() => { void poll(false) }, intervalMs)
    }
    const poll = async immediate => {
      if (controller.signal.aborted) return
      if (typeof document !== 'undefined' && document.visibilityState !== 'visible' && !immediate) {
        schedule()
        return
      }
      if (inFlight) {
        if (immediate) pendingVisible = true
        return
      }
      inFlight = true
      pendingVisible = false
      clearTimeout(timer)
      try {
        await load(controller.signal)
      } finally {
        inFlight = false
        if (!controller.signal.aborted) {
          if (pendingVisible) {
            pendingVisible = false
            void poll(true)
          } else {
            schedule()
          }
        }
      }
    }
    const onVis = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        void poll(true)
      }
    }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis)
    void poll(true)
    return () => {
      clearTimeout(timer)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis)
      controller.abort()
    }
  }, [...deps, intervalMs])
}

export function useResource(path, params, intervalMs = 10_000) {
  const [state, setState] = React.useState({ data: null, error: null, loading: true })
  const [bump, setBump] = React.useState(0)
  const { n, ...selection } = params
  const identity = `${path}?${qs(selection)}`
  const key = `${identity}&n=${encodeURIComponent(n ?? 0)}&r=${bump}`
  const load = React.useCallback(async signal => {
    try {
      const data = await request(key, { signal })
      if (!signal?.aborted) setState({ identity, data, error: null, loading: false, at: new Date().toISOString() })
    } catch (error) {
      if (!signal?.aborted && error?.name !== 'AbortError') {
        setState(prev => ({
          ...(prev.identity === identity ? prev : { identity, data: null }),
          error: String(error?.message ?? error),
          loading: false,
        }))
      }
    }
  }, [key, identity])
  usePoll(load, [load], intervalMs)
  const reload = React.useCallback(() => setBump(v => v + 1), [])
  if (state.identity === identity) return { ...state, reload }
  return { identity, data: state.data, error: null, loading: true, at: state.at, reload }
}

export function useSlashFocus(ref) {
  React.useEffect(() => {
    const onKey = e => {
      if (e.isComposing || e.keyCode === 229) return
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return
      if (document.querySelector('[role="dialog"][aria-modal="true"],[data-menu-popup],[role="menu"]')) return
      const el = document.activeElement
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.closest?.('button, a, [role="tab"], [role="button"], [role="menuitem"]'))) return
      if (!ref.current?.isConnected) return
      e.preventDefault()
      ref.current.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [ref])
}

export function useDebounced(value, ms = 250) {
  const [out, setOut] = React.useState(value)
  React.useEffect(() => { const id = setTimeout(() => setOut(value), ms); return () => clearTimeout(id) }, [value, ms])
  return out
}

export function StatusTag({ tone, dotState, children, title }) {
  return h(Tag, { tone, title },
    h('span', { className: 'ph-tag-inner' },
      dotState ? h(StateDot, { state: dotState, size: dotState === 'ongoing' ? undefined : 7 }) : null,
      children))
}

export function ConfirmModal({ title, text, confirmLabel, destructive, wide, content, onConfirm, onClose }) {
  const { t } = useApp()
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState(null)
  const run = async () => {
    setBusy(true)
    setError(null)
    const message = await onConfirm()
    if (message) { setBusy(false); setError(message); return }
    onClose()
  }
  return h(Modal, {
    className: wide ? 'ph-modal ph-diff-modal' : 'ph-modal',
    open: true,
    onClose: () => { if (!busy) onClose() },
    title,
    closeLabel: t('cancel'),
    description: text,
    tone: destructive ? 'warning' : undefined,
    footer: h(React.Fragment, null,
      h(Button, { variant: 'outline', disabled: busy, 'data-modal-autofocus': destructive || undefined, onClick: onClose }, t('cancel')),
      h(Button, {
        variant: 'primary', 'data-primary': true,
        className: destructive ? 'ph-danger-fill' : undefined,
        disabled: busy, 'aria-busy': busy,
        'data-modal-autofocus': !destructive || undefined,
        onClick: () => void run(),
      }, confirmLabel)),
  },
  content ?? null,
  error ? h('p', { className: 'ph-error', role: 'alert' }, `${t('opFailed')}: ${error}`) : null)
}

export function ActionMenu({ items }) {
  const { t } = useApp()
  const [open, setOpen] = React.useState(false)
  const handlers = new Map()
  const entries = items.filter(Boolean).map((item, i) => {
    if (item === '-') return { type: 'separator', id: `sep-${i}` }
    const id = `item-${i}`
    handlers.set(id, item.onSelect)
    return { id, label: item.label, disabled: item.disabled, danger: item.danger }
  })
  const trigger = h(Button, {
    size: 'sm', variant: 'ghost',
    icon: h(IconEllipsisOutlineRegular, { size: 15 }),
    'aria-label': t('more'), title: t('more'), 'aria-haspopup': 'menu', 'aria-expanded': open,
    onClick: () => setOpen(v => !v),
  })
  if (!Menu) return trigger
  return h(Menu, {
    listClassName: 'ph-menu',
    open,
    portal: true,
    autoFocus: true,
    align: 'end',
    items: entries,
    onSelect: id => { setOpen(false); handlers.get(id)?.() },
    onClose: () => setOpen(false),
    anchor: trigger,
  })
}

export function SelectMenu({ id, value, options, placeholder, label, size = 'sm', align = 'start', fullWidth = false, disabled = false, onChange }) {
  const [open, setOpen] = React.useState(false)
  const selected = options.find(option => option.id === value)
  const text = selected ? selected.label : (placeholder ?? '')
  const trigger = h(Button, {
    id,
    size,
    variant: 'outline',
    className: 'ph-select-btn',
    'data-full': fullWidth ? 'true' : undefined,
    'data-placeholder': !selected && placeholder ? 'true' : undefined,
    disabled,
    'aria-label': label ? `${label}: ${text}` : text,
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    onClick: () => setOpen(v => !v),
  },
  h('span', { className: 'ph-select-label', title: text }, text),
  h(IconChevronDownOutlineRegular, { size: 12 }))
  if (!Menu) return trigger
  return h(Menu, {
    className: fullWidth ? 'ph-select-wrap ph-select-wrap-full' : 'ph-select-wrap',
    listClassName: 'ph-menu',
    open: open && !disabled,
    portal: true,
    minWidthFromAnchor: true,
    autoFocus: true,
    align,
    selectedId: selected ? selected.id : undefined,
    items: options,
    onSelect: next => { setOpen(false); onChange(next) },
    onClose: () => setOpen(false),
    anchor: trigger,
  })
}

export function Pager({ data, onPage, onSize }) {
  const { t, tf } = useApp()
  if (!data || data.total === 0) return null
  const { page, pages, pageSize, total } = data
  const from = (page - 1) * pageSize + 1
  const to = Math.min(total, page * pageSize)
  const list = []
  for (let n = 1; n <= pages; n++) {
    if (n === 1 || n === pages || Math.abs(n - page) <= 1) list.push(n)
    else if (list[list.length - 1] !== '…') list.push('…')
  }
  return h('nav', { className: 'ph-pager', 'aria-label': t('pagination') },
    h('div', { className: 'ph-pager-side' },
      h('span', { 'aria-live': 'polite' }, tf('range', { from, to, total })),
      h('div', { className: 'ph-pager-side' }, h('span', null, t('perPage')),
        h(SelectMenu, {
          size: 'sm',
          align: 'end',
          label: t('perPage'),
          value: String(pageSize),
          options: PAGE_SIZES.map(n => ({ id: String(n), label: String(n) })),
          onChange: next => onSize(Number(next)),
        }))),
    pages > 1 ? h('div', { className: 'ph-pages' },
      h('button', { type: 'button', className: 'ph-page-btn', disabled: page <= 1, onClick: () => onPage(page - 1), 'aria-label': t('prev'), title: t('prev') }, h(IconChevronLeftOutlineRegular, { size: 13 })),
      list.map((n, i) => n === '…'
        ? h('span', { key: `gap-${i}`, className: 'ph-gap', 'aria-hidden': true }, '…')
        : h('button', { key: n, type: 'button', className: 'ph-page-btn', 'aria-current': n === page ? 'page' : undefined, 'aria-label': tf('pageN', { n }), onClick: () => onPage(n) }, n)),
      h('button', { type: 'button', className: 'ph-page-btn', disabled: page >= pages, onClick: () => onPage(page + 1), 'aria-label': t('next'), title: t('next') }, h(IconChevronRightOutlineRegular, { size: 13 }))) : null)
}

export function SearchBox({ value, onChange, placeholder, inputRef }) {
  const { t } = useApp()
  return h('div', { className: 'ph-search-wrap' },
    h(Input, {
      ref: inputRef,
      className: 'ph-search-input',
      type: 'search',
      icon: h(IconSearchOutlineRegular, { size: 14 }),
      value,
      placeholder,
      'aria-label': t('search'),
      onChange: e => onChange(e.target.value),
      onKeyDown: e => { if (!e.nativeEvent?.isComposing && e.keyCode !== 229 && e.key === 'Escape' && value) { e.stopPropagation(); onChange('') } },
    }),
    h('span', { className: 'ph-search-end' }, value
      ? h(Button, { size: 'sm', variant: 'ghost', className: 'ph-search-clear', icon: h(IconCloseOutlineRegular, { size: 11 }), 'aria-label': t('clearFilters'), onClick: () => onChange('') })
      : h('kbd', { className: 'ph-kbd', 'aria-hidden': true }, '/')))
}

export function DiffToggleButton({ diffs, open, onToggle }) {
  const { t } = useApp()
  const totals = React.useMemo(() => calcDiffTotals(diffs), [diffs])
  if (!diffs?.length || !DiffBlock) return null
  return h(Button, {
    size: 'sm',
    variant: open ? 'outline' : 'ghost',
    'aria-expanded': open,
    onClick: onToggle,
  },
  t(open ? 'apiHideDiff' : 'apiShowDiff'),
  totals ? h('span', { className: 'ph-diff-stat' },
    h('span', { className: 'ph-diff-add' }, `+${totals.added}`), ' ',
    h('span', { className: 'ph-diff-rem' }, `-${totals.removed}`)) : null)
}

export function DiffView({ diffs, title, changes = null, stale = false, maxLines = 14 }) {
  const { t, diffLabels } = useApp()
  const hasDiffs = Boolean(diffs?.length && DiffBlock)
  const hasChanges = changes !== null
  if (!hasDiffs && !hasChanges) return null
  return h('div', { className: 'ph-diff-wrap' },
    hasDiffs ? h(React.Fragment, null,
      title ? h('strong', null, title) : null,
      h(DiffBlock, { diffs, labels: diffLabels(), maxLines })) : null,
    hasChanges ? h('div', { className: 'ph-diff-changes' },
      h('div', { className: 'ph-diff-changes-head' },
        h('strong', null, t('apiDiffTitle')),
        stale ? h(Tag, { tone: 'warning' }, t('apiDiffStale')) : null),
      changes.length === 0
        ? h('p', { className: 'ph-note' }, t('apiDiffNone'))
        : h('ul', { className: 'ph-trig-list' }, changes.slice(0, 20).map(change => h('li', { key: `${change.kind}:${change.path}` },
          h('span', { className: 'ph-mono' }, `${change.kind === 'added' ? '+' : change.kind === 'removed' ? '-' : '~'} ${change.path}`))))) : null)
}

function CopyBadge({ value, label }) {
  const { copy, t } = useApp()
  if (!value) return null
  return h('button', {
    type: 'button',
    className: 'ph-res-copy',
    title: `${t('copy')}: ${value}`,
    onClick: () => copy(value),
  },
  label ?? value,
  h(IconCopyOutlineRegular, { size: 11 }))
}

function NamedChipGroup({ heading, items }) {
  if (!Array.isArray(items) || items.length === 0) return null
  return h('div', { className: 'ph-field', style: { gap: 4 } },
    h('span', { className: 'ph-note' }, heading),
    h('div', { className: 'ph-res-tags' }, items.slice(0, 24).map((entry, idx) => {
      if (typeof entry === 'string') return h(CopyBadge, { key: `${entry}-${idx}`, value: entry })
      const val = entry?.id ?? entry?.slug ?? entry?.key ?? entry?.name
      const text = entry?.name && val && entry.name !== val ? `${entry.name} (${val})` : (entry?.name ?? val)
      return val ? h(CopyBadge, { key: `${val}-${idx}`, value: String(val), label: String(text) }) : null
    }),
    items.length > 24 ? h('span', { className: 'ph-note' }, `+${items.length - 24}`) : null))
}

function ResourceCard({ title, count, children }) {
  const { t } = useApp()
  return h('div', { className: 'ph-res-card' },
    h('div', { className: 'ph-res-head' },
      h('strong', null, title),
      h(Tag, { tone: 'neutral' }, count)),
    count === 0 ? h('p', { className: 'ph-note' }, t('apiResEmpty')) : h('ul', { className: 'ph-res-list' }, children))
}

export function StructuredResources({ payload }) {
  const { t, tf } = useApp()
  const [showRaw, setShowRaw] = React.useState(false)
  if (!payload || typeof payload !== 'object') return null

  const cards = []
  if (Array.isArray(payload.items)) {
    cards.push(h(ResourceCard, { key: 'projects', title: t('apiResProjects'), count: payload.items.length },
      payload.items.map(item => h('li', { key: item.id ?? item.slug, className: 'ph-res-item' },
        h('div', { className: 'ph-res-row' },
          h('span', { className: 'ph-res-name' }, item.name ?? item.slug),
          h(CopyBadge, { value: item.slug })),
        item.id ? h('div', { className: 'ph-res-tags' }, h(CopyBadge, { value: item.id })) : null))))
  }

  if (Array.isArray(payload.daemons)) {
    cards.push(h(ResourceCard, { key: 'daemons', title: t('apiResDaemons'), count: payload.daemons.length },
      payload.daemons.map(d => h('li', { key: d.id ?? d.slug, className: 'ph-res-item' },
        h('div', { className: 'ph-res-row' },
          h('span', { className: 'ph-res-name' }, d.slug ?? d.id),
          h(CopyBadge, { value: d.slug })),
        d.id ? h('div', { className: 'ph-res-tags' }, h(CopyBadge, { value: d.id })) : null))))
  }

  if (Array.isArray(payload.github)) {
    cards.push(h(ResourceCard, { key: 'github', title: t('apiResGithub'), count: payload.github.length },
      payload.github.map((g, i) => h('li', { key: g.slug ?? g.accountLogin ?? i, className: 'ph-res-item' },
        h('div', { className: 'ph-res-row' },
          h('span', { className: 'ph-res-name' }, g.accountLogin ? `${g.accountLogin}${g.accountType ? ` (${g.accountType})` : ''}` : g.slug),
          h(CopyBadge, { value: g.slug })),
        Array.isArray(g.repositories) && g.repositories.length > 0
          ? h(NamedChipGroup, { heading: tf('apiResRepos', { n: g.repositories.length }), items: g.repositories })
          : null))))
  }

  if (Array.isArray(payload.slack)) {
    cards.push(h(ResourceCard, { key: 'slack', title: t('apiResSlack'), count: payload.slack.length },
      payload.slack.map((s, i) => h('li', { key: s.slug ?? s.teamId ?? i, className: 'ph-res-item' },
        h('div', { className: 'ph-res-row' },
          h('span', { className: 'ph-res-name' }, s.teamName ?? s.slug ?? s.teamId),
          h('div', { className: 'ph-res-tags' },
            s.slug ? h(CopyBadge, { value: s.slug }) : null,
            s.teamId ? h(CopyBadge, { value: s.teamId }) : null)),
        h(NamedChipGroup, { heading: t('apiResChannels'), items: s.channels })))))
  }

  if (Array.isArray(payload.discord)) {
    cards.push(h(ResourceCard, { key: 'discord', title: t('apiResDiscord'), count: payload.discord.length },
      payload.discord.map((d, i) => h('li', { key: d.slug ?? d.guildId ?? i, className: 'ph-res-item' },
        h('div', { className: 'ph-res-row' },
          h('span', { className: 'ph-res-name' }, d.guildName ?? d.slug ?? d.guildId),
          h('div', { className: 'ph-res-tags' },
            d.slug ? h(CopyBadge, { value: d.slug }) : null,
            d.guildId ? h(CopyBadge, { value: d.guildId }) : null)),
        h(NamedChipGroup, { heading: t('apiResChannels'), items: d.channels })))))
  }

  if (Array.isArray(payload.linear)) {
    cards.push(h(ResourceCard, { key: 'linear', title: t('apiResLinear'), count: payload.linear.length },
      payload.linear.map((l, i) => h('li', { key: l.slug ?? l.id ?? i, className: 'ph-res-item' },
        h('div', { className: 'ph-res-row' },
          h('span', { className: 'ph-res-name' }, l.organizationName ?? l.name ?? l.slug),
          h('div', { className: 'ph-res-tags' },
            l.slug ? h(CopyBadge, { value: l.slug }) : null,
            l.id ? h(CopyBadge, { value: l.id }) : null)),
        h(NamedChipGroup, { heading: t('apiResProjects'), items: l.projects }),
        h(NamedChipGroup, { heading: t('apiResStates'), items: l.states }),
        h(NamedChipGroup, { heading: t('apiResLabels'), items: l.labels })))))
  }

  if (Array.isArray(payload.telegram)) {
    cards.push(h(ResourceCard, { key: 'telegram', title: t('apiResTelegram'), count: payload.telegram.length },
      payload.telegram.map((tg, i) => h('li', { key: tg.slug ?? tg.chatId ?? i, className: 'ph-res-item' },
        h('div', { className: 'ph-res-row' },
          h('span', { className: 'ph-res-name' }, tg.chatTitle ?? tg.slug ?? tg.chatId),
          h('div', { className: 'ph-res-tags' },
            tg.slug ? h(CopyBadge, { value: tg.slug }) : null,
            tg.chatId ? h(CopyBadge, { value: String(tg.chatId) }) : null))))))
  }

  if (Array.isArray(payload.orbit)) {
    cards.push(h(ResourceCard, { key: 'orbit', title: t('apiResOrbit'), count: payload.orbit.length },
      payload.orbit.map((o, i) => {
        const projectList = Array.isArray(o.projects) ? o.projects : []
        const nestedStatuses = projectList.flatMap(p => (Array.isArray(p?.statuses) ? p.statuses : []).map(s => ({
          id: s.id,
          name: p.name ? `${p.name} / ${s.name}` : s.name,
        })))
        const nestedLabels = projectList.flatMap(p => (Array.isArray(p?.labels) ? p.labels : []).map(l => ({
          id: l.id,
          name: p.name ? `${p.name} / ${l.name}` : l.name,
        })))
        const states = o.states ?? o.statuses ?? nestedStatuses
        const labels = o.labels ?? nestedLabels
        return h('li', { key: o.slug ?? o.workspaceId ?? o.id ?? i, className: 'ph-res-item' },
          h('div', { className: 'ph-res-row' },
            h('span', { className: 'ph-res-name' }, o.workspaceName ?? o.name ?? o.slug ?? o.id),
            h('div', { className: 'ph-res-tags' },
              o.slug ? h(CopyBadge, { value: o.slug }) : null,
              o.workspaceId ? h(CopyBadge, { value: o.workspaceId }) : null,
              o.id && o.id !== o.workspaceId ? h(CopyBadge, { value: o.id }) : null)),
          h(NamedChipGroup, { heading: t('apiResProjects'), items: o.projects }),
          h(NamedChipGroup, { heading: t('apiResMembers'), items: o.members }),
          h(NamedChipGroup, { heading: t('apiResStates'), items: states }),
          h(NamedChipGroup, { heading: t('apiResLabels'), items: labels }),
          h(NamedChipGroup, { heading: t('apiResChannels'), items: o.channels }))
      })))
  } else if (payload.orbit && typeof payload.orbit === 'object') {
    const o = payload.orbit
    const count = (o.workspaces?.length ?? 0) + (o.projects?.length ?? 0) + (o.states?.length ?? 0) + (o.labels?.length ?? 0) + (o.channels?.length ?? 0)
    cards.push(h(ResourceCard, { key: 'orbit', title: t('apiResOrbit'), count },
      h('li', { className: 'ph-res-item' },
        h(NamedChipGroup, { heading: t('apiResOrbit'), items: o.workspaces }),
        h(NamedChipGroup, { heading: t('apiResProjects'), items: o.projects }),
        h(NamedChipGroup, { heading: t('apiResStates'), items: o.states }),
        h(NamedChipGroup, { heading: t('apiResLabels'), items: o.labels }),
        h(NamedChipGroup, { heading: t('apiResChannels'), items: o.channels }))))
  }

  if (cards.length === 0) {
    return h(JsonBlock, { label: t('api_resources'), payload, defaultOpen: true, truncatedLabel: t('truncated') })
  }

  return h('div', { className: 'ph-stack' },
    h('div', { className: 'ph-res-grid' }, cards),
    h('div', { className: 'ph-actions' },
      h(Button, { size: 'sm', variant: 'ghost', 'aria-expanded': showRaw, onClick: () => setShowRaw(v => !v) },
        t(showRaw ? 'apiHideRawJson' : 'apiShowRawJson'))),
    showRaw ? h(JsonBlock, { label: t('api_resources'), payload, defaultOpen: true, truncatedLabel: t('truncated') }) : null)
}
