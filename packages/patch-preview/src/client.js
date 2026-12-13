window.__ModuleLoader__.load({
  id: 'dsh-patch-preview',
  factory(require) {
    const React = require('react')
    const { Button } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement

    const PREVIEW_ID = 'dsh-patch-preview'
    const BRIDGE_KEY = '__DSH_PATCH_PREVIEW__'
    const NS = 'patchPreview'
    const CHUNK_SPEC = './client.viewer.js'

    const en = {
      previewTitle: 'Patch',
      loadingViewer: 'Loading patch viewer...',
      loadFailed: 'Failed to load patch viewer.',
      retry: 'Retry',
      emptyPatch: 'Empty patch file.',
    }

    const zh = {
      previewTitle: '补丁视图',
      loadingViewer: '正在加载补丁视图...',
      loadFailed: '补丁视图加载失败。',
      retry: '重试',
      emptyPatch: '空补丁文件。',
    }

    const DICTS = { en, zh }

    let activeLocaleGetter = () => 'en'
    const localeListeners = new Set()
    let activeLocaleSnap = 'en'

    function resolveLang(raw) {
      return typeof raw === 'string' && raw.toLowerCase().startsWith('zh') ? 'zh' : 'en'
    }

    function readActiveLang() {
      try {
        return resolveLang(activeLocaleGetter())
      } catch {
        return 'en'
      }
    }

    function subscribeLocale(fn) {
      localeListeners.add(fn)
      return () => {
        localeListeners.delete(fn)
      }
    }

    function getLocaleSnapshot() {
      return activeLocaleSnap
    }

    function notifyLocaleChange() {
      const next = readActiveLang()
      if (next === activeLocaleSnap) return
      activeLocaleSnap = next
      for (const fn of localeListeners) {
        try { fn() } catch {}
      }
    }

    function translate(lang, key) {
      const dict = DICTS[resolveLang(lang)] ?? en
      return dict[key] ?? en[key] ?? key
    }

    let viewerState = Object.freeze({ mod: null, error: null, loading: false })
    let viewerPromise = null
    const viewerListeners = new Set()

    function setViewerState(next) {
      viewerState = Object.freeze(next)
      for (const fn of viewerListeners) {
        try { fn() } catch {}
      }
    }

    function subscribeViewer(fn) {
      viewerListeners.add(fn)
      return () => {
        viewerListeners.delete(fn)
      }
    }

    function getViewerSnapshot() {
      return viewerState
    }

    function acceptViewerMod(mod) {
      if (!mod || typeof mod.PatchViewer !== 'function') {
        throw new Error('dsh-patch-preview: invalid viewer chunk export')
      }
      setViewerState({ mod, error: null, loading: false })
      return mod
    }

    function loadViewer() {
      if (viewerState.mod) return Promise.resolve(viewerState.mod)
      if (typeof require.syncChunk === 'function' && !viewerPromise) {
        try {
          const mod = require.syncChunk(CHUNK_SPEC)
          return Promise.resolve(acceptViewerMod(mod))
        } catch {}
      }
      if (viewerPromise) return viewerPromise
      if (typeof require.async !== 'function') {
        const err = new Error('dsh-patch-preview: async chunk loader unavailable')
        setViewerState({ mod: null, error: err, loading: false })
        return Promise.reject(err)
      }
      setViewerState({ mod: null, error: null, loading: true })
      viewerPromise = Promise.resolve(require.async(CHUNK_SPEC))
        .then(mod => {
          viewerPromise = null
          return acceptViewerMod(mod)
        })
        .catch(err => {
          viewerPromise = null
          setViewerState({ mod: null, error: err, loading: false })
          throw err
        })
      return viewerPromise
    }

    function stripPrefix(raw, prefix) {
      const clean = String(raw ?? '').trim().split('\t')[0].trim()
      if (!clean || clean === '/dev/null') return ''
      const unquoted = clean.startsWith('"') && clean.endsWith('"') ? clean.slice(1, -1) : clean
      return unquoted.startsWith(prefix) ? unquoted.slice(prefix.length) : unquoted
    }

    function fastSummarizePatch(rawText) {
      const text = typeof rawText === 'string' ? rawText : ''
      if (!text) {
        return { fileCount: 0, additions: 0, deletions: 0, binaryCount: 0, files: [] }
      }
      const hunkRe = /^@@\s+-(\d+)(?:,(\d+))?\s+\+(\d+)(?:,(\d+))?\s+@@/
      const lines = text.replace(/\r\n/g, '\n').split('\n')
      const files = []
      let current = null
      let inHunk = false
      let oldRem = 0
      let newRem = 0
      let totalAdd = 0
      let totalDel = 0
      let binaryCount = 0

      const pushFile = next => {
        if (current) {
          current.path = current.newPath || current.oldPath || 'patch'
          if (current.isBinary) binaryCount += 1
          files.push(current)
        }
        current = next
        inHunk = false
        oldRem = 0
        newRem = 0
      }

      for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i]
        const hunkDone = !inHunk || (oldRem <= 0 && newRem <= 0)
        if (line.startsWith('diff --git ')) {
          const rest = line.slice(11)
          const splitAt = rest.indexOf(' b/')
          const oldPath = splitAt > 0 ? stripPrefix(rest.slice(0, splitAt), 'a/') : ''
          const newPath = splitAt > 0 ? stripPrefix(rest.slice(splitAt + 1), 'b/') : ''
          pushFile({
            path: newPath || oldPath || 'patch',
            oldPath,
            newPath,
            status: 'modified',
            additions: 0,
            deletions: 0,
            isBinary: false,
          })
          continue
        }
        if (hunkDone && line.startsWith('--- ')) {
          const nextLine = lines[i + 1] ?? ''
          if (nextLine.startsWith('+++ ')) {
            if (!current || inHunk) {
              pushFile({
                path: '',
                oldPath: '',
                newPath: '',
                status: 'modified',
                additions: 0,
                deletions: 0,
                isBinary: false,
              })
            }
            const oldP = stripPrefix(line.slice(4), 'a/')
            const newP = stripPrefix(nextLine.slice(4), 'b/')
            if (oldP) current.oldPath = oldP
            if (newP) current.newPath = newP
            if (!oldP && newP) current.status = 'added'
            else if (oldP && !newP) current.status = 'deleted'
            i += 1
            continue
          }
        }
        if (hunkDone && inHunk && line === '-- ') {
          inHunk = false
          continue
        }
        const hm = hunkDone ? hunkRe.exec(line) : null
        if (hm) {
          if (!current) {
            pushFile({
              path: 'patch',
              oldPath: 'patch',
              newPath: 'patch',
              status: 'modified',
              additions: 0,
              deletions: 0,
              isBinary: false,
            })
          }
          inHunk = true
          oldRem = hm[2] !== undefined ? parseInt(hm[2], 10) : 1
          newRem = hm[4] !== undefined ? parseInt(hm[4], 10) : 1
          continue
        }
        if (!current) continue
        if (!inHunk) {
          if (line.startsWith('new file mode ')) { current.status = 'added'; continue }
          if (line.startsWith('deleted file mode ')) { current.status = 'deleted'; continue }
          if (line.startsWith('rename from ')) { current.oldPath = stripPrefix(line.slice(12), ''); current.status = 'renamed'; continue }
          if (line.startsWith('rename to ')) { current.newPath = stripPrefix(line.slice(10), ''); current.status = 'renamed'; continue }
          if (line.startsWith('copy from ')) { current.oldPath = stripPrefix(line.slice(10), ''); current.status = 'copied'; continue }
          if (line.startsWith('copy to ')) { current.newPath = stripPrefix(line.slice(8), ''); current.status = 'copied'; continue }
          if (line.startsWith('Binary files ') || line === 'GIT binary patch') { current.isBinary = true; continue }
        }
        if (inHunk && (oldRem > 0 || newRem > 0)) {
          if (line.startsWith('+') && newRem > 0) {
            current.additions += 1
            totalAdd += 1
            newRem -= 1
          } else if (line.startsWith('-') && oldRem > 0) {
            current.deletions += 1
            totalDel += 1
            oldRem -= 1
          } else if (line.startsWith(' ') || line === '') {
            if (oldRem > 0) oldRem -= 1
            if (newRem > 0) newRem -= 1
          }
        }
      }
      pushFile(null)

      return {
        fileCount: files.length,
        additions: totalAdd,
        deletions: totalDel,
        binaryCount,
        files,
      }
    }

    function summarizePatch(rawText) {
      if (viewerState.mod && typeof viewerState.mod.summarizePatch === 'function') {
        return viewerState.mod.summarizePatch(rawText)
      }
      return fastSummarizePatch(rawText)
    }

    function parseUnifiedDiff(rawText) {
      if (viewerState.mod && typeof viewerState.mod.parseUnifiedDiff === 'function') {
        return viewerState.mod.parseUnifiedDiff(rawText)
      }
      if (typeof require.syncChunk === 'function') {
        try {
          const mod = acceptViewerMod(require.syncChunk(CHUNK_SPEC))
          if (typeof mod.parseUnifiedDiff === 'function') return mod.parseUnifiedDiff(rawText)
        } catch {}
      }
      const summary = fastSummarizePatch(rawText)
      return {
        files: summary.files.map((item, idx) => ({
          ...item,
          key: `${idx}:${item.path}`,
          hunks: [],
          lineCount: 0,
          similarity: null,
          modeChange: '',
        })),
        fileCount: summary.fileCount,
        totalAdditions: summary.additions,
        totalDeletions: summary.deletions,
        binaryCount: summary.binaryCount,
        preamble: '',
        preambleMeta: null,
        isRawFallback: summary.fileCount === 0,
        needsViewerLoad: true,
      }
    }

    function useViewerChunk() {
      const snap = React.useSyncExternalStore(subscribeViewer, getViewerSnapshot, getViewerSnapshot)
      React.useEffect(() => {
        if (!snap.mod && !snap.error) {
          loadViewer().catch(() => {})
        }
      }, [snap.mod, snap.error])
      return snap
    }

    function PatchViewerProxy(props) {
      const snap = useViewerChunk()
      const langFromHost = React.useSyncExternalStore(subscribeLocale, getLocaleSnapshot, getLocaleSnapshot)
      const lang = props && props.locale ? resolveLang(props.locale) : langFromHost

      const handleRetry = React.useCallback(() => {
        setViewerState({ mod: null, error: null, loading: false })
        loadViewer().catch(() => {})
      }, [])

      if (snap.mod && typeof snap.mod.PatchViewer === 'function') {
        return h(snap.mod.PatchViewer, { ...props, locale: lang })
      }
      if (snap.error) {
        return h(
          'div',
          { className: 'dsh-pp-entry-state', role: 'alert' },
          h('span', { className: 'dsh-pp-entry-msg' }, translate(lang, 'loadFailed')),
          h(
            Button,
            { variant: 'secondary', size: 'sm', onClick: handleRetry },
            translate(lang, 'retry'),
          ),
        )
      }
      return h(
        'div',
        { className: 'dsh-pp-entry-state', role: 'status' },
        h('span', { className: 'dsh-pp-entry-msg' }, translate(lang, 'loadingViewer')),
      )
    }

    function PatchDocumentBody(props) {
      const content = props ? props.content : null
      const wrap = Boolean(props && props.wrap)
      const t = props && typeof props.t === 'function' ? props.t : null
      const langFromHost = React.useSyncExternalStore(subscribeLocale, getLocaleSnapshot, getLocaleSnapshot)
      const snap = useViewerChunk()

      const handleRetry = React.useCallback(() => {
        setViewerState({ mod: null, error: null, loading: false })
        loadViewer().catch(() => {})
      }, [])

      if (!content || content.kind !== 'text') return null

      const text = typeof content.text === 'string' ? content.text : ''
      if (snap.mod && typeof snap.mod.PatchViewer === 'function') {
        return h(snap.mod.PatchViewer, {
          patch: text,
          wrap,
          eof: content.eof !== false,
          paged: true,
          onLoadMore: props.onLoadMore ?? content.onLoadMore,
          embedded: false,
          locale: langFromHost,
          emptyMessage: t ? t('emptyPatch') : translate(langFromHost, 'emptyPatch'),
        })
      }
      if (snap.error) {
        return h(
          'div',
          { className: 'dsh-pp-entry-state', role: 'alert' },
          h('span', { className: 'dsh-pp-entry-msg' }, t ? t('loadFailed') : translate(langFromHost, 'loadFailed')),
          h(
            Button,
            { variant: 'secondary', size: 'sm', onClick: handleRetry },
            t ? t('retry') : translate(langFromHost, 'retry'),
          ),
        )
      }
      return h(
        'div',
        { className: 'dsh-pp-entry-state', role: 'status' },
        h('span', { className: 'dsh-pp-entry-msg' }, t ? t('loadingViewer') : translate(langFromHost, 'loadingViewer')),
      )
    }

    const bridge = Object.freeze({
      version: 1,
      previewId: PREVIEW_ID,
      isReady: () => Boolean(viewerState.mod),
      loadViewer,
      subscribe: subscribeViewer,
      PatchViewer: PatchViewerProxy,
      parseUnifiedDiff,
      summarizePatch,
    })

    const inject = ['slots', 'locale']

    function apply(ctx) {
      activeLocaleGetter = () => String(ctx.locale.getSnapshot()?.active || 'en')
      activeLocaleSnap = readActiveLang()

      ctx.effect(() => ctx.locale.register(NS, { en, zh }))
      ctx.effect(() => {
        if (typeof ctx.locale.subscribe === 'function') {
          return ctx.locale.subscribe(notifyLocaleChange)
        }
        return () => {}
      })

      ctx.effect(() => {
        if (typeof window !== 'undefined') {
          window[BRIDGE_KEY] = bridge
        }
        return () => {
          if (typeof window !== 'undefined' && window[BRIDGE_KEY] === bridge) {
            delete window[BRIDGE_KEY]
          }
        }
      })

      ctx.effect(() => ctx.slots.inject('sidebar.right.tab.document', () => ctx.slots.register(
        { name: 'sidebar.right.tab.document', key: PREVIEW_ID, locale: NS },
        PatchDocumentBody,
      )))

      ctx.inject(['documentPreviews'], docCtx => {
        const previews = docCtx.documentPreviews
        if (!previews || typeof previews.register !== 'function') return
        docCtx.effect(() => previews.register({
          id: PREVIEW_ID,
          extensions: ['patch', 'diff'],
          priority: 'extension',
          title: () => translate(readActiveLang(), 'previewTitle'),
          loading: 'text-pages',
          wrap: true,
          sourceLines: false,
        }))
      })
    }

    return { name: PREVIEW_ID, inject, apply }
  },
  meta: () => ({
    stylesheets: {
      'client.css': {
        text: () => `
.dsh-pp-entry-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 24px 16px;
  color: var(--dsw-alias-label-secondary);
  font: var(--dsw-font-xs-13);
}
.dsh-pp-entry-msg {
  min-width: 0;
}
`,
      },
    },
  }),
})
