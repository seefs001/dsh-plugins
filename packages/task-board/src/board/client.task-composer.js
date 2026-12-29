import {
  Button,
  Checkbox,
  IconCloseOutlineRegular,
  IconSparkleRegular,
  Modal,
  SegmentedTabs,
  TextShimmer,
} from '@deepseek-ai/dsh-client-ui-primitives'
import { PRIORITY_ORDER, React, h } from './client.constants.js'
import {
  IconImageGlyph,
  KeyHint,
  PriorityIcon,
  StageIcon,
  extractClipboardImageFiles,
  extractTaskAssetUrls,
  isComposingEvent,
  labelsForProject,
  stagesForProject,
} from './client.helpers.js'

export function registerBoardTaskComposer(tb) {
  const { store, t, tf, activeLang, displayStageName, displayProjectName, wrapTip } = tb

  function KickoffTemplateEditor({
    state,
    task = null,
    projectId = '',
    cwd = '',
    skills: externalSkills = null,
    compact = false,
    disabled = false,
    onSaved,
    onCancel,
    showToast,
  }) {
    tb.useLocale()
    const lang = activeLang()
    const savedTemplate = tb.normalizeKickoffTemplate(state?.settings?.kickoffPromptTemplate)
    const fallbackTemplate = tb.defaultKickoffTemplate(lang)
    const [draft, setDraft] = React.useState(() => savedTemplate || fallbackTemplate)
    const syncedRef = React.useRef({ saved: savedTemplate, fallback: fallbackTemplate })
    const [localSkills, setLocalSkills] = React.useState([])
    const [moreVars, setMoreVars] = React.useState(false)
    const [previewOpen, setPreviewOpen] = React.useState(false)
    const [saving, setSaving] = React.useState(false)
    const [error, setError] = React.useState('')
    const taRef = React.useRef(null)
    const taId = React.useId()

    React.useEffect(() => {
      const prev = syncedRef.current
      if (prev.saved === savedTemplate && prev.fallback === fallbackTemplate) return
      const prevBaseline = prev.saved || prev.fallback
      syncedRef.current = { saved: savedTemplate, fallback: fallbackTemplate }
      setDraft(cur => (tb.normalizeKickoffTemplate(cur) === prevBaseline ? (savedTemplate || fallbackTemplate) : cur))
    }, [savedTemplate, fallbackTemplate])

    React.useEffect(() => {
      if (Array.isArray(externalSkills)) return undefined
      let alive = true
      void tb.fetchAvailableSkills({ projectId, cwd }).then(list => {
        if (alive) setLocalSkills(list)
      })
      return () => { alive = false }
    }, [externalSkills, projectId, cwd])

    const skills = Array.isArray(externalSkills) ? externalSkills : localSkills
    const normalizedDraft = tb.normalizeKickoffTemplate(draft)
    const effectiveBaseline = savedTemplate || fallbackTemplate
    const isDirty = normalizedDraft !== effectiveBaseline
    const isCustom = Boolean(savedTemplate)
    const isBusy = disabled || saving

    const insertToken = token => {
      if (isBusy) return
      const el = taRef.current
      const start = el ? (el.selectionStart ?? draft.length) : draft.length
      const end = el ? (el.selectionEnd ?? draft.length) : draft.length
      const next = draft.slice(0, start) + token + draft.slice(end)
      const nextPos = start + token.length
      setDraft(next)
      requestAnimationFrame(() => {
        const cur = taRef.current
        if (cur) {
          cur.focus()
          cur.setSelectionRange(nextPos, nextPos)
        }
      })
    }

    const triggerSlash = () => {
      const el = taRef.current
      if (!el || isBusy) return
      const start = el.selectionStart ?? draft.length
      const end = el.selectionEnd ?? draft.length
      const needSpace = start > 0 && !/[\s\n]/.test(draft[start - 1])
      const ins = needSpace ? ' /' : '/'
      const next = draft.slice(0, start) + ins + draft.slice(end)
      const nextPos = start + ins.length
      setDraft(next)
      requestAnimationFrame(() => {
        el.focus()
        el.setSelectionRange(nextPos, nextPos)
        el.dispatchEvent(new Event('click', { bubbles: true }))
      })
    }

    const saveTemplate = async () => {
      if (isBusy || !isDirty) return
      const nextValue = !normalizedDraft || (!isCustom && normalizedDraft === fallbackTemplate)
        ? ''
        : normalizedDraft
      setSaving(true)
      setError('')
      try {
        await store.operate({ action: 'update_settings', kickoffPromptTemplate: nextValue })
        syncedRef.current = { saved: nextValue, fallback: fallbackTemplate }
        setDraft(nextValue || fallbackTemplate)
        showToast?.(nextValue ? t('kickoffTplSaved') : t('kickoffTplResetDone'))
        onSaved?.(nextValue)
      } catch (err) {
        setError(tb.formatOpError ? tb.formatOpError(err) : String(err?.message ?? err))
      } finally {
        setSaving(false)
      }
    }

    const [confirmResetOpen, setConfirmResetOpen] = React.useState(false)

    const resetTemplate = async () => {
      if (isBusy) return
      if (!isCustom) {
        setDraft(fallbackTemplate)
        setError('')
        return
      }
      setSaving(true)
      setError('')
      try {
        await store.operate({ action: 'update_settings', kickoffPromptTemplate: '' })
        syncedRef.current = { saved: '', fallback: fallbackTemplate }
        setDraft(fallbackTemplate)
        showToast?.(t('kickoffTplResetDone'))
        onSaved?.('')
      } catch (err) {
        setError(tb.formatOpError ? tb.formatOpError(err) : String(err?.message ?? err))
      } finally {
        setSaving(false)
      }
    }

    const requestResetTemplate = () => {
      if (isBusy) return
      if (draft !== fallbackTemplate) {
        setConfirmResetOpen(true)
        return
      }
      void resetTemplate()
    }

    const visibleVars = moreVars
      ? [...tb.KICKOFF_PRIMARY_VARS, ...tb.KICKOFF_EXTRA_VARS]
      : tb.KICKOFF_PRIMARY_VARS

    const previewText = React.useMemo(
      () => (previewOpen ? tb.buildKickoffPreview(state, draft, task) : ''),
      [previewOpen, state, draft, task],
    )

    return h('div', { className: `tbp-tpl-card${compact ? ' is-compact' : ''}` },
      h('div', { className: 'tbp-tpl-head' },
        h('div', { className: 'tbp-tpl-head-row' },
          h('strong', null, t('kickoffTplTitle')),
          h('span', { className: `tbp-tpl-badge${isCustom ? ' is-custom' : ''}` },
            isCustom ? t('kickoffTplCustomBadge') : t('kickoffTplDefaultBadge'))),
        !compact ? h('span', { className: 'tbp-tpl-sub' }, t('kickoffTplHint')) : null),
      h('div', { className: 'tbp-tpl-vars', role: 'group', 'aria-label': t('kickoffTplVarsLabel') },
        visibleVars.map(varKey => wrapTip(`{{${varKey}}}`, h('button', {
          key: varKey,
          type: 'button',
          className: 'tbp-tpl-var-chip',
          disabled: isBusy,
          onMouseDown: e => e.preventDefault(),
          onClick: () => insertToken(`{{${varKey}}}`),
        }, t(`tplVar_${varKey}`)))),
        h('button', {
          type: 'button',
          className: 'tbp-tpl-var-chip is-toggle',
          disabled: isBusy,
          onClick: () => setMoreVars(v => !v),
        }, moreVars ? t('kickoffTplLessVars') : `+ ${t('kickoffTplMoreVars')}`)),
      h('div', { className: 'tbp-composer-box' },
        h(tb.SkillComposerTextarea, {
          id: taId,
          textareaRef: taRef,
          value: draft,
          disabled: isBusy,
          ariaLabel: t('kickoffTplTitle'),
          placeholder: t('kickoffTplPlaceholder'),
          skills,
          minHeight: compact ? 104 : 132,
          maxHeight: compact ? 220 : 300,
          onChange: setDraft,
          onSubmit: () => void saveTemplate(),
        }),
        h('div', { className: 'tbp-composer-bar' },
          h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
            skills.length > 0 ? h('button', {
              type: 'button',
              className: 'tbp-composer-slash-btn',
              disabled: isBusy,
              onMouseDown: e => e.preventDefault(),
              onClick: triggerSlash,
            }, h(KeyHint, { keys: ['/'] }), t('skillsHint')) : null),
          h('span', { className: 'tbp-composer-hint' }, h(KeyHint, { keys: ['⌘', '↵'] })))),
      h('span', { className: 'tbp-tpl-hint' }, t('kickoffTplCondHint')),
      previewOpen ? h('pre', { className: 'tbp-tpl-preview' }, previewText) : null,
      error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
      h('div', { className: 'tbp-tpl-foot' },
        h('button', {
          type: 'button',
          className: 'tbp-tpl-preview-btn',
          disabled: isBusy,
          'aria-expanded': previewOpen,
          onClick: () => setPreviewOpen(v => !v),
        }, previewOpen ? t('kickoffTplPreviewHide') : t('kickoffTplPreviewShow')),
        h('div', { className: 'tbp-tpl-acts' },
          (isCustom || isDirty) ? h(Button, {
            type: 'button',
            size: 'sm',
            variant: 'outline',
            disabled: isBusy,
            onClick: requestResetTemplate,
          }, t('kickoffTplReset')) : null,
          onCancel ? h(Button, {
            type: 'button',
            size: 'sm',
            variant: 'outline',
            disabled: isBusy,
            onClick: onCancel,
          }, t('cancel')) : null,
          h(Button, {
            type: 'button',
            size: 'sm',
            variant: 'primary',
            disabled: isBusy || !isDirty,
            onClick: () => void saveTemplate(),
          }, compact ? t('kickoffTplSaveApply') : t('kickoffTplSave')))),
      confirmResetOpen ? h(Modal, {
        open: true,
        tone: 'warning',
        title: t('kickoffResetModalTitle'),
        description: t('kickoffResetModalDesc'),
        closeLabel: t('cancel'),
        className: 'tbp-modal tbp-modal-lg',
        contentClassName: 'tbp-modal-content',
        onClose: () => { if (!isBusy) setConfirmResetOpen(false) },
        footer: h(React.Fragment, null,
          h(Button, { variant: 'outline', disabled: isBusy, onClick: () => setConfirmResetOpen(false) }, t('cancel')),
          h(Button, {
            variant: 'primary',
            className: 'tbp-danger-fill',
            disabled: isBusy,
            onClick: async () => {
              setConfirmResetOpen(false)
              await resetTemplate()
            },
          }, t('kickoffResetConfirm'))),
      }, tb.renderNativeDiff([{ path: t('kickoffTplTitle'), oldText: draft, newText: fallbackTemplate }], 16)) : null)
  }

  function TaskComposerModal({
    state,
    capabilities,
    initial,
    sessionId = '',
    cwd = '',
    activeTask = null,
    allowNote = false,
    messageId = '',
    onClose,
    onCreated,
    onPreviewImage,
    showToast,
  }) {
    const projects = state?.projects ?? []
    const matchedProject = React.useMemo(() => {
      if (!cwd) return null
      return projects.find(p => p.cwd === cwd)
        ?? projects.find(p => p.cwd && cwd.startsWith(`${p.cwd}/`))
        ?? null
    }, [projects, cwd])
    const hasAutoWorkspace = Boolean(cwd && !matchedProject)
    const defaultProjectId = initial?.projectId ?? (matchedProject ? matchedProject.id : (cwd ? '' : (projects[0]?.id ?? '')))
    const openTasks = React.useMemo(() => (allowNote ? tb.api.openTasksOf(state) : []), [allowNote, state])
    const noteChoices = React.useMemo(() => {
      if (!allowNote) return []
      return activeTask && !openTasks.some(tk => tk.id === activeTask.id) ? [activeTask, ...openTasks] : openTasks
    }, [allowNote, activeTask, openTasks])
    const stageById = React.useMemo(() => new Map((state?.stages ?? []).map(s => [s.id, s])), [state])

    const deriveTitleFromDesc = text => {
      for (const rawLine of String(text ?? '').split(/[\r\n]+/)) {
        const line = rawLine.trim()
        if (!line || /^!\[[^\]]*\]\([^)]+\)$/.test(line)) continue
        return line.replace(/^[#>*\-\d.\s]+/, '').slice(0, 200)
      }
      return ''
    }

    const initTitle = typeof initial?.title === 'string' ? initial.title : ''
    const initDesc = typeof initial?.description === 'string' ? initial.description : ''
    const [mode, setMode] = React.useState(() => (allowNote && activeTask ? 'note' : 'create'))
    const [projectId, setProjectId] = React.useState(defaultProjectId)
    const projectTouched = React.useRef(false)
    const availStages = React.useMemo(() => stagesForProject(state, projectId), [state, projectId])
    const defaultStageId = React.useMemo(() => {
      if (initial?.statusId && availStages.some(s => s.id === initial.statusId)) return initial.statusId
      return availStages.find(s => s.category === 'unstarted')?.id ?? availStages[0]?.id ?? ''
    }, [availStages, initial])
    const [statusId, setStatusId] = React.useState(defaultStageId)
    const [title, setTitle] = React.useState(() => initTitle || deriveTitleFromDesc(initDesc))
    const [description, setDescription] = React.useState(initDesc)
    const manualTitle = React.useRef(Boolean(initTitle.trim() && initTitle.trim() !== deriveTitleFromDesc(initDesc)))
    const composerRef = React.useRef(null)
    const noteComposerRef = React.useRef(null)
    const imageInputRef = React.useRef(null)
    const [priority, setPriority] = React.useState(initial?.priority ?? 'none')
    const [dueAt, setDueAt] = React.useState('')
    const [labelIds, setLabelIds] = React.useState(initial?.labelIds ?? [])
    const [bind, setBind] = React.useState(() => Boolean(sessionId) && !activeTask)
    const bindTouched = React.useRef(false)
    const [targetId, setTargetId] = React.useState(() => activeTask?.id ?? noteChoices[0]?.id ?? '')
    const [note, setNote] = React.useState(initDesc)
    const [loadingMsg, setLoadingMsg] = React.useState(Boolean(allowNote && !initDesc && sessionId && messageId))
    const [skills, setSkills] = React.useState([])
    const [uploadingImg, setUploadingImg] = React.useState(false)
    const [genTitleBusy, setGenTitleBusy] = React.useState(false)
    const genTitleCtrlRef = React.useRef(null)
    const aiTitleRef = React.useRef('')
    const [busy, setBusy] = React.useState(false)
    const [error, setError] = React.useState(null)
    const canUploadImage = Boolean(capabilities?.attachments)
    const canGenerateTitle = Boolean(capabilities?.generateTitle)

    const selectedProject = React.useMemo(() => projects.find(p => p.id === projectId) ?? null, [projects, projectId])
    const availLabels = React.useMemo(() => {
      if (!state) return []
      if (!projectId) return state.labels.filter(l => l.projectId === null)
      return labelsForProject(state, projectId)
    }, [state, projectId])
    const attachedImages = React.useMemo(() => extractTaskAssetUrls(description), [description])
    const attachedNoteImages = React.useMemo(() => extractTaskAssetUrls(note), [note])

    React.useEffect(() => {
      if (!projectTouched.current && defaultProjectId && !projectId) setProjectId(defaultProjectId)
    }, [defaultProjectId, projectId])

    React.useEffect(() => {
      if (!bindTouched.current && sessionId) setBind(!activeTask)
    }, [sessionId, activeTask])

    React.useEffect(() => {
      if (allowNote && !targetId && noteChoices[0]?.id) setTargetId(noteChoices[0].id)
    }, [allowNote, targetId, noteChoices])

    React.useEffect(() => {
      if (!allowNote || initDesc || !sessionId || !messageId) return undefined
      let cancelled = false
      setLoadingMsg(true)
      void store.fetchMessageText(sessionId, messageId).then(bodyText => {
        if (cancelled) return
        setLoadingMsg(false)
        if (!bodyText) return
        const trimmed = bodyText.slice(0, 1600)
        const derived = deriveTitleFromDesc(trimmed)
        setDescription(prev => prev || trimmed)
        setTitle(prev => prev || derived)
        setNote(prev => prev || trimmed)
      })
      return () => { cancelled = true }
    }, [allowNote, initDesc, sessionId, messageId])

    React.useEffect(() => {
      let alive = true
      void tb.fetchAvailableSkills({
        projectId,
        cwd: selectedProject?.cwd || cwd || '',
        sessionId: sessionId || '',
      }).then(list => {
        if (alive) setSkills(list)
      })
      return () => { alive = false }
    }, [projectId, selectedProject?.cwd, cwd, sessionId])

    React.useEffect(() => {
      if (!availStages.some(s => s.id === statusId)) {
        setStatusId(availStages.find(s => s.category === 'unstarted')?.id ?? availStages[0]?.id ?? '')
      }
    }, [availStages, statusId])

    React.useEffect(() => {
      const valid = new Set(availLabels.map(l => l.id))
      setLabelIds(prev => (prev.every(id => valid.has(id)) ? prev : prev.filter(id => valid.has(id))))
    }, [availLabels])

    const toggleLabel = id => setLabelIds(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))

    const abortTitleGen = React.useCallback(() => {
      const prev = genTitleCtrlRef.current
      if (prev) {
        genTitleCtrlRef.current = null
        try { prev.abort() } catch {}
      }
      setGenTitleBusy(false)
    }, [])

    React.useEffect(() => () => abortTitleGen(), [abortTitleGen])

    React.useEffect(() => {
      if (mode !== 'create') abortTitleGen()
    }, [mode, abortTitleGen])

    const hasDescText = React.useMemo(
      () => String(description ?? '').replace(/!\[[^\]]*\]\([^)]+\)/g, ' ').trim().length > 0,
      [description],
    )

    const handleGenerateTitle = async () => {
      if (genTitleBusy) {
        abortTitleGen()
        return
      }
      if (!canGenerateTitle || busy || loadingMsg || !hasDescText) return
      const ac = new AbortController()
      genTitleCtrlRef.current = ac
      setGenTitleBusy(true)
      setError(null)
      try {
        const currentTrimmed = title.trim()
        const previousTitle = aiTitleRef.current && aiTitleRef.current === currentTrimmed
          ? aiTitleRef.current
          : ''
        const res = await tb.generateTaskTitleRequest({
          description,
          projectId,
          sessionId,
          lang: activeLang(),
          previousTitle,
          signal: ac.signal,
        })
        if (ac.signal.aborted || genTitleCtrlRef.current !== ac) return
        const nextTitle = res.title.trim()
        if (nextTitle) {
          manualTitle.current = true
          aiTitleRef.current = nextTitle
          setTitle(nextTitle)
        }
      } catch (err) {
        if (ac.signal.aborted || err?.name === 'AbortError' || genTitleCtrlRef.current !== ac) return
        setError(tb.formatOpError(err, t) || t('genTitleFailed'))
      } finally {
        if (genTitleCtrlRef.current === ac) {
          genTitleCtrlRef.current = null
          setGenTitleBusy(false)
        }
      }
    }

    const effectiveTitle = title.trim() || deriveTitleFromDesc(description)

    const uploadComposerImages = async (files, targetMode = mode) => {
      if (!canUploadImage || !files || files.length === 0 || busy) return
      setUploadingImg(true)
      try {
        const snippets = []
        for (const file of files) {
          try {
            const asset = await tb.uploadTaskImage(file)
            const alt = String(asset.alt || asset.name || '').replace(/[[\]]/g, '')
            snippets.push(`![${alt}](${asset.url})`)
          } catch (err) {
            const msg = `${t('composerImageFailed')}: ${err?.message || String(err)}`
            if (showToast) showToast(msg, 'error')
            else setError(msg)
          }
        }
        if (snippets.length > 0) {
          const block = snippets.join('\n\n')
          if (targetMode === 'note') {
            setNote(prev => (prev.trim() ? `${prev.trimEnd()}\n\n${block}` : block))
          } else {
            setDescription(prev => {
              const next = prev.trim() ? `${prev.trimEnd()}\n\n${block}` : block
              if (!manualTitle.current) setTitle(deriveTitleFromDesc(next))
              return next
            })
          }
        }
      } finally {
        setUploadingImg(false)
      }
    }

    const removeAttachedImage = (url, targetMode = 'create') => {
      const escaped = url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      const re = new RegExp(`!\\[[^\\]]*\\]\\(${escaped}\\)\\s*`, 'g')
      if (targetMode === 'note') {
        setNote(prev => prev.replace(re, '').replace(/\n{3,}/g, '\n\n').trim())
        return
      }
      setDescription(prev => {
        const next = prev.replace(re, '').replace(/\n{3,}/g, '\n\n').trim()
        if (!manualTitle.current) setTitle(deriveTitleFromDesc(next))
        return next
      })
    }

    const triggerSlashButton = () => {
      const el = composerRef.current
      if (!el || busy) return
      const start = el.selectionStart ?? description.length
      const end = el.selectionEnd ?? description.length
      const needSpace = start > 0 && !/[\s\n]/.test(description[start - 1])
      const ins = needSpace ? ' /' : '/'
      const next = description.slice(0, start) + ins + description.slice(end)
      const nextPos = start + ins.length
      setDescription(next)
      if (!manualTitle.current) setTitle(deriveTitleFromDesc(next))
      requestAnimationFrame(() => {
        el.focus()
        el.setSelectionRange(nextPos, nextPos)
        el.dispatchEvent(new Event('click', { bubbles: true }))
      })
    }

    const submit = async e => {
      e?.preventDefault?.()
      if (busy || loadingMsg || genTitleBusy) return
      if (mode === 'create') {
        if (!effectiveTitle) return
        setBusy(true)
        setError(null)
        const res = await tb.execOp({
          action: 'create_task',
          title: effectiveTitle,
          description,
          ...(projectId ? { projectId } : (cwd ? { cwd } : {})),
          ...(statusId ? { statusId } : {}),
          priority,
          dueAt: dueAt || null,
          labelIds,
          ...(bind && sessionId ? { sessionId, linkCurrentSession: true } : {}),
        })
        setBusy(false)
        if (!res.ok) {
          setError(res.message)
          return
        }
        tb.notifyCreated(showToast, tb.taskResult(state, res))
        onCreated?.(res.data?.result?.task?.id ?? res.data?.task?.id ?? null)
        onClose()
        return
      }
      const body = note.trim()
      if (!targetId) { setError(t('reqTask')); return }
      if (!body) { setError(t('reqNote')); return }
      setBusy(true)
      setError(null)
      const res = await tb.execOp({
        action: 'add_note',
        taskId: targetId,
        body,
        author: 'user',
        ...(sessionId ? { sessionId } : {}),
      })
      setBusy(false)
      if (!res.ok) {
        setError(res.message)
        return
      }
      showToast?.(t('noteSaved'))
      onClose()
    }

    const projectOptions = [
      ...(hasAutoWorkspace ? [{ value: '', label: t('fPrjAuto'), icon: h('span', { className: 'tbp-dot is-global' }) }] : []),
      ...projects.map(p => ({
        value: p.id,
        label: `${displayProjectName(p.name)} (${p.key})`,
        icon: h('span', { className: 'tbp-dot', style: { background: p.color } }),
      })),
    ]
    const canSubmit = mode === 'create'
      ? Boolean(effectiveTitle && !genTitleBusy)
      : Boolean(targetId && note.trim())
    const genTitleTipText = genTitleBusy
      ? t('genTitleCancelTip')
      : !hasDescText
        ? t('genTitleEmptyTip')
        : (aiTitleRef.current && aiTitleRef.current === title.trim() ? t('genTitleRegenTip') : t('genTitleTip'))

    return h(Modal, {
      open: true,
      onClose: () => { if (!busy) onClose() },
      title: allowNote ? t('modalTitle') : t('createTaskTitle'),
      closeLabel: t('cancel'),
      className: 'tbp-modal tbp-modal-lg',
      contentClassName: 'tbp-modal-content',
      footer: h(React.Fragment, null,
        h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
        h(Button, { variant: 'primary', disabled: busy || loadingMsg || !canSubmit, onClick: submit }, busy ? t('saving') : (mode === 'create' ? t('create') : t('saveNote')))),
    }, h('form', { id: 'tbp-action-panel', className: 'tbp-form', onSubmit: submit },
      canUploadImage ? h('input', {
        ref: imageInputRef,
        type: 'file',
        accept: 'image/png,image/jpeg,image/webp,image/gif',
        multiple: true,
        style: { display: 'none' },
        onChange: e => {
          const files = Array.from(e.target.files ?? [])
          e.target.value = ''
          if (files.length > 0) void uploadComposerImages(files, mode)
        },
      }) : null,
      allowNote && SegmentedTabs ? h(SegmentedTabs, {
        size: 'sm',
        label: t('modalTitle'),
        value: mode,
        items: [
          { id: 'tbp-mode-create', panelId: 'tbp-action-panel', value: 'create', label: t('mCreate') },
          { id: 'tbp-mode-note', panelId: 'tbp-action-panel', value: 'note', label: t('mNote') },
        ],
        onChange: next => { setMode(next); setError(null) },
      }) : null,
      error ? h('div', { className: 'tbp-banner', 'data-tone': 'error', role: 'alert' }, error) : null,
      loadingMsg ? h('p', { className: 'tbp-composer-loading' }, t('loadingMsg')) : null,
      mode === 'create' ? h(React.Fragment, null,
        h('div', {
          className: 'tbp-composer-box',
          onDragOver: e => { if (canUploadImage && e.dataTransfer?.types?.includes?.('Files')) e.preventDefault() },
          onDrop: e => {
            if (!canUploadImage) return
            const imgs = extractClipboardImageFiles(e.dataTransfer)
            if (imgs.length > 0) {
              e.preventDefault()
              void uploadComposerImages(imgs, 'create')
            }
          },
        },
          h('div', { className: 'tbp-composer-title-row' },
            h('input', {
              id: 'tbp-nt-title',
              type: 'text',
              className: 'tbp-composer-title',
              value: title,
              disabled: busy,
              placeholder: t('titleOptionalPh'),
              'aria-label': t('titlePlaceholder'),
              onChange: e => {
                const value = e.target.value
                if (genTitleBusy) abortTitleGen()
                manualTitle.current = Boolean(value.trim())
                aiTitleRef.current = ''
                setTitle(value)
              },
              onKeyDown: e => {
                if (e.key === 'Enter' && !isComposingEvent(e)) {
                  e.preventDefault()
                  if (e.metaKey || e.ctrlKey) void submit()
                  else composerRef.current?.focus()
                }
              },
            }),
            canGenerateTitle ? wrapTip(genTitleTipText, h('span', { className: 'tbp-composer-ai-wrap' },
              h('button', {
                type: 'button',
                className: `tbp-composer-ai-btn${genTitleBusy ? ' is-busy' : ''}`,
                disabled: busy || loadingMsg || (!genTitleBusy && !hasDescText),
                'aria-busy': genTitleBusy || undefined,
                'aria-label': genTitleTipText,
                onClick: () => void handleGenerateTitle(),
              },
              IconSparkleRegular ? h(IconSparkleRegular, { size: 13, 'aria-hidden': true }) : null,
              genTitleBusy
                ? (TextShimmer ? h(TextShimmer, null, t('genTitleBusy')) : h('span', null, t('genTitleBusy')))
                : h('span', null, t('genTitleBtn')))), 'bottom') : null),
          h(tb.SkillComposerTextarea, {
            id: 'tbp-nt-desc',
            textareaRef: composerRef,
            value: description,
            disabled: busy,
            modalAutoFocus: mode === 'create',
            placeholder: t('composerPlaceholder'),
            skills,
            onChange: value => {
              setDescription(value)
              if (!manualTitle.current) setTitle(deriveTitleFromDesc(value))
            },
            onPaste: e => {
              if (!canUploadImage) return
              const imgs = extractClipboardImageFiles(e.clipboardData)
              if (imgs.length > 0) {
                e.preventDefault()
                void uploadComposerImages(imgs)
              }
            },
            onSubmit: () => void submit(),
          }),
          attachedImages.length > 0 ? h('div', { className: 'tbp-composer-imgs' },
            attachedImages.map(url => h('div', { key: url, className: 'tbp-composer-thumb' },
              h('button', {
                type: 'button',
                className: 'tbp-composer-thumb-img',
                onClick: () => onPreviewImage?.({ src: url, alt: '' }),
              }, h('img', { src: url, alt: '' })),
              h('button', {
                type: 'button',
                className: 'tbp-composer-thumb-del',
                'aria-label': t('composerRemoveImage'),
                onClick: () => removeAttachedImage(url),
              }, h(IconCloseOutlineRegular, { size: 10 }))))) : null,
          h('div', { className: 'tbp-composer-bar' },
            h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
              skills.length > 0 ? h('button', {
                type: 'button',
                className: 'tbp-composer-slash-btn',
                disabled: busy,
                onMouseDown: e => e.preventDefault(),
                onClick: triggerSlashButton,
              }, h(KeyHint, { keys: ['/'] }), t('skillsHint')) : null,
              canUploadImage ? h('button', {
                type: 'button',
                className: 'tbp-composer-slash-btn',
                disabled: busy || uploadingImg,
                onMouseDown: e => e.preventDefault(),
                onClick: () => imageInputRef.current?.click(),
              }, h(IconImageGlyph, { size: 13 }), uploadingImg ? t('composerUploadingImage') : t('composerAttachImage')) : null),
            h('span', { className: 'tbp-composer-hint' }, h(KeyHint, { keys: ['⌘', '↵'] })))),
        h('div', { className: 'tbp-form-grid tbp-create-fields' },
          projectOptions.length > 0 ? h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-nt-proj' }, t('propProject')),
            h(tb.SelectField, {
              id: 'tbp-nt-proj',
              value: projectId,
              disabled: busy,
              options: projectOptions,
              onChange: val => { projectTouched.current = true; setProjectId(val) },
            })) : null,
          availStages.length > 0 ? h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-nt-stage' }, t('propStage')),
            h(tb.SelectField, {
              id: 'tbp-nt-stage',
              value: statusId,
              disabled: busy,
              options: availStages.map(s => ({
                value: s.id,
                label: displayStageName(s.name),
                icon: h(StageIcon, { category: s.category, color: s.color, size: 13 }),
              })),
              onChange: setStatusId,
            })) : null,
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-nt-prio' }, t('propPriority')),
            h(tb.SelectField, {
              id: 'tbp-nt-prio',
              value: priority,
              disabled: busy,
              options: PRIORITY_ORDER.map(p => ({
                value: p,
                label: t(`prio_${p}`),
                icon: h(PriorityIcon, { priority: p, size: 12 }),
              })),
              onChange: setPriority,
            })),
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-nt-due' }, t('propDue')),
            h('div', { className: 'tbp-due-row' },
              h('input', {
                id: 'tbp-nt-due',
                type: 'date',
                className: 'tbp-date-input',
                'data-empty': dueAt ? undefined : 'true',
                value: dueAt,
                disabled: busy,
                onChange: e => setDueAt(e.target.value),
              }),
              dueAt ? wrapTip(t('clearDue'), h('button', {
                type: 'button', className: 'tbp-btn', 'data-ghost': 'true', disabled: busy, 'aria-label': t('clearDue'),
                onClick: () => setDueAt(''),
              }, h(IconCloseOutlineRegular, { size: 12 }))) : null))),
        availLabels.length > 0 ? h('div', { className: 'tbp-field' },
          h('span', { className: 'tbp-field-label' }, t('propLabels')),
          h('div', { className: 'tbp-labels-grid' },
            availLabels.map(lbl => h('button', {
              key: lbl.id,
              type: 'button',
              className: 'tbp-label-toggle',
              style: { '--lbl-c': lbl.color },
              'aria-pressed': labelIds.includes(lbl.id),
              disabled: busy,
              onClick: () => toggleLabel(lbl.id),
            }, h('span', { className: 'tbp-label-dot' }), lbl.name)))) : null,
        sessionId ? h('div', { className: 'tbp-bind-row' },
          h(Checkbox, { checked: bind, disabled: busy, label: t('genBindThis'), onChange: v => { bindTouched.current = true; setBind(v) } }),
          activeTask && bind ? h('p', { className: 'tbp-bind-hint' }, tf('bindReplaceHint', { id: tb.taskLabel(tb.taskDisplay(state, activeTask)) })) : null) : null)
        : h(React.Fragment, null,
          noteChoices.length === 0 ? h('p', { className: 'tbp-composer-loading' }, t('noTasks'))
            : h('div', { className: 'tbp-field' },
              h('label', { htmlFor: 'tbp-ta-task' }, t('fTask')),
              h(tb.SelectField, {
                id: 'tbp-ta-task',
                value: targetId,
                disabled: busy,
                options: noteChoices.map(tk => {
                  const st = stageById.get(tk.statusId)
                  return {
                    value: tk.id,
                    label: `${tb.api.taskIdent(state, tk)} · ${tk.title}`,
                    icon: st ? h(StageIcon, { category: st.category, color: st.color, size: 13 }) : undefined,
                  }
                }),
                onChange: setTargetId,
              })),
          h('div', { className: 'tbp-field' },
            h('label', { htmlFor: 'tbp-ta-note' }, t('fNote')),
            h('div', {
              className: 'tbp-composer-box',
              onDragOver: e => { if (canUploadImage && e.dataTransfer?.types?.includes?.('Files')) e.preventDefault() },
              onDrop: e => {
                if (!canUploadImage) return
                const imgs = extractClipboardImageFiles(e.dataTransfer)
                if (imgs.length > 0) {
                  e.preventDefault()
                  void uploadComposerImages(imgs, 'note')
                }
              },
            },
              h('textarea', {
                ref: noteComposerRef,
                id: 'tbp-ta-note',
                className: 'tbp-composer-input',
                value: note,
                disabled: busy,
                'data-modal-autofocus': mode === 'note' ? true : undefined,
                onChange: e => setNote(e.target.value),
                onPaste: e => {
                  if (!canUploadImage) return
                  const imgs = extractClipboardImageFiles(e.clipboardData)
                  if (imgs.length > 0) {
                    e.preventDefault()
                    void uploadComposerImages(imgs, 'note')
                  }
                },
                onKeyDown: e => {
                  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && !isComposingEvent(e)) {
                    e.preventDefault()
                    void submit()
                  }
                },
              }),
              attachedNoteImages.length > 0 ? h('div', { className: 'tbp-composer-imgs' },
                attachedNoteImages.map(url => h('div', { key: url, className: 'tbp-composer-thumb' },
                  h('button', {
                    type: 'button',
                    className: 'tbp-composer-thumb-img',
                    onClick: () => onPreviewImage?.({ src: url, alt: '' }),
                  }, h('img', { src: url, alt: '' })),
                  h('button', {
                    type: 'button',
                    className: 'tbp-composer-thumb-del',
                    'aria-label': t('composerRemoveImage'),
                    onClick: () => removeAttachedImage(url, 'note'),
                  }, h(IconCloseOutlineRegular, { size: 10 }))))) : null,
              h('div', { className: 'tbp-composer-bar' },
                h('div', { style: { display: 'inline-flex', alignItems: 'center', gap: 6 } },
                  canUploadImage ? h('button', {
                    type: 'button',
                    className: 'tbp-composer-slash-btn',
                    disabled: busy || uploadingImg,
                    onMouseDown: e => e.preventDefault(),
                    onClick: () => imageInputRef.current?.click(),
                  }, h(IconImageGlyph, { size: 13 }), uploadingImg ? t('composerUploadingImage') : t('composerAttachImage')) : null),
                h('span', { className: 'tbp-composer-hint' }, h(KeyHint, { keys: ['⌘', '↵'] }))))))))
  }

  function NewTaskModal(props) {
    return h(TaskComposerModal, props)
  }

  Object.assign(tb, {
    KickoffTemplateEditor,
    NewTaskModal,
    TaskComposerModal,
  })
}
