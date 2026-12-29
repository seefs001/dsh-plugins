window.__ModuleLoader__.load({
  id: 'dsh-artifacts',
  factory(require) {
    const React = require('react')
    const { createElement: h, useState, useEffect, useSyncExternalStore } = React
    const {
      Button, Input, SegmentedTabs, Tag, Toast, Tooltip,
      relativeTime, writeClipboard,
      IconChevronDownOutlineRegular, IconChevronUpOutlineRegular,
      IconCloseOutlineRegular, IconDatabaseOutlineRegular,
      IconInfoOutlineRegular, IconLinkOutlineRegular, IconRefreshOutlineRegular,
      IconRightUpOutlineRegular, IconSearchOutlineRegular, IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')

    const PANEL_ID = 'artifacts'
    const TAB = 'dsh-artifacts'
    const MAX_CHANNELS = 32
    const TURN_FOLD_LIMIT = 4
    const DELIVERY_TOOLS = new Set([
      'artifact_present', 'cos_artifact', 'dsh_propose', 'dsh_act',
      'codemode', 'dsh_mcp', 'mcp__dsh_tools__artifact_present',
    ])
    const valid = id => typeof id === 'string' && /^[\w-]{1,160}$/.test(id)

    const zh = {
      panelTitle: '作品',
      hubTitle: '叠作作品',
      preparing: '正在准备…',
      opening: '正在打开…',
      retry: '重试',
      refresh: '刷新',
      close: '关闭',
      open: '打开',
      openOnWeb: '在网站打开',
      openDirect: '直接打开作品',
      openDirectHint: '按回车或点击打开',
      viewDeliveries: '查看叠作会话作品',
      scopeLabel: '作品范围',
      scopeSession: '本会话',
      scopeProject: '当前项目',
      scopeRecent: '全部最近',
      searchPlaceholder: '搜索标题、任务，或粘贴作品 ID / 链接按回车打开',
      clearSearch: '清除搜索',
      emptySession: '当前会话还没有交付的作品。试试让助手「把这次分析做成交互图」。',
      emptyProject: '当前项目还没有交付记录。切换范围或直接粘贴 Foldwork 作品 ID 打开。',
      emptyRecent: '还没有任何交付记录。让助手创作并交付，或粘贴 Foldwork 作品 ID 直接查看。',
      emptySearch: '没有匹配的交付记录。可直接粘贴有效的作品 ID 或本站链接打开。',
      foldwork: '叠作',
      inReview: '待审阅',
      live: '实时',
      deliveredPrefix: '交付版 v',
      versionShort: 'v',
      historyCount: '次交付',
      dataReqPrefix: '请求 ',
      dataReqSuffix: ' 项数据',
      moreToggleExpand: '展开其余 ',
      moreToggleSuffix: ' 件作品',
      moreToggleCollapse: '收起',
      mcpUnconfiguredTitle: '尚未配置 Foldwork 服务地址',
      mcpUnconfiguredBody: '设置 SEEFS_ARTIFACTS_URL 后可在对话中创作与续改。现在仍可粘贴作品 ID 或链接直接预览。',
      mcpAuthTitle: '连接 Foldwork 账号以启用创作',
      mcpAuthBody: '前往「插件 → 叠作 Foldwork」完成授权后，助手即可读取、新建和修改作品。',
      mcpConnectingTitle: '正在连接 Foldwork 服务…',
      mcpConnectingBody: '连接完成后即可在对话中创作与续改，已交付的作品现在可以直接查看。',
      mcpDisconnectedTitle: 'Foldwork MCP 当前未连接',
      mcpDisconnectedBody: '请检查 Foldwork 服务状态或在插件页重新连接，不影响查看已交付作品。',
      jumpTask: '在任务板查看关联任务',
      jumpSession: '跳转到来源会话',
      taskUnavailable: '未启用任务板插件，已复制任务编号',
      copiedLink: '已复制作品链接',
      copiedId: '已复制作品 ID',
      copyFailed: '复制失败',
      timeNow: '刚刚',
      timeMin: ' 分钟前',
      timeHour: ' 小时前',
      timeDay: ' 天前',
      timeMonth: ' 个月前',
      timeYear: ' 年前',
      errorTitle: '未能加载交付记录',
    }
    const en = {
      panelTitle: 'Artifacts',
      hubTitle: 'Foldwork Artifacts',
      preparing: 'Preparing…',
      opening: 'Opening…',
      retry: 'Retry',
      refresh: 'Refresh',
      close: 'Close',
      open: 'Open',
      openOnWeb: 'Open on web',
      openDirect: 'Open artifact directly',
      openDirectHint: 'Press Enter or click to open',
      viewDeliveries: 'View Foldwork deliveries',
      scopeLabel: 'Artifact scope',
      scopeSession: 'This chat',
      scopeProject: 'Project',
      scopeRecent: 'All recent',
      searchPlaceholder: 'Filter by title or task, or paste artifact ID / URL and press Enter',
      clearSearch: 'Clear search',
      emptySession: 'No deliveries in this chat yet. Ask your assistant to turn this analysis into an interactive diagram.',
      emptyProject: 'No deliveries in this project yet. Switch scope or paste a Foldwork artifact ID to view.',
      emptyRecent: 'No deliveries yet. Ask your assistant to create an artifact, or paste an ID to inspect.',
      emptySearch: 'No matching deliveries. Paste a valid artifact ID or site link to open directly.',
      foldwork: 'Foldwork',
      inReview: 'In review',
      live: 'Live',
      deliveredPrefix: 'Delivered v',
      versionShort: 'v',
      historyCount: ' deliveries',
      dataReqPrefix: '',
      dataReqSuffix: ' data requests',
      moreToggleExpand: 'Show ',
      moreToggleSuffix: ' more artifacts',
      moreToggleCollapse: 'Show less',
      mcpUnconfiguredTitle: 'Foldwork server URL not configured',
      mcpUnconfiguredBody: 'Set SEEFS_ARTIFACTS_URL to author artifacts in chat. You can still paste an ID or link to preview.',
      mcpAuthTitle: 'Connect Foldwork to enable authoring',
      mcpAuthBody: 'Open Plugins → Foldwork to authorize so the assistant can read, create and edit artifacts.',
      mcpConnectingTitle: 'Connecting to Foldwork…',
      mcpConnectingBody: 'Authoring will be ready once connected. Previously delivered artifacts remain viewable.',
      mcpDisconnectedTitle: 'Foldwork MCP is currently disconnected',
      mcpDisconnectedBody: 'Check the Foldwork server or reconnect in Plugins. Existing deliveries remain viewable.',
      jumpTask: 'Open linked task in Task Board',
      jumpSession: 'Jump to source session',
      taskUnavailable: 'Task Board is unavailable, task reference copied',
      copiedLink: 'Artifact link copied',
      copiedId: 'Artifact ID copied',
      copyFailed: 'Copy failed',
      timeNow: 'Just now',
      timeMin: 'm ago',
      timeHour: 'h ago',
      timeDay: 'd ago',
      timeMonth: 'mo ago',
      timeYear: 'y ago',
      errorTitle: 'Could not load deliveries',
    }

    function formatRelTime(ts, dict) {
      if (!Number.isFinite(ts) || ts <= 0) return ''
      if (typeof relativeTime !== 'function') return ''
      const rel = relativeTime(ts, Date.now())
      if (!rel || typeof rel !== 'object') return ''
      if (rel.unit === 'now') return dict.timeNow
      if (rel.unit === 'minutes') return rel.n + dict.timeMin
      if (rel.unit === 'hours') return rel.n + dict.timeHour
      if (rel.unit === 'days') return rel.n + dict.timeDay
      if (rel.unit === 'months') return rel.n + dict.timeMonth
      return rel.n + dict.timeYear
    }

    async function request(action, data, signal) {
      const response = await fetch('artifacts/op', {
        method: 'POST', signal, headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action, ...data }),
      })
      const value = await response.json()
      if (!response.ok) throw new Error(value.error || 'HTTP ' + response.status)
      return value
    }

    function parseArtifactInput(origin, raw) {
      const text = typeof raw === 'string' ? raw.trim() : ''
      if (!text) return null
      if (valid(text)) return { id: text, rev: undefined }
      let url = null
      try { url = new URL(text) } catch { return null }
      if (!origin || url.origin !== origin || url.username || url.password) return null
      const match = /^\/a\/([\w-]{1,160})\/?$/.exec(url.pathname)
      if (!match) return null
      const revisions = url.searchParams.getAll('revision')
      if (!revisions.length) return { id: match[1], rev: undefined }
      if (revisions.length !== 1 || !/^[1-9]\d*$/.test(revisions[0])) return null
      const rev = Number(revisions[0])
      return Number.isSafeInteger(rev) ? { id: match[1], rev } : null
    }

    function Mark({ size = 18 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 20 20', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.25, strokeLinejoin: 'round', strokeLinecap: 'round', 'aria-hidden': true,
      }, h('path', { d: 'M2 6 10 2l8 4-8 4zM10 2l.6 4.5L18 6M2 10l8 4 8-4M2 14l8 4 8-4' }))
    }

    function getPanelNavBus() {
      const root = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : null)
      if (!root) return null
      const key = Symbol.for('dsh-plugins.panel-nav.v1')
      if (!root[key]) {
        let seq = 0
        const latest = new Map()
        const listeners = new Map()
        root[key] = {
          version: 1,
          navigate(panelId, target = null) {
            if (typeof panelId !== 'string' || !panelId) return { seq: 0, handled: false }
            seq += 1
            const entry = { panelId, target: target && typeof target === 'object' ? { ...target } : null, seq, ts: Date.now() }
            latest.set(panelId, entry)
            let handled = false
            const set = listeners.get(panelId)
            if (set) {
              for (const fn of Array.from(set)) {
                try {
                  if (fn(entry) === true) handled = true
                } catch {}
              }
            }
            return { seq, handled }
          },
          peek(panelId) {
            return latest.get(panelId) ?? null
          },
          subscribe(panelId, fn) {
            if (typeof panelId !== 'string' || !panelId || typeof fn !== 'function') return () => {}
            let set = listeners.get(panelId)
            if (!set) { set = new Set(); listeners.set(panelId, set) }
            set.add(fn)
            return () => {
              set.delete(fn)
              if (set.size === 0) listeners.delete(panelId)
            }
          },
        }
      }
      return root[key]
    }

    function activeSession(ctx) {
      const sessions = ctx.get?.('sessions')
      const id = sessions?.activeSessionId?.getSnapshot?.()
      if (id) return id
      const main = Object.values(sessions?.list?.getSnapshot?.()?.byId || {}).filter(s => s.retainedBy?.mainView)
      return main.length === 1 ? main[0].id : null
    }

    function resolveSessionTitle(ctx, sid, fallback) {
      if (!sid) return ''
      const row = ctx.get?.('sessions')?.list?.getSnapshot?.()?.byId?.[sid]
      const title = row?.projections?.values?.title || row?.title || fallback || ''
      return typeof title === 'string' ? title.trim() : ''
    }

    function channel(sessionId) {
      const listeners = new Set()
      let state = null
      let pending = null
      let gen = 0
      function refresh(delivered) {
        if (listeners.size === 0 && typeof delivered !== 'function') {
          state = null
          return
        }
        gen += 1
        const token = gen
        pending?.abort()
        const controller = new AbortController()
        pending = controller
        const update = value => {
          if (controller.signal.aborted || token !== gen) return
          if (listeners.size === 0) {
            state = null
            return
          }
          state = value
          listeners.forEach(fn => fn())
        }
        request('info', sessionId ? { sessionId } : {}, controller.signal).then(value => {
          if (pending === controller) pending = null
          update(value)
          if (controller.signal.aborted || token !== gen) return
          if (typeof delivered === 'function') delivered(value.items?.[0])
        }, error => {
          if (pending === controller) pending = null
          if (controller.signal.aborted || token !== gen) return
          update({ error })
        })
      }
      return {
        refresh,
        idle: () => listeners.size === 0,
        read: () => state,
        subscribe(fn) {
          listeners.add(fn)
          if (listeners.size === 1) refresh()
          return () => {
            listeners.delete(fn)
            if (!listeners.size) {
              pending?.abort()
              pending = null
              state = null
            }
          }
        },
      }
    }

    function deliveryTarget({ id, rev, updatedAt, entityId, title, sessionId }) {
      const target = {
        id,
        rev: Number.isSafeInteger(rev) && rev > 0 ? rev : undefined,
        updatedAt,
      }
      if (entityId) target.entityId = entityId
      if (title) target.title = title
      if (sessionId) target.sessionId = sessionId
      return target
    }

    function resolveItem(info, selection) {
      if (!selection?.id) return selection
      const revision = selection.live ? undefined : selection.rev
      const pools = [info?.items || [], info?.projectItems || [], info?.recentItems || []]
      for (const rows of pools) {
        const exact = rows.find(row => row.id === selection.id && (
          selection.updatedAt ? row.updatedAt === selection.updatedAt : (!revision || row.rev === revision)
        ))
        if (exact) return exact
      }
      for (const rows of pools) {
        const latest = rows.find(row => row.id === selection.id)
        if (latest) return { ...latest, rev: revision ?? latest.rev }
      }
      return selection
    }

    function groupArtifacts(rows) {
      const byId = new Map()
      for (const row of rows || []) {
        let group = byId.get(row.id)
        if (!group) {
          group = { id: row.id, latest: row, entries: [], revisions: [] }
          byId.set(row.id, group)
        }
        group.entries.push(row)
        if (Number.isSafeInteger(row.rev) && row.rev > 0 && !group.revisions.some(r => r.rev === row.rev)) {
          group.revisions.push(row)
        }
      }
      return [...byId.values()]
    }

    function filterGroups(groups, query, ctx) {
      const q = query.trim().toLowerCase()
      if (!q) return groups
      return groups.filter(({ latest }) => {
        const sessionTitle = ctx ? resolveSessionTitle(ctx, latest.sessionId, latest.sessionTitle) : latest.sessionTitle
        const hay = [
          latest.title,
          latest.id,
          latest.task?.identifier,
          latest.task?.title,
          latest.taskId,
          sessionTitle,
          latest.projectName,
        ].filter(Boolean).join(' ').toLowerCase()
        return hay.includes(q)
      })
    }

    function TaskChip({ item, dict, onOpenTask }) {
      if (!item.taskId && !item.task) return null
      const code = item.task?.identifier || item.taskId
      const title = item.task?.title ? code + ' · ' + item.task.title : dict.jumpTask
      return h(Tooltip, { label: title, side: 'top', portal: true },
        h('button', {
          type: 'button',
          className: 'sfa-meta-chip',
          onClick: e => {
            e.stopPropagation()
            onOpenTask(item.task?.id || item.taskId, code)
          },
        }, h(IconLinkOutlineRegular, { size: 11 }), h('span', null, code)))
    }

    function DeliveryCard({ item, revisions, dict, showSession, showProject, onOpen, onOpenLive, onOpenTask, onOpenSession }) {
      const target = deliveryTarget(item)
      const rel = formatRelTime(item.updatedAt, dict)
      const sourceCount = item.sources?.length || 0
      const taskChip = h(TaskChip, { item, dict, onOpenTask })
      const multiRev = Array.isArray(revisions) && revisions.length > 1
      const titleText = item.title || item.id
      const hasSub = Boolean(rel || (showProject && item.projectName) || sourceCount > 0)
      const hasFoot = Boolean((showSession && item.sessionId) || taskChip || multiRev)
      return h('div', { className: 'sfa-card' },
        h('button', {
          type: 'button',
          className: 'sfa-card-hit',
          'aria-label': titleText + ' · ' + dict.open,
          onClick: () => onOpen(target),
        },
        h('span', { className: 'sfa-card-tile', 'aria-hidden': true }, h(Mark, { size: 18 })),
        h('span', { className: 'sfa-card-body' },
          h('span', { className: 'sfa-card-head' },
            h('span', { className: 'sfa-card-title', title: titleText }, titleText),
            h('span', { className: 'sfa-card-badges' },
              item.reviewStatus === 'in-review' && h(Tag, { tone: 'warning' }, dict.inReview),
              target.rev
                ? h(Tag, { tone: 'outline' }, dict.versionShort + target.rev)
                : h(Tag, { tone: 'info' }, dict.live))),
          hasSub && h('span', { className: 'sfa-card-meta' },
            rel && h('span', null, rel),
            showProject && item.projectName && h('span', null, item.projectName),
            sourceCount > 0 && h('span', { className: 'sfa-meta-data' },
              h(IconDatabaseOutlineRegular, { size: 11 }),
              dict.dataReqPrefix + sourceCount + dict.dataReqSuffix))),
        h('span', { className: 'sfa-card-open', 'aria-hidden': true }, dict.open)),
        hasFoot && h('div', { className: 'sfa-card-foot' },
          showSession && item.sessionId && h('button', {
            type: 'button',
            className: 'sfa-meta-chip',
            onClick: () => onOpenSession(item.sessionId),
          }, h('span', null, item.sessionTitle || dict.jumpSession)),
          taskChip,
          multiRev && h('div', { className: 'sfa-rev-strip' },
            revisions.slice(0, 5).map(entry => h('button', {
              key: entry.rev + ':' + entry.updatedAt,
              type: 'button',
              className: 'sfa-rev-pill',
              onClick: () => onOpen(deliveryTarget(entry)),
            }, dict.versionShort + entry.rev)),
            onOpenLive && h('button', {
              type: 'button',
              className: 'sfa-rev-pill sfa-rev-live',
              onClick: () => onOpenLive(item),
            }, dict.live))))
    }

    function McpNotice({ mcp, dict }) {
      if (!mcp || mcp.connected) return null
      let title = dict.mcpDisconnectedTitle
      let body = dict.mcpDisconnectedBody
      let tone = 'warning'
      if (mcp.state === 'unconfigured') {
        title = dict.mcpUnconfiguredTitle
        body = dict.mcpUnconfiguredBody
        tone = 'info'
      } else if (mcp.state === 'connecting') {
        title = dict.mcpConnectingTitle
        body = dict.mcpConnectingBody
        tone = 'info'
      } else if (mcp.needsAuth) {
        title = dict.mcpAuthTitle
        body = dict.mcpAuthBody
        tone = 'warning'
      }
      return h('div', { className: 'sfa-banner', 'data-tone': tone, role: 'status' },
        tone === 'warning'
          ? h(IconWarningTriangleOutlineRegular, { size: 15, className: 'sfa-banner-icon' })
          : h(IconInfoOutlineRegular, { size: 15, className: 'sfa-banner-icon' }),
        h('div', { className: 'sfa-banner-copy' },
          h('strong', null, title),
          h('span', null, body)))
    }

    const Viewer = React.lazy?.(() => require.async('./client.viewer.js').then(mod => ({ default: mod.Viewer })))

    return {
      inject: ['slots', 'locale', 'layout', 'remote', 'remote:commands', 'remote:session', 'theme'],
      apply(ctx) {
        const isZh = () => ctx.locale.getSnapshot().active.startsWith('zh')
        const label = () => isZh() ? zh.panelTitle : en.panelTitle
        const useZh = () => useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot().active).startsWith('zh')
        const channels = new Map()
        const listeners = new Set()
        let side = null
        let selected = null
        let lastNavSeq = 0
        let openId = 0
        let openRightTimer = null

        const cancelOpenInRight = () => {
          if (openRightTimer !== null) {
            clearTimeout(openRightTimer)
            openRightTimer = null
          }
        }
        ctx.effect(() => cancelOpenInRight)

        const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn) }
        const emitSelected = next => {
          selected = next
          listeners.forEach(fn => fn())
        }
        const main = target => {
          cancelOpenInRight()
          emitSelected({ ...target, openId: ++openId })
          ctx.layout.selectPanel(PANEL_ID)
        }
        const tryOpenTab = target => {
          if (!side) return false
          try {
            side.openTab(TAB, { params: target })
            return true
          } catch {
            return false
          }
        }
        const openInRight = params => {
          cancelOpenInRight()
          if (!side) return false
          const runId = ++openId
          const target = { ...params, openId: runId }
          if (target.sessionId && activeSession(ctx) !== target.sessionId) {
            ctx.get?.('uiWorkspace')?.openSession?.(target.sessionId)
          }
          emitSelected(null)
          ctx.layout.selectPanel(null)
          if (tryOpenTab(target)) return true
          let tries = 0
          const schedule = () => {
            openRightTimer = null
            if (!side || openId !== runId) return
            if (tryOpenTab(target)) return
            tries += 1
            if (tries < 20) openRightTimer = setTimeout(schedule, 40)
          }
          openRightTimer = setTimeout(schedule, 0)
          return true
        }
        const open = params => {
          cancelOpenInRight()
          const target = { ...params, openId: ++openId }
          const active = activeSession(ctx)
          if (!params.inMain && side && target.sessionId && (!active || active === target.sessionId) && tryOpenTab(target)) {
            return
          }
          main(target)
        }
        const openSession = sid => {
          if (!sid) return
          cancelOpenInRight()
          ctx.get?.('uiWorkspace')?.openSession?.(sid)
          ctx.layout.selectPanel(null)
        }
        const bus = getPanelNavBus()
        const handlePanelNav = entry => {
          if (!entry || entry.seq <= lastNavSeq) return false
          const target = entry.target
          if (target?.artifactId && !valid(target.artifactId)) return false
          lastNavSeq = entry.seq
          main({
            id: target?.artifactId,
            rev: Number.isSafeInteger(target?.rev) && target.rev > 0 ? target.rev : undefined,
            sessionId: target?.sessionId || activeSession(ctx),
          })
          return true
        }
        if (bus) {
          ctx.effect(() => bus.subscribe(PANEL_ID, handlePanelNav))
          const pendingNav = bus.peek(PANEL_ID)
          if (pendingNav && Date.now() - pendingNav.ts < 5000) handlePanelNav(pendingNav)
        }

        ctx.on('command/executed', (sessionId, name, result) => {
          if (name !== 'artifact' || result.kind !== 'success') return
          const match = /\/a\/([\w-]{1,160})(?:\?revision=([1-9]\d*))?$/.exec(result.text)
          open({ sessionId, id: match?.[1], rev: match?.[2] ? Number(match[2]) : undefined })
        })

        function getChannel(sessionId) {
          const key = sessionId || '__global__'
          if (channels.has(key)) {
            const existing = channels.get(key)
            channels.delete(key)
            channels.set(key, existing)
            return existing
          }
          if (channels.size >= MAX_CHANNELS) {
            for (const [oldKey, oldCh] of channels) {
              if (oldCh.idle()) {
                channels.delete(oldKey)
                break
              }
            }
          }
          const created = channel(sessionId || '')
          channels.set(key, created)
          return created
        }

        function useDeliveries(sessionId) {
          const ch = getChannel(sessionId)
          return useSyncExternalStore(ch.subscribe, ch.read)
        }

        ctx.effect(() => {
          const sessions = ctx.get?.('sessions')
          if (!sessions?.binding) return
          let feed = null
          let off = null
          function bind() {
            const sessionId = activeSession(ctx)
            const next = sessionId && sessions.binding(sessionId)?.eventSource
            if (next === feed) return
            off?.()
            feed = next
            if (!feed) return
            let opened = null
            let turnHadDeliveryTool = false
            const calls = new Set()
            off = feed.subscribe(() => {
              const { change } = feed.getSnapshot()
              if (change.kind === 'replace') {
                turnHadDeliveryTool = false
                calls.clear()
                const existing = channels.get(sessionId)
                if (existing && !existing.idle()) existing.refresh()
                return
              }
              if (change.kind !== 'append') return
              for (const { event } of change.entries) {
                const { type, data } = event
                if (type === 'tool/call') {
                  if (DELIVERY_TOOLS.has(data.name)) {
                    turnHadDeliveryTool = true
                    calls.add(data.callId)
                  }
                  continue
                }
                if (type === 'tool/ptc-dispatch' && DELIVERY_TOOLS.has(data.name)) {
                  turnHadDeliveryTool = true
                }
                const delivery = type === 'tool/ptc-dispatch'
                  ? DELIVERY_TOOLS.has(data.name) && !data.isError
                  : type === 'tool/result' && calls.delete(data.message?.toolCallId) && !data.message?.isError
                const isToolTurnEnd = type === 'turn/end' && turnHadDeliveryTool
                if (type === 'turn/end') {
                  turnHadDeliveryTool = false
                  calls.clear()
                }
                if (!delivery && !isToolTurnEnd) continue
                const ch = getChannel(sessionId)
                ch.refresh(item => {
                  if (!item || (!delivery && item.turn !== data.turn) || opened === item.updatedAt) return
                  opened = item.updatedAt
                  if (feed === next && !document.hidden && valid(item.id) && activeSession(ctx) === sessionId) {
                    open({ ...deliveryTarget(item), sessionId })
                  }
                })
              }
            })
          }
          const list = sessions.list.subscribe(bind)
          const active = sessions.activeSessionId?.subscribe(bind)
          bind()
          return () => { list(); active?.(); off?.(); feed = null }
        })

        function Turn({ sessionId, turn }) {
          const zhNow = useZh()
          const dict = zhNow ? zh : en
          const info = useDeliveries(sessionId)
          const [expanded, setExpanded] = useState(false)
          const items = (info?.items || []).filter(row => row.turn === turn.turn)
          if (!items.length) return null
          const foldable = items.length > TURN_FOLD_LIMIT
          const visible = foldable && !expanded ? items.slice(0, TURN_FOLD_LIMIT) : items
          const openTask = (taskId, code) => {
            const res = getPanelNavBus()?.navigate('task-board', { taskId })
            if (!res?.handled) void writeClipboard?.(code || taskId)
          }
          return h('div', { className: 'sfa-turn-wrap' },
            h('div', { className: 'sfa-turn-grid', 'data-single': items.length === 1 ? 'true' : undefined },
              visible.map(item => h(DeliveryCard, {
                key: item.id + ':' + item.updatedAt,
                item,
                dict,
                showSession: false,
                showProject: false,
                onOpen: target => open({ ...target, sessionId }),
                onOpenTask: openTask,
                onOpenSession: openSession,
              }))),
            foldable && h('button', {
              type: 'button',
              className: 'sfa-turn-toggle',
              'aria-expanded': expanded,
              onClick: () => setExpanded(v => !v),
            },
            h('span', null, expanded
              ? dict.moreToggleCollapse
              : dict.moreToggleExpand + (items.length - TURN_FOLD_LIMIT) + dict.moreToggleSuffix),
            expanded ? h(IconChevronUpOutlineRegular, { size: 14 }) : h(IconChevronDownOutlineRegular, { size: 14 })))
        }

        function Hub({ info, sessionId, compact, dict, close, onRefresh, onOpenArtifact, onOpenTask, onOpenSession }) {
          const sessionGroups = groupArtifacts(info.items || [])
          const projectGroups = groupArtifacts(info.projectItems || [])
          const recentGroups = groupArtifacts(info.recentItems || [])
          const defaultScope = sessionGroups.length ? 'session'
            : (projectGroups.length ? 'project' : (recentGroups.length ? 'recent' : 'session'))
          const [scopeChoice, setScopeChoice] = useState(null)
          const [query, setQuery] = useState('')
          const scope = scopeChoice || defaultScope
          const activeGroups = scope === 'session' ? sessionGroups
            : (scope === 'project' ? projectGroups : recentGroups)
          const filtered = filterGroups(activeGroups, query, ctx)
          const parsedDirect = parseArtifactInput(info.origin, query)
          const tabItems = [
            { value: 'session', label: dict.scopeSession + (sessionGroups.length ? ' ' + sessionGroups.length : ''), id: 'sfa-tab-session', panelId: 'sfa-panel-list' },
            { value: 'project', label: dict.scopeProject + (projectGroups.length ? ' ' + projectGroups.length : ''), id: 'sfa-tab-project', panelId: 'sfa-panel-list' },
            { value: 'recent', label: dict.scopeRecent + (recentGroups.length ? ' ' + recentGroups.length : ''), id: 'sfa-tab-recent', panelId: 'sfa-panel-list' },
          ]
          const emptyCopy = query.trim()
            ? dict.emptySearch
            : (scope === 'session' ? dict.emptySession : (scope === 'project' ? dict.emptyProject : dict.emptyRecent))

          return h('div', { className: 'sfa-hub' },
            h('header', { className: compact ? 'sfa-header sfa-header-compact' : 'sfa-header' },
              h('div', { className: 'sfa-header-left' },
                h('span', { className: 'sfa-header-mark', 'aria-hidden': true }, h(Mark, { size: 16 })),
                h('strong', { className: 'sfa-header-title' }, compact ? dict.panelTitle : dict.hubTitle),
                recentGroups.length > 0 && h(Tag, { tone: 'quiet' }, String(recentGroups.length))),
              h('div', { className: 'sfa-header-right' },
                h(Tooltip, { label: dict.openOnWeb, side: 'bottom', portal: true },
                  h('a', {
                    className: 'sfa-icon-link',
                    href: info.origin,
                    target: '_blank',
                    rel: 'noreferrer',
                    'aria-label': dict.openOnWeb,
                  }, h(IconRightUpOutlineRegular, { size: 15 }))),
                h(Tooltip, { label: dict.refresh, side: 'bottom', portal: true },
                  h(Button, {
                    variant: 'ghost', size: 'sm', className: 'sfa-icon-btn',
                    'aria-label': dict.refresh,
                    icon: h(IconRefreshOutlineRegular, { size: 15 }),
                    onClick: onRefresh,
                  })),
                close && !compact && h(Tooltip, { label: dict.close, side: 'bottom', portal: true },
                  h(Button, {
                    variant: 'ghost', size: 'sm', className: 'sfa-icon-btn',
                    'aria-label': dict.close,
                    icon: h(IconCloseOutlineRegular, { size: 15 }),
                    onClick: close,
                  })))),
            h('div', { className: 'sfa-hub-scroll', id: 'sfa-panel-list', role: 'tabpanel' },
              h('div', { className: 'sfa-hub-inner' },
                h(McpNotice, { mcp: info.mcp, dict }),
                h('div', { className: 'sfa-hub-controls' },
                  h(SegmentedTabs, {
                    items: tabItems,
                    value: scope,
                    onChange: setScopeChoice,
                    label: dict.scopeLabel,
                    size: 'sm',
                    className: 'sfa-scope-tabs',
                  }),
                  h('div', { className: 'sfa-search-row' },
                    h(Input, {
                      className: 'sfa-search-input',
                      icon: h(IconSearchOutlineRegular, { size: 14 }),
                      value: query,
                      placeholder: dict.searchPlaceholder,
                      onChange: e => setQuery(e.target.value),
                      onKeyDown: e => {
                        if (e.nativeEvent?.isComposing || e.keyCode === 229) return
                        if (e.key === 'Enter' && parsedDirect) {
                          e.preventDefault()
                          onOpenArtifact({ ...parsedDirect, sessionId })
                        } else if (e.key === 'Escape' && query) {
                          e.preventDefault()
                          setQuery('')
                        }
                      },
                    }),
                    query && h(Button, {
                      variant: 'ghost', size: 'sm', className: 'sfa-icon-btn',
                      'aria-label': dict.clearSearch,
                      icon: h(IconCloseOutlineRegular, { size: 14 }),
                      onClick: () => setQuery(''),
                    }))),
                parsedDirect && h('button', {
                  type: 'button',
                  className: 'sfa-direct-open',
                  onClick: () => onOpenArtifact({ ...parsedDirect, sessionId }),
                },
                h('span', { className: 'sfa-card-tile', 'aria-hidden': true }, h(Mark, { size: 18 })),
                h('span', { className: 'sfa-direct-copy' },
                  h('strong', null, dict.openDirect + ' · ' + parsedDirect.id + (parsedDirect.rev ? ' v' + parsedDirect.rev : '')),
                  h('small', null, dict.openDirectHint)),
                h(Tag, { tone: 'info' }, dict.open)),
                filtered.length
                  ? h('div', { className: 'sfa-list' },
                    filtered.map(group => h(DeliveryCard, {
                      key: group.id + ':' + group.latest.updatedAt,
                      item: {
                        ...group.latest,
                        sessionTitle: resolveSessionTitle(ctx, group.latest.sessionId, group.latest.sessionTitle),
                      },
                      revisions: group.revisions,
                      dict,
                      showSession: scope !== 'session',
                      showProject: scope === 'recent',
                      onOpen: target => onOpenArtifact({ ...target, sessionId: target.sessionId || sessionId }),
                      onOpenLive: item => onOpenArtifact({
                        id: item.id, title: item.title, rev: item.rev, updatedAt: item.updatedAt,
                        sessionId: item.sessionId || sessionId, live: true,
                      }),
                      onOpenTask,
                      onOpenSession,
                    })))
                  : h('div', { className: 'sfa-empty-box', role: 'status' },
                    h('span', { className: 'sfa-empty-mark', 'aria-hidden': true }, h(Mark, { size: 28 })),
                    h('p', null, emptyCopy),
                    h('a', {
                      className: 'sfa-empty-link',
                      href: info.origin,
                      target: '_blank',
                      rel: 'noreferrer',
                    }, dict.openOnWeb, h(IconRightUpOutlineRegular, { size: 13 }))))))
        }

        function Surface({ target, close, compact, tabActions, tabVisible, renderFactorySlot }) {
          const zhNow = useZh()
          const dict = zhNow ? zh : en
          const [selection, select] = useState(target)
          const [toast, setToast] = useState(null)
          const effectiveSessionId = selection.sessionId || target.sessionId || ''
          const info = useDeliveries(effectiveSessionId)
          const status = text => h('div', { className: 'sfa-empty', role: 'status' }, text)

          if (!info) return h('section', { className: 'sfa-root' }, status(dict.preparing))
          if (info.error) {
            return h('section', { className: 'sfa-root' },
              h('div', { className: 'sfa-empty-box', role: 'alert' },
                h(IconWarningTriangleOutlineRegular, { size: 24 }),
                h('strong', null, dict.errorTitle),
                h('p', null, info.error.message),
                h(Button, { variant: 'outline', size: 'sm', onClick: () => getChannel(effectiveSessionId).refresh() }, dict.retry)))
          }

          const notify = (text, tone) => setToast({ id: Date.now() + Math.random(), text, tone })
          const copyText = (text, okMsg) => {
            if (typeof writeClipboard !== 'function') return notify(dict.copyFailed)
            void writeClipboard(text).then(ok => notify(ok ? okMsg : dict.copyFailed, ok ? 'success' : undefined))
          }
          const handleOpenTask = (taskId, code) => {
            const res = getPanelNavBus()?.navigate('task-board', { taskId })
            if (!res?.handled) {
              if (typeof writeClipboard === 'function') void writeClipboard(code || taskId)
              notify(dict.taskUnavailable)
            }
          }

          const { id, rev, live } = selection
          const revision = live ? undefined : rev
          const item = resolveItem(info, selection)
          const url = info.origin + (id ? '/a/' + id : '') + (revision ? '?revision=' + revision : '')
          const activeSid = activeSession(ctx)
          const targetSessionId = item?.sessionId || effectiveSessionId
          const sessionTitle = resolveSessionTitle(ctx, targetSessionId, item?.sessionTitle)
          const canDockRight = Boolean(!compact && side && targetSessionId && (!activeSid || activeSid === targetSessionId))

          return h('section', { className: compact ? 'sfa-root sfa-compact' : 'sfa-root' },
            id
              ? h(React.Suspense, { fallback: status(dict.opening) },
                h(Viewer, {
                  key: [id, revision ?? 'live'].join(':'),
                  ctx,
                  item: item || selection,
                  zh: zhNow,
                  sessionId: targetSessionId,
                  sessionTitle,
                  activeSessionId: activeSid,
                  capabilities: info.capabilities,
                  request,
                  url,
                  origin: info.origin,
                  rev,
                  live: Boolean(live),
                  revision,
                  compact: Boolean(compact),
                  mode: item?.mode || (compact ? 'compact' : 'full'),
                  autoConnect: Boolean(selection.autoConnect),
                  tabActions,
                  tabVisible,
                  canDockRight,
                  renderFactorySlot,
                  onBack: () => select({ sessionId: target.sessionId }),
                  onToggleLive: nextLive => select({ ...selection, live: nextLive, autoConnect: false }),
                  onSwitchLiveAndConnect: () => select({ ...selection, live: true, autoConnect: true }),
                  onOpenInMain: () => main({ ...selection, sessionId: targetSessionId }),
                  onOpenInRight: () => {
                    openInRight({ ...selection, sessionId: targetSessionId })
                  },
                  onOpenTask: handleOpenTask,
                  onOpenSession: openSession,
                  onCopyLink: () => copyText(url, dict.copiedLink),
                  onCopyId: () => copyText(id, dict.copiedId),
                  onClose: close,
                }))
              : h(Hub, {
                info,
                sessionId: effectiveSessionId,
                compact: Boolean(compact),
                dict,
                close,
                onRefresh: () => getChannel(effectiveSessionId).refresh(),
                onOpenArtifact: next => select({ ...next, sessionId: next.sessionId || effectiveSessionId }),
                onOpenTask: handleOpenTask,
                onOpenSession: openSession,
              }),
            toast && typeof Toast === 'function' && h(Toast, {
              key: toast.id,
              text: toast.text,
              tone: toast.tone,
              onDone: () => setToast(null),
            }))
        }

        function Main({ useSessions, renderFactorySlot }) {
          const sessionId = useSessions(s => Object.values(s.byId || {}).find(row => row.retainedBy?.mainView)?.id)
          const currentSelected = useSyncExternalStore(subscribe, () => selected)
          const target = currentSelected || { sessionId }
          useEffect(() => () => { if (selected && selected === currentSelected) selected = null }, [currentSelected])
          return h(Surface, {
            key: JSON.stringify(target),
            target,
            renderFactorySlot,
          })
        }

        function Pane({ sessionId, useTabInfo, renderFactorySlot }) {
          const info = useTabInfo()
          const params = info.tab.navigation?.params || {}
          const target = {
            ...deliveryTarget(params),
            sessionId: params.sessionId || sessionId,
            openId: params.openId,
          }
          return h(Surface, {
            key: JSON.stringify(target),
            target,
            compact: true,
            tabActions: info.tab.actions,
            tabVisible: info.tab.visible,
            renderFactorySlot,
            close: () => (info.tab.actions?.close ? info.tab.actions.close() : ctx.layout.closeRightbar()),
          })
        }

        function PaneTitle({ sessionId, useTabInfo }) {
          const zhNow = useZh()
          const tabInfo = useTabInfo()
          const params = tabInfo.tab.navigation?.params || {}
          const sid = params.sessionId || sessionId
          const info = useDeliveries(sid)
          if (params.id) {
            const matched = resolveItem(info, params)
            return matched?.title || params.title || params.id
          }
          return zhNow ? zh.panelTitle : en.panelTitle
        }

        function Action({ sessionId }) {
          const zhNow = useZh()
          const title = zhNow ? zh.viewDeliveries : en.viewDeliveries
          return h(Tooltip, { label: title, side: 'top', portal: true },
            h(Button, {
              variant: 'ghost', size: 'sm', 'aria-label': title,
              icon: h(Mark, { size: 16 }),
              onClick: () => open({ sessionId }),
            }))
        }

        ctx.inject(['sidebarRight', 'sidebarRightTabs'], scope => {
          scope.effect(() => scope.sidebarRightTabs.register({ id: TAB, kind: TAB, title: label }))
          scope.effect(() => { side = scope.sidebarRight; return () => { side = null } })
          for (const [name, component] of [['sidebar.right.pane.tab', Pane], ['sidebar.right.pane.tab.title', PaneTitle]]) {
            scope.slots.inject(name, () => scope.slots.register({ name, key: TAB }, component))
          }
        })
        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: PANEL_ID }, Main))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 34, label }, Mark))
        ctx.slots.inject('conversation.chat.assistant-actions', () => ctx.slots.register({ name: 'conversation.chat.assistant-actions', id: PANEL_ID, order: 35 }, Action))
        ctx.slots.inject('conversation.chat.turnTail', () => ctx.slots.register({ name: 'conversation.chat.turnTail', id: PANEL_ID, order: 35 }, Turn))
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': {
        text: () => `
.sfa-root{container-type:inline-size;display:flex;flex-direction:column;height:100%;min-height:0;min-width:0;color:var(--dsw-alias-label-primary);font-size:13px;background:var(--dsw-alias-bg-base)}
.sfa-hub{display:flex;flex-direction:column;flex:1;min-height:0;min-width:0}
.sfa-header{display:flex;flex:0 0 auto;align-items:center;justify-content:space-between;gap:8px;box-sizing:border-box;min-height:52px;padding:0 16px;border-bottom:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base)}
.sfa-header-compact{min-height:38px;height:38px;padding:0 6px 0 12px;border-bottom:.5px solid var(--dsw-alias-border-l3)}
.sfa-header-left{display:flex;align-items:center;gap:6px;flex:1;min-width:0}
.sfa-header-right{display:flex;align-items:center;gap:4px;flex:none}
.sfa-header-mark{display:inline-flex;align-items:center;justify-content:center;flex:none;color:var(--dsw-alias-label-secondary)}
.sfa-header-title{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-primary)}
.sfa-icon-btn{width:28px;min-width:28px;height:28px;padding:0}
.sfa-icon-link{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:var(--dsw-radius-sm);color:var(--dsw-alias-label-secondary);text-decoration:none;transition:background-color 120ms ease,color 120ms ease}
.sfa-icon-link:focus-visible,.sfa-card-hit:focus-visible,.sfa-meta-chip:focus-visible,.sfa-rev-pill:focus-visible,.sfa-direct-open:focus-visible,.sfa-turn-toggle:focus-visible,.sfa-empty-link:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}
.sfa-card-hit:focus-visible{outline:none;box-shadow:inset 0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}
@media(hover:hover){.sfa-icon-link:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.sfa-card-hit:hover{background:var(--dsw-alias-card-fill-hover)}.sfa-card-hit:hover .sfa-card-open{background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l3);color:var(--dsw-alias-label-primary)}.sfa-meta-chip:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.sfa-rev-pill:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.sfa-direct-open:hover{background:var(--dsw-alias-card-fill-hover);border-color:var(--dsw-alias-border-l3)}.sfa-turn-toggle:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.sfa-empty-link:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.sfa-hub-scroll{flex:1;min-height:0;overflow:auto;padding:16px}
.sfa-compact .sfa-hub-scroll{padding:12px}
.sfa-hub-inner{display:flex;flex-direction:column;gap:12px;width:min(760px,100%);margin:0 auto}
.sfa-hub-controls{display:flex;flex-direction:column;gap:10px}
.sfa-scope-tabs{width:100%}
.sfa-search-row{display:flex;align-items:center;gap:6px;min-width:0}
.sfa-search-input{flex:1;min-width:0;padding:0 12px}
.sfa-search-input input{min-width:0;padding-inline:2px 6px;text-overflow:ellipsis}
.sfa-banner{display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border-radius:var(--dsw-radius-md);border:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-card-fill);font-size:12px;line-height:18px}
.sfa-banner[data-tone='warning']{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 28%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 7%,var(--dsw-alias-card-fill))}
.sfa-banner[data-tone='info']{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 22%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 6%,var(--dsw-alias-card-fill))}
.sfa-banner-icon{flex:none;margin-top:2px;color:var(--dsw-alias-label-secondary)}
.sfa-banner[data-tone='warning'] .sfa-banner-icon{color:var(--dsw-alias-state-warn-primary)}
.sfa-banner[data-tone='info'] .sfa-banner-icon{color:var(--dsw-alias-state-business-primary)}
.sfa-banner-copy{display:flex;flex-direction:column;gap:2px;min-width:0}
.sfa-banner-copy strong{font-size:12px;font-weight:500;color:var(--dsw-alias-label-primary)}
.sfa-banner-copy span{color:var(--dsw-alias-label-secondary)}
.sfa-list{display:flex;flex-direction:column;gap:8px}
.sfa-turn-wrap{container-type:inline-size;display:flex;flex-direction:column;gap:8px;margin-top:6px;min-width:0}
.sfa-turn-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;min-width:0}
.sfa-turn-grid[data-single='true']{grid-template-columns:minmax(0,1fr)}
@container(max-width:620px){.sfa-turn-grid{grid-template-columns:minmax(0,1fr)}}
.sfa-turn-toggle{align-self:center;display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:12px;line-height:18px;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
.sfa-card{display:flex;flex-direction:column;box-sizing:border-box;min-width:0;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);overflow:hidden}
.sfa-card-hit{display:flex;align-items:center;gap:10px;box-sizing:border-box;width:100%;min-height:58px;padding:9px 12px 9px 10px;border:0;border-radius:0;background:transparent;color:inherit;font:inherit;text-align:start;cursor:pointer;transition:background-color 120ms ease}
.sfa-card-tile{flex:none;display:grid;place-items:center;box-sizing:border-box;width:40px;height:40px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-card-tile-fill);color:var(--dsw-alias-label-secondary)}
.sfa-card-body{display:flex;flex-direction:column;gap:3px;flex:1;min-width:0}
.sfa-card-head{display:flex;align-items:center;gap:6px;min-width:0}
.sfa-card-title{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:13px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-primary)}
.sfa-card-badges{display:inline-flex;align-items:center;gap:4px;flex:none}
.sfa-card-meta{display:flex;align-items:center;flex-wrap:wrap;gap:6px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.sfa-card-foot{display:flex;align-items:center;flex-wrap:wrap;gap:6px;padding:6px 12px 8px 60px;border-top:.5px solid var(--dsw-alias-border-l1)}
.sfa-meta-data{display:inline-flex;align-items:center;gap:3px;color:var(--dsw-alias-label-secondary)}
.sfa-meta-chip{display:inline-flex;align-items:center;gap:4px;box-sizing:border-box;min-height:24px;max-width:200px;padding:2px 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
.sfa-meta-chip span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sfa-rev-strip{display:flex;align-items:center;flex-wrap:wrap;gap:4px}
.sfa-rev-pill{display:inline-flex;align-items:center;box-sizing:border-box;min-height:24px;padding:2px 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;corner-shape:round;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11px;line-height:16px;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
.sfa-rev-live{color:var(--dsw-alias-state-business-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 28%,transparent)}
.sfa-card-open{flex:none;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:26px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-1);font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary);white-space:nowrap;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
.sfa-direct-open{display:flex;align-items:center;gap:10px;width:100%;padding:8px 12px 8px 10px;border:.5px solid color-mix(in srgb,var(--dsw-alias-state-business-primary) 30%,transparent);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);font:inherit;text-align:start;cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease}
.sfa-direct-copy{display:grid;gap:2px;flex:1;min-width:0}
.sfa-direct-copy strong{font-size:13px;font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sfa-direct-copy small{font-size:11px;color:var(--dsw-alias-label-tertiary)}
.sfa-empty{display:flex;align-items:center;justify-content:center;flex:1;padding:24px;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.6}
.sfa-empty-box{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:36px 20px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.6}
.sfa-empty-box p{margin:0;max-width:420px}
.sfa-empty-mark{display:grid;place-items:center;width:48px;height:48px;border-radius:var(--dsw-radius-lg);border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-tertiary)}
.sfa-empty-link{display:inline-flex;align-items:center;gap:4px;padding:5px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm);color:var(--dsw-alias-label-primary);font-size:12px;text-decoration:none;transition:background-color 120ms ease,color 120ms ease}
@media(max-width:600px){.sfa-header{padding:0 10px}.sfa-hub-scroll{padding:12px}.sfa-card-hit{padding:10px 12px;gap:10px}.sfa-card-foot{padding:6px 12px 8px}.sfa-card-open{display:none}}
@media(pointer:coarse){.sfa-search-input{min-height:40px;padding:0 12px}.sfa-search-input input{font-size:16px}.sfa-card-hit{min-height:44px}.sfa-rev-pill,.sfa-meta-chip{padding:4px 9px}}
@media(prefers-reduced-motion:reduce){.sfa-card,.sfa-card-open,.sfa-icon-link,.sfa-meta-chip,.sfa-rev-pill,.sfa-direct-open,.sfa-turn-toggle,.sfa-empty-link{transition:none}}
` },
    },
  }),
})
