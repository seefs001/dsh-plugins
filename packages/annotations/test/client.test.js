import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { Readable } from 'node:stream'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadClient } from '../../../test-utils/load-client.js'
import {
  OP_PATH,
  STATE_PATH,
  apply as applyServer,
} from '../lib/index.js'

const clientPath = fileURLToPath(new URL('../lib/client.js', import.meta.url))

function createReactStub() {
  return {
    Fragment: Symbol('Fragment'),
    createElement(type, props, ...children) {
      return { type, props: props ?? {}, children: children.flat() }
    },
    useState(initial) {
      return [typeof initial === 'function' ? initial() : initial, () => {}]
    },
    useEffect() {},
    useRef(value) { return { current: value } },
    useMemo(fn) { return fn() },
    useCallback(fn) { return fn },
    useSyncExternalStore(_sub, snap) { return snap() },
  }
}

function collectText(node) {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(collectText).join('')
  return collectText(node.children)
}

test('annotations client registers slots, locales, Forge source, and renders selection bar + dock', () => {
  const react = createReactStub()
  const { id, plugin } = loadClient(clientPath, { react, 'react-dom': { createPortal: x => x } })
  assert.equal(id, 'dsh-annotations')
  assert.deepEqual([...plugin.inject], ['slots', 'locale'])

  const locales = new Map()
  const slots = []
  const forgeSources = []
  const ctx = {
    effect(fn) { return fn() },
    get() { return undefined },
    inject(deps, cb) {
      if (deps.includes('forgeChanges')) {
        cb({
          effect: fn => fn(),
          forgeChanges: {
            registerAnnotations(source) {
              forgeSources.push(source)
              return () => {}
            },
          },
        })
      }
    },
    locale: {
      register(ns, lang, dict) {
        locales.set(`${ns}:${lang}`, dict)
        return () => {}
      },
      bind(ns) {
        const dict = locales.get(`${ns}:zh`) ?? {}
        return (key, params) => {
          let text = dict[key] ?? key
          if (params) for (const [k, v] of Object.entries(params)) text = text.replaceAll(`{${k}}`, String(v))
          return text
        }
      },
      subscribe() { return () => {} },
      getSnapshot() { return { revision: 1 } },
    },
    slots: {
      inject(_name, fn) { return fn() },
      register(options, component) {
        slots.push({ options, component })
        return () => {}
      },
    },
  }

  plugin.apply(ctx)

  assert.deepEqual(
    Object.keys(locales.get('annotations:en')).toSorted(),
    Object.keys(locales.get('annotations:zh')).toSorted(),
  )
  assert.deepEqual(
    slots.map(s => s.options.name),
    [
      'conversation.chat.selection-actions',
      'conversation.input.dock',
      'forge.diff.comment.actions',
      'forge.diff.line.annotation',
      'forge.changes.file.menu',
      'forge.changes.toolbar',
    ],
  )
  assert.equal(slots[0].options.id, 'annotations')
  assert.equal(slots[0].options.order, 10)
  assert.equal(forgeSources.length, 1)

  const SelectionAction = slots[0].component
  const renderedAction = SelectionAction({
    sessionId: 's1',
    dismiss() {},
    readText: () => 'hello',
    clearSelection() {},
  })
  const actionText = collectText(renderedAction)
  assert.match(actionText, /标注/)
  assert.doesNotMatch(actionText, /引用文本/)

  const InputDock = slots[1].component
  assert.equal(InputDock({ sessionId: 's1', inputState: { phase: 'plain', draft: '' }, inputActions: {} }), null)
})

test('annotations server injects pending annotations on pre-step and marks them consumed on session/event', async t => {
  const previousHome = process.env.DSH_HOME
  const home = await mkdtemp(fileURLToPath(new URL('.annotations-test-', import.meta.url)))
  process.env.DSH_HOME = home
  t.after(async () => {
    if (previousHome === undefined) delete process.env.DSH_HOME
    else process.env.DSH_HOME = previousHome
    await rm(home, { recursive: true, force: true })
  })
  let stored = { version: 1, sessions: {} }
  const routes = new Map()
  const listeners = new Map()
  const disposers = []

  const ctx = {
    effect(fn) {
      const d = fn()
      if (typeof d === 'function') disposers.push(d)
      return d
    },
    on(event, fn) {
      const list = listeners.get(event) ?? []
      list.push(fn)
      listeners.set(event, list)
      return () => {}
    },
    storageDomain: {
      async open() {
        return {
          global: {
            get: () => stored,
            async set(next) { stored = next },
          },
          async close() {},
        }
      },
    },
    webServer: {
      register(route) {
        routes.set(route.path, route.handler)
        return () => {}
      },
    },
    connection: {},
  }

  applyServer(ctx)

  const invoke = async (path, method, body) => {
    const req = Readable.from(body ? [Buffer.from(JSON.stringify(body))] : [])
    req.method = method
    req.url = path
    let status = 200
    let payload = ''
    const res = {
      set statusCode(v) { status = v },
      get statusCode() { return status },
      setHeader() {},
      end(chunk) { payload = chunk ?? '' },
    }
    const basePath = path.split('?')[0]
    await routes.get(basePath)(req, res, { principal: { kind: 'owner' } })
    return { status, body: payload ? JSON.parse(payload) : null }
  }

  const addDiff = await invoke(OP_PATH, 'POST', {
    sessionId: 'sess-1',
    action: 'add',
    anchor: { kind: 'git-diff', source: 'local', path: 'src/auth.ts', side: 'R', startLine: 42, endLine: 45, snippet: 'throw new Error()' },
    note: 'Return 401 instead of throwing',
    intent: 'fix',
  })
  assert.equal(addDiff.status, 200)
  assert.equal(addDiff.body.item.shortId, 'A1')

  const addUser = await invoke(OP_PATH, 'POST', {
    sessionId: 'sess-1',
    action: 'add',
    anchor: { kind: 'message-text', speaker: 'user', quote: 'keep legacy config' },
    note: 'Drop legacy support',
    intent: 'revise',
  })
  assert.equal(addUser.status, 200)
  assert.equal(addUser.body.item.shortId, 'A2')

  const preStep = listeners.get('agent/pre-step')[0]
  const userMsg = { id: 'u1', role: 'user', content: [{ type: 'text', text: 'Address A1 and A2' }], source: { kind: 'user' } }
  const decision = await preStep(
    { agent: { session: { id: 'sess-1' } }, turn: 3, step: 1, signal: new AbortController().signal },
    async () => ({ kind: 'enter', messages: [userMsg] }),
  )
  assert.equal(decision.messages.length, 2)
  assert.equal(decision.messages[0].source.kind, 'annotations')
  assert.equal(decision.messages[0].source.form, 'notice')
  assert.match(decision.messages[0].content[0].text, /source="git-diff"/)
  assert.match(decision.messages[0].content[0].text, /source="user-message"/)
  assert.equal(decision.messages[1], userMsg)

  const beforeEvent = await invoke(`${STATE_PATH}?sessionId=sess-1`, 'GET')
  assert.equal(beforeEvent.body.items.filter(i => i.status === 'draft').length, 2)

  const onSessionEvent = listeners.get('session/event')[0]
  onSessionEvent({ id: 'sess-1' }, { type: 'user/message', data: decision.messages[0] })

  const afterEvent = await invoke(`${STATE_PATH}?sessionId=sess-1`, 'GET')
  assert.equal(afterEvent.body.items.filter(i => i.status === 'consumed').length, 2)
  assert.equal(afterEvent.body.items[0].consumedAtTurn, 3)

  const post = op => invoke(OP_PATH, 'POST', { sessionId: 'sess-1', ...op })
  const send = turn => preStep({ agent: { session: { id: 'sess-1' } }, turn },
    async () => ({ kind: 'enter', messages: [userMsg] }))
  const receipt = step => onSessionEvent({ id: 'sess-1' }, { type: 'user/message', data: step.messages[0] })
  const sent = afterEvent.body.items[0]
  const { body: removed } = await post({ action: 'remove', id: sent.id })
  const undo = { action: 'restore', undoToken: removed.undoToken }
  assert.equal((await post({ ...undo, sessionId: 'other' })).status, 400)
  assert.deepEqual((await post(undo)).body.items[0], sent)
  assert.equal((await post(undo)).status, 400)
  assert.equal((await send(4)).messages.length, 1)

  const max = '😀'.repeat(1000)
  const draft = { action: 'add', anchor: sent.anchor, note: max }
  assert.equal((await post({ ...draft, note: max + 'a' })).status, 400)
  const { body: added } = await post(draft)
  assert.equal(added.item.note, max)
  const edit = { action: 'update', id: added.item.id }
  assert.equal((await post({ ...edit, note: max + 'a' })).status, 400)
  const old = await send(5)
  assert.deepEqual(old.messages[0].source.annotationIds, added.included)
  await post({ ...edit, note: 'edited after pre-step' })
  receipt(old)
  const next = await send(6)
  assert.match(next.messages[0].content[0].text, /edited after pre-step/)
  receipt(next)

  const paused = (await post({ ...draft, enabled: false })).body.item
  for (let i = 0; i < 21; i++) await post({ ...draft, note: String(i) })
  const preview = (await post({ action: 'list' })).body
  assert.equal(preview.included.length, 20)
  assert.ok(!preview.included.includes(paused.id))
  const batch = await send(7)
  assert.deepEqual(batch.messages[0].source.annotationIds, preview.included)
  receipt(batch)
  assert.equal((await send(8)).messages.length, 1)
  const { body: cleared } = await post({ action: 'clear', scope: 'draft' })
  const { body: restored } = await post({ action: 'restore', undoToken: cleared.undoToken })
  assert.deepEqual(restored.included, [])
  const held = restored.items.find(item => item.held)
  assert.equal(held.note, '20')
  assert.equal(held.enabled, false)
  assert.deepEqual(restored.items.find(item => item.id === paused.id), paused)
  assert.deepEqual((await post({ action: 'toggle', id: held.id })).body.included, [held.id])
  for (let i = 0; i < 6; i++) await post(draft)
  const bytePreview = (await post({ action: 'list' })).body
  assert.ok(bytePreview.included.length > 1 && bytePreview.included.length < 7)
  const byteBatch = await send(9)
  assert.deepEqual(byteBatch.messages[0].source.annotationIds, bytePreview.included)
  receipt(byteBatch)
  assert.equal((await send(10)).messages.length, 1)

  const last = (await post({ action: 'clear', scope: 'all' })).body
  const fresh = (await post(draft)).body.item
  assert.notEqual(fresh.shortId, 'A1')
  const combined = (await post({ action: 'restore', undoToken: last.undoToken })).body
  assert.deepEqual(combined.items[0], sent)
  assert.deepEqual(combined.included, [fresh.id])
  const inflight = await send(11)
  const deleted = (await post({ action: 'remove', id: fresh.id })).body
  receipt(inflight)
  const undone = (await post({ action: 'restore', undoToken: deleted.undoToken })).body
  assert.deepEqual(undone.included, [])
  assert.equal(undone.items.find(item => item.id === fresh.id).consumedAtTurn, 11)

  for (const dispose of disposers) await dispose()
})
