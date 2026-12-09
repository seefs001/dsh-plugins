window.__ModuleLoader__.load({
  id: 'dsh-annotations',
  factory(require) {
    const React = require('react')
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const {
      Modal,
      Button,
      DiffBlock,
      Tag: PrimTag,
      Tooltip,
      MenuItemButton: PrimMenuItemButton,
      QuotePreview,
      diffTotals,
      IconChevronDownOutlineRegular,
      IconChevronUpOutlineRegular,
      IconCloseOutlineRegular,
      IconEditOutlineRegular,
      IconRefreshOutlineRegular,
      IconTrashOutlineRegular,
      IconPlusOutlineRegular,
      IconCheckOutlineRegular,
      IconListPenOutlineRegular,
      IconWarningTriangleOutlineRegular,
    } = prim
    const h = React.createElement

    const NS = 'annotations'
    const STATE_PATH = 'annotations/state'
    const OP_PATH = 'annotations/op'
    const CHANNEL_NAME = 'dsh-annotations'
    const FORGE_SOURCE_ID = 'dsh-annotations'
    const HL_DRAFT = 'dsh-ann-draft'
    const HL_JUMP = 'dsh-ann-jump'
    const JUMP_MS = 1800
    const WAKE_COOLDOWN_MS = 10_000
    const AFFIX_CHARS = 48
    const PREFIX_FALLBACK = 44
    const QUICK_INTENTS = ['note', 'fix', 'question']
    const SKIP = '[data-quote-jump],[data-dann-ui],script,style,textarea,[contenteditable="true"],[data-composer-seat],.katex-mathml,[data-text-interaction-exclude],.sr-only,[aria-hidden="true"]:not(.katex-html),button:not(code button)'
    const BLOCKS = 'p,li,pre,td,th,blockquote,h1,h2,h3,h4,h5,h6,dd,dt,figcaption,[data-message-bubble]'

    const DICTS = {
      en: {
        quoteAdd: 'Quote text',
        annotate: 'Annotate',
        annotateFile: 'Annotate file',
        addToAnnotations: 'Annotate',
        modalTitleNew: 'Add annotation',
        modalTitleEdit: 'Edit annotation',
        notePlaceholder: 'Write a note, attached automatically to your next message…',
        noteLabel: 'Annotation note',
        save: 'Save',
        add: 'Add',
        cancel: 'Cancel',
        close: 'Close',
        dockPending: '{n} annotations attached to next message',
        dockTitle: 'Annotations',
        dockExpand: 'Expand annotations',
        dockCollapse: 'Collapse annotations',
        dockSendNow: 'Send',
        dockSendHint: 'Send annotations now without extra text',
        dockDefaultPrompt: 'Please address the attached annotations.',
        dockClear: 'Clear all',
        clearTitle: 'Clear all pending annotations?',
        clearDesc: 'This removes {n} pending annotations from your next message.',
        deleteSentTitle: 'Delete sent annotation?',
        deleteSentDesc: 'This annotation was already sent. Deleting it permanently removes its sent record.',
        deleteSentTurnDesc: 'This annotation was already sent in turn {n}. Deleting it permanently removes its sent record.',
        intentNote: 'Note',
        intentFix: 'Fix',
        intentQuestion: 'Question',
        intentRevise: 'Revise',
        intentConstraint: 'Rule',
        statusDraft: 'Pending',
        statusConsumed: 'Sent',
        sentTurn: 'Turn {n}',
        jump: 'Jump to target',
        edit: 'Edit',
        requeue: 'Add again',
        remove: 'Delete',
        notFound: 'Target is not in the loaded view',
        toolbarLabel: 'Annotations ({n})',
        saveFailed: 'Could not save annotation',
        annotateShortcut: 'Annotate ({keys})',
        enterHint: 'Enter to save · Shift+Enter for a new line',
        removed: 'Annotation deleted',
        clearedMany: '{n} annotations cleared',
        undo: 'Undo',
        undoFailed: 'Could not restore annotations',
        back: '↩ Return',
        backHint: 'Return to where you were (Esc)',
        sideBtw: '/btw',
        modalTitleEditSent: 'Edit sent annotation',
        editSentHint: 'Edit or copy sent annotation',
        editSentNotice: 'Already sent to the model. Saving overwrites the sent record without re-sending; copy as a new draft to send changes next turn.',
        editSentTurnNotice: 'Already sent to the model in turn {n}. Saving overwrites the sent record without re-sending; copy as a new draft to send changes next turn.',
        copyAsDraft: 'Save as new draft',
        overwriteSent: 'Overwrite sent',
        overwriteSentTitle: 'Overwrite sent annotation?',
        overwriteSentDesc: 'This annotation was already sent to the model. Overwriting updates the stored history record and will not re-send it.',
        overwriteSentTurnDesc: 'This annotation was already sent to the model in turn {n}. Overwriting updates the stored history record and will not re-send it.',
        overwriteSentConfirm: 'Overwrite record',
        sentNoteDiffLabel: 'Comparison with sent note',
        sentNoteDiffPath: 'Sent annotation',
        diffCodeLabel: 'Annotation diff',
        diffWrap: 'Wrap lines',
        diffUnwrap: 'Unwrap lines',
        copy: 'Copy',
        copied: 'Copied',
        diffCollapseAria: 'Collapse diff',
        diffExpandAria: 'Show {n} hidden lines',
        diffCollapse: 'Collapse',
        diffExpand: 'Show {n} more lines',
      },
      zh: {
        quoteAdd: '引用文本',
        annotate: '标注',
        annotateFile: '标注此文件',
        addToAnnotations: '加入标注',
        modalTitleNew: '添加标注',
        modalTitleEdit: '编辑标注',
        notePlaceholder: '写下批注，下次发送消息时自动附带…',
        noteLabel: '标注内容',
        save: '保存',
        add: '添加',
        cancel: '取消',
        close: '关闭',
        dockPending: '下条消息附带 {n} 条标注',
        dockTitle: '标注',
        dockExpand: '展开标注列表',
        dockCollapse: '收起标注列表',
        dockSendNow: '直接发送',
        dockSendHint: '不写补充说明，直接把待发标注发给 Agent',
        dockDefaultPrompt: '请处理附带的标注。',
        dockClear: '清空',
        clearTitle: '清空所有待发标注？',
        clearDesc: '将移除下条消息附带的 {n} 条待发标注。',
        deleteSentTitle: '删除已发送标注？',
        deleteSentDesc: '该标注已发送。删除后将永久移除这条已发送记录。',
        deleteSentTurnDesc: '该标注已在第 {n} 轮发送。删除后将永久移除这条已发送记录。',
        intentNote: '说明',
        intentFix: '修改',
        intentQuestion: '追问',
        intentRevise: '修订',
        intentConstraint: '约束',
        statusDraft: '待发送',
        statusConsumed: '已发送',
        sentTurn: '第 {n} 轮',
        jump: '定位原文',
        edit: '编辑',
        requeue: '再次加入',
        remove: '删除',
        notFound: '原文不在当前已加载视图中',
        toolbarLabel: '标注 ({n})',
        saveFailed: '保存标注失败',
        annotateShortcut: '标注（{keys}）',
        enterHint: 'Enter 保存 · Shift+Enter 换行',
        removed: '已删除标注',
        clearedMany: '已清空 {n} 条标注',
        undo: '撤销',
        undoFailed: '无法恢复标注',
        back: '↩ 回到刚才',
        backHint: '回到跳转前的位置（Esc）',
        sideBtw: '插问 /btw',
        modalTitleEditSent: '编辑已发送标注',
        editSentHint: '编辑或复制已发送标注',
        editSentNotice: '该标注已发给模型。直接保存会覆盖历史记录且不会重发；如需在下一轮发送修订，请另存为新待发标注。',
        editSentTurnNotice: '该标注已在第 {n} 轮发给模型。直接保存会覆盖历史记录且不会重发；如需在下一轮发送修订，请另存为新待发标注。',
        copyAsDraft: '另存为待发标注',
        overwriteSent: '覆盖已发送记录',
        overwriteSentTitle: '确认覆盖已发送标注？',
        overwriteSentDesc: '该标注已发给模型。覆盖操作只会修改历史记录，不会再次发送给模型。',
        overwriteSentTurnDesc: '该标注已在第 {n} 轮发给模型。覆盖操作只会修改历史记录，不会再次发送给模型。',
        overwriteSentConfirm: '确认覆盖',
        sentNoteDiffLabel: '与原已发批注的差异',
        sentNoteDiffPath: '已发送标注',
        diffCodeLabel: '标注差异',
        diffWrap: '自动换行',
        diffUnwrap: '取消换行',
        copy: '复制',
        copied: '已复制',
        diffCollapseAria: '折叠差异',
        diffExpandAria: '展开其余 {n} 行',
        diffCollapse: '折叠',
        diffExpand: '展开其余 {n} 行',
      },
    }


    const FallbackAnnotate = ({ size = 14 }) => h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
      h('path', { d: 'M3.5 3.5h9v7.5H7l-3.5 2.5V3.5Z' }),
      h('path', { d: 'M6 6.5h4M6 8.8h2.5' }))

    const FallbackChevronDown = ({ size = 14 }) => h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
      h('path', { d: 'M4 6l4 4 4-4' }))

    const FallbackChevronUp = ({ size = 14 }) => h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
      h('path', { d: 'M4 10l4-4 4 4' }))

    const FallbackClose = ({ size = 14 }) => h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', 'aria-hidden': true },
      h('path', { d: 'M4.5 4.5l7 7M11.5 4.5l-7 7' }))

    const FallbackEdit = ({ size = 14 }) => h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
      h('path', { d: 'M11.2 2.8a1.4 1.4 0 0 1 2 2L6 12l-2.8.8.8-2.8 7.2-7.2Z' }))

    const FallbackRefresh = ({ size = 14 }) => h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
      h('path', { d: 'M12.5 8a4.5 4.5 0 1 1-1.2-3.1M12.5 3v2.5H10' }))

    const FallbackTrash = ({ size = 14 }) => h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
      h('path', { d: 'M3.5 4.5h9M6 4.5V3.2h4v1.3M5 4.5l.5 8h5l.5-8' }))

    function renderBtn({ variant = 'ghost', size = 'sm', icon, className, ...rest }, ...children) {
      if (Button) return h(Button, { variant, size, icon, className, ...rest }, ...children)
      return h('button', {
        type: 'button',
        className: className ? `dann-fb-btn ${className}` : 'dann-fb-btn',
        'data-variant': variant,
        ...rest,
      }, icon, ...children)
    }

    const Tag = PrimTag ?? function FallbackTag({ children }) {
      return h('span', { className: 'dann-fb-tag' }, children)
    }

    function Tip({ label, side = 'top', delayMs = 400, disabled = false, children }) {
      if (Tooltip) return h(Tooltip, { label, side, delayMs, portal: true, disabled }, children)
      return children
    }

    const MenuItemButton = PrimMenuItemButton ?? function FallbackMenuItem({ icon, onSelect, children, ...rest }) {
      return h('button', {
        type: 'button',
        role: 'menuitem',
        className: 'dann-fb-btn',
        'data-variant': 'ghost',
        onClick: onSelect,
        ...rest,
      }, icon, children)
    }

    const IconPin = IconListPenOutlineRegular ?? FallbackAnnotate
    const IconChevronDown = IconChevronDownOutlineRegular ?? FallbackChevronDown
    const IconChevronUp = IconChevronUpOutlineRegular ?? FallbackChevronUp
    const IconClose = IconCloseOutlineRegular ?? FallbackClose
    const IconEdit = IconEditOutlineRegular ?? FallbackEdit
    const IconRefresh = IconRefreshOutlineRegular ?? FallbackRefresh
    const IconTrash = IconTrashOutlineRegular ?? FallbackTrash

    const isSpace = c => c === 32 || c === 160 || (c >= 9 && c <= 13) || c === 0x2028 || c === 0x2029 || c === 0x3000 || c === 0xFEFF || (c >= 0x2000 && c <= 0x200B)

    function compact(text) {
      let out = ''
      for (let i = 0; i < text.length; i++) if (!isSpace(text.charCodeAt(i))) out += text[i]
      return out
    }

    const oneLine = text => String(text ?? '').replace(/\s+/gu, ' ').trim()

    function indexText(root) {
      const doc = root.ownerDocument
      const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const parent = node.parentElement
          if (parent === null || parent.closest(SKIP)) return NodeFilter.FILTER_REJECT
          return NodeFilter.FILTER_ACCEPT
        },
      })
      const nodes = []
      const nodeOf = []
      const offsetOf = []
      let flat = ''
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        const data = node.data
        const n = nodes.push(node) - 1
        for (let i = 0; i < data.length; i++) {
          if (isSpace(data.charCodeAt(i))) continue
          flat += data[i]
          nodeOf.push(n)
          offsetOf.push(i)
        }
      }
      return { flat, nodes, nodeOf, offsetOf }
    }

    function captureSelectionAnchor(fallbackText) {
      const sel = typeof window !== 'undefined' ? window.getSelection?.() : null
      const rawText = (fallbackText || sel?.toString() || '').trim()
      if (!rawText) return null
      let speaker = 'assistant'
      let messageKey
      let turnSeq
      let prefix = ''
      let suffix = ''
      let rect = null
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0)
        const box = range.getBoundingClientRect?.()
        if (box && (box.width > 0 || box.height > 0)) rect = { left: box.left, top: box.top, right: box.right, bottom: box.bottom }
        const startEl = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement
        const flowRow = startEl?.closest?.('[data-chat-flow-kind]') ?? null
        const bubble = startEl?.closest?.('[data-message-bubble]') ?? null
        const kind = flowRow?.getAttribute?.('data-chat-flow-kind') ?? ''
        if (kind === 'user' || bubble !== null) speaker = 'user'
        const nodeKey = flowRow?.getAttribute?.('data-chat-node-key')
        if (nodeKey) messageKey = nodeKey
        const turnAttr = flowRow?.getAttribute?.('data-chat-turn')
        const parsedTurn = turnAttr ? Number.parseInt(turnAttr, 10) : NaN
        if (Number.isInteger(parsedTurn) && parsedTurn > 0) turnSeq = parsedTurn

        const scope = flowRow ?? startEl?.closest?.('[data-conversation-scroll]') ?? null
        if (scope) {
          try {
            const preRange = scope.ownerDocument.createRange()
            preRange.selectNodeContents(scope)
            preRange.setEnd(range.startContainer, range.startOffset)
            const preText = preRange.toString()
            prefix = preText.slice(Math.max(0, preText.length - AFFIX_CHARS))
            const sufRange = scope.ownerDocument.createRange()
            sufRange.selectNodeContents(scope)
            sufRange.setStart(range.endContainer, range.endOffset)
            suffix = sufRange.toString().slice(0, AFFIX_CHARS)
          } catch {}
        }
      }
      return {
        anchor: {
          kind: 'message-text',
          speaker,
          quote: rawText,
          ...(prefix ? { prefix } : {}),
          ...(suffix ? { suffix } : {}),
          ...(messageKey ? { messageKey } : {}),
          ...(turnSeq !== undefined ? { turnSeq } : {}),
        },
        rect,
      }
    }

    function locateAnchorRange(anchor, doc = document) {
      if (!anchor || anchor.kind !== 'message-text') return null
      const scroller = doc.querySelector?.('[data-conversation-scroll]') ?? null
      if (!scroller) return null
      const preferred = anchor.messageKey
        ? scroller.querySelector?.(`[data-chat-node-key="${CSS?.escape ? CSS.escape(anchor.messageKey) : anchor.messageKey}"]`) ?? null
        : null
      const searchIn = container => {
        const index = indexText(container)
        const target = compact(anchor.quote)
        if (!target) return null
        const pre = compact(anchor.prefix ?? '')
        const suf = compact(anchor.suffix ?? '')
        let needle = target
        const matches = []
        for (let at = index.flat.indexOf(needle); at >= 0; at = index.flat.indexOf(needle, at + 1)) matches.push(at)
        if (matches.length === 0 && target.length > PREFIX_FALLBACK) {
          needle = target.slice(0, PREFIX_FALLBACK)
          for (let at = index.flat.indexOf(needle); at >= 0; at = index.flat.indexOf(needle, at + 1)) matches.push(at)
        }
        if (matches.length === 0) return null
        let best = matches[0]
        let bestScore = -1
        for (const at of matches) {
          let score = 0
          if (pre) {
            const before = index.flat.slice(Math.max(0, at - pre.length), at)
            if (before === pre) score += 4
            else if (before.endsWith(pre.slice(-16))) score += 2
          }
          if (suf) {
            const after = index.flat.slice(at + needle.length, at + needle.length + suf.length)
            if (after === suf) score += 4
            else if (after.startsWith(suf.slice(0, 16))) score += 2
          }
          if (score > bestScore) {
            bestScore = score
            best = at
          }
        }
        const end = best + needle.length - 1
        const range = doc.createRange()
        range.setStart(index.nodes[index.nodeOf[best]], index.offsetOf[best])
        range.setEnd(index.nodes[index.nodeOf[end]], index.offsetOf[end] + 1)
        return { range, root: scroller }
      }
      return (preferred ? searchIn(preferred) : null) ?? searchIn(scroller)
    }

    function revealAncestors(node, root) {
      let changed = false
      for (let p = node.parentElement; p !== null && p !== root; p = p.parentElement) {
        if (p.hidden || p.getAttribute('hidden') === 'until-found') { p.dispatchEvent(new Event('beforematch', { bubbles: true })); changed = true }
        if (p.tagName === 'DETAILS' && !p.open) { p.open = true; changed = true }
      }
      return changed
    }

    function scrollRangeIntoView(range, root) {
      const el = range.startContainer.parentElement
      const block = el?.closest?.(BLOCKS) ?? el
      if (!block || !block.isConnected) return null
      const rect = range.getBoundingClientRect()
      if (root && rect.height > 0) {
        const box = root.getBoundingClientRect()
        const delta = rect.height > box.height * 0.6
          ? rect.top - box.top - 80
          : rect.top + rect.height / 2 - (box.top + box.height / 2)
        root.scrollTop += delta
      } else {
        block.scrollIntoView?.({ block: 'center', behavior: 'instant' })
      }
      return block
    }

    let jumpTimer = null
    let flashedEl = null
    let activeDraftRanges = []

    function clearJumpHighlight() {
      if (jumpTimer !== null) { clearTimeout(jumpTimer); jumpTimer = null }
      if (globalThis.CSS?.highlights) CSS.highlights.delete(HL_JUMP)
      if (flashedEl) { flashedEl.removeAttribute('data-dann-flash'); flashedEl = null }
    }

    const RETURN_MS = 8000
    const RETURN_SLOP = 48
    let returnPill = null
    function dismissReturn() {
      if (returnPill === null) return
      const pill = returnPill
      returnPill = null
      clearTimeout(pill.timer)
      pill.scroller.removeEventListener('scroll', pill.onScroll)
      removeEventListener('keydown', pill.onKey)
      pill.el.remove()
    }
    function showReturn(scroller, top, labels) {
      dismissReturn()
      if (!labels || Math.abs(scroller.scrollTop - top) < RETURN_SLOP) return
      const box = scroller.getBoundingClientRect()
      const el = document.createElement('button')
      el.type = 'button'
      el.className = 'dann-return'
      el.setAttribute('data-dann-ui', '')
      el.textContent = labels.text
      el.title = labels.hint
      el.style.setProperty('--dann-ret-top', `${Math.max(8, Math.round(box.top) + 12)}px`)
      el.style.right = `${Math.max(8, Math.round(innerWidth - box.right + 16))}px`
      const back = () => {
        dismissReturn()
        if (scroller.isConnected) scroller.scrollTop = top
      }
      const pill = {
        el,
        scroller,
        timer: setTimeout(dismissReturn, RETURN_MS),
        onScroll: () => { if (Math.abs(scroller.scrollTop - top) < RETURN_SLOP) dismissReturn() },
        onKey: event => {
          if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || event.keyCode === 229 || document.querySelector('dialog[open],[role="dialog"][aria-modal="true"],[data-menu-popup],[role="menu"]')) return
          event.preventDefault()
          back()
        },
      }
      el.addEventListener('click', back)
      scroller.addEventListener('scroll', pill.onScroll, { passive: true })
      addEventListener('keydown', pill.onKey)
      document.body.appendChild(el)
      returnPill = pill
    }

    function jumpToMessageAnchor(anchor, labels) {
      clearJumpHighlight()
      const found = locateAnchorRange(anchor)
      if (!found) return false
      const top = found.root.scrollTop
      revealAncestors(found.range.startContainer, found.root)
      const block = scrollRangeIntoView(found.range, found.root)
      if (!block) return false
      showReturn(found.root, top, labels)
      if (globalThis.Highlight && globalThis.CSS?.highlights) {
        CSS.highlights.set(HL_JUMP, new Highlight(found.range))
      }
      flashedEl = block
      flashedEl.removeAttribute('data-dann-flash')
      void flashedEl.offsetWidth
      flashedEl.setAttribute('data-dann-flash', '')
      jumpTimer = setTimeout(clearJumpHighlight, JUMP_MS)
      return true
    }

    function syncChatHighlights(drafts) {
      const nextEntries = []
      const draftRanges = []
      for (const item of drafts) {
        if (item.anchor?.kind !== 'message-text') continue
        const found = locateAnchorRange(item.anchor)
        if (!found) continue
        draftRanges.push(found.range)
        nextEntries.push({ item, range: found.range })
      }
      activeDraftRanges = nextEntries
      draftRectCache = null
      if (!globalThis.Highlight || !globalThis.CSS?.highlights) return
      if (draftRanges.length > 0) CSS.highlights.set(HL_DRAFT, new Highlight(...draftRanges))
      else CSS.highlights.delete(HL_DRAFT)
    }

    let draftRectCache = null
    function invalidateDraftRectCache() {
      draftRectCache = null
    }

    function getDraftRectEntries() {
      if (draftRectCache !== null) return draftRectCache
      const built = []
      for (const entry of activeDraftRanges) {
        if (!entry.range.startContainer?.isConnected) continue
        const rects = entry.range.getClientRects?.()
        if (!rects || rects.length === 0) continue
        const boxes = []
        for (const r of rects) {
          boxes.push({ left: r.left, top: r.top, right: r.right, bottom: r.bottom })
        }
        if (boxes.length > 0) built.push({ item: entry.item, boxes })
      }
      draftRectCache = built
      return built
    }

    function hitDraftHighlight(x, y) {
      for (const entry of getDraftRectEntries()) {
        for (const r of entry.boxes) {
          if (x >= r.left - 2 && x <= r.right + 2 && y >= r.top - 2 && y <= r.bottom + 2) {
            return { item: entry.item, rect: r }
          }
        }
      }
      return null
    }

    function clearChatHighlights() {
      clearJumpHighlight()
      activeDraftRanges = []
      draftRectCache = null
      if (!globalThis.CSS?.highlights) return
      CSS.highlights.delete(HL_DRAFT)
    }

    function shortTargetText(anchor) {
      if (anchor.kind === 'git-diff') {
        const base = anchor.path.split('/').pop() || anchor.path
        if (anchor.side === 'file' || anchor.startLine === undefined) return base
        const range = anchor.endLine && anchor.endLine !== anchor.startLine
          ? `${anchor.startLine}-${anchor.endLine}`
          : String(anchor.startLine)
        return `${base}:${range}`
      }
      const line = oneLine(anchor.quote)
      return line.length <= 28 ? line : `${line.slice(0, 27)}…`
    }

    function formatDiffPlace(anchor) {
      if (anchor.side === 'file' || anchor.startLine === undefined) return anchor.path
      const range = anchor.endLine && anchor.endLine !== anchor.startLine
        ? `${anchor.startLine}-${anchor.endLine}`
        : String(anchor.startLine)
      return `${anchor.path}:${anchor.side}${range}`
    }

    function computePopoverStyle(rect) {
      if (typeof window === 'undefined') return { top: 80, left: 24 }
      const vw = window.innerWidth || 800
      const vh = window.innerHeight || 600
      const w = Math.min(368, vw - 24)
      const estH = 224
      if (!rect) return { top: Math.max(16, Math.round((vh - estH) / 2)), left: Math.max(12, Math.round((vw - w) / 2)) }
      const left = Math.max(12, Math.min(vw - w - 12, Math.round(rect.left)))
      const below = rect.bottom + 10
      const top = below + estH <= vh - 12
        ? Math.round(below)
        : Math.max(12, Math.round(rect.top - estH - 10))
      return { top, left }
    }

    function computeHoverStyle(rect) {
      if (typeof window === 'undefined' || !rect) return { top: 60, left: 16 }
      const vw = window.innerWidth || 800
      const maxW = Math.min(320, vw - 24)
      const left = Math.max(12, Math.min(vw - maxW - 12, Math.round(rect.left)))
      if (rect.top >= 110) {
        return { top: Math.round(rect.top - 8), left, transform: 'translateY(-100%)' }
      }
      return { top: Math.round(rect.bottom + 8), left }
    }

    function buildForgeMap(items, targetSource) {
      const byPath = new Map()
      const kind = targetSource?.kind === 'change' ? 'cr' : 'local'
      const url = targetSource?.kind === 'change' ? targetSource.url : undefined
      for (const item of items) {
        if (item.status === 'resolved') continue
        const { anchor } = item
        if (anchor?.kind !== 'git-diff' || anchor.source !== kind) continue
        if (kind === 'cr' && url && anchor.changeUrl && anchor.changeUrl !== url) continue
        const place = anchor.side === 'file' || anchor.startLine === undefined
          ? 'file'
          : { side: anchor.side, startLine: anchor.startLine, endLine: anchor.endLine ?? anchor.startLine }
        const entry = {
          key: item.id,
          place,
          ...(anchor.digest ? { digest: anchor.digest } : {}),
          version: `${item.updatedAt}:${item.status}:${item.enabled ? 1 : 0}`,
        }
        const list = byPath.get(anchor.path)
        if (list) list.push(entry)
        else byPath.set(anchor.path, [entry])
      }
      return byPath
    }

    const MAX_STORED_SESSIONS = 32
    const EMPTY_SESSION = Object.freeze({ items: [], loaded: false, loading: false, saving: false, error: null, fetchedAt: 0 })

    function createStore() {
      const sessions = new Map()
      const listeners = new Map()
      const inflight = new Map()
      const generations = new Map()
      let channel = null

      const get = sessionId => (sessionId ? sessions.get(sessionId) ?? EMPTY_SESSION : EMPTY_SESSION)

      const bumpGen = sessionId => {
        const next = (generations.get(sessionId) ?? 0) + 1
        generations.set(sessionId, next)
        return next
      }

      const notify = sessionId => {
        const set = listeners.get(sessionId)
        if (!set) return
        for (const fn of set) fn()
      }

      const setSession = (sessionId, patch) => {
        const prev = get(sessionId)
        const next = { ...prev, ...patch }
        sessions.delete(sessionId)
        sessions.set(sessionId, next)
        if (sessions.size > MAX_STORED_SESSIONS) {
          for (const id of sessions.keys()) {
            if (id === sessionId || listeners.has(id) || inflight.has(id)) continue
            sessions.delete(id)
            generations.delete(id)
            if (sessions.size <= MAX_STORED_SESSIONS) break
          }
        }
        notify(sessionId)
        return next
      }

      const postSync = (sessionId, items, updatedAt) => {
        if (!channel || typeof BroadcastChannel !== 'function') return
        try { BroadcastChannel.prototype.postMessage.call(channel, { type: 'sync', sessionId, items, updatedAt }) } catch {}
      }

      const load = (sessionId, force = false) => {
        if (!sessionId) return Promise.resolve([])
        const current = get(sessionId)
        if (!force && current.loaded) return Promise.resolve(current.items)
        const existing = inflight.get(sessionId)
        if (existing && !force) return existing
        const gen = bumpGen(sessionId)
        setSession(sessionId, { loading: true, error: null })
        const url = `${STATE_PATH}?sessionId=${encodeURIComponent(sessionId)}`
        const req = fetch(url, { headers: { accept: 'application/json' } })
          .then(async res => {
            const data = await res.json().catch(() => ({}))
            if (!res.ok) throw new Error(data.message ?? `HTTP ${res.status}`)
            const items = Array.isArray(data.items) ? data.items : []
            if (generations.get(sessionId) !== gen) return get(sessionId).items
            setSession(sessionId, { items, loaded: true, loading: false, error: null, fetchedAt: Date.now() })
            return items
          })
          .catch(error => {
            if (generations.get(sessionId) === gen) {
              setSession(sessionId, { loading: false, error: error?.message ?? String(error) })
            }
            return get(sessionId).items
          })
          .finally(() => {
            if (inflight.get(sessionId) === req) inflight.delete(sessionId)
          })
        inflight.set(sessionId, req)
        return req
      }

      const operate = async payload => {
        const sessionId = payload?.sessionId
        if (!sessionId) throw new Error('missing sessionId')
        bumpGen(sessionId)
        setSession(sessionId, { saving: true, error: null })
        try {
          const res = await fetch(OP_PATH, {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify(payload),
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) throw new Error(data.message ?? `HTTP ${res.status}`)
          bumpGen(sessionId)
          const items = Array.isArray(data.items) ? data.items : get(sessionId).items
          setSession(sessionId, { items, loaded: true, saving: false, error: null, fetchedAt: Date.now() })
          postSync(sessionId, items, data.updatedAt ?? Date.now())
          return data
        } catch (error) {
          setSession(sessionId, { saving: false, error: error?.message ?? String(error) })
          throw error
        }
      }

      const subscribe = (sessionId, fn) => {
        if (!sessionId) return () => {}
        let set = listeners.get(sessionId)
        if (!set) { set = new Set(); listeners.set(sessionId, set) }
        set.add(fn)
        return () => {
          set.delete(fn)
          if (set.size === 0) listeners.delete(sessionId)
        }
      }

      const connect = () => {
        if (typeof BroadcastChannel === 'function') {
          try {
            channel = new BroadcastChannel(CHANNEL_NAME)
            channel.addEventListener('message', event => {
              const msg = event?.data
              if (msg?.type === 'sync' && typeof msg.sessionId === 'string' && Array.isArray(msg.items)) {
                bumpGen(msg.sessionId)
                setSession(msg.sessionId, { items: msg.items, loaded: true, loading: false, error: null, fetchedAt: Date.now() })
              }
            })
          } catch {
            channel = null
          }
        }
        return () => {
          try { channel?.close?.() } catch {}
          channel = null
          sessions.clear()
          inflight.clear()
          generations.clear()
          clearChatHighlights()
        }
      }

      return { get, load, operate, subscribe, connect }
    }

    const MAX_COMPOSER_DRAFTS = 32
    const ANNOTATE_KEYS = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '') ? '⌘⇧A' : 'Ctrl+Shift+A'
    function createUiBus() {
      let draft = null
      let revealSeq = 0
      let revealTarget = null
      const listeners = new Set()
      const notes = new Map()
      const emit = () => { for (const fn of listeners) fn() }
      return {
        get: () => draft,
        getReveal: () => revealSeq,
        getRevealTarget: () => revealTarget,
        getDraft: key => notes.get(key),
        saveDraft: (key, text) => {
          notes.delete(key)
          notes.set(key, text)
          if (notes.size > MAX_COMPOSER_DRAFTS) notes.delete(notes.keys().next().value)
        },
        dropDraft: key => { notes.delete(key) },
        clearDrafts: () => { notes.clear() },
        subscribe: fn => { listeners.add(fn); return () => listeners.delete(fn) },
        open: next => { draft = next; emit() },
        close: () => { if (draft !== null) { draft = null; emit() } },
        revealDock: sessionId => { revealTarget = sessionId; revealSeq += 1; emit() },
      }
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'en', DICTS.en), 'annotations: locale en')
        ctx.effect(() => ctx.locale.register(NS, 'zh', DICTS.zh), 'annotations: locale zh')
        const bindT = () => ctx.locale.bind(NS)

        const store = createStore()
        const uiBus = createUiBus()

        ctx.effect(() => store.connect(), 'annotations: broadcast channel')

        ctx.effect(() => () => {
          clearChatHighlights()
          dismissReturn()
          uiBus.clearDrafts()
        }, 'annotations: cleanup')

        const useLocaleT = () => {
          const rev = React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot()?.revision ?? 0)
          return React.useMemo(() => bindT(), [rev])
        }

        const useSessionAnnotations = (sessionId, shouldLoad = true) => {
          const snap = React.useSyncExternalStore(
            React.useCallback(fn => store.subscribe(sessionId, fn), [sessionId]),
            () => store.get(sessionId),
          )
          React.useEffect(() => {
            if (sessionId && shouldLoad) void store.load(sessionId)
          }, [sessionId, shouldLoad])
          return snap
        }

        const intentLabel = (t, intent) => {
          switch (intent) {
            case 'fix': return t('intentFix')
            case 'question': return t('intentQuestion')
            case 'revise': return t('intentRevise')
            case 'constraint': return t('intentConstraint')
            default: return t('intentNote')
          }
        }

        const notifyUser = (text, ok = false) => {
          const menus = ctx.get?.('contextMenus')
          if (typeof menus?.notify === 'function') {
            menus.notify(text, ok)
            return true
          }
          return false
        }

        const removeWithUndo = (sessionId, items, payload) => store.operate(payload).then(() => {
          const menus = ctx.get?.('contextMenus')
          if (typeof menus?.notify !== 'function' || items.length === 0) return
          const t = bindT()
          menus.notify(items.length > 1 ? t('clearedMany', { n: items.length }) : t('removed'), true, {
            label: t('undo'),
            failureLabel: t('undoFailed'),
            run: async () => {
              for (const item of items) {
                await store.operate({ sessionId, action: 'add', anchor: item.anchor, note: item.note, intent: item.intent })
              }
            },
          })
        })
        const removeItemWithUndo = (sessionId, item) => removeWithUndo(sessionId, [item], { sessionId, action: 'remove', id: item.id })

        const openDiffTarget = (sessionId, anchor) => {
          const forge = ctx.get('forgeChanges')
          if (!forge || anchor.kind !== 'git-diff') return false
          try {
            const source = anchor.source === 'cr' && anchor.changeUrl
              ? { kind: 'change', url: anchor.changeUrl }
              : { kind: 'local' }
            forge.open({ sessionId, source }, { path: anchor.path })
            return true
          } catch {
            return false
          }
        }

        const sentDeleteDesc = (t, turn) => (turn ? t('deleteSentTurnDesc', { n: turn }) : t('deleteSentDesc'))
        const sentEditNotice = (t, turn) => (turn ? t('editSentTurnNotice', { n: turn }) : t('editSentNotice'))
        const sentOverwriteDesc = (t, turn) => (turn ? t('overwriteSentTurnDesc', { n: turn }) : t('overwriteSentDesc'))

        const buildDiffLabels = t => ({
          codeLabel: t('diffCodeLabel'),
          wrapLabel: t('diffWrap'),
          unwrapLabel: t('diffUnwrap'),
          copy: t('copy'),
          copied: t('copied'),
          collapseAria: t('diffCollapseAria'),
          expandAria: n => t('diffExpandAria', { n }),
          collapse: t('diffCollapse'),
          expand: n => t('diffExpand', { n }),
        })

        const renderSentDiff = (t, oldNote, newNote, maxLines = 8) => {
          const diffs = [{ path: t('sentNoteDiffPath'), oldText: oldNote, newText: newNote }]
          const tot = typeof diffTotals === 'function' ? diffTotals(diffs) : null
          const added = tot ? (tot.added ?? tot.additions ?? 0) : 0
          const removed = tot ? (tot.removed ?? tot.deletions ?? 0) : 0
          return h('div', { className: 'dann-diff-wrap' },
            h('div', { className: 'dann-diff-head' },
              h('span', { className: 'dann-diff-title' }, t('sentNoteDiffLabel')),
              tot && (added > 0 || removed > 0)
                ? h('span', { className: 'dann-diff-stats', 'aria-label': `+${added} -${removed}` },
                  h('span', { className: 'dann-stat-add' }, `+${added}`),
                  h('span', { className: 'dann-stat-del' }, `−${removed}`))
                : null),
            DiffBlock
              ? h(DiffBlock, { diffs, labels: buildDiffLabels(t), maxLines, className: 'dann-diff-block' })
              : h('pre', { className: 'dann-diff-fallback' }, `- ${oldNote}\n+ ${newNote}`))
        }

        function ConfirmDialog({ title, description, confirmLabel, busy, error, nested, wide, children, onConfirm, onClose, Portal }) {
          const t = useLocaleT()
          const close = () => { if (!busy) onClose() }
          const footer = h(React.Fragment, null,
            renderBtn({
              size: 'sm',
              variant: 'outline',
              disabled: busy,
              'data-modal-autofocus': true,
              onClick: close,
            }, t('cancel')),
            renderBtn({
              size: 'sm',
              variant: 'primary',
              className: 'dann-danger-fill',
              disabled: busy,
              'aria-busy': busy || undefined,
              onClick: onConfirm,
            }, confirmLabel))
          const body = children || error
            ? h('div', { className: 'dann-confirm-body' },
              children,
              error ? h('div', { className: 'dann-pop-err', role: 'alert' }, error) : null)
            : undefined
          if (Modal) {
            return h(Modal, {
              open: true,
              onClose: close,
              title,
              description,
              closeLabel: t('close'),
              tone: 'warning',
              backdropBlur: nested ? false : undefined,
              className: wide ? 'dann-confirm-modal dann-modal-wide' : 'dann-confirm-modal',
              contentClassName: wide ? 'dann-modal-scroll' : undefined,
              footer,
            }, body)
          }
          const card = h('div', {
            className: 'dann-pop',
            'data-dann-ui': '',
            role: 'dialog',
            'aria-modal': 'true',
            'aria-label': title,
          },
          h('p', { className: 'dann-confirm-desc' }, description),
          body,
          h('div', { className: 'dann-fb-foot' }, footer))
          return Portal ? h(Portal, null, card) : card
        }

        function AnnotationComposer({ request, onClose, Portal }) {
          const t = useLocaleT()
          const draftKey = `${request.sessionId}:${request.itemId ? `id:${request.itemId}` : JSON.stringify(request.anchor)}`
          const [note, setNote] = React.useState(() => uiBus.getDraft(draftKey) ?? request.initialNote ?? '')
          const noteRef = React.useRef(note)
          noteRef.current = note
          const [intent, setIntent] = React.useState(request.initialIntent ?? (
            request.anchor.kind === 'git-diff' ? 'fix' : 'note'
          ))
          const [busy, setBusy] = React.useState(false)
          const [err, setErr] = React.useState('')
          const [confirmDelete, setConfirmDelete] = React.useState(false)
          const [confirmOverwrite, setConfirmOverwrite] = React.useState(false)
          const inputRef = React.useRef(null)
          const popRef = React.useRef(null)

          const dismiss = React.useCallback(() => {
            const value = noteRef.current
            if (value.trim() && value !== (request.initialNote ?? '')) uiBus.saveDraft(draftKey, value)
            else uiBus.dropDraft(draftKey)
            onClose()
          }, [draftKey, onClose, request.initialNote])

          React.useEffect(() => {
            if (Modal || typeof document === 'undefined') return undefined
            inputRef.current?.focus?.()
            const onKey = event => {
              if (event.key === 'Escape' && !event.isComposing && event.keyCode !== 229 && !document.querySelector('[data-menu-popup],[role="menu"]')) {
                event.preventDefault()
                dismiss()
              }
            }
            const onPointer = event => {
              if (popRef.current && !popRef.current.contains(event.target)) dismiss()
            }
            document.addEventListener('keydown', onKey)
            document.addEventListener('pointerdown', onPointer)
            return () => {
              document.removeEventListener('keydown', onKey)
              document.removeEventListener('pointerdown', onPointer)
            }
          }, [dismiss])

          const discard = () => {
            uiBus.dropDraft(draftKey)
            onClose()
          }

          const liveItem = request.mode === 'edit' && request.itemId
            ? store.get(request.sessionId).items.find(entry => entry.id === request.itemId)
            : null
          const isConsumed = request.status === 'consumed' || liveItem?.status === 'consumed'
          const consumedTurn = liveItem?.consumedAtTurn ?? request.consumedAtTurn
          const originalNote = liveItem?.note ?? request.initialNote ?? ''
          const originalIntent = liveItem?.intent ?? request.initialIntent ?? 'note'
          const cleanNote = note.trim()
          const sentNoteChanged = Boolean(request.mode === 'edit' && isConsumed && cleanNote && cleanNote !== originalNote.trim())
          const sentHasChanges = Boolean(sentNoteChanged || intent !== originalIntent)

          const commitUpdate = async () => {
            const clean = note.trim()
            if (!clean || busy) return
            setBusy(true)
            setErr('')
            try {
              if (request.mode === 'edit' && request.itemId) {
                await store.operate({ sessionId: request.sessionId, action: 'update', id: request.itemId, note: clean, intent })
              } else {
                await store.operate({ sessionId: request.sessionId, action: 'add', anchor: request.anchor, note: clean, intent })
              }
              setConfirmOverwrite(false)
              uiBus.dropDraft(draftKey)
              onClose()
            } catch (error) {
              setErr(error?.message || t('saveFailed'))
              setBusy(false)
            }
          }

          const copyAsDraft = async () => {
            const clean = note.trim()
            if (!clean || busy) return
            setBusy(true)
            setErr('')
            try {
              await store.operate({ sessionId: request.sessionId, action: 'add', anchor: request.anchor, note: clean, intent })
              uiBus.dropDraft(draftKey)
              uiBus.revealDock(request.sessionId)
              onClose()
            } catch (error) {
              setErr(error?.message || t('saveFailed'))
              setBusy(false)
            }
          }

          const submit = async () => {
            const clean = note.trim()
            if (!clean || busy) return
            if (request.mode === 'edit' && isConsumed) {
              if (!sentHasChanges) return
              setErr('')
              setConfirmOverwrite(true)
              return
            }
            await commitUpdate()
          }

          const removeItem = async () => {
            if (!request.itemId || busy) return
            setBusy(true)
            setErr('')
            try {
              await removeWithUndo(request.sessionId, [{ anchor: request.anchor, note: request.initialNote ?? note, intent: request.initialIntent ?? intent }], { sessionId: request.sessionId, action: 'remove', id: request.itemId })
              setConfirmDelete(false)
              uiBus.dropDraft(draftKey)
              onClose()
            } catch (error) {
              setErr(error?.message || t('saveFailed'))
              setBusy(false)
            }
          }

          const excerpt = request.anchor.kind === 'git-diff'
            ? (request.anchor.snippet || formatDiffPlace(request.anchor))
            : request.anchor.quote
          const pos = React.useMemo(() => computePopoverStyle(request.rect), [request.rect])
          const intentOptions = QUICK_INTENTS.includes(intent) ? QUICK_INTENTS : [...QUICK_INTENTS, intent]
          const title = request.mode === 'edit'
            ? (isConsumed ? t('modalTitleEditSent') : t('modalTitleEdit'))
            : t('modalTitleNew')

          const quoteNode = QuotePreview
            ? h('div', { className: 'dann-quote-wrap' },
              request.anchor.kind === 'git-diff'
                ? h(QuotePreview, {
                  text: excerpt,
                  summary: {
                    label: formatDiffPlace(request.anchor),
                    title: formatDiffPlace(request.anchor),
                    body: request.anchor.snippet || formatDiffPlace(request.anchor),
                  },
                })
                : h(QuotePreview, { text: excerpt }))
            : h('p', { className: 'dann-excerpt', 'data-code': request.anchor.kind === 'git-diff' ? 'true' : undefined }, excerpt)

          const body = h('div', { className: 'dann-modal-body', 'data-dann-ui': '' },
            request.mode === 'edit' && isConsumed
              ? h('div', { className: 'dann-sent-warn', role: 'status' },
                IconWarningTriangleOutlineRegular ? h(IconWarningTriangleOutlineRegular, { size: 15, 'aria-hidden': true }) : null,
                h('span', null, sentEditNotice(t, consumedTurn)))
              : null,
            quoteNode,
            h('textarea', {
              ref: inputRef,
              className: 'dann-textarea',
              'data-modal-autofocus': '',
              value: note,
              placeholder: t('notePlaceholder'),
              'aria-label': t('noteLabel'),
              'aria-describedby': 'dann-enter-hint',
              disabled: busy,
              onChange: event => setNote(event.target.value),
              onKeyDown: event => {
                if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent?.isComposing && !event.isComposing && event.keyCode !== 229) {
                  event.preventDefault()
                  void submit()
                }
              },
            }),
            h('p', { id: 'dann-enter-hint', className: 'dann-pop-hint' }, t('enterHint')),
            sentNoteChanged ? renderSentDiff(t, originalNote, cleanNote, 8) : null,
            err ? h('div', { className: 'dann-pop-err', role: 'alert' }, err) : null,
            h('div', { className: 'dann-intent-group', role: 'group' },
              intentOptions.map(code => renderBtn({
                key: code,
                variant: intent === code ? 'outline' : 'ghost',
                size: 'sm',
                className: 'dann-intent-pill',
                'aria-pressed': intent === code,
                'data-active': intent === code ? 'true' : undefined,
                onClick: () => setIntent(code),
              }, intent === code && IconCheckOutlineRegular ? h(IconCheckOutlineRegular, { size: 12 }) : null, intentLabel(t, code)))))

          const footer = h(React.Fragment, null,
            request.mode === 'edit' && request.itemId
              ? h('div', { className: 'dann-modal-danger-slot' },
                h(Tip, { label: t('remove'), side: 'top', delayMs: 400 },
                  renderBtn({
                    variant: 'ghost',
                    size: 'sm',
                    className: 'dann-icon-btn',
                    'data-danger': 'true',
                    'aria-label': t('remove'),
                    disabled: busy,
                    onClick: () => {
                      if (isConsumed) {
                        setErr('')
                        setConfirmDelete(true)
                      } else {
                        void removeItem()
                      }
                    },
                  }, h(IconTrash, { size: 14 }))))
              : null,
            renderBtn({ size: 'sm', variant: 'ghost', disabled: busy, onClick: discard }, t('cancel')),
            request.mode === 'edit' && isConsumed
              ? h(React.Fragment, null,
                renderBtn({
                  size: 'sm',
                  variant: 'outline',
                  disabled: busy || !cleanNote || !sentHasChanges,
                  onClick: () => void submit(),
                }, t('overwriteSent')),
                renderBtn({
                  size: 'sm',
                  variant: 'primary',
                  icon: IconPlusOutlineRegular ? h(IconPlusOutlineRegular, { size: 14 }) : undefined,
                  disabled: busy || !cleanNote,
                  onClick: () => void copyAsDraft(),
                }, t('copyAsDraft')))
              : renderBtn({
                size: 'sm',
                variant: 'primary',
                icon: request.mode === 'edit'
                  ? (IconCheckOutlineRegular ? h(IconCheckOutlineRegular, { size: 14 }) : undefined)
                  : (IconPlusOutlineRegular ? h(IconPlusOutlineRegular, { size: 14 }) : undefined),
                disabled: busy || !cleanNote,
                onClick: () => void submit(),
              }, request.mode === 'edit' ? t('save') : t('add')))

          const confirmEl = confirmDelete
            ? h(ConfirmDialog, {
              title: t('deleteSentTitle'),
              description: sentDeleteDesc(t, consumedTurn),
              confirmLabel: t('remove'),
              busy,
              error: err,
              nested: true,
              onConfirm: () => void removeItem(),
              onClose: () => { setConfirmDelete(false); setErr('') },
              Portal,
            })
            : confirmOverwrite
              ? h(ConfirmDialog, {
                title: t('overwriteSentTitle'),
                description: sentOverwriteDesc(t, consumedTurn),
                confirmLabel: t('overwriteSentConfirm'),
                busy,
                error: err,
                nested: true,
                wide: sentNoteChanged,
                onConfirm: () => void commitUpdate(),
                onClose: () => { setConfirmOverwrite(false); setErr('') },
                Portal,
              }, sentNoteChanged ? renderSentDiff(t, originalNote, cleanNote, 10) : undefined)
              : null

          if (Modal) {
            const modalEl = h(Modal, {
              open: true,
              onClose: dismiss,
              title,
              closeLabel: t('close'),
              className: sentNoteChanged ? 'dann-modal dann-modal-wide' : 'dann-modal',
              contentClassName: sentNoteChanged ? 'dann-modal-scroll' : undefined,
              footer,
            }, body)
            return confirmEl ? h(React.Fragment, null, modalEl, confirmEl) : modalEl
          }

          const card = h('div', {
            ref: popRef,
            className: 'dann-pop',
            'data-dann-ui': '',
            role: 'dialog',
            'aria-label': title,
            style: pos,
          },
          body,
          h('div', { className: 'dann-fb-foot' }, footer))

          const fallbackEl = Portal ? h(Portal, null, card) : card
          return confirmEl ? h(React.Fragment, null, fallbackEl, confirmEl) : fallbackEl
        }

        function SelectionActionBar({ sessionId, dismiss, readText, clearSelection, inputActions, useSession }) {
          const t = useLocaleT()
          const enabled = useSession
            ? useSession(s => !s.removed && (s.subagent === null || s.subagent.address.mode === 'continuable'))
            : true

          React.useEffect(() => {
            if (!enabled) dismiss()
          }, [enabled, dismiss])

          if (!enabled) return null

          const onQuote = () => {
            const text = readText()
            if (text === null) { dismiss(); return }
            if (!inputActions?.insertQuote?.(text)) return
            clearSelection()
            dismiss()
          }

          const onAnnotate = () => {
            const text = readText()
            if (text === null) { dismiss(); return }
            const captured = captureSelectionAnchor(text)
            if (!captured) { dismiss(); return }
            clearSelection()
            dismiss()
            uiBus.open({
              mode: 'create',
              sessionId,
              anchor: captured.anchor,
              rect: captured.rect,
            })
          }

          const sideChat = typeof window !== 'undefined' && sessionId ? window.__DSH_SIDE_CHAT__ : null
          const canAsk = Boolean(sideChat?.canAsk?.(sessionId))
          const canBtw = Boolean(canAsk && typeof sideChat?.btw === 'function')
          const onAsk = () => {
            const text = readText()
            if (text) {
              sideChat.ask(text)
              clearSelection()
            }
            dismiss()
          }
          const onBtw = () => {
            const text = readText()
            if (text) {
              sideChat.btw(sessionId, text)
              clearSelection()
            }
            dismiss()
          }

          return h('div', { className: 'dann-selbar', 'data-dann-ui': '', role: 'toolbar' },
            renderBtn({
              variant: 'ghost',
              size: 'sm',
              className: 'dann-selbtn',
              'aria-label': t('quoteAdd'),
              onPointerDown: event => { event.preventDefault() },
              onClick: onQuote,
            }, t('quoteAdd')),
            h('span', { className: 'dann-seldiv', 'aria-hidden': true }),
            h(Tip, { label: t('annotateShortcut', { keys: ANNOTATE_KEYS }), side: 'top', delayMs: 400 },
              renderBtn({
                variant: 'ghost',
                size: 'sm',
                className: 'dann-selbtn',
                'aria-label': t('annotate'),
                'aria-keyshortcuts': 'Meta+Shift+A Control+Shift+A',
                onPointerDown: event => { event.preventDefault() },
                onClick: onAnnotate,
              }, t('annotate'))),
            canAsk ? h('span', { className: 'dann-seldiv', 'aria-hidden': true }) : null,
            canAsk ? renderBtn({
              variant: 'ghost',
              size: 'sm',
              className: 'dann-selbtn',
              'aria-label': sideChat.label(),
              onPointerDown: event => { event.preventDefault() },
              onClick: onAsk,
            }, sideChat.label()) : null,
            canBtw ? h('span', { className: 'dann-seldiv', 'aria-hidden': true }) : null,
            canBtw ? renderBtn({
              variant: 'ghost',
              size: 'sm',
              className: 'dann-selbtn',
              'aria-label': t('sideBtw'),
              onPointerDown: event => { event.preventDefault() },
              onClick: onBtw,
            }, t('sideBtw')) : null)
        }

        function InputDock({ sessionId, session, inputState, inputActions, useSession, useDocumentPortal }) {
          const Portal = useDocumentPortal?.()
          const t = useLocaleT()
          const blank = Boolean(session?.blank ?? (typeof useSession === 'function' ? useSession(s => s?.blank) : false))
          const snap = useSessionAnnotations(sessionId, !blank)
          const activeComposer = React.useSyncExternalStore(uiBus.subscribe, uiBus.get)
          const revealSeq = React.useSyncExternalStore(uiBus.subscribe, uiBus.getReveal)
          const [expanded, setExpanded] = React.useState(false)
          const [notice, setNotice] = React.useState('')
          const [hoverCard, setHoverCard] = React.useState(null)
          const [confirmClear, setConfirmClear] = React.useState(false)
          const [clearing, setClearing] = React.useState(false)
          const [clearErr, setClearErr] = React.useState('')
          const hoverItemIdRef = React.useRef(null)
          const updateHoverCard = React.useCallback(next => {
            hoverItemIdRef.current = next ? next.item.id : null
            setHoverCard(next)
          }, [])
          const prevPhaseRef = React.useRef(inputState?.phase)
          const prevRevealRef = React.useRef(revealSeq)
          const dockRef = React.useRef(null)
          const overCardRef = React.useRef(false)
          const hoverTimersRef = React.useRef({ open: null, close: null })

          const drafts = React.useMemo(() => snap.items.filter(item => item.status === 'draft'), [snap.items])
          const hasDrafts = Boolean(sessionId && drafts.length > 0)

          React.useEffect(() => {
            if (!hasDrafts || activeComposer) {
              updateHoverCard(null)
              overCardRef.current = false
            }
          }, [hasDrafts, activeComposer, updateHoverCard])

          React.useEffect(() => {
            if (drafts.length <= 1 && expanded) setExpanded(false)
          }, [drafts.length, expanded])

          React.useEffect(() => {
            if (revealSeq !== prevRevealRef.current) {
              prevRevealRef.current = revealSeq
              if (uiBus.getRevealTarget() === sessionId) {
                if (drafts.length > 1) setExpanded(true)
                dockRef.current?.scrollIntoView?.({ block: 'nearest' })
              }
            }
          }, [revealSeq, sessionId, drafts.length])

          React.useEffect(() => {
            if (!notice) return undefined
            const timer = setTimeout(() => setNotice(''), 3000)
            return () => clearTimeout(timer)
          }, [notice])

          React.useEffect(() => {
            if (!sessionId) return undefined
            const phase = inputState?.phase
            const prev = prevPhaseRef.current
            prevPhaseRef.current = phase
            if (prev === 'sending' && phase !== 'sending') {
              const hasPending = store.get(sessionId).items.some(item => item.status === 'draft')
              if (hasPending) {
                void store.load(sessionId, true)
                const timer = setTimeout(() => { void store.load(sessionId, true) }, 700)
                return () => clearTimeout(timer)
              }
            }
            return undefined
          }, [sessionId, inputState?.phase])

          React.useEffect(() => {
            if (!sessionId || typeof window === 'undefined' || typeof document === 'undefined') return undefined
            const onWake = () => {
              if (document.visibilityState === 'hidden') return
              const current = store.get(sessionId)
              if (Date.now() - current.fetchedAt < WAKE_COOLDOWN_MS) return
              void store.load(sessionId, true)
            }
            const onShortcut = event => {
              if (!(event.metaKey || event.ctrlKey) || !event.shiftKey || event.key.toLowerCase() !== 'a') return
              if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
              const sel = window.getSelection?.()
              if (!sel || sel.isCollapsed) return
              const anchorEl = sel.anchorNode?.nodeType === 1 ? sel.anchorNode : sel.anchorNode?.parentElement
              if (!anchorEl?.closest?.('[data-conversation-scroll]')) return
              const captured = captureSelectionAnchor(sel.toString())
              if (!captured) return
              event.preventDefault()
              sel.removeAllRanges?.()
              uiBus.open({ mode: 'create', sessionId, anchor: captured.anchor, rect: captured.rect })
            }
            window.addEventListener('focus', onWake)
            document.addEventListener('visibilitychange', onWake)
            document.addEventListener('keydown', onShortcut)
            return () => {
              window.removeEventListener('focus', onWake)
              document.removeEventListener('visibilitychange', onWake)
              document.removeEventListener('keydown', onShortcut)
            }
          }, [sessionId])

          React.useEffect(() => {
            syncChatHighlights(drafts)
            return () => { clearChatHighlights() }
          }, [drafts])

          React.useEffect(() => {
            if (!hasDrafts || typeof document === 'undefined') return undefined
            const clearTimers = () => {
              if (hoverTimersRef.current.open !== null) { clearTimeout(hoverTimersRef.current.open); hoverTimersRef.current.open = null }
              if (hoverTimersRef.current.close !== null) { clearTimeout(hoverTimersRef.current.close); hoverTimersRef.current.close = null }
            }
            const scheduleClose = () => {
              if (hoverTimersRef.current.open !== null) { clearTimeout(hoverTimersRef.current.open); hoverTimersRef.current.open = null }
              if (hoverItemIdRef.current === null || hoverTimersRef.current.close !== null) return
              hoverTimersRef.current.close = setTimeout(() => {
                hoverTimersRef.current.close = null
                if (!overCardRef.current) updateHoverCard(null)
              }, 160)
            }
            let rafId = 0
            let pendingX = 0
            let pendingY = 0
            let pendingTarget = null
            const flushMove = () => {
              rafId = 0
              if (uiBus.get() !== null) return
              if (overCardRef.current) return
              const target = pendingTarget
              if (!target || typeof target.closest !== 'function' || !target.closest('[data-conversation-scroll]')) {
                scheduleClose()
                return
              }
              if (target.closest('[data-dann-ui]')) return
              const hit = hitDraftHighlight(pendingX, pendingY)
              if (!hit) {
                scheduleClose()
                return
              }
              if (hoverTimersRef.current.close !== null) {
                clearTimeout(hoverTimersRef.current.close)
                hoverTimersRef.current.close = null
              }
              if (hoverItemIdRef.current === hit.item.id) return
              if (hoverTimersRef.current.open !== null) clearTimeout(hoverTimersRef.current.open)
              const delay = hoverItemIdRef.current !== null ? 0 : 120
              hoverTimersRef.current.open = setTimeout(() => {
                hoverTimersRef.current.open = null
                updateHoverCard({ item: hit.item, rect: hit.rect })
              }, delay)
            }
            const onPointerMove = event => {
              if (event.pointerType === 'touch') return
              pendingX = event.clientX
              pendingY = event.clientY
              pendingTarget = event.target
              if (!rafId) rafId = requestAnimationFrame(flushMove)
            }
            const onScroll = () => {
              invalidateDraftRectCache()
              clearTimers()
              overCardRef.current = false
              if (hoverItemIdRef.current !== null) updateHoverCard(null)
            }
            const onResize = () => {
              invalidateDraftRectCache()
            }
            const onChatClick = event => {
              if (event.defaultPrevented || event.button !== 0) return
              const target = event.target
              if (!target || typeof target.closest !== 'function') return
              if (!target.closest('[data-conversation-scroll]')) return
              if (target.closest('[data-dann-ui],[data-quote-jump],a,button,input,textarea,summary')) return
              const sel = window.getSelection?.()
              if (sel && !sel.isCollapsed) return
              const hit = hitDraftHighlight(event.clientX, event.clientY)
              if (!hit) return
              clearTimers()
              updateHoverCard(null)
              uiBus.open({
                mode: 'edit',
                sessionId,
                itemId: hit.item.id,
                anchor: hit.item.anchor,
                initialNote: hit.item.note,
                initialIntent: hit.item.intent,
                rect: hit.rect,
              })
            }
            document.addEventListener('pointermove', onPointerMove, { passive: true })
            document.addEventListener('scroll', onScroll, true)
            if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('resize', onResize, { passive: true })
            document.addEventListener('click', onChatClick)
            return () => {
              if (rafId) cancelAnimationFrame(rafId)
              clearTimers()
              document.removeEventListener('pointermove', onPointerMove)
              document.removeEventListener('scroll', onScroll, true)
              if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') window.removeEventListener('resize', onResize)
              document.removeEventListener('click', onChatClick)
            }
          }, [hasDrafts, sessionId, updateHoverCard])

          const composerNode = activeComposer && activeComposer.sessionId === sessionId
            ? h(AnnotationComposer, { request: activeComposer, onClose: uiBus.close, Portal })
            : null

          if (!hasDrafts) return composerNode

          const reportNotFound = () => {
            if (!notifyUser(t('notFound'), false)) setNotice(t('notFound'))
          }

          const handleJump = item => {
            if (item.anchor.kind === 'git-diff') {
              if (!openDiffTarget(sessionId, item.anchor)) reportNotFound()
              return
            }
            if (!jumpToMessageAnchor(item.anchor, { text: t('back'), hint: t('backHint') })) reportNotFound()
          }

          const openEdit = item => {
            uiBus.open({
              mode: 'edit',
              sessionId,
              itemId: item.id,
              anchor: item.anchor,
              initialNote: item.note,
              initialIntent: item.intent,
            })
          }

          const composerEmpty = typeof inputState?.draft !== 'string' || inputState.draft.trim() === ''
          const handleSendNow = () => {
            if (!inputActions) return
            if (composerEmpty && typeof inputActions.setDraft === 'function') {
              inputActions.setDraft(t('dockDefaultPrompt'))
            }
            inputActions.submit?.()
          }

          const single = drafts.length === 1 ? drafts[0] : null
          const liveHovered = hoverCard && !activeComposer
            ? drafts.find(item => item.id === hoverCard.item.id) ?? null
            : null
          const hoverEl = liveHovered
            ? h('div', {
              className: 'dann-hover',
              'data-dann-ui': '',
              role: 'tooltip',
              style: computeHoverStyle(hoverCard.rect),
              onPointerEnter: () => {
                overCardRef.current = true
                if (hoverTimersRef.current.close !== null) {
                  clearTimeout(hoverTimersRef.current.close)
                  hoverTimersRef.current.close = null
                }
              },
              onPointerLeave: () => {
                overCardRef.current = false
                if (hoverTimersRef.current.close !== null) clearTimeout(hoverTimersRef.current.close)
                hoverTimersRef.current.close = setTimeout(() => {
                  hoverTimersRef.current.close = null
                  if (!overCardRef.current) updateHoverCard(null)
                }, 140)
              },
            },
            h('div', { className: 'dann-hover-body' },
              liveHovered.intent !== 'note' ? h('div', null, h(Tag, { tone: 'neutral' }, intentLabel(t, liveHovered.intent))) : null,
              h('div', { className: 'dann-hover-note' }, liveHovered.note)),
            h('div', { className: 'dann-hover-acts' },
              h(Tip, { label: t('edit'), side: 'top', delayMs: 400 },
                renderBtn({
                  variant: 'ghost',
                  size: 'sm',
                  className: 'dann-icon-btn',
                  'aria-label': t('edit'),
                  onClick: () => {
                    const rect = hoverCard.rect
                    overCardRef.current = false
                    updateHoverCard(null)
                    uiBus.open({
                      mode: 'edit',
                      sessionId,
                      itemId: liveHovered.id,
                      anchor: liveHovered.anchor,
                      initialNote: liveHovered.note,
                      initialIntent: liveHovered.intent,
                      rect,
                    })
                  },
                }, h(IconEdit, { size: 13 }))),
              h(Tip, { label: t('remove'), side: 'top', delayMs: 400 },
                renderBtn({
                  variant: 'ghost',
                  size: 'sm',
                  className: 'dann-icon-btn',
                  'data-danger': 'true',
                  'aria-label': t('remove'),
                  onClick: () => {
                    overCardRef.current = false
                    updateHoverCard(null)
                    void removeItemWithUndo(sessionId, liveHovered)
                  },
                }, h(IconTrash, { size: 13 })))))
            : null
          const hoverNode = hoverEl && Portal ? h(Portal, null, hoverEl) : hoverEl

          const handleConfirmClear = async () => {
            if (clearing) return
            setClearing(true)
            setClearErr('')
            try {
              await removeWithUndo(sessionId, drafts, { sessionId, action: 'clear', scope: 'draft' })
              setConfirmClear(false)
            } catch (error) {
              setClearErr(error?.message || t('saveFailed'))
            } finally {
              setClearing(false)
            }
          }

          return h(React.Fragment, null,
            composerNode,
            hoverNode,
            confirmClear
              ? h(ConfirmDialog, {
                title: t('clearTitle'),
                description: t('clearDesc', { n: drafts.length }),
                confirmLabel: t('dockClear'),
                busy: clearing,
                error: clearErr,
                onConfirm: () => void handleConfirmClear(),
                onClose: () => { setConfirmClear(false); setClearErr('') },
                Portal,
              })
              : null,
            h('div', { ref: dockRef, className: 'dann-dock', 'data-dann-ui': '' },
              h('div', { className: 'dann-dock-panel' },
                single
                  ? h('div', { className: 'dann-dock-bar' },
                    h('span', { className: 'dann-lead', 'aria-hidden': true }, h(IconPin, { size: 15 })),
                    h('div', { className: 'dann-dock-single' },
                      h(Tip, { label: t('jump'), side: 'top', delayMs: 500 },
                        h('button', {
                          type: 'button',
                          className: 'dann-single-quote',
                          onClick: () => handleJump(single),
                        }, shortTargetText(single.anchor))),
                      single.intent !== 'note' ? h(Tag, { tone: 'neutral' }, intentLabel(t, single.intent)) : null,
                      h(Tip, { label: t('edit'), side: 'top', delayMs: 500 },
                        h('button', {
                          type: 'button',
                          className: 'dann-single-note',
                          onClick: () => openEdit(single),
                        }, oneLine(single.note)))),
                    h('div', { className: 'dann-dock-right' },
                      composerEmpty && inputActions
                        ? h(Tip, { label: t('dockSendHint'), side: 'top', delayMs: 500 },
                          renderBtn({ size: 'sm', variant: 'outline', onClick: handleSendNow }, t('dockSendNow')))
                        : null,
                      h(Tip, { label: t('edit'), side: 'top', delayMs: 500 },
                        renderBtn({
                          variant: 'ghost',
                          size: 'sm',
                          className: 'dann-icon-btn',
                          'aria-label': t('edit'),
                          onClick: () => openEdit(single),
                        }, h(IconEdit, { size: 14 }))),
                      h(Tip, { label: t('remove'), side: 'top', delayMs: 500 },
                        renderBtn({
                          variant: 'ghost',
                          size: 'sm',
                          className: 'dann-icon-btn',
                          'data-danger': 'true',
                          'aria-label': t('remove'),
                          onClick: () => void removeItemWithUndo(sessionId, single),
                        }, h(IconClose, { size: 14 })))))
                  : h(React.Fragment, null,
                    h('div', { className: 'dann-dock-bar' },
                      h('button', {
                        type: 'button',
                        className: 'dann-dock-header-btn',
                        'aria-expanded': expanded,
                        'aria-label': expanded ? t('dockCollapse') : t('dockExpand'),
                        onClick: () => setExpanded(v => !v),
                      },
                      h('span', { className: 'dann-lead', 'aria-hidden': true }, h(IconPin, { size: 15 })),
                      h('span', null, t('dockPending', { n: drafts.length }))),
                      h('div', { className: 'dann-dock-right' },
                        composerEmpty && inputActions
                          ? h(Tip, { label: t('dockSendHint'), side: 'top', delayMs: 500 },
                            renderBtn({ size: 'sm', variant: 'outline', onClick: handleSendNow }, t('dockSendNow')))
                          : null,
                        h(Tip, { label: expanded ? t('dockCollapse') : t('dockExpand'), side: 'top', delayMs: 500 },
                          renderBtn({
                            variant: 'ghost',
                            size: 'sm',
                            className: 'dann-icon-btn',
                            'aria-expanded': expanded,
                            'aria-label': expanded ? t('dockCollapse') : t('dockExpand'),
                            onClick: () => setExpanded(v => !v),
                          }, expanded ? h(IconChevronDown, { size: 14 }) : h(IconChevronUp, { size: 14 }))))),
                    expanded
                      ? h('div', { className: 'dann-drawer' },
                        h('ul', { className: 'dann-list' },
                          drafts.map(item => h('li', { key: item.id, className: 'dann-row' },
                            h('div', { className: 'dann-row-main' },
                              h('div', { className: 'dann-row-top' },
                                item.intent !== 'note' ? h(Tag, { tone: 'neutral' }, intentLabel(t, item.intent)) : null,
                                h(Tip, { label: t('jump'), side: 'top', delayMs: 500 },
                                  h('button', {
                                    type: 'button',
                                    className: 'dann-row-target',
                                    onClick: () => handleJump(item),
                                  }, item.anchor.kind === 'git-diff' ? formatDiffPlace(item.anchor) : `“${oneLine(item.anchor.quote)}”`))),
                              h(Tip, { label: t('edit'), side: 'top', delayMs: 500 },
                                h('button', {
                                  type: 'button',
                                  className: 'dann-row-note',
                                  onClick: () => openEdit(item),
                                }, item.note))),
                            h('div', { className: 'dann-row-acts' },
                              h(Tip, { label: t('edit'), side: 'bottom', delayMs: 500 },
                                renderBtn({
                                  variant: 'ghost',
                                  size: 'sm',
                                  className: 'dann-icon-btn',
                                  'aria-label': t('edit'),
                                  onClick: () => openEdit(item),
                                }, h(IconEdit, { size: 14 }))),
                              h(Tip, { label: t('remove'), side: 'bottom', delayMs: 500 },
                                renderBtn({
                                  variant: 'ghost',
                                  size: 'sm',
                                  className: 'dann-icon-btn',
                                  'data-danger': 'true',
                                  'aria-label': t('remove'),
                                  onClick: () => void removeItemWithUndo(sessionId, item),
                                }, h(IconTrash, { size: 14 }))))))),
                        h('div', { className: 'dann-drawer-foot' },
                          renderBtn({
                            size: 'sm',
                            variant: 'ghost',
                            disabled: snap.saving || clearing,
                            onClick: () => { setClearErr(''); setConfirmClear(true) },
                          }, t('dockClear'))))
                      : null),
                notice ? h('div', { className: 'dann-notice', role: 'status' }, notice) : null)))
        }

        function ForgeCommentAction({ target, selection, empty, busy, send }) {
          const t = useLocaleT()
          const onClick = () => {
            send(async body => {
              const clean = String(body ?? '').trim()
              if (!clean) return undefined
              try {
                await store.operate({
                  sessionId: target.sessionId,
                  action: 'add',
                  anchor: {
                    kind: 'git-diff',
                    source: target.source?.kind === 'change' ? 'cr' : 'local',
                    ...(target.source?.kind === 'change' && target.source.url ? { changeUrl: target.source.url } : {}),
                    path: selection.path,
                    side: selection.side,
                    startLine: selection.startLine,
                    endLine: selection.endLine,
                  },
                  note: clean,
                  intent: 'fix',
                })
                return undefined
              } catch (error) {
                return error?.message || t('saveFailed')
              }
            })
          }
          return renderBtn({
            size: 'sm',
            variant: 'outline',
            disabled: empty || busy,
            onClick,
          }, t('addToAnnotations'))
        }

        function ForgeLineAnnotationCard({ target, annotation }) {
          const t = useLocaleT()
          const snap = useSessionAnnotations(target?.sessionId)
          const [confirmDelete, setConfirmDelete] = React.useState(false)
          const [deleting, setDeleting] = React.useState(false)
          const [deleteErr, setDeleteErr] = React.useState('')
          const item = snap.items.find(entry => entry.id === annotation?.key)
          if (!item) return null
          const isDraft = item.status === 'draft'
          const handleConfirmDelete = async () => {
            if (deleting) return
            setDeleting(true)
            setDeleteErr('')
            try {
              await removeItemWithUndo(target.sessionId, item)
              setConfirmDelete(false)
            } catch (error) {
              setDeleteErr(error?.message || t('saveFailed'))
            } finally {
              setDeleting(false)
            }
          }
          const card = h('div', { className: 'dann-forge-card', 'data-dann-ui': '' },
            h('div', { className: 'dann-forge-head' },
              h('div', { className: 'dann-forge-meta' },
                item.intent !== 'note' ? h(Tag, { tone: 'neutral' }, intentLabel(t, item.intent)) : null,
                h(Tag, { tone: isDraft ? 'warning' : 'neutral' }, isDraft ? t('statusDraft') : (item.consumedAtTurn ? t('sentTurn', { n: item.consumedAtTurn }) : t('statusConsumed')))),
              h('div', { className: 'dann-forge-acts' },
                h(Tip, { label: isDraft ? t('edit') : t('editSentHint'), side: 'bottom', delayMs: 500 },
                  renderBtn({
                    variant: 'ghost',
                    size: 'sm',
                    className: 'dann-icon-btn',
                    'aria-label': isDraft ? t('edit') : t('editSentHint'),
                    onClick: () => uiBus.open({
                      mode: 'edit',
                      sessionId: target.sessionId,
                      itemId: item.id,
                      anchor: item.anchor,
                      initialNote: item.note,
                      initialIntent: item.intent,
                      status: item.status,
                      consumedAtTurn: item.consumedAtTurn,
                    }),
                  }, h(IconEdit, { size: 14 }))),
                !isDraft
                  ? h(Tip, { label: t('requeue'), side: 'bottom', delayMs: 500 },
                    renderBtn({
                      variant: 'ghost',
                      size: 'sm',
                      className: 'dann-icon-btn',
                      'aria-label': t('requeue'),
                      onClick: () => void store.operate({ sessionId: target.sessionId, action: 'requeue', id: item.id }),
                    }, h(IconRefresh, { size: 14 })))
                  : null,
                h(Tip, { label: t('remove'), side: 'bottom', delayMs: 500 },
                  renderBtn({
                    variant: 'ghost',
                    size: 'sm',
                    className: 'dann-icon-btn',
                    'data-danger': 'true',
                    'aria-label': t('remove'),
                    onClick: () => {
                      if (isDraft) void removeItemWithUndo(target.sessionId, item)
                      else { setDeleteErr(''); setConfirmDelete(true) }
                    },
                  }, h(IconTrash, { size: 14 }))))),
            h('div', { className: 'dann-forge-note' }, item.note))
          if (!confirmDelete || isDraft) return card
          return h(React.Fragment, null,
            card,
            h(ConfirmDialog, {
              title: t('deleteSentTitle'),
              description: sentDeleteDesc(t, item.consumedAtTurn),
              confirmLabel: t('remove'),
              busy: deleting,
              error: deleteErr,
              onConfirm: () => void handleConfirmDelete(),
              onClose: () => { setConfirmDelete(false); setDeleteErr('') },
            }))
        }

        function ForgeFileMenuAction({ target, file, dismiss }) {
          const t = useLocaleT()
          return h(MenuItemButton, {
            icon: h(IconPin, { size: 14 }),
            onSelect: () => {
              dismiss?.()
              uiBus.open({
                mode: 'create',
                sessionId: target.sessionId,
                anchor: {
                  kind: 'git-diff',
                  source: target.source?.kind === 'change' ? 'cr' : 'local',
                  ...(target.source?.kind === 'change' && target.source.url ? { changeUrl: target.source.url } : {}),
                  path: file.path,
                  side: 'file',
                  ...(file.digest ? { digest: file.digest } : {}),
                },
              })
            },
          }, t('annotateFile'))
        }

        function ForgeToolbarBadge({ target, form, close }) {
          const t = useLocaleT()
          const snap = useSessionAnnotations(target?.sessionId)
          const count = React.useMemo(() => {
            const expected = target?.source?.kind === 'change' ? 'cr' : 'local'
            return snap.items.filter(item => item.status === 'draft' && item.anchor?.kind === 'git-diff' && item.anchor.source === expected).length
          }, [snap.items, target?.source?.kind])
          if (count === 0) return null
          const onReveal = () => {
            close?.()
            uiBus.revealDock(target?.sessionId)
          }
          if (form === 'menu') {
            return h(MenuItemButton, {
              icon: h(IconPin, { size: 14 }),
              onSelect: onReveal,
            }, t('toolbarLabel', { n: count }))
          }
          return renderBtn({
            variant: 'ghost',
            size: 'sm',
            className: 'dann-toolbar-btn',
            icon: h(IconPin, { size: 14 }),
            'aria-label': t('toolbarLabel', { n: count }),
            onClick: onReveal,
          },
          h('span', null, t('dockTitle')),
          h('span', { className: 'dann-toolbar-count' }, count))
        }

        ctx.slots.inject('conversation.chat.text-interaction', () => ctx.slots.register({
          name: 'conversation.chat.text-interaction',
          key: 'quote',
          priority: -10,
          locale: NS,
        }, SelectionActionBar))

        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
          name: 'conversation.input.dock',
          id: 'annotations',
          order: 10,
          locale: NS,
        }, InputDock))

        ctx.slots.inject('forge.diff.comment.actions', () => ctx.slots.register({
          name: 'forge.diff.comment.actions',
          id: 'annotations',
          order: 10,
          locale: NS,
        }, ForgeCommentAction))

        ctx.slots.inject('forge.diff.line.annotation', () => ctx.slots.register({
          name: 'forge.diff.line.annotation',
          key: FORGE_SOURCE_ID,
          locale: NS,
        }, ForgeLineAnnotationCard))

        ctx.slots.inject('forge.changes.file.menu', () => ctx.slots.register({
          name: 'forge.changes.file.menu',
          id: 'annotations',
          order: 10,
          locale: NS,
        }, ForgeFileMenuAction))

        ctx.slots.inject('forge.changes.toolbar', () => ctx.slots.register({
          name: 'forge.changes.toolbar',
          id: 'annotations',
          order: 10,
          locale: NS,
        }, ForgeToolbarBadge))

        ctx.inject(['forgeChanges'], scope => {
          scope.effect(() => scope.forgeChanges?.registerAnnotations?.({
            id: FORGE_SOURCE_ID,
            order: 10,
            observe(target) {
              const sessionId = target.sessionId
              const targetSource = target.source
              let cachedItems = null
              let cachedMap = new Map()
              const getSnapshot = () => {
                const items = store.get(sessionId).items
                if (items !== cachedItems) {
                  cachedItems = items
                  cachedMap = buildForgeMap(items, targetSource)
                }
                return cachedMap
              }
              return {
                getSnapshot,
                subscribe(listener) {
                  void store.load(sessionId)
                  return store.subscribe(sessionId, listener)
                },
              }
            },
          }), 'annotations: forge annotation source')
        })
      },
      _internal: {
        DICTS,
        compact,
        shortTargetText,
        formatDiffPlace,
        buildForgeMap,
        computePopoverStyle,
        captureSelectionAnchor,
        locateAnchorRange,
        createStore,
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.dann-selbar{display:inline-flex;align-items:center;flex-wrap:wrap;justify-content:center;max-width:calc(100vw - 16px);overflow:hidden;padding:0;border-radius:14px;background:var(--dsw-alias-button-floating-fill);--dsw-elevation-stroke-color:var(--dsw-alias-border-l3);box-shadow:var(--dsw-elevation-panel)}
.dann-selbtn.dann-selbtn{height:28px;padding:0 11px;border-radius:0;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);white-space:nowrap}
.dann-seldiv{width:.5px;height:14px;background:var(--dsw-alias-border-l2);flex:none}

.dann-modal.dann-modal{width:min(440px,100%)}
.dann-modal-wide.dann-modal-wide{width:min(540px,100%);max-height:100%}
.dann-modal-scroll{min-height:0;overflow-y:auto}
.dann-confirm-modal.dann-confirm-modal{width:min(420px,100%)}
.dann-confirm-body{display:flex;flex-direction:column;gap:10px}
.dann-confirm-desc{margin:0;color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xs-13)}
.dann-sent-warn{display:flex;align-items:flex-start;gap:8px;padding:8px 10px;border-radius:var(--dsw-radius-md);border:.5px solid var(--dsw-alias-state-warn-secondary);background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxs-12);line-height:1.45}
.dann-sent-warn>svg{flex:none;margin-top:1px;color:var(--dsw-alias-state-warn-primary)}
.dann-diff-wrap{display:flex;flex-direction:column;gap:6px;min-width:0}
.dann-diff-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font:var(--dsw-font-xxs-12)}
.dann-diff-title{color:var(--dsw-alias-label-secondary);font-weight:500}
.dann-diff-stats{display:inline-flex;align-items:center;gap:5px;font-variant-numeric:tabular-nums;font-weight:500}
.dann-stat-add{color:var(--dsw-alias-file-diff-added-marker)}
.dann-stat-del{color:var(--dsw-alias-file-diff-deleted-marker)}
.dann-diff-block{max-width:100%}
.dann-diff-fallback{margin:0;padding:8px 10px;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-markdown-code-block);font-size:12px;white-space:pre-wrap;word-break:break-word;max-height:180px;overflow:auto}
.dann-danger-fill.dann-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:var(--dsw-alias-state-error-primary);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color,#fff);color:var(--dsw-alias-label-on-color,#fff)}
.dann-modal-body{display:flex;flex-direction:column;gap:10px}
.dann-modal-danger-slot{margin-right:auto}
.dann-quote-wrap{display:flex;min-width:0}
.dann-quote-wrap [data-quote-preview]{max-width:100%}
.dann-pop{position:fixed;z-index:55;width:min(368px,calc(100vw - 24px));padding:10px 12px 12px;box-sizing:border-box;border:0;border-radius:var(--dsw-radius-lg);--dsw-elevation-stroke-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);font-family:Inter,var(--dsw-font-family);box-shadow:var(--dsw-elevation-prominent);display:flex;flex-direction:column;gap:8px}
.dann-excerpt{flex:1 1 auto;min-width:0;margin:0;padding:4px 8px;border-left:2px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-bg-module-platform));color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere}
.dann-excerpt[data-code="true"]{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;line-height:1.45}
.dann-textarea{display:block;box-sizing:border-box;width:100%;min-height:84px;max-height:200px;padding:8px 10px;resize:vertical;overscroll-behavior:contain;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);outline:none;background:var(--dsw-alias-bg-layer-3,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);font-family:Inter,var(--dsw-font-family)}
.dann-textarea::placeholder{color:var(--dsw-alias-label-tertiary)}
.dann-textarea:focus{border-color:var(--dsw-alias-state-business-primary)}
.dann-textarea:focus-visible{border-color:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 var(--dsw-focus-ring-width,2px) color-mix(in srgb,var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary)) 35%,transparent)}
.dann-pop-err{color:var(--dsw-alias-state-error-primary);font:var(--dsw-font-xxs-12);overflow-wrap:anywhere}
.dann-pop-hint{margin:-4px 0 0;color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxs-12)}
.dann-return{position:fixed;top:var(--dann-ret-top,12px);z-index:40;display:inline-flex;align-items:center;height:28px;padding:0 12px;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:1;white-space:nowrap;--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-prominent);cursor:pointer}
@media (hover:hover){.dann-return:hover{background:var(--dsw-alias-interactive-bg-hover-solid)}}
.dann-return:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dann-intent-group{display:inline-flex;align-items:center;flex-wrap:wrap;gap:4px}
.dann-intent-pill.dann-intent-pill{height:26px;padding:0 8px;font:var(--dsw-font-xxs-12)}
.dann-intent-pill.dann-intent-pill[data-active="true"]{background:var(--dsw-alias-interactive-bg-active);color:var(--dsw-alias-label-primary);font-weight:500}
.dann-fb-foot{display:flex;align-items:center;justify-content:flex-end;gap:6px}

.dann-hover{position:fixed;z-index:54;max-width:min(320px,calc(100vw - 24px));min-width:140px;padding:8px 10px;box-sizing:border-box;border:0;border-radius:var(--dsw-radius-md);--dsw-elevation-stroke-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);font-family:Inter,var(--dsw-font-family);box-shadow:var(--dsw-elevation-prominent);display:flex;align-items:flex-start;gap:8px;animation:dann-hover-in .12s ease-out}
@keyframes dann-hover-in{from{opacity:0}to{opacity:1}}
.dann-hover-body{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:4px}
.dann-hover-note{max-height:132px;overflow-y:auto;overscroll-behavior:contain;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary)}
.dann-hover-acts{display:inline-flex;align-items:center;gap:2px;flex:none;margin:-2px -4px 0 0}

.dann-dock{container-type:inline-size;box-sizing:border-box;flex:none;width:calc(100% - var(--dsh-composer-side-clearance,0px) * 2 - var(--dsh-composer-dock-inset,0px) * 2);max-width:calc(var(--dsh-composer-card-max-width,760px) - var(--dsh-composer-dock-inset,0px) * 2);margin:0 auto;padding:0 var(--dsh-composer-dock-inset,0px)}
.dann-dock-panel{position:relative;isolation:isolate;overflow:hidden;width:100%;border:0;border-radius:var(--dsw-radius-lg);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);background:var(--dsw-specific-menu);-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);backdrop-filter:var(--dsw-menu-backdrop-filter);box-shadow:var(--dsw-elevation-panel);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);font-family:Inter,var(--dsw-font-family);--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}
body[data-ds-dark-theme] .dann-dock-panel{--dsw-elevation-stroke-color:var(--dsw-alias-border-l3)}
@media (max-width:768px),(pointer:coarse){.dann-dock-panel{background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));backdrop-filter:none;-webkit-backdrop-filter:none}}
.dann-dock-bar{box-sizing:border-box;display:flex;align-items:center;gap:8px;min-height:36px;padding:4px 8px 4px 12px}
.dann-dock-header-btn{display:flex;align-items:center;gap:8px;flex:1 1 auto;min-width:0;padding:2px 0;border:none;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-weight:500;text-align:left;cursor:pointer;overflow:hidden;white-space:nowrap}
.dann-dock-header-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.dann-lead{display:grid;flex:none;place-items:center;width:16px;height:16px;color:var(--dsw-alias-label-tertiary)}
.dann-dock-single{display:flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0}
.dann-single-quote{flex:0 1 42%;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:1px 6px;border-radius:var(--dsw-radius-xs);border:none;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxs-12);cursor:pointer;text-align:left}
@media (hover:hover){.dann-single-quote:hover{color:var(--dsw-alias-state-business-primary)}}
.dann-single-quote:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dann-single-note{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:2px 0;border:none;background:transparent;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);text-align:left;cursor:pointer}
@media (hover:hover){.dann-single-note:hover{color:var(--dsw-alias-state-business-primary)}}
.dann-single-note:focus-visible{border-radius:var(--dsw-radius-xs);outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dann-dock-right{display:inline-flex;align-items:center;gap:4px;flex:none;margin-left:auto}
.dann-icon-btn.dann-icon-btn{width:26px;height:26px;padding:0;border-radius:999px;corner-shape:round;color:var(--dsw-alias-label-tertiary)}
.dann-icon-btn svg{flex:none}
@media (hover:hover){.dann-icon-btn[data-danger="true"]:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary)}}

.dann-drawer{border-top:.5px solid var(--dsw-alias-border-l1);display:flex;flex-direction:column}
.dann-list{max-height:208px;overflow-y:auto;overscroll-behavior:contain;margin:0;padding:0;list-style:none}
.dann-row{box-sizing:border-box;display:flex;align-items:flex-start;gap:8px;width:100%;padding:7px 8px 7px 12px}
.dann-row + .dann-row{box-shadow:inset 0 1px 0 var(--dsw-alias-border-l1)}
.dann-row-main{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px}
.dann-row-top{display:flex;align-items:center;gap:6px;min-width:0}
.dann-row-target{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0;border:none;background:transparent;color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxs-12);text-align:left;cursor:pointer}
@media (hover:hover){.dann-row-target:hover{color:var(--dsw-alias-state-business-primary)}}
.dann-row-target:focus-visible{border-radius:var(--dsw-radius-xs);outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dann-row-note{padding:0;border:none;background:transparent;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);text-align:left;white-space:pre-wrap;overflow-wrap:anywhere;cursor:pointer}
@media (hover:hover){.dann-row-note:hover{color:var(--dsw-alias-state-business-primary)}}
.dann-row-note:focus-visible{border-radius:var(--dsw-radius-xs);outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dann-row-acts{display:inline-flex;align-items:center;gap:2px;flex:none}
.dann-drawer-foot{display:flex;align-items:center;justify-content:flex-end;gap:6px;padding:4px 8px;border-top:.5px solid var(--dsw-alias-border-l1)}
.dann-notice{padding:6px 12px;border-top:.5px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-state-error-primary);font:var(--dsw-font-xxs-12)}

.dann-forge-card{padding:10px 12px;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);font-family:Inter,var(--dsw-font-family)}
.dann-forge-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;margin-bottom:6px}
.dann-forge-meta{display:flex;flex:1 1 auto;flex-wrap:wrap;align-items:center;gap:6px;min-width:0;min-height:20px}
.dann-forge-note{white-space:pre-wrap;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary)}
.dann-forge-acts{display:inline-flex;align-items:center;gap:2px;flex:none;margin:-4px -4px 0 0}

.dann-toolbar-btn.dann-toolbar-btn{flex:none;gap:6px;height:28px;padding:0 8px;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);white-space:nowrap}
.dann-toolbar-count{padding:0 5px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums}

.dann-fb-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:28px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);cursor:pointer;white-space:nowrap}
.dann-fb-btn[data-variant="primary"]{border-color:transparent;background:var(--dsw-alias-button-primary-fill,var(--dsw-alias-brand-primary));color:var(--dsw-alias-label-primary-foreground,var(--dsw-alias-label-on-color))}
.dann-fb-btn[data-variant="ghost"]{border-color:transparent;color:var(--dsw-alias-label-secondary)}
.dann-fb-btn:disabled{opacity:.45;cursor:default}
.dann-fb-tag{display:inline-flex;align-items:center;padding:0 6px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12)}

::highlight(dsh-ann-draft){background-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 18%,transparent);text-decoration:underline;text-decoration-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 65%,transparent);text-decoration-thickness:1.5px;text-underline-offset:2px}
::highlight(dsh-ann-jump){background-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 22%,transparent);text-decoration:underline;text-decoration-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 45%,transparent);text-decoration-thickness:1.5px;text-underline-offset:2px}
[data-dann-flash]{border-radius:var(--dsw-radius-xs,4px);animation:dann-flash 1800ms cubic-bezier(.22,1,.36,1) forwards}
@keyframes dann-flash{0%,28%{background-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 7%,transparent);box-shadow:0 0 0 6px color-mix(in srgb,var(--dsw-alias-state-business-primary) 7%,transparent)}100%{background-color:transparent;box-shadow:0 0 0 6px transparent}}
@media (prefers-reduced-motion:reduce){.dann-hover{animation:none}[data-dann-flash]{animation:none;background-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 7%,transparent);box-shadow:0 0 0 6px color-mix(in srgb,var(--dsw-alias-state-business-primary) 7%,transparent)}}
@media (pointer:coarse){.dann-textarea{font-size:16px}.dann-icon-btn.dann-icon-btn{width:36px;height:36px}.dann-selbtn.dann-selbtn,.dann-intent-pill.dann-intent-pill,.dann-return{min-height:36px;height:auto}}
@container (max-width:460px){.dann-dock-bar{flex-wrap:wrap;row-gap:4px}.dann-dock-single{flex:1 1 160px}}
@media (max-width:768px){.dann-return{top:max(calc(84px + env(safe-area-inset-top,0px)),var(--dann-ret-top,84px))}}
@media (max-width:600px){.dann-pop{left:12px!important;right:12px!important;bottom:max(12px,env(safe-area-inset-bottom))!important;top:auto!important;width:auto}.dann-dock-bar{flex-wrap:wrap;row-gap:4px;padding:4px 6px 4px 10px;gap:4px 6px}.dann-dock-single{flex:1 1 160px}.dann-single-quote{max-width:42%}}
` },
    },
  }),
})
