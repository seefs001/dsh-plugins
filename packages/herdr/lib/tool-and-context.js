import { randomUUID } from 'node:crypto'

export const HERDR_TOOL_NAME = 'herdr'
export const HERDR_CONTEXT_SOURCE_KIND = 'herdr-terminal-context'
export const HERDR_ACTIONS = ['list', 'run', 'read', 'send', 'keys', 'interrupt', 'wait', 'label', 'keep', 'kill']

const MENTION_RE = /@\[[^\]]*\]\(herdr-terminal:([A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)?)\)/g
const MAX_MENTIONS_PER_TURN = 4
const PRE_STEP_TIMEOUT_MS = 3500
const DEFAULT_READ_LINES = 80
const MAX_READ_LINES = 500
const MAX_SCREEN_CHARS = 12000
const MAX_MENTION_CHARS = 5000

function deepFreeze(value) {
  if (!value || typeof value !== 'object') return value
  Object.freeze(value)
  for (const key of Object.keys(value)) deepFreeze(value[key])
  return value
}

export function stripAnsi(raw) {
  if (typeof raw !== 'string' || !raw) return ''
  let out = ''
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i)
    if (code === 0x1b) {
      const next = raw.charCodeAt(i + 1)
      if (next === 0x5d) {
        i += 2
        while (i < raw.length) {
          const c = raw.charCodeAt(i)
          if (c === 0x07) break
          if (c === 0x1b && raw.charCodeAt(i + 1) === 0x5c) { i += 1; break }
          i += 1
        }
        continue
      }
      if (next === 0x5b) {
        i += 2
        while (i < raw.length) {
          const c = raw.charCodeAt(i)
          if (c >= 0x40 && c <= 0x7e) break
          i += 1
        }
        continue
      }
      if (next >= 0x40 && next <= 0x5f) {
        i += 1
        continue
      }
      continue
    }
    if (code === 0x0d) {
      if (raw.charCodeAt(i + 1) === 0x0a) i += 1
      out += '\n'
      continue
    }
    if (code === 0x09 || code === 0x0a || (code >= 0x20 && code !== 0x7f)) {
      out += raw[i]
    }
  }
  return out.trimEnd()
}

export function extractScreenText(res) {
  if (typeof res === 'string') return res
  if (!res || typeof res !== 'object') return ''
  if (typeof res.screen === 'string') return res.screen
  if (typeof res.text === 'string') return res.text
  if (typeof res.output === 'string') return res.output
  if (Array.isArray(res.lines)) return res.lines.join('\n')
  return ''
}

export function extractTerminalMentions(text) {
  if (typeof text !== 'string' || !text.includes('herdr-terminal:')) return []
  const out = []
  const seen = new Set()
  MENTION_RE.lastIndex = 0
  let m
  while ((m = MENTION_RE.exec(text)) !== null) {
    const addr = m[1]
    if (addr && !seen.has(addr)) {
      seen.add(addr)
      out.push(addr)
      if (out.length >= MAX_MENTIONS_PER_TURN) break
    }
  }
  return out
}

function clampInt(value, fallback, min, max) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, Math.round(n)))
}

function clipTail(text, maxChars) {
  if (!text || text.length <= maxChars) return { text: text || '', truncated: false }
  let start = text.length - maxChars
  const code = text.charCodeAt(start)
  if (code >= 0xdc00 && code <= 0xdfff) start += 1
  return { text: `…\n${text.slice(start)}`, truncated: true }
}

function cleanHeaderField(value) {
  return String(value ?? '').replace(/[\p{Cc}\r\n]+/gu, ' ').trim()
}

function fenceFor(body) {
  let maxRun = 2
  for (const match of body.matchAll(/`+/g)) {
    if (match[0].length > maxRun) maxRun = match[0].length
  }
  return '`'.repeat(maxRun + 1)
}

function findTerminalInSnapshot(coreClient, addr, daemonPty = null) {
  const base = coreClient.getSnapshot()
  const snap = daemonPty ? daemonPty.mergeSnapshot(base) : base
  const list = Array.isArray(snap.terminals) ? snap.terminals : []
  return list.find(t => t.address === addr) ?? list.find(t => t.name === addr) ?? null
}

function toolTarget(term) {
  if (!term) return {}
  return {
    name: term.name || term.title || term.foreground?.name || '',
    machine: term.machine || '',
    cwd: term.foreground?.cwd || term.cwd || '',
  }
}

function statusSummary(term) {
  const st = term?.status
  if (!st) return null
  const word = st.state ?? st.word ?? null
  const msg = st.msg ?? st.message ?? ''
  return word ? (msg ? `${word}: ${msg}` : word) : null
}

function formatTerminalSummary(term) {
  return {
    address: term.address,
    name: term.name ?? null,
    title: term.title || '',
    machine: term.machine || '',
    state: term.state,
    status: statusSummary(term),
    cwd: term.foreground?.cwd || term.cwd || '',
    foreground: term.foreground?.name || '',
    keep: Boolean(term.keep),
    parent: term.parent ?? null,
    labels: term.labels && typeof term.labels === 'object' ? term.labels : {},
    exit_code: term.exit_code ?? null,
    signal: term.signal ?? null,
    reason: term.reason ?? null,
  }
}

export async function readTerminalScreen(coreClient, fsProjection, addr, lines = DEFAULT_READ_LINES, maxChars = MAX_SCREEN_CHARS, daemonPty = null) {
  const clampedLines = clampInt(lines, DEFAULT_READ_LINES, 0, MAX_READ_LINES)
  const rawRes = daemonPty?.available && daemonPty.resolveTerminalTarget(addr)
    ? await daemonPty.readTerminalScreen(addr, clampedLines)
    : await coreClient.rpc('terminal.read', { terminal: addr, lines: clampedLines }, 10000)
  const clean = stripAnsi(extractScreenText(rawRes))
  const { text, truncated } = clipTail(clean, maxChars)
  const term = findTerminalInSnapshot(coreClient, addr, daemonPty)
  const screenPath = fsProjection
    ? await fsProjection.materializeScreen(term?.address || addr, clean, {
      machine: term?.machine || '',
      state: term?.state || '',
      status: statusSummary(term) || '',
      cwd: term?.foreground?.cwd || term?.cwd || '',
      foreground: term?.foreground?.name || '',
    }).catch(() => null)
    : null
  return {
    terminal: term?.address || addr,
    meta: term ? formatTerminalSummary(term) : null,
    lines: clampedLines,
    truncated,
    screenPath,
    screen: text,
  }
}

function ensureReady(coreClient, daemonPty = null) {
  const base = coreClient.getSnapshot()
  const snap = daemonPty ? daemonPty.mergeSnapshot(base) : base
  if (snap.status !== 'ready') {
    throw new Error(`herdr-core is not connected (status: ${snap.status}). Start it with "hc server start" or from the Herdr panel.`)
  }
}

function buildMentionSnapshotMessage(entries) {
  const blocks = entries.map(entry => {
    const header = [
      `Terminal ${cleanHeaderField(entry.terminal)}`,
      entry.meta?.name ? `name=${cleanHeaderField(entry.meta.name)}` : '',
      entry.meta?.machine ? `machine=${cleanHeaderField(entry.meta.machine)}` : '',
      entry.meta?.state ? `state=${cleanHeaderField(entry.meta.state)}` : '',
      entry.meta?.status ? `status=${cleanHeaderField(entry.meta.status)}` : '',
      entry.meta?.cwd ? `cwd=${cleanHeaderField(entry.meta.cwd)}` : '',
      entry.meta?.foreground ? `foreground=${cleanHeaderField(entry.meta.foreground)}` : '',
      entry.meta?.exit_code != null ? `exit_code=${cleanHeaderField(entry.meta.exit_code)}` : '',
      entry.screenPath ? `file=${cleanHeaderField(entry.screenPath)}` : '',
    ].filter(Boolean).join(' | ')
    if (entry.error) return `[${header}]\n(Unable to read screen: ${cleanHeaderField(entry.error)})`
    const body = entry.screen ? entry.screen : '(empty screen)'
    const fence = fenceFor(body)
    return `[${header}]\n${fence}text\n${body}\n${fence}`
  })
  const text = `Referenced Herdr terminal snapshot (ANSI-stripped, on demand):\n\n${blocks.join('\n\n')}`
  return deepFreeze({
    id: randomUUID(),
    role: 'user',
    content: [{ type: 'text', text }],
    source: {
      kind: HERDR_CONTEXT_SOURCE_KIND,
      form: 'snapshot',
      sections: [{ name: 'herdr', text }],
    },
  })
}

export function registerHerdrAgentIntegration(ctx, coreClient, fsProjection, daemonPty = null) {
  const disposers = []

  if (typeof ctx.on === 'function') {
    const offPreStep = ctx.on('agent/pre-step', async ({ signal }, next) => {
      const decision = await next()
      if (decision.kind === 'reject' || signal?.aborted) return decision
      if (!Array.isArray(decision.messages) || decision.messages.length === 0) return decision
      if (decision.messages.some(msg => msg?.source?.kind === HERDR_CONTEXT_SOURCE_KIND)) return decision

      const addrs = []
      const seen = new Set()
      for (const msg of decision.messages) {
        if (msg?.source?.kind !== 'user') continue
        for (const block of msg.content ?? []) {
          if (block?.type !== 'text' || typeof block.text !== 'string') continue
          for (const addr of extractTerminalMentions(block.text)) {
            if (!seen.has(addr)) {
              seen.add(addr)
              addrs.push(addr)
              if (addrs.length >= MAX_MENTIONS_PER_TURN) break
            }
          }
          if (addrs.length >= MAX_MENTIONS_PER_TURN) break
        }
        if (addrs.length >= MAX_MENTIONS_PER_TURN) break
      }
      if (addrs.length === 0) return decision
      const preSnap = daemonPty ? daemonPty.mergeSnapshot(coreClient.getSnapshot()) : coreClient.getSnapshot()
      if (preSnap.status !== 'ready') return decision

      const results = await Promise.race([
        Promise.all(addrs.map(async addr => {
          try {
            return await readTerminalScreen(coreClient, fsProjection, addr, DEFAULT_READ_LINES, MAX_MENTION_CHARS, daemonPty)
          } catch (err) {
            const term = findTerminalInSnapshot(coreClient, addr, daemonPty)
            return {
              terminal: term?.address || addr,
              meta: term ? formatTerminalSummary(term) : null,
              error: err?.message || String(err),
            }
          }
        })),
        new Promise(resolve => {
          const timer = setTimeout(() => resolve(null), PRE_STEP_TIMEOUT_MS)
          timer.unref?.()
          signal?.addEventListener('abort', () => { clearTimeout(timer); resolve(null) }, { once: true })
        }),
      ])
      if (!Array.isArray(results) || results.length === 0 || signal?.aborted) return decision

      const snapshotMsg = buildMentionSnapshotMessage(results)
      const nextMessages = [...decision.messages, snapshotMsg]
      return { ...decision, messages: nextMessages }
    })
    if (typeof offPreStep === 'function') disposers.push(offPreStep)
  }

  const registerTool = toolCtx => {
    if (!toolCtx?.tools || typeof toolCtx.tools.register !== 'function') return
    toolCtx.effect(() => toolCtx.tools.register({
      name: HERDR_TOOL_NAME,
      host: 'independent',
      description: 'Inspect and control persistent local or remote SSH terminals managed by herdr-core (hc). Use this for long-lived dev servers, interactive TUI programs, remote SSH hosts, or checking/replying to blocked background agents. Read-only terminal metadata is also projected at ~/.dsh/ro/herdr/.',
      parameters: {
        type: 'object',
        properties: {
          action: {
            type: 'string',
            enum: HERDR_ACTIONS,
            description: 'Operation: list, run, read, send, keys, interrupt, wait, label, keep, or kill.',
          },
          terminal: {
            type: 'string',
            description: 'Target terminal address or alias (e.g. t1k, web, vps/t3). Required for read, send, keys, interrupt, label, keep, kill; optional for wait.',
          },
          command: {
            type: 'string',
            description: 'Shell command line to run in a new persistent terminal (action=run). Omit to start an interactive login shell.',
          },
          argv: {
            type: 'array',
            items: { type: 'string' },
            description: 'Explicit command argv array for action=run (takes precedence over command).',
          },
          cwd: {
            type: 'string',
            description: 'Working directory for action=run. Defaults to the current session workspace for local terminals.',
          },
          machine: {
            type: 'string',
            description: 'Optional remote SSH machine alias for action=run (from ~/.dsh/ro/herdr/machines.json).',
          },
          name: {
            type: 'string',
            description: 'Optional human-readable alias for action=run.',
          },
          keep: {
            type: 'boolean',
            description: 'Keep terminal across herdr-core restarts (action=run or action=keep).',
          },
          bindSession: {
            type: 'boolean',
            description: 'Attach labels["dsh.session"] to bind a newly started terminal to the current DSH session (default true).',
          },
          labels: {
            type: 'object',
            additionalProperties: { type: 'string' },
            description: 'Key-value labels for action=run or action=label. Empty string clears a key on action=label.',
          },
          lines: {
            type: 'integer',
            minimum: 0,
            maximum: MAX_READ_LINES,
            description: 'Scrollback lines above the visible screen for action=read (default 80).',
          },
          text: {
            type: 'string',
            description: 'Text to paste and submit with Enter for action=send.',
          },
          force: {
            type: 'boolean',
            description: 'Force delivery on action=send (defaults to true automatically when target terminal is blocked).',
          },
          keys: {
            type: 'array',
            items: { type: 'string' },
            description: 'Key names for action=keys (e.g. ["ctrl+c"], ["up", "enter"], ["esc"]).',
          },
          output: {
            type: 'string',
            description: 'Substring to wait for in terminal output on action=wait.',
          },
          children: {
            type: 'string',
            enum: ['any', 'all'],
            description: 'Wait on child terminals instead of one terminal on action=wait.',
          },
          timeout: {
            type: 'integer',
            minimum: 1,
            maximum: 180,
            description: 'Timeout in seconds for action=wait (default 30, max 180).',
          },
          all: {
            type: 'boolean',
            description: 'Include finished terminals on action=list (default false).',
          },
        },
        required: ['action'],
        additionalProperties: false,
      },
      output: {
        schema: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
            action: { type: 'string' },
            terminal: { type: 'string' },
            name: { type: 'string' },
            state: { type: 'string' },
            status: { type: 'string' },
            machine: { type: 'string' },
            cwd: { type: 'string' },
            screenPath: { type: 'string' },
            screen: { type: 'string' },
            truncated: { type: 'boolean' },
            terminals: { type: 'array' },
            machines: { type: 'array' },
            result: {},
          },
          required: ['ok', 'action'],
        },
        render: (_args, value) => [{ type: 'text', text: JSON.stringify(value, null, 2) }],
      },
      isConcurrencySafe: args => args?.action === 'list' || args?.action === 'read' || args?.action === 'wait',
      timeoutMs: 190_000,
      async execute(args, exec) {
        const action = args?.action
        if (!HERDR_ACTIONS.includes(action)) {
          throw new Error(`Unsupported herdr action "${String(action)}". Expected one of: ${HERDR_ACTIONS.join(', ')}.`)
        }
        if (daemonPty?.available && action === 'list') {
          await daemonPty.refresh().catch(() => {})
        }
        ensureReady(coreClient, daemonPty)

        const session = exec?.agent?.session ?? null
        const sessionId = typeof session?.id === 'string' ? session.id : ''
        const wdSvc = ctx.get?.('workingDirectory')
        const sessionCwd = session ? (wdSvc?.get?.(session) ?? session.header?.cwd ?? '') : ''

        if (action === 'list') {
          const baseSnap = coreClient.getSnapshot()
          const snap = daemonPty ? daemonPty.mergeSnapshot(baseSnap) : baseSnap
          const includeFinished = args?.all === true
          const rows = (Array.isArray(snap.terminals) ? snap.terminals : [])
            .filter(t => includeFinished || t.state !== 'finished')
            .map(formatTerminalSummary)
          return {
            ok: true,
            action,
            terminals: rows,
            machines: Array.isArray(snap.machines) ? snap.machines : [],
            screenPath: fsProjection?.terminalsPath || '',
          }
        }

        if (action === 'run') {
          const params = {}
          if (Array.isArray(args?.argv) && args.argv.length > 0) {
            params.argv = args.argv.map(String)
          } else if (typeof args?.command === 'string' && args.command.trim()) {
            params.line = args.command
          }
          const machine = typeof args?.machine === 'string' ? args.machine.trim() : ''
          if (machine) params.on = machine
          const cwd = typeof args?.cwd === 'string' && args.cwd.trim()
            ? args.cwd.trim()
            : (!machine && typeof sessionCwd === 'string' && sessionCwd.trim() ? sessionCwd.trim() : '')
          if (cwd) params.cwd = cwd
          if (typeof args?.name === 'string' && args.name.trim()) params.name = args.name.trim()
          if (args?.keep === true) params.keep = true
          const mergedLabels = {}
          if (args?.bindSession !== false && sessionId) {
            mergedLabels['dsh.session'] = sessionId
          }
          if (args?.labels && typeof args.labels === 'object') {
            for (const [k, v] of Object.entries(args.labels)) {
              if (k && typeof v === 'string') mergedLabels[k] = v
            }
          }
          if (Object.keys(mergedLabels).length > 0) params.labels = mergedLabels

          const res = daemonPty?.available && machine && daemonPty.isDaemonMachine(machine)
            ? await daemonPty.createTerminal({ ...params, command: args?.command })
            : await coreClient.rpc('terminal.run', params)
          const id = res?.addr || res?.address || res?.terminal?.addr || res?.terminal?.address || res?.terminal?.id || (typeof res?.terminal === 'string' ? res.terminal : '') || res?.id || ''
          const addr = id && machine && !String(id).includes('/') ? `${machine}/${id}` : String(id)
          const target = toolTarget(addr ? findTerminalInSnapshot(coreClient, addr, daemonPty) : null)
          return {
            ok: true,
            action,
            terminal: addr,
            name: target.name || res?.name || res?.terminal?.name || params.name || res?.title || '',
            machine: machine || res?.machine || target.machine || '',
            cwd: res?.cwd || target.cwd || cwd || '',
            state: res?.state || 'live',
            result: res,
          }
        }

        const addr = typeof args?.terminal === 'string' ? args.terminal.trim() : ''
        if (action !== 'wait' && !addr) {
          throw new Error(`Parameter "terminal" is required for action "${action}".`)
        }
        const isDaemonTerm = Boolean(daemonPty?.available && addr && daemonPty.resolveTerminalTarget(addr))

        if (action === 'read') {
          const readRes = await readTerminalScreen(coreClient, fsProjection, addr, args?.lines, MAX_SCREEN_CHARS, daemonPty)
          return {
            ok: true,
            action,
            terminal: readRes.terminal,
            state: readRes.meta?.state || '',
            status: readRes.meta?.status || '',
            name: readRes.meta?.name || readRes.meta?.title || readRes.meta?.foreground || '',
            machine: readRes.meta?.machine || '',
            cwd: readRes.meta?.cwd || '',
            screenPath: readRes.screenPath || '',
            truncated: readRes.truncated,
            screen: readRes.screen,
          }
        }

        const existing = addr ? findTerminalInSnapshot(coreClient, addr, daemonPty) : null
        const target = { terminal: existing?.address || addr, ...toolTarget(existing) }
        if (action === 'send') {
          if (typeof args?.text !== 'string') throw new Error('Parameter "text" is required for action "send".')
          const word = existing?.status?.state ?? existing?.status?.word ?? null
          const force = typeof args?.force === 'boolean' ? args.force : (word === 'blocked' || word === 'error')
          const res = isDaemonTerm
            ? await daemonPty.writeTerminal(addr, `${args.text}\n`)
            : await coreClient.rpc('terminal.send', {
                terminal: addr,
                text: args.text,
                ...(force ? { force: true } : {}),
              })
          return { ok: true, action, ...target, result: res }
        }

        if (action === 'keys') {
          if (!Array.isArray(args?.keys) || args.keys.length === 0) {
            throw new Error('Non-empty array "keys" is required for action "keys".')
          }
          const res = isDaemonTerm
            ? await daemonPty.writeTerminal(addr, args.keys.map(String).join(''))
            : await coreClient.rpc('terminal.keys', { terminal: addr, keys: args.keys.map(String) })
          return { ok: true, action, ...target, result: res }
        }

        if (action === 'interrupt') {
          const res = isDaemonTerm
            ? await daemonPty.writeTerminal(addr, '\x03')
            : await coreClient.rpc('terminal.interrupt', { terminal: addr })
          return { ok: true, action, ...target, result: res }
        }

        if (action === 'wait') {
          const timeoutSec = clampInt(args?.timeout, 30, 1, 180)
          const params = { timeout: timeoutSec }
          if (addr) params.terminal = addr
          if (typeof args?.output === 'string' && args.output) params.output = args.output
          if (args?.children === 'any' || args?.children === 'all') params.children = args.children
          const res = await coreClient.rpc('terminal.wait', params, (timeoutSec + 10) * 1000)
          const targetAddr = addr || (typeof res?.terminal === 'string' ? res.terminal : '')
          const tail = targetAddr
            ? await readTerminalScreen(coreClient, fsProjection, targetAddr, 40, 4000).catch(() => null)
            : null
          return {
            ok: true,
            action,
            ...target,
            terminal: tail?.terminal || targetAddr,
            ...(tail?.meta ? {
              name: tail.meta.name || tail.meta.title || tail.meta.foreground || '',
              machine: tail.meta.machine,
              cwd: tail.meta.cwd,
            } : {}),
            truncated: Boolean(tail?.truncated),
            state: tail?.meta?.state || '',
            status: tail?.meta?.status || '',
            screenPath: tail?.screenPath || '',
            screen: tail?.screen || '',
            result: res,
          }
        }

        if (action === 'label') {
          if (!args?.labels || typeof args.labels !== 'object' || Object.keys(args.labels).length === 0) {
            throw new Error('Non-empty object "labels" is required for action "label".')
          }
          const res = await coreClient.rpc('terminal.label', { terminal: addr, labels: args.labels })
          return { ok: true, action, ...target, result: res }
        }

        if (action === 'keep') {
          const res = await coreClient.rpc('terminal.keep', { terminal: addr, keep: args?.keep !== false })
          return { ok: true, action, ...target, result: res }
        }

        const res = isDaemonTerm
          ? await daemonPty.killTerminal(addr)
          : await coreClient.rpc('terminal.kill', { terminal: addr })
        return { ok: true, action, ...target, result: res }
      },
    }), 'herdr: tool')
  }

  if (typeof ctx.inject === 'function') {
    ctx.inject(['tools'], registerTool)
  } else {
    registerTool(ctx)
  }

  return () => {
    for (const dispose of disposers) {
      try { dispose() } catch {}
    }
  }
}
