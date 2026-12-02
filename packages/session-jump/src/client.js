window.__ModuleLoader__.load({
  id: 'dsh-session-jump',
  factory(require) {
    const React = require('react')
    const { ReferenceChip, Menu, Toast } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'sessionJump'
    const STORAGE_KEY = 'dsh:session-jump:default'
    const CHAT_PREFIX = 'dsh-resource://subagentchat/session/'
    const G = globalThis

    const COPY = {
      en: {
        menu: 'Open session',
        sidebar: 'Right sidebar',
        float: 'Floating window',
        main: 'Main window',
        remember: 'Remember choice',
        badge: 'Default',
        ask: 'Ask every time',
        notFound: 'Session no longer exists',
        noSidebar: 'Right sidebar unavailable',
        hint: 'Click to open (right-click for options)',
      },
      zh: {
        menu: '打开会话',
        sidebar: '右侧栏打开',
        float: '浮窗打开',
        main: '主窗口跳转',
        remember: '记住选择',
        badge: '默认',
        ask: '每次询问',
        notFound: '引用的会话已不存在',
        noSidebar: '右侧栏不可用',
        hint: '点击打开会话（右键选方式）',
      },
    }

    const CSS = `.dsj-chip{display:inline}[data-composer-chip="reference"]{cursor:pointer}`

    const enc = encodeURIComponent
    const buildChatAddress = t => (t && typeof t === 'object' && typeof t.childSessionId === 'string'
      ? `${CHAT_PREFIX}${enc(t.childSessionId)}?parent=${enc(t.parentSessionId)}&mode=${enc(t.mode)}`
      : `${CHAT_PREFIX}${enc(String(t))}`)

    const openRight = destination => ({ target, sidebarRight }) => {
      if (typeof sidebarRight?.openResource !== 'function') return false
      sidebarRight.openResource(buildChatAddress(target), { kind: 'subagentchat', destination })
      return true
    }

    const DESTINATIONS = [
      { id: 'sidebar', d: 'M2.5 3h11v10h-11ZM10 3v10', open: openRight('sidebar') },
      { id: 'float', d: 'M2.5 3h11v10h-11Zm5 3h4.5v4H7.5Z', open: openRight('float') },
      { id: 'main', d: 'M7 3.5H3v9.5h9.5V9M9 2.5h4.5V7m0-4.5L7.5 8.5', open: ({ target, uiWorkspace }) => typeof uiWorkspace?.openSession === 'function' && (uiWorkspace.openSession(target), true) },
    ]
    const DEST_MAP = Object.fromEntries(DESTINATIONS.map(d => [d.id, d]))
    const timeOf = v => typeof v === 'number' ? v : typeof v === 'string' ? Date.parse(v) || 0 : 0

    function readDefault(s = G.localStorage) {
      try {
        const v = s?.getItem?.(STORAGE_KEY)
        return v && Object.hasOwn(DEST_MAP, v) ? v : null
      } catch { return null }
    }

    function writeDefault(dest, s = G.localStorage) {
      try {
        if (dest == null) { s?.removeItem?.(STORAGE_KEY); return null }
        if (!Object.hasOwn(DEST_MAP, dest)) return readDefault(s)
        s?.setItem?.(STORAGE_KEY, dest)
        return dest
      } catch { return null }
    }

    const clearDefault = (s = G.localStorage) => writeDefault(null, s)

    function decodeSessionUri(raw) {
      if (typeof raw !== 'string' || !raw) return undefined
      const m = /\(dsh-session:([A-Za-z0-9_-]+)\)/u.exec(raw) ?? /^dsh-session:([A-Za-z0-9_-]+)$/u.exec(raw.trim())
      if (!m) return undefined
      try {
        const b = m[1].replace(/-/g, '+').replace(/_/g, '/')
        const bin = atob(b + '='.repeat((4 - b.length % 4) % 4))
        const v = JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))))
        return typeof v === 'string' && v ? v : undefined
      } catch { return undefined }
    }

    const wireLabel = raw => {
      const m = typeof raw === 'string' ? /^@\[((?:\\.|[^\\\]])*)\]\(dsh-session:/u.exec(raw) : null
      return m ? m[1].replace(/\\(.)/gu, '$1') : ''
    }

    function resolveSessionId({ raw, label, anchorEl, currentSessionId, uiConversation, sessions }) {
      const uriId = decodeSessionUri(raw)
      if (uriId) return uriId

      const key = anchorEl?.closest?.('[data-chat-node-key]')?.getAttribute?.('data-chat-node-key')
      if (key && currentSessionId && uiConversation) {
        let chat
        try {
          // external: uiConversation.binding throws when the session is not currently retained
          chat = uiConversation.binding?.(currentSessionId)?.target?.('chat')?.getSnapshot?.()
        } catch {}
        const msgSeq = chat?.nodes?.get?.(key)?.data?.seq
        if (typeof msgSeq === 'number' && chat?.nodes?.values) {
          let bestSeq = Infinity
          let bestId
          for (const n of chat.nodes.values()) {
            const src = n?.kind === 'context' ? n.data?.source : null
            const seq = n?.data?.seq
            if (src?.kind !== 'session-reference' || !Array.isArray(src.references) || typeof seq !== 'number' || seq <= msgSeq) continue
            const hit = src.references.find(r => r?.label === label && typeof r.sessionId === 'string' && r.sessionId)
            if (!hit) continue
            if (seq === msgSeq + 1) return hit.sessionId
            if (seq < bestSeq) { bestSeq = seq; bestId = hit.sessionId }
          }
          if (bestId) return bestId
        }
      }

      if (typeof label === 'string' && label) {
        const byId = sessions?.list?.getSnapshot?.()?.byId
        if (byId && typeof byId === 'object') {
          let bestId
          let bestAt = -Infinity
          for (const r of Object.values(byId)) {
            if (!r?.id || typeof r.id !== 'string') continue
            if (r.displayTitle !== label && r.projectionValues?.subagent?.label !== label && r.id !== label) continue
            const at = timeOf(r.updatedAt)
            if (!bestId || at > bestAt) { bestId = r.id; bestAt = at }
          }
          if (bestId) return bestId
        }
      }
      return undefined
    }

    function sessionExists(sid, sessions) {
      if (!sid) return false
      if (sessions?.subagentAddress?.(sid)) return true
      const byId = sessions?.list?.getSnapshot?.()?.byId
      return !(byId && Object.keys(byId).length > 0 && !byId[sid])
    }

    const DestIcon = ({ d, size = 14 }) => h('svg', {
      width: size,
      height: size,
      viewBox: '0 0 16 16',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.35,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': true,
    }, h('path', { d }))

    let menuSeq = 0
    let toastSeq = 0
    let overlayState = { menu: null, toast: null }
    const overlayListeners = new Set()
    const overlayStore = {
      getSnapshot: () => overlayState,
      subscribe(fn) {
        overlayListeners.add(fn)
        return () => overlayListeners.delete(fn)
      },
    }
    const setOverlay = patch => {
      overlayState = { ...overlayState, ...patch }
      for (const fn of overlayListeners) fn()
    }

    const clearToast = () => {
      if (overlayState.toast !== null) setOverlay({ toast: null })
    }

    function notify(ctx, msg) {
      const menus = ctx?.get?.('contextMenus')
      if (menus?.notify) { menus.notify(msg, false); return }
      if (!Toast) return
      setOverlay({ toast: { id: ++toastSeq, text: msg } })
    }

    function openDestination(destId, sid, ctx, t) {
      const dest = DEST_MAP[destId]
      if (!dest) return false
      if (!sessionExists(sid, ctx?.sessions)) { notify(ctx, t('notFound')); return false }
      const target = ctx?.sessions?.subagentAddress?.(sid) ?? sid
      if (!dest.open({ target, sidebarRight: ctx?.get?.('sidebarRight'), uiWorkspace: ctx?.uiWorkspace })) {
        notify(ctx, t('noSidebar'))
        return false
      }
      return true
    }

    function closeMenu(restore) {
      const cur = overlayState.menu
      if (!cur) return
      setOverlay({ menu: null })
      if (restore && cur.anchor?.isConnected) (cur.anchor.querySelector?.('button,[tabindex]') ?? cur.anchor).focus?.()
    }

    function openMenu(sid, label, anchor, rect, ctx, t, storage = G.localStorage) {
      if (!Menu) return null
      const saved = readDefault(storage)
      const anchorRef = anchor ? { current: anchor } : undefined
      const anchorPoint = anchor ? undefined : {
        x: rect?.left ?? 16,
        y: rect?.bottom ?? 16,
      }
      const next = {
        id: ++menuSeq,
        sid,
        label,
        anchor,
        anchorRef,
        anchorPoint,
        ctx,
        t,
        storage,
        saved,
        remember: false,
      }
      setOverlay({ menu: next })
      return next
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'uiWorkspace', 'uiConversation', 'inputTriggers'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, COPY), 'session-jump: dictionaries')
        const boundT = ctx.locale.bind(NS)

        let styleEl = null
        const ensureStyles = () => {
          const head = G.document?.head
          if (styleEl || !head) return
          styleEl = G.document.createElement('style')
          styleEl.setAttribute('data-plugin', 'dsh-session-jump')
          styleEl.textContent = CSS
          head.appendChild(styleEl)
        }
        ensureStyles()
        ctx.effect(() => () => { closeMenu(); clearToast(); overlayListeners.clear(); styleEl?.remove(); styleEl = null }, 'session-jump: cleanup')

        const activate = (sid, label, anchor, force, t) => {
          if (!sid || !sessionExists(sid, ctx.sessions)) { notify(ctx, t('notFound')); return false }
          const pref = !force && readDefault()
          if (pref) return openDestination(pref, sid, ctx, t)
          ensureStyles()
          openMenu(sid, label, anchor, null, ctx, t)
          return true
        }

        let chipMod = false
        let chipAt = 0

        function SessionJumpChip({ node, raw, interactive, sessionId, t }) {
          const anchorRef = React.useRef(null)
          if (!interactive) return h(ReferenceChip, { appearance: 'session', label: node.data.label, title: raw })
          const tr = typeof t === 'function' ? t : boundT
          const trigger = force => {
            const anchorEl = anchorRef.current
            const sid = resolveSessionId({ raw, label: node.data.label, anchorEl, currentSessionId: sessionId, uiConversation: ctx.uiConversation, sessions: ctx.sessions })
            activate(sid, node.data.label, anchorEl, force, tr)
          }
          return h('span', {
            ref: anchorRef,
            className: 'dsj-chip',
            onPointerDown: e => { chipMod = Boolean(e?.altKey || e?.shiftKey); chipAt = Date.now() },
            onContextMenu: e => { e.preventDefault(); e.stopPropagation(); trigger(true) },
          }, h(ReferenceChip, {
            appearance: 'session',
            label: node.data.label,
            title: tr('hint'),
            onActivate: e => {
              const force = Boolean(e?.altKey || e?.shiftKey || (chipMod && Date.now() - chipAt < 1500))
              chipMod = false
              trigger(force)
            },
          }))
        }

        ctx.slots.inject('conversation.user.text.node', () => ctx.slots.register({
          name: 'conversation.user.text.node',
          key: 'session',
          priority: 50,
          locale: NS,
        }, SessionJumpChip))

        if ((Menu || Toast) && typeof React.useSyncExternalStore === 'function') {
          function SessionJumpOverlay() {
            const view = React.useSyncExternalStore(overlayStore.subscribe, overlayStore.getSnapshot)
            const menu = view.menu
            const toast = view.toast
            const onSelect = id => {
              if (!menu) return
              if (id === 'toggle:remember') {
                setOverlay({ menu: { ...menu, remember: !menu.remember } })
                return
              }
              if (id === 'action:ask') {
                clearDefault(menu.storage)
                setOverlay({ menu: { ...menu, saved: null } })
                return
              }
              if (id.startsWith('dest:')) {
                const destId = id.slice(5)
                if (menu.remember) writeDefault(destId, menu.storage)
                closeMenu(false)
                openDestination(destId, menu.sid, menu.ctx, menu.t)
              }
            }
            const items = menu ? [
              ...(menu.label ? [{ type: 'label', id: 'header', text: menu.label }] : []),
              ...DESTINATIONS.map(d => ({
                id: `dest:${d.id}`,
                icon: h(DestIcon, { d: d.d }),
                label: menu.saved === d.id ? `${menu.t(d.id)} · ${menu.t('badge')}` : menu.t(d.id),
              })),
            ] : []
            const footer = menu ? [
              { id: 'toggle:remember', label: menu.t('remember') },
              ...(menu.saved ? [{ id: 'action:ask', label: menu.t('ask') }] : []),
            ] : []
            const selectedIds = menu ? [
              ...(menu.saved ? [`dest:${menu.saved}`] : []),
              ...(menu.remember ? ['toggle:remember'] : []),
            ] : []
            const menuProps = menu ? {
              key: menu.id,
              open: true,
              portal: true,
              autoFocus: true,
              contextual: true,
              dense: true,
              ...(menu.anchorRef ? { anchorRef: menu.anchorRef } : { anchor: null, anchorPoint: menu.anchorPoint }),
              returnFocus: () => (menu.anchor?.isConnected ? (menu.anchor.querySelector?.('button,[tabindex]') ?? menu.anchor) : null),
              items,
              footer,
              selectedIds,
              onSelect,
              onClose: () => closeMenu(false),
            } : null
            return h(React.Fragment, null,
              menu && Menu ? h(Menu, menuProps) : null,
              toast && Toast ? h(Toast, {
                key: toast.id,
                text: toast.text,
                holdMs: 2600,
                onDone: clearToast,
              }) : null)
          }
          ctx.slots.inject('shell.overlay', () => ctx.slots.register({
            name: 'shell.overlay',
            id: 'session-jump-overlay',
            order: 1030,
            locale: NS,
          }, SessionJumpOverlay))
        }

        let lastChip = null
        let lastMod = false
        let lastAt = 0
        const onDocDown = e => {
          const chip = e.target?.closest?.('[data-composer-chip="reference"]')
          if (!chip) return
          lastChip = chip
          lastMod = Boolean(e.altKey || e.shiftKey)
          lastAt = Date.now()
        }

        // external: DSH reference trigger registers asynchronously on inputTriggers.live.sources
        let patched = null
        const tryPatch = () => {
          if (patched) return true
          const src = ctx.inputTriggers.live?.sources?.find(s => s.trigger === '@' && s.name === 'reference')
          if (!src) return false
          const original = src.openReference
          src.openReference = function (session, info, ...rest) {
            if (info?.appearance === 'session') {
              const sid = decodeSessionUri(info.ref)
              const fresh = Boolean(lastChip?.isConnected && Date.now() - lastAt < 1500)
              const anchor = fresh ? lastChip : null
              const force = fresh ? lastMod : false
              lastMod = false
              activate(sid, wireLabel(info.ref) || anchor?.textContent?.trim() || sid || '', anchor, force, boundT)
              return true
            }
            return typeof original === 'function' ? original.call(this, session, info, ...rest) : false
          }
          patched = { src, original }
          return true
        }

        ctx.effect(() => {
          const doc = G.document
          doc?.addEventListener?.('pointerdown', onDocDown, { passive: true })
          let tries = 0
          const timer = tryPatch() || !G.setInterval ? null : G.setInterval(() => {
            if (tryPatch() || ++tries > 60) clearInterval(timer)
          }, 500)
          return () => {
            doc?.removeEventListener?.('pointerdown', onDocDown)
            if (timer != null) G.clearInterval?.(timer)
            if (patched) { patched.src.openReference = patched.original; patched = null }
          }
        }, 'session-jump: composer reference')
      },
      _internal: { COPY, DESTINATIONS, STORAGE_KEY, buildChatAddress, decodeSessionUri, resolveSessionId, readDefault, writeDefault, clearDefault, sessionExists, openDestination, openMenu, closeMenu },
    }
  },
})
