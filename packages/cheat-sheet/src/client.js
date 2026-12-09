window.__ModuleLoader__.load({
  id: 'dsh-cheat-sheet',
  factory(require) {
    const React = require('react')
    const {
      DisclosureRow, InspectButton, TextShimmer, Tooltip,
      IconSkillOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'cheat-sheet'
    const SKILL_SOURCE = 'skill'
    const MANUAL_COUNTS_PATH = 'cheat-sheet/manual-counts'
    const MANUAL_CACHE_TTL_MS = 5000
    const SKILL_PATCH_RETRY_MS = 500
    const SKILL_PATCH_MAX_RETRIES = 60

    function matchTier(name, terms) {
      if (terms.length === 0) return 0
      const lower = typeof name === 'string' ? name.toLowerCase() : ''
      if (terms.length === 1 && lower === terms[0]) return 4
      let score = 0
      for (const term of terms) {
        score += lower.startsWith(term) ? 3 : lower.includes(term) ? 2 : 1
      }
      return score
    }

    function countOf(manualCounts, name) {
      if (!manualCounts || typeof name !== 'string' || !Object.hasOwn(manualCounts, name)) return 0
      const value = manualCounts[name]
      return Number.isFinite(value) && value > 0 ? value : 0
    }

    function sortSkillCandidates(rows, query, manualCounts) {
      if (!Array.isArray(rows) || rows.length <= 1 || !manualCounts) return rows
      let hasPositive = false
      for (const key in manualCounts) {
        if (Object.hasOwn(manualCounts, key) && manualCounts[key] > 0) {
          hasPositive = true
          break
        }
      }
      if (!hasPositive) return rows
      const terms = typeof query === 'string' ? query.trim().toLowerCase().split(/\s+/u).filter(Boolean) : []
      return rows
        .map((row, index) => ({
          row,
          index,
          tier: matchTier(row?.name, terms),
          count: countOf(manualCounts, row?.name),
        }))
        .toSorted((a, b) => b.tier - a.tier || b.count - a.count || a.index - b.index)
        .map(item => item.row)
    }

    function createManualCountsCache() {
      let counts = {}
      let fetchedAt = 0
      let dirty = true
      let inflight = null
      const load = () => {
        if (!dirty && fetchedAt > 0 && Date.now() - fetchedAt < MANUAL_CACHE_TTL_MS) {
          return Promise.resolve(counts)
        }
        if (inflight) return inflight
        inflight = fetch(MANUAL_COUNTS_PATH, {
          cache: 'no-store',
          headers: { accept: 'application/json' },
        })
          .then(res => (res.ok ? res.json() : null))
          .then(body => {
            const next = body?.manualCounts
            if (next && typeof next === 'object' && !Array.isArray(next)) counts = next
            fetchedAt = Date.now()
            dirty = false
            return counts
          })
          .catch(() => {
            fetchedAt = Date.now()
            return counts
          })
          .finally(() => {
            inflight = null
          })
        return inflight
      }
      return {
        load,
        markDirty() {
          dirty = true
        },
      }
    }
    const DICTS = {
      en: {
        title: 'Skill cheat sheet',
        loading: 'Loading skills…',
        loadFailed: 'Could not load skills: {message}',
        tvStopped: 'Stopped',
        tvInspect: 'Inspect',
        tvInput: 'IN',
        tvOutput: 'OUT',
        tvPinsCount: '{n} pinned',
        tvPinned: 'pinned',
        tvUnpinned: 'unpinned',
      },
      zh: {
        title: '技能速查',
        loading: '正在加载 Skill…',
        loadFailed: '无法加载 Skill：{message}',
        tvStopped: '已中止',
        tvInspect: '查看',
        tvInput: '输入',
        tvOutput: '输出',
        tvPinsCount: '{n} 个置顶',
        tvPinned: '已置顶',
        tvUnpinned: '已取消置顶',
      },
    }



    const svg = (children, props) => h('svg', { viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', strokeWidth: 1.45, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, ...props }, ...children)
    const SheetIcon = () => svg([
      h('path', { key: 'l', d: 'M10 6.2C8.5 5 6 4.5 2.8 4.8v10.2c3.2-.3 5.7.2 7.2 1.4' }),
      h('path', { key: 'r', d: 'M10 6.2c1.5-1.2 4-1.7 7.2-1.4v10.2c-3.2-.3-5.7.2-7.2 1.4' }),
      h('path', { key: 's', d: 'M10 6.2v10.2' }),
    ])

    function dismissComposerMenus(el) {
      if (typeof document === 'undefined' || typeof KeyboardEvent !== 'function') return
      const card = el?.closest?.('[data-composer-card]') ?? null
      const dispatchEsc = target => {
        target?.dispatchEvent?.(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }))
      }
      if (document.querySelector('.mh-menu')) dispatchEsc(el ?? card ?? document)
      const modelMenu = document.querySelector('[data-model-menu]')
      if (modelMenu) dispatchEsc(modelMenu)
      else if (card?.querySelector('[role="listbox"]:not(.mh-viewport):not(.mh-menu), [role="menu"]')) dispatchEsc(card)
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.skills', 'inputTriggers'],
      apply(ctx) {
        for (const [lang, dict] of Object.entries(DICTS)) {
          ctx.effect(() => ctx.locale.register(NS, lang, dict), `cheat-sheet: ${lang}`)
        }
        const cleanups = []
        ctx.effect(() => () => {
          while (cleanups.length) cleanups.pop()?.()
        }, 'cheat-sheet: cleanup')

        let SheetComp = null
        let sheetPromise = null
        const listeners = new Set()
        const initSheet = mod => {
          if (!SheetComp) {
            const built = mod.createSheet(ctx)
            SheetComp = built.Sheet
            if (typeof built.dispose === 'function') cleanups.push(built.dispose)
          }
          return SheetComp
        }
        const loadSheet = () => {
          if (SheetComp) return Promise.resolve(SheetComp)
          if (!sheetPromise && typeof require.async === 'function') {
            sheetPromise = require.async('./client.page.js').then(mod => {
              const comp = initSheet(mod)
              for (const fn of listeners) fn()
              return comp
            }, err => {
              sheetPromise = null
              throw err
            })
          }
          return sheetPromise
        }
        function SheetLoader(props) {
          const [, setTick] = React.useState(0)
          React.useEffect(() => {
            const onReady = () => setTick(n => n + 1)
            listeners.add(onReady)
            if (!SheetComp) loadSheet()?.catch(() => { props.onDismiss?.() })
            return () => { listeners.delete(onReady) }
          }, [])
          return SheetComp ? h(SheetComp, props) : null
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

        const prefsListeners = new Set()
        let prefsVersion = 0
        const subscribePrefs = fn => { prefsListeners.add(fn); return () => { prefsListeners.delete(fn) } }
        const getPrefsVersion = () => prefsVersion

        function Trigger(props) {
          const [open, setOpen] = React.useState(false)
          const triggerRef = React.useRef(null)
          const label = props.t('title')
          const triggerBtn = h('button', {
            ref: triggerRef,
            type: 'button', className: 'dcs-trigger', title: Tooltip ? undefined : label, 'aria-label': label, 'aria-haspopup': 'dialog',
            onClick: () => {
              dismissComposerMenus(triggerRef.current)
              setOpen(true)
            },
          }, h(SheetIcon), h('span', null, label))
          const sheetProps = { ...props, key: props.sessionId, subscribePrefs, getPrefsVersion, onDismiss: () => setOpen(false) }
          return h(React.Fragment, null,
            Tooltip ? h(Tooltip, { label, side: 'top', portal: true }, triggerBtn) : triggerBtn,
            open ? (SheetComp ? h(SheetComp, sheetProps) : h(SheetLoader, sheetProps)) : null)
        }

        function CheatSheetToolRow({ phase, block, inspect, useDisclosure, t }) {
          const { expanded, toggle } = useDisclosure()
          const settled = phase === 'result' && block && 'kind' in block
          const call = settled ? block.call : block
          let args = {}
          try {
            const parsed = JSON.parse(call?.argsRaw ?? '{}')
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) args = parsed
          } catch {}
          const text = settled && Array.isArray(block.content)
            ? block.content.filter(item => item.type === 'text').map(item => item.text).join('\n') : ''
          let payload = null
          if (text) { try { payload = JSON.parse(text) } catch {} }
          const action = typeof args.action === 'string' ? args.action : block?.args?.text?.('action') ?? ''
          const state = phase === 'preparing' ? 'preparing'
            : !settled ? 'running'
              : block.error?.code === 'interrupted' ? 'stopped'
                : block.isError ? 'error' : 'ok'
          const running = state === 'preparing' || state === 'running'
          let detail = ''
          if (state === 'stopped') detail = t('tvStopped')
          else if (state === 'error') detail = text.split('\n')[0] || ''
          else if (typeof args.name === 'string' && args.name) {
            detail = `${args.name}${typeof args.pinned === 'boolean' ? ` · ${t(args.pinned ? 'tvPinned' : 'tvUnpinned')}` : ''}`
          } else if (Array.isArray(payload?.pinned)) {
            detail = t('tvPinsCount', { n: payload.pinned.length })
          }
          const summary = state === 'error' || state === 'stopped' ? detail : [action, detail].filter(Boolean).join(' · ')
          const inputText = Object.keys(args).length > 0 ? JSON.stringify(args, null, 2) : ''
          const outputText = payload !== null ? JSON.stringify(payload, null, 2) : text
          const expandable = state !== 'preparing' && Boolean(inputText || outputText)
          const open = expanded && expandable
          return h('div', { className: 'dcs-tv', 'data-inspect-scope': '', 'data-tool': 'cheat_sheet', 'data-state': state },
            h(DisclosureRow, {
              rowClassName: 'dcs-tv-row',
              icon: h(IconSkillOutlineRegular, { size: 14 }),
              title: t('title'),
              running,
              open,
              expandable,
              expandOnRowClick: true,
              keepContentWhenOpen: true,
              onToggle: toggle,
              collapsedContent: state === 'preparing' || !summary ? null : h(React.Fragment, null,
                h('span', { className: 'dcs-tv-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
                h('span', { className: `dcs-tv-summary${state === 'error' ? ' is-err' : state === 'stopped' ? ' is-stop' : ''}` },
                  h(TextShimmer, null, summary))),
            },
            open ? h('div', { className: 'dcs-tv-body' },
              h('div', { className: 'dcs-tv-io' },
                inputText ? h('div', { className: 'dcs-tv-io-sec' },
                  h('span', { className: 'dcs-tv-io-label' }, t('tvInput')),
                  h('span', { className: 'dcs-tv-io-text' }, inputText)) : null,
                inputText && outputText ? h('span', { className: 'dcs-tv-io-div', 'aria-hidden': true }) : null,
                outputText ? h('div', { className: 'dcs-tv-io-sec' },
                  h('span', { className: 'dcs-tv-io-label' }, t('tvOutput')),
                  h('span', { className: 'dcs-tv-io-text', 'data-error': state === 'error' || undefined }, outputText)) : null),
              inspect ? h(InspectButton, { label: t('tvInspect'), onClick: inspect }) : null) : null))
        }

        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
          name: 'tool.call.toolview', key: 'cheat_sheet', locale: NS, priority: -10,
        }, CheatSheetToolRow))

        const listSkills = (sessionId, signal) => ctx.remote.skills.list({ sessionId }, signal)
        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left', id: 'cheat-sheet', order: 80, locale: NS,
          inject: () => ({ listSkills }),
        }, Trigger))

        const manualCache = createManualCountsCache()
        ctx.effect(() => {
          if (typeof window === 'undefined' || typeof document === 'undefined') return undefined
          const onWake = () => {
            if (!document.hidden) manualCache.markDirty()
          }
          window.addEventListener('focus', onWake)
          document.addEventListener('visibilitychange', onWake)
          const unsubFs = getDshFsEventsBus()?.subscribe('prefs-cheat-sheet', () => {
            manualCache.markDirty()
            prefsVersion += 1
            for (const fn of prefsListeners) { try { fn() } catch {} }
          }) ?? null
          return () => {
            unsubFs?.()
            window.removeEventListener('focus', onWake)
            document.removeEventListener('visibilitychange', onWake)
          }
        }, 'cheat-sheet: manual counts wake refresh')

        // external: The host skill trigger can register after this plugin.
        ctx.effect(() => {
          let patched = null
          const tryPatch = () => {
            if (patched) return true
            const src = ctx.inputTriggers.live?.sources?.find(s => s.trigger === '/' && s.name === SKILL_SOURCE)
            if (!src) return false
            const originalCandidates = src.candidates
            const originalOnPick = src.onPick
            src.candidates = async function (session, req) {
              const [rows, manualCounts] = await Promise.all([
                originalCandidates.call(this, session, req),
                manualCache.load(),
              ])
              if (req?.signal?.aborted || !Array.isArray(rows)) return rows
              return sortSkillCandidates(rows, req?.query ?? '', manualCounts)
            }
            if (typeof originalOnPick === 'function') {
              src.onPick = function (...args) {
                manualCache.markDirty()
                return originalOnPick.apply(this, args)
              }
            }
            patched = { src, originalCandidates, originalOnPick }
            return true
          }
          let tries = 0
          const timer = tryPatch() ? null : setInterval(() => {
            if (tryPatch() || ++tries >= SKILL_PATCH_MAX_RETRIES) clearInterval(timer)
          }, SKILL_PATCH_RETRY_MS)
          return () => {
            if (timer) clearInterval(timer)
            if (patched) {
              patched.src.candidates = patched.originalCandidates
              if (typeof patched.originalOnPick === 'function') patched.src.onPick = patched.originalOnPick
              patched = null
            }
          }
        }, 'cheat-sheet: / skill order')
      },
      _internal: { sortSkillCandidates },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.dcs-trigger{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;font:inherit;cursor:pointer;height:28px;padding:0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px;font-weight:500;white-space:nowrap;transition:background-color .15s,color .15s}
.dcs-trigger svg{flex:none;width:14px;height:14px}
.dcs-trigger:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@media(hover:hover){.dcs-trigger:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
@media(max-width:768px){.dcs-trigger{width:28px;padding:0}.dcs-trigger span{display:none}}
@container (max-width:460px){.dcs-trigger{width:28px;padding:0}.dcs-trigger span{display:none}}
@media(pointer:coarse){.dcs-trigger{width:auto;height:auto;min-height:36px;min-width:36px}}


.dcs-tv{display:flex;flex-direction:column}
.dcs-tv-row{min-width:0}
.dcs-tv-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}
.dcs-tv-summary{flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.dcs-tv-summary.is-err{color:var(--dsw-alias-state-error-primary)}
.dcs-tv-summary.is-stop{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.dcs-tv-body{display:flex;flex-direction:column;min-width:0}
.dcs-tv-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}
.dcs-tv-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto;overscroll-behavior:contain}
.dcs-tv-io-sec::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-sm)}
.dcs-tv-io-sec::-webkit-scrollbar-track{margin:6px 0}
.dcs-tv-io-div{grid-column:1/-1;height:.5px;background:var(--dsw-alias-border-l2)}
.dcs-tv-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}
.dcs-tv-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}
.dcs-tv-io-text[data-error]{color:var(--dsw-alias-state-error-primary)}
@media (prefers-reduced-motion:reduce){.dcs-trigger{transition:none}}
` },
    },
  }),
})
