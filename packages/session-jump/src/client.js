window.__ModuleLoader__.load({
  id: 'dsh-session-jump',
  factory(require) {
    const React = require('react')
    const { ReferenceChip } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'sessionJump'
    const STORAGE_KEY = 'dsh:session-jump:default'
    const CHAT_PREFIX = 'dsh-resource://subagentchat/session/'
    const SVG_NS = 'http://www.w3.org/2000/svg'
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

    const CSS = `.dsj-chip{display:inline}[data-composer-chip="reference"]{cursor:pointer}.dsj-menu,.dsj-t{position:fixed;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:12px/16px inherit;box-shadow:var(--dsw-elevation-prominent)}.dsj-menu{--a:var(--dsw-alias-state-business-primary);--h:var(--dsw-alias-interactive-bg-hover);z-index:9999;min-width:190px;max-width:min(260px,calc(100vw - 16px));padding:4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter);-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);display:flex;flex-direction:column;gap:2px}@media (max-width:768px),(pointer:coarse){.dsj-menu{background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));backdrop-filter:none;-webkit-backdrop-filter:none}}.dsj-h,.dsj-l{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dsj-h{padding:5px 8px 4px;font-size:11px;font-weight:500;color:var(--dsw-alias-label-tertiary);border-bottom:.5px solid var(--dsw-alias-border-l1);margin-bottom:2px}.dsj-b{display:flex;align-items:center;gap:8px;width:100%;min-height:30px;padding:5px 8px;border:0;border-radius:var(--dsw-radius-sm);background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}.dsj-b:focus-visible{outline:2px solid var(--a);outline-offset:-1px;background:var(--h)}@media (hover:hover){.dsj-b:hover{background:var(--h)}}.dsj-i{display:inline-flex;flex:none;color:var(--dsw-alias-label-secondary)}.dsj-l{flex:1}.dsj-d{flex:none;padding:1px 6px;border-radius:999px;background:color-mix(in srgb,var(--a) 12%,transparent);color:var(--a);font-size:10px;font-weight:500;line-height:14px}.dsj-s{height:.5px;margin:3px 6px;background:var(--dsw-alias-border-l1)}.dsj-f{color:var(--dsw-alias-label-secondary);font-size:11px;min-height:28px}.dsj-r{color:var(--dsw-alias-label-tertiary)}.dsj-k{display:inline-flex;align-items:center;justify-content:center;flex:none;width:14px;height:14px;border:1px solid var(--dsw-alias-border-l3);border-radius:4px;color:transparent}.dsj-f[aria-checked="true"] .dsj-k{border-color:var(--a);background:var(--a);color:#fff}.dsj-t{left:50%;bottom:24px;transform:translateX(-50%);z-index:10000;max-width:calc(100vw - 32px);padding:6px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;pointer-events:none}@media (pointer:coarse){.dsj-b{min-height:36px}}`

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

    function el(tag, props, ...kids) {
      const n = document.createElement(tag)
      for (const k in props) {
        const v = props[k]
        if (v == null) continue
        if (k === 'on') n.addEventListener('click', v)
        else if (k === 't') n.textContent = v
        else if (k === 'c') n.className = v
        else n.setAttribute(k, String(v))
      }
      for (const kid of kids) if (kid) n.append(kid)
      return n
    }

    function icon(d, s = 14) {
      const mk = (t, a) => {
        const n = document.createElementNS(SVG_NS, t)
        for (const k in a) n.setAttribute(k, a[k])
        return n
      }
      const svg = mk('svg', { width: s, height: s, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.35, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' })
      svg.appendChild(mk('path', { d }))
      return svg
    }

    let toast = null
    const clearToast = () => {
      if (!toast) return
      G.clearTimeout?.(toast.t)
      toast.el.remove()
      toast = null
    }

    function notify(ctx, msg) {
      const menus = ctx?.get?.('contextMenus')
      if (menus?.notify) { menus.notify(msg, false); return }
      const body = G.document?.body
      if (!body) return
      clearToast()
      const n = el('div', { c: 'dsj-t', role: 'status', t: msg })
      body.appendChild(n)
      toast = { el: n, t: G.setTimeout?.(clearToast, 2600) }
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

    let activeMenu = null
    function closeMenu(restore) {
      if (!activeMenu) return
      const cur = activeMenu
      activeMenu = null
      cur.off()
      if (restore && cur.anchor?.isConnected) (cur.anchor.querySelector?.('button,[tabindex]') ?? cur.anchor).focus?.()
    }

    function openMenu(sid, label, anchor, rect, ctx, t, storage = G.localStorage) {
      closeMenu()
      const doc = G.document
      if (!doc?.body) return null
      const saved = readDefault(storage)
      let rem = false
      const btn = (p, ...kids) => el('button', { type: 'button', role: 'menuitem', ...p }, ...kids)

      const items = DESTINATIONS.map(d => btn({
        c: 'dsj-b',
        'data-dest': d.id,
        on: () => { if (rem) writeDefault(d.id, storage); closeMenu(); openDestination(d.id, sid, ctx, t) },
      },
      el('span', { c: 'dsj-i' }, icon(d.d)),
      el('span', { c: 'dsj-l', t: t(d.id) }),
      saved === d.id ? el('span', { c: 'dsj-d', t: t('badge') }) : null))

      const toggle = btn({
        c: 'dsj-b dsj-f',
        role: 'menuitemcheckbox',
        'aria-checked': 'false',
        on: () => { rem = !rem; toggle.setAttribute('aria-checked', String(rem)) },
      },
      el('span', { c: 'dsj-k' }, icon('M3.5 8.5 6.5 11.5 12.5 5', 10)),
      el('span', { c: 'dsj-l', t: t('remember') }))

      const menu = el('div', { c: 'dsj-menu', role: 'menu', 'aria-label': t('menu') },
        label ? el('div', { c: 'dsj-h', t: label, title: label }) : null,
        ...items,
        el('div', { c: 'dsj-s', role: 'separator' }),
        toggle)

      if (saved) {
        const reset = btn({
          c: 'dsj-b dsj-f dsj-r',
          t: t('ask'),
          on: () => {
            clearDefault(storage)
            for (const b of menu.querySelectorAll('.dsj-d')) b.remove()
            reset.remove()
            items[0]?.focus?.()
          },
        })
        menu.appendChild(reset)
      }

      menu.style.visibility = 'hidden'
      doc.body.appendChild(menu)
      const win = G.window
      const box = rect ?? anchor?.getBoundingClientRect?.() ?? { left: 16, top: 16, bottom: 16 }
      const vw = win?.innerWidth || 1024
      const vh = win?.innerHeight || 768
      const w = menu.offsetWidth || 210
      const mh = menu.offsetHeight || 168
      menu.style.left = `${Math.max(8, Math.min(box.left, vw - w - 8))}px`
      menu.style.top = `${box.bottom + 6 + mh <= vh - 8 ? box.bottom + 6 : box.top - 6 - mh >= 8 ? box.top - 6 - mh : Math.max(8, vh - mh - 8)}px`
      menu.style.visibility = ''

      const onOut = e => { if (!menu.contains(e.target)) closeMenu() }
      const onRes = () => closeMenu()
      const onKey = e => {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeMenu(true); return }
        if (e.key === 'Tab') { closeMenu(); return }
        const list = [...menu.querySelectorAll('[role^="menuitem"]')]
        if (!list.length) return
        const i = list.indexOf(doc.activeElement)
        const k = e.key
        const n = k === 'ArrowDown' ? (i + 1 + list.length) % list.length
          : k === 'ArrowUp' ? (i - 1 + list.length) % list.length
            : k === 'Home' ? 0
              : k === 'End' ? list.length - 1 : -1
        if (n >= 0) { e.preventDefault(); list[n]?.focus?.() }
      }

      const evts = [
        ['pointerdown', onOut, true],
        ['keydown', onKey, false],
        ['scroll', onOut, { capture: true, passive: true }],
        ['resize', onRes, { passive: true }],
      ]
      for (const [ev, fn, opt] of evts) win?.addEventListener?.(ev, fn, opt)

      activeMenu = {
        el: menu,
        anchor,
        off() {
          for (const [ev, fn, opt] of evts) win?.removeEventListener?.(ev, fn, opt?.capture ?? opt)
          menu.remove()
        },
      }
      ;(items.find(b => b.dataset.dest === saved) ?? items[0])?.focus?.()
      return menu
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
          styleEl = el('style', { 'data-plugin': 'dsh-session-jump', t: CSS })
          head.appendChild(styleEl)
        }
        ensureStyles()
        ctx.effect(() => () => { closeMenu(); clearToast(); styleEl?.remove(); styleEl = null }, 'session-jump: cleanup')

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
