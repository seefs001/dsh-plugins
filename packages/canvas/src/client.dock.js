window.__ModuleLoader__.load({
  id: 'dsh-canvas',
  chunk: 'client.dock.js',
  factory(require) {
    const React = require('react')
    let primitives = null
    try { primitives = require('@deepseek-ai/dsh-client-ui-primitives') } catch {}
    let dockkit = null
    try { dockkit = require('@deepseek-ai/dsh-client-ui-dockkit') } catch {}
    const h = React.createElement

    const DOCK_DICTS = {
      en: {
        create: 'Create',
        renamed: 'Renamed',
        format: 'Format',
        nameLabel: 'Name',
        nameTaken: 'Name already exists.',
        confirmDeleteN: 'Delete {n} canvases from disk?',
        discard: 'Discard',
        discardTitle: 'Discard unsaved edits?',
        discardBody: 'Your edits have not been saved.',
        discardGo: 'Discard & Continue',
        diskChanged: 'File changed on disk.',
        compareDisk: 'Compare with disk',
        stateReset: 'State reset',
        save: 'Save changes',
        saving: 'Saving…',
        copy: 'Copy',
        deleteTitle: 'Delete Canvas',
        confirmDelete: 'Delete {name} from disk?',
        deleteWarning: 'Version history is permanently deleted. Undo restores only source and saved interactions for five minutes.',
        outside: '{n} selected outside the current filter',
        hidden: 'Outside filter',
        review: 'Back to review',
        conflict: 'Files already exist. Keep them and restore the deleted versions under new names?',
        asCopy: 'Restore conflicts as copies',
        undoExpired: 'Undo expired.',
        loadingTarget: 'Checking destination…',
        changed: 'Destination changed. Review again before confirming.',
        unavailable: 'Could not verify the destination.',
        pending: 'Another run is still in progress.',
        queue: 'Queue message',
        steer: 'Insert immediately',
        queued: 'Message queued',
        new: 'New session on each run',
        new_once: 'Dedicated session',
        session: 'Session',
        jump: 'Open session',
        fullText: 'Full message',
        task: 'Schedule',
        saved: 'Changes saved',
        restore: 'Restore',
        restoreTitle: 'Restore Rev {n}?',
        restoreBody: 'Overwrites the canvas file on disk with revision {n}.',
        restoreBodyDirty: 'Overwrites the canvas file on disk with revision {n} and discards unsaved edits.',
        resetState: 'Reset state',
        resetStateTitle: 'Reset canvas state?',
        resetStateBody: 'Permanently clears saved interaction state.',
        patchDataTitle: 'Modify local data?',
        patchDataBody: 'Canvas wants to modify local workspace/bot data on disk.',
        patchDataGo: 'Modify',
        sendSessionTitle: 'Send to session?',
        sendSessionGo: 'Send',
        triggerSchedTitle: 'Run scheduled task?',
        triggerSchedGo: 'Run now',
        noDiagnostics: 'No problems found.',
        persistedState: 'Saved interactions',
        noState: 'No saved interactions yet.',
        unsaved: 'Unsaved edits',
        dataPatched: 'Updated data file',
        sessionSent: 'Message sent to session',
        scheduleTriggered: 'Triggered scheduled task',
        emptyPane: 'Select a view or canvas',
        splitPane: 'Split pane',
        splitPaneDisabled: 'Pane limit reached',
        splitPaneNarrow: 'Widen panel to split',
        closeTab: 'Close tab',
        addTab: 'Add tab',
        dockFloat: 'Dock panel',
        closeFloat: 'Close floating panel',
        dropCenter: 'Move here',
        dropLeft: 'Split left',
        dropRight: 'Split right',
        dropTop: 'Split top',
        dropBottom: 'Split bottom',
        exitSplit: 'Single view',
        zoomControls: 'Zoom controls',
        zoomMenu: 'Zoom level',
        zoomOut: 'Zoom out',
        zoomIn: 'Zoom in',
        zoomFit: 'Reset 100%',
        jsonTitle: 'JSON Inspector',
        copyValue: 'Copy value',
        copyJson: 'Copy JSON',
        copyPath: 'Copy path',
        copyPrettyJson: 'Copy formatted JSON',
        copyCompactJson: 'Copy compact JSON',
        copied: 'Copied',
        copyFailed: 'Copy failed',
        collapseNode: 'Collapse node',
        expandNode: 'Expand node',
        ackDelete: 'I understand this removes the selected canvas file(s) from disk.',
        ackResetState: 'I understand this clears saved canvas state.',
        ackPatchData: 'I allow this canvas to modify local data on disk.',
        ackSendSession: 'I allow this canvas to send a message to the session.',
        ackTriggerSchedule: 'I allow this canvas to run this scheduled task now.',
        ackConfirmAction: 'I understand and want to continue.',
        confirmContinue: 'Confirm',
        lightboxDialog: 'Image preview',
        close: 'Close',
        diffCodeLabel: 'Diff',
        diffWrap: 'Wrap lines',
        diffUnwrap: 'Unwrap lines',
        copyDiff: 'Copy diff',
        diffCollapseAria: 'Collapse diff',
        diffExpandAria: 'Show {n} hidden lines',
        diffCollapse: 'Collapse',
        diffExpand: 'Show {n} more lines',
        loadingDiff: 'Loading diff preview…',
        diffLoadError: 'Could not load diff preview.',
        noDiffChanges: 'No content changes.',
        showDiff: 'Show diff',
        hideDiff: 'Hide diff',
        restoreDraftWarn: 'Local unsaved edits will also be discarded.',
        modeMerge: 'Merge',
        modeReplace: 'Replace',
        modeUpsert: 'Upsert',
        modeRemove: 'Remove',
        newFileTag: 'New file',
        cardShowPreview: 'Preview',
        cardHidePreview: 'Hide preview',
        cardOpenSidebar: 'Open in sidebar',
        cardFullscreen: 'Fullscreen',
        cardSource: 'Code',
        cardView: 'Card',
        cardLoadFailed: 'Could not load canvas preview.',
        cardRetry: 'Retry',
      },
      zh: {
        create: '创建',
        renamed: '已重命名',
        format: '格式',
        nameLabel: '名称',
        nameTaken: '名称已存在',
        confirmDeleteN: '从磁盘删除 {n} 个画布？',
        discard: '放弃改动',
        discardTitle: '放弃未保存改动？',
        discardBody: '改动尚未保存。',
        discardGo: '放弃并继续',
        diskChanged: '文件已在磁盘上变更',
        compareDisk: '对比磁盘最新版',
        stateReset: '状态已重置',
        save: '保存改动',
        saving: '保存中…',
        copy: '复制',
        deleteTitle: '删除画布',
        confirmDelete: '确定从磁盘删除 {name}？',
        deleteWarning: '版本历史将永久删除，无法恢复。5 分钟内撤销仅能还原源码和已保存的互动状态。',
        outside: '含 {n} 项不在当前筛选',
        hidden: '筛选外',
        review: '返回核对',
        conflict: '以下位置已有新文件。保留新文件，将冲突的旧画布另存为副本？',
        asCopy: '冲突项另存为副本',
        undoExpired: '撤销期限已过',
        loadingTarget: '正在核对目标…',
        changed: '目标已变化，请重新核对后确认。',
        unavailable: '无法核对目标',
        pending: '上一次运行尚未结束。',
        queue: '排队发送',
        steer: '立即插入',
        queued: '消息已排队',
        new: '每次新建会话',
        new_once: '专用会话',
        session: '会话',
        jump: '打开会话',
        fullText: '消息全文',
        task: '日程',
        saved: '改动已保存',
        restore: '恢复此版本',
        restoreTitle: '恢复版本 {n}？',
        restoreBody: '用版本 {n} 覆盖磁盘画布文件。',
        restoreBodyDirty: '用版本 {n} 覆盖磁盘文件并丢弃未保存改动。',
        resetState: '重置状态',
        resetStateTitle: '重置画布状态？',
        resetStateBody: '永久清除已保存的交互状态。',
        patchDataTitle: '修改本地数据？',
        patchDataBody: '画布请求修改本地磁盘数据。',
        patchDataGo: '允许修改',
        sendSessionTitle: '发送到会话？',
        sendSessionGo: '发送',
        triggerSchedTitle: '运行定时任务？',
        triggerSchedGo: '立即运行',
        noDiagnostics: '没有发现问题。',
        persistedState: '已保存的交互状态',
        noState: '尚无已保存的交互状态。',
        unsaved: '有未保存改动',
        dataPatched: '已更新数据文件',
        sessionSent: '已发送消息到目标会话',
        scheduleTriggered: '已触发定时任务',
        emptyPane: '选择视图或画布',
        splitPane: '分屏窗格',
        splitPaneDisabled: '已达分屏上限',
        splitPaneNarrow: '面板过窄，无法分屏',
        closeTab: '关闭标签',
        addTab: '新增标签',
        dockFloat: '停靠回面板',
        closeFloat: '关闭浮动窗格',
        dropCenter: '移至此处',
        dropLeft: '向左分屏',
        dropRight: '向右分屏',
        dropTop: '向上分屏',
        dropBottom: '向下分屏',
        exitSplit: '退出分屏',
        zoomControls: '缩放控制',
        zoomMenu: '缩放比例',
        zoomOut: '缩小',
        zoomIn: '放大',
        zoomFit: '重置 100%',
        jsonTitle: 'JSON 检视',
        copyValue: '复制值',
        copyJson: '复制 JSON',
        copyPath: '复制路径',
        copyPrettyJson: '复制格式化 JSON',
        copyCompactJson: '复制紧凑 JSON',
        copied: '已复制',
        copyFailed: '复制失败',
        collapseNode: '折叠节点',
        expandNode: '展开节点',
        ackDelete: '我了解此操作会从磁盘删除所选画布文件。',
        ackResetState: '我了解此操作会清除已保存的画布交互状态。',
        ackPatchData: '我允许此画布修改本地磁盘数据。',
        ackSendSession: '我允许此画布向目标会话发送消息。',
        ackTriggerSchedule: '我允许此画布立即执行此定时任务。',
        ackConfirmAction: '我已确认并继续此操作。',
        confirmContinue: '确认继续',
        lightboxDialog: '图片预览',
        close: '关闭',
        diffCodeLabel: '差异',
        diffWrap: '自动换行',
        diffUnwrap: '取消换行',
        copyDiff: '复制差异',
        diffCollapseAria: '折叠差异',
        diffExpandAria: '展开其余 {n} 行',
        diffCollapse: '折叠',
        diffExpand: '展开其余 {n} 行',
        loadingDiff: '正在加载差异预览…',
        diffLoadError: '无法加载差异预览。',
        noDiffChanges: '内容无变化。',
        showDiff: '展开差异',
        hideDiff: '收起差异',
        restoreDraftWarn: '本地未保存的编辑也将被丢弃。',
        modeMerge: '合并',
        modeReplace: '覆盖',
        modeUpsert: '更新/插入',
        modeRemove: '移除',
        newFileTag: '新建文件',
        cardShowPreview: '展开预览',
        cardHidePreview: '收起预览',
        cardOpenSidebar: '侧栏打开',
        cardFullscreen: '全屏',
        cardSource: '源码',
        cardView: '卡片',
        cardLoadFailed: '无法加载画布预览。',
        cardRetry: '重试',
      },
    }

    const useTd = t => {
      const lang = t?.('title') === '画布' ? 'zh' : 'en'
      return React.useCallback((key, vars) => {
        const raw = DOCK_DICTS[lang]?.[key] ?? DOCK_DICTS.en[key] ?? t(key, vars)
        return vars ? raw.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')) : raw
      }, [lang, t])
    }

    const buildDiffLabels = td => ({
      codeLabel: td('diffCodeLabel'),
      wrapLabel: td('diffWrap'),
      unwrapLabel: td('diffUnwrap'),
      copy: td('copyDiff'),
      copied: td('copied'),
      collapseAria: td('diffCollapseAria'),
      expandAria: n => td('diffExpandAria', { n }),
      collapse: td('diffCollapse'),
      expand: n => td('diffExpand', { n }),
    })

    const readDiffStats = (diffs, fallback) => {
      const fn = primitives?.diffTotals
      if (typeof fn === 'function') {
        const tot = fn(diffs)
        const added = tot?.added ?? tot?.additions
        const removed = tot?.removed ?? tot?.deletions
        if (typeof added === 'number' && typeof removed === 'number' && (added > 0 || removed > 0 || !fallback)) {
          return { added, removed }
        }
      }
      return { added: fallback?.added ?? 0, removed: fallback?.removed ?? 0 }
    }

    const buildJsonLabels = td => ({
      copyValue: td('copyValue'),
      copyJson: td('copyJson'),
      copyPath: td('copyPath'),
      copyPrettyJson: td('copyPrettyJson'),
      copyCompactJson: td('copyCompactJson'),
      copied: td('copied'),
      copyFailed: td('copyFailed'),
      collapseNode: td('collapseNode'),
      expandNode: td('expandNode'),
      copyButtonTitle: action => action,
    })

    const codeBracketsIcon = (size = 14) => h('svg', {
      width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
      stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
      'aria-hidden': 'true',
    },
    h('path', { d: 'M5.5 4.5 2 8l3.5 3.5' }),
    h('path', { d: 'M10.5 4.5 14 8l-3.5 3.5' }),
    h('path', { d: 'M9 3 7 13' }))

    const ic = (name, fallback, size = 14) => {
      if (name === 'Code') return codeBracketsIcon(size)
      const C = primitives?.[`Icon${name}OutlineRegular`]
      return C ? h(C, { size, 'aria-hidden': 'true' }) : h('span', { 'aria-hidden': 'true' }, fallback)
    }

    function CanvasSourceView({
      active,
      draft,
      dirty,
      saving,
      edit,
      setEdit,
      setSaving,
      nextId,
      busy,
      lock,
      op,
      flash,
      summary,
      onCopy,
      onDiff,
      onDiscard,
      t,
    }) {
      const td = useTd(t)
      const unavailable = edit?.original === summary || active.digest !== summary.digest
      const diskChanged = dirty && (unavailable || edit.conflict || edit.baseDigest !== active.digest)
      const canSave = dirty && !busy && !diskChanged && !!active.digest
      const onChange = source => {
        if (lock.current || busy) return
        const generation = nextId()
        setEdit(prev => ({
          ...(prev?.path === active.path && !prev.saved ? prev : {
            path: active.path, original: active, baseDigest: prev?.saved || active.digest,
          }),
          generation, source, saved: null,
        }))
      }
      const onSave = async () => {
        if (!canSave || lock.current || edit.path !== active.path) return
        lock.current = true
        setSaving(true)
        const { path, source, generation, baseDigest } = edit
        try {
          const { saved } = await op({ action: 'save', path, source, generation, baseDigest })
          if (saved?.path !== path || saved.generation !== generation || !saved.digest) throw new Error(td('diskChanged'))
          setEdit(prev => prev === edit ? { ...edit, saved: saved.digest } : prev)
          flash(td('saved'), 'success')
        } catch (error) {
          if (error.code === 'disk_changed') {
            setEdit(prev => prev === edit ? { ...edit, conflict: true } : prev)
            flash(td('diskChanged'), 'error')
            await op({ action: 'refresh' }).catch(err => flash(err.message, 'error'))
          } else flash(error.message, 'error')
        } finally {
          lock.current = false
          setSaving(false)
        }
      }
      const Button = primitives?.Button
      const Tag = primitives?.Tag
      const PathLabel = primitives?.PathLabel
      const FileTypeIcon = primitives?.FileTypeIcon
      const btn = (label, onClick, opts = {}) => {
        const { primary, variant, icon, disabled } = opts
        const resolved = variant ?? (primary ? 'primary' : 'outline')
        return Button
          ? h(Button, { variant: resolved, size: 'sm', icon, className: 'cv-text-btn', disabled, onClick }, label)
          : h('button', { type: 'button', className: 'cv-fallback-btn cv-text-btn', disabled, onClick }, icon, label)
      }
      return h('div', { className: 'cv-scroll' },
        diskChanged && h('div', { className: 'cv-notice cv-inline', role: 'status' },
          h('span', null, td('diskChanged')),
          h('div', { className: 'cv-row-wrap' },
            btn(td('compareDisk'), onDiff, { disabled: unavailable, variant: 'ghost', icon: ic('FilesDiff', '') }),
            btn(t('reload'), onDiscard, { disabled: busy, icon: ic('Refresh', '') }))),
        h('div', { className: 'cv-editor-bar' },
          h('span', { className: 'cv-row' },
            FileTypeIcon && active.relativePath ? h(FileTypeIcon, { path: active.relativePath, size: 15, className: 'cv-ft-icon' }) : null,
            PathLabel && active.relativePath
              ? h(PathLabel, { path: active.relativePath, className: 'cv-editor-path' })
              : h('span', { className: 'cv-editor-path cv-ellipsis', title: active.relativePath }, active.relativePath)),
          h('div', { className: 'cv-row-wrap' },
            dirty && (Tag ? h(Tag, { tone: 'warning' }, td('unsaved')) : h('span', { className: 'cv-pill', 'data-tone': 'neutral' }, td('unsaved'))),
            dirty && btn(t('diff'), onDiff, { variant: 'ghost', icon: ic('FilesDiff', '') }),
            dirty && btn(td('discard'), onDiscard, { disabled: busy, variant: 'ghost' }),
            btn(td('copy'), onCopy, { icon: ic('Copy', '') }),
            btn(saving ? td('saving') : td('save'), onSave, { primary: true, icon: ic('Save', ''), disabled: !canSave }))),
        h('textarea', {
          className: 'cv-textarea',
          'aria-label': t('source'),
          value: draft,
          readOnly: busy,
          spellCheck: false,
          onChange: e => onChange(e.target.value),
          onKeyDown: e => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
              e.preventDefault()
              if (canSave) onSave()
            }
          },
        }))
    }

    function CanvasInspectView({ active, runtimeErr, busy, onResetState, t }) {
      const td = useTd(t)
      const JsonTree = primitives?.JsonTree
      const Button = primitives?.Button
      const Tag = primitives?.Tag
      const StateDot = primitives?.StateDot
      const jsonLabels = React.useMemo(() => buildJsonLabels(td), [td])
      const stateKeys = Object.keys(active?.state ?? {})
      const resetBtn = stateKeys.length > 0
        ? (Button
          ? h(Button, { variant: 'outline', size: 'sm', disabled: busy, onClick: onResetState }, td('resetState'))
          : h('button', { type: 'button', disabled: busy, onClick: onResetState }, td('resetState')))
        : null
      return h('div', { className: 'cv-scroll' },
        h('div', { className: 'cv-editor-bar' },
          h('strong', null, t('inspect')),
          active.diagnostics.length === 0 && !runtimeErr
            ? (Tag ? h(Tag, { tone: 'success' }, td('noDiagnostics')) : null)
            : (Tag ? h(Tag, { tone: runtimeErr || active.errorCount > 0 ? 'danger' : 'warning' }, `${active.diagnostics.length + (runtimeErr ? 1 : 0)}`) : null)),
        active.diagnostics.length === 0 && !runtimeErr
          ? (Tag ? null : h('p', { className: 'cv-muted' }, td('noDiagnostics')))
          : h('ul', { className: 'cv-diag-list' },
            runtimeErr && h('li', { className: 'cv-diag' },
              h('div', { className: 'cv-diag-meta', 'data-severity': 'error' },
                StateDot ? h(StateDot, { state: 'error', size: 8 }) : null,
                t('runtimeError')),
              h('div', null, runtimeErr)),
            active.diagnostics.map((d, idx) => h('li', { key: idx, className: 'cv-diag' },
              h('div', { className: 'cv-diag-meta', 'data-severity': d.severity === 'warning' ? 'warning' : 'error' },
                StateDot ? h(StateDot, { state: d.severity === 'warning' ? 'warning' : 'error', size: 8 }) : null,
                `L${d.line}:${d.column} · ${d.code}`),
              h('div', null, d.message)))),
        h('div', { className: 'cv-editor-bar', style: { marginTop: 8 } },
          h('strong', null, td('persistedState')),
          resetBtn),
        stateKeys.length === 0
          ? h('p', { className: 'cv-muted' }, td('noState'))
          : (JsonTree
            ? h('div', { className: 'cvk-json-box' },
              h(JsonTree, {
                data: active.state,
                label: td('persistedState'),
                expandTopLevel: true,
                copyable: true,
                labels: jsonLabels,
              }))
            : h('pre', { className: 'cv-pre' }, JSON.stringify(active.state, null, 2))))
    }

    function CanvasFullscreenModal({
      canvas,
      renderFrame,
      onExport,
      onFix,
      onClose,
      t,
    }) {
      const td = useTd(t)
      const Modal = primitives?.Modal
      const Button = primitives?.Button
      const Tag = primitives?.Tag
      const PathLabel = primitives?.PathLabel
      const FileTypeIcon = primitives?.FileTypeIcon
      const ZoomControls = primitives?.ZoomControls
      const [zoom, setZoom] = React.useState(1)
      const zoomable = canvas?.kind === 'svg' || canvas?.kind === 'html'
      const dlgBtn = (label, icon, variant, onClick, extra) => (Button
        ? h(Button, { variant, size: 'sm', icon, onClick, ...extra }, label)
        : h('button', { type: 'button', onClick, ...extra }, icon, label))
      const zoomLabels = React.useMemo(() => ({
        controls: td('zoomControls'),
        menu: td('zoomMenu'),
        out: td('zoomOut'),
        into: td('zoomIn'),
        value: pct => `${Math.round(pct)}%`,
      }), [td])

      const stageStyle = zoomable && zoom !== 1
        ? { transform: `scale(${zoom})`, transformOrigin: 'top left', width: `${100 / zoom}%`, height: `${100 / zoom}%` }
        : undefined

      const content = h('div', { className: 'cvk-fs-shell' },
        h('header', { className: 'cv-dialog-head' },
          h('div', { className: 'cv-row' },
            FileTypeIcon && canvas.relativePath ? h(FileTypeIcon, { path: canvas.relativePath, size: 16, className: 'cv-ft-icon' }) : null,
            h('strong', { className: 'cv-ellipsis', title: canvas.title }, canvas.title),
            canvas.relativePath && PathLabel ? h(PathLabel, { path: canvas.relativePath, className: 'cvk-fs-path' }) : null,
            Tag
              ? h(Tag, { tone: 'neutral' }, (canvas.kind || 'react').toUpperCase())
              : h('span', { className: 'cv-pill', 'data-tone': 'neutral' }, (canvas.kind || 'react').toUpperCase())),
          h('div', { className: 'cv-row' },
            onFix && dlgBtn(t('askFix'), undefined, 'primary', () => { onClose(); onFix() }),
            onExport && dlgBtn(t('exportHtml'), ic('Download', '↓'), 'outline', onExport),
            dlgBtn(t('close'), ic('Close', '×'), 'ghost', onClose, { 'data-modal-autofocus': true }))),
        h('div', { className: 'cvk-fs-viewport' },
          h('div', { className: 'cv-body cvk-fs-body' },
            h('div', { className: 'cvk-fs-stage', style: stageStyle }, renderFrame(onClose))),
          zoomable && ZoomControls
            ? h(ZoomControls, {
              zoom,
              visible: true,
              fit: { label: td('zoomFit'), selected: zoom === 1, onSelect: () => setZoom(1) },
              labels: zoomLabels,
              onZoom: setZoom,
            })
            : null))

      if (Modal) {
        return h(Modal, {
          open: true,
          headless: true,
          title: canvas.title,
          className: 'cv cvk-fs-modal',
          onClose,
        }, content)
      }
      return h('div', { className: 'cv cvk-fs-fallback', role: 'dialog', 'aria-modal': 'true', 'aria-label': canvas.title }, content)
    }

    function CanvasRiskModal({
      open,
      title,
      description,
      acknowledgeLabel,
      confirmLabel,
      cancelLabel,
      busy,
      className,
      children,
      onCancel,
      onConfirm,
      t,
    }) {
      const td = useTd(t)
      const RiskConfirmation = primitives?.RiskConfirmation
      const Modal = primitives?.Modal
      const Button = primitives?.Button
      const Checkbox = primitives?.Checkbox
      const [acknowledged, setAcknowledged] = React.useState(false)
      if (!open) return null
      if (!children && RiskConfirmation) {
        return h(RiskConfirmation, {
          open: true,
          title,
          description,
          acknowledgeLabel: acknowledgeLabel || td('ackConfirmAction'),
          cancelLabel: t('cancel'),
          closeLabel: t('close'),
          confirmLabel: confirmLabel || td('confirmContinue'),
          acknowledged,
          disabled: busy,
          onAcknowledgedChange: setAcknowledged,
          onCancel,
          onConfirm,
        })
      }
      if (!Modal) return null
      const ackLabel = acknowledgeLabel || td('ackConfirmAction')
      return h(Modal, {
        open: true,
        tone: 'warning',
        title,
        description,
        closeLabel: t('close'),
        className: ['cv', 'cvk-risk-modal', className].filter(Boolean).join(' '),
        contentClassName: 'cvk-risk-body',
        onClose: onCancel,
        footer: h('div', { className: 'cv cv-foot' },
          h(Button ?? 'button', Button ? { variant: 'outline', size: 'sm', disabled: busy, onClick: onCancel } : { type: 'button', disabled: busy, onClick: onCancel }, cancelLabel || t('cancel')),
          h(Button ?? 'button', Button ? { variant: 'primary', size: 'sm', className: 'cv-danger-fill', disabled: busy || !acknowledged, onClick: onConfirm } : { type: 'button', disabled: busy || !acknowledged, onClick: onConfirm }, confirmLabel || td('confirmContinue'))),
      },
      children,
      Checkbox
        ? h(Checkbox, {
          className: 'cvk-risk-ack',
          checked: acknowledged,
          disabled: busy,
          modalAutofocus: true,
          label: ackLabel,
          onChange: setAcknowledged,
        })
        : h('label', { className: 'cvk-risk-ack-fallback' },
          h('input', { type: 'checkbox', checked: acknowledged, disabled: busy, onChange: e => setAcknowledged(e.target.checked) }),
          h('span', null, ackLabel)))
    }

    function PatchDataDiffPreview({ act, op, td }) {
      const DiffBlock = primitives?.DiffBlock
      const Tag = primitives?.Tag
      const diffLabels = React.useMemo(() => buildDiffLabels(td), [td])
      const [state, setState] = React.useState({ loading: true, data: null, error: '' })

      React.useEffect(() => {
        let alive = true
        setState({ loading: true, data: null, error: '' })
        op({ ...act, action: 'previewPatchData' })
          .then(data => { if (alive) setState({ loading: false, data, error: '' }) })
          .catch(err => { if (alive) setState({ loading: false, data: null, error: err?.message || td('diffLoadError') }) })
        return () => { alive = false }
      }, [act, op, td])

      const modeMap = {
        merge: { key: 'modeMerge', tone: 'info' },
        replace: { key: 'modeReplace', tone: 'warning' },
        upsertItem: { key: 'modeUpsert', tone: 'info' },
        removeItem: { key: 'modeRemove', tone: 'warning' },
      }
      const modeName = state.data?.mode ?? act.mode ?? 'merge'
      const modeMeta = modeMap[modeName] ?? { key: 'modeMerge', tone: 'neutral' }
      const renderTag = (text, tone) => (Tag
        ? h(Tag, { tone }, text)
        : h('span', { className: 'cv-pill', 'data-tone': tone }, text))

      if (state.loading) {
        return h('div', { className: 'cvk-diff-box' },
          h('div', { className: 'cvk-diff-head' },
            renderTag(td(modeMeta.key), modeMeta.tone),
            h('code', { className: 'cv-hint' }, act.uri)),
          h('p', { className: 'cv-muted', role: 'status' }, td('loadingDiff')))
      }
      if (state.error) {
        return h('div', { className: 'cvk-diff-box' },
          h('div', { className: 'cvk-diff-head' },
            renderTag(td(modeMeta.key), modeMeta.tone),
            h('code', { className: 'cv-hint' }, act.uri)),
          h('p', { className: 'cv-warn', role: 'alert' }, state.error))
      }
      const preview = state.data
      if (!preview) return null
      const diffs = [{
        path: preview.relativePath || preview.uri,
        oldText: preview.beforeText ?? null,
        newText: preview.afterText ?? '',
      }]
      const unchanged = preview.beforeText !== null && preview.beforeText === preview.afterText
      const stats = unchanged ? { added: 0, removed: 0 } : readDiffStats(diffs)

      return h('div', { className: 'cvk-diff-box' },
        h('div', { className: 'cvk-diff-head' },
          h('span', { className: 'cvk-diff-meta' },
            renderTag(td(modeMeta.key), modeMeta.tone),
            !preview.exists && renderTag(td('newFileTag'), 'success'),
            h('code', { className: 'cv-hint cvk-diff-uri' }, preview.uri)),
          !unchanged && h('span', { className: 'cvk-diff-stats', 'aria-label': `+${stats.added} -${stats.removed}` },
            h('span', { className: 'cv-stat-add' }, `+${stats.added}`),
            h('span', { className: 'cv-stat-del' }, `−${stats.removed}`))),
        unchanged
          ? h('p', { className: 'cv-muted' }, td('noDiffChanges'))
          : (DiffBlock
            ? h(DiffBlock, { diffs, labels: diffLabels, maxLines: 12, className: 'cvk-diff-block' })
            : h('pre', { className: 'cv-pre' }, preview.afterText)))
    }

    function RestoreDiffPreview({ active, revision, dirty, op, td }) {
      const DiffBlock = primitives?.DiffBlock
      const diffLabels = React.useMemo(() => buildDiffLabels(td), [td])
      const [openDiff, setOpenDiff] = React.useState(true)
      const [state, setState] = React.useState({ loading: true, data: null, error: '' })

      React.useEffect(() => {
        if (!active?.path) return undefined
        let alive = true
        setState({ loading: true, data: null, error: '' })
        op({ action: 'compare', path: active.path, fromRevision: active.revision, toRevision: revision })
          .then(data => { if (alive) setState({ loading: false, data, error: '' }) })
          .catch(err => { if (alive) setState({ loading: false, data: null, error: err?.message || td('diffLoadError') }) })
        return () => { alive = false }
      }, [active?.path, active?.revision, revision, op, td])

      const data = state.data
      const diffs = data
        ? [{ path: active.relativePath || active.name, oldText: data.fromSource ?? '', newText: data.toSource ?? '' }]
        : []
      const unchanged = Boolean(data && data.fromSource === data.toSource)
      const stats = data ? (unchanged ? { added: 0, removed: 0 } : readDiffStats(diffs, data.stats)) : null

      return h('div', { className: 'cv cv-form cvk-restore-box' },
        active?.relativePath && h('code', { className: 'cv-hint' }, active.relativePath),
        dirty && h('p', { className: 'cv-warn' }, td('restoreDraftWarn')),
        state.loading
          ? h('p', { className: 'cv-muted', role: 'status' }, td('loadingDiff'))
          : state.error
            ? h('p', { className: 'cv-warn', role: 'alert' }, state.error)
            : data && h('div', { className: 'cvk-diff-box' },
              h('div', { className: 'cvk-diff-head' },
                h('span', { className: 'cvk-diff-meta' },
                  h('span', { className: 'cvk-rev-pair' }, `v${active.revision} → v${revision}`),
                  stats && h('span', { className: 'cvk-diff-stats', 'aria-label': `+${stats.added} -${stats.removed}` },
                    h('span', { className: 'cv-stat-add' }, `+${stats.added}`),
                    h('span', { className: 'cv-stat-del' }, `−${stats.removed}`))),
                !unchanged && h('button', {
                  type: 'button',
                  className: 'cvk-diff-toggle',
                  'aria-expanded': openDiff,
                  onClick: () => setOpenDiff(v => !v),
                },
                h('span', null, td(openDiff ? 'hideDiff' : 'showDiff')),
                ic(openDiff ? 'ChevronUp' : 'ChevronDown', openDiff ? '▴' : '▾', 12))),
              unchanged
                ? h('p', { className: 'cv-muted' }, td('noDiffChanges'))
                : openDiff && (DiffBlock
                  ? h(DiffBlock, { diffs, labels: diffLabels, maxLines: 10, className: 'cvk-diff-block' })
                  : h('pre', { className: 'cv-pre' }, data.toSource ?? ''))))
    }

    function CanvasBridgeModals({ lightbox, jsonInspect, onCloseLightbox, onCloseJson, t }) {
      const td = useTd(t)
      const ImageLightbox = primitives?.ImageLightbox
      const Modal = primitives?.Modal
      const JsonTree = primitives?.JsonTree
      const Button = primitives?.Button
      const jsonLabels = React.useMemo(() => buildJsonLabels(td), [td])
      return h(React.Fragment, null,
        lightbox && ImageLightbox
          ? h(ImageLightbox, {
            src: lightbox.src,
            alt: lightbox.alt || '',
            labels: { dialog: td('lightboxDialog'), close: td('close') },
            onClose: onCloseLightbox,
          })
          : null,
        jsonInspect && Modal
          ? h(Modal, {
            open: true,
            title: jsonInspect.title || td('jsonTitle'),
            closeLabel: td('close'),
            className: 'cv cvk-json-modal',
            contentClassName: 'cvk-json-modal-body',
            onClose: onCloseJson,
            footer: Button
              ? h(Button, { variant: 'primary', size: 'sm', onClick: onCloseJson }, td('close'))
              : h('button', { type: 'button', onClick: onCloseJson }, td('close')),
          },
          JsonTree
            ? h('div', { className: 'cvk-json-box' },
              h(JsonTree, {
                data: jsonInspect.data && typeof jsonInspect.data === 'object' ? jsonInspect.data : { value: jsonInspect.data },
                label: jsonInspect.title || td('jsonTitle'),
                expandTopLevel: true,
                copyable: true,
                labels: jsonLabels,
              }))
            : h('pre', { className: 'cv-pre' }, JSON.stringify(jsonInspect.data, null, 2)))
          : null)
    }

    function CanvasDockWorkspace({
      active,
      canvases,
      focusHistorySeq,
      renderPreview,
      renderSource,
      renderHistory,
      renderInspect,
      t,
    }) {
      const td = useTd(t)
      const DockController = dockkit?.DockController
      const DockLayout = dockkit?.DockLayout
      const dockPaneCount = dockkit?.dockPaneCount
      const rootRef = React.useRef(null)
      const [wideEnough, setWideEnough] = React.useState(true)
      const [fallbackRight, setFallbackRight] = React.useState('source')
      const initSplitRef = React.useRef(false)
      const lastFocusSeqRef = React.useRef(0)

      const [controller] = React.useState(() => {
        if (typeof DockController !== 'function') return null
        let seq = 0
        const ctrl = new DockController({
          makeInitialTab: id => ({ id, kind: 'preview', contentId: 'preview', title: t('preview') }),
          makePaneTab: id => {
            const kinds = ['source', 'history', 'inspect']
            const kind = kinds[seq++ % kinds.length]
            return { id, kind, contentId: `${kind}:${seq}`, title: t(kind) }
          },
          mode: 'push',
        })
        ctrl.setExpanded(true)
        return ctrl
      })

      React.useEffect(() => {
        if (!focusHistorySeq || focusHistorySeq === lastFocusSeqRef.current) return
        lastFocusSeqRef.current = focusHistorySeq
        if (!controller) {
          setFallbackRight('history')
          return
        }
        const state = controller.getSnapshot()?.state
        const tabs = Object.values(state?.tabs ?? {})
        const existing = tabs.find(tab => tab?.kind === 'history')
        if (existing) {
          controller.focusTab(existing.id)
          return
        }
        let targetPaneId
        const panes = state?.panes ?? {}
        for (const pane of Object.values(panes)) {
          if (pane?.host !== 'dock') continue
          const hasOnlyPreview = pane.tabs.length > 0 && pane.tabs.every(tid => state.tabs[tid]?.kind === 'preview')
          if (!hasOnlyPreview) {
            targetPaneId = pane.id
            break
          }
        }
        controller.openContent({
          kind: 'history',
          contentId: 'history',
          title: t('history'),
          ...(targetPaneId ? { paneId: targetPaneId } : {}),
        })
      }, [controller, focusHistorySeq, t])

      React.useLayoutEffect(() => {
        const el = rootRef.current
        if (!el) return undefined
        const sync = () => {
          const w = el.clientWidth
          if (w <= 0) return
          const ok = w >= 560
          setWideEnough(ok)
          if (!initSplitRef.current && controller) {
            initSplitRef.current = true
            if (ok) controller.splitPane()
          }
        }
        sync()
        if (typeof ResizeObserver === 'function') {
          const ro = new ResizeObserver(sync)
          ro.observe(el)
          return () => ro.disconnect()
        }
        return undefined
      }, [controller])

      const snap = React.useSyncExternalStore(
        controller ? controller.subscribe : () => () => {},
        controller ? controller.getSnapshot : () => null,
      )

      React.useEffect(() => {
        if (typeof window === 'undefined') return undefined
        const onDockKeyDown = e => {
          if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return
          if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
          const target = e.target
          if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [contenteditable="true"], .ProseMirror, .xterm, iframe'))) {
            return
          }
          const dockEl = rootRef.current
          if (!dockEl || !dockEl.getClientRects().length) return
          const panelEl = dockEl.closest('.cv') || dockEl.parentElement
          if (!panelEl || panelEl.closest('[inert], [hidden], [aria-hidden="true"]')) return
          const isBehind = primitives?.isBehindModal
          if ((typeof isBehind === 'function' && isBehind(panelEl)) || document.querySelector('[role="dialog"][aria-modal="true"], [data-menu-popup], [role="menu"]')) {
            return
          }
          if (target !== document.body && !panelEl.contains(target)) return
          if (e.key === '/') {
            const searchEl = panelEl.querySelector('.cv-search-field input, input.cv-search-field')
            if (searchEl instanceof HTMLElement && searchEl.getClientRects().length > 0) {
              e.preventDefault()
              searchEl.focus()
              searchEl.select?.()
            }
            return
          }
          const k = e.key.toLowerCase()
          if (k === 'j' || k === 'k') {
            const rows = [...panelEl.querySelectorAll('.cv-list button')]
            if (rows.length === 0) return
            e.preventDefault()
            const activeEl = document.activeElement
            const cur = rows.findIndex(el => el === activeEl || el.contains(activeEl) || el.getAttribute('aria-current') === 'true')
            const step = k === 'j' ? 1 : -1
            const next = cur < 0 ? (step > 0 ? 0 : rows.length - 1) : Math.max(0, Math.min(rows.length - 1, cur + step))
            rows[next]?.focus?.()
            rows[next]?.scrollIntoView?.({ block: 'nearest' })
          }
        }
        window.addEventListener('keydown', onDockKeyDown)
        return () => window.removeEventListener('keydown', onDockKeyDown)
      }, [])

      const labels = React.useMemo(() => ({
        emptyPane: td('emptyPane'),
        splitPane: td('splitPane'),
        splitPaneDisabled: td('splitPaneDisabled'),
        splitPaneNarrow: td('splitPaneNarrow'),
        closeTab: td('closeTab'),
        addTab: td('addTab'),
        dockFloat: td('dockFloat'),
        closeFloat: td('closeFloat'),
        dropZone: {
          center: td('dropCenter'),
          left: td('dropLeft'),
          right: td('dropRight'),
          top: td('dropTop'),
          bottom: td('dropBottom'),
        },
      }), [td])

      const renderTab = React.useCallback(tab => {
        if (tab.kind === 'preview') return h('div', { className: 'cvk-pane-fill' }, renderPreview())
        if (tab.kind === 'source') return h('div', { className: 'cvk-pane-fill' }, renderSource())
        if (tab.kind === 'history') return h('div', { className: 'cvk-pane-fill' }, renderHistory())
        if (tab.kind === 'inspect') return h('div', { className: 'cvk-pane-fill' }, renderInspect())
        return h('div', { className: 'cv-empty' }, td('emptyPane'))
      }, [renderPreview, renderSource, renderHistory, renderInspect, td])

      const renderTabTitle = React.useCallback(tab => {
        const iconName = tab.kind === 'preview'
          ? 'Eye'
          : tab.kind === 'source'
            ? 'Code'
            : tab.kind === 'history'
              ? 'FilesDiff'
              : 'Inspect'
        const label = tab.kind === 'preview' && active?.title
          ? `${t('preview')} · ${active.title}`
          : t(tab.kind)
        return h(React.Fragment, null, h('span', { className: 'cv-ft-icon cvk-tab-ic' }, ic(iconName, '', 13)), label)
      }, [active?.title, t])

      const canSplitNow = Boolean(wideEnough && snap && (typeof dockPaneCount === 'function' ? dockPaneCount(snap.state) < 2 : snap.canSplit))
      const tabCount = snap ? Object.keys(snap.state.tabs).length : 0

      if (!controller || !DockLayout || !snap) {
        return h('div', { ref: rootRef, className: 'cvk-fallback-split' },
          h('div', { className: 'cvk-pane-fill' }, renderPreview()),
          h('div', { className: 'cvk-pane-fill' }, fallbackRight === 'history' ? renderHistory() : renderSource()))
      }

      return h('div', { ref: rootRef, className: 'cvk-dock-root', 'data-canvas-count': canvases?.length ?? 0 },
        h(DockLayout, {
          state: snap.state,
          canSplit: canSplitNow,
          dropZones: 'horizontal',
          canCloseTab: tabId => tabCount > 1 && snap.state.tabs[tabId]?.kind !== 'preview',
          intents: controller,
          labels,
          renderTab,
          renderTabTitle,
          keepMounted: tab => tab.kind === 'preview',
        }))
    }

    const DIR = '.dsh/canvases'
    const EXT = { react: '.canvas.tsx', html: '.canvas.html', svg: '.canvas.svg' }
    const KIND = { react: 'TSX', html: 'HTML', svg: 'SVG' }
    const TEMPLATES = [
      { id: 'starter', kind: 'react', slug: 'overview', key: 'tplStarter' },
      { id: 'repo-radar', kind: 'react', slug: 'repo-radar', key: 'tplRadar' },
      { id: 'html-prototype', kind: 'html', slug: 'prototype', key: 'tplHtml' },
      { id: 'svg-starter', kind: 'svg', slug: 'diagram', key: 'tplSvg' },
    ]
    const EXT_RE = /\.canvas\.(?:tsx|html|svg)$/i
    const stripExt = name => String(name ?? '').trim().replace(EXT_RE, '')
    const slugify = name => stripExt(name).replace(/\.(?:tsx|html|svg)$/i, '').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '').slice(0, 64)
    const extOf = c => String(c.name).match(EXT_RE)?.[0] ?? EXT[c.kind] ?? EXT.react
    const relOf = c => String(c.relativePath ?? '').replace(/\\/g, '/').toLowerCase()
    const isTaken = (canvases, rel) => canvases.some(c => relOf(c) === rel.toLowerCase())
    function pickAvailableName(base, kind, canvases) {
      for (let i = 1; ; i++) {
        const slug = i > 1 ? `${base}-${i}` : base
        if (!isTaken(canvases, `${DIR}/${slug}${EXT[kind] ?? EXT.react}`)) return slug
      }
    }
    const pickName = (tp, canvases) => pickAvailableName(tp.slug, tp.kind, canvases)

    function CanvasUndo({ batch, busy, op, run, t, flash, dismiss }) {
      const td = useTd(t)
      const [conflicts, setConflicts] = React.useState(null)
      const [error, setError] = React.useState(batch.failure)
      React.useEffect(() => {
        const timer = setTimeout(dismiss, Math.max(0, batch.expiresAt - Date.now()))
        return () => clearTimeout(timer)
      }, [batch])
      const restore = asCopy => run(async () => {
        try {
          const result = await op({ action: 'restoreDeleted', undoToken: batch.undoToken, asCopy })
          dismiss()
          flash([t('restored'), asCopy && result.restored.map(path => path.split(/[\\/]/).pop()).join(', ')].filter(Boolean).join(' · '), 'success')
        } catch (err) {
          if (err.code === 'path_conflict') setConflicts(err.conflicts)
          else if (err.code === 'undo_expired') {
            flash(td('undoExpired'), 'error')
            dismiss()
          } else setError(err.message)
        }
      })
      const btn = (label, onClick) => h(primitives?.Button ?? 'button', { size: 'sm', disabled: busy, onClick }, label)
      return h('div', { className: 'cv-notice', role: 'status' },
        h('div', { className: 'cv-row-wrap' }, t('deletedN', { n: batch.n }),
          btn(t('undo'), () => restore(false)), btn(t('close'), dismiss)),
        error && h('div', { className: 'cv-warn', role: 'alert' }, error),
        conflicts && h('div', null,
          h('p', null, td('conflict')),
          h('ul', { className: 'cvk-review' }, conflicts.map(path => h('li', { key: path }, path))),
          btn(td('asCopy'), () => restore(true))))
    }

    function ReviewDestination({ request, busy, onClose, onRunClose, op, flash, openSession, t, td }) {
      const { source, action: act } = request
      const send = act.type === 'sendToSession'
      const payload = React.useMemo(() => send
        ? { targetSessionId: act.sessionId, prompt: act.prompt, mode: act.mode }
        : { taskId: act.taskId }, [act, send])
      const [attempt, retry] = React.useReducer(n => n + 1, 0)
      const [review, setReview] = React.useState(null)
      const [problem, setProblem] = React.useState('')
      React.useEffect(() => {
        let live = true
        setProblem('')
        op({ action: 'resolveTarget', ...payload }).then(data => {
          if (live && data.target && data.confirmation) setReview(data)
          else if (live) setProblem(td('unavailable'))
        }).catch(err => { if (live) setProblem(err.message) })
        return () => { live = false }
      }, [op, payload, attempt, td])
      const title = td(send ? 'sendSessionTitle' : 'triggerSchedTitle')
      const { target, confirmation } = review ?? {}
      if (!target || !confirmation) {
        return h(primitives?.Modal ?? 'div', {
          open: true, title, closeLabel: t('close'), onClose,
          footer: h('div', { className: 'cv cv-foot' },
            h(primitives?.Button ?? 'button', { onClick: onClose }, t('cancel')),
            problem && h(primitives?.Button ?? 'button', { onClick: retry }, t('retry'))),
        }, h('p', { role: problem ? 'alert' : 'status' }, problem || td('loadingTarget')))
      }
      const execute = async () => {
        let result
        try {
          result = await op({ action: act.type, ...payload, confirmation })
          if (!result.ok) throw new Error(td('unavailable'))
        } catch (error) {
          setReview(null)
          const message = error.code === 'target_changed' ? td('changed')
            : error.code === 'schedule_execution_pending' ? td('pending') : error.message
          setProblem(message)
          throw new Error(message, { cause: error })
        }
        const jump = result.sessionId && {
          label: td('jump'),
          onClick: async () => {
            try { await openSession(result.sessionId) } catch (err) { flash(err.message, 'error') }
          },
        }
        flash(td(!send ? 'scheduleTriggered' : result.mode === 'queue' ? 'queued' : 'sessionSent'), 'success', jump)
      }
      const mode = td(send ? target.mode : 'triggerSchedGo')
      return h(CanvasRiskModal, {
        key: attempt, open: true, title,
        description: `${source.title} (${source.relativePath}) → ${td(send ? 'session' : 'task')} · ${mode}`,
        acknowledgeLabel: td(send ? 'ackSendSession' : 'ackTriggerSchedule'),
        confirmLabel: mode,
        busy, onCancel: onClose, onConfirm: onRunClose(execute), t,
      },
      h('div', { className: 'cvk-review' },
        h('strong', null, target.title || target.id),
        target.title && target.title !== target.id && h('div', null, target.id),
        !send && h('div', null, [td(target.targetKind), target.targetTitle, target.targetSessionId, target.agentPreset].filter(Boolean).join(' · ')),
        target.cwd && h('div', null, target.cwd)),
      h('p', null, td('fullText')),
      h('pre', { className: 'cvk-review', tabIndex: 0 }, target.prompt))
    }

    function CanvasDialogs({
      activeDialog,
      active,
      canvases,
      dirty,
      busy,
      setDialog,
      onClose,
      onRunClose,
      onDiscardEdits,
      onDoDelete,
      flash,
      openSession,
      onConfirmAction,
      onCreated,
      onRestored,
      op,
      t,
    }) {
      const td = useTd(t)
      const ModalComp = primitives?.Modal
      const InputComp = primitives?.Input
      const ButtonComp = primitives?.Button
      if (!activeDialog) return null

      if (activeDialog.type === 'delete') {
        const list = activeDialog.targets
        const outside = list.filter(c => activeDialog.visible && !activeDialog.visible.includes(c))
        const desc = list.length === 1
          ? `${td('confirmDelete', { name: list[0].name })} ${td('deleteWarning')}`
          : `${td('confirmDeleteN', { n: list.length })} ${td('deleteWarning')}`
        return h(CanvasRiskModal, {
          open: true,
          title: td('deleteTitle'),
          description: desc,
          acknowledgeLabel: td('ackDelete'),
          confirmLabel: t('delete'),
          busy,
          onCancel: onClose,
          cancelLabel: td('review'),
          onConfirm: () => onDoDelete(list),
          t,
        },
        dirty && list.some(c => c.path === active?.path) && h('p', { className: 'cv-warn' }, td('restoreDraftWarn')),
        outside.length > 0 && h('strong', null, td('outside', { n: outside.length })),
        h('ul', { className: 'cvk-review' }, list.map(c => h('li', { key: c.path },
          h('strong', null, c.title || c.name),
          outside.includes(c) && h('span', { className: 'cv-warn' }, ' · ', td('hidden')),
          h('div', null, c.relativePath || c.name)))))
      }
      if (activeDialog.type === 'resetState') {
        return h(CanvasRiskModal, {
          open: true,
          title: td('resetStateTitle'),
          description: td('resetStateBody'),
          acknowledgeLabel: td('ackResetState'),
          confirmLabel: td('resetState'),
          busy,
          onCancel: onClose,
          onConfirm: onRunClose(() => active && op({ action: 'resetState', path: active.path }), td('stateReset')),
          t,
        })
      }
      if (activeDialog.type === 'action') {
        const act = activeDialog.action
        if (act.type === 'confirmAction') {
          return h(CanvasRiskModal, {
            open: true,
            title: act.title,
            description: act.description || '',
            acknowledgeLabel: act.acknowledgeLabel || td('ackConfirmAction'),
            confirmLabel: act.confirmLabel || td('confirmContinue'),
            busy,
            onCancel: onClose,
            onConfirm: () => onConfirmAction(act),
            t,
          })
        }
        if (act.type === 'patchData') {
          return h(CanvasRiskModal, {
            open: true,
            title: td('patchDataTitle'),
            description: `${td('patchDataBody')} (${act.uri})`,
            acknowledgeLabel: td('ackPatchData'),
            confirmLabel: td('patchDataGo'),
            busy,
            onCancel: onClose,
            onConfirm: onRunClose(() => op({ ...act, action: 'patchData' }), td('dataPatched')),
            t,
          }, h(PatchDataDiffPreview, { act, op, td }))
        }
        return h(ReviewDestination, { request: activeDialog, busy, onClose, onRunClose, op, flash, openSession, t, td })
      }

      if (!ModalComp) return null
      const isForm = activeDialog.type === 'create' || activeDialog.type === 'rename'
      const btn = (label, onClick, tone, disabled) => h(ButtonComp ?? 'button', {
        ...(ButtonComp ? { variant: tone ? 'primary' : 'ghost', size: 'sm' } : { type: 'button' }),
        className: tone === 'danger' ? 'cv-danger-fill' : undefined,
        disabled: busy || disabled,
        onClick,
      }, label)
      const cancel = isForm
        ? btn(t('cancel'), onClose)
        : h(ButtonComp ?? 'button', {
          ...(ButtonComp ? { variant: 'outline', size: 'sm' } : { type: 'button' }),
          disabled: busy,
          'data-modal-autofocus': true,
          onClick: onClose,
        }, t('cancel'))
      const nameField = (value, onChange) => (InputComp
        ? h(InputComp, { value, 'aria-label': td('nameLabel'), 'data-modal-autofocus': true, disabled: busy, onChange: e => onChange(e.target.value) })
        : h('input', { value, 'aria-label': td('nameLabel'), 'data-modal-autofocus': true, disabled: busy, onChange: e => onChange(e.target.value) }))
      const hint = x => h('code', { className: 'cv-hint' }, x)
      const form = (submit, ...children) => h('form', { className: 'cv cv-form', onSubmit: e => { e.preventDefault(); submit() } }, ...children)

      let title = td('discardTitle')
      let description = td('discardBody')
      let body
      let action = btn(td('discardGo'), () => {
        const next = activeDialog.onConfirm
        onDiscardEdits()
        setDialog(null)
        next?.()
      }, 'danger')

      if (activeDialog.type === 'create') {
        const tp = TEMPLATES.find(x => x.id === activeDialog.templateId) ?? TEMPLATES[0]
        const curName = activeDialog.name ?? pickName(tp, canvases)
        const slug = slugify(curName)
        const clash = Boolean(slug) && isTaken(canvases, `${DIR}/${slug}${EXT[tp.kind]}`)
        const ok = Boolean(slug) && !clash
        const submit = () => {
          if (ok) onRunClose(async () => {
            await op({ action: 'create', name: slug, template: tp.id, kind: tp.kind })
            onCreated()
          })()
        }
        title = t('newTitle')
        description = undefined
        body = form(submit,
          h('div', { className: 'cv-chips', role: 'radiogroup', 'aria-label': td('format') }, TEMPLATES.map(x => h('button', {
            key: x.id,
            type: 'button',
            role: 'radio',
            className: 'cv-chip',
            'aria-checked': x.id === tp.id,
            onClick: () => setDialog({ ...activeDialog, templateId: x.id, name: activeDialog.touched ? curName : pickName(x, canvases) }),
          }, h('strong', null, t(x.key)), h('span', null, KIND[x.kind])))),
          nameField(curName, name => setDialog({ ...activeDialog, name, touched: true })),
          hint(`${DIR}/${slug || '…'}${EXT[tp.kind]}`),
          clash && h('p', { className: 'cv-warn', role: 'alert' }, td('nameTaken')))
        action = btn(td('create'), submit, 'primary', !ok)
      } else if (activeDialog.type === 'rename') {
        const c = activeDialog.target
        const ext = extOf(c)
        const slug = slugify(activeDialog.name)
        const rel = relOf(c)
        const next = `${rel.slice(0, rel.length - String(c.name).length)}${slug}${ext}`
        const clash = Boolean(slug) && next.toLowerCase() !== rel && isTaken(canvases, next)
        const ok = Boolean(slug) && !clash && `${slug}${ext}` !== c.name
        const submit = () => { if (ok) onRunClose(() => op({ action: 'rename', path: c.path, name: slug }), td('renamed'))() }
        title = t('rename')
        description = undefined
        body = form(submit,
          nameField(activeDialog.name, name => setDialog({ ...activeDialog, name })),
          hint(`${slug || '…'}${ext}`),
          clash && h('p', { className: 'cv-warn', role: 'alert' }, td('nameTaken')))
        action = btn(t('rename'), submit, 'primary', !ok)
      } else if (activeDialog.type === 'restore') {
        const rev = activeDialog.revision
        title = td('restoreTitle', { n: rev })
        description = td(dirty ? 'restoreBodyDirty' : 'restoreBody', { n: rev })
        body = active ? h(RestoreDiffPreview, { active, revision: rev, dirty, op, td }) : null
        action = btn(td('restore'), onRunClose(async () => {
          if (!active) return
          await op({ action: 'restore', path: active.path, revision: rev })
          onRestored()
        }, t('restored')), 'danger')
      }
      const isRestore = activeDialog.type === 'restore'
      const footer = h('div', { className: 'cv cv-foot' }, cancel, action)
      return h(ModalComp, {
        open: true,
        title,
        description,
        closeLabel: t('close'),
        tone: isForm ? undefined : 'warning',
        className: isRestore ? 'cv cvk-risk-modal' : undefined,
        contentClassName: isRestore ? 'cvk-risk-body' : undefined,
        onClose,
        footer,
      }, body)
    }

    function exportCanvas(canvas, runtime, theme, liveData, utilityCss) {
      const content = canvas.kind === 'html' || canvas.kind === 'svg'
        ? canvas.source
        : (() => {
          const payload = JSON.stringify({
            theme,
            state: canvas.state ?? {},
            data: liveData ?? { files: {}, globs: {}, host: {} },
            code: canvas.compiled ?? '',
          }).replace(/</g, '\\u003c')
          const safeRuntime = String(runtime ?? '').replace(/<\/script/gi, '<\\/script')
          return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${canvas.title}</title><style>${utilityCss}</style></head><body><div id="dsh-canvas-root"></div><script>${safeRuntime}</script><script>(function(){var p=${payload};var noopPort={localOnly:true,postMessage:function(){}};window.__DSH_CANVAS_RUNTIME__.init(noopPort,p.theme,p.state,p.data);var fn=new Function('require','module','exports','React',p.code);window.__DSH_CANVAS_RUNTIME__.mountCanvas(fn,'export');})();</script></body></html>`
        })()
      const ext = canvas.kind === 'svg' ? 'svg' : 'html'
      const blob = new Blob([content], { type: canvas.kind === 'svg' ? 'image/svg+xml;charset=utf-8' : 'text/html;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${stripExt(canvas.name)}.${ext}`
      document.body.append(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }

    function parseCanvasCardSpec(raw, meta) {
      const text = String(raw ?? '').trim()
      if (!text && !meta) return null
      let obj = null
      if (text.startsWith('{')) {
        try {
          const parsed = JSON.parse(text)
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) obj = parsed
        } catch {}
      }
      if (!obj && text) {
        const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
        if (lines.length === 1 && !lines[0].includes(':')) {
          obj = { path: lines[0].replace(/^['"]|['"]$/g, '') }
        } else if (lines.length > 0) {
          const map = {}
          for (const line of lines) {
            const idx = line.indexOf(':')
            if (idx <= 0) continue
            const key = line.slice(0, idx).trim().toLowerCase()
            const val = line.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '')
            if (key) map[key] = val
          }
          if (Object.keys(map).length > 0) obj = map
        }
      }
      if (!obj && typeof meta === 'string' && meta.trim()) {
        obj = { path: meta.trim().replace(/^['"]|['"]$/g, '') }
      }
      const rawPath = String(obj?.path ?? obj?.file ?? obj?.canvas ?? '').trim()
      if (!rawPath || !EXT_RE.test(rawPath)) return null
      const rawHeight = Number(obj?.height)
      const hasHeight = Number.isFinite(rawHeight) && rawHeight > 0
      const height = hasHeight ? Math.min(720, Math.max(80, Math.round(rawHeight))) : 340
      const flRaw = obj?.frameless ?? obj?.bare ?? obj?.minimal
      const chromeRaw = obj?.chrome ?? obj?.shell
      const metaFrameless = typeof meta === 'string' && /(?:^|[\s,;])(?:frameless|bare|minimal|no-?shell)(?:$|[\s,;])/i.test(meta)
      const frameless = metaFrameless
        || flRaw === true
        || String(flRaw).toLowerCase() === 'true'
        || chromeRaw === false
        || String(chromeRaw).toLowerCase() === 'false'
      const expRaw = obj?.expanded ?? obj?.open ?? obj?.preview
      const expanded = expRaw === undefined
        ? frameless
        : (expRaw === true || String(expRaw).toLowerCase() === 'true')
      return {
        path: rawPath,
        title: typeof obj?.title === 'string' ? obj.title.trim() : '',
        summary: typeof obj?.summary === 'string' ? obj.summary.trim() : (typeof obj?.description === 'string' ? obj.description.trim() : ''),
        height,
        hasHeight,
        frameless,
        expanded,
      }
    }

    function inferCanvasKind(filePath) {
      const lower = String(filePath ?? '').toLowerCase()
      if (lower.endsWith('.canvas.html')) return 'html'
      if (lower.endsWith('.canvas.svg')) return 'svg'
      return 'react'
    }

    function CanvasInlineCard({
      code,
      meta,
      children,
      sessionId,
      cwd,
      scheme,
      bridge,
      openSidebar,
      openResource,
      resolvePath,
      t,
    }) {
      const td = useTd(t)
      const spec = React.useMemo(() => parseCanvasCardSpec(code, meta), [code, meta])
      const [expanded, setExpanded] = React.useState(() => Boolean(spec?.expanded))
      const [showCode, setShowCode] = React.useState(false)
      const [fullscreen, setFullscreen] = React.useState(false)
      const [loading, setLoading] = React.useState(false)
      const [error, setError] = React.useState('')
      const [detail, setDetail] = React.useState(null)
      const [runtimeErr, setRuntimeErr] = React.useState('')
      const [measuredHeight, setMeasuredHeight] = React.useState(0)
      const [attempt, retry] = React.useReducer(n => n + 1, 0)
      const [lightbox, setLightbox] = React.useState(null)
      const [jsonInspect, setJsonInspect] = React.useState(null)
      const [toast, setToast] = React.useState(null)
      const toastSeqRef = React.useRef(0)

      const resolvedPath = React.useMemo(() => {
        if (!spec?.path) return ''
        return typeof resolvePath === 'function' ? (resolvePath(spec.path) || spec.path) : spec.path
      }, [spec?.path, resolvePath])

      const effectiveCwd = React.useMemo(() => {
        if (cwd) return cwd
        if (resolvedPath.startsWith('/')) {
          const idx = resolvedPath.indexOf('/.dsh/canvases/')
          if (idx > 0) return resolvedPath.slice(0, idx)
        }
        return ''
      }, [cwd, resolvedPath])

      const needsDetail = Boolean(spec && !showCode && (expanded || fullscreen))

      React.useEffect(() => {
        if (!needsDetail || !bridge?.fetchDetail || !resolvedPath) return undefined
        if (detail && (detail.path === resolvedPath || detail.relativePath === spec.path) && attempt === 0) return undefined
        let alive = true
        setLoading(true)
        setError('')
        setRuntimeErr('')
        void bridge.fetchDetail({
          ...(effectiveCwd ? { cwd: effectiveCwd } : {}),
          ...(sessionId ? { sessionId } : {}),
          path: resolvedPath,
        }).then(
          rec => { if (alive) { setDetail(rec); setLoading(false) } },
          err => {
            if (alive) {
              setDetail(null)
              setError(String(err?.message || td('cardLoadFailed')))
              setLoading(false)
              setFullscreen(false)
              setExpanded(true)
            }
          },
        )
        return () => { alive = false }
      }, [needsDetail, bridge, resolvedPath, spec?.path, effectiveCwd, sessionId, attempt, td])

      const flash = React.useCallback((text, tone, action) => {
        setToast({ id: ++toastSeqRef.current, text, tone, action })
      }, [])

      const handleHeight = React.useCallback(next => {
        if (!Number.isFinite(next) || next <= 0) return
        setMeasuredHeight(Math.min(960, Math.max(60, Math.ceil(next))))
      }, [])

      if (!spec) return children

      const Button = primitives?.Button
      const Tag = primitives?.Tag
      const StateDot = primitives?.StateDot
      const FileTypeIcon = primitives?.FileTypeIcon
      const PathLabel = primitives?.PathLabel
      const Tooltip = primitives?.Tooltip
      const ToastComp = primitives?.Toast
      const baseName = spec.path.split('/').pop() || spec.path
      const displayTitle = spec.title || detail?.title || stripExt(baseName) || baseName
      const kindKey = detail?.kind || inferCanvasKind(spec.path)
      const kindBadge = KIND[kindKey] ?? KIND.react
      const hasErr = Boolean(error || runtimeErr || detail?.errorCount > 0)

      const handleAction = async action => {
        if (!action || typeof action !== 'object') return
        if ((action.type === 'openFile' || action.type === 'previewDocument') && typeof action.path === 'string' && typeof openResource === 'function') {
          const openOpts = {}
          if (action.destination === 'sidebar' || action.destination === 'float') openOpts.destination = action.destination
          if (Number.isInteger(action.line)) {
            openOpts.params = { line: action.line, ...(Number.isInteger(action.column) ? { column: action.column } : {}) }
          }
          openResource(action.path, Object.keys(openOpts).length ? openOpts : undefined)
        } else if (action.type === 'previewImage' && typeof action.src === 'string') {
          const src = action.src.trim()
          if (/^(?:data:image\/|https?:\/\/)/i.test(src)) setLightbox({ src, alt: String(action.alt ?? '') })
        } else if (action.type === 'inspectJson') {
          setJsonInspect({ title: String(action.title ?? ''), data: action.data })
        } else if (action.type === 'showToast' && typeof action.text === 'string') {
          flash(action.text.slice(0, 240), action.tone === 'warning' ? 'warning' : 'success')
        } else if (action.type === 'copyText' || action.type === 'askInChat') {
          const ask = action.type === 'askInChat'
          const value = ask ? action.prompt : action.text
          if (typeof value !== 'string') return
          let copied = false
          try { copied = await primitives?.writeClipboard?.(value) } catch {}
          if (copied) flash(t(ask ? 'paste' : 'actionNotice'), 'success')
          else flash(td('copyFailed'), 'error', { label: t('retry'), onClick: () => handleAction(action) })
        } else if (action.type === 'openCanvas' && typeof action.path === 'string') {
          openSidebar?.(action.path)
        }
      }

      const queryCanvasData = subs => bridge.queryData({
        ...(effectiveCwd ? { cwd: effectiveCwd } : {}),
        ...(sessionId ? { sessionId } : {}),
        path: detail?.path || resolvedPath,
        subscriptions: subs,
      })

      const tipWrap = (label, node) => (Tooltip && React.isValidElement(node)
        ? h(Tooltip, { label, side: 'top', portal: true }, node)
        : node)

      const iconBtn = (label, iconName, fallback, onClick, active = false) => tipWrap(label,
        Button
          ? h(Button, {
            variant: 'ghost',
            size: 'sm',
            className: active ? 'cv-icon is-active' : 'cv-icon',
            icon: ic(iconName, fallback, 14),
            'aria-label': label,
            'aria-pressed': active || undefined,
            title: Tooltip ? undefined : label,
            onClick,
          })
          : h('button', {
            type: 'button',
            className: active ? 'cv-icon is-active' : 'cv-icon',
            'aria-label': label,
            'aria-pressed': active || undefined,
            title: label,
            onClick,
          }, ic(iconName, fallback, 14)))

      const actBtn = (label, iconName, fallback, variant, onClick, secondary = false) => {
        const cls = secondary ? 'cvk-act-sec' : undefined
        const content = secondary ? h('span', { className: 'cvk-act-lbl' }, label) : label
        const node = Button
          ? h(Button, {
            variant,
            size: 'sm',
            className: cls,
            icon: ic(iconName, fallback, 13),
            'aria-label': secondary ? label : undefined,
            title: secondary && !Tooltip ? label : undefined,
            onClick,
          }, content)
          : h('button', {
            type: 'button',
            className: cls ? `cv-fallback-btn ${cls}` : 'cv-fallback-btn',
            'aria-label': secondary ? label : undefined,
            title: secondary ? label : undefined,
            onClick,
          }, ic(iconName, fallback, 13), content)
        return secondary ? tipWrap(label, node) : node
      }

      const frameHeight = spec.frameless && !spec.hasHeight && measuredHeight > 0 ? measuredHeight : spec.height

      const frameBody = h('div', { className: spec.frameless ? 'cvk-card-body is-frameless' : 'cvk-card-body', 'data-text-interaction-exclude': '' },
        loading && h('div', { className: 'cvk-card-status', role: 'status' },
          StateDot && h(StateDot, { state: 'ongoing', size: 8 }),
          h('span', null, t('loadingRuntime'))),
        !loading && error && h('div', { className: 'cvk-card-err', role: 'alert' },
          h('span', { className: 'cvk-card-err-text' }, error),
          actBtn(td('cardRetry'), 'Refresh', '↻', 'ghost', () => retry())),
        !loading && !error && runtimeErr && h('div', { className: 'cvk-card-err', role: 'alert' },
          h('span', { className: 'cvk-card-err-text' }, `${t('runtimeError')}: ${runtimeErr}`)),
        !loading && !error && detail && bridge?.Sandbox && h('div', { className: spec.frameless ? 'cvk-card-frame is-frameless' : 'cvk-card-frame', style: { height: frameHeight } },
          h(bridge.Sandbox, {
            canvas: detail,
            scheme,
            visible: true,
            frameless: spec.frameless,
            queryData: queryCanvasData,
            onAction: handleAction,
            onRuntimeError: setRuntimeErr,
            onHeight: spec.frameless ? handleHeight : undefined,
            t,
          })))

      return h('section', { className: spec.frameless && !showCode ? 'cv cvk-card is-frameless' : 'cv cvk-card', 'aria-label': displayTitle },
        !(spec.frameless && !showCode) && h('header', { className: 'cvk-card-head', 'data-text-interaction-exclude': '' },
          h('div', { className: 'cvk-card-info' },
            FileTypeIcon
              ? h(FileTypeIcon, { path: spec.path, size: 15, className: 'cv-ft-icon' })
              : h('span', { className: 'cv-ft-icon' }, ic('Layers', '◫', 15)),
            h('span', { className: 'cvk-card-title cv-ellipsis', title: displayTitle }, displayTitle),
            Tag
              ? h(Tag, { tone: 'neutral' }, kindBadge)
              : h('span', { className: 'cv-pill', 'data-tone': 'neutral' }, kindBadge),
            hasErr && (StateDot ? h(StateDot, { state: 'error', size: 7 }) : h('span', { className: 'cv-err-dot', 'aria-hidden': 'true' }))),
          h('div', { className: 'cvk-card-actions' },
            !showCode && actBtn(
              td(expanded ? 'cardHidePreview' : 'cardShowPreview'),
              expanded ? 'EyeOff' : 'Eye',
              expanded ? '−' : '◉',
              expanded ? 'outline' : 'primary',
              () => setExpanded(v => !v),
              expanded,
            ),
            actBtn(
              td('cardOpenSidebar'),
              'RightUp',
              '↗',
              'outline',
              () => openSidebar?.(detail?.path || resolvedPath),
              true,
            ),
            !showCode && iconBtn(td('cardFullscreen'), 'Fullscreen', '⤢', () => setFullscreen(true)),
            showCode
              ? actBtn(td('cardView'), 'Eye', '◉', 'primary', () => setShowCode(false))
              : iconBtn(td('cardSource'), 'Code', '</>', () => setShowCode(true), false))),
        !(spec.frameless && !showCode) && !showCode && h('div', { className: 'cvk-card-sub', 'data-text-interaction-exclude': '' },
          PathLabel
            ? h(PathLabel, { path: spec.path, className: 'cvk-card-path' })
            : h('span', { className: 'cvk-card-path cv-ellipsis', title: spec.path }, spec.path),
          spec.summary && h('span', { className: 'cvk-card-summary', title: spec.summary }, spec.summary)),
        spec.frameless && !showCode && h('div', { className: 'cvk-float-acts', 'data-text-interaction-exclude': '' },
          iconBtn(td('cardOpenSidebar'), 'RightUp', '↗', () => openSidebar?.(detail?.path || resolvedPath)),
          iconBtn(td('cardFullscreen'), 'Fullscreen', '⤢', () => setFullscreen(true)),
          iconBtn(td('cardSource'), 'Code', '</>', () => setShowCode(true), false)),
        showCode
          ? h('div', { className: 'cvk-card-code' }, children)
          : expanded && frameBody,
        fullscreen && detail && bridge?.Sandbox && h(CanvasFullscreenModal, {
          canvas: detail,
          renderFrame: onClose => h(bridge.Sandbox, {
            canvas: detail,
            scheme,
            visible: true,
            queryData: queryCanvasData,
            onAction: handleAction,
            onRuntimeError: setRuntimeErr,
            onEscape: onClose,
            t,
          }),
          onClose: () => setFullscreen(false),
          t,
        }),
        (lightbox || jsonInspect) && h(CanvasBridgeModals, {
          lightbox,
          jsonInspect,
          onCloseLightbox: () => setLightbox(null),
          onCloseJson: () => setJsonInspect(null),
          t,
        }),
        toast && !ToastComp && h('div', { role: 'status' }, toast.text,
          toast.action && actBtn(toast.action.label, 'Refresh', '↻', 'ghost', toast.action.onClick)),
        toast && ToastComp && h(ToastComp, {
          key: `cvk-card-toast-${toast.id}`,
          text: toast.text,
          tone: toast.tone,
          actions: toast.action ? [toast.action] : undefined,
          onDone: () => setToast(null),
        }))
    }

    return {
      CanvasSourceView,
      CanvasUndo,
      CanvasInspectView,
      CanvasFullscreenModal,
      CanvasRiskModal,
      CanvasBridgeModals,
      CanvasDockWorkspace,
      CanvasDialogs,
      CanvasInlineCard,
      buildJsonLabels,
      exportCanvas,
    }
  },
  meta: () => ({
    stylesheets: {
      'client.dock.css': { text: () => `.cvk-dock-root{display:flex;flex:1 1 0;min-height:0;min-width:0;position:relative;--dsh-dockkit-strip-inline-start:10px}.cvk-dock-root [data-dockkit-host=dock][data-dockkit-column='0']{--dsh-dockkit-strip-inline-start:10px;border-left:0}.cvk-dock-root :is([data-dockkit-strip],[data-dockkit-tab]){box-sizing:content-box}.cvk-pane-fill{display:flex;flex-direction:column;flex:1 1 0;min-height:0;min-width:0;height:100%;overflow:hidden}.cvk-fallback-split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);flex:1 1 0;min-height:0;min-width:0;gap:1px;background:var(--dsw-alias-border-l1)}.cvk-fallback-split>.cvk-pane-fill{background:var(--dsw-alias-bg-base)}.cvk-tab-ic{display:inline-flex;margin-right:5px}.cvk-json-box{border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-card-fill);overflow:hidden;max-height:420px;display:flex;flex-direction:column}.cvk-json-box>*{min-height:0}.cvk-json-modal-body,.cvk-risk-body{min-height:0;overflow-y:auto}.cv.cvk-fs-modal{width:min(1440px,100%);height:100%;max-height:100%;padding:0;gap:0;background:var(--dsw-alias-bg-base)}.cv.cvk-json-modal{width:min(680px,100%);max-height:100%}.cv.cvk-risk-modal{width:min(640px,100%);max-height:100%}.cvk-review{overflow-wrap:anywhere;white-space:pre-wrap;max-height:32vh;overflow:auto;user-select:text}.cvk-review li+li{margin-top:6px}.cvk-risk-ack{margin-top:10px}.cvk-risk-ack-fallback{display:flex;align-items:flex-start;gap:8px;margin-top:10px;font-size:13px;cursor:pointer}.cvk-restore-box{gap:8px}.cvk-diff-box{display:flex;flex-direction:column;gap:8px;min-width:0}.cvk-diff-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;font-variant-numeric:tabular-nums}.cvk-diff-meta{display:inline-flex;align-items:center;gap:6px;min-width:0;flex-wrap:wrap}.cvk-diff-uri{word-break:break-all}.cvk-rev-pair{font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:12px;font-weight:500;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary)}.cvk-diff-stats{display:inline-flex;align-items:center;gap:6px;font-size:12px;font-weight:500;font-variant-numeric:tabular-nums}.cvk-diff-toggle{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border-radius:var(--dsw-radius-sm);border:0;background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-secondary);font-size:11.5px;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}.cvk-diff-toggle:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}.cvk-diff-block{max-width:100%}.cvk-fs-shell{display:flex;flex-direction:column;flex:1 1 0;min-height:0;min-width:0;height:100%}.cvk-fs-viewport{position:relative;display:flex;flex-direction:column;flex:1 1 0;min-height:0;min-width:0;overflow:hidden}.cvk-fs-body{position:relative;flex:1 1 0;min-height:0;overflow:auto}.cvk-fs-stage{display:flex;flex-direction:column;flex:1 1 0;min-height:100%;height:100%}.cvk-fs-path{max-width:260px;font-size:11.5px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}.cvk-fs-fallback{position:fixed;inset:0;z-index:1000;display:flex;flex-direction:column;background:var(--dsw-alias-bg-base)}.cvk-card{position:relative;margin:12px 0;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-card-fill);overflow:hidden;container-type:inline-size}.cvk-card.is-frameless{margin:8px 0;border:0;border-radius:0;background:transparent;overflow:visible}.cvk-float-acts{position:absolute;top:4px;right:4px;z-index:7;display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l1);opacity:0;pointer-events:none;transition:opacity 120ms ease}.cvk-card.is-frameless:focus-within>.cvk-float-acts{opacity:1;pointer-events:auto}.cvk-card-body.is-frameless{border-top:0;background:transparent}.cvk-card-frame.is-frameless{min-height:60px}@media (hover:hover){.cvk-card.is-frameless:hover>.cvk-float-acts{opacity:1;pointer-events:auto}}@media (hover:none){.cvk-float-acts{opacity:.78;pointer-events:auto}}@media (prefers-reduced-motion:reduce){.cvk-dock-root *,.cvk-card *,.cvk-float-acts{transition:none!important;animation:none!important}}.cvk-card-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:8px 10px 8px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-markdown-code-block-banner)}.cvk-card-info{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 240px;overflow:hidden}.cvk-card-title{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary)}.cvk-card-actions{display:inline-flex;align-items:center;gap:4px;flex:none;flex-wrap:wrap}@container (max-width:560px){.cvk-card-actions .cvk-act-lbl{display:none}.cvk-card-actions .cvk-act-sec.cvk-act-sec{min-width:28px;padding:0 7px;gap:0;justify-content:center}}.cvk-card-sub{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;padding:6px 12px;font-size:12px;line-height:18px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary)}.cvk-card-path{max-width:100%;font-size:11.5px;color:var(--dsw-alias-label-tertiary)}.cvk-card-summary{min-width:0;color:var(--dsw-alias-label-secondary)}.cvk-card-body{display:flex;flex-direction:column;border-top:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}.cvk-card-frame{display:flex;flex-direction:column;width:100%;min-height:180px;overflow:hidden}.cvk-card-status{display:flex;align-items:center;justify-content:center;gap:8px;padding:24px 16px;font-size:12px;color:var(--dsw-alias-label-tertiary)}.cvk-card-err{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;font-size:12px;color:var(--dsw-alias-state-error-primary);background:var(--dsw-alias-interactive-bg-hover-danger)}.cvk-card-err-text{min-width:0;overflow-wrap:anywhere}.cvk-card-code .md-code-block{margin:0!important;border-radius:0!important}.cvk-card-code [data-code-block-banner],.cvk-card-code .md-code-block>div:has(>[data-code-block-banner]){display:none!important}@media (hover:hover){.cvk-diff-toggle:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}@media (max-width:600px){[role="presentation"]:has(> .cvk-fs-modal){padding:max(calc(8px + env(safe-area-inset-top)),var(--dsh-frame-overlay-top,8px)) 8px calc(8px + env(safe-area-inset-bottom))}.cvk-fs-path{display:none}}` },
    },
  }),
})
