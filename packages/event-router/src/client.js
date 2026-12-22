window.__ModuleLoader__.load({
  id: 'dsh-event-router',
  factory(require) {
    const React = require('react')
    const { Button } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'event-router'
    const PANEL_ID = 'event-router'

    const en = {
      panel: 'Event Router',
      title: 'Event Router',
      quiet: 'Focus quiet',
      freeze: 'Pause dispatch',
      alerts: 'Needs attention',
      whPaused: 'Paused',
      badgeQuiet: 'Quiet',
      badgeFreeze: 'Paused',
      loading: 'Loading…',
      loadFailed: 'Could not load Event Router',
      retry: 'Retry',
    }

    const zh = {
      panel: '事件路由',
      title: '事件路由',
      quiet: '专注降噪',
      freeze: '暂停派单',
      alerts: '待处理',
      whPaused: '异常暂停',
      badgeQuiet: '专注',
      badgeFreeze: '暂停',
      loading: '正在加载…',
      loadFailed: '加载事件路由面板失败',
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

    function getDshFsEventsBus(getFetch) {
      const host = typeof window !== 'undefined' ? window : null
      if (!host) return null
      const key = Symbol.for('dsh-plugins.dsh-fs.client-events.v1')
      const cur = host[key]
      if (cur && cur.version === 1 && typeof cur.subscribe === 'function') {
        if (typeof getFetch === 'function' && typeof cur.setFetch === 'function') cur.setFetch(getFetch)
        return cur
      }
      const subs = new Map()
      let fp = typeof getFetch === 'function' ? getFetch : null
      let ac = null
      let tm = null
      let wait = 1000
      let bound = false
      const any = () => { for (const s of subs.values()) if (s.size) return true; return false }
      const vis = () => typeof document === 'undefined' || document.visibilityState === 'visible'
      const stop = () => {
        if (tm) { clearTimeout(tm); tm = null }
        if (ac) { try { ac.abort() } catch {} ac = null }
      }
      const emit = ev => {
        if (!ev || typeof ev.mount !== 'string') return
        for (const k of [ev.mount, '*']) {
          const s = subs.get(k)
          if (s) for (const fn of s) { try { fn(ev) } catch {} }
        }
      }
      const start = () => {
        if (ac || !any() || !vis()) return
        const fn = (typeof fp === 'function' ? fp() : null) ?? (typeof fetch === 'function' ? fetch : null)
        if (typeof fn !== 'function' || typeof AbortController !== 'function' || typeof TextDecoder !== 'function') return
        const c = new AbortController()
        ac = c
        void (async () => {
          try {
            const res = await fn('dsh-fs/events', { headers: { accept: 'text/event-stream' }, cache: 'no-store', signal: c.signal })
            if (!res?.ok || !res.body?.getReader) throw new Error('stream')
            wait = 1000
            const r = res.body.getReader()
            const dec = new TextDecoder()
            let buf = ''
            try {
              for (;;) {
                const { done, value } = await r.read()
                if (done || c.signal.aborted) break
                buf += dec.decode(value, { stream: true }).replaceAll('\r\n', '\n')
                if (buf.length > 65536) buf = buf.slice(-32768)
                for (let i = buf.indexOf('\n\n'); i >= 0; i = buf.indexOf('\n\n')) {
                  const blk = buf.slice(0, i)
                  buf = buf.slice(i + 2)
                  const data = blk.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).trimStart()).join('\n')
                  if (data) { try { emit(JSON.parse(data)) } catch {} }
                }
              }
            } finally { try { r.releaseLock() } catch {} }
          } catch {} finally {
            if (ac === c) {
              ac = null
              if (!c.signal.aborted && any() && vis() && !tm) {
                const d = wait
                wait = Math.min(wait * 2, 15000)
                tm = setTimeout(() => { tm = null; start() }, d)
              }
            }
          }
        })()
      }
      const onVis = () => { if (vis()) { wait = 1000; start() } else stop() }
      const sync = () => {
        if (any()) {
          if (!bound && typeof document !== 'undefined') { document.addEventListener?.('visibilitychange', onVis); bound = true }
          if (vis()) start()
          else stop()
        } else {
          stop()
          if (bound && typeof document !== 'undefined') { document.removeEventListener?.('visibilitychange', onVis); bound = false }
        }
      }
      const hub = {
        version: 1,
        setFetch(fn) { if (!fp && typeof fn === 'function') fp = fn },
        subscribe(mounts, fn) {
          if (typeof fn !== 'function') return () => {}
          const list = typeof mounts === 'string' ? (mounts ? [mounts] : []) : (Array.isArray(mounts) ? mounts.filter(m => typeof m === 'string' && m) : [])
          if (!list.length) return () => {}
          for (const m of list) {
            let s = subs.get(m)
            if (!s) { s = new Set(); subs.set(m, s) }
            s.add(fn)
          }
          sync()
          return () => {
            for (const m of list) {
              const s = subs.get(m)
              if (s) { s.delete(fn); if (!s.size) subs.delete(m) }
            }
            sync()
          }
        },
      }
      host[key] = hub
      return hub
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
        let statePending = false
        const stateListeners = new Set()
        const emitState = next => {
          snap = next
          for (const fn of stateListeners) fn()
        }
        const refreshState = (force = false) => {
          if (inflight) {
            if (force) statePending = true
            return inflight
          }
          const req = api('event-router/state').then(data => {
            emitState({ data, error: null, loaded: true, updatedAt: Date.now() })
            return data
          }).catch(err => {
            emitState({ ...snap, error: err?.message ?? String(err), loaded: true })
            return null
          }).finally(() => {
            if (inflight === req) inflight = null
            if (statePending) {
              statePending = false
              void refreshState(false)
            }
          })
          inflight = req
          return req
        }
        const applyState = data => {
          if (!data || typeof data !== 'object') return
          emitState({ data, error: null, loaded: true, updatedAt: Date.now() })
        }

        let noticeSnap = { items: [], mode: 'normal', quietHoursActive: false, seq: 0, loaded: false, updatedAt: 0 }
        let noticeInflight = null
        let noticePending = false
        const noticeListeners = new Set()
        const emitNotices = next => {
          noticeSnap = next
          for (const fn of noticeListeners) fn()
          if (snap.data && snap.data.counts && snap.data.counts.activeNotices !== next.items.length) {
            emitState({
              ...snap,
              data: {
                ...snap.data,
                mode: next.mode || snap.data.mode,
                counts: {
                  ...snap.data.counts,
                  activeNotices: next.items.length,
                  activeAlerts: Math.max(snap.data.counts.activeAlerts ?? 0, next.items.length),
                },
              },
            })
          }
        }
        const applyNoticesPayload = res => {
          if (!res || typeof res !== 'object' || !Array.isArray(res.items)) return
          emitNotices({
            items: res.items,
            mode: res.mode || noticeSnap.mode,
            quietHoursActive: res.quietHoursActive === true,
            seq: typeof res.seq === 'number' ? res.seq : noticeSnap.seq,
            loaded: true,
            updatedAt: Date.now(),
          })
        }
        const refreshNotices = (force = false) => {
          if (noticeInflight) {
            if (force) noticePending = true
            return noticeInflight
          }
          const req = api('event-router/notices').then(res => {
            applyNoticesPayload(res)
            return res
          }).catch(() => null).finally(() => {
            if (noticeInflight === req) noticeInflight = null
            if (noticePending) {
              noticePending = false
              void refreshNotices(false)
            }
          })
          noticeInflight = req
          return req
        }
        const runNoticeAction = async payload => {
          const res = await api('event-router/notices/action', payload)
          applyNoticesPayload(res)
          if (payload?.action === 'snooze' && stateListeners.size > 0) void refreshState(true)
          return res
        }

        let eventStreamSeq = 0
        const eventStreamListeners = new Set()
        const bumpEventStream = () => {
          eventStreamSeq += 1
          for (const fn of eventStreamListeners) fn()
        }

        let unsubFsBus = null
        const hasAnySubscriber = () => stateListeners.size > 0 || noticeListeners.size > 0 || eventStreamListeners.size > 0
        const ensureFsSub = () => {
          if (unsubFsBus || !hasAnySubscriber()) return
          const bus = getDshFsEventsBus(() => fetch)
          if (!bus) return
          unsubFsBus = bus.subscribe(['router'], ev => {
            const p = typeof ev?.path === 'string' ? ev.path : ''
            if (p === 'notices') {
              if (noticeListeners.size > 0 || stateListeners.size > 0) void refreshNotices(true)
              return
            }
            if (p === 'events') {
              if (eventStreamListeners.size > 0) bumpEventStream()
              return
            }
            if (stateListeners.size > 0) void refreshState(true)
            if (noticeListeners.size > 0) void refreshNotices(true)
          })
        }
        const stopFsSubIfIdle = () => {
          if (!hasAnySubscriber() && unsubFsBus) {
            unsubFsBus()
            unsubFsBus = null
          }
        }
        if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
          const onVis = () => {
            if (document.hidden) return
            const now = Date.now()
            if (noticeListeners.size > 0 && now - noticeSnap.updatedAt > 3000) void refreshNotices(false)
            if (stateListeners.size > 0 && now - snap.updatedAt > 3000) void refreshState(false)
          }
          document.addEventListener('visibilitychange', onVis)
          cleanups.push(() => document.removeEventListener('visibilitychange', onVis))
        }
        cleanups.push(() => {
          if (unsubFsBus) {
            unsubFsBus()
            unsubFsBus = null
          }
          stateListeners.clear()
          noticeListeners.clear()
          eventStreamListeners.clear()
        })

        const stateStore = {
          subscribe(fn) {
            stateListeners.add(fn)
            ensureFsSub()
            if (!snap.loaded && !inflight) void refreshState(false)
            return () => {
              stateListeners.delete(fn)
              stopFsSubIfIdle()
            }
          },
          getSnapshot: () => snap,
          refresh: refreshState,
          applyState,
        }

        const noticeStore = {
          subscribe(fn) {
            noticeListeners.add(fn)
            ensureFsSub()
            if (!noticeSnap.loaded && !noticeInflight) void refreshNotices(false)
            return () => {
              noticeListeners.delete(fn)
              stopFsSubIfIdle()
            }
          },
          getSnapshot: () => noticeSnap,
          refresh: refreshNotices,
          act: runNoticeAction,
        }

        const eventStreamStore = {
          subscribe(fn) {
            eventStreamListeners.add(fn)
            ensureFsSub()
            return () => {
              eventStreamListeners.delete(fn)
              stopFsSubIfIdle()
            }
          },
          get: () => eventStreamSeq,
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
          if (panelId === 'artifacts') {
            const { artifactId, sessionId } = target ?? {}
            if (typeof artifactId !== 'string' || !/^[\w-]{1,160}$/u.test(artifactId)) return false
            const result = getPanelNavBus()?.navigate('artifacts', { artifactId, sessionId })
            if (!result?.handled) {
              openPanel({ tab: 'activity' })
              return false
            }
            return true
          }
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

        let PageComp = null
        let SettingsComp = null
        let pagePromise = null
        const pageListeners = new Set()
        const initPage = mod => {
          if (!PageComp) {
            const factory = mod.createRouterPage ?? mod.createPage ?? mod.default?.createRouterPage ?? mod.default?.createPage
            const built = factory(ctx, IconRouter, { nav, navStore, stateStore, eventStreamStore, api, navigateTargetPanel, openPanel })
            PageComp = built.RouterPage
            SettingsComp = built.RouterSettings ?? null
            if (typeof built.dispose === 'function') cleanups.push(built.dispose)
          }
          return { PageComp, SettingsComp }
        }
        const loadPage = () => {
          if (PageComp) return Promise.resolve({ PageComp, SettingsComp })
          if (!pagePromise && typeof require.async === 'function') {
            pagePromise = require.async('./client.page.js').then(mod => {
              const res = initPage(mod)
              for (const fn of pageListeners) fn()
              return res
            }, err => {
              pagePromise = null
              throw err
            })
          }
          return pagePromise
        }
        function ChunkLoader({ kind, props }) {
          React.useSyncExternalStore(subscribeLocale, getLocaleSnap)
          const [err, setErr] = React.useState(null)
          const [, setTick] = React.useState(0)
          React.useEffect(() => {
            const onReady = () => setTick(n => n + 1)
            pageListeners.add(onReady)
            if (!PageComp) loadPage()?.catch(e => setErr(e?.message || t('loadFailed')))
            return () => { pageListeners.delete(onReady) }
          }, [])
          const Comp = kind === 'settings' ? SettingsComp : PageComp
          if (Comp) return h(Comp, props)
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
            return initPage(require.syncChunk('./client.page.js')).PageComp(props)
          }
          return PageComp ? h(PageComp, props) : h(ChunkLoader, { kind: 'page', props })
        }
        function LazySettings(props) {
          if (typeof require.syncChunk === 'function') {
            const C = initPage(require.syncChunk('./client.page.js')).SettingsComp
            return C ? C(props) : null
          }
          return SettingsComp ? h(SettingsComp, props) : h(ChunkLoader, { kind: 'settings', props })
        }

        let NoticeDockComp = null
        let noticeMod = null
        let noticeDockPromise = null
        const noticeDockListeners = new Set()
        const initNoticeDock = mod => {
          noticeMod = mod?.default ?? mod ?? noticeMod
          if (!NoticeDockComp) {
            NoticeDockComp = noticeMod?.NoticeDock ?? null
          }
          return NoticeDockComp
        }
        const loadNoticeDock = () => {
          if (NoticeDockComp) return Promise.resolve(NoticeDockComp)
          if (!noticeDockPromise && typeof require.async === 'function') {
            noticeDockPromise = require.async('./client.notice.js').then(mod => {
              const comp = initNoticeDock(mod)
              for (const fn of noticeDockListeners) fn()
              return comp
            }, () => {
              noticeDockPromise = null
              return null
            })
          }
          return noticeDockPromise
        }

        const dockMarkerKey = Symbol.for('dsh-plugins.notice-dock.v1')
        const dockMarker = { version: 1, active: true, handlesHerdr: true }
        if (typeof window !== 'undefined') window[dockMarkerKey] = dockMarker
        cleanups.push(() => {
          if (typeof window !== 'undefined' && window[dockMarkerKey] === dockMarker) {
            delete window[dockMarkerKey]
          }
          noticeDockListeners.clear()
        })

        const clientPresenceId = `er_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
        const readCurrentSessionId = () => {
          const sessionsApi = ctx.get?.('sessions')
          const active = sessionsApi?.activeSessionId?.getSnapshot?.()
          if (typeof active === 'string' && active) return active
          const byId = sessionsApi?.list?.getSnapshot?.()?.byId
          if (byId && typeof byId === 'object') {
            const mains = Object.values(byId).filter(s => (s?.retainedBy?.mainView ?? 0) > 0)
            if (mains.length === 1 && mains[0]?.id) return mains[0].id
          }
          return ''
        }

        const subscribeLocale = fn => ctx.locale.subscribe(fn)
        const getLocaleSnap = () => ctx.locale.getSnapshot()
        const noopUnsub = () => () => {}

        const useFallbackPanelInfo = () => null

        function NoticeDockHost({ usePanelInfo = useFallbackPanelInfo }) {
          const loc = React.useSyncExternalStore(subscribeLocale, getLocaleSnap)
          const nSnap = React.useSyncExternalStore(noticeStore.subscribe, noticeStore.getSnapshot)
          const activePanelId = usePanelInfo(info => info.activePanelId)
          const sessionsApi = ctx.get?.('sessions')
          const activeSessionId = React.useSyncExternalStore(
            React.useCallback(fn => {
              if (typeof sessionsApi?.activeSessionId?.subscribe === 'function') return sessionsApi.activeSessionId.subscribe(fn)
              if (typeof sessionsApi?.list?.subscribe === 'function') return sessionsApi.list.subscribe(fn)
              return noopUnsub()()
            }, [sessionsApi]),
            readCurrentSessionId,
          )
          const [focused, setFocused] = React.useState(() => typeof document === 'undefined' ? true : document.hasFocus?.() !== false)
          const [, setChunkTick] = React.useState(0)

          React.useEffect(() => {
            if (typeof window === 'undefined' || typeof document === 'undefined') return undefined
            let debounce = null
            let renew = null
            const postPresence = (leave = false) => {
              const payload = leave
                ? { clientId: clientPresenceId, action: 'leave' }
                : {
                    clientId: clientPresenceId,
                    visible: document.visibilityState === 'visible',
                    focused: document.visibilityState === 'visible' && document.hasFocus?.() !== false,
                    activePanelId: activePanelId ?? null,
                    activeSessionId: activeSessionId || null,
                  }
              if (leave && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
                try {
                  navigator.sendBeacon('event-router/presence', new Blob([JSON.stringify(payload)], { type: 'application/json' }))
                  return
                } catch {}
              }
              void api('event-router/presence', payload).catch(() => {})
            }
            const syncRenew = () => {
              const isVis = document.visibilityState === 'visible'
              const isFoc = isVis && document.hasFocus?.() !== false
              setFocused(isFoc)
              if (isVis && !renew) {
                renew = setInterval(() => {
                  if (typeof document !== 'undefined' && document.hidden) return
                  postPresence(false)
                }, 45_000)
                renew?.unref?.()
              } else if (!isVis && renew) {
                clearInterval(renew)
                renew = null
              }
            }
            const schedulePresence = () => {
              syncRenew()
              if (debounce) clearTimeout(debounce)
              debounce = setTimeout(() => {
                debounce = null
                postPresence(false)
              }, 300)
            }
            const onLeave = () => postPresence(true)
            syncRenew()
            postPresence(false)
            document.addEventListener('visibilitychange', schedulePresence)
            window.addEventListener('focus', schedulePresence)
            window.addEventListener('blur', schedulePresence)
            window.addEventListener('pagehide', onLeave)
            return () => {
              if (debounce) clearTimeout(debounce)
              if (renew) clearInterval(renew)
              document.removeEventListener('visibilitychange', schedulePresence)
              window.removeEventListener('focus', schedulePresence)
              window.removeEventListener('blur', schedulePresence)
              window.removeEventListener('pagehide', onLeave)
            }
          }, [activePanelId, activeSessionId])

          const visibleNotices = React.useMemo(() => {
            if (!Array.isArray(nSnap.items) || nSnap.items.length === 0) return []
            return nSnap.items.filter(item => {
              if (!item || item.forceShow) return true
              if (item.severity === 'critical' && (item.type === 'grok.act.approval_required' || item.type === 'owner.notice' || item.type.startsWith('router.'))) {
                return true
              }
              if (focused && activePanelId === null && activeSessionId && item.entityRef?.sessionId === activeSessionId) {
                return false
              }
              return true
            })
          }, [nSnap.items, focused, activePanelId, activeSessionId])

          const needDock = visibleNotices.length > 0
          React.useEffect(() => {
            if (!needDock || NoticeDockComp) return undefined
            const onReady = () => setChunkTick(n => n + 1)
            noticeDockListeners.add(onReady)
            void loadNoticeDock()
            return () => { noticeDockListeners.delete(onReady) }
          }, [needDock])

          if (!needDock) return null
          const Comp = NoticeDockComp || (typeof require.syncChunk === 'function' ? initNoticeDock(require.syncChunk('./client.notice.js')) : null)
          if (!Comp) return null
          return h(Comp, {
            notices: visibleNotices,
            mode: nSnap.mode,
            quietHoursActive: nSnap.quietHoursActive,
            activePanelId,
            locale: loc?.active || 'en',
            onAction: noticeStore.act,
            ctx,
            navigateTargetPanel,
            openPanel,
          })
        }

        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, LazyRouterPage))
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay',
          id: 'event-router.notice-dock',
          order: 1045,
          locale: NS,
        }, NoticeDockHost))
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
        }, LazySettings))
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: NS,
        }, IconRouter))

        ctx.inject?.(['chatToolHighlights'], scope => {
          const reg = scope.chatToolHighlights
          if (typeof reg?.register !== 'function') return
          let off = null
          let alive = true
          const attach = () => {
            if (alive && !off && typeof noticeMod?.registerHighlights === 'function') {
              off = noticeMod.registerHighlights(reg, { navigateTargetPanel, openPanel })
            }
          }
          if (!noticeMod && typeof require.syncChunk === 'function') {
            try { initNoticeDock(require.syncChunk('./client.notice.js')) } catch {}
          }
          if (noticeMod) attach()
          else void loadNoticeDock()?.then(attach, () => {})
          scope.effect(() => () => { alive = false; off?.(); off = null })
        })
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'event-router': {
        text: () => `.er-sb-pill{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:999px;corner-shape:round;font-size:11px;font-weight:500;line-height:1;white-space:nowrap}.er-sb-pill.is-warn{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 16%,transparent);color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}.er-sb-pill.is-err{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 16%,transparent);color:var(--dsw-alias-state-error-primary)}.er-sb-count{display:inline-flex;align-items:center;justify-content:center;flex:none;min-width:16px;height:16px;padding:0 5px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:11px;font-weight:600;line-height:16px;font-variant-numeric:tabular-nums}.er-sb-dot{display:inline-block;width:7px;height:7px;border-radius:999px;corner-shape:round}.er-sb-dot.is-err{background:var(--dsw-alias-state-error-primary)}.er-loader{padding:24px;color:var(--dsw-alias-label-secondary);font-size:13px}.er-loader-err{display:flex;align-items:center;gap:10px;padding:24px;color:var(--dsw-alias-state-error-primary);font-size:13px}`,
      },
    },
  }),
})
