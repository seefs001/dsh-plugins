import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadClient } from '../../../test-utils/load-client.js'

function mount(right = true) {
  const { id, plugin } = loadClient(fileURLToPath(new URL('../lib/client.js', import.meta.url)), {
    react: {
      createElement: (type, props, ...children) => ({ type, props, children }),
      useState: initial => [typeof initial === 'function' ? initial() : initial, () => {}],
      useSyncExternalStore: (_, snapshot) => snapshot(),
      useEffect: () => {},
    },
    '@deepseek-ai/dsh-client-ui-primitives': {},
  })
  const slots = new Map()
  const events = new Map()
  const panels = []
  const tabs = []
  const locale = { active: 'zh', getSnapshot: () => locale }
  const ctx = {
    locale,
    effect: fn => fn(),
    inject: (_, fn) => { if (right) fn(ctx) },
    on: (name, fn) => events.set(name, fn),
    layout: { selectPanel: name => panels.push(name) },
    sidebarRight: { openTab: (kind, options) => tabs.push({ kind, options }) },
    sidebarRightTabs: { register: () => () => {} },
    slots: {
      inject: (_, fn) => fn(),
      register: (meta, component) => slots.set(meta.name, { meta, component }),
    },
  }
  plugin.apply(ctx)
  const main = () => slots.get('main').component({ useSessions: select => select({ byId: {} }) })
  return { id, slots, events, panels, tabs, locale, main }
}

test('registers the artifact workspace, assistant action and right pane', () => {
  const { id, slots, events, tabs } = mount()
  assert.equal(id, 'dsh-artifacts')
  assert.equal(slots.get('main').meta.key, 'artifacts')
  assert.equal(slots.get('conversation.chat.assistant-actions').meta.id, 'artifacts')
  assert.equal(slots.get('sidebar.right.pane.tab').meta.key, id)
  events.get('command/executed')('s1', 'artifact', { kind: 'success', text: 'https://example.com/a/art_1' })
  assert.equal(tabs[0].kind, id)
  assert.equal(tabs[0].options.params.sessionId, 's1')
})

test('sidebar label follows the current language', () => {
  const { slots, locale } = mount()
  const { label } = slots.get('sidebar.panellist').meta
  assert.equal(label(), '作品')
  locale.active = 'en'
  assert.equal(label(), 'Artifacts')
})

test('renders the loading state on the first frame before any request', () => {
  const page = mount().main()
  const view = page.type(page.props)
  assert.equal(view.children[0].props.role, 'status')
  assert.equal(view.children[0].children[0], '正在准备…')
})

test('without the right pane a successful command opens the same artifact and session in main', () => {
  const { panels, events, main } = mount(false)
  const execute = events.get('command/executed')
  execute('s1', 'artifact', { kind: 'error', text: 'invalid' })
  assert.equal(panels.length, 0)
  execute('s2', 'artifact', { kind: 'success', text: 'https://example.com/a/art_2' })
  assert.deepEqual(panels, ['artifacts'])
  const { target } = main().props
  assert.equal(target.id, 'art_2')
  assert.equal(target.sessionId, 's2')
})
