window.__ModuleLoader__.load({
  id: 'dsh-mobile-boost',
  factory() {
    const STYLE_ATTR = 'dsh-mobile-boost'
    const RETRY_MS = 250
    const MAX_RETRIES = 40
    const CSS = `@media (max-width:768px),(pointer:coarse){
:root,body,body[data-ds-dark-theme]{--dsw-menu-backdrop-filter:none;--dsw-menu-surface-fill:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));--dsw-mask-blur:none;--dsw-specific-menu:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));--dsw-corner-shape:round}
[data-sidebar-drawer][data-animating],[data-sidebar-drawer] [data-shortcut-modal="sidebar"]{transition:none!important}
[data-sidebar-drawer]>[data-sidebar-mask]+div{will-change:transform;contain:layout style paint}
[data-sidebar-drawer] [data-sidebar-mask]{will-change:opacity;contain:strict;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
[data-sidebar-drawer] [data-sidebar-list-area] [data-row-key],[data-sidebar-drawer] [data-sidebar-list-area] .sgs-row{content-visibility:auto;contain-intrinsic-size:auto 32px}
[data-composer-card],[data-composer-input],[data-sidebar-list-area] [data-row-key]{touch-action:manipulation}
[data-composer-card]{box-shadow:0 0 0 .5px var(--dsw-elevation-stroke-color,var(--dsw-alias-border-l2))}
}
[data-composer-dock][data-dsh-compact="true"]{justify-content:flex-start;max-width:100%;gap:4px;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scrollbar-width:thin;-webkit-overflow-scrolling:touch;padding-inline:2px}
[data-composer-dock][data-dsh-compact="true"] [data-composer-stat],[data-composer-dock][data-dsh-compact="true"]>[data-slot="conversation.composer.dock"]>[data-slot-item]>*{flex:none}
[data-composer-dock][data-dsh-compact="true"] [data-composer-stat]>:is(button,span){padding:1px 6px;gap:4px}
[data-composer-card][data-dsh-compact="true"]>div:has(>div>[data-slot="conversation.input.left"]){flex-wrap:nowrap;gap:6px;padding:4px 8px 6px}
[data-composer-card][data-dsh-compact="true"]>div>div:has(>[data-slot="conversation.input.left"]){flex:1 1 auto;min-width:0;gap:4px;overflow-x:auto;overflow-y:hidden;overscroll-behavior-x:contain;scrollbar-width:thin;-webkit-overflow-scrolling:touch}
[data-composer-card][data-dsh-compact="true"]>div>div:has(>[data-slot="conversation.input.left"])>*:not([data-slot]),[data-composer-card][data-dsh-compact="true"]>div>div:has(>[data-slot="conversation.input.left"])>[data-slot]>[data-slot-item]>*{flex-shrink:0}
[data-composer-card][data-dsh-compact="true"]>div>div:has(>[data-slot="conversation.input.left"])>div:has(>[data-slot="conversation.input.permission"]){gap:4px}
[data-composer-card][data-dsh-compact="true"]>div:has(>div>[data-slot="conversation.input.left"])>div:has(>div>[data-slot="conversation.input.right"]){gap:6px}
[data-composer-card][data-dsh-compact="true"]>div>div>div:has(>[data-slot="conversation.input.right"]){gap:4px}
[data-composer-card][data-dsh-compact="true"] [data-slot="conversation.input.model"] button{max-width:104px}
@media (prefers-reduced-motion:reduce){
[data-sidebar-drawer],[data-sidebar-drawer] *,[data-chat-flow]>*{transition:none!important;animation:none!important}
}`

    const COMPOSER = '[data-composer-card],[data-composer-dock]'
    function observeComposers(doc = typeof document !== 'undefined' ? document : null) {
      const view = doc?.defaultView
      if (!doc?.body || !view?.ResizeObserver || !view.MutationObserver) return undefined
      const observers = new Map()
      const attach = node => {
        const container = node.hasAttribute('data-composer-dock') ? node.parentElement : node
        const seat = node.closest?.('[data-composer-seat]')
        const previous = observers.get(node)
        if (!container || !node.isConnected || (previous?.container === container && previous.seat === seat)) return
        previous?.dispose()
        const publish = compact => {
          if (node.dataset.dshCompact !== String(compact)) node.dataset.dshCompact = String(compact)
        }
        const native = seat && (seat.hasAttribute('data-composer-compact') || seat.querySelector('[data-composer-tools]'))
        const sync = () => publish(seat.hasAttribute('data-composer-compact'))
        const observer = native ? new view.MutationObserver(sync) : new view.ResizeObserver(([entry]) => {
          const width = entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width
          if (width > 0) publish(width <= 760)
        })
        if (native) {
          sync()
          observer.observe(seat, { attributes: true, attributeFilter: ['data-composer-compact'] })
        } else observer.observe(container, { box: 'border-box' })
        observers.set(node, {
          container, seat,
          dispose() {
            observer.disconnect()
            delete node.dataset.dshCompact
          },
        })
      }
      const changes = new view.MutationObserver(records => {
        for (const record of records) {
          for (const node of record.addedNodes) {
            if (node.nodeType !== 1 || !node.isConnected) continue
            if (node.matches(COMPOSER)) attach(node)
            if (node.childElementCount) node.querySelectorAll(COMPOSER).forEach(attach)
          }
        }
        for (const [node, entry] of observers) {
          if (node.isConnected) continue
          entry.dispose()
          observers.delete(node)
        }
      })
      doc.body.querySelectorAll(COMPOSER).forEach(attach)
      changes.observe(doc.body, { childList: true, subtree: true })
      return () => {
        changes.disconnect()
        for (const entry of observers.values()) entry.dispose()
        observers.clear()
      }
    }

    function mountStyles(doc = typeof document !== 'undefined' ? document : null) {
      if (!doc?.head) return undefined
      const style = doc.createElement('style')
      style.dataset.plugin = STYLE_ATTR
      style.textContent = CSS
      doc.head.appendChild(style)
      return () => style.remove()
    }

    function patchStartSession(ctx, doc = typeof document !== 'undefined' ? document : null) {
      if (typeof ctx?.get !== 'function' || !doc) return undefined
      let patched = null
      const tryPatch = () => {
        if (patched) return true
        const uiWorkspace = ctx.get('uiWorkspace')
        const layout = ctx.get('layout')
        if (typeof uiWorkspace?.startSession !== 'function' || typeof layout?.selectPanel !== 'function') return false
        const original = uiWorkspace.startSession
        const wrapped = function (...args) {
          if (doc.querySelector('[data-sidebar-drawer]:not([data-sidebar-collapsed])') !== null) {
            try { layout.selectPanel(null) } catch {}
          }
          return original.apply(this, args)
        }
        uiWorkspace.startSession = wrapped
        patched = { uiWorkspace, original, wrapped }
        return true
      }
      let tries = 0
      const timer = tryPatch() ? null : setInterval(() => {
        if (tryPatch() || ++tries > MAX_RETRIES) clearInterval(timer)
      }, RETRY_MS)
      return () => {
        if (timer) clearInterval(timer)
        if (patched && patched.uiWorkspace.startSession === patched.wrapped) {
          patched.uiWorkspace.startSession = patched.original
        }
        patched = null
      }
    }

    return {
      inject: [],
      apply(ctx) {
        ctx.effect(() => {
          const removeStyles = mountStyles()
          const removePatch = patchStartSession(ctx)
          const disconnect = observeComposers()
          return () => {
            disconnect?.()
            removePatch?.()
            removeStyles?.()
          }
        }, 'mobile-boost: styles and drawer handoff')
      },
      _internal: { STYLE_ATTR, CSS, mountStyles, patchStartSession, observeComposers },
    }
  },
})
