window.__ModuleLoader__.load({
  id: 'dsh-herdr',
  factory(require) {
    const React = require('react')
    const primitives = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const {
      HoverCard, Menu, Toast, Tooltip, writeClipboard,
      IconChevronDownOutlineRegular, IconChevronRightOutlineRegular,
      IconCloseOutlineRegular, IconCompareSplitOutlineRegular,
      IconCopyOutlineRegular, IconEyeOutlineRegular,
      IconPanelLeftOutlineRegular, IconPinFillRegular, IconPinOutlineRegular,
      IconPlusOutlineRegular, IconRemoteConnectionOutlineRegular, IconStopFillRegular,
      IconTerminalOutlineRegular,
      IconTreeCornerRegular, IconWarningTriangleOutlineRegular,
    } = primitives
    const MoreIcon = primitives.IconEllipsisOutlineRegular || null
    const DisclosureRow = primitives.DisclosureRow || null
    const ReferenceChip = primitives.ReferenceChip || null
    const TextShimmer = primitives.TextShimmer || null
    const LinkIcon = primitives.IconLinkOutlineRegular || null
    const SendIcon = primitives.IconSendOutlineRegular || null
    const HERDR_REF_SOURCE = 'herdr-terminal'
    const HERDR_MENTION_RE = /@\[([^\]]*)\]\(herdr-terminal:([A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)?)\)/g

    const NS = 'herdr'
    const PANEL_ID = 'herdr'
    const RIGHT_TAB_KIND = 'herdr'
    const CHILD_COLLAPSE_LIMIT = 3
    const MAX_TREE_DEPTH = 3
    const BIN_HEADER_BYTES = 5
    const WIRE_DATA = 0
    const WIRE_AUTOMATIC_INPUT = 6
    const ATTENTION_PRIORITY = { blocked: 0, error: 1, done: 2 }

    const EN = {
      panel: 'Herdr',
      stageTitle: 'Herdr Terminals',
      cmdOpen: 'Open Herdr terminals',
      cmdNew: 'New Herdr terminal',
      cmdMachines: 'Manage Herdr SSH machines',
      newTerminal: 'New terminal',
      quickShell: 'New shell',
      customTerminal: 'Custom terminal…',
      manageMachines: 'SSH machines & history',
      machines: 'Machines',
      finished: 'Finished',
      split: 'Split view',
      openInSplit: 'Open in split view',
      liveTerminals: 'Active terminals',
      finishedTerminals: 'Finished terminals',
      copied: 'Copied',
      keep: 'Keep',
      enableKeep: 'Keep across restarts',
      disableKeep: 'Stop keeping',
      keepEnabled: 'Terminal will recover after restarts',
      keepDisabled: 'Keep disabled for terminal',
      copyAttach: 'Copy hc attach',
      copiedAttach: 'Copied {cmd}',
      copyFailed: 'Could not copy to clipboard',
      dockRight: 'Open in right sidebar',
      peek: 'Peek',
      openFullStage: 'Open full stage',
      endTerminal: 'End terminal',
      terminalEnded: 'Terminal ended',
      more: 'More',
      close: 'Close',
      launch: 'Start',
      add: 'Add',
      connect: 'Connect',
      remove: 'Remove',
      retry: 'Retry',
      loading: 'Loading…',
      loadingTerminal: 'Loading terminal…',
      chunkLoadFailed: 'Failed to load terminal view',
      noTerminalSelected: 'Select a terminal from the sidebar.',
      bridgeReconnecting: 'Reconnecting to Herdr bridge…',
      startCore: 'Start herdr-core',
      coreStarted: 'herdr-core started',
      coreStartFailed: 'Failed to start herdr-core',
      sectionAttention: 'Needs attention',
      sectionRemote: 'Remote terminals',
      sectionOther: 'Other terminals',
      badgeActive: '{n} active terminals',
      badgeAttention: '{n} need attention',
      moreChildren: '+{n} more subagents',
      lessChildren: 'Collapse subagents',
      interrupt: 'Stop',
      send: 'Send',
      actionFailed: 'Herdr action failed',
      attentionPrompt: '{name} needs attention',
      donePrompt: '{name} finished',
      status_working: 'Working',
      status_blocked: 'Blocked',
      status_done: 'Done',
      status_error: 'Error',
      status_idle: 'Idle',
      status_finished: 'Finished',
      status_lost: 'Lost',
      citeInChat: 'Cite in chat',
      citedInChat: 'Inserted terminal reference in chat',
      citedCopied: 'Copied terminal reference to clipboard',
      mentionGroup: 'Herdr terminals',
      bindSession: 'Bind to current chat',
      unbindSession: 'Unbind from chat',
      sessionBound: 'Bound terminal to current chat',
      sessionUnbound: 'Unbound terminal from chat',
      sessionPanelEmpty: 'No terminals linked to this session.',
      newBoundShell: 'New terminal for chat',
      sessionPanelOfflineOpen: 'Herdr offline · Open to reconnect',
      sectionBound: 'Linked',
      sectionNearby: 'Workspace',
      tvTitle: 'Herdr',
      tv_run: 'Start terminal',
      tv_read: 'Read screen',
      tv_list: 'List terminals',
      tv_send: 'Send text',
      tv_keys: 'Send keys',
      tv_interrupt: 'Interrupt',
      tv_wait: 'Wait for output',
      tv_label: 'Update labels',
      tv_keep: 'Update retention',
      tv_kill: 'End terminal',
      tvLocal: 'Local',
      tvCount: 'Terminals: {n}',
      tvOk: 'Succeeded',
      tvError: 'Error',
      tvStopped: 'Stopped',
    }

    const ZH = {
      panel: 'Herdr',
      stageTitle: 'Herdr 终端',
      cmdOpen: '打开 Herdr 终端',
      cmdNew: '新建 Herdr 终端',
      cmdMachines: '管理 Herdr SSH 机器',
      newTerminal: '新建终端',
      quickShell: '新建 Shell',
      customTerminal: '自定义启动…',
      manageMachines: 'SSH 机器与历史',
      machines: '机器',
      finished: '已结束',
      split: '分屏视图',
      openInSplit: '在分屏中打开',
      liveTerminals: '运行中终端',
      finishedTerminals: '已结束终端',
      copied: '已复制',
      keep: '持久化',
      enableKeep: '开启重启保留',
      disableKeep: '关闭重启保留',
      keepEnabled: '已开启终端重启保留',
      keepDisabled: '已关闭终端重启保留',
      copyAttach: '复制 hc attach',
      copiedAttach: '已复制 {cmd}',
      copyFailed: '复制失败',
      dockRight: '在右侧栏打开',
      peek: '浮窗偷看',
      openFullStage: '在主区打开',
      endTerminal: '结束终端',
      terminalEnded: '已结束终端',
      more: '更多',
      close: '关闭',
      launch: '启动',
      add: '添加',
      connect: '连接',
      remove: '移除',
      retry: '重试',
      loading: '加载中…',
      loadingTerminal: '正在加载终端…',
      chunkLoadFailed: '终端视图加载失败',
      noTerminalSelected: '请从左侧栏选择一个终端。',
      bridgeReconnecting: '正在重连 Herdr 桥接服务…',
      startCore: '启动 herdr-core',
      coreStarted: '已启动 herdr-core',
      coreStartFailed: '启动 herdr-core 失败',
      sectionAttention: '待处理',
      sectionRemote: '远端终端',
      sectionOther: '其他终端',
      badgeActive: '{n} 个运行中终端',
      badgeAttention: '{n} 个终端待处理',
      moreChildren: '展开其余 {n} 个子代理',
      lessChildren: '收起子代理',
      interrupt: '中断',
      send: '发送',
      actionFailed: '操作失败',
      attentionPrompt: '{name} 等待处理',
      donePrompt: '{name} 已完成',
      status_working: '运行中',
      status_blocked: '待处理',
      status_done: '已完成',
      status_error: '出错',
      status_idle: '空闲',
      status_finished: '已结束',
      status_lost: '已断开',
      citeInChat: '引用到对话',
      citedInChat: '已将终端引用插入对话输入框',
      citedCopied: '已复制终端引用到剪贴板',
      mentionGroup: 'Herdr 终端',
      bindSession: '关联到当前会话',
      unbindSession: '取消会话关联',
      sessionBound: '已关联到当前会话',
      sessionUnbound: '已取消会话关联',
      sessionPanelEmpty: '当前会话暂无关联终端。',
      newBoundShell: '为当前会话新建终端',
      sessionPanelOfflineOpen: 'Herdr 已断开 · 点击打开',
      sectionBound: '已关联',
      sectionNearby: '同目录',
      tvTitle: 'Herdr',
      tv_run: '启动终端',
      tv_read: '读取屏幕',
      tv_list: '列出终端',
      tv_send: '发送文本',
      tv_keys: '发送按键',
      tv_interrupt: '中断命令',
      tv_wait: '等待输出',
      tv_label: '更新标签',
      tv_keep: '更新保留设置',
      tv_kill: '结束终端',
      tvLocal: '本机',
      tvCount: '{n} 个终端',
      tvOk: '成功',
      tvError: '出错',
      tvStopped: '已停止',
    }

    function fmt(str, vars) {
      if (!vars) return str
      return String(str).replace(/\{(\w+)\}/g, (_, k) => (vars[k] == null ? '' : String(vars[k])))
    }

    function normalizePath(p) {
      if (typeof p !== 'string' || !p) return ''
      let out = p.length > 1 ? p.replace(/\/+$/, '') : p
      if (out === '/private/tmp' || out.startsWith('/private/tmp/')) out = out.slice('/private'.length)
      else if (out === '/private/var' || out.startsWith('/private/var/')) out = out.slice('/private'.length)
      return out
    }

    function shortPath(p) {
      const clean = normalizePath(p)
      if (!clean) return ''
      const parts = clean.split('/').filter(Boolean)
      if (parts.length <= 2) return clean
      return `…/${parts.slice(-2).join('/')}`
    }

    function baseCommand(cmd) {
      if (typeof cmd !== 'string' || !cmd.trim()) return ''
      const first = cmd.trim().split(/\s+/)[0]
      const slash = first.lastIndexOf('/')
      return slash >= 0 ? first.slice(slash + 1) : first
    }

    function normalizeTerminal(raw) {
      const address = String(raw?.address || raw?.addr || raw?.id || '').trim()
      const slash = address.indexOf('/')
      const machine = raw?.machine || (slash > 0 ? address.slice(0, slash) : '')
      const addr = address || (machine ? `${machine}/${raw?.id || ''}` : String(raw?.id || ''))
      return { ...raw, id: addr, address: addr, addr, machine }
    }

    function resolveParentAddr(term) {
      if (!term?.parent) return ''
      const p = String(term.parent)
      if (term.machine && !p.includes('/')) return `${term.machine}/${p}`
      return p
    }

    function addrFromRun(res, machine) {
      const id = res?.addr || res?.address || res?.terminal?.addr || res?.terminal?.address || res?.terminal?.id || (typeof res?.terminal === 'string' ? res.terminal : '') || res?.id || ''
      if (!id) return ''
      if (String(id).includes('/') || !machine) return String(id)
      return `${machine}/${id}`
    }

    function statusWord(term) {
      if (!term) return null
      if (term.state === 'finished') return 'finished'
      if (term.lost || term.reason === 'holder_lost') return 'lost'
      if (typeof term.status === 'string' && term.status) return term.status
      if (term.status && typeof term.status === 'object') {
        const w = term.status.state || term.status.word
        return typeof w === 'string' && w ? w : null
      }
      return null
    }

    function statusDetail(term) {
      if (!term || !term.status || typeof term.status !== 'object') return ''
      const parts = [term.status.msg, term.status.kind].filter(v => typeof v === 'string' && v.trim())
      return parts.join(' · ')
    }

    function terminalTitle(term) {
      if (!term) return ''
      const oscTitle = typeof term.title === 'string' ? term.title.trim() : ''
      return term.name || oscTitle || term.foreground?.name || baseCommand(term.foreground?.command) || baseCommand(term.command) || term.agent || term.addr || ''
    }

    function statusDotClass(word) {
      if (word === 'blocked' || word === 'error' || word === 'lost') return 'hrd-dot hrd-dot-warn'
      if (word === 'working') return 'hrd-dot hrd-dot-working'
      if (word === 'done') return 'hrd-dot hrd-dot-done'
      if (word === 'finished') return 'hrd-dot hrd-dot-muted'
      return 'hrd-dot hrd-dot-idle'
    }

    function encodeBinFrame(localId, kind, bytes) {
      const out = new Uint8Array(BIN_HEADER_BYTES + bytes.byteLength)
      const view = new DataView(out.buffer)
      view.setUint32(0, localId >>> 0, true)
      out[4] = kind & 0xff
      out.set(bytes, BIN_HEADER_BYTES)
      return out
    }

    function decodeBinFrame(buffer) {
      if (!(buffer instanceof ArrayBuffer) || buffer.byteLength < BIN_HEADER_BYTES) return null
      const view = new DataView(buffer)
      const localId = view.getUint32(0, true)
      const kind = view.getUint8(4)
      const payload = new Uint8Array(buffer, BIN_HEADER_BYTES)
      return { localId, kind, payload }
    }

    function getPanelNavBus() {
      const root = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : null)
      if (!root) return null
      const key = Symbol.for('dsh-plugins.panel-nav.v1')
      if (!root[key]) {
        let seq = 0
        const latest = new Map()
        const listeners = new Map()
        root[key] = {
          version: 1,
          navigate(panelId, target = null) {
            if (typeof panelId !== 'string' || !panelId) return { seq: 0, handled: false }
            seq += 1
            const entry = { panelId, target: target && typeof target === 'object' ? { ...target } : null, seq, ts: Date.now() }
            latest.set(panelId, entry)
            let handled = false
            const set = listeners.get(panelId)
            if (set) {
              for (const fn of Array.from(set)) {
                try {
                  if (fn(entry) === true) handled = true
                } catch {}
              }
            }
            return { seq, handled }
          },
          peek(panelId) {
            return latest.get(panelId) ?? null
          },
          subscribe(panelId, fn) {
            if (typeof panelId !== 'string' || !panelId || typeof fn !== 'function') return () => {}
            let set = listeners.get(panelId)
            if (!set) { set = new Set(); listeners.set(panelId, set) }
            set.add(fn)
            return () => {
              set.delete(fn)
              if (set.size === 0) listeners.delete(panelId)
            }
          },
        }
      }
      return root[key]
    }

    function formatTerminalMention(addr, snap) {
      const term = snap?.terminalsByAddr?.get?.(addr)
      const raw = term ? terminalTitle(term) : addr
      const safe = String(raw || addr).replace(/[[\]()\r\n]/g, ' ').replace(/\s+/g, ' ').trim() || addr
      return `@[${safe}](herdr-terminal:${addr})`
    }

    const herdrSentRule = {
      id: 'herdr-terminal',
      order: 35,
      match(text, from) {
        HERDR_MENTION_RE.lastIndex = from
        const m = HERDR_MENTION_RE.exec(text)
        if (!m) return undefined
        return {
          id: 'herdr-terminal',
          start: m.index,
          end: m.index + m[0].length,
          data: { addr: m[2], label: m[1] || m[2] },
        }
      },
    }

    function createHerdrStore(ctx) {
      const PROBE_THROTTLE_MS = 15000
      const IDLE_CLOSE_MS = 15000
      let ws = null
      let reconnectTimer = null
      let idleCloseTimer = null
      let reconnectDelay = 500
      let reconnectDeferred = false
      let wsWanted = false
      let uiHoldCount = 0
      let statusProbeInflight = null
      let lastProbeAt = 0
      let disposed = false
      let nextRpcId = 1
      let nextLocalId = 1
      let toastSeq = 0
      const pendingRpc = new Map()
      const queuedRpc = []
      const streams = new Map()
      const listeners = new Set()
      const seenStatus = new Map()
      const mountedWorkspaceCounts = new Map()
      const inputActionsBySession = new Map()
      let pendingCite = null

      let state = {
        bridgeStatus: 'idle',
        coreStatus: 'disconnected',
        status: 'idle',
        isReady: false,
        readyEpoch: 0,
        restartSeqByAddr: {},
        rightTabAddrById: {},
        mountedWorkspaceKeys: new Set(),
        homeDir: '',
        core: null,
        features: [],
        seq: 0,
        terminals: [],
        liveTerminals: [],
        finishedTerminals: [],
        terminalsByAddr: new Map(),
        childrenByParent: new Map(),
        machines: [],
        templates: [],
        error: null,
        activeAddr: null,
        secondaryAddr: null,
        splitEnabled: false,
        focusedPane: 'primary',
        peekAddr: null,
        modal: null,
        toast: null,
        unseenAttention: [],
      }

      const emit = () => { for (const fn of listeners) fn() }

      function flushPendingAttaches() {
        if (!ws || ws.readyState !== 1 || !state.isReady) return
        for (const [localId, stream] of streams) {
          if (!stream.sent) {
            stream.sent = true
            sendJson({ type: 'attach', reqId: stream.reqId, localId, ...stream.params })
          }
        }
      }

      function shallowEqual(a, b) {
        if (Object.is(a, b)) return true
        if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
        if (Array.isArray(a) || Array.isArray(b)) {
          if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
          for (let i = 0; i < a.length; i += 1) if (!Object.is(a[i], b[i])) return false
          return true
        }
        const ka = Object.keys(a)
        const kb = Object.keys(b)
        if (ka.length !== kb.length) return false
        for (let i = 0; i < ka.length; i += 1) {
          const k = ka[i]
          if (!Object.hasOwn(b, k) || !Object.is(a[k], b[k])) return false
        }
        return true
      }

      function terminalSame(a, b) {
        if (a === b) return true
        if (!a || !b) return false
        return a.addr === b.addr
          && a.name === b.name
          && a.title === b.title
          && a.machine === b.machine
          && a.state === b.state
          && a.status === b.status
          && a.status_ms === b.status_ms
          && a.cwd === b.cwd
          && a.command === b.command
          && a.keep === b.keep
          && a.parent === b.parent
          && a.parent_addr === b.parent_addr
          && a.foreground?.cwd === b.foreground?.cwd
          && a.foreground?.name === b.foreground?.name
          && shallowEqual(a.labels, b.labels)
      }

      function recompute(hostState, prevState, bridgeStatusOverride, evt) {
        const bridgeStatus = bridgeStatusOverride ?? prevState.bridgeStatus
        const coreStatus = hostState?.status ?? prevState.coreStatus
        const isReady = bridgeStatus === 'open' && coreStatus === 'ready'
        const readyEpoch = !prevState.isReady && isReady ? prevState.readyEpoch + 1 : prevState.readyEpoch
        const status = bridgeStatus !== 'open' ? bridgeStatus : coreStatus

        if (evt?.type === 'removed' && typeof evt.terminal === 'string' && evt.terminal) {
          seenStatus.delete(evt.terminal)
        }

        const hasNewList = Array.isArray(hostState?.terminals)
        let terminals = prevState.terminals
        let liveTerminals = prevState.liveTerminals
        let finishedTerminals = prevState.finishedTerminals
        let terminalsByAddr = prevState.terminalsByAddr
        let childrenByParent = prevState.childrenByParent
        let unseenAttention = prevState.unseenAttention

        if (hasNewList || evt?.type === 'removed') {
          const nextRaw = hasNewList ? hostState.terminals : prevState.terminals
          const nextTerms = nextRaw.map(raw => {
            const norm = normalizeTerminal(raw)
            const prev = prevState.terminalsByAddr.get(norm.addr)
            return prev && terminalSame(prev, norm) ? prev : norm
          })
          const listUnchanged = nextTerms.length === prevState.terminals.length
            && nextTerms.every((item, i) => item === prevState.terminals[i])
          if (!listUnchanged) {
            terminals = nextTerms
            terminalsByAddr = new Map()
            liveTerminals = []
            finishedTerminals = []
            childrenByParent = new Map()
            for (const item of terminals) {
              terminalsByAddr.set(item.addr, item)
              if (item.state === 'finished') finishedTerminals.push(item)
              else liveTerminals.push(item)
            }
            for (const item of liveTerminals) {
              const parentAddr = resolveParentAddr(item)
              if (!parentAddr || parentAddr === item.addr || !terminalsByAddr.has(parentAddr)) continue
              const list = childrenByParent.get(parentAddr)
              if (list) list.push(item)
              else childrenByParent.set(parentAddr, [item])
            }
          }
          const nextUnseen = []
          for (const item of liveTerminals) {
            const w = statusWord(item)
            if (w === 'blocked' || w === 'error' || w === 'done') {
              const stamp = `${w}:${item.status_ms || 0}`
              if (seenStatus.get(item.addr) !== stamp) {
                nextUnseen.push({
                  addr: item.addr,
                  word: w,
                  name: terminalTitle(item),
                  detail: statusDetail(item),
                  statusMs: item.status_ms || 0,
                  stamp,
                })
              }
            }
          }
          nextUnseen.sort((a, b) => {
            const pa = ATTENTION_PRIORITY[a.word] ?? 9
            const pb = ATTENTION_PRIORITY[b.word] ?? 9
            if (pa !== pb) return pa - pb
            return (b.statusMs || 0) - (a.statusMs || 0)
          })
          const unseenSame = nextUnseen.length === prevState.unseenAttention.length
            && nextUnseen.every((u, i) => shallowEqual(u, prevState.unseenAttention[i]))
          if (!unseenSame) unseenAttention = nextUnseen
        }

        let activeAddr = prevState.activeAddr
        if (!activeAddr || !terminalsByAddr.has(activeAddr)) {
          activeAddr = liveTerminals[0]?.addr ?? null
        }

        let secondaryAddr = prevState.secondaryAddr
        let splitEnabled = prevState.splitEnabled
        let focusedPane = prevState.focusedPane
        if (!splitEnabled || !secondaryAddr || secondaryAddr === activeAddr || !terminalsByAddr.has(secondaryAddr)) {
          secondaryAddr = null
          splitEnabled = false
          focusedPane = 'primary'
        }

        let peekAddr = prevState.peekAddr
        if (peekAddr && !terminalsByAddr.has(peekAddr)) {
          peekAddr = null
        }

        let rightTabAddrById = prevState.rightTabAddrById
        if (rightTabAddrById && Object.keys(rightTabAddrById).length > 0) {
          let pruned = false
          const nextMap = {}
          for (const [tid, tAddr] of Object.entries(rightTabAddrById)) {
            if (terminalsByAddr.has(tAddr)) nextMap[tid] = tAddr
            else pruned = true
          }
          if (pruned) rightTabAddrById = nextMap
        }

        let restartSeqByAddr = prevState.restartSeqByAddr
        if (evt?.type === 'restarted' && typeof evt.terminal === 'string' && evt.terminal) {
          restartSeqByAddr = {
            ...prevState.restartSeqByAddr,
            [evt.terminal]: (prevState.restartSeqByAddr[evt.terminal] || 0) + 1,
          }
        }

        const nextFeatures = Array.isArray(hostState?.features)
          ? (shallowEqual(hostState.features, prevState.features) ? prevState.features : hostState.features)
          : prevState.features
        const nextTemplates = Array.isArray(hostState?.templates)
          ? (hostState.templates.length === 0 && prevState.templates.length === 0 ? prevState.templates : hostState.templates)
          : prevState.templates
        const nextMachines = Array.isArray(hostState?.machines)
          ? (hostState.machines.length === 0 && prevState.machines.length === 0 ? prevState.machines : hostState.machines)
          : prevState.machines

        return {
          ...prevState,
          bridgeStatus,
          coreStatus,
          status,
          isReady,
          readyEpoch,
          restartSeqByAddr,
          rightTabAddrById,
          homeDir: typeof hostState?.homeDir === 'string' && hostState.homeDir ? hostState.homeDir : prevState.homeDir,
          core: hostState?.core ?? prevState.core,
          features: nextFeatures,
          seq: typeof hostState?.seq === 'number' ? hostState.seq : prevState.seq,
          machines: nextMachines,
          templates: nextTemplates,
          error: hostState ? (hostState.error ?? null) : prevState.error,
          terminals,
          liveTerminals,
          finishedTerminals,
          terminalsByAddr,
          childrenByParent,
          unseenAttention,
          activeAddr,
          secondaryAddr,
          splitEnabled,
          focusedPane,
          peekAddr,
        }
      }

      function sendJson(msg) {
        if (!ws || ws.readyState !== 1) return false
        ws.send(JSON.stringify(msg))
        return true
      }

      function rejectAllPending(message) {
        for (const entry of pendingRpc.values()) {
          window.clearTimeout(entry.timer)
          entry.reject(new Error(message))
        }
        pendingRpc.clear()
        while (queuedRpc.length > 0) {
          const entry = queuedRpc.shift()
          window.clearTimeout(entry.timer)
          entry.reject(new Error(message))
        }
      }

      function failAllStreams(reason) {
        const list = Array.from(streams.values())
        streams.clear()
        for (const s of list) {
          s.attached = false
          s.handlers.onClosed?.(reason)
        }
      }

      function shouldKeepWs() {
        return uiHoldCount > 0
          || streams.size > 0
          || pendingRpc.size > 0
          || queuedRpc.length > 0
          || state.terminals.length > 0
      }

      function clearIdleCloseTimer() {
        if (idleCloseTimer !== null && typeof window !== 'undefined') {
          window.clearTimeout(idleCloseTimer)
          idleCloseTimer = null
        }
      }

      function maybeScheduleIdleClose() {
        clearIdleCloseTimer()
        if (disposed || !ws || shouldKeepWs() || typeof window === 'undefined') return
        idleCloseTimer = window.setTimeout(() => {
          idleCloseTimer = null
          if (disposed || !ws || shouldKeepWs()) return
          wsWanted = false
          const sock = ws
          ws = null
          try { sock.close(1000, 'idle') } catch {}
          state = recompute(null, state, 'idle')
          emit()
        }, IDLE_CLOSE_MS)
      }

      function flushQueuedRpc() {
        if (!ws || ws.readyState !== 1) return
        while (queuedRpc.length > 0) {
          const entry = queuedRpc.shift()
          if (sendJson({ type: 'rpc', id: entry.id, method: entry.method, params: entry.params })) {
            pendingRpc.set(entry.id, { resolve: entry.resolve, reject: entry.reject, timer: entry.timer })
          } else {
            window.clearTimeout(entry.timer)
            entry.reject(new Error('Herdr bridge is not connected'))
          }
        }
      }

      function scheduleReconnect() {
        if (disposed || reconnectTimer !== null || typeof window === 'undefined') return
        if (!wsWanted && !shouldKeepWs()) {
          state = recompute(null, state, 'idle')
          emit()
          return
        }
        if (typeof document !== 'undefined' && document.hidden) {
          reconnectDeferred = true
          return
        }
        const wait = reconnectDelay
        reconnectDelay = Math.min(5000, Math.round(reconnectDelay * 1.6))
        reconnectTimer = window.setTimeout(() => {
          reconnectTimer = null
          if (typeof document !== 'undefined' && document.hidden) {
            reconnectDeferred = true
            return
          }
          connect()
        }, wait)
      }

      function dropConnection() {
        ws = null
        rejectAllPending('Connection closed')
        failAllStreams('bridge_disconnected')
      }

      function connect() {
        clearIdleCloseTimer()
        reconnectDeferred = false
        if (disposed || typeof window === 'undefined' || typeof WebSocket !== 'function') return
        if (ws) {
          if (ws.readyState < 2) return
          dropConnection()
          if (ws || disposed) return
        }
        if (reconnectTimer !== null) {
          window.clearTimeout(reconnectTimer)
          reconnectTimer = null
        }

        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
        const url = `${proto}//${window.location.host}/api/herdr/ws`
        let sock
        try { sock = new WebSocket(url) }
        catch {
          state = recompute(null, state, 'reconnecting')
          emit()
          scheduleReconnect()
          return
        }
        sock.binaryType = 'arraybuffer'
        ws = sock
        if (state.bridgeStatus === 'idle' || state.bridgeStatus === 'open') {
          state = recompute(null, state, 'connecting')
          emit()
        }
        sock.addEventListener('open', () => {
          if (ws !== sock) return
          reconnectDelay = 500
          reconnectDeferred = false
          state = recompute(null, state, 'open')
          emit()
          flushQueuedRpc()
          flushPendingAttaches()
        })
        sock.addEventListener('message', event => {
          if (ws !== sock) return
          if (event.data instanceof ArrayBuffer) {
            const frame = decodeBinFrame(event.data)
            if (!frame) return
            const stream = streams.get(frame.localId)
            if (stream && frame.kind === WIRE_DATA) stream.handlers.onData?.(frame.payload)
            return
          }
          let msg
          try { msg = JSON.parse(String(event.data)) }
          catch { return }
          if (msg.type === 'snapshot' || msg.type === 'event') {
            if (msg.seenAttention && typeof msg.seenAttention === 'object') {
              for (const [addr, stamp] of Object.entries(msg.seenAttention)) {
                if (typeof stamp === 'string') seenStatus.set(addr, stamp)
              }
            }
            state = recompute(msg.state, state, 'open', msg.type === 'event' ? msg.event : null)
            emit()
            flushPendingAttaches()
            maybeScheduleIdleClose()
          } else if (msg.type === 'attention.seen' && typeof msg.addr === 'string' && typeof msg.stamp === 'string') {
            seenStatus.set(msg.addr, msg.stamp)
            if (state.unseenAttention.some(x => x.addr === msg.addr)) {
              state = { ...state, unseenAttention: state.unseenAttention.filter(x => x.addr !== msg.addr) }
              emit()
            }
          } else if (msg.type === 'rpc.result') {
            const entry = pendingRpc.get(msg.id)
            if (entry) {
              pendingRpc.delete(msg.id)
              window.clearTimeout(entry.timer)
              entry.resolve(msg.result)
              maybeScheduleIdleClose()
            }
          } else if (msg.type === 'rpc.error') {
            const entry = pendingRpc.get(msg.id)
            if (entry) {
              pendingRpc.delete(msg.id)
              window.clearTimeout(entry.timer)
              const err = new Error(msg.error?.message || 'RPC error')
              err.kind = msg.error?.kind ?? null
              err.hint = msg.error?.hint ?? null
              entry.reject(err)
              maybeScheduleIdleClose()
            }
          } else if (msg.type === 'attach.ok') {
            const stream = streams.get(msg.localId)
            if (stream) {
              stream.attached = true
              stream.handlers.onReady?.(msg)
            }
          } else if (msg.type === 'attach.error') {
            const stream = streams.get(msg.localId)
            if (stream) {
              streams.delete(msg.localId)
              const err = new Error(msg.error?.message || 'Attach failed')
              err.kind = msg.error?.kind ?? null
              stream.handlers.onError?.(err)
              maybeScheduleIdleClose()
            }
          } else if (msg.type === 'attach.closed') {
            const stream = streams.get(msg.localId)
            if (stream) {
              streams.delete(msg.localId)
              stream.handlers.onClosed?.(msg.reason)
              maybeScheduleIdleClose()
            }
          } else if (msg.type === 'size_control') {
            streams.get(msg.localId)?.handlers.onSizeControl?.(msg)
          } else if (msg.type === 'resize') {
            streams.get(msg.localId)?.handlers.onResize?.(msg)
          }
        })
        sock.addEventListener('close', () => {
          if (ws !== sock) return
          dropConnection()
          if (!disposed && !ws) {
            if (!wsWanted && !shouldKeepWs()) {
              state = recompute(null, state, 'idle')
              emit()
            } else {
              state = recompute(null, state, 'reconnecting')
              emit()
              scheduleReconnect()
            }
          }
        })
        sock.addEventListener('error', () => {})
      }

      function ensureConnected() {
        if (disposed) return
        wsWanted = true
        clearIdleCloseTimer()
        connect()
      }

      function retainConnection() {
        uiHoldCount += 1
        ensureConnected()
        return () => {
          uiHoldCount = Math.max(0, uiHoldCount - 1)
          maybeScheduleIdleClose()
        }
      }

      function fetchHerdrStatus() {
        if (typeof window !== 'undefined' && typeof fetch === 'function') {
          return fetch('/api/herdr/status', { method: 'GET', cache: 'no-store' })
        }
        return null
      }

      function probeStatus(force = false) {
        if (disposed || ws) return Promise.resolve()
        if (typeof document !== 'undefined' && document.hidden && !force) return Promise.resolve()
        const now = Date.now()
        if (!force && now - lastProbeAt < PROBE_THROTTLE_MS) return Promise.resolve()
        if (statusProbeInflight) return statusProbeInflight
        const req = fetchHerdrStatus()
        if (!req) return Promise.resolve()
        lastProbeAt = now
        statusProbeInflight = Promise.resolve(req)
          .then(res => (res && res.ok ? res.json().catch(() => null) : null))
          .then(data => {
            if (disposed || !data?.ok || !data.state) return
            if (ws && ws.readyState === 1) return
            state = recompute(data.state, state, ws ? state.bridgeStatus : 'idle')
            emit()
            if (shouldKeepWs() || wsWanted) connect()
          })
          .catch(() => {})
          .finally(() => { statusProbeInflight = null })
        return statusProbeInflight
      }

      function rpc(method, params = {}) {
        return new Promise((resolve, reject) => {
          const id = nextRpcId++
          ensureConnected()
          if (sendJson({ type: 'rpc', id, method, params })) {
            const timer = window.setTimeout(() => {
              pendingRpc.delete(id)
              reject(new Error(`Herdr RPC timed out: ${method}`))
              maybeScheduleIdleClose()
            }, 20000)
            pendingRpc.set(id, { resolve, reject, timer })
            return
          }
          if (ws && ws.readyState === 0 && typeof window !== 'undefined') {
            const timer = window.setTimeout(() => {
              const idx = queuedRpc.findIndex(item => item.id === id)
              if (idx >= 0) queuedRpc.splice(idx, 1)
              else pendingRpc.delete(id)
              reject(new Error(`Herdr RPC timed out: ${method}`))
              maybeScheduleIdleClose()
            }, 20000)
            queuedRpc.push({ id, method, params, resolve, reject, timer })
            return
          }
          reject(new Error('Herdr bridge is not connected'))
        })
      }

      function attach(params, handlers) {
        const localId = nextLocalId++
        const reqId = `a${localId}`
        const entry = { localId, reqId, params, handlers, attached: false, sent: false }
        ensureConnected()
        streams.set(localId, entry)
        if (ws && ws.readyState === 1 && state.isReady) {
          entry.sent = true
          sendJson({ type: 'attach', reqId, localId, ...params })
        }
        return {
          sendData(bytes) {
            if (entry.attached && ws && ws.readyState === 1) ws.send(encodeBinFrame(localId, WIRE_DATA, bytes))
          },
          sendAutomaticInput(bytes) {
            if (entry.attached && ws && ws.readyState === 1) ws.send(encodeBinFrame(localId, WIRE_AUTOMATIC_INPUT, bytes))
          },
          sendCredit(bytes) {
            if (entry.attached && bytes > 0) sendJson({ type: 'credit', localId, bytes })
          },
          sendResize(cols, rows) {
            if (entry.attached) sendJson({ type: 'resize', localId, cols, rows })
          },
          sendFocus(focused) {
            if (entry.attached) sendJson({ type: 'focus', localId, focused: Boolean(focused) })
          },
          sendFacts(display) {
            if (entry.attached) sendJson({ type: 'facts', localId, display })
          },
          detach() {
            if (!streams.has(localId)) return
            const wasSent = entry.sent
            streams.delete(localId)
            entry.attached = false
            if (wasSent) sendJson({ type: 'detach', localId })
            maybeScheduleIdleClose()
          },
        }
      }

      function markSeen(addr) {
        const term = state.terminalsByAddr.get(addr)
        if (!term) return
        const w = statusWord(term)
        if (!w) return
        const stamp = `${w}:${term.status_ms || 0}`
        if (seenStatus.get(addr) === stamp) return
        seenStatus.set(addr, stamp)
        sendJson({ type: 'attention.seen', addr, stamp })
        state = { ...state, unseenAttention: state.unseenAttention.filter(x => x.addr !== addr) }
        emit()
      }

      function selectTerminal(addr, opts) {
        if (!addr) {
          state = { ...state, activeAddr: null, splitEnabled: false, secondaryAddr: null, focusedPane: 'primary' }
          emit()
          return
        }
        if (state.splitEnabled && state.secondaryAddr === addr) {
          if (opts?.swapOnConflict && state.activeAddr && state.activeAddr !== addr) {
            state = { ...state, activeAddr: addr, secondaryAddr: state.activeAddr, focusedPane: 'primary' }
          } else {
            state = { ...state, focusedPane: 'secondary' }
          }
          markSeen(addr)
          emit()
          return
        }
        state = { ...state, activeAddr: addr, focusedPane: 'primary' }
        markSeen(addr)
        emit()
      }

      function setSecondaryTerminal(addr) {
        if (!addr) {
          state = { ...state, splitEnabled: false, secondaryAddr: null, focusedPane: 'primary' }
          emit()
          return
        }
        if (addr === state.activeAddr) {
          if (state.splitEnabled && state.secondaryAddr && state.secondaryAddr !== addr) {
            state = { ...state, activeAddr: state.secondaryAddr, secondaryAddr: addr, focusedPane: 'secondary' }
            markSeen(addr)
            emit()
          }
          return
        }
        state = { ...state, splitEnabled: true, secondaryAddr: addr, focusedPane: 'secondary' }
        markSeen(addr)
        emit()
      }

      function openInSplit(addr) {
        if (!addr) return
        ensureConnected()
        if (!state.activeAddr || state.activeAddr === addr) {
          openInStage(addr)
          return
        }
        state = { ...state, splitEnabled: true, secondaryAddr: addr, focusedPane: 'secondary' }
        markSeen(addr)
        emit()
        ctx.layout?.selectPanel?.(PANEL_ID)
      }

      function setRightTabTerminal(tabId, addr) {
        if (!tabId) return
        const nextMap = { ...state.rightTabAddrById }
        if (addr) nextMap[tabId] = addr
        else delete nextMap[tabId]
        state = { ...state, rightTabAddrById: nextMap }
        if (addr) markSeen(addr)
        emit()
      }

      function swapSplitPanes() {
        if (!state.splitEnabled || !state.activeAddr || !state.secondaryAddr) return
        state = {
          ...state,
          activeAddr: state.secondaryAddr,
          secondaryAddr: state.activeAddr,
          focusedPane: state.focusedPane === 'primary' ? 'secondary' : 'primary',
        }
        emit()
      }

      function onTerminalKilled(addr) {
        if (!addr) return
        if (state.secondaryAddr === addr) {
          state = { ...state, splitEnabled: false, secondaryAddr: null, focusedPane: 'primary' }
          emit()
          return
        }
        if (state.activeAddr === addr) {
          const nextLive = state.liveTerminals.find(item => item.addr !== addr)
          if (nextLive) {
            const promotedFromSecondary = state.splitEnabled && state.secondaryAddr === nextLive.addr
            state = {
              ...state,
              activeAddr: nextLive.addr,
              splitEnabled: promotedFromSecondary ? false : state.splitEnabled,
              secondaryAddr: promotedFromSecondary ? null : state.secondaryAddr,
              focusedPane: 'primary',
            }
            emit()
          }
        }
      }

      function openInStage(addr) {
        ensureConnected()
        if (addr) selectTerminal(addr)
        ctx.layout?.selectPanel?.(PANEL_ID)
      }

      function dockInRightSidebar(addr) {
        ensureConnected()
        const right = ctx.get?.('sidebarRight') ?? ctx.sidebarRight
        if (!right || !addr) {
          openInStage(addr)
          return
        }
        const openRight = () => {
          if (typeof right.openTab === 'function') {
            right.openTab(RIGHT_TAB_KIND, { params: { terminal: addr } })
            return true
          }
          const target = typeof right.commandTarget === 'function' ? right.commandTarget() : undefined
          if (target && typeof right.openTabFromTarget === 'function') {
            right.openTabFromTarget(RIGHT_TAB_KIND, target)
            return true
          }
          return false
        }
        try {
          const panelId = ctx.layout?.panelInfo?.getSnapshot?.()?.activePanelId
          if (panelId != null) {
            ctx.layout?.selectPanel?.(null)
          }
          if (openRight()) {
            markSeen(addr)
            return
          }
        } catch {}
        openInStage(addr)
      }

      function setSplit(enabled, secondaryAddr) {
        if (!enabled) {
          state = { ...state, splitEnabled: false, secondaryAddr: null, focusedPane: 'primary' }
          emit()
          return
        }
        const nextSec = secondaryAddr ?? state.secondaryAddr
        if (!nextSec || nextSec === state.activeAddr) {
          state = { ...state, splitEnabled: false, secondaryAddr: null, focusedPane: 'primary' }
          emit()
          return
        }
        state = { ...state, splitEnabled: true, secondaryAddr: nextSec, focusedPane: 'secondary' }
        markSeen(nextSec)
        emit()
      }

      function setFocusedPane(pane) {
        const target = pane === 'secondary' && state.splitEnabled && state.secondaryAddr ? 'secondary' : 'primary'
        if (state.focusedPane === target) return
        state = { ...state, focusedPane: target }
        const addr = target === 'secondary' ? state.secondaryAddr : state.activeAddr
        if (addr) markSeen(addr)
        emit()
      }

      function openPeek(addr) {
        if (addr) ensureConnected()
        state = { ...state, peekAddr: addr }
        if (addr) markSeen(addr)
        emit()
      }

      function openModal(modal) {
        if (modal) ensureConnected()
        if (modal?.term) modal = { ...modal, epoch: state.readyEpoch, restart: state.restartSeqByAddr[modal.term.addr] }
        state = { ...state, modal }
        emit()
      }

      function toast(text, tone = 'success') {
        if (!text) {
          state = { ...state, toast: null }
          emit()
          return
        }
        toastSeq += 1
        state = { ...state, toast: { id: toastSeq, text, tone } }
        emit()
      }

      function applyInputInsert(actions, text) {
        if (!actions || typeof actions.captureInsertion !== 'function' || typeof actions.insertText !== 'function') return false
        try {
          const span = actions.captureInsertion()
          const lead = span.end > 0 ? ' ' : ''
          return actions.insertText(`${lead}${text} `, { ...span, start: span.end }) === true
        } catch {
          return false
        }
      }

      function clearPendingCite() {
        if (pendingCite?.timer) window.clearTimeout(pendingCite.timer)
        pendingCite = null
      }

      function registerInputActions(sessionId, actions) {
        if (!sessionId || !actions) return () => {}
        inputActionsBySession.set(sessionId, actions)
        if (pendingCite && (!pendingCite.sessionId || pendingCite.sessionId === sessionId)) {
          const item = pendingCite
          clearPendingCite()
          if (applyInputInsert(actions, item.text)) {
            toast(ctx.locale.bind(NS)('citedInChat'))
          } else {
            void writeClipboard(item.text).then(
              ok => toast(ctx.locale.bind(NS)(ok === true ? 'citedCopied' : 'copyFailed'), ok === true ? undefined : 'error'),
              () => toast(ctx.locale.bind(NS)('copyFailed'), 'error'),
            )
          }
        }
        return () => {
          if (inputActionsBySession.get(sessionId) === actions) inputActionsBySession.delete(sessionId)
        }
      }

      function currentSessionId() {
        return ctx.get?.('uiSession')?.adapter?.current?.getSnapshot?.()?.key || ''
      }

      function citeTerminal(addr, excerpt = '') {
        if (!addr) return
        const mention = formatTerminalMention(addr, state)
        const cleanExcerpt = typeof excerpt === 'string' ? excerpt.trim().slice(0, 2000) : ''
        const payload = cleanExcerpt ? `${mention}\n\`\`\`text\n${cleanExcerpt}\n\`\`\`` : mention
        const sid = currentSessionId()
        const panelActive = ctx.layout?.panelInfo?.getSnapshot?.()?.activePanelId != null
        const directActions = sid ? inputActionsBySession.get(sid) : null
        if (directActions && !panelActive && applyInputInsert(directActions, payload)) {
          toast(ctx.locale.bind(NS)('citedInChat'))
          return
        }
        if (panelActive && sid) {
          clearPendingCite()
          const timer = window.setTimeout(() => {
            const stale = pendingCite
            pendingCite = null
            if (!stale) return
            const late = inputActionsBySession.get(stale.sessionId)
            if (late && applyInputInsert(late, stale.text)) {
              toast(ctx.locale.bind(NS)('citedInChat'))
              return
            }
            void writeClipboard(stale.text).then(
              ok => toast(ctx.locale.bind(NS)(ok === true ? 'citedCopied' : 'copyFailed'), ok === true ? undefined : 'error'),
              () => toast(ctx.locale.bind(NS)('copyFailed'), 'error'),
            )
          }, 650)
          pendingCite = { sessionId: sid, text: payload, timer }
          ctx.layout?.selectPanel?.(null)
          return
        }
        if (directActions && applyInputInsert(directActions, payload)) {
          toast(ctx.locale.bind(NS)('citedInChat'))
          return
        }
        void writeClipboard(payload).then(
          ok => toast(ctx.locale.bind(NS)(ok === true ? 'citedCopied' : 'copyFailed'), ok === true ? undefined : 'error'),
          () => toast(ctx.locale.bind(NS)('copyFailed'), 'error'),
        )
      }

      function toggleBindSession(addr, sessionId) {
        const sid = sessionId || currentSessionId()
        if (!addr || !sid) return Promise.resolve(false)
        const term = state.terminalsByAddr.get(addr)
        const isBound = term?.labels?.['dsh.session'] === sid
        const nextVal = isBound ? '' : sid
        return rpc('terminal.label', { terminal: addr, labels: { 'dsh.session': nextVal } }).then(
          () => {
            toast(ctx.locale.bind(NS)(isBound ? 'sessionUnbound' : 'sessionBound'))
            return !isBound
          },
          e => {
            toast(e?.message || ctx.locale.bind(NS)('actionFailed'), 'error')
            return isBound
          },
        )
      }

      function registerWorkspaceSlot(workspaceId, path) {
        const keys = []
        if (workspaceId) keys.push(`id:${workspaceId}`)
        const norm = normalizePath(path)
        if (norm) keys.push(`path:${norm}`)
        if (keys.length === 0) return () => {}
        let changed = false
        for (const key of keys) {
          const prev = mountedWorkspaceCounts.get(key) || 0
          mountedWorkspaceCounts.set(key, prev + 1)
          if (prev === 0) changed = true
        }
        if (changed) {
          state = { ...state, mountedWorkspaceKeys: new Set(mountedWorkspaceCounts.keys()) }
          emit()
        }
        return () => {
          let removed = false
          for (const key of keys) {
            const prev = mountedWorkspaceCounts.get(key) || 0
            if (prev <= 1) {
              if (mountedWorkspaceCounts.delete(key)) removed = true
            } else {
              mountedWorkspaceCounts.set(key, prev - 1)
            }
          }
          if (removed && !disposed) {
            state = { ...state, mountedWorkspaceKeys: new Set(mountedWorkspaceCounts.keys()) }
            emit()
          }
        }
      }

      const syncHiddenAttr = () => {
        if (typeof document !== 'undefined' && document.documentElement) {
          if (document.hidden) document.documentElement?.setAttribute?.('data-hrd-hidden', ''); else document.documentElement?.removeAttribute?.('data-hrd-hidden')
        }
      }

      const onVisibilityChange = () => {
        if (disposed) return
        syncHiddenAttr()
        if (typeof document !== 'undefined' && document.hidden) {
          if (reconnectTimer !== null && typeof window !== 'undefined') {
            window.clearTimeout(reconnectTimer)
            reconnectTimer = null
            reconnectDeferred = true
          }
          return
        }
        if (reconnectDeferred || (shouldKeepWs() && !ws) || (wsWanted && !ws)) {
          reconnectDeferred = false
          reconnectDelay = 500
          connect()
          return
        }
        if (!ws) void probeStatus(false)
      }

      const onWindowFocus = () => {
        if (disposed || (typeof document !== 'undefined' && document.hidden)) return
        if (!ws && (reconnectDeferred || shouldKeepWs() || wsWanted)) {
          reconnectDeferred = false
          reconnectDelay = 500
          connect()
        } else if (!ws) {
          void probeStatus(false)
        }
      }

      syncHiddenAttr()
      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        document.addEventListener('visibilitychange', onVisibilityChange)
      }
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('focus', onWindowFocus)
      }

      function dispose() {
        disposed = true
        wsWanted = false
        if (reconnectTimer !== null && typeof window !== 'undefined') {
          window.clearTimeout(reconnectTimer)
          reconnectTimer = null
        }
        clearIdleCloseTimer()
        if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
          document.removeEventListener('visibilitychange', onVisibilityChange)
        }
        if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
          window.removeEventListener('focus', onWindowFocus)
        }
        if (typeof document !== 'undefined' && document.documentElement) {
          document.documentElement.removeAttribute('data-hrd-hidden')
        }
        rejectAllPending('Plugin disposed')
        failAllStreams('disposed')
        const sock = ws
        ws = null
        try { sock?.close(1000, 'dispose') } catch {}
        clearPendingCite()
        inputActionsBySession.clear()
        mountedWorkspaceCounts.clear()
        listeners.clear()
      }

      void probeStatus(true)

      return {
        subscribe(fn) {
          listeners.add(fn)
          return () => listeners.delete(fn)
        },
        getSnapshot() { return state },
        shallowEqual,
        ensureConnected,
        retainConnection,
        probeIfIdle() { if (!ws) void probeStatus(false) },
        rpc,
        attach,
        markSeen,
        selectTerminal,
        setSecondaryTerminal,
        openInSplit,
        setRightTabTerminal,
        swapSplitPanes,
        onTerminalKilled,
        openInStage,
        dockInRightSidebar,
        setSplit,
        setFocusedPane,
        openPeek,
        openModal,
        toast,
        registerWorkspaceSlot,
        registerInputActions,
        currentSessionId,
        citeTerminal,
        toggleBindSession,
        dispose,
      }
    }

    function terminalCandidatePaths(term) {
      const out = []
      const fg = normalizePath(term?.foreground?.cwd || '')
      const base = normalizePath(term?.cwd || '')
      if (fg) out.push(fg)
      if (base && base !== fg) out.push(base)
      return out
    }

    function pathBelongsToRoot(candidate, root) {
      if (!candidate || !root) return false
      return candidate === root || candidate.startsWith(`${root}/`)
    }

    function matchWorkspaceForTerminal(term, workspaceList) {
      if (!term || term.machine) return null
      const candidates = terminalCandidatePaths(term)
      if (candidates.length === 0) return null
      let best = null
      let bestLen = -1
      for (const ws of workspaceList) {
        const wsPath = normalizePath(ws?.path)
        if (!wsPath) continue
        for (const cwd of candidates) {
          if (pathBelongsToRoot(cwd, wsPath) && wsPath.length > bestLen) {
            best = ws
            bestLen = wsPath.length
          }
        }
      }
      return best
    }

    function isWorkspaceMounted(owner, mountedKeys) {
      if (!owner || !mountedKeys || mountedKeys.size === 0) return false
      if (owner.workspaceId && mountedKeys.has(`id:${owner.workspaceId}`)) return true
      const norm = normalizePath(owner.path)
      return Boolean(norm && mountedKeys.has(`path:${norm}`))
    }

    let stagePromise = null
    function loadStageModule() {
      if (!stagePromise) {
        stagePromise = Promise.resolve().then(() => require.async('./client.stage.js')).catch(err => {
          stagePromise = null
          throw err
        })
      }
      return stagePromise
    }

    function HerdrGlyph({ size = 16 }) {
      return h(IconTerminalOutlineRegular, { size, 'aria-hidden': true })
    }

    return {
      name: 'herdr',
      inject: {
        slots: { required: true },
        locale: { required: true },
        layout: { required: true },
        workspaces: { required: false },
        sessions: { required: false },
        uiSession: { required: false },
        inputTriggers: { required: false },
        uiConversation: { required: false },
        sidebarRight: { required: false },
        sidebarRightTabs: { required: false },
        theme: { required: false },
        commandUi: { required: false },
      },
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en: EN, zh: ZH }), 'herdr: locale')
        const store = createHerdrStore(ctx)
        ctx.effect(() => () => store.dispose(), 'herdr: store')

        const navBus = getPanelNavBus()
        if (navBus) {
          ctx.effect(() => navBus.subscribe(PANEL_ID, entry => {
            const target = entry?.target
            if (target?.peek) {
              store.openPeek(String(target.peek))
              return true
            }
            if (target?.terminal) {
              store.openInStage(String(target.terminal))
              return true
            }
            ctx.layout?.selectPanel?.(PANEL_ID)
            return true
          }), 'herdr: panel nav')
        }

        const useLocaleSnap = () => React.useSyncExternalStore(
          fn => ctx.locale.subscribe(fn),
          () => ctx.locale.getSnapshot(),
        )
        const useT = () => {
          useLocaleSnap()
          const bound = ctx.locale.bind(NS)
          return (key, vars) => fmt(bound(key), vars)
        }
        const readThemeSnap = () => {
          const themeSvc = ctx.get?.('theme') ?? ctx.theme
          return typeof themeSvc?.getTheme === 'function'
            ? themeSvc.getTheme()
            : (typeof themeSvc?.getSnapshot === 'function' ? themeSvc.getSnapshot() : null)
        }
        const useTerminalTheme = () => {
          const themeSvc = ctx.get?.('theme') ?? ctx.theme
          const key = React.useSyncExternalStore(
            fn => (typeof ctx.on === 'function'
              ? ctx.on('theme/change', fn)
              : (typeof themeSvc?.subscribe === 'function' ? themeSvc.subscribe(fn) : () => {})),
            () => {
              const snap = readThemeSnap()
              const scheme = snap?.active?.colorScheme ?? snap?.resolved ?? snap?.mode ?? snap?.theme ?? 'dark'
              const fam = typeof snap?.fontFamilies?.terminal === 'string' ? snap.fontFamilies.terminal : ''
              const size = typeof snap?.fontSizes?.terminal === 'number' && snap.fontSizes.terminal > 0 ? snap.fontSizes.terminal : 13
              return `${scheme}|${size}|${fam}`
            },
          )
          const [scheme, sizeStr, ...famParts] = key.split('|')
          return {
            isDark: scheme !== 'light',
            fontSize: Number(sizeStr) || 13,
            fontFamily: famParts.join('|'),
          }
        }
        const useIsDark = () => useTerminalTheme().isDark
        const useWorkspacesList = () => {
          const wsSvc = ctx.get?.('workspaces') ?? ctx.workspaces
          const snap = React.useSyncExternalStore(
            fn => (wsSvc?.list?.subscribe ? wsSvc.list.subscribe(fn) : () => {}),
            () => (wsSvc?.list?.getSnapshot ? wsSvc.list.getSnapshot() : null),
          )
          return Array.isArray(snap?.items) ? snap.items : (Array.isArray(snap?.workspaces) ? snap.workspaces : [])
        }
        const isUsableCwd = value => {
          if (typeof value !== 'string') return false
          const trimmed = value.trim()
          return trimmed.length > 0 && trimmed !== '/'
        }
        const resolveDefaultCwd = preferred => {
          if (isUsableCwd(preferred)) return preferred.trim()
          const uiSess = ctx.get?.('uiSession') ?? ctx.uiSession
          const sessSvc = ctx.get?.('sessions') ?? ctx.sessions
          const wsSvc = ctx.get?.('workspaces') ?? ctx.workspaces
          const currentSid = uiSess?.adapter?.current?.getSnapshot?.()?.key
          const wsSnap = wsSvc?.list?.getSnapshot?.()
          const wsItems = Array.isArray(wsSnap?.items) ? wsSnap.items : (Array.isArray(wsSnap?.workspaces) ? wsSnap.workspaces : [])
          if (currentSid) {
            const sessRow = sessSvc?.list?.getSnapshot?.()?.byId?.[currentSid]
            if (isUsableCwd(sessRow?.cwd)) return sessRow.cwd.trim()
            const owningWs = wsItems.find(w => Array.isArray(w?.sessionIds) && w.sessionIds.includes(currentSid))
            if (isUsableCwd(owningWs?.path)) return owningWs.path.trim()
          }
          const firstWs = wsItems.find(w => isUsableCwd(w?.path))
          if (firstWs) return firstWs.path.trim()
          const home = store.getSnapshot().homeDir
          if (isUsableCwd(home)) return home.trim()
          return ''
        }
        const usePanelActive = () => {
          const snap = React.useSyncExternalStore(
            fn => ctx.layout.panelInfo.subscribe(fn),
            () => ctx.layout.panelInfo.getSnapshot(),
          )
          return snap?.activePanelId === PANEL_ID
        }

        const resolveRightTabAddr = (tab, snap) => {
          const override = tab?.id ? snap.rightTabAddrById?.[tab.id] : ''
          if (typeof override === 'string' && override && snap.terminalsByAddr.has(override)) return override
          const navAddr = tab?.navigation?.params?.terminal || tab?.params?.terminal || ''
          if (typeof navAddr === 'string' && navAddr) return navAddr
          const cid = typeof tab?.contentId === 'string' ? tab.contentId : ''
          if (cid && !cid.startsWith('dsh-page://') && !cid.startsWith('sidebar://')) return cid
          return snap.activeAddr || snap.liveTerminals[0]?.addr || null
        }

        let stageViewsCache = null
        function useStageViews(enabled = true) {
          const [views, setViews] = React.useState(() => stageViewsCache)
          const [error, setError] = React.useState(null)
          const [attempt, setAttempt] = React.useState(0)
          React.useEffect(() => {
            if (!enabled) return undefined
            if (stageViewsCache) {
              setViews(stageViewsCache)
              setError(null)
              return undefined
            }
            let alive = true
            setError(null)
            loadStageModule().then(mod => {
              if (!stageViewsCache) {
                stageViewsCache = mod.createStageViews({
                  store,
                  useT,
                  getLang: () => {
                    const snap = ctx.locale.getSnapshot?.()
                    return (typeof snap === 'string' ? snap : (snap?.active || snap?.lang || snap?.locale)) || 'en'
                  },
                  useIsDark,
                  useTerminalTheme,
                  useWorkspacesList,
                  helpers: { shortPath, normalizePath, addrFromRun, terminalTitle, statusWord, statusDetail, statusDotClass, resolveDefaultCwd, resolveRightTabAddr, HerdrGlyph },
                })
              }
              if (alive) setViews(stageViewsCache)
            }).catch(err => {
              if (alive) setError(err?.message || String(err))
            })
            return () => { alive = false }
          }, [enabled, attempt])
          return { views, error, retry: () => setAttempt(n => n + 1) }
        }

        function TerminalRow({ term, depth = 0, childrenByParent, visited, isActivePanel, activeAddr, liveCount, t }) {
          const [menuOpen, setMenuOpen] = React.useState(false)
          const [contextPoint, setContextPoint] = React.useState(undefined)
          const [expandedChildren, setExpandedChildren] = React.useState(false)
          const word = statusWord(term)
          const detail = statusDetail(term)
          const selected = isActivePanel && activeAddr === term.addr
          const title = terminalTitle(term)
          const rawChildren = depth < MAX_TREE_DEPTH ? (childrenByParent?.get(term.addr) || []) : []
          const children = rawChildren.filter(child => !visited?.has(child.addr))
          const visibleChildren = expandedChildren ? children : children.slice(0, CHILD_COLLAPSE_LIMIT)
          const hiddenCount = Math.max(0, children.length - visibleChildren.length)

          const closeMenu = () => {
            setMenuOpen(false)
            setContextPoint(undefined)
          }

          const copyAttach = () => {
            const cmd = `hc attach ${term.addr}`
            void writeClipboard(cmd).then(
              ok => store.toast(ok === true ? t('copiedAttach', { cmd }) : t('copyFailed'), ok === true ? undefined : 'error'),
              () => store.toast(t('copyFailed'), 'error'),
            )
          }

          const toggleKeep = () => {
            const nextKeep = !term.keep
            void store.rpc('terminal.keep', { terminal: term.addr, keep: nextKeep }).then(
              () => store.toast(nextKeep ? t('keepEnabled') : t('keepDisabled')),
              e => store.toast(e?.message || t('actionFailed'), 'error'),
            )
          }


          const canSplitRow = liveCount > 1 && activeAddr && activeAddr !== term.addr
          const curSid = store.currentSessionId()
          const boundToCur = Boolean(curSid && term.labels?.['dsh.session'] === curSid)
          const menuItems = [
            { id: 'peek', label: t('peek'), icon: h(IconEyeOutlineRegular, { size: 15 }) },
            { id: 'dock', label: t('dockRight'), icon: h(IconPanelLeftOutlineRegular, { size: 15, className: 'hrd-flip-x' }) },
            { id: 'cite', label: t('citeInChat'), icon: LinkIcon ? h(LinkIcon, { size: 15 }) : h(IconCopyOutlineRegular, { size: 15 }) },
            ...(canSplitRow ? [{ id: 'split', label: t('openInSplit'), icon: h(IconCompareSplitOutlineRegular, { size: 15 }) }] : []),
            { type: 'separator', id: 'sep-1' },
            ...(curSid ? [{ id: 'bind', label: boundToCur ? t('unbindSession') : t('bindSession'), icon: h(boundToCur ? IconPinFillRegular : IconPinOutlineRegular, { size: 15 }) }] : []),
            { id: 'keep', label: term.keep ? t('disableKeep') : t('enableKeep'), icon: h(term.keep ? IconPinFillRegular : IconPinOutlineRegular, { size: 15 }) },
            { id: 'attach', label: t('copyAttach'), icon: h(IconCopyOutlineRegular, { size: 15 }) },
            { type: 'separator', id: 'sep-2' },
            { id: 'kill', label: t('endTerminal'), icon: h(IconStopFillRegular, { size: 15 }), danger: true },
          ]

          const onMenuSelect = id => {
            closeMenu()
            if (id === 'peek') store.openPeek(term.addr)
            else if (id === 'dock') store.dockInRightSidebar(term.addr)
            else if (id === 'cite') store.citeTerminal(term.addr)
            else if (id === 'split') store.openInSplit(term.addr)
            else if (id === 'bind') void store.toggleBindSession(term.addr, curSid)
            else if (id === 'keep') toggleKeep()
            else if (id === 'attach') copyAttach()
            else if (id === 'kill') store.openModal({ kind: 'end', term })
          }

          const hasResting = Boolean(term.keep || term.machine)
          const rowCore = h('div', {
            className: `hrd-sb-row${selected ? ' hrd-sb-row-active' : ''}${depth > 0 ? ' hrd-sb-row-child' : ''}${menuOpen ? ' hrd-sb-row-open' : ''}`,
            style: depth > 0 ? { '--hrd-depth': String(depth) } : undefined,
            onContextMenu: e => {
              e.preventDefault()
              setContextPoint({ x: e.clientX, y: e.clientY })
              setMenuOpen(true)
            },
          },
          h('button', {
            type: 'button',
            className: 'hrd-sb-main',
            onClick: () => store.openInStage(term.addr),
          },
          depth > 0
            ? h('span', { className: 'hrd-sb-tree', 'aria-hidden': 'true' }, h(IconTreeCornerRegular, { size: 12 }))
            : null,
          h('span', { className: 'hrd-sb-icon', 'aria-hidden': 'true' },
            word
              ? h('span', { className: statusDotClass(word) })
              : h(HerdrGlyph, { size: 15 })),
          h('span', { className: 'hrd-sb-label', title }, title)),
          hasResting
            ? h('span', { className: 'hrd-sb-resting', 'aria-hidden': 'true' },
              term.machine ? h('span', { className: 'hrd-sb-machine' }, term.machine) : null,
              term.keep ? h(IconPinFillRegular, { size: 12 }) : null)
            : null,
          h('div', { className: 'hrd-sb-actions' },
            h(Tooltip, { label: t('dockRight'), portal: true },
              h('button', {
                type: 'button',
                className: 'hrd-sb-act',
                'aria-label': t('dockRight'),
                onClick: e => { e.stopPropagation(); store.dockInRightSidebar(term.addr) },
              }, h(IconPanelLeftOutlineRegular, { size: 14, className: 'hrd-flip-x' }))),
            h(Menu, {
              open: menuOpen && !contextPoint,
              onClose: closeMenu,
              portal: true,
              align: 'end',
              items: menuItems,
              onSelect: onMenuSelect,
              anchor: h('button', {
                type: 'button',
                className: 'hrd-sb-act',
                'aria-label': t('more'),
                onClick: e => {
                  e.stopPropagation()
                  setContextPoint(undefined)
                  setMenuOpen(v => !v)
                },
              }, MoreIcon ? h(MoreIcon, { size: 14 }) : '⋯'),
            })),
          contextPoint
            ? h(Menu, {
              open: menuOpen,
              contextual: true,
              portal: true,
              anchorPoint: contextPoint,
              items: menuItems,
              onSelect: onMenuSelect,
              onClose: closeMenu,
            })
            : null)

          const hoverCard = HoverCard
            ? h(HoverCard, {
              anchor: rowCore,
              grouped: true,
              disabled: menuOpen,
              content: h('div', { className: 'hrd-hover' },
                h('div', { className: 'hrd-hover-title' }, title),
                h('div', { className: 'hrd-hover-meta' }, [
                  term.addr,
                  word ? (t(`status_${word}`) || word) : '',
                  term.keep ? t('keep') : '',
                ].filter(Boolean).join(' · ')),
                detail ? h('div', { className: 'hrd-hover-detail' }, detail) : null,
                (term.foreground?.cwd || term.cwd) ? h('div', { className: 'hrd-hover-path' }, term.foreground?.cwd || term.cwd) : null),
            })
            : rowCore

          const nextVisited = new Set(visited)
          nextVisited.add(term.addr)

          return h(React.Fragment, null,
            hoverCard,
            ...visibleChildren.map(child => h(TerminalRow, {
              key: child.addr,
              term: child,
              depth: depth + 1,
              childrenByParent,
              visited: nextVisited,
              isActivePanel,
              activeAddr,
              liveCount,
              t,
            })),
            hiddenCount > 0 || (expandedChildren && children.length > CHILD_COLLAPSE_LIMIT)
              ? h('button', {
                type: 'button',
                className: 'hrd-sb-more',
                onClick: () => setExpandedChildren(v => !v),
              }, expandedChildren ? t('lessChildren') : t('moreChildren', { n: hiddenCount }))
              : null)
        }

        const useIsoLayoutEffect = typeof window !== 'undefined' && typeof React.useLayoutEffect === 'function'
          ? React.useLayoutEffect
          : React.useEffect

        const useSnap = selector => {
          const ref = React.useRef({ has: false, value: undefined })
          return React.useSyncExternalStore(store.subscribe, () => {
            const next = selector(store.getSnapshot())
            if (ref.current.has && store.shallowEqual(ref.current.value, next)) return ref.current.value
            ref.current = { has: true, value: next }
            return next
          })
        }

        function WorkspaceExtraRows({ workspaceId, path, wide }) {
          const t = useT()
          const snap = useSnap(s => ({
            liveTerminals: s.liveTerminals,
            terminalsByAddr: s.terminalsByAddr,
            childrenByParent: s.childrenByParent,
            activeAddr: s.activeAddr,
          }))
          const wsList = useWorkspacesList()
          const isActivePanel = usePanelActive()
          const normPath = path ? normalizePath(path) : ''
          useIsoLayoutEffect(() => {
            if (!wide || !normPath) return undefined
            return store.registerWorkspaceSlot(workspaceId, normPath)
          }, [wide, workspaceId, normPath])
          if (!wide || !normPath || snap.liveTerminals.length === 0) return null
          const matched = []
          for (const term of snap.liveTerminals) {
            const parentAddr = resolveParentAddr(term)
            if (parentAddr && snap.terminalsByAddr.has(parentAddr)) continue
            if (wsList.length > 0) {
              const owner = matchWorkspaceForTerminal(term, wsList)
              if (owner && (owner.workspaceId === workspaceId || normalizePath(owner.path) === normPath)) {
                matched.push(term)
              }
            } else if (!term.machine) {
              const candidates = terminalCandidatePaths(term)
              if (candidates.some(c => pathBelongsToRoot(c, normPath))) {
                matched.push(term)
              }
            }
          }
          if (matched.length === 0) return null
          return h('div', { className: 'hrd-ws-rows' },
            ...matched.map(term => h(TerminalRow, {
              key: term.addr,
              term,
              childrenByParent: snap.childrenByParent,
              visited: new Set(),
              isActivePanel,
              activeAddr: snap.activeAddr,
              liveCount: snap.liveTerminals.length,
              t,
            })))
        }

        function SidebarTopSection({ wide }) {
          const t = useT()
          const snap = useSnap(s => ({
            liveTerminals: s.liveTerminals,
            terminalsByAddr: s.terminalsByAddr,
            childrenByParent: s.childrenByParent,
            activeAddr: s.activeAddr,
            mountedWorkspaceKeys: s.mountedWorkspaceKeys,
          }))
          const wsList = useWorkspacesList()
          const isActivePanel = usePanelActive()
          const [collapsed, setCollapsed] = React.useState(false)
          if (!wide) return null
          const blocked = []
          const remote = []
          const localFallback = []
          let hasUnmountedWorkspaceTerm = false
          for (const term of snap.liveTerminals) {
            const w = statusWord(term)
            if (w === 'blocked' || w === 'error') blocked.push(term)
            const parentAddr = resolveParentAddr(term)
            if (parentAddr && snap.terminalsByAddr.has(parentAddr)) continue
            if (term.machine) {
              remote.push(term)
            } else {
              const owner = matchWorkspaceForTerminal(term, wsList)
              if (!owner) {
                localFallback.push(term)
              } else if (!isWorkspaceMounted(owner, snap.mountedWorkspaceKeys)) {
                localFallback.push(term)
                hasUnmountedWorkspaceTerm = true
              }
            }
          }
          const blockedSet = new Set(blocked.map(x => x.addr))
          const remoteRest = remote.filter(term => !blockedSet.has(term.addr))
          const localRest = localFallback.filter(term => !blockedSet.has(term.addr))
          const totalRows = blocked.length + remoteRest.length + localRest.length
          if (totalRows === 0) return null

          const localTitle = hasUnmountedWorkspaceTerm ? t('liveTerminals') : t('sectionOther')
          const groups = []
          if (blocked.length > 0) groups.push({ key: 'att', title: t('sectionAttention'), items: blocked, showChildren: false })
          if (remoteRest.length > 0) groups.push({ key: 'rem', title: t('sectionRemote'), items: remoteRest, showChildren: true })
          if (localRest.length > 0) groups.push({ key: 'oth', title: localTitle, items: localRest, showChildren: true })

          const headerTitle = groups.length === 1 ? groups[0].title : t('stageTitle')
          return h('div', { className: 'hrd-sb-section' },
            h('button', {
              type: 'button',
              className: 'hrd-sb-sec-hdr',
              'aria-expanded': !collapsed,
              onClick: () => setCollapsed(v => !v),
            },
            h(collapsed ? IconChevronRightOutlineRegular : IconChevronDownOutlineRegular, { size: 12 }),
            h('span', { className: 'hrd-sb-sec-title', title: headerTitle }, headerTitle),
            h('span', { className: 'hrd-sb-sec-count' }, String(totalRows))),
            !collapsed
              ? h('div', { className: 'hrd-sb-sec-body' },
                ...groups.map(group => h(React.Fragment, { key: group.key },
                  groups.length > 1
                    ? h('div', { className: 'hrd-sb-subhdr' },
                      h('span', { className: 'hrd-sb-subhdr-title', title: group.title }, group.title),
                      h('span', { className: 'hrd-sb-sec-count' }, String(group.items.length)))
                    : null,
                  ...group.items.map(term => h(TerminalRow, {
                    key: `${group.key}:${term.addr}`,
                    term,
                    childrenByParent: group.showChildren ? snap.childrenByParent : null,
                    visited: new Set(),
                    isActivePanel,
                    activeAddr: snap.activeAddr,
                    liveCount: snap.liveTerminals.length,
                    t,
                  })))))
              : null)
        }

        function PanelTrailingBadge({ wide } = {}) {
          const t = useT()
          const { blocked, liveCount } = useSnap(s => {
            let b = 0
            for (const item of s.liveTerminals) {
              const w = statusWord(item)
              if (w === 'blocked' || w === 'error') b += 1
            }
            return { blocked: b, liveCount: s.liveTerminals.length }
          })
          if (wide === false) return null
          if (blocked === 0 && liveCount === 0) return null
          const isWarn = blocked > 0
          const count = isWarn ? blocked : liveCount
          const tip = isWarn ? t('badgeAttention', { n: blocked }) : t('badgeActive', { n: liveCount })
          const badge = h('span', {
            className: `hrd-badge${isWarn ? ' hrd-badge-warn' : ''}`,
          }, String(count))
          return Tooltip ? h(Tooltip, { label: tip, side: 'right', portal: true }, badge) : badge
        }

        function QuickTerminalAction({ wide, children }) {
          const t = useT()
          const [open, setOpen] = React.useState(false)
          const snap = useSnap(s => ({
            isReady: s.isReady,
            bridgeStatus: s.bridgeStatus,
            coreStatus: s.coreStatus,
            templates: s.templates,
          }))
          if (!wide) return children

          const canLaunch = snap.isReady || (snap.bridgeStatus === 'idle' && snap.coreStatus === 'ready')

          const launch = tpl => {
            setOpen(false)
            if (!canLaunch) {
              store.openInStage(null)
              return
            }
            const defaultCwd = resolveDefaultCwd()
            const params = {
              ...(tpl ? { argv: [tpl.name] } : {}),
              ...(defaultCwd ? { cwd: defaultCwd } : {}),
            }
            store.rpc('terminal.run', params).then(res => {
              const addr = addrFromRun(res)
              store.openInStage(addr || null)
            }, e => store.toast(e?.message || t('actionFailed'), 'error'))
          }

          const startCoreFromMenu = () => {
            setOpen(false)
            store.openInStage(null)
            void store.rpc('core.start', {}).then(
              () => store.toast(t('coreStarted')),
              e => store.toast(e?.message || t('coreStartFailed'), 'error'),
            )
          }

          const quickItems = []
          if (!canLaunch) {
            quickItems.push({
              id: 'core',
              label: snap.bridgeStatus === 'open' || snap.bridgeStatus === 'idle' ? t('startCore') : t('bridgeReconnecting'),
              icon: h(IconWarningTriangleOutlineRegular, { size: 15 }),
            })
          } else {
            quickItems.push({
              id: 'shell',
              label: t('quickShell'),
              icon: h(IconPlusOutlineRegular, { size: 15 }),
            })
            if (snap.templates.length > 0) {
              quickItems.push({ type: 'separator', id: 'sep-tpl' })
              for (const tpl of snap.templates.slice(0, 6)) {
                quickItems.push({
                  id: `tpl:${tpl.name}`,
                  label: tpl.description
                    ? h('span', { className: 'hrd-mi-row' }, h('span', { className: 'hrd-mi-main', title: tpl.name }, tpl.name), h('span', { className: 'hrd-mi-sub', title: tpl.description }, tpl.description))
                    : tpl.name,
                })
              }
            }
          }
          quickItems.push({ type: 'separator', id: 'sep-more' })
          quickItems.push({
            id: 'custom',
            label: t('customTerminal'),
            icon: h(HerdrGlyph, { size: 15 }),
          })
          quickItems.push({
            id: 'machines',
            label: t('manageMachines'),
            icon: h(IconRemoteConnectionOutlineRegular, { size: 15 }),
          })

          const onQuickSelect = id => {
            setOpen(false)
            if (id === 'core') {
              if (snap.bridgeStatus === 'open' || snap.bridgeStatus === 'idle') startCoreFromMenu()
              else store.openInStage(null)
            } else if (id === 'shell') {
              launch(null)
            } else if (id.startsWith('tpl:')) {
              const name = id.slice(4)
              const tpl = snap.templates.find(x => x.name === name)
              if (tpl) launch(tpl)
            } else if (id === 'custom') {
              store.openModal({ kind: 'new', defaultCwd: resolveDefaultCwd() })
            } else if (id === 'machines') {
              store.openModal({ kind: 'machines' })
            }
          }

          return h(React.Fragment, null,
            children,
            h(Menu, {
              className: 'hrd-quick-menu',
              open,
              onClose: () => setOpen(false),
              portal: true,
              align: 'end',
              autoFocus: true,
              items: quickItems,
              onSelect: onQuickSelect,
              anchor: h(Tooltip, { label: t('newTerminal'), side: 'bottom', delayMs: 500, disabled: open, portal: true },
                h('button', {
                  type: 'button',
                  className: 'hrd-quick-btn',
                  'aria-label': t('newTerminal'),
                  onClick: () => setOpen(v => {
                    if (!v) store.ensureConnected()
                    return !v
                  }),
                }, h(HerdrGlyph, { size: 16 }))),
            }))
        }

        function StageContent({ view, ...props }) {
          const t = useT()
          const { views, error, retry } = useStageViews()
          if (error) {
            return h('div', { className: 'hrd-loading hrd-loading-err', role: 'alert' },
              h('span', null, `${t('chunkLoadFailed')}: ${error}`),
              h('button', { type: 'button', className: 'hrd-retry-btn', onClick: retry }, t('retry')))
          }
          if (!views) return h('div', { className: 'hrd-loading' }, t('loadingTerminal'))
          return h(views[view], props)
        }

        function MainStageMount() {
          React.useEffect(() => store.retainConnection(), [])
          return h(StageContent, { view: 'HerdrStagePage' })
        }

        function RightTabTitle(props) {
          const t = useT()
          const tab = props?.useTabInfo ? props.useTabInfo()?.tab : props?.tab
          const { addr, word, title } = useSnap(s => {
            const a = resolveRightTabAddr(tab, s)
            const term = a ? s.terminalsByAddr.get(a) : null
            return { addr: a, word: statusWord(term), title: term ? terminalTitle(term) : '' }
          })
          const label = title || addr || t('stageTitle')
          return h(React.Fragment, null,
            word ? h('span', { className: statusDotClass(word) }) : h(HerdrGlyph, { size: 14 }),
            h('span', { className: 'hrd-rt-title-text', title: label }, label))
        }

        function RightTabMount(props) {
          React.useEffect(() => store.retainConnection(), [])
          const tab = props?.useTabInfo ? props.useTabInfo()?.tab : props?.tab
          return h(StageContent, { view: 'HerdrRightTabPanel', tab })
        }

        function OverlayHost() {
          const t = useT()
          const snap = useSnap(s => ({
            peekAddr: s.peekAddr,
            modal: s.modal,
            toast: s.toast,
            unseenAttention: s.unseenAttention,
          }))
          const isActivePanel = usePanelActive()
          const needsStageViews = Boolean(snap.peekAddr || snap.modal)
          React.useEffect(() => (needsStageViews ? store.retainConnection() : undefined), [needsStageViews])
          const { views, error, retry } = useStageViews(needsStageViews)
          const rawAlertItem = !isActivePanel && !snap.peekAddr ? snap.unseenAttention[0] ?? null : null
          const handledByNoticeDock = typeof window !== 'undefined'
            && window[Symbol.for('dsh-plugins.notice-dock.v1')]?.handlesHerdr === true
          const alertItem = rawAlertItem && handledByNoticeDock && (rawAlertItem.word === 'blocked' || rawAlertItem.word === 'error')
            ? null
            : rawAlertItem
          const extraAlertCount = Math.max(0, snap.unseenAttention.length - 1)
          const hasAlert = Boolean(alertItem)
          const [alertRight, setAlertRight] = React.useState(16)
          React.useEffect(() => {
            if (!hasAlert || typeof window === 'undefined') return undefined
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
          }, [hasAlert])

          const closeOverlay = () => {
            if (snap.peekAddr) store.openPeek(null)
            if (snap.modal) store.openModal(null)
          }

          const pillNode = alertItem
            ? h('div', {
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
            : null

          const peekNode = snap.peekAddr && views
            ? h(views.HerdrPeekModal, { terminalAddr: snap.peekAddr, onClose: () => store.openPeek(null) })
            : null

          const modalNode = needsStageViews && error
            ? h(primitives.Modal, {
              open: true, title: t('chunkLoadFailed'), closeLabel: t('close'), onClose: closeOverlay,
              footer: h(primitives.Button, { variant: 'outline', onClick: retry }, t('retry')),
            }, error)
            : snap.modal && views
              ? h(views.HerdrManageModal, { modal: snap.modal, onClose: () => store.openModal(null) })
              : null

          const toastNode = snap.toast && Toast
            ? h(Toast, {
              key: `hrd-toast-${snap.toast.id}`,
              text: snap.toast.text,
              tone: snap.toast.tone === 'error' ? undefined : 'success',
              icon: snap.toast.tone === 'error' ? h(IconWarningTriangleOutlineRegular, { size: 16 }) : undefined,
              onDone: () => store.toast(null),
            })
            : null

          if (!pillNode && !peekNode && !modalNode && !toastNode) return null
          return h(React.Fragment, null, pillNode, peekNode, modalNode, toastNode)
        }

        function SentTerminalReference({ node, raw, interactive }) {
          const addr = node?.data?.addr || ''
          const liveTitle = useSnap(s => {
            const term = addr ? s.terminalsByAddr.get(addr) : null
            return term ? terminalTitle(term) : ''
          })
          const label = node?.data?.label || liveTitle || addr
          const onActivate = interactive === false || !addr ? undefined : () => store.openPeek(addr)
          if (ReferenceChip) {
            return h(ReferenceChip, { label: `@${label}`, title: raw || addr, onActivate })
          }
          return h('button', {
            type: 'button',
            className: 'hrd-ref-chip',
            title: raw || addr,
            disabled: !onActivate,
            onClick: onActivate,
          }, `@${label}`)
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
          const live = useSnap(s => s.terminalsByAddr.get(addr))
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
          const summary = [action && t(`tv_${action}`), result, name, machine === '' ? t('tvLocal') : machine, shortPath(cwd)]
            .filter(Boolean).join(' · ')
          const expandable = st !== 'preparing' && Boolean(rawText || Object.keys(args).length)
          const open = disc.expanded && expandable
          const bodyNode = open
            ? h(StageContent, { view: 'ToolDetails', summary, addr, args, payload, rawText })
            : null

          if (!DisclosureRow) {
            return h('div', { className: 'hrd-tv', 'data-state': st },
              h('span', null, `${t('tvTitle')}${summary ? ` · ${summary}` : ''}`),
              bodyNode)
          }
          const sumEl = TextShimmer ? h(TextShimmer, null, summary) : summary
          return h('div', { className: 'hrd-tv', 'data-state': st },
            h(DisclosureRow, {
              icon: h(HerdrGlyph, { size: 16 }),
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

        function SessionPanelActions({ sessionId }) {
          const { count, warn } = useSnap(s => {
            if (s.coreStatus !== 'ready') return { count: 0, warn: false }
            let c = 0
            let w = false
            for (const term of s.liveTerminals) {
              if (term.labels?.['dsh.session'] !== sessionId) continue
              c += 1
              const word = statusWord(term)
              if (word === 'blocked' || word === 'error') w = true
            }
            return { count: c, warn: w }
          })
          if (count === 0) return null
          return h('span', { className: `hrd-sp-progress${warn ? ' hrd-sp-progress-warn' : ''}` }, String(count))
        }

        function SessionPanelSection({ sessionId, useProjection, inputActions }) {
          const t = useT()
          const snap = useSnap(s => ({
            liveTerminals: s.liveTerminals,
            isReady: s.isReady,
            bridgeStatus: s.bridgeStatus,
            coreStatus: s.coreStatus,
          }))
          const useReadProjection = typeof useProjection === 'function' ? useProjection : () => ''
          const cwd = useReadProjection('workingDirectory')
          React.useEffect(() => {
            if (!sessionId || !inputActions) return undefined
            return store.registerInputActions(sessionId, inputActions)
          }, [sessionId, inputActions])
          React.useEffect(() => {
            store.probeIfIdle()
          }, [sessionId])

          if (snap.coreStatus !== 'ready') return null

          const bound = []
          const nearby = []
          const normCwd = normalizePath(cwd || '')
          for (const term of snap.liveTerminals) {
            if (sessionId && term.labels?.['dsh.session'] === sessionId) {
              bound.push(term)
            } else if (normCwd && !term.machine && terminalCandidatePaths(term).some(c => pathBelongsToRoot(c, normCwd))) {
              nearby.push(term)
            }
          }

          const canLaunch = snap.isReady || snap.bridgeStatus === 'idle' || snap.bridgeStatus === 'connecting'

          const startBound = () => {
            if (!canLaunch) { store.openInStage(null); return }
            const params = {
              ...(normCwd ? { cwd: normCwd } : {}),
              ...(sessionId ? { labels: { 'dsh.session': sessionId } } : {}),
            }
            store.rpc('terminal.run', params).then(res => {
              const addr = addrFromRun(res)
              if (addr) store.dockInRightSidebar(addr)
            }, e => store.toast(e?.message || t('actionFailed'), 'error'))
          }

          const renderItem = (term, isBound) => {
            const word = statusWord(term)
            return h('div', { key: term.addr, 'data-session-panel-row': '', 'data-hrd-row': 'item' },
              h('button', {
                type: 'button',
                'data-row-part': 'body',
                onClick: () => store.dockInRightSidebar(term.addr),
              },
              h('span', { 'data-row-part': 'icon', 'aria-hidden': true },
                word ? h('span', { className: statusDotClass(word) }) : h(HerdrGlyph, { size: 14 })),
              term.machine
                ? h('span', { 'data-row-part': 'lines' },
                  h('span', { 'data-row-part': 'content' }, terminalTitle(term)),
                  h('span', { 'data-row-part': 'detail' }, term.machine))
                : h('span', { 'data-row-part': 'content' }, terminalTitle(term))),
              h('span', { 'data-row-part': 'trailing', className: 'hrd-sp-acts' },
                h(Tooltip, { label: t('citeInChat'), portal: true },
                  h('button', {
                    type: 'button',
                    className: 'hrd-sb-act',
                    'aria-label': t('citeInChat'),
                    onClick: e => { e.stopPropagation(); store.citeTerminal(term.addr) },
                  }, LinkIcon ? h(LinkIcon, { size: 13 }) : (SendIcon ? h(SendIcon, { size: 13 }) : '@'))),
                h(Tooltip, { label: t('peek'), portal: true },
                  h('button', {
                    type: 'button',
                    className: 'hrd-sb-act',
                    'aria-label': t('peek'),
                    onClick: e => { e.stopPropagation(); store.openPeek(term.addr) },
                  }, h(IconEyeOutlineRegular, { size: 13 }))),
                sessionId
                  ? h(Tooltip, { label: isBound ? t('unbindSession') : t('bindSession'), portal: true },
                    h('button', {
                      type: 'button',
                      className: 'hrd-sb-act',
                      'aria-label': isBound ? t('unbindSession') : t('bindSession'),
                      onClick: e => { e.stopPropagation(); void store.toggleBindSession(term.addr, sessionId) },
                    }, h(isBound ? IconPinFillRegular : IconPinOutlineRegular, { size: 13 })))
                  : null))
          }

          return h('div', { className: 'hrd-sp' },
            bound.length > 0
              ? h('div', { className: 'hrd-sp-group' },
                nearby.length > 0 ? h('div', { className: 'hrd-sp-sub' }, t('sectionBound')) : null,
                ...bound.map(term => renderItem(term, true)))
              : null,
            nearby.length > 0
              ? h('div', { className: 'hrd-sp-group' },
                h('div', { className: 'hrd-sp-sub' }, t('sectionNearby')),
                ...nearby.map(term => renderItem(term, false)))
              : null,
            bound.length === 0 && nearby.length === 0
              ? h('div', { className: 'hrd-sp-empty' }, t('sessionPanelEmpty'))
              : null,
            h('div', {
              'data-session-panel-row': '',
              'data-hrd-row': 'action',
              className: canLaunch ? 'hrd-sp-act-row' : 'hrd-sp-act-row hrd-sp-act-offline',
            },
            h('button', {
              type: 'button',
              'data-row-part': 'body',
              onClick: startBound,
            },
            h('span', { 'data-row-part': 'icon', 'aria-hidden': true },
              canLaunch ? h(IconPlusOutlineRegular, { size: 14 }) : h(IconWarningTriangleOutlineRegular, { size: 14 })),
            h('span', { 'data-row-part': 'content' },
              canLaunch ? t('newBoundShell') : t('sessionPanelOfflineOpen')))))
        }

        const regSlot = (name, opts, comp) => ctx.slots.inject(name, () => ctx.slots.register({ name, ...opts }, comp))

        ctx.effect(() => regSlot('sidebar.panellist', {
          id: PANEL_ID,
          order: 24,
          locale: NS,
          label: () => ctx.locale.bind(NS)('panel'),
        }, HerdrGlyph), 'herdr: sidebar panel')

        ctx.effect(() => regSlot('sidebar.panellist.trailing', {
          id: PANEL_ID,
          locale: NS,
        }, PanelTrailingBadge), 'herdr: sidebar panel trailing')

        ctx.effect(() => regSlot('sidebar.session.action', {
          id: 'herdr-quick-terminal',
          order: 20,
          locale: NS,
        }, QuickTerminalAction), 'herdr: quick terminal button')

        ctx.effect(() => regSlot('sidebar.sections', {
          id: 'herdr-attention-remote',
          order: 10,
          locale: NS,
        }, SidebarTopSection), 'herdr: sidebar section')

        ctx.effect(() => regSlot('sidebar.workspace.extra.rows', {
          id: 'herdr-workspace-terminals',
          order: 10,
          locale: NS,
        }, WorkspaceExtraRows), 'herdr: workspace rows')

        ctx.effect(() => regSlot('main', {
          key: PANEL_ID,
          locale: NS,
        }, MainStageMount), 'herdr: main stage')

        ctx.effect(() => regSlot('shell.overlay', {
          id: 'herdr-overlay',
          order: 42,
          locale: NS,
        }, OverlayHost), 'herdr: overlay')

        ctx.effect(() => regSlot('tool.call.toolview', {
          key: 'herdr',
          priority: -10,
          locale: NS,
        }, HerdrToolRow), 'herdr: toolview')

        ctx.effect(() => regSlot('conversation.session.panel.section', {
          id: PANEL_ID,
          order: 155,
          locale: NS,
          label: () => ctx.locale.bind(NS)('stageTitle'),
        }, SessionPanelSection), 'herdr: session panel')

        ctx.effect(() => regSlot('conversation.session.panel.section.actions', {
          key: PANEL_ID,
          locale: NS,
        }, SessionPanelActions), 'herdr: session panel actions')

        const trigSvc = ctx.get?.('inputTriggers') ?? ctx.inputTriggers
        if (trigSvc && typeof trigSvc.registerSource === 'function') {
          ctx.effect(() => trigSvc.registerSource({
            trigger: '@',
            name: HERDR_REF_SOURCE,
            order: 45,
            showGroupTitle: true,
            candidates: async (_session, req) => {
              const q = String(req?.query ?? '').trim().toLowerCase()
              const snap = store.getSnapshot()
              const pool = [...snap.liveTerminals, ...snap.finishedTerminals.slice(0, 5)]
              const tr = ctx.locale.bind(NS)
              return pool
                .filter(term => {
                  if (!q) return true
                  const hay = [
                    term.addr, term.name, term.title, term.machine,
                    term.foreground?.name, term.foreground?.cwd, term.cwd,
                  ].filter(Boolean).join(' ').toLowerCase()
                  return hay.includes(q)
                })
                .slice(0, 12)
                .map(term => {
                  const w = statusWord(term)
                  const desc = [
                    term.machine,
                    w ? (tr(`status_${w}`) || w) : '',
                    shortPath(term.foreground?.cwd || term.cwd || ''),
                  ].filter(Boolean).join(' · ')
                  return {
                    name: term.addr,
                    label: terminalTitle(term),
                    description: desc || term.addr,
                    icon: 'session',
                  }
                })
            },
            onPick: pick => {
              const addr = pick?.candidate?.name
              if (!addr) return undefined
              const snap = store.getSnapshot()
              const label = pick.candidate.label || addr
              return {
                insert: {
                  source: HERDR_REF_SOURCE,
                  ref: addr,
                  label: `@${label}`,
                  clipboardText: formatTerminalMention(addr, snap),
                },
              }
            },
            codec: {
              clipboardText: ref => formatTerminalMention(ref, store.getSnapshot()),
              serialize: ref => Promise.resolve(formatTerminalMention(ref, store.getSnapshot())),
            },
          }), 'herdr: @ terminal trigger')
        }

        const convSvc = ctx.get?.('uiConversation') ?? ctx.uiConversation
        if (convSvc?.userText && typeof convSvc.userText.register === 'function') {
          ctx.effect(() => convSvc.userText.register(herdrSentRule), 'herdr: userText rule')
          ctx.effect(() => regSlot('conversation.user.text.node', {
            key: 'herdr-terminal',
            priority: 100,
          }, SentTerminalReference), 'herdr: user text chip')
        }

        if (typeof window !== 'undefined' && window.location?.search) {
          try {
            const sp = new URLSearchParams(window.location.search)
            const peekParam = sp.get('peek') || ''
            const termParam = sp.get('terminal') || ''
            if (sp.get('panel') === PANEL_ID && (peekParam || termParam)) {
              store.ensureConnected()
              const target = peekParam || termParam
              const mode = peekParam ? 'peek' : 'stage'
              const cleanUrl = () => {
                try {
                  const u = new URL(window.location.href)
                  u.searchParams.delete('peek')
                  u.searchParams.delete('terminal')
                  window.history?.replaceState?.(null, '', u.toString())
                } catch {}
              }
              let handled = false
              let unsub = null
              const tryOpen = () => {
                if (handled) return true
                const s = store.getSnapshot()
                if (!s.isReady) return false
                handled = true
                unsub?.()
                unsub = null
                cleanUrl()
                if (mode === 'peek') store.openPeek(target)
                else store.openInStage(target)
                return true
              }
              if (!tryOpen()) {
                unsub = store.subscribe(() => { tryOpen() })
                ctx.effect(() => () => { handled = true; unsub?.(); unsub = null }, 'herdr: deep-link wait')
              }
            }
          } catch {}
        }

        const rightTabsSvc = ctx.get?.('sidebarRightTabs') ?? ctx.sidebarRightTabs
        if (rightTabsSvc && typeof rightTabsSvc.register === 'function') {
          ctx.effect(() => rightTabsSvc.register({
            id: RIGHT_TAB_KIND,
            kind: RIGHT_TAB_KIND,
            multiple: true,
            keepMounted: true,
            icon: HerdrGlyph,
            title: () => ctx.locale.bind(NS)('stageTitle'),
          }), 'herdr: right tab type')
          ctx.effect(() => regSlot('sidebar.right.pane.tab', {
            key: RIGHT_TAB_KIND,
            locale: NS,
          }, RightTabMount), 'herdr: right tab body')
          ctx.effect(() => regSlot('sidebar.right.pane.tab.title', {
            key: RIGHT_TAB_KIND,
            locale: NS,
          }, RightTabTitle), 'herdr: right tab title')
        }

        const cmdSvc = ctx.get?.('commandUi') ?? ctx.commandUi
        if (cmdSvc && typeof cmdSvc.register === 'function') {
          ctx.effect(() => cmdSvc.register({
            name: 'herdr',
            label: () => ctx.locale.bind(NS)('cmdOpen'),
            description: () => ctx.locale.bind(NS)('stageTitle'),
            icon: HerdrGlyph,
            available: () => true,
            ui: { kind: 'action', run: () => store.openInStage(null) },
          }), 'herdr: /herdr')
          ctx.effect(() => cmdSvc.register({
            name: 'herdr-new',
            label: () => ctx.locale.bind(NS)('cmdNew'),
            description: () => ctx.locale.bind(NS)('newTerminal'),
            icon: HerdrGlyph,
            available: () => true,
            ui: { kind: 'action', run: () => store.openModal({ kind: 'new', defaultCwd: resolveDefaultCwd() }) },
          }), 'herdr: /herdr-new')
          ctx.effect(() => cmdSvc.register({
            name: 'herdr-machines',
            label: () => ctx.locale.bind(NS)('cmdMachines'),
            description: () => ctx.locale.bind(NS)('manageMachines'),
            icon: HerdrGlyph,
            available: () => true,
            ui: { kind: 'action', run: () => store.openModal({ kind: 'machines' }) },
          }), 'herdr: /herdr-machines')
        }

        ctx.inject?.(['chatToolHighlights'], scope => {
          const reg = scope.chatToolHighlights
          if (typeof reg?.register !== 'function') return
          let off = null
          let alive = true
          const attach = mod => { if (alive && !off && typeof mod?.registerHighlights === 'function') off = mod.registerHighlights(reg, store) }
          if (typeof require.syncChunk === 'function') { try { attach(require.syncChunk('./client.stage.js')) } catch {} }
          if (!off) void loadStageModule().then(attach, () => {})
          scope.effect(() => () => { alive = false; off?.(); off = null })
        })
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': {
        text: () => `.hrd-dot{display:inline-block;width:7px;height:7px;border-radius:999px;corner-shape:round;flex:none}.hrd-dot-working{background:var(--dsw-alias-state-business-primary);animation:hrd-pulse 1.6s ease-in-out infinite}.hrd-dot-warn{background:var(--dsw-alias-state-warn-primary)}.hrd-dot-done{background:var(--dsw-alias-state-success-primary)}.hrd-dot-idle{background:var(--dsw-alias-state-idle-primary)}.hrd-dot-muted{background:var(--dsw-alias-label-dimmed)}.hrd-flip-x{transform:scaleX(-1)}@keyframes hrd-pulse{0%,100%{opacity:1}50%{opacity:.4}}.hrd-badge,.hrd-quick-btn,.hrd-sb-tree,.hrd-sb-icon,.hrd-sb-act,.hrd-alert-dismiss{display:inline-flex;align-items:center;justify-content:center}.hrd-badge{min-width:16px;height:16px;padding:0 5px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:11px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums}.hrd-badge-warn{background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-state-warn-label)}.hrd-quick-menu,.hrd-sb-sec-count,.hrd-sb-tree,.hrd-sb-icon,.hrd-sb-resting,.hrd-sb-actions,.hrd-mi-sub,.hrd-alert-more,.hrd-alert-cta,.hrd-alert-dismiss,.hrd-sp-acts{flex:none}.hrd-quick-btn{width:38px;height:38px;padding:0;box-sizing:border-box;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-button-elevated-fill);color:var(--dsw-alias-label-primary);cursor:pointer;flex:none;transition:background-color var(--ds-transition-duration,150ms) var(--ds-ease-in-out,ease)}[data-platform='darwin']:not([data-fullscreen]) .hrd-quick-btn{background:var(--dsw-specific-sidebar-glass-fill)}[data-sidebar-scrollport]:has(.hrd-sb-section){grid-template-rows:8px max-content max-content max-content}.hrd-sb-section,.hrd-sb-sec-body,.hrd-ws-rows,.hrd-hover,.hrd-sp,.hrd-sp-group{display:flex;flex-direction:column}.hrd-sb-section,.hrd-tv,.hrd-sp,.hrd-sp-group{min-width:0}.hrd-sb-section{grid-column:2;grid-row:3;gap:2px;margin:0 0 8px}.hrd-sb-sec-hdr{display:flex;align-items:center;gap:6px;width:100%;height:28px;padding:0 8px;padding-inline-start:calc(var(--dsh-sidebar-row-padding,12px) - var(--dsh-sidebar-paint-inset,3px));box-sizing:border-box;border:0;border-inline:var(--dsh-sidebar-paint-inset,3px) solid transparent;border-radius:var(--dsw-radius-md);background:0 0;background-clip:padding-box;color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxs-12);font-weight:500;cursor:pointer;text-align:left;user-select:none}.hrd-quick-btn:focus-visible,.hrd-sb-sec-hdr:focus-visible,.hrd-sb-main:focus-visible,.hrd-sb-act:focus-visible,.hrd-sb-more:focus-visible,.hrd-retry-btn:focus-visible,.hrd-alert-pill:focus-visible,.hrd-alert-dismiss:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:1px}.hrd-quick-btn:focus-visible{outline-offset:-2px}.hrd-sb-sec-hdr:focus-visible,.hrd-sb-main:focus-visible,.hrd-sb-more:focus-visible{outline-offset:-1px}.hrd-sb-sec-title,.hrd-sb-subhdr-title,.hrd-sb-label,.hrd-sb-machine,.hrd-mi-main,.hrd-mi-sub,.hrd-rt-title-text,.hrd-alert-text,.hrd-sp-progress{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hrd-sb-sec-title,.hrd-sb-subhdr-title,.hrd-sb-label,.hrd-mi-main,.hrd-rt-title-text,.hrd-sp-progress{min-width:0}.hrd-sb-sec-title,.hrd-sb-label{flex:1 1 auto}.hrd-sb-sec-count,.hrd-alert-more,.hrd-sp-progress{font-variant-numeric:tabular-nums}.hrd-sb-sec-count,.hrd-sb-subhdr,.hrd-mi-sub,.hrd-alert-more{font:var(--dsw-font-xxxs-11);color:var(--dsw-alias-label-tertiary)}.hrd-sb-subhdr{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:4px var(--dsh-sidebar-row-padding,12px) 2px;font-weight:500}.hrd-sb-sec-body,.hrd-ws-rows{gap:1px}.hrd-sb-row{display:flex;align-items:center;gap:var(--dsh-sidebar-label-gap,6px);height:32px;padding:0 8px;padding-inline-start:calc(var(--dsh-sidebar-row-padding,12px) - var(--dsh-sidebar-paint-inset,3px) + var(--dsh-workspace-indent,0px) + calc(var(--hrd-depth,0) * 14px));border-inline:var(--dsh-sidebar-paint-inset,3px) solid transparent;border-radius:var(--dsw-radius-md);background-clip:padding-box;color:var(--dsw-alias-label-primary);box-sizing:border-box;user-select:none}.hrd-sb-row-active{background-color:var(--dsw-specific-sidebar-nav-item-active)}.hrd-sb-main{display:flex;align-items:center;gap:var(--dsh-sidebar-label-gap,6px);flex:1 1 auto;min-width:0;height:32px;padding:0;border:0;background:0 0;color:inherit;font-size:14px;line-height:20px;font-weight:400;text-align:left;cursor:pointer}.hrd-sb-tree{width:12px;color:var(--dsw-alias-label-dimmed)}.hrd-sb-icon{width:16px;height:20px;color:var(--dsw-alias-label-tertiary)}.hrd-sb-resting{display:inline-flex;align-items:center;gap:4px;color:var(--dsw-alias-label-tertiary)}.hrd-sb-machine{font:var(--dsw-font-xxxs-11);color:var(--dsw-alias-label-dimmed);max-width:64px}.hrd-sb-actions,.hrd-sp-acts{display:inline-flex;align-items:center;gap:2px;flex:none}.hrd-sb-act{width:22px;height:22px;padding:0;border:0;border-radius:var(--dsw-radius-xs);background:0 0;color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxs-12);cursor:pointer}.hrd-sb-more{display:block;width:100%;padding:3px 12px 3px calc(var(--dsh-sidebar-row-padding,12px) + var(--dsh-workspace-indent,0px) + 22px);box-sizing:border-box;border:0;background:0 0;color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxxs-11);text-align:left;cursor:pointer}.hrd-mi-row{display:inline-flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-width:0}.hrd-mi-sub{margin-left:auto;max-width:140px}.hrd-hover{gap:2px;max-width:260px}.hrd-hover-title{font:var(--dsw-font-xs-13);font-weight:500;color:var(--dsw-alias-hovercard-label-primary)}.hrd-hover-meta{font:var(--dsw-font-xxs-12);color:var(--dsw-alias-hovercard-label-secondary)}.hrd-hover-detail{font:var(--dsw-font-xxs-12);color:var(--dsw-alias-hovercard-label-primary);word-break:break-word}.hrd-hover-path{font:var(--dsw-font-xxxs-11);color:var(--dsw-alias-hovercard-label-tertiary);word-break:break-all}.hrd-loading{display:flex;align-items:center;justify-content:center;gap:10px;height:100%;padding:16px;box-sizing:border-box;font:var(--dsw-font-xs-13);color:var(--dsw-alias-label-tertiary)}.hrd-loading-err{flex-direction:column;color:var(--dsw-alias-state-error-primary)}.hrd-retry-btn{padding:4px 10px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxs-12);cursor:pointer}.hrd-alert-wrap{position:fixed;right:16px;bottom:calc(20px + env(safe-area-inset-bottom,0px));z-index:75;display:inline-flex;align-items:center;gap:2px;padding:4px 6px 4px 10px;box-sizing:border-box;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-2);--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-prominent);pointer-events:auto;max-width:calc(100vw - 32px)}@media (max-width:768px){.hrd-alert-wrap{top:calc(52px + var(--dsh-frame-top-clearance,0px) + env(safe-area-inset-top,0px));bottom:auto}}.hrd-alert-pill{display:inline-flex;align-items:center;gap:8px;border:0;background:0 0;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);cursor:pointer;padding:2px 4px;min-width:0}.hrd-alert-warn .hrd-alert-cta{color:var(--dsw-alias-state-warn-label)}.hrd-alert-text{max-width:220px}.hrd-alert-cta{font:var(--dsw-font-xxs-12);font-weight:500;color:var(--dsw-alias-state-business-primary)}.hrd-alert-dismiss{width:24px;height:24px;padding:0;border:0;border-radius:999px;corner-shape:round;background:0 0;color:var(--dsw-alias-label-tertiary);cursor:pointer}.hrd-ref-chip{display:inline-flex;align-items:center;gap:4px;padding:0 6px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:var(--dsw-font-xxs-12);cursor:pointer}.hrd-tv-sep{display:inline-block;width:1px;height:10px;margin:0 6px;background:var(--dsw-alias-border-l2);vertical-align:middle}.hrd-tv-sum,.hrd-sp-progress,.hrd-sp-sub,.hrd-sp-empty{font:var(--dsw-font-xxs-12);color:var(--dsw-alias-label-tertiary)}.hrd-tv-sum.is-err{color:var(--dsw-alias-state-error-primary)}.hrd-sp-progress-warn{color:var(--dsw-alias-state-warn-primary)}.hrd-sp-group+.hrd-sp-group{margin-top:4px;padding-top:4px;border-top:.5px solid var(--dsw-alias-border-l1)}.hrd-sp-sub{padding:2px 6px}.hrd-sp-empty{padding:6px}.hrd-sp-act-row{color:var(--dsw-alias-label-secondary)}.hrd-sp-act-row [data-row-part=icon]{color:var(--dsw-alias-label-tertiary)}.hrd-sp-act-offline [data-row-part=icon]{color:var(--dsw-alias-state-warn-primary)}.hrd-sp [data-session-panel-row] [data-row-part=body]:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-1px;border-radius:var(--dsw-radius-sm)}@media (hover:hover){.hrd-sb-actions,.hrd-sp-acts{display:none}.hrd-sb-row:hover .hrd-sb-actions,.hrd-sb-row:focus-within .hrd-sb-actions,.hrd-sb-row-open .hrd-sb-actions,[data-hrd-row=item]:hover .hrd-sp-acts,[data-hrd-row=item]:focus-within .hrd-sp-acts{display:inline-flex}.hrd-sb-row:hover .hrd-sb-resting,.hrd-sb-row:focus-within .hrd-sb-resting,.hrd-sb-row-open .hrd-sb-resting{display:none}.hrd-quick-btn:hover{background:var(--dsw-alias-button-floating-hover)}[data-platform='darwin']:not([data-fullscreen]) .hrd-quick-btn:hover{background:var(--dsw-specific-sidebar-glass-hover)}.hrd-sb-row:hover,.hrd-sb-sec-hdr:hover,.hrd-sb-act:hover,.hrd-alert-dismiss:hover{background-color:var(--dsw-alias-interactive-bg-hover)}.hrd-sb-act:hover,.hrd-alert-dismiss:hover,.hrd-sp-act-row:hover{color:var(--dsw-alias-label-primary)}.hrd-sp-act-row:hover [data-row-part=icon]{color:var(--dsw-alias-label-secondary)}.hrd-sp-act-offline:hover [data-row-part=icon]{color:var(--dsw-alias-state-warn-primary)}}@media (pointer:coarse){.hrd-sb-act{width:32px;height:32px}}@media (prefers-reduced-motion:reduce){.hrd-dot-working{animation:none}.hrd-quick-btn{transition:none}}html[data-hrd-hidden] .hrd-dot-working{animation-play-state:paused}`,
      },
    },
  }),
})
