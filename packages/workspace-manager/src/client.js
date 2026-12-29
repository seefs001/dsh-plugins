window.__ModuleLoader__.load({
  id: 'dsh-workspace-manager',
  factory(require) {
    const React = require('react')
    const {
      Button, Input, Modal, Tag, Toast, Tooltip,
      IconCheckOutlineRegular, IconCloseOutlineRegular, IconFolderOpenOutlineRegular,
      IconPlusOutlineRegular, IconProjectAddOutlineRegular, IconSearchOutlineRegular,
      IconTrashOutlineRegular, IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'workspace-manager'

    const EN = {
      panel: 'Workspace manager',
      description: 'Inspect saved workspace directories and remove stale records while keeping disk files and sessions intact.',
      scan: 'Check directories',
      scanning: 'Checking…',
      cleanup: 'Clean up invalid ({n})',
      cleanupIdle: 'Clean up invalid',
      cleanupHint: 'Disconnected external drives can appear missing. Verify paths before confirming removal.',
      search: 'Search workspace name or path…',
      empty: 'No saved workspaces yet.',
      emptyHint: 'Workspaces you open in DSH will appear here.',
      noMatches: 'No workspaces match the current filter.',
      resetFilters: 'Reset filters',
      loading: 'Loading workspaces…',
      remove: 'Remove',
      removeSelected: 'Remove selected ({n})',
      cancel: 'Cancel',
      confirmTitle: 'Remove workspace?',
      confirmManyTitle: 'Remove {n} invalid workspaces?',
      confirmSelectedTitle: 'Remove {n} selected workspaces?',
      confirmOne: 'Remove workspace “{title}”? Disk files and sessions are kept.',
      confirmMany: 'These {n} workspace records point to missing or non-directory paths. Disk files and sessions are kept.',
      confirmSelected: 'Remove these {n} selected workspace records? Disk files and sessions are kept.',
      confirmDriveNote: 'Disconnected external drives can also report as missing; double-check each path below.',
      filterAll: 'All',
      filterHealthy: 'Available',
      filterInvalid: 'Invalid',
      filterUnavailable: 'Unverified',
      sortLabel: 'Sort by',
      sortStatus: 'Status (issues first)',
      sortName: 'Name',
      sortSessions: 'Most sessions',
      selectAll: 'Select only shown',
      clearSelection: 'Clear',
      selectedCount: '{n} selected',
      selectedScope: 'Selected: {visible} shown, {hidden} hidden',
      removeVisible: 'Remove shown selection ({n})',
      removeIncludingHidden: 'Remove all selected, including hidden ({n})',
      copyPath: 'Copy path',
      copied: 'Copied',
      directory: 'Directory exists',
      missing: 'Missing',
      'not-directory': 'Not a directory',
      unavailable: 'Unverified',
      unchecked: 'Not checked',
      sessions: '{n} sessions',
      sessionOne: '1 session',
      removed: 'Removed {n} workspace records.',
      noneInvalid: 'All checked workspace directories exist.',
      skipped: '{n} entries could not be verified or changed and were kept.',
      scanFailed: 'Could not check directories',
      removeFailed: 'Could not remove these records:',
      listFailed: 'Could not load workspaces',
      invalidFound: '{n} workspace directories appear missing or invalid.',
      selectRow: 'Select {title}',
      cleanupBtn: 'Clean up',
      cleanupBtnTip: 'Clean up idle resources',
      cleanupTitle: 'Clean up',
      cleanupChecking: 'Scanning idle resources…',
      cleanupNothing: 'Nothing idle to clean up right now.',
      cleanupScopeNote: 'Skips the active session and workspace. Each action asks for confirmation before running.',
      cleanupGroupInvalid: 'Invalid workspaces',
      cleanupGroupJobs: 'Left-behind background jobs',
      cleanupGroupWorktrees: 'Unused worktrees (no uncommitted changes)',
      cleanupActionRemove: 'Remove',
      cleanupActionDeleteWorktree: 'Delete worktree',
      worktreeConfirmTitle: 'Delete worktree folders?',
      worktreeConfirmBody: 'Deletes folder(s) from disk; Git branches are kept.',
      jobConfirmTitle: 'Stop background job?',
      jobConfirmBody: 'Forcefully stops this left-behind background job. Running processes inside it will be terminated.',
      cleanupAllConfirmTitle: 'Clean up {n} idle items?',
      cleanupAllConfirmBody: 'Review every affected resource below before confirming.',
      cleanupAllInvalidDesc: 'Removes saved workspace records; disk files and sessions are kept.',
      cleanupAllJobsDesc: 'Forcefully stops these left-behind background jobs and terminates their running processes.',
      cleanupAllWorktreesDesc: 'Deletes these worktree folders from disk; Git branches are kept.',
      cleanupActionStop: 'Stop',
      cleanupAll: 'Clean up all ({n})',
      cleanupDone: 'Cleaned up {n} items.',
      cleanupFailed: 'Clean up failed',
      cleanupJobOwner: 'Session: {title}',
      cleanupJobUnnamed: 'Untitled background job',
      cleanupJobUnknownKind: 'Unknown type',
      cleanupJobStarted: 'Started {time}',
      cleanupJobUnknownTime: 'Start time unknown',
      cleanupJobNoOwner: 'No associated session',
      cleanupJobUnavailable: 'Session unavailable',
      cleanupJobUntitled: 'Untitled session',
      cleanupJobRequested: 'Requested a stop for {n} jobs.',
      cleanupUnverified: 'Skipped worktrees where active sessions could not be verified.',
      cleanupWorktreeBranch: 'Branch: {branch}',
      close: 'Close',
      mpTitle: 'Multi-project',
      mpAttachTip: 'Attach additional projects',
      mpActiveTip: '{n} additional projects mounted',
      mpPrimary: 'Primary',
      mpEmptyHint: 'Mount extra directories to share project context and cross-repo write access.',
      mpEmptyHintWithEnv: 'Attach folders for this session only without changing the workspace. Use Edit workspace for permanent folders.',
      mpWorkspaceSection: 'Workspace folders',
      mpWorkspaceBadge: 'Workspace',
      mpSessionSection: 'Session mounts',
      mpEditWorkspace: 'Edit workspace',
      mpWorkspaceTipGroup: 'Workspace folders ({n})',
      mpSessionTipGroup: 'Session mounts ({n})',
      mpAlreadyInWorkspace: 'Included via workspace',
      mpSearch: 'Filter saved workspaces…',
      mpWorkspaces: 'Saved workspaces',
      mpNoWorkspaces: 'No matching workspaces.',
      mpBrowse: 'Browse folder…',
      mpCustomPath: 'Enter absolute directory path…',
      mpCustomToggle: 'Custom path',
      mpAdd: 'Attach',
      mpClear: 'Clear',
      mpRemove: 'Detach {name}',
      mpMissing: 'Missing on disk',
      mpLimit: '{n}/{max}',
      mpLoading: 'Loading…',
      mpFailed: 'Failed to update projects',
      mpCountChip: '+{n}',
    }
    const ZH = {
      panel: '工作区管理',
      description: '检查已保存的工作区目录并清理失效记录，磁盘文件与会话不受影响。',
      scan: '检查目录',
      scanning: '检查中…',
      cleanup: '清理失效记录 ({n})',
      cleanupIdle: '清理失效记录',
      cleanupHint: '未挂载的外接磁盘也会显示目录不存在，移除前请核对路径。',
      search: '搜索工作区名称或路径…',
      empty: '还没有已保存的工作区。',
      emptyHint: '在 DSH 中打开的工作区会列在这里。',
      noMatches: '没有符合当前筛选条件的工作区。',
      resetFilters: '重置筛选',
      loading: '正在加载工作区…',
      remove: '移除',
      removeSelected: '移除所选 ({n})',
      cancel: '取消',
      confirmTitle: '移除工作区？',
      confirmManyTitle: '移除 {n} 条失效工作区？',
      confirmSelectedTitle: '移除所选的 {n} 条工作区？',
      confirmOne: '移除工作区“{title}”？磁盘文件和会话会保留。',
      confirmMany: '以下 {n} 条工作区记录对应的目录不存在或不是目录。磁盘文件和会话会保留。',
      confirmSelected: '移除以下 {n} 条已选中的工作区记录？磁盘文件和会话会保留。',
      confirmDriveNote: '未挂载的外接磁盘也可能被判定为不存在，请确认下方路径。',
      filterAll: '全部',
      filterHealthy: '目录正常',
      filterInvalid: '已失效',
      filterUnavailable: '无法检查',
      sortLabel: '排序方式',
      sortStatus: '状态优先',
      sortName: '按名称',
      sortSessions: '按会话数',
      selectAll: '只选当前结果',
      clearSelection: '取消选择',
      selectedCount: '已选 {n} 项',
      selectedScope: '已选：当前可见 {visible} 项，另选 {hidden} 项已隐藏',
      removeVisible: '移除可见所选 ({n})',
      removeIncludingHidden: '移除全部所选（含隐藏项，共 {n} 项）',
      copyPath: '复制路径',
      copied: '已复制',
      directory: '目录正常',
      missing: '目录不存在',
      'not-directory': '不是目录',
      unavailable: '无法检查',
      unchecked: '未检查',
      sessions: '{n} 个会话',
      sessionOne: '1 个会话',
      removed: '已移除 {n} 条工作区记录。',
      noneInvalid: '所有已检查的工作区目录均正常。',
      skipped: '有 {n} 条记录无法核实或路径已变更，已保留。',
      scanFailed: '检查目录失败',
      removeFailed: '以下记录移除失败：',
      listFailed: '加载工作区失败',
      invalidFound: '检测到 {n} 个工作区目录不存在或异常。',
      selectRow: '选择 {title}',
      cleanupBtn: '清理闲置',
      cleanupBtnTip: '一步清理失效工作区、孤立后台任务与干净旧 worktree',
      cleanupTitle: '清理闲置',
      cleanupChecking: '正在扫描闲置资源…',
      cleanupNothing: '当前没有可清理的闲置项。',
      cleanupScopeNote: '已自动跳过当前会话与工作区；每项操作执行前都会二次确认。',
      cleanupGroupInvalid: '失效工作区',
      cleanupGroupJobs: '遗留后台任务',
      cleanupGroupWorktrees: '无未提交改动的闲置 worktree',
      cleanupActionRemove: '移除',
      cleanupActionDeleteWorktree: '删除 worktree',
      worktreeConfirmTitle: '删除 worktree 目录？',
      worktreeConfirmBody: '将从磁盘删除以下目录，Git 分支保留。',
      jobConfirmTitle: '停止后台任务？',
      jobConfirmBody: '将强制停止此遗留后台任务，任务中的进程会被终止。',
      cleanupAllConfirmTitle: '清理 {n} 项闲置资源？',
      cleanupAllConfirmBody: '确认前请核对下方所有受影响的资源。',
      cleanupAllInvalidDesc: '将移除以下已保存的工作区记录，磁盘文件与会话会保留。',
      cleanupAllJobsDesc: '将强制停止以下遗留后台任务，并终止其正在运行的进程。',
      cleanupAllWorktreesDesc: '将从磁盘删除以下 worktree 目录，Git 分支保留。',
      cleanupActionStop: '停止',
      cleanupAll: '全部清理 ({n})',
      cleanupDone: '已清理 {n} 项闲置资源。',
      cleanupFailed: '清理失败',
      cleanupJobOwner: '所属会话：{title}',
      cleanupJobUnnamed: '未命名后台任务',
      cleanupJobUnknownKind: '类型未知',
      cleanupJobStarted: '开始于 {time}',
      cleanupJobUnknownTime: '开始时间未知',
      cleanupJobNoOwner: '未关联会话',
      cleanupJobUnavailable: '所属会话不可用',
      cleanupJobUntitled: '未命名会话',
      cleanupJobRequested: '已请求停止 {n} 个后台任务。',
      cleanupUnverified: '无法确认使用情况的工作树已跳过。',
      cleanupWorktreeBranch: '分支：{branch}',
      close: '关闭',
      mpTitle: '多项目对话',
      mpAttachTip: '挂载附加项目目录',
      mpActiveTip: '已挂载 {n} 个附加项目',
      mpPrimary: '主项目',
      mpEmptyHint: '挂载附加目录以注入多仓上下文并支持跨仓读写。',
      mpEmptyHintWithEnv: '为当前会话临时挂载附加目录，不影响同工作区其他会话；常驻多目录请使用「编辑工作区」。',
      mpWorkspaceSection: '工作区目录',
      mpWorkspaceBadge: '工作区',
      mpSessionSection: '当前会话临时挂载',
      mpEditWorkspace: '编辑工作区',
      mpWorkspaceTipGroup: '工作区目录 ({n})',
      mpSessionTipGroup: '会话临时挂载 ({n})',
      mpAlreadyInWorkspace: '已由工作区提供',
      mpSearch: '搜索已保存工作区…',
      mpWorkspaces: '已保存工作区',
      mpNoWorkspaces: '没有匹配的工作区。',
      mpBrowse: '选择目录…',
      mpCustomPath: '输入绝对目录路径…',
      mpCustomToggle: '自定义路径',
      mpAdd: '挂载',
      mpClear: '清空',
      mpRemove: '移除 {name}',
      mpMissing: '目录不存在',
      mpLimit: '{n}/{max}',
      mpLoading: '加载中…',
      mpFailed: '更新项目列表失败',
      mpCountChip: '+{n}',
    }

    const useSource = source => React.useSyncExternalStore(
      fn => source.subscribe(fn), () => source.getSnapshot())

    const normDirPath = value => {
      if (typeof value !== 'string') return ''
      const trimmed = value.trim()
      return trimmed.length > 1 ? trimmed.replace(/[\\/]+$/, '') : trimmed
    }

    const dirNameOf = value => {
      const cleaned = normDirPath(value)
      if (!cleaned) return ''
      const parts = cleaned.split(/[\\/]/)
      return parts[parts.length - 1] || cleaned
    }

    const isImeComposing = event => Boolean(
      event?.isComposing || event?.nativeEvent?.isComposing || event?.keyCode === 229,
    )

    function IconFolder({ size = 16 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M3 7V5a1 1 0 0 1 1-1h6l2 3h8a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7Z' }),
        h('path', { d: 'M8 13h8' }))
    }


    const sortWorkspacesBySessions = snapshot => {
      if (!snapshot || !Array.isArray(snapshot.items) || snapshot.items.length <= 1) return snapshot
      const archived = new Set(Array.isArray(snapshot.archivedSessionIds) ? snapshot.archivedSessionIds : [])
      const ranked = snapshot.items.map((ws, i) => {
        const total = Array.isArray(ws?.sessionIds) ? ws.sessionIds.length : 0
        const active = archived.size > 0 && total > 0 ? ws.sessionIds.reduce((n, id) => n + (archived.has(id) ? 0 : 1), 0) : total
        return { ws, i, total, active }
      })
      ranked.sort((a, b) => b.total - a.total || b.active - a.active || a.i - b.i)
      if (ranked.every((entry, i) => entry.ws === snapshot.items[i])) return snapshot
      return { ...snapshot, items: ranked.map(entry => entry.ws) }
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

    return {
      inject: ['slots', 'locale', 'workspaces'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'en', EN), 'workspace-manager: en')
        ctx.effect(() => ctx.locale.register(NS, 'zh', ZH), 'workspace-manager: zh')
        const cleanups = []
        ctx.effect(() => () => {
          while (cleanups.length) cleanups.pop()?.()
        }, 'workspace-manager: cleanup')
        const t = ctx.locale.bind(NS)
        const tf = (key, vars) => t(key).replace(/\{(\w+)\}/g, (match, field) => String(vars[field] ?? match))
        const controller = new AbortController()
        let closed = false
        let cleanupState = { open: false, loading: false, acting: false, error: null, notice: null, confirm: null, data: { invalidWorkspaces: [], idleJobs: [], cleanWorktrees: [] } }
        const cleanupListeners = new Set()
        const cleanupStore = {
          getSnapshot: () => cleanupState,
          subscribe(fn) { cleanupListeners.add(fn); return () => cleanupListeners.delete(fn) },
        }
        let noticeSeq = 0
        const setCleanup = patch => {
          if (closed) return
          cleanupState = { ...cleanupState, ...patch }
          cleanupListeners.forEach(fn => fn())
        }
        const flashCleanupNotice = (text, ok = true) => {
          setCleanup({ notice: { id: ++noticeSeq, text, ok } })
        }
        const currentScope = () => {
          const sessionsApi = ctx.get?.('sessions')
          const listSnap = sessionsApi?.list?.getSnapshot?.()
          const mainSessions = Object.values(listSnap?.byId ?? {}).filter(s => (s.retainedBy?.mainView ?? 0) > 0)
          const currentSessionId = mainSessions.length === 1 ? mainSessions[0].id || '' : ''
          const wsItems = ctx.workspaces.list.getSnapshot()?.items ?? []
          const currentWs = currentSessionId
            ? wsItems.find(item => Array.isArray(item.sessionIds) && item.sessionIds.includes(currentSessionId))
            : null
          return { currentSessionId, currentWorkspaceId: currentWs?.workspaceId || '' }
        }
        async function openCleanupDialog() {
          if (closed || cleanupState.loading || cleanupState.acting || cleanupState.open) return
          setCleanup({ loading: true, error: null })
          try {
            const { currentSessionId, currentWorkspaceId } = currentScope()
            const params = new URLSearchParams()
            if (currentWorkspaceId) params.set('currentWorkspaceId', currentWorkspaceId)
            if (currentSessionId) params.set('currentSessionId', currentSessionId)
            const qs = params.toString()
            const res = await fetch(`workspace-manager/cleanup-scan${qs ? `?${qs}` : ''}`, {
              headers: { accept: 'application/json' }, cache: 'no-store', signal: controller.signal,
            })
            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            const body = await res.json()
            const data = {
              invalidWorkspaces: Array.isArray(body?.invalidWorkspaces) ? body.invalidWorkspaces : [],
              idleJobs: Array.isArray(body?.idleJobs) ? body.idleJobs : [],
              cleanWorktrees: Array.isArray(body?.cleanWorktrees) ? body.cleanWorktrees : [],
              worktreesUnverified: Boolean(body?.worktreesUnverified),
            }
            const total = data.invalidWorkspaces.length + data.idleJobs.length + data.cleanWorktrees.length
            if (total === 0) {
              setCleanup({ open: false, loading: false, data })
              flashCleanupNotice(t(data.worktreesUnverified ? 'cleanupUnverified' : 'cleanupNothing'), !data.worktreesUnverified)
              return
            }
            setCleanup({ open: true, loading: false, data, error: null, confirm: null })
          } catch (error) {
            setCleanup({ loading: false, error: `${t('cleanupFailed')}: ${error?.message ?? error}` })
            flashCleanupNotice(`${t('cleanupFailed')}: ${error?.message ?? error}`, false)
          }
        }
        async function postCleanupAction(payload) {
          const res = await fetch('workspace-manager/cleanup-action', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ ...payload, ...currentScope() }),
            signal: controller.signal,
          })
          const body = await res.json().catch(() => ({}))
          if (!res.ok || !body.ok) throw new Error(body?.message || `HTTP ${res.status}`)
          return body
        }
        const jobName = item => item.label || t('cleanupJobUnnamed')
        const jobSummary = item => {
          const started = new Date(item.startedAt)
          const time = item.startedAt && Number.isFinite(started.getTime())
            ? tf('cleanupJobStarted', { time: started.toLocaleString() }) : t('cleanupJobUnknownTime')
          const owner = item.owner
            ? tf('cleanupJobOwner', { title: item.sessionTitle || `${t('cleanupJobUntitled')} (${item.owner})` })
            : t('cleanupJobNoOwner')
          const unavailable = item.owner && !item.sessionAvailable ? t('cleanupJobUnavailable') : ''
          return [item.kind || t('cleanupJobUnknownKind'), time, owner, unavailable].filter(Boolean).join(' · ')
        }
        async function executeCleanup(pending) {
          if (closed || cleanupState.acting) return
          setCleanup({ acting: true, error: null })
          const completed = new Set()
          const errors = []
          let requested = 0
          const clean = async (kind, item) => {
            if (closed) return
            try {
              if (kind === 'job') {
                const result = await postCleanupAction({ action: 'stop-job', jobId: item.jobId, owner: item.owner })
                if (result.outcome === 'requested') requested++
              } else {
                if (kind === 'worktree') {
                  await postCleanupAction({ action: 'remove-worktree', workspaceId: item.workspaceId, path: item.path })
                }
                await ctx.workspaces.delete(item.workspaceId)
              }
              completed.add(item)
            } catch (error) {
              const subject = kind === 'job' ? `${jobName(item)} · ${jobSummary(item)} · ${item.jobId}` : `${item.title} · ${item.path}`
              errors.push(`${subject}: ${error?.message ?? error}`)
            }
          }
          if (pending.kind === 'all') {
            for (const item of pending.invalidWorkspaces) await clean('invalid', item)
            for (const item of pending.idleJobs) await clean('job', item)
            for (const item of pending.cleanWorktrees) await clean('worktree', item)
          } else {
            await clean(pending.kind, pending.item)
          }
          const remaining = item => !completed.has(item)
          const snap = cleanupState.data
          const invalidWorkspaces = snap.invalidWorkspaces.filter(remaining)
          const idleJobs = snap.idleJobs.filter(remaining)
          const cleanWorktrees = snap.cleanWorktrees.filter(remaining)
          setCleanup({
            acting: false,
            open: invalidWorkspaces.length + idleJobs.length + cleanWorktrees.length > 0,
            error: errors.length ? [t('cleanupFailed'), ...errors].join('\n') : null,
            data: { ...snap, invalidWorkspaces, idleJobs, cleanWorktrees },
          })
          const done = completed.size - requested
          if (completed.size) flashCleanupNotice([
            done ? tf('cleanupDone', { n: done }) : '',
            requested ? tf('cleanupJobRequested', { n: requested }) : '',
          ].filter(Boolean).join(' '))
        }
        const requestItemConfirm = (kind, item) => {
          if (closed || cleanupState.acting || !item) return
          setCleanup({ confirm: { kind, item } })
        }
        const requestCleanupAll = () => {
          if (closed || cleanupState.acting) return
          const { invalidWorkspaces, idleJobs, cleanWorktrees } = cleanupState.data
          if (invalidWorkspaces.length + idleJobs.length + cleanWorktrees.length === 0) return
          setCleanup({
            confirm: {
              kind: 'all',
              invalidWorkspaces: [...invalidWorkspaces],
              idleJobs: [...idleJobs],
              cleanWorktrees: [...cleanWorktrees],
            },
          })
        }
        const finishCleanupConfirm = ok => {
          const pending = cleanupState.confirm
          setCleanup({ confirm: null })
          if (!ok || !pending) return
          void executeCleanup(pending)
        }
        ctx.effect(() => () => { closed = true; controller.abort(); cleanupListeners.clear() }, 'workspace-manager: close')

        let PageComp = null
        let pagePromise = null
        const pageListeners = new Set()
        const initPage = mod => {
          if (!PageComp) {
            const built = mod.createWorkspacesPage({ ctx, t, tf, useSource, openCleanupDialog, IconFolder })
            PageComp = built.WorkspacesPage
            if (typeof built.dispose === 'function') cleanups.push(built.dispose)
          }
          return PageComp
        }
        const loadPage = () => {
          if (PageComp) return Promise.resolve(PageComp)
          if (!pagePromise && typeof require.async === 'function') {
            pagePromise = require.async('./client.page.js').then(mod => {
              const comp = initPage(mod)
              for (const fn of pageListeners) fn()
              return comp
            }, err => {
              pagePromise = null
              throw err
            })
          }
          return pagePromise
        }
        function PageLoader(props) {
          const [err, setErr] = React.useState(null)
          const [, setTick] = React.useState(0)
          React.useEffect(() => {
            const onReady = () => setTick(n => n + 1)
            pageListeners.add(onReady)
            if (!PageComp) loadPage()?.catch(e => setErr(e?.message || String(e)))
            return () => { pageListeners.delete(onReady) }
          }, [])
          if (PageComp) return h(PageComp, props)
          if (err) return h('div', { style: { padding: 24, color: 'var(--dsw-alias-state-error-primary)' } }, err)
          return h('div', { style: { padding: 24, color: 'var(--dsw-alias-label-secondary)' } }, t('scanning'))
        }
        function LazyWorkspacesPage(props) {
          if (typeof require.syncChunk === 'function') {
            return initPage(require.syncChunk('./client.page.js'))(props)
          }
          return PageComp ? h(PageComp, props) : h(PageLoader, props)
        }

        function CleanupHeaderAction({ busy }) {
          useSource(ctx.locale)
          const { loading } = useSource(cleanupStore)
          const label = t(loading ? 'cleanupChecking' : 'cleanupBtn')
          return h(Tooltip, { label, side: 'bottom', delayMs: 500, portal: true },
            h(Button, {
              'aria-label': label,
              disabled: busy || loading,
              onClick: () => void openCleanupDialog(),
            }, h(IconTrashOutlineRegular, { size: 16 })))
        }

        function CleanupFooterAction({ wide }) {
          useSource(ctx.locale)
          const cu = useSource(cleanupStore)
          return h('button', {
            type: 'button',
            className: 'wm-foot-btn',
            'data-wide': wide ? 'true' : 'false',
            disabled: cu.loading,
            title: t('cleanupBtnTip'),
            'aria-label': t('cleanupBtn'),
            onClick: () => void openCleanupDialog(),
          },
          h(IconTrashOutlineRegular, { size: 16 }),
          wide ? h('span', null, cu.loading ? t('scanning') : t('cleanupBtn')) : null)
        }

        function CleanupOverlay() {
          useSource(ctx.locale)
          const cu = useSource(cleanupStore)
          const [openInvalid, setOpenInvalid] = React.useState(true)
          const [openWorktrees, setOpenWorktrees] = React.useState(true)
          const { invalidWorkspaces, idleJobs, cleanWorktrees } = cu.data
          const total = invalidWorkspaces.length + idleJobs.length + cleanWorktrees.length
          const pending = cu.confirm
          const renderJobDetail = item => h('li', { key: item.jobId },
            h('div', { className: 'wm-cu-confirm-primary' }, jobName(item)),
            h('div', { className: 'wm-cu-confirm-sub' }, `${jobSummary(item)} · ${item.jobId}`))
          const renderInvalidDetail = item => h('li', { key: item.workspaceId },
            h('div', { className: 'wm-cu-confirm-primary' }, item.title),
            h('div', { className: 'wm-cu-confirm-sub' }, `${t(item.status)} · ${item.path}`))
          const renderWorktreeDetail = item => h('li', { key: item.workspaceId },
            h('div', { className: 'wm-cu-confirm-primary' }, item.title),
            h('div', { className: 'wm-cu-confirm-sub' },
              [item.branch ? tf('cleanupWorktreeBranch', { branch: item.branch }) : '', item.path].filter(Boolean).join(' · ')))
          const buildConfirmDialog = () => {
            if (!pending) return null
            if (pending.kind === 'invalid') {
              return {
                title: t('confirmTitle'),
                description: tf('confirmOne', { title: pending.item.title }),
                confirmLabel: t('cleanupActionRemove'),
                content: h('div', { className: 'wm-cu-confirm' },
                  h('p', { className: 'wm-cu-confirm-warn' }, t('cleanupHint')),
                  h('ul', { className: 'wm-cu-confirm-paths' }, renderInvalidDetail(pending.item))),
              }
            }
            if (pending.kind === 'job') {
              return {
                title: t('jobConfirmTitle'),
                description: t('jobConfirmBody'),
                confirmLabel: t('cleanupActionStop'),
                content: h('div', { className: 'wm-cu-confirm' },
                  h('ul', { className: 'wm-cu-confirm-paths' }, renderJobDetail(pending.item))),
              }
            }
            if (pending.kind === 'worktree') {
              return {
                title: t('worktreeConfirmTitle'),
                description: t('worktreeConfirmBody'),
                confirmLabel: t('cleanupActionDeleteWorktree'),
                content: h('div', { className: 'wm-cu-confirm' },
                  h('ul', { className: 'wm-cu-confirm-paths' }, renderWorktreeDetail(pending.item))),
              }
            }
            const allCount = pending.invalidWorkspaces.length + pending.idleJobs.length + pending.cleanWorktrees.length
            return {
              title: tf('cleanupAllConfirmTitle', { n: allCount }),
              description: t('cleanupAllConfirmBody'),
              confirmLabel: tf('cleanupAll', { n: allCount }),
              content: h('div', { className: 'wm-cu-confirm' },
                pending.invalidWorkspaces.length > 0 ? h('div', { className: 'wm-cu-confirm-sec' },
                  h('div', { className: 'wm-cu-confirm-head' }, `${t('cleanupGroupInvalid')} (${pending.invalidWorkspaces.length})`),
                  h('p', null, t('cleanupAllInvalidDesc')),
                  h('p', { className: 'wm-cu-confirm-warn' }, t('cleanupHint')),
                  h('ul', { className: 'wm-cu-confirm-paths' }, pending.invalidWorkspaces.map(renderInvalidDetail))) : null,
                pending.idleJobs.length > 0 ? h('div', { className: 'wm-cu-confirm-sec' },
                  h('div', { className: 'wm-cu-confirm-head' }, `${t('cleanupGroupJobs')} (${pending.idleJobs.length})`),
                  h('p', null, t('cleanupAllJobsDesc')),
                  h('ul', { className: 'wm-cu-confirm-paths' }, pending.idleJobs.map(renderJobDetail))) : null,
                pending.cleanWorktrees.length > 0 ? h('div', { className: 'wm-cu-confirm-sec' },
                  h('div', { className: 'wm-cu-confirm-head' }, `${t('cleanupGroupWorktrees')} (${pending.cleanWorktrees.length})`),
                  h('p', null, t('cleanupAllWorktreesDesc')),
                  h('ul', { className: 'wm-cu-confirm-paths' }, pending.cleanWorktrees.map(renderWorktreeDetail))) : null),
            }
          }
          const confirmMeta = cu.open && pending ? buildConfirmDialog() : null
          return h(React.Fragment, null,
            cu.notice && Toast ? h(Toast, {
              key: cu.notice.id,
              text: cu.notice.text,
              tone: cu.notice.ok ? 'success' : undefined,
              icon: !cu.notice.ok && IconWarningTriangleOutlineRegular ? h(IconWarningTriangleOutlineRegular, { size: 15 }) : undefined,
              holdMs: cu.notice.ok ? 2400 : 4000,
              onDone: () => setCleanup({ notice: null }),
            }) : null,
            confirmMeta && Modal ? h(Modal, {
              open: true,
              tone: 'warning',
              onClose: () => finishCleanupConfirm(false),
              title: confirmMeta.title,
              description: confirmMeta.description,
              closeLabel: t('cancel'),
              footer: h(React.Fragment, null,
                h(Button, { variant: 'outline', 'data-modal-autofocus': true, onClick: () => finishCleanupConfirm(false) }, t('cancel')),
                h(Button, { variant: 'primary', className: 'wm-danger-fill', onClick: () => finishCleanupConfirm(true) }, confirmMeta.confirmLabel)),
            }, confirmMeta.content) : null,
            cu.open && !pending && Modal ? h(Modal, {
              open: true,
              onClose: () => { if (!cu.acting) setCleanup({ open: false }) },
              title: t('cleanupTitle'),
              closeLabel: t('close'),
              footer: h(React.Fragment, null,
                h(Button, { variant: 'outline', disabled: cu.acting, onClick: () => setCleanup({ open: false }) }, t('close')),
                total > 0 ? h(Button, { variant: 'primary', className: 'wm-danger-fill', disabled: cu.acting, onClick: requestCleanupAll }, tf('cleanupAll', { n: total })) : null),
            }, h('div', { className: 'wm-cu' },
              cu.error ? h('p', { className: 'wm-cu-err', role: 'alert' }, cu.error) : null,
              cu.data.worktreesUnverified ? h('p', { className: 'wm-cu-note' }, t('cleanupUnverified')) : null,
              invalidWorkspaces.length > 0 ? h('div', { className: 'wm-cu-block' },
                h('div', { className: 'wm-cu-head' },
                  h('button', { type: 'button', className: 'wm-cu-head-btn', 'aria-expanded': openInvalid, onClick: () => setOpenInvalid(v => !v) },
                    h('span', null, openInvalid ? '▾' : '▸'),
                    h('span', null, t('cleanupGroupInvalid')),
                    h('span', { className: 'wm-cu-count' }, invalidWorkspaces.length))),
                openInvalid ? h('ul', { className: 'wm-cu-list' }, invalidWorkspaces.map(item => {
                  const subText = `${t(item.status)} · ${item.path}`
                  return h('li', { key: item.workspaceId, className: 'wm-cu-item' },
                    h('div', { className: 'wm-cu-meta' },
                      h('span', { className: 'wm-cu-name', title: item.title }, item.title),
                      h('span', { className: 'wm-cu-sub', title: subText }, subText)),
                    h('button', {
                      type: 'button', className: 'wm-cu-act', disabled: cu.acting,
                      onClick: () => requestItemConfirm('invalid', item),
                    }, t('cleanupActionRemove')))
                })) : null) : null,
              cleanWorktrees.length > 0 ? h('div', { className: 'wm-cu-block' },
                h('div', { className: 'wm-cu-head' },
                  h('button', { type: 'button', className: 'wm-cu-head-btn', 'aria-expanded': openWorktrees, onClick: () => setOpenWorktrees(v => !v) },
                    h('span', null, openWorktrees ? '▾' : '▸'),
                    h('span', null, t('cleanupGroupWorktrees')),
                    h('span', { className: 'wm-cu-count' }, cleanWorktrees.length))),
                openWorktrees ? h('ul', { className: 'wm-cu-list' }, cleanWorktrees.map(item => {
                  const subText = [item.branch ? tf('cleanupWorktreeBranch', { branch: item.branch }) : '', item.path].filter(Boolean).join(' · ')
                  return h('li', { key: item.workspaceId, className: 'wm-cu-item' },
                    h('div', { className: 'wm-cu-meta' },
                      h('span', { className: 'wm-cu-name', title: item.title }, item.title),
                      h('span', { className: 'wm-cu-sub', title: subText }, subText)),
                    h('button', {
                      type: 'button', className: 'wm-cu-act', disabled: cu.acting,
                      onClick: () => requestItemConfirm('worktree', item),
                    }, t('cleanupActionDeleteWorktree')))
                })) : null) : null,
              idleJobs.length > 0 ? h('div', { className: 'wm-cu-cards' },
                h('div', { className: 'wm-cu-sub' }, `${t('cleanupGroupJobs')} (${idleJobs.length})`),
                idleJobs.map(item => {
                  const subText = jobSummary(item)
                  return h('div', { key: item.jobId, className: 'wm-cu-card' },
                    h('div', { className: 'wm-cu-meta' },
                      h('span', { className: 'wm-cu-name', title: jobName(item) }, jobName(item)),
                      h('span', { className: 'wm-cu-sub', title: subText }, subText)),
                    h('button', {
                      type: 'button', className: 'wm-cu-act', disabled: cu.acting,
                      onClick: () => requestItemConfirm('job', item),
                    }, t('cleanupActionStop')))
                })) : null,
              h('p', { className: 'wm-cu-note' }, t('cleanupScopeNote')))) : null)
        }

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: NS, locale: NS,
        }, LazyWorkspacesPage))
        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: NS, order: 22, locale: NS, label: () => t('panel'),
        }, IconFolder))
        ctx.effect(() => {
          const header = 'sidebar.workspaces.header.action'
          let activeSlot
          let dispose
          const sync = () => {
            const name = ctx.slots.spec?.(header) ? header : 'sidebar.footer.action'
            if (name === activeSlot) return
            dispose?.()
            activeSlot = name
            dispose = ctx.slots.inject(name, () => ctx.slots.register({
              name, id: `${NS}-cleanup`, order: 20, locale: NS,
            }, name === header ? CleanupHeaderAction : CleanupFooterAction))
          }
          sync()
          const unsubscribe = ctx.slots.subscribe?.(header, sync)
          return () => {
            unsubscribe?.()
            dispose?.()
          }
        }, 'workspace-manager: cleanup action')
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: `${NS}-cleanup-dialog`, order: 1020, locale: NS,
        }, CleanupOverlay))

        const navBus = getPanelNavBus()
        if (navBus) {
          const handleNav = (entry, switchPanel) => {
            if (entry?.target?.cleanup === true) {
              void openCleanupDialog()
              return true
            }
            if (switchPanel) ctx.get?.('layout')?.selectPanel?.(NS)
            return true
          }
          cleanups.push(navBus.subscribe(NS, entry => handleNav(entry, true)))
          const pendingNav = navBus.peek(NS)
          if (pendingNav && Date.now() - pendingNav.ts < 15000) handleNav(pendingNav, false)
        }

        const sortedCache = { raw: null, sorted: null }
        const subscribeSortedWorkspaces = fn => ctx.workspaces.list.subscribe(fn)
        const getSortedWorkspaces = () => {
          const raw = ctx.workspaces.list.getSnapshot()
          if (raw !== sortedCache.raw) {
            sortedCache.raw = raw
            sortedCache.sorted = sortWorkspacesBySessions(raw)
          }
          return sortedCache.sorted
        }
        const useSortedWorkspaces = selector => {
          const cacheRef = React.useRef({ raw: null, selector: null, selected: undefined, hasValue: false })
          const getSelected = () => {
            const raw = getSortedWorkspaces()
            const cache = cacheRef.current
            if (cache.hasValue && Object.is(cache.raw, raw) && Object.is(cache.selector, selector)) {
              return cache.selected
            }
            const next = typeof selector === 'function' ? selector(raw) : raw
            cache.raw = raw
            cache.selector = selector
            if (!cache.hasValue || !Object.is(cache.selected, next)) {
              cache.selected = next
            }
            cache.hasValue = true
            return cache.selected
          }
          return React.useSyncExternalStore(subscribeSortedWorkspaces, getSelected)
        }

        const EMPTY_ENVS = Object.freeze([])
        const EMPTY_UNAVAILABLE = new Set()
        const subscribeEnvs = fn => (typeof ctx.workspaces?.environments?.subscribe === 'function' ? ctx.workspaces.environments.subscribe(fn) : () => {})
        const getEnvs = () => (typeof ctx.workspaces?.environments?.getSnapshot === 'function' ? ctx.workspaces.environments.getSnapshot() : EMPTY_ENVS)
        const subscribeUnavailable = fn => (typeof ctx.workspaces?.unavailableDirectories?.subscribe === 'function' ? ctx.workspaces.unavailableDirectories.subscribe(fn) : () => {})
        const getUnavailable = () => (typeof ctx.workspaces?.unavailableDirectories?.getSnapshot === 'function' ? ctx.workspaces.unavailableDirectories.getSnapshot() : EMPTY_UNAVAILABLE)
        const hasHostEnvs = Boolean(ctx.workspaces?.environments && typeof ctx.workspaces.environments.getSnapshot === 'function')

        const EMPTY_PROJECTS = Object.freeze({
          loaded: false,
          loading: false,
          saving: false,
          error: null,
          primaryCwd: '',
          workspaceId: '',
          maxProjects: 16,
          workspaceProjects: [],
          projects: [],
        })
        const MAX_SESSION_CACHE = 64
        const mpEntries = new Map()
        const mpListeners = new Map()
        const mpInflight = new Map()
        let mpChannel = null
        if (typeof BroadcastChannel === 'function') {
          try {
            mpChannel = new BroadcastChannel('dsh-workspace-manager-projects')
          } catch {}
        }
        const notifyMp = sessionId => {
          const set = mpListeners.get(sessionId)
          if (!set) return
          for (const fn of set) fn()
        }
        const setMpEntry = (sessionId, patch) => {
          if (closed || !sessionId) return
          const prev = mpEntries.get(sessionId) ?? EMPTY_PROJECTS
          const next = { ...prev, ...patch }
          mpEntries.delete(sessionId)
          mpEntries.set(sessionId, next)
          while (mpEntries.size > MAX_SESSION_CACHE) {
            const oldest = mpEntries.keys().next().value
            if (oldest === undefined || oldest === sessionId) break
            mpEntries.delete(oldest)
          }
          notifyMp(sessionId)
        }
        const onMpChannelMessage = event => {
          if (closed) return
          const data = event?.data
          if (!data || data.type !== 'sync' || typeof data.sessionId !== 'string') return
          if (!mpEntries.has(data.sessionId) && !mpListeners.has(data.sessionId)) return
          setMpEntry(data.sessionId, {
            loaded: true,
            loading: false,
            saving: false,
            error: null,
            primaryCwd: typeof data.primaryCwd === 'string' ? data.primaryCwd : '',
            workspaceId: typeof data.workspaceId === 'string' ? data.workspaceId : '',
            maxProjects: Number.isFinite(data.maxProjects) ? data.maxProjects : 16,
            workspaceProjects: Array.isArray(data.workspaceProjects) ? data.workspaceProjects : [],
            projects: Array.isArray(data.projects) ? data.projects : [],
          })
        }
        if (mpChannel) {
          mpChannel.addEventListener('message', onMpChannelMessage)
        }
        cleanups.push(() => {
          mpChannel?.removeEventListener?.('message', onMpChannelMessage)
          mpChannel?.close?.()
          mpChannel = null
          mpEntries.clear()
          mpListeners.clear()
          mpInflight.clear()
        })
        const subscribeMp = (sessionId, fn) => {
          if (!sessionId) return () => {}
          let set = mpListeners.get(sessionId)
          if (!set) {
            set = new Set()
            mpListeners.set(sessionId, set)
          }
          set.add(fn)
          return () => {
            set.delete(fn)
            if (set.size === 0) mpListeners.delete(sessionId)
          }
        }
        const getMpSnapshot = sessionId => (sessionId ? (mpEntries.get(sessionId) ?? EMPTY_PROJECTS) : EMPTY_PROJECTS)
        const loadSessionProjects = (sessionId, force = false) => {
          if (closed || !sessionId) return Promise.resolve()
          const current = mpEntries.get(sessionId)
          if (!force && current?.loaded) return Promise.resolve()
          const existing = mpInflight.get(sessionId)
          if (existing && !force) return existing
          if (!current?.loaded) setMpEntry(sessionId, { loading: true, error: null })
          const req = fetch(`workspace-manager/session-projects?sessionId=${encodeURIComponent(sessionId)}`, {
            headers: { accept: 'application/json' },
            cache: 'no-store',
            signal: controller.signal,
          }).then(async res => {
            const body = await res.json().catch(() => ({}))
            if (!res.ok) throw new Error(body?.message || `HTTP ${res.status}`)
            setMpEntry(sessionId, {
              loaded: true,
              loading: false,
              error: null,
              primaryCwd: typeof body?.primaryCwd === 'string' ? body.primaryCwd : '',
              workspaceId: typeof body?.workspaceId === 'string' ? body.workspaceId : '',
              maxProjects: Number.isFinite(body?.maxProjects) ? body.maxProjects : 16,
              workspaceProjects: Array.isArray(body?.workspaceProjects) ? body.workspaceProjects : [],
              projects: Array.isArray(body?.projects) ? body.projects : [],
            })
          }).catch(error => {
            if (closed || error?.name === 'AbortError') return
            setMpEntry(sessionId, { loading: false, error: error?.message || t('mpFailed') })
          }).finally(() => {
            if (mpInflight.get(sessionId) === req) mpInflight.delete(sessionId)
          })
          mpInflight.set(sessionId, req)
          return req
        }
        const mutateSessionProjects = async (sessionId, payload) => {
          if (closed || !sessionId) return false
          setMpEntry(sessionId, { saving: true, error: null })
          try {
            const res = await fetch('workspace-manager/session-projects', {
              method: 'POST',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ ...payload, sessionId }),
              signal: controller.signal,
            })
            const body = await res.json().catch(() => ({}))
            if (!res.ok) throw new Error(body?.message || `HTTP ${res.status}`)
            const nextPatch = {
              loaded: true,
              loading: false,
              saving: false,
              error: null,
              primaryCwd: typeof body?.primaryCwd === 'string' ? body.primaryCwd : '',
              workspaceId: typeof body?.workspaceId === 'string' ? body.workspaceId : '',
              maxProjects: Number.isFinite(body?.maxProjects) ? body.maxProjects : 16,
              workspaceProjects: Array.isArray(body?.workspaceProjects) ? body.workspaceProjects : [],
              projects: Array.isArray(body?.projects) ? body.projects : [],
            }
            setMpEntry(sessionId, nextPatch)
            try {
              mpChannel?.postMessage?.({
                type: 'sync',
                sessionId,
                primaryCwd: nextPatch.primaryCwd,
                workspaceId: nextPatch.workspaceId,
                maxProjects: nextPatch.maxProjects,
                workspaceProjects: nextPatch.workspaceProjects,
                projects: nextPatch.projects,
              })
            } catch {}
            return true
          } catch (error) {
            if (!closed && error?.name !== 'AbortError') {
              setMpEntry(sessionId, { saving: false, error: error?.message || t('mpFailed') })
            }
            return false
          }
        }

        const resolveSessionFolders = (sessionId, wsItems, envs, unavailable, state) => {
          const currentWs = wsItems.find(item => Array.isArray(item?.sessionIds) && item.sessionIds.includes(sessionId)) ?? null
          const workspaceId = state.workspaceId || currentWs?.workspaceId || ''
          const primaryCwd = state.primaryCwd || currentWs?.path || ''
          const primaryNorm = normDirPath(primaryCwd)
          const primaryTitle = wsItems.find(item => item?.path && normDirPath(item.path) === primaryNorm)?.title || currentWs?.title || dirNameOf(primaryCwd)
          const serverWs = Array.isArray(state.workspaceProjects) ? state.workspaceProjects : []
          const serverWsByNorm = new Map(serverWs.map(item => [normDirPath(item?.path), item]))
          const workspaceFolders = []
          const seenWs = new Set()
          const pushWsFolder = (rawPath, fallbackLabel, fallbackStatus) => {
            if (typeof rawPath !== 'string' || !rawPath) return
            const norm = normDirPath(rawPath)
            if (!norm || (primaryNorm && norm === primaryNorm) || seenWs.has(norm)) return
            seenWs.add(norm)
            const serverMeta = serverWsByNorm.get(norm)
            const matchedWs = wsItems.find(item => item?.path && normDirPath(item.path) === norm)
            const status = unavailable?.has?.(rawPath) ? 'missing' : (serverMeta?.status || fallbackStatus || 'directory')
            workspaceFolders.push({
              path: rawPath,
              label: serverMeta?.label || fallbackLabel || matchedWs?.title || dirNameOf(rawPath),
              status,
              source: 'workspace',
            })
          }
          const env = currentWs?.defaultEnvironmentId && Array.isArray(envs)
            ? envs.find(item => item?.environmentId === currentWs.defaultEnvironmentId)
            : null
          if (Array.isArray(env?.resources) && env.resources.length > 0) {
            for (const resource of env.resources) {
              if (resource?.kind && resource.kind !== 'dir') continue
              pushWsFolder(resource?.path, '', 'directory')
            }
          } else {
            for (const item of serverWs) pushWsFolder(item?.path, item?.label, item?.status)
          }
          const wsFolderNorms = new Set(workspaceFolders.map(item => normDirPath(item.path)))
          const rawSession = Array.isArray(state.projects) ? state.projects : []
          const sessionFolders = rawSession.filter(item => !wsFolderNorms.has(normDirPath(item?.path)))
          return {
            currentWs,
            workspaceId,
            primaryCwd,
            primaryNorm,
            primaryTitle,
            workspaceFolders,
            wsFolderNorms,
            sessionFolders,
            rawSessionCount: rawSession.length,
          }
        }

        const projectPicker = installWorkspacePicker()
        const useLayout = React.useLayoutEffect || React.useEffect

        function MultiProjectsPopover({ sessionId, anchor, placement, onClose, Portal, state, renderFactorySlot }) {
          const panelRef = React.useRef(null)
          const customInputRef = React.useRef(null)
          const focusedRef = React.useRef(false)
          const [pos, setPos] = React.useState(null)
          const [query, setQuery] = React.useState('')
          const [customPath, setCustomPath] = React.useState('')
          const [showCustom, setShowCustom] = React.useState(false)
          const [picking, setPicking] = React.useState(false)
          const workspacesSnap = useSortedWorkspaces(s => s)
          const envs = React.useSyncExternalStore(subscribeEnvs, getEnvs)
          const unavailable = React.useSyncExternalStore(subscribeUnavailable, getUnavailable)
          const wsItems = Array.isArray(workspacesSnap?.items) ? workspacesSnap.items : []
          const flowAvailable = useSource(projectPicker)
          const canPickDir = flowAvailable && typeof renderFactorySlot === 'function'
          const customVisible = !canPickDir || showCustom

          useLayout(() => {
            const place = () => {
              const rect = anchor.current?.getBoundingClientRect?.()
              if (!rect) return
              const width = Math.min(372, Math.max(260, window.innerWidth - 16))
              const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))
              const above = rect.top - 16
              const below = window.innerHeight - rect.bottom - 16
              const openBelow = placement === 'hero'
                ? (below >= 220 || below >= above)
                : (above < 220 && below > above)
              setPos(openBelow
                ? { left, top: rect.bottom + 6, bottom: undefined, width, maxHeight: Math.min(460, Math.max(200, below)) }
                : { left, top: undefined, bottom: window.innerHeight - rect.top + 6, width, maxHeight: Math.min(460, Math.max(200, above)) })
            }
            place()
            window.addEventListener('resize', place)
            window.addEventListener('scroll', place, true)
            return () => {
              window.removeEventListener('resize', place)
              window.removeEventListener('scroll', place, true)
            }
          }, [anchor, placement])

          React.useEffect(() => {
            if (!pos || picking || focusedRef.current) return
            focusedRef.current = true
            const target = panelRef.current?.querySelector?.('.wm-mp-search-input') || panelRef.current
            target?.focus?.({ preventScroll: true })
          }, [pos, picking])

          React.useEffect(() => () => {
            if (typeof document !== 'undefined' && panelRef.current?.contains(document.activeElement)) {
              anchor.current?.focus?.({ preventScroll: true })
            }
          }, [anchor])

          React.useEffect(() => {
            void loadSessionProjects(sessionId, true)
          }, [sessionId])

          React.useEffect(() => {
            if (showCustom) customInputRef.current?.focus?.()
          }, [showCustom])

          React.useEffect(() => {
            if (picking) {
              if (!canPickDir) setPicking(false)
              return
            }
            const onDown = event => {
              if (panelRef.current?.contains(event.target) || anchor.current?.contains(event.target)) return
              onClose(false)
            }
            const onKey = event => {
              if (isImeComposing(event) || event.defaultPrevented) return
              if (event.key === 'Escape') {
                if (document.querySelector('[role="dialog"][aria-modal="true"]')) return
                event.preventDefault()
                onClose(true)
              }
            }
            document.addEventListener('pointerdown', onDown, true)
            document.addEventListener('keydown', onKey)
            return () => {
              document.removeEventListener('pointerdown', onDown, true)
              document.removeEventListener('keydown', onKey)
            }
          }, [anchor, onClose, picking, canPickDir])

          const {
            workspaceId,
            primaryCwd,
            primaryNorm,
            primaryTitle,
            workspaceFolders,
            wsFolderNorms,
            sessionFolders,
            rawSessionCount,
          } = resolveSessionFolders(sessionId, wsItems, envs, unavailable, state)
          const attachedByNorm = new Map(sessionFolders.map(item => [normDirPath(item.path), item]))
          const busy = state.saving || picking
          const limitReached = rawSessionCount >= (state.maxProjects || 16)
          const editWorkspaceApi = ctx.get?.('uiWorkspace')
          const canEditWorkspace = Boolean(workspaceId && typeof editWorkspaceApi?.editProject === 'function')
          const handleEditWorkspace = () => {
            if (!canEditWorkspace) return
            onClose(false)
            editWorkspaceApi.editProject(workspaceId)
          }

          const needle = query.trim().toLowerCase()
          const filteredWorkspaces = wsItems.filter(item => {
            if (!item?.path) return false
            const norm = normDirPath(item.path)
            if (primaryNorm && norm === primaryNorm) return false
            if (!needle) return true
            return `${item.title || ''} ${item.path}`.toLowerCase().includes(needle)
          })

          const handleToggleWorkspace = async ws => {
            if (busy || !ws?.path) return
            const norm = normDirPath(ws.path)
            if (wsFolderNorms.has(norm)) return
            const matched = attachedByNorm.get(norm)
            if (matched) {
              await mutateSessionProjects(sessionId, { action: 'remove', path: matched.path })
            } else {
              await mutateSessionProjects(sessionId, { action: 'add', path: ws.path, label: ws.title || undefined })
            }
          }

          const handleCustomAdd = async () => {
            const raw = customPath.trim()
            if (busy || !raw || limitReached) return
            const ok = await mutateSessionProjects(sessionId, { action: 'add', path: raw })
            if (ok) setCustomPath('')
          }

          if (picking && canPickDir) {
            return h(projectPicker.Outlet, {
              slotKey: projectPicker.slotKey,
              renderFactorySlot,
              owner: {
                open: true,
                busy: state.saving,
                onPicked: path => {
                  setPicking(false)
                  void mutateSessionProjects(sessionId, { action: 'add', path })
                },
                onCancel: () => setPicking(false),
                onError: message => {
                  setPicking(false)
                  setMpEntry(sessionId, { error: message || t('mpFailed') })
                },
              },
            })
          }
          if (pos === null) return null

          const FolderGlyph = IconFolderOpenOutlineRegular || IconFolder
          const showSessionHeader = workspaceFolders.length > 0 || sessionFolders.length > 0
          const panel = h('div', {
            ref: panelRef,
            className: 'wm-mp-pop',
            role: 'dialog',
            tabIndex: -1,
            'aria-label': t('mpTitle'),
            style: { left: pos.left, top: pos.top, bottom: pos.bottom, width: pos.width, maxHeight: pos.maxHeight },
          },
          h('div', { className: 'wm-mp-head' },
            h('div', { className: 'wm-mp-title-wrap' },
              h('span', { className: 'wm-mp-title' }, t('mpTitle')),
              !showSessionHeader && sessionFolders.length > 0
                ? (Tag
                  ? h(Tag, { tone: 'quiet' }, tf('mpLimit', { n: sessionFolders.length, max: state.maxProjects || 16 }))
                  : h('span', { className: 'wm-mp-limit' }, tf('mpLimit', { n: sessionFolders.length, max: state.maxProjects || 16 })))
                : null),
            h('div', { className: 'wm-mp-head-actions' },
              canEditWorkspace && workspaceFolders.length === 0
                ? h('button', {
                  type: 'button',
                  className: 'wm-mp-link',
                  disabled: busy,
                  onClick: handleEditWorkspace,
                }, t('mpEditWorkspace'))
                : null,
              !showSessionHeader && sessionFolders.length > 0
                ? h('button', {
                  type: 'button',
                  className: 'wm-mp-clear',
                  disabled: busy,
                  onClick: () => void mutateSessionProjects(sessionId, { action: 'clear' }),
                }, t('mpClear'))
                : null)),
          state.error ? h('div', { className: 'wm-mp-err', role: 'alert' }, state.error) : null,
          h('div', { className: 'wm-mp-body' },
            primaryCwd ? h('div', { className: 'wm-mp-primary' },
              h('span', { className: 'wm-mp-ico' }, h(FolderGlyph, { size: 14 })),
              h('div', { className: 'wm-mp-meta' },
                h('span', { className: 'wm-mp-name', title: primaryTitle }, primaryTitle),
                h('span', { className: 'wm-mp-path', title: primaryCwd }, primaryCwd)),
              Tag ? h(Tag, { tone: 'quiet' }, t('mpPrimary')) : h('span', { className: 'wm-mp-tag' }, t('mpPrimary'))) : null,
            workspaceFolders.length > 0 ? h('div', { className: 'wm-mp-group' },
              h('div', { className: 'wm-mp-group-head' },
                h('span', { className: 'wm-mp-section-label' }, t('mpWorkspaceSection')),
                canEditWorkspace
                  ? h('button', {
                    type: 'button',
                    className: 'wm-mp-link',
                    disabled: busy,
                    onClick: handleEditWorkspace,
                  }, t('mpEditWorkspace'))
                  : null),
              h('ul', { className: 'wm-mp-mounted' }, workspaceFolders.map(item => {
                const missing = item.status && item.status !== 'directory'
                const itemName = item.label || dirNameOf(item.path)
                return h('li', { key: item.path, className: missing ? 'wm-mp-pill wm-mp-pill-ws is-warn' : 'wm-mp-pill wm-mp-pill-ws' },
                  h('span', { className: 'wm-mp-ico' }, h(FolderGlyph, { size: 14 })),
                  h('div', { className: 'wm-mp-meta' },
                    h('span', { className: 'wm-mp-name', title: itemName }, itemName),
                    h('span', { className: 'wm-mp-path', title: item.path }, missing ? `${t('mpMissing')} · ${item.path}` : item.path)),
                  Tag ? h(Tag, { tone: 'quiet' }, t('mpWorkspaceBadge')) : h('span', { className: 'wm-mp-tag' }, t('mpWorkspaceBadge')))
              }))) : null,
            showSessionHeader ? h('div', { className: 'wm-mp-group' },
              h('div', { className: 'wm-mp-group-head' },
                h('div', { className: 'wm-mp-title-wrap' },
                  h('span', { className: 'wm-mp-section-label' }, t('mpSessionSection')),
                  sessionFolders.length > 0
                    ? (Tag
                      ? h(Tag, { tone: 'quiet' }, tf('mpLimit', { n: sessionFolders.length, max: state.maxProjects || 16 }))
                      : h('span', { className: 'wm-mp-limit' }, tf('mpLimit', { n: sessionFolders.length, max: state.maxProjects || 16 })))
                    : null),
                sessionFolders.length > 0
                  ? h('button', {
                    type: 'button',
                    className: 'wm-mp-clear',
                    disabled: busy,
                    onClick: () => void mutateSessionProjects(sessionId, { action: 'clear' }),
                  }, t('mpClear'))
                  : null),
              sessionFolders.length > 0
                ? h('ul', { className: 'wm-mp-mounted' }, sessionFolders.map(item => {
                  const missing = item.status && item.status !== 'directory'
                  const itemName = item.label || dirNameOf(item.path)
                  return h('li', { key: item.path, className: missing ? 'wm-mp-pill is-warn' : 'wm-mp-pill' },
                    h('span', { className: 'wm-mp-ico' }, h(FolderGlyph, { size: 14 })),
                    h('div', { className: 'wm-mp-meta' },
                      h('span', { className: 'wm-mp-name', title: itemName }, itemName),
                      h('span', { className: 'wm-mp-path', title: item.path }, missing ? `${t('mpMissing')} · ${item.path}` : item.path)),
                    h('button', {
                      type: 'button',
                      className: 'wm-mp-rm',
                      disabled: busy,
                      'aria-label': tf('mpRemove', { name: itemName }),
                      title: tf('mpRemove', { name: itemName }),
                      onClick: () => void mutateSessionProjects(sessionId, { action: 'remove', path: item.path }),
                    }, IconCloseOutlineRegular ? h(IconCloseOutlineRegular, { size: 12 }) : '×'))
                }))
                : h('p', { className: 'wm-mp-empty' }, state.loading ? t('mpLoading') : (hasHostEnvs ? t('mpEmptyHintWithEnv') : t('mpEmptyHint'))))
              : h('p', { className: 'wm-mp-empty' }, state.loading ? t('mpLoading') : (hasHostEnvs ? t('mpEmptyHintWithEnv') : t('mpEmptyHint'))),
            wsItems.length > 0 ? h('div', { className: 'wm-mp-section' },
              h('div', { className: 'wm-mp-section-label' }, t('mpWorkspaces')),
              h('div', { className: 'wm-mp-search' },
                IconSearchOutlineRegular ? h(IconSearchOutlineRegular, { size: 13 }) : null,
                h('input', {
                  type: 'text',
                  className: 'wm-mp-search-input',
                  value: query,
                  placeholder: t('mpSearch'),
                  'aria-label': t('mpSearch'),
                  onChange: event => setQuery(event.target.value),
                  onKeyDown: event => {
                    if (isImeComposing(event)) return
                    if (event.key === 'Escape' && query) {
                      event.stopPropagation()
                      setQuery('')
                    }
                  },
                })),
              filteredWorkspaces.length === 0
                ? h('p', { className: 'wm-mp-none' }, t('mpNoWorkspaces'))
                : h('ul', { className: 'wm-mp-ws-list' }, filteredWorkspaces.map(ws => {
                  const norm = normDirPath(ws.path)
                  const inWorkspace = wsFolderNorms.has(norm)
                  const active = !inWorkspace && attachedByNorm.has(norm)
                  const disabled = busy || inWorkspace || (!active && limitReached)
                  return h('li', { key: ws.workspaceId || ws.path },
                    h('button', {
                      type: 'button',
                      className: active ? 'wm-mp-ws-row is-active' : (inWorkspace ? 'wm-mp-ws-row is-inherited' : 'wm-mp-ws-row'),
                      disabled,
                      'aria-pressed': active || inWorkspace,
                      title: inWorkspace ? t('mpAlreadyInWorkspace') : undefined,
                      onClick: () => void handleToggleWorkspace(ws),
                    },
                    h('div', { className: 'wm-mp-meta' },
                      h('span', { className: 'wm-mp-name', title: ws.title || dirNameOf(ws.path) }, ws.title || dirNameOf(ws.path)),
                      h('span', { className: 'wm-mp-path', title: ws.path }, ws.path)),
                    inWorkspace
                      ? (Tag ? h(Tag, { tone: 'quiet' }, t('mpWorkspaceBadge')) : h('span', { className: 'wm-mp-tag' }, t('mpWorkspaceBadge')))
                      : h('span', { className: 'wm-mp-check', 'aria-hidden': true },
                        active
                          ? (IconCheckOutlineRegular ? h(IconCheckOutlineRegular, { size: 14 }) : '✓')
                          : (IconPlusOutlineRegular ? h(IconPlusOutlineRegular, { size: 14 }) : '+'))))
                }))) : null),
          h('div', { className: 'wm-mp-foot' },
            canPickDir ? h('div', { className: 'wm-mp-foot-actions' },
              h(Button, {
                variant: 'outline',
                size: 'sm',
                className: 'wm-mp-foot-btn',
                disabled: busy || limitReached,
                onClick: () => setPicking(true),
              }, t('mpBrowse')),
              h(Button, {
                variant: 'outline',
                size: 'sm',
                className: 'wm-mp-foot-btn',
                'aria-expanded': showCustom,
                disabled: busy,
                onClick: () => setShowCustom(v => !v),
              }, t('mpCustomToggle'))) : null,
            customVisible ? h('div', { className: 'wm-mp-custom' },
              Input
                ? h(Input, {
                  ref: customInputRef,
                  className: 'wm-mp-custom-in',
                  value: customPath,
                  disabled: busy || limitReached,
                  placeholder: t('mpCustomPath'),
                  'aria-label': t('mpCustomPath'),
                  onChange: event => setCustomPath(event.target.value),
                  onKeyDown: event => {
                    if (isImeComposing(event)) return
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      void handleCustomAdd()
                    } else if (event.key === 'Escape' && customPath) {
                      event.stopPropagation()
                      setCustomPath('')
                    }
                  },
                })
                : h('input', {
                  ref: customInputRef,
                  type: 'text',
                  className: 'wm-mp-custom-in',
                  value: customPath,
                  disabled: busy || limitReached,
                  placeholder: t('mpCustomPath'),
                  'aria-label': t('mpCustomPath'),
                  onChange: event => setCustomPath(event.target.value),
                  onKeyDown: event => {
                    if (isImeComposing(event)) return
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      void handleCustomAdd()
                    } else if (event.key === 'Escape' && customPath) {
                      event.stopPropagation()
                      setCustomPath('')
                    }
                  },
                }),
              h(Button, {
                variant: 'primary',
                size: 'sm',
                className: 'wm-mp-add-btn',
                disabled: busy || limitReached || !customPath.trim(),
                onClick: () => void handleCustomAdd(),
              }, t('mpAdd'))) : null))

          return Portal ? h(Portal, null, panel) : panel
        }

        function MultiProjectsControl({ sessionId, useDocumentPortal, placement, renderFactorySlot }) {
          useSource(ctx.locale)
          const Portal = useDocumentPortal?.()
          const workspacesSnap = useSource(ctx.workspaces.list)
          const envs = React.useSyncExternalStore(subscribeEnvs, getEnvs)
          const unavailable = React.useSyncExternalStore(subscribeUnavailable, getUnavailable)
          const state = React.useSyncExternalStore(
            React.useCallback(fn => subscribeMp(sessionId, fn), [sessionId]),
            React.useCallback(() => getMpSnapshot(sessionId), [sessionId]),
          )
          const [open, setOpen] = React.useState(false)
          const anchorRef = React.useRef(null)
          React.useEffect(() => {
            if (sessionId) void loadSessionProjects(sessionId, false)
          }, [sessionId])
          React.useEffect(() => {
            setOpen(false)
          }, [sessionId])
          const close = React.useCallback(refocus => {
            setOpen(false)
            if (refocus) anchorRef.current?.focus?.({ preventScroll: true })
          }, [])
          if (!sessionId) return null
          const wsItems = Array.isArray(workspacesSnap?.items) ? workspacesSnap.items : []
          const { workspaceFolders, sessionFolders } = resolveSessionFolders(sessionId, wsItems, envs, unavailable, state)
          const allProjects = [...workspaceFolders, ...sessionFolders]
          const count = allProjects.length
          const hasWarn = allProjects.some(item => item.status && item.status !== 'directory')
          const tipLines = []
          if (count === 0) {
            tipLines.push(t('mpAttachTip'))
          } else if (workspaceFolders.length > 0 && sessionFolders.length > 0) {
            tipLines.push(tf('mpWorkspaceTipGroup', { n: workspaceFolders.length }))
            for (const item of workspaceFolders.slice(0, 3)) tipLines.push(`${item.label || dirNameOf(item.path)}: ${item.path}`)
            tipLines.push(tf('mpSessionTipGroup', { n: sessionFolders.length }))
            for (const item of sessionFolders.slice(0, 3)) tipLines.push(`${item.label || dirNameOf(item.path)}: ${item.path}`)
          } else if (workspaceFolders.length > 0) {
            tipLines.push(tf('mpWorkspaceTipGroup', { n: workspaceFolders.length }))
            for (const item of workspaceFolders.slice(0, 6)) tipLines.push(`${item.label || dirNameOf(item.path)}: ${item.path}`)
          } else {
            tipLines.push(tf('mpActiveTip', { n: sessionFolders.length }))
            for (const item of sessionFolders.slice(0, 6)) tipLines.push(`${item.label || dirNameOf(item.path)}: ${item.path}`)
          }
          const tipLabel = tipLines.join('\n')
          const IconComp = IconProjectAddOutlineRegular || IconFolder
          const cls = [
            'wm-mp-trigger',
            placement === 'hero' ? 'wm-mp-hero' : 'wm-mp-composer',
            count > 0 ? 'is-active' : 'is-empty',
            hasWarn ? 'is-warn' : '',
          ].filter(Boolean).join(' ')
          const button = h('button', {
            ref: anchorRef,
            type: 'button',
            className: cls,
            'aria-haspopup': 'dialog',
            'aria-expanded': open,
            'aria-label': count === 0 ? t('mpAttachTip') : tf('mpActiveTip', { n: count }),
            title: Tooltip ? undefined : tipLabel,
            onClick: () => {
              if (!open && typeof document !== 'undefined') {
                for (const pop of document.querySelectorAll('[popover]:popover-open')) {
                  try { pop.hidePopover?.() } catch {}
                }
                if (!document.querySelector('[role="dialog"][aria-modal="true"]') && document.querySelector('[data-menu-popup],[role="menu"],[role="listbox"]')) {
                  ;(document.activeElement || document).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }))
                }
              }
              setOpen(v => !v)
            },
          },
          h('span', { className: 'wm-mp-trigger-ico', 'aria-hidden': true }, h(IconComp, { size: 15 })),
          count === 1
            ? h(React.Fragment, null,
              h('span', { className: 'wm-mp-chip-name', title: allProjects[0].path || allProjects[0].label }, allProjects[0].label || dirNameOf(allProjects[0].path)),
              h('span', { className: 'wm-mp-chip-short' }, tf('mpCountChip', { n: 1 })))
            : count > 1
              ? h('span', { className: 'wm-mp-chip-count' }, tf('mpCountChip', { n: count }))
              : null,
          hasWarn ? h('span', { className: 'wm-mp-warn-dot', 'aria-hidden': true }) : null)

          return h(React.Fragment, null,
            Tooltip
              ? h(Tooltip, {
                label: tipLabel,
                side: placement === 'hero' ? 'bottom' : 'top',
                delayMs: 350,
                disabled: open,
                portal: true,
              }, button)
              : button,
            open ? h(MultiProjectsPopover, { sessionId, anchor: anchorRef, placement, onClose: close, Portal, state, renderFactorySlot }) : null)
        }

        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left',
          id: `${NS}-projects`,
          order: 75,
          locale: NS,
        }, props => h(MultiProjectsControl, { ...props, placement: 'composer', key: props.sessionId || 'composer' })))

        ctx.slots.inject('conversation.hero.options', () => ctx.slots.register({
          name: 'conversation.hero.options',
          id: `${NS}-projects-hero`,
          order: 20,
          locale: NS,
        }, props => h(MultiProjectsControl, { ...props, placement: 'hero', key: props.sessionId || 'hero' })))

        function installWorkspacePicker() {
          if (typeof ctx.slots.entries !== 'function' || typeof ctx.slots.subscribe !== 'function') {
            return { getSnapshot: () => false, subscribe: () => () => {} }
          }
          const HERO = 'conversation.hero.workspace'
          const HERO_FLOW = `${HERO}.directoryFlow`
          const injectCache = new WeakMap()
          const hookCache = new WeakMap()
          const observableHook = source => {
            let hook = hookCache.get(source)
            if (!hook) {
              const subscribe = fn => source.subscribe(fn)
              hook = function useObservable(selector) {
                const cacheRef = React.useRef({ raw: undefined, selector: undefined, selected: undefined, hasValue: false })
                const getSelected = () => {
                  const raw = source.getSnapshot()
                  const cache = cacheRef.current
                  if (cache.hasValue && Object.is(cache.raw, raw) && Object.is(cache.selector, selector)) {
                    return cache.selected
                  }
                  const next = typeof selector === 'function' ? selector(raw) : raw
                  cache.raw = raw
                  cache.selector = selector
                  if (!cache.hasValue || !Object.is(cache.selected, next)) {
                    cache.selected = next
                  }
                  cache.hasValue = true
                  return cache.selected
                }
                return React.useSyncExternalStore(subscribe, getSelected)
              }
              hookCache.set(source, hook)
            }
            return hook
          }
          const EMPTY_INJECT = { plain: {}, hookProps: {} }
          const resolveInject = entry => {
            if (!entry) return EMPTY_INJECT
            let cached = injectCache.get(entry)
            if (!cached) {
              const { hooks, ...plain } = (typeof entry.inject === 'function' ? entry.inject?.() : entry.inject) ?? {}
              const hookProps = {}
              for (const [key, source] of Object.entries(hooks ?? {})) {
                if (key && typeof source?.subscribe === 'function' && typeof source.getSnapshot === 'function') {
                  hookProps[`use${key[0].toUpperCase()}${key.slice(1)}`] = observableHook(source)
                }
              }
              cached = { plain, hookProps }
              injectCache.set(entry, cached)
            }
            return cached
          }
          const useBoundT = ns => {
            const localeSnap = useSource(ctx.locale)
            return React.useMemo(() => {
              if (!ns) return null
              const bound = ctx.locale.bind(ns)
              return (key, params) => bound(key, params)
            }, [ns, localeSnap?.revision, localeSnap?.active])
          }
          const heroFlowSource = {
            getSnapshot: () => ctx.slots.entries(HERO_FLOW).length > 0,
            subscribe: fn => ctx.slots.subscribe(HERO_FLOW, fn),
          }
          const useHeroFlowFallback = observableHook(heroFlowSource)
          const createWorkspaceFallback = input => ctx.workspaces.create(input)
          const getVersionOf = slotKey => ctx.slots.getVersion?.(slotKey) ?? 0
          const flowSubscribers = new Map()
          const subscribeFlow = slotKey => {
            let fn = flowSubscribers.get(slotKey)
            if (!fn) {
              fn = listener => ctx.slots.subscribe(slotKey, listener)
              flowSubscribers.set(slotKey, fn)
            }
            return fn
          }
          function DirectoryFlowOutlet({ slotKey, owner, renderFactorySlot }) {
            React.useSyncExternalStore(subscribeFlow(slotKey), () => getVersionOf(slotKey))
            const entry = (typeof ctx.slots.entriesOfSlot === 'function' ? ctx.slots.entriesOfSlot(slotKey) : ctx.slots.entries(slotKey))[0]
            const { plain: flowPlain, hookProps: flowHooks } = resolveInject(entry)
            const flowT = useBoundT(typeof entry?.locale === 'string' ? entry.locale : null)
            if (!entry?.component) return null
            const FlowComp = entry.component
            return h(FlowComp, { ...flowPlain, ...flowHooks, ...(flowT ? { t: flowT } : {}), ...owner, renderFactorySlot })
          }
          let base = null
          function SortedWorkspacePicker(props) {
            const current = base
            const { plain: basePlain, hookProps } = resolveInject(current)
            const baseLocale = typeof current?.locale === 'string' ? current.locale : null
            const boundT = useBoundT(baseLocale)
            if (!current?.component) return null
            const BaseComp = current.component
            const baseHookProps = { useDirectoryFlow: useHeroFlowFallback, ...hookProps }
            return h(BaseComp, {
              ...props,
              createWorkspace: createWorkspaceFallback,
              ...basePlain,
              ...baseHookProps,
              t: boundT ?? props.t,
              useWorkspaces: useSortedWorkspaces,
              renderSlot: (slotKey, owner) => h(DirectoryFlowOutlet, { slotKey, owner, renderFactorySlot: props.renderFactorySlot }),
            })
          }
          ctx.slots.inject(HERO, () => {
            let dispose = null
            const sync = () => {
              const next = ctx.slots.entries(HERO).find(entry => entry.component !== SortedWorkspacePicker) ?? null
              if (next === base) return
              dispose?.()
              dispose = null
              base = next
              if (!base) return
              dispose = ctx.slots.register({ name: HERO, priority: -10 }, SortedWorkspacePicker)
            }
            const unsubscribe = ctx.slots.subscribe(HERO, sync)
            sync()
            return () => {
              unsubscribe?.()
              dispose?.()
              dispose = null
              base = null
            }
          })
          return { ...heroFlowSource, slotKey: HERO_FLOW, Outlet: DirectoryFlowOutlet }
        }

        ctx.inject?.(['chatToolHighlights'], scope => {
          const reg = scope.chatToolHighlights
          if (typeof reg?.register !== 'function') return
          scope.effect(() => reg.register('session_projects', ({ block, locale }) => {
            if (!block || !('kind' in block) || block.isError) return null
            let args = {}
            const raw = block.call?.argsRaw ?? block.argsRaw
            if (typeof raw === 'string' && raw.trim()) {
              try { const o = JSON.parse(raw); if (o && typeof o === 'object' && !Array.isArray(o)) args = o } catch {}
            }
            const action = String((typeof block.args?.text === 'function' ? block.args.text('action') : args.action) ?? '').trim()
            if (action !== 'add' && action !== 'remove' && action !== 'clear') return null
            const rawPath = String((typeof block.args?.text === 'function' ? block.args.text('path') : args.path) ?? '').trim()
            const rawLabel = String((typeof block.args?.text === 'function' ? block.args.text('label') : args.label) ?? '').trim()
            const baseName = rawLabel || rawPath.replace(/\/+$/, '').split('/').pop() || ''
            const zh = locale === 'zh'
            const verb = action === 'add' ? (zh ? '挂载目录' : 'Mounted dir')
              : action === 'remove' ? (zh ? '移除目录' : 'Unmounted dir')
                : (zh ? '清空目录' : 'Cleared dirs')
            return {
              id: `wm:sp:${block.callId}`,
              dedupeKey: 'builtin:session-projects',
              priority: 2,
              tone: 'neutral',
              icon: 'edit',
              label: baseName ? `${verb} · ${baseName}` : verb,
              detail: rawPath || undefined,
              callId: block.callId,
            }
          }), 'workspace-manager: highlight session_projects')
        })
      },
      _internal: { EN, ZH, sortWorkspacesBySessions },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.wm-foot-btn{display:flex;align-items:center;gap:var(--dsh-sidebar-label-gap,8px);width:100%;min-height:32px;margin:0;padding:5px calc(var(--dsh-sidebar-row-padding,12px) - var(--dsh-sidebar-paint-inset,3px));box-sizing:border-box;border:0;border-inline:var(--dsh-sidebar-paint-inset,3px) solid transparent;border-radius:var(--dsw-radius-md,8px);background:transparent;background-clip:padding-box;color:var(--dsw-alias-label-secondary);font:inherit;line-height:22px;cursor:pointer;text-align:left;transition:background-color .15s,color .15s}
.wm-foot-btn[data-wide=false]{display:none}
.wm-foot-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
@media (hover:hover){.wm-foot-btn:hover{background-color:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
@media (max-width:768px){.wm-foot-btn{display:none}}


.wm-cu{display:flex;flex-direction:column;gap:12px;min-width:0}
.wm-cu :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.wm-cu-block{border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);overflow:hidden;background:var(--dsw-alias-card-fill)}
.wm-cu-head{display:flex;align-items:center;gap:8px;padding:9px 12px;background:var(--dsw-alias-bg-layer-1);user-select:none}
.wm-cu-head-btn{flex:1;min-width:0;display:flex;align-items:center;gap:8px;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;font-weight:500;text-align:left;padding:0;cursor:pointer}
.wm-cu-count{font-size:12px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.wm-cu-list{list-style:none;margin:0;padding:0;border-top:.5px solid var(--dsw-alias-border-l1)}
.wm-cu-item{display:flex;align-items:center;gap:10px;padding:8px 12px;border-top:.5px solid var(--dsw-alias-border-l1)}
.wm-cu-item:first-child{border-top:0}
.wm-cu-meta{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.wm-cu-name{min-width:0;font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wm-cu-sub{min-width:0;font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wm-cu-act{flex:none;min-width:64px;height:26px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}
.wm-cu-act:disabled{opacity:.5;cursor:default}
@media (hover:hover){.wm-cu-act:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}
.wm-cu-cards{display:flex;flex-direction:column;gap:8px}
.wm-cu-card{display:flex;align-items:center;gap:10px;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-card-fill)}
.wm-cu-note{margin:0;font-size:11.5px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.wm-cu-confirm{display:flex;flex-direction:column;gap:12px;max-height:56dvh;overflow:auto;overscroll-behavior:contain}
.wm-cu-confirm p{margin:0;font-size:12.5px;line-height:19px;color:var(--dsw-alias-label-secondary)}
.wm-cu-confirm-sec{display:flex;flex-direction:column;gap:6px}
.wm-cu-confirm-head{font-size:13px;font-weight:600;line-height:18px;color:var(--dsw-alias-label-primary)}
.wm-cu-confirm-warn{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.wm-cu-confirm-paths{margin:0;padding:8px 10px;list-style:none;max-height:24dvh;overflow:auto;overscroll-behavior:contain;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-markdown-code-block);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary)}
.wm-cu-confirm-paths li{overflow-wrap:anywhere}
.wm-cu-confirm-paths li+li{margin-top:6px;padding-top:6px;border-top:.5px solid var(--dsw-alias-border-l1)}
.wm-cu-confirm-primary{font-weight:500;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.wm-cu-confirm-sub{margin-top:1px;font-size:11.5px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.wm-cu-err{margin:0;font-size:12px;color:var(--dsw-alias-state-error-primary);white-space:pre-line;overflow-wrap:anywhere;max-height:24dvh;overflow:auto}
.wm-cu-card .wm-cu-sub{white-space:normal;overflow-wrap:anywhere}
.wm-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:var(--dsw-alias-state-error-primary);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color,#fff);color:var(--dsw-alias-label-on-color,#fff)}
[data-content-phase=hero] .wm-mp-composer{display:none}
.wm-mp-trigger{position:relative;display:inline-flex;align-items:center;justify-content:center;gap:5px;flex:none;height:28px;min-width:28px;padding:0;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;font-weight:500;line-height:20px;white-space:nowrap;cursor:pointer;transition:background-color .15s,color .15s}
.wm-mp-trigger.is-active{padding:0 8px;color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-active,var(--dsw-alias-bg-layer-1));box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l2)}
.wm-mp-trigger.is-warn{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.wm-mp-trigger[aria-expanded=true]{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.wm-mp-trigger:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@media (hover:hover){.wm-mp-trigger:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.wm-mp-trigger-ico{display:inline-flex;align-items:center;justify-content:center;flex:none}
.wm-mp-chip-name{max-width:132px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wm-mp-chip-short{display:none;font-variant-numeric:tabular-nums;font-size:12px}
.wm-mp-chip-count{font-variant-numeric:tabular-nums;font-size:12px}
.wm-mp-warn-dot{width:6px;height:6px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-state-warn-primary);flex:none}
@media (max-width:600px){.wm-mp-chip-name{display:none}.wm-mp-chip-short{display:inline}.wm-mp-trigger.wm-mp-hero{width:28px;min-width:28px;padding:0}.wm-mp-trigger.wm-mp-hero.is-active{width:auto;padding:0 6px}}
@container (max-width:460px){.wm-mp-chip-name{display:none}.wm-mp-chip-short{display:inline}}
.wm-mp-pop{position:fixed;z-index:88;display:flex;flex-direction:column;border:0;border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter);-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);color:var(--dsw-alias-label-primary);font-size:12px;line-height:18px;overflow:hidden;margin-bottom:env(safe-area-inset-bottom,0px)}
body[data-ds-dark-theme] .wm-mp-pop{--dsw-elevation-stroke-color:var(--dsw-alias-border-l3)}
@media (max-width:768px),(pointer:coarse){.wm-mp-pop{background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));backdrop-filter:none;-webkit-backdrop-filter:none}}
.wm-mp-pop :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.wm-mp-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-bottom:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l1);flex:none}
.wm-mp-head-actions{display:flex;align-items:center;gap:4px;flex:none}
.wm-mp-title-wrap{display:flex;align-items:center;gap:6px;min-width:0}
.wm-mp-title{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wm-mp-limit{font-size:11px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);padding:1px 6px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-1);flex:none}
.wm-mp-clear,.wm-mp-link{border:0;border-radius:var(--dsw-radius-xs,6px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;padding:2px 6px;cursor:pointer;flex:none}
.wm-mp-clear:disabled,.wm-mp-link:disabled{opacity:.5;cursor:default}
@media (hover:hover){.wm-mp-clear:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-error-primary)}.wm-mp-link:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.wm-mp-group{display:flex;flex-direction:column;gap:5px}
.wm-mp-group-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.wm-mp-pill-ws{background:var(--dsw-alias-bg-layer-1);border-color:var(--dsw-alias-border-l1)}
.wm-mp-ws-row.is-inherited{opacity:.72}
.wm-mp-err{padding:7px 12px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:17px;border-bottom:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l1);flex:none;overflow-wrap:anywhere}
.wm-mp-body{display:flex;flex-direction:column;gap:8px;padding:10px 12px;overflow-y:auto;overscroll-behavior:contain;min-height:0;flex:1}
.wm-mp-primary,.wm-mp-pill{display:flex;align-items:center;gap:8px;padding:7px 9px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-1);min-width:0}
.wm-mp-pill{background:var(--dsw-alias-card-fill,var(--dsw-alias-bg-base));border-color:var(--dsw-alias-border-l2)}
.wm-mp-pill.is-warn{border-color:var(--dsw-alias-state-warn-primary)}
.wm-mp-ico{display:inline-flex;align-items:center;justify-content:center;color:var(--dsw-alias-label-secondary);flex:none}
.wm-mp-meta{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.wm-mp-name{font-size:12.5px;font-weight:500;color:var(--dsw-alias-label-primary);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wm-mp-path{font-size:11px;color:var(--dsw-alias-label-tertiary);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.wm-mp-pill.is-warn .wm-mp-path{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.wm-mp-tag{flex:none;padding:1px 6px;border-radius:999px;corner-shape:round;border:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px}
.wm-mp-mounted{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px}
.wm-mp-rm{flex:none;width:24px;height:24px;padding:0;border:0;border-radius:var(--dsw-radius-xs,6px);background:transparent;color:var(--dsw-alias-label-tertiary);display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.wm-mp-rm:disabled{opacity:.4;cursor:default}
@media (hover:hover){.wm-mp-rm:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-state-error-primary)}}
.wm-mp-empty{margin:0;padding:2px 2px 4px;font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary)}
.wm-mp-section{display:flex;flex-direction:column;gap:6px;padding-top:8px;border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l1)}
.wm-mp-section-label{font-size:11px;font-weight:500;color:var(--dsw-alias-label-tertiary)}
.wm-mp-search{display:flex;align-items:center;gap:6px;min-height:32px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-tertiary)}
.wm-mp-search-input{flex:1;min-width:0;min-height:32px;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;outline:none}
.wm-mp-none{margin:0;padding:8px 4px;font-size:12px;color:var(--dsw-alias-label-tertiary);text-align:center}
.wm-mp-ws-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:2px;max-height:168px;overflow-y:auto;overscroll-behavior:contain}
.wm-mp-ws-row{width:100%;display:flex;align-items:center;gap:8px;padding:6px 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer;min-width:0}
.wm-mp-ws-row:disabled{opacity:.45;cursor:default}
.wm-mp-ws-row.is-active{background:var(--dsw-alias-interactive-bg-hover-solid)}
@media (hover:hover){.wm-mp-ws-row:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}
.wm-mp-check{flex:none;width:18px;height:18px;display:inline-flex;align-items:center;justify-content:center;color:var(--dsw-alias-label-tertiary)}
.wm-mp-ws-row.is-active .wm-mp-check{color:var(--dsw-alias-state-business-primary)}
.wm-mp-foot{display:flex;flex-direction:column;gap:8px;padding:8px 12px max(10px,env(safe-area-inset-bottom,0px));border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l1);flex:none}
.wm-mp-foot-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.wm-mp-foot-btn.wm-mp-foot-btn{height:28px;font-size:12px}
.wm-mp-custom{display:flex;align-items:center;gap:6px;min-width:0}
.wm-mp-custom-in{flex:1;min-width:0;min-height:32px;font-size:12px}
input.wm-mp-custom-in{padding:0 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px}
.wm-mp-add-btn.wm-mp-add-btn{flex:none;min-height:32px;padding:0 10px;font-size:12px}
@media (pointer:coarse){.wm-mp-trigger{height:auto;min-height:36px;min-width:36px}.wm-mp-search,.wm-mp-search-input,.wm-mp-custom-in{min-height:40px}.wm-mp-search-input,.wm-mp-custom-in,.wm-mp-custom-in input{font-size:16px}.wm-mp-ws-row{min-height:40px}.wm-mp-rm{width:36px;height:36px}.wm-cu-act,.wm-mp-clear,.wm-mp-link{min-height:36px}}
@media (prefers-reduced-motion:reduce){.wm-foot-btn,.wm-mp-trigger{transition:none}}
` },
    },
  }),
})
