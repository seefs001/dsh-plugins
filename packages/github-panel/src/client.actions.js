window.__ModuleLoader__.load({
  id: 'dsh-github-panel',
  chunk: 'client.actions.js',
  factory() {
    const HIGHLIGHT_NAME = 'dsh-github-mention'
    const HIGHLIGHT_MS = 2400
    const SKIP_TEXT_NODES = 'script,style,textarea,[contenteditable="true"],[data-composer-seat],.katex-mathml,[data-text-interaction-exclude],.sr-only,[aria-hidden="true"]:not(.katex-html)'
    const FLASH_BLOCKS = 'p,li,pre,td,th,blockquote,h1,h2,h3,h4,h5,h6,dd,dt,figcaption,[data-message-bubble]'

    const isSpace = c => c === 32 || c === 160 || (c >= 9 && c <= 13) || c === 0x2028 || c === 0x2029 || c === 0x3000 || c === 0xFEFF || (c >= 0x2000 && c <= 0x200B)

    function compactLower(text) {
      let out = ''
      for (let i = 0; i < text.length; i++) if (!isSpace(text.charCodeAt(i))) out += text[i]
      return out.toLowerCase()
    }

    function waitTwoFrames() {
      return new Promise(resolve => {
        if (typeof requestAnimationFrame === 'function') {
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        } else {
          setTimeout(resolve, 32)
        }
      })
    }

    function findConversationRoot(sessionId) {
      if (typeof document === 'undefined') return null
      const roots = document.querySelectorAll('[data-conversation-content]')
      for (const el of roots) {
        if (el.getAttribute('data-conversation-session') === sessionId) return el
      }
      return document.querySelector('[data-conversation-content]')
    }

    function findNodeElement(root, occ) {
      if (!root || !occ?.nodeKey) return null
      const selector = typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
        ? `[data-chat-node-key="${CSS.escape(occ.nodeKey)}"]`
        : '[data-chat-node-key]'
      let fallback = null
      for (const el of root.querySelectorAll(selector)) {
        if (el.getAttribute('data-chat-node-key') !== occ.nodeKey) continue
        if (el.getAttribute('data-chat-group-part') !== 'reasoning') return el
        if (!fallback) fallback = el
      }
      return fallback
    }

    function revealInConversation(el, root) {
      let changed = false
      for (let p = el; p !== null && p !== root; p = p.parentElement) {
        if (p.hidden || p.getAttribute('hidden') === 'until-found') {
          p.dispatchEvent(new Event('beforematch', { bubbles: true }))
          changed = true
        }
        if (p.tagName === 'DETAILS' && !p.open) {
          p.open = true
          changed = true
        }
      }
      if (el.hasAttribute('data-turn-process-hidden')) {
        const turn = el.getAttribute('data-chat-turn')
        if (turn) {
          for (const btn of root.querySelectorAll('button[data-turn-process]')) {
            if (btn.getAttribute('data-turn-process') === turn && btn.getAttribute('aria-expanded') === 'false') {
              btn.click()
              changed = true
              break
            }
          }
        }
      }
      return changed
    }

    function inScrollerView(target, scroller) {
      const rect = target.getBoundingClientRect()
      if (rect.width === 0 && rect.height === 0) return false
      const box = scroller?.getBoundingClientRect() ?? { top: 0, bottom: innerHeight }
      return rect.bottom > box.top + 8 && rect.top < box.bottom - 8
    }

    // external: Tail-follow can move the host scroll container as content grows.
    function scrollTargetIntoView(target, block) {
      const scroller = block.closest('[data-conversation-scroll]')
      const rect = target.getBoundingClientRect()
      if (scroller !== null && rect.height > 0) {
        const box = scroller.getBoundingClientRect()
        const delta = rect.height > box.height * 0.6
          ? rect.top - box.top - 80
          : rect.top + rect.height / 2 - (box.top + box.height / 2)
        scroller.scrollTop += delta
      }
      if (!inScrollerView(target, scroller)) block.scrollIntoView({ block: 'center', behavior: 'instant' })
      return scroller
    }

    function createMentionHighlighter() {
      let clearTimer = null
      let relandTimer = null
      let flashed = null

      function clear() {
        if (clearTimer !== null) clearTimeout(clearTimer)
        if (relandTimer !== null) clearTimeout(relandTimer)
        clearTimer = null
        relandTimer = null
        if (globalThis.CSS?.highlights) CSS.highlights.delete(HIGHLIGHT_NAME)
        if (flashed !== null) {
          flashed.removeAttribute('data-ghp-flash')
          flashed = null
        }
      }

      function apply(range, fallbackEl) {
        clear()
        const block = range
          ? (range.startContainer.parentElement?.closest(FLASH_BLOCKS) ?? range.startContainer.parentElement ?? fallbackEl)
          : (fallbackEl?.querySelector?.('[data-message-bubble]') ?? fallbackEl)
        if (!block || !block.isConnected) return false
        const target = range ?? block
        const scroller = scrollTargetIntoView(target, block)
        relandTimer = setTimeout(() => {
          const connected = range ? range.startContainer.isConnected : block.isConnected
          if (connected && !inScrollerView(target, scroller)) scrollTargetIntoView(target, block)
        }, 150)
        if (range && globalThis.Highlight && globalThis.CSS?.highlights) {
          CSS.highlights.set(HIGHLIGHT_NAME, new Highlight(range))
        }
        flashed = block
        flashed.removeAttribute('data-ghp-flash')
        void flashed.offsetWidth
        flashed.setAttribute('data-ghp-flash', '')
        clearTimer = setTimeout(clear, HIGHLIGHT_MS)
        return true
      }

      return { apply, clear }
    }

    function createActions({
      ctx,
      fmt,
      notify,
      normalizeUrlForMatch,
      getTaskBoardBridge,
      findBoardTaskForUrl,
      taskName,
      panelNav,
    }) {
      const highlighter = createMentionHighlighter()

      function findRangeInScope(scope, occ, item, preferLast) {
        if (!scope) return null
        const doc = scope.ownerDocument
        const targetUrl = normalizeUrlForMatch(item?.url)
        const matchUrl = occ?.matchText && /^https?:\/\//i.test(occ.matchText) ? normalizeUrlForMatch(occ.matchText) : ''

        if (targetUrl || matchUrl) {
          const anchors = [...scope.querySelectorAll('a[href]')]
          const ordered = preferLast ? anchors.toReversed() : anchors
          for (const a of ordered) {
            const href = normalizeUrlForMatch(a.href)
            if (!href) continue
            const hit = (matchUrl && (href === matchUrl || href.startsWith(`${matchUrl}/`)))
              || (targetUrl && (href === targetUrl || href.startsWith(`${targetUrl}/`)))
            if (hit) {
              const range = doc.createRange()
              range.selectNodeContents(a)
              return range
            }
          }
        }

        const candidates = []
        if (occ?.matchText) candidates.push(compactLower(occ.matchText))
        if (item?.kind !== 'run' && item?.number) {
          if (item.fullName) candidates.push(compactLower(`${item.fullName}#${item.number}`))
          candidates.push(`#${item.number}`)
        }
        if (item?.url) candidates.push(compactLower(item.url))
        const needles = [...new Set(candidates.filter(Boolean))]
        if (needles.length === 0) return null

        const walker = doc.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
          acceptNode(node) {
            const parent = node.parentElement
            if (parent === null || parent.closest(SKIP_TEXT_NODES)) return NodeFilter.FILTER_REJECT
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
            flat += data[i].toLowerCase()
            nodeOf.push(n)
            offsetOf.push(i)
          }
        }

        for (const needle of needles) {
          const start = preferLast ? flat.lastIndexOf(needle) : flat.indexOf(needle)
          if (start < 0) continue
          const end = start + needle.length - 1
          const range = doc.createRange()
          range.setStart(nodes[nodeOf[start]], offsetOf[start])
          range.setEnd(nodes[nodeOf[end]], offsetOf[end] + 1)
          return range
        }
        return null
      }

      async function handleBoardTask(source, item, expectedId, cwdHint, t, dismissOverlay) {
        const { sessionId, kind, repo: repoName } = source
        const bridge = getTaskBoardBridge()
        const existing = findBoardTaskForUrl(item.url)
        if (!bridge || (expectedId && existing?.id !== expectedId)) {
          notify(t('boardUnavailable'), false)
          return
        }
        if (existing) {
          const taskId = existing.id
          const origin = { panelId: 'github-panel', target: source }
          try {
            const result = panelNav()?.navigate?.('task-board', { taskId, sessionId, source: origin })
            if (!result?.handled) {
              if (typeof bridge.openBoard !== 'function' || await bridge.openBoard(taskId, true, sessionId, origin) === false) {
                notify(t('boardUnavailable'), false)
                return
              }
            }
            dismissOverlay?.()
          } catch {
            notify(t('boardUnavailable'), false)
          }
          return
        }
        const isPr = kind === 'pr'
        const refLabel = repoName ? `${repoName}#${item.number}` : `#${item.number}`
        const title = `[${isPr ? 'PR' : 'Issue'} #${item.number}] ${item.title || refLabel}`.slice(0, 200)
        const descLines = [
          `${isPr ? 'GitHub Pull Request' : 'GitHub Issue'}: ${refLabel}`,
          item.author ? `Author: @${item.author}` : '',
          item.url,
        ].filter(Boolean)
        const cwd = cwdHint || ctx.get('sessions')?.list?.getSnapshot?.()?.byId?.[sessionId]?.cwd || ''
        try {
          const res = await bridge.operate({
            action: 'create_task',
            title,
            description: descLines.join('\n'),
            links: [{ kind: 'github', subtype: isPr ? 'pr' : 'issue', ref: item.url, title: `${refLabel}: ${item.title || ''}`.trim().slice(0, 180) }],
            ...(cwd ? { cwd } : {}),
          })
          const created = findBoardTaskForUrl(item.url)
          const ident = res?.result?.identifier || res?.identifier || created?.ident
          const savedTitle = created?.title || res?.result?.task?.title || res?.result?.title || title
          notify(fmt(t('boardTaskCreated'), { task: taskName({ ident, title: savedTitle }) }), true)
        } catch {
          notify(t('boardTaskFailed'), false)
        }
      }

      async function jumpToMention(sessionId, item, occurrenceIndex, dismissOverlay, t) {
        const occurrences = Array.isArray(item?.occurrences) ? item.occurrences : []
        if (occurrences.length === 0) {
          notify(t('mentionNotFound'), false)
          return false
        }
        const idx = ((occurrenceIndex % occurrences.length) + occurrences.length) % occurrences.length
        const occ = occurrences[idx]
        dismissOverlay?.()

        const root = findConversationRoot(sessionId)
        if (!root) {
          notify(t('mentionNotFound'), false)
          return false
        }

        let targetEl = findNodeElement(root, occ)
        if (!targetEl && Number.isSafeInteger(occ.seq)) {
          const session = ctx.get('sessions')?.binding?.(sessionId)?.session
          if (typeof session?.loadThrough === 'function') {
            try {
              await session.loadThrough(occ.seq)
              await waitTwoFrames()
              targetEl = findNodeElement(root, occ)
            } catch {}
          }
        }

        if (targetEl && revealInConversation(targetEl, root)) {
          await waitTwoFrames()
          targetEl = findNodeElement(root, occ) ?? targetEl
        }

        const scope = targetEl ?? root.querySelector('[data-chat-flow]') ?? root
        let range = findRangeInScope(scope, occ, item, !targetEl)
        if (!targetEl && range && revealInConversation(range.startContainer.parentElement, root)) {
          await waitTwoFrames()
          range = findRangeInScope(scope, occ, item, true) ?? range
        }

        const ok = highlighter.apply(range, targetEl)
        if (!ok) {
          notify(t('mentionNotFound'), false)
          return false
        }
        if (occurrences.length > 1) {
          notify(fmt(t('locatedMention'), { i: idx + 1, n: occurrences.length }), true)
        }
        return true
      }

      return {
        handleBoardTask,
        jumpToMention,
        clearHighlight: () => highlighter.clear(),
      }
    }

    return { createActions }
  },
})
