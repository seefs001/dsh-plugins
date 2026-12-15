window.__ModuleLoader__.load({
  id: 'dsh-event-router',
  chunk: 'client.notice.js',
  factory(require) {
    const React = require('react')
    const { Button, isBehindModal } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement

    const POS_KEY = 'dsh-event-router:notice-dock:pos.v1'
    const MIN_EDGE = 12
    const MIN_TOP = 56
    const DEFAULT_WIDTH = 340
    const MAX_VISIBLE_DESKTOP = 3
    const MAX_VISIBLE_NARROW = 1

    const COPY = {
      en: {
        dockTitle: 'Attention ({n})',
        dragTip: 'Drag to move, double-click to reset',
        collapse: 'Collapse notices',
        expand: 'Expand notices',
        ackAll: 'Clear all',
        more: '+{n} more',
        less: 'Collapse',
        ack: 'Dismiss',
        snooze: 'Snooze 1h',
        openSession: 'Open session',
        openMemorial: 'Open memorial',
        openTask: 'Open task',
        openHerdr: 'Open terminal',
        openRouter: 'Open router',
        barkSent: 'Sent to phone',
        barkPending: 'Phone in {s}s',
        barkDshOnly: 'DSH only',
        barkFailed: 'Phone failed',
        modeQuiet: 'Quiet',
        modeFreeze: 'Paused',
        quietHours: 'Quiet hours',
      },
      zh: {
        dockTitle: '待处理 ({n})',
        dragTip: '拖动移动，双击复位',
        collapse: '收起消息窗',
        expand: '展开消息窗',
        ackAll: '全部已读',
        more: '+{n} 条待看',
        less: '收起',
        ack: '知道了',
        snooze: '稍后 1h',
        openSession: '看原会话',
        openMemorial: '打开奏折',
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
        width: 12,
        height: 12,
        viewBox: '0 0 12 12',
        fill: 'currentColor',
        'aria-hidden': true,
      },
      h('circle', { cx: 3.5, cy: 3, r: 1 }),
      h('circle', { cx: 8.5, cy: 3, r: 1 }),
      h('circle', { cx: 3.5, cy: 6, r: 1 }),
      h('circle', { cx: 8.5, cy: 6, r: 1 }),
      h('circle', { cx: 3.5, cy: 9, r: 1 }),
      h('circle', { cx: 8.5, cy: 9, r: 1 }))
    }

    function IconChevron({ up }) {
      return h('svg', {
        width: 12,
        height: 12,
        viewBox: '0 0 12 12',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.3,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      }, h('path', { d: up ? 'M2.5 7.5 6 4l3.5 3.5' : 'M2.5 4.5 6 8l3.5-3.5' }))
    }

    function readSavedPos() {
      try {
        const raw = localStorage.getItem(POS_KEY)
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
        if (!pos) localStorage.removeItem(POS_KEY)
        else localStorage.setItem(POS_KEY, JSON.stringify(pos))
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
        claimRight(rightCol.querySelector?.('[data-sidebar-right-open][data-sidebar-right-panel="push"]'))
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
        const composer = frame.querySelector?.('[data-composer-card]')
        if (composer) avoidBottomEl(composer, 260)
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
            '--er-dock-list-max': `calc(100dvh - ${bottom + 108}px)`,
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
            : `calc(100dvh - ${y + 108}px)`,
        },
      }
    }

    function primaryActionOf(item) {
      const ref = item.entityRef ?? {}
      if (ref.kind === 'memorial' && (ref.memorialId || ref.id)) {
        return { key: 'openMemorial', kind: 'memorial', ref: { ...ref, id: ref.memorialId || ref.id } }
      }
      if (ref.kind === 'task' && (ref.taskId || ref.id || ref.identifier)) {
        return { key: 'openTask', kind: 'task', ref: { ...ref, id: ref.taskId || ref.id } }
      }
      if (ref.kind === 'terminal' && (ref.terminalAddress || ref.id)) {
        return { key: 'openHerdr', kind: 'terminal', ref: { ...ref, address: ref.terminalAddress || ref.id } }
      }
      if (ref.memorialId) {
        return { key: 'openMemorial', kind: 'memorial', ref: { ...ref, id: ref.memorialId } }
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
      const [collapsed, setCollapsed] = React.useState(false)
      const [showAll, setShowAll] = React.useState(false)
      const [busyId, setBusyId] = React.useState('')
      const [layout, setLayout] = React.useState({ safeRight: 20, defaultBottom: 20 })
      const [boxSize, setBoxSize] = React.useState({ width: DEFAULT_WIDTH, height: 140 })
      const [narrow, setNarrow] = React.useState(() => typeof window !== 'undefined' && window.matchMedia?.('(max-width:600px)').matches === true)
      const [nowMs, setNowMs] = React.useState(() => Date.now())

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
        } else if (act.kind === 'memorial' && (ref?.memorialId || ref?.id)) {
          const memId = ref.memorialId || ref.id
          navigateTargetPanel?.('memorial', { memorialId: memId, id: memId })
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

      const box = narrow
        ? { anchorY: 'top', style: undefined }
        : resolveBoxStyle(savedPos, boxSize, layout.safeRight, layout.defaultBottom)

      const maxCards = narrow ? MAX_VISIBLE_NARROW : MAX_VISIBLE_DESKTOP
      const displayed = showAll ? notices : notices.slice(0, maxCards)
      const hiddenCount = Math.max(0, notices.length - displayed.length)
      const hasCritical = notices.some(item => item.severity === 'critical')

      const renderBarkBadge = item => {
        if (item.barkStatus === 'accepted' || item.barkMirrored) {
          return h('span', { className: 'er-dock-badge is-bark' }, tr('barkSent'))
        }
        if (item.barkStatus === 'pending' && typeof item.barkEtaAt === 'number') {
          const leftSec = Math.max(1, Math.ceil((item.barkEtaAt - nowMs) / 1000))
          return h('span', { className: 'er-dock-badge is-pending' }, tr('barkPending', { s: leftSec }))
        }
        if (item.barkStatus === 'failed') {
          return h('span', { className: 'er-dock-badge is-err' }, tr('barkFailed'))
        }
        if (item.deliveryPolicy === 'dsh_only') {
          return h('span', { className: 'er-dock-badge' }, tr('barkDshOnly'))
        }
        return null
      }

      return h('aside', {
        ref: rootRef,
        className: 'er-dock',
        'data-narrow': narrow ? 'true' : undefined,
        'data-grow': box.anchorY === 'top' ? 'down' : 'up',
        'data-dragging': dragging ? 'true' : undefined,
        'data-collapsed': collapsed ? 'true' : undefined,
        style: box.style,
        role: 'region',
        'aria-label': tr('dockTitle', { n: notices.length }),
      },
      h('div', {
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
        h('span', { className: `er-dock-dot${hasCritical ? ' is-crit' : ' is-warn'}` }),
        h('span', { className: 'er-dock-title' }, tr('dockTitle', { n: notices.length })),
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
        h('button', {
          type: 'button',
          className: 'er-dock-bar-icon',
          'data-dock-action': 'collapse',
          title: collapsed ? tr('expand') : tr('collapse'),
          'aria-label': collapsed ? tr('expand') : tr('collapse'),
          'aria-expanded': !collapsed,
          onClick: () => setCollapsed(v => !v),
        }, h(IconChevron, { up: box.anchorY === 'top' ? !collapsed : collapsed })))),

      !collapsed ? h('div', { className: 'er-dock-list' },
        displayed.map(item => {
          const primary = primaryActionOf(item)
          const busy = busyId === item.id || busyId === '__all__'
          return h('article', {
            key: item.id,
            className: `er-dock-card is-${item.severity}`,
          },
          h('div', { className: 'er-dock-card-head' },
            h('span', { className: `er-dock-dot is-${item.severity === 'critical' ? 'crit' : item.severity === 'warning' ? 'warn' : 'info'}` }),
            h('span', { className: 'er-dock-card-title', title: item.title }, item.title),
            item.count > 1 ? h('span', { className: 'er-dock-count' }, `×${item.count}`) : null,
            renderBarkBadge(item)),
          item.summary && item.summary !== item.title
            ? h('p', { className: 'er-dock-card-body', title: item.summary }, item.summary)
            : null,
          h('div', { className: 'er-dock-card-acts' },
            h(Button, {
              variant: 'outline',
              size: 'sm',
              className: 'er-dock-btn-main',
              disabled: busy,
              onClick: () => void onPrimaryJump(item),
            }, tr(primary.key)),
            h('button', {
              type: 'button',
              className: 'er-dock-act-link',
              disabled: busy,
              onClick: () => void runAction(item.id, { action: 'ack', noticeId: item.id }),
            }, tr('ack')),
            h('button', {
              type: 'button',
              className: 'er-dock-act-link',
              disabled: busy,
              onClick: () => void runAction(item.id, { action: 'snooze', noticeId: item.id, ttlMinutes: 60 }),
            }, tr('snooze'))))
        }),
        hiddenCount > 0 || (showAll && notices.length > maxCards)
          ? h('button', {
              type: 'button',
              className: 'er-dock-more',
              onClick: () => setShowAll(v => !v),
            }, showAll ? tr('less') : tr('more', { n: hiddenCount }))
          : null) : null)
    }

    return { NoticeDock }
  },
  meta: () => ({
    stylesheets: {
      'event-router-notice': {
        text: () => `.er-dock{position:fixed;z-index:45;width:min(340px,calc(100vw - 24px));pointer-events:none;display:flex;flex-direction:column;gap:6px;font-family:inherit;color:var(--dsw-alias-label-primary);transition:right .16s cubic-bezier(.4,0,.2,1),bottom .16s cubic-bezier(.4,0,.2,1),opacity .18s ease}.er-dock[data-dragging="true"]{transition:none}.er-dock[data-narrow="true"]{top:max(56px,calc(env(safe-area-inset-top,0px) + 48px));left:50%;right:auto;bottom:auto;transform:translateX(-50%);width:min(360px,calc(100vw - 24px));transition:opacity .18s ease}body:has([role="dialog"][aria-modal="true"]) .er-dock{opacity:0;visibility:hidden;pointer-events:none}.er-dock-bar{pointer-events:auto;display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg,14px);background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-elevation-prominent);touch-action:none;user-select:none;cursor:grab}.er-dock[data-narrow="true"] .er-dock-bar{cursor:default;touch-action:auto}.er-dock[data-dragging="true"] .er-dock-bar{cursor:grabbing}.er-dock-bar:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}.er-dock-bar-l,.er-dock-bar-r{display:flex;align-items:center;gap:6px;min-width:0}.er-dock-bar-r{flex:none}.er-dock-grip{display:inline-flex;color:var(--dsw-alias-label-tertiary);flex:none}.er-dock-title{font-size:12px;font-weight:600;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}.er-dock-mode{flex:none;padding:1px 6px;border-radius:999px;font-size:10px;font-weight:500;line-height:15px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary)}.er-dock-mode.is-warn{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 16%,transparent);color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}.er-dock-mode.is-err{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 16%,transparent);color:var(--dsw-alias-state-error-primary)}.er-dock-bar-btn,.er-dock-bar-icon,.er-dock-act-link,.er-dock-more{font:inherit;border:0;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;border-radius:var(--dsw-radius-sm,8px);transition:background-color .14s,color .14s}.er-dock-bar-btn{padding:2px 7px;font-size:11px;line-height:18px}.er-dock-bar-icon{display:grid;place-items:center;width:22px;height:22px;padding:0}.er-dock-bar-btn:focus-visible,.er-dock-bar-icon:focus-visible,.er-dock-act-link:focus-visible,.er-dock-more:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}@media(hover:hover){.er-dock-bar-btn:hover,.er-dock-bar-icon:hover,.er-dock-act-link:hover,.er-dock-more:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}.er-dock-dot{width:7px;height:7px;border-radius:999px;flex:none;background:var(--dsw-alias-state-business-primary)}.er-dock-dot.is-crit{background:var(--dsw-alias-state-error-primary)}.er-dock-dot.is-warn{background:var(--dsw-alias-state-warn-primary)}.er-dock-list{pointer-events:auto;display:flex;flex-direction:column;gap:6px;max-height:var(--er-dock-list-max,calc(100dvh - 140px));overflow-y:auto;overscroll-behavior:contain;margin:-4px;padding:5px}.er-dock-card{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg,14px);background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-elevation-prominent)}.er-dock-card.is-critical{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 42%,var(--dsw-alias-border-l2))}.er-dock-card.is-warning{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 34%,var(--dsw-alias-border-l2))}.er-dock-card-head{display:flex;align-items:center;gap:6px;min-width:0}.er-dock-card-title{flex:1 1 auto;min-width:0;font-size:13px;font-weight:600;line-height:18px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.er-dock-count{flex:none;padding:0 5px;border-radius:999px;font-size:10px;font-weight:600;line-height:16px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}.er-dock-badge{flex:none;padding:0 6px;border-radius:999px;font-size:10px;font-weight:500;line-height:16px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-variant-numeric:tabular-nums}.er-dock-badge.is-bark{background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 14%,transparent);color:var(--dsw-alias-state-success-primary)}.er-dock-badge.is-pending{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 14%,transparent);color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}.er-dock-badge.is-err{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 14%,transparent);color:var(--dsw-alias-state-error-primary)}.er-dock-card-body{margin:0;font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}.er-dock-card-acts{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-top:2px}.er-dock-btn-main.er-dock-btn-main{height:26px;padding:0 10px;font-size:12px}.er-dock-act-link{padding:4px 8px;font-size:12px;line-height:18px}.er-dock-more{align-self:stretch;padding:6px 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-shadow-lv1);font-size:12px;font-weight:500;text-align:center}@media(pointer:coarse){.er-dock-bar-btn,.er-dock-bar-icon,.er-dock-act-link,.er-dock-more,.er-dock-btn-main.er-dock-btn-main{min-height:44px;min-width:44px}}`,
      },
    },
  }),
})
