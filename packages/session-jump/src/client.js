window.__ModuleLoader__.load({
  id: 'dsh-session-jump',
  factory(require) {
    const React = require('react')
    const { Button, HoverCard, Menu, ReferenceChip, StateDot, Toast } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'sessionJump'
    const STORAGE_KEY = 'dsh:session-jump:default'
    const CHAT_PREFIX = 'dsh-resource://subagentchat/session/'
    const SESSION_INLINE_RE = /\b(session-[0-9a-f]{8}(?:-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})?)\b/gi
    const STATUS_LABEL_KEY = {
      ongoing: 'stRunning',
      warning: 'stAttention',
      error: 'stError',
      done: 'stDone',
      idle: 'stIdle',
    }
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
        inlineOpen: 'Switch session',
        inlineSplit: 'Open in split',
        stRunning: 'Running',
        stAttention: 'Needs attention',
        stError: 'Error',
        stDone: 'Done',
        stIdle: 'Idle',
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
        inlineOpen: '切换会话',
        inlineSplit: '右侧分屏',
        stRunning: '运行中',
        stAttention: '待处理',
        stError: '出错',
        stDone: '已完成',
        stIdle: '空闲',
      },
    }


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
    const isCoarsePointer = () => Boolean(G.window?.matchMedia?.('(pointer: coarse)')?.matches)

    const defaultPrefStore = () => G.__DSH_CLIENT_PREFS_API__ ?? G.localStorage

    function readDefault(s = defaultPrefStore()) {
      try {
        const v = s?.getItem?.(STORAGE_KEY)
        return v && Object.hasOwn(DEST_MAP, v) ? v : null
      } catch { return null }
    }

    function writeDefault(dest, s = defaultPrefStore()) {
      try {
        if (dest == null) { s?.removeItem?.(STORAGE_KEY); return null }
        if (!Object.hasOwn(DEST_MAP, dest)) return readDefault(s)
        s?.setItem?.(STORAGE_KEY, dest)
        return dest
      } catch { return null }
    }

    const clearDefault = (s = defaultPrefStore()) => writeDefault(null, s)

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

    function inlineBoundaryOk(text, start, end) {
      const prev = start > 0 ? text[start - 1] : ''
      const next = end < text.length ? text[end] : ''
      if (prev === '/' || prev === '-' || prev === '_' || prev === '\\') return false
      if (next === '-' || next === '_' || next === '/') return false
      let i = start - 1
      while (i >= 0 && !/[\s()[\]{}<>"'`]/.test(text[i])) i -= 1
      return !text.slice(i + 1, start).includes('://')
    }

    const sessionInlineRule = {
      id: 'session-jump-inline',
      order: 30,
      sources: ['text', 'inlineCode'],
      match(text) {
        if (typeof text !== 'string' || !text) return []
        const out = []
        SESSION_INLINE_RE.lastIndex = 0
        for (let m; (m = SESSION_INLINE_RE.exec(text));) {
          const start = m.index
          const end = start + m[0].length
          if (!inlineBoundaryOk(text, start, end)) continue
          out.push({ start, end, kind: 'session', data: { rawId: m[1] } })
        }
        return out
      },
    }

    function resolveLiveSession(rawId, byId) {
      if (typeof rawId !== 'string' || !rawId || !byId || typeof byId !== 'object') return null
      if (Object.hasOwn(byId, rawId)) return byId[rawId]
      const needle = rawId.toLowerCase()
      const entries = Object.values(byId)
      for (const r of entries) {
        if (typeof r?.id === 'string' && r.id.toLowerCase() === needle) return r
      }
      if (needle.length === 16) {
        const prefix = `${needle}-`
        let hit = null
        for (const r of entries) {
          if (typeof r?.id !== 'string') continue
          if (r.id.toLowerCase().startsWith(prefix)) {
            if (hit) return null
            hit = r
          }
        }
        return hit
      }
      return null
    }

    function sessionStatusOf(sid, record, statuses) {
      const st = statuses?.get?.(sid)
      if (st?.error || st?.failed || st?.state === 'error' || record?.status === 'error') return 'error'
      if (st?.pendingApproval || st?.pendingQuestion || st?.pendingPlanReview || st?.attention || st?.pending?.kind) return 'warning'
      if (st?.running || record?.running || st?.state === 'running' || st?.state === 'working') return 'ongoing'
      if (st?.done || st?.completed || st?.state === 'done') return 'done'
      return 'idle'
    }

    function truncateLabel(text, max) {
      const s = String(text ?? '').trim()
      if (s.length <= max) return s
      return `${s.slice(0, max - 1).trimEnd()}…`
    }

    function pathBase(raw) {
      if (typeof raw !== 'string') return ''
      const clean = raw.trim().replace(/[\\/]+$/, '')
      if (!clean) return ''
      const parts = clean.split(/[\\/]/)
      return parts[parts.length - 1] || clean
    }

    const DestIcon = ({ d, size = 14 }) => h('svg', {
      width: size,
      height: size,
      viewBox: '0 0 16 16',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.1,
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

    function openMenu(sid, label, anchor, rect, ctx, t, storage = defaultPrefStore()) {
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
      inject: ['slots', 'locale', 'sessions', 'uiWorkspace', 'uiConversation', 'inputTriggers', 'uiSession:sessionStatus'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, COPY), 'session-jump: dictionaries')
        const boundT = ctx.locale.bind(NS)

        ctx.effect(() => () => { closeMenu(); clearToast(); overlayListeners.clear() }, 'session-jump: cleanup')

        const activate = (sid, label, anchor, force, t) => {
          if (!sid || !sessionExists(sid, ctx.sessions)) { notify(ctx, t('notFound')); return false }
          const pref = !force && !isCoarsePointer() && readDefault()
          if (pref) return openDestination(pref, sid, ctx, t)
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
            onPointerDown: e => { chipMod = Boolean(e?.altKey || e?.shiftKey || e?.pointerType === 'touch'); chipAt = Date.now() },
            onContextMenu: e => { e.preventDefault(); e.stopPropagation(); trigger(true) },
          }, h(ReferenceChip, {
            appearance: 'session',
            label: node.data.label,
            title: isCoarsePointer() ? tr('menu') : tr('hint'),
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

        const subscribeSessionSources = onChange => {
          const offList = ctx.sessions?.list?.subscribe?.(onChange)
          const offStatus = ctx.get?.('uiSession')?.sessionStatus?.subscribe?.(onChange)
          return () => {
            if (typeof offList === 'function') offList()
            if (typeof offStatus === 'function') offStatus()
          }
        }

        function SessionInlinePill({ text, token, fallback, t }) {
          const anchorRef = React.useRef(null)
          const snapCacheRef = React.useRef({ rawId: null, list: null, statuses: null, snap: null })
          const rawId = token?.data?.rawId || text || ''
          const readLive = () => {
            const list = ctx.sessions?.list?.getSnapshot?.() ?? null
            const statuses = ctx.get?.('uiSession')?.sessionStatus?.getSnapshot?.() ?? null
            const cache = snapCacheRef.current
            if (cache.snap !== null && cache.rawId === rawId && cache.list === list && cache.statuses === statuses) {
              return cache.snap
            }
            const record = resolveLiveSession(rawId, list?.byId)
            const status = record ? sessionStatusOf(record.id, record, statuses) : 'idle'
            const next = { record, status }
            cache.rawId = rawId
            cache.list = list
            cache.statuses = statuses
            cache.snap = next
            return next
          }
          const useExternalStore = typeof React.useSyncExternalStore === 'function'
            ? React.useSyncExternalStore
            : (_subscribe, getSnapshot) => getSnapshot()
          const live = useExternalStore(subscribeSessionSources, readLive)
          const record = live.record
          if (!record) return fallback
          const tr = typeof t === 'function' ? t : boundT
          const sid = record.id
          const fullTitle = record.displayTitle || record.projectionValues?.subagent?.label || record.title || sid
          const shortTitle = truncateLabel(fullTitle, 28)
          const shortId = sid.length > 16 ? sid.slice(0, 16) : sid
          const cwdBase = pathBase(record.cwd || record.workspacePath || record.workspace?.path)
          const status = live.status
          const statusLabel = tr(STATUS_LABEL_KEY[status] || 'stIdle')
          const canSplit = typeof ctx.get?.('sidebarRight')?.openResource === 'function'

          const dotEl = status === 'ongoing' && StateDot
            ? h('span', { className: 'dsj-inl-dot-s', 'aria-hidden': true }, h(StateDot, { state: 'ongoing', size: 8 }))
            : h('span', { className: 'dsj-inl-dot', 'data-state': status, 'aria-hidden': true })

          const anchor = h('button', {
            ref: anchorRef,
            type: 'button',
            className: 'dsj-inl',
            title: HoverCard ? undefined : fullTitle,
            'aria-label': `${fullTitle} (${sid})`,
            onPointerDown: e => { chipMod = Boolean(e?.altKey || e?.shiftKey || e?.pointerType === 'touch'); chipAt = Date.now() },
            onClick: e => {
              e.stopPropagation()
              const force = Boolean(e?.altKey || e?.shiftKey || (chipMod && Date.now() - chipAt < 1500))
              chipMod = false
              activate(sid, fullTitle, anchorRef.current, force, tr)
            },
            onContextMenu: e => {
              e.preventDefault()
              e.stopPropagation()
              activate(sid, fullTitle, anchorRef.current, true, tr)
            },
          }, dotEl, shortTitle)

          if (!HoverCard) return anchor
          const actionBtn = (label, variant, onClick) => (Button
            ? h(Button, { size: 'sm', variant, onClick }, label)
            : h('button', { type: 'button', className: 'dsj-hc-btn', onClick }, label))

          const hcDot = StateDot
            ? h(StateDot, { state: status, size: status === 'ongoing' ? 10 : 8 })
            : h('span', { className: 'dsj-inl-dot', 'data-state': status, 'aria-hidden': true })

          const content = h('div', { className: 'dsj-hc' },
            h('div', { className: 'dsj-hc-hd' },
              h('span', { className: 'dsj-hc-ttl', title: fullTitle }, fullTitle),
              h('span', { className: 'dsj-hc-st' }, hcDot, h('span', null, statusLabel))),
            h('div', { className: 'dsj-hc-meta' },
              h('span', { className: 'dsj-hc-id' }, shortId),
              cwdBase ? h('span', { className: 'dsj-hc-sep', 'aria-hidden': true }, '·') : null,
              cwdBase ? h('span', { className: 'dsj-hc-cwd', title: record.cwd || record.workspacePath || record.workspace?.path || cwdBase }, cwdBase) : null),
            h('div', { className: 'dsj-hc-acts' },
              actionBtn(tr('inlineOpen'), 'outline', e => {
                e.stopPropagation()
                openDestination('main', sid, ctx, tr)
              }),
              canSplit ? actionBtn(tr('inlineSplit'), 'ghost', e => {
                e.stopPropagation()
                openDestination('sidebar', sid, ctx, tr)
              }) : null))

          return h(HoverCard, { inline: true, fitContent: true, openDelayMs: 260, anchor, content })
        }

        const registerInline = convCtx => {
          if (typeof convCtx?.uiConversation?.markdownInline?.register !== 'function') return
          convCtx.effect(() => convCtx.uiConversation.markdownInline.register(sessionInlineRule), 'session-jump: markdown inline rule')
          ctx.slots.inject('conversation.chat.markdown.inline', () => ctx.slots.register({
            name: 'conversation.chat.markdown.inline',
            key: 'session',
            locale: NS,
          }, SessionInlinePill))
        }
        if (typeof ctx.inject === 'function') {
          ctx.inject(['uiConversation'], registerInline)
        } else {
          registerInline(ctx)
        }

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
            const canSplit = typeof (menu?.ctx ?? ctx)?.get?.('sidebarRight')?.openResource === 'function'
            const visibleDests = canSplit ? DESTINATIONS : DESTINATIONS.filter(d => d.id === 'main')
            const items = menu ? [
              ...(menu.label ? [{ type: 'label', id: 'header', text: menu.label }] : []),
              ...visibleDests.map(d => ({
                id: `dest:${d.id}`,
                icon: h(DestIcon, { d: d.d }),
                label: menu.saved === d.id ? `${menu.t(d.id)} · ${menu.t('badge')}` : menu.t(d.id),
              })),
            ] : []
            const coarse = isCoarsePointer()
            const footer = menu ? [
              ...(!coarse ? [{ id: 'toggle:remember', label: menu.t('remember') }] : []),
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
          lastMod = Boolean(e.altKey || e.shiftKey || e.pointerType === 'touch')
          lastAt = Date.now()
        }

        // external: The host reference trigger can register after this plugin.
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
      _internal: { COPY, DESTINATIONS, STORAGE_KEY, buildChatAddress, decodeSessionUri, resolveSessionId, readDefault, writeDefault, clearDefault, sessionExists, openDestination, openMenu, closeMenu, sessionInlineRule, resolveLiveSession },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `.dsj-chip{display:inline}[data-composer-card] [data-composer-chip="reference"]{cursor:pointer}.dsj-inl{display:inline;-webkit-box-decoration-break:clone;box-decoration-break:clone;box-sizing:border-box;margin:0;padding:1px 5px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm);background-color:var(--dsw-alias-markdown-inline-code);color:var(--dsw-alias-label-primary);font:inherit;font-size:0.875em;font-weight:500;line-height:inherit;text-decoration:none;cursor:pointer;vertical-align:baseline;transition:background-color 120ms,border-color 120ms}.dsj-inl:focus-visible{outline:none;box-shadow:0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}.dsj-inl-dot{display:inline-block;width:6px;height:6px;border-radius:50%;corner-shape:round;vertical-align:0.08em;margin-right:4px;background:var(--dsw-alias-label-tertiary)}.dsj-inl-dot[data-state="done"]{background:var(--dsw-alias-state-success-primary)}.dsj-inl-dot[data-state="warning"]{background:var(--dsw-alias-state-warn-primary)}.dsj-inl-dot[data-state="error"]{background:var(--dsw-alias-state-error-primary)}.dsj-inl-dot[data-state="ongoing"]{background:var(--dsw-alias-state-business-primary)}.dsj-inl-dot-s{display:inline-flex;align-items:center;vertical-align:-0.05em;margin-right:4px}.dsj-hc{display:flex;flex-direction:column;gap:6px;width:264px;max-width:100%;padding:2px;font-size:12px;line-height:17px;color:var(--dsw-alias-label-primary)}.dsj-hc-hd{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;min-width:0}.dsj-hc-ttl{flex:1 1 auto;min-width:0;font-size:13px;font-weight:600;line-height:18px;color:var(--dsw-alias-label-primary);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}.dsj-hc-st{display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap}.dsj-hc-meta{display:flex;align-items:center;gap:5px;min-width:0;font-size:11px;color:var(--dsw-alias-label-tertiary)}.dsj-hc-id{flex:0 0 auto;font-family:var(--ds-font-family-code);white-space:nowrap}.dsj-hc-sep{flex:0 0 auto}.dsj-hc-cwd{flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.dsj-hc-acts{display:flex;align-items:center;gap:6px;padding-top:6px;border-top:0.5px solid var(--dsw-alias-border-l1)}.dsj-hc-btn{height:24px;padding:0 8px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);font-size:12px;cursor:pointer}@media (hover:hover){.dsj-inl:hover{background-color:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l2)}.dsj-hc-btn:hover{background-color:var(--dsw-alias-interactive-bg-hover)}}@media (prefers-reduced-motion:reduce){.dsj-inl{transition:none}}` },
    },
  }),
})
