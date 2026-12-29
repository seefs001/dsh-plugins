import {
  Button,
  CodeBlock,
  DetailDocument,
  FileTypeIcon,
  IconChevronLeftOutlineRegular,
  IconCopyOutlineRegular,
  IconEyeOutlineRegular,
  IconLinkOutlineRegular,
  IconPlusOutlineRegular,
  IconRefreshOutlineRegular,
  IconRightUpOutlineRegular,
  IconSearchOutlineRegular,
  IconTrashOutlineRegular,
  ImageLightbox,
  Input,
  JsonTree,
  MarkdownText,
  Modal,
  PathLabel,
  SegmentedControl,
  SegmentedTabs,
  Tag,
  languageForPath,
  useDetailDocumentLabels,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { React, ReactDOM, copyToClipboard, h, markdownLabels } from './client.constants.js'
import {
  ARTIFACT_ID_RE,
  IconCheck,
  IconExpand,
  ResourceIcon,
  formatBytes,
  isComposingEvent,
  resolveImageSrc,
  resolveResourceAbsPath,
  specPathImages,
} from './client.helpers.js'

export function registerBoardOverlays(tb) {
  const { store, t, tf, displayProjectName, wrapTip } = tb

  function FilePreviewModal({ target, sessionId, onPreviewImage, onClose, showToast }) {
    const [loading, setLoading] = React.useState(true)
    const [error, setError] = React.useState('')
    const [preview, setPreview] = React.useState(null)
    const [viewMode, setViewMode] = React.useState('rendered')
    const [reloadSeq, setReloadSeq] = React.useState(0)

    React.useEffect(() => {
      let active = true
      setLoading(true)
      setError('')
      setPreview(null)
      setViewMode('rendered')
      void tb.fetchFilePreview({ path: target.path, cwd: target.cwd || '' }).then(
        data => {
          if (!active) return
          setPreview(data)
          setLoading(false)
        },
        err => {
          if (!active) return
          setError(tb.formatOpError ? tb.formatOpError(err) : String(err?.message ?? err))
          setLoading(false)
        },
      )
      return () => { active = false }
    }, [target.path, target.cwd, reloadSeq])

    const previewCaps = store?.getSnapshot?.()?.capabilities || {}
    const fallbackCwd = target.cwd || previewCaps.boardRoot || ''
    const displayPath = preview?.path || resolveResourceAbsPath(target.path, fallbackCwd, previewCaps.homeDir || '') || target.path
    const isJsonFile = Boolean(preview && !preview.binary && /\.json$/i.test(displayPath))
    const parsedJson = React.useMemo(() => {
      if (!isJsonFile || !preview?.content) return null
      try {
        const val = JSON.parse(preview.content)
        return val && typeof val === 'object' ? val : { value: val }
      } catch { return null }
    }, [isJsonFile, preview?.content])
    const isDiffFile = Boolean(preview && !preview.binary && /\.(?:diff|patch)$/i.test(displayPath))
    const canRenderMd = Boolean(preview && !preview.binary && preview.isMarkdown && (DetailDocument || MarkdownText))
    const canRenderJson = Boolean(parsedJson && JsonTree)
    const codeLang = typeof languageForPath === 'function' ? languageForPath(displayPath) : undefined
    const codeToolbarLabels = React.useMemo(() => ({
      codeLabel: t('mdCodeLabel'),
      wrapLabel: t('mdWrap'),
      unwrapLabel: t('mdUnwrap'),
    }), [])
    const useDetailLabels = typeof useDetailDocumentLabels === 'function' ? useDetailDocumentLabels : () => null
    const detailDocLabels = useDetailLabels({
      title: target.title || preview?.name || t('previewTitle'),
      loading: t('previewLoading'),
      retry: t('retry'),
      copy: t('mdCopyCode'),
      copied: t('mdCopiedCode'),
      codeBlock: t('mdCodeLabel'),
      wrap: t('mdWrap'),
      unwrap: t('mdUnwrap'),
      footnotes: t('mdFootnotes'),
    })
    const jsonTreeLabels = React.useMemo(() => ({
      copyValue: t('jsonCopyValue'),
      copyJson: t('jsonCopyJson'),
      copyPath: t('jsonCopyPath'),
      copyPrettyJson: t('jsonCopyPretty'),
      copyCompactJson: t('jsonCopyCompact'),
      copied: t('jsonCopied'),
      copyFailed: t('jsonCopyFailed'),
      collapseNode: t('jsonCollapse'),
      expandNode: t('jsonExpand'),
      copyButtonTitle: action => action,
    }), [])

    const copyPath = async () => {
      if (await copyToClipboard(displayPath)) showToast(t('linkCopiedPath'))
      else showToast(t('opFailed'), 'error')
    }

    const isImage = Boolean(preview?.isImage && preview?.rawUrl)
    const isSvgWithSource = Boolean(isImage && preview.ext === '.svg' && preview.content)
    const nativeAvailable = Boolean(typeof tb.openNativeDocumentPreview === 'function' && tb.canNativeDocumentPreview?.())
    const openInNativeSidebar = () => {
      const ok = tb.openNativeDocumentPreview?.(displayPath, { sessionId, cwd: fallbackCwd })
      if (ok) {
        showToast(t('previewNativeOpened'))
        onClose()
      } else {
        showToast(t('previewNativeUnavailable'), 'error')
      }
    }

    const modeOptions = canRenderMd
      ? [{ value: 'rendered', label: t('previewRendered') }, { value: 'raw', label: t('previewCode') }]
      : isSvgWithSource
        ? [{ value: 'rendered', label: t('previewRendered') }, { value: 'raw', label: t('previewRaw') }]
        : canRenderJson
          ? [{ value: 'rendered', label: t('previewJsonTree') }, { value: 'raw', label: t('previewCode') }]
          : null

    const patchBridge = typeof window !== 'undefined' ? window.__DSH_PATCH_PREVIEW__ : null
    const renderCodeSurface = () => {
      if (isDiffFile && patchBridge?.PatchViewer) {
        return h(patchBridge.PatchViewer, {
          patch: preview.content,
          title: target.title || preview?.name || '',
          embedded: false,
          eof: !preview.truncated && !preview.coverage?.partial,
          onOpenFullSource: nativeAvailable && !preview.coverage?.partial ? openInNativeSidebar : null,
          fullSourceHint: preview.coverage?.partial
            ? t('patchWorkspaceSource')
            : tf('patchFileSource', { path: displayPath }),
        })
      }
      return CodeBlock
        ? h(CodeBlock, {
          code: preview.content,
          lang: isDiffFile ? 'diff' : codeLang,
          diff: isDiffFile || undefined,
          lineNumbers: true,
          copyLabel: isDiffFile && (preview.truncated || preview.coverage?.partial) ? t('patchPartialCopy') : t('mdCopyCode'),
          copiedLabel: t('mdCopiedCode'),
          toolbarLabels: codeToolbarLabels,
          className: 'tbp-preview-code',
        })
        : h('pre', { className: 'tbp-preview-pre' }, preview.content)
    }

    return h(Modal, {
      open: true,
      onClose,
      title: target.title || preview?.name || t('previewTitle'),
      closeLabel: t('close'),
      className: 'tbp-modal tbp-modal-xl',
      contentClassName: 'tbp-modal-content',
      footer: h(React.Fragment, null,
        isImage && onPreviewImage ? h(Button, {
          size: 'sm',
          variant: 'outline',
          icon: h(IconExpand, { size: 13 }),
          onClick: () => onPreviewImage({ src: preview.rawUrl, alt: preview.name || target.title || '' }),
        }, t('previewZoomImage')) : null,
        h(Button, { size: 'sm', variant: 'outline', icon: h(IconCopyOutlineRegular, { size: 13 }), onClick: () => void copyPath() }, t('previewCopyPath')),
        nativeAvailable ? h(Button, {
          size: 'sm',
          variant: 'outline',
          icon: h(IconEyeOutlineRegular || IconRightUpOutlineRegular, { size: 13 }),
          onClick: openInNativeSidebar,
        }, t('previewOpenNative')) : null,
        h(Button, { size: 'sm', variant: 'primary', onClick: onClose }, t('close'))),
    }, h('div', { className: 'tbp-preview-wrap' },
      h('div', { className: 'tbp-preview-meta' },
        FileTypeIcon ? h(FileTypeIcon, { path: displayPath, size: 16 }) : null,
        PathLabel
          ? h(PathLabel, { path: displayPath, className: 'tbp-preview-path' })
          : h('span', { className: 'tbp-preview-path', title: displayPath }, displayPath),
        preview?.size !== undefined ? h(Tag, { tone: 'neutral' }, formatBytes(preview.size)) : null,
        modeOptions && SegmentedControl
          ? h(SegmentedControl, {
            id: 'tbp-pv-mode',
            label: t('previewTitle'),
            value: viewMode,
            options: modeOptions,
            onChange: setViewMode,
          })
          : modeOptions && SegmentedTabs
            ? h(SegmentedTabs, {
              size: 'sm',
              label: t('previewTitle'),
              value: viewMode,
              items: modeOptions.map(opt => ({ id: `tbp-pv-${opt.value}`, panelId: 'tbp-pv-body', value: opt.value, label: opt.label })),
              onChange: setViewMode,
            })
            : null),
      loading ? h('div', { className: 'tbp-preview-empty', role: 'status' }, t('previewLoading')) : null,
      !loading && error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, `${t('previewFailed')}: ${error}`) : null,
      !loading && !error && isDiffFile && preview?.coverage?.partial ? h('div', { className: 'tbp-banner', 'data-tone': 'warn' },
        t('patchPartialSnapshot'), ' · ', tb.patchCoverageText(preview.coverage)) : null,
      !loading && !error && preview?.truncated && !isImage ? h('div', { className: 'tbp-banner', 'data-tone': 'warn' },
        tf('previewTruncated', { size: formatBytes(preview.size) })) : null,
      !loading && !error && preview?.binary && !isImage ? h('div', { className: 'tbp-preview-empty tbp-preview-bin' },
        h('p', null, t('previewBinary')),
        nativeAvailable ? h(Button, {
          size: 'sm',
          variant: 'primary',
          icon: h(IconEyeOutlineRegular || IconRightUpOutlineRegular, { size: 13 }),
          onClick: openInNativeSidebar,
        }, t('previewOpenNative')) : null) : null,
      !loading && !error && preview && (!preview.binary || isImage) ? h('div', { id: 'tbp-pv-body', className: 'tbp-preview-body' },
        isImage && (viewMode !== 'raw' || !isSvgWithSource)
          ? h('div', { className: 'tbp-preview-img-wrap' },
            h('img', {
              src: preview.rawUrl,
              alt: preview.name || target.title || '',
              className: 'tbp-preview-img',
              onClick: () => onPreviewImage?.({ src: preview.rawUrl, alt: preview.name || target.title || '' }),
            }))
          : canRenderMd && viewMode === 'rendered'
            ? (DetailDocument && detailDocLabels && !String(preview.content || '').includes('/task-board/')
              ? h('div', { className: 'tbp-preview-md' }, h(DetailDocument, {
                state: { status: 'found', markdown: preview.content },
                labels: detailDocLabels,
                onRetry: () => setReloadSeq(n => n + 1),
              }))
              : h('div', { className: 'tbp-preview-md' }, h(MarkdownText, { text: preview.content, variant: 'compact', labels: markdownLabels(t), pathImages: specPathImages })))
            : canRenderJson && viewMode === 'rendered'
              ? h('div', { className: 'tbp-preview-json' }, h(JsonTree, {
                data: parsedJson,
                label: target.title || preview?.name || t('previewTitle'),
                expandTopLevel: true,
                copyable: true,
                labels: jsonTreeLabels,
              }))
              : renderCodeSurface()) : null))
  }

  function ResourcePickerModal({ task, project, mode = 'link', initialTab = 'artifact', allowImages = true, onLink, onPick, onClose, showToast }) {
    const isPickMode = mode === 'pick'
    const normalizedInitTab = initialTab === 'image' && !allowImages ? 'file' : (initialTab || 'artifact')
    const [tab, setTab] = React.useState(normalizedInitTab)
    const [query, setQuery] = React.useState('')
    const [manualPath, setManualPath] = React.useState('')
    const [manualTitle, setManualTitle] = React.useState('')
    const [artifactState, setArtifactState] = React.useState({ loading: true, available: true, items: [] })
    const [wsState, setWsState] = React.useState({ loading: true, error: '', cwd: project?.cwd || '', files: [], images: [] })
    const [linkingKey, setLinkingKey] = React.useState('')

    const linkedKeys = React.useMemo(() => {
      const set = new Set()
      if (isPickMode) return set
      for (const item of Array.isArray(task?.links) ? task.links : []) {
        set.add(`${item.kind}:${item.ref}`)
      }
      return set
    }, [task?.links, isPickMode])

    const loadAll = React.useCallback(() => {
      setArtifactState(prev => ({ ...prev, loading: true }))
      setWsState(prev => ({ ...prev, loading: true, error: '' }))
      void tb.fetchArtifactList().then(res => {
        setArtifactState({ loading: false, available: res.available, items: res.items })
      })
      void tb.fetchWorkspaceResources({ projectId: task?.projectId, cwd: project?.cwd || '' }).then(
        res => setWsState({ loading: false, error: '', cwd: res.cwd || project?.cwd || '', files: res.files, images: res.images }),
        err => setWsState(prev => ({ ...prev, loading: false, error: String(err?.message ?? err) })),
      )
    }, [task?.projectId, project?.cwd])

    React.useEffect(() => {
      loadAll()
    }, [loadAll])

    const q = query.trim().toLowerCase()
    const filteredArtifacts = React.useMemo(() => artifactState.items.filter(item => !q
      || item.title.toLowerCase().includes(q)
      || item.id.toLowerCase().includes(q)), [artifactState.items, q])
    const filteredFiles = React.useMemo(() => wsState.files.filter(f => !q
      || f.title.toLowerCase().includes(q)
      || f.ref.toLowerCase().includes(q)), [wsState.files, q])
    const filteredImages = React.useMemo(() => wsState.images.filter(img => !q
      || img.title.toLowerCase().includes(q)
      || img.ref.toLowerCase().includes(q)), [wsState.images, q])

    const submitChoice = async payload => {
      if (isPickMode) {
        onPick?.(payload)
        onClose?.()
        return
      }
      const linkPayload = payload.kind === 'image'
        ? { kind: 'file', ref: payload.ref, title: payload.title, ...(payload.cwd ? { cwd: payload.cwd } : {}) }
        : payload
      const key = `${linkPayload.kind}:${linkPayload.ref}`
      if (linkingKey) return
      setLinkingKey(key)
      try {
        const ok = await onLink?.(linkPayload)
        if (ok) showToast(t('linkAdded'))
        return ok
      } finally {
        setLinkingKey('')
      }
    }

    const submitManual = async e => {
      e?.preventDefault?.()
      const raw = manualPath.trim()
      if (!raw || linkingKey) return
      if (tab === 'artifact') {
        if (!ARTIFACT_ID_RE.test(raw)) {
          showToast(t('linkArtifactInvalid'), 'error')
          return
        }
        const title = artifactState.items.find(item => item.id === raw)?.title
        const ok = await submitChoice({ kind: 'artifact', ref: raw, ...(title ? { title } : {}) })
        if (ok) setManualPath('')
        return
      }
      if (tab === 'github') {
        const shortMatch = /^([A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+)#(\d+)$/.exec(raw)
        const ref = shortMatch ? `https://github.com/${shortMatch[1]}/issues/${shortMatch[2]}` : raw
        if (!/^https?:\/\/\S/i.test(ref)) {
          showToast(t('linkGithubInvalid'), 'error')
          return
        }
        const subtype = /\/pull\/\d+/i.test(ref) ? 'pr' : (/\/issues\/\d+/i.test(ref) ? 'issue' : undefined)
        const cleanTitle = manualTitle.trim()
        const ok = await onLink?.({
          kind: 'github',
          ref,
          ...(subtype ? { subtype } : {}),
          ...(cleanTitle ? { title: cleanTitle } : {}),
        })
        if (ok) {
          setManualPath('')
          setManualTitle('')
          showToast(t('linkAdded'))
        }
        return
      }
      const resolvedCwd = wsState.cwd || project?.cwd || undefined
      if (isPickMode) {
        const kind = tab === 'image' ? 'image' : 'file'
        const title = raw.split(/[\\/]/).pop() || raw
        onPick?.({
          kind,
          ref: raw,
          title,
          ...(resolvedCwd ? { cwd: resolvedCwd } : {}),
          ...(kind === 'image' ? { rawUrl: resolveImageSrc(raw, resolvedCwd || '') } : {}),
        })
        onClose?.()
        return
      }
      const ok = await onLink?.({
        kind: 'file',
        ref: raw,
        cwd: resolvedCwd,
      })
      if (ok) {
        setManualPath('')
        showToast(t('linkAdded'))
      }
    }

    const renderRow = ({ key, kind, title, subtitle, thumbUrl, payload }) => {
      const checkKind = !isPickMode && kind === 'image' ? 'file' : kind
      const linked = !isPickMode && linkedKeys.has(`${checkKind}:${payload.ref}`)
      const isBusy = linkingKey === `${checkKind}:${payload.ref}`
      return h('button', {
        key,
        type: 'button',
        className: `tbp-res-item${linked ? ' is-linked' : ''}`,
        disabled: Boolean(linkingKey),
        onClick: () => void submitChoice(payload),
      },
      thumbUrl
        ? h('span', { className: 'tbp-res-thumb' }, h('img', { src: thumbUrl, alt: '', loading: 'lazy' }))
        : h('span', { className: 'tbp-res-ico' }, h(ResourceIcon, { kind, size: 15 })),
      h('span', { className: 'tbp-res-copy' },
        h('span', { className: 'tbp-res-title', title }, title),
        subtitle ? h('span', { className: 'tbp-res-sub', title: subtitle }, subtitle) : null),
      h('span', { className: 'tbp-res-tail' },
        linked ? h(Tag, { tone: 'success' }, t('linkAlreadyLinked')) : null,
        isBusy ? h('span', { className: 'tbp-count-pill' }, '…') : null))
    }

    const tabItems = [
      { id: 'tbp-lk-art', panelId: 'tbp-lk-panel', value: 'artifact', label: t('linkTabArtifact') },
      { id: 'tbp-lk-file', panelId: 'tbp-lk-panel', value: 'file', label: t('linkTabFile') },
      ...(allowImages ? [{ id: 'tbp-lk-img', panelId: 'tbp-lk-panel', value: 'image', label: t('linkTabImage') }] : []),
      ...(!isPickMode ? [{ id: 'tbp-lk-gh', panelId: 'tbp-lk-panel', value: 'github', label: t('linkTabGithub') }] : []),
    ]

    return h(Modal, {
      open: true,
      onClose,
      title: t(isPickMode ? 'pickResourceModalTitle' : 'linkResourceModalTitle'),
      closeLabel: t('close'),
      className: 'tbp-modal tbp-modal-lg',
      contentClassName: 'tbp-modal-content',
      footer: h(React.Fragment, null,
        h(Button, { size: 'sm', variant: 'ghost', icon: h(IconRefreshOutlineRegular, { size: 13 }), onClick: loadAll }, t('linkRefresh')),
        h(Button, { size: 'sm', variant: isPickMode ? 'outline' : 'primary', onClick: onClose }, t(isPickMode ? 'cancel' : 'linkDone'))),
    }, h('div', { className: 'tbp-picker' },
      SegmentedTabs ? h(SegmentedTabs, {
        size: 'sm',
        label: t(isPickMode ? 'pickResourceModalTitle' : 'linkResourceModalTitle'),
        value: tab,
        items: tabItems,
        onChange: next => { setTab(next); setManualPath(''); setManualTitle('') },
      }) : null,
      tab !== 'github' ? h('div', { className: 'tbp-picker-search' },
        h(Input, {
          className: 'tbp-input',
          value: query,
          placeholder: t('linkSearchPlaceholder'),
          'aria-label': t('linkSearchPlaceholder'),
          icon: h(IconSearchOutlineRegular, { size: 13 }),
          onChange: e => setQuery(e.target.value),
        })) : null,
      h('div', { id: 'tbp-lk-panel', className: 'tbp-picker-list' },
        tab === 'artifact' ? (
          artifactState.loading
            ? h('div', { className: 'tbp-picker-empty', role: 'status' }, t('linkLoading'))
            : !artifactState.available
              ? h('div', { className: 'tbp-picker-empty' }, t('linkArtifactUnavailable'))
              : filteredArtifacts.length === 0
                ? h('div', { className: 'tbp-picker-empty' }, t('linkNoArtifacts'))
                : filteredArtifacts.map(item => renderRow({
                  key: `artifact:${item.id}`,
                  kind: 'artifact',
                  title: item.title,
                  subtitle: item.id,
                  payload: { kind: 'artifact', ref: item.id, title: item.title },
                }))
        ) : null,
        tab === 'file' ? (
          wsState.loading
            ? h('div', { className: 'tbp-picker-empty', role: 'status' }, t('linkLoading'))
            : wsState.error
              ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, wsState.error)
              : filteredFiles.length === 0
                ? h('div', { className: 'tbp-picker-empty' }, t('linkNoFiles'))
                : filteredFiles.map(f => renderRow({
                  key: `file:${f.ref}`,
                  kind: 'file',
                  title: f.title,
                  subtitle: f.ref,
                  payload: { kind: 'file', ref: f.ref, title: f.title, cwd: f.cwd || wsState.cwd || undefined },
                }))
        ) : null,
        tab === 'image' && allowImages ? (
          wsState.loading
            ? h('div', { className: 'tbp-picker-empty', role: 'status' }, t('linkLoading'))
            : wsState.error
              ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, wsState.error)
              : filteredImages.length === 0
                ? h('div', { className: 'tbp-picker-empty' }, t('linkNoImages'))
                : filteredImages.map(img => renderRow({
                  key: `img:${img.ref}`,
                  kind: 'image',
                  title: img.title,
                  subtitle: img.ref,
                  thumbUrl: img.rawUrl,
                  payload: {
                    kind: 'image',
                    ref: img.ref,
                    title: img.title,
                    cwd: img.cwd || wsState.cwd || undefined,
                    rawUrl: img.rawUrl,
                  },
                }))
        ) : null,
        tab === 'github' && !isPickMode ? h('div', { className: 'tbp-picker-empty' }, t('linkGithubHint')) : null),
      tab === 'github' && !isPickMode ? h('form', { className: 'tbp-form', onSubmit: submitManual },
        h(Input, {
          className: 'tbp-input',
          value: manualPath,
          disabled: Boolean(linkingKey),
          placeholder: t('linkManualGithubPh'),
          'aria-label': t('linkManualGithubPh'),
          onChange: e => setManualPath(e.target.value),
          onKeyDown: e => { if (e.key === 'Enter' && !isComposingEvent(e)) { e.preventDefault(); void submitManual() } },
        }),
        h('div', { className: 'tbp-inline-add' },
          h(Input, {
            className: 'tbp-input',
            value: manualTitle,
            disabled: Boolean(linkingKey),
            placeholder: t('linkGithubTitlePh'),
            'aria-label': t('linkGithubTitlePh'),
            onChange: e => setManualTitle(e.target.value),
            onKeyDown: e => { if (e.key === 'Enter' && !isComposingEvent(e)) { e.preventDefault(); void submitManual() } },
          }),
          h(Button, { size: 'sm', variant: 'primary', disabled: Boolean(linkingKey) || !manualPath.trim(), onClick: () => void submitManual() }, t('linkAddGithub')))) : null,
      tab !== 'github' ? h('form', { className: 'tbp-inline-add', onSubmit: submitManual },
        h(Input, {
          className: 'tbp-input',
          value: manualPath,
          disabled: Boolean(linkingKey),
          placeholder: tab === 'artifact' ? t('linkManualArtifactPh') : (tab === 'image' ? t('linkManualImagePh') : t('linkManualFilePh')),
          'aria-label': tab === 'artifact' ? t('linkManualArtifactPh') : (tab === 'image' ? t('linkManualImagePh') : t('linkManualFilePh')),
          onChange: e => setManualPath(e.target.value),
          onKeyDown: e => { if (e.key === 'Enter' && !isComposingEvent(e)) { e.preventDefault(); void submitManual() } },
        }),
        h(Button, { size: 'sm', variant: 'outline', disabled: Boolean(linkingKey) || !manualPath.trim(), onClick: () => void submitManual() }, t(isPickMode ? 'pickResourceManualBtn' : 'linkAddManual'))) : null))
  }

  function LabelManagerPopover({
    availLabels,
    selectedIds,
    busy,
    onToggle,
    onCreateAndAdd,
    onDeleteLabel,
    countOtherTasks,
    triggerLabel,
    compact = false,
  }) {
    const [open, setOpen] = React.useState(false)
    const [query, setQuery] = React.useState('')
    const [activeIdx, setActiveIdx] = React.useState(-1)
    const [confirmDelId, setConfirmDelId] = React.useState(null)
    const [pos, setPos] = React.useState(null)
    const triggerRef = React.useRef(null)
    const popRef = React.useRef(null)
    const listRef = React.useRef(null)
    const inputRef = React.useRef(null)

    const closePopover = React.useCallback((returnFocus = false) => {
      setOpen(false)
      setQuery('')
      setActiveIdx(-1)
      setConfirmDelId(null)
      if (returnFocus) triggerRef.current?.focus({ preventScroll: true })
    }, [])

    const updatePos = React.useCallback(() => {
      const el = triggerRef.current
      if (!el || typeof window === 'undefined') return
      const rect = el.getBoundingClientRect()
      const vw = window.innerWidth || 1024
      const vh = window.innerHeight || 768
      const popW = Math.min(248, Math.max(180, vw - 24))
      const maxH = Math.min(360, Math.max(160, vh - 32))
      const popH = Math.min(popRef.current?.offsetHeight || 296, maxH)
      let left = rect.left
      if (left + popW > vw - 12) left = Math.max(12, rect.right - popW)
      if (left < 12) left = 12
      const spaceBelow = vh - rect.bottom - 12
      const openUp = spaceBelow < Math.min(210, popH) && rect.top > spaceBelow
      const top = openUp
        ? Math.max(12, rect.top - Math.min(popH, rect.top - 12) - 6)
        : Math.max(12, Math.min(vh - popH - 12, rect.bottom + 6))
      const inModal = Boolean(el.closest?.('[role="dialog"], .tbp-modal'))
      setPos({ left, top, width: popW, inModal })
    }, [])

    React.useEffect(() => {
      if (!open) return undefined
      updatePos()
      const raf = typeof window !== 'undefined' && window.requestAnimationFrame
        ? window.requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }))
        : 0
      const onPointerDown = e => {
        const target = e.target
        if (popRef.current?.contains(target) || triggerRef.current?.contains(target)) return
        closePopover(false)
      }
      const onKeyDown = e => {
        if (isComposingEvent(e)) return
        if (e.key === 'Escape') {
          e.preventDefault()
          e.stopPropagation()
          closePopover(true)
        }
      }
      const onReposition = () => updatePos()
      document.addEventListener('pointerdown', onPointerDown, true)
      window.addEventListener('keydown', onKeyDown, true)
      window.addEventListener('resize', onReposition)
      window.addEventListener('scroll', onReposition, true)
      return () => {
        if (raf) window.cancelAnimationFrame(raf)
        document.removeEventListener('pointerdown', onPointerDown, true)
        window.removeEventListener('keydown', onKeyDown, true)
        window.removeEventListener('resize', onReposition)
        window.removeEventListener('scroll', onReposition, true)
      }
    }, [open, updatePos, closePopover])

    const trimmed = query.trim()
    const lower = trimmed.toLowerCase()
    const filtered = lower
      ? availLabels.filter(l => l.name.toLowerCase().includes(lower))
      : availLabels
    const exactMatch = lower ? availLabels.find(l => l.name.toLowerCase() === lower) ?? null : null
    const canCreateRow = Boolean(trimmed && !exactMatch)
    const navCount = filtered.length + (canCreateRow ? 1 : 0)
    const confirmDelLabel = confirmDelId ? availLabels.find(l => l.id === confirmDelId) ?? null : null
    const confirmOtherCount = confirmDelLabel ? countOtherTasks(confirmDelLabel.id) : 0

    React.useEffect(() => {
      if (!open) { setActiveIdx(-1); return }
      setActiveIdx(navCount > 0 ? 0 : -1)
    }, [open, query, navCount])

    React.useEffect(() => {
      if (!open || activeIdx < 0 || !listRef.current) return
      const rowEl = listRef.current.querySelector(`[data-lbl-idx="${activeIdx}"]`)
      rowEl?.scrollIntoView?.({ block: 'nearest' })
    }, [open, activeIdx])

    const handleSubmitQuery = async () => {
      if (busy) return
      if (activeIdx >= 0 && activeIdx < filtered.length) {
        await onToggle(filtered[activeIdx].id)
        return
      }
      if (!trimmed) return
      if (exactMatch) {
        await onToggle(exactMatch.id)
        setQuery('')
        return
      }
      const ok = await onCreateAndAdd(trimmed)
      if (ok) setQuery('')
    }

    const popoverNode = open ? h('div', {
      ref: popRef,
      className: `tbp-lbl-pop${pos?.inModal ? ' is-in-modal' : ''}`,
      role: 'dialog',
      'aria-label': t('propLabels'),
      style: pos ? { left: `${pos.left}px`, top: `${pos.top}px`, width: `${pos.width}px` } : undefined,
    },
    h('div', { className: 'tbp-lbl-pop-search' },
      h(Input, {
        ref: inputRef,
        className: 'tbp-input',
        value: query,
        disabled: busy,
        placeholder: t('specLabelFilterPh'),
        'aria-label': t('specLabelFilterPh'),
        onChange: e => setQuery(e.target.value),
        onKeyDown: e => {
          if (isComposingEvent(e)) return
          if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            closePopover(true)
          } else if (e.key === 'ArrowDown') {
            e.preventDefault()
            if (navCount > 0) setActiveIdx(i => (i + 1) % navCount)
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            if (navCount > 0) setActiveIdx(i => (i <= 0 ? navCount - 1 : i - 1))
          } else if (e.key === 'Enter') {
            e.preventDefault()
            void handleSubmitQuery()
          }
        },
      })),
    confirmDelLabel ? h('div', { className: 'tbp-lbl-pop-confirm', role: 'alert' },
      h('span', null, confirmOtherCount > 0
        ? tf('deleteLabelUsedConfirm', { name: confirmDelLabel.name, n: confirmOtherCount })
        : tf('deleteLabelBoardConfirm', { name: confirmDelLabel.name })),
      h('div', { className: 'tbp-lbl-pop-confirm-acts' },
        h(Button, { size: 'sm', variant: 'outline', onClick: () => setConfirmDelId(null) }, t('cancel')),
        h(Button, {
          size: 'sm',
          variant: 'primary',
          className: 'tbp-danger-fill',
          disabled: busy,
          onClick: async () => {
            const ok = await onDeleteLabel(confirmDelLabel.id)
            if (ok) setConfirmDelId(null)
          },
        }, t('delete')))) : null,
    h('div', { ref: listRef, className: 'tbp-lbl-pop-list' },
      filtered.length === 0 && !trimmed
        ? h('div', { className: 'tbp-lbl-pop-empty' }, t('specLabelEmpty'))
        : filtered.map((lbl, idx) => {
          const selected = selectedIds.includes(lbl.id)
          const active = idx === activeIdx
          return h('div', { key: lbl.id, 'data-lbl-idx': idx, className: `tbp-lbl-pop-row${selected ? ' is-selected' : ''}${active ? ' is-active' : ''}` },
            h('button', {
              type: 'button',
              className: 'tbp-lbl-pop-toggle',
              disabled: busy,
              'aria-pressed': selected,
              onMouseEnter: () => setActiveIdx(idx),
              onClick: () => void onToggle(lbl.id),
            },
            h('span', { className: 'tbp-label-dot', style: { '--lbl-c': lbl.color } }),
            h('span', { className: 'tbp-lbl-pop-name', title: lbl.name }, lbl.name),
            selected ? h('span', { className: 'tbp-lbl-pop-chk' }, h(IconCheck, { size: 12 })) : null),
            wrapTip(t('deleteLabel'), h('button', {
              type: 'button',
              className: 'tbp-lbl-pop-del',
              disabled: busy,
              'aria-label': tf('deleteLabelAria', { name: lbl.name }),
              onClick: e => {
                e.stopPropagation()
                setConfirmDelId(prev => (prev === lbl.id ? null : lbl.id))
              },
            }, h(IconTrashOutlineRegular, { size: 11 })), 'top'))
        })),
    canCreateRow ? h('button', {
      type: 'button',
      className: `tbp-lbl-pop-create${activeIdx === filtered.length ? ' is-active' : ''}`,
      disabled: busy,
      onMouseEnter: () => setActiveIdx(filtered.length),
      onClick: async () => {
        if (!trimmed || busy) return
        const ok = await onCreateAndAdd(trimmed)
        if (ok) setQuery('')
      },
    }, h(IconPlusOutlineRegular, { size: 12 }), tf('specLabelCreateRow', { name: trimmed })) : null) : null

    return h(React.Fragment, null,
      h('button', {
        ref: triggerRef,
        type: 'button',
        className: compact ? 'tbp-prop-pill is-add' : 'tbp-kv-add-lbl',
        disabled: busy,
        'aria-haspopup': 'dialog',
        'aria-expanded': open,
        'aria-label': t('specAddLabel'),
        onClick: e => {
          e.stopPropagation()
          if (open) closePopover(false)
          else { setOpen(true); setConfirmDelId(null) }
        },
      }, h(IconPlusOutlineRegular, { size: 11 }), triggerLabel ? h('span', null, triggerLabel) : null),
      popoverNode && ReactDOM && typeof document !== 'undefined' && document.body
        ? ReactDOM.createPortal(popoverNode, document.body)
        : popoverNode)
  }

  function TaskActionModal({ sessionId = '', messageId = '', initialTitle = '', initialBody = '', allowNote = true, onClose, onNotice }) {
    tb.useLocale()
    const snap = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
    const { activeTask } = tb.api.resolveSession(snap, sessionId)
    const cwd = tb.api.cwdOf(sessionId) ?? ''
    const [lightbox, setLightbox] = React.useState(null)

    React.useEffect(() => { if (!snap.loaded) void store.refresh({ sessionId }) }, [snap.loaded, sessionId])

    const initial = React.useMemo(
      () => ({ title: initialTitle, description: initialBody }),
      [initialTitle, initialBody],
    )

    return h(React.Fragment, null,
      h(tb.TaskComposerModal, {
        state: snap.state,
        capabilities: snap.capabilities,
        initial,
        sessionId,
        cwd,
        activeTask,
        allowNote,
        messageId,
        onClose,
        onPreviewImage: setLightbox,
        showToast: onNotice,
      }),
      lightbox && ImageLightbox ? h(ImageLightbox, {
        src: lightbox.src,
        alt: lightbox.alt || '',
        labels: { dialog: t('specLightboxDialog'), close: t('specLightboxClose') },
        onClose: () => setLightbox(null),
      }) : null)
  }

  function TaskPeekModal({ taskRef, sessionId = '', onClose, onNotice }) {
    tb.useLocale()
    const snap = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
    const state = snap?.state ?? null
    const runtime = snap?.runtime ?? {}
    const capabilities = snap?.capabilities ?? {}
    const [curRef, setCurRef] = React.useState(taskRef)
    const [history, setHistory] = React.useState([])
    const [lightbox, setLightbox] = React.useState(null)
    const [startChatTask, setStartChatTask] = React.useState(null)
    const [deleteTaskTarget, setDeleteTaskTarget] = React.useState(null)
    const [bindBusy, setBindBusy] = React.useState(false)

    React.useEffect(() => {
      setCurRef(taskRef)
      setHistory([])
    }, [taskRef])

    const tasksById = React.useMemo(
      () => new Map((state?.tasks ?? []).map(tk => [tk.id, tk])),
      [state],
    )
    const task = React.useMemo(() => {
      if (!state?.tasks || !curRef) return null
      const key = String(curRef).trim()
      if (!key) return null
      const direct = tasksById.get(key)
      if (direct) return direct
      const up = key.toUpperCase()
      const projById = new Map((state.projects ?? []).map(p => [p.id, p]))
      return state.tasks.find(tk => `${projById.get(tk.projectId)?.key ?? 'TASK'}-${tk.number}`.toUpperCase() === up) ?? null
    }, [state, tasksById, curRef])

    React.useEffect(() => {
      if (!snap?.loaded || (!task && curRef)) {
        void store.refresh?.({ force: !task, sessionId })
      }
    }, [snap?.loaded, task, curRef, sessionId])

    const project = task && state
      ? (state.projects.find(p => p.id === task.projectId) ?? state.projects[0] ?? null)
      : null
    const identifier = task ? `${project?.key ?? 'TASK'}-${task.number}` : String(curRef ?? '')
    const modalTitle = task
      ? (project?.name ? `${displayProjectName(project.name)} · ${identifier}` : identifier)
      : (snap?.loading || !snap?.loaded ? t('loading') : identifier || t('boardTitle'))

    const prevId = history.length > 0 ? history[history.length - 1] : null
    const prevTask = prevId ? tasksById.get(prevId) ?? null : null
    const prevProj = prevTask && state ? (state.projects.find(p => p.id === prevTask.projectId) ?? null) : null
    const prevIdent = prevTask ? `${prevProj?.key ?? 'TASK'}-${prevTask.number}` : ''

    const activeBoundTaskId = sessionId && state?.sessionLinks?.[sessionId]?.activeTaskId
      ? state.sessionLinks[sessionId].activeTaskId
      : null
    const isBoundToCurrent = Boolean(task && sessionId && activeBoundTaskId === task.id)
    const replacedTask = task && !isBoundToCurrent ? tasksById.get(activeBoundTaskId) : null

    const pushPeekTask = nextId => {
      if (!nextId || nextId === task?.id) return
      if (task?.id) setHistory(prev => [...prev.slice(-15), task.id])
      setCurRef(nextId)
    }
    const popPeekTask = () => {
      if (history.length === 0) return
      const prev = history[history.length - 1]
      setHistory(hList => hList.slice(0, -1))
      setCurRef(prev)
    }
    const jumpToBoard = () => {
      const targetId = task?.id ?? curRef
      onClose?.()
      store.openBoard(targetId, true, sessionId)
    }
    const handleBindCurrent = async () => {
      if (!task || !sessionId || bindBusy) return
      setBindBusy(true)
      const res = await tb.execOp({ action: 'set_session_active_task', sessionId, taskId: task.id })
      setBindBusy(false)
      if (!res.ok) onNotice?.(`${t('opFailed')}: ${res.message}`, 'error')
      else tb.notifyTask(onNotice, tb.taskDisplay(state, task), `${t('peekBoundToast')} · ${identifier} · ${task.title}`)
    }

    return h(React.Fragment, null,
      h(Modal, {
        open: true,
        title: modalTitle,
        closeLabel: t('close'),
        className: 'tbp-modal tbp-modal-gen tbp-peek-modal',
        contentClassName: 'tbp-modal-content tbp-peek-content',
        onClose,
        footer: h('div', { className: 'tbp-peek-foot' },
          h('div', { className: 'tbp-peek-foot-l' },
            task && sessionId
              ? (isBoundToCurrent
                ? h(Tag, { tone: 'info' }, t('peekBoundChat'))
                : h(Button, {
                  size: 'sm',
                  variant: 'ghost',
                  disabled: bindBusy,
                  icon: h(IconLinkOutlineRegular, { size: 12 }),
                  onClick: () => void handleBindCurrent(),
                }, t('peekBindChat')))
              : null),
          h('div', { className: 'tbp-peek-foot-r' },
            h(Button, { size: 'sm', variant: 'outline', onClick: onClose }, t('close')),
            h(Button, {
              size: 'sm',
              variant: 'primary',
              icon: h(IconRightUpOutlineRegular, { size: 12 }),
              onClick: jumpToBoard,
            }, t('peekOpenBoard')))),
      },
      replacedTask ? h('p', { className: 'tbp-bind-hint' }, tf('bindReplaceHint', { id: tb.taskLabel(tb.taskDisplay(state, replacedTask)) })) : null,
      prevIdent ? h('div', { className: 'tbp-peek-hist' },
        h('button', {
          type: 'button',
          className: 'tbp-btn tbp-spec-back-btn',
          'data-ghost': 'true',
          onClick: popPeekTask,
        }, h(IconChevronLeftOutlineRegular, { size: 13 }), tf('peekBackPrev', { id: prevIdent }))) : null,
      task && state
        ? h(tb.TaskDetailsBody, {
          task,
          state,
          runtime,
          tasksById,
          capabilities,
          onOpenSpecView: jumpToBoard,
          onPreviewImage: setLightbox,
          canEmbedChat: false,
          activeSessionId: sessionId || null,
          onFocusEmbeddedSession: null,
          onSelectTask: pushPeekTask,
          onOpenStartChat: tk => setStartChatTask(tk),
          onOpenSession: sid => {
            onClose?.()
            if (sid && sid !== sessionId) tb.openSession?.(sid)
          },
          onDeleteTask: tk => setDeleteTaskTarget(tk),
          showToast: onNotice,
          className: 'tbp-peek-body',
        })
        : h('div', { className: 'tbp-peek-empty' }, (!snap?.loaded || snap?.loading) ? t('loading') : t('peekNotFound'))),
      startChatTask && state ? h(tb.StartChatModal, {
        task: startChatTask,
        state,
        capabilities,
        stayOnBoard: false,
        onStarted: () => {
          setStartChatTask(null)
          onClose?.()
        },
        onClose: () => setStartChatTask(null),
        showToast: onNotice,
      }) : null,
      deleteTaskTarget && state ? h(tb.DeleteTaskModal, {
        task: tasksById.get(deleteTaskTarget.id) ?? deleteTaskTarget,
        state,
        onClose: () => setDeleteTaskTarget(null),
        onDeleted: deletedId => {
          if (deletedId === task?.id) {
            if (history.length > 0) popPeekTask()
            else onClose?.()
          }
        },
        showToast: onNotice,
      }) : null,
      lightbox && ImageLightbox ? h(ImageLightbox, {
        src: lightbox.src,
        alt: lightbox.alt || '',
        labels: { dialog: t('specLightboxDialog'), close: t('specLightboxClose') },
        onClose: () => setLightbox(null),
      }) : null)
  }

  function UnlinkConfirmModal({ sessionId, taskId, ident, title, onClose, t: stT }) {
    const tr = stT ?? tb.api.t
    const [busy, setBusy] = React.useState(false)
    const [err, setErr] = React.useState('')
    const confirm = async () => {
      if (busy) return
      setBusy(true); setErr('')
      try {
        await store.operate({ action: 'unlink_session', sessionId, taskId })
        onClose()
      } catch (e) {
        setErr(tb.formatOpError(e, tr))
        setBusy(false)
      }
    }
    return h(Modal, {
      open: true,
      tone: 'warning',
      title: tb.api.tf(tr, 'unlinkTitle', { id: ident }),
      description: tb.api.tf(tr, 'unlinkDesc', { title }),
      closeLabel: tr('cancel'),
      className: 'tbc-modal tbc-modal-sm',
      contentClassName: 'tbc-modal-content',
      onClose: () => { if (!busy) onClose() },
      footer: h(React.Fragment, null,
        h(Button, { variant: 'outline', disabled: busy, 'data-modal-autofocus': true, onClick: onClose }, tr('cancel')),
        h(Button, { variant: 'primary', className: 'tbc-danger-fill', disabled: busy, onClick: () => void confirm() }, tr('unlink'))),
    }, err ? h('p', { className: 'tbc-er', role: 'alert' }, err) : null)
  }

  function OverlayModal(props) {
    if (props?.kind === 'unlink') return h(UnlinkConfirmModal, props)
    if (props?.kind === 'generate') return h(tb.TaskGenerateModal, props)
    if (props?.kind === 'peek') return h(TaskPeekModal, { key: String(props.taskRef ?? ''), ...props })
    return h(TaskActionModal, props)
  }

  Object.assign(tb, {
    FilePreviewModal,
    LabelManagerPopover,
    OverlayModal,
    ResourcePickerModal,
    TaskActionModal,
    TaskPeekModal,
  })
}
