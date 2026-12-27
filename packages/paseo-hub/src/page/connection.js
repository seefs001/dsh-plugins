import React from 'react'
import {
  Button, Input, Tag,
  IconCopyOutlineRegular, IconRightUpOutlineRegular, IconWarningTriangleOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { IconChannel, IconLatency, IconMachine, STATE_DOT, STATE_TONE, StatusTag, useApp } from './primitives.js'
import { MACHINE_KINDS, PLATFORM_LABELS, formatLatency, latencyTone } from './utils.js'

const h = React.createElement

export function ConnectionStatusRow({ data }) {
  const { t, fmt } = useApp()
  const host = data.host ?? {}
  const machineKind = MACHINE_KINDS.has(host.machineKind) ? host.machineKind : 'server'
  const osLabel = PLATFORM_LABELS[host.platform] ?? host.platform ?? null
  const hostMeta = [osLabel, host.hostname].filter(Boolean).join(' · ')
  const channel = data.channel ?? null
  const channelKind = channel?.kind === 'local' || channel?.kind === 'tailscale' ? channel.kind : 'direct'
  const channelEndpoint = channel?.endpoint ?? null
  const formattedLatency = data.state === 'connected' ? formatLatency(data.latencyMs) : null
  const tone = data.state === 'connected' ? latencyTone(data.latencyMs) : 'idle'
  const latencyText = data.state === 'connected'
    ? (formattedLatency ?? t('latencyPending'))
    : t('latencyOffline')
  const latencyTitle = data.lastPongAt ? `${t('lastHeartbeat')}: ${fmt(data.lastPongAt)}` : undefined
  return h('div', { className: 'ph-status-row', role: 'group', 'aria-label': t('statusRow') },
    h('span', { className: 'ph-status-item', 'data-part': 'host', title: hostMeta || undefined },
      h(IconMachine, { kind: machineKind, size: 13 }),
      h('span', { className: 'ph-status-strong' }, t(`machine_${machineKind}`)),
      osLabel ? h('span', { className: 'ph-status-muted' }, osLabel) : null,
      osLabel && host.hostname ? h('span', { className: 'ph-sep', 'aria-hidden': true }, '·') : null,
      host.hostname ? h('span', { className: 'ph-status-muted' }, host.hostname) : null),
    channel ? h('span', { className: 'ph-status-item', 'data-part': 'channel', title: channelEndpoint ?? undefined },
      h(IconChannel, { kind: channelKind, size: 12 }),
      h('span', { className: 'ph-status-strong' }, t(`channel_${channelKind}`)),
      channel.protocol ? h('span', { className: 'ph-status-proto' }, channel.protocol) : null,
      channelEndpoint ? h('span', { className: 'ph-status-muted' }, channelEndpoint) : null) : null,
    h('span', { className: 'ph-status-item ph-status-latency', 'data-part': 'latency', 'data-tone': tone, title: latencyTitle },
      h(IconLatency, { size: 12 }),
      h('span', null, `${t('latency')} ${latencyText}`)))
}

export function ConnectionHero({ data }) {
  const { t, tf, fmt, ago, op, confirm, copy } = useApp()
  return h('section', { className: 'ph-hero', 'aria-labelledby': 'ph-conn' },
    h('div', { className: 'ph-hero-top' },
      h('div', { className: 'ph-hero-title' },
        h('div', { className: 'ph-hero-row' },
          h('h2', { className: 'ph-hero-h2', id: 'ph-conn' }, data.slug ?? t('connection')),
          h(StatusTag, { tone: STATE_TONE[data.state], dotState: STATE_DOT[data.state] }, t(`state_${data.state}`))),
        h('a', { className: 'ph-link', href: data.hubOrigin, target: '_blank', rel: 'noreferrer' },
          data.hubOrigin, h(IconRightUpOutlineRegular, { size: 11 }))),
      h('div', { className: 'ph-actions' },
        h('a', { className: 'ph-extbtn', href: data.hubOrigin, target: '_blank', rel: 'noreferrer' },
          t('openHub'), h(IconRightUpOutlineRegular, { size: 12 })),
        data.state === 'connected' ? null : h(Button, { size: 'sm', variant: 'outline', onClick: () => void op({ action: 'reconnect' }) }, t('reconnect')),
        h(Button, {
          size: 'sm', variant: 'ghost', className: 'ph-danger-text',
          onClick: () => confirm({
            title: t('disconnectTitle'), text: tf('disconnectText', { hub: data.hubOrigin }), confirmLabel: t('disconnect'), destructive: true,
            onConfirm: () => op({ action: 'disconnect' }),
          }),
        }, t('disconnect')))),
    h(ConnectionStatusRow, { data }),
    data.lastError ? h('div', { className: 'ph-banner', 'data-tone': data.state === 'revoked' ? 'error' : 'warn', role: 'status' },
      h(IconWarningTriangleOutlineRegular, { size: 14 }),
      h('p', { className: 'ph-banner-body' }, data.lastError)) : null,
    h('dl', { className: 'ph-facts-grid' },
      h('div', { className: 'ph-fact' },
        h('dt', null, t('daemonId')),
        h('dd', { className: 'ph-daemon-id' },
          h('code', { className: 'ph-code', title: data.daemonId }, data.daemonId),
          h(Button, { size: 'sm', variant: 'ghost', icon: h(IconCopyOutlineRegular, { size: 12 }), 'aria-label': t('copy'), title: t('copy'), onClick: () => copy(data.daemonId) }))),
      h('div', { className: 'ph-fact' },
        h('dt', null, t('since')),
        h('dd', { title: fmt(data.connectedAt) }, data.state === 'connected' ? ago(data.connectedAt) : '—')),
      h('div', { className: 'ph-fact' },
        h('dt', null, t('enrolled')),
        h('dd', { title: fmt(data.enrolledAt) }, fmt(data.enrolledAt))),
      h('div', { className: 'ph-fact' },
        h('dt', null, t('permissions')),
        h('dd', null, (data.permissions ?? []).length
          ? (data.permissions ?? []).map(p => h(Tag, { key: p, tone: 'neutral' }, p))
          : '—'))))
}

export function Stats({ stats, onPick }) {
  const { t } = useApp()
  const waiting = stats.waitingAttention ?? 0
  const items = [
    ['total', 'all', stats.total],
    ['running', 'running', stats.running, stats.running > 0 ? 'info' : undefined],
    ...(waiting > 0 ? [['waitingAttention', 'attention', waiting, 'warn']] : []),
    ['finished', 'done', (stats.finished ?? 0) + (stats.completed ?? 0)],
    ['failed', 'failed', stats.failed, stats.failed > 0 ? 'danger' : undefined],
    ['last24h', 'all', stats.last24h],
  ]
  return h('div', { className: 'ph-stats' }, items.map(([key, filter, value, tone]) =>
    h('button', { key, type: 'button', className: 'ph-stat', 'data-tone': tone, onClick: () => onPick(filter) },
      h('span', null, t(`stat_${key}`)), h('b', null, value))))
}

export function SignIn({ data }) {
  const { t, op } = useApp()
  const [origin, setOrigin] = React.useState(() => data.login?.origin ?? data.hubOrigin ?? '')
  const [apiKey, setApiKey] = React.useState('')
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState(null)
  const submit = async e => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const message = await op({ action: 'sign-in', origin, ...(apiKey.trim() ? { apiKey } : {}) })
    setBusy(false)
    setError(message)
  }
  return h('section', { className: 'ph-hero', 'aria-labelledby': 'ph-signin' },
    h('div', { className: 'ph-hero-title' },
      h('h2', { className: 'ph-hero-h2', id: 'ph-signin' }, t('signInTitle')),
      h('p', { className: 'ph-note' }, t('introLong'))),
    h('form', { className: 'ph-form', onSubmit: submit },
      h('div', { className: 'ph-form-grid' },
        h('div', { className: 'ph-field' },
          h('label', { htmlFor: 'ph-signin-origin' }, t('origin')),
          h(Input, { id: 'ph-signin-origin', type: 'url', required: true, placeholder: 'https://hub.example.com', value: origin, autoComplete: 'url', onChange: e => setOrigin(e.target.value) }),
          h('span', { className: 'ph-note' }, t('originHint'))),
        h('div', { className: 'ph-field' },
          h('label', { htmlFor: 'ph-signin-key' }, t('apiKey')),
          h(Input, { id: 'ph-signin-key', type: 'password', value: apiKey, autoComplete: 'off', onChange: e => setApiKey(e.target.value) }),
          h('span', { className: 'ph-note' }, t('apiKeyHint')))),
      error || data.lastError ? h('div', { className: 'ph-banner', 'data-tone': 'error', role: 'alert' },
        h(IconWarningTriangleOutlineRegular, { size: 14 }),
        h('p', { className: 'ph-banner-body' }, error ?? data.lastError)) : null,
      h('div', { className: 'ph-actions' },
        h(Button, { type: 'submit', variant: 'primary', 'data-primary': true, disabled: !origin.trim() || busy, 'aria-busy': busy }, t('signIn')))))
}

export function Pending({ data }) {
  const { t, fmt, ago, op, copy } = useApp()
  const login = data.login
  if (login?.method !== 'browser') {
    return h('section', { className: 'ph-hero', 'aria-live': 'polite' },
      h('div', { className: 'ph-hero-top' },
        h(StatusTag, { tone: 'warning', dotState: 'ongoing' }, t(login?.method === 'starting' ? 'signingIn' : 'enrolling')),
        login?.method === 'starting' ? h(Button, { size: 'sm', variant: 'outline', onClick: () => void op({ action: 'cancel-sign-in' }) }, t('cancel')) : null))
  }
  return h('section', { className: 'ph-hero', 'aria-live': 'polite', 'aria-labelledby': 'ph-pending' },
    h('div', { className: 'ph-hero-row' },
      h('h2', { className: 'ph-hero-h2', id: 'ph-pending' }, t('signingIn')),
      h(StatusTag, { tone: 'warning', dotState: 'ongoing' }, t('state_signing_in'))),
    h('p', { className: 'ph-note' }, t('code')),
    h('div', null,
      h('div', { className: 'ph-usercode-box' },
        h('p', { className: 'ph-usercode' }, login.userCode),
        h(Button, { size: 'sm', variant: 'ghost', icon: h(IconCopyOutlineRegular, { size: 14 }), 'aria-label': t('copyCode'), title: t('copyCode'), onClick: () => copy(login.userCode) }))),
    h('dl', { className: 'ph-facts-grid' },
      h('div', { className: 'ph-fact' }, h('dt', null, t('hub')), h('dd', null, login.origin)),
      h('div', { className: 'ph-fact' }, h('dt', null, t('expires')), h('dd', { title: fmt(login.expiresAt) }, ago(login.expiresAt)))),
    h('div', { className: 'ph-actions' },
      h('a', { className: 'ph-extbtn', 'data-primary': 'true', href: login.verificationUriComplete, target: '_blank', rel: 'noreferrer' },
        t('openApproval'), h(IconRightUpOutlineRegular, { size: 13 })),
      h(Button, { variant: 'outline', onClick: () => void op({ action: 'cancel-sign-in' }) }, t('cancel'))))
}
