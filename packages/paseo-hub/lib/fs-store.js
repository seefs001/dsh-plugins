import { createHash } from 'node:crypto'
import { mkdir, readdir, readFile, rm, rmdir, stat, unlink } from 'node:fs/promises'
import { homedir } from 'node:os'
import { basename, join, relative, resolve, sep } from 'node:path'
import {
  assertRealpathWithin,
  canonicalizeNearest,
  getDshHomeDir,
  hasNulByte,
  isWithinDir,
  safePathSegment,
  writeFileAtomic,
} from './dsh-fs.js'

export const MAX_PASEO_FILE_CHARS = 1_000_000
export const MAX_BUNDLE_FILES = 100
export const MAX_BUNDLE_PATH_CHARS = 512
export const MAX_BUNDLE_TOTAL_BYTES = 5_000_000

export const PASEO_SCHEMA_CONTENT = [
  '# paseo/_SCHEMA.md (read-only)',
  '',
  'GitOps workflow (edit locally under `~/.dsh/fs/paseo/`, sync remotely via `paseo_sync` - never paste up to 1 MB YAML into tool arguments):',
  '- `triggers/<name>.yaml` [rw] - local working copy of remote trigger YAML (keep top `# revisionId: <uuid>` header)',
  '- `projects/<slug>/.paseo/...` [rw] - legacy config bundle (1-100 files, <=1,000,000 bytes/file, <=5,000,000 bytes total)',
  '- Read-only remote snapshots live at `~/.dsh/ro/paseo/status.json`, `~/.dsh/ro/paseo/trigger-schema.json`, `~/.dsh/ro/paseo/runs/<runId>/journal.jsonl`, and `~/.dsh/ro/paseo/runs/<runId>/meta.json`',
  '- Remote organization MCP endpoint (when configured): `${origin}/api/mcp`',
  '- Local daemon pairing, local runs, and local events remain in `paseo_hub` storageDomain; run secrets stay in encrypted DSH credentials (`paseo-hub/run-secrets`).',
  '',
  'Actions via `paseo_sync`:',
  '- `status` / `check`: refresh remote org/project/resource status into `~/.dsh/ro/paseo/status.json`',
  '- `pull { target?, projectSlug?, trigger?, runId? }`: fetch remote `trigger | triggers | bundle | journal | schema | all` to local files',
  '- `validate { path? | trigger? | projectSlug? }`: dry-run remote validation against local file or `.paseo/` directory',
  '- `apply { path? | trigger? | projectSlug?, expectedRevisionId? }`: install remote trigger/config using `expectedRevisionId` (defaults to `# revisionId` header; requires `toolWrites: true` AND explicit `tools/pre-execute` approval card)',
  '- `dispatch { trigger, projectSlug?, actor?, deliveryKey?, expectedVersionId?, input? }`: manual run (`projectSlug` defaults to `default`, `deliveryKey` auto-generated when omitted; requires `toolWrites: true`)',
  '- `rotate-webhook-secret { triggerId? | trigger? }`: rotate remote webhook secret (requires `toolWrites: true` AND explicit approval card)',
  '',
].join('\n')

const REVISION_HEADER_RE = /^#\s*revisionId\s*:\s*([^\s#]+)\s*$/i
const TEMP_FILE_RE = /^\..+\.tmp\.\d+\.[0-9a-f]+$/i
const JOURNAL_ARRAY_KEYS = ['entries', 'events', 'journal', 'steps', 'items']
const TERMINAL_JOURNAL_KINDS = new Set([
  'run_succeeded',
  'run_failed',
  'run_timed_out',
  'run_rejected',
  'run_canceled',
  'run_completed',
  'execution_completed',
  'execution_failed',
  'execution_canceled',
  'turn_completed',
  'turn_failed',
  'turn_canceled',
])

function expandHome(rawPath) {
  if (typeof rawPath !== 'string') return ''
  const trimmed = rawPath.trim()
  if (trimmed === '~') return homedir()
  if (trimmed.startsWith('~/') || trimmed.startsWith('~\\')) {
    return join(homedir(), trimmed.slice(2))
  }
  return trimmed
}

function shortHash(value) {
  return createHash('sha256').update(String(value)).digest('hex').slice(0, 6)
}

export function normalizeTriggerFilename(name, { forceHash = false } = {}) {
  const raw = typeof name === 'string' ? name.trim() : ''
  const stripped = raw.replace(/\.(?:ya?ml)$/i, '')
  if (!stripped) return 'trigger.yaml'
  const cleaned = safePathSegment(stripped, 'trigger')
  if (forceHash || cleaned !== stripped || stripped.length > 120) {
    const base = cleaned.slice(0, 113).replace(/-+$/u, '') || 'trigger'
    return `${base}-${shortHash(stripped)}.yaml`
  }
  return `${cleaned}.yaml`
}

export function extractTriggerYamlHeader(rawText) {
  const text = typeof rawText === 'string' ? rawText : ''
  const lines = text.split(/\r?\n/)
  let revisionId = null
  let removedIndex = -1
  let seenDocStart = false
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    if (trimmed === '') continue
    if (trimmed === '---' && !seenDocStart) {
      seenDocStart = true
      continue
    }
    if (!trimmed.startsWith('#')) break
    const match = REVISION_HEADER_RE.exec(trimmed)
    if (match) {
      revisionId = match[1]
      removedIndex = i
      break
    }
  }
  if (removedIndex < 0) return { revisionId: null, yaml: text }
  const kept = lines.filter((_, idx) => idx !== removedIndex)
  return { revisionId, yaml: kept.join('\n') }
}

export function formatTriggerYamlWithHeader(yaml, revisionId) {
  const { yaml: body } = extractTriggerYamlHeader(typeof yaml === 'string' ? yaml : '')
  const trimmedRev = typeof revisionId === 'string' ? revisionId.trim() : ''
  const bodyWithTrailing = body.length > 0 && !body.endsWith('\n') ? `${body}\n` : body
  if (!trimmedRev) return bodyWithTrailing
  return `# revisionId: ${trimmedRev}\n${bodyWithTrailing}`
}

export function normalizeBundleRelativePath(rawPath) {
  if (typeof rawPath !== 'string' || hasNulByte(rawPath)) {
    throw new Error('file.path: expected a valid relative path string')
  }
  let normalized = rawPath.trim().replaceAll('\\', '/')
  while (normalized.startsWith('./')) normalized = normalized.slice(2)
  if (!normalized || normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized)) {
    throw new Error(`file.path must be relative: ${rawPath}`)
  }
  if (normalized === '.paseo') throw new Error('file.path must reference a file inside .paseo/')
  if (normalized.startsWith('.paseo/')) normalized = normalized.slice('.paseo/'.length)
  const segments = normalized.split('/')
  if (segments.length === 0 || segments.some(seg => !seg || seg === '.' || seg === '..')) {
    throw new Error(`file.path contains invalid segment: ${rawPath}`)
  }
  const innerPath = segments.join('/')
  const apiPath = `.paseo/${innerPath}`
  if (apiPath.length > MAX_BUNDLE_PATH_CHARS) {
    throw new Error(`file.path exceeds ${MAX_BUNDLE_PATH_CHARS} characters: ${apiPath}`)
  }
  return { innerPath, apiPath }
}

function attentionSummaryFromData(data) {
  if (!data || typeof data !== 'object') return null
  for (const key of ['title', 'toolName', 'reason']) {
    const value = data[key]
    if (typeof value === 'string' && value.trim().length > 0) return value.trim()
  }
  return null
}

export function deriveJournalAttention(entries, status = null) {
  let waiting = false
  let detail = null
  for (const entry of Array.isArray(entries) ? entries : []) {
    const kind = entry?.kind
    if (kind === 'attention_requested') {
      waiting = true
      detail = attentionSummaryFromData(entry?.data)
    } else if (kind === 'attention_resolved' || TERMINAL_JOURNAL_KINDS.has(kind)) {
      waiting = false
      detail = null
    }
  }
  if (typeof status === 'string' && status && status !== 'running') {
    waiting = false
    detail = null
  }
  return { waiting, detail }
}

export function formatRunJournalJsonl(result) {
  if (Array.isArray(result)) {
    const content = result.length > 0 ? `${result.map(item => JSON.stringify(item)).join('\n')}\n` : ''
    const attention = deriveJournalAttention(result)
    return {
      content,
      entryCount: result.length,
      entries: result,
      meta: { waitingForAttention: attention.waiting, attentionDetail: attention.detail },
    }
  }
  if (result && typeof result === 'object') {
    for (const key of JOURNAL_ARRAY_KEYS) {
      if (Array.isArray(result[key])) {
        const entries = result[key]
        const attention = deriveJournalAttention(entries, result.status)
        const baseMeta = Object.fromEntries(Object.entries(result).filter(([k]) => k !== key && k !== 'origin'))
        const content = entries.length > 0 ? `${entries.map(item => JSON.stringify(item)).join('\n')}\n` : ''
        return {
          content,
          entryCount: entries.length,
          entries,
          meta: {
            ...baseMeta,
            waitingForAttention: attention.waiting,
            attentionDetail: attention.detail,
          },
        }
      }
    }
    const clean = Object.fromEntries(Object.entries(result).filter(([k]) => k !== 'origin'))
    return {
      content: `${JSON.stringify(clean)}\n`,
      entryCount: 1,
      entries: [clean],
      meta: {
        ...clean,
        waitingForAttention: false,
        attentionDetail: null,
      },
    }
  }
  return {
    content: '',
    entryCount: 0,
    entries: [],
    meta: { waitingForAttention: false, attentionDetail: null },
  }
}

export function createPaseoFsStore({ bus = null, logger = null, dshHome = getDshHomeDir() } = {}) {
  const baseHome = resolve(dshHome)
  const rwRoot = join(baseHome, 'fs', 'paseo')
  const roRoot = join(baseHome, 'ro', 'paseo')
  const triggersDir = join(rwRoot, 'triggers')
  const projectsDir = join(rwRoot, 'projects')
  const schemaFile = join(rwRoot, '_SCHEMA.md')
  const statusFile = join(roRoot, 'status.json')
  const triggerSchemaFile = join(roRoot, 'trigger-schema.json')
  const runsDir = join(roRoot, 'runs')

  let statusWriteChain = Promise.resolve()

  const initialize = async () => {
    await mkdir(triggersDir, { recursive: true })
    await mkdir(projectsDir, { recursive: true })
    await writeFileAtomic(schemaFile, PASEO_SCHEMA_CONTENT, { readOnly: true, skipIfUnchanged: true })
    const [canonicalRw, canonicalRo, canonicalSchema] = await Promise.all([
      canonicalizeNearest(rwRoot),
      canonicalizeNearest(roRoot),
      canonicalizeNearest(schemaFile),
    ])
    return { rwRoot: canonicalRw, roRoot: canonicalRo, schemaFile: canonicalSchema }
  }

  const ensureTriggerPath = async (triggerName, options = {}) => {
    const filename = normalizeTriggerFilename(triggerName, options)
    await mkdir(triggersDir, { recursive: true })
    return assertRealpathWithin(rwRoot, join(triggersDir, filename))
  }

  const writeTriggerFile = async (triggerName, yaml, revisionId = null, options = {}) => {
    if (typeof yaml !== 'string' || !yaml.trim()) {
      throw new Error('Trigger YAML must be a non-empty string')
    }
    if (yaml.length > MAX_PASEO_FILE_CHARS) {
      throw new Error(`Trigger YAML exceeds ${MAX_PASEO_FILE_CHARS} characters`)
    }
    const target = await ensureTriggerPath(triggerName, options)
    const content = formatTriggerYamlWithHeader(yaml, revisionId)
    await writeFileAtomic(target, content, { readOnly: false })
    bus?.emitChange({ mount: 'paseo', path: target })
    return target
  }

  const updateTriggerRevisionHeader = async (filePath, expectedYaml, revisionId) => {
    const target = await assertRealpathWithin(rwRoot, filePath)
    if (basename(target) === '_SCHEMA.md') {
      return { updated: false, path: target, warning: 'Skipped updating _SCHEMA.md' }
    }
    const currentRaw = await readFile(target, 'utf8')
    const current = extractTriggerYamlHeader(currentRaw)
    if (current.yaml !== expectedYaml) {
      return {
        updated: false,
        path: target,
        warning: `Local file ${target} changed while apply was in flight; skipped updating # revisionId header to ${revisionId}.`,
      }
    }
    const content = formatTriggerYamlWithHeader(current.yaml, revisionId)
    await writeFileAtomic(target, content, { readOnly: false })
    bus?.emitChange({ mount: 'paseo', path: target })
    return { updated: true, path: target }
  }

  const writeBundleFiles = async (projectSlug, files) => {
    if (typeof projectSlug !== 'string' || !projectSlug.trim()) {
      throw new Error('projectSlug: expected a non-empty string')
    }
    if (!Array.isArray(files) || files.length < 1 || files.length > MAX_BUNDLE_FILES) {
      throw new Error(`files: expected 1-${MAX_BUNDLE_FILES} configuration files`)
    }
    const safeSlug = safePathSegment(projectSlug, 'project')
    const bundleRootDir = join(projectsDir, safeSlug, '.paseo')
    await mkdir(bundleRootDir, { recursive: true })
    const canonicalBundleRoot = await assertRealpathWithin(rwRoot, bundleRootDir)
    const staged = []
    let totalBytes = 0
    for (const file of files) {
      if (!file || typeof file !== 'object') throw new Error('files: each entry must be an object')
      if (typeof file.content !== 'string') {
        throw new Error(`file.content: expected a string up to ${MAX_PASEO_FILE_CHARS} bytes`)
      }
      const bytes = Buffer.byteLength(file.content, 'utf8')
      if (bytes > MAX_PASEO_FILE_CHARS) {
        throw new Error(`file.content: exceeds ${MAX_PASEO_FILE_CHARS} bytes`)
      }
      totalBytes += bytes
      if (totalBytes > MAX_BUNDLE_TOTAL_BYTES) {
        throw new Error(`files: combined bundle exceeds the ${MAX_BUNDLE_TOTAL_BYTES}-byte limit`)
      }
      const { innerPath, apiPath } = normalizeBundleRelativePath(file.path)
      const dest = await assertRealpathWithin(canonicalBundleRoot, join(canonicalBundleRoot, innerPath))
      staged.push({ dest, apiPath, content: file.content })
    }
    const paths = []
    const writtenSet = new Set()
    for (const item of staged) {
      await writeFileAtomic(item.dest, item.content, { readOnly: false })
      const canonicalWritten = await assertRealpathWithin(canonicalBundleRoot, item.dest)
      paths.push(canonicalWritten)
      writtenSet.add(canonicalWritten)
    }
    const removeStale = async dir => {
      const entries = await readdir(dir, { withFileTypes: true })
      for (const entry of entries) {
        if (entry.name === '.DS_Store' || TEMP_FILE_RE.test(entry.name)) continue
        const full = join(dir, entry.name)
        if (entry.isDirectory()) {
          const canonicalDir = await assertRealpathWithin(canonicalBundleRoot, full)
          await removeStale(canonicalDir)
          const remaining = await readdir(canonicalDir)
          if (remaining.length === 0) await rmdir(canonicalDir).catch(() => {})
        } else {
          let canonicalFile = full
          try { canonicalFile = await assertRealpathWithin(canonicalBundleRoot, full) } catch {}
          if (!writtenSet.has(canonicalFile)) {
            await unlink(full).catch(() => {})
          }
        }
      }
    }
    await removeStale(canonicalBundleRoot)
    bus?.emitChange({ mount: 'paseo', path: canonicalBundleRoot })
    return { root: canonicalBundleRoot, paths }
  }

  const resolveLocalTarget = async ({ path: rawPath, trigger, projectSlug } = {}) => {
    for (const val of [rawPath, trigger, projectSlug]) {
      if (val !== undefined && val !== null && hasNulByte(String(val))) {
        throw new Error('Path parameter contains invalid NUL byte')
      }
    }
    const canonicalRw = await canonicalizeNearest(rwRoot)
    const canonicalProjects = await canonicalizeNearest(projectsDir)
    const canonicalTriggers = await canonicalizeNearest(triggersDir)
    let candidate = ''
    if (typeof rawPath === 'string' && rawPath.trim()) {
      candidate = expandHome(rawPath)
    } else if (typeof trigger === 'string' && trigger.trim()) {
      const yamlPath = join(triggersDir, normalizeTriggerFilename(trigger))
      try {
        await stat(yamlPath)
        candidate = yamlPath
      } catch {
        const ymlName = normalizeTriggerFilename(trigger).replace(/\.yaml$/i, '.yml')
        const ymlPath = join(triggersDir, ymlName)
        try {
          await stat(ymlPath)
          candidate = ymlPath
        } catch {
          candidate = yamlPath
        }
      }
    } else if (typeof projectSlug === 'string' && projectSlug.trim()) {
      candidate = join(projectsDir, safePathSegment(projectSlug, 'project'), '.paseo')
    } else {
      throw new Error('Specify path, trigger, or projectSlug inside ~/.dsh/fs/paseo/')
    }

    const canonical = await assertRealpathWithin(canonicalRw, candidate)
    if (
      canonical === canonicalRw
      || canonical === canonicalTriggers
      || canonical === canonicalProjects
      || basename(canonical) === '_SCHEMA.md'
    ) {
      throw new Error(`Invalid target path inside ~/.dsh/fs/paseo/: ${rawPath || trigger || projectSlug}`)
    }
    const info = await stat(canonical)
    if (info.isFile()) {
      const rel = relative(canonicalRw, canonical)
      const parts = rel.split(sep).filter(Boolean)
      if (parts.length === 2 && parts[0] === 'triggers' && /\.(?:ya?ml)$/i.test(parts[1])) {
        return { kind: 'trigger', path: canonical }
      }
      if (parts.length >= 4 && parts[0] === 'projects' && parts[2] === '.paseo') {
        const bundleRoot = await assertRealpathWithin(canonicalRw, join(canonicalProjects, parts[1], '.paseo'))
        return { kind: 'configuration', path: bundleRoot, inferredSlug: parts[1] }
      }
      throw new Error('Target file must be triggers/<name>.yaml (or .yml) or a file inside projects/<slug>/.paseo/')
    }
    if (info.isDirectory()) {
      if (!isWithinDir(canonicalProjects, canonical)) {
        throw new Error('Directory target must be projects/<slug>/.paseo inside ~/.dsh/fs/paseo/')
      }
      const relFromProjects = relative(canonicalProjects, canonical)
      const parts = relFromProjects.split(sep).filter(Boolean)
      if (parts.length === 1) {
        const nested = await assertRealpathWithin(canonicalRw, join(canonical, '.paseo'))
        const nestedInfo = await stat(nested)
        if (!nestedInfo.isDirectory()) {
          throw new Error(`Expected .paseo directory under ${canonical}`)
        }
        return { kind: 'configuration', path: nested, inferredSlug: parts[0] }
      }
      if (parts.length === 2 && parts[1] === '.paseo') {
        return { kind: 'configuration', path: canonical, inferredSlug: parts[0] }
      }
      throw new Error('Legacy configuration directory must be projects/<slug>/.paseo inside ~/.dsh/fs/paseo/')
    }
    throw new Error('Target path must be a trigger YAML file or a projects/<slug>/.paseo directory')
  }

  const readTriggerFile = async filePath => {
    const canonical = await assertRealpathWithin(rwRoot, filePath)
    if (basename(canonical) === '_SCHEMA.md') {
      throw new Error('Cannot use _SCHEMA.md as a trigger YAML file')
    }
    const rawText = await readFile(canonical, 'utf8')
    if (rawText.length > MAX_PASEO_FILE_CHARS) {
      throw new Error(`Trigger file exceeds ${MAX_PASEO_FILE_CHARS} characters: ${canonical}`)
    }
    const { revisionId, yaml } = extractTriggerYamlHeader(rawText)
    if (!yaml.trim()) {
      throw new Error(`Trigger file is empty: ${canonical}`)
    }
    return { path: canonical, rawText, revisionId, yaml }
  }

  const readBundleDirectory = async bundleRoot => {
    const canonicalBundleRoot = await assertRealpathWithin(projectsDir, bundleRoot)
    const files = []
    const visitedDirs = new Set([canonicalBundleRoot])
    let totalBytes = 0

    const walk = async currentDir => {
      const entries = await readdir(currentDir, { withFileTypes: true })
      entries.sort((a, b) => a.name.localeCompare(b.name))
      for (const entry of entries) {
        if (entry.name === '.DS_Store' || TEMP_FILE_RE.test(entry.name)) continue
        const full = join(currentDir, entry.name)
        const canonical = await assertRealpathWithin(canonicalBundleRoot, full)
        const info = entry.isSymbolicLink() ? await stat(canonical) : null
        const isDir = info ? info.isDirectory() : entry.isDirectory()
        const isFile = info ? info.isFile() : entry.isFile()
        if (isDir) {
          if (visitedDirs.has(canonical)) continue
          visitedDirs.add(canonical)
          await walk(canonical)
          continue
        }
        if (!isFile) continue
        if (files.length >= MAX_BUNDLE_FILES) {
          throw new Error(`Legacy configuration bundle exceeds the ${MAX_BUNDLE_FILES}-file limit`)
        }
        const rel = relative(canonicalBundleRoot, canonical).split(sep).join('/')
        const { apiPath } = normalizeBundleRelativePath(rel)
        const content = await readFile(canonical, 'utf8')
        const bytes = Buffer.byteLength(content, 'utf8')
        if (bytes > MAX_PASEO_FILE_CHARS) {
          throw new Error(`Configuration file ${apiPath} exceeds ${MAX_PASEO_FILE_CHARS} bytes`)
        }
        totalBytes += bytes
        if (totalBytes > MAX_BUNDLE_TOTAL_BYTES) {
          throw new Error(`Legacy configuration bundle exceeds the ${MAX_BUNDLE_TOTAL_BYTES}-byte limit`)
        }
        files.push({ path: apiPath, content })
      }
    }

    await walk(canonicalBundleRoot)
    if (files.length < 1) {
      throw new Error(`No configuration files found in ${canonicalBundleRoot}`)
    }
    files.sort((a, b) => a.path.localeCompare(b.path))
    return { path: canonicalBundleRoot, files }
  }

  const writeStatusSnapshot = (patch, { merge = false } = {}) => {
    const task = statusWriteChain.then(async () => {
      const canonicalRo = await canonicalizeNearest(roRoot)
      const target = await assertRealpathWithin(canonicalRo, statusFile)
      let base = {}
      if (merge) {
        try {
          const parsed = JSON.parse(await readFile(target, 'utf8'))
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) base = parsed
        } catch {}
      }
      const next = {
        ...base,
        version: 1,
        fetchedAt: new Date().toISOString(),
        ...patch,
      }
      await writeFileAtomic(target, `${JSON.stringify(next, null, 2)}\n`, { readOnly: true, skipIfUnchanged: true })
      return target
    })
    statusWriteChain = task.catch(error => {
      logger?.warn?.(`paseo-hub: failed to write status snapshot: ${error?.message ?? error}`)
    })
    return task
  }

  const clearStatusSnapshot = () => {
    const task = statusWriteChain.then(async () => {
      const canonicalRo = await canonicalizeNearest(roRoot)
      const target = await assertRealpathWithin(canonicalRo, statusFile)
      await rm(target, { force: true })
      return target
    })
    statusWriteChain = task.catch(error => {
      logger?.warn?.(`paseo-hub: failed to clear status snapshot: ${error?.message ?? error}`)
    })
    return task
  }

  const writeTriggerSchema = async schema => {
    const canonicalRo = await canonicalizeNearest(roRoot)
    const target = await assertRealpathWithin(canonicalRo, triggerSchemaFile)
    await writeFileAtomic(target, `${JSON.stringify(schema, null, 2)}\n`, { readOnly: true, skipIfUnchanged: true })
    return target
  }

  const writeRunJournal = async (runId, result) => {
    const safeRunId = safePathSegment(runId, 'run')
    const canonicalRo = await canonicalizeNearest(roRoot)
    const runDir = join(runsDir, safeRunId)
    const journalTarget = await assertRealpathWithin(canonicalRo, join(runDir, 'journal.jsonl'))
    const metaTarget = await assertRealpathWithin(canonicalRo, join(runDir, 'meta.json'))
    const { content, entryCount, entries } = formatRunJournalJsonl(result)
    const attention = deriveJournalAttention(entries, result?.status)
    const meta = {
      triggerRunId: typeof result?.triggerRunId === 'string' ? result.triggerRunId : runId,
      configuredTriggerName: typeof result?.configuredTriggerName === 'string' ? result.configuredTriggerName : null,
      status: typeof result?.status === 'string' ? result.status : null,
      state: typeof result?.state === 'string' ? result.state : (typeof result?.status === 'string' ? result.status : null),
      unconfirmedOutputs: Array.isArray(result?.unconfirmedOutputs) ? result.unconfirmedOutputs : [],
      waitingForAttention: attention.waiting,
      attentionDetail: attention.detail,
    }
    await writeFileAtomic(journalTarget, content, { readOnly: true })
    await writeFileAtomic(metaTarget, `${JSON.stringify(meta, null, 2)}\n`, { readOnly: true })
    return { path: journalTarget, metaPath: metaTarget, entryCount, meta }
  }

  const validateWrite = async input => {
    const candidate = input?.canonicalPath || input?.path
    if (typeof candidate !== 'string' || !candidate) return { ok: true }
    if (hasNulByte(candidate)) {
      return {
        ok: false,
        error: { code: 'invalid_path', path: candidate, hint: 'Path must not contain NUL bytes.' },
      }
    }
    let canonical
    let canonicalRw
    try {
      canonicalRw = await canonicalizeNearest(rwRoot)
      canonical = await assertRealpathWithin(canonicalRw, candidate)
    } catch {
      return {
        ok: false,
        error: {
          code: 'invalid_path',
          path: candidate,
          hint: 'Path must stay within ~/.dsh/fs/paseo/.',
        },
      }
    }
    if (basename(canonical) === '_SCHEMA.md') {
      return {
        ok: false,
        error: {
          code: 'read_only_path',
          path: canonical,
          hint: '_SCHEMA.md is read-only.',
        },
      }
    }
    if (typeof input?.afterText === 'string' && Buffer.byteLength(input.afterText, 'utf8') > MAX_PASEO_FILE_CHARS) {
      return {
        ok: false,
        error: {
          code: 'size_limit_exceeded',
          path: canonical,
          hint: `Paseo working copy files must be <= ${MAX_PASEO_FILE_CHARS} bytes.`,
        },
      }
    }
    const rel = relative(canonicalRw, canonical)
    const parts = rel.split(sep).filter(Boolean)
    if (parts.length === 2 && parts[0] === 'triggers' && /\.(?:ya?ml)$/i.test(parts[1])) {
      return { ok: true }
    }
    if (parts.length >= 4 && parts[0] === 'projects' && parts[2] === '.paseo') {
      const apiPath = `.paseo/${parts.slice(3).join('/')}`
      if (apiPath.length > MAX_BUNDLE_PATH_CHARS) {
        return {
          ok: false,
          error: {
            code: 'invalid_path',
            path: canonical,
            hint: `Legacy bundle file path must be <= ${MAX_BUNDLE_PATH_CHARS} characters.`,
          },
        }
      }
      return { ok: true }
    }
    return {
      ok: false,
      error: {
        code: 'invalid_path',
        path: canonical,
        hint: 'Write trigger files to triggers/<name>.yaml or legacy config bundles to projects/<slug>/.paseo/... (see _SCHEMA.md).',
      },
    }
  }

  const commitWrite = async input => {
    const target = input?.canonicalPath || input?.path
    bus?.emitChange({ mount: 'paseo', ...(target ? { path: target } : {}) })
    return undefined
  }

  return {
    rwRoot,
    roRoot,
    triggersDir,
    projectsDir,
    schemaFile,
    statusFile,
    triggerSchemaFile,
    runsDir,
    initialize,
    writeTriggerFile,
    updateTriggerRevisionHeader,
    writeBundleFiles,
    resolveLocalTarget,
    readTriggerFile,
    readBundleDirectory,
    writeStatusSnapshot,
    clearStatusSnapshot,
    writeTriggerSchema,
    writeRunJournal,
    validateWrite,
    commitWrite,
  }
}
