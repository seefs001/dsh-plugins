import { createHmac, randomBytes } from 'node:crypto'
import { domainHasGlobal, domainTableNames, domainVersion } from './catalog.js'
import { BackupError } from './crypto.js'
import { isPlainObject } from './diff.js'
import { sha256Hex } from './merge-files.js'

const key = randomBytes(32)
const digest = value => createHmac('sha256', key).update(JSON.stringify(value)).digest('hex')
export const reviewId = (ctx, bundle, mode, credentials) => digest([ctx.profileContext.name, bundle, mode, credentials])
export const configHash = (entry, current, inherited) => digest([entry.options.name, current, inherited])
export const domainHash = state => digest([state.version, state.hasGlobal, state.global, state.tables])

export function domainState(live, item) {
  const available = new Set(domainTableNames(live))
  const hasGlobal = Boolean(item.hasGlobal && domainHasGlobal(live))
  const tables = {}
  for (const [name, records] of Object.entries(isPlainObject(item.tables) ? item.tables : {})) {
    if (available.has(name) && isPlainObject(records)) tables[name] = structuredClone(Object.fromEntries(live.table(name).entries()))
  }
  return { version: domainVersion(live), hasGlobal, global: hasGlobal ? live.global.get() : undefined, tables }
}

const categories = [
  ['config', 'configs', 'id'], ['domain', 'domains', 'name'], ['homeFile', 'homeFiles', 'id'],
  ['dshFs', 'dshFs', 'relPath'], ['credential', 'credentials', 'id'],
]

export function indexBundle(bundle) {
  const index = new Map()
  for (const [kind, group, field] of categories) {
    for (const row of Array.isArray(bundle[group]) ? bundle[group] : []) {
      if (typeof row?.[field] !== 'string') continue
      const id = `${kind}:${row[field]}`
      if (index.has(id)) throw new BackupError('DUPLICATE_TARGET', 'Duplicate restore target')
      index.set(id, row)
    }
  }
  return index
}

export function checkReview(ctx, request, payload, mode, credentials, preparing = false) {
  const reject = () => { throw new BackupError('STALE_PREVIEW', 'Review the backup again before applying', 409) }
  if (request.reviewId !== reviewId(ctx, request.bundle, mode, credentials)) reject()
  if (!Array.isArray(request.selection) || !request.selection.length) reject()
  const source = indexBundle(payload)
  const hashes = new Map()
  for (const { kind, id, baseSha256 } of request.selection) {
    const target = `${kind}:${id}`
    if (!source.has(target) || hashes.has(target) || typeof id !== 'string' || (baseSha256 !== null && typeof baseSha256 !== 'string')) reject()
    hashes.set(target, baseSha256)
  }
  if (mode === 'replace' && !preparing && request.snapshotToken !== digest([request.reviewId, request.selection])) reject()
  const selected = kind => new Set(request.selection.filter(row => row.kind === kind).map(row => row.id))
  return { hashes, selected, source }
}

export function checkCoverage(request, source, snapshot, configs) {
  const copy = indexBundle(snapshot.bundle)
  const missing = []
  const separate = []
  const covered = request.selection.filter(({ kind, id, baseSha256 }) => {
    const target = `${kind}:${id}`
    const saved = copy.get(target)
    if (kind === 'credential') {
      if (baseSha256 !== null) separate.push(target)
      return true
    }
    if (kind === 'config') {
      const local = configs.get(id)
      if (local?.hash === baseSha256 && (saved || !local.hasOverride)) {
        if (local.hasSecrets) separate.push(target)
        return true
      }
    } else if (kind === 'domain') {
      const item = source.get(target)
      if (saved && !saved.partialGlobalKeys) {
        const tables = Object.fromEntries(Object.keys(item.tables ?? {})
          .filter(name => Object.hasOwn(saved.tables, name))
          .map(name => [name, saved.tables[name]]))
        const hasGlobal = Boolean(item.hasGlobal && saved.hasGlobal)
        if (domainHash({ version: saved.version, hasGlobal, global: hasGlobal ? saved.global : undefined, tables }) === baseSha256) return true
      }
    } else if (baseSha256 === null || (saved && sha256Hex(saved.content) === baseSha256)) {
      return true
    }
    missing.push(target)
    return false
  })
  return { missing, separate, snapshotToken: digest([request.reviewId, covered]) }
}
