import React from 'react'
import {
  Button,
  CodeBlock,
  DisclosureRow,
  IconCheckOutlineRegular,
  IconChevronDownOutlineRegular,
  IconCopyOutlineRegular,
  IconRefreshOutlineRegular,
  IconSlidersTwoOutlineRegular,
  IconSparkleRegular,
  IconStopFillRegular,
  InspectButton,
  Menu,
  Modal,
  TextShimmer,
  Tooltip,
  writeClipboard,
} from '@deepseek-ai/dsh-client-ui-primitives'

const h = React.createElement
const NS = 'messageActions'
const EN = {
  action: 'Wait, what?', title: 'Wait, what?', close: 'Close', settings: 'Model settings', hideSettings: 'Hide settings',
  actionHint: 'Explain this reply',
  source: 'Original reply', user: 'Previous user message',
  generate: 'Explain', regenerate: 'Regenerate', stop: 'Stop', generating: 'Generating…', loading: 'Loading…', retry: 'Retry',
  result: 'Explanation',
  stopped: 'Stopped', copy: 'Copy', copied: 'Copied', copyFailed: 'Copy failed. Select the text and copy it manually.',
  settingsTitle: 'Explanation model',
  followOriginal: 'Use each original reply’s model', selectModel: 'Model', effort: 'Reasoning effort', modelDefault: 'Model default',
  unavailable: '(unavailable)', save: 'Save model', saveAndExplain: 'Save and explain', saving: 'Saving…', saved: 'Model saved',
  refresh: 'Refresh models', unsaved: 'Unsaved changes',
  tvInspect: 'Inspect', tvInput: 'IN', tvOutput: 'OUT',
}
const ZH = {
  action: '没看懂？', title: 'Wait, what?', close: '关闭', settings: '模型设置', hideSettings: '收起设置',
  actionHint: '解释这条回复',
  source: '查看原回复', user: '上一条用户消息',
  generate: '解释', regenerate: '重新生成', stop: '停止', generating: '正在生成…', loading: '正在加载…', retry: '重试',
  result: '解释',
  stopped: '已停止', copy: '复制', copied: '已复制', copyFailed: '复制失败，请选中文字手动复制。',
  settingsTitle: '解释模型',
  followOriginal: '沿用每条原回复的模型', selectModel: '模型', effort: '推理强度', modelDefault: '模型默认',
  unavailable: '（不可用）', save: '保存模型', saveAndExplain: '保存并解释', saving: '正在保存…', saved: '模型已保存',
  refresh: '刷新模型列表', unsaved: '未保存',
  tvInspect: '查看', tvInput: '输入', tvOutput: '输出',
}
const CSS = `
.dma-entry{height:28px;padding:0 8px;color:var(--dsw-alias-label-secondary);font-size:12px;white-space:nowrap}
.dma-dialog{width:min(780px,calc(100vw - 40px));max-height:min(800px,calc(100dvh - 48px));overflow:hidden;font-size:14px;line-height:1.6}
.dma-modal-content{min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-gutter:stable}
.dma-dialog *,.dma-settings,.dma-settings *{box-sizing:border-box}
.dma-copy{position:fixed;width:1px;height:1px;opacity:0;pointer-events:none}
.dma-toolbar{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;padding-bottom:12px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.dma-toolbar-actions{display:flex;align-items:center;gap:4px;margin-left:auto}
.dma-toggle-active{background:var(--dsw-alias-interactive-bg-active);color:var(--dsw-alias-label-primary)}
.dma-note{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:1.6;overflow-wrap:anywhere}
.dma-output{display:flex;flex-direction:column;gap:16px;min-width:0;padding:16px 0 4px}
.dma-settings{display:flex;flex-direction:column;gap:12px;max-width:560px;min-width:0;color:var(--dsw-alias-label-primary)}
.dma-settings h4{margin:0;font-size:14px;line-height:20px;font-weight:500}
.dma-dialog .dma-settings{max-width:none;margin-top:14px;padding:16px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-module-platform)}
.dma-fields{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
.dma-fields.has-effort{grid-template-columns:minmax(0,2fr) minmax(140px,1fr)}
.dma-field{display:flex;flex-direction:column;gap:6px;min-width:0;font-size:13px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.dma-select-menu{width:100%;min-width:0}
.dma-select-btn{width:100%;min-width:0;height:32px;padding:0 10px;justify-content:space-between;gap:8px;font-size:13px;font-weight:400;text-align:left}
.dma-select-label{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dma-select-chev{flex:none;color:var(--dsw-alias-label-tertiary)}
.dma-buttons{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.dma-error{margin:0;padding:10px 12px;border:.5px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 24%,transparent);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);font-size:12px;overflow-wrap:anywhere}
.dma-status{display:inline-flex;align-items:center;gap:7px;min-height:20px;margin:0;font-size:12px;line-height:1.6;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.dma-status-dot{width:6px;height:6px;flex:none;border-radius:50%;corner-shape:round;background:var(--dsw-alias-label-tertiary)}
.dma-status.is-busy .dma-status-dot{width:12px;height:12px;border:1.5px solid var(--dsw-alias-border-l3);border-top-color:var(--dsw-alias-label-secondary);background:transparent;animation:dma-spin .8s linear infinite}
.dma-result{margin:0;min-width:0;white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:14px;line-height:1.8;user-select:text}
.dma-markdown{white-space:normal}
.dma-markdown p,.dma-markdown ul,.dma-markdown ol,.dma-markdown blockquote,.dma-markdown pre,.dma-markdown .dma-table{margin:16px 0}
.dma-markdown h1,.dma-markdown h2,.dma-markdown h3,.dma-markdown h4,.dma-markdown h5,.dma-markdown h6{margin:24px 0 12px;font-weight:600;line-height:1.4;letter-spacing:-.015em}
.dma-markdown h1{font-size:24px}.dma-markdown h2{font-size:21px}.dma-markdown h3{font-size:18px}.dma-markdown h4{font-size:16px}.dma-markdown h5,.dma-markdown h6{font-size:14px}
.dma-markdown>:first-child{margin-top:0}.dma-markdown>:last-child{margin-bottom:0}
.dma-markdown ul,.dma-markdown ol{padding-left:24px}.dma-markdown li+li{margin-top:5px}.dma-markdown li>p{margin:8px 0}.dma-markdown li>ul,.dma-markdown li>ol{margin:6px 0}
.dma-markdown .contains-task-list{list-style:none;padding-left:4px}.dma-markdown .task-list-item input{margin-right:8px;accent-color:var(--dsw-alias-brand-primary)}
.dma-markdown blockquote{padding:2px 0 2px 14px;border-left:3px solid var(--dsw-alias-border-l3);color:var(--dsw-alias-label-secondary)}.dma-markdown blockquote>:first-child{margin-top:0}.dma-markdown blockquote>:last-child{margin-bottom:0}
.dma-markdown code{padding:2px 5px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-bg-module-platform);font:12px/1.7 var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace)}
.dma-markdown pre{max-width:100%;padding:14px 16px;overflow-x:auto;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-module-platform);white-space:pre;overflow-wrap:normal}
.dma-markdown pre code{padding:0;border-radius:0;background:transparent;font-size:12px}
.dma-markdown a{color:var(--dsw-alias-link,var(--dsw-alias-state-business-primary));text-decoration:underline;text-underline-offset:3px}
.dma-markdown hr{margin:24px 0;border:0;border-top:.5px solid var(--dsw-alias-border-l2)}
.dma-table{max-width:100%;overflow-x:auto;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px)}
.dma-markdown table{width:100%;border-collapse:collapse;font-size:13px;line-height:1.7}
.dma-markdown th,.dma-markdown td{padding:9px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);text-align:left;vertical-align:top}
.dma-markdown th{background:var(--dsw-alias-bg-module-platform);font-weight:500}.dma-markdown tr:last-child td{border-bottom:0}
.dma-markdown a:focus-visible,.dma-markdown pre:focus-visible,.dma-table:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.dma-skeleton{display:flex;flex-direction:column;gap:12px;min-height:120px;padding:12px 0}
.dma-skeleton span{height:10px;width:100%;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-bg-skeleton);animation:dma-pulse 1.6s ease-in-out infinite}
.dma-skeleton span:nth-child(2){width:88%}.dma-skeleton span:nth-child(3){width:63%}
.dma-source-details{padding-top:14px;border-top:.5px solid var(--dsw-alias-border-l1)}
.dma-source-body{display:flex;flex-direction:column;gap:10px;margin-top:8px}
.dma-source-code{margin:0}
.dma-source-code pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
.dma-source-label{margin-top:4px}
@media(hover:hover){.dma-entry{opacity:.45;transition:opacity 120ms ease}[data-turn-tail]:is(:hover,:focus-within) .dma-entry,.dma-entry:is(:hover,:focus-visible){opacity:1}}
@media(hover:none){.dma-entry{opacity:1}}
@keyframes dma-spin{to{transform:rotate(360deg)}}@keyframes dma-pulse{50%{opacity:.4}}
@media(prefers-reduced-motion:reduce){.dma-status-dot,.dma-skeleton span{animation:none}}
@media(max-width:600px){.dma-dialog{width:calc(100vw - 24px);max-height:calc(100dvh - 24px);border-radius:16px}.dma-dialog .dma-settings{padding:14px}.dma-fields.has-effort{grid-template-columns:minmax(0,1fr)}}
.dma-tv{display:flex;flex-direction:column}
.dma-tv-row{min-width:0}
.dma-tv-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}
.dma-tv-summary{flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.dma-tv-summary.is-err{color:var(--dsw-alias-state-error-primary)}
.dma-tv-summary.is-stop{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.dma-tv-body{display:flex;flex-direction:column;min-width:0}
.dma-tv-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}
.dma-tv-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto}
.dma-tv-io-sec::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-sm)}
.dma-tv-io-sec::-webkit-scrollbar-track{margin:6px 0}
.dma-tv-io-div{grid-column:1/-1;height:.5px;background:var(--dsw-alias-border-l2)}
.dma-tv-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}
.dma-tv-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}
.dma-tv-io-text[data-error]{color:var(--dsw-alias-state-error-primary)}
`

async function request(body, signal, onDelta = () => {}) {
  const response = await fetch('message-actions/op', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal,
  })
  if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`)
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let result
  let completed = false
  const line = value => {
    if (!value.trim()) return
    const frame = JSON.parse(value)
    if (frame.type === 'error') throw new Error(frame.message)
    if (frame.type === 'delta') onDelta(frame.text)
    if (frame.type === 'done') { result = frame.value; completed = true }
  }
  try {
    for (;;) {
      const next = await reader.read()
      if (next.done) break
      buffer += decoder.decode(next.value, { stream: true })
      let at
      while ((at = buffer.indexOf('\n')) !== -1) { line(buffer.slice(0, at)); buffer = buffer.slice(at + 1) }
    }
    line(buffer + decoder.decode())
    if (!completed) throw new Error('The request ended before a result was saved')
    return result
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock() }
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
    className: 'dma-select-menu',
    anchor: h(Button, {
      ref: triggerRef,
      variant: 'outline',
      size: 'sm',
      className: 'dma-select-btn',
      disabled: Boolean(disabled),
      'aria-label': ariaLabel,
      'aria-haspopup': 'menu',
      'aria-expanded': shown,
      onClick: () => setOpen(prev => !prev),
    },
    h('span', { className: 'dma-select-label' }, displayLabel),
    h(IconChevronDownOutlineRegular, { size: 14, className: 'dma-select-chev', 'aria-hidden': true })),
  })
}

const markdownComponents = {
  a: ({ href, title, children }) => href
    ? h('a', { href, title, target: '_blank', rel: 'noopener noreferrer' }, children)
    : h(React.Fragment, null, children),
  img: ({ src, alt, title }) => src
    ? h('a', { href: src, title, target: '_blank', rel: 'noopener noreferrer' }, alt || src)
    : h(React.Fragment, null, alt),
  pre: ({ children }) => h('pre', { tabIndex: 0 }, children),
  table: ({ children }) => h('div', { className: 'dma-table', tabIndex: 0 }, h('table', null, children)),
}
let markdownRenderer = null
let markdownPromise = null
function loadMarkdownRenderer() {
  if (markdownRenderer) return Promise.resolve(markdownRenderer)
  if (!markdownPromise) {
    const loader = typeof globalThis.__dshMessageActionsRequireAsync === 'function'
      ? globalThis.__dshMessageActionsRequireAsync
      : null
    if (!loader) return Promise.resolve(null)
    markdownPromise = loader('./client.markdown.js')
      .then(mod => {
        markdownRenderer = mod?.default ?? mod ?? null
        return markdownRenderer
      })
      .catch(() => {
        markdownPromise = null
        return null
      })
  }
  return markdownPromise
}

function Markdown({ text }) {
  const [Renderer, setRenderer] = React.useState(() => markdownRenderer)
  React.useEffect(() => {
    if (Renderer) return undefined
    let active = true
    void loadMarkdownRenderer().then(loaded => {
      if (active && loaded) setRenderer(() => loaded)
    })
    return () => { active = false }
  }, [Renderer])
  if (!Renderer) {
    return h('div', { className: 'dma-result dma-markdown', style: { whiteSpace: 'pre-wrap' } }, text)
  }
  return h('div', { className: 'dma-result dma-markdown' },
    h(Renderer, { text, components: markdownComponents }))
}

export default {
  inject: ['slots', 'locale'],
  apply(ctx) {
    ctx.effect(() => ctx.locale.register(NS, 'en', EN))
    ctx.effect(() => ctx.locale.register(NS, 'zh', ZH))
    const t = ctx.locale.bind(NS)
    ctx.effect(() => {
      const style = document.createElement('style')
      style.textContent = CSS
      document.head.appendChild(style)
      return () => style.remove()
    }, 'message-actions: styles')
    function useLocale() {
      React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
    }

    function Settings({ onSaved, onSaving } = {}) {
      useLocale()
      const alive = React.useRef(true)
      const active = React.useRef(null)
      const [data, setData] = React.useState(null)
      const [draft, setDraft] = React.useState(null)
      const [phase, setPhase] = React.useState('loading')
      const [error, setError] = React.useState('')
      const [notice, setNotice] = React.useState('')
      const perform = async body => {
        if (active.current) return undefined
        const controller = new AbortController()
        active.current = controller
        try { return await request(body, controller.signal) }
        finally { if (active.current === controller) active.current = null }
      }
      const load = async () => {
        setPhase('loading'); setError('')
        try {
          const value = await perform({ action: 'get_settings' })
          if (!alive.current || !value) return
          const unsaved = draft && ['provider', 'model', 'reasoningEffort'].some(f => draft[f] !== data.settings[f])
          setData(value)
          if (!unsaved) setDraft(value.settings)
        } catch (e) { if (alive.current) setError(e.message) }
        finally { if (alive.current) setPhase('idle') }
      }
      React.useEffect(() => {
        alive.current = true
        void load()
        return () => { alive.current = false; active.current?.abort() }
      }, [])
      const busy = phase !== 'idle'
      if (!draft) return h('section', { className: 'dma-settings' },
        h('h4', null, t('settingsTitle')),
        error ? h('p', { className: 'dma-error', role: 'alert' }, error) : h('p', { className: 'dma-note', role: 'status' }, t('loading')),
        error ? h(Button, { variant: 'outline', size: 'sm', icon: h(IconRefreshOutlineRegular, { size: 14 }), disabled: busy, onClick: load }, t('retry')) : null)

      const groups = data.groups
      const key = draft.provider ? JSON.stringify([draft.provider, draft.model]) : ''
      const selected = groups.find(g => g.id === draft.provider)?.models.find(m => m.id === draft.model)
      const efforts = selected?.reasoning?.efforts ?? []
      const dirty = ['provider', 'model', 'reasoningEffort'].some(f => data.settings[f] !== draft[f])
      const edit = patch => { setDraft(v => ({ ...v, ...patch })); setError(''); setNotice('') }
      const save = async () => {
        if (active.current) return
        setPhase('saving'); setError(''); setNotice(''); onSaving?.(true)
        try {
          const value = await perform({ action: 'save_settings', ...draft })
          if (!alive.current || !value) return
          setData(v => ({ ...v, settings: value.settings })); setDraft(value.settings); setNotice(t('saved'))
          onSaved?.()
        } catch (e) { if (alive.current) setError(e.message) }
        finally { if (alive.current) { setPhase('idle'); onSaving?.(false) } }
      }
      const hasEffort = Boolean(draft.provider && (efforts.length || draft.reasoningEffort))
      const modelOptions = [{ value: '', label: t('followOriginal') }]
      for (const g of groups) {
        if (g.models.length === 0) continue
        modelOptions.push({ type: 'separator', id: `sep-${g.id}` })
        modelOptions.push({ type: 'label', id: `grp-${g.id}`, text: g.name })
        for (const m of g.models) modelOptions.push({ value: JSON.stringify([g.id, m.id]), label: m.name })
      }
      if (key && !selected) {
        modelOptions.push({ type: 'separator', id: 'sep-missing' })
        modelOptions.push({ value: key, label: `${draft.provider}/${draft.model} ${t('unavailable')}` })
      }
      const effortOptions = [{ value: '', label: t('modelDefault') }]
        .concat(efforts.map(e => ({ value: e.id, label: e.name })))
      if (draft.reasoningEffort && !efforts.some(e => e.id === draft.reasoningEffort)) {
        effortOptions.push({ value: draft.reasoningEffort, label: `${draft.reasoningEffort} ${t('unavailable')}` })
      }
      return h('section', { className: 'dma-settings', 'aria-busy': busy },
        h('h4', null, t('settingsTitle')),
        h('div', { className: `dma-fields${hasEffort ? ' has-effort' : ''}` },
          h('div', { className: 'dma-field' }, h('span', null, t('selectModel')), h(NativeSelect, {
            value: key,
            options: modelOptions,
            disabled: busy,
            ariaLabel: t('selectModel'),
            onChange: next => { const [provider = '', model = ''] = next ? JSON.parse(next) : []; edit({ provider, model, reasoningEffort: '' }) },
          })),
          hasEffort ? h('div', { className: 'dma-field' }, h('span', null, t('effort')), h(NativeSelect, {
            value: draft.reasoningEffort,
            options: effortOptions,
            disabled: busy,
            ariaLabel: t('effort'),
            onChange: reasoningEffort => edit({ reasoningEffort }),
          })) : null),
        data.failures.map(f => h('p', { key: f.id, className: 'dma-error', role: 'alert' }, `${f.name}: ${f.message}`)),
        error ? h('p', { className: 'dma-error', role: 'alert' }, error) : null,
        h('div', { className: 'dma-buttons' },
          h(Button, {
            variant: 'primary',
            size: 'sm',
            disabled: busy || !dirty || Boolean(key && !selected),
            onClick: save,
          }, t(phase === 'saving' ? 'saving' : onSaved ? 'saveAndExplain' : 'save')),
          h(Button, {
            variant: 'ghost',
            size: 'sm',
            icon: h(IconRefreshOutlineRegular, { size: 14 }),
            disabled: busy,
            onClick: load,
          }, t('refresh'))),
        dirty || notice ? h('p', { className: 'dma-status', role: 'status' }, dirty ? t('unsaved') : notice) : null)
    }

    function Dialog({ sessionId, messageId, onClose }) {
      useLocale()
      const copyArea = React.useRef(null)
      const active = React.useRef(null)
      const alive = React.useRef(true)
      const [data, setData] = React.useState(null)
      const [showSettings, setShowSettings] = React.useState(false)
      const [sourceOpen, setSourceOpen] = React.useState(false)
      const [saving, setSaving] = React.useState(false)
      const [phase, setPhase] = React.useState('loading')
      const [error, setError] = React.useState('')
      const [notice, setNotice] = React.useState('')
      const [stream, setStream] = React.useState('')
      const [copied, setCopied] = React.useState(false)
      React.useEffect(() => {
        if (!copied) return undefined
        const timer = setTimeout(() => setCopied(false), 2000)
        return () => clearTimeout(timer)
      }, [copied])
      const busy = phase === 'loading' || phase === 'generating' || saving
      const result = data?.result
      const op = async (body, onDelta) => {
        if (active.current) return undefined
        const controller = new AbortController()
        active.current = controller
        try { return await request({ ...body, sessionId, messageId }, controller.signal, onDelta) }
        finally { if (active.current === controller) active.current = null }
      }
      const generate = async (force = false) => {
        setPhase('generating'); setStream(''); setError(''); setNotice(''); setCopied(false)
        try {
          const value = await op({ action: 'generate', force }, delta => { if (alive.current) setStream(v => v + delta) })
          if (!alive.current || !value) return
          setData(v => ({ ...v, result: value.result }))
        } catch (e) {
          if (!alive.current) return
          if (e.name === 'AbortError') setNotice(t('stopped'))
          else setError(e.message)
        } finally { if (alive.current) { setPhase('idle'); setStream('') } }
      }
      const load = async () => {
        setPhase('loading'); setData(null); setError(''); setNotice(''); setCopied(false)
        try {
          const value = await op({ action: 'inspect' })
          if (!alive.current || !value) return
          setData(value)
          if (!value.result) await generate()
        } catch (e) { if (alive.current) setError(e.message) }
        finally { if (alive.current) setPhase('idle') }
      }
      React.useEffect(() => {
        alive.current = true
        void load()
        return () => {
          alive.current = false
          active.current?.abort()
        }
      }, [])
      const copy = async event => {
        const trigger = event.currentTarget
        let ok = false
        if (typeof writeClipboard === 'function') {
          try { ok = (await writeClipboard(result.text)) !== false } catch {}
        }
        if (!ok && typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
          try {
            await navigator.clipboard.writeText(result.text)
            ok = true
          } catch {}
        }
        if (!ok && copyArea.current && typeof document !== 'undefined' && typeof document.execCommand === 'function') {
          try {
            copyArea.current.select()
            ok = Boolean(document.execCommand('copy'))
            trigger?.focus?.({ preventScroll: true })
          } catch {}
        }
        if (!alive.current) return
        if (ok) { setCopied(true); setError('') }
        else setError(t('copyFailed'))
      }
      const waiting = phase === 'loading' || phase === 'generating'
      const displayText = phase === 'generating' ? stream : result?.text
      const status = phase === 'loading' ? t('loading') : phase === 'generating' ? t('generating') : saving ? t('saving') : notice
      const footer = showSettings ? undefined : (
        phase === 'generating'
          ? h(Button, { variant: 'primary', size: 'sm', icon: h(IconStopFillRegular, { size: 14 }), onClick: () => active.current?.abort() }, t('stop'))
          : h(Button, {
            variant: 'primary',
            size: 'sm',
            icon: result ? h(IconRefreshOutlineRegular, { size: 14 }) : undefined,
            disabled: busy,
            onClick: () => data ? generate(Boolean(result)) : load(),
          }, t(!data ? 'retry' : result ? 'regenerate' : 'generate'))
      )
      return h(Modal, {
        open: true,
        onClose: () => { if (!saving) onClose() },
        title: t('title'),
        closeLabel: t('close'),
        className: 'dma-dialog',
        contentClassName: 'dma-modal-content',
        onKeyDownCapture: e => e.stopPropagation(),
        footer,
      },
      h('div', { className: 'dma-toolbar' },
        status ? h('span', { className: `dma-status${waiting || saving ? ' is-busy' : ''}`, role: 'status', 'aria-live': 'polite' },
          waiting || saving ? h('span', { className: 'dma-status-dot', 'aria-hidden': true }) : null, status) : null,
        h('div', { className: 'dma-toolbar-actions' },
          result ? h(Tooltip, { label: t(copied ? 'copied' : 'copy'), side: 'bottom', portal: true },
            h(Button, {
              variant: 'ghost',
              size: 'sm',
              icon: h(copied ? IconCheckOutlineRegular : IconCopyOutlineRegular, { size: 14 }),
              disabled: busy,
              onClick: copy,
            }, t(copied ? 'copied' : 'copy'))) : null,
          h(Tooltip, { label: t(showSettings ? 'hideSettings' : 'settings'), side: 'bottom', portal: true },
            h(Button, {
              variant: 'ghost',
              size: 'sm',
              className: showSettings ? 'dma-toggle-active' : undefined,
              icon: h(IconSlidersTwoOutlineRegular, { size: 14 }),
              disabled: busy,
              'aria-expanded': showSettings,
              'aria-controls': 'dma-model-settings',
              onClick: () => setShowSettings(v => !v),
            }, t(showSettings ? 'hideSettings' : 'settings'))))),
      h('div', { id: 'dma-model-settings', hidden: !showSettings },
        showSettings ? h(Settings, { onSaving: setSaving, onSaved: () => { setShowSettings(false); void load() } }) : null),
      h('section', { className: 'dma-output', 'aria-label': t('result') },
        error ? h('p', { className: 'dma-error', role: 'alert' }, error) : null,
        displayText ? h(Markdown, { text: displayText })
          : waiting ? h('div', { className: 'dma-skeleton', 'aria-hidden': true }, h('span'), h('span'), h('span')) : null,
        data ? h('div', { className: 'dma-source-details' },
          h(DisclosureRow, {
            title: t('source'),
            open: sourceOpen,
            expandable: true,
            expandOnRowClick: true,
            keepContentWhenOpen: true,
            onToggle: () => setSourceOpen(v => !v),
          },
          sourceOpen ? h('div', { className: 'dma-source-body' },
            h(CodeBlock, { code: data.source.message, showHeader: false, className: 'dma-source-code' }),
            data.source.user ? h(React.Fragment, null,
              h('p', { className: 'dma-note dma-source-label' }, t('user')),
              h(CodeBlock, { code: data.source.user, showHeader: false, className: 'dma-source-code' })) : null) : null)) : null,
        h('textarea', { ref: copyArea, className: 'dma-copy', readOnly: true, value: result?.text ?? '', tabIndex: -1, 'aria-hidden': true })))
    }

    function Action(props) {
      useLocale()
      const [open, setOpen] = React.useState(false)
      return h(React.Fragment, null,
        h(Tooltip, { label: t('actionHint'), side: 'top', portal: true },
          h(Button, {
            variant: 'ghost',
            size: 'sm',
            className: 'dma-entry',
            icon: h(IconSparkleRegular, { size: 14 }),
            'aria-label': `${t('action')} · ${t('actionHint')}`,
            onClick: () => setOpen(true),
          }, t('action'))),
        open ? h(Dialog, { key: `${props.sessionId}/${props.messageId}`, sessionId: props.sessionId, messageId: props.messageId, onClose: () => setOpen(false) }) : null)
    }
    function MessageActionsToolRow({ phase, block, inspect, useDisclosure }) {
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
      if (state === 'stopped') detail = t('stopped')
      else if (state === 'error') detail = text.split('\n')[0] || ''
      else if (typeof args.messageId === 'string' && args.messageId) detail = args.messageId
      else if (args.provider && args.model) detail = `${args.provider}/${args.model}`
      else if (payload?.model) detail = payload.model
      const summary = state === 'error' || state === 'stopped' ? detail : [action, detail].filter(Boolean).join(' · ')
      const inputText = Object.keys(args).length > 0 ? JSON.stringify(args, null, 2) : ''
      const outputText = payload !== null ? JSON.stringify(payload, null, 2) : text
      const expandable = state !== 'preparing' && Boolean(inputText || outputText)
      const open = expanded && expandable
      return h('div', { className: 'dma-tv', 'data-inspect-scope': '', 'data-tool': 'message_actions', 'data-state': state },
        h(DisclosureRow, {
          rowClassName: 'dma-tv-row',
          icon: h(IconSparkleRegular, { size: 14 }),
          title: t('title'),
          running,
          open,
          expandable,
          expandOnRowClick: true,
          keepContentWhenOpen: true,
          onToggle: toggle,
          collapsedContent: state === 'preparing' || !summary ? null : h(React.Fragment, null,
            h('span', { className: 'dma-tv-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
            h('span', { className: `dma-tv-summary${state === 'error' ? ' is-err' : state === 'stopped' ? ' is-stop' : ''}` },
              h(TextShimmer, null, summary))),
        },
        open ? h('div', { className: 'dma-tv-body' },
          h('div', { className: 'dma-tv-io' },
            inputText ? h('div', { className: 'dma-tv-io-sec' },
              h('span', { className: 'dma-tv-io-label' }, t('tvInput')),
              h('span', { className: 'dma-tv-io-text' }, inputText)) : null,
            inputText && outputText ? h('span', { className: 'dma-tv-io-div', 'aria-hidden': true }) : null,
            outputText ? h('div', { className: 'dma-tv-io-sec' },
              h('span', { className: 'dma-tv-io-label' }, t('tvOutput')),
              h('span', { className: 'dma-tv-io-text', 'data-error': state === 'error' || undefined }, outputText)) : null),
          inspect ? h(InspectButton, { label: t('tvInspect'), onClick: inspect }) : null) : null))
    }

    ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
      name: 'tool.call.toolview', key: 'message_actions', locale: NS, priority: -10,
    }, MessageActionsToolRow))
    ctx.slots.inject('conversation.chat.assistant-actions', () => ctx.slots.register({
      name: 'conversation.chat.assistant-actions', id: 'message-actions', order: 30, locale: NS,
    }, Action))
    ctx.slots.inject('settings.section', () => ctx.slots.register({
      name: 'settings.section', id: 'message-actions', order: 120, label: () => t('settingsTitle'), locale: NS,
    }, Settings))
    ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
      name: 'settings.section.icon', id: 'message-actions',
    }, ({ size = 16 }) => h(IconSparkleRegular, { size })))
  },
}
