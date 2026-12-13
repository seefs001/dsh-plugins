window.__ModuleLoader__.load({
  id: 'dsh-config-backup',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'config-backup'
    const EN = { panel: 'Config backup', loading: 'Loading…', loadFailed: 'Could not load backup page', retry: 'Retry' }
    const ZH = { panel: '配置备份', loading: '正在加载…', loadFailed: '加载配置备份页面失败', retry: '重试加载' }

    function IconArchive({ size = 16 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('rect', { x: 3, y: 4, width: 18, height: 4, rx: 1 }),
        h('path', { d: 'M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8' }),
        h('path', { d: 'M10 12h4' }))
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

    return {
      name: 'dsh-config-backup',
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en: EN, zh: ZH }), 'config-backup: locale')
        const cleanups = []
        ctx.effect(() => () => {
          while (cleanups.length) cleanups.pop()?.()
        }, 'config-backup: cleanup')

        const t = ctx.locale.bind(NS)
        const nav = { tab: null, seq: 0, listeners: new Set() }
        const openBackup = (target = null, switchPanel = true) => {
          const tab = target?.tab === 'import' || target?.tab === 'export' ? target.tab : null
          if (tab) {
            nav.tab = tab
            nav.seq += 1
            for (const fn of nav.listeners) fn()
          }
          if (switchPanel) ctx.get?.('layout')?.selectPanel?.(NS)
        }
        const navBus = getPanelNavBus()
        if (navBus) {
          cleanups.push(navBus.subscribe(NS, entry => {
            openBackup(entry?.target ?? null, true)
            return true
          }))
          const pendingNav = navBus.peek(NS)
          if (pendingNav && Date.now() - pendingNav.ts < 15000) openBackup(pendingNav.target ?? null, false)
        }
        let PageComp = null
        let pagePromise = null
        const listeners = new Set()
        const initPage = mod => {
          if (!PageComp) {
            const built = mod.createConfigBackupPage(ctx, nav)
            PageComp = built.ConfigBackupPage
            if (typeof built.dispose === 'function') cleanups.push(built.dispose)
          }
          return PageComp
        }
        const loadPage = () => {
          if (PageComp) return Promise.resolve(PageComp)
          if (!pagePromise && typeof require.async === 'function') {
            pagePromise = Promise.resolve().then(() => require.async('./client.page.js')).then(mod => {
              const comp = initPage(mod)
              for (const fn of listeners) fn()
              return comp
            }).catch(err => {
              pagePromise = null
              throw err
            })
          }
          return pagePromise
        }
        function PageLoader(props) {
          const [err, setErr] = React.useState(null)
          const [, setTick] = React.useState(0)
          const retry = () => {
            setErr(null)
            loadPage()?.catch(() => setErr(t('loadFailed')))
          }
          React.useEffect(() => {
            const onReady = () => setTick(n => n + 1)
            listeners.add(onReady)
            if (!PageComp) retry()
            return () => { listeners.delete(onReady) }
          }, [])
          if (PageComp) return h(PageComp, props)
          if (err) return h('div', { role: 'alert', style: { padding: 24 } }, err, ' ',
            h(require('@deepseek-ai/dsh-client-ui-primitives').Button, { variant: 'outline', size: 'sm', onClick: retry }, t('retry')))
          return h('div', { style: { padding: 24, color: 'var(--dsw-alias-label-secondary)' } }, t('loading'))
        }
        function LazyConfigBackupPage(props) {
          if (typeof require.syncChunk === 'function') {
            let mod
            try { mod = require.syncChunk('./client.page.js') } catch {}
            if (mod) return initPage(mod)(props)
          }
          return PageComp ? h(PageComp, props) : h(PageLoader, props)
        }

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: NS, locale: NS,
        }, LazyConfigBackupPage))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: NS, order: 90, locale: NS, label: () => t('panel'),
        }, IconArchive))
      },
    }
  },
})
