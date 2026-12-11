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
  if (!item) return null
  const kindLabel = item.subtype === 'pr' ? 'PR' : 'Issue'
  return h('div', { className: 'tbd-paste-banner', role: 'status' },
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
