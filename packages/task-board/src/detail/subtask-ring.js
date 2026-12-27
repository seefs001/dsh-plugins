import React from 'react'
import { computeDuePresets } from './primary-action.js'

const h = React.createElement

export function SubtaskProgressRing({ done = 0, total = 0, size = 14, className = '' }) {
  const safeTotal = total > 0 ? total : 0
  const safeDone = Math.max(0, Math.min(done, safeTotal))
  const ratio = safeTotal > 0 ? safeDone / safeTotal : 0
  const r = 5.5
  const circ = 2 * Math.PI * r
  const offset = circ * (1 - ratio)
  const complete = safeTotal > 0 && safeDone === safeTotal
  return h('svg', {
    className: `tbd-ring${complete ? ' is-done' : ''}${className ? ` ${className}` : ''}`,
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    'aria-hidden': true,
  },
  h('circle', {
    className: 'tbd-ring-track',
    cx: 8,
    cy: 8,
    r,
    fill: 'none',
    strokeWidth: 1.75,
  }),
  ratio > 0 ? h('circle', {
    className: 'tbd-ring-fill',
    cx: 8,
    cy: 8,
    r,
    fill: 'none',
    strokeWidth: 1.75,
    strokeLinecap: 'round',
    strokeDasharray: circ.toFixed(2),
    strokeDashoffset: offset.toFixed(2),
    transform: 'rotate(-90 8 8)',
  }) : null)
}

export function DueDatePopover({
  value,
  dueTone,
  formattedDue,
  disabled = false,
  compact = false,
  align = 'end',
  onSelectDate,
  onClear,
  t,
  ReactDOM,
  IconClockOutlineRegular,
  IconPlusOutlineRegular,
  IconCloseOutlineRegular,
}) {
  const [open, setOpen] = React.useState(false)
  const [pos, setPos] = React.useState(null)
  const triggerRef = React.useRef(null)
  const popRef = React.useRef(null)
  const presets = React.useMemo(() => computeDuePresets(), [open])

  const updatePos = React.useCallback(() => {
    const el = triggerRef.current
    if (!el || typeof window === 'undefined') return
    const rect = el.getBoundingClientRect()
    const width = 236
    const maxLeft = Math.max(8, window.innerWidth - width - 8)
    const desiredLeft = align === 'start' ? rect.left : (rect.right - width)
    const left = Math.max(8, Math.min(desiredLeft, maxLeft))
    const spaceBelow = window.innerHeight - rect.bottom
    const top = spaceBelow >= 230 ? rect.bottom + 6 : Math.max(8, rect.top - 226)
    const inModal = Boolean(el.closest?.('[role="dialog"], .tbp-modal'))
    setPos({ left, top, inModal })
  }, [align])

  const closePopover = React.useCallback((restoreFocus = false) => {
    setOpen(false)
    if (restoreFocus) triggerRef.current?.focus?.({ preventScroll: true })
  }, [])

  React.useEffect(() => {
    if (!open) return undefined
    updatePos()
    const raf = typeof window !== 'undefined' && window.requestAnimationFrame
      ? window.requestAnimationFrame(() => {
        const first = popRef.current?.querySelector('.tbd-due-preset, button:not(:disabled), input:not(:disabled)')
        if (first && typeof first.focus === 'function') first.focus({ preventScroll: true })
        else popRef.current?.focus?.({ preventScroll: true })
      })
      : 0
    const onDown = e => {
      if (popRef.current?.contains(e.target) || triggerRef.current?.contains(e.target)) return
      closePopover(false)
    }
    const onKey = e => {
      if (e.isComposing || e.keyCode === 229) return
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        closePopover(true)
        return
      }
      if (e.key === 'Tab' && popRef.current) {
        const nodes = [...popRef.current.querySelectorAll('button:not(:disabled), input:not(:disabled), [tabindex]:not([tabindex="-1"])')]
        if (nodes.length === 0) return
        const first = nodes[0]
        const last = nodes[nodes.length - 1]
        const active = typeof document !== 'undefined' ? document.activeElement : null
        if (e.shiftKey) {
          if (active === first || !popRef.current.contains(active)) {
            e.preventDefault()
            last.focus({ preventScroll: true })
          }
        } else if (active === last || !popRef.current.contains(active)) {
          e.preventDefault()
          first.focus({ preventScroll: true })
        }
      }
    }
    const onResize = () => updatePos()
    document.addEventListener('pointerdown', onDown, true)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('resize', onResize)
    return () => {
      if (raf && typeof window !== 'undefined') window.cancelAnimationFrame(raf)
      document.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('resize', onResize)
    }
  }, [open, updatePos, closePopover])

  const pickDate = next => {
    closePopover(true)
    onSelectDate?.(next || null)
  }

  const triggerNode = compact
    ? h('span', { className: `tbp-prop-pill is-due${value ? '' : ' is-empty'}`, 'data-tone': dueTone ?? undefined },
      h('button', {
        ref: triggerRef,
        type: 'button',
        className: 'tbd-due-trigger-inline',
        disabled,
        'aria-haspopup': 'dialog',
        'aria-expanded': open,
        'aria-label': t('propDue'),
        onClick: () => setOpen(v => !v),
      },
      value ? h(IconClockOutlineRegular, { size: 11 }) : h(IconPlusOutlineRegular, { size: 10 }),
      h('span', { className: 'tbd-num' }, formattedDue)),
      value ? h('button', {
        type: 'button',
        className: 'tbp-kv-label-x is-due-x',
        disabled,
        'aria-label': t('clearDue'),
        onClick: e => {
          e.stopPropagation()
          setOpen(false)
          onClear?.()
        },
      }, h(IconCloseOutlineRegular, { size: 9 })) : null)
    : h('div', { className: 'tbp-kv-val tbp-kv-due' },
      h('button', {
        ref: triggerRef,
        type: 'button',
        className: `tbp-kv-due-wrap tbd-due-btn${value ? '' : ' is-empty'}`,
        'data-tone': dueTone ?? undefined,
        disabled,
        'aria-haspopup': 'dialog',
        'aria-expanded': open,
        'aria-label': t('propDue'),
        onClick: () => setOpen(v => !v),
      },
      value ? h(IconClockOutlineRegular, { size: 12 }) : h(IconPlusOutlineRegular, { size: 11 }),
      h('span', { className: 'tbp-kv-text tbd-num' }, formattedDue)),
      value ? h('button', {
        type: 'button',
        className: 'tbp-kv-clear',
        disabled,
        'aria-label': t('clearDue'),
        onClick: e => {
          e.stopPropagation()
          setOpen(false)
          onClear?.()
        },
      }, h(IconCloseOutlineRegular, { size: 11 })) : null)

  const popNode = open ? h('div', {
    ref: popRef,
    className: `tbd-due-pop${pos?.inModal ? ' is-in-modal' : ''}`,
    role: 'dialog',
    tabIndex: -1,
    'aria-label': t('propDue'),
    style: pos ? { left: `${pos.left}px`, top: `${pos.top}px` } : undefined,
  },
  h('div', { className: 'tbd-due-presets' },
    presets.map(preset => h('button', {
      key: preset.key,
      type: 'button',
      className: `tbd-due-preset${value === preset.date ? ' is-active' : ''}`,
      onClick: () => pickDate(preset.date),
    },
    h('span', null, t(preset.labelKey)),
    h('span', { className: 'tbd-due-preset-date' }, preset.date.slice(5)))),
    value ? h('button', {
      type: 'button',
      className: 'tbd-due-preset is-clear',
      onClick: () => {
        closePopover(true)
        onClear?.()
      },
    },
    h('span', null, t('clearDue')),
    h(IconCloseOutlineRegular, { size: 11 })) : null),
  h('div', { className: 'tbd-due-custom' },
    h('label', { className: 'tbd-due-custom-lbl' }, t('dueCustomLabel')),
    h('input', {
      type: 'date',
      className: 'tbd-due-input',
      value: value ?? '',
      disabled,
      'aria-label': t('propDue'),
      onChange: e => pickDate(e.target.value || null),
    }))) : null

  const portalNode = popNode && ReactDOM?.createPortal && typeof document !== 'undefined' && document.body
    ? ReactDOM.createPortal(popNode, document.body)
    : popNode

  return h(React.Fragment, null, triggerNode, portalNode)
}
