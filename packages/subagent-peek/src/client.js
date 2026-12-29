window.__ModuleLoader__.load({
  id: 'dsh-subagent-peek',
  factory(require) {
    const React = require('react')
    const {
      Button, Input, Menu, Modal, StateDot, Tag, TextShimmer, Tooltip,
      IconChevronDownOutlineRegular, IconChevronUpOutlineRegular,
      IconCloseOutlineRegular, IconPanelLeftOutlineRegular, IconSearchOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'subagent-peek'
    const SUBAGENT_CHAT_PREFIX = 'dsh-resource://subagentchat/session/'
    const ATTENTION_KINDS = new Set(['approval', 'plan-review', 'question'])
    const COMPACT_WIDTH = 760
    const SEARCH_THRESHOLD = 8
    const MAX_WAIT_CHIPS = 4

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
        lastFailed: 'Last turn failed',
        unavailable: 'Unavailable',
        openFailed: 'Could not open the conversation. Try again.',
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
        waitRegion: 'Subagents working in background',
        waitSingle: 'Waiting for subagent',
        waitMany: 'Waiting for {n} subagents',
        waitAttentionSingle: 'Subagent needs you',
        waitAttentionMany: '{n} subagents need you',
        waitMixed: '{a} need you · {r} working',
        waitAutoResume: 'Main session resumes automatically when done',
        waitDoneSummary: '{n} done',
        waitFailedSummary: '{n} failed',
        waitMoreChips: '+{n}',
        waitExpand: 'Expand subagents',
        waitCollapse: 'Collapse subagents',
        waitOpenAria: 'Open subagent {name}',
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
        lastFailed: '上次失败',
        unavailable: '不可用',
        openFailed: '未能打开对话，请重试。',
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
        waitRegion: '后台子代理状态',
        waitSingle: '等待子代理回报',
        waitMany: '等待 {n} 个子代理回报',
        waitAttentionSingle: '子代理等待你回应',
        waitAttentionMany: '{n} 个子代理等待你回应',
        waitMixed: '{a} 个待回应 · {r} 个运行中',
        waitAutoResume: '完成后主会话自动继续',
        waitDoneSummary: '已完成 {n}',
        waitFailedSummary: '{n} 失败',
        waitMoreChips: '+{n}',
        waitExpand: '展开子代理列表',
        waitCollapse: '收起子代理列表',
        waitOpenAria: '打开子代理 {name}',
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
      if (filter === 'running') return !row.attention && row.running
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

    function useCompact(ref, visible, sessionId, nativeCompact) {
      const [compact, setCompact] = React.useState(false)
      React.useEffect(() => {
        const anchor = ref.current
        if (nativeCompact != null || !visible || !anchor) return
        let signal = anchor.closest('[data-composer-dock],[data-composer-card]')
        const pane = anchor.closest('[data-session-id],main,[role="main"]')
        if (!signal && pane) {
          const docks = pane.querySelectorAll('[data-composer-dock]')
          if (docks.length === 1) signal = docks[0]
        }
        const container = signal?.hasAttribute('data-composer-dock') ? signal.parentElement
          : signal ?? anchor.closest('header') ?? pane ?? anchor.parentElement
        if (!container) return
        const seat = signal?.closest?.('[data-composer-seat]') ?? anchor.closest?.('[data-composer-seat]')
        const update = () => {
          if (seat?.hasAttribute('data-composer-compact')) return setCompact(true)
          if (seat?.querySelector('[data-composer-tools]')) return setCompact(false)
          setCompact(container.clientWidth <= COMPACT_WIDTH)
        }
        update()
        const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(update) : null
        resize?.observe(container)
        const attributes = seat && typeof MutationObserver === 'function' ? new MutationObserver(update) : null
        attributes?.observe(seat, { attributes: true, attributeFilter: ['data-composer-compact'] })
        return () => {
          resize?.disconnect()
          attributes?.disconnect()
        }
      }, [ref, visible, sessionId, nativeCompact])
      return nativeCompact ?? compact
    }

    function useMobileViewport() {
      const [mobile, setMobile] = React.useState(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
        return !window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(max-width: 600px)').matches
      })
      React.useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
        const fineHover = window.matchMedia('(hover: hover) and (pointer: fine)')
        const smallViewport = window.matchMedia('(max-width: 600px)')
        const update = () => setMobile(!fineHover.matches || smallViewport.matches)
        update()
        fineHover.addEventListener?.('change', update)
        smallViewport.addEventListener?.('change', update)
        return () => {
          fineHover.removeEventListener?.('change', update)
          smallViewport.removeEventListener?.('change', update)
        }
      }, [])
      return mobile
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
        entries.push({ id: row.id, mode: 'continuable', createdAt: row.createdAt ?? row.updatedAt ?? 0 })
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

    function modelLabelFor(summary) {
      const sel = summary?.projectionValues?.modelSelection
      const picked = sel?.next ?? sel?.lastUsed
      const id = typeof picked?.model === 'string' ? picked.model.trim() : ''
      return id && id !== 'default' ? id : ''
    }

    function buildDescendantTree(rootId, list, statuses, seenDoneAt, now = Date.now(), archivedIds, unavailable = COPY.en.unavailable) {
      const rows = []
      const visited = new Set([rootId])
      const walk = (parentId, depth, parentName) => {
        for (const entry of catalogEntriesFor(parentId, list)) {
          if (visited.has(entry.id)) continue
          visited.add(entry.id)
          const external = entry.mode === 'external'
          const summary = list?.byId?.[entry.id]
          const title = [summary?.displayTitle, summary?.title, entry.name]
            .find(value => typeof value === 'string' && value.trim() && value.trim() !== entry.id)?.trim()
          const name = title || `${unavailable} · ${entry.id.replace(/^session-/, '').slice(-6)}`
          if (!external && archivedIds?.has(entry.id)) {
            walk(entry.id, depth, parentName)
            continue
          }
          const status = statuses?.get?.(entry.id)
          const running = !external && Boolean(status?.running ?? summary?.running)
          const attention = external ? null : pendingKindFor(status)
          const acpAttention = Boolean(attention && status?.pendingInteraction?.acpInteraction === true)
          const timing = summary?.projectionValues?.subagentTiming
          const settledMs = Number.isFinite(timing?.settledMs) ? timing.settledMs : 0
          const failed = !external && timing?.lastTurnCompleted === false
          const done = !external && !running && !failed && timing?.lastTurnCompleted === true
          const finishedAt = timing?.lastTurnEndedAt ?? Math.max(timing?.active?.through ?? 0, summary?.updatedAt ?? 0)
          const unseenDone = done && finishedAt > (seenDoneAt.get(entry.id) ?? 0)
          const since = timing?.active?.since ?? entry.createdAt ?? summary?.updatedAt ?? now
          const durationMs = running ? settledMs + Math.max(0, now - since) : 0
          const model = external ? '' : modelLabelFor(summary)
          rows.push({
            id: entry.id,
            parentId,
            parentName: depth > 0 || !title ? parentName : '',
            unnamed: !title,
            name,
            depth,
            mode: entry.mode ?? 'continuable',
            external,
            running,
            attention,
            acpAttention,
            failed,
            done,
            unseenDone,
            since,
            settledMs,
            durationMs,
            model,
            idleAt: summary?.updatedAt ?? entry.createdAt ?? 0,
            finishedAt,
          })
          if (!external) walk(entry.id, depth + 1, name)
        }
      }
      const root = list?.byId?.[rootId]
      walk(rootId, 0, [root?.displayTitle, root?.title].find(value => typeof value === 'string' && value.trim() && value !== rootId) || '')
      return rows
    }

    function selectWaitingDockState(rows) {
      const attention = []
      const running = []
      const failed = []
      let doneCount = 0
      let nativeAttentionCount = 0
      let acpAttentionCount = 0
      for (const row of orderSubtreesByPriority(rows)) {
        if (row.external) continue
        if (row.attention) {
          attention.push(row)
          if (row.acpAttention) acpAttentionCount++
          else nativeAttentionCount++
        } else if (row.running) {
          running.push(row)
        } else if (row.failed) {
          failed.push(row)
        } else if (row.done) {
          doneCount++
        }
      }
      const active = [...attention, ...running]
      const coveredByAcpDeck = running.length === 0 && nativeAttentionCount === 0 && acpAttentionCount > 0
      let earliestSince = 0
      for (const row of active) {
        if (row.since > 0 && (earliestSince === 0 || row.since < earliestSince)) {
          earliestSince = row.since
        }
      }
      return {
        active,
        attention,
        running,
        failed,
        doneCount,
        earliestSince,
        visible: active.length > 0 && !coveredByAcpDeck,
        tone: attention.length > 0 ? 'warn' : 'active',
      }
    }

    function sameDescendantRows(a, b) {
      if (a === b) return true
      if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
      for (let i = 0; i < a.length; i++) {
        const left = a[i]
        const right = b[i]
        if (
          left.id !== right.id
          || left.parentId !== right.parentId
          || left.parentName !== right.parentName
          || left.name !== right.name
          || left.unnamed !== right.unnamed
          || left.depth !== right.depth
          || left.mode !== right.mode
          || left.external !== right.external
          || left.running !== right.running
          || left.attention !== right.attention
          || left.acpAttention !== right.acpAttention
          || left.failed !== right.failed
          || left.done !== right.done
          || left.unseenDone !== right.unseenDone
          || left.since !== right.since
          || left.settledMs !== right.settledMs
          || left.model !== right.model
          || left.idleAt !== right.idleAt
          || left.finishedAt !== right.finishedAt
        ) return false
      }
      return true
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'uiWorkspace', 'uiSession', 'uiSession:sessionStatus'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, COPY), `${NS}: dictionaries`)

        const MAX_SEEN_DONE = 256
        const t = ctx.locale.bind(NS)
        const tf = (key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, () => String(v)), t(key))
        const seenDoneAt = new Map()
        ctx.effect(() => () => seenDoneAt.clear(), `${NS}: seen cache`)
        ctx.effect(() => {
          if (typeof document === 'undefined') return undefined
          const syncHidden = () => {
            if (document.hidden) document.documentElement?.setAttribute?.('data-sp-hidden', ''); else document.documentElement?.removeAttribute?.('data-sp-hidden')
          }
          syncHidden()
          document.addEventListener('visibilitychange', syncHidden)
          return () => {
            document.removeEventListener('visibilitychange', syncHidden)
            document.documentElement?.removeAttribute('data-sp-hidden')
          }
        }, `${NS}: visibility`)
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

        const openSubagent = (row, aside) => {
          const sidebarRight = ctx.get?.('sidebarRight')
          const mode = row.mode === 'one-shot' || row.mode === 'continuable' ? row.mode : 'unknown'
          if (aside) {
            const qs = row.parentId ? `?${new URLSearchParams({ parent: row.parentId, mode })}` : ''
            return sidebarRight.openResource(`${SUBAGENT_CHAT_PREFIX}${encodeURIComponent(row.id)}${qs}`, {
              kind: 'subagentchat',
              preferNewPane: true,
            })
          }
          return ctx.uiWorkspace.openSession(row.parentId ? { parentSessionId: row.parentId, childSessionId: row.id, mode } : row.id)
        }

        function useOpenSubagent(sessionId) {
          const [failure, setFailure] = React.useState(null)
          const open = async (row, aside = false) => {
            if (row.external) return false
            setFailure(null)
            try {
              const result = await openSubagent(row, aside)
              if (result !== false) {
                markSeenDone(row.id, Math.max(Date.now(), row.finishedAt || 0))
                return true
              }
            } catch {}
            setFailure({ sessionId, name: row.name })
            return false
          }
          const error = failure && failure.sessionId === sessionId
            ? h('div', { className: 'sp-empty', role: 'status' }, `${failure.name} · ${t('openFailed')}`)
            : null
          return { open, error, clear: () => setFailure(null) }
        }

        function useParentStatus(sessionId) {
          const cacheRef = React.useRef({ sessionId: null, list: null, statuses: null, snap: null })
          return React.useSyncExternalStore(
            subscribeSubagentSources,
            () => {
              const list = ctx.sessions.list.getSnapshot()
              const statuses = statusSource.getSnapshot()
              const cache = cacheRef.current
              if (cache.snap !== null && cache.sessionId === sessionId && cache.list === list && cache.statuses === statuses) {
                return cache.snap
              }
              const status = statuses?.get?.(sessionId)
              const summary = list?.byId?.[sessionId]
              const running = Boolean(status?.running ?? summary?.running)
              const pending = pendingKindFor(status) !== null
              cache.sessionId = sessionId
              cache.list = list
              cache.statuses = statuses
              if (cache.snap !== null && cache.snap.running === running && cache.snap.pending === pending) {
                return cache.snap
              }
              cache.snap = { running, pending }
              return cache.snap
            },
          )
        }

        function useSubagentRows(sessionId, seenVersion, archivedIds) {
          const unavailable = t('unavailable')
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
                && cache.unavailable === unavailable
                && cache.archivedIds === archivedIds
                && cache.list === list
                && cache.statuses === statuses
              ) return cache.rows
              const next = buildDescendantTree(sessionId, list, statuses, seenDoneAt, 0, archivedIds, unavailable)
              cache.unavailable = unavailable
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

        let nativePanelAvailable = Boolean(ctx.get?.('sessionPanelActivities'))
        const nativePanelListeners = new Set()
        const setNativePanelAvailable = value => {
          const next = Boolean(value)
          if (nativePanelAvailable === next) return
          nativePanelAvailable = next
          for (const fn of nativePanelListeners) fn()
        }
        if (typeof ctx.inject === 'function') {
          ctx.inject(['sessionPanelActivities'], scope => {
            setNativePanelAvailable(true)
            scope?.effect?.(() => () => setNativePanelAvailable(Boolean(ctx.get?.('sessionPanelActivities'))))
          })
        }
        const subscribeNativePanel = fn => {
          nativePanelListeners.add(fn)
          return () => nativePanelListeners.delete(fn)
        }
        const getNativePanelSnapshot = () => nativePanelAvailable

        function SubagentPeekControl({ sessionId, useWorkspaces }) {
          React.useSyncExternalStore(subscribeLocale, getLocaleSnapshot)
          const hasNativePanelService = React.useSyncExternalStore(subscribeNativePanel, getNativePanelSnapshot)
          const [hasNativePanelDom, setHasNativePanelDom] = React.useState(() => (
            typeof document !== 'undefined' && Boolean(document.querySelector?.('[data-session-panel-toggle]'))
          ))
          const [seenVersion, markSeen] = React.useReducer(n => n + 1, 0)
          const archivedSessionIds = useWorkspaces?.(state => state.archivedSessionIds)
          const archivedIds = React.useMemo(() => new Set(archivedSessionIds), [archivedSessionIds])
          const rows = useSubagentRows(sessionId, seenVersion, archivedIds)
          const navigation = useOpenSubagent(sessionId)
          const [menuOpen, setMenuOpen] = React.useState(false)
          const [filter, setFilter] = React.useState('all')
          const [query, setQuery] = React.useState('')
          const [, bump] = React.useReducer(n => n + 1, 0)
          const btnRef = React.useRef(null)
          const narrow = useCompact(btnRef, rows.length > 0, sessionId)

          React.useEffect(() => {
            if (hasNativePanelService || typeof document === 'undefined') return undefined
            const check = () => {
              const header = btnRef.current?.closest?.('[data-conversation-header], header')
              setHasNativePanelDom(Boolean((header || document).querySelector?.('[data-session-panel-toggle]')))
            }
            check()
            const raf = typeof requestAnimationFrame === 'function' ? requestAnimationFrame(check) : null
            return () => {
              if (raf !== null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(raf)
            }
          }, [hasNativePanelService, sessionId, rows.length])

          let runningCount = 0
          let attentionCount = 0
          let failedCount = 0
          let unseenCount = 0
          for (const row of rows) {
            if (row.attention) attentionCount++
            else if (row.running) runningCount++
            if (row.failed) failedCount++
            if (row.unseenDone) unseenCount++
          }
          const now = menuOpen ? Date.now() : 0

          React.useEffect(() => {
            if (!menuOpen || runningCount === 0) return undefined
            let timer = null
            const stop = () => {
              if (timer !== null) {
                clearInterval(timer)
                timer = null
              }
            }
            const start = () => {
              if (timer !== null || (typeof document !== 'undefined' && document.hidden)) return
              timer = setInterval(() => {
                if (typeof document !== 'undefined' && document.hidden) return
                bump()
              }, 1000)
            }
            const onVisibility = () => {
              if (typeof document !== 'undefined' && document.hidden) {
                stop()
              } else {
                bump()
                start()
              }
            }
            start()
            if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
            return () => {
              stop()
              if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
            }
          }, [menuOpen, runningCount])

          const mobileViewport = useMobileViewport()
          const useSheet = narrow && mobileViewport && Boolean(Modal)

          React.useEffect(() => {
            if (!menuOpen || !useSheet || typeof document === 'undefined') return undefined
            const checkOtherModal = () => {
              const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"]')
              for (const dialog of dialogs) {
                if (!dialog.classList.contains('sp-sheet')) {
                  setMenuOpen(false)
                  setFilter('all')
                  setQuery('')
                  return
                }
              }
            }
            checkOtherModal()
            document.addEventListener('focusin', checkOtherModal, true)
            return () => document.removeEventListener('focusin', checkOtherModal, true)
          }, [menuOpen, useSheet])

          if (rows.length === 0 || hasNativePanelService || hasNativePanelDom) return null

          const filterTabs = [{ id: 'all', label: t('filterAll'), count: rows.length }]
          if (attentionCount > 0 || filter === 'attention') filterTabs.push({ id: 'attention', label: t('filterAttention'), count: attentionCount, tone: 'warn' })
          if (runningCount > 0 || filter === 'running') filterTabs.push({ id: 'running', label: t('filterRunning'), count: runningCount, tone: 'run' })
          if (failedCount > 0 || filter === 'failed') filterTabs.push({ id: 'failed', label: t('filterFailed'), count: failedCount, tone: 'error' })
          if (unseenCount > 0 || filter === 'unseen') filterTabs.push({ id: 'unseen', label: t('filterUnseen'), count: unseenCount, tone: 'done' })

          const visibleRows = menuOpen ? selectVisibleRows(rows, filter, query) : rows
          const hasActiveFilter = filter !== 'all' || query.trim().length > 0
          const showSearch = rows.length >= SEARCH_THRESHOLD || query.length > 0

          const tone = attentionCount > 0 ? 'warn' : !runningCount && failedCount > 0 ? 'error' : undefined
          const summaryParts = [
            tf('pillTitle', { count: rows.length }),
            attentionCount > 0 ? tf('pillAttention', { n: attentionCount }) : '',
            runningCount > 0 ? tf('pillRunning', { n: runningCount }) : '',
            failedCount > 0 ? tf('pillFailed', { n: failedCount }) : '',
          ].filter(Boolean)
          const tooltip = summaryParts.join(' · ')
          const sidebarRight = ctx.get?.('sidebarRight')

          const closeMenu = () => {
            navigation.clear()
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

          const openRow = async (row, aside = false) => {
            if (!(await navigation.open(row, aside))) return
            markSeen()
            closeMenu()
          }

          const rowPresentation = row => {
            const dotClass = row.attention ? 'sp-dot-warn'
              : row.running ? 'sp-dot-run'
                : row.failed ? 'sp-dot-err'
                  : row.unseenDone ? 'sp-dot-done' : 'sp-dot-idle'
            const metaText = row.external ? t('external')
              : row.attention ? t(row.attention)
                : row.running ? rowElapsedText(row, now)
                  : row.failed ? t('failed')
                    : formatAge(row.idleAt, now)
            const metaTone = row.attention ? 'warn'
              : row.running ? 'run'
                : row.failed ? 'error' : undefined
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
            'aria-selected': filter === tab.id,
            className: 'sp-chip',
            'data-active': filter === tab.id || undefined,
            'data-tone': tab.tone,
            onClick: () => setFilter(filter === tab.id ? 'all' : tab.id),
          },
          tab.tone ? h('span', { className: `sp-chip-dot is-${tab.tone}`, 'aria-hidden': true }) : null,
          h('span', null, tab.label),
          h('span', { className: 'sp-chip-count' }, tab.count))))

          const renderEmpty = () => h('div', { className: 'sp-empty' },
            h('span', null, hasActiveFilter ? t('noMatches') : t('noEntries')),
            hasActiveFilter ? (Button
              ? h(Button, {
                type: 'button',
                variant: 'outline',
                size: 'sm',
                onClick: () => { setFilter('all'); setQuery('') },
              }, t('resetFilters'))
              : h('button', {
                type: 'button',
                className: 'sp-empty-reset',
                onClick: () => { setFilter('all'); setQuery('') },
              }, t('resetFilters'))) : null)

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
          attentionCount > 0 || runningCount > 0
            ? h('span', { className: attentionCount > 0 ? 'sp-dot-warn' : 'sp-dot-run', 'aria-hidden': true })
            : h(IconTree, { size: 12 }),
          h('span', null, rows.length))

          const onSearchKeyDown = e => {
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
          }

          const sheetEl = useSheet ? h(Modal, {
            open: menuOpen,
            onClose: closeMenu,
            title: t('menuHeader'),
            headless: true,
            backdropBlur: false,
            rootClassName: 'sp-sheet-root',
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
          navigation.error,
          filterTabs.length > 1 ? renderFilters(false) : null,
          showSearch ? h('div', { className: 'sp-search-wrap' },
            Input
              ? h(Input, {
                type: 'search',
                className: 'sp-search-field',
                icon: IconSearchOutlineRegular ? h(IconSearchOutlineRegular, { size: 14 }) : undefined,
                value: query,
                placeholder: t('searchPlaceholder'),
                'aria-label': t('searchPlaceholder'),
                onChange: e => setQuery(e.target.value),
                onKeyDown: onSearchKeyDown,
              })
              : h(React.Fragment, null,
                IconSearchOutlineRegular ? h(IconSearchOutlineRegular, { size: 14, className: 'sp-search-ico', 'aria-hidden': true }) : null,
                h('input', {
                  type: 'search',
                  className: 'sp-search-input',
                  value: query,
                  placeholder: t('searchPlaceholder'),
                  'aria-label': t('searchPlaceholder'),
                  onChange: e => setQuery(e.target.value),
                  onKeyDown: onSearchKeyDown,
                })),
            query ? h('button', {
              type: 'button',
              className: 'sp-search-clear',
              'aria-label': t('clearSearch'),
              onClick: () => setQuery(''),
            }, IconCloseOutlineRegular ? h(IconCloseOutlineRegular, { size: 13 }) : '×') : null) : null,
          h('div', { className: 'sp-sheet-list' },
            visibleRows.length === 0 ? renderEmpty() : visibleRows.map(row => {
              const { dotClass, metaText, metaTone } = rowPresentation(row)
              const tagTone = metaTone === 'warn' ? 'warning' : metaTone === 'error' ? 'danger' : 'info'
              return h('button', {
                key: row.id,
                type: 'button',
                className: 'sp-srow',
                disabled: row.external || undefined,
                style: row.depth > 0 ? { paddingLeft: `${14 + Math.min(row.depth, 3) * 14}px` } : undefined,
                onClick: () => openRow(row, false),
              },
              h('span', { className: `${dotClass} sp-srow-dot`, 'aria-hidden': true }),
              h('span', { className: 'sp-srow-name', title: rowDisplayName(row) }, row.unnamed ? rowDisplayName(row) : row.name),
              lastFailure(row),
              metaText
                ? (metaTone && Tag
                  ? h(Tag, { tone: tagTone, className: 'sp-srow-tag' }, metaText)
                  : h('span', { className: 'sp-srow-meta', 'data-tone': metaTone }, metaText))
                : null)
            }))) : null

          const menuEl = !useSheet && Menu ? h(Menu, {
            open: menuOpen,
            anchorRef: btnRef,
            portal: true,
            autoFocus: true,
            align: 'start',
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
          navigation.error,
          filterTabs.length > 1 ? renderFilters(true) : null,
          visibleRows.length === 0 ? renderEmpty() : visibleRows.map(row => {
            const { dotClass, metaText, metaTone } = rowPresentation(row)
            const asideBtn = !mobileViewport && !row.external && typeof sidebarRight?.openResource === 'function' ? h('button', {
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
            h('span', { className: 'sp-row-name', title: rowDisplayName(row) }, row.unnamed ? rowDisplayName(row) : row.name),
            lastFailure(row),
            metaText && h('span', { className: 'sp-row-meta', 'data-tone': metaTone }, metaText)),
            asideBtn && (Tooltip ? h(Tooltip, { label: t('openAside'), side: 'left', delayMs: 400, portal: true }, asideBtn) : asideBtn))
          })) : null

          return h(React.Fragment, null,
            Tooltip ? h(Tooltip, { label: tooltip, side: 'bottom', delayMs: 500, disabled: menuOpen || mobileViewport, portal: true }, pillBtn) : pillBtn,
            sheetEl,
            menuEl)
        }

        function renderGlyph(row, ongoingSize = 14) {
          if (StateDot) {
            const state = row.attention ? 'warning' : row.running ? 'ongoing' : row.failed ? 'error' : 'done'
            const size = state === 'ongoing' ? ongoingSize : Math.max(8, ongoingSize - 4)
            return h(StateDot, { state, size })
          }
          const cls = row.attention ? 'sp-dot-warn' : row.running ? 'sp-dot-run' : row.failed ? 'sp-dot-err' : 'sp-dot-done'
          return h('span', { className: cls, 'aria-hidden': true })
        }

        function renderLeadText(text, shimmer) {
          return TextShimmer
            ? h(TextShimmer, { active: shimmer, className: 'sp-wait-lead', contentClassName: 'sp-wait-lead-content' }, text)
            : h('span', { className: 'sp-wait-lead sp-wait-lead-content', title: text }, text)
        }

        function renderChevron(expanded) {
          if (expanded) {
            return IconChevronDownOutlineRegular ? h(IconChevronDownOutlineRegular, { size: 14 }) : '▾'
          }
          return IconChevronUpOutlineRegular ? h(IconChevronUpOutlineRegular, { size: 14 }) : '▴'
        }

        function lastFailure(row) {
          return row.failed && (row.running || row.attention)
            ? h('span', { className: 'sp-wait-stat', 'data-tone': 'error' }, t('lastFailed'))
            : null
        }

        function rowDisplayName(row) {
          if (!row.parentName) return row.name
          return row.unnamed ? `${row.name} · ${row.parentName}` : `${row.parentName} › ${row.name}`
        }

        function rowElapsedText(row, now) {
          if (row.since > 0) return formatElapsed((row.settledMs || 0) + Math.max(0, now - row.since))
          return row.durationMs > 0 ? formatElapsed(row.durationMs) : ''
        }

        function SubagentWaitingDock({ sessionId, session, useSession, useWorkspaces, compact }) {
          React.useSyncExternalStore(subscribeLocale, getLocaleSnapshot)
          const useReadSession = typeof useSession === 'function' ? useSession : () => Boolean(session?.running)
          const sessionRunning = useReadSession(s => s?.running === true)
          const parentStatus = useParentStatus(sessionId)
          const archivedSessionIds = useWorkspaces?.(state => state.archivedSessionIds)
          const archivedIds = React.useMemo(() => new Set(archivedSessionIds), [archivedSessionIds])
          const rows = useSubagentRows(sessionId, 0, archivedIds)
          const dockRef = React.useRef(null)
          const navigation = useOpenSubagent(sessionId)
          const [expanded, setExpanded] = React.useState(false)
          const [, bump] = React.useReducer(n => n + 1, 0)

          const waitState = React.useMemo(() => selectWaitingDockState(rows), [rows])
          const visible = !sessionRunning && !parentStatus.running && !parentStatus.pending && waitState.visible
          const narrow = useCompact(dockRef, visible, sessionId, compact)
          const hasClock = visible && (waitState.running.length > 0 || waitState.earliestSince > 0)

          React.useEffect(() => {
            setExpanded(false)
          }, [sessionId])

          React.useEffect(() => {
            if (!visible || (waitState.active.length <= 1 && waitState.failed.length === 0)) {
              setExpanded(false)
            }
          }, [visible, waitState.active.length, waitState.failed.length])

          React.useEffect(() => {
            if (!hasClock) return undefined
            let timer = null
            const stop = () => {
              if (timer !== null) {
                clearInterval(timer)
                timer = null
              }
            }
            const start = () => {
              if (timer !== null || (typeof document !== 'undefined' && document.hidden)) return
              timer = setInterval(() => {
                if (typeof document !== 'undefined' && document.hidden) return
                bump()
              }, 1000)
            }
            const onVisibility = () => {
              if (typeof document !== 'undefined' && document.hidden) {
                stop()
              } else {
                bump()
                start()
              }
            }
            start()
            if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
            return () => {
              stop()
              if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
            }
          }, [hasClock])

          if (!visible) return null

          const now = Date.now()
          const sidebarRight = ctx.get?.('sidebarRight')
          const canAside = !narrow && typeof sidebarRight?.openResource === 'function'
          const renderAsideAction = row => {
            if (!canAside) return null
            const btn = h('button', {
              type: 'button',
              className: 'sp-wait-aside',
              title: Tooltip ? undefined : t('openAside'),
              'aria-label': `${t('openAside')}: ${row.name}`,
              onClick: e => { e.preventDefault(); e.stopPropagation(); navigation.open(row, true) },
            }, h(IconPanelLeftOutlineRegular, { size: 13 }))
            return Tooltip ? h(Tooltip, { label: t('openAside'), side: 'top', delayMs: 400, portal: true }, btn) : btn
          }

          const renderDetailRow = row => {
            const label = rowDisplayName(row)
            const elapsed = row.running ? rowElapsedText(row, now) : ''
            const metaText = row.attention ? t(row.attention) : row.running ? elapsed : t('failed')
            const metaTone = row.attention ? 'warn' : row.running ? 'run' : 'error'
            return h('div', { key: row.id, className: 'sp-wait-row' },
              h('button', {
                type: 'button',
                className: 'sp-wait-row-main',
                'aria-label': tf('waitOpenAria', { name: label }),
                onClick: () => navigation.open(row),
              },
              h('span', { className: 'sp-wait-row-glyph', 'aria-hidden': true }, renderGlyph(row, 14)),
              h('span', { className: 'sp-wait-row-name', title: label }, label),
              row.model ? h('span', { className: 'sp-wait-model', title: row.model }, row.model) : null,
              lastFailure(row),
              metaText ? h('span', { className: 'sp-wait-row-meta', 'data-tone': metaTone }, metaText) : null),
              renderAsideAction(row))
          }

          const toggleExpand = () => {
            if (!expanded && typeof ctx.sessions.refreshProjections === 'function') {
              void ctx.sessions.refreshProjections(sessionId).catch(() => {})
            }
            setExpanded(v => !v)
          }

          if (waitState.active.length === 1) {
            const row = waitState.active[0]
            const label = rowDisplayName(row)
            const headline = row.attention ? t('waitAttentionSingle') : t('waitSingle')
            const elapsed = rowElapsedText(row, now)
            const hasFailed = waitState.failed.length > 0
            return h('section', {
              ref: dockRef,
              className: 'sp-dock',
              'aria-label': t('waitRegion'),
              'data-subagent-waiting-dock': '',
            },
            h('div', {
              className: 'sp-wait-card',
              'data-tone': waitState.tone,
              'data-running': waitState.running.length > 0 ? 'true' : undefined,
              'data-layout': 'single',
              'data-expanded': expanded || undefined,
            },
            h('div', { className: 'sp-wait-single' },
              h('button', {
                type: 'button',
                className: 'sp-wait-single-main',
                'aria-label': tf('waitOpenAria', { name: label }),
                onClick: () => navigation.open(row),
              },
              h('span', { className: 'sp-wait-glyph', 'aria-hidden': true }, renderGlyph(row, 14)),
              h('span', { className: 'sp-wait-copy' },
                h('span', { className: 'sp-wait-line1' },
                  renderLeadText(headline, !row.attention),
                  h('span', { className: 'sp-wait-sep', 'aria-hidden': true }, '·'),
                  h('span', { className: 'sp-wait-name', title: label }, label),
                  row.model ? h('span', { className: 'sp-wait-model', title: row.model }, row.model) : null),
                h('span', { className: 'sp-wait-line2' },
                  row.attention
                    ? (Tag
                      ? h(Tag, { tone: 'warning', className: 'sp-wait-ptag' }, t(row.attention))
                      : h('span', { className: 'sp-wait-tag', 'data-tone': 'warn' }, t(row.attention)))
                    : h('span', { className: 'sp-wait-hint', title: t('waitAutoResume') }, t('waitAutoResume')),
                  lastFailure(row),
                  waitState.doneCount > 0 ? h('span', { className: 'sp-wait-stat' }, tf('waitDoneSummary', { n: waitState.doneCount })) : null,
                  hasFailed ? h('span', { className: 'sp-wait-stat', 'data-tone': 'error' }, tf('waitFailedSummary', { n: waitState.failed.length })) : null)),
              elapsed ? h('span', { className: 'sp-wait-time', 'data-tone': row.attention ? 'warn' : 'run' }, elapsed) : null),
              h('div', { className: 'sp-wait-actions' },
                hasFailed ? h('button', {
                  type: 'button',
                  className: 'sp-wait-aside',
                  'aria-expanded': expanded,
                  'aria-label': expanded ? t('waitCollapse') : t('waitExpand'),
                  onClick: toggleExpand,
                }, renderChevron(expanded)) : null,
                renderAsideAction(row))),
            navigation.error,
            hasFailed && expanded ? h('div', { className: 'sp-wait-list' }, waitState.failed.map(renderDetailRow)) : null))
          }

          const headLabel = waitState.attention.length > 0 && waitState.running.length > 0
            ? tf('waitMixed', { a: waitState.attention.length, r: waitState.running.length })
            : waitState.attention.length > 0
              ? tf('waitAttentionMany', { n: waitState.attention.length })
              : tf('waitMany', { n: waitState.active.length })
          const totalElapsed = waitState.earliestSince > 0 ? formatElapsed(Math.max(0, now - waitState.earliestSince)) : ''
          const inlineRows = waitState.active.slice(0, narrow ? 2 : MAX_WAIT_CHIPS)
          const overflowCount = Math.max(0, waitState.active.length - inlineRows.length)
          const detailRows = [...waitState.active, ...waitState.failed]

          return h('section', {
            ref: dockRef,
            className: 'sp-dock',
            'aria-label': t('waitRegion'),
            'data-subagent-waiting-dock': '',
          },
          h('div', {
            className: 'sp-wait-card',
            'data-tone': waitState.tone,
            'data-running': waitState.running.length > 0 ? 'true' : undefined,
            'data-layout': 'multi',
            'data-expanded': expanded || undefined,
          },
          h('button', {
            type: 'button',
            className: 'sp-wait-head',
            'aria-expanded': expanded,
            'aria-label': expanded ? t('waitCollapse') : t('waitExpand'),
            onClick: toggleExpand,
          },
          h('span', { className: 'sp-wait-glyph', 'aria-hidden': true }, renderGlyph(waitState.active[0], 14)),
          renderLeadText(headLabel, waitState.attention.length === 0),
          waitState.doneCount > 0 ? h('span', { className: 'sp-wait-head-stat' }, tf('waitDoneSummary', { n: waitState.doneCount })) : null,
          waitState.failed.length > 0 ? h('span', { className: 'sp-wait-head-stat', 'data-tone': 'error' }, tf('waitFailedSummary', { n: waitState.failed.length })) : null,
          totalElapsed ? h('span', { className: 'sp-wait-time sp-wait-head-time', 'data-tone': waitState.attention.length > 0 ? 'warn' : 'run' }, totalElapsed) : null,
          h('span', { className: 'sp-wait-chev', 'aria-hidden': true }, renderChevron(expanded))),
          navigation.error,
          !expanded ? h('div', { className: 'sp-wait-chips-bar' },
            h('div', { className: 'sp-wait-chips' },
              inlineRows.map(row => {
                const label = rowDisplayName(row)
                const meta = row.attention ? t(row.attention) : rowElapsedText(row, now)
                const chipTone = row.attention ? 'warn' : 'run'
                const chipBtn = h('button', {
                  key: row.id,
                  type: 'button',
                  className: 'sp-wait-chip',
                  'data-tone': chipTone,
                  title: !Tooltip || narrow ? label : undefined,
                  'aria-label': tf('waitOpenAria', { name: label }),
                  onClick: () => navigation.open(row),
                },
                h('span', { className: row.attention ? 'sp-dot-warn' : 'sp-dot-run', 'aria-hidden': true }),
                h('span', { className: 'sp-wait-chip-name', title: !Tooltip || narrow ? row.name : undefined }, row.name),
                meta ? h('span', { className: 'sp-wait-chip-meta' }, meta) : null)
                const tip = [label, row.model, meta].filter(Boolean).join(' · ')
                return Tooltip && !narrow
                  ? h(Tooltip, { key: row.id, label: tip, side: 'top', delayMs: 450, portal: true }, chipBtn)
                  : chipBtn
              })),
            overflowCount > 0 ? h('button', {
              type: 'button',
              className: 'sp-wait-chip is-more',
              'aria-label': t('waitExpand'),
              onClick: toggleExpand,
            }, tf('waitMoreChips', { n: overflowCount })) : null) : null,
          expanded ? h(React.Fragment, null,
            h('div', { className: 'sp-wait-list' }, detailRows.map(renderDetailRow)),
            h('div', { className: 'sp-wait-foot' }, t('waitAutoResume'))) : null))
        }

        ctx.slots.inject('conversation.session.header.actions', () => ctx.slots.register({
          name: 'conversation.session.header.actions',
          id: NS,
          order: 20,
          locale: NS,
        }, SubagentPeekControl))
        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
          name: 'conversation.input.dock',
          id: NS,
          order: 35,
          locale: NS,
        }, SubagentWaitingDock))
      },
      _internal: { COPY, buildDescendantTree, selectWaitingDockState, orderSubtreesByPriority, selectVisibleRows, formatElapsed, formatAge },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.sp-pill{position:relative;display:inline-flex;align-items:center;gap:4px;height:28px;padding:0 8px;border:0;box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l4,var(--dsw-alias-border-l3));border-radius:var(--dsw-radius-sm,6px);background:none;color:var(--dsw-alias-label-secondary);font-family:var(--dsw-font-family,inherit);font-size:12px;line-height:18px;font-variant-numeric:tabular-nums;cursor:pointer;flex:none}
.sp-pill:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
@media (hover:hover){.sp-pill:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.sp-pill[aria-expanded=true]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.sp-pill[data-tone=warn]{box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-state-warn-primary) 60%,transparent);color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 7%,transparent)}
.sp-pill[data-tone=error]{box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-state-error-primary) 60%,transparent);color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 7%,transparent)}
.sp-dot-run{width:6px;height:6px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));flex:none;animation:sp-pulse 1.4s ease-in-out infinite}
.sp-dot-warn{width:6px;height:6px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-state-warn-primary);flex:none}
.sp-dot-err{width:6px;height:6px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-state-error-primary);flex:none}
.sp-dot-done{width:6px;height:6px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-state-success-primary);flex:none}
.sp-dot-idle{width:6px;height:6px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-border-l3);flex:none}
@keyframes sp-pulse{50%{opacity:.35}}
.sp-menu-list.sp-menu-list{width:336px;max-width:calc(100vw - 16px);max-height:min(480px,70dvh);overscroll-behavior:contain}
.sp-menu-head{display:flex;align-items:center;justify-content:space-between;padding:5px 8px;font-size:11px;font-weight:500;color:var(--dsw-alias-label-tertiary);border-bottom:.5px solid var(--dsw-alias-border-l1);margin-bottom:2px;font-variant-numeric:tabular-nums}
.sp-filters{display:flex;align-items:center;gap:6px;padding:0 14px 10px;overflow-x:auto;scrollbar-width:none;flex:none;-webkit-overflow-scrolling:touch}
.sp-filters::-webkit-scrollbar{display:none}
.sp-filters.is-compact{gap:4px;padding:4px 6px 6px;border-bottom:.5px solid var(--dsw-alias-border-l1);margin-bottom:2px}
.sp-chip{display:inline-flex;align-items:center;gap:5px;flex:none;height:30px;padding:0 10px;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-base));box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);font-family:var(--dsw-font-family,inherit);font-size:12px;line-height:16px;font-variant-numeric:tabular-nums;cursor:pointer;white-space:nowrap}
.sp-filters.is-compact .sp-chip{height:24px;padding:0 8px;font-size:11px;gap:4px}
.sp-chip[data-active=true]{background:var(--dsw-alias-interactive-bg-hover-solid,var(--dsw-alias-bg-layer-3));box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l4,var(--dsw-alias-border-l3));color:var(--dsw-alias-label-primary);font-weight:500}
.sp-chip[data-active=true][data-tone=warn]{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-state-warn-primary) 55%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent)}
.sp-chip[data-active=true][data-tone=error]{color:var(--dsw-alias-state-error-primary);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-state-error-primary) 55%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent)}
.sp-chip[data-active=true][data-tone=run]{color:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary)) 55%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary)) 10%,transparent)}
.sp-chip[data-active=true][data-tone=done]{color:var(--dsw-alias-state-success-primary);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-state-success-primary) 55%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 10%,transparent)}
.sp-chip:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@media (hover:hover){.sp-chip:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.sp-chip-dot{width:6px;height:6px;border-radius:50%;corner-shape:round;flex:none}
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
.sp-row-meta[data-tone=warn]{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));font-weight:500}
.sp-row-meta[data-tone=error]{color:var(--dsw-alias-state-error-primary);font-weight:500}
.sp-row-meta[data-tone=run]{color:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));font-weight:500}
.sp-row-aside{flex:none;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;padding:0;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;transition:opacity 100ms ease}
@media (hover:hover){.sp-row-aside{opacity:0}.sp-row:hover .sp-row-aside,.sp-row:focus-within .sp-row-aside{opacity:1}.sp-row-aside:hover{background:var(--dsw-alias-interactive-bg-hover-solid,var(--dsw-alias-bg-layer-2));color:var(--dsw-alias-label-primary)}}
.sp-sheet-root{padding:max(24px,var(--dsh-frame-overlay-top,24px)) 0 0;align-items:flex-end;justify-content:center}
.sp-sheet.sp-sheet{width:100%;max-width:100%;max-height:100%;margin-top:auto;padding:0;gap:0;border-radius:var(--dsw-radius-xl,16px) var(--dsw-radius-xl,16px) 0 0;border-top:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);animation:sp-sheet-in 180ms cubic-bezier(.2,.8,.2,1)}
@keyframes sp-sheet-in{from{transform:translateY(24px);opacity:.6}to{transform:none;opacity:1}}
.sp-sheet-handle{width:36px;height:4px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-border-l3);margin:8px auto 2px;flex:none}
.sp-sheet-head{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 12px 10px 16px;flex:none}
.sp-sheet-title-wrap{display:flex;align-items:center;gap:8px;min-width:0}
.sp-sheet-title{margin:0;font-size:15px;font-weight:600;line-height:22px;color:var(--dsw-alias-label-primary)}
.sp-sheet-count{display:inline-flex;align-items:center;justify-content:center;flex:none;min-width:22px;height:20px;padding:0 7px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:500;font-variant-numeric:tabular-nums}
.sp-sheet-close{flex:none;display:inline-flex;align-items:center;justify-content:center;width:36px;height:36px;padding:0;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer}
.sp-sheet-close:active{background:var(--dsw-alias-interactive-bg-hover)}
.sp-search-wrap{position:relative;display:flex;align-items:center;margin:0 14px 10px;flex:none}
.sp-search-field{width:100%}
.sp-search-field input{padding-right:32px}
.sp-search-field input::-webkit-search-cancel-button{display:none}
.sp-search-ico{position:absolute;left:11px;color:var(--dsw-alias-label-tertiary);pointer-events:none}
.sp-search-input{box-sizing:border-box;width:100%;height:38px;padding:0 36px 0 32px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family,inherit);font-size:14px;line-height:20px;appearance:none;-webkit-appearance:none}
.sp-search-input::-webkit-search-cancel-button{display:none}
.sp-search-input::placeholder{color:var(--dsw-alias-label-tertiary)}
.sp-search-input:focus{outline:none;border-color:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary))}
.sp-search-input:focus-visible{border-color:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));box-shadow:0 0 0 var(--dsw-focus-ring-width,2px) color-mix(in srgb,var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary)) 35%,transparent)}
.sp-search-clear{position:absolute;right:4px;display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer}
.sp-sheet-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;border-top:.5px solid var(--dsw-alias-border-l1);padding:6px 6px max(12px,env(safe-area-inset-bottom,0px))}
.sp-srow{display:flex;align-items:flex-start;gap:10px;width:100%;min-height:44px;padding:10px 10px;border:0;border-radius:var(--dsw-radius-md,10px);background:transparent;color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family,inherit);font-size:14px;line-height:20px;text-align:left;cursor:pointer}
.sp-srow:active:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.sp-srow:disabled{color:var(--dsw-alias-label-tertiary);cursor:default}
.sp-srow-dot{width:8px;height:8px;margin-top:6px}
.sp-srow-name{flex:1;min-width:0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;word-break:break-word}
.sp-srow-tag{flex:none;margin-top:1px}
.sp-srow-meta{flex:none;margin-top:1px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;white-space:nowrap}
.sp-srow-meta[data-tone]{padding:1px 7px;border-radius:999px;corner-shape:round;font-size:11px;font-weight:500}
.sp-srow-meta[data-tone=warn]{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent)}
.sp-srow-meta[data-tone=error]{color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 12%,transparent)}
.sp-srow-meta[data-tone=run]{color:var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary));background:color-mix(in srgb,var(--dsw-alias-state-business-primary,var(--dsw-alias-brand-primary)) 12%,transparent)}
.sp-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:24px 16px;color:var(--dsw-alias-label-tertiary);font-size:13px;text-align:center}
.sp-empty-reset{height:30px;padding:0 12px;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer}
.sp-dock{container-type:inline-size;box-sizing:border-box;flex:none;margin:0 auto;width:calc(100% - 2 * var(--dsh-composer-side-clearance,16px) - 4 * var(--dsh-composer-dock-inset,8px));max-width:calc(var(--dsh-composer-card-max-width,760px) - 4 * var(--dsh-composer-dock-inset,8px))}
.sp-wait-card{position:relative;isolation:isolate;overflow:hidden;border:0;border-radius:var(--dsw-radius-lg,12px);--dsw-elevation-stroke-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 34%,var(--dsw-alias-border-l1));box-shadow:var(--dsw-elevation-panel);color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family,inherit);--dsh-scrollbar-thumb:var(--dsw-alias-scrollbar-bg-l2);--dsh-scrollbar-thumb-hover:var(--dsw-alias-scrollbar-hover-l2)}
.sp-wait-card::before{content:'';position:absolute;z-index:-1;inset:0;border-radius:inherit;pointer-events:none;background:color-mix(in srgb,var(--dsw-alias-state-business-tertiary) 42%,var(--dsw-specific-menu,var(--dsw-alias-bg-base)));backdrop-filter:var(--dsw-menu-backdrop-filter)}
.sp-wait-card::after{content:'';position:absolute;top:0;left:0;right:0;height:2px;pointer-events:none;background:linear-gradient(90deg,transparent 0%,color-mix(in srgb,var(--dsw-alias-state-business-primary) 78%,transparent) 50%,transparent 100%);background-size:200% 100%;animation:none}
.sp-wait-card[data-running=true]::after{animation:sp-wait-sweep 2.4s ease-in-out infinite}
@keyframes sp-wait-sweep{0%{background-position:200% 0}100%{background-position:-200% 0}}
.sp-wait-card[data-tone=warn]{--dsw-elevation-stroke-color:var(--dsw-alias-state-warn-secondary)}
.sp-wait-card[data-tone=warn]::before{background:color-mix(in srgb,var(--dsw-alias-state-warn-tertiary) 52%,var(--dsw-specific-menu,var(--dsw-alias-bg-base)))}
.sp-wait-card[data-tone=warn]::after{background:var(--dsw-alias-state-warn-primary);opacity:.85;animation:none}
.sp-wait-single{display:flex;align-items:center;gap:4px;min-width:0;padding:4px 6px 4px 4px}
.sp-wait-single-main{display:flex;flex:1 1 auto;align-items:center;gap:10px;min-width:0;padding:4px 8px;border:0;border-radius:var(--dsw-radius-md,8px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background-color 120ms ease}
@media (hover:hover){.sp-wait-single-main:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.sp-wait-glyph{display:grid;flex:none;place-items:center;width:16px;height:16px}
.sp-wait-glyph [data-state=ongoing],.sp-wait-row-glyph [data-state=ongoing]{color:var(--dsw-alias-state-business-primary)}
.sp-wait-copy{display:flex;flex:1 1 auto;flex-direction:column;gap:1px;min-width:0}
.sp-wait-line1{display:flex;align-items:center;gap:6px;min-width:0;font-size:13px;line-height:20px}
.sp-wait-lead{flex:none;--dsw-alias-label-shimmer:var(--dsw-alias-label-deep-diving-shimmer);font-size:13px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-deep-diving);white-space:nowrap}
.sp-wait-head .sp-wait-lead{flex:0 1 auto;min-width:0;overflow:hidden}
.sp-wait-lead-content{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sp-wait-card[data-tone=warn] .sp-wait-lead{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.sp-wait-sep{flex:none;color:var(--dsw-alias-label-tertiary)}
.sp-wait-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500;color:var(--dsw-alias-label-primary)}
.sp-wait-model{flex:0 1 auto;min-width:0;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 6px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:18px}
.sp-wait-line2{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-tertiary)}
.sp-wait-hint{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sp-wait-ptag{flex:none}
.sp-wait-tag{flex:none;padding:0 6px;border-radius:999px;corner-shape:round;font-size:11px;font-weight:500;line-height:18px;white-space:nowrap}
.sp-wait-tag[data-tone=warn]{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 14%,transparent);color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.sp-wait-stat{flex:none;font-size:11px;line-height:18px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;white-space:nowrap}
.sp-wait-stat[data-tone=error],.sp-wait-head-stat[data-tone=error]{color:var(--dsw-alias-state-error-primary);font-weight:500}
.sp-wait-time{flex:none;font-size:12px;font-weight:500;line-height:18px;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--dsw-alias-label-secondary)}
.sp-wait-time[data-tone=run]{color:var(--dsw-alias-state-business-primary)}
.sp-wait-time[data-tone=warn]{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.sp-wait-actions{display:inline-flex;flex:none;align-items:center;gap:2px}
.sp-wait-aside{display:inline-flex;flex:none;align-items:center;justify-content:center;width:26px;height:26px;padding:0;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
@media (hover:hover){.sp-wait-aside:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.sp-wait-head{display:flex;align-items:center;gap:8px;width:100%;min-height:36px;padding:6px 12px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background-color 120ms ease}
@media (hover:hover){.sp-wait-head:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.sp-wait-head-stat{flex:none;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;white-space:nowrap}
.sp-wait-head-time{margin-left:auto}
.sp-wait-chev{display:grid;flex:none;place-items:center;width:16px;height:16px;color:var(--dsw-alias-label-tertiary)}
.sp-wait-head-time + .sp-wait-chev{margin-left:0}
.sp-wait-head:not(:has(.sp-wait-head-time)) .sp-wait-chev{margin-left:auto}
.sp-wait-chips-bar{display:flex;align-items:center;gap:6px;padding:0 12px 8px;min-width:0}
.sp-wait-chips{display:flex;flex:1 1 auto;min-width:0;align-items:center;gap:6px;padding-right:16px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;mask-image:linear-gradient(to right,#000 0,#000 calc(100% - 18px),transparent 100%);-webkit-mask-image:linear-gradient(to right,#000 0,#000 calc(100% - 18px),transparent 100%)}
.sp-wait-chips::-webkit-scrollbar{display:none}
.sp-wait-chip{display:inline-flex;flex:none;align-items:center;gap:5px;max-width:210px;height:24px;padding:0 8px;border:0;border-radius:999px;corner-shape:round;background:color-mix(in srgb,var(--dsw-alias-bg-base) 72%,transparent);box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;line-height:16px;cursor:pointer;transition:background-color 120ms ease}
.sp-wait-chip[data-tone=warn]{box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-state-warn-primary) 55%,transparent);color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.sp-wait-chip.is-more{flex:none;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
@media (hover:hover){.sp-wait-chip:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.sp-wait-chip-name{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sp-wait-chip-meta{flex:none;font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;white-space:nowrap}
.sp-wait-chip[data-tone=warn] .sp-wait-chip-meta{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));font-weight:500}
.sp-wait-list{display:flex;flex-direction:column;gap:2px;max-height:min(32dvh,220px);padding:4px 6px 6px;overflow-y:auto;overscroll-behavior:contain;border-top:.5px solid var(--dsw-alias-border-l1)}
.sp-wait-row{display:flex;align-items:center;gap:4px;min-width:0;border-radius:var(--dsw-radius-sm,6px)}
@media (hover:hover){.sp-wait-row:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.sp-wait-row-main{display:flex;flex:1 1 auto;align-items:center;gap:8px;min-width:0;min-height:30px;padding:4px 6px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:inherit;font:inherit;font-size:13px;line-height:18px;text-align:left;cursor:pointer}
.sp-wait-row-glyph{display:grid;flex:none;place-items:center;width:14px;height:14px}
.sp-wait-row-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary)}
.sp-wait-row-meta{flex:none;font-size:11px;line-height:16px;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--dsw-alias-label-tertiary)}
.sp-wait-row-meta[data-tone=run]{color:var(--dsw-alias-state-business-primary);font-weight:500}
.sp-wait-row-meta[data-tone=warn]{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));font-weight:500}
.sp-wait-row-meta[data-tone=error]{color:var(--dsw-alias-state-error-primary);font-weight:500}
.sp-wait-foot{padding:4px 12px 7px;border-top:.5px solid var(--dsw-alias-border-l1);font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.sp-wait-single-main:focus-visible,.sp-wait-head:focus-visible,.sp-wait-chip:focus-visible,.sp-wait-row-main:focus-visible,.sp-wait-aside:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-1px}
@container (max-width:460px){.sp-wait-line1{flex-wrap:wrap;row-gap:2px}.sp-wait-sep,.sp-wait-model{display:none}.sp-wait-name{flex:1 0 100%}.sp-wait-head{padding:6px 10px;gap:6px}.sp-wait-chips{padding:0 10px 8px}}
@container (max-width:420px){.sp-wait-head-stat:not([data-tone=error]){display:none}.sp-wait-hint{display:none}[data-event-notice-kind="subagent-settled"] button[aria-controls]>span[aria-hidden]:not(:first-child),[data-event-notice-kind="subagent-settled"] button[aria-controls]>span[aria-hidden]:not(:first-child)+span,[data-event-notice-kind="acp-delivery"] button[aria-controls]>span[aria-hidden]:not(:first-child),[data-event-notice-kind="acp-delivery"] button[aria-controls]>span[aria-hidden]:not(:first-child)+span,[data-event-notice-kind="agent-message"] button[aria-controls]>span[aria-hidden]:not(:first-child),[data-event-notice-kind="agent-message"] button[aria-controls]>span[aria-hidden]:not(:first-child)+span{display:none}}
[data-event-notice][data-event-notice-kind="subagent-settled"],[data-event-notice][data-event-notice-kind="acp-delivery"],[data-event-notice][data-event-notice-kind="agent-message"]{container-type:inline-size}
@media (max-width:600px){.sp-wait-head-stat:not([data-tone=error]){display:none}.sp-wait-hint{display:none}[data-event-notice][data-event-notice-kind="subagent-settled"] button[aria-controls]>span[aria-hidden]:not(:first-child),[data-event-notice][data-event-notice-kind="subagent-settled"] button[aria-controls]>span[aria-hidden]:not(:first-child)+span,[data-event-notice][data-event-notice-kind="acp-delivery"] button[aria-controls]>span[aria-hidden]:not(:first-child),[data-event-notice][data-event-notice-kind="acp-delivery"] button[aria-controls]>span[aria-hidden]:not(:first-child)+span,[data-event-notice][data-event-notice-kind="agent-message"] button[aria-controls]>span[aria-hidden]:not(:first-child),[data-event-notice][data-event-notice-kind="agent-message"] button[aria-controls]>span[aria-hidden]:not(:first-child)+span{display:none}}
@media (max-width:768px),(pointer:coarse){.sp-wait-card::before{background:color-mix(in srgb,var(--dsw-alias-state-business-tertiary) 32%,var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-base)));backdrop-filter:none;-webkit-backdrop-filter:none}.sp-wait-card[data-tone=warn]::before{background:color-mix(in srgb,var(--dsw-alias-state-warn-tertiary) 45%,var(--dsw-alias-bg-layer-1,var(--dsw-alias-bg-base)))}}
@media (max-width:768px){.sp-menu-list.sp-menu-list{width:min(336px,calc(100vw - 16px))}.sp-sheet-head{padding:6px 10px 8px 14px}.sp-search-wrap{margin:0 12px 8px}.sp-filters{padding:0 12px 8px}}
@media (pointer:coarse){.sp-pill{height:28px;min-height:28px;padding:0 8px;gap:4px;font-size:12px}.sp-pill::after{content:'';position:absolute;inset:-4px 0}.sp-chip{min-height:36px}.sp-row-aside,.sp-search-clear{width:36px;height:36px}.sp-empty-reset{min-height:36px}.sp-search-input,.sp-search-wrap input{font-size:16px}.sp-wait-chip{height:30px;padding:0 10px}.sp-wait-aside{width:32px;height:32px}.sp-wait-row-main{min-height:38px}}
@media (prefers-reduced-motion:reduce){.sp-dot-run,.sp-sheet.sp-sheet{animation:none}.sp-wait-card::after,.sp-wait-card[data-running=true]::after{animation:none;background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 45%,transparent)}.sp-row-aside,.sp-wait-single-main,.sp-wait-aside,.sp-wait-head,.sp-wait-chip{transition:none}}
html[data-sp-hidden] .sp-dot-run,html[data-sp-hidden] .sp-wait-card[data-running=true]::after{animation-play-state:paused}
` },
    },
  }),
})
