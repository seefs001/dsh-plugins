window.__ModuleLoader__.load({
  id: 'dsh-side-chat',
  factory(require) {
    const React = require('react')
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const { Modal } = prim
    const h = React.createElement
    async function copyToClipboard(text) {
      if (typeof prim.writeClipboard === 'function') {
        try { return (await prim.writeClipboard(text)) !== false } catch {}
      }
      if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(text)
          return true
        } catch {}
      }
      if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false
      const active = document.activeElement
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.left = '-9999px'
      try {
        document.body.appendChild(area)
        area.select()
        return Boolean(document.execCommand('copy'))
      } catch {
        return false
      } finally {
        area.remove()
        if (typeof HTMLElement !== 'undefined' && active instanceof HTMLElement) active.focus({ preventScroll: true })
      }
    }
    const NS = 'sideChat'
    const BTW_PATH = '/side-chat/btw'

    let mdLabelsCache = { key: '', value: null }
    const markdownLabels = t => {
      const key = `${t('mdCopyCode')}|${t('mdFootnotes')}`
      if (mdLabelsCache.key !== key) {
        mdLabelsCache = {
          key,
          value: {
            code: {
              copyLabel: t('mdCopyCode'),
              copiedLabel: t('mdCopiedCode'),
              toolbarLabels: { codeLabel: t('mdCodeLabel'), wrapLabel: t('mdWrap'), unwrapLabel: t('mdUnwrap') },
            },
            footnotes: t('mdFootnotes'),
          },
        }
      }
      return mdLabelsCache.value
    }

    const EN = {
      mdCopyCode: 'Copy code', mdCopiedCode: 'Copied', mdCodeLabel: 'Code', mdWrap: 'Wrap lines', mdUnwrap: 'Unwrap lines', mdFootnotes: 'Footnotes',
      busyDraft: 'The main draft is busy. Try again once it is editable.',
      removeQuote: 'Remove selection',
      btwLabel: '/btw', btwTitle: 'Quick /btw', btwDesc: 'Ask without interrupting this conversation',
      btwAsk: 'Quick /btw', btwPlaceholder: 'Ask a quick side question…',
      btwIntro: 'Ask a quick side question without interrupting, saving to this conversation, or running tools.',
      btwSend: 'Ask', btwStop: 'Stop', btwClear: 'Clear', btwClose: 'Close /btw',
      btwSync: 'Sync & clear', btwSyncPending: 'Next question clears {n} turns',
      btwLongQuestion: 'Shorten the question to 32,000 characters or fewer.',
      btwLongQuote: 'Select at most 16,000 characters.',
      btwLongBody: 'Shorten the question or selection (128 KiB limit).',
      btwFull: 'Reached 24 turns. Clear /btw before asking again.',
      btwIncomplete: 'The reply was interrupted. Try again.',
      btwRecover: 'Swap with unsent draft',
      btwSyncTip: 'Sync latest main chat on next question (clears current /btw turns)',
      btwSyncPendingTip: 'Next question will clear current /btw turns and sync latest main chat. Click to cancel.',
      btwCancel: 'Cancel',
      btwClearTitle: 'Clear /btw history?',
      btwClearDesc: 'This permanently deletes {n} /btw turns from memory. This cannot be undone.',
      btwClearDescOne: 'This permanently deletes 1 /btw turn from memory. This cannot be undone.',
      btwClearConfirm: 'Clear history',
      btwSyncTitle: 'Sync latest main chat?',
      btwSyncDesc: 'Your next /btw question will reset and permanently clear the existing {n} /btw turns before syncing the latest main chat.',
      btwSyncDescOne: 'Your next /btw question will reset and permanently clear the existing 1 /btw turn before syncing the latest main chat.',
      btwSyncConfirm: 'Sync on next question',
      btwMainUpdated: 'Main chat updated', btwThinking: 'Reasoning', btwStreaming: 'Thinking…',
      btwCopy: 'Copy', btwCopied: 'Copied', btwInsertDraft: 'Quote to draft',
      btwInserted: 'Inserted into main draft.',
      btwToolBlocked: 'Tools are disabled in /btw. Use /side or the main conversation if you need actions.',
      btwTruncated: 'This answer hit the output token limit and is incomplete.',
      btwCacheHit: '{pct}% cached',
      btwCacheDetail: '{read} cached · {fresh} new · {out} out',
      btwTokensOnly: '{fresh} in · {out} out',
    }
    const ZH = {
      mdCopyCode: '复制代码', mdCopiedCode: '已复制', mdCodeLabel: '代码', mdWrap: '自动换行', mdUnwrap: '取消换行', mdFootnotes: '脚注',
      busyDraft: '主聊草稿暂不可编辑，请稍后再试。',
      removeQuote: '移除选区',
      btwLabel: '/btw', btwTitle: '临时插问 /btw', btwDesc: '不打断主聊的轻量只读追问',
      btwAsk: '插问 /btw', btwPlaceholder: '问一个临时小问题…',
      btwIntro: '复用当前主聊前缀缓存快速追问，不写入主聊记录，也不调用工具。',
      btwSend: '提问', btwStop: '停止', btwClear: '清空', btwClose: '关闭 /btw',
      btwSync: '同步并清空', btwSyncPending: '下轮清空 {n} 轮',
      btwLongQuestion: '请将问题缩短至 32000 字以内。',
      btwLongQuote: '请重新选择 16000 字以内的引用。',
      btwLongBody: '问题和引用合计超过 128 KiB，请缩短后再试。',
      btwFull: '已达 24 轮，请先清空插问记录再提问。',
      btwIncomplete: '回复中断，请重试。',
      btwRecover: '与未发送的草稿交换',
      btwSyncTip: '下一问将清空当前 /btw 历史并同步最新主聊上下文',
      btwSyncPendingTip: '下一问将清空当前 /btw 历史并同步最新主聊。点击取消。',
      btwCancel: '取消',
      btwClearTitle: '清空 /btw 历史？',
      btwClearDesc: '将从内存中永久删除当前 {n} 轮 /btw 对话，删除后不可撤销。',
      btwClearDescOne: '将从内存中永久删除当前 1 轮 /btw 对话，删除后不可撤销。',
      btwClearConfirm: '确认清空',
      btwSyncTitle: '同步最新主聊？',
      btwSyncDesc: '下一问前会重置并永久清空现有的 {n} 轮 /btw 历史，再同步最新主聊上下文。',
      btwSyncDescOne: '下一问前会重置并永久清空现有的 1 轮 /btw 历史，再同步最新主聊上下文。',
      btwSyncConfirm: '下轮同步',
      btwMainUpdated: '主聊已更新', btwThinking: '思考过程', btwStreaming: '正在思考…',
      btwCopy: '复制', btwCopied: '已复制', btwInsertDraft: '引用到主聊草稿',
      btwInserted: '已插入主聊草稿。',
      btwToolBlocked: '临时插问禁用工具，如需执行操作请改用 /side 侧聊或回到主聊。',
      btwTruncated: '本次回答达到输出长度上限，内容可能不完整。',
      btwCacheHit: '缓存命中 {pct}%',
      btwCacheDetail: '命中 {read} · 新增 {fresh} · 输出 {out}',
      btwTokensOnly: '输入 {fresh} · 输出 {out}',
    }

    const svg = (size, children, extra) => h('svg', {
      width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
      stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
      'aria-hidden': true, ...extra,
    }, children)
    const BtwIcon = ({ size = 14, className }) => svg(size, [
      h('path', { key: 'bolt', d: 'M9 1.75L3.75 8.75h4L7 14.25l5.25-7h-4z' }),
    ], { className })
    const Glyph = ({ Comp, fallback, size = 14, className }) => (Comp
      ? h(Comp, { size, className, 'aria-hidden': true })
      : h('span', { className, 'aria-hidden': true }, fallback))
    const CloseIcon = () => h(Glyph, { Comp: prim.IconCloseOutlineRegular, fallback: '×', size: 14 })
    const MentionIcon = () => h(Glyph, { Comp: prim.IconRightUpOutlineRegular, fallback: '↗', size: 14 })
    const CopyIcon = () => h(Glyph, { Comp: prim.IconCopyOutlineRegular, fallback: '⧉', size: 13 })
    const CheckIcon = () => h(Glyph, { Comp: prim.IconCheckOutlineRegular, fallback: '✓', size: 13 })
    const SyncIcon = () => h(Glyph, { Comp: prim.IconRefreshOutlineRegular, fallback: '↻', size: 13 })
    const TrashIcon = () => h(Glyph, { Comp: prim.IconTrashOutlineRegular, fallback: '⌫', size: 14 })
    const SendIcon = () => h(Glyph, { Comp: prim.IconSendOutlineRegular, fallback: '↵', size: 13 })
    const StopIcon = () => h(Glyph, { Comp: prim.IconPauseOutlineRegular, fallback: '■', size: 13 })
    const ThinkIcon = () => h(Glyph, { Comp: prim.IconThinkOutlineRegular, fallback: '·', size: 14 })

    const withTip = (label, el, side = 'top') => (
      prim.Tooltip && label && React.isValidElement(el)
        ? h(prim.Tooltip, { label, side, portal: true }, el)
        : el
    )
    const actionBtn = ({ variant = 'ghost', size = 'sm', icon, className, tip, side, ...rest }, ...children) => {
      const ButtonComp = prim.Button
      const buttonEl = ButtonComp
        ? h(ButtonComp, {
          variant,
          size,
          icon,
          className,
          title: !prim.Tooltip && tip ? tip : undefined,
          ...rest,
        }, ...children)
        : h('button', {
          type: rest.type ?? 'button',
          className: ['sc-btn', className].filter(Boolean).join(' '),
          title: tip,
          ...rest,
        }, icon, ...children)
      return tip ? withTip(tip, buttonEl, side) : buttonEl
    }
    const iconBtn = ({ label, icon, className, side, ...rest }) => actionBtn({
      variant: 'ghost',
      size: 'sm',
      icon,
      className: ['sc-icon-btn', className].filter(Boolean).join(' '),
      'aria-label': label,
      tip: label,
      side,
      ...rest,
    })

    const formatCount = n => {
      if (!Number.isFinite(n)) return '0'
      if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}m`
      if (n >= 1000) return `${(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k`
      return String(Math.round(n))
    }

    function renderMarkdown(source, streaming, t) {
      const text = String(source ?? '')
      const MarkdownText = prim.MarkdownText
      if (MarkdownText) {
        return h('div', { className: 'sc-btw-md' }, h(MarkdownText, { text, streaming, variant: 'compact', labels: markdownLabels(t) }))
      }
      return h('div', { className: 'sc-btw-md sc-btw-md-fallback' }, text)
    }

    function ReasoningBlock({ title, text, streaming = false, hasReply = false }) {
      const [manual, setManual] = React.useState(null)
      const open = manual ?? (streaming && !hasReply)
      const toggle = React.useCallback(() => {
        setManual(prev => !(prev ?? (streaming && !hasReply)))
      }, [streaming, hasReply])
      const DisclosureRow = prim.DisclosureRow
      if (DisclosureRow) {
        return h(DisclosureRow, {
          className: 'sc-btw-reason',
          icon: h(ThinkIcon),
          title,
          open,
          running: streaming && !hasReply,
          expandable: true,
          expandOnRowClick: true,
          onToggle: toggle,
        }, h('div', { className: 'sc-btw-reason-body' }, text))
      }
      return h('div', { className: 'sc-btw-reason' },
        h('button', { type: 'button', className: 'sc-btw-reason-toggle', 'aria-expanded': open, onClick: toggle }, title),
        open && h('div', { className: 'sc-btw-reason-body' }, text))
    }

    const EMPTY_BTW = Object.freeze({
      open: false,
      loaded: false,
      streaming: false,
      syncNext: false,
      draft: '',
      quote: '',
      turns: [],
      streamText: '',
      streamReasoning: '',
      streamQuestion: '',
      streamQuote: '',
      route: null,
      mainAdvanced: false,
      error: '',
      notice: '',
      focusToken: 0,
    })

    function createBtwStore(t) {
      const states = new Map()
      const listeners = new Map()
      const aborters = new Map()

      const get = id => states.get(id) ?? EMPTY_BTW
      const emit = id => {
        const set = listeners.get(id)
        if (!set) return
        for (const fn of set) fn()
      }
      const patch = (id, update) => {
        const prev = get(id)
        const next = typeof update === 'function' ? update(prev) : { ...prev, ...update }
        if (next === prev) return prev
        states.set(id, next)
        emit(id)
        return next
      }
      const subscribe = (id, listener) => {
        let set = listeners.get(id)
        if (!set) {
          set = new Set()
          listeners.set(id, set)
        }
        set.add(listener)
        return () => {
          set.delete(listener)
          if (set.size === 0) listeners.delete(id)
        }
      }

      async function hydrate(id) {
        if (typeof fetch !== 'function' || !id || get(id).streaming) return
        const before = get(id).turns
        try {
          const res = await fetch(`${BTW_PATH}?sessionId=${encodeURIComponent(id)}`, {
            headers: { accept: 'application/json' },
            cache: 'no-store',
          })
          if (!res.ok) {
            patch(id, { loaded: true })
            return
          }
          const data = await res.json()
          if (get(id).streaming || get(id).turns !== before) return
          const thread = data?.thread
          patch(id, prev => ({
            ...prev,
            loaded: true,
            turns: thread?.turns ?? prev.turns,
            route: thread?.route ?? prev.route,
            mainAdvanced: Boolean(thread?.mainAdvanced),
          }))
        } catch {
          patch(id, { loaded: true })
        }
      }

      function open(id, opts = {}) {
        if (!id) return
        const prev = get(id)
        patch(id, {
          open: true,
          error: '',
          notice: '',
          ...(opts.quote !== undefined ? { quote: opts.quote } : {}),
          ...(opts.draft !== undefined ? { draft: opts.draft } : {}),
          focusToken: prev.focusToken + 1,
        })
        if (!prev.loaded || prev.turns.length > 0) void hydrate(id)
      }

      function close(id) {
        patch(id, { open: false, error: '', notice: '' })
      }

      function toggle(id) {
        if (get(id).open) close(id)
        else open(id)
      }

      function stop(id) {
        const controller = aborters.get(id)
        if (controller) {
          aborters.delete(id)
          controller.abort()
        }
      }

      async function reset(id) {
        stop(id)
        patch(id, prev => ({
          ...prev,
          streaming: false,
          syncNext: false,
          turns: [],
          streamText: '',
          streamReasoning: '',
          streamQuestion: '',
          streamQuote: '',
          mainAdvanced: false,
          error: '',
          notice: '',
        }))
        if (typeof fetch !== 'function') return
        try {
          await fetch(BTW_PATH, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ action: 'reset', sessionId: id }),
          })
        } catch {}
      }

      async function send(id) {
        const current = get(id)
        const question = current.draft.trim()
        if (!question || current.streaming) return
        const quote = current.quote.trim()
        const syncLatest = current.syncNext
        const body = JSON.stringify({ action: 'ask', sessionId: id, question, quote, syncLatest })
        if (question.length > 32_000) return patch(id, { error: t('btwLongQuestion') })
        if (quote.length > 16_000) return patch(id, { error: t('btwLongQuote') })
        if (!syncLatest && current.turns.length >= 24) return patch(id, { error: t('btwFull') })
        if (new TextEncoder().encode(body).length > 128 * 1024) return patch(id, { error: t('btwLongBody') })
        const controller = new AbortController()
        aborters.set(id, controller)
        patch(id, {
          streaming: true,
          syncNext: false,
          draft: '',
          quote: '',
          streamText: '',
          streamReasoning: '',
          streamQuestion: question,
          streamQuote: quote,
          error: '',
          notice: '',
        })

        let finished = false
        let bufferedText = ''
        let bufferedReasoning = ''
        let rafId = 0
        const flushStream = () => {
          rafId = 0
          if (!bufferedText && !bufferedReasoning) return
          const dt = bufferedText
          const dr = bufferedReasoning
          bufferedText = ''
          bufferedReasoning = ''
          patch(id, prev => ({
            ...prev,
            streamText: prev.streamText + dt,
            streamReasoning: prev.streamReasoning + dr,
          }))
        }
        const scheduleFlush = () => {
          if (rafId) return
          if (typeof requestAnimationFrame === 'function') rafId = requestAnimationFrame(flushStream)
          else flushStream()
        }

        try {
          const res = await fetch(BTW_PATH, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/x-ndjson' },
            body,
            signal: controller.signal,
          })
          if (!res.ok) {
            let msg = `HTTP ${res.status}`
            try {
              const err = await res.json()
              if (err?.message) msg = err.message
            } catch {}
            throw new Error(msg)
          }
          if (!res.body) throw new Error('Streaming response unavailable')
          const reader = res.body.getReader()
          const decoder = new TextDecoder()
          let carry = ''
          const handleLine = line => {
            if (finished || controller.signal.aborted) return
            if (!line.trim()) return
            const ev = JSON.parse(line)
            if (ev.type === 'meta') {
              patch(id, {
                route: ev.route ?? null,
                mainAdvanced: Boolean(ev.mainAdvanced),
              })
            } else if (ev.type === 'delta') {
              bufferedText += ev.text ?? ''
              scheduleFlush()
            } else if (ev.type === 'reasoning') {
              bufferedReasoning += ev.text ?? ''
              scheduleFlush()
            } else if (ev.type === 'done') {
              if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId)
              rafId = 0
              bufferedText = ''
              bufferedReasoning = ''
              finished = true
              patch(id, prev => ({
                ...prev,
                streaming: false,
                turns: ev.thread?.turns ?? (ev.turn ? [...prev.turns, ev.turn] : prev.turns),
                route: ev.thread?.route ?? prev.route,
                mainAdvanced: Boolean(ev.thread?.mainAdvanced),
                streamText: '',
                streamReasoning: '',
                streamQuestion: '',
                streamQuote: '',
              }))
            } else if (ev.type === 'error') {
              throw new Error(ev.message || 'Request failed')
            }
          }
          while (true) {
            const { done, value } = await reader.read()
            if (done) break
            carry += decoder.decode(value, { stream: true })
            let newline = carry.indexOf('\n')
            while (newline >= 0) {
              const line = carry.slice(0, newline)
              carry = carry.slice(newline + 1)
              handleLine(line)
              newline = carry.indexOf('\n')
            }
          }
          carry += decoder.decode()
          if (carry.trim()) handleLine(carry)
          if (!finished) throw new Error(t('btwIncomplete'))
        } catch (error) {
          if (finished || !get(id).streaming) return
          if (rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId)
          const aborted = error?.name === 'AbortError' || controller.signal.aborted
          patch(id, prev => ({
            ...prev,
            streaming: false,
            streamText: '',
            streamReasoning: '',
            streamQuestion: '',
            streamQuote: '',
            ...(prev.draft || prev.quote
              ? { unsent: { draft: current.draft, quote: current.quote } }
              : { draft: current.draft, quote: current.quote }),
            error: aborted ? '' : (error?.message ?? String(error)),
          }))
        } finally {
          if (aborters.get(id) === controller) aborters.delete(id)
        }
      }

      function disposeAll() {
        for (const controller of aborters.values()) controller.abort()
        aborters.clear()
        states.clear()
        listeners.clear()
      }

      return { get, patch, subscribe, open, close, toggle, stop, reset, send, hydrate, disposeAll }
    }

    return {
      inject: ['slots', 'locale', 'sessions'],
      apply(ctx) {
        const translate = ctx.locale.bind(NS)
        const btw = createBtwStore(translate)
        ctx.effect(() => () => btw.disposeAll(), 'side-chat: btw store')
        ctx.effect(() => ctx.locale.register(NS, { en: EN, zh: ZH }), 'side-chat: locale')
        ctx.effect(() => {
          if (typeof document === 'undefined') return undefined
          const syncHidden = () => {
            if (document.hidden) document.documentElement?.setAttribute?.('data-sc-hidden', ''); else document.documentElement?.removeAttribute?.('data-sc-hidden')
          }
          syncHidden()
          document.addEventListener('visibilitychange', syncHidden)
          return () => {
            document.removeEventListener('visibilitychange', syncHidden)
            document.documentElement?.removeAttribute?.('data-sc-hidden')
          }
        }, 'side-chat: visibility')

        const canOpen = id => Boolean(id)
          && ctx.sessions.list.getSnapshot()?.byId?.[id]?.origin !== 'side'
          && !ctx.sessions.subagentAddress(id)

        function useBtw(sessionId) {
          return React.useSyncExternalStore(
            React.useCallback(listener => (sessionId ? btw.subscribe(sessionId, listener) : () => {}), [sessionId]),
            () => (sessionId ? btw.get(sessionId) : EMPTY_BTW),
          )
        }

        function Trigger({ sessionId, useSessions, t, compact }) {
          const btwState = useBtw(sessionId)
          const eligible = useSessions(s => Boolean(sessionId) && s.byId?.[sessionId]?.origin !== 'side' && !ctx.sessions.subagentAddress(sessionId))
          const anchorRef = React.useRef(null)
          const [dockNarrow, setDockNarrow] = React.useState(false)
          React.useEffect(() => {
            if (compact != null) return undefined
            const el = anchorRef.current
            if (!el || typeof ResizeObserver !== 'function') return undefined
            const dock = el.closest?.('[data-composer-dock]')
            const seat = el.closest?.('[data-composer-seat]')
            const target = dock?.parentElement || el.closest?.('[data-composer-card]') || el.parentElement
            if (!target) return undefined
            const update = () => {
              if (seat?.hasAttribute('data-composer-compact')) { setDockNarrow(true); return }
              setDockNarrow(target.clientWidth > 0 && target.clientWidth <= 760)
            }
            update()
            const ro = new ResizeObserver(update)
            ro.observe(target)
            const observer = seat && typeof MutationObserver === 'function' ? new MutationObserver(update) : null
            observer?.observe(seat, { attributes: true, attributeFilter: ['data-composer-compact'] })
            return () => { ro.disconnect(); observer?.disconnect() }
          }, [eligible, compact])
          if (!eligible) return null
          const btwCount = btwState.turns.length
          const triggerTip = `${t('btwTitle')} · ${t('btwDesc')}`
          return h('span', {
            ref: anchorRef,
            className: 'sc-anchor',
            'data-side-chat': '',
            'data-composer-auxiliary': '',
            'data-dock-narrow': (compact ?? dockNarrow) ? '' : undefined,
          },
          withTip(triggerTip, h('button', {
            type: 'button',
            className: 'sc-trigger',
            'data-active': btwState.open ? '' : undefined,
            'data-compact': (compact ?? dockNarrow) ? '' : undefined,
            title: prim.Tooltip ? undefined : triggerTip,
            'aria-label': t('btwTitle'),
            'aria-expanded': btwState.open,
            onClick: () => btw.toggle(sessionId),
          },
          h(BtwIcon, { size: 14 }),
          h('span', { className: 'sc-label' }, t('btwLabel')),
          btwCount > 0 && h('span', { className: 'sc-count' }, btwCount),
          btwState.streaming && h('span', { className: 'sc-dot', 'aria-hidden': true }))))
        }

        function BtwSelectionAction({ sessionId, readText, clearSelection, dismiss, useSessions, t }) {
          const useReadSessions = typeof useSessions === 'function' ? useSessions : () => true
          const eligible = useReadSessions(s => Boolean(sessionId) && s.byId?.[sessionId]?.origin !== 'side' && !ctx.sessions.subagentAddress(sessionId))
          if (!eligible) return null
          return h('button', {
            type: 'button',
            className: 'sc-selbtn',
            'aria-label': t('btwAsk'),
            onPointerDown: event => { event.preventDefault() },
            onClick: () => {
              const text = readText()
              if (text === null) { dismiss(); return }
              btw.open(sessionId, { quote: text })
              clearSelection()
              dismiss()
            },
          }, t('btwAsk'))
        }

        function formatTurnStat(turn, t) {
          const cache = turn.cache
          if (!cache) return null
          if (cache.hitRatio !== null && cache.cacheReadTokens > 0) {
            const pct = Math.round(cache.hitRatio * 100)
            return {
              badge: t('btwCacheHit').replace('{pct}', String(pct)),
              detail: t('btwCacheDetail')
                .replace('{read}', formatCount(cache.cacheReadTokens))
                .replace('{fresh}', formatCount(cache.inputTokens + cache.cacheWriteTokens))
                .replace('{out}', formatCount(cache.outputTokens)),
            }
          }
          return {
            badge: '',
            detail: t('btwTokensOnly')
              .replace('{fresh}', formatCount(cache.totalInputTokens))
              .replace('{out}', formatCount(cache.outputTokens)),
          }
        }

        function BtwDock({ sessionId, inputActions, t }) {
          const state = useBtw(sessionId)
          const inputRef = React.useRef(null)
          const bodyRef = React.useRef(null)
          const lastSessionRef = React.useRef(sessionId)
          const lastFocusedTokenRef = React.useRef(state.focusToken)
          const [copiedId, setCopiedId] = React.useState('')
          const [confirmAction, setConfirmAction] = React.useState(null)

          React.useEffect(() => {
            setConfirmAction(null)
          }, [sessionId])

          React.useEffect(() => {
            if (confirmAction && (!state.open || state.streaming || state.turns.length === 0)) {
              setConfirmAction(null)
            }
          }, [confirmAction, state.open, state.streaming, state.turns.length])

          React.useEffect(() => {
            if (Modal || !confirmAction) return undefined
            const onKey = event => {
              if (event.isComposing || event.keyCode === 229) return
              if (event.key === 'Escape') {
                event.preventDefault()
                event.stopPropagation()
                setConfirmAction(null)
              }
            }
            document.addEventListener('keydown', onKey, true)
            return () => document.removeEventListener('keydown', onKey, true)
          }, [confirmAction])

          React.useEffect(() => {
            if (lastSessionRef.current !== sessionId) {
              lastSessionRef.current = sessionId
              lastFocusedTokenRef.current = state.focusToken
              return undefined
            }
            if (!state.open || state.focusToken <= lastFocusedTokenRef.current) return undefined
            lastFocusedTokenRef.current = state.focusToken
            const frame = requestAnimationFrame(() => inputRef.current?.focus())
            return () => cancelAnimationFrame(frame)
          }, [sessionId, state.open, state.focusToken])

          React.useEffect(() => {
            if (!state.open) return
            const el = bodyRef.current
            if (el) el.scrollTop = el.scrollHeight
          }, [state.open, state.turns.length, state.streamText, state.streamReasoning])

          React.useEffect(() => {
            if (!copiedId) return undefined
            const timer = setTimeout(() => setCopiedId(''), 1800)
            return () => clearTimeout(timer)
          }, [copiedId])

          React.useEffect(() => {
            if (!state.notice) return undefined
            const timer = setTimeout(() => btw.patch(sessionId, { notice: '' }), 2200)
            return () => clearTimeout(timer)
          }, [sessionId, state.notice])

          React.useEffect(() => {
            const el = inputRef.current
            if (!state.open || !el) return
            el.style.height = 'auto'
            el.style.height = `${Math.min(el.scrollHeight, 110)}px`
          }, [state.open, state.draft])

          if (!state.open || !canOpen(sessionId)) return null

          const latestTurn = state.turns.at(-1)
          const latestStat = latestTurn ? formatTurnStat(latestTurn, t) : null

          const copyReply = async turn => {
            if (!turn?.reply) return
            if (await copyToClipboard(turn.reply)) setCopiedId(turn.id)
          }

          const quoteToMainDraft = turn => {
            if (!turn?.reply || !inputActions) return
            const snippet = turn.reply.trim().split('\n').map(line => `> ${line}`).join('\n')
            const span = inputActions.captureInsertion()
            const lead = span.end > 0 ? '\n\n' : ''
            const ok = inputActions.insertText(`${lead}${snippet}\n\n`, { ...span, start: span.end })
            btw.patch(sessionId, { notice: ok ? t('btwInserted') : t('busyDraft') })
          }


          const onSubmit = event => {
            event?.preventDefault()
            if (confirmAction) return
            void btw.send(sessionId)
          }

          const onKeyDown = event => {
            if (event.defaultPrevented || event.nativeEvent.isComposing || event.keyCode === 229) return
            if (event.key === 'Escape' && !state.streaming) {
              if (document.querySelector('[role="dialog"][aria-modal="true"], [data-menu-popup], [role="menu"]')) return
              event.preventDefault()
              event.stopPropagation()
              if (confirmAction) setConfirmAction(null)
              else btw.close(sessionId)
              return
            }
            if (event.key === 'Enter' && !event.shiftKey && !event.altKey) {
              event.preventDefault()
              if (confirmAction) return
              void btw.send(sessionId)
            }
          }

          const turnCount = state.turns.length
          const confirmMeta = confirmAction === 'clear'
            ? {
              title: t('btwClearTitle'),
              description: (turnCount === 1 ? t('btwClearDescOne') : t('btwClearDesc')).replace('{n}', String(turnCount)),
              confirmLabel: t('btwClearConfirm'),
              danger: true,
              onConfirm: () => {
                setConfirmAction(null)
                void btw.reset(sessionId)
              },
            }
            : confirmAction === 'sync'
              ? {
                title: t('btwSyncTitle'),
                description: (turnCount === 1 ? t('btwSyncDescOne') : t('btwSyncDesc')).replace('{n}', String(turnCount)),
                confirmLabel: t('btwSyncConfirm'),
                danger: true,
                onConfirm: () => {
                  setConfirmAction(null)
                  btw.patch(sessionId, { syncNext: true })
                },
              }
              : null
          const modalBtn = (props, label) => (prim.Button
            ? h(prim.Button, props, label)
            : h('button', { type: 'button', className: ['sc-btn', props.className].filter(Boolean).join(' '), disabled: props.disabled, onClick: props.onClick }, label))
          const confirmModal = confirmMeta && Modal
            ? h(Modal, {
              open: true,
              tone: 'warning',
              onClose: () => setConfirmAction(null),
              title: confirmMeta.title,
              closeLabel: t('btwCancel'),
              description: confirmMeta.description,
              footer: h(React.Fragment, null,
                modalBtn({ variant: 'outline', 'data-modal-autofocus': true, onClick: () => setConfirmAction(null) }, t('btwCancel')),
                modalBtn({
                  variant: 'primary',
                  className: confirmMeta.danger ? 'sc-danger-fill' : undefined,
                  disabled: state.streaming,
                  onClick: confirmMeta.onConfirm,
                }, confirmMeta.confirmLabel)),
            })
            : null

          return h(React.Fragment, null,
            h('section', { className: 'sc-btw', 'aria-label': t('btwTitle') },
              h('div', { className: 'sc-btw-head' },
                h('span', { className: 'sc-btw-title' },
                  h(BtwIcon, { size: 13 }),
                  h('span', null, t('btwTitle'))),
                h('div', { className: 'sc-btw-meta' },
                  state.route?.model && h('span', { className: 'sc-btw-pill', 'data-hide-narrow': '', title: `${state.route.provider}/${state.route.model}` }, state.route.model),
                  latestStat?.badge && h('span', { className: 'sc-btw-pill', 'data-tone': 'cached', title: latestStat.detail }, latestStat.badge),
                  state.mainAdvanced && !state.syncNext && h('span', { className: 'sc-btw-pill', 'data-tone': 'warn', 'data-hide-narrow': '', title: t('btwMainUpdated') }, t('btwMainUpdated'))),
                h('div', { className: 'sc-btw-actions' },
                  state.turns.length > 0 && state.mainAdvanced && !state.syncNext && actionBtn({
                    variant: 'ghost',
                    className: 'sc-btw-mini',
                    icon: h(SyncIcon),
                    disabled: state.streaming,
                    tip: t('btwSyncTip'),
                    'aria-label': t('btwSync'),
                    onClick: () => setConfirmAction('sync'),
                  }, h('span', { className: 'sc-btw-btn-label' }, t('btwSync'))),
                  state.turns.length > 0 && iconBtn({
                    label: t('btwClear'),
                    icon: h(TrashIcon),
                    'data-danger': '',
                    disabled: state.streaming,
                    onClick: () => {
                      if (state.turns.length > 0) setConfirmAction('clear')
                      else void btw.reset(sessionId)
                    },
                  }),
                  iconBtn({
                    label: t('btwClose'),
                    icon: h(CloseIcon),
                    onClick: () => btw.close(sessionId),
                  }))),
              h('div', { className: 'sc-btw-body', ref: bodyRef },
                state.turns.length === 0 && !state.streaming && h('p', { className: 'sc-btw-empty' }, t('btwIntro')),
                state.turns.map(turn => {
                  const stat = formatTurnStat(turn, t)
                  return h('div', { key: turn.id, className: 'sc-btw-turn' },
                    h('div', { className: 'sc-btw-q' },
                      turn.quote && h('div', { className: 'sc-btw-q-quote' }, turn.quote),
                      turn.question),
                    h('div', { className: 'sc-btw-a' },
                      turn.reasoning && h(ReasoningBlock, { title: t('btwThinking'), text: turn.reasoning }),
                      turn.reply && renderMarkdown(turn.reply, false, t),
                      turn.truncated && h('div', { className: 'sc-btw-blocked' },
                        h('span', null, t('btwTruncated'))),
                      turn.toolBlocked && h('div', { className: 'sc-btw-blocked' },
                        h('span', null, t('btwToolBlocked'))),
                      h('div', { className: 'sc-btw-foot' },
                        h('span', { className: 'sc-btw-stat' }, stat ? (stat.badge ? `${stat.badge} · ${stat.detail}` : stat.detail) : ''),
                        turn.reply && h('span', { className: 'sc-btw-turn-actions' },
                          actionBtn({
                            variant: 'ghost',
                            className: 'sc-btw-mini',
                            icon: copiedId === turn.id ? h(CheckIcon) : h(CopyIcon),
                            tip: t(copiedId === turn.id ? 'btwCopied' : 'btwCopy'),
                            onClick: () => void copyReply(turn),
                          }, h('span', null, t(copiedId === turn.id ? 'btwCopied' : 'btwCopy'))),
                          inputActions && actionBtn({
                            variant: 'ghost',
                            className: 'sc-btw-mini',
                            icon: h(MentionIcon),
                            tip: t('btwInsertDraft'),
                            onClick: () => quoteToMainDraft(turn),
                          }, h('span', null, t('btwInsertDraft')))))))
                }),
                state.streaming && h('div', { className: 'sc-btw-turn' },
                  h('div', { className: 'sc-btw-q' },
                    state.streamQuote && h('div', { className: 'sc-btw-q-quote' }, state.streamQuote),
                    state.streamQuestion),
                  h('div', { className: 'sc-btw-a' },
                    state.streamReasoning && h(ReasoningBlock, {
                      title: t('btwThinking'),
                      text: state.streamReasoning,
                      streaming: true,
                      hasReply: Boolean(state.streamText),
                    }),
                    state.streamText
                      ? renderMarkdown(state.streamText, true, t)
                      : h('span', { className: 'sc-btw-empty' }, t('btwStreaming'))))),
              confirmMeta && !Modal && h('div', { className: 'sc-btw-confirm', role: 'dialog', 'aria-label': confirmMeta.title },
                h('span', { className: 'sc-btw-confirm-text' }, confirmMeta.description),
                h('div', { className: 'sc-btw-confirm-actions' },
                  actionBtn({ variant: 'outline', className: 'sc-btw-mini', onClick: () => setConfirmAction(null) }, t('btwCancel')),
                  actionBtn({
                    variant: 'primary',
                    className: ['sc-btw-mini', confirmMeta.danger && 'sc-danger-fill'].filter(Boolean).join(' '),
                    disabled: state.streaming,
                    onClick: confirmMeta.onConfirm,
                  }, confirmMeta.confirmLabel))),
              state.syncNext && h('div', { className: 'sc-btw-confirm' },
                h('span', { className: 'sc-btw-confirm-text', role: 'status' }, t('btwSyncPending').replace('{n}', String(turnCount))),
                actionBtn({ variant: 'outline', tip: t('btwSyncPendingTip'), onClick: () => btw.patch(sessionId, { syncNext: false }) }, t('btwCancel'))),
              state.notice && h('div', { className: 'sc-notice', 'data-tone': 'info', role: 'status' }, h('span', null, state.notice)),
              state.error && h('div', { className: 'sc-btw-err', role: 'alert' }, state.error),
              state.unsent && !state.streaming && actionBtn({
                onClick: () => btw.patch(sessionId, {
                  ...state.unsent,
                  unsent: state.draft || state.quote ? { draft: state.draft, quote: state.quote } : null,
                }),
              }, t('btwRecover')),
              h('form', { className: 'sc-btw-form', onSubmit },
                state.quote && h('div', { className: 'sc-quote sc-btw-quote' },
                  h('blockquote', { className: 'sc-quote-text' }, state.quote),
                  iconBtn({
                    label: t('removeQuote'),
                    icon: h(CloseIcon),
                    disabled: state.streaming,
                    onClick: () => btw.patch(sessionId, { quote: '' }),
                  })),
                h('div', { className: 'sc-btw-row' },
                  h('textarea', {
                    ref: inputRef,
                    className: 'sc-btw-input',
                    rows: 1,
                    'aria-label': t('btwTitle'),
                    placeholder: t('btwPlaceholder'),
                    value: state.draft,
                    disabled: state.streaming,
                    onKeyDown,
                    onChange: event => btw.patch(sessionId, { draft: event.target.value }),
                  }),
                  state.streaming
                    ? actionBtn({
                      variant: 'outline',
                      className: 'sc-btn-danger',
                      icon: h(StopIcon),
                      onClick: () => btw.stop(sessionId),
                    }, t('btwStop'))
                    : actionBtn({
                      type: 'submit',
                      variant: 'primary',
                      icon: h(SendIcon),
                      disabled: !state.draft.trim(),
                    }, t('btwSend'))))),
            confirmModal)
        }

        ctx.inject(['commandUi'], scope => {
          scope.effect(() => {
            const spec = {
              label: () => translate('btwTitle'),
              description: () => translate('btwDesc'),
              available: session => canOpen(session.sessionId),
              ui: { kind: 'action', run: session => btw.open(session.sessionId) },
            }
            try {
              return scope.commandUi.register({ name: 'btw', ...spec })
            } catch (error) {
              if (!String(error?.message ?? error).includes('duplicate contribution')) throw error
              return scope.commandUi.register({ name: 'side-btw', ...spec })
            }
          })
        })
        ctx.effect(() => {
          if (typeof window === 'undefined') return undefined
          const bus = {
            canBtw: sessionId => canOpen(sessionId),
            btw: (sessionId, quote) => btw.open(sessionId, quote ? { quote } : {}),
          }
          window.__DSH_SIDE_CHAT__ = bus
          return () => { if (window.__DSH_SIDE_CHAT__ === bus) delete window.__DSH_SIDE_CHAT__ }
        }, 'side-chat: btw bus')
        ctx.slots.inject('conversation.chat.selection-actions', () => ctx.slots.register({ name: 'conversation.chat.selection-actions', id: 'side-chat-btw', order: 20, locale: NS }, BtwSelectionAction))
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({ name: 'conversation.composer.dock', id: 'side-chat', order: 10, locale: NS }, Trigger))
        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({ name: 'conversation.input.dock', id: 'btw', order: 5, locale: NS }, BtwDock))
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.sc-anchor{flex:none;display:inline-flex;align-items:center;gap:2px;max-width:100%;overflow:hidden;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px))}
.sc-trigger{flex:none;box-sizing:border-box;display:inline-flex;align-items:center;gap:5px;min-width:0;max-width:100%;min-height:22px;overflow:hidden;margin:0;padding:1px 7px;border:0;border-radius:var(--dsw-radius-sm,8px);
  background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-variant-numeric:tabular-nums;line-height:inherit;white-space:nowrap;cursor:pointer}
.sc-trigger svg{flex:none;width:14px;height:14px}
.sc-trigger[data-compact]{padding:1px 5px}
.sc-trigger[data-compact] .sc-label,.sc-anchor[data-dock-narrow] .sc-label{display:none}
.sc-anchor[data-dock-narrow] .sc-trigger{gap:4px;padding:1px 5px}
.sc-anchor[data-dock-narrow] .sc-trigger[data-compact]{padding:1px 5px}
.sc-trigger[data-active]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
@media (hover:hover){.sc-trigger:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}}
.sc-trigger:focus-visible,.sc-btw :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.sc-selbtn{padding:5px 10px;border:0;border-inline-start:.5px solid var(--dsw-alias-border-l3);border-radius:0;background:transparent;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);white-space:nowrap;cursor:pointer}
.sc-selbtn:focus-visible{background:var(--dsw-alias-button-floating-hover)}
@media (hover:hover){.sc-selbtn:hover{background:var(--dsw-alias-button-floating-hover)}}
.sc-count{flex:none;min-width:16px;padding:0 4px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;text-align:center}
.sc-dot{flex:none;width:6px;height:6px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-state-business-primary);animation:sc-pulse 1.4s ease-in-out infinite}
:root[data-sc-hidden] .sc-dot{animation-play-state:paused}
@media (prefers-reduced-motion:reduce){.sc-dot{animation:none}}
@keyframes sc-pulse{0%,100%{opacity:1}50%{opacity:.35}}
.sc-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:28px;padding:0 10px;border:0;border-radius:var(--dsw-radius-sm,8px);
  background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:18px;white-space:nowrap;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
.sc-btn-danger.sc-btn-danger{box-shadow:inset 0 0 0 .5px var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}
.sc-danger-fill.sc-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:var(--dsw-alias-state-error-primary);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color);background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-on-color)}
.sc-icon-btn.sc-icon-btn{flex:none;width:26px;height:26px;padding:0;color:var(--dsw-alias-label-tertiary)}
@media (hover:hover){
  .sc-icon-btn.sc-icon-btn[data-danger]:hover:not(:disabled){color:var(--dsw-alias-state-error-primary)}
  .sc-danger-fill.sc-danger-fill:hover:not(:disabled){background:var(--dsw-alias-state-error-primary);opacity:.9}
}
@media (pointer:coarse){.sc-icon-btn.sc-icon-btn{width:36px;height:36px}.sc-btn{min-height:36px}.sc-trigger{min-height:36px}}
.sc-notice{flex:none;display:flex;align-items:center;gap:8px;padding:6px 12px;
  background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.sc-notice[data-tone=info]{background:var(--dsw-alias-state-success-tertiary);color:var(--dsw-alias-label-primary)}
.sc-notice[data-tone=error]{background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary)}
.sc-notice>span{flex:1;min-width:0;overflow-wrap:anywhere}
.sc-quote{position:relative;display:flex;align-items:flex-start;gap:6px;margin:10px 10px 0;padding:7px 8px 7px 12px;
  border-radius:var(--dsw-radius-sm,8px);background:color-mix(in srgb,var(--dsw-alias-label-primary) 5%,transparent);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.sc-quote::before{content:'';position:absolute;left:4px;top:7px;bottom:7px;width:2.5px;border-radius:2px;background:var(--dsw-alias-brand-primary);opacity:.75}
.sc-quote-text{flex:1;min-width:0;max-height:7.5em;overflow:auto;overscroll-behavior:contain;white-space:pre-wrap;overflow-wrap:anywhere}

.sc-btw{container-type:inline-size;box-sizing:border-box;flex:none;overflow:hidden;margin:0 auto 8px;
  width:calc(100% - var(--dsh-composer-side-clearance,16px) - var(--dsh-composer-side-clearance,16px) - var(--dsh-composer-dock-inset,6px) * 4);
  max-width:calc(var(--dsh-composer-card-max-width,760px) - var(--dsh-composer-dock-inset,6px) * 4);
  border:0;border-radius:var(--dsw-radius-lg,16px);
  background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-card-fill));--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-soft);
  color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px;
  --dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}
@media (max-width:600px),(hover:none),(pointer:coarse){
  .sc-btw{width:calc(100% - 16px)}
}
.sc-btw-head{display:flex;align-items:center;gap:8px;padding:7px 10px 7px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);min-width:0}
.sc-btw-title{display:inline-flex;align-items:center;gap:6px;min-width:0;overflow:hidden;white-space:nowrap;font-size:12px;font-weight:600;color:var(--dsw-alias-label-primary)}
.sc-btw-title svg{flex:none;color:var(--dsw-alias-state-business-primary)}
.sc-btw-meta{flex:1;display:flex;align-items:center;gap:6px;min-width:0;overflow:hidden}
.sc-btw-pill{display:inline-flex;align-items:center;gap:4px;max-width:100%;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;
  padding:1px 7px;border-radius:999px;corner-shape:round;background:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,transparent);
  color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums}
.sc-btw-pill[data-tone=cached]{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-state-success-tertiary);box-shadow:inset 0 0 0 .5px var(--dsw-alias-state-success-secondary)}
.sc-btw-pill[data-tone=warn]{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.sc-btw-actions{flex:none;display:flex;align-items:center;gap:2px}

.sc-btw-body{max-height:min(290px,calc(45dvh - env(safe-area-inset-top,0px)));overflow-y:auto;overscroll-behavior:contain;padding:10px 12px;display:flex;flex-direction:column;gap:12px}
.sc-btw-empty{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.sc-btw-turn{display:flex;flex-direction:column;gap:6px;min-width:0}
.sc-btw-turn+.sc-btw-turn{padding-top:10px;border-top:.5px solid var(--dsw-alias-border-l1)}
.sc-btw-q{align-self:flex-end;max-width:88%;padding:6px 10px;border-radius:var(--dsw-radius-md,12px);
  background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,transparent);color:var(--dsw-alias-label-primary);
  font-size:12.5px;line-height:19px;white-space:pre-wrap;overflow-wrap:anywhere}
.sc-btw-q-quote{margin-bottom:4px;padding-left:8px;border-left:2px solid var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:17px}
.sc-btw-a{display:flex;flex-direction:column;gap:6px;min-width:0;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
.sc-btw-reason{font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.sc-btw-reason-toggle{display:inline-flex;align-items:center;gap:4px;padding:0;border:0;background:transparent;color:inherit;font:inherit;cursor:pointer}
.sc-btw-reason-body{margin-top:4px;padding:6px 8px;border-left:2px solid var(--dsw-alias-border-l2);white-space:pre-wrap;overflow-wrap:anywhere;max-height:140px;overflow:auto;overscroll-behavior:contain}
.sc-btw-md{min-width:0;overflow-wrap:anywhere}
.sc-btw-md-fallback{white-space:pre-wrap}
.sc-btw-blocked{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px;border-radius:var(--dsw-radius-sm,8px);
  background:color-mix(in srgb,var(--dsw-alias-label-primary) 5%,transparent);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.sc-btw-foot{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:2px}
.sc-btw-stat{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.sc-btw-turn-actions{display:inline-flex;align-items:center;gap:2px;flex:none}
.sc-btw-mini.sc-btw-mini{height:22px;padding:0 7px;font-size:11px;line-height:16px}

.sc-btw-form{display:flex;flex-direction:column;gap:6px;padding:8px 10px 9px;border-top:.5px solid var(--dsw-alias-border-l1);
  background:color-mix(in srgb,var(--dsw-alias-bg-base) 45%,transparent)}
.sc-btw-quote{margin:0;padding:5px 8px 5px 10px}
.sc-btw-row{display:flex;align-items:flex-end;gap:8px;min-width:0}
.sc-btw-input{box-sizing:border-box;flex:1;min-width:0;min-height:32px;max-height:110px;overflow-y:auto;resize:none;padding:6px 8px;border:.5px solid var(--dsw-alias-border-l1);
  border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-specific-input-major,var(--dsw-alias-card-fill));
  color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:19px;outline:0}
.sc-btw-input:focus{border-color:var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}
.sc-btw-input:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@media (max-width:600px){.sc-btw-input{min-height:40px;padding:9px 10px;line-height:20px}}
@media (pointer:coarse){.sc-btw-input{min-height:44px;padding:10px 12px;font-size:16px;line-height:22px}.sc-btw-mini.sc-btw-mini{height:auto;min-height:36px}}
.sc-btw-input::placeholder{color:var(--dsw-alias-label-tertiary)}
.sc-btw-err{padding:5px 12px;font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary)}
.sc-btw-confirm{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:8px 12px;border-top:.5px solid var(--dsw-alias-state-warn-secondary);background:var(--dsw-alias-state-warn-tertiary)}
.sc-btw-confirm-text{flex:1 1 auto;min-width:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.sc-btw-confirm-actions{display:flex;align-items:center;gap:6px;flex:none}

@container (max-width:460px){
  .sc-btw-btn-label{display:none}
  .sc-btw-pill[data-hide-narrow]{display:none}
}
` },
    },
  }),
})
