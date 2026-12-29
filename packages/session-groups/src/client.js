window.__ModuleLoader__.load({
  id: 'dsh-session-groups',
  factory(require) {
    const React = require('react')
    const {
      Button, DisclosureRow, Menu, Modal, StateDot, Tag, TextShimmer,
      IconCloseOutlineRegular, IconEditOutlineRegular, IconFolderCloseRegular, IconFolderOpenRegular,
      InspectButton, IconPinFillRegular, IconPinOutlineRegular, IconPlusOutlineRegular,
      IconSparkleRegular, IconTrashOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const listen = (t, e, f) => { t?.addEventListener(e, f); return () => t?.removeEventListener(e, f) }
    const NS = 'session-groups'
    const PANEL_ID = 'session-groups'
    const UNGROUPED_KEY = '__ungrouped__'

    const EN = {
      panel: 'Session groups',
      intro: 'Organize sidebar conversations into synced groups and pin important threads at the top.',
      newGroup: 'New group',
      defaultName: 'New group',
      groupsHeading: 'Groups',
      ungrouped: 'Ungrouped sessions',
      ungroupedIntro: 'Conversations not assigned to any group yet. Select several to file them at once, or drag any row onto a group on the left.',
      empty: 'No groups yet.',
      emptyHint: 'Create a group here, or right-click any session in the sidebar and choose Add to group.',
      emptyGroup: 'No sessions in this group yet.',
      emptyGroupHint: 'Add sessions with the button above, or drag any session onto this group.',
      emptyUngrouped: 'Every conversation is already organized into a group.',
      addSession: 'Add sessions',
      closePicker: 'Done adding',
      searchPlaceholder: 'Search sessions to add…',
      filterGroupSessions: 'Filter sessions in this group…',
      filterUngrouped: 'Search ungrouped sessions…',
      noMatches: 'No sessions match “{q}”',
      noFilterMatches: 'No sessions match the current filter.',
      resetFilters: 'Reset filters',
      noCandidates: 'Every session is already in this group.',
      moreResults: 'Showing the first {n}. Keep typing to narrow down.',
      inGroup: 'In {name}',
      clear: 'Clear search',
      done: 'Done',
      hintMove: 'Select',
      hintAdd: 'Add',
      hintClose: 'Close',
      rename: 'Rename',
      delete: 'Delete group',
      cancel: 'Cancel',
      deleteConfirm: 'Delete group “{name}”? Conversations are kept.',
      moveUp: 'Move up',
      moveDown: 'Move down',
      pin: 'Pin in group',
      unpin: 'Unpin in group',
      pinnedBadge: '{n} pinned',
      runningBadge: '{n} running',
      waitingBadge: '{n} waiting',
      failedBadge: '{n} last failed',
      statusFailed: 'Last run failed',
      pendingApproval: 'Approval',
      pendingPlanReview: 'Plan review',
      pendingQuestion: 'Answer',
      remove: 'Remove from group',
      addTo: 'Add to group',
      moveTo: 'Move to group',
      moveToPick: 'Move to…',
      addToPick: 'Add to group…',
      menuNewGroup: 'New group…',
      unknownSession: 'Unavailable session',
      groupMatches: 'Matching grouped sessions',
      loadFailed: 'Session groups are not syncing.',
      loading: 'Loading session groups…',
      synced: 'Synced',
      syncing: 'Syncing…',
      offline: 'Not syncing',
      opFailed: 'Could not update session groups',
      retry: 'Retry',
      collapse: 'Collapse',
      expand: 'Expand',
      sessions: '{n} sessions',
      sessionOne: '1 session',
      dropNew: 'Drop here to create a new group',
      dropInto: 'Drag sessions here',
      filterAll: 'All',
      filterPinned: 'Pinned',
      filterRunning: 'Running',
      filterWaiting: 'Waiting',
      selectShown: 'Select shown',
      clearSelection: 'Clear',
      selectedCount: '{n} selected',
      addSelectedTo: 'Add to group',
      createWithSelected: 'New group with selected',
      selectSession: 'Select {title}',
      tvStopped: 'Stopped',
      tvInspect: 'Inspect',
      tvInput: 'IN',
      tvOutput: 'OUT',
      tvGroupsCount: '{n} groups',
      tvPinned: 'Pinned',
      tvUnpinned: 'Unpinned',
      undo: 'Undo',
      undoFailed: 'Could not undo',
      ungroupedToast: 'Removed from “{name}”',
      removedManyToast: 'Removed {n} sessions from groups',
      deletedToast: 'Deleted group “{name}”',
    }
    const ZH = {
      panel: '会话分组',
      intro: '把侧边栏会话整理到跨端同步的自定义分组中，并可在组内置顶重要对话。',
      newGroup: '新建分组',
      defaultName: '新分组',
      groupsHeading: '分组',
      ungrouped: '未分组会话',
      ungroupedIntro: '尚未归入任何分组的会话。可多选批量归类，或直接拖拽到左侧任意分组。',
      empty: '还没有分组。',
      emptyHint: '点击右上角新建分组，或在侧边栏会话上右键选择“加入分组”。',
      emptyGroup: '这个分组还没有会话。',
      emptyGroupHint: '点击上方“添加会话”，或直接把会话拖到此分组。',
      emptyUngrouped: '所有会话都已归类到分组中。',
      addSession: '添加会话',
      closePicker: '完成添加',
      searchPlaceholder: '搜索要添加的会话…',
      filterGroupSessions: '筛选组内会话…',
      filterUngrouped: '搜索未分组会话…',
      noMatches: '没有匹配“{q}”的会话',
      noFilterMatches: '没有符合当前筛选条件的会话。',
      resetFilters: '重置筛选',
      noCandidates: '所有会话都已在这个分组里。',
      moreResults: '只显示前 {n} 条，继续输入可缩小范围',
      inGroup: '在“{name}”中',
      clear: '清除搜索',
      done: '完成',
      hintMove: '选择',
      hintAdd: '添加',
      hintClose: '关闭',
      rename: '重命名',
      delete: '删除分组',
      cancel: '取消',
      deleteConfirm: '删除分组“{name}”？会话会保留。',
      moveUp: '上移',
      moveDown: '下移',
      pin: '组内置顶',
      unpin: '取消组内置顶',
      pinnedBadge: '{n} 置顶',
      runningBadge: '{n} 运行中',
      waitingBadge: '{n} 待处理',
      failedBadge: '{n} 上次失败',
      statusFailed: '上次失败',
      pendingApproval: '待审批',
      pendingPlanReview: '计划待审',
      pendingQuestion: '待回答',
      remove: '移出分组',
      addTo: '加入分组',
      moveTo: '移到分组',
      moveToPick: '移到…',
      addToPick: '加入分组…',
      menuNewGroup: '新建分组…',
      unknownSession: '不可用的会话',
      groupMatches: '分组内匹配的会话',
      loadFailed: '会话分组未同步。',
      loading: '正在加载会话分组…',
      synced: '已同步',
      syncing: '同步中…',
      offline: '未同步',
      opFailed: '更新会话分组失败',
      retry: '重试',
      collapse: '收起',
      expand: '展开',
      sessions: '{n} 个会话',
      sessionOne: '1 个会话',
      dropNew: '拖到这里新建分组',
      dropInto: '把会话拖到这里',
      filterAll: '全部',
      filterPinned: '已置顶',
      filterRunning: '运行中',
      filterWaiting: '待处理',
      selectShown: '全选当前',
      clearSelection: '取消选择',
      selectedCount: '已选 {n} 个会话',
      addSelectedTo: '加入所选分组',
      createWithSelected: '新建分组并加入',
      selectSession: '选择 {title}',
      tvStopped: '已中止',
      tvInspect: '查看',
      tvInput: '输入',
      tvOutput: '输出',
      tvGroupsCount: '{n} 个分组',
      tvPinned: '已置顶',
      tvUnpinned: '已取消置顶',
      undo: '撤销',
      undoFailed: '撤销失败',
      ungroupedToast: '已移出“{name}”',
      removedManyToast: '已将 {n} 个会话移出分组',
      deletedToast: '已删除分组“{name}”',
    }

    const COLLAPSED_KEY = 'dsh-session-groups.collapsed'
    const prefStore = () => globalThis.__DSH_CLIENT_PREFS_API__ ?? (typeof localStorage !== 'undefined' ? localStorage : null)
    function readCollapsed() {
      try {
        const raw = JSON.parse(prefStore()?.getItem(COLLAPSED_KEY) ?? '[]')
        return new Set(Array.isArray(raw) ? raw.filter(x => typeof x === 'string') : [])
      } catch { return new Set() }
    }

    function createStore() {
      let state = { groups: [], status: 'loading' }
      let view = { collapsed: readCollapsed(), editing: null, pendingDelete: null, selected: null }
      const listeners = new Set()
      const emit = () => listeners.forEach(fn => fn())
      return {
        getSnapshot: () => state,
        subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
        set(patch) { state = { ...state, ...patch }; emit() },
        view: () => view,
        setView(patch) {
          view = { ...view, ...patch }
          if (patch.collapsed) { try { prefStore()?.setItem(COLLAPSED_KEY, JSON.stringify([...patch.collapsed])) } catch {} }
          state = { ...state }
          emit()
        },
      }
    }

    async function postOp(op) {
      const r = await fetch('session-groups/op', {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(op),
      })
      const body = await r.json().catch(() => ({}))
      if (r.status === 413 && op.action === 'remove_many' && op.sessionIds.length > 1) {
        const mid = Math.floor(op.sessionIds.length / 2)
        await postOp({ ...op, sessionIds: op.sessionIds.slice(0, mid) })
        return postOp({ ...op, sessionIds: op.sessionIds.slice(mid) })
      }
      if (!r.ok) throw new Error(body.message ?? `HTTP ${r.status}`)
      return body
    }

    const groupOf = (groups, sessionId) => groups.find(g => g.kind !== 'smart' && g.sessionIds.includes(sessionId))
    const isSmartGroup = g => g?.kind === 'smart'

    function orderedMembers(group, byId, smartIds) {
      if (isSmartGroup(group)) {
        const list = Array.isArray(smartIds) ? smartIds : []
        return list
          .map((id, k) => ({ id, k, at: byId[id]?.updatedAt ?? 0 }))
          .toSorted((a, b) => b.at - a.at || a.k - b.k)
          .map(x => x.id)
      }
      const pinned = new Set(group.pinned)
      const rest = group.sessionIds.filter(id => !pinned.has(id))
        .map((id, k) => ({ id, k, at: byId[id]?.updatedAt ?? 0 }))
        .toSorted((a, b) => b.at - a.at || a.k - b.k)
        .map(x => x.id)
      return [...group.pinned, ...rest]
    }

    function relativeTime(ms, locale) {
      if (!ms) return ''
      const diff = Math.max(0, Date.now() - ms)
      const rtf = new Intl.RelativeTimeFormat(locale === 'zh' ? 'zh-CN' : 'en', { numeric: 'auto', style: 'narrow' })
      const min = Math.round(diff / 60000)
      if (min < 1) return rtf.format(0, 'minute')
      if (min < 60) return rtf.format(-min, 'minute')
      const hr = Math.round(min / 60)
      if (hr < 24) return rtf.format(-hr, 'hour')
      const day = Math.round(hr / 24)
      if (day < 30) return rtf.format(-day, 'day')
      return new Date(ms).toLocaleDateString(locale === 'zh' ? 'zh-CN' : 'en')
    }

    const svg = (size, children, extra = {}) => h('svg', {
      viewBox: '0 0 16 16', width: size, height: size, fill: 'none', stroke: 'currentColor',
      strokeWidth: 1, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true, ...extra,
    }, children)
    const IconGroups = ({ size = 16 }) => svg(size, [
      h('path', { key: 'a', d: 'M8 2 14 5.2 8 8.4 2 5.2z' }),
      h('path', { key: 'b', d: 'M2 8.2 8 11.4l6-3.2' }),
      h('path', { key: 'c', d: 'M2 11 8 14.2l6-3.2' }),
    ])
    const IconUngroup = ({ size = 16 }) => svg(size, [
      h('path', { key: 'a', d: 'M2 4.5h4l1.2 1.3H14v6.7a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z' }),
      h('path', { key: 'b', d: 'M6 9.6h4' }),
    ])
    const IconChevron = ({ size = 12, open }) => svg(size, h('path', { d: 'M6 4l4 4-4 4' }),
      { style: { transform: open ? 'rotate(90deg)' : 'none', transition: 'transform 120ms' } })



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

    return {
      inject: ['slots', 'locale', 'sessions', 'uiWorkspace', 'contextMenus', 'layout', 'uiSession', 'uiSession:sessionStatus'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'en', EN), 'session-groups: en')
        ctx.effect(() => ctx.locale.register(NS, 'zh', ZH), 'session-groups: zh')
        const t = ctx.locale.bind(NS)
        const tf = (key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, () => String(v)), t(key))

        const store = createStore()
        const smartStore = (() => {
          let snap = null
          const subs = new Set()
          return {
            get: () => snap,
            observed: () => subs.size > 0,
            set(next) { snap = next; subs.forEach(fn => fn()) },
            sub(fn) { subs.add(fn); return () => subs.delete(fn) },
          }
        })()
        const GROUPS_REFRESH_THROTTLE_MS = 15_000
        let groupsChannel = null
        let lastFetchedAt = 0
        let lastSmartRev = 0
        let inflight = null
        let smartInflight = null

        const fetchSmart = (force = false) => {
          if (smartInflight) return smartInflight
          const req = fetch(force ? 'session-groups/smart?force=1' : 'session-groups/smart', { headers: { accept: 'application/json' }, cache: 'no-store' })
            .then(r => r.ok ? r.json() : null)
            .then(data => {
              if (data && typeof data === 'object') {
                if (Number.isFinite(data.smartRev)) lastSmartRev = data.smartRev
                smartStore.set(data)
              }
              return data
            })
            .catch(() => null)
            .finally(() => { if (smartInflight === req) smartInflight = null })
          smartInflight = req
          return req
        }

        const postSmartOp = async body => {
          const r = await fetch('session-groups/smart/op', {
            method: 'POST',
            headers: { 'content-type': 'application/json', accept: 'application/json' },
            body: JSON.stringify(body),
          })
          const payload = await r.json().catch(() => ({}))
          if (!r.ok) throw new Error(payload.message ?? `HTTP ${r.status}`)
          return payload
        }

        const applyGroups = (groups, share = false, smartRev) => {
          if (!Array.isArray(groups)) return false
          lastFetchedAt = Date.now()
          store.set({ groups, status: 'ready' })
          if (share && groupsChannel) {
            try { BroadcastChannel.prototype.postMessage.call(groupsChannel, { groups }) } catch {}
          }
          const needsSmart = groups.some(isSmartGroup) || smartStore.observed()
          if (needsSmart && (!smartStore.get() || (Number.isFinite(smartRev) && smartRev !== lastSmartRev))) {
            void fetchSmart(false)
          }
          return true
        }

        const fetchGroups = (force = false) => {
          if (!force && store.getSnapshot().status === 'ready' && Date.now() - lastFetchedAt < GROUPS_REFRESH_THROTTLE_MS) return
          if (inflight) return
          if (store.getSnapshot().status !== 'ready') store.set({ status: 'loading' })
          const req = fetch('session-groups/state', { headers: { accept: 'application/json' }, cache: 'no-store' })
            .then(r => r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)))
            .then(data => {
              if (!applyGroups(data?.groups, false, data?.smartRev)) store.set({ status: 'error' })
            })
            .catch(() => {
              if (store.getSnapshot().status !== 'ready') store.set({ status: 'error' })
            })
            .finally(() => { if (inflight === req) inflight = null })
          inflight = req
        }

        const connect = () => {
          lastFetchedAt = 0
          fetchGroups(true)
        }
        ctx.effect(() => {
          const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel('dsh-session-groups-sync') : null
          groupsChannel = channel
          const setHid = v => document.documentElement?.[v ? 'setAttribute' : 'removeAttribute']?.('data-sgs-h', '')
          const onWake = () => { setHid(document.hidden); if (!document.hidden) fetchGroups(false) }
          setHid(document.hidden)
          const onMessage = event => {
            if (Array.isArray(event?.data?.groups)) applyGroups(event.data.groups, false)
          }
          const offEv = [listen(window, 'focus', onWake), listen(document, 'visibilitychange', onWake), listen(channel, 'message', onMessage)]
          let unsubFs = null
          let unsubNav = null
          let alive = true
          const bindFs = () => {
            if (alive && !unsubFs) unsubFs = window[Symbol.for('dsh-plugins.dsh-fs.client-events.v1')]?.subscribe?.('prefs-session-groups', () => { if (!document.hidden) fetchGroups(true) }) ?? null
          }
          bindFs()
          if (!unsubFs) queueMicrotask(bindFs)
          const applyNav = (entry, switchPanel) => {
            const target = entry?.target ?? {}
            const cur = store.getSnapshot().groups
            let sel = typeof target.groupId === 'string' && target.groupId ? target.groupId : null
            if (!sel && typeof target.sessionId === 'string' && target.sessionId) sel = groupOf(cur, target.sessionId)?.id ?? null
            if (!sel && target.ungrouped === true) sel = UNGROUPED_KEY
            if (sel) store.setView({ selected: sel })
            if (switchPanel) ctx.layout?.selectPanel?.(PANEL_ID)
            return true
          }
          const navBus = getPanelNavBus()
          if (navBus) {
            unsubNav = navBus.subscribe(PANEL_ID, entry => applyNav(entry, true))
            const pendingNav = navBus.peek(PANEL_ID)
            if (pendingNav && Date.now() - pendingNav.ts < 15000) applyNav(pendingNav, false)
          }
          fetchGroups(true)
          return () => {
            alive = false
            unsubFs?.()
            unsubNav?.()
            offEv.forEach(fn => fn())
            setHid(false)
            channel?.close()
            if (groupsChannel === channel) groupsChannel = null
          }
        }, 'session-groups: follow Host state')

        const op = async payload => {
          try {
            const res = await postOp(payload)
            if (Array.isArray(res?.groups)) applyGroups(res.groups, true)
            return res
          } catch (error) {
            ctx.contextMenus.notify(`${t('opFailed')}: ${error?.message ?? error}`, false)
            throw error
          }
        }

        const addMany = async (groupId, sessionIds) => {
          if (!sessionIds.length) return
          try {
            const res = await postOp({ action: 'add_many', groupId, sessionIds })
            if (Array.isArray(res?.groups)) applyGroups(res.groups, true)
          } catch {
            for (const sessionId of sessionIds) {
              await op({ action: 'add', groupId, sessionId })
            }
          }
        }

        const notifyUndo = (text, run) => {
          const menus = ctx.get?.('contextMenus')
          if (typeof menus?.notify === 'function') menus.notify(text, true, { label: t('undo'), failureLabel: t('undoFailed'), run })
        }

        const restoreMembership = async prior => {
          const byGroup = new Map()
          for (const e of prior) {
            if (!byGroup.has(e.groupId)) byGroup.set(e.groupId, [])
            byGroup.get(e.groupId).push(e.sessionId)
          }
          for (const [groupId, sessionIds] of byGroup) {
            if (store.getSnapshot().groups.some(g => g.id === groupId)) await addMany(groupId, sessionIds)
          }
          for (const e of prior.toReversed()) {
            if (e.pinned) await op({ action: 'pin', sessionId: e.sessionId, pinned: true })
          }
        }

        const removeWithUndo = async sessionIds => {
          const groups = store.getSnapshot().groups
          const selected = new Set(sessionIds)
          const prior = []
          for (const group of groups) {
            if (isSmartGroup(group)) continue
            for (const sessionId of group.pinned) {
              if (selected.delete(sessionId)) prior.push({ sessionId, groupId: group.id, name: group.name, pinned: true })
            }
            for (const sessionId of group.sessionIds) {
              if (selected.delete(sessionId)) prior.push({ sessionId, groupId: group.id, name: group.name, pinned: false })
            }
            if (!selected.size) break
          }
          if (sessionIds.length === 1) await op({ action: 'remove', sessionId: sessionIds[0] })
          else if (sessionIds.length) await op({ action: 'remove_many', sessionIds })
          if (!prior.length) return
          notifyUndo(prior.length === 1 ? tf('ungroupedToast', { name: prior[0].name }) : tf('removedManyToast', { n: prior.length }), () => restoreMembership(prior))
        }

        const deleteWithUndo = async target => {
          const groups = store.getSnapshot().groups
          const idx = groups.findIndex(g => g.id === target.id)
          const live = groups[idx] ?? target
          const { name, kind, description, autoAssign, ruleMatch, rules, sessionIds, pinned } = live
          const beforeGroupId = idx >= 0 ? groups[idx + 1]?.id : undefined
          await op({ action: 'delete', groupId: live.id })
          notifyUndo(tf('deletedToast', { name }), async () => {
            const createOp = kind === 'smart'
              ? { action: 'create', kind: 'smart', name, ...(description ? { description } : {}), ruleMatch, rules }
              : { action: 'create', name, ...(description ? { description } : {}), ...(autoAssign ? { autoAssign: true } : {}), ...(sessionIds.length ? { sessionIds: [...sessionIds] } : {}) }
            const { groupId } = await op(createOp)
            if (kind !== 'smart') {
              for (const sessionId of pinned.toReversed()) await op({ action: 'pin', sessionId, pinned: true })
            }
            if (beforeGroupId && store.getSnapshot().groups.some(g => g.id === beforeGroupId)) {
              await op({ action: 'move_group', groupId, beforeGroupId })
            }
          })
        }

        ctx.effect(() => ctx.contextMenus.register({
          id: 'session-groups',
          target: 'session',
          order: 150,
          observe: () => [store, ctx.locale],
          resolve: ({ sessionId }) => {
            const { groups } = store.getSnapshot()
            const manualGroups = groups.filter(g => !isSmartGroup(g))
            const current = groupOf(manualGroups, sessionId)
            const children = manualGroups.filter(g => g !== current).map(g => ({
              id: `to-${g.id}`,
              label: g.name,
              run: () => op({ action: 'add', groupId: g.id, sessionId }).then(() => {}),
            }))
            children.push({
              id: 'new',
              label: t('menuNewGroup'),
              separatorBefore: manualGroups.length > (current ? 1 : 0),
              run: async () => {
                const { groupId } = await op({ action: 'create', name: t('defaultName'), sessionId })
                if (ctx.slots.spec('sidebar.sections')) {
                  store.setView({ editing: `sidebar:${groupId}` })
                } else {
                  store.setView({ selected: groupId, editing: `page:${groupId}` })
                  ctx.layout.selectPanel(PANEL_ID)
                }
              },
            })
            const actions = [{
              id: 'add',
              label: current ? t('moveTo') : t('addTo'),
              icon: { key: 'session-groups.folder' },
              failureLabel: t('opFailed'),
              children,
            }]
            if (current) {
              const pinned = current.pinned.includes(sessionId)
              actions.push({
                id: 'pin',
                label: `${pinned ? t('unpin') : t('pin')} · ${current.name}`,
                icon: { key: 'session-groups.pin' },
                failureLabel: t('opFailed'),
                run: () => op({ action: 'pin', sessionId, pinned: !pinned }).then(() => {}),
              }, {
                id: 'remove',
                label: t('remove'),
                icon: { key: 'session-groups.remove' },
                failureLabel: t('opFailed'),
                run: () => op({ action: 'remove', sessionId }).then(() => {}),
              })
            }
            return actions
          },
        }), 'session-groups: session menu')

        for (const [key, Icon] of [
          ['session-groups.folder', IconGroups],
          ['session-groups.pin', ({ size }) => h(IconPinOutlineRegular, { size })],
          ['session-groups.remove', ({ size }) => h(IconCloseOutlineRegular, { size })],
        ]) {
          ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({ name: 'contextMenu.icon', key }, () => h(Icon, { size: 16 })))
        }

        const PENDING_KEYS = { approval: 'pendingApproval', 'plan-review': 'pendingPlanReview', question: 'pendingQuestion' }
        const pendingKindOf = status => {
          const live = status?.pendingInteraction
          return live && live.review === undefined && PENDING_KEYS[live.kind] ? live.kind : null
        }
        const pendingLabelOf = kind => (PENDING_KEYS[kind] ? t(PENDING_KEYS[kind]) : '')
        const isFailedSession = (status, task) => Boolean(status?.completionFailed || task?.runtimeError)
        const failedLabel = () => t('statusFailed')
        const statusDot = (failed, pendingKind, running, size = 11) => (
          pendingKind ? h(StateDot, { state: 'warning', size })
            : running ? h(StateDot, { state: 'ongoing', size })
              : failed ? h(StateDot, { state: 'error', size }) : null
        )
        const statusTag = (failed, pendingKind) => h(React.Fragment, null,
          pendingKind ? h(Tag, { tone: 'warning' }, pendingLabelOf(pendingKind)) : null,
          failed ? h(Tag, { tone: 'danger' }, failedLabel()) : null)
        const sessionTitle = (s, id = s?.id, snapshot) => s?.displayTitle?.trim() || s?.title?.trim()
          || snapshot?.trim() || `${t('unknownSession')} · ${id.replace(/^session-/, '').slice(-6)}`

        function TaskLink({ task, compact }) {
          const label = [task.ident, task.title, task.stageName].filter(Boolean).join(' · ')
          return h('button', {
            type: 'button', className: compact ? 'sgs-task-dot' : 'sg-task-pill',
            title: label, 'aria-label': label,
            onClick: e => { e.stopPropagation(); openLinkedTask(task.id) },
          },
          h('span', { className: 'sg-task-dot', style: { background: task.stageColor }, 'aria-hidden': true }),
          compact ? null : h(React.Fragment, null, task.ident,
            task.title ? h('span', { className: 'sg-task-title' }, task.title) : null,
            task.stageName ? h('span', { className: 'sg-task-stage' }, task.stageName) : null))
        }

        const EMPTY_SEARCH_HITS = new Map()
        function useSessionContentSearch(rawQuery, { archived = 'exclude', delayMs = 200 } = {}) {
          const [hits, setHits] = React.useState(EMPTY_SEARCH_HITS)
          const q = typeof rawQuery === 'string' ? rawQuery.trim() : ''
          React.useEffect(() => {
            if (!q || typeof ctx.sessions?.searchStream !== 'function') {
              setHits(EMPTY_SEARCH_HITS)
              return undefined
            }
            const controller = new AbortController()
            const timer = setTimeout(() => {
              void (async () => {
                const collected = new Map()
                try {
                  for await (const frame of ctx.sessions.searchStream({ query: q, archived }, controller.signal)) {
                    if (controller.signal.aborted) return
                    if (frame?.type === 'matches' && Array.isArray(frame.items)) {
                      let changed = false
                      for (const item of frame.items) {
                        if (typeof item?.sessionId !== 'string' || !item.sessionId) continue
                        if (!collected.has(item.sessionId)) {
                          collected.set(item.sessionId, typeof item.snippet === 'string' ? item.snippet : '')
                          changed = true
                        }
                      }
                      if (changed) setHits(new Map(collected))
                    }
                  }
                  if (!controller.signal.aborted && collected.size === 0) setHits(EMPTY_SEARCH_HITS)
                } catch {}
              })()
            }, delayMs)
            return () => {
              clearTimeout(timer)
              controller.abort()
            }
          }, [q, archived, delayMs])
          return q ? hits : EMPTY_SEARCH_HITS
        }

        function useMemberFilters(ids, list, statuses, taskBySession, pinned) {
          const [filter, setFilter] = React.useState('all')
          const [query, setQuery] = React.useState('')
          const contentHits = useSessionContentSearch(query, { archived: 'exclude' })
          const waiting = id => Boolean(pendingKindOf(statuses.get(id)))
          const running = id => Boolean(statuses.get(id)?.running ?? list.byId[id]?.running)
          const failed = id => isFailedSession(statuses.get(id), taskBySession?.get(id))
          const waitingCount = ids.filter(waiting).length
          const runningCount = ids.filter(running).length
          const chips = [
            ['all', t('filterAll'), ids.length],
            ['waiting', t('filterWaiting'), waitingCount, waiting],
            ['failed', failedLabel(), ids.filter(failed).length, failed],
            ['running', t('filterRunning'), runningCount, running],
            ['pinned', t('filterPinned'), pinned?.size, id => pinned?.has(id)],
          ].filter(([key, , count]) => key === 'all' || count || filter === key)
          const test = chips.find(([key]) => key === filter)?.[3]
          const q = query.trim().toLowerCase()
          const filtered = ids.filter(id => {
            if (test && !test(id)) return false
            if (!q) return true
            if (contentHits.has(id)) return true
            const s = list.byId[id]
            return `${s?.displayTitle ?? ''} ${s?.title ?? ''} ${dirName(s?.cwd)} ${id}`.toLowerCase().includes(q)
          })
          const controls = chips.length > 1 ? h('div', { className: 'sg-chips', role: 'group', 'aria-label': t('filterGroupSessions') },
            chips.map(([key, label, n]) => h('button', {
              key, type: 'button', className: 'sg-chip', 'aria-pressed': filter === key,
              onClick: () => setFilter(filter === key ? 'all' : key),
            }, label, h('span', { className: 'sg-chip-n' }, n)))) : null
          const reset = () => { setQuery(''); setFilter('all') }
          return { query, setQuery, reset, controls, filtered, contentHits, waitingCount, runningCount, hasFilters: Boolean(q) || filter !== 'all' }
        }
        const EMPTY_STATUS_MAP = new Map()
        const subscribeLocale = fn => ctx.locale.subscribe(fn)
        const getLocaleSnapshot = () => ctx.locale.getSnapshot()
        const subscribeSessionList = fn => ctx.sessions.list.subscribe(fn)
        const subscribeSessionStatus = fn => ctx.uiSession?.sessionStatus?.subscribe?.(fn) ?? (() => {})
        const getSessionStatusSnapshot = () => ctx.uiSession?.sessionStatus?.getSnapshot?.() ?? EMPTY_STATUS_MAP
        const subscribeSidebarSources = fn => {
          const offList = subscribeSessionList(fn)
          const offStatus = subscribeSessionStatus(fn)
          return () => { offList(); offStatus() }
        }
        const subscribePanelInfo = fn => ctx.layout.panelInfo.subscribe(fn)
        const getConversationActiveSnapshot = () => ctx.layout.panelInfo.getSnapshot().activePanelId == null

        const useLocale = () => React.useSyncExternalStore(subscribeLocale, getLocaleSnapshot)
        const useGroups = () => React.useSyncExternalStore(store.subscribe, store.getSnapshot)
        const skipSmart = () => () => {}
        const noSmart = () => null
        const useSmart = (enabled = true) => React.useSyncExternalStore(enabled ? smartStore.sub : skipSmart, enabled ? smartStore.get : noSmart)
        let smartModCache = null
        let smartModPromise = null
        const smartModListeners = new Set()
        const initSmartMod = mod => {
          if (smartModCache) return smartModCache
          if (typeof mod?.createSmartModule !== 'function') return null
          smartModCache = mod.createSmartModule({
            ctx, op, postSmartOp, refreshSmart: fetchSmart, applyGroups, notifyUndo, removeWithUndo,
            dirName, relativeTime, countLabel, pendingKindOf, isFailedSession, statusDot, statusTag, store,
            TaskLink, sessionTitle, useMemberFilters,
          })
          return smartModCache
        }
        const loadSmartMod = () => {
          if (smartModCache) return Promise.resolve(smartModCache)
          if (typeof require.syncChunk === 'function') {
            try { return Promise.resolve(initSmartMod(require.syncChunk('./client.smart.js'))) } catch {}
          }
          if (!smartModPromise && typeof require.async === 'function') {
            smartModPromise = require.async('./client.smart.js')
              .then(mod => {
                const inst = initSmartMod(mod)
                smartModListeners.forEach(fn => fn())
                return inst
              })
              .catch(() => null)
          }
          return smartModPromise ?? Promise.resolve(null)
        }
        function useSmartMod() {
          const [, setTick] = React.useState(0)
          React.useEffect(() => {
            if (smartModCache) return undefined
            const onReady = () => setTick(n => n + 1)
            smartModListeners.add(onReady)
            void loadSmartMod()
            return () => smartModListeners.delete(onReady)
          }, [])
          return smartModCache
        }
        const useSessionStatuses = () => React.useSyncExternalStore(subscribeSessionStatus, getSessionStatusSnapshot)
        const useSidebarSessions = (groups, smartMatches, showCurrent) => {
          const tracked = React.useMemo(() => {
            const ids = []
            const seen = new Set()
            for (const g of groups) {
              const listIds = isSmartGroup(g) ? (smartMatches?.[g.id] ?? []) : g.sessionIds
              for (const id of listIds) {
                if (seen.has(id)) continue
                seen.add(id)
                ids.push(id)
              }
            }
            return { ids, seen }
          }, [groups, smartMatches])
          const cacheRef = React.useRef({ byId: {}, currentId: undefined })
          const getSnapshot = React.useCallback(() => {
            const raw = ctx.sessions.list.getSnapshot()
            const rawById = raw?.byId ?? {}
            const statuses = getSessionStatusSnapshot()
            const prev = cacheRef.current
            let currentId
            if (showCurrent) {
              for (const id of tracked.ids) {
                const s = rawById[id]
                if (s && (s.retainedBy?.mainView ?? 0) > 0) {
                  currentId = id
                  break
                }
              }
            }
            let changed = prev.currentId !== currentId
            const nextById = {}
            for (const id of tracked.ids) {
              const s = rawById[id]
              const prevEntry = prev.byId[id]
              if (!s) {
                if (prevEntry !== undefined) changed = true
                continue
              }
              const st = statuses.get(id)
              const running = Boolean(st?.running ?? s.running)
              const pendingKind = pendingKindOf(st)
              const failed = Boolean(st?.completionFailed)
              if (
                prevEntry
                && prevEntry.displayTitle === s.displayTitle
                && prevEntry.title === s.title
                && prevEntry.running === running
                && prevEntry.pendingKind === pendingKind
                && prevEntry.failed === failed
                && prevEntry.updatedAt === s.updatedAt
                && prevEntry.origin === s.origin
              ) {
                nextById[id] = prevEntry
              } else {
                changed = true
                nextById[id] = {
                  id: s.id,
                  displayTitle: s.displayTitle,
                  title: s.title,
                  running,
                  pendingKind,
                  failed,
                  updatedAt: s.updatedAt,
                  origin: s.origin,
                }
              }
            }
            if (!changed && Object.keys(nextById).length === Object.keys(prev.byId).length) return prev
            const next = { byId: nextById, currentId }
            cacheRef.current = next
            return next
          }, [tracked, showCurrent])
          return React.useSyncExternalStore(subscribeSidebarSources, getSnapshot)
        }

        const MEMBER_MIME = 'application/x-dsh-session-group-member'
        const GROUP_MIME = 'application/x-dsh-session-group'
        const hasType = (e, type) => Array.from(e.dataTransfer?.types ?? []).includes(type)
        const carriesText = e => hasType(e, 'text/plain')

        function useDocumentDragging() {
          const [dragging, setDragging] = React.useState(false)
          React.useEffect(() => {
            const on = e => { if (carriesText(e)) setDragging(true) }
            const off = () => setDragging(false)
            document.addEventListener('dragstart', on)
            document.addEventListener('dragend', off)
            document.addEventListener('drop', off)
            return () => {
              document.removeEventListener('dragstart', on)
              document.removeEventListener('dragend', off)
              document.removeEventListener('drop', off)
            }
          }, [])
          return dragging
        }

        function useSessionDrop(list, onSession) {
          const [over, setOver] = React.useState(false)
          const depth = React.useRef(0)
          const latest = React.useRef({ list, onSession })
          latest.current = { list, onSession }
          const props = {
            onDragEnter: e => {
              if (!carriesText(e)) return
              e.preventDefault()
              depth.current += 1
              setOver(true)
            },
            onDragOver: e => {
              if (!carriesText(e)) return
              e.preventDefault()
              e.dataTransfer.dropEffect = 'move'
            },
            onDragLeave: () => {
              depth.current = Math.max(0, depth.current - 1)
              if (depth.current === 0) setOver(false)
            },
            onDrop: e => {
              depth.current = 0
              setOver(false)
              const id = e.dataTransfer?.getData('text/plain')?.trim()
              const source = latest.current.list ?? ctx.sessions.list.getSnapshot()
              const summary = id ? source?.byId?.[id] : undefined
              if (!summary || summary.blank) return
              e.preventDefault()
              e.stopPropagation()
              latest.current.onSession(id)
            },
          }
          return { over, props }
        }

        function GroupName({ group, className = 'sg-rename' }) {
          const [value, setValue] = React.useState(group.name)
          const ref = React.useRef(null)
          const cancelled = React.useRef(false)
          React.useLayoutEffect(() => { ref.current?.focus(); ref.current?.select() }, [])
          const commit = () => {
            if (cancelled.current) return
            store.setView({ editing: null })
            const name = value.trim()
            if (name && name !== group.name) void op({ action: 'rename', groupId: group.id, name }).catch(() => {})
          }
          return h('input', {
            ref, className, value, maxLength: 80, 'aria-label': t('rename'),
            onClick: e => e.stopPropagation(),
            onDoubleClick: e => e.stopPropagation(),
            onChange: e => setValue(e.target.value),
            onBlur: commit,
            onKeyDown: e => {
              if (e.nativeEvent.isComposing || e.keyCode === 229) return
              if (e.key === 'Enter') { e.preventDefault(); commit() }
              if (e.key === 'Escape') { e.preventDefault(); cancelled.current = true; store.setView({ editing: null }) }
            },
          })
        }

        const dirName = cwd => (cwd ?? '').split(/[\\/]/).filter(Boolean).pop() ?? ''
        const countLabel = n => n === 1 ? t('sessionOne') : tf('sessions', { n })

        const groupMenuItems = list => list.map(g => ({ id: g.id, label: g.name, icon: h(IconFolderOpenRegular, { size: 14 }) }))

        const readTaskBySession = () => {
          const bridge = window[Symbol.for('dsh-plugins.task-board-bridge.v1')]
          const snap = bridge?.getSnapshot?.()
          const st = snap?.state
          const out = new Map()
          if (!st || !Array.isArray(st.tasks)) return out
          const projById = new Map((st.projects ?? []).map(p => [p.id, p]))
          const stgById = new Map((st.stages ?? []).map(s => [s.id, s]))
          const tkById = new Map(st.tasks.map(tk => [tk.id, tk]))
          const runtimeMap = snap?.runtime && typeof snap.runtime === 'object' ? snap.runtime : null
          const isRtErr = sid => {
            const rt = runtimeMap?.[sid]
            return Boolean(rt && rt.state === 'needs_attention' && (rt.reason === 'error' || rt.reason === 'interrupted'))
          }
          const mk = (tk, sid) => {
            const stg = stgById.get(tk.statusId)
            return {
              id: tk.id,
              ident: `${projById.get(tk.projectId)?.key ?? 'TASK'}-${tk.number}`,
              title: tk.title || '',
              stageName: stg?.name || '',
              stageColor: stg?.color || 'var(--sg-ac)',
              runtimeError: isRtErr(sid),
            }
          }
          for (const [sid, link] of Object.entries(st.sessionLinks ?? {})) {
            const tk = link?.activeTaskId ? tkById.get(link.activeTaskId) : null
            if (tk) out.set(sid, mk(tk, sid))
          }
          return out
        }

        function useTaskBySession() {
          const [tick, setTick] = React.useState(0)
          React.useEffect(() => {
            let unsub = null
            let alive = true
            const attach = () => {
              if (!alive || unsub) return
              const bridge = window[Symbol.for('dsh-plugins.task-board-bridge.v1')]
              if (!bridge?.subscribe) return
              if (!bridge.getSnapshot?.()?.loaded && !document.hidden) void bridge.refresh?.().catch(() => {})
              unsub = bridge.subscribe(() => setTick(n => n + 1))
              setTick(n => n + 1)
            }
            attach()
            if (!unsub) queueMicrotask(attach)
            return () => { alive = false; unsub?.() }
          }, [])
          return React.useMemo(() => {
            void tick
            return readTaskBySession()
          }, [tick])
        }

        const openLinkedTask = taskId => {
          if (!taskId) return
          const res = getPanelNavBus()?.navigate('task-board', { taskId })
          if (!res?.handled) ctx.layout?.selectPanel?.('task-board')
        }

        function useRangeSelect(order, valid) {
          const [selected, setSelected] = React.useState(() => new Set())
          const [anchor, setAnchor] = React.useState(null)
          const ids = React.useMemo(() => [...selected].filter(id => valid(id)), [selected, valid])
          const set = React.useMemo(() => new Set(ids), [ids])
          const clear = React.useCallback(() => { setSelected(new Set()); setAnchor(null) }, [])
          const selectAll = React.useCallback(list => setSelected(new Set(list)), [])
          const toggle = React.useCallback((id, checked, shiftKey = false) => {
            if (id === null) { clear(); return }
            setSelected(prev => {
              const next = new Set(prev)
              const flag = checked === undefined ? !next.has(id) : checked
              if (shiftKey && anchor !== null) {
                const from = order.indexOf(anchor), to = order.indexOf(id)
                if (from >= 0 && to >= 0) {
                  for (let i = Math.min(from, to), end = Math.max(from, to); i <= end; i++) {
                    if (flag) next.add(order[i]); else next.delete(order[i])
                  }
                  return next
                }
              }
              if (flag) next.add(id); else next.delete(id)
              return next
            })
            setAnchor(id)
          }, [anchor, clear, order])
          React.useEffect(() => {
            if (ids.length === 0) return undefined
            const onKey = e => {
              if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || e.keyCode === 229) return
              if (typeof document !== 'undefined' && document.querySelector('[role="dialog"][aria-modal="true"],[data-menu-popup],[role="menu"]')) return
              clear()
            }
            window.addEventListener('keydown', onKey)
            return () => window.removeEventListener('keydown', onKey)
          }, [ids.length, clear])
          return { ids, set, toggle, clear, selectAll }
        }

        let pageModCache = null
        let pageModPromise = null
        const pageModListeners = new Set()
        const initPageMod = mod => {
          if (pageModCache) return pageModCache
          const factory = typeof mod?.createGroupsPage === 'function' ? mod.createGroupsPage : (typeof mod === 'function' ? mod : null)
          if (!factory) return null
          pageModCache = factory({
            ctx, store, t, tf, op, addMany, connect, fetchSmart, postSmartOp, applyGroups,
            isSmartGroup, orderedMembers, dirName, relativeTime, countLabel, pendingKindOf,
            isFailedSession, statusDot, statusTag, TaskLink, sessionTitle, useMemberFilters, removeWithUndo, groupMenuItems, hasType,
            useLocale, useGroups, useSmart, useSmartMod, subscribeSessionList, useSessionStatuses, useSessionContentSearch,
            useTaskBySession, useDocumentDragging, useSessionDrop, useRangeSelect,
            GroupName, IconGroups, IconUngroup, GROUP_MIME, UNGROUPED_KEY,
          })
          return pageModCache
        }
        const loadPageMod = () => {
          if (pageModCache) return Promise.resolve(pageModCache)
          if (typeof require.syncChunk === 'function') {
            try { return Promise.resolve(initPageMod(require.syncChunk('./client.page.js'))) } catch {}
          }
          if (!pageModPromise && typeof require.async === 'function') {
            pageModPromise = require.async('./client.page.js')
              .then(mod => {
                const inst = initPageMod(mod)
                pageModListeners.forEach(fn => fn())
                return inst
              }, err => { pageModPromise = null; throw err })
          }
          return pageModPromise ?? Promise.resolve(null)
        }
        const LazyGroupsPage = typeof require.syncChunk === 'function'
          ? function SyncGroupsPage(props) {
            const Comp = initPageMod(require.syncChunk('./client.page.js'))?.GroupsPage ?? null
            return Comp ? h(Comp, props) : null
          }
          : function AsyncGroupsPage(props) {
            const [err, setErr] = React.useState(null)
            const [, setTick] = React.useState(0)
            React.useEffect(() => {
              if (pageModCache) return undefined
              const onReady = () => setTick(n => n + 1)
              pageModListeners.add(onReady)
              loadPageMod()?.catch(e => setErr(e?.message || t('loadFailed')))
              return () => pageModListeners.delete(onReady)
            }, [])
            const Comp = pageModCache?.GroupsPage ?? null
            if (Comp) return h(Comp, props)
            return h('div', { style: { padding: 24, color: err ? 'var(--dsw-alias-state-error-primary)' : 'var(--dsw-alias-label-secondary)' } }, err || t('loading'))
          }

        const useConversationActive = () => React.useSyncExternalStore(
          subscribePanelInfo,
          getConversationActiveSnapshot,
        )

        const search = ctx.uiWorkspace.sidebarSearching
        const nativeSearch = typeof search?.subscribe === 'function' && typeof search.getSnapshot === 'function'
        const subscribeSearch = fn => search.subscribe(fn)
        const useSidebarSearch = nativeSearch
          ? () => React.useSyncExternalStore(subscribeSearch, () => search.getSnapshot())
          : useSidebarQuery

        function SearchGroup({ sessionId }) {
          const group = groupOf(useGroups().groups, sessionId)
          return group ? h('span', { className: 'sgs-match-name', title: group.name }, group.name) : null
        }

        function useSidebarQuery() {
          const read = () => document.querySelector?.('[data-sidebar-workspace-header] input')?.value?.trim() ?? ''
          const [query, setQuery] = React.useState(read)
          const searching = Boolean(query)
          React.useEffect(() => {
            const sync = () => setQuery(read())
            const onInput = e => {
              if (e.target?.closest?.('[data-sidebar-workspace-header]')) sync()
            }
            sync()
            const off = [listen(document, 'input', onInput), listen(document, 'change', onInput)]
            if (searching) {
              let frame
              const afterAction = () => {
                cancelAnimationFrame(frame)
                frame = requestAnimationFrame(sync)
              }
              document.addEventListener('click', afterAction, true)
              document.addEventListener('keydown', afterAction, true)
              off.push(() => {
                document.removeEventListener('click', afterAction, true)
                document.removeEventListener('keydown', afterAction, true)
                cancelAnimationFrame(frame)
              })
            }
            return () => off.forEach(fn => fn())
          }, [searching])
          return query
        }

        function GroupMatches({ query, groups, byId }) {
          const contentHits = useSessionContentSearch(query, { archived: 'include', delayMs: 200 })
          const q = query.toLowerCase()
          const matches = groups.flatMap(group => group.sessionIds.flatMap(id => {
            const s = byId[id]
            if (!s || s.origin === 'subagent') return []
            const title = sessionTitle(s, id)
            if (!contentHits.has(id) && !title.toLowerCase().includes(q)) return []
            return [{ id, title, name: group.name, updatedAt: s.updatedAt ?? 0 }]
          })).toSorted((a, b) => b.updatedAt - a.updatedAt)
          if (!matches.length) return null
          return h('section', { className: 'sgs-root', 'aria-label': t('groupMatches') },
            h('div', { className: 'sgs-hint' }, t('groupMatches')),
            h('div', { className: 'sgs-matches' }, matches.map(({ id, title, name }) =>
              h('button', {
                key: id, type: 'button', className: 'sgs-row', title: `${title} · ${name}`,
                onClick: () => ctx.uiWorkspace.openSession(id),
              }, h('span', { className: 'sgs-title' }, title), h('span', { className: 'sgs-match-name' }, name)))))
        }

        const SidebarMember = React.memo(function SidebarMember({ id, summary, group, pinned, current, bulkSelected, hasBulkSelection, onBulkToggle, locale, task, readOnly }) {
          const title = sessionTitle(summary, id)
          const stop = fn => e => { e.preventDefault(); e.stopPropagation(); fn() }
          const open = () => ctx.uiWorkspace.openSession(id)
          const failed = Boolean(summary.failed || task?.runtimeError)
          return h('div', {
            className: `sgs-row sgs-member${current ? ' sgs-selected' : ''}${bulkSelected ? ' sgs-bulk-selected' : ''}`,
            'data-group-session-id': id,
            'data-bulk-selected': bulkSelected || undefined,
            role: 'treeitem', 'aria-selected': bulkSelected || current, tabIndex: 0, title,
            draggable: !readOnly,
            onDragStart: readOnly ? undefined : e => {
              e.dataTransfer.effectAllowed = 'move'
              e.dataTransfer.setData('text/plain', id)
              e.dataTransfer.setData(MEMBER_MIME, id)
            },
            onClick: e => {
              if (!readOnly && (e.shiftKey || e.metaKey || e.ctrlKey)) { e.preventDefault(); e.stopPropagation(); window.getSelection?.()?.removeAllRanges?.(); onBulkToggle(id, e.shiftKey); return }
              if (hasBulkSelection) onBulkToggle(null, false)
              open()
            },
            onKeyDown: e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); open() } },
            onContextMenu: e => {
              e.preventDefault()
              e.stopPropagation()
              ctx.contextMenus.open({ kind: 'session', value: { sessionId: id, displayTitle: title } }, { x: e.clientX, y: e.clientY })
            },
          },
          h('span', { className: 'sgs-slot' }, summary.running && !summary.pendingKind
            ? h('span', { className: 'sgs-running', role: 'img', 'aria-label': t('filterRunning') })
            : statusDot(failed, summary.pendingKind, false, 8)),
          h('span', { className: 'sgs-title', title }, title),
          task ? h(TaskLink, { task, compact: true }) : null,
          h('span', { className: 'sgs-rest' },
            summary.pendingKind
              ? h('span', { className: 'sgs-time sgs-pending', title: failed ? failedLabel() : undefined }, pendingLabelOf(summary.pendingKind))
              : failed ? h('span', { className: 'sgs-time sgs-failed' }, failedLabel())
                : h('span', { className: 'sgs-time' }, relativeTime(summary.updatedAt, locale)),
            pinned ? h('span', { className: 'sgs-pinmark', title: t('unpin') }, h(IconPinFillRegular, { size: 12 })) : null),
          readOnly ? null : h('span', { className: 'sgs-actions' },
            h('button', {
              type: 'button', className: 'sgs-btn', tabIndex: -1, 'aria-pressed': pinned,
              title: pinned ? t('unpin') : t('pin'), 'aria-label': pinned ? t('unpin') : t('pin'),
              onClick: stop(() => void op({ action: 'pin', sessionId: id, pinned: !pinned }).catch(() => {})),
            }, h(pinned ? IconPinFillRegular : IconPinOutlineRegular, { size: 13 })),
            h('button', {
              type: 'button', className: 'sgs-btn', tabIndex: -1,
              title: `${t('remove')} · ${group.name}`, 'aria-label': t('remove'),
              onClick: stop(() => void op({ action: 'remove', sessionId: id }).catch(() => {})),
            }, h(IconUngroup, { size: 13 }))))
        })

        const SidebarFolder = React.memo(function SidebarFolder({ group, index, groups, byId, view, currentId, bulkSet, hasBulkSelection, onBulkToggle, locale, taskBySession, smartIds }) {
          const smart = isSmartGroup(group)
          const collapsed = view.collapsed.has(group.id)
          const editing = view.editing === `sidebar:${group.id}`
          const [over, setOver] = React.useState(false)
          const depth = React.useRef(0)
          const setCollapsed = value => {
            const next = new Set(view.collapsed)
            if (value) next.add(group.id); else next.delete(group.id)
            store.setView({ collapsed: next })
          }
          const members = orderedMembers(group, byId, smartIds)
            .filter(id => byId[id] && byId[id].origin !== 'subagent')
          const pinned = new Set(group.pinned)
          const containsCurrent = currentId !== undefined && members.includes(currentId)
          const failedCount = members.filter(id => Boolean(byId[id]?.failed || taskBySession?.get(id)?.runtimeError)).length
          const waitingCount = members.filter(id => Boolean(byId[id]?.pendingKind)).length
          const accepts = e => hasType(e, GROUP_MIME) || (!smart && hasType(e, 'text/plain'))
          const dropProps = {
            onDragEnter: e => { if (!accepts(e)) return; e.preventDefault(); depth.current += 1; setOver(true) },
            onDragOver: e => { if (!accepts(e)) return; e.preventDefault(); e.stopPropagation(); e.dataTransfer.dropEffect = 'move' },
            onDragLeave: () => { depth.current = Math.max(0, depth.current - 1); if (depth.current === 0) setOver(false) },
            onDrop: e => {
              depth.current = 0
              setOver(false)
              if (hasType(e, GROUP_MIME)) {
                e.preventDefault(); e.stopPropagation()
                const dragged = e.dataTransfer.getData(GROUP_MIME)
                const from = groups.findIndex(g => g.id === dragged)
                if (from < 0 || from === index) return
                const beforeGroupId = from < index ? groups[index + 1]?.id : group.id
                void op({ action: 'move_group', groupId: dragged, beforeGroupId }).catch(() => {})
                return
              }
              if (smart) return
              const id = e.dataTransfer.getData('text/plain')?.trim()
              const summary = id ? ctx.sessions.list.getSnapshot()?.byId?.[id] : undefined
              if (!summary || summary.blank) return
              e.preventDefault(); e.stopPropagation()
              if (collapsed) setCollapsed(false)
              if (!group.sessionIds.includes(id)) void op({ action: 'add', groupId: group.id, sessionId: id }).catch(() => {})
            },
          }
          const stop = fn => e => { e.preventDefault(); e.stopPropagation(); fn() }
          return h('div', { className: `sgs-folder${over ? ' sgs-dropping' : ''}`, role: 'group', ...dropProps },
            h('div', {
              className: 'sgs-row sgs-head', role: 'treeitem', 'aria-expanded': !collapsed, tabIndex: 0,
              draggable: !editing,
              onDragStart: e => {
                e.dataTransfer.effectAllowed = 'move'
                e.dataTransfer.setData(GROUP_MIME, group.id)
              },
              onClick: () => { if (!editing) setCollapsed(!collapsed) },
              onDoubleClick: stop(() => store.setView({ editing: `sidebar:${group.id}` })),
              onKeyDown: e => {
                if (e.target !== e.currentTarget) return
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setCollapsed(!collapsed) }
                if (e.key === 'F2') { e.preventDefault(); store.setView({ editing: `sidebar:${group.id}` }) }
                if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); store.setView({ pendingDelete: group }) }
              },
            },
            h('span', { className: `sgs-slot sgs-folder-icon${containsCurrent && collapsed ? ' sgs-active' : ''}` },
              h('span', { className: 'sgs-glyph' }, h(smart ? IconSparkleRegular : (collapsed ? IconFolderCloseRegular : IconFolderOpenRegular), { size: 15 })),
              h('span', { className: 'sgs-chev' }, h(IconChevron, { size: 12, open: !collapsed }))),
            editing
              ? h(GroupName, { group, className: 'sgs-rename' })
              : h('span', { className: 'sgs-title sgs-gname', title: group.name }, group.name),
            editing ? null : h('span', { className: 'sgs-rest' },
              collapsed ? statusDot(failedCount > 0, waitingCount > 0, false, 8) : null,
              h('span', { className: 'sgs-count' }, members.length)),
            editing ? null : h('span', { className: 'sgs-actions' },
              h('button', {
                type: 'button', className: 'sgs-btn', title: t('rename'), 'aria-label': t('rename'),
                onClick: stop(() => store.setView({ editing: `sidebar:${group.id}` })),
              }, h(IconEditOutlineRegular, { size: 13 })),
              h('button', {
                type: 'button', className: 'sgs-btn sgs-danger', title: t('delete'), 'aria-label': t('delete'),
                onClick: stop(() => {
                  store.setView({ pendingDelete: group })
                }),
              }, h(IconTrashOutlineRegular, { size: 13 })))),
            collapsed ? null : members.length === 0
              ? (smart ? null : h('div', { className: 'sgs-hint' }, t('dropInto')))
              : members.map(id => h(SidebarMember, {
                key: id, id, summary: byId[id], group, pinned: !smart && pinned.has(id), current: id === currentId,
                bulkSelected: !smart && bulkSet.has(id), hasBulkSelection, onBulkToggle, locale,
                task: taskBySession?.get(id) ?? null, readOnly: smart,
              })))
        })

        function DeleteConfirmOverlay() {
          useLocale()
          useGroups()
          const view = store.view()
          if (!view.pendingDelete) return null
          return h(Modal, {
            open: true,
            tone: 'warning',
            onClose: () => store.setView({ pendingDelete: null }),
            title: t('delete'),
            closeLabel: t('cancel'),
            description: tf('deleteConfirm', { name: view.pendingDelete.name }),
            footer: h(React.Fragment, null,
              h(Button, { variant: 'outline', 'data-modal-autofocus': true, onClick: () => store.setView({ pendingDelete: null }) }, t('cancel')),
              h(Button, {
                variant: 'primary', className: 'sg-danger-fill',
                onClick: () => {
                  const target = view.pendingDelete
                  store.setView({ pendingDelete: null })
                  if (target) void deleteWithUndo(target).catch(() => {})
                },
              }, t('delete'))),
          })
        }

        function SidebarGroups({ wide = true }) {
          const query = useSidebarSearch()
          const searching = Boolean(query)
          const loc = useLocale()
          const { groups } = useGroups()
          const smart = useSmart(groups.some(isSmartGroup))
          const smartMatches = smart?.matchesByGroup
          const showCurrent = useConversationActive()
          const { byId, currentId } = useSidebarSessions(groups, smartMatches, showCurrent)
          const taskBySession = useTaskBySession()
          const view = store.view()
          const dragging = useDocumentDragging()
          const [bulkBusy, setBulkBusy] = React.useState(false)
          const [bulkMenu, setBulkMenu] = React.useState(false)
          const rootRef = React.useRef(null)
          const manualGroups = React.useMemo(() => groups.filter(g => !isSmartGroup(g)), [groups])
          const visibleMemberIds = React.useMemo(() => manualGroups.flatMap(g =>
            view.collapsed.has(g.id) ? [] : orderedMembers(g, byId).filter(id => byId[id] && byId[id].origin !== 'subagent')), [manualGroups, byId, view.collapsed])
          const validMember = React.useCallback(id => Boolean(byId[id] && byId[id].origin !== 'subagent'), [byId])
          const { ids: activeBulkIds, set: activeBulkSet, toggle: toggleBulk, clear: clearBulk } = useRangeSelect(visibleMemberIds, validMember)
          const onBulkToggle = React.useCallback((id, shiftKey) => { if (id === null) setBulkMenu(false); toggleBulk(id, undefined, shiftKey) }, [toggleBulk])
          const runBulk = async fn => {
            if (!activeBulkIds.length || bulkBusy) return
            setBulkBusy(true); setBulkMenu(false)
            try { await fn(); clearBulk() } catch {} finally { setBulkBusy(false) }
          }
          const moveBulkTo = target => { if (target) void runBulk(() => addMany(target, activeBulkIds)) }
          const removeBulk = () => runBulk(() => removeWithUndo(activeBulkIds))
          const hideCss = React.useMemo(() => {
            const safe = id => /^[\w.:-]+$/.test(id)
            if (searching) return ''
            const hidden = manualGroups.flatMap(g => g.sessionIds).filter(safe)
            return hidden.length === 0 ? ''
              : `${hidden.map(id => `[data-sidebar-list-area] [data-row-key="session:${id}"]`).join(',')}{display:none!important}`
          }, [searching, manualGroups])
          const hideSheetRef = React.useRef(null)
          const detachHideSheet = React.useCallback(() => {
            const sheet = hideSheetRef.current
            if (!sheet) return
            hideSheetRef.current = null
            try { if (document?.adoptedStyleSheets) document.adoptedStyleSheets = [...document.adoptedStyleSheets].filter(s => s !== sheet) } catch {}
          }, [])
          React.useLayoutEffect(() => {
            const Sheet = globalThis.CSSStyleSheet
            if (!wide || !hideCss || typeof Sheet !== 'function' || !document?.adoptedStyleSheets) { detachHideSheet(); return undefined }
            const sheet = hideSheetRef.current ?? (hideSheetRef.current = new Sheet())
            try {
              sheet.replaceSync(hideCss)
              const current = [...document.adoptedStyleSheets]
              if (!current.includes(sheet)) document.adoptedStyleSheets = [...current, sheet]
            } catch {}
            return undefined
          }, [wide, hideCss, detachHideSheet])
          React.useEffect(() => detachHideSheet, [detachHideSheet])
          React.useEffect(() => {
            if (!wide || !dragging || searching) return undefined
            const outside = e => hasType(e, MEMBER_MIME) && Boolean(e.target?.closest?.('[data-sidebar-list-area]')) && !rootRef.current?.contains(e.target)
            const over = e => { if (outside(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'move' } }
            const drop = e => {
              if (!outside(e)) return
              const id = e.dataTransfer.getData(MEMBER_MIME)
              e.preventDefault()
              e.stopPropagation()
              if (id) void removeWithUndo([id]).catch(() => {})
            }
            const a = listen(document, 'dragover', over), b = listen(document, 'drop', drop)
            return () => { a(); b() }
          }, [wide, dragging, searching])
          const newDrop = useSessionDrop(null, sessionId => {
            void op({ action: 'create', name: t('defaultName'), sessionId })
              .then(({ groupId }) => store.setView({ editing: `sidebar:${groupId}` }))
              .catch(() => {})
          })
          if (!wide) return null
          if (searching) return typeof query === 'string' && manualGroups.length ? h(GroupMatches, { key: query, query, groups: manualGroups, byId }) : null
          const showDropNew = dragging || newDrop.over
          if (groups.length === 0 && !showDropNew) return null
          return h('div', {
            ref: rootRef,
            className: 'sgs-root', role: 'tree', 'aria-label': t('panel'),
          },
          activeBulkIds.length > 0 ? h('div', { className: 'sgs-bulk', role: 'region', 'aria-live': 'polite' },
            h('span', { className: 'sgs-bulk-count' }, tf('selectedCount', { n: activeBulkIds.length })),
            h('span', { className: 'sgs-bulk-actions' },
              manualGroups.length > 1 ? h(Menu, {
                open: bulkMenu, onClose: () => setBulkMenu(false), portal: true, align: 'end',
                items: groupMenuItems(manualGroups),
                onSelect: moveBulkTo,
                anchor: h('button', { type: 'button', className: 'sgs-btn', disabled: bulkBusy, title: t('moveTo'), 'aria-label': t('moveTo'), 'aria-haspopup': 'menu', 'aria-expanded': bulkMenu, onClick: () => setBulkMenu(v => !v) }, h(IconFolderOpenRegular, { size: 13 })),
              }) : null,
              h('button', { type: 'button', className: 'sgs-btn', disabled: bulkBusy, title: t('remove'), 'aria-label': t('remove'), onClick: () => void removeBulk() }, h(IconUngroup, { size: 13 })),
              h('button', { type: 'button', className: 'sgs-btn', disabled: bulkBusy, title: t('clearSelection'), 'aria-label': t('clearSelection'), onClick: () => onBulkToggle(null, false) }, h(IconCloseOutlineRegular, { size: 13 })))) : null,
          groups.map((group, index) => h(SidebarFolder, {
            key: group.id, group, index, groups, byId, view, currentId,
            bulkSet: activeBulkSet, hasBulkSelection: activeBulkIds.length > 0, onBulkToggle, locale: loc.active,
            taskBySession, smartIds: smartMatches?.[group.id],
          })),
          showDropNew ? h('div', { className: `sgs-row sgs-dropnew${newDrop.over ? ' sgs-dropping' : ''}`, ...newDrop.props },
            h('span', { className: 'sgs-slot' }, h(IconPlusOutlineRegular, { size: 14 })),
            h('span', { className: 'sgs-title' }, t('dropNew'))) : null)
        }

        if (nativeSearch) {
          ctx.slots.inject('sidebar.session.search.meta', () => ctx.slots.register({
            name: 'sidebar.session.search.meta', id: PANEL_ID, order: 20,
          }, SearchGroup))
        }
        ctx.slots.inject('sidebar.sections', () => ctx.slots.register({
          name: 'sidebar.sections', id: PANEL_ID, order: 20, locale: NS,
        }, SidebarGroups))

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: 'session-groups-confirm', order: 1000,
        }, DeleteConfirmOverlay))

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: PANEL_ID, locale: NS,
        }, LazyGroupsPage))

        function SessionGroupsToolRow({ phase, block, inspect, useDisclosure }) {
          const { expanded, toggle } = useDisclosure()
          const settled = phase === 'result' && block && 'kind' in block
          const call = settled ? block.call : block
          let args = {}
          try {
            const parsed = JSON.parse(call?.argsRaw ?? '{}')
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) args = parsed
          } catch {}
          const text = settled && Array.isArray(block.content)
            ? block.content.filter(item => item.type === 'text').map(item => item.text).join('\n') : ''
          let payload = null
          if (text) { try { payload = JSON.parse(text) } catch {} }
          const action = typeof args.action === 'string' ? args.action : block?.args?.text?.('action') ?? ''
          const state = phase === 'preparing' ? 'preparing'
            : !settled ? 'running'
              : block.error?.code === 'interrupted' ? 'stopped'
                : block.isError ? 'error' : 'ok'
          const running = state === 'preparing' || state === 'running'
          let detail = ''
          if (state === 'stopped') detail = t('tvStopped')
          else if (state === 'error') detail = text.split('\n')[0] || ''
          else {
            const parts = []
            if (typeof args.name === 'string' && args.name) parts.push(args.name)
            else if (typeof args.groupId === 'string' && args.groupId) parts.push(args.groupId)
            if (typeof args.pinned === 'boolean') parts.push(t(args.pinned ? 'tvPinned' : 'tvUnpinned'))
            if (Array.isArray(payload?.groups)) parts.push(tf('tvGroupsCount', { n: payload.groups.length }))
            detail = parts.join(' · ')
          }
          const summary = state === 'error' || state === 'stopped' ? detail : [action, detail].filter(Boolean).join(' · ')
          const inputText = Object.keys(args).length > 0 ? JSON.stringify(args, null, 2) : ''
          const outputText = payload !== null ? JSON.stringify(payload, null, 2) : text
          const expandable = state !== 'preparing' && Boolean(inputText || outputText)
          const open = expanded && expandable
          return h('div', { className: 'sg-tv', 'data-inspect-scope': '', 'data-tool': 'session_groups', 'data-state': state },
            h(DisclosureRow, {
              rowClassName: 'sg-tv-row',
              icon: h(IconFolderOpenRegular, { size: 14 }),
              title: t('panel'),
              running,
              open,
              expandable,
              expandOnRowClick: true,
              keepContentWhenOpen: true,
              onToggle: toggle,
              collapsedContent: state === 'preparing' || !summary ? null : h(React.Fragment, null,
                h('span', { className: 'sg-tv-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
                h('span', { className: `sg-tv-summary${state === 'error' ? ' is-err' : state === 'stopped' ? ' is-stop' : ''}`, title: summary },
                  h(TextShimmer, null, summary))),
            },
            open ? h('div', { className: 'sg-tv-body' },
              h('div', { className: 'sg-tv-io' },
                inputText ? h('div', { className: 'sg-tv-io-sec' },
                  h('span', { className: 'sg-tv-io-label' }, t('tvInput')),
                  h('span', { className: 'sg-tv-io-text' }, inputText)) : null,
                inputText && outputText ? h('span', { className: 'sg-tv-io-div', 'aria-hidden': true }) : null,
                outputText ? h('div', { className: 'sg-tv-io-sec' },
                  h('span', { className: 'sg-tv-io-label' }, t('tvOutput')),
                  h('span', { className: 'sg-tv-io-text', 'data-error': state === 'error' || undefined }, outputText)) : null),
              inspect ? h(InspectButton, { label: t('tvInspect'), onClick: inspect }) : null) : null))
        }

        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
          name: 'tool.call.toolview', key: 'session_groups', locale: NS, priority: -10,
        }, SessionGroupsToolRow))

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 20, locale: NS, label: () => t('panel'),
        }, ({ size }) => h(IconGroups, { size: size ?? 16 })))
      },
      _internal: { orderedMembers, groupOf },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `.sgs-root,.sg-tv,.sgs-modal{--sg-t1:var(--dsw-alias-label-primary);--sg-t2:var(--dsw-alias-label-secondary);--sg-t3:var(--dsw-alias-label-tertiary);--sg-hv:var(--dsw-alias-interactive-bg-hover);--sg-b1:var(--dsw-alias-border-l1);--sg-b2:var(--dsw-alias-border-l2);--sg-ac:var(--dsw-alias-state-business-primary);--sg-ring:var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));--sg-er:var(--dsw-alias-state-error-primary);--sg-wn:var(--dsw-alias-state-warn-label);--sg-mp:var(--dsw-alias-bg-layer-1);--sg-cf:var(--dsw-alias-card-fill);--sg-act:var(--dsw-specific-sidebar-nav-item-active);--sg-rs:var(--dsw-radius-sm);--sg-rm:var(--dsw-radius-md);--sg-rx:var(--dsw-radius-xl)}.sg-tv,.sg-tv-body{display:flex;flex-direction:column}.sg-tv-row,.sg-tv-body{min-width:0}.sgs-row,.sgs-bulk{display:flex;align-items:center}.sgs-bulk-actions,.sgs-slot,.sgs-rest,.sgs-btn{display:inline-flex;align-items:center}.sgs-bulk-actions,.sgs-slot,.sgs-rest,.sgs-task-dot,.sgs-actions,.sg-tv-sep{flex:none}.sgs-bulk-count,.sg-tv-summary{flex:1 1 auto}.sgs-bulk-count,.sgs-title,.sg-tv-summary{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sgs-bulk-count{font-variant-numeric:tabular-nums;font-weight:500}.sgs-slot,.sgs-btn{justify-content:center}.sg-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:color-mix(in srgb,var(--dsw-alias-state-error-primary) 86%,var(--dsw-alias-label-primary));--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color)}.sg-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}.sgs-root{margin-bottom:10px;padding-bottom:8px;border-bottom:.5px solid var(--sg-b1)}.sgs-root>*+*,.sgs-folder>*+*{margin-top:2px}.sgs-folder{border-radius:var(--sg-rm);transition:box-shadow .12s var(--ds-ease-in-out,ease)}.sgs-folder.sgs-dropping{box-shadow:inset 0 0 0 1.5px var(--sg-ac)}.sgs-row,.sgs-bulk{position:relative;height:32px;border-radius:var(--sg-rm);border-inline:var(--dsh-sidebar-paint-inset,3px) solid transparent;background-clip:padding-box;box-sizing:border-box}.sgs-row{padding:0 8px 0 calc(var(--dsh-sidebar-row-padding,12px) - var(--dsh-sidebar-paint-inset,3px));cursor:pointer;user-select:none;-webkit-user-select:none;color:var(--sg-t1);outline:none}.sgs-row:focus-visible{box-shadow:inset 0 0 0 1.5px var(--sg-ring)}.sgs-row.sgs-selected{background-color:var(--sg-hv)}.sgs-row.sgs-bulk-selected{background-color:color-mix(in srgb,var(--sg-ac) 10%,var(--sg-hv));box-shadow:inset 2px 0 0 var(--sg-ac)}.sgs-bulk{gap:4px;padding:0 6px 0 calc(var(--dsh-sidebar-row-padding,12px) - var(--dsh-sidebar-paint-inset,3px));background-color:var(--sg-mp);color:var(--sg-t2);font-size:12px;line-height:18px}.sgs-bulk-actions{gap:2px}.sgs-slot{width:16px;height:20px;color:var(--sg-t3)}.sgs-folder-icon.sgs-active{color:var(--sg-ac)}.sgs-chev{display:none;align-items:center}.sgs-glyph{display:inline-flex}.sgs-title{flex:1;margin:0 6px 0 var(--dsh-sidebar-label-gap,6px);font-size:14px;line-height:20px}.sgs-member .sgs-title{color:var(--sg-t1)}.sgs-rest{gap:4px}.sgs-time,.sgs-count{font-size:10px;line-height:16px;color:var(--sg-t3)}.sgs-pending,.sgs-failed{font-weight:500}.sgs-pending{color:var(--sg-wn)}.sgs-failed{color:var(--sg-er)}.sgs-count{font-size:12px;line-height:20px}.sgs-pinmark{display:inline-flex;color:var(--dsw-alias-label-caption)}.sgs-task-dot{display:grid;place-items:center;width:24px;height:24px;padding:0;border:0;background:none;border-radius:50%;corner-shape:round;cursor:pointer}.sgs-task-dot>.sg-task-dot{width:7px;height:7px;border-radius:50%;corner-shape:round}.sgs-task-dot:focus-visible,.sgs-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--sg-ring);outline-offset:1px}.sgs-actions{display:none;align-items:center;gap:2px;margin-right:-4px}.sgs-btn{width:22px;height:22px;padding:0;border:0;border-radius:var(--sg-rs);background:0 0;color:var(--sg-t3);cursor:pointer}.sgs-btn:disabled{opacity:.4;cursor:default}.sgs-btn[aria-pressed=true]{color:var(--sg-t1)}.sgs-running{width:6px;height:6px;border-radius:50%;corner-shape:round;background:var(--sg-ac);animation:sgs-pulse 1.4s ease-in-out infinite}@keyframes sgs-pulse{50%{opacity:.35}}.sgs-rename{flex:1;min-width:0;height:24px;margin:0 0 0 var(--dsh-sidebar-label-gap,6px);padding:0 6px;border:.5px solid var(--sg-ring);border-radius:var(--sg-rs);background:var(--dsw-alias-bg-base);color:var(--sg-t1);font:inherit;font-size:14px;line-height:20px;outline:none}.sgs-rename:focus-visible{box-shadow:0 0 0 1.5px var(--sg-ring)}.sgs-hint{height:28px;padding-inline-start:calc(var(--dsh-sidebar-row-padding,12px) + 16px + var(--dsh-sidebar-label-gap,6px));font-size:12px;line-height:28px;color:var(--sg-t3)}.sgs-dropnew{border:.5px dashed var(--dsw-alias-border-l4);color:var(--sg-t3)}.sgs-dropnew .sgs-title{color:inherit;font-size:13px}.sgs-dropnew.sgs-dropping{border-color:var(--sg-ac);color:var(--sg-t1);background:var(--sg-hv)}.sgs-matches{max-height:150px;overflow-y:auto}.sgs-matches>.sgs-row{width:100%;font:inherit;text-align:start;border-block:0;background-color:transparent}.sgs-match-name{flex:0 1 auto;max-width:40%;margin-inline:6px 2px;padding:0 6px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:none}.sg-tv-sep{width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}.sg-tv-summary{font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0))}.sg-tv-summary.is-err,.sg-tv-io-text[data-error]{color:var(--sg-er)}.sg-tv-summary.is-stop{color:var(--sg-wn)}.sg-tv-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--sg-b1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}.sg-tv-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto;overscroll-behavior:contain}.sg-tv-io-sec::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--sg-rs)}.sg-tv-io-sec::-webkit-scrollbar-track{margin:6px 0}.sg-tv-io-div{grid-column:1/-1;height:.5px;background:var(--sg-b2)}.sg-tv-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}.sg-tv-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--sg-t2)}@media(hover:hover){.sgs-row:hover{background:var(--sg-hv)}.sgs-head:hover .sgs-chev{display:inline-flex}.sgs-head:hover .sgs-glyph{display:none}.sgs-row:hover .sgs-actions,.sgs-row:focus-within .sgs-actions{display:inline-flex}.sgs-row:hover .sgs-rest,.sgs-row:focus-within .sgs-rest{display:none}.sgs-btn:hover{color:var(--sg-t1);background:var(--sg-hv)}.sgs-btn.sgs-danger:hover{color:var(--sg-er)}}@media(hover:none){.sgs-member .sgs-actions{display:inline-flex}.sgs-member .sgs-time:not(.sgs-pending):not(.sgs-failed),.sgs-member .sgs-pinmark{display:none}.sgs-member .sgs-pending,.sgs-member .sgs-failed,.sgs-member .sgs-task-dot{margin-right:4px}}@media(pointer:coarse),(max-width:768px){.sgs-head.sgs-row .sgs-actions{display:none}.sgs-head.sgs-row .sgs-rest{display:inline-flex}}@media(pointer:coarse){.sgs-rename{font-size:16px}.sgs-row{min-height:38px;height:auto;padding-block:4px}.sgs-btn{width:30px;height:30px}}@media(prefers-reduced-motion:reduce){.sgs-running{animation:none}.sgs-folder{transition:none}}html[data-sgs-h] .sgs-running{animation-play-state:paused}` },
    },
  }),
})
