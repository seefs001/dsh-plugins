#!/usr/bin/env node
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import vm from 'node:vm'
import zlib from 'node:zlib'
import { transform } from '../packages/canvas/node_modules/esbuild/lib/main.js'
import { DSH_PRIMITIVES_EXPORTS } from './dsh-primitives-exports.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const PACKAGES = join(ROOT, 'packages')
const CLIENT_SRC_RE = /^client(?:\.[A-Za-z0-9][A-Za-z0-9._-]*)?\.js$/
const PRIMITIVES_MODULE = '@deepseek-ai/dsh-client-ui-primitives'
const PRIMITIVE_META_PROPS = new Set(['__esModule', 'default', 'then', 'prototype', 'toJSON'])
const DEFAULT_CLIENT_MAX_BYTES = 64 * 1024
const CLIENT_SIZE_BUDGETS = {
  'acp-workbench': 360 * 1024,
}
const CUSTOM_CLIENT_BUILDS = new Map([
  ['memorial', join(PACKAGES, 'memorial', 'scripts', 'build-client.mjs')],
  ['message-actions', join(PACKAGES, 'message-actions', 'scripts', 'build-client.mjs')],
  ['task-board', join(PACKAGES, 'task-board', 'scripts', 'build-client.mjs')],
])
const CORDIS_CTX_BUILTINS = new Set([
  'accessor', 'bail', 'baseUrl', 'effect', 'emit', 'events', 'extend', 'fiber', 'get',
  'inject', 'intercept', 'isolate', 'logger', 'mixin', 'on', 'once', 'parallel', 'plugin',
  'provide', 'reflect', 'registry', 'runtime', 'serial', 'set', 'waterfall',
])
const KNOWN_NESTED_SERVICES = {
  uiSession: new Set(['sessionStatus']),
  remote: new Set(['session', 'skills', 'forgePanel', 'sessionStatus', 'userQuestions', 'toolResults']),
}
const RESERVED_PROPS = new Set(['prototype', 'then'])

function parseArgs(argv) {
  const pkgs = []
  let checkOnly = false
  let noBuild = false
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--check-only' || arg === '--check') {
      checkOnly = true
    } else if (arg === '--no-build') {
      noBuild = true
    } else if (arg === '--pkg') {
      const next = argv[++i]
      if (!next) throw new Error('--pkg requires a package name')
      for (const item of next.split(',')) {
        const trimmed = item.trim()
        if (trimmed) pkgs.push(trimmed)
      }
    } else if (arg.startsWith('--pkg=')) {
      for (const item of arg.slice('--pkg='.length).split(',')) {
        const trimmed = item.trim()
        if (trimmed) pkgs.push(trimmed)
      }
    } else if (!arg.startsWith('-')) {
      pkgs.push(arg.trim())
    } else {
      throw new Error(`Unknown option: ${arg}`)
    }
  }
  return { pkgs: [...new Set(pkgs)], checkOnly, noBuild }
}

function discoverChangedClientPackages() {
  const res = spawnSync('git', ['status', '--porcelain', '--untracked-files=all'], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  if (res.status !== 0) {
    throw new Error(`git status failed: ${(res.stderr || res.stdout || '').trim()}`)
  }
  const found = new Set()
  for (const rawLine of res.stdout.split(/\r?\n/)) {
    if (rawLine.length < 4) continue
    let rel = rawLine.slice(3).trim()
    const arrow = rel.indexOf(' -> ')
    if (arrow >= 0) rel = rel.slice(arrow + 4)
    if (rel.startsWith('"') && rel.endsWith('"')) rel = rel.slice(1, -1)
    const match = /^packages\/([^/]+)\/src\/(client(?:\.[A-Za-z0-9][A-Za-z0-9._-]*)?\.js)$/.exec(rel)
    if (match) found.add(match[1])
  }
  return [...found].toSorted()
}

function resolveOutPath(pkgDir, pkg, fileName) {
  const clientExport = pkg.exports?.['./client']
  if (!clientExport) throw new Error(`${pkg.name}: missing exports["./client"]`)
  return join(dirname(join(pkgDir, clientExport)), fileName)
}

function validateBundleHeader(pkgName, fileName, code) {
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

async function buildOrCheckPackage(dir, { checkOnly, noBuild }) {
  const pkgDir = join(PACKAGES, dir)
  const pkg = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'))
  const built = []
  const errors = []

  if (!pkg.dsh?.client) {
    return { pkg, built, errors }
  }

  const customScript = CUSTOM_CLIENT_BUILDS.get(dir)
  if (customScript) {
    if (!noBuild) {
      const args = checkOnly ? [customScript, '--check'] : [customScript]
      const res = spawnSync(process.execPath, args, { cwd: ROOT, encoding: 'utf8' })
      if (res.status !== 0) {
        errors.push(`custom client build failed:\n${(res.stderr || res.stdout || '').trim()}`)
      }
    }
    const clientPath = join(pkgDir, pkg.exports['./client'])
    const outDir = dirname(clientPath)
    for (const fileName of readdirSync(outDir).toSorted()) {
      if (!CLIENT_SRC_RE.test(fileName)) continue
      const fullPath = join(outDir, fileName)
      const buf = readFileSync(fullPath)
      const gz = zlib.gzipSync(buf, { level: 1 }).length
      built.push({ fileName, outPath: fullPath, bytes: buf.length, gzBytes: gz, rebuilt: false })
    }
  } else {
    const srcDir = join(pkgDir, 'src')
    const sources = existsSync(srcDir)
      ? readdirSync(srcDir).toSorted().filter(name => CLIENT_SRC_RE.test(name))
      : []
    for (const fileName of sources) {
      const srcPath = join(srcDir, fileName)
      const srcText = readFileSync(srcPath, 'utf8')
      const outPath = resolveOutPath(pkgDir, pkg, fileName)
      let outText = existsSync(outPath) ? readFileSync(outPath, 'utf8') : null
      let rebuilt = false

      if (!noBuild) {
        const result = await transform(srcText, {
          loader: 'js',
          minify: true,
          target: 'es2022',
          legalComments: 'none',
        })
        const expected = `${result.code.trimEnd()}\n`
        validateBundleHeader(pkg.name, fileName, expected)
        if (checkOnly) {
          if (outText !== expected) {
            errors.push(`${dir}/${fileName} is stale compared to src/${fileName}`)
          }
        } else if (outText !== expected) {
          mkdirSync(dirname(outPath), { recursive: true })
          writeFileSync(outPath, expected, 'utf8')
          outText = expected
          rebuilt = true
        }
      }

      if (!existsSync(outPath)) {
        errors.push(`missing built bundle ${outPath.slice(ROOT.length)}`)
        continue
      }
      const buf = Buffer.from(outText ?? readFileSync(outPath, 'utf8'), 'utf8')
      const gz = zlib.gzipSync(buf, { level: 1 }).length
      built.push({ fileName, outPath, bytes: buf.length, gzBytes: gz, rebuilt })
    }
  }

  const entryPath = join(pkgDir, pkg.exports['./client'])
  if (existsSync(entryPath)) {
    const bytes = statSync(entryPath).size
    const budget = CLIENT_SIZE_BUDGETS[dir] ?? DEFAULT_CLIENT_MAX_BYTES
    if (bytes > budget) {
      errors.push(`${pkg.exports['./client']} is ${(bytes / 1024).toFixed(1)} KiB, exceeding ${(budget / 1024).toFixed(0)} KiB budget`)
    }
  }

  return { pkg, built, errors }
}

function normalizeInject(inject) {
  const out = new Set()
  if (Array.isArray(inject)) {
    for (const item of inject) if (typeof item === 'string') out.add(item)
  } else if (inject && typeof inject === 'object') {
    for (const key of Object.keys(inject)) out.add(key)
  }
  return out
}

function isSpecialProp(prop) {
  return typeof prop === 'symbol'
    || RESERVED_PROPS.has(prop)
    || String(parseInt(prop, 10)) === prop
    || prop.startsWith('_')
}

function guardContext(ctx, allowed) {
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
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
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
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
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
  }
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

  const remoteProxy = new Proxy({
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
        const dispose = fn()
        if (typeof dispose === 'function') effects.push(dispose)
        return () => { if (typeof dispose === 'function') dispose() }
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
      openResource() {},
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
      sessionStatus: { useSessionStatus: () => ({ running: false }) },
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
      const cleanup = fn()
      if (typeof cleanup === 'function') effects.push(cleanup)
      return () => { if (typeof cleanup === 'function') cleanup() }
    },
    on: () => () => {},
    once: () => () => {},
    emit() {},
    inject(deps, cb) {
      if (typeof cb === 'function') {
        const ret = cb(rawCtx)
        if (typeof ret === 'function') effects.push(ret)
      }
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

function smokeTestBundle(pkgDir, pkg, entryPath, lazyChunks) {
  const accessedPrimitives = new Set()
  const primitivesProxy = createPrimitivesProxy(accessedPrimitives)
  const reactStub = createReactStub()
  const { sandbox, getRegistered, resetRegistered } = createSandbox()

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

  const requireFn = id => {
    if (id === 'react') return reactStub
    if (id === 'react-dom') return { createPortal: el => el }
    if (id === PRIMITIVES_MODULE) return primitivesProxy
    if (id.startsWith('@deepseek-ai/')) return createHostModuleProxy()
    throw new Error(`unexpected require("${id}")`)
  }
  requireFn.async = spec => Promise.resolve().then(() => loadChunk(spec))
  requireFn.syncChunk = loadChunk

  const record = loadRecord(entryPath)
  if (record.id !== pkg.name) {
    throw new Error(`module id "${record.id}" does not match package name "${pkg.name}"`)
  }

  const plugin = record.factory(requireFn)
  if (!plugin || typeof plugin !== 'object' || typeof plugin.apply !== 'function') {
    throw new Error('factory() did not return a plugin object with apply(ctx)')
  }

  let stylesheetCount = 0
  if (typeof record.meta === 'function') {
    const meta = record.meta()
    for (const [sheetKey, sheet] of Object.entries(meta?.stylesheets ?? {})) {
      if (typeof sheet?.text !== 'function') {
        throw new Error(`meta().stylesheets["${sheetKey}"].text must be a function`)
      }
      const cssText = sheet.text()
      if (typeof cssText !== 'string' || cssText.trim().length === 0) {
        throw new Error(`meta().stylesheets["${sheetKey}"].text() returned empty CSS`)
      }
      stylesheetCount += 1
    }
  }

  const smoke = createSmokeContext()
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
    if (typeof chunkRec.meta === 'function') {
      const meta = chunkRec.meta()
      for (const [sheetKey, sheet] of Object.entries(meta?.stylesheets ?? {})) {
        if (typeof sheet?.text !== 'function') throw new Error(`${chunk.fileName}: stylesheet "${sheetKey}" missing text()`)
        const cssText = sheet.text()
        if (typeof cssText !== 'string' || cssText.trim().length === 0) {
          throw new Error(`${chunk.fileName}: stylesheet "${sheetKey}" returned empty CSS`)
        }
        stylesheetCount += 1
      }
    }
    chunksLoaded += 1
  }

  smoke.disposeAll()

  return {
    slots: smoke.registeredSlots.length,
    labels: labelChecks,
    commands: smoke.registeredCommands.length,
    stylesheets: stylesheetCount,
    primitives: accessedPrimitives.size,
    chunksLoaded,
  }
}

function runOxlint(dirs) {
  const localBin = join(ROOT, 'node_modules', '.bin', 'oxlint')
  const bin = existsSync(localBin) ? localBin : 'npx'
  const baseArgs = existsSync(localBin) ? [] : ['oxlint']
  const targets = dirs.map(dir => join('packages', dir))
  const res = spawnSync(bin, [...baseArgs, '--deny-warnings', ...targets], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  return {
    ok: res.status === 0,
    output: `${res.stdout ?? ''}${res.stderr ?? ''}`.trim(),
  }
}

function runValidate(targetDirs) {
  const res = spawnSync(process.execPath, [join(ROOT, 'scripts', 'validate.mjs')], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  const output = `${res.stdout ?? ''}${res.stderr ?? ''}`.trim()
  if (res.status === 0) return { ok: true, targetFailed: false, output }
  const targetPrefixes = targetDirs.map(dir => `packages/${dir}`)
  const errorLines = output.split(/\r?\n/).filter(line => line.startsWith('✖ '))
  const targetErrors = errorLines.filter(line => targetPrefixes.some(prefix => line.includes(prefix)))
  return {
    ok: targetErrors.length === 0,
    targetFailed: targetErrors.length > 0,
    unrelatedCount: errorLines.length - targetErrors.length,
    output,
  }
}

function runPackageTests(dir) {
  const testDir = join(PACKAGES, dir, 'test')
  if (!existsSync(testDir)) return { skipped: true, ok: true, files: 0, output: '' }
  const files = readdirSync(testDir)
    .toSorted()
    .filter(name => name.endsWith('.test.js'))
    .map(name => join(testDir, name))
  if (files.length === 0) return { skipped: true, ok: true, files: 0, output: '' }
  const res = spawnSync(process.execPath, ['--test', ...files], {
    cwd: ROOT,
    encoding: 'utf8',
  })
  return {
    skipped: false,
    ok: res.status === 0,
    files: files.length,
    output: `${res.stdout ?? ''}${res.stderr ?? ''}`.trim(),
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2))
  const targets = opts.pkgs.length > 0 ? opts.pkgs : discoverChangedClientPackages()
  if (targets.length === 0) {
    console.log('No modified packages/*/src/client*.js found. Pass --pkg <name> to verify a specific package.')
    return
  }

  for (const dir of targets) {
    if (!existsSync(join(PACKAGES, dir, 'package.json'))) {
      throw new Error(`Unknown package "${dir}" (expected packages/${dir}/package.json)`)
    }
  }

  let failed = false
  console.log(`Verifying ${targets.length} package(s): ${targets.join(', ')}\n`)

  for (const dir of targets) {
    const pkgDir = join(PACKAGES, dir)
    console.log(`[${dir}]`)
    const { pkg, built, errors } = await buildOrCheckPackage(dir, opts)
    for (const item of built) {
      const budget = item.fileName === 'client.js'
        ? ` / ${((CLIENT_SIZE_BUDGETS[dir] ?? DEFAULT_CLIENT_MAX_BYTES) / 1024).toFixed(0)} KiB`
        : ''
      const tag = item.rebuilt ? 'rebuilt' : 'fresh'
      console.log(
        `  bundle  ${item.fileName.padEnd(22)} ${(item.bytes / 1024).toFixed(1).padStart(6)} KiB${budget}`
        + ` (gz1 ${(item.gzBytes / 1024).toFixed(1)} KiB) [${tag}]`,
      )
    }
    if (errors.length > 0) {
      failed = true
      for (const err of errors) console.error(`  ✖ build: ${err}`)
    }

    if (pkg.dsh?.client && errors.length === 0) {
      const entryPath = join(pkgDir, pkg.exports['./client'])
      const lazyChunks = built.filter(item => item.fileName !== 'client.js')
      try {
        const stats = smokeTestBundle(pkgDir, pkg, entryPath, lazyChunks)
        console.log(
          `  smoke   ✔ apply(ctx) ok | slots=${stats.slots}, labels=${stats.labels}, commands=${stats.commands},`
          + ` stylesheets=${stats.stylesheets}, primitives=${stats.primitives}, chunks=${stats.chunksLoaded}`,
        )
      } catch (error) {
        failed = true
        console.error(`  ✖ smoke: ${error instanceof Error ? error.message : String(error)}`)
      }
    }

    const testRes = runPackageTests(dir)
    if (testRes.skipped) {
      console.log('  test    - no test/*.test.js files')
    } else if (testRes.ok) {
      console.log(`  test    ✔ ${testRes.files} test file(s) passed`)
    } else {
      failed = true
      console.error(`  ✖ test failed:\n${testRes.output}`)
    }
  }

  console.log('\n[oxlint]')
  const lintRes = runOxlint(targets)
  if (lintRes.ok) {
    console.log(`  ✔ oxlint --deny-warnings passed for ${targets.join(', ')}`)
  } else {
    failed = true
    console.error(`  ✖ oxlint failed:\n${lintRes.output}`)
  }

  console.log('\n[validate]')
  const valRes = runValidate(targets)
  if (valRes.ok && !valRes.unrelatedCount) {
    console.log(`  ${valRes.output}`)
  } else if (valRes.ok) {
    console.log(`  ⚠ validate.mjs passed for target package(s), with ${valRes.unrelatedCount} unrelated repo issue(s)`)
  } else {
    failed = true
    console.error(`  ✖ validate.mjs failed:\n${valRes.output}`)
  }

  console.log('\nNote: Node smoke checks verify bundle syntax, primitive exports, inject guards, apply(ctx), and slot metadata.')
  console.log('Browser visual rendering and live DOM interaction still require user-approved plugin reload and browser inspection.')

  if (failed) process.exit(1)
}

main().catch(error => {
  console.error(`✖ ${error instanceof Error ? error.message : String(error)}`)
  process.exit(1)
})
