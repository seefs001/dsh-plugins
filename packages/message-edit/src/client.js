window.__ModuleLoader__.load({
  id: 'dsh-message-edit',
  factory(require) {
    const React = require('react')
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const {
      Modal,
      Button,
      Checkbox,
      Tooltip,
      writeClipboard,
      IconEditOutlineRegular,
      IconCloseOutlineRegular,
      IconCopyOutlineRegular,
      IconCheckOutlineRegular,
    } = prim
    const h = React.createElement
    async function copyToClipboard(text) {
      if (typeof writeClipboard === 'function') {
        try { return (await writeClipboard(text)) !== false } catch {}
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
    const NS = 'messageEdit'
    const EN = {
      edit: 'Edit', editHint: 'Edit this message', title: 'Edit message', cancel: 'Cancel', close: 'Close',
      copy: 'Copy', copied: 'Copied', copyFailed: 'Could not copy the message.',
      loading: 'Loading…', working: 'Working…',
      clear: 'Fork and resend', clearHint: 'Creates a new session from just before this message and resends the edited text. The current session stays untouched.',
      keep: 'Edit in this session', keepHint: 'Updates this message in the current session without switching sessions.',
      clearLater: 'Clear later messages and resend', clearLaterHint: 'Checked by default: clears later messages and model context, then immediately generates a new reply (uncheck to only rewrite text and keep later history). Completed actions are not undone.',
      keepUnavailable: 'This message has already been compacted or cleared from context, so it can no longer be edited in place.',
      forkUnavailable: 'There is no earlier history to branch from.',
      submitClear: 'Branch and send', submitKeep: 'Save to context', submitTrim: 'Save and resend',
      edited: 'Edited', compacted: '(no longer in context)',
      empty: 'The message cannot be empty.', unchanged: 'Nothing changed.',
      discardPrompt: 'Discard unsaved edits?', discard: 'Discard',
      laterHidden: 'Later messages hidden', laterHiddenHint: 'Messages after this one were hidden when it was rewritten and are no longer in the model context.',
    }
    const ZH = {
      edit: '编辑', editHint: '编辑这条消息', title: '编辑消息', cancel: '取消', close: '关闭',
      copy: '复制', copied: '已复制', copyFailed: '无法复制消息。',
      loading: '正在加载…', working: '正在处理…',
      clear: '分叉并重发', clearHint: '另开一个新会话，从这条消息之前重新发送修改后的内容，原会话保持不变。',
      keep: '在当前会话修改', keepHint: '在当前会话直接改写这条消息，不切换会话。',
      clearLater: '清空后续消息并重新回答', clearLaterHint: '默认勾选：隐藏后续消息、清空后续模型上下文并立即重新生成回复（取消勾选则仅改写正文并保留后续内容）。已经做过的操作不会撤回。',
      keepUnavailable: '这条消息已被压缩或从上下文中清空，无法在原处改写。',
      forkUnavailable: '这条消息之前没有可分支的历史。',
      submitClear: '分支并发送', submitKeep: '保存到上下文', submitTrim: '保存并重新回答',
      edited: '已编辑', compacted: '（已不在上下文中）',
      empty: '消息不能为空。', unchanged: '内容没有变化。',
      discardPrompt: '放弃未保存的修改？', discard: '放弃',
      laterHidden: '后续消息已隐藏', laterHiddenHint: '改写这条消息时已隐藏其后的消息，它们不再属于模型上下文。',
    }

    async function op(body, signal) {
      const response = await fetch('message-edit/op', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal,
      })
      let data
      try { data = await response.json() } catch { throw new Error(`HTTP ${response.status}`) }
      if (!data.ok) throw new Error(data.message || `HTTP ${response.status}`)
      return data.value
    }

    const EMPTY_STATE = { edited: {}, hiddenRanges: [], hiddenSeqs: [] }
    function isSeqInRanges(seq, ranges) {
      if (typeof seq !== 'number') return false
      for (const [afterSeq, beforeSeq] of ranges) {
        if (seq > afterSeq && seq < beforeSeq) return true
      }
      return false
    }
    function isNodeHidden(node, state, hiddenRetryRpcIds) {
      if (!node) return false
      if (isSeqInRanges(node.anchorSeq, state.hiddenRanges)) return true
      if (state.hiddenSeqs.includes(node.anchorSeq)) return true
      if (node.kind === 'turn-process' && isSeqInRanges(node.location?.turn?.end?.seq, state.hiddenRanges)) return true
      if (node.kind === 'turn-trigger' && node.data?.source?.kind === 'retry'
        && typeof node.data.source.rpcId === 'string' && hiddenRetryRpcIds.has(node.data.source.rpcId)) return true
      return false
    }

    const lists = new Map()
    function syncFlow(ctx, flowEl, rec, sessionId, entry, force) {
      const binding = ctx.sessions.binding?.(sessionId)
      const conversation = binding && ctx.uiConversation?.binding?.(binding)
      const chat = conversation?.target?.('chat')?.getSnapshot?.()
      const grouped = conversation?.snapshot?.getSnapshot?.()?.views?.grouped?.('chat')
      const { value, hiddenRetryRpcIds } = entry
      const hasHiding = value.hiddenRanges.length > 0 || value.hiddenSeqs.length > 0 || hiddenRetryRpcIds.size > 0
      const childCount = flowEl.children.length
      if (!force && rec.lastOrder === chat?.order && rec.lastEntries === grouped?.entries
        && rec.lastValue === value && rec.lastRetrySize === hiddenRetryRpcIds.size
        && rec.lastChildCount === childCount) return
      rec.lastOrder = chat?.order
      rec.lastEntries = grouped?.entries
      rec.lastValue = value
      rec.lastRetrySize = hiddenRetryRpcIds.size
      rec.lastChildCount = childCount
      const hiddenNodes = new Set()
      const hiddenGroups = new Set()
      if (hasHiding && chat?.nodes) {
        for (const key of chat.order ?? []) {
          if (isNodeHidden(chat.nodes.get(key), value, hiddenRetryRpcIds)) hiddenNodes.add(key)
        }
        for (const item of grouped?.entries ?? []) {
          if (item.kind !== 'group') continue
          const members = grouped.groupSource?.(item.key)?.getSnapshot?.()?.members
          if (members?.length && members.every(m => hiddenNodes.has(m.key) || isNodeHidden(chat.nodes.get(m.key), value, hiddenRetryRpcIds))) {
            hiddenGroups.add(item.key)
          }
        }
      }
      let anyHidden = false
      let lastVisibleUser = null
      for (const child of flowEl.children) {
        let hidden = false
        if (hasHiding || rec.hadHidden) {
          const nodeKey = child.getAttribute('data-chat-node-key')
          const groupKey = child.getAttribute('data-chat-group-key')
          hidden = (nodeKey !== null && hiddenNodes.has(nodeKey))
            || (groupKey !== null && hiddenGroups.has(groupKey))
          if (hidden) {
            anyHidden = true
            if (!child.hasAttribute('data-dme-hidden')) child.setAttribute('data-dme-hidden', '')
          } else if (child.hasAttribute('data-dme-hidden')) {
            child.removeAttribute('data-dme-hidden')
          }
        }
        const kind = child.getAttribute('data-chat-flow-kind')
        if (!hidden && (kind === 'user' || kind === 'steering')) lastVisibleUser = child
      }
      for (const child of flowEl.children) {
        const kind = child.getAttribute('data-chat-flow-kind')
        const markNotLast = (kind === 'user' || kind === 'steering') && child !== lastVisibleUser && !child.hasAttribute('data-dme-hidden')
        if (markNotLast) {
          if (!child.hasAttribute('data-dme-not-last')) child.setAttribute('data-dme-not-last', '')
        } else if (child.hasAttribute('data-dme-not-last')) {
          child.removeAttribute('data-dme-not-last')
        }
      }
      rec.hadHidden = anyHidden
    }
    function syncAllFlows(ctx, sessionId, entry, force) {
      for (const [flowEl, rec] of entry.flows) syncFlow(ctx, flowEl, rec, sessionId, entry, force)
    }
    function ensureBinding(ctx, sessionId, entry) {
      if (entry.bindingCleanup) return
      const binding = ctx.sessions.binding?.(sessionId)
      const conversation = binding && ctx.uiConversation?.binding?.(binding)
      if (!binding || !conversation) return
      const unsubs = []
      const chatTarget = conversation.target?.('chat')
      if (typeof chatTarget?.subscribe === 'function') {
        unsubs.push(chatTarget.subscribe(() => syncAllFlows(ctx, sessionId, entry, false)))
      }
      if (typeof conversation.snapshot?.subscribe === 'function') {
        unsubs.push(conversation.snapshot.subscribe(() => syncAllFlows(ctx, sessionId, entry, false)))
      }
      if (typeof binding.eventSource?.subscribe === 'function') {
        unsubs.push(binding.eventSource.subscribe(() => {
          const change = binding.eventSource.getSnapshot?.()?.change
          if (change?.kind !== 'append') return
          if (change.entries?.some(({ event }) => event?.type === 'user/message' && event.surfaceOp !== undefined && event.surfaceOp !== 'append')) {
            void entry.refresh()
          }
        }))
      }
      entry.bindingCleanup = () => { for (const unsub of unsubs) unsub() }
    }
    function disposeStore(entry, restoreDom) {
      for (const [flowEl, rec] of entry.flows) {
        if (rec.frame) cancelAnimationFrame(rec.frame)
        rec.observer.disconnect()
        if (restoreDom) {
          for (const child of flowEl.children) {
            if (child.hasAttribute('data-dme-hidden')) child.removeAttribute('data-dme-hidden')
            if (child.hasAttribute('data-dme-not-last')) child.removeAttribute('data-dme-not-last')
          }
        }
      }
      entry.flows.clear()
      entry.bindingCleanup?.()
      entry.bindingCleanup = null
    }
    function maybeDisposeStore(sessionId, entry) {
      if (entry.listeners.size || entry.flows.size) return
      disposeStore(entry, false)
      if (lists.get(sessionId) === entry) lists.delete(sessionId)
    }
    function editsStore(ctx, sessionId) {
      let entry = lists.get(sessionId)
      if (!entry) {
        entry = { value: EMPTY_STATE, hiddenRetryRpcIds: new Set(), listeners: new Set(), flows: new Map(), generation: 0, bindingCleanup: null }
        entry.refresh = () => {
          const generation = ++entry.generation
          return op({ action: 'list', sessionId }).then(v => {
            if (generation !== entry.generation) return
            entry.value = {
              edited: v.edited ?? {},
              hiddenRanges: Array.isArray(v.hiddenRanges) ? v.hiddenRanges : [],
              hiddenSeqs: Array.isArray(v.hiddenSeqs) ? v.hiddenSeqs : [],
            }
            syncAllFlows(ctx, sessionId, entry, true)
            for (const fn of entry.listeners) fn()
          }).catch(() => {})
        }
        lists.set(sessionId, entry)
        void entry.refresh()
      }
      return entry
    }
    function attachFlow(ctx, sessionId, flowEl) {
      const entry = editsStore(ctx, sessionId)
      ensureBinding(ctx, sessionId, entry)
      let rec = entry.flows.get(flowEl)
      if (!rec) {
        const schedule = () => {
          if (rec.frame) return
          rec.frame = requestAnimationFrame(() => {
            rec.frame = 0
            syncFlow(ctx, flowEl, rec, sessionId, entry, true)
          })
        }
        const observer = new MutationObserver(schedule)
        rec = { refs: 0, observer, frame: 0, hadHidden: false, lastOrder: null, lastEntries: null, lastValue: null, lastRetrySize: -1, lastChildCount: -1 }
        entry.flows.set(flowEl, rec)
        observer.observe(flowEl, { childList: true })
      }
      rec.refs++
      syncFlow(ctx, flowEl, rec, sessionId, entry, true)
      return () => {
        rec.refs--
        if (rec.refs <= 0) {
          if (rec.frame) cancelAnimationFrame(rec.frame)
          rec.observer.disconnect()
          entry.flows.delete(flowEl)
          maybeDisposeStore(sessionId, entry)
        }
      }
    }

    function mirrorComponent(Component, module, Tag, names) {
      return function Mirror(props) {
        const { renderSlot, renderSlotChain } = props
        const slots = React.useMemo(() => names.size ? {
          renderSlot: (key, ...args) => renderSlot(names.get(key), ...args),
          ...(renderSlotChain && { renderSlotChain: (key, ...args) => renderSlotChain(names.get(key), ...args) }),
        } : null, [renderSlot, renderSlotChain])
        const body = h(Component, slots ? { ...props, ...slots } : props)
        return module ? h(Tag, { style: { display: 'contents' }, 'data-plugin': module }, body) : body
      }
    }
    // external: only the declaring user renderer may dispatch its child slots; relay registrations under private names.
    function mirrorSlot(ctx, source, target) {
      const active = new Map()
      const sync = () => {
        const entries = ctx.slots.entriesOfSlot(source)
        for (const [entry, dispose] of active) {
          if (!entries.includes(entry)) {
            dispose()
            active.delete(entry)
          }
        }
        for (const entry of entries) {
          if (active.has(entry)) continue
          const names = new Map(Object.keys(entry.children ?? {}).map(key => [key, `message-edit.mirror.${key}`]))
          const children = entry.children && Object.fromEntries([...names].map(([key, alias]) => [alias, entry.children[key]]))
          const Tag = ctx.slots.spec(source)?.inline ? 'span' : 'div'
          const { component, options, ...declaration } = entry
          const dispose = ctx.slots.register({ ...declaration, ...options, name: target, children }, mirrorComponent(component, entry.module, Tag, names))
          const nested = [...names].map(([key, alias]) => mirrorSlot(ctx, key, alias))
          active.set(entry, () => {
            for (const stop of nested) stop()
            dispose()
          })
        }
      }
      sync()
      const off = ctx.slots.subscribe(source, sync)
      return () => {
        off()
        for (const dispose of active.values()) dispose()
        active.clear()
      }
    }

    const SUBMIT_KEYS = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '') ? '⌘↵' : 'Ctrl+↵'
    function Tip({ label, side = 'top', disabled = false, children }) {
      if (Tooltip) return h(Tooltip, { label, side, portal: true, disabled }, children)
      return children
    }
    function renderBtn({ variant = 'outline', size = 'sm', icon, ...rest }, ...children) {
      if (Button) return h(Button, { variant, size, icon, ...rest }, ...children)
      return h('button', { type: 'button', ...rest }, icon, ...children)
    }
    function EditIcon() {
      if (IconEditOutlineRegular) return h(IconEditOutlineRegular, { size: 15 })
      return h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4' }))
    }
    function CloseIcon() {
      if (IconCloseOutlineRegular) return h(IconCloseOutlineRegular, { size: 14 })
      return h('svg', { viewBox: '0 0 14 14', width: 14, height: 14, fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', 'aria-hidden': true },
        h('path', { d: 'M3.5 3.5 10.5 10.5M10.5 3.5 3.5 10.5' }))
    }
    function CopyIcon() {
      if (IconCopyOutlineRegular) return h(IconCopyOutlineRegular, { size: 15 })
      return h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, 'aria-hidden': true },
        h('rect', { x: 8, y: 8, width: 12, height: 12, rx: 2 }), h('path', { d: 'M16 8V4H4v12h4' }))
    }
    function CheckIcon() {
      if (IconCheckOutlineRegular) return h(IconCheckOutlineRegular, { size: 15 })
      return h('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, 'aria-hidden': true },
        h('path', { d: 'm5 12 4 4L19 6' }))
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'uiWorkspace', 'uiConversation'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'en', EN), 'message-edit: en')
        ctx.effect(() => ctx.locale.register(NS, 'zh', ZH), 'message-edit: zh')
        const t = ctx.locale.bind(NS)
        ctx.effect(() => () => {
          for (const entry of lists.values()) disposeStore(entry, true)
          lists.clear()
        }, 'message-edit: edit cache')
        const useLocale = () => React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())

        function Dialog({ sessionId, messageId, onClose, onDone }) {
          useLocale()
          const alive = React.useRef(true)
          const [info, setInfo] = React.useState(null)
          const [text, setText] = React.useState('')
          const [mode, setMode] = React.useState('keep')
          const [clearLater, setClearLater] = React.useState(true)
          const [busy, setBusy] = React.useState(false)
          const [error, setError] = React.useState('')
          React.useEffect(() => {
            alive.current = true
            const controller = new AbortController()
            op({ action: 'inspect', sessionId, messageId }, controller.signal).then(v => {
              if (controller.signal.aborted) return
              setInfo(v); setText(v.text)
              if (v.forkAt !== null && v.forkAt !== undefined) setMode('clear')
            }).catch(e => { if (!controller.signal.aborted) setError(e.message) })
            return () => {
              alive.current = false
              controller.abort()
            }
          }, [])
          const canClear = info?.forkAt !== null && info?.forkAt !== undefined
          const canKeep = Boolean(info?.inContext)
          const [confirmDiscard, setConfirmDiscard] = React.useState(false)
          const dirty = Boolean(info) && text !== info.text
          const handleClose = () => {
            if (busy) return
            if (confirmDiscard) { setConfirmDiscard(false); return }
            if (dirty) { setConfirmDiscard(true); return }
            onClose()
          }
          const submit = async () => {
            if (!text.trim()) { setError(t('empty')); return }
            if (!info || busy || (mode === 'keep' ? !canKeep : !canClear)) return
            if (mode === 'keep' && !clearLater && text === info.text) { setError(t('unchanged')); return }
            setBusy(true); setError('')
            try {
              if (mode === 'keep') {
                const result = await op({ action: 'rewrite', sessionId, messageId, text, clearLater, autoContinue: clearLater })
                if (alive.current) onDone(text, result)
              } else {
                const childId = await ctx.sessions.fork({ sessionId, atSeq: info.forkAt, increaseTitle: true })
                await op({ action: 'send', sessionId: childId, sourceSessionId: sessionId, messageId, text })
                if (!alive.current) return
                ctx.uiWorkspace.openSession(childId)
                onClose()
              }
            } catch (e) {
              if (alive.current) { setError(e.message); setBusy(false) }
            }
          }
          const mode_ = (value, label, hint, disabled, note) => h('label', { className: 'dme-mode' },
            h('input', { type: 'radio', name: 'dme-mode', value, checked: mode === value, disabled: disabled || busy, onChange: () => setMode(value) }),
            h('div', null, h('b', null, label), h('span', null, disabled && info ? note : hint)))
          const body = h('div', { className: 'dme-body' },
            info ? h('textarea', {
              className: 'dme-text', 'aria-label': t('title'), value: text, autoFocus: true, 'data-modal-autofocus': '',
              disabled: busy, onChange: e => { setText(e.target.value); setError(''); setConfirmDiscard(false) },
            })
              : !error && h('p', { className: 'dme-note', role: 'status' }, t('loading')),
            info ? h('fieldset', { className: 'dme-modes' },
              mode_('keep', t('keep'), t('keepHint'), !canKeep, t('keepUnavailable')),
              mode_('clear', t('clear'), t('clearHint'), !canClear, t('forkUnavailable'))) : null,
            info && mode === 'keep'
              ? (Checkbox
                ? h(Checkbox, {
                  checked: clearLater,
                  disabled: busy || !canKeep,
                  className: 'dme-check-card',
                  onChange: checked => { setClearLater(Boolean(checked)); setError('') },
                  label: h('span', { className: 'dme-check-copy' }, h('b', null, t('clearLater')), h('span', null, t('clearLaterHint'))),
                })
                : h('label', { className: 'dme-mode' },
                  h('input', { type: 'checkbox', checked: clearLater, disabled: busy || !canKeep, onChange: e => { setClearLater(e.target.checked); setError('') } }),
                  h('div', null, h('b', null, t('clearLater')), h('span', null, t('clearLaterHint')))))
              : null,
            error ? h('p', { className: 'dme-error', role: 'alert' }, error) : null)
          const footer = confirmDiscard
            ? h(React.Fragment, null,
              h('span', { className: 'dme-confirm', role: 'alert' }, t('discardPrompt')),
              renderBtn({ variant: 'outline', size: 'sm', autoFocus: true, onClick: () => setConfirmDiscard(false) }, t('cancel')),
              renderBtn({ variant: 'primary', size: 'sm', className: 'dme-danger', onClick: onClose }, t('discard')))
            : h(React.Fragment, null,
              info ? h('kbd', { className: 'dme-kbd', 'aria-hidden': true }, SUBMIT_KEYS) : null,
              renderBtn({ variant: 'outline', size: 'sm', onClick: onClose, disabled: busy }, t('cancel')),
              h(Tip, { label: SUBMIT_KEYS, side: 'top' },
                renderBtn({
                  variant: 'primary', size: 'sm', 'aria-keyshortcuts': 'Meta+Enter Control+Enter',
                  onClick: () => void submit(), disabled: busy || !info || (mode === 'clear' ? !canClear : !canKeep),
                }, busy && info ? t('working') : t(mode === 'clear' ? 'submitClear' : clearLater ? 'submitTrim' : 'submitKeep'))))
          const onKeyDownCapture = e => {
            if (!e.nativeEvent.isComposing && e.keyCode !== 229 && e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !busy && info) {
              e.preventDefault()
              e.stopPropagation()
              void submit()
            }
          }
          if (Modal) {
            return h(Modal, {
              open: true,
              onClose: handleClose,
              title: t('title'),
              closeLabel: t('close'),
              className: 'dme-modal',
              contentClassName: 'dme-modal-content',
              onKeyDownCapture,
              footer,
            }, body)
          }
          return h('div', { role: 'dialog', 'aria-modal': 'true', 'aria-label': t('title'), className: 'dme-modal', onKeyDownCapture },
            h('div', null, h('h2', null, t('title')), renderBtn({ variant: 'ghost', size: 'sm', onClick: onClose, disabled: busy, 'aria-label': t('close') }, h(CloseIcon))),
            body,
            h('div', null, footer))
        }

        function EditAction({ sessionId, messageId }) {
          useLocale()
          const [open, setOpen] = React.useState(false)
          return h(React.Fragment, null,
            h(Tip, { label: t('editHint'), side: 'top' },
              renderBtn({ variant: 'ghost', size: 'sm', className: 'dme-action', 'aria-label': t('editHint'), 'aria-haspopup': 'dialog', onClick: () => setOpen(true) }, h(EditIcon))),
            open ? h(Dialog, { key: JSON.stringify([sessionId, messageId]), sessionId, messageId, onClose: () => setOpen(false), onDone: (text, result) => {
              const store = lists.get(sessionId)
              setOpen(false)
              if (!store) return
              if (typeof result?.continuationRpcId === 'string') store.hiddenRetryRpcIds.add(result.continuationRpcId)
              const hiddenRanges = result?.cleared && typeof result.originalSeq === 'number' && typeof result.seq === 'number'
                ? [...store.value.hiddenRanges, [result.originalSeq, result.seq]]
                : store.value.hiddenRanges
              store.value = {
                ...store.value,
                edited: { ...store.value.edited, [messageId]: { text, inContext: true } },
                hiddenRanges,
              }
              syncAllFlows(ctx, sessionId, store, true)
              for (const notify of store.listeners) notify()
              void store.refresh()
            } }) : null)
        }

        function UserMessage({ node, sessionId, loadImage, renderFactorySlot, renderSlotChain, renderSlot }) {
          useLocale()
          const rowRef = React.useRef(null)
          const data = node.data
          const messageId = data.messageId
          const subscribe = React.useCallback(fn => {
            const store = editsStore(ctx, sessionId)
            store.listeners.add(fn)
            return () => {
              store.listeners.delete(fn)
              maybeDisposeStore(sessionId, store)
            }
          }, [sessionId])
          const edited = React.useSyncExternalStore(subscribe, () => lists.get(sessionId)?.value.edited[messageId])
          const laterHidden = React.useSyncExternalStore(subscribe, () => typeof node.anchorSeq === 'number'
            && Boolean(lists.get(sessionId)?.value.hiddenRanges.some(([after, before]) => after === node.anchorSeq || before === node.anchorSeq)))
          React.useLayoutEffect(() => {
            const seat = rowRef.current?.closest('[data-chat-node-key]')
            const flowEl = rowRef.current?.closest('[data-slot="conversation.chat.flow"]') ?? seat?.parentElement
            if (!flowEl) return
            return attachFlow(ctx, sessionId, flowEl)
          }, [sessionId])
          const [copied, setCopied] = React.useState(false)
          const [copyError, setCopyError] = React.useState(false)
          const content = React.useMemo(() => {
            const texts = [], attachments = [], extraBlocks = []
            for (const block of data.content) {
              if (block.type === 'text' && typeof block.text === 'string') texts.push(block.text)
              else if (block.type === 'image' && block.attachment) attachments.push({ type: 'image', image: { attachment: block.attachment } })
              else if (block.type === 'file' && block.attachment) attachments.push({ type: 'file', file: block.attachment })
              else extraBlocks.push(block)
            }
            return { text: edited?.text ?? texts.join(''), attachments, extraBlocks, referenceLabels: data.referenceLabels }
          }, [data.content, data.referenceLabels, edited?.text])
          const facts = React.useMemo(() => ({
            ...(data.referenceLabels === undefined ? {} : { sessionLabels: data.referenceLabels }),
            ...(data.skillNames === undefined ? {} : { skillNames: data.skillNames }),
          }), [data.referenceLabels, data.skillNames])
          React.useEffect(() => {
            setCopied(false); setCopyError(false)
          }, [content.text])
          React.useEffect(() => {
            if (!copied) return
            const timer = setTimeout(() => setCopied(false), 2000)
            return () => clearTimeout(timer)
          }, [copied])
          React.useEffect(() => {
            if (!copyError) return
            const timer = setTimeout(() => setCopyError(false), 3500)
            return () => clearTimeout(timer)
          }, [copyError])
          const copy = async () => {
            if (await copyToClipboard(content.text)) {
              setCopied(true); setCopyError(false)
            } else {
              setCopyError(true)
            }
          }
          const date = new Date(data.time)
          const clock = date.toDateString() === new Date().toDateString()
            ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
            : date.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
          return h('div', { ref: rowRef, className: 'dme-row' },
            renderSlotChain('message-edit.user.before', { source: data.source, kind: node.kind }, { fallback: null }),
            renderFactorySlot('conversation.chat.user.content', { content, facts, interactive: true, loadImage }),
            h('div', { className: 'dme-actions' },
              edited ? h('span', { className: 'dme-badge' }, t('edited'), edited.inContext ? '' : ` ${t('compacted')}`) : null,
              laterHidden ? h(Tip, { label: t('laterHiddenHint'), side: 'top' }, h('span', { className: 'dme-badge dme-badge-tip' }, t('laterHidden'))) : null,
              h(Tip, { label: date.toLocaleString(), side: 'top' }, h('time', { className: 'dme-time', dateTime: date.toISOString() }, clock)),
              h(Tip, { label: t(copied ? 'copied' : 'copy'), side: 'top' },
                renderBtn({ variant: 'ghost', size: 'sm', className: 'dme-action', onClick: copy, 'aria-label': t(copied ? 'copied' : 'copy') },
                  copied ? h(CheckIcon) : h(CopyIcon))),
              messageId !== undefined ? renderSlot('message-edit.user-actions', { messageId }) : null),
            copyError ? h('p', { className: 'dme-error', role: 'alert' }, t('copyFailed')) : null)
        }

        ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({
          name: 'conversation.chat.node', key: 'user', priority: -10,
          children: {
            'message-edit.user.before': { kind: 'chain', scope: 'session' },
            'message-edit.user-actions': { kind: 'list', scope: 'session' },
          },
        }, UserMessage))
        ctx.slots.inject('conversation.chat.user-actions', () => ctx.slots.register({
          name: 'conversation.chat.user-actions', id: 'message-edit', order: 10,
        }, EditAction))
        ctx.slots.inject('message-edit.user-actions', () => mirrorSlot(ctx, 'conversation.chat.user-actions', 'message-edit.user-actions'))
        ctx.slots.inject('message-edit.user.before', () => mirrorSlot(ctx, 'conversation.chat.user.before', 'message-edit.user.before'))
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.dme-row{display:flex;flex-direction:column;align-items:flex-end;gap:6px}
.dme-actions{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:8px;min-height:calc(28px + var(--dsh-content-font-delta,0px));color:var(--dsw-alias-label-tertiary)}
.dme-time,.dme-badge{font-size:var(--dsh-content-font-size-secondary,13px);line-height:24px;white-space:nowrap}
.dme-time{padding-right:12px}
.dme-action.dme-action{display:inline-flex;align-items:center;justify-content:center;width:calc(28px + var(--dsh-content-font-delta,0px));height:calc(28px + var(--dsh-content-font-delta,0px));padding:6px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:inherit;cursor:pointer}
.dme-action svg{flex:none;width:calc(15px + var(--dsh-content-font-delta,0px));height:calc(15px + var(--dsh-content-font-delta,0px))}
@media(hover:hover){.dme-action.dme-action:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
[data-actions-reveal='hover'] .dme-actions,[data-dme-not-last] .dme-actions{opacity:0;transition:opacity 80ms ease}
[data-actions-reveal='hover']:is(:hover,:focus-within) .dme-actions,[data-dme-not-last]:is(:hover,:focus-within) .dme-actions{opacity:1}}
[data-dme-hidden]{display:none!important}
.dme-modal.dme-modal{width:min(680px,100%);max-height:calc(100dvh - 48px)}
.dme-modal-content{flex:1 1 auto;min-height:0;overflow-y:auto}
.dme-body{display:flex;flex-direction:column;gap:14px}
.dme-text{box-sizing:border-box;width:100%;min-height:160px;max-height:50dvh;resize:vertical;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;line-height:1.6}
.dme-modes{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:0;padding:0;border:0}
.dme-mode{display:flex;gap:8px;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);cursor:pointer}
.dme-mode:has(input:checked){border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-interactive-bg-active)}
.dme-mode:has(input:disabled){opacity:.5;cursor:not-allowed}
.dme-mode input{margin:3px 0 0;accent-color:var(--dsw-alias-state-business-primary)}
.dme-mode b,.dme-check-copy b{display:block;font-size:13px;font-weight:500}
.dme-mode span,.dme-check-copy span{display:block;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.dme-check-card.dme-check-card{display:flex;align-items:flex-start;box-sizing:border-box;width:100%;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px)}
.dme-check-card:has(input:checked){border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-interactive-bg-active)}
.dme-check-card>span:first-child{margin-top:2px}
.dme-check-copy{display:block}
.dme-error{margin:0;padding:8px 12px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);font-size:12px;overflow-wrap:anywhere}
.dme-note{margin:0;font-size:12px;color:var(--dsw-alias-label-secondary)}
.dme-kbd,.dme-confirm{margin-right:auto;font-size:12px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.dme-confirm{color:var(--dsw-alias-label-primary);white-space:normal}
.dme-danger.dme-danger{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:var(--dsw-alias-state-error-primary);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color,#fff);background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-on-color,#fff)}
.dme-badge-tip{cursor:help}
.dme-action:focus-visible,.dme-text:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@media(hover:hover){.dme-danger.dme-danger:hover:not(:disabled){background:var(--dsw-alias-state-error-primary);opacity:.9}}
@media(hover:none){.dme-kbd{display:none}}
@media(pointer:coarse){.dme-text{font-size:16px}}
@media(max-width:600px){.dme-modes{grid-template-columns:1fr}}
` },
    },
  }),
})
