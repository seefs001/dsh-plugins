window.__ModuleLoader__.load({
  id: 'dsh-subagent-peek',
  factory(require) {
    const React = require('react')
    const {
      Menu, Modal, Tooltip, IconPanelLeftOutlineRegular, IconCloseOutlineRegular, IconSearchOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'subagent-peek'
    const SUBAGENT_CHAT_PREFIX = 'dsh-resource://subagentchat/session/'
    const ATTENTION_KINDS = new Set(['approval', 'plan-review', 'question'])
    const NARROW_MEDIA = '(max-width: 600px)'
    const SEARCH_THRESHOLD = 8
    const DESKTOP_FILTER_THRESHOLD = 6

    const COPY = {
      en: {
        pillTitle: 'Subagents ({count})',
        pillRunning: '{n} working',
        pillAttention: '{n} need you',
        pillFailed: '{n} failed',
        menuHeader: 'Subagents',
        working: 'Working',
        approval: 'Approval',
        'plan-review': 'Plan',
        question: 'Input',
        failed: 'Failed',
        done: 'Done',
        external: 'External',
        openAside: 'Open in right sidebar',
        noEntries: 'No subagents.',
        close: 'Close',
        filterAll: 'All',
        filterAttention: 'Need you',
        filterRunning: 'Working',
        filterFailed: 'Failed',
        filterUnseen: 'Unread',
        searchPlaceholder: 'Filter subagents',
        clearSearch: 'Clear search',
        noMatches: 'No matching subagents.',
        resetFilters: 'Reset',
      },
      zh: {
        pillTitle: '子代理 ({count})',
        pillRunning: '{n} 个运行中',
        pillAttention: '{n} 个需要你',
        pillFailed: '{n} 个失败',
        menuHeader: '子代理树',
        working: '运行中',
        approval: '等待审批',
        'plan-review': '审阅计划',
        question: '等待回答',
        failed: '失败',
        done: '已完成',
        external: '外部任务',
        openAside: '在右侧栏打开',
        noEntries: '暂无子代理。',
        close: '关闭',
        filterAll: '全部',
        filterAttention: '待处理',
        filterRunning: '运行中',
        filterFailed: '失败',
        filterUnseen: '未查看',
        searchPlaceholder: '筛选子代理',
        clearSearch: '清除筛选',
        noMatches: '没有匹配的子代理。',
        resetFilters: '重置筛选',
      },
    }

    const IconTree = ({ size = 13 }) => h('svg', {
      width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
      strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
    },
    h('circle', { key: 1, cx: 6, cy: 6, r: 2.5 }),
    h('circle', { key: 2, cx: 18, cy: 10, r: 2.5 }),
    h('circle', { key: 3, cx: 18, cy: 18, r: 2.5 }),
    h('path', { key: 4, d: 'M8.5 6h3a2 2 0 0 1 2 2v8a2 2 0 0 0 2 2M13.5 10h2' }))

    function formatElapsed(ms) {
      const sec = Math.max(0, Math.floor(ms / 1000))
      if (sec < 60) return `${sec}s`
      const min = Math.floor(sec / 60)
      if (min < 60) return `${min}m ${String(sec % 60).padStart(2, '0')}s`
      const hr = Math.floor(min / 60)
      return `${hr}h ${String(min % 60).padStart(2, '0')}m`
    }

    function formatAge(at, now) {
      if (!at) return ''
      const diff = Math.max(0, now - at)
      const min = Math.floor(diff / 60_000)
      if (min < 1) return '<1m'
      if (min < 60) return `${min}m`
      const hr = Math.floor(min / 60)
      if (hr < 24) return `${hr}h`
      return `${Math.floor(hr / 24)}d`
    }

    function rowPriority(row) {
      if (row.attention) return 0
      if (row.running) return 1
      if (row.failed) return 2
      if (row.unseenDone) return 3
      return 4
    }

    function orderSubtreesByPriority(rows) {
      if (rows.length <= 1) return rows
      const groups = []
      let current = null
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i]
        const prio = rowPriority(row)
        if (!current || row.depth === 0) {
          current = { index: groups.length, prio, items: [row] }
          groups.push(current)
        } else {
          if (prio < current.prio) current.prio = prio
          current.items.push(row)
        }
      }
      if (groups.length <= 1) return rows
      groups.sort((a, b) => a.prio - b.prio || a.index - b.index)
      const ordered = []
      for (const group of groups) {
        for (const item of group.items) ordered.push(item)
      }
      return ordered
    }

    function matchesFilter(row, filter) {
      if (filter === 'attention') return Boolean(row.attention)
      if (filter === 'running') return row.running
      if (filter === 'failed') return row.failed
      if (filter === 'unseen') return row.unseenDone
      return true
    }

    function selectVisibleRows(rows, filter, query) {
      const ordered = orderSubtreesByPriority(rows)
      const needle = typeof query === 'string' ? query.trim().toLowerCase() : ''
      if (filter === 'all' && !needle) return ordered
      const filtered = []
      for (const row of ordered) {
        if (!matchesFilter(row, filter)) continue
        if (needle && !row.name.toLowerCase().includes(needle) && !row.id.toLowerCase().includes(needle)) continue
        filtered.push(row.depth === 0 ? row : { ...row, depth: 0 })
      }
      return filtered
    }

    function useNarrowViewport() {
      const read = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function'
        && window.matchMedia(NARROW_MEDIA).matches
      const [narrow, setNarrow] = React.useState(read)
      React.useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
        const mq = window.matchMedia(NARROW_MEDIA)
        const onChange = e => setNarrow(Boolean(e.matches))
        setNarrow(mq.matches)
        if (typeof mq.addEventListener === 'function') {
          mq.addEventListener('change', onChange)
          return () => mq.removeEventListener('change', onChange)
        }
        if (typeof mq.addListener === 'function') {
          mq.addListener(onChange)
          return () => mq.removeListener(onChange)
        }
        return undefined
      }, [])
      return narrow
    }

    const subagentIndexCache = new WeakMap()

    function subagentsByParent(byId) {
      if (!byId || typeof byId !== 'object') return null
      let index = subagentIndexCache.get(byId)
      if (!index) {
        index = new Map()
        for (const row of Object.values(byId)) {
          if (row?.origin !== 'subagent' || !row.parentId) continue
          let bucket = index.get(row.parentId)
          if (!bucket) {
            bucket = []
            index.set(row.parentId, bucket)
          }
          bucket.push(row)
        }
        for (const bucket of index.values()) {
          if (bucket.length > 1) {
            bucket.sort((a, b) => (a.createdAt ?? a.updatedAt ?? 0) - (b.createdAt ?? b.updatedAt ?? 0))
          }
        }
        subagentIndexCache.set(byId, index)
      }
      return index
    }

    function catalogEntriesFor(parentId, list) {
      const proj = list?.projectionsBySession?.[parentId]?.values?.subagentCatalog
        ?? list?.byId?.[parentId]?.projectionValues?.subagentCatalog
      const seen = new Set()
      const entries = []
      if (Array.isArray(proj)) {
        for (const item of proj) {
          if (!item?.id || seen.has(item.id)) continue
          seen.add(item.id)
          entries.push(item)
        }
      }
      const extras = subagentsByParent(list?.byId)?.get(parentId) ?? []
      for (const row of extras) {
        if (seen.has(row.id)) continue
        seen.add(row.id)
        entries.push({ id: row.id, name: row.displayTitle || row.id, mode: 'continuable', createdAt: row.createdAt ?? row.updatedAt ?? 0 })
      }
      return entries
    }

    function pendingKindFor(status) {
      const live = status?.pendingInteraction
      if (!live || live.review !== undefined) return null
      if (ATTENTION_KINDS.has(live.kind)) {
        const intent = live.questions?.find(q => q.intent)?.intent?.kind
        if (intent === 'approval' || intent === 'plan-review') return intent
        return live.kind
      }
      return null
    }

    function buildDescendantTree(rootId, list, statuses, seenDoneAt, now = Date.now(), archivedIds) {
      const rows = []
      const visited = new Set([rootId])
      const walk = (parentId, depth) => {
        for (const entry of catalogEntriesFor(parentId, list)) {
          if (visited.has(entry.id)) continue
          visited.add(entry.id)
          const external = entry.mode === 'external'
          if (!external && archivedIds?.has(entry.id)) {
            walk(entry.id, depth)
            continue
          }
          const summary = list?.byId?.[entry.id]
          const status = statuses?.get?.(entry.id)
          const running = !external && Boolean(status?.running ?? summary?.running)
          const attention = external ? null : pendingKindFor(status)
          const timing = summary?.projectionValues?.subagentTiming
          const failed = !external && !running && timing?.lastTurnCompleted === false
          const done = !external && !running && !failed && timing?.lastTurnCompleted === true
          const finishedAt = Math.max(timing?.active?.through ?? 0, summary?.updatedAt ?? 0)
          const unseenDone = done && finishedAt > (seenDoneAt.get(entry.id) ?? 0)
          const since = timing?.active?.since ?? entry.createdAt ?? summary?.updatedAt ?? now
          const durationMs = running ? Math.max(0, now - since) : 0
          const name = summary?.displayTitle || entry.name || entry.id
          rows.push({
            id: entry.id,
            name,
            depth,
            mode: entry.mode ?? 'continuable',
            external,
            running,
            attention,
            failed,
            done,
            unseenDone,
            since,
            durationMs,
            idleAt: summary?.updatedAt ?? entry.createdAt ?? 0,
            finishedAt,
          })
          if (!external) walk(entry.id, depth + 1)
        }
      }
      walk(rootId, 0)
      return rows
    }

    function sameDescendantRows(a, b) {
      if (a === b) return true
      if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
      for (let i = 0; i < a.length; i++) {
        const left = a[i]
        const right = b[i]
        if (
          left.id !== right.id
          || left.name !== right.name
          || left.depth !== right.depth
          || left.mode !== right.mode
          || left.external !== right.external
          || left.running !== right.running
          || left.attention !== right.attention
          || left.failed !== right.failed
          || left.done !== right.done
          || left.unseenDone !== right.unseenDone
          || left.since !== right.since
          || left.idleAt !== right.idleAt
          || left.finishedAt !== right.finishedAt
        ) return false
      }
      return true
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'uiWorkspace', 'uiSession', 'uiSession.sessionStatus'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, COPY), `${NS}: dictionaries`)

        const MAX_SEEN_DONE = 256
        const t = ctx.locale.bind(NS)
        const tf = (key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, () => String(v)), t(key))
        const seenDoneAt = new Map()
        ctx.effect(() => () => seenDoneAt.clear(), `${NS}: seen cache`)
        const markSeenDone = (id, ts) => {
          seenDoneAt.delete(id)
          seenDoneAt.set(id, ts)
          while (seenDoneAt.size > MAX_SEEN_DONE) {
            const oldest = seenDoneAt.keys().next().value
            if (oldest === undefined) break
            seenDoneAt.delete(oldest)
          }
        }
        const statusSource = ctx.uiSession.sessionStatus
        const subscribeLocale = fn => ctx.locale.subscribe(fn)
        const getLocaleSnapshot = () => ctx.locale.getSnapshot()
        const subscribeSubagentSources = onStoreChange => {
          const offList = ctx.sessions.list.subscribe(onStoreChange)
          const offStatus = statusSource.subscribe(onStoreChange)
          return () => {
            if (typeof offList === 'function') offList()
            if (typeof offStatus === 'function') offStatus()
          }
        }

        function useSubagentRows(sessionId, seenVersion, archivedIds) {
          const cacheRef = React.useRef({
            sessionId: null,
            seenVersion: -1,
            list: null,
            statuses: null,
            rows: null,
          })
          return React.useSyncExternalStore(
            subscribeSubagentSources,
            () => {
              const list = ctx.sessions.list.getSnapshot()
              const statuses = statusSource.getSnapshot()
              const cache = cacheRef.current
              if (
                cache.rows !== null
                && cache.sessionId === sessionId
                && cache.seenVersion === seenVersion
                && cache.archivedIds === archivedIds
                && cache.list === list
                && cache.statuses === statuses
              ) return cache.rows
              const next = buildDescendantTree(sessionId, list, statuses, seenDoneAt, 0, archivedIds)
              cache.archivedIds = archivedIds
              cache.sessionId = sessionId
              cache.seenVersion = seenVersion
              cache.list = list
              cache.statuses = statuses
              if (cache.rows !== null && sameDescendantRows(cache.rows, next)) return cache.rows
              cache.rows = next
              return next
            },
          )
        }

        function SubagentPeekControl({ sessionId, useWorkspaces }) {
          React.useSyncExternalStore(subscribeLocale, getLocaleSnapshot)
          const [seenVersion, markSeen] = React.useReducer(n => n + 1, 0)
          const archivedSessionIds = useWorkspaces?.(state => state.archivedSessionIds)
          const archivedIds = React.useMemo(() => new Set(archivedSessionIds), [archivedSessionIds])
          const rows = useSubagentRows(sessionId, seenVersion, archivedIds)
          const narrow = useNarrowViewport()
          const [menuOpen, setMenuOpen] = React.useState(false)
          const [filter, setFilter] = React.useState('all')
          const [query, setQuery] = React.useState('')
          const [, bump] = React.useReducer(n => n + 1, 0)
          const btnRef = React.useRef(null)

          let runningCount = 0
          let attentionCount = 0
          let failedCount = 0
          let unseenCount = 0
          for (const row of rows) {
            if (row.running) runningCount++
            if (row.attention) attentionCount++
            if (row.failed) failedCount++
            if (row.unseenDone) unseenCount++
          }
          const now = menuOpen ? Date.now() : 0

          React.useEffect(() => {
            if (!menuOpen || runningCount === 0) return undefined
            const timer = setInterval(() => {
              if (typeof document !== 'undefined' && document.hidden) return
              bump()
            }, 1000)
            return () => clearInterval(timer)
          }, [menuOpen, runningCount])

          if (rows.length === 0) return null

          const filterTabs = [{ id: 'all', label: t('filterAll'), count: rows.length }]
          if (attentionCount > 0) filterTabs.push({ id: 'attention', label: t('filterAttention'), count: attentionCount, tone: 'warn' })
          if (runningCount > 0) filterTabs.push({ id: 'running', label: t('filterRunning'), count: runningCount, tone: 'run' })
          if (failedCount > 0) filterTabs.push({ id: 'failed', label: t('filterFailed'), count: failedCount, tone: 'error' })
          if (unseenCount > 0) filterTabs.push({ id: 'unseen', label: t('filterUnseen'), count: unseenCount, tone: 'done' })

          const effectiveFilter = filterTabs.some(tab => tab.id === filter) ? filter : 'all'
          const visibleRows = menuOpen ? selectVisibleRows(rows, effectiveFilter, query) : rows
          const hasActiveFilter = effectiveFilter !== 'all' || query.trim().length > 0
          const showSearch = rows.length >= SEARCH_THRESHOLD

          const tone = attentionCount > 0 ? 'warn' : failedCount > 0 ? 'error' : undefined
          const summaryParts = [
            tf('pillTitle', { count: rows.length }),
            runningCount > 0 ? tf('pillRunning', { n: runningCount }) : '',
            attentionCount > 0 ? tf('pillAttention', { n: attentionCount }) : '',
            failedCount > 0 ? tf('pillFailed', { n: failedCount }) : '',
          ].filter(Boolean)
          const tooltip = summaryParts.join(' · ')
          const sidebarRight = ctx.get?.('sidebarRight')
          const useSheet = narrow && Boolean(Modal)

          const closeMenu = () => {
            setMenuOpen(false)
            setFilter('all')
            setQuery('')
          }

          const toggle = () => {
            if (menuOpen) {
              closeMenu()
              return
            }
            if (typeof ctx.sessions.refreshProjections === 'function') {
              void ctx.sessions.refreshProjections(sessionId).catch(() => {})
            }
            setMenuOpen(true)
          }

          const openRow = (row, aside = false) => {
            if (row.external) return
            markSeenDone(row.id, Math.max(Date.now(), row.finishedAt || 0))
            markSeen()
            closeMenu()
            if (aside && typeof sidebarRight?.openResource === 'function') {
              sidebarRight.openResource(`${SUBAGENT_CHAT_PREFIX}${encodeURIComponent(row.id)}`, {
                kind: 'subagentchat',
                preferNewPane: true,
              })
              return
            }
            ctx.uiWorkspace.openSession(row.id)
          }

          const rowPresentation = row => {
            const dotClass = row.attention ? 'sp-dot-warn'
              : row.failed ? 'sp-dot-err'
                : row.running ? 'sp-dot-run'
                  : row.unseenDone ? 'sp-dot-done' : 'sp-dot-idle'
            const metaText = row.external ? t('external')
              : row.attention ? t(row.attention)
                : row.failed ? t('failed')
                  : row.running ? formatElapsed(row.since ? Math.max(0, now - row.since) : row.durationMs)
                    : formatAge(row.idleAt, now)
            const metaTone = row.attention ? 'warn'
              : row.failed ? 'error'
                : row.running ? 'run' : undefined
            return { dotClass, metaText, metaTone }
          }

          const renderFilters = compact => h('div', {
            className: compact ? 'sp-filters is-compact' : 'sp-filters',
            role: 'tablist',
            'aria-label': t('menuHeader'),
          }, filterTabs.map(tab => h('button', {
            key: tab.id,
            type: 'button',
            role: 'tab',
            'aria-selected': effectiveFilter === tab.id,
            className: 'sp-chip',
            'data-active': effectiveFilter === tab.id || undefined,
            'data-tone': tab.tone,
            onClick: () => setFilter(tab.id),
          },
          tab.tone ? h('span', { className: `sp-chip-dot is-${tab.tone}`, 'aria-hidden': true }) : null,
          h('span', null, tab.label),
          h('span', { className: 'sp-chip-count' }, tab.count))))

          const renderEmpty = () => h('div', { className: 'sp-empty' },
            h('span', null, hasActiveFilter ? t('noMatches') : t('noEntries')),
            hasActiveFilter ? h('button', {
              type: 'button',
              className: 'sp-empty-reset',
              onClick: () => { setFilter('all'); setQuery('') },
            }, t('resetFilters')) : null)

          const pillBtn = h('button', {
            ref: btnRef,
            type: 'button',
            className: 'sp-pill',
            'data-tone': tone,
            title: Tooltip ? undefined : tooltip,
            'aria-label': tooltip,
            'aria-haspopup': useSheet ? 'dialog' : 'menu',
            'aria-expanded': menuOpen,
            onClick: toggle,
          },
          runningCount > 0
            ? h('span', { className: 'sp-dot-run', 'aria-hidden': true })
            : h(IconTree, { size: 12 }),
          h('span', null, rows.length))

          const sheetEl = useSheet ? h(Modal, {
            open: menuOpen,
            onClose: closeMenu,
            title: t('menuHeader'),
            headless: true,
            backdropBlur: false,
            className: 'sp-sheet',
          },
          h('div', { className: 'sp-sheet-handle', 'aria-hidden': true }),
          h('div', { className: 'sp-sheet-head' },
            h('div', { className: 'sp-sheet-title-wrap' },
              h('h2', { className: 'sp-sheet-title' }, t('menuHeader')),
              h('span', { className: 'sp-sheet-count' }, hasActiveFilter ? `${visibleRows.length}/${rows.length}` : rows.length)),
            h('button', {
              type: 'button',
              className: 'sp-sheet-close',
              'aria-label': t('close'),
              onClick: closeMenu,
            }, IconCloseOutlineRegular ? h(IconCloseOutlineRegular, { size: 16 }) : '×')),
          rows.length >= 2 && filterTabs.length > 1 ? renderFilters(false) : null,
          showSearch ? h('div', { className: 'sp-search-wrap' },
            IconSearchOutlineRegular ? h(IconSearchOutlineRegular, { size: 14, className: 'sp-search-ico', 'aria-hidden': true }) : null,
            h('input', {
              type: 'search',
              className: 'sp-search-input',
              value: query,
              placeholder: t('searchPlaceholder'),
              'aria-label': t('searchPlaceholder'),
              onChange: e => setQuery(e.target.value),
              onKeyDown: e => {
                if (e.nativeEvent?.isComposing || e.isComposing || e.keyCode === 229) return
                if (e.key === 'Escape') {
                  if (query) {
                    e.preventDefault()
                    e.stopPropagation()
                    setQuery('')
                  }
                  return
                }
                if (e.key === 'Enter') {
                  const first = visibleRows.find(r => !r.external)
                  if (first) {
                    e.preventDefault()
                    openRow(first, false)
                  }
                }
              },
            }),
            query ? h('button', {
              type: 'button',
              className: 'sp-search-clear',
              'aria-label': t('clearSearch'),
              onClick: () => setQuery(''),
            }, IconCloseOutlineRegular ? h(IconCloseOutlineRegular, { size: 13 }) : '×') : null) : null,
          h('div', { className: 'sp-sheet-list' },
            visibleRows.length === 0 ? renderEmpty() : visibleRows.map(row => {
              const { dotClass, metaText, metaTone } = rowPresentation(row)
              return h('button', {
                key: row.id,
                type: 'button',
                className: 'sp-srow',
                disabled: row.external || undefined,
                style: row.depth > 0 ? { paddingLeft: `${14 + Math.min(row.depth, 3) * 14}px` } : undefined,
                onClick: () => openRow(row, false),
              },
              h('span', { className: `${dotClass} sp-srow-dot`, 'aria-hidden': true }),
              h('span', { className: 'sp-srow-name' }, row.name),
              metaText ? h('span', { className: 'sp-srow-meta', 'data-tone': metaTone }, metaText) : null)
            }))) : null

          const menuEl = !useSheet && Menu ? h(Menu, {
            open: menuOpen,
            anchorRef: btnRef,
            portal: true,
            autoFocus: true,
            align: 'end',
            maxVisibleRows: 12,
            listClassName: 'sp-menu-list',
            onClose: closeMenu,
            search: showSearch ? {
              value: query,
              onChange: setQuery,
              label: t('searchPlaceholder'),
              clearLabel: t('clearSearch'),
              skipAutoFocusOnTouch: true,
            } : undefined,
          },
          h('div', { className: 'sp-menu-head' },
            h('span', null, t('menuHeader')),
            h('span', null, hasActiveFilter ? `${visibleRows.length}/${rows.length}` : rows.length)),
          rows.length >= DESKTOP_FILTER_THRESHOLD && filterTabs.length > 1 ? renderFilters(true) : null,
          visibleRows.length === 0 ? renderEmpty() : visibleRows.map(row => {
            const { dotClass, metaText, metaTone } = rowPresentation(row)
            const asideBtn = !row.external && typeof sidebarRight?.openResource === 'function' ? h('button', {
              type: 'button',
              className: 'sp-row-aside',
              title: Tooltip ? undefined : t('openAside'),
              'aria-label': `${t('openAside')}: ${row.name}`,
              onClick: e => { e.preventDefault(); e.stopPropagation(); openRow(row, true) },
            }, h(IconPanelLeftOutlineRegular, { size: 13 })) : null
            return h('div', {
              key: row.id,
              className: 'sp-row',
              'data-disabled': row.external || undefined,
              style: { paddingLeft: `${4 + Math.min(row.depth, 4) * 14}px` },
            },
            h('button', {
              type: 'button',
              role: 'menuitem',
              className: 'sp-row-main',
              disabled: row.external || undefined,
              onClick: () => openRow(row, false),
            },
            h('span', { className: dotClass, 'aria-hidden': true }),
            h('span', { className: 'sp-row-name', title: row.name }, row.name),
            metaText && h('span', { className: 'sp-row-meta', 'data-tone': metaTone }, metaText)),
            asideBtn && (Tooltip ? h(Tooltip, { label: t('openAside'), side: 'left', delayMs: 400, portal: true }, asideBtn) : asideBtn))
          })) : null

          return h(React.Fragment, null,
            Tooltip ? h(Tooltip, { label: tooltip, side: 'bottom', delayMs: 500, disabled: menuOpen || narrow, portal: true }, pillBtn) : pillBtn,
            sheetEl,
            menuEl)
        }

        ctx.slots.inject('conversation.session.header.actions', () => ctx.slots.register({
          name: 'conversation.session.header.actions',
          id: NS,
          order: 20,
          locale: NS,
        }, SubagentPeekControl))
      },
      _internal: { COPY, buildDescendantTree, orderSubtreesByPriority, selectVisibleRows, formatElapsed, formatAge },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.sp-pill{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 7px;border:0;box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l4,var(--dsw-alias-border-l3));border-radius:var(--dsw-radius-sm,6px);background:none;color:var(--dsw-alias-label-secondary);font-family:var(--dsw-font-family,inherit);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums;cursor:pointer;flex:none}
.sp-pill:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
@media (hover:hover){.sp-pill:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.sp-pill[aria-expanded=true]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.sp-pill[data-tone=warn]{box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-state-warn-primary) 60%,transparent);color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 7%,transparent)}
.sp-pill[data-tone=error]{box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-state-error-primary) 60%,transparent);color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 7%,transparent)}
.sp-dot-run{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));flex:none;animation:sp-pulse 1.4s ease-in-out infinite}
.sp-dot-warn{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-warn-primary);flex:none}
.sp-dot-err{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-error-primary);flex:none}
.sp-dot-done{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-state-success-primary);flex:none}
.sp-dot-idle{width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-border-l3);flex:none}
@keyframes sp-pulse{50%{opacity:.35}}
.sp-menu-list.sp-menu-list{width:336px;max-width:calc(100vw - 16px);max-height:min(480px,70dvh);overscroll-behavior:contain}
.sp-menu-head{display:flex;align-items:center;justify-content:space-between;padding:5px 8px;font-size:11px;font-weight:500;color:var(--dsw-alias-label-tertiary);border-bottom:.5px solid var(--dsw-alias-border-l1);margin-bottom:2px;font-variant-numeric:tabular-nums}
.sp-filters{display:flex;align-items:center;gap:6px;padding:0 14px 10px;overflow-x:auto;scrollbar-width:none;flex:none;-webkit-overflow-scrolling:touch}
.sp-filters::-webkit-scrollbar{display:none}
.sp-filters.is-compact{gap:4px;padding:4px 6px 6px;border-bottom:.5px solid var(--dsw-alias-border-l1);margin-bottom:2px}
.sp-chip{display:inline-flex;align-items:center;gap:5px;flex:none;height:30px;padding:0 10px;border:0;border-radius:999px;background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-base));box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);font-family:var(--dsw-font-family,inherit);font-size:12px;line-height:16px;font-variant-numeric:tabular-nums;cursor:pointer;white-space:nowrap}
.sp-filters.is-compact .sp-chip{height:24px;padding:0 8px;font-size:11px;gap:4px}
.sp-chip[data-active=true]{background:var(--dsw-alias-interactive-bg-hover-solid,var(--dsw-alias-bg-layer-3));box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l4,var(--dsw-alias-border-l3));color:var(--dsw-alias-label-primary);font-weight:500}
.sp-chip[data-active=true][data-tone=warn]{color:var(--dsw-alias-state-warn-primary);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-state-warn-primary) 55%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent)}
.sp-chip[data-active=true][data-tone=error]{color:var(--dsw-alias-state-error-primary);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-state-error-primary) 55%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent)}
.sp-chip[data-active=true][data-tone=run]{color:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary)) 55%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary)) 10%,transparent)}
.sp-chip[data-active=true][data-tone=done]{color:var(--dsw-alias-state-success-primary);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-state-success-primary) 55%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 10%,transparent)}
.sp-chip:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@media (hover:hover){.sp-chip:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.sp-chip-dot{width:6px;height:6px;border-radius:50%;flex:none}
.sp-chip-dot.is-warn{background:var(--dsw-alias-state-warn-primary)}
.sp-chip-dot.is-error{background:var(--dsw-alias-state-error-primary)}
.sp-chip-dot.is-run{background:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary))}
.sp-chip-dot.is-done{background:var(--dsw-alias-state-success-primary)}
.sp-chip-count{color:var(--dsw-alias-label-tertiary);font-size:11px}
.sp-chip[data-active=true] .sp-chip-count{color:inherit;opacity:.82}
.sp-row{display:flex;align-items:center;gap:4px;min-height:30px;padding:2px 4px;border-radius:var(--dsw-radius-sm,6px);color:var(--dsw-alias-label-primary);font-size:12px;line-height:16px}
.sp-row[data-disabled=true]{color:var(--dsw-alias-label-tertiary)}
@media (hover:hover){.sp-row:not([data-disabled=true]):hover{background:var(--dsw-alias-interactive-bg-hover)}}
.sp-row-main{flex:1;min-width:0;display:flex;align-items:center;gap:6px;min-height:26px;padding:2px 4px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.sp-row-main:disabled{cursor:default}
.sp-row-main:focus-visible,.sp-row-aside:focus-visible,.sp-srow:focus-visible,.sp-sheet-close:focus-visible,.sp-search-clear:focus-visible,.sp-empty-reset:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-1px}
.sp-row-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sp-row-meta{flex:none;font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.sp-row-meta[data-tone=warn]{color:var(--dsw-alias-state-warn-primary);font-weight:500}
.sp-row-meta[data-tone=error]{color:var(--dsw-alias-state-error-primary);font-weight:500}
.sp-row-meta[data-tone=run]{color:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));font-weight:500}
.sp-row-aside{flex:none;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;padding:0;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;opacity:0;transition:opacity 100ms ease}
.sp-row:focus-within .sp-row-aside{opacity:1}
@media (hover:hover){.sp-row:hover .sp-row-aside{opacity:1}.sp-row-aside:hover{background:var(--dsw-alias-interactive-bg-hover-solid,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-label-primary)}}
@media (hover:none){.sp-row-aside{opacity:1}}
[role="presentation"]:has(> .sp-sheet){padding:0;align-items:flex-end;justify-content:center}
.sp-sheet.sp-sheet{width:100%;max-width:100%;max-height:min(80dvh,calc(100dvh - 48px));margin-top:auto;padding:0;gap:0;border-radius:var(--dsw-radius-xl,16px) var(--dsw-radius-xl,16px) 0 0;border-top:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);animation:sp-sheet-in 180ms cubic-bezier(.2,.8,.2,1)}
@keyframes sp-sheet-in{from{transform:translateY(24px);opacity:.6}to{transform:none;opacity:1}}
.sp-sheet-handle{width:36px;height:4px;border-radius:999px;background:var(--dsw-alias-border-l3);margin:8px auto 2px;flex:none}
.sp-sheet-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 12px 10px 16px;flex:none}
.sp-sheet-title-wrap{display:flex;align-items:center;gap:8px;min-width:0}
.sp-sheet-title{margin:0;font-size:15px;font-weight:600;line-height:22px;color:var(--dsw-alias-label-primary)}
.sp-sheet-count{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:20px;padding:0 7px;border-radius:999px;background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:500;font-variant-numeric:tabular-nums}
.sp-sheet-close{flex:none;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;padding:0;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}
.sp-sheet-close:active{background:var(--dsw-alias-interactive-bg-hover)}
.sp-search-wrap{position:relative;display:flex;align-items:center;margin:0 14px 10px;flex:none}
.sp-search-ico{position:absolute;left:11px;color:var(--dsw-alias-label-tertiary);pointer-events:none}
.sp-search-input{box-sizing:border-box;width:100%;height:38px;padding:0 36px 0 32px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family,inherit);font-size:14px;line-height:20px;appearance:none;-webkit-appearance:none}
.sp-search-input::-webkit-search-cancel-button{display:none}
.sp-search-input::placeholder{color:var(--dsw-alias-label-tertiary)}
.sp-search-input:focus{outline:none;border-color:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary))}
.sp-search-clear{position:absolute;right:4px;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer}
.sp-sheet-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;border-top:.5px solid var(--dsw-alias-border-l1);padding:6px 6px max(12px,env(safe-area-inset-bottom,0px))}
.sp-srow{display:flex;align-items:flex-start;gap:10px;width:100%;min-height:44px;padding:10px 10px;border:0;border-radius:var(--dsw-radius-md,10px);background:transparent;color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family,inherit);font-size:14px;line-height:20px;text-align:left;cursor:pointer}
.sp-srow:active:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.sp-srow:disabled{color:var(--dsw-alias-label-tertiary);cursor:default}
.sp-srow-dot{width:8px;height:8px;margin-top:6px}
.sp-srow-name{flex:1;min-width:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
.sp-srow-meta{flex:none;margin-top:1px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;white-space:nowrap}
.sp-srow-meta[data-tone]{padding:1px 7px;border-radius:999px;font-size:11px;font-weight:500}
.sp-srow-meta[data-tone=warn]{color:var(--dsw-alias-state-warn-primary);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent)}
.sp-srow-meta[data-tone=error]{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 12%,transparent)}
.sp-srow-meta[data-tone=run]{color:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));background:color-mix(in srgb,var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary)) 12%,transparent)}
.sp-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:24px 16px;color:var(--dsw-alias-label-tertiary);font-size:13px;text-align:center}
.sp-empty-reset{height:30px;padding:0 12px;border:0;border-radius:999px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer}
@media (max-width:768px){.sp-menu-list.sp-menu-list{width:min(336px,calc(100vw - 16px))}.sp-sheet-head{padding:6px 10px 8px 14px}.sp-search-wrap{margin:0 12px 8px}.sp-filters{padding:0 12px 8px}}
@media (pointer:coarse){.sp-pill{min-height:36px;padding:0 10px;gap:5px;font-size:12px}.sp-chip{min-height:36px}.sp-row-aside,.sp-search-clear{width:36px;height:36px}.sp-empty-reset{min-height:36px}.sp-search-input{font-size:16px}}
@media (prefers-reduced-motion:reduce){.sp-dot-run,.sp-sheet.sp-sheet{animation:none}.sp-row-aside{transition:none}}
` },
    },
  }),
})
