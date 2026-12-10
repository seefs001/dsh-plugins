window.__ModuleLoader__.load({
  id: 'dsh-chief-of-staff',
  factory(require) {
    const React = require('react')
    const {
      Button, Checkbox, Input, Menu, Modal, StateDot, Tag, Toast, Tooltip,
      IconChevronDownOutlineRegular, IconCloseOutlineRegular,
      IconEditOutlineRegular, IconPlusOutlineRegular,
      IconRightUpOutlineRegular, IconSparkleRegular,
      IconTrashOutlineRegular, IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'chief-of-staff'
    const PANEL_ID = 'chief-of-staff'
    const FOLD_LIMIT = 5
    const POLL_MS = 30000
    const PANEL_POLL_MS = 10000
    const WAKE_THROTTLE_MS = 1000
    const DESK_COLORS = ['#6366f1', '#0284c7', '#ca8a04', '#059669', '#dc2626', '#9333ea', '#ea580c', '#0d9488']

    const COPY = {
      en: {
        panel: 'Chief of Staff',
        radarTitle: 'Desk Radar',
        needsMe: 'Needs Me / Blocked',
        running: 'Running',
        idleStarted: 'Started (Idle)',
        readyRetro: 'Ready & Retro',
        routinesWiki: 'Routines & Wiki',
        settledGroup: 'Settled Dispatches',
        emptyRadar: 'All quiet in this desk.',
        shiftBtn: 'New Shift',
        openBoard: 'Board',
        openDesk: 'Manage Desks',
        openChat: 'Open Desk Chat',
        newDesk: 'New Desk',
        editDesk: 'Edit Desk',
        deleteDesk: 'Delete Desk',
        confirmDelete: 'Confirm Archive & Delete',
        pauseDesk: 'Pause',
        resumeDesk: 'Resume',
        pausedBadge: 'Paused',
        activeBadge: 'On Duty',
        scope_all: 'Global Catch-all',
        scope_projects: 'Bound Projects',
        scope_standalone: 'Standalone Domain',
        takeOverDesk: 'Use this chat as "{name}"',
        takeOverDesc: 'Attach desk radar, isolated Wiki, and cos_dispatch to this chat',
        shiftCmd: 'Start fresh shift for "{name}"',
        shiftCmdDesc: 'Rotate to a clean session and hand over all in-flight workers',
        openCosCmd: 'Jump to "{name}" chat',
        openCosCmdDesc: 'Switch directly to this desk active conversation',
        syncCmd: 'Sync pending updates for "{name}"',
        syncCmdDesc: 'Send unconsumed desk inbox events now',
        dockUpdates: '{n} update(s) in {name}',
        dockSync: 'Sync to Desk',
        dockDismiss: 'Dismiss',
        retroRun: 'Retro',
        retroTag: 'Retro',
        idleTag: 'Idle',
        coordTag: 'CoS',
        wikiOpen: 'Desk Wiki Index',
        wikiLint: 'Wiki Tidy-up Preview',
        wikiPath: 'Isolated Desk Wiki',
        deskSubtitle: 'Multi-desk Chief of Staff: isolated projects, personas, Wikis, and handoffs.',
        noActiveSession: 'No active shift session yet',
        startFirst: 'Start Desk Chat',
        focusTitle: 'Desk Focus & Scope',
        focusPromptLbl: 'Focus Prompt (Domain Persona & Rules)',
        focusPromptPh: 'e.g. Go + Gin API architecture, enforce unit checks, or Twitter growth tone...',
        skillsHintLbl: 'Preferred Skills / Tools (comma-separated)',
        skillsHintPh: 'e.g. grok_search, humanizer',
        deskNameLbl: 'Desk Name',
        deskNamePh: 'e.g. new-api, Twitter Growth',
        deskColorLbl: 'Badge Color',
        deskScopeLbl: 'Domain Scope',
        deskCwdLbl: 'Working Directory (optional)',
        deskCwdPh: 'Leave blank to auto-isolate under desk folder',
        projectsLbl: 'Exclusive Bound Projects',
        claimedBy: '(owned by {name}; checking transfers ownership)',
        autoCreateProj: 'Auto-create dedicated Task Board project for this desk',
        noFocusSet: 'No custom focus prompt yet.',
        guardrailsTitle: 'Guardrails & Staggered Tidy-up',
        policyLabel: 'Background wake policy',
        policy_passive_plus_urgent: 'Passive inbox + urgent/watched single-turn relay',
        policy_passive_only: 'Passive inbox only (never auto-wake)',
        policy_active_relay: 'Active single-turn relay (NO_REPLY supported)',
        depthLabel: 'Max dispatch depth (host-locked)',
        nightlyCronLbl: 'Staggered Nightly Wiki Tidy-up',
        regLintSched: 'Register Desk Wiki Tidy-up',
        regPatrolSched: 'Register Desk Patrol',
        historyTitle: 'Previous Shifts',
        showMore: 'Show {n} more',
        showLess: 'Show less',
        toolDispatch: 'Dispatched {id}',
        toolOverview: 'Read desk radar',
        toolSteer: 'Steered {id}',
        toolShift: 'Rotated desk shift',
        toolWiki: 'Updated desk Wiki',
        toolMemorial: 'Created decision Memorial',
        openWorker: 'Open session',
        cancel: 'Cancel',
        save: 'Save',
        create: 'Create Desk',
        toastTaken: 'Bound this conversation to desk "{name}".',
        toastShifted: 'Started a fresh shift for "{name}".',
        toastSynced: 'Synced updates to desk.',
        toastRetro: 'Queued retrospective audit.',
        toastSaved: 'Desk settings saved.',
        toastCreated: 'Desk "{name}" created.',
        toastDeleted: 'Desk archived and removed.',
        toastPaused: 'Desk paused.',
        toastResumed: 'Desk resumed.',
        toastSchedOk: 'Scheduled job registered.',
        toastErr: 'Action failed: {msg}',
        alertTip: '{n} item(s) need attention across active desks',
        allQuiet: 'All clear',
      },
      zh: {
        panel: '总控 AI',
        radarTitle: '席位态势雷达',
        needsMe: '待我处理 / 阻塞',
        running: '执行中',
        idleStarted: '进行中（无活会话）',
        readyRetro: '刚完成 / 待复盘',
        routinesWiki: '到期常用任务与 Wiki',
        settledGroup: '已完结派发会话',
        emptyRadar: '当前席位无阻塞或运行中任务。',
        shiftBtn: '换班',
        openBoard: '看板',
        openDesk: '管理全部席位',
        openChat: '进入总控对话',
        newDesk: '新建席位',
        editDesk: '编辑席位',
        deleteDesk: '删除席位',
        confirmDelete: '确认归档并删除',
        pauseDesk: '暂停',
        resumeDesk: '恢复',
        pausedBadge: '已暂停',
        activeBadge: '值班中',
        scope_all: '全局兜底',
        scope_projects: '绑定项目',
        scope_standalone: '独立领域',
        takeOverDesk: '将当前对话设为「{name}」总控',
        takeOverDesc: '接入该席位专属态势雷达、独立 Wiki 与 cos_dispatch',
        shiftCmd: '为「{name}」一键换班',
        shiftCmdDesc: '开启全新干净会话并交接本席位全部在途派发任务',
        openCosCmd: '跳转到「{name}」总控对话',
        openCosCmdDesc: '直达该席位正在值班的总控会话',
        syncCmd: '同步「{name}」未读动态',
        syncCmdDesc: '把本席位未读进展立即发送给总控汇总',
        dockUpdates: '{name} 有 {n} 条新动态',
        dockSync: '同步给总控',
        dockDismiss: '忽略',
        retroRun: '复盘',
        retroTag: '待复盘',
        idleTag: '空转',
        coordTag: '总控派发',
        wikiOpen: '席位 Wiki 索引',
        wikiLint: 'Wiki 整理预览',
        wikiPath: '席位独立 Wiki',
        deskSubtitle: '多席位总控：按项目或独立领域彻底隔离上下文、Wiki、复盘与定时整理。',
        noActiveSession: '尚未启动本席位会话',
        startFirst: '启动总控对话',
        focusTitle: '席位专注方向与边界',
        focusPromptLbl: '专属领域提示词（Focus Prompt）',
        focusPromptPh: '例：聚焦 new-api 的 Go/Gin 路由与单元测试规范，或聚焦推特爆款选题与口吻...',
        skillsHintLbl: '偏好技能 / 工具（逗号分隔）',
        skillsHintPh: '例：grok_search, humanizer',
        deskNameLbl: '席位名称',
        deskNamePh: '例：new-api、推特运营',
        deskColorLbl: '标识色',
        deskScopeLbl: '职责范围',
        deskCwdLbl: '默认工作目录（可选）',
        deskCwdPh: '留空则自动隔离到本席位独立目录',
        projectsLbl: '独占绑定项目',
        claimedBy: '（当前由「{name}」负责，勾选将移交归属）',
        autoCreateProj: '自动在任务看板创建专属项目',
        noFocusSet: '尚未配置专属领域提示词。',
        guardrailsTitle: '防失控护栏与错峰定时整理',
        policyLabel: '后台回流策略',
        policy_passive_plus_urgent: '被动入队 + 阻塞/盯梢单轮汇报（推荐）',
        policy_passive_only: '纯被动入队（从不自动唤醒）',
        policy_active_relay: '主动单轮汇报（支持 NO_REPLY 静默）',
        depthLabel: '最大派发嵌套深度（宿主锁定）',
        nightlyCronLbl: '夜间错峰 Wiki 自动整理 Cron',
        regLintSched: '注册本席位 Wiki 整理',
        regPatrolSched: '注册本席位巡检',
        historyTitle: '历史班次',
        showMore: '展开其余 {n} 项',
        showLess: '收起',
        toolDispatch: '已派发 {id}',
        toolOverview: '已读取席位态势',
        toolSteer: '已跟进 {id}',
        toolShift: '已完成席位换班',
        toolWiki: '已操作席位 Wiki',
        toolMemorial: '已创建决策简报',
        openWorker: '打开会话',
        cancel: '取消',
        save: '保存',
        create: '创建席位',
        toastTaken: '已将当前对话绑定为「{name}」总控。',
        toastShifted: '「{name}」已开启新一轮班次并完成交接。',
        toastSynced: '已同步未读动态给本席位总控。',
        toastRetro: '已将复盘任务发给总控处理。',
        toastSaved: '席位设置已保存。',
        toastCreated: '已创建席位「{name}」。',
        toastDeleted: '席位已归档删除。',
        toastPaused: '席位已暂停后台唤醒。',
        toastResumed: '席位已恢复值班。',
        toastSchedOk: '定时任务已注册。',
        toastErr: '操作失败：{msg}',
        alertTip: '活跃总控席位共有 {n} 项待处理',
        allQuiet: '正常',
      },
    }

    function IconCompass({ size = 16 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('circle', { cx: 12, cy: 12, r: 9 }),
      h('polygon', { points: '15.8 8.2 13.7 13.7 8.2 15.8 10.3 10.3 15.8 8.2' }),
      h('circle', { cx: 12, cy: 12, r: 1.2, fill: 'currentColor', stroke: 'none' }))
    }

    function IconShift({ size = 14 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('path', { d: 'M3 12a9 9 0 0 1 15.4-6.36L21 8' }),
      h('path', { d: 'M21 3v5h-5' }),
      h('path', { d: 'M21 12a9 9 0 0 1-15.4 6.36L3 16' }),
      h('path', { d: 'M8 16H3v5' }))
    }

    function IconBoardMini({ size = 14 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      },
      h('rect', { x: 3, y: 4, width: 18, height: 16, rx: 2 }),
      h('line', { x1: 9, y1: 4, x2: 9, y2: 20 }),
      h('line', { x1: 15, y1: 4, x2: 15, y2: 20 }))
    }

    function colorDot(color, cls = 'cos-dot') {
      return h('span', { className: cls, style: { background: color || '#6366f1' }, 'aria-hidden': true })
    }

    function tf(tFn, key, vars) {
      let s = tFn(key)
      if (!vars) return s
      for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
      return s
    }

    function wrapTip(label, node, side = 'top') {
      if (!Tooltip || !label) return node
      return h(Tooltip, { label, side, delayMs: 420, portal: true }, node)
    }

    function parseToolResult(block) {
      const text = typeof block?.result?.text === 'string'
        ? block.result.text
        : (Array.isArray(block?.result?.content)
          ? block.result.content.filter(c => c?.type === 'text').map(c => c.text).join('\n')
          : '')
      if (!text) return null
      try { return JSON.parse(text) } catch { return null }
    }

    return {
      name: NS,
      inject: ['locale', 'slots', 'remote', 'sessions', 'uiWorkspace'],
      apply(ctx) {
        const offLocale = ctx.locale.register(NS, COPY)
        const t = ctx.locale.bind(NS)
        const getFetch = () => ctx.get('remote')?.fetch?.bind(ctx.get('remote')) ?? (typeof fetch === 'function' ? fetch.bind(globalThis) : null)

        let mutationSeq = 0

        const fetchJson = async (path, opts = {}) => {
          const fn = getFetch()
          if (!fn) throw new Error('Network unavailable')
          const reqPath = path.startsWith('/') ? path.slice(1) : path
          const method = opts.method || 'GET'
          const res = await fn(reqPath, {
            method,
            headers: opts.body ? { 'content-type': 'application/json' } : undefined,
            body: opts.body ? JSON.stringify(opts.body) : undefined,
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok || data?.ok === false) {
            throw new Error(data?.message || data?.error || `HTTP ${res.status}`)
          }
          if (method.toUpperCase() !== 'GET') mutationSeq += 1
          return data
        }

        let snap = {
          loaded: false,
          busy: false,
          boardConnected: false,
          defaultDeskId: 'default',
          desks: [],
          totalOwnerAlertCount: 0,
          allBoardProjects: [],
          projectClaimMap: {},
          selectedDeskId: 'default',
          pendingOpenModal: null,
        }
        const listeners = new Set()
        let pollTimer = null
        let pollIntervalMs = 0
        let activePanelCount = 0
        let lastStateEtag = null
        let lastWakeAt = 0
        let inflight = null
        let inflightSeq = 0
        let refreshQueued = false
        let disposed = false

        const notify = () => {
          for (const fn of listeners) {
            try { fn() } catch {}
          }
          if (typeof window !== 'undefined') {
            try { window.dispatchEvent(new CustomEvent('dsh:cos')) } catch {}
          }
        }

        const setSnap = patch => {
          snap = { ...snap, ...patch }
          notify()
        }

        const findViewBySession = (state, sid) => {
          if (!sid) return null
          return state.desks.find(v => v?.desk?.activeSessionId === sid) ?? null
        }

        const findViewById = (state, deskId) => {
          if (deskId) {
            const exact = state.desks.find(v => v?.desk?.id === deskId)
            if (exact) return exact
          }
          return state.desks.find(v => v?.desk?.id === state.defaultDeskId) ?? state.desks[0] ?? null
        }

        const resolveDeskIdForProject = (state, projectId) => {
          if (projectId && state.projectClaimMap?.[projectId]?.deskId) {
            return state.projectClaimMap[projectId].deskId
          }
          return state.defaultDeskId || 'default'
        }

        const refresh = async () => {
          const fn = getFetch()
          if (disposed || !fn) return snap
          if (inflight) {
            if (mutationSeq !== inflightSeq) refreshQueued = true
            return inflight
          }
          const reqSeq = mutationSeq
          inflightSeq = reqSeq
          const headers = lastStateEtag ? { 'if-none-match': lastStateEtag } : undefined
          inflight = fn('chief-of-staff/state', { method: 'GET', headers }).then(async res => {
            if (disposed) return snap
            if (res.status === 304) {
              const etag = res.headers?.get?.('etag') || null
              if (etag) lastStateEtag = etag
              return snap
            }
            const data = await res.json().catch(() => ({}))
            if (!res.ok || data?.ok === false) return snap
            if (!disposed) {
              const etag = res.headers?.get?.('etag') || null
              if (etag) lastStateEtag = etag
              const desks = Array.isArray(data.desks) ? data.desks : []
              const defId = data.defaultDeskId || desks[0]?.desk?.id || 'default'
              const curSelected = desks.some(v => v.desk?.id === snap.selectedDeskId) ? snap.selectedDeskId : defId
              setSnap({
                loaded: true,
                boardConnected: Boolean(data.boardConnected),
                defaultDeskId: defId,
                desks,
                totalOwnerAlertCount: Number(data.totalOwnerAlertCount) || 0,
                allBoardProjects: Array.isArray(data.allBoardProjects) ? data.allBoardProjects : [],
                projectClaimMap: data.projectClaimMap && typeof data.projectClaimMap === 'object' ? data.projectClaimMap : {},
                selectedDeskId: curSelected,
              })
            }
            return snap
          }).catch(() => snap).finally(() => {
            inflight = null
            if (!disposed && (refreshQueued || mutationSeq !== reqSeq)) {
              refreshQueued = false
              void refresh()
            }
          })
          return inflight
        }

        const stopPolling = () => {
          if (pollTimer) {
            clearInterval(pollTimer)
            pollTimer = null
            pollIntervalMs = 0
          }
        }

        const syncPolling = () => {
          if (disposed || listeners.size === 0 || (typeof document !== 'undefined' && document.hidden)) {
            stopPolling()
            return
          }
          if (typeof setInterval !== 'function') return
          const targetMs = activePanelCount > 0 ? PANEL_POLL_MS : POLL_MS
          if (pollTimer && pollIntervalMs === targetMs) return
          stopPolling()
          pollIntervalMs = targetMs
          pollTimer = setInterval(() => {
            if (typeof document !== 'undefined' && document.hidden) return
            if (listeners.size > 0) void refresh()
          }, targetMs)
        }

        const enterActivePanel = () => {
          activePanelCount += 1
          syncPolling()
          return () => {
            activePanelCount = Math.max(0, activePanelCount - 1)
            syncPolling()
          }
        }

        const onWakeRefresh = () => {
          if (disposed) return
          if (typeof document !== 'undefined' && document.hidden) {
            stopPolling()
            return
          }
          syncPolling()
          if (listeners.size === 0) return
          const now = Date.now()
          if (now - lastWakeAt < WAKE_THROTTLE_MS) return
          lastWakeAt = now
          void refresh()
        }

        if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
          document.addEventListener('visibilitychange', onWakeRefresh)
        }
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
          window.addEventListener('focus', onWakeRefresh)
        }

        const subscribe = fn => {
          listeners.add(fn)
          if (!snap.loaded && (typeof document === 'undefined' || !document.hidden)) void refresh()
          syncPolling()
          return () => {
            listeners.delete(fn)
            syncPolling()
          }
        }

        const useStore = () => {
          React.useSyncExternalStore(
            fn => ctx.locale.subscribe(fn),
            () => ctx.locale.getSnapshot().revision,
            () => 0,
          )
          return React.useSyncExternalStore(subscribe, () => snap, () => snap)
        }

        const openSession = sid => {
          if (!sid) return
          ctx.get('uiWorkspace')?.openSession?.(sid)
          ctx.get('layout')?.selectPanel?.(null)
          void Promise.resolve(ctx.get('sessions')?.refresh?.()).catch(() => {})
        }

        const openBoard = () => {
          ctx.get('layout')?.selectPanel?.('task-board')
        }

        const openDeskPanel = (deskId = null, modalMode = null) => {
          const patch = {}
          if (deskId) patch.selectedDeskId = deskId
          if (modalMode) patch.pendingOpenModal = modalMode
          if (Object.keys(patch).length > 0) setSnap(patch)
          ctx.get('layout')?.selectPanel?.(PANEL_ID)
        }

        const toastOk = msg => Toast?.success?.(msg)
        const toastErr = err => Toast?.error?.(tf(t, 'toastErr', { msg: err?.message ?? String(err) }))

        const activateSession = async (opts = {}) => {
          setSnap({ busy: true })
          try {
            const res = await fetchJson('/chief-of-staff/activate', { method: 'POST', body: opts })
            await refresh()
            if (res.sessionId && opts.open !== false) openSession(res.sessionId)
            return res
          } catch (err) {
            toastErr(err)
            return null
          } finally {
            setSnap({ busy: false })
          }
        }

        const triggerShift = async (deskId, handoffNote = '') => {
          setSnap({ busy: true })
          try {
            const view = findViewById(snap, deskId)
            const res = await fetchJson('/chief-of-staff/shift', {
              method: 'POST',
              body: { deskId: view?.desk?.id, handoffNote, sendKickoff: true },
            })
            await refresh()
            if (res.sessionId) openSession(res.sessionId)
            toastOk(tf(t, 'toastShifted', { name: res.desk?.name || view?.desk?.name || '' }))
            return res
          } catch (err) {
            toastErr(err)
            return null
          } finally {
            setSnap({ busy: false })
          }
        }

        const syncInbox = async (deskId, { dismiss = false } = {}) => {
          setSnap({ busy: true })
          try {
            await fetchJson('/chief-of-staff/consume-inbox', {
              method: 'POST',
              body: { deskId, all: true, dismiss, sendToDesk: !dismiss },
            })
            await refresh()
            if (!dismiss) toastOk(t('toastSynced'))
          } catch (err) {
            toastErr(err)
          } finally {
            setSnap({ busy: false })
          }
        }

        const triggerRetro = async (deskId, item) => {
          setSnap({ busy: true })
          try {
            const res = await fetchJson('/chief-of-staff/retro', {
              method: 'POST',
              body: {
                deskId,
                action: 'trigger',
                id: item.id,
                taskId: item.taskId,
                identifier: item.identifier,
                sessionId: item.sessionId,
              },
            })
            await refresh()
            if (res.sessionId) openSession(res.sessionId)
            toastOk(t('toastRetro'))
          } catch (err) {
            toastErr(err)
          } finally {
            setSnap({ busy: false })
          }
        }

        const togglePauseDesk = async desk => {
          setSnap({ busy: true })
          try {
            const res = await fetchJson('/chief-of-staff/desks', {
              method: 'POST',
              body: { action: 'pause', deskId: desk.id, paused: !desk.paused },
            })
            await refresh()
            toastOk(res.desk?.paused ? t('toastPaused') : t('toastResumed'))
          } catch (err) {
            toastErr(err)
          } finally {
            setSnap({ busy: false })
          }
        }

        const openDeskChat = async (opts = {}) => {
          const normalized = typeof opts === 'string' ? { deskId: opts } : (opts || {})
          if (!snap.loaded) await refresh()
          const targetDeskId = normalized.deskId
            || (normalized.projectId ? resolveDeskIdForProject(snap, normalized.projectId) : snap.defaultDeskId)
          const view = findViewById(snap, targetDeskId)
          if (view?.desk?.activeSessionId) {
            setSnap({ selectedDeskId: view.desk.id })
            openSession(view.desk.activeSessionId)
            return
          }
          await activateSession({
            deskId: view?.desk?.id ?? targetDeskId,
            createNew: true,
            sendInitialBrief: true,
            open: true,
          })
        }

        const handTaskToCoS = async ({ identifier, taskId, title, projectId } = {}) => {
          if (!snap.loaded) await refresh()
          const targetDeskId = resolveDeskIdForProject(snap, projectId)
          const res = await activateSession({ deskId: targetDeskId, projectId, open: true })
          const sid = res?.sessionId ?? findViewById(snap, targetDeskId)?.desk?.activeSessionId
          if (!sid) return
          const ref = identifier || taskId || ''
          await fetchJson('/chief-of-staff/retro', {
            method: 'POST',
            body: {
              deskId: res?.deskId ?? targetDeskId,
              action: 'enqueue',
              taskId: taskId ?? null,
              identifier: ref || null,
              title: title ?? null,
              projectId: projectId ?? null,
              summary: `Owner handed ${ref}${title ? ` (${title})` : ''} from Task Board to Chief of Staff`,
              reason: 'owner_handoff',
            },
          }).catch(() => {})
          await refresh()
          openSession(sid)
        }

        const bus = {
          version: 3,
          subscribe,
          isActiveSession: sid => Boolean(findViewBySession(snap, sid)),
          getActiveSessionId: deskId => findViewById(snap, deskId)?.desk?.activeSessionId ?? null,
          openDesk: opts => void openDeskChat(opts),
          openDeskPanel: deskId => openDeskPanel(deskId),
          handTaskToCoS: info => void handTaskToCoS(info),
        }
        if (typeof window !== 'undefined') {
          window.__DSH_COS__ = bus
          notify()
        }

        function SidebarBadge({ wide, t: stT }) {
          const tr = stT ?? t
          const state = useStore()
          const n = state.totalOwnerAlertCount
          if (n <= 0) return null
          const tip = tf(tr, 'alertTip', { n })
          const el = h('span', {
            className: 'cos-sb-bd',
            'data-wide': wide ? '' : undefined,
            'aria-label': tip,
          }, n > 99 ? '99+' : String(n))
          return wrapTip(tip, el, 'right')
        }

        function HeaderActions({ sessionId, t: stT }) {
          const tr = stT ?? t
          const state = useStore()
          const [switcherOpen, setSwitcherOpen] = React.useState(false)
          const view = findViewBySession(state, sessionId)
          if (!view) return null
          const { desk, buckets, ownerAlertCount } = view
          const attn = ownerAlertCount
          const run = buckets.running.length
          const tone = desk.paused ? 'idle' : (attn > 0 ? 'warn' : (run > 0 ? 'ongoing' : 'idle'))

          const menuItems = [
            ...state.desks.map(v => {
              const cnt = v.ownerAlertCount
              const suffix = v.desk.paused
                ? ` · ${tr('pausedBadge')}`
                : (cnt > 0 ? ` (${cnt}!)` : '')
              return {
                id: `desk:${v.desk.id}`,
                label: `${v.desk.name}${suffix}`,
                icon: colorDot(v.desk.color),
              }
            }),
            { id: '__panel__', label: tr('openDesk'), icon: h(IconCompass, { size: 13 }) },
            { id: '__create__', label: tr('newDesk'), icon: h(IconPlusOutlineRegular, { size: 13 }) },
          ]

          return h('div', { className: 'cos-hd-acts', 'data-cos-header': desk.id },
            h(Menu, {
              open: switcherOpen,
              onClose: () => setSwitcherOpen(false),
              portal: true,
              dense: true,
              align: 'start',
              selectedId: `desk:${desk.id}`,
              anchor: h('button', {
                type: 'button',
                className: 'cos-hd-pill',
                'data-tone': tone,
                'data-cos-switcher': desk.id,
                'aria-haspopup': 'menu',
                'aria-expanded': switcherOpen,
                onClick: () => setSwitcherOpen(v => !v),
              },
              colorDot(desk.color),
              h('span', { className: 'cos-hd-name' }, desk.name),
              desk.paused
                ? h('span', { className: 'cos-hd-paused' }, tr('pausedBadge'))
                : ((attn > 0 || run > 0) ? h('span', { className: 'cos-hd-cnt' }, attn > 0 ? `${attn}!` : String(run)) : null),
              h(IconChevronDownOutlineRegular, { size: 12 })),
              items: menuItems,
              onSelect: id => {
                setSwitcherOpen(false)
                if (id === '__panel__') openDeskPanel(desk.id)
                else if (id === '__create__') openDeskPanel(desk.id, 'create')
                else if (id.startsWith('desk:')) void openDeskChat(id.slice(5))
              },
            }),
            wrapTip(tf(tr, 'shiftCmd', { name: desk.name }), h('button', {
              type: 'button',
              className: 'cos-hd-btn',
              disabled: state.busy,
              onClick: () => void triggerShift(desk.id),
            }, h(IconShift, { size: 13 }), h('span', null, tr('shiftBtn'))), 'bottom'),
            wrapTip(tr('openBoard'), h('button', {
              type: 'button',
              className: 'cos-hd-btn',
              onClick: () => openBoard(),
            }, h(IconBoardMini, { size: 13 }), h('span', null, tr('openBoard'))), 'bottom'))
        }

        function ComposerDock({ sessionId, t: stT }) {
          const tr = stT ?? t
          const state = useStore()
          const view = findViewBySession(state, sessionId)
          if (!view) return null
          const count = view.unconsumedInbox.length
          if (count <= 0) return null
          const ownerUrgent = view.unconsumedInbox.some(e => e.audience === 'owner')
          const label = tf(tr, 'dockUpdates', { n: count, name: view.desk.name })
          return h('section', {
            className: 'cos-dock',
            'data-urgent': ownerUrgent ? '' : undefined,
            'data-cos-dock': view.desk.id,
            'aria-label': label,
          },
          h('div', { className: 'cos-dock-bar' },
            h(StateDot, { state: ownerUrgent ? 'warning' : 'ongoing', size: 7 }),
            h('span', { className: 'cos-dock-txt' }, label),
            h('button', {
              type: 'button',
              className: 'cos-dock-act',
              disabled: state.busy,
              onClick: () => void syncInbox(view.desk.id, { dismiss: false }),
            }, tr('dockSync')),
            h('button', {
              type: 'button',
              className: 'cos-dock-x',
              disabled: state.busy,
              'aria-label': tr('dockDismiss'),
              onClick: () => void syncInbox(view.desk.id, { dismiss: true }),
            }, h(IconCloseOutlineRegular, { size: 12 }))))
        }

        function RadarPanelActions({ sessionId, t: stT }) {
          const tr = stT ?? t
          const state = useStore()
          const view = findViewBySession(state, sessionId)
          if (!view) return null
          const attn = view.buckets.needsAttention.length
          const run = view.buckets.running.length
          const txt = view.desk.paused
            ? tr('pausedBadge')
            : (attn > 0 ? `${attn} ${tr('needsMe')}` : (run > 0 ? `${run} ${tr('running')}` : tr('allQuiet')))
          return h('span', { className: `cos-sp-tag${attn > 0 && !view.desk.paused ? ' is-warn' : ''}` }, txt)
        }

        function RadarPanelSection({ sessionId, dismissOverlay, t: stT }) {
          const tr = stT ?? t
          const state = useStore()
          const [expandedGroups, setExpandedGroups] = React.useState({})
          const [showSettled, setShowSettled] = React.useState(false)
          const view = findViewBySession(state, sessionId)
          if (!view) return null

          const { desk, buckets, retroQueue, wiki } = view
          const { needsAttention, running, ready, idleTasks, dueRoutines, settledDispatched } = buckets
          const toggleGroup = k => setExpandedGroups(prev => ({ ...prev, [k]: !prev[k] }))

          const jumpSession = sid => {
            if (!sid) return
            dismissOverlay?.()
            openSession(sid)
          }

          const renderGroup = (key, title, rows, renderRow) => {
            if (!rows.length) return null
            const open = Boolean(expandedGroups[key])
            const visible = open ? rows : rows.slice(0, FOLD_LIMIT)
            const hidden = rows.length - visible.length
            return h('div', { key, className: 'cos-gr' },
              h('div', { className: 'cos-sh' },
                h('span', { className: 'cos-sh-t' }, title),
                h('span', { className: 'cos-sh-c' }, String(rows.length))),
              h('ul', { className: 'cos-ls' }, visible.map(renderRow)),
              (hidden > 0 || open) ? h('button', {
                type: 'button',
                className: 'cos-more',
                onClick: () => toggleGroup(key),
              }, open ? tr('showLess') : tf(tr, 'showMore', { n: hidden })) : null)
          }

          const hasAny = needsAttention.length + running.length + idleTasks.length + ready.length + retroQueue.length + dueRoutines.length > 0

          return h('div', { className: 'cos-radar', 'data-cos-radar': desk.id },
            h('div', { className: 'cos-radar-id' },
              colorDot(desk.color),
              h('span', { className: 'cos-radar-name' }, desk.name),
              h(Tag, { tone: desk.paused ? 'warning' : 'neutral' }, desk.paused ? tr('pausedBadge') : tr(`scope_${desk.scope}`))),
            !hasAny ? h('div', { className: 'cos-empty' }, tr('emptyRadar')) : null,
            renderGroup('attn', tr('needsMe'), needsAttention, row =>
              h('li', { key: `${row.taskId}:${row.sessionId}` },
                h('button', {
                  type: 'button',
                  className: 'cos-row is-warn',
                  onClick: () => jumpSession(row.sessionId),
                },
                h('span', { className: 'cos-row-ico' }, h(StateDot, { state: row.reason === 'error' ? 'error' : 'warning', size: 7 })),
                h('span', { className: 'cos-row-main' },
                  h('span', { className: 'cos-row-title' }, row.title),
                  h('span', { className: 'cos-row-sub' }, `${row.identifier} · ${row.projectKey}${row.reason ? ` · ${row.reason}` : ''}`)),
                h('span', { className: 'cos-row-act' }, h(IconRightUpOutlineRegular, { size: 12 }))))),
            renderGroup('run', tr('running'), running, row =>
              h('li', { key: `${row.taskId}:${row.sessionId}` },
                h('button', {
                  type: 'button',
                  className: 'cos-row',
                  onClick: () => jumpSession(row.sessionId),
                },
                h('span', { className: 'cos-row-ico' }, h(StateDot, { state: 'ongoing', size: 7 })),
                h('span', { className: 'cos-row-main' },
                  h('span', { className: 'cos-row-title' }, row.title),
                  h('span', { className: 'cos-row-sub' }, `${row.identifier} · ${row.projectKey}${row.dispatchedBy ? ` · ${tr('coordTag')}` : ''}`)),
                h('span', { className: 'cos-row-act' }, h(IconRightUpOutlineRegular, { size: 12 }))))),
            renderGroup('idle', tr('idleStarted'), idleTasks, row =>
              h('li', { key: row.taskId },
                h('button', {
                  type: 'button',
                  className: 'cos-row is-muted',
                  onClick: () => { dismissOverlay?.(); openBoard() },
                },
                h('span', { className: 'cos-row-ico' }, h(IconWarningTriangleOutlineRegular, { size: 13 })),
                h('span', { className: 'cos-row-main' },
                  h('span', { className: 'cos-row-title' }, row.title),
                  h('span', { className: 'cos-row-sub' }, `${row.identifier} · ${row.stage}`)),
                h(Tag, { tone: 'neutral' }, tr('idleTag'))))),
            renderGroup('ready', tr('readyRetro'), [
              ...ready.map(r => ({ kind: 'ready', key: `r:${r.taskId}:${r.sessionId}`, data: r })),
              ...retroQueue.map(q => ({ kind: 'retro', key: `q:${q.id}`, data: q })),
            ], entry => entry.kind === 'ready'
              ? h('li', { key: entry.key },
                h('button', {
                  type: 'button',
                  className: 'cos-row',
                  onClick: () => jumpSession(entry.data.sessionId),
                },
                h('span', { className: 'cos-row-ico' }, h(StateDot, { state: 'done', size: 7 })),
                h('span', { className: 'cos-row-main' },
                  h('span', { className: 'cos-row-title' }, entry.data.title),
                  h('span', { className: 'cos-row-sub' }, `${entry.data.identifier} · ${entry.data.projectKey}`)),
                h('span', { className: 'cos-row-act' }, h(IconRightUpOutlineRegular, { size: 12 }))))
              : h('li', { key: entry.key, className: 'cos-row-wrap' },
                h('div', { className: 'cos-row' },
                  h('span', { className: 'cos-row-ico' }, h(IconSparkleRegular, { size: 13 })),
                  h('span', { className: 'cos-row-main' },
                    h('span', { className: 'cos-row-title' }, entry.data.identifier || entry.data.title || tr('retroTag')),
                    h('span', { className: 'cos-row-sub' }, entry.data.summary)),
                  h('button', {
                    type: 'button',
                    className: 'cos-mini-btn',
                    disabled: state.busy,
                    onClick: () => void triggerRetro(desk.id, entry.data),
                  }, tr('retroRun'))))),
            renderGroup('routines', tr('routinesWiki'), [
              ...dueRoutines.map(r => ({ kind: 'routine', key: `rt:${r.routineId}`, data: r })),
              { kind: 'wiki', key: 'wiki-index', data: wiki },
            ], entry => entry.kind === 'routine'
              ? h('li', { key: entry.key },
                h('button', {
                  type: 'button',
                  className: 'cos-row',
                  onClick: () => { dismissOverlay?.(); openBoard() },
                },
                h('span', { className: 'cos-row-ico' }, h(StateDot, { state: 'warning', size: 7 })),
                h('span', { className: 'cos-row-main' },
                  h('span', { className: 'cos-row-title' }, entry.data.title),
                  h('span', { className: 'cos-row-sub' }, entry.data.routineId))))
              : h('li', { key: entry.key },
                h('button', {
                  type: 'button',
                  className: 'cos-row',
                  onClick: () => { dismissOverlay?.(); openDeskPanel(desk.id) },
                },
                h('span', { className: 'cos-row-ico' }, h(IconCompass, { size: 13 })),
                h('span', { className: 'cos-row-main' },
                  h('span', { className: 'cos-row-title' }, tr('wikiOpen')),
                  h('span', { className: 'cos-row-sub' }, `${(entry.data.pages ?? []).length} pages · rev ${entry.data.rev || '-'}`)),
                h('span', { className: 'cos-row-act' }, h(IconRightUpOutlineRegular, { size: 12 }))))),
            settledDispatched.length > 0 ? h('div', { className: 'cos-gr' },
              h('button', {
                type: 'button',
                className: 'cos-fold-hd',
                onClick: () => setShowSettled(v => !v),
              },
              h(IconChevronDownOutlineRegular, { size: 12 }),
              h('span', null, `${tr('settledGroup')} (${settledDispatched.length})`)),
              showSettled ? h('ul', { className: 'cos-ls' }, settledDispatched.slice(0, 12).map(row =>
                h('li', { key: `${row.taskId}:${row.sessionId}` },
                  h('button', {
                    type: 'button',
                    className: 'cos-row is-muted',
                    onClick: () => jumpSession(row.sessionId),
                  },
                  h('span', { className: 'cos-row-ico' }, h(StateDot, { state: 'idle', size: 6 })),
                  h('span', { className: 'cos-row-main' },
                    h('span', { className: 'cos-row-title' }, row.title),
                    h('span', { className: 'cos-row-sub' }, `${row.identifier} · ${row.stage}`)))))) : null) : null)
        }

        function CosToolRow({ toolName, phase, block, t: stT }) {
          const tr = stT ?? t
          const parsed = parseToolResult(block)
          const label = toolName === 'cos_dispatch'
            ? tf(tr, 'toolDispatch', { id: parsed?.identifier ?? parsed?.taskId ?? 'task' })
            : toolName === 'cos_overview'
              ? tr('toolOverview')
              : toolName === 'cos_steer'
                ? tf(tr, 'toolSteer', { id: parsed?.identifier ?? parsed?.sessionId ?? 'worker' })
                : toolName === 'cos_shift'
                  ? tr('toolShift')
                  : toolName === 'cos_wiki'
                    ? tr('toolWiki')
                    : tr('toolMemorial')
          const targetSid = parsed?.sessionId ?? ''
          return h('div', { className: 'cos-tool-row' },
            h(IconCompass, { size: 14 }),
            h('span', { className: 'cos-tool-lbl' }, label),
            parsed?.deskId ? h(Tag, { tone: 'neutral' }, parsed.deskId) : null,
            parsed?.cwd ? h('span', { className: 'cos-tool-meta' }, parsed.cwd) : null,
            phase === 'settled' && targetSid ? h('button', {
              type: 'button',
              className: 'cos-mini-btn',
              onClick: () => openSession(targetSid),
            }, tr('openWorker')) : null)
        }

        function DeskEditorModal({ mode, desk, state, onClose, onSaved }) {
          const isEdit = mode === 'edit' && Boolean(desk)
          const [name, setName] = React.useState(isEdit ? desk.name : '')
          const [color, setColor] = React.useState(isEdit ? desk.color : DESK_COLORS[state.desks.length % DESK_COLORS.length])
          const [scope, setScope] = React.useState(isEdit ? desk.scope : 'standalone')
          const [scopeOpen, setScopeOpen] = React.useState(false)
          const [projectIds, setProjectIds] = React.useState(isEdit ? [...(desk.projectIds ?? [])] : [])
          const [autoCreateProject, setAutoCreateProject] = React.useState(!isEdit)
          const [cwd, setCwd] = React.useState(isEdit ? (desk.cwd ?? '') : '')
          const [focusPrompt, setFocusPrompt] = React.useState(isEdit ? (desk.focusPrompt ?? '') : '')
          const [skillsRaw, setSkillsRaw] = React.useState(isEdit ? (desk.skillsHint ?? []).join(', ') : '')
          const [confirmDel, setConfirmDel] = React.useState(false)
          const [busy, setBusy] = React.useState(false)
          const [errMsg, setErrMsg] = React.useState('')

          const toggleProj = pid => {
            setProjectIds(prev => (prev.includes(pid) ? prev.filter(x => x !== pid) : [...prev, pid]))
          }

          const submit = async e => {
            e?.preventDefault?.()
            if (!name.trim() || busy) return
            setBusy(true)
            setErrMsg('')
            try {
              const skillsHint = skillsRaw.split(',').map(s => s.trim()).filter(Boolean)
              const hasTransfer = scope === 'projects' && projectIds.some(pid => {
                const claim = state.projectClaimMap?.[pid]
                return claim && (!isEdit || claim.deskId !== desk.id)
              })
              const body = {
                action: isEdit ? 'update' : 'create',
                ...(isEdit ? { deskId: desk.id } : {}),
                name: name.trim(),
                color,
                scope,
                projectIds: scope === 'projects' ? projectIds : [],
                transferOwnership: hasTransfer,
                ...(!isEdit && scope === 'standalone' ? { autoCreateProject } : {}),
                cwd: cwd.trim() || null,
                focusPrompt: focusPrompt.trim(),
                skillsHint,
              }
              const res = await fetchJson('/chief-of-staff/desks', { method: 'POST', body })
              await refresh()
              toastOk(isEdit ? t('toastSaved') : tf(t, 'toastCreated', { name: res.desk?.name || name.trim() }))
              onSaved(res.desk?.id ?? desk?.id ?? null)
              onClose()
            } catch (err) {
              setErrMsg(err?.message ?? String(err))
            } finally {
              setBusy(false)
            }
          }

          const removeDesk = async () => {
            if (!isEdit || busy) return
            if (!confirmDel) {
              setConfirmDel(true)
              return
            }
            setBusy(true)
            try {
              await fetchJson('/chief-of-staff/desks', { method: 'POST', body: { action: 'delete', deskId: desk.id } })
              await refresh()
              toastOk(t('toastDeleted'))
              onSaved(null)
              onClose()
            } catch (err) {
              setErrMsg(err?.message ?? String(err))
            } finally {
              setBusy(false)
            }
          }

          return h(Modal, {
            open: true,
            onClose: () => { if (!busy) onClose() },
            title: isEdit ? `${t('editDesk')} · ${desk.name}` : t('newDesk'),
            closeLabel: t('cancel'),
            className: 'cos-modal',
            footer: h('div', { className: 'cos-modal-ft' },
              isEdit && state.desks.length > 1
                ? h(Button, {
                  size: 'sm',
                  variant: confirmDel ? 'danger' : 'ghost',
                  disabled: busy,
                  onClick: () => void removeDesk(),
                }, h(IconTrashOutlineRegular, { size: 13 }), confirmDel ? t('confirmDelete') : t('deleteDesk'))
                : h('span', null),
              h('div', { className: 'cos-modal-ft-r' },
                h(Button, { size: 'sm', variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
                h(Button, { size: 'sm', variant: 'primary', disabled: busy || !name.trim(), onClick: () => void submit() }, isEdit ? t('save') : t('create')))),
          },
          h('form', { className: 'cos-form', onSubmit: submit },
            errMsg ? h('div', { className: 'cos-err', role: 'alert' }, errMsg) : null,
            h('div', { className: 'cos-field' },
              h('label', { className: 'cos-label', htmlFor: 'cos-ed-name' }, t('deskNameLbl')),
              h(Input, { id: 'cos-ed-name', value: name, placeholder: t('deskNamePh'), 'data-modal-autofocus': true, onChange: e => setName(e.target.value) })),
            h('div', { className: 'cos-form-row' },
              h('div', { className: 'cos-field', style: { flex: 1 } },
                h('span', { className: 'cos-label' }, t('deskScopeLbl')),
                h(Menu, {
                  open: scopeOpen,
                  onClose: () => setScopeOpen(false),
                  portal: true,
                  dense: true,
                  selectedId: scope,
                  anchor: h('button', {
                    type: 'button',
                    className: 'cos-sel-btn',
                    onClick: () => setScopeOpen(v => !v),
                  }, h('span', null, t(`scope_${scope}`)), h(IconChevronDownOutlineRegular, { size: 12 })),
                  items: ['standalone', 'projects', 'all'].map(sc => ({ id: sc, label: t(`scope_${sc}`) })),
                  onSelect: id => { setScopeOpen(false); setScope(id) },
                })),
              h('div', { className: 'cos-field' },
                h('span', { className: 'cos-label' }, t('deskColorLbl')),
                h('div', { className: 'cos-swatches' }, DESK_COLORS.map(c =>
                  h('button', {
                    key: c,
                    type: 'button',
                    className: 'cos-swatch',
                    style: { background: c },
                    'aria-pressed': color === c,
                    'aria-label': c,
                    onClick: () => setColor(c),
                  }))))),
            scope === 'projects' && state.allBoardProjects.length > 0 ? h('div', { className: 'cos-field' },
              h('span', { className: 'cos-label' }, t('projectsLbl')),
              h('div', { className: 'cos-proj-list' }, state.allBoardProjects.map(p => {
                const claim = state.projectClaimMap?.[p.id]
                const otherClaim = claim && (!isEdit || claim.deskId !== desk.id) ? claim : null
                const lbl = `${p.key} · ${p.name}${otherClaim ? ` ${tf(t, 'claimedBy', { name: otherClaim.deskName })}` : ''}`
                return h(Checkbox, {
                  key: p.id,
                  checked: projectIds.includes(p.id),
                  onChange: () => toggleProj(p.id),
                  label: lbl,
                })
              }))) : null,
            !isEdit && scope === 'standalone' ? h(Checkbox, {
              checked: autoCreateProject,
              onChange: setAutoCreateProject,
              label: t('autoCreateProj'),
            }) : null,
            h('div', { className: 'cos-field' },
              h('label', { className: 'cos-label', htmlFor: 'cos-ed-cwd' }, t('deskCwdLbl')),
              h(Input, { id: 'cos-ed-cwd', value: cwd, placeholder: t('deskCwdPh'), onChange: e => setCwd(e.target.value) })),
            h('div', { className: 'cos-field' },
              h('label', { className: 'cos-label', htmlFor: 'cos-ed-focus' }, t('focusPromptLbl')),
              h('textarea', {
                id: 'cos-ed-focus',
                className: 'cos-textarea',
                rows: 4,
                value: focusPrompt,
                placeholder: t('focusPromptPh'),
                onChange: e => setFocusPrompt(e.target.value),
              })),
            h('div', { className: 'cos-field' },
              h('label', { className: 'cos-label', htmlFor: 'cos-ed-skills' }, t('skillsHintLbl')),
              h(Input, { id: 'cos-ed-skills', value: skillsRaw, placeholder: t('skillsHintPh'), onChange: e => setSkillsRaw(e.target.value) }))))
        }

        function DeskMainPage() {
          const state = useStore()
          const view = findViewById(state, state.selectedDeskId)
          const activeDeskId = view?.desk?.id ?? state.defaultDeskId
          const [wikiContent, setWikiContent] = React.useState('')
          const [wikiLintPreview, setWikiLintPreview] = React.useState('')
          const [policyMenuOpen, setPolicyMenuOpen] = React.useState(false)
          const [depthMenuOpen, setDepthMenuOpen] = React.useState(false)
          const [modalMode, setModalMode] = React.useState(null)
          const [saving, setSaving] = React.useState(false)

          React.useEffect(() => {
            const leave = enterActivePanel()
            void refresh()
            return leave
          }, [])

          React.useEffect(() => {
            if (state.pendingOpenModal) {
              setModalMode(state.pendingOpenModal)
              setSnap({ pendingOpenModal: null })
            }
          }, [state.pendingOpenModal])

          React.useEffect(() => {
            if (!activeDeskId) return
            setWikiLintPreview('')
            void fetchJson('/chief-of-staff/wiki', { method: 'POST', body: { deskId: activeDeskId, action: 'index' } })
              .then(d => setWikiContent(d.content || ''))
              .catch(() => {})
          }, [activeDeskId, view?.wiki?.rev])

          const updateSettings = async patch => {
            if (!activeDeskId) return
            setSaving(true)
            try {
              await fetchJson('/chief-of-staff/settings', { method: 'POST', body: { deskId: activeDeskId, ...patch } })
              await refresh()
              toastOk(t('toastSaved'))
            } catch (err) {
              toastErr(err)
            } finally {
              setSaving(false)
            }
          }

          const previewLint = async () => {
            if (!activeDeskId) return
            setSaving(true)
            try {
              const res = await fetchJson('/chief-of-staff/wiki', { method: 'POST', body: { deskId: activeDeskId, action: 'lint_preview' } })
              setWikiLintPreview(res.numberedIndex || '')
            } catch (err) {
              toastErr(err)
            } finally {
              setSaving(false)
            }
          }

          const registerSchedule = async action => {
            if (!activeDeskId) return
            setSaving(true)
            try {
              await fetchJson('/chief-of-staff/schedule', { method: 'POST', body: { deskId: activeDeskId, action } })
              toastOk(t('toastSchedOk'))
            } catch (err) {
              toastErr(err)
            } finally {
              setSaving(false)
            }
          }

          if (!view) {
            return h('main', { className: 'cos-page', 'data-cos-desk': '' },
              h('p', { className: 'cos-muted' }, t('deskSubtitle')))
          }

          const { desk, buckets, retroQueue, wiki } = view
          const boundProjects = state.allBoardProjects.filter(p =>
            (desk.scope === 'projects' && desk.projectIds.includes(p.id))
            || (desk.scope === 'standalone' && desk.defaultProjectId === p.id),
          )

          return h('main', { className: 'cos-page', 'data-cos-desk': desk.id },
            h('nav', { className: 'cos-desk-bar', 'data-cos-desk-bar': '', 'aria-label': t('panel') },
              h('div', { className: 'cos-desk-tabs' }, state.desks.map(v => {
                const isSel = v.desk.id === desk.id
                return h('button', {
                  key: v.desk.id,
                  type: 'button',
                  className: `cos-desk-tab${isSel ? ' is-active' : ''}${v.desk.paused ? ' is-paused' : ''}`,
                  'data-desk-tab': v.desk.id,
                  onClick: () => setSnap({ selectedDeskId: v.desk.id }),
                },
                colorDot(v.desk.color),
                h('span', null, v.desk.name),
                v.desk.paused
                  ? h('span', { className: 'cos-tab-muted' }, t('pausedBadge'))
                  : (v.ownerAlertCount > 0 ? h('span', { className: 'cos-tab-cnt' }, `${v.ownerAlertCount}!`) : null))
              })),
              h(Button, {
                size: 'sm',
                variant: 'outline',
                'data-cos-create-btn': '',
                onClick: () => setModalMode('create'),
              }, h(IconPlusOutlineRegular, { size: 13 }), t('newDesk'))),
            h('header', { className: 'cos-page-hd' },
              h('div', { className: 'cos-page-id' },
                h('div', { className: 'cos-page-title-row' },
                  colorDot(desk.color, 'cos-dot-lg'),
                  h('h1', { className: 'cos-page-title' }, desk.name),
                  h(Tag, { tone: 'neutral' }, t(`scope_${desk.scope}`)),
                  desk.paused
                    ? h(Tag, { tone: 'warning' }, t('pausedBadge'))
                    : (desk.activeSessionId ? h(Tag, { tone: 'success' }, t('activeBadge')) : null)),
                h('p', { className: 'cos-page-sub' }, desk.focusPrompt ? desk.focusPrompt.slice(0, 140) : t('deskSubtitle'))),
              h('div', { className: 'cos-page-acts' },
                h(Button, {
                  size: 'sm', variant: 'primary', disabled: state.busy,
                  onClick: () => void openDeskChat(desk.id),
                }, desk.activeSessionId ? t('openChat') : t('startFirst')),
                h(Button, {
                  size: 'sm', variant: 'secondary', disabled: state.busy,
                  onClick: () => void triggerShift(desk.id),
                }, t('shiftBtn')),
                h(Button, {
                  size: 'sm', variant: 'outline', disabled: state.busy,
                  onClick: () => void togglePauseDesk(desk),
                }, desk.paused ? t('resumeDesk') : t('pauseDesk')),
                h(Button, {
                  size: 'sm', variant: 'outline', disabled: state.busy,
                  onClick: () => setModalMode('edit'),
                }, h(IconEditOutlineRegular, { size: 13 }), t('editDesk')),
                h(Button, {
                  size: 'sm', variant: 'ghost',
                  onClick: () => openBoard(),
                }, t('openBoard')))),
            h('section', { className: 'cos-grid' },
              h('div', { className: 'cos-card' },
                h('h2', { className: 'cos-card-h' }, `${t('needsMe')} (${buckets.needsAttention.length})`),
                buckets.needsAttention.length === 0
                  ? h('p', { className: 'cos-muted' }, t('allQuiet'))
                  : h('ul', { className: 'cos-ls' }, buckets.needsAttention.map(row =>
                    h('li', { key: `${row.taskId}:${row.sessionId}` },
                      h('button', { type: 'button', className: 'cos-row is-warn', onClick: () => openSession(row.sessionId) },
                        h('span', { className: 'cos-row-ico' }, h(StateDot, { state: 'warning', size: 7 })),
                        h('span', { className: 'cos-row-main' },
                          h('span', { className: 'cos-row-title' }, `${row.identifier} · ${row.title}`),
                          h('span', { className: 'cos-row-sub' }, `${row.projectKey} · ${row.reason ?? 'attention'}`))))))),
              h('div', { className: 'cos-card' },
                h('h2', { className: 'cos-card-h' }, `${t('running')} (${buckets.running.length}) · ${t('idleStarted')} (${buckets.idleTasks.length})`),
                (buckets.running.length === 0 && buckets.idleTasks.length === 0)
                  ? h('p', { className: 'cos-muted' }, t('emptyRadar'))
                  : h('ul', { className: 'cos-ls' }, [
                    ...buckets.running.map(row =>
                      h('li', { key: `r:${row.taskId}:${row.sessionId}` },
                        h('button', { type: 'button', className: 'cos-row', onClick: () => openSession(row.sessionId) },
                          h('span', { className: 'cos-row-ico' }, h(StateDot, { state: 'ongoing', size: 7 })),
                          h('span', { className: 'cos-row-main' },
                            h('span', { className: 'cos-row-title' }, `${row.identifier} · ${row.title}`),
                            h('span', { className: 'cos-row-sub' }, row.projectKey))))),
                    ...buckets.idleTasks.map(row =>
                      h('li', { key: `i:${row.taskId}` },
                        h('button', { type: 'button', className: 'cos-row is-muted', onClick: () => openBoard() },
                          h('span', { className: 'cos-row-ico' }, h(IconWarningTriangleOutlineRegular, { size: 13 })),
                          h('span', { className: 'cos-row-main' },
                            h('span', { className: 'cos-row-title' }, `${row.identifier} · ${row.title}`),
                            h('span', { className: 'cos-row-sub' }, `${row.stage} · ${t('idleTag')}`))))),
                  ])),
              h('div', { className: 'cos-card' },
                h('h2', { className: 'cos-card-h' }, `${t('readyRetro')} (${buckets.ready.length + retroQueue.length})`),
                (buckets.ready.length === 0 && retroQueue.length === 0)
                  ? h('p', { className: 'cos-muted' }, t('allQuiet'))
                  : h('ul', { className: 'cos-ls' }, [
                    ...buckets.ready.map(row =>
                      h('li', { key: `rd:${row.taskId}:${row.sessionId}` },
                        h('button', { type: 'button', className: 'cos-row', onClick: () => openSession(row.sessionId) },
                          h('span', { className: 'cos-row-ico' }, h(StateDot, { state: 'done', size: 7 })),
                          h('span', { className: 'cos-row-main' },
                            h('span', { className: 'cos-row-title' }, `${row.identifier} · ${row.title}`),
                            h('span', { className: 'cos-row-sub' }, row.projectKey))))),
                    ...retroQueue.map(q =>
                      h('li', { key: `rq:${q.id}` },
                        h('div', { className: 'cos-row' },
                          h('span', { className: 'cos-row-ico' }, h(IconSparkleRegular, { size: 13 })),
                          h('span', { className: 'cos-row-main' },
                            h('span', { className: 'cos-row-title' }, q.identifier || t('retroTag')),
                            h('span', { className: 'cos-row-sub' }, q.summary)),
                          h('button', { type: 'button', className: 'cos-mini-btn', disabled: state.busy, onClick: () => void triggerRetro(desk.id, q) }, t('retroRun'))))),
                  ])),
              h('div', { className: 'cos-card' },
                h('div', { className: 'cos-card-top' },
                  h('h2', { className: 'cos-card-h' }, t('wikiPath')),
                  h('button', { type: 'button', className: 'cos-mini-btn', disabled: saving, onClick: () => void previewLint() }, t('wikiLint'))),
                h('p', { className: 'cos-muted cos-mono' }, `${wiki.root || 'wiki/'} · rev ${wiki.rev || '-'} · ${(wiki.pages ?? []).length} pages`),
                h('pre', { className: 'cos-pre' }, wikiLintPreview || wikiContent || wiki.preview || '')),
              h('div', { className: 'cos-card' },
                h('div', { className: 'cos-card-top' },
                  h('h2', { className: 'cos-card-h' }, t('focusTitle')),
                  h('button', { type: 'button', className: 'cos-mini-btn', onClick: () => setModalMode('edit') }, t('editDesk'))),
                boundProjects.length > 0 ? h('div', { className: 'cos-tags' }, boundProjects.map(p =>
                  h(Tag, { key: p.id, tone: 'neutral' }, `${p.key} · ${p.name}`))) : null,
                desk.skillsHint?.length > 0 ? h('div', { className: 'cos-tags' }, desk.skillsHint.map(s =>
                  h(Tag, { key: s, tone: 'neutral' }, s))) : null,
                h('p', { className: 'cos-focus-body' }, desk.focusPrompt || t('noFocusSet'))),
              h('div', { className: 'cos-card' },
                h('h2', { className: 'cos-card-h' }, t('guardrailsTitle')),
                h('div', { className: 'cos-field' },
                  h('span', { className: 'cos-label' }, t('policyLabel')),
                  h(Menu, {
                    open: policyMenuOpen,
                    onClose: () => setPolicyMenuOpen(false),
                    portal: true,
                    dense: true,
                    selectedId: desk.autoWakePolicy,
                    anchor: h('button', {
                      type: 'button',
                      className: 'cos-sel-btn',
                      disabled: saving,
                      onClick: () => setPolicyMenuOpen(v => !v),
                    }, h('span', null, t(`policy_${desk.autoWakePolicy}`)), h(IconChevronDownOutlineRegular, { size: 12 })),
                    items: ['passive_plus_urgent', 'passive_only', 'active_relay'].map(p => ({ id: p, label: t(`policy_${p}`) })),
                    onSelect: id => {
                      setPolicyMenuOpen(false)
                      if (id !== desk.autoWakePolicy) void updateSettings({ autoWakePolicy: id })
                    },
                  })),
                h('div', { className: 'cos-form-row' },
                  h('div', { className: 'cos-field', style: { flex: 1 } },
                    h('span', { className: 'cos-label' }, t('depthLabel')),
                    h(Menu, {
                      open: depthMenuOpen,
                      onClose: () => setDepthMenuOpen(false),
                      portal: true,
                      dense: true,
                      selectedId: String(desk.maxDispatchDepth),
                      anchor: h('button', {
                        type: 'button',
                        className: 'cos-sel-btn',
                        disabled: saving,
                        onClick: () => setDepthMenuOpen(v => !v),
                      }, h('span', null, String(desk.maxDispatchDepth)), h(IconChevronDownOutlineRegular, { size: 12 })),
                      items: [1, 2, 3, 4].map(n => ({ id: String(n), label: String(n) })),
                      onSelect: id => {
                        setDepthMenuOpen(false)
                        const nextDepth = Number(id)
                        if (nextDepth !== desk.maxDispatchDepth) void updateSettings({ maxDispatchDepth: nextDepth })
                      },
                    })),
                  h('div', { className: 'cos-field', style: { flex: 1 } },
                    h('span', { className: 'cos-label' }, t('nightlyCronLbl')),
                    h('span', { className: 'cos-cron-pill cos-mono' }, desk.nightlyTidyUp?.cron || '0 3 * * 0'))),
                h('div', { className: 'cos-sched-row' },
                  h('button', { type: 'button', className: 'cos-sel-btn', disabled: saving, onClick: () => void registerSchedule('register_wiki_lint') }, t('regLintSched')),
                  h('button', { type: 'button', className: 'cos-sel-btn', disabled: saving, onClick: () => void registerSchedule('register_patrol') }, t('regPatrolSched')))),
              desk.historySessionIds.length > 0 ? h('div', { className: 'cos-card' },
                h('h2', { className: 'cos-card-h' }, `${t('historyTitle')} (${desk.historySessionIds.length})`),
                h('ul', { className: 'cos-ls' }, desk.historySessionIds.slice(0, 8).map(sid =>
                  h('li', { key: sid },
                    h('button', { type: 'button', className: 'cos-row is-muted', onClick: () => openSession(sid) },
                      h('span', { className: 'cos-row-ico' }, h(IconShift, { size: 12 })),
                      h('span', { className: 'cos-row-main' }, h('span', { className: 'cos-row-title cos-mono' }, sid))))))) : null),
            modalMode ? h(DeskEditorModal, {
              mode: modalMode,
              desk: modalMode === 'edit' ? desk : null,
              state,
              onClose: () => setModalMode(null),
              onSaved: nextId => { if (nextId) setSnap({ selectedDeskId: nextId }) },
            }) : null)
        }

        const regSlot = (slotName, opts, comp) => ctx.slots.inject(slotName, () => ctx.slots.register({ name: slotName, ...opts }, comp))

        regSlot('sidebar.panellist', { id: PANEL_ID, order: 34, locale: NS, label: () => t('panel') }, ({ size }) => h(IconCompass, { size: size ?? 16 }))
        regSlot('sidebar.panellist.trailing', { id: PANEL_ID, locale: NS }, SidebarBadge)
        regSlot('main', { key: PANEL_ID, locale: NS }, DeskMainPage)
        ctx.slots.inject('conversation.session.panel.section', function* () {
          yield ctx.slots.register({ name: 'conversation.session.panel.section', id: PANEL_ID, order: 138, locale: NS, label: () => t('radarTitle') }, RadarPanelSection)
          yield ctx.slots.register({ name: 'conversation.session.panel.section.actions', key: PANEL_ID, locale: NS }, RadarPanelActions)
        })
        regSlot('conversation.session.header.actions', { id: PANEL_ID, order: 15, locale: NS }, HeaderActions)
        regSlot('conversation.input.dock', { id: PANEL_ID, order: 10, locale: NS }, ComposerDock)
        for (const toolKey of ['cos_dispatch', 'cos_overview', 'cos_steer', 'cos_shift', 'cos_wiki', 'cos_memorial']) {
          regSlot('tool.call.toolview', { key: toolKey, locale: NS, priority: -10 }, CosToolRow)
        }

        ctx.inject(['commandUi'], scope => {
          const makeCmdSpec = () => ({
            icon: IconCompass,
            description: () => t('takeOverDesc'),
            available: () => true,
            async options(session) {
              const sid = session?.sessionId ?? ''
              await refresh()
              const activeView = findViewBySession(snap, sid)
              const opts = []
              if (activeView) {
                opts.push({ id: `shift:${activeView.desk.id}`, label: tf(t, 'shiftCmd', { name: activeView.desk.name }), detail: t('shiftCmdDesc') })
                if (activeView.unconsumedInbox.length > 0) {
                  opts.push({ id: `sync:${activeView.desk.id}`, label: tf(t, 'syncCmd', { name: activeView.desk.name }), detail: t('syncCmdDesc') })
                }
              }
              for (const v of snap.desks) {
                if (activeView && v.desk.id === activeView.desk.id) continue
                if (v.desk.activeSessionId) {
                  opts.push({ id: `open:${v.desk.id}`, label: tf(t, 'openCosCmd', { name: v.desk.name }), detail: t('openCosCmdDesc') })
                }
                if (sid) {
                  opts.push({ id: `takeover:${v.desk.id}`, label: tf(t, 'takeOverDesk', { name: v.desk.name }), detail: t('takeOverDesc') })
                }
              }
              opts.push({ id: 'desk', label: t('openDesk'), detail: t('deskSubtitle') })
              return opts
            },
            async onSelect(opt, session) {
              const sid = session?.sessionId ?? ''
              const id = String(opt?.id ?? '')
              if (id.startsWith('takeover:') && sid) {
                const deskId = id.slice(9)
                const res = await activateSession({ deskId, sessionId: sid, open: false })
                if (res?.ok) toastOk(tf(t, 'toastTaken', { name: res.desk?.name || deskId }))
              } else if (id.startsWith('open:')) {
                await openDeskChat(id.slice(5))
              } else if (id.startsWith('shift:')) {
                await triggerShift(id.slice(6))
              } else if (id.startsWith('sync:')) {
                await syncInbox(id.slice(5), { dismiss: false })
              } else if (id === 'desk') {
                openDeskPanel()
              }
            },
          })
          const off1 = scope.commandUi.register({ name: 'chief-of-staff', ...makeCmdSpec() })
          const off2 = scope.commandUi.register({ name: 'cos', ...makeCmdSpec() })
          scope.effect(() => () => { off1?.(); off2?.() })
        })

        ctx.effect(() => () => {
          disposed = true
          stopPolling()
          if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
            document.removeEventListener('visibilitychange', onWakeRefresh)
          }
          if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
            window.removeEventListener('focus', onWakeRefresh)
          }
          listeners.clear()
          if (typeof window !== 'undefined' && window.__DSH_COS__ === bus) {
            delete window.__DSH_COS__
          }
          offLocale?.()
        })
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': {
        text: () => `
.cos-sb-bd{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:999px;background:var(--dsw-alias-state-warn-primary);color:#fff;font-size:10px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums}
.cos-dot{display:inline-block;width:8px;height:8px;border-radius:999px;flex:none}
.cos-dot-lg{display:inline-block;width:11px;height:11px;border-radius:999px;flex:none}
.cos-hd-acts{display:inline-flex;align-items:center;gap:6px;flex:none}
.cos-hd-pill,.cos-hd-btn{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 9px;border:0;border-radius:var(--dsw-radius-sm,6px);box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l4,var(--dsw-alias-border-l3));background:none;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;cursor:pointer;flex:none}
.cos-hd-name{max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500;color:var(--dsw-alias-label-primary)}
.cos-hd-paused{font-size:10.5px;color:var(--dsw-alias-label-tertiary)}
.cos-hd-pill[data-tone=warn]{color:var(--dsw-alias-state-warn-primary);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-state-warn-primary) 55%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,transparent)}
.cos-hd-pill[data-tone=ongoing]{color:var(--dsw-alias-brand-primary);box-shadow:inset 0 0 0 .5px color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,transparent);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,transparent)}
@media (hover:hover){.cos-hd-pill:hover,.cos-hd-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.cos-hd-cnt{font-variant-numeric:tabular-nums;font-weight:600}
.cos-dock{box-sizing:border-box;flex:none;margin:0 auto 6px;width:calc(100% - 2 * var(--dsh-composer-side-clearance,16px) - 4 * var(--dsh-composer-dock-inset,8px));max-width:calc(var(--dsh-composer-card-max-width,760px) - 4 * var(--dsh-composer-dock-inset,8px))}
.cos-dock-bar{display:flex;align-items:center;gap:8px;padding:6px 10px;border-radius:var(--dsw-radius-sm,8px);border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-1);font-size:12px;color:var(--dsw-alias-label-primary)}
.cos-dock[data-urgent] .cos-dock-bar{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 55%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 7%,var(--dsw-alias-bg-layer-1))}
.cos-dock-txt{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cos-dock-act{border:0;border-radius:5px;padding:3px 8px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);font-size:11.5px;font-weight:500;cursor:pointer}
.cos-dock-x{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:0;border-radius:5px;background:none;color:var(--dsw-alias-label-tertiary);cursor:pointer}
.cos-sp-tag{font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.cos-sp-tag.is-warn{color:var(--dsw-alias-state-warn-primary);font-weight:500}
.cos-radar{display:flex;flex-direction:column;gap:10px;padding:2px 0}
.cos-radar-id{display:flex;align-items:center;gap:6px;padding:2px 4px 4px;border-bottom:.5px solid var(--dsw-alias-border-l3)}
.cos-radar-name{font-size:12px;font-weight:600;color:var(--dsw-alias-label-primary);flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cos-gr{display:flex;flex-direction:column;gap:3px}
.cos-sh{display:flex;align-items:center;justify-content:space-between;padding:0 4px;font-size:11px;font-weight:500;color:var(--dsw-alias-label-tertiary)}
.cos-sh-c{font-variant-numeric:tabular-nums}
.cos-ls{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px}
.cos-row{display:flex;align-items:center;gap:8px;width:100%;padding:6px 6px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-primary);text-align:left;cursor:pointer;font:inherit;box-sizing:border-box}
@media (hover:hover){button.cos-row:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.cos-row.is-warn{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 7%,transparent)}
.cos-row.is-muted{color:var(--dsw-alias-label-secondary)}
.cos-row-ico{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;flex:none}
.cos-row-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.cos-row-title{font-size:12.5px;line-height:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cos-row-sub{font-size:11px;line-height:15px;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.cos-row-act{display:inline-flex;align-items:center;color:var(--dsw-alias-label-tertiary);flex:none}
.cos-more,.cos-fold-hd{display:inline-flex;align-items:center;gap:4px;padding:3px 6px;border:0;border-radius:5px;background:none;color:var(--dsw-alias-label-tertiary);font-size:11px;cursor:pointer;text-align:left}
.cos-mini-btn{border:0;border-radius:5px;padding:3px 8px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary);font-size:11px;font-weight:500;cursor:pointer;flex:none}
.cos-empty,.cos-muted{font-size:12px;color:var(--dsw-alias-label-tertiary);margin:0;padding:4px}
.cos-tool-row{display:inline-flex;align-items:center;gap:8px;padding:6px 10px;border-radius:8px;border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-1);font-size:12px;color:var(--dsw-alias-label-primary)}
.cos-tool-lbl{font-weight:500}
.cos-tool-meta{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:var(--dsw-alias-label-tertiary)}
.cos-page{display:flex;flex-direction:column;gap:14px;padding:18px 24px;height:100%;overflow:auto;box-sizing:border-box;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.cos-desk-bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.cos-desk-tabs{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.cos-desk-tab{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 11px;border:0;border-radius:999px;box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:12.5px;cursor:pointer}
.cos-desk-tab.is-active{color:var(--dsw-alias-label-primary);font-weight:600;box-shadow:inset 0 0 0 1px var(--dsw-alias-brand-primary);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,var(--dsw-alias-bg-layer-1))}
.cos-desk-tab.is-paused{opacity:.75}
.cos-tab-cnt{font-size:11px;font-weight:600;color:var(--dsw-alias-state-warn-primary);font-variant-numeric:tabular-nums}
.cos-tab-muted{font-size:10.5px;color:var(--dsw-alias-label-tertiary)}
.cos-page-hd{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap;padding-bottom:14px;border-bottom:.5px solid var(--dsw-alias-border-l3)}
.cos-page-title-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.cos-page-title{margin:0;font-size:18px;font-weight:600}
.cos-page-sub{margin:4px 0 0;font-size:12.5px;color:var(--dsw-alias-label-secondary);max-width:680px}
.cos-page-acts{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.cos-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:14px}
.cos-card{display:flex;flex-direction:column;gap:8px;padding:14px;border-radius:10px;border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-1)}
.cos-card-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.cos-card-h{margin:0;font-size:13.5px;font-weight:600}
.cos-pre{margin:0;padding:10px;border-radius:6px;background:var(--dsw-alias-bg-base);border:.5px solid var(--dsw-alias-border-l3);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;line-height:1.45;max-height:220px;overflow:auto;white-space:pre-wrap;word-break:break-word}
.cos-mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
.cos-focus-body{margin:0;font-size:12.5px;line-height:1.55;color:var(--dsw-alias-label-secondary);white-space:pre-wrap}
.cos-tags{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.cos-field{display:flex;flex-direction:column;gap:4px}
.cos-form{display:flex;flex-direction:column;gap:12px}
.cos-form-row{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap}
.cos-label{font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.cos-sel-btn{display:inline-flex;align-items:center;justify-content:space-between;gap:8px;height:30px;padding:0 10px;border:0;border-radius:var(--dsw-radius-sm,6px);box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l4,var(--dsw-alias-border-l3));background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:12px;cursor:pointer;max-width:100%}
@media (hover:hover){.cos-sel-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.cos-cron-pill{display:inline-flex;align-items:center;height:30px;padding:0 10px;border-radius:6px;background:var(--dsw-alias-bg-base);border:.5px solid var(--dsw-alias-border-l3);font-size:12px;color:var(--dsw-alias-label-secondary)}
.cos-sched-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding-top:4px}
.cos-swatches{display:flex;align-items:center;gap:6px;height:30px}
.cos-swatch{width:18px;height:18px;border-radius:999px;border:2px solid transparent;cursor:pointer;padding:0}
.cos-swatch[aria-pressed=true]{border-color:var(--dsw-alias-label-primary);transform:scale(1.12)}
.cos-proj-list{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-radius:8px;border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-base);max-height:150px;overflow:auto}
.cos-textarea{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:var(--dsw-radius-sm,6px);border:.5px solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;line-height:1.5;resize:vertical}
.cos-modal-ft{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%}
.cos-modal-ft-r{display:flex;align-items:center;gap:8px}
.cos-err{padding:8px 10px;border-radius:6px;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent);color:var(--dsw-alias-state-warn-primary);font-size:12px}
        `,
      },
    },
  }),
})
