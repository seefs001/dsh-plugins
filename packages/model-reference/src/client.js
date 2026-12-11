window.__ModuleLoader__.load({
  id: 'dsh-model-reference',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const NS = 'model-reference'
    const SOURCE = 'model-reference'
    const HASH_HOST_ID = 'model-reference'

    function hashMenuBus() {
      if (typeof window === 'undefined') return null
      if (!window.__DSH_HASH_MENU__) {
        const sources = new Map()
        const listeners = new Set()
        const hosts = new Set()
        let rev = 0
        const emit = () => { rev += 1; listeners.forEach(fn => fn()) }
        window.__DSH_HASH_MENU__ = {
          version: 2,
          register(source) {
            sources.set(source.id, source)
            emit()
            return () => {
              if (sources.get(source.id) === source) {
                sources.delete(source.id)
                emit()
              }
            }
          },
          registerHost(hostId) {
            hosts.add(hostId)
            emit()
            return () => {
              hosts.delete(hostId)
              emit()
            }
          },
          isActiveHost(hostId) {
            return hosts.values().next().value === hostId
          },
          listSources() {
            return [...sources.values()].toSorted((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.id.localeCompare(b.id))
          },
          subscribe(fn) {
            listeners.add(fn)
            return () => listeners.delete(fn)
          },
          getSnapshot() { return rev },
        }
      }
      return window.__DSH_HASH_MENU__
    }

    function detectHash(card) {
      const sel = typeof window !== 'undefined' ? window.getSelection?.() : null
      if (!card || !sel || sel.rangeCount === 0 || !sel.isCollapsed || sel.anchorOffset <= 0) return null
      const node = sel.anchorNode
      if (!node || node.nodeType !== 3) return null
      const text = node.textContent ?? ''
      if (!text.includes('#') || !card.contains(node)) return null
      const m = /(^|\s)#([^\s#]*)$/u.exec(text.slice(0, sel.anchorOffset))
      if (!m || /^\d/u.test(m[2])) return null
      return { query: m[2], length: m[2].length + 1 }
    }

    function tokenMatcher(query) {
      const parts = query.toLowerCase().split(/[\s/]+/u).filter(Boolean)
      return fields => {
        if (parts.length === 0) return true
        const keys = []
        for (const field of fields) {
          const s = String(field ?? '').toLowerCase()
          for (const m of s.matchAll(/(?:^|[\s\-/._])([^\s\-/._])/gu)) keys.push(s.slice(m.index + m[0].length - m[1].length))
        }
        return parts.every(p => keys.some(k => k.startsWith(p)))
      }
    }

    function match(groups, query) {
      const hits = tokenMatcher(query)
      const out = []
      for (const g of groups) for (const m of g.models) {
        if (hits([m.name, m.id, g.name, g.id])) out.push({ provider: g.id, providerName: g.name, model: m.id, name: m.name, reasoning: m.reasoning })
      }
      return out
    }

    function parseRef(ref) {
      const q = ref.indexOf('?')
      const route = q < 0 ? ref : ref.slice(0, q)
      const params = new URLSearchParams(q < 0 ? '' : ref.slice(q + 1))
      const i = route.indexOf('/')
      const rawTier = params.get('tier')
      const tier = rawTier === 'priority' || rawTier === 'ultrafast' ? rawTier : undefined
      return { provider: route.slice(0, i), model: route.slice(i + 1), effort: params.get('effort') ?? undefined, tier, fast: tier !== undefined }
    }

    function serialize(ref) {
      const r = parseRef(ref)
      const parts = [`provider=${r.provider}`, `model=${r.model}`]
      if (r.effort) parts.push(`reasoning_effort=${r.effort}`)
      if (r.tier) parts.push(`service_tier=${r.tier}`)
      return `#model(${parts.join(', ')})`
    }

    const SENT = /#model\(provider=([^,\s()]+), model=([^()\r\n]+?)(?:, reasoning_effort=([^,\s()]+))?(?:, service_tier=(priority|ultrafast))?\)/gu
    const sentRule = {
      id: 'model',
      order: 30,
      match(text, from) {
        SENT.lastIndex = from
        const m = SENT.exec(text)
        if (!m) return undefined
        const data = { provider: m[1], model: m[2], fast: m[4] !== undefined }
        if (m[3] !== undefined) data.effort = m[3]
        return { id: 'model', start: m.index, end: m.index + m[0].length, data }
      },
    }

    function chipLabel(data, groups) {
      const group = groups?.find(g => g.id === data.provider)
      const baseModel = data.model.replace(/\[[^[\]]*\]$/u, '')
      const model = group?.models.find(m => m.id === data.model)
        ?? (baseModel !== data.model ? group?.models.find(m => m.id === baseModel) : undefined)
      const effortName = data.effort === undefined ? undefined : model?.reasoning?.efforts.find(e => e.id === data.effort)?.name ?? data.effort
      return `#${model?.name ?? data.model}${effortName ? ` · ${effortName}` : ''}${data.fast ? ' ⚡' : ''}`
    }

    const prefs = {
      state: { efforts: {}, tiers: {}, fastProviders: [] },
      listeners: new Set(),
      get: () => prefs.state,
      subscribe(fn) { prefs.listeners.add(fn); return () => prefs.listeners.delete(fn) },
      set(patch) { prefs.state = { ...prefs.state, ...patch }; prefs.listeners.forEach(fn => fn()) },
      async loadEfforts() {
        try {
          const r = await fetch('model-reference/state', { headers: { accept: 'application/json' } })
          if (r.ok) prefs.set({ efforts: (await r.json()).efforts ?? {} })
        } catch {}
        return prefs.state.efforts
      },
      refresh() {
        const json = path => fetch(path, { headers: { accept: 'application/json' } }).then(r => r.ok ? r.json() : null).catch(() => null)
        prefs.loadEfforts()
        json('service-tier/state').then(d => { if (d) prefs.set({ tiers: d.tiers ?? {}, fastProviders: d.responsesProviders ?? [] }) })
      },
    }

    function decorate(item, p, current) {
      const key = `${item.provider}/${item.model}`
      const efforts = item.reasoning?.efforts ?? []
      let effort = p.efforts[key]
      if (effort === undefined && current && current.provider === item.provider && current.model === item.model) effort = current.reasoningEffort
      if (effort === undefined) effort = item.reasoning?.defaultEffort
      if (effort !== undefined && efforts.length > 0 && !efforts.some(e => e.id === effort)) effort = item.reasoning?.defaultEffort
      const effortName = effort === undefined ? undefined : efforts.find(e => e.id === effort)?.name ?? effort
      const tier = p.fastProviders.includes(item.provider) ? p.tiers[key] : undefined
      const fast = tier === 'priority' || tier === 'ultrafast'
      const params = new URLSearchParams()
      if (effort !== undefined) params.set('effort', effort)
      if (fast) params.set('tier', tier)
      const qs = params.toString()
      return { ...item, effort, effortName, fast, ref: qs ? `${key}?${qs}` : key }
    }

    function restoreEffort(selection, state, efforts) {
      const current = state.current
      if (current?.provider === selection.provider && current.model === selection.model) return selection
      const model = state.groups.find(g => g.id === selection.provider)?.models.find(m => m.id === selection.model)
      const reasoning = model?.reasoning
      if (selection.reasoningEffort !== undefined && selection.reasoningEffort !== reasoning?.defaultEffort) return selection
      const effort = efforts[`${selection.provider}/${selection.model}`]
      if (!reasoning?.efforts.some(e => e.id === effort)) return selection
      return { ...selection, reasoningEffort: effort }
    }

    // external: Both host model pickers call ModelDirectory.select directly.
    function installEffortMemory(ModelDirectory) {
      const original = ModelDirectory.prototype.select
      async function select(selection) {
        const state = this.store.getSnapshot()
        const sameModel = state.current?.provider === selection.provider && state.current.model === selection.model
        const efforts = sameModel ? prefs.state.efforts : await prefs.loadEfforts()
        return original.call(this, restoreEffort(selection, state, efforts))
      }
      ModelDirectory.prototype.select = select
      return () => {
        if (ModelDirectory.prototype.select === select) ModelDirectory.prototype.select = original
      }
    }

    function isGenericModelName(name) {
      return /^(?:cli\s+)?default$/iu.test(String(name ?? '').trim())
    }

    function formatHashItemLabels(decorated, duplicateNames) {
      const rawName = String(decorated.name ?? '').trim()
      const providerName = String(decorated.providerName ?? '').trim()
      const generic = isGenericModelName(rawName)
      const needsProvider = generic || duplicateNames.has(rawName.toLowerCase())
      if (!needsProvider || !providerName) return { name: rawName || decorated.model, desc: providerName }
      const acp = /^(.+?)\s*·\s*(ACP)$/iu.exec(providerName)
      if (acp) {
        const lead = acp[1].trim()
        if (lead && lead.toLowerCase() !== rawName.toLowerCase() && (generic || !rawName.toLowerCase().includes(lead.toLowerCase()))) {
          return { name: `${lead} · ${rawName}`, desc: acp[2] }
        }
        return { name: rawName, desc: providerName }
      }
      if (providerName.toLowerCase() !== rawName.toLowerCase() && (generic || !rawName.toLowerCase().includes(providerName.toLowerCase()))) {
        return { name: `${providerName} · ${rawName}`, desc: '' }
      }
      return { name: rawName, desc: providerName }
    }

    const Bolt = () => h('svg', { viewBox: '0 0 16 16', width: 12, height: 12, 'aria-hidden': true },
      h('path', { d: 'M9.2 1.5 3.5 9h4l-.8 5.5L12.5 7h-4z', fill: 'currentColor', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round' }))

    const ModelGlyph = () => h('svg', {
      viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      style: { display: 'block', margin: 'auto' },
    },
    h('path', { d: 'M8 1.9 13.3 5v6L8 14.1 2.7 11V5z' }),
    h('path', { d: 'M8 8 13.3 5M8 8v6.1M8 8 2.7 5' }))


    return {
      inject: ['slots', 'locale', 'modelDirectories', 'inputTriggers', 'sessions', 'uiConversation'],
      apply(ctx) {
        const { ModelDirectory } = require('@deepseek-ai/dsh-client-ui-model-selection')
        ctx.effect(() => installEffortMemory(ModelDirectory), 'model-reference: restore model efforts')
        ctx.effect(() => ctx.locale.register(NS, 'en', { title: 'Reference a model', aria: 'Models', fast: 'Fast' }), 'model-reference: en')
        ctx.effect(() => ctx.locale.register(NS, 'zh', { title: '引用模型', aria: '模型', fast: '快速' }), 'model-reference: zh')
        const t = ctx.locale.bind(NS)

        ctx.effect(() => ctx.inputTriggers.registerSource({
          trigger: '@', name: SOURCE, showGroupTitle: false, order: 1000,
          candidates: async () => [],
          onPick: () => undefined,
          codec: { clipboardText: ref => { const r = parseRef(ref); return `#${r.provider}/${r.model}` }, serialize: ref => Promise.resolve(serialize(ref)) },
        }), 'model-reference: codec source')

        const { ReferenceChip, MenuSurface, useAnchoredMaxHeight } = require('@deepseek-ai/dsh-client-ui-primitives')
        const useMenuMaxHeight = typeof useAnchoredMaxHeight === 'function' ? useAnchoredMaxHeight : () => undefined
        ctx.uiConversation.userText.register(sentRule)
        function SentModelReference({ node, raw, directory }) {
          const groups = React.useSyncExternalStore(
            fn => directory ? directory.store.subscribe(fn) : () => {},
            () => directory ? directory.store.getSnapshot().groups : undefined)
          React.useEffect(() => {
            const s = directory?.store.getSnapshot()
            if (s && s.groups.length === 0 && s.status !== 'loading') directory.load().catch(() => {})
          }, [directory])
          return h(ReferenceChip, { label: chipLabel(node.data, groups), title: raw })
        }
        ctx.slots.inject('conversation.user.text.node', () => ctx.slots.register({
          name: 'conversation.user.text.node', key: 'model', priority: 100,
          inject: sessionId => {
            let directory = null
            try { directory = ctx.modelDirectories.directoryFor(sessionId) } catch {}
            return { directory }
          },
        }, SentModelReference))

        const directoryFor = sessionId => {
          try { return ctx.modelDirectories.directoryFor(sessionId) } catch { return null }
        }
        const bus = hashMenuBus()
        if (bus) {
          ctx.effect(() => bus.registerHost(HASH_HOST_ID), 'model-reference: hash menu host')
          ctx.effect(() => bus.register({
            id: 'models',
            order: 20,
            title: () => t('title'),
            onOpen(sessionId) {
              prefs.refresh()
              const directory = directoryFor(sessionId)
              const s = directory?.store.getSnapshot()
              if (s && s.groups.length === 0 && s.status !== 'loading') directory.load().catch(() => {})
            },
            subscribe(sessionId, listener) {
              const directory = directoryFor(sessionId)
              const offs = [
                prefs.subscribe(listener),
                ctx.locale.subscribe(listener),
                directory ? directory.store.subscribe(listener) : null,
              ].filter(Boolean)
              return () => { for (const off of offs) off() }
            },
            getItems(sessionId, query) {
              const dir = directoryFor(sessionId)?.store.getSnapshot()
              if (!dir) return []
              const p = prefs.get()
              const matches = match(dir.groups, query)
              const counts = new Map()
              for (const it of matches) {
                const key = String(it.name ?? '').trim().toLowerCase()
                if (key) counts.set(key, (counts.get(key) ?? 0) + 1)
              }
              const duplicateNames = new Set([...counts.entries()].filter(([, n]) => n > 1).map(([k]) => k))
              return matches.map(it => {
                const decorated = decorate(it, p, dir.current)
                const labels = formatHashItemLabels(decorated, duplicateNames)
                return {
                  key: `model:${decorated.provider}/${decorated.model}`,
                  prefix: h(ModelGlyph),
                  name: labels.name,
                  meta: decorated.effortName,
                  fast: decorated.fast,
                  desc: labels.desc,
                  raw: decorated,
                }
              })
            },
            pick(item, { sessionId, span, inputActions }) {
              const ref = item.ref
              const label = `#${item.name}${item.effortName ? ` · ${item.effortName}` : ''}${item.fast ? ' ⚡' : ''}`
              const reference = { source: SOURCE, ref, label, clipboardText: `#${item.provider}/${item.model}` }
              const actx = ctx.sessions.scope(sessionId)
              const ok = actx?.bail(actx, 'slash/input-insert-reference', { reference, span }) === true
              if (!ok) inputActions.insertText(`${serialize(ref)} `, span)
            },
          }), 'model-reference: hash menu source')
        }

        function HashMenuBody({ sessionId, useInput, inputActions, bus: activeBus, busRev }) {
          const localeSnap = React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
          const listId = React.useId()
          const draftRev = useInput(s => s.draftRev)
          const phase = useInput(s => s.phase)
          const anchorRef = React.useRef(null)
          const cardRef = React.useRef(null)
          const menuRef = React.useRef(null)
          const frameRef = React.useRef(0)
          const [hit, setHit] = React.useState(null)
          const openRef = React.useRef(false)
          openRef.current = hit !== null
          const [index, setIndex] = React.useState(0)
          const navigated = React.useRef(false)
          const [sourceTick, setSourceTick] = React.useState(0)
          const dismissed = React.useRef(null)

          const card = React.useCallback(() => {
            if (cardRef.current?.isConnected) return cardRef.current
            const next = anchorRef.current?.closest('[data-composer-card]') ?? null
            cardRef.current = next
            return next
          }, [])
          React.useLayoutEffect(() => {
            cardRef.current = anchorRef.current?.closest('[data-composer-card]') ?? null
          }, [])
          const recompute = React.useCallback(() => {
            frameRef.current = 0
            if (phase !== 'plain' && phase !== 'claimed') { setHit(null); return }
            if (typeof document !== 'undefined' && document.querySelector('[role="dialog"][aria-modal="true"]')) { setHit(null); return }
            const found = detectHash(card())
            if (!found) { dismissed.current = null; setHit(null); return }
            if (dismissed.current === found.query) { setHit(null); return }
            setHit(prev => prev && prev.query === found.query && prev.length === found.length ? prev : found)
          }, [phase, card])
          const scheduleRecompute = React.useCallback(() => {
            if (frameRef.current) return
            frameRef.current = requestAnimationFrame(recompute)
          }, [recompute])
          React.useEffect(() => {
            scheduleRecompute()
          }, [scheduleRecompute, draftRev])
          React.useEffect(() => {
            const onSelectionChange = () => {
              if (!openRef.current) {
                const c = card()
                const active = typeof document !== 'undefined' ? document.activeElement : null
                if (!c || !active || !c.contains(active)) return
              }
              scheduleRecompute()
            }
            document.addEventListener('selectionchange', onSelectionChange)
            return () => {
              document.removeEventListener('selectionchange', onSelectionChange)
              if (frameRef.current) { cancelAnimationFrame(frameRef.current); frameRef.current = 0 }
            }
          }, [card, scheduleRecompute])

          const open = hit !== null
          const sources = React.useMemo(() => activeBus.listSources(), [activeBus, busRev])
          React.useEffect(() => {
            if (!open) return undefined
            const bump = () => setSourceTick(n => n + 1)
            const offs = sources.map(src => {
              src.onOpen?.(sessionId)
              return src.subscribe?.(sessionId, bump)
            }).filter(Boolean)
            return () => { for (const off of offs) off() }
          }, [open, sources, sessionId])

          const { sections, flat } = React.useMemo(() => {
            if (!open) return { sections: [], flat: [] }
            const nextSections = []
            const nextFlat = []
            for (const source of sources) {
              const items = source.getItems(sessionId, hit.query)
              if (!items.length) continue
              const mapped = items.map(item => {
                const entry = { source, item, flatIndex: nextFlat.length }
                nextFlat.push(entry)
                return entry
              })
              nextSections.push({ id: source.id, title: source.title(), items: mapped })
            }
            return { sections: nextSections, flat: nextFlat }
          }, [open, sources, sessionId, hit, sourceTick, localeSnap])

          React.useEffect(() => { setIndex(0); navigated.current = false }, [hit?.query])
          const visible = open && flat.length > 0
          const activeIndex = visible ? Math.min(index, flat.length - 1) : 0
          const maxHeight = useMenuMaxHeight(menuRef, 320, visible ? `${flat.length}:${draftRev}` : null, 56)

          const pick = React.useCallback(entry => {
            if (!hit || !entry) return
            const caret = inputActions.captureInsertion()
            const span = { start: caret.end - hit.length, end: caret.end, draftRev: caret.draftRev }
            entry.source.pick(entry.item.raw, { sessionId, span, inputActions })
            setHit(null)
          }, [hit, inputActions, sessionId])

          const dismiss = React.useCallback(() => {
            if (hit) dismissed.current = hit.query
            setHit(null)
          }, [hit])

          React.useEffect(() => {
            if (!visible) return undefined
            const hasModalDialog = () => typeof document !== 'undefined' && Boolean(document.querySelector('[role="dialog"][aria-modal="true"]'))
            if (hasModalDialog()) { dismiss(); return undefined }
            const checkModal = () => {
              if (hasModalDialog()) dismiss()
            }
            const onKey = ev => {
              if (ev.defaultPrevented || ev.isComposing || ev.keyCode === 229) return
              if (hasModalDialog()) { dismiss(); return }
              if (ev.key === 'Escape') {
                dismiss()
                ev.preventDefault()
                ev.stopPropagation()
                ev.stopImmediatePropagation()
                return
              }
              const c = card()
              const target = ev.target
              if (!c || !(target instanceof Node) || !c.contains(target)) {
                queueMicrotask(checkModal)
                return
              }
              const inEditable = target instanceof HTMLElement
                && (target.isContentEditable || Boolean(target.closest('input, textarea, [contenteditable="true"], .ProseMirror')))
              if (!inEditable) {
                queueMicrotask(checkModal)
                return
              }
              let handled = true
              if (ev.key === 'ArrowDown') { navigated.current = true; setIndex(i => (i + 1) % flat.length) }
              else if (ev.key === 'ArrowUp') { navigated.current = true; setIndex(i => (i - 1 + flat.length) % flat.length) }
              else if (ev.key === 'Tab' && !ev.shiftKey) pick(flat[Math.min(index, flat.length - 1)])
              else if (ev.key === 'Enter' && !ev.shiftKey && navigated.current) pick(flat[Math.min(index, flat.length - 1)])
              else handled = false
              if (handled) { ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation() }
              else queueMicrotask(checkModal)
            }
            const onDown = ev => {
              if (!(ev.target instanceof Node)) return
              if (menuRef.current?.contains(ev.target)) return
              const c = card()
              if (c?.contains(ev.target)) {
                if (typeof Element !== 'undefined' && ev.target instanceof Element && ev.target.closest('button, [role="button"]')) dismiss()
                return
              }
              dismiss()
            }
            const onFocusIn = ev => {
              if (typeof Element !== 'undefined' && ev.target instanceof Element && ev.target.closest('[role="dialog"][aria-modal="true"]')) {
                dismiss()
                return
              }
              checkModal()
            }
            const onClick = () => {
              queueMicrotask(checkModal)
            }
            window.addEventListener('keydown', onKey, true)
            document.addEventListener('pointerdown', onDown, true)
            document.addEventListener('focusin', onFocusIn, true)
            document.addEventListener('click', onClick, true)
            return () => {
              window.removeEventListener('keydown', onKey, true)
              document.removeEventListener('pointerdown', onDown, true)
              document.removeEventListener('focusin', onFocusIn, true)
              document.removeEventListener('click', onClick, true)
            }
          }, [visible, flat, index, pick, dismiss, card])

          React.useEffect(() => {
            if (visible) document.getElementById(`${listId}-opt-${activeIndex}`)?.scrollIntoView({ block: 'nearest' })
          }, [visible, activeIndex, listId])

          const menuBody = h('div', {
            className: 'mh-viewport', role: 'listbox', 'aria-label': t('aria'), 'aria-activedescendant': `${listId}-opt-${activeIndex}`,
          },
          sections.map(sec => h(React.Fragment, { key: sec.id },
            h('div', { className: 'mh-title', role: 'presentation' }, sec.title),
            sec.items.map(entry => {
              const it = entry.item
              const i = entry.flatIndex
              return h('button', {
                key: it.key, id: `${listId}-opt-${i}`, type: 'button', role: 'option',
                className: 'mh-item', 'aria-selected': i === activeIndex,
                onMouseDown: ev => { ev.preventDefault(); pick(entry) },
                onMouseMove: i === activeIndex ? undefined : () => setIndex(i),
              },
              h('span', { className: 'mh-hash', 'aria-hidden': true }, it.prefix ?? '#'),
              h('span', { className: 'mh-name', title: it.name }, it.name),
              it.meta || it.fast ? h('span', { className: 'mh-meta' },
                it.meta ? h('span', null, it.meta) : null,
                it.fast ? h('span', { className: 'mh-bolt', role: 'img', 'aria-label': t('fast') }, h(Bolt)) : null) : null,
              it.desc ? h('span', { className: 'mh-desc', title: it.desc }, it.desc) : null)
            }))))
          const menuStyle = maxHeight > 0 ? { maxHeight } : undefined
          return h(React.Fragment, null,
            h('span', { ref: anchorRef, className: 'mh-anchor' }),
            visible
              ? (MenuSurface
                ? h(MenuSurface, { ref: menuRef, className: 'mh-menu', style: menuStyle }, menuBody)
                : h('div', { ref: menuRef, className: 'mh-menu is-fallback', style: menuStyle }, menuBody))
              : null)
        }

        function HashMenu(props) {
          const activeBus = hashMenuBus()
          const busRev = React.useSyncExternalStore(
            fn => activeBus ? activeBus.subscribe(fn) : () => {},
            () => activeBus ? activeBus.getSnapshot() : 0)
          if (!activeBus || !activeBus.isActiveHost(HASH_HOST_ID)) return null
          return h(HashMenuBody, { ...props, bus: activeBus, busRev })
        }

        ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
          name: 'conversation.input.overlay', id: 'model-reference', order: 1000,
          label: () => t('title'),
          inject: sessionId => ({ sessionId }),
        }, HashMenu))
      },
      _internal: { parseRef, serialize, sentRule, chipLabel, match, decorate, restoreEffort, installEffortMemory },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.mh-anchor{display:none}
.mh-menu{position:absolute;left:0;right:0;bottom:calc(100% + 4px);z-index:60;box-sizing:border-box;display:flex;flex-direction:column;max-height:min(320px,45dvh);overflow:hidden;padding:4px;border-radius:var(--dsw-radius-lg,12px);box-shadow:var(--dsw-elevation-prominent);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1)}
.mh-menu.is-fallback{background:var(--dsw-specific-menu);-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);backdrop-filter:var(--dsw-menu-backdrop-filter)}
.mh-viewport{display:flex;flex-direction:column;min-height:0;overflow-y:auto;overscroll-behavior:contain}
@media (max-width:768px),(pointer:coarse){.mh-menu.is-fallback{background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));backdrop-filter:none;-webkit-backdrop-filter:none}}
@media (pointer:coarse){.mh-item{min-height:36px}}
.mh-title{padding:5px 8px 2px;font-size:11px;line-height:15px;color:var(--dsw-alias-label-tertiary)}
.mh-title:not(:first-child){margin-top:4px;padding-top:7px;border-top:.5px solid var(--dsw-alias-border-l1)}
.mh-item{display:flex;align-items:center;gap:6px;width:100%;min-height:34px;padding:6px 8px;border:0;border-radius:var(--dsw-radius-md);background:transparent;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px;text-align:left;cursor:pointer}
.mh-item:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.mh-item[aria-selected=true]{background:var(--dsw-alias-interactive-bg-hover)}
.mh-hash,.mh-menu .mh-hash{flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;font-size:13px;line-height:1;color:var(--dsw-alias-menu-icon)}
.mh-name{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mh-meta{flex:none;display:inline-flex;align-items:center;gap:4px;font-size:12px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}
.mh-bolt{display:inline-flex;color:var(--dsw-alias-state-warn-primary)}
.mh-desc{flex:0 1 auto;min-width:0;max-width:45%;margin-left:auto;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-align:right;font-size:12px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}
[data-composer-card] span[title^="#"]>span[aria-hidden="true"]{display:none}
` },
    },
  }),
})
