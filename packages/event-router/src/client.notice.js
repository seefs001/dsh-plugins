window.__ModuleLoader__.load({
  id: 'dsh-event-router',
  chunk: 'client.notice.js',
  factory(require) {
    const React = require('react')
    const {
      IconAlarmClockOutlineRegular,
      IconCheckOutlineRegular,
      IconChevronDownOutlineRegular,
      IconChevronUpOutlineRegular,
      IconRightUpOutlineRegular,
      MenuSurface,
      StateDot,
      Tooltip,
      isBehindModal,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement

    const POS_KEY = 'dsh-event-router:notice-dock:pos.v1'
    const MIN_EDGE = 12
    const MIN_TOP = 56
    const DEFAULT_WIDTH = 312
    const MAX_VISIBLE_DESKTOP = 3
    const MAX_VISIBLE_NARROW = 1

    const COPY = {
      en: {
        dockName: 'Notices',
        dockAria: 'Notices ({n})',
        dragTip: 'Drag to move, double-click to reset',
        collapse: 'Collapse',
        expand: 'Expand',
        ackAll: 'Clear all',
        more: '{n} more',
        less: 'Show less',
        ack: 'Dismiss',
        snooze: 'Snooze 1h',
        openSession: 'Open session',
        openArtifact: 'Open artifact',
        openTask: 'Open task',
        openHerdr: 'Open terminal',
        openRouter: 'Open router',
        barkSent: 'Phone sent',
        barkPending: 'Phone {s}s',
        barkDshOnly: 'DSH only',
        barkFailed: 'Phone failed',
        modeQuiet: 'Quiet',
        modeFreeze: 'Paused',
        quietHours: 'Quiet hours',
      },
      zh: {
        dockName: '待处理',
        dockAria: '待处理消息（{n}）',
        dragTip: '拖动移动，双击复位',
        collapse: '收起',
        expand: '展开',
        ackAll: '全部已读',
        more: '展开其余 {n} 条',
        less: '收起列表',
        ack: '知道了',
        snooze: '稍后 1h',
        openSession: '看原会话',
        openArtifact: '打开作品',
        openTask: '查看任务',
        openHerdr: '查看终端',
        openRouter: '查看路由',
        barkSent: '已推手机',
        barkPending: '{s}s 后推手机',
        barkDshOnly: '仅 DSH',
        barkFailed: '推手机失败',
        modeQuiet: '专注',
        modeFreeze: '暂停',
        quietHours: '免打扰',
      },
    }

    function IconGrip() {
      return h('svg', {
        width: 10,
        height: 12,
        viewBox: '0 0 10 12',
        fill: 'currentColor',
        'aria-hidden': true,
      },
      h('circle', { cx: 3, cy: 3, r: 0.9 }),
      h('circle', { cx: 7, cy: 3, r: 0.9 }),
      h('circle', { cx: 3, cy: 6, r: 0.9 }),
      h('circle', { cx: 7, cy: 6, r: 0.9 }),
      h('circle', { cx: 3, cy: 9, r: 0.9 }),
      h('circle', { cx: 7, cy: 9, r: 0.9 }))
    }

    const prefStore = () => globalThis.__DSH_CLIENT_PREFS_API__ ?? (typeof localStorage !== 'undefined' ? localStorage : null)

    function readSavedPos() {
      try {
        const raw = prefStore()?.getItem(POS_KEY)
        if (!raw) return null
        const p = JSON.parse(raw)
        if (
          p
          && (p.anchorX === 'left' || p.anchorX === 'right')
          && (p.anchorY === 'top' || p.anchorY === 'bottom')
          && typeof p.offsetX === 'number' && Number.isFinite(p.offsetX)
          && typeof p.offsetY === 'number' && Number.isFinite(p.offsetY)
        ) {
          return {
            version: 1,
            anchorX: p.anchorX,
            anchorY: p.anchorY,
            offsetX: p.offsetX,
            offsetY: p.offsetY,
            ratioX: typeof p.ratioX === 'number' && Number.isFinite(p.ratioX) ? p.ratioX : null,
            ratioY: typeof p.ratioY === 'number' && Number.isFinite(p.ratioY) ? p.ratioY : null,
          }
        }
      } catch {}
      return null
    }

    function writeSavedPos(pos) {
      try {
        if (!pos) prefStore()?.removeItem(POS_KEY)
        else prefStore()?.setItem(POS_KEY, JSON.stringify(pos))
      } catch {}
    }

    function measureSafeLayout(node, activePanelId) {
      if (typeof window === 'undefined' || typeof document === 'undefined') {
        return { safeRight: 20, defaultBottom: 20 }
      }
      const vw = window.innerWidth
      const vh = window.innerHeight
      if (!Number.isFinite(vw) || vw <= 0 || !Number.isFinite(vh) || vh <= 0) {
        return { safeRight: 20, defaultBottom: 20 }
      }
      const frame = node?.closest?.('[data-shell-overlay]')?.parentElement ?? document
      let rightInset = 0
      const claimRight = el => {
        if (!el || typeof el.getBoundingClientRect !== 'function') return
        const rect = el.getBoundingClientRect()
        if (rect.width <= 0 || rect.height <= 0 || rect.left <= 0 || rect.left >= vw) return
        const occupied = vw - rect.left
        if (occupied > 0 && occupied < vw - 160) rightInset = Math.max(rightInset, occupied)
      }
      const rightCol = frame.querySelector?.('[data-rightbar-col]')
      if (rightCol) {
        claimRight(rightCol)
      }
      for (const sr of frame.querySelectorAll?.('[data-sidebar-right-open]') ?? []) {
        claimRight(sr)
      }
      for (const sp of frame.querySelectorAll?.('[data-session-panel]:not([data-session-panel-motion="exit"])') ?? []) {
        claimRight(sp)
      }
      const safeRight = rightInset > 0 ? Math.round(rightInset) + 16 : 20
      const dockWidth = Math.min(DEFAULT_WIDTH, Math.max(240, vw - 24))
      const dockLeft = vw - safeRight - dockWidth
      const dockRight = vw - safeRight
      let bottomFloor = 20

      const avoidBottomEl = (el, maxFromBottom) => {
        if (!el || typeof el.getBoundingClientRect !== 'function') return
        const rect = el.getBoundingClientRect()
        if (rect.width <= 0 || rect.height <= 0) return
        if (rect.right <= dockLeft - 8 || rect.left >= dockRight + 8) return
        if (vh - rect.top > maxFromBottom) return
        bottomFloor = Math.max(bottomFloor, Math.round(vh - rect.top) + 12)
      }

      if (activePanelId === null) {
        for (const el of frame.querySelectorAll?.('[data-composer-card], [data-composer-dock], [data-slot="conversation.input.dock"]') ?? []) {
          avoidBottomEl(el, 380)
        }
      }
      const mascot = document.querySelector?.('.dsh-mascot')
      if (mascot) avoidBottomEl(mascot, 320)
      const herdrPill = document.querySelector?.('.hrd-alert-wrap')
      if (herdrPill) avoidBottomEl(herdrPill, 160)

      return {
        safeRight,
        defaultBottom: Math.min(bottomFloor, Math.max(20, vh - 180)),
      }
    }

    function clampFromLeftTop(left, top, width, height, safeRight) {
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
      const vh = typeof window !== 'undefined' ? window.innerHeight : 800
      const maxLeft = Math.max(MIN_EDGE, vw - width - safeRight)
      const maxTop = Math.max(MIN_TOP, vh - height - 16)
      const clampedLeft = Math.max(MIN_EDGE, Math.min(left, maxLeft))
      const clampedTop = Math.max(MIN_TOP, Math.min(top, maxTop))
      const centerX = clampedLeft + width / 2
      const centerY = clampedTop + height / 2
      const anchorX = centerX < vw / 2 ? 'left' : 'right'
      const anchorY = centerY < vh / 2 ? 'top' : 'bottom'
      const offsetX = anchorX === 'left'
        ? Math.round(clampedLeft)
        : Math.round(vw - (clampedLeft + width))
      const offsetY = anchorY === 'top'
        ? Math.round(clampedTop)
        : Math.round(vh - (clampedTop + height))
      const availW = Math.max(1, vw - width - MIN_EDGE - safeRight)
      const availH = Math.max(1, vh - height - MIN_TOP - 16)
      const ratioX = Math.max(0, Math.min(1, (offsetX - (anchorX === 'right' ? safeRight : MIN_EDGE)) / availW))
      const ratioY = Math.max(0, Math.min(1, (offsetY - (anchorY === 'top' ? MIN_TOP : 16)) / availH))
      return { version: 1, anchorX, anchorY, offsetX, offsetY, ratioX, ratioY }
    }

    function resolveBoxStyle(savedPos, dockRect, safeRight, defaultBottom) {
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
      const vh = typeof window !== 'undefined' ? window.innerHeight : 800
      const width = dockRect?.width > 0 ? dockRect.width : Math.min(DEFAULT_WIDTH, vw - 24)
      const height = dockRect?.height > 0 ? dockRect.height : 120
      if (!savedPos) {
        const right = Math.min(safeRight, Math.max(MIN_EDGE, vw - width - MIN_EDGE))
        const bottom = Math.min(defaultBottom, Math.max(16, vh - height - MIN_TOP))
        return {
          anchorY: 'bottom',
          style: {
            right: `${right}px`,
            bottom: `${bottom}px`,
            '--er-dock-list-max': `calc(100dvh - ${bottom + 104}px)`,
          },
        }
      }
      const minX = savedPos.anchorX === 'right' ? safeRight : MIN_EDGE
      const maxX = Math.max(minX, vw - width - (savedPos.anchorX === 'right' ? MIN_EDGE : safeRight))
      const availW = Math.max(1, maxX - minX)
      let x = savedPos.offsetX
      if (x > maxX && savedPos.ratioX !== null) x = minX + Math.round(savedPos.ratioX * availW)
      x = Math.max(minX, Math.min(x, maxX))

      const minY = savedPos.anchorY === 'top' ? MIN_TOP : 16
      const maxY = Math.max(minY, vh - height - (savedPos.anchorY === 'top' ? 16 : MIN_TOP))
      const availH = Math.max(1, maxY - minY)
      let y = savedPos.offsetY
      if (y > maxY && savedPos.ratioY !== null) y = minY + Math.round(savedPos.ratioY * availH)
      y = Math.max(minY, Math.min(y, maxY))

      return {
        anchorY: savedPos.anchorY,
        style: {
          ...(savedPos.anchorX === 'left' ? { left: `${x}px` } : { right: `${x}px` }),
          ...(savedPos.anchorY === 'top' ? { top: `${y}px` } : { bottom: `${y}px` }),
          '--er-dock-list-max': savedPos.anchorY === 'top'
            ? `calc(100dvh - ${y + 68}px)`
            : `calc(100dvh - ${y + 104}px)`,
        },
      }
    }

    function primaryActionOf(item) {
      const ref = item.entityRef ?? {}
      if (ref.kind === 'artifact' && ref.id) {
        return { key: 'openArtifact', kind: 'artifact', ref }
      }
      if (ref.kind === 'task' && (ref.taskId || ref.id || ref.identifier)) {
        return { key: 'openTask', kind: 'task', ref: { ...ref, id: ref.taskId || ref.id } }
      }
      if (ref.kind === 'terminal' && (ref.terminalAddress || ref.id)) {
        return { key: 'openHerdr', kind: 'terminal', ref: { ...ref, address: ref.terminalAddress || ref.id } }
      }
      if (ref.sessionId) {
        return { key: 'openSession', kind: 'session', ref }
      }
      if (ref.taskId) {
        return { key: 'openTask', kind: 'task', ref: { ...ref, id: ref.taskId } }
      }
      if (ref.terminalAddress) {
        return { key: 'openHerdr', kind: 'terminal', ref: { ...ref, address: ref.terminalAddress } }
      }
      return { key: 'openRouter', kind: 'router', ref }
    }

    function dotStateOf(severity) {
      if (severity === 'critical') return 'error'
      if (severity === 'warning') return 'warning'
      return 'idle'
    }

    function NoticeDock({
      notices,
      mode,
      quietHoursActive,
      activePanelId,
      locale,
      onAction,
      ctx,
      navigateTargetPanel,
      openPanel,
    }) {
      const lang = String(locale || 'en').toLowerCase().startsWith('zh') ? 'zh' : 'en'
      const dict = COPY[lang] || COPY.en
      const tr = (k, vars) => {
        let s = dict[k] || COPY.en[k] || k
        if (vars) {
          for (const [vk, vv] of Object.entries(vars)) s = s.replaceAll(`{${vk}}`, String(vv))
        }
        return s
      }

      const rootRef = React.useRef(null)
      const dragRef = React.useRef(null)
      const [savedPos, setSavedPos] = React.useState(readSavedPos)
      const [dragging, setDragging] = React.useState(false)
      const [dockCollapsed, setDockCollapsed] = React.useState(false)
      const [reviewCollapsed, setReviewCollapsed] = React.useState(true)
      const [showAll, setShowAll] = React.useState(false)
      const [busyId, setBusyId] = React.useState('')
      const [layout, setLayout] = React.useState({ safeRight: 20, defaultBottom: 20 })
      const [boxSize, setBoxSize] = React.useState({ width: DEFAULT_WIDTH, height: 140 })
      const [narrow, setNarrow] = React.useState(() => typeof window !== 'undefined' && window.matchMedia?.('(max-width:600px)').matches === true)
      const [nowMs, setNowMs] = React.useState(() => Date.now())
      const reviewOnly = narrow && activePanelId === 'artifacts' &&
        notices.every(item => item.entityRef?.kind === 'artifact' && item.severity !== 'critical')
      const collapsed = reviewOnly ? reviewCollapsed : dockCollapsed
      const setCollapsed = reviewOnly ? setReviewCollapsed : setDockCollapsed

      const hasPendingBark = React.useMemo(
        () => notices.some(item => item.barkStatus === 'pending' && typeof item.barkEtaAt === 'number' && item.barkEtaAt > nowMs),
        [notices, nowMs],
      )

      React.useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
        const mq = window.matchMedia('(max-width:600px)')
        const sync = () => setNarrow(mq.matches)
        sync()
        mq.addEventListener?.('change', sync)
        return () => mq.removeEventListener?.('change', sync)
      }, [])

      React.useEffect(() => {
        if (!hasPendingBark) return undefined
        const id = setInterval(() => {
          if (typeof document !== 'undefined' && document.hidden) return
          setNowMs(Date.now())
        }, 1000)
        id?.unref?.()
        return () => clearInterval(id)
      }, [hasPendingBark])

      React.useLayoutEffect(() => {
        if (narrow || !rootRef.current) return undefined
        const node = rootRef.current
        const frame = node.closest?.('[data-shell-overlay]')?.parentElement ?? null
        let raf = 0
        let lastWidth = typeof window !== 'undefined' ? window.innerWidth : 0
        const sync = () => {
          raf = 0
          const next = measureSafeLayout(node, activePanelId)
          setLayout(prev => (prev.safeRight === next.safeRight && prev.defaultBottom === next.defaultBottom ? prev : next))
          const rect = node.getBoundingClientRect()
          if (rect.width > 0 && rect.height > 0) {
            const w = Math.round(rect.width)
            const hPx = Math.round(rect.height)
            setBoxSize(prev => (prev.width === w && prev.height === hPx ? prev : { width: w, height: hPx }))
          }
        }
        const schedule = () => { if (!raf) raf = requestAnimationFrame(sync) }
        const onResize = () => {
          const width = window.innerWidth
          const active = typeof document !== 'undefined' ? document.activeElement : null
          const editing = active instanceof HTMLElement && (active.isContentEditable || active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')
          const widthChanged = width !== lastWidth
          lastWidth = width
          if (editing && !widthChanged) return
          schedule()
        }
        const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null
        const frameMo = typeof MutationObserver === 'function' && frame ? new MutationObserver(schedule) : null
        if (ro) {
          ro.observe(node)
          if (frame) ro.observe(frame)
        }
        if (frameMo && frame) {
          frameMo.observe(frame, { childList: true, attributes: true, attributeFilter: ['data-rightbar-collapsed', 'data-rightbar-fullscreen', 'style'] })
        }
        if (frame) frame.addEventListener('transitionend', schedule)
        window.addEventListener('resize', onResize)
        sync()
        return () => {
          if (raf) cancelAnimationFrame(raf)
          ro?.disconnect()
          frameMo?.disconnect()
          if (frame) frame.removeEventListener('transitionend', schedule)
          window.removeEventListener('resize', onResize)
        }
      }, [narrow, activePanelId, notices.length, collapsed, showAll])

      const onHandlePointerDown = event => {
        if (narrow || !event.isPrimary || event.button !== 0) return
        if (event.target instanceof Element && event.target.closest('[data-dock-action]')) return
        event.preventDefault()
        const node = rootRef.current
        if (!node) return
        const rect = node.getBoundingClientRect()
        dragRef.current = {
          id: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          startLeft: rect.left,
          startTop: rect.top,
          width: rect.width,
          height: rect.height,
          next: null,
        }
        event.currentTarget.setPointerCapture?.(event.pointerId)
      }

      const onHandlePointerMove = event => {
        const cur = dragRef.current
        if (!cur || cur.id !== event.pointerId) return
        const dx = event.clientX - cur.startX
        const dy = event.clientY - cur.startY
        if (!cur.next && Math.hypot(dx, dy) < 4) return
        const next = clampFromLeftTop(cur.startLeft + dx, cur.startTop + dy, cur.width, cur.height, layout.safeRight)
        cur.next = next
        setDragging(true)
        setSavedPos(next)
      }

      const endHandleDrag = event => {
        const cur = dragRef.current
        if (!cur || cur.id !== event.pointerId) return
        dragRef.current = null
        setDragging(false)
        if (cur.next) writeSavedPos(cur.next)
        if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
          event.currentTarget.releasePointerCapture(event.pointerId)
        }
      }

      const onHandleDoubleClick = event => {
        if (narrow) return
        if (event.target instanceof Element && event.target.closest('[data-dock-action]')) return
        event.preventDefault()
        setSavedPos(null)
        writeSavedPos(null)
      }

      const onHandleKeyDown = event => {
        if (event.isComposing || event.keyCode === 229) return
        if (event.key === 'Escape') {
          if (typeof isBehindModal === 'function' && isBehindModal(rootRef.current)) return
          if (showAll) {
            event.preventDefault()
            setShowAll(false)
          } else if (!collapsed) {
            event.preventDefault()
            setCollapsed(true)
          }
          return
        }
        if (narrow) return
        const deltas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key]
        if (!deltas) return
        const node = rootRef.current
        if (!node) return
        event.preventDefault()
        const step = event.shiftKey ? 20 : 5
        const rect = node.getBoundingClientRect()
        const next = clampFromLeftTop(rect.left + deltas[0] * step, rect.top + deltas[1] * step, rect.width, rect.height, layout.safeRight)
        setSavedPos(next)
        writeSavedPos(next)
      }

      const runAction = async (key, payload) => {
        setBusyId(key)
        try { await onAction(payload) } finally { setBusyId('') }
      }

      const onPrimaryJump = async item => {
        const act = primaryActionOf(item)
        const ref = act.ref
        if (act.kind === 'session' && ref?.sessionId) {
          ctx?.get?.('uiWorkspace')?.openSession?.(ref.sessionId)
        } else if (act.kind === 'artifact') {
          if (!navigateTargetPanel?.('artifacts', { artifactId: ref.id, sessionId: ref.sessionId })) return
          if (narrow) setReviewCollapsed(true)
        } else if (act.kind === 'task') {
          navigateTargetPanel?.('task-board', {
            ...(ref?.id ? { taskId: ref.id } : {}),
            ...(ref?.identifier ? { identifier: ref.identifier } : {}),
            ...(ref?.projectId ? { projectId: ref.projectId } : {}),
          })
        } else if (act.kind === 'terminal' && (ref?.address || ref?.terminalAddress || ref?.id)) {
          navigateTargetPanel?.('herdr', { peek: ref.address || ref.terminalAddress || ref.id })
        } else {
          openPanel?.({ tab: 'activity' }, true)
        }
        await runAction(item.id, { action: 'view_session', noticeId: item.id })
      }

      const wrapTip = (label, node) => (Tooltip ? h(Tooltip, { label, portal: true }, node) : node)

      const box = narrow
        ? { anchorY: 'top', style: reviewOnly && collapsed ? { top: 'calc(env(safe-area-inset-top, 0px) + 6px)' } : undefined }
        : resolveBoxStyle(savedPos, boxSize, layout.safeRight, layout.defaultBottom)

      const maxCards = narrow ? MAX_VISIBLE_NARROW : MAX_VISIBLE_DESKTOP
      const displayed = showAll ? notices : notices.slice(0, maxCards)
      const hiddenCount = Math.max(0, notices.length - displayed.length)
      const hasCritical = notices.some(item => item.severity === 'critical')
      const chevronUp = box.anchorY === 'top' ? !collapsed : collapsed

      const renderDot = severity => (StateDot
        ? h(StateDot, { state: dotStateOf(severity), edge: 10, className: 'er-dock-dot' })
        : h('span', { className: `er-dock-dot-fb is-${dotStateOf(severity)}` }))

      const renderMeta = (item, primary) => {
        const parts = []
        if (item.count > 1) parts.push(`×${item.count}`)
        if (item.barkStatus === 'accepted' || item.barkMirrored) parts.push(tr('barkSent'))
        else if (item.barkStatus === 'pending' && typeof item.barkEtaAt === 'number') {
          parts.push(tr('barkPending', { s: Math.max(1, Math.ceil((item.barkEtaAt - nowMs) / 1000)) }))
        } else if (item.barkStatus === 'failed') parts.push(tr('barkFailed'))
        else if (item.deliveryPolicy === 'dsh_only') parts.push(tr('barkDshOnly'))
        parts.push(tr(primary.key))
        const tone = item.barkStatus === 'failed'
          ? ' is-err'
          : item.barkStatus === 'pending'
            ? ' is-warn'
            : ''
        return h('span', { className: `er-dock-meta${tone}` }, parts.join(' · '))
      }

      const headerBar = h('div', {
        className: 'er-dock-bar',
        tabIndex: narrow ? undefined : 0,
        title: narrow ? undefined : tr('dragTip'),
        onPointerDown: onHandlePointerDown,
        onPointerMove: onHandlePointerMove,
        onPointerUp: endHandleDrag,
        onPointerCancel: endHandleDrag,
        onLostPointerCapture: endHandleDrag,
        onDoubleClick: onHandleDoubleClick,
        onKeyDown: onHandleKeyDown,
      },
      h('div', { className: 'er-dock-bar-l' },
        !narrow ? h('span', { className: 'er-dock-grip' }, h(IconGrip)) : null,
        renderDot(hasCritical ? 'critical' : 'warning'),
        h('span', { className: 'er-dock-title' }, tr('dockName')),
        h('span', { className: 'er-dock-num' }, String(notices.length)),
        mode === 'freeze'
          ? h('span', { className: 'er-dock-mode is-err' }, tr('modeFreeze'))
          : mode === 'quiet'
            ? h('span', { className: 'er-dock-mode is-warn' }, tr('modeQuiet'))
            : quietHoursActive
              ? h('span', { className: 'er-dock-mode' }, tr('quietHours'))
              : null),
      h('div', { className: 'er-dock-bar-r' },
        notices.length > 1 && !collapsed
          ? h('button', {
              type: 'button',
              className: 'er-dock-bar-btn',
              'data-dock-action': 'ack-all',
              disabled: busyId === '__all__',
              onClick: () => void runAction('__all__', { action: 'ack_all' }),
            }, tr('ackAll'))
          : null,
        wrapTip(collapsed ? tr('expand') : tr('collapse'),
          h('button', {
            type: 'button',
            className: 'er-dock-icon-btn',
            'data-dock-action': 'collapse',
            'aria-label': collapsed ? tr('expand') : tr('collapse'),
            'aria-expanded': !collapsed,
            onClick: () => setCollapsed(v => !v),
          }, chevronUp
            ? (IconChevronUpOutlineRegular ? h(IconChevronUpOutlineRegular, { size: 14 }) : '▲')
            : (IconChevronDownOutlineRegular ? h(IconChevronDownOutlineRegular, { size: 14 }) : '▼')))))

      const listBody = !collapsed ? h('div', { className: 'er-dock-list' },
        displayed.map(item => {
          const primary = primaryActionOf(item)
          const busy = busyId === item.id || busyId === '__all__'
          const hasSummary = Boolean(item.summary && item.summary !== item.title)
          return h('div', {
            key: item.id,
            className: 'er-dock-row',
          },
          h('button', {
            type: 'button',
            className: 'er-dock-row-main',
            disabled: busy,
            onClick: () => void onPrimaryJump(item),
          },
          h('div', { className: 'er-dock-row-top' },
            renderDot(item.severity),
            h('span', { className: 'er-dock-row-title', title: item.title }, item.title),
            IconRightUpOutlineRegular ? h(IconRightUpOutlineRegular, { size: 12, className: 'er-dock-row-jump' }) : null),
          hasSummary ? h('div', { className: 'er-dock-row-body' }, item.summary) : null,
          h('div', { className: 'er-dock-row-sub' }, renderMeta(item, primary))),
          h('div', { className: 'er-dock-row-acts' },
            wrapTip(tr('ack'),
              h('button', {
                type: 'button',
                className: 'er-dock-icon-btn',
                'aria-label': tr('ack'),
                disabled: busy,
                onClick: () => void runAction(item.id, { action: 'ack', noticeId: item.id }),
              }, IconCheckOutlineRegular ? h(IconCheckOutlineRegular, { size: 14 }) : '✓')),
            wrapTip(tr('snooze'),
              h('button', {
                type: 'button',
                className: 'er-dock-icon-btn',
                'aria-label': tr('snooze'),
                disabled: busy,
                onClick: () => void runAction(item.id, { action: 'snooze', noticeId: item.id, ttlMinutes: 60 }),
              }, IconAlarmClockOutlineRegular ? h(IconAlarmClockOutlineRegular, { size: 14 }) : '⏰'))))
        }),
        hiddenCount > 0 || (showAll && notices.length > maxCards)
          ? h('button', {
              type: 'button',
              className: 'er-dock-more',
              onClick: () => setShowAll(v => !v),
            }, showAll ? tr('less') : tr('more', { n: hiddenCount }))
          : null) : null

      const surfaceContent = [headerBar, listBody]
      const surfaceNode = MenuSurface
        ? h(MenuSurface, {
            compact: collapsed,
            className: `er-dock-surface${collapsed ? ' is-compact' : ''}`,
          }, ...surfaceContent)
        : h('div', {
            className: `er-dock-surface is-fallback${collapsed ? ' is-compact' : ''}`,
          }, ...surfaceContent)

      return h('aside', {
        ref: rootRef,
        className: 'er-dock',
        'data-narrow': narrow ? 'true' : undefined,
        'data-grow': box.anchorY === 'top' ? 'down' : 'up',
        'data-dragging': dragging ? 'true' : undefined,
        'data-collapsed': collapsed ? 'true' : undefined,
        style: box.style,
        role: 'region',
        'aria-label': tr('dockAria', { n: notices.length }),
      }, surfaceNode)
    }

    function registerHighlights(reg, { navigateTargetPanel, openPanel }) {
      if (!reg || typeof reg.register !== 'function') return () => {}
      const settled = b => Boolean(b && 'kind' in b && !b.isError)
      const readArgs = b => {
        const raw = b?.call?.argsRaw ?? b?.argsRaw
        if (typeof raw === 'string' && raw.trim()) {
          try { const o = JSON.parse(raw); if (o && typeof o === 'object' && !Array.isArray(o)) return o } catch {}
        }
        return {}
      }
      const readPayload = b => {
        const txt = Array.isArray(b?.content)
          ? b.content.filter(c => c?.type === 'text' && typeof c.text === 'string').map(c => c.text).join('\n')
          : ''
        if (!txt.trim().startsWith('{')) return null
        try { const o = JSON.parse(txt); return o && typeof o === 'object' && !Array.isArray(o) ? o : null } catch { return null }
      }
      const str = v => (typeof v === 'string' ? v.trim() : '')
      const ACT_OPS = {
        dispatch_task: [1, 'accent', 'agent', '派发任务', 'Dispatch task', 'task-board'],
        run_routine: [1, 'accent', 'schedule', '执行例行', 'Run routine', 'task-board'],
        set_router_mode: [1, 'accent', 'shield', '切换模式', 'Router mode', 'event-router'],
        steer_worker: [2, 'neutral', 'agent', '干预执行', 'Steer worker', 'event-router'],
        enqueue_desk_event: [2, 'neutral', 'message', '投递幕僚', 'Desk event', 'chief-of-staff'],
        emit_notice: [2, 'neutral', 'bell', '发出通知', 'Emit notice', 'event-router'],
        snooze_rule: [2, 'neutral', 'bell', '静默规则', 'Snooze rule', 'event-router'],
        create_task: [2, 'neutral', 'board', '新建任务', 'Create task', 'task-board'],
        append_note: [2, 'neutral', 'board', '记录备注', 'Append note', 'task-board'],
        ack_alert: [2, 'neutral', 'bell', '确认告警', 'Ack alert', 'event-router'],
      }
      const offs = [
        reg.register('dsh_propose', ({ block, locale }) => {
          if (!settled(block)) return null
          const args = readArgs(block)
          const payload = readPayload(block)
          if (!payload?.ok || !payload.artifactId) return null
          const { artifactId, sessionId } = payload
          const title = str(args.title) || str(payload?.title)
          const zh = locale === 'zh'
          return {
            id: `er:propose:${block.callId}`,
            dedupeKey: `artifact:${artifactId}`,
            priority: 1,
            tone: 'accent',
            icon: 'board',
            label: title ? `${zh ? '作品送审' : 'Review request'} · ${title}` : (zh ? '作品送审' : 'Review request'),
            detail: [artifactId, str(args.recommendedOption)].filter(Boolean).join(' · ') || undefined,
            callId: block.callId,
            onActivate: () => navigateTargetPanel('artifacts', { artifactId, sessionId }),
          }
        }),
        reg.register('dsh_notify', ({ block, locale }) => {
          if (!settled(block)) return null
          const args = readArgs(block)
          const payload = readPayload(block)
          const { artifactId, sessionId } = payload?.result ?? {}
          const sev = (str(args.severity) || str(payload?.severity)).toLowerCase()
          const delivery = (str(args.delivery) || str(payload?.delivery)).toLowerCase()
          const urgent = sev === 'critical' || delivery.includes('bark') || delivery === 'both'
          const title = str(args.title) || str(payload?.title)
          const zh = locale === 'zh'
          const prefix = urgent ? (zh ? '强提醒' : 'Alert') : (zh ? '提醒' : 'Notice')
          return {
            id: `er:notify:${block.callId}`,
            dedupeKey: urgent ? 'er:notify:critical' : 'er:notify',
            priority: urgent ? 1 : 2,
            tone: urgent ? 'accent' : 'neutral',
            icon: 'bell',
            label: title ? `${prefix} · ${title}` : prefix,
            detail: str(args.summary) || undefined,
            callId: block.callId,
            onActivate: () => (artifactId ? navigateTargetPanel('artifacts', { artifactId, sessionId }) : openPanel({ tab: 'activity' })),
          }
        }),
        reg.register('dsh_act', ({ block, locale }) => {
          if (!settled(block)) return null
          const args = readArgs(block)
          const payload = readPayload(block)
          const op = str(typeof block.args?.text === 'function' ? block.args.text('op') : args.op)
          const target = str(args.target) || str(args.params?.taskId) || str(args.params?.mode) || str(args.params?.deskId)
          const artifactId = payload?.artifactId ?? payload?.result?.artifactId
          const zh = locale === 'zh'
          if (payload?.level === 'L3') {
            return {
              id: `er:act:${block.callId}`,
              dedupeKey: artifactId ? `artifact:${artifactId}` : `er:act:l3:${op || block.callId}`,
              priority: 0,
              tone: 'warning',
              icon: 'shield',
              label: op ? `${zh ? '待批' : 'Approval'} · ${op}` : (zh ? '操作待审批' : 'Approval required'),
              detail: [artifactId, target].filter(Boolean).join(' · ') || undefined,
              callId: block.callId,
              onActivate: () => (artifactId ? navigateTargetPanel('artifacts', { artifactId, sessionId: payload.sessionId }) : openPanel({ tab: 'activity' })),
            }
          }
          const spec = ACT_OPS[op]
          if (!spec) return null
          const [priority, tone, icon, zhLabel, enLabel, panelId] = spec
          const verb = zh ? zhLabel : enLabel
          return {
            id: `er:act:${block.callId}`,
            dedupeKey: `er:act:${op}`,
            priority,
            tone,
            icon,
            label: target ? `${verb} · ${target}` : verb,
            detail: [op, target].filter(Boolean).join(' · ') || undefined,
            callId: block.callId,
            onActivate: () => {
              if (op === 'emit_notice' && artifactId) navigateTargetPanel('artifacts', { artifactId, sessionId: payload.result?.sessionId })
              else if (panelId === 'task-board') navigateTargetPanel('task-board', target ? { taskId: target } : null)
              else if (panelId === 'chief-of-staff') navigateTargetPanel('chief-of-staff', target ? { deskId: target } : null)
              else openPanel({ tab: 'activity' })
            },
          }
        }),
      ]
      return () => {
        while (offs.length) offs.pop()?.()
      }
    }

    return { NoticeDock, registerHighlights }
  },
  meta: () => ({
    stylesheets: {
      'event-router-notice': {
        text: () => `.er-dock{position:fixed;z-index:75;width:min(312px,calc(100vw - 24px));pointer-events:none;font-family:inherit;color:var(--dsw-alias-label-primary);transition:right .16s cubic-bezier(.4,0,.2,1),bottom .16s cubic-bezier(.4,0,.2,1),opacity .16s ease}.er-dock[data-collapsed="true"]{width:max-content;max-width:min(280px,calc(100vw - 24px))}.er-dock[data-dragging="true"]{transition:none}.er-dock[data-narrow="true"]{top:max(56px,calc(env(safe-area-inset-top,0px) + 48px));left:50%;right:auto;bottom:auto;transform:translateX(-50%);width:min(360px,calc(100vw - 24px));transition:opacity .16s ease}.er-dock[data-narrow="true"][data-collapsed="true"]{width:max-content}body:has([role="dialog"][aria-modal="true"]) .er-dock{opacity:0;visibility:hidden;pointer-events:none}.er-dock-surface{pointer-events:auto;box-sizing:border-box;padding:4px;border:0;border-radius:var(--dsw-radius-lg,14px);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2);display:flex;flex-direction:column}.er-dock-surface.is-compact{border-radius:var(--dsw-radius-md,10px);padding:2px 4px}.er-dock-surface.is-fallback{background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter);-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter)}.er-dock-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:28px;padding:2px 4px 2px 6px;border-radius:var(--dsw-radius-sm,8px);touch-action:none;user-select:none;cursor:grab}.er-dock[data-narrow="true"] .er-dock-bar{cursor:default;touch-action:auto}.er-dock[data-dragging="true"] .er-dock-bar{cursor:grabbing}.er-dock-bar:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}.er-dock-bar-l,.er-dock-bar-r{display:flex;align-items:center;gap:5px;min-width:0}.er-dock-bar-r{flex:none}.er-dock-grip{display:inline-flex;color:var(--dsw-alias-label-tertiary);opacity:.55;flex:none}.er-dock-title{min-width:0;font-size:12px;font-weight:500;line-height:18px;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.er-dock-num{font-size:12px;font-weight:500;line-height:18px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;flex:none}.er-dock-mode{flex:none;padding:0 5px;border-radius:var(--dsw-radius-xs,6px);font-size:10px;font-weight:500;line-height:16px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary)}.er-dock-mode.is-warn{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}.er-dock-mode.is-err{color:var(--dsw-alias-state-error-primary)}.er-dock-bar-btn,.er-dock-icon-btn,.er-dock-more{font:inherit;border:0;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;border-radius:var(--dsw-radius-sm,8px);transition:background-color .12s,color .12s,opacity .12s}.er-dock-bar-btn{padding:2px 6px;font-size:11px;line-height:18px;color:var(--dsw-alias-label-tertiary)}.er-dock-icon-btn{display:grid;place-items:center;width:24px;height:24px;padding:0;flex:none}.er-dock-bar-btn:focus-visible,.er-dock-icon-btn:focus-visible,.er-dock-more:focus-visible,.er-dock-row-main:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-1px}.er-dock-dot{flex:none}.er-dock-dot-fb{width:6px;height:6px;margin:2px;border-radius:50%;corner-shape:round;flex:none;background:var(--dsw-alias-state-idle-primary)}.er-dock-dot-fb.is-error{background:var(--dsw-alias-state-error-primary)}.er-dock-dot-fb.is-warning{background:var(--dsw-alias-state-warn-primary)}.er-dock-list{display:flex;flex-direction:column;gap:1px;margin-top:3px;padding-top:3px;border-top:.5px solid var(--dsw-alias-border-l1);max-height:var(--er-dock-list-max,calc(100dvh - 140px));overflow-y:auto;overscroll-behavior:contain}.er-dock-row{display:flex;align-items:flex-start;gap:2px;border-radius:var(--dsw-radius-sm,8px);transition:background-color .12s}.er-dock-row-main{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:2px;padding:6px 4px 6px 6px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}.er-dock-row-top{display:flex;align-items:center;gap:6px;min-width:0}.er-dock-row-title{flex:1 1 auto;min-width:0;font-size:13px;font-weight:500;line-height:18px;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.er-dock-row-jump{flex:none;color:var(--dsw-alias-label-tertiary);opacity:.4;transition:opacity .12s,color .12s}.er-dock-row-body{min-width:0;padding-left:16px;font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}.er-dock-row-sub{padding-left:16px;display:flex;align-items:center;gap:4px;min-width:0}.er-dock-meta{min-width:0;font-size:11px;line-height:15px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}.er-dock-meta.is-warn{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}.er-dock-meta.is-err{color:var(--dsw-alias-state-error-primary)}.er-dock-row-acts{flex:none;display:flex;align-items:center;gap:1px;padding:3px 2px 0 0;opacity:.62;transition:opacity .12s}.er-dock-row:focus-within .er-dock-row-acts{opacity:1}.er-dock-more{margin-top:2px;padding:5px 8px;font-size:12px;line-height:18px;text-align:center;color:var(--dsw-alias-label-secondary)}@media(hover:hover){.er-dock-bar-btn:hover,.er-dock-icon-btn:hover,.er-dock-more:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.er-dock-row:hover{background:var(--dsw-alias-interactive-bg-hover)}.er-dock-row:hover .er-dock-row-acts,.er-dock-row:hover .er-dock-row-jump{opacity:1}.er-dock-row:hover .er-dock-row-jump{color:var(--dsw-alias-label-secondary)}}@media(max-width:600px){.er-dock-surface.is-fallback{backdrop-filter:none;-webkit-backdrop-filter:none;background:var(--dsw-alias-bg-layer-2)}}@media(pointer:coarse){.er-dock-row-acts{opacity:1}.er-dock-bar-btn,.er-dock-icon-btn,.er-dock-more{min-height:44px;min-width:44px}}`,
      },
    },
  }),
})
