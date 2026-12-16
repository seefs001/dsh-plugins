import { chmod, readdir, readFile, rm, unlink } from 'node:fs/promises'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { assertRealpathWithin, getDshHomeDir, sha256, writeFileAtomic } from './dsh-fs.js'
import { MAX_REVISIONS } from './store.js'
import { DEFAULT_DIR } from './workspace.js'

export const CANVAS_SCHEMA_CONTENT = [
  '# canvases/_SCHEMA.md (read-only)',
  '',
  'Scope:',
  '- Governs Canvas artifacts (`*.canvas.{tsx,html,svg}`) inside the workspace only. Regular workspace files do not use this schema.',
  '',
  'Layout (relative to workspace root `<cwd>`):',
  '- `<any-subdir-up-to-depth-4>/<slug>.canvas.{tsx,html,svg}` [rw] - canvas source (default under `.dsh/canvases/`, max 50 canvases)',
  '- `.dsh/canvases/.meta/.gitignore` [ro] - contains `*` so local state/diagnostics/revisions never pollute `git status`',
  '- `.dsh/canvases/.meta/index.json` [ro] - maps relative canvas path (with extension) to its collision-free `<key>` directory',
  '- `.dsh/canvases/.meta/<key>/state.json` [ro] - persisted interactive `useCanvasState` values (`{ path, values, updatedAt }`, max 200 keys / 256 KiB)',
  '- `.dsh/canvases/.meta/<key>/diagnostics.json` [ro] - latest policy + TS check (`{ ok, kind, errorCount, diagnostics, summary, compiledAt }`)',
  '- `.dsh/canvases/.meta/<key>/revisions/` [ro] - revision snapshots (max 25 per canvas, max 120 canvases tracked)',
  '',
  'Rules:',
  '- Prefer targeted `edit` over full-file `write` on existing canvases.',
  '- After editing a `.canvas.tsx` file via `pi-tools`, host compiles synchronously on `commitWrite` and refreshes `.dsh/canvases/.meta/<key>/diagnostics.json`; look up `<key>` in `.dsh/canvases/.meta/index.json` and confirm `ok: true` and `errorCount: 0`.',
  '- For dry-run checks without modifying disk, call `tools.canvas_check({ source })` inside `codemode`.',
  '- `.canvas.tsx` supports DSH-aligned SDK primitives (`SegmentedControl`, `JsonTree`, `DetailDocument`, `DocumentLink`, `DisclosureRow`, `HoverCard`, `VirtualList`, `DockTabs`, resizable `SplitPane`, `RiskConfirmation`) and host-native overlays via `useCanvasHostBridge()` (`previewDocument`, `previewImage`, `inspectJson`, `showToast`, `confirm`).',
  '- Load the `canvas` skill before creating a new React Canvas.',
  '',
].join('\n')

export const META_GITIGNORE_CONTENT = '*\n'

const REVISION_FILE_RE = /^v(\d+)\.json$/

export function normalizeRelativeCanvasPath(relPath) {
  return String(relPath ?? '').replaceAll('\\', '/').replace(/^\.\/+/, '').replace(/^\/+/, '')
}

export function relativeCanvasPath(cwd, filePath) {
  if (typeof cwd !== 'string' || !cwd.trim() || !isAbsolute(cwd)) return ''
  const root = resolve(cwd)
  const full = isAbsolute(filePath) ? resolve(filePath) : resolve(root, filePath)
  const rel = relative(root, full)
  if (!rel || rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel)) return ''
  return normalizeRelativeCanvasPath(rel)
}

export function canvasMetaKey(relativePath) {
  const normalized = normalizeRelativeCanvasPath(relativePath)
  const hash = sha256(normalized).slice(0, 8)
  const sanitized = normalized
    .replace(/^\.dsh\/canvases\//, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^[^a-zA-Z0-9]+|[^a-zA-Z0-9]+$/g, '')
    .slice(0, 72)
  return `${sanitized || 'canvas'}--${hash}`
}

export function resolveGlobalCanvasSchemaPath() {
  return join(getDshHomeDir(), 'ro', 'canvases', '_SCHEMA.md')
}

export function resolveCanvasMetaPaths(cwd, relativePath = '') {
  const root = resolve(cwd)
  const canvasesDir = join(root, DEFAULT_DIR)
  const schemaPath = join(canvasesDir, '_SCHEMA.md')
  const metaDir = join(canvasesDir, '.meta')
  const gitignorePath = join(metaDir, '.gitignore')
  const indexPath = join(metaDir, 'index.json')
  if (!relativePath) {
    return { canvasesDir, schemaPath, metaDir, gitignorePath, indexPath }
  }
  const normalized = normalizeRelativeCanvasPath(relativePath)
  const key = canvasMetaKey(normalized)
  const keyDir = join(metaDir, key)
  return {
    canvasesDir,
    schemaPath,
    metaDir,
    gitignorePath,
    indexPath,
    relativePath: normalized,
    key,
    keyDir,
    statePath: join(keyDir, 'state.json'),
    diagnosticsPath: join(keyDir, 'diagnostics.json'),
    revisionsDir: join(keyDir, 'revisions'),
  }
}

async function readIndexMap(indexPath) {
  const out = new Map()
  try {
    const raw = await readFile(indexPath, 'utf8')
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      for (const [k, v] of Object.entries(parsed)) {
        if (typeof k === 'string' && k && typeof v === 'string' && v) {
          out.set(normalizeRelativeCanvasPath(k), v)
        }
      }
    }
  } catch {}
  return out
}

function serializeIndexMap(map) {
  const sorted = Object.fromEntries(
    [...map.entries()].toSorted((a, b) => a[0].localeCompare(b[0])),
  )
  return `${JSON.stringify(sorted, null, 2)}\n`
}

async function removeTreeSafely(targetDir) {
  if (process.platform === 'win32') {
    const walk = async dir => {
      let entries
      try {
        entries = await readdir(dir, { withFileTypes: true })
      } catch {
        return
      }
      for (const entry of entries) {
        const full = join(dir, entry.name)
        if (entry.isDirectory()) await walk(full)
        else await chmod(full, 0o644).catch(() => {})
      }
    }
    await walk(targetDir)
  }
  await rm(targetDir, { recursive: true, force: true }).catch(() => {})
}

function formatJson(value) {
  return `${JSON.stringify(value, null, 2)}\n`
}

export function createCanvasMetaWriter() {
  const chains = new Map()
  const revisionSignatures = new Map()

  const enqueue = (cwd, fn) => {
    if (typeof cwd !== 'string' || !cwd.trim() || !isAbsolute(cwd)) return Promise.resolve(null)
    const key = resolve(cwd)
    const prev = chains.get(key) ?? Promise.resolve()
    const next = prev.catch(() => {}).then(() => fn(key))
    const settled = next.finally(() => {
      if (chains.get(key) === settled) chains.delete(key)
    })
    chains.set(key, settled)
    return next
  }

  const ensureBaseUnlocked = async root => {
    const paths = resolveCanvasMetaPaths(root)
    await assertRealpathWithin(root, paths.canvasesDir)
    await assertRealpathWithin(root, paths.metaDir)
    await writeFileAtomic(paths.schemaPath, CANVAS_SCHEMA_CONTENT, { readOnly: true, skipIfUnchanged: true })
    await writeFileAtomic(paths.gitignorePath, META_GITIGNORE_CONTENT, { readOnly: true, skipIfUnchanged: true })
    return paths
  }

  const upsertIndexUnlocked = async (paths, relativePath, metaKey) => {
    const map = await readIndexMap(paths.indexPath)
    if (map.get(relativePath) === metaKey) {
      await writeFileAtomic(paths.indexPath, serializeIndexMap(map), { readOnly: true, skipIfUnchanged: true })
      return
    }
    map.set(relativePath, metaKey)
    await writeFileAtomic(paths.indexPath, serializeIndexMap(map), { readOnly: true, skipIfUnchanged: true })
  }

  const writeRevisionsUnlocked = async (root, paths, entries) => {
    const list = Array.isArray(entries) ? entries.slice(-MAX_REVISIONS) : []
    const sigKey = `${root}::${paths.relativePath}`
    const last = list[list.length - 1]
    const sig = `${list.length}:${list[0]?.revision ?? 0}:${last?.revision ?? 0}:${last?.time ?? 0}`
    if (revisionSignatures.get(sigKey) === sig) return
    await assertRealpathWithin(root, paths.revisionsDir)
    const keepFiles = new Set()
    for (const item of list) {
      if (!Number.isSafeInteger(item?.revision) || item.revision < 1) continue
      const fileName = `v${item.revision}.json`
      keepFiles.add(fileName)
      const target = join(paths.revisionsDir, fileName)
      await writeFileAtomic(target, formatJson({
        revision: item.revision,
        time: item.time ?? 0,
        reason: item.reason ?? '',
        errorCount: item.errorCount ?? 0,
        source: item.source ?? '',
      }), { readOnly: true, skipIfUnchanged: true })
    }
    let existing = []
    try {
      existing = await readdir(paths.revisionsDir)
    } catch {}
    for (const name of existing) {
      if (!REVISION_FILE_RE.test(name) || keepFiles.has(name)) continue
      const stale = join(paths.revisionsDir, name)
      if (process.platform === 'win32') await chmod(stale, 0o644).catch(() => {})
      await unlink(stale).catch(() => {})
    }
    revisionSignatures.set(sigKey, sig)
  }

  return {
    ensureGlobalSchema() {
      const schemaPath = resolveGlobalCanvasSchemaPath()
      return enqueue(dirname(schemaPath), async () => {
        await writeFileAtomic(schemaPath, CANVAS_SCHEMA_CONTENT, { readOnly: true, skipIfUnchanged: true })
        return schemaPath
      })
    },
    ensureWorkspaceMetaBase(cwd) {
      return enqueue(cwd, root => ensureBaseUnlocked(root))
    },
    syncCanvasRecord(cwd, { relativePath, diagnostics, state, revisions }) {
      const normalized = normalizeRelativeCanvasPath(relativePath)
      if (!normalized) return Promise.resolve(null)
      return enqueue(cwd, async root => {
        await ensureBaseUnlocked(root)
        const paths = resolveCanvasMetaPaths(root, normalized)
        await assertRealpathWithin(root, paths.keyDir)
        await upsertIndexUnlocked(paths, normalized, paths.key)
        if (diagnostics) {
          await writeFileAtomic(paths.diagnosticsPath, formatJson({
            ok: Boolean(diagnostics.ok),
            kind: diagnostics.kind,
            errorCount: diagnostics.errorCount,
            diagnostics: diagnostics.diagnostics,
            summary: diagnostics.summary,
            compiledAt: diagnostics.compiledAt,
          }), { readOnly: true, skipIfUnchanged: true })
        }
        if (state) {
          await writeFileAtomic(paths.statePath, formatJson({
            path: state.path,
            values: state.values ?? {},
            updatedAt: state.updatedAt ?? 0,
          }), { readOnly: true, skipIfUnchanged: true })
        }
        if (Array.isArray(revisions)) {
          await writeRevisionsUnlocked(root, paths, revisions)
        }
        return paths
      })
    },
    syncCanvasState(cwd, { relativePath, path, values, updatedAt }) {
      const normalized = normalizeRelativeCanvasPath(relativePath)
      if (!normalized) return Promise.resolve(null)
      return enqueue(cwd, async root => {
        await ensureBaseUnlocked(root)
        const paths = resolveCanvasMetaPaths(root, normalized)
        await assertRealpathWithin(root, paths.keyDir)
        await upsertIndexUnlocked(paths, normalized, paths.key)
        await writeFileAtomic(paths.statePath, formatJson({
          path,
          values: values ?? {},
          updatedAt: updatedAt ?? 0,
        }), { readOnly: true, skipIfUnchanged: true })
        return paths
      })
    },
    removeCanvasMeta(cwd, relativePath) {
      const normalized = normalizeRelativeCanvasPath(relativePath)
      if (!normalized) return Promise.resolve(null)
      return enqueue(cwd, async root => {
        revisionSignatures.delete(`${root}::${normalized}`)
        const paths = resolveCanvasMetaPaths(root, normalized)
        await assertRealpathWithin(root, paths.metaDir)
        const map = await readIndexMap(paths.indexPath)
        const existingKey = map.get(normalized) ?? paths.key
        const removed = map.delete(normalized)
        if (removed) {
          await writeFileAtomic(paths.indexPath, serializeIndexMap(map), { readOnly: true, skipIfUnchanged: true })
        }
        const keyDir = join(paths.metaDir, existingKey)
        await assertRealpathWithin(paths.metaDir, keyDir)
        await removeTreeSafely(keyDir)
        if (existingKey !== paths.key) {
          await assertRealpathWithin(paths.metaDir, paths.keyDir)
          await removeTreeSafely(paths.keyDir)
        }
        return paths
      })
    },
    pruneMissingIndexEntries(cwd, existsFn) {
      return enqueue(cwd, async root => {
        const paths = resolveCanvasMetaPaths(root)
        const map = await readIndexMap(paths.indexPath)
        if (map.size === 0) return false
        let changed = false
        for (const [relPath, key] of map.entries()) {
          const stillExists = await existsFn(relPath)
          if (stillExists) continue
          map.delete(relPath)
          revisionSignatures.delete(`${root}::${relPath}`)
          const keyDir = join(paths.metaDir, key)
          try {
            await assertRealpathWithin(paths.metaDir, keyDir)
            await removeTreeSafely(keyDir)
          } catch {}
          changed = true
        }
        if (changed) {
          await writeFileAtomic(paths.indexPath, serializeIndexMap(map), { readOnly: true, skipIfUnchanged: true })
        }
        return changed
      })
    },
    clearSignature(cwd, relativePath) {
      if (typeof cwd !== 'string' || !cwd.trim()) return
      revisionSignatures.delete(`${resolve(cwd)}::${normalizeRelativeCanvasPath(relativePath)}`)
    },
    async drain() {
      await Promise.allSettled(chains.values())
    },
  }
}
