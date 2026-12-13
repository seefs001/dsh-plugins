import React from 'react'
import {
  Button,
  DisclosureRow,
  IconRefreshOutlineRegular,
  IconSlidersTwoOutlineRegular,
  IconWarningTriangleOutlineRegular,
  Input,
  SegmentedTabs,
  Switch,
  Tag,
} from '@deepseek-ai/dsh-client-ui-primitives'
import {
  ConfirmDialog,
  formatRelTime,
  humanizeEventType,
  NativeSelect,
} from './primitives.js'

const h = React.createElement

function recipientOrigin(value) {
  if (!value?.trim()) return ''
  try {
    const url = new URL(value)
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return url.origin
  } catch {}
  return null
}

export function WebhookTab({ data, app }) {
  const { t, tf, api, applyState, toast, refreshNonce } = app
  const wh = data?.webhook ?? {}

  const [enabled, setEnabled] = React.useState(wh.enabled === true)
  const [url, setUrl] = React.useState(wh.url || '')
  const [authMode, setAuthMode] = React.useState(wh.authMode || 'hmac')
  const [authHeader, setAuthHeader] = React.useState(wh.authHeader || 'Authorization')
  const [signingSecret, setSigningSecret] = React.useState('')
  const [bearerToken, setBearerToken] = React.useState('')
  const [headerValue, setHeaderValue] = React.useState('')
  const [templateText, setTemplateText] = React.useState(() => (wh.template ? JSON.stringify(wh.template, null, 2) : ''))
  const [templateOpen, setTemplateOpen] = React.useState(() => Boolean(wh.template))
  const [saving, setBusy] = React.useState(false)
  const [testing, setTesting] = React.useState(false)
  const [confirmClear, setConfirmClear] = React.useState(false)
  const [formErr, setFormErr] = React.useState('')
  const [logStatus, setLogStatus] = React.useState('all')
  const [logs, setLogs] = React.useState(null)
  const [logsLoading, setLogsLoading] = React.useState(true)
  const [logNonce, setLogNonce] = React.useState(0)

  const busy = saving || testing
  const savedOrigin = recipientOrigin(wh.url)
  const origin = recipientOrigin(url)
  const detached = wh.hasCredentials && (origin !== savedOrigin || wh.credentialsDetached)
  const showSigning = authMode === 'hmac' || authMode === 'hmac+bearer'
  const showBearer = authMode === 'bearer' || authMode === 'hmac+bearer'
  const showCustom = authMode === 'custom_header'
  const missing = (showSigning && !signingSecret.trim()) || (showBearer && !bearerToken.trim()) || (showCustom && !headerValue.trim())
  const blocked = busy || wh.credentialsUnavailable || origin === null || (detached && (!origin || missing))

  const resetSecrets = () => {
    setSigningSecret('')
    setBearerToken('')
    setHeaderValue('')
  }

  const credentialStatus = (key, value) => {
    if (value.trim()) return t('whCredDraft')
    if (wh.credentialsUnavailable || detached) return t('whCredDetached')
    const fallback = key === 'headerValue' && !wh.hasHeaderValue && wh.hasBearerToken
    const source = wh.credentialSources?.[fallback ? 'bearerToken' : key]
    if (!source) return t('whCredNone')
    const label = t(source === 'env' ? 'whCredEnv' : 'whCredSaved')
    return fallback ? tf('whCredFromBearer', { source: label }) : label
  }

  const savedTemplateStr = wh.template ? JSON.stringify(wh.template, null, 2) : ''

  React.useEffect(() => {
    setEnabled(wh.enabled === true)
    setUrl(wh.url || '')
    resetSecrets()
    setAuthMode(wh.authMode || 'hmac')
    setAuthHeader(wh.authHeader || 'Authorization')
    setTemplateText(savedTemplateStr)
  }, [wh.enabled, wh.url, wh.authMode, wh.authHeader, savedTemplateStr])

  React.useEffect(() => {
    let alive = true
    setLogsLoading(true)
    const params = new URLSearchParams({ limit: '40' })
    if (logStatus !== 'all') params.set('status', logStatus)
    api(`event-router/webhook-logs?${params.toString()}`)
      .then(res => { if (alive) setLogs(res) })
      .catch(() => { if (alive) setLogs({ total: 0, items: [] }) })
      .finally(() => { if (alive) setLogsLoading(false) })
    return () => { alive = false }
  }, [api, logStatus, refreshNonce, logNonce])

  const dirty = enabled !== (wh.enabled === true)
    || url.trim() !== (wh.url || '')
    || authMode !== (wh.authMode || 'hmac')
    || authHeader.trim() !== (wh.authHeader || 'Authorization')
    || (showSigning && signingSecret.trim() !== '')
    || (showBearer && bearerToken.trim() !== '')
    || (showCustom && headerValue.trim() !== '')
    || templateText.trim() !== savedTemplateStr.trim()

  const parseTemplate = () => {
    const raw = templateText.trim()
    if (!raw) return { ok: true, value: null }
    try {
      const parsed = JSON.parse(raw)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { ok: false, error: t('whTemplateBadJson') }
      }
      return { ok: true, value: parsed }
    } catch {
      return { ok: false, error: t('whTemplateBadJson') }
    }
  }

  const webhookDraft = template => ({
    url: url.trim(),
    authMode,
    authHeader: authHeader.trim() || 'Authorization',
    template,
    ...(showSigning && signingSecret.trim() ? { signingSecret: signingSecret.trim() } : {}),
    ...(showBearer && bearerToken.trim() ? { bearerToken: bearerToken.trim() } : {}),
    ...(showCustom && headerValue.trim() ? { headerValue: headerValue.trim() } : {}),
  })

  const saveWebhook = async () => {
    setFormErr('')
    const tpl = parseTemplate()
    if (!tpl.ok) {
      setFormErr(tpl.error)
      return
    }
    setBusy(true)
    try {
      const nextState = await api('event-router/webhook', { ...webhookDraft(tpl.value), enabled })
      applyState(nextState)
      resetSecrets()
      toast('ok', t('whSaved'))
    } catch (error) {
      setFormErr(error?.message ?? String(error))
    } finally {
      setBusy(false)
    }
  }

  const resumeWebhook = async () => {
    setBusy(true)
    setFormErr('')
    try {
      const nextState = await api('event-router/mode', {
        mode: data?.mode || 'normal',
        resumeWebhook: true,
        reason: 'Owner resumed webhook',
      })
      applyState(nextState)
      toast('ok', t('webhookResumed'))
      setLogNonce(n => n + 1)
    } catch (error) {
      toast('error', t('errPrefix') + (error?.message ?? String(error)))
    } finally {
      setBusy(false)
    }
  }

  const clearCreds = async () => {
    setConfirmClear(false)
    setBusy(true)
    setFormErr('')
    try {
      const nextState = await api('event-router/webhook', { clearCredentials: true })
      applyState(nextState)
      resetSecrets()
      toast('ok', t('done'))
    } catch (error) {
      setFormErr(error?.message ?? String(error))
    } finally {
      setBusy(false)
    }
  }

  const sendTest = async () => {
    setFormErr('')
    const tpl = parseTemplate()
    if (!tpl.ok) {
      setFormErr(tpl.error)
      return
    }
    setTesting(true)
    try {
      const res = await api('event-router/test-webhook', webhookDraft(tpl.value))
      toast('ok', tf('whTestOk', { ms: res?.latencyMs ?? 0 }))
      setLogNonce(n => n + 1)
    } catch (error) {
      const msg = error?.message ?? String(error)
      setFormErr(msg)
      toast('error', t('errPrefix') + msg)
      setLogNonce(n => n + 1)
    } finally {
      setTesting(false)
    }
  }

  const authOptions = [
    { value: 'hmac', label: t('auth_hmac') },
    { value: 'bearer', label: t('auth_bearer') },
    { value: 'custom_header', label: t('auth_custom_header') },
    { value: 'hmac+bearer', label: t('auth_hmac_bearer') },
  ]

  const needsAuthorization = wh.credentialsUnavailable || wh.credentialsDetached
  const statusTone = wh.paused ? 'danger' : !wh.enabled ? 'quiet' : needsAuthorization ? 'warning' : 'success'
  const statusKey = wh.paused ? 'whStatusPaused' : !wh.enabled ? 'whStatusOff' : needsAuthorization ? 'whStatusBlocked' : 'whStatusOn'
  const logItems = Array.isArray(logs?.items) ? logs.items : []
  const resultRow = (label, entry) => h('div', { className: 'erp-field' },
    h('span', { className: 'erp-label' }, label),
    entry ? h('div', { className: 'erp-titlerow' },
      h(Tag, { tone: entry.status === 'ok' ? 'success' : 'danger' }, t(entry.status === 'ok' ? 'whLogStatusOk' : 'whLogStatusErr')),
      h('span', { className: 'erp-hint' }, [entry.targetHost, formatRelTime(t, tf, entry.ts)].filter(Boolean).join(' · ')))
      : h('span', { className: 'erp-hint' }, t(logsLoading ? 'loading' : 'whNoResult')))

  const recipient = origin === null ? t('whInvalidUrl') : origin || t('whCredNone')

  return h('div', { className: 'erp-stack' },
    wh.paused ? h('div', { className: 'erp-banner', role: 'alert' },
      h('div', { className: 'erp-banner-body' },
        h(IconWarningTriangleOutlineRegular, { size: 15, className: 'erp-banner-ic' }),
        h('span', null, tf('webhookPausedBanner', { reason: wh.pausedReason || wh.lastError || t('webhookPausedFallback') }))),
      h(Button, { variant: 'outline', size: 'sm', disabled: busy, onClick: () => void resumeWebhook() }, t('resumeWebhook'))) : null,

    h('section', { className: 'erp-card' },
      h('div', { className: 'erp-card-head' },
        h('div', { className: 'erp-titlerow' },
          h('h2', { className: 'erp-card-title' }, t('whHealthTitle')),
          h(Tag, { tone: statusTone }, t(statusKey))),
        h('span', { className: 'erp-hint' }, [
          tf('whStats', { ok: wh.totalDelivered ?? 0, fail: wh.totalFailed ?? 0 }),
          wh.lastSuccessAt ? tf('whLastSuccess', { time: formatRelTime(t, tf, wh.lastSuccessAt) }) : '',
        ].filter(Boolean).join(' · '))),

      h('div', { className: 'erp-two-col' },
        resultRow(t('whLastDelivery'), wh.lastDelivery ?? logs?.lastDelivery),
        resultRow(t('whTestResult'), logs?.lastTest)),
      h('div', { className: 'erp-hint' }, t('whTestNote')),

      formErr ? h('div', { className: 'erp-err-box', role: 'alert' }, formErr) : null,

      h('label', { className: 'erp-switch-row' },
        h('span', { className: 'erp-label' }, t('whEnabled')),
        h(Switch, { checked: enabled, disabled: busy, label: t('whEnabled'), onChange: setEnabled })),

      h('div', { className: 'erp-field' },
        h('label', { className: 'erp-label', htmlFor: 'erp-wh-url' }, t('whUrl')),
        h(Input, {
          id: 'erp-wh-url',
          type: 'url',
          value: url,
          disabled: busy,
          placeholder: t('whUrlPh'),
          onChange: e => {
            if (recipientOrigin(e.target.value) !== origin) resetSecrets()
            setUrl(e.target.value)
            setFormErr('')
          },
        }),
        h('div', { className: 'erp-hint', role: 'status' },
          tf('whRecipient', { recipient: origin !== savedOrigin && savedOrigin ? `${savedOrigin} → ${recipient}` : recipient }),
          origin && origin === savedOrigin && url.trim() !== wh.url && !detached ? t('whSameOrigin') : null),
        wh.credentialsUnavailable || detached ? h('div', { className: 'erp-banner', role: 'alert' },
          t(wh.credentialsUnavailable ? 'whUnavailable' : !origin ? 'whDisconnectFirst' : 'whRecipientChanged')) : null),

      h('div', { className: 'erp-field-row' },
        h('span', { className: 'erp-label' }, t('whAuthMode')),
        h(NativeSelect, {
          value: authMode,
          options: authOptions,
          disabled: busy,
          ariaLabel: t('whAuthMode'),
          onChange: setAuthMode,
        })),

      showSigning ? h('div', { className: 'erp-field' },
        h('div', { className: 'erp-field-head' },
          h('label', { className: 'erp-label', htmlFor: 'erp-wh-hmac' }, t('whSigningSecret')),
          h(Tag, { tone: detached && !signingSecret.trim() ? 'warning' : 'neutral' },
            credentialStatus('signingSecret', signingSecret))),
        h(Input, {
          id: 'erp-wh-hmac',
          type: 'password',
          autoComplete: 'new-password',
          value: signingSecret,
          disabled: busy || !origin,
          placeholder: !detached && wh.hasSigningSecret ? t('whSecretPhSet') : t('whSecretPhEmpty'),
          onChange: e => setSigningSecret(e.target.value),
        })) : null,

      showBearer ? h('div', { className: 'erp-field' },
        h('div', { className: 'erp-field-head' },
          h('label', { className: 'erp-label', htmlFor: 'erp-wh-bearer' }, t('whBearerToken')),
          h(Tag, { tone: detached && !bearerToken.trim() ? 'warning' : 'neutral' },
            credentialStatus('bearerToken', bearerToken))),
        h(Input, {
          id: 'erp-wh-bearer',
          type: 'password',
          autoComplete: 'new-password',
          value: bearerToken,
          disabled: busy || !origin,
          placeholder: !detached && wh.hasBearerToken ? t('whSecretPhSet') : t('whSecretPhEmpty'),
          onChange: e => setBearerToken(e.target.value),
        })) : null,

      showCustom ? h('div', { className: 'erp-two-col' },
        h('div', { className: 'erp-field' },
          h('label', { className: 'erp-label', htmlFor: 'erp-wh-hname' }, t('whHeaderName')),
          h(Input, {
            id: 'erp-wh-hname',
            value: authHeader,
            disabled: busy,
            placeholder: 'X-Webhook-Token',
            onChange: e => setAuthHeader(e.target.value),
          })),
        h('div', { className: 'erp-field' },
          h('div', { className: 'erp-field-head' },
            h('label', { className: 'erp-label', htmlFor: 'erp-wh-hval' }, t('whHeaderValue')),
            h(Tag, { tone: detached && !headerValue.trim() ? 'warning' : 'neutral' },
              credentialStatus('headerValue', headerValue))),
          h(Input, {
            id: 'erp-wh-hval',
            type: 'password',
            autoComplete: 'new-password',
            value: headerValue,
            disabled: busy || !origin,
            placeholder: !detached && (wh.hasHeaderValue || wh.hasBearerToken) ? t('whSecretPhSet') : t('whSecretPhEmpty'),
            onChange: e => setHeaderValue(e.target.value),
          }))) : null,

      h('div', { className: 'erp-hint' }, t('whCredNote')),

      h(DisclosureRow, {
        icon: h(IconSlidersTwoOutlineRegular, { size: 14 }),
        title: t('whTemplateTitle'),
        open: templateOpen,
        expandable: true,
        expandOnRowClick: true,
        keepContentWhenOpen: true,
        onToggle: () => setTemplateOpen(v => !v),
      },
      templateOpen ? h('div', { className: 'erp-disc-body' },
        h('div', { className: 'erp-hint' }, t('whTemplateHint')),
        h('textarea', {
          className: 'erp-textarea',
          value: templateText,
          disabled: busy,
          'aria-label': t('whTemplateTitle'),
          placeholder: '{"text": "{{summary}}", "type": "{{type}}"}',
          onChange: e => setTemplateText(e.target.value),
        })) : null),

      h('div', { className: 'erp-actions-row' },
        h(Button, {
          variant: 'primary',
          size: 'sm',
          disabled: blocked || !dirty,
          onClick: () => void saveWebhook(),
        }, saving ? t('saving') : t('whSave')),
        h(Button, {
          variant: 'outline',
          size: 'sm',
          disabled: blocked || !origin,
          onClick: () => void sendTest(),
        }, testing ? t('whTesting') : t('whTest')),
        wh.hasCredentials ? h(Button, {
          variant: 'ghost',
          size: 'sm',
          disabled: busy,
          onClick: () => setConfirmClear(true),
        }, t('whClearCreds')) : null)),

    h('section', { className: 'erp-card' },
      h('div', { className: 'erp-card-head' },
        h('div', { className: 'erp-titlerow' },
          h('h2', { className: 'erp-card-title' }, t('whLogsTitle')),
          logs ? h(Tag, { tone: 'neutral' }, String(logs.total ?? 0)) : null),
        h('div', { className: 'erp-filter-right' },
          h(SegmentedTabs, {
            size: 'sm',
            label: t('whLogsTitle'),
            value: logStatus,
            onChange: setLogStatus,
            items: [
              { value: 'all', label: t('whLogStatusAll') },
              { value: 'ok', label: t('whLogStatusOk') },
              { value: 'error', label: t('whLogStatusErr') },
            ],
          }),
          h(Button, {
            variant: 'outline',
            size: 'sm',
            icon: h(IconRefreshOutlineRegular, { size: 13 }),
            disabled: logsLoading,
            onClick: () => setLogNonce(n => n + 1),
          }, t('refresh')))),
      logsLoading && !logs
        ? h('div', { className: 'erp-hint' }, t('loading'))
        : logItems.length === 0
          ? h('div', { className: 'erp-hint' }, t('whLogsEmpty'))
          : h('div', { className: 'erp-list' }, logItems.map((entry, idx) => h('div', {
              key: `${entry.ts || ''}-${entry.eventId || idx}-${entry.attempt || 1}`,
              className: 'erp-log-row',
            },
            h('div', { className: 'erp-log-left' },
              h(Tag, { tone: entry.status === 'ok' ? 'success' : 'danger' },
                entry.httpStatus ? `HTTP ${entry.httpStatus}` : (entry.status === 'ok' ? t('whLogStatusOk') : t('whLogStatusErr'))),
              h('span', null, (entry.test ?? (entry.type === 'router.webhook.test')) ? t('whTestResult') : humanizeEventType(t, entry.type)),
              entry.targetHost ? h(Tag, { tone: 'quiet' }, entry.targetHost) : null,
              entry.attempt > 1 ? h(Tag, { tone: 'warning' }, tf('whLogAttempt', { n: entry.attempt })) : null),
            h('div', { className: 'erp-log-right' },
              typeof entry.latencyMs === 'number' ? h('span', null, `${entry.latencyMs}ms`) : null,
              h('span', null, formatRelTime(t, tf, entry.ts))),
            entry.error ? h('div', { className: 'erp-log-err' }, entry.error) : null)))),

    h(ConfirmDialog, {
      open: confirmClear,
      title: t('whClearCredsTitle'),
      description: t('whClearCredsDesc'),
      confirmLabel: t('whClearCredsConfirm'),
      cancelLabel: t('cancel'),
      danger: true,
      busy,
      onClose: () => setConfirmClear(false),
      onConfirm: () => void clearCreds(),
    }))
}
