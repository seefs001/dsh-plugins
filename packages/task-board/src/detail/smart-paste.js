import React from 'react'

const h = React.createElement

const GITHUB_URL_RE = /https?:\/\/[A-Za-z0-9.-]+\/([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)\/(pull|issues)\/([1-9]\d{0,9})(?:[/?#][^\s]*)?/i

export function extractGithubUrlFromText(raw) {
  const text = String(raw ?? '').trim()
  if (!text || text.includes('\n')) return null
  const match = GITHUB_URL_RE.exec(text)
  if (!match) return null
  let parsed
  try { parsed = new URL(match[0]) } catch { return null }
  if (!/github/i.test(parsed.hostname)) return null
  const owner = match[1]
  const repo = match[2]
  const seg = match[3].toLowerCase()
  const number = match[4]
  const subtype = seg === 'pull' ? 'pr' : 'issue'
  const canonicalUrl = `${parsed.origin}/${owner}/${repo}/${seg}/${number}`
  return {
    url: canonicalUrl,
    owner,
    repo,
    subtype,
    number,
    title: `${owner}/${repo}#${number}`,
  }
}

function computePasteSafeRight() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 18
  const vw = window.innerWidth
  let inset = 0
  for (const el of document.querySelectorAll('[data-rightbar-col], [data-sidebar-right-open], [data-session-panel]:not([data-session-panel-motion="exit"])')) {
    const rect = el.getBoundingClientRect?.()
    if (!rect || rect.width <= 0 || rect.height <= 0 || rect.left <= 0 || rect.left >= vw) continue
    const occupied = vw - rect.left
    if (occupied > 0 && occupied < vw - 160) inset = Math.max(inset, occupied)
  }
  return inset > 0 ? Math.round(inset) + 18 : 18
}

export function SmartPasteBanner({
  item,
  busy = false,
  onAttach,
  onDismiss,
  t,
  tf,
  Button,
  IconLinkOutlineRegular,
  IconCloseOutlineRegular,
}) {
  const [safeRight, setSafeRight] = React.useState(18)
  React.useEffect(() => {
    if (!item || typeof window === 'undefined') return undefined
    const update = () => setSafeRight(computePasteSafeRight())
    update()
    window.addEventListener('resize', update)
    const mo = typeof MutationObserver !== 'undefined' && document.body
      ? new MutationObserver(update)
      : null
    mo?.observe(document.body, { attributes: true, subtree: true, childList: true, attributeFilter: ['data-sidebar-right-open', 'style', 'class'] })
    return () => {
      window.removeEventListener('resize', update)
      mo?.disconnect()
    }
  }, [item])
  if (!item) return null
  const kindLabel = item.subtype === 'pr' ? 'PR' : 'Issue'
  const bannerStyle = safeRight > 18
    ? { right: `${safeRight}px`, maxWidth: `min(420px, calc(100vw - ${safeRight + 24}px))` }
    : undefined
  return h('div', { className: 'tbd-paste-banner', role: 'status', style: bannerStyle },
    h('span', { className: 'tbd-paste-ico', 'aria-hidden': true },
      IconLinkOutlineRegular ? h(IconLinkOutlineRegular, { size: 13 }) : null),
    h('span', { className: 'tbd-paste-copy' },
      tf('smartPasteGithubPrompt', { kind: kindLabel, title: item.title })),
    Button
      ? h(Button, { size: 'sm', variant: 'primary', disabled: busy, onClick: () => onAttach?.(item) }, t('smartPasteAttachBtn'))
      : h('button', { type: 'button', className: 'tbd-paste-act', disabled: busy, onClick: () => onAttach?.(item) }, t('smartPasteAttachBtn')),
    h('button', {
      type: 'button',
      className: 'tbd-paste-close',
      'aria-label': t('close'),
      onClick: onDismiss,
    }, IconCloseOutlineRegular ? h(IconCloseOutlineRegular, { size: 12 }) : '×'))
}
