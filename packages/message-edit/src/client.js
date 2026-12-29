window.__ModuleLoader__.load({
  id: 'dsh-message-edit',
  factory(require) {
    const React = require('react')
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const {
      Button,
      Modal,
      Tag: PrimTag,
      Tooltip,
      writeClipboard,
      IconEditOutlineRegular,
      IconCloseOutlineRegular,
      IconCopyOutlineRegular,
      IconCheckOutlineRegular,
      IconRefreshOutlineRegular,
      IconWarningOutlineRegular,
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
      edit: 'Edit',
      editHint: 'Edit this message',
      editing: 'Editing',
      editingTitle: 'Editing message',
      editPlaceholder: 'Edit your message…',
      scrollToMessage: 'Scroll to original message',
      cancel: 'Cancel',
      close: 'Close',
      copy: 'Copy',
      copied: 'Copied',
      copyFailed: 'Could not copy the message.',
      loading: 'Loading…',
      working: 'Working…',
      retrying: 'Retrying…',
      clearHint: 'Create a new session from just before this message and resend the edited text.',
      clearLaterHint: 'Hide later messages, clear later model context, and generate a new reply immediately.',
      textOnlyHint: 'Only replace this message text while keeping later messages and history.',
      keepUnavailable: 'This message is no longer in model context and cannot be edited in place.',
      forkUnavailable: 'No history to fork before this message.',
      forkUnknown: 'Creation unconfirmed. Check the session list before forking again.',
      forkPending: 'Session created. Retry sending in that session.',
      forkCheck: 'Open the new session to check whether the message was sent.',
      forkSent: 'Message sent. The session could not be opened.',
      openChild: 'Open created session',
      sendChild: 'Retry send',
      verifiedSend: 'I checked: not sent. Retry',
      submitOptions: 'Submit mode',
      submitOptionsHint: 'Choose how to submit this edit',
      submitClear: 'Fork & send',
      submitKeep: 'Save text',
      submitTrim: 'Save & resend',
      edited: 'Edited',
      compacted: '(no longer in context)',
      empty: 'The message cannot be empty.',
      unchanged: 'Nothing changed.',
      agentBusy: 'The agent is busy. Stop it or wait until it finishes before editing in place.',
      laterHidden: 'Later messages hidden',
      laterHiddenHint: 'Messages after this one were hidden when it was rewritten and are no longer in the model context.',
      retry: 'Retry',
      retryHint: 'Retry from this message',
      retryUnavailable: 'This message is no longer in model context.',
      retryBusyHint: 'Wait for the current response to finish.',
      retryConfirm: 'Clear {n} later turns & retry?',
      retryConfirmOne: 'Clear 1 later turn & retry?',
      retryConfirmUnknown: 'Clear any later turns and retry?',
      retryConfirmDesc: 'Retrying from this message will clear {n} later conversation turns from this session and generate a new reply.',
      retryConfirmDescOne: 'Retrying from this message will clear 1 later conversation turn from this session and generate a new reply.',
      retryConfirmDescUnknown: 'Retrying from this message will clear any later conversation turns from this session and generate a new reply.',
      retryConfirmBtn: 'Confirm retry',
      editConfirmTitle: 'Clear later turns and resend?',
      editConfirmDesc: 'Saving this edit will clear {n} later conversation turns from this session and generate a new reply.',
      editConfirmDescOne: 'Saving this edit will clear 1 later conversation turn from this session and generate a new reply.',
      editConfirmBtn: 'Clear & resend',
      failureBanner: 'Response failed · Retry from last message',
      retryLast: 'Retry last',
      editAndRetry: 'Edit & retry',
      diff: 'Diff',
      diffShow: 'Preview diff',
      diffHide: 'Hide diff',
      diffCodeLabel: 'Message diff',
      diffWrap: 'Wrap lines',
      diffUnwrap: 'Unwrap lines',
      diffCollapseAria: 'Collapse diff',
      diffExpandAria: 'Show {n} hidden lines',
      diffCollapse: 'Collapse',
      diffExpand: 'Show {n} more lines',
      diffPath: 'Message',
      editedDiffTitle: 'Original vs edited message',
      editedHint: 'Click to compare with original message',
      clearedTurnsTitle: 'Later turns to be cleared ({n})',
      clearedTurnsMore: 'Show the other {n} turns',
      clearedTurnsLess: 'Show fewer turns',
      turnLoadFailed: 'Could not load this message. Collapse and reopen to retry.',
      clearedTurnItem: 'Turn {n}',
      clearedTurnEmpty: '(empty message)',
      diffChangesLabel: 'Changes to this message',
    }
    const ZH = {
      edit: '编辑',
      editHint: '编辑这条消息',
      editing: '编辑中',
      editingTitle: '正在编辑消息',
      editPlaceholder: '输入修改后的消息内容…',
      scrollToMessage: '定位到原消息',
      cancel: '取消',
      close: '关闭',
      copy: '复制',
      copied: '已复制',
      copyFailed: '无法复制消息。',
      loading: '正在加载…',
      working: '正在提交…',
      retrying: '正在重试…',
      clearHint: '从这条消息之前分叉，在新会话中发送修改后的内容。',
      clearLaterHint: '隐藏后续消息、清空后续模型上下文并立即重新生成回复。',
      textOnlyHint: '仅改写这条消息正文，保留后续界面消息与对话历史。',
      keepUnavailable: '这条消息已被压缩或移出上下文，无法在当前会话原处改写。',
      forkUnavailable: '这条消息之前没有可分叉的历史记录。',
      forkUnknown: '无法确认是否已创建会话，请先检查会话列表，避免重复分叉。',
      forkPending: '已创建会话，消息尚未发送。可向同一会话补发。',
      forkCheck: '已创建会话，发送结果不明。请先打开会话，核对消息是否已发送。',
      forkSent: '消息已发送，但未能打开会话。',
      openChild: '打开已建会话',
      sendChild: '补发消息',
      verifiedSend: '已核对未发送，补发',
      submitOptions: '提交方式',
      submitOptionsHint: '选择提交修改的方式',
      submitClear: '分叉并发送',
      submitKeep: '仅保存文本',
      submitTrim: '提交并重发',
      edited: '已编辑',
      compacted: '（已不在上下文中）',
      empty: '消息不能为空。',
      unchanged: '内容没有变化。',
      agentBusy: '当前正在回复中，请先停止或等待完成后再就地修改。',
      laterHidden: '后续消息已隐藏',
      laterHiddenHint: '改写这条消息时已隐藏其后的消息，它们不再属于模型上下文。',
      retry: '重试',
      retryHint: '从这条消息重新生成回复',
      retryUnavailable: '这条消息已不在模型上下文中，无法直接重试。',
      retryBusyHint: '请等待当前回复结束后重试。',
      retryConfirm: '清空后续 {n} 轮并重试？',
      retryConfirmOne: '清空后续 1 轮并重试？',
      retryConfirmUnknown: '清除后续对话并重新生成？',
      retryConfirmDesc: '从这条消息重试会清空当前会话后续 {n} 轮对话，并立即重新生成回复。',
      retryConfirmDescOne: '从这条消息重试会清空当前会话后续 1 轮对话，并立即重新生成回复。',
      retryConfirmDescUnknown: '从这条消息重试会清空当前会话后续所有对话，并立即重新生成回复。',
      retryConfirmBtn: '确认重试',
      editConfirmTitle: '清空后续对话并重新发送？',
      editConfirmDesc: '保存此修改会清空当前会话后续 {n} 轮对话，并立即重新生成回复。',
      editConfirmDescOne: '保存此修改会清空当前会话后续 1 轮对话，并立即重新生成回复。',
      editConfirmBtn: '清空并重发',
      failureBanner: '模型响应失败 · 从上一条消息重试',
      retryLast: '重试上一条',
      editAndRetry: '编辑后重试',
      diff: '差异',
      diffShow: '预览改动',
      diffHide: '收起改动',
      diffCodeLabel: '消息差异',
      diffWrap: '自动换行',
      diffUnwrap: '取消换行',
      diffCollapseAria: '折叠差异',
      diffExpandAria: '展开其余 {n} 行',
      diffCollapse: '折叠',
      diffExpand: '展开其余 {n} 行',
      diffPath: '消息正文',
      editedDiffTitle: '原文与修改后对比',
      editedHint: '点击查看与原文的差异',
      clearedTurnsTitle: '将被清空的后续对话（{n} 轮）',
      clearedTurnsMore: '查看其余 {n} 轮',
      clearedTurnsLess: '收起列表',
      turnLoadFailed: '消息读取失败，请收起后再次展开。',
      clearedTurnItem: '第 {n} 轮',
      clearedTurnEmpty: '（空消息）',
      diffChangesLabel: '本条消息改动',
    }

    function forkTitle({ ids, byId }, sessionId) {
      const title = byId[sessionId]?.title
      if (!title) return
      const match = /^(.*?)(?:\((\d+)\)|（(\d+)）)$/u.exec(title)
      const prefix = match ? match[1] : title + ' '
      const fullWidth = match?.[3] !== undefined
      let n = BigInt(match?.[2] ?? match?.[3] ?? 0)
      const taken = new Set(ids.map(id => byId[id]?.title))
      let next
      do {
        n++
        next = fullWidth ? `${prefix}（${n}）` : `${prefix}(${n})`
      } while (taken.has(next))
      return next
    }

    async function op(body, signal) {
      const response = await fetch('message-edit/op', {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal,
      })
      let data
      try { data = await response.json() } catch { throw new Error(`HTTP ${response.status}`) }
      if (!data.ok) {
        const error = new Error(data.message || `HTTP ${response.status}`)
        error.notSent = data.ok === false && !data.sendUnknown
        throw error
      }
      return data.value
    }

    const EMPTY_STATE = {
      edited: {},
      hiddenRanges: [],
      hiddenSeqs: [],
      inContextUserIds: [],
      userSnippets: {},
      lastUserMessageId: null,
      latestFailure: null,
      loaded: false,
    }
    const textOfBlocks = content => (content ?? [])
      .filter(block => block?.type === 'text' && typeof block.text === 'string')
      .map(block => block.text)
      .join('\n\n')
    function compactSnippet(text) {
      if (typeof text !== 'string') return ''
      const normalized = text.replace(/\s+/g, ' ').trim()
      return normalized.length > 96 ? `${normalized.slice(0, 96)}…` : normalized
    }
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
    const editSessions = new Map()

    function notifyStore(entry) {
      for (const fn of entry.listeners) fn()
    }

    function editEntryOf(sessionId) {
      let entry = editSessions.get(sessionId)
      if (!entry) {
        entry = { value: null, listeners: new Set(), inspectController: null }
        editSessions.set(sessionId, entry)
      }
      return entry
    }

    function setEditValue(sessionId, nextValue) {
      const entry = editEntryOf(sessionId)
      entry.value = nextValue
      for (const fn of entry.listeners) fn()
      if (entry.value === null && entry.listeners.size === 0) editSessions.delete(sessionId)
    }

    function maybeDisposeEditEntry(sessionId, entry) {
      if (entry.value !== null || entry.listeners.size > 0) return
      entry.inspectController?.abort()
      entry.inspectController = null
      if (editSessions.get(sessionId) === entry) editSessions.delete(sessionId)
    }

    async function serializeDraftForSubmit(ctx, sessionId, sessionInput) {
      const snap = sessionInput?.draftSnapshot ?? sessionInput?.state?.getSnapshot?.()
      const text = snap?.text ?? snap?.draft ?? ''
      const refs = snap?.references ?? snap?.occurrences ?? []
      const actx = refs.length ? ctx.sessions.scope?.(sessionId) : null
      const triggers = actx ? ctx.get('inputTriggers')?.sessionOf(actx) : null
      if (!triggers?.serializeReference) return text
      const sig = typeof AbortController === 'function' ? new AbortController().signal : undefined
      const spans = (await Promise.all(refs.map(async r => ({
        o: r.offset, l: r.length, t: await triggers.serializeReference(r.source, r.ref, sig),
      })))).toSorted((a, b) => a.o - b.o)
      let out = ''
      let pos = 0
      for (const s of spans) {
        if (s.o < pos) continue
        out += text.slice(pos, s.o) + s.t
        pos = s.o + s.l
      }
      return out + text.slice(pos)
    }

    function getSessionInput(ctx, sessionId) {
      const actx = ctx.sessions.scope?.(sessionId)
      if (!actx) return null
      try {
        return ctx.conversation?.input?.for(actx) ?? null
      } catch {
        return null
      }
    }

    function focusComposer(sessionInput) {
      if (!sessionInput || typeof sessionInput.focus !== 'function') return
      try { sessionInput.focus() } catch {}
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => {
          try { sessionInput.focus() } catch {}
        })
      }
    }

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
          if (!change) return
          if (change.kind === 'replace') {
            void entry.refresh()
            return
          }
          if (change.kind !== 'append' || !Array.isArray(change.entries)) return
          let needsRefresh = false
          let stateChanged = false
          let nextValue = entry.value
          for (const item of change.entries) {
            const event = item?.event
            if (!event) continue
            if (event.type === 'user/message') {
              if (event.surfaceOp !== undefined && event.surfaceOp !== 'append') {
                needsRefresh = true
              } else if (event.surfaceOp === 'append' && event.data?.source?.kind === 'user') {
                const messageId = event.data.id
                const msgText = textOfBlocks(event.data.content)
                if (typeof messageId === 'string') {
                  entry.messageTexts.set(messageId, msgText)
                  const ids = nextValue.inContextUserIds.includes(messageId)
                    ? nextValue.inContextUserIds
                    : [...nextValue.inContextUserIds, messageId]
                  nextValue = {
                    ...nextValue,
                    inContextUserIds: ids,
                    lastUserMessageId: messageId,
                    latestFailure: null,
                  }
                  stateChanged = true
                }
              }
            } else if (event.type === 'turn/start') {
              if (nextValue.latestFailure !== null) {
                nextValue = { ...nextValue, latestFailure: null }
                stateChanged = true
              }
            } else if (event.type === 'turn/end') {
              const reason = event.data?.reason
              if (reason?.kind === 'error') {
                needsRefresh = true
                if (nextValue.lastUserMessageId) {
                  const lastId = nextValue.lastUserMessageId
                  const msgText = nextValue.edited[lastId]?.text ?? entry.messageTexts.get(lastId) ?? ''
                  nextValue = {
                    ...nextValue,
                    latestFailure: {
                      errorSeq: event.seq,
                      code: typeof reason.error?.code === 'string' ? reason.error.code : 'UNKNOWN',
                      message: typeof reason.error?.message === 'string' ? reason.error.message : '',
                      lastUserMessageId: lastId,
                      messageText: msgText,
                      canRetry: true,
                    },
                  }
                  stateChanged = true
                }
              } else if (nextValue.latestFailure !== null) {
                nextValue = { ...nextValue, latestFailure: null }
                stateChanged = true
              }
            }
          }
          if (stateChanged) {
            entry.value = nextValue
            notifyStore(entry)
          }
          if (needsRefresh) void entry.refresh()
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
        entry = {
          value: EMPTY_STATE,
          hiddenRetryRpcIds: new Set(),
          messageTexts: new Map(),
          listeners: new Set(),
          flows: new Map(),
          generation: 0,
          bindingCleanup: null,
        }
        entry.refresh = () => {
          const generation = ++entry.generation
          return op({ action: 'list', sessionId }).then(v => {
            if (generation !== entry.generation) return
            const edited = v.edited ?? {}
            const hiddenRanges = Array.isArray(v.hiddenRanges) ? v.hiddenRanges : []
            const hiddenSeqs = Array.isArray(v.hiddenSeqs) ? v.hiddenSeqs : []
            const inContextUserIds = Array.isArray(v.inContextUserIds) ? v.inContextUserIds : []
            const userSnippets = v.userSnippets && typeof v.userSnippets === 'object' ? v.userSnippets : {}
            const lastUserMessageId = typeof v.lastUserMessageId === 'string' ? v.lastUserMessageId : null
            const latestFailure = v.latestFailure && v.latestFailure.canRetry ? v.latestFailure : null
            if (latestFailure?.lastUserMessageId && typeof latestFailure.messageText === 'string') {
              entry.messageTexts.set(latestFailure.lastUserMessageId, latestFailure.messageText)
            }
            for (const [id, item] of Object.entries(edited)) {
              if (typeof item?.text === 'string') entry.messageTexts.set(id, item.text)
            }
            entry.value = {
              edited,
              hiddenRanges,
              hiddenSeqs,
              inContextUserIds,
              userSnippets,
              lastUserMessageId,
              latestFailure,
              loaded: true,
            }
            syncAllFlows(ctx, sessionId, entry, true)
            notifyStore(entry)
          }).catch(() => {})
        }
        lists.set(sessionId, entry)
        ensureBinding(ctx, sessionId, entry)
        void entry.refresh()
      } else {
        ensureBinding(ctx, sessionId, entry)
      }
      return entry
    }

    function applyMutationResult(ctx, sessionId, messageId, text, originalText, result) {
      const store = lists.get(sessionId)
      if (!store) return
      if (typeof result?.continuationRpcId === 'string') store.hiddenRetryRpcIds.add(result.continuationRpcId)
      const hiddenRanges = result?.cleared && typeof result.originalSeq === 'number' && typeof result.seq === 'number'
        ? [...store.value.hiddenRanges, [result.originalSeq, result.seq]]
        : store.value.hiddenRanges
      let edited = store.value.edited
      const targetId = result?.messageId ?? messageId
      if (typeof targetId === 'string' && typeof text === 'string') {
        store.messageTexts.set(targetId, text)
        if (text !== originalText || edited[targetId] !== undefined) {
          const prevOrig = edited[targetId]?.originalText ?? (typeof originalText === 'string' ? originalText : undefined)
          edited = {
            ...edited,
            [targetId]: {
              text,
              ...(prevOrig !== undefined ? { originalText: prevOrig } : {}),
              inContext: true,
            },
          }
        }
      }
      let inContextUserIds = store.value.inContextUserIds
      if (result?.cleared && typeof targetId === 'string') {
        const idx = inContextUserIds.indexOf(targetId)
        if (idx >= 0) inContextUserIds = inContextUserIds.slice(0, idx + 1)
      }
      store.value = {
        ...store.value,
        edited,
        hiddenRanges,
        inContextUserIds,
        lastUserMessageId: inContextUserIds.at(-1) ?? store.value.lastUserMessageId,
        latestFailure: result?.cleared || result?.continued ? null : store.value.latestFailure,
      }
      syncAllFlows(ctx, sessionId, store, true)
      notifyStore(store)
      void store.refresh()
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
      syncFlow(ctx, flowEl, rec, sessionId, entry, rec.refs === 1)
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

    function Tip({ label, side = 'top', disabled = false, children }) {
      if (Tooltip) return h(Tooltip, { label, side, portal: true, disabled }, children)
      return children
    }
    function renderBtn({ variant = 'outline', size = 'sm', icon, ...rest }, ...children) {
      if (Button) return h(Button, { variant, size, icon, ...rest }, ...children)
      return h('button', { type: 'button', ...rest }, icon, ...children)
    }
    function EditIcon({ size = 15 } = {}) {
      if (IconEditOutlineRegular) return h(IconEditOutlineRegular, { size })
      return h('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4' }))
    }
    function CloseIcon({ size = 14 } = {}) {
      if (IconCloseOutlineRegular) return h(IconCloseOutlineRegular, { size })
      return h('svg', { viewBox: '0 0 14 14', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', 'aria-hidden': true },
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
    function RefreshIcon({ size = 15 } = {}) {
      if (IconRefreshOutlineRegular) return h(IconRefreshOutlineRegular, { size })
      return h('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M21 12a9 9 0 1 1-2.64-6.36L21 8' }), h('path', { d: 'M21 3v5h-5' }))
    }
    function WarningIcon({ size = 14 } = {}) {
      if (IconWarningOutlineRegular) return h(IconWarningOutlineRegular, { size })
      return h('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('circle', { cx: 12, cy: 12, r: 9 }), h('path', { d: 'M12 8v4m0 4h.01' }))
    }
    function getSubmitMeta(editState, draft, running, t) {
      if (!editState) return { canSubmit: false, disabledReason: '', label: '', hint: '', activeId: 'trim' }
      const activeId = editState.mode === 'clear' ? 'fork' : editState.clearLater ? 'trim' : 'text'
      const hint = editState.fork ? t(editState.fork.status) : t(activeId === 'fork' ? 'clearHint' : activeId === 'trim' ? 'clearLaterHint' : 'textOnlyHint')
      if (editState.busy) return { canSubmit: false, disabledReason: '', label: t('working'), hint, activeId }
      if (editState.loading || !editState.info) return { canSubmit: false, disabledReason: '', label: t('loading'), hint, activeId }
      const info = editState.info
      const label = editState.fork ? t('sendChild') : t(activeId === 'fork' ? 'submitClear' : activeId === 'trim' ? 'submitTrim' : 'submitKeep')
      let disabledReason = ''
      if (!draft.trim()) disabledReason = t('empty')
      else if (activeId !== 'fork') {
        if (!info.inContext) disabledReason = t('keepUnavailable')
        else if (running) disabledReason = t('agentBusy')
        else if (activeId === 'text' && draft === info.text) disabledReason = t('unchanged')
      }
      return { canSubmit: !disabledReason, disabledReason, label, hint, activeId }
    }
    function getLaterTurns(sessionId, messageId) {
      const store = lists.get(sessionId)
      const state = store?.value
      if (!state?.loaded) return []
      const idx = state.inContextUserIds.indexOf(messageId)
      if (idx < 0) return []
      return state.inContextUserIds.slice(idx + 1).map((id, offset) => {
        const text = state.edited[id]?.text ?? store.messageTexts.get(id)
        return {
          id,
          sessionId,
          turnNumber: idx + offset + 2,
          text,
          snippet: compactSnippet(text ?? state.userSnippets?.[id]),
        }
      })
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'uiWorkspace', 'uiConversation', 'conversation'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'en', EN), 'message-edit: en')
        ctx.effect(() => ctx.locale.register(NS, 'zh', ZH), 'message-edit: zh')
        const t = ctx.locale.bind(NS)
        ctx.effect(() => () => {
          for (const entry of editSessions.values()) {
            entry.inspectController?.abort()
            entry.inspectController = null
            entry.value = null
            for (const fn of entry.listeners) fn()
          }
          editSessions.clear()
          for (const entry of lists.values()) disposeStore(entry, true)
          lists.clear()
          if (typeof document !== 'undefined') {
            for (const el of document.querySelectorAll('[data-dme-editing]')) el.removeAttribute('data-dme-editing')
          }
        }, 'message-edit: edit cache')
        const useLocale = () => React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())

        function useEditsSelector(sessionId, selector) {
          const subscribe = React.useCallback(fn => {
            const store = editsStore(ctx, sessionId)
            store.listeners.add(fn)
            return () => {
              store.listeners.delete(fn)
              maybeDisposeStore(sessionId, store)
            }
          }, [sessionId])
          return React.useSyncExternalStore(subscribe, () => selector(lists.get(sessionId)?.value ?? EMPTY_STATE))
        }

        function useEditState(sessionId) {
          const subscribe = React.useCallback(fn => {
            const entry = editEntryOf(sessionId)
            entry.listeners.add(fn)
            return () => {
              entry.listeners.delete(fn)
              maybeDisposeEditEntry(sessionId, entry)
            }
          }, [sessionId])
          return React.useSyncExternalStore(subscribe, () => editSessions.get(sessionId)?.value ?? null)
        }

        function startEdit(sessionId, messageId, fallbackText) {
          loadEditor()?.catch(() => {})
          const entry = editEntryOf(sessionId)
          if (entry.value?.busy) return
          const sessionInput = getSessionInput(ctx, sessionId)
          const savedDraft = entry.value !== null
            ? entry.value.savedDraft
            : (sessionInput?.draftSnapshot ?? sessionInput?.state?.getSnapshot?.()?.draft ?? '')
          entry.inspectController?.abort()
          const controller = new AbortController()
          entry.inspectController = controller
          const store = editsStore(ctx, sessionId)
          const knownText = typeof fallbackText === 'string'
            ? fallbackText
            : (store.value.edited[messageId]?.text ?? store.messageTexts.get(messageId) ?? '')
          setEditValue(sessionId, {
            sessionId,
            messageId,
            snippet: compactSnippet(knownText),
            savedDraft,
            loading: true,
            info: null,
            mode: 'keep',
            clearLater: true,
            showDiff: false,
            confirming: false,
            confirmCount: 0,
            busy: false,
            error: '',
          })
          if (sessionInput) {
            sessionInput.setDraft(knownText)
            focusComposer(sessionInput)
          }
          op({ action: 'inspect', sessionId, messageId }, controller.signal).then(info => {
            if (controller.signal.aborted) return
            const cur = editSessions.get(sessionId)?.value
            if (!cur || cur.messageId !== messageId) return
            const nextMode = info.inContext ? 'keep' : 'clear'
            const liveInput = getSessionInput(ctx, sessionId)
            if (liveInput && liveInput.state?.getSnapshot?.()?.draft === knownText && info.text !== knownText) {
              liveInput.setDraft(info.text)
              const active = typeof document !== 'undefined' ? document.activeElement : null
              const focusMoved = active instanceof Element
                && active !== document.body
                && !active.closest('[data-composer-card], [data-dme-edit-bar]')
                && Boolean(
                  active.closest('[role="dialog"], [role="menu"], [data-menu-popup], [role="listbox"]')
                  || active.matches('input, textarea, select, [contenteditable="true"], [contenteditable=""]'),
                )
              if (!focusMoved) focusComposer(liveInput)
            }
            setEditValue(sessionId, {
              ...cur,
              loading: false,
              info,
              snippet: compactSnippet(info.text),
              mode: nextMode,
              clearLater: true,
              confirming: false,
              confirmCount: 0,
              error: '',
            })
          }).catch(error => {
            if (controller.signal.aborted) return
            const cur = editSessions.get(sessionId)?.value
            if (!cur || cur.messageId !== messageId) return
            setEditValue(sessionId, { ...cur, loading: false, error: error.message })
          })
        }

        function cancelEdit(sessionId, { refocus = true } = {}) {
          const entry = editSessions.get(sessionId)
          const cur = entry?.value
          if (!cur || cur.busy) return
          entry.inspectController?.abort()
          entry.inspectController = null
          const sessionInput = getSessionInput(ctx, sessionId)
          setEditValue(sessionId, null)
          if (sessionInput) {
            sessionInput.setDraft(cur.savedDraft)
            if (refocus) focusComposer(sessionInput)
          }
        }

        function patchEdit(sessionId, patch) {
          const cur = editSessions.get(sessionId)?.value
          if (!cur || cur.busy) return
          const resetConfirm = ('mode' in patch || 'clearLater' in patch) && !('confirming' in patch)
          setEditValue(sessionId, { ...cur, ...(resetConfirm ? { confirming: false } : {}), ...patch })
        }

        async function openChild(sessionId) {
          const cur = editSessions.get(sessionId)?.value
          if (!cur?.fork?.childId || cur.busy) return
          setEditValue(sessionId, { ...cur, busy: true })
          try {
            await ctx.uiWorkspace.openSession(cur.fork.childId)
            if (cur.fork.status === 'forkSent') {
              setEditValue(sessionId, null)
              getSessionInput(ctx, sessionId)?.setDraft(cur.savedDraft)
            } else {
              setEditValue(sessionId, { ...cur, fork: { ...cur.fork, opened: true } })
            }
          } catch (error) {
            setEditValue(sessionId, { ...cur, error: error.message })
          }
        }

        async function submitEdit(sessionId, running, { confirmed = false, verified = false } = {}) {
          const cur = editSessions.get(sessionId)?.value
          if (!cur || cur.busy || cur.loading || !cur.info) return
          if (!confirmed && cur.confirming) return
          if (cur.fork && cur.fork.status !== 'forkPending'
            && !(verified && cur.fork.status === 'forkCheck' && cur.fork.opened)) return
          const sessionInput = getSessionInput(ctx, sessionId)
          const draft = sessionInput?.state?.getSnapshot?.()?.draft ?? ''
          const { canSubmit, disabledReason } = getSubmitMeta(cur, draft, running, t)
          if (!canSubmit && !(verified && draft.trim())) {
            patchEdit(sessionId, { confirming: false, error: disabledReason })
            if (!draft.trim()) focusComposer(sessionInput)
            return
          }
          const storeState = lists.get(sessionId)?.value
          const liveIdx = storeState?.loaded ? storeState.inContextUserIds.indexOf(cur.messageId) : -1
          const liveLaterCount = liveIdx >= 0 ? Math.max(0, storeState.inContextUserIds.length - 1 - liveIdx) : 0
          const laterUserCount = Math.max(cur.info.laterUserCount ?? 0, liveLaterCount)
          if (!confirmed && cur.mode === 'keep' && cur.clearLater && laterUserCount > 0) {
            setEditValue(sessionId, { ...cur, confirming: true, confirmCount: laterUserCount, error: '' })
            return
          }
          let fork = cur.fork
          setEditValue(sessionId, { ...cur, confirming: false, busy: true, error: '' })
          try {
            const text = await serializeDraftForSubmit(ctx, sessionId, sessionInput)
            if (cur.mode === 'keep') {
              const result = await op({
                action: 'rewrite',
                sessionId,
                messageId: cur.messageId,
                text,
                clearLater: cur.clearLater,
                autoContinue: cur.clearLater,
              })
              applyMutationResult(ctx, sessionId, cur.messageId, text, cur.info.originalText, result)
            } else {
              if (!fork) {
                fork = { status: 'forkUnknown' }
                const result = await op({
                  action: 'fork', sessionId, messageId: cur.messageId,
                  title: forkTitle(ctx.sessions.list.getSnapshot(), sessionId),
                })
                if (result.unavailable) {
                  fork = null
                  throw new Error(t('forkUnavailable'))
                }
                fork = { childId: result.childId, status: 'forkPending' }
                await ctx.sessions.refresh()
                if (result.error) throw new Error(result.error)
              }
              const { childId } = fork
              if (!childId) throw new Error(t('forkUnknown'))
              fork = { childId, status: 'forkCheck' }
              await op({ action: 'send', sessionId: childId, sourceSessionId: sessionId, messageId: cur.messageId, text })
              fork = { childId, status: 'forkSent' }
              await ctx.uiWorkspace.openSession(childId)
            }
            const entry = editSessions.get(sessionId)
            if (entry?.value?.messageId === cur.messageId) {
              entry.inspectController?.abort()
              entry.inspectController = null
              setEditValue(sessionId, null)
              getSessionInput(ctx, sessionId)?.setDraft(cur.savedDraft)
            }
          } catch (error) {
            const latest = editSessions.get(sessionId)?.value
            if (latest && latest.messageId === cur.messageId) {
              if (fork?.status === 'forkUnknown') void ctx.sessions.refresh().catch(() => {})
              if (fork?.status === 'forkCheck' && error.notSent) fork = { ...fork, status: 'forkPending' }
              setEditValue(sessionId, { ...latest, fork, busy: false, error: error.message })
            }
          }
        }

        async function executeRetry(sessionId, messageId) {
          const editing = editSessions.get(sessionId)?.value
          if (editing && !editing.busy) cancelEdit(sessionId, { refocus: false })
          const result = await op({
            action: 'retry',
            sessionId,
            ...(typeof messageId === 'string' && messageId ? { messageId } : {}),
          })
          applyMutationResult(ctx, sessionId, result.messageId ?? messageId, null, null, result)
          return result
        }

        function EditPlaceholder({ sessionId }) {
          useLocale()
          const editing = Boolean(useEditState(sessionId))
          return editing ? t('editPlaceholder') : null
        }

        let editorViews = null
        let editorPromise = null
        const editorListeners = new Set()
        ctx.effect(() => () => { editorListeners.clear() }, 'message-edit: editor chunk listeners')
        const initEditor = mod => {
          if (!editorViews) {
            editorViews = mod.createEditorViews({
              ctx, t, op, getSubmitMeta, getLaterTurns, getSessionInput, focusComposer,
              patchEdit, submitEdit, cancelEdit, openChild,
              Tip, renderBtn, EditIcon, RefreshIcon, CheckIcon,
            })
          }
          return editorViews
        }
        const loadEditor = () => {
          if (editorViews) return Promise.resolve(editorViews)
          if (!editorPromise && typeof require.async === 'function') {
            editorPromise = require.async('./client.editor.js').then(mod => {
              const built = initEditor(mod)
              for (const fn of editorListeners) fn()
              return built
            }, err => {
              editorPromise = null
              throw err
            })
          }
          return editorPromise
        }
        function EditorViewLoader({ viewName, fallback = null, props }) {
          const [, setTick] = React.useState(0)
          React.useEffect(() => {
            const onReady = () => setTick(n => n + 1)
            editorListeners.add(onReady)
            if (!editorViews) loadEditor()?.catch(() => {})
            return () => { editorListeners.delete(onReady) }
          }, [])
          return editorViews ? h(editorViews[viewName], props) : fallback
        }
        function LazyEditorView({ viewName, fallback = null, ...props }) {
          if (typeof require.syncChunk === 'function') {
            return h(initEditor(require.syncChunk('./client.editor.js'))[viewName], props)
          }
          return editorViews ? h(editorViews[viewName], props) : h(EditorViewLoader, { viewName, fallback, props })
        }

        function ComposerDock({ sessionId, useSession, useInput }) {
          useLocale()
          const dockRef = React.useRef(null)
          const anchorRef = React.useRef(null)
          const editState = useEditState(sessionId)
          const latestFailure = useEditsSelector(sessionId, state => state.latestFailure)
          const lastUserMessageId = useEditsSelector(sessionId, state => state.inContextUserIds.at(-1) ?? null)
          const running = useSession(s => s.running) ?? false
          const removed = useSession(s => s.removed) ?? false
          const submissionPending = useSession(s => (s.pendingSubmissions?.length ?? 0) > 0) ?? false
          const draft = useInput(s => s.draft) ?? ''
          const [dismissedSeq, setDismissedSeq] = React.useState(null)
          const [retryBusy, setRetryBusy] = React.useState(false)
          const [retryError, setRetryError] = React.useState('')

          React.useEffect(() => {
            setDismissedSeq(null)
            setRetryBusy(false)
            setRetryError('')
          }, [sessionId])

          React.useEffect(() => {
            setRetryError('')
          }, [latestFailure?.errorSeq])

          const prevDraftRef = React.useRef({ sessionId, draft })
          React.useEffect(() => {
            const prev = prevDraftRef.current
            prevDraftRef.current = { sessionId, draft }
            if (prev.sessionId !== sessionId || prev.draft === draft) return
            if (!editState?.error) return
            patchEdit(sessionId, { error: '' })
          }, [sessionId, draft])

          const submitRef = React.useRef(() => {})
          const cancelRef = React.useRef(() => {})
          submitRef.current = () => submitEdit(sessionId, running)
          cancelRef.current = () => cancelEdit(sessionId)

          React.useEffect(() => {
            if (running && editState?.confirming) patchEdit(sessionId, { confirming: false })
          }, [sessionId, running, editState?.confirming])

          React.useEffect(() => {
            if (Modal || !editState?.confirming) return undefined
            const onKey = e => {
              if (e.isComposing || e.keyCode === 229) return
              if (e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
                if (!editState.busy) {
                  patchEdit(sessionId, { confirming: false })
                  focusComposer(getSessionInput(ctx, sessionId))
                }
              }
            }
            document.addEventListener('keydown', onKey, true)
            return () => document.removeEventListener('keydown', onKey, true)
          }, [sessionId, editState?.confirming, editState?.busy])

          const isVisibleOverlayEl = el => {
            if (!el || typeof el !== 'object') return false
            if (el.hidden || el.getAttribute?.('aria-hidden') === 'true') return false
            if (el.closest?.('[hidden], [inert], [aria-hidden="true"]')) return false
            if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
              try {
                const cs = window.getComputedStyle(el)
                if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return false
              } catch {}
            }
            if (typeof el.getClientRects === 'function' && typeof el.getBoundingClientRect === 'function') {
              const rects = el.getClientRects()
              if (!rects || rects.length === 0) return false
              const rect = el.getBoundingClientRect()
              if (rect && rect.width <= 0 && rect.height <= 0) return false
            }
            return true
          }

          const hasVisibleOverlay = selector => {
            if (typeof document === 'undefined') return false
            if (typeof document.querySelectorAll === 'function') {
              for (const el of document.querySelectorAll(selector)) {
                if (isVisibleOverlayEl(el)) return true
              }
              return false
            }
            return isVisibleOverlayEl(document.querySelector(selector))
          }

          const editing = editState !== null
          React.useEffect(() => {
            if (editing || running || removed || draft !== '') return undefined
            const onArrowUp = e => {
              if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return
              if (e.key !== 'ArrowUp' || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
              if (hasVisibleOverlay('dialog[open],[role="dialog"][aria-modal="true"],[role="alertdialog"][aria-modal="true"],[role="dialog"],[data-menu-popup],[role="menu"],[role="listbox"]')) return
              const el = e.target
              const inputEl = el instanceof HTMLElement ? el.closest('[data-composer-input]') : null
              if (!inputEl || !(el.isContentEditable || el.closest('input,textarea,[contenteditable="true"]'))) return
              const ownSeat = (dockRef.current ?? anchorRef.current)?.closest('[data-composer-seat]')
              if (!ownSeat || ownSeat !== inputEl.closest('[data-composer-seat]')) return
              if (inputEl.getAttribute('aria-expanded') === 'true' || inputEl.closest('[data-composer-card]')?.querySelector('[aria-haspopup][aria-expanded="true"]')) return
              const actx = ctx.sessions.scope(sessionId)
              if (actx && ctx.get('inputTriggers')?.sessionOf(actx)?.menu?.getSnapshot?.()?.open) return
              if ((getSessionInput(ctx, sessionId)?.state?.getSnapshot?.()?.draft ?? '') !== '') return
              if ('selectionStart' in inputEl) {
                if (inputEl.value !== '' || inputEl.selectionStart !== 0 || inputEl.selectionEnd !== 0) return
              } else {
                if ((inputEl.textContent ?? '').replace(/\u200B/g, '') !== '') return
                const sel = window.getSelection?.()
                if (sel && (!sel.isCollapsed || sel.anchorOffset !== 0)) return
              }
              const msgEls = lastUserMessageId
                ? null
                : ownSeat.closest('[data-conversation-content]')?.querySelectorAll('[data-dme-message-id]')
              const targetId = lastUserMessageId
                ?? (msgEls && msgEls.length > 0 ? msgEls[msgEls.length - 1]?.getAttribute('data-dme-message-id') : null)
              if (!targetId) return
              e.preventDefault()
              e.stopPropagation()
              startEdit(sessionId, targetId)
            }
            document.addEventListener('keydown', onArrowUp, true)
            return () => document.removeEventListener('keydown', onArrowUp, true)
          }, [sessionId, editing, running, removed, draft, lastUserMessageId])

          React.useEffect(() => {
            if (!editing) return
            const seat = dockRef.current?.closest('[data-composer-seat]')
            const card = seat?.querySelector('[data-composer-card]')
            if (!card) return
            card.setAttribute('data-dme-editing', '')
            let composing = false
            let composingUntil = 0
            const onCompStart = () => { composing = true }
            const onCompEnd = () => { composing = false; composingUntil = Date.now() + 10 }
            const isIme = e => Boolean(
              e.isComposing
              || e.keyCode === 229
              || composing
              || Date.now() < composingUntil
              || card.querySelector('[data-composer-input]')?.hasAttribute('data-composer-composing'),
            )
            const getTriggers = () => {
              const actx = ctx.sessions.scope(sessionId)
              return actx && ctx.get('inputTriggers')?.sessionOf(actx)
            }
            const hasBlockingOverlay = (rootCard, triggers) => Boolean(
              triggers?.menu?.getSnapshot?.()?.open
              || hasVisibleOverlay('dialog[open], [role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], [role="dialog"], [data-menu-popup], [role="menu"], [role="listbox"]')
              || rootCard?.querySelector('[data-composer-input][aria-expanded="true"], [aria-haspopup][aria-expanded="true"]'),
            )
            const onKeyDown = e => {
              if (e.defaultPrevented || isIme(e)) return
              const target = e.target
              const inInput = target instanceof Element && Boolean(target.closest('[data-composer-input]'))
              if (e.key === 'Enter' && inInput) {
                if (e.altKey || e.getModifierState?.('AltGraph')) return
                if (e.shiftKey && !e.ctrlKey && !e.metaKey) return
                if (e.shiftKey && (e.ctrlKey || e.metaKey)) return
                if (e.ctrlKey && e.metaKey) return
                if (hasVisibleOverlay('dialog[open], [role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], [role="dialog"], [data-menu-popup], [role="menu"]')) return
                const triggers = getTriggers()
                const menuOpenNow = Boolean(triggers?.menu?.getSnapshot?.()?.open)
                e.preventDefault()
                e.stopPropagation()
                e.stopImmediatePropagation()
                if (triggers && triggers.arbitrate('enter', false) !== 'pass') return
                if (menuOpenNow
                  || hasVisibleOverlay('[role="listbox"]')
                  || card.querySelector('[data-composer-input][aria-expanded="true"], [aria-haspopup][aria-expanded="true"]')) return
                if (!e.repeat) void submitRef.current()
                return
              }
              if (e.key === 'Escape') {
                if (hasBlockingOverlay(card, getTriggers())) return
                e.preventDefault()
                e.stopPropagation()
                e.stopImmediatePropagation()
                cancelRef.current()
              }
            }
            card.addEventListener('compositionstart', onCompStart, true)
            card.addEventListener('compositionend', onCompEnd, true)
            card.addEventListener('keydown', onKeyDown, true)
            return () => {
              card.removeAttribute('data-dme-editing')
              card.removeEventListener('compositionstart', onCompStart, true)
              card.removeEventListener('compositionend', onCompEnd, true)
              card.removeEventListener('keydown', onKeyDown, true)
            }
          }, [sessionId, editing])

          if (editState !== null) {
            return h(LazyEditorView, {
              viewName: 'EditDockView',
              fallback: h('div', { ref: dockRef, className: 'dme-dock', 'data-dme-edit-bar': '' }),
              sessionId,
              editState,
              draft,
              running,
              dockRef,
              hasVisibleOverlay,
            })
          }

          const showFailure = Boolean(latestFailure?.canRetry)
            && !running
            && !removed
            && !submissionPending
            && dismissedSeq !== latestFailure.errorSeq

          if (!showFailure) return h('span', { ref: anchorRef, className: 'dme-anchor', 'aria-hidden': true })

          const onRetryLast = async () => {
            if (retryBusy) return
            setRetryBusy(true)
            setRetryError('')
            try {
              await executeRetry(sessionId, latestFailure.lastUserMessageId)
            } catch (error) {
              setRetryError(error.message)
            } finally {
              setRetryBusy(false)
            }
          }

          return h('div', { ref: dockRef, className: 'dme-dock', 'data-dme-recovery-bar': '' },
            h('div', { className: 'dme-panel dme-panel-failure', role: 'region', 'aria-label': t('failureBanner') },
              h('div', { className: 'dme-bar-head' },
                h('div', { className: 'dme-failure-lead' },
                  h('span', { className: 'dme-failure-icon', 'aria-hidden': true }, h(WarningIcon, { size: 14 })),
                  h('span', { className: 'dme-failure-text', title: t('failureBanner') }, t('failureBanner')),
                  latestFailure.code && latestFailure.code !== 'UNKNOWN'
                    ? h('code', { className: 'dme-failure-code' }, latestFailure.code)
                    : null),
                h('div', { className: 'dme-bar-actions' },
                  renderBtn({
                    variant: 'primary',
                    size: 'sm',
                    className: 'dme-retry-primary',
                    disabled: retryBusy,
                    icon: h(RefreshIcon, { size: 13 }),
                    onClick: () => void onRetryLast(),
                  }, retryBusy ? t('retrying') : t('retryLast')),
                  renderBtn({
                    variant: 'outline',
                    size: 'sm',
                    className: 'dme-retry-edit',
                    disabled: retryBusy,
                    icon: h(EditIcon, { size: 13 }),
                    onClick: () => startEdit(sessionId, latestFailure.lastUserMessageId, latestFailure.messageText),
                  }, t('editAndRetry')),
                  h(Tip, { label: t('close'), side: 'top' },
                    renderBtn({
                      variant: 'ghost',
                      size: 'sm',
                      className: 'dme-dismiss-btn',
                      disabled: retryBusy,
                      'aria-label': t('close'),
                      onClick: () => setDismissedSeq(latestFailure.errorSeq),
                    }, h(CloseIcon, { size: 13 }))))),
              retryError
                ? h('p', { className: 'dme-error dme-dock-error', role: 'alert' }, retryError)
                : null))
        }

        function EditAction({ sessionId, messageId }) {
          useLocale()
          const editState = useEditState(sessionId)
          const active = editState?.messageId === messageId
          return h(Tip, { label: active ? t('editing') : t('editHint'), side: 'top' },
            renderBtn({
              variant: 'ghost',
              size: 'sm',
              className: active ? 'dme-action is-active' : 'dme-action',
              'aria-label': t('editHint'),
              'aria-pressed': active,
              onClick: () => {
                if (active) cancelEdit(sessionId)
                else startEdit(sessionId, messageId)
              },
            }, h(EditIcon)))
        }

        function RetryAction({ sessionId, messageId, useSession }) {
          useLocale()
          const running = useSession(s => s.running) ?? false
          const loaded = useEditsSelector(sessionId, state => state.loaded)
          const idx = useEditsSelector(sessionId, state => state.inContextUserIds.indexOf(messageId))
          const count = useEditsSelector(sessionId, state => state.inContextUserIds.length)
          const inContext = !loaded || idx >= 0
          const laterCount = idx >= 0 ? Math.max(0, count - 1 - idx) : 0
          const [confirming, setConfirming] = React.useState(false)
          const [busy, setBusy] = React.useState(false)
          const wrapRef = React.useRef(null)

          React.useEffect(() => {
            setConfirming(false)
            setBusy(false)
          }, [sessionId, messageId])

          React.useEffect(() => {
            if ((running || !inContext) && confirming) setConfirming(false)
          }, [running, inContext, confirming])

          React.useEffect(() => {
            if (Modal || !confirming) return undefined
            const onPointerDown = e => {
              if (wrapRef.current && !wrapRef.current.contains(e.target)) setConfirming(false)
            }
            const onKeyDown = e => {
              if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return
              if (document.querySelector('[role="dialog"][aria-modal="true"], [data-menu-popup], [role="menu"]')) return
              if (e.key === 'Escape') {
                e.preventDefault()
                e.stopPropagation()
                setConfirming(false)
              }
            }
            document.addEventListener('pointerdown', onPointerDown, true)
            document.addEventListener('keydown', onKeyDown, true)
            return () => {
              document.removeEventListener('pointerdown', onPointerDown, true)
              document.removeEventListener('keydown', onKeyDown, true)
            }
          }, [confirming])

          const runRetry = async () => {
            if (busy || running || !inContext) return
            setBusy(true)
            setConfirming(false)
            try {
              await executeRetry(sessionId, messageId)
            } catch (error) {
              const sessionInput = getSessionInput(ctx, sessionId)
              sessionInput?.notify?.('error', error.message)
            } finally {
              setBusy(false)
            }
          }

          const promptText = !loaded || laterCount === 0
            ? t('retryConfirmUnknown')
            : laterCount === 1
              ? t('retryConfirmOne')
              : t('retryConfirm', { n: laterCount })
          const confirmDesc = !loaded || laterCount === 0
            ? t('retryConfirmDescUnknown')
            : laterCount === 1
              ? t('retryConfirmDescOne')
              : t('retryConfirmDesc', { n: laterCount })
          const closeRetryConfirm = () => {
            if (!busy) setConfirming(false)
          }

          if (confirming && !Modal) {
            return h(LazyEditorView, {
              viewName: 'RetryConfirmInline',
              sessionId,
              messageId,
              wrapRef,
              promptText,
              busy,
              running,
              runRetry,
              closeRetryConfirm,
            })
          }

          const disabled = busy || running || !inContext
          const tipLabel = !inContext
            ? t('retryUnavailable')
            : running
              ? t('retryBusyHint')
              : t('retryHint')

          return h(React.Fragment, null,
            h(Tip, { label: tipLabel, side: 'top' },
              renderBtn({
                variant: 'ghost',
                size: 'sm',
                className: 'dme-action',
                'aria-label': t('retryHint'),
                disabled,
                onClick: () => {
                  if (!loaded || laterCount > 0) {
                    loadEditor()?.catch(() => {})
                    setConfirming(true)
                  } else {
                    void runRetry()
                  }
                },
              }, h(RefreshIcon))),
            confirming && Modal
              ? h(LazyEditorView, {
                viewName: 'RetryConfirmModal',
                sessionId,
                messageId,
                promptText,
                confirmDesc,
                busy,
                running,
                runRetry,
                closeRetryConfirm,
              })
              : null)
        }

        function UserMessage({ node, sessionId, loadImage, renderFactorySlot, renderSlotChain, renderSlot }) {
          useLocale()
          const rowRef = React.useRef(null)
          const data = node?.data ?? {}
          const messageId = data.messageId
          const edited = useEditsSelector(sessionId, state => state.edited[messageId])
          const laterHidden = useEditsSelector(sessionId, state => typeof node.anchorSeq === 'number'
            && state.hiddenRanges.some(([after, before]) => after === node.anchorSeq || before === node.anchorSeq))
          const isEditingThis = useEditState(sessionId)?.messageId === messageId
          React.useLayoutEffect(() => {
            const seat = rowRef.current?.closest('[data-chat-node-key]')
            const flowEl = rowRef.current?.closest('[data-slot="conversation.chat.flow"]') ?? seat?.parentElement
            if (!flowEl) return
            return attachFlow(ctx, sessionId, flowEl)
          }, [sessionId])
          const [copied, setCopied] = React.useState(false)
          const [copyError, setCopyError] = React.useState(false)
          const [diffModalOpen, setDiffModalOpen] = React.useState(false)
          const [diffHistory, setDiffHistory] = React.useState({ loading: false, originalText: null, error: '' })
          const content = React.useMemo(() => {
            const texts = [], attachments = [], extraBlocks = []
            for (const block of (Array.isArray(data.content) ? data.content : [])) {
              if (block.type === 'text' && typeof block.text === 'string') texts.push(block.text)
              else if (block.type === 'image' && block.attachment) attachments.push({ type: 'image', image: { attachment: block.attachment } })
              else if (block.type === 'file' && block.attachment) attachments.push({ type: 'file', file: block.attachment })
              else extraBlocks.push(block)
            }
            return { text: edited?.text ?? texts.join(''), attachments, extraBlocks, referenceLabels: data.referenceLabels }
          }, [data.content, data.referenceLabels, edited?.text])
          React.useEffect(() => {
            if (typeof messageId !== 'string') return
            const store = lists.get(sessionId)
            if (store) store.messageTexts.set(messageId, content.text)
          }, [sessionId, messageId, content.text])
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
          const validTime = Number.isFinite(date.getTime())
          const clock = !validTime
            ? ''
            : date.toDateString() === new Date().toDateString()
              ? date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : date.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
          React.useEffect(() => {
            if (!diffModalOpen || !edited) return undefined
            if (typeof edited.originalText === 'string') {
              setDiffHistory({ loading: false, originalText: edited.originalText, error: '' })
              return undefined
            }
            let alive = true
            setDiffHistory({ loading: true, originalText: null, error: '' })
            op({ action: 'inspect', sessionId, messageId })
              .then(info => { if (alive) setDiffHistory({ loading: false, originalText: info.originalText ?? '', error: '' }) })
              .catch(error => { if (alive) setDiffHistory({ loading: false, originalText: null, error: error?.message || 'Error' }) })
            return () => { alive = false }
          }, [diffModalOpen, sessionId, messageId, edited?.originalText])

          const editedDiffModal = diffModalOpen && edited && Modal
            ? h(LazyEditorView, {
              viewName: 'EditedDiffModal',
              diffHistory,
              editedText: edited.text,
              contentText: content.text,
              onClose: () => setDiffModalOpen(false),
            })
            : null

          return h('div', {
            ref: rowRef,
            className: 'dme-row',
            'data-dme-message-id': messageId,
            'data-dme-editing-msg': isEditingThis ? '' : undefined,
          },
          renderSlotChain?.('message-edit.user.before', { source: data.source, kind: node?.kind }, { fallback: null }) ?? null,
          renderFactorySlot?.('conversation.chat.user.content', { content, facts, interactive: true, loadImage }) ?? null,
          h('div', { className: 'dme-actions' },
            isEditingThis ? h('span', { className: 'dme-badge dme-badge-editing' }, t('editing')) : null,
            edited
              ? h(Tip, { label: t('editedHint'), side: 'top' },
                h('button', {
                  type: 'button',
                  className: 'dme-badge dme-badge-btn',
                  onClick: () => {
                    loadEditor()?.catch(() => {})
                    setDiffModalOpen(true)
                  },
                }, t('edited'), edited.inContext ? '' : ` ${t('compacted')}`))
              : null,
            laterHidden
              ? h(Tip, { label: t('laterHiddenHint'), side: 'top' },
                h('span', { className: 'dme-badge-tip' },
                  PrimTag
                    ? h(PrimTag, { tone: 'neutral' }, t('laterHidden'))
                    : h('span', { className: 'dme-badge dme-badge-hidden' }, t('laterHidden'))))
              : null,
            validTime ? h(Tip, { label: date.toLocaleString(), side: 'top' }, h('time', { className: 'dme-time', dateTime: date.toISOString() }, clock)) : null,
            h(Tip, { label: t(copied ? 'copied' : 'copy'), side: 'top' },
              renderBtn({ variant: 'ghost', size: 'sm', className: 'dme-action', onClick: copy, 'aria-label': t(copied ? 'copied' : 'copy') },
                copied ? h(CheckIcon) : h(CopyIcon))),
            messageId !== undefined ? (renderSlot?.('message-edit.user-actions', { messageId }) ?? null) : null),
          copyError ? h('p', { className: 'dme-error', role: 'alert' }, t('copyFailed')) : null,
          editedDiffModal)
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
        ctx.slots.inject('conversation.chat.user-actions', () => ctx.slots.register({
          name: 'conversation.chat.user-actions', id: 'message-retry', order: 15,
        }, RetryAction))
        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
          name: 'conversation.input.dock', id: 'message-edit', order: 30,
        }, ComposerDock))
        ctx.slots.inject('conversation.input.placeholder', () => ctx.slots.register({
          name: 'conversation.input.placeholder',
          priority: -10,
          select: ({ sessionId }) => (editSessions.get(sessionId)?.value ? true : null),
        }, EditPlaceholder))
        ctx.slots.inject('message-edit.user-actions', () => mirrorSlot(ctx, 'conversation.chat.user-actions', 'message-edit.user-actions'))
        ctx.slots.inject('message-edit.user.before', () => mirrorSlot(ctx, 'conversation.chat.user.before', 'message-edit.user.before'))
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.dme-anchor{display:none}
.dme-row{display:flex;flex-direction:column;align-items:flex-end;gap:6px;border-radius:var(--dsw-radius-md,12px);transition:background 120ms ease}
.dme-row[data-dme-editing-msg]{outline:1px solid var(--dsw-alias-state-business-primary);outline-offset:4px}
.dme-row[data-dme-flash]{animation:dme-flash 150ms ease}
@keyframes dme-flash{0%{background:var(--dsw-alias-interactive-bg-active)}100%{background:transparent}}
.dme-actions{display:flex;align-items:center;justify-content:flex-end;flex-wrap:wrap;gap:6px;min-height:calc(28px + var(--dsh-content-font-delta,0px));color:var(--dsw-alias-label-tertiary)}
.dme-time,.dme-badge{font-size:var(--dsh-content-font-size-secondary,13px);line-height:24px;font-variant-numeric:tabular-nums;white-space:nowrap}
.dme-badge-editing{padding:0 7px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-label-primary-bluish);font-size:12px;font-weight:500;line-height:20px}
.dme-time{padding-right:8px}
.dme-action.dme-action{display:inline-flex;align-items:center;justify-content:center;width:calc(28px + var(--dsh-content-font-delta,0px));height:calc(28px + var(--dsh-content-font-delta,0px));padding:6px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:inherit;cursor:pointer}
.dme-action.dme-action:disabled{cursor:default}
.dme-action.is-active{background:var(--dsw-alias-interactive-bg-active);color:var(--dsw-alias-state-business-primary)}
.dme-action svg{flex:none;width:calc(15px + var(--dsh-content-font-delta,0px));height:calc(15px + var(--dsh-content-font-delta,0px))}
.dme-row[data-dme-editing-msg] .dme-actions,.dme-actions:has(.dme-retry-confirm){opacity:1}
@media(hover:hover){.dme-action.dme-action:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
[data-actions-reveal='hover'] .dme-actions,[data-dme-not-last] .dme-actions{opacity:0;transition:opacity 80ms ease}
[data-actions-reveal='hover']:is(:hover,:focus-within) .dme-actions,[data-dme-not-last]:is(:hover,:focus-within) .dme-actions,.dme-row[data-dme-editing-msg] .dme-actions,.dme-actions:has(.dme-retry-confirm){opacity:1}}
[data-dme-hidden]{display:none!important}
[data-composer-card][data-dme-editing]{--dsw-elevation-stroke-color:var(--dsw-alias-state-business-primary)}
[data-composer-card][data-dme-editing] > div > div:not([data-slot]) > button[aria-busy]:not(:has(rect)){display:none!important}
.dme-dock{container-type:inline-size;box-sizing:border-box;flex:none;width:calc(100% - var(--dsh-composer-side-clearance,16px) - var(--dsh-composer-side-clearance,16px) - var(--dsh-composer-dock-inset,12px) - var(--dsh-composer-dock-inset,12px));max-width:calc(var(--dsh-composer-card-max-width,820px) - var(--dsh-composer-dock-inset,12px) - var(--dsh-composer-dock-inset,12px));margin:0 auto calc(0px - var(--dsh-composer-stack-gap,8px) - 3px);padding:0 var(--dsh-composer-dock-inset,12px)}
.dme-panel{position:relative;overflow:hidden;box-sizing:border-box;width:100%;padding:8px 10px 9px;border:0;border-radius:var(--dsw-radius-lg,16px) var(--dsw-radius-lg,16px) 0 0;background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-card-fill));--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-soft);display:flex;flex-direction:column;gap:7px;color:var(--dsw-alias-label-primary)}
.dme-panel-failure{--dsw-elevation-stroke-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 40%,var(--dsw-alias-border-l2))}
.dme-bar-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.dme-bar-actions{display:flex;align-items:center;flex:none;gap:6px}
.dme-retry-primary.dme-retry-primary,.dme-retry-edit.dme-retry-edit{height:26px;padding:0 10px;font-size:12px}
.dme-dismiss-btn.dme-dismiss-btn{width:26px;height:26px;padding:0;color:var(--dsw-alias-label-tertiary)}
.dme-failure-lead{display:flex;align-items:center;gap:7px;flex:1 1 auto;min-width:0}
.dme-failure-icon{display:inline-flex;flex:none;color:var(--dsw-alias-state-error-primary)}
.dme-failure-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-primary)}
.dme-failure-code{flex:none;padding:0 5px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);font-size:11px;line-height:18px;font-variant-numeric:tabular-nums}
.dme-error{margin:0;padding:6px 10px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:1.45;overflow-wrap:anywhere}
.dme-dock-error{margin-top:0}
.dme-badge-tip{display:inline-flex;align-items:center;cursor:help}
.dme-badge-hidden{padding:1px 8px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:11px;font-weight:500;line-height:17px}
.dme-badge-btn{padding:0 6px;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:inherit;font:inherit;cursor:pointer;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:2px}
.dme-action:focus-visible,.dme-badge-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@media(hover:hover){.dme-badge-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
@media(prefers-reduced-motion:reduce){.dme-row,.dme-actions{transition:none}.dme-row[data-dme-flash]{animation:none}}
@media(pointer:coarse){.dme-action.dme-action{min-width:36px;min-height:36px}.dme-retry-primary.dme-retry-primary,.dme-retry-edit.dme-retry-edit{min-height:36px;height:auto}.dme-dismiss-btn.dme-dismiss-btn{width:36px;height:36px}}
@container(max-width:460px){.dme-bar-head{flex-wrap:wrap;gap:6px}
.dme-bar-actions{margin-left:auto}}
@media(max-width:600px){.dme-dock{width:calc(100% - var(--dsh-composer-side-clearance,12px) - var(--dsh-composer-side-clearance,12px));padding:0}
.dme-bar-head{flex-wrap:wrap;gap:6px}
.dme-bar-actions{margin-left:auto}
.dme-failure-text{white-space:normal}}
` },
    },
  }),
})
