window.__ModuleLoader__.load({
  id: 'dsh-herdr',
  chunk: 'client.stage.js',
  factory(require) {
    const React = require('react')
    const primitives = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const {
      Button, Input, Menu, Modal, SegmentedTabs, Switch, Tag, Tooltip, writeClipboard,
      IconCheckOutlineRegular, IconChevronDownOutlineRegular, IconCloseOutlineRegular,
      IconCompareSplitOutlineRegular, IconCopyOutlineRegular, IconEyeOutlineRegular,
      IconPanelLeftOutlineRegular, IconPinFillRegular, IconPinOutlineRegular, IconPlusOutlineRegular,
      IconRefreshOutlineRegular, IconRemoteConnectionOutlineRegular, IconSendOutlineRegular,
      IconStopFillRegular, IconTrashOutlineRegular,
      IconWarningTriangleOutlineRegular, IconWifiOffOutlineRegular, IconWrapLinesOutlineRegular,
    } = primitives
    const MoreIcon = primitives.IconEllipsisOutlineRegular || null
    const FolderIcon = primitives.IconFolderOpenOutlineRegular || null
    const LinkIcon = primitives.IconLinkOutlineRegular || null
    const DisclosureRow = primitives.DisclosureRow || null
    const TextShimmer = primitives.TextShimmer || null
    const isBehindModal = primitives.isBehindModal || null
    function readSelectedPlainText() {
      try {
        const sel = window.getSelection?.()
        if (!sel || sel.isCollapsed) return ''
        const anchor = sel.anchorNode
        const el = anchor && anchor.nodeType === 1 ? anchor : anchor?.parentElement
        if (!el?.closest?.('.hrd-plain-pre')) return ''
        return String(sel.toString() || '').trim()
      } catch {
        return ''
      }
    }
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
    function useXtermModule(enabled) {
      const [mod, setMod] = React.useState(() => xtermMod)
      const [err, setErr] = React.useState(null)
      const [attempt, setAttempt] = React.useState(0)
      React.useEffect(() => {
        if (!enabled) return undefined
        if (xtermMod) {
          setMod(xtermMod)
          setErr(null)
          return undefined
        }
        let alive = true
        setErr(null)
        loadXterm().then(loaded => { if (alive) setMod(loaded) }, e => { if (alive) setErr(e?.message || String(e)) })
        return () => { alive = false }
      }, [enabled, attempt])
      return { mod, err, retry: () => setAttempt(n => n + 1) }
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
    function statusTagTone(word) {
      if (word === 'blocked') return 'warning'
      if (word === 'error' || word === 'lost') return 'danger'
      if (word === 'working') return 'info'
      return 'outline'
    }
    function isTransientClose(reason) {
      return reason === 'bridge_disconnected' || reason === 'disconnected' || reason === 'reconnecting'
    }
    function formatFinishedSummary(term, t) {
      if (!term) return t('terminalFinishedBanner')
      const parts = [t('terminalFinishedBanner')]
      if (typeof term.exit_code === 'number') parts.push(t('exitCode', { code: term.exit_code }))
      else if (term.signal != null) parts.push(t('signalExit', { signal: term.signal }))
      else if (term.reason) parts.push(term.reason)
      return parts.join(' · ')
    }
    const MOBILE_KEYS = [
      { id: 'esc', label: 'Esc', keys: ['esc'] },
      { id: 'tab', label: 'Tab', keys: ['tab'] },
      { id: 'ctrl+c', label: 'Ctrl+C', keys: ['ctrl+c'] },
      { id: 'up', label: '↑', keys: ['up'] },
      { id: 'down', label: '↓', keys: ['down'] },
      { id: 'enter', label: '↵', keys: ['enter'] },
    ]
    const PEEK_KEYS = [
      { id: 'esc', label: 'Esc', keys: ['esc'] },
      { id: 'tab', label: 'Tab', keys: ['tab'] },
      { id: 'ctrl+c', label: 'Ctrl+C', keys: ['ctrl+c'] },
      { id: 'enter', label: '↵', keys: ['enter'] },
    ]
    const STAGE_EN = {
      newShort: 'New',
      manageTitle: 'Herdr Terminals',
      unsplit: 'Single view',
      swapPanes: 'Swap panes',
      switchTerminal: 'Switch terminal',
      textMode: 'Plain text mode',
      liveMode: 'Live terminal mode',
      textShort: 'Text',
      liveShort: 'Live',
      viewPlainText: 'Plain text',
      textModeHint: 'Selectable plain-text output',
      refresh: 'Refresh',
      copyText: 'Copy text',
      copyPath: 'Copy path',
      copiedPath: 'Path copied',
      keepOnTip: 'Kept across restarts (click to turn off)',
      keepOffTip: 'Not kept across restarts (click to keep)',
      copyAttachTip: 'Copy hc attach command for native terminal',
      viewOutput: 'Output',
      closePane: 'Close pane',
      cancel: 'Cancel',
      clearFinished: 'Review removal ({n})',
      confirmRemoval: 'Remove {n} records',
      removeWarning: 'Remove these finished terminals? Their saved output will no longer be available. Active terminals are not affected.',
      cleanupResult: '{ok} removed · {failed} failed',
      retryFailed: 'Retry failed ({n})',
      cleanupTitle: 'Remove finished terminals',
      removedRecords: 'Removed records',
      cleanupBusy: 'Removing records…',
      targetChanged: 'The target changed or is no longer available. Check the terminal list.',
      endWarning: 'Ending this terminal interrupts its running processes. To keep them running, close only the view.',
      endTitle: 'End terminal?',
      unknownCwd: 'Unknown directory',
      sendingTo: 'Send to {target}',
      screenLabel: 'Screen output',
      screenClipped: 'Only the latest output was returned.',
      truncated: 'Showing the first 4000 characters',
      showFull: 'Show full text',
      showLess: 'Show less',
      reattach: 'Reattach',
      emptyScreen: 'No output yet.',
      emptyStageTitle: 'No active terminals',
      emptyStageDesc: 'Start a persistent shell or coding agent terminal that stays alive across reloads.',
      rightTabEmpty: 'No active terminal yet.',
      terminalNotFound: 'This terminal is no longer available.',
      coreConnecting: 'Connecting to herdr-core…',
      coreDisconnected: 'herdr-core is not running',
      connectCoreFirst: 'herdr-core is offline',
      reconnectingStream: 'Reconnecting terminal stream…',
      terminalFinishedBanner: 'Terminal ended',
      exitCode: 'exit {code}',
      signalExit: 'signal {signal}',
      holderLost: 'Terminal host connection was lost.',
      startingCore: 'Starting…',
      streamClosed: 'Stream closed',
      ended: 'Ended',
      subagents: 'Subagents',
      quickKeys: 'Terminal keys',
      interrupting: 'Stopping…',
      interruptSent: 'Stop signal sent',
      sendPlaceholder: 'Send text to terminal…',
      peekSendPlaceholder: 'Reply to terminal…',
      blockedReplyHint: 'Waiting for input — send a reply or key to continue',
      sentToTerminal: 'Sent to terminal',
      fieldMachine: 'Machine',
      localMachine: 'Local machine',
      offline: 'offline',
      fieldTemplate: 'Template',
      noTemplate: 'Default shell / custom command',
      fieldCommand: 'Command (optional)',
      fieldTask: 'Task prompt (optional)',
      commandPlaceholder: 'e.g. claude or pnpm dev',
      taskPlaceholder: 'Initial task for template…',
      fieldCwd: 'Working directory',
      cwdPlaceholder: 'Defaults to active folder',
      pickWorkspace: 'Folders',
      workspaceDir: 'Workspaces',
      homeDirectory: 'Home folder',
      fieldName: 'Name (optional)',
      namePlaceholder: 'e.g. review or web',
      keepSwitchLabel: 'Keep terminal across restarts',
      keepSwitchHint: 'Automatically recover this shell after a restart',
      sshTargetPlaceholder: 'SSH host or user@host',
      sshNamePlaceholder: 'Alias (optional)',
      machineAdded: 'Machine added',
      machineRemoved: 'Machine removed',
      noMachines: 'No remote SSH machines added.',
      noFinished: 'No finished terminals retained.',
      finishedTerminals: 'Finished terminals', copied: 'Copied', openFullStage: 'Open full stage', terminalEnded: 'Terminal ended',
      launch: 'Start', add: 'Add', connect: 'Connect', remove: 'Remove',
      loading: 'Loading…', noTerminalSelected: 'Select a terminal from the sidebar.', interrupt: 'Stop', send: 'Send',
      attentionPrompt: '{name} needs attention', donePrompt: '{name} finished', mentionGroup: 'Herdr terminals', sessionPanelEmpty: 'No terminals linked to this session.',
      newBoundShell: 'New terminal for chat', sessionPanelOfflineOpen: 'Herdr offline · Open to reconnect', sectionBound: 'Linked', sectionNearby: 'Workspace',
      tvTitle: 'Herdr', tv_run: 'Start terminal', tv_read: 'Read screen', tv_list: 'List terminals',
      tv_send: 'Send text', tv_keys: 'Send keys', tv_interrupt: 'Interrupt', tv_wait: 'Wait for output',
      tv_label: 'Update labels', tv_keep: 'Update retention', tv_kill: 'End terminal', tvLocal: 'Local',
      tvCount: 'Terminals: {n}', tvOk: 'Succeeded', tvError: 'Error', tvStopped: 'Stopped',
    }
    const STAGE_ZH = {
      newShort: '新建',
      manageTitle: 'Herdr 终端',
      unsplit: '单屏视图',
      swapPanes: '交换分栏',
      switchTerminal: '切换终端',
      textMode: '纯文本阅读模式',
      liveMode: '实时终端模式',
      textShort: '文本',
      liveShort: '实时',
      viewPlainText: '查看文本',
      textModeHint: '可划词复制的纯文本输出',
      refresh: '刷新',
      copyText: '复制文本',
      copyPath: '复制路径',
      copiedPath: '已复制路径',
      keepOnTip: '已开启重启保留（点击关闭）',
      keepOffTip: '未开启重启保留（点击开启）',
      copyAttachTip: '复制命令在原生终端接管',
      viewOutput: '查看输出',
      closePane: '关闭分栏',
      cancel: '取消',
      clearFinished: '核对清理范围（{n}）',
      confirmRemoval: '移除 {n} 条记录',
      removeWarning: '移除以下已结束终端后，将无法再查看留存的输出。运行中的终端不受影响。',
      cleanupResult: '成功移除 {ok} 条，失败 {failed} 条',
      retryFailed: '仅重试失败项（{n}）',
      cleanupTitle: '清理已结束终端',
      removedRecords: '已移除记录',
      cleanupBusy: '正在移除记录…',
      targetChanged: '目标已变化或不可用，请重新核对终端列表。',
      endWarning: '结束终端会中断其中正在运行的进程。若要保留进程，请只关闭视图。',
      endTitle: '结束终端？',
      unknownCwd: '目录未知',
      sendingTo: '发送至 {target}',
      screenLabel: '屏幕输出',
      screenClipped: '仅返回了最近的输出。',
      truncated: '仅显示前 4000 个字符',
      showFull: '显示全文',
      showLess: '收起全文',
      reattach: '重新连接',
      emptyScreen: '暂无输出。',
      emptyStageTitle: '暂无活跃终端',
      emptyStageDesc: '启动一个刷新页面后仍保持运行的持久 Shell 或编码代理终端。',
      rightTabEmpty: '暂无运行中的终端。',
      terminalNotFound: '该终端已不存在。',
      coreConnecting: '正在连接 herdr-core…',
      coreDisconnected: 'herdr-core 未启动',
      connectCoreFirst: 'herdr-core 未连接',
      reconnectingStream: '正在重连终端流…',
      terminalFinishedBanner: '终端已结束',
      exitCode: '退出码 {code}',
      signalExit: '信号 {signal}',
      holderLost: '终端宿主连接已断开。',
      startingCore: '启动中…',
      streamClosed: '终端流已关闭',
      ended: '已结束',
      subagents: '子代理',
      quickKeys: '终端快捷按键',
      interrupting: '中断中…',
      interruptSent: '已发送中断信号',
      sendPlaceholder: '输入文本发送到终端…',
      peekSendPlaceholder: '快速回复该终端…',
      blockedReplyHint: '等待输入，发送回复或按键以继续',
      sentToTerminal: '已发送到终端',
      fieldMachine: '目标机器',
      localMachine: '本机',
      offline: '离线',
      fieldTemplate: '模板',
      noTemplate: '默认 Shell / 自定义命令',
      fieldCommand: '命令（可选）',
      fieldTask: '任务提示（可选）',
      commandPlaceholder: '例如 claude 或 pnpm dev',
      taskPlaceholder: '传给模板的初始任务…',
      fieldCwd: '工作目录',
      cwdPlaceholder: '默认使用当前目录',
      pickWorkspace: '目录',
      workspaceDir: '工作区',
      homeDirectory: '用户主目录',
      fieldName: '名称（可选）',
      namePlaceholder: '例如 review 或 web',
      keepSwitchLabel: '重启后自动恢复终端',
      keepSwitchHint: '服务重启后自动拉起该终端',
      sshTargetPlaceholder: 'SSH 主机或 user@host',
      sshNamePlaceholder: '别名（可选）',
      machineAdded: '已添加机器',
      machineRemoved: '已移除机器',
      noMachines: '暂未添加远程 SSH 机器。',
      noFinished: '暂无已结束终端记录。',
      finishedTerminals: '已结束终端', copied: '已复制', openFullStage: '在主区打开', terminalEnded: '已结束终端',
      launch: '启动', add: '添加', connect: '连接', remove: '移除',
      loading: '加载中…', noTerminalSelected: '请从左侧栏选择一个终端。', interrupt: '中断', send: '发送',
      attentionPrompt: '{name} 等待处理', donePrompt: '{name} 已完成', mentionGroup: 'Herdr 终端', sessionPanelEmpty: '当前会话暂无关联终端。',
      newBoundShell: '为当前会话新建终端', sessionPanelOfflineOpen: 'Herdr 已断开 · 点击打开', sectionBound: '已关联', sectionNearby: '同目录',
      tvTitle: 'Herdr', tv_run: '启动终端', tv_read: '读取屏幕', tv_list: '列出终端',
      tv_send: '发送文本', tv_keys: '发送按键', tv_interrupt: '中断命令', tv_wait: '等待输出',
      tv_label: '更新标签', tv_keep: '更新保留设置', tv_kill: '结束终端', tvLocal: '本机',
      tvCount: '{n} 个终端', tvOk: '成功', tvError: '出错', tvStopped: '已停止',
    }
    function createStageViews({ store, useT: useBaseT, getLang, useIsDark, useTerminalTheme, useWorkspacesList, helpers }) {
      const useT = () => {
        const baseT = useBaseT()
        const lang = typeof getLang === 'function' ? getLang() : 'en'
        const dict = String(lang || '').toLowerCase().startsWith('zh') ? STAGE_ZH : STAGE_EN
        return (key, vars) => {
          const hit = dict[key]
          if (hit !== undefined) {
            return vars ? String(hit).replace(/\{(\w+)\}/g, (_, k) => (vars[k] == null ? '' : String(vars[k]))) : hit
          }
          return baseT(key, vars)
        }
      }
      const useSnap = () => React.useSyncExternalStore(store.subscribe, store.getSnapshot)
      const readTermTheme = useTerminalTheme || (() => ({ isDark: useIsDark(), fontSize: 13, fontFamily: '' }))
      const readWorkspaces = useWorkspacesList || (() => [])
      const { terminalTitle, statusWord, statusDetail, statusDotClass } = helpers
      const TerminalGlyph = helpers.HerdrGlyph || (({ size = 16 }) => h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
      },
      h('rect', { x: 3, y: 4, width: 18, height: 16, rx: 2.5 }),
      h('path', { d: 'M7.5 9.5l3 2.5-3 2.5' }),
      h('path', { d: 'M12.5 14.5h4' })))
      const menuRowLabel = (main, sub) => (sub
        ? h('span', { className: 'hrd-mi-row' },
          h('span', { className: 'hrd-mi-main', title: main }, main),
          h('span', { className: 'hrd-mi-sub', title: sub }, sub))
        : main)
      const buildTerminalMenuItems = (snap, t, opts = {}) => {
        const items = []
        if (snap.liveTerminals.length > 0) {
          if (opts.groupLabels) items.push({ type: 'label', id: 'lbl-live', text: t('liveTerminals') })
          for (const item of snap.liveTerminals) {
            items.push({
              id: item.addr,
              label: menuRowLabel(terminalTitle(item), item.machine || helpers.shortPath(item.foreground?.cwd || item.cwd) || item.addr),
              icon: h('span', { className: statusDotClass(statusWord(item)) }),
            })
          }
        }
        if (opts.includeFinished && snap.finishedTerminals.length > 0) {
          if (items.length > 0) items.push({ type: 'separator', id: 'sep-fin' })
          if (opts.groupLabels) items.push({ type: 'label', id: 'lbl-fin', text: t('finishedTerminals') })
          for (const item of snap.finishedTerminals.slice(0, opts.finishedLimit || 6)) {
            items.push({
              id: item.addr,
              label: menuRowLabel(terminalTitle(item), item.addr),
              icon: h('span', { className: statusDotClass('finished') }),
            })
          }
        }
        if (opts.includeNew && snap.isReady) {
          if (items.length > 0) items.push({ type: 'separator', id: 'sep-new' })
          items.push({
            id: '__new_shell__',
            label: t('quickShell'),
            icon: h(IconPlusOutlineRegular, { size: 15 }),
          })
        }
        return items
      }
      function PlainTextReader({ terminalAddr, t }) {
        const [lines, setLines] = React.useState('')
        const [loading, setLoading] = React.useState(true)
        const [err, setErr] = React.useState('')
        const [copied, setCopied] = React.useState(false)
        const reqSeqRef = React.useRef(0)
        const refresh = React.useCallback(() => {
          if (!terminalAddr) return
          const seq = ++reqSeqRef.current
          setLoading(true)
          setErr('')
          store.rpc('terminal.read', { terminal: terminalAddr, lines: 500 }).then(res => {
            if (seq !== reqSeqRef.current) return
            const text = typeof res === 'string' ? res : (res?.text ?? res?.screen ?? res?.output ?? '')
            setLines(String(text))
            setLoading(false)
          }, e => {
            if (seq !== reqSeqRef.current) return
            setErr(e?.message || String(e))
            setLoading(false)
          })
        }, [terminalAddr])
        React.useEffect(() => { refresh() }, [refresh])
        const copyAll = () => {
          void writeClipboard(lines).then(ok => {
            if (ok === true) {
              setCopied(true)
              window.setTimeout(() => setCopied(false), 1400)
            } else {
              store.toast(t('copyFailed'), 'error')
            }
          }, () => store.toast(t('copyFailed'), 'error'))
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
              ? h('div', { className: 'hrd-empty-inline', role: 'alert' },
                h('p', { className: 'hrd-error-text' }, err),
                h(Button, { size: 'sm', variant: 'outline', onClick: refresh }, t('retry')))
              : h('pre', { className: 'hrd-reader-pre' }, lines || t('emptyScreen')))
      }
      const drafts = new Map()
      const draftListeners = new Set()
      store.subscribe(() => {
        if (!drafts.size) return
        const state = store.getSnapshot()
        if (!state.isReady) return
        for (const [addr, entry] of drafts) {
          const term = state.terminalsByAddr.get(addr)
          if (!term || term.state === 'finished' || term.machine !== entry.machine || state.restartSeqByAddr[addr] !== entry.restart) drafts.delete(addr)
        }
      })
      const subscribeDrafts = fn => {
        draftListeners.add(fn)
        return () => draftListeners.delete(fn)
      }
      const publishDraft = (addr, entry) => {
        if (entry.text || entry.sending) drafts.set(addr, entry)
        else drafts.delete(addr)
        for (const fn of draftListeners) fn()
      }
      const targetLabel = (term, t) => {
        const title = terminalTitle(term)
        return [term?.machine || t('localMachine'), title, title !== term?.addr && term?.addr].filter(Boolean).join(' · ')
      }
      function useCommandDraft(term, t) {
        const addr = term?.addr
        const snap = useSnap()
        const machine = term?.machine
        const restart = snap.restartSeqByAddr[addr]
        const entry = React.useSyncExternalStore(subscribeDrafts, () => {
          const record = drafts.get(addr)
          return record?.machine === machine && record?.restart === restart ? record : undefined
        })
        const draft = entry?.text || ''
        const sending = Boolean(entry?.sending)
        const ready = snap.isReady && term && term.state !== 'finished'
        const setDraft = text => publishDraft(addr, { machine, restart, text, sending: drafts.get(addr)?.sending })
        const send = async () => {
          const current = store.getSnapshot()
          const target = current.terminalsByAddr.get(addr)
          const text = draft.trim()
          if (!text || sending || drafts.get(addr) !== entry) return
          if (!current.isReady || !target || target.state === 'finished' || target.machine !== machine || current.restartSeqByAddr[addr] !== restart) {
            store.toast(t('targetChanged'), 'error')
            return
          }
          const submitted = { ...entry, sending: true }
          publishDraft(addr, submitted)
          let sent = false
          try {
            await store.rpc('terminal.send', { terminal: addr, text, ...(statusWord(target) === 'blocked' ? { force: true } : {}) })
            sent = true
          } catch (e) {
            store.toast(`${targetLabel(term, t)}: ${e?.message || t('actionFailed')}`, 'error')
          } finally {
            const latest = drafts.get(addr)
            if (latest?.machine === machine && latest.restart === restart) {
              publishDraft(addr, { ...latest, sending: false, text: sent && latest === submitted ? '' : latest.text })
            }
          }
          return sent
        }
        return { draft, setDraft, sending, send, ready }
      }
      function MobileCommandDock({ term, t, onToast }) {
        const terminalAddr = term.addr
        const { draft, setDraft, sending, send: sendText, ready } = useCommandDraft(term, t)
        const [interrupting, setInterrupting] = React.useState(false)
        const sendKeys = keys => {
          if (!terminalAddr) return
          store.rpc('terminal.keys', { terminal: terminalAddr, keys }).catch(e => {
            onToast?.(e?.message || t('actionFailed'), 'error')
          })
        }
        const sendInterrupt = () => {
          if (!terminalAddr || interrupting) return
          setInterrupting(true)
          store.rpc('terminal.interrupt', { terminal: terminalAddr }).then(() => {
            setInterrupting(false)
            onToast?.(t('interruptSent'))
          }, e => {
            setInterrupting(false)
            onToast?.(e?.message || t('actionFailed'), 'error')
          })
        }
        return h('div', { className: 'hrd-mobile-dock' },
          h('div', { className: 'hrd-field-label hrd-review', role: 'status' }, t('sendingTo', { target: targetLabel(term, t) })),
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
              disabled: interrupting,
              onClick: sendInterrupt,
            }, interrupting ? t('interrupting') : t('interrupt'))),
          h('div', { className: 'hrd-send-row' },
            h(Input, {
              key: terminalAddr, className: 'hrd-input hrd-send-input-wrap',
              value: draft,
              placeholder: t('sendPlaceholder'),
              'aria-label': t('sendPlaceholder'),
              onChange: e => setDraft(e.target.value),
              onKeyDown: e => {
                if (e.repeat || e.nativeEvent?.isComposing || e.isComposing || e.keyCode === 229) return
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendText()
                }
              },
            }),
            h(Button, {
              size: 'md',
              variant: 'primary',
              className: 'hrd-send-btn',
              disabled: !ready || sending || !draft.trim(),
              onClick: sendText,
              'aria-label': t('send'),
            }, h(IconSendOutlineRegular, { size: 15 }))))
      }
      function TerminalPane({
        terminalAddr,
        active,
        observe = false,
        resumed = false,
        autoFocus = false,
        visible = true,
        textMode = false,
        onToggleTextMode,
        onFocusPane,
        onClosePane,
        onPickTerminal,
        onSwapPanes,
        showPaneHeader = false,
        t,
      }) {
        const snap = useSnap()
        const termTheme = readTermTheme()
        const term = terminalAddr ? (snap.terminalsByAddr.get(terminalAddr) || null) : null
        const word = statusWord(term)
        const isFinished = term?.state === 'finished'
        const restartSeq = terminalAddr ? (snap.restartSeqByAddr?.[terminalAddr] || 0) : 0
        const [hadLiveAttach, setHadLiveAttach] = React.useState(false)
        const [sizeState, setSizeState] = React.useState(null)
        const [streamErr, setStreamErr] = React.useState('')
        const [closedReason, setClosedReason] = React.useState(null)
        const [retryKey, setRetryKey] = React.useState(0)
        const [pickerOpen, setPickerOpen] = React.useState(false)
        const [removing, setRemoving] = React.useState(false)
        React.useEffect(() => {
          setHadLiveAttach(false)
          setStreamErr('')
          setClosedReason(null)
          setSizeState(null)
          setRemoving(false)
        }, [terminalAddr])
        React.useEffect(() => {
          if (snap.isReady) {
            setStreamErr(prev => (prev && /not ready|not connected|disconnected|changed during attach/i.test(prev) ? '' : prev))
            setClosedReason(prev => (isTransientClose(prev) ? null : prev))
          }
        }, [snap.isReady, snap.readyEpoch])
        React.useEffect(() => {
          if (restartSeq > 0) {
            setStreamErr('')
            setClosedReason(null)
          }
        }, [restartSeq])
        const needsXterm = Boolean(term && !textMode && (!isFinished || hadLiveAttach) && (snap.isReady || hadLiveAttach))
        const { mod, err: modErr, retry: retryMod } = useXtermModule(needsXterm)
        const removeThis = () => {
          if (!terminalAddr || removing) return
          setRemoving(true)
          store.rpc('terminal.rm', { terminal: terminalAddr }).then(() => {
            setRemoving(false)
          }, e => {
            setRemoving(false)
            store.toast(e?.message || t('actionFailed'), 'error')
          })
        }
        const renderHeader = () => {
          if (!showPaneHeader) return null
          const titleLabel = terminalTitle(term) || terminalAddr
          const paneItems = onPickTerminal ? buildTerminalMenuItems(snap, t, { includeFinished: true, finishedLimit: 4 }) : []
          const titleNode = onPickTerminal && paneItems.length > 1
            ? h(Menu, {
              className: 'hrd-picker-menu',
              open: pickerOpen,
              onClose: () => setPickerOpen(false),
              portal: true,
              selection: 'check',
              selectedId: terminalAddr || undefined,
              maxVisibleRows: 10,
              items: paneItems,
              onSelect: id => { setPickerOpen(false); onPickTerminal(id) },
              anchor: h('button', {
                type: 'button',
                className: 'hrd-pane-picker',
                onClick: e => { e.stopPropagation(); setPickerOpen(v => !v) },
              },
              h('span', { className: 'hrd-pane-title', title: titleLabel }, titleLabel),
              h(IconChevronDownOutlineRegular, { size: 12 })),
            })
            : h('span', { className: 'hrd-pane-title', title: titleLabel }, titleLabel)
          return h('div', { className: 'hrd-pane-bar' },
            h('span', { className: statusDotClass(word) }),
            titleNode,
            h('div', { className: 'hrd-pane-bar-actions' },
              sizeState && !sizeState.leads
                ? h(Tag, { tone: 'outline' }, `${sizeState.cols}×${sizeState.rows}`)
                : null,
              onSwapPanes
                ? h(Tooltip, { label: t('swapPanes'), portal: true },
                  h('button', {
                    type: 'button',
                    className: 'hrd-icon-btn',
                    'aria-label': t('swapPanes'),
                    onClick: e => { e.stopPropagation(); onSwapPanes() },
                  }, h(IconCompareSplitOutlineRegular, { size: 14 })))
                : null,
              onClosePane
                ? h(Tooltip, { label: t('closePane'), portal: true },
                  h('button', {
                    type: 'button',
                    className: 'hrd-icon-btn',
                    'aria-label': t('closePane'),
                    onClick: e => { e.stopPropagation(); onClosePane() },
                  }, h(IconCloseOutlineRegular, { size: 14 })))
                : null))
        }
        const renderOverlayStrip = () => {
          if (isFinished) {
            return h('div', { className: 'hrd-pane-strip', role: 'status' },
              h('span', { className: 'hrd-pane-strip-text', title: formatFinishedSummary(term, t) }, formatFinishedSummary(term, t)),
              h('div', { className: 'hrd-pane-strip-actions' },
                onToggleTextMode
                  ? h(Button, { size: 'sm', variant: 'outline', onClick: () => onToggleTextMode(true) }, t('viewPlainText'))
                  : null,
                h(Button, { size: 'sm', variant: 'ghost', disabled: removing, onClick: removeThis }, t('remove'))))
          }
          if (!snap.isReady) {
            return h('div', { className: 'hrd-pane-strip', role: 'status' },
              h('span', { className: 'hrd-pane-strip-text' }, snap.bridgeStatus !== 'open' ? t('bridgeReconnecting') : t('reconnectingStream')))
          }
          if (streamErr) {
            return h('div', { className: 'hrd-pane-strip hrd-pane-strip-err', role: 'alert' },
              h('span', { className: 'hrd-pane-strip-text', title: streamErr }, streamErr),
              h('div', { className: 'hrd-pane-strip-actions' },
                h(Button, { size: 'sm', variant: 'outline', onClick: () => { setStreamErr(''); setClosedReason(null); setRetryKey(n => n + 1) } }, t('retry')),
                onToggleTextMode
                  ? h(Button, { size: 'sm', variant: 'ghost', onClick: () => onToggleTextMode(true) }, t('viewPlainText'))
                  : null))
          }
          if (closedReason && !isTransientClose(closedReason)) {
            return h('div', { className: 'hrd-pane-strip hrd-pane-strip-warn', role: 'status' },
              h('span', { className: 'hrd-pane-strip-text' }, term?.lost ? t('holderLost') : `${t('streamClosed')}: ${closedReason}`),
              h('div', { className: 'hrd-pane-strip-actions' },
                h(Button, { size: 'sm', variant: 'outline', onClick: () => { setClosedReason(null); setStreamErr(''); setRetryKey(n => n + 1) } }, t('reattach')),
                onToggleTextMode
                  ? h(Button, { size: 'sm', variant: 'ghost', onClick: () => onToggleTextMode(true) }, t('viewPlainText'))
                  : null))
          }
          return null
        }
        let body
        if (!term) {
          body = h('div', { className: 'hrd-empty-inline' }, t('terminalNotFound'))
        } else if (textMode) {
          body = h(PlainTextReader, { terminalAddr, t })
        } else if (isFinished && !hadLiveAttach) {
          body = h(React.Fragment, null,
            h('div', { className: 'hrd-pane-strip', role: 'status' },
              h('span', { className: 'hrd-pane-strip-text', title: formatFinishedSummary(term, t) }, formatFinishedSummary(term, t)),
              h('div', { className: 'hrd-pane-strip-actions' },
                h(Button, { size: 'sm', variant: 'ghost', disabled: removing, onClick: removeThis }, t('remove')))),
            h(PlainTextReader, { terminalAddr, t }))
        } else if (!snap.isReady && !hadLiveAttach) {
          body = h('div', { className: 'hrd-empty-inline', role: 'status' },
            snap.bridgeStatus !== 'open'
              ? t('bridgeReconnecting')
              : (snap.coreStatus === 'connecting' || snap.coreStatus === 'handshaking' || snap.coreStatus === 'bootstrapping'
                ? t('coreConnecting')
                : t('coreDisconnected')))
        } else if (modErr) {
          body = h('div', { className: 'hrd-empty-inline', role: 'alert' },
            h('p', { className: 'hrd-error-text' }, modErr),
            h(Button, { size: 'sm', variant: 'outline', onClick: retryMod }, t('retry')))
        } else if (!mod) {
          body = h('div', { className: 'hrd-empty-inline' }, t('loadingTerminal'))
        } else {
          body = h(React.Fragment, null,
            renderOverlayStrip(),
            h(mod.XtermSurface, {
              key: terminalAddr,
              store,
              terminalAddr,
              observe,
              resumed,
              autoFocus,
              visible,
              readOnly: isFinished,
              isReady: snap.isReady,
              readyEpoch: snap.readyEpoch,
              restartSeq,
              retryKey,
              isDark: termTheme.isDark,
              fontSize: termTheme.fontSize,
              fontFamily: termTheme.fontFamily,
              onReady: () => {
                setHadLiveAttach(true)
                setStreamErr('')
                setClosedReason(null)
              },
              onSizeControl: info => setSizeState(info),
              onClosed: reason => {
                const msg = typeof reason === 'string' ? reason : (reason?.reason || t('ended'))
                setClosedReason(msg)
              },
              onError: e => {
                const msg = e?.message || String(e)
                if (e?.kind === 'finished') return
                setStreamErr(msg)
              },
            }))
        }
        return h('div', {
          className: `hrd-pane${active ? ' hrd-pane-active' : ''}`,
          onPointerDown: () => onFocusPane?.(terminalAddr),
        }, renderHeader(), body)
      }
      function HerdrStagePage() {
        const t = useT()
        const snap = useSnap()
        const isNarrow = useMediaQuery('(max-width: 768px)')
        const isCoarse = useMediaQuery('(pointer: coarse)')
        const canSplit = useMediaQuery('(min-width: 960px)')
        const [textModeByAddr, setTextModeByAddr] = React.useState(() => ({}))
        const [moreOpen, setMoreOpen] = React.useState(false)
        const [newMenuOpen, setNewMenuOpen] = React.useState(false)
        const [switchMenuOpen, setSwitchMenuOpen] = React.useState(false)
        const [startingCore, setStartingCore] = React.useState(false)
        const stageRef = React.useRef(null)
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
        const detail = statusDetail(focusedTerm)
        const focusedFinished = focusedTerm?.state === 'finished'
        const focusedTextMode = Boolean(focusedAddr && textModeByAddr[focusedAddr])
        const focusedCwd = focusedTerm?.foreground?.cwd || focusedTerm?.cwd || ''
        const setPaneTextMode = (addr, nextVal) => {
          if (!addr) return
          setTextModeByAddr(prev => {
            const val = typeof nextVal === 'function' ? nextVal(Boolean(prev[addr])) : Boolean(nextVal)
            if (Boolean(prev[addr]) === val) return prev
            const next = { ...prev }
            if (val) next[addr] = true
            else delete next[addr]
            return next
          })
        }
        React.useEffect(() => {
          if (focusedAddr) store.markSeen(focusedAddr)
        }, [focusedAddr, word])
        React.useEffect(() => {
          if (typeof window === 'undefined') return undefined
          const onStageKeyDown = e => {
            if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return
            if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
            const root = stageRef.current
            if (!root || root.closest('[inert], [hidden], [aria-hidden="true"]') || !root.getClientRects().length) return
            const activeEl = document.activeElement
            for (const el of [e.target, activeEl]) {
              if (el instanceof HTMLElement) {
                if (el.isContentEditable || el.closest('input, textarea, select, [contenteditable="true"], .ProseMirror, .xterm, .xterm-helper-textarea, .hrd-canvas, [data-herdr-pty]')) {
                  return
                }
              }
            }
            if ((typeof isBehindModal === 'function' && isBehindModal(root)) || document.querySelector('[role="dialog"][aria-modal="true"], [data-menu-popup], [role="menu"]')) {
              return
            }
            if (e.target !== document.body && !root.contains(e.target)) return
            if (e.key === '/') {
              if (focusedTerm && liveTerminals.length > 0) {
                e.preventDefault()
                setSwitchMenuOpen(true)
              }
              return
            }
            const k = e.key.toLowerCase()
            if ((k === 'j' || k === 'k') && liveTerminals.length > 1) {
              const cur = liveTerminals.findIndex(item => item.addr === activeAddr)
              const delta = k === 'j' ? 1 : -1
              const nextIdx = (cur < 0 ? 0 : cur + delta + liveTerminals.length) % liveTerminals.length
              const nextTerm = liveTerminals[nextIdx]
              if (nextTerm) {
                e.preventDefault()
                store.selectTerminal(nextTerm.addr)
              }
            }
          }
          window.addEventListener('keydown', onStageKeyDown)
          return () => window.removeEventListener('keydown', onStageKeyDown)
        }, [focusedTerm, liveTerminals, activeAddr])
        const copyAttach = () => {
          if (!focusedAddr) return
          const cmd = `hc attach ${focusedAddr}`
          void writeClipboard(cmd).then(
            ok => store.toast(ok === true ? t('copiedAttach', { cmd }) : t('copyFailed'), ok === true ? undefined : 'error'),
            () => store.toast(t('copyFailed'), 'error'),
          )
        }
        const copyCwd = () => {
          if (!focusedCwd) return
          void writeClipboard(focusedCwd).then(
            ok => store.toast(ok === true ? t('copiedPath') : t('copyFailed'), ok === true ? undefined : 'error'),
            () => store.toast(t('copyFailed'), 'error'),
          )
        }
        const toggleKeep = () => {
          if (!focusedTerm || focusedFinished) return
          const nextKeep = !focusedTerm.keep
          store.rpc('terminal.keep', { terminal: focusedTerm.addr, keep: nextKeep }).then(() => {
            store.toast(nextKeep ? t('keepEnabled') : t('keepDisabled'))
          }, e => store.toast(e?.message || t('actionFailed'), 'error'))
        }
        const killOrRemoveFocused = () => {
          if (!focusedTerm) return
          const addr = focusedTerm.addr
          if (focusedFinished) {
            store.rpc('terminal.rm', { terminal: addr }).catch(e => store.toast(e?.message || t('actionFailed'), 'error'))
            return
          }
          store.openModal({ kind: 'end', term: focusedTerm })
        }
        const startCore = () => {
          if (startingCore || snap.bridgeStatus !== 'open') return
          setStartingCore(true)
          store.rpc('core.start', {}).then(() => {
            setStartingCore(false)
            store.toast(t('coreStarted'))
          }, e => {
            setStartingCore(false)
            store.toast(e?.message || t('coreStartFailed'), 'error')
          })
        }
        const resolveCwdForLaunch = (term, machineName) => {
          if (machineName) return undefined
          const preferred = term?.foreground?.cwd || term?.cwd || ''
          const resolved = helpers.resolveDefaultCwd ? helpers.resolveDefaultCwd(preferred) : (preferred && preferred !== '/' ? preferred : '')
          return resolved || undefined
        }
        const launchTemplate = tpl => {
          setNewMenuOpen(false)
          if (!snap.isReady) {
            store.toast(t('connectCoreFirst'), 'error')
            return
          }
          const on = focusedTerm?.machine || undefined
          const cwd = resolveCwdForLaunch(focusedTerm, on)
          const params = tpl ? { argv: [tpl.name], ...(cwd ? { cwd } : {}), ...(on ? { on } : {}) } : { ...(cwd ? { cwd } : {}), ...(on ? { on } : {}) }
          store.rpc('terminal.run', params).then(res => {
            const nextAddr = helpers.addrFromRun(res, on)
            if (nextAddr) {
              setPaneTextMode(nextAddr, false)
              store.selectTerminal(nextAddr)
            }
          }, e => store.toast(e?.message || t('actionFailed'), 'error'))
        }
        const toggleSplit = () => {
          if (!canSplit) return
          if (secondaryAddr) {
            store.setSplit(false, null)
            return
          }
          const other = liveTerminals.find(item => item.addr !== activeAddr)
          if (other) {
            store.setSplit(true, other.addr)
          } else {
            const defaultMachine = activeTerm?.machine || ''
            store.openModal({ kind: 'new', splitAfter: true, defaultCwd: resolveCwdForLaunch(activeTerm, defaultMachine) || '', defaultMachine })
          }
        }
        const isConnecting = snap.coreStatus === 'connecting' || snap.coreStatus === 'handshaking' || snap.coreStatus === 'bootstrapping'
        const offlineMessage = isConnecting
          ? t('coreConnecting')
          : (snap.error && !/ENOENT|ECONNREFUSED/i.test(snap.error) ? snap.error : t('coreDisconnected'))
        let offlineBanner = null
        if (snap.bridgeStatus !== 'open') {
          offlineBanner = h('div', { className: 'hrd-banner', role: 'status' },
            h(IconWifiOffOutlineRegular, { size: 15 }),
            h('span', { className: 'hrd-banner-text' }, t('bridgeReconnecting')))
        } else if (!snap.isReady) {
          offlineBanner = h('div', { className: `hrd-banner${isConnecting ? '' : ' hrd-banner-warn'}`, role: 'status' },
            h(IconWifiOffOutlineRegular, { size: 15 }),
            h('span', { className: 'hrd-banner-text' }, offlineMessage),
            h('div', { className: 'hrd-banner-actions' },
              !isConnecting && activeAddr
                ? h(Button, { size: 'sm', variant: 'primary', disabled: startingCore, onClick: startCore }, startingCore ? t('startingCore') : t('startCore'))
                : null,
              h(Button, { size: 'sm', variant: 'outline', onClick: () => void store.rpc('core.reconnect', {}).catch(() => {}) }, t('retry'))))
        }
        const switcherItems = buildTerminalMenuItems(snap, t, { groupLabels: true, includeFinished: true, finishedLimit: 6 })
        const titleBlock = focusedTerm
          ? h(Menu, {
            className: 'hrd-picker-menu',
            open: switchMenuOpen,
            onClose: () => setSwitchMenuOpen(false),
            portal: true,
            selection: 'check',
            selectedId: focusedAddr || undefined,
            maxVisibleRows: 12,
            items: switcherItems,
            onSelect: id => {
              setSwitchMenuOpen(false)
              store.selectTerminal(id)
            },
            anchor: h('button', {
              type: 'button',
              className: 'hrd-stage-switcher',
              'aria-label': t('switchTerminal'),
              onClick: () => setSwitchMenuOpen(v => !v),
            },
            h('span', { className: statusDotClass(word) }),
            focusedTerm.machine ? h(Tag, { tone: 'outline' }, focusedTerm.machine) : null,
            h('span', { className: 'hrd-stage-title', title: terminalTitle(focusedTerm) }, terminalTitle(focusedTerm)),
            switcherItems.length > 0 ? h(IconChevronDownOutlineRegular, { size: 13 }) : null),
          })
          : h('div', { className: 'hrd-stage-brand' },
            h(TerminalGlyph, { size: 16 }),
            h('h1', { className: 'hrd-stage-title' }, t('stageTitle')))
        const newMenuItems = [
          { id: 'shell', label: t('quickShell'), icon: h(TerminalGlyph, { size: 15 }) },
          ...(snap.templates.length > 0
            ? [
              { type: 'separator', id: 'sep-tpl' },
              ...snap.templates.slice(0, 8).map(tpl => ({
                id: `tpl:${tpl.name}`,
                label: menuRowLabel(tpl.name, tpl.description),
              })),
            ]
            : []),
          { type: 'separator', id: 'sep-custom' },
          { id: 'custom', label: t('customTerminal'), icon: h(IconRemoteConnectionOutlineRegular, { size: 15 }) },
        ]
        const onNewMenuSelect = id => {
          setNewMenuOpen(false)
          if (id === 'shell') {
            launchTemplate(null)
          } else if (id.startsWith('tpl:')) {
            const tpl = snap.templates.find(x => x.name === id.slice(4))
            if (tpl) launchTemplate(tpl)
          } else if (id === 'custom') {
            const defaultMachine = focusedTerm?.machine || ''
            store.openModal({ kind: 'new', defaultCwd: resolveCwdForLaunch(focusedTerm, defaultMachine) || '', defaultMachine })
          }
        }
        const moreMenuItems = []
        if (focusedTerm && !focusedFinished && isNarrow) {
          moreMenuItems.push({ id: 'dock', label: t('dockRight'), icon: h(IconPanelLeftOutlineRegular, { size: 15, className: 'hrd-flip-x' }) })
          moreMenuItems.push({ id: 'keep', label: focusedTerm.keep ? t('disableKeep') : t('enableKeep'), icon: h(focusedTerm.keep ? IconPinFillRegular : IconPinOutlineRegular, { size: 15 }) })
        }
        if (focusedTerm && isNarrow) {
          moreMenuItems.push({ id: 'cite', label: t('citeInChat'), icon: LinkIcon ? h(LinkIcon, { size: 15 }) : h(IconSendOutlineRegular, { size: 15 }) })
        }
        if (focusedTerm && !focusedFinished) {
          moreMenuItems.push({ id: 'attach', label: t('copyAttach'), icon: h(IconCopyOutlineRegular, { size: 15 }) })
        }
        if (moreMenuItems.length > 0) moreMenuItems.push({ type: 'separator', id: 'sep-m1' })
        moreMenuItems.push({ id: 'machines', label: t('manageMachines'), icon: h(IconRemoteConnectionOutlineRegular, { size: 15 }) })
        if (focusedTerm) {
          moreMenuItems.push({ type: 'separator', id: 'sep-m2' })
          moreMenuItems.push({
            id: 'end',
            label: focusedFinished ? t('remove') : t('endTerminal'),
            icon: h(focusedFinished ? IconTrashOutlineRegular : IconStopFillRegular, { size: 15 }),
            danger: true,
          })
        }
        const onMoreMenuSelect = id => {
          setMoreOpen(false)
          if (id === 'dock' && focusedAddr) store.dockInRightSidebar(focusedAddr)
          else if (id === 'cite' && focusedAddr) store.citeTerminal?.(focusedAddr, focusedTextMode ? readSelectedPlainText() : '')
          else if (id === 'keep') toggleKeep()
          else if (id === 'attach') copyAttach()
          else if (id === 'machines') store.openModal({ kind: 'machines' })
          else if (id === 'end') killOrRemoveFocused()
        }
        return h('div', { className: 'hrd-stage', ref: stageRef },
          h('header', { className: 'hrd-stage-header', 'data-window-drag': 'true' },
            h('div', { className: 'hrd-stage-id' },
              titleBlock,
              focusedTerm && !isNarrow && focusedCwd
                ? h(Tooltip, { label: `${focusedCwd} · ${t('copyPath')}`, portal: true, disabled: isCoarse },
                  h('button', { type: 'button', className: 'hrd-stage-cwd', onClick: copyCwd }, helpers.shortPath(focusedCwd)))
                : null,
              focusedTerm && word ? h(Tag, { tone: statusTagTone(word) }, t(`status_${word}`) || word) : null),
            h('div', { className: 'hrd-stage-actions' },
              h(Menu, {
                open: newMenuOpen,
                onClose: () => setNewMenuOpen(false),
                portal: true,
                align: 'end',
                autoFocus: true,
                items: newMenuItems,
                onSelect: onNewMenuSelect,
                anchor: h(Tooltip, { label: t('newTerminal'), portal: true, disabled: isCoarse || newMenuOpen },
                  h(Button, {
                    size: 'sm',
                    variant: 'ghost',
                    className: isNarrow ? 'hrd-tb-icon' : undefined,
                    disabled: !snap.isReady,
                    onClick: () => setNewMenuOpen(v => !v),
                    'aria-label': t('newTerminal'),
                  },
                  h(IconPlusOutlineRegular, { size: 15 }),
                  !isNarrow ? h('span', null, t('newShort')) : null)),
              }),
              canSplit && focusedTerm && !focusedFinished
                ? h(Tooltip, { label: secondaryAddr ? t('unsplit') : t('split'), portal: true, disabled: isCoarse },
                  h(Button, {
                    size: 'sm',
                    variant: 'ghost',
                    className: `hrd-tb-icon${secondaryAddr ? ' hrd-tb-active' : ''}`,
                    'aria-pressed': Boolean(secondaryAddr),
                    onClick: toggleSplit,
                    'aria-label': secondaryAddr ? t('unsplit') : t('split'),
                  }, h(IconCompareSplitOutlineRegular, { size: 15 })))
                : null,
              focusedTerm && !focusedFinished
                ? h(Tooltip, { label: focusedTextMode ? t('liveMode') : t('textMode'), portal: true, disabled: isCoarse },
                  h(Button, {
                    size: 'sm',
                    variant: 'ghost',
                    className: `${isNarrow ? '' : 'hrd-tb-icon'}${focusedTextMode ? ' hrd-tb-active' : ''}`.trim() || undefined,
                    'aria-pressed': focusedTextMode,
                    onClick: () => setPaneTextMode(focusedAddr, v => !v),
                    'aria-label': focusedTextMode ? t('liveMode') : t('textMode'),
                  },
                  h(IconWrapLinesOutlineRegular, { size: 15 }),
                  isNarrow ? h('span', null, focusedTextMode ? t('liveShort') : t('textShort')) : null))
                : null,
              !isNarrow && focusedTerm
                ? h(Tooltip, { label: t('citeInChat'), portal: true, disabled: isCoarse },
                  h(Button, {
                    size: 'sm',
                    variant: 'ghost',
                    className: 'hrd-tb-icon',
                    onClick: () => store.citeTerminal?.(focusedAddr, focusedTextMode ? readSelectedPlainText() : ''),
                    'aria-label': t('citeInChat'),
                  }, LinkIcon ? h(LinkIcon, { size: 15 }) : h(IconSendOutlineRegular, { size: 15 })))
                : null,
              !isNarrow && focusedTerm && !focusedFinished
                ? h(Tooltip, { label: t('dockRight'), portal: true, disabled: isCoarse },
                  h(Button, {
                    size: 'sm',
                    variant: 'ghost',
                    className: 'hrd-tb-icon',
                    onClick: () => store.dockInRightSidebar(focusedAddr),
                    'aria-label': t('dockRight'),
                  }, h(IconPanelLeftOutlineRegular, { size: 15, className: 'hrd-flip-x' })))
                : null,
              !isNarrow && focusedTerm && !focusedFinished
                ? h(Tooltip, { label: focusedTerm.keep ? t('keepOnTip') : t('keepOffTip'), portal: true, disabled: isCoarse },
                  h(Button, {
                    size: 'sm',
                    variant: 'ghost',
                    className: `hrd-tb-icon${focusedTerm.keep ? ' hrd-tb-active' : ''}`,
                    'aria-pressed': Boolean(focusedTerm.keep),
                    onClick: toggleKeep,
                    'aria-label': t('keep'),
                  }, h(focusedTerm.keep ? IconPinFillRegular : IconPinOutlineRegular, { size: 15 })))
                : null,
              !isNarrow && focusedTerm && !focusedFinished
                ? h(Tooltip, { label: t('copyAttachTip'), portal: true, disabled: isCoarse },
                  h(Button, {
                    size: 'sm',
                    variant: 'ghost',
                    className: 'hrd-tb-icon',
                    onClick: copyAttach,
                    'aria-label': t('copyAttach'),
                  }, h(IconCopyOutlineRegular, { size: 15 })))
                : null,
              h(Menu, {
                open: moreOpen,
                onClose: () => setMoreOpen(false),
                portal: true,
                align: 'end',
                items: moreMenuItems,
                onSelect: onMoreMenuSelect,
                anchor: h(Button, {
                  size: 'sm',
                  variant: 'ghost',
                  className: 'hrd-tb-icon',
                  onClick: () => setMoreOpen(v => !v),
                  'aria-label': t('more'),
                }, MoreIcon ? h(MoreIcon, { size: 15 }) : '⋯'),
              }))),
          offlineBanner,
          word === 'blocked' && detail
            ? h('div', { className: 'hrd-status-note', role: 'status' },
              h('span', { className: statusDotClass('blocked') }),
              h('span', { className: 'hrd-status-note-text', title: detail }, detail))
            : null,
          activeAddr
            ? h('div', { className: `hrd-canvas${secondaryAddr ? ' hrd-canvas-split' : ''}` },
              h(TerminalPane, {
                terminalAddr: activeAddr,
                active: focusedAddr === activeAddr,
                resumed: isCoarse || isNarrow,
                autoFocus: !isCoarse && !isNarrow,
                visible: true,
                textMode: Boolean(textModeByAddr[activeAddr]),
                onToggleTextMode: val => setPaneTextMode(activeAddr, val),
                showPaneHeader: Boolean(secondaryAddr),
                onFocusPane: () => store.setFocusedPane('primary'),
                onPickTerminal: addr => store.selectTerminal(addr, { swapOnConflict: true }),
                onSwapPanes: secondaryAddr ? () => store.swapSplitPanes() : undefined,
                t,
              }),
              secondaryAddr
                ? h(TerminalPane, {
                  terminalAddr: secondaryAddr,
                  active: focusedAddr === secondaryAddr,
                  resumed: true,
                  autoFocus: false,
                  visible: true,
                  textMode: Boolean(textModeByAddr[secondaryAddr]),
                  onToggleTextMode: val => setPaneTextMode(secondaryAddr, val),
                  showPaneHeader: true,
                  onFocusPane: () => store.setFocusedPane('secondary'),
                  onPickTerminal: addr => store.setSecondaryTerminal(addr),
                  onClosePane: () => store.setSplit(false, null),
                  t,
                })
                : null)
            : h('div', { className: 'hrd-empty-stage' },
              h('div', { className: 'hrd-empty-icon', 'aria-hidden': 'true' }, h(TerminalGlyph, { size: 22 })),
              h('p', { className: 'hrd-empty-title' }, t('emptyStageTitle')),
              h('p', { className: 'hrd-empty-desc' }, t('emptyStageDesc')),
              h('div', { className: 'hrd-empty-btns' },
                !snap.isReady && snap.bridgeStatus === 'open' && !isConnecting
                  ? h(Button, { variant: 'primary', disabled: startingCore, onClick: startCore }, startingCore ? t('startingCore') : t('startCore'))
                  : h(Button, { variant: 'primary', onClick: () => launchTemplate(null), disabled: !snap.isReady },
                    h(IconPlusOutlineRegular, { size: 15 }),
                    h('span', null, t('quickShell'))),
                h(Button, { variant: 'outline', className: 'hrd-empty-outline', onClick: () => store.openModal({ kind: 'new', defaultCwd: resolveCwdForLaunch(null, '') || '' }), disabled: !snap.isReady }, t('customTerminal')),
                h(Button, { variant: 'outline', onClick: () => store.openModal({ kind: 'machines' }) }, t('manageMachines')))),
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
              h('span', { className: 'hrd-child-name', title: terminalTitle(child) }, terminalTitle(child)))))
            : null,
          (isNarrow || isCoarse) && focusedAddr && !focusedFinished && !focusedTextMode
            ? h(MobileCommandDock, { term: focusedTerm, t, onToast: store.toast })
            : null)
      }
      function HerdrRightTabPanel({ tab }) {
        const t = useT()
        const snap = useSnap()
        const isCoarse = useMediaQuery('(pointer: coarse)')
        const isNarrow = useMediaQuery('(max-width: 768px)')
        const [textMode, setTextMode] = React.useState(false)
        const [localOverrideAddr, setLocalOverrideAddr] = React.useState(null)
        const [pickerOpen, setPickerOpen] = React.useState(false)
        const [startingCore, setStartingCore] = React.useState(false)
        const tabId = tab?.id || ''
        const navAddr = tab?.navigation?.params?.terminal || tab?.params?.terminal || ''
        React.useEffect(() => {
          setLocalOverrideAddr(null)
          setTextMode(false)
        }, [navAddr])
        const resolvedAddr = helpers.resolveRightTabAddr
          ? helpers.resolveRightTabAddr(tab, snap)
          : (navAddr || snap.activeAddr || snap.liveTerminals[0]?.addr || null)
        const candidateAddr = localOverrideAddr || resolvedAddr
        const targetAddr = candidateAddr && snap.terminalsByAddr.has(candidateAddr)
          ? candidateAddr
          : (snap.liveTerminals[0]?.addr || candidateAddr)
        const term = targetAddr ? (snap.terminalsByAddr.get(targetAddr) || null) : null
        const word = statusWord(term)
        const isFinished = term?.state === 'finished'
        const isVisible = tab?.visible !== false
        const isConnecting = snap.coreStatus === 'connecting' || snap.coreStatus === 'handshaking' || snap.coreStatus === 'bootstrapping'
        React.useEffect(() => {
          if (isVisible && targetAddr) store.markSeen(targetAddr)
        }, [isVisible, targetAddr, word])
        const selectRightAddr = addr => {
          if (tabId && typeof store.setRightTabTerminal === 'function') {
            store.setRightTabTerminal(tabId, addr)
          } else {
            setLocalOverrideAddr(addr)
          }
          setTextMode(false)
        }
        const quickNewInRight = () => {
          if (!snap.isReady) return
          const cwd = helpers.resolveDefaultCwd ? helpers.resolveDefaultCwd() : ''
          store.rpc('terminal.run', cwd ? { cwd } : {}).then(res => {
            const addr = helpers.addrFromRun(res)
            if (addr) selectRightAddr(addr)
          }, e => store.toast(e?.message || t('actionFailed'), 'error'))
        }
        const startCoreFromRight = () => {
          if (startingCore || snap.bridgeStatus !== 'open') return
          setStartingCore(true)
          store.rpc('core.start', {}).then(() => {
            setStartingCore(false)
            store.toast(t('coreStarted'))
          }, e => {
            setStartingCore(false)
            store.toast(e?.message || t('coreStartFailed'), 'error')
          })
        }
        const copyAttach = () => {
          if (!targetAddr) return
          const cmd = `hc attach ${targetAddr}`
          void writeClipboard(cmd).then(
            ok => store.toast(ok === true ? t('copiedAttach', { cmd }) : t('copyFailed'), ok === true ? undefined : 'error'),
            () => store.toast(t('copyFailed'), 'error'),
          )
        }
        const rightPickerItems = buildTerminalMenuItems(snap, t, { includeFinished: true, finishedLimit: 4, includeNew: true })
        return h('div', { className: 'hrd-right-panel' },
          h('div', { className: 'hrd-right-bar' },
            word ? h('span', { className: statusDotClass(word) }) : h(TerminalGlyph, { size: 14 }),
            rightPickerItems.length > 0
              ? h(Menu, {
                className: 'hrd-picker-menu',
                open: pickerOpen,
                onClose: () => setPickerOpen(false),
                portal: true,
                selection: 'check',
                selectedId: targetAddr || undefined,
                maxVisibleRows: 10,
                items: rightPickerItems,
                onSelect: id => {
                  setPickerOpen(false)
                  if (id === '__new_shell__') quickNewInRight()
                  else selectRightAddr(id)
                },
                anchor: h('button', {
                  type: 'button',
                  className: 'hrd-pane-picker',
                  onClick: () => setPickerOpen(v => !v),
                },
                h('span', { className: 'hrd-pane-title', title: terminalTitle(term) || targetAddr || t('stageTitle') }, terminalTitle(term) || targetAddr || t('stageTitle')),
                h(IconChevronDownOutlineRegular, { size: 12 })),
              })
              : h('span', { className: 'hrd-pane-title', title: terminalTitle(term) || targetAddr || t('stageTitle') }, terminalTitle(term) || targetAddr || t('stageTitle')),
            targetAddr && term
              ? h('div', { className: 'hrd-stage-actions' },
                !isFinished
                  ? h(Tooltip, { label: textMode ? t('liveMode') : t('textMode'), portal: true, disabled: isCoarse },
                    h(Button, {
                      size: 'sm',
                      variant: 'ghost',
                      className: `hrd-tb-icon${textMode ? ' hrd-tb-active' : ''}`,
                      'aria-pressed': textMode,
                      onClick: () => setTextMode(v => !v),
                      'aria-label': textMode ? t('liveMode') : t('textMode'),
                    }, h(IconWrapLinesOutlineRegular, { size: 14 })))
                  : null,
                !isFinished
                  ? h(Tooltip, { label: t('copyAttach'), portal: true, disabled: isCoarse },
                    h(Button, {
                      size: 'sm',
                      variant: 'ghost',
                      className: 'hrd-tb-icon',
                      onClick: copyAttach,
                      'aria-label': t('copyAttach'),
                    }, h(IconCopyOutlineRegular, { size: 14 })))
                  : null,
                h(Tooltip, { label: t('citeInChat'), portal: true, disabled: isCoarse },
                  h(Button, {
                    size: 'sm',
                    variant: 'ghost',
                    className: 'hrd-tb-icon',
                    onClick: () => store.citeTerminal?.(targetAddr, textMode ? readSelectedPlainText() : ''),
                    'aria-label': t('citeInChat'),
                  }, LinkIcon ? h(LinkIcon, { size: 14 }) : h(IconSendOutlineRegular, { size: 14 }))),
                h(Tooltip, { label: t('openFullStage'), portal: true, disabled: isCoarse },
                  h(Button, {
                    size: 'sm',
                    variant: 'ghost',
                    className: 'hrd-tb-icon',
                    onClick: () => store.openInStage(targetAddr),
                    'aria-label': t('openFullStage'),
                  }, h(TerminalGlyph, { size: 14 }))))
              : null),
          targetAddr && term
            ? h(TerminalPane, {
              terminalAddr: targetAddr,
              active: true,
              resumed: true,
              visible: isVisible,
              textMode,
              onToggleTextMode: setTextMode,
              autoFocus: false,
              t,
            })
            : h('div', { className: 'hrd-empty-inline' },
              h('div', { className: 'hrd-empty-icon hrd-empty-icon-sm', 'aria-hidden': 'true' }, h(TerminalGlyph, { size: 18 })),
              h('span', null, t('rightTabEmpty')),
              !snap.isReady && snap.bridgeStatus === 'open' && !isConnecting
                ? h(Button, { size: 'sm', variant: 'primary', disabled: startingCore, onClick: startCoreFromRight }, startingCore ? t('startingCore') : t('startCore'))
                : h(Button, { size: 'sm', variant: 'primary', disabled: !snap.isReady, onClick: quickNewInRight },
                  h(IconPlusOutlineRegular, { size: 14 }),
                  h('span', null, t('quickShell')))),
          (isCoarse || isNarrow) && targetAddr && term && !isFinished && !textMode
            ? h(MobileCommandDock, { term, t, onToast: store.toast })
            : null)
      }
      function HerdrPeekModal({ terminalAddr, onClose }) {
        const t = useT()
        const snap = useSnap()
        const [textMode, setTextMode] = React.useState(false)
        const [removing, setRemoving] = React.useState(false)
        const term = snap.terminalsByAddr.get(terminalAddr) || null
        const { draft, setDraft, sending, send, ready } = useCommandDraft(term, t)
        const word = statusWord(term)
        const detail = statusDetail(term)
        const isFinished = term?.state === 'finished'
        const cwd = term?.foreground?.cwd || term?.cwd || ''
        React.useEffect(() => {
          if (terminalAddr) store.markSeen(terminalAddr)
        }, [terminalAddr, word])
        React.useEffect(() => {
          setTextMode(false)
        }, [terminalAddr])
        const sendReply = async () => {
          if (await send()) store.toast(t('sentToTerminal'))
        }
        const sendQuickKey = keys => {
          if (isFinished) return
          store.rpc('terminal.keys', { terminal: terminalAddr, keys }).catch(e => {
            store.toast(e?.message || t('actionFailed'), 'error')
          })
        }
        const removeFinished = () => {
          if (removing) return
          setRemoving(true)
          store.rpc('terminal.rm', { terminal: terminalAddr }).then(() => {
            setRemoving(false)
            onClose()
          }, e => {
            setRemoving(false)
            store.toast(e?.message || t('actionFailed'), 'error')
          })
        }
        return h(Modal, {
          open: true,
          title: terminalTitle(term) || terminalAddr,
          closeLabel: t('close'),
          className: 'hrd-modal hrd-peek-modal',
          contentClassName: 'hrd-peek-content',
          onClose,
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', onClick: onClose }, t('close')),
            h(Button, { variant: 'outline', onClick: () => { const ex = (isFinished || textMode) ? readSelectedPlainText() : ''; onClose(); store.citeTerminal?.(terminalAddr, ex) } }, t('citeInChat')),
            !isFinished
              ? h(Button, { variant: 'outline', onClick: () => { onClose(); store.dockInRightSidebar(terminalAddr) } }, t('dockRight'))
              : null,
            isFinished
              ? h(Button, { variant: 'outline', disabled: removing, onClick: removeFinished }, t('remove'))
              : h(Button, { variant: 'primary', onClick: () => { onClose(); store.openInStage(terminalAddr) } }, t('openFullStage'))),
        },
        h('div', { className: 'hrd-peek-body' },
          h('div', { className: 'hrd-peek-meta' },
            h('span', { className: statusDotClass(word) }),
            word ? h(Tag, { tone: statusTagTone(word) }, t(`status_${word}`) || word) : null,
            isFinished && typeof term?.exit_code === 'number'
              ? h(Tag, { tone: term.exit_code === 0 ? 'outline' : 'danger' }, t('exitCode', { code: term.exit_code }))
              : null,
            term?.machine ? h(Tag, { tone: 'outline' }, term.machine) : null,
            cwd ? h('span', { className: 'hrd-peek-cwd', title: cwd }, helpers.shortPath(cwd)) : null,
            detail ? h('span', { className: 'hrd-peek-detail' }, detail) : null,
            !isFinished
              ? h(Button, {
                size: 'sm',
                variant: 'ghost',
                className: `hrd-peek-mode-btn${textMode ? ' hrd-tb-active' : ''}`,
                'aria-pressed': textMode,
                onClick: () => setTextMode(v => !v),
              },
              h(IconWrapLinesOutlineRegular, { size: 14 }),
              h('span', null, textMode ? t('liveShort') : t('textShort')))
              : null),
          h(TerminalPane, {
            terminalAddr,
            active: true,
            resumed: true,
            visible: true,
            autoFocus: false,
            textMode: isFinished || textMode,
            onToggleTextMode: isFinished ? undefined : setTextMode,
            t,
          }),
          !isFinished
            ? h('div', { className: 'hrd-peek-footer-controls' },
              h('div', { className: 'hrd-peek-keys' },
                ...PEEK_KEYS.map(item => h('button', {
                  key: item.id,
                  type: 'button',
                  className: 'hrd-key-pill',
                  onClick: () => sendQuickKey(item.keys),
                }, item.label))),
              word === 'blocked'
                ? h('div', { className: 'hrd-peek-blocked-hint' }, t('blockedReplyHint'))
                : null,
              h('div', { className: 'hrd-send-row' },
                h(Input, {
                  key: terminalAddr, className: 'hrd-input hrd-send-input-wrap',
                  value: draft,
                  placeholder: t('peekSendPlaceholder'),
                  'aria-label': t('peekSendPlaceholder'),
                  onChange: e => setDraft(e.target.value),
                  onKeyDown: e => {
                    if (e.repeat || e.nativeEvent?.isComposing || e.isComposing || e.keyCode === 229) return
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault()
                      sendReply()
                    }
                  },
                }),
                h(Button, { size: 'md', variant: 'primary', disabled: !ready || sending || !draft.trim(), onClick: sendReply },
                  h(IconSendOutlineRegular, { size: 14 }),
                  h('span', null, t('send')))))
            : null))
      }
      function HerdrManageModal({ modal, onClose }) {
        return modal.kind === 'end'
          ? h(EndTerminalModal, { key: modal.term.addr, modal, onClose })
          : h(ManageForm, { modal, onClose })
      }
      const cwdOf = term => term?.foreground?.cwd || term?.cwd || ''
      function EndTerminalModal({ modal, onClose }) {
        const t = useT()
        const snap = useSnap()
        const { term, restart, epoch } = modal
        const inFlight = React.useRef(false)
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState('')
        const valid = state => {
          const current = state.terminalsByAddr.get(term.addr)
          return state.isReady && state.readyEpoch === epoch && state.restartSeqByAddr[term.addr] === restart
            && current && current.state !== 'finished' && current.machine === term.machine && cwdOf(current) === cwdOf(term)
        }
        const confirm = async () => {
          const current = store.getSnapshot()
          if (inFlight.current || current.modal !== modal || !valid(current)) return
          inFlight.current = true
          setBusy(true)
          setError('')
          try {
            await store.rpc('terminal.kill', { terminal: term.addr })
            store.onTerminalKilled(term.addr)
            if (store.getSnapshot().modal === modal) onClose()
            store.toast(t('terminalEnded'))
          } catch (e) {
            inFlight.current = false
            setBusy(false)
            setError(e?.message || t('actionFailed'))
          }
        }
        return h(Modal, {
          open: true,
          title: t('endTitle'),
          className: 'hrd-modal hrd-manage-modal',
          contentClassName: 'hrd-manage-content',
          closeLabel: t('cancel'),
          onClose: () => { if (!inFlight.current) onClose() },
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', 'data-modal-autofocus': true, disabled: busy, onClick: onClose }, t('cancel')),
            h(Button, { variant: 'primary', className: 'hrd-danger-fill', disabled: busy || !valid(snap), onClick: confirm }, t('endTerminal'))),
        },
        h('div', { className: 'hrd-form hrd-review' },
          h('strong', null, targetLabel(term, t)),
          h('div', null, cwdOf(term) || t('unknownCwd')),
          h('div', null, t('endWarning')),
          !busy && (!valid(snap) || error)
            ? h('p', { className: 'hrd-error-text', role: 'alert' }, !valid(snap) ? t('targetChanged') : error)
            : null))
      }
      function CleanupModal({ targets, onClose }) {
        const t = useT()
        const snap = useSnap()
        const inFlight = React.useRef(false)
        const [busy, setBusy] = React.useState(false)
        const [results, setResults] = React.useState(null)
        const pending = results ? results.filter(row => row.error) : targets
        const removed = results?.filter(row => !row.error) || []
        const run = async () => {
          if (inFlight.current || !pending.length || !store.getSnapshot().isReady) return
          inFlight.current = true
          setBusy(true)
          const settled = await Promise.allSettled(pending.map(async item => {
            const state = store.getSnapshot()
            const current = state.terminalsByAddr.get(item.addr)
            if (!state.isReady || current?.state !== 'finished' || current.machine !== item.machine
              || state.restartSeqByAddr[item.addr] !== item.restart) throw new Error(t('targetChanged'))
            return store.rpc('terminal.rm', { terminal: item.addr })
          }))
          const attempts = new Map(pending.map((item, i) => {
            const result = settled[i]
            const error = result.status === 'rejected' ? result.reason?.message || String(result.reason || t('actionFailed')) : ''
            return [item.addr, { ...item, error }]
          }))
          setResults((results || targets).map(row => attempts.get(row.addr) || row))
          inFlight.current = false
          setBusy(false)
        }
        const grouped = new Map()
        for (const row of pending) {
          if (!grouped.has(row.machine)) grouped.set(row.machine, [])
          grouped.get(row.machine).push(row)
        }
        return h(Modal, {
          open: true,
          title: t('cleanupTitle'),
          closeLabel: t('close'),
          className: 'hrd-modal hrd-manage-modal',
          contentClassName: 'hrd-manage-content',
          onClose: () => { if (!inFlight.current) onClose() },
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', 'data-modal-autofocus': true, disabled: busy, onClick: onClose }, t(results ? 'close' : 'cancel')),
            pending.length ? h(Button, {
              variant: 'primary', className: 'hrd-danger-fill', disabled: busy || !snap.isReady, onClick: run,
            }, t(results ? 'retryFailed' : 'confirmRemoval', { n: pending.length })) : null),
        }, h('div', { className: 'hrd-form hrd-review' },
          h('div', { role: 'status' }, busy ? t('cleanupBusy') : results
            ? t('cleanupResult', { ok: targets.length - pending.length, failed: pending.length })
            : t('removeWarning')),
          !snap.isReady ? h('div', { className: 'hrd-error-text' }, t('bridgeReconnecting')) : null,
          removed.length ? h(ToolDisclosure, {
            title: t('removedRecords'),
            text: removed.map(row => targetLabel({ ...row, name: row.title }, t)).join('\n'),
          }) : null,
          ...Array.from(grouped, ([machine, rows]) => h('div', { key: machine, className: 'hrd-field' },
            h('strong', null, machine || t('localMachine'), ' (', rows.length, ')'),
            ...rows.map(row => h('div', { key: row.addr },
              row.title === row.addr ? row.addr : `${row.title} · ${row.addr}`,
              row.error ? h('div', { className: 'hrd-error-text' }, row.error) : null))))))
      }
      function ManageForm({ modal, onClose }) {
        const t = useT()
        const snap = useSnap()
        const workspaces = readWorkspaces()
        const [tab, setTab] = React.useState(modal.kind === 'machines' ? 'machines' : (modal.kind === 'finished' ? 'finished' : 'new'))
        const initialLocalCwd = modal.defaultCwd && modal.defaultCwd !== '/'
          ? modal.defaultCwd
          : (helpers.resolveDefaultCwd ? helpers.resolveDefaultCwd() : '')
        const [name, setName] = React.useState('')
        const [command, setCommand] = React.useState('')
        const [template, setTemplate] = React.useState('')
        const [machine, setMachine] = React.useState(modal.defaultMachine || '')
        const [cwd, setCwd] = React.useState(modal.defaultMachine ? '' : initialLocalCwd)
        const [keep, setKeep] = React.useState(false)
        const [sshTarget, setSshTarget] = React.useState('')
        const [sshName, setSshName] = React.useState('')
        const [machineMenuOpen, setMachineMenuOpen] = React.useState(false)
        const [tplMenuOpen, setTplMenuOpen] = React.useState(false)
        const [cwdMenuOpen, setCwdMenuOpen] = React.useState(false)
        const [busy, setBusy] = React.useState(false)
        const [busyKey, setBusyKey] = React.useState('')
        const [err, setErr] = React.useState('')
        const [focusIdx, setFocusIdx] = React.useState(-1)
        const manageBodyRef = React.useRef(null)
        const [cleanup, setCleanup] = React.useState(null)
        const activeListLen = tab === 'machines' ? snap.machines.length : (tab === 'finished' ? snap.finishedTerminals.length : 0)
        React.useEffect(() => {
          setFocusIdx(prev => (activeListLen === 0 ? -1 : prev >= activeListLen ? activeListLen - 1 : prev))
        }, [activeListLen, tab])
        React.useEffect(() => {
          if (focusIdx < 0) return
          manageBodyRef.current?.querySelector(`[data-hrd-idx="${focusIdx}"]`)?.scrollIntoView?.({ block: 'nearest' })
        }, [focusIdx])
        React.useEffect(() => {
          if (typeof window === 'undefined' || cleanup || tab === 'new') return undefined
          const onManageKeyDown = e => {
            if (e.defaultPrevented || e.isComposing || e.keyCode === 229) return
            if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
            const root = manageBodyRef.current
            if (!root || !root.getClientRects().length) return
            if ((typeof isBehindModal === 'function' && isBehindModal(root)) || document.querySelector('[data-menu-popup], [role="menu"]')) {
              return
            }
            const target = e.target
            if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [contenteditable="true"], .ProseMirror, .xterm'))) {
              return
            }
            if (e.key === '/' && tab === 'machines') {
              const inputEl = root.querySelector('.hrd-inline-add input')
              if (inputEl instanceof HTMLElement) {
                e.preventDefault()
                inputEl.focus()
              }
              return
            }
            if (activeListLen === 0) return
            const k = e.key.toLowerCase()
            if (k === 'j' || k === 'arrowdown') {
              e.preventDefault()
              setFocusIdx(prev => (prev < 0 ? 0 : Math.min(activeListLen - 1, prev + 1)))
              return
            }
            if (k === 'k' || k === 'arrowup') {
              e.preventDefault()
              setFocusIdx(prev => (prev <= 0 ? 0 : prev - 1))
              return
            }
            if (k === 'enter' && focusIdx >= 0 && focusIdx < activeListLen) {
              if (target instanceof HTMLElement && target.closest('button, a, [role="tab"]')) return
              if (tab === 'finished') {
                const item = snap.finishedTerminals[focusIdx]
                if (item) { e.preventDefault(); onClose(); store.openPeek(item.addr) }
              } else if (tab === 'machines') {
                const m = snap.machines[focusIdx]
                if (m && !m.connected) { e.preventDefault(); connectMachine(m.name) }
              }
            }
          }
          window.addEventListener('keydown', onManageKeyDown)
          return () => window.removeEventListener('keydown', onManageKeyDown)
        }, [cleanup, tab, activeListLen, focusIdx, snap.finishedTerminals, snap.machines, onClose])
        const selectMachine = nextMachine => {
          setMachine(nextMachine)
          setMachineMenuOpen(false)
          if (nextMachine && cwd === initialLocalCwd) {
            setCwd('')
          } else if (!nextMachine && !cwd.trim()) {
            setCwd(initialLocalCwd)
          }
        }
        const switchTab = nextTab => {
          setTab(nextTab)
          setErr('')
        }
        const submitNew = () => {
          if (busy || !snap.isReady) return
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

        const onNewKeyDown = e => {
          if (e.isComposing || e.keyCode === 229) return
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            submitNew()
          }
        }

        const submitMachine = () => {
          if (!sshTarget.trim() || busy || !snap.isReady) return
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

        const onMachineKeyDown = e => {
          if (e.isComposing || e.keyCode === 229) return
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            submitMachine()
          }
        }

        const connectMachine = machineName => {
          const k = `conn:${machineName}`
          if (busyKey) return
          setBusyKey(k)
          setErr('')
          store.rpc('machine.connect', { machine: machineName }).then(
            () => setBusyKey(''),
            e => { setBusyKey(''); setErr(e?.message || String(e)) },
          )
        }

        const removeMachine = machineName => {
          const k = `rmm:${machineName}`
          if (busyKey) return
          setBusyKey(k)
          setErr('')
          store.rpc('machine.rm', { machine: machineName }).then(() => {
            setBusyKey('')
            store.toast(t('machineRemoved'))
          }, e => {
            setBusyKey('')
            setErr(e?.message || String(e))
          })
        }

        const removeFinished = addr => {
          const k = `rmf:${addr}`
          if (busyKey) return
          setBusyKey(k)
          setErr('')
          store.rpc('terminal.rm', { terminal: addr }).then(
            () => setBusyKey(''),
            e => { setBusyKey(''); setErr(e?.message || String(e)) },
          )
        }

        if (cleanup) return h(CleanupModal, { targets: cleanup, onClose: () => setCleanup(null) })

        const reviewCleanup = () => {
          if (busyKey || !snap.finishedTerminals.length) return
          setErr('')
          setCleanup(snap.finishedTerminals.map(term => ({
            addr: term.addr,
            title: terminalTitle(term),
            machine: term.machine,
            restart: snap.restartSeqByAddr[term.addr],
          })))
        }

        const machineMenuItems = [
          { id: '__local__', label: t('localMachine') },
          ...snap.machines.map(m => ({
            id: m.name,
            label: menuRowLabel(m.name, m.connected ? (m.target || '') : t('offline')),
            icon: h('span', { className: m.connected ? 'hrd-dot hrd-dot-done' : 'hrd-dot hrd-dot-muted' }),
          })),
        ]

        const tplMenuItems = [
          { id: '__none__', label: t('noTemplate') },
          ...snap.templates.map(tpl => ({
            id: tpl.name,
            label: menuRowLabel(tpl.name, tpl.description),
          })),
        ]

        const cwdOptions = []
        const seenCwd = new Set()
        if (!machine) {
          const wsEntries = []
          for (const ws of workspaces) {
            const p = typeof ws?.path === 'string' ? ws.path.trim() : ''
            if (!p || p === '/' || seenCwd.has(p)) continue
            seenCwd.add(p)
            const wsLabel = ws.name || p.split('/').filter(Boolean).pop() || p
            wsEntries.push({
              id: p,
              label: menuRowLabel(wsLabel, helpers.shortPath(p)),
              icon: FolderIcon ? h(FolderIcon, { size: 15 }) : undefined,
            })
          }
          if (wsEntries.length > 0) {
            cwdOptions.push({ type: 'label', id: 'lbl-ws', text: t('workspaceDir') })
            cwdOptions.push(...wsEntries)
          }
          if (snap.homeDir && snap.homeDir !== '/' && !seenCwd.has(snap.homeDir)) {
            if (cwdOptions.length > 0) cwdOptions.push({ type: 'separator', id: 'sep-home' })
            cwdOptions.push({
              id: snap.homeDir,
              label: menuRowLabel(t('homeDirectory'), helpers.shortPath(snap.homeDir)),
              icon: FolderIcon ? h(FolderIcon, { size: 15 }) : undefined,
            })
          }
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
              h(Button, { variant: 'primary', disabled: busy || !snap.isReady, onClick: submitNew }, t('launch')))
            : h(React.Fragment, null,
              tab === 'finished' && snap.finishedTerminals.length > 1
                ? h(Button, { variant: 'outline', disabled: Boolean(busyKey) || !snap.isReady, onClick: reviewCleanup },
                  t('clearFinished', { n: snap.finishedTerminals.length }))
                : null,
              h(Button, { variant: 'outline', onClick: onClose }, t('close'))),
        },
        h('div', { className: 'hrd-manage-body', ref: manageBodyRef },
          h(SegmentedTabs, {
            label: t('manageTitle'),
            size: 'sm',
            value: tab,
            onChange: switchTab,
            items: [
              { id: 'hrd-tab-new', panelId: 'hrd-panel-new', value: 'new', label: t('newTerminal') },
              { id: 'hrd-tab-machines', panelId: 'hrd-panel-machines', value: 'machines', label: `${t('machines')} (${snap.machines.length})` },
              { id: 'hrd-tab-finished', panelId: 'hrd-panel-finished', value: 'finished', label: `${t('finished')} (${snap.finishedTerminals.length})` },
            ],
          }),
          !snap.isReady ? h('p', { className: 'hrd-error-text', role: 'status' }, snap.bridgeStatus !== 'open' ? t('bridgeReconnecting') : t('coreDisconnected')) : null,
          err ? h('p', { className: 'hrd-error-text', role: 'alert' }, err) : null,
          tab === 'new'
            ? h('div', { id: 'hrd-panel-new', role: 'tabpanel', 'aria-labelledby': 'hrd-tab-new', className: 'hrd-form' },
              snap.machines.length > 0
                ? h('div', { className: 'hrd-field' },
                  h('span', { className: 'hrd-field-label' }, t('fieldMachine')),
                  h(Menu, {
                    open: machineMenuOpen,
                    onClose: () => setMachineMenuOpen(false),
                    portal: true,
                    minWidthFromAnchor: true,
                    selection: 'check',
                    selectedId: machine || '__local__',
                    maxVisibleRows: 8,
                    items: machineMenuItems,
                    onSelect: id => selectMachine(id === '__local__' ? '' : id),
                    anchor: h(Button, {
                      variant: 'outline',
                      className: 'hrd-picker-btn',
                      onClick: () => setMachineMenuOpen(v => !v),
                    },
                    h('span', { className: 'hrd-picker-text', title: machine || t('localMachine') }, machine || t('localMachine')),
                    h(IconChevronDownOutlineRegular, { size: 14 })),
                  }))
                : null,
              snap.templates.length > 0
                ? h('div', { className: 'hrd-field' },
                  h('span', { className: 'hrd-field-label' }, t('fieldTemplate')),
                  h(Menu, {
                    open: tplMenuOpen,
                    onClose: () => setTplMenuOpen(false),
                    portal: true,
                    minWidthFromAnchor: true,
                    selection: 'check',
                    selectedId: template || '__none__',
                    maxVisibleRows: 8,
                    items: tplMenuItems,
                    onSelect: id => { setTemplate(id === '__none__' ? '' : id); setTplMenuOpen(false) },
                    anchor: h(Button, {
                      variant: 'outline',
                      className: 'hrd-picker-btn',
                      onClick: () => setTplMenuOpen(v => !v),
                    },
                    h('span', { className: 'hrd-picker-text', title: template || t('noTemplate') }, template || t('noTemplate')),
                    h(IconChevronDownOutlineRegular, { size: 14 })),
                  }))
                : null,
              h('label', { className: 'hrd-field' },
                h('span', { className: 'hrd-field-label' }, template ? t('fieldTask') : t('fieldCommand')),
                h(Input, { className: 'hrd-input', value: command, onChange: e => setCommand(e.target.value), onKeyDown: onNewKeyDown, placeholder: template ? t('taskPlaceholder') : t('commandPlaceholder') })),
              h('div', { className: 'hrd-field' },
                h('span', { className: 'hrd-field-label' }, t('fieldCwd')),
                h('div', { className: 'hrd-cwd-row' },
                  h(Input, { className: 'hrd-input hrd-cwd-input', value: cwd, onChange: e => setCwd(e.target.value), onKeyDown: onNewKeyDown, placeholder: t('cwdPlaceholder'), 'aria-label': t('fieldCwd') }),
                  cwdOptions.length > 0
                    ? h(Menu, {
                      open: cwdMenuOpen,
                      onClose: () => setCwdMenuOpen(false),
                      portal: true,
                      align: 'end',
                      selection: 'check',
                      selectedId: cwd.trim() || undefined,
                      maxVisibleRows: 8,
                      items: cwdOptions,
                      onSelect: id => { setCwd(id); setCwdMenuOpen(false) },
                      anchor: h(Button, {
                        variant: 'outline',
                        className: 'hrd-cwd-pick-btn',
                        onClick: () => setCwdMenuOpen(v => !v),
                      },
                      FolderIcon ? h(FolderIcon, { size: 14 }) : null,
                      h('span', null, t('pickWorkspace')),
                      h(IconChevronDownOutlineRegular, { size: 13 })),
                    })
                    : null)),
              h('label', { className: 'hrd-field' },
                h('span', { className: 'hrd-field-label' }, t('fieldName')),
                h(Input, { className: 'hrd-input', value: name, onChange: e => setName(e.target.value), onKeyDown: onNewKeyDown, placeholder: t('namePlaceholder') })),
              h('div', { className: 'hrd-switch-card' },
                h('button', { type: 'button', className: 'hrd-switch-copy', onClick: () => setKeep(v => !v) },
                  h('span', { className: 'hrd-switch-title' }, t('keepSwitchLabel')),
                  h('span', { className: 'hrd-switch-caption' }, t('keepSwitchHint'))),
                h(Switch, { checked: keep, label: t('keepSwitchLabel'), onChange: setKeep })))
            : tab === 'machines'
              ? h('div', { id: 'hrd-panel-machines', role: 'tabpanel', 'aria-labelledby': 'hrd-tab-machines', className: 'hrd-form' },
                h('div', { className: 'hrd-inline-add' },
                  h(Input, { className: 'hrd-input', value: sshTarget, onChange: e => setSshTarget(e.target.value), onKeyDown: onMachineKeyDown, placeholder: t('sshTargetPlaceholder'), 'aria-label': t('sshTargetPlaceholder') }),
                  h(Input, { className: 'hrd-input', value: sshName, onChange: e => setSshName(e.target.value), onKeyDown: onMachineKeyDown, placeholder: t('sshNamePlaceholder'), 'aria-label': t('sshNamePlaceholder') }),
                  h(Button, { variant: 'primary', disabled: busy || !snap.isReady || !sshTarget.trim(), onClick: submitMachine }, t('add'))),
                snap.machines.length === 0
                  ? h('p', { className: 'hrd-muted-text' }, t('noMachines'))
                  : h('div', { className: 'hrd-list' },
                    ...snap.machines.map((m, idx) => h('div', { key: m.name, 'data-hrd-idx': idx, 'data-focus': focusIdx === idx ? 'true' : undefined, className: 'hrd-list-row', onClick: () => setFocusIdx(idx) },
                      h('span', { className: m.connected ? 'hrd-dot hrd-dot-done' : 'hrd-dot hrd-dot-muted' }),
                      h('div', { className: 'hrd-list-main' },
                        h('span', { className: 'hrd-list-title', title: m.name }, m.name),
                        h('span', { className: 'hrd-list-sub', title: m.target || m.host || '' }, m.target || m.host || '')),
                      !m.connected
                        ? h(Button, { size: 'sm', variant: 'outline', disabled: Boolean(busyKey), onClick: () => connectMachine(m.name) }, t('connect'))
                        : null,
                      h(Button, { size: 'sm', variant: 'ghost', className: 'hrd-tb-icon', disabled: Boolean(busyKey), onClick: () => removeMachine(m.name), 'aria-label': t('remove') }, h(IconTrashOutlineRegular, { size: 14 }))))))
              : h('div', { id: 'hrd-panel-finished', role: 'tabpanel', 'aria-labelledby': 'hrd-tab-finished', className: 'hrd-list' },
                snap.finishedTerminals.length === 0
                  ? h('p', { className: 'hrd-muted-text' }, t('noFinished'))
                  : snap.finishedTerminals.map((item, idx) => h('div', { key: item.addr, 'data-hrd-idx': idx, 'data-focus': focusIdx === idx ? 'true' : undefined, className: 'hrd-list-row', onClick: () => setFocusIdx(idx) },
                    h('button', {
                      type: 'button',
                      className: 'hrd-list-main-btn',
                      onClick: () => { onClose(); store.openPeek(item.addr) },
                    },
                    h('span', { className: 'hrd-list-title', title: terminalTitle(item) }, terminalTitle(item)),
                    h('span', { className: 'hrd-list-sub', title: item.addr }, item.addr)),
                    typeof item.exit_code === 'number'
                      ? h(Tag, { tone: item.exit_code === 0 ? 'outline' : 'danger' }, t('exitCode', { code: item.exit_code }))
                      : null,
                    h(Button, { size: 'sm', variant: 'ghost', onClick: () => { onClose(); store.openPeek(item.addr) } }, t('viewOutput')),
                    h(Button, { size: 'sm', variant: 'ghost', className: 'hrd-tb-icon', disabled: Boolean(busyKey), onClick: () => removeFinished(item.addr), 'aria-label': t('remove') }, h(IconTrashOutlineRegular, { size: 14 })))))))
      }

      function ToolText({ text }) {
        const t = useT()
        const [full, setFull] = React.useState(false)
        const preview = text.length > 4000 ? Array.from(text.slice(0, 8000)).slice(0, 4000).join('') : text
        return h(React.Fragment, null,
          h('pre', { className: 'hrd-tv-pre' }, full ? text : preview),
          preview.length < text.length
            ? h('div', { className: 'hrd-tv-actions' },
              !full ? t('truncated') : null,
              h(Button, { size: 'sm', variant: 'ghost', onClick: () => setFull(!full) }, t(full ? 'showLess' : 'showFull')))
            : null)
      }

      function ToolDisclosure({ title, text }) {
        const [open, setOpen] = React.useState(false)
        return h(primitives.DisclosureRow, {
          title, open, expandable: true, expandOnRowClick: true, onToggle: () => setOpen(value => !value),
        }, open ? h(ToolText, { text }) : null)
      }

      function ToolDetails({ summary, addr, args, payload, rawText }) {
        const t = useT()
        const term = useSnap().terminalsByAddr.get(addr)
        React.useEffect(() => {
          if (addr) store.probeIfIdle()
        }, [addr])
        return h('div', { className: 'hrd-tv-body' },
          h('div', null, summary),
          payload?.cwd ? h('div', null, payload.cwd) : null,
          Array.isArray(payload?.terminals) && payload.terminals.length ? h(ToolText, {
            text: payload.terminals.map(row => [
              targetLabel({ ...row, addr: row.address, name: row.name || row.title || row.foreground }, t),
              row.cwd,
              row.state === 'finished' ? formatFinishedSummary(row, t) : row.status,
            ].filter(Boolean).join(' · ')).join('\n'),
          }) : null,
          term ? h('div', { className: 'hrd-tv-actions' },
            term.state !== 'finished'
              ? h(Button, { size: 'sm', variant: 'outline', onClick: () => store.dockInRightSidebar(addr) }, t('dockRight'))
              : null,
            h(Button, { size: 'sm', variant: 'outline', onClick: () => store.openPeek(addr) }, t('peek')),
            h(Button, { size: 'sm', variant: 'outline', onClick: () => store.openInStage(addr) }, t('openFullStage'))) : null,
          typeof payload?.screen === 'string' ? h('div', null,
            h('div', { className: 'hrd-field-label' }, t('screenLabel')),
            payload.truncated ? h('div', null, t('screenClipped')) : null,
            h(ToolText, { text: payload.screen || t('emptyScreen') })) : null,
          h(ToolDisclosure, { title: 'IN', text: JSON.stringify(args, null, 2) }),
          rawText ? h(ToolDisclosure, { title: 'OUT', text: rawText }) : null)
      }

      function AttentionBanner({ alertItem, extraAlertCount }) {
        const t = useT()
        const [alertRight, setAlertRight] = React.useState(16)
        React.useEffect(() => {
          if (typeof window === 'undefined') return undefined
          const sync = () => {
            const rc = window.innerWidth > 768 ? document.querySelector('[data-rightbar-col]') : null
            const w = rc && !rc.parentElement?.hasAttribute('data-rightbar-fullscreen') ? Math.round(rc.getBoundingClientRect().width) : 0
            setAlertRight(w > 0 && w < window.innerWidth - 180 ? w + 16 : 16)
          }
          sync()
          const frame = document.querySelector('[data-rightbar-col]')?.parentElement
          const mo = frame && typeof MutationObserver !== 'undefined' ? new MutationObserver(sync) : null
          mo?.observe(frame, { attributes: true, attributeFilter: ['data-rightbar-collapsed', 'data-rightbar-fullscreen', 'style'] })
          window.addEventListener('resize', sync)
          return () => { mo?.disconnect(); window.removeEventListener('resize', sync) }
        }, [])
        return h('div', {
          className: 'hrd-alert-wrap',
          style: alertRight > 16 ? { right: `${alertRight}px`, maxWidth: `calc(100vw - ${alertRight + 16}px)` } : undefined,
        },
        h('button', {
          type: 'button',
          className: `hrd-alert-pill${alertItem.word === 'blocked' || alertItem.word === 'error' ? ' hrd-alert-warn' : ''}`,
          onClick: () => store.openPeek(alertItem.addr),
        },
        h('span', { className: statusDotClass(alertItem.word) }),
        h('span', { className: 'hrd-alert-text' }, alertItem.word === 'done'
          ? t('donePrompt', { name: alertItem.name })
          : t('attentionPrompt', { name: alertItem.name })),
        extraAlertCount > 0 ? h('span', { className: 'hrd-alert-more' }, `+${extraAlertCount}`) : null,
        h('span', { className: 'hrd-alert-cta' }, t('peek'))),
        h('button', {
          type: 'button',
          className: 'hrd-alert-dismiss',
          'aria-label': t('close'),
          onClick: () => store.markSeen(alertItem.addr),
        }, h(IconCloseOutlineRegular, { size: 13 })))
      }

      function HerdrToolRow({ phase, block, useDisclosure }) {
        const t = useT()
        const useReadDisclosure = typeof useDisclosure === 'function' ? useDisclosure : () => ({ expanded: false, toggle: () => {} })
        const disc = useReadDisclosure()
        const settled = phase === 'result' && block && 'kind' in block
        const call = settled ? block.call : block
        let args = {}
        try {
          const p = JSON.parse(call?.argsRaw ?? '{}')
          if (p && typeof p === 'object' && !Array.isArray(p)) args = p
        } catch {}
        const rawText = settled && Array.isArray(block.content)
          ? block.content.filter(i => i.type === 'text').map(i => i.text).join('\n')
          : ''
        let payload = null
        if (rawText) { try { payload = JSON.parse(rawText) } catch {} }
        const action = typeof args.action === 'string' ? args.action : (payload?.action || '')
        const st = phase === 'preparing' ? 'preparing'
          : !settled ? 'running'
            : block.error?.code === 'interrupted' ? 'stopped'
              : (block.isError || payload?.ok === false) ? 'error' : 'ok'
        const addr = typeof payload?.terminal === 'string' && payload.terminal
          ? payload.terminal
          : (typeof args.terminal === 'string' ? args.terminal : '')
        const snap = useSnap()
        const live = snap.terminalsByAddr.get(addr)
        const rows = payload?.terminals
        const first = Array.isArray(rows) ? rows[0] : null
        const target = first || payload
        const name = target?.name || target?.title || first?.foreground || payload?.result?.name || payload?.result?.title || args.name || terminalTitle(live) || first?.address || addr
        const machine = target?.machine ?? args.machine ?? live?.machine
        const cwd = target?.cwd || args.cwd || live?.foreground?.cwd || live?.cwd
        const result = st === 'error' ? (payload?.error?.message || payload?.error || rawText.split('\n')[0] || t('tvError'))
          : st === 'stopped' ? t('tvStopped')
            : Array.isArray(rows) ? t('tvCount', { n: rows.length })
              : payload?.state === 'finished' ? t('finished') : st === 'ok' ? t('tvOk') : ''
        const summary = [action && t(`tv_${action}`), result, name, machine === '' ? t('tvLocal') : machine, helpers.shortPath(cwd)].filter(Boolean).join(' · ')
        const expandable = st !== 'preparing' && Boolean(rawText || Object.keys(args).length)
        const open = disc.expanded && expandable
        const bodyNode = open ? h(ToolDetails, { summary, addr, args, payload, rawText }) : null
        if (!DisclosureRow) {
          return h('div', { className: 'hrd-tv', 'data-state': st },
            h('span', null, `${t('tvTitle')}${summary ? ` · ${summary}` : ''}`),
            bodyNode)
        }
        const sumEl = TextShimmer ? h(TextShimmer, null, summary) : summary
        return h('div', { className: 'hrd-tv', 'data-state': st },
          h(DisclosureRow, {
            icon: h(TerminalGlyph, { size: 16 }),
            title: t('tvTitle'),
            running: st === 'preparing' || st === 'running',
            open,
            expandable,
            expandOnRowClick: true,
            keepContentWhenOpen: true,
            onToggle: disc.toggle,
            collapsedContent: st === 'preparing' || !summary
              ? null
              : h(React.Fragment, null,
                h('span', { className: 'hrd-tv-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
                h('span', { className: `hrd-tv-sum${st === 'error' ? ' is-err' : ''}` }, sumEl)),
          }, bodyNode))
      }

      function SessionPanelSection({ sessionId, cwd }) {
        const t = useT()
        const snap = useSnap()
        if (snap.coreStatus !== 'ready') return null
        const bound = []
        const nearby = []
        const normCwd = helpers.normalizePath(cwd || '')
        for (const term of snap.liveTerminals) {
          if (sessionId && term.labels?.['dsh.session'] === sessionId) bound.push(term)
          else if (normCwd && !term.machine && helpers.terminalCandidatePaths(term).some(c => helpers.pathBelongsToRoot(c, normCwd))) nearby.push(term)
        }
        const canLaunch = snap.isReady || snap.bridgeStatus === 'idle' || snap.bridgeStatus === 'connecting'
        const startBound = () => {
          if (!canLaunch) { store.openInStage(null); return }
          const params = {
            ...(normCwd ? { cwd: normCwd } : {}),
            ...(sessionId ? { labels: { 'dsh.session': sessionId } } : {}),
          }
          store.rpc('terminal.run', params).then(res => {
            const addr = helpers.addrFromRun(res)
            if (addr) store.dockInRightSidebar(addr)
          }, e => store.toast(e?.message || t('actionFailed'), 'error'))
        }
        const renderItem = (term, isBound) => {
          const word = statusWord(term)
          return h('div', { key: term.addr, 'data-session-panel-row': '', 'data-hrd-row': 'item' },
            h('button', { type: 'button', 'data-row-part': 'body', onClick: () => store.dockInRightSidebar(term.addr) },
              h('span', { 'data-row-part': 'icon', 'aria-hidden': true }, word ? h('span', { className: statusDotClass(word) }) : h(TerminalGlyph, { size: 14 })),
              term.machine
                ? h('span', { 'data-row-part': 'lines' }, h('span', { 'data-row-part': 'content' }, terminalTitle(term)), h('span', { 'data-row-part': 'detail' }, term.machine))
                : h('span', { 'data-row-part': 'content' }, terminalTitle(term))),
            h('span', { 'data-row-part': 'trailing', className: 'hrd-sp-acts' },
              h(Tooltip, { label: t('citeInChat'), portal: true },
                h('button', { type: 'button', className: 'hrd-sb-act', 'aria-label': t('citeInChat'), onClick: e => { e.stopPropagation(); store.citeTerminal(term.addr) } },
                  LinkIcon ? h(LinkIcon, { size: 13 }) : (IconSendOutlineRegular ? h(IconSendOutlineRegular, { size: 13 }) : '@'))),
              h(Tooltip, { label: t('peek'), portal: true },
                h('button', { type: 'button', className: 'hrd-sb-act', 'aria-label': t('peek'), onClick: e => { e.stopPropagation(); store.openPeek(term.addr) } },
                  h(IconEyeOutlineRegular, { size: 13 }))),
              sessionId
                ? h(Tooltip, { label: isBound ? t('unbindSession') : t('bindSession'), portal: true },
                  h('button', { type: 'button', className: 'hrd-sb-act', 'aria-label': isBound ? t('unbindSession') : t('bindSession'), onClick: e => { e.stopPropagation(); void store.toggleBindSession(term.addr, sessionId) } },
                    h(isBound ? IconPinFillRegular : IconPinOutlineRegular, { size: 13 })))
                : null))
        }
        return h('div', { className: 'hrd-sp' },
          bound.length > 0 ? h('div', { className: 'hrd-sp-group' }, nearby.length > 0 ? h('div', { className: 'hrd-sp-sub' }, t('sectionBound')) : null, ...bound.map(term => renderItem(term, true))) : null,
          nearby.length > 0 ? h('div', { className: 'hrd-sp-group' }, h('div', { className: 'hrd-sp-sub' }, t('sectionNearby')), ...nearby.map(term => renderItem(term, false))) : null,
          bound.length === 0 && nearby.length === 0 ? h('div', { className: 'hrd-sp-empty' }, t('sessionPanelEmpty')) : null,
          h('div', { 'data-session-panel-row': '', 'data-hrd-row': 'action', className: canLaunch ? 'hrd-sp-act-row' : 'hrd-sp-act-row hrd-sp-act-offline' },
            h('button', { type: 'button', 'data-row-part': 'body', onClick: startBound },
              h('span', { 'data-row-part': 'icon', 'aria-hidden': true }, canLaunch ? h(IconPlusOutlineRegular, { size: 14 }) : h(IconWarningTriangleOutlineRegular, { size: 14 })),
              h('span', { 'data-row-part': 'content' }, canLaunch ? t('newBoundShell') : t('sessionPanelOfflineOpen')))))
      }

      return { HerdrStagePage, HerdrRightTabPanel, HerdrPeekModal, HerdrManageModal, ToolDetails, AttentionBanner, HerdrToolRow, SessionPanelSection }
    }

    function registerHighlights(reg, store) {
      if (!reg || typeof reg.register !== 'function') return () => {}
      const OPS = {
        run: ['终端运行', 'Herdr run', 'neutral'],
        send: ['终端输入', 'Herdr input', 'neutral'],
        keys: ['终端按键', 'Herdr keys', 'neutral'],
        interrupt: ['中断终端', 'Herdr stop', 'warning'],
        kill: ['结束终端', 'Herdr kill', 'warning'],
      }
      return reg.register('herdr', ({ block, locale }) => {
        if (!block || !('kind' in block) || block.isError) return null
        let args = {}
        const raw = block.call?.argsRaw ?? block.argsRaw
        if (typeof raw === 'string' && raw.trim()) {
          try { const o = JSON.parse(raw); if (o && typeof o === 'object' && !Array.isArray(o)) args = o } catch {}
        }
        const txt = Array.isArray(block.content)
          ? block.content.filter(i => i?.type === 'text' && typeof i.text === 'string').map(i => i.text).join('\n')
          : ''
        let payload = null
        if (txt.trim().startsWith('{')) { try { payload = JSON.parse(txt) } catch {} }
        if (payload?.ok === false) return null
        const action = String(args.action || payload?.action || '').trim()
        const spec = OPS[action]
        if (!spec) return null
        const addr = (typeof payload?.terminal === 'string' && payload.terminal) || (typeof args.terminal === 'string' && args.terminal) || ''
        const name = payload?.name || payload?.title || payload?.result?.name || args.name || addr || ''
        const verb = locale === 'zh' ? spec[0] : spec[1]
        return {
          id: `hrd:${block.callId}`,
          dedupeKey: `herdr:${addr || action}`,
          priority: 2,
          tone: spec[2],
          icon: 'terminal',
          label: name ? `${verb} · ${name}` : verb,
          detail: (typeof args.command === 'string' && args.command) || (Array.isArray(args.argv) ? args.argv.join(' ') : '') || addr || undefined,
          callId: block.callId,
          onActivate: () => store.openInStage(addr || null),
        }
      })
    }

    return { createStageViews, registerHighlights }
  },
  meta: () => ({
    stylesheets: {
      'client.stage.css': {
        text: () => `.hrd-stage{display:flex;flex-direction:column;height:100%;min-height:0;min-width:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}.hrd-stage-header{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:50px;padding:8px 16px 8px max(16px,var(--dsh-frame-leading-clearance,0px));box-sizing:border-box;border-bottom:0.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);font-variant-numeric:tabular-nums;flex-shrink:0}html[data-platform] [data-sidebar-drawer] [data-global-panel] .hrd-stage{margin-top:calc(-1 * max(0px,calc(48px - var(--dsh-frame-top-clearance,0px))));height:calc(100% + max(0px,calc(48px - var(--dsh-frame-top-clearance,0px))))}html[data-platform] [data-sidebar-drawer] .hrd-stage-header{min-height:48px;padding:6px 12px 6px max(12px,var(--dsh-frame-leading-clearance,48px))}@media (max-width: 768px){.hrd-stage-header{min-height:44px;padding:6px 12px 6px 14px}}.hrd-stage-id{display:flex;align-items:center;gap:8px;min-width:0;flex:1 1 auto}.hrd-stage-brand{display:inline-flex;align-items:center;gap:7px;min-width:0;color:var(--dsw-alias-label-primary)}.hrd-stage-brand>svg{flex-shrink:0;color:var(--dsw-alias-label-secondary)}.hrd-stage-switcher{display:inline-flex;align-items:center;gap:7px;max-width:100%;min-width:0;height:28px;padding:0 8px 0 6px;box-sizing:border-box;border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);cursor:pointer;text-align:left;transition:background-color 120ms ease;-webkit-app-region:no-drag}.hrd-stage-switcher>svg,.hrd-pane-picker>svg{flex-shrink:0}.hrd-stage-switcher:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:1px}.hrd-stage-title{margin:0;min-width:0;font:var(--dsw-font-s-14);font-weight:500;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hrd-stage-cwd{flex:0 1 auto;min-width:0;max-width:420px;padding:2px 6px;border:0;border-radius:var(--dsw-radius-xs);background:transparent;font:var(--dsw-font-xxs-12);font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;cursor:pointer;transition:background-color 120ms ease,color 120ms ease;-webkit-app-region:no-drag}.hrd-stage-cwd:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:1px}.hrd-stage-actions{display:flex;align-items:center;gap:4px;flex-shrink:0;-webkit-app-region:no-drag}.hrd-tb-icon{width:28px;padding:0}.hrd-tb-active{background:var(--dsw-alias-interactive-bg-active);color:var(--dsw-alias-label-primary)}.hrd-banner{display:flex;align-items:center;gap:8px;padding:8px 16px;border-bottom:0.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xs-13);font-variant-numeric:tabular-nums;flex-shrink:0}.hrd-banner-warn{background:var(--dsw-alias-state-warn-tertiary);color:color-mix(in srgb,var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary)) 55%,var(--dsw-alias-label-primary))}body[data-ds-dark-theme] .hrd-banner-warn,body[data-ds-dark-theme] .hrd-status-note{color:var(--dsw-alias-state-warn-label)}.hrd-banner-text{flex:1 1 auto;min-width:0}.hrd-banner-actions{display:flex;align-items:center;gap:6px;flex-shrink:0}.hrd-status-note{display:flex;align-items:center;gap:8px;padding:6px 16px;border-bottom:0.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-state-warn-tertiary);color:color-mix(in srgb,var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary)) 55%,var(--dsw-alias-label-primary));font:var(--dsw-font-xxs-12);font-variant-numeric:tabular-nums;flex-shrink:0}.hrd-status-note-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hrd-canvas{display:grid;grid-template-columns:minmax(0,1fr);flex:1 1 0;min-height:0;min-width:0;overflow:hidden;background:var(--dsw-alias-bg-base)}.hrd-canvas-split{grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1px;background:var(--dsw-alias-border-l1)}.hrd-pane{display:flex;flex-direction:column;flex:1 1 0;min-height:0;min-width:0;background:var(--dsw-alias-bg-base);position:relative}.hrd-canvas-split .hrd-pane-active .hrd-pane-bar{box-shadow:inset 0 2px 0 0 var(--dsw-alias-state-business-primary)}.hrd-canvas-split .hrd-pane-active .hrd-pane-title{color:var(--dsw-alias-label-primary)}.hrd-pane-bar{display:flex;align-items:center;gap:6px;height:34px;padding:0 8px 0 12px;box-sizing:border-box;border-bottom:0.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);font-variant-numeric:tabular-nums;flex-shrink:0}.hrd-pane-bar-actions{display:flex;align-items:center;gap:4px;margin-left:auto;flex-shrink:0}.hrd-picker-menu{flex:0 1 auto;min-width:0;max-width:100%}.hrd-pane-picker{display:inline-flex;align-items:center;gap:4px;max-width:100%;min-width:0;height:24px;padding:0 6px;box-sizing:border-box;border:0;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;text-align:left;transition:background-color 120ms ease}.hrd-pane-picker:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:1px}.hrd-pane-title{flex:1 1 auto;min-width:0;font:var(--dsw-font-xxs-12);font-weight:500;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hrd-pane-strip{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 14px;border-bottom:0.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12);font-variant-numeric:tabular-nums;flex-shrink:0}.hrd-pane-strip-warn{background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-state-warn-label)}.hrd-pane-strip-err{background:var(--dsw-alias-state-error-secondary);color:var(--dsw-alias-state-error-primary)}.hrd-pane-strip-text{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hrd-pane-strip-actions{display:flex;align-items:center;gap:4px;flex-shrink:0}.hrd-icon-btn{display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;flex-shrink:0;transition:background-color 120ms ease,color 120ms ease}.hrd-icon-btn:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:1px}.hrd-empty-stage{flex:1 1 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:24px;text-align:center;color:var(--dsw-alias-label-secondary)}.hrd-empty-icon{display:inline-flex;align-items:center;justify-content:center;width:44px;height:44px;border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-secondary);margin-bottom:2px}.hrd-empty-icon-sm{width:36px;height:36px;border-radius:var(--dsw-radius-md)}.hrd-empty-title{margin:0;font:var(--dsw-font-s-14);font-weight:500;color:var(--dsw-alias-label-primary)}.hrd-empty-desc{margin:0;max-width:420px;text-wrap:balance;font:var(--dsw-font-xs-13);line-height:1.6;color:var(--dsw-alias-label-tertiary)}.hrd-empty-btns{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:6px}.hrd-empty-btns .hrd-empty-outline:disabled{opacity:0.72;color:var(--dsw-alias-label-secondary);--dsh-button-outline-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-1)}.hrd-empty-inline{flex:1 1 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:20px;text-align:center;font:var(--dsw-font-xs-13);color:var(--dsw-alias-label-tertiary)}.hrd-error-text{margin:0;font:var(--dsw-font-xs-13);color:var(--dsw-alias-state-error-primary)}.hrd-muted-text{margin:0;padding:12px 0;text-align:center;font:var(--dsw-font-xs-13);color:var(--dsw-alias-label-tertiary)}.hrd-child-strip{display:flex;align-items:center;gap:6px;padding:6px 14px;border-top:0.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);overflow-x:auto;flex-shrink:0}.hrd-child-label{font:var(--dsw-font-xxxs-11);color:var(--dsw-alias-label-tertiary);flex-shrink:0}.hrd-child-chip{display:inline-flex;align-items:center;gap:6px;height:24px;padding:0 8px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxs-12);font-variant-numeric:tabular-nums;cursor:pointer;flex-shrink:0;transition:background-color 120ms ease}.hrd-child-chip:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:1px}.hrd-child-name{min-width:0;max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hrd-right-panel{display:flex;flex-direction:column;height:100%;min-height:0;min-width:0;background:var(--dsw-alias-bg-base)}.hrd-right-bar{display:flex;align-items:center;gap:6px;height:34px;padding:0 8px 0 10px;box-sizing:border-box;border-bottom:0.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);font-variant-numeric:tabular-nums;flex-shrink:0}.hrd-right-bar .hrd-stage-actions{margin-left:auto}.hrd-reader{display:flex;flex-direction:column;flex:1 1 0;min-height:0;min-width:0;background:var(--dsw-alias-bg-base)}.hrd-reader-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 14px;border-bottom:0.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);flex-shrink:0}.hrd-reader-hint{font:var(--dsw-font-xxs-12);font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}.hrd-reader-actions{display:flex;align-items:center;gap:4px;flex:none}.hrd-reader-pre{flex:1 1 0;min-height:0;margin:0;padding:12px 14px;overflow:auto;font:var(--dsw-font-markdown-code-block-small);font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary);white-space:pre-wrap;word-break:break-word;user-select:text;-webkit-user-select:text}.hrd-mobile-dock{display:flex;flex-direction:column;gap:8px;padding:8px 10px calc(8px + env(safe-area-inset-bottom,0px));border-top:0.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);flex-shrink:0}.hrd-key-strip{display:flex;align-items:center;gap:6px;overflow-x:auto}.hrd-key-pill{display:inline-flex;align-items:center;justify-content:center;height:28px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-button-elevated-fill);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxs-12);font-weight:500;font-variant-numeric:tabular-nums;cursor:pointer;flex-shrink:0;transition:background-color 120ms ease}.hrd-key-pill:disabled{opacity:0.4;cursor:default}.hrd-key-pill:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:1px}.hrd-key-danger{color:var(--dsw-alias-state-error-primary)}.hrd-danger-fill.hrd-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:color-mix(in srgb,var(--dsw-alias-state-error-primary) 86%,var(--dsw-alias-label-primary));--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color);color:var(--dsw-alias-label-on-color)}@media (pointer: coarse){.hrd-key-pill{height:36px;padding:0 12px}}.hrd-input{height:36px;padding:0 10px;box-sizing:border-box}.hrd-send-row{display:flex;align-items:center;gap:8px}.hrd-send-input-wrap{flex:1 1 0;min-width:0}.hrd-send-btn{width:36px;padding:0;flex:none}@media (pointer: coarse){.hrd-send-input-wrap{height:40px}.hrd-send-btn{width:40px;height:40px}}.hrd-peek-modal{width:min(920px,100%);max-height:100%}.hrd-peek-content{display:flex;flex-direction:column;flex:1 1 auto;min-height:0;box-sizing:border-box}.hrd-peek-body{display:flex;flex-direction:column;height:min(64dvh,580px);min-height:260px;box-sizing:border-box;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md);overflow:hidden;background:var(--dsw-alias-bg-base)}.hrd-peek-meta{display:flex;align-items:center;gap:8px;min-height:36px;padding:4px 12px;box-sizing:border-box;border-bottom:0.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);font-variant-numeric:tabular-nums;flex-shrink:0}.hrd-peek-cwd{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:var(--dsw-font-xxs-12);color:var(--dsw-alias-label-tertiary)}.hrd-peek-detail{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:var(--dsw-font-xxs-12);color:var(--dsw-alias-label-secondary)}.hrd-peek-mode-btn{margin-left:auto;flex-shrink:0}.hrd-peek-footer-controls{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-top:0.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);flex-shrink:0}.hrd-peek-keys{display:flex;align-items:center;gap:6px;overflow-x:auto}.hrd-peek-blocked-hint{font:var(--dsw-font-xxxs-11);color:var(--dsw-alias-state-warn-label)}.hrd-tv-body{display:flex;flex-direction:column;gap:6px;padding:4px 0 2px;min-width:0;overflow-wrap:anywhere;font:var(--dsw-font-xxs-12)}.hrd-tv-actions{display:flex;flex-wrap:wrap;gap:6px}.hrd-tv-pre{margin:0;padding:8px 10px;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font:var(--dsw-font-xxs-12);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;white-space:pre-wrap;word-break:break-word;max-height:240px;overflow:auto}.hrd-review{overflow-wrap:anywhere;font:var(--dsw-font-xs-13);color:var(--dsw-alias-label-secondary)}.hrd-manage-modal{width:min(540px,100%);max-height:100%}.hrd-manage-content{min-height:0;overflow-y:auto;box-sizing:border-box}.hrd-manage-body{display:flex;flex-direction:column;gap:14px}.hrd-manage-body [role="tab"]{font-variant-numeric:tabular-nums}.hrd-form{display:flex;flex-direction:column;gap:12px}.hrd-field{display:flex;flex-direction:column;gap:5px}.hrd-field-label{font:var(--dsw-font-xxs-12);font-weight:500;color:var(--dsw-alias-label-secondary)}.hrd-picker-btn{width:100%;justify-content:space-between}.hrd-picker-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hrd-cwd-row{display:flex;align-items:center;gap:8px;min-width:0}.hrd-cwd-input{flex:1 1 0;min-width:0}.hrd-cwd-pick-btn{flex:none;gap:5px;white-space:nowrap}.hrd-switch-card{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-card-fill)}.hrd-switch-copy{display:flex;flex-direction:column;gap:2px;flex:1 1 auto;min-width:0;padding:0;border:0;background:transparent;text-align:left;cursor:pointer}.hrd-switch-copy:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:2px;border-radius:var(--dsw-radius-xs)}.hrd-switch-title{font:var(--dsw-font-xs-13);font-weight:500;color:var(--dsw-alias-label-primary)}.hrd-switch-caption{font:var(--dsw-font-xxs-12);color:var(--dsw-alias-label-tertiary)}.hrd-inline-add{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(0,1fr) auto;gap:8px;align-items:center}@media (max-width: 480px){.hrd-inline-add{grid-template-columns:minmax(0,1fr)}}.hrd-list{display:flex;flex-direction:column;gap:0;max-height:280px;overflow:auto;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-card-fill)}.hrd-list-row{display:flex;align-items:center;gap:8px;padding:8px 10px;border-top:0.5px solid var(--dsw-alias-border-l1);background:transparent;transition:background-color 120ms ease}.hrd-list-row:first-child{border-top:0}.hrd-list-row[data-focus=true]{background:var(--dsw-alias-interactive-bg-hover);box-shadow:inset 2px 0 0 var(--dsw-alias-state-business-primary)}.hrd-list-main{display:flex;flex-direction:column;flex:1 1 auto;min-width:0}.hrd-list-main-btn{display:flex;flex-direction:column;flex:1 1 auto;min-width:0;padding:0;border:0;background:transparent;text-align:left;cursor:pointer}.hrd-list-main-btn:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:1px}.hrd-list-title{min-width:0;font:var(--dsw-font-xs-13);font-weight:500;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hrd-list-sub{min-width:0;font:var(--dsw-font-xxxs-11);font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}@media (hover: hover){.hrd-stage-switcher:hover,.hrd-stage-cwd:hover,.hrd-pane-picker:hover,.hrd-icon-btn:hover,.hrd-child-chip:hover,.hrd-key-pill:hover,.hrd-list-row:hover{background:var(--dsw-alias-interactive-bg-hover)}.hrd-stage-cwd:hover,.hrd-icon-btn:hover{color:var(--dsw-alias-label-primary)}}@media (prefers-reduced-motion: reduce){.hrd-stage *,.hrd-modal *,.hrd-right-panel *{transition:none!important;animation:none!important}}.hrd-alert-wrap{position:fixed;right:16px;bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:75;display:inline-flex;align-items:center;gap:2px;padding:4px 6px 4px 10px;box-sizing:border-box;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-prominent);pointer-events:auto;max-width:calc(100vw - 32px)}@media (max-width:768px){.hrd-alert-wrap{top:calc(52px + var(--dsh-frame-top-clearance,0px) + env(safe-area-inset-top,0px));bottom:auto}}.hrd-alert-pill{display:inline-flex;align-items:center;gap:8px;border:0;background:0 0;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);cursor:pointer;padding:2px 4px;min-width:0}.hrd-alert-warn .hrd-alert-cta{color:var(--dsw-alias-state-warn-label)}.hrd-alert-text{max-width:220px}.hrd-alert-cta{font:var(--dsw-font-xxs-12);font-weight:500;color:var(--dsw-alias-state-business-primary)}.hrd-alert-dismiss{width:24px;height:24px;padding:0;border:0;border-radius:999px;corner-shape:round;background:0 0;color:var(--dsw-alias-label-tertiary);cursor:pointer}.hrd-tv-sep{display:inline-block;width:1px;height:10px;margin:0 6px;background:var(--dsw-alias-border-l2);vertical-align:middle}.hrd-tv-sum,.hrd-sp-sub,.hrd-sp-empty{font:var(--dsw-font-xxs-12);color:var(--dsw-alias-label-tertiary)}.hrd-tv-sum.is-err{color:var(--dsw-alias-state-error-primary)}.hrd-sp-group+.hrd-sp-group{margin-top:4px;padding-top:4px;border-top:.5px solid var(--dsw-alias-border-l1)}.hrd-sp-sub{padding:2px 6px}.hrd-sp-empty{padding:6px}.hrd-sp-act-row{color:var(--dsw-alias-label-secondary)}.hrd-sp-act-row [data-row-part=icon]{color:var(--dsw-alias-label-tertiary)}.hrd-sp-act-offline [data-row-part=icon]{color:var(--dsw-alias-state-warn-primary)}.hrd-sp [data-session-panel-row] [data-row-part=body]:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-1px;border-radius:var(--dsw-radius-sm)}@media (hover:hover){.hrd-sp-acts{display:none}[data-hrd-row=item]:hover .hrd-sp-acts,[data-hrd-row=item]:focus-within .hrd-sp-acts{display:inline-flex}.hrd-alert-dismiss:hover{background-color:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.hrd-sp-act-row:hover{color:var(--dsw-alias-label-primary)}.hrd-sp-act-row:hover [data-row-part=icon]{color:var(--dsw-alias-label-secondary)}.hrd-sp-act-offline:hover [data-row-part=icon]{color:var(--dsw-alias-state-warn-primary)}}`,
      },
    },
  }),
})
