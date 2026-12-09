window.__ModuleLoader__.load({
  id: 'dsh-title-model',
  factory(require) {
    const React = require('react')
    const {
      Button, DisclosureRow, IconChevronDownOutlineRegular, IconRefreshOutlineRegular,
      IconSettingsOutlineRegular, InspectButton, Menu, TextShimmer,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'title-model'
    const DICTS = {
      en: {
        title: 'Title model',
        hint: 'Pick a separate model for session titles. Conversation model and title cadence stay unchanged.',
        first: 'First-prompt titles', all: 'Conversation-following titles', model: 'Model',
        same: 'Same as session', missing: '(unavailable)', loading: 'Loading…',
        reload: 'Reload', retry: 'Retry', save: 'Save', saving: 'Saving…', saved: 'Saved.',
        loadFailed: 'Could not load title settings: ', saveFailed: 'Save failed: ',
        catalogFailed: 'Could not load models: ', partial: 'Some providers failed to load their models.',
        empty: 'No active title generator. Enable first-prompt or conversation-following titles in DSH settings, then reload.',
        note: 'Writes directly to the native title generator config (persists if this plugin is disabled) and applies to new titles only.',
        tvStopped: 'Stopped', tvInspect: 'Inspect', tvInput: 'IN', tvOutput: 'OUT', tvCount: '{n} generators',
      },
      zh: {
        title: '标题模型',
        hint: '单独指定标题生成模型，不影响主对话模型和触发规则。',
        first: '首条消息标题', all: '随对话更新标题', model: '模型',
        same: '跟随会话', missing: '（不可用）', loading: '加载中…',
        reload: '重新加载', retry: '重试', save: '保存', saving: '保存中…', saved: '已保存。',
        loadFailed: '无法加载标题设置：', saveFailed: '保存失败：',
        catalogFailed: '无法加载模型：', partial: '部分供应商的模型加载失败。',
        empty: '未启用标题生成器。先在 DSH 设置中开启「首条消息标题」或「随对话更新标题」，再点重新加载。',
        note: '直接写入原生标题生成器配置（停用插件不会还原），仅对后续生成的标题生效。',
        tvStopped: '已中止', tvInspect: '查看', tvInput: '输入', tvOutput: '输出', tvCount: '{n} 个生成器',
      },
    }
    const routeKey = (provider, model) => provider === '' ? '' : JSON.stringify([provider, model])

    async function request(path, body) {
      const response = await fetch(path, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { accept: 'application/json', ...(body === undefined ? {} : { 'content-type': 'application/json' }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      })
      const value = await response.json()
      if (!response.ok) throw new Error(value.message ?? `HTTP ${response.status}`)
      return value
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.models'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, DICTS))
        const t = ctx.locale.bind(NS)
        const subscribeLocale = listener => ctx.locale.subscribe(listener)
        const localeSnapshot = () => ctx.locale.getSnapshot()

        function NativeSelect({ value, options, onChange, disabled, ariaLabel, placeholder, maxVisibleRows = 10 }) {
          const [open, setOpen] = React.useState(false)
          const triggerRef = React.useRef(null)
          const shown = open && !disabled
          const list = Array.isArray(options) ? options : []
          const items = list.map((opt, idx) => (
            opt.type === 'separator' || opt.type === 'label'
              ? { type: opt.type, id: opt.id ?? `${opt.type}-${idx}`, ...(opt.text !== undefined ? { text: opt.text } : {}) }
              : { id: String(opt.value), label: opt.label, ...(opt.disabled ? { disabled: true } : {}) }
          ))
          const selectedId = value == null ? '' : String(value)
          const active = list.find(opt => !opt.type && String(opt.value) === selectedId)
          const displayLabel = active ? active.label : (placeholder ?? selectedId)
          return h(Menu, {
            open: shown,
            onClose: () => setOpen(false),
            items,
            selectedId,
            onSelect: id => {
              setOpen(false)
              triggerRef.current?.focus({ preventScroll: true })
              if (id !== selectedId && typeof onChange === 'function') onChange(id)
            },
            portal: true,
            autoFocus: true,
            minWidthFromAnchor: true,
            maxVisibleRows,
            className: 'dtm-select-menu',
            anchor: h(Button, {
              ref: triggerRef,
              variant: 'outline',
              size: 'sm',
              className: 'dtm-select-btn',
              disabled: Boolean(disabled),
              'aria-label': ariaLabel,
              'aria-haspopup': 'menu',
              'aria-expanded': shown,
              onClick: () => setOpen(prev => !prev),
            },
            h('span', { className: 'dtm-select-label' }, displayLabel),
            h(IconChevronDownOutlineRegular, { size: 14, className: 'dtm-select-chev', 'aria-hidden': true })),
          })
        }

        function Generator({ generator, value, catalog, disabled, onChange }) {
          const savedValue = routeKey(generator.provider, generator.model)
          const options = [{ value: '', label: t('same') }]
          for (const group of catalog.groups) {
            if (group.models.length === 0) continue
            options.push({ type: 'separator', id: `sep-${group.id}` })
            options.push({ type: 'label', id: `grp-${group.id}`, text: group.name })
            for (const model of group.models) options.push({ value: routeKey(group.id, model.id), label: model.name })
          }
          const known = key => key === '' || catalog.groups.some(group => group.models.some(model => routeKey(group.id, model.id) === key))
          for (const key of new Set([savedValue, value])) {
            if (!known(key)) {
              const [provider, model] = JSON.parse(key)
              options.push({ type: 'separator', id: `sep-missing-${key}` })
              options.push({ value: key, label: `${provider}/${model} ${t('missing')}`, disabled: true })
            }
          }

          return h('section', { className: 'dsh-title-model__form' },
            h('h3', null, t(generator.strategy === 'first-prompt' ? 'first' : 'all')),
            h('div', { className: 'dsh-title-model__card' },
              h('div', { className: 'dsh-title-model__row' }, h('span', null, t('model')),
                h(NativeSelect, {
                  value,
                  options,
                  disabled,
                  ariaLabel: t('model'),
                  onChange,
                }))))
        }

        function Settings() {
          React.useSyncExternalStore(subscribeLocale, localeSnapshot)
          const [state, setState] = React.useState({ status: 'loading', generators: [] })
          const [drafts, setDrafts] = React.useState({})
          const [saveStatus, setSaveStatus] = React.useState({ kind: 'idle' })
          const [catalog, setCatalog] = React.useState({ groups: [], partial: false, error: '' })
          const [epoch, setEpoch] = React.useState(0)

          React.useEffect(() => {
            let alive = true
            setState(current => ({ ...current, status: 'loading' }))
            setSaveStatus({ kind: 'idle' })
            request('title-model/state').then(value => {
              if (!alive) return
              setState({ status: 'ready', generators: value.generators })
              setDrafts(Object.fromEntries(value.generators.map(g => [g.id, routeKey(g.provider, g.model)])))
            }).catch(error => {
              if (alive) setState({ status: 'error', generators: [], error: error.message })
            })
            let catalogRequest = 0
            const loadCatalog = async () => {
              const id = ++catalogRequest
              try {
                const result = await ctx.remote.models.catalog()
                if (!result.ok) throw new Error(result.error?.message ?? 'Model catalog unavailable')
                if (alive && id === catalogRequest) setCatalog({ groups: result.value.groups, partial: result.value.failures.length > 0, error: '' })
              } catch (error) {
                if (alive && id === catalogRequest) setCatalog(current => ({ ...current, error: error.message }))
              }
            }
            loadCatalog()
            const off = ctx.remote.$on('llm/adapters-updated', loadCatalog)
            return () => { alive = false; off() }
          }, [epoch])

          const known = key => key === '' || catalog.groups.some(group => group.models.some(model => routeKey(group.id, model.id) === key))
          const draftOf = generator => drafts[generator.id] ?? routeKey(generator.provider, generator.model)
          const dirtyGenerators = state.status === 'ready'
            ? state.generators.filter(generator => draftOf(generator) !== routeKey(generator.provider, generator.model))
            : []
          const saving = saveStatus.kind === 'saving'
          const canSave = dirtyGenerators.length > 0 && dirtyGenerators.every(generator => known(draftOf(generator)))

          const save = async () => {
            if (!canSave || saving) return
            setSaveStatus({ kind: 'saving' })
            let latest = state.generators
            try {
              for (const generator of dirtyGenerators) {
                const nextKey = draftOf(generator)
                const [provider, model] = nextKey === '' ? ['', ''] : JSON.parse(nextKey)
                const result = await request('title-model/set', { generator: generator.id, provider, model })
                latest = result.generators
              }
              setState({ status: 'ready', generators: latest })
              setDrafts(Object.fromEntries(latest.map(g => [g.id, routeKey(g.provider, g.model)])))
              setSaveStatus({ kind: 'ok' })
            } catch (error) {
              setState({ status: 'ready', generators: latest })
              setSaveStatus({ kind: 'error', message: error.message })
            }
          }

          return h('div', { className: 'dsh-title-model' },
            h('header', { className: 'dsh-title-model__header' },
              h('div', null, h('h2', null, t('title')), h('p', null, t('hint'))),
              h('div', { className: 'dsh-title-model__header-actions' },
                h(Button, {
                  variant: 'outline',
                  size: 'sm',
                  icon: h(IconRefreshOutlineRegular, { size: 14 }),
                  disabled: saving || state.status === 'loading',
                  onClick: () => setEpoch(current => current + 1),
                }, t(state.status === 'error' ? 'retry' : 'reload')),
                h(Button, {
                  variant: 'primary',
                  size: 'sm',
                  disabled: saving || state.status !== 'ready' || !canSave,
                  onClick: save,
                }, t(saving ? 'saving' : 'save')))),
            saveStatus.kind === 'ok' ? h('p', { className: 'success', role: 'status' }, t('saved')) : null,
            saveStatus.kind === 'error' ? h('p', { className: 'error', role: 'alert' }, `${t('saveFailed')}${saveStatus.message}`) : null,
            state.status === 'loading' ? h('p', { role: 'status' }, t('loading')) : null,
            state.status === 'error' ? h('p', { className: 'error', role: 'alert' }, `${t('loadFailed')}${state.error}`) : null,
            state.status === 'ready' && state.generators.length === 0 ? h('p', { role: 'status' }, t('empty')) : null,
            catalog.error ? h('p', { className: 'error', role: 'alert' }, `${t('catalogFailed')}${catalog.error}`) : null,
            catalog.partial ? h('p', { className: 'warn', role: 'status' }, t('partial')) : null,
            state.status !== 'ready' ? null : state.generators.map(generator => h(Generator, {
              key: `${epoch}:${generator.id}`,
              generator,
              value: draftOf(generator),
              catalog,
              disabled: saving,
              onChange: next => {
                setDrafts(current => ({ ...current, [generator.id]: next }))
                setSaveStatus({ kind: 'idle' })
              },
            })),
            h('p', null, t('note')))
        }

        function TitleModelToolRow({ phase, block, inspect, useDisclosure }) {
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
          else if (action === 'set') {
            const fmtRoute = r => (r?.provider && r?.model ? `${r.provider}/${r.model}` : t('same'))
            const nextLabel = fmtRoute(args)
            detail = payload?.previous && typeof payload.previous === 'object'
              ? `${fmtRoute(payload.previous)} → ${nextLabel}`
              : nextLabel
          } else if (Array.isArray(payload?.generators)) {
            detail = t('tvCount', { n: payload.generators.length })
          }
          const summary = state === 'error' || state === 'stopped' ? detail : [action, detail].filter(Boolean).join(' · ')
          const inputText = Object.keys(args).length > 0 ? JSON.stringify(args, null, 2) : ''
          const outputText = payload !== null ? JSON.stringify(payload, null, 2) : text
          const expandable = state !== 'preparing' && Boolean(inputText || outputText)
          const open = expanded && expandable
          return h('div', { className: 'dtm-tv', 'data-inspect-scope': '', 'data-tool': 'title_model', 'data-state': state },
            h(DisclosureRow, {
              rowClassName: 'dtm-tv-row',
              icon: h(IconSettingsOutlineRegular, { size: 14 }),
              title: t('title'),
              running,
              open,
              expandable,
              expandOnRowClick: true,
              keepContentWhenOpen: true,
              onToggle: toggle,
              collapsedContent: state === 'preparing' || !summary ? null : h(React.Fragment, null,
                h('span', { className: 'dtm-tv-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
                h('span', { className: `dtm-tv-summary${state === 'error' ? ' is-err' : state === 'stopped' ? ' is-stop' : ''}` },
                  h(TextShimmer, null, summary))),
            },
            open ? h('div', { className: 'dtm-tv-body' },
              h('div', { className: 'dtm-tv-io' },
                inputText ? h('div', { className: 'dtm-tv-io-sec' },
                  h('span', { className: 'dtm-tv-io-label' }, t('tvInput')),
                  h('span', { className: 'dtm-tv-io-text' }, inputText)) : null,
                inputText && outputText ? h('span', { className: 'dtm-tv-io-div', 'aria-hidden': true }) : null,
                outputText ? h('div', { className: 'dtm-tv-io-sec' },
                  h('span', { className: 'dtm-tv-io-label' }, t('tvOutput')),
                  h('span', { className: 'dtm-tv-io-text', 'data-error': state === 'error' || undefined }, outputText)) : null),
              inspect ? h(InspectButton, { label: t('tvInspect'), onClick: inspect }) : null) : null))
        }

        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
          name: 'tool.call.toolview', key: 'title_model', locale: NS, priority: -10,
        }, TitleModelToolRow))

        function SettingsIcon({ size = 16 }) {
          return h('svg', {
            width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor',
            strokeWidth: 1, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
          },
          h('path', { d: 'M2.75 3h10.5v7.75h-6L4 13.25v-2.5H2.75Z' }),
          h('path', { d: 'M5.5 5.75h5M8 5.75v3.25' }))
        }

        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: NS,
          order: 115,
          label: () => t('title'),
          locale: NS,
        }, Settings))
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: NS,
        }, SettingsIcon))
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.dsh-title-model{display:flex;flex-direction:column;gap:12px;min-width:0;padding:4px 0;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
.dsh-title-model__header{display:flex;align-items:center;justify-content:space-between;gap:12px}
.dsh-title-model__header>div:first-child{min-width:0}
.dsh-title-model__header-actions{display:flex;align-items:center;gap:8px;flex-shrink:0;flex-wrap:wrap}
.dsh-title-model__header-actions button{white-space:nowrap}
.dsh-title-model h2{margin:0;font-size:18px;font-weight:600;line-height:24px}
.dsh-title-model__header p{margin:4px 0 0}
.dsh-title-model p{margin:0;font-size:13px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.dsh-title-model__form{min-width:0}
.dsh-title-model__form h3{margin:4px 0 6px;font-size:13px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.dsh-title-model__card{padding:14px 16px;border:.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2));border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-card-fill))}
.dsh-title-model__row{display:grid;grid-template-columns:minmax(0,1fr) minmax(140px,55%);gap:12px;align-items:center}
.dtm-select-menu{width:100%;min-width:0}
.dtm-select-btn.dtm-select-btn{width:100%;min-width:0;height:32px;padding:0 10px;justify-content:space-between;gap:8px;font-size:13px;font-weight:400;text-align:left}
.dtm-select-label{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dtm-select-chev{flex:none;color:var(--dsw-alias-label-tertiary)}
.dsh-title-model .error{color:var(--dsw-alias-state-error-primary)}
.dsh-title-model .warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary)) 65%,var(--dsw-alias-label-primary))}
.dsh-title-model .success{color:var(--dsw-alias-state-success-primary)}
@media(max-width:767px){.dsh-title-model__header{flex-wrap:wrap}.dsh-title-model__row{grid-template-columns:minmax(0,1fr);gap:6px}}
@media(pointer:coarse){.dsh-title-model button{min-height:44px}.dtm-select-btn.dtm-select-btn{font-size:16px}}
.dtm-tv{display:flex;flex-direction:column}
.dtm-tv-row{min-width:0}
.dtm-tv-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-label-caption)}
.dtm-tv-summary{flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.dtm-tv-summary.is-err{color:var(--dsw-alias-state-error-primary)}
.dtm-tv-summary.is-stop{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.dtm-tv-body{display:flex;flex-direction:column;min-width:0}
.dtm-tv-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}
.dtm-tv-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto;overscroll-behavior:contain}
.dtm-tv-io-sec::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-sm)}
.dtm-tv-io-sec::-webkit-scrollbar-track{margin:6px 0}
.dtm-tv-io-div{grid-column:1/-1;height:.5px;background:var(--dsw-alias-border-l2)}
.dtm-tv-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}
.dtm-tv-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}
.dtm-tv-io-text[data-error]{color:var(--dsw-alias-state-error-primary)}
` },
    },
  }),
})
