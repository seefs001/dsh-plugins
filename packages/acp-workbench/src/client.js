window.__ModuleLoader__.load({
  id: 'dsh-acp-workbench',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const {
      Button, DisclosureRow, JsonBlock, Menu, Modal, RiskConfirmation, Tooltip,
      IconChevronDownOutlineRegular, IconClockOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const NS = 'acp-workbench'

    const en = {
      "call.cancelled": "Cancelled", panel: "ACP Workbench", retryPage: "Retry loading this page", connectingFeed: "Connecting…", live: "Live",
      offline: "Reconnecting…", cliCommandGroup: "CLI · {name}", cliCommandStale: "Select this CLI command again from the / menu.",
      "state.starting": "Connecting", "state.idle": "Ready", "state.running": "Running", "state.waiting": "Needs your response", "state.canceling": "Stopping",
      "state.disconnected": "Disconnected", "state.error": "Error", "state.preparing": "Preparing", "state.completed": "Completed",
      "state.interrupted": "Interrupted", "state.failed": "Failed", loading: "Loading…", "call.in_progress": "Running", "call.completed": "Completed",
      "call.failed": "Failed", exitCode: "Exit {n}", lineNumber: "Line {n}", linesReturned: "{n} lines returned", pathsReturned: "{n} paths",
      hitsReturned: "{n} matches · {files} files", noHits: "No results", noExit: "Exit code not reported", noShellOutput: "No output reported",
      terminalSignal: "Signal {signal}", truncated: "… {n} characters in total", copy: "Copy", copied: "Copied", wrap: "Wrap lines", unwrap: "Do not wrap",
      code: "Code", expandLines: "Show {n} more lines", collapseLines: "Show less", expandLinesAria: "Show {n} hidden lines",
      collapseLinesAria: "Hide expanded lines", stopMaxTokens: "Reached the output length limit", stopMaxTurnRequests: "Reached the step limit for one turn",
      stopRefusal: "The agent declined to continue", stopCancelled: "Stopped before finishing", waitSec: "{s}s", waitMinSec: "{m}m {s}s",
      waitHourMin: "{h}h {m}m", bgTasks: "ACP background tasks", bgTaskKindCommand: "Command", bgTaskKindDaemon: "Daemon", bgTaskKindSubagent: "Subagent",
      bgTaskKindSchedule: "Schedule", bgTaskKindWorkflow: "Workflow", bgTaskKindMcp: "MCP tool", bgTaskKindTask: "Task", bgTaskStopping: "Stopping",
      bgTaskDetached: "Detached", bgTaskSubStep: "Step: {step}", tabApproval: "Approval", tabPlanReview: "Plan review", tabQuestion: "Answer",
      tabMixed: "Action needed",
    }
    const zh = {
      "call.cancelled": "已取消", panel: "ACP 工作台", retryPage: "重试加载此页", connectingFeed: "正在连接…", live: "实时", offline: "正在重连…", cliCommandGroup: "CLI · {name}",
      cliCommandStale: "请从 / 菜单重新选择该 CLI 命令。", "state.starting": "连接中", "state.idle": "就绪", "state.running": "执行中", "state.waiting": "等待你回应",
      "state.canceling": "停止中", "state.disconnected": "已断开", "state.error": "错误", "state.preparing": "准备中", "state.completed": "已完成",
      "state.interrupted": "已中断", "state.failed": "失败", loading: "加载中…", "call.in_progress": "执行中", "call.completed": "已完成", "call.failed": "失败",
      exitCode: "退出码 {n}", lineNumber: "第 {n} 行", linesReturned: "返回 {n} 行", pathsReturned: "{n} 个路径", hitsReturned: "{files} 个文件 · {n} 处匹配", noHits: "没有结果",
      noExit: "未报告退出码", noShellOutput: "没有输出", terminalSignal: "信号 {signal}", truncated: "… 共 {n} 个字符", copy: "复制", copied: "已复制", wrap: "自动换行", unwrap: "取消换行",
      code: "代码", expandLines: "再显示 {n} 行", collapseLines: "收起", expandLinesAria: "显示隐藏的 {n} 行", collapseLinesAria: "收起展开的行", stopMaxTokens: "已达到输出长度上限",
      stopMaxTurnRequests: "已达到单轮步骤上限", stopRefusal: "Agent 拒绝继续执行", stopCancelled: "未完成即已停止", waitSec: "{s}秒", waitMinSec: "{m}分{s}秒",
      waitHourMin: "{h}小时{m}分", bgTasks: "ACP 后台任务", bgTaskKindCommand: "命令", bgTaskKindDaemon: "守护进程", bgTaskKindSubagent: "子智能体", bgTaskKindSchedule: "定时任务",
      bgTaskKindWorkflow: "工作流", bgTaskKindMcp: "MCP 工具", bgTaskKindTask: "后台任务", bgTaskStopping: "正在停止", bgTaskDetached: "已转后台", bgTaskSubStep: "当前步骤：{step}",
      tabApproval: "待审批", tabPlanReview: "计划待审", tabQuestion: "待回答", tabMixed: "待处理",
    }

    const ACTIVE_RUN = new Set(['preparing', 'running', 'waiting', 'canceling'])
    const CONNECTED = new Set(['starting', 'idle', 'running', 'waiting', 'canceling'])
    const DOT = { preparing: 'ongoing', starting: 'ongoing', running: 'ongoing', canceling: 'ongoing', waiting: 'warning', idle: 'done', completed: 'done', error: 'error', failed: 'error' }
    const TOOL_DOT = { in_progress: 'ongoing', completed: 'done', failed: 'error' }
    const PLAN_DOT = { in_progress: 'ongoing', completed: 'done' }
    const EMPTY = []

    async function api(op, signal) {
      const response = await fetch('/acp-workbench/op', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(op), signal })
      const value = await response.json().catch(() => null)
      if (!response.ok) throw new Error(value?.message ?? `HTTP ${response.status}`)
      if (value === null && op.action !== 'native-trace') throw new Error('Invalid response from ACP Workbench')
      return value
    }
    const isPlainObj = value => typeof value === 'object' && value !== null && !Array.isArray(value)
    const number = value => { try { return new Intl.NumberFormat().format(value) } catch { return String(value) } }
    const settle = (state, live) => state === 'ongoing' && !live ? 'idle' : state
    const firstText = (...values) => values.find(value => typeof value === 'string' && value.trim() !== '')
    const selectAcpDeliveryNotice = owner => (owner?.node?.source?.kind === 'acp-delivery' ? owner.node.source : null)
    const memoComp = fn => (typeof React.memo === 'function' ? React.memo(fn) : fn)

    function providerVisibleModels(provider) {
      const hidden = new Set(provider?.hiddenModels ?? [])
      const advertised = provider?.advertised?.models ?? []
      const advertisedIds = new Set(advertised.map(model => model.id))
      const extras = (provider?.models ?? []).filter(model => {
        if (!model?.id || model.id === 'default' || advertisedIds.has(model.id)) return false
        const base = /^([^[\]]+)\[[^[\]]*\]$/u.exec(model.id)?.[1]?.trim()
        if (base && (advertisedIds.has(base) || (base === 'default' && advertisedIds.has('auto')))) return false
        if (advertised.some(entry => model.id.startsWith(`${entry.id}-`) && entry.reasoning?.efforts?.some(e => e.id.toLowerCase() === model.id.slice(entry.id.length + 1).toLowerCase()))) return false
        return true
      })
      return [...advertised, ...extras].filter(model => model.id !== 'default' && !hidden.has(model.id))
    }

    const isBypassOrFullAccessMode = modeId => {
      if (typeof modeId !== 'string') return false
      const key = modeId.trim().toLowerCase().replace(/[\s_]+/gu, '-')
      return key === 'bypass-permissions'
        || key === 'bypasspermissions'
        || key === 'bypass'
        || key === 'skip-permissions'
        || key === 'skippermissions'
        || key === 'yolo'
        || key === 'dontask'
        || key === 'dont-ask'
        || key === 'full-access'
        || key === 'fullaccess'
    }

    const STOP_REASON_KEYS = { max_tokens: 'stopMaxTokens', max_turn_requests: 'stopMaxTurnRequests', refusal: 'stopRefusal', cancelled: 'stopCancelled', canceled: 'stopCancelled', end_turn: 'stopEndTurn' }
    const stopReasonText = (reason, t) => {
      const key = STOP_REASON_KEYS[String(reason ?? '').toLowerCase()]
      return key ? t(key) : String(reason ?? '').replace(/_/gu, ' ')
    }

    function extractIssueText(value, depth = 0) {
      if (value == null || depth > 4) return ''
      if (typeof value === 'string') {
        const trimmed = value.trim()
        return trimmed && trimmed !== '[object Object]' ? trimmed : ''
      }
      if (typeof value === 'number' || typeof value === 'boolean') return String(value)
      if (typeof value !== 'object') return ''
      if (value.kind === 'hook' && typeof value.reason === 'string' && value.reason.trim()) return value.reason.trim()
      if (typeof value.message === 'string') {
        const msg = value.message.trim()
        if (msg && msg !== '[object Object]') return msg
      }
      for (const key of ['error', 'failure', 'reason', 'detail', 'details', 'cause']) {
        if (value[key] !== undefined && value[key] !== value) {
          const nested = extractIssueText(value[key], depth + 1)
          if (nested) return nested
        }
      }
      if (Array.isArray(value.errors) && value.errors.length > 0) {
        const parts = value.errors.slice(0, 2).map(item => extractIssueText(item, depth + 1)).filter(Boolean)
        if (parts.length) return parts.join('; ')
      }
      try {
        const serialized = JSON.stringify(value)
        if (serialized && serialized !== '{}' && serialized !== '[]') return serialized.length > 200 ? `${serialized.slice(0, 199)}…` : serialized
      } catch {}
      return ''
    }

    function firstNonEmptyLine(text) {
      if (typeof text !== 'string' || !text) return ''
      return text.split(/\r?\n/u).find(line => line.trim())?.trim() ?? ''
    }

    function cancelCauseText(cause, reason, t) {
      const detail = firstNonEmptyLine(extractIssueText(reason))
      switch (cause) {
        case 'user': return t('interruptedByUser')
        case 'parent': return t('interruptedByParent')
        case 'hook': return detail ? t('interruptedByHook', { reason: detail }) : t('state.interrupted')
        case 'disposed': return t('interruptedDisposed')
        case 'archived': return t('interruptedArchived')
        case 'unloaded': return t('interruptedUnloaded')
        case 'legacy': return t('state.interrupted')
        default: return detail ? t('interruptedByHook', { reason: detail }) : ''
      }
    }


    const ACP_TOOLVIEW_PRIORITIES = {
      ExitPlanMode: -5, EnterPlanMode: -5, memory_recall: -5, SemanticSearch: -5, codebase_search: -5,
      search_tool: -5, tool_search: 5, codemode: 5, run_workflow: -5, manage_task: -5,
      TaskCreate: -5, TaskUpdate: -5, TaskList: -5, TaskGet: -5, TaskStop: -5,
      schedule: -5, Monitor: -5, swarm: -5, manage_subagents: -5, define_subagent: -5,
      ListAgents: -5, spawn_agent: -5, list_providers: -5, read_agent_result: -5,
    }

    return {
      name: 'acp-workbench', inject: ['slots', 'locale', 'uiWorkspace', 'uiConversation', 'workspaces', 'sessions', 'inputTriggers', 'uiSession', 'uiSession:sessionStatus'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'acp-workbench: locale')
        const tBase = ctx.locale.bind(NS)
        const extraLocales = []
        const registeredLocaleNs = new Set()
        const localeDisposers = []
        const registerChunkLocale = (ns, dicts) => {
          if (registeredLocaleNs.has(ns) || !dicts?.en || !dicts?.zh) return
          registeredLocaleNs.add(ns)
          const off = ctx.locale.register(ns, dicts)
          if (typeof off === 'function') localeDisposers.push(off)
          extraLocales.push({ keys: dicts.en, translate: ctx.locale.bind(ns) })
        }
        ctx.effect(() => () => {
          for (const off of localeDisposers) { try { off() } catch {} }
          localeDisposers.length = 0
          extraLocales.length = 0
          registeredLocaleNs.clear()
        }, 'acp-workbench: chunk locales')
        const t = (key, params) => {
          if (Object.hasOwn(en, key)) return tBase(key, params)
          for (let i = 0; i < extraLocales.length; i += 1) {
            if (Object.hasOwn(extraLocales[i].keys, key)) return extraLocales[i].translate(key, params)
          }
          return tBase(key, params)
        }
        const subscribeLocale = listener => ctx.locale.subscribe(listener)
        const localeSnapshot = () => ctx.locale.getSnapshot()
        function useT() { React.useSyncExternalStore(subscribeLocale, localeSnapshot); return t }
        const stateText = state => t(`state.${state}`)
        const prefStore = () => globalThis.__DSH_CLIENT_PREFS_API__ ?? window.localStorage

        const confirmStore = { current: null, resolve: null, listeners: new Set() }
        const notifyConfirm = () => { for (const fn of confirmStore.listeners) fn() }
        const askConfirm = (body, opts = {}) => new Promise(resolve => {
          if (!Modal && !(opts.requireAck && RiskConfirmation)) { resolve(false); return }
          confirmStore.resolve?.(false)
          confirmStore.resolve = resolve
          confirmStore.current = {
            body,
            title: opts.title,
            description: opts.description,
            confirmLabel: opts.confirmLabel,
            danger: Boolean(opts.danger),
            requireAck: Boolean(opts.requireAck),
            acknowledgeLabel: opts.acknowledgeLabel,
          }
          notifyConfirm()
        })
        const finishConfirm = ok => {
          const resolve = confirmStore.resolve
          confirmStore.resolve = null
          confirmStore.current = null
          notifyConfirm()
          resolve?.(ok)
        }
        ctx.effect(() => () => finishConfirm(false), 'acp-workbench: confirm cleanup')
        const EMPTY_SET = new Set()
        let lastArchivedList = null
        let lastArchivedSet = EMPTY_SET
        const subscribeWorkspaces = listener => ctx.workspaces?.list?.subscribe?.(listener) ?? (() => {})
        const getArchivedSet = () => {
          const list = ctx.workspaces?.list?.getSnapshot?.()?.archivedSessionIds
          if (!Array.isArray(list) || list.length === 0) return EMPTY_SET
          if (list !== lastArchivedList) {
            lastArchivedList = list
            lastArchivedSet = new Set(list)
          }
          return lastArchivedSet
        }
        function useArchivedSessionIds() {
          return React.useSyncExternalStore(subscribeWorkspaces, getArchivedSet, () => EMPTY_SET)
        }

        function shallowEqual(a, b) {
          if (Object.is(a, b)) return true
          if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
          const keysA = Object.keys(a)
          const keysB = Object.keys(b)
          if (keysA.length !== keysB.length) return false
          for (const key of keysA) {
            if (!Object.hasOwn(b, key) || !Object.is(a[key], b[key])) return false
          }
          return true
        }

        const doc = () => (typeof document !== 'undefined' ? document : null)
        let onPendingFrame = null
        const feed = { listeners: new Set(), watchers: new Set(), online: 'connectingFeed', stream: null, pendingOnly: false }
        let pendingRefs = 0
        const notify = (set, change) => { for (const listener of Array.from(set)) listener(change) }
        const setOnline = value => { if (feed.online !== value) { feed.online = value; notify(feed.watchers) } }
        const openFeed = pendingOnly => {
          if (feed.stream && feed.pendingOnly === pendingOnly) return
          feed.stream?.close()
          feed.pendingOnly = pendingOnly
          const stream = new EventSource(pendingOnly ? '/acp-workbench/events?scope=pending' : '/acp-workbench/events')
          setOnline('connectingFeed')
          stream.addEventListener('open', () => { if (feed.stream === stream) setOnline('live') })
          stream.addEventListener('message', event => {
            if (feed.stream !== stream) return
            setOnline('live')
            let change
            try { change = JSON.parse(event.data) } catch {}
            onPendingFrame?.(change)
            notify(feed.listeners, change)
          })
          stream.addEventListener('error', () => { if (feed.stream === stream) setOnline('offline') })
          feed.stream = stream
        }
        const syncFeed = () => {
          if (feed.listeners.size) openFeed(false)
          else if (pendingRefs > 0) openFeed(true)
          else { feed.stream?.close(); feed.stream = null }
        }
        function subscribeLive(listener, pendingOnly) {
          if (pendingOnly) {
            pendingRefs++
            syncFeed()
            let off = false
            return () => { if (!off) { off = true; pendingRefs--; syncFeed() } }
          }
          feed.listeners.add(listener)
          syncFeed()
          return () => { feed.listeners.delete(listener); syncFeed() }
        }
        const watchOnline = listener => { feed.watchers.add(listener); return () => feed.watchers.delete(listener) }
        const useOnline = () => React.useSyncExternalStore(watchOnline, () => feed.online)
        ctx.effect(() => () => { feed.stream?.close(); feed.stream = null; pendingRefs = 0; feed.listeners.clear(); feed.watchers.clear() }, 'acp-workbench: live updates')

        const mapAcpPendingKind = kind => (kind === 'permission' ? 'approval' : kind === 'plan' ? 'plan-review' : 'question')
        const registerAcpPending = typeof ctx.uiSession?.registerPendingInteraction === 'function'
          ? ctx.uiSession.registerPendingInteraction(item => (item.kind === 'plan-review' ? -1 : item.kind === 'question' ? -2 : -3))
          : null
        const publishedAcpPending = new Map()
        const localAcpPendingByScope = new Map()
        let hasGlobalPending = false
        let globalPendingLive = null
        let pendingProbeInFlight = false
        let pendingProbeUnsupported = false
        let lastPendingProbeAt = 0
        let pendingController = null

        const syncPublishedAcpPending = items => {
          if (!registerAcpPending) return
          const next = new Map()
          for (const item of items) {
            if (!item?.dshSessionId || !item?.id) continue
            const key = `acp:${item.dshSessionId}:${item.id}`
            next.set(key, { sessionId: item.dshSessionId, kind: mapAcpPendingKind(item.kind), interactionId: item.id })
          }
          for (const [key, entry] of publishedAcpPending) {
            const candidate = next.get(key)
            if (!candidate || candidate.kind !== entry.kind) {
              entry.remove()
              publishedAcpPending.delete(key)
            }
          }
          for (const [key, spec] of next) {
            if (publishedAcpPending.has(key)) continue
            const remove = registerAcpPending({
              key,
              sessionId: spec.sessionId,
              kind: spec.kind,
              acpInteraction: true,
              interactionId: spec.interactionId,
            }, () => {})
            publishedAcpPending.set(key, { kind: spec.kind, remove })
          }
        }

        const setGlobalPendingLive = keep => {
          if (keep) {
            if (!globalPendingLive && typeof EventSource === 'function') globalPendingLive = subscribeLive(null, true)
          } else if (globalPendingLive) {
            globalPendingLive()
            globalPendingLive = null
          }
        }

        const applyGlobalPending = (items, activeCount) => {
          if (!Array.isArray(items)) return
          hasGlobalPending = true
          localAcpPendingByScope.clear()
          syncPublishedAcpPending(items)
          const active = Number.isFinite(activeCount) ? activeCount : 0
          setGlobalPendingLive(active > 0 || items.length > 0)
        }

        const syncLocalAcpPending = (scopeSessionId, sessionsList) => {
          if (!registerAcpPending || !scopeSessionId) return
          const scoped = []
          for (const session of sessionsList ?? EMPTY) {
            const dshSessionId = session?.native?.sessionId
            if (!dshSessionId || session.archived) continue
            for (const item of session.interactions ?? EMPTY) {
              if (item?.id) scoped.push({ dshSessionId, id: item.id, kind: item.kind })
            }
          }
          if (hasGlobalPending) {
            let needsSync = false
            for (const item of scoped) {
              const key = `acp:${item.dshSessionId}:${item.id}`
              if (!publishedAcpPending.has(key)) {
                const kind = mapAcpPendingKind(item.kind)
                const remove = registerAcpPending({
                  key,
                  sessionId: item.dshSessionId,
                  kind,
                  acpInteraction: true,
                  interactionId: item.id,
                }, () => {})
                publishedAcpPending.set(key, { kind, remove })
                needsSync = true
              }
            }
            if (needsSync) void probeGlobalPending(true)
            return
          }
          if (scoped.length) localAcpPendingByScope.set(scopeSessionId, scoped)
          else localAcpPendingByScope.delete(scopeSessionId)
          const merged = []
          for (const group of localAcpPendingByScope.values()) merged.push(...group)
          syncPublishedAcpPending(merged)
        }

        const probeGlobalPending = async (force = false) => {
          const d = doc()
          if (!registerAcpPending || pendingProbeUnsupported || pendingProbeInFlight || typeof fetch !== 'function' || !d) return
          if (!force && d.hidden) return
          const now = Date.now()
          if (!force && now - lastPendingProbeAt < 5000) return
          lastPendingProbeAt = now
          pendingProbeInFlight = true
          try {
            const res = await fetch('/acp-workbench/pending', { headers: { accept: 'application/json' }, cache: 'no-store', signal: pendingController?.signal })
            if (res.status === 404 || res.status === 405) {
              pendingProbeUnsupported = true
              return
            }
            if (!res.ok) return
            const data = await res.json().catch(() => null)
            if (Array.isArray(data?.pendingInteractions)) applyGlobalPending(data.pendingInteractions, data.activeCount)
          } catch {} finally {
            pendingProbeInFlight = false
          }
        }

        onPendingFrame = change => {
          if (Array.isArray(change?.pendingInteractions)) applyGlobalPending(change.pendingInteractions, change.activeCount)
        }

        ctx.effect(() => {
          if (!registerAcpPending) return () => {}
          pendingController = typeof AbortController === 'function' ? new AbortController() : null
          const knownRunning = new Set()
          const inspectRunning = () => {
            const byId = ctx.sessions?.list?.getSnapshot?.()?.byId
            if (!byId) return false
            let sawNewRunning = false
            const currentRunning = new Set()
            for (const id of Object.keys(byId)) {
              if (byId[id]?.running) {
                currentRunning.add(id)
                if (!knownRunning.has(id)) sawNewRunning = true
              }
            }
            knownRunning.clear()
            for (const id of currentRunning) knownRunning.add(id)
            return sawNewRunning
          }
          inspectRunning()
          if (!doc()?.hidden) void probeGlobalPending(true)
          const offSessions = ctx.sessions?.list?.subscribe?.(() => {
            if (inspectRunning() && !globalPendingLive && !doc()?.hidden) void probeGlobalPending(false)
          })
          const onVisibility = () => {
            const d = doc()
            if (d && !d.hidden && !globalPendingLive && (!hasGlobalPending || knownRunning.size > 0 || Date.now() - lastPendingProbeAt >= 30_000)) {
              void probeGlobalPending(false)
            }
          }
          doc()?.addEventListener('visibilitychange', onVisibility)
          return () => {
            offSessions?.()
            doc()?.removeEventListener('visibilitychange', onVisibility)
            pendingController?.abort()
            pendingController = null
            setGlobalPendingLive(false)
            onPendingFrame = null
            localAcpPendingByScope.clear()
            for (const entry of publishedAcpPending.values()) entry.remove()
            publishedAcpPending.clear()
          }
        }, 'acp-workbench: host pending interaction bridge')

        const FAVICON_WHALE_PATH = 'M48.8354 10.0479C48.3232 9.79199 48.1025 10.2798 47.8032 10.5278C47.7007 10.6079 47.6143 10.7119 47.5273 10.8076C46.7793 11.624 45.9048 12.1597 44.7622 12.0957C43.0923 12 41.666 12.5356 40.4058 13.8398C40.1377 12.2319 39.2476 11.272 37.8926 10.6558C37.1836 10.3359 36.4668 10.0156 35.9702 9.31982C35.6235 8.82373 35.5293 8.27197 35.356 7.72754C35.2456 7.3999 35.1353 7.06396 34.7651 7.00781C34.3633 6.94385 34.2056 7.2876 34.0479 7.57568C33.418 8.75195 33.1733 10.0479 33.1973 11.3599C33.2524 14.312 34.4736 16.6641 36.8999 18.3359C37.1758 18.5278 37.2466 18.7197 37.1597 19C36.9946 19.5757 36.7974 20.1357 36.624 20.7119C36.5137 21.0801 36.3486 21.1597 35.9624 21C34.6309 20.4321 33.481 19.5918 32.4644 18.5757C30.7393 16.8721 29.1792 14.9917 27.2334 13.52C26.7764 13.1758 26.3193 12.856 25.8467 12.5518C23.8618 10.584 26.1069 8.96777 26.627 8.77588C27.1704 8.57568 26.8159 7.8877 25.0591 7.896C23.3022 7.90381 21.6953 8.50391 19.647 9.30371C19.3477 9.42383 19.0322 9.51172 18.7095 9.58398C16.8501 9.22363 14.9199 9.14355 12.9033 9.37598C9.10596 9.80762 6.07275 11.6396 3.84326 14.7681C1.16455 18.5278 0.53418 22.7998 1.30664 27.2559C2.11768 31.9521 4.46582 35.8398 8.07373 38.8799C11.8159 42.0322 16.1255 43.5762 21.041 43.2803C24.0269 43.104 27.3516 42.6963 31.1016 39.4561C32.0469 39.936 33.0396 40.1279 34.686 40.272C35.9546 40.3921 37.1758 40.208 38.1211 40.0078C39.6021 39.688 39.4995 38.2881 38.9639 38.0322C34.623 35.9678 35.5762 36.8081 34.71 36.1279C36.9155 33.4639 40.2402 30.6958 41.54 21.728C41.6426 21.0161 41.5557 20.5679 41.54 19.9917C41.5322 19.6396 41.6108 19.5039 42.0049 19.4639C43.0923 19.3359 44.1479 19.0317 45.1167 18.4878C47.9292 16.9199 49.064 14.3438 49.3315 11.2559C49.3711 10.7837 49.3237 10.2959 48.8354 10.0479ZM24.3262 37.8398C20.1196 34.4639 18.0791 33.3521 17.2358 33.3999C16.4482 33.4482 16.5898 34.3682 16.7632 34.9678C16.9443 35.5601 17.1812 35.9683 17.5117 36.4878C17.7402 36.832 17.8979 37.3442 17.2832 37.728C15.9282 38.584 13.5728 37.4399 13.4624 37.3838C10.7207 35.7358 8.42822 33.5601 6.81348 30.584C5.25342 27.7197 4.34766 24.6479 4.19775 21.3677C4.1582 20.5757 4.38672 20.2959 5.15869 20.1519C6.17529 19.96 7.22314 19.9199 8.23926 20.0718C12.5327 20.7119 16.1885 22.6719 19.2529 25.7759C21.002 27.5439 22.3252 29.6558 23.6885 31.7202C25.1377 33.9121 26.6978 36 28.6831 37.7119C29.3843 38.312 29.9434 38.7681 30.479 39.104C28.8643 39.2881 26.1699 39.3281 24.3262 37.8398ZM26.3433 24.6001C26.3433 24.248 26.6191 23.9678 26.9658 23.9678C27.0444 23.9678 27.1152 23.9839 27.1782 24.0078C27.2651 24.04 27.3438 24.0879 27.4067 24.1602C27.5171 24.272 27.5801 24.4321 27.5801 24.6001C27.5801 24.9521 27.3042 25.2319 26.9575 25.2319C26.6108 25.2319 26.3433 24.9521 26.3433 24.6001ZM32.6064 27.8799C32.2046 28.0479 31.8027 28.1919 31.4165 28.208C30.8179 28.2397 30.1641 27.9922 29.8096 27.688C29.2583 27.2158 28.8643 26.9521 28.6987 26.1279C28.6279 25.7759 28.6675 25.2319 28.7305 24.9199C28.8721 24.248 28.7144 23.8159 28.2495 23.4238C27.8716 23.104 27.3911 23.0161 26.8633 23.0161C26.666 23.0161 26.4849 22.9277 26.3511 22.856C26.1304 22.7441 25.9492 22.4639 26.1226 22.1201C26.1777 22.0078 26.4458 21.7358 26.5088 21.688C27.2256 21.272 28.0527 21.4077 28.8169 21.7197C29.5259 22.0161 30.0615 22.5601 30.834 23.3281C31.6216 24.2559 31.7632 24.5117 32.2124 25.208C32.5669 25.752 32.8901 26.312 33.1104 26.9521C33.2446 27.3521 33.0713 27.6802 32.6064 27.8799Z'
        const makeAlertFavicon = dark => {
          const whale = dark ? '#ffffff' : '#111827'
          const ring = dark ? '#18181b' : '#ffffff'
          return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50" fill="none"><path d="${FAVICON_WHALE_PATH}" fill="${whale}"/><circle cx="38" cy="12" r="11" fill="#f59e0b" stroke="${ring}" stroke-width="3.5"/></svg>`)}`
        }
        const ALERT_FAVICON_LIGHT = makeAlertFavicon(false)
        const ALERT_FAVICON_DARK = makeAlertFavicon(true)
        const TAB_PENDING_KINDS = new Set(['approval', 'plan-review', 'question'])
        const TAB_KIND_KEYS = { approval: 'tabApproval', 'plan-review': 'tabPlanReview', question: 'tabQuestion' }

        ctx.effect(() => {
          const statusSource = ctx.uiSession?.sessionStatus
          if (!statusSource || typeof document === 'undefined') return () => {}
          let baseTitle = document.title || 'DeepSeek Harness'
          let managedTitle = null
          let alertFaviconActive = false
          let savedIcons = null
          let injectedIcon = null

          const restoreFavicon = () => {
            if (!alertFaviconActive) return
            alertFaviconActive = false
            if (savedIcons) {
              for (const entry of savedIcons) {
                if (entry.href === null) entry.el.removeAttribute('href')
                else entry.el.setAttribute('href', entry.href)
              }
              savedIcons = null
            }
            if (injectedIcon) {
              injectedIcon.remove()
              injectedIcon = null
            }
          }

          const applyFavicon = active => {
            if (active === alertFaviconActive) return
            if (!active) { restoreFavicon(); return }
            if (!document.head) return
            const links = Array.from(document.head.querySelectorAll('link[rel="icon"]'))
            const prefersDark = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches
            if (links.length > 0) {
              savedIcons = links.map(el => ({ el, href: el.getAttribute('href') }))
              for (const el of links) {
                const media = el.getAttribute('media') ?? ''
                const isDark = /prefers-color-scheme:\s*dark/i.test(media) || (!/prefers-color-scheme:\s*light/i.test(media) && prefersDark)
                el.setAttribute('href', isDark ? ALERT_FAVICON_DARK : ALERT_FAVICON_LIGHT)
              }
            } else {
              const el = document.createElement('link')
              el.setAttribute('rel', 'icon')
              el.setAttribute('type', 'image/svg+xml')
              el.setAttribute('href', prefersDark ? ALERT_FAVICON_DARK : ALERT_FAVICON_LIGHT)
              document.head.append(el)
              injectedIcon = el
            }
            alertFaviconActive = true
          }

          const syncBrowserTab = () => {
            if (managedTitle === null || document.title !== managedTitle) {
              if (document.title) baseTitle = document.title
            }
            const statuses = statusSource.getSnapshot?.()
            let count = 0
            const kinds = new Set()
            if (statuses && typeof statuses.values === 'function') {
              for (const status of statuses.values()) {
                const live = status?.pendingInteraction
                if (!live || live.review !== undefined) continue
                if (!TAB_PENDING_KINDS.has(live.kind)) continue
                count += 1
                kinds.add(live.kind)
              }
            }
            if (count === 0) {
              if (managedTitle !== null && document.title === managedTitle) document.title = baseTitle
              managedTitle = null
              applyFavicon(false)
              return
            }
            const label = kinds.size === 1 ? t(TAB_KIND_KEYS[[...kinds][0]]) : t('tabMixed')
            const prefix = count === 1 ? `[${label}]` : `[${count} ${label}]`
            const nextTitle = `${prefix} ${baseTitle}`
            managedTitle = nextTitle
            if (document.title !== nextTitle) document.title = nextTitle
            applyFavicon(true)
          }

          syncBrowserTab()
          const offStatus = statusSource.subscribe?.(syncBrowserTab)
          const offLocale = ctx.locale.subscribe?.(syncBrowserTab)
          return () => {
            offStatus?.()
            offLocale?.()
            if (managedTitle !== null && document.title === managedTitle) document.title = baseTitle
            managedTitle = null
            restoreFavicon()
          }
        }, 'acp-workbench: browser tab attention badge')

        const commandScopes = new Map()
        function useCommandScope(sessionId, id, revision, label) {
          React.useEffect(() => {
            if (!id || !revision) return
            const scope = { id, stamp: revision, label, commands: null }
            commandScopes.set(sessionId, scope)
            return () => { if (commandScopes.get(sessionId) === scope) commandScopes.delete(sessionId) }
          }, [sessionId, id, revision, label])
        }
        const qualified = /^\/cli:([^\s]+)$/u
        function commandClaim(name, sessionId, scope, hint) {
          return { name: 'cli:' + name, token: '/cli:' + name + ' ', hint, attachments: false,
            async submit(args) {
              const live = commandScopes.get(sessionId)
              if (!scope || scope.id !== live?.id || scope.stamp !== live.stamp) return { kind: 'error', text: t('cliCommandStale') }
              try {
                await api({ action: 'native-command', dshSessionId: sessionId, externalId: scope.id, commandStamp: scope.stamp, command: name, arguments: args })
                return { kind: 'success' }
              } catch (error) { return { kind: 'error', text: error.message } }
            } }
        }
        ctx.effect(() => ctx.inputTriggers.registerSource({
          trigger: '/', name: 'acp-workbench', showGroupTitle: false, order: 50,
          async candidates({ sessionId }, { position, query, signal }) {
            const scope = commandScopes.get(sessionId)
            if (!scope || position !== 'leading' || signal.aborted) return EMPTY
            if (!scope.commands) {
              const detail = await api({ action: 'get', sessionId: scope.id }, signal)
              if (signal.aborted || commandScopes.get(sessionId) !== scope || detail.commandStamp !== scope.stamp) return EMPTY
              scope.commands = detail.commands
            }
            const needle = query.toLowerCase().replace(/^cli:/, '')
            const rank = c => { const n = c.name.toLowerCase(); return n === needle ? 0 : n.startsWith(needle) ? 1 : 2 }
            return scope.commands.filter(c => c.name.toLowerCase().includes(needle)).toSorted((a, b) => rank(a) - rank(b)).map(c => ({
              name: '/cli:' + c.name, section: t('cliCommandGroup', { name: scope.label }),
              description: [c.description, c.input?.hint].filter(Boolean).join(' · '), value: scope.stamp }))
          },
          onPick({ candidate, session: { sessionId }, position, via, action }) {
            if (position !== 'leading' || via !== 'menu' || action !== 'pick') return
            const scope = commandScopes.get(sessionId), name = candidate.name.slice('/cli:'.length)
            const item = scope && scope.stamp === candidate.value && scope.commands?.find(c => c.name === name)
            return { claim: commandClaim(name, sessionId, item ? scope : null, item?.input?.hint || item?.description) }
          },
          // external: DSH persists input trigger chip spelling across reloads without plugin metadata
          async matchClaim({ sessionId }, token) {
            const name = qualified.exec(token)?.[1]
            if (name) return commandClaim(name, sessionId, null, t('cliCommandStale'))
          },
          async matchEnter({ sessionId }, line) {
            const name = qualified.exec(line.split(/\s/u, 1)[0])?.[1]
            if (name) return { claim: commandClaim(name, sessionId, null, t('cliCommandStale')) }
          },
        }), 'acp-workbench: CLI composer commands')

        const needsNativeLive = data => Boolean(
          data?.controls
          || data?.selected?.provider?.startsWith('acp-')
          || (Array.isArray(data?.sessions) && data.sessions.some(s =>
            CONNECTED.has(s.state)
            || s.activity?.group === 'working'
            || s.activity?.group === 'attention'
            || (s.interactions?.length ?? 0) > 0
            || (s.backgroundTasks?.some(item => item.status === 'running' || item.status === 'stopping') ?? false))),
        )
        const MAX_NATIVE_CACHE = 8
        const NATIVE_CACHE_TTL_MS = 120_000
        const NATIVE_REVALIDATE_MS = 15_000
        const nativeCache = new Map()
        const rememberNative = (sessionId, entry) => {
          nativeCache.delete(sessionId)
          nativeCache.set(sessionId, entry)
          while (nativeCache.size > MAX_NATIVE_CACHE) {
            const oldest = nativeCache.keys().next().value
            if (oldest === undefined) break
            nativeCache.delete(oldest)
          }
        }
        const readNativeCache = sessionId => {
          const cached = nativeCache.get(sessionId)
          if (!cached) return null
          if (Date.now() - cached.at > NATIVE_CACHE_TTL_MS) {
            nativeCache.delete(sessionId)
            return null
          }
          nativeCache.delete(sessionId)
          nativeCache.set(sessionId, cached)
          return cached
        }
        const nativeSources = new Map()
        const seenMcpServers = new Set()
        const noteMcpServers = data => {
          const context = data?.controls?.context
          for (const name of [...(context?.forwardedMcpServers ?? EMPTY), ...(context?.excludedMcpServers ?? EMPTY)]) {
            if (typeof name === 'string' && seenMcpServers.size < 64) seenMcpServers.add(name)
          }
        }
        function nativeSource(sessionId) {
          const existing = nativeSources.get(sessionId)
          if (existing) return existing
          const cached = readNativeCache(sessionId)
          noteMcpServers(cached?.data)
          const listeners = new Set()
          let current = { data: cached?.data ?? null, error: '' }
          let controller = null
          let unsubscribe = null
          let loading = false
          let again = false
          let staleWhileHidden = false
          let throttleTimer = null
          let lastModelKey = cached?.modelKey
          let lastFetchedAt = cached?.at ?? 0
          const clearThrottle = () => { if (throttleTimer != null) { globalThis.clearTimeout?.(throttleTimer); throttleTimer = null } }
          const scheduleRefresh = urgent => {
            if (!controller) return
            if (doc()?.hidden) { staleWhileHidden = true; return }
            if (urgent) { clearThrottle(); void refresh(); return }
            const wait = loading ? 600 : 600 - (Date.now() - lastFetchedAt)
            if (wait <= 0 && !throttleTimer) { void refresh(); return }
            if (!throttleTimer && typeof globalThis.setTimeout === 'function') throttleTimer = globalThis.setTimeout(() => {
              throttleTimer = null
              if (doc()?.hidden) staleWhileHidden = true
              else if (controller) void refresh()
            }, Math.max(50, wait))
          }
          const onVisibility = () => {
            if (doc() && !doc().hidden && staleWhileHidden) {
              staleWhileHidden = false
              clearThrottle()
              void refresh()
            }
          }
          const ensureLive = () => {
            if (unsubscribe || !controller) return
            unsubscribe = subscribeLive(change => {
              if (!Array.isArray(change?.conversations) || change.conversations.includes(sessionId)) {
                scheduleRefresh(!change || change.urgent || change.global || change.activityChanged || Array.isArray(change.pendingInteractions))
              }
            })
          }
          const dropLive = () => {
            clearThrottle()
            unsubscribe?.()
            unsubscribe = null
          }
          const publish = value => { current = value; notify(listeners) }
          const refresh = async () => {
            if (!controller) return
            clearThrottle()
            if (loading) { again = true; return }
            const own = controller
            loading = true
            try {
              do {
                again = false
                try {
                  const data = await api({ action: 'native-snapshot', dshSessionId: sessionId }, own.signal)
                  if (!own.signal.aborted) {
                    lastFetchedAt = Date.now()
                    rememberNative(sessionId, { data, at: lastFetchedAt, modelKey: lastModelKey })
                    noteMcpServers(data)
                    syncLocalAcpPending(sessionId, data.sessions)
                    if (needsNativeLive(data)) ensureLive()
                    else dropLive()
                    publish({ data, error: '', optionsRoute: current.optionsRoute === data.selected?.provider ? current.optionsRoute : null })
                  }
                } catch (error) { if (!own.signal.aborted) publish({ ...current, error: error.message }) }
              } while (again && !own.signal.aborted)
            } finally { loading = false }
            if (controller && controller !== own) void refresh()
          }
          const notifyModelKey = modelKey => {
            if (modelKey === undefined) return
            if (lastModelKey === undefined) { lastModelKey = modelKey; return }
            if (lastModelKey === modelKey) return
            lastModelKey = modelKey
            void refresh()
          }
          const stop = (preserveCache = true) => {
            controller?.abort(); controller = null; dropLive()
            staleWhileHidden = false
            if (preserveCache && current.data && lastFetchedAt > 0) {
              rememberNative(sessionId, { data: current.data, at: lastFetchedAt, modelKey: lastModelKey })
            }
            lastModelKey = undefined
            doc()?.removeEventListener('visibilitychange', onVisibility)
            current = { data: null, error: '' }
            if (nativeSources.get(sessionId) === source) nativeSources.delete(sessionId)
          }
          const source = {
            getSnapshot: () => current,
            setOptions: route => publish({ ...current, optionsRoute: route }),
            notifyModelKey,
            refresh,
            stop,
            subscribe(listener) {
              listeners.add(listener)
              if (listeners.size === 1) {
                nativeSources.set(sessionId, source)
                controller = new AbortController()
                doc()?.addEventListener('visibilitychange', onVisibility)
                const liveNeeded = needsNativeLive(current.data)
                if (liveNeeded) ensureLive()
                const freshIdle = !liveNeeded && current.data !== null && (Date.now() - lastFetchedAt < NATIVE_REVALIDATE_MS)
                if (!freshIdle) void refresh()
              }
              return () => { listeners.delete(listener); if (!listeners.size) stop(true) }
            },
          }
          nativeSources.set(sessionId, source)
          return source
        }
        ctx.effect(() => () => { for (const source of nativeSources.values()) source.stop(false); nativeSources.clear(); nativeCache.clear() }, 'acp-workbench: native subscriptions')

        function useNativeSelector(sessionId, selector, isEqual = Object.is, modelKey) {
          const source = React.useMemo(() => nativeSource(sessionId), [sessionId])
          const cacheRef = React.useRef({ initialized: false, raw: null, value: undefined })
          const selectorRef = React.useRef(selector)
          selectorRef.current = selector
          const equalRef = React.useRef(isEqual)
          equalRef.current = isEqual
          const getSelected = React.useCallback(() => {
            const raw = source.getSnapshot()
            const cache = cacheRef.current
            if (cache.initialized && cache.raw === raw) return cache.value
            const next = selectorRef.current(raw)
            if (cache.initialized && equalRef.current(cache.value, next)) {
              cache.raw = raw
              return cache.value
            }
            cache.initialized = true
            cache.raw = raw
            cache.value = next
            return next
          }, [source])
          const selected = React.useSyncExternalStore(source.subscribe, getSelected)
          React.useEffect(() => {
            source.notifyModelKey(modelKey)
          }, [source, modelKey])
          return selected
        }

        function useNative(sessionId, modelKey) {
          const source = React.useMemo(() => nativeSource(sessionId), [sessionId])
          const snapshot = React.useSyncExternalStore(source.subscribe, source.getSnapshot)
          React.useEffect(() => {
            source.notifyModelKey(modelKey)
          }, [source, modelKey])
          const [pending, setPending] = React.useState(0)
          const [error, setError] = React.useState('')
          const run = React.useCallback(async op => {
            setPending(count => count + 1); setError('')
            try { const result = await api(op); void source.refresh(); return result }
            catch (failure) { setError(failure.message); return null }
            finally { setPending(count => count - 1) }
          }, [source])
          return { ...snapshot, setOptions: source.setOptions, busy: pending > 0, error: error || snapshot.error, run }
        }

        function useDiffLabels() {
          const locale = React.useSyncExternalStore(subscribeLocale, localeSnapshot)
          return React.useMemo(() => ({
            copy: t('copy'), copied: t('copied'), wrapLabel: t('wrap'), unwrapLabel: t('unwrap'), codeLabel: t('code'),
            expand: n => t('expandLines', { n }), collapse: t('collapseLines'), expandAria: n => t('expandLinesAria', { n }), collapseAria: t('collapseLinesAria'),
          }), [locale])
        }
        const truncated = n => t('truncated', { n: number(n) })
        const Json = ({ label, payload, open }) => h(JsonBlock, { label, payload, defaultOpen: !!open, truncatedLabel: truncated })
        function NativeSelect({ value, options, disabled, placeholder = '', ariaLabel, title, align = 'start', side = 'bottom', onChange }) {
          const [open, setOpen] = React.useState(false)
          const ref = React.useRef(null)
          const shown = open && !disabled
          const display = options.find(o => o.value === value)?.label ?? (value || placeholder)
          const btn = h(Button, {
            ref, variant: 'outline', size: 'sm', className: 'aw-sel-b', disabled,
            title: title && !Tooltip ? title : undefined,
            'aria-label': ariaLabel ? `${ariaLabel}: ${display}` : display,
            'aria-haspopup': 'menu', 'aria-expanded': shown,
            onClick: () => setOpen(v => !v),
          },
          h('span', { className: 'aw-sel-l aw-ellipsis' }, display),
          h('span', { className: 'aw-sel-c', 'data-open': shown || undefined, 'aria-hidden': true }, h(IconChevronDownOutlineRegular, { size: 12 })))
          return h(Menu, {
            open: shown,
            anchor: title && Tooltip ? h(Tooltip, { label: title, side: 'top', delayMs: 400, disabled: shown, portal: true }, btn) : btn,
            className: 'aw-sel',
            items: options.map(o => ({ id: o.value, label: o.label, disabled: o.disabled })),
            selectedId: value,
            onSelect: id => { ref.current?.focus({ preventScroll: true }); setOpen(false); if (id !== value) onChange?.(id) },
            onClose: () => setOpen(false),
            align, side, portal: true, autoFocus: true, minWidthFromAnchor: true, maxVisibleRows: 10,
          })
        }
        function useToolLabels() {
          const common = useDiffLabels()
          return React.useMemo(() => ({ ...common,
            window: shown => t('linesReturned', { n: shown }), pathsSummary: shown => t('pathsReturned', { n: shown }),
            matchesSummary: (shown, _total, files) => t('hitsReturned', { n: shown, files }), noResults: t('noHits'),
            commandLine: n => t('lineNumber', { n }), signal: signal => t('terminalSignal', { signal }), exitCode: n => t('exitCode', { n }),
            noExitCode: t('noExit'), running: t('call.in_progress'), failed: t('call.failed'), done: t('call.completed'), noOutput: t('noShellOutput'),
          }), [common])
        }

        function resolveSessionHostId(targetSessionId) {
          if (!targetSessionId) return undefined
          const cached = nativeCache.get(targetSessionId)?.data
          const fromCache = cached?.hostId ?? cached?.host?.id ?? cached?.sessions?.find(s => s?.hostId || s?.host?.id)?.hostId
          if (typeof fromCache === 'string' && fromCache) return fromCache
          const sessionInfo = ctx.get('sessions')?.retainInfo?.(targetSessionId)?.getSnapshot?.()
          const fromSession = sessionInfo?.hostId ?? sessionInfo?.execHostId ?? sessionInfo?.host?.id
          return typeof fromSession === 'string' && fromSession ? fromSession : undefined
        }
        const projectedModelOf = projection => projection?.next ?? projection?.lastUsed ?? (typeof projection?.provider === 'string' ? projection : null)

        function formatCompactDuration(ms, tt) {
          const total = Math.max(0, Math.floor(ms / 1000))
          const sec = total % 60
          const min = Math.floor(total / 60) % 60
          const hours = Math.floor(total / 3600)
          if (hours > 0) return tt('waitHourMin', { h: hours, m: min })
          if (min > 0) return tt('waitMinSec', { m: min, s: sec })
          return tt('waitSec', { s: sec })
        }

        function sessionBackgroundBinding(viewData, sessionId) {
          const sessions = viewData?.sessions
          if (!Array.isArray(sessions) || !sessions.length) return null
          const route = viewData?.selected?.provider
          const own = sessions.filter(s => s.native?.sessionId === sessionId && !s.native.retired && !s.archived)
          return (typeof route === 'string' && route.startsWith('acp-')
            ? own.findLast(s => s.native?.route === route)
            : null) ?? own.at(-1) ?? null
        }

        function sessionBackgroundTasks(viewData, sessionId) {
          const tasks = sessionBackgroundBinding(viewData, sessionId)?.backgroundTasks
          return Array.isArray(tasks) && tasks.length ? tasks : EMPTY
        }

        function isLiveBgTask(task) {
          return task?.status === 'running' || task?.status === 'stopping'
        }

        function orderBackgroundTasks(tasks) {
          return tasks.toSorted((left, right) => {
            const liveLeft = isLiveBgTask(left)
            const liveRight = isLiveBgTask(right)
            if (liveLeft !== liveRight) return liveLeft ? -1 : 1
            if (liveLeft) return (right.startedAt ?? 0) - (left.startedAt ?? 0)
            const finished = (right.finishedAt ?? right.startedAt ?? 0) - (left.finishedAt ?? left.startedAt ?? 0)
            return finished !== 0 ? finished : (left.startedAt ?? 0) - (right.startedAt ?? 0)
          })
        }

        function bgTaskActivityStatus(task) {
          if (task.status === 'running' || task.status === 'stopping') return 'running'
          if (task.status === 'failed') return 'failed'
          if (task.status === 'cancelled') return 'canceled'
          return 'done'
        }

        function bgTaskKindLabel(kind, tt) {
          switch (kind) {
            case 'command': return tt('bgTaskKindCommand')
            case 'daemon': return tt('bgTaskKindDaemon')
            case 'subagent': return tt('bgTaskKindSubagent')
            case 'schedule': return tt('bgTaskKindSchedule')
            case 'workflow': return tt('bgTaskKindWorkflow')
            case 'mcp': return tt('bgTaskKindMcp')
            default: return tt('bgTaskKindTask')
          }
        }

        function bgTaskStatusLabel(task, tt) {
          if (task.status === 'stopping') return tt('bgTaskStopping')
          if (task.status === 'running') return task.detached ? tt('bgTaskDetached') : tt('call.in_progress')
          if (task.status === 'failed') return tt('call.failed')
          if (task.status === 'cancelled') return tt('call.cancelled')
          if (Number.isInteger(task.exitCode) && task.exitCode !== 0) return tt('exitCode', { n: task.exitCode })
          return tt('call.completed')
        }

        const traceMatch = event => ({ id: `${event.data.turn}:${event.data.step}`, role: 'start' })
        const traceState = (event, previous) => {
          const source = event.data.message?.source
          return { turn: event.data.turn, step: event.data.step, seq: event.seq,
            provider: source ? source.provider : previous?.provider,
            reference: source?.replayState?.response?.acp ?? previous?.reference, messageId: event.data.message?.id ?? previous?.messageId }
        }
        ctx.uiConversation.events.register({
          kind: 'acp-run', target: 'chat',
          match: {
            'assistant/message': event => event.surfaceOp === 'append' ? traceMatch(event) : null,
          },
          start: (_context, match) => traceState(match.event),
          update: (context, match) => ({ ...traceState(match.event, context.state), seq: context.state.seq }),
          buildViewNode: context => {
            const current = context.current?.get('chat') ?? null
            if (!(context.state?.provider?.startsWith('acp-') && context.state?.reference?.version === 1)) {
              return current == null ? null : current.visibility === 'hidden' ? current : { ...current, visibility: 'hidden' }
            }
            const location = context.start?.location ?? { kind: 'unresolved' }
            if (current
              && current.visibility === 'visible'
              && current.anchorSeq === context.state.seq
              && current.location === location
              && current.data === context.state) {
              return current
            }
            return {
              key: context.key,
              id: context.id,
              kind: 'acp-run',
              target: 'chat',
              groupTree: 'turn',
              anchorSeq: context.state.seq,
              location,
              visibility: 'visible',
              data: context.state,
            }
          },
        })
        const WAIT_CHUNK_THROTTLE_MS = 500
        const waitMatch = event => {
          const turn = event?.data?.turn
          if (typeof turn !== 'number') return null
          return { id: String(turn), role: event.type === 'turn/start' ? 'start' : 'update' }
        }
        const waitUpdate = (state, event) => {
          if (event.type === 'turn/end') {
            return { ...state, closed: true, phase: 'idle', lastSeq: Math.max(state.lastSeq, event.seq) }
          }
          if (event.type === 'assistant/live-chunk') {
            const chunk = event.data?.chunk
            if (!chunk) return state
            let nextPhase = null
            if (chunk.type === 'text-delta' && typeof chunk.text === 'string' && chunk.text.trim() !== '') {
              nextPhase = 'text'
            } else if ((chunk.type === 'reasoning-delta' && typeof chunk.text === 'string' && chunk.text.trim() !== '')
              || chunk.type === 'tool-call-delta'
              || (chunk.type === 'block-start' && chunk.blockType === 'tool-call')
              || (chunk.type === 'block-end' && chunk.block?.type === 'tool-call')) {
              nextPhase = 'active'
            }
            if (!nextPhase) return state
            const nextSeq = Math.max(state.lastSeq, event.seq)
            if (state.phase === nextPhase
              && Math.floor(nextSeq) === Math.floor(state.lastSeq)
              && typeof event.time === 'number'
              && typeof state.lastActivityAt === 'number'
              && event.time - state.lastActivityAt < WAIT_CHUNK_THROTTLE_MS) {
              return state
            }
            return { ...state, phase: nextPhase, lastSeq: nextSeq, lastActivityAt: event.time }
          }
          if (event.type === 'tool/call' || event.type === 'tool/result') {
            return { ...state, phase: 'active', lastSeq: Math.max(state.lastSeq, event.seq), lastActivityAt: event.time }
          }
          if (event.type === 'assistant/message') {
            const provider = event.data?.message?.source?.provider
            const nonAcp = typeof provider === 'string' && provider !== '' ? !provider.startsWith('acp-') : state.nonAcp
            const blocks = event.data?.message?.content ?? EMPTY
            if (blocks.some(block => block?.type === 'tool-call')) {
              return { ...state, nonAcp, phase: 'active', lastSeq: Math.max(state.lastSeq, event.seq), lastActivityAt: event.time }
            }
            return nonAcp !== state.nonAcp ? { ...state, nonAcp } : state
          }
          return state
        }
        ctx.uiConversation.events.register({
          kind: 'acp-wait',
          target: 'chat',
          match: {
            'turn/start': waitMatch,
            'turn/end': waitMatch,
            'assistant/live-chunk': waitMatch,
            'assistant/message': waitMatch,
            'tool/call': waitMatch,
            'tool/result': waitMatch,
          },
          start: (_context, match) => ({
            turn: match.event.data.turn,
            phase: 'idle',
            lastSeq: match.event.seq,
            lastActivityAt: match.event.time,
            closed: false,
            nonAcp: false,
          }),
          update: (context, match) => waitUpdate(context.state, match.event),
          publication: match => match.event.type === 'assistant/live-chunk' ? 'animation-frame' : 'immediate',
          buildViewNode: context => {
            const current = context.current?.get('chat') ?? null
            const state = context.state
            const location = context.start?.location ?? context.matches[0]?.location
            const turnClosed = (location?.kind === 'turn' || location?.kind === 'step') && location.turn.status === 'closed'
            if (!state || state.closed || state.phase === 'idle' || turnClosed) {
              return current == null ? null : current.visibility === 'hidden' ? current : { ...current, visibility: 'hidden' }
            }
            const anchorSeq = Math.floor(state.lastSeq) + 0.9999
            const resolvedLocation = location ?? { kind: 'unresolved' }
            if (state.phase !== 'text' || state.nonAcp) {
              if (current && current.visibility === 'hidden' && current.groupTree === undefined) return current
              return {
                key: context.key,
                id: context.id,
                kind: 'acp-wait',
                target: 'chat',
                anchorSeq,
                location: resolvedLocation,
                visibility: 'hidden',
                data: state,
              }
            }
            if (current
              && current.visibility === 'visible'
              && current.groupTree === 'turn'
              && current.anchorSeq === anchorSeq
              && current.location === resolvedLocation
              && current.data === state) {
              return current
            }
            return {
              key: context.key,
              id: context.id,
              kind: 'acp-wait',
              target: 'chat',
              groupTree: 'turn',
              anchorSeq,
              location: resolvedLocation,
              visibility: 'visible',
              data: state,
            }
          },
        })

        function usePermissionHideMarker(active) {
          const ref = React.useRef(null)
          React.useLayoutEffect(() => {
            if (!active) return undefined
            const leftSlot = ref.current?.closest('[data-slot="conversation.input.left"]')
            const row = leftSlot?.parentElement?.parentElement
            if (!row) return undefined
            row.setAttribute('data-acp-permission-hidden-row', 'true')
            const permSlot = row.querySelector('[data-slot="conversation.input.permission"]')
            const permWrap = permSlot?.parentElement
            const syncEmpty = () => {
              if (!permWrap) return
              const planSlot = permWrap.querySelector('[data-slot="conversation.input.plan"]')
              if (planSlot && planSlot.childElementCount > 0) permWrap.removeAttribute('data-acp-perm-wrap-empty')
              else permWrap.setAttribute('data-acp-perm-wrap-empty', 'true')
            }
            let observedPlan = null
            const planMo = typeof MutationObserver === 'function' ? new MutationObserver(syncEmpty) : null
            const syncPlanObserver = () => {
              const nextPlan = permWrap?.querySelector('[data-slot="conversation.input.plan"]') ?? null
              if (nextPlan !== observedPlan) {
                planMo?.disconnect()
                observedPlan = nextPlan
                if (observedPlan) planMo?.observe(observedPlan, { childList: true })
              }
              syncEmpty()
            }
            syncPlanObserver()
            const wrapMo = permWrap && typeof MutationObserver === 'function' ? new MutationObserver(syncPlanObserver) : null
            wrapMo?.observe(permWrap, { childList: true })
            return () => {
              wrapMo?.disconnect()
              planMo?.disconnect()
              row.removeAttribute('data-acp-permission-hidden-row')
              permWrap?.removeAttribute('data-acp-perm-wrap-empty')
            }
          }, [active])
          return ref
        }

        function NativePermissionFallback({ sessionId }) {
          const provider = useNativeSelector(sessionId, snap => snap.data?.selected?.provider ?? '')
          const active = typeof provider === 'string' && provider.startsWith('acp-')
          const ref = usePermissionHideMarker(active)
          if (!active) return null
          return h('span', { ref, className: 'aw-acp-permission-guard', 'data-acp-permission-hidden': 'true', hidden: true, 'aria-hidden': true })
        }

        function NativePermissionGuard({ sessionId, useProjection }) {
          const useReadProjection = typeof useProjection === 'function' ? useProjection : () => undefined
          const modelSelection = projectedModelOf(useReadProjection('modelSelection'))
          const knownProvider = typeof modelSelection?.provider === 'string'
          const active = knownProvider && modelSelection.provider.startsWith('acp-')
          const ref = usePermissionHideMarker(active)
          if (knownProvider) {
            if (!active) return null
            return h('span', { ref, className: 'aw-acp-permission-guard', 'data-acp-permission-hidden': 'true', hidden: true, 'aria-hidden': true })
          }
          if (!sessionId) return null
          return h(NativePermissionFallback, { sessionId })
        }
        function parseJsonSafe(text) {
          if (typeof text !== 'string' || !text.trim().startsWith('{')) return null
          try {
            const parsed = JSON.parse(text)
            return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null
          } catch {
            return null
          }
        }

        function openSubagentAside(parentSessionId, childSessionId, mode = 'continuable') {
          const sidebar = ctx.get('sidebarRight')
          if (sidebar && typeof sidebar.openResource === 'function' && parentSessionId) {
            const query = new URLSearchParams({ parent: parentSessionId, mode })
            sidebar.openResource(`dsh-resource://subagentchat/session/${encodeURIComponent(childSessionId)}?${query}`, {
              kind: 'subagentchat',
              preferNewPane: true,
            })
            return
          }
          ctx.uiWorkspace.openSession(parentSessionId
            ? { parentSessionId, childSessionId, mode }
            : childSessionId)
        }


        const GREP_PATHS_PRIORITY = -5
        const ASK_QA_PRIORITY = -5

        function PreviewDisclosure({ title, text, className }) {
          const [open, setOpen] = React.useState(false)
          return h(DisclosureRow, {
            className, icon: h(IconChevronDownOutlineRegular, { size: 12 }), title, open,
            expandable: true, expandOnRowClick: true, keepContentWhenOpen: true, onToggle: () => setOpen(v => !v),
          }, h('pre', { className: 'aw-log aw-tech-b' }, text))
        }
        function findBaseToolView(key, self, minPriority) {
          let best
          for (const entry of ctx.slots.entries('tool.call.toolview')) {
            if (entry.options?.key !== key || entry.component === self) continue
            const priority = entry.options.priority ?? 0
            if (priority <= minPriority) continue
            if (best === undefined || priority < (best.options.priority ?? 0)) best = entry
          }
          return best
        }

        function createAsyncBundle(loadSyncFn, loadAsyncFn) {
          let ready = null
          let promise = null
          const listeners = new Set()
          const setReady = val => {
            if (!ready && val) ready = val
            return ready
          }
          return {
            get: () => ready,
            sync() {
              if (ready) return ready
              if (typeof require.syncChunk === 'function') return setReady(loadSyncFn())
              return null
            },
            load() {
              if (ready) return Promise.resolve(ready)
              if (!promise) {
                promise = loadAsyncFn().then(val => {
                  const built = setReady(val)
                  for (const fn of listeners) fn()
                  return built
                }).catch(err => {
                  promise = null
                  throw err
                })
              }
              return promise
            },
            subscribe(fn) {
              listeners.add(fn)
              return () => { listeners.delete(fn) }
            },
          }
        }

        function useLazyBundle(bundle, needed) {
          const [views, setViews] = React.useState(() => (needed ? (bundle.get() || bundle.sync()) : bundle.get()))
          React.useEffect(() => {
            if (!needed) return undefined
            const current = bundle.get()
            if (current) {
              setViews(prev => (prev === current ? prev : current))
              return undefined
            }
            let alive = true
            const onReady = () => {
              const next = bundle.get()
              if (alive && next) setViews(prev => (prev === next ? prev : next))
            }
            const off = bundle.subscribe(onReady)
            bundle.load().then(next => {
              if (alive && next) setViews(prev => (prev === next ? prev : next))
            }, () => {})
            return () => { alive = false; off() }
          }, [bundle, needed])
          return bundle.get() || views
        }

        const initShared = mod => {
          if (mod?.en && mod?.zh) registerChunkLocale(`${NS}:ext`, { en: mod.en, zh: mod.zh })
          return mod || {}
        }
        const sharedBundle = createAsyncBundle(
          () => initShared(require.syncChunk('./client.shared.js')),
          () => require.async('./client.shared.js').then(initShared),
        )
        const foldBundle = createAsyncBundle(
          () => require.syncChunk('./client.fold.js'),
          () => require.async('./client.fold.js'),
        )

        function makeOpenFile(targetSessionId, cwd, hostId) {
          const sidebar = ctx.get('sidebarRight')
          if (!sidebar || !targetSessionId) return undefined
          return (path, opts) => {
            if (typeof path !== 'string' || !path.trim()) return
            const resolvedHost = opts?.hostId ?? hostId ?? resolveSessionHostId(targetSessionId)
            const openWith = foldMod => {
              if (!foldMod?.fileAddressFor) return
              const uri = foldMod.fileAddressFor(targetSessionId, cwd, path, resolvedHost)
              try { sidebar.openResource(uri, Number.isInteger(opts?.line) && opts.line > 0 ? { params: { line: opts.line } } : undefined) } catch {}
            }
            const ready = foldBundle.get() || foldBundle.sync()
            if (ready) openWith(ready)
            else void foldBundle.load().then(openWith, () => {})
          }
        }

        const noticeBundle = createAsyncBundle(
          () => require.syncChunk('./client.notice.js')?.createAcpEventNotice?.({ ctx, useT, useDiffLabels, shallowEqual })?.AcpEventNotice ?? null,
          () => require.async('./client.notice.js').then(mod => mod?.createAcpEventNotice?.({ ctx, useT, useDiffLabels, shallowEqual })?.AcpEventNotice ?? null),
        )
        function AcpEventNoticeSlot(props) {
          const Comp = useLazyBundle(noticeBundle, true)
          if (Comp) return h(Comp, props)
          if (typeof props.renderFactorySlot === 'function' && props.defaultModel && props.node) {
            return props.renderFactorySlot('conversation.chat.event-notice.shell', {
              role: props.role, node: props.node, model: props.defaultModel,
              disclosure: props.disclosure, inBatch: props.inBatch,
            })
          }
          return null
        }

        const initQa = mod => (mod?.createQaViews
          ? mod.createQaViews({
            ctx, useT, PreviewDisclosure, findBaseToolView, askPriority: ASK_QA_PRIORITY,
          })
          : null)
        const qaBundle = createAsyncBundle(
          () => { sharedBundle.sync(); return initQa(require.syncChunk('./client.qa.js')) },
          () => Promise.all([sharedBundle.load(), require.async('./client.qa.js')]).then(([, mod]) => initQa(mod)),
        )
        function useQaViews() {
          return useLazyBundle(qaBundle, true)
        }

        const AcpQuestionReplyView = memoComp(function AcpQuestionReplyView(props) {
          const views = useQaViews()
          const localeRev = React.useSyncExternalStore(
            listener => ctx.locale.subscribe(listener),
            () => ctx.locale.getSnapshot()?.revision ?? 0,
          )
          const fallback = React.useMemo(() => {
            if (views?.QuestionReplyView) return null
            const entry = ctx.slots.entries?.('conversation.chat.node')?.find(
              item => item.options?.key === 'question-reply' && (item.options?.priority ?? 0) >= 0 && item.component !== AcpQuestionReplyView,
            )
            if (!entry) return null
            const injectFn = entry.inject ?? entry.options?.inject
            const injected = typeof injectFn === 'function' ? injectFn(props.sessionId) : undefined
            const baseLocale = entry.locale ?? entry.options?.locale ?? 'question'
            const boundT = ctx.locale.bind(baseLocale)
            return { comp: entry.component, extra: { ...(injected && typeof injected === 'object' ? injected : undefined), t: (key, params) => boundT(key, params) } }
          }, [views, props.sessionId, localeRev])
          if (views?.QuestionReplyView) return h(views.QuestionReplyView, props)
          return fallback ? h(fallback.comp, { ...props, ...fallback.extra }) : null
        })

        function AcpAskQuestionRow(props) {
          const views = useQaViews()
          const localeRev = React.useSyncExternalStore(
            listener => ctx.locale.subscribe(listener),
            () => ctx.locale.getSnapshot()?.revision ?? 0,
          )
          const fallback = React.useMemo(() => {
            if (views?.AskQuestionRow) return null
            const base = findBaseToolView('ask_user_question', AcpAskQuestionRow, ASK_QA_PRIORITY)
            if (!base) return null
            const injectFn = base.inject ?? base.options?.inject
            const injected = typeof injectFn === 'function' ? injectFn(props.sessionId) : undefined
            const baseLocale = base.locale ?? base.options?.locale ?? 'conversation'
            const boundT = ctx.locale.bind(baseLocale)
            return { comp: base.component, extra: { ...(injected && typeof injected === 'object' ? injected : undefined), t: (key, params) => boundT(key, params) } }
          }, [views, props.sessionId, localeRev])
          if (views?.AskQuestionRow) return h(views.AskQuestionRow, { ...props, selfComp: AcpAskQuestionRow })
          return fallback ? h(fallback.comp, { ...props, ...fallback.extra }) : null
        }

        const initTrace = (foldMod, traceMod) => traceMod.createTraceViews({
          EMPTY, ACTIVE_RUN, DOT, TOOL_DOT, PLAN_DOT,
          t, useT, useDiffLabels, useToolLabels, stateText, api, prefStore,
          useNative,
          Json, NativeSelect, PreviewDisclosure, useQaViews,
          firstText, extractIssueText, cancelCauseText,
          foldMod,
        })
        const traceBundle = createAsyncBundle(
          () => { sharedBundle.sync(); return initTrace(foldBundle.sync(), require.syncChunk('./client.trace.js')) },
          () => Promise.all([sharedBundle.load(), foldBundle.load(), require.async('./client.trace.js')]).then(([, foldMod, traceMod]) => initTrace(foldMod, traceMod)),
        )

        function LazyNativeTrace(props) {
          const views = useLazyBundle(traceBundle, true)
          return views?.NativeTrace ? h(views.NativeTrace, props) : null
        }
        function NativeNode(props) {
          return h(LazyNativeTrace, {
            sessionId: props.sessionId, openFile: props.openFile, ...props.node.data,
            collapsible: true, defaultOpen: !props.node.data.messageId,
          })
        }

        const initWorkbench = (traceViews, wbMod) => wbMod.createWorkbenchViews({
          ctx, EMPTY, CONNECTED,
          t, useT, useDiffLabels, api,
          confirmStore, finishConfirm, askConfirm,
          getArchivedSet, useArchivedSessionIds,
          shallowEqual, registerAcpPending, publishedAcpPending, useCommandScope,
          nativeSource, useNative, useNativeSelector,
          NativeSelect, makeOpenFile, projectedModelOf,
          extractIssueText, isBypassOrFullAccessMode, formatCompactDuration,
          traceViews,
        })
        const workbenchBundle = createAsyncBundle(
          () => {
            sharedBundle.sync()
            return initWorkbench(traceBundle.sync(), require.syncChunk('./client.workbench.js'))
          },
          () => Promise.all([
            sharedBundle.load(), traceBundle.load(),
            require.async('./client.workbench.js'),
          ]).then(([, tv, wbMod]) => initWorkbench(tv, wbMod)),
        )

        const useAlwaysNeeded = () => true
        function makeLazySlot(bundle, key, useNeeded = useAlwaysNeeded) {
          return function LazySlot(props) {
            const needed = useNeeded(props)
            const views = useLazyBundle(bundle, needed)
            return needed && views?.[key] ? h(views[key], props) : null
          }
        }
        function makeSyncableSlot(bundle, key) {
          function AsyncSlot(props) {
            const views = useLazyBundle(bundle, true)
            return views?.[key] ? h(views[key], props) : null
          }
          return function SyncableSlot(props) {
            if (typeof require.syncChunk === 'function') {
              const views = bundle.sync()
              return views?.[key] ? views[key](props) : null
            }
            return h(AsyncSlot, props)
          }
        }

        const useConfirmNeeded = () => Boolean(React.useSyncExternalStore(
          fn => { confirmStore.listeners.add(fn); return () => confirmStore.listeners.delete(fn) },
          () => confirmStore.current,
        ))
        const useCliMenuNeeded = props => useNativeSelector(
          props.sessionId,
          snap => Boolean(snap.data?.providers.find(p => p.route === snap.data.selected?.provider)),
        )
        const useCliOverlayNeeded = props => useNativeSelector(
          props.sessionId,
          snap => Boolean(snap.optionsRoute && snap.data?.providers.find(p => p.route === snap.data.selected?.provider && p.route === snap.optionsRoute)),
        )
        const useAcpModelNeeded = props => {
          const useReadProjection = typeof props.useProjection === 'function' ? props.useProjection : () => undefined
          const selection = projectedModelOf(useReadProjection('modelSelection'))
          return !selection?.provider || selection.provider.startsWith('acp-')
        }
        const useChildHeaderNeeded = props => {
          const useReadSession = typeof props.useSession === 'function' ? props.useSession : () => undefined
          const address = useReadSession(snapshot => snapshot?.subagent?.address)
          const useReadSessions = typeof props.useSessions === 'function' ? props.useSessions : () => undefined
          const meta = useReadSessions(s => (s?.id === props.sessionId ? { parentId: s.parentId, isSubagent: s.isSubagent } : null))
          return Boolean(address?.parentSessionId || meta?.parentId || meta?.isSubagent)
        }
        const useNativeDockNeeded = props => {
          const canWrite = props.useAccess('session/prompt')
          const archivedIds = useArchivedSessionIds()
          const modelSelection = projectedModelOf(typeof props.useProjection === 'function' ? props.useProjection('modelSelection') : undefined)
          const modelKey = modelSelection ? `${modelSelection.provider ?? ''}/${modelSelection.model ?? ''}` : undefined
          const view = useNative(props.sessionId, modelKey)
          const data = view.data
          const sessions = data?.sessions ?? EMPTY
          const hasOwn = sessions.some(s => s.native.sessionId === props.sessionId && s.interactions.some(item => !(registerAcpPending && publishedAcpPending.has(`acp:${props.sessionId}:${item.id}`))))
          const provider = data?.providers.find(p => p.route === data.selected?.provider)
          const binding = provider ? sessions.findLast(s => s.native.sessionId === props.sessionId && s.native.route === provider.route && !s.native.retired) : null
          useCommandScope(props.sessionId, canWrite && data?.status === 'idle' && !view.error && binding?.state === 'idle' && !binding.archived ? binding.id : null, data?.commandStamp, provider?.label)
          const hasChildren = sessions.some(s => s.native.sessionId !== props.sessionId && !s.native.retired && !s.archived && !archivedIds.has(s.native.sessionId) && s.interactions.length > 0)
          const hasNotices = Boolean(binding && !binding.archived && data.noticeFeed?.externalId === binding.id && data.noticeFeed.remoteId === binding.remoteId && data.noticeFeed.items.length)
          const hasRetry = Boolean(binding && !binding.archived && binding.state === 'running' && binding.retryStatus)
          return hasOwn || hasChildren || hasNotices || hasRetry || Boolean(view.error)
        }
        const useTurnReplyNeeded = props => {
          const steps = (props.turn?.steps ?? EMPTY).map(step => step.data.get('assistant-step')).filter(Boolean)
          const hasAcpStep = steps.some(step => step.finalNode?.source?.provider?.startsWith('acp-'))
          const turnNo = props.turn?.turn
          const hasNativeTurn = useNativeSelector(
            props.sessionId,
            snap => Boolean(snap.data?.sessions.some(s => s.native?.sessionId === props.sessionId && s.native.runs.some(r => r.turn === turnNo))),
          )
          return hasAcpStep || hasNativeTurn
        }

        let toolsBundle = null
        const LazyGrepPathsRow = makeSyncableSlot({
          get: () => toolsBundle.get(),
          sync: () => toolsBundle.sync(),
          load: () => toolsBundle.load(),
          subscribe: fn => toolsBundle.subscribe(fn),
        }, 'GrepPathsRow')

        const initTools = toolsMod => toolsMod.createToolsViews({
          ctx, EMPTY, ACTIVE_RUN,
          useT, useDiffLabels, useToolLabels, localeSnapshot, api, askConfirm, prefStore, settle,
          useNative, useNativeSelector, nativeSource, shallowEqual,
          makeOpenFile, firstText, extractIssueText, firstNonEmptyLine, cancelCauseText, stopReasonText,
          parseJsonSafe, openSubagentAside, isPlainObj, formatCompactDuration,
          sessionBackgroundBinding, sessionBackgroundTasks, isLiveBgTask, orderBackgroundTasks,
          LazyNativeTrace, findBaseToolView, GREP_PATHS_PRIORITY, grepSelfSlot: LazyGrepPathsRow,
        })
        toolsBundle = createAsyncBundle(
          () => { sharedBundle.sync(); return initTools(require.syncChunk('./client.tools.js')) },
          () => Promise.all([sharedBundle.load(), require.async('./client.tools.js')]).then(([, mod]) => initTools(mod)),
        )

        const LazyConfirmModal = makeLazySlot(workbenchBundle, 'ConfirmModal', useConfirmNeeded)
        const LazyCliMenuOption = makeLazySlot(workbenchBundle, 'CliMenuOption', useCliMenuNeeded)
        const LazyCliSettingsOverlay = makeLazySlot(workbenchBundle, 'CliSettingsOverlay', useCliOverlayNeeded)
        const LazyNativeModelControls = makeLazySlot(workbenchBundle, 'NativeModelControls', useAcpModelNeeded)
        const LazyNativeContextRing = makeLazySlot(workbenchBundle, 'NativeContextRing', useAcpModelNeeded)
        const LazyAcpComposerInteraction = makeLazySlot(workbenchBundle, 'AcpComposerInteraction')
        const LazyNativeDock = makeLazySlot(workbenchBundle, 'NativeDock', useNativeDockNeeded)
        const LazyChildSubagentHeaderAction = makeLazySlot(workbenchBundle, 'ChildSubagentHeaderAction', useChildHeaderNeeded)
        const LazyAcpBackgroundTaskContent = makeLazySlot(toolsBundle, 'AcpBackgroundTaskContent')
        const LazyAcpWaitNode = makeLazySlot(toolsBundle, 'AcpWaitNode')
        const LazyAcpTurnReplyToggle = makeLazySlot(toolsBundle, 'AcpTurnReplyToggle', useTurnReplyNeeded)
        const LazyCustomToolRow = makeSyncableSlot(toolsBundle, 'AcpCustomToolRow')

        ctx.effect(() => {
          if (typeof document === 'undefined') return () => {}
          const onLocalFileLinkClick = event => {
            if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            const link = event.target instanceof Element ? event.target.closest('a[href]') : null
            if (!link) return
            const rawHref = link.getAttribute('href')
            if (typeof rawHref !== 'string' || !/^file:/iu.test(rawHref)) return
            const host = link.closest('[data-chat-session-id]')
            const sessionId = host?.getAttribute('data-chat-session-id')
            if (!sessionId) return
            const openFile = makeOpenFile(sessionId, '')
            if (!openFile) return
            event.preventDefault()
            const openParsed = foldMod => {
              const parsed = foldMod?.parseLocalFileUrl?.(rawHref)
              if (parsed) openFile(parsed.path, parsed.line === undefined ? undefined : { line: parsed.line })
            }
            const ready = foldBundle.get() || foldBundle.sync()
            if (ready) openParsed(ready)
            else void foldBundle.load().then(openParsed, () => {})
          }
          document.addEventListener('click', onLocalFileLinkClick)
          return () => document.removeEventListener('click', onLocalFileLinkClick)
        }, 'acp-workbench: local file links')

        ctx.slots.inject('conversation.input.model.options', () => ctx.slots.register({ name: 'conversation.input.model.options', id: 'acp-settings', order: 40 }, LazyCliMenuOption))
        ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({ name: 'conversation.input.overlay', id: 'acp-settings', order: 40 }, LazyCliSettingsOverlay))
        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({ name: 'conversation.input.left', id: 'acp-permission-guard', order: -100 }, NativePermissionGuard))
        ctx.slots.inject('conversation.input.right', () => ctx.slots.register({ name: 'conversation.input.right', id: 'acp-model-controls', order: 900 }, LazyNativeModelControls))
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({ name: 'conversation.composer.dock', id: 'acp-context-ring', order: 2500 }, LazyNativeContextRing))
        ctx.slots.inject('conversation.composer', () => ctx.slots.register({
          name: 'conversation.composer',
          priority: 0,
          select: ({ pendingInteraction }) => (pendingInteraction?.acpInteraction === true ? pendingInteraction : null),
          locale: NS,
        }, LazyAcpComposerInteraction))
        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({ name: 'conversation.input.dock', id: 'acp-native', order: 40 }, LazyNativeDock))
        ctx.slots.inject('conversation.session.header.actions', () => ctx.slots.register({ name: 'conversation.session.header.actions', id: 'acp-child-archive', order: 6, locale: NS }, LazyChildSubagentHeaderAction))
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({ name: 'shell.overlay', id: 'acp-workbench.confirm', locale: NS }, LazyConfirmModal))
        const FORGE_ENV_SLOT = 'conversation.session.panel.environment.row'
        const FORGE_CONN_ID = 'forge.connection'
        const isSubagentSessionId = sessionId => {
          if (!sessionId) return false
          if (ctx.sessions?.subagentAddress?.(sessionId) !== undefined) return true
          return ctx.sessions?.list?.getSnapshot?.()?.byId?.[sessionId]?.origin === 'subagent'
        }
        function ForgeConnectionGuard(props) {
          const { original, hidden, ...rest } = props
          if (hidden || !original) return null
          return h(original, rest)
        }
        ctx.slots.inject(FORGE_ENV_SLOT, () => {
          let dispose
          let base
          const sync = () => {
            const entries = ctx.slots.entries?.(FORGE_ENV_SLOT) ?? []
            const next = entries.find(entry => entry.options?.id === FORGE_CONN_ID && entry.component !== ForgeConnectionGuard)
            if (next === base) return
            const prevDispose = dispose
            dispose = undefined
            base = next
            prevDispose?.()
            if (base !== next || !base) return
            const original = base.component
            dispose = ctx.slots.register({
              name: FORGE_ENV_SLOT,
              id: FORGE_CONN_ID,
              priority: -10,
              order: base.options?.order,
              locale: base.locale ?? base.options?.locale,
              inject: sessionId => (
                isSubagentSessionId(sessionId)
                  ? { hidden: true }
                  : { ...base.inject?.(sessionId), original }
              ),
            }, ForgeConnectionGuard)
          }
          const unsubscribe = typeof ctx.slots.subscribe === 'function' ? ctx.slots.subscribe(FORGE_ENV_SLOT, sync) : () => {}
          sync()
          return () => {
            unsubscribe()
            dispose?.()
          }
        })
        ctx.inject(['sessionPanelActivities'], scope => scope.effect(() => scope.sessionPanelActivities?.register?.({
          id: 'acp-background-tasks',
          order: 305,
          title: () => t('bgTasks'),
          observe(sessionId) {
            const source = nativeSource(sessionId)
            let previous = EMPTY, previousExternal = null, previousLocale = -1, activities = EMPTY
            return {
              subscribe(listener) {
                const offSource = source.subscribe(listener)
                const offLocale = ctx.locale.subscribe(listener)
                return () => { offSource(); offLocale() }
              },
              getSnapshot: () => {
                const snapData = source.getSnapshot().data
                const binding = sessionBackgroundBinding(snapData, sessionId)
                const tasks = Array.isArray(binding?.backgroundTasks) && binding.backgroundTasks.length ? binding.backgroundTasks : EMPTY
                const externalId = binding?.id ?? null
                const rev = ctx.locale.getSnapshot().revision
                if (tasks !== previous || externalId !== previousExternal || rev !== previousLocale) {
                  previous = tasks
                  previousExternal = externalId
                  previousLocale = rev
                  activities = orderBackgroundTasks(tasks).map(task => {
                    const live = isLiveBgTask(task)
                    const command = task.command || task.label
                    const kindLabel = bgTaskKindLabel(task.kind, t)
                    const statusText = bgTaskStatusLabel(task, t)
                    const description = [
                      kindLabel,
                      task.subActivity ? t('bgTaskSubStep', { step: task.subActivity }) : '',
                      task.taskId || '',
                      command !== task.label ? command : '',
                    ].filter(Boolean)
                    const startMs = Number.isFinite(task.startedAt) ? task.startedAt : undefined
                    const endMs = Number.isFinite(task.finishedAt) ? task.finishedAt : undefined
                    const durationMs = !live && startMs !== undefined && endMs !== undefined ? Math.max(0, endMs - startMs) : undefined
                    return {
                      id: task.id,
                      status: bgTaskActivityStatus(task),
                      text: task.label || command || task.id,
                      time: live ? startMs : (endMs ?? startMs ?? null),
                      weight: live ? undefined : 0,
                      action: { kind: 'expand' },
                      onStop: task.status === 'running' && externalId
                        ? async () => {
                          try {
                            await api({ action: 'native-task-stop', dshSessionId: sessionId, externalId, itemId: task.id, mode: 'auto' })
                            void source.refresh()
                            return true
                          } catch {
                            return false
                          }
                        }
                        : undefined,
                      details: {
                        title: task.label || command || task.id,
                        statusText,
                        description: description.length ? description : undefined,
                        usage: durationMs !== undefined ? { durationMs } : undefined,
                      },
                    }
                  })
                }
                return activities
              },
            }
          },
        })))
        ctx.slots.inject('conversation.session.panel.activity.icon', () => ctx.slots.register({
          name: 'conversation.session.panel.activity.icon', key: 'acp-background-tasks',
        }, () => h(IconClockOutlineRegular, { size: 16, 'aria-hidden': true })))
        ctx.slots.inject('conversation.session.panel.activity.item.content', () => ctx.slots.register({
          name: 'conversation.session.panel.activity.item.content', key: 'acp-background-tasks', locale: NS,
        }, LazyAcpBackgroundTaskContent))
        ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({ name: 'conversation.chat.node', key: 'acp-run' }, NativeNode))
        ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({ name: 'conversation.chat.node', key: 'acp-wait' }, LazyAcpWaitNode))
        ctx.slots.inject('conversation.chat.event-notice', () => ctx.slots.register({
          name: 'conversation.chat.event-notice',
          priority: -10,
          locale: NS,
          select: selectAcpDeliveryNotice,
        }, AcpEventNoticeSlot))
        ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({
          name: 'conversation.chat.node',
          key: 'question-reply',
          priority: ASK_QA_PRIORITY,
          locale: NS,
          inject: sessionId => ({ sessionId }),
        }, AcpQuestionReplyView))
        ctx.slots.inject('conversation.chat.turnTail', () => ctx.slots.register({ name: 'conversation.chat.turnTail', id: 'acp-reply-collapse', order: 10, locale: NS, inject: sessionId => ({ sessionId }) }, LazyAcpTurnReplyToggle))
        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({ name: 'tool.call.toolview', key: 'grep', priority: GREP_PATHS_PRIORITY, locale: 'conversation' }, LazyGrepPathsRow))
        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({ name: 'tool.call.toolview', key: 'ask_user_question', priority: ASK_QA_PRIORITY, locale: NS }, AcpAskQuestionRow))
        for (const [key, priority] of Object.entries(ACP_TOOLVIEW_PRIORITIES)) {
          ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({ name: 'tool.call.toolview', key, priority, locale: NS }, LazyCustomToolRow))
        }

        const pageBundle = createAsyncBundle(
          () => {
            sharedBundle.sync()
            return require.syncChunk('./client.page.js').createPage({
              ctx, EMPTY, useT, useDiffLabels, useOnline, subscribeLive, api, askConfirm, providerVisibleModels, Json, NativeSelect, knownMcpServers: () => [...seenMcpServers],
            }).Page
          },
          () => Promise.all([
            sharedBundle.load(),
            require.async('./client.page.js'),
          ]).then(([, mod]) => mod.createPage({
            ctx, EMPTY, useT, useDiffLabels, useOnline, subscribeLive, api, askConfirm, providerVisibleModels, Json, NativeSelect, knownMcpServers: () => [...seenMcpServers],
          }).Page),
        )
        function PageLoader(props) {
          const tt = useT()
          const [Comp, setComp] = React.useState(() => pageBundle.get())
          const [failed, setFailed] = React.useState(false)
          React.useEffect(() => {
            if (failed) return undefined
            const ready = pageBundle.get()
            if (ready) { setComp(() => ready); return undefined }
            let alive = true
            const off = pageBundle.subscribe(() => { const c = pageBundle.get(); if (alive && c) setComp(() => c) })
            pageBundle.load().then(c => { if (alive) setComp(() => c) }, () => { if (alive) setFailed(true) })
            return () => { alive = false; off() }
          }, [failed])
          if (Comp) return h(Comp, props)
          return h('div', { className: 'acpw aw-page' }, h('div', { className: 'aw-page-inner' },
            failed ? h(Button, { type: 'button', onClick: () => setFailed(false) }, tt('retryPage'))
              : h('p', { className: 'aw-empty', role: 'status' }, tt('loading'))))
        }
        function LazyPage(props) {
          if (typeof require.syncChunk === 'function') {
            const Comp = pageBundle.sync()
            return Comp ? Comp(props) : null
          }
          const Comp = pageBundle.get()
          if (Comp) return h(Comp, props)
          return h(PageLoader, props)
        }

        ctx.slots.inject('main', () => ctx.slots.register({ name: 'main', key: NS, locale: NS }, LazyPage))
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
        const navBus = getPanelNavBus()
        if (navBus) {
          const unsubNav = navBus.subscribe(NS, () => {
            ctx.get?.('layout')?.selectPanel?.(NS)
            return true
          })
          const pendingNav = navBus.peek(NS)
          if (pendingNav && Date.now() - pendingNav.ts < 15000) ctx.get?.('layout')?.selectPanel?.(NS)
          ctx.effect(() => unsubNav, 'acp-workbench: panel-nav')
        }
        function Icon({ size = 16 }) {
          return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.45, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
            h('path', { d: 'M8.5 3v4.5M15.5 3v4.5M5.5 7.5h13v3a6.5 6.5 0 0 1-13 0zM12 17v4' }))
        }
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: NS, order: 46, locale: NS, label: () => t('panel') }, Icon))

        ctx.inject?.(['chatToolHighlights'], scope => {
          const reg = scope.chatToolHighlights
          if (typeof reg?.register !== 'function') return
          const settled = b => Boolean(b && 'kind' in b && !b.isError)
          const parseArgsObj = b => {
            const raw = b?.call?.argsRaw ?? b?.argsRaw
            if (typeof raw === 'string' && raw.trim()) {
              const obj = parseJsonSafe(raw)
              if (obj) return obj
            }
            return {}
          }
          const readText = b => (Array.isArray(b?.content)
            ? b.content.filter(c => c?.type === 'text' && typeof c.text === 'string').map(c => c.text).join('\n')
            : '')
          const extractSpawn = ({ block, locale }) => {
            if (!settled(block)) return null
            const args = parseArgsObj(block)
            const payload = parseJsonSafe(readText(block))
            const childSid = firstText(payload?.sessionId, payload?.childSessionId, payload?.agentSessionId) || ''
            const name = firstText(args.name, args.label, payload?.name, payload?.label) || ''
            const provider = firstText(args.provider, payload?.provider) || ''
            const target = name || provider
            const isZh = locale === 'zh'
            return {
              id: `acp:spawn:${block.callId}`,
              dedupeKey: 'builtin:subagents',
              priority: 2,
              tone: 'neutral',
              icon: 'agent',
              label: target ? `${isZh ? '分派代理' : 'Spawned'} · ${target}` : (isZh ? '分派子代理' : 'Spawned agent'),
              detail: [name, provider, firstText(args.model)].filter(Boolean).join(' · ') || undefined,
              callId: block.callId,
              onActivate: ({ sessionId, revealCall }) => {
                if (childSid) openSubagentAside(sessionId, childSid)
                else revealCall(block.callId)
              },
            }
          }
          const extractInterrupt = ({ block, locale }) => {
            if (!settled(block)) return null
            const args = parseArgsObj(block)
            const payload = parseJsonSafe(readText(block))
            const target = firstText(args.agent, payload?.agent, payload?.name) || ''
            const isZh = locale === 'zh'
            return {
              id: `acp:int:${block.callId}`,
              dedupeKey: 'builtin:agent-interrupt',
              priority: 2,
              tone: 'warning',
              icon: 'agent',
              label: target ? `${isZh ? '中断代理' : 'Interrupted'} · ${target}` : (isZh ? '中断子代理' : 'Interrupted agent'),
              detail: target || undefined,
              callId: block.callId,
            }
          }
          const extractSend = ({ block, locale }) => {
            if (!settled(block)) return null
            const args = parseArgsObj(block)
            const target = firstText(args.agent, args.target, args.recipient) || ''
            const isZh = locale === 'zh'
            return {
              id: `acp:send:${block.callId}`,
              dedupeKey: 'builtin:agent-send',
              priority: 2,
              tone: 'neutral',
              icon: 'message',
              label: target ? `${isZh ? '发送消息' : 'Sent message'} → ${target}` : (isZh ? '发送跨代理消息' : 'Sent agent message'),
              detail: firstText(args.message) || undefined,
              callId: block.callId,
            }
          }
          for (const [tool, fn] of [
            ['spawn_agent', extractSpawn],
            ['mcp__dsh_agents__spawn_agent', extractSpawn],
            ['interrupt_agent', extractInterrupt],
            ['mcp__dsh_agents__interrupt_agent', extractInterrupt],
            ['mcp__dsh_agents__send_message', extractSend],
          ]) {
            scope.effect(() => reg.register(tool, fn), `acp-workbench: highlight ${tool}`)
          }
          if (typeof reg.registerNode === 'function') {
            const BG_DONE_RE = /^Subagent\s+(.+?)\s+\(([^)]+)\)\s+finished its pending background work/iu
            const BG_TIMEOUT_RE = /^Subagent\s+(.+?)\s+\(([^)]+)\)\s+ended an earlier turn with pending\s+/iu
            const FOLLOWUP_RE = /^DSH accepted follow-up\s+\S+\s+for ACP agent\s+([^.\r\n]+)/iu
            scope.effect(() => reg.registerNode('context', ({ node, locale }) => {
              const data = node?.data
              if (!data || data.source?.kind !== 'acp-delivery') return null
              const text = Array.isArray(data.content)
                ? data.content.filter(c => c?.type === 'text' && typeof c.text === 'string').map(c => c.text).join('\n').trim()
                : ''
              const isZh = locale === 'zh'
              const timeoutM = BG_TIMEOUT_RE.exec(text)
              if (timeoutM) {
                const slug = timeoutM[1].trim()
                const sid = timeoutM[2].trim()
                return {
                  id: `acp:ctx:${node.key}`,
                  dedupeKey: 'ctx:acp-timeout',
                  priority: 0,
                  tone: 'warning',
                  icon: 'warning',
                  label: `${isZh ? 'ACP 等待超时' : 'ACP timed out'} · ${slug}`,
                  detail: firstText(data.source?.summary) || undefined,
                  nodeKey: node.key,
                  onActivate: ({ sessionId, revealNode }) => (sid ? openSubagentAside(sessionId, sid) : revealNode(node.key)),
                }
              }
              const doneM = BG_DONE_RE.exec(text)
              if (doneM) {
                const slug = doneM[1].trim()
                const sid = doneM[2].trim()
                return {
                  id: `acp:ctx:${node.key}`,
                  dedupeKey: 'ctx:acp-done',
                  priority: 2,
                  tone: 'neutral',
                  icon: 'agent',
                  label: `${isZh ? 'ACP 已完成' : 'ACP done'} · ${slug}`,
                  detail: firstText(data.source?.summary) || undefined,
                  nodeKey: node.key,
                  onActivate: ({ sessionId, revealNode }) => (sid ? openSubagentAside(sessionId, sid) : revealNode(node.key)),
                }
              }
              const qM = FOLLOWUP_RE.exec(text)
              if (qM) {
                const slug = qM[1].trim()
                return {
                  id: `acp:ctx:${node.key}`,
                  dedupeKey: 'ctx:acp-queued',
                  priority: 2,
                  tone: 'neutral',
                  icon: 'message',
                  label: `${isZh ? 'ACP 已排队' : 'ACP queued'} · ${slug}`,
                  detail: firstText(data.source?.summary) || undefined,
                  nodeKey: node.key,
                }
              }
              return {
                id: `acp:ctx:${node.key}`,
                dedupeKey: 'ctx:acp-notice',
                priority: 2,
                tone: 'neutral',
                icon: 'agent',
                label: isZh ? 'ACP 通知' : 'ACP notice',
                detail: firstText(data.source?.summary) || undefined,
                nodeKey: node.key,
              }
            }), 'acp-workbench: highlight context acp-delivery')
          }
        })
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `.acpw{box-sizing:border-box;min-width:0;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
[data-subagent-row]>[data-row-part=body]:has(.aw-sp-meta){align-items:flex-start;height:auto;padding:4px 0}
[data-subagent-row]>[data-row-part=body]:has(.aw-sp-meta)>[data-row-part=icon]{height:20px}
.aw-page{container-type:inline-size;display:flex;flex-direction:column;height:100%;min-height:0;overflow-y:auto;overscroll-behavior:contain;background:var(--dsw-alias-bg-base)}
.aw-page-inner{display:flex;flex-direction:column;gap:20px;width:100%;max-width:calc(960px + 2 * clamp(24px,4vw,48px));margin:0 auto;padding:28px clamp(24px,4vw,48px) 48px}
[data-platform=darwin] .aw-page-inner{padding-top:calc(28px + var(--dsh-frame-top-clearance,0px))}
@media (max-width:768px){.aw-page-inner,[data-platform=darwin] .aw-page-inner{padding:8px 16px calc(36px + env(safe-area-inset-bottom,0px));gap:14px}}
.aw-empty{padding:24px 12px;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:12px}
/* The host meter is a dock sibling, not a slot entry. Leave an open native details panel anchored until it closes. */[data-composer-dock]:has(.aw-ctx-root)>span[style*="--dsh-context-"]:not(:has(button[aria-expanded=true])),[data-composer-dock]:has(>span[style*="--dsh-context-"] button[aria-expanded=true]) .aw-ctx-root{display:none}
.aw-acp-permission-guard{display:none!important}
[data-acp-permission-hidden-row] [data-slot="conversation.input.permission"]{display:none!important}
[data-acp-permission-hidden-row] [data-acp-perm-wrap-empty]{display:none}` },
    },
  }),
})
