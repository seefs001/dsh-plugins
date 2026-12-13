window.__ModuleLoader__.load({
  id: 'dsh-event-router',
  factory(require) {
    const React = require('react')
    const {
      Button,
      IconRefreshOutlineRegular,
      IconRightUpOutlineRegular,
      Modal,
      SegmentedTabs,
      Tag,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'event-router'
    const PANEL_ID = 'event-router'

    const en = {
      panel: 'Event Router',
      title: 'Event Router',
      hint: 'Quiet noise, manage routing rules, and control external callbacks.',
      openPanel: 'Open control panel',
      refresh: 'Refresh',
      modeTitle: 'Routing mode',
      normal: 'Normal',
      quiet: 'Focus quiet',
      freeze: 'Pause dispatch',
      desc_normal: 'Normal automated routing with alerts and external callbacks.',
      desc_quiet: 'Holds non-urgent updates and only interrupts for approvals or blockers.',
      desc_freeze: 'Pauses automated handling, external callbacks, and external task dispatch.',
      unlockTitle: 'Resume from paused dispatch?',
      unlockDesc: 'Resuming re-enables automated routing and external callbacks. Confirm only after checking why dispatch was paused.',
      unlockConfirm: 'Confirm resume',
      cancel: 'Cancel',
      rules: 'Rules',
      snoozes: 'Snoozed',
      alerts: 'Needs attention',
      webhook: 'Webhook',
      whOn: 'Active',
      whPaused: 'Paused',
      whOff: 'Off',
      badgeQuiet: 'Quiet',
      badgeFreeze: 'Paused',
      loading: 'Loading…',
      loadFailed: 'Could not load Event Router',
      saved: 'Routing mode updated.',
      errPrefix: 'Failed: ',
      retry: 'Retry',
    }

    const zh = {
      panel: '事件路由',
      title: '事件路由',
      hint: '统一降噪、管理自动化规则并控制外部回调通道。',
      openPanel: '打开控制面板',
      refresh: '刷新',
      modeTitle: '全局模式',
      normal: '正常自动',
      quiet: '专注降噪',
      freeze: '暂停派单',
      desc_normal: '按规则正常分流提醒，并同步投递外部回调。',
      desc_quiet: '仅放行需要你立即拍板或处理的事项，其余归入简报。',
      desc_freeze: '立即停止自动处理、暂停所有外部回调与外部派单操作。',
      unlockTitle: '恢复自动派单？',
      unlockDesc: '解除暂停后将重新启用自动化处理与外部回调，请确认已完成排查。',
      unlockConfirm: '确认恢复',
      cancel: '取消',
      rules: '规则',
      snoozes: '临时静音',
      alerts: '待处理',
      webhook: '外部回调',
      whOn: '运行中',
      whPaused: '异常暂停',
      whOff: '未启用',
      badgeQuiet: '专注',
      badgeFreeze: '暂停',
      loading: '正在加载…',
      loadFailed: '加载事件路由面板失败',
      saved: '运行模式已切换。',
      errPrefix: '操作失败：',
      retry: '重试',
    }

    function IconRouter({ size = 16 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
      h('circle', { cx: 3.5, cy: 8, r: 1.5 }),
      h('circle', { cx: 12.5, cy: 4, r: 1.5 }),
      h('circle', { cx: 12.5, cy: 12, r: 1.5 }),
      h('path', { d: 'M5 8h2c1.2 0 1.8-4 4-4M7 8c1.2 0 1.8 4 4 4' }))
    }

    function getPanelNavBus() {
      const root = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : null)
      if (!root) return null
      const key = Symbol.for('dsh-plugins.panel-nav.v1')
      if (!root[key]) {
        let seq = 0
        const latest = new Map()
        const listeners = new Map()
        root[key] = {
          version: 1,
          navigate(panelId, target = null) {
            if (typeof panelId !== 'string' || !panelId) return { seq: 0, handled: false }
            seq += 1
            const entry = { panelId, target: target && typeof target === 'object' ? { ...target } : null, seq, ts: Date.now() }
            latest.set(panelId, entry)
            let handled = false
            const set = listeners.get(panelId)
            if (set) {
              for (const fn of Array.from(set)) {
                try {
                  if (fn(entry) === true) handled = true
                } catch {}
              }
            }
            return { seq, handled }
          },
          peek(panelId) {
            return latest.get(panelId) ?? null
          },
          subscribe(panelId, fn) {
            if (typeof panelId !== 'string' || !panelId || typeof fn !== 'function') return () => {}
            let set = listeners.get(panelId)
            if (!set) { set = new Set(); listeners.set(panelId, set) }
            set.add(fn)
            return () => {
              set.delete(fn)
              if (set.size === 0) listeners.delete(panelId)
            }
          },
        }
      }
      return root[key]
    }

    async function api(path, body) {
      const init = body !== undefined
        ? {
            method: 'POST',
            headers: { accept: 'application/json', 'content-type': 'application/json' },
            body: JSON.stringify(body),
          }
        : { headers: { accept: 'application/json' } }
      const r = await fetch(path, init)
      let d = null
      try { d = await r.json() } catch {}
      if (!r.ok) throw new Error(d?.message ?? `HTTP ${r.status}`)
      return d
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'event-router: dictionaries')
        const cleanups = []
        ctx.effect(() => () => {
          while (cleanups.length) cleanups.pop()?.()
        }, 'event-router: cleanup')

        const t = ctx.locale.bind(NS)

        let snap = { data: null, error: null, loaded: false, updatedAt: 0 }
        let inflight = null
        const stateListeners = new Set()
        const emitState = next => {
          snap = next
          for (const fn of stateListeners) fn()
        }
        const refreshState = (force = false) => {
          if (inflight && !force) return inflight
          const req = api('event-router/state').then(data => {
            emitState({ data, error: null, loaded: true, updatedAt: Date.now() })
            return data
          }).catch(err => {
            emitState({ ...snap, error: err?.message ?? String(err), loaded: true })
            return null
          }).finally(() => {
            if (inflight === req) inflight = null
          })
          inflight = req
          return req
        }
        const applyState = data => {
          if (!data || typeof data !== 'object') return
          emitState({ data, error: null, loaded: true, updatedAt: Date.now() })
        }

        let pollTimer = null
        const ensurePolling = () => {
          if (pollTimer !== null || stateListeners.size === 0) return
          pollTimer = setInterval(() => {
            if (typeof document !== 'undefined' && document.hidden) return
            if (stateListeners.size === 0) return
            void refreshState(false)
          }, 30_000)
          pollTimer?.unref?.()
        }
        const stopPollingIfIdle = () => {
          if (stateListeners.size === 0 && pollTimer !== null) {
            clearInterval(pollTimer)
            pollTimer = null
          }
        }
        if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
          const onVis = () => {
            if (!document.hidden && stateListeners.size > 0 && Date.now() - snap.updatedAt > 10_000) {
              void refreshState(false)
            }
          }
          document.addEventListener('visibilitychange', onVis)
          cleanups.push(() => document.removeEventListener('visibilitychange', onVis))
        }
        cleanups.push(() => {
          if (pollTimer !== null) {
            clearInterval(pollTimer)
            pollTimer = null
          }
          stateListeners.clear()
        })

        const stateStore = {
          subscribe(fn) {
            stateListeners.add(fn)
            ensurePolling()
            if (!snap.loaded && !inflight) void refreshState(false)
            return () => {
              stateListeners.delete(fn)
              stopPollingIfIdle()
            }
          },
          getSnapshot: () => snap,
          refresh: refreshState,
          applyState,
        }

        const nav = { tab: null, source: null, attention: null, eventId: null, seq: 0, listeners: new Set() }
        const navStore = {
          subscribe: fn => { nav.listeners.add(fn); return () => nav.listeners.delete(fn) },
          get: () => nav.seq,
        }
        const openPanel = (target = null, switchPanel = true) => {
          nav.tab = typeof target?.tab === 'string' && target.tab ? target.tab : null
          nav.source = typeof target?.source === 'string' && target.source ? target.source : null
          nav.attention = typeof target?.attention === 'string' && target.attention ? target.attention : null
          nav.eventId = typeof target?.eventId === 'string' && target.eventId ? target.eventId : null
          nav.seq += 1
          for (const fn of nav.listeners) fn()
          if (switchPanel) ctx.get?.('layout')?.selectPanel?.(PANEL_ID)
        }
        const navBus = getPanelNavBus()
        const navigateTargetPanel = (panelId, target = null) => {
          if (!panelId) return
          const res = getPanelNavBus()?.navigate(panelId, target)
          if (!res?.handled) ctx.get?.('layout')?.selectPanel?.(panelId)
        }
        if (navBus) {
          cleanups.push(navBus.subscribe(PANEL_ID, entry => {
            openPanel(entry?.target ?? null, true)
            return true
          }))
          const pendingNav = navBus.peek(PANEL_ID)
          if (pendingNav && Date.now() - pendingNav.ts < 15_000) openPanel(pendingNav.target ?? null, false)
        }

        function SidebarBadge() {
          React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
          const current = React.useSyncExternalStore(stateStore.subscribe, stateStore.getSnapshot)
          const st = current.data
          if (!st) return null
          if (st.mode === 'freeze') {
            return h('span', { className: 'er-sb-pill is-err', title: t('freeze') }, t('badgeFreeze'))
          }
          if (st.mode === 'quiet') {
            return h('span', { className: 'er-sb-pill is-warn', title: t('quiet') }, t('badgeQuiet'))
          }
          if (st.webhook?.paused) {
            return h('span', { className: 'er-sb-dot is-err', title: t('whPaused'), 'aria-label': t('whPaused') })
          }
          const alerts = st.counts?.activeAlerts ?? 0
          if (alerts > 0) {
            return h('span', { className: 'er-sb-count', title: t('alerts') }, String(alerts > 99 ? '99+' : alerts))
          }
          return null
        }

        function Settings() {
          React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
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
              setMsg({ k: 'ok', s: t('saved') })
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
          const tone = mode === 'freeze' ? 'error' : mode === 'quiet' ? 'warning' : 'success'
          const wh = st?.webhook

          return h('div', { className: 'er-set' },
            h('div', { className: 'er-row' },
              h('div', { className: 'er-min' },
                h('h2', { className: 'er-h2' }, t('title')),
                h('div', { className: 'er-sub' }, t('hint'))),
              h('div', { className: 'er-act' },
                h(Tag, { tone }, t(mode)),
                h(Button, {
                  variant: 'primary',
                  size: 'sm',
                  icon: h(IconRightUpOutlineRegular, { size: 14 }),
                  onClick: () => openPanel({ tab: 'rules' }, true),
                }, t('openPanel')))),
            h('div', { className: 'er-card' },
              h('div', { className: 'er-row' },
                h('span', { className: 'er-lbl' }, t('modeTitle')),
                h(SegmentedTabs, {
                  size: 'sm',
                  label: t('modeTitle'),
                  value: mode,
                  onChange: onMode,
                  items: ['normal', 'quiet', 'freeze'].map(v => ({ value: v, label: t(v) })),
                })),
              h('div', { className: 'er-sub' }, t(`desc_${mode}`))),
            h('div', { className: 'er-card' },
              st === null
                ? h('div', { className: 'er-sub' }, current.error ? t('errPrefix') + current.error : t('loading'))
                : h('div', { className: 'er-row' },
                  h('div', { className: 'er-act er-wrap' },
                    h(Tag, { tone: 'neutral' }, `${t('rules')} ${st.counts?.rules ?? 0}`),
                    h(Tag, { tone: 'neutral' }, `${t('snoozes')} ${st.counts?.snoozes ?? 0}`),
                    h(Tag, { tone: wh?.paused ? 'danger' : wh?.enabled ? 'success' : 'quiet' },
                      `${t('webhook')} · ${t(wh?.paused ? 'whPaused' : wh?.enabled ? 'whOn' : 'whOff')}`)),
                  h(Button, {
                    variant: 'outline',
                    size: 'sm',
                    icon: h(IconRefreshOutlineRegular, { size: 14 }),
                    disabled: busy,
                    onClick: () => void stateStore.refresh(true),
                  }, t('refresh')))),
            msg?.k === 'ok' ? h('div', { className: 'er-note ok', role: 'status' }, msg.s) : null,
            msg?.k === 'err' ? h('div', { className: 'er-note err', role: 'alert' }, msg.s) : null,
            h(Modal, {
              open: unlockTo !== null,
              tone: 'warning',
              onClose: () => { if (!busy) setUnlockTo(null) },
              title: t('unlockTitle'),
              description: t('unlockDesc'),
              closeLabel: t('cancel'),
              footer: h(React.Fragment, null,
                h(Button, { variant: 'outline', disabled: busy, 'data-modal-autofocus': true, onClick: () => setUnlockTo(null) }, t('cancel')),
                h(Button, {
                  variant: 'primary',
                  className: 'er-danger',
                  disabled: busy,
                  onClick: () => {
                    const target = unlockTo
                    setUnlockTo(null)
                    if (target) void setMode(target)
                  },
                }, t('unlockConfirm'))),
            }))
        }

        let PageComp = null
        let pagePromise = null
        const pageListeners = new Set()
        const initPage = mod => {
          if (!PageComp) {
            const factory = mod.createRouterPage ?? mod.createPage ?? mod.default?.createRouterPage ?? mod.default?.createPage
            const built = factory(ctx, IconRouter, { nav, navStore, stateStore, api, navigateTargetPanel })
            PageComp = built.RouterPage
            if (typeof built.dispose === 'function') cleanups.push(built.dispose)
          }
          return PageComp
        }
        const loadPage = () => {
          if (PageComp) return Promise.resolve(PageComp)
          if (!pagePromise && typeof require.async === 'function') {
            pagePromise = require.async('./client.page.js').then(mod => {
              const comp = initPage(mod)
              for (const fn of pageListeners) fn()
              return comp
            }, err => {
              pagePromise = null
              throw err
            })
          }
          return pagePromise
        }
        function PageLoader(props) {
          React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
          const [err, setErr] = React.useState(null)
          const [, setTick] = React.useState(0)
          React.useEffect(() => {
            const onReady = () => setTick(n => n + 1)
            pageListeners.add(onReady)
            if (!PageComp) loadPage()?.catch(e => setErr(e?.message || t('loadFailed')))
            return () => { pageListeners.delete(onReady) }
          }, [])
          if (PageComp) return h(PageComp, props)
          if (err) {
            return h('div', { className: 'er-loader-err', role: 'alert' },
              h('span', null, err),
              h(Button, {
                variant: 'outline',
                size: 'sm',
                onClick: () => {
                  setErr(null)
                  loadPage()?.catch(e => setErr(e?.message || t('loadFailed')))
                },
              }, t('retry')))
          }
          return h('div', { className: 'er-loader' }, t('loading'))
        }
        function LazyRouterPage(props) {
          if (typeof require.syncChunk === 'function') {
            return initPage(require.syncChunk('./client.page.js'))(props)
          }
          return PageComp ? h(PageComp, props) : h(PageLoader, props)
        }

        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, LazyRouterPage))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 44,
          locale: NS,
          label: () => t('panel'),
        }, ({ size }) => h(IconRouter, { size: size ?? 16 })))
        ctx.slots.inject('sidebar.panellist.trailing', () => ctx.slots.register({
          name: 'sidebar.panellist.trailing',
          id: PANEL_ID,
          locale: NS,
        }, SidebarBadge))
        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: NS,
          order: 137,
          label: () => t('title'),
          locale: NS,
        }, Settings))
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: NS,
        }, IconRouter))
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'event-router': {
        text: () => `.er-sb-pill{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:999px;font-size:11px;font-weight:500;line-height:1;white-space:nowrap}.er-sb-pill.is-warn{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 16%,transparent);color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}.er-sb-pill.is-err{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 16%,transparent);color:var(--dsw-alias-state-error-primary)}.er-sb-count{display:inline-flex;align-items:center;justify-content:center;flex:none;min-width:16px;height:16px;padding:0 5px;border-radius:999px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:11px;font-weight:600;line-height:16px;font-variant-numeric:tabular-nums}.er-sb-dot{display:inline-block;width:7px;height:7px;border-radius:999px}.er-sb-dot.is-err{background:var(--dsw-alias-state-error-primary)}.er-loader{padding:24px;color:var(--dsw-alias-label-secondary);font-size:13px}.er-loader-err{display:flex;align-items:center;gap:10px;padding:24px;color:var(--dsw-alias-state-error-primary);font-size:13px}.er-set{display:flex;flex-direction:column;gap:12px;min-width:0;padding:4px 0 28px;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}.er-min{min-width:0}.er-h2{margin:0;font-size:18px;line-height:24px;font-weight:600}.er-sub,.er-note{color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}.er-note.ok{color:var(--dsw-alias-state-success-primary)}.er-note.err{color:var(--dsw-alias-state-error-primary)}.er-card{display:flex;flex-direction:column;gap:10px;padding:14px 16px;border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-card-fill));border:.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2))}.er-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;min-width:0}.er-act{display:flex;align-items:center;gap:8px;flex-shrink:0}.er-wrap{flex-wrap:wrap}.er-lbl{font-weight:500}.er-danger.er-danger{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:color-mix(in srgb,var(--dsw-alias-state-error-primary) 86%,var(--dsw-alias-label-primary));--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color);color:var(--dsw-alias-label-on-color)}@media (pointer:coarse){.er-set button{min-height:44px}}`,
      },
    },
  }),
})
