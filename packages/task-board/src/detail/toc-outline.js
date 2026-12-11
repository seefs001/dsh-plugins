import React from 'react'

const h = React.createElement

export function NotionTocOutline({ headings = [], activeIndex = 0, onJump, t }) {
  const [expanded, setExpanded] = React.useState(false)
  if (!Array.isArray(headings) || headings.length <= 3) return null

  const minLevel = headings.reduce((acc, item) => Math.min(acc, item.level || 1), 3)

  return h('nav', {
    className: `tbd-toc${expanded ? ' is-open' : ''}`,
    'aria-label': t('tocAriaLabel'),
    onMouseEnter: () => setExpanded(true),
    onMouseLeave: () => setExpanded(false),
    onFocus: () => setExpanded(true),
    onBlur: e => {
      if (!e.currentTarget.contains(e.relatedTarget)) setExpanded(false)
    },
  },
  h('div', { className: 'tbd-toc-ticks', 'aria-hidden': true },
    headings.map((hd, idx) => {
      const depth = Math.max(0, Math.min(2, (hd.level || 1) - minLevel))
      return h('span', {
        key: `${idx}:${hd.text}`,
        className: `tbd-toc-tick is-d${depth}${idx === activeIndex ? ' is-active' : ''}`,
      })
    })),
  h('div', { className: 'tbd-toc-panel' },
    h('div', { className: 'tbd-toc-head' }, t('tocTitle')),
    h('div', { className: 'tbd-toc-list' },
      headings.map((hd, idx) => {
        const depth = Math.max(0, Math.min(2, (hd.level || 1) - minLevel))
        return h('button', {
          key: `${idx}:${hd.text}`,
          type: 'button',
          className: `tbd-toc-item is-d${depth}${idx === activeIndex ? ' is-active' : ''}`,
          onClick: () => onJump?.(idx),
        }, hd.text)
      }))))
}
