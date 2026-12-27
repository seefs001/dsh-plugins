window.__ModuleLoader__.load({
  id: 'dsh-pi-tools',
  chunk: 'client.context.js',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const { Button, Modal, Tag } = prim

    const dict = {
      en: {
        title: 'Context breakdown',
        subtitle: 'Estimated token allocation for the current session window',
        close: 'Close',
        refresh: 'Refresh',
        copy: 'Copy Markdown',
        copied: 'Copied',
        loading: 'Loading context breakdown…',
        loadError: 'Failed to load context breakdown',
        model: 'Model',
        window: 'Window',
        cache: 'Cache hit',
        turns: 'Turns',
        tools: 'Tool calls',
        schemas: 'Schemas',
        compactions: 'Compactions',
        sourceReported: 'Reported input',
        sourceEstimated: 'Estimated',
        secCategories: 'Categories',
        secByTool: 'Tool results by tool',
        secHeavyResults: 'Largest tool results',
        secSchemas: 'Largest tool schemas',
        secSystem: 'System prompt sections',
        empty: 'No data yet',
        tokens: '{n} tok',
        calls: '{n} calls',
        cat_system: 'System prompt',
        cat_tools: 'Tool schemas',
        cat_user: 'User messages',
        cat_assistant: 'Assistant text',
        cat_reasoning: 'Reasoning',
        cat_toolCalls: 'Tool calls',
        cat_toolResults: 'Tool results',
        free: 'Free headroom',
      },
      zh: {
        title: '上下文构成透视',
        subtitle: '当前会话窗口的 Token 分配与主要占用项',
        close: '关闭',
        refresh: '刷新',
        copy: '复制 Markdown',
        copied: '已复制',
        loading: '正在统计上下文构成…',
        loadError: '读取上下文构成失败',
        model: '模型',
        window: '窗口占用',
        cache: '缓存命中',
        turns: '轮次',
        tools: '工具调用',
        schemas: '工具声明',
        compactions: '压缩次数',
        sourceReported: '上报输入',
        sourceEstimated: '估算值',
        secCategories: '分类占用',
        secByTool: '按工具汇总回传',
        secHeavyResults: '体积最大的工具输出',
        secSchemas: '体积最大的工具声明',
        secSystem: '系统提示词分段',
        empty: '暂无数据',
        tokens: '{n} tok',
        calls: '{n} 次',
        cat_system: '系统提示词',
        cat_tools: '工具声明',
        cat_user: '用户消息',
        cat_assistant: '助手正文',
        cat_reasoning: '思考推理',
        cat_toolCalls: '工具入参',
        cat_toolResults: '工具输出',
        free: '剩余余量',
      },
    }

    function tr(lang, key, params) {
      const table = lang === 'zh' ? dict.zh : dict.en
      let text = table[key] ?? dict.en[key] ?? key
      if (params) {
        for (const [k, v] of Object.entries(params)) text = text.replaceAll(`{${k}}`, String(v))
      }
      return text
    }

    function fmtNum(n) {
      return typeof n === 'number' && Number.isFinite(n) ? n.toLocaleString() : '0'
    }

    async function copyText(text) {
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(text)
          return true
        } catch {}
      }
      if (typeof document === 'undefined') return false
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      let ok = false
      try { ok = document.execCommand('copy') } catch {}
      document.body.removeChild(ta)
      return ok
    }

    function createContextView() {
      return function ContextModal({ open, sessionId, lang, onClose }) {
        const [data, setData] = React.useState(null)
        const [loading, setLoading] = React.useState(false)
        const [error, setError] = React.useState('')
        const [copied, setCopied] = React.useState(false)
        const [nonce, setNonce] = React.useState(0)

        React.useEffect(() => {
          setData(null)
          setError('')
        }, [sessionId])

        React.useEffect(() => {
          if (!open || !sessionId) return undefined
          let cancelled = false
          const controller = new AbortController()
          setLoading(true)
          setError('')
          fetch(`pi-tools/context?sessionId=${encodeURIComponent(sessionId)}`, {
            cache: 'no-store',
            signal: controller.signal,
          })
            .then(async res => {
              const payload = await res.json().catch(() => ({}))
              if (!res.ok) throw new Error(payload.message || `HTTP ${res.status}`)
              return payload
            })
            .then(payload => {
              if (!cancelled) setData(payload)
            })
            .catch(err => {
              if (cancelled || err?.name === 'AbortError') return
              setError(err instanceof Error && err.message ? err.message : '__loadError')
            })
            .finally(() => {
              if (!cancelled) setLoading(false)
            })
          return () => {
            cancelled = true
            controller.abort()
          }
        }, [open, sessionId, nonce])

        React.useEffect(() => {
          if (!copied) return undefined
          const timer = setTimeout(() => setCopied(false), 1600)
          return () => clearTimeout(timer)
        }, [copied])

        if (!open || !Modal) return null

        const t = (key, params) => tr(lang, key, params)
        const pct = typeof data?.usedPercent === 'number' ? data.usedPercent : null
        const barTone = pct !== null && pct >= 85 ? 'is-danger' : pct !== null && pct >= 65 ? 'is-warn' : 'is-ok'

        const handleCopy = async () => {
          if (!data?.markdown) return
          if (await copyText(data.markdown)) setCopied(true)
        }

        const renderBarRow = (label, tokens, sub, ratio) => h('div', { key: `${label}-${sub}`, className: 'pi-ctx-row' },
          h('div', { className: 'pi-ctx-row-head' },
            h('span', { className: 'pi-ctx-row-label', title: label }, label),
            h('span', { className: 'pi-ctx-row-val' },
              `${fmtNum(tokens)} tok`,
              sub ? h('span', { className: 'pi-ctx-row-sub' }, ` · ${sub}`) : null)),
          h('div', { className: 'pi-ctx-bar-track' },
            h('div', { className: 'pi-ctx-bar-fill', style: { width: `${Math.max(1, Math.min(100, ratio))}%` } })))

        const footer = h(React.Fragment, null,
          Button ? h(Button, { variant: 'outline', disabled: loading, onClick: () => setNonce(n => n + 1) }, t('refresh')) : null,
          Button ? h(Button, { variant: 'outline', disabled: !data?.markdown, onClick: () => void handleCopy() }, copied ? t('copied') : t('copy')) : null,
          Button ? h(Button, { variant: 'primary', onClick: onClose }, t('close')) : null)

        const content = loading && !data
          ? h('p', { className: 'pi-ctx-status', role: 'status' }, t('loading'))
          : error
            ? h('p', { className: 'pi-ctx-error', role: 'alert' }, error === '__loadError' ? t('loadError') : error)
            : data
              ? h('div', { className: 'pi-ctx-body' },
                h('div', { className: 'pi-ctx-summary' },
                  h('div', { className: 'pi-ctx-metric' },
                    h('span', { className: 'pi-ctx-k' }, t('model')),
                    h('span', { className: 'pi-ctx-v', title: data.model || undefined }, data.model || '—')),
                  h('div', { className: 'pi-ctx-metric' },
                    h('span', { className: 'pi-ctx-k' }, t('window')),
                    h('span', { className: 'pi-ctx-v' },
                      `${fmtNum(data.usedTokens)}${data.contextWindow ? ` / ${fmtNum(data.contextWindow)}` : ''}`,
                      pct !== null ? ` (${pct}%)` : '')),
                  data.cacheHitRatio !== null
                    ? h('div', { className: 'pi-ctx-metric' },
                      h('span', { className: 'pi-ctx-k' }, t('cache')),
                      h('span', { className: 'pi-ctx-v' }, `${data.cacheHitRatio}%`))
                    : null,
                  h('div', { className: 'pi-ctx-metric' },
                    h('span', { className: 'pi-ctx-k' }, `${t('turns')} / ${t('tools')}`),
                    h('span', { className: 'pi-ctx-v' }, `${data.turns} / ${data.toolCallCount}`))),
                pct !== null
                  ? h('div', { className: 'pi-ctx-main-bar' },
                    h('div', { className: `pi-ctx-main-fill ${barTone}`, style: { width: `${pct}%` } }))
                  : null,
                h('div', { className: 'pi-ctx-tags' },
                  Tag ? h(Tag, { tone: 'neutral' }, data.reportedInput ? t('sourceReported') : t('sourceEstimated')) : null,
                  Tag ? h(Tag, { tone: 'neutral' }, `${t('schemas')}: ${data.toolSchemaCount}`) : null,
                  data.freeTokens !== null && Tag ? h(Tag, { tone: 'neutral' }, `${t('free')}: ${fmtNum(data.freeTokens)}`) : null,
                  data.compactionCount > 0 && Tag ? h(Tag, { tone: 'neutral' }, `${t('compactions')}: ${data.compactionCount}`) : null),
                h('div', { className: 'pi-ctx-section' },
                  h('h4', { className: 'pi-ctx-sec-title' }, t('secCategories')),
                  data.categories.filter(c => c.tokens > 0).length
                    ? data.categories.filter(c => c.tokens > 0).map(cat => renderBarRow(
                      t(`cat_${cat.key}`),
                      cat.tokens,
                      `${cat.percent}%`,
                      cat.percent,
                    ))
                    : h('p', { className: 'pi-ctx-empty' }, t('empty'))),
                data.resultsByTool?.length
                  ? h('div', { className: 'pi-ctx-section' },
                    h('h4', { className: 'pi-ctx-sec-title' }, t('secByTool')),
                    data.resultsByTool.map(item => renderBarRow(
                      item.name,
                      item.tokens,
                      t('calls', { n: item.calls }),
                      data.estimatedTotal > 0 ? (item.tokens / data.estimatedTotal) * 100 : 0,
                    )))
                  : null,
                data.topToolResults?.length
                  ? h('div', { className: 'pi-ctx-section' },
                    h('h4', { className: 'pi-ctx-sec-title' }, t('secHeavyResults')),
                    data.topToolResults.map(item => h('div', { key: `${item.seq}-${item.tool}`, className: 'pi-ctx-item' },
                      h('span', { className: 'pi-ctx-item-name' }, `${item.tool} #${item.seq}`),
                      h('span', { className: 'pi-ctx-item-preview', title: item.preview }, item.preview),
                      h('span', { className: 'pi-ctx-item-tok' }, `${fmtNum(item.tokens)} tok`))))
                  : null,
                data.topTools?.length
                  ? h('div', { className: 'pi-ctx-section' },
                    h('h4', { className: 'pi-ctx-sec-title' }, t('secSchemas')),
                    data.topTools.map(item => renderBarRow(
                      item.name,
                      item.tokens,
                      '',
                      data.topTools[0].tokens > 0 ? (item.tokens / data.topTools[0].tokens) * 100 : 0,
                    )))
                  : null,
                data.systemSections?.length
                  ? h('div', { className: 'pi-ctx-section' },
                    h('h4', { className: 'pi-ctx-sec-title' }, t('secSystem')),
                    data.systemSections.map(item => renderBarRow(
                      item.label,
                      item.tokens,
                      item.count > 1 ? `×${item.count}` : '',
                      data.systemSections[0].tokens > 0 ? (item.tokens / data.systemSections[0].tokens) * 100 : 0,
                    )))
                  : null)
              : null

        return h(Modal, {
          open: true,
          onClose,
          title: t('title'),
          description: t('subtitle'),
          closeLabel: t('close'),
          className: 'pi-tools-context-modal',
          footer,
        }, content)
      }
    }

    return { createContextView }
  },
  meta: () => ({
    stylesheets: {
      'client.context.css': { text: () => `
.pi-tools-context-modal.pi-tools-context-modal{width:min(760px,100%);max-height:100%}
.pi-ctx-body{display:flex;flex-direction:column;gap:14px;min-width:0;max-height:66dvh;overflow-y:auto;overscroll-behavior:contain;padding-right:2px}
.pi-ctx-summary{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}
.pi-ctx-metric{min-width:0;display:flex;flex-direction:column;gap:2px;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-card-fill)}
.pi-ctx-k{font-size:11px;line-height:15px;color:var(--dsw-alias-label-tertiary)}
.pi-ctx-v{font-size:13px;font-weight:600;line-height:18px;color:var(--dsw-alias-label-primary);overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.pi-ctx-main-bar{height:8px;border-radius:999px;corner-shape:round;overflow:hidden;background:var(--dsw-alias-border-l2)}
.pi-ctx-main-fill{height:100%;border-radius:999px;corner-shape:round;transition:width 180ms ease}
.pi-ctx-main-fill.is-ok{background:var(--dsw-alias-state-business-primary)}
.pi-ctx-main-fill.is-warn{background:var(--dsw-alias-state-warn-primary)}
.pi-ctx-main-fill.is-danger{background:var(--dsw-alias-state-error-primary)}
.pi-ctx-tags{display:flex;flex-wrap:wrap;gap:6px}
.pi-ctx-section{display:flex;flex-direction:column;gap:6px}
.pi-ctx-sec-title{margin:0;font-size:12px;font-weight:600;line-height:16px;color:var(--dsw-alias-label-secondary)}
.pi-ctx-row{display:flex;flex-direction:column;gap:3px;min-width:0}
.pi-ctx-row-head{display:flex;align-items:baseline;justify-content:space-between;gap:10px;min-width:0;font-size:12px;line-height:17px}
.pi-ctx-row-label{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--dsw-alias-label-primary)}
.pi-ctx-row-val{flex:none;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.pi-ctx-row-sub{color:var(--dsw-alias-label-tertiary)}
.pi-ctx-bar-track{height:5px;border-radius:999px;corner-shape:round;overflow:hidden;background:var(--dsw-alias-border-l2)}
.pi-ctx-bar-fill{height:100%;border-radius:999px;corner-shape:round;background:var(--dsw-alias-state-business-primary)}
.pi-ctx-item{display:grid;grid-template-columns:max-content minmax(0,1fr) max-content;align-items:baseline;gap:8px;font-size:12px;line-height:18px;padding:3px 0;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.pi-ctx-item-name{font-family:var(--ds-font-family-code,monospace);color:var(--dsw-alias-label-primary)}
.pi-ctx-item-preview{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--dsw-alias-label-tertiary)}
.pi-ctx-item-tok{font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary)}
.pi-ctx-status,.pi-ctx-empty{margin:4px 0;font-size:13px;color:var(--dsw-alias-label-secondary)}
.pi-ctx-error{margin:4px 0;font-size:13px;color:var(--dsw-alias-state-error-primary)}
` },
    },
  }),
})
