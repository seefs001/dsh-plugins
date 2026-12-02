import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadClient } from '../../../test-utils/load-client.js'

const clientPath = fileURLToPath(new URL('../lib/client.js', import.meta.url))
const noop = () => null
const primitives = {
  Button: ({ children, ...props }) => ({ type: 'button', props, children: [children] }),
  Checkbox: ({ label, ...props }) => ({ type: 'Checkbox', props, children: [label] }),
  DisclosureRow: ({ children, collapsedContent, ...props }) => ({ type: 'DisclosureRow', props, children: [collapsedContent, children] }),
  Input: props => ({ type: 'input', props, children: [] }),
  MarkdownText: ({ children, ...props }) => ({ type: 'MarkdownText', props, children: [children] }),
  Menu: ({ anchor, ...props }) => ({ type: 'Menu', props, children: [anchor] }),
  Modal: ({ open, children, footer, ...props }) => (open ? { type: 'Modal', props, children: [children, footer] } : null),
  SegmentedTabs: ({ items = [], ...props }) => ({ type: 'SegmentedTabs', props, children: items.map(i => i.label) }),
  StateDot: noop,
  Switch: noop,
  Tag: ({ children, ...props }) => ({ type: 'span', props, children: [children] }),
  TextShimmer: ({ children }) => ({ type: 'span', props: {}, children: [children] }),
  Toast: ({ open, message, ...props }) => (open ? { type: 'Toast', props, children: [message] } : null),
  Tooltip: ({ children, ...props }) => ({ type: 'Tooltip', props, children: [children] }),
  writeClipboard: async () => {},
  IconBranchOutlineRegular: noop,
  IconChecklistOutlineRegular: noop,
  IconChevronDownOutlineRegular: noop,
  IconChevronLeftOutlineRegular: noop,
  IconChevronRightOutlineRegular: noop,
  IconChevronUpOutlineRegular: noop,
  IconClockOutlineRegular: noop,
  IconCloseOutlineRegular: noop,
  IconCopyOutlineRegular: noop,
  IconEditOutlineRegular: noop,
  IconEllipsisOutlineRegular: noop,
  IconFlatListOutlineRegular: noop,
  IconInspectOutlineRegular: noop,
  IconLinkOutlineRegular: noop,
  IconListPenOutlineRegular: noop,
  IconNewChatOutlineRegular: noop,
  IconPlayOutlineRegular: noop,
  IconPlusOutlineRegular: noop,
  IconRefreshOutlineRegular: noop,
  IconRightUpOutlineRegular: noop,
  IconSearchOutlineRegular: noop,
  IconSettingsOutlineRegular: noop,
  IconSlidersTwoOutlineRegular: noop,
  IconTrashOutlineRegular: noop,
  IconWarningTriangleOutlineRegular: noop,
}

function collectText(node, out = []) {
  if (node == null || typeof node === 'boolean') return out
  if (typeof node === 'string' || typeof node === 'number') {
    out.push(String(node))
    return out
  }
  if (Array.isArray(node)) {
    for (const item of node) collectText(item, out)
    return out
  }
  if (typeof node === 'object') {
    if (typeof node.type === 'function') {
      const fnProps = node.props?.children !== undefined ? node.props : { ...node.props, children: node.children }
      collectText(node.type(fnProps), out)
      return out
    }
    if (node.children) collectText(node.children, out)
    if (node.props?.children) collectText(node.props.children, out)
  }
  return out
}

function findNode(node, predicate) {
  if (node == null || typeof node !== 'object') return null
  if (Array.isArray(node)) {
    for (const item of node) {
      const hit = findNode(item, predicate)
      if (hit) return hit
    }
    return null
  }
  if (predicate(node)) return node
  if (typeof node.type === 'function') {
    const fnProps = node.props?.children !== undefined ? node.props : { ...node.props, children: node.children }
    const hit = findNode(node.type(fnProps), predicate)
    if (hit) return hit
  }
  if (node.children) {
    const hit = findNode(node.children, predicate)
    if (hit) return hit
  }
  if (node.props?.children) {
    const hit = findNode(node.props.children, predicate)
    if (hit) return hit
  }
  return null
}

function samplePayload() {
  return {
    ok: true,
    rev: 4,
    unchanged: false,
    capabilities: { worktrees: true },
    runtime: { 'sess-1': { state: 'needs_attention', reason: 'approval', detail: 'Approval required' } },
    sessionContext: {
      sessionId: 'sess-1',
      cwd: '/repo/dsh',
      activeTaskId: 'tsk_1',
      mentionedTaskIds: ['tsk_2'],
    },
    state: {
      version: 1,
      rev: 4,
      settings: { autoMoveToReviewOnTurnEnd: false },
      projects: [{ id: 'prj_1', key: 'DSH', name: 'DSH', cwd: '/repo/dsh', nextNumber: 4, color: '#8b5cf6', version: 1 }],
      stages: [
        { id: 'stg_todo', projectId: null, name: 'Todo', color: '#8b8f98', category: 'unstarted', position: 0, collapsedByDefault: false, version: 1 },
        { id: 'stg_prog', projectId: null, name: 'In Progress', color: '#f2c94c', category: 'started', position: 1, collapsedByDefault: false, version: 1 },
        { id: 'stg_done', projectId: null, name: 'Done', color: '#4cb782', category: 'completed', position: 2, collapsedByDefault: false, version: 1 },
      ],
      labels: [],
      tasks: [
        {
          id: 'tsk_1', projectId: 'prj_1', number: 1, title: 'Ship task board', description: 'Main card',
          statusId: 'stg_prog', priority: 'high', position: 0, labelIds: [], parentTaskId: null, dueAt: null,
          primarySessionId: 'sess-1', sessionIds: ['sess-1'], notes: [], version: 1, createdAt: 10, updatedAt: 20, completedAt: null,
        },
        {
          id: 'tsk_sub', projectId: 'prj_1', number: 3, title: 'Write client tests', description: '',
          statusId: 'stg_todo', priority: 'none', position: 0, labelIds: [], parentTaskId: 'tsk_1', dueAt: null,
          primarySessionId: null, sessionIds: [], notes: [], version: 1, createdAt: 12, updatedAt: 18, completedAt: null,
        },
        {
          id: 'tsk_2', projectId: 'prj_1', number: 2, title: 'Review docs sync', description: '',
          statusId: 'stg_todo', priority: 'medium', position: 1, labelIds: [], parentTaskId: null, dueAt: null,
          primarySessionId: null, sessionIds: [], notes: [], version: 1, createdAt: 11, updatedAt: 15, completedAt: null,
        },
      ],
      sessionLinks: {
        'sess-1': { activeTaskId: 'tsk_1', updatedAt: 20 },
      },
    },
  }
}

function setupClient({ fetchImpl, preExistingCommands = [] } = {}) {
  const reactStub = {
    Fragment: Symbol('Fragment'),
    createElement: (type, props, ...children) => ({ type, props: props ?? {}, children }),
    useSyncExternalStore: (subscribe, getSnapshot) => {
      const off = subscribe(() => {})
      if (typeof off === 'function') off()
      return getSnapshot()
    },
    useState: init => [typeof init === 'function' ? init() : init, () => {}],
    useId: () => 'test-id',
    useMemo: fn => fn(),
    useRef: current => ({ current }),
    useCallback: fn => fn,
    useEffect: () => {},
    useLayoutEffect: () => {},
  }

  const loaded = loadClient(clientPath, {
    react: reactStub,
    '@deepseek-ai/dsh-client-ui-primitives': primitives,
  })

  let active = 'en'
  const dicts = new Map()
  const slots = new Map()
  const commands = new Map()
  const takenCommands = new Set(preExistingCommands)
  const selectedPanels = []
  const openedSessions = []

  const locale = {
    register(ns, localeOrDicts, dict) {
      let byLang = dicts.get(ns)
      if (!byLang) {
        byLang = {}
        dicts.set(ns, byLang)
      }
      if (typeof localeOrDicts === 'string') byLang[localeOrDicts] = dict
      else Object.assign(byLang, localeOrDicts)
      return () => {}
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

  const commandUi = {
    register(spec) {
      if (takenCommands.has(spec.name) || commands.has(spec.name)) {
        throw new Error(`duplicate contribution "${spec.name}"`)
      }
      commands.set(spec.name, spec)
      return () => { commands.delete(spec.name) }
    },
  }

  const services = {
    layout: { selectPanel: id => selectedPanels.push(id) },
    uiWorkspace: { openSession: id => openedSessions.push(id) },
    fetch: fetchImpl ?? (async () => ({ ok: true, status: 200, json: async () => samplePayload() })),
  }

  const ctx = {
    locale,
    get: name => services[name] ?? null,
    effect: (fn, label) => (label === 'task-board: cleanup' ? undefined : fn()),
    inject: (deps, cb) => {
      const child = {
        ...ctx,
        commandUi,
      }
      cb(child)
    },
    slots: {
      inject: (_name, fn) => {
        const res = fn()
        if (res && typeof res[Symbol.iterator] === 'function') Array.from(res)
      },
      register: (options, component) => {
        slots.set(`${options.name}:${options.id ?? options.key ?? ''}`, { options, component })
        return () => {}
      },
    },
  }

  loaded.plugin.apply(ctx)
  return {
    id: loaded.id,
    plugin: loaded.plugin,
    dicts,
    slots,
    commands,
    selectedPanels,
    openedSessions,
    setLocale: lang => { active = lang },
  }
}

test('task-board client registers aligned en/zh dicts, sidebar, session panel, toolviews, and commands', () => {
  const { id, dicts, slots, commands, selectedPanels, setLocale } = setupClient()
  assert.equal(id, 'dsh-task-board')

  const registered = dicts.get('task-board')
  assert.ok(registered?.en && registered?.zh)
  assert.deepEqual(Object.keys(registered.en).toSorted(), Object.keys(registered.zh).toSorted())

  const panelEntry = slots.get('sidebar.panellist:task-board')
  assert.ok(panelEntry)
  assert.equal(panelEntry.options.order, 35)
  assert.equal(panelEntry.options.label(), 'Task Board')
  setLocale('zh')
  assert.equal(panelEntry.options.label(), '任务看板')
  setLocale('en')
  const iconEl = panelEntry.component({ size: 16 })
  const renderedIcon = typeof iconEl.type === 'function' ? iconEl.type(iconEl.props) : iconEl
  assert.equal(renderedIcon.type, 'svg')

  const sectionEntry = slots.get('conversation.session.panel.section:task-board')
  assert.ok(sectionEntry)
  assert.equal(sectionEntry.options.order, 140)
  assert.equal(sectionEntry.options.label(), 'Task Board')
  setLocale('zh')
  assert.equal(sectionEntry.options.label(), '任务看板')
  setLocale('en')

  const readTool = slots.get('tool.call.toolview:board_read')
  const writeTool = slots.get('tool.call.toolview:board_write')
  assert.ok(readTool)
  assert.ok(writeTool)
  const readEl = readTool.component({
    toolName: 'board_read',
    phase: 'result',
    block: { kind: 'tool_result', call: { argsRaw: '{"action":"list"}' }, content: [{ type: 'text', text: '{"total":3,"tasks":[]}' }] },
    useDisclosure: () => ({ expanded: false, toggle: () => {} }),
  })
  assert.equal(readEl.props['data-tool'], 'board_read')
  assert.equal(readEl.props['data-state'], 'ok')
  const writeEl = writeTool.component({
    toolName: 'board_write',
    phase: 'result',
    block: { kind: 'tool_result', call: { argsRaw: '{"action":"create","title":"Fix bug"}' }, content: [{ type: 'text', text: '{"ok":true,"identifier":"DSH-9"}' }] },
    useDisclosure: () => ({ expanded: false, toggle: () => {} }),
  })
  assert.equal(writeEl.props['data-tool'], 'board_write')
  assert.equal(writeEl.props['data-state'], 'ok')

  const boardCmd = commands.get('board')
  const taskCmd = commands.get('task')
  assert.ok(boardCmd)
  assert.ok(taskCmd)
  assert.equal(typeof boardCmd.available, 'function')
  assert.equal(typeof taskCmd.available, 'function')
  assert.equal(boardCmd.available({}), true)
  assert.equal(taskCmd.available({}), true)
  boardCmd.ui.run({})
  assert.deepEqual(selectedPanels, ['task-board'])

  const assistEntry = slots.get('conversation.chat.assistant-actions:task-board')
  assert.ok(assistEntry)
  const assistText = collectText(assistEntry.component({ sessionId: 'sess-1' })).join(' ')
  assert.match(assistText, /To Board/)
})

test('task-board /task command falls back to board-task when task name is taken', () => {
  const { commands } = setupClient({ preExistingCommands: ['task'] })
  assert.equal(commands.has('task'), false)
  assert.ok(commands.get('board-task'))
  assert.equal(commands.get('board-task').ui.kind, 'popupSelect')
})

test('composer dock hides when unbound and renders bound chip, panel card, and attention badge when hydrated', async () => {
  const { slots, commands } = setupClient()
  const dockEntry = slots.get('conversation.composer.dock:task-board')
  const badgeEntry = slots.get('sidebar.panellist.trailing:task-board')
  const sectionEntry = slots.get('conversation.session.panel.section:task-board')
  const actionsEntry = slots.get('conversation.session.panel.section.actions:task-board')
  assert.ok(dockEntry)
  assert.ok(badgeEntry)
  assert.ok(sectionEntry)
  assert.ok(actionsEntry)

  assert.equal(dockEntry.component({ sessionId: 'sess-unbound' }), null)
  assert.equal(badgeEntry.component({ wide: true }), null)

  const options = await commands.get('task').ui.options({ sessionId: 'sess-1' })
  assert.equal(options[0].id, '__new__')
  assert.ok(options.some(opt => opt.id === 'tsk_1' && opt.active === true))

  assert.equal(dockEntry.component({ sessionId: 'sess-unbound' }), null)
  const boundDock = dockEntry.component({ sessionId: 'sess-1' })
  assert.ok(boundDock)
  assert.equal(boundDock.props['data-task-board-dock'], 'DSH-1')
  const dockText = collectText(boundDock).join(' ')
  assert.match(dockText, /DSH-1/)
  assert.match(dockText, /Ship task board/)
  assert.match(dockText, /In Progress/)

  const badgeEl = badgeEntry.component({ wide: true })
  assert.ok(badgeEl)
  assert.equal(collectText(badgeEl).join(''), '1')

  const progressEl = actionsEntry.component({ sessionId: 'sess-1' })
  assert.equal(collectText(progressEl).join(''), 'DSH-1 · In Progress')

  const boundSection = sectionEntry.component({ sessionId: 'sess-1' })
  const sectionText = collectText(boundSection).join(' ')
  assert.match(sectionText, /DSH-1/)
  assert.match(sectionText, /Ship task board/)
  assert.match(sectionText, /Write client tests/)
  assert.match(sectionText, /Review docs sync/)

  const unboundSection = sectionEntry.component({ sessionId: 'sess-unbound' })
  assert.ok(findNode(unboundSection, node => node.props?.['data-session-panel-row'] !== undefined))
  assert.match(collectText(unboundSection).join(' '), /Link or create task/)
})

test('main slot lazy-loads client.board.js via syncChunk and renders initial board UI', async () => {
  const { slots, commands, plugin } = setupClient()
  await commands.get('task').ui.options({ sessionId: 'sess-1' })

  const mainEntry = slots.get('main:task-board')
  assert.ok(mainEntry)
  const boardTree = mainEntry.component({})
  assert.ok(findNode(boardTree, node => node.props?.className === 'tbp-root'))
  const boardText = collectText(boardTree).join(' ')
  assert.match(boardText, /Ship task board/)

  const bus = plugin._internal.hashMenuBus()
  assert.ok(bus)
  assert.equal(bus.isActiveHost('task-board'), true)
  const src = bus.listSources().find(item => item.id === 'task-board')
  assert.ok(src)
  assert.equal(src.order, 35)
  assert.equal(src.title(), 'Tasks')
  const hits = src.getItems('sess-1', 'DSH-1')
  assert.equal(hits.length, 1)
  assert.equal(hits[0].name, 'DSH-1')
  let inserted = null
  const span = { start: 0, end: 6, draftRev: 1 }
  src.pick(hits[0].raw, { span, inputActions: { insertText: (text, s) => { inserted = { text, s } } } })
  assert.deepEqual(inserted, { text: 'DSH-1 ', s: span })
})
