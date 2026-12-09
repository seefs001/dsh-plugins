window.__ModuleLoader__.load({
  id: 'dsh-herdr',
  chunk: 'client.stage.js',
  factory(require) {
    const React = require('react')
    const primitives = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const {
      Button, Input, Menu, Modal, SegmentedTabs, Switch, Tag, Tooltip, writeClipboard,
      IconCheckOutlineRegular, IconChevronDownOutlineRegular, IconCloseOutlineRegular, IconCodeOutlineRegular,
      IconCompareSplitOutlineRegular, IconCopyOutlineRegular, IconEyeOutlineRegular,
      IconPinFillRegular, IconPinOutlineRegular, IconPlusOutlineRegular,
      IconRefreshOutlineRegular, IconRemoteConnectionOutlineRegular, IconSendOutlineRegular,
      IconStopFillRegular, IconTrashOutlineRegular,
      IconWifiOffOutlineRegular, IconWrapLinesOutlineRegular,
    } = primitives

    let xtermPromise = null
    let xtermMod = null
    function loadXterm() {
      if (xtermMod) return Promise.resolve(xtermMod)
      if (!xtermPromise) {
        xtermPromise = require.async('./client.xterm.js').then(mod => {
          xtermMod = mod
          return mod
        }, err => {
          xtermPromise = null
          throw err
        })
      }
      return xtermPromise
    }

    function useXtermModule() {
      const [mod, setMod] = React.useState(() => xtermMod)
      const [err, setErr] = React.useState(null)
      React.useEffect(() => {
        if (xtermMod) { setMod(xtermMod); return undefined }
        let alive = true
        loadXterm().then(loaded => { if (alive) setMod(loaded) }, e => { if (alive) setErr(e?.message || String(e)) })
        return () => { alive = false }
      }, [])
      return { mod, err }
    }

    function useMediaQuery(query) {
      const [matches, setMatches] = React.useState(() => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(query).matches : false))
      React.useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
        const mql = window.matchMedia(query)
        const onChange = () => setMatches(mql.matches)
        onChange()
        if (typeof mql.addEventListener === 'function') {
          mql.addEventListener('change', onChange)
          return () => mql.removeEventListener('change', onChange)
        }
        return undefined
      }, [query])
      return matches
    }

    function terminalTitle(term) {
      if (!term) return ''
      return term.name || term.foreground?.command || term.command || term.id || term.addr || ''
    }

    function statusWord(term) {
      if (!term) return null
      if (term.state === 'finished') return 'finished'
      return term.status?.word || term.status || null
    }

    function statusDotClass(word) {
      if (word === 'blocked' || word === 'error') return 'hrd-dot hrd-dot-warn'
      if (word === 'working') return 'hrd-dot hrd-dot-working'
      if (word === 'done') return 'hrd-dot hrd-dot-done'
      if (word === 'finished') return 'hrd-dot hrd-dot-muted'
      return 'hrd-dot hrd-dot-idle'
    }

    const MOBILE_KEYS = [
      { id: 'esc', label: 'Esc', keys: ['esc'] },
      { id: 'tab', label: 'Tab', keys: ['tab'] },
      { id: 'ctrl+c', label: 'Ctrl+C', keys: ['ctrl+c'] },
      { id: 'up', label: '↑', keys: ['up'] },
      { id: 'down', label: '↓', keys: ['down'] },
      { id: 'enter', label: '↵', keys: ['enter'] },
    ]

    function createStageViews({ store, useT, useIsDark, helpers }) {
      const useSnap = () => React.useSyncExternalStore(store.subscribe, store.getSnapshot)

      function PlainTextReader({ terminalAddr, t }) {
        const [lines, setLines] = React.useState('')
        const [loading, setLoading] = React.useState(true)
        const [err, setErr] = React.useState('')
        const [copied, setCopied] = React.useState(false)

        const refresh = React.useCallback(() => {
          if (!terminalAddr) return
          setLoading(true)
          setErr('')
          store.rpc('terminal.read', { terminal: terminalAddr, lines: 500 }).then(res => {
            const text = typeof res === 'string' ? res : (res?.text ?? res?.screen ?? res?.output ?? '')
            setLines(String(text))
            setLoading(false)
          }, e => {
            setErr(e?.message || String(e))
            setLoading(false)
          })
        }, [terminalAddr])

        React.useEffect(() => { refresh() }, [refresh])

        const copyAll = () => {
          void writeClipboard(lines).then(() => {
            setCopied(true)
            window.setTimeout(() => setCopied(false), 1400)
          }).catch(() => {})
        }

        return h('div', { className: 'hrd-reader' },
          h('div', { className: 'hrd-reader-bar' },
            h('span', { className: 'hrd-reader-hint' }, t('textModeHint')),
            h('div', { className: 'hrd-reader-actions' },
              h(Button, { size: 'sm', variant: 'ghost', onClick: refresh },
                h(IconRefreshOutlineRegular, { size: 14 }),
                h('span', null, t('refresh'))),
              h(Button, { size: 'sm', variant: 'ghost', onClick: copyAll, disabled: !lines },
                h(copied ? IconCheckOutlineRegular : IconCopyOutlineRegular, { size: 14 }),
                h('span', null, copied ? t('copied') : t('copyText'))))),
          loading
            ? h('div', { className: 'hrd-empty-inline' }, t('loading'))
            : err
              ? h('div', { className: 'hrd-error-inline', role: 'alert' }, err)
              : h('pre', { className: 'hrd-reader-pre' }, lines || t('emptyScreen')))
      }

      function MobileCommandDock({ terminalAddr, t, onToast }) {
        const [draft, setDraft] = React.useState('')
        const [sending, setSending] = React.useState(false)

        const sendText = () => {
          const text = draft.trim()
          if (!text || !terminalAddr || sending) return
          setSending(true)
          store.rpc('terminal.send', { terminal: terminalAddr, text }).then(() => {
            setDraft('')
            setSending(false)
          }, e => {
            setSending(false)
            onToast?.(e?.message || t('actionFailed'), 'error')
          })
        }

        const sendKeys = keys => {
          if (!terminalAddr) return
          store.rpc('terminal.keys', { terminal: terminalAddr, keys }).catch(e => {
            onToast?.(e?.message || t('actionFailed'), 'error')
          })
        }

        const sendInterrupt = () => {
          if (!terminalAddr) return
          store.rpc('terminal.interrupt', { terminal: terminalAddr }).catch(e => {
            onToast?.(e?.message || t('actionFailed'), 'error')
          })
        }

        return h('div', { className: 'hrd-mobile-dock' },
          h('div', { className: 'hrd-key-strip', role: 'toolbar', 'aria-label': t('quickKeys') },
            ...MOBILE_KEYS.map(item => h('button', {
              key: item.id,
              type: 'button',
              className: 'hrd-key-pill',
              onClick: () => sendKeys(item.keys),
            }, item.label)),
            h('button', {
              type: 'button',
              className: 'hrd-key-pill hrd-key-danger',
              onClick: sendInterrupt,
            }, t('interrupt'))),
          h('div', { className: 'hrd-send-row' },
            h('input', {
              type: 'text',
              className: 'hrd-send-input',
              value: draft,
              placeholder: t('sendPlaceholder'),
              'aria-label': t('sendPlaceholder'),
              onChange: e => setDraft(e.target.value),
              onKeyDown: e => {
                if (e.isComposing || e.keyCode === 229) return
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendText()
                }
              },
            }),
            h(Button, {
              size: 'sm',
              variant: 'primary',
              disabled: sending || !draft.trim(),
              onClick: sendText,
              'aria-label': t('send'),
            }, h(IconSendOutlineRegular, { size: 15 }))))
      }

      function TerminalPane({ terminalAddr, active, observe = false, resumed = false, autoFocus = false, textMode = false, onFocusPane, onClosePane, showPaneHeader = false, t }) {
        const snap = useSnap()
        const isDark = useIsDark()
        const { mod, err: modErr } = useXtermModule()
        const [sizeState, setSizeState] = React.useState(null)
        const [streamErr, setStreamErr] = React.useState('')
        const [closedReason, setClosedReason] = React.useState(null)
        const [retryKey, setRetryKey] = React.useState(0)
        const term = snap.terminalsByAddr.get(terminalAddr) || null
        const word = statusWord(term)

        React.useEffect(() => {
          setStreamErr('')
          setClosedReason(null)
          setSizeState(null)
        }, [terminalAddr])

        return h('div', {
          className: `hrd-pane${active ? ' hrd-pane-active' : ''}`,
          onPointerDown: () => onFocusPane?.(terminalAddr),
        },
        showPaneHeader
          ? h('div', { className: 'hrd-pane-bar' },
            h('span', { className: statusDotClass(word) }),
            h('span', { className: 'hrd-pane-title' }, terminalTitle(term) || terminalAddr),
            sizeState && !sizeState.leads
              ? h(Tag, { size: 'sm' }, `${sizeState.cols}×${sizeState.rows}`)
              : null,
            onClosePane
              ? h('button', {
                type: 'button',
                className: 'hrd-icon-btn',
                'aria-label': t('closePane'),
                onClick: e => { e.stopPropagation(); onClosePane() },
              }, h(IconCloseOutlineRegular, { size: 14 }))
              : null)
          : null,
        textMode
          ? h(PlainTextReader, { terminalAddr, t })
          : modErr || streamErr
            ? h('div', { className: 'hrd-empty-inline', role: 'alert' },
              h('p', { className: 'hrd-error-text' }, modErr || streamErr),
              h(Button, { size: 'sm', variant: 'outline', onClick: () => { setStreamErr(''); setRetryKey(n => n + 1) } }, t('retry')))
            : closedReason
              ? h('div', { className: 'hrd-empty-inline' },
                h('p', { className: 'hrd-muted-text' }, `${t('streamClosed')}: ${closedReason}`),
                h(Button, { size: 'sm', variant: 'outline', onClick: () => { setClosedReason(null); setRetryKey(n => n + 1) } }, t('reattach')))
              : !mod
                ? h('div', { className: 'hrd-empty-inline' }, t('loadingTerminal'))
                : h(mod.XtermSurface, {
                  key: `${terminalAddr}:${retryKey}`,
                  store,
                  terminalAddr,
                  observe,
                  resumed,
                  autoFocus,
                  isDark,
                  onSizeControl: info => setSizeState(info),
                  onClosed: reason => setClosedReason(typeof reason === 'string' ? reason : (reason?.reason || t('ended'))),
                  onError: e => setStreamErr(e?.message || String(e)),
                }))
      }

      function HerdrStagePage() {
        const t = useT()
        const snap = useSnap()
        const isNarrow = useMediaQuery('(max-width: 768px)')
        const isCoarse = useMediaQuery('(pointer: coarse)')
        const canSplit = useMediaQuery('(min-width: 960px)')
        const [textMode, setTextMode] = React.useState(false)
        const [moreOpen, setMoreOpen] = React.useState(false)
        const [newMenuOpen, setNewMenuOpen] = React.useState(false)
        const [startingCore, setStartingCore] = React.useState(false)

        const liveTerminals = snap.liveTerminals
        const activeAddr = snap.activeAddr && snap.terminalsByAddr.has(snap.activeAddr)
          ? snap.activeAddr
          : (liveTerminals[0]?.addr ?? null)
        const activeTerm = activeAddr ? snap.terminalsByAddr.get(activeAddr) : null
        const secondaryAddr = canSplit && snap.splitEnabled && snap.secondaryAddr && snap.secondaryAddr !== activeAddr && snap.terminalsByAddr.has(snap.secondaryAddr)
          ? snap.secondaryAddr
          : null
        const focusedAddr = snap.focusedPane === 'secondary' && secondaryAddr ? secondaryAddr : activeAddr
        const focusedTerm = focusedAddr ? snap.terminalsByAddr.get(focusedAddr) : activeTerm
        const children = focusedAddr ? (snap.childrenByParent.get(focusedAddr) || []) : []
        const word = statusWord(focusedTerm)

        React.useEffect(() => {
          if (activeAddr) store.markSeen(activeAddr)
        }, [activeAddr, word])

        const copyAttach = () => {
          if (!focusedAddr) return
          const cmd = `hc attach ${focusedAddr}`
          void writeClipboard(cmd).then(() => store.toast(t('copiedAttach', { cmd })), () => store.toast(t('copyFailed'), 'error'))
        }

        const toggleKeep = () => {
          if (!focusedTerm) return
          store.rpc('terminal.keep', { terminal: focusedTerm.addr, keep: !focusedTerm.keep }).then(() => {
            store.toast(!focusedTerm.keep ? t('keepEnabled') : t('keepDisabled'))
          }, e => store.toast(e?.message || t('actionFailed'), 'error'))
        }

        const killFocused = () => {
          if (!focusedTerm) return
          store.rpc('terminal.kill', { terminal: focusedTerm.addr }).then(() => {
            store.toast(t('terminalEnded'))
          }, e => store.toast(e?.message || t('actionFailed'), 'error'))
        }

        const startCore = () => {
          setStartingCore(true)
          store.rpc('core.start', {}).then(() => {
            setStartingCore(false)
            store.toast(t('coreStarted'))
          }, e => {
            setStartingCore(false)
            store.toast(e?.message || t('coreStartFailed'), 'error')
          })
        }

        const launchTemplate = tpl => {
          setNewMenuOpen(false)
          const cwd = focusedTerm?.foreground?.cwd || focusedTerm?.cwd || undefined
          const on = focusedTerm?.machine || undefined
          const params = tpl ? { argv: [tpl.name], cwd, on } : { cwd, on }
          store.rpc('terminal.run', params).then(res => {
            const nextAddr = helpers.addrFromRun(res, on)
            if (nextAddr) store.selectTerminal(nextAddr)
          }, e => store.toast(e?.message || t('actionFailed'), 'error'))
        }

        const toggleSplit = () => {
          if (!canSplit) return
          if (snap.splitEnabled) {
            store.setSplit(false, null)
            return
          }
          const other = liveTerminals.find(item => item.addr !== activeAddr)
          if (other) {
            store.setSplit(true, other.addr)
          } else {
            store.openModal({ kind: 'new', splitAfter: true, defaultCwd: activeTerm?.foreground?.cwd || activeTerm?.cwd || '', defaultMachine: activeTerm?.machine || '' })
          }
        }

        const offlineBanner = snap.status !== 'ready'
          ? h('div', { className: 'hrd-banner', role: 'status' },
            h(IconWifiOffOutlineRegular, { size: 15 }),
            h('span', { className: 'hrd-banner-text' }, snap.error || t('coreDisconnected')),
            h('div', { className: 'hrd-banner-actions' },
              h(Button, { size: 'sm', variant: 'primary', disabled: startingCore, onClick: startCore }, startingCore ? t('startingCore') : t('startCore')),
              h(Button, { size: 'sm', variant: 'outline', onClick: () => void store.rpc('core.reconnect', {}).catch(() => {}) }, t('retry'))))
          : null

        return h('div', { className: 'hrd-stage' },
          h('header', { className: 'hrd-stage-header' },
            h('div', { className: 'hrd-stage-id' },
              focusedTerm
                ? h(React.Fragment, null,
                  h('span', { className: statusDotClass(word) }),
                  focusedTerm.machine ? h(Tag, { size: 'sm' }, focusedTerm.machine) : null,
                  h('span', { className: 'hrd-stage-title' }, terminalTitle(focusedTerm)),
                  !isNarrow && (focusedTerm.foreground?.cwd || focusedTerm.cwd)
                    ? h('span', { className: 'hrd-stage-cwd' }, helpers.shortPath(focusedTerm.foreground?.cwd || focusedTerm.cwd))
                    : null,
                  word ? h(Tag, { size: 'sm' }, t(`status_${word}`) || word) : null)
                : h('span', { className: 'hrd-stage-title' }, t('stageTitle'))),
            h('div', { className: 'hrd-stage-actions' },
              h(Menu, {
                open: newMenuOpen,
                onClose: () => setNewMenuOpen(false),
                portal: true,
                anchor: h(Tooltip, { label: t('newTerminal'), portal: true, disabled: isCoarse },
                  h(Button, { size: 'sm', variant: 'ghost', onClick: () => setNewMenuOpen(v => !v), 'aria-label': t('newTerminal') },
                    h(IconPlusOutlineRegular, { size: 15 }),
                    !isNarrow ? h('span', null, t('newShort')) : null)),
              },
              h('button', { type: 'button', role: 'menuitem', className: 'hrd-menu-item', onClick: () => launchTemplate(null) },
                h(IconCodeOutlineRegular, { size: 14 }),
                h('span', null, t('quickShell'))),
              ...snap.templates.slice(0, 8).map(tpl => h('button', {
                key: tpl.name,
                type: 'button',
                role: 'menuitem',
                className: 'hrd-menu-item',
                onClick: () => launchTemplate(tpl),
              }, h('span', null, tpl.name), tpl.description ? h('span', { className: 'hrd-menu-sub' }, tpl.description) : null)),
              h('button', {
                type: 'button',
                role: 'menuitem',
                className: 'hrd-menu-item hrd-menu-sep',
                onClick: () => {
                  setNewMenuOpen(false)
                  store.openModal({ kind: 'new', defaultCwd: focusedTerm?.foreground?.cwd || focusedTerm?.cwd || '', defaultMachine: focusedTerm?.machine || '' })
                },
              }, h('span', null, t('customTerminal')))),
              canSplit && focusedTerm
                ? h(Tooltip, { label: snap.splitEnabled ? t('unsplit') : t('split'), portal: true, disabled: isCoarse },
                  h(Button, { size: 'sm', variant: snap.splitEnabled ? 'outline' : 'ghost', onClick: toggleSplit, 'aria-label': t('split') },
                    h(IconCompareSplitOutlineRegular, { size: 15 })))
                : null,
              focusedTerm
                ? h(Tooltip, { label: textMode ? t('liveMode') : t('textMode'), portal: true, disabled: isCoarse },
                  h(Button, { size: 'sm', variant: textMode ? 'outline' : 'ghost', onClick: () => setTextMode(v => !v), 'aria-label': textMode ? t('liveMode') : t('textMode') },
                    h(IconWrapLinesOutlineRegular, { size: 15 }),
                    isNarrow ? h('span', null, textMode ? t('liveShort') : t('textShort')) : null))
                : null,
              !isNarrow && focusedTerm
                ? h(Tooltip, { label: focusedTerm.keep ? t('keepOnTip') : t('keepOffTip'), portal: true, disabled: isCoarse },
                  h(Button, { size: 'sm', variant: focusedTerm.keep ? 'outline' : 'ghost', onClick: toggleKeep, 'aria-label': t('keep') },
                    h(focusedTerm.keep ? IconPinFillRegular : IconPinOutlineRegular, { size: 15 })))
                : null,
              !isNarrow && focusedTerm
                ? h(Tooltip, { label: t('copyAttachTip'), portal: true, disabled: isCoarse },
                  h(Button, { size: 'sm', variant: 'ghost', onClick: copyAttach, 'aria-label': t('copyAttach') },
                    h(IconCopyOutlineRegular, { size: 15 })))
                : null,
              h(Menu, {
                open: moreOpen,
                onClose: () => setMoreOpen(false),
                portal: true,
                anchor: h(Button, { size: 'sm', variant: 'ghost', onClick: () => setMoreOpen(v => !v), 'aria-label': t('more') }, '⋯'),
              },
              focusedTerm && isNarrow
                ? h('button', { type: 'button', role: 'menuitem', className: 'hrd-menu-item', onClick: () => { setMoreOpen(false); toggleKeep() } },
                  h(focusedTerm.keep ? IconPinFillRegular : IconPinOutlineRegular, { size: 14 }),
                  h('span', null, focusedTerm.keep ? t('disableKeep') : t('enableKeep')))
                : null,
              focusedTerm
                ? h('button', { type: 'button', role: 'menuitem', className: 'hrd-menu-item', onClick: () => { setMoreOpen(false); copyAttach() } },
                  h(IconCopyOutlineRegular, { size: 14 }),
                  h('span', null, t('copyAttach')))
                : null,
              h('button', { type: 'button', role: 'menuitem', className: 'hrd-menu-item', onClick: () => { setMoreOpen(false); store.openModal({ kind: 'machines' }) } },
                h(IconRemoteConnectionOutlineRegular, { size: 14 }),
                h('span', null, t('manageMachines'))),
              focusedTerm
                ? h('button', { type: 'button', role: 'menuitem', className: 'hrd-menu-item hrd-menu-danger hrd-menu-sep', onClick: () => { setMoreOpen(false); killFocused() } },
                  h(IconStopFillRegular, { size: 14 }),
                  h('span', null, t('endTerminal')))
                : null))),
          offlineBanner,
          activeAddr
            ? h('div', { className: `hrd-canvas${secondaryAddr ? ' hrd-canvas-split' : ''}` },
              h(TerminalPane, {
                terminalAddr: activeAddr,
                active: focusedAddr === activeAddr,
                resumed: isCoarse || isNarrow,
                autoFocus: !isCoarse && !isNarrow,
                textMode: textMode && focusedAddr === activeAddr,
                showPaneHeader: Boolean(secondaryAddr),
                onFocusPane: () => store.setFocusedPane('primary'),
                t,
              }),
              secondaryAddr
                ? h(TerminalPane, {
                  terminalAddr: secondaryAddr,
                  active: focusedAddr === secondaryAddr,
                  resumed: true,
                  autoFocus: false,
                  textMode: textMode && focusedAddr === secondaryAddr,
                  showPaneHeader: true,
                  onFocusPane: () => store.setFocusedPane('secondary'),
                  onClosePane: () => store.setSplit(false, null),
                  t,
                })
                : null)
            : h('div', { className: 'hrd-empty-stage' },
              h(IconCodeOutlineRegular, { size: 28 }),
              h('p', { className: 'hrd-empty-title' }, t('emptyStageTitle')),
              h('p', { className: 'hrd-empty-desc' }, t('emptyStageDesc')),
              h('div', { className: 'hrd-empty-btns' },
                h(Button, { variant: 'primary', onClick: () => launchTemplate(null), disabled: snap.status !== 'ready' },
                  h(IconPlusOutlineRegular, { size: 15 }),
                  h('span', null, t('quickShell'))),
                h(Button, { variant: 'outline', onClick: () => store.openModal({ kind: 'new' }), disabled: snap.status !== 'ready' }, t('customTerminal')),
                h(Button, { variant: 'outline', onClick: () => store.openModal({ kind: 'machines' }), disabled: snap.status !== 'ready' }, t('manageMachines')))),
          children.length > 0
            ? h('div', { className: 'hrd-child-strip' },
              h('span', { className: 'hrd-child-label' }, t('subagents')),
              ...children.map(child => h('button', {
                key: child.addr,
                type: 'button',
                className: 'hrd-child-chip',
                onClick: () => store.openPeek(child.addr),
              },
              h('span', { className: statusDotClass(statusWord(child)) }),
              h('span', { className: 'hrd-child-name' }, terminalTitle(child)))))
            : null,
          (isNarrow || isCoarse) && focusedAddr && !textMode
            ? h(MobileCommandDock, { terminalAddr: focusedAddr, t, onToast: store.toast })
            : null)
      }

      function HerdrRightTabPanel({ tab }) {
        const t = useT()
        const snap = useSnap()
        const isCoarse = useMediaQuery('(pointer: coarse)')
        const isNarrow = useMediaQuery('(max-width: 768px)')
        const [textMode, setTextMode] = React.useState(false)
        const targetAddr = tab?.params?.terminal || tab?.contentId || snap.activeAddr || snap.liveTerminals[0]?.addr || null
        const term = targetAddr ? snap.terminalsByAddr.get(targetAddr) : null
        const word = statusWord(term)

        const copyAttach = () => {
          if (!targetAddr) return
          const cmd = `hc attach ${targetAddr}`
          void writeClipboard(cmd).then(() => store.toast(t('copiedAttach', { cmd })), () => store.toast(t('copyFailed'), 'error'))
        }

        return h('div', { className: 'hrd-right-panel' },
          h('div', { className: 'hrd-right-bar' },
            h('span', { className: statusDotClass(word) }),
            h('span', { className: 'hrd-pane-title' }, terminalTitle(term) || targetAddr || t('stageTitle')),
            targetAddr
              ? h('div', { className: 'hrd-stage-actions' },
                h(Button, { size: 'sm', variant: textMode ? 'outline' : 'ghost', onClick: () => setTextMode(v => !v), 'aria-label': textMode ? t('liveMode') : t('textMode') },
                  h(IconWrapLinesOutlineRegular, { size: 14 })),
                h(Button, { size: 'sm', variant: 'ghost', onClick: copyAttach, 'aria-label': t('copyAttach') },
                  h(IconCopyOutlineRegular, { size: 14 })),
                h(Button, { size: 'sm', variant: 'ghost', onClick: () => store.openInStage(targetAddr), 'aria-label': t('openFullStage') },
                  h(IconEyeOutlineRegular, { size: 14 })))
              : null),
          targetAddr
            ? h(TerminalPane, { terminalAddr: targetAddr, active: true, resumed: true, textMode, autoFocus: false, t })
            : h('div', { className: 'hrd-empty-inline' }, t('noTerminalSelected')),
          (isCoarse || isNarrow) && targetAddr && !textMode
            ? h(MobileCommandDock, { terminalAddr: targetAddr, t, onToast: store.toast })
            : null)
      }

      function HerdrPeekModal({ terminalAddr, onClose }) {
        const t = useT()
        const snap = useSnap()
        const [draft, setDraft] = React.useState('')
        const [sending, setSending] = React.useState(false)
        const term = snap.terminalsByAddr.get(terminalAddr) || null
        const word = statusWord(term)

        React.useEffect(() => {
          if (terminalAddr) store.markSeen(terminalAddr)
        }, [terminalAddr])

        const sendReply = () => {
          const text = draft.trim()
          if (!text || sending) return
          setSending(true)
          store.rpc('terminal.send', { terminal: terminalAddr, text }).then(() => {
            setDraft('')
            setSending(false)
            store.toast(t('sentToTerminal'))
          }, e => {
            setSending(false)
            store.toast(e?.message || t('actionFailed'), 'error')
          })
        }

        return h(Modal, {
          open: true,
          title: terminalTitle(term) || terminalAddr,
          description: [term?.machine, term?.foreground?.cwd || term?.cwd, word ? (t(`status_${word}`) || word) : ''].filter(Boolean).join(' · '),
          closeLabel: t('close'),
          className: 'hrd-modal hrd-peek-modal',
          contentClassName: 'hrd-peek-content',
          onClose,
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', onClick: onClose }, t('close')),
            h(Button, { variant: 'primary', onClick: () => { onClose(); store.openInStage(terminalAddr) } }, t('openFullStage'))),
        },
        h('div', { className: 'hrd-peek-body' },
          h(TerminalPane, { terminalAddr, active: true, resumed: true, autoFocus: false, t }),
          h('div', { className: 'hrd-send-row hrd-peek-send' },
            h('input', {
              type: 'text',
              className: 'hrd-send-input',
              value: draft,
              placeholder: t('peekSendPlaceholder'),
              'aria-label': t('peekSendPlaceholder'),
              onChange: e => setDraft(e.target.value),
              onKeyDown: e => {
                if (e.isComposing || e.keyCode === 229) return
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendReply()
                }
              },
            }),
            h(Button, { size: 'sm', variant: 'primary', disabled: sending || !draft.trim(), onClick: sendReply },
              h(IconSendOutlineRegular, { size: 14 }),
              h('span', null, t('send'))))))
      }

      function HerdrManageModal({ modal, onClose }) {
        const t = useT()
        const snap = useSnap()
        const [tab, setTab] = React.useState(modal.kind === 'machines' ? 'machines' : 'new')
        const [name, setName] = React.useState('')
        const [command, setCommand] = React.useState('')
        const [template, setTemplate] = React.useState('')
        const [cwd, setCwd] = React.useState(modal.defaultCwd || '')
        const [machine, setMachine] = React.useState(modal.defaultMachine || '')
        const [keep, setKeep] = React.useState(false)
        const [sshTarget, setSshTarget] = React.useState('')
        const [sshName, setSshName] = React.useState('')
        const [machineMenuOpen, setMachineMenuOpen] = React.useState(false)
        const [tplMenuOpen, setTplMenuOpen] = React.useState(false)
        const [busy, setBusy] = React.useState(false)
        const [err, setErr] = React.useState('')

        const submitNew = () => {
          setBusy(true)
          setErr('')
          const params = {
            ...(name.trim() ? { name: name.trim() } : {}),
            ...(cwd.trim() ? { cwd: cwd.trim() } : {}),
            ...(machine.trim() ? { on: machine.trim() } : {}),
            ...(keep ? { keep: true } : {}),
          }
          if (template) {
            params.argv = command.trim() ? [template, command.trim()] : [template]
          } else if (command.trim()) {
            params.line = command.trim()
          }
          store.rpc('terminal.run', params).then(res => {
            setBusy(false)
            const nextAddr = helpers.addrFromRun(res, machine.trim() || undefined)
            onClose()
            if (nextAddr) {
              if (modal.splitAfter) store.setSplit(true, nextAddr)
              else store.openInStage(nextAddr)
            }
          }, e => {
            setBusy(false)
            setErr(e?.message || String(e))
          })
        }

        const submitMachine = () => {
          if (!sshTarget.trim()) return
          setBusy(true)
          setErr('')
          store.rpc('machine.add', {
            target: sshTarget.trim(),
            ...(sshName.trim() ? { name: sshName.trim() } : {}),
          }).then(() => {
            setBusy(false)
            setSshTarget('')
            setSshName('')
            store.toast(t('machineAdded'))
          }, e => {
            setBusy(false)
            setErr(e?.message || String(e))
          })
        }

        const removeMachine = machineName => {
          store.rpc('machine.rm', { machine: machineName }).then(() => {
            store.toast(t('machineRemoved'))
          }, e => setErr(e?.message || String(e)))
        }

        const removeFinished = addr => {
          store.rpc('terminal.rm', { terminal: addr }).catch(e => setErr(e?.message || String(e)))
        }

        return h(Modal, {
          open: true,
          title: t('manageTitle'),
          closeLabel: t('close'),
          className: 'hrd-modal hrd-manage-modal',
          contentClassName: 'hrd-manage-content',
          onClose: () => { if (!busy) onClose() },
          footer: tab === 'new'
            ? h(React.Fragment, null,
              h(Button, { variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
              h(Button, { variant: 'primary', disabled: busy, onClick: submitNew }, t('launch')))
            : h(Button, { variant: 'outline', onClick: onClose }, t('close')),
        },
        h('div', { className: 'hrd-manage-body' },
          h(SegmentedTabs, {
            label: t('manageTitle'),
            value: tab,
            onChange: setTab,
            items: [
              { id: 'hrd-tab-new', value: 'new', label: t('newTerminal') },
              { id: 'hrd-tab-machines', value: 'machines', label: `${t('machines')} (${snap.machines.length})` },
              { id: 'hrd-tab-finished', value: 'finished', label: `${t('finished')} (${snap.finishedTerminals.length})` },
            ],
          }),
          err ? h('p', { className: 'hrd-error-text', role: 'alert' }, err) : null,
          tab === 'new'
            ? h('div', { className: 'hrd-form' },
              h('div', { className: 'hrd-field' },
                h('span', { className: 'hrd-field-label' }, t('fieldMachine')),
                h(Menu, {
                  open: machineMenuOpen,
                  onClose: () => setMachineMenuOpen(false),
                  portal: true,
                  anchor: h(Button, {
                    variant: 'outline',
                    className: 'hrd-picker-btn',
                    onClick: () => setMachineMenuOpen(v => !v),
                  },
                  h('span', { className: 'hrd-picker-text' }, machine || t('localMachine')),
                  h(IconChevronDownOutlineRegular, { size: 14 })),
                },
                h('button', { type: 'button', role: 'menuitem', className: 'hrd-menu-item', onClick: () => { setMachine(''); setMachineMenuOpen(false) } }, t('localMachine')),
                ...snap.machines.map(m => h('button', {
                  key: m.name,
                  type: 'button',
                  role: 'menuitem',
                  className: 'hrd-menu-item',
                  onClick: () => { setMachine(m.name); setMachineMenuOpen(false) },
                }, `${m.name}${m.connected ? '' : ` (${t('offline')})`}`)))),
              snap.templates.length > 0
                ? h('div', { className: 'hrd-field' },
                  h('span', { className: 'hrd-field-label' }, t('fieldTemplate')),
                  h(Menu, {
                    open: tplMenuOpen,
                    onClose: () => setTplMenuOpen(false),
                    portal: true,
                    anchor: h(Button, {
                      variant: 'outline',
                      className: 'hrd-picker-btn',
                      onClick: () => setTplMenuOpen(v => !v),
                    },
                    h('span', { className: 'hrd-picker-text' }, template || t('noTemplate')),
                    h(IconChevronDownOutlineRegular, { size: 14 })),
                  },
                  h('button', { type: 'button', role: 'menuitem', className: 'hrd-menu-item', onClick: () => { setTemplate(''); setTplMenuOpen(false) } }, t('noTemplate')),
                  ...snap.templates.map(tpl => h('button', {
                    key: tpl.name,
                    type: 'button',
                    role: 'menuitem',
                    className: 'hrd-menu-item',
                    onClick: () => { setTemplate(tpl.name); setTplMenuOpen(false) },
                  }, h('span', null, tpl.name), tpl.description ? h('span', { className: 'hrd-menu-sub' }, tpl.description) : null))))
                : null,
              h('label', { className: 'hrd-field' },
                h('span', { className: 'hrd-field-label' }, template ? t('fieldTask') : t('fieldCommand')),
                h(Input, { value: command, onChange: e => setCommand(e.target.value), placeholder: template ? t('taskPlaceholder') : t('commandPlaceholder') })),
              h('label', { className: 'hrd-field' },
                h('span', { className: 'hrd-field-label' }, t('fieldCwd')),
                h(Input, { value: cwd, onChange: e => setCwd(e.target.value), placeholder: t('cwdPlaceholder') })),
              h('label', { className: 'hrd-field' },
                h('span', { className: 'hrd-field-label' }, t('fieldName')),
                h(Input, { value: name, onChange: e => setName(e.target.value), placeholder: t('namePlaceholder') })),
              h('div', { className: 'hrd-switch-row' },
                h(Switch, { checked: keep, label: t('keepSwitchLabel'), onChange: setKeep }),
                h('span', { className: 'hrd-switch-caption' }, t('keepSwitchHint'))))
            : tab === 'machines'
              ? h('div', { className: 'hrd-form' },
                h('div', { className: 'hrd-inline-add' },
                  h(Input, { value: sshTarget, onChange: e => setSshTarget(e.target.value), placeholder: t('sshTargetPlaceholder') }),
                  h(Input, { value: sshName, onChange: e => setSshName(e.target.value), placeholder: t('sshNamePlaceholder') }),
                  h(Button, { variant: 'primary', disabled: busy || !sshTarget.trim(), onClick: submitMachine }, t('add'))),
                snap.machines.length === 0
                  ? h('p', { className: 'hrd-muted-text' }, t('noMachines'))
                  : h('div', { className: 'hrd-list' },
                    ...snap.machines.map(m => h('div', { key: m.name, className: 'hrd-list-row' },
                      h('span', { className: m.connected ? 'hrd-dot hrd-dot-done' : 'hrd-dot hrd-dot-muted' }),
                      h('div', { className: 'hrd-list-main' },
                        h('span', { className: 'hrd-list-title' }, m.name),
                        h('span', { className: 'hrd-list-sub' }, m.target || m.host || '')),
                      !m.connected
                        ? h(Button, { size: 'sm', variant: 'outline', onClick: () => void store.rpc('machine.connect', { machine: m.name }).catch(e => setErr(e?.message || String(e))) }, t('connect'))
                        : null,
                      h(Button, { size: 'sm', variant: 'ghost', onClick: () => removeMachine(m.name), 'aria-label': t('remove') }, h(IconTrashOutlineRegular, { size: 14 }))))))
              : h('div', { className: 'hrd-list' },
                snap.finishedTerminals.length === 0
                  ? h('p', { className: 'hrd-muted-text' }, t('noFinished'))
                  : snap.finishedTerminals.map(item => h('div', { key: item.addr, className: 'hrd-list-row' },
                    h('div', { className: 'hrd-list-main' },
                      h('span', { className: 'hrd-list-title' }, terminalTitle(item)),
                      h('span', { className: 'hrd-list-sub' }, `${item.addr} · ${item.reason || t('ended')}`)),
                    h(Button, { size: 'sm', variant: 'ghost', onClick: () => { onClose(); store.openPeek(item.addr) } }, t('peek')),
                    h(Button, { size: 'sm', variant: 'ghost', onClick: () => removeFinished(item.addr), 'aria-label': t('remove') }, h(IconTrashOutlineRegular, { size: 14 })))))))
      }

      return { HerdrStagePage, HerdrRightTabPanel, HerdrPeekModal, HerdrManageModal }
    }

    return { createStageViews }
  },
  meta: () => ({
    stylesheets: {
      'client.stage.css': {
        text: () => `.hrd-stage{display:flex;flex-direction:column;height:100%;min-height:0;min-width:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.hrd-stage-header{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:40px;padding:4px 12px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);flex-shrink:0}
.hrd-stage-id{display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto}
.hrd-stage-title{font:var(--dsw-font-xs-13);font-weight:500;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hrd-stage-cwd{font:var(--dsw-font-xxs-12);color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hrd-stage-actions{display:flex;align-items:center;gap:4px;flex-shrink:0}
.hrd-banner{display:flex;align-items:center;gap:8px;padding:8px 12px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-state-warn-label);font:var(--dsw-font-xs-13);flex-shrink:0}
.hrd-banner-text{flex:1 1 auto;min-width:0}
.hrd-banner-actions{display:flex;align-items:center;gap:6px;flex-shrink:0}
.hrd-canvas{display:grid;grid-template-columns:1fr;flex:1 1 0;min-height:0;min-width:0;overflow:hidden}
.hrd-canvas-split{grid-template-columns:1fr 1fr;gap:1px;background:var(--dsw-alias-border-l1)}
.hrd-pane{display:flex;flex-direction:column;min-height:0;min-width:0;background:var(--dsw-alias-bg-base);position:relative}
.hrd-pane-active{box-shadow:inset 0 2px 0 0 var(--dsw-alias-state-business-primary)}
.hrd-pane-bar{display:flex;align-items:center;gap:6px;height:30px;padding:0 10px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);flex-shrink:0}
.hrd-pane-title{flex:1 1 auto;min-width:0;font:var(--dsw-font-xxs-12);font-weight:500;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hrd-empty-stage{flex:1 1 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:24px;text-align:center;color:var(--dsw-alias-label-secondary)}
.hrd-empty-title{margin:0;font:var(--dsw-font-s-14);font-weight:500;color:var(--dsw-alias-label-primary)}
.hrd-empty-desc{margin:0;max-width:420px;font:var(--dsw-font-xs-13);color:var(--dsw-alias-label-tertiary)}
.hrd-empty-btns{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:8px}
.hrd-empty-inline{flex:1 1 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:16px;font:var(--dsw-font-xs-13);color:var(--dsw-alias-label-tertiary)}
.hrd-error-inline{padding:12px;font:var(--dsw-font-xs-13);color:var(--dsw-alias-state-error-primary)}
.hrd-error-text{margin:0;font:var(--dsw-font-xs-13);color:var(--dsw-alias-state-error-primary)}
.hrd-muted-text{margin:0;font:var(--dsw-font-xs-13);color:var(--dsw-alias-label-tertiary)}
.hrd-child-strip{display:flex;align-items:center;gap:6px;padding:6px 12px;border-top:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);overflow-x:auto;flex-shrink:0}
.hrd-child-label{font:var(--dsw-font-xxxs-11);color:var(--dsw-alias-label-tertiary);flex-shrink:0}
.hrd-child-chip{display:inline-flex;align-items:center;gap:6px;padding:3px 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxs-12);cursor:pointer;flex-shrink:0}
.hrd-child-chip:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:1px}
.hrd-child-name{max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hrd-right-panel{display:flex;flex-direction:column;height:100%;min-height:0;min-width:0;background:var(--dsw-alias-bg-base)}
.hrd-right-bar{display:flex;align-items:center;gap:6px;padding:4px 8px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);flex-shrink:0}
.hrd-reader{display:flex;flex-direction:column;flex:1 1 0;min-height:0;min-width:0;background:var(--dsw-alias-bg-base)}
.hrd-reader-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 10px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);flex-shrink:0}
.hrd-reader-hint{font:var(--dsw-font-xxs-12);color:var(--dsw-alias-label-tertiary)}
.hrd-reader-actions{display:flex;align-items:center;gap:4px}
.hrd-reader-pre{flex:1 1 0;min-height:0;margin:0;padding:12px;overflow:auto;font:var(--dsw-font-markdown-code-block-small);color:var(--dsw-alias-label-primary);white-space:pre-wrap;word-break:break-word;user-select:text;-webkit-user-select:text}
.hrd-mobile-dock{display:flex;flex-direction:column;gap:6px;padding:6px 10px calc(8px + env(safe-area-inset-bottom,0px));border-top:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);flex-shrink:0}
.hrd-key-strip{display:flex;align-items:center;gap:6px;overflow-x:auto}
.hrd-key-pill{padding:5px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxs-12);font-weight:500;cursor:pointer;flex-shrink:0}
.hrd-key-pill:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:1px}
.hrd-key-danger{color:var(--dsw-alias-state-error-primary)}
.hrd-send-row{display:flex;align-items:center;gap:6px}
.hrd-send-input{flex:1 1 0;min-width:0;height:36px;padding:0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13)}
.hrd-send-input:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:1px}
@media (pointer: coarse){.hrd-send-input{font-size:16px;height:40px}}
.hrd-peek-modal{width:min(920px,100%);max-height:86dvh}
.hrd-peek-content{display:flex;flex-direction:column;min-height:0;padding:0}
.hrd-peek-body{display:flex;flex-direction:column;height:min(62dvh,560px);min-height:260px}
.hrd-peek-send{padding:8px 12px;border-top:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.hrd-manage-modal{width:min(560px,100%);max-height:84dvh}
.hrd-manage-content{padding:12px 16px}
.hrd-manage-body{display:flex;flex-direction:column;gap:12px}
.hrd-form{display:flex;flex-direction:column;gap:10px}
.hrd-field{display:flex;flex-direction:column;gap:4px}
.hrd-field-label{font:var(--dsw-font-xxs-12);font-weight:500;color:var(--dsw-alias-label-secondary)}
.hrd-picker-btn{width:100%;justify-content:space-between}
.hrd-picker-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hrd-switch-row{display:flex;align-items:center;gap:8px;padding-top:4px}
.hrd-switch-caption{font:var(--dsw-font-xxs-12);color:var(--dsw-alias-label-tertiary)}
.hrd-inline-add{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.hrd-list{display:flex;flex-direction:column;gap:6px;max-height:280px;overflow:auto}
.hrd-list-row{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-1)}
.hrd-list-main{display:flex;flex-direction:column;flex:1 1 auto;min-width:0}
.hrd-list-title{font:var(--dsw-font-xs-13);font-weight:500;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hrd-list-sub{font:var(--dsw-font-xxxs-11);color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hrd-menu-item{display:flex;align-items:center;gap:8px;width:100%;padding:6px 10px;border:0;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);text-align:left;cursor:pointer}
.hrd-menu-item:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:-1px}
.hrd-menu-sub{margin-left:auto;max-width:140px;font:var(--dsw-font-xxxs-11);color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hrd-menu-sep{border-top:1px solid var(--dsw-alias-border-l1);margin-top:4px;padding-top:8px}
.hrd-menu-danger{color:var(--dsw-alias-state-error-primary)}
@media (hover: hover){.hrd-child-chip:hover,.hrd-key-pill:hover,.hrd-menu-item:hover{background:var(--dsw-alias-interactive-bg-hover)}}`,
      },
    },
  }),
})
