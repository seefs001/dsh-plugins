import React from 'react'
import {
  Button, SegmentedTabs, Tag, Toast,
  IconRefreshOutlineRegular, IconWarningTriangleOutlineRegular,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { ActivityTab, EventRow } from './activity.js'
import { ApiConsole } from './api-console.js'
import { ConnectionHero, Pending, SignIn, Stats } from './connection.js'
import { EN, NS, ZH } from './i18n.js'
import { AppCtx, ConfirmModal, STATE_DOT, STATE_TONE, StatusTag, useResource } from './primitives.js'
import { RunRow, RunsTab } from './runs.js'
import { SetupTab } from './setup.js'
import { copyToClipboard, readStorage, request, writeStorage } from './utils.js'

const h = React.createElement
const TABS = ['overview', 'runs', 'activity', 'api', 'setup']

export function createHubPage(pluginCtx, IconHub, navApi = null) {
  const disposeEn = pluginCtx.locale.register(NS, 'en', EN)
  const disposeZh = pluginCtx.locale.register(NS, 'zh', ZH)
  const t = pluginCtx.locale.bind(NS)
  const tf = (key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), t(key))
  const useLocale = () => React.useSyncExternalStore(fn => pluginCtx.locale.subscribe(fn), () => pluginCtx.locale.getSnapshot())
  const lang = () => (pluginCtx.locale.getSnapshot()?.active === 'zh' ? 'zh-CN' : pluginCtx.locale.getSnapshot()?.active) || undefined
  const fmt = iso => iso ? new Date(iso).toLocaleString(lang()) : t('never')
  const ago = iso => {
    if (!iso) return t('never')
    const seconds = Math.round((Date.parse(iso) - Date.now()) / 1000)
    if (Math.abs(seconds) < 45) return t('justNow')
    const rtf = new Intl.RelativeTimeFormat(lang(), { numeric: 'auto', style: 'short' })
    for (const [unit, size] of [['day', 86400], ['hour', 3600], ['minute', 60]]) {
      if (Math.abs(seconds) >= size) return rtf.format(Math.round(seconds / size), unit)
    }
    return rtf.format(seconds, 'second')
  }
  const openSession = id => pluginCtx.get('uiWorkspace')?.openSession(id)
  const canOpen = () => pluginCtx.get('uiWorkspace') != null
  const diffLabels = () => ({
    codeLabel: t('diffCode'),
    wrapLabel: t('wrap'),
    unwrapLabel: t('unwrap'),
    copy: t('copy'),
    copied: t('copied'),
    collapseAria: t('diffCollapseAria'),
    expandAria: n => tf('diffExpandAria', { n }),
    collapse: t('diffCollapse'),
    expand: n => tf('diffExpand', { n }),
  })

  function Overview({ data, goto }) {
    return h('div', { className: 'ph-stack' },
      h(ConnectionHero, { data }),
      h(Stats, { stats: data.stats, onPick: status => goto('runs', { status }) }),
      h('section', { className: 'ph-box', 'aria-labelledby': 'ph-latest-runs' },
        h('div', { className: 'ph-box-head' },
          h('div', { className: 'ph-box-title' },
            h('h2', { id: 'ph-latest-runs' }, t('latestRuns')),
            h(Tag, { tone: 'neutral' }, data.stats.total)),
          data.stats.total > 0 ? h(Button, { size: 'sm', variant: 'ghost', onClick: () => goto('runs') }, t('viewAll')) : null),
        data.recent.length === 0
          ? h('div', { className: 'ph-empty', style: { border: 0, borderRadius: 0 } }, h(IconHub, { size: 24 }), h('p', null, t('noRuns')))
          : h('ul', { className: 'ph-rows' }, data.recent.map(run => h(RunRow, { key: run.sessionId, run, compact: true })))),
      h('section', { className: 'ph-box', 'aria-labelledby': 'ph-latest-activity' },
        h('div', { className: 'ph-box-head' },
          h('div', { className: 'ph-box-title' },
            h('h2', { id: 'ph-latest-activity' }, t('latestActivity'))),
          data.activity.length > 0 ? h(Button, { size: 'sm', variant: 'ghost', onClick: () => goto('activity') }, t('viewAll')) : null),
        data.activity.length === 0
          ? h('div', { className: 'ph-empty', style: { border: 0, borderRadius: 0, padding: '24px 16px' } }, h('p', null, t('noActivity')))
          : h('div', null, data.activity.map(event => h(EventRow, { key: event.id, event })))))
  }

  let toastSeq = 0

  function HubPage() {
    useLocale()
    const [nonce, setNonce] = React.useState(0)
    const [pollMs, setPollMs] = React.useState(10_000)
    const state = useResource('paseo-hub/state', { n: nonce }, pollMs)
    const data = state.data
    const targetPollMs = data?.state === 'signing_in' || data?.state === 'connecting'
      ? 2_000
      : ((data?.stats?.running ?? 0) > 0 || (data?.stats?.waitingAttention ?? 0) > 0 ? 3_000 : 10_000)
    React.useEffect(() => setPollMs(targetPollMs), [targetPollMs])
    const [tab, setTab] = React.useState(() => readStorage('session', 'paseo-hub:tab', 'overview') || 'overview')
    const [drafts, setDrafts] = React.useState({})
    const [tabArgs, setTabArgs] = React.useState(null)
    const navSeq = React.useSyncExternalStore(
      fn => (navApi?.navStore ? navApi.navStore.subscribe(fn) : () => {}),
      () => (navApi?.navStore ? navApi.navStore.get() : 0),
    )
    const handledNavSeqRef = React.useRef(0)
    React.useEffect(() => {
      if (!navApi?.nav || !(navSeq > handledNavSeqRef.current)) return
      handledNavSeqRef.current = navSeq
      const nextTab = navApi.nav.tab && TABS.includes(navApi.nav.tab) ? navApi.nav.tab : (navApi.nav.trigger ? 'api' : null)
      if (nextTab) {
        writeStorage('session', 'paseo-hub:tab', nextTab)
        setTab(nextTab)
      }
      if (navApi.nav.trigger) setTabArgs({ trigger: navApi.nav.trigger, seq: navSeq })
    }, [navSeq])
    const [dialog, setDialog] = React.useState(null)
    const [toast, setToast] = React.useState(null)
    const [, tick] = React.useReducer(n => n + 1, 0)
    React.useEffect(() => {
      const id = setInterval(() => {
        if (typeof document === 'undefined' || document.visibilityState === 'visible') tick()
      }, 30_000)
      id?.unref?.()
      return () => clearInterval(id)
    }, [])

    const refresh = React.useCallback(() => setNonce(n => n + 1), [])
    const app = React.useMemo(() => {
      const showToast = (tone, text) => setToast({ id: ++toastSeq, tone, text })
      const op = async (payload, label) => {
        try {
          await request('paseo-hub/op', { method: 'POST', body: JSON.stringify(payload) })
          refresh()
          return null
        } catch (error) {
          const message = [label, String(error?.message ?? error)].filter(Boolean).join(': ')
          showToast('error', `${t('opFailed')}: ${message}`)
          return message
        }
      }
      return {
        t,
        tf,
        fmt,
        ago,
        openSession,
        canOpen,
        diffLabels,
        nonce,
        op,
        runOp: async (action, sessionId, label) => {
          const failed = await op({ action, sessionId }, label)
          if (!failed) showToast('ok', `${t(`result_${action}`)}: ${label}`)
          return failed
        },
        confirm: setDialog,
        copy: async text => {
          if (await copyToClipboard(text)) showToast('ok', t('copied'))
          else showToast('error', t('opFailed'))
        },
        goto: (next, args = null) => { writeStorage('session', 'paseo-hub:tab', next); setTab(next); setTabArgs(args) },
      }
    }, [nonce, refresh])

    const enrolled = data?.daemonId != null
    const current = TABS.includes(tab) ? tab : 'overview'
    const tabItems = data ? TABS.map(key => {
      let label = t(`tab_${key}`)
      if (key === 'runs') {
        const runningCount = data.stats.running ?? 0
        const waitingCount = data.stats.waitingAttention ?? 0
        if (runningCount > 0 && waitingCount > 0) label = `${label} (${runningCount} · !${waitingCount})`
        else if (runningCount > 0) label = `${label} (${runningCount})`
        else if (waitingCount > 0) label = `${label} (!${waitingCount})`
      }
      return {
        id: `ph-tab-${key}`,
        panelId: 'ph-tabpanel',
        value: key,
        label,
      }
    }) : []

    return h(AppCtx.Provider, { value: app }, h('div', { className: 'ph-page' },
      h('div', { className: 'ph-inner' },
        h('header', { className: 'ph-head' },
          h('div', { className: 'ph-heading' },
            h('div', { className: 'ph-titlerow' },
              h('h1', { className: 'ph-h1' }, t('panel')),
              data ? h(StatusTag, { tone: STATE_TONE[data.state], dotState: STATE_DOT[data.state], title: data.lastError ?? undefined }, t(`state_${data.state}`)) : null),
            h('p', { className: 'ph-intro' }, t('intro'))),
          h('div', { className: 'ph-toolbar' },
            state.at ? h('span', { className: 'ph-updated', title: fmt(state.at) }, tf('updated', { time: ago(state.at) })) : null,
            h(Button, { size: 'sm', variant: 'outline', icon: h(IconRefreshOutlineRegular, { size: 13 }), 'aria-label': t('refresh'), title: t('refresh'), onClick: refresh }, t('refresh')))),
        state.error ? h('div', { className: 'ph-banner', 'data-tone': 'error', role: 'alert' },
          h(IconWarningTriangleOutlineRegular, { size: 14 }),
          h('p', { className: 'ph-banner-body' }, `${t('loadFailed')}: ${state.error}`),
          h(Button, { size: 'sm', variant: 'outline', onClick: refresh }, t('retry'))) : null,
        data ? h('div', { className: 'ph-tabs' }, h(SegmentedTabs, {
          size: 'sm',
          label: t('tabsLabel'),
          value: current,
          onChange: next => app.goto(next),
          items: tabItems,
        })) : null,
        data ? h('div', { id: 'ph-tabpanel', role: 'tabpanel', 'aria-labelledby': `ph-tab-${current}`, className: 'ph-stack' },
          current === 'overview' && !enrolled && data.state === 'signing_in' ? h(Pending, { data }) : null,
          current === 'overview' && !enrolled && data.state !== 'signing_in' ? h(SignIn, { data }) : null,
          current === 'overview' && enrolled ? h(Overview, { data, goto: app.goto }) : null,
          current === 'runs' ? h(RunsTab, { initial: tabArgs }) : null,
          current === 'activity' ? h(ActivityTab, { initial: tabArgs }) : null,
          current === 'api' ? h(ApiConsole, { data, initial: tabArgs, drafts, setDrafts }) : null,
          current === 'setup' ? h(SetupTab, { data }) : null) : null,
        toast && Toast ? h(Toast, {
          key: toast.id,
          text: toast.text,
          tone: toast.tone === 'ok' ? 'success' : undefined,
          icon: toast.tone === 'error' ? h(IconWarningTriangleOutlineRegular, { size: 15 }) : undefined,
          holdMs: toast.tone === 'error' ? 5000 : 2200,
          onDone: () => setToast(null),
        }) : null),
      dialog ? h(ConfirmModal, { ...dialog, onClose: () => setDialog(null) }) : null))
  }

  return {
    HubPage,
    dispose() {
      disposeEn?.()
      disposeZh?.()
    },
  }
}

export const createPage = createHubPage
export default { createPage: createHubPage, createHubPage }
