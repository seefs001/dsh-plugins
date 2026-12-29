import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import { DSH_PRIMITIVES_EXPORTS } from './dsh-primitives-exports.mjs'

export const ROOT = fileURLToPath(new URL('..', import.meta.url))
export const PACKAGES = join(ROOT, 'packages')
export const CLIENT_SRC_RE = /^client(?:\.[A-Za-z0-9][A-Za-z0-9._-]*)?\.js$/
export const CLIENT_CHUNK_RE = /^client\.[A-Za-z0-9][A-Za-z0-9._-]*\.js$/
export const PRIMITIVES_MODULE = '@deepseek-ai/dsh-client-ui-primitives'
export const DOCKKIT_MODULE = '@deepseek-ai/dsh-client-ui-dockkit'
export const VIRTUAL_MODULE = '@tanstack/react-virtual'
export const PRIMITIVE_META_PROPS = new Set(['__esModule', 'default', 'then', 'prototype', 'toJSON'])
export const DEFAULT_CLIENT_MAX_BYTES = 64 * 1024
export const CLIENT_SIZE_BUDGETS = {
  'acp-workbench': 360 * 1024,
}
export const DEFAULT_CLIENT_TOTAL_MAX_BYTES = 128 * 1024
export const CLIENT_TOTAL_SIZE_BUDGETS = {
  'acp-workbench': 460 * 1024,
  'chief-of-staff': 536 * 1024,
  'diagram-preview': 10240 * 1024,
  'event-router': 160 * 1024,
  herdr: 536 * 1024,
  'message-actions': 208 * 1024,
  'paseo-hub': 144 * 1024,
  'task-board': 1460 * 1024,
}
export const DEFAULT_SOURCE_MAX_LINES = 1500
export const SOURCE_LINE_BUDGETS = {
  'packages/acp-workbench/lib/delegation.js': 1750,
  'packages/acp-workbench/lib/manager.js': 3614,
  'packages/acp-workbench/lib/native-tools.js': 1774,
  'packages/acp-workbench/lib/native.js': 5434,
  'packages/acp-workbench/lib/pi-rpc.js': 2142,
  'packages/acp-workbench/src/client.js': 6003,
  'packages/annotations/src/client.js': 1860,
  'packages/cheat-sheet/src/client.js': 1690,
  'packages/chief-of-staff/lib/extensions.js': 2074,
  'packages/chief-of-staff/lib/index.js': 12717,
  'packages/chief-of-staff/lib/state.js': 4531,
  'packages/chief-of-staff/lib/store.js': 2370,
  'packages/chief-of-staff/src/client.chat.js': 7905,
  'packages/chief-of-staff/src/client.js': 2199,
  'packages/chief-of-staff/src/client.page.js': 3824,
  'packages/compute/src/client.panel.js': 1884,
  'packages/diagram-preview/src/client.js': 2474,
  'packages/event-router/lib/facade.js': 1679,
  'packages/event-router/lib/index.js': 1836,
  'packages/github-panel/lib/cache.js': 1662,
  'packages/github-panel/lib/github.js': 1743,
  'packages/github-panel/lib/index.js': 2558,
  'packages/github-panel/src/client.js': 2063,
  'packages/herdr/src/client.js': 2690,
  'packages/herdr/src/client.stage.js': 2287,
  'packages/live-ui/src/client.compiler.js': 2715,
  'packages/live-ui/src/client.renderer.js': 2829,
  'packages/message-edit/src/client.js': 2024,
  'packages/patch-preview/src/client.viewer.js': 2171,
  'packages/pi-tools/lib/edit-matcher.js': 1569,
  'packages/prompt-optimizer/src/client.js': 1766,
  'packages/prompt-shortcut/lib/store.js': 1699,
  'packages/roles/lib/fs-store.js': 2261,
  'packages/session-groups/src/client.js': 1532,
  'packages/task-board/lib/fs-store.js': 4920,
  'packages/task-board/lib/index.js': 4566,
  'packages/task-board/lib/state.js': 4014,
  'packages/task-board/src/client.board.js': 19968,
  'packages/task-board/src/client.editor.js': 2757,
  'packages/task-board/src/client.manage.js': 1902,
  'packages/tool-lens/src/client.js': 2136,
  'packages/workspace-manager/src/client.js': 1776,
}
export const CROSS_PLUGIN_BUSES = {
  'cordis.original': {
    producers: [],
    consumers: ['paseo-hub'],
    fallback: 'use the shell proxy object directly when Cordis original-target symbol is absent',
  },
  'dsh-acp-workbench:execute-hook': {
    producers: ['acp-workbench'],
    consumers: ['acp-workbench'],
    fallback: 'package-internal tool execute hook marker; no-op outside acp-workbench',
  },
  'dsh-acp-workbench:executor-bridge': {
    producers: ['acp-workbench'],
    consumers: ['acp-workbench'],
    fallback: 'package-internal executor bridge marker; no-op outside acp-workbench',
  },
  'dsh-plugins.acp-workbench.v1': {
    producers: ['acp-workbench'],
    consumers: ['chief-of-staff'],
    fallback: 'omit ACP dispatch providers and fall back to native DSH sessions when acp-workbench is absent',
  },
  'dsh-plugins.artifacts.v1': {
    producers: ['artifacts'],
    consumers: ['chief-of-staff', 'event-router'],
    fallback: 'skip Foldwork artifact lookups and report artifacts unavailable when artifacts is absent',
  },
  'dsh-plugins.chief-of-staff.v1': {
    producers: ['chief-of-staff'],
    consumers: ['event-router'],
    fallback: 'omit Chief of Staff desk status and dispatch actions from event-router facade when chief-of-staff is absent',
  },
  'dsh-plugins.codemode-bridge.v1': {
    producers: ['pi-tools'],
    consumers: ['acp-workbench'],
    fallback: 'omit the dsh_codemode MCP server in ACP sessions when pi-tools is absent',
  },
  'dsh-plugins.dsh-fs.bus.v1': {
    producers: [
      'acp-workbench',
      'cheat-sheet',
      'config-backup',
      'event-router',
      'github-panel',
      'herdr',
      'model-favorites',
      'paseo-hub',
      'pi-tools',
      'prompt-shortcut',
      'roles',
      'session-groups',
      'task-board',
    ],
    consumers: [
      'acp-workbench',
      'cheat-sheet',
      'config-backup',
      'event-router',
      'github-panel',
      'herdr',
      'model-favorites',
      'paseo-hub',
      'pi-tools',
      'prompt-shortcut',
      'roles',
      'session-groups',
      'task-board',
    ],
    fallback: 'shared DSH-FS singleton bus; whichever participant loads first initializes the bus and attaches host runtime',
  },
  'dsh-plugins.dsh-fs.client-events.v1': {
    producers: [
      'cheat-sheet',
      'event-router',
      'github-panel',
      'model-favorites',
      'prompt-shortcut',
      'roles',
      'session-groups',
      'task-board',
    ],
    consumers: [
      'cheat-sheet',
      'event-router',
      'github-panel',
      'model-favorites',
      'prompt-shortcut',
      'roles',
      'session-groups',
      'task-board',
    ],
    fallback: 'shared client SSE bus; lazily initialized by the first loaded plugin and degrades to local fetch when SSE is unavailable',
  },
  'dsh-plugins.event-router.v1': {
    producers: ['event-router'],
    consumers: ['bark-notify', 'chief-of-staff'],
    fallback: 'deliver notifications directly or handle local attention without router policy when event-router is absent',
  },
  'dsh-plugins.github-panel.v1': {
    producers: ['github-panel'],
    consumers: ['chief-of-staff'],
    fallback: 'disable PR watch and GitHub signal polling when github-panel is absent',
  },
  'dsh-plugins.notice-dock.v1': {
    producers: ['event-router'],
    consumers: ['herdr'],
    fallback: 'show standalone Herdr approval prompt when event-router notice dock is absent',
  },
  'dsh-plugins.panel-nav.v1': {
    producers: [
      'acp-workbench',
      'artifacts',
      'bark-notify',
      'cheat-sheet',
      'chief-of-staff',
      'config-backup',
      'event-router',
      'github-panel',
      'herdr',
      'paseo-hub',
      'prompt-shortcut',
      'roles',
      'session-groups',
      'task-board',
      'tool-lens',
      'workspace-manager',
    ],
    consumers: [
      'acp-workbench',
      'artifacts',
      'bark-notify',
      'cheat-sheet',
      'chief-of-staff',
      'config-backup',
      'event-router',
      'github-panel',
      'herdr',
      'paseo-hub',
      'prompt-shortcut',
      'roles',
      'session-groups',
      'task-board',
      'tool-lens',
      'workspace-manager',
    ],
    fallback: 'shared peer panel-navigation bus; lazily created per plugin and callers fall back on !res?.handled',
  },
  'dsh-plugins.pi-ai-request-transforms': {
    producers: ['pi-tools', 'service-tier'],
    consumers: ['pi-tools', 'service-tier'],
    fallback: 'shared request-transform registry; lazily created by whichever plugin loads first',
  },
  'dsh-plugins.pi-codemode-models-sync.v1': {
    producers: ['pi-tools'],
    consumers: ['pi-tools'],
    fallback: 'package-internal model-runtime sync set across pi-tools reload scopes',
  },
  'dsh-plugins.pi-tools.context-route-owner': {
    producers: ['pi-tools'],
    consumers: ['pi-tools'],
    fallback: 'package-internal singleton route lock guarding /pi-tools/context registration',
  },
  'dsh-plugins.prompt-section-roles.v1': {
    producers: ['acp-workbench', 'chief-of-staff', 'pi-tools', 'roles'],
    consumers: ['acp-workbench', 'pi-tools'],
    fallback: 'default unclassified prompt sections to host/plugin heuristics when no role entry is registered',
  },
  'dsh-plugins.roles.v1': {
    producers: ['roles'],
    consumers: ['chief-of-staff', 'task-board'],
    fallback: 'skip role resolution and role-backed prompt hints when roles is absent',
  },
  'dsh-plugins.session-facets.v1': {
    producers: ['paseo-hub'],
    consumers: ['session-groups'],
    fallback: 'omit remote Paseo session facets when paseo-hub is absent',
  },
  'dsh-plugins.session-lifecycle.v1': {
    producers: ['bark-notify', 'chief-of-staff', 'event-router', 'paseo-hub', 'session-groups', 'task-board'],
    consumers: ['bark-notify', 'chief-of-staff', 'event-router', 'paseo-hub', 'session-groups', 'task-board'],
    fallback: 'shared peer session-lifecycle bus; first loaded participant attaches host listeners and releases owner lock on dispose',
  },
  'dsh-plugins.task-board-bridge.v1': {
    producers: ['task-board'],
    consumers: ['github-panel', 'session-groups'],
    fallback: 'hide linked task chips and board quick actions when task-board client is absent',
  },
  'dsh-plugins.task-board.v1': {
    producers: ['task-board'],
    consumers: ['artifacts', 'chief-of-staff', 'event-router'],
    fallback: 'disable task linking, board dispatch, and task facade actions when task-board is absent',
  },
  'dsh-plugins.workspace-projects.v1': {
    producers: ['workspace-manager'],
    consumers: ['acp-workbench', 'auto-review-model', 'github-panel', 'session-groups'],
    fallback: 'fall back to the host workspace primary directory when workspace-manager is absent',
  },
}

export function formatClientBudgetOverage(path, bytes, budget) {
  const over = bytes - budget
  return `${path} is ${(bytes / 1024).toFixed(2)} KiB (${bytes} bytes), exceeding ${budget / 1024} KiB budget by ${over} ${over === 1 ? 'byte' : 'bytes'}`
}

export const CUSTOM_CLIENT_BUILDS = new Map([
  ['event-router', join(PACKAGES, 'event-router', 'scripts', 'build-client.mjs')],
  ['herdr', join(PACKAGES, 'herdr', 'scripts', 'build-client.mjs')],
  ['message-actions', join(PACKAGES, 'message-actions', 'scripts', 'build-client.mjs')],
  ['paseo-hub', join(PACKAGES, 'paseo-hub', 'scripts', 'build-client.mjs')],
  ['task-board', join(PACKAGES, 'task-board', 'scripts', 'build-client.mjs')],
])
export const CORDIS_CTX_BUILTINS = new Set([
  'accessor',
  'bail',
  'baseUrl',
  'effect',
  'emit',
  'events',
  'extend',
  'fiber',
  'get',
  'inject',
  'intercept',
  'isolate',
  'logger',
  'mixin',
  'on',
  'once',
  'parallel',
  'plugin',
  'provide',
  'reflect',
  'registry',
  'runtime',
  'serial',
  'set',
  'waterfall',
])
export const KNOWN_NESTED_SERVICES = {
  std: new Set(['timer']),
  forge: new Set(['status', 'actions', 'code', 'review', 'discussion', 'viewer']),
  uiSession: new Set(['sessionStatus']),
  remote: new Set(['session', 'skills', 'forgePanel', 'sessionStatus', 'userQuestions', 'toolResults']),
}

const RESERVED_PROPS = new Set(['prototype', 'then'])

function isSpecialProp(prop) {
  return typeof prop === 'symbol'
    || RESERVED_PROPS.has(prop)
    || String(parseInt(prop, 10)) === prop
    || prop.startsWith('_')
}

function addAssociatedAliases(out, key) {
  out.add(key)
  if (key.includes(':')) out.add(key.replaceAll(':', '.'))
  else if (key.includes('.')) out.add(key.replaceAll('.', ':'))
}

export function normalizeInject(inject) {
  const out = new Set()
  if (Array.isArray(inject)) {
    for (const item of inject) if (typeof item === 'string') addAssociatedAliases(out, item)
  } else if (inject && typeof inject === 'object') {
    for (const key of Object.keys(inject)) addAssociatedAliases(out, key)
  }
  return out
}

export function guardContext(ctx, allowed) {
  if (!ctx || typeof ctx !== 'object') return ctx
  return new Proxy(ctx, {
    get(target, prop, receiver) {
      if (isSpecialProp(prop)) return Reflect.get(target, prop, receiver)
      if (prop === 'inject') {
        const rawInject = Reflect.get(target, prop, receiver)
        if (typeof rawInject !== 'function') return rawInject
        return (deps, callback, ...rest) => {
          const merged = new Set(allowed)
          for (const dep of normalizeInject(deps)) merged.add(dep)
          const wrappedCb = typeof callback === 'function'
            ? (childCtx, ...cbRest) => callback(guardContext(childCtx, merged), ...cbRest)
            : callback
          return rawInject.call(target, deps, wrappedCb, ...rest)
        }
      }
      if (CORDIS_CTX_BUILTINS.has(prop)) return Reflect.get(target, prop, receiver)
      if (!allowed.has(prop)) {
        throw new Error(`cannot get property "${prop}" without inject`)
      }
      const value = Reflect.get(target, prop, receiver)
      const nestedKnown = KNOWN_NESTED_SERVICES[prop]
      if (!nestedKnown || !value || typeof value !== 'object') return value
      return new Proxy(value, {
        get(subTarget, subProp, subReceiver) {
          if (typeof subProp === 'string' && nestedKnown.has(subProp) && !allowed.has(`${prop}.${subProp}`) && !allowed.has(`${prop}:${subProp}`)) {
            throw new Error(`cannot get property "${prop}:${subProp}" without inject`)
          }
          return Reflect.get(subTarget, subProp, subReceiver)
        },
      })
    },
  })
}

export function guardPrimitives(stub) {
  if (!stub || typeof stub !== 'object') return stub
  for (const key of Object.keys(stub)) {
    if (!PRIMITIVE_META_PROPS.has(key) && !DSH_PRIMITIVES_EXPORTS.has(key)) {
      throw new Error(`test stub defines nonexistent ${PRIMITIVES_MODULE} export "${key}"`)
    }
  }
  return new Proxy(stub, {
    get(target, prop, receiver) {
      if (typeof prop !== 'string' || PRIMITIVE_META_PROPS.has(prop)) {
        return Reflect.get(target, prop, receiver)
      }
      if (!DSH_PRIMITIVES_EXPORTS.has(prop)) {
        throw new Error(`client accessed nonexistent ${PRIMITIVES_MODULE} export "${prop}"`)
      }
      return Reflect.get(target, prop, receiver)
    },
  })
}

export function validateClientBundleHeader(pkgName, fileName, code) {
  const idMatch = /__ModuleLoader__\.load\(\{\s*id:\s*['"]([^'"]+)['"]/.exec(code)
  if (idMatch?.[1] !== pkgName) {
    throw new Error(`${pkgName}/${fileName}: built bundle id "${idMatch?.[1]}" does not match "${pkgName}"`)
  }
  if (fileName !== 'client.js') {
    const chunkMatch = /chunk:\s*['"]([^'"]+)['"]/.exec(code)
    if (chunkMatch?.[1] !== fileName) {
      throw new Error(`${pkgName}/${fileName}: built chunk "${chunkMatch?.[1]}" does not match "${fileName}"`)
    }
  }
}

function createPrimitivesProxy(accessed) {
  const cache = new Map()
  const specials = {
    CODE_HIGHLIGHT_EXTENSIONS: new Set(),
    DEFAULT_DIFF_MAX_LINES: 400,
    DEFAULT_READ_MAX_LINES: 400,
    DEFAULT_SEARCH_MAX_LINES: 200,
    DEFAULT_TERMINAL_MAX_LINES: 200,
    DOCUMENT_ZOOM: { min: 0.5, max: 2, step: 0.1 },
    FISH_LOGO_PATH: '',
    FISH_LOGO_VIEWBOX: '0 0 24 24',
    ICON_MEDIUM_STROKE: 1.5,
    ICON_REGULAR_STROKE: 1.2,
    ICON_SYMBOLS: {},
    MENU_TRANSITION_MS: 120,
    SHIELD_OUTLINE_PATH: '',
    pointerModality: { getSnapshot: () => 'pointer', subscribe: () => () => {} },
    writeClipboard: async () => true,
    isMobileDevice: () => false,
    isDarwinDesktop: () => false,
    isBehindModal: () => false,
    observeComposition: () => () => {},
    observeStickyMenuGroups: () => () => {},
    useModalLayer: () => {},
    useDismissOnOutsidePointer: () => {},
    useAnchoredMaxHeight: () => undefined,
    useClipboardCopy: () => ({ copied: false, copy: () => {} }),
    useHoverMarquee: () => ({ ref: { current: null }, active: false }),
    useCodeHighlighter: () => null,
    useDetailDocumentLabels: () => ({}),
    useMarkdownDelegate: () => null,
    usePointerGrace: () => ({}),
    useRowDragPreview: () => ({}),
    relativeTime: () => '',
    fileSizeText: () => '0 B',
    fileExtension: () => '',
    languageForPath: () => 'text',
    classifyFileType: () => ({ kind: 'text' }),
    classifyLinkPath: () => 'file',
    extractMarkdownPlainText: text => String(text ?? ''),
    formatQuoteText: text => String(text ?? ''),
    diffTotals: () => ({ additions: 0, deletions: 0 }),
    detailDocumentState: () => ({}),
    modalSelector: () => '[role="dialog"]',
    closeTopModal: () => false,
    focusWithoutRing: () => {},
    apply: () => {},
  }
  return new Proxy({}, {
    get(_target, prop) {
      if (typeof prop !== 'string' || PRIMITIVE_META_PROPS.has(prop)) return undefined
      if (!DSH_PRIMITIVES_EXPORTS.has(prop)) {
        throw new Error(`client accessed nonexistent ${PRIMITIVES_MODULE} export "${prop}"`)
      }
      accessed.add(prop)
      if (prop in specials) return specials[prop]
      if (!cache.has(prop)) {
        const stub = function PrimitiveStub(props) {
          return { type: prop, props: props ?? {} }
        }
        cache.set(prop, stub)
      }
      return cache.get(prop)
    },
  })
}

function createReactStub() {
  return {
    Fragment: Symbol.for('react.fragment'),
    createElement(type, props, ...children) {
      return { type, props: props ?? {}, children: children.flat() }
    },
    cloneElement(el, props, ...children) {
      return { ...el, props: { ...el?.props, ...props }, children: children.length ? children.flat() : el?.children }
    },
    isValidElement: value => Boolean(value && typeof value === 'object' && 'type' in value && 'props' in value),
    useState(initial) {
      return [typeof initial === 'function' ? initial() : initial, () => {}]
    },
    useReducer(_reducer, initial, init) {
      return [typeof init === 'function' ? init(initial) : initial, () => {}]
    },
    useEffect() {},
    useLayoutEffect() {},
    useMemo(fn) { return fn() },
    useCallback(fn) { return fn },
    useRef(value) { return { current: value } },
    useId: () => 'smoke-id',
    useContext: ctx => ctx?._currentValue ?? null,
    useSyncExternalStore: (_sub, getSnap) => (typeof getSnap === 'function' ? getSnap() : undefined),
    createContext: defaultValue => ({ Provider: ({ children }) => children ?? null, _currentValue: defaultValue }),
    forwardRef: fn => fn,
    memo: fn => fn,
  }
}

function createSandbox({ fetchOffline = false } = {}) {
  const timeouts = new Set()
  const intervals = new Set()

  const trackedSetTimeout = (fn, ms, ...args) => {
    const id = setTimeout(() => {
      timeouts.delete(id)
      if (typeof fn === 'function') fn(...args)
    }, ms)
    id.unref?.()
    timeouts.add(id)
    return id
  }
  const trackedClearTimeout = id => {
    timeouts.delete(id)
    clearTimeout(id)
  }
  const trackedSetInterval = (fn, ms, ...args) => {
    const id = setInterval(fn, ms, ...args)
    id.unref?.()
    intervals.add(id)
    return id
  }
  const trackedClearInterval = id => {
    intervals.delete(id)
    clearInterval(id)
  }

  class StubElement {
    constructor(tag = 'div') {
      this.tagName = String(tag).toUpperCase()
      this.nodeType = 1
      this.dataset = {}
      this.style = {}
      this.children = []
      this.attributes = new Map()
      this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false }
      this.textContent = ''
      this.innerHTML = ''
      this.isConnected = true
    }
    appendChild(child) { this.children.push(child); return child }
    append(...nodes) { this.children.push(...nodes) }
    removeChild(child) { this.children = this.children.filter(c => c !== child); return child }
    remove() {}
    setAttribute(k, v) { this.attributes.set(k, String(v)) }
    getAttribute(k) { return this.attributes.has(k) ? this.attributes.get(k) : null }
    hasAttribute(k) { return this.attributes.has(k) }
    removeAttribute(k) { this.attributes.delete(k) }
    querySelector() { return null }
    querySelectorAll() { return [] }
    closest() { return null }
    contains() { return false }
    addEventListener() {}
    removeEventListener() {}
    focus() {}
    blur() {}
    scrollIntoView() {}
    getBoundingClientRect() { return { top: 0, left: 0, right: 0, bottom: 0, width: 0, height: 0 } }
  }

  class StubObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }

  class StubBroadcastChannel {
    postMessage() {}
    close() {}
    addEventListener() {}
    removeEventListener() {}
  }

  class StubEventSource {
    constructor(url) {
      this.url = url
      this.readyState = 0
    }
    addEventListener() {}
    removeEventListener() {}
    close() { this.readyState = 2 }
  }

  const memStore = () => {
    const map = new Map()
    return {
      getItem: key => (map.has(key) ? map.get(key) : null),
      setItem: (key, val) => { map.set(key, String(val)) },
      removeItem: key => { map.delete(key) },
      clear: () => { map.clear() },
    }
  }

  const head = new StubElement('head')
  const body = new StubElement('body')
  const documentElement = new StubElement('html')
  const document = {
    visibilityState: 'visible',
    hidden: false,
    activeElement: null,
    head,
    body,
    documentElement,
    createElement: tag => new StubElement(tag),
    createElementNS: (_ns, tag) => new StubElement(tag),
    createTextNode: text => ({ nodeType: 3, textContent: String(text ?? '') }),
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementById: () => null,
    addEventListener() {},
    removeEventListener() {},
    execCommand: () => false,
  }

  const stubFetch = async () => (fetchOffline
    ? {
      ok: false,
      status: 503,
      statusText: 'Smoke Offline',
      headers: { get: () => 'application/json' },
      json: async () => ({ error: 'smoke-offline' }),
      text: async () => '',
    }
    : {
      ok: true,
      status: 200,
      headers: { get: () => 'application/json' },
      json: async () => ({ ok: true }),
      text: async () => '',
    })
  const stubPerformance = { now: () => Date.now() }
  const stubNavigator = { userAgent: 'dsh-smoke', platform: 'MacIntel', language: 'en-US', clipboard: { writeText: async () => {} } }

  let registered = null
  const window = {
    __ModuleLoader__: {
      load(record) { registered = record },
    },
    document,
    navigator: stubNavigator,
    performance: stubPerformance,
    fetch: stubFetch,
    location: { href: 'http://127.0.0.1:3080/', origin: 'http://127.0.0.1:3080', pathname: '/', search: '', hash: '' },
    history: { pushState() {}, replaceState() {} },
    innerWidth: 1280,
    innerHeight: 800,
    devicePixelRatio: 1,
    localStorage: memStore(),
    sessionStorage: memStore(),
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    getSelection: () => null,
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() { return true },
    open: () => null,
    close() {},
    focus() {},
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
    setTimeout: trackedSetTimeout,
    clearTimeout: trackedClearTimeout,
    setInterval: trackedSetInterval,
    clearInterval: trackedClearInterval,
    MutationObserver: StubObserver,
    ResizeObserver: StubObserver,
    IntersectionObserver: StubObserver,
    BroadcastChannel: StubBroadcastChannel,
    EventSource: StubEventSource,
    AbortController,
    AbortSignal,
    CustomEvent,
    Event,
    URL,
    URLSearchParams,
    crypto,
    queueMicrotask,
  }

  const sandbox = {
    window,
    self: window,
    globalThis: window,
    document,
    console,
    navigator: stubNavigator,
    performance: stubPerformance,
    localStorage: window.localStorage,
    sessionStorage: window.sessionStorage,
    HTMLElement: StubElement,
    Element: StubElement,
    Node: StubElement,
    MutationObserver: StubObserver,
    ResizeObserver: StubObserver,
    IntersectionObserver: StubObserver,
    BroadcastChannel: StubBroadcastChannel,
    EventSource: StubEventSource,
    fetch: stubFetch,
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
    setTimeout: trackedSetTimeout,
    clearTimeout: trackedClearTimeout,
    setInterval: trackedSetInterval,
    clearInterval: trackedClearInterval,
    queueMicrotask,
    AbortController,
    AbortSignal,
    URL,
    URLSearchParams,
    TextEncoder,
    TextDecoder,
    Uint8Array,
    Uint32Array,
    ArrayBuffer,
    Blob,
    Headers,
    Request,
    Response,
    Event,
    CustomEvent,
    atob,
    btoa,
    JSON,
    Date,
    Map,
    Set,
    WeakMap,
    WeakSet,
    Promise,
    Symbol,
    Math,
    Number,
    String,
    Boolean,
    Object,
    Array,
    RegExp,
    Error,
    TypeError,
    RangeError,
    Intl,
    crypto,
    structuredClone,
  }

  return {
    sandbox,
    getRegistered: () => registered,
    resetRegistered: () => { registered = null },
    clearTimers() {
      for (const id of timeouts) clearTimeout(id)
      timeouts.clear()
      for (const id of intervals) clearInterval(id)
      intervals.clear()
    },
  }
}

function createVirtualStub() {
  return {
    useVirtualizer: ({ count = 0, estimateSize = () => 32 } = {}) => ({
      getVirtualItems: () => Array.from({ length: Math.min(count, 20) }, (_, index) => {
        const size = typeof estimateSize === 'function' ? estimateSize(index) : 32
        return { index, key: index, start: index * size, end: (index + 1) * size, size, lane: 0 }
      }),
      getTotalSize: () => count * (typeof estimateSize === 'function' ? estimateSize(0) : 32),
      measureElement: () => {},
      scrollToIndex: () => {},
      scrollToOffset: () => {},
      measure: () => {},
    }),
  }
}

function createDockkitStub() {
  class StubDockController {
    constructor() {
      this._snap = {
        state: { nodes: { pane1: { kind: 'pane', id: 'pane1', host: 'dock', tabs: [], activeTabId: undefined } }, tabs: {}, rootId: 'pane1', floats: [], activePaneId: 'pane1', expanded: true, mode: 'push' },
        canUndo: false,
        canRedo: false,
        canSplit: true,
        opCount: 0,
        cursor: 0,
      }
    }
    subscribe = () => () => {}
    getSnapshot = () => this._snap
    setExpanded() {}
    toggleExpanded() {}
    setMode() {}
    splitPane() { return false }
    addTab() { return false }
    openContent() { return 'tab1' }
    duplicateTab() { return 'tab2' }
    closeTab() {}
    focusTab() {}
    focusPane() {}
    floatTab() {}
    unfloatPane() {}
    placeTab() {}
    dropTab() {}
    moveFloat() {}
    resizeFloat() {}
    resizeSplit() {}
    undo() {}
    redo() {}
  }
  const StubComponent = props => ({ type: 'DockStub', props: props ?? {} })
  return new Proxy({
    DockController: StubDockController,
    DockLayout: StubComponent,
    DockSurface: StubComponent,
    FloatLayer: StubComponent,
    canSplit: () => true,
    dockPaneCount: () => 1,
    dockPaneIds: () => ['pane1'],
    createIdMinter: () => ({ next: p => `${p}1` }),
    createInitialState: () => new StubDockController().getSnapshot().state,
  }, {
    get(target, prop) {
      if (prop in target) return target[prop]
      if (typeof prop !== 'string' || PRIMITIVE_META_PROPS.has(prop)) return undefined
      return () => null
    },
  })
}

function createHostModuleProxy() {
  const fn = () => null
  fn.prototype = {}
  return new Proxy({}, {
    get(_target, prop) {
      if (typeof prop !== 'string' || PRIMITIVE_META_PROPS.has(prop)) return undefined
      if (/^[A-Z]/.test(prop)) {
        const cls = function StubExport() {}
        cls.prototype = { select: async () => {} }
        return cls
      }
      return fn
    },
  })
}

function createSmokeContext() {
  const effects = []
  const registeredSlots = []
  const registeredCommands = []
  const registeredTabs = []
  const locales = new Map()
  const snapshotOf = value => ({
    getSnapshot: () => value,
    subscribe: () => () => {},
  })

  const collectDisposers = value => {
    if (typeof value === 'function') {
      effects.push(value)
      return [value]
    }
    if (value && typeof value[Symbol.iterator] === 'function') {
      const list = []
      for (const item of value) {
        if (typeof item === 'function') {
          effects.push(item)
          list.push(item)
        }
      }
      return list
    }
    return []
  }

  const remoteProxy = new Proxy({
    $on: () => () => {},
    forgePanel: {
      follow: () => ({ async *[Symbol.asyncIterator]() {}, dispose() {} }),
      localDiff: async () => ({ ok: true, value: { files: [], omitted: 0 } }),
      refresh: async () => {},
    },
    session: {
      list: async () => ({ ok: true, value: { items: [] } }),
    },
    skills: { list: async () => ({ ok: true, value: [] }) },
    sessionStatus: {},
    userQuestions: {},
    toolResults: {},
  }, {
    get(target, prop) {
      if (prop in target) return target[prop]
      return new Proxy({}, { get: () => async () => ({ ok: true, value: null }) })
    },
  })

  const services = {
    slots: {
      inject(_name, fn) {
        const disposers = collectDisposers(fn())
        return () => {
          for (const dispose of disposers.toReversed()) {
            try { dispose() } catch {}
          }
        }
      },
      register(options, component) {
        registeredSlots.push({ options: options ?? {}, component, isFactory: false })
        return () => {}
      },
      registerFactory(options, factory) {
        registeredSlots.push({ options: options ?? {}, component: factory, isFactory: true })
        return () => {}
      },
      entries: () => [],
      entriesOfSlot: () => [],
      spec: () => ({ inline: false }),
      subscribe: () => () => {},
    },
    locale: {
      register(ns, langOrDicts, dict) {
        if (typeof langOrDicts === 'string') {
          locales.set(`${ns}:${langOrDicts}`, dict)
        } else if (langOrDicts && typeof langOrDicts === 'object') {
          for (const [lang, value] of Object.entries(langOrDicts)) {
            locales.set(`${ns}:${lang}`, value)
          }
        }
        return () => {}
      },
      bind: () => key => String(key),
      getSnapshot: (() => {
        const snap = { active: 'en', locale: 'en', revision: 1 }
        return () => snap
      })(),
      getLocale: (() => {
        const snap = { active: 'en', locale: 'en', revision: 1 }
        return () => snap
      })(),
      subscribe: () => () => {},
    },
    theme: {
      getTheme: (() => {
        const snap = { active: { id: 'dark', colorScheme: 'dark' } }
        return () => snap
      })(),
      subscribe: () => () => {},
      overrideTokens: () => () => {},
    },
    layout: {
      selectPanel() {},
      toggleSidebar() {},
      openRightbar() {},
      closeRightbar() {},
      activePanel: snapshotOf(null),
      panelInfo: snapshotOf({ activePanelId: null }),
    },
    sidebarRight: {
      mounted: snapshotOf(undefined),
      openResource() {},
      openResourceIn() {},
      openTab() {},
      openTabIn() {},
      openTabs: snapshotOf([]),
      activeTab: snapshotOf(null),
    },
    sidebarRightTabs: {
      register(spec) {
        registeredTabs.push(spec)
        return () => {}
      },
    },
    commandUi: {
      register(spec) {
        registeredCommands.push(spec)
        return () => {}
      },
    },
    contextMenus: {
      notify() {},
      register: () => () => {},
    },
    sessions: {
      list: snapshotOf({ ids: [], byId: {} }),
      scope: () => ({ bail: () => false }),
      binding: () => null,
      subagentAddress: () => undefined,
      activeSessionId: snapshotOf(null),
      fork: async () => 'smoke-fork',
      async *searchStream() {
        yield { type: 'done', hasMore: false, available: true, complete: true }
      },
    },
    uiWorkspace: {
      sidebarSearching: snapshotOf(false),
      openSession() {},
      openWorkspace: async () => {},
      startSession() {},
      archiveSession: async () => {},
      activeSessionId: snapshotOf(null),
    },
    workspaces: {
      list: snapshotOf({ items: [], ids: [], byId: {} }),
      create: async () => ({ id: 'ws-smoke' }),
    },
    uiConversation: {
      userText: { register: () => () => {} },
      interactions: { register: () => () => {} },
      events: { register: () => () => {} },
      binding: () => null,
    },
    conversation: {
      input: { for: () => null },
    },
    uiSession: {
      adapter: {
        current: snapshotOf({ key: 'smoke-session' }),
      },
      sessionStatus: {
        useSessionStatus: selector => {
          if (typeof selector !== 'function') throw new TypeError('selector is not a function')
          return selector(new Map())
        },
      },
    },
    inputTriggers: {
      registerSource: () => () => {},
      sessionOf: () => ({ menu: snapshotOf({ open: false, groups: [], highlight: null }), arbitrate: () => 'pass' }),
    },
    modelDirectories: {
      directoryFor: () => ({ store: snapshotOf({ groups: [], current: null, status: 'ready' }), load: async () => {} }),
    },
    remote: remoteProxy,
    settings: {
      register: () => () => {},
    },
    settingsNavigation: {
      open: () => {},
    },
    shortcuts: {
      register: () => () => {},
    },
    'std:timer': {
      timeout: () => () => {},
      interval: () => () => {},
      debounce: fn => Object.assign(fn, { dispose() {} }),
      throttle: fn => Object.assign(fn, { dispose() {} }),
    },
    std: {
      timer: {
        timeout: () => () => {},
        interval: () => () => {},
        debounce: fn => Object.assign(fn, { dispose() {} }),
        throttle: fn => Object.assign(fn, { dispose() {} }),
      },
    },
    connection: {
      status: snapshotOf('connected'),
    },
  }

  const rawCtx = {
    ...services,
    get: key => services[key],
    effect(fn) {
      const disposers = collectDisposers(fn())
      return () => {
        for (const dispose of disposers.toReversed()) {
          try { dispose() } catch {}
        }
      }
    },
    on: () => () => {},
    once: () => () => {},
    emit() {},
    inject(deps, cb) {
      if (typeof cb === 'function') collectDisposers(cb(rawCtx))
      return () => {}
    },
    logger: { info() {}, warn() {}, error() {}, debug() {} },
  }

  return {
    rawCtx,
    registeredSlots,
    registeredCommands,
    registeredTabs,
    locales,
    disposeAll() {
      for (const cleanup of effects.toReversed()) {
        try { cleanup() } catch {}
      }
    },
  }
}

export function smokeCheckClientBundle(pkg, entryPath, lazyChunks = []) {
  const accessedPrimitives = new Set()
  const primitivesProxy = createPrimitivesProxy(accessedPrimitives)
  const reactStub = createReactStub()
  const jsxRuntimeStub = {
    Fragment: reactStub.Fragment,
    jsx: (type, props) => ({ type, props: props ?? {} }),
    jsxs: (type, props) => ({ type, props: props ?? {} }),
  }
  const { sandbox, getRegistered, resetRegistered, clearTimers } = createSandbox()

  const loadRecord = filePath => {
    resetRegistered()
    vm.runInNewContext(readFileSync(filePath, 'utf8'), sandbox, { filename: filePath })
    const rec = getRegistered()
    if (!rec || typeof rec.factory !== 'function') {
      throw new Error(`${filePath.slice(ROOT.length)} did not register a __ModuleLoader__ factory`)
    }
    return rec
  }

  const chunkDir = dirname(entryPath)
  const chunkCache = new Map()
  const loadChunk = spec => {
    const fileName = spec.startsWith('./') ? spec.slice(2) : spec
    if (chunkCache.has(fileName)) return chunkCache.get(fileName)
    const fullPath = join(chunkDir, fileName)
    const rec = loadRecord(fullPath)
    const exports = rec.factory(requireFn)
    chunkCache.set(fileName, exports)
    return exports
  }

  const virtualStub = createVirtualStub()
  const dockkitStub = createDockkitStub()
  const requireFn = id => {
    if (id === 'react') return reactStub
    if (id === 'react/jsx-runtime') return jsxRuntimeStub
    if (id === 'react-dom') return { createPortal: el => el }
    if (id === PRIMITIVES_MODULE) return primitivesProxy
    if (id === DOCKKIT_MODULE) return dockkitStub
    if (id === VIRTUAL_MODULE) return virtualStub
    if (id.startsWith('@deepseek-ai/')) return createHostModuleProxy()
    throw new Error(`unexpected require("${id}")`)
  }
  requireFn.async = spec => Promise.resolve().then(() => loadChunk(spec))
  requireFn.syncChunk = loadChunk

  const smoke = createSmokeContext()
  try {
    const record = loadRecord(entryPath)
    if (record.id !== pkg.name) {
      throw new Error(`module id "${record.id}" does not match package name "${pkg.name}"`)
    }

    const plugin = record.factory(requireFn)
    if (!plugin || typeof plugin !== 'object' || typeof plugin.apply !== 'function') {
      throw new Error('factory() did not return a plugin object with apply(ctx)')
    }

    const stylesheetOwners = new Map()
    const collectStylesheets = (fileLabel, rec) => {
      if (typeof rec.meta !== 'function') return
      const meta = rec.meta()
      for (const [sheetKey, sheet] of Object.entries(meta?.stylesheets ?? {})) {
        if (stylesheetOwners.has(sheetKey)) {
          throw new Error(
            `${fileLabel}: duplicate meta().stylesheets key "${sheetKey}" (already registered by ${stylesheetOwners.get(sheetKey)}); entry and lazy chunks must use distinct stylesheet keys`,
          )
        }
        if (typeof sheet?.text !== 'function') {
          throw new Error(`${fileLabel}: meta().stylesheets["${sheetKey}"].text must be a function`)
        }
        const cssText = sheet.text()
        if (typeof cssText !== 'string' || cssText.trim().length === 0) {
          throw new Error(`${fileLabel}: meta().stylesheets["${sheetKey}"].text() returned empty CSS`)
        }
        stylesheetOwners.set(sheetKey, fileLabel)
      }
    }

    collectStylesheets('client.js', record)

    const allowed = normalizeInject(plugin.inject)
    const guarded = guardContext(smoke.rawCtx, allowed)
    plugin.apply(guarded)

    let labelChecks = 0
    for (const { options } of smoke.registeredSlots) {
      if (typeof options.label === 'function') {
        const value = options.label()
        if (value === undefined) throw new Error(`slot "${options.name}" label() returned undefined`)
        labelChecks += 1
      }
      if (typeof options.title === 'function') {
        options.title()
        labelChecks += 1
      }
      if (typeof options.description === 'function') {
        options.description()
        labelChecks += 1
      }
      if (typeof options.select === 'function') {
        options.select({ sessionId: 'smoke-session' })
      }
      if (typeof options.inject === 'function') {
        options.inject('smoke-session')
      }
    }

    for (const tab of smoke.registeredTabs) {
      if (typeof tab?.title === 'function') {
        tab.title()
        labelChecks += 1
      }
    }

    for (const cmd of smoke.registeredCommands) {
      if (typeof cmd?.available !== 'function') {
        throw new Error(`commandUi.register("${cmd?.name ?? 'unknown'}") missing available() callback`)
      }
      cmd.available({ sessionId: 'smoke-session' })
      if (typeof cmd.label === 'function') {
        cmd.label()
        labelChecks += 1
      }
      if (typeof cmd.description === 'function') {
        cmd.description()
        labelChecks += 1
      }
      if (cmd.icon !== undefined && typeof cmd.icon !== 'function') {
        throw new Error(`commandUi.register("${cmd?.name ?? 'unknown'}") icon must be a ComponentType function`)
      }
    }

    let chunksLoaded = 0
    for (const chunk of lazyChunks) {
      const chunkRec = loadRecord(chunk.outPath)
      if (chunkRec.id !== pkg.name) {
        throw new Error(`${chunk.fileName}: module id "${chunkRec.id}" does not match "${pkg.name}"`)
      }
      chunkRec.factory(requireFn)
      collectStylesheets(chunk.fileName, chunkRec)
      chunksLoaded += 1
    }

    return {
      slots: smoke.registeredSlots.length,
      labels: labelChecks,
      commands: smoke.registeredCommands.length,
      stylesheets: stylesheetOwners.size,
      primitives: accessedPrimitives.size,
      chunksLoaded,
      registeredSlots: smoke.registeredSlots.map(({ options }) => ({
        name: options.name,
        key: options.key,
        id: options.id,
        priority: options.priority ?? 0,
        order: options.order,
        hasLabel: typeof options.label === 'function' || (typeof options.label === 'string' && options.label.trim().length > 0),
      })),
      stylesheetKeys: [...stylesheetOwners.keys()],
    }
  } finally {
    smoke.disposeAll()
    clearTimers()
  }
}

function createHookCheckingReact() {
  const ELEMENT_TYPE = Symbol.for('react.transitional.element')
  const FRAGMENT_TYPE = Symbol.for('react.fragment')
  const MEMO_TYPE = Symbol.for('react.memo')
  const FORWARD_REF_TYPE = Symbol.for('react.forward_ref')
  const CONTEXT_TYPE = Symbol.for('react.context')
  const CONTEXT_PROVIDER_TYPE = Symbol.for('react.provider')
  const MAX_TREE_DEPTH = 24
  const MAX_RENDER_NODES = 400
  const ELEMENT_PROP_KEYS = ['anchor', 'content', 'header', 'footer', 'trigger', 'icon']

  let currentFiber = null
  let idSeq = 0
  let totalRenders = 0
  const dirtyRoots = new Set()
  const pendingLayoutEffects = []
  const pendingEffects = []
  const contextStack = new Map()

  const depsEqual = (prev, next) => {
    if (!Array.isArray(prev) || !Array.isArray(next)) return false
    if (prev.length !== next.length) return false
    for (let i = 0; i < prev.length; i += 1) {
      if (!Object.is(prev[i], next[i])) return false
    }
    return true
  }

  const markRootDirty = fiber => {
    if (fiber?.root && !fiber.root.unmounted) dirtyRoots.add(fiber.root)
  }

  const nextHookSlot = kind => {
    if (!currentFiber) {
      throw new Error(`Invalid hook call: React hook "${kind}" called outside of a component render`)
    }
    const idx = currentFiber.hookIndex
    currentFiber.hookIndex += 1
    if (!currentFiber.mounted) {
      const slot = { kind, state: undefined, deps: undefined, cleanup: null, unsubscribe: null, subscribe: null }
      currentFiber.hooks.push(slot)
      return { slot, isMount: true, fiber: currentFiber }
    }
    if (idx >= currentFiber.hooks.length) {
      throw new Error(
        `React Error #310: Rendered more hooks than during the previous render in ${currentFiber.name}`
        + ` (extra hook #${idx + 1}: ${kind}, previous render had ${currentFiber.hooks.length})`,
      )
    }
    const slot = currentFiber.hooks[idx]
    if (slot.kind !== kind) {
      throw new Error(
        `React Error #310: Hook order changed in ${currentFiber.name} at hook #${idx + 1}:`
        + ` expected ${slot.kind}, got ${kind}`,
      )
    }
    return { slot, isMount: false, fiber: currentFiber }
  }

  const flattenChildren = value => {
    const out = []
    const walk = item => {
      if (item === null || item === undefined || typeof item === 'boolean') return
      if (Array.isArray(item)) {
        for (const sub of item) walk(sub)
        return
      }
      out.push(item)
    }
    walk(value)
    return out
  }

  const isValidElement = value => Boolean(value && typeof value === 'object' && ('$$typeof' in value ? value.$$typeof === ELEMENT_TYPE : 'type' in value && 'props' in value))

  const createElement = (type, rawProps, ...children) => {
    const props = rawProps ? { ...rawProps } : {}
    const key = props.key ?? null
    delete props.key
    if (children.length === 1) props.children = children[0]
    else if (children.length > 1) props.children = children
    return { $$typeof: ELEMENT_TYPE, type, key, props }
  }

  const jsxFactory = (type, rawProps, key) => {
    const props = rawProps ? { ...rawProps } : {}
    const resolvedKey = key !== undefined ? key : (props.key ?? null)
    delete props.key
    return { $$typeof: ELEMENT_TYPE, type, key: resolvedKey, props }
  }

  const cloneElement = (el, rawProps, ...children) => {
    const props = { ...el?.props, ...rawProps }
    const key = rawProps?.key !== undefined ? rawProps.key : (el?.key ?? null)
    delete props.key
    if (children.length === 1) props.children = children[0]
    else if (children.length > 1) props.children = children
    return { $$typeof: ELEMENT_TYPE, type: el?.type, key, props }
  }

  class Component {
    constructor(props) {
      this.props = props
      this.state = {}
    }
    setState(next) {
      const patch = typeof next === 'function' ? next(this.state, this.props) : next
      if (patch && typeof patch === 'object') this.state = { ...this.state, ...patch }
      markRootDirty(this._fiber)
    }
    forceUpdate() {
      markRootDirty(this._fiber)
    }
  }
  Component.prototype.isReactComponent = {}

  const react = {
    Fragment: FRAGMENT_TYPE,
    Component,
    PureComponent: Component,
    createElement,
    cloneElement,
    isValidElement,
    Children: {
      toArray: flattenChildren,
      map: (children, fn) => flattenChildren(children).map((child, idx) => fn(child, idx)),
      forEach: (children, fn) => { flattenChildren(children).forEach((child, idx) => fn(child, idx)) },
      count: children => flattenChildren(children).length,
      only: children => flattenChildren(children)[0] ?? null,
    },
    createContext(defaultValue) {
      const ctx = { $$typeof: CONTEXT_TYPE, _currentValue: defaultValue, Provider: null }
      ctx.Provider = { $$typeof: CONTEXT_PROVIDER_TYPE, _context: ctx }
      return ctx
    },
    memo(type) {
      return { $$typeof: MEMO_TYPE, type }
    },
    forwardRef(render) {
      return { $$typeof: FORWARD_REF_TYPE, render }
    },
    useState(initial) {
      const { slot, isMount, fiber } = nextHookSlot('useState')
      if (isMount) {
        slot.state = typeof initial === 'function' ? initial() : initial
        slot.dispatch = next => {
          const val = typeof next === 'function' ? next(slot.state) : next
          if (!Object.is(val, slot.state)) {
            slot.state = val
            markRootDirty(fiber)
          }
        }
      }
      return [slot.state, slot.dispatch]
    },
    useReducer(reducer, initial, init) {
      const { slot, isMount, fiber } = nextHookSlot('useReducer')
      slot.reducer = reducer
      if (isMount) {
        slot.state = typeof init === 'function' ? init(initial) : initial
        slot.dispatch = action => {
          const val = slot.reducer(slot.state, action)
          if (!Object.is(val, slot.state)) {
            slot.state = val
            markRootDirty(fiber)
          }
        }
      }
      return [slot.state, slot.dispatch]
    },
    useRef(initial) {
      const { slot, isMount } = nextHookSlot('useRef')
      if (isMount) slot.state = { current: initial }
      return slot.state
    },
    useMemo(factory, deps) {
      const { slot, isMount } = nextHookSlot('useMemo')
      if (isMount || !depsEqual(slot.deps, deps)) {
        slot.state = factory()
        slot.deps = deps
      }
      return slot.state
    },
    useCallback(fn, deps) {
      const { slot, isMount } = nextHookSlot('useCallback')
      if (isMount || !depsEqual(slot.deps, deps)) {
        slot.state = fn
        slot.deps = deps
      }
      return slot.state
    },
    useEffect(fn, deps) {
      const { slot, isMount, fiber } = nextHookSlot('useEffect')
      if (isMount || !depsEqual(slot.deps, deps)) {
        slot.deps = deps
        pendingEffects.push({ fiber, slot, fn })
      }
    },
    useLayoutEffect(fn, deps) {
      const { slot, isMount, fiber } = nextHookSlot('useLayoutEffect')
      if (isMount || !depsEqual(slot.deps, deps)) {
        slot.deps = deps
        pendingLayoutEffects.push({ fiber, slot, fn })
      }
    },
    useInsertionEffect(fn, deps) {
      const { slot, isMount, fiber } = nextHookSlot('useInsertionEffect')
      if (isMount || !depsEqual(slot.deps, deps)) {
        slot.deps = deps
        pendingLayoutEffects.push({ fiber, slot, fn })
      }
    },
    useImperativeHandle(ref, create, deps) {
      const { slot, isMount } = nextHookSlot('useImperativeHandle')
      if (isMount || !depsEqual(slot.deps, deps)) {
        slot.deps = deps
        const value = typeof create === 'function' ? create() : undefined
        if (typeof ref === 'function') ref(value)
        else if (ref && typeof ref === 'object') ref.current = value
      }
    },
    useSyncExternalStore(subscribe, getSnapshot) {
      const { slot, isMount, fiber } = nextHookSlot('useSyncExternalStore')
      const snap = typeof getSnapshot === 'function' ? getSnapshot() : undefined
      slot.state = snap
      if (isMount || slot.subscribe !== subscribe) {
        if (typeof slot.unsubscribe === 'function') {
          try { slot.unsubscribe() } catch {}
        }
        slot.subscribe = subscribe
        slot.unsubscribe = typeof subscribe === 'function'
          ? subscribe(() => { markRootDirty(fiber) })
          : null
      }
      return snap
    },
    useId() {
      const { slot, isMount } = nextHookSlot('useId')
      if (isMount) slot.state = `:smoke-${++idSeq}:`
      return slot.state
    },
    useContext(ctx) {
      if (!ctx) return null
      const stack = contextStack.get(ctx)
      return stack && stack.length > 0 ? stack[stack.length - 1] : (ctx._currentValue ?? null)
    },
    useTransition() {
      nextHookSlot('useTransition')
      return [false, fn => { if (typeof fn === 'function') fn() }]
    },
    useDeferredValue(value) {
      nextHookSlot('useDeferredValue')
      return value
    },
    useDebugValue() {
      nextHookSlot('useDebugValue')
    },
  }

  const jsxRuntime = {
    Fragment: FRAGMENT_TYPE,
    jsx: jsxFactory,
    jsxs: jsxFactory,
  }

  const unmountFiber = fiber => {
    if (!fiber) return
    for (const child of fiber.children.values()) unmountFiber(child)
    fiber.children.clear()
    for (const slot of fiber.hooks) {
      if (typeof slot.cleanup === 'function') {
        try { slot.cleanup() } catch {}
        slot.cleanup = null
      }
      if (typeof slot.unsubscribe === 'function') {
        try { slot.unsubscribe() } catch {}
        slot.unsubscribe = null
      }
    }
    fiber.unmounted = true
  }

  const componentLabel = (type, fallback) => {
    if (typeof type === 'function') return type.displayName || type.name || fallback
    if (type && typeof type === 'object') {
      if (type.$$typeof === MEMO_TYPE) return componentLabel(type.type, fallback)
      if (type.$$typeof === FORWARD_REF_TYPE) return type.render?.displayName || type.render?.name || fallback
    }
    return fallback
  }

  const renderElement = (node, parentFiber, keyToken, depth, budget) => {
    if (depth > MAX_TREE_DEPTH || budget.nodes >= MAX_RENDER_NODES) return
    if (node === null || node === undefined || typeof node === 'boolean' || typeof node === 'string' || typeof node === 'number') {
      return
    }
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i += 1) {
        renderElement(node[i], parentFiber, `${keyToken}[${i}]`, depth, budget)
      }
      return
    }
    if (!isValidElement(node)) return
    budget.nodes += 1

    const { type, props = {}, key } = node
    const slotKey = key !== null && key !== undefined ? `${keyToken}:k(${String(key)})` : keyToken

    if (type === FRAGMENT_TYPE || typeof type === 'string') {
      renderElement(props.children ?? node.children, parentFiber, `${slotKey}/c`, depth + 1, budget)
      for (const propKey of ELEMENT_PROP_KEYS) {
        if (isValidElement(props[propKey])) {
          renderElement(props[propKey], parentFiber, `${slotKey}/p:${propKey}`, depth + 1, budget)
        }
      }
      return
    }

    if (type && typeof type === 'object' && type.$$typeof === CONTEXT_PROVIDER_TYPE) {
      const ctx = type._context
      let stack = contextStack.get(ctx)
      if (!stack) {
        stack = []
        contextStack.set(ctx, stack)
      }
      stack.push(props.value)
      try {
        renderElement(props.children, parentFiber, `${slotKey}/ctx`, depth + 1, budget)
      } finally {
        stack.pop()
      }
      return
    }

    let resolvedType = type
    if (resolvedType && typeof resolvedType === 'object' && resolvedType.$$typeof === MEMO_TYPE) {
      resolvedType = resolvedType.type
    }

    const isForwardRef = Boolean(resolvedType && typeof resolvedType === 'object' && resolvedType.$$typeof === FORWARD_REF_TYPE)
    const isFuncComp = typeof resolvedType === 'function'
    if (!isFuncComp && !isForwardRef) {
      renderElement(props.children ?? node.children, parentFiber, `${slotKey}/u`, depth + 1, budget)
      return
    }

    let childFiber = parentFiber.children.get(slotKey)
    if (!childFiber || childFiber.type !== resolvedType) {
      if (childFiber) unmountFiber(childFiber)
      childFiber = {
        type: resolvedType,
        name: componentLabel(resolvedType, `${parentFiber.name} > child`),
        root: parentFiber.root,
        hooks: [],
        hookIndex: 0,
        mounted: false,
        unmounted: false,
        instance: null,
        children: new Map(),
      }
      parentFiber.children.set(slotKey, childFiber)
    }
    parentFiber.seenChildren.add(slotKey)

    const prevFiber = currentFiber
    currentFiber = childFiber
    childFiber.hookIndex = 0
    childFiber.seenChildren = new Set()
    let output
    try {
      totalRenders += 1
      if (isForwardRef) {
        output = resolvedType.render(props, props.ref ?? null)
      } else if (resolvedType.prototype?.isReactComponent) {
        if (!childFiber.instance) {
          childFiber.instance = new resolvedType(props)
          childFiber.instance._fiber = childFiber
        } else {
          childFiber.instance.props = props
        }
        output = childFiber.instance.render()
      } else {
        output = resolvedType(props)
      }
      if (childFiber.mounted && childFiber.hookIndex !== childFiber.hooks.length) {
        throw new Error(
          `React Error #310: Rendered fewer hooks than expected in ${childFiber.name}`
          + ` (rendered ${childFiber.hookIndex}, previous render had ${childFiber.hooks.length})`,
        )
      }
      childFiber.mounted = true
    } finally {
      currentFiber = prevFiber
    }

    renderElement(output, childFiber, '0', depth + 1, budget)

    for (const [existingKey, existingChild] of childFiber.children) {
      if (!childFiber.seenChildren.has(existingKey)) {
        unmountFiber(existingChild)
        childFiber.children.delete(existingKey)
      }
    }
  }

  const flushEffects = () => {
    const runQueue = queue => {
      while (queue.length > 0) {
        const batch = queue.splice(0, queue.length)
        for (const item of batch) {
          if (item.fiber.unmounted || item.fiber.root?.unmounted) continue
          if (typeof item.slot.cleanup === 'function') {
            try { item.slot.cleanup() } catch {}
            item.slot.cleanup = null
          }
          const cleanup = item.fn()
          if (typeof cleanup === 'function') item.slot.cleanup = cleanup
        }
      }
    }
    runQueue(pendingLayoutEffects)
    runQueue(pendingEffects)
  }

  const mountRoot = (label, ComponentType, props) => {
    const root = {
      label,
      ComponentType,
      props,
      unmounted: false,
      fiber: null,
    }
    root.fiber = {
      type: Symbol('smoke.root'),
      name: label,
      root,
      hooks: [],
      hookIndex: 0,
      mounted: false,
      unmounted: false,
      children: new Map(),
      seenChildren: new Set(),
    }
    const render = () => {
      if (root.unmounted) return
      dirtyRoots.delete(root)
      root.fiber.seenChildren = new Set()
      const budget = { nodes: 0 }
      renderElement(createElement(ComponentType, root.props), root.fiber, 'root', 0, budget)
      for (const [k, child] of root.fiber.children) {
        if (!root.fiber.seenChildren.has(k)) {
          unmountFiber(child)
          root.fiber.children.delete(k)
        }
      }
    }
    const unmount = () => {
      if (root.unmounted) return
      root.unmounted = true
      dirtyRoots.delete(root)
      unmountFiber(root.fiber)
    }
    root.render = render
    root.unmount = unmount
    return root
  }

  return {
    react,
    jsxRuntime,
    mountRoot,
    flushEffects,
    consumeDirtyRoots: () => {
      const list = [...dirtyRoots]
      dirtyRoots.clear()
      return list
    },
    getTotalRenders: () => totalRenders,
  }
}

function buildSmokeSlotProps(entry, react) {
  const options = entry.options ?? {}
  const slotName = options.name ?? ''
  const slotKey = options.key ?? 'smoke'
  const sessionObj = {
    id: 'smoke-session',
    title: 'Smoke Session',
    cwd: '/tmp',
    blank: false,
    running: false,
    subagent: null,
    removed: false,
  }
  const sessionsState = { ids: ['smoke-session'], byId: { 'smoke-session': sessionObj }, projectionsBySession: {} }
  const themeState = { active: { id: 'dark', colorScheme: 'dark' } }
  const convState = { views: new Map() }
  const chatState = { turns: [], nodes: [] }
  const workspacesState = { workspaces: [], archivedSessionIds: [] }
  const statusMap = new Map()
  const tabInfo = { tab: { id: 'smoke-tab', kind: slotKey, navigation: { params: {} } } }
  const disclosure = { expanded: false, toggle: () => {} }
  const inputState = { phase: 'idle', text: '', draftRev: 0 }
  const contextMenu = { getTriggerProps: () => ({}) }

  const baseProps = {
    sessionId: 'smoke-session',
    messageId: 'smoke-msg',
    t: key => String(key),
    locale: 'en',
    size: 16,
    cwd: '/tmp',
    home: '/tmp',
    openFile: () => {},
    session: sessionObj,
    useSession: sel => (typeof sel === 'function' ? sel(sessionObj) : sessionObj),
    useSessions: sel => (typeof sel === 'function' ? sel(sessionsState) : sessionsState),
    useSessionStatus: sel => (typeof sel === 'function' ? sel(statusMap) : statusMap),
    useProjection: (_name, sel) => (typeof sel === 'function' ? sel(undefined) : undefined),
    useAccess: () => true,
    useTheme: sel => (typeof sel === 'function' ? sel(themeState) : themeState.active),
    useDisclosure: () => disclosure,
    useConversation: sel => (typeof sel === 'function' ? sel(convState) : convState),
    useChat: sel => (typeof sel === 'function' ? sel(chatState) : chatState),
    useWorkspaces: sel => (typeof sel === 'function' ? sel(workspacesState) : workspacesState),
    useInput: sel => (typeof sel === 'function' ? sel(inputState) : inputState),
    useContextMenu: () => contextMenu,
    useTabInfo: () => tabInfo,
    useDocumentPortal: () => null,
    useHoverMarquee: () => ({}),
    dismiss: () => {},
    dismissOverlay: () => {},
    clearSelection: () => {},
    readText: () => '',
    inspect: () => {},
    renderFactorySlot: () => null,
    inputState,
    inputActions: { insertQuote: () => true, insertText: () => true, focus: () => {} },
    onClose: () => {},
    onOpenChange: () => {},
    open: false,
  }

  if (slotName === 'tool.call.toolview') {
    baseProps.phase = 'result'
    baseProps.callId = 'smoke-call'
    baseProps.toolName = slotKey
    baseProps.block = {
      kind: 'toolResult',
      call: { id: 'smoke-call', name: slotKey, argsRaw: '{}' },
      content: [],
      isError: false,
    }
  } else if (slotName === 'conversation.chat.markdown.fence') {
    baseProps.lang = slotKey
    baseProps.code = '{}'
    baseProps.meta = ''
    baseProps.streaming = false
    baseProps.children = null
  } else if (slotName === 'conversation.chat.markdown.inline' || slotName === 'conversation.user.text.node') {
    baseProps.node = { id: 'smoke-node', data: {} }
    baseProps.data = {}
    baseProps.text = ''
    baseProps.children = null
  } else if (slotName === 'conversation.chat.node') {
    baseProps.node = { id: 'smoke-node', kind: slotKey, data: {} }
    baseProps.turn = 1
  } else if (slotName === 'conversation.chat.turnTail') {
    baseProps.turn = 1
    baseProps.turnIndex = 1
    baseProps.nodes = []
  }

  if (typeof options.inject === 'function') {
    const injected = options.inject('smoke-session')
    if (injected && typeof injected === 'object') {
      const { hooks, ...plain } = injected
      Object.assign(baseProps, plain)
      if (hooks && typeof hooks === 'object') {
        for (const [key, source] of Object.entries(hooks)) {
          if (key && typeof source?.subscribe === 'function' && typeof source.getSnapshot === 'function') {
            const propName = `use${key[0].toUpperCase()}${key.slice(1)}`
            baseProps[propName] = function useInjectedObservable(selector) {
              const snap = react.useSyncExternalStore(
                fn => source.subscribe(fn),
                () => source.getSnapshot(),
              )
              return typeof selector === 'function' ? selector(snap) : snap
            }
          }
        }
      }
    }
  }

  return baseProps
}

export async function smokeCheckClientAsyncChunks(pkg, entryPath, lazyChunks = []) {
  if (!Array.isArray(lazyChunks) || lazyChunks.length === 0) {
    return { rootsMounted: 0, asyncChunksLoaded: 0, totalRenders: 0, loadedChunks: [] }
  }

  const accessedPrimitives = new Set()
  const primitivesProxy = createPrimitivesProxy(accessedPrimitives)
  const harness = createHookCheckingReact()
  const { sandbox, getRegistered, resetRegistered, clearTimers } = createSandbox({ fetchOffline: true })

  const loadRecord = filePath => {
    resetRegistered()
    vm.runInNewContext(readFileSync(filePath, 'utf8'), sandbox, { filename: filePath })
    const rec = getRegistered()
    if (!rec || typeof rec.factory !== 'function') {
      throw new Error(`${filePath.slice(ROOT.length)} did not register a __ModuleLoader__ factory`)
    }
    return rec
  }

  const chunkDir = dirname(entryPath)
  const chunkCache = new Map()
  const pendingPromises = new Map()
  const pendingQueue = []
  const loadedChunkNames = new Set()

  const loadChunkNow = fileName => {
    if (chunkCache.has(fileName)) return chunkCache.get(fileName)
    const fullPath = join(chunkDir, fileName)
    const rec = loadRecord(fullPath)
    if (rec.id !== pkg.name) {
      throw new Error(`${fileName}: module id "${rec.id}" does not match "${pkg.name}"`)
    }
    const exports = rec.factory(requireFn)
    chunkCache.set(fileName, exports)
    loadedChunkNames.add(fileName)
    return exports
  }

  const virtualStub = createVirtualStub()
  const dockkitStub = createDockkitStub()
  const requireFn = id => {
    if (id === 'react') return harness.react
    if (id === 'react/jsx-runtime') return harness.jsxRuntime
    if (id === 'react-dom') return { createPortal: el => el }
    if (id === PRIMITIVES_MODULE) return primitivesProxy
    if (id === DOCKKIT_MODULE) return dockkitStub
    if (id === VIRTUAL_MODULE) return virtualStub
    if (id.startsWith('@deepseek-ai/')) return createHostModuleProxy()
    throw new Error(`unexpected require("${id}")`)
  }
  requireFn.async = spec => {
    if (typeof spec !== 'string' || !spec.startsWith('./')) {
      return Promise.reject(new Error(`unexpected async chunk specifier "${spec}"`))
    }
    const fileName = spec.slice(2)
    if (!CLIENT_CHUNK_RE.test(fileName)) {
      return Promise.reject(new Error(`invalid package-local async chunk "${spec}"`))
    }
    if (chunkCache.has(fileName)) return Promise.resolve(chunkCache.get(fileName))
    if (pendingPromises.has(fileName)) return pendingPromises.get(fileName)
    let resolveFn
    let rejectFn
    const promise = new Promise((resolve, reject) => {
      resolveFn = resolve
      rejectFn = reject
    })
    pendingPromises.set(fileName, promise)
    pendingQueue.push({ fileName, resolve: resolveFn, reject: rejectFn })
    return promise
  }

  const smoke = createSmokeContext()
  const roots = []
  const flushMicrotasks = async () => {
    for (let i = 0; i < 6; i += 1) await Promise.resolve()
  }

  try {
    const record = loadRecord(entryPath)
    const plugin = record.factory(requireFn)
    if (!plugin || typeof plugin !== 'object' || typeof plugin.apply !== 'function') {
      throw new Error('factory() did not return a plugin object with apply(ctx)')
    }
    const allowed = normalizeInject(plugin.inject)
    const guarded = guardContext(smoke.rawCtx, allowed)
    plugin.apply(guarded)

    const entries = []
    for (const slot of smoke.registeredSlots) {
      if (slot.isFactory || typeof slot.component !== 'function') continue
      const label = `${slot.options.name ?? 'slot'}${slot.options.key ? `:${slot.options.key}` : (slot.options.id ? `#${slot.options.id}` : '')}`
      entries.push({ label, component: slot.component, options: slot.options })
    }
    for (const tab of smoke.registeredTabs) {
      if (typeof tab?.component !== 'function') continue
      entries.push({
        label: `sidebarRightTab:${tab.kind ?? tab.id ?? 'tab'}`,
        component: tab.component,
        options: { name: 'sidebarRightTab', key: tab.kind ?? tab.id ?? 'tab' },
      })
    }

    for (const entry of entries) {
      const props = buildSmokeSlotProps(entry, harness.react)
      const root = harness.mountRoot(entry.label, entry.component, props)
      roots.push(root)
      try {
        root.render()
      } catch (error) {
        throw new Error(`[async-smoke pre-load ${entry.label}] ${error instanceof Error ? error.message : String(error)}`, { cause: error })
      }
    }

    harness.flushEffects()

    for (let preRound = 0; preRound < 3; preRound += 1) {
      const dirty = harness.consumeDirtyRoots()
      if (dirty.length === 0) break
      for (const root of dirty) {
        try {
          root.render()
        } catch (error) {
          throw new Error(`[async-smoke pre-load rerender ${root.label}] ${error instanceof Error ? error.message : String(error)}`, { cause: error })
        }
      }
      harness.flushEffects()
    }

    for (let round = 0; round < 6; round += 1) {
      if (pendingQueue.length === 0) break
      const batch = pendingQueue.splice(0, pendingQueue.length)
      for (const item of batch) {
        pendingPromises.delete(item.fileName)
        let exports
        try {
          exports = loadChunkNow(item.fileName)
        } catch (error) {
          item.reject(error)
          throw new Error(`[async-smoke chunk ${item.fileName}] ${error instanceof Error ? error.message : String(error)}`, { cause: error })
        }
        item.resolve(exports)
      }
      await flushMicrotasks()

      const dirty = harness.consumeDirtyRoots()
      const targets = dirty.length > 0 ? dirty : roots
      for (const root of targets) {
        try {
          root.render()
        } catch (error) {
          throw new Error(`[async-smoke post-load ${root.label}] ${error instanceof Error ? error.message : String(error)}`, { cause: error })
        }
      }
      harness.flushEffects()
      await flushMicrotasks()

      for (let settle = 0; settle < 3; settle += 1) {
        const moreDirty = harness.consumeDirtyRoots()
        if (moreDirty.length === 0) break
        for (const root of moreDirty) {
          try {
            root.render()
          } catch (error) {
            throw new Error(`[async-smoke settle ${root.label}] ${error instanceof Error ? error.message : String(error)}`, { cause: error })
          }
        }
        harness.flushEffects()
        await flushMicrotasks()
      }
    }

    for (const root of roots) {
      try {
        root.render()
      } catch (error) {
        throw new Error(`[async-smoke stability ${root.label}] ${error instanceof Error ? error.message : String(error)}`, { cause: error })
      }
    }

    return {
      rootsMounted: roots.length,
      asyncChunksLoaded: loadedChunkNames.size,
      totalRenders: harness.getTotalRenders(),
      loadedChunks: [...loadedChunkNames].toSorted(),
    }
  } finally {
    for (const root of roots.toReversed()) {
      try { root.unmount() } catch {}
    }
    smoke.disposeAll()
    clearTimers()
  }
}
