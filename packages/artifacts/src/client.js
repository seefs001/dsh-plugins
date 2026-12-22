window.__ModuleLoader__.load({
  id: 'dsh-artifacts',
  factory(require) {
    const React = require('react')
    const { createElement: h, useState, useEffect, useSyncExternalStore } = React
    const { Button, Tooltip } = require('@deepseek-ai/dsh-client-ui-primitives')
    const PANEL_ID = 'artifacts'
    const TAB = 'dsh-artifacts'
    const valid = id => typeof id === 'string' && /^[\w-]{1,160}$/.test(id)

    async function request(action, data, signal) {
      const response = await fetch('artifacts/op', {
        method: 'POST', signal, headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action, ...data }),
      })
      const value = await response.json()
      if (!response.ok) throw new Error(value.error || 'HTTP ' + response.status)
      return value
    }

    function Mark({ size = 18 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', strokeWidth: 1.25, strokeLinejoin: 'round', strokeLinecap: 'round', 'aria-hidden': true },
        h('path', { d: 'M2 6 10 2l8 4-8 4zM10 2l.6 4.5L18 6M2 10l8 4 8-4M2 14l8 4 8-4' }))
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

    function activeSession(ctx) {
      const sessions = ctx.get?.('sessions')
      const id = sessions?.activeSessionId?.getSnapshot?.()
      if (id) return id
      const main = Object.values(sessions?.list?.getSnapshot?.()?.byId || {}).filter(s => s.retainedBy?.mainView)
      return main.length === 1 ? main[0].id : null
    }

    function channel(sessionId) {
      const listeners = new Set()
      let state = null
      let pending
      let notify
      function refresh(delivered) {
        if (delivered) notify = delivered
        pending?.abort()
        const controller = new AbortController()
        pending = controller
        const update = value => {
          if (controller.signal.aborted) return
          state = value
          listeners.forEach(fn => fn())
        }
        request('info', { sessionId }, controller.signal).then(value => {
          update(value)
          if (controller.signal.aborted) return
          const callback = notify
          notify = null
          callback?.(value.items[0])
        }, error => {
          if (!controller.signal.aborted) notify = null
          update({ error })
        })
      }
      return {
        refresh,
        read: () => state,
        subscribe(fn) {
          listeners.add(fn)
          if (listeners.size === 1) refresh()
          return () => {
            listeners.delete(fn)
            if (!listeners.size) {
              if (!notify) pending?.abort()
              state = null
            }
          }
        },
      }
    }

    function deliveryTarget({ id, rev, updatedAt }) {
      return { id, rev: Number.isSafeInteger(rev) && rev > 0 ? rev : undefined, updatedAt }
    }

    function Card({ item, open, zh }) {
      const { id, title, rev, taskId, sources = [] } = item
      const data = sources.length ? (zh ? '请求 ' + sources.length + ' 项数据' : sources.length + ' data requests') : ''
      return h('button', { type: 'button', className: 'sfa-delivery', onClick: open },
        h(Mark, { size: 24 }),
        h('span', null, h('strong', null, title || id),
          h('small', null, [zh ? '叠作' : 'Foldwork', deliveryTarget(item).rev ? (zh ? '交付版 v' : 'Delivered v') + rev : '', taskId, data].filter(Boolean).join(' · '))),
        h('span', null, zh ? '打开' : 'Open'))
    }

    const Viewer = React.lazy?.(() => require.async('./client.viewer.js').then(mod => ({ default: mod.Viewer })))

    return {
      inject: ['slots', 'locale', 'layout', 'remote', 'remote.commands', 'remote.session', 'theme'],
      apply(ctx) {
        const label = () => ctx.locale.getSnapshot().active.startsWith('zh') ? '作品' : 'Artifacts'
        const useZh = () => useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot().active).startsWith('zh')
        const channels = new Map()
        const listeners = new Set()
        let side = null
        let selected = null
        const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn) }
        const main = target => {
          selected = target
          listeners.forEach(fn => fn())
          ctx.layout.selectPanel(PANEL_ID)
        }
        let openId = 0
        const open = params => {
          const target = { ...params, openId: ++openId }
          if (side && target.sessionId && (!activeSession(ctx) || activeSession(ctx) === target.sessionId)) {
            side.openTab(TAB, { params: target })
          } else main(target)
        }
        const bus = getPanelNavBus()
        if (bus) ctx.effect(() => bus.subscribe(PANEL_ID, ({ target }) => {
          if (target?.artifactId && !valid(target.artifactId)) return false
          main({ id: target?.artifactId, sessionId: target?.sessionId || activeSession(ctx) })
          return true
        }))
        ctx.on('command/executed', (sessionId, name, result) => {
          if (name !== 'artifact' || result.kind !== 'success') return
          const match = /\/a\/([\w-]{1,160})(?:\?revision=([1-9]\d*))?$/.exec(result.text)
          open({ sessionId, id: match?.[1], rev: match?.[2] ? Number(match[2]) : undefined })
        })

        ctx.effect(() => {
          const sessions = ctx.get?.('sessions')
          if (!sessions?.binding) return
          let feed, off
          function bind() {
            const sessionId = activeSession(ctx)
            const next = sessionId && sessions.binding(sessionId)?.eventSource
            if (next === feed) return
            off?.()
            feed = next
            if (!feed) return
            let opened
            const calls = new Set()
            off = feed.subscribe(() => {
              const { change } = feed.getSnapshot()
              if (change.kind === 'replace') channels.get(sessionId)?.refresh()
              if (change.kind !== 'append') return
              for (const { event } of change.entries) {
                const { type, data } = event
                if (type === 'tool/call' && data.name === 'artifact_present') calls.add(data.callId)
                const delivery = type === 'tool/ptc-dispatch' ? data.name === 'artifact_present' && !data.isError :
                  type === 'tool/result' && calls.delete(data.message.toolCallId) && !data.message.isError
                if (!delivery && type !== 'turn/end') continue
                const ch = getChannel(sessionId)
                ch.refresh(item => {
                  if (!item || (!delivery && item.turn !== data.turn) || opened === item.updatedAt) return
                  opened = item.updatedAt
                  if (feed === next && !document.hidden && valid(item.id) && activeSession(ctx) === sessionId) {
                    open({ ...deliveryTarget(item), sessionId })
                  }
                })
              }
            })
          }
          const list = sessions.list.subscribe(bind)
          const active = sessions.activeSessionId?.subscribe(bind)
          bind()
          return () => { list(); active?.(); off?.(); feed = null }
        })

        function getChannel(sessionId) {
          if (!channels.has(sessionId)) channels.set(sessionId, channel(sessionId))
          return channels.get(sessionId)
        }
        function useDeliveries(sessionId) {
          const ch = getChannel(sessionId)
          return useSyncExternalStore(ch.subscribe, ch.read)
        }
        function Turn({ sessionId, turn }) {
          const zh = useZh()
          const info = useDeliveries(sessionId)
          return info?.items?.filter(row => row.turn === turn.turn).map(item =>
            h(Card, { key: item.id, item, zh, open: () => open({ ...deliveryTarget(item), sessionId }) })) || null
        }
        function Surface({ target, close, compact }) {
          const zh = useZh()
          const { sessionId } = target
          const info = useDeliveries(sessionId)
          const [selection, select] = useState(target)
          const { id, rev, updatedAt, live } = selection
          const revision = live ? undefined : rev
          const status = text => h('div', { className: 'sfa-empty', role: 'status' }, text)
          if (!info) return h('section', null, status(zh ? '正在准备…' : 'Preparing…'))
          if (info.error) return h('section', null, status(info.error.message),
            h(Button, { onClick: () => getChannel(sessionId).refresh() }, zh ? '重试' : 'Retry'))
          const rows = info.items
          const item = rows.find(row => row.id === id && (!revision || row.updatedAt === updatedAt)) || selection
          const url = info.origin + (id ? '/a/' + id : '') + (revision ? '?revision=' + revision : '')
          const switchLabel = revision
            ? (zh ? '切换到实时最新版' : 'Switch to live version')
            : (zh ? '返回交付版 v' : 'Back to delivered v') + rev
          return h('section', { className: 'sfa-root' },
            h('header', null,
              id && rows.length ? h(Button, { variant: 'ghost', size: 'sm', onClick: () => select({}) }, zh ? '交付记录' : 'Deliveries') : null,
              h('strong', null, item.title || (id || (zh ? '本次会话' : 'In this chat'))),
              rev && h(Button, { variant: 'outline', size: 'sm', onClick: () => select({ ...selection, live: !live }) }, switchLabel),
              h('a', { href: url, target: '_blank', rel: 'noreferrer' }, zh ? '在网站打开' : 'Open on web'),
              h(Button, { variant: 'ghost', size: 'sm', onClick: close }, zh ? '关闭' : 'Close')),
            id ? h(React.Suspense, { fallback: status(zh ? '正在打开…' : 'Opening…') },
              h(Viewer, { key: [id, item.updatedAt, revision].join(':'), ctx, item, zh, sessionId, request, url, revision,
                mode: item.mode || (compact ? 'compact' : 'full') })) :
              h('div', { className: 'sfa-history' }, rows.length
                ? rows.map(row => h(Card, { key: row.id + ':' + row.updatedAt, item: row, zh, open: () => select(deliveryTarget(row)) }))
                : status(zh ? '还没有交付的作品。试试让助手「把这次分析做成交互图」。' : 'No deliveries yet. Ask your assistant to turn the analysis into an interactive diagram.')))
        }
        function Main({ useSessions }) {
          const sessionId = useSessions(s => Object.values(s.byId || {}).find(row => row.retainedBy?.mainView)?.id)
          const target = useSyncExternalStore(subscribe, () => selected) || { sessionId }
          useEffect(() => () => { if (selected === target) selected = null }, [target])
          return h(Surface, { key: JSON.stringify(target), target, close: () => ctx.layout.selectPanel(null) })
        }
        function Pane({ sessionId, useTabInfo }) {
          const params = useTabInfo().tab.navigation?.params || {}
          const target = { ...deliveryTarget(params), sessionId: params.sessionId || sessionId, openId: params.openId }
          return h(Surface, { key: JSON.stringify(target), target, compact: true, close: () => ctx.layout.closeRightbar() })
        }
        function Action({ sessionId }) {
          const zh = useZh()
          const title = zh ? '查看叠作会话作品' : 'View Foldwork deliveries'
          return h(Tooltip, { label: title, side: 'top', portal: true },
            h(Button, { variant: 'ghost', size: 'sm', 'aria-label': title, icon: h(Mark), onClick: () => open({ sessionId }) }))
        }
        ctx.inject(['sidebarRight', 'sidebarRightTabs'], scope => {
          scope.effect(() => scope.sidebarRightTabs.register({ id: TAB, kind: TAB, title: label }))
          scope.effect(() => { side = scope.sidebarRight; return () => { side = null } })
          for (const [name, component] of [['sidebar.right.pane.tab', Pane], ['sidebar.right.pane.tab.title', () => label()]]) {
            scope.slots.inject(name, () => scope.slots.register({ name, key: TAB }, component))
          }
        })
        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID }, Main))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 34, label }, Mark))
        ctx.slots.inject('conversation.chat.assistant-actions', () => ctx.slots.register({ name: 'conversation.chat.assistant-actions', id: PANEL_ID, order: 35 }, Action))
        ctx.slots.inject('conversation.chat.turnTail', () => ctx.slots.register({ name: 'conversation.chat.turnTail', id: PANEL_ID, order: 35 }, Turn))
      },
    }
  },
  meta: () => ({ stylesheets: { 'client.css': { text: () => `
.sfa-root{display:flex;flex-direction:column;height:100%;min-height:0;min-width:0;color:var(--dsw-alias-label-primary);font-size:14px}
.sfa-root header,.sfa-bar{display:flex;align-items:center;gap:8px;padding:8px 12px;flex-wrap:wrap}
.sfa-root header{border-bottom:.5px solid var(--dsw-alias-border-l1)}
.sfa-root header strong{flex:1;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:65px}
.sfa-root header a{color:var(--dsw-alias-label-secondary);font-size:12px;text-decoration:none;padding:4px 8px;border-radius:var(--dsw-radius-xs);transition:background-color 120ms ease,color 120ms ease}
.sfa-root header a:focus-visible,.sfa-delivery:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
@media(hover:hover){.sfa-root header a:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.sfa-delivery:hover{background:var(--dsw-alias-card-fill-hover);border-color:var(--dsw-alias-border-l3)}.sfa-delivery:hover span:last-child{color:var(--dsw-alias-label-primary)}}
.sfa-history{overflow:auto;width:min(760px,100%);margin:0 auto;padding:16px;box-sizing:border-box}
.sfa-delivery{font:inherit;background:var(--dsw-alias-card-fill);border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);display:flex;gap:12px;align-items:center;box-sizing:border-box;margin:8px 0;padding:10px 14px;color:var(--dsw-alias-label-primary);text-align:start;width:100%;cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease}
.sfa-delivery svg{flex:none;color:var(--dsw-alias-label-secondary)}
.sfa-delivery span:first-of-type{display:grid;gap:2px;flex:1;min-width:0;overflow-wrap:anywhere}
.sfa-delivery strong{font-size:14px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-primary)}
.sfa-delivery small{color:var(--dsw-alias-label-tertiary);font-size:12px;line-height:16px}
.sfa-delivery span:last-child{flex:none;color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:500;white-space:nowrap;transition:color 120ms ease}
.sfa-empty{color:var(--dsw-alias-label-secondary);font-size:13px;padding:24px;line-height:1.7}
.sfa-frame{flex:1;min-height:0}
.sfa-bar{font-size:13px;color:var(--dsw-alias-label-secondary);border-bottom:.5px solid var(--dsw-alias-border-l1)}
.sfa-review{display:grid;gap:10px;overflow:auto;padding:14px;overflow-wrap:anywhere}
.sfa-review pre{white-space:pre-wrap;max-height:40dvh;overflow:auto;margin:0;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-card-fill));font-family:var(--ds-font-family-code);font-size:12px;line-height:18px}
@media(prefers-reduced-motion:reduce){.sfa-delivery,.sfa-delivery span:last-child,.sfa-root header a{transition:none}}
` } } }),
})
