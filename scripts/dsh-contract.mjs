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
  'github-panel': 68 * 1024,
  'tool-lens': 72 * 1024,
}
export const CUSTOM_CLIENT_BUILDS = new Map([
  ['event-router', join(PACKAGES, 'event-router', 'scripts', 'build-client.mjs')],
  ['herdr', join(PACKAGES, 'herdr', 'scripts', 'build-client.mjs')],
  ['memorial', join(PACKAGES, 'memorial', 'scripts', 'build-client.mjs')],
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

export function normalizeInject(inject) {
  const out = new Set()
  if (Array.isArray(inject)) {
    for (const item of inject) if (typeof item === 'string') out.add(item)
  } else if (inject && typeof inject === 'object') {
    for (const key of Object.keys(inject)) out.add(key)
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
          if (typeof subProp === 'string' && nestedKnown.has(subProp) && !allowed.has(`${prop}.${subProp}`)) {
            throw new Error(`cannot get property "${prop}.${subProp}" without inject`)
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

function createSandbox() {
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

  let registered = null
  const window = {
    __ModuleLoader__: {
      load(record) { registered = record },
    },
    document,
    location: { href: 'http://127.0.0.1:3080/', origin: 'http://127.0.0.1:3080', pathname: '/', search: '', hash: '' },
    innerWidth: 1280,
    innerHeight: 800,
    localStorage: memStore(),
    sessionStorage: memStore(),
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    getSelection: () => null,
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() { return true },
    requestAnimationFrame: () => 0,
    cancelAnimationFrame() {},
    setTimeout: trackedSetTimeout,
    clearTimeout: trackedClearTimeout,
    setInterval: trackedSetInterval,
    clearInterval: trackedClearInterval,
  }

  const sandbox = {
    window,
    self: window,
    globalThis: window,
    document,
    console,
    navigator: { userAgent: 'dsh-smoke', platform: 'MacIntel', language: 'en-US', clipboard: { writeText: async () => {} } },
    localStorage: window.localStorage,
    sessionStorage: window.sessionStorage,
    HTMLElement: StubElement,
    Element: StubElement,
    Node: StubElement,
    MutationObserver: StubObserver,
    ResizeObserver: StubObserver,
    IntersectionObserver: StubObserver,
    BroadcastChannel: StubBroadcastChannel,
    fetch: async () => ({ ok: true, status: 200, json: async () => ({ ok: true }), text: async () => '' }),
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
        registeredSlots.push({ options: options ?? {}, component })
        return () => {}
      },
      registerFactory(options, factory) {
        registeredSlots.push({ options: options ?? {}, component: factory })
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
      getSnapshot: () => ({ locale: 'en', revision: 1 }),
      getLocale: () => ({ locale: 'en', revision: 1 }),
      subscribe: () => () => {},
    },
    theme: {
      getTheme: () => ({ active: { id: 'dark', colorScheme: 'dark' } }),
      subscribe: () => () => {},
      overrideTokens: () => () => {},
    },
    layout: {
      selectPanel() {},
      toggleSidebar() {},
      openRightbar() {},
      closeRightbar() {},
      activePanel: snapshotOf(null),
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
    },
    uiWorkspace: {
      openSession() {},
      openWorkspace: async () => {},
      startSession() {},
      archiveSession: async () => {},
      activeSessionId: snapshotOf(null),
    },
    workspaces: {
      list: snapshotOf([]),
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
    shortcuts: {
      register: () => () => {},
    },
    timer: {
      timeout: () => () => {},
      interval: () => () => {},
      debounce: fn => Object.assign(fn, { dispose() {} }),
      throttle: fn => Object.assign(fn, { dispose() {} }),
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
