import React from 'react'
import { computeLineDiffStats } from './primary-action.js'

const h = React.createElement

export function EvidenceLightbox({
  lightbox,
  onChangeIndex,
  onClose,
  labels,
  t,
  ReactDOM,
  ImageLightbox,
  IconChevronLeftOutlineRegular,
  IconChevronRightOutlineRegular,
}) {
  const items = Array.isArray(lightbox?.items) && lightbox.items.length > 0
    ? lightbox.items
    : (lightbox?.src ? [{ src: lightbox.src, alt: lightbox.alt || '' }] : [])
  const safeIdx = items.length > 0
    ? Math.max(0, Math.min(Number.isInteger(lightbox?.index) ? lightbox.index : 0, items.length - 1))
    : 0
  const multi = items.length > 1

  React.useEffect(() => {
    if (!lightbox || !multi) return undefined
    const onKey = e => {
      if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return
      const target = e.target
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        e.stopPropagation()
        onChangeIndex?.((safeIdx - 1 + items.length) % items.length)
      } else if (e.key === 'ArrowRight') {
        e.preventDefault()
        e.stopPropagation()
        onChangeIndex?.((safeIdx + 1) % items.length)
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [lightbox, multi, safeIdx, items.length, onChangeIndex])

  if (!lightbox || !ImageLightbox || items.length === 0) return null
  const current = items[safeIdx]

  const navBar = multi ? h('div', { className: 'tbd-lb-nav', 'aria-label': t('galleryNavLabel') },
    h('button', {
      type: 'button',
      className: 'tbd-lb-btn',
      'aria-label': t('galleryPrev'),
      onClick: e => {
        e.stopPropagation()
        onChangeIndex?.((safeIdx - 1 + items.length) % items.length)
      },
    }, IconChevronLeftOutlineRegular ? h(IconChevronLeftOutlineRegular, { size: 16 }) : '‹'),
    h('span', { className: 'tbd-lb-count' }, `${safeIdx + 1} / ${items.length}`),
    h('button', {
      type: 'button',
      className: 'tbd-lb-btn',
      'aria-label': t('galleryNext'),
      onClick: e => {
        e.stopPropagation()
        onChangeIndex?.((safeIdx + 1) % items.length)
      },
    }, IconChevronRightOutlineRegular ? h(IconChevronRightOutlineRegular, { size: 16 }) : '›')) : null

  const portaledNav = navBar && ReactDOM?.createPortal && typeof document !== 'undefined' && document.body
    ? ReactDOM.createPortal(navBar, document.body)
    : navBar

  return h(React.Fragment, null,
    h(ImageLightbox, {
      src: current.src,
      alt: current.alt || '',
      labels,
      onClose,
    }),
    portaledNav)
}

function parseLinkBadgeMeta(link) {
  if (!link) return { badge: '', num: '' }
  if (link.kind === 'github') {
    const m = /\/(pull|issues)\/(\d+)/i.exec(link.ref || '')
    if (m) return { badge: m[1].toLowerCase() === 'pull' ? 'PR' : 'Issue', num: `#${m[2]}` }
    const mShort = /#(\d+)$/.exec(link.title || link.ref || '')
    if (mShort) return { badge: link.subtype === 'pr' ? 'PR' : 'GH', num: `#${mShort[1]}` }
    return { badge: 'GH', num: '' }
  }
  if (link.kind === 'memorial') {
    return { badge: link.subtype === 'board' ? 'Board' : 'Memorial', num: '' }
  }
  if (link.kind === 'canvas') {
    return { badge: 'Canvas', num: '' }
  }
  return { badge: '', num: '' }
}

export function RichResourcePill({
  link,
  typeLabel,
  typeTone,
  busy = false,
  onOpen,
  onCopy,
  onPreview,
  onOpenDiff,
  onOpenNative,
  onUnlink,
  t,
  HoverCard,
  Tag,
  Button,
  ResourceIcon,
  PathLabel,
  IconCompareSplitOutlineRegular,
  IconEyeOutlineRegular,
  IconCopyOutlineRegular,
  IconCloseOutlineRegular,
  IconRightUpOutlineRegular,
}) {
  const meta = parseLinkBadgeMeta(link)
  const mainBtn = h('button', {
    type: 'button',
    className: `tbd-res-pill is-${link.kind || 'file'}`,
    onClick: () => onOpen?.(link),
  },
  h('span', { className: 'tbd-res-ico', 'aria-hidden': true },
    h(ResourceIcon, { kind: link.kind, subtype: link.subtype, path: link.ref, size: 13 })),
  meta.num ? h('span', { className: 'tbd-res-num' }, meta.num) : null,
  h('span', { className: 'tbd-res-title' }, link.title || link.ref),
  Tag ? h(Tag, { tone: typeTone }, typeLabel) : h('span', { className: 'tbd-res-badge' }, typeLabel))

  const hoverContent = h('div', { className: 'tbd-res-hc' },
    h('div', { className: 'tbd-res-hc-head' },
      h(ResourceIcon, { kind: link.kind, subtype: link.subtype, path: link.ref, size: 13 }),
      h('span', { className: 'tbd-res-hc-kind' }, typeLabel),
      meta.num ? h('span', { className: 'tbd-res-num' }, meta.num) : null),
    h('div', { className: 'tbd-res-hc-title' }, link.title || link.ref),
    (link.title || link.ref) === link.ref ? null : link.kind === 'file' && PathLabel
      ? h(PathLabel, { path: link.ref, className: 'tbd-res-hc-ref' })
      : h('div', { className: 'tbd-res-hc-ref', title: link.ref }, link.ref),
    h('div', { className: 'tbd-res-hc-acts' },
      onOpenDiff ? (Button
        ? h(Button, { size: 'sm', variant: 'primary', onClick: () => onOpenDiff(link) }, t('patchOpenDiffBtn'))
        : h('button', { type: 'button', className: 'tbd-res-hc-btn', onClick: () => onOpenDiff(link) }, t('patchOpenDiffBtn'))) : null,
      Button
        ? h(Button, { size: 'sm', variant: 'outline', onClick: () => onOpen?.(link) }, t('openLinkBtn'))
        : h('button', { type: 'button', className: 'tbd-res-hc-btn', onClick: () => onOpen?.(link) }, t('openLinkBtn')),
      Button
        ? h(Button, { size: 'sm', variant: 'ghost', onClick: () => onCopy?.(link) }, t('linkCopyPath'))
        : h('button', { type: 'button', className: 'tbd-res-hc-btn', onClick: () => onCopy?.(link) }, t('linkCopyPath'))))

  const pillNode = HoverCard
    ? h(HoverCard, { inline: true, fitContent: true, openDelayMs: 260, anchor: mainBtn, content: hoverContent })
    : mainBtn

  return h('div', { className: 'tbd-res-item' },
    pillNode,
    h('div', { className: 'tbp-row-hover-acts tbd-res-acts' },
      onOpenDiff ? h('button', {
        type: 'button',
        className: 'tbp-btn',
        'data-ghost': 'true',
        'aria-label': t('patchOpenDiffBtn'),
        onClick: () => onOpenDiff(link),
      }, h(IconCompareSplitOutlineRegular || IconEyeOutlineRegular || IconRightUpOutlineRegular, { size: 12 })) : null,
      onOpenNative ? h('button', {
        type: 'button',
        className: 'tbp-btn',
        'data-ghost': 'true',
        'aria-label': t('previewOpenNative'),
        onClick: () => onOpenNative(link),
      }, h(IconEyeOutlineRegular || IconRightUpOutlineRegular, { size: 12 })) : null,
      onPreview ? h('button', {
        type: 'button',
        className: 'tbp-btn',
        'data-ghost': 'true',
        'aria-label': t('linkPreview'),
        onClick: () => onPreview(link),
      }, h(IconRightUpOutlineRegular, { size: 12 })) : null,
      h('button', {
        type: 'button',
        className: 'tbp-btn',
        'data-ghost': 'true',
        'aria-label': t('linkCopyPath'),
        onClick: () => onCopy?.(link),
      }, h(IconCopyOutlineRegular, { size: 12 })),
      h('button', {
        type: 'button',
        className: 'tbp-btn',
        'data-ghost': 'true',
        disabled: busy,
        'aria-label': t('unlink'),
        onClick: () => onUnlink?.(link),
      }, h(IconCloseOutlineRegular, { size: 12 }))))
}

export function SpecRevisionStrip({
  task,
  identifier,
  activeSpecMd,
  hasUnpublished,
  showPublishAction = true,
  syncSpecBusy = false,
  onPublish,
  renderNativeDiff,
  Button,
  IconRefreshOutlineRegular,
  IconChevronDownOutlineRegular,
  IconChevronRightOutlineRegular,
  t,
  tf,
}) {
  const [expanded, setExpanded] = React.useState(false)

  React.useEffect(() => {
    setExpanded(false)
  }, [task?.id, task?.publishedSpecRev])

  if (!hasUnpublished || !task) return null

  const nextRev = Number.isInteger(task.specRev) && task.specRev >= 1 ? task.specRev : 1
  const pubRev = Number.isInteger(task.publishedSpecRev) && task.publishedSpecRev >= 0 ? task.publishedSpecRev : 0
  const currentBody = typeof activeSpecMd === 'string' ? activeSpecMd : (task.description ?? '')
  const prevBody = typeof task.publishedDescription === 'string' ? task.publishedDescription : ''
  const stats = computeLineDiffStats(prevBody, currentBody)
  const diffs = []
  if (typeof task.publishedTitle === 'string' && task.publishedTitle !== task.title) {
    diffs.push({ path: `${identifier} · ${t('fTitle')}`, oldText: task.publishedTitle, newText: task.title })
  }
  if (prevBody !== currentBody) {
    diffs.push({ path: `${identifier} · Spec`, oldText: prevBody, newText: currentBody })
  }

  return h('div', { className: `tbd-rev-strip${expanded ? ' is-open' : ''}` },
    h('div', { className: 'tbd-rev-head' },
      h('button', {
        type: 'button',
        className: 'tbd-rev-toggle',
        'aria-expanded': expanded,
        onClick: () => setExpanded(v => !v),
      },
      h(expanded ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 12 }),
      h('span', { className: 'tbd-rev-dot', 'aria-hidden': true }),
      h('span', { className: 'tbd-rev-lbl', title: tf('specRevUnpublishedStrip', { from: pubRev, to: nextRev }) }, tf('specRevUnpublishedStrip', { from: pubRev, to: nextRev })),
      (stats.added > 0 || stats.removed > 0) ? h('span', { className: 'tbd-rev-stats' },
        h('span', { className: 'tbd-rev-add' }, `+${stats.added}`),
        h('span', { className: 'tbd-rev-del' }, `-${stats.removed}`)) : null),
      h('div', { className: 'tbd-rev-actions' },
        h('button', {
          type: 'button',
          className: 'tbd-rev-diff-btn',
          onClick: () => setExpanded(v => !v),
        }, t(expanded ? 'specHideDiff' : 'specViewDiff')),
        showPublishAction
          ? (Button
            ? h(Button, {
              size: 'sm',
              variant: 'outline',
              disabled: syncSpecBusy,
              icon: h(IconRefreshOutlineRegular, { size: 12 }),
              onClick: onPublish,
            }, t('syncSpecBtn'))
            : h('button', {
              type: 'button',
              className: 'tbd-rev-pub-btn',
              disabled: syncSpecBusy,
              onClick: onPublish,
            }, t('syncSpecBtn')))
          : null)),
    expanded ? h('div', { className: 'tbd-rev-diff-body' },
      diffs.length > 0 && typeof renderNativeDiff === 'function'
        ? renderNativeDiff(diffs, 16)
        : h('div', { className: 'tbd-rev-nodiff' }, t('specRevNoLineDiff'))) : null)
}
