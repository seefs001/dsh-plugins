window.__ModuleLoader__.load({
  id: 'dsh-service-tier',
  factory(require) {
    const React = require('react')
    let createPortal = null
    try { createPortal = require('react-dom')?.createPortal ?? null } catch {}
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const { Menu, Button, Tooltip } = prim
    const h = React.createElement
    const NS = 'service-tier'

    const store = {
      state: { tiers: {}, providers: [], ultrafastModels: [], saving: false, failure: null },
      listeners: new Set(),
      get: () => store.state,
      subscribe(fn) { store.listeners.add(fn); return () => store.listeners.delete(fn) },
      set(patch) { store.state = { ...store.state, ...patch }; store.listeners.forEach(fn => fn()) },
      loading: null,
      reload: false,
      load(invalidate = false) {
        if (store.loading) {
          if (invalidate) store.reload = true
          return store.loading
        }
        const tiers = store.state.tiers
        store.loading = fetch('service-tier/state', { cache: 'no-store', headers: { accept: 'application/json' } })
          .then(r => r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)))
          .then(d => {
            if (store.reload) return
            store.set({
              tiers: store.state.tiers === tiers ? d.tiers ?? {} : store.state.tiers,
              providers: d.responsesProviders ?? [], ultrafastModels: d.ultrafastModels ?? [], readFailed: false,
            })
          })
          .catch(() => store.set({ readFailed: true }))
          .finally(() => {
            store.loading = null
            if (store.reload) {
              store.reload = false
              return store.load()
            }
          })
        return store.loading
      },
      async setTier(provider, model, tier) {
        if (store.state.saving) return
        store.set({ saving: true, failure: null })
        try {
          const r = await fetch('service-tier/set', {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify({ provider, model, tier }),
          })
          const d = await r.json()
          if (!r.ok) throw new Error(d.message ?? `HTTP ${r.status}`)
          store.set({ tiers: d.tiers })
        } catch (error) {
          if (!store.report?.(error.message)) store.set({ failure: { provider, model, message: error.message } })
        } finally { store.set({ saving: false }) }
      },
    }
    const useTiers = () => React.useSyncExternalStore(store.subscribe, store.get)


    function Tip({ label, side = 'top', disabled = false, children }) {
      if (Tooltip) return h(Tooltip, { label, side, portal: true, disabled }, children)
      return children
    }

    function renderBtn({ variant = 'ghost', size = 'sm', ...rest }, ...children) {
      if (Button) return h(Button, { variant, size, ...rest }, ...children)
      return h('button', { type: 'button', ...rest }, ...children)
    }

    function Bolt({ on, double = false }) {
      const viewWidth = double ? 26 : 16
      const width = double ? 22 : 16
      const path = {
        d: 'M9.2 1.5 3.5 9h4l-.8 5.5L12.5 7h-4z',
        fill: on ? 'currentColor' : 'none', stroke: 'currentColor', strokeWidth: 1.05, strokeLinejoin: 'round',
      }
      return h('svg', { viewBox: `0 0 ${viewWidth} 16`, width, height: 15, 'aria-hidden': true },
        h('path', path), double ? h('path', { ...path, transform: 'translate(10 0)' }) : null)
    }

    function Chevron() {
      return h('svg', {
        className: 'st-chev', viewBox: '0 0 10 10', width: 10, height: 10,
        fill: 'none', stroke: 'currentColor', strokeWidth: 1.05, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      }, h('path', { d: 'M2.5 3.75 5 6.25 7.5 3.75' }))
    }

    const CHOICES = [
      ['default', null, 'default'],
      ['priority', 'priority', 'label'],
      ['ultrafast', 'ultrafast', 'ultrafast'],
    ]

    function TierPicker({ tier, saving, setTier, t }) {
      const button = React.useRef(null)
      const [open, setOpen] = React.useState(false)
      const selectedId = tier ?? 'default'
      const selected = t(tier === 'ultrafast' ? 'ultrafast' : tier === 'priority' ? 'label' : 'default')
      const shortLabel = t(tier === 'ultrafast' ? 'ultrafast' : tier === 'priority' ? 'label' : 'standard')
      const label = `${t('speed')}: ${selected}`
      const isDouble = tier === 'ultrafast'

      return h(React.Fragment, null,
        h(Tip, { label: saving ? t('saving') : label, side: 'top', disabled: open },
          renderBtn({
            ref: button, variant: 'ghost', size: 'sm', className: 'st-btn', disabled: saving, 'aria-busy': saving,
            'data-active': tier !== undefined, 'data-wide': true, 'aria-label': label,
            'aria-haspopup': 'menu', 'aria-expanded': open, onClick: () => setOpen(v => !v),
          }, h(Bolt, { on: tier !== undefined, double: isDouble }), h('span', { className: 'st-label' }, shortLabel), h(Chevron))),
        Menu
          ? h(Menu, {
            open: open && !saving,
            portal: true,
            anchorRef: button,
            side: 'top',
            align: 'end',
            autoFocus: true,
            selectedId,
            items: [
              { type: 'label', id: 'header', text: t('speed') },
              ...CHOICES.map(([id, , key]) => ({ id, label: t(key), disabled: saving })),
            ],
            onSelect: id => {
              setOpen(false)
              const found = CHOICES.find(([cid]) => cid === id)
              if (found && found[1] !== (tier ?? null)) setTier(found[1])
            },
            onClose: () => setOpen(false),
          })
          : null)
    }

    return {
      inject: ['slots', 'locale', 'modelDirectories'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'en', { label: 'Fast', standard: 'Standard', fastOn: 'Fast: On ({model})', fastOff: 'Fast: Off ({model})', speed: 'Service tier · all sessions using this provider and model', retry: 'Could not load service tiers. Retry', default: 'Default speed', ultrafast: 'Ultrafast', saving: 'Saving service tier…', failed: 'Could not save service tier: ' }), 'service-tier: en')
        ctx.effect(() => ctx.locale.register(NS, 'zh', { label: '快速', standard: '标准', fastOn: '快速模式：已开启（{model}）', fastOff: '快速模式：已关闭（{model}）', speed: '服务档位 · 使用此提供商和模型的所有会话', retry: '服务档位读取失败，点击重试', default: '默认速度', ultrafast: '超快', saving: '正在保存服务档位…', failed: '服务档位保存失败：' }), 'service-tier: zh')
        const t = ctx.locale.bind(NS)
        ctx.effect(() => {
          store.report = message => {
            const menus = ctx.get('contextMenus')
            if (typeof menus?.notify !== 'function') return false
            menus.notify(t('failed') + message, false)
            return true
          }
          return () => { store.report = null }
        }, 'service-tier: notify')

        function FastToggle({ directory }) {
          const subscribeLocale = React.useCallback(fn => ctx.locale.subscribe(fn), [])
          const getLocaleSnap = React.useCallback(() => ctx.locale.getSnapshot(), [])
          React.useSyncExternalStore(subscribeLocale, getLocaleSnap)
          const { tiers, providers, ultrafastModels, saving, failure, readFailed } = useTiers()
          const subscribeDir = React.useCallback(fn => directory.subscribe(fn), [directory])
          const getDirSnap = React.useCallback(() => directory.getSnapshot(), [directory])
          const dir = React.useSyncExternalStore(subscribeDir, getDirSnap)
          const catalog = React.useRef(dir?.groups)
          React.useEffect(() => {
            store.load(catalog.current !== dir?.groups)
            catalog.current = dir?.groups
          }, [directory, dir?.groups])
          React.useEffect(() => {
            if (!failure) return undefined
            const timer = setTimeout(() => store.set({ failure: null }), 5000)
            return () => clearTimeout(timer)
          }, [failure])
          const current = dir?.current
          if (!current) return null
          if (readFailed) return h(Tip, { label: t('retry') },
            renderBtn({ className: 'st-btn', 'data-icon-only': true, 'aria-label': t('retry'), onClick: () => store.load() }, '↻'))
          if (!providers.includes(current.provider)) return null
          const route = `${current.provider}/${current.model}`
          const tier = tiers[route]
          const on = tier !== undefined
          const setTier = value => store.setTier(current.provider, current.model, value)
          const stateLabel = `${t('speed')}: ${t(on ? 'fastOn' : 'fastOff', { model: current.model })}`
          const errorNode = failure?.provider === current.provider && failure.model === current.model
            ? h('span', { role: 'alert', className: 'st-error' }, t('failed') + failure.message)
            : null
          return h('span', { className: 'st-wrap' },
            ultrafastModels.includes(current.model)
              ? h(TierPicker, { key: route, tier, saving, setTier, t })
              : h(Tip, { label: saving ? t('saving') : stateLabel, side: 'top' },
                renderBtn({
                  variant: 'ghost', size: 'sm', className: 'st-btn', disabled: saving, 'aria-busy': saving,
                  'data-active': on, 'aria-pressed': on, 'aria-label': stateLabel,
                  onClick: () => setTier(on ? null : 'priority'),
                }, h(Bolt, { on }), h('span', { className: 'st-label' }, t('label')))),
            errorNode && createPortal && typeof document !== 'undefined' && document.body
              ? createPortal(errorNode, document.body)
              : errorNode)
        }

        const EMPTY = { subscribe: () => () => {}, getSnapshot: () => null }
        ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
          name: 'conversation.input.right', id: 'service-tier', order: 1000,
          label: () => t('label'),
          inject: sessionId => {
            try { return { directory: ctx.modelDirectories.directoryFor(sessionId).store } } catch { return { directory: EMPTY } }
          },
        }, FastToggle))
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.st-btn.st-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;min-width:28px;width:auto;height:28px;padding:0 6px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;white-space:nowrap;cursor:pointer;transition:background-color .15s,color .15s}
.st-btn.st-btn[data-icon-only=true]{width:28px;padding:0}
.st-btn.st-btn[data-wide=true]{width:auto;padding:0 6px}
.st-label{font-size:12px;line-height:18px;font-weight:500}
.st-btn[data-active=false] .st-label{font-weight:400;opacity:.85}
.st-btn svg{flex:none}
.st-chev{opacity:.72}
.st-btn.st-btn:disabled{opacity:.6;cursor:wait}
.st-wrap{position:relative;display:inline-flex}
.st-error{position:fixed;left:50%;bottom:max(16px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:1100;pointer-events:none;box-sizing:border-box;width:max-content;max-width:min(26em,calc(100vw - 24px));padding:8px 12px;border:0;border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);font-size:12px;line-height:18px;overflow-wrap:anywhere;color:var(--dsw-alias-state-error-primary)}
.st-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.st-btn.st-btn[data-active=true]{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
@media (hover:hover){.st-btn.st-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.st-btn.st-btn[data-active=true]:hover:not(:disabled){color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}}
@media (prefers-reduced-motion:reduce){.st-btn.st-btn{transition:none}}
@container (max-width:460px){.st-label{display:none}.st-btn.st-btn:not([data-wide=true]){width:28px;padding:0}}
@media (max-width:600px){.st-label{display:none}.st-btn.st-btn:not([data-wide=true]){width:28px;padding:0}}
[data-composer-compact] .st-label{display:none}
[data-composer-compact] .st-btn.st-btn:not([data-wide=true]){width:28px;padding:0}
@media (pointer:coarse){.st-btn.st-btn{min-width:32px;height:32px}.st-btn.st-btn[data-icon-only=true]{width:32px}.st-btn.st-btn[data-wide=true]{width:auto;padding:0 6px}}
` },
    },
  }),
})
