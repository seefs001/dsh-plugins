import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadClient } from '../../../test-utils/load-client.js'

const noop = () => null
const primitives = {
  Button: noop,
  Checkbox: noop,
  Input: noop,
  Menu: noop,
  Modal: noop,
  StateDot: noop,
  Tag: noop,
  Toast: { success: noop, error: noop },
  Tooltip: noop,
  IconChevronDownOutlineRegular: noop,
  IconCloseOutlineRegular: noop,
  IconEditOutlineRegular: noop,
  IconPlusOutlineRegular: noop,
  IconRightUpOutlineRegular: noop,
  IconSparkleRegular: noop,
  IconTrashOutlineRegular: noop,
  IconWarningTriangleOutlineRegular: noop,
}

const reactStub = {
  Fragment: Symbol('Fragment'),
  createElement: (type, props, ...children) => ({ type, props, children }),
  useSyncExternalStore: (subscribe, getSnapshot) => {
    const off = subscribe(() => {})
    if (typeof off === 'function') off()
    return getSnapshot()
  },
  useState: init => [typeof init === 'function' ? init() : init, () => {}],
  useMemo: fn => fn(),
  useRef: current => ({ current }),
  useEffect: () => {},
  useCallback: fn => fn,
}

function createLocaleStub() {
  const dicts = new Map()
  return {
    register(ns, tables) {
      dicts.set(ns, tables)
      return () => {}
    },
    bind(ns) {
      return key => dicts.get(ns)?.en?.[key] ?? key
    },
    getSnapshot: () => ({ active: 'en', revision: 1 }),
    subscribe: () => () => {},
  }
}

test('chief-of-staff client registers expected slots, labels, and renders cleanly', () => {
  const clientPath = fileURLToPath(new URL('../lib/client.js', import.meta.url))
  const { id, plugin } = loadClient(clientPath, {
    react: reactStub,
    '@deepseek-ai/dsh-client-ui-primitives': primitives,
  })
  assert.equal(id, 'dsh-chief-of-staff')
  const registered = []
  const commands = []
  const cleanups = []
  const locale = createLocaleStub()
  const ctx = {
    locale,
    get: () => null,
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') cleanups.push(dispose)
    },
    inject(deps, fn) {
      if (deps.includes('commandUi')) {
        fn({
          commandUi: {
            register(def) {
              commands.push(def)
              return () => {}
            },
          },
          effect(cb) { cb() },
        })
      }
    },
    slots: {
      inject(_name, fn) {
        const res = fn()
        if (res && typeof res[Symbol.iterator] === 'function') {
          Array.from(res)
        }
      },
      register(opts, component) {
        registered.push({ opts, component })
        return () => {}
      },
    },
  }

  plugin.apply(ctx)

  const names = new Set(registered.map(r => r.opts.name))
  assert.ok(names.has('sidebar.panellist'))
  assert.ok(names.has('sidebar.panellist.trailing'))
  assert.ok(names.has('main'))
  assert.ok(names.has('conversation.session.panel.section'))
  assert.ok(names.has('conversation.session.panel.section.actions'))
  assert.ok(names.has('conversation.session.header.actions'))
  assert.ok(names.has('conversation.input.dock'))
  assert.ok(names.has('tool.call.toolview'))
  assert.equal(commands.length, 2)
  assert.equal(typeof commands[0].available, 'function')

  for (const r of registered) {
    if (typeof r.opts.label === 'function') {
      assert.ok(r.opts.label().length > 0)
    }
    const out = r.component({ sessionId: 's1', size: 16, toolName: 'cos_dispatch', phase: 'settled', block: {} })
    assert.ok(out === null || typeof out === 'object')
  }

  for (const dispose of cleanups) dispose()
})
