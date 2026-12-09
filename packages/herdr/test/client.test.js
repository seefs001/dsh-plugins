import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadClient } from '../../../test-utils/load-client.js'

const clientPath = fileURLToPath(new URL('../lib/client.js', import.meta.url))
const noop = () => null
const primitives = {
  Button: ({ children, ...props }) => ({ type: 'button', props, children: [children] }),
  HoverCard: ({ children }) => children,
  Input: props => ({ type: 'input', props, children: [] }),
  Menu: ({ anchor, ...props }) => ({ type: 'Menu', props, children: [anchor] }),
  Modal: ({ open, children, footer, ...props }) => (open ? { type: 'Modal', props, children: [children, footer] } : null),
  SegmentedTabs: ({ items = [], ...props }) => ({ type: 'SegmentedTabs', props, children: items.map(i => i.label) }),
  Switch: noop,
  Tag: ({ children, ...props }) => ({ type: 'span', props, children: [children] }),
  Toast: ({ text, ...props }) => ({ type: 'Toast', props, children: [text] }),
  Tooltip: ({ children, ...props }) => ({ type: 'Tooltip', props, children: [children] }),
  writeClipboard: async () => {},
  IconCheckOutlineRegular: noop,
  IconChevronDownOutlineRegular: noop,
  IconChevronRightOutlineRegular: noop,
  IconCloseOutlineRegular: noop,
  IconCodeOutlineRegular: noop,
  IconCompareSplitOutlineRegular: noop,
  IconCopyOutlineRegular: noop,
  IconEyeOutlineRegular: noop,
  IconPanelLeftOutlineRegular: noop,
  IconPinFillRegular: noop,
  IconPinOutlineRegular: noop,
  IconPlusOutlineRegular: noop,
  IconRefreshOutlineRegular: noop,
  IconRemoteConnectionOutlineRegular: noop,
  IconSendOutlineRegular: noop,
  IconStopFillRegular: noop,
  IconTrashOutlineRegular: noop,
  IconTreeCornerRegular: noop,
  IconWarningTriangleOutlineRegular: noop,
  IconWifiOffOutlineRegular: noop,
  IconWrapLinesOutlineRegular: noop,
}

test('dsh-herdr client applies slots, commands, and initial render cleanly', () => {
  const registeredSlots = []
  const registeredRightTabs = []
  const registeredCommands = []
  const disposers = []
  const dictionaries = {}

  const { plugin } = loadClient(clientPath, {
    '@deepseek-ai/dsh-client-ui-primitives': primitives,
  })
  assert.equal(plugin.name, 'herdr')

  const ctx = {
    effect(fn) {
      const dispose = fn()
      if (typeof dispose === 'function') disposers.push(dispose)
      return () => {}
    },
    get(key) { return this[key] },
    locale: {
      register(ns, dict) { dictionaries[ns] = dict; return () => {} },
      subscribe() { return () => {} },
      getSnapshot() { return { lang: 'en' } },
      bind(ns) { return key => dictionaries[ns]?.en?.[key] ?? key },
    },
    layout: {
      panelInfo: {
        subscribe() { return () => {} },
        getSnapshot() { return { activePanelId: null } },
      },
      selectPanel() {},
    },
    workspaces: {
      list: {
        subscribe() { return () => {} },
        getSnapshot() { return { workspaces: [] } },
      },
    },
    sidebarRight: {
      openTab() {},
    },
    sidebarRightTabs: {
      register(entry) { registeredRightTabs.push(entry); return () => {} },
    },
    theme: {
      subscribe() { return () => {} },
      getSnapshot() { return { resolved: 'dark' } },
    },
    commandUi: {
      register(def) { registeredCommands.push(def); return () => {} },
    },
    slots: {
      inject(_name, fn) { return fn() },
      register(opts, comp) {
        registeredSlots.push({ opts, comp })
        return () => {}
      },
    },
  }

  plugin.apply(ctx)

  const slotNames = new Set(registeredSlots.map(item => item.opts.name))
  assert.ok(slotNames.has('sidebar.panellist'))
  assert.ok(slotNames.has('sidebar.panellist.trailing'))
  assert.ok(slotNames.has('sidebar.session.action'))
  assert.ok(slotNames.has('sidebar.sections'))
  assert.ok(slotNames.has('sidebar.workspace.extra.rows'))
  assert.ok(slotNames.has('main'))
  assert.ok(slotNames.has('shell.overlay'))
  assert.ok(slotNames.has('sidebar.right.pane.tab'))
  assert.equal(registeredRightTabs.length, 1)
  assert.equal(registeredCommands.length, 3)

  const panelEntry = registeredSlots.find(item => item.opts.name === 'sidebar.panellist')
  assert.equal(panelEntry.opts.label(), 'Herdr')
  assert.equal(registeredRightTabs[0].title(), 'Herdr Terminals')
  for (const cmd of registeredCommands) {
    assert.equal(cmd.available(), true)
    assert.ok(typeof cmd.label() === 'string' && cmd.label().length > 0)
  }

  for (const dispose of disposers) dispose()
})
