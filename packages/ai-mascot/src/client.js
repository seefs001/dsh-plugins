window.__ModuleLoader__.load({
  id: 'dsh-ai-mascot',
  factory(require) {
    const React = require('react')
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const {
      Button,
      Switch,
      isBehindModal,
      IconSettingsOutlineRegular,
      IconCloseOutlineRegular,
    } = prim
    const h = React.createElement
    const NS = 'ai-mascot'
    const SOURCE = 'https://selinlee.github.io/ai-moe-atlas/zh/chibi/'
    const ART = {
      gpt: 'https://selinlee.github.io/ai-moe-atlas/generated/super-chibi-v1/openai/preview.webp',
      claude: 'https://selinlee.github.io/ai-moe-atlas/generated/super-chibi-v1/claude/preview.webp',
    }
    const SIGNS = { idle: '·', thinking: '···', replying: '✎', reading: '▤', searching: '⌕', writing: '</>', terminal: '>_', delegating: '⋈', waiting: '?', done: '✦', error: '!' }
    function IdleGlyph() {
      return h('svg', {
        className: 'dsh-mascot-glyph', viewBox: '0 0 16 16',
        width: 16, height: 16, fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('path', { d: 'M5.2 4.2 4.2 2.4M10.8 4.2l1-1.8' }),
      h('rect', { x: 2.5, y: 4, width: 11, height: 9, rx: 4.2 }),
      h('circle', { cx: 6.2, cy: 8.3, r: 0.9, fill: 'currentColor', stroke: 'none' }),
      h('circle', { cx: 9.8, cy: 8.3, r: 0.9, fill: 'currentColor', stroke: 'none' }),
      h('path', { d: 'M6.8 10.6c.7.55 1.7.55 2.4 0' }))
    }
    const DICTS = {
      zh: {
        label: 'AI 吉祥物',
        gpt_thinking: '理理思路…', gpt_replying: '把思路写下来', gpt_reading: '翻翻资料',
        gpt_searching: '找找线索', gpt_writing: '敲几行代码', gpt_terminal: '跑一下命令',
        gpt_delegating: '和小伙伴对一下', gpt_waiting: '到你啦', gpt_done: '这一轮搞定', gpt_error: '卡住了，看看对话',
        claude_thinking: '想一想…', claude_replying: '写给你看', claude_reading: '读一读资料',
        claude_searching: '去找点线索', claude_writing: '把代码写好', claude_terminal: '看看命令怎么说',
        claude_delegating: '找小伙伴商量', claude_waiting: '这里需要你', claude_done: '这一轮好啦', claude_error: '遇到问题了，看看对话',
        settings: '吉祥物设置', close: '关闭设置', collapse: '收起吉祥物', expand: '展开吉祥物', motion: '播放动作',
        small: '小', normal: '标准', size: '大小', source: '角色来源与署名',
        credit: 'ZipZipPipe 原设 · AI Moe Atlas Q 版参考，非官方。仅非商业参考使用，素材不属于插件 MIT 授权。',
        unavailable: '角色图片暂时没加载出来', move: '拖动移动，方向键微调位置',
      },
      en: {
        label: 'AI Mascot',
        gpt_thinking: 'Thinking it through…', gpt_replying: 'Putting it into words', gpt_reading: 'Checking the references',
        gpt_searching: 'Looking for clues', gpt_writing: 'Typing some code', gpt_terminal: 'Running a command',
        gpt_delegating: 'Checking with the team', gpt_waiting: 'Your turn', gpt_done: 'This round is done', gpt_error: 'Hit a snag. Check the chat.',
        claude_thinking: 'Let me think…', claude_replying: 'Writing it out for you', claude_reading: 'Reading through',
        claude_searching: 'Looking around', claude_writing: 'Working on the code', claude_terminal: 'Checking the terminal',
        claude_delegating: 'Asking a friend', claude_waiting: 'Over to you', claude_done: 'All done for this round', claude_error: 'Something went wrong. See the chat.',
        settings: 'Mascot settings', close: 'Close settings', collapse: 'Collapse mascot', expand: 'Expand mascot', motion: 'Animate',
        small: 'Small', normal: 'Normal', size: 'Size', source: 'Artwork & attribution',
        credit: 'Original design: ZipZipPipe. Q-version reference: AI Moe Atlas. Unofficial, non-commercial reference use only. Artwork is not covered by this plugin’s MIT license.',
        unavailable: 'The character image could not be loaded', move: 'Drag to move; arrow keys to adjust',
      },
    }

    function characterFor(selection) {
      const model = selection?.model?.toLowerCase() ?? ''
      if (/claude/.test(model)) return 'claude'
      if (/(?:^|[\s/_-])(?:gpt|chatgpt|codex|o[134])(?:$|[\s._/-])/.test(model)) return 'gpt'
      return null
    }

    function classifyTool(name) {
      const leaf = name.split(/\.|__|\//).at(-1).toLowerCase()
      if (/^(read|read_image|read_file|readfile|skill|web_fetch|fetch|open|list|ls)$/.test(leaf)) return 'reading'
      if (/(search|grep|glob|recall)/.test(leaf)) return 'searching'
      if (/^(write|edit|apply_patch|str_replace|str_replace_editor|write_file|notebook_edit)$/.test(leaf)) return 'writing'
      if (/^(bash|pwsh|shell|exec|execute|terminal|job_output|job_list|job_kill)$/.test(leaf)) return 'terminal'
      if (/(subagent|teammate|send_message|workflow|wait_agent)/.test(leaf)) return 'delegating'
      if (/^(ask_user_question|ask_user)$/.test(leaf)) return 'waiting'
      return 'thinking'
    }

    function liveActivity(chat) {
      let latest
      let partial
      function visit(call) {
        if ('kind' in call) return
        if (!latest || call.time >= latest.time) latest = call
        call.subCalls?.forEach(visit)
      }
      if (chat?.order) {
        for (let i = chat.order.length - 1; i >= 0; i--) {
          const node = chat.nodes.get(chat.order[i])
          if (node?.kind === 'turn-tail') break
          if (node?.kind === 'tool-call') visit(node.data.root)
          if (node?.kind === 'assistant-step' && node.data.status === 'running') partial ??= node.data
        }
      }
      if (latest) return latest.phase === 'preparing' ? 'thinking' : classifyTool(latest.name)
      const last = partial?.blocks.at(-1)
      return last?.kind === 'text' && last.text ? 'replying' : 'thinking'
    }

    function endedWithReply(chat) {
      const last = chat?.order ? chat.nodes.get(chat.order.at(-1)) : undefined
      if (last?.kind === 'turn-tail') return !last.data.branchUnavailable && last.data.closing?.status === 'settled'
      if (last?.kind === 'assistant-step' && last.data.status === 'settled') return last.data.blocks.some(hasText)
      return last?.kind === 'assistant' && !last.interrupted && last.blocks.some(hasText)
    }

    function hasText(block) {
      return block.kind === 'text' && block.text.trim()
    }

    function createBridge() {
      let owner
      let facts
      let snapshot = null
      let timer
      const listeners = new Set()
      function set(next) {
        if (
          snapshot === next
          || (snapshot && next && snapshot.sessionId === next.sessionId && snapshot.character === next.character && snapshot.activity === next.activity)
        ) return
        snapshot = next
        for (const listener of listeners) listener()
      }
      function cancelTimer() { clearTimeout(timer); timer = undefined }
      return {
        getSnapshot: () => snapshot,
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener) },
        publish(token, next) {
          const justFinished = owner === token && facts?.running && !next.running && next.success && !next.error && !next.waiting
          const stillDone = owner === token && snapshot?.activity === 'done' && !next.running && !next.error && !next.waiting
          owner = token
          facts = next
          cancelTimer()
          const activity = next.waiting ? 'waiting'
            : next.running ? next.activity
              : next.error ? 'error'
                : justFinished || stillDone ? 'done' : 'idle'
          set({ sessionId: next.sessionId, character: next.character, activity })
          if (activity === 'done') {
            const completed = snapshot
            timer = setTimeout(() => {
              if (owner === token && snapshot === completed) set({ ...completed, activity: 'idle' })
            }, 2400)
          }
        },
        release(token) {
          if (owner !== token) return
          cancelTimer()
          owner = undefined
          facts = undefined
          set(null)
        },
        dispose() { cancelTimer(); listeners.clear(); snapshot = null; facts = undefined; owner = undefined },
      }
    }


    function cutout(image) {
      const canvas = document.createElement('canvas')
      canvas.width = 425
      canvas.height = 525
      const context = canvas.getContext('2d')
      context.drawImage(image, 0, 134, 425, 525, 0, 0, 425, 525)
      const pixels = context.getImageData(0, 0, 425, 525)
      const { data } = pixels
      const queue = new Int32Array(425 * 525)
      let head = 0
      let tail = 0
      function visit(index) {
        const offset = index * 4
        if (!data[offset + 3] || data[offset] < 242 || data[offset + 1] < 242 || data[offset + 2] < 242) return
        data[offset + 3] = 0
        queue[tail++] = index
      }
      for (let x = 0; x < 425; x++) { visit(x); visit(524 * 425 + x) }
      for (let y = 0; y < 525; y++) { visit(y * 425); visit(y * 425 + 424) }
      while (head < tail) {
        const index = queue[head++]
        if (index % 425) visit(index - 1)
        if (index % 425 < 424) visit(index + 1)
        if (index >= 425) visit(index - 425)
        if (index < 524 * 425) visit(index + 425)
      }
      context.putImageData(pixels, 0, 0)
      return canvas.toDataURL('image/png')
    }

    function measureRightInset(node) {
      if (typeof window === 'undefined' || typeof document === 'undefined') return 0
      const vw = window.innerWidth
      if (!Number.isFinite(vw) || vw <= 0) return 0
      const frame = node?.closest?.('[data-shell-overlay]')?.parentElement ?? document
      let inset = 0
      const claim = el => {
        if (!el || typeof el.getBoundingClientRect !== 'function') return
        const rect = el.getBoundingClientRect()
        if (rect.width <= 0 || rect.height <= 0 || rect.left <= 0 || rect.left >= vw) return
        const occupied = vw - rect.left
        if (occupied > 0 && occupied < vw - 160) inset = Math.max(inset, occupied)
      }
      const rightCol = frame.querySelector?.('[data-rightbar-col]')
      if (rightCol) {
        claim(rightCol)
        claim(rightCol.querySelector?.('[data-sidebar-right-open][data-sidebar-right-panel="push"]'))
      }
      for (const sp of frame.querySelectorAll?.('[data-session-panel]:not([data-session-panel-motion="exit"])') ?? []) {
        claim(sp)
      }
      return Math.round(inset)
    }

    function constrain(position, element, minRight = 8) {
      const rect = element.getBoundingClientRect()
      const maxRight = Math.max(8, window.innerWidth - rect.width - 8)
      const floorRight = Math.min(Math.max(8, minRight), maxRight)
      return {
        right: Math.max(floorRight, Math.min(position.right, maxRight)),
        bottom: Math.max(8, Math.min(position.bottom, window.innerHeight - rect.height - 8)),
      }
    }

    const PREF_KEY = 'dsh-ai-mascot:preferences'
    const prefStore = () => globalThis.__DSH_CLIENT_PREFS_API__ ?? (typeof localStorage !== 'undefined' ? localStorage : null)
    function readPreferences() {
      try {
        const saved = JSON.parse(prefStore()?.getItem(PREF_KEY) ?? 'null')
        const position = saved?.position
        return {
          compact: saved?.compact !== false, motion: saved?.motion !== false, size: saved?.size === 'small' ? 'small' : 'normal',
          position: Number.isFinite(position?.right) && Number.isFinite(position?.bottom) ? position : null,
        }
      } catch { return { compact: true, motion: true, size: 'normal', position: null } }
    }

    return {
      inject: ['slots', 'locale', 'modelDirectories', 'uiSession:sessionStatus'],
      apply(ctx) {
        const bridge = createBridge()
        ctx.effect(() => () => bridge.dispose(), 'ai-mascot: activity')
        for (const [lang, dictionary] of Object.entries(DICTS)) {
          ctx.effect(() => ctx.locale.register(NS, lang, dictionary), `ai-mascot: ${lang}`)
        }
        const t = ctx.locale.bind(NS)

        const subscribeLocale = fn => ctx.locale.subscribe(fn)
        const getLocaleSnapshot = () => ctx.locale.getSnapshot()

        function Observer({ sessionId, useSession, useChat, useSessionStatus, directory }) {
          const token = React.useMemo(() => ({}), [sessionId])
          const running = useSession(session => session.running)
          const error = useSession(session => Boolean(session.promptError || session.lastAgentError))
          const waiting = useSessionStatus(status => Boolean(status.get(sessionId)?.pendingInteraction))
          const activity = useChat(liveActivity)
          const success = useChat(endedWithReply)
          const subscribeDir = React.useCallback(fn => directory.subscribe(fn), [directory])
          const getDirSnapshot = React.useCallback(() => directory.getSnapshot(), [directory])
          const selection = React.useSyncExternalStore(subscribeDir, getDirSnapshot)?.current
          const character = characterFor(selection)
          React.useEffect(() => () => bridge.release(token), [token])
          React.useEffect(() => {
            bridge.publish(token, { sessionId, character, running, error, waiting, activity, success })
          }, [token, sessionId, character, running, error, waiting, activity, success])
          return null
        }

        function Companion({ usePanelInfo }) {
          React.useSyncExternalStore(subscribeLocale, getLocaleSnapshot)
          const facts = React.useSyncExternalStore(bridge.subscribe, bridge.getSnapshot)
          const panel = usePanelInfo(info => info.activePanelId)
          const [preferences, setPreferences] = React.useState(readPreferences)
          const [settings, setSettings] = React.useState(false)
          const [failed, setFailed] = React.useState(null)
          const [images, setImages] = React.useState({})
          const [position, setPosition] = React.useState(preferences.position)
          const [dragging, setDragging] = React.useState(false)
          const [rightInset, setRightInset] = React.useState(0)
          const [occluded, setOccluded] = React.useState(false)
          const [narrow, setNarrow] = React.useState(() => window.matchMedia?.('(max-width:600px)').matches === true)
          React.useEffect(() => {
            const query = window.matchMedia?.('(max-width:600px)')
            if (!query) return undefined
            const sync = () => setNarrow(query.matches)
            sync()
            query.addEventListener('change', sync)
            return () => query.removeEventListener('change', sync)
          }, [])
          const element = React.useRef(null)
          const settingsTrigger = React.useRef(null)
          const drag = React.useRef(null)
          const suppressClick = React.useRef(false)
          const change = patch => setPreferences(previous => {
            const next = { ...previous, ...patch }
            try { prefStore()?.setItem(PREF_KEY, JSON.stringify(next)) } catch {}
            return next
          })
          const hasPosition = position !== null
          const activeCharacter = facts?.character ?? null
          const activeSessionId = facts?.sessionId ?? null
          const hasLiveActivity = Boolean(facts?.activity && facts.activity !== 'idle')
          React.useEffect(() => {
            if (!narrow || !activeCharacter || panel !== null || typeof document === 'undefined') {
              setOccluded(false)
              return undefined
            }
            const frame = element.current?.closest?.('[data-shell-overlay]')?.parentElement ?? null
            const panelHost = frame?.querySelector('[data-session-panel-probe]')?.parentElement ?? null
            const syncOccluded = () => {
              const next = (panelHost ?? document).querySelector('[data-session-panel="overlay"]:not([data-session-panel-motion="exit"])') !== null
              setOccluded(previous => previous === next ? previous : next)
            }
            syncOccluded()
            const overlayMo = panelHost && typeof MutationObserver === 'function'
              ? new MutationObserver(syncOccluded)
              : null
            overlayMo?.observe(panelHost, { childList: true, attributes: true, attributeFilter: ['data-session-panel', 'data-session-panel-motion'] })
            return () => { overlayMo?.disconnect() }
          }, [narrow, activeCharacter, panel])
          React.useLayoutEffect(() => {
            if (narrow || !activeCharacter || panel !== null || !element.current) {
              setRightInset(0)
              return undefined
            }
            const node = element.current
            const frame = node.closest?.('[data-shell-overlay]')?.parentElement ?? null
            let raf = 0
            let observedRightCol = null
            let observedPush = null
            let observedPanel = null
            let observedAside = null
            const sync = () => {
              raf = 0
              const next = measureRightInset(node)
              setRightInset(previous => previous === next ? previous : next)
              if (ro && frame) {
                const rightCol = frame.querySelector('[data-rightbar-col]')
                const pushPanel = rightCol?.querySelector('[data-sidebar-right-open][data-sidebar-right-panel="push"]') ?? null
                const sessionPanel = frame.querySelector('[data-session-panel]')
                if (rightCol !== observedRightCol) {
                  if (observedRightCol) ro.unobserve(observedRightCol)
                  if (rightCol) ro.observe(rightCol)
                  observedRightCol = rightCol
                }
                if (pushPanel !== observedPush) {
                  if (observedPush) ro.unobserve(observedPush)
                  if (pushPanel) ro.observe(pushPanel)
                  observedPush = pushPanel
                }
                if (sessionPanel !== observedPanel) {
                  if (observedPanel) ro.unobserve(observedPanel)
                  if (sessionPanel) ro.observe(sessionPanel)
                  panelMo?.disconnect()
                  if (sessionPanel && panelMo) panelMo.observe(sessionPanel, { attributes: true, attributeFilter: ['data-session-panel', 'data-session-panel-motion'] })
                  observedPanel = sessionPanel
                }
              }
              if (asideMo && frame) {
                const asideHost = frame.querySelector('[data-session-panel-probe]')?.parentElement ?? null
                if (asideHost !== observedAside) {
                  asideMo.disconnect()
                  if (asideHost) asideMo.observe(asideHost, { childList: true })
                  observedAside = asideHost
                }
              }
            }
            const schedule = () => { if (!raf) raf = requestAnimationFrame(sync) }
            const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null
            const frameMo = typeof MutationObserver === 'function' && frame ? new MutationObserver(schedule) : null
            const asideMo = typeof MutationObserver === 'function' && frame ? new MutationObserver(schedule) : null
            const panelMo = typeof MutationObserver === 'function' && frame ? new MutationObserver(schedule) : null
            if (ro && frame) ro.observe(frame)
            if (frameMo && frame) frameMo.observe(frame, { childList: true, attributes: true, attributeFilter: ['data-rightbar-collapsed', 'data-rightbar-fullscreen', 'style'] })
            if (frame) frame.addEventListener('transitionend', schedule)
            window.addEventListener('resize', schedule)
            sync()
            return () => {
              if (raf) cancelAnimationFrame(raf)
              ro?.disconnect()
              frameMo?.disconnect()
              asideMo?.disconnect()
              panelMo?.disconnect()
              if (frame) frame.removeEventListener('transitionend', schedule)
              window.removeEventListener('resize', schedule)
            }
          }, [narrow, activeCharacter, panel, activeSessionId, hasLiveActivity])
          React.useLayoutEffect(() => {
            if (narrow || !hasPosition || !activeCharacter || panel !== null) return undefined
            let frame = 0
            let lastWidth = typeof window !== 'undefined' ? window.innerWidth : 0
            const fit = () => {
              frame = 0
              setPosition(previous => {
                if (!previous || !element.current) return previous
                const next = constrain(previous, element.current)
                return next.right === previous.right && next.bottom === previous.bottom ? previous : next
              })
            }
            const onResize = () => {
              const width = window.innerWidth
              const active = typeof document !== 'undefined' ? document.activeElement : null
              const editing = active instanceof HTMLElement && (active.isContentEditable || active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')
              const widthChanged = width !== lastWidth
              lastWidth = width
              if (editing && !widthChanged) return
              if (!frame) frame = requestAnimationFrame(fit)
            }
            fit()
            window.addEventListener('resize', onResize)
            return () => {
              window.removeEventListener('resize', onResize)
              if (frame) cancelAnimationFrame(frame)
            }
          }, [narrow, hasPosition, preferences.size, preferences.compact, activeCharacter, panel])
          React.useEffect(() => {
            if (facts?.character && panel === null) return
            const current = drag.current
            drag.current = null
            setDragging(false)
            if (current?.next) change({ position: current.next })
          }, [facts?.character, panel])
          React.useEffect(() => {
            if (!settings) return undefined
            const onKey = event => {
              if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing || event.keyCode === 229) return
              if (typeof isBehindModal === 'function' && isBehindModal(element.current)) return
              if (document.querySelector('[role="dialog"][aria-modal="true"], [data-menu-popup], [role="menu"]')) return
              event.preventDefault()
              setSettings(false)
              settingsTrigger.current?.focus?.()
            }
            const onDown = event => {
              if (element.current?.contains(event.target)) return
              setSettings(false)
            }
            document.addEventListener('keydown', onKey)
            document.addEventListener('pointerdown', onDown, true)
            return () => {
              document.removeEventListener('keydown', onKey)
              document.removeEventListener('pointerdown', onDown, true)
            }
          }, [settings])
          function startDrag(event) {
            if (narrow || !event.isPrimary || event.button !== 0) return
            const rect = element.current.getBoundingClientRect()
            drag.current = {
              id: event.pointerId, x: event.clientX, y: event.clientY,
              right: window.innerWidth - rect.right, bottom: window.innerHeight - rect.bottom,
              next: null,
            }
            suppressClick.current = false
            event.currentTarget.setPointerCapture(event.pointerId)
          }
          function moveDrag(event) {
            const current = drag.current
            if (!current || current.id !== event.pointerId) return
            const dx = event.clientX - current.x
            const dy = event.clientY - current.y
            if (!current.next && Math.hypot(dx, dy) < 4) return
            const minRight = rightInset > 0 ? rightInset + 16 : 8
            current.next = constrain({ right: current.right - dx, bottom: current.bottom - dy }, element.current, minRight)
            suppressClick.current = true
            setDragging(true)
            setPosition(current.next)
          }
          function endDrag(event) {
            const current = drag.current
            if (!current || current.id !== event.pointerId) return
            drag.current = null
            setDragging(false)
            if (current.next) change({ position: current.next })
            if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId)
          }
          function moveWithKeys(event) {
            if (narrow) return
            const direction = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key]
            if (!direction) return
            event.preventDefault()
            const rect = element.current.getBoundingClientRect()
            const step = event.shiftKey ? 20 : 5
            const minRight = rightInset > 0 ? rightInset + 16 : 8
            const next = constrain({ right: window.innerWidth - rect.right + direction[0] * step, bottom: window.innerHeight - rect.bottom + direction[1] * step }, element.current, minRight)
            setPosition(next)
            change({ position: next })
          }
          const movable = narrow ? {} : { onPointerDown: startDrag, onPointerMove: moveDrag, onPointerUp: endDrag, onPointerCancel: endDrag, onLostPointerCapture: endDrag, onKeyDown: moveWithKeys }
          if (!facts?.character || panel !== null) return null
          const { character, activity } = facts
          const name = character === 'gpt' ? 'GPT' : 'Claude'
          const message = activity === 'idle' ? '' : t(`${character}_${activity}`)
          const activePosition = narrow ? null : position
          const paneRight = !narrow && rightInset > 0 ? rightInset + 16 : 0
          const compactMode = preferences.compact || narrow
          const estimatedWidth = compactMode ? 40 : preferences.size === 'small' ? 130 : 156
          const maxRight = typeof window !== 'undefined' ? Math.max(8, window.innerWidth - estimatedWidth - 8) : 9999
          const effectiveRight = activePosition
            ? Math.min(Math.max(activePosition.right, paneRight || 8), maxRight)
            : paneRight > 0 ? Math.min(paneRight, maxRight) : null
          const rootStyle = narrow
            ? undefined
            : activePosition
              ? { right: effectiveRight, bottom: activePosition.bottom, '--mascot-right': `${effectiveRight}px`, '--mascot-bottom': `${activePosition.bottom}px` }
              : effectiveRight !== null
                ? { right: effectiveRight, '--mascot-right': `${effectiveRight}px` }
                : undefined
          const root = {
            ref: element, className: 'dsh-mascot', 'data-character': character, 'data-activity': activity,
            'data-size': preferences.size, 'data-motion': preferences.motion ? 'on' : 'off',
            'data-compact': compactMode, 'data-dragging': dragging, 'data-occluded': occluded || undefined,
            style: rootStyle,
            onPointerDownCapture: () => { suppressClick.current = false },
            onClickCapture: event => {
              if (!suppressClick.current || event.detail === 0) return
              suppressClick.current = false
              event.preventDefault()
              event.stopPropagation()
            },
          }
          const closeSettings = (restore = false) => {
            setSettings(false)
            if (restore) settingsTrigger.current?.focus?.()
          }
          const button = (label, content, onClick, extra = {}) => h('button', { type: 'button', className: 'dsh-mascot-control', title: label, 'aria-label': label, onClick, ...extra }, content)
          const settingsPanel = settings ? h('section', { className: 'dsh-mascot-panel', 'data-below': (!narrow && activePosition && window.innerHeight - activePosition.bottom < 260) || undefined, role: 'region', 'aria-label': t('settings') },
            h('header', null,
              h('span', null, t('settings')),
              button(t('close'), IconCloseOutlineRegular ? h(IconCloseOutlineRegular, { size: 13 }) : '×', () => closeSettings(true))),
            narrow && message ? h('div', { className: 'dsh-mascot-panel-status', role: 'status' }, `${name} · ${message}`) : null,
            Switch
              ? h('label', { className: 'dsh-mascot-switch-row' },
                  h('span', null, t('motion')),
                  h(Switch, { checked: preferences.motion, label: t('motion'), onChange: motion => change({ motion }) }))
              : h('label', null, h('input', { type: 'checkbox', checked: preferences.motion, onChange: event => change({ motion: event.target.checked }) }), t('motion')),
            !narrow ? h('div', { className: 'dsh-mascot-sizes' }, h('span', null, t('size')),
              ...['small', 'normal'].map(size => (
                Button
                  ? h(Button, { key: size, variant: preferences.size === size ? 'primary' : 'outline', size: 'sm', className: 'dsh-mascot-size-btn', 'aria-pressed': preferences.size === size, onClick: () => change({ size }) }, t(size))
                  : h('button', { key: size, type: 'button', 'aria-pressed': preferences.size === size, onClick: () => change({ size }) }, t(size))
              ))) : null,
            h('p', null, t('credit')),
            h('a', { href: SOURCE, target: '_blank', rel: 'noreferrer' }, t('source'))) : null
          if (preferences.compact || narrow) return h('aside', root,
            h('button', {
              ...movable,
              ref: narrow ? settingsTrigger : undefined,
              type: 'button',
              className: 'dsh-mascot-mini',
              title: narrow ? (message ? `${name} · ${message}` : t('settings')) : (message ? `${message} · ${t('move')}` : t('move')),
              'aria-label': narrow ? `${name} · ${message || t('settings')}` : t('expand'),
              'aria-expanded': narrow ? settings : undefined,
              onClick: narrow ? () => setSettings(v => !v) : () => change({ compact: false }),
            }, activity === 'idle' ? h(IdleGlyph) : SIGNS[activity]),
            narrow ? settingsPanel : null)
          return h('aside', { ...root, 'aria-label': `${name} · ${t('label')}` },
            h('div', { className: message ? 'dsh-mascot-bubble' : undefined, role: 'status', 'aria-live': ['waiting', 'done', 'error'].includes(activity) ? 'polite' : 'off', 'aria-atomic': true }, message),
            h('div', { ...movable, className: 'dsh-mascot-stage', role: 'group', tabIndex: 0, 'aria-label': t('move'), title: t('move') },
              h('div', { className: 'dsh-mascot-sticker', 'aria-hidden': true },
                h('div', { className: 'dsh-mascot-portrait' },
                  failed === character
                    ? h('div', { className: 'dsh-mascot-fallback', title: t('unavailable') }, name)
                    : h('img', {
                      key: character, src: images[character] ?? ART[character], alt: '', draggable: false,
                      crossOrigin: 'anonymous', referrerPolicy: 'no-referrer', style: { visibility: images[character] ? 'visible' : 'hidden' },
                      onLoad: event => {
                        if (images[character]) return
                        try {
                          const source = cutout(event.currentTarget)
                          setImages(previous => ({ ...previous, [character]: source }))
                        } catch { setFailed(character) }
                      },
                      onError: () => setFailed(character),
                    })),
                activity === 'idle' ? null : h('div', { className: 'dsh-mascot-sign' }, SIGNS[activity]),
                ['reading', 'writing', 'terminal', 'replying'].includes(activity)
                  ? h('div', { className: 'dsh-mascot-prop' }, activity === 'writing' ? '</> ' : activity === 'terminal' ? '$ ' : '') : null)),
            h('div', { className: 'dsh-mascot-controls' },
              button(t('settings'), IconSettingsOutlineRegular ? h(IconSettingsOutlineRegular, { size: 13 }) : '⚙', () => setSettings(!settings), { ref: settingsTrigger, 'aria-expanded': settings }),
              button(t('collapse'), '−', () => { change({ compact: true }); setSettings(false) })),
            settingsPanel)
        }

        ctx.slots.inject('conversation.session.header.utilities', () => ctx.slots.register({
          name: 'conversation.session.header.utilities', id: 'ai-mascot-observer', order: 1000,
          inject: sessionId => ({ directory: ctx.modelDirectories.directoryFor(sessionId).store }),
        }, Observer))
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: 'ai-mascot', order: 1000,
        }, Companion))
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.dsh-mascot{position:fixed;right:var(--mascot-right);bottom:max(22px,env(safe-area-inset-bottom));width:156px;z-index:15;pointer-events:none;font-family:inherit;color:var(--dsw-alias-label-primary);--mascot-accent:#9580be;--mascot-scale:1;--mascot-right:max(20px,env(safe-area-inset-right));opacity:.78;transition:opacity .2s,right .16s cubic-bezier(.4,0,.2,1)}
.dsh-mascot[data-dragging=true]{transition:opacity .2s}
.dsh-mascot[data-compact=true][data-size]{width:40px;opacity:.92}
.dsh-mascot:focus-within,.dsh-mascot[data-dragging=true],.dsh-mascot:not([data-activity=idle]){opacity:1}
@media(hover:hover){.dsh-mascot:hover{opacity:1}}
.dsh-mascot[data-occluded=true]{opacity:0!important;visibility:hidden;pointer-events:none}
.dsh-mascot[data-dragging=true] .dsh-mascot-stage,.dsh-mascot[data-dragging=true] .dsh-mascot-mini{cursor:grabbing}
.dsh-mascot-stage,.dsh-mascot .dsh-mascot-mini{touch-action:none;user-select:none;cursor:grab}
.dsh-mascot-stage:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:3px;border-radius:var(--dsw-radius-sm,8px)}
.dsh-mascot[data-character=claude]{--mascot-accent:#ca7853}
.dsh-mascot[data-size=small]{--mascot-scale:.78;width:130px}
.dsh-mascot button,.dsh-mascot a,.dsh-mascot input{font:inherit}
.dsh-mascot button{cursor:pointer}
.dsh-mascot button:focus-visible,.dsh-mascot a:focus-visible,.dsh-mascot input:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.dsh-mascot-bubble{margin:0 auto 10px;padding:7px 12px;border:0;border-radius:var(--dsw-radius-lg,14px) var(--dsw-radius-lg,14px) var(--dsw-radius-xs,4px) var(--dsw-radius-lg,14px);background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter);-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-panel);font-size:12px;line-height:18px;text-align:center;width:fit-content;max-width:156px;position:relative}
.dsh-mascot-stage{position:relative;height:calc(168px * var(--mascot-scale));display:flex;justify-content:center;align-items:flex-end;pointer-events:auto}
.dsh-mascot-sticker{position:relative;width:136px;height:168px;flex:none;transform:scale(var(--mascot-scale));transform-origin:bottom center}
.dsh-mascot-portrait{position:absolute;inset:0;transform-origin:50% 90%}
.dsh-mascot-portrait img{position:absolute;width:136px!important;max-width:none!important;height:168px!important;inset:0;user-select:none;pointer-events:none}
.dsh-mascot-sign{position:absolute;right:-4px;top:12px;display:grid;place-items:center;min-width:30px;height:30px;padding:0 5px;border-radius:var(--dsw-radius-md,10px);background:var(--mascot-accent);color:var(--dsw-alias-label-on-color,var(--dsw-alias-label-primary-foreground));box-shadow:var(--dsw-shadow-lv1);font:600 15px ui-monospace,monospace;transform:rotate(9deg)}
.dsh-mascot-prop{position:absolute;left:20px;right:20px;bottom:27px;height:34px;border:2px solid color-mix(in srgb,var(--dsw-alias-label-on-color,var(--dsw-alias-label-primary-foreground)) 55%,transparent);border-radius:var(--dsw-radius-xs,5px);background:color-mix(in srgb,var(--mascot-accent) 24%,var(--dsw-alias-bg-layer-3));color:var(--dsw-alias-label-primary);text-align:left;padding:5px 8px;font:12px ui-monospace,monospace;box-shadow:var(--dsw-shadow-lv1);transform:rotate(-3deg)}
.dsh-mascot-prop::after{content:'_';animation:dsh-mascot-blink 1.4s steps(2,end) infinite}
.dsh-mascot[data-activity=reading] .dsh-mascot-prop{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 16%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-secondary);height:40px;border-color:var(--dsw-alias-border-l2);transform:perspective(100px) rotateX(12deg);box-shadow:inset 44px 0 color-mix(in srgb,var(--dsw-alias-bg-layer-2) 65%,transparent),var(--dsw-shadow-lv1)}
.dsh-mascot[data-activity=reading] .dsh-mascot-prop::after{content:'≡  │  ≡';animation:none}
.dsh-mascot[data-activity=replying] .dsh-mascot-prop{left:30px;right:30px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-secondary);border-color:var(--dsw-alias-border-l2);transform:rotate(-6deg);box-shadow:var(--dsw-shadow-lv1)}
.dsh-mascot[data-activity=replying] .dsh-mascot-prop::before{content:'';position:absolute;inset:10px 24px 9px 10px;background:repeating-linear-gradient(to bottom,color-mix(in srgb,var(--dsw-alias-border-l3) 70%,transparent) 0 1px,transparent 1px 7px)}
.dsh-mascot[data-activity=replying] .dsh-mascot-prop::after{content:'✎';position:absolute;right:7px;top:5px;font-size:23px;animation:dsh-mascot-pencil 1.8s ease-in-out infinite}
.dsh-mascot[data-activity=terminal] .dsh-mascot-prop{background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 16%,var(--dsw-alias-bg-layer-3));color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 35%,transparent)}
.dsh-mascot[data-activity=searching] .dsh-mascot-sign{font-size:32px}
.dsh-mascot[data-activity=waiting] .dsh-mascot-sign{background:var(--dsw-alias-state-warn-primary)}
.dsh-mascot[data-activity=error] .dsh-mascot-sign{background:var(--dsw-alias-state-error-primary)}
.dsh-mascot-controls{display:flex;align-items:center;justify-content:center;gap:5px;margin-top:8px;pointer-events:auto}
.dsh-mascot-control{display:grid;place-items:center;width:24px;height:24px;border:.5px solid var(--dsw-alias-border-l3);border-radius:50%;corner-shape:round;color:var(--dsw-alias-label-secondary);background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter);-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);font-size:13px;opacity:.75;transition:opacity .15s,background-color .15s}
@media(hover:hover){.dsh-mascot-control:hover{opacity:1;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}}
.dsh-mascot-panel{pointer-events:auto;position:absolute;bottom:34px;right:min(0px,calc(100vw - var(--mascot-right) - min(280px,100vw - 16px) - 8px));box-sizing:border-box;width:min(280px,calc(100vw - 16px));max-height:calc(100dvh - var(--mascot-bottom,max(22px,env(safe-area-inset-bottom))) - 42px);overflow-y:auto;overscroll-behavior:contain;padding:14px;border:0;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);font-size:12px}
.dsh-mascot[data-compact=true] .dsh-mascot-panel{bottom:48px}
.dsh-mascot-panel header{display:flex;justify-content:space-between;align-items:center;font-weight:500;font-size:13px;margin-bottom:12px}
.dsh-mascot-panel-status{margin:0 0 10px;padding:6px 8px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:17px;overflow-wrap:anywhere}
.dsh-mascot-panel label{display:flex;align-items:center;gap:8px;margin:10px 0}
.dsh-mascot-switch-row{justify-content:space-between;cursor:pointer}
.dsh-mascot-panel input[type=checkbox]{accent-color:var(--dsw-alias-brand-primary,var(--dsw-alias-state-business-primary))}
.dsh-mascot-panel[data-below=true]{bottom:auto;top:calc(100% + 8px);max-height:calc(var(--mascot-bottom,22px) - 16px)}
.dsh-mascot-sizes{display:flex;align-items:center;gap:6px}
.dsh-mascot-sizes button:not(.dsh-mascot-size-btn){border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);padding:4px 10px;background:transparent;color:var(--dsw-alias-label-secondary)}
.dsh-mascot-sizes button:not(.dsh-mascot-size-btn)[aria-pressed=true]{border-color:transparent;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);font-weight:500}
@media(hover:hover){.dsh-mascot-sizes button:not(.dsh-mascot-size-btn):hover:not([aria-pressed=true]){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.dsh-mascot-panel p{color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:1.55;margin:12px 0 6px}
.dsh-mascot-panel a{color:var(--dsw-alias-link,var(--dsw-alias-brand-primary));font-size:11px}
.dsh-mascot-mini{pointer-events:auto;display:grid;place-items:center;padding:0;margin-left:auto;width:40px;height:40px;border:0;border-radius:50%;corner-shape:round;background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter);-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);color:var(--mascot-accent);--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-panel);font:500 14px var(--ds-font-family-code,ui-monospace,monospace)}
.dsh-mascot-glyph{display:block;flex:none}
.dsh-mascot-fallback{position:absolute;inset:0;display:grid;place-items:center;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-secondary);font-size:13px}
.dsh-mascot[data-motion=on] .dsh-mascot-portrait{animation:dsh-mascot-breathe 4s ease-in-out infinite}
.dsh-mascot[data-motion=on][data-activity=thinking] .dsh-mascot-portrait{animation:dsh-mascot-think 3.2s ease-in-out infinite}
.dsh-mascot[data-motion=on][data-activity=thinking] .dsh-mascot-sign{animation:dsh-mascot-dots 2s ease-in-out infinite}
.dsh-mascot[data-motion=on][data-activity=reading] .dsh-mascot-portrait{animation:dsh-mascot-nod 2.8s ease-in-out infinite}
.dsh-mascot[data-motion=on][data-activity=searching] .dsh-mascot-portrait{animation:dsh-mascot-look 2.8s ease-in-out infinite}
.dsh-mascot[data-motion=on][data-activity=searching] .dsh-mascot-sign{animation:dsh-mascot-scan 2.8s ease-in-out infinite}
.dsh-mascot[data-motion=on][data-activity=writing] .dsh-mascot-portrait{animation:dsh-mascot-type .9s ease-in-out infinite}
.dsh-mascot[data-motion=on][data-activity=replying] .dsh-mascot-portrait{animation:dsh-mascot-reply 2.4s ease-in-out infinite}
.dsh-mascot[data-motion=on][data-activity=terminal] .dsh-mascot-portrait{animation:dsh-mascot-console 3.8s ease-in-out infinite}
.dsh-mascot[data-motion=on][data-activity=delegating] .dsh-mascot-portrait{animation:dsh-mascot-collaborate 2.6s ease-in-out infinite}
.dsh-mascot[data-motion=on][data-activity=delegating] .dsh-mascot-sign{animation:dsh-mascot-connect 2.6s ease-in-out infinite}
.dsh-mascot[data-motion=on][data-activity=waiting] .dsh-mascot-portrait{animation-duration:5s}
.dsh-mascot[data-motion=on][data-activity=done] .dsh-mascot-portrait{animation:dsh-mascot-hop .8s ease-out 1}
.dsh-mascot[data-motion=on][data-activity=done] .dsh-mascot-sign{animation:dsh-mascot-spark .8s ease-out 1}
.dsh-mascot[data-motion=on][data-activity=error] .dsh-mascot-portrait{animation:dsh-mascot-shake .28s ease-in-out 2}
.dsh-mascot[data-motion=off] *,.dsh-mascot[data-motion=off] *::before,.dsh-mascot[data-motion=off] *::after{animation:none!important}
@keyframes dsh-mascot-breathe{50%{transform:translateY(-1.5px)}}
@keyframes dsh-mascot-think{50%{transform:rotate(-2.5deg) translateY(-1px)}}
@keyframes dsh-mascot-dots{50%{opacity:.5}}
@keyframes dsh-mascot-nod{50%{transform:rotate(1.5deg) translateY(2px)}}
@keyframes dsh-mascot-look{25%{transform:rotate(-3deg)}75%{transform:rotate(3deg)}}
@keyframes dsh-mascot-scan{0%,100%{transform:rotate(9deg) translateX(-3px)}50%{transform:rotate(9deg) translateX(3px)}}
@keyframes dsh-mascot-type{25%{transform:translateY(1.5px) rotate(-.6deg)}75%{transform:translateY(.5px) rotate(.6deg)}}
@keyframes dsh-mascot-reply{50%{transform:rotate(1deg) translateY(-1px)}}
@keyframes dsh-mascot-pencil{25%{transform:translate(-2px,2px) rotate(-8deg)}75%{transform:translate(1px,0) rotate(3deg)}}
@keyframes dsh-mascot-console{0%,100%{transform:rotate(-2deg)}50%{transform:rotate(-2deg) translateY(-1px)}}
@keyframes dsh-mascot-collaborate{35%{transform:rotate(2deg) translateY(-1px)}70%{transform:rotate(-1deg)}}
@keyframes dsh-mascot-connect{50%{transform:rotate(9deg) scale(1.08)}}
@keyframes dsh-mascot-hop{35%{transform:translateY(-7px) rotate(-2deg)}70%{transform:translateY(0) rotate(1deg)}}
@keyframes dsh-mascot-spark{40%{transform:rotate(15deg) scale(1.18)}}
@keyframes dsh-mascot-shake{25%{transform:translateX(-2px)}75%{transform:translateX(2px)}}
@keyframes dsh-mascot-blink{50%{opacity:.4}}
@media(prefers-reduced-motion:reduce){.dsh-mascot,.dsh-mascot *,.dsh-mascot *::before,.dsh-mascot *::after{animation:none!important;transition:none!important}}
@media(max-width:768px),(pointer:coarse){.dsh-mascot-bubble,.dsh-mascot-control,.dsh-mascot-mini{background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));backdrop-filter:none;-webkit-backdrop-filter:none}.dsh-mascot[data-activity=idle] .dsh-mascot-portrait{animation:none}}
@media(pointer:coarse){.dsh-mascot-control{width:36px;height:36px}.dsh-mascot-sizes button{min-height:36px}}
@media(max-width:600px){.dsh-mascot{--mascot-right:max(12px,env(safe-area-inset-right));--mascot-top:calc(84px + env(safe-area-inset-top));top:var(--mascot-top);bottom:auto;--mascot-scale:.7;width:116px}.dsh-mascot[data-size=small]{--mascot-scale:.6;width:106px}.dsh-mascot .dsh-mascot-mini{touch-action:manipulation;cursor:pointer}.dsh-mascot[data-compact=true] .dsh-mascot-panel,.dsh-mascot-panel{top:calc(100% + 8px);bottom:auto;right:0;max-height:calc(100dvh - var(--mascot-top) - 56px - env(safe-area-inset-bottom))}.dsh-mascot-bubble{font-size:11px;max-width:120px;padding:6px 9px}}
` },
    },
  }),
})
