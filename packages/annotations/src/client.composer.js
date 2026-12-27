window.__ModuleLoader__.load({
  id: 'dsh-annotations',
  chunk: 'client.composer.js',
  factory(require) {
    const React = require('react')
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const {
      Modal,
      DiffBlock,
      QuotePreview,
      diffTotals,
      IconPlusOutlineRegular,
      IconCheckOutlineRegular,
      IconWarningTriangleOutlineRegular,
    } = prim
    const h = React.createElement

    function createComposerViews(api) {
      const {
        useLocaleT,
        renderBtn,
        Tip,
        IconTrash,
        store,
        uiBus,
        removeWithUndo,
        formatDiffPlace,
        computePopoverStyle,
        intentLabel,
        sentDeleteDesc,
        MAX_NOTE_CHARS,
        QUICK_INTENTS,
      } = api

      const sentEditNotice = (t, turn) => (turn ? t('editSentTurnNotice', { n: turn }) : t('editSentNotice'))
      const sentOverwriteDesc = (t, turn) => (turn ? t('overwriteSentTurnDesc', { n: turn }) : t('overwriteSentDesc'))

      const buildDiffLabels = t => ({
        codeLabel: t('diffCodeLabel'),
        wrapLabel: t('diffWrap'),
        unwrapLabel: t('diffUnwrap'),
        copy: t('copy'),
        copied: t('copied'),
        collapseAria: t('diffCollapseAria'),
        expandAria: n => t('diffExpandAria', { n }),
        collapse: t('diffCollapse'),
        expand: n => t('diffExpand', { n }),
      })

      const renderSentDiff = (t, oldNote, newNote, maxLines = 8) => {
        const diffs = [{ path: t('sentNoteDiffPath'), oldText: oldNote, newText: newNote }]
        const tot = typeof diffTotals === 'function' ? diffTotals(diffs) : null
        const added = tot ? (tot.added ?? tot.additions ?? 0) : 0
        const removed = tot ? (tot.removed ?? tot.deletions ?? 0) : 0
        return h('div', { className: 'dann-diff-wrap' },
          h('div', { className: 'dann-diff-head' },
            h('span', { className: 'dann-diff-title' }, t('sentNoteDiffLabel')),
            tot && (added > 0 || removed > 0)
              ? h('span', { className: 'dann-diff-stats', 'aria-label': `+${added} -${removed}` },
                h('span', { className: 'dann-stat-add' }, `+${added}`),
                h('span', { className: 'dann-stat-del' }, `−${removed}`))
              : null),
          DiffBlock
            ? h(DiffBlock, { diffs, labels: buildDiffLabels(t), maxLines, className: 'dann-diff-block' })
            : h('pre', { className: 'dann-diff-fallback' }, `- ${oldNote}\n+ ${newNote}`))
      }

      function ConfirmDialog({ title, description, confirmLabel, busy, error, nested, wide, children, onConfirm, onClose, Portal }) {
        const t = useLocaleT()
        const close = () => { if (!busy) onClose() }
        const footer = h(React.Fragment, null,
          renderBtn({
            size: 'sm',
            variant: 'outline',
            disabled: busy,
            'data-modal-autofocus': true,
            onClick: close,
          }, t('cancel')),
          renderBtn({
            size: 'sm',
            variant: 'primary',
            className: 'dann-danger-fill',
            disabled: busy,
            'aria-busy': busy || undefined,
            onClick: onConfirm,
          }, confirmLabel))
        const body = children || error
          ? h('div', { className: 'dann-confirm-body' },
            children,
            error ? h('div', { className: 'dann-pop-err', role: 'alert' }, error) : null)
          : undefined
        if (Modal) {
          return h(Modal, {
            open: true,
            onClose: close,
            title,
            description,
            closeLabel: t('close'),
            tone: 'warning',
            backdropBlur: nested ? false : undefined,
            className: wide ? 'dann-confirm-modal dann-modal-wide' : 'dann-confirm-modal',
            contentClassName: wide ? 'dann-modal-scroll' : undefined,
            footer,
          }, body)
        }
        const card = h('div', {
          className: 'dann-pop',
          'data-dann-ui': '',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': title,
        },
        h('p', { className: 'dann-confirm-desc' }, description),
        body,
        h('div', { className: 'dann-fb-foot' }, footer))
        return Portal ? h(Portal, null, card) : card
      }

      function AnnotationComposer({ request, onClose, Portal }) {
        const t = useLocaleT()
        const draftKey = `${request.sessionId}:${request.itemId ? `id:${request.itemId}` : JSON.stringify(request.anchor)}`
        const [note, setNote] = React.useState(() => uiBus.getDraft(draftKey) ?? request.initialNote ?? '')
        const noteRef = React.useRef(note)
        noteRef.current = note
        const [intent, setIntent] = React.useState(request.initialIntent ?? (
          request.anchor.kind === 'git-diff' ? 'fix' : 'note'
        ))
        const [busy, setBusy] = React.useState(false)
        const [err, setErr] = React.useState('')
        const [confirmDelete, setConfirmDelete] = React.useState(false)
        const [confirmOverwrite, setConfirmOverwrite] = React.useState(false)
        const inputRef = React.useRef(null)
        const popRef = React.useRef(null)

        const dismiss = React.useCallback(() => {
          const value = noteRef.current
          if (value.trim() && value !== (request.initialNote ?? '')) uiBus.saveDraft(draftKey, value)
          else uiBus.dropDraft(draftKey)
          onClose()
        }, [draftKey, onClose, request.initialNote])

        React.useEffect(() => {
          if (Modal || typeof document === 'undefined') return undefined
          const prevFocus = document.activeElement
          inputRef.current?.focus?.()
          return () => {
            if (prevFocus && prevFocus !== document.body && prevFocus.isConnected !== false && typeof prevFocus.focus === 'function') {
              prevFocus.focus({ preventScroll: true })
            }
          }
        }, [])

        React.useEffect(() => {
          if (Modal || typeof document === 'undefined') return undefined
          const onKey = event => {
            if (event.key === 'Escape' && !event.defaultPrevented && !event.isComposing && event.keyCode !== 229 && !document.querySelector('[data-menu-popup],[role="menu"]')) {
              event.preventDefault()
              dismiss()
            }
          }
          const onPointer = event => {
            if (popRef.current && !popRef.current.contains(event.target)) dismiss()
          }
          document.addEventListener('keydown', onKey)
          document.addEventListener('pointerdown', onPointer)
          return () => {
            document.removeEventListener('keydown', onKey)
            document.removeEventListener('pointerdown', onPointer)
          }
        }, [dismiss])

        const discard = () => {
          uiBus.dropDraft(draftKey)
          onClose()
        }

        const liveItem = request.mode === 'edit' && request.itemId
          ? store.get(request.sessionId).items.find(entry => entry.id === request.itemId)
          : null
        const isConsumed = request.status === 'consumed' || liveItem?.status === 'consumed'
        const consumedTurn = liveItem?.consumedAtTurn ?? request.consumedAtTurn
        const originalNote = liveItem?.note ?? request.initialNote ?? ''
        const originalIntent = liveItem?.intent ?? request.initialIntent ?? 'note'
        const cleanNote = note.trim()
        const overLimit = note.length > MAX_NOTE_CHARS
        const cannotSave = busy || !cleanNote || overLimit
        const sentNoteChanged = Boolean(request.mode === 'edit' && isConsumed && cleanNote && cleanNote !== originalNote.trim())
        const sentHasChanges = Boolean(sentNoteChanged || intent !== originalIntent)

        const commitUpdate = async () => {
          if (cannotSave) return
          setBusy(true)
          setErr('')
          try {
            if (request.mode === 'edit' && request.itemId) {
              await store.operate({ sessionId: request.sessionId, action: 'update', id: request.itemId, note: cleanNote, intent })
            } else {
              await store.operate({ sessionId: request.sessionId, action: 'add', anchor: request.anchor, note: cleanNote, intent })
            }
            setConfirmOverwrite(false)
            uiBus.dropDraft(draftKey)
            onClose()
          } catch (error) {
            setErr(error?.message || t('saveFailed'))
            setBusy(false)
          }
        }

        const copyAsDraft = async () => {
          if (cannotSave) return
          setBusy(true)
          setErr('')
          try {
            await store.operate({ sessionId: request.sessionId, action: 'add', anchor: request.anchor, note: cleanNote, intent })
            uiBus.dropDraft(draftKey)
            uiBus.revealDock(request.sessionId)
            onClose()
          } catch (error) {
            setErr(error?.message || t('saveFailed'))
            setBusy(false)
          }
        }

        const submit = async () => {
          if (cannotSave) return
          if (request.mode === 'edit' && isConsumed) {
            if (!sentHasChanges) return
            setErr('')
            setConfirmOverwrite(true)
            return
          }
          await commitUpdate()
        }

        const removeItem = async () => {
          if (!request.itemId || busy) return
          setBusy(true)
          setErr('')
          try {
            await removeWithUndo({ sessionId: request.sessionId, action: 'remove', id: request.itemId })
            setConfirmDelete(false)
            uiBus.dropDraft(draftKey)
            onClose()
          } catch (error) {
            setErr(error?.message || t('saveFailed'))
            setBusy(false)
          }
        }

        const excerpt = request.anchor.kind === 'git-diff'
          ? (request.anchor.snippet || formatDiffPlace(request.anchor))
          : request.anchor.quote
        const pos = React.useMemo(() => computePopoverStyle(request.rect), [request.rect])
        const intentOptions = QUICK_INTENTS.includes(intent) ? QUICK_INTENTS : [...QUICK_INTENTS, intent]
        const title = request.mode === 'edit'
          ? (isConsumed ? t('modalTitleEditSent') : t('modalTitleEdit'))
          : t('modalTitleNew')

        const quoteNode = QuotePreview
          ? h('div', { className: 'dann-quote-wrap' },
            request.anchor.kind === 'git-diff'
              ? h(QuotePreview, {
                text: excerpt,
                summary: {
                  label: formatDiffPlace(request.anchor),
                  title: formatDiffPlace(request.anchor),
                  body: request.anchor.snippet || formatDiffPlace(request.anchor),
                },
              })
              : h(QuotePreview, { text: excerpt }))
          : h('p', { className: 'dann-excerpt', title: excerpt, 'data-code': request.anchor.kind === 'git-diff' ? 'true' : undefined }, excerpt)

        const body = h('div', { className: 'dann-modal-body', 'data-dann-ui': '' },
          request.mode === 'edit' && isConsumed
            ? h('div', { className: 'dann-sent-warn', role: 'status' },
              IconWarningTriangleOutlineRegular ? h(IconWarningTriangleOutlineRegular, { size: 15, 'aria-hidden': true }) : null,
              h('span', null, sentEditNotice(t, consumedTurn)))
            : null,
          quoteNode,
          h('textarea', {
            ref: inputRef,
            className: 'dann-textarea',
            'data-modal-autofocus': '',
            value: note,
            placeholder: t('notePlaceholder'),
            'aria-label': t('noteLabel'),
            'aria-describedby': 'dann-enter-hint',
            'aria-invalid': overLimit || undefined,
            disabled: busy,
            onChange: event => setNote(event.target.value),
            onKeyDown: event => {
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent?.isComposing && !event.isComposing && event.keyCode !== 229) {
                event.preventDefault()
                void submit()
              }
            },
          }),
          h('div', { id: 'dann-enter-hint', className: 'dann-pop-hint dann-count' },
            overLimit ? h('span', { className: 'dann-pop-err', role: 'alert' }, t('noteTooLong')) : t('enterHint'),
            h('span', null, t('noteCount', { n: note.length, max: MAX_NOTE_CHARS }))),
          sentNoteChanged ? renderSentDiff(t, originalNote, cleanNote, 8) : null,
          err ? h('div', { className: 'dann-pop-err', role: 'alert' }, err) : null,
          h('div', { className: 'dann-intent-group', role: 'group' },
            intentOptions.map(code => renderBtn({
              key: code,
              variant: intent === code ? 'outline' : 'ghost',
              size: 'sm',
              className: 'dann-intent-pill',
              'aria-pressed': intent === code,
              'data-active': intent === code ? 'true' : undefined,
              onClick: () => setIntent(code),
            }, intent === code && IconCheckOutlineRegular ? h(IconCheckOutlineRegular, { size: 12 }) : null, intentLabel(t, code)))))

        const footer = h(React.Fragment, null,
          request.mode === 'edit' && request.itemId
            ? h('div', { className: 'dann-modal-danger-slot' },
              h(Tip, { label: t('remove'), side: 'top', delayMs: 400 },
                renderBtn({
                  variant: 'ghost',
                  size: 'sm',
                  className: 'dann-icon-btn',
                  'data-danger': 'true',
                  'aria-label': t('remove'),
                  disabled: busy,
                  onClick: () => {
                    if (isConsumed) {
                      setErr('')
                      setConfirmDelete(true)
                    } else {
                      void removeItem()
                    }
                  },
                }, h(IconTrash, { size: 14 }))))
            : null,
          renderBtn({ size: 'sm', variant: 'ghost', disabled: busy, onClick: discard }, t('cancel')),
          request.mode === 'edit' && isConsumed
            ? h(React.Fragment, null,
              renderBtn({
                size: 'sm',
                variant: 'outline',
                disabled: cannotSave || !sentHasChanges,
                onClick: () => void submit(),
              }, t('overwriteSent')),
              renderBtn({
                size: 'sm',
                variant: 'primary',
                icon: IconPlusOutlineRegular ? h(IconPlusOutlineRegular, { size: 14 }) : undefined,
                disabled: cannotSave,
                onClick: () => void copyAsDraft(),
              }, t('copyAsDraft')))
            : renderBtn({
              size: 'sm',
              variant: 'primary',
              icon: request.mode === 'edit'
                ? (IconCheckOutlineRegular ? h(IconCheckOutlineRegular, { size: 14 }) : undefined)
                : (IconPlusOutlineRegular ? h(IconPlusOutlineRegular, { size: 14 }) : undefined),
              disabled: cannotSave,
              onClick: () => void submit(),
            }, request.mode === 'edit' ? t('save') : t('add')))

        const confirmEl = confirmDelete
          ? h(ConfirmDialog, {
            title: t('deleteSentTitle'),
            description: sentDeleteDesc(t, consumedTurn, request.anchor, originalNote),
            confirmLabel: t('remove'),
            busy,
            error: err,
            nested: true,
            onConfirm: () => void removeItem(),
            onClose: () => { setConfirmDelete(false); setErr('') },
            Portal,
          })
          : confirmOverwrite
            ? h(ConfirmDialog, {
              title: t('overwriteSentTitle'),
              description: sentOverwriteDesc(t, consumedTurn),
              confirmLabel: t('overwriteSentConfirm'),
              busy,
              error: err,
              nested: true,
              wide: sentNoteChanged,
              onConfirm: () => void commitUpdate(),
              onClose: () => { setConfirmOverwrite(false); setErr('') },
              Portal,
            }, sentNoteChanged ? renderSentDiff(t, originalNote, cleanNote, 10) : undefined)
            : null

        if (Modal) {
          const modalEl = h(Modal, {
            open: true,
            onClose: dismiss,
            title,
            closeLabel: t('close'),
            className: sentNoteChanged ? 'dann-modal dann-modal-wide' : 'dann-modal',
            contentClassName: sentNoteChanged ? 'dann-modal-scroll' : undefined,
            footer,
          }, body)
          return confirmEl ? h(React.Fragment, null, modalEl, confirmEl) : modalEl
        }

        const card = h('div', {
          ref: popRef,
          className: 'dann-pop',
          'data-dann-ui': '',
          role: 'dialog',
          'aria-label': title,
          style: pos,
        },
        body,
        h('div', { className: 'dann-fb-foot' }, footer))

        const fallbackEl = Portal ? h(Portal, null, card) : card
        return confirmEl ? h(React.Fragment, null, fallbackEl, confirmEl) : fallbackEl
      }

      return { ConfirmDialog, AnnotationComposer }
    }

    return { createComposerViews }
  },
  meta: () => ({
    stylesheets: {
      'client.composer.css': { text: () => `
.dann-modal.dann-modal{width:min(440px,100%)}
.dann-modal-wide.dann-modal-wide{width:min(540px,100%);max-height:100%}
.dann-modal-scroll{min-height:0;overflow-y:auto}
.dann-confirm-modal.dann-confirm-modal{width:min(420px,100%);overflow-wrap:anywhere}
.dann-count{display:flex;flex-wrap:wrap;justify-content:space-between;gap:4px;font-variant-numeric:tabular-nums}
.dann-confirm-body{display:flex;flex-direction:column;gap:10px}
.dann-confirm-desc{margin:0;color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xs-13)}
.dann-sent-warn{display:flex;align-items:flex-start;gap:8px;padding:8px 10px;border-radius:var(--dsw-radius-md);border:.5px solid var(--dsw-alias-state-warn-secondary);background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxs-12);line-height:1.45}
.dann-sent-warn>svg{flex:none;margin-top:1px;color:var(--dsw-alias-state-warn-primary)}
.dann-diff-wrap{display:flex;flex-direction:column;gap:6px;min-width:0}
.dann-diff-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font:var(--dsw-font-xxs-12)}
.dann-diff-title{color:var(--dsw-alias-label-secondary);font-weight:500}
.dann-diff-stats{display:inline-flex;align-items:center;gap:5px;font-variant-numeric:tabular-nums;font-weight:500}
.dann-stat-add{color:var(--dsw-alias-file-diff-added-marker)}
.dann-stat-del{color:var(--dsw-alias-file-diff-deleted-marker)}
.dann-diff-block{max-width:100%}
.dann-diff-fallback{margin:0;padding:8px 10px;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-markdown-code-block);font-size:12px;white-space:pre-wrap;word-break:break-word;max-height:180px;overflow:auto}
.dann-danger-fill.dann-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:var(--dsw-alias-state-error-primary);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color);color:var(--dsw-alias-label-on-color)}
.dann-modal-body{display:flex;flex-direction:column;gap:10px}
.dann-modal-danger-slot{margin-right:auto}
.dann-quote-wrap{display:flex;min-width:0}
.dann-quote-wrap [data-quote-preview]{max-width:100%}
.dann-pop{position:fixed;z-index:90;width:min(368px,calc(100vw - 24px));padding:10px 12px 12px;box-sizing:border-box;border:0;border-radius:var(--dsw-radius-lg);--dsw-elevation-stroke-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);font-family:Inter,var(--dsw-font-family);box-shadow:var(--dsw-elevation-prominent);display:flex;flex-direction:column;gap:8px}
.dann-excerpt{flex:1 1 auto;min-width:0;margin:0;padding:4px 8px;border-left:2px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-bg-module-platform));color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;white-space:pre-wrap;overflow-wrap:anywhere}
.dann-excerpt[data-code="true"]{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;line-height:1.45}
.dann-textarea{display:block;box-sizing:border-box;width:100%;min-height:84px;max-height:200px;padding:8px 10px;resize:vertical;overscroll-behavior:contain;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md);outline:none;background:var(--dsw-alias-bg-layer-3,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);font-family:Inter,var(--dsw-font-family)}
.dann-textarea::placeholder{color:var(--dsw-alias-label-tertiary)}
.dann-textarea:focus{border-color:var(--dsw-alias-state-business-primary)}
.dann-textarea:focus-visible{border-color:var(--dsw-alias-state-business-primary);box-shadow:0 0 0 var(--dsw-focus-ring-width,2px) color-mix(in srgb,var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary)) 35%,transparent)}
.dann-pop-err{color:var(--dsw-alias-state-error-primary);font:var(--dsw-font-xxs-12);overflow-wrap:anywhere}
.dann-pop-hint{margin:-4px 0 0;color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxs-12)}
.dann-intent-group{display:inline-flex;align-items:center;flex-wrap:wrap;gap:4px}
.dann-intent-pill.dann-intent-pill{height:26px;padding:0 8px;font:var(--dsw-font-xxs-12)}
.dann-intent-pill.dann-intent-pill[data-active="true"]{background:var(--dsw-alias-interactive-bg-active);color:var(--dsw-alias-label-primary);font-weight:500}
.dann-fb-foot{display:flex;align-items:center;justify-content:flex-end;gap:6px}
@media (pointer:coarse){.dann-textarea{font-size:16px}.dann-intent-pill.dann-intent-pill{min-height:36px;height:auto}}
@media (max-width:600px){.dann-pop{left:12px!important;right:12px!important;bottom:max(12px,env(safe-area-inset-bottom))!important;top:auto!important;width:auto}}
` },
    },
  }),
})
