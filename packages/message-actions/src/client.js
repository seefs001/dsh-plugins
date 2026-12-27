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
  Input,
  InspectButton,
  Menu,
  Modal,
  StateDot,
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
  settingsTitle: 'Explanation model', settingsHint: 'Choose a separate model for “Wait, what?” and other message actions.', modelGroup: 'Model selection',
  followOriginal: 'Use each original reply’s model', effort: 'Reasoning effort', modelDefault: 'Model default',
  unavailable: '(unavailable)', save: 'Save model', saveAndExplain: 'Save and explain', saving: 'Saving…', saved: 'Model saved',
  searchModels: 'Filter by provider or model', noMatches: 'No matching models',
  refresh: 'Refresh models', unsaved: 'Unsaved changes',
  tvInspect: 'Inspect', tvInput: 'IN', tvOutput: 'OUT',
  tvGetSettings: 'View model settings', tvSaveSettings: 'Save model settings', tvInspectReply: 'View reply',
  tvRegenerate: 'Regenerate explanation', tvDetails: 'Technical details', tvOriginal: 'Original reply',
  tvCached: 'Reused saved explanation', tvGenerated: 'New explanation', tvNoResult: 'No saved explanation',
}
const ZH = {
  action: '没看懂？', title: '没看懂？', close: '关闭', settings: '模型设置', hideSettings: '收起设置',
  actionHint: '解释这条回复',
  source: '查看原回复', user: '上一条用户消息',
  generate: '解释', regenerate: '重新生成', stop: '停止', generating: '正在生成…', loading: '正在加载…', retry: '重试',
  result: '解释',
  stopped: '已停止', copy: '复制', copied: '已复制', copyFailed: '复制失败，请选中文字手动复制。',
  settingsTitle: '解释模型', settingsHint: '为「没看懂？」等消息操作指定独立模型。', modelGroup: '模型选择',
  followOriginal: '沿用每条原回复的模型', effort: '推理强度', modelDefault: '模型默认',
  unavailable: '（不可用）', save: '保存模型', saveAndExplain: '保存并解释', saving: '正在保存…', saved: '模型已保存',
  searchModels: '按供应商或模型筛选', noMatches: '无匹配模型',
  refresh: '刷新模型列表', unsaved: '未保存',
  tvInspect: '查看', tvInput: '输入', tvOutput: '输出',
  tvGetSettings: '查看模型设置', tvSaveSettings: '保存模型设置', tvInspectReply: '查看回复',
  tvRegenerate: '重新生成解释', tvDetails: '技术详情', tvOriginal: '原回复',
  tvCached: '已复用上次解释', tvGenerated: '新生成的解释', tvNoResult: '暂无已保存的解释',
}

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

function NativeSelect({ value, options, onChange, disabled, ariaLabel, searchLabel, noMatches, maxVisibleRows = 10 }) {
  const [open, setOpen] = React.useState(false)
  const triggerRef = React.useRef(null)
  const [search, setSearch] = React.useState('')
  const searchable = searchLabel && options.filter(opt => !opt.type && !opt.disabled).length > 4
  const query = searchable ? search.trim().toLowerCase() : ''
  const items = []
  let heading = []
  for (const opt of options) {
    if (opt.type === 'separator') heading = [opt]
    else if (opt.type === 'label') heading.push(opt)
    else if (!query || [opt.triggerLabel, opt.label, opt.value].join(' ').toLowerCase().includes(query)) {
      const prefix = items.length === 0 ? heading.filter(item => item.type !== 'separator') : heading
      items.push(...prefix, { id: String(opt.value), label: opt.label, disabled: opt.disabled })
      heading = []
    }
  }
  const shown = open && !disabled && items.length > 0
  const selectedId = value == null ? '' : String(value)
  const active = options.find(opt => !opt.type && String(opt.value) === selectedId)
  const displayLabel = active?.triggerLabel ?? active?.label ?? selectedId
  const menu = h(Menu, {
    open: shown,
    onClose: () => setOpen(false),
    items,
    selectedId,
    onSelect: id => {
      setOpen(false)
      setSearch('')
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
      disabled: Boolean(disabled) || !items.length,
      'aria-label': `${ariaLabel}: ${displayLabel}`,
      'aria-haspopup': 'menu',
      'aria-expanded': shown,
      onClick: () => setOpen(prev => !prev),
    },
    h('span', { className: 'dma-select-label', title: displayLabel }, displayLabel),
    h(IconChevronDownOutlineRegular, { size: 14, className: 'dma-select-chev', 'aria-hidden': true })),
  })
  if (!searchable) return menu
  return h('div', { className: 'dma-filter' },
    h(Input, {
      type: 'search', disabled, value: search, placeholder: searchLabel,
      'aria-label': [ariaLabel, searchLabel].join(' · '), onChange: e => setSearch(e.target.value),
    }),
    items.length ? null : h('span', { role: 'status' }, noMatches),
    menu)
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
    const ct = ctx.locale.bind('conversation')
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
      const groups = data?.groups ?? []
      const key = draft?.provider ? JSON.stringify([draft.provider, draft.model]) : ''
      const selected = draft ? groups.find(g => g.id === draft.provider)?.models.find(m => m.id === draft.model) : undefined
      const efforts = selected?.reasoning?.efforts ?? []
      const missingEffort = Boolean(draft?.reasoningEffort && !efforts.some(e => e.id === draft.reasoningEffort))
      const dirty = Boolean(draft && data && ['provider', 'model', 'reasoningEffort'].some(f => data.settings[f] !== draft[f]))
      const edit = patch => { setDraft(v => ({ ...v, ...patch })); setError(''); setNotice('') }
      const save = async () => {
        if (!draft || active.current) return
        setPhase('saving'); setError(''); setNotice(''); onSaving?.(true)
        try {
          const value = await perform({ action: 'save_settings', ...draft })
          if (!alive.current || !value) return
          setData(v => ({ ...v, settings: value.settings })); setDraft(value.settings); setNotice(t('saved'))
          onSaved?.()
        } catch (e) { if (alive.current) setError(e.message) }
        finally { if (alive.current) { setPhase('idle'); onSaving?.(false) } }
      }
      const header = h('header', { className: 'dma-settings-header' },
        h('div', null, h('h2', null, t('settingsTitle')), h('p', null, t('settingsHint'))),
        h('div', { className: 'dma-settings-actions' },
          h(Button, {
            variant: 'outline',
            size: 'sm',
            icon: h(IconRefreshOutlineRegular, { size: 14 }),
            disabled: busy,
            onClick: load,
          }, t(!draft && error ? 'retry' : 'refresh')),
          h(Button, {
            variant: 'primary',
            size: 'sm',
            disabled: !draft || busy || !dirty || Boolean(key && !selected) || missingEffort,
            onClick: save,
          }, t(phase === 'saving' ? 'saving' : onSaved ? 'saveAndExplain' : 'save'))))
      if (!draft) return h('section', { className: 'dma-settings', 'aria-busy': busy },
        header, error ? h('p', { className: 'dma-error', role: 'alert' }, error) : h('p', { className: 'dma-note', role: 'status' }, t('loading')))

      const hasEffort = Boolean(draft.provider && (efforts.length || draft.reasoningEffort))
      const modelOptions = [{ value: '', label: t('followOriginal') }]
      for (const g of groups) {
        if (g.models.length === 0) continue
        modelOptions.push({ type: 'separator', id: `sep-${g.id}` })
        const provider = g.name && !groups.some(group => group !== g && group.name === g.name) ? g.name : g.id
        modelOptions.push({ type: 'label', id: `grp-${g.id}`, text: provider })
        for (const m of g.models) {
          const label = m.name || m.id
          modelOptions.push({ value: JSON.stringify([g.id, m.id]), label, triggerLabel: `${provider} · ${label}` })
        }
      }
      if (key && !selected) {
        modelOptions.push({ type: 'separator', id: 'sep-missing' })
        modelOptions.push({ value: key, disabled: true, label: `${draft.provider}/${draft.model} ${t('unavailable')}` })
      }
      const effortOptions = [{ value: '', label: t('modelDefault') }]
        .concat(efforts.map(e => ({ value: e.id, label: e.name })))
      if (missingEffort) {
        effortOptions.push({ value: draft.reasoningEffort, disabled: true, label: `${draft.reasoningEffort} ${t('unavailable')}` })
      }
      return h('section', { className: 'dma-settings', 'aria-busy': busy },
        header,
        dirty || notice ? h('p', { className: 'dma-status', role: 'status' }, dirty ? t('unsaved') : notice) : null,
        h('section', { className: 'dma-settings-group' },
          h('h3', null, t('modelGroup')),
          h('div', { className: 'dma-fields' },
            h('div', { className: 'dma-field' }, h('span', null, t('settingsTitle')), h(NativeSelect, {
              value: key,
              options: modelOptions,
              disabled: busy,
              ariaLabel: t('settingsTitle'),
              searchLabel: t('searchModels'), noMatches: t('noMatches'),
              onChange: next => { const [provider = '', model = ''] = next ? JSON.parse(next) : []; edit({ provider, model, reasoningEffort: '' }) },
            })),
            hasEffort ? h('div', { className: 'dma-field' }, h('span', null, t('effort')), h(NativeSelect, {
              value: draft.reasoningEffort,
              options: effortOptions,
              disabled: busy,
              ariaLabel: t('effort'),
              onChange: reasoningEffort => edit({ reasoningEffort }),
            })) : null)),
        data.failures.map(f => h('p', { key: f.id, className: 'dma-error', role: 'alert' }, `${f.name}: ${f.message}`)),
        error ? h('p', { className: 'dma-error', role: 'alert' }, error) : null)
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
          setData(v => ({ ...v, result: value.result, cached: value.cached, sourcePreview: value.sourcePreview }))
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
        if (!result?.text) return
        const trigger = event?.currentTarget ?? null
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
      const route = result ?? data?.source?.route
      const modelMeta = route?.model ? [result && t(data.cached ? 'tvCached' : 'tvGenerated'), route.provider, route.model, route.reasoningEffort].filter(Boolean).join(' · ') : ''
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
        onKeyDownCapture: e => {
          if (e.isComposing || e.keyCode === 229) return
          if (e.key === 'Escape') return
          if ((e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && e.key.toLowerCase() === 'c') {
            const sel = typeof window !== 'undefined' ? window.getSelection?.() : null
            const target = e.target
            const inEditable = target instanceof HTMLElement && (target.isContentEditable || Boolean(target.closest('input, textarea, select')))
            if (!inEditable && (!sel || sel.isCollapsed) && result?.text && !busy) {
              e.preventDefault()
              e.stopPropagation()
              void copy()
            }
            return
          }
          if (!e.metaKey && !e.ctrlKey && !e.altKey && e.key.length === 1) {
            const target = e.target
            const inEditable = target instanceof HTMLElement && (target.isContentEditable || Boolean(target.closest('input, textarea, select')))
            if (!inEditable) e.stopPropagation()
          }
        },
        footer,
      },
      h('div', { className: 'dma-toolbar' },
        status ? h('span', { className: `dma-status${waiting || saving ? ' is-busy' : ''}`, role: 'status', 'aria-live': 'polite' },
          waiting || saving ? (StateDot ? h(StateDot, { state: 'ongoing' }) : h('span', { className: 'dma-status-dot', 'aria-hidden': true })) : null, status)
          : modelMeta ? h('span', { className: 'dma-model-meta', title: modelMeta }, modelMeta) : null,
        h('div', { className: 'dma-toolbar-actions' },
          result ? h(Button, {
            variant: 'ghost',
            size: 'sm',
            icon: h(copied ? IconCheckOutlineRegular : IconCopyOutlineRegular, { size: 14 }),
            disabled: busy,
            onClick: copy,
          }, t(copied ? 'copied' : 'copy')) : null,
          h(Button, {
            variant: 'ghost',
            size: 'sm',
            className: showSettings ? 'dma-toggle-active' : undefined,
            icon: h(IconSlidersTwoOutlineRegular, { size: 14 }),
            disabled: busy,
            'aria-expanded': showSettings,
            'aria-controls': 'dma-model-settings',
            onClick: () => setShowSettings(v => !v),
          }, t(showSettings ? 'hideSettings' : 'settings')))),
      h('div', { id: 'dma-model-settings', hidden: !showSettings },
        showSettings ? h(Settings, { onSaving: setSaving, onSaved: () => { setShowSettings(false); void load() } }) : null),
      h('section', { className: 'dma-output', 'aria-label': t('result') },
        error ? h('p', { className: 'dma-error', role: 'alert' }, error) : null,
        displayText ? h(Markdown, { text: displayText })
          : waiting ? h('div', { className: 'dma-skeleton', 'aria-hidden': true }, h('span'), h('span'), h('span')) : null,
        data ? h('div', { className: 'dma-source-details' },
          h(DisclosureRow, {
            icon: h(IconChevronDownOutlineRegular, { size: 14 }),
            title: t('source'),
            open: sourceOpen,
            expandable: true,
            expandOnRowClick: true,
            previewChevron: true,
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
      const label = `${t('action')} · ${t('actionHint')}`
      return h(React.Fragment, null,
        h(Tooltip, { label, side: 'top', portal: true },
          h(Button, {
            variant: 'ghost',
            size: 'sm',
            className: 'dma-entry',
            icon: h(IconSparkleRegular, { size: 16 }),
            'aria-label': label,
            onClick: () => setOpen(true),
          })),
        open ? h(Dialog, { key: `${props.sessionId}/${props.messageId}`, sessionId: props.sessionId, messageId: props.messageId, onClose: () => setOpen(false) }) : null)
    }
    function MessageActionsToolRow({ phase, block, inspect, useDisclosure }) {
      useLocale()
      const { expanded, toggle } = useDisclosure()
      const [technicalOpen, setTechnicalOpen] = React.useState(false)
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
      const status = state === 'ok' ? '' : ct(state === 'error' ? 'row.failed' : `row.${state}`)
      const operation = action === 'generate' ? t(args.force ? 'tvRegenerate' : 'actionHint')
        : action === 'inspect' ? t('tvInspectReply')
          : action === 'get_settings' ? t('tvGetSettings')
            : action === 'save_settings' ? t('tvSaveSettings') : ''
      const result = payload?.result
      const route = result ?? payload?.source?.route ?? payload?.settings ?? args
      const modelLabel = route.model === '' ? t('followOriginal')
        : typeof route.model === 'string' ? [route.provider, route.model, route.reasoningEffort].filter(Boolean).join(' · ') : ''
      const source = payload?.sourcePreview ?? payload?.source?.message
      const preview = typeof source === 'string' ? source.trim().replace(/\s+/g, ' ').replace(/^(.{100}).+$/u, '$1…') : ''
      const cached = action === 'inspect' && state === 'ok'
        ? t(result ? 'tvCached' : 'tvNoResult')
        : typeof payload?.cached === 'boolean' ? t(payload.cached ? 'tvCached' : 'tvGenerated') : ''
      const summary = [state === 'stopped' || state === 'error' ? status : '', operation, cached, preview, modelLabel].filter(Boolean).join(' · ')
      const expandable = state !== 'preparing' && Boolean(Object.keys(args).length || text)
      const open = expanded && expandable
      const inputText = open && technicalOpen && Object.keys(args).length ? JSON.stringify(args, null, 2) : ''
      const outputText = open && technicalOpen && payload !== null ? JSON.stringify(payload, null, 2) : text
      return h('div', { className: 'dma-tv', 'data-inspect-scope': '', 'data-tool': 'message_actions', 'data-state': state },
        status && status !== summary ? h('span', {
          style: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' },
        }, status) : null,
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
            h('span', { className: `dma-tv-summary${state === 'error' ? ' is-err' : state === 'stopped' ? ' is-stop' : ''}`, title: summary },
              h(TextShimmer, null, summary))),
        },
        open ? h('div', { className: 'dma-tv-body' },
          preview ? h('p', { className: 'dma-note' }, `${t('tvOriginal')}: ${preview}`) : null,
          cached || modelLabel ? h('p', { className: 'dma-note' }, [cached, modelLabel].filter(Boolean).join(' · ')) : null,
          typeof result?.text === 'string' ? h(Markdown, { text: result.text }) : null,
          h(DisclosureRow, {
            icon: h(IconChevronDownOutlineRegular, { size: 14 }),
            title: t('tvDetails'),
            open: technicalOpen,
            expandable: true,
            expandOnRowClick: true,
            previewChevron: true,
            keepContentWhenOpen: true,
            onToggle: () => setTechnicalOpen(current => !current),
          },
            technicalOpen ? h('div', { className: 'dma-tv-io' },
              inputText ? h('div', { className: 'dma-tv-io-sec' },
                h('span', { className: 'dma-tv-io-label' }, t('tvInput')),
                h('span', { className: 'dma-tv-io-text' }, inputText)) : null,
              inputText && outputText ? h('span', { className: 'dma-tv-io-div', 'aria-hidden': true }) : null,
              outputText ? h('div', { className: 'dma-tv-io-sec' },
                h('span', { className: 'dma-tv-io-label' }, t('tvOutput')),
                h('span', { className: 'dma-tv-io-text', 'data-error': state === 'error' || undefined }, outputText)) : null) : null),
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
