import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadClient } from '../../../test-utils/load-client.js'
import { BtwRuntime } from '../lib/btw.js'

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

test('side-chat registers pure /btw slots, commands, locales, and excludes native side/subagent sessions', () => {
  const react = createReactStub()
  const { id, plugin } = loadClient(clientPath, {
    react,
    '@deepseek-ai/dsh-client-ui-primitives': {},
  })
  assert.equal(id, 'dsh-side-chat')

  const dicts = new Map()
  const slots = new Map()
  const commands = []
  const sessionsState = {
    byId: {
      'main-1': { origin: 'chat' },
      'side-1': { origin: 'side' },
      'sub-1': { origin: 'chat' },
    },
  }

  const ctx = {
    effect: fn => fn(),
    locale: {
      register(ns, entries) {
        dicts.set(ns, entries)
        return () => dicts.delete(ns)
      },
      bind(ns) {
        return key => dicts.get(ns)?.zh?.[key] ?? dicts.get(ns)?.en?.[key] ?? key
      },
    },
    sessions: {
      list: { getSnapshot: () => sessionsState },
      subagentAddress: sessionId => (sessionId === 'sub-1' ? { parentSessionId: 'main-1' } : null),
    },
    inject(deps, cb) {
      if (deps.includes('commandUi')) {
        cb({
          effect: fn => fn(),
          commandUi: {
            register(spec) {
              commands.push(spec)
              return () => {}
            },
          },
        })
      }
    },
    slots: {
      inject(_name, fn) { return fn() },
      register(options, component) {
        slots.set(`${options.name}:${options.id ?? ''}`, { options, component })
        return () => {}
      },
    },
  }

  plugin.apply(ctx)

  const registered = dicts.get('sideChat')
  assert.ok(registered?.en && registered?.zh)
  assert.deepEqual(Object.keys(registered.en).toSorted(), Object.keys(registered.zh).toSorted())

  assert.deepEqual(
    [...slots.keys()],
    [
      'conversation.chat.selection-actions:side-chat-btw',
      'conversation.composer.dock:side-chat',
      'conversation.input.dock:btw',
    ],
  )
  assert.equal(slots.get('conversation.chat.selection-actions:side-chat-btw').options.order, 20)
  assert.equal(commands.length, 1)
  assert.equal(commands[0].name, 'btw')
  assert.equal(commands[0].available({ sessionId: 'main-1' }), true)
  assert.equal(commands[0].available({ sessionId: 'side-1' }), false)
  assert.equal(commands[0].available({ sessionId: 'sub-1' }), false)

  const t = ctx.locale.bind('sideChat')
  const useSessions = selector => selector(sessionsState)

  const SelectionAction = slots.get('conversation.chat.selection-actions:side-chat-btw').component
  assert.equal(SelectionAction({ sessionId: 'side-1', useSessions, t }), null)
  assert.equal(SelectionAction({ sessionId: 'sub-1', useSessions, t }), null)
  const renderedSel = SelectionAction({
    sessionId: 'main-1',
    readText: () => 'quote',
    clearSelection() {},
    dismiss() {},
    useSessions,
    t,
  })
  assert.match(collectText(renderedSel), /插问 \/btw/)

  const Trigger = slots.get('conversation.composer.dock:side-chat').component
  assert.equal(Trigger({ sessionId: 'side-1', useSessions, t }), null)
  assert.equal(Trigger({ sessionId: 'sub-1', useSessions, t }), null)
  assert.match(collectText(Trigger({ sessionId: 'main-1', useSessions, t })), /btw/)

  const BtwDock = slots.get('conversation.input.dock:btw').component
  assert.equal(BtwDock({ sessionId: 'main-1', t }), null)
})

test('tool-only /btw results stay visible but do not enter the next model request', async () => {
  const session = {
    id: 'main-1',
    surface: { contentGeneration: 1 },
    requestHeader: () => ({ config: { provider: 'demo', model: 'test' } }),
    deriveMessages: () => [{ role: 'assistant', content: [{ type: 'text', text: 'main' }] }],
    toolHistory: () => [],
  }
  const requests = []
  const runtime = new BtwRuntime({
    sessions: { get: () => session },
    llm: {
      async *stream({ messages }) {
        requests.push(messages)
        if (requests.length === 1) yield { type: 'tool-call-delta' }
        else yield { type: 'text-delta', index: 0, text: 'reply' }
        yield { type: 'finish', reason: { kind: 'stop' } }
      },
    },
  })
  runtime.exportThreadArchive = () => {}
  const events = []
  await runtime.ask({ sessionId: session.id, question: 'blocked', quote: 'selection' }, null, event => events.push(event))
  const done = events.at(-1)
  assert.equal(done.type, 'done')
  assert.equal(done.turn.toolBlocked, true)
  assert.deepEqual(done.thread.turns, [done.turn])
  await runtime.ask({ sessionId: session.id, question: 'next' }, null, () => {})
  assert.deepEqual(runtime.getThread(session.id).turns.map(turn => turn.question), ['blocked', 'next'])
  assert.equal(requests[1].length, 2)
  assert.match(requests[1][1].content[0].text, /^<system-reminder>[\s\S]*next$/)
})
