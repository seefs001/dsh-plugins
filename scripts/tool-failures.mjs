#!/usr/bin/env node
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { homedir } from 'node:os'
import { isAbsolute, join, relative, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { zstdDecompressSync } from 'node:zlib'

const { values } = parseArgs({ options: {
  date: { type: 'string', default: new Date().toLocaleDateString('sv-SE') },
  until: { type: 'string', default: '23:59:59' },
  exclude: { type: 'string', multiple: true, default: [] },
  details: { type: 'boolean' },
  help: { type: 'boolean', short: 'h' },
} })

const { date, until, exclude } = values
const start = new Date(`${date}T00:00:00`)
const end = new Date(`${date}T${until}.999`)
if (values.help || !Number.isFinite(end.getTime()) || start.toLocaleDateString('sv-SE') !== date || !/^([01]\d|2[0-3]):[0-5]\d:[0-5]\d$/.test(until)) {
  console.log(`Usage: node scripts/tool-failures.mjs [--date YYYY-MM-DD] [--until HH:MM:SS] [--exclude SESSION_ID]... [--details]
Read ~/.dsh/sessions for the current directory, by local result time (today, inclusive through --until).
Exclude exact session IDs. Nonzero exits marked expectedProbe are counted separately.
Recovery covers distinct tool errors and nonzero exits, excluding probes and cancellations.
--details includes event locations and classifications, never arguments or command output.`)
  process.exit(values.help ? 0 : 1)
}

// external: DSH session-persistence-jsonl projectKey escapes UTF-16 code units, not code points.
const slug = process.cwd().replace(/[/\\:]+/g, '-').replace(/[^A-Za-z0-9._-]/g,
  ch => `~${ch.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`).replace(/^-+/, '') || 'root'
const directory = join(homedir(), '.dsh', 'sessions', `--${slug.slice(0, 251)}--`)

const distinct = { toolError: 0, nonzero: 0, expectedProbe: 0, canceled: 0 }
const layers = {
  'tool/result': { results: 0, ...distinct },
  'tool/ptc-dispatch': { results: 0, ...distinct },
}
const locations = []
const recovery = { recovered: 0, unresolved: 0 }
const readEnoent = { total: 0, missingFindRoot: 0, suspectedEntryGuess: 0, ...recovery }

function callInfo(data) {
  let args = data.arguments
  // external: ACP serializes arguments as JSON and uses file_path for reads.
  if (typeof args === 'string') {
    try { args = JSON.parse(args) } catch { args = undefined }
  }
  const path = args?.path ?? args?.file_path
  return {
    name: data.name, expectedProbe: args?.expectedProbe, retryOf: args?.retryOf,
    path: typeof path === 'string' && path ? path : undefined,
  }
}

function classify(data, call) {
  const { message = data, meta } = data
  const text = message.content?.[0]?.text ?? ''
  if (meta?.cancelled === true || ['interrupted', 'ABORTED', 'ABORTED_BEFORE_DISPATCH'].includes(data.error?.code)) return { kind: 'canceled' }
  let code = meta?.exitCode ?? meta?.exit_code
  if (call.name === 'bash') {
    if (!Number.isInteger(code)) {
      const [status] = text.split(/\r?\n/, 1)
      if (/^(?:Command (?:was )?)?terminated by signal or canceled\.?$/i.test(status)) return { kind: 'canceled' }
      code = Number(/^Command exited with code (-?\d+)\.$/.exec(status)?.[1])
    }
    if (Number.isInteger(code) && code !== 0) {
      return { kind: (meta?.expectedProbe ?? call.expectedProbe) ? 'expectedProbe' : 'nonzero', code }
    }
  }
  if (!message.isError) {
    if (message.isError !== false || data.error || meta?.isError || meta?.signal != null) return
    // external: Bash can report isError: false for any exit status.
    if (call.name === 'bash' ? code !== 0 : code != null && code !== 0) return
    return { kind: 'success' }
  }
  const error = { kind: 'toolError', text }
  if (call.name === 'read' && (data.error?.code === 'ENOENT' || /^\s*(?:Error:\s*)?ENOENT\b/.test(text))) error.reason = 'ENOENT'
  else if (data.error?.code === 'TOOL_TIMEOUT' || /timed out|timeout/i.test(text)) error.reason = 'timeout'
  else if (/HTTP request closed/i.test(text)) error.reason = 'requestClosed'
  return error
}

function pathEvidence(call, successes) {
  if (!call.path) return {}
  if (!isAbsolute(call.path)) {
    const roots = new Map()
    for (const find of successes) {
      if (find.seq < call.started && find.paths?.has(call.path)) {
        roots.set(resolve(find.path ?? '.', call.path), find.seq)
      }
    }
    if (roots.size === 1 && !roots.has(resolve(call.path))) {
      const [[corrected, evidenceSeq]] = roots
      return { pathMisuse: 'missingFindRoot', corrected, evidenceSeq }
    }
  }

  const pkg = /^packages\/([^/]+)\/(?:src\/)?(?:index|tools)\.js$/.exec(relative(process.cwd(), call.path))?.[1]
  if (pkg) {
    const lib = resolve('packages', pkg, 'lib')
    const evidence = successes.find(s => (s.name === 'read' && s.path?.startsWith(`${lib}/`)) ||
      (s.name === 'grep' && s.path === lib && s.hasMatches))
    if (evidence) return { pathMisuse: 'suspectedEntryGuess', evidenceSeq: evidence.seq }
  }
  return {}
}

function resolution(id, failure, successes) {
  const { call, seq, time, reason } = failure
  const sameTurn = call.turn == null ? [] : successes.filter(s => s.turn === call.turn)
  const enoent = reason === 'ENOENT'
  const { pathMisuse, corrected, evidenceSeq } = enoent ? pathEvidence(call, sameTurn) : {}
  const original = enoent && call.path ? resolve(call.path) : undefined
  const detail = { pathMisuse, evidenceSeq, status: 'unresolved' }
  for (const s of sameTurn) {
    if (s.name !== call.name || !(s.started > seq && (s.step > call.step || s.time > time))) continue
    if (id && s.retryOf === id) detail.via = 'retryOf'
    else if (original && s.path === original) detail.via = 'samePath'
    else if (corrected && s.path === corrected) detail.via = 'findRoot'
    else continue
    detail.status = 'recovered'
    detail.recoveredBy = s.seq
    break
  }
  return detail
}

function scan(session, lines) {
  const calls = new Map()
  const failures = new Map()
  const successes = []
  for (const line of lines) {
    const { type, time, seq, data } = JSON.parse(line)
    if (type === 'tool/call' || type === 'tool/ptc-dispatch-start') {
      const { turn, step } = calls.get(data.rootCallId) ?? data
      calls.set(data.subCallId ?? data.callId, { ...callInfo(data), turn, step, started: seq, time })
      continue
    }
    if (!Object.hasOwn(layers, type) || time < start || time > end) continue
    layers[type].results++
    const message = data.message ?? data
    const id = message.toolCallId ?? data.subCallId
    const call = calls.get(id) ?? callInfo(data)
    const outcome = classify(data, call)
    if (!outcome) continue
    if (outcome.kind === 'success') {
      const { meta } = data
      const path = call.name === 'find' ? meta?.basePath ?? call.path : meta?.path ?? call.path
      successes.push({
        ...call, seq, retryOf: meta?.retryOf ?? call.retryOf,
        path: typeof path === 'string' && path ? resolve(path) : undefined,
        paths: call.name === 'find' && Array.isArray(meta?.paths) ? new Set(meta.paths) : undefined,
        hasMatches: meta?.files?.length > 0,
      })
      continue
    }
    layers[type][outcome.kind]++
    failures.set(id, { seq, time, call, type, tool: call.name, parent: data.parentCallId ?? data.rootCallId, ...outcome })
  }

  // external: DSH can log a parent timeout before the MCP child reports a closed request.
  for (const child of failures.values()) {
    const parent = failures.get(child.parent)
    if (!parent || parent.kind !== child.kind) continue
    if (parent.reason === 'timeout' && child.reason === 'requestClosed') {
      child.duplicateOf = parent.seq
    } else if (child.kind === 'toolError' ? child.text && parent.text.includes(child.text) : parent.code === child.code) {
      parent.duplicateOf = child.seq
    }
  }
  for (const [id, failure] of failures) {
    const { seq, type, tool, kind, reason, code, duplicateOf } = failure
    let detail
    if (duplicateOf === undefined) {
      distinct[kind]++
      if (kind === 'toolError' || kind === 'nonzero') {
        detail = resolution(id, failure, successes)
        recovery[detail.status]++
        if (reason === 'ENOENT') {
          readEnoent.total++
          readEnoent[detail.status]++
          if (detail.pathMisuse) readEnoent[detail.pathMisuse]++
        }
      }
    }
    if (values.details) locations.push({ session, seq, type, tool, kind, reason, code, duplicateOf, ...detail })
  }
}

for (const entry of readdirSync(directory, { withFileTypes: true })) {
  if (!entry.isDirectory() || exclude.includes(entry.name)) continue
  const file = join(directory, entry.name, 'session.v4.jsonl.zstd')
  const stat = statSync(file, { throwIfNoEntry: false })
  if (!stat || stat.mtimeMs < start) continue
  try {
    const [header, ...lines] = zstdDecompressSync(readFileSync(file)).toString().trimEnd().split('\n')
    const session = JSON.parse(header)
    if (session.cwd !== process.cwd() || exclude.includes(session.id)) continue
    // external: DSH forks copy the parent's events up to the last tagged seed marker.
    const cut = session.isSeeded ? lines.findLastIndex(line => {
      if (!line.includes('session/end-seed')) return false
      const { type, data } = JSON.parse(line)
      return type === 'session/end-seed' && data.inherited === true
    }) : -1
    scan(session.id, cut < 0 ? lines : lines.slice(cut + 1))
  } catch {
    throw new Error(`Cannot read DSH v4 log for session ${entry.name}`)
  }
}

console.log(JSON.stringify({
  date, until, timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  ...layers, distinct, readEnoent, recovery, locations: values.details ? locations : undefined,
}, null, 2))
