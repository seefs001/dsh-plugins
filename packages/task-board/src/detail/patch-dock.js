import React from 'react'

const h = React.createElement
const PATCH_FILE_RE = /\.(?:patch|diff)$/i
const BOARD_PATCH_PATH_RE = /(?:^|\/)\.dsh\/fs\/board\/patches\/[^/]+\.patch$/i
const GITHUB_PR_PATH_RE = /^\/([A-Za-z0-9._-]+)\/([A-Za-z0-9._-]+)\/(pull|issues)\/([1-9]\d{0,9})(?:\/.*)?$/i
const INLINE_CHIP_LIMIT = 3

function safeGithubSegment(raw) {
  const text = typeof raw === 'string' ? raw.trim().toLowerCase() : ''
  if (!text) return ''
  return text.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/^\.+/, '_').slice(0, 120)
}

export function isPatchFilePath(rawPath) {
  if (typeof rawPath !== 'string') return false
  return PATCH_FILE_RE.test(rawPath.trim())
}

export function isBoardPatchSnapshotPath(rawPath) {
  if (typeof rawPath !== 'string') return false
  const norm = rawPath.trim().replaceAll('\\', '/')
  return BOARD_PATCH_PATH_RE.test(norm)
}

export function parseGithubPrDiffTarget(rawUrl, subtype) {
  if (typeof rawUrl !== 'string') return null
  const trimmed = rawUrl.trim()
  if (!trimmed) return null
  let parsed
  try {
    parsed = new URL(trimmed)
  } catch {
    return null
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
  const match = GITHUB_PR_PATH_RE.exec(parsed.pathname)
  if (!match) return null
  const [, rawOwner, rawRepo, rawSeg, rawNum] = match
  if (rawOwner === '.' || rawOwner === '..' || rawRepo === '.' || rawRepo === '..') return null
  const kind = subtype === 'pr' || subtype === 'issue'
    ? subtype
    : (rawSeg.toLowerCase() === 'pull' ? 'pr' : 'issue')
  if (kind !== 'pr') return null
  const rawHost = parsed.port ? `${parsed.hostname}:${parsed.port}` : parsed.hostname
  const host = safeGithubSegment(rawHost)
  const owner = safeGithubSegment(rawOwner)
  const repo = safeGithubSegment(rawRepo)
  const number = Number.parseInt(rawNum, 10)
  if (!host || !owner || !repo || !Number.isSafeInteger(number) || number <= 0) return null
  const base = `~/.dsh/ro/github/${host}/${owner}/${repo}/prs/${number}`
  return {
    host,
    owner,
    repo,
    number,
    detailPath: `${base}/detail.md`,
    diffPath: `${base}/diff.patch`,
    shortLabel: `${rawOwner}/${rawRepo}#${number}`,
  }
}

function getPatchBridge() {
  if (typeof window === 'undefined') return null
  const candidate = window.__DSH_PATCH_PREVIEW__
  if (!candidate || typeof candidate !== 'object') return null
  return candidate
}

export function usePatchPreviewBridge() {
  const [, setTick] = React.useState(0)
  const bridge = getPatchBridge()
  const subscribe = typeof bridge?.subscribe === 'function' ? bridge.subscribe : null

  React.useEffect(() => {
    if (!subscribe) return undefined
    return subscribe(() => setTick(n => n + 1))
  }, [subscribe])

  return {
    bridge,
    ready: Boolean(bridge?.isReady?.()),
  }
}

function patchBaseName(rawPath) {
  const norm = String(rawPath || '').replaceAll('\\', '/')
  const idx = norm.lastIndexOf('/')
  return idx >= 0 ? norm.slice(idx + 1) : norm
}

function joinWorkspacePath(baseDir, relPath) {
  const cleanRel = String(relPath || '').replaceAll('\\', '/').replace(/^\.?\//, '')
  if (!cleanRel) return ''
  if (cleanRel.startsWith('/') || /^[A-Za-z]:\//.test(cleanRel)) return cleanRel
  const cleanBase = String(baseDir || '').replaceAll('\\', '/').replace(/\/+$/, '')
  if (!cleanBase) return cleanRel
  return `${cleanBase}/${cleanRel}`
}

function buildPatchSummaryText(summary, tf) {
  if (!summary || !summary.fileCount) return ''
  return tf('patchSummaryMeta', {
    files: summary.fileCount,
    add: summary.additions || 0,
    del: summary.deletions || 0,
  })
}

export function PatchDockPane({
  target,
  task,
  identifier,
  projectCwd = '',
  sessionId = '',
  fetchTaskDiff,
  fetchFilePreview,
  snapshotTaskPatch,
  snapBusy = false,
  retrySnapshotLink,
  copyToClipboard,
  patchCoverageText,
  onOpenInSidebar,
  canOpenInSidebar = false,
  onSwitchToChat = null,
  hasChatSplit = false,
  onClose,
  showToast,
  t,
  tf,
  resolveAbsPath,
  Button,
  CodeBlock,
  Tag,
  Tooltip,
  IconBranchOutlineRegular,
  IconCloseOutlineRegular,
  IconCompareSplitOutlineRegular,
  IconEyeOutlineRegular,
  IconNewChatOutlineRegular,
  IconPlusOutlineRegular,
  IconRefreshOutlineRegular,
  IconRightUpOutlineRegular,
  IconWarningTriangleOutlineRegular,
}) {
  const { bridge } = usePatchPreviewBridge()
  const targetKind = target?.kind || 'live'
  const targetKey = `${task?.id || ''}|${targetKind}|${target?.path || ''}|${target?.diffPath || ''}|${target?.url || ''}|${target?.base || ''}`

  const [liveMode, setLiveMode] = React.useState(() => target?.mode || 'auto')
  const [reloadSeq, setReloadSeq] = React.useState(0)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState('')
  const [errorCode, setErrorCode] = React.useState('')
  const [data, setData] = React.useState(null)
  const forceRefreshRef = React.useRef(false)
  const prevTargetKeyRef = React.useRef(targetKey)

  React.useEffect(() => {
    if (prevTargetKeyRef.current !== targetKey) {
      prevTargetKeyRef.current = targetKey
      setLiveMode(target?.mode || 'auto')
    }
  }, [targetKey, target?.mode])

  React.useEffect(() => {
    if (!target || !task) return undefined
    let active = true
    const explicitRefresh = forceRefreshRef.current
    forceRefreshRef.current = false
    setLoading(true)
    setData(null)
    setError('')
    setErrorCode('')

    const run = async () => {
      if (targetKind === 'live') {
        const diff = await fetchTaskDiff({
          taskId: task.id,
          mode: liveMode,
          base: target.base || '',
          sessionId: sessionId || '',
        })
        if (!active) return
        const subtitleParts = []
        if (diff.mode === 'branch' && diff.baseRef) {
          subtitleParts.push(`${diff.branch || 'HEAD'} vs ${diff.baseRef}`)
          if (diff.commitsAhead > 0) subtitleParts.push(tf('patchCommitsAhead', { n: diff.commitsAhead }))
        } else if (diff.branch) {
          subtitleParts.push(diff.headSha ? `${diff.branch} @ ${diff.headSha}` : diff.branch)
        }
        setData({
          patch: diff.patch || '',
          title: target.title || tf('patchLiveTitle', { id: identifier }),
          subtitle: subtitleParts.join(' · '),
          absPath: '',
          displayPath: '',
          repoRoot: diff.repoRoot || diff.cwd || projectCwd || '',
          truncated: Boolean(diff.truncated),
          coverage: diff.coverage,
          binary: false,
          isGitRepo: Boolean(diff.isGitRepo),
          reason: diff.reason || '',
          summary: diff.summary || null,
          diffMeta: diff,
        })
        setLoading(false)
        return
      }

      if (targetKind === 'github-pr') {
        const preview = await fetchFilePreview({
          path: target.diffPath || '',
          prUrl: target.url || '',
          refresh: explicitRefresh,
        })
        if (!active) return
        const absPath = preview.path || resolveAbsPath?.(target.diffPath || '', '') || ''
        setData({
          patch: preview.binary ? '' : (preview.content || ''),
          title: target.title || preview.githubPr?.shortLabel || preview.name || t('patchPrDiffTitle'),
          subtitle: target.subtitle || (preview.githubPr ? `PR #${preview.githubPr.number}` : ''),
          absPath,
          displayPath: preview.displayPath || target.diffPath || '',
          repoRoot: projectCwd || '',
          truncated: Boolean(preview.truncated),
          binary: Boolean(preview.binary),
          isGitRepo: true,
          reason: '',
          summary: bridge?.summarizePatch ? bridge.summarizePatch(preview.content || '') : null,
          diffMeta: null,
        })
        setLoading(false)
        return
      }

      const preview = await fetchFilePreview({
        path: target.path || '',
        cwd: target.cwd || projectCwd || '',
      })
      if (!active) return
      const absPath = preview.path || resolveAbsPath?.(target.path || '', target.cwd || projectCwd || '') || ''
      const isSnap = Boolean(target.isSnapshot || isBoardPatchSnapshotPath(target.path || absPath))
      setData({
        patch: preview.binary ? '' : (preview.content || ''),
        title: target.title || preview.name || patchBaseName(target.path || ''),
        subtitle: target.subtitle || (isSnap ? t('patchSnapshotBadge') : ''),
        absPath,
        displayPath: target.path || absPath,
        repoRoot: target.cwd || projectCwd || '',
        truncated: Boolean(preview.truncated),
        coverage: preview.coverage || target.coverage,
        binary: Boolean(preview.binary),
        isGitRepo: true,
        reason: '',
        summary: bridge?.summarizePatch ? bridge.summarizePatch(preview.content || '') : null,
        diffMeta: null,
      })
      setLoading(false)
    }

    void run().catch(err => {
      if (!active) return
      setError(String(err?.message ?? err ?? t('patchLoadFailed')))
      setErrorCode(typeof err?.code === 'string' ? err.code : '')
      setLoading(false)
    })
    return () => { active = false }
  }, [targetKey, targetKind, liveMode, reloadSeq, sessionId, projectCwd, identifier])

  const wrapTip = (label, node) => (Tooltip
    ? h(Tooltip, { label, side: 'bottom', portal: true }, node)
    : node)

  const handleRefresh = () => {
    forceRefreshRef.current = true
    setReloadSeq(n => n + 1)
  }

  const handleSnapshot = ({ openInSidebar = false } = {}) => snapshotTaskPatch({
    mode: data?.diffMeta?.mode || liveMode || 'auto',
    base: target?.base || '',
    openInSidebar,
  })

  const handleOpenInSidebar = () => {
    if (typeof onOpenInSidebar !== 'function') return
    if (targetKind === 'live') {
      void handleSnapshot({ openInSidebar: true })
      return
    }
    const targetAbs = data?.absPath || resolveAbsPath?.(target?.diffPath || target?.path || '', target?.cwd || projectCwd || '')
    if (!targetAbs) return
    onOpenInSidebar(targetAbs, { sessionId })
  }

  const handleOpenChangedFile = React.useCallback((filePath, firstNewLine) => {
    if (typeof onOpenInSidebar !== 'function' || !filePath) return
    const baseDir = data?.repoRoot || projectCwd || ''
    const abs = joinWorkspacePath(baseDir, filePath)
    if (!abs) return
    const line = Number.isInteger(firstNewLine) && firstNewLine > 0 ? firstNewLine : undefined
    onOpenInSidebar(abs, { sessionId, ...(line ? { line } : {}) })
  }, [onOpenInSidebar, data?.repoRoot, projectCwd, sessionId])

  const hasPatchText = Boolean(data?.patch && data.patch.trim())
  const coverage = data?.coverage
  const partial = Boolean(coverage?.partial || data?.truncated)
  const diffMeta = data?.diffMeta || null
  const activeDiffMode = diffMeta?.mode || (liveMode === 'branch' ? 'branch' : 'uncommitted')
  const branchSelectable = Boolean(diffMeta?.baseRef)
  const canOpenFileInSidebar = Boolean(canOpenInSidebar && (data?.repoRoot || projectCwd))
  const canOpenCurrentInSidebar = Boolean(
    canOpenInSidebar && (
      targetKind === 'live'
        ? (hasPatchText && typeof snapshotTaskPatch === 'function')
        : Boolean(data?.absPath || target?.diffPath || target?.path)
    ),
  )

  const headerActions = h('div', { className: 'tbd-patch-acts' },
    targetKind === 'live' && diffMeta?.isGitRepo ? h('div', { className: 'tbd-patch-mode-group', role: 'group', 'aria-label': t('patchModeLabel') },
      h('button', {
        type: 'button',
        className: `tbd-patch-mode-btn${activeDiffMode === 'uncommitted' ? ' is-active' : ''}`,
        disabled: loading,
        onClick: () => setLiveMode('uncommitted'),
      },
      t('patchModeUncommitted'),
      diffMeta.uncommittedCount > 0 ? h('span', { className: 'tbd-patch-mode-cnt' }, diffMeta.uncommittedCount) : null),
      branchSelectable ? h('button', {
        type: 'button',
        className: `tbd-patch-mode-btn${activeDiffMode === 'branch' ? ' is-active' : ''}`,
        disabled: loading,
        title: diffMeta.baseRef,
        onClick: () => setLiveMode('branch'),
      },
      t('patchModeBranch'),
      diffMeta.commitsAhead > 0 ? h('span', { className: 'tbd-patch-mode-cnt' }, `+${diffMeta.commitsAhead}`) : null) : null) : null,
    targetKind === 'live' && typeof snapshotTaskPatch === 'function' ? wrapTip(t(partial ? 'patchSavePartial' : 'patchSnapshotTip'), h(Button, {
      size: 'sm',
      variant: 'outline',
      disabled: loading || snapBusy || !hasPatchText,
      icon: IconPlusOutlineRegular ? h(IconPlusOutlineRegular, { size: 12 }) : null,
      onClick: () => void handleSnapshot({ openInSidebar: false }),
    }, snapBusy ? t('patchSnapshotting') : t(partial ? 'patchSavePartial' : 'patchSnapshotBtn'))) : null,
    canOpenCurrentInSidebar ? wrapTip(
      targetKind === 'live' ? t('patchOpenSidebarLiveTip') : t('patchOpenSidebarTip'),
      h('button', {
        type: 'button',
        className: 'tbd-patch-ico-btn',
        disabled: loading || snapBusy,
        'aria-label': targetKind === 'live' ? t('patchOpenSidebarLiveTip') : t('patchOpenSidebarTip'),
        onClick: handleOpenInSidebar,
      }, h(IconEyeOutlineRegular || IconRightUpOutlineRegular, { size: 13 })),
    ) : null,
    targetKind === 'github-pr' && target?.url ? wrapTip(t('patchOpenPrExternal'), h('button', {
      type: 'button',
      className: 'tbd-patch-ico-btn',
      'aria-label': t('patchOpenPrExternal'),
      onClick: () => {
        if (typeof window !== 'undefined' && typeof window.open === 'function') {
          window.open(target.url, '_blank', 'noopener,noreferrer')
        }
      },
    }, h(IconRightUpOutlineRegular, { size: 13 }))) : null,
    wrapTip(t('patchRefresh'), h('button', {
      type: 'button',
      className: 'tbd-patch-ico-btn',
      disabled: loading,
      'aria-label': t('patchRefresh'),
      onClick: handleRefresh,
    }, h(IconRefreshOutlineRegular, { size: 13 }))),
    hasChatSplit && typeof onSwitchToChat === 'function' ? wrapTip(t('patchBackToChat'), h('button', {
      type: 'button',
      className: 'tbd-patch-ico-btn',
      'aria-label': t('patchBackToChat'),
      onClick: onSwitchToChat,
    }, h(IconNewChatOutlineRegular, { size: 13 }))) : null,
    typeof onClose === 'function' ? wrapTip(t('close'), h('button', {
      type: 'button',
      className: 'tbd-patch-ico-btn',
      'aria-label': t('close'),
      onClick: onClose,
    }, h(IconCloseOutlineRegular, { size: 13 }))) : null)

  const emptyMessage = (() => {
    if (targetKind === 'live') {
      if (data && !data.isGitRepo) {
        return data.reason === 'no_workspace' ? t('patchNoWorkspace') : t('patchNotGitRepo')
      }
      if (partial) return t('patchNoPreview')
      if (activeDiffMode === 'branch') {
        return diffMeta?.baseRef
          ? tf('patchNoBranchDiff', { base: diffMeta.baseRef })
          : t('patchNoBranchBase')
      }
      return t('patchNoUncommittedDiff')
    }
    if (data?.binary) return t('previewBinary')
    return t('patchEmptyFile')
  })()

  const HeaderIcon = targetKind === 'github-pr'
    ? (IconBranchOutlineRegular || IconCompareSplitOutlineRegular)
    : IconCompareSplitOutlineRegular

  const unlinked = target?.unlinked && !task?.links?.some(link => link.kind === 'file' && link.ref === target.path)
  const recovery = unlinked ? h('div', { className: 'tbd-patch-trunc-bar', role: 'status' },
    h('div', null, t('patchNotLinked'), ' · ', target.path),
    (task.links ? task.links.length >= 24 : target.linkError === 'max_links') ? h('div', null, t('patchLinkLimit')) : null,
    h('div', { className: 'tbd-patch-acts' },
      h(Button, {
        size: 'sm', variant: 'outline',
        onClick: async () => {
          const copied = await copyToClipboard(target.path)
          showToast?.(t(copied ? 'linkCopiedPath' : 'opFailed'), copied ? 'ok' : 'error')
        },
      }, t('previewCopyPath')),
      h(Button, {
        size: 'sm', variant: 'outline', disabled: snapBusy,
        onClick: () => void retrySnapshotLink(target),
      }, t('patchRetryLink')))) : null

  if (loading && !data) {
    return h('div', { className: 'tbd-patch-pane' },
      h('div', { className: 'tbd-patch-fb-head' },
        h('div', { className: 'tbd-patch-fb-meta' },
          HeaderIcon ? h(HeaderIcon, { size: 13 }) : null,
          h('span', { className: 'tbd-patch-fb-title', title: target?.title || t('patchTabTitle') }, target?.title || t('patchTabTitle'))),
        headerActions),
      recovery,
      h('div', { className: 'tbd-patch-status', role: 'status' }, t('patchLoading')))
  }

  if (!loading && error) {
    return h('div', { className: 'tbd-patch-pane' },
      h('div', { className: 'tbd-patch-fb-head' },
        h('div', { className: 'tbd-patch-fb-meta' },
          HeaderIcon ? h(HeaderIcon, { size: 13 }) : null,
          h('span', { className: 'tbd-patch-fb-title', title: target?.title || t('patchTabTitle') }, target?.title || t('patchTabTitle'))),
        headerActions),
      recovery,
      h('div', { className: 'tbd-patch-status' },
        h('div', { className: 'tbd-patch-err-box', role: 'alert' },
          IconWarningTriangleOutlineRegular ? h(IconWarningTriangleOutlineRegular, { size: 15 }) : null,
          h('div', { className: 'tbd-patch-err-copy' },
            h('strong', null, errorCode === 'pr_diff_not_materialized' ? t('patchPrNotMaterializedTitle') : t('patchLoadFailed')),
            h('span', null, error))),
        h('div', { className: 'tbd-patch-err-acts' },
          h(Button, { size: 'sm', variant: 'outline', onClick: handleRefresh }, t('retry')),
          targetKind === 'github-pr' && target?.url
            ? h(Button, {
              size: 'sm',
              variant: 'outline',
              icon: IconRightUpOutlineRegular ? h(IconRightUpOutlineRegular, { size: 12 }) : null,
              onClick: () => {
                if (typeof window !== 'undefined' && typeof window.open === 'function') {
                  window.open(target.url, '_blank', 'noopener,noreferrer')
                }
              },
            }, t('patchOpenPrExternal'))
            : null)))
  }

  const partialArchive = targetKind === 'file' && coverage?.partial
  const fullSourceHint = targetKind === 'live' || partialArchive
    ? [t('patchWorkspaceSource'), targetKind === 'live' && data?.repoRoot].filter(Boolean).join(' ')
    : tf('patchFileSource', { path: data?.displayPath })
  const onOpenFullSource = targetKind === 'github-pr' && target?.url
    ? () => window.open(target.url, '_blank', 'noopener,noreferrer')
    : targetKind === 'file' && !partialArchive && canOpenCurrentInSidebar ? handleOpenInSidebar : null

  const renderCoverage = () => {
    if (!partial) return null
    const label = coverage?.partial
      ? [t(partialArchive ? 'patchPartialSnapshot' : 'patchPartialPreview'), patchCoverageText(coverage)]
      : []
    if (data?.truncated && (!coverage?.partial || partialArchive)) label.push(t('patchTruncatedHint'))
    const missing = coverage?.missing || []
    const reasonLabel = reason => {
      switch (reason) {
        case 'size_limit': return t('patchMissing_size_limit')
        case 'file_limit': return t('patchMissing_file_limit')
        case 'not_text': return t('patchMissing_not_text')
        default: return t('patchMissing_unavailable')
      }
    }
    if (missing.length) label.push(...new Set(missing.map(item => reasonLabel(item.reason))))
    return h('div', { className: 'tbd-patch-trunc-bar', role: 'status' },
      missing.length ? h('details', null,
        h('summary', null, label.join(' · ')),
        h('ul', null, missing.map(({ path, reason }, index) =>
          h('li', { key: index }, h('code', null, path), ' · ', reasonLabel(reason))))) : label.join(' · '),
      !bridge?.PatchViewer || !hasPatchText ? h('div', null, fullSourceHint) : null)
  }

  const PatchViewer = bridge?.PatchViewer || null
  if (PatchViewer) {
    return h('div', { className: 'tbd-patch-pane is-viewer' },
      renderCoverage(),
      recovery,
      h(PatchViewer, {
        patch: data?.patch || '',
        title: data?.title || target?.title || '',
        subtitle: data?.subtitle || '',
        embedded: true,
        eof: !partial,
        onOpenFullSource: partial ? onOpenFullSource : null,
        fullSourceHint: partial ? fullSourceHint : '',
        emptyMessage,
        headerActions,
        onOpenFile: canOpenFileInSidebar ? handleOpenChangedFile : null,
        className: 'tbd-patch-viewer',
      }))
  }

  const summaryText = buildPatchSummaryText(data?.summary, tf)
  return h('div', { className: 'tbd-patch-pane is-fallback' },
    renderCoverage(),
    recovery,
    h('div', { className: 'tbd-patch-fb-head' },
      h('div', { className: 'tbd-patch-fb-meta' },
        HeaderIcon ? h(HeaderIcon, { size: 13 }) : null,
        h('span', { className: 'tbd-patch-fb-title', title: data?.title || '' }, data?.title || target?.title || t('patchTabTitle')),
        data?.subtitle && Tag ? h(Tag, { tone: 'neutral' }, data.subtitle) : null,
        summaryText ? h('span', { className: 'tbd-patch-fb-stat' }, summaryText) : null),
      headerActions),
    h('div', { className: 'tbd-patch-fb-body' },
      !hasPatchText
        ? h('div', { className: 'tbd-patch-status' }, emptyMessage)
        : CodeBlock
          ? h(CodeBlock, {
            code: data.patch,
            lang: 'diff',
            diff: true,
            lineNumbers: true,
            copyLabel: t(partial ? 'patchPartialCopy' : 'mdCopyCode'),
            copiedLabel: t('mdCopiedCode'),
            className: 'tbd-patch-code',
          })
          : h('pre', { className: 'tbd-patch-pre' }, data.patch)))
}

export function TaskPatchStrip({
  task,
  identifier,
  projectCwd = '',
  activePatchTarget = null,
  snapBusy = false,
  onOpenPatch,
  onQuickSnapshot,
  t,
  tf,
  IconBranchOutlineRegular,
  IconCompareSplitOutlineRegular,
  IconPlusOutlineRegular,
}) {
  const [expanded, setExpanded] = React.useState(false)

  React.useEffect(() => {
    setExpanded(false)
  }, [task?.id])

  const links = Array.isArray(task?.links) ? task.links : []
  const snapshotLinks = []
  const otherPatchLinks = []
  const prDiffItems = []

  for (const link of links) {
    if (!link || !link.ref) continue
    if (link.kind === 'file') {
      if (isBoardPatchSnapshotPath(link.ref)) snapshotLinks.push(link)
      else if (isPatchFilePath(link.ref)) otherPatchLinks.push(link)
    } else if (link.kind === 'github') {
      const info = parseGithubPrDiffTarget(link.ref, link.subtype)
      if (info) prDiffItems.push({ link, info })
    }
  }

  snapshotLinks.sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0))
  const patchFileLinks = [...snapshotLinks, ...otherPatchLinks]
  const hasWorkspace = Boolean(projectCwd || (Array.isArray(task?.sessionIds) && task.sessionIds.length > 0))

  if (!hasWorkspace && patchFileLinks.length === 0 && prDiffItems.length === 0) return null

  const visiblePatchFiles = expanded ? patchFileLinks : patchFileLinks.slice(0, INLINE_CHIP_LIMIT)
  const hiddenPatchCount = Math.max(0, patchFileLinks.length - visiblePatchFiles.length)

  return h('div', { className: 'tbd-patch-strip', role: 'region', 'aria-label': t('patchStripLabel') },
    hasWorkspace ? h('button', {
      type: 'button',
      className: `tbd-patch-chip is-live${activePatchTarget?.kind === 'live' ? ' is-active' : ''}`,
      onClick: () => onOpenPatch?.({
        kind: 'live',
        mode: 'auto',
        title: tf('patchLiveTitle', { id: identifier }),
      }),
    },
    IconCompareSplitOutlineRegular ? h(IconCompareSplitOutlineRegular, { size: 12 }) : null,
    h('span', null, t('patchLiveChip'))) : null,
    hasWorkspace && typeof onQuickSnapshot === 'function' ? h('button', {
      type: 'button',
      className: 'tbd-patch-chip is-action',
      disabled: snapBusy,
      onClick: () => onQuickSnapshot(),
    },
    IconPlusOutlineRegular ? h(IconPlusOutlineRegular, { size: 12 }) : null,
    h('span', null, snapBusy ? t('patchSnapshotting') : t('patchSnapshotChip'))) : null,
    prDiffItems.map(({ link, info }) => {
      const active = activePatchTarget?.kind === 'github-pr' && activePatchTarget?.diffPath === info.diffPath
      return h('button', {
        key: `pr-${link.id}`,
        type: 'button',
        className: `tbd-patch-chip is-pr${active ? ' is-active' : ''}`,
        title: `${info.shortLabel} (${info.diffPath})`,
        onClick: () => onOpenPatch?.({
          kind: 'github-pr',
          url: link.ref,
          diffPath: info.diffPath,
          title: `${info.shortLabel} diff`,
          subtitle: `PR #${info.number}`,
        }),
      },
      IconBranchOutlineRegular ? h(IconBranchOutlineRegular, { size: 12 }) : null,
      h('span', { className: 'tbd-patch-chip-txt' }, tf('patchPrChip', { n: info.number })))
    }),
    visiblePatchFiles.map(link => {
      const isSnap = isBoardPatchSnapshotPath(link.ref)
      const active = activePatchTarget?.kind === 'file' && activePatchTarget?.path === link.ref
      const label = patchBaseName(link.ref) || link.title || link.ref
      return h('button', {
        key: `file-${link.id}`,
        type: 'button',
        className: `tbd-patch-chip${isSnap ? ' is-snap' : ''}${active ? ' is-active' : ''}`,
        title: link.title ? `${link.title} (${link.ref})` : link.ref,
        onClick: () => onOpenPatch?.({
          kind: 'file',
          path: link.ref,
          cwd: link.cwd || projectCwd || '',
          title: link.title || label,
          isSnapshot: isSnap,
        }),
      },
      IconCompareSplitOutlineRegular ? h(IconCompareSplitOutlineRegular, { size: 12 }) : null,
      h('span', { className: 'tbd-patch-chip-txt', title: label }, label))
    }),
    hiddenPatchCount > 0 ? h('button', {
      type: 'button',
      className: 'tbd-patch-chip is-more',
      onClick: () => setExpanded(true),
    }, `+${hiddenPatchCount}`) : null,
    expanded && patchFileLinks.length > INLINE_CHIP_LIMIT ? h('button', {
      type: 'button',
      className: 'tbd-patch-chip is-more',
      onClick: () => setExpanded(false),
    }, t('patchShowLess')) : null)
}
