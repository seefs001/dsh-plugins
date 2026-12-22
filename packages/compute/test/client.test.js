import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { guardContext, guardPrimitives, normalizeInject } from '../../../scripts/dsh-contract.mjs'
import { loadClient } from '../../../test-utils/load-client.js'

const client = fileURLToPath(new URL('../lib/client.js', import.meta.url))

function loadClientWithFetch(modules, fetchImpl) {
  let registered
  const window = { __ModuleLoader__: { load: record => { registered = record } } }
  const sandbox = {
    window,
    fetch: fetchImpl,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    atob,
    btoa,
    TextDecoder,
    TextEncoder,
    URL,
    URLSearchParams,
    AbortController,
    Uint8Array,
    JSON,
    Date,
  }
  vm.runInNewContext(readFileSync(client, 'utf8'), sandbox, { filename: client })
  assert.ok(registered)
  const guarded = {
    ...modules,
    '@deepseek-ai/dsh-client-ui-primitives': guardPrimitives(modules['@deepseek-ai/dsh-client-ui-primitives']),
  }
  const rawPlugin = registered.factory(id => {
    if (id in guarded) return guarded[id]
    throw new Error(`unexpected require(${id})`)
  })
  const allowed = normalizeInject(rawPlugin.inject)
  return {
    id: registered.id,
    plugin: {
      ...rawPlugin,
      apply(ctx, ...rest) {
        return rawPlugin.apply(guardContext(ctx, allowed), ...rest)
      },
    },
  }
}

function setup(binding = null, extra = {}) {
  const calls = []
  const slots = []
  const hooks = []
  let index = 0
  let locale
  const react = {
    Fragment: Symbol.for('react.fragment'),
    createElement(type, props, ...children) {
      return { type, props: props ?? {}, children: children.flat() }
    },
    useState(init) {
      const i = index++
      if (!(i in hooks)) hooks[i] = typeof init === 'function' ? init() : init
      return [hooks[i], update => { hooks[i] = typeof update === 'function' ? update(hooks[i]) : update }]
    },
    useRef(initial) { return hooks[index++] ??= { current: initial } },
    useEffect() {},
    useLayoutEffect(fn) { fn() },
    useSyncExternalStore(_sub, getSnapshot) { return getSnapshot() },
  }
  const primitives = {
    Button: 'Button', Input: 'Input', Modal: 'Modal', Switch: 'Switch',
    Tag: 'Tag', StateDot: 'StateDot', SegmentedTabs: 'SegmentedTabs',
    DisclosureRow: 'DisclosureRow', Tooltip: 'Tooltip',
    IconTerminalOutlineRegular: 'Icon', IconFolderOpenOutlineRegular: 'Icon',
    IconRefreshOutlineRegular: 'Icon', IconPlusOutlineRegular: 'Icon',
    IconTrashOutlineRegular: 'Icon', IconHubOutlineRegular: 'Icon',
    IconAgentsOutlineRegular: 'Icon', IconCheckOutlineRegular: 'Icon',
    IconChevronLeftOutlineRegular: 'Icon', IconCloseOutlineRegular: 'Icon',
    IconPlayOutlineRegular: 'Icon', IconEditOutlineRegular: 'Icon',
    IconCopyOutlineRegular: 'Icon', IconWarningOutlineRegular: 'Icon',
    IconSettingsOutlineRegular: 'Icon', IconListPenOutlineRegular: 'Icon',
    writeClipboard: async () => true,
  }
  const mockFetch = async (url, init) => {
    const body = JSON.parse(init?.body || '{}')
    calls.push([url, body])
    const { action } = body
    let value
    if (action === 'status') {
      value = {
        backend: 'router',
        configured: true,
        createProvider: 'agent37',
        canShare: extra.canShare ?? true,
        localModel: extra.localModel ?? { provider: 'openai', model: 'gpt-test' },
        binding,
      }
    } else if (action === 'list') {
      value = {
        instances: [
          { id: 'sandbox-1', provider: 'agent37', status: 'running', shared: false, linkedSessions: 0 },
          { id: 'sandbox-2', provider: 'agent37', status: 'running', shared: true, linkedSessions: 1 },
        ],
      }
    } else if (action === 'plan') {
      value = { ok: true, provider: 'agent37', estimatedCostUsd: 1.25, requiredHoldUsd: 2, timeoutMs: 1800000 }
    } else if (action === 'destroy') {
      binding = null
      value = { destroyed: body.id }
    } else if (action === 'ls') {
      value = { path: body.path || '/', entries: [{ name: 'README.md', type: 'file', size: 12 }], truncated: false }
    } else {
      value = {}
    }
    return { ok: true, status: 200, async json() { return { ok: true, value } } }
  }

  const loaded = extra.useLoadClient
    ? loadClient(client, { react, '@deepseek-ai/dsh-client-ui-primitives': primitives })
    : loadClientWithFetch({ react, '@deepseek-ai/dsh-client-ui-primitives': primitives }, mockFetch)

  loaded.plugin.apply({
    effect: fn => fn(),
    locale: { register(_ns, dict) { locale = dict } },
    slots: {
      inject: (_slot, register) => register(),
      register: (options, component) => slots.push({ options, component }),
    },
    sessions: { retainInfo: () => ({ getSnapshot: () => ({ retainedBy: { mainView: 1 } }) }) },
  })
  const dock = (sessionId = 'session-1', allowed = true) => slots[0].component({
    sessionId,
    useAccess: () => allowed,
    t: key => locale.en[key],
  })
  function render() {
    index = 0
    const element = dock()
    const nodes = []
    function visit(node) {
      if (!node || typeof node !== 'object') return
      if (Array.isArray(node)) { node.forEach(visit); return }
      if (node.type) nodes.push(node)
      if (node.children) visit(node.children)
      if (node.props?.children) visit(node.props.children)
    }
    visit(element.type(element.props))
    return nodes
  }
  const textOf = node => {
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    if (!node || typeof node !== 'object') return ''
    if (Array.isArray(node)) return node.map(textOf).join('')
    return [textOf(node.children), textOf(node.props?.children)].join('')
  }
  const button = label => render().find(node =>
    (node.type === 'Button' || node.type === 'button')
    && (node.props['aria-label'] === label || textOf(node).includes(label)),
  )
  const click = async label => {
    const control = button(label)
    assert.ok(control, `missing button ${label}`)
    assert.ok(!control.props.disabled, `disabled button ${label}`)
    await control.props.onClick()
  }
  return { id: loaded.id, slots, locale, calls, dock, render, button, click }
}

test('registers localized composer, hero, and sidebar workspace header entries without querying on render', () => {
  const ui = setup(null, { useLoadClient: true })
  assert.equal(ui.id, 'dsh-compute')
  assert.deepEqual(ui.slots.map(slot => slot.options.name), [
    'conversation.composer.dock',
    'conversation.hero.options',
    'sidebar.workspaces.header.action',
  ])
  assert.equal(ui.locale.zh.title, '云端计算')
  assert.equal(ui.dock(''), null)
  assert.equal(ui.dock('session-1', false), null)
  assert.ok(ui.button('Cloud Compute'))
  assert.ok(!ui.render().some(node => node.type === 'Modal'))
  assert.deepEqual(ui.calls, [])
})

test('unbound session lists running instances and scenario presets and previews charges before creating', async () => {
  const ui = setup()
  await ui.click('Cloud Compute')
  const ids = ui.render().filter(node => node.type === 'code').map(node => node.children.join(''))
  assert.deepEqual(ids, ['sandbox-1', 'sandbox-2'])
  await ui.click('Cloud Dev Workspace')
  assert.ok(ui.button('Create & start billing'))
  assert.match(JSON.stringify(ui.render()), /\$1\.25/)
  assert.deepEqual(ui.calls.map(([url, body]) => [url, body.action]), [
    ['compute/op', 'status'],
    ['compute/op', 'list'],
    ['compute/op', 'plan'],
  ])
})

test('bound session renders native tabs, one-click workspace action, and requires confirmation to destroy', async () => {
  const ui = setup({
    id: 'sandbox-1',
    provider: 'agent37',
    mode: 'shell',
    cwd: '/work',
    components: { daemon: { state: 'ready' }, agent: { state: 'idle' } },
  })
  await ui.click('Cloud Compute')
  assert.ok(ui.render().some(node => node.type === 'SegmentedTabs'))
  assert.ok(!JSON.stringify(ui.render()).includes('This chat is already running on a remote host'))
  assert.ok(ui.button('Open remote dev chat'))
  const advRow = ui.render().find(node => node.type === 'DisclosureRow' && node.props.title === 'Access & instance controls')
  assert.ok(advRow, 'missing DisclosureRow')
  assert.equal(advRow.props.open, false)
  assert.equal(advRow.props.expandable, true)
  advRow.props.onToggle()
  assert.equal(ui.render().find(node => node.type === 'DisclosureRow' && node.props.title === 'Access & instance controls').props.open, true)
  await ui.click('Destroy machine…')
  assert.match(JSON.stringify(ui.render()), /sandbox-1/)
  await ui.click('Cancel')
  await ui.click('Destroy machine…')
  assert.equal(ui.calls.filter(([, body]) => body.action === 'destroy').length, 0)
  await ui.click('Destroy permanently')
  assert.deepEqual(
    ui.calls.filter(([, body]) => body.action === 'destroy').map(([, body]) => body.id),
    ['sandbox-1'],
  )
  assert.ok(ui.button('Cloud Dev Workspace'))
})
