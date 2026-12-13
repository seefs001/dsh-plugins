import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { loadClient } from '../../../test-utils/load-client.js'
import { applyImport, prepareReplacement, previewImport } from '../lib/bundle.js'
import { BUNDLE_FORMAT, BUNDLE_VERSION } from '../lib/crypto.js'

const clientPath = fileURLToPath(new URL('../lib/client.js', import.meta.url))
const noop = () => null
const primitives = {
  Button: noop,
  Checkbox: noop,
  Input: noop,
  Modal: noop,
  StateDot: noop,
  Switch: noop,
  Tag: noop,
  IconCheckOutlineRegular: noop,
  IconChevronDownOutlineRegular: noop,
  IconChevronRightOutlineRegular: noop,
  IconInfoOutlineRegular: noop,
  IconRefreshOutlineRegular: noop,
  IconWarningTriangleOutlineRegular: noop,
}

test('config-backup client registers under dsh-config-backup and uses ctx.locale.bind without ctx.locale.t', () => {
  const reactStub = {
    Fragment: Symbol('Fragment'),
    createElement: (type, props, ...children) => ({ type, props, children }),
    useSyncExternalStore: (subscribe, getSnapshot) => {
      const off = subscribe(() => {})
      if (typeof off === 'function') off()
      return getSnapshot()
    },
    useState: init => [typeof init === 'function' ? init() : init, () => {}],
    useRef: current => ({ current }),
    useCallback: fn => fn,
    useEffect: () => {},
  }
  const { id, plugin } = loadClient(clientPath, {
    react: reactStub,
    '@deepseek-ai/dsh-client-ui-primitives': primitives,
  })
  assert.equal(id, 'dsh-config-backup')

  let active = 'en'
  const dicts = new Map()
  const slots = new Map()
  const locale = {
    register(ns, entries) {
      dicts.set(ns, entries)
      return () => dicts.delete(ns)
    },
    bind(ns) {
      return (key, params) => {
        const template = dicts.get(ns)?.[active]?.[key] ?? dicts.get(ns)?.en?.[key] ?? key
        if (!params) return template
        return template.replace(/\{(\w+)\}/g, (match, name) => (name in params ? String(params[name]) : match))
      }
    },
    subscribe: () => () => {},
    getSnapshot: () => ({ active, revision: 1 }),
  }

  const ctx = {
    locale,
    effect: (fn, label) => (label === 'config-backup: styles' ? undefined : fn()),
    slots: {
      inject: (_name, fn) => fn(),
      register: (options, component) => {
        slots.set(`${options.name}:${options.id ?? options.key ?? ''}`, { options, component })
        return () => {}
      },
    },
  }

  plugin.apply(ctx)

  const registered = dicts.get('config-backup')
  assert.ok(registered?.en && registered?.zh)
  assert.deepEqual(Object.keys(registered.en).toSorted(), Object.keys(registered.zh).toSorted())

  const panelEntry = slots.get('sidebar.panellist:config-backup')
  assert.ok(panelEntry)
  assert.equal(panelEntry.options.label(), 'Config backup')
  active = 'zh'
  assert.equal(panelEntry.options.label(), '配置备份')

  const iconEl = panelEntry.component({ size: 16 })
  assert.equal(iconEl.type, 'svg')

  const mainEntry = slots.get('main:config-backup')
  assert.ok(mainEntry)
  const pageEl = mainEntry.component()
  assert.equal(pageEl.type, 'div')
  assert.equal(pageEl.props.className, 'cb-page')
})

test('late reads and previews cannot restore old UI state, and failed mode switches lock apply', async () => {
  const pending = []
  let chunk
  runInNewContext(await readFile(new URL('../lib/client.page.js', import.meta.url), 'utf8'), {
    window: { __ModuleLoader__: { load: mod => { chunk = mod } } },
    fetch: (_, { body }) => new Promise(resolve => pending.push({
      request: JSON.parse(body),
      respond: data => resolve({ ok: Boolean(data), json: async () => data ?? {} }),
    })),
  })
  const slots = []
  let cursor
  const react = {
    Fragment: Symbol('Fragment'),
    createElement: (type, props, ...children) => ({ type, props, children }),
    useSyncExternalStore: noop,
    useEffect: noop,
    useCallback: fn => fn,
    useState: init => {
      const i = cursor++
      if (!(i in slots)) slots[i] = typeof init === 'function' ? init() : init
      return [slots[i], value => { slots[i] = typeof value === 'function' ? value(slots[i]) : value }]
    },
    useRef: current => react.useState({ current })[0],
  }
  const ui = { ...primitives, Menu: Symbol('Menu'), Checkbox: Symbol('Checkbox') }
  const locale = { register: noop, bind: () => key => key }
  const page = chunk.factory(name => name === 'react' ? react : ui).createConfigBackupPage({ locale }, { tab: 'import' })
  const find = match => {
    cursor = 0
    const visit = node => {
      if (!node?.children) return
      if (match(node)) return node
      for (const child of node.children.flat(Infinity)) {
        const result = visit(child)
        if (result) return result
      }
    }
    return visit(page.ConfigBackupPage())
  }
  const choose = (name, text = async () => JSON.stringify({ name })) => {
    find(n => n.props?.type === 'file').props.onChange({ target: { files: [{ name, text }] } })
  }
  const tick = () => new Promise(resolve => setImmediate(resolve))
  const respond = i => {
    const { request: { bundle, tableMode }, respond: resolvePreview } = pending[i]
    resolvePreview({
      meta: { reviewId: bundle.name, tableMode, credentialMode: tableMode },
      summary: { total: 1, actionable: 1, uninstalled: 0, incompatible: 0, unchanged: 0 },
      configs: [], domains: [], credentials: [], dshFs: [],
      homeFiles: [{ id: 'agents-md', relPath: bundle.name, status: 'modified', defaultSelected: true, lines: [] }],
    })
  }
  const slow = Promise.withResolvers()
  choose('slow', () => slow.promise)
  choose('A')
  await tick()
  choose('B')
  await tick()
  respond(1)
  await tick()
  const box = () => find(n => n.type === ui.Checkbox)
  assert.equal(box().props.checked, true)
  box().props.onChange(false)
  respond(0)
  slow.resolve(JSON.stringify({ name: 'slow' }))
  await tick()
  assert.equal(pending.length, 2)
  assert.ok(find(n => n.children.includes('~/.dsh/B')))
  assert.equal(box().props.checked, false)
  find(n => n.type === ui.Menu).props.onSelect('replace')
  await tick()
  pending[2].respond(null)
  await tick()
  assert.equal(find(n => n.children.includes('applyBtn')), undefined)
  find(n => n.children.includes('retry · tableModeReplace')).props.onClick()
  await tick()
  assert.equal(pending[3].request.bundle.name, 'B')
  respond(3)
  await tick()
  assert.equal(box().props.checked, false)
})

async function backupFixture(t) {
  const home = await mkdtemp(fileURLToPath(new URL('./.backup-', import.meta.url)))
  t.after(() => rm(home, { force: true, recursive: true }))
  const domains = new Map()
  const ctx = {
    profileContext: { name: 'test', home },
    configEditor: { configuration: () => [], entries: () => [{ options: { id: 'prompt-shortcut' } }] },
    get: key => key === 'storageDomain' ? domains : undefined,
  }
  return { ctx, domains, home, bundle: { format: BUNDLE_FORMAT, version: BUNDLE_VERSION } }
}

test('a preview cannot authorize a different archive at the same path or another mode', async t => {
  const { ctx, bundle, home } = await backupFixture(t)
  const file = join(home, 'AGENTS.md')
  await writeFile(file, 'local')
  bundle.homeFiles = [{ id: 'agents-md', content: 'A' }]
  const { meta, homeFiles } = await previewImport(ctx, { bundle })
  const selection = [{ kind: 'homeFile', id: 'agents-md', baseSha256: homeFiles[0].baseSha256 }]
  const request = { bundle, reviewId: meta.reviewId, selection }
  const other = { ...bundle, homeFiles: [{ id: 'agents-md', content: 'B' }] }
  await assert.rejects(applyImport(ctx, { ...request, bundle: other }), { code: 'STALE_PREVIEW' })
  await assert.rejects(prepareReplacement(ctx, { ...request, tableMode: 'replace' }), { code: 'STALE_PREVIEW' })
  await assert.rejects(applyImport(ctx, { ...request, credentialMode: 'replace' }), { code: 'INVALID_MODE' })
  assert.equal(await readFile(file, 'utf8'), 'local')
  assert.equal((await applyImport(ctx, request)).applied, 1)
  assert.equal(await readFile(file, 'utf8'), 'A')
})

test('new deletions require opt-in and table drift prevents a reviewed replacement', async t => {
  const { ctx, domains, bundle } = await backupFixture(t)
  const table = new Map([['local', 1], ['shared', 2]])
  table.deleteMany = keys => keys.forEach(key => table.delete(key))
  table.put = (key, value) => table.set(key, value)
  const tables = new Map([['paths', table]])
  domains.set('workspace', { name: 'workspace', tables, table: name => tables.get(name) })
  bundle.domains = [{ name: 'workspace', tables: { paths: { shared: 3 } } }]
  const merge = await previewImport(ctx, { bundle })
  assert.equal(merge.domains[0].defaultSelected, true)
  const request = { bundle, tableMode: 'replace' }
  const preview = await previewImport(ctx, request)
  assert.equal(preview.domains[0].tableSummary.removed, 1)
  assert.equal(preview.domains[0].defaultSelected, false)
  request.reviewId = preview.meta.reviewId
  request.selection = [{ kind: 'domain', id: 'workspace', baseSha256: preview.domains[0].baseSha256 }]
  const snapshot = await prepareReplacement(ctx, request)
  assert.deepEqual(snapshot.missing, [])
  request.snapshotToken = snapshot.snapshotToken
  table.set('later', 4)
  assert.equal((await applyImport(ctx, request)).stale, 1)
  table.delete('later')
  table.set('shared', 5)
  assert.equal((await applyImport(ctx, request)).stale, 1)
  assert.deepEqual([...table], [['local', 1], ['shared', 5]])
  table.set('shared', 2)
  assert.equal((await applyImport(ctx, request)).applied, 1)
  assert.deepEqual([...table], [['shared', 3]])
})

test('the snapshot receipt excludes every existing file skipped by the 6 MiB export budget', async t => {
  const { ctx, home, bundle } = await backupFixture(t)
  const dir = join(home, 'fs', 'snippets')
  await mkdir(dir, { recursive: true })
  const prior = 'x'.repeat(3 * 1024 * 1024)
  for (const name of ['a.md', 'b.md']) await writeFile(join(dir, name), prior)
  bundle.dshFs = ['a.md', 'b.md'].map(name => ({ relPath: 'snippets/' + name, content: 'edited' }))
  const request = { bundle, tableMode: 'replace' }
  const preview = await previewImport(ctx, request)
  request.reviewId = preview.meta.reviewId
  request.selection = preview.dshFs.map(item => ({ kind: 'dshFs', id: item.relPath, baseSha256: item.baseSha256 }))
  const snapshot = await prepareReplacement(ctx, request)
  assert.equal(snapshot.skippedDshFs.length, 1)
  const skipped = snapshot.skippedDshFs[0].relPath
  assert.deepEqual(snapshot.missing, ['dshFs:' + skipped])
  request.snapshotToken = snapshot.snapshotToken
  await assert.rejects(applyImport(ctx, request), { code: 'STALE_PREVIEW' })
  request.selection = request.selection.filter(row => row.id !== skipped)
  assert.equal((await applyImport(ctx, request)).applied, 1)
  assert.equal(await readFile(join(home, 'fs', request.selection[0].id), 'utf8'), 'edited')
  assert.equal(await readFile(join(home, 'fs', skipped), 'utf8'), prior)
})
