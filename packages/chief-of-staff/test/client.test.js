import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadClient } from '../../../test-utils/load-client.js'

const noop = () => null
const primitives = {
  Button: function Button(props) { return props },
  Checkbox: function Checkbox(props) { return props },
  DisclosureRow: noop,
  InspectButton: noop,
  Input: noop,
  MarkdownText: noop,
  Menu: noop,
  Modal: noop,
  StateDot: function StateDot(props) { return props },
  Tag: function Tag(props) { return props },
  TextShimmer: noop,
  Toast: { success: noop, error: noop },
  Tooltip: noop,
  IconCheckOutlineRegular: noop,
  IconChevronDownOutlineRegular: noop,
  IconChevronRightOutlineRegular: noop,
  IconClockOutlineRegular: noop,
  IconCloseOutlineRegular: noop,
  IconCodeOutlineRegular: noop,
  IconCopyOutlineRegular: noop,
  IconEditOutlineRegular: noop,
  IconEllipsisOutlineRegular: noop,
  IconNewChatOutlineRegular: noop,
  IconPauseOutlineRegular: noop,
  IconPlayOutlineRegular: noop,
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

test('Action Card partial failure locks ok items, keeps failed precondition items checkable/retryable with error details, and preserves narrow/light CSS', async () => {
  const hookStates = new Map()
  let activeComp = null
  let hookIdx = 0
  const pendingEffects = []

  const statefulReact = {
    Fragment: Symbol('Fragment'),
    memo: fn => fn,
    createElement: (type, props, ...children) => ({ type, props: props ?? {}, children }),
    useSyncExternalStore: (subscribe, getSnapshot) => {
      const off = subscribe(() => {})
      if (typeof off === 'function') off()
      return getSnapshot()
    },
    useState: init => {
      const key = `${activeComp}:${hookIdx++}`
      if (!hookStates.has(key)) hookStates.set(key, typeof init === 'function' ? init() : init)
      const setter = next => {
        const cur = hookStates.get(key)
        hookStates.set(key, typeof next === 'function' ? next(cur) : next)
      }
      return [hookStates.get(key), setter]
    },
    useMemo: (fn, deps) => {
      const key = `${activeComp}:memo:${hookIdx++}`
      const prev = hookStates.get(key)
      const same = prev && Array.isArray(deps) && Array.isArray(prev.deps)
        && deps.length === prev.deps.length && deps.every((v, i) => Object.is(v, prev.deps[i]))
      if (same) return prev.value
      const value = fn()
      hookStates.set(key, { deps, value })
      return value
    },
    useRef: current => {
      const key = `${activeComp}:${hookIdx++}`
      if (!hookStates.has(key)) hookStates.set(key, { current })
      return hookStates.get(key)
    },
    useEffect: fn => {
      const key = `${activeComp}:${hookIdx++}`
      if (!hookStates.has(key)) {
        hookStates.set(key, true)
        pendingEffects.push(fn)
      }
    },
    useCallback: fn => {
      hookIdx++
      return fn
    },
  }

  const chatPath = fileURLToPath(new URL('../lib/client.chat.js', import.meta.url))
  const { plugin: chatMod } = loadClient(chatPath, {
    react: statefulReact,
    '@deepseek-ai/dsh-client-ui-primitives': primitives,
  })
  const locale = createLocaleStub()
  const desk = { id: 'dsh', name: 'DSH 总控', dispatchDefaults: { useWorktree: true } }
  const snap = {
    loaded: true,
    desks: [{ desk, inbox: [], dispatches: [], needsAttention: [] }],
    defaultDeskId: 'dsh',
    sessionMap: new Map(),
    allBoardProjects: [{ id: 'prj_1', key: 'DP', name: 'dsh-plugins', cwd: '/repo/dsh-plugins' }],
    allBoardStages: [],
    projectClaimMap: {},
    availableEngines: null,
  }
  const displayItems = Object.fromEntries(['1a', '1b', '1c', '1d', '1e', '1u'].map(id => [id, {
    current: { v: 1, kind: 'task', deskId: 'dsh', projectId: 'prj_1', projectName: 'dsh-plugins', title: `Task ${id}`, isNew: true, useWorktree: true },
    first: { v: 1, kind: 'task', deskId: 'dsh', projectId: 'prj_1', projectName: 'dsh-plugins', title: `Task ${id}`, isNew: true, useWorktree: true },
    token: `tok-${id}`,
  }]))

  const views = chatMod.createChatViews({
    t: k => k,
    tf: (fn, key, vars = {}) => String(fn(key)).replace(/\{(\w+)\}/g, (_m, k) => String(vars[k] ?? '')),
    trLookup: (fn, prefix, suffix) => (suffix ? fn(`${prefix}${suffix}`) : ''),
    stageLabel: (_tr, s) => s,
    relTime: () => '',
    fetchJson: async url => {
      if (url === '/chief-of-staff/action-displays') {
        return { cards: { 'card-p1': { deskId: 'dsh', items: displayItems } } }
      }
      return {}
    },
    wrapTip: (_tip, el) => el,
    colorDot: () => null,
    isFn: v => typeof v === 'function',
    isComp: v => typeof v === 'function',
    isStr: v => typeof v === 'string' && v.length > 0,
    clippedText: s => s,
    btn: () => null,
    panelRow: () => null,
    IconCompass: noop,
    IconShift: noop,
    IconBoardMini: noop,
    IconChevronUpOutlineRegular: noop,
    IconCloseOutlineRegular: noop,
    useLocaleRev: () => 1,
    useSlice: selector => selector(snap),
    getSnap: () => snap,
    findViewBySession: () => null,
    refresh: () => Promise.resolve(),
    loadModelCatalog: () => Promise.resolve(null),
    openSession: () => {},
    openArtifact: () => {},
    openBoard: () => {},
    openBoardTask: () => {},
    openBoardRoutine: () => {},
    openDeskPanel: () => {},
    openDeskChat: () => {},
    registerChatLocale: (ns, tables) => locale.register(ns, tables),
    bindChatLocale: ns => locale.bind(ns),
  })

  const renderTree = (node, depth = 0) => {
    if (!node || typeof node !== 'object' || depth > 40) return node
    if (Array.isArray(node)) return node.map(c => renderTree(c, depth + 1))
    if (typeof node.type === 'function' && node.type !== primitives.Button && node.type !== primitives.Checkbox && node.type !== primitives.StateDot && node.type !== primitives.Tag) {
      activeComp = `${node.type.name || 'anon'}:${depth}`
      hookIdx = 0
      const out = node.type(node.props)
      return renderTree(out, depth + 1)
    }
    return { ...node, children: (node.children ?? []).map(c => renderTree(c, depth + 1)) }
  }

  const collectNodes = (node, pred, out = []) => {
    if (!node || typeof node !== 'object') return out
    if (Array.isArray(node)) {
      for (const c of node) collectNodes(c, pred, out)
      return out
    }
    if (pred(node)) out.push(node)
    for (const c of node.children ?? []) collectNodes(c, pred, out)
    return out
  }

  const collectText = node => {
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    if (!node || typeof node !== 'object') return ''
    if (Array.isArray(node)) return node.map(collectText).join(' ')
    return (node.children ?? []).map(collectText).join(' ')
  }

  const actCalls = []
  const props = {
    sessionId: 'lead-1',
    proposal: {
      cardId: 'card-p1',
      details: {
        deskId: 'dsh',
        actions: [
          { id: '1a', op: 'dispatch', label: 'Task 1a', title: 'Task 1a', projectId: 'prj_1', useWorktree: true, recommended: true },
          { id: '1b', op: 'dispatch', label: 'Task 1b', title: 'Task 1b', projectId: 'prj_1', useWorktree: true, recommended: true },
          { id: '1c', op: 'dispatch', label: 'Task 1c', title: 'Task 1c', projectId: 'prj_1', useWorktree: true, recommended: false },
          { id: '1d', op: 'dispatch', label: 'Task 1d', title: 'Task 1d', projectId: 'prj_1', useWorktree: true, recommended: false },
          { id: '1u', op: 'dispatch', label: 'Task 1u', title: 'Task 1u', projectId: 'prj_1', useWorktree: true, recommended: false },
        ],
      },
    },
    decision: {
      cardId: 'card-p1',
      phase: 'partial',
      data: {
        deskId: 'dsh',
        results: {
          '1a': { ok: true, taskId: 'tsk_1', identifier: 'DP-273', sessionId: 's-1a' },
          '1b': { ok: true, taskId: 'tsk_2', identifier: 'DP-274', sessionId: 's-1b' },
          '1c': {
            ok: false,
            code: 'dispatch_precondition_failed',
            taskId: 'tsk_3',
            identifier: 'DP-275',
            sessionId: null,
            error: 'Worker not started: Worker directory does not match requested isolation',
          },
          '1d': {
            ok: false,
            code: 'dispatch_precondition_failed',
            taskId: 'tsk_4',
            identifier: 'DP-276',
            sessionId: null,
            error: 'Worker not started: worktree branch already exists: wave1/w1-d',
          },
          '1u': {
            ok: false,
            code: 'dispatch_outcome_unknown',
            unknown: true,
            taskId: 'tsk_5',
            identifier: 'DP-277',
            error: 'Prompt acceptance unknown',
          },
        },
      },
    },
    act: async (verb, payload) => {
      actCalls.push({ verb, payload })
      return { status: 'settled', decision: props.decision }
    },
  }

  renderTree(statefulReact.createElement(views.CosActionCardBody, props))
  for (const eff of pendingEffects.splice(0)) eff()
  await new Promise(resolve => setTimeout(resolve, 10))
  const tree = renderTree(statefulReact.createElement(views.CosActionCardBody, props))

  const checkboxes = collectNodes(tree, n => n.type === primitives.Checkbox)
  assert.equal(checkboxes.length, 5)
  assert.equal(checkboxes[0].props.checked, true)
  assert.equal(checkboxes[0].props.disabled, true)
  assert.equal(checkboxes[1].props.checked, true)
  assert.equal(checkboxes[1].props.disabled, true)
  assert.equal(checkboxes[2].props.checked, true)
  assert.equal(checkboxes[2].props.disabled, false)
  assert.equal(checkboxes[3].props.checked, true)
  assert.equal(checkboxes[3].props.disabled, false)
  assert.equal(checkboxes[4].props.checked, false)
  assert.equal(checkboxes[4].props.disabled, true)

  const retry1c = collectNodes(tree, n => n.type === primitives.Button && n.props['data-cos-retry'] === '1c')
  const retry1d = collectNodes(tree, n => n.type === primitives.Button && n.props['data-cos-retry'] === '1d')
  const retry1u = collectNodes(tree, n => n.type === primitives.Button && n.props['data-cos-retry'] === '1u')
  assert.equal(retry1c.length, 1)
  assert.equal(retry1c[0].props.disabled, false)
  assert.equal(retry1d.length, 1)
  assert.equal(retry1d[0].props.disabled, false)
  assert.equal(retry1u.length, 0)

  const alertsText = collectNodes(tree, n => n.type === 'span' && n.props.role === 'alert').map(collectText).join(' | ')
  assert.ok(alertsText.includes('Worker directory does not match requested isolation'))
  assert.ok(alertsText.includes('DP-275'))
  assert.ok(alertsText.includes('worktree branch already exists: wave1/w1-d'))
  assert.ok(alertsText.includes('DP-276'))

  const primaryBtns = collectNodes(tree, n => n.type === primitives.Button && n.props.variant === 'primary')
  assert.equal(primaryBtns.length, 1)
  assert.equal(primaryBtns[0].props.disabled, false)
  assert.ok(collectText(primaryBtns[0]).includes('Retry 2 selected'))

  retry1c[0].props.onClick()
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(actCalls.length, 1)
  assert.equal(actCalls[0].verb, 'execute_item')
  assert.equal(actCalls[0].payload.itemId, '1c')

  checkboxes[2].props.onChange(false)
  const afterUncheck = renderTree(statefulReact.createElement(views.CosActionCardBody, props))
  const afterPrimary = collectNodes(afterUncheck, n => n.type === primitives.Button && n.props.variant === 'primary')
  assert.equal(afterPrimary.length, 1)
  assert.ok(collectText(afterPrimary[0]).includes('Retry 1 selected'))
  afterPrimary[0].props.onClick()
  await new Promise(resolve => setTimeout(resolve, 10))
  assert.equal(actCalls.length, 2)
  assert.equal(actCalls[1].verb, 'execute')
  assert.deepEqual([...actCalls[1].payload.itemIds], ['1d'])

  const builtChatSource = readFileSync(chatPath, 'utf8')
  assert.ok(builtChatSource.includes('@container (max-width:460px)'))
  assert.ok(builtChatSource.includes('.cos-ac-ia{display:flex;align-items:center;gap:6px;flex:none;flex-wrap:wrap}'))
  assert.ok(builtChatSource.includes('--dsw-alias-state-error-primary'))
})
