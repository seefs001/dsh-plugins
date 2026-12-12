import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadClient } from '../../../test-utils/load-client.js'

const clientPath = fileURLToPath(new URL('../lib/client.js', import.meta.url))
const noop = () => null
const primitives = {
  Button: props => ({ type: 'Button', props }),
  FileTypeIcon: noop,
  Input: noop,
  SegmentedTabs: noop,
  Tooltip: props => ({ type: 'Tooltip', props }),
  languageForPath: () => 'javascript',
  useCodeHighlighter: () => null,
  writeClipboard: async () => true,
  IconCheckOutlineRegular: noop,
  IconChevronDownOutlineRegular: noop,
  IconChevronRightOutlineRegular: noop,
  IconCloseOutlineRegular: noop,
  IconCopyOutlineRegular: noop,
  IconFlatListOutlineRegular: noop,
  IconNowrapFillRegular: noop,
  IconRightUpOutlineRegular: noop,
  IconSearchOutlineRegular: noop,
  IconWrapFillRegular: noop,
}

test('patch-preview client registers documentPreviews override, slot entry, en/zh locales, and initial render', () => {
  let activeLang = 'en'
  let idCounter = 0
  const reactStub = {
    Fragment: Symbol('Fragment'),
    createElement: (type, props, ...children) => ({ type, props: props ?? {}, children }),
    useSyncExternalStore: (subscribe, getSnapshot) => {
      const off = subscribe(() => {})
      if (typeof off === 'function') off()
      return getSnapshot()
    },
    useState: init => [typeof init === 'function' ? init() : init, () => {}],
    useMemo: fn => fn(),
    useCallback: fn => fn,
    useEffect: () => {},
    useRef: init => ({ current: init }),
    useId: () => `pp-${++idCounter}`,
  }

  const { id, plugin } = loadClient(clientPath, {
    react: reactStub,
    '@deepseek-ai/dsh-client-ui-primitives': primitives,
  })
  assert.equal(id, 'dsh-patch-preview')

  const registeredLocales = new Map()
  const registeredSlots = []
  const registeredPreviews = []
  const disposers = []

  const ctx = {
    effect(fn) {
      const d = fn()
      if (typeof d === 'function') disposers.push(d)
      return () => {}
    },
    inject(deps, cb) {
      assert.deepEqual([...deps], ['documentPreviews'])
      cb(ctx)
      return () => {}
    },
    locale: {
      register(ns, dicts) {
        registeredLocales.set(ns, dicts)
        return () => {}
      },
      getSnapshot: () => ({ active: activeLang }),
      subscribe: () => () => {},
    },
    slots: {
      inject(_name, fn) {
        return fn()
      },
      register(options, component) {
        registeredSlots.push({ options, component })
        return () => {}
      },
    },
    documentPreviews: {
      register(def) {
        registeredPreviews.push(def)
        return () => {}
      },
    },
  }

  plugin.apply(ctx)

  const dicts = registeredLocales.get('patchPreview')
  assert.ok(dicts?.en && dicts?.zh)
  assert.deepEqual(Object.keys(dicts.en).toSorted(), Object.keys(dicts.zh).toSorted())

  assert.equal(registeredPreviews.length, 1)
  const previewDef = registeredPreviews[0]
  assert.equal(previewDef.id, 'dsh-patch-preview')
  assert.deepEqual([...previewDef.extensions], ['patch', 'diff'])
  assert.equal(previewDef.priority, 'extension')
  assert.equal(previewDef.loading, 'text-pages')
  assert.equal(previewDef.wrap, true)
  assert.equal(previewDef.title(), 'Patch')
  activeLang = 'zh-CN'
  assert.equal(previewDef.title(), '补丁视图')

  assert.equal(registeredSlots.length, 1)
  const docSlot = registeredSlots[0]
  assert.equal(docSlot.options.name, 'sidebar.right.tab.document')
  assert.equal(docSlot.options.key, 'dsh-patch-preview')

  const rendered = docSlot.component({
    content: {
      kind: 'text',
      text: 'diff --git a/a.js b/a.js\n--- a/a.js\n+++ b/a.js\n@@ -1 +1 @@\n-old\n+new\n',
      pages: [],
      eof: true,
    },
    wrap: false,
    t: k => dicts.en[k] ?? k,
  })
  assert.ok(rendered && typeof rendered === 'object')

  for (const dispose of disposers.toReversed()) dispose()
})
