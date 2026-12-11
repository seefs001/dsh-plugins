window.__ModuleLoader__.load({
  id: 'dsh-git-changes',
  factory(require) {
    const React = require('react')
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const {
      Button,
      Modal,
      StateDot,
      Tooltip,
      IconBranchOutlineRegular,
      IconUploadOutlineRegular,
      IconLoadingOutlineRegular,
    } = prim
    const h = React.createElement
    const NS = 'gitChanges'
    const SLOT = 'conversation.composer.dock'
    const COMMIT_PUSH_PATH = 'git-changes/commit-push'
    const STATUS_PATH = 'git-changes/status'
    const DEBOUNCE_MS = 1200
    const MAX_CACHE = 32
    const TAB_SLOT = 'sidebar.right.pane.tab'
    const TOOLBAR_SLOT = 'forge.changes.toolbar'
    const CHANGES_ID = '@deepseek-ai/dsh-experimental-client-ui-forge/changes'
    const MAX_SEEDED = 128
    const localAddress = sessionId => `dsh-resource://forge-changes/${encodeURIComponent(sessionId)}/local`

    const CSS_TEXT = `
.dgc-anchor{min-width:0;max-width:100%;overflow:hidden;display:inline-flex;align-items:center;gap:2px;font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px))}
.dgc-pill,.dgc-commit{box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;max-width:100%;overflow:hidden;margin:0;padding:1px 8px;border:none;border-radius:var(--dsw-radius-sm);
  background:0 0;color:var(--dsw-alias-label-tertiary);font:inherit;font-variant-numeric:tabular-nums;line-height:inherit;white-space:nowrap;cursor:pointer}
.dgc-pill{min-width:28px}
.dgc-commit{flex:none;gap:4px;padding:1px 7px;color:var(--dsw-alias-label-secondary)}
.dgc-commit:disabled{opacity:.6;cursor:default}
.dgc-pill svg,.dgc-commit svg{flex:none;width:14px;height:14px}
.dgc-spin{display:block;transform-origin:center;will-change:transform;animation:dgc-spin 1s linear infinite}
@keyframes dgc-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@media (hover:hover){.dgc-pill:hover,.dgc-commit:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.dgc-pill:focus-visible,.dgc-commit:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dgc-branch{min-width:0;max-width:160px;overflow:hidden;text-overflow:ellipsis}
.dgc-sep,.dgc-summary-sep{color:var(--dsw-alias-label-caption)}
.dgc-add,.dgc-del{flex:none}
.dgc-add{color:var(--dsw-alias-state-success-primary)}
.dgc-del{color:var(--dsw-alias-state-error-primary)}
.dgc-summary{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-card-fill,var(--dsw-alias-bg-module-platform));font-size:13px;line-height:20px}
.dgc-summary-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;min-width:0}
.dgc-summary-key{flex:none;color:var(--dsw-alias-label-secondary);font-size:12px}
.dgc-summary-val{min-width:0;display:inline-flex;align-items:center;justify-content:flex-end;gap:5px;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums;text-align:right}
.dgc-summary-val-wrap{align-items:center;flex-wrap:wrap;row-gap:2px}
.dgc-summary-text{min-width:0;white-space:normal;overflow-wrap:anywhere}
.dgc-summary-val svg{flex:none;width:14px;height:14px;color:var(--dsw-alias-label-tertiary)}
.dgc-summary-omitted{color:var(--dsw-alias-label-secondary);font-size:12px}
.dgc-diff-link{flex:none;margin:0;padding:0;border:0;background:0 0;color:var(--dsw-alias-state-business-primary);font:inherit;font-size:12px;cursor:pointer}
.dgc-diff-link:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px;border-radius:3px}
.dgc-confirm-inline{display:inline-flex;align-items:center;gap:4px;flex:none}
.dgc-omitted-only{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dgc-files-box{display:flex;flex-direction:column;gap:6px;margin-top:10px}
.dgc-untracked-note{margin:0;padding:6px 10px;border:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-state-warn-secondary,color-mix(in srgb,var(--dsw-alias-state-warn-primary) 30%,transparent));border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-state-warn-tertiary,color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent));color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));font-size:12px;line-height:18px}
.dgc-file-list{display:flex;flex-direction:column;max-height:210px;overflow-y:auto;overscroll-behavior:contain;border:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-card-fill))}
.dgc-file-row{display:flex;align-items:center;gap:8px;min-width:0;padding:5px 10px;font-size:12px;line-height:18px;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace)}
.dgc-file-row+.dgc-file-row{border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l1)}
.dgc-file-st{flex:none;width:16px;text-align:center;font-weight:600;color:var(--dsw-alias-label-secondary)}
.dgc-file-st[data-st="?"]{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.dgc-file-st[data-st="A"]{color:var(--dsw-alias-state-success-primary)}
.dgc-file-st[data-st="D"],.dgc-file-st[data-st="U"]{color:var(--dsw-alias-state-error-primary)}
.dgc-file-path{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary)}
.dgc-file-stat{flex:none;display:inline-flex;align-items:center;gap:5px;font-variant-numeric:tabular-nums;font-size:11px;color:var(--dsw-alias-label-tertiary)}
.dgc-file-more{padding:5px 10px;border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px}
.dgc-anchor[data-dock-narrow] .dgc-pill{gap:4px;padding:1px 6px}
.dgc-anchor[data-dock-narrow] .dgc-commit{padding:1px 5px}
.dgc-anchor[data-dock-narrow] :is(.dgc-commit-label,.dgc-files,.dgc-sep,.dgc-omitted){display:none}
.dgc-anchor[data-dock-tight]{flex:none}
.dgc-anchor[data-dock-tight] .dgc-pill{flex:none;min-width:28px;justify-content:center;gap:3px;padding:1px 5px;font-size:11px}
.dgc-anchor[data-dock-tight] .dgc-commit{padding:2px 5px}
.dgc-anchor[data-dock-tight] .dgc-branch{display:none}
.dgc-anchor[data-dock-ultra] .dgc-pill>span{display:none}
@media (hover:hover){.dgc-diff-link:hover{text-decoration:underline}}
@media (max-width:600px){.dgc-anchor{flex:none;max-width:100%}.dgc-pill{flex:none;min-width:28px;justify-content:center;gap:3px;padding:1px 5px;font-size:11px}.dgc-commit{padding:2px 5px}.dgc-commit-label,.dgc-branch,.dgc-sep,.dgc-files,.dgc-omitted{display:none}}
@media (max-width:420px){.dgc-pill>span{display:none}}
@media (pointer:coarse){.dgc-pill,.dgc-commit{min-height:28px}.dgc-commit{min-width:28px;justify-content:center}.dgc-diff-link{min-height:28px;margin:-4px 0;display:inline-flex;align-items:center}}
@media (prefers-reduced-motion:reduce){.dgc-spin{animation:none}}
html[data-dgc-hidden] .dgc-spin{animation-play-state:paused}
`

    const IconBranch = () => IconBranchOutlineRegular
      ? h(IconBranchOutlineRegular, { size: 14, 'aria-hidden': true })
      : h('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', 'aria-hidden': true },
        h('circle', { cx: 4.5, cy: 3.5, r: 1.5 }),
        h('circle', { cx: 4.5, cy: 12.5, r: 1.5 }),
        h('circle', { cx: 11.5, cy: 5.5, r: 1.5 }),
        h('path', { d: 'M4.5 5v6M11.5 7c0 2.5-2.5 3-5 3.5' }))

    const IconCommitPush = () => IconUploadOutlineRegular
      ? h(IconUploadOutlineRegular, { size: 14, 'aria-hidden': true })
      : h('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M8 11V3.5M5 6.2 8 3.2l3 3M3 12.8h10' }))

    const IconSpinner = () => (StateDot
      ? h(StateDot, { state: 'ongoing' })
      : IconLoadingOutlineRegular
        ? h(IconLoadingOutlineRegular, { size: 14, className: 'dgc-spin', 'aria-hidden': true })
        : h('svg', { viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', className: 'dgc-spin', 'aria-hidden': true },
          h('path', { d: 'M13.5 8a5.5 5.5 0 1 1-1.6-3.9' })))

    const wrapTip = (label, child) => (Tooltip ? h(Tooltip, { label, side: 'top', portal: true }, child) : child)
    const renderBtn = ({ variant = 'ghost', size = 'md', ...rest }, ...children) => (Button
      ? h(Button, { variant, size, ...rest }, ...children)
      : h('button', { type: 'button', ...rest }, ...children))
    const repoLabel = root => {
      if (typeof root !== 'string' || !root) return ''
      const trimmed = root.replace(/[\\/]+$/, '')
      const idx = Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\'))
      return idx >= 0 ? trimmed.slice(idx + 1) : trimmed
    }

    const DICTS = {
      en: {
        files: '{n} files',
        file: '1 file',
        clean: 'No changes',
        loading: 'Reading changes…',
        unavailable: 'Diff unavailable',
        omitted: '{n} more untracked',
        detached: 'Detached',
        open: 'Open changes in the side panel',
        scope: 'Uncommitted, including untracked files',
        openFailed: 'Could not open changes:',
        commitPush: 'Commit & Push',
        commitPushHint: 'Stage all changes, generate a commit message, commit and push',
        committing: 'Committing…',
        commitSuccess: 'Committed & pushed {commit}: {message}',
        commitOnlySuccess: 'Committed {commit}: {message}',
        commitFailed: 'Commit & push failed:',
        confirmTitle: 'Commit & push changes?',
        confirmDesc: 'Stages all uncommitted changes (including untracked files), generates a commit message, commits, and pushes to the remote branch.',
        confirmBranch: 'Branch',
        confirmRepo: 'Repository',
        confirmChanges: 'Changes',
        confirmViewDiff: 'View diff',
        confirmAction: 'Commit & Push',
        confirmLoadingFiles: 'Loading changed files…',
        confirmUntrackedNote: 'This commit will also include {n} untracked files.',
        confirmUntrackedOne: 'This commit will also include 1 untracked file.',
        confirmUntrackedTag: 'untracked',
        confirmMoreFiles: '+{n} more files',
        cancel: 'Cancel',
        close: 'Close',
      },
      zh: {
        files: '{n} 个文件',
        file: '1 个文件',
        clean: '无改动',
        loading: '正在读取改动…',
        unavailable: '无法读取差异',
        omitted: '另有 {n} 个未跟踪文件',
        detached: '游离 HEAD',
        open: '在右侧打开变更',
        scope: '未提交，含未跟踪文件',
        openFailed: '无法打开变更：',
        commitPush: '提交并推送',
        commitPushHint: '暂存全部改动、自动生成提交信息并提交推送',
        committing: '正在提交…',
        commitSuccess: '已提交并推送 {commit}：{message}',
        commitOnlySuccess: '已提交 {commit}：{message}',
        commitFailed: '提交并推送失败：',
        confirmTitle: '确认提交并推送',
        confirmDesc: '将暂存全部未提交改动（含未跟踪文件），自动生成提交信息，提交并推送到远端分支。',
        confirmBranch: '分支',
        confirmRepo: '仓库',
        confirmChanges: '改动',
        confirmViewDiff: '查看差异',
        confirmAction: '确认提交并推送',
        confirmLoadingFiles: '正在加载改动文件列表…',
        confirmUntrackedNote: '本次提交将同时纳入 {n} 个未跟踪文件。',
        confirmUntrackedOne: '本次提交将同时纳入 1 个未跟踪文件。',
        confirmUntrackedTag: '未跟踪',
        confirmMoreFiles: '另有 {n} 个文件',
        cancel: '取消',
        close: '关闭',
      },
    }

    function totals(files, omitted = 0) {
      if (files === null || files === undefined) return null
      let additions = 0
      let deletions = 0
      for (const file of files) { additions += file.additions; deletions += file.deletions }
      return { additions, deletions, files: files.length, omitted }
    }

    function trigger(panel) {
      if (panel == null || panel.checkout?.state !== 'ready') return null
      const { checkout } = panel.checkout
      const localFiles = Array.isArray(panel.local?.files) ? panel.local.files : null
      const local = localFiles === null ? '' : localFiles.map(f => `${f.path}:${f.additions}:${f.deletions}`).join('|')
      return `${checkout.root}\n${checkout.branch}\n${checkout.commit}\n${local}`
    }

    function createFollower(ctx) {
      return function usePanel(sessionId) {
        const [state, setState] = React.useState(null)
        const [generation, setGeneration] = React.useState(0)
        React.useEffect(() => ctx.on('connection/reset', () => setGeneration(n => n + 1)), [])
        React.useEffect(() => {
          if (sessionId === undefined) return undefined
          if (ctx.get?.('sessions')?.subagentAddress?.(sessionId) !== undefined) return undefined
          const controller = new AbortController()
          let stream
          try {
            stream = ctx.remote.forgePanel.follow(sessionId, controller.signal)
          } catch (error) {
            console.warn('[dsh-git-changes] cannot follow the forge panel:', error)
            return undefined
          }
          ;(async () => {
            try {
              for await (const frame of stream) {
                if (controller.signal.aborted) return
                setState(frame)
              }
            } catch {}
          })()
          return () => {
            controller.abort()
            stream?.dispose?.()
          }
        }, [sessionId, generation])
        return state
      }
    }

    function createUncommitted(ctx) {
      const cache = new Map()
      const remember = (sessionId, entry) => {
        cache.delete(sessionId)
        cache.set(sessionId, entry)
        if (cache.size > MAX_CACHE) {
          const oldest = cache.keys().next().value
          if (oldest !== undefined) cache.delete(oldest)
        }
      }
      return function useUncommitted(sessionId, key) {
        const cached = sessionId !== undefined ? cache.get(sessionId) : undefined
        const [summary, setResult] = React.useState(() => (cached?.key === key ? cached : null))
        React.useEffect(() => {
          if (sessionId === undefined || key === null) { setResult(null); return undefined }
          const hit = cache.get(sessionId)
          if (hit?.key === key) { setResult(hit); return undefined }
          const controller = new AbortController()
          let timer = null
          const schedule = () => {
            if (controller.signal.aborted) return
            if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
            clearTimeout(timer)
            timer = setTimeout(async () => {
              timer = null
              if (controller.signal.aborted) return
              if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
              try {
                const result = await ctx.remote.forgePanel.localDiff(sessionId, { kind: 'uncommitted' }, controller.signal)
                if (controller.signal.aborted) return
                const value = result?.ok ? result.value : null
                const next = { key, sum: totals(value?.files, value?.omitted) }
                remember(sessionId, next)
                setResult(next)
              } catch (error) {
                if (!controller.signal.aborted) {
                  console.warn('[dsh-git-changes] uncommitted diff failed:', error)
                  setResult({ key, sum: null })
                }
              }
            }, DEBOUNCE_MS)
          }
          const onVisibility = () => {
            if (document.visibilityState !== 'hidden' && cache.get(sessionId)?.key !== key) schedule()
          }
          schedule()
          if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
          return () => {
            clearTimeout(timer)
            controller.abort()
            if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
          }
        }, [sessionId, key])
        return summary?.key === key ? summary.sum : (cached?.key === key ? cached.sum : undefined)
      }
    }

    return {
      inject: ['slots', 'locale', 'sidebarRight', 'remote', 'remote.forgePanel'],
      apply(ctx) {
        for (const [lang, dict] of Object.entries(DICTS)) {
          ctx.effect(() => ctx.locale.register(NS, lang, dict), `git-changes: ${lang}`)
        }
        ctx.effect(() => {
          const style = document.createElement('style')
          style.dataset.plugin = 'dsh-git-changes'
          style.textContent = CSS_TEXT
          document.head.appendChild(style)
          const syncHidden = () => {
            if (document.hidden) document.documentElement?.setAttribute?.('data-dgc-hidden', ''); else document.documentElement?.removeAttribute?.('data-dgc-hidden')
          }
          syncHidden()
          document.addEventListener('visibilitychange', syncHidden)
          return () => {
            document.removeEventListener('visibilitychange', syncHidden)
            document.documentElement?.removeAttribute('data-dgc-hidden')
            style.remove()
          }
        }, 'git-changes: styles')

        const usePanel = createFollower(ctx)
        const useUncommitted = createUncommitted(ctx)
        const inFlight = new Set()
        const refreshPanel = sessionId => {
          try {
            const ret = ctx.remote.forgePanel.refresh?.(sessionId)
            if (ret && typeof ret.catch === 'function') ret.catch(() => {})
          } catch {}
        }
        const open = (sessionId, t) => {
          const fail = error => {
            console.error('[dsh-git-changes] open changes failed:', error)
            ctx.get('contextMenus')?.notify?.(`${t('openFailed')} ${error?.message ?? error}`, false)
          }
          try {
            Promise.resolve(ctx.sidebarRight.openResource(localAddress(sessionId))).catch(fail)
          } catch (error) {
            fail(error)
          }
        }

        function GitChangesPill({ sessionId, t }) {
          const panel = usePanel(sessionId)
          const sum = useUncommitted(sessionId, trigger(panel))
          const [busy, setBusy] = React.useState(false)
          const [confirmOpen, setConfirmOpen] = React.useState(false)
          const [preview, setPreview] = React.useState(null)
          const useSafeRef = typeof React.useRef === 'function' ? React.useRef : init => ({ current: init })
          const anchorRef = useSafeRef(null)
          const [dockTier, setDockTier] = React.useState(0)
          const checkout = panel?.checkout?.state === 'ready' ? panel.checkout.checkout : null
          const hasChanges = sum != null && (sum.files > 0 || sum.omitted > 0)
          React.useEffect(() => {
            const el = anchorRef.current
            if (!el || typeof ResizeObserver !== 'function') return undefined
            const dock = el.closest?.('[data-composer-dock]')
            const target = dock?.parentElement || dock || el.parentElement
            if (!target) return undefined
            const update = w => {
              if (w > 0) setDockTier(w <= 390 ? 3 : w <= 580 ? 2 : w <= 920 ? 1 : 0)
            }
            update(target.clientWidth)
            const ro = new ResizeObserver(entries => update(entries[0]?.contentRect?.width ?? target.clientWidth))
            ro.observe(target)
            return () => ro.disconnect()
          }, [Boolean(checkout)])
          React.useEffect(() => {
            setBusy(inFlight.has(sessionId))
            setConfirmOpen(false)
            setPreview(null)
          }, [sessionId])
          React.useEffect(() => {
            if (!confirmOpen || !sessionId) { setPreview(null); return undefined }
            const controller = new AbortController()
            setPreview({ loading: true, files: [], remainingCount: 0, untrackedCount: 0 })
            fetch(`${STATUS_PATH}?sessionId=${encodeURIComponent(sessionId)}`, {
              headers: { accept: 'application/json' },
              cache: 'no-store',
              signal: controller.signal,
            })
              .then(r => r.json().catch(() => null).then(data => ({ ok: r.ok, data })))
              .then(({ ok, data }) => {
                if (controller.signal.aborted) return
                if (ok && data?.ok && Array.isArray(data.files)) {
                  setPreview({
                    loading: false,
                    files: data.files,
                    remainingCount: typeof data.remainingCount === 'number' ? data.remainingCount : 0,
                    untrackedCount: typeof data.untrackedCount === 'number' ? data.untrackedCount : 0,
                  })
                } else {
                  setPreview({ loading: false, files: [], remainingCount: 0, untrackedCount: 0 })
                }
              })
              .catch(() => {
                if (!controller.signal.aborted) setPreview({ loading: false, files: [], remainingCount: 0, untrackedCount: 0 })
              })
            return () => controller.abort()
          }, [confirmOpen, sessionId])
          React.useEffect(() => {
            if (confirmOpen && (busy || !checkout?.branch || !hasChanges)) setConfirmOpen(false)
          }, [confirmOpen, busy, checkout?.branch, hasChanges])
          if (checkout == null) return null
          const branch = checkout.branch || (checkout.commit ? checkout.commit.slice(0, 7) : t('detached'))
          const parts = []
          if (sum == null) {
            parts.push(h('span', { key: 'state' }, t(sum === undefined ? 'loading' : 'unavailable')))
          } else if (sum.files === 0 && sum.omitted === 0) {
            parts.push(h('span', { key: 'clean' }, t('clean')))
          } else if (sum.files > 0) {
            parts.push(
              h('span', { key: 'a', className: 'dgc-add' }, `+${sum.additions}`),
              h('span', { key: 'd', className: 'dgc-del' }, `−${sum.deletions}`),
              h('span', { key: 's', className: 'dgc-sep', 'aria-hidden': true }, '·'),
              h('span', { key: 'f', className: 'dgc-files' }, sum.files === 1 ? t('file') : t('files').replace('{n}', String(sum.files))),
            )
          }
          if (sum?.omitted > 0) {
            if (sum.files > 0) parts.push(h('span', { key: 'os', className: 'dgc-sep dgc-omitted', 'aria-hidden': true }, '·'))
            parts.push(h('span', { key: 'omitted', className: sum.files > 0 ? 'dgc-omitted' : 'dgc-omitted-only' }, t('omitted').replace('{n}', String(sum.omitted))))
          }

          const canCommitPush = Boolean(checkout.branch) && (hasChanges || busy)
          const commitPush = async () => {
            if (inFlight.has(sessionId)) return
            inFlight.add(sessionId)
            setBusy(true)
            try {
              const response = await fetch(COMMIT_PUSH_PATH, {
                method: 'POST',
                headers: { 'content-type': 'application/json', accept: 'application/json' },
                body: JSON.stringify({ sessionId, push: true }),
              })
              let data = null
              try { data = await response.json() } catch {}
              if (!response.ok || !data?.ok) {
                if (data?.committed) refreshPanel(sessionId)
                const detail = data?.error || data?.message || `HTTP ${response.status}`
                ctx.get('contextMenus')?.notify?.(`${t('commitFailed')} ${detail}`, false)
                return
              }
              const template = data.pushed ? t('commitSuccess') : t('commitOnlySuccess')
              const notice = template.replace('{commit}', data.commit || '').replace('{message}', data.message || '')
              ctx.get('contextMenus')?.notify?.(notice, true)
              refreshPanel(sessionId)
              if (typeof BroadcastChannel === 'function' && sessionId) {
                try {
                  const ch = new BroadcastChannel('dsh-github-panel')
                  BroadcastChannel.prototype.postMessage.call(ch, { type: 'refresh', sessionId })
                  ch.close()
                } catch {}
              }
            } catch (error) {
              ctx.get('contextMenus')?.notify?.(`${t('commitFailed')} ${error?.message ?? error}`, false)
            } finally {
              inFlight.delete(sessionId)
              setBusy(false)
            }
          }

          const openConfirm = () => {
            if (busy || inFlight.has(sessionId) || !checkout.branch || !hasChanges) return
            setConfirmOpen(true)
          }
          const closeConfirm = () => {
            setConfirmOpen(false)
          }
          const confirmCommitPush = () => {
            if (busy || inFlight.has(sessionId)) return
            setConfirmOpen(false)
            void commitPush()
          }
          const viewDiffFromModal = () => {
            setConfirmOpen(false)
            open(sessionId, t)
          }

          const repoName = repoLabel(checkout.root)
          const summaryChanges = []
          if (sum == null) {
            summaryChanges.push(h('span', { key: 'state' }, t(sum === undefined ? 'loading' : 'unavailable')))
          } else {
            if (sum.files > 0) {
              summaryChanges.push(
                h('span', { key: 'a', className: 'dgc-add' }, `+${sum.additions}`),
                h('span', { key: 'd', className: 'dgc-del' }, `−${sum.deletions}`),
                h('span', { key: 's', className: 'dgc-summary-sep', 'aria-hidden': true }, '·'),
                h('span', { key: 'f' }, sum.files === 1 ? t('file') : t('files').replace('{n}', String(sum.files))),
              )
            }
            if (sum.omitted > 0) {
              if (sum.files > 0) summaryChanges.push(h('span', { key: 'os', className: 'dgc-summary-sep', 'aria-hidden': true }, '·'))
              summaryChanges.push(h('span', { key: 'o', className: 'dgc-summary-omitted' }, t('omitted').replace('{n}', String(sum.omitted))))
            }
          }

          const confirmDialog = confirmOpen && Modal
            ? h(Modal, {
              open: true,
              onClose: closeConfirm,
              title: t('confirmTitle'),
              tone: 'warning',
              closeLabel: t('close'),
              description: t('confirmDesc'),
              footer: h(React.Fragment, null,
                renderBtn({ variant: 'outline', 'data-modal-autofocus': true, onClick: closeConfirm }, t('cancel')),
                renderBtn({ variant: 'primary', disabled: busy, onClick: confirmCommitPush }, t('confirmAction'))),
            },
            h('div', { className: 'dgc-summary' },
              h('div', { className: 'dgc-summary-row' },
                h('span', { className: 'dgc-summary-key' }, t('confirmBranch')),
                h('span', { className: 'dgc-summary-val', title: branch },
                  h(IconBranch),
                  h('span', { className: 'dgc-summary-text' }, branch))),
              repoName
                ? h('div', { className: 'dgc-summary-row' },
                  h('span', { className: 'dgc-summary-key' }, t('confirmRepo')),
                  h('span', { className: 'dgc-summary-val', title: checkout.root },
                    h('span', { className: 'dgc-summary-text' }, repoName)))
                : null,
              h('div', { className: 'dgc-summary-row' },
                h('span', { className: 'dgc-summary-key' }, t('confirmChanges')),
                h('span', { className: 'dgc-summary-val dgc-summary-val-wrap' },
                  ...summaryChanges,
                  h('button', {
                    type: 'button',
                    className: 'dgc-diff-link',
                    onClick: viewDiffFromModal,
                  }, t('confirmViewDiff'))))),
            preview?.loading
              ? h('div', { className: 'dgc-files-box' },
                h('span', { className: 'dgc-summary-omitted', role: 'status' }, t('confirmLoadingFiles')))
              : preview?.files?.length > 0
                ? h('div', { className: 'dgc-files-box' },
                  preview.untrackedCount > 0
                    ? h('p', { className: 'dgc-untracked-note', role: 'status' },
                      preview.untrackedCount === 1
                        ? t('confirmUntrackedOne')
                        : t('confirmUntrackedNote').replace('{n}', () => String(preview.untrackedCount)))
                    : null,
                  h('div', { className: 'dgc-file-list' },
                    preview.files.map(file => h('div', { key: `${file.status}:${file.path}`, className: 'dgc-file-row' },
                      h('span', {
                        className: 'dgc-file-st',
                        'data-st': file.status,
                        title: file.status === '?' ? t('confirmUntrackedTag') : file.status,
                      }, file.status),
                      h('span', { className: 'dgc-file-path', title: file.path }, file.path),
                      h('span', { className: 'dgc-file-stat' },
                        file.status === '?'
                          ? t('confirmUntrackedTag')
                          : h(React.Fragment, null,
                            file.added > 0 ? h('span', { className: 'dgc-add' }, `+${file.added}`) : null,
                            file.removed > 0 ? h('span', { className: 'dgc-del' }, `−${file.removed}`) : null)))),
                    preview.remainingCount > 0
                      ? h('div', { className: 'dgc-file-more' }, t('confirmMoreFiles').replace('{n}', () => String(preview.remainingCount)))
                      : null))
                : null)
            : null

          const pillLabel = `${branch} · ${t('open')} (${t('scope')})`
          const commitLabel = busy ? t('committing') : t('commitPush')
          const commitButton = canCommitPush
            ? (confirmOpen && !Modal
              ? h('span', { className: 'dgc-confirm-inline', role: 'group', 'aria-label': t('confirmTitle') },
                h('button', {
                  type: 'button',
                  className: 'dgc-commit',
                  disabled: busy,
                  onClick: confirmCommitPush,
                }, t('confirmAction')),
                h('button', {
                  type: 'button',
                  className: 'dgc-pill',
                  disabled: busy,
                  onClick: closeConfirm,
                }, t('cancel')))
              : wrapTip(busy ? t('committing') : `${t('commitPush')} · ${t('commitPushHint')}`,
                h('button', {
                  type: 'button',
                  className: 'dgc-commit',
                  disabled: busy,
                  'aria-busy': busy,
                  'aria-haspopup': 'dialog',
                  'aria-label': commitLabel,
                  onClick: openConfirm,
                },
                busy ? h(IconSpinner) : h(IconCommitPush),
                h('span', { className: 'dgc-commit-label' }, commitLabel))))
            : null

          return h('span', {
            ref: anchorRef,
            className: 'dgc-anchor',
            'data-git-changes': true,
            'data-dock-narrow': dockTier >= 1 ? '' : undefined,
            'data-dock-tight': dockTier >= 2 ? '' : undefined,
            'data-dock-ultra': dockTier >= 3 ? '' : undefined,
          },
            h('button', {
              type: 'button',
              className: 'dgc-pill',
              title: pillLabel,
              'aria-label': pillLabel,
              onClick: () => open(sessionId, t),
            },
            h(IconBranch),
            h('span', { className: 'dgc-branch' }, branch),
            ...parts),
            commitButton,
            confirmDialog)
        }

        ctx.slots.inject(SLOT, () => ctx.slots.register({
          name: SLOT,
          id: 'git-changes',
          order: 2,
          locale: NS,
        }, props => h(GitChangesPill, { ...props, key: props.sessionId })))

        // external: DSH forge changes tab defaults to Branch scope with no setting
        const seeded = new Set()
        const findChangesStore = () => {
          for (const entry of ctx.slots.entries(TAB_SLOT)) {
            if (entry.options?.key === CHANGES_ID && entry.store !== undefined) return entry.store
          }
          return undefined
        }
        function UncommittedFirst({ sessionId, target, form, useStore, actions }) {
          const isLocalBar = form === 'bar' && target?.source?.kind === 'local'
          const branchIds = useStore(store => {
            if (!isLocalBar) return ''
            const byTab = store?.byTab
            if (!byTab) return ''
            let ids = ''
            for (const [tabId, tabState] of Object.entries(byTab)) {
              if (tabState?.scope === 'branch') ids = ids ? `${ids}\n${tabId}` : tabId
            }
            return ids
          })
          React.useEffect(() => {
            if (!isLocalBar || !branchIds) return
            const openTabs = ctx.sidebarRight.openTabs?.getSnapshot?.()
            const localTabIds = Array.isArray(openTabs)
              ? new Set(
                openTabs
                  .filter(tab => tab.sessionId === sessionId && typeof tab.contentId === 'string' && tab.contentId.endsWith('/local'))
                  .map(tab => tab.tabId),
              )
              : null
            for (const tabId of branchIds.split('\n')) {
              if (localTabIds !== null && !localTabIds.has(tabId)) continue
              const id = `${sessionId}:${tabId}`
              if (seeded.has(id)) continue
              seeded.add(id)
              if (seeded.size > MAX_SEEDED) {
                const oldest = seeded.values().next().value
                if (oldest !== undefined) seeded.delete(oldest)
              }
              actions.scoped(tabId, 'uncommitted')
            }
          }, [isLocalBar, branchIds, sessionId, actions])
          return null
        }
        ctx.slots.inject(TOOLBAR_SLOT, () => {
          const store = findChangesStore()
          if (store === undefined) return () => {}
          try {
            return ctx.slots.register({ name: TOOLBAR_SLOT, id: 'git-changes-uncommitted', store }, UncommittedFirst)
          } catch (error) {
            console.warn('[dsh-git-changes] cannot default the changes tab to Uncommitted:', error)
            return () => {}
          }
        })
      },
      _internal: { totals, localAddress, trigger },
    }
  },
})
