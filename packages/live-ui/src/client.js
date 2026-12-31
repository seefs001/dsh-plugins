window.__ModuleLoader__.load({
  id: 'dsh-live-ui',
  factory(require) {
    const React = require('react')
    let primitives = null
    try { primitives = require('@deepseek-ai/dsh-client-ui-primitives') } catch {}
    const h = React.createElement

    const SLOT_NAME = 'conversation.chat.markdown.fence'
    const LOCALE_NS = 'liveUi'
    const THROTTLE_MS = 60
    const FRAMELESS_META_RE = /(?:^|[\s,;])(?:frameless|bare|minimal|no-?shell|chrome\s*[:=]\s*false|shell\s*[:=]\s*false)(?:$|[\s,;])/i
    const NO_SELECT = { 'data-text-interaction-exclude': '' }

    const EN_STRINGS = {
      title: 'Live UI',
      streaming: 'Streaming…',
      preview: 'Preview',
      code: 'Code',
      reset: 'Reset',
      copyCode: 'Copy source',
      copied: 'Copied',
      copyFailed: 'Copy failed',
      draftFilled: 'Draft filled, review and press Enter to send',
      openFileFallback: 'File path copied',
      stateResetNotice: 'Interactive state was reset, please try again',
      renderError: 'Unable to render Live UI',
      showCode: 'View source',
      prev: 'Previous',
      next: 'Next',
      stepOf: 'Step {current} of {total}',
      doneOf: '{done} / {total} done',
      searchPlaceholder: 'Filter rows…',
      noRows: 'No matching rows',
      removed: 'Removed',
      added: 'Added',
      before: 'Before',
      after: 'After',
      diffTruncated: 'Showing first 250 changed lines ({count} omitted)',
    }

    const ZH_STRINGS = {
      title: '实时交互界面',
      streaming: '流式构建中…',
      preview: '预览',
      code: '源码',
      reset: '重置',
      copyCode: '复制源码',
      copied: '已复制',
      copyFailed: '复制失败',
      draftFilled: '已填入输入框草稿，确认后按回车发送',
      openFileFallback: '已复制文件路径',
      stateResetNotice: '交互状态已重置，请重新操作',
      renderError: '无法渲染交互界面',
      showCode: '查看源码',
      prev: '上一步',
      next: '下一步',
      stepOf: '第 {current} / {total} 步',
      doneOf: '已完成 {done} / {total}',
      searchPlaceholder: '筛选行…',
      noRows: '无匹配行',
      removed: '已删除',
      added: '已新增',
      before: '修改前',
      after: '修改后',
      diffTruncated: '仅显示前 250 行变更（其余 {count} 行已省略）',
    }

    let nextInstanceSeq = 0

    function createClientScopeId() {
      if (typeof globalThis !== 'undefined' && typeof globalThis.crypto?.randomUUID === 'function') {
        return globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 24)
      }
      if (typeof globalThis !== 'undefined' && typeof globalThis.crypto?.getRandomValues === 'function') {
        const bytes = new Uint8Array(12)
        globalThis.crypto.getRandomValues(bytes)
        return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('')
      }
      return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
    }

    function safeCopy(text) {
      if (primitives?.writeClipboard) return primitives.writeClipboard(text)
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        return navigator.clipboard.writeText(text).then(() => true, () => false)
      }
      return Promise.resolve(false)
    }

    function encodeSeg(s) {
      return encodeURIComponent(s).replace(/%3A/gi, ':')
    }

    function extractMetaTitle(meta) {
      if (typeof meta !== 'string') return ''
      const m = /(?:^|[\s,;])title\s*[:=]\s*(?:"([^"]+)"|'([^']+)'|([^\s,;]+))/i.exec(meta)
      return (m?.[1] || m?.[2] || m?.[3] || '').trim()
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(LOCALE_NS, { en: EN_STRINGS, zh: ZH_STRINGS }), 'live-ui: locale')

        const sidebarRightRef = { current: null }
        ctx.inject?.(['sidebarRight'], scope => {
          sidebarRightRef.current = scope.sidebarRight
          scope.effect(() => () => {
            if (sidebarRightRef.current === scope.sidebarRight) sidebarRightRef.current = null
          }, 'live-ui: sidebarRight')
        })

        let bundle = null
        let bundlePromise = null
        let sharedPool = null
        let disposed = false
        const clientScopeId = createClientScopeId()
        const waiters = new Set()

        function readSyncChunks() {
          if (typeof require.syncChunk !== 'function') return null
          const compiler = require.syncChunk('./client.compiler.js')
          const sandbox = require.syncChunk('./client.sandbox.js')
          const renderer = require.syncChunk('./client.renderer.js')
          if (compiler && sandbox && renderer) return { compiler, sandbox, renderer }
          return null
        }

        function ensureBundle() {
          if (bundle) return Promise.resolve(bundle)
          const synced = readSyncChunks()
          if (synced) {
            bundle = synced
            return Promise.resolve(bundle)
          }
          if (!bundlePromise && typeof require.async === 'function') {
            bundlePromise = Promise.all([
              require.async('./client.compiler.js'),
              require.async('./client.sandbox.js'),
              require.async('./client.renderer.js'),
            ]).then(([compiler, sandbox, renderer]) => {
              if (!disposed && compiler && sandbox && renderer) {
                bundle = { compiler, sandbox, renderer }
                const pending = [...waiters]
                waiters.clear()
                for (const fn of pending) {
                  try { fn() } catch {}
                }
                return bundle
              }
              bundlePromise = null
              waiters.clear()
              return null
            }).catch(() => {
              bundlePromise = null
              waiters.clear()
              return null
            })
          }
          return bundlePromise || Promise.resolve(null)
        }

        function getSharedPool(sandboxMod) {
          if (disposed || !sandboxMod?.createSandboxPool) return null
          if (!sharedPool) sharedPool = sandboxMod.createSandboxPool({ clientId: clientScopeId })
          return sharedPool
        }

        ctx.effect(() => () => {
          disposed = true
          waiters.clear()
          if (sharedPool) {
            sharedPool.destroy()
            sharedPool = null
          }
        }, 'live-ui: dispose sandbox pool')

        function openSessionFile(sessionId, cwd, target, opts) {
          const sr = sidebarRightRef.current
          if (!sr || typeof sr.openResource !== 'function' || typeof target !== 'string') return false
          const clean = target.trim()
          if (!clean) return false
          const isAbs = clean.startsWith('/') || /^[a-zA-Z]:[\\/]/.test(clean) || /^dshfs:\/\/(?:fs|ro|run)(?:\/|$)/u.test(clean) || clean.startsWith('~/')
          let rel = clean
          while (rel.startsWith('./')) rel = rel.slice(2)
          const resolved = isAbs
            ? clean
            : (cwd ? `${String(cwd).replace(/[\\/]+$/, '')}/${rel}` : '')
          if (!resolved || !sessionId) return false
          const pathParts = resolved.replace(/\\/g, '/').split('/').map(encodeSeg)
          const addr = ['dsh-resource:', '', 'file', 'session', encodeSeg(sessionId), ...pathParts].join('/')
          const openOpts = {}
          const line = Number.isInteger(opts?.line) ? opts.line : undefined
          const column = Number.isInteger(opts?.column) ? opts.column : undefined
          if (line != null) {
            openOpts.params = column != null ? { line, column } : { line }
          }
          sr.openResource(addr, Object.keys(openOpts).length ? openOpts : undefined)
          return true
        }

        function useLiveUiBundle() {
          const [, bump] = React.useState(0)
          React.useEffect(() => {
            if (bundle) return undefined
            const onReady = () => bump(n => n + 1)
            waiters.add(onReady)
            void ensureBundle()
            return () => { waiters.delete(onReady) }
          }, [])
          if (!bundle) {
            const synced = readSyncChunks()
            if (synced) bundle = synced
          }
          return bundle
        }

        function LiveUiCodeStage({ renderFactorySlot, code, fallback }) {
          const [failed, setFailed] = React.useState(false)
          const onLoadFailure = React.useCallback(() => setFailed(true), [])
          if (failed || typeof renderFactorySlot !== 'function' || typeof code !== 'string') {
            return h('div', { className: 'dsh-lui-code-stage' }, fallback)
          }
          return h('div', { className: 'dsh-lui-code-stage' },
            renderFactorySlot('code.viewer', {
              code,
              path: 'live-ui.jsx',
              wrap: true,
              partial: false,
              onLoadFailure,
            }, { fallback }))
        }

        function LiveUiFence({ code, meta, streaming, children, sessionId, useSessions, inputActions, renderFactorySlot, t }) {
          const tr = React.useCallback((key, params) => {
            if (typeof t === 'function') {
              const out = t(key, params)
              if (out && out !== key) return out
            }
            const raw = EN_STRINGS[key] || key
            if (!params) return raw
            return raw.replace(/\{\{(\w+)\}\}|\{(\w+)\}/g, (_, a, b) => {
              const k = a || b
              return params[k] != null ? String(params[k]) : ''
            })
          }, [t])

          const useReadSessions = typeof useSessions === 'function' ? useSessions : () => ''
          const cwd = useReadSessions(s => s.byId?.[sessionId]?.cwd ?? '') ?? ''
          const loaded = useLiveUiBundle()
          const frameless = typeof meta === 'string' && FRAMELESS_META_RE.test(meta)
          const metaTitle = React.useMemo(() => extractMetaTitle(meta), [meta])

          const instanceIdRef = React.useRef('')
          if (!instanceIdRef.current) instanceIdRef.current = `lui_${clientScopeId}_${++nextInstanceSeq}`
          const seqRef = React.useRef(0)
          const appliedSeqRef = React.useRef(0)
          const lastTreeRef = React.useRef(null)
          const streamingRef = React.useRef(Boolean(streaming))
          streamingRef.current = Boolean(streaming)
          const throttleTimerRef = React.useRef(null)
          const lastRunAtRef = React.useRef(0)
          const pendingCodeRef = React.useRef(null)
          const copyTimerRef = React.useRef(null)
          const toastIdRef = React.useRef(0)

          const [viewMode, setViewMode] = React.useState('preview')
          const [dirty, setDirty] = React.useState(false)
          const [copiedCode, setCopiedCode] = React.useState(false)
          const [toast, setToast] = React.useState(null)
          const [status, setStatus] = React.useState(() => ({
            phase: streaming ? 'streaming-empty' : 'booting',
            tree: null,
            error: '',
            title: metaTitle,
          }))

          const showToast = React.useCallback((text, tone) => {
            const id = ++toastIdRef.current
            setToast({ id, text, tone: tone || 'success' })
          }, [])

          const handleAction = React.useCallback(intent => {
            if (!intent || typeof intent !== 'object') return
            if (intent.kind === 'copy') {
              const text = typeof intent.text === 'string' ? intent.text : ''
              void safeCopy(text).then(ok => {
                showToast(ok ? tr('copied') : tr('copyFailed'), ok ? 'success' : 'warning')
              })
              return
            }
            if (intent.kind === 'openFile') {
              const pathStr = typeof intent.path === 'string' ? intent.path : ''
              const line = Number.isInteger(intent.line) ? intent.line : (Number.isInteger(intent.opts?.line) ? intent.opts.line : undefined)
              const column = Number.isInteger(intent.column) ? intent.column : (Number.isInteger(intent.opts?.column) ? intent.opts.column : undefined)
              if (openSessionFile(sessionId, cwd, pathStr, { line, column })) return
              const fallbackText = line != null ? `${pathStr}:${line}` : pathStr
              void safeCopy(fallbackText).then(ok => {
                showToast(ok ? tr('openFileFallback') : tr('copyFailed'), ok ? 'success' : 'warning')
              })
              return
            }
            if (intent.kind === 'fillPrompt') {
              const text = typeof intent.text === 'string' ? intent.text : ''
              if (!text) return
              if (typeof inputActions?.setDraft === 'function') {
                inputActions.setDraft(text)
                showToast(tr('draftFilled'), 'success')
                return
              }
              void safeCopy(text).then(ok => {
                showToast(ok ? tr('copied') : tr('copyFailed'), ok ? 'success' : 'warning')
              })
            }
          }, [sessionId, cwd, inputActions, showToast, tr])

          const actionRef = React.useRef(handleAction)
          actionRef.current = handleAction
          const trRef = React.useRef(tr)
          trRef.current = tr
          const showToastRef = React.useRef(showToast)
          showToastRef.current = showToast
          const mountedRef = React.useRef(true)

          React.useEffect(() => {
            mountedRef.current = true
            return () => {
              mountedRef.current = false
              if (throttleTimerRef.current) clearTimeout(throttleTimerRef.current)
              if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
            }
          }, [])

          React.useEffect(() => {
            if (!toast || primitives?.Toast) return undefined
            const timer = setTimeout(() => {
              if (mountedRef.current) {
                setToast(prev => (prev && prev.id === toast.id ? null : prev))
              }
            }, 2600)
            return () => clearTimeout(timer)
          }, [toast])

          React.useEffect(() => {
            if (!loaded) return undefined
            const pool = getSharedPool(loaded.sandbox)
            if (!pool) return undefined
            const id = instanceIdRef.current
            const unsub = pool.mount(id, msg => {
              if (!msg || typeof msg !== 'object') return
              if (msg.type === 'render') {
                if (typeof msg.seq === 'number') {
                  if (msg.seq < appliedSeqRef.current) return
                  appliedSeqRef.current = msg.seq
                }
                if (msg.tree !== undefined) lastTreeRef.current = msg.tree
                if (typeof msg.dirty === 'boolean') setDirty(msg.dirty)
                const nextTree = lastTreeRef.current
                setStatus(prev => ({
                  ...prev,
                  phase: nextTree != null ? 'ready' : (streamingRef.current ? 'streaming-empty' : 'ready'),
                  tree: nextTree,
                  error: '',
                }))
                if (msg.recovered) {
                  showToastRef.current(trRef.current('stateResetNotice'), 'warning')
                }
                if (Array.isArray(msg.intents)) {
                  for (const intent of msg.intents) actionRef.current(intent)
                }
              } else if (msg.type === 'error') {
                if (typeof msg.seq === 'number' && msg.seq < seqRef.current) return
                if (streamingRef.current) {
                  if (lastTreeRef.current != null) return
                  setStatus(prev => ({ ...prev, phase: 'streaming-empty' }))
                  return
                }
                setStatus(prev => ({
                  ...prev,
                  phase: 'error',
                  tree: lastTreeRef.current,
                  error: typeof msg.error === 'string' ? msg.error : trRef.current('renderError'),
                }))
              }
            })
            return () => {
              unsub()
              pool.dispose(id)
            }
          }, [loaded])

          const runCompileAndUpdateRef = React.useRef(null)
          runCompileAndUpdateRef.current = (src, isStreaming) => {
            if (!loaded) return
            const pool = getSharedPool(loaded.sandbox)
            if (!pool || typeof loaded.compiler?.compileLiveUi !== 'function') return
            const res = loaded.compiler.compileLiveUi(typeof src === 'string' ? src : '', { streaming: isStreaming })
            if (res && res.ok) {
              if (res.title) {
                setStatus(prev => (prev.title === res.title ? prev : { ...prev, title: res.title }))
              }
              const nextSeq = ++seqRef.current
              pool.update(instanceIdRef.current, res.code, nextSeq, { repaired: Boolean(res.repaired) })
              return
            }
            if (isStreaming) {
              if (lastTreeRef.current == null) {
                setStatus(prev => (prev.phase === 'streaming-empty' ? prev : { ...prev, phase: 'streaming-empty' }))
              }
              return
            }
            const errText = res?.error
              ? (res.line ? `L${res.line}: ${res.error}` : res.error)
              : trRef.current('renderError')
            setStatus(prev => ({
              ...prev,
              phase: 'error',
              tree: lastTreeRef.current,
              error: errText,
            }))
          }

          React.useEffect(() => {
            if (!loaded) return undefined
            const src = typeof code === 'string' ? code : ''
            if (!streaming) {
              if (throttleTimerRef.current) {
                clearTimeout(throttleTimerRef.current)
                throttleTimerRef.current = null
              }
              pendingCodeRef.current = null
              lastRunAtRef.current = Date.now()
              runCompileAndUpdateRef.current?.(src, false)
              return undefined
            }
            const now = Date.now()
            const elapsed = now - lastRunAtRef.current
            if (elapsed >= THROTTLE_MS) {
              if (throttleTimerRef.current) {
                clearTimeout(throttleTimerRef.current)
                throttleTimerRef.current = null
              }
              pendingCodeRef.current = null
              lastRunAtRef.current = now
              runCompileAndUpdateRef.current?.(src, true)
            } else {
              pendingCodeRef.current = src
              if (!throttleTimerRef.current) {
                throttleTimerRef.current = setTimeout(() => {
                  throttleTimerRef.current = null
                  const queued = pendingCodeRef.current
                  pendingCodeRef.current = null
                  lastRunAtRef.current = Date.now()
                  if (queued !== null) runCompileAndUpdateRef.current?.(queued, streamingRef.current)
                }, Math.max(8, THROTTLE_MS - elapsed))
              }
            }
            return undefined
          }, [loaded, code, streaming])

          const handleEvent = React.useCallback((handlerId, payload) => {
            if (!loaded || !handlerId) return
            const pool = getSharedPool(loaded.sandbox)
            if (!pool) return
            setDirty(true)
            pool.dispatchEvent(instanceIdRef.current, handlerId, payload, ++seqRef.current)
          }, [loaded])

          const handleReset = React.useCallback(() => {
            if (!loaded) return
            const pool = getSharedPool(loaded.sandbox)
            if (!pool) return
            setDirty(false)
            pool.reset(instanceIdRef.current, ++seqRef.current)
          }, [loaded])

          const handleCopyRaw = React.useCallback(() => {
            const raw = typeof code === 'string' ? code : ''
            void safeCopy(raw).then(ok => {
              if (!mountedRef.current) return
              if (!ok) {
                showToastRef.current(trRef.current('copyFailed'), 'warning')
                return
              }
              setCopiedCode(true)
              if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
              copyTimerRef.current = setTimeout(() => {
                copyTimerRef.current = null
                if (mountedRef.current) setCopiedCode(false)
              }, 1400)
            })
          }, [code])

          const displayTitle = status.title || metaTitle || tr('title')
          const Renderer = loaded?.renderer?.LiveUiRenderer
          const SegmentedControl = primitives?.SegmentedControl
          const ToastComp = primitives?.Toast

          const header = !frameless && h('header', { className: 'dsh-lui-head' },
            h('div', { className: 'dsh-lui-head-left' },
              h('span', { className: 'dsh-lui-dot', 'data-streaming': streaming ? '1' : '0', 'aria-hidden': 'true' }),
              h('span', { className: 'dsh-lui-head-title', title: displayTitle }, displayTitle),
              streaming && h('span', { className: 'dsh-lui-head-stream' }, tr('streaming'))),
            h('div', { className: 'dsh-lui-head-actions', ...NO_SELECT },
              dirty && h('button', {
                type: 'button',
                className: 'dsh-lui-chrome-btn',
                onClick: handleReset,
              }, tr('reset')),
              SegmentedControl
                ? h(SegmentedControl, {
                  id: `dsh-lui-mode-${instanceIdRef.current}`,
                  value: viewMode,
                  label: displayTitle,
                  options: [
                    { value: 'preview', label: tr('preview') },
                    { value: 'code', label: tr('code') },
                  ],
                  onChange: setViewMode,
                })
                : h('div', { className: 'dsh-lui-mode-bar', role: 'radiogroup' },
                  h('button', {
                    type: 'button',
                    role: 'radio',
                    className: 'dsh-lui-mode-btn',
                    'aria-checked': viewMode === 'preview',
                    'data-active': viewMode === 'preview' ? '1' : undefined,
                    onClick: () => setViewMode('preview'),
                  }, tr('preview')),
                  h('button', {
                    type: 'button',
                    role: 'radio',
                    className: 'dsh-lui-mode-btn',
                    'aria-checked': viewMode === 'code',
                    'data-active': viewMode === 'code' ? '1' : undefined,
                    onClick: () => setViewMode('code'),
                  }, tr('code'))),
              h('button', {
                type: 'button',
                className: 'dsh-lui-chrome-btn',
                onClick: handleCopyRaw,
              }, copiedCode ? `✓ ${tr('copied')}` : tr('copyCode'))))

          const errorBanner = !streaming && status.phase === 'error' && h('div', { className: 'dsh-lui-error', role: 'alert' },
            h('div', { className: 'dsh-lui-error-msg' },
              h('strong', null, tr('renderError')),
              status.error ? h('span', null, status.error) : null),
            h('button', {
              type: 'button',
              className: 'dsh-lui-chrome-btn',
              ...NO_SELECT,
              onClick: () => setViewMode('code'),
            }, tr('showCode')))

          const previewContent = !Renderer
            ? h('div', { className: 'dsh-lui-empty' }, tr('streaming'))
            : status.tree != null
              ? h(Renderer, {
                tree: status.tree,
                onEvent: handleEvent,
                onAction: handleAction,
                openFile: (p, o) => openSessionFile(sessionId, cwd, p, o),
                cwd,
                t: tr,
              })
              : (status.phase === 'streaming-empty' || status.phase === 'booting')
                ? h('div', { className: 'dsh-lui-empty' }, tr('streaming'))
                : null

          return h('section', {
            className: 'dsh-lui-root',
            'data-dsh-live-ui-state': status.phase,
            'data-dsh-live-ui-streaming': streaming ? '1' : '0',
            'data-frameless': frameless ? '1' : undefined,
          },
            header,
            viewMode === 'code'
              ? h(LiveUiCodeStage, {
                renderFactorySlot,
                code,
                fallback: children || h('pre', { className: 'dsh-lui-raw-pre' }, h('code', null, typeof code === 'string' ? code : '')),
              })
              : h('div', { className: 'dsh-lui-stage' }, errorBanner, previewContent),
            toast && (ToastComp
              ? h(ToastComp, {
                key: `lui-toast-${toast.id}`,
                text: toast.text,
                tone: toast.tone === 'warning' ? undefined : 'success',
                onDone: () => setToast(null),
              })
              : h('div', { className: 'dsh-lui-toast-fallback', role: 'status' }, toast.text)))
        }

        ctx.slots.inject(SLOT_NAME, () => [
          ctx.slots.register({
            name: SLOT_NAME,
            key: 'live-ui',
            id: 'dsh-live-ui',
            order: -20,
            locale: LOCALE_NS,
          }, LiveUiFence),
        ])
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': {
        text: () => `
.dsh-lui-root {
  position: relative;
  min-width: 0;
  margin: 8px 0;
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, .5px) var(--dsw-alias-border-l2);
  overflow: hidden;
  container-type: inline-size;
}
.dsh-lui-root[data-frameless="1"] {
  background: transparent;
  box-shadow: none;
  border-radius: 0;
  overflow: visible;
}
.dsh-lui-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 36px;
  padding: 6px 10px 6px 12px;
  background: var(--dsw-alias-markdown-code-block-banner);
  border-bottom: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l1);
}
.dsh-lui-head-left {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-width: 0;
  overflow: hidden;
}
.dsh-lui-dot {
  flex: none;
  width: 7px;
  height: 7px;
  border-radius: 999px;
  corner-shape: round;
  background: var(--dsw-alias-state-done-primary, var(--dsw-alias-brand-primary));
}
.dsh-lui-dot[data-streaming="1"] {
  background: var(--dsw-alias-brand-primary);
  animation: dsh-lui-pulse 1.2s ease-in-out infinite;
}
@keyframes dsh-lui-pulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.4; transform: scale(0.8); }
}
.dsh-lui-head-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.dsh-lui-head-stream {
  flex: none;
  font-size: 11px;
  color: var(--dsw-alias-brand-text, var(--dsw-alias-brand-primary));
}
.dsh-lui-head-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  flex: none;
}
.dsh-lui-chrome-btn {
  padding: 3px 8px;
  border-radius: var(--dsw-radius-xs, 6px);
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 11.5px;
  font-weight: 500;
  line-height: 16px;
  cursor: pointer;
}
.dsh-lui-chrome-btn:focus-visible,
.dsh-lui-mode-btn:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}
.dsh-lui-mode-bar {
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  border-radius: var(--dsw-radius-xs, 6px);
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l1);
}
.dsh-lui-mode-btn {
  padding: 2px 7px;
  border: 0;
  border-radius: 4px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11.5px;
  cursor: pointer;
}
.dsh-lui-mode-btn[data-active="1"] {
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}
.dsh-lui-stage {
  padding: 14px;
  min-width: 0;
}
.dsh-lui-root[data-frameless="1"] > .dsh-lui-stage {
  padding: 2px 0;
}
.dsh-lui-code-stage {
  min-width: 0;
}
.dsh-lui-code-stage:has([data-code-viewer], [data-code-viewer-loading]) {
  display: flex;
  flex-direction: column;
  height: clamp(200px, 44dvh, 460px);
  background: var(--dsw-alias-markdown-code-block);
}
.dsh-lui-raw-pre {
  margin: 0;
  padding: 12px 14px;
  overflow-x: auto;
  background: var(--dsw-alias-markdown-code-block);
  font-family: var(--ds-font-family-code, ui-monospace, SFMono-Regular, Menlo, monospace);
  font-size: 12px;
  line-height: 1.5;
}
.dsh-lui-empty {
  padding: 18px 8px;
  text-align: center;
  font-size: 12.5px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-lui-error {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
  padding: 9px 12px;
  border-radius: var(--dsw-radius-sm, 8px);
  border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 42%, var(--dsw-alias-border-l2));
  background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, var(--dsw-alias-bg-layer-1));
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
}
.dsh-lui-error-msg {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  word-break: break-word;
}
.dsh-lui-error-msg strong {
  color: var(--dsw-alias-state-error-primary);
}
.dsh-lui-toast-fallback {
  position: sticky;
  bottom: 8px;
  margin: 0 12px 10px;
  padding: 6px 10px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l2);
  font-size: 12px;
  color: var(--dsw-alias-label-primary);
}
@media (hover: hover) {
  .dsh-lui-chrome-btn:hover,
  .dsh-lui-mode-btn:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
@container (max-width: 460px) {
  .dsh-lui-head {
    flex-wrap: wrap;
    padding: 6px 10px;
  }
  .dsh-lui-head-actions {
    width: 100%;
    justify-content: flex-end;
  }
  .dsh-lui-stage {
    padding: 10px;
  }
}
@media (max-width: 600px) {
  .dsh-lui-head {
    flex-wrap: wrap;
  }
}
`,
      },
    },
  }),
})
