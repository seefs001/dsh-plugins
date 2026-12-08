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
[data-sidebar-drawer] [data-sidebar-list-area]{contain:layout style}
[data-sidebar-drawer] [data-sidebar-list-area] [data-row-key],[data-sidebar-drawer] [data-sidebar-list-area] .sgs-row{content-visibility:auto;contain-intrinsic-size:auto 32px}
[data-chat-flow] [data-chat-flow-key]:not([hidden]):not([data-turn-process-hidden]):not([data-chat-motion]):not([data-chat-flow-kind="compaction"]):not(:nth-last-child(-n+4)){content-visibility:auto;contain-intrinsic-size:auto 96px}
[data-chat-flow][data-chat-motion]>*{transition:none!important}
[data-composer-card],[data-composer-input],[data-sidebar-list-area] [data-row-key]{touch-action:manipulation}
[data-composer-card]{box-shadow:0 0 0 .5px var(--dsw-elevation-stroke-color,var(--dsw-alias-border-l2))}
}
@media (prefers-reduced-motion:reduce){
[data-sidebar-drawer],[data-sidebar-drawer] *,[data-chat-flow]>*{transition:none!important;animation:none!important}
}`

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
          return () => {
            removePatch?.()
            removeStyles?.()
          }
        }, 'mobile-boost: styles and drawer handoff')
      },
      _internal: { STYLE_ATTR, CSS, mountStyles, patchStartSession },
    }
  },
})
