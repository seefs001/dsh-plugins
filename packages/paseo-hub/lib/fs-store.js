import { mkdir, readdir, readFile, stat } from 'node:fs/promises'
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

export const PASEO_SCHEMA_CONTENT = [
  '# paseo/_SCHEMA.md (read-only)',
  '',
  'GitOps workflow (edit locally under `~/.dsh/fs/paseo/`, sync remotely via `paseo_sync` - never paste up to 1 MB YAML into tool arguments):',
  '- `triggers/<name>.yaml` [rw] - local working copy of remote trigger YAML (keep top `# revisionId: <uuid>` header)',
  '- `projects/<slug>/.paseo/...` [rw] - legacy config bundle (1-100 files, <=1,000,000 chars/file)',
  '- Read-only remote snapshots live at `~/.dsh/ro/paseo/status.json` and `~/.dsh/ro/paseo/runs/<runId>/journal.jsonl`',
  '- Local daemon pairing, local runs, and local events remain in `paseo_hub` storageDomain.',
  '',
  'Actions via `paseo_sync`:',
  '- `status` / `check`: refresh remote org/project/resource status into `~/.dsh/ro/paseo/status.json`',
  '- `pull { target?, projectSlug?, trigger?, runId? }`: fetch remote trigger/bundle/journal to local files',
  '- `validate { path }`: dry-run remote validation against local file or `.paseo/` directory',
  '- `apply { path }`: install remote trigger/config using `expectedRevisionId` (requires `toolWrites: true` AND explicit `tools/pre-execute` approval card)',
  '- `dispatch { projectSlug, trigger, actor, deliveryKey, expectedVersionId?, input }`: idempotent manual run',
  '- `rotate-webhook-secret { projectSlug, trigger }`: rotate remote secret (requires `toolWrites: true` AND explicit approval card)',
  '',
].join('\n')

const REVISION_HEADER_RE = /^#\s*revisionId\s*:\s*([^\s#]+)\s*$/i
const TEMP_FILE_RE = /^\..+\.tmp\.\d+\.[0-9a-f]+$/i
const JOURNAL_ARRAY_KEYS = ['entries', 'events', 'journal', 'steps', 'items']

function expandHome(rawPath) {
  if (typeof rawPath !== 'string') return ''
  const trimmed = rawPath.trim()
  if (trimmed === '~') return homedir()
  if (trimmed.startsWith('~/') || trimmed.startsWith('~\\')) {
    return join(homedir(), trimmed.slice(2))
  }
  return trimmed
}

export function normalizeTriggerFilename(name) {
  const raw = typeof name === 'string' ? name.trim() : ''
  const stripped = raw.replace(/\.(?:ya?ml)$/i, '')
  return `${safePathSegment(stripped, 'trigger')}.yaml`
}

export function extractTriggerYamlHeader(rawText) {
  const text = typeof rawText === 'string' ? rawText : ''
  const lines = text.split(/\r?\n/)
  let revisionId = null
  let removedIndex = -1
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim()
    if (trimmed === '') continue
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

export function formatRunJournalJsonl(result) {
  if (Array.isArray(result)) {
    const content = result.length > 0 ? `${result.map(item => JSON.stringify(item)).join('\n')}\n` : ''
    return { content, entryCount: result.length, meta: {} }
  }
  if (result && typeof result === 'object') {
    for (const key of JOURNAL_ARRAY_KEYS) {
      if (Array.isArray(result[key])) {
        const entries = result[key]
        const meta = Object.fromEntries(Object.entries(result).filter(([k]) => k !== key && k !== 'origin'))
        const content = entries.length > 0 ? `${entries.map(item => JSON.stringify(item)).join('\n')}\n` : ''
        return { content, entryCount: entries.length, meta }
      }
    }
    const clean = Object.fromEntries(Object.entries(result).filter(([k]) => k !== 'origin'))
    return { content: `${JSON.stringify(clean)}\n`, entryCount: 1, meta: clean }
  }
  return { content: '', entryCount: 0, meta: {} }
}

export function createPaseoFsStore({ bus = null, logger = null, dshHome = getDshHomeDir() } = {}) {
  const baseHome = resolve(dshHome)
  const rwRoot = join(baseHome, 'fs', 'paseo')
  const roRoot = join(baseHome, 'ro', 'paseo')
  const triggersDir = join(rwRoot, 'triggers')
  const projectsDir = join(rwRoot, 'projects')
  const schemaFile = join(rwRoot, '_SCHEMA.md')
  const statusFile = join(roRoot, 'status.json')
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

  const ensureTriggerPath = async triggerName => {
    const filename = normalizeTriggerFilename(triggerName)
    await mkdir(triggersDir, { recursive: true })
    return assertRealpathWithin(rwRoot, join(triggersDir, filename))
  }

  const writeTriggerFile = async (triggerName, yaml, revisionId = null) => {
    if (typeof yaml !== 'string' || !yaml.trim()) {
      throw new Error('Trigger YAML must be a non-empty string')
    }
    if (yaml.length > MAX_PASEO_FILE_CHARS) {
      throw new Error(`Trigger YAML exceeds ${MAX_PASEO_FILE_CHARS} characters`)
    }
    const target = await ensureTriggerPath(triggerName)
    const content = formatTriggerYamlWithHeader(yaml, revisionId)
    await writeFileAtomic(target, content, { readOnly: false })
    bus?.emitChange({ mount: 'paseo', path: target })
    return target
  }

  const updateTriggerRevisionHeader = async (filePath, yaml, revisionId) => {
    const target = await assertRealpathWithin(rwRoot, filePath)
    if (basename(target) === '_SCHEMA.md') return target
    const content = formatTriggerYamlWithHeader(yaml, revisionId)
    await writeFileAtomic(target, content, { readOnly: false })
    bus?.emitChange({ mount: 'paseo', path: target })
    return target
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
    for (const file of files) {
      if (!file || typeof file !== 'object') throw new Error('files: each entry must be an object')
      if (typeof file.content !== 'string' || file.content.length > MAX_PASEO_FILE_CHARS) {
        throw new Error(`file.content: expected a string up to ${MAX_PASEO_FILE_CHARS} characters`)
      }
      const { innerPath, apiPath } = normalizeBundleRelativePath(file.path)
      const dest = await assertRealpathWithin(canonicalBundleRoot, join(canonicalBundleRoot, innerPath))
      staged.push({ dest, apiPath, content: file.content })
    }
    const paths = []
    for (const item of staged) {
      await writeFileAtomic(item.dest, item.content, { readOnly: false })
      paths.push(item.dest)
    }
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
        const stripped = trigger.trim().replace(/\.(?:ya?ml)$/i, '')
        const ymlPath = join(triggersDir, `${safePathSegment(stripped, 'trigger')}.yml`)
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
      if (isWithinDir(canonicalProjects, canonical)) {
        const relFromProjects = relative(canonicalProjects, canonical)
        const parts = relFromProjects.split(sep).filter(Boolean)
        if (parts.length >= 3 && parts[1] === '.paseo') {
          const bundleRoot = await assertRealpathWithin(canonicalRw, join(canonicalProjects, parts[0], '.paseo'))
          return { kind: 'configuration', path: bundleRoot, inferredSlug: parts[0] }
        }
      }
      return { kind: 'trigger', path: canonical }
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
        if (content.length > MAX_PASEO_FILE_CHARS) {
          throw new Error(`Configuration file ${apiPath} exceeds ${MAX_PASEO_FILE_CHARS} characters`)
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

  const writeRunJournal = async (runId, result) => {
    const safeRunId = safePathSegment(runId, 'run')
    const canonicalRo = await canonicalizeNearest(roRoot)
    const target = await assertRealpathWithin(canonicalRo, join(runsDir, safeRunId, 'journal.jsonl'))
    const { content, entryCount, meta } = formatRunJournalJsonl(result)
    await writeFileAtomic(target, content, { readOnly: true })
    return { path: target, entryCount, meta }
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
    if (typeof input?.afterText === 'string' && input.afterText.length > MAX_PASEO_FILE_CHARS) {
      return {
        ok: false,
        error: {
          code: 'size_limit_exceeded',
          path: canonical,
          hint: `Paseo working copy files must be <= ${MAX_PASEO_FILE_CHARS} characters.`,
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
    runsDir,
    initialize,
    writeTriggerFile,
    updateTriggerRevisionHeader,
    writeBundleFiles,
    resolveLocalTarget,
    readTriggerFile,
    readBundleDirectory,
    writeStatusSnapshot,
    writeRunJournal,
    validateWrite,
    commitWrite,
  }
}
