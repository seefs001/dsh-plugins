import React from 'react'
import {
  Button,
  IconRefreshOutlineRegular,
  IconRightUpOutlineRegular,
  IconWarningTriangleOutlineRegular,
  isBehindModal,
  SegmentedTabs,
  Tag,
  Toast,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { ActivityTab } from './activity-tab.js'
import { EN, PAGE_NS, ZH } from './i18n.js'
import { ConfirmDialog } from './primitives.js'
import { RulesTab } from './rules-tab.js'
import { WebhookTab } from './webhook-tab.js'

const h = React.createElement
const TABS = ['rules', 'activity', 'webhook']
const MODES = ['normal', 'quiet', 'freeze']

function readStoredTab() {
  try {
    const val = sessionStorage.getItem('event-router:tab')
    return TABS.includes(val) ? val : 'rules'
  } catch {
    return 'rules'
  }
}

function writeStoredTab(val) {
  try { sessionStorage.setItem('event-router:tab', val) } catch {}
}

export function createRouterPage(pluginCtx, IconRouter, hostApi) {
  const disposeEn = pluginCtx.locale.register(PAGE_NS, 'en', EN)
  const disposeZh = pluginCtx.locale.register(PAGE_NS, 'zh', ZH)
  const t = pluginCtx.locale.bind(PAGE_NS)
  const tf = (key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), t(key))

  const { nav, navStore, stateStore, eventStreamStore, api, navigateTargetPanel, openPanel } = hostApi
  let toastSeq = 0
  const noopSub = () => () => {}

  function RouterPage() {
    React.useSyncExternalStore(fn => pluginCtx.locale.subscribe(fn), () => pluginCtx.locale.getSnapshot())
    const snap = React.useSyncExternalStore(stateStore.subscribe, stateStore.getSnapshot)
    const navSeq = React.useSyncExternalStore(navStore.subscribe, navStore.get)
    const streamSeq = React.useSyncExternalStore(
      eventStreamStore?.subscribe ?? noopSub,
      eventStreamStore?.get ?? (() => 0),
    )

    const [tab, setTab] = React.useState(readStoredTab)
    const [tabArgs, setTabArgs] = React.useState(null)
    const [modeBusy, setModeBusy] = React.useState(false)
    const [unlockTarget, setUnlockTarget] = React.useState(null)
    const [toastState, setToastState] = React.useState(null)
    const [refreshNonce, setRefreshNonce] = React.useState(0)
    const [newRuleNonce, setNewRuleNonce] = React.useState(0)
    const handledNavRef = React.useRef(0)
    const handledStreamRef = React.useRef(0)
    const pageRef = React.useRef(null)
    const tabKeyHandlerRef = React.useRef(null)

    React.useEffect(() => {
      if (!(streamSeq > handledStreamRef.current)) return
      handledStreamRef.current = streamSeq
      if (tab === 'activity') setRefreshNonce(n => n + 1)
    }, [streamSeq, tab])

    const [, tick] = React.useReducer(n => n + 1, 0)
    React.useEffect(() => {
      const id = setInterval(() => {
        if (typeof document === 'undefined' || !document.hidden) tick()
      }, 30_000)
      id?.unref?.()
      return () => clearInterval(id)
    }, [])

    React.useEffect(() => {
      if (!(navSeq > handledNavRef.current)) return
      handledNavRef.current = navSeq
      const nextTab = nav.tab && TABS.includes(nav.tab) ? nav.tab : null
      if (nextTab) {
        writeStoredTab(nextTab)
        setTab(nextTab)
      }
      if (nav.source || nav.attention || nav.eventId) {
        setTabArgs({ source: nav.source, attention: nav.attention, eventId: nav.eventId, seq: navSeq })
      }
    }, [navSeq])

    const showToast = React.useCallback((tone, text) => {
      setToastState({ id: ++toastSeq, tone, text })
    }, [])

    const refreshAll = React.useCallback(() => {
      setRefreshNonce(n => n + 1)
      void stateStore.refresh(true)
    }, [])

    const applyMode = React.useCallback(async (nextMode, extra = {}) => {
      setModeBusy(true)
      try {
        const updated = await api('event-router/mode', {
          mode: nextMode,
          reason: extra.reason || 'Owner UI',
          ...(extra.resumeWebhook ? { resumeWebhook: true } : {}),
        })
        stateStore.applyState(updated)
        setRefreshNonce(n => n + 1)
        showToast('ok', extra.resumeWebhook ? t('webhookResumed') : tf('modeChanged', { mode: t(`mode_${nextMode}`) }))
      } catch (error) {
        showToast('error', t('errPrefix') + (error?.message ?? String(error)))
      } finally {
        setModeBusy(false)
      }
    }, [showToast])

    const onSelectMode = next => {
      const currentMode = snap.data?.mode ?? 'normal'
      if (modeBusy || next === currentMode) return
      if (currentMode === 'freeze' && next !== 'freeze') {
        setUnlockTarget(next)
        return
      }
      void applyMode(next)
    }

    const app = React.useMemo(() => ({
      t,
      tf,
      api,
      refreshNonce,
      applyState: next => {
        stateStore.applyState(next)
        setRefreshNonce(n => n + 1)
      },
      toast: showToast,
      postRules: async payload => {
        const res = await api('event-router/rules', payload)
        if (res?.state) stateStore.applyState(res.state)
        else void stateStore.refresh(true)
        return res
      },
      postSnooze: async payload => {
        const res = await api('event-router/snooze', payload)
        if (res?.state) stateStore.applyState(res.state)
        else void stateStore.refresh(true)
        return res
      },
      canOpenSession: () => pluginCtx.get?.('uiWorkspace') != null,
      openEntity: (kind, ref) => {
        if (kind === 'session' && ref?.sessionId) {
          pluginCtx.get?.('uiWorkspace')?.openSession?.(ref.sessionId)
          return
        }
        if (kind === 'task') {
          navigateTargetPanel('task-board', {
            ...(ref?.id ? { taskId: ref.id } : {}),
            ...(ref?.identifier ? { identifier: ref.identifier } : {}),
            ...(ref?.projectId ? { projectId: ref.projectId } : {}),
          })
          return
        }
        if (kind === 'artifact' && ref?.id) {
          navigateTargetPanel('artifacts', { artifactId: ref.id, sessionId: ref.sessionId })
          return
        }
        if (kind === 'run') {
          navigateTargetPanel('paseo-hub', { tab: 'runs' })
        }
      },
    }), [refreshNonce, showToast])

    const data = snap.data
    const mode = data?.mode ?? 'normal'
    const modeTone = mode === 'freeze' ? 'danger' : mode === 'quiet' ? 'warning' : 'success'
    const currentTab = TABS.includes(tab) ? tab : 'rules'

    React.useEffect(() => {
      if (typeof window === 'undefined') return undefined
      const onKeyDown = e => {
        if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return
        if (e.metaKey || e.ctrlKey || e.altKey) return
        const target = e.target
        if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [contenteditable="true"], .ProseMirror, .xterm, button, a, [role="tab"], [role="button"], [role="menuitem"]'))) {
          return
        }
        const root = pageRef.current
        if (!root || root.closest('[inert], [hidden], [aria-hidden="true"]') || !root.getClientRects().length) return
        if ((typeof isBehindModal === 'function' && isBehindModal(root)) || document.querySelector('[role="dialog"][aria-modal="true"], [data-menu-popup], [role="menu"]')) {
          return
        }
        if (e.key === '/' && !e.shiftKey) {
          const searchEl = root.querySelector('.erp-search-in input, input.erp-search-in')
          if (searchEl instanceof HTMLElement && searchEl.getClientRects().length > 0) {
            e.preventDefault()
            searchEl.focus()
            searchEl.select?.()
          }
          return
        }
        if (e.shiftKey) return
        if (e.key === '1' || e.key === '2' || e.key === '3') {
          const next = TABS[Number(e.key) - 1]
          if (next) {
            e.preventDefault()
            writeStoredTab(next)
            setTab(next)
          }
          return
        }
        const k = e.key.toLowerCase()
        if (k === 'n') {
          e.preventDefault()
          if (currentTab !== 'rules') {
            writeStoredTab('rules')
            setTab('rules')
          }
          setNewRuleNonce(n => n + 1)
          return
        }
        if (typeof tabKeyHandlerRef.current === 'function') {
          tabKeyHandlerRef.current(e, root)
        }
      }
      window.addEventListener('keydown', onKeyDown)
      return () => window.removeEventListener('keydown', onKeyDown)
    }, [currentTab])

    const snoozeCount = data?.snoozes?.length ?? 0
    const ruleCount = data?.rules?.length ?? 0

    const tabItems = [
      {
        id: 'erp-tab-rules',
        panelId: 'erp-tabpanel',
        value: 'rules',
        label: snoozeCount > 0
          ? `${t('tab_rules')} (${ruleCount} · ${snoozeCount})`
          : ruleCount > 0
            ? `${t('tab_rules')} (${ruleCount})`
            : t('tab_rules'),
      },
      {
        id: 'erp-tab-activity',
        panelId: 'erp-tabpanel',
        value: 'activity',
        label: t('tab_activity'),
      },
      {
        id: 'erp-tab-webhook',
        panelId: 'erp-tabpanel',
        value: 'webhook',
        label: t('tab_webhook'),
      },
    ]

    return h('main', { className: 'erp-page', ref: pageRef },
      h('div', { className: 'erp-inner' },
        h('header', { className: 'erp-head' },
          h('div', { className: 'erp-heading' },
            h('div', { className: 'erp-titlerow' },
              IconRouter ? h(IconRouter, { size: 18 }) : null,
              h('h1', { className: 'erp-h1' }, t('panel')),
              h(Tag, { tone: modeTone }, t(`mode_${mode}`))),
            h('p', { className: 'erp-intro' }, t('intro'))),
          h('div', { className: 'erp-head-ctl' },
            h(Button, {
              variant: 'outline',
              size: 'sm',
              icon: h(IconRefreshOutlineRegular, { size: 13 }),
              onClick: refreshAll,
            }, t('refresh')))),

        h('section', { className: `erp-mode-bar${mode === 'freeze' ? ' is-freeze' : mode === 'quiet' ? ' is-quiet' : ''}` },
          h('div', { className: 'erp-mode-copy' },
            h('span', { className: 'erp-mode-lbl' }, t('modeLabel')),
            h('span', { className: 'erp-mode-desc' }, t(`modeDesc_${mode}`))),
          h(SegmentedTabs, {
            size: 'sm',
            label: t('modeLabel'),
            value: mode,
            onChange: onSelectMode,
            items: MODES.map(m => ({ value: m, label: t(`mode_${m}`) })),
          })),

        mode === 'freeze' ? h('div', { className: 'erp-banner', role: 'alert' },
          h('div', { className: 'erp-banner-body' },
            h(IconWarningTriangleOutlineRegular, { size: 15, className: 'erp-banner-ic' }),
            h('span', null, t('freezeBanner'))),
          h(Button, {
            variant: 'outline',
            size: 'sm',
            disabled: modeBusy,
            onClick: () => setUnlockTarget('normal'),
          }, t('resumeDispatch'))) : null,

        data?.webhook?.paused ? h('div', { className: 'erp-banner', role: 'alert' },
          h('div', { className: 'erp-banner-body' },
            h(IconWarningTriangleOutlineRegular, { size: 15, className: 'erp-banner-ic' }),
            h('span', null, tf('webhookPausedBanner', { reason: data.webhook.pausedReason || data.webhook.lastError || t('webhookPausedFallback') }))),
          h(Button, {
            variant: 'outline',
            size: 'sm',
            disabled: modeBusy,
            onClick: () => void applyMode(mode, { resumeWebhook: true, reason: 'Owner resumed webhook' }),
          }, t('resumeWebhook'))) : null,

        snap.error && !data ? h('div', { className: 'erp-banner', role: 'alert' },
          h('div', { className: 'erp-banner-body' },
            h(IconWarningTriangleOutlineRegular, { size: 15, className: 'erp-banner-ic' }),
            h('span', null, `${t('loadFailed')}: ${snap.error}`)),
          h(Button, { variant: 'outline', size: 'sm', onClick: refreshAll }, t('retry'))) : null,

        data ? h('div', { className: 'erp-tabs-row' },
          h(SegmentedTabs, {
            size: 'sm',
            label: t('tabsLabel'),
            value: currentTab,
            onChange: next => {
              writeStoredTab(next)
              setTab(next)
            },
            items: tabItems,
          })) : null,

        data ? h('div', {
          id: 'erp-tabpanel',
          role: 'tabpanel',
          'aria-labelledby': `erp-tab-${currentTab}`,
          className: 'erp-stack',
        },
        currentTab === 'rules' ? h(RulesTab, { data, app, newRuleNonce, onConsumeNewRule: () => setNewRuleNonce(0), tabKeyHandlerRef }) : null,
        currentTab === 'activity' ? h(ActivityTab, { data, initial: tabArgs, app, tabKeyHandlerRef }) : null,
        currentTab === 'webhook' ? h(WebhookTab, { data, app }) : null) : (!snap.error ? h('div', { className: 'erp-empty' }, h('p', { className: 'erp-empty-hint' }, t('loading'))) : null),

        toastState && Toast ? h(Toast, {
          key: toastState.id,
          text: toastState.text,
          tone: toastState.tone === 'ok' ? 'success' : undefined,
          icon: toastState.tone === 'error' ? h(IconWarningTriangleOutlineRegular, { size: 15 }) : undefined,
          holdMs: toastState.tone === 'error' ? 4500 : 2200,
          onDone: () => setToastState(null),
        }) : null),

      h(ConfirmDialog, {
        open: unlockTarget !== null,
        title: t('unlockTitle'),
        description: t('unlockDesc'),
        confirmLabel: t('unlockConfirm'),
        cancelLabel: t('cancel'),
        danger: true,
        busy: modeBusy,
        onClose: () => setUnlockTarget(null),
        onConfirm: () => {
          const target = unlockTarget
          setUnlockTarget(null)
          if (target) void applyMode(target)
        },
      }))
  }

  function RouterSettings() {
    React.useSyncExternalStore(fn => pluginCtx.locale.subscribe(fn), () => pluginCtx.locale.getSnapshot())
    const current = React.useSyncExternalStore(stateStore.subscribe, stateStore.getSnapshot)
    const st = current.data
    const [unlockTo, setUnlockTo] = React.useState(null)
    const [busy, setBusy] = React.useState(false)
    const [msg, setMsg] = React.useState(null)

    const setMode = async next => {
      setBusy(true)
      setMsg(null)
      try {
        const updated = await api('event-router/mode', { mode: next, reason: 'Owner UI' })
        stateStore.applyState(updated)
        setMsg({ k: 'ok', s: tf('modeChanged', { mode: t(`mode_${next}`) }) })
      } catch (e) {
        setMsg({ k: 'err', s: t('errPrefix') + e.message })
      } finally {
        setBusy(false)
      }
    }

    const onMode = next => {
      if (!st || busy || next === st.mode) return
      if (st.mode === 'freeze' && next !== 'freeze') setUnlockTo(next)
      else void setMode(next)
    }

    const mode = st?.mode ?? 'normal'
    const tone = mode === 'freeze' ? 'danger' : mode === 'quiet' ? 'warning' : 'success'
    const wh = st?.webhook

    return h('div', { className: 'er-set' },
      h('div', { className: 'er-row' },
        h('div', { className: 'er-min' },
          h('h2', { className: 'er-h2' }, t('panel')),
          h('div', { className: 'er-sub' }, t('intro'))),
        h('div', { className: 'er-act' },
          h(Tag, { tone }, t(`mode_${mode}`)),
          h(Button, {
            variant: 'primary',
            size: 'sm',
            icon: h(IconRightUpOutlineRegular, { size: 14 }),
            onClick: () => openPanel?.({ tab: 'rules' }, true),
          }, t('setOpenPanel')))),
      h('div', { className: 'er-card' },
        h('div', { className: 'er-row' },
          h('span', { className: 'er-lbl' }, t('modeLabel')),
          h(SegmentedTabs, {
            size: 'sm',
            label: t('modeLabel'),
            value: mode,
            onChange: onMode,
            items: MODES.map(v => ({ value: v, label: t(`mode_${v}`) })),
          })),
        h('div', { className: 'er-sub' }, t(`modeDesc_${mode}`))),
      h('div', { className: 'er-card' },
        st === null
          ? h('div', { className: 'er-sub' }, current.error ? t('errPrefix') + current.error : t('loading'))
          : h('div', { className: 'er-row' },
            h('div', { className: 'er-act er-wrap' },
              h(Tag, { tone: 'neutral' }, `${t('setRules')} ${st.counts?.rules ?? 0}`),
              h(Tag, { tone: 'neutral' }, `${t('setSnoozes')} ${st.counts?.snoozes ?? 0}`),
              h(Tag, { tone: wh?.paused ? 'danger' : wh?.enabled ? 'success' : 'quiet' },
                `${t('setWebhook')} · ${t(wh?.paused ? 'setWhPaused' : wh?.enabled ? 'setWhOn' : 'setWhOff')}`)),
            h(Button, {
              variant: 'outline',
              size: 'sm',
              icon: h(IconRefreshOutlineRegular, { size: 14 }),
              disabled: busy,
              onClick: () => void stateStore.refresh(true),
            }, t('refresh')))),
      msg?.k === 'ok' ? h('div', { className: 'er-note ok', role: 'status' }, msg.s) : null,
      msg?.k === 'err' ? h('div', { className: 'er-note err', role: 'alert' }, msg.s) : null,
      h(ConfirmDialog, {
        open: unlockTo !== null,
        title: t('unlockTitle'),
        description: t('unlockDesc'),
        confirmLabel: t('unlockConfirm'),
        cancelLabel: t('cancel'),
        danger: true,
        busy,
        onClose: () => { if (!busy) setUnlockTo(null) },
        onConfirm: () => {
          const target = unlockTo
          setUnlockTo(null)
          if (target) void setMode(target)
        },
      }))
  }

  return {
    RouterPage,
    RouterSettings,
    dispose() {
      disposeEn?.()
      disposeZh?.()
    },
  }
}

export const createPage = createRouterPage
export default { createPage: createRouterPage, createRouterPage }
