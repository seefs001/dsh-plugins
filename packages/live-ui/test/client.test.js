import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Readable } from 'node:stream'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { loadClient } from '../../../test-utils/load-client.js'
import { apply as applyHost, OP_PATH, STATE_PATH } from '../lib/index.js'
import { MoeLiveUiRunner } from '../lib/moe-runner.js'

const clientPath = fileURLToPath(new URL('../lib/client.js', import.meta.url))
const compilerPath = fileURLToPath(new URL('../lib/client.compiler.js', import.meta.url))
const rendererPath = fileURLToPath(new URL('../lib/client.renderer.js', import.meta.url))
const sandboxPath = fileURLToPath(new URL('../lib/client.sandbox.js', import.meta.url))

const noop = () => null
const primitives = {
  Button: props => ({ type: 'Button', props }),
  Checkbox: props => ({ type: 'Checkbox', props }),
  CodeBlock: props => ({ type: 'CodeBlock', props }),
  DisclosureRow: props => ({ type: 'DisclosureRow', props }),
  FileTypeIcon: noop,
  Input: props => ({ type: 'Input', props }),
  MarkdownText: props => ({ type: 'MarkdownText', props }),
  Menu: props => ({ type: 'Menu', props }),
  PathLabel: props => ({ type: 'PathLabel', props }),
  Pill: props => ({ type: 'Pill', props }),
  SegmentedControl: props => ({ type: 'SegmentedControl', props }),
  Switch: props => ({ type: 'Switch', props }),
  Tag: props => ({ type: 'Tag', props }),
  Toast: props => ({ type: 'Toast', props }),
  writeClipboard: async () => true,
}

function makeReactStub() {
  let idCounter = 0
  return {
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
    useId: () => `lui-${++idCounter}`,
  }
}

function findNode(node, predicate) {
  if (!node || typeof node !== 'object') return null
  if (Array.isArray(node)) {
    for (const item of node) {
      const found = findNode(item, predicate)
      if (found) return found
    }
    return null
  }
  if (predicate(node)) return node
  if (Array.isArray(node.c)) {
    for (const child of node.c) {
      const found = findNode(child, predicate)
      if (found) return found
    }
  }
  return null
}

function makeMockReq(method, payload) {
  const chunks = payload === undefined ? [] : [Buffer.from(typeof payload === 'string' ? payload : JSON.stringify(payload))]
  const req = Readable.from(chunks)
  req.method = method
  return req
}

function makeMockRes() {
  const res = {
    status: 0,
    headers: {},
    body: '',
    writableEnded: false,
    destroyed: false,
    writeHead(status, headers = {}) {
      res.status = status
      res.headers = headers
    },
    end(chunk = '') {
      res.body += chunk ? String(chunk) : ''
      res.writableEnded = true
    },
  }
  return res
}

test('live-ui client registers fence slot, en/zh locales, optional sidebarRight, and renders initial shell', () => {
  const reactStub = makeReactStub()
  const { id, plugin } = loadClient(clientPath, {
    react: reactStub,
    '@deepseek-ai/dsh-client-ui-primitives': primitives,
  })
  assert.equal(id, 'dsh-live-ui')

  const registeredLocales = new Map()
  const registeredSlots = []
  const disposers = []
  const injectRequests = []

  const ctx = {
    effect(fn) {
      const d = fn()
      if (typeof d === 'function') disposers.push(d)
      return () => {}
    },
    inject(deps, cb) {
      injectRequests.push([...deps])
      cb({ sidebarRight: { openResource: () => {} }, effect: fn => { fn(); return () => {} } })
      return () => {}
    },
    locale: {
      register(ns, bundles) {
        registeredLocales.set(ns, bundles)
        return () => {}
      },
    },
    slots: {
      inject(name, factory) {
        assert.equal(name, 'conversation.chat.markdown.fence')
        factory()
        return () => {}
      },
      register(meta, component) {
        registeredSlots.push({ meta, component })
        return () => {}
      },
    },
  }

  plugin.apply(ctx)

  assert.equal(registeredLocales.has('liveUi'), true)
  const bundles = registeredLocales.get('liveUi')
  assert.deepEqual(Object.keys(bundles.en).toSorted(), Object.keys(bundles.zh).toSorted())
  assert.deepEqual(injectRequests, [['sidebarRight']])

  assert.equal(registeredSlots.length, 1)
  assert.equal(registeredSlots[0].meta.name, 'conversation.chat.markdown.fence')
  assert.equal(registeredSlots[0].meta.key, 'live-ui')
  assert.equal(registeredSlots[0].meta.id, 'dsh-live-ui')
  assert.equal(registeredSlots[0].meta.order, -20)
  assert.equal(registeredSlots[0].meta.locale, 'liveUi')

  const rendered = registeredSlots[0].component({
    lang: 'live-ui',
    code: 'const [n, setN] = useState(1)\n<Metric label="Count" value={n} />',
    meta: 'title="Counter"',
    streaming: false,
    children: { type: 'pre', props: {}, children: [] },
    sessionId: 'sess-1',
    useSessions: sel => sel({ byId: { 'sess-1': { cwd: '/tmp' } } }),
    inputActions: { setDraft: () => {} },
    t: k => bundles.en[k] || k,
  })
  assert.equal(rendered.type, 'section')
  assert.equal(rendered.props['data-dsh-live-ui-streaming'], '0')

  for (const d of disposers) d()
})

test('live-ui compiler supports streaming auto-close, variable-keyed useState, and loop guards', () => {
  const { plugin: compilerMod } = loadClient(compilerPath, {})
  const { compileLiveUi } = compilerMod

  const res = compileLiveUi(
    'const [exposure, setExposure] = useState(15)\n<Card title="Star Trails"><Slider value={exposure} onChange={setExposure} /><Metric label="Arc" value={`${(exposure * 0.25).toFixed(1)}°`} /></Card>',
    { streaming: false },
  )
  assert.equal(res.ok, true)
  assert.equal(res.title, 'Star Trails')
  assert.deepEqual([...res.stateKeys], ['exposure'])
  assert.match(res.code, /__rt\.useState\(["']exposure["']/)

  const partial = compileLiveUi(
    'const [step, setStep] = useState(0)\n<Card title="Demo"><Stack><Metric label="Step" value={step} /><Text>Loading',
    { streaming: true },
  )
  assert.equal(partial.ok, true)
  assert.equal(partial.repaired, true)

  const loopRes = compileLiveUi('while (true) {}\n<Text>x</Text>', { streaming: false })
  assert.equal(loopRes.ok, true)
  assert.match(loopRes.code, /__rt\.tick\(\)/)
})

test('live-ui renderer enforces primitive/SVG whitelists and sandbox pool coalesces RPC requests safely', async () => {
  const reactStub = makeReactStub()
  const { plugin: rendererMod } = loadClient(rendererPath, {
    react: reactStub,
    '@deepseek-ai/dsh-client-ui-primitives': primitives,
  })
  const { plugin: sandboxMod } = loadClient(sandboxPath, {})
  const nodeSafePool = sandboxMod.createSandboxPool()
  const offSafe = nodeSafePool.mount('inst-safe', () => {})
  nodeSafePool.update('inst-safe', 'return null;', 1)
  nodeSafePool.dispose('inst-safe')
  offSafe()
  nodeSafePool.destroy()

  const sentBodies = []
  let releaseFirst
  const firstGate = new Promise(resolve => { releaseFirst = resolve })
  const mockFetch = async (url, init) => {
    assert.equal(url, 'live-ui/op')
    const body = JSON.parse(init.body)
    sentBodies.push(body)
    if (sentBodies.length === 1) await firstGate
    return {
      ok: true,
      status: 200,
      async json() {
        return {
          ok: true,
          result: {
            tree: { t: 'Metric', p: { label: 'Val', value: body.value ?? 0 }, c: [] },
            stateCount: 1,
            dirty: body.op !== 'reset',
            warnings: [],
            intents: [],
          },
        }
      },
    }
  }
  let sandboxRecord
  const sandboxVm = {
    window: { __ModuleLoader__: { load: rec => { sandboxRecord = rec } } },
    fetch: mockFetch,
    AbortController,
    JSON,
  }
  vm.runInNewContext(readFileSync(sandboxPath, 'utf8'), sandboxVm, { filename: sandboxPath })
  const fetchedSandbox = sandboxRecord.factory()

  const pool = fetchedSandbox.createSandboxPool()
  const msgs = []
  const unsub = pool.mount('inst-1', msg => msgs.push(msg))
  pool.dispatchEvent('inst-1', 'h_0', 10, 1)
  pool.dispatchEvent('inst-1', 'h_0', 20, 2)
  pool.dispatchEvent('inst-1', 'h_0', 85, 3)
  releaseFirst()
  await new Promise(resolve => setTimeout(resolve, 20))
  assert.equal(sentBodies.length, 2)
  assert.equal(sentBodies[0].value, 10)
  assert.equal(sentBodies[1].value, 85)
  assert.equal(msgs.length, 2)
  assert.equal(msgs[1].type, 'render')
  assert.equal(msgs[1].tree.p.value, 85)
  assert.equal(msgs[1].dirty, true)
  unsub()
  pool.dispose('inst-1')
  pool.destroy()

  const events = []
  const actions = []
  const out = rendererMod.LiveUiRenderer({
    tree: {
      t: 'Stack',
      p: { gap: 'sm' },
      c: [
        { t: 'Metric', p: { label: 'Score', value: 42 }, c: [] },
        { t: 'script', p: {}, c: ['alert(1)'] },
        {
          t: 'svg',
          p: { viewBox: '0 0 100 40', onclick: 'alert(1)' },
          c: [{ t: 'circle', p: { cx: 20, cy: 20, r: 10, href: 'javascript:alert(1)' }, c: [] }],
        },
        { t: 'PromptButton', p: { label: 'Ask', prompt: 'Hello' }, c: [] },
      ],
    },
    onEvent: (h, v) => events.push([h, v]),
    onAction: a => actions.push(a),
    openFile: () => false,
    cwd: '/tmp',
    t: k => k,
  })
  assert.equal(out.type, 'div')
  const serialized = JSON.stringify(out)
  assert.equal(serialized.includes('alert(1)'), false)
  assert.equal(serialized.includes('javascript:'), false)
  assert.equal(events.length, 0)
  assert.equal(actions.length, 0)
})

test('live-ui host registers bundled skill and authenticated MoeJS HTTP routes and degrades cleanly without them', async () => {
  const registeredSkills = []
  const registeredRoutes = new Map()
  const disposers = []
  const injectCalls = []

  applyHost({
    inject(deps, cb) {
      injectCalls.push([...deps])
      if (deps.includes('skills')) {
        cb({ skills: { register: spec => registeredSkills.push(spec) } })
      } else if (deps.includes('webServer')) {
        cb({
          effect(fn) {
            const d = fn()
            if (typeof d === 'function') disposers.push(d)
            return () => {}
          },
          webServer: {
            register(route) {
              registeredRoutes.set(route.path, route)
              return () => { registeredRoutes.delete(route.path) }
            },
          },
          connection: {},
        })
      }
    },
  })

  try {
    assert.deepEqual(injectCalls, [['skills'], ['webServer', 'connection']])
    assert.equal(registeredSkills.length, 1)
    assert.equal(registeredSkills[0].name, 'live-ui')
    assert.equal(registeredSkills[0].source, 'bundled')
    assert.match(registeredSkills[0].content, /live-ui/)

    const stateRoute = registeredRoutes.get(STATE_PATH)
    const opRoute = registeredRoutes.get(OP_PATH)
    assert.ok(stateRoute)
    assert.ok(opRoute)

    const unauthRes = makeMockRes()
    await stateRoute.handler(makeMockReq('GET'), unauthRes, undefined)
    assert.equal(unauthRes.status, 401)

    const forbiddenRes = makeMockRes()
    await opRoute.handler(makeMockReq('POST', { op: 'reset', instanceId: 'x' }), forbiddenRes, { principal: { kind: 'guest' } })
    assert.equal(forbiddenRes.status, 403)

    const ownerPeer = { principal: { kind: 'owner' } }
    const wrongMethodRes = makeMockRes()
    await opRoute.handler(makeMockReq('GET'), wrongMethodRes, ownerPeer)
    assert.equal(wrongMethodRes.status, 405)

    const stateRes = makeMockRes()
    await stateRoute.handler(makeMockReq('GET'), stateRes, ownerPeer)
    assert.equal(stateRes.status, 200)
    const stateBody = JSON.parse(stateRes.body)
    assert.equal(stateBody.ok, true)
    assert.equal(stateBody.engine, 'moejs')
    assert.equal(stateBody.moejsVersion, '0.2.0-alpha.5')
    assert.equal(stateBody.running, false)
    assert.equal(stateBody.activeInstances, 0)

    const { plugin: compilerMod } = loadClient(compilerPath, {})
    const compiled = compilerMod.compileLiveUi('const [v, setV] = useState(7)\n<Metric label="V" value={v} />', { streaming: false })
    assert.equal(compiled.ok, true)

    const opRes = makeMockRes()
    await opRoute.handler(makeMockReq('POST', { op: 'update', instanceId: 'http-1', code: compiled.code, seq: 1 }), opRes, ownerPeer)
    assert.equal(opRes.status, 200)
    assert.equal(opRes.headers['cache-control'], 'no-store')
    const opBody = JSON.parse(opRes.body)
    assert.equal(opBody.ok, true)
    assert.equal(opBody.result.tree.t, 'Metric')
    assert.equal(opBody.result.tree.p.value, 7)

    const runningStateRes = makeMockRes()
    await stateRoute.handler(makeMockReq('GET'), runningStateRes, ownerPeer)
    const runningState = JSON.parse(runningStateRes.body)
    assert.equal(runningState.running, true)
    assert.equal(runningState.activeInstances, 1)
  } finally {
    for (const d of disposers) d()
  }

  const degradedCalls = []
  applyHost({
    inject(deps) {
      degradedCalls.push([...deps])
    },
  })
  assert.deepEqual(degradedCalls, [['skills'], ['webServer', 'connection']])
})

test('live-ui MoeJS v0.2.0-alpha.5 runner end-to-end execution, streaming state persistence, reset, actions, and security isolation', async () => {
  const { plugin: compilerMod } = loadClient(compilerPath, {})
  const { compileLiveUi } = compilerMod
  const runner = new MoeLiveUiRunner()

  try {
    const chunk1 = compileLiveUi(
      'const [exposure, setExposure] = useState(20)\n<Card title="Camera"><Slider value={exposure} onChange={setExposure} /><Metric label="Exposure" value={exposure} /></Card>',
      { streaming: true },
    )
    assert.equal(chunk1.ok, true)

    const r1 = await runner.call({ op: 'update', instanceId: 'cam-1', code: chunk1.code, seq: 1 })
    assert.equal(r1.ok, true)
    assert.equal(r1.result.dirty, false)
    assert.equal(r1.result.stateCount, 1)
    assert.equal(r1.result.tree.t, 'Card')
    const slider1 = findNode(r1.result.tree, n => n.t === 'Slider')
    const metric1 = findNode(r1.result.tree, n => n.t === 'Metric')
    assert.equal(metric1.p.value, 20)
    assert.equal(typeof slider1.p.onChange?.__h, 'string')

    const r2 = await runner.call({
      op: 'event',
      instanceId: 'cam-1',
      handlerId: slider1.p.onChange.__h,
      value: 85,
      seq: 2,
    })
    assert.equal(r2.ok, true)
    assert.equal(r2.result.dirty, true)
    assert.equal(findNode(r2.result.tree, n => n.t === 'Metric').p.value, 85)

    const chunk2 = compileLiveUi(
      'const [exposure, setExposure] = useState(20)\nconst [iso, setIso] = useState(400)\n<Card title="Camera"><Slider value={exposure} onChange={setExposure} /><Metric label="Exposure" value={exposure} /><Metric label="ISO" value={iso} /></Card>',
      { streaming: false },
    )
    assert.equal(chunk2.ok, true)
    const r3 = await runner.call({ op: 'update', instanceId: 'cam-1', code: chunk2.code, seq: 3 })
    assert.equal(r3.ok, true)
    assert.equal(r3.result.dirty, true)
    assert.equal(r3.result.stateCount, 2)
    assert.equal(findNode(r3.result.tree, n => n.t === 'Metric' && n.p.label === 'Exposure').p.value, 85)
    assert.equal(findNode(r3.result.tree, n => n.t === 'Metric' && n.p.label === 'ISO').p.value, 400)

    const r4 = await runner.call({ op: 'reset', instanceId: 'cam-1', seq: 4 })
    assert.equal(r4.ok, true)
    assert.equal(r4.result.dirty, false)
    assert.equal(findNode(r4.result.tree, n => n.t === 'Metric' && n.p.label === 'Exposure').p.value, 20)

    const actionSrc = compileLiveUi(
      'actions.fillPrompt("blocked-during-render")\n<Button label="Send" onClick={() => actions.fillPrompt("allowed-in-event")} />',
      { streaming: false },
    )
    assert.equal(actionSrc.ok, true)
    const a1 = await runner.call({ op: 'update', instanceId: 'act-1', code: actionSrc.code, seq: 1 })
    assert.equal(a1.ok, true)
    assert.deepEqual(a1.result.intents, [])
    assert.ok(a1.result.warnings.some(w => w.includes('fillPrompt')))
    const btn = findNode(a1.result.tree, n => n.t === 'Button')
    assert.equal(typeof btn.p.onClick?.__h, 'string')

    const a2 = await runner.call({
      op: 'event',
      instanceId: 'act-1',
      handlerId: btn.p.onClick.__h,
      seq: 2,
    })
    assert.equal(a2.ok, true)
    assert.deepEqual(a2.result.intents, [{ kind: 'fillPrompt', text: 'allowed-in-event' }])

    const secGlobals = compileLiveUi(
      'const info = [typeof window, typeof document, typeof fetch, typeof parent, typeof process, typeof require].join(",")\n<Text>{info}</Text>',
      { streaming: false },
    )
    assert.equal(secGlobals.ok, true)
    const g1 = await runner.call({ op: 'update', instanceId: 'sec-1', code: secGlobals.code, seq: 1 })
    assert.equal(g1.ok, true)
    assert.equal(g1.result.tree.c[0], 'undefined,undefined,undefined,undefined,undefined,undefined')

    const evalSrc = compileLiveUi('const x = eval("1+1")\n<Text>{x}</Text>', { streaming: false })
    assert.equal(evalSrc.ok, true)
    const evalRes = await runner.call({ op: 'update', instanceId: 'sec-eval', code: evalSrc.code, seq: 1 })
    assert.equal(evalRes.ok, false)
    assert.match(evalRes.error, /EvalError/)

    const fnCtorSrc = compileLiveUi('const x = (() => {}).constructor("return 1")()\n<Text>{x}</Text>', { streaming: false })
    assert.equal(fnCtorSrc.ok, true)
    const fnCtorRes = await runner.call({ op: 'update', instanceId: 'sec-ctor', code: fnCtorSrc.code, seq: 1 })
    assert.equal(fnCtorRes.ok, false)
    assert.match(fnCtorRes.error, /EvalError/)

    const loopSrc = compileLiveUi('while (true) {}\n<Text>never</Text>', { streaming: false })
    assert.equal(loopSrc.ok, true)
    const loopRes = await runner.call({ op: 'update', instanceId: 'sec-loop', code: loopSrc.code, seq: 1 })
    assert.equal(loopRes.ok, false)
    assert.equal(loopRes.error, 'Execution step limit exceeded')

    const siblingRes = await runner.call({ op: 'update', instanceId: 'cam-1', code: chunk2.code, seq: 5 })
    assert.equal(siblingRes.ok, true)
    assert.equal(findNode(siblingRes.result.tree, n => n.t === 'Metric' && n.p.label === 'Exposure').p.value, 20)
  } finally {
    await runner.close()
  }
})
