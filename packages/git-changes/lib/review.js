import { createHash } from 'node:crypto'
import { lstat, readlink } from 'node:fs/promises'
import path from 'node:path'

export class OpError extends Error {
  constructor(status, message, extra = {}) {
    super(message)
    this.status = status
    this.extra = extra
  }
}

export function digest(value) {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex')
}

function parseRaw(raw) {
  const files = new Map()
  const fields = raw.split('\0')
  for (let i = 0; i < fields.length - 1; i += 2) {
    const [before, after, oldId, newId, status] = fields[i].slice(1).split(' ')
    const file = fields[i + 1]
    if (status === 'U') throw new OpError(409, 'Resolve merge conflicts before committing')
    if (!file || file.includes('\uFFFD') || !['A', 'D', 'M', 'T'].includes(status)) {
      throw new OpError(409, 'Could not verify all Git paths')
    }
    files.set(file, {
      status,
      base: before === '000000' ? null : `${before}:${oldId}`,
      value: after === '000000' ? null : `${after}:${newId}`,
      mode: after,
    })
  }
  return files
}

async function worktreeValues(repoRoot, paths, git, options = {}) {
  const values = new Map()
  if (!paths.size) return values
  const [fileMode, format] = await Promise.all([
    git(['config', '--bool', '--get', 'core.filemode'], { allowedCodes: [0, 1] }),
    git(['rev-parse', '--show-object-format']),
  ])
  const standard = []
  const files = [...paths.keys()]
  if (options.remote) {
    const useExecMode = fileMode.stdout.trim() !== 'false'
    for (let start = 0; start < files.length; start += 32) {
      const batch = files.slice(start, start + 32)
      const modes = await Promise.all(batch.map(async file => {
        if (file.endsWith('/') || file.includes('\uFFFD')) throw new OpError(409, `Cannot verify nested repository or path: ${file}`)
        const declared = paths.get(file)
        if (declared === '120000' || declared === '100755' || declared === '100644') return declared
        const info = typeof options.statFile === 'function' ? await options.statFile(repoRoot, file, options.signal) : null
        if (info?.isSymbolicLink === true || info?.type === 'symlink' || info?.kind === 'symlink') {
          if (typeof info.linkTarget === 'string') {
            const link = Buffer.from(info.linkTarget, 'utf8')
            const id = createHash(format.stdout.trim()).update(`blob ${link.length}\0`).update(link).digest('hex')
            values.set(file, `120000:${id}`)
            return null
          }
          return '120000'
        }
        if (info && (info.isDirectory === true || info.type === 'directory' || info.kind === 'directory')) {
          throw new OpError(409, `Cannot verify non-file change: ${file}`)
        }
        const modeBits = typeof info?.mode === 'number' ? info.mode : 0
        return declared || (useExecMode && (modeBits & 0o100) ? '100755' : '100644')
      }))
      batch.forEach((file, i) => { if (modes[i]) standard.push({ file, mode: modes[i] }) })
    }
  } else {
    for (let start = 0; start < files.length; start += 32) {
      const batch = files.slice(start, start + 32)
      const modes = await Promise.all(batch.map(async file => {
        if (file.endsWith('/') || file.includes('\uFFFD')) throw new OpError(409, `Cannot verify nested repository or path: ${file}`)
        const absolute = path.join(repoRoot, file)
        const info = await lstat(absolute)
        if (info.isSymbolicLink()) {
          const link = await readlink(absolute, { encoding: 'buffer' })
          const id = createHash(format.stdout.trim()).update(`blob ${link.length}\0`).update(link).digest('hex')
          values.set(file, `120000:${id}`)
          return null
        }
        if (!info.isFile()) throw new OpError(409, `Cannot verify non-file change: ${file}`)
        const mode = paths.get(file)
        return mode || (fileMode.stdout.trim() !== 'false' && (info.mode & 0o100) ? '100755' : '100644')
      }))
      batch.forEach((file, i) => { if (modes[i]) standard.push({ file, mode: modes[i] }) })
    }
  }
  for (let start = 0; start < standard.length; start += 64) {
    const batch = standard.slice(start, start + 64)
    const hashes = await git(['hash-object', '--', ...batch.map(entry => entry.file)])
    const ids = hashes.stdout.trim().split('\n')
    if (ids.length !== batch.length || ids.some(id => !/^[a-f0-9]{40,64}$/.test(id))) {
      throw new OpError(409, 'Could not verify working tree contents')
    }
    batch.forEach(({ file, mode }, i) => values.set(file, `${mode}:${ids[i]}`))
  }
  return values
}

const RAW = ['diff', '--raw', '-z', '--no-renames', '--no-abbrev', '--no-ext-diff', '--ignore-submodules=none']

export async function readChanges(repoRoot, git, options = {}) {
  const [cached, local, others] = await Promise.all([
    git([...RAW, '--cached']),
    git(RAW),
    git(['ls-files', '--others', '--exclude-standard', '-z']),
  ])
  const staged = parseRaw(cached.stdout)
  const unstaged = parseRaw(local.stdout)
  const untracked = new Set(others.stdout.split('\0').filter(Boolean))
  const paths = new Map()
  for (const [file, change] of unstaged) {
    if (change.value) paths.set(file, change.mode)
  }
  for (const file of untracked) paths.set(file, null)
  const values = await worktreeValues(repoRoot, paths, git, options)
  const all = new Set([...staged.keys(), ...unstaged.keys(), ...untracked])
  const expected = []
  const entries = [...all].toSorted().map(file => {
    const index = staged.get(file)
    const work = unstaged.get(file)
    const base = index ? index.base : work?.base ?? null
    const next = values.get(file) ?? (work ? null : index?.value ?? null)
    if (next !== base) expected.push([file, next])
    const code = (index?.status ?? ' ') + (untracked.has(file) ? '?' : work?.status ?? ' ')
    return { path: file, code, version: digest([code, base, index?.value, next]), content: digest([base, next]) }
  })
  return { entries, stagedId: digest(expected), empty: !expected.length }
}

export async function matchesStaged(git, stagedId) {
  const [cached, local, others] = await Promise.all([
    git([...RAW, '--cached']),
    git(['diff', '--quiet', '--no-ext-diff', '--ignore-submodules=none'], { allowedCodes: [0, 1] }),
    git(['ls-files', '--others', '--exclude-standard', '-z']),
  ])
  const staged = parseRaw(cached.stdout)
  const actual = [...staged.keys()].toSorted().map(file => [file, staged.get(file).value])
  return local.exitCode === 0 && !others.stdout && digest(actual) === stagedId
}
