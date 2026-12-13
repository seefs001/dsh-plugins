import React from 'react'

const h = React.createElement

export function StickyMorphHeader({
  sentinelRef,
  scrollContainerRef,
  stage,
  identifier,
  title,
  primaryAction,
  primaryActionLabel,
  primaryBusy = false,
  onRunPrimary,
  onCopyId,
  StageIcon,
  Button,
  ShortcutKeys,
  t,
}) {
  const [visible, setVisible] = React.useState(false)

  React.useEffect(() => {
    const sentinel = sentinelRef?.current
    if (!sentinel) {
      setVisible(false)
      return undefined
    }
    const root = scrollContainerRef?.current ?? null
    if (typeof IntersectionObserver === 'function') {
      const observer = new IntersectionObserver(
        entries => {
          const entry = entries[0]
          if (!entry) return
          const rootTop = entry.rootBounds ? entry.rootBounds.top : 0
          setVisible(!entry.isIntersecting && entry.boundingClientRect.top < rootTop + 12)
        },
        { root, threshold: 0 },
      )
      observer.observe(sentinel)
      return () => observer.disconnect()
    }
    if (!root) return undefined
    const onScroll = () => setVisible(root.scrollTop > 56)
    root.addEventListener('scroll', onScroll, { passive: true })
    return () => root.removeEventListener('scroll', onScroll)
  }, [sentinelRef, scrollContainerRef, identifier])

  return h('div', {
    className: `tbd-sticky-bar${visible ? ' is-visible' : ''}`,
    'aria-hidden': !visible,
  },
  h('div', { className: 'tbd-sticky-left' },
    StageIcon
      ? h(StageIcon, { category: stage?.category ?? 'unstarted', color: stage?.color, size: 13 })
      : h('span', { className: 'tbd-sticky-dot', style: { background: stage?.color || 'var(--dsw-alias-label-tertiary)' } }),
    h('button', {
      type: 'button',
      className: 'tbd-sticky-id',
      tabIndex: visible ? 0 : -1,
      'aria-label': `${t('copyId')}: ${identifier}`,
      onClick: onCopyId,
    }, identifier),
    h('span', { className: 'tbd-sticky-title', title }, title)),
  primaryAction && primaryActionLabel ? h('div', { className: 'tbd-sticky-right' },
    Button
      ? h(Button, {
        size: 'sm',
        variant: primaryAction.tone === 'primary' ? 'primary' : 'outline',
        disabled: primaryBusy,
        tabIndex: visible ? 0 : -1,
        onClick: onRunPrimary,
      },
      h('span', null, primaryActionLabel),
      primaryAction.shortcut && ShortcutKeys
        ? h(ShortcutKeys, {
          keys: primaryAction.shortcut,
          className: primaryAction.tone === 'primary' ? 'tbd-primary-kbd is-on-primary' : 'tbd-primary-kbd',
        })
        : null)
      : h('button', {
        type: 'button',
        className: 'tbd-sticky-act',
        disabled: primaryBusy,
        tabIndex: visible ? 0 : -1,
        onClick: onRunPrimary,
      }, primaryActionLabel)) : null)
}
