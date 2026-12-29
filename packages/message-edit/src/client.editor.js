window.__ModuleLoader__.load({
  id: 'dsh-message-edit',
  chunk: 'client.editor.js',
  factory(require) {
    const React = require('react')
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const {
      Button,
      DiffBlock,
      Menu,
      Modal,
      Tag: PrimTag,
      Tooltip,
      diffTotals,
      IconBranchOutlineRegular,
      IconChevronDownOutlineRegular,
      IconFilesDiffOutlineRegular,
    } = prim
    const h = React.createElement

    function DiffIcon({ size = 13 } = {}) {
      if (IconFilesDiffOutlineRegular) return h(IconFilesDiffOutlineRegular, { size })
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'M3 5h10M8 2.5v5M3 11.5h10' }))
    }
    function BranchIcon({ size = 14 } = {}) {
      if (IconBranchOutlineRegular) return h(IconBranchOutlineRegular, { size })
      return h('svg', { viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('circle', { cx: 6, cy: 6, r: 2.5 }), h('circle', { cx: 18, cy: 6, r: 2.5 }), h('circle', { cx: 6, cy: 18, r: 2.5 }),
        h('path', { d: 'M6 8.5v7M18 8.5a6 6 0 0 1-6 6H6' }))
    }
    function ChevronDownIcon({ size = 13 } = {}) {
      if (IconChevronDownOutlineRegular) return h(IconChevronDownOutlineRegular, { size })
      return h('svg', { viewBox: '0 0 16 16', width: size, height: size, fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
        h('path', { d: 'm4 6 4 4 4-4' }))
    }

    function buildDiffLabels(t) {
      return {
        codeLabel: t('diffCodeLabel'),
        wrapLabel: t('diffWrap'),
        unwrapLabel: t('diffUnwrap'),
        copy: t('copy'),
        copied: t('copied'),
        collapseAria: t('diffCollapseAria'),
        expandAria: n => t('diffExpandAria', { n }),
        collapse: t('diffCollapse'),
        expand: n => t('diffExpand', { n }),
      }
    }
    function readDiffStats(diffs) {
      if (typeof diffTotals !== 'function') return null
      const tot = diffTotals(diffs)
      if (!tot) return null
      return {
        added: tot.added ?? tot.additions ?? 0,
        removed: tot.removed ?? tot.deletions ?? 0,
      }
    }
    function modalBtn(props, label) {
      if (Button) return h(Button, props, label)
      return h('button', { type: 'button', className: props.className, disabled: props.disabled, onClick: props.onClick }, label)
    }

    function createEditorViews({
      ctx, t, op, getSubmitMeta, getLaterTurns, getSessionInput, focusComposer,
      patchEdit, submitEdit, cancelEdit, openChild,
      Tip, renderBtn, EditIcon, RefreshIcon, CheckIcon,
    }) {
      function renderDiffView(oldText, newText, maxLines = 10) {
        const diffs = [{ path: t('diffPath'), oldText: oldText ?? '', newText: newText ?? '' }]
        const stats = readDiffStats(diffs)
        const labels = buildDiffLabels(t)
        return h('div', { className: 'dme-diff-wrap' },
          stats && (stats.added > 0 || stats.removed > 0)
            ? h('div', { className: 'dme-diff-head' },
              h('span', { className: 'dme-diff-label' }, t('diffChangesLabel')),
              h('span', { className: 'dme-diff-stats', 'aria-label': `+${stats.added} -${stats.removed}` },
                h('span', { className: 'dme-stat-add' }, `+${stats.added}`),
                h('span', { className: 'dme-stat-del' }, `−${stats.removed}`)))
            : null,
          DiffBlock
            ? h(DiffBlock, { diffs, labels, maxLines, className: 'dme-diff-block' })
            : h('pre', { className: 'dme-diff-fallback' }, `- ${oldText ?? ''}\n+ ${newText ?? ''}`))
      }

      function ClearedTurn({ item }) {
        const [open, setOpen] = React.useState(false)
        const [detail, setDetail] = React.useState(null)
        function toggle() {
          setOpen(!open)
          if (!open && item.text == null) {
            setDetail(null)
            op({ action: 'inspect', sessionId: item.sessionId, messageId: item.id })
              .then(info => setDetail(info.text), () => setDetail(t('turnLoadFailed')))
          }
        }
        const text = item.text ?? detail
        return h('li', null,
          h('button', { type: 'button', className: 'dme-turns-item', 'aria-expanded': open, onClick: toggle },
            h(ChevronDownIcon),
            PrimTag
              ? h(PrimTag, { tone: 'quiet' }, t('clearedTurnItem', { n: item.turnNumber }))
              : h('span', { className: 'dme-turn-num' }, t('clearedTurnItem', { n: item.turnNumber })),
            h('span', { className: 'dme-turn-snippet', title: item.text || item.snippet || t('clearedTurnEmpty') }, item.snippet || t('clearedTurnEmpty'))),
          open && h('div', { className: 'dme-turn-text' }, text == null ? t('loading') : text || t('clearedTurnEmpty')))
      }

      function ClearedTurns({ turns }) {
        const [all, setAll] = React.useState(false)
        const extra = turns.length - 6
        const visible = all || extra <= 0 ? turns : [...turns.slice(0, 5), turns.at(-1)]
        return h('div', { className: 'dme-turns-box' },
          h('div', { className: 'dme-turns-head' }, t('clearedTurnsTitle', { n: turns.length })),
          h('ul', { className: 'dme-turns-list' }, visible.map(item => h(ClearedTurn, { key: item.id, item }))),
          extra > 0 && renderBtn({ variant: 'ghost', size: 'sm', 'aria-expanded': all, onClick: () => setAll(!all) },
            all ? t('clearedTurnsLess') : t('clearedTurnsMore', { n: extra })))
      }

      function renderClearedTurns(turns) {
        return turns.length ? h(ClearedTurns, { turns }) : null
      }

      function EditDockView({ sessionId, editState, draft, running, dockRef, hasVisibleOverlay }) {
        const splitRef = React.useRef(null)
        const [menuOpen, setMenuOpen] = React.useState(false)

        React.useEffect(() => {
          setMenuOpen(false)
        }, [sessionId, editState.messageId, editState.busy])

        const keepFocus = e => { e.preventDefault() }

        const scrollToMessage = () => {
          if (!editState?.messageId) return
          const scope = dockRef.current?.closest('[data-conversation-content]') ?? document
          for (const el of scope.querySelectorAll('[data-dme-message-id]')) {
            if (el.getAttribute('data-dme-message-id') !== editState.messageId) continue
            el.scrollIntoView({ behavior: 'smooth', block: 'center' })
            el.setAttribute('data-dme-flash', '')
            setTimeout(() => el.removeAttribute('data-dme-flash'), 450)
            break
          }
        }

        const info = editState.info
        const canKeep = Boolean(info?.inContext)
        const submitMeta = getSubmitMeta(editState, draft, running, t)
        const menuReady = !editState.fork && !editState.busy && !editState.loading && Boolean(info)
        const menuItems = info
          ? [
            { type: 'label', id: 'header', text: t('submitOptions') },
            {
              id: 'trim',
              icon: h(RefreshIcon, { size: 14 }),
              disabled: !canKeep,
              label: h('span', { className: 'dme-menu-opt' },
                h('span', { className: 'dme-menu-title' }, t('submitTrim')),
                h('span', { className: 'dme-menu-desc' }, canKeep ? t('clearLaterHint') : t('keepUnavailable'))),
            },
            {
              id: 'text',
              icon: h(CheckIcon),
              disabled: !canKeep,
              label: h('span', { className: 'dme-menu-opt' },
                h('span', { className: 'dme-menu-title' }, t('submitKeep')),
                h('span', { className: 'dme-menu-desc' }, canKeep ? t('textOnlyHint') : t('keepUnavailable'))),
            },
            { type: 'separator', id: 'sep-fork' },
            {
              id: 'fork',
              icon: h(BranchIcon, { size: 14 }),
              label: h('span', { className: 'dme-menu-opt' },
                h('span', { className: 'dme-menu-title' }, t('submitClear')),
                h('span', { className: 'dme-menu-desc' }, t('clearHint'))),
            },
          ]
          : []
        const selectSubmitMode = id => {
          setMenuOpen(false)
          if (id === 'trim' && canKeep) patchEdit(sessionId, { mode: 'keep', clearLater: true, error: '' })
          else if (id === 'text' && canKeep) patchEdit(sessionId, { mode: 'keep', clearLater: false, error: '' })
          else if (id === 'fork') patchEdit(sessionId, { mode: 'clear', error: '' })
          focusComposer(getSessionInput(ctx, sessionId))
        }
        const toggleSubmitMenu = () => {
          if (!menuReady) return
          if (Menu) {
            setMenuOpen(v => !v)
            return
          }
          const available = [
            ...(canKeep ? ['trim', 'text'] : []),
            'fork',
          ]
          if (available.length < 2) return
          const nextIdx = (available.indexOf(submitMeta.activeId) + 1) % available.length
          selectSubmitMode(available[nextIdx])
        }

        const onDockKeyDown = e => {
          if (e.defaultPrevented || e.isComposing || e.nativeEvent?.isComposing || e.keyCode === 229) return
          if (e.key === 'Escape') {
            const actx = ctx.sessions.scope(sessionId)
            const triggers = actx && ctx.get('inputTriggers')?.sessionOf(actx)
            const seatCard = dockRef.current?.closest('[data-composer-seat]')?.querySelector('[data-composer-card]')
            if (triggers?.menu?.getSnapshot?.()?.open
              || hasVisibleOverlay('dialog[open], [role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], [role="dialog"], [data-menu-popup], [role="menu"], [role="listbox"]')
              || seatCard?.querySelector('[data-composer-input][aria-expanded="true"], [aria-haspopup][aria-expanded="true"]')) return
            e.preventDefault()
            e.stopPropagation()
            cancelEdit(sessionId)
          }
        }

        const closeConfirm = () => {
          if (editState.busy) return
          patchEdit(sessionId, { confirming: false })
          if (!Modal) focusComposer(getSessionInput(ctx, sessionId))
        }
        const confirmEditSubmit = () => {
          void submitEdit(sessionId, running, { confirmed: true })
        }
        const confirmTurns = editState.confirming ? getLaterTurns(sessionId, editState.messageId) : []
        const confirmCount = confirmTurns.length || editState.confirmCount || editState.info?.laterUserCount || 0
        const confirmDesc = confirmCount === 1
          ? t('editConfirmDescOne')
          : t('editConfirmDesc', { n: confirmCount })
        const baseForComposer = info
          ? (draft !== info.text ? info.text : info.originalText)
          : ''
        const hasComposerDiff = Boolean(info && draft !== baseForComposer)
        const composerDiffs = hasComposerDiff
          ? [{ path: t('diffPath'), oldText: baseForComposer ?? '', newText: draft }]
          : []
        const composerStats = hasComposerDiff ? readDiffStats(composerDiffs) : null
        const confirmTextChanged = Boolean(info && draft !== info.text)
        const confirmModal = editState.confirming && Modal
          ? h(Modal, {
            open: true,
            tone: 'warning',
            className: 'dme-confirm-modal',
            contentClassName: 'dme-confirm-body',
            onClose: closeConfirm,
            title: t('editConfirmTitle'),
            closeLabel: t('cancel'),
            description: confirmDesc,
            footer: h(React.Fragment, null,
              modalBtn({ variant: 'outline', 'data-modal-autofocus': true, disabled: editState.busy, onClick: closeConfirm }, t('cancel')),
              modalBtn({ variant: 'primary', className: 'dme-danger', disabled: editState.busy || running, onClick: confirmEditSubmit }, editState.busy ? t('working') : t('editConfirmBtn'))),
          },
          (confirmTextChanged || confirmTurns.length > 0)
            ? h('div', { className: 'dme-modal-stack' },
              confirmTextChanged ? renderDiffView(info.text, draft, 10) : null,
              renderClearedTurns(confirmTurns))
            : undefined)
          : null
        const confirmFallback = editState.confirming && !Modal
          ? h('div', { className: 'dme-confirm-fallback', role: 'dialog', 'aria-label': t('editConfirmTitle') },
            h('span', { className: 'dme-confirm-fallback-text' }, confirmDesc),
            renderClearedTurns(confirmTurns),
            h('div', { className: 'dme-bar-actions' },
              renderBtn({ variant: 'outline', size: 'sm', disabled: editState.busy, onClick: closeConfirm }, t('cancel')),
              renderBtn({ variant: 'primary', size: 'sm', className: 'dme-danger', disabled: editState.busy || running, onClick: confirmEditSubmit }, editState.busy ? t('working') : t('editConfirmBtn'))))
          : null
        const mainTip = submitMeta.disabledReason || submitMeta.hint

        return h(React.Fragment, null,
          h('div', { ref: dockRef, className: 'dme-dock', 'data-dme-edit-bar': '', onKeyDown: onDockKeyDown },
            h('div', { className: 'dme-panel dme-panel-edit', role: 'region', 'aria-label': t('editingTitle') },
              h('div', { className: 'dme-bar-head' },
                h(Tip, { label: t('scrollToMessage'), side: 'top' },
                  h('button', {
                    type: 'button',
                    className: 'dme-head-jump',
                    onMouseDown: keepFocus,
                    onClick: scrollToMessage,
                  },
                  h('span', { className: 'dme-head-icon', 'aria-hidden': true }, h(EditIcon, { size: 14 })),
                  h('span', { className: 'dme-head-title' }, t('editingTitle')),
                  editState.snippet
                    ? h('span', { className: 'dme-head-snippet', title: Tooltip ? undefined : editState.snippet }, editState.snippet)
                    : null)),
                h('div', { className: 'dme-bar-actions' },
                  hasComposerDiff
                    ? h(Tip, { label: t(editState.showDiff ? 'diffHide' : 'diffShow'), side: 'top' },
                      h('button', {
                        type: 'button',
                        className: editState.showDiff ? 'dme-diff-toggle is-active' : 'dme-diff-toggle',
                        'aria-pressed': Boolean(editState.showDiff),
                        onMouseDown: keepFocus,
                        onClick: () => patchEdit(sessionId, { showDiff: !editState.showDiff }),
                      },
                      h(DiffIcon, { size: 12 }),
                      h('span', null, t('diff')),
                      composerStats && (composerStats.added > 0 || composerStats.removed > 0)
                        ? h('span', { className: 'dme-diff-stats' },
                          h('span', { className: 'dme-stat-add' }, `+${composerStats.added}`),
                          h('span', { className: 'dme-stat-del' }, `−${composerStats.removed}`))
                        : null))
                    : null,
                  (!editState.fork || editState.fork.status === 'forkPending') && h('div', { ref: splitRef, className: 'dme-split' },
                    h(Tip, { label: mainTip, side: 'top', disabled: menuOpen || !mainTip },
                      h('span', { className: 'dme-tip-wrap' },
                        renderBtn({
                          variant: 'primary',
                          size: 'sm',
                          className: 'dme-split-main',
                          disabled: !submitMeta.canSubmit,
                          'aria-busy': editState.busy || undefined,
                          onMouseDown: keepFocus,
                          onClick: () => {
                            setMenuOpen(false)
                            void submitEdit(sessionId, running)
                          },
                        }, submitMeta.label))),
                    h(Tip, { label: t('submitOptionsHint'), side: 'top', disabled: menuOpen || !menuReady },
                      renderBtn({
                        variant: 'primary',
                        size: 'sm',
                        className: 'dme-split-toggle',
                        disabled: !menuReady,
                        'aria-label': t('submitOptions'),
                        'aria-haspopup': Menu ? 'menu' : undefined,
                        'aria-expanded': Menu ? menuOpen : undefined,
                        onMouseDown: keepFocus,
                        onClick: toggleSubmitMenu,
                      }, h(ChevronDownIcon, { size: 13 }))),
                    Menu
                      ? h(Menu, {
                        open: menuOpen && menuReady,
                        portal: true,
                        anchorRef: splitRef,
                        side: 'top',
                        align: 'end',
                        autoFocus: true,
                        selectedId: submitMeta.activeId,
                        listClassName: 'dme-submit-menu',
                        items: menuItems,
                        onSelect: selectSubmitMode,
                        onClose: () => setMenuOpen(false),
                      })
                      : null),
                  renderBtn({
                    variant: 'ghost',
                    size: 'sm',
                    className: 'dme-cancel-btn',
                    disabled: editState.busy,
                    'aria-label': t('cancel'),
                    onClick: () => cancelEdit(sessionId),
                  },
                  h('span', null, t('cancel')),
                  h('kbd', { className: 'dme-kbd', 'aria-hidden': true }, 'Esc')))),
              !editState.loading && info && !canKeep
                ? h('p', { className: 'dme-status-note' }, t('keepUnavailable'))
                : null,
              editState.showDiff && hasComposerDiff
                ? h('div', { className: 'dme-composer-diff' },
                  DiffBlock
                    ? h(DiffBlock, { diffs: composerDiffs, labels: buildDiffLabels(t), maxLines: 8, className: 'dme-diff-block' })
                    : h('pre', { className: 'dme-diff-fallback' }, `- ${baseForComposer ?? ''}\n+ ${draft}`))
                : null,
              confirmFallback,
              editState.fork && h('div', { className: 'dme-confirm-fallback' },
                h('span', { className: 'dme-confirm-fallback-text', role: 'status' }, t(editState.fork.status)),
                editState.fork.childId && renderBtn({ disabled: editState.busy, onClick: () => void openChild(sessionId) }, t('openChild')),
                editState.fork.status === 'forkCheck' && editState.fork.opened && renderBtn({
                  disabled: editState.busy || !draft.trim(),
                  onClick: () => void submitEdit(sessionId, running, { verified: true }),
                }, t('verifiedSend'))),
              editState.error
                ? h('p', { className: 'dme-error dme-dock-error', role: 'alert' }, editState.error)
                : null)),
          confirmModal)
      }

      function RetryConfirmInline({ sessionId, messageId, wrapRef, promptText, busy, running, runRetry, closeRetryConfirm }) {
        return h('span', { ref: wrapRef, className: 'dme-retry-confirm', role: 'group', 'aria-label': promptText },
          h('span', { className: 'dme-retry-confirm-text' }, promptText),
          renderClearedTurns(getLaterTurns(sessionId, messageId)),
          renderBtn({
            variant: 'primary',
            size: 'sm',
            className: 'dme-danger dme-retry-confirm-btn',
            disabled: busy || running,
            onClick: () => void runRetry(),
          }, busy ? t('retrying') : t('retryConfirmBtn')),
          renderBtn({
            variant: 'ghost',
            size: 'sm',
            className: 'dme-retry-cancel-btn',
            disabled: busy,
            onClick: closeRetryConfirm,
          }, t('cancel')))
      }

      function RetryConfirmModal({ sessionId, messageId, promptText, confirmDesc, busy, running, runRetry, closeRetryConfirm }) {
        if (!Modal) return null
        const retryTurns = getLaterTurns(sessionId, messageId)
        return h(Modal, {
          open: true,
          tone: 'warning',
          className: retryTurns.length > 0 ? 'dme-confirm-modal' : undefined,
          contentClassName: retryTurns.length > 0 ? 'dme-confirm-body' : undefined,
          onClose: closeRetryConfirm,
          title: promptText,
          closeLabel: t('cancel'),
          description: confirmDesc,
          footer: h(React.Fragment, null,
            modalBtn({ variant: 'outline', 'data-modal-autofocus': true, disabled: busy, onClick: closeRetryConfirm }, t('cancel')),
            modalBtn({ variant: 'primary', className: 'dme-danger', disabled: busy || running, 'aria-busy': busy, onClick: () => void runRetry() }, busy ? t('retrying') : t('retryConfirmBtn'))),
        }, retryTurns.length > 0 ? renderClearedTurns(retryTurns) : undefined)
      }

      function EditedDiffModal({ diffHistory, editedText, contentText, onClose }) {
        if (!Modal) return null
        return h(Modal, {
          open: true,
          className: 'dme-confirm-modal',
          contentClassName: 'dme-confirm-body',
          onClose,
          title: t('editedDiffTitle'),
          closeLabel: t('close'),
          footer: renderBtn({ variant: 'primary', size: 'sm', 'data-modal-autofocus': true, onClick: onClose }, t('close')),
        },
        diffHistory.loading
          ? h('p', { className: 'dme-status-note', role: 'status' }, t('loading'))
          : diffHistory.error
            ? h('p', { className: 'dme-error', role: 'alert' }, diffHistory.error)
            : renderDiffView(diffHistory.originalText ?? '', editedText ?? contentText, 14))
      }

      return { EditDockView, RetryConfirmInline, RetryConfirmModal, EditedDiffModal }
    }

    return { createEditorViews }
  },
  meta: () => ({
    stylesheets: {
      'client.editor.css': { text: () => `
.dme-panel-edit{--dsw-elevation-stroke-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 45%,var(--dsw-alias-border-l2))}
.dme-head-jump{display:inline-flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;padding:2px 4px;margin:-2px 0 -2px -4px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.dme-head-icon{display:inline-flex;flex:none;color:var(--dsw-alias-state-business-primary)}
.dme-head-title{flex:none;font-size:13px;font-weight:500;line-height:20px;color:var(--dsw-alias-label-primary)}
.dme-head-snippet{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;line-height:20px;color:var(--dsw-alias-label-tertiary)}
.dme-tip-wrap{display:inline-flex;align-items:center}
.dme-split{display:inline-flex;align-items:stretch;flex:none}
.dme-split-main.dme-split-main{height:26px;padding:0 10px;font-size:12px;border-top-right-radius:0;border-bottom-right-radius:0}
.dme-split-toggle.dme-split-toggle{width:24px;height:26px;padding:0;border-top-left-radius:0;border-bottom-left-radius:0;border-left:1px solid color-mix(in srgb,var(--dsw-alias-label-primary-foreground) 22%,transparent)}
.dme-split-main:focus-visible,.dme-split-toggle:focus-visible{position:relative;z-index:1}
.dme-submit-menu{width:min(300px,calc(100vw - 24px))}
.dme-submit-menu [role="menuitem"]{align-items:flex-start}
.dme-submit-menu [role="menuitem"] > span:first-child,.dme-submit-menu [role="menuitem"] > svg{margin-top:2px}
.dme-submit-menu .dme-menu-opt{display:flex;flex-direction:column;gap:2px;min-width:0;white-space:normal}
.dme-submit-menu .dme-menu-title{font-size:13px;font-weight:500;line-height:18px;color:var(--dsw-alias-label-primary)}
.dme-submit-menu .dme-menu-desc{font-size:11.5px;line-height:16px;color:var(--dsw-alias-label-secondary)}
.dme-cancel-btn.dme-cancel-btn{height:26px;padding:0 8px;gap:5px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.dme-kbd{display:inline-flex;align-items:center;padding:0 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-xs,4px);font-family:inherit;font-size:10px;line-height:15px;color:var(--dsw-alias-label-tertiary)}
.dme-status-note{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.dme-retry-confirm{display:inline-flex;align-items:center;flex-wrap:wrap;gap:6px;padding:2px 6px 2px 8px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-card-fill))}
.dme-retry-confirm-text{font-size:12px;line-height:20px;color:var(--dsw-alias-label-primary)}
.dme-retry-confirm-btn.dme-retry-confirm-btn,.dme-retry-cancel-btn.dme-retry-cancel-btn{height:22px;padding:0 8px;font-size:12px}
.dme-confirm-fallback{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:7px 10px;border:.5px solid var(--dsw-alias-state-warn-secondary);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-state-warn-tertiary)}
.dme-confirm-fallback-text{flex:1 1 auto;min-width:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.dme-danger.dme-danger{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:var(--dsw-alias-state-error-primary);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color);background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-on-color)}
.dme-diff-toggle{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;font-weight:500;cursor:pointer}
.dme-diff-toggle.is-active{background:var(--dsw-alias-bg-layer-3,var(--dsw-alias-bg-base));border-color:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-primary)}
.dme-composer-diff{max-height:220px;overflow:auto;overscroll-behavior:contain}
.dme-confirm-modal{width:min(560px,100%);max-height:100%}
.dme-confirm-body{min-height:0;overflow-y:auto}
.dme-modal-stack{display:flex;flex-direction:column;gap:10px}
.dme-diff-wrap{display:flex;flex-direction:column;gap:6px;min-width:0}
.dme-diff-head{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:12px}
.dme-diff-label{color:var(--dsw-alias-label-secondary);font-weight:500}
.dme-diff-stats{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:500;font-variant-numeric:tabular-nums}
.dme-stat-add{color:var(--dsw-alias-file-diff-added-marker)}
.dme-stat-del{color:var(--dsw-alias-file-diff-deleted-marker)}
.dme-diff-block{max-width:100%}
.dme-diff-fallback{margin:0;padding:8px 10px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-markdown-code-block);font-size:12px;white-space:pre-wrap;word-break:break-word;max-height:180px;overflow:auto}
.dme-turns-box{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-1)}
.dme-turns-head{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.dme-turns-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px;max-height:160px;overflow-y:auto;overscroll-behavior:contain}
.dme-turns-item{display:flex;align-items:center;gap:8px;min-width:0;width:100%;padding:3px 0;border:0;background:none;color:inherit;font:inherit;font-size:12px;text-align:start;cursor:pointer}
.dme-turns-item>svg{flex:none}
.dme-turns-item[aria-expanded="false"]>svg{transform:rotate(-90deg)}
.dme-turn-text{padding:4px 0 8px 21px;font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary)}
.dme-turn-num{flex:none;font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.dme-turn-snippet{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary)}
.dme-confirm-fallback .dme-turns-box,.dme-retry-confirm .dme-turns-box{width:100%;min-width:0}
.dme-turns-item:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.dme-head-jump:focus-visible,.dme-diff-toggle:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@media(hover:hover){.dme-head-jump:hover,.dme-diff-toggle:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dme-danger.dme-danger:hover:not(:disabled){background:var(--dsw-alias-state-error-primary);opacity:.9}}
@media(hover:none){.dme-kbd{display:none}}
@media(pointer:coarse){.dme-split-main.dme-split-main,.dme-cancel-btn.dme-cancel-btn,.dme-retry-confirm-btn.dme-retry-confirm-btn,.dme-retry-cancel-btn.dme-retry-cancel-btn,.dme-head-jump{min-height:36px;height:auto}.dme-split-toggle.dme-split-toggle{min-width:34px;min-height:36px;height:auto}}
` },
    },
  }),
})
