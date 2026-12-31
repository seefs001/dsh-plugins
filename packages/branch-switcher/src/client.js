window.__ModuleLoader__.load({
  id: 'dsh-branch-switcher',
  factory(require) {
    const React = require('react')
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const {
      DisclosureRow, TextShimmer,
      Menu, MenuItemButton, Modal, Button, Tag, Tooltip,
      IconGitBranchOutlineRegular,
      IconBranchOutlineRegular,
      IconCheckOutlineRegular,
      IconCloseOutlineRegular,
      IconDownloadOutlineRegular,
      IconLoadingOutlineRegular,
      IconPlusOutlineRegular,
      IconChevronDownOutlineRegular,
      IconInspectOutlineRegular,
      IconWarningTriangleOutlineRegular,
    } = prim
    const BranchGlyph = IconGitBranchOutlineRegular ?? IconBranchOutlineRegular
    const h = React.createElement
    const NS = 'branchSwitcher'
    const SLOT = 'conversation.hero.options'
    const ENTRIES = ['worktree-ui.option', 'forge-panel.worktree']
    const EN = {
      switch: 'Switch branch', search: 'Search local branches', loading: 'Loading branches…', switching: 'Switching branch…',
      current: 'Current', detached: 'Detached HEAD', empty: 'No matching local branches.', retry: 'Retry', close: 'Close', cancel: 'Cancel',
      confirmTitle: 'Switch branch?',
      confirmDesc: 'Switching changes the shared working directory for all sessions using it. Git blocks switches with conflicting uncommitted changes.',
      confirmAction: 'Switch branch',
      dirtyWarn: '{n} uncommitted changes in this working tree. Conflicting changes will block switching.',
      dirtyWarnOne: '1 uncommitted change in this working tree. Conflicting changes will block switching.',
      checking: 'Checking working tree and target…', unknown: 'Target comparison unavailable', clean: 'No uncommitted changes',
      dirtyUnknown: 'Working tree status unknown', acceptUnknown: 'Switch despite unknown status', tvList: 'List branches',
      ahead: '↑{n} ahead of target',
      behind: '↓{n} behind target',
      branchSynced: 'Up to date with target',
      hint: 'Switches the shared working directory for all sessions using it.',
      local: 'Local branches only. Branches with a configured upstream can pull updates directly.',
      pull: 'Pull {upstream}',
      pullBehind: 'Pull {upstream} (↓{n})',
      pulling: 'Pulling {upstream}…',
      pullReadonly: 'Pulling updates is unavailable in read-only mode.',
      upstreamGone: 'gone',
      pullBlockedTitle: 'Pull stopped for {branch}',
      pullReasonMergeConflict: 'Merge conflict with {upstream}. Repository left untouched.',
      pullReasonDirty: 'Uncommitted local changes overlap with {upstream}. Repository left untouched.',
      pullReasonInProgress: 'Repository has an unfinished {state} in progress.',
      pullReasonNoUpstream: 'No upstream tracking branch is configured for {branch}.',
      pullReasonUpstreamMissing: 'Configured upstream {upstream} could not be found.',
      pullReasonOtherWorktree: 'Checked out in another worktree ({path}).',
      pullReasonGitTooOld: 'Safe diverged pull requires Git 2.38+ ({version}).',
      pullReasonUnrelated: 'Commit histories with {upstream} are unrelated.',
      pullReasonUnborn: 'Branch has no commits yet.',
      pullReasonRefChanged: 'Branch changed while pulling. Please retry.',
      pullReasonFailed: 'Failed to pull {upstream}: {detail}',
      pullFilesLabel: 'Affected files ({n})',
      worktree: 'New worktree', worktreeBusy: 'Creating worktree…', worktreeHint: 'Create an isolated checkout when the first message is sent.',
      readonly: 'Branch switching is unavailable in read-only mode.',
      refreshFailed: 'Switched branches, though the panel failed to refresh:', changed: 'Switched to {branch}', choose: 'Switch to {branch}',
      tvTitle: 'Branch switcher', tvStopped: 'Stopped', tvInspect: 'Inspect', tvInput: 'IN', tvOutput: 'OUT', tvCount: '{n} branches',
      tvPull: 'Pull upstream', tvUpToDate: 'Up to date', tvFastForward: 'Fast-forwarded', tvMerged: 'Merged', tvConflict: 'Conflict', tvBlocked: 'Blocked',
    }
    const ZH = {
      switch: '切换分支', search: '搜索本地分支', loading: '正在加载分支…', switching: '正在切换分支…',
      current: '当前', detached: '游离 HEAD', empty: '没有匹配的本地分支。', retry: '重试', close: '关闭', cancel: '取消',
      confirmTitle: '切换分支？',
      confirmDesc: '切换会修改当前工作目录，共用同一目录的其他会话也会同步变更。若未提交改动存在冲突，Git 会阻止切换。',
      confirmAction: '确认切换',
      dirtyWarn: '当前工作区有 {n} 项未提交改动，若与目标分支冲突会阻止切换。',
      dirtyWarnOne: '当前工作区有 1 项未提交改动，若与目标分支冲突会阻止切换。',
      checking: '正在检查工作区并比较目标分支…', unknown: '与目标分支的差异未知', clean: '无未提交改动',
      dirtyUnknown: '工作区改动未知', acceptUnknown: '接受未知状态并切换', tvList: '列出分支',
      ahead: '相对目标领先 ↑{n}',
      behind: '相对目标落后 ↓{n}',
      branchSynced: '与目标分支提交一致',
      hint: '切换当前共享目录的分支，共用该目录的会话会同步变更。',
      local: '仅限已有本地分支；已配置上游的分支可直接拉取更新。',
      pull: '拉取 {upstream}',
      pullBehind: '拉取 {upstream}（↓{n}）',
      pulling: '正在拉取 {upstream}…',
      pullReadonly: '只读模式下不能拉取更新。',
      upstreamGone: '上游已删',
      pullBlockedTitle: '已阻止拉取 {branch}',
      pullReasonMergeConflict: '与 {upstream} 存在合并冲突，未拉取且未修改仓库。',
      pullReasonDirty: '本地未提交改动与 {upstream} 更新重叠，未拉取且未修改仓库。',
      pullReasonInProgress: '仓库存在未完成的 {state} 状态，未执行拉取。',
      pullReasonNoUpstream: '分支 {branch} 未配置上游跟踪分支，未自动猜测远端。',
      pullReasonUpstreamMissing: '配置的上游 {upstream} 不存在或已失效。',
      pullReasonOtherWorktree: '该分支已在其他工作树（{path}）检出，未覆盖。',
      pullReasonGitTooOld: '分叉冲突预检需要 Git 2.38+（当前 {version}），已安全阻止。',
      pullReasonUnrelated: '与 {upstream} 的提交历史不相关，未执行合并。',
      pullReasonUnborn: '该分支尚无提交。',
      pullReasonRefChanged: '拉取期间分支已变化，请重试。',
      pullReasonFailed: '拉取 {upstream} 失败：{detail}',
      pullFilesLabel: '涉及文件（{n}）',
      worktree: '新建工作树', worktreeBusy: '正在创建工作树…', worktreeHint: '发送首条消息时创建独立工作目录。',
      readonly: '只读模式下不能切换分支。',
      refreshFailed: '分支已切换，但面板刷新失败：', changed: '已切换到 {branch}', choose: '切换到 {branch}',
      tvTitle: '切换分支', tvStopped: '已中止', tvInspect: '查看', tvInput: '输入', tvOutput: '输出', tvCount: '{n} 个分支',
      tvPull: '拉取上游', tvUpToDate: '已是最新', tvFastForward: '已快进更新', tvMerged: '已合并更新', tvConflict: '存在冲突', tvBlocked: '已阻止',
    }
    function Tip({ label, side = 'top', disabled = false, children }) {
      if (Tooltip) return h(Tooltip, { label, side, portal: true, disabled }, children)
      return children
    }
    function renderBtn({ variant = 'ghost', size = 'sm', icon, ...rest }, ...children) {
      if (Button) return h(Button, { variant, size, icon, ...rest }, ...children)
      return h('button', { type: 'button', ...rest }, icon, ...children)
    }
    function BranchIcon() {
      if (BranchGlyph) return h(BranchGlyph, { size: 14 })
      return null
    }
    function ChevronDownIcon() {
      if (IconChevronDownOutlineRegular) return h(IconChevronDownOutlineRegular, { size: 12 })
      return null
    }
    function PlusIcon() {
      if (IconPlusOutlineRegular) return h(IconPlusOutlineRegular, { size: 14 })
      return null
    }
    function CheckIcon() {
      if (IconCheckOutlineRegular) return h(IconCheckOutlineRegular, { size: 12 })
      return null
    }
    function DownloadIcon() {
      if (IconDownloadOutlineRegular) return h(IconDownloadOutlineRegular, { size: 14 })
      return h('span', { 'aria-hidden': true }, '↓')
    }
    function LoadingIcon() {
      if (IconLoadingOutlineRegular) return h(IconLoadingOutlineRegular, { size: 14, className: 'dbs-spin' })
      return h('span', { 'aria-hidden': true }, '…')
    }
    function CloseIcon() {
      if (IconCloseOutlineRegular) return h(IconCloseOutlineRegular, { size: 12 })
      return h('span', { 'aria-hidden': true }, '×')
    }
    function WarningIcon() {
      if (IconWarningTriangleOutlineRegular) return h(IconWarningTriangleOutlineRegular, { size: 14 })
      return null
    }
    function BranchRowItem({ icon, current, disabled, onSelect, children }) {
      if (MenuItemButton) {
        return h(MenuItemButton, { icon, current, disabled, onSelect }, children)
      }
      return h('button', {
        type: 'button',
        role: 'menuitem',
        className: 'dbs-row-fallback',
        disabled,
        'aria-current': current ? 'page' : undefined,
        onClick: onSelect,
      }, icon, children)
    }
    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'en', EN))
        ctx.effect(() => ctx.locale.register(NS, 'zh', ZH))
        const t = ctx.locale.bind(NS)
        const fmt = (key, vars) => {
          let out = t(key)
          for (const [k, v] of Object.entries(vars ?? {})) {
            out = out.replace(`{${k}}`, () => String(v ?? ''))
          }
          return out
        }
        const tf = (key, branch) => fmt(key, { branch })
        function describePullNotice(notice) {
          if (!notice) return ''
          const branch = notice.branch ?? ''
          const upstream = notice.upstream ?? ''
          switch (notice.reason) {
            case 'merge_conflict': return fmt('pullReasonMergeConflict', { branch, upstream })
            case 'dirty_worktree': return fmt('pullReasonDirty', { branch, upstream })
            case 'repo_in_progress': return fmt('pullReasonInProgress', { state: notice.inProgress || 'git' })
            case 'no_upstream': return fmt('pullReasonNoUpstream', { branch })
            case 'upstream_missing': return fmt('pullReasonUpstreamMissing', { branch, upstream })
            case 'checked_out_elsewhere': return fmt('pullReasonOtherWorktree', { path: notice.worktreePath || '' })
            case 'git_too_old': return fmt('pullReasonGitTooOld', { version: notice.gitVersion || '' })
            case 'unrelated_histories': return fmt('pullReasonUnrelated', { branch, upstream })
            case 'unborn_branch': return fmt('pullReasonUnborn', { branch })
            case 'ref_changed': return fmt('pullReasonRefChanged', { branch })
            default: return fmt('pullReasonFailed', { upstream: upstream || branch, detail: notice.message || '' })
          }
        }
        async function request(sessionId, args, signal) {
          const response = await fetch('branch-switcher/op', {
            method: 'POST',
            headers: { accept: 'application/json', 'content-type': 'application/json' },
            body: JSON.stringify({ ...args, sessionId }),
            signal,
          })
          let data
          try { data = await response.json() } catch { throw new Error(`HTTP ${response.status}`) }
          if (!response.ok || !data?.ok) throw new Error(data?.message || `HTTP ${response.status}`)
          return data.value
        }
        function BranchSeat(props) {
          const useWorktreeState = props.useWorktree ?? props.usePanel ?? (() => null)
          const panel = useWorktreeState(snapshot => snapshot.state)
          React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
          const [pending, setPending] = React.useState(false)
          const [creating, setCreating] = React.useState(false)
          const [loading, setLoading] = React.useState(false)
          const [pullingBranch, setPullingBranch] = React.useState(null)
          const [pullNotice, setPullNotice] = React.useState(null)
          const [listed, setListed] = React.useState(null)
          const [query, setQuery] = React.useState('')
          const [error, setError] = React.useState(null)
          const [worktreeError, setWorktreeError] = React.useState(null)
          const [open, setOpen] = React.useState(false)
          const [confirmTarget, setConfirmTarget] = React.useState(null)
          const [message, setMessage] = React.useState('')
          const [compact, setCompact] = React.useState(false)
          const rootRef = React.useRef(null)
          const button = React.useRef(null)
          const latestList = React.useRef(0)
          const latestPull = React.useRef(0)
          const listAbort = React.useRef(null)
          const checkAbort = React.useRef(null)
          const pullAbort = React.useRef(null)
          const mounted = React.useRef(true)
          React.useEffect(() => {
            mounted.current = true
            return () => {
              mounted.current = false
              listAbort.current?.abort()
              checkAbort.current?.abort()
              pullAbort.current?.abort()
            }
          }, [])
          const readonly = panel?.worktree.blocker === 'read-only'
          const state = panel?.checkout
          const visible = !(panel?.worktree.request || panel?.worktree.creation)
            && Boolean(panel?.worktree.editable && panel.worktree.blocker !== 'not-git' && state?.state === 'ready')
          React.useEffect(() => {
            if (!visible || typeof ResizeObserver !== 'function') {
              setCompact(false)
              return undefined
            }
            const el = rootRef.current
            const row = el?.closest?.('[class*="heroWorkspaceRow"]') || el?.parentElement?.parentElement || el?.parentElement
            if (!row) return undefined
            const ro = new ResizeObserver(entries => {
              const entry = entries[entries.length - 1]
              const width = entry?.contentRect?.width ?? 0
              setCompact(width > 0 && width <= 560)
            })
            ro.observe(row)
            return () => { ro.disconnect() }
          }, [visible])
          const branch = state?.state === 'ready' ? state.checkout.branch : null
          const label = branch ?? t('detached')
          const rows = (listed?.branches ?? []).filter(name => name.toLocaleLowerCase().includes(query.toLocaleLowerCase()))
          const close = () => {
            listAbort.current?.abort()
            setOpen(false)
          }
          React.useEffect(() => {
            if (!message) return undefined
            const timer = setTimeout(() => { if (mounted.current) setMessage('') }, 4000)
            return () => clearTimeout(timer)
          }, [message])
          async function load({ silent = false } = {}) {
            const id = ++latestList.current
            const active = () => mounted.current && latestList.current === id
            listAbort.current?.abort()
            const controller = new AbortController()
            listAbort.current = controller
            if (!silent) {
              setLoading(true); setError(null); setListed(null)
            }
            try {
              const result = await request(props.sessionId, { action: 'list' }, controller.signal)
              if (active()) {
                setListed(result)
                setError(null)
              }
            } catch (failure) {
              if (active() && !silent && failure?.name !== 'AbortError') setError(failure.message)
            }
            finally { if (active() && !silent) setLoading(false) }
          }
          function toggleMenu() {
            if (open) { close(); return }
            setQuery(''); setMessage(''); setConfirmTarget(null); setPullNotice(null); setOpen(true)
            void load()
          }
          async function pullBranch(target) {
            if (!target || !listed || pending || readonly || pullingBranch) return
            const id = ++latestPull.current
            const active = () => mounted.current && latestPull.current === id
            pullAbort.current?.abort()
            const controller = new AbortController()
            pullAbort.current = controller
            setPullingBranch(target)
            setError(null)
            setPullNotice(prev => (prev?.branch === target ? null : prev))
            try {
              const result = await request(
                props.sessionId,
                { action: 'pull', branch: target, root: listed.root, cwd: listed.cwd },
                controller.signal,
              )
              if (!active()) return
              if (result?.status === 'updated' || result?.status === 'up_to_date') {
                setPullNotice(null)
                void load({ silent: true })
                if (result.status === 'updated' && result.isCurrent) {
                  props.refresh?.()
                  const forgePanel = ctx.get?.('remote:forgePanel')
                  if (typeof forgePanel?.refresh === 'function') {
                    void Promise.resolve(forgePanel.refresh(props.sessionId)).catch(() => {})
                  }
                  if (typeof BroadcastChannel === 'function' && props.sessionId) {
                    try {
                      const ch = new BroadcastChannel('dsh-github-panel')
                      BroadcastChannel.prototype.postMessage.call(ch, { type: 'refresh', sessionId: props.sessionId })
                      ch.close()
                    } catch {}
                  }
                }
              } else {
                setPullNotice(result)
                void load({ silent: true })
              }
            } catch (failure) {
              if (active() && failure?.name !== 'AbortError') {
                const info = listed?.tracking?.[target]
                setPullNotice({
                  status: 'blocked',
                  reason: 'fetch_failed',
                  branch: target,
                  upstream: info?.upstream ?? '',
                  message: failure?.message || String(failure),
                })
              }
            } finally {
              if (active()) setPullingBranch(null)
            }
          }
          function cancelConfirm() {
            if (pending) return
            checkAbort.current?.abort()
            setConfirmTarget(null)
            setError(null)
          }
          function requestSwitchBranch(target) {
            if (!target || !listed || pending || readonly) return
            if (target === listed.current) { close(); return }
            setError(null)
            setWorktreeError(null)
            const { root, cwd, current } = listed
            setConfirmTarget({ target, root, cwd, current, checked: false })
            close()
            checkAbort.current?.abort()
            const controller = new AbortController()
            checkAbort.current = controller
            void request(props.sessionId, { action: 'check', branch: target }, controller.signal)
              .catch(() => null)
              .then(info => {
                if (!mounted.current || controller.signal.aborted) return
                const valid = info != null && info.root === root && info.cwd === cwd && info.current === current && info.branch === target
                const compared = valid && info.comparisonAvailable === true
                  && [info.ahead, info.behind].every(n => Number.isSafeInteger(n) && n >= 0)
                setConfirmTarget(prev => prev?.target === target ? {
                  ...prev, checked: true,
                  dirtyCount: valid ? info.dirtyCount : null,
                  ahead: compared ? info.ahead : null,
                  behind: compared ? info.behind : null,
                } : prev)
              })
          }
          async function switchBranch(target, snapshot) {
            if (!target || !snapshot?.checked || pending || readonly) return
            if (target === snapshot.current) { setConfirmTarget(null); close(); return }
            setPending(true); setError(null)
            let switched = false
            try {
              const result = await request(props.sessionId, { action: 'switch', branch: target, root: snapshot.root, cwd: snapshot.cwd, current: snapshot.current })
              switched = true
              if (mounted.current) setListed(null)
              props.refresh?.()
              const forgePanel = ctx.get?.('remote:forgePanel')
              if (typeof forgePanel?.refresh === 'function') {
                try {
                  const refreshed = await forgePanel.refresh(props.sessionId)
                  if (!refreshed.ok) throw new Error(refreshed.error.message)
                } catch (failure) { throw new Error(`${t('refreshFailed')} ${failure.message}`, { cause: failure }) }
              }
              if (typeof BroadcastChannel === 'function' && props.sessionId) {
                try {
                  const ch = new BroadcastChannel('dsh-github-panel')
                  BroadcastChannel.prototype.postMessage.call(ch, { type: 'refresh', sessionId: props.sessionId })
                  ch.close()
                } catch {}
              }
              if (mounted.current) { setMessage(tf('changed', result.current)); setConfirmTarget(null); close() }
            } catch (failure) {
              if (mounted.current) {
                if (switched) {
                  setConfirmTarget(null)
                  setWorktreeError(failure.message)
                } else {
                  setError(failure.message)
                }
              }
            }
            finally { if (mounted.current) setPending(false) }
          }
          async function worktree() {
            setPending(true); setCreating(true); setWorktreeError(null)
            try {
              const from = branch && state?.checkout?.commit ? `refs/heads/${branch}` : null
              const result = await props.request(from, null)
              if (result && result !== 'accepted' && result !== 'failed') throw new Error(`Worktree request rejected (${result})`)
            } catch (failure) { if (mounted.current) setWorktreeError(failure.message) }
            finally { if (mounted.current) { setPending(false); setCreating(false) } }
          }
          if (panel?.worktree.request || panel?.worktree.creation) {
            const { original: Original, ...originalProps } = props
            return h(Original, originalProps)
          }
          if (!panel?.worktree.editable || panel.worktree.blocker === 'not-git' || state?.state !== 'ready') return null
          const worktreeBlocked = panel.worktree.blocker !== null
          const noticeFiles = Array.isArray(pullNotice?.conflicts) && pullNotice.conflicts.length > 0
            ? pullNotice.conflicts
            : Array.isArray(pullNotice?.dirtyFiles) && pullNotice.dirtyFiles.length > 0
              ? pullNotice.dirtyFiles
              : []
          const pullNoticeNode = pullNotice
            ? h('div', { className: `dbs-notice${pullNotice.status === 'conflict' ? ' is-conflict' : ''}`, role: 'alert' },
              h('div', { className: 'dbs-notice-head' },
                h('span', { className: 'dbs-notice-title' },
                  h(WarningIcon),
                  h('span', null, fmt('pullBlockedTitle', { branch: pullNotice.branch ?? '' }))),
                h('button', {
                  type: 'button',
                  className: 'dbs-notice-close',
                  'aria-label': t('close'),
                  onClick: () => setPullNotice(null),
                }, h(CloseIcon))),
              h('p', { className: 'dbs-notice-desc' }, describePullNotice(pullNotice)),
              noticeFiles.length > 0
                ? h('div', { className: 'dbs-notice-files-wrap' },
                  h('span', { className: 'dbs-notice-files-label' }, fmt('pullFilesLabel', { n: noticeFiles.length })),
                  h('ul', { className: 'dbs-notice-files' },
                    noticeFiles.map(file => h('li', { key: file, className: 'dbs-notice-file', title: file }, file))))
                : null)
            : null
          const branchRows = loading ? null : rows.map(name => {
            const isCurrent = name === listed?.current
            const info = listed?.tracking?.[name] ?? null
            const hasUpstream = Boolean(info?.upstream)
            const behindCount = info && !info.gone && Number.isSafeInteger(info.behind) ? info.behind : 0
            const aheadCount = info && !info.gone && Number.isSafeInteger(info.ahead) ? info.ahead : 0
            const isPulling = pullingBranch === name
            const pullLabel = readonly
              ? t('pullReadonly')
              : isPulling
                ? fmt('pulling', { upstream: info?.upstream ?? name })
                : behindCount > 0
                  ? fmt('pullBehind', { upstream: info?.upstream ?? name, n: behindCount })
                  : fmt('pull', { upstream: info?.upstream ?? name })
            const trackNode = info
              ? (info.gone
                ? h('span', { className: 'dbs-track is-gone' }, t('upstreamGone'))
                : (aheadCount > 0 || behindCount > 0)
                  ? h('span', { className: 'dbs-tracks' },
                    aheadCount > 0 ? h('span', { className: 'dbs-track is-ahead' }, `↑${aheadCount}`) : null,
                    behindCount > 0 ? h('span', { className: 'dbs-track is-behind' }, `↓${behindCount}`) : null)
                  : null)
              : null
            return h('div', { key: name, className: 'dbs-row' },
              h('div', { className: 'dbs-row-main' },
                h(BranchRowItem, {
                  icon: BranchGlyph ? h(BranchGlyph, { size: 14 }) : undefined,
                  current: isCurrent,
                  disabled: pending || readonly || Boolean(pullingBranch),
                  onSelect: () => { requestSwitchBranch(name) },
                }, h('span', { className: 'dbs-item', title: hasUpstream ? `${name} · ${info.upstream}` : name },
                  h('span', { className: 'dbs-name' }, name),
                  trackNode,
                  isCurrent ? h('span', { className: 'dbs-note' }, t('current')) : null,
                  isCurrent ? h('span', { className: 'dbs-current-check', 'aria-hidden': true }, h(CheckIcon)) : null))),
              hasUpstream
                ? h(Tip, { label: pullLabel, side: 'top' },
                  h('button', {
                    type: 'button',
                    className: `dbs-pull-btn${behindCount > 0 ? ' is-behind' : ''}${isPulling ? ' is-busy' : ''}`,
                    'aria-label': pullLabel,
                    'aria-busy': isPulling || undefined,
                    disabled: pending || readonly || Boolean(pullingBranch),
                    onClick: event => {
                      event.stopPropagation()
                      void pullBranch(name)
                    },
                  }, isPulling ? h(LoadingIcon) : h(DownloadIcon)))
                : null)
          })
          const menuExtra = h('div', { className: 'dbs-meta' },
            pending ? h('p', { className: 'dbs-hint', role: 'status' }, t('switching')) : null,
            error ? h('div', { className: 'dbs-err-row' },
              h('p', { className: 'dbs-error', role: 'alert' }, error),
              renderBtn({ variant: 'outline', size: 'sm', disabled: pending || loading, onClick: () => void load() }, t('retry'))) : null,
            h('p', { className: 'dbs-hint' }, readonly ? t('readonly') : t('hint')),
            h('p', { className: 'dbs-hint dbs-small' }, t('local')))
          const fromBranch = confirmTarget ? (confirmTarget.current ?? t('detached')) : ''
          const renderTag = (tone, text) => (Tag
            ? h(Tag, { tone }, text)
            : h('span', { className: `dbs-badge is-${tone}` }, text))
          const { dirtyCount, ahead, behind, checked, root, cwd } = confirmTarget ?? {}
          const unknown = checked && (ahead == null || dirtyCount == null)
          const directory = cwd && cwd !== root ? `${root} · ${cwd}` : root
          const status = confirmTarget && h('span', { className: 'dbs-confirm-badges', role: 'status' },
            !checked ? t('checking') : h(React.Fragment, null,
              ahead == null ? renderTag('warning', t('unknown')) : null,
              ahead > 0 ? renderTag('info', t('ahead').replace('{n}', String(ahead))) : null,
              behind > 0 ? renderTag('warning', t('behind').replace('{n}', String(behind))) : null,
              ahead === 0 && behind === 0 ? renderTag('quiet', t('branchSynced')) : null,
              dirtyCount == null ? renderTag('warning', t('dirtyUnknown')) : dirtyCount === 0 ? renderTag('quiet', t('clean'))
                : h('span', { className: 'dbs-confirm-warn' }, dirtyCount === 1 ? t('dirtyWarnOne') : t('dirtyWarn').replace('{n}', String(dirtyCount)))))
          const actions = confirmTarget && h(React.Fragment, null,
            renderBtn({ variant: 'outline', disabled: pending, 'data-modal-autofocus': true, onClick: cancelConfirm }, t('cancel')),
            unknown && renderBtn({ variant: 'outline', disabled: pending, onClick: () => requestSwitchBranch(confirmTarget.target) }, t('retry')),
            renderBtn({ variant: 'primary', disabled: pending || !checked, 'aria-busy': pending, onClick: () => void switchBranch(confirmTarget.target, confirmTarget) },
              pending ? t('switching') : t(unknown ? 'acceptUnknown' : 'confirmAction')))
          const confirmModal = confirmTarget && Modal
            ? h(Modal, {
              open: true,
              tone: 'warning',
              onClose: cancelConfirm,
              title: t('confirmTitle'),
              description: t('confirmDesc'),
              closeLabel: t('cancel'),
              footer: actions,
            }, h('div', { className: 'dbs-confirm' },
              h('p', { className: 'dbs-hint' }, directory),
              h('div', { className: 'dbs-confirm-route' },
                h('span', { className: 'dbs-confirm-branch', title: fromBranch }, h(BranchIcon), h('span', { className: 'dbs-confirm-text' }, fromBranch)),
                h('span', { className: 'dbs-confirm-arrow', 'aria-hidden': true }, '→'),
                h('span', { className: 'dbs-confirm-branch is-target', title: confirmTarget.target }, h(BranchIcon), h('span', { className: 'dbs-confirm-text' }, confirmTarget.target))),
              status,
              error ? h('p', { className: 'dbs-error', role: 'alert' }, error) : null))
            : null
          const inlineConfirm = confirmTarget && !Modal
            ? h('span', { className: 'dbs-confirm-inline', role: 'group', 'aria-label': t('confirmTitle') },
              h('span', { className: 'dbs-confirm-inline-label', title: directory }, `${directory} · ${fromBranch} → ${confirmTarget.target}`),
              status, actions)
            : null
          const worktreeMenuRow = h('div', { className: 'dbs-wt-menu' },
            renderBtn({
              variant: 'ghost', size: 'sm', className: 'dbs-wt-menu-btn', icon: h(PlusIcon),
              'aria-label': creating ? t('worktreeBusy') : t('worktree'),
              disabled: pending || worktreeBlocked, 'aria-busy': creating,
              onClick: () => { close(); void worktree() },
            }, creating ? t('worktreeBusy') : t('worktree')))
          return h('span', { ref: rootRef, className: 'dbs-root', 'data-branch-switcher': '', 'data-hero-primary': '', 'data-compact': compact ? 'true' : undefined },
            h(Tip, { label: readonly ? t('readonly') : `${t('switch')}: ${label}`, side: 'top', disabled: open },
              renderBtn({
                ref: button, variant: 'ghost', size: 'sm', className: 'dbs-chip', disabled: pending || readonly,
                'aria-label': `${t('switch')}: ${label}`, 'aria-haspopup': 'menu', 'aria-expanded': open, onClick: toggleMenu,
              }, h(BranchIcon), h('span', { className: 'dbs-label', title: Tooltip ? undefined : label }, label), h(ChevronDownIcon))),
            h(Tip, { label: worktreeBlocked ? props.t(`worktree.blocked.${panel.worktree.blocker}`) : t('worktreeHint'), side: 'top' },
              renderBtn({
                variant: 'ghost', size: 'sm', className: 'dbs-toggle', icon: h(PlusIcon),
                'aria-label': creating ? t('worktreeBusy') : t('worktree'),
                disabled: pending || worktreeBlocked, 'aria-busy': creating, onClick: () => void worktree(),
              }, creating ? t('worktreeBusy') : t('worktree'))),
            inlineConfirm,
            worktreeError ? h('span', { role: 'alert', className: 'dbs-error' }, worktreeError) : null,
            h('span', { role: 'status', className: message ? 'dbs-done' : 'dbs-status' }, message ? h(CheckIcon) : null, message),
            confirmModal,
            Menu
              ? h(Menu, {
                open,
                portal: true,
                anchorRef: button,
                align: 'end',
                side: 'bottom',
                maxVisibleRows: 8,
                listClassName: 'dbs-menu',
                items: [],
                search: {
                  value: query,
                  onChange: value => setQuery(value),
                  label: t('search'),
                  clearLabel: query ? t('close') : undefined,
                  emptyMessage: loading ? t('loading') : (listed && !rows.length ? t('empty') : undefined),
                },
                onClose: close,
              }, worktreeMenuRow, pullNoticeNode, branchRows, menuExtra)
              : null)
        }
        function BranchToolRow({ phase, block, inspect, useDisclosure }) {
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
          else if (action === 'switch' && typeof args.branch === 'string') {
            detail = typeof args.current === 'string' && args.current ? `${args.current} → ${args.branch}` : args.branch
          } else if (action === 'pull') {
            const target = typeof payload?.branch === 'string' ? payload.branch : (typeof args.branch === 'string' ? args.branch : '')
            const outcome = payload?.status === 'up_to_date'
              ? t('tvUpToDate')
              : payload?.status === 'updated'
                ? (payload.strategy === 'merge' ? t('tvMerged') : t('tvFastForward'))
                : payload?.status === 'conflict'
                  ? t('tvConflict')
                  : payload?.status === 'blocked'
                    ? t('tvBlocked')
                    : ''
            detail = [target, outcome].filter(Boolean).join(' · ')
          } else if (Array.isArray(payload?.branches)) {
            const count = t('tvCount').replace('{n}', String(payload.branches.length))
            detail = payload.current ? `${payload.current} · ${count}` : count
          }
          const operation = action === 'list' ? t('tvList') : action === 'switch' ? t('switch') : action === 'pull' ? t('tvPull') : ''
          const summary = [operation, detail].filter(Boolean).join(' · ')
          const inputText = Object.keys(args).length > 0 ? JSON.stringify(args, null, 2) : ''
          const outputText = payload !== null ? JSON.stringify(payload, null, 2) : text
          const expandable = state !== 'preparing' && Boolean(inputText || outputText)
          const open = expanded && expandable
          return h('div', { className: 'dbs-tv', 'data-inspect-scope': '', 'data-tool': 'branch_switcher', 'data-state': state },
            h(DisclosureRow, {
              rowClassName: 'dbs-tv-row',
              icon: BranchGlyph ? h(BranchGlyph, { size: 14 }) : undefined,
              title: t('tvTitle'),
              running,
              open,
              expandable,
              expandOnRowClick: true,
              keepContentWhenOpen: true,
              onToggle: toggle,
              collapsedContent: state === 'preparing' || !summary ? null : h(React.Fragment, null,
                h('span', { className: 'dbs-tv-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
                h('span', { className: `dbs-tv-summary${state === 'error' ? ' is-err' : state === 'stopped' ? ' is-stop' : ''}`, title: summary },
                  h(TextShimmer, null, summary))),
            },
            open ? h('div', { className: 'dbs-tv-body' },
              h('div', { className: 'dbs-tv-io' },
                inputText ? h('div', { className: 'dbs-tv-io-sec' },
                  h('span', { className: 'dbs-tv-io-label' }, t('tvInput')),
                  h('span', { className: 'dbs-tv-io-text' }, inputText)) : null,
                inputText && outputText ? h('span', { className: 'dbs-tv-io-div', 'aria-hidden': true }) : null,
                outputText ? h('div', { className: 'dbs-tv-io-sec' },
                  h('span', { className: 'dbs-tv-io-label' }, t('tvOutput')),
                  h('span', { className: 'dbs-tv-io-text', 'data-error': state === 'error' || undefined }, outputText)) : null),
              inspect
                ? (prim.InspectButton
                  ? h(prim.InspectButton, { label: t('tvInspect'), onClick: inspect })
                  : h(Tip, { label: t('tvInspect'), side: 'top' },
                    h('button', { type: 'button', className: 'dbs-tv-inspect', 'aria-label': t('tvInspect'), onClick: inspect },
                      IconInspectOutlineRegular ? h(IconInspectOutlineRegular, { size: 14 }) : t('tvInspect'))))
                : null) : null))
        }

        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
          name: 'tool.call.toolview', key: 'branch_switcher', locale: NS, priority: -10,
        }, BranchToolRow))

        ctx.inject?.(['chatToolHighlights'], scope => {
          const reg = scope.chatToolHighlights
          if (typeof reg?.register !== 'function') return
          scope.effect(() => reg.register('branch_switcher', ({ block, locale }) => {
            if (!block || !('kind' in block) || block.isError) return null
            let args = {}
            const raw = block.call?.argsRaw ?? block.argsRaw
            if (typeof raw === 'string' && raw.trim()) {
              try { const o = JSON.parse(raw); if (o && typeof o === 'object' && !Array.isArray(o)) args = o } catch {}
            }
            const action = (typeof block.args?.text === 'function' ? block.args.text('action') : args.action) ?? ''
            if (action !== 'switch') return null
            const text = Array.isArray(block.content)
              ? block.content.filter(c => c?.type === 'text' && typeof c.text === 'string').map(c => c.text).join('\n')
              : ''
            let payload = null
            if (text.trim().startsWith('{')) { try { payload = JSON.parse(text) } catch {} }
            const target = String(
              (typeof payload?.branch === 'string' && payload.branch)
              || (typeof payload?.current === 'string' && payload.current)
              || (typeof block.args?.text === 'function' ? block.args.text('branch') : args.branch)
              || ''
            ).trim()
            const from = String(
              (typeof payload?.previous === 'string' && payload.previous)
              || (typeof block.args?.text === 'function' ? block.args.text('current') : args.current)
              || ''
            ).trim()
            const zh = locale === 'zh'
            return {
              id: `bs:${block.callId}`,
              dedupeKey: 'git:branch',
              priority: 1,
              tone: 'accent',
              icon: 'github',
              label: target ? (zh ? `切分支 · ${target}` : `Branch · ${target}`) : (zh ? '切换分支' : 'Switched branch'),
              detail: from && target && from !== target ? `${from} → ${target}` : (target || undefined),
              callId: block.callId,
            }
          }), 'branch-switcher: highlight')
        })

        const SessionSeat = props => h(BranchSeat, { ...props, key: props.sessionId })
        ctx.slots.inject(SLOT, () => {
          let dispose
          let base
          const sync = () => {
            const next = ENTRIES.map(id => ctx.slots.entries(SLOT).find(entry => entry.options.id === id && entry.component !== SessionSeat)).find(Boolean)
            if (next === base) return
            dispose?.(); dispose = undefined; base = next
            if (!base) return
            const original = base.component
            dispose = ctx.slots.register({
              name: SLOT, id: base.options.id, priority: -10, order: base.options.order,
              locale: base.locale, inject: sessionId => ({ ...base.inject?.(sessionId), original }),
            }, SessionSeat)
          }
          const unsubscribe = ctx.slots.subscribe(SLOT, sync)
          sync()
          return () => { unsubscribe(); dispose?.() }
        })
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.dbs-root{display:inline-flex;flex:0 1 auto;align-items:center;gap:2px;min-width:0;max-width:100%}
.dbs-chip.dbs-chip,.dbs-toggle.dbs-toggle{display:inline-flex;align-items:center;gap:6px;min-width:0;overflow:hidden;height:28px;padding:0 8px;color:var(--dsw-alias-label-secondary);font-size:13px;font-weight:500;line-height:20px;white-space:nowrap}
.dbs-chip{max-width:180px}.dbs-chip svg,.dbs-toggle svg{flex:none}.dbs-label{overflow:hidden;text-overflow:ellipsis;min-width:0}
.dbs-menu.dbs-menu{width:min(360px,calc(100vw - 24px))}
.dbs-row{display:flex;align-items:center;gap:2px;min-width:0;width:100%}
.dbs-row-main{flex:1 1 auto;min-width:0}
.dbs-row-main>div{width:100%;min-width:0}
.dbs-row-fallback{display:flex;align-items:center;gap:8px;width:100%;min-width:0;padding:6px 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-primary);text-align:left;cursor:pointer}
.dbs-row-fallback:focus-visible{background:var(--dsw-alias-interactive-bg-hover)}
.dbs-row-fallback:disabled{opacity:.5;cursor:not-allowed}
.dbs-item{display:flex;align-items:center;gap:6px;min-width:0;width:100%}
.dbs-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px}
.dbs-tracks{display:inline-flex;align-items:center;gap:4px;flex:none}
.dbs-track{flex:none;padding:0 5px;border-radius:var(--dsw-radius-xs,5px);font-size:11px;line-height:17px;font-variant-numeric:tabular-nums;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}
.dbs-track.is-behind{color:var(--dsw-alias-brand-text,var(--dsw-alias-brand-primary))}
.dbs-track.is-gone{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.dbs-note{flex:none;color:var(--dsw-alias-label-tertiary);font-size:11.5px}
.dbs-current-check{flex:none;display:inline-flex;align-items:center;color:var(--dsw-alias-label-secondary)}
.dbs-pull-btn{flex:none;display:inline-flex;align-items:center;justify-content:center;width:26px;height:26px;margin-inline-end:2px;padding:0;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;transition:background-color 120ms ease,color 120ms ease}
.dbs-pull-btn:focus-visible{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dbs-pull-btn.is-behind{color:var(--dsw-alias-brand-text,var(--dsw-alias-brand-primary))}
.dbs-pull-btn:disabled{opacity:.45;cursor:not-allowed}
.dbs-spin{animation:dbs-rot 900ms linear infinite}
@keyframes dbs-rot{to{transform:rotate(360deg)}}
.dbs-notice{display:flex;flex-direction:column;gap:5px;margin:4px 4px 6px;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-card-fill,var(--dsw-alias-markdown-code-block))}
.dbs-notice.is-conflict{border-color:var(--dsw-alias-state-error-primary)}
.dbs-notice-head{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
.dbs-notice-title{display:inline-flex;align-items:center;gap:5px;min-width:0;color:var(--dsw-alias-state-error-primary);font-size:12px;font-weight:600;line-height:16px;overflow-wrap:anywhere}
.dbs-notice-title svg{flex:none}
.dbs-notice-close{flex:none;display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;padding:0;border:0;border-radius:var(--dsw-radius-xs,6px);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer}
.dbs-notice-close:focus-visible{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
@media(hover:hover){.dbs-row-fallback:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}.dbs-pull-btn:hover:not(:disabled),.dbs-notice-close:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.dbs-notice-desc{margin:0;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:1.45;overflow-wrap:anywhere;white-space:normal}
.dbs-notice-files-wrap{display:flex;flex-direction:column;gap:3px}
.dbs-notice-files-label{color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:14px}
.dbs-notice-files{margin:0;padding:4px 6px;list-style:none;max-height:92px;overflow-y:auto;overscroll-behavior:contain;border-radius:var(--dsw-radius-xs,6px);background:var(--dsw-alias-markdown-code-block);display:flex;flex-direction:column;gap:2px}
.dbs-notice-file{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;line-height:16px;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dbs-meta{display:flex;flex-direction:column;gap:2px;margin-top:6px;padding:8px 10px 4px;border-top:.5px solid var(--dsw-alias-border-l2)}
.dbs-hint{margin:0;color:var(--dsw-alias-label-tertiary);font-size:11.5px;line-height:1.45;overflow-wrap:anywhere;white-space:normal}
.dbs-small{color:var(--dsw-alias-label-tertiary);font-size:11px}
.dbs-err-row{display:flex;flex-direction:column;align-items:flex-start;gap:6px;margin:4px 0}
.dbs-error{margin:0;color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
.dbs-status{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.dbs-done{min-width:0;display:inline-flex;align-items:center;gap:4px;max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-state-success-primary);font-size:12px}
.dbs-confirm{display:flex;flex-direction:column;gap:10px}
.dbs-confirm-route{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-markdown-code-block)}
.dbs-confirm-branch{display:inline-flex;align-items:center;gap:5px;min-width:0;max-width:100%;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.dbs-confirm-branch svg{flex:none}
.dbs-confirm-branch.is-target{font-weight:600;color:var(--dsw-alias-label-primary)}
.dbs-confirm-text{min-width:0;white-space:normal;overflow-wrap:anywhere}
.dbs-confirm-arrow{flex:none;color:var(--dsw-alias-label-tertiary);font-size:12px}
.dbs-confirm-badges{display:inline-flex;align-items:center;flex-wrap:wrap;gap:6px;margin-inline-start:auto}
.dbs-badge{display:inline-flex;align-items:center;flex:none;padding:1px 6px;border-radius:var(--dsw-radius-xs,6px);background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums}
.dbs-confirm-warn{margin:0;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-card-fill,var(--dsw-alias-markdown-code-block));color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));font-size:12px;line-height:18px;overflow-wrap:anywhere}
.dbs-confirm-inline{display:inline-flex;flex-wrap:wrap;align-items:center;gap:6px;min-width:0}
.dbs-confirm-inline-label{max-width:200px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;color:var(--dsw-alias-label-primary)}
.dbs-wt-menu{display:none;padding:0 0 6px;margin-bottom:4px;border-bottom:.5px solid var(--dsw-alias-border-l2)}
.dbs-wt-menu-btn.dbs-wt-menu-btn{width:100%;justify-content:flex-start;gap:6px;height:34px;padding:0 8px;color:var(--dsw-alias-label-primary);font-size:13px;font-weight:500}
.dbs-root[data-compact="true"]{gap:2px}
.dbs-root[data-compact="true"] .dbs-chip.dbs-chip{max-width:clamp(128px,44vw,180px);padding:0 8px;gap:5px;font-size:12.5px}
.dbs-root[data-compact="true"] .dbs-toggle.dbs-toggle{display:none}
@container (max-width:540px){.dbs-root{gap:2px}.dbs-chip.dbs-chip{max-width:clamp(128px,44vw,180px);padding:0 8px;gap:5px;font-size:12.5px}.dbs-toggle.dbs-toggle{display:none}}
@media(max-width:639px){.dbs-root{gap:2px}.dbs-chip.dbs-chip{max-width:clamp(128px,44vw,180px);height:32px;padding:0 10px;gap:5px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-2,transparent);font-size:12.5px}.dbs-toggle.dbs-toggle{display:none}.dbs-wt-menu{display:block}}
.dbs-tv-inspect{display:inline-flex;align-items:center;justify-content:center;align-self:flex-start;width:26px;height:26px;margin:4px 0 0 4px;padding:0;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;opacity:0;transition:opacity 120ms ease}
[data-inspect-scope]:focus-within .dbs-tv-inspect,.dbs-tv-inspect:focus-visible{opacity:1}
@media(hover:hover){[data-inspect-scope]:hover .dbs-tv-inspect{opacity:1}.dbs-tv-inspect:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
@media(hover:none){.dbs-tv-inspect{opacity:1}}
.dbs-tv{display:flex;flex-direction:column}
.dbs-tv-row{min-width:0}
.dbs-tv-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}
.dbs-tv-summary{flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.dbs-tv-summary.is-err{color:var(--dsw-alias-state-error-primary)}
.dbs-tv-summary.is-stop{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.dbs-tv-body{display:flex;flex-direction:column;min-width:0}
.dbs-tv-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}
.dbs-tv-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto;overscroll-behavior:contain}
.dbs-tv-io-sec::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-sm)}
.dbs-tv-io-sec::-webkit-scrollbar-track{margin:6px 0}
.dbs-tv-io-div{grid-column:1/-1;height:.5px;background:var(--dsw-alias-border-l2)}
.dbs-tv-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}
.dbs-tv-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}
.dbs-tv-io-text[data-error]{color:var(--dsw-alias-state-error-primary)}
@media(prefers-reduced-motion:reduce){.dbs-tv-inspect,.dbs-pull-btn{transition:none}.dbs-spin{animation:none}}
@media(pointer:coarse){.dbs-chip.dbs-chip,.dbs-toggle.dbs-toggle{min-height:36px}.dbs-pull-btn{width:34px;height:34px}.dbs-notice-close{width:30px;height:30px}.dbs-tv-inspect{width:36px;height:36px}}
` },
    },
  }),
})
