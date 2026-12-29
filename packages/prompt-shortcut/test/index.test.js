import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { test } from 'node:test'
import {
  DOMAIN_SPEC,
  OP_PATH,
  STATE_PATH,
  apply,
} from '../lib/index.js'
import {
  MAX_ITEMS,
  META_FILENAME,
  MIGRATED_FILENAME,
  SCHEMA_FILENAME,
  SnippetLimitError,
  createSnippetStore,
  isValidSafeId,
  normalizeItem,
  normalizeState,
  parseSnippetText,
  serializeMetaYaml,
  serializeSnippetFile,
  toSafeId,
} from '../lib/store.js'

async function waitFor(predicate, timeoutMs = 2500) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (await predicate()) return
    await new Promise(resolve => setTimeout(resolve, 35))
  }
  throw new Error('Timed out waiting for condition')
}

function createMemoryDomain(initial = { version: 1, items: [], sampleHidden: false }) {
  let value = DOMAIN_SPEC.global.schema.parse(structuredClone(initial))
  let closed = false
  return {
    global: {
      get: () => value,
      async set(next) {
        value = DOMAIN_SPEC.global.schema.parse(next)
      },
    },
    async close() {
      closed = true
    },
    isClosed: () => closed,
  }
}

function createPromptShortcutHost(t, initialDomainState) {
  const routes = new Map()
  const effects = []
  const listeners = new Map()
  const domain = createMemoryDomain(initialDomainState)

  const ctx = {
    logger: { warn() {} },
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') effects.push(dispose)
      return dispose
    },
    on(eventName, handler, opts) {
      const list = listeners.get(eventName) ?? []
      if (opts?.prepend) list.unshift(handler)
      else list.push(handler)
      listeners.set(eventName, list)
      return () => {
        const cur = listeners.get(eventName)
        if (!cur) return
        const idx = cur.indexOf(handler)
        if (idx >= 0) cur.splice(idx, 1)
      }
    },
    inject(_deps, fn) {
      fn(ctx)
    },
    storageDomain: {
      async open(spec) {
        assert.equal(spec.name, 'prompt_shortcut')
        return domain
      },
    },
    webServer: {
      register(route) {
        routes.set(route.path, route)
        return () => routes.delete(route.path)
      },
    },
  }

  apply(ctx)
  t.after(async () => {
    for (const fn of effects.toReversed()) await fn?.()
  })

  const invokeHttp = async (path, opts = {}) => {
    const route = routes.get(path)
    assert.ok(route, `route ${path} should be registered`)
    const bodyText = typeof opts.body === 'string'
      ? opts.body
      : (opts.body !== undefined ? JSON.stringify(opts.body) : '')
    const req = Readable.from(bodyText ? [Buffer.from(bodyText, 'utf8')] : [])
    req.method = opts.method ?? 'GET'
    const peer = 'peer' in opts ? opts.peer : { principal: { kind: 'owner' } }
    let statusCode = 200
    const headers = {}
    let body = ''
    let ended = false
    const res = {
      destroyed: false,
      get writableEnded() { return ended },
      writeHead(code, hdrs = {}) {
        statusCode = code
        for (const [k, v] of Object.entries(hdrs)) headers[k.toLowerCase()] = v
      },
      end(chunk = '') {
        if (chunk) body += String(chunk)
        ended = true
      },
    }
    await route.handler(req, res, peer)
    return { statusCode, headers, body, json: body ? JSON.parse(body) : null }
  }

  return { ctx, domain, invokeHttp }
}

test('snippet normalization, safeId mapping, and YAML frontmatter round-trip handle edge cases', () => {
  assert.equal(normalizeItem(null), null)
  assert.equal(normalizeItem({ id: 'a', body: '   ' }), null)
  const inferred = normalizeItem({ id: ' s1\n', title: '', body: 'First line\r\nSecond line', pinnedAt: -5, usedAt: 42 })
  assert.deepEqual(inferred, {
    id: 's1',
    title: 'First line',
    body: 'First line\nSecond line',
    pinnedAt: 0,
    usedAt: 42,
  })

  const deduped = normalizeState({
    sampleHidden: true,
    items: [
      { id: 'dup', title: 'One', body: 'Body 1' },
      { id: 'dup', title: 'Two', body: 'Body 2' },
    ],
  })
  assert.equal(deduped.items.length, 1)
  assert.equal(deduped.sampleHidden, true)

  assert.equal(isValidSafeId('pr-review_1.0'), true)
  assert.equal(isValidSafeId('bad.conflict'), false)
  assert.equal(isValidSafeId('bad.error'), false)
  assert.equal(isValidSafeId('CON'), false)
  assert.equal(isValidSafeId('../escape'), false)

  assert.equal(toSafeId('pr-review'), 'pr-review')
  const mappedA = toSafeId('folder/legacy:id')
  const mappedB = toSafeId('folder/legacy:id')
  assert.equal(mappedA, mappedB)
  assert.equal(isValidSafeId(mappedA), true)

  const item = { id: 'folder/legacy:id', title: 'true: review #tag', body: 'Line 1\nLine 2', pinnedAt: 100, usedAt: 200 }
  const serialized = serializeSnippetFile(item, 3)
  const parsed = parseSnippetText(serialized)
  assert.equal(parsed.ok, true)
  assert.equal(parsed.frontmatter.rev, 3)
  assert.equal(parsed.frontmatter.id, item.id)
  assert.equal(parsed.frontmatter.title, item.title)
  assert.equal(parsed.body, item.body)

  assert.equal(parseSnippetText('no frontmatter').ok, false)
  assert.equal(parseSnippetText('---\nid: a\n').ok, false)
  assert.equal(parseSnippetText('---\n\tid: a\n---\nbody\n').ok, false)
  assert.equal(parseSnippetText('---\nid: a\nid: b\n---\nbody\n').ok, false)

  assert.match(serializeMetaYaml(true, ['alpha', 'beta']), /sampleHidden: true[\s\S]+- alpha[\s\S]+- beta/)
})

test('createSnippetStore handles migration, DSH-FS validate/commit, rev_conflict TOCTOU, external conflict sidecars, and limits', async t => {
  const rootDir = await mkdtemp(join(tmpdir(), 'dsh-snippets-store-'))
  const busChanges = []
  let registeredMount = null
  const bus = {
    registerMount(mount) {
      registeredMount = mount
      return () => { registeredMount = null }
    },
    emitChange(ev) {
      busChanges.push(ev)
    },
  }
  const domain = createMemoryDomain({
    version: 1,
    sampleHidden: false,
    items: [
      { id: 'alpha', title: 'Alpha', body: 'Alpha body', pinnedAt: 0, usedAt: 0 },
    ],
  })

  const store = createSnippetStore({ bus, rootDir })
  t.after(async () => {
    await store.dispose()
    await rm(rootDir, { recursive: true, force: true })
  })

  await store.init(domain)
  const canonicalRoot = store.getRoot()
  assert.ok(registeredMount)
  assert.match(await readFile(join(canonicalRoot, SCHEMA_FILENAME), 'utf8'), /snippets\/_SCHEMA\.md/)
  assert.match(await readFile(join(canonicalRoot, MIGRATED_FILENAME), 'utf8'), /"itemCount": 1/)
  assert.match(await readFile(join(canonicalRoot, 'alpha.md'), 'utf8'), /rev: 1/)

  const escapeErr = await store.validateWrite({ path: join(canonicalRoot, '..', 'evil.md'), afterText: '' })
  assert.equal(escapeErr.ok, false)
  assert.equal(escapeErr.error.code, 'invalid_id')

  const roErr = await store.validateWrite({ path: join(canonicalRoot, SCHEMA_FILENAME), afterText: 'x' })
  assert.equal(roErr.ok, false)
  assert.equal(roErr.error.code, 'read_only_path')

  const newPath = join(canonicalRoot, 'beta.md')
  const badId = await store.validateWrite({
    path: newPath,
    afterText: '---\nid: mismatch\ntitle: Beta\n---\n\nBeta body\n',
  })
  assert.equal(badId.ok, false)
  assert.equal(badId.error.code, 'invalid_id')

  const validCreate = await store.validateWrite({
    path: newPath,
    afterText: '---\nid: beta\ntitle: Beta\n---\n\nBeta body\n',
  })
  assert.equal(validCreate.ok, true)
  assert.equal(validCreate.meta.rev, 1)
  await writeFile(newPath, validCreate.normalizedText, 'utf8')
  const createCommit = await store.commitWrite({ path: newPath, afterText: validCreate.normalizedText, validation: validCreate })
  assert.equal(createCommit.ok, true)
  assert.equal(store.getState().items.length, 2)

  const alphaPath = join(canonicalRoot, 'alpha.md')
  const staleCheck = await store.validateWrite({
    path: alphaPath,
    afterText: '---\nrev: 99\nid: alpha\ntitle: Alpha\n---\n\nEdited\n',
  })
  assert.equal(staleCheck.ok, false)
  assert.equal(staleCheck.error.code, 'rev_conflict')
  assert.equal(staleCheck.error.currentRev, 1)

  const preparedEdit = await store.validateWrite({
    path: alphaPath,
    afterText: '---\nrev: 1\nid: alpha\ntitle: Alpha v2\n---\n\nEdited from agent\n',
  })
  assert.equal(preparedEdit.ok, true)
  assert.equal(preparedEdit.meta.rev, 2)

  await store.mutate(s => ({
    ...s,
    items: s.items.map(it => (it.id === 'alpha' ? { ...it, title: 'Alpha Web Edit' } : it)),
  }))

  const toctouConflict = await store.commitWrite({
    path: alphaPath,
    afterText: preparedEdit.normalizedText,
    validation: preparedEdit,
  })
  assert.equal(toctouConflict.ok, false)
  assert.equal(toctouConflict.error.code, 'rev_conflict')
  assert.equal(toctouConflict.error.currentRev, 2)
  assert.match(await readFile(alphaPath, 'utf8'), /title: Alpha Web Edit/)

  const metaPath = join(canonicalRoot, META_FILENAME)
  const metaCheck = await store.validateWrite({
    path: metaPath,
    afterText: 'sampleHidden: true\norder:\n  - alpha\n  - beta\n',
  })
  assert.equal(metaCheck.ok, true)
  await writeFile(metaPath, metaCheck.normalizedText, 'utf8')
  const metaCommit = await store.commitWrite({ path: metaPath, afterText: metaCheck.normalizedText, validation: metaCheck })
  assert.equal(metaCommit.ok, true)
  assert.equal(store.getState().sampleHidden, true)
  assert.deepEqual(store.getState().items.map(it => it.id), ['alpha', 'beta'])

  await writeFile(alphaPath, '---\nrev: 1\nid: alpha\ntitle: Stale External\n---\n\nConflicting body\n', 'utf8')
  await waitFor(async () => {
    try {
      const conflictText = await readFile(join(canonicalRoot, 'alpha.conflict.md'), 'utf8')
      const errText = await readFile(join(canonicalRoot, 'alpha.error.json'), 'utf8')
      return conflictText.includes('Stale External') && errText.includes('rev_conflict')
    } catch {
      return false
    }
  })
  assert.match(await readFile(alphaPath, 'utf8'), /rev: 2/)

  await assert.rejects(
    () => store.mutate(s => ({
      ...s,
      items: Array.from({ length: MAX_ITEMS + 1 }, (_, i) => ({
        id: `s-${i}`,
        title: `T${i}`,
        body: `Body ${i}`,
        pinnedAt: 0,
        usedAt: 0,
      })),
    })),
    SnippetLimitError,
  )
  assert.ok(busChanges.length >= 2)
})

test('apply exposes authenticated HTTP state and op routes for CRUD, restore, pin, touch, sample, and import', async t => {
  const prevHome = process.env.DSH_HOME
  const tempHome = await mkdtemp(join(tmpdir(), 'dsh-snippets-http-'))
  process.env.DSH_HOME = tempHome
  t.after(async () => {
    if (prevHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = prevHome
    await rm(tempHome, { recursive: true, force: true })
  })

  const host = createPromptShortcutHost(t)

  const unauth = await host.invokeHttp(STATE_PATH, { peer: undefined })
  assert.equal(unauth.statusCode, 401)
  const forbidden = await host.invokeHttp(STATE_PATH, { peer: { principal: { kind: 'guest' } } })
  assert.equal(forbidden.statusCode, 403)
  const wrongMethod = await host.invokeHttp(STATE_PATH, { method: 'POST' })
  assert.equal(wrongMethod.statusCode, 405)

  const initial = await host.invokeHttp(STATE_PATH)
  assert.equal(initial.statusCode, 200)
  assert.deepEqual(initial.json, { version: 1, items: [], sampleHidden: false })

  const upserted = await host.invokeHttp(OP_PATH, {
    method: 'POST',
    body: { action: 'upsert', item: { id: 'p1', title: 'Checklist', body: 'Check tests and lint' } },
  })
  assert.equal(upserted.statusCode, 200)
  assert.equal(upserted.json.items.length, 1)

  const pinned = await host.invokeHttp(OP_PATH, {
    method: 'POST',
    body: { action: 'pin', id: 'p1', pinned: true },
  })
  assert.ok(pinned.json.items[0].pinnedAt > 0)

  const touched = await host.invokeHttp(OP_PATH, {
    method: 'POST',
    body: { action: 'touch', id: 'p1' },
  })
  assert.ok(touched.json.items[0].usedAt > 0)

  const sampled = await host.invokeHttp(OP_PATH, {
    method: 'POST',
    body: { action: 'sample', hidden: true },
  })
  assert.equal(sampled.json.sampleHidden, true)

  const imported = await host.invokeHttp(OP_PATH, {
    method: 'POST',
    body: {
      action: 'import',
      items: [
        { id: 'p1', title: 'Dup', body: 'Ignored' },
        { id: 'p2', title: 'Second', body: 'Second body' },
      ],
    },
  })
  assert.equal(imported.statusCode, 200)
  assert.equal(imported.json.added, 1)
  assert.equal(imported.json.skipped, 1)
  assert.equal(imported.json.items.length, 2)

  const removed = await host.invokeHttp(OP_PATH, {
    method: 'POST',
    body: { action: 'remove', id: 'p1' },
  })
  assert.equal(removed.statusCode, 200)
  assert.equal(removed.json.removed.row.id, 'p1')
  assert.equal(removed.json.removed.index, 0)
  assert.equal(removed.json.items.length, 1)

  const restored = await host.invokeHttp(OP_PATH, {
    method: 'POST',
    body: { action: 'restore', item: removed.json.removed.row, index: 0 },
  })
  assert.equal(restored.statusCode, 200)
  assert.deepEqual(restored.json.items.map(i => i.id), ['p1', 'p2'])

  const missingRemove = await host.invokeHttp(OP_PATH, {
    method: 'POST',
    body: { action: 'remove', id: 'ghost' },
  })
  assert.equal(missingRemove.statusCode, 400)

  const badAction = await host.invokeHttp(OP_PATH, {
    method: 'POST',
    body: { action: 'nope' },
  })
  assert.equal(badAction.statusCode, 400)
})
