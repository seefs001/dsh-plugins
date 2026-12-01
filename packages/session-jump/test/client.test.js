import assert from 'node:assert/strict'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { loadClient } from '../../../test-utils/load-client.js'

const ReferenceChip = props => ({ type: 'ReferenceChip', props })

const reactStub = {
  createElement: (type, props, ...children) => ({ type, props, children }),
  useRef: current => ({ current }),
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
  }
}

function createMemoryStorage() {
  const map = new Map()
  return {
    getItem: key => (map.has(key) ? map.get(key) : null),
    setItem: (key, value) => { map.set(key, String(value)) },
    removeItem: key => { map.delete(key) },
  }
}

function encodeSessionId(sessionId) {
  return Buffer.from(JSON.stringify(sessionId), 'utf8').toString('base64url')
}

function loadPlugin() {
  return loadClient(fileURLToPath(new URL('../lib/client.js', import.meta.url)), {
    react: reactStub,
    '@deepseek-ai/dsh-client-ui-primitives': { ReferenceChip },
  })
}

function makeCtx(overrides = {}) {
  const registered = []
  const disposers = []
  const openedResources = []
  const openedSessions = []
  const notifications = []
  const refSource = overrides.refSource ?? {
    trigger: '@',
    name: 'reference',
    openReference: (_session, info) => info?.appearance === 'file',
  }
  const optionalServices = {
    sidebarRight: 'sidebarRight' in overrides
      ? overrides.sidebarRight
      : { openResource: (address, opts) => { openedResources.push({ address, opts }) } },
    contextMenus: 'contextMenus' in overrides
      ? overrides.contextMenus
      : { notify: (msg, ok) => { notifications.push({ msg, ok }) } },
  }
  const ctx = {
    locale: createLocaleStub(),
    effect(fn) {
      const cleanup = fn()
      if (typeof cleanup === 'function') disposers.push(cleanup)
      return cleanup
    },
    slots: {
      inject(_name, fn) { fn() },
      register(meta, component) {
        registered.push({ meta, component })
        return () => {}
      },
    },
    sessions: overrides.sessions ?? {
      list: {
        getSnapshot: () => ({
          byId: {
            'sess-1': { id: 'sess-1', displayTitle: 'Main Chat', updatedAt: 100 },
            'sub-1': { id: 'sub-1', displayTitle: 'Worker', updatedAt: 200 },
          },
        }),
      },
      subagentAddress: id => (id === 'sub-1'
        ? { parentSessionId: 'sess-1', childSessionId: 'sub-1', mode: 'continuable' }
        : undefined),
    },
    uiWorkspace: {
      openSession: target => { openedSessions.push(target) },
    },
    uiConversation: overrides.uiConversation ?? {
      binding: () => ({ target: () => ({ getSnapshot: () => ({ nodes: new Map() }) }) }),
    },
    inputTriggers: {
      live: { sources: refSource ? [refSource] : [] },
    },
    get: name => optionalServices[name],
  }
  return { ctx, registered, disposers, openedResources, openedSessions, notifications, refSource }
}

test('registers under package name with aligned en/zh dictionaries', () => {
  const { id, plugin } = loadPlugin()
  assert.equal(id, 'dsh-session-jump')
  assert.deepEqual(
    Object.keys(plugin._internal.COPY.en).toSorted(),
    Object.keys(plugin._internal.COPY.zh).toSorted(),
  )
})

test('registers conversation.user.text.node session slot and renders interactive vs non-interactive chips', () => {
  const { plugin } = loadPlugin()
  const { ctx, registered } = makeCtx()
  plugin.apply(ctx)

  assert.equal(registered.length, 1)
  assert.equal(registered[0].meta.name, 'conversation.user.text.node')
  assert.equal(registered[0].meta.key, 'session')
  assert.equal(registered[0].meta.priority, 50)
  assert.equal(registered[0].meta.locale, 'sessionJump')

  const Chip = registered[0].component
  const plain = Chip({
    node: { id: 'session', data: { label: 'Main Chat' } },
    raw: '@Main Chat',
    interactive: false,
    sessionId: 'cur-1',
  })
  assert.equal(plain.type, ReferenceChip)
  assert.equal(plain.props.appearance, 'session')
  assert.equal(plain.props.label, 'Main Chat')
  assert.equal(plain.props.title, '@Main Chat')
  assert.equal(plain.props.onActivate, undefined)

  const interactive = Chip({
    node: { id: 'session', data: { label: 'Main Chat' } },
    raw: `@[Main Chat](dsh-session:${encodeSessionId('sess-1')})`,
    interactive: true,
    sessionId: 'cur-1',
  })
  assert.equal(interactive.type, 'span')
  assert.equal(interactive.props.className, 'dsj-chip')
  assert.equal(typeof interactive.props.onContextMenu, 'function')
  assert.equal(interactive.children[0].type, ReferenceChip)
  assert.equal(interactive.children[0].props.appearance, 'session')
  assert.equal(typeof interactive.children[0].props.onActivate, 'function')
})

test('resolveSessionId resolves all 3 tiers in priority order', () => {
  const { plugin } = loadPlugin()
  const { resolveSessionId } = plugin._internal

  const uriSid = 'session/中文-🚀'
  assert.equal(
    resolveSessionId({
      raw: `@[Any](dsh-session:${encodeSessionId(uriSid)})`,
      label: 'Any',
    }),
    uriSid,
  )

  const nodes = new Map([
    ['msg-1', { kind: 'user', data: { seq: 10 } }],
    ['ctx-exact', {
      kind: 'context',
      data: {
        seq: 11,
        source: {
          kind: 'session-reference',
          references: [{ label: 'Exact Chat', sessionId: 'sid-exact' }],
        },
      },
    }],
    ['msg-2', { kind: 'user', data: { seq: 20 } }],
    ['ctx-near', {
      kind: 'context',
      data: {
        seq: 23,
        source: {
          kind: 'session-reference',
          references: [{ label: 'Near Chat', sessionId: 'sid-near' }],
        },
      },
    }],
    ['ctx-far', {
      kind: 'context',
      data: {
        seq: 30,
        source: {
          kind: 'session-reference',
          references: [{ label: 'Near Chat', sessionId: 'sid-far' }],
        },
      },
    }],
  ])
  const uiConversation = {
    binding: sid => {
      if (sid === 'broken') throw new Error('not retained')
      return { target: () => ({ getSnapshot: () => ({ nodes }) }) }
    },
  }
  const makeAnchor = key => ({
    closest: selector => (selector === '[data-chat-node-key]' ? { getAttribute: () => key } : null),
  })

  assert.equal(
    resolveSessionId({
      raw: '@Exact Chat',
      label: 'Exact Chat',
      anchorEl: makeAnchor('msg-1'),
      currentSessionId: 'cur-1',
      uiConversation,
    }),
    'sid-exact',
  )
  assert.equal(
    resolveSessionId({
      raw: '@Near Chat',
      label: 'Near Chat',
      anchorEl: makeAnchor('msg-2'),
      currentSessionId: 'cur-1',
      uiConversation,
    }),
    'sid-near',
  )

  const sessions = {
    list: {
      getSnapshot: () => ({
        byId: {
          'old-dup': { id: 'old-dup', displayTitle: 'Shared', updatedAt: '2026-01-01T00:00:00Z' },
          'new-dup': { id: 'new-dup', displayTitle: 'Shared', updatedAt: '2026-01-05T00:00:00Z' },
          'sub-match': { id: 'sub-match', displayTitle: 'Other', projectionValues: { subagent: { label: 'Sub Label' } }, updatedAt: 50 },
          'id-match': { id: 'id-match', displayTitle: 'Different', updatedAt: 10 },
        },
      }),
    },
  }
  assert.equal(
    resolveSessionId({
      raw: '@Shared',
      label: 'Shared',
      anchorEl: makeAnchor('msg-1'),
      currentSessionId: 'broken',
      uiConversation,
      sessions,
    }),
    'new-dup',
  )
  assert.equal(resolveSessionId({ raw: '@Sub Label', label: 'Sub Label', sessions }), 'sub-match')
  assert.equal(resolveSessionId({ raw: '@id-match', label: 'id-match', sessions }), 'id-match')
  assert.equal(resolveSessionId({ raw: '@Unknown', label: 'Unknown', sessions }), undefined)
})

test('openDestination routes root and subagent targets to sidebar, float, and main and notifies when missing', () => {
  const { plugin } = loadPlugin()
  const { openDestination } = plugin._internal
  const { ctx, openedResources, openedSessions, notifications } = makeCtx()
  const t = key => plugin._internal.COPY.en[key]

  assert.equal(openDestination('sidebar', 'sess-1', ctx, t), true)
  assert.deepEqual(JSON.parse(JSON.stringify(openedResources[0])), {
    address: 'dsh-resource://subagentchat/session/sess-1',
    opts: { kind: 'subagentchat', destination: 'sidebar' },
  })

  assert.equal(openDestination('float', 'sub-1', ctx, t), true)
  assert.deepEqual(JSON.parse(JSON.stringify(openedResources[1])), {
    address: 'dsh-resource://subagentchat/session/sub-1?parent=sess-1&mode=continuable',
    opts: { kind: 'subagentchat', destination: 'float' },
  })

  assert.equal(openDestination('main', 'sess-1', ctx, t), true)
  assert.equal(openedSessions[0], 'sess-1')

  assert.equal(openDestination('main', 'sub-1', ctx, t), true)
  assert.deepEqual(JSON.parse(JSON.stringify(openedSessions[1])), {
    parentSessionId: 'sess-1',
    childSessionId: 'sub-1',
    mode: 'continuable',
  })

  assert.equal(openDestination('main', 'deleted-session', ctx, t), false)
  assert.equal(notifications.length, 1)
  assert.equal(notifications[0].msg, plugin._internal.COPY.en.notFound)
  assert.equal(notifications[0].ok, false)

  const noSidebar = makeCtx({ sidebarRight: null })
  assert.equal(openDestination('sidebar', 'sess-1', noSidebar.ctx, t), false)
  assert.equal(noSidebar.notifications[0].msg, plugin._internal.COPY.en.noSidebar)
})

test('default destination preference reads, writes, validates, and clears storage', () => {
  const { plugin } = loadPlugin()
  const { readDefault, writeDefault, clearDefault, STORAGE_KEY } = plugin._internal
  const storage = createMemoryStorage()

  assert.equal(readDefault(storage), null)
  assert.equal(writeDefault('float', storage), 'float')
  assert.equal(readDefault(storage), 'float')
  assert.equal(storage.getItem(STORAGE_KEY), 'float')

  assert.equal(writeDefault('invalid', storage), 'float')
  storage.setItem(STORAGE_KEY, 'corrupted')
  assert.equal(readDefault(storage), null)

  assert.equal(clearDefault(storage), null)
  assert.equal(storage.getItem(STORAGE_KEY), null)
})

test('composer openReference intercepts session chips, delegates files, and restores on dispose', () => {
  const { plugin } = loadPlugin()
  const delegated = []
  const origOpen = (session, info) => {
    delegated.push({ session, info })
    return info?.appearance === 'file'
  }
  const refSource = { trigger: '@', name: 'reference', openReference: origOpen }
  const { ctx, disposers, notifications } = makeCtx({ refSource })

  plugin.apply(ctx)
  assert.notEqual(refSource.openReference, origOpen)

  const fileHandled = refSource.openReference({ sessionId: 'cur' }, { ref: '@foo.js', appearance: 'file' })
  assert.equal(fileHandled, true)
  assert.equal(delegated.length, 1)
  assert.equal(delegated[0].info.ref, '@foo.js')

  const validSessionHandled = refSource.openReference(
    { sessionId: 'cur' },
    { ref: `@[Main Chat](dsh-session:${encodeSessionId('sess-1')})`, appearance: 'session' },
  )
  assert.equal(validSessionHandled, true)
  assert.equal(delegated.length, 1)

  const missingSessionHandled = refSource.openReference(
    { sessionId: 'cur' },
    { ref: `@[Gone](dsh-session:${encodeSessionId('missing-99')})`, appearance: 'session' },
  )
  assert.equal(missingSessionHandled, true)
  assert.equal(notifications.length, 1)
  assert.equal(notifications[0].msg, plugin._internal.COPY.en.notFound)

  for (const dispose of disposers) dispose()
  assert.equal(refSource.openReference, origOpen)
})
