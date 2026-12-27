window.__ModuleLoader__.load({
  id: 'dsh-message-edit',
  factory(require) {
    const React = require('react')
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const {
      Button,
      DiffBlock,
      Menu,
      Modal,
      Tag: PrimTag,
      Tooltip,
      diffTotals,
      writeClipboard,
      IconBranchOutlineRegular,
      IconChevronDownOutlineRegular,
      IconEditOutlineRegular,
      IconCloseOutlineRegular,
      IconCopyOutlineRegular,
      IconCheckOutlineRegular,
      IconFilesDiffOutlineRegular,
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
    function DiffIcon({ size = 13 } = {}) {
      if (IconFilesDiffOutlineRegular) return h(IconFilesDiffOutlineRegular, { size })
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M3 5h10M8 2.5v5M3 11.5h10' }))
    }
    function BranchIcon({ size = 14 } = {}) {
      if (IconBranchOutlineRegular) return h(IconBranchOutlineRegular, { size })
      return h('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('circle', { cx: 6, cy: 6, r: 2.5 }), h('circle', { cx: 18, cy: 6, r: 2.5 }), h('circle', { cx: 6, cy: 18, r: 2.5 }),
        h('path', { d: 'M6 8.5v7M18 8.5a6 6 0 0 1-6 6H6' }))
    }
    function ChevronDownIcon({ size = 13 } = {}) {
      if (IconChevronDownOutlineRegular) return h(IconChevronDownOutlineRegular, { size })
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'm4 6 4 4 4-4' }))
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
    function buildDiffLabels(t) {
      return {
        codeLabel: t('diffCodeLabel'),
        wrapLabel: t('diffWrap'),
        unwrapLabel: t('diffUnwrap'),
        copy: t('copy'),
        copied: t('copied'),
        collapseAria: t('diffCollapseAria'),
        expandAria: n => t('diffExpandAria', { n }),
        collapse: t('diffCollapse'),
        expand: n => t('diffExpand', { n }),
      }
    }
    function readDiffStats(diffs) {
      if (typeof diffTotals !== 'function') return null
      const tot = diffTotals(diffs)
      if (!tot) return null
      return {
        added: tot.added ?? tot.additions ?? 0,
        removed: tot.removed ?? tot.deletions ?? 0,
      }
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
    function renderDiffView(oldText, newText, t, maxLines = 10) {
      const diffs = [{ path: t('diffPath'), oldText: oldText ?? '', newText: newText ?? '' }]
      const stats = readDiffStats(diffs)
      const labels = buildDiffLabels(t)
      return h('div', { className: 'dme-diff-wrap' },
        stats && (stats.added > 0 || stats.removed > 0)
          ? h('div', { className: 'dme-diff-head' },
            h('span', { className: 'dme-diff-label' }, t('diffChangesLabel')),
            h('span', { className: 'dme-diff-stats', 'aria-label': `+${stats.added} -${stats.removed}` },
              h('span', { className: 'dme-stat-add' }, `+${stats.added}`),
              h('span', { className: 'dme-stat-del' }, `−${stats.removed}`)))
          : null,
        DiffBlock
          ? h(DiffBlock, { diffs, labels, maxLines, className: 'dme-diff-block' })
          : h('pre', { className: 'dme-diff-fallback' }, `- ${oldText ?? ''}\n+ ${newText ?? ''}`))
    }
    function ClearedTurn({ item, t }) {
      const [open, setOpen] = React.useState(false)
      const [detail, setDetail] = React.useState(null)
      function toggle() {
        setOpen(!open)
        if (!open && item.text == null) {
          setDetail(null)
          op({ action: 'inspect', sessionId: item.sessionId, messageId: item.id })
            .then(info => setDetail(info.text), () => setDetail(t('turnLoadFailed')))
        }
      }
      const text = item.text ?? detail
      return h('li', null,
        h('button', { type: 'button', className: 'dme-turns-item', 'aria-expanded': open, onClick: toggle },
          h(ChevronDownIcon),
          PrimTag
            ? h(PrimTag, { tone: 'quiet' }, t('clearedTurnItem', { n: item.turnNumber }))
            : h('span', { className: 'dme-turn-num' }, t('clearedTurnItem', { n: item.turnNumber })),
          h('span', { className: 'dme-turn-snippet', title: item.text || item.snippet || t('clearedTurnEmpty') }, item.snippet || t('clearedTurnEmpty'))),
        open && h('div', { className: 'dme-turn-text' }, text == null ? t('loading') : text || t('clearedTurnEmpty')))
    }
    function ClearedTurns({ turns, t }) {
      const [all, setAll] = React.useState(false)
      const extra = turns.length - 6
      const visible = all || extra <= 0 ? turns : [...turns.slice(0, 5), turns.at(-1)]
      return h('div', { className: 'dme-turns-box' },
        h('div', { className: 'dme-turns-head' }, t('clearedTurnsTitle', { n: turns.length })),
        h('ul', { className: 'dme-turns-list' }, visible.map(item => h(ClearedTurn, { key: item.id, item, t }))),
        extra > 0 && renderBtn({ variant: 'ghost', size: 'sm', 'aria-expanded': all, onClick: () => setAll(!all) },
          all ? t('clearedTurnsLess') : t('clearedTurnsMore', { n: extra })))
    }
    function renderClearedTurns(turns, t) {
      return turns.length ? h(ClearedTurns, { turns, t }) : null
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

        function ComposerDock({ sessionId, useSession, useInput }) {
          useLocale()
          const dockRef = React.useRef(null)
          const anchorRef = React.useRef(null)
          const splitRef = React.useRef(null)
          const editState = useEditState(sessionId)
          const latestFailure = useEditsSelector(sessionId, state => state.latestFailure)
          const lastUserMessageId = useEditsSelector(sessionId, state => state.inContextUserIds.at(-1) ?? null)
          const running = useSession(s => s.running) ?? false
          const removed = useSession(s => s.removed) ?? false
          const submissionPending = useSession(s => s.pendingSubmissions.length > 0) ?? false
          const draft = useInput(s => s.draft) ?? ''
          const [dismissedSeq, setDismissedSeq] = React.useState(null)
          const [retryBusy, setRetryBusy] = React.useState(false)
          const [retryError, setRetryError] = React.useState('')
          const [menuOpen, setMenuOpen] = React.useState(false)

          React.useEffect(() => {
            setDismissedSeq(null)
            setRetryBusy(false)
            setRetryError('')
            setMenuOpen(false)
          }, [sessionId])

          React.useEffect(() => {
            setMenuOpen(false)
          }, [editState?.messageId, editState?.busy, editState === null])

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

          const keepFocus = e => { e.preventDefault() }

          const scrollToMessage = () => {
            if (!editState?.messageId) return
            const scope = dockRef.current?.closest('[data-conversation-content]') ?? document
            for (const el of scope.querySelectorAll('[data-dme-message-id]')) {
              if (el.getAttribute('data-dme-message-id') !== editState.messageId) continue
              el.scrollIntoView({ behavior: 'smooth', block: 'center' })
              el.setAttribute('data-dme-flash', '')
              setTimeout(() => el.removeAttribute('data-dme-flash'), 450)
              break
            }
          }

          if (editState !== null) {
            const info = editState.info
            const canKeep = Boolean(info?.inContext)
            const submitMeta = getSubmitMeta(editState, draft, running, t)
            const menuReady = !editState.fork && !editState.busy && !editState.loading && Boolean(info)
            const menuItems = info
              ? [
                { type: 'label', id: 'header', text: t('submitOptions') },
                {
                  id: 'trim',
                  icon: h(RefreshIcon, { size: 14 }),
                  disabled: !canKeep,
                  label: h('span', { className: 'dme-menu-opt' },
                    h('span', { className: 'dme-menu-title' }, t('submitTrim')),
                    h('span', { className: 'dme-menu-desc' }, canKeep ? t('clearLaterHint') : t('keepUnavailable'))),
                },
                {
                  id: 'text',
                  icon: h(CheckIcon),
                  disabled: !canKeep,
                  label: h('span', { className: 'dme-menu-opt' },
                    h('span', { className: 'dme-menu-title' }, t('submitKeep')),
                    h('span', { className: 'dme-menu-desc' }, canKeep ? t('textOnlyHint') : t('keepUnavailable'))),
                },
                { type: 'separator', id: 'sep-fork' },
                {
                  id: 'fork',
                  icon: h(BranchIcon, { size: 14 }),
                  label: h('span', { className: 'dme-menu-opt' },
                    h('span', { className: 'dme-menu-title' }, t('submitClear')),
                    h('span', { className: 'dme-menu-desc' }, t('clearHint'))),
                },
              ]
              : []
            const selectSubmitMode = id => {
              setMenuOpen(false)
              if (id === 'trim' && canKeep) patchEdit(sessionId, { mode: 'keep', clearLater: true, error: '' })
              else if (id === 'text' && canKeep) patchEdit(sessionId, { mode: 'keep', clearLater: false, error: '' })
              else if (id === 'fork') patchEdit(sessionId, { mode: 'clear', error: '' })
              focusComposer(getSessionInput(ctx, sessionId))
            }
            const toggleSubmitMenu = () => {
              if (!menuReady) return
              if (Menu) {
                setMenuOpen(v => !v)
                return
              }
              const available = [
                ...(canKeep ? ['trim', 'text'] : []),
                'fork',
              ]
              if (available.length < 2) return
              const nextIdx = (available.indexOf(submitMeta.activeId) + 1) % available.length
              selectSubmitMode(available[nextIdx])
            }

            const onDockKeyDown = e => {
              if (e.defaultPrevented || e.isComposing || e.nativeEvent?.isComposing || e.keyCode === 229) return
              if (e.key === 'Escape') {
                const actx = ctx.sessions.scope(sessionId)
                const triggers = actx && ctx.get('inputTriggers')?.sessionOf(actx)
                const seatCard = dockRef.current?.closest('[data-composer-seat]')?.querySelector('[data-composer-card]')
                if (triggers?.menu?.getSnapshot?.()?.open
                  || hasVisibleOverlay('dialog[open], [role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], [role="dialog"], [data-menu-popup], [role="menu"], [role="listbox"]')
                  || seatCard?.querySelector('[data-composer-input][aria-expanded="true"], [aria-haspopup][aria-expanded="true"]')) return
                e.preventDefault()
                e.stopPropagation()
                cancelEdit(sessionId)
              }
            }

            const closeConfirm = () => {
              if (editState.busy) return
              patchEdit(sessionId, { confirming: false })
              if (!Modal) focusComposer(getSessionInput(ctx, sessionId))
            }
            const confirmEditSubmit = () => {
              void submitEdit(sessionId, running, { confirmed: true })
            }
            const confirmTurns = editState.confirming ? getLaterTurns(sessionId, editState.messageId) : []
            const confirmCount = confirmTurns.length || editState.confirmCount || editState.info?.laterUserCount || 0
            const confirmDesc = confirmCount === 1
              ? t('editConfirmDescOne')
              : t('editConfirmDesc', { n: confirmCount })
            const baseForComposer = info
              ? (draft !== info.text ? info.text : info.originalText)
              : ''
            const hasComposerDiff = Boolean(info && draft !== baseForComposer)
            const composerDiffs = hasComposerDiff
              ? [{ path: t('diffPath'), oldText: baseForComposer ?? '', newText: draft }]
              : []
            const composerStats = hasComposerDiff ? readDiffStats(composerDiffs) : null
            const confirmTextChanged = Boolean(info && draft !== info.text)
            const modalBtn = (props, label) => (Button
              ? h(Button, props, label)
              : h('button', { type: 'button', className: props.className, disabled: props.disabled, onClick: props.onClick }, label))
            const confirmModal = editState.confirming && Modal
              ? h(Modal, {
                open: true,
                tone: 'warning',
                className: 'dme-confirm-modal',
                contentClassName: 'dme-confirm-body',
                onClose: closeConfirm,
                title: t('editConfirmTitle'),
                closeLabel: t('cancel'),
                description: confirmDesc,
                footer: h(React.Fragment, null,
                  modalBtn({ variant: 'outline', 'data-modal-autofocus': true, disabled: editState.busy, onClick: closeConfirm }, t('cancel')),
                  modalBtn({ variant: 'primary', className: 'dme-danger', disabled: editState.busy || running, onClick: confirmEditSubmit }, editState.busy ? t('working') : t('editConfirmBtn'))),
              },
              (confirmTextChanged || confirmTurns.length > 0)
                ? h('div', { className: 'dme-modal-stack' },
                  confirmTextChanged ? renderDiffView(info.text, draft, t, 10) : null,
                  renderClearedTurns(confirmTurns, t))
                : undefined)
              : null
            const confirmFallback = editState.confirming && !Modal
              ? h('div', { className: 'dme-confirm-fallback', role: 'dialog', 'aria-label': t('editConfirmTitle') },
                h('span', { className: 'dme-confirm-fallback-text' }, confirmDesc),
                renderClearedTurns(confirmTurns, t),
                h('div', { className: 'dme-bar-actions' },
                  renderBtn({ variant: 'outline', size: 'sm', disabled: editState.busy, onClick: closeConfirm }, t('cancel')),
                  renderBtn({ variant: 'primary', size: 'sm', className: 'dme-danger', disabled: editState.busy || running, onClick: confirmEditSubmit }, editState.busy ? t('working') : t('editConfirmBtn'))))
              : null
            const mainTip = submitMeta.disabledReason || submitMeta.hint

            return h(React.Fragment, null,
              h('div', { ref: dockRef, className: 'dme-dock', 'data-dme-edit-bar': '', onKeyDown: onDockKeyDown },
                h('div', { className: 'dme-panel dme-panel-edit', role: 'region', 'aria-label': t('editingTitle') },
                  h('div', { className: 'dme-bar-head' },
                    h(Tip, { label: t('scrollToMessage'), side: 'top' },
                      h('button', {
                        type: 'button',
                        className: 'dme-head-jump',
                        onMouseDown: keepFocus,
                        onClick: scrollToMessage,
                      },
                      h('span', { className: 'dme-head-icon', 'aria-hidden': true }, h(EditIcon, { size: 14 })),
                      h('span', { className: 'dme-head-title' }, t('editingTitle')),
                      editState.snippet
                        ? h('span', { className: 'dme-head-snippet', title: Tooltip ? undefined : editState.snippet }, editState.snippet)
                        : null)),
                    h('div', { className: 'dme-bar-actions' },
                      hasComposerDiff
                        ? h(Tip, { label: t(editState.showDiff ? 'diffHide' : 'diffShow'), side: 'top' },
                          h('button', {
                            type: 'button',
                            className: editState.showDiff ? 'dme-diff-toggle is-active' : 'dme-diff-toggle',
                            'aria-pressed': Boolean(editState.showDiff),
                            onMouseDown: keepFocus,
                            onClick: () => patchEdit(sessionId, { showDiff: !editState.showDiff }),
                          },
                          h(DiffIcon, { size: 12 }),
                          h('span', null, t('diff')),
                          composerStats && (composerStats.added > 0 || composerStats.removed > 0)
                            ? h('span', { className: 'dme-diff-stats' },
                              h('span', { className: 'dme-stat-add' }, `+${composerStats.added}`),
                              h('span', { className: 'dme-stat-del' }, `−${composerStats.removed}`))
                            : null))
                        : null,
                      (!editState.fork || editState.fork.status === 'forkPending') && h('div', { ref: splitRef, className: 'dme-split' },
                        h(Tip, { label: mainTip, side: 'top', disabled: menuOpen || !mainTip },
                          h('span', { className: 'dme-tip-wrap' },
                            renderBtn({
                              variant: 'primary',
                              size: 'sm',
                              className: 'dme-split-main',
                              disabled: !submitMeta.canSubmit,
                              'aria-busy': editState.busy || undefined,
                              onMouseDown: keepFocus,
                              onClick: () => {
                                setMenuOpen(false)
                                void submitEdit(sessionId, running)
                              },
                            }, submitMeta.label))),
                        h(Tip, { label: t('submitOptionsHint'), side: 'top', disabled: menuOpen || !menuReady },
                          renderBtn({
                            variant: 'primary',
                            size: 'sm',
                            className: 'dme-split-toggle',
                            disabled: !menuReady,
                            'aria-label': t('submitOptions'),
                            'aria-haspopup': Menu ? 'menu' : undefined,
                            'aria-expanded': Menu ? menuOpen : undefined,
                            onMouseDown: keepFocus,
                            onClick: toggleSubmitMenu,
                          }, h(ChevronDownIcon, { size: 13 }))),
                        Menu
                          ? h(Menu, {
                            open: menuOpen && menuReady,
                            portal: true,
                            anchorRef: splitRef,
                            side: 'top',
                            align: 'end',
                            autoFocus: true,
                            selectedId: submitMeta.activeId,
                            listClassName: 'dme-submit-menu',
                            items: menuItems,
                            onSelect: selectSubmitMode,
                            onClose: () => setMenuOpen(false),
                          })
                          : null),
                      renderBtn({
                        variant: 'ghost',
                        size: 'sm',
                        className: 'dme-cancel-btn',
                        disabled: editState.busy,
                        'aria-label': t('cancel'),
                        onClick: () => cancelEdit(sessionId),
                      },
                      h('span', null, t('cancel')),
                      h('kbd', { className: 'dme-kbd', 'aria-hidden': true }, 'Esc')))),
                  !editState.loading && info && !canKeep
                    ? h('p', { className: 'dme-status-note' }, t('keepUnavailable'))
                    : null,
                  editState.showDiff && hasComposerDiff
                    ? h('div', { className: 'dme-composer-diff' },
                      DiffBlock
                        ? h(DiffBlock, { diffs: composerDiffs, labels: buildDiffLabels(t), maxLines: 8, className: 'dme-diff-block' })
                        : h('pre', { className: 'dme-diff-fallback' }, `- ${baseForComposer ?? ''}\n+ ${draft}`))
                    : null,
                  confirmFallback,
                  editState.fork && h('div', { className: 'dme-confirm-fallback' },
                    h('span', { className: 'dme-confirm-fallback-text', role: 'status' }, t(editState.fork.status)),
                    editState.fork.childId && renderBtn({ disabled: editState.busy, onClick: () => void openChild(sessionId) }, t('openChild')),
                    editState.fork.status === 'forkCheck' && editState.fork.opened && renderBtn({
                      disabled: editState.busy || !draft.trim(),
                      onClick: () => void submitEdit(sessionId, running, { verified: true }),
                    }, t('verifiedSend'))),
                  editState.error
                    ? h('p', { className: 'dme-error dme-dock-error', role: 'alert' }, editState.error)
                    : null)),
              confirmModal)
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
            return h('span', { ref: wrapRef, className: 'dme-retry-confirm', role: 'group', 'aria-label': promptText },
              h('span', { className: 'dme-retry-confirm-text' }, promptText),
              renderClearedTurns(getLaterTurns(sessionId, messageId), t),
              renderBtn({
                variant: 'primary',
                size: 'sm',
                className: 'dme-danger dme-retry-confirm-btn',
                disabled: busy || running,
                onClick: () => void runRetry(),
              }, busy ? t('retrying') : t('retryConfirmBtn')),
              renderBtn({
                variant: 'ghost',
                size: 'sm',
                className: 'dme-retry-cancel-btn',
                disabled: busy,
                onClick: closeRetryConfirm,
              }, t('cancel')))
          }

          const disabled = busy || running || !inContext
          const tipLabel = !inContext
            ? t('retryUnavailable')
            : running
              ? t('retryBusyHint')
              : t('retryHint')
          const retryModalBtn = (props, label) => (Button
            ? h(Button, props, label)
            : h('button', { type: 'button', className: props.className, disabled: props.disabled, onClick: props.onClick }, label))

          return h(React.Fragment, null,
            h(Tip, { label: tipLabel, side: 'top' },
              renderBtn({
                variant: 'ghost',
                size: 'sm',
                className: 'dme-action',
                'aria-label': t('retryHint'),
                disabled,
                onClick: () => {
                  if (!loaded || laterCount > 0) setConfirming(true)
                  else void runRetry()
                },
              }, h(RefreshIcon))),
            confirming && Modal
              ? (() => {
                const retryTurns = getLaterTurns(sessionId, messageId)
                return h(Modal, {
                  open: true,
                  tone: 'warning',
                  className: retryTurns.length > 0 ? 'dme-confirm-modal' : undefined,
                  contentClassName: retryTurns.length > 0 ? 'dme-confirm-body' : undefined,
                  onClose: closeRetryConfirm,
                  title: promptText,
                  closeLabel: t('cancel'),
                  description: confirmDesc,
                  footer: h(React.Fragment, null,
                    retryModalBtn({ variant: 'outline', 'data-modal-autofocus': true, disabled: busy, onClick: closeRetryConfirm }, t('cancel')),
                    retryModalBtn({ variant: 'primary', className: 'dme-danger', disabled: busy || running, 'aria-busy': busy, onClick: () => void runRetry() }, busy ? t('retrying') : t('retryConfirmBtn'))),
                }, retryTurns.length > 0 ? renderClearedTurns(retryTurns, t) : undefined)
              })()
              : null)
        }

        function UserMessage({ node, sessionId, loadImage, renderFactorySlot, renderSlotChain, renderSlot }) {
          useLocale()
          const rowRef = React.useRef(null)
          const data = node.data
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
            for (const block of data.content) {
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
          const clock = date.toDateString() === new Date().toDateString()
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
            ? h(Modal, {
              open: true,
              className: 'dme-confirm-modal',
              contentClassName: 'dme-confirm-body',
              onClose: () => setDiffModalOpen(false),
              title: t('editedDiffTitle'),
              closeLabel: t('close'),
              footer: renderBtn({ variant: 'primary', size: 'sm', 'data-modal-autofocus': true, onClick: () => setDiffModalOpen(false) }, t('close')),
            },
            diffHistory.loading
              ? h('p', { className: 'dme-status-note', role: 'status' }, t('loading'))
              : diffHistory.error
                ? h('p', { className: 'dme-error', role: 'alert' }, diffHistory.error)
                : renderDiffView(diffHistory.originalText ?? '', edited.text ?? content.text, t, 14))
            : null

          return h('div', {
            ref: rowRef,
            className: 'dme-row',
            'data-dme-message-id': messageId,
            'data-dme-editing-msg': isEditingThis ? '' : undefined,
          },
          renderSlotChain('message-edit.user.before', { source: data.source, kind: node.kind }, { fallback: null }),
          renderFactorySlot('conversation.chat.user.content', { content, facts, interactive: true, loadImage }),
          h('div', { className: 'dme-actions' },
            isEditingThis ? h('span', { className: 'dme-badge dme-badge-editing' }, t('editing')) : null,
            edited
              ? h(Tip, { label: t('editedHint'), side: 'top' },
                h('button', {
                  type: 'button',
                  className: 'dme-badge dme-badge-btn',
                  onClick: () => setDiffModalOpen(true),
                }, t('edited'), edited.inContext ? '' : ` ${t('compacted')}`))
              : null,
            laterHidden
              ? h(Tip, { label: t('laterHiddenHint'), side: 'top' },
                h('span', { className: 'dme-badge-tip' },
                  PrimTag
                    ? h(PrimTag, { tone: 'neutral' }, t('laterHidden'))
                    : h('span', { className: 'dme-badge dme-badge-hidden' }, t('laterHidden'))))
              : null,
            h(Tip, { label: date.toLocaleString(), side: 'top' }, h('time', { className: 'dme-time', dateTime: date.toISOString() }, clock)),
            h(Tip, { label: t(copied ? 'copied' : 'copy'), side: 'top' },
              renderBtn({ variant: 'ghost', size: 'sm', className: 'dme-action', onClick: copy, 'aria-label': t(copied ? 'copied' : 'copy') },
                copied ? h(CheckIcon) : h(CopyIcon))),
            messageId !== undefined ? renderSlot('message-edit.user-actions', { messageId }) : null),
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
.dme-panel-edit{--dsw-elevation-stroke-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 45%,var(--dsw-alias-border-l2))}
.dme-panel-failure{--dsw-elevation-stroke-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 40%,var(--dsw-alias-border-l2))}
.dme-bar-head{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}
.dme-head-jump{display:inline-flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;padding:2px 4px;margin:-2px 0 -2px -4px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.dme-head-icon{display:inline-flex;flex:none;color:var(--dsw-alias-state-business-primary)}
.dme-head-title{flex:none;font-size:13px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-primary)}
.dme-head-snippet{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:20px;color:var(--dsw-alias-label-tertiary)}
.dme-bar-actions{display:flex;align-items:center;flex:none;gap:6px}
.dme-tip-wrap{display:inline-flex;align-items:center}
.dme-split{display:inline-flex;align-items:stretch;flex:none}
.dme-split-main.dme-split-main{height:26px;padding:0 10px;font-size:12px;border-top-right-radius:0;border-bottom-right-radius:0}
.dme-split-toggle.dme-split-toggle{width:24px;height:26px;padding:0;border-top-left-radius:0;border-bottom-left-radius:0;border-left:1px solid color-mix(in srgb,var(--dsw-alias-label-primary-foreground) 22%,transparent)}
.dme-split-main:focus-visible,.dme-split-toggle:focus-visible{position:relative;z-index:1}
.dme-submit-menu{width:min(300px,calc(100vw - 24px))}
.dme-submit-menu [role="menuitem"]{align-items:flex-start}
.dme-submit-menu [role="menuitem"] > span:first-child,.dme-submit-menu [role="menuitem"] > svg{margin-top:2px}
.dme-submit-menu .dme-menu-opt{display:flex;flex-direction:column;gap:2px;min-width:0;white-space:normal}
.dme-submit-menu .dme-menu-title{font-size:13px;font-weight:500;line-height:18px;color:var(--dsw-alias-label-primary)}
.dme-submit-menu .dme-menu-desc{font-size:11.5px;line-height:16px;color:var(--dsw-alias-label-secondary)}
.dme-retry-primary.dme-retry-primary,.dme-retry-edit.dme-retry-edit{height:26px;padding:0 10px;font-size:12px}
.dme-cancel-btn.dme-cancel-btn{height:26px;padding:0 8px;gap:5px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.dme-dismiss-btn.dme-dismiss-btn{width:26px;height:26px;padding:0;color:var(--dsw-alias-label-tertiary)}
.dme-kbd{display:inline-flex;align-items:center;padding:0 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-xs,4px);font-family:inherit;font-size:10px;line-height:15px;color:var(--dsw-alias-label-tertiary)}
.dme-status-note{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.dme-failure-lead{display:flex;align-items:center;gap:7px;flex:1 1 auto;min-width:0}
.dme-failure-icon{display:inline-flex;flex:none;color:var(--dsw-alias-state-error-primary)}
.dme-failure-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-primary)}
.dme-failure-code{flex:none;padding:0 5px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);font-size:11px;line-height:18px;font-variant-numeric:tabular-nums}
.dme-error{margin:0;padding:6px 10px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:1.45;overflow-wrap:anywhere}
.dme-dock-error{margin-top:0}
.dme-retry-confirm{display:inline-flex;align-items:center;flex-wrap:wrap;gap:6px;padding:2px 6px 2px 8px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-card-fill))}
.dme-retry-confirm-text{font-size:12px;line-height:20px;color:var(--dsw-alias-label-primary)}
.dme-retry-confirm-btn.dme-retry-confirm-btn,.dme-retry-cancel-btn.dme-retry-cancel-btn{height:22px;padding:0 8px;font-size:12px}
.dme-confirm-fallback{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:7px 10px;border:.5px solid var(--dsw-alias-state-warn-secondary);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-state-warn-tertiary)}
.dme-confirm-fallback-text{flex:1 1 auto;min-width:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.dme-danger.dme-danger{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:var(--dsw-alias-state-error-primary);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color);background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-on-color)}
.dme-badge-tip{display:inline-flex;align-items:center;cursor:help}
.dme-badge-hidden{padding:1px 8px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:11px;font-weight:500;line-height:17px}
.dme-badge-btn{padding:0 6px;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:inherit;font:inherit;cursor:pointer;text-decoration:underline;text-decoration-style:dotted;text-underline-offset:2px}
.dme-diff-toggle{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;font-weight:500;cursor:pointer}
.dme-diff-toggle.is-active{background:var(--dsw-alias-bg-layer-3,var(--dsw-alias-bg-base));border-color:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-primary)}
.dme-composer-diff{max-height:220px;overflow:auto;overscroll-behavior:contain}
.dme-confirm-modal{width:min(560px,100%);max-height:100%}
.dme-confirm-body{min-height:0;overflow-y:auto}
.dme-modal-stack{display:flex;flex-direction:column;gap:10px}
.dme-diff-wrap{display:flex;flex-direction:column;gap:6px;min-width:0}
.dme-diff-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px}
.dme-diff-label{color:var(--dsw-alias-label-secondary);font-weight:500}
.dme-diff-stats{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:500;font-variant-numeric:tabular-nums}
.dme-stat-add{color:var(--dsw-alias-file-diff-added-marker)}
.dme-stat-del{color:var(--dsw-alias-file-diff-deleted-marker)}
.dme-diff-block{max-width:100%}
.dme-diff-fallback{margin:0;padding:8px 10px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-markdown-code-block);font-size:12px;white-space:pre-wrap;word-break:break-word;max-height:180px;overflow:auto}
.dme-turns-box{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-1)}
.dme-turns-head{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.dme-turns-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px;max-height:160px;overflow-y:auto;overscroll-behavior:contain}
.dme-turns-item{display:flex;align-items:center;gap:8px;min-width:0;width:100%;padding:3px 0;border:0;background:none;color:inherit;font:inherit;font-size:12px;text-align:start;cursor:pointer}
.dme-turns-item>svg{flex:none}
.dme-turns-item[aria-expanded="false"]>svg{transform:rotate(-90deg)}
.dme-turn-text{padding:4px 0 8px 21px;font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary)}
.dme-turn-num{flex:none;font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.dme-turn-snippet{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary)}
.dme-confirm-fallback .dme-turns-box,.dme-retry-confirm .dme-turns-box{width:100%;min-width:0}
.dme-turns-item:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.dme-action:focus-visible,.dme-head-jump:focus-visible,.dme-badge-btn:focus-visible,.dme-diff-toggle:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@media(hover:hover){.dme-head-jump:hover,.dme-badge-btn:hover,.dme-diff-toggle:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dme-danger.dme-danger:hover:not(:disabled){background:var(--dsw-alias-state-error-primary);opacity:.9}}
@media(hover:none){.dme-kbd{display:none}}
@media(prefers-reduced-motion:reduce){.dme-row,.dme-actions{transition:none}.dme-row[data-dme-flash]{animation:none}}
@media(pointer:coarse){.dme-action.dme-action{min-width:36px;min-height:36px}.dme-split-main.dme-split-main,.dme-cancel-btn.dme-cancel-btn,.dme-retry-primary.dme-retry-primary,.dme-retry-edit.dme-retry-edit,.dme-retry-confirm-btn.dme-retry-confirm-btn,.dme-retry-cancel-btn.dme-retry-cancel-btn,.dme-head-jump{min-height:36px;height:auto}.dme-split-toggle.dme-split-toggle{min-width:34px;min-height:36px;height:auto}.dme-dismiss-btn.dme-dismiss-btn{width:36px;height:36px}}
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
