window.__ModuleLoader__.load({
  id: 'dsh-chief-of-staff',
  chunk: 'client.evidence.js',
  factory(require) {
    const React = require('react')
    let ReactDOM = null
    try { ReactDOM = require('react-dom') } catch {}
    const {
      Button, CodeBlock, ImageLightbox, Menu, Modal, Tag, Tooltip, writeClipboard,
      IconBranchOutlineRegular, IconCheckCircleFillRegular, IconChevronLeftOutlineRegular,
      IconChevronRightOutlineRegular, IconCompareSplitOutlineRegular, IconCopyOutlineRegular,
      IconFilesDiffOutlineRegular, IconLinkOutlineRegular, IconPaperclipOutlineRegular,
      IconRefreshOutlineRegular, IconRightUpOutlineRegular, IconScreenshotOutlineRegular,
      IconSparkleRegular, IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const EV_NS = 'chief-of-staff-evidence'
    const HEX40_RE = /^[0-9a-f]{40}$/i
    const SAFE_HTTP_RE = /^https?:\/\/\S+$/i

    const EV_COPY = {
      en: {
        title: 'Verification Evidence',
        close: 'Close',
        loading: 'Loading evidence…',
        retry: 'Retry',
        refresh: 'Refresh',
        openBoard: 'Open in Task Board',
        openArtifact: 'Open Brief',
        artifactsUnavailable: 'Enable Artifacts to open this brief',
        openExternal: 'Open Link',
        openPr: 'Open PR',
        copyPath: 'Copy path',
        copied: 'Copied',
        copyCode: 'Copy',
        copiedCode: 'Copied',
        boardUnavailable: 'Task Board is not available in this session.',
        outOfScope: 'This task does not belong to the active desk.',
        notFound: 'Task was not found on Task Board.',
        loadFailed: 'Could not load verification evidence.',
        emptyAll: 'No verification evidence or deliverables recorded for this task yet.',
        reqProgress: '{done}/{total} required',
        reqMissing: 'Missing: {list}',
        tabImages: 'Screenshots',
        tabPatches: 'Patches & Diff',
        tabDeliverables: 'Briefs & PRs',
        tabRecords: 'Checks',
        tabsLabel: 'Evidence sections',
        imgUnavailable: 'Image unavailable',
        imgOpenLightbox: 'View image fullscreen',
        lbDialog: 'Evidence image preview',
        lbClose: 'Close image preview',
        lbNav: 'Image gallery navigation',
        lbPrev: 'Previous image',
        lbNext: 'Next image',
        liveDiff: 'Live Git Diff',
        patchLoading: 'Loading diff…',
        patchEmpty: 'No uncommitted or branch changes detected.',
        patchBinary: 'Binary file cannot be previewed as text.',
        patchTruncated: 'Preview truncated',
        patchError: 'Could not load preview.',
        filesHeading: 'Attached Reports & Files',
        artifactsHeading: 'Decision Briefs',
        prsHeading: 'Linked Pull Requests',
        urlsHeading: 'External Links',
        prActions: 'PR Actions',
        prChecks: 'Checks: {status}',
        prWatch: 'Watch: {state}',
        prHeal: 'Heal {round}/{cap}',
        prDraft: 'Draft',
        prFailing: 'Failing: {names}',
        reqChecklist: 'Required Evidences',
        evRecordsHeading: 'Verification Records',
        evBy: 'by {author}',
        evNoSummary: 'No summary provided.',
        prDlgTitle: 'Confirm GitHub PR Action',
        prChooseOp: 'Choose action',
        prOpFixCi: 'Dispatch CI Fix',
        prOpComment: 'Comment',
        prOpApprove: 'Approve',
        prOpMerge: 'Merge PR',
        prMethod: 'Merge method',
        prBodyPh: 'Optional review note or comment…',
        prCommentPh: 'Write a PR comment…',
        prBriefPh: 'Optional extra instructions for the CI fix worker…',
        prWriteOff: 'GitHub write actions are disabled in GitHub Panel settings.',
        prShaMissing: 'Full 40-char head SHA is required before approving or merging.',
        prDraftWarn: 'This PR is marked as Draft; merge is blocked until ready.',
        prConflictWarn: 'This PR has merge conflicts.',
        prFailWarn: 'CI checks are failing; merging is blocked by default.',
        prConfirmHint: 'Executes directly on GitHub under your authenticated account after verifying head SHA.',
        prUnknownWarn: 'Delivery status unknown. Check the PR on GitHub before retrying.',
        prConfirm: 'Confirm Action',
        prConfirmMerge: 'Confirm Merge',
        prConfirmApprove: 'Confirm Approve',
        prConfirmFix: 'Dispatch Fix Worker',
        prCancel: 'Cancel',
        prSuccess: 'PR action completed.',
        prFixDispatched: 'CI fix worker dispatched.',
      },
      zh: {
        title: '验收证据',
        close: '关闭',
        loading: '正在加载验收证据…',
        retry: '重试',
        refresh: '刷新',
        openBoard: '在看板打开',
        openArtifact: '打开简报',
        artifactsUnavailable: '启用 Artifacts 插件后可打开此简报',
        openExternal: '打开链接',
        openPr: '查看 PR',
        copyPath: '复制路径',
        copied: '已复制',
        copyCode: '复制',
        copiedCode: '已复制',
        boardUnavailable: '当前会话未启用任务看板。',
        outOfScope: '该任务不属于当前总控席位。',
        notFound: '未在任务看板中找到该任务。',
        loadFailed: '加载验收证据失败。',
        emptyAll: '该任务暂未记录验收证据或交付物。',
        reqProgress: '{done}/{total} 必需证据',
        reqMissing: '缺少：{list}',
        tabImages: '截图与视觉',
        tabPatches: '补丁与 Diff',
        tabDeliverables: '简报与 PR',
        tabRecords: '验证明细',
        tabsLabel: '证据分栏',
        imgUnavailable: '图片不可用',
        imgOpenLightbox: '全屏查看图片',
        lbDialog: '验收图片预览',
        lbClose: '关闭图片预览',
        lbNav: '图片画廊切换',
        lbPrev: '上一张',
        lbNext: '下一张',
        liveDiff: '实时 Git Diff',
        patchLoading: '正在加载补丁预览…',
        patchEmpty: '当前没有未提交或分支差异。',
        patchBinary: '二进制文件无法按文本预览。',
        patchTruncated: '预览已截断',
        patchError: '无法加载预览内容。',
        filesHeading: '关联报告与文件',
        artifactsHeading: '决策简报',
        prsHeading: '关联 Pull Request',
        urlsHeading: '外部链接',
        prActions: 'PR 确认动作',
        prChecks: 'CI：{status}',
        prWatch: '盯梢：{state}',
        prHeal: '自愈 {round}/{cap}',
        prDraft: '草稿',
        prFailing: '失败项：{names}',
        reqChecklist: '必需证据核对',
        evRecordsHeading: '验证记录明细',
        evBy: '核验人：{author}',
        evNoSummary: '未填写摘要。',
        prDlgTitle: '确认 GitHub PR 操作',
        prChooseOp: '选择动作',
        prOpFixCi: '派发 CI 修复',
        prOpComment: '发表评论',
        prOpApprove: '批准 PR',
        prOpMerge: '合入 PR',
        prMethod: '合入方式',
        prBodyPh: '可选评审意见或说明…',
        prCommentPh: '输入 PR 评论内容…',
        prBriefPh: '可选：补充给 CI 修复 Worker 的额外说明…',
        prWriteOff: 'GitHub 面板设置中已关闭写操作。',
        prShaMissing: '批准或合入前需要完整的 40 位 Head SHA。',
        prDraftWarn: '当前 PR 仍为 Draft 状态，默认禁止合入。',
        prConflictWarn: '当前 PR 存在合并冲突。',
        prFailWarn: 'CI 检查存在失败项，默认拒绝合入。',
        prConfirmHint: '将在核验实时 Head SHA 与账号后以当前凭证执行。',
        prUnknownWarn: '投递状态未知，请先在 GitHub 核实结果后再决定是否操作。',
        prConfirm: '确认执行',
        prConfirmMerge: '确认合入',
        prConfirmApprove: '确认批准',
        prConfirmFix: '派发修复',
        prCancel: '取消',
        prSuccess: 'PR 操作已完成。',
        prFixDispatched: '已派发 CI 修复 Worker。',
      },
    }

    const tf = (fn, key, vars) => String(fn(key) ?? key).replace(/\{(\w+)\}/g, (_, k) => String(vars?.[k] ?? ''))
    const hasCtrl = str => {
      for (let i = 0; i < str.length; i += 1) {
        const c = str.charCodeAt(i)
        if (c < 32 || c === 127) return true
      }
      return false
    }
    const isSafeImageSrc = src => {
      if (typeof src !== 'string') return false
      const s = src.trim()
      if (!s || hasCtrl(s) || /\s/.test(s)) return false
      return s.startsWith('/task-board/asset?id=') || s.startsWith('/task-board/file-raw?')
    }
    const isSafeHttpUrl = url => typeof url === 'string' && SAFE_HTTP_RE.test(url.trim()) && !hasCtrl(url)

    function createEvidenceViews(api) {
      const {
        t: tCore, relTime, fetchJson, isComp, toastOk,
        useLocaleRev, useSlice, refresh,
        openArtifact, openBoardTask, openSession,
        registerEvidenceLocale, bindEvidenceLocale,
      } = api
      const formatRelTime = relTime && tCore ? ts => relTime(tCore, ts) : null

      registerEvidenceLocale(EV_NS, EV_COPY)
      const et = bindEvidenceLocale(EV_NS)

      const wrapTip = (label, node) => (isComp(Tooltip) && label
        ? h(Tooltip, { label, side: 'top', delayMs: 420, portal: true }, node)
        : node)

      const fetchLiveDiff = async targetTaskId => {
        if (!targetTaskId) return null
        const p = new URLSearchParams({ taskId: targetTaskId })
        const res = await fetchJson(`/task-board/task-diff?${p.toString()}`)
        const diff = res?.diff ?? {}
        const text = typeof diff.patch === 'string' ? diff.patch : ''
        if (diff.available === false || !text.trim()) return null
        return {
          text,
          isDiff: true,
          truncated: Boolean(diff.truncated),
          binary: false,
          meta: [diff.branch, diff.mode].filter(Boolean).join(' · '),
        }
      }

      function EvidenceLightboxWrapper({ lightbox, onChangeIndex, onClose }) {
        useLocaleRev()
        const rawItems = Array.isArray(lightbox?.items) && lightbox.items.length > 0
          ? lightbox.items
          : (lightbox?.src ? [{ src: lightbox.src, alt: lightbox.alt || '' }] : [])
        const items = React.useMemo(
          () => rawItems.filter(it => isSafeImageSrc(it?.src)),
          [rawItems],
        )
        const safeIdx = items.length > 0
          ? Math.max(0, Math.min(Number.isInteger(lightbox?.index) ? lightbox.index : 0, items.length - 1))
          : 0
        const multi = items.length > 1

        React.useEffect(() => {
          if (!lightbox || !multi) return undefined
          const onKey = e => {
            if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return
            const target = e.target
            if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return
            if (e.key === 'ArrowLeft') {
              e.preventDefault()
              e.stopPropagation()
              onChangeIndex?.((safeIdx - 1 + items.length) % items.length)
            } else if (e.key === 'ArrowRight') {
              e.preventDefault()
              e.stopPropagation()
              onChangeIndex?.((safeIdx + 1) % items.length)
            }
          }
          window.addEventListener('keydown', onKey, true)
          return () => window.removeEventListener('keydown', onKey, true)
        }, [lightbox, multi, safeIdx, items.length, onChangeIndex])

        if (!lightbox || !isComp(ImageLightbox) || items.length === 0) return null
        const cur = items[safeIdx]
        const navBar = multi
          ? h('div', { className: 'cos-ev-lb-nav', 'aria-label': et('lbNav') },
              h('button', {
                type: 'button',
                className: 'cos-ev-lb-btn',
                'aria-label': et('lbPrev'),
                onClick: e => {
                  e.stopPropagation()
                  onChangeIndex?.((safeIdx - 1 + items.length) % items.length)
                },
              }, isComp(IconChevronLeftOutlineRegular) ? h(IconChevronLeftOutlineRegular, { size: 16 }) : '‹'),
              h('span', { className: 'cos-ev-lb-cnt' }, `${safeIdx + 1} / ${items.length}`),
              cur.alt ? h('span', { className: 'cos-ev-lb-cap', title: cur.alt }, cur.alt) : null,
              h('button', {
                type: 'button',
                className: 'cos-ev-lb-btn',
                'aria-label': et('lbNext'),
                onClick: e => {
                  e.stopPropagation()
                  onChangeIndex?.((safeIdx + 1) % items.length)
                },
              }, isComp(IconChevronRightOutlineRegular) ? h(IconChevronRightOutlineRegular, { size: 16 }) : '›'))
          : null

        const portaledNav = navBar && ReactDOM?.createPortal && typeof document !== 'undefined' && document.body
          ? ReactDOM.createPortal(navBar, document.body)
          : navBar

        return h(React.Fragment, null,
          h(ImageLightbox, {
            src: cur.src,
            alt: cur.alt || '',
            labels: { dialog: et('lbDialog'), close: et('lbClose') },
            onClose,
          }),
          portaledNav)
      }

      function PatchPreviewPane({
        taskId, projectId, patches = [], hasLiveDiff = false, liveDiff = null,
        onLiveDiffChange = null, files = [], onOpenBoard,
      }) {
        useLocaleRev()
        const sources = React.useMemo(() => {
          const list = []
          for (let i = 0; i < patches.length; i += 1) {
            const p = patches[i]
            list.push({ id: `patch:${i}`, kind: 'patch', title: p.title || p.ref, ref: p.ref, cwd: p.cwd || '' })
          }
          if (hasLiveDiff && taskId) {
            list.push({ id: 'live', kind: 'live', title: et('liveDiff') })
          }
          for (let i = 0; i < files.length; i += 1) {
            const f = files[i]
            list.push({ id: `file:${i}`, kind: 'file', title: f.title || f.ref, ref: f.ref, cwd: f.cwd || '' })
          }
          return list
        }, [patches, hasLiveDiff, taskId, files])

        const [selectedId, setSelectedId] = React.useState(() => sources[0]?.id || '')
        const [loading, setLoading] = React.useState(() => Boolean(sources[0] && !(sources[0].kind === 'live' && liveDiff)))
        const [error, setError] = React.useState('')
        const [content, setContent] = React.useState(() => (sources[0]?.kind === 'live' && liveDiff ? liveDiff : null))
        const [liveReloadSeq, setLiveReloadSeq] = React.useState(0)
        const [fileReloadSeq, setFileReloadSeq] = React.useState(0)
        const liveLoadedSeqRef = React.useRef(0)
        const onLiveDiffChangeRef = React.useRef(onLiveDiffChange)
        onLiveDiffChangeRef.current = onLiveDiffChange

        React.useEffect(() => {
          if (!sources.some(s => s.id === selectedId)) {
            setSelectedId(sources[0]?.id || '')
          }
        }, [sources, selectedId])

        const active = React.useMemo(
          () => sources.find(s => s.id === selectedId) || sources[0] || null,
          [sources, selectedId],
        )

        React.useEffect(() => {
          if (!active) {
            setContent(null)
            setError('')
            setLoading(false)
            return undefined
          }
          if (active.kind === 'live' && liveDiff && liveReloadSeq === liveLoadedSeqRef.current) {
            setLoading(false)
            setError('')
            setContent(liveDiff)
            return undefined
          }
          let alive = true
          setLoading(true)
          setError('')
          setContent(null)
          const run = async () => {
            if (active.kind === 'live') {
              const next = await fetchLiveDiff(taskId)
              if (alive) {
                liveLoadedSeqRef.current = liveReloadSeq
                onLiveDiffChangeRef.current?.(next)
              }
              return next || {
                text: '',
                isDiff: true,
                truncated: false,
                binary: false,
                meta: '',
              }
            }
            const p = new URLSearchParams({ path: active.ref })
            if (active.cwd) p.set('cwd', active.cwd)
            const res = await fetchJson(`/task-board/file-preview?${p.toString()}`)
            const prev = res?.preview ?? {}
            return {
              text: typeof prev.content === 'string' ? prev.content : '',
              isDiff: active.kind === 'patch' || /\.(?:patch|diff)$/i.test(active.ref || ''),
              truncated: Boolean(prev.truncated),
              binary: Boolean(prev.binary),
              meta: prev.path || active.ref,
            }
          }
          void run().then(
            data => { if (alive) { setContent(data); setLoading(false) } },
            err => { if (alive) { setError(err?.message || et('patchError')); setLoading(false) } },
          )
          return () => { alive = false }
        }, [active, taskId, liveDiff, liveReloadSeq, fileReloadSeq])

        if (!active) return null

        const triggerReload = () => {
          if (active.kind === 'live') setLiveReloadSeq(n => n + 1)
          else setFileReloadSeq(n => n + 1)
        }

        const copyRef = () => {
          if (!active.ref || typeof writeClipboard !== 'function') return
          void Promise.resolve(writeClipboard(active.ref)).then(ok => {
            if (ok) toastOk(et('copied'))
          }, () => {})
        }

        return h('div', { className: 'cos-ev-patch' },
          sources.length > 1
            ? h('div', { className: 'cos-ev-psel', role: 'tablist', 'aria-label': et('tabPatches') },
                sources.map(src => h('button', {
                  key: src.id,
                  type: 'button',
                  role: 'tab',
                  'aria-selected': src.id === active.id,
                  className: `cos-ev-pchip${src.id === active.id ? ' is-a' : ''}`,
                  onClick: () => setSelectedId(src.id),
                },
                src.kind === 'live' && isComp(IconCompareSplitOutlineRegular)
                  ? h(IconCompareSplitOutlineRegular, { size: 12 })
                  : (src.kind === 'patch' && isComp(IconFilesDiffOutlineRegular)
                      ? h(IconFilesDiffOutlineRegular, { size: 12 })
                      : (isComp(IconPaperclipOutlineRegular) ? h(IconPaperclipOutlineRegular, { size: 12 }) : null)),
                h('span', { className: 'cos-ev-pchip-t', title: src.title }, src.title))))
            : null,
          h('div', { className: 'cos-ev-ph' },
            h('div', { className: 'cos-ev-ph-l' },
              h('span', { className: 'cos-ev-ph-t', title: active.title }, active.title),
              content?.meta ? h('span', { className: 'cos-ev-ph-m', title: content.meta }, content.meta) : null,
              content?.truncated && isComp(Tag) ? h(Tag, { tone: 'warning', size: 'sm' }, et('patchTruncated')) : null),
            h('div', { className: 'cos-ev-ph-r' },
              active.ref && typeof writeClipboard === 'function'
                ? wrapTip(et('copyPath'), h(Button, {
                    size: 'sm',
                    variant: 'ghost',
                    icon: isComp(IconCopyOutlineRegular) ? h(IconCopyOutlineRegular, { size: 13 }) : undefined,
                    onClick: copyRef,
                  }, et('copyPath')))
                : null,
              h(Button, {
                size: 'sm',
                variant: 'ghost',
                disabled: loading,
                icon: isComp(IconRefreshOutlineRegular) ? h(IconRefreshOutlineRegular, { size: 13 }) : undefined,
                onClick: triggerReload,
              }, et('refresh')),
              onOpenBoard
                ? h(Button, {
                    size: 'sm',
                    variant: 'outline',
                    onClick: () => onOpenBoard({ taskId, projectId }),
                  }, et('openBoard'))
                : null)),
          h('div', { className: 'cos-ev-pb' },
            loading
              ? h('div', { className: 'cos-ev-st', role: 'status' }, et('patchLoading'))
              : error
                ? h('div', { className: 'cos-ev-err', role: 'alert' },
                    h('span', null, error),
                    h(Button, { size: 'sm', variant: 'outline', onClick: triggerReload }, et('retry')))
                : content?.binary
                  ? h('div', { className: 'cos-ev-st' }, et('patchBinary'))
                  : !content?.text
                    ? h('div', { className: 'cos-ev-st' }, et('patchEmpty'))
                    : isComp(CodeBlock)
                      ? h(CodeBlock, {
                          code: content.text,
                          lang: content.isDiff ? 'diff' : 'text',
                          diff: content.isDiff,
                          lineNumbers: true,
                          copyLabel: et('copyCode'),
                          copiedLabel: et('copiedCode'),
                          className: 'cos-ev-code',
                        })
                      : h('pre', { className: 'cos-ev-pre' }, content.text)))
      }

      function PrActionConfirmModal({
        deskId, pr, initialOp = '', defaultMergeMethod = 'squash',
        expectedAccount = '', taskId = '', onClose, onSuccess,
      }) {
        useLocaleRev()
        const githubBridge = useSlice(s => s.githubBridge)
        const deskView = useSlice(s => s.desks.find(v => v?.desk?.id === deskId) ?? null)
        const [op, setOp] = React.useState(initialOp || 'pr_comment')
        const [mergeMethod, setMergeMethod] = React.useState(defaultMergeMethod || 'squash')
        const [methodMenuOpen, setMethodMenuOpen] = React.useState(false)
        const [body, setBody] = React.useState('')
        const [brief, setBrief] = React.useState('')
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState('')
        const [unknownErr, setUnknownErr] = React.useState(false)

        if (!isComp(Modal) || !pr) return null

        const host = pr.host || 'github.com'
        const effAccount = expectedAccount
          || deskView?.desk?.githubExpectedAccount
          || githubBridge?.expectedAccountByHost?.[host]
          || ''
        const headSha = typeof pr.headSha === 'string' ? pr.headSha.trim() : ''
        const hasFullSha = HEX40_RE.test(headSha)
        const writeEnabled = githubBridge?.write === true
        const needsWrite = op !== 'pr_fix_ci'
        const needsSha = op === 'pr_approve' || op === 'pr_merge'
        const checksLower = String(pr.checksStatus || '').toLowerCase()
        const checksFailed = ['failure', 'error', 'failed'].includes(checksLower)
        const hasConflicts = String(pr.mergeable || '').toUpperCase() === 'CONFLICTING'
        const blockedBySha = needsSha && !hasFullSha
        const blockedByWrite = needsWrite && !writeEnabled
        const blockedByMergeGuard = op === 'pr_merge' && (pr.isDraft || hasConflicts || checksFailed)
        const blockedByComment = op === 'pr_comment' && !body.trim()
        const submitDisabled = busy || blockedBySha || blockedByWrite || blockedByMergeGuard || blockedByComment

        const submit = async () => {
          if (submitDisabled) return
          setBusy(true)
          setError('')
          setUnknownErr(false)
          try {
            const payload = {
              deskId,
              op,
              host,
              repo: pr.repo,
              number: pr.number,
              ...(headSha ? { expectedHeadSha: headSha } : {}),
              ...(effAccount ? { expectedAccount: effAccount } : {}),
              ...(op === 'pr_merge' ? { mergeMethod } : {}),
              ...((op === 'pr_comment' || op === 'pr_approve') && body.trim() ? { body: body.trim() } : {}),
              ...(op === 'pr_fix_ci' && brief.trim() ? { brief: brief.trim() } : {}),
              ...(op === 'pr_fix_ci' && taskId ? { taskId } : {}),
            }
            const res = await fetchJson('/chief-of-staff/pr-action', { method: 'POST', body: payload })
            toastOk(op === 'pr_fix_ci' ? et('prFixDispatched') : et('prSuccess'))
            void refresh()
            onSuccess?.(res)
            if (op === 'pr_fix_ci' && res?.sessionId) {
              openSession?.(res.sessionId, deskId)
            }
            onClose()
          } catch (err) {
            const msg = err?.message || String(err)
            if (/unknown/i.test(msg)) setUnknownErr(true)
            setError(msg)
          } finally {
            setBusy(false)
          }
        }

        const confirmLabel = op === 'pr_merge'
          ? et('prConfirmMerge')
          : op === 'pr_approve'
            ? et('prConfirmApprove')
            : op === 'pr_fix_ci'
              ? et('prConfirmFix')
              : et('prConfirm')

        const footer = h('div', { className: 'cos-ev-ft' },
          h(Button, { size: 'sm', variant: 'ghost', disabled: busy, onClick: onClose }, et('prCancel')),
          h(Button, {
            size: 'sm',
            variant: 'primary',
            className: op === 'pr_merge' ? 'cos-ev-danger-btn' : undefined,
            disabled: submitDisabled,
            onClick: () => void submit(),
          }, confirmLabel))

        return h(Modal, {
          open: true,
          onClose,
          title: et('prDlgTitle'),
          closeLabel: et('close'),
          className: 'cos-ev-pr-dlg',
          footer,
        },
          h('div', { className: 'cos-ev-pr-bd' },
            h('div', { className: 'cos-ev-pr-card' },
              h('div', { className: 'cos-ev-pr-row' },
                h('span', { className: 'cos-ev-code-pill' }, `${pr.repo}#${pr.number}`),
                pr.headRefName
                  ? h('span', { className: 'cos-ev-code-pill' },
                      pr.baseRefName ? `${pr.headRefName} → ${pr.baseRefName}` : pr.headRefName)
                  : null,
                headSha ? h('span', { className: 'cos-ev-code-pill', title: headSha }, headSha.slice(0, 7)) : null,
                effAccount ? h('span', { className: 'cos-ev-code-pill' }, `@${effAccount}`) : null),
              pr.title ? h('div', { className: 'cos-ev-pr-t' }, pr.title) : null,
              h('div', { className: 'cos-ev-pr-row' },
                pr.checksStatus && isComp(Tag)
                  ? h(Tag, {
                      tone: checksLower === 'success' ? 'success' : (checksFailed ? 'danger' : 'outline'),
                      size: 'sm',
                    }, tf(et, 'prChecks', { status: pr.checksStatus }))
                  : null,
                pr.watchState && isComp(Tag)
                  ? h(Tag, { tone: 'outline', size: 'sm' }, tf(et, 'prWatch', { state: pr.watchState }))
                  : null,
                pr.isDraft && isComp(Tag)
                  ? h(Tag, { tone: 'warning', size: 'sm' }, et('prDraft'))
                  : null)),
            h('div', { className: 'cos-ev-pr-ops', role: 'group', 'aria-label': et('prChooseOp') },
              [
                ['pr_fix_ci', et('prOpFixCi')],
                ['pr_comment', et('prOpComment')],
                ['pr_approve', et('prOpApprove')],
                ['pr_merge', et('prOpMerge')],
              ].map(([id, label]) => h(Button, {
                key: id,
                size: 'sm',
                variant: op === id ? 'primary' : 'outline',
                disabled: busy,
                onClick: () => { setOp(id); setError(''); setUnknownErr(false) },
              }, label))),
            op === 'pr_merge' && isComp(Menu)
              ? h('div', { className: 'cos-ev-pr-row' },
                  h(Menu, {
                    open: methodMenuOpen,
                    onClose: () => setMethodMenuOpen(false),
                    portal: true,
                    dense: true,
                    selectedId: mergeMethod,
                    anchor: h(Button, {
                      size: 'sm',
                      variant: 'outline',
                      disabled: busy,
                      onClick: () => setMethodMenuOpen(v => !v),
                    }, `${et('prMethod')}: ${mergeMethod.toUpperCase()}`),
                    items: [
                      { id: 'squash', label: 'SQUASH' },
                      { id: 'merge', label: 'MERGE' },
                      { id: 'rebase', label: 'REBASE' },
                    ],
                    onSelect: id => { setMethodMenuOpen(false); setMergeMethod(id) },
                  }))
              : null,
            (op === 'pr_comment' || op === 'pr_approve')
              ? h('textarea', {
                  className: 'cos-ev-ta',
                  rows: 3,
                  value: body,
                  disabled: busy,
                  placeholder: op === 'pr_comment' ? et('prCommentPh') : et('prBodyPh'),
                  onChange: e => setBody(e.target.value),
                })
              : null,
            op === 'pr_fix_ci'
              ? h('textarea', {
                  className: 'cos-ev-ta',
                  rows: 2,
                  value: brief,
                  disabled: busy,
                  placeholder: et('prBriefPh'),
                  onChange: e => setBrief(e.target.value),
                })
              : null,
            blockedByWrite ? h('div', { className: 'cos-ev-warn' }, et('prWriteOff')) : null,
            blockedBySha ? h('div', { className: 'cos-ev-warn' }, et('prShaMissing')) : null,
            op === 'pr_merge' && pr.isDraft ? h('div', { className: 'cos-ev-warn' }, et('prDraftWarn')) : null,
            op === 'pr_merge' && hasConflicts ? h('div', { className: 'cos-ev-warn' }, et('prConflictWarn')) : null,
            op === 'pr_merge' && checksFailed ? h('div', { className: 'cos-ev-warn' }, et('prFailWarn')) : null,
            needsWrite ? h('div', { className: 'cos-ev-hint' }, et('prConfirmHint')) : null,
            unknownErr ? h('div', { className: 'cos-ev-err', role: 'alert' }, et('prUnknownWarn')) : null,
            error ? h('div', { className: 'cos-ev-err', role: 'alert' }, error) : null))
      }

      function EvidenceGalleryModal({
        deskId, taskId, initialTitle = '', initialIdentifier = '', initialTab = '',
        onClose, onOpenPrConfirm,
      }) {
        useLocaleRev()
        const [loading, setLoading] = React.useState(true)
        const [error, setError] = React.useState('')
        const [data, setData] = React.useState(null)
        const [liveDiff, setLiveDiff] = React.useState(null)
        const [tab, setTab] = React.useState(initialTab || '')
        const [brokenImgs, setBrokenImgs] = React.useState(() => new Set())
        const [lightbox, setLightbox] = React.useState(null)
        const [reloadSeq, setReloadSeq] = React.useState(0)

        React.useEffect(() => {
          if (!taskId) {
            setData(null)
            setLiveDiff(null)
            setError('')
            setLoading(false)
            return undefined
          }
          let alive = true
          setLoading(true)
          setError('')
          setLiveDiff(null)
          setBrokenImgs(new Set())
          const p = new URLSearchParams({ taskId })
          if (deskId) p.set('deskId', deskId)
          const run = async () => {
            const res = await fetchJson(`/chief-of-staff/task-evidence?${p.toString()}`)
            let nextLiveDiff = null
            if (res?.gallery?.hasLiveDiff) {
              const resolvedTaskId = res?.task?.id || taskId
              try {
                nextLiveDiff = await fetchLiveDiff(resolvedTaskId)
              } catch {
                nextLiveDiff = null
              }
            }
            return { res, nextLiveDiff }
          }
          void run().then(
            ({ res, nextLiveDiff }) => {
              if (!alive) return
              setData(res)
              setLiveDiff(nextLiveDiff)
              setLoading(false)
            },
            err => {
              if (!alive) return
              const status = err?.status
              const msg = status === 503
                ? et('boardUnavailable')
                : status === 403
                  ? et('outOfScope')
                  : status === 404
                    ? et('notFound')
                    : (err?.message || et('loadFailed'))
              setError(msg)
              setLoading(false)
            },
          )
          return () => { alive = false }
        }, [deskId, taskId, reloadSeq])

        const gallery = data?.gallery ?? {}
        const images = React.useMemo(
          () => (Array.isArray(gallery.images) ? gallery.images : []).filter(img => isSafeImageSrc(img?.src)),
          [gallery.images],
        )
        const patches = Array.isArray(gallery.patches) ? gallery.patches : []
        const files = Array.isArray(gallery.files) ? gallery.files : []
        const hasLiveDiff = Boolean(gallery.hasLiveDiff && liveDiff?.text)
        const artifacts = Array.isArray(gallery.artifacts) ? gallery.artifacts : []
        const prs = Array.isArray(gallery.prs) ? gallery.prs : []
        const urls = React.useMemo(
          () => (Array.isArray(gallery.urls) ? gallery.urls : []).filter(u => isSafeHttpUrl(u?.url)),
          [gallery.urls],
        )
        const evidences = Array.isArray(data?.evidences) ? data.evidences : []
        const required = Array.isArray(data?.requiredEvidences) ? data.requiredEvidences : []
        const missing = Array.isArray(data?.missingRequired) ? data.missingRequired : []
        const caps = data?.capabilities ?? {}

        const tabs = React.useMemo(() => {
          const out = []
          if (images.length > 0) out.push({ id: 'images', label: et('tabImages'), count: images.length })
          if (patches.length > 0 || hasLiveDiff || files.length > 0) {
            out.push({ id: 'patches', label: et('tabPatches'), count: patches.length + files.length })
          }
          if (artifacts.length > 0 || prs.length > 0 || urls.length > 0) {
            out.push({ id: 'deliverables', label: et('tabDeliverables'), count: artifacts.length + prs.length + urls.length })
          }
          if (evidences.length > 0 || required.length > 0) {
            out.push({ id: 'records', label: et('tabRecords'), count: evidences.length })
          }
          return out
        }, [images.length, patches.length, hasLiveDiff, files.length, artifacts.length, prs.length, urls.length, evidences.length, required.length])

        React.useEffect(() => {
          if (loading) return
          if (tabs.length === 0) {
            if (tab) setTab('')
            return
          }
          if (tab && tabs.some(item => item.id === tab)) return
          if (initialTab && tabs.some(item => item.id === initialTab)) {
            setTab(initialTab)
            return
          }
          setTab(tabs[0].id)
        }, [loading, tabs, tab, initialTab])

        const hasPatchesTab = tabs.some(item => item.id === 'patches')
        const activeTab = tabs.some(item => item.id === tab) ? tab : (tabs[0]?.id || '')
        const taskInfo = data?.task ?? null
        const headerId = taskInfo?.identifier || initialIdentifier || ''
        const headerTitle = taskInfo?.title || initialTitle || et('title')
        const doneReq = Math.max(0, required.length - missing.length)
        const markBroken = src => setBrokenImgs(prev => {
          if (prev.has(src)) return prev
          const next = new Set(prev)
          next.add(src)
          return next
        })
        const openImgAt = index => {
          const items = images.map(img => ({ src: img.src, alt: img.title || img.ref || '' }))
          if (items.length === 0) return
          setLightbox({ items, index })
        }
        const handleOpenBoard = info => {
          onClose()
          openBoardTask?.({ taskId: info?.taskId || taskInfo?.id || taskId, projectId: info?.projectId || taskInfo?.projectId })
        }

        if (!isComp(Modal)) return null

        const renderImages = () => h('div', { className: 'cos-ev-grid' },
          images.map((img, idx) => {
            const broken = brokenImgs.has(img.src)
            return h('div', { key: img.src, className: `cos-ev-imgc${broken ? ' is-broken' : ''}` },
              broken
                ? h('div', { className: 'cos-ev-img-fb' },
                    isComp(IconScreenshotOutlineRegular) ? h(IconScreenshotOutlineRegular, { size: 20 }) : null,
                    h('span', { className: 'cos-ev-img-fbt' }, et('imgUnavailable')),
                    h('span', { className: 'cos-ev-img-fbp', title: img.ref }, img.ref || img.title))
                : h('button', {
                    type: 'button',
                    className: 'cos-ev-img-btn',
                    'aria-label': `${et('imgOpenLightbox')}: ${img.title}`,
                    onClick: () => openImgAt(idx),
                  },
                    h('img', {
                      className: 'cos-ev-img',
                      src: img.src,
                      alt: img.title || '',
                      loading: 'lazy',
                      onError: () => markBroken(img.src),
                    })),
              h('div', { className: 'cos-ev-img-meta' },
                h('span', { className: 'cos-ev-img-t', title: img.title }, img.title),
                img.kind && isComp(Tag) ? h(Tag, { tone: 'outline', size: 'sm' }, img.kind) : null))
          }))

        const renderDeliverables = () => h('div', { className: 'cos-ev-stk' },
          artifacts.length > 0
            ? h('div', { className: 'cos-ev-sec' },
                h('div', { className: 'cos-ev-sec-t' }, et('artifactsHeading')),
                h('div', { className: 'cos-ev-ls' }, artifacts.map(art => h('div', { key: art.artifactId, className: 'cos-ev-row' },
                  h('div', { className: 'cos-ev-row-m' },
                    h('div', { className: 'cos-ev-row-top' },
                      isComp(IconSparkleRegular) ? h(IconSparkleRegular, { size: 14 }) : null,
                      h('span', { className: 'cos-ev-row-t', title: art.title }, art.title)),
                    caps.artifactsAvailable === false
                      ? h('span', { className: 'cos-ev-row-sub' }, et('artifactsUnavailable'))
                      : h('span', { className: 'cos-ev-row-sub' }, art.artifactId)),
                  h('div', { className: 'cos-ev-row-a' },
                    h(Button, {
                      size: 'sm',
                      variant: 'outline',
                      disabled: caps.artifactsAvailable === false,
                      onClick: () => { onClose(); openArtifact?.(art.artifactId) },
                    }, et('openArtifact')))))))
            : null,
          prs.length > 0
            ? h('div', { className: 'cos-ev-sec' },
                h('div', { className: 'cos-ev-sec-t' }, et('prsHeading')),
                h('div', { className: 'cos-ev-ls' }, prs.map(pr => {
                  const chkLower = String(pr.checksStatus || '').toLowerCase()
                  const failingNames = Array.isArray(pr.failingChecks)
                    ? pr.failingChecks.map(c => c?.name).filter(Boolean).slice(0, 3).join(', ')
                    : ''
                  return h('div', { key: `${pr.host}/${pr.repo}#${pr.number}`, className: 'cos-ev-row is-pr' },
                    h('div', { className: 'cos-ev-row-m' },
                      h('div', { className: 'cos-ev-row-top' },
                        isComp(IconBranchOutlineRegular) ? h(IconBranchOutlineRegular, { size: 14 }) : null,
                        h('span', { className: 'cos-ev-row-t', title: pr.title }, pr.title),
                        h('span', { className: 'cos-ev-code-pill' }, `${pr.repo}#${pr.number}`)),
                      h('div', { className: 'cos-ev-pr-row' },
                        pr.headRefName
                          ? h('span', { className: 'cos-ev-code-pill' },
                              pr.baseRefName ? `${pr.headRefName} → ${pr.baseRefName}` : pr.headRefName)
                          : null,
                        pr.headSha ? h('span', { className: 'cos-ev-code-pill' }, pr.headSha.slice(0, 7)) : null,
                        pr.checksStatus && isComp(Tag)
                          ? h(Tag, {
                              tone: chkLower === 'success' ? 'success' : (['failure', 'error', 'failed'].includes(chkLower) ? 'danger' : 'outline'),
                              size: 'sm',
                            }, tf(et, 'prChecks', { status: pr.checksStatus }))
                          : null,
                        pr.watchState && isComp(Tag)
                          ? h(Tag, { tone: pr.watchState.startsWith('paused') ? 'warning' : 'outline', size: 'sm' }, tf(et, 'prWatch', { state: pr.watchState }))
                          : null,
                        pr.healRound > 0 && isComp(Tag)
                          ? h(Tag, { tone: 'outline', size: 'sm' }, tf(et, 'prHeal', { round: pr.healRound, cap: pr.healCap || 3 }))
                          : null),
                      failingNames ? h('span', { className: 'cos-ev-row-sub is-err' }, tf(et, 'prFailing', { names: failingNames })) : null),
                    h('div', { className: 'cos-ev-row-a' },
                      isSafeHttpUrl(pr.url)
                        ? h('a', {
                            className: 'cos-ev-link-btn',
                            href: pr.url,
                            target: '_blank',
                            rel: 'noopener noreferrer',
                          }, et('openPr'), isComp(IconRightUpOutlineRegular) ? h(IconRightUpOutlineRegular, { size: 12 }) : null)
                        : null,
                      onOpenPrConfirm
                        ? h(Button, {
                            size: 'sm',
                            variant: 'outline',
                            onClick: () => onOpenPrConfirm({ deskId, pr, taskId: taskInfo?.id || taskId }),
                          }, et('prActions'))
                        : null))
                })))
            : null,
          urls.length > 0
            ? h('div', { className: 'cos-ev-sec' },
                h('div', { className: 'cos-ev-sec-t' }, et('urlsHeading')),
                h('div', { className: 'cos-ev-ls' }, urls.map(u => h('div', { key: u.url, className: 'cos-ev-row' },
                  h('div', { className: 'cos-ev-row-m' },
                    h('div', { className: 'cos-ev-row-top' },
                      isComp(IconLinkOutlineRegular) ? h(IconLinkOutlineRegular, { size: 13 }) : null,
                      h('span', { className: 'cos-ev-row-t', title: u.title }, u.title)),
                    h('span', { className: 'cos-ev-row-sub', title: u.url }, u.url)),
                  h('div', { className: 'cos-ev-row-a' },
                    h('a', {
                      className: 'cos-ev-link-btn',
                      href: u.url,
                      target: '_blank',
                      rel: 'noopener noreferrer',
                    }, et('openExternal'), isComp(IconRightUpOutlineRegular) ? h(IconRightUpOutlineRegular, { size: 12 }) : null))))))
            : null)

        const renderRecords = () => h('div', { className: 'cos-ev-stk' },
          required.length > 0
            ? h('div', { className: 'cos-ev-sec' },
                h('div', { className: 'cos-ev-sec-t' }, et('reqChecklist')),
                h('div', { className: 'cos-ev-req-ls' }, required.map(slug => {
                  const isMissing = missing.includes(slug)
                  return h('span', { key: slug, className: `cos-ev-req-it${isMissing ? ' is-miss' : ' is-ok'}` },
                    isMissing
                      ? (isComp(IconWarningTriangleOutlineRegular) ? h(IconWarningTriangleOutlineRegular, { size: 13 }) : null)
                      : (isComp(IconCheckCircleFillRegular) ? h(IconCheckCircleFillRegular, { size: 13 }) : null),
                    slug)
                })))
            : null,
          evidences.length > 0
            ? h('div', { className: 'cos-ev-sec' },
                h('div', { className: 'cos-ev-sec-t' }, et('evRecordsHeading')),
                h('div', { className: 'cos-ev-ls' }, evidences.map(ev => h('div', { key: ev.id, className: 'cos-ev-rec' },
                  h('div', { className: 'cos-ev-rec-hd' },
                    h('div', { className: 'cos-ev-rec-hl' },
                      isComp(Tag) ? h(Tag, { tone: 'info' }, ev.kind) : h('span', { className: 'cos-ev-code-pill' }, ev.kind),
                      ev.author ? h('span', { className: 'cos-ev-row-sub' }, tf(et, 'evBy', { author: ev.author })) : null),
                    (() => {
                      if (!ev.verifiedAt) return null
                      const d = new Date(ev.verifiedAt)
                      if (!Number.isFinite(d.getTime())) return null
                      return h('span', {
                        className: 'cos-ev-row-sub',
                        title: d.toISOString(),
                      }, formatRelTime ? formatRelTime(ev.verifiedAt) : d.toLocaleString())
                    })()),
                  h('div', { className: 'cos-ev-rec-sum' }, ev.summary || et('evNoSummary')),
                  ev.uri && isSafeHttpUrl(ev.uri)
                    ? h('a', {
                        className: 'cos-ev-inline-a',
                        href: ev.uri,
                        target: '_blank',
                        rel: 'noopener noreferrer',
                      }, ev.uri)
                    : null,
                  Array.isArray(ev.attachments) && ev.attachments.length > 0
                    ? h('div', { className: 'cos-ev-att-ls' }, ev.attachments.map((att, idx) => {
                        const attLabel = att.title || att.ref
                        if (att.src && isSafeImageSrc(att.src)) {
                          const imgIdx = images.findIndex(i => i.src === att.src)
                          return h('button', {
                            key: `${ev.id}:att:${idx}`,
                            type: 'button',
                            className: 'cos-ev-att-chip',
                            onClick: () => { if (imgIdx >= 0) openImgAt(imgIdx) },
                          }, isComp(IconScreenshotOutlineRegular) ? h(IconScreenshotOutlineRegular, { size: 12 }) : null, attLabel)
                        }
                        if (att.kind === 'artifact') {
                          return h('button', {
                            key: `${ev.id}:att:${idx}`,
                            type: 'button',
                            className: 'cos-ev-att-chip',
                            disabled: caps.artifactsAvailable === false,
                            onClick: () => { onClose(); openArtifact?.(att.ref) },
                          }, isComp(IconSparkleRegular) ? h(IconSparkleRegular, { size: 12 }) : null, attLabel)
                        }
                        if (att.kind === 'url' && isSafeHttpUrl(att.ref)) {
                          return h('a', {
                            key: `${ev.id}:att:${idx}`,
                            className: 'cos-ev-att-chip',
                            href: att.ref,
                            target: '_blank',
                            rel: 'noopener noreferrer',
                          }, isComp(IconLinkOutlineRegular) ? h(IconLinkOutlineRegular, { size: 12 }) : null, attLabel)
                        }
                        return h('button', {
                          key: `${ev.id}:att:${idx}`,
                          type: 'button',
                          className: 'cos-ev-att-chip',
                          disabled: !hasPatchesTab,
                          onClick: () => { if (hasPatchesTab) setTab('patches') },
                        }, isComp(IconPaperclipOutlineRegular) ? h(IconPaperclipOutlineRegular, { size: 12 }) : null, attLabel)
                      }))
                    : null))))
            : null)

        const modalFooter = h('div', { className: 'cos-ev-ft' },
          h('div', { className: 'cos-ev-ft-l' },
            h(Button, {
              size: 'sm',
              variant: 'ghost',
              disabled: loading,
              icon: isComp(IconRefreshOutlineRegular) ? h(IconRefreshOutlineRegular, { size: 13 }) : undefined,
              onClick: () => setReloadSeq(n => n + 1),
            }, et('refresh'))),
          h('div', { className: 'cos-ev-ft-r' },
            h(Button, {
              size: 'sm',
              variant: 'outline',
              onClick: () => handleOpenBoard({ taskId: taskInfo?.id || taskId, projectId: taskInfo?.projectId }),
            }, et('openBoard')),
            h(Button, { size: 'sm', variant: 'ghost', onClick: onClose }, et('close'))))

        return h(React.Fragment, null,
          h(Modal, {
            open: true,
            onClose,
            title: headerId ? `${headerId} · ${headerTitle}` : headerTitle,
            closeLabel: et('close'),
            className: 'cos-ev-dlg',
            footer: modalFooter,
          },
            h('div', { className: 'cos-ev-bd' },
              h('div', { className: 'cos-ev-meta' },
                taskInfo?.stage && isComp(Tag) ? h(Tag, { tone: 'outline', size: 'sm' }, taskInfo.stage) : null,
                taskInfo?.projectName ? h('span', { className: 'cos-ev-meta-p' }, taskInfo.projectName) : null,
                required.length > 0 && isComp(Tag)
                  ? h(Tag, { tone: missing.length === 0 ? 'success' : 'warning', size: 'sm' },
                      tf(et, 'reqProgress', { done: doneReq, total: required.length }))
                  : null,
                missing.length > 0
                  ? h('span', { className: 'cos-ev-miss' }, tf(et, 'reqMissing', { list: missing.join(', ') }))
                  : null),
              loading
                ? h('div', { className: 'cos-ev-st', role: 'status' }, et('loading'))
                : error
                  ? h('div', { className: 'cos-ev-err', role: 'alert' },
                      h('span', null, error),
                      h(Button, { size: 'sm', variant: 'outline', onClick: () => setReloadSeq(n => n + 1) }, et('retry')))
                  : tabs.length === 0
                    ? h('div', { className: 'cos-ev-st' }, et('emptyAll'))
                    : h(React.Fragment, null,
                        tabs.length > 1
                          ? h('div', { className: 'cos-ev-tabs', role: 'tablist', 'aria-label': et('tabsLabel') },
                              tabs.map(item => h('button', {
                                key: item.id,
                                type: 'button',
                                role: 'tab',
                                'aria-selected': activeTab === item.id,
                                className: `cos-ev-tab${activeTab === item.id ? ' is-a' : ''}`,
                                onClick: () => setTab(item.id),
                              },
                              item.label,
                              item.count > 0 ? h('span', { className: 'cos-ev-tab-c' }, String(item.count)) : null)))
                          : null,
                        h('div', { className: 'cos-ev-pane' },
                          activeTab === 'images' ? renderImages()
                            : activeTab === 'patches'
                              ? h(PatchPreviewPane, {
                                  taskId: taskInfo?.id || taskId,
                                  projectId: taskInfo?.projectId,
                                  patches,
                                  hasLiveDiff,
                                  liveDiff,
                                  onLiveDiffChange: setLiveDiff,
                                  files,
                                  onOpenBoard: handleOpenBoard,
                                })
                              : activeTab === 'deliverables' ? renderDeliverables()
                                : activeTab === 'records' ? renderRecords()
                                  : null)))),
          h(EvidenceLightboxWrapper, {
            lightbox,
            onChangeIndex: nextIdx => setLightbox(prev => (prev ? { ...prev, index: nextIdx } : null)),
            onClose: () => setLightbox(null),
          }))
      }

      function EvidenceOverlayHost({ request, onClose, onUpdate }) {
        const [prReq, setPrReq] = React.useState(null)

        React.useEffect(() => {
          setPrReq(null)
        }, [request?.kind, request?.taskId, request?.deskId])

        if (!request) return null

        if (request.kind === 'lightbox') {
          return h(EvidenceLightboxWrapper, {
            lightbox: {
              items: Array.isArray(request.items) ? request.items : [],
              src: request.src,
              alt: request.alt,
              index: Number.isInteger(request.index) ? request.index : 0,
            },
            onChangeIndex: nextIdx => onUpdate?.({ ...request, index: nextIdx }),
            onClose,
          })
        }

        if (request.kind === 'pr_confirm') {
          return h(PrActionConfirmModal, {
            deskId: request.deskId,
            pr: request.pr,
            initialOp: request.op || '',
            defaultMergeMethod: request.defaultMergeMethod || 'squash',
            expectedAccount: request.expectedAccount || '',
            taskId: request.taskId || '',
            onClose,
            onSuccess: request.onSuccess,
          })
        }

        if (request.kind === 'gallery') {
          return h(React.Fragment, null,
            h(EvidenceGalleryModal, {
              key: `${request.deskId || ''}:${request.taskId || ''}`,
              deskId: request.deskId,
              taskId: request.taskId,
              initialTitle: request.title || '',
              initialIdentifier: request.identifier || '',
              initialTab: request.initialTab || '',
              onClose,
              onOpenPrConfirm: next => setPrReq(next),
            }),
            prReq
              ? h(PrActionConfirmModal, {
                  deskId: prReq.deskId,
                  pr: prReq.pr,
                  initialOp: prReq.op || '',
                  taskId: prReq.taskId || '',
                  onClose: () => setPrReq(null),
                })
              : null)
        }

        return null
      }

      return {
        EvidenceOverlayHost,
        EvidenceGalleryModal,
        PatchPreviewPane,
        EvidenceLightboxWrapper,
        PrActionConfirmModal,
      }
    }

    return { createEvidenceViews }
  },
  meta: () => ({
    stylesheets: {
      'client.evidence.css': {
        text: () => `.cos-ev-dlg{width:min(760px,100%);max-height:100%}.cos-ev-pr-dlg{width:min(560px,100%);max-height:100%}.cos-ev-bd,.cos-ev-pr-bd{display:flex;flex-direction:column;gap:12px;min-width:0;container-type:inline-size}.cos-ev-meta{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}.cos-ev-meta-p{font-size:12px;color:var(--dsw-alias-label-secondary)}.cos-ev-miss{font-size:12px;color:var(--dsw-alias-state-warn-primary);overflow-wrap:anywhere}.cos-ev-tabs{display:flex;align-items:center;gap:4px;flex-wrap:wrap;border-bottom:.5px solid var(--dsw-alias-border-l2);padding-bottom:8px}.cos-ev-tab{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border:.5px solid transparent;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12.5px;font-weight:500;cursor:pointer}.cos-ev-tab.is-a{background:var(--dsw-alias-card-fill);border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}.cos-ev-tab:focus-visible,.cos-ev-pchip:focus-visible,.cos-ev-img-btn:focus-visible,.cos-ev-att-chip:focus-visible,.cos-ev-link-btn:focus-visible,.cos-ev-lb-btn:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}.cos-ev-tab-c{font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}.cos-ev-pane{display:flex;flex-direction:column;gap:10px;min-width:0}.cos-ev-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:10px}.cos-ev-imgc{display:flex;flex-direction:column;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-card-fill);overflow:hidden;min-width:0}.cos-ev-img-btn{display:block;width:100%;aspect-ratio:4/3;padding:0;border:0;background:var(--dsw-alias-bg-layer-2);cursor:pointer;overflow:hidden}.cos-ev-img{width:100%;height:100%;object-fit:cover;display:block}.cos-ev-img-fb{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;aspect-ratio:4/3;padding:10px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-tertiary);text-align:center}.cos-ev-img-fbt{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}.cos-ev-img-fbp{font-size:11px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-ev-img-meta{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 9px;min-width:0}.cos-ev-img-t{font-size:12px;color:var(--dsw-alias-label-primary);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-ev-patch{display:flex;flex-direction:column;gap:8px;min-width:0}.cos-ev-psel{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.cos-ev-pchip{display:inline-flex;align-items:center;gap:5px;max-width:220px;padding:4px 9px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer;min-width:0}.cos-ev-pchip.is-a{border-color:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-primary);background:var(--dsw-alias-card-fill)}.cos-ev-pchip-t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-ev-ph{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-card-fill)}.cos-ev-ph-l,.cos-ev-ph-r{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}.cos-ev-ph-t{font-size:12.5px;font-weight:500;color:var(--dsw-alias-label-primary)}.cos-ev-ph-m{font-size:11.5px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}.cos-ev-pb{border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);overflow:hidden;background:var(--dsw-alias-bg-layer-1);max-height:420px;overflow-y:auto;overscroll-behavior:contain}.cos-ev-code{margin:0}.cos-ev-pre{margin:0;padding:10px 12px;font-size:12px;line-height:1.5;color:var(--dsw-alias-label-primary);white-space:pre-wrap;overflow-wrap:anywhere}.cos-ev-stk,.cos-ev-sec,.cos-ev-ls{display:flex;flex-direction:column;gap:8px;min-width:0}.cos-ev-sec-t{font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary)}.cos-ev-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-card-fill);min-width:0}.cos-ev-row-m{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1}.cos-ev-row-top{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;color:var(--dsw-alias-label-primary)}.cos-ev-row-t{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}.cos-ev-row-sub{font-size:12px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}.cos-ev-row-sub.is-err{color:var(--dsw-alias-state-error-primary)}.cos-ev-row-a{display:flex;align-items:center;gap:6px;flex-wrap:wrap;flex:none}.cos-ev-link-btn{display:inline-flex;align-items:center;gap:4px;padding:4px 9px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font-size:12px;text-decoration:none}.cos-ev-req-ls{display:flex;flex-wrap:wrap;gap:6px}.cos-ev-req-it{display:inline-flex;align-items:center;gap:5px;padding:3px 8px;border-radius:var(--dsw-radius-sm,6px);border:.5px solid var(--dsw-alias-border-l2);font-size:12px;color:var(--dsw-alias-label-primary)}.cos-ev-req-it.is-ok{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 45%,transparent);color:var(--dsw-alias-state-success-primary)}.cos-ev-req-it.is-miss{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 45%,transparent);color:var(--dsw-alias-state-warn-primary)}.cos-ev-rec{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-card-fill)}.cos-ev-rec-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}.cos-ev-rec-hl{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.cos-ev-rec-sum{font-size:12.5px;line-height:1.5;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}.cos-ev-inline-a{font-size:12px;color:var(--dsw-alias-state-business-primary);overflow-wrap:anywhere;text-decoration:underline}.cos-ev-att-ls{display:flex;flex-wrap:wrap;gap:6px}.cos-ev-att-chip{display:inline-flex;align-items:center;gap:4px;max-width:100%;padding:3px 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:11.5px;cursor:pointer;text-decoration:none;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-ev-st{padding:18px 12px;text-align:center;font-size:12.5px;color:var(--dsw-alias-label-secondary)}.cos-ev-err{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:9px 11px;border:.5px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 45%,transparent);border-radius:var(--dsw-radius-sm,6px);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,transparent);color:var(--dsw-alias-state-error-primary);font-size:12.5px}.cos-ev-warn{padding:7px 10px;border:.5px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 45%,transparent);border-radius:var(--dsw-radius-sm,6px);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 9%,transparent);color:var(--dsw-alias-state-warn-primary);font-size:12px}.cos-ev-hint{font-size:12px;color:var(--dsw-alias-label-secondary)}.cos-ev-ft{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;width:100%}.cos-ev-ft-l,.cos-ev-ft-r{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.cos-ev-pr-card{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,8px);background:var(--dsw-alias-card-fill)}.cos-ev-pr-row{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}.cos-ev-pr-t{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}.cos-ev-pr-ops{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.cos-ev-code-pill{display:inline-flex;align-items:center;padding:1px 6px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-bg-layer-2);border:.5px solid var(--dsw-alias-border-l1);font-size:11.5px;color:var(--dsw-alias-label-secondary);max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-ev-ta{width:100%;box-sizing:border-box;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:1.45;resize:vertical}.cos-ev-ta:focus-visible{outline:2px solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}.cos-ev-danger-btn{background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-on-color);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color)}.cos-ev-lb-nav{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:1005;display:inline-flex;align-items:center;gap:8px;max-width:min(560px,92%);padding:6px 10px;border-radius:999px;corner-shape:round;background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 92%,transparent);border:0;color:var(--dsw-alias-label-primary);--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-prominent)}.cos-ev-lb-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border:0;border-radius:999px;corner-shape:round;background:transparent;color:var(--dsw-alias-label-primary);cursor:pointer;flex:none}.cos-ev-lb-cnt{font-size:12px;font-weight:500;font-variant-numeric:tabular-nums;flex:none}.cos-ev-lb-cap{font-size:12px;color:var(--dsw-alias-label-secondary);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}@media (hover:hover){.cos-ev-tab:hover,.cos-ev-pchip:hover,.cos-ev-att-chip:hover,.cos-ev-link-btn:hover,.cos-ev-lb-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}}@media (max-width:600px){.cos-ev-grid{grid-template-columns:1fr}.cos-ev-row{flex-direction:column;align-items:stretch}.cos-ev-row-a{justify-content:flex-end}}@container (max-width:460px){.cos-ev-grid{grid-template-columns:1fr}.cos-ev-row{flex-direction:column;align-items:stretch}.cos-ev-row-a{justify-content:flex-end}}@media (pointer:coarse){.cos-ev-tab,.cos-ev-pchip,.cos-ev-att-chip,.cos-ev-link-btn,.cos-ev-lb-btn{min-height:36px}.cos-ev-ta{font-size:16px}}`,
      },
    },
  }),
})
