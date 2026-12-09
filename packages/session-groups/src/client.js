window.__ModuleLoader__.load({
  id: 'dsh-session-groups',
  factory(require) {
    const React = require('react')
    const ReactDOM = require('react-dom')
    const {
      Button, Checkbox, DisclosureRow, Input, Menu, Modal, StateDot, Tag, TextShimmer,
      IconChevronDownOutlineRegular, IconChevronUpOutlineRegular,
      IconCloseOutlineRegular, IconEditOutlineRegular, IconFolderCloseRegular, IconFolderOpenRegular,
      InspectButton, IconPinFillRegular, IconPinOutlineRegular, IconPlusOutlineRegular, IconSearchOutlineRegular,
      IconSparkleRegular, IconTrashOutlineRegular, IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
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
      failedBadge: '{n} interrupted',
      statusFailed: 'Interrupted',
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
      failedBadge: '{n} 异常中断',
      statusFailed: '异常中断',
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
    function readCollapsed() {
      try {
        const raw = JSON.parse(localStorage.getItem(COLLAPSED_KEY) ?? '[]')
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
          if (patch.collapsed) { try { localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...patch.collapsed])) } catch {} }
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
      inject: ['slots', 'locale', 'sessions', 'uiWorkspace', 'contextMenus', 'layout', 'uiSession', 'uiSession.sessionStatus'],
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
          if ((Number.isFinite(smartRev) && smartRev !== lastSmartRev) || (groups.some(isSmartGroup) && !smartStore.get())) {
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
          const onWake = () => { if (!document.hidden) fetchGroups(false) }
          const onMessage = event => {
            if (Array.isArray(event?.data?.groups)) applyGroups(event.data.groups, false)
          }
          window.addEventListener('focus', onWake)
          document.addEventListener('visibilitychange', onWake)
          channel?.addEventListener('message', onMessage)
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
            window.removeEventListener('focus', onWake)
            document.removeEventListener('visibilitychange', onWake)
            channel?.removeEventListener('message', onMessage)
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
          for (const e of prior) byGroup.set(e.groupId, [...(byGroup.get(e.groupId) ?? []), e.sessionId])
          for (const [groupId, sessionIds] of byGroup) {
            if (store.getSnapshot().groups.some(g => g.id === groupId)) await addMany(groupId, sessionIds)
          }
          for (const e of prior.toReversed()) {
            if (e.pinned) await op({ action: 'pin', sessionId: e.sessionId, pinned: true })
          }
        }

        const removeWithUndo = async sessionIds => {
          const groups = store.getSnapshot().groups
          const prior = sessionIds.flatMap(sessionId => {
            const g = groupOf(groups, sessionId)
            return g ? [{ sessionId, groupId: g.id, name: g.name, pinned: g.pinned.includes(sessionId) }] : []
          })
          for (const sessionId of sessionIds) await op({ action: 'remove', sessionId })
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
                store.setView({ editing: `sidebar:${groupId}` })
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
          failed ? h(StateDot, { state: 'error', size })
            : pendingKind ? h(StateDot, { state: 'warning', size })
              : running ? h(StateDot, { state: 'ongoing' }) : null
        )
        const statusTag = (failed, pendingKind) => (
          failed ? h(Tag, { tone: 'danger' }, failedLabel())
            : pendingKind ? h(Tag, { tone: 'warning' }, pendingLabelOf(pendingKind)) : null
        )
        const EMPTY_STATUS_MAP = new Map()
        const subscribeLocale = fn => ctx.locale.subscribe(fn)
        const getLocaleSnapshot = () => ctx.locale.getSnapshot()
        const subscribeSessionList = fn => ctx.sessions.list.subscribe(fn)
        const getSessionListSnapshot = () => ctx.sessions.list.getSnapshot()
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
        const useSmart = () => React.useSyncExternalStore(smartStore.sub, smartStore.get)
        let smartModCache = null
        let smartModPromise = null
        const smartModListeners = new Set()
        const initSmartMod = mod => {
          if (smartModCache) return smartModCache
          if (typeof mod?.createSmartModule !== 'function') return null
          smartModCache = mod.createSmartModule({
            ctx, op, postSmartOp, refreshSmart: fetchSmart, applyGroups, notifyUndo, removeWithUndo,
            dirName, relativeTime, countLabel, pendingKindOf, pendingLabelOf, isFailedSession, failedLabel, openLinkedTask, store,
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
        const useSessions = () => React.useSyncExternalStore(subscribeSessionList, getSessionListSnapshot)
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

        function highlight(text, q) {
          if (!q) return text
          const at = text.toLowerCase().indexOf(q)
          if (at < 0) return text
          return [text.slice(0, at), h('mark', { key: 'm' }, text.slice(at, at + q.length)), text.slice(at + q.length)]
        }

        const PICK_LIMIT = 50
        const dirName = cwd => (cwd ?? '').split(/[\\/]/).filter(Boolean).pop() ?? ''
        const countLabel = n => n === 1 ? t('sessionOne') : tf('sessions', { n })

        function Picker({ group, groups, list, onClose }) {
          const [query, setQuery] = React.useState('')
          const [active, setActive] = React.useState(0)
          const inputRef = React.useRef(null)
          const listRef = React.useRef(null)
          React.useEffect(() => { inputRef.current?.focus() }, [])
          const q = query.trim().toLowerCase()
          const { items, total } = React.useMemo(() => {
            const owner = new Map()
            for (const g of groups) for (const id of g.sessionIds) owner.set(id, g)
            const all = list.ids
              .map(id => list.byId[id])
              .filter(s => s && !s.blank && s.origin !== 'subagent' && owner.get(s.id) !== group)
              .filter(s => !q || (s.displayTitle ?? '').toLowerCase().includes(q) || dirName(s.cwd).toLowerCase().includes(q) || s.id.startsWith(q))
              .toSorted((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
            return { items: all.slice(0, PICK_LIMIT).map(s => ({ s, owner: owner.get(s.id) })), total: all.length }
          }, [list, groups, group, q])
          const current = Math.min(active, Math.max(items.length - 1, 0))
          React.useEffect(() => {
            listRef.current?.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
          }, [current, items])
          const add = item => { if (item) void op({ action: 'add', groupId: group.id, sessionId: item.s.id }).catch(() => {}) }
          const onKeyDown = e => {
            if (e.nativeEvent.isComposing || e.keyCode === 229) return
            if (e.key === 'ArrowDown') { e.preventDefault(); setActive(Math.max(0, Math.min(current + 1, items.length - 1))) }
            else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(Math.max(current - 1, 0)) }
            else if (e.key === 'Enter') { e.preventDefault(); add(items[current]) }
            else if (e.key === 'Escape') {
              e.preventDefault(); e.stopPropagation()
              if (query) { setQuery(''); setActive(0) } else onClose()
            }
          }
          const status = items.length === 0
            ? (q ? tf('noMatches', { q: query.trim() }) : t('noCandidates'))
            : total > PICK_LIMIT ? tf('moreResults', { n: PICK_LIMIT }) : null
          const kbd = (key, label) => h('span', null, h('kbd', null, key), label)
          return h('div', { className: 'sg-sp' },
            h(Input, {
              ref: inputRef,
              type: 'search',
              icon: h(IconSearchOutlineRegular, { size: 14 }),
              value: query,
              placeholder: t('searchPlaceholder'),
              'aria-label': t('searchPlaceholder'),
              role: 'combobox',
              'aria-expanded': true,
              'aria-controls': `sg-results-${group.id}`,
              'aria-activedescendant': items[current] ? `sg-opt-${group.id}-${items[current].s.id}` : undefined,
              onChange: e => { setQuery(e.target.value); setActive(0) },
              onKeyDown,
            }),
            items.length > 0 ? h('div', { ref: listRef, id: `sg-results-${group.id}`, className: 'sg-sp-results', role: 'listbox' },
              items.map((item, i) => h('button', {
                key: item.s.id, id: `sg-opt-${group.id}-${item.s.id}`, type: 'button', tabIndex: -1,
                className: 'sg-result', role: 'option', 'aria-selected': i === current,
                onMouseMove: () => { if (i !== current) setActive(i) },
                onMouseDown: e => e.preventDefault(),
                onClick: () => { add(item); inputRef.current?.focus() },
              },
              h('span', { className: `sg-result-title${q ? '' : ' sg-plain'}` }, highlight(item.s.displayTitle || item.s.id, q)),
              h('span', { className: 'sg-result-meta' }, item.owner ? tf('inGroup', { name: item.owner.name }) : dirName(item.s.cwd)),
              h('span', { className: 'sg-result-add' }, h(IconPlusOutlineRegular, { size: 14 }))))) : null,
            status ? h('p', { className: 'sg-note' }, status) : null,
            h('div', { className: 'sg-spfoot' },
              h('div', { className: 'sg-hint' }, kbd('↑↓', t('hintMove')), kbd('↵', t('hintAdd')), kbd('Esc', t('hintClose'))),
              h(Button, { size: 'sm', variant: 'ghost', onClick: onClose }, t('done'))))
        }

        function RailGroupItem({ group, index, groups, list, statuses, taskBySession, smartMatches, selected, onSelect }) {
          const [over, setOver] = React.useState(false)
          const depth = React.useRef(0)
          const smart = isSmartGroup(group)
          const memberIds = smart ? (smartMatches?.[group.id] ?? []).filter(id => Boolean(list.byId[id])) : group.sessionIds
          const failedCount = memberIds.filter(id => isFailedSession(statuses.get(id), taskBySession?.get(id))).length
          const waitingCount = memberIds.filter(id => Boolean(pendingKindOf(statuses.get(id)))).length
          const runningCount = memberIds.filter(id => Boolean(statuses.get(id)?.running ?? list.byId[id]?.running)).length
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
              const summary = id ? list.byId[id] : undefined
              if (!summary || summary.blank) return
              e.preventDefault(); e.stopPropagation()
              if (!group.sessionIds.includes(id)) void op({ action: 'add', groupId: group.id, sessionId: id }).catch(() => {})
            },
          }
          const meta = [
            failedCount ? tf('failedBadge', { n: failedCount }) : null,
            waitingCount ? tf('waitingBadge', { n: waitingCount }) : null,
            !smart && group.pinned.length ? tf('pinnedBadge', { n: group.pinned.length }) : null,
            runningCount ? tf('runningBadge', { n: runningCount }) : null,
          ].filter(Boolean).join(' · ')
          return h('button', {
            type: 'button',
            className: `sg-rail-item${over ? ' sg-dropping' : ''}`,
            'aria-current': selected || undefined,
            draggable: true,
            onDragStart: e => {
              e.dataTransfer.effectAllowed = 'move'
              e.dataTransfer.setData(GROUP_MIME, group.id)
            },
            onClick: onSelect,
            ...dropProps,
          },
          h('span', { className: 'sg-rail-top' },
            h('span', { className: 'sg-rail-icon' }, h(smart ? IconSparkleRegular : (selected ? IconFolderOpenRegular : IconFolderCloseRegular), { size: 15 })),
            h('span', { className: 'sg-rail-name' }, group.name),
            statusDot(failedCount > 0, waitingCount > 0, runningCount > 0, 10),
            h('span', { className: 'sg-rail-count' }, memberIds.length)),
          meta ? h('span', { className: 'sg-rail-meta' }, meta) : null)
        }

        const groupMenuItems = list => list.map(g => ({ id: g.id, label: g.name, icon: h(IconFolderOpenRegular, { size: 14 }) }))

        function SelectMenu({ value, label, ariaLabel, groups: list, disabled, align = 'start', onSelect }) {
          const [open, setOpen] = React.useState(false)
          const ref = React.useRef(null)
          const shown = open && !disabled
          return h(Menu, {
            open: shown,
            anchor: h(Button, {
              ref, variant: 'outline', size: 'sm', className: 'sg-sb', disabled,
              'aria-label': ariaLabel ? `${ariaLabel}: ${label}` : label,
              'aria-haspopup': 'menu', 'aria-expanded': shown,
              onClick: () => setOpen(v => !v),
            },
            h('span', { className: 'sg-sl' }, label),
            h('span', { className: 'sg-sc', 'data-open': shown || undefined, 'aria-hidden': true }, h(IconChevronDownOutlineRegular, { size: 12 }))),
            className: 'sg-sw',
            items: groupMenuItems(list),
            selectedId: value,
            onSelect: id => { ref.current?.focus({ preventScroll: true }); setOpen(false); if (id !== value) onSelect?.(id) },
            onClose: () => setOpen(false),
            align, side: 'bottom', portal: true, autoFocus: true, minWidthFromAnchor: true, maxVisibleRows: 10,
          })
        }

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
          getPanelNavBus()?.navigate('task-board', { taskId })
        }

        function MemberRow({ id, summary, status, group, groups, pinned, locale, task, triage, smartMod }) {
          const title = summary?.displayTitle || summary?.title
          const open = () => { if (summary) ctx.uiWorkspace.openSession(id) }
          const stop = fn => e => { e.stopPropagation(); fn() }
          const otherGroups = groups.filter(g => !isSmartGroup(g) && g.id !== group.id)
          const dir = dirName(summary?.cwd)
          const pendingKind = pendingKindOf(status)
          const failed = isFailedSession(status, task)
          const running = Boolean(status?.running ?? summary?.running)
          return h('div', {
            className: 'sg-row', role: 'button', tabIndex: 0, title: title ?? id,
            draggable: Boolean(summary),
            onDragStart: summary ? e => {
              e.dataTransfer.effectAllowed = 'move'
              e.dataTransfer.setData('text/plain', id)
            } : undefined,
            onClick: open,
            onKeyDown: e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); open() } },
          },
          h('span', { className: 'sg-lead', 'data-pinned': pinned || undefined },
            statusDot(failed, pendingKind, running, 11) ?? (pinned ? h(IconPinFillRegular, { size: 13 }) : null)),
          h('div', { className: 'sg-row-body' },
            h('div', { className: 'sg-row-top' },
              h('span', { className: `sg-rtitle${summary ? '' : ' sg-missing'}` }, title ?? `${t('unknownSession')} · ${id.slice(0, 8)}`),
              smartMod ? h(smartMod.AiOriginBadge, { triage }) : null,
              task ? h('button', {
                type: 'button', className: 'sg-task-pill',
                title: `${task.ident} · ${task.title}${task.stageName ? ` (${task.stageName})` : ''}`,
                'aria-label': `${task.ident} · ${task.title}`,
                onClick: stop(() => openLinkedTask(task.id)),
              }, h('span', { className: 'sg-task-dot', style: { background: task.stageColor }, 'aria-hidden': true }), task.ident) : null,
              statusTag(failed, pendingKind),
              dir ? h(Tag, { tone: 'quiet' }, dir) : null),
            summary?.updatedAt ? h('div', { className: 'sg-row-sub' }, relativeTime(summary.updatedAt, locale)) : null),
          h('div', { className: 'sg-ractions', onClick: e => e.stopPropagation() },
            otherGroups.length > 0
              ? h(SelectMenu, {
                label: t('moveToPick'), ariaLabel: t('moveTo'), align: 'end', groups: otherGroups,
                onSelect: target => void op({ action: 'add', groupId: target, sessionId: id }).catch(() => {}),
              })
              : null,
            h(Button, {
              size: 'sm', variant: pinned ? 'outline' : 'ghost',
              icon: h(pinned ? IconPinFillRegular : IconPinOutlineRegular, { size: 13 }),
              'aria-pressed': pinned,
              title: pinned ? t('unpin') : t('pin'),
              'aria-label': pinned ? t('unpin') : t('pin'),
              onClick: stop(() => void op({ action: 'pin', sessionId: id, pinned: !pinned }).catch(() => {})),
            }),
            h(Button, {
              size: 'sm', variant: 'ghost', className: 'sg-remove',
              icon: h(IconUngroup, { size: 13 }),
              title: t('remove'), 'aria-label': t('remove'),
              onClick: stop(() => void op({ action: 'remove', sessionId: id }).catch(() => {})),
            })))
        }

        function GroupWorkspace({ group, index, groups, list, statuses, locale, view, smart, smartMod, onEditMeta }) {
          const [picking, setPicking] = React.useState(false)
          const [query, setQuery] = React.useState('')
          const [filter, setFilter] = React.useState('all')
          React.useEffect(() => { setPicking(false); setQuery(''); setFilter('all') }, [group.id])

          const editing = view.editing === `page:${group.id}`
          const members = React.useMemo(() => orderedMembers(group, list.byId), [group, list.byId])
          const pinnedSet = React.useMemo(() => new Set(group.pinned), [group.pinned])
          const waitingCount = members.filter(id => Boolean(pendingKindOf(statuses.get(id)))).length
          const runningCount = members.filter(id => Boolean(statuses.get(id)?.running ?? list.byId[id]?.running)).length
          const taskBySession = useTaskBySession()

          const q = query.trim().toLowerCase()
          const filtered = React.useMemo(() => members.filter(id => {
            const s = list.byId[id]
            const st = statuses.get(id)
            if (filter === 'pinned' && !pinnedSet.has(id)) return false
            if (filter === 'waiting' && !pendingKindOf(st)) return false
            if (filter === 'running' && !(st?.running ?? s?.running)) return false
            if (!q) return true
            const hay = `${s?.displayTitle ?? ''} ${s?.title ?? ''} ${dirName(s?.cwd)} ${id}`.toLowerCase()
            return hay.includes(q)
          }), [members, list.byId, statuses, pinnedSet, filter, q])

          const hasFilters = Boolean(q) || filter !== 'all'
          const filterChips = [
            ['all', t('filterAll'), members.length],
            ...(waitingCount ? [['waiting', t('filterWaiting'), waitingCount]] : []),
            ...(group.pinned.length ? [['pinned', t('filterPinned'), group.pinned.length]] : []),
            ...(runningCount ? [['running', t('filterRunning'), runningCount]] : []),
          ]

          return h('div', { className: 'sg-stack' },
            h('section', { className: 'sg-hero' },
              h('div', { className: 'sg-hero-top' },
                h('div', { className: 'sg-hero-title' },
                  editing
                    ? h(GroupName, { group })
                    : h('h2', { onDoubleClick: () => store.setView({ editing: `page:${group.id}` }) }, group.name),
                  h('div', { className: 'sg-pills' },
                    h(Tag, { tone: 'neutral' }, countLabel(members.length)),
                    waitingCount ? h(Tag, { tone: 'warning' }, tf('waitingBadge', { n: waitingCount })) : null,
                    group.pinned.length ? h(Tag, { tone: 'outline' }, tf('pinnedBadge', { n: group.pinned.length })) : null,
                    runningCount ? h(Tag, { tone: 'info' }, tf('runningBadge', { n: runningCount })) : null),
                  smartMod ? h(smartMod.ManualGroupMeta, { group, onEditMeta }) : null),
                h('div', { className: 'sg-hero-actions' },
                  h(Button, {
                    size: 'sm', variant: picking ? 'primary' : 'outline',
                    icon: h(IconPlusOutlineRegular, { size: 13 }),
                    'aria-pressed': picking,
                    onClick: () => setPicking(p => !p),
                  }, picking ? t('closePicker') : t('addSession')),
                  h(Button, {
                    size: 'sm', variant: 'ghost',
                    icon: h(IconEditOutlineRegular, { size: 13 }),
                    title: t('rename'), 'aria-label': t('rename'),
                    onClick: () => store.setView({ editing: `page:${group.id}` }),
                  }),
                  h(Button, {
                    size: 'sm', variant: 'ghost',
                    icon: h(IconChevronUpOutlineRegular, { size: 13 }),
                    title: t('moveUp'), 'aria-label': t('moveUp'),
                    disabled: index === 0,
                    onClick: () => void op({ action: 'move_group', groupId: group.id, beforeGroupId: groups[index - 1]?.id }).catch(() => {}),
                  }),
                  h(Button, {
                    size: 'sm', variant: 'ghost',
                    icon: h(IconChevronDownOutlineRegular, { size: 13 }),
                    title: t('moveDown'), 'aria-label': t('moveDown'),
                    disabled: index === groups.length - 1,
                    onClick: () => void op({ action: 'move_group', groupId: group.id, beforeGroupId: groups[index + 2]?.id }).catch(() => {}),
                  }),
                  h(Button, {
                    size: 'sm', variant: 'ghost', className: 'sg-danger-text',
                    icon: h(IconTrashOutlineRegular, { size: 13 }),
                    title: t('delete'), 'aria-label': t('delete'),
                    onClick: () => store.setView({ pendingDelete: group }),
                  })))),

            picking ? h(Picker, { group, groups, list, onClose: () => setPicking(false) }) : null,

            members.length > 0 ? h('div', { className: 'sg-bar' },
              h(Input, {
                type: 'search', className: 'sg-bar-search',
                icon: h(IconSearchOutlineRegular, { size: 14 }),
                value: query,
                placeholder: t('filterGroupSessions'),
                'aria-label': t('filterGroupSessions'),
                onChange: e => setQuery(e.target.value),
              }),
              filterChips.length > 1 ? h('div', { className: 'sg-chips', role: 'group', 'aria-label': t('filterGroupSessions') },
                filterChips.map(([key, label, n]) => h('button', {
                  key, type: 'button', className: 'sg-chip', 'aria-pressed': filter === key,
                  onClick: () => setFilter(key),
                }, label, h('span', { className: 'sg-chip-n' }, n)))) : null) : null,

            members.length === 0
              ? h('div', { className: 'sg-empty' },
                h(IconFolderOpenRegular, { size: 22 }),
                h('p', null, t('emptyGroup')),
                h('p', { className: 'sg-note' }, t('emptyGroupHint')),
                !picking ? h(Button, { size: 'sm', variant: 'outline', icon: h(IconPlusOutlineRegular, { size: 13 }), onClick: () => setPicking(true) }, t('addSession')) : null)
              : filtered.length === 0
                ? h('div', { className: 'sg-empty' },
                  h('p', null, t('noFilterMatches')),
                  hasFilters ? h(Button, { size: 'sm', variant: 'ghost', onClick: () => { setQuery(''); setFilter('all') } }, t('resetFilters')) : null)
                : h('div', { className: 'sg-list' },
                  filtered.map(id => h(MemberRow, {
                    key: id, id, summary: list.byId[id], status: statuses.get(id), group, groups, pinned: pinnedSet.has(id), locale,
                    task: taskBySession.get(id) ?? null, triage: smart?.triageBySession?.[id] ?? null, smartMod,
                  }))))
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

        function UngroupedWorkspace({ sessions, groups, statuses, locale, onCreateWith, smart, smartMod, onOrganize, onReviewSuggestions, onApplyAllSuggestions, onDismissSuggestions }) {
          const manualGroups = React.useMemo(() => groups.filter(g => !isSmartGroup(g)), [groups])
          const [query, setQuery] = React.useState('')
          const [targetGroup, setTargetGroup] = React.useState(manualGroups[0]?.id ?? '')
          const [busy, setBusy] = React.useState(false)

          React.useEffect(() => {
            if (!manualGroups.some(g => g.id === targetGroup)) setTargetGroup(manualGroups[0]?.id ?? '')
          }, [manualGroups, targetGroup])

          const validIds = React.useMemo(() => new Set(sessions.map(s => s.id)), [sessions])
          const q = query.trim().toLowerCase()
          const filtered = React.useMemo(() => sessions.filter(s => {
            if (!q) return true
            return `${s.displayTitle ?? ''} ${s.title ?? ''} ${dirName(s.cwd)} ${s.id}`.toLowerCase().includes(q)
          }), [sessions, q])
          const order = React.useMemo(() => filtered.map(s => s.id), [filtered])
          const isValid = React.useCallback(id => validIds.has(id), [validIds])
          const { ids: selectedIds, set: selected, toggle, clear: clearSel, selectAll } = useRangeSelect(order, isValid)

          const addSelected = async () => {
            if (!selectedIds.length || !targetGroup || busy) return
            setBusy(true)
            try { await addMany(targetGroup, selectedIds); clearSel() } catch {} finally { setBusy(false) }
          }

          const createSelected = async () => {
            if (!selectedIds.length || busy) return
            setBusy(true)
            try { await onCreateWith(selectedIds); clearSel() } finally { setBusy(false) }
          }

          return h('div', { className: 'sg-stack' },
            h('section', { className: 'sg-hero' },
              h('div', { className: 'sg-hero-top' },
                h('div', { className: 'sg-hero-title' },
                  h('h2', null, t('ungrouped')),
                  h('p', { className: 'sg-note' }, t('ungroupedIntro'))),
                h(Tag, { tone: 'neutral' }, countLabel(sessions.length)))),

            smartMod ? h(smartMod.UngroupedSmartBar, {
              ungroupedCount: sessions.length, smart, onOrganize, onReviewSuggestions,
              onApplyAllSuggestions, onDismissAll: onDismissSuggestions,
            }) : null,

            sessions.length > 0 ? h('div', { className: 'sg-bar' },
              h(Input, {
                type: 'search', className: 'sg-bar-search',
                icon: h(IconSearchOutlineRegular, { size: 14 }),
                value: query,
                placeholder: t('filterUngrouped'),
                'aria-label': t('filterUngrouped'),
                onChange: e => setQuery(e.target.value),
              }),
              filtered.length > 0 ? h(Button, {
                size: 'sm', variant: 'ghost', disabled: busy,
                onClick: () => selectAll(order),
              }, t('selectShown')) : null) : null,

            selectedIds.length > 0 ? h('div', { className: 'sg-batch', role: 'region', 'aria-live': 'polite' },
              h('span', { className: 'sg-batch-count' }, tf('selectedCount', { n: selectedIds.length })),
              manualGroups.length > 0 ? h(SelectMenu, {
                value: targetGroup,
                label: manualGroups.find(g => g.id === targetGroup)?.name ?? t('addToPick'),
                ariaLabel: t('addTo'), disabled: busy, groups: manualGroups, onSelect: setTargetGroup,
              }) : null,
              manualGroups.length > 0 ? h(Button, { size: 'sm', variant: 'primary', disabled: busy || !targetGroup, onClick: () => void addSelected() }, t('addSelectedTo')) : null,
              h(Button, { size: 'sm', variant: 'outline', disabled: busy, onClick: () => void createSelected() }, t('createWithSelected')),
              h(Button, { size: 'sm', variant: 'ghost', disabled: busy, onClick: clearSel }, t('clearSelection'))) : null,

            sessions.length === 0
              ? h('div', { className: 'sg-empty' },
                h(IconGroups, { size: 22 }),
                h('p', null, t('emptyUngrouped')))
              : filtered.length === 0
                ? h('div', { className: 'sg-empty' },
                  h('p', null, t('noFilterMatches')),
                  h(Button, { size: 'sm', variant: 'ghost', onClick: () => setQuery('') }, t('resetFilters')))
                : h('div', { className: 'sg-list' },
                  filtered.map(s => {
                    const title = s.displayTitle || s.title || s.id
                    const checked = selected.has(s.id)
                    const dir = dirName(s.cwd)
                    return h('div', {
                      key: s.id, className: 'sg-row', 'data-selected': checked || undefined,
                      role: 'button', tabIndex: 0, title,
                      draggable: true,
                      onDragStart: e => {
                        e.dataTransfer.effectAllowed = 'move'
                        e.dataTransfer.setData('text/plain', s.id)
                      },
                      onClick: e => {
                        if (e.shiftKey || e.metaKey || e.ctrlKey) { e.preventDefault(); toggle(s.id, !checked, e.shiftKey); return }
                        ctx.uiWorkspace.openSession(s.id)
                      },
                      onKeyDown: e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); ctx.uiWorkspace.openSession(s.id) } },
                    },
                    h('span', { onClick: e => { e.stopPropagation(); if (e.shiftKey) { e.preventDefault(); toggle(s.id, !checked, true) } } },
                    h(Checkbox, {
                      checked, disabled: busy,
                      label: h('span', { className: 'sg-sr-only' }, tf('selectSession', { title })),
                      title: tf('selectSession', { title }),
                      onChange: next => toggle(s.id, next, false),
                    })),
                    h('div', { className: 'sg-row-body' },
                      h('div', { className: 'sg-row-top' },
                        (() => {
                          const st = statuses.get(s.id)
                          const pendingKind = pendingKindOf(st)
                          const failed = isFailedSession(st, null)
                          const running = Boolean(st?.running ?? s.running)
                          return h(React.Fragment, null,
                            statusDot(failed, pendingKind, running, 10),
                            h('span', { className: 'sg-rtitle' }, title),
                            statusTag(failed, pendingKind))
                        })(),
                        dir ? h(Tag, { tone: 'quiet' }, dir) : null),
                      s.updatedAt ? h('div', { className: 'sg-row-sub' }, relativeTime(s.updatedAt, locale)) : null),
                    h('div', { className: 'sg-ractions', onClick: e => e.stopPropagation() },
                      manualGroups.length > 0
                        ? h(SelectMenu, {
                          label: t('addToPick'), ariaLabel: t('addTo'), align: 'end', disabled: busy, groups: manualGroups,
                          onSelect: target => void op({ action: 'add', groupId: target, sessionId: s.id }).catch(() => {}),
                        })
                        : h(Button, {
                          size: 'sm', variant: 'outline', disabled: busy,
                          onClick: () => void onCreateWith([s.id]),
                        }, t('newGroup'))))
                  })))
        }

        function GroupsPage() {
          const loc = useLocale()
          const { groups, status } = useGroups()
          const smart = useSmart()
          const smartMod = useSmartMod()
          const list = useSessions()
          const statuses = useSessionStatuses()
          const taskBySession = useTaskBySession()
          const view = store.view()
          const dragging = useDocumentDragging()
          const [ruleModal, setRuleModal] = React.useState({ open: false, group: null })
          const [metaModal, setMetaModal] = React.useState({ open: false, group: null })
          const [orgModal, setOrgModal] = React.useState({ open: false, items: null })
          const [settingsOpen, setSettingsOpen] = React.useState(false)

          React.useEffect(() => { void fetchSmart(false) }, [])

          const ungrouped = React.useMemo(() => {
            const grouped = new Set()
            for (const g of groups) if (!isSmartGroup(g)) for (const id of g.sessionIds) grouped.add(id)
            return list.ids
              .map(id => list.byId[id])
              .filter(s => s && !s.blank && s.origin !== 'subagent' && !grouped.has(s.id))
              .toSorted((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
          }, [groups, list])

          const applyAllSuggestions = async pending => {
            if (!Array.isArray(pending) || pending.length === 0) return
            try {
              const res = await postSmartOp({ action: 'apply_plan', items: pending })
              if (Array.isArray(res?.groups)) applyGroups(res.groups, true)
              await fetchSmart(true)
            } catch {}
          }
          const dismissAllSuggestions = async () => {
            try { await postSmartOp({ action: 'dismiss_suggestion', recordRejection: true }); await fetchSmart(true) } catch {}
          }

          const activeKey = view.selected === UNGROUPED_KEY
            ? UNGROUPED_KEY
            : groups.some(g => g.id === view.selected)
              ? view.selected
              : groups[0]?.id ?? UNGROUPED_KEY

          const create = async sessionIds => {
            try {
              const payload = Array.isArray(sessionIds) && sessionIds.length
                ? (sessionIds.length === 1
                  ? { action: 'create', name: t('defaultName'), sessionId: sessionIds[0] }
                  : { action: 'create', name: t('defaultName'), sessionIds })
                : { action: 'create', name: t('defaultName') }
              const { groupId } = await op(payload)
              store.setView({ selected: groupId, editing: `page:${groupId}` })
            } catch {}
          }

          const newDrop = useSessionDrop(list, sessionId => void create([sessionId]))
          const selectedIndex = groups.findIndex(g => g.id === activeKey)
          const selectedGroup = selectedIndex >= 0 ? groups[selectedIndex] : null
          const syncDot = status === 'ready' ? 'done' : status === 'error' ? 'error' : 'ongoing'
          const syncLabel = status === 'ready' ? t('synced') : status === 'error' ? t('offline') : t('syncing')

          return h('section', { className: 'sg-page', 'aria-label': t('panel') },
            h('div', { className: 'sg-inner' },
              h('header', { className: 'sg-head' },
                h('div', { className: 'sg-head-copy' },
                  h('h1', { className: 'sg-title' }, t('panel')),
                  h('p', { className: 'sg-note' }, t('intro'))),
                h('div', { className: 'sg-head-actions' },
                  h('span', { className: 'sg-live', role: 'status' }, h(StateDot, { state: syncDot, size: syncDot === 'ongoing' ? undefined : 8 }), syncLabel),
                  smartMod ? h(smartMod.SmartHeaderActions, {
                    onNewSmart: () => setRuleModal({ open: true, group: null }),
                    onOpenSettings: () => setSettingsOpen(true),
                  }) : null,
                  h(Button, {
                    size: 'sm', variant: 'primary',
                    icon: h(IconPlusOutlineRegular, { size: 14 }),
                    onClick: () => void create(),
                  }, t('newGroup')))),

              status === 'error'
                ? h('div', { className: 'sg-banner', 'data-tone': 'error', role: 'alert' },
                  h(IconWarningTriangleOutlineRegular, { size: 14 }),
                  h('span', { className: 'sg-banner-text' }, t('loadFailed')),
                  h(Button, { size: 'sm', variant: 'outline', onClick: connect }, t('retry')))
                : null,

              status === 'loading'
                ? h('div', { className: 'sg-empty', role: 'status' },
                  h(StateDot, { state: 'ongoing', size: 16 }),
                  h('p', null, t('loading')))
                : h('div', { className: 'sg-hub' },
                  h('nav', { className: 'sg-rail', 'aria-label': t('groupsHeading') },
                    h('div', { className: 'sg-rail-label' },
                      h('span', null, t('groupsHeading')),
                      h('span', null, groups.length)),
                    groups.map((group, index) => h(RailGroupItem, {
                      key: group.id, group, index, groups, list, statuses, taskBySession, smartMatches: smart?.matchesByGroup,
                      selected: activeKey === group.id,
                      onSelect: () => store.setView({ selected: group.id, editing: null }),
                    })),
                    dragging || newDrop.over
                      ? h('div', { className: `sg-dropzone${newDrop.over ? ' sg-dropping' : ''}`, ...newDrop.props },
                        h(IconPlusOutlineRegular, { size: 14 }), t('dropNew'))
                      : null,
                    groups.length > 0 ? h('div', { className: 'sg-rail-sep' }) : null,
                    h('button', {
                      type: 'button',
                      className: 'sg-rail-item',
                      'aria-current': activeKey === UNGROUPED_KEY || undefined,
                      onClick: () => store.setView({ selected: UNGROUPED_KEY, editing: null }),
                    },
                    h('span', { className: 'sg-rail-top' },
                      h('span', { className: 'sg-rail-icon' }, h(IconGroups, { size: 15 })),
                      h('span', { className: 'sg-rail-name' }, t('ungrouped')),
                      h('span', { className: 'sg-rail-count' }, ungrouped.length)))),

                  selectedGroup
                    ? (isSmartGroup(selectedGroup) && smartMod
                      ? h(smartMod.SmartGroupWorkspace, {
                        group: selectedGroup, index: selectedIndex, groups, list, statuses, locale: loc.active,
                        smart, taskBySession, onEditRules: g => setRuleModal({ open: true, group: g }),
                      })
                      : h(GroupWorkspace, {
                        group: selectedGroup, index: selectedIndex, groups, list, statuses, locale: loc.active, view,
                        smart, smartMod, onEditMeta: g => setMetaModal({ open: true, group: g }),
                      }))
                    : groups.length === 0 && ungrouped.length === 0
                      ? h('div', { className: 'sg-empty' },
                        h(IconGroups, { size: 26 }),
                        h('p', null, t('empty')),
                        h('p', { className: 'sg-note' }, t('emptyHint')),
                        h(Button, { size: 'sm', variant: 'primary', icon: h(IconPlusOutlineRegular, { size: 14 }), onClick: () => void create() }, t('newGroup')))
                      : h(UngroupedWorkspace, {
                        sessions: ungrouped, groups, statuses, locale: loc.active, onCreateWith: create,
                        smart, smartMod,
                        onOrganize: () => setOrgModal({ open: true, items: null }),
                        onReviewSuggestions: items => setOrgModal({ open: true, items }),
                        onApplyAllSuggestions: applyAllSuggestions,
                        onDismissSuggestions: dismissAllSuggestions,
                      }))),
            smartMod ? h(React.Fragment, null,
              h(smartMod.SmartRuleModal, {
                open: ruleModal.open, initialGroup: ruleModal.group, smart, locale: loc.active,
                onClose: () => setRuleModal({ open: false, group: null }),
                onSaved: gid => { if (gid) store.setView({ selected: gid, editing: null }) },
              }),
              h(smartMod.ManualGroupEditModal, {
                open: metaModal.open, group: metaModal.group,
                onClose: () => setMetaModal({ open: false, group: null }),
              }),
              h(smartMod.OrganizeModal, {
                open: orgModal.open, initialSuggestions: orgModal.items, groups, list, locale: loc.active,
                onClose: () => setOrgModal({ open: false, items: null }),
              }),
              h(smartMod.SmartSettingsModal, {
                open: settingsOpen,
                onClose: () => setSettingsOpen(false),
              })) : null)
        }

        const useConversationActive = () => React.useSyncExternalStore(
          subscribePanelInfo,
          getConversationActiveSnapshot,
        )

        function useListArea() {
          const [found, setFound] = React.useState({ area: null, searching: false })
          React.useEffect(() => {
            let frame = 0
            let watchedArea = null
            let watchedTarget = null
            let watchedInput = null
            let observer = null
            const watch = (target, cb, opts) => {
              if (target === watchedTarget) return
              observer?.disconnect()
              watchedTarget = target
              observer = new MutationObserver(cb)
              observer.observe(target, opts)
            }
            const check = () => {
              frame = 0
              const area = watchedArea?.isConnected ? watchedArea : document.querySelector('[data-sidebar-list-area]')
              const input = watchedInput?.isConnected ? watchedInput : document.querySelector('[data-sidebar-workspace-header] input')
              watchedArea = area
              if (input !== watchedInput) {
                watchedInput?.removeEventListener('input', schedule)
                watchedInput = input
                input?.addEventListener('input', schedule)
              }
              if (area) {
                const root = area.closest('aside, nav, [data-sidebar]') ?? area.parentElement ?? document.body
                watch(root, onRootMutation, { childList: true, subtree: root !== document.body })
              } else {
                const frameEl = document.querySelector('[data-sidebar-collapsed],[data-sidebar-drawer]')
                if (frameEl) watch(frameEl, schedule, { attributes: true, attributeFilter: ['data-sidebar-collapsed', 'data-sidebar-drawer'] })
                else watch(document.body, schedule, { childList: true, subtree: true })
              }
              const searching = Boolean(input && input.value.trim())
              setFound(prev => prev.area === area && prev.searching === searching ? prev : { area, searching })
            }
            const schedule = () => { if (!frame) frame = requestAnimationFrame(check) }
            const onRootMutation = records => {
              if (watchedArea?.isConnected && (watchedInput?.isConnected || records.every(r => watchedArea.contains(r.target)))) return
              schedule()
            }
            const onPanelChange = () => {
              if (watchedArea?.isConnected && watchedInput?.isConnected) return
              schedule()
            }
            check()
            const offLayout = ctx.layout.panelInfo.subscribe(onPanelChange)
            if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('resize', onPanelChange, { passive: true })
            return () => {
              offLayout()
              if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') window.removeEventListener('resize', onPanelChange)
              observer?.disconnect()
              watchedInput?.removeEventListener('input', schedule)
              if (frame) cancelAnimationFrame(frame)
            }
          }, [])
          return found
        }

        const SidebarMember = React.memo(function SidebarMember({ id, summary, group, pinned, current, bulkSelected, hasBulkSelection, onBulkToggle, locale, task, readOnly }) {
          const title = summary.displayTitle || summary.title || id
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
              ctx.contextMenus.open({ kind: 'session', value: { sessionId: id, displayTitle: summary.title ?? '' } }, { x: e.clientX, y: e.clientY })
            },
          },
          h('span', { className: 'sgs-slot' },
            failed
              ? h(StateDot, { state: 'error', size: 8 })
              : summary.pendingKind
                ? h(StateDot, { state: 'warning', size: 8 })
                : summary.running ? h('span', { className: 'sgs-running', 'aria-hidden': true }) : null),
          h('span', { className: 'sgs-title' }, title),
          h('span', { className: 'sgs-rest' },
            task ? h('button', {
              type: 'button', className: 'sgs-task-dot',
              style: { background: task.stageColor },
              tabIndex: -1,
              title: `${task.ident} · ${task.title}${task.stageName ? ` (${task.stageName})` : ''}`,
              'aria-label': `${task.ident} · ${task.title}`,
              onClick: stop(() => openLinkedTask(task.id)),
            }) : null,
            failed
              ? h('span', { className: 'sgs-time sgs-failed' }, failedLabel())
              : summary.pendingKind
                ? h('span', { className: 'sgs-time sgs-pending' }, pendingLabelOf(summary.pendingKind))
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
              : h('span', { className: 'sgs-title sgs-gname' }, group.name),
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

        function SidebarGroups() {
          const { area, searching } = useListArea()
          const loc = useLocale()
          const { groups } = useGroups()
          const smart = useSmart()
          const smartMatches = smart?.matchesByGroup
          const showCurrent = useConversationActive()
          const { byId, currentId } = useSidebarSessions(groups, smartMatches, showCurrent)
          const taskBySession = useTaskBySession()
          const view = store.view()
          const dragging = useDocumentDragging()
          const [bulkBusy, setBulkBusy] = React.useState(false)
          const [bulkMenu, setBulkMenu] = React.useState(false)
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
          const host = React.useMemo(() => {
            const el = document.createElement('div')
            el.className = 'sgs-host'
            return el
          }, [])
          const hideCss = React.useMemo(() => {
            const safe = id => /^[\w.:-]+$/.test(id)
            if (searching) {
              return manualGroups.filter(g => g.sessionIds.some(safe)).map(g => {
                const label = `"${g.name.replace(/[\\"]/g, '\\$&').replace(/[\r\n]+/g, ' ')}"`
                return `${g.sessionIds.filter(safe).map(id => `[data-sidebar-list-area] [data-row-key="session:${id}"]::after`).join(',')}{content:${label}}`
              }).join('\n')
            }
            const hidden = manualGroups.flatMap(g => g.sessionIds).filter(safe)
            return hidden.length === 0 ? ''
              : `${hidden.map(id => `[data-sidebar-list-area] [data-row-key="session:${id}"]`).join(',')}{display:none!important}`
          }, [searching, manualGroups])
          const hideStyleRef = React.useRef(null)
          React.useLayoutEffect(() => {
            if (!area) return undefined
            if (area.firstChild !== host) area.insertBefore(host, area.firstChild)
            return () => host.remove()
          }, [area, host])
          React.useLayoutEffect(() => {
            if (!area || !hideCss) {
              hideStyleRef.current?.remove()
              hideStyleRef.current = null
              return undefined
            }
            let el = hideStyleRef.current
            if (!el) {
              el = document.createElement('style')
              el.dataset.plugin = 'dsh-session-groups-hide'
              hideStyleRef.current = el
            }
            if (el.textContent !== hideCss) el.textContent = hideCss
            if (el.parentNode !== host) host.insertBefore(el, host.firstChild)
            return undefined
          }, [area, host, hideCss])
          React.useEffect(() => () => {
            hideStyleRef.current?.remove()
            hideStyleRef.current = null
          }, [])
          React.useEffect(() => {
            if (!area) return undefined
            const outside = e => hasType(e, MEMBER_MIME) && !host.contains(e.target)
            const over = e => { if (outside(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'move' } }
            const drop = e => {
              if (!outside(e)) return
              const id = e.dataTransfer.getData(MEMBER_MIME)
              e.preventDefault()
              e.stopPropagation()
              if (id) void removeWithUndo([id]).catch(() => {})
            }
            area.addEventListener('dragover', over)
            area.addEventListener('drop', drop)
            return () => { area.removeEventListener('dragover', over); area.removeEventListener('drop', drop) }
          }, [area, host])
          const newDrop = useSessionDrop(null, sessionId => {
            void op({ action: 'create', name: t('defaultName'), sessionId })
              .then(({ groupId }) => store.setView({ editing: `sidebar:${groupId}` }))
              .catch(() => {})
          })
          const confirmModal = view.pendingDelete ? h(Modal, {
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
          }) : null
          if (!area) return confirmModal
          const showDropNew = !searching && (dragging || newDrop.over)
          return h(React.Fragment, null,
            ReactDOM.createPortal(
              searching || (groups.length === 0 && !showDropNew) ? null : h('div', {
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
                h('span', { className: 'sgs-title' }, t('dropNew'))) : null), host),
            confirmModal)
        }

        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: 'session-groups-sidebar', order: 1000,
        }, SidebarGroups))

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: PANEL_ID, locale: NS,
        }, GroupsPage))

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
                h('span', { className: `sg-tv-summary${state === 'error' ? ' is-err' : state === 'stopped' ? ' is-stop' : ''}` },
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
      'client.css': { text: () => `.sg-page,.sgs-root,.sg-tv,.sgs-modal{--sg-t1:var(--dsw-alias-label-primary);--sg-t2:var(--dsw-alias-label-secondary);--sg-t3:var(--dsw-alias-label-tertiary);--sg-hv:var(--dsw-alias-interactive-bg-hover);--sg-b1:var(--dsw-alias-border-l1);--sg-b2:var(--dsw-alias-border-l2);--sg-ac:var(--dsw-alias-state-business-primary);--sg-ring:var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));--sg-er:var(--dsw-alias-state-error-primary);--sg-wn:var(--dsw-alias-state-warn-label);--sg-mp:var(--dsw-alias-bg-layer-1);--sg-cf:var(--dsw-alias-card-fill);--sg-act:var(--dsw-specific-sidebar-nav-item-active);--sg-rs:var(--dsw-radius-sm);--sg-rm:var(--dsw-radius-md);--sg-rx:var(--dsw-radius-xl)}.sg-page{container-type:inline-size;height:100%;overflow-y:auto;overscroll-behavior:contain;background:var(--dsw-alias-bg-base);color:var(--sg-t1);font-size:13px;line-height:20px}.sg-page *,.sg-page *::before,.sg-page *::after{box-sizing:border-box}.sg-page :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--sg-ring);outline-offset:-2px}.sg-inner,.sg-head-copy,.sg-rail,.sg-rail-item,.sg-stack,.sg-hero,.sg-hero-title,.sg-list,.sg-row-body,.sg-sp,.sg-sp-results,.sg-empty,.sg-tv,.sg-tv-body{display:flex;flex-direction:column}.sg-head-copy,.sg-rail,.sg-rail-item,.sg-rail-top,.sg-stack,.sg-hero,.sg-hero-title,.sg-bar-search,.sg-sw,.sg-sb.sg-sb,.sg-list,.sg-row,.sg-row-body,.sg-row-top,.sg-row-sub,.sg-tv-row,.sg-tv-body{min-width:0}.sg-inner{gap:20px;width:100%;max-width:calc(960px + 2 * clamp(24px,4vw,48px));margin:0 auto;padding:28px clamp(24px,4vw,48px) 48px}[data-platform=darwin] .sg-inner{padding-top:calc(28px + var(--dsh-frame-top-clearance,0px))}.sg-head,.sg-hero-top{display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap}.sg-head{gap:16px}.sg-head-copy{gap:4px;flex:1 1 280px}.sg-title{margin:0;font-size:20px;line-height:28px;font-weight:600}.sg-note{margin:0;font-size:13px;line-height:20px;color:var(--sg-t2);overflow-wrap:anywhere}.sg-head-actions,.sg-banner,.sg-rail-top,.sg-rail-meta,.sg-hero-actions,.sg-pills,.sg-chips,.sg-bar,.sg-batch,.sg-row,.sg-row-top,.sg-row-sub,.sg-ractions,.sg-result,.sg-spfoot,.sg-dropzone,.sgs-row,.sgs-bulk{display:flex;align-items:center}.sg-live,.sg-chip,.sg-lead,.sgs-bulk-actions,.sgs-slot,.sgs-rest,.sg-task-pill,.sgs-btn{display:inline-flex;align-items:center}.sg-head-actions{gap:10px;flex:none}.sg-live{gap:6px;font-size:12px;color:var(--sg-t3);white-space:nowrap}.sg-banner{gap:10px;padding:10px 12px;border-radius:var(--dsw-radius-lg);background:var(--sg-mp);border:.5px solid var(--sg-b1);font-size:12px;line-height:18px;color:var(--sg-t2)}.sg-banner[data-tone=error]{color:var(--sg-er);border-color:color-mix(in srgb,var(--sg-er) 28%,transparent);background:var(--dsw-alias-interactive-bg-hover-danger)}.sg-banner>svg,.sg-rail-icon,.sg-rail-count,.sg-hero-actions,.sg-sc,.sg-lead,.sg-ractions,.sg-result-meta,.sg-result-add,.sgs-bulk-actions,.sgs-slot,.sgs-rest,.sgs-task-dot,.sg-task-pill,.sg-task-dot,.sgs-actions,.sg-tv-sep{flex:none}.sg-banner-text,.sg-rail-name,.sg-batch-count,.sg-sl,.sg-row-body,.sgs-bulk-count,.sg-tv-summary{flex:1 1 auto}.sg-banner-text{min-width:0}.sg-hub{display:grid;grid-template-columns:minmax(220px,260px) minmax(0,1fr);gap:20px;align-items:start}@container (max-width:740px){.sg-hub{grid-template-columns:minmax(0,1fr)}.sg-rail{position:static}}.sg-rail{gap:6px;position:sticky;top:16px}.sg-rail-label{display:flex;align-items:center;justify-content:space-between;padding:0 8px 2px;font-size:11px;line-height:16px;font-weight:500;color:var(--sg-t3);letter-spacing:.02em;text-transform:uppercase}.sg-rail-sep{height:.5px;margin:6px 4px;background:var(--sg-b1)}.sg-rail-item{gap:4px;width:100%;padding:9px 11px;border:.5px solid transparent;border-radius:var(--sg-rm);background:0 0;color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background-color .15s,border-color .15s,box-shadow .15s}.sg-rail-item[aria-current=true],.sg-row[data-selected=true]{background:var(--sg-act)}.sg-rail-item.sg-dropping{background:var(--sg-hv);box-shadow:inset 0 0 0 1.5px var(--sg-ring)}.sg-rail-top{gap:7px}.sg-rail-icon,.sg-sc,.sg-result-add{display:inline-flex;color:var(--sg-t3)}.sg-rail-item[aria-current=true] .sg-rail-icon{color:var(--sg-t1)}.sg-rail-name,.sg-rtitle,.sg-sl,.sg-result-title,.sg-result-meta,.sgs-bulk-count,.sgs-title,.sg-tv-summary{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sg-rail-name{font-weight:500;font-size:13px;line-height:18px}.sg-rail-count,.sg-chip-n,.sgs-bulk-count,.sg-task-pill{font-variant-numeric:tabular-nums}.sg-rail-count{font-size:11px;line-height:16px;color:var(--sg-t3)}.sg-rail-meta{gap:6px;padding-left:22px;font-size:11px;line-height:16px;color:var(--sg-t3)}.sg-stack{gap:14px}.sg-hero{gap:10px;padding:16px 18px;border-radius:var(--sg-rx);border:.5px solid var(--sg-b2);background:var(--sg-cf)}.sg-hero-top{gap:12px}.sg-hero-title{gap:4px;flex:1 1 220px}.sg-hero-title h2{margin:0;font-size:16px;line-height:22px;font-weight:500;overflow-wrap:anywhere}.sg-hero-actions,.sg-pills,.sg-chips{gap:6px;flex-wrap:wrap}.sg-rename{width:100%;max-width:360px;height:30px;padding:0 8px;border:.5px solid var(--sg-ring);border-radius:var(--sg-rs);background:var(--dsw-alias-bg-base);color:var(--sg-t1);font:inherit;font-size:15px;font-weight:500;outline:none}.sg-bar{gap:8px;flex-wrap:wrap}.sg-bar-search{flex:1 1 220px}.sg-chip{gap:4px;height:26px;padding:0 10px;border:.5px solid var(--sg-b2);border-radius:999px;background:0 0;color:var(--sg-t2);font:inherit;font-size:12px;cursor:pointer;transition:background-color .15s,border-color .15s,color .15s}.sg-chip[aria-pressed=true]{background:var(--sg-act);border-color:var(--dsw-alias-border-l3);color:var(--sg-t1);font-weight:500}.sg-chip-n{color:var(--sg-t3)}.sg-batch{gap:8px;flex-wrap:wrap;padding:9px 12px;border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-state-business-tertiary);border:.5px solid color-mix(in srgb,var(--sg-ac) 26%,transparent);font-size:12px}.sg-batch-count,.sgs-bulk-count{font-weight:500}.sg-sw{display:inline-flex;max-width:190px}.sg-sb.sg-sb{max-width:100%;justify-content:space-between;gap:6px;font-weight:400}.sg-sl{text-align:left}.sg-sc{transition:transform 120ms ease}.sg-sc[data-open=true]{transform:rotate(180deg)}.sg-list{border:.5px solid var(--sg-b2);border-radius:var(--sg-rx);background:var(--sg-cf);overflow:hidden}.sg-row{gap:10px;padding:10px 12px;border-top:.5px solid var(--sg-b1);cursor:pointer;transition:background-color .12s}.sg-row:first-child{border-top:0}.sg-row[draggable=true]{cursor:grab}.sg-lead,.sgs-slot,.sgs-btn{justify-content:center}.sg-lead{width:16px;color:var(--sg-t3)}.sg-lead[data-pinned=true]{color:var(--sg-t1)}.sg-row-body{gap:2px}.sg-row-top,.sg-row-sub{gap:6px}.sg-rtitle{flex:0 1 auto;font-size:13.5px;line-height:20px;font-weight:500}.sg-rtitle.sg-missing{color:var(--sg-t3);font-weight:400}.sg-row-sub{font-size:11.5px;line-height:16px;color:var(--sg-t3)}.sg-ractions{gap:4px}.sg-remove.sg-remove{color:var(--sg-t2)}.sg-danger-text.sg-danger-text{color:var(--sg-er)}.sg-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:color-mix(in srgb,var(--dsw-alias-state-error-primary) 86%,var(--dsw-alias-label-primary));--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color)}.sg-sp{gap:8px;padding:12px;border:.5px solid var(--sg-b2);border-radius:var(--sg-rx);background:var(--sg-cf);animation:sg-in .14s ease}@keyframes sg-in{from{opacity:0;transform:translateY(-3px)}}.sg-sp-results{gap:2px;max-height:260px;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}.sg-result{gap:8px;width:100%;height:34px;padding:0 8px 0 10px;border:0;border-radius:var(--sg-rs);background:0 0;color:var(--sg-t1);font:inherit;text-align:left;cursor:pointer}.sg-result[aria-selected=true]{background:var(--sg-hv)}.sg-result-title{flex:1;font-size:13px;line-height:18px;color:var(--sg-t2)}.sg-result-title mark{background:none;color:var(--sg-t1);font-weight:500}.sg-result-title.sg-plain{color:var(--sg-t1)}.sg-result-meta{max-width:40%;font-size:11.5px;color:var(--sg-t3)}.sg-result-add{transition:opacity .12s}.sg-spfoot{justify-content:space-between;gap:8px;padding-top:8px;border-top:.5px solid var(--sg-b1)}.sg-hint{display:flex;gap:10px;font-size:11px;line-height:16px;color:var(--sg-t3);white-space:nowrap;overflow:hidden}.sg-hint kbd{display:inline-block;min-width:16px;margin-right:4px;padding:0 3px;border:.5px solid var(--sg-b2);border-radius:var(--dsw-radius-xs);font:inherit;font-size:10px;line-height:14px;text-align:center;color:var(--sg-t2)}.sg-empty{align-items:center;justify-content:center;gap:8px;padding:48px 20px;text-align:center;color:var(--sg-t3);font-size:14px}.sg-empty p{margin:0}.sg-dropzone{justify-content:center;gap:6px;padding:10px 12px;border:.5px dashed var(--dsw-alias-border-l3);border-radius:var(--sg-rm);color:var(--sg-t3);font-size:12px;line-height:18px;transition:border-color .12s,background-color .12s,color .12s}.sg-dropzone.sg-dropping{border-color:var(--sg-ring);background:var(--sg-hv);color:var(--sg-t1)}@container (max-width:560px){.sg-row{flex-wrap:wrap;align-items:flex-start;row-gap:8px}.sg-row-top{flex-wrap:wrap}.sg-lead:empty{display:none}.sg-row-body{flex:1 1 calc(100% - 36px)}.sg-ractions{width:100%;justify-content:flex-end;padding-top:4px}.sg-sw{max-width:none;flex:1 1 120px}.sg-sb.sg-sb{width:100%}}.sg-sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}.sgs-host:only-child{display:none}.sgs-root{margin-bottom:10px;padding-bottom:8px;border-bottom:.5px solid var(--sg-b1)}.sgs-root>*+*,.sgs-folder>*+*{margin-top:2px}.sgs-folder{border-radius:var(--sg-rm);transition:box-shadow .12s var(--ds-ease-in-out,ease)}.sgs-folder.sgs-dropping{box-shadow:inset 0 0 0 1.5px var(--sg-ac)}.sgs-row,.sgs-bulk{position:relative;height:32px;border-radius:var(--sg-rm);border-inline:var(--dsh-sidebar-paint-inset,3px) solid transparent;background-clip:padding-box;box-sizing:border-box}.sgs-row{padding:0 8px 0 calc(var(--dsh-sidebar-row-padding,12px) - var(--dsh-sidebar-paint-inset,3px));cursor:pointer;user-select:none;-webkit-user-select:none;color:var(--sg-t1);outline:none}.sgs-row:focus-visible{box-shadow:inset 0 0 0 1.5px var(--sg-ring)}.sgs-row.sgs-selected{background-color:var(--sg-hv)}.sgs-row.sgs-bulk-selected{background-color:color-mix(in srgb,var(--sg-ac) 10%,var(--sg-hv));box-shadow:inset 2px 0 0 var(--sg-ac)}.sgs-bulk{gap:4px;padding:0 6px 0 calc(var(--dsh-sidebar-row-padding,12px) - var(--dsh-sidebar-paint-inset,3px));background-color:var(--sg-mp);color:var(--sg-t2);font-size:12px;line-height:18px}.sgs-bulk-actions{gap:2px}.sgs-slot{width:16px;height:20px;color:var(--sg-t3)}.sgs-folder-icon.sgs-active{color:var(--sg-ac)}.sgs-chev{display:none;align-items:center}.sgs-glyph{display:inline-flex}.sgs-title{flex:1;margin:0 6px 0 var(--dsh-sidebar-label-gap,6px);font-size:14px;line-height:20px}.sgs-member .sgs-title{color:var(--sg-t1)}.sgs-rest{gap:4px}.sgs-time,.sgs-count{font-size:10px;line-height:16px;color:var(--sg-t3)}.sgs-pending,.sgs-failed{font-weight:500}.sgs-pending{color:var(--sg-wn)}.sgs-failed{color:var(--sg-er)}.sgs-count{font-size:12px;line-height:20px}.sgs-pinmark{display:inline-flex;color:var(--dsw-alias-label-caption)}.sgs-task-dot{width:7px;height:7px;padding:0;border:0;border-radius:50%;cursor:pointer}.sgs-task-dot:focus-visible,.sg-task-pill:focus-visible,.sgs-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--sg-ring);outline-offset:1px}.sg-task-pill{gap:4px;height:18px;padding:0 6px;border:.5px solid var(--sg-b2);border-radius:999px;background:0 0;color:var(--sg-t2);font:inherit;font-size:11px;line-height:1;white-space:nowrap;cursor:pointer}.sg-task-dot{width:6px;height:6px;border-radius:50%}.sgs-actions{display:none;align-items:center;gap:2px;margin-right:-4px}.sgs-btn{width:22px;height:22px;padding:0;border:0;border-radius:var(--sg-rs);background:0 0;color:var(--sg-t3);cursor:pointer}.sgs-btn:disabled{opacity:.4;cursor:default}.sgs-btn[aria-pressed=true]{color:var(--sg-t1)}.sgs-running{width:6px;height:6px;border-radius:50%;corner-shape:round;background:var(--sg-ac);animation:sgs-pulse 1.4s ease-in-out infinite}@keyframes sgs-pulse{50%{opacity:.35}}.sgs-rename{flex:1;min-width:0;height:24px;margin:0 0 0 var(--dsh-sidebar-label-gap,6px);padding:0 6px;border:.5px solid var(--sg-ring);border-radius:var(--sg-rs);background:var(--dsw-alias-bg-base);color:var(--sg-t1);font:inherit;font-size:14px;line-height:20px;outline:none}.sgs-hint{height:28px;padding-inline-start:calc(var(--dsh-sidebar-row-padding,12px) + 16px + var(--dsh-sidebar-label-gap,6px));font-size:12px;line-height:28px;color:var(--sg-t3)}.sgs-dropnew{border:.5px dashed var(--dsw-alias-border-l4);color:var(--sg-t3)}.sgs-dropnew .sgs-title{color:inherit;font-size:13px}.sgs-dropnew.sgs-dropping{border-color:var(--sg-ac);color:var(--sg-t1);background:var(--sg-hv)}[data-sidebar-list-area] [data-row-key^="session:"]::after{flex:0 1 auto;max-width:40%;margin-inline:6px 2px;padding:0 6px;border-radius:999px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:16px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;pointer-events:none}.sg-tv-sep{width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}.sg-tv-summary{font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}.sg-tv-summary.is-err,.sg-tv-io-text[data-error]{color:var(--sg-er)}.sg-tv-summary.is-stop{color:var(--sg-wn)}.sg-tv-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--sg-b1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}.sg-tv-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto;overscroll-behavior:contain}.sg-tv-io-sec::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--sg-rs)}.sg-tv-io-sec::-webkit-scrollbar-track{margin:6px 0}.sg-tv-io-div{grid-column:1/-1;height:.5px;background:var(--sg-b2)}.sg-tv-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}.sg-tv-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--sg-t2)}@media (hover:hover){.sg-rail-item:hover,.sg-row:hover,.sgs-row:hover{background:var(--sg-hv)}.sg-chip:hover,.sg-task-pill:hover{background:var(--sg-hv);color:var(--sg-t1)}.sg-remove.sg-remove:hover{color:var(--sg-t1)}.sg-result-add{opacity:0}.sg-result:hover .sg-result-add,.sg-result[aria-selected=true] .sg-result-add{opacity:1}.sgs-head:hover .sgs-chev{display:inline-flex}.sgs-head:hover .sgs-glyph{display:none}.sgs-row:hover .sgs-actions,.sgs-row:focus-within .sgs-actions{display:inline-flex}.sgs-row:hover .sgs-rest,.sgs-row:focus-within .sgs-rest{display:none}.sgs-btn:hover{color:var(--sg-t1);background:var(--sg-hv)}.sgs-btn.sgs-danger:hover{color:var(--sg-er)}}@media (hover:none){.sg-hint{display:none}.sgs-member .sgs-actions{display:inline-flex}.sgs-member .sgs-time:not(.sgs-pending):not(.sgs-failed),.sgs-member .sgs-pinmark{display:none}.sgs-member .sgs-pending,.sgs-member .sgs-failed,.sgs-member .sgs-task-dot{margin-right:4px}}@media (max-width:600px){.sg-row-top{flex-wrap:wrap}}@media (max-width:768px){.sg-inner,[data-platform=darwin] .sg-inner{padding:8px 16px calc(36px + env(safe-area-inset-bottom));gap:14px}.sg-hub{grid-template-columns:minmax(0,1fr);gap:12px}.sg-rail{position:static;flex-direction:row;align-items:center;overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;padding:2px 20px 2px 2px;mask-image:linear-gradient(to right,#000 calc(100% - 24px),transparent);-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 24px),transparent)}.sg-rail::-webkit-scrollbar{display:none}.sg-rail-label,.sg-rail-sep,.sg-rail-meta{display:none}.sg-rail-item{flex:none;width:auto;max-width:80%;min-height:36px;justify-content:center;padding:5px 12px;border-color:var(--sg-b2);border-radius:999px;background:var(--sg-cf)}.sg-rail-item[aria-current=true]{background:var(--sg-act);border-color:var(--dsw-alias-border-l3)}.sg-rail-top{max-width:100%}.sg-lead:empty{display:none}}@media (pointer:coarse),(max-width:768px){.sgs-head.sgs-row .sgs-actions{display:none}.sgs-head.sgs-row .sgs-rest{display:inline-flex}}@media (pointer:coarse){.sg-rename,.sg-page input,.sg-page textarea,.sg-page select,.sgs-rename{font-size:16px}.sg-rename{height:36px;min-height:36px}.sg-sb.sg-sb,.sg-page button:not(.sg-task-pill){min-height:36px}.sgs-row{min-height:38px;height:auto;padding-block:4px}.sgs-btn{width:30px;height:30px}}@media (prefers-reduced-motion:reduce){.sg-sp,.sgs-running{animation:none}.sgs-folder{transition:none}.sg-page *{transition:none!important}}` },
    },
  }),
})
