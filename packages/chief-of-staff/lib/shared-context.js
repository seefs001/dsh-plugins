import { mkdir, open, readdir, readFile, rename, stat } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { discoverDaemonExecutionHosts } from './server/remote-daemon.js'

export const EXECUTION_TARGETS = ['local_worktree', 'local_direct', 'compute_cloud', 'herdr_ssh']
export const MAX_WORKER_NOTES_IN_PROMPT = 5
export const MAX_WORKER_NOTE_PREVIEW_CHARS = 320

const cleanStr = (v, max = 240) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export function normalizeExecutionTarget(raw, fallback = null) {
  const val = cleanStr(raw, 40)
  if (EXECUTION_TARGETS.includes(val)) return val
  return fallback
}

export function buildWorkerNoteRelPath({ taskId, identifier, title }) {
  const prefix = cleanStr(identifier || taskId || 'worker', 36)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'worker'
  const slug = cleanStr(title, 48)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32)
  const stamp = new Date().toISOString().slice(0, 10)
  return slug ? `${stamp}-${prefix}-${slug}.md` : `${stamp}-${prefix}.md`
}

const WORKER_NOTE_HEAD_BYTES = 2048
const WORKER_NOTE_CONCURRENCY = 16

async function mapBounded(items, concurrency, worker) {
  if (items.length === 0) return []
  const out = Array.from({ length: items.length })
  let nextIdx = 0
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (true) {
      const idx = nextIdx
      nextIdx += 1
      if (idx >= items.length) break
      out[idx] = await worker(items[idx], idx)
    }
  })
  await Promise.all(workers)
  return out
}

async function readFileHead(fullPath, maxBytes = WORKER_NOTE_HEAD_BYTES) {
  const fh = await open(fullPath, 'r')
  try {
    const buf = Buffer.allocUnsafe(maxBytes)
    const { bytesRead } = await fh.read(buf, 0, maxBytes, 0)
    return buf.subarray(0, bytesRead).toString('utf8')
  } finally {
    await fh.close()
  }
}

export async function listWorkerNotes(workerNotesDir, { limit = 20, includeSynthesized = false } = {}) {
  const cap = Math.max(1, limit)
  const candidates = []
  let entries = []
  try {
    entries = await readdir(workerNotesDir, { withFileTypes: true })
  } catch {
    return []
  }
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue
    candidates.push({
      name: entry.name,
      path: join(workerNotesDir, entry.name),
      synthesized: false,
    })
  }
  if (includeSynthesized) {
    const synthDir = join(workerNotesDir, '_synthesized')
    try {
      const synthEntries = await readdir(synthDir, { withFileTypes: true })
      for (const entry of synthEntries) {
        if (!entry.isFile() || !entry.name.endsWith('.md')) continue
        candidates.push({
          name: `_synthesized/${entry.name}`,
          path: join(synthDir, entry.name),
          title: entry.name,
          synthesized: true,
        })
      }
    } catch {}
  }
  const statted = (await mapBounded(candidates, WORKER_NOTE_CONCURRENCY, async item => {
    try {
      const st = await stat(item.path)
      return {
        ...item,
        size: st.size,
        mtimeMs: Math.round(st.mtimeMs),
      }
    } catch {
      return null
    }
  })).filter(Boolean)
  statted.sort((a, b) => b.mtimeMs - a.mtimeMs)
  const top = statted.slice(0, cap)
  const enriched = await mapBounded(top, WORKER_NOTE_CONCURRENCY, async item => {
    if (item.synthesized) {
      return {
        name: item.name,
        path: item.path,
        size: item.size,
        mtimeMs: item.mtimeMs,
        title: item.title || item.name,
        preview: '',
        synthesized: true,
      }
    }
    try {
      const content = await readFileHead(item.path, WORKER_NOTE_HEAD_BYTES)
      const firstLine = content.split('\n').map(l => l.trim()).find(Boolean) ?? ''
      return {
        name: item.name,
        path: item.path,
        size: item.size,
        mtimeMs: item.mtimeMs,
        title: firstLine.replace(/^#+\s*/, '').slice(0, 120) || item.name,
        preview: content.trim().slice(0, MAX_WORKER_NOTE_PREVIEW_CHARS),
        synthesized: false,
      }
    } catch {
      return null
    }
  })
  return enriched.filter(Boolean)
}

export async function archiveSynthesizedWorkerNotes(workerNotesDir, fileNames = []) {
  const moved = []
  const skipped = []
  const synthDir = join(workerNotesDir, '_synthesized')
  await mkdir(synthDir, { recursive: true })
  for (const rawName of Array.isArray(fileNames) ? fileNames : []) {
    const clean = basename(cleanStr(rawName, 160))
    if (!clean || !clean.endsWith('.md') || clean.startsWith('.')) {
      skipped.push(String(rawName ?? ''))
      continue
    }
    const src = join(workerNotesDir, clean)
    const dst = join(synthDir, clean)
    try {
      await rename(src, dst)
      moved.push(clean)
    } catch {
      skipped.push(clean)
    }
  }
  return { moved, skipped }
}

export function buildDeskSharedContextPrompt({
  desk,
  wikiRoot,
  wikiPages = [],
  workerNotesDir,
  recentNotes = [],
  assignedNotePath,
  executionNote = '',
}) {
  const lines = [
    '[Desk shared context]',
    `Desk: ${desk?.name || desk?.id || 'default'} (${desk?.id || 'default'})`,
    `Shared Wiki (read-only reference): ${join(wikiRoot, 'index.md')}`,
  ]
  const topPages = Array.isArray(wikiPages)
    ? wikiPages.filter(p => p && p !== 'index.md').slice(0, 6)
    : []
  if (topPages.length > 0) {
    lines.push(`Wiki pages: ${topPages.join(', ')}`)
  }
  const topNotes = Array.isArray(recentNotes) ? recentNotes.slice(0, MAX_WORKER_NOTES_IN_PROMPT) : []
  if (topNotes.length > 0) {
    lines.push('Recent sibling worker notes (read if relevant to avoid rediscovering setup/test commands):')
    for (const note of topNotes) {
      lines.push(`- ${note.path} (${note.title})`)
    }
  }
  if (assignedNotePath) {
    lines.push(
      `Writable worker note path: ${assignedNotePath}`,
      'If you uncover reusable build/test commands, environment quirks, or subsystem gotchas, write a brief dated note there (do not write personal secrets or tokens). Nightly Wiki tidy-up will synthesize it.',
    )
  } else if (workerNotesDir) {
    lines.push(`Worker notes directory: ${workerNotesDir}`)
  }
  if (executionNote) {
    lines.push(`Execution target note: ${executionNote}`)
  }
  return lines.join('\n')
}

export async function discoverExecutionTargets({ ctx, dshHome }) {
  const targets = [
    { id: 'local_worktree', kind: 'local_worktree', label: 'Local Git Worktree', available: true, hosts: [] },
    { id: 'local_direct', kind: 'local_direct', label: 'Local Direct Workspace', available: true, hosts: [] },
  ]

  const policySvc = ctx?.get?.('execHostPolicy')
  const canBindExecHost = typeof policySvc?.setAllowedHosts === 'function'
    && typeof policySvc?.setCurrentHost === 'function'
    && typeof policySvc?.currentHost === 'function'

  const execHostEntries = []
  const execHostById = new Map()
  try {
    const execHostsSvc = ctx?.get?.('execHosts')
    const listed = typeof execHostsSvc?.list === 'function'
      ? await Promise.resolve(execHostsSvc.list())
      : (Array.isArray(execHostsSvc?.hosts) ? execHostsSvc.hosts : [])
    for (const host of Array.isArray(listed) ? listed : []) {
      const hostId = cleanStr(host?.handle ?? host?.id ?? host?.hostId, 120)
      if (!hostId || hostId === 'local' || execHostById.has(hostId)) continue
      const label = cleanStr(host?.displayName ?? host?.label ?? host?.name ?? hostId, 120)
      const rawProvider = cleanStr(host?.provider ?? host?.kind ?? '', 48).toLowerCase()
      const isSshHost = rawProvider === 'ssh'
        || hostId.startsWith('ssh:')
        || hostId.startsWith('ssh-')
      const provider = rawProvider || (hostId.startsWith('compute-') ? 'compute' : (isSshHost ? 'ssh' : 'exec-host'))
      const entry = {
        id: hostId,
        handle: hostId,
        label,
        provider,
        isSshHost,
        bindable: canBindExecHost,
        execHostHandle: hostId,
        bindingMode: canBindExecHost ? 'exec_host' : 'unmanaged',
      }
      execHostById.set(hostId, entry)
      execHostEntries.push(entry)
    }
  } catch {}

  const cloudHosts = []
  const seenCloud = new Set()
  for (const entry of execHostEntries) {
    if (entry.isSshHost) continue
    seenCloud.add(entry.id)
    cloudHosts.push({
      id: entry.id,
      handle: entry.handle,
      label: entry.label,
      provider: entry.provider,
      bindable: entry.bindable,
      execHostHandle: entry.execHostHandle,
      bindingMode: entry.bindingMode,
    })
  }

  try {
    const wsReg = ctx?.get?.('workspaceRegistry')
    const envs = wsReg?.environments && typeof wsReg.environments.list === 'function'
      ? wsReg.environments.list()
      : []
    for (const env of Array.isArray(envs) ? envs : []) {
      const envId = cleanStr(env?.id, 120)
      const hostId = cleanStr(env?.execHostId ?? env?.hostId, 120)
      if (!hostId || hostId === 'local' || seenCloud.has(hostId)) continue
      const registered = execHostById.get(hostId)
      if (registered?.isSshHost) continue
      seenCloud.add(hostId)
      const bindable = Boolean(registered?.bindable)
      cloudHosts.push({
        id: hostId,
        handle: registered?.handle ?? hostId,
        environmentId: envId || null,
        label: cleanStr(env?.name ?? registered?.label ?? hostId, 120),
        provider: registered?.provider ?? 'exec-host',
        bindable,
        execHostHandle: bindable ? registered.handle : null,
        bindingMode: bindable ? 'exec_host' : 'unmanaged',
      })
    }
  } catch {}

  const daemonHosts = discoverDaemonExecutionHosts(ctx)
  for (const dh of daemonHosts.cloudHosts) {
    if (seenCloud.has(dh.id)) continue
    seenCloud.add(dh.id)
    cloudHosts.push(dh)
  }

  targets.push({
    id: 'compute_cloud',
    kind: 'compute_cloud',
    label: 'Cloud Sandbox (dsh-compute)',
    available: cloudHosts.some(h => h.bindable),
    bindable: cloudHosts.some(h => h.bindable),
    hosts: cloudHosts,
  })

  const matchExecHostForSsh = (addr, label) => {
    const candidates = [addr, label, `ssh:${addr}`, `ssh-${addr}`]
      .filter(Boolean)
      .map(s => s.toLowerCase())
    for (const entry of execHostEntries) {
      const idLow = entry.id.toLowerCase()
      const labelLow = entry.label.toLowerCase()
      if (candidates.includes(idLow) || candidates.includes(labelLow)) return entry
    }
    return null
  }

  const sshHosts = []
  const seenSsh = new Set()
  if (dshHome) {
    try {
      const raw = await readFile(join(dshHome, 'ro', 'herdr', 'machines.json'), 'utf8')
      const parsed = JSON.parse(raw)
      const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.machines) ? parsed.machines : [])
      for (const m of list) {
        const addr = cleanStr(m?.addr ?? m?.host ?? m?.id ?? m?.name, 120)
        if (!addr || seenSsh.has(addr)) continue
        seenSsh.add(addr)
        const label = cleanStr(m?.label ?? m?.name ?? addr, 120)
        const matchedExec = matchExecHostForSsh(addr, label)
        const bindable = Boolean(matchedExec?.bindable)
        sshHosts.push({
          id: addr,
          label,
          online: m?.online !== false,
          bindable,
          execHostHandle: bindable ? matchedExec.handle : null,
          bindingMode: bindable ? 'exec_host' : 'herdr_terminal',
        })
      }
    } catch {}
  }

  for (const entry of execHostEntries) {
    if (!entry.isSshHost || seenSsh.has(entry.id)) continue
    seenSsh.add(entry.id)
    sshHosts.push({
      id: entry.id,
      handle: entry.handle,
      label: entry.label,
      online: true,
      bindable: entry.bindable,
      execHostHandle: entry.execHostHandle,
      bindingMode: entry.bindingMode,
    })
  }

  for (const dh of daemonHosts.sshHosts) {
    if (seenSsh.has(dh.id)) continue
    seenSsh.add(dh.id)
    sshHosts.push(dh)
  }

  targets.push({
    id: 'herdr_ssh',
    kind: 'herdr_ssh',
    label: 'Remote SSH (dsh-herdr)',
    available: sshHosts.length > 0,
    bindable: sshHosts.some(h => h.bindable),
    hosts: sshHosts,
  })

  return targets
}

export async function discoverDeskGithubOverviews({ dshHome, repoHints = [], limit = 24 }) {
  if (!dshHome) return []
  const ghRoot = join(dshHome, 'ro', 'github')
  const hintSet = new Set(
    (Array.isArray(repoHints) ? repoHints : [])
      .map(h => cleanStr(h, 160).toLowerCase())
      .filter(Boolean),
  )
  const found = []
  let hosts = []
  try {
    hosts = await readdir(ghRoot, { withFileTypes: true })
  } catch {
    return found
  }
  for (const hostDir of hosts) {
    if (!hostDir.isDirectory() || hostDir.name.startsWith('.')) continue
    const hostPath = join(ghRoot, hostDir.name)
    let owners = []
    try {
      owners = await readdir(hostPath, { withFileTypes: true })
    } catch {
      continue
    }
    for (const ownerDir of owners) {
      if (!ownerDir.isDirectory() || ownerDir.name.startsWith('.')) continue
      const ownerPath = join(hostPath, ownerDir.name)
      let repos = []
      try {
        repos = await readdir(ownerPath, { withFileTypes: true })
      } catch {
        continue
      }
      for (const repoDir of repos) {
        if (!repoDir.isDirectory() || repoDir.name.startsWith('.')) continue
        const repoKey = `${ownerDir.name}/${repoDir.name}`
        if (hintSet.size > 0) {
          const lowerFull = repoKey.toLowerCase()
          const lowerShort = repoDir.name.toLowerCase()
          if (!hintSet.has(lowerFull) && !hintSet.has(lowerShort)) continue
        }
        const ovPath = join(ownerPath, repoDir.name, 'overview.json')
        try {
          const parsed = JSON.parse(await readFile(ovPath, 'utf8'))
          found.push({
            host: hostDir.name,
            repoKey,
            path: ovPath,
            overview: parsed,
          })
          if (found.length >= limit) return found
        } catch {}
      }
    }
  }
  return found
}

export function extractOpenPrsFromOverviews(overviews = [], limit = 16) {
  const prs = []
  for (const entry of Array.isArray(overviews) ? overviews : []) {
    const list = Array.isArray(entry?.overview?.pullRequests) ? entry.overview.pullRequests : []
    for (const pr of list) {
      const state = cleanStr(pr?.state ?? 'OPEN', 24).toUpperCase()
      if (state && state !== 'OPEN') continue
      const num = Number.isInteger(pr?.number) ? pr.number : null
      if (num == null) continue
      const updatedMs = typeof pr.updatedAt === 'string' ? Date.parse(pr.updatedAt) : Number.NaN
      prs.push({
        repo: entry.repoKey,
        host: entry.host,
        number: num,
        title: cleanStr(pr.title, 180) || `PR #${num}`,
        url: cleanStr(pr.url, 320),
        author: cleanStr(typeof pr.author === 'string' ? pr.author : pr.author?.login, 80),
        branch: cleanStr(pr.headRefName ?? pr.head?.ref, 120),
        checksStatus: cleanStr(pr.checksStatus ?? pr.statusCheckRollup?.state ?? pr.ciState ?? '', 40),
        reviewDecision: cleanStr(pr.reviewDecision ?? '', 40),
        mergeable: cleanStr(pr.mergeable ?? '', 40),
        updatedAtMs: Number.isFinite(updatedMs) ? updatedMs : Date.now(),
      })
    }
  }
  prs.sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0))
  return prs.slice(0, limit)
}
