import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadClient } from '../../../test-utils/load-client.js'

const clientPath = fileURLToPath(new URL('../lib/client.js', import.meta.url))
const noop = () => null

const primitives = {
  Button: ({ children, icon, ...props }) => ({ type: 'button', props, children: [icon, children] }),
  Checkbox: ({ label, ...props }) => ({ type: 'Checkbox', props, children: [label] }),
  CodeBlock: ({ code, ...props }) => ({ type: 'CodeBlock', props, children: [code] }),
  DisclosureRow: ({ title, children, collapsedContent, ...props }) => ({ type: 'DisclosureRow', props, children: [title, collapsedContent, children] }),
  FileTypeIcon: noop,
  Input: props => ({ type: 'input', props, children: [] }),
  MarkdownText: ({ text, ...props }) => ({ type: 'MarkdownText', props, children: [text] }),
  Menu: ({ anchor, ...props }) => ({ type: 'Menu', props, children: [anchor] }),
  Modal: ({ open, title, children, footer, ...props }) => (open ? { type: 'Modal', props, children: [title, children, footer] } : null),
  PathLabel: ({ path, ...props }) => ({ type: 'PathLabel', props, children: [path] }),
  QuotePreview: ({ text, ...props }) => ({ type: 'QuotePreview', props, children: [text] }),
  ReferenceChip: ({ label, detail, ...props }) => ({ type: 'ReferenceChip', props, children: [label, detail] }),
  SegmentedTabs: ({ items = [], ...props }) => ({ type: 'SegmentedTabs', props, children: items.map(i => i.label) }),
  StateDot: props => ({ type: 'StateDot', props, children: [] }),
  Tag: ({ children, ...props }) => ({ type: 'Tag', props, children: [children] }),
  TextShimmer: ({ children }) => ({ type: 'TextShimmer', props: {}, children: [children] }),
  Toast: ({ text, ...props }) => ({ type: 'Toast', props, children: [text] }),
  Tooltip: ({ children, ...props }) => ({ type: 'Tooltip', props, children: [children] }),
  writeClipboard: async () => true,
  IconCheckCircleOutlineRegular: noop,
  IconCheckOutlineRegular: noop,
  IconChevronDownOutlineRegular: noop,
  IconChevronLeftOutlineRegular: noop,
  IconCloseOutlineRegular: noop,
  IconCodeOutlineRegular: noop,
  IconEditOutlineRegular: noop,
  IconEllipsisOutlineRegular: noop,
  IconEyeOffOutlineRegular: noop,
  IconEyeOutlineRegular: noop,
  IconFilesDiffOutlineRegular: noop,
  IconInspectOutlineRegular: noop,
  IconNewChatOutlineRegular: noop,
  IconPaperPlaneOutlineRegular: noop,
  IconPaperclipOutlineRegular: noop,
  IconPinOutlineRegular: noop,
  IconPlanOutlineRegular: noop,
  IconQuestionOutlineRegular: noop,
  IconRefreshOutlineRegular: noop,
  IconRightUpOutlineRegular: noop,
  IconSearchOutlineRegular: noop,
  IconSparkleRegular: noop,
  IconTrashOutlineRegular: noop,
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
    rev: 3,
    unchanged: false,
    runtime: {
      'sess-1': { state: 'idle' },
      'sess-2': { state: 'running' },
    },
    state: {
      version: 1,
      rev: 3,
      memorials: [
        {
          id: 'mem_1',
          sessionId: 'sess-1',
          sessionTitle: 'Auth Redesign',
          workspacePath: '/repo/demo',
          title: 'Token Refresh Strategy',
          reviewStatus: 'needs-decision',
          currentVersion: 2,
          revisions: [
            {
              version: 1,
              capturedAt: 1_700_000_000_000,
              author: 'agent',
              summary: {
                conclusion: 'Initial draft conclusion.',
                impact: 'Auth middleware.',
                unverified: 'Mobile Safari untested.',
                decisionPrompt: 'Pick refresh mode.',
              },
              sections: [],
              evidence: [],
              attachments: [],
            },
            {
              version: 2,
              capturedAt: 1_700_000_060_000,
              author: 'agent',
              body: [
                '## Summary',
                '',
                'Recommend rotating refresh tokens with 15m access TTL.',
                '',
                'Cross-tab race under offline resume is not tested yet.',
                '',
                '```chart',
                '{"type":"hbar","title":"Auth Latency","unit":"ms","items":[{"label":"Rotating","value":12},{"label":"Sliding","value":9}]}',
                '```',
              ].join('\n'),
              summary: {
                conclusion: 'Recommend rotating refresh tokens with 15m access TTL.',
                impact: 'Affects web login and CLI token exchange.',
                unverified: 'Cross-tab race under offline resume is not tested yet.',
                decisionPrompt: 'Approve Option A (rotating) or Option B (sliding)?',
              },
              sections: [
                { id: 'sec-md', type: 'markdown', title: 'Architecture Notes', body: 'All refresh requests serialize per browser tab.' },
                {
                  id: 'sec-comp',
                  type: 'comparison',
                  title: 'Strategy Comparison',
                  dimensions: ['Revocation', 'Complexity'],
                  candidates: [
                    { id: 'cand-a', title: 'Rotating', summary: 'One-time token', cells: ['Immediate', 'Medium'], evidenceIds: ['ev-1'] },
                    { id: 'cand-b', title: 'Sliding', summary: 'Reusable token', cells: ['Delayed', 'Low'], evidenceIds: [] },
                  ],
                },
                { id: 'sec-ev', type: 'evidence-list', title: 'Verification Evidence', evidenceIds: ['ev-1', 'ev-2'] },
                {
                  id: 'sec-dec',
                  type: 'decision',
                  title: 'Select Refresh Mode',
                  prompt: 'Choose the token lifecycle policy for release.',
                  multiSelect: false,
                  options: [
                    { id: 'opt-a', title: 'Rotating Tokens', description: 'Revokes replay immediately', recommended: true },
                    { id: 'opt-b', title: 'Sliding Window', description: 'Simpler client retry', recommended: false },
                  ],
                },
              ],
              evidence: [
                { id: 'ev-1', claim: 'Unit tests pass for token rotation', status: 'verified', detail: '42 tests green', sourcePath: 'test/auth.test.js' },
                { id: 'ev-2', claim: 'Offline Safari resume behavior', status: 'unverified', detail: 'Needs manual check' },
              ],
              attachments: [
                { id: 'att-1', kind: 'file', label: 'spec.md', path: '/repo/demo/docs/spec.md' },
                { id: 'att-2', kind: 'diff', label: 'Workspace Changes (3 files)', seq: 12, turn: 2, fileCount: 3 },
              ],
            },
          ],
          pickedOptions: { 'sec-dec': ['opt-a'] },
          annotations: [
            {
              id: 'ann-1',
              shortId: 'Z1',
              observedVersion: 2,
              targetId: 'sec:sec-md',
              targetLabel: 'Architecture Notes',
              quote: 'serialize per browser tab',
              shape: { kind: 'rect', color: 'vermilion', x: 0.1, y: 120, w: 0.45, h: 44 },
              intent: 'question',
              note: 'How do two tabs coordinate lock release?',
              state: 'draft',
              enabled: true,
              createdAt: 1_700_000_070_000,
              updatedAt: 1_700_000_070_000,
            },
          ],
          lastDispatch: null,
          createdAt: 1_700_000_000_000,
          updatedAt: 1_700_000_070_000,
        },
        {
          id: 'mem_2',
          sessionId: 'sess-2',
          sessionTitle: 'Docs Sync',
          workspacePath: '/repo/demo',
          title: 'CLI Docs Audit',
          reviewStatus: 'unread',
          currentVersion: 1,
          revisions: [
            {
              version: 1,
              capturedAt: 1_700_000_080_000,
              author: 'agent',
              summary: { conclusion: 'Updated 5 CLI examples.', impact: 'Docs only.', unverified: '', decisionPrompt: '' },
              sections: [],
              evidence: [],
              attachments: [],
            },
          ],
          pickedOptions: {},
          annotations: [],
          lastDispatch: null,
          createdAt: 1_700_000_080_000,
          updatedAt: 1_700_000_080_000,
        },
        {
          id: 'mem_3',
          sessionId: 'sess-3',
          sessionTitle: 'Old Task',
          workspacePath: '/repo/demo',
          title: 'Completed Migration',
          reviewStatus: 'done',
          currentVersion: 1,
          revisions: [
            {
              version: 1,
              capturedAt: 1_700_000_010_000,
              author: 'agent',
              summary: { conclusion: 'Migration done.', impact: 'None.', unverified: '', decisionPrompt: '' },
              sections: [],
              evidence: [],
              attachments: [],
            },
          ],
          pickedOptions: {},
          annotations: [],
          lastDispatch: null,
          createdAt: 1_700_000_010_000,
          updatedAt: 1_700_000_010_000,
        },
      ],
    },
  }
}

function setupClient({ fetchImpl, preExistingCommands = [], withSideChat = false } = {}) {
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
  const openedResources = []
  const openedTabs = []
  const openedSessions = []
  const activatedViews = []
  const userTextRules = []
  const fetchCalls = []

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

  const layout = { selectPanel: id => selectedPanels.push(id) }
  const sidebarRight = {
    openResource: (address, opts) => openedResources.push({ address, opts }),
    openTab: (kind, opts) => openedTabs.push({ kind, opts }),
  }

  const defaultFetch = async (url, opts) => {
    fetchCalls.push({ url, opts })
    return { ok: true, status: 200, json: async () => samplePayload() }
  }

  const services = {
    fetch: fetchImpl ?? defaultFetch,
    uiWorkspace: { openSession: id => openedSessions.push(id) },
    uiConversation: {
      userText: {
        register: rule => {
          userTextRules.push(rule)
          return () => {}
        },
      },
      binding: id => ({
        activate: view => activatedViews.push({ id, view }),
      }),
    },
    sidebarRightTabs: { get: kind => (withSideChat && kind === 'side-chat' ? { id: 'side-chat', kind: 'side-chat' } : undefined) },
  }

  const ctx = {
    locale,
    layout,
    sidebarRight,
    get: name => services[name] ?? null,
    effect: (fn, label) => (label === 'memorial: cleanup' ? undefined : fn()),
    inject: (_deps, cb) => {
      cb({ ...ctx, commandUi, uiConversation: services.uiConversation })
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
    openedResources,
    openedTabs,
    openedSessions,
    activatedViews,
    userTextRules,
    fetchCalls,
    setLocale: lang => { active = lang },
  }
}

test('memorial client registers aligned en/zh dicts, sidebar, conversation.view, toolviews, clickable chat chip, and /memorial command', () => {
  const { id, dicts, slots, commands, selectedPanels, openedSessions, activatedViews, userTextRules, setLocale } = setupClient()
  assert.equal(id, 'dsh-memorial')

  const baseDict = dicts.get('memorial')
  assert.ok(baseDict?.en && baseDict?.zh)
  assert.deepEqual(Object.keys(baseDict.en).toSorted(), Object.keys(baseDict.zh).toSorted())

  const panelEntry = slots.get('sidebar.panellist:memorial')
  assert.ok(panelEntry)
  assert.equal(panelEntry.options.order, 36)
  assert.equal(panelEntry.options.label(), 'Memorials')
  setLocale('zh')
  assert.equal(panelEntry.options.label(), '奏折')
  setLocale('en')
  const iconEl = panelEntry.component({ size: 16 })
  const renderedIcon = typeof iconEl.type === 'function' ? iconEl.type(iconEl.props) : iconEl
  assert.equal(renderedIcon.type, 'svg')

  const convViewEntry = slots.get('conversation.view:memorial')
  assert.ok(convViewEntry)
  assert.equal(convViewEntry.options.order, 5)
  assert.equal(convViewEntry.options.label(), 'Memorial')
  assert.equal(convViewEntry.options.inject('sess-1')?.sessionId, 'sess-1')
  setLocale('zh')
  assert.equal(convViewEntry.options.label(), '奏折')
  setLocale('en')

  const submitTool = slots.get('tool.call.toolview:memorial_submit')
  const readTool = slots.get('tool.call.toolview:memorial_read')
  assert.ok(submitTool)
  assert.ok(readTool)
  const submitEl = submitTool.component({
    toolName: 'memorial_submit',
    phase: 'result',
    block: {
      kind: 'tool_result',
      call: { id: 'c1', argsRaw: '{"title":"Token Refresh Strategy","summary":{"conclusion":"Rotate tokens"}}' },
      content: [{ type: 'text', text: '{"ok":true,"memorialId":"mem_1","version":2}' }],
    },
    useDisclosure: () => ({ expanded: true, toggle: () => {} }),
  })
  assert.equal(submitEl.props['data-tool'], 'memorial_submit')
  assert.equal(submitEl.props['data-state'], 'ok')
  const submitText = collectText(submitEl).join(' ')
  assert.match(submitText, /Token Refresh Strategy/)
  assert.match(submitText, /Open Memorial/)

  const readEl = readTool.component({
    toolName: 'memorial_read',
    phase: 'result',
    block: {
      kind: 'tool_result',
      call: { id: 'c2', argsRaw: '{"action":"list"}' },
      content: [{ type: 'text', text: '{"ok":true,"total":3,"memorials":[]}' }],
    },
    useDisclosure: () => ({ expanded: false, toggle: () => {} }),
  })
  assert.equal(readEl.props['data-tool'], 'memorial_read')
  assert.equal(readEl.props['data-state'], 'ok')

  const cmd = commands.get('memorial')
  assert.ok(cmd)
  assert.equal(typeof cmd.available, 'function')
  assert.equal(cmd.available({}), true)
  assert.equal(typeof cmd.icon, 'function')
  cmd.ui.run({ sessionId: 'sess-1' })
  assert.deepEqual(selectedPanels, ['memorial'])

  assert.equal(userTextRules.length, 1)
  const parsedChip = userTextRules[0].match('[[memorial:mem_1@v2#Z1|Token Refresh Strategy]] ok', 0)
  assert.ok(parsedChip)
  assert.equal(parsedChip.data.memorialId, 'mem_1')
  assert.equal(parsedChip.data.version, 2)
  assert.deepEqual(Array.from(parsedChip.data.focusIds), ['Z1'])
  assert.equal(parsedChip.data.title, 'Token Refresh Strategy')

  const chipSlot = slots.get('conversation.user.text.node:memorial')
  assert.ok(chipSlot)
  const chipEl = chipSlot.component({ node: parsedChip, sessionId: 'sess-1', interactive: true })
  assert.match(collectText(chipEl).join(' '), /Token Refresh Strategy/)
  const refChip = findNode(chipEl, node => node.type === 'ReferenceChip')
  assert.ok(refChip)
  assert.equal(typeof refChip.props.onActivate, 'function')
  refChip.props.onActivate()
  assert.deepEqual(openedSessions, ['sess-1'])
  assert.deepEqual(activatedViews, [{ id: 'sess-1', view: 'memorial' }])
})

test('memorial /memorial command falls back to memorial-inbox when name is taken', () => {
  const { commands } = setupClient({ preExistingCommands: ['memorial'] })
  assert.equal(commands.has('memorial'), false)
  const fallback = commands.get('memorial-inbox')
  assert.ok(fallback)
  assert.equal(typeof fallback.available, 'function')
  assert.equal(fallback.available({}), true)
  assert.equal(typeof fallback.icon, 'function')
})

test('main inbox, sidebar badge, and conversation.view render hydrated memorials, sections, and empty collect state', async () => {
  const { dicts, slots, commands, fetchCalls } = setupClient({ withSideChat: true })

  const badgeEntry = slots.get('sidebar.panellist.trailing:memorial')
  assert.ok(badgeEntry)
  assert.equal(badgeEntry.component({ wide: true }), null)

  commands.get('memorial').ui.run({})
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.ok(fetchCalls.some(c => String(c.url).startsWith('/memorial/state')))

  const badgeEl = badgeEntry.component({ wide: true })
  assert.ok(badgeEl)
  assert.equal(collectText(badgeEl).join(''), '2')

  const mainEntry = slots.get('main:memorial')
  assert.ok(mainEntry)
  const inboxTree = mainEntry.component({})

  const pageDict = dicts.get('memorial-page')
  assert.ok(pageDict?.en && pageDict?.zh)
  assert.deepEqual(Object.keys(pageDict.en).toSorted(), Object.keys(pageDict.zh).toSorted())

  const inboxText = collectText(inboxTree).join(' ')
  assert.match(inboxText, /Token Refresh Strategy/)
  assert.match(inboxText, /Recommend rotating refresh tokens/)
  assert.match(inboxText, /Cross-tab race under offline resume/)
  assert.match(inboxText, /Auth Latency/)
  assert.match(inboxText, /Select Refresh Mode/)
  assert.match(inboxText, /Rotating Tokens/)
  assert.match(inboxText, /Mark Reviewed/)
  assert.match(inboxText, /Update/)
  assert.match(inboxText, /Send Revision/)
  assert.match(inboxText, /Ask Only/)
  const sideChatBtn = findNode(inboxTree, node => node.type === 'button' && node.props?.['aria-label'] === 'Side Chat')
  assert.ok(sideChatBtn)

  const convViewEntry = slots.get('conversation.view:memorial')
  const populatedConv = convViewEntry.component({ sessionId: 'sess-1' })
  assert.match(collectText(populatedConv).join(' '), /Token Refresh Strategy/)

  const emptyConv = convViewEntry.component({ sessionId: 'sess-empty' })
  const emptyText = collectText(emptyConv).join(' ')
  assert.match(emptyText, /No Memorial for This Session Yet/)
  assert.match(emptyText, /Generate Memorial/)
  assert.match(emptyText, /Collect Artifacts/)
  const collectBtn = findNode(emptyConv, node => node.type === 'button' && collectText(node).join(' ').includes('Collect Artifacts'))
  assert.ok(collectBtn)

  const settingsEntry = slots.get('settings.section:memorial')
  const settingsIconEntry = slots.get('settings.section.icon:memorial')
  assert.ok(settingsEntry && settingsIconEntry)
  assert.equal(settingsEntry.options.label(), 'Memorials')
  const settingsTree = settingsEntry.component({})
  assert.match(collectText(settingsTree).join(' '), /Memorial Generator/)
})
