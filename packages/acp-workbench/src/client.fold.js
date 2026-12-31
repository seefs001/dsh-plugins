window.__ModuleLoader__.load({
  id: 'dsh-acp-workbench',
  chunk: 'client.fold.js',
  factory() {
    const MESSAGE_UPDATES = new Set(['agent_message_chunk', 'agent_thought_chunk', 'user_message_chunk'])
    const EMPTY = []
    const firstText = (...values) => values.find(value => typeof value === 'string' && value.trim() !== '')
    function encodeSegment(segment) { return encodeURIComponent(segment).replace(/%3A/gi, ':') }
    function joinCwd(cwd, rel) {
      const rawBase = typeof cwd === 'string' ? cwd.replace(/\\/gu, '/') : ''
      const base = rawBase.replace(/\/+$/u, '') || (rawBase.startsWith('/') ? '/' : '')
      if (!base) return rel.replace(/^(?:\.\/)+/u, '')
      const joined = base.endsWith('/') ? `${base}${rel}` : `${base}/${rel}`
      const prefixMatch = /^(?:[A-Za-z]:\/|\/\/[^/]+\/[^/]+\/|\/)/u.exec(joined)
      const prefix = prefixMatch ? prefixMatch[0] : ''
      const parts = []
      for (const segment of joined.slice(prefix.length).split('/')) {
        if (!segment || segment === '.') continue
        if (segment === '..') {
          if (parts.length > 0 && parts[parts.length - 1] !== '..') parts.pop()
          else if (!prefix) parts.push('..')
        } else {
          parts.push(segment)
        }
      }
      return `${prefix}${parts.join('/')}`
    }
    function fileAddressFor(targetSessionId, cwd, path, hostId) {
      const normalized = path.replace(/\\/gu, '/')
      const isDshUri = /^dshfs:\/\/(?:fs|ro|run)(?:\/|$)/u.test(normalized)
      const absolute = normalized.startsWith('/') || /^[A-Za-z]:\//u.test(normalized) || normalized.startsWith('//') || isDshUri || normalized.startsWith('~/')
      const target = absolute ? normalized : joinCwd(cwd, normalized)
      const base = `dsh-resource://file/session/${encodeSegment(targetSessionId)}/${target.split('/').map(encodeSegment).join('/')}`
      return hostId && !isDshUri ? `${base}?host=${encodeURIComponent(hostId)}` : base
    }
    function hasControlChar(text) {
      for (let i = 0; i < text.length; i++) {
        const code = text.charCodeAt(i)
        if (code <= 0x1f || code === 0x7f) return true
      }
      return false
    }
    function parseLocalFileUrl(rawHref) {
      if (typeof rawHref !== 'string' || !/^file:/iu.test(rawHref)) return null
      let url
      try { url = new URL(rawHref) } catch { return null }
      if (url.protocol !== 'file:') return null
      const host = url.hostname.toLowerCase()
      if (host !== '' && host !== 'localhost') return null
      if (url.search) return null
      let path
      try { path = decodeURIComponent(url.pathname) } catch { return null }
      if (!path || hasControlChar(path)) return null
      if (/^\/[A-Za-z]:\//u.test(path)) path = path.slice(1)
      else if (!path.startsWith('/')) return null
      let line
      const hashMatch = /^#L?(\d+)(?:-L?(\d+))?$/iu.exec(url.hash)
      if (hashMatch) {
        const start = Number(hashMatch[1])
        const end = hashMatch[2] === undefined ? start : Number(hashMatch[2])
        if (Number.isSafeInteger(start) && Number.isSafeInteger(end) && start >= 1 && end >= start) line = start
      } else if (!url.hash) {
        const suffixMatch = /:(\d+)(?::\d+|-(\d+))?$/u.exec(path)
        if (suffixMatch) {
          const stripped = path.slice(0, -suffixMatch[0].length)
          if (stripped) {
            path = stripped
            const start = Number(suffixMatch[1])
            const end = suffixMatch[2] === undefined ? start : Number(suffixMatch[2])
            if (Number.isSafeInteger(start) && Number.isSafeInteger(end) && start >= 1 && end >= start) line = start
          }
        }
      }
      return line === undefined ? { path } : { path, line }
    }

    function createFold(kindIcons) {
    const uniqueEvents = events => [...new Map(events.map(event => [event.seq, event])).values()].toSorted((a, b) => a.seq - b.seq)
    const updateOf = event => event?.data?.method === 'session/update' ? event.data.params?.update ?? null : null
    const defined = value => Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined && item !== null))
    const isPlainObj = value => typeof value === 'object' && value !== null && !Array.isArray(value)
    const TERMINAL_TOOL_STATUS = new Set(['completed', 'failed', 'cancelled', 'canceled'])
    const SHELL_TOOL_NAMES = new Set(['Bash', 'PowerShell', 'Shell', 'run_command', 'exec_command'])
    const SHELL_FENCE_LANGS = new Set(['sh', 'bash', 'zsh', 'shell', 'powershell', 'ps1', 'cmd', 'console'])
    function mergeInputFields(prevInput, nextInput) {
      const hasPrev = isPlainObj(prevInput) && Object.keys(prevInput).length > 0
      const hasNext = isPlainObj(nextInput) && Object.keys(nextInput).length > 0
      if (hasPrev && !hasNext) return prevInput
      if (!hasPrev) return nextInput
      const result = { ...prevInput }
      for (const [key, value] of Object.entries(nextInput)) {
        if (value === undefined || value === null) continue
        if (typeof value === 'string' && !value.trim() && typeof prevInput[key] === 'string' && prevInput[key].trim()) continue
        result[key] = value
      }
      return result
    }
    function extractToolStartInput(tool) {
      if (!isPlainObj(tool)) return null
      const rawInput = isPlainObj(tool.rawInput) ? tool.rawInput : {}
      const kind = tool.kind
      const name = typeof tool.name === 'string' && tool.name.trim() ? tool.name.trim() : typeof tool._meta?.claudeCode?.toolName === 'string' ? tool._meta.claudeCode.toolName.trim() : ''
      const isMcp = name === 'call_mcp_tool' || name === 'list_resources' || name === 'read_resource' || name.startsWith('mcp__') || name.startsWith('mcp_')
      const isExecute = !isMcp && (kind === 'execute' || SHELL_TOOL_NAMES.has(name))
      const hasCommand = Boolean((typeof rawInput.command === 'string' && rawInput.command.trim()) || (Array.isArray(rawInput.command) && rawInput.command.length > 0) || (typeof rawInput.CommandLine === 'string' && rawInput.CommandLine.trim()) || (typeof rawInput.cmd === 'string' && rawInput.cmd.trim()))
      const extracted = {}
      const blocks = Array.isArray(tool.content) ? tool.content : []
      for (const rawBlock of blocks) {
        if (!rawBlock || typeof rawBlock !== 'object') continue
        if (!extracted.file_path && rawBlock.type === 'diff' && typeof rawBlock.path === 'string' && rawBlock.path.trim()) {
          extracted.file_path = rawBlock.path.trim()
          continue
        }
        const block = rawBlock.type === 'content' ? rawBlock.content : rawBlock
        if (block?.type !== 'text' || typeof block.text !== 'string') continue
        const trimmed = block.text.trim()
        if (!trimmed) continue
        const fence = /^(`{3,})([^\n`]*)\r?\n([\s\S]*)\r?\n\1\s*$/u.exec(trimmed)
        const lang = fence ? fence[2].trim().toLowerCase() : ''
        const inner = (fence ? fence[3] : trimmed).trim()
        if (!inner) continue
        if (!hasCommand && !extracted.command) {
          const cwdAndCmd = /^(?:cwd|workdir):\s*([^\r\n]+)\r?\n\$\s+([\s\S]+)$/iu.exec(inner)
          if (cwdAndCmd) {
            if (cwdAndCmd[1].trim()) extracted.workdir = cwdAndCmd[1].trim()
            if (cwdAndCmd[2].trim()) extracted.command = cwdAndCmd[2].trim()
          } else if (inner.startsWith('$ ') || inner.startsWith('$\t')) {
            const cmd = inner.slice(1).trim()
            if (cmd) extracted.command = cmd
          } else if (isExecute && lang && SHELL_FENCE_LANGS.has(lang)) {
            extracted.command = inner
          }
        }
      }
      if (isExecute && !hasCommand && !extracted.command && typeof tool.title === 'string') {
        const title = tool.title.trim()
        if (title.startsWith('$ ') && title.slice(2).trim()) extracted.command = title.slice(2).trim()
        else {
          const tick = /^`([^`]+)`$/u.exec(title)
          if (tick && tick[1].trim()) extracted.command = tick[1].trim()
        }
      }
      return Object.keys(extracted).length > 0 ? extracted : null
    }
    const validDiff = b => b?.type === 'diff' && typeof b.path === 'string' && !!b.path.trim() && typeof b.newText === 'string' && (b.oldText == null || typeof b.oldText === 'string')
    function mergeToolUpdate(previous, update) {
      const prev = previous ?? {}, next = defined(update ?? {}), merged = { ...prev, ...next }
      if (typeof prev.title === 'string' && prev.title.trim() && typeof next.title === 'string' && !next.title.trim()) merged.title = prev.title
      if (isPlainObj(prev.rawInput) || isPlainObj(next.rawInput)) {
        const mergedRaw = mergeInputFields(prev.rawInput, next.rawInput)
        if (mergedRaw !== undefined) merged.rawInput = mergedRaw
      }
      if (Array.isArray(prev.locations) && prev.locations.length > 0 && Array.isArray(next.locations) && next.locations.length === 0) merged.locations = prev.locations
      if (Array.isArray(prev.content) && Array.isArray(next.content)) {
        const prevDiffs = prev.content.filter(validDiff)
        if (prevDiffs.length > 0 && !next.content.some(validDiff)) merged.content = [...prevDiffs, ...next.content]
      }
      if (isPlainObj(prev._meta) && isPlainObj(next._meta)) merged._meta = { ...prev._meta, ...defined(next._meta) }
      const prevCarried = isPlainObj(prev.carriedInput) && Object.keys(prev.carriedInput).length > 0 ? prev.carriedInput : (!TERMINAL_TOOL_STATUS.has(prev.status) ? extractToolStartInput(prev) : null)
      const nextIsStart = next.sessionUpdate === 'tool_call' || !TERMINAL_TOOL_STATUS.has(next.status)
      const nextCarried = nextIsStart ? extractToolStartInput(merged) : null
      const carried = mergeInputFields(prevCarried, nextCarried)
      if (isPlainObj(carried) && Object.keys(carried).length > 0) merged.carriedInput = carried
      return merged
    }
    function mergePermissionToolCall(previous, call) {
      if (!isPlainObj(call)) return previous ?? {}
      const patch = { kind: call.kind, name: call.name, rawInput: call.rawInput, locations: call.locations, _meta: call._meta }
      const hasPrevInput = isPlainObj(previous?.rawInput) && Object.keys(previous.rawInput).length > 0
      const hasCallInput = isPlainObj(call.rawInput) && Object.keys(call.rawInput).length > 0
      if (typeof call.title === 'string' && call.title.trim() && (hasCallInput || !hasPrevInput)) patch.title = call.title
      return mergeToolUpdate(previous, patch)
    }
    const clock = at => { try { return new Date(at).toLocaleTimeString() } catch { return '' } }
    const stamp = at => { try { return new Date(at).toLocaleString() } catch { return String(at ?? '') } }
    const number = value => { try { return new Intl.NumberFormat().format(value) } catch { return String(value) } }
    const settle = (state, live) => state === 'ongoing' && !live ? 'idle' : state
    const eventLabel = event => [event.type, event.data?.method, updateOf(event)?.sessionUpdate].filter(Boolean).join(' · ')

    const AGY_SUBAGENT_CALL_RE = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}):.+$/iu
    function cliParentOf(update) {
      const id = update?._meta?.claudeCode?.parentToolUseId
      return typeof id === 'string' && id.trim() ? id : undefined
    }
    function agySubagentIdOf(update) {
      const id = update?.toolCallId
      if (typeof id !== 'string') return undefined
      const match = AGY_SUBAGENT_CALL_RE.exec(id)
      return match ? match[1] : undefined
    }
    function resolveAgyParent(launches, parents, subagentId) {
      if (!subagentId) return undefined
      const existing = parents.get(subagentId)
      if (existing) return existing
      const unbound = launches.find(entry => !entry.boundConvId)
      if (unbound) {
        unbound.boundConvId = subagentId
        parents.set(subagentId, unbound.toolCallId)
        return unbound.toolCallId
      }
      const last = launches.at(-1)
      if (last) {
        parents.set(subagentId, last.toolCallId)
        return last.toolCallId
      }
      return undefined
    }
    function updatePatchFrame(row, update) {
      if (Array.isArray(update.content) && (row.patchFrame || ['edit','move','delete'].includes(update.kind ?? row.tool.kind) || update.content.some(b => b?.type === 'diff'))) {
        const stage = update.sessionUpdate === 'tool_call' ? 'launch' : update.status === 'completed' ? 'completed' : update.status === 'failed' ? 'failed' : 'update'
        const rawKey = ['rawOutput','rawInput'].find(k => update[k]?.call_id === update.toolCallId && update[k]?.changes)
        row.patchFrame = { stage, rawKey }
      } else if (row.patchFrame?.rawKey && update[row.patchFrame.rawKey] != null) row.patchFrame = { stage: row.patchFrame.stage }
    }
    // external: Claude Code uses terminal_output for snapshots and terminal_output_delta for increments.
    function foldTerminal(row, u) {
      const id = u.toolCallId, m = u._meta, info = m?.terminal_info
      if (u.sessionUpdate === 'tool_call' && row.tool.toolCallId) row.terminal = null
      if (typeof id !== 'string' || !id || !m || row.terminal === null) return
      if (!row.terminal && info?.terminal_id === id && Array.isArray(u.content) && u.content.some(b => b?.type === 'terminal' && b.terminalId === id)) {
        const input = u.rawInput, mode = ['Bash','PowerShell'].includes(m.claudeCode?.toolName) ? 'replace'
          : input?.call_id === id && Array.isArray(input.command) && Array.isArray(input.parsed_cmd) ? 'append' : 'unknown'
        row.terminal = { id, mode, ...(typeof info.cwd === 'string' && { cwd: info.cwd }) }
      }
      const term = row.terminal
      if (!term || term.exited || (info && info.terminal_id !== id)) return
      const delta = m.terminal_output_delta, packet = delta ?? m.terminal_output
      if (packet?.terminal_id === id && typeof packet.data === 'string') {
        const append = !!delta || term.mode === 'append', old = append ? term.text ?? '' : '', limit = 32768
        term.clipped = (append && !!term.clipped) || old.length + packet.data.length > limit
        term.text = (old + packet.data.slice(-limit)).slice(-limit)
        if (!delta && term.mode === 'unknown') term.partial = true
      }
      const exit = m.terminal_exit
      if (exit?.terminal_id === id) {
        term.exited = true
        if (Number.isInteger(exit.exit_code)) term.exitCode = exit.exit_code
        if (typeof exit.signal === 'string' && exit.signal.trim()) term.signal = exit.signal
      }
      if (packet?.terminal_id === id) {
        const meta = { ...m }; delete meta.terminal_output; delete meta.terminal_output_delta
        return { ...u, _meta: meta }
      }
    }
    function namedPlan(update) {
      const p = update?.sessionUpdate === 'plan_update' ? update.plan : null
      const id = update?.sessionUpdate === 'plan_removed' ? update.planId : p?.planId
      if (typeof id !== 'string' || !id.trim()) return null
      if (!p) return { id, type: 'removed' }
      if (p.type === 'markdown' && typeof p.content === 'string') return { id, type: 'markdown', content: p.content, ...(typeof p.path === 'string' && p.path && { path: p.path }) }
      if (p.type === 'items' && Array.isArray(p.entries) && p.entries.every(e => typeof e?.content === 'string' && typeof e.status === 'string')) return { id, type: 'items', entries: p.entries }
      return null
    }

    const tokenCount = n => Number.isSafeInteger(n) && n >= 0

    function contextWindow(update) {
      if (update?.sessionUpdate !== 'usage_update' || !tokenCount(update.used) || !tokenCount(update.size) || !update.size) return null
      const cost = update.cost, model = update._meta?.['_claude/model']
      return { used: update.used, size: update.size, ...(typeof model === 'string' && model.trim() && { model }), ...(Number.isFinite(cost?.amount) && cost.amount >= 0 && typeof cost.currency === 'string' && cost.currency.trim() && { cost: { amount: cost.amount, currency: cost.currency } }) }
    }

    function sessionTotals(usage) {
      if (!tokenCount(usage?.totalTokens) || !tokenCount(usage.inputTokens) || !tokenCount(usage.outputTokens)) return null
      return Object.fromEntries(['totalTokens', 'inputTokens', 'outputTokens', 'cachedReadTokens', 'cachedWriteTokens', 'thoughtTokens'].filter(k => tokenCount(usage[k])).map(k => [k, usage[k]]))
    }

    function recordWindow(rows, windows, key, event, window) {
      let row = windows.get(key)
      if (!row) {
        row = { kind: 'usage-window', seq: event.seq, turnId: event.data.turnId ?? null, replay: !!event.data.replay }
        windows.set(key, row); rows.push(row)
      }
      row.window = window; row.at = event.at
    }

    function compactionFacts(value) {
      if (!value || typeof value !== 'object') return null
      const facts = {}
      if (['automatic', 'idle', 'manual'].includes(value.trigger)) facts.trigger = value.trigger
      for (const name of ['preTokens', 'postTokens', 'durationMs']) if (Number.isSafeInteger(value[name]) && value[name] >= 0) facts[name] = value[name]
      return Object.keys(facts).length ? facts : null
    }

    function summaryPart(b, seq, index) {
      if (!b || typeof b.type !== 'string') return null
      if (b.type === 'text') return typeof b.text === 'string' ? { type: 'text', text: b.text } : null
      const r = b.type === 'resource' ? b.resource : b
      if (!r || typeof r !== 'object') return null
      const part = { type: b.type, seq, index }
      for (const key of ['mimeType', 'uri', 'name', 'description']) if (typeof r[key] === 'string') part[key] = r[key]
      if (b.type === 'resource' && typeof r.text === 'string') part.text = r.text
      return part
    }

    function foldCompaction(rows, entities, scope, event, update) {
      const id = update.compactionId, chunk = update.sessionUpdate === 'compaction_summary_chunk', sid = event.data.params?.sessionId
      if (typeof id !== 'string' || !id.trim() || typeof sid !== 'string' || !sid || (!chunk && (typeof update.status !== 'string' || !update.status.trim()))) return
      const part = chunk ? summaryPart(update.content, event.seq, -1) : null
      if (chunk && !part) return
      const key = JSON.stringify([scope, sid, id]); let row = entities.get(key)
      if (!row) {
        row = { kind: 'compaction', seq: event.seq, id, sid, status: 'in_progress', parts: [], replay: !!event.data.replay, turnId: event.data.turnId ?? null }
        rows.push(row); entities.set(key, row)
      }
      if (event.data.compactionOwner && event.data.compactionOwner !== event.data.turnId) row.late = true
      if (chunk) {
        const last = row.parts.at(-1)
        if (part.type === 'text' && last?.type === 'text') last.text += part.text
        else row.parts.push(part)
        return
      }
      row.status = update.status
      if (update.summary === null) row.parts = []
      else if (Array.isArray(update.summary)) row.parts = update.summary.map((entry, index) => summaryPart(entry, event.seq, index)).filter(Boolean)
      if (update.error === null || typeof update.error === 'string') row.error = update.error
      if (Object.hasOwn(update, '_meta')) {
        const meta = update._meta?.jetbrains?.air?.contextCompaction
        row.facts = meta?.version === 1 ? compactionFacts(meta) : null
        const parent = cliParentOf(update)
        row.cliParent = row.cliParent === undefined || row.cliParent === parent ? parent : null
      }
    }

    function noticeReceipt(event, remoteId) {
      const data = event?.data, params = data?.params, u = params?.update
      if (event?.type !== 'notification' || data?.method !== 'session/update' || typeof remoteId !== 'string' || !remoteId.trim() || params?.sessionId !== remoteId || u?.sessionUpdate !== 'notice' ||
        typeof u.title !== 'string' || !u.title.trim() || typeof u.severity !== 'string' || !u.severity.trim()) return null
      const parent = u._meta?.claudeCode?.parentToolUseId
      return { kind: 'notice', seq: event.seq, at: event.at, phase: data.turnId ? 'turn' : data.noticePhase === 'connect' || data.replay ? 'connect' : 'session',
        severity: u.severity, title: u.title, ...(typeof u.description === 'string' && u.description.trim() && { description: u.description }),
        ...(typeof parent === 'string' && parent.trim() && { cliParent: parent }) }
    }

    function timeline(events, remoteId) {
      const rows = []
      const tools = new Map()
      const plans = new Map(), compactions = new Map(), windows = new Map()
      const agyByTurn = new Map()
      const agyStateFor = turnId => {
        const key = turnId ?? null
        let state = agyByTurn.get(key)
        if (!state) { state = { launches: [], parents: new Map() }; agyByTurn.set(key, state) }
        return state
      }
      let section = 0, progressSeq = 0, connectionSeq = 0
      const supersededSeqs = new Set()
      for (const event of events) {
        if (event.type === 'turn-error' && Number.isInteger(event.data?.supersededSeq)) {
          supersededSeqs.add(event.data.supersededSeq)
        }
      }
      for (const event of events) {
        if (supersededSeqs.has(event.seq)) continue
        const data = event.data ?? {}
        const update = updateOf(event)
        const agyState = agyStateFor(data.turnId)
        const kind = update?.sessionUpdate, plan = namedPlan(update)
        const parent = cliParentOf(update) ?? resolveAgyParent(agyState.launches, agyState.parents, agySubagentIdOf(update))
        if (event.type === 'initialize') connectionSeq = event.seq
        const totals = event.type === 'turn-result' ? sessionTotals(data.usage) : null
        const role = event.type === 'user-message' ? 'user' : kind === 'agent_message_chunk' ? 'assistant' : kind === 'agent_thought_chunk' ? 'thinking' : kind === 'user_message_chunk' ? 'user' : null
        const text = update?.content?.type === 'text' ? update.content.text : null
        const previous = rows.at(-1)
        if (role || plan || kind === 'plan') section = event.seq
        if (role && parent) {
          if (role === 'thinking') continue
          const content = update.content, value = text ?? content?.resource?.text, input = role === 'user'
          if (typeof value === 'string' && previous?.kind === 'task-progress' && !previous.media && previous.input === input && previous.cliParent === parent && previous.turnId === data.turnId && previous.replay === !!data.replay && progressSeq === event.seq - 1) {
            const remaining = 16384 - previous.text.length
            previous.text += value.slice(0, remaining); if (value.length > remaining) previous.clipped = true
          } else if (value || typeof value !== 'string') rows.push({ kind: 'task-progress', seq: event.seq, cliParent: parent, turnId: data.turnId, replay: !!data.replay, input,
            ...(typeof value === 'string' ? { text: value.slice(0, 16384), clipped: value.length > 16384 } : { media: content?.mimeType || content?.type || 'content', content }) })
          progressSeq = event.seq
        } else if (role && (text !== null || event.type === 'user-message')) {
          const value = text ?? data.text ?? ''
          if (previous?.kind === 'message' && previous.role === role && previous.turnId === data.turnId && previous.replay === !!data.replay) previous.text += value
          else rows.push({ kind: 'message', seq: event.seq, at: event.at, role, text: value, replay: !!data.replay, turnId: data.turnId })
        } else if (role && update?.content) {
          rows.push({ kind: 'content', seq: event.seq, role, content: update.content, replay: !!data.replay })
        } else if (kind === 'tool_call' || kind === 'tool_call_update') {
          const key = JSON.stringify([!!data.replay, data.turnId, update.toolCallId])
          let row = tools.get(key)
          if (!row) { row = { kind: 'tool', seq: event.seq, section, turnId: data.turnId, tool: {}, replay: !!data.replay }; tools.set(key, row); rows.push(row) }
          updatePatchFrame(row, update)
          if ((update.kind ?? row.tool.kind) === 'fetch' && Array.isArray(update.content)) {
            row.webFrame = update.sessionUpdate === 'tool_call' ? 'launch' : update.status === 'failed' ? 'failure' : update.status === 'completed' || update.rawOutput != null ? 'result' : 'update'
          }
          row.tool = mergeToolUpdate(row.tool, foldTerminal(row, update) ?? update)
          if (parent) row.cliParent = row.cliParent === undefined || row.cliParent === parent ? parent : null
          const launchName = row.tool.name ?? row.tool._meta?.claudeCode?.toolName
          if (['Agent', 'Task', 'invoke_subagent'].includes(launchName)) {
            row.cliTask = true
            if (launchName === 'invoke_subagent' && row.tool.toolCallId && !agyState.launches.some(item => item.toolCallId === row.tool.toolCallId)) {
              agyState.launches.push({ toolCallId: row.tool.toolCallId, boundConvId: null })
            }
          }
        } else if (kind === 'compaction_update' || kind === 'compaction_summary_chunk') {
          foldCompaction(rows, compactions, data.replay ? ['replay', connectionSeq] : 'live', event, update)
          section = event.seq
        } else if (plan) {
          const key = JSON.stringify(['named', connectionSeq, !!data.replay, data.turnId, plan.id])
          let row = plans.get(key)
          if (!row) {
            row = { kind: 'plan', seq: event.seq, cliParent: parent, turnId: data.turnId, replay: !!data.replay }
            plans.set(key, row); rows.push(row)
          } else if (plan.type !== 'removed') {
            if (row.plan.type === 'removed') row.cliParent = parent
            else if (row.cliParent !== parent) row.cliParent = null
          }
          row.plan = plan
        } else if (kind === 'plan') {
          const key = JSON.stringify([!!data.replay, data.turnId, data.method, data.params?.toolCallId, parent])
          let row = plans.get(key)
          if (!row) { row = { kind: 'plan', seq: event.seq, entries: [], cliParent: parent, turnId: data.turnId, replay: !!data.replay }; plans.set(key, row); rows.push(row) }
          row.entries = update?.entries ?? []
        } else if (kind === 'notice') {
          const row = noticeReceipt(event, remoteId)
          if (row) { rows.push({ ...row, turnId: data.turnId ?? null }); section = event.seq }
        } else if (kind === 'usage_update') {
          const window = !parent && typeof data.params?.sessionId === 'string' && data.params.sessionId && contextWindow(update)
          if (window) recordWindow(rows, windows, JSON.stringify([connectionSeq, !!data.replay, data.turnId ?? ['event', event.seq]]), event, window)
        } else if (totals) {
          rows.push({ kind: 'usage-totals', seq: event.seq, totals, stopReason: data.stopReason })
        } else if (event.type === 'stderr') {
          if (previous?.kind === 'stderr') previous.text += data.text ?? ''
          else rows.push({ kind: 'stderr', seq: event.seq, text: data.text ?? '' })
        } else if (!MESSAGE_UPDATES.has(kind)) {
          if (event.type === 'interaction' && data.kind === 'permission' && data.params?.toolCall?.toolCallId) {
            const toolRow = tools.get(JSON.stringify([!!data.replay, data.turnId, data.params.toolCall.toolCallId]))
            if (toolRow) toolRow.tool = mergePermissionToolCall(toolRow.tool, data.params.toolCall)
          }
          rows.push({ kind: 'event', ...event })
        }
      }
      return rows
    }

    const unwrap = block => block?.type === 'content' ? block.content : block
    const plainText = block => unwrap(block)?.type === 'text' && typeof unwrap(block).text === 'string'
    const unfence = text => /^(`{3,})[^\n`]*\r?\n([\s\S]*)\r?\n\1\s*$/u.exec(text)?.[2] ?? text
    function mcpIdentity(call, approval) {
      const wireName = firstText(call.name), metaName = firstText(call._meta?.claudeCode?.toolName)
      const raw = isPlainObj(call.rawInput) && Object.keys(call.rawInput).length > 0 ? call.rawInput : isPlainObj(call.args) ? call.args : call.rawInput
      if (wireName && metaName && wireName !== metaName) return null
      const name = wireName || metaName
      const parseArgs = value => {
        if (typeof value === 'string') {
          try {
            const parsed = JSON.parse(value)
            if (isPlainObj(parsed)) return parsed
          } catch {}
        }
        return value
      }
      const unwrapProxy = (source, server, toolName, args) => {
        if (server === 'dsh_mcp' && toolName === 'call_tool' && firstText(args?.server) && firstText(args?.tool)) {
          return { source, server: args.server.trim(), name: args.tool.trim(), args: parseArgs(args.arguments) ?? {} }
        }
        return { source, server, name: toolName, args }
      }
      if (name === 'call_mcp_tool') {
        const server = firstText(raw?.ServerName, raw?.serverName, raw?.server_name, raw?.server)
        const toolName = firstText(raw?.ToolName, raw?.toolName, raw?.tool_name, raw?.tool)
        const args = parseArgs(raw?.Arguments ?? raw?.arguments ?? raw?.input ?? raw?.args)
        if (server && toolName) return unwrapProxy('antigravity', server.trim(), toolName.trim(), args)
        const titleTool = typeof call.title === 'string' ? /^MCP Tool\s+(.+)$/iu.exec(call.title.trim())?.[1]?.trim() : undefined
        const fallbackTool = toolName || titleTool
        return fallbackTool
          ? unwrapProxy('antigravity', server?.trim() || 'MCP', fallbackTool, args)
          : { source: 'antigravity', server: server?.trim() || 'MCP', name: 'call_mcp_tool', args: raw }
      }
      if ((name === 'list_resources' || name === 'read_resource') && firstText(raw?.ServerName, raw?.serverName, raw?.server_name)) {
        const server = firstText(raw?.ServerName, raw?.serverName, raw?.server_name).trim()
        const rest = isPlainObj(raw) ? { ...raw } : {}
        delete rest.ServerName; delete rest.serverName; delete rest.server_name
        return { source: 'antigravity', server, name, args: rest }
      }
      if (name) {
        if (!name.startsWith('mcp__')) return null
        const i = name.indexOf('__', 5)
        return i > 5 && firstText(name.slice(5, i)) && firstText(name.slice(i + 2)) ? unwrapProxy('claude', name.slice(5, i), name.slice(i + 2), raw) : null
      }
      if (firstText(raw?.server) && firstText(raw.tool) && Object.hasOwn(raw, 'arguments') && call.title === `Tool: ${raw.server}/${raw.tool}`)
        return { source: 'codex', server: raw.server, name: raw.tool, args: raw.arguments }
      if (raw?.variant === 'MCPTool' && firstText(raw.tool_name)) {
        const rawTool = raw.tool_name.trim()
        const sep = rawTool.indexOf('__')
        if (sep > 0 && firstText(rawTool.slice(0, sep)) && firstText(rawTool.slice(sep + 2))) {
          return { source: 'grok-build', server: rawTool.slice(0, sep), name: rawTool.slice(sep + 2), args: raw.tool_input }
        }
        return { source: 'grok-build', server: 'MCP', name: rawTool, args: raw.tool_input }
      }
      const request = raw?.request, meta = request?._meta, prefix = 'mcp_tool_call_approval_'
      if (approval && firstText(call.toolCallId) && request?.mode === 'form' && meta?.codex_approval_kind === 'mcp_tool_call' && firstText(raw.server_name) && (typeof raw.id === 'string' || Number.isSafeInteger(raw.id)) &&
        call.toolCallId === (typeof raw.id === 'string' && raw.id.startsWith(prefix) ? raw.id.slice(prefix.length) : `mcp-elicitation:${raw.id}`)) {
        return { source: 'elicitation', server: raw.server_name, name: firstText(meta.tool_title), args: meta.tool_params, displayArgs: meta.tool_params_display, connector: firstText(meta.connector_name), message: firstText(request.message) }
      }
      return null
    }
    function writeIntent(tool, input) {
      const wire = tool.name, meta = tool._meta?.claudeCode?.toolName
      const isW = v => v === 'Write' || v === 'write' || v === 'write_file' || v === 'write_to_file'
      if (tool.kind !== 'edit' || !isW(wire ?? meta) || (meta != null && !isW(meta))) return null
      const path = firstText(input.file_path, input.path, input.Path, input.target_file, input.TargetFile)
      if (!path) return null
      const content = input.content ?? input.Content ?? input.CodeContent ?? input.contents ?? input.file_text ?? input.file_content
      return { path, content: typeof content === 'string' ? content : undefined }
    }
    function toolFace(tool, terminal, approval = false) {
      const rawInput = isPlainObj(tool.rawInput) ? tool.rawInput : {}
      const carried = isPlainObj(tool.carriedInput) && Object.keys(tool.carriedInput).length > 0 ? tool.carriedInput : (!TERMINAL_TOOL_STATUS.has(tool.status) ? extractToolStartInput(tool) : null)
      const input = carried ? mergeInputFields(carried, rawInput) : rawInput
      const out = tool.rawOutput ?? {}
      const blocks = Array.isArray(tool.content) ? tool.content.filter(Boolean) : []
      const mcp = mcpIdentity(tool, approval)
      const path = !mcp && tool.kind !== 'fetch' && firstText(input.file_path, input.path, input.Path, input.filePath, input.target_file, input.notebook_path, input.AbsolutePath, input.TargetFile)
      const argv = Array.isArray(input.command) && input.command.length && input.command.every(s => typeof s === 'string') ? input.command : null
      const command = !mcp ? firstText(input.command, input.CommandLine) ?? (argv && (terminal || tool.kind === 'execute') ? JSON.stringify(argv) : undefined) : undefined
      const kind = mcp ? 'mcp' : kindIcons.has(tool.kind) ? tool.kind : blocks.some(validDiff) ? 'edit' : command ? 'execute' : 'other'
      const locations = (Array.isArray(tool.locations) ? tool.locations : []).filter(l => typeof l?.path === 'string' && l.path)
      const seen = new Set(), targets = [...locations, ...blocks.filter(validDiff).map(b => ({ path: b.path })), ...(path ? [{ path }] : [])].filter(l => {
        const key = `${l.path}:${l.line ?? ''}`
        if (seen.has(key) || (!l.line && seen.has(l.path))) return false
        seen.add(key); seen.add(l.path); return true
      })
      const query = firstText(input.pattern, input.query, input.Query, input.SearchTerm, input.glob)
      const web = kind === 'fetch' ? webAction(tool, input) : null
      const focus = mcp ? [mcp.server, mcp.name].filter(Boolean).join(' / ') : kind === 'execute' ? command : web ? firstText(web.pattern, web.url, web.queries?.join(', '), web.query, query) : kind === 'search' ? query : kind === 'think' ? firstText(input.description) : undefined
      const lastExit = tool.toolCallId && tool._meta?.terminal_exit?.terminal_id === tool.toolCallId ? tool._meta.terminal_exit : null
      let exitCode = terminal?.exitCode ?? (out.call_id == null || out.call_id === tool.toolCallId ? [out.exitCode, out.exit_code, out.return_code].find(Number.isInteger) : undefined) ?? (Number.isInteger(lastExit?.exit_code) ? lastExit.exit_code : undefined)
      if (exitCode === undefined && !mcp && kind === 'execute' && tool.status === 'failed') {
        const headText = blocks.filter(plainText).map(b => unwrap(b).text).join('\n') || (typeof out === 'string' ? out : '')
        const m = /^Exit code (-?\d+)\b/u.exec(headText.trimStart())
        if (m) exitCode = Number(m[1])
      }
      const signal = terminal?.signal ?? firstText(lastExit?.signal)
      return { kind, mcp, web, write: !mcp && writeIntent(tool, input), input, blocks, targets, command, focus, exitCode: mcp ? undefined : exitCode, signal: mcp ? undefined : signal, hasTerminal: !!terminal }
    }

    const explorationKinds = new Set(['read', 'search', 'fetch'])
    function callState(tool, face, live) {
      const out = tool.rawOutput
      if (tool.status === 'cancelled' || tool.status === 'canceled') return 'cancelled'
      if (tool.status === 'failed' || (face.exitCode !== undefined && face.exitCode !== 0) || out?.isError === true || out?.is_error === true || face.signal) return 'failed'
      if (tool.status === 'completed') return 'completed'
      return live ? (tool.status === 'in_progress' ? 'in_progress' : 'pending') : 'unfinished'
    }

    const callKey = (id, turn) => JSON.stringify([turn ?? null, id])
    function cliActivities(rows) {
      const tools = new Map(), tasks = new Map(), origin = new Map(), requests = new Map(), receiptFor = new Map()
      const keyFor = (r, id) => callKey(id, r.turnId ?? r.data?.turnId)
      const unbound = r => r.replay || r.data?.replay || (Object.hasOwn(r, 'turnId') && !r.turnId)
      for (const row of rows) if (!unbound(row) && row.tool?.toolCallId) tools.set(keyFor(row, row.tool.toolCallId), row)
      const taskFor = row => {
        let task = tasks.get(row.seq)
        if (!task) { task = { row, title: firstText(row.tool.rawInput?.description, row.tool.rawInput?.Role, row.tool.title) ?? row.tool.toolCallId, calls: 0, permissions: [] }; tasks.set(row.seq, task) }
        return task
      }
      for (const row of rows) {
        if (unbound(row)) continue
        if (row.cliTask) taskFor(row)
        const request = row.kind === 'interaction' || row.type === 'interaction'
        let id = row.cliParent
        if (request) {
          const requestCall = row.data?.params?.toolCall, call = tools.get(keyFor(row, row.toolCallId ?? requestCall?.toolCallId))
          if (call) receiptFor.set(row.seq, call.seq)
          const reported = id ?? cliParentOf(requestCall)
          id = call?.cliParent === null || (reported && call?.cliParent && reported !== call.cliParent) ? null : reported ?? call?.cliParent
        }
        if (id) {
          const parent = tools.get(keyFor(row, id))
          if (parent && parent !== row) { const task = taskFor(parent); origin.set(row.seq, task); if (row.tool) task.calls++ }
        }
        if (request) requests.set(row.id ?? row.data?.id, row.seq)
        else if (row.kind === 'answered' || row.kind === 'expired' || row.type === 'interaction-result' || row.type === 'interaction-expired') {
          const seq = requests.get(row.id ?? row.data?.id)
          if (origin.has(seq)) origin.set(row.seq, origin.get(seq))
          if (receiptFor.has(seq)) receiptFor.set(row.seq, receiptFor.get(seq))
        }
      }
      for (const [id, seq] of requests) {
        const direct = origin.get(seq), launch = tasks.get(receiptFor.get(seq))
        if (direct) direct.permissions.push(id)
        if (launch && launch !== direct) launch.permissions.push(id)
      }
      return { tasks, origin, receiptFor }
    }

    function callPermissions(rows) {
      const byCall = new Map(), byRequest = new Map()
      for (const row of rows) {
        const raw = row.data, req = row.kind === 'interaction' && row.interaction === 'permission' ? row :
          row.type === 'interaction' && raw?.kind === 'permission' ? { id: raw.id, toolCallId: raw.params?.toolCall?.toolCallId, turnId: raw.turnId } : null
        if (req?.id && req.toolCallId) {
          const key = callKey(req.toolCallId, req.turnId), list = byCall.get(key) ?? [], item = { id: req.id, label: 'permitRequested' }
          list.push(item); byCall.set(key, list); byRequest.set(req.id, item)
        } else if (row.kind === 'answered' || row.type === 'interaction-result' || row.kind === 'expired' || row.type === 'interaction-expired') {
          const data = raw ?? row, item = byRequest.get(data.id)
          if (!item) continue
          const kind = data.optionKind
          item.label = row.kind === 'expired' || row.type === 'interaction-expired' ? 'permitExpired' :
            data.automatic === 'bypass-mode' ? 'permitAutoBypass' : data.automatic === 'full-access' ? 'permitAutomatic' : ['allow_once', 'allow_always'].includes(kind) ? 'permitAllowed' : ['reject_once', 'reject_always'].includes(kind) ? 'permitDenied' : 'permitAnswered'
          item.choice = data.optionName ?? data.optionId ?? data.result?.outcome?.optionId
        }
      }
      return byCall
    }

    function projectCallRuns(rows, cwd, approvals = callPermissions(rows), tasks = new Map()) {
      const items = []
      let run, groups = 0
      for (const row of rows) {
        const tool = row.tool
        if (row.kind !== 'tool' || row.replay || row.terminal || tasks.has(row.seq) || row.cliTask || row.cliParent !== undefined || !tool?.toolCallId || !explorationKinds.has(tool.kind) || tool.status !== 'completed' || approvals.has(callKey(tool.toolCallId, row.turnId))) { items.push(row); run = null; continue }
        const face = toolFace(tool), raw = tool.rawOutput
        const rawBlocks = Array.isArray(raw) ? raw : Array.isArray(raw?.content) ? raw.content : EMPTY
        if (face.mcp || callState(tool, face, false) !== 'completed' || raw?.error || face.command || face.input.old_string !== undefined || face.input.new_string !== undefined ||
          face.blocks.some(b => !plainText(b)) || rawBlocks.some(b => !plainText(b))) { items.push(row); run = null; continue }
        if (!run || run.section !== row.section || run.turnId !== row.turnId) {
          run = { kind: 'call-run', seq: row.seq, section: row.section, turnId: row.turnId, rows: [], reads: 0, searches: 0, web: 0, paths: new Set(), last: null }
        }
        run.rows.push(row)
        if (tool.kind === 'read') { run.reads++; for (const file of face.targets) run.paths.add(file.path) }
        else if (tool.kind === 'search') run.searches++
        else run.web++
        const path = face.targets[0]?.path
        run.last = face.focus || (path && (cwd && path.startsWith(cwd + '/') ? path.slice(cwd.length + 1) : path)) || null
        if (run.rows.length === 1) items.push(row)
        else if (run.rows.length === 2) { items[items.length - 1] = run; groups++ }
      }
      return { items, groups, approvals }
    }

    function resultBody(tool, face) {
      const { blocks } = face, raw = tool.rawOutput
      const display = blocks.filter(plainText).map(b => unfence(unwrap(b).text)).join('\n')
      const rawBlocks = Array.isArray(raw) ? raw : Array.isArray(raw?.content) ? raw.content : []
      const io = [raw?.stdout, raw?.stderr].filter(x => typeof x === 'string' && x).join('\n')
      const terminalOutput = (face.kind === 'execute' || face.hasTerminal) && (raw?.call_id == null || raw.call_id === tool.toolCallId) ? firstText(raw?.aggregated_output) ?? (io || firstText(raw?.output)) : undefined
      const patchOutput = face.kind === 'edit' && raw?.call_id === tool.toolCallId && typeof raw?.success === 'boolean' && raw.changes && typeof raw.changes === 'object' ? io : undefined
      const text = terminalOutput || display || patchOutput || firstText(raw, raw?.output, raw?.content, raw?.text, raw?.error?.message, raw?.error, raw?.message) || rawBlocks.filter(plainText).map(b => unfence(unwrap(b).text)).join('\n')
      return { text, terminalOutput, display, note: terminalOutput && display && display !== text ? display : patchOutput && display && patchOutput !== text ? patchOutput : null, extras: (blocks.length ? blocks : rawBlocks).filter(b => b && !plainText(b) && !(Array.isArray(tool.content) && !blocks.length && validDiff(b))) }
    }

    function webAddress(value) {
      if (typeof value !== 'string' || !/^https?:\/\//iu.test(value) || /[\s\\\p{Cc}]/u.test(value)) return null
      try { const u = new URL(value); return u.hostname && !u.username && !u.password ? value : null } catch { return null }
    }
    const textList = value => Array.isArray(value) && value.every(v => typeof v === 'string') ? value.filter(v => v.trim()) : []
    function webAction(tool, input) {
      const name = firstText(tool.name, tool._meta?.claudeCode?.toolName), same = !tool.name || !tool._meta?.claudeCode?.toolName || tool.name === tool._meta.claudeCode.toolName
      const url = firstText(input.url, input.Url), query = firstText(input.query, input.Query, input.SearchTerm)
      const mode = same && (name === 'WebSearch' || name === 'search_web') ? 'search' : same && (name === 'WebFetch' || name === 'read_url_content') ? 'page' : 'unknown'
      const a = input.action
      if (!name && typeof input.query === 'string' && a && ['search', 'open_page', 'find_in_page'].includes(a.type)) {
        const queries = textList(a.queries)
        return { mode: a.type === 'open_page' ? 'page' : a.type === 'find_in_page' ? 'find' : 'search', url: firstText(a.url), query, queries: [...new Set([...queries, firstText(a.query)].filter(Boolean))], pattern: firstText(a.pattern) }
      }
      return { mode, url, query, prompt: same && name === 'WebFetch' ? firstText(input.prompt) : undefined,
        offset: same && name === 'WebFetch' && Number.isSafeInteger(input.offset) && input.offset >= 0 ? input.offset : undefined,
        allowed: mode === 'search' ? textList(input.allowed_domains) : [], blocked: mode === 'search' ? textList(input.blocked_domains) : [] }
    }
    // external: Claude Code WebSearch formats hits as "Title (url)".
    function webSections(text, mixed) {
      if (!text) return []
      const sections = [], lines = text.split(/\r?\n/u), seenUrls = new Set()
      for (const line of lines) {
        const trimmed = line.trim()
        if (/^Sources:?$/iu.test(trimmed) && mixed) continue
        const paren = /^(.+) \((https?:\/\/[^\s)]+)\)$/iu.exec(trimmed)
        const md = !paren ? /^(?:[-*+]\s+|\[\d+\]\s+|\d+\.\s+)?\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)(?:\s*[—:-]\s*(.*))?$/iu.exec(trimmed) : null
        const url = paren ? webAddress(paren[2]) : md ? webAddress(md[2]) : null
        if (!url && !mixed) return [{ text }]
        const last = sections.at(-1)
        if (url) {
          if (seenUrls.has(url)) continue
          seenUrls.add(url)
          const title = (paren ? paren[1] : md[1]).trim()
          const source = { title, url }
          if (last?.sources) last.sources.push(source); else sections.push({ sources: [source] })
        }
        else if (last && !last.sources) last.text += '\n' + line
        else sections.push({ text: line })
      }
      return sections
    }
    function numberedRead(text) {
      if (!text) return null
      const rawLines = text.replace(/\r?\n$/u, '').split(/\r?\n/u)
      while (rawLines.length > 0 && (/^(?:Showing lines \d+-\d+ of \d+|Partial read \(|Created At:|Completed At:)/u.test(rawLines[0].trim()) || rawLines[0].trim() === '')) {
        if (rawLines[0].trim() === '' && rawLines.length > 1 && /^\s*\d+(?:\t|→|: )/u.test(rawLines[1])) { rawLines.shift(); continue }
        if (/^(?:Showing lines \d+-\d+ of \d+|Partial read \(|Created At:|Completed At:)/u.test(rawLines[0].trim())) { rawLines.shift(); continue }
        break
      }
      while (rawLines.length > 0 && /^\[File truncated:[^\]]*\]$/u.test(rawLines[rawLines.length - 1].trim())) rawLines.pop()
      if (!rawLines.length) return null
      const rows = rawLines.map(line => /^\s*(\d+)(?:\t|→|: )(.*)$/u.exec(line))
      if (rows.some((row, i) => !row || !Number.isSafeInteger(+row[1]) || +row[1] < 1 || (i && +row[1] <= +rows[i - 1][1]))) return null
      return rows.map(row => ({ number: +row[1], text: row[2] }))
    }
    function searchResult(raw, text, input = {}) {
      const mode = raw?.mode ?? input.output_mode ?? ([true, 'true'].includes(input['-c']) ? 'count' : [true, 'true'].includes(input['-l']) ? 'files_with_matches' : undefined)
      if (mode === 'count') return null
      const paths = raw?.filenames ?? raw?.paths, listed = Array.isArray(paths) && paths.every(p => typeof p === 'string' && p.trim())
      if (mode !== 'content' && listed && (paths.length || !text)) return { kind: 'paths', paths, total: paths.length, truncated: raw.truncated === true }
      const output = mode === 'content' ? firstText(raw?.content, text) : text
      if (!output) return null
      const rawRows = output.replace(/\r?\n$/u, '').split(/\r?\n/u)
      let truncated = raw?.truncated === true
      const rows = []
      for (const line of rawRows) {
        const trimmed = line.trim()
        if (!trimmed || trimmed === '--') continue
        if (/^(?:\.\.\.|…|\[(?:truncated|more|\d+ more|results truncated)|Showing first \d+|Results truncated)/iu.test(trimmed)) { truncated = true; continue }
        rows.push(line)
      }
      if (!rows.length) return null
      if (mode === 'files_with_matches') {
        const cleanPaths = rows.map(line => line.trim()).filter(p => p && !/\s/u.test(p) && (p.includes('/') || p.includes('\\') || /\.[A-Za-z0-9]{1,10}$/u.test(p)))
        if (cleanPaths.length === rows.length) return { kind: 'paths', paths: cleanPaths, total: cleanPaths.length, truncated }
        return null
      }
      const files = new Map()
      const single = mode === 'content' && listed && paths.length === 1 && (raw.numFiles == null || raw.numFiles === 1) ? paths[0] : null
      let matchCount = 0
      for (const line of rows) {
        if (!single && mode === 'content' && /^\d+:/u.test(line)) return null
        const bare = single && /^(\d+):(.*)$/u.exec(line)
        const m = bare ? [null, single, bare[1], bare[2]] : /^(.+?):(\d+):(.*)$/u.exec(line)
        if (!m || !Number.isSafeInteger(+m[2]) || +m[2] < 1) {
          const allPaths = rows.map(r => r.trim())
          if (allPaths.every(p => p && !/\s/u.test(p) && (p.includes('/') || p.includes('\\') || /\.[A-Za-z0-9]{1,10}$/u.test(p)))) {
            return { kind: 'paths', paths: allPaths, total: allPaths.length, truncated }
          }
          return null
        }
        if (!files.has(m[1])) files.set(m[1], { path: m[1], matches: [] })
        files.get(m[1]).matches.push({ lineNumber: +m[2], line: m[3] })
        matchCount++
      }
      return { kind: 'matches', files: [...files.values()], total: matchCount, truncated }
    }
    function booleanSelectPair(choices) {
      if (!Array.isArray(choices) || choices.length !== 2) return null
      const values = choices.map(item => typeof item === 'string' ? item : item?.value ?? item?.id)
      if (values.some(item => typeof item !== 'string' || !item)) return null
      const lower = values.map(item => item.toLowerCase())
      const trueIdx = lower.findIndex(item => item === 'true' || item === 'on')
      const falseIdx = lower.findIndex(item => item === 'false' || item === 'off')
      if (trueIdx < 0 || falseIdx < 0 || trueIdx === falseIdx) return null
      return { on: values[trueIdx], off: values[falseIdx] }
    }

    const localizeModeOption = (item, t) => item?.value === 'bypass-permissions'
      ? { ...item, name: t('bypassModeName'), description: t('bypassModeDesc') }
      : item
    function configEntries(session, t) {
      const entries = []
      for (const option of session.configOptions ?? []) {
        if (!option?.id) continue
        const label = option.name ?? option.id
        const description = typeof option.description === 'string' ? option.description.trim() : ''
        if (option.type === 'boolean') entries.push({ id: option.id, label, description, category: option.category, kind: 'boolean', value: !!option.currentValue, op: value => ({ configId: option.id, value }) })
        else entries.push({ id: option.id, label, description, category: option.category, kind: 'select', value: option.currentValue ?? '',
          options: (option.options ?? []).flatMap(group => group.options ?? [group]).map(item => ({ value: item.value, label: item.name ?? String(item.value), description: typeof item.description === 'string' ? item.description.trim() : '' })),
          op: value => ({ configId: option.id, value }) })
      }
      if (!entries.some(entry => entry.category === 'mode') && session.modes?.availableModes?.length) {
        entries.push({ id: '__mode', label: t('mode'), category: 'mode', kind: 'select', value: session.modes.currentModeId ?? '',
          options: session.modes.availableModes.map(mode => ({ value: mode.id, label: mode.name ?? mode.id, description: typeof mode.description === 'string' ? mode.description.trim() : '' })), op: value => ({ modeId: value }) })
      }
      if (!entries.some(entry => entry.category === 'model') && session.models?.availableModels?.length) {
        entries.push({ id: '__model', label: t('model'), category: 'model', kind: 'select', value: session.models.currentModelId ?? '',
          options: session.models.availableModels.map(model => ({ value: model.modelId, label: model.name ?? model.modelId })), op: value => ({ modelId: value }) })
      }
      if (!entries.some(entry => entry.id === 'context')) {
        const modelId = session.configOptions?.find(o => o?.category === 'model' && o.type !== 'boolean')?.currentValue ?? session.models?.currentModelId
        const meta = modelId ? session.models?.availableModels?.find(m => m?.modelId === modelId)?._meta : null
        const fmt = n => !Number.isSafeInteger(n) || n <= 0 ? '' : n >= 1e6 && n % 1e6 === 0 ? `${n / 1e6}m` : n >= 1e6 && n % 1e5 === 0 ? `${Math.floor(n / 1e6)}.${(n % 1e6) / 1e5}m` : n % 1e3 === 0 ? `${n / 1e3}k` : ''
        const sizes = Array.isArray(meta?.contextWindows) ? [...new Set(meta.contextWindows.filter(n => fmt(n)))].toSorted((a, b) => a - b) : []
        if (sizes.length > 1) {
          const options = sizes.map(n => { const v = fmt(n); return { value: v, label: v.toUpperCase(), description: '' } })
          const live = fmt(meta.contextWindow) || fmt(meta.totalContextTokens)
          const value = options.some(o => o.value === live) ? live : options[0].value
          entries.push({ id: 'context', label: t('context'), description: '', category: 'model_config', kind: 'select', value, options, op: val => ({ configId: 'context', value: val }) })
        }
      }
      return entries
    }

      return {
        uniqueEvents,
        updateOf,
        defined,
        isPlainObj,
        TERMINAL_TOOL_STATUS,
        SHELL_TOOL_NAMES,
        SHELL_FENCE_LANGS,
        mergeInputFields,
        extractToolStartInput,
        validDiff,
        mergeToolUpdate,
        mergePermissionToolCall,
        clock,
        stamp,
        number,
        settle,
        eventLabel,
        cliParentOf,
        agySubagentIdOf,
        resolveAgyParent,
        updatePatchFrame,
        foldTerminal,
        namedPlan,
        tokenCount,
        contextWindow,
        sessionTotals,
        recordWindow,
        compactionFacts,
        summaryPart,
        foldCompaction,
        noticeReceipt,
        timeline,
        unwrap,
        plainText,
        unfence,
        mcpIdentity,
        writeIntent,
        toolFace,
        explorationKinds,
        callState,
        callKey,
        cliActivities,
        callPermissions,
        projectCallRuns,
        resultBody,
        webAddress,
        webAction,
        webSections,
        numberedRead,
        searchResult,
        booleanSelectPair,
        localizeModeOption,
        configEntries,
        fileAddressFor,
        parseLocalFileUrl,
      }
    }

    return { createFold, fileAddressFor, parseLocalFileUrl }
  },
})
