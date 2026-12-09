import { unlink } from 'node:fs/promises'
import { join } from 'node:path'
import { getDshFsBus, getDshHomeDir, safePathSegment, writeFileAtomic } from './dsh-fs.js'

const SYNC_DEBOUNCE_MS = 150

export function getHerdrRoRoot() {
  return join(getDshHomeDir(), 'ro', 'herdr')
}

export function resolveHerdrSchemaPath() {
  return join(getHerdrRoRoot(), '_SCHEMA.md')
}

export function safeTerminalFileName(addr) {
  return `${safePathSegment(String(addr ?? '').replace(/\//g, '__'), 'terminal')}.txt`
}

const SCHEMA_TEXT = `# Herdr Read-Only Projection

Host-authoritative snapshot of persistent local and SSH terminals managed by \`herdr-core\` (\`hc\`).
Never edit files in this directory.

## Layout

- \`terminals.json\` — Current connection status and all terminals (address, machine, state, status, cwd, foreground, title, name, parent, keep, labels, exit_code, timestamps).
- \`machines.json\` — Configured remote SSH machines and connectivity state.
- \`screens/<safeAddr>.txt\` — ANSI-stripped screen snapshots materialized on demand when read via the \`herdr\` tool or a \`@[...](herdr-terminal:<addr>)\` mention.

## Session Binding Convention

Terminals started or linked from a DSH session carry \`labels["dsh.session"] = "<sessionId>"\`.

## Controlling Terminals

Use the \`herdr\` tool (\`list\`, \`run\`, \`read\`, \`send\`, \`keys\`, \`interrupt\`, \`wait\`, \`label\`, \`keep\`, \`kill\`) or the \`hc\` CLI directly for side effects and live screen reads.
`

function projectTerminal(term) {
  return {
    address: term.address,
    machine: term.machine || '',
    state: term.state,
    lost: Boolean(term.lost),
    keep: Boolean(term.keep),
    name: term.name ?? null,
    title: term.title || '',
    cwd: term.cwd || '',
    argv: Array.isArray(term.argv) ? term.argv : [],
    foreground: term.foreground
      ? {
        name: term.foreground.name || '',
        cwd: term.foreground.cwd || '',
        pid: term.foreground.pid ?? null,
      }
      : null,
    status: term.status
      ? {
        state: term.status.state ?? term.status.word ?? null,
        kind: term.status.kind ?? null,
        msg: term.status.msg ?? term.status.message ?? null,
        app: term.status.app ?? null,
      }
      : null,
    parent: term.parent ?? null,
    labels: term.labels && typeof term.labels === 'object' ? term.labels : {},
    exit_code: term.exit_code ?? null,
    signal: term.signal ?? null,
    reason: term.reason ?? null,
    turn: term.turn ?? 0,
    created_ms: term.created_ms ?? null,
    status_ms: term.status_ms ?? null,
    finished_ms: term.finished_ms ?? null,
  }
}

export function createHerdrFsProjection(coreClient, logger) {
  const root = getHerdrRoRoot()
  const schemaFile = resolveHerdrSchemaPath()
  const terminalsPath = join(root, 'terminals.json')
  const machinesPath = join(root, 'machines.json')
  const screensDir = join(root, 'screens')

  let disposed = false
  let timer = null
  let writeTail = Promise.resolve()

  const enqueue = fn => {
    const next = writeTail.then(fn, fn)
    writeTail = next.catch(err => {
      if (!disposed) logger?.warn?.(`herdr: dsh-fs projection error: ${err?.message ?? err}`)
    })
    return next
  }

  const writeSnapshotNow = async () => {
    if (disposed) return
    const snap = coreClient.getSnapshot()
    const terminalsDoc = {
      status: snap.status,
      version: snap.version ?? null,
      socketPath: snap.socketPath ?? null,
      seq: snap.seq ?? 0,
      terminals: Array.isArray(snap.terminals) ? snap.terminals.map(projectTerminal) : [],
    }
    const machinesDoc = {
      status: snap.status,
      machines: Array.isArray(snap.machines) ? snap.machines : [],
    }
    await writeFileAtomic(terminalsPath, `${JSON.stringify(terminalsDoc, null, 2)}\n`, { skipIfUnchanged: true })
    await writeFileAtomic(machinesPath, `${JSON.stringify(machinesDoc, null, 2)}\n`, { skipIfUnchanged: true })
  }

  const scheduleSync = () => {
    if (disposed || timer !== null) return
    timer = setTimeout(() => {
      timer = null
      if (!disposed) void enqueue(writeSnapshotNow)
    }, SYNC_DEBOUNCE_MS)
    timer.unref?.()
  }

  const onState = () => { scheduleSync() }
  const onEvent = evt => {
    scheduleSync()
    if (evt?.type === 'removed' && typeof evt.terminal === 'string' && evt.terminal) {
      const target = join(screensDir, safeTerminalFileName(evt.terminal))
      void enqueue(() => unlink(target).catch(() => {}))
    }
  }

  const bus = getDshFsBus()
  const disposeMount = bus.registerMount({
    id: 'herdr',
    plugin: 'dsh-herdr',
    scope: 'global-ro',
    root,
    mode: 'ro',
    schemaFile,
    summary: 'Read-only Herdr persistent terminals and SSH machines (terminals.json, machines.json, demand-materialized screens/<safeAddr>.txt)',
  })

  void enqueue(async () => {
    await writeFileAtomic(schemaFile, SCHEMA_TEXT, { readOnly: true, skipIfUnchanged: true })
    await writeSnapshotNow()
  })

  coreClient.on('state', onState)
  coreClient.on('event', onEvent)

  async function materializeScreen(addr, plainText, meta = {}) {
    if (disposed || !addr) return null
    const filePath = join(screensDir, safeTerminalFileName(addr))
    const headerLines = [
      `# Terminal ${addr}`,
      meta.machine ? `machine: ${meta.machine}` : null,
      meta.state ? `state: ${meta.state}` : null,
      meta.status ? `status: ${meta.status}` : null,
      meta.cwd ? `cwd: ${meta.cwd}` : null,
      meta.foreground ? `foreground: ${meta.foreground}` : null,
      `captured_at: ${new Date().toISOString()}`,
      '',
    ].filter(line => line !== null)
    const body = `${headerLines.join('\n')}${plainText || ''}${plainText && !plainText.endsWith('\n') ? '\n' : ''}`
    await enqueue(() => writeFileAtomic(filePath, body, { skipIfUnchanged: true }))
    return filePath
  }

  async function flush() {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    await enqueue(writeSnapshotNow)
  }

  function dispose() {
    if (disposed) return
    disposed = true
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    coreClient.off('state', onState)
    coreClient.off('event', onEvent)
    try { disposeMount() } catch {}
  }

  return {
    root,
    schemaFile,
    terminalsPath,
    machinesPath,
    screensDir,
    materializeScreen,
    flush,
    dispose,
  }
}
