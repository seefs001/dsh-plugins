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
.dgc-pill,.dgc-commit{box-sizing:border-box;display:inline-flex;align-items:center;gap:6px;min-width:0;max-width:100%;overflow:hidden;margin:0;padding:1px 8px;border:none;border-radius:var(--dsw-radius-sm);
  background:0 0;color:var(--dsw-alias-label-tertiary);font:inherit;font-variant-numeric:tabular-nums;line-height:inherit;white-space:nowrap;cursor:pointer}
.dgc-pill{min-width:28px}
.dgc-commit{flex:0 1 auto;min-width:0;gap:4px;padding:1px 7px;color:var(--dsw-alias-label-secondary)}
.dgc-commit:disabled{opacity:.6;cursor:default}
.dgc-pill svg,.dgc-commit svg{flex:none;width:14px;height:14px}
.dgc-spin{display:block;transform-origin:center;will-change:transform;animation:dgc-spin 1s linear infinite}
@keyframes dgc-spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
@media (hover:hover){.dgc-pill:hover,.dgc-commit:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.dgc-pill:focus-visible,.dgc-commit:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dgc-branch{min-width:0;max-width:160px;overflow:hidden;text-overflow:ellipsis}
.dgc-sep,.dgc-summary-sep{color:var(--dsw-alias-label-caption)}
.dgc-add,.dgc-del{flex:none}
.dgc-add{color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 52%,var(--dsw-alias-label-primary))}
body[data-ds-dark-theme] .dgc-add,body[data-ds-dark-theme] .dgc-file-st[data-st="A"]{color:var(--dsw-alias-state-success-primary)}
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
.dgc-resume{min-width:0;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.dgc-omitted-only{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dgc-files-box{display:flex;flex-direction:column;gap:6px;margin-top:10px}
.dgc-untracked-note{margin:0;padding:6px 10px;border:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-state-warn-secondary,color-mix(in srgb,var(--dsw-alias-state-warn-primary) 30%,transparent));border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-state-warn-tertiary,color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent));color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));font-size:12px;line-height:18px}
.dgc-file-list{display:flex;flex-direction:column;max-height:210px;overflow-y:auto;overscroll-behavior:contain;border:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-card-fill))}
.dgc-file-row{display:flex;align-items:center;gap:8px;min-width:0;padding:5px 10px;font-size:12px;line-height:18px;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace)}
.dgc-file-row+.dgc-file-row{border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l1)}
.dgc-file-st{flex:none;width:16px;text-align:center;font-weight:600;color:var(--dsw-alias-label-secondary)}
.dgc-file-st[data-st="?"]{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.dgc-file-st[data-st="A"]{color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 52%,var(--dsw-alias-label-primary))}
.dgc-file-st[data-st="D"],.dgc-file-st[data-st="U"]{color:var(--dsw-alias-state-error-primary)}
.dgc-file-path{flex:1 1 auto;min-width:0;overflow-wrap:anywhere;white-space:pre-wrap;color:var(--dsw-alias-label-primary)}
.dgc-file-stat{flex:none;display:inline-flex;align-items:center;gap:5px;font-variant-numeric:tabular-nums;font-size:11px;color:var(--dsw-alias-label-tertiary)}
.dgc-file-more{padding:5px 10px;border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px}
.dgc-commit-short{display:none}
.dgc-anchor[data-dock-narrow] .dgc-pill{gap:4px;padding:1px 6px}
.dgc-anchor[data-dock-narrow] .dgc-commit{padding:1px 6px}
.dgc-anchor[data-dock-narrow] :is(.dgc-commit-label,.dgc-files,.dgc-sep,.dgc-omitted){display:none}
.dgc-anchor[data-dock-narrow] .dgc-commit-short{display:inline}
.dgc-anchor[data-dock-tight]{flex:none}
.dgc-anchor[data-dock-tight] .dgc-pill{flex:none;min-width:28px;justify-content:center;gap:3px;padding:1px 5px;font-size:11px}
.dgc-anchor[data-dock-tight] .dgc-commit{padding:2px 6px;font-size:11px}
.dgc-anchor[data-dock-tight] .dgc-branch{display:none}
.dgc-anchor[data-dock-ultra] .dgc-pill>span{display:none}
@media (hover:hover){.dgc-diff-link:hover{text-decoration:underline}}
@media (max-width:600px){.dgc-anchor{flex:none;max-width:100%}.dgc-pill{flex:none;min-width:28px;justify-content:center;gap:3px;padding:1px 5px;font-size:11px}.dgc-commit{padding:2px 6px;font-size:11px}.dgc-commit-label,.dgc-branch,.dgc-sep,.dgc-files,.dgc-omitted{display:none}.dgc-commit-short{display:inline}}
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
        commitShort: 'Commit',
        commitPushHint: 'Stage all changes, generate a commit message, commit and push',
        committing: 'Committing…',
        commitSuccess: 'Committed & pushed {commit}: {message}',
        retry: 'Retry',
        back: 'Return to confirmation',
        previewFailed: 'Could not verify this review.',
        destination: 'Push to',
        unknown: 'Unknown remote',
        createUpstream: 'Set as new upstream',
        noUpstream: 'No verified upstream. Configure the tracking branch before pushing.',
        staged: 'Staged',
        unstaged: 'Unstaged',
        untracked: 'New',
        stale: 'Review changed. Only differences since your last review are shown.',
        stageDrift: 'Changes were staged, but not committed. Check the index before continuing.',
        targetDrift: 'Repository, branch, HEAD or push destination changed. Recheck the target.',
        removed: 'Left scope',
        showAll: 'Review all files',
        showDelta: 'Show changes since review',
        pending: 'Committed, not pushed',
        pendingHint: 'Check the remote. Only this commit will be pushed. No new commit will be made.',
        pushOnly: 'Push only',
        pushing: 'Pushing…',
        pushFailed: 'Push failed',
        mismatch: 'Repository, branch, commit or remote no longer matches. Push blocked.',
        dismiss: 'Dismiss receipt',
        checkRemote: 'Check remote',
        setupFailed: 'Pushed, but upstream tracking was not set.',
        verifyHistory: 'Check the commit in Git history.',
        unknownResult: 'Result unknown. Check Git history and the remote before retrying.',
        cancelOut: 'Staging everything would leave nothing to commit.',
        previous: 'Last review',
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
        commitShort: '提交',
        commitPushHint: '暂存全部改动、自动生成提交信息并提交推送',
        committing: '正在提交…',
        commitSuccess: '已提交并推送 {commit}：{message}',
        retry: '重试',
        back: '返回确认',
        previewFailed: '无法核实本次改动。',
        destination: '推送到',
        unknown: '远端未知',
        createUpstream: '将新建上游跟踪',
        noUpstream: '未核实上游，请先设置远端跟踪分支。',
        staged: '已暂存',
        unstaged: '未暂存',
        untracked: '新文件',
        stale: '审阅内容已变化。下方仅列出上次审阅后的变化。',
        stageDrift: '已暂存，未提交。请核对暂存内容。',
        targetDrift: '仓库、分支、HEAD 或推送目标已变化，请重新核对。',
        removed: '已移出',
        showAll: '查看全部文件',
        showDelta: '仅看新增差异',
        pending: '已提交，未推送',
        pendingHint: '请核对远端。只推送这次提交，不会重复提交。',
        pushOnly: '仅推送',
        pushing: '正在推送…',
        pushFailed: '推送失败',
        mismatch: '仓库、分支、提交或远端已不匹配，已禁止续推。',
        dismiss: '移除收据',
        checkRemote: '核对远端',
        setupFailed: '已推送，但未能设置上游跟踪。',
        verifyHistory: '请在 Git 历史中核实本次提交。',
        unknownResult: '结果未知。请先核对 Git 历史和远端，再决定是否重试。',
        cancelOut: '全量暂存后没有可提交的改动。',
        previous: '上次审阅',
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
        confirmMoreFiles: '另有 {n} 个文件',
        cancel: '取消',
        close: '关闭',
      },
    }

    function canSubmit(flow) {
      const { phase, preview, receipt } = flow
      if (phase !== 'ready' || !preview?.pushable || !preview.remote || !preview.remoteBranch || !preview.branch) return false
      if (receipt) {
        return Boolean(receipt.committed && receipt.pushed === false && receipt.commit && receipt.pushId && receipt.commit === preview.head && receipt.pushId === preview.pushId
          && receipt.branch === preview.branch && receipt.remote === preview.remote && receipt.remoteBranch === preview.remoteBranch
          && receipt.repoRoot === preview.repoRoot)
      }
      return Boolean(preview.reviewId && preview.files?.length && !preview.empty)
    }

    function changedFiles(previous, preview, afterAdd) {
      const key = afterAdd ? 'content' : 'version'
      const before = new Map(previous.files.map(file => [file.path, file]))
      const delta = []
      for (const file of preview.files) {
        if (before.get(file.path)?.[key] !== file[key]) delta.push(file)
        before.delete(file.path)
      }
      for (const file of before.values()) delta.push({ ...file, removedFromScope: true })
      return delta
    }

    function fileScope(file, t) {
      if (file.removedFromScope) return t('removed')
      const labels = []
      if (file.code[0] !== ' ') labels.push(t('staged'))
      if (file.code[1] !== ' ') labels.push(t(file.code[1] === '?' ? 'untracked' : 'unstaged'))
      return labels.join(' · ')
    }

    function destination(info, t) {
      if (!info.remote || !info.remoteBranch) return t('unknown')
      const label = `${info.remote}/${info.remoteBranch}`
      return info.setUpstream && info.pushable ? `${label} · ${t('createUpstream')}` : label
    }

    function summaryRow(label, value) {
      return h('div', { className: 'dgc-summary-row' },
        h('span', { className: 'dgc-summary-key' }, label),
        h('span', { className: 'dgc-summary-val' }, h('span', { className: 'dgc-summary-text' }, value)))
    }

    function FileReview({ t, preview, previous, afterAdd, viewDiff }) {
      const [showAll, setShowAll] = React.useState(false)
      const [limit, setLimit] = React.useState(30)
      const changed = previous && previous.reviewId !== preview.reviewId
      const files = changed && !showAll ? changedFiles(previous, preview, afterAdd) : preview.files
      const count = preview.files.length
      const hint = count === 0 ? t('clean') : preview.empty ? t('cancelOut') : !preview.pushable ? t('noUpstream') : ''
      const targetChanged = changed && previous.pushId !== preview.pushId
      return h('div', { className: 'dgc-files-box' },
        summaryRow(t('confirmChanges'), count === 1 ? t('file') : t('files').replace('{n}', String(count))),
        afterAdd ? h('p', { className: 'dgc-untracked-note', role: 'alert' }, t('stageDrift')) : null,
        targetChanged ? h(React.Fragment, null,
          h('p', { className: 'dgc-untracked-note', role: 'alert' }, t('targetDrift')),
          summaryRow(t('previous'), `${previous.repoRoot} · ${previous.branch} ${previous.head.slice(0, 8)} → ${destination(previous, t)}`)) : null,
        changed ? h('div', { className: 'dgc-summary-row' },
          h('span', { className: 'dgc-summary-text', role: 'status' }, showAll ? t('confirmChanges') : t('stale')),
          renderBtn({ size: 'sm', onClick: () => setShowAll(!showAll) }, t(showAll ? 'showDelta' : 'showAll'))) : null,
        preview.untrackedCount > 0
          ? h('p', { className: 'dgc-untracked-note', role: 'status' },
            preview.untrackedCount === 1 ? t('confirmUntrackedOne') : t('confirmUntrackedNote').replace('{n}', String(preview.untrackedCount)))
          : null,
        files.length > 0 ? h('div', { className: 'dgc-file-list' },
          files.slice(0, limit).map(file => h('div', { key: file.path, className: 'dgc-file-row' },
            h('span', { className: 'dgc-file-st', 'data-st': file.status }, file.removedFromScope ? '−' : file.status),
            h('span', { className: 'dgc-file-path' }, file.path),
            h('span', { className: 'dgc-file-stat' },
              fileScope(file, t),
              !file.removedFromScope && file.added > 0 ? h('span', { className: 'dgc-add' }, `+${file.added}`) : null,
              !file.removedFromScope && file.removed > 0 ? h('span', { className: 'dgc-del' }, `−${file.removed}`) : null))),
          files.length > limit ? renderBtn({ size: 'sm', onClick: () => setLimit(n => n + 30) },
            t('confirmMoreFiles').replace('{n}', String(files.length - limit))) : null) : null,
        hint ? h('span', { role: 'status' }, hint) : null,
        count ? renderBtn({ size: 'sm', onClick: viewDiff }, t('confirmViewDiff')) : null)
    }

    function ReviewDialog({ flow, t, close, retry, dismiss, submit, viewDiff }) {
      const { receipt, phase, preview, error, previous, afterAdd } = flow
      const busy = phase === 'sending'
      const sending = t(receipt ? 'pushing' : 'committing')
      const action = t(receipt ? 'pushOnly' : 'confirmAction')
      const title = t(receipt ? 'pending' : 'confirmTitle')
      const description = t(receipt ? 'pendingHint' : 'confirmDesc')
      const footer = h(React.Fragment, null,
        renderBtn({ variant: 'outline', 'data-modal-autofocus': true, disabled: busy, onClick: close }, t('cancel')),
        phase === 'failed' || (phase === 'ready' && !canSubmit(flow))
          ? renderBtn({ variant: 'primary', onClick: retry }, t('retry'))
          : renderBtn({ variant: 'primary', disabled: !canSubmit(flow), onClick: submit }, busy ? sending : action))
      const content = h('div', { className: 'dgc-summary' },
        receipt ? h(React.Fragment, null,
          h('strong', { className: 'dgc-summary-text' }, receipt.commit ? `${receipt.commit.slice(0, 8)} · ${receipt.message}` : t('verifyHistory')),
          summaryRow(t('previous'), `${receipt.repoRoot} · ${receipt.branch} → ${destination(receipt, t)}`),
          renderBtn({ size: 'sm', disabled: busy, onClick: dismiss }, t('dismiss'))) : null,
        phase === 'loading' ? h('span', { role: 'status' }, t(receipt ? 'checkRemote' : 'confirmLoadingFiles')) : null,
        error ? h('p', { className: 'dgc-untracked-note dgc-summary-text', role: 'alert' }, error) : null,
        preview ? h(React.Fragment, null,
          summaryRow(t('confirmRepo'), preview.repoRoot),
          summaryRow(t('confirmBranch'), `${preview.branch} · ${preview.head.slice(0, 8) || 'HEAD ∅'}`),
          summaryRow(t('destination'), destination(preview, t)),
          receipt ? phase === 'ready' && !canSubmit(flow) ? h('span', { role: 'alert' }, t('mismatch')) : null
            : !busy ? h(FileReview, { t, preview, previous, afterAdd, viewDiff }) : null) : null)
      return Modal ? h(Modal, {
        open: true, onClose: close, title, tone: 'warning', closeLabel: t('close'), description, footer,
      }, content) : h('span', { className: 'dgc-summary', role: 'group', 'aria-label': title }, title, description, content, footer)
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
      inject: ['slots', 'locale', 'sidebarRight', 'remote', 'remote:forgePanel'],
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

        const flows = new Map()
        const listeners = new Map()
        const receiptKey = id => `dsh:git-changes:pending:${id}`
        const readReceipt = id => {
          try {
            const receipt = JSON.parse(window.localStorage?.getItem(receiptKey(id)) || 'null')
            if (receipt?.committed && receipt.pushed === false) return receipt
          } catch {}
          return null
        }
        const remember = (id, receipt) => {
          try { window.localStorage?.setItem(receiptKey(id), JSON.stringify(receipt)) } catch {}
        }
        const forget = (id, receipt) => {
          if (!receipt) return
          try {
            if (readReceipt(id)?.pushId === receipt.pushId) window.localStorage?.removeItem(receiptKey(id))
          } catch {}
        }
        const getFlow = id => flows.get(id) ?? { phase: 'closed', receipt: readReceipt(id) }
        const update = (id, flow) => {
          if (flow.phase === 'closed' && !flow.receipt) flows.delete(id)
          else flows.set(id, flow)
          for (const fn of listeners.get(id) ?? []) fn(flow)
        }
        function useFlow(id) {
          const [flow, set] = React.useState(() => getFlow(id))
          React.useEffect(() => {
            const group = listeners.get(id) ?? new Set()
            listeners.set(id, group)
            group.add(set)
            set(getFlow(id))
            return () => {
              group.delete(set)
              if (!group.size) listeners.delete(id)
            }
          }, [id])
          return flow
        }

        async function review(id, t, { receipt, previous, afterAdd, error } = {}) {
          const controller = new AbortController()
          const loading = { phase: 'loading', receipt, previous, afterAdd, controller, error }
          update(id, loading)
          try {
            const response = await fetch(`${STATUS_PATH}?sessionId=${encodeURIComponent(id)}${receipt ? '&pushOnly=1' : ''}`, {
              headers: { accept: 'application/json' }, cache: 'no-store', signal: controller.signal,
            })
            const preview = await response.json()
            if (getFlow(id) !== loading) return
            if (!response.ok || !preview?.ok || typeof preview.head !== 'string' || !preview.repoRoot || !preview.branch
                || (!receipt && (!preview.reviewId || !Array.isArray(preview.files) || preview.totalFiles !== preview.files.length))) {
              throw new Error(preview?.error || t('unavailable'))
            }
            update(id, { phase: 'ready', receipt, previous, afterAdd, preview, error })
          } catch (cause) {
            if (getFlow(id) !== loading) return
            update(id, { phase: 'failed', receipt, previous, afterAdd, error: `${t('previewFailed')} ${cause?.message ?? cause}` })
          }
        }

        async function submitReview(sessionId, t, flow) {
          if (getFlow(sessionId) !== flow || !canSubmit(flow)) return
          const { preview, receipt } = flow
          const sending = { phase: 'sending', preview, receipt }
          update(sessionId, sending)
          const body = receipt
            ? { sessionId, pushOnly: true, commit: receipt.commit, pushId: receipt.pushId }
            : { sessionId, push: true, reviewId: preview.reviewId }
          let response
          let data
          try {
            response = await fetch(COMMIT_PUSH_PATH, {
              method: 'POST',
              headers: { 'content-type': 'application/json', accept: 'application/json' },
              body: JSON.stringify(body),
            })
            data = await response.json()
          } catch {}
          if (getFlow(sessionId) !== sending) return
          const notify = (label, success) => ctx.get?.('contextMenus')?.notify?.(label, success)
          if (data?.committed) refreshPanel(sessionId)
          if (data?.committed && data.pushed === false) {
            const pending = {
              committed: true, pushed: false, commit: data.commit, message: data.message || '',
              branch: data.branch || preview.branch, repoRoot: data.repoRoot || preview.repoRoot,
              remote: data.remote, remoteBranch: data.remoteBranch, pushId: data.pushId,
              setUpstream: data.setUpstream, pushable: data.pushable,
            }
            remember(sessionId, pending)
            const label = pending.commit ? `${pending.commit.slice(0, 8)} · ${pending.message}` : t('verifyHistory')
            const error = `${t('pending')} · ${label} · ${t('pushFailed')}`
            notify(error, false)
            void review(sessionId, t, { receipt: pending, error })
            return
          }
          if (!response?.ok || !data?.ok || !data.pushed) {
            if (data?.code === 'STALE_REVIEW') {
              void review(sessionId, t, { receipt, previous: preview, afterAdd: data.afterAdd })
            } else {
              const error = data?.error ? `${t(receipt ? 'pushFailed' : 'commitFailed')} ${data.error}` : t('unknownResult')
              update(sessionId, { phase: 'failed', receipt, previous: preview, error })
              refreshPanel(sessionId)
            }
            return
          }
          forget(sessionId, receipt)
          update(sessionId, { phase: 'closed' })
          const notice = t('commitSuccess').replace('{commit}', () => data.commit.slice(0, 8)).replace('{message}', () => data.message)
          notify(data.upstreamFailed ? `${notice} · ${t('setupFailed')}` : notice, !data.upstreamFailed)
          if (typeof BroadcastChannel === 'function') {
            try {
              const ch = new BroadcastChannel('dsh-github-panel')
              BroadcastChannel.prototype.postMessage.call(ch, { type: 'refresh', sessionId })
              ch.close()
            } catch {}
          }
        }

        function GitChangesPill({ sessionId, t }) {
          const panel = usePanel(sessionId)
          const sum = useUncommitted(sessionId, trigger(panel))
          const flow = useFlow(sessionId)
          const busy = flow.phase === 'sending'
          const { receipt } = flow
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
            const resizeDock = w => {
              if (w > 0) setDockTier(w <= 360 ? 3 : w <= 480 ? 2 : w <= 640 ? 1 : 0)
            }
            resizeDock(target.clientWidth)
            const ro = new ResizeObserver(entries => resizeDock(entries[0]?.contentRect?.width ?? target.clientWidth))
            ro.observe(target)
            return () => ro.disconnect()
          }, [Boolean(checkout)])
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

          const paused = flow.phase === 'diff'
          const canOpen = paused || receipt || busy || (checkout.branch && hasChanges)
          const start = () => {
            if (busy || getFlow(sessionId).phase === 'sending') return
            void review(sessionId, t, { receipt, previous: paused ? flow.preview : flow.previous, afterAdd: flow.afterAdd })
          }
          const close = (dismiss = false) => {
            if (busy || getFlow(sessionId) !== flow) return
            flow.controller?.abort()
            if (dismiss) forget(sessionId, receipt)
            update(sessionId, { phase: 'closed', receipt: dismiss ? null : receipt })
          }
          const viewDiff = () => {
            if (getFlow(sessionId) !== flow || flow.phase !== 'ready') return
            update(sessionId, { phase: 'diff', scoped: new Set(), preview: flow.preview, back: t('back'), resume: () => review(sessionId, t, { previous: flow.preview }) })
            open(sessionId, t)
          }
          const confirmDialog = flow.phase !== 'closed' && !paused
            ? h(ReviewDialog, {
              flow, t, close: () => close(), dismiss: () => close(true), retry: start,
              submit: () => submitReview(sessionId, t, flow), viewDiff,
            }) : null

          const pillLabel = `${branch} · ${t('open')} (${t('scope')})`
          const commitLabel = busy ? t(receipt ? 'pushing' : 'committing') : paused ? t('back') : receipt ? t('pending') : t('commitPush')
          const commitHint = receipt ? `${commitLabel} · ${receipt.commit?.slice(0, 8) || ''} · ${receipt.message} · ${t('checkRemote')}`
            : paused || busy ? commitLabel : `${commitLabel} · ${t('commitPushHint')}`
          const commitButton = canOpen
            ? wrapTip(commitHint, h('button', {
              type: 'button',
              className: 'dgc-commit',
              disabled: busy,
              title: commitHint,
              'aria-busy': busy,
              'aria-haspopup': 'dialog',
              'aria-label': commitHint,
              onClick: start,
            },
            busy ? h(IconSpinner) : h(IconCommitPush),
            receipt || paused
              ? h('span', { className: 'dgc-resume', title: commitLabel }, commitLabel)
              : h(React.Fragment, null,
                h('span', { className: 'dgc-commit-label' }, commitLabel),
                h('span', { className: 'dgc-commit-short', 'aria-hidden': true }, busy ? commitLabel : t('commitShort')))))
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
            h('span', { className: 'dgc-branch', title: branch }, branch),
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
          const flow = useFlow(sessionId)
          const returning = isLocalBar && flow.phase === 'diff'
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
              if (seeded.has(id) && (!returning || flow.scoped.has(id))) continue
              if (returning) flow.scoped.add(id)
              seeded.add(id)
              if (seeded.size > MAX_SEEDED) {
                const oldest = seeded.values().next().value
                if (oldest !== undefined) seeded.delete(oldest)
              }
              actions.scoped(tabId, 'uncommitted')
            }
          }, [isLocalBar, branchIds, sessionId, actions, returning, flow])
          return returning ? renderBtn({
            size: 'sm', onClick: () => { if (getFlow(sessionId) === flow) void flow.resume() },
          }, flow.back) : null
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
      _internal: { totals, localAddress, trigger, canSubmit, changedFiles },
    }
  },
})
