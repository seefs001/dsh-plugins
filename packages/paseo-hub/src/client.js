window.__ModuleLoader__.load({
  id: 'dsh-paseo-hub',
  factory(require) {
    const React = require('react')
    const {
      Button, DiffBlock, DisclosureRow, TextShimmer, diffTotals,
      IconApiOutlineRegular, InspectButton, IconPlayOutlineRegular, IconRightUpOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'paseo-hub'
    const PANEL_ID = 'paseo-hub'

    const EN = {
      panel: 'Paseo Hub',
      loading: 'Loading…',
      loadFailed: 'Could not load Paseo Hub',
      tvRead: 'Paseo Hub',
      tvWrite: 'Paseo Hub write',
      tvStopped: 'Stopped',
      tvInspect: 'Inspect',
      tvInput: 'IN',
      tvOutput: 'OUT',
      tvOpen: 'Open in Paseo Hub',
      tvCount_projects: '{n} projects',
      tvCount_triggers: '{n} triggers',
      tvCount_items: '{n} items',
      tvRun: 'run {id}',
      tvValid: 'valid',
      tvInvalid: 'invalid',
      tvConfigured: 'configured',
      tvUnconfigured: 'not configured',
      diffCode: 'Diff',
      diffCopy: 'Copy',
      diffCopied: 'Copied',
      diffWrap: 'Wrap',
      diffUnwrap: 'Unwrap',
      diffCollapse: 'Collapse',
      diffExpand: 'Show {n} more lines',
      diffCollapseAria: 'Collapse diff',
      diffExpandAria: 'Expand {n} more lines',
    }

    const ZH = {
      panel: 'Paseo Hub',
      loading: '正在加载…',
      loadFailed: '加载 Paseo Hub 页面失败',
      tvRead: 'Paseo Hub',
      tvWrite: 'Paseo Hub 写入',
      tvStopped: '已中止',
      tvInspect: '查看',
      tvInput: '输入',
      tvOutput: '输出',
      tvOpen: '打开 Paseo Hub',
      tvCount_projects: '{n} 个项目',
      tvCount_triggers: '{n} 个触发器',
      tvCount_items: '{n} 项',
      tvRun: '运行 {id}',
      tvValid: '校验通过',
      tvInvalid: '校验未通过',
      tvConfigured: '已配置',
      tvUnconfigured: '未配置',
      diffCode: '差异',
      diffCopy: '复制',
      diffCopied: '已复制',
      diffWrap: '换行',
      diffUnwrap: '不换行',
      diffCollapse: '收起',
      diffExpand: '展开其余 {n} 行',
      diffCollapseAria: '收起差异',
      diffExpandAria: '展开其余 {n} 行',
    }


    const IconHub = ({ size = 16 }) => h('svg', {
      width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.5, strokeLinecap: 'round', 'aria-hidden': true,
    },
    h('circle', { cx: 6.5, cy: 6.5, r: 2.5 }),
    h('circle', { cx: 17.5, cy: 6.5, r: 2.5 }),
    h('circle', { cx: 12, cy: 17, r: 3 }),
    h('path', { d: 'M8 8.5l2.6 5.6M16 8.5l-2.6 5.6' }))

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

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'en', EN), 'paseo-hub: en')
        ctx.effect(() => ctx.locale.register(NS, 'zh', ZH), 'paseo-hub: zh')
        const cleanups = []
        ctx.effect(() => () => {
          while (cleanups.length) cleanups.pop()?.()
        }, 'paseo-hub: cleanup')
        const t = ctx.locale.bind(NS)
        const nav = { tab: null, trigger: null, seq: 0, listeners: new Set() }
        const navStore = {
          subscribe: fn => { nav.listeners.add(fn); return () => nav.listeners.delete(fn) },
          get: () => nav.seq,
        }
        const openHub = (target = null, switchPanel = true) => {
          const trigger = typeof target?.trigger === 'string' && target.trigger
            ? target.trigger
            : (typeof target?.name === 'string' && target.name ? target.name : null)
          const tab = typeof target?.tab === 'string' && target.tab ? target.tab : (trigger ? 'api' : null)
          nav.tab = tab
          nav.trigger = trigger
          nav.seq += 1
          nav.listeners.forEach(fn => fn())
          if (switchPanel) ctx.get?.('layout')?.selectPanel?.(PANEL_ID)
        }
        const navBus = getPanelNavBus()
        if (navBus) {
          cleanups.push(navBus.subscribe(PANEL_ID, entry => {
            openHub(entry?.target ?? null, true)
            return true
          }))
          const pendingNav = navBus.peek(PANEL_ID)
          if (pendingNav && Date.now() - pendingNav.ts < 15000) openHub(pendingNav.target ?? null, false)
        }

        function parseHubCall(phase, block) {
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
          const failed = settled && (block.isError || payload?.ok === false)
          const state = phase === 'preparing' ? 'preparing'
            : !settled ? 'running'
              : block.error?.code === 'interrupted' ? 'stopped'
                : failed ? 'error' : 'ok'
          return { state, action, args, payload, text }
        }

        function hubSummary(parsed) {
          if (parsed.state === 'error') {
            return parsed.payload?.message || parsed.payload?.error || parsed.text.split('\n')[0] || ''
          }
          const { args, payload, action } = parsed
          const count = n => t(`tvCount_${action === 'projects' || action === 'triggers' ? action : 'items'}`, { n })
          const parts = []
          const target = args.trigger || args.name || args.triggerId || args.projectSlug || args.query
          if (typeof target === 'string' && target) parts.push(target)
          if (payload && typeof payload === 'object') {
            if (typeof payload.triggerRunId === 'string') parts.push(t('tvRun', { id: payload.triggerRunId.slice(0, 8) }))
            else if (typeof payload.path === 'string') parts.push(payload.path)
            else if (typeof payload.total === 'number') parts.push(count(payload.total))
            else if (Array.isArray(payload.items)) parts.push(count(payload.items.length))
            else if (typeof payload.valid === 'boolean') parts.push(t(payload.valid ? 'tvValid' : 'tvInvalid'))
            else if (typeof payload.configured === 'boolean') parts.push(t(payload.configured ? 'tvConfigured' : 'tvUnconfigured'))
          }
          return parts.join(' · ')
        }

        const buildDiffLabels = () => ({
          codeLabel: t('diffCode'),
          wrapLabel: t('diffWrap'),
          unwrapLabel: t('diffUnwrap'),
          copy: t('diffCopy'),
          copied: t('diffCopied'),
          collapseAria: t('diffCollapseAria'),
          expandAria: n => t('diffExpandAria', { n }),
          collapse: t('diffCollapse'),
          expand: n => t('diffExpand', { n }),
        })

        function HubToolRow({ toolName, phase, block, inspect, useDisclosure }) {
          const { expanded, toggle } = useDisclosure()
          const parsed = parseHubCall(phase, block)
          const running = parsed.state === 'preparing' || parsed.state === 'running'
          const write = toolName === 'paseo_hub_write'
          const detail = parsed.state === 'stopped' ? t('tvStopped') : hubSummary(parsed)
          const summary = parsed.state === 'error' || parsed.state === 'stopped' ? detail : [parsed.action, detail].filter(Boolean).join(' · ')
          const diffs = parsed.state === 'ok' && Array.isArray(parsed.payload?.diffs) && parsed.payload.diffs.length > 0 ? parsed.payload.diffs : null
          const totals = React.useMemo(() => {
            if (!diffs || typeof diffTotals !== 'function') return null
            const tot = diffTotals(diffs)
            return { added: tot?.added ?? tot?.additions ?? 0, removed: tot?.removed ?? tot?.deletions ?? 0 }
          }, [diffs])
          const triggerName = typeof parsed.args.trigger === 'string' && parsed.args.trigger
            ? parsed.args.trigger
            : (typeof parsed.args.name === 'string' && parsed.args.name
              ? parsed.args.name
              : (typeof parsed.payload?.trigger?.name === 'string' ? parsed.payload.trigger.name : ''))
          const inputText = Object.keys(parsed.args).length > 0 ? JSON.stringify(parsed.args, null, 2) : ''
          const outputText = parsed.payload !== null ? JSON.stringify(parsed.payload, null, 2) : parsed.text
          const expandable = parsed.state !== 'preparing' && Boolean(diffs || inputText || outputText)
          const open = expanded && expandable
          return h('div', { className: 'ph-tv', 'data-inspect-scope': '', 'data-tool': toolName, 'data-state': parsed.state },
            h(DisclosureRow, {
              rowClassName: 'ph-tv-row',
              icon: write ? h(IconPlayOutlineRegular, { size: 14 }) : h(IconApiOutlineRegular, { size: 14 }),
              title: t(write ? 'tvWrite' : 'tvRead'),
              running,
              open,
              expandable,
              expandOnRowClick: true,
              keepContentWhenOpen: true,
              onToggle: toggle,
              collapsedContent: parsed.state === 'preparing' || (!summary && !totals) ? null : h(React.Fragment, null,
                summary ? h(React.Fragment, null,
                  h('span', { className: 'ph-tv-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
                  h('span', { className: `ph-tv-summary${parsed.state === 'error' ? ' is-err' : parsed.state === 'stopped' ? ' is-stop' : ''}` },
                    h(TextShimmer, null, summary))) : null,
                totals ? h(TextShimmer, { className: 'ph-tv-stat' },
                  h('span', { className: 'ph-tv-add' }, `+${totals.added}`), ' ',
                  h('span', { className: 'ph-tv-rem' }, `-${totals.removed}`)) : null),
            },
            open ? h('div', { className: 'ph-tv-body' },
              triggerName ? h('div', { className: 'ph-tv-actions' },
                h(Button, {
                  size: 'sm',
                  variant: 'outline',
                  icon: h(IconRightUpOutlineRegular, { size: 13 }),
                  onClick: e => {
                    e?.stopPropagation?.()
                    openHub({ tab: 'api', trigger: triggerName })
                  },
                }, t('tvOpen'))) : null,
              diffs && DiffBlock
                ? h(DiffBlock, { diffs, labels: buildDiffLabels(), maxLines: 12, className: 'ph-tv-diff' })
                : h('div', { className: 'ph-tv-io' },
                  inputText ? h('div', { className: 'ph-tv-io-sec' },
                    h('span', { className: 'ph-tv-io-label' }, t('tvInput')),
                    h('span', { className: 'ph-tv-io-text' }, inputText)) : null,
                  inputText && outputText ? h('span', { className: 'ph-tv-io-div', 'aria-hidden': true }) : null,
                  outputText ? h('div', { className: 'ph-tv-io-sec' },
                    h('span', { className: 'ph-tv-io-label' }, t('tvOutput')),
                    h('span', { className: 'ph-tv-io-text', 'data-error': parsed.state === 'error' || undefined }, outputText)) : null),
              inspect ? h(InspectButton, { label: t('tvInspect'), onClick: inspect }) : null) : null))
        }

        let PageComp = null
        let pagePromise = null
        const listeners = new Set()
        const initPage = mod => {
          if (!PageComp) {
            const built = mod.createHubPage(ctx, IconHub, { nav, navStore })
            PageComp = built.HubPage
            if (typeof built.dispose === 'function') cleanups.push(built.dispose)
          }
          return PageComp
        }
        const loadPage = () => {
          if (PageComp) return Promise.resolve(PageComp)
          if (!pagePromise && typeof require.async === 'function') {
            pagePromise = require.async('./client.page.js').then(mod => {
              const comp = initPage(mod)
              for (const fn of listeners) fn()
              return comp
            }, err => {
              pagePromise = null
              throw err
            })
          }
          return pagePromise
        }
        function PageLoader(props) {
          const [err, setErr] = React.useState(null)
          const [, setTick] = React.useState(0)
          React.useEffect(() => {
            const onReady = () => setTick(n => n + 1)
            listeners.add(onReady)
            if (!PageComp) loadPage()?.catch(e => setErr(e?.message || t('loadFailed')))
            return () => { listeners.delete(onReady) }
          }, [])
          if (PageComp) return h(PageComp, props)
          if (err) return h('div', { style: { padding: 24, color: 'var(--dsw-alias-state-error-primary)' } }, err)
          return h('div', { style: { padding: 24, color: 'var(--dsw-alias-label-secondary)' } }, t('loading'))
        }
        function LazyHubPage(props) {
          if (typeof require.syncChunk === 'function') {
            return initPage(require.syncChunk('./client.page.js'))(props)
          }
          return PageComp ? h(PageComp, props) : h(PageLoader, props)
        }

        for (const key of ['paseo_hub', 'paseo_hub_write']) {
          ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
            name: 'tool.call.toolview', key, locale: NS, priority: -10,
          }, HubToolRow))
        }

        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID, locale: NS }, LazyHubPage))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 45, locale: NS, label: () => t('panel'),
        }, ({ size }) => h(IconHub, { size: size ?? 16 })))
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.ph-tv{display:flex;flex-direction:column}
.ph-tv-row{min-width:0}
.ph-tv-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}
.ph-tv-summary{flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.ph-tv-summary.is-err{color:var(--dsw-alias-state-error-primary)}
.ph-tv-summary.is-stop{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.ph-tv-body{display:flex;flex-direction:column;min-width:0}
.ph-tv-stat{flex:none;margin-left:8px;font-size:12px;font-variant-numeric:tabular-nums;white-space:nowrap}
.ph-tv-add{color:var(--dsw-alias-state-success-primary)}
.ph-tv-rem{color:var(--dsw-alias-state-error-primary)}
.ph-tv-diff{margin:4px 0 4px 4px}
.ph-tv-actions{display:flex;align-items:center;gap:6px;margin:4px 0 2px 4px}
.ph-tv-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}
.ph-tv-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto}
.ph-tv-io-sec::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-sm)}
.ph-tv-io-sec::-webkit-scrollbar-track{margin:6px 0}
.ph-tv-io-div{grid-column:1/-1;height:.5px;background:var(--dsw-alias-border-l2)}
.ph-tv-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}
.ph-tv-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}
.ph-tv-io-text[data-error]{color:var(--dsw-alias-state-error-primary)}
` },
    },
  }),
})
