window.__ModuleLoader__.load({
  id: 'dsh-cheat-sheet',
  factory(require) {
    const React = require('react')
    const {
      DisclosureRow, TextShimmer, Tooltip,
      IconInspectOutlineRegular, IconSkillOutlineRegular,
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
        title: 'Skill 速查表',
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

    const TRIGGER_CSS = `
.dcs-trigger{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;font:inherit;cursor:pointer;height:28px;padding:0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px;font-weight:500;white-space:nowrap;transition:background-color .15s,color .15s}
.dcs-trigger svg{flex:none;width:14px;height:14px}
.dcs-trigger:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@media(hover:hover){.dcs-trigger:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
@media(max-width:768px){.dcs-trigger{padding:0 6px}.dcs-trigger span{display:none}}
@container (max-width:460px){.dcs-trigger{padding:0 6px}.dcs-trigger span{display:none}}
`

    const TV_CSS = `
.dcs-tv{display:flex;flex-direction:column}
.dcs-tv-row{min-width:0}
.dcs-tv-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}
.dcs-tv-summary{flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.dcs-tv-summary.is-err{color:var(--dsw-alias-state-error-primary)}
.dcs-tv-summary.is-stop{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.dcs-tv-body{display:flex;flex-direction:column;min-width:0}
.dcs-tv-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}
.dcs-tv-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto}
.dcs-tv-io-sec::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-sm)}
.dcs-tv-io-sec::-webkit-scrollbar-track{margin:6px 0}
.dcs-tv-io-div{grid-column:1/-1;height:.5px;background:var(--dsw-alias-border-l2)}
.dcs-tv-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}
.dcs-tv-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}
.dcs-tv-io-text[data-error]{color:var(--dsw-alias-state-error-primary)}
.dcs-tv-inspect{align-self:flex-start;display:inline-flex;align-items:center;gap:4px;margin:2px 0 0 4px;padding:2px 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;corner-shape:round;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;cursor:pointer;opacity:0;transition:opacity 100ms ease}
.dcs-tv:hover .dcs-tv-inspect,.dcs-tv:focus-within .dcs-tv-inspect{opacity:1}
@media (hover:none){.dcs-tv-inspect{opacity:1}}
@media (hover:hover){.dcs-tv-inspect:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
`

    const svg = (children, props) => h('svg', { viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, ...props }, ...children)
    const SheetIcon = () => svg([h('rect', { key: 'r', x: 3.5, y: 2.5, width: 13, height: 15, rx: 2 }), h('path', { key: 'p', d: 'M7 6.5h6M7 10h6M7 13.5h3' })])

    return {
      inject: ['slots', 'locale', 'remote', 'remote.skills', 'inputTriggers'],
      apply(ctx) {
        for (const [lang, dict] of Object.entries(DICTS)) {
          ctx.effect(() => ctx.locale.register(NS, lang, dict), `cheat-sheet: ${lang}`)
        }
        const styleRef = { tv: null, dialog: null }
        const cleanups = []
        const ensureTvStyles = () => {
          if (styleRef.tv || typeof document === 'undefined' || !document.head) return
          styleRef.tv = document.createElement('style')
          styleRef.tv.textContent = TV_CSS
          document.head.append(styleRef.tv)
        }
        ctx.effect(() => {
          const style = document.createElement('style')
          style.textContent = TRIGGER_CSS
          document.head.append(style)
          return () => {
            style.remove()
            styleRef.tv?.remove()
            styleRef.tv = null
            styleRef.dialog?.remove()
            styleRef.dialog = null
            while (cleanups.length) cleanups.pop()?.()
          }
        }, 'cheat-sheet: styles')

        let SheetComp = null
        let sheetPromise = null
        const listeners = new Set()
        const initSheet = mod => {
          if (!SheetComp) {
            const built = mod.createSheet(ctx, styleRef)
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
        function Trigger(props) {
          const [open, setOpen] = React.useState(false)
          const label = props.t('title')
          const triggerBtn = h('button', {
            type: 'button', className: 'dcs-trigger', title: Tooltip ? undefined : label, 'aria-label': label, 'aria-haspopup': 'dialog',
            onClick: () => setOpen(true),
          }, h(SheetIcon), h('span', null, label))
          return h(React.Fragment, null,
            Tooltip ? h(Tooltip, { label, side: 'top', portal: true }, triggerBtn) : triggerBtn,
            open ? (SheetComp ? h(SheetComp, { ...props, key: props.sessionId, onDismiss: () => setOpen(false) }) : h(SheetLoader, { ...props, key: props.sessionId, onDismiss: () => setOpen(false) })) : null)
        }

        function CheatSheetToolRow({ phase, block, inspect, useDisclosure, t }) {
          const useStyleEffect = React.useLayoutEffect ?? React.useEffect
          useStyleEffect(ensureTvStyles, [])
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
              inspect ? h('button', { type: 'button', className: 'dcs-tv-inspect', onClick: inspect },
                IconInspectOutlineRegular ? h(IconInspectOutlineRegular, { size: 12 }) : null,
                t('tvInspect')) : null) : null))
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
          return () => {
            window.removeEventListener('focus', onWake)
            document.removeEventListener('visibilitychange', onWake)
          }
        }, 'cheat-sheet: manual counts wake refresh')

        // external: DSH skill trigger registers asynchronously on inputTriggers.live.sources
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
})
