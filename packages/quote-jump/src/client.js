window.__ModuleLoader__.load({
  id: 'dsh-quote-jump',
  factory(require) {
    const React = require('react')
    const {
      QuotePreview,
      Tooltip,
      IconCheckOutlineRegular,
      IconCopyOutlineRegular,
      extractMarkdownPlainText,
      writeClipboard,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'quoteJump'
    const HIGHLIGHT = 'dsh-quote-jump'
    const HIGHLIGHT_MS = 1600
    const RETURN_PILL_ID = 'quote-jump'
    const PREFIX = 48
    const SKIP = '[data-quote-jump],script,style,textarea,[contenteditable="true"],[data-composer-seat],.katex-mathml,[data-text-interaction-exclude],.sr-only,[aria-hidden="true"]:not(.katex-html),button:not(code button)'


    const isSpace = c => c === 32 || c === 160 || (c >= 9 && c <= 13) || c === 0x2028 || c === 0x2029 || c === 0x3000 || c === 0xFEFF || (c >= 0x2000 && c <= 0x200B)

    function compact(text) {
      let out = ''
      for (let i = 0; i < text.length; i++) if (!isSpace(text.charCodeAt(i))) out += text[i]
      return out
    }

    function indexText(root, exclude) {
      const doc = root.ownerDocument
      const walker = doc.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
        acceptNode(node) {
          const parent = node.parentElement
          if (parent === null || exclude.contains(node) || parent.closest(SKIP)) return NodeFilter.FILTER_REJECT
          return NodeFilter.FILTER_ACCEPT
        },
      })
      const nodes = []
      const nodeOf = []
      const offsetOf = []
      let flat = ''
      for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
        if (!(node.compareDocumentPosition(exclude) & Node.DOCUMENT_POSITION_FOLLOWING)) break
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

    function pickMatch(index, needle, anchor) {
      let chosen = -1
      for (let at = index.flat.indexOf(needle); at >= 0; at = index.flat.indexOf(needle, at + 1)) {
        const node = index.nodes[index.nodeOf[at + needle.length - 1]]
        if (node.compareDocumentPosition(anchor) & Node.DOCUMENT_POSITION_FOLLOWING) chosen = at
        else break
      }
      return chosen
    }

    function matchTarget(index, target, exclude) {
      if (target === '') return null
      let needle = target
      let start = pickMatch(index, needle, exclude)
      if (start < 0 && target.length > PREFIX) {
        needle = target.slice(0, PREFIX)
        start = pickMatch(index, needle, exclude)
      }
      return start < 0 ? null : { start, end: start + needle.length - 1 }
    }

    function findRange(el, quote) {
      const plain = typeof extractMarkdownPlainText === 'function' ? compact(extractMarkdownPlainText(quote)) : ''
      const raw = compact(quote)
      if (plain === '' && raw === '') return null
      const root = el.closest('[data-conversation-scroll]')
      if (!root) return null
      const exclude = el.closest('[data-chat-flow-kind="user"], [data-message-bubble]') ?? el
      const index = indexText(root, exclude)
      const hit = matchTarget(index, plain, exclude) ?? (raw !== plain ? matchTarget(index, raw, exclude) : null)
      if (hit === null) return null
      const range = el.ownerDocument.createRange()
      range.setStart(index.nodes[index.nodeOf[hit.start]], index.offsetOf[hit.start])
      range.setEnd(index.nodes[index.nodeOf[hit.end]], index.offsetOf[hit.end] + 1)
      return { range, root }
    }

    function reveal(node, root) {
      let changed = false
      for (let p = node.parentElement; p !== null && p !== root; p = p.parentElement) {
        if (p.hidden || p.getAttribute('hidden') === 'until-found') { p.dispatchEvent(new Event('beforematch', { bubbles: true })); changed = true }
        if (p.tagName === 'DETAILS' && !p.open) { p.open = true; changed = true }
      }
      return changed
    }

    const BLOCKS = 'p,li,pre,td,th,blockquote,h1,h2,h3,h4,h5,h6,dd,dt,figcaption,[data-message-bubble]'

    function blockOf(range) {
      const el = range.startContainer.parentElement
      return el?.closest(BLOCKS) ?? el
    }

    function inView(range, scroller) {
      const rect = range.getBoundingClientRect()
      if (rect.width === 0 && rect.height === 0) return false
      const box = scroller?.getBoundingClientRect() ?? { top: 0, bottom: innerHeight }
      return rect.bottom > box.top + 8 && rect.top < box.bottom - 8
    }

    // external: Tail-follow can move the host scroll container as content grows.
    function scrollToRange(range, block) {
      const scroller = block.closest('[data-conversation-scroll]')
      const rect = range.getBoundingClientRect()
      if (scroller !== null && rect.height > 0) {
        const box = scroller.getBoundingClientRect()
        const delta = rect.height > box.height * 0.6
          ? rect.top - box.top - 80
          : rect.top + rect.height / 2 - (box.top + box.height / 2)
        scroller.scrollTop += delta
      }
      if (!inView(range, scroller)) block.scrollIntoView({ block: 'center', behavior: 'instant' })
      return scroller
    }

    let clearTimer = null
    let flashed = null
    let reland = null
    let revealFrame = null
    function clearHighlight() {
      if (clearTimer !== null) clearTimeout(clearTimer)
      clearTimer = null
      clearTimeout(reland)
      cancelAnimationFrame(revealFrame)
      reland = null
      revealFrame = null
      if (globalThis.CSS?.highlights) CSS.highlights.delete(HIGHLIGHT)
      if (flashed !== null) { flashed.removeAttribute('data-dqj-flash'); flashed = null }
    }

    function returnPillBus() {
      if (typeof window === 'undefined') return null
      if (!window.__DSH_RETURN_PILL__) {
        const items = []
        const layout = () => {
          for (let i = 0; i < items.length; i++) {
            const it = items[i]
            if (it.el?.isConnected) it.el.style.transform = i > 0 ? `translateY(${i * 36}px)` : ''
          }
        }
        window.__DSH_RETURN_PILL__ = {
          version: 1,
          claim(id, el, dismiss) {
            for (let i = items.length - 1; i >= 0; i--) {
              if (items[i].id === id) items.splice(i, 1)
            }
            const entry = { id, el, dismiss }
            items.unshift(entry)
            layout()
            return () => {
              const idx = items.indexOf(entry)
              if (idx >= 0) {
                items.splice(idx, 1)
                layout()
              }
            }
          },
          isTop(id) {
            return items.length === 0 || items[0].id === id
          },
        }
      }
      return window.__DSH_RETURN_PILL__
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
      pill.release?.()
      pill.el.remove()
    }
    function showReturn(scroller, origin) {
      dismissReturn()
      if (scroller === null || origin === undefined || Math.abs(scroller.scrollTop - origin.top) < RETURN_SLOP) return
      const box = scroller.getBoundingClientRect()
      const el = document.createElement('button')
      el.type = 'button'
      el.className = 'dqj-return'
      el.title = origin.labels.hint
      el.setAttribute('aria-label', origin.labels.hint)
      const labelEl = document.createElement('span')
      labelEl.textContent = origin.labels.text
      const kbdEl = document.createElement('kbd')
      kbdEl.className = 'dqj-return-kbd'
      kbdEl.setAttribute('aria-hidden', 'true')
      kbdEl.textContent = 'Esc'
      el.append(labelEl, kbdEl)
      const minTop = innerWidth <= 768 ? 84 : 8
      el.style.top = `max(${Math.max(minTop, Math.round(box.top + 12))}px, calc(${minTop}px + env(safe-area-inset-top, 0px)))`
      el.style.right = `${Math.max(8, innerWidth - box.right + 16)}px`
      const back = () => {
        dismissReturn()
        if (scroller.isConnected) scroller.scrollTop = origin.top
      }
      const bus = returnPillBus()
      const pill = {
        el,
        scroller,
        release: null,
        timer: setTimeout(dismissReturn, RETURN_MS),
        onScroll: () => { if (Math.abs(scroller.scrollTop - origin.top) < RETURN_SLOP) dismissReturn() },
        onKey: event => {
          if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || event.keyCode === 229) return
          if (bus && !bus.isTop(RETURN_PILL_ID)) return
          if (document.querySelector('dialog[open], [role="dialog"][aria-modal="true"], [data-menu-popup], [role="menu"]')) return
          event.preventDefault()
          back()
        },
      }
      el.addEventListener('click', back)
      scroller.addEventListener('scroll', pill.onScroll, { passive: true })
      addEventListener('keydown', pill.onKey)
      document.body.appendChild(el)
      pill.release = bus ? bus.claim(RETURN_PILL_ID, el, dismissReturn) : null
      returnPill = pill
    }

    function scrollAndHighlight(range, origin) {
      const block = blockOf(range)
      if (block === null || !block.isConnected) return false
      const scroller = scrollToRange(range, block)
      showReturn(scroller, origin)
      reland = setTimeout(() => { if (range.startContainer.isConnected && !inView(range, scroller)) scrollToRange(range, block) }, 150)
      if (globalThis.Highlight && globalThis.CSS?.highlights) CSS.highlights.set(HIGHLIGHT, new Highlight(range))
      flashed = block
      flashed.removeAttribute('data-dqj-flash')
      void flashed.offsetWidth
      flashed.setAttribute('data-dqj-flash', '')
      clearTimer = setTimeout(clearHighlight, HIGHLIGHT_MS)
      return true
    }

    function jumpTo(el, quote, labels) {
      clearHighlight()
      const found = findRange(el, quote)
      if (found === null) return false
      const origin = labels ? { top: found.root.scrollTop, labels } : undefined
      if (reveal(found.range.startContainer, found.root)) {
        revealFrame = requestAnimationFrame(() => {
          revealFrame = requestAnimationFrame(() => {
            if (!el.isConnected) return
            const again = findRange(el, quote)
            scrollAndHighlight(again?.range ?? found.range, origin)
          })
        })
        return true
      }
      return scrollAndHighlight(found.range, origin)
    }

    const oneLine = text => text.replace(/\s+/gu, ' ').trim()
    const plainQuoteBody = text => String(text ?? '').replace(/^>[ \t]?/gmu, '').trim()

    async function copyText(text) {
      if (typeof writeClipboard === 'function') {
        try {
          return Boolean(await writeClipboard(text))
        } catch {}
      }
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(text)
          return true
        } catch {}
      }
      const prev = document.activeElement
      let ta = null
      try {
        ta = document.createElement('textarea')
        ta.value = text
        ta.setAttribute('readonly', '')
        ta.style.position = 'fixed'
        ta.style.opacity = '0'
        document.body.appendChild(ta)
        ta.select()
        return document.execCommand('copy')
      } catch {
        return false
      } finally {
        ta?.remove()
        if (prev instanceof HTMLElement && prev.isConnected) prev.focus({ preventScroll: true })
      }
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'en', {
          jump: 'Jump to the quoted text',
          notFound: 'The quoted text is not in the loaded conversation',
          copy: 'Copy quote',
          copied: 'Copied',
          back: '↩ Return',
          backHint: 'Return to where you were (Esc)',
        }), 'quote-jump: en')
        ctx.effect(() => ctx.locale.register(NS, 'zh', {
          jump: '跳转到原文',
          notFound: '原文不在当前已加载的对话里',
          copy: '复制引用',
          copied: '已复制',
          back: '↩ 回到刚才',
          backHint: '回到跳转前的位置（Esc）',
        }), 'quote-jump: zh')
        const t = ctx.locale.bind(NS)

        ctx.effect(() => () => {
          clearHighlight()
          dismissReturn()
        }, 'quote-jump: cleanup')

        function QuoteJump({ node, interactive }) {
          React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
          const ref = React.useRef(null)
          const [missing, setMissing] = React.useState(false)
          const [copied, setCopied] = React.useState(false)
          React.useEffect(() => {
            if (!missing) return undefined
            const timer = setTimeout(() => setMissing(false), 3500)
            return () => clearTimeout(timer)
          }, [missing])
          React.useEffect(() => {
            if (!copied) return undefined
            const timer = setTimeout(() => setCopied(false), 1500)
            return () => clearTimeout(timer)
          }, [copied])
          const text = node.data.text

          if (!interactive) return h('span', { className: 'dqj-inline', 'data-quote-jump': '' }, `❝ ${oneLine(text)} `)

          const activate = event => {
            event.stopPropagation()
            const selection = window.getSelection()
            if (selection && !selection.isCollapsed && ref.current?.contains(selection.anchorNode)) return
            if (ref.current === null) return
            const ok = jumpTo(ref.current, text, { text: t('back'), hint: t('backHint') })
            if (!ok) {
              const menus = ctx.get?.('contextMenus')
              if (typeof menus?.notify === 'function') menus.notify(t('notFound'), false)
              else setMissing(true)
            } else {
              setMissing(false)
            }
          }
          const onCopy = event => {
            event.preventDefault()
            event.stopPropagation()
            const body = plainQuoteBody(text)
            if (!body) return
            void copyText(body).then(ok => { if (ok) setCopied(true) })
          }
          const copyBtn = h('button', {
            type: 'button',
            className: 'dqj-copy',
            'data-copied': copied ? 'true' : undefined,
            'aria-label': copied ? t('copied') : t('copy'),
            onClick: onCopy,
          }, h(copied ? IconCheckOutlineRegular : IconCopyOutlineRegular, { size: 13 }))

          return h('span', { className: 'dqj-wrap', 'data-quote-jump': '' },
            h('span', {
              ref,
              className: 'dqj-trigger',
              role: 'button',
              tabIndex: 0,
              title: QuotePreview ? undefined : t('jump'),
              'aria-label': t('jump'),
              onClick: activate,
              onKeyDown: event => {
                if (event.target !== event.currentTarget) return
                if (event.key !== 'Enter' && event.key !== ' ') return
                event.preventDefault()
                activate(event)
              },
            }, QuotePreview ? h(QuotePreview, { text }) : h('span', { className: 'dqj-inline' }, `❝ ${oneLine(text)}`)),
            Tooltip
              ? h(Tooltip, { portal: true, label: copied ? t('copied') : t('copy'), side: 'top', delayMs: 400 }, copyBtn)
              : copyBtn,
            missing ? h('span', { className: 'dqj-hint', role: 'status' }, t('notFound')) : null)
        }

        ctx.slots.inject('conversation.user.text.node', () => ctx.slots.register({
          name: 'conversation.user.text.node',
          key: 'quote',
          priority: 50,
        }, QuoteJump))
      },
      _internal: { compact },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.dqj-wrap{display:inline-flex;align-items:center;max-width:100%;vertical-align:baseline}
.dqj-trigger{display:inline-flex;align-items:center;min-width:0;max-width:300px;border-radius:var(--dsw-radius-xs,4px);cursor:pointer;transition:opacity 120ms ease,background-color 120ms ease}
.dqj-trigger>span{display:inline-flex;min-width:0;max-width:100%}
.dqj-trigger [data-quote-preview]{max-width:100%}
@media (hover:hover){.dqj-trigger:hover [data-quote-preview]{background:var(--dsw-alias-interactive-bg-hover)}}
.dqj-trigger:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dqj-copy{display:inline-flex;flex:none;align-items:center;justify-content:center;width:22px;height:22px;margin:0 0 0 4px;padding:0;border:0;overflow:hidden;border-radius:999px;corner-shape:round;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;opacity:.85;transition:opacity 120ms ease,width 120ms ease,margin-left 120ms ease,background-color 120ms ease,color 120ms ease}
.dqj-copy[data-copied="true"]{opacity:1;color:var(--dsw-alias-state-success-primary)}
@media (hover:hover){.dqj-copy{width:0;margin:0;opacity:0;pointer-events:none}.dqj-wrap:hover .dqj-copy,.dqj-wrap:focus-within .dqj-copy,.dqj-copy[data-copied="true"],.dqj-copy:focus-visible{width:22px;margin-left:4px;opacity:1;pointer-events:auto}.dqj-copy:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.dqj-copy:focus-visible{opacity:1;outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dqj-hint{display:inline-block;margin-left:6px;font:var(--dsw-font-xxs-12);font-variant-numeric:tabular-nums;color:var(--dsw-alias-state-error-primary)}
.dqj-inline{display:inline-flex;align-items:center;gap:4px;line-height:20px;padding:0 6px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-card-fill);border:.5px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
::highlight(dsh-quote-jump){background-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 22%,transparent);text-decoration:underline;text-decoration-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 45%,transparent);text-decoration-thickness:1.5px;text-underline-offset:2px}
[data-dqj-flash]{border-radius:var(--dsw-radius-xs,4px);background-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 8%,transparent);box-shadow:0 0 0 4px color-mix(in srgb,var(--dsw-alias-state-business-primary) 8%,transparent);animation:dqj-flash 150ms ease-out}
@keyframes dqj-flash{0%{background-color:transparent;box-shadow:0 0 0 4px transparent}100%{background-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 8%,transparent);box-shadow:0 0 0 4px color-mix(in srgb,var(--dsw-alias-state-business-primary) 8%,transparent)}}
.dqj-return{position:fixed;z-index:40;display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 12px;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:1;font-variant-numeric:tabular-nums;white-space:nowrap;--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-prominent);cursor:pointer;transition:background-color 120ms ease,transform 120ms ease}
.dqj-return-kbd{display:inline-flex;align-items:center;height:16px;padding:0 4px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-card-fill);border:.5px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-tertiary);font-family:inherit;font-size:10px;line-height:1;font-variant-numeric:tabular-nums}
@media (hover:hover){.dqj-return:hover{background:var(--dsw-alias-interactive-bg-hover-solid)}}
.dqj-return:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@media (max-width:768px){.dqj-trigger{max-width:calc(100vw - 64px)}.dqj-return{right:max(12px,env(safe-area-inset-right,0px))!important}}
@media (max-width:600px),(hover:none),(pointer:coarse){.dqj-return-kbd{display:none}}
@media (pointer:coarse){.dqj-copy{width:36px;height:36px}.dqj-return{min-height:36px;padding:0 14px}}
@media (hover:hover) and (pointer:coarse){.dqj-copy{width:0;margin:0}.dqj-wrap:hover .dqj-copy,.dqj-wrap:focus-within .dqj-copy,.dqj-copy[data-copied="true"],.dqj-copy:focus-visible{width:36px;margin-left:4px}}
@media (prefers-reduced-motion:reduce){.dqj-trigger,.dqj-copy,.dqj-return{transition:none}[data-dqj-flash]{animation:none}}
` },
    },
  }),
})
