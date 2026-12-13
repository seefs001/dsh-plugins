window.__ModuleLoader__.load({
  id: 'dsh-web-access',
  factory(require) {
    const React = require('react')
    const {
      Button,
      DisclosureRow,
      IconChevronDownOutlineRegular,
      IconGlobeOutlineRegular,
      IconRefreshOutlineRegular,
      InspectButton,
      Menu,
      Switch,
      Tag,
      TextShimmer,
      WebBlock,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'web-access'
    const SEP = '\u0000'

    function modelLabels(groups) {
      const counts = new Map()
      const providers = new Map()
      for (const group of groups) {
        providers.set(group.name, (providers.get(group.name) ?? 0) + 1)
        for (const m of group.models) counts.set(m.name, (counts.get(m.name) ?? 0) + 1)
      }
      return (group, model) => {
        if (counts.get(model.name) < 2) return model.name
        const provider = group.name && providers.get(group.name) === 1 ? group.name : group.id
        return `${provider} · ${model.name}`
      }
    }

    const en = {
      searchGrok: 'Grok search',
      searchOpenai: 'OpenAI search',
      searchWeb: 'Web',
      searchHosted: 'Hosted search',
      searchSources: '{n} sources',
      searchInspect: 'Inspect',
      title: 'Web access',
      hint: 'Choose a Responses model for each search tool and set where Grok searches.',
      grokTitle: 'Grok search',
      openaiTitle: 'OpenAI search',
      enabled: 'Enabled',
      model: 'Model',
      searchType: 'Search type',
      none: 'Not set',
      unavailable: '(unavailable)',
      typeWeb: 'Web',
      typeX: 'X',
      typeBoth: 'Web + X',
      typeWebOnly: 'Web only',
      ready: 'Ready',
      notReady: 'Not available to the model yet. Check the selected model and its provider.',
      notReadyNoModel: 'Not available yet: pick a model above.',
      notReadyNoTools: 'Not available yet: choose at least one search type.',
      notReadyRoute: 'Not available yet: the selected model or its provider API key could not be found.',
      noResponses: 'Add a model on an OpenAI-Responses provider first.',
      loading: 'Loading models…',
      loadFailed: 'Could not load the model list.',
      retry: 'Retry',
      save: 'Save',
      saving: 'Saving…',
      saved: 'Saved. Takes effect on the next message.',
      saveFailed: 'Save failed: ',
    }
    const zh = {
      searchGrok: 'Grok 搜索',
      searchOpenai: 'OpenAI 搜索',
      searchWeb: '网页',
      searchHosted: '托管搜索',
      searchSources: '{n} 个来源',
      searchInspect: '查看',
      title: '联网搜索',
      hint: '为每个搜索工具选择 Responses 模型，并设置 Grok 的搜索范围。',
      grokTitle: 'Grok 搜索',
      openaiTitle: 'OpenAI 搜索',
      enabled: '启用',
      model: '模型',
      searchType: '搜索类型',
      none: '未设置',
      unavailable: '（不可用）',
      typeWeb: '网页',
      typeX: 'X',
      typeBoth: '网页 + X',
      typeWebOnly: '仅网页',
      ready: '可用',
      notReady: '暂未提供给模型，请检查所选模型及其供应商。',
      notReadyNoModel: '暂不可用：请在上方选择模型。',
      notReadyNoTools: '暂不可用：请至少选择一种搜索类型。',
      notReadyRoute: '暂不可用：找不到所选模型或其供应商的 API Key。',
      noResponses: '请先在 OpenAI-Responses 供应商中添加模型。',
      loading: '正在加载模型…',
      loadFailed: '无法加载模型列表。',
      retry: '重试',
      save: '保存',
      saving: '保存中…',
      saved: '已保存，下一条消息生效。',
      saveFailed: '保存失败：',
    }


    async function getJson(path, init) {
      const r = await fetch(path, { ...init, headers: { accept: 'application/json', ...(init?.body ? { 'content-type': 'application/json' } : {}) } })
      let data = null
      try { data = await r.json() } catch {}
      if (!r.ok) throw new Error(data?.message ?? `HTTP ${r.status}`)
      return data
    }

    const KINDS = ['grok', 'openai']
    const blank = kind => ({ enabled: true, provider: '', model: '', tools: kind === 'grok' ? ['web_search', 'x_search'] : ['web_search'] })
    function normalize(s) {
      const out = { responsesProviders: Array.isArray(s?.responsesProviders) ? s.responsesProviders : [], status: s?.status ?? {} }
      for (const kind of KINDS) {
        const b = s?.[kind] ?? {}
        out[kind] = {
          enabled: b.enabled !== false,
          provider: typeof b.provider === 'string' ? b.provider : '',
          model: typeof b.model === 'string' ? b.model : '',
          tools: Array.isArray(b.tools) ? b.tools : blank(kind).tools,
        }
      }
      return out
    }
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
    const NOT_READY = { 'no model selected': 'notReadyNoModel', 'no hosted tools': 'notReadyNoTools', 'route or key missing': 'notReadyRoute' }
    const notReadyKey = status => NOT_READY[status] ?? 'notReady'

    function firstLine(text) {
      if (typeof text !== 'string') return ''
      const index = text.indexOf('\n')
      return index === -1 ? text : text.slice(0, index)
    }

    function resultText(block) {
      if (!block || !('kind' in block) || !Array.isArray(block.content)) return ''
      return block.content.filter(item => item.type === 'text').map(item => item.text).join('\n')
    }

    function parseSearchBlock(toolName, phase, block) {
      const settled = phase === 'result' && block && 'kind' in block
      const call = settled ? block.call : block
      let args = {}
      try {
        const parsed = JSON.parse(call?.argsRaw ?? '{}')
        if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) args = parsed
      } catch {}
      const query = typeof args.query === 'string' ? args.query : block?.args?.text?.('query') ?? ''
      const meta = settled && !block.isError && block.meta && typeof block.meta === 'object' ? block.meta : {}
      const sources = Array.isArray(meta.sources) ? meta.sources : []
      const answer = typeof meta.answer === 'string' ? meta.answer : ''
      const channels = toolName === 'openai_search' ? ['web'] : Array.isArray(args.sources) ? args.sources : undefined
      const state = phase === 'preparing' ? 'preparing'
        : !settled ? 'running'
          : block.error?.code === 'interrupted' ? 'stopped'
            : block.isError ? 'error' : 'ok'
      return { state, query, answer, sources, channels, model: typeof meta.model === 'string' ? meta.model : '', text: settled ? resultText(block) : '' }
    }

    function webLabels(ct) {
      return {
        noResults: ct('web.noResults'),
        sourcesTruncated: ct('web.sourcesTruncated'),
        http: code => ct('web.http', { code }),
        contentTruncated: ct('web.contentTruncated'),
        markdown: {
          code: {
            copyLabel: ct('copy'),
            copiedLabel: ct('copied'),
            toolbarLabels: {
              codeLabel: ct('codeBlock.title'),
              wrapLabel: ct('codeBlock.wrap'),
              unwrapLabel: ct('codeBlock.unwrap'),
            },
          },
          footnotes: ct('web.footnotes'),
        },
      }
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote.models'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'web-access: dictionaries')
        const t = ctx.locale.bind(NS)
        const ct = ctx.locale.bind('conversation')

        function SearchRow({ toolName, phase, block, inspect, useDisclosure }) {
          const localeSnap = React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
          const { expanded, toggle } = useDisclosure()
          const parsed = parseSearchBlock(toolName, phase, block)
          const labels = React.useMemo(() => webLabels(ct), [localeSnap])
          const title = toolName === 'grok_search' ? t('searchGrok') : t('searchOpenai')
          const running = parsed.state === 'preparing' || parsed.state === 'running'
          const channel = Array.isArray(parsed.channels) && parsed.channels.length === 1
            ? (parsed.channels[0] === 'x' ? 'X' : t('searchWeb'))
            : Array.isArray(parsed.channels) && parsed.channels.includes('web') && parsed.channels.includes('x')
              ? `${t('searchWeb')} + X` : t('searchHosted')
          const hasWebResult = parsed.state === 'ok' && (parsed.answer.length > 0 || parsed.sources.length > 0)
          const hasErrorBody = parsed.state === 'error' && parsed.text.length > 0
          const expandable = hasWebResult || hasErrorBody
          const open = expanded && expandable

          const status = parsed.state === 'ok' ? '' : ct(parsed.state === 'error' ? 'row.failed' : `row.${parsed.state}`)
          const errorLine = parsed.state === 'error' ? firstLine(parsed.text.trim()) || status : ''
          const showErrorBadge = parsed.state === 'error' && Boolean(parsed.query)
          const summaryIsError = parsed.state === 'error' && !parsed.query
          let summary = parsed.query
          if (parsed.state === 'stopped') summary = status
          else if (summaryIsError) summary = errorLine
          const settledWithCue = parsed.state === 'error' || parsed.state === 'stopped'
          const suffix = settledWithCue ? '' : [
            channel,
            parsed.state === 'ok' ? t('searchSources', { n: parsed.sources.length }) : '',
          ].filter(Boolean).join(' · ')

          return h('div', { className: 'wa-card', 'data-inspect-scope': '', 'data-tool': toolName, 'data-state': parsed.state },
            status && status !== summary && status !== errorLine ? h('span', { className: 'wa-row-status' }, status) : null,
            h(DisclosureRow, {
              rowClassName: 'wa-tool-row',
              icon: h(IconGlobeOutlineRegular, { size: 14 }),
              title,
              running,
              open,
              expandable,
              expandOnRowClick: true,
              keepContentWhenOpen: true,
              onToggle: toggle,
              collapsedContent: parsed.state === 'preparing' ? null : h(React.Fragment, null,
                summary ? h(React.Fragment, null,
                  h('span', { className: 'wa-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
                  h('span', {
                    className: `wa-summary${summaryIsError ? ' wa-err' : parsed.state === 'stopped' ? ' wa-stop' : ''}`,
                    title: summary,
                  }, h(TextShimmer, null, summary))) : null,
                showErrorBadge ? h(Tag, { tone: 'neutral', className: 'wa-err-badge', title: errorLine },
                  h('span', { className: 'wa-err-dot', 'aria-hidden': true }),
                  h('span', { className: 'wa-err-text', title: errorLine }, errorLine)) : null,
                suffix ? h(TextShimmer, { className: 'wa-suffix' }, summary ? `· ${suffix}` : suffix) : null),
            },
            open ? h('div', { className: 'wa-body' },
              hasWebResult ? h(WebBlock, {
                kind: 'search',
                answer: parsed.answer || undefined,
                sources: parsed.sources,
                truncated: false,
                labels,
                className: 'wa-web',
              }) : null,
              hasErrorBody ? h('div', { className: 'wa-io' },
                parsed.query ? h('div', { className: 'wa-io-sec' },
                  h('span', { className: 'wa-io-label' }, ct('row.input')),
                  h('span', { className: 'wa-io-text' }, parsed.query)) : null,
                parsed.query ? h('span', { className: 'wa-io-div', 'aria-hidden': true }) : null,
                h('div', { className: 'wa-io-sec' },
                  h('span', { className: 'wa-io-label' }, ct('row.output')),
                  h('span', { className: 'wa-io-text', 'data-error': true }, parsed.text))) : null,
              inspect ? h(InspectButton, { label: t('searchInspect'), onClick: inspect }) : null) : null))
        }

        for (const key of ['grok_search', 'openai_search']) {
          ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
            name: 'tool.call.toolview', key, locale: NS, priority: -10,
          }, SearchRow))
        }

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
            className: 'wa-select-menu',
            anchor: h(Button, {
              ref: triggerRef,
              variant: 'outline',
              size: 'sm',
              className: 'wa-select-btn',
              disabled: Boolean(disabled),
              'aria-label': `${ariaLabel}: ${displayLabel}`,
              'aria-haspopup': 'menu',
              'aria-expanded': shown,
              onClick: () => setOpen(prev => !prev),
            },
            h('span', { className: 'wa-select-label', title: displayLabel }, displayLabel),
            h(IconChevronDownOutlineRegular, { size: 14, className: 'wa-select-chev', 'aria-hidden': true })),
          })
        }

        function Settings() {
          React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
          const [catalog, setCatalog] = React.useState({ status: 'loading', groups: [] })
          const [saved, setSaved] = React.useState(null)
          const [draft, setDraft] = React.useState(null)
          const [status, setStatus] = React.useState({ kind: 'idle' })

          const catalogRead = React.useRef(0)
          const loadCatalog = React.useCallback(async () => {
            const id = ++catalogRead.current
            setCatalog(c => ({ ...c, status: 'loading' }))
            try {
              const res = await ctx.remote.models.catalog()
              if (id !== catalogRead.current) return
              if (!res.ok) throw res.error ?? new Error('catalog')
              setCatalog({ status: 'ready', groups: res.value.groups })
            } catch {
              if (id === catalogRead.current) setCatalog(c => ({ ...c, status: 'error' }))
            }
          }, [])
          const loadState = React.useCallback(() => getJson('web-access/state')
            .then(raw => { const s = normalize(raw); setSaved(s); setDraft({ grok: s.grok, openai: s.openai }); setStatus({ kind: 'idle' }) })
            .catch(e => setStatus({ kind: 'loadError', message: e.message })), [])

          React.useEffect(() => {
            loadCatalog()
            loadState()
            const offs = [
              ctx.remote.$on('llm/adapters-updated', loadCatalog),
              ctx.remote.$on('settings/document-updated', loadCatalog),
            ]
            return () => offs.forEach(off => { try { off() } catch {} })
          }, [loadCatalog, loadState])

          const busy = status.kind === 'saving' || saved === null || draft === null
          const allowed = new Set(saved?.responsesProviders ?? [])
          const groups = catalog.groups.filter(g => allowed.has(g.id))
          const modelLabel = modelLabels(groups)
          const dirty = saved !== null && draft !== null && KINDS.some(k => !same(saved[k], draft[k]))

          const patch = (kind, change) => { setDraft(d => ({ ...d, [kind]: { ...d[kind], ...change } })); setStatus({ kind: 'idle' }) }

          const save = async () => {
            setStatus({ kind: 'saving' })
            try {
              const raw = await getJson('web-access/set', { method: 'POST', body: JSON.stringify(draft) })
              const s = normalize({ responsesProviders: saved.responsesProviders, ...raw })
              setSaved(s); setDraft({ grok: s.grok, openai: s.openai }); setStatus({ kind: 'ok' })
            } catch (e) {
              setStatus({ kind: 'err', message: e.message })
            }
          }

          function section(kind) {
            const value = draft?.[kind] ?? blank(kind)
            const key = value.provider === '' ? '' : `${value.provider}${SEP}${value.model}`
            const found = catalog.groups.find(g => g.id === value.provider)?.models.find(m => m.id === value.model)
            const options = [{ value: '', label: t('none') }]
            for (const g of groups) {
              if (g.models.length === 0) continue
              options.push({ type: 'separator', id: `sep-${g.id}` })
              options.push({ type: 'label', id: `grp-${g.id}`, text: g.name })
              for (const m of g.models) options.push({ value: `${g.id}${SEP}${m.id}`, label: modelLabel(g, m) })
            }
            if (key !== '' && (found === undefined || !allowed.has(value.provider))) {
              options.push({ type: 'separator', id: 'sep-missing' })
              options.push({ value: key, label: `${value.provider}/${value.model} ${t('unavailable')}` })
            }
            const onModel = next => {
              const [provider = '', model = ''] = next === '' ? [] : next.split(SEP)
              patch(kind, { provider, model })
            }
            const typeValue = value.tools.length === 2 ? 'both' : value.tools[0] === 'x_search' ? 'x' : 'web'
            const onType = next => patch(kind, { tools: { web: ['web_search'], x: ['x_search'], both: ['web_search', 'x_search'] }[next] })
            const typeOptions = [
              { value: 'web', label: t('typeWeb') },
              { value: 'x', label: t('typeX') },
              { value: 'both', label: t('typeBoth') },
            ]
            const st = saved?.status?.[kind]
            const unchanged = saved !== null && same(saved[kind], value)
            return h('section', { className: 'wa-group', key: kind },
              h('h3', { className: 'wa-group-title' }, t(kind === 'grok' ? 'grokTitle' : 'openaiTitle')),
              h('div', { className: 'wa-settings-card' },
                h('label', { className: 'wa-row' },
                  h('span', null, t('enabled')),
                  h(Switch, { checked: value.enabled, disabled: busy, label: t('enabled'), onChange: enabled => patch(kind, { enabled }) })),
                h('div', { className: 'wa-row' },
                  h('span', null, t('model')),
                  h(NativeSelect, { value: key, options, onChange: onModel, disabled: busy || !value.enabled, ariaLabel: t('model') })),
                kind === 'grok' ? h('div', { className: 'wa-row' },
                  h('span', null, t('searchType')),
                  h(NativeSelect, {
                    value: typeValue,
                    options: typeOptions,
                    onChange: onType,
                    disabled: busy || !value.enabled,
                    ariaLabel: t('searchType'),
                  })) : null,
                unchanged && st && st !== 'disabled'
                  ? h('div', { className: `wa-note ${st === 'ready' ? 'ok' : 'warn'}` }, st === 'ready' ? t('ready') : t(notReadyKey(st)))
                  : null))
          }

          return h('div', { className: 'wa' },
            h('header', { className: 'wa-header' },
              h('div', null,
                h('h2', { className: 'wa-title' }, t('title')),
                h('p', { className: 'wa-hint' }, t('hint'))),
              h(Button, { variant: 'primary', size: 'sm', disabled: busy || !dirty, onClick: save },
                status.kind === 'saving' ? t('saving') : t('save'))),
            catalog.status === 'loading' ? h('div', { className: 'wa-note' }, t('loading')) : null,
            catalog.status === 'error' ? h('div', { className: 'wa-note err', role: 'alert' }, t('loadFailed'), ' ',
              h(Button, { variant: 'outline', size: 'sm', icon: h(IconRefreshOutlineRegular, { size: 14 }), onClick: loadCatalog }, t('retry'))) : null,
            catalog.status === 'ready' && saved !== null && groups.length === 0 ? h('div', { className: 'wa-note warn', role: 'status' }, t('noResponses')) : null,
            section('grok'),
            section('openai'),
            status.kind === 'ok' ? h('span', { className: 'wa-note ok', role: 'status' }, t('saved')) : null,
            status.kind === 'loadError' ? h('span', { className: 'wa-note err', role: 'alert' }, t('loadFailed'), ' ', status.message, ' ',
              h(Button, { variant: 'outline', size: 'sm', icon: h(IconRefreshOutlineRegular, { size: 14 }), onClick: loadState }, t('retry'))) : null,
            status.kind === 'err' ? h('span', { className: 'wa-note err', role: 'alert' }, t('saveFailed') + status.message) : null)
        }

        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: NS,
          order: 125,
          label: () => t('title'),
          locale: NS,
        }, Settings))
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: NS,
        }, ({ size = 16 }) => h(IconGlobeOutlineRegular, { size })))
      },
      _internal: { parseSearchBlock, webLabels },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.wa{display:flex;flex-direction:column;gap:12px;min-width:0;padding:4px 0;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
.wa-header{display:flex;align-items:center;justify-content:space-between;gap:12px}
.wa-header>div{min-width:0}
.wa-header>button{flex-shrink:0;white-space:nowrap}
.wa-title{margin:0;font-size:18px;font-weight:600;line-height:24px}
.wa-hint{margin:4px 0 0;font-size:13px;color:var(--dsw-alias-label-secondary)}
.wa-note{color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.wa-group{min-width:0}
.wa-group-title{margin:4px 0 6px;font-size:13px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.wa-settings-card{min-width:0;padding:14px 16px;background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-card-fill));border:.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2));border-radius:var(--dsw-radius-xl,16px)}
.wa-settings-card>*+*{margin-top:10px;padding-top:10px;border-top:.5px solid var(--dsw-alias-border-l2)}
.wa-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(140px,55%);align-items:center;gap:12px;min-width:0}
label.wa-row{display:flex;justify-content:space-between;cursor:pointer}
label.wa-row:has(:disabled){cursor:default}
.wa-note.warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary)) 65%,var(--dsw-alias-label-primary))}
.wa-note.err{color:var(--dsw-alias-state-error-primary)}
.wa-note.ok{color:var(--dsw-alias-state-success-primary)}
.wa-select-menu{width:100%;min-width:0}
.wa-select-btn.wa-select-btn{width:100%;min-width:0;height:32px;padding:0 10px;justify-content:space-between;gap:8px;font-size:13px;font-weight:400;text-align:left}
.wa-select-label{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wa-select-chev{flex:none;color:var(--dsw-alias-label-tertiary)}
@media (max-width:767px){.wa-header{flex-wrap:wrap}.wa-row{grid-template-columns:minmax(0,1fr);gap:6px}}
@media (pointer:coarse){.wa button:not([role=switch]),label.wa-row{min-height:44px}.wa-select-btn.wa-select-btn{font-size:16px}}
.wa-card{display:flex;flex-direction:column}
.wa-tool-row{min-width:0}
.wa-row-status{min-width:0;position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.wa-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-label-caption)}
.wa-summary{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.wa-summary.wa-err{color:var(--dsw-alias-state-error-primary)}
.wa-summary.wa-stop{color:color-mix(in srgb,var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary)) 65%,var(--dsw-alias-label-primary))}
.wa-err-badge{flex:0 1 auto;min-width:0;max-width:min(45%,300px);margin-left:8px;gap:5px}
.wa-err-dot{flex:none;width:4px;height:4px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-state-error-primary)}
.wa-err-text{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.wa-suffix{flex:none;margin-left:4px;white-space:nowrap;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.wa-body{display:flex;flex-direction:column;min-width:0}
.wa-web{margin:4px 0 4px 4px}
.wa-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}
.wa-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto;overscroll-behavior:contain}
.wa-io-sec::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-sm)}
.wa-io-sec::-webkit-scrollbar-track{margin:6px 0}
.wa-io-div{grid-column:1/-1;height:.5px;background:var(--dsw-alias-border-l2)}
.wa-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}
.wa-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}
.wa-io-text[data-error]{color:var(--dsw-alias-state-error-primary)}
` },
    },
  }),
})
