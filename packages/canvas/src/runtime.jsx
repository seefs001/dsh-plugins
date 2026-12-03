import React from 'react'
import { createRoot } from 'react-dom/client'
import {
  ActionContext,
  DataContext,
  StateContext,
  ThemeContext,
  useCanvasAction,
  useCanvasFile,
  useCanvasGlob,
  useCanvasState,
  useHostData,
  useHostTheme,
} from './context.js'
import { BarChart, LineChart, PieChart, UsageBar } from './charts.jsx'
import {
  CodeBlock,
  Drawer,
  EmptyState,
  Kanban,
  KeyValue,
  Markdown,
  Modal,
  ProgressBar,
  SearchInput,
  SplitPane,
  Timeline,
} from './artifacts.jsx'
import {
  Button,
  Callout,
  Card,
  CardBody,
  CardHeader,
  Checkbox,
  Code,
  CollapsibleSection,
  DAGView,
  DiffStats,
  DiffView,
  Divider,
  Grid,
  H1,
  H2,
  H3,
  IconButton,
  Link,
  Pill,
  Row,
  Select,
  Spacer,
  Stack,
  Stat,
  Swatch,
  Table,
  Tabs,
  Text,
  TextArea,
  TextInput,
  TodoList,
  TodoListCard,
  Toggle,
  mergeStyle,
} from './components.jsx'
import { computeDAGLayout } from './dag.js'
import { Icon, ICON_NAMES, LUCIDE_ICONS } from './icons.jsx'
import {
  canvasPaletteDark,
  canvasPaletteLight,
  canvasTokens,
  canvasTokensLight,
  categoryPaletteDark,
  categoryPaletteLight,
  colorPalette,
  resolveTheme,
  usageColorSequence,
} from './tokens.js'

const SDK = {
  Fragment: React.Fragment,
  useState: React.useState,
  useEffect: React.useEffect,
  useMemo: React.useMemo,
  useCallback: React.useCallback,
  useRef: React.useRef,
  useReducer: React.useReducer,
  useHostTheme,
  useCanvasState,
  useCanvasAction,
  useCanvasFile,
  useCanvasGlob,
  useHostData,
  colorPalette,
  categoryPaletteDark,
  categoryPaletteLight,
  usageColorSequence,
  canvasPaletteDark,
  canvasPaletteLight,
  canvasTokens,
  canvasTokensLight,
  resolveTheme,
  computeDAGLayout,
  BarChart,
  LineChart,
  PieChart,
  UsageBar,
  Stack,
  Row,
  Grid,
  Spacer,
  Divider,
  H1,
  H2,
  H3,
  Text,
  Code,
  Link,
  Card,
  CardHeader,
  CardBody,
  Callout,
  CollapsibleSection,
  Pill,
  Stat,
  Swatch,
  Button,
  IconButton,
  TextInput,
  TextArea,
  Select,
  Checkbox,
  Toggle,
  Tabs,
  Table,
  DiffView,
  DiffStats,
  TodoList,
  TodoListCard,
  DAGView,
  Markdown,
  CodeBlock,
  Modal,
  Drawer,
  SplitPane,
  EmptyState,
  ProgressBar,
  SearchInput,
  KeyValue,
  Timeline,
  Kanban,
  Icon,
  ICON_NAMES,
  mergeStyle,
}

const REACT_MODULE = {
  ...React,
  default: React,
}

const LUCIDE_MODULE = {
  ...LUCIDE_ICONS,
  Icon,
}

class CanvasErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error) {
    this.props.onError?.(error)
  }

  render() {
    if (this.state.error) {
      const theme = this.props.theme
      const message = String(this.state.error?.message ?? this.state.error)
      return (
        <div style={{ padding: 16, borderRadius: theme.radius.md, background: theme.categories.red.bg, border: `1px solid ${theme.categories.red.border}` }}>
          <pre style={{ margin: 0, fontSize: 12, fontFamily: theme.typography.mono, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', color: theme.text.secondary }}>
            {message}
          </pre>
        </div>
      )
    }
    return this.props.children
  }
}

function applyThemeVars(theme) {
  const root = document.documentElement.style
  root.colorScheme = theme.kind
  root.setProperty('--cv-bg', theme.bg.editor)
  root.setProperty('--cv-surface', theme.bg.chrome)
  root.setProperty('--cv-elevated', theme.bg.elevated)
  root.setProperty('--cv-border', theme.stroke.secondary)
  root.setProperty('--cv-border-strong', theme.stroke.primary)
  root.setProperty('--cv-text', theme.text.primary)
  root.setProperty('--cv-text-secondary', theme.text.secondary)
  root.setProperty('--cv-text-tertiary', theme.text.tertiary)
  root.setProperty('--cv-accent', theme.accent.primary)
  root.setProperty('--cv-success', theme.status.success)
  root.setProperty('--cv-warning', theme.status.warn)
  root.setProperty('--cv-error', theme.status.error)
  document.body.style.background = theme.bg.editor
  document.body.style.color = theme.text.primary
  document.body.style.fontFamily = theme.typography.sans
}

function PreviewRevision({ revision, store }) {
  React.useLayoutEffect(() => { store.commitPreview(revision) }, [revision, store])
  return <revision.Component />
}

function CanvasShell({ store }) {
  const snapshot = React.useSyncExternalStore(store.subscribe, store.getSnapshot)
  const theme = snapshot.theme
  const stateContext = React.useMemo(() => ({
    values: snapshot.state,
    setKey: store.setStateKey,
  }), [snapshot.state, store.setStateKey])

  const dataContext = React.useMemo(() => ({
    files: snapshot.data.files,
    globs: snapshot.data.globs,
    host: snapshot.data.host,
    subscribeFile: store.subscribeFile,
    subscribeGlob: store.subscribeGlob,
    subscribeHost: store.subscribeHost,
    refresh: store.refreshData,
  }), [snapshot.data, store])

  React.useEffect(() => {
    applyThemeVars(theme)
  }, [theme])

  if (snapshot.loadError) {
    return (
      <div style={{ padding: 20 }}>
        <div style={{ padding: 14, borderRadius: theme.radius.md, background: theme.categories.red.bg, border: `1px solid ${theme.categories.red.border}` }}>
          <pre style={{ margin: 0, fontSize: 12, fontFamily: theme.typography.mono, whiteSpace: 'pre-wrap', color: theme.text.secondary }}>
            {snapshot.loadError}
          </pre>
        </div>
      </div>
    )
  }

  const revisions = [snapshot.active, snapshot.candidate].filter(Boolean)
  if (!revisions.length) return null

  return (
    <ThemeContext.Provider value={theme}>
      <StateContext.Provider value={stateContext}>
        <DataContext.Provider value={dataContext}>
          <ActionContext.Provider value={store.dispatchAction}>
            <div style={{ padding: '18px 20px 32px', minHeight: '100vh', boxSizing: 'border-box', background: theme.bg.editor, color: theme.text.primary }}>
              {revisions.map(revision => (
                <CanvasErrorBoundary key={revision.key} theme={theme} onError={error => store.failPreview(revision, error)}>
                  <PreviewRevision revision={revision} store={store} />
                </CanvasErrorBoundary>
              ))}
            </div>
          </ActionContext.Provider>
        </DataContext.Provider>
      </StateContext.Provider>
    </ThemeContext.Provider>
  )
}

function createBridgeStore(port) {
  let snap = {
    theme: resolveTheme(null),
    state: {},
    data: { files: {}, globs: {}, host: {} },
    active: null,
    candidate: null,
    loadError: '',
  }
  const listeners = new Set()
  const notify = () => { for (const fn of listeners) fn() }
  const update = patch => { snap = { ...snap, ...patch }; notify() }

  const fileSubs = new Map()
  const globSubs = new Map()
  const hostSubs = new Map()
  let syncTimer = null
  let stateTimer = null
  let nextBatch = 0
  let confirmed = {}
  let confirmedVersion = 0
  const pending = new Map()
  const batches = new Map()

  const flushState = () => {
    clearTimeout(stateTimer)
    stateTimer = null
    if (!pending.size) return
    const changes = Object.fromEntries(pending)
    pending.clear()
    const id = ++nextBatch
    batches.set(id, { changes, version: Infinity })
    port.postMessage({ type: 'state/set', id, changes })
  }
  const reconcile = () => {
    let state = { ...confirmed }
    for (const [id, batch] of batches) {
      if (batch.version <= confirmedVersion) batches.delete(id)
      else state = { ...state, ...batch.changes }
    }
    update({ state: { ...state, ...Object.fromEntries(pending) } })
  }
  window.addEventListener('pagehide', () => {
    clearTimeout(syncTimer)
    flushState()
    port.postMessage({ type: 'state/closed' })
  }, { once: true })

  const scheduleSyncSubs = () => {
    if (syncTimer !== null) return
    syncTimer = setTimeout(() => {
      syncTimer = null
      port.postMessage({
        type: 'data/subscribe',
        subscriptions: {
          files: Object.fromEntries([...fileSubs.entries()].map(([k, v]) => [k, v.spec])),
          globs: Object.fromEntries([...globSubs.entries()].map(([k, v]) => [k, v.spec])),
          host: Object.fromEntries([...hostSubs.entries()].map(([k, v]) => [k, v.spec])),
        },
      })
    }, 0)
  }

  const addSub = (map, key, spec) => {
    const existing = map.get(key)
    if (existing) {
      existing.count++
    } else {
      map.set(key, { count: 1, spec })
      scheduleSyncSubs()
    }
    return () => {
      const entry = map.get(key)
      if (!entry) return
      entry.count--
      if (entry.count <= 0) {
        map.delete(key)
        scheduleSyncSubs()
      }
    }
  }

  const store = {
    subscribe(fn) {
      listeners.add(fn)
      return () => listeners.delete(fn)
    },
    getSnapshot() {
      return snap
    },
    setTheme(raw) {
      update({ theme: resolveTheme(raw) })
    },
    replaceState(nextState, version = 0) {
      if (version < confirmedVersion) return
      confirmed = nextState ?? {}
      confirmedVersion = version
      reconcile()
    },
    patchState(changes, removed, version) {
      if (version < confirmedVersion) return
      const state = { ...confirmed, ...changes }
      for (const key of removed) delete state[key]
      store.replaceState(state, version)
    },
    acknowledgeState(id, version) {
      const batch = batches.get(id)
      if (!batch) return
      batch.version = version
      if (version <= confirmedVersion) reconcile()
    },
    replaceData(nextData) {
      if (!nextData || typeof nextData !== 'object') return
      update({
        data: {
          files: nextData.files && typeof nextData.files === 'object' ? nextData.files : snap.data.files,
          globs: nextData.globs && typeof nextData.globs === 'object' ? nextData.globs : snap.data.globs,
          host: nextData.host && typeof nextData.host === 'object' ? nextData.host : snap.data.host,
        },
      })
    },
    subscribeFile(key, spec) {
      return addSub(fileSubs, key, spec)
    },
    subscribeGlob(key, spec) {
      return addSub(globSubs, key, spec)
    },
    subscribeHost(key, spec) {
      return addSub(hostSubs, key, spec)
    },
    refreshData() {
      port.postMessage({ type: 'data/refresh' })
    },
    setStateKey(key, action, defaultValue) {
      const current = Object.hasOwn(snap.state, key) ? snap.state[key] : defaultValue
      const value = typeof action === 'function' ? action(current) : action
      if (Object.hasOwn(snap.state, key) && Object.is(current, value)) return
      update({ state: { ...snap.state, [key]: value } })
      if (port.localOnly) return
      pending.set(key, value)
      clearTimeout(stateTimer)
      stateTimer = setTimeout(flushState, 300)
    },
    dispatchAction(action) {
      if (!action || typeof action !== 'object' || typeof action.type !== 'string') return
      port.postMessage({ type: 'action', action })
    },
    reportError(error) {
      port.postMessage({
        type: 'runtime/error',
        message: String(error?.message ?? error),
        stack: typeof error?.stack === 'string' ? error.stack.slice(0, 2000) : '',
      })
    },
    commitPreview(revision) {
      if (snap.candidate !== revision) return
      update({ active: revision, candidate: null })
      port.postMessage({ type: 'runtime/ready' })
    },
    failPreview(revision, error) {
      if (snap.candidate === revision) {
        update({ candidate: null, loadError: snap.active ? '' : String(error?.message ?? error) })
      }
      store.reportError(error)
    },
    mountFactory(factory, revisionKey) {
      if (snap.active && snap.active.key === revisionKey) {
        update({ candidate: null, loadError: '' })
        port.postMessage({ type: 'runtime/ready' })
        return
      }
      const moduleObj = { exports: {} }
      const canvasRequire = id => {
        if (id === 'dsh/canvas') return SDK
        if (id === 'react') return REACT_MODULE
        if (id === 'lucide-react') return LUCIDE_MODULE
        throw new Error(`Disallowed module import "${id}".`)
      }
      try {
        factory(canvasRequire, moduleObj, moduleObj.exports, React)
        const exported = moduleObj.exports?.default ?? moduleObj.exports
        if (typeof exported !== 'function') {
          throw new Error('Canvas default export must be a React component function.')
        }
        update({ candidate: { Component: exported, key: revisionKey }, loadError: '' })
      } catch (err) {
        update({ candidate: null, loadError: snap.active ? '' : String(err?.message ?? err) })
        store.reportError(err)
      }
    },
  }

  return store
}

let activeRoot = null
let activeStore = null

window.__DSH_CANVAS_RUNTIME__ = {
  init(port, initialTheme, initialState, initialData, stateVersion) {
    activeStore = createBridgeStore(port)
    activeStore.setTheme(initialTheme)
    activeStore.replaceState(initialState, stateVersion)
    if (initialData) activeStore.replaceData(initialData)
    let container = document.getElementById('dsh-canvas-root')
    if (!container) {
      container = document.createElement('div')
      container.id = 'dsh-canvas-root'
      document.body.append(container)
    }
    if (!activeRoot) activeRoot = createRoot(container)
    activeRoot.render(<CanvasShell store={activeStore} />)
  },
  setTheme(raw) {
    activeStore?.setTheme(raw)
  },
  patchState(changes, removed, version) {
    activeStore?.patchState(changes, removed, version)
  },
  acknowledgeState(id, version) {
    activeStore?.acknowledgeState(id, version)
  },
  replaceData(nextData) {
    activeStore?.replaceData(nextData)
  },
  mountCanvas(factory, revisionKey) {
    activeStore?.mountFactory(factory, revisionKey)
  },
  reportError(message) {
    activeStore?.reportError(new Error(message))
  },
}
