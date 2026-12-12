import React from 'react'
import {
  Button,
  IconChevronDownOutlineRegular,
  Menu,
  Modal,
} from '@deepseek-ai/dsh-client-ui-primitives'

const h = React.createElement

export const SOURCES = [
  'task-board',
  'paseo-hub',
  'chief-of-staff',
  'memorial',
  'acp-workbench',
  'herdr',
  'session-lifecycle',
  'grok-bot',
  'event-router',
]

export const EVENTS_BY_SOURCE = {
  'task-board': [
    'board.session.needs_attention',
    'board.task.completed',
    'board.session.ready',
    'board.task.unblocked',
    'board.routine.due',
    'board.session.state_changed',
  ],
  'paseo-hub': [
    'paseo.run.attention',
    'paseo.run.failed',
    'paseo.run.finished',
    'paseo.event.custom',
  ],
  'chief-of-staff': [
    'chief-of-staff/desk-mail',
  ],
  memorial: [
    'memorial.created',
    'memorial.decided',
  ],
  'acp-workbench': [
    'acp.interaction.open',
    'acp.interaction.close',
  ],
  herdr: [
    'herdr.attention',
    'herdr.attention.clear',
  ],
  'session-lifecycle': [
    'session.attention.open',
    'session.attention.close',
    'session.turn.error',
    'session.turn.ready',
    'session.turn.start',
  ],
  'grok-bot': [
    'grok.act.approval_required',
    'grok.act.executed',
  ],
  'event-router': [
    'router.webhook.health',
    'router.mode.changed',
  ],
}

export const ALL_EVENT_TYPES = Object.values(EVENTS_BY_SOURCE).flat()

export const EVENT_TO_SOURCE = Object.fromEntries(
  Object.entries(EVENTS_BY_SOURCE).flatMap(([src, list]) => list.map(ev => [ev, src])),
)

export const LEVEL_VALUES = ['wake_owner', 'digest', 'auto_exec', 'silent']

export const LEVEL_TONE = {
  wake_owner: 'danger',
  digest: 'info',
  auto_exec: 'neutral',
  silent: 'quiet',
}

export function useCoarsePointer() {
  const [coarse, setCoarse] = React.useState(() => (
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(hover: none), (pointer: coarse)').matches
      : false
  ))
  React.useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
    const mq = window.matchMedia('(hover: none), (pointer: coarse)')
    const update = () => setCoarse(mq.matches)
    update()
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update)
      return () => mq.removeEventListener('change', update)
    }
    mq.addListener?.(update)
    return () => mq.removeListener?.(update)
  }, [])
  return coarse
}

export const LEVEL_DOT_CLASS = {
  wake_owner: 'is-wake',
  digest: 'is-digest',
  auto_exec: 'is-auto',
  silent: 'is-silent',
}

export const DEFAULT_RULE_IDS = new Set([
  'suppress_non_dispatched_closed_task',
  'suppress_turn_start',
  'auto_exec_clear_and_unblock',
  'wake_on_unconfirmed_paseo_run',
  'wake_on_approval_and_blocking',
  'wake_on_board_needs_attention',
  'digest_on_terminal_and_routine',
])

export const DEDUPE_PRESETS = [30, 60, 180, 300]
export const HOP_PRESETS = [1, 2, 3]
export const DELAY_PRESETS = [0, 3000, 10000, 30000]
export const DISPATCH_LIMIT_PRESETS = [1, 2, 3, 4, 5]
export const HOUR_OPTIONS = Array.from({ length: 24 }, (_, idx) => `${String(idx).padStart(2, '0')}:00`)

export function sourceKey(source) {
  return `src_${String(source || '').replaceAll('-', '_')}`
}

export function eventKey(type) {
  return `ev_${String(type || '').replace(/[./-]+/gu, '_')}`
}

export function humanizeSource(t, source) {
  if (!source || source === 'all') return t('src_all')
  const key = sourceKey(source)
  const label = t(key)
  return label && label !== key ? label : source
}

export function humanizeEventType(t, type) {
  if (!type || type === 'any') return t('ev_any')
  const key = eventKey(type)
  const label = t(key)
  return label && label !== key ? label : type
}

export function humanizeRuleTitle(t, tf, rule) {
  if (typeof rule?.title === 'string' && rule.title.trim()) return rule.title.trim()
  if (DEFAULT_RULE_IDS.has(rule?.id)) {
    const key = `defRule_${rule.id}`
    const label = t(key)
    if (label && label !== key) return label
  }
  const m = rule?.match ?? {}
  const firstType = Array.isArray(m.types) && m.types.length > 0 ? m.types[0] : ''
  const firstSource = Array.isArray(m.sources) && m.sources.length > 0
    ? m.sources[0]
    : (firstType ? (EVENT_TO_SOURCE[firstType] || 'all') : 'all')
  const srcLabel = humanizeSource(t, firstSource)
  if (firstType) {
    const evLabel = humanizeEventType(t, firstType)
    const extra = m.types.length > 1 ? ` +${m.types.length - 1}` : ''
    return tf('ruleTitlePattern', { source: srcLabel, event: `${evLabel}${extra}` })
  }
  return tf('ruleTitleAllPattern', { source: srcLabel })
}

export function humanizeSnoozeTarget(t, snooze) {
  const parts = []
  if (snooze?.source) parts.push(humanizeSource(t, snooze.source))
  if (snooze?.type) parts.push(humanizeEventType(t, snooze.type))
  if (snooze?.entityId) parts.push(snooze.entityId)
  if (snooze?.deskId) parts.push(snooze.deskId)
  if (parts.length > 0) return parts.join(' · ')
  return snooze?.reason || t('snoozeAllMatch')
}

export function formatRelTime(t, tf, tsOrIso) {
  const ms = typeof tsOrIso === 'number' ? tsOrIso : Date.parse(tsOrIso || '')
  if (!Number.isFinite(ms)) return ''
  const diffSec = Math.max(0, Math.round((Date.now() - ms) / 1000))
  if (diffSec < 45) return t('justNow')
  if (diffSec < 60) return tf('agoSec', { n: diffSec })
  const diffMin = Math.round(diffSec / 60)
  if (diffMin < 60) return tf('agoMin', { n: diffMin })
  const diffHr = Math.round(diffMin / 60)
  if (diffHr < 24) return tf('agoHr', { n: diffHr })
  return tf('agoDay', { n: Math.round(diffHr / 24) })
}

export function formatRemaining(t, tf, expiresAt) {
  const ms = Math.max(0, Date.parse(expiresAt || '') - Date.now())
  const totalMin = Math.max(1, Math.ceil(ms / 60_000))
  if (totalMin < 60) return tf('remMin', { n: totalMin })
  const hPart = Math.floor(totalMin / 60)
  const mPart = totalMin % 60
  if (mPart === 0) return tf('remHrOnly', { h: hPart })
  return tf('remHr', { h: hPart, m: mPart })
}

export function NativeSelect({
  value,
  options,
  onChange,
  disabled,
  ariaLabel,
  placeholder,
  className = '',
  maxVisibleRows = 10,
}) {
  const [open, setOpen] = React.useState(false)
  const triggerRef = React.useRef(null)
  const shown = open && !disabled
  const list = Array.isArray(options) ? options : []
  const items = list.map((opt, idx) => (
    opt.type === 'separator' || opt.type === 'label'
      ? { type: opt.type, id: opt.id ?? `${opt.type}-${idx}`, ...(opt.text !== undefined ? { text: opt.text } : {}) }
      : { id: String(opt.value), label: opt.label, ...(opt.disabled ? { disabled: true } : {}) }
  ))
  const selectedId = value == null ? '' : String(value)
  const active = list.find(opt => !opt.type && String(opt.value) === selectedId)
  const displayLabel = active ? active.label : (placeholder ?? selectedId)
  return h(Menu, {
    open: shown,
    onClose: () => setOpen(false),
    items,
    selectedId,
    onSelect: id => {
      setOpen(false)
      triggerRef.current?.focus({ preventScroll: true })
      if (id !== selectedId && typeof onChange === 'function') onChange(id)
    },
    portal: true,
    autoFocus: true,
    minWidthFromAnchor: true,
    maxVisibleRows,
    className: 'erp-select-menu',
    anchor: h(Button, {
      ref: triggerRef,
      variant: 'outline',
      size: 'sm',
      className: `erp-select-btn${className ? ` ${className}` : ''}`,
      disabled: Boolean(disabled),
      'aria-label': ariaLabel,
      'aria-haspopup': 'menu',
      'aria-expanded': shown,
      onClick: () => setOpen(prev => !prev),
    },
    h('span', { className: 'erp-select-label' }, displayLabel),
    h(IconChevronDownOutlineRegular, { size: 14, className: 'erp-select-chev', 'aria-hidden': true })),
  })
}

export function ConfirmDialog({ open, title, description, confirmLabel, cancelLabel, danger = true, busy = false, onClose, onConfirm }) {
  return h(Modal, {
    open: Boolean(open),
    tone: danger ? 'warning' : 'default',
    onClose: () => { if (!busy) onClose?.() },
    title,
    description,
    closeLabel: cancelLabel,
    className: 'erp-modal erp-confirm-modal',
    contentClassName: 'erp-modal-content',
    footer: h(React.Fragment, null,
      h(Button, {
        variant: 'outline',
        disabled: busy,
        'data-modal-autofocus': true,
        onClick: onClose,
      }, cancelLabel),
      h(Button, {
        variant: 'primary',
        className: danger ? 'erp-danger' : '',
        disabled: busy,
        onClick: onConfirm,
      }, confirmLabel)),
  })
}
