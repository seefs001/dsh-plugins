import React from 'react'
import { formatDurationCompact } from './primary-action.js'

const h = React.createElement

export function LiveSessionPill({
  taskRt,
  isError,
  sessionId,
  sessionTitle,
  onOpenSession,
  t,
  HoverCard,
  IconNewChatOutlineRegular,
}) {
  const isRunning = taskRt?.state === 'running'
  const isAttn = taskRt?.state === 'needs_attention'
  const active = Boolean((isRunning || isAttn) && sessionId)
  const label = sessionTitle || `${t('sessionUnavailable')} · ${(sessionId || '').replace(/^session-/, '').slice(-6)}`
  const fallbackStartRef = React.useRef({ key: '', ts: 0 })
  const runKey = active && isRunning ? `${sessionId}:running` : ''
  if (runKey) {
    if (fallbackStartRef.current.key !== runKey) {
      fallbackStartRef.current = { key: runKey, ts: Date.now() }
    }
  } else if (fallbackStartRef.current.key) {
    fallbackStartRef.current = { key: '', ts: 0 }
  }
  const serverStart = Number.isFinite(taskRt?.startedAt) && taskRt.startedAt > 0
    ? taskRt.startedAt
    : (Number.isFinite(taskRt?.updatedAt) && taskRt.updatedAt > 0 ? taskRt.updatedAt : null)
  const startedAt = serverStart ?? (fallbackStartRef.current.ts || 0)
  const [elapsedMs, setElapsedMs] = React.useState(() => (isRunning && startedAt > 0 ? Math.max(0, Date.now() - startedAt) : 0))

  React.useEffect(() => {
    if (!isRunning || !active || startedAt <= 0) {
      setElapsedMs(0)
      return undefined
    }
    const sync = () => {
      if (typeof document !== 'undefined' && document.hidden) return
      setElapsedMs(Math.max(0, Date.now() - startedAt))
    }
    sync()
    const id = setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      setElapsedMs(Math.max(0, Date.now() - startedAt))
    }, 1000)
    id?.unref?.()
    const onVis = () => { if (!document.hidden) sync() }
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis)
    return () => {
      clearInterval(id)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis)
    }
  }, [isRunning, active, startedAt])

  if (!active) return null

  const tone = isRunning ? 'running' : (isError ? 'error' : 'warn')
  const reasonLabel = isAttn && taskRt.reason ? t(`reason_${taskRt.reason}`) : ''
  const pillText = isRunning
    ? formatDurationCompact(elapsedMs)
    : (isError ? (reasonLabel || t('livePillError')) : (reasonLabel || t('livePillAttn')))
  const statusHeading = isRunning
    ? t('rt_running')
    : (isError ? t('livePillError') : t('livePillAttn'))

  const anchor = h('button', {
    type: 'button',
    className: `tbd-live-pill is-${tone}`,
    'aria-label': `${statusHeading}: ${label}`,
    onClick: () => onOpenSession?.(sessionId),
  },
  h('span', { className: 'tbd-live-dot', 'aria-hidden': true }),
  h('span', { className: 'tbd-live-txt' }, pillText))

  if (!HoverCard) return anchor

  const content = h('div', { className: 'tbd-live-hc' },
    h('div', { className: 'tbd-live-hc-top' },
      h('span', { className: `tbd-live-dot is-${tone}`, 'aria-hidden': true }),
      h('span', { className: 'tbd-live-hc-state' }, statusHeading),
      isRunning ? h('span', { className: 'tbd-live-hc-time' }, formatDurationCompact(elapsedMs)) : null),
    h('div', { className: 'tbd-live-hc-sess' },
      IconNewChatOutlineRegular ? h(IconNewChatOutlineRegular, { size: 12 }) : null,
      h('span', null, label)),
    taskRt.detail ? h('div', { className: 'tbd-live-hc-detail', title: taskRt.detail }, taskRt.detail) : null,
    h('div', { className: 'tbd-live-hc-hint' }, t('livePillClickHint')))

  return h(HoverCard, {
    inline: true,
    fitContent: true,
    openDelayMs: 260,
    anchor,
    content,
  })
}
