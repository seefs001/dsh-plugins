window.__ModuleLoader__.load({
  id: 'dsh-subagent-model',
  factory(require) {
    const React = require('react')
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const { Tooltip } = prim
    const h = React.createElement
    const NS = 'subagent-model'
    const DICTS = {
      en: {
        label: 'Recorded subagent model',
        scope: 'Record only',
        readOnly: 'Read-only: controlled by the parent agent.',
        unrecorded: 'Model not recorded yet',
        providerDefault: 'Provider default',
      },
      zh: {
        label: '子代理模型记录',
        scope: '仅记录',
        readOnly: '只读：由主代理决定。',
        unrecorded: '尚未记录模型',
        providerDefault: '提供方默认',
      },
    }

    function ModelIcon() {
      return h('svg', {
        className: 'dsh-subagent-model__icon', viewBox: '0 0 16 16',
        width: 16, height: 16, fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.05, 'aria-hidden': true,
      }, h('ellipse', { cx: 8, cy: 4, rx: 5, ry: 2 }),
      h('path', { d: 'M3 4v8c0 1.1 2.2 2 5 2s5-.9 5-2V4M3 8c0 1.1 2.2 2 5 2s5-.9 5-2' }))
    }

    return {
      inject: ['slots', 'locale', 'modelDirectories'],
      apply(ctx) {
        for (const [lang, dictionary] of Object.entries(DICTS)) {
          ctx.effect(() => ctx.locale.register(NS, lang, dictionary))
        }
        const t = ctx.locale.bind(NS)
        const subscribeLocale = listener => ctx.locale.subscribe(listener)
        const localeSnapshot = () => ctx.locale.getSnapshot()

        function RecordedModel({ directory, useProjection }) {
          React.useSyncExternalStore(subscribeLocale, localeSnapshot)
          const projection = useProjection('modelSelection')
          const source = React.useMemo(() => ({
            subscribe: listener => directory.subscribe(listener),
            getSnapshot: () => directory.getSnapshot(),
          }), [directory])
          const catalog = React.useSyncExternalStore(source.subscribe, source.getSnapshot)
          const selection = projection?.next ?? projection?.lastUsed
          const group = selection && catalog.groups.find(item => item.id === selection.provider)
          const model = group?.models.find(item => item.id === selection.model)
          const modelName = model?.name ?? selection?.model ?? t('unrecorded')
          const reasoning = model?.reasoning
          const effort = selection?.reasoningEffort ?? reasoning?.defaultEffort
          const effortLabel = effort !== undefined
            ? reasoning?.efforts.find(item => item.id === effort)?.name ?? effort
            : reasoning === undefined ? undefined : t('providerDefault')
          const text = effortLabel === undefined ? modelName : `${modelName} · ${effortLabel}`
          const route = selection ? `${selection.provider}/${selection.model}` : ''
          const title = [t('scope'), text, route, t('readOnly')].filter(Boolean).join('\n')

          const indicator = h('button', {
            type: 'button',
            className: 'dsh-subagent-model',
            'data-interactive': Tooltip ? 'true' : undefined,
            title: Tooltip ? undefined : title,
            'aria-label': `${t('label')}: ${text}. ${t('readOnly')}`,
          }, h(ModelIcon),
          h('span', { className: 'dsh-subagent-model__name' }, `${t('scope')} · ${modelName}`),
          effortLabel === undefined ? null
            : h('span', { className: 'dsh-subagent-model__effort' }, effortLabel))

          return Tooltip
            ? h(Tooltip, { label: title, side: 'top', align: 'end', portal: true, openOnClick: true }, indicator)
            : indicator
        }

        function SubagentModel(props) {
          const subagent = props.useSession(session => session.subagent)
          if (subagent === null || subagent.address?.mode === 'continuable') return null
          return h(RecordedModel, props)
        }

        ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
          name: 'conversation.input.right', id: 'subagent-model', order: 2000,
          label: () => t('label'),
          inject: sessionId => ({ directory: ctx.modelDirectories.directoryFor(sessionId).store }),
        }, SubagentModel))
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.dsh-subagent-model{display:flex;align-items:center;gap:4px;min-width:0;max-width:360px;height:28px;padding:0 4px 0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;font-weight:400;line-height:20px;cursor:default}
.dsh-subagent-model[data-interactive=true]{cursor:pointer;transition:background-color .15s,color .15s}
@media (hover:hover){.dsh-subagent-model[data-interactive=true]:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.dsh-subagent-model:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dsh-subagent-model__name,.dsh-subagent-model__effort{display:var(--dsh-composer-model-text-display,block);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsh-subagent-model__effort{flex-shrink:1000;color:var(--dsw-alias-label-tertiary)}
.dsh-subagent-model__icon{display:var(--dsh-composer-model-icon-display,none);flex:none}
[data-model-compact] .dsh-subagent-model{width:28px;padding:0;justify-content:center}
@media (prefers-reduced-motion:reduce){.dsh-subagent-model{transition:none}}
@media (pointer:coarse){.dsh-subagent-model{min-width:32px;min-height:32px;padding:0 6px;justify-content:center}[data-model-compact] .dsh-subagent-model{width:32px;padding:0}}
` },
    },
  }),
})
