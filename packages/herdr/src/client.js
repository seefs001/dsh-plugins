window.__ModuleLoader__.load({
  id: 'dsh-herdr',
  factory(require) {
    const React = require('react')
    const primitives = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const {
      HoverCard, Menu, Toast, Tooltip, writeClipboard,
      IconChevronDownOutlineRegular, IconChevronRightOutlineRegular,
      IconCodeOutlineRegular, IconCopyOutlineRegular, IconEyeOutlineRegular,
      IconPanelLeftOutlineRegular, IconPinFillRegular, IconPinOutlineRegular,
      IconPlusOutlineRegular, IconRemoteConnectionOutlineRegular, IconStopFillRegular,
      IconTreeCornerRegular, IconWarningTriangleOutlineRegular,
    } = primitives

    const NS = 'herdr'
    const PANEL_ID = 'herdr'
    const RIGHT_TAB_KIND = 'herdr'
    const CHILD_COLLAPSE_LIMIT = 3
    const BIN_HEADER_BYTES = 5
    const WIRE_DATA = 0
    const WIRE_AUTOMATIC_INPUT = 6

    const EN = {
      panel: 'Herdr',
      stageTitle: 'Herdr Terminals',
      cmdOpen: 'Open Herdr terminals',
      cmdNew: 'New Herdr terminal',
      cmdMachines: 'Manage Herdr SSH machines',
      newTerminal: 'New terminal',
      newShort: 'New',
      quickShell: 'New shell',
      customTerminal: 'Custom terminal…',
      manageMachines: 'SSH machines & history',
      manageTitle: 'Herdr Terminals',
      machines: 'Machines',
      finished: 'Finished',
      split: 'Split view',
      unsplit: 'Single view',
      textMode: 'Plain text mode',
      liveMode: 'Live terminal mode',
      textShort: 'Text',
      liveShort: 'Live',
      textModeHint: 'Selectable output snapshot from herdr-core',
      refresh: 'Refresh',
      copyText: 'Copy text',
      copied: 'Copied',
      keep: 'Keep',
      keepOnTip: 'Kept across restarts (click to turn off)',
      keepOffTip: 'Not kept across restarts (click to keep)',
      enableKeep: 'Keep across restarts',
      disableKeep: 'Stop keeping',
      keepEnabled: 'Terminal will recover after restarts',
      keepDisabled: 'Keep disabled for terminal',
      copyAttach: 'Copy hc attach',
      copyAttachTip: 'Copy hc attach command for native terminal',
      copiedAttach: 'Copied {cmd}',
      copyFailed: 'Could not copy to clipboard',
      dockRight: 'Open in right sidebar',
      peek: 'Peek',
      openFullStage: 'Open full stage',
      endTerminal: 'End terminal',
      terminalEnded: 'Terminal ended',
      more: 'More',
      close: 'Close',
      closePane: 'Close pane',
      cancel: 'Cancel',
      launch: 'Start',
      add: 'Add',
      connect: 'Connect',
      remove: 'Remove',
      retry: 'Retry',
      reattach: 'Reattach',
      loading: 'Loading…',
      loadingTerminal: 'Loading terminal…',
      emptyScreen: 'No output yet.',
      emptyStageTitle: 'No active Herdr terminals',
      emptyStageDesc: 'Start a persistent shell or agent terminal managed by herdr-core.',
      noTerminalSelected: 'Select a Herdr terminal from the sidebar.',
      coreDisconnected: 'herdr-core is not connected',
      startCore: 'Start herdr-core',
      startingCore: 'Starting…',
      coreStarted: 'herdr-core started',
      coreStartFailed: 'Failed to start herdr-core',
      streamClosed: 'Stream closed',
      ended: 'Ended',
      subagents: 'Subagents',
      sectionAttention: 'Needs attention',
      sectionRemote: 'Remote terminals',
      sectionOther: 'Other terminals',
      moreChildren: '+{n} more subagents',
      lessChildren: 'Collapse subagents',
      quickKeys: 'Terminal keys',
      interrupt: 'Stop',
      send: 'Send',
      sendPlaceholder: 'Send text to terminal…',
      peekSendPlaceholder: 'Reply to terminal…',
      sentToTerminal: 'Sent to terminal',
      actionFailed: 'Herdr action failed',
      attentionPrompt: '{name} needs attention',
      donePrompt: '{name} finished',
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
      fieldName: 'Name (optional)',
      namePlaceholder: 'e.g. review or web',
      keepSwitchLabel: 'Keep terminal across restarts',
      keepSwitchHint: 'Recover shell in place after reboot or core restart',
      sshTargetPlaceholder: 'SSH host or user@host',
      sshNamePlaceholder: 'Alias (optional)',
      machineAdded: 'Machine added',
      machineRemoved: 'Machine removed',
      noMachines: 'No remote SSH machines added.',
      noFinished: 'No finished terminals retained.',
      status_working: 'Working',
      status_blocked: 'Blocked',
      status_done: 'Done',
      status_error: 'Error',
      status_idle: 'Idle',
      status_finished: 'Finished',
    }

    const ZH = {
      panel: 'Herdr',
      stageTitle: 'Herdr 终端',
      cmdOpen: '打开 Herdr 终端',
      cmdNew: '新建 Herdr 终端',
      cmdMachines: '管理 Herdr SSH 机器',
      newTerminal: '新建终端',
      newShort: '新建',
      quickShell: '新建 Shell',
      customTerminal: '自定义启动…',
      manageMachines: 'SSH 机器与历史',
      manageTitle: 'Herdr 终端管理',
      machines: '机器',
      finished: '已结束',
      split: '分屏视图',
      unsplit: '单屏视图',
      textMode: '纯文本阅读模式',
      liveMode: '实时终端模式',
      textShort: '文本',
      liveShort: '实时',
      textModeHint: '来自 herdr-core 的可划词文本快照',
      refresh: '刷新',
      copyText: '复制文本',
      copied: '已复制',
      keep: '持久化',
      keepOnTip: '已开启重启保留（点击关闭）',
      keepOffTip: '未开启重启保留（点击开启）',
      enableKeep: '开启重启保留',
      disableKeep: '关闭重启保留',
      keepEnabled: '已开启终端重启保留',
      keepDisabled: '已关闭终端重启保留',
      copyAttach: '复制 hc attach',
      copyAttachTip: '复制命令在原生终端接管',
      copiedAttach: '已复制 {cmd}',
      copyFailed: '复制失败',
      dockRight: '在右侧栏打开',
      peek: '浮窗偷看',
      openFullStage: '在主区打开',
      endTerminal: '结束终端',
      terminalEnded: '已结束终端',
      more: '更多',
      close: '关闭',
      closePane: '关闭分栏',
      cancel: '取消',
      launch: '启动',
      add: '添加',
      connect: '连接',
      remove: '移除',
      retry: '重试',
      reattach: '重新连接',
      loading: '加载中…',
      loadingTerminal: '正在加载终端…',
      emptyScreen: '暂无输出。',
      emptyStageTitle: '暂无活跃的 Herdr 终端',
      emptyStageDesc: '启动由 herdr-core 托管的持久化 Shell 或 Agent 终端。',
      noTerminalSelected: '请从左侧栏选择一个 Herdr 终端。',
      coreDisconnected: 'herdr-core 未连接',
      startCore: '启动 herdr-core',
      startingCore: '启动中…',
      coreStarted: '已启动 herdr-core',
      coreStartFailed: '启动 herdr-core 失败',
      streamClosed: '终端流已关闭',
      ended: '已结束',
      subagents: '子代理',
      sectionAttention: '待处理',
      sectionRemote: '远端终端',
      sectionOther: '其他终端',
      moreChildren: '展开其余 {n} 个子代理',
      lessChildren: '收起子代理',
      quickKeys: '终端快捷按键',
      interrupt: '中断',
      send: '发送',
      sendPlaceholder: '输入文本发送到终端…',
      peekSendPlaceholder: '快速回复该终端…',
      sentToTerminal: '已发送到终端',
      actionFailed: '操作失败',
      attentionPrompt: '{name} 等待处理',
      donePrompt: '{name} 已完成',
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
      fieldName: '名称（可选）',
      namePlaceholder: '例如 review 或 web',
      keepSwitchLabel: '重启后保留终端',
      keepSwitchHint: '重启机器或 herdr-core 后原地恢复 Shell',
      sshTargetPlaceholder: 'SSH 主机或 user@host',
      sshNamePlaceholder: '别名（可选）',
      machineAdded: '已添加机器',
      machineRemoved: '已移除机器',
      noMachines: '暂未添加远端 SSH 机器。',
      noFinished: '暂无已结束终端记录。',
      status_working: '运行中',
      status_blocked: '待处理',
      status_done: '已完成',
      status_error: '出错',
      status_idle: '空闲',
      status_finished: '已结束',
    }

    function fmt(str, vars) {
      if (!vars) return str
      return String(str).replace(/\{(\w+)\}/g, (_, k) => (vars[k] == null ? '' : String(vars[k])))
    }

    function normalizePath(p) {
      if (typeof p !== 'string' || !p) return ''
      return p.length > 1 ? p.replace(/\/+$/, '') : p
    }

    function shortPath(p) {
      if (typeof p !== 'string' || !p) return ''
      const parts = p.split('/').filter(Boolean)
      if (parts.length <= 2) return p
      return `…/${parts.slice(-2).join('/')}`
    }

    function normalizeTerminal(raw) {
      const id = raw?.id || ''
      const machine = raw?.machine || ''
      const addr = raw?.addr || (machine && !String(id).includes('/') ? `${machine}/${id}` : id)
      return { ...raw, id, machine, addr }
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
      return term.status?.word || (typeof term.status === 'string' ? term.status : null)
    }

    function terminalTitle(term) {
      if (!term) return ''
      return term.name || term.foreground?.command || term.command || term.id || term.addr || ''
    }

    function statusDotClass(word) {
      if (word === 'blocked' || word === 'error') return 'hrd-dot hrd-dot-warn'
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

    function createHerdrStore(ctx) {
      let ws = null
      let reconnectTimer = null
      let reconnectDelay = 500
      let disposed = false
      let nextRpcId = 1
      let nextLocalId = 1
      let toastSeq = 0
      const pendingRpc = new Map()
      const streams = new Map()
      const listeners = new Set()
      const seenStatus = new Map()

      let state = {
        status: 'disconnected',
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

      function recompute(hostState, prevState) {
        const rawList = Array.isArray(hostState?.terminals) ? hostState.terminals : prevState.terminals
        const terminals = rawList.map(normalizeTerminal)
        const terminalsByAddr = new Map()
        const liveTerminals = []
        const finishedTerminals = []
        const childrenByParent = new Map()
        for (const item of terminals) {
          terminalsByAddr.set(item.addr, item)
          if (item.state === 'finished') finishedTerminals.push(item)
          else liveTerminals.push(item)
        }
        for (const item of liveTerminals) {
          if (!item.parent) continue
          const parentAddr = item.machine && !String(item.parent).includes('/') ? `${item.machine}/${item.parent}` : item.parent
          if (!terminalsByAddr.has(parentAddr)) continue
          const list = childrenByParent.get(parentAddr)
          if (list) list.push(item)
          else childrenByParent.set(parentAddr, [item])
        }
        const unseenAttention = []
        for (const item of liveTerminals) {
          const w = statusWord(item)
          if (w === 'blocked' || w === 'error' || w === 'done') {
            const stamp = `${w}:${item.status_ms || 0}`
            if (seenStatus.get(item.addr) !== stamp) {
              unseenAttention.push({ addr: item.addr, word: w, name: terminalTitle(item), stamp })
            }
          }
        }
        let activeAddr = prevState.activeAddr
        if (activeAddr && !terminalsByAddr.has(activeAddr)) {
          activeAddr = liveTerminals[0]?.addr ?? null
        }
        return {
          ...prevState,
          status: hostState?.status ?? prevState.status,
          core: hostState?.core ?? prevState.core,
          features: Array.isArray(hostState?.features) ? hostState.features : prevState.features,
          seq: typeof hostState?.seq === 'number' ? hostState.seq : prevState.seq,
          machines: Array.isArray(hostState?.machines) ? hostState.machines : prevState.machines,
          templates: Array.isArray(hostState?.templates) ? hostState.templates : prevState.templates,
          error: hostState?.error ?? null,
          terminals,
          liveTerminals,
          finishedTerminals,
          terminalsByAddr,
          childrenByParent,
          unseenAttention,
          activeAddr,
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
      }

      function failAllStreams(reason) {
        for (const s of streams.values()) {
          s.attached = false
          s.handlers.onClosed?.(reason)
        }
        streams.clear()
      }

      function scheduleReconnect() {
        if (disposed || reconnectTimer !== null) return
        const wait = reconnectDelay
        reconnectDelay = Math.min(5000, Math.round(reconnectDelay * 1.6))
        reconnectTimer = window.setTimeout(() => {
          reconnectTimer = null
          connect()
        }, wait)
      }

      function connect() {
        if (disposed || typeof window === 'undefined' || typeof WebSocket !== 'function') return
        if (ws && (ws.readyState === 0 || ws.readyState === 1)) return
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
        const url = `${proto}//${window.location.host}/api/herdr/ws`
        let sock
        try { sock = new WebSocket(url) }
        catch {
          scheduleReconnect()
          return
        }
        sock.binaryType = 'arraybuffer'
        ws = sock
        sock.addEventListener('open', () => {
          reconnectDelay = 500
          for (const [localId, stream] of streams) {
            sendJson({ type: 'attach', reqId: stream.reqId, localId, ...stream.params })
          }
        })
        sock.addEventListener('message', event => {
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
            state = recompute(msg.state, state)
            emit()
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
            }
          } else if (msg.type === 'rpc.error') {
            const entry = pendingRpc.get(msg.id)
            if (entry) {
              pendingRpc.delete(msg.id)
              window.clearTimeout(entry.timer)
              entry.reject(new Error(msg.error?.message || 'RPC error'))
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
              stream.handlers.onError?.(new Error(msg.error?.message || 'Attach failed'))
            }
          } else if (msg.type === 'attach.closed') {
            const stream = streams.get(msg.localId)
            if (stream) {
              streams.delete(msg.localId)
              stream.handlers.onClosed?.(msg.reason)
            }
          } else if (msg.type === 'size_control') {
            streams.get(msg.localId)?.handlers.onSizeControl?.(msg)
          } else if (msg.type === 'resize') {
            streams.get(msg.localId)?.handlers.onResize?.(msg)
          }
        })
        sock.addEventListener('close', () => {
          if (ws === sock) ws = null
          rejectAllPending('Connection closed')
          failAllStreams('disconnected')
          if (!disposed) {
            state = { ...state, status: 'reconnecting' }
            emit()
            scheduleReconnect()
          }
        })
        sock.addEventListener('error', () => {})
      }

      function rpc(method, params = {}) {
        return new Promise((resolve, reject) => {
          const id = nextRpcId++
          if (!sendJson({ type: 'rpc', id, method, params })) {
            reject(new Error('Herdr bridge is not connected'))
            return
          }
          const timer = window.setTimeout(() => {
            pendingRpc.delete(id)
            reject(new Error(`Herdr RPC timed out: ${method}`))
          }, 20000)
          pendingRpc.set(id, { resolve, reject, timer })
        })
      }

      function attach(params, handlers) {
        const localId = nextLocalId++
        const reqId = `a${localId}`
        const entry = { localId, reqId, params, handlers, attached: false }
        streams.set(localId, entry)
        sendJson({ type: 'attach', reqId, localId, ...params })
        return {
          sendData(bytes) {
            if (ws && ws.readyState === 1) ws.send(encodeBinFrame(localId, WIRE_DATA, bytes))
          },
          sendAutomaticInput(bytes) {
            if (ws && ws.readyState === 1) ws.send(encodeBinFrame(localId, WIRE_AUTOMATIC_INPUT, bytes))
          },
          sendCredit(bytes) {
            if (bytes > 0) sendJson({ type: 'credit', localId, bytes })
          },
          sendResize(cols, rows) {
            sendJson({ type: 'resize', localId, cols, rows })
          },
          sendFocus(focused) {
            sendJson({ type: 'focus', localId, focused: Boolean(focused) })
          },
          sendFacts(display) {
            sendJson({ type: 'facts', localId, display })
          },
          detach() {
            if (!streams.has(localId)) return
            streams.delete(localId)
            sendJson({ type: 'detach', localId })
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

      function selectTerminal(addr) {
        state = { ...state, activeAddr: addr, focusedPane: 'primary' }
        markSeen(addr)
        emit()
      }

      function openInStage(addr) {
        if (addr) selectTerminal(addr)
        ctx.layout?.selectPanel?.(PANEL_ID)
      }

      function dockInRightSidebar(addr) {
        const right = ctx.get?.('sidebarRight') ?? ctx.sidebarRight
        if (!right || !addr) {
          openInStage(addr)
          return
        }
        try {
          if (typeof right.openTab === 'function') {
            right.openTab(RIGHT_TAB_KIND, { contentId: addr, params: { terminal: addr } })
            return
          }
          const target = typeof right.commandTarget === 'function' ? right.commandTarget() : undefined
          if (target && typeof right.openTabFromTarget === 'function') {
            right.openTabFromTarget(RIGHT_TAB_KIND, target, { contentId: addr, params: { terminal: addr } })
            return
          }
        } catch {}
        openInStage(addr)
      }

      function setSplit(enabled, secondaryAddr) {
        state = { ...state, splitEnabled: Boolean(enabled), secondaryAddr: enabled ? (secondaryAddr ?? state.secondaryAddr) : null, focusedPane: enabled && secondaryAddr ? 'secondary' : 'primary' }
        emit()
      }

      function setFocusedPane(pane) {
        if (state.focusedPane === pane) return
        state = { ...state, focusedPane: pane }
        emit()
      }

      function openPeek(addr) {
        state = { ...state, peekAddr: addr }
        if (addr) markSeen(addr)
        emit()
      }

      function openModal(modal) {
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

      function dispose() {
        disposed = true
        if (reconnectTimer !== null) {
          window.clearTimeout(reconnectTimer)
          reconnectTimer = null
        }
        rejectAllPending('Plugin disposed')
        failAllStreams('disposed')
        try { ws?.close(1000, 'dispose') } catch {}
        ws = null
        listeners.clear()
      }

      connect()

      return {
        subscribe(fn) {
          listeners.add(fn)
          return () => listeners.delete(fn)
        },
        getSnapshot() { return state },
        rpc,
        attach,
        markSeen,
        selectTerminal,
        openInStage,
        dockInRightSidebar,
        setSplit,
        setFocusedPane,
        openPeek,
        openModal,
        toast,
        dispose,
      }
    }

    function matchWorkspaceForTerminal(term, workspaceList) {
      if (!term || term.machine) return null
      const cwd = normalizePath(term.foreground?.cwd || term.cwd || '')
      if (!cwd) return null
      let best = null
      let bestLen = -1
      for (const ws of workspaceList) {
        const wsPath = normalizePath(ws?.path)
        if (!wsPath) continue
        if (cwd === wsPath || cwd.startsWith(`${wsPath}/`)) {
          if (wsPath.length > bestLen) {
            best = ws
            bestLen = wsPath.length
          }
        }
      }
      return best
    }

    let stagePromise = null
    let stageFactory = null
    function loadStageModule() {
      if (stageFactory) return Promise.resolve(stageFactory)
      if (!stagePromise) {
        stagePromise = require.async('./client.stage.js').then(mod => {
          stageFactory = mod
          return mod
        }, err => {
          stagePromise = null
          throw err
        })
      }
      return stagePromise
    }

    function HerdrGlyph({ size = 16 }) {
      return h(IconCodeOutlineRegular, { size })
    }

    return {
      name: 'herdr',
      inject: {
        slots: { required: true },
        locale: { required: true },
        layout: { required: true },
        workspaces: { required: false },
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
        const useIsDark = () => {
          const themeSvc = ctx.get?.('theme') ?? ctx.theme
          const scheme = React.useSyncExternalStore(
            fn => (typeof ctx.on === 'function'
              ? ctx.on('theme/change', fn)
              : (typeof themeSvc?.subscribe === 'function' ? themeSvc.subscribe(fn) : () => {})),
            () => {
              const snap = typeof themeSvc?.getTheme === 'function'
                ? themeSvc.getTheme()
                : (typeof themeSvc?.getSnapshot === 'function' ? themeSvc.getSnapshot() : null)
              return snap?.active?.colorScheme ?? snap?.resolved ?? snap?.mode ?? snap?.theme ?? 'dark'
            },
          )
          return scheme !== 'light'
        }
        const useWorkspacesList = () => {
          const wsSvc = ctx.get?.('workspaces') ?? ctx.workspaces
          const snap = React.useSyncExternalStore(
            fn => (wsSvc?.list?.subscribe ? wsSvc.list.subscribe(fn) : () => {}),
            () => (wsSvc?.list?.getSnapshot ? wsSvc.list.getSnapshot() : null),
          )
          return Array.isArray(snap?.items) ? snap.items : (Array.isArray(snap?.workspaces) ? snap.workspaces : [])
        }
        const usePanelActive = () => {
          const snap = React.useSyncExternalStore(
            fn => ctx.layout.panelInfo.subscribe(fn),
            () => ctx.layout.panelInfo.getSnapshot(),
          )
          return snap?.activePanelId === PANEL_ID
        }

        let stageViewsCache = null
        function useStageViews() {
          const [views, setViews] = React.useState(() => stageViewsCache)
          React.useEffect(() => {
            if (stageViewsCache) { setViews(stageViewsCache); return undefined }
            let alive = true
            loadStageModule().then(mod => {
              if (!stageViewsCache) {
                stageViewsCache = mod.createStageViews({
                  store,
                  useT,
                  useIsDark,
                  helpers: { shortPath, addrFromRun },
                })
              }
              if (alive) setViews(stageViewsCache)
            }, () => {})
            return () => { alive = false }
          }, [])
          return views
        }

        function TerminalRow({ term, depth = 0, children = [], isActivePanel, activeAddr, t }) {
          const [menuOpen, setMenuOpen] = React.useState(false)
          const [expandedChildren, setExpandedChildren] = React.useState(false)
          const word = statusWord(term)
          const selected = isActivePanel && activeAddr === term.addr
          const title = terminalTitle(term)
          const visibleChildren = expandedChildren ? children : children.slice(0, CHILD_COLLAPSE_LIMIT)
          const hiddenCount = Math.max(0, children.length - visibleChildren.length)

          const copyAttach = () => {
            const cmd = `hc attach ${term.addr}`
            void writeClipboard(cmd).then(() => store.toast(t('copiedAttach', { cmd })), () => store.toast(t('copyFailed'), 'error'))
          }

          const rowCore = h('div', {
            className: `hrd-sb-row${selected ? ' hrd-sb-row-active' : ''}${depth > 0 ? ' hrd-sb-row-child' : ''}`,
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
              : h(IconCodeOutlineRegular, { size: 14 })),
          h('span', { className: 'hrd-sb-label' }, title)),
          h('div', { className: 'hrd-sb-actions' },
            h(Tooltip, { label: t('dockRight'), portal: true },
              h('button', {
                type: 'button',
                className: 'hrd-sb-act',
                'aria-label': t('dockRight'),
                onClick: e => { e.stopPropagation(); store.dockInRightSidebar(term.addr) },
              }, h(IconPanelLeftOutlineRegular, { size: 13 }))),
            h(Menu, {
              open: menuOpen,
              onClose: () => setMenuOpen(false),
              portal: true,
              anchor: h('button', {
                type: 'button',
                className: 'hrd-sb-act',
                'aria-label': t('more'),
                onClick: e => { e.stopPropagation(); setMenuOpen(v => !v) },
              }, '⋯'),
            },
            h('button', { type: 'button', role: 'menuitem', className: 'hrd-rm-item', onClick: () => { setMenuOpen(false); store.openPeek(term.addr) } },
              h(IconEyeOutlineRegular, { size: 14 }), h('span', null, t('peek'))),
            h('button', { type: 'button', role: 'menuitem', className: 'hrd-rm-item', onClick: () => { setMenuOpen(false); store.dockInRightSidebar(term.addr) } },
              h(IconPanelLeftOutlineRegular, { size: 14 }), h('span', null, t('dockRight'))),
            h('button', {
              type: 'button',
              role: 'menuitem',
              className: 'hrd-rm-item',
              onClick: () => {
                setMenuOpen(false)
                void store.rpc('terminal.keep', { terminal: term.addr, keep: !term.keep }).catch(() => {})
              },
            }, h(term.keep ? IconPinFillRegular : IconPinOutlineRegular, { size: 14 }), h('span', null, term.keep ? t('disableKeep') : t('enableKeep'))),
            h('button', { type: 'button', role: 'menuitem', className: 'hrd-rm-item', onClick: () => { setMenuOpen(false); copyAttach() } },
              h(IconCopyOutlineRegular, { size: 14 }), h('span', null, t('copyAttach'))),
            h('button', {
              type: 'button',
              role: 'menuitem',
              className: 'hrd-rm-item hrd-rm-danger',
              onClick: () => {
                setMenuOpen(false)
                void store.rpc('terminal.kill', { terminal: term.addr }).catch(() => {})
              },
            }, h(IconStopFillRegular, { size: 14 }), h('span', null, t('endTerminal'))))))

          const hoverCard = HoverCard
            ? h(HoverCard, {
              side: 'right',
              content: h('div', { className: 'hrd-hover' },
                h('div', { className: 'hrd-hover-title' }, title),
                h('div', { className: 'hrd-hover-meta' }, [term.addr, word ? (t(`status_${word}`) || word) : ''].filter(Boolean).join(' · ')),
                (term.foreground?.cwd || term.cwd) ? h('div', { className: 'hrd-hover-path' }, term.foreground?.cwd || term.cwd) : null),
            }, rowCore)
            : rowCore

          return h(React.Fragment, null,
            hoverCard,
            ...visibleChildren.map(child => h(TerminalRow, {
              key: child.addr,
              term: child,
              depth: depth + 1,
              children: [],
              isActivePanel,
              activeAddr,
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

        function WorkspaceExtraRows({ workspaceId, path, wide }) {
          const t = useT()
          const snap = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
          const wsList = useWorkspacesList()
          const isActivePanel = usePanelActive()
          if (!wide || !path || snap.liveTerminals.length === 0) return null
          const matched = []
          for (const term of snap.liveTerminals) {
            if (term.parent && snap.terminalsByAddr.has(term.parent)) continue
            const owner = matchWorkspaceForTerminal(term, wsList)
            if (owner && (owner.workspaceId === workspaceId || normalizePath(owner.path) === normalizePath(path))) {
              matched.push(term)
            }
          }
          if (matched.length === 0) return null
          return h('div', { className: 'hrd-ws-rows' },
            ...matched.map(term => h(TerminalRow, {
              key: term.addr,
              term,
              children: snap.childrenByParent.get(term.addr) || [],
              isActivePanel,
              activeAddr: snap.activeAddr,
              t,
            })))
        }

        function SidebarTopSection({ wide }) {
          const t = useT()
          const snap = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
          const wsList = useWorkspacesList()
          const isActivePanel = usePanelActive()
          const [collapsed, setCollapsed] = React.useState(false)
          if (!wide) return null
          const blocked = []
          const remote = []
          const unmatched = []
          for (const term of snap.liveTerminals) {
            const w = statusWord(term)
            if (w === 'blocked' || w === 'error') blocked.push(term)
            if (term.parent && snap.terminalsByAddr.has(term.parent)) continue
            if (term.machine) {
              remote.push(term)
            } else if (!matchWorkspaceForTerminal(term, wsList)) {
              unmatched.push(term)
            }
          }
          const hasAny = blocked.length > 0 || remote.length > 0 || unmatched.length > 0
          if (!hasAny) return null
          return h('div', { className: 'hrd-sb-section' },
            h('button', {
              type: 'button',
              className: 'hrd-sb-sec-hdr',
              'aria-expanded': !collapsed,
              onClick: () => setCollapsed(v => !v),
            },
            h(collapsed ? IconChevronRightOutlineRegular : IconChevronDownOutlineRegular, { size: 13 }),
            h('span', { className: 'hrd-sb-sec-title' }, blocked.length > 0 ? t('sectionAttention') : remote.length > 0 ? t('sectionRemote') : t('sectionOther')),
            h('span', { className: 'hrd-sb-sec-count' }, String(blocked.length > 0 ? blocked.length : (remote.length + unmatched.length)))),
            !collapsed
              ? h('div', { className: 'hrd-sb-sec-body' },
                ...blocked.map(term => h(TerminalRow, {
                  key: `att:${term.addr}`,
                  term,
                  children: [],
                  isActivePanel,
                  activeAddr: snap.activeAddr,
                  t,
                })),
                ...remote.filter(term => !blocked.some(b => b.addr === term.addr)).map(term => h(TerminalRow, {
                  key: `rem:${term.addr}`,
                  term,
                  children: snap.childrenByParent.get(term.addr) || [],
                  isActivePanel,
                  activeAddr: snap.activeAddr,
                  t,
                })),
                ...unmatched.filter(term => !blocked.some(b => b.addr === term.addr)).map(term => h(TerminalRow, {
                  key: `oth:${term.addr}`,
                  term,
                  children: snap.childrenByParent.get(term.addr) || [],
                  isActivePanel,
                  activeAddr: snap.activeAddr,
                  t,
                })))
              : null)
        }

        function PanelTrailingBadge() {
          const snap = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
          const blocked = snap.liveTerminals.filter(item => {
            const w = statusWord(item)
            return w === 'blocked' || w === 'error'
          }).length
          const working = snap.liveTerminals.filter(item => statusWord(item) === 'working').length
          if (blocked === 0 && working === 0) return null
          return h('span', {
            className: `hrd-badge${blocked > 0 ? ' hrd-badge-warn' : ''}`,
          }, String(blocked > 0 ? blocked : working))
        }

        function QuickTerminalAction({ wide, children }) {
          const t = useT()
          const [open, setOpen] = React.useState(false)
          const snap = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
          if (!wide) return children
          const launch = tpl => {
            setOpen(false)
            const params = tpl ? { argv: [tpl.name] } : {}
            store.rpc('terminal.run', params).then(res => {
              const addr = addrFromRun(res)
              store.openInStage(addr || null)
            }, e => store.toast(e?.message || t('actionFailed'), 'error'))
          }
          return h(React.Fragment, null,
            children,
            h(Menu, {
              className: 'hrd-quick-menu',
              open,
              onClose: () => setOpen(false),
              portal: true,
              anchor: h(Tooltip, { label: t('newTerminal'), side: 'bottom', delayMs: 500, disabled: open, portal: true },
                h('button', {
                  type: 'button',
                  className: 'hrd-quick-btn',
                  'aria-label': t('newTerminal'),
                  onClick: () => setOpen(v => !v),
                }, h(IconCodeOutlineRegular, { size: 15 }))),
            },
            h('button', { type: 'button', role: 'menuitem', className: 'hrd-rm-item', onClick: () => launch(null) },
              h(IconPlusOutlineRegular, { size: 14 }), h('span', null, t('quickShell'))),
            ...snap.templates.slice(0, 6).map(tpl => h('button', {
              key: tpl.name,
              type: 'button',
              role: 'menuitem',
              className: 'hrd-rm-item',
              onClick: () => launch(tpl),
            }, h('span', null, tpl.name))),
            h('button', {
              type: 'button',
              role: 'menuitem',
              className: 'hrd-rm-item',
              onClick: () => { setOpen(false); store.openModal({ kind: 'new' }) },
            }, h(IconRemoteConnectionOutlineRegular, { size: 14 }), h('span', null, t('customTerminal')))))
        }

        function MainStageMount() {
          const t = useT()
          const views = useStageViews()
          if (!views) return h('div', { className: 'hrd-loading' }, t('loadingTerminal'))
          return h(views.HerdrStagePage)
        }

        function RightTabMount(props) {
          const t = useT()
          const views = useStageViews()
          const tab = props?.useTabInfo ? props.useTabInfo()?.tab : props?.tab
          if (!views) return h('div', { className: 'hrd-loading' }, t('loadingTerminal'))
          return h(views.HerdrRightTabPanel, { tab })
        }

        function OverlayHost() {
          const t = useT()
          const snap = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
          const isActivePanel = usePanelActive()
          const views = useStageViews()
          const alertItem = !isActivePanel && !snap.peekAddr ? snap.unseenAttention[0] ?? null : null

          const pillNode = alertItem
            ? h('div', { className: 'hrd-alert-wrap' },
              h('button', {
                type: 'button',
                className: `hrd-alert-pill${alertItem.word === 'blocked' || alertItem.word === 'error' ? ' hrd-alert-warn' : ''}`,
                onClick: () => store.openPeek(alertItem.addr),
              },
              h('span', { className: statusDotClass(alertItem.word) }),
              h('span', { className: 'hrd-alert-text' }, alertItem.word === 'done'
                ? t('donePrompt', { name: alertItem.name })
                : t('attentionPrompt', { name: alertItem.name })),
              h('span', { className: 'hrd-alert-cta' }, t('peek'))),
              h('button', {
                type: 'button',
                className: 'hrd-alert-dismiss',
                'aria-label': t('close'),
                onClick: () => store.markSeen(alertItem.addr),
              }, '×'))
            : null

          const peekNode = snap.peekAddr && views
            ? h(views.HerdrPeekModal, { terminalAddr: snap.peekAddr, onClose: () => store.openPeek(null) })
            : null

          const modalNode = snap.modal && views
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

        const rightTabsSvc = ctx.get?.('sidebarRightTabs') ?? ctx.sidebarRightTabs
        if (rightTabsSvc && typeof rightTabsSvc.register === 'function') {
          ctx.effect(() => rightTabsSvc.register({
            id: RIGHT_TAB_KIND,
            kind: RIGHT_TAB_KIND,
            multiple: true,
            title: () => ctx.locale.bind(NS)('stageTitle'),
          }), 'herdr: right tab type')
          ctx.effect(() => regSlot('sidebar.right.pane.tab', {
            key: RIGHT_TAB_KIND,
            locale: NS,
          }, RightTabMount), 'herdr: right tab body')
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
            ui: { kind: 'action', run: () => store.openModal({ kind: 'new' }) },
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
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': {
        text: () => `.hrd-dot{display:inline-block;width:7px;height:7px;border-radius:999px;flex-shrink:0}
.hrd-dot-working{background:var(--dsw-alias-state-business-primary);animation:hrd-pulse 1.6s ease-in-out infinite}
.hrd-dot-warn{background:var(--dsw-alias-state-warn-primary)}
.hrd-dot-done{background:var(--dsw-alias-state-success-primary)}
.hrd-dot-idle{background:var(--dsw-alias-state-idle-primary)}
.hrd-dot-muted{background:var(--dsw-alias-label-dimmed)}
@keyframes hrd-pulse{0%,100%{opacity:1}50%{opacity:0.4}}
.hrd-badge{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 5px;border-radius:999px;background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary);font:var(--dsw-font-xxxs-11);font-weight:500}
.hrd-badge-warn{background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-state-warn-label)}
.hrd-quick-menu{flex:none}
.hrd-quick-btn{display:inline-flex;align-items:center;justify-content:center;width:38px;height:38px;padding:0;box-sizing:border-box;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-button-elevated-fill);color:var(--dsw-alias-label-primary);cursor:pointer;flex:none}
.hrd-quick-btn:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:-2px}
.hrd-sb-section{display:flex;flex-direction:column;gap:2px;margin:4px 0 6px;padding-bottom:6px;border-bottom:1px solid var(--dsw-alias-border-l1)}
.hrd-sb-sec-hdr{display:flex;align-items:center;gap:6px;width:100%;padding:4px var(--dsh-sidebar-row-padding,12px);border:0;border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxs-12);font-weight:500;cursor:pointer;text-align:left}
.hrd-sb-sec-hdr:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:-1px}
.hrd-sb-sec-title{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hrd-sb-sec-count{font:var(--dsw-font-xxxs-11);color:var(--dsw-alias-label-dimmed);flex-shrink:0}
.hrd-sb-sec-body,.hrd-ws-rows{display:flex;flex-direction:column;gap:1px}
.hrd-sb-row{display:flex;align-items:center;gap:4px;min-height:30px;padding:0 4px 0 var(--dsh-sidebar-row-padding,12px);border-radius:var(--dsw-radius-sm);color:var(--dsw-alias-label-primary)}
.hrd-sb-row-child{padding-left:calc(var(--dsh-sidebar-row-padding,12px) + 14px)}
.hrd-sb-row-active{background:var(--dsw-specific-sidebar-nav-item-active)}
.hrd-sb-main{display:flex;align-items:center;gap:6px;flex:1 1 auto;min-width:0;height:30px;padding:0;border:0;background:transparent;color:inherit;font:var(--dsw-font-xs-13);font-weight:400;text-align:left;cursor:pointer}
.hrd-sb-main:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:-1px}
.hrd-sb-tree{display:inline-flex;align-items:center;justify-content:center;width:12px;color:var(--dsw-alias-label-dimmed);flex-shrink:0}
.hrd-sb-icon{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;flex-shrink:0;color:var(--dsw-alias-label-secondary)}
.hrd-sb-label{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hrd-sb-actions{display:flex;align-items:center;gap:2px;flex-shrink:0}
.hrd-sb-act{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:0;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxs-12);cursor:pointer}
.hrd-sb-act:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:1px}
.hrd-sb-more{display:block;width:100%;padding:3px 12px 3px 38px;border:0;background:transparent;color:var(--dsw-alias-label-tertiary);font:var(--dsw-font-xxxs-11);text-align:left;cursor:pointer}
.hrd-sb-more:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:-1px}
.hrd-rm-item{display:flex;align-items:center;gap:8px;width:100%;padding:6px 10px;border:0;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);text-align:left;cursor:pointer}
.hrd-rm-item:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:-1px}
.hrd-rm-danger{color:var(--dsw-alias-state-error-primary)}
.hrd-hover{display:flex;flex-direction:column;gap:2px;max-width:260px}
.hrd-hover-title{font:var(--dsw-font-xs-13);font-weight:500;color:var(--dsw-alias-hovercard-label-primary)}
.hrd-hover-meta{font:var(--dsw-font-xxs-12);color:var(--dsw-alias-hovercard-label-secondary)}
.hrd-hover-path{font:var(--dsw-font-xxxs-11);color:var(--dsw-alias-hovercard-label-tertiary);word-break:break-all}
.hrd-loading{display:flex;align-items:center;justify-content:center;height:100%;font:var(--dsw-font-xs-13);color:var(--dsw-alias-label-tertiary)}
.hrd-alert-wrap{position:fixed;right:16px;bottom:16px;z-index:40;display:inline-flex;align-items:center;gap:2px;padding:4px 6px 4px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-1);box-shadow:var(--dsw-elevation-panel);pointer-events:auto;max-width:calc(100vw - 32px)}
.hrd-alert-pill{display:inline-flex;align-items:center;gap:8px;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:var(--dsw-font-xs-13);cursor:pointer;padding:2px 4px;min-width:0}
.hrd-alert-pill:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:1px}
.hrd-alert-warn .hrd-alert-cta{color:var(--dsw-alias-state-warn-label)}
.hrd-alert-text{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:220px}
.hrd-alert-cta{font:var(--dsw-font-xxs-12);font-weight:500;color:var(--dsw-alias-state-business-primary);flex-shrink:0}
.hrd-alert-dismiss{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:0;border-radius:999px;background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;flex-shrink:0}
.hrd-alert-dismiss:focus-visible{outline:var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color);outline-offset:1px}
@media (hover: hover){.hrd-sb-actions{opacity:0.01}.hrd-sb-row:hover .hrd-sb-actions,.hrd-sb-row:focus-within .hrd-sb-actions{opacity:1}.hrd-quick-btn:hover{background:var(--dsw-alias-button-floating-hover)}.hrd-sb-row:hover,.hrd-sb-sec-hdr:hover,.hrd-sb-act:hover,.hrd-rm-item:hover,.hrd-alert-dismiss:hover{background:var(--dsw-alias-interactive-bg-hover)}}`,
      },
    },
  }),
})
