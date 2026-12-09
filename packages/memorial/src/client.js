window.__ModuleLoader__.load({
  id: 'dsh-memorial',
  factory(require) {
    const React = require('react')
    const {
      Button, DisclosureRow, InspectButton, ReferenceChip, TextShimmer, Tooltip,
      IconEditOutlineRegular, IconFilesDiffOutlineRegular, IconInspectOutlineRegular, IconRightUpOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'memorial'
    const PANEL_ID = 'memorial'
    const VIEW_ID = 'memorial'
    const CHANNEL_NAME = 'dsh-memorial'
    const STATE_URL = '/memorial/state'
    const OP_URL = '/memorial/op'
    const COLLECT_URL = '/memorial/collect'
    const ARTIFACT_URL = '/memorial/artifact'
    const UPLOAD_URL = '/memorial/upload'
    const DISPATCH_URL = '/memorial/dispatch'
    const SETTINGS_URL = '/memorial/settings'
    const GENERATE_URL = '/memorial/generate'
    const MEMORIAL_FS_PATH_RE = /\/\.dsh\/fs\/memorials\//
    const FS_WRITE_TOOLS = new Set(['write', 'edit', 'apply_patch', 'str_replace_editor', 'codemode'])

    const MEMORIAL_REF_RE = /\[\[memorial:([A-Za-z0-9_-]+)@v(\d+)(?:#([A-Za-z0-9_,.-]+))?\|([^\]\r\n]+?)\]\]/gu

    const EN = {
      panel: 'Memorials',
      view: 'Memorial',
      loading: 'Loading Memorials…',
      loadFailed: 'Could not load Memorial view',
      retryLoad: 'Retry',
      cmdDesc: 'Open Memorial briefs inbox',
      badgePending: '{n} memorials to review',
      badgeDecision: '{n} need decision',
      badgeBoth: '{d} need decision · {u} unread',
      tvSubmit: 'Memorial submit',
      tvRead: 'Memorial read',
      tvBoard: 'Memorial board',
      tvRunning: 'Running',
      tvError: 'Error',
      tvStopped: 'Stopped',
      tvInspect: 'Inspect',
      tvIn: 'IN',
      tvOut: 'OUT',
      tvOpen: 'Open Memorial',
      tvViewDiff: 'View diff',
      tvVersion: 'v{v}',
      tvCount: '{n} memorials',
      chipPrefix: 'Memorial',
      chipTip: 'Open this memorial and its annotations',
      chipAnnotations: 'Annotations: {n}',
    }

    const ZH = {
      panel: '奏折',
      view: '奏折',
      loading: '正在加载奏折…',
      loadFailed: '加载奏折视图失败',
      retryLoad: '重试',
      cmdDesc: '打开奏折箱',
      badgePending: '{n} 份奏折待阅',
      badgeDecision: '{n} 份待决策',
      badgeBoth: '{d} 份待决策 · {u} 份未阅',
      tvSubmit: '呈报奏折',
      tvRead: '查阅奏折',
      tvBoard: '奏折画布',
      tvRunning: '运行中',
      tvError: '出错',
      tvStopped: '已中止',
      tvInspect: '查看',
      tvIn: '输入',
      tvOut: '输出',
      tvOpen: '打开奏折',
      tvViewDiff: '查看差异',
      tvVersion: 'v{v}',
      tvCount: '{n} 份奏折',
      chipPrefix: '奏折',
      chipTip: '打开对应奏折与朱批位置',
      chipAnnotations: '{n} 条朱批',
    }

    const errMsg = err => (err && typeof err === 'object' && 'message' in err ? String(err.message) : String(err || 'Error'))
    const tf = (tr, key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), tr(key))
    const shallowEq = (a, b) => Object.is(a, b) || (Boolean(a && b) && typeof a === 'object' && typeof b === 'object' && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => Object.is(a[k], b[k])))

    const isMemorialFsPath = raw => typeof raw === 'string' && MEMORIAL_FS_PATH_RE.test(raw.replace(/\\/g, '/'))

    function extractToolTouchesMemorial(toolName, args, meta, file, text) {
      if (toolName === 'memorial_submit' || toolName === 'mcp__memorial__memorial_submit') return true
      if (toolName === 'memorial_board' || toolName === 'mcp__memorial__memorial_board') return args?.action !== 'read'
      if (!FS_WRITE_TOOLS.has(toolName)) return false
      if (isMemorialFsPath(args?.path) || isMemorialFsPath(args?.file_path) || isMemorialFsPath(args?.filePath)) return true
      if (isMemorialFsPath(meta?.path) || isMemorialFsPath(file?.path)) return true
      if (typeof text === 'string' && text.includes('DSH_FS_COMMIT ') && MEMORIAL_FS_PATH_RE.test(text.replace(/\\/g, '/'))) return true
      return false
    }

    function getDshFsEventsBus(getFetch) {
      const host = typeof window !== 'undefined' ? window : null
      if (!host) return null
      const key = Symbol.for('dsh-plugins.dsh-fs.client-events.v1')
      const cur = host[key]
      if (cur && cur.version === 1 && typeof cur.subscribe === 'function') {
        if (typeof getFetch === 'function' && typeof cur.setFetch === 'function') cur.setFetch(getFetch)
        return cur
      }
      const subs = new Map()
      let fp = typeof getFetch === 'function' ? getFetch : null
      let ac = null
      let tm = null
      let wait = 1000
      let bound = false
      const any = () => { for (const s of subs.values()) if (s.size) return true; return false }
      const vis = () => typeof document === 'undefined' || document.visibilityState === 'visible'
      const stop = () => {
        if (tm) { clearTimeout(tm); tm = null }
        if (ac) { try { ac.abort() } catch {} ac = null }
      }
      const emit = ev => {
        if (!ev || typeof ev.mount !== 'string') return
        for (const k of [ev.mount, '*']) {
          const s = subs.get(k)
          if (s) for (const fn of s) { try { fn(ev) } catch {} }
        }
      }
      const start = () => {
        if (ac || !any() || !vis()) return
        const fn = (typeof fp === 'function' ? fp() : null) ?? (typeof fetch === 'function' ? fetch : null)
        if (typeof fn !== 'function' || typeof AbortController !== 'function' || typeof TextDecoder !== 'function') return
        const c = new AbortController()
        ac = c
        void (async () => {
          try {
            const res = await fn('dsh-fs/events', { headers: { accept: 'text/event-stream' }, cache: 'no-store', signal: c.signal })
            if (!res?.ok || !res.body?.getReader) throw new Error('stream')
            wait = 1000
            const r = res.body.getReader()
            const dec = new TextDecoder()
            let buf = ''
            try {
              for (;;) {
                const { done, value } = await r.read()
                if (done || c.signal.aborted) break
                buf += dec.decode(value, { stream: true }).replaceAll('\r\n', '\n')
                if (buf.length > 65536) buf = buf.slice(-32768)
                for (let i = buf.indexOf('\n\n'); i >= 0; i = buf.indexOf('\n\n')) {
                  const blk = buf.slice(0, i)
                  buf = buf.slice(i + 2)
                  const data = blk.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).trimStart()).join('\n')
                  if (data) { try { emit(JSON.parse(data)) } catch {} }
                }
              }
            } finally { try { r.releaseLock() } catch {} }
          } catch {} finally {
            if (ac === c) {
              ac = null
              if (!c.signal.aborted && any() && vis() && !tm) {
                const d = wait
                wait = Math.min(wait * 2, 15000)
                tm = setTimeout(() => { tm = null; start() }, d)
              }
            }
          }
        })()
      }
      const onVis = () => { if (vis()) { wait = 1000; start() } else stop() }
      const sync = () => {
        if (any()) {
          if (!bound && typeof document !== 'undefined') { document.addEventListener?.('visibilitychange', onVis); bound = true }
          if (vis()) start()
          else stop()
        } else {
          stop()
          if (bound && typeof document !== 'undefined') { document.removeEventListener?.('visibilitychange', onVis); bound = false }
        }
      }
      const hub = {
        version: 1,
        setFetch(fn) { if (!fp && typeof fn === 'function') fp = fn },
        subscribe(mounts, fn) {
          if (typeof fn !== 'function') return () => {}
          const list = typeof mounts === 'string' ? (mounts ? [mounts] : []) : (Array.isArray(mounts) ? mounts.filter(m => typeof m === 'string' && m) : [])
          if (!list.length) return () => {}
          for (const m of list) {
            let s = subs.get(m)
            if (!s) { s = new Set(); subs.set(m, s) }
            s.add(fn)
          }
          sync()
          return () => {
            for (const m of list) {
              const s = subs.get(m)
              if (s) { s.delete(fn); if (!s.size) subs.delete(m) }
            }
            sync()
          }
        },
      }
      host[key] = hub
      return hub
    }

    const memorialSentRule = {
      id: 'memorial',
      order: 25,
      match(text, index) {
        MEMORIAL_REF_RE.lastIndex = index
        const m = MEMORIAL_REF_RE.exec(text)
        if (!m) return undefined
        return {
          id: 'memorial',
          start: m.index,
          end: m.index + m[0].length,
          data: {
            memorialId: m[1],
            version: Number(m[2]) || 1,
            focusIds: m[3] ? m[3].split(',').filter(Boolean) : [],
            title: m[4],
          },
        }
      },
    }

    function IconMemorial({ size = 16, className }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', className, 'aria-hidden': true,
      },
      h('path', { d: 'M5 4.5C5 3.67 5.67 3 6.5 3h11c.83 0 1.5.67 1.5 1.5v15c0 .83-.67 1.5-1.5 1.5h-11c-.83 0-1.5-.67-1.5-1.5v-15Z' }),
      h('path', { d: 'M9 3v18' }),
      h('path', { d: 'M12.5 8h4' }),
      h('path', { d: 'M12.5 12h4' }),
      h('path', { d: 'M12.5 16h2.5' }),
      h('circle', { cx: 17.2, cy: 16, r: 1.2, fill: 'currentColor', stroke: 'none' }))
    }

    function useSlice(store, sel, eq = Object.is) {
      const ref = React.useRef({ h: false, s: null, v: undefined })
      return React.useSyncExternalStore(store.subscribe, () => {
        const s = store.getSnapshot()
        const c = ref.current
        if (c.h && c.s === s) return c.v
        const v = sel(s)
        if (c.h && eq(c.v, v)) { c.s = s; return c.v }
        c.h = true; c.s = s; c.v = v
        return v
      })
    }

    function isAwaitingRevision(item) {
      return Boolean(
        item
        && item.reviewStatus !== 'done'
        && item.lastDispatch
        && item.lastDispatch.mode === 'revise'
        && item.lastDispatch.observedVersion >= (item.revisions?.at(-1)?.baseVersion ?? item.currentVersion),
      )
    }

    function countPendingBreakdown(snap) {
      const list = snap.state?.memorials ?? []
      let decision = 0
      let unread = 0
      for (const item of list) {
        if (isAwaitingRevision(item)) continue
        if (item.reviewStatus === 'needs-decision') decision += 1
        else if (item.reviewStatus === 'unread') unread += 1
      }
      return { total: decision + unread, decision, unread }
    }

    function createMemorialStore(ctx) {
      let snap = {
        loaded: false,
        loading: false,
        error: null,
        rev: 0,
        state: { version: 1, rev: 0, memorials: [] },
        runtime: {},
        selectedMemorialId: null,
        selectedBySession: {},
        focusTarget: null,
        generating: {},
      }
      const listeners = new Set()
      const genControllers = new Map()
      let channel = null
      let unsubFsEvents = null
      let lastWakeAt = 0
      let reqSeq = 0
      let focusSeq = 0
      let inFlight = null
      let inFlightKey = ''
      let refreshTimer = null
      let disposed = false

      const emit = next => { snap = next; for (const fn of listeners) fn() }
      const getFetch = () => (typeof fetch === 'function' ? fetch : (ctx.get?.('fetch') ?? globalThis.fetch))
      const broadcast = rev => {
        if (channel && typeof BroadcastChannel === 'function') {
          try { BroadcastChannel.prototype.postMessage.call(channel, { type: 'sync', rev }) } catch {}
        }
      }

      const applyJson = json => {
        if (!json || typeof json !== 'object' || (typeof json.rev === 'number' && json.rev < snap.rev)) return
        const nextState = !json.unchanged && json.state ? json.state : snap.state
        const memorials = nextState?.memorials ?? []
        const idSet = new Set(memorials.map(m => m.id))
        const keepSelected = snap.selectedMemorialId && idSet.has(snap.selectedMemorialId)
          ? snap.selectedMemorialId
          : (memorials[0]?.id ?? null)
        const prevBySession = snap.selectedBySession ?? {}
        let nextBySession = prevBySession
        for (const [sid, mid] of Object.entries(prevBySession)) {
          if (!idSet.has(mid)) {
            if (nextBySession === prevBySession) nextBySession = { ...prevBySession }
            delete nextBySession[sid]
          }
        }
        emit({
          ...snap,
          loaded: true,
          loading: false,
          error: null,
          rev: typeof json.rev === 'number' ? json.rev : (nextState?.rev ?? snap.rev),
          state: nextState,
          runtime: json.runtime && typeof json.runtime === 'object' ? json.runtime : snap.runtime,
          selectedMemorialId: keepSelected,
          selectedBySession: nextBySession,
        })
      }

      async function requestJson(url, options) {
        const fn = getFetch()
        if (typeof fn !== 'function') throw new Error('fetch unavailable')
        const res = await fn(url, options)
        const json = await res.json().catch(() => null)
        if (!res.ok || json?.ok === false) {
          const error = new Error(json?.message || json?.error || `HTTP ${res.status}`)
          error.status = res.status
          error.code = json?.code
          if (json?.code === 'board_conflict') error.board = json.board
          if (json?.runtime) error.runtime = json.runtime
          throw error
        }
        return json
      }

      async function refresh({ force = false, sessionId = '' } = {}) {
        const fn = getFetch()
        if (typeof fn !== 'function') return snap
        const key = `${force ? 1 : 0}:${sessionId}`
        if (inFlight && inFlightKey === key && !force) return inFlight
        const seq = ++reqSeq
        if (!snap.loading) emit({ ...snap, loading: true, error: null })
        const params = new URLSearchParams()
        if (!force && snap.loaded && snap.rev > 0) params.set('sinceRev', String(snap.rev))
        if (sessionId) params.set('sessionId', sessionId)
        const qs = params.toString()
        const run = (async () => {
          try {
            const json = await requestJson(qs ? `${STATE_URL}?${qs}` : STATE_URL, { cache: 'no-store' })
            if (!disposed && seq >= reqSeq) applyJson(json)
            return json
          } catch (err) {
            if (!disposed && seq >= reqSeq) emit({ ...snap, loading: false, error: errMsg(err) })
            return null
          } finally {
            if (inFlight === run) { inFlight = null; inFlightKey = '' }
          }
        })()
        inFlight = run
        inFlightKey = key
        return run
      }

      function scheduleRefresh(sessionId = '') {
        if (disposed) return
        if (refreshTimer) clearTimeout(refreshTimer)
        refreshTimer = setTimeout(() => {
          refreshTimer = null
          if (!disposed && !(typeof document !== 'undefined' && document.hidden)) {
            void refresh({ force: true, sessionId })
          }
        }, 220)
      }

      async function operate(op, { keepalive = false } = {}) {
        const body = JSON.stringify(op ?? {})
        const json = await requestJson(OP_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
          ...(keepalive && new TextEncoder().encode(body).length <= 65536 ? { keepalive: true } : {}),
        })
        reqSeq += 1
        applyJson(json)
        broadcast(snap.rev)
        return json
      }

      async function collect(sessionId, options = {}) {
        const body = {
          sessionId,
          ...(options?.memorialId ? { memorialId: options.memorialId } : {}),
          ...(options?.createNew === true ? { createNew: true } : {}),
        }
        const json = await requestJson(COLLECT_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        })
        reqSeq += 1
        applyJson(json)
        if (json?.memorial?.id) selectSessionMemorial(sessionId, json.memorial.id)
        broadcast(snap.rev)
        return json
      }

      async function readArtifact(memorialId, attachmentId, version) {
        const params = new URLSearchParams({ memorialId, attachmentId })
        if (Number.isInteger(version) && version > 0) params.set('version', String(version))
        const json = await requestJson(`${ARTIFACT_URL}?${params.toString()}`, { cache: 'no-store' })
        return json.artifact
      }

      async function uploadAsset(payload) {
        const json = await requestJson(UPLOAD_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload ?? {}),
        })
        if (json.state) {
          reqSeq += 1
          applyJson(json)
          broadcast(snap.rev)
        }
        return json
      }

      async function dispatch(payload) {
        try {
          const json = await requestJson(DISPATCH_URL, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload ?? {}),
          })
          reqSeq += 1
          applyJson(json)
          broadcast(snap.rev)
          return json
        } catch (err) {
          if (err?.runtime && typeof err.runtime === 'object') {
            emit({ ...snap, runtime: { ...snap.runtime, ...err.runtime } })
          }
          throw err
        }
      }

      async function getSettings(sessionId = '') {
        const qs = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : ''
        return requestJson(`${SETTINGS_URL}${qs}`, { cache: 'no-store' })
      }

      async function saveSettings(payload) {
        const json = await requestJson(SETTINGS_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload ?? {}),
        })
        reqSeq += 1
        applyJson(json)
        broadcast(snap.rev)
        return json
      }

      function setGenerating(key, value) {
        const next = { ...snap.generating }
        if (value) next[key] = value
        else delete next[key]
        emit({ ...snap, generating: next })
      }

      function cancelGenerate(key) {
        const raw = String(key || '')
        if (!raw) return
        const resolved = genControllers.has(raw) || raw in (snap.generating ?? {})
          ? raw
          : (genControllers.has(`new:${raw}`) || `new:${raw}` in (snap.generating ?? {}) ? `new:${raw}` : raw)
        const ctrl = genControllers.get(resolved)
        if (ctrl) {
          ctrl.abort()
          genControllers.delete(resolved)
        }
        setGenerating(resolved, null)
      }

      async function generate(payload) {
        const sid = String(payload?.sessionId || '')
        if (!sid) throw new Error('sessionId is required')
        const genKey = payload?.memorialId && !payload?.createNew ? String(payload.memorialId) : `new:${sid}`
        const prevCtrl = genControllers.get(genKey)
        if (prevCtrl) prevCtrl.abort()
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null
        if (ctrl) genControllers.set(genKey, ctrl)
        setGenerating(genKey, { startedAt: Date.now(), error: null })
        try {
          const json = await requestJson(GENERATE_URL, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload ?? {}),
            ...(ctrl ? { signal: ctrl.signal } : {}),
          })
          reqSeq += 1
          applyJson(json)
          if (json?.memorial?.id) selectSessionMemorial(sid, json.memorial.id)
          broadcast(snap.rev)
          setGenerating(genKey, null)
          return json
        } catch (err) {
          const aborted = err?.name === 'AbortError'
          setGenerating(genKey, aborted ? null : { startedAt: 0, error: errMsg(err) })
          throw err
        } finally {
          if (ctrl && genControllers.get(genKey) === ctrl) genControllers.delete(genKey)
        }
      }

      function selectMemorial(id) {
        const nextId = id || null
        emit({ ...snap, selectedMemorialId: nextId, focusTarget: nextId ? { memorialId: nextId, seq: ++focusSeq } : null })
      }

      function selectSessionMemorial(sessionId, memorialId) {
        const sid = typeof sessionId === 'string' ? sessionId.trim() : ''
        const mid = memorialId || null
        if (!sid) {
          if (mid) selectMemorial(mid)
          return
        }
        const prevMid = snap.selectedBySession?.[sid] ?? null
        if (prevMid === mid && (!mid || snap.selectedMemorialId === mid)) return
        const nextBySession = { ...snap.selectedBySession }
        if (mid) nextBySession[sid] = mid
        else delete nextBySession[sid]
        emit({
          ...snap,
          ...(mid ? { selectedMemorialId: mid } : {}),
          selectedBySession: nextBySession,
        })
      }

      function setFocusTarget(target) {
        focusSeq += 1
        const mid = target?.memorialId || null
        const existing = mid ? (snap.state?.memorials ?? []).find(m => m.id === mid) : null
        const targetSid = (typeof target?.sessionId === 'string' && target.sessionId.trim())
          ? target.sessionId.trim()
          : (existing?.sessionId || '')
        const nextBySession = mid && targetSid
          ? { ...snap.selectedBySession, [targetSid]: mid }
          : snap.selectedBySession
        emit({
          ...snap,
          ...(mid ? { selectedMemorialId: mid } : {}),
          selectedBySession: nextBySession,
          focusTarget: target ? { ...target, seq: focusSeq } : null,
        })
      }

      const viewActionsBySession = new Map()
      let pendingViewSwitch = null
      let hasViewBridge = false

      function registerViewBridge(active) {
        hasViewBridge = Boolean(active)
      }

      function applyViewActions(sessionId, view, focus, actions) {
        try { ctx.get?.('uiConversation')?.binding?.(sessionId)?.activate?.(view) } catch {}
        if (typeof actions?.openView === 'function') {
          actions.openView(view, focus)
          return true
        }
        if (typeof actions?.setView === 'function') {
          actions.setView(view)
          return true
        }
        return false
      }

      function bindSessionViewActions(sessionId, actions) {
        if (!sessionId || !actions) return () => {}
        viewActionsBySession.set(sessionId, actions)
        if (pendingViewSwitch && pendingViewSwitch.sessionId === sessionId && Date.now() - pendingViewSwitch.ts < 4000) {
          const pending = pendingViewSwitch
          pendingViewSwitch = null
          applyViewActions(sessionId, pending.view, pending.focus, actions)
        }
        return () => {
          if (viewActionsBySession.get(sessionId) === actions) {
            viewActionsBySession.delete(sessionId)
          }
        }
      }

      function tryDomSelectView(viewLabel) {
        if (!viewLabel || typeof document === 'undefined') return false
        const tabs = document.querySelectorAll('[data-conversation-tabs] button[role="tab"]')
        for (const tab of tabs) {
          if ((tab.textContent || '').trim() === viewLabel) {
            tab.click()
            return true
          }
        }
        return false
      }

      function switchConversationView(sessionId, view, focus = '', directActions = null, viewLabel = '') {
        if (!sessionId || !view) return false
        const actions = directActions || viewActionsBySession.get(sessionId)
        if (actions && applyViewActions(sessionId, view, focus, actions)) return true
        try { ctx.get?.('uiConversation')?.binding?.(sessionId)?.activate?.(view) } catch {}
        if (hasViewBridge) {
          pendingViewSwitch = { sessionId, view, focus, ts: Date.now() }
          return true
        }
        if (viewLabel && tryDomSelectView(viewLabel)) return true
        return false
      }

      function openPanel(memorialId, target = null) {
        const nextId = memorialId || target?.memorialId || null
        if (nextId) setFocusTarget({ ...target, memorialId: nextId, navigate: true })
        else if (target) setFocusTarget({ ...target, navigate: true })
        ctx.layout?.selectPanel?.(PANEL_ID)
        void refresh({ force: true })
      }

      function openSession(sessionId, view = 'chat', viewLabel = '') {
        if (!sessionId) return
        const uiWorkspace = ctx.get?.('uiWorkspace')
        const sessions = ctx.get?.('sessions')
        if (typeof uiWorkspace?.openSession === 'function') uiWorkspace.openSession(sessionId)
        else if (typeof sessions?.open === 'function') sessions.open(sessionId)
        ctx.layout?.selectPanel?.(null)
        if (view) switchConversationView(sessionId, view, '', null, viewLabel)
      }

      function jumpToMemorial({ memorialId, version, focusIds = [], sessionId = '', convActions = null, viewLabel = '', diffFrom = null, diffTo = null }) {
        const existing = (snap.state?.memorials ?? []).find(m => m.id === memorialId)
        const targetSid = existing ? (existing.sessionId || '') : (sessionId || '')
        const baseTarget = {
          memorialId,
          version,
          focusIds,
          navigate: true,
          ...(Number.isInteger(diffFrom) ? { diffFrom } : {}),
          ...(Number.isInteger(diffTo) ? { diffTo } : {}),
        }
        setFocusTarget({ ...baseTarget, ...(targetSid ? { sessionId: targetSid } : {}) })
        if (targetSid) {
          try {
            const uiWorkspace = ctx.get?.('uiWorkspace')
            if (typeof uiWorkspace?.openSession === 'function') uiWorkspace.openSession(targetSid)
            const switched = switchConversationView(targetSid, VIEW_ID, memorialId || '', convActions, viewLabel)
            if (switched) {
              ctx.layout?.selectPanel?.(null)
              const capturedSeq = focusSeq
              void refresh({ force: true, sessionId: targetSid }).then(nextSnap => {
                if (disposed || focusSeq !== capturedSeq || !memorialId) return
                const found = (nextSnap?.state?.memorials ?? []).find(m => m.id === memorialId)
                if (found && found.sessionId !== targetSid) {
                  if (found.sessionId) jumpToMemorial({ memorialId, version, focusIds, sessionId: found.sessionId, viewLabel, diffFrom, diffTo })
                  else openPanel(memorialId, baseTarget)
                }
              }).catch(() => {})
              return
            }
            if (typeof document === 'undefined' && ctx.get?.('uiConversation')?.binding) {
              ctx.layout?.selectPanel?.(null)
              void refresh({ force: true, sessionId: targetSid })
              return
            }
          } catch {}
        }
        openPanel(memorialId, baseTarget)
      }

      const onWake = () => {
        if (disposed || (typeof document !== 'undefined' && document.hidden)) return
        const now = Date.now()
        if (now - lastWakeAt < 3000) return
        lastWakeAt = now
        void refresh()
      }

      if (typeof BroadcastChannel === 'function') {
        try {
          channel = new BroadcastChannel(CHANNEL_NAME)
          channel.addEventListener('message', ev => {
            if (disposed) return
            const remoteRev = ev?.data?.rev
            if (typeof remoteRev === 'number' && remoteRev > snap.rev) scheduleRefresh()
          })
        } catch { channel = null }
      }

      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('focus', onWake)
      }
      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        document.addEventListener('visibilitychange', onWake)
      }

      return {
        subscribe(fn) {
          listeners.add(fn)
          if (!disposed && !unsubFsEvents && listeners.size === 1) {
            unsubFsEvents = getDshFsEventsBus(getFetch)?.subscribe(['memorials'], ev => {
              if (disposed) return
              if (typeof ev?.rev !== 'number' || ev.rev > snap.rev) scheduleRefresh()
            }) ?? null
          }
          return () => {
            listeners.delete(fn)
            if (listeners.size === 0 && unsubFsEvents) {
              unsubFsEvents()
              unsubFsEvents = null
            }
          }
        },
        getSnapshot: () => snap,
        refresh,
        scheduleRefresh,
        operate,
        collect,
        readArtifact,
        uploadAsset,
        dispatch,
        getSettings,
        saveSettings,
        generate,
        cancelGenerate,
        selectMemorial,
        selectSessionMemorial,
        setFocusTarget,
        registerViewBridge,
        bindSessionViewActions,
        openPanel,
        openSession,
        jumpToMemorial,
        dispose() {
          disposed = true
          viewActionsBySession.clear()
          pendingViewSwitch = null
          hasViewBridge = false
          for (const ctrl of genControllers.values()) ctrl.abort()
          genControllers.clear()
          if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null }
          if (unsubFsEvents) { unsubFsEvents(); unsubFsEvents = null }
          if (channel) { try { channel.close() } catch {} channel = null }
          if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
            window.removeEventListener('focus', onWake)
          }
          if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
            document.removeEventListener('visibilitychange', onWake)
          }
          listeners.clear()
        },
      }
    }

    function getPanelNavBus() {
      const root = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : null)
      if (!root) return null
      const key = Symbol.for('dsh-plugins.panel-nav.v1')
      if (!root[key]) {
        let seq = 0
        const latest = new Map()
        const listeners = new Map()
        root[key] = {
          version: 1,
          navigate(panelId, target = null) {
            if (typeof panelId !== 'string' || !panelId) return { seq: 0, handled: false }
            seq += 1
            const entry = { panelId, target: target && typeof target === 'object' ? { ...target } : null, seq, ts: Date.now() }
            latest.set(panelId, entry)
            let handled = false
            const set = listeners.get(panelId)
            if (set) {
              for (const fn of Array.from(set)) {
                try {
                  if (fn(entry) === true) handled = true
                } catch {}
              }
            }
            return { seq, handled }
          },
          peek(panelId) {
            return latest.get(panelId) ?? null
          },
          subscribe(panelId, fn) {
            if (typeof panelId !== 'string' || !panelId || typeof fn !== 'function') return () => {}
            let set = listeners.get(panelId)
            if (!set) { set = new Set(); listeners.set(panelId, set) }
            set.add(fn)
            return () => {
              set.delete(fn)
              if (set.size === 0) listeners.delete(panelId)
            }
          },
        }
      }
      return root[key]
    }

    return {
      name: 'dsh-memorial',
      inject: ['slots', 'locale', 'layout', 'sidebarRight'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'en', EN), 'memorial: en')
        ctx.effect(() => ctx.locale.register(NS, 'zh', ZH), 'memorial: zh')
        const t = ctx.locale.bind(NS)
        const cleanups = []
        const store = createMemorialStore(ctx)
        cleanups.push(() => store.dispose())
        const navBus = getPanelNavBus()
        const applyNavEntry = (entry, switchPanel) => {
          const target = entry?.target ?? {}
          const memorialId = typeof target.memorialId === 'string' && target.memorialId
            ? target.memorialId
            : (typeof target.id === 'string' && target.id ? target.id : null)
          const version = Number.isInteger(target.version) && target.version > 0 ? target.version : undefined
          const focusIds = Array.isArray(target.focusIds) ? target.focusIds : []
          const payload = memorialId
            ? { memorialId, ...(version ? { version } : {}), ...(focusIds.length ? { focusIds } : {}), navigate: true }
            : null
          if (switchPanel) {
            store.openPanel(memorialId, payload)
          } else if (payload) {
            store.setFocusTarget(payload)
            void store.refresh({ force: true })
          }
          return true
        }
        if (navBus) {
          cleanups.push(navBus.subscribe(PANEL_ID, entry => applyNavEntry(entry, true)))
          const pendingNav = navBus.peek(PANEL_ID)
          if (pendingNav && Date.now() - pendingNav.ts < 15000) applyNavEntry(pendingNav, false)
        }
        const syncedCalls = new Set()
        const markSyncedAndRefresh = (cid, sid = '') => {
          if (!cid || syncedCalls.has(cid)) return
          syncedCalls.add(cid)
          if (syncedCalls.size > 120) {
            const first = syncedCalls.values().next().value
            if (first !== undefined) syncedCalls.delete(first)
          }
          store.scheduleRefresh(sid)
        }

        ctx.effect(() => () => {
          syncedCalls.clear()
          while (cleanups.length) cleanups.pop()?.()
        }, 'memorial: cleanup')

        const wrapTip = (label, child, side = 'bottom') => (Tooltip
          ? h(Tooltip, { label, side, portal: true, delayMs: 400 }, child)
          : child)

        let viewsObj = null
        let pagePromise = null
        const pageListeners = new Set()
        const api = { ctx, store, IconMemorial, useSlice, shallowEq }

        const initViews = mod => {
          if (!viewsObj) {
            const factory = typeof mod === 'function' ? mod : (mod?.createMemorialViews ?? mod?.createPage ?? mod?.default)
            const built = typeof factory === 'function' ? factory(api) : mod
            if (built && typeof built === 'object') {
              viewsObj = built
              if (typeof built.dispose === 'function') cleanups.push(built.dispose)
            }
          }
          return viewsObj
        }

        const loadViews = () => {
          if (viewsObj) return Promise.resolve(viewsObj)
          if (!pagePromise && typeof require.async === 'function') {
            pagePromise = require.async('./client.page.js').then(mod => {
              const built = initViews(mod)
              for (const fn of pageListeners) fn()
              return built
            }, err => { pagePromise = null; throw err })
          }
          return pagePromise
        }

        function createLazyView(pickName) {
          function ViewLoader(props) {
            const [err, setErr] = React.useState(null)
            const [, setTick] = React.useState(0)
            const load = () => {
              setErr(null)
              loadViews()?.catch(e => setErr(e?.message || t('loadFailed')))
            }
            React.useEffect(() => {
              const onReady = () => setTick(n => n + 1)
              pageListeners.add(onReady)
              if (!viewsObj) load()
              return () => { pageListeners.delete(onReady) }
            }, [])
            const Comp = viewsObj?.[pickName]
            if (Comp) return h(Comp, props)
            return h('div', { className: 'mmc-loading', 'data-error': err ? '' : undefined },
              h('span', { role: err ? 'alert' : 'status' }, err || t('loading')),
              err ? h(Button, { size: 'sm', variant: 'outline', onClick: load }, t('retryLoad')) : null)
          }
          return function LazyMemorialView(props) {
            if (typeof require.syncChunk === 'function') {
              const built = initViews(require.syncChunk('./client.page.js'))
              const Comp = built?.[pickName]
              return Comp ? Comp(props) : null
            }
            const Comp = viewsObj?.[pickName]
            return Comp ? h(Comp, props) : h(ViewLoader, props)
          }
        }

        const LazyInboxPage = createLazyView('InboxPage')
        const LazyConversationView = createLazyView('ConversationMemorialView')
        const LazySettingsSection = createLazyView('SettingsSection')

        function SidebarPendingBadge({ wide, t: stT }) {
          const tr = stT ?? t
          const counts = useSlice(store, countPendingBreakdown, shallowEq)
          React.useEffect(() => {
            if (!store.getSnapshot().loaded && !(typeof document !== 'undefined' && document.hidden)) {
              void store.refresh()
            }
          }, [])
          if (counts.total <= 0) return null
          const tipText = counts.decision > 0 && counts.unread > 0
            ? tf(tr, 'badgeBoth', { d: counts.decision, u: counts.unread })
            : counts.decision > 0
              ? tf(tr, 'badgeDecision', { n: counts.decision })
              : tf(tr, 'badgePending', { n: counts.unread })
          const badge = h('span', {
            className: 'mmc-bd', role: 'img', 'aria-label': tipText,
            'data-wide': wide ? '' : undefined,
          }, counts.total > 99 ? '99+' : String(counts.total))
          return wrapTip(tipText, badge, 'right')
        }

        function SentMemorialChip({ node, interactive, sessionId }) {
          const data = node?.data ?? {}
          const focusSuffix = Array.isArray(data.focusIds) && data.focusIds.length > 0
            ? ` · ${tf(t, 'chipAnnotations', { n: data.focusIds.length })}`
            : ''
          const label = `${t('chipPrefix')} · ${data.title || data.memorialId} v${data.version || 1}${focusSuffix}`
          const activate = () => store.jumpToMemorial({
            memorialId: data.memorialId,
            version: data.version || 1,
            focusIds: data.focusIds ?? [],
            sessionId: sessionId || '',
            viewLabel: t('view'),
          })
          if (ReferenceChip) {
            return h('span', { className: 'mmc-ref-wrap' },
              h(ReferenceChip, {
                label,
                title: t('chipTip'),
                onActivate: interactive === false ? undefined : activate,
              }))
          }
          return h('button', {
            type: 'button',
            className: 'mmc-ref-btn',
            title: t('chipTip'),
            disabled: interactive === false,
            onClick: activate,
          }, h(IconMemorial, { size: 12 }), label)
        }

        const memorialFsEventDef = {
          kind: 'memorial-fs-refresh',
          match(event) {
            if (event?.type === 'turn/start') return { id: String(event.data?.turn ?? 0), role: 'start' }
            if (event?.type === 'tool/call') return { id: String(event.data?.turn ?? 0), role: 'update' }
            if (event?.type === 'tool/result' && event.surfaceOp === 'append') {
              return { id: String(event.data?.turn ?? 0), role: 'update' }
            }
            return null
          },
          start(_context, match) {
            return { turn: match.event.data?.turn ?? 0, calls: new Map() }
          },
          update(context, match) {
            const ev = match.event
            if (ev.type === 'tool/call') {
              const name = ev.data?.name ?? ev.data?.toolName ?? ''
              if (!FS_WRITE_TOOLS.has(name) && name !== 'memorial_submit' && name !== 'memorial_board' && name !== 'mcp__memorial__memorial_submit' && name !== 'mcp__memorial__memorial_board') {
                return context.state
              }
              let parsedArgs = {}
              const rawArgs = ev.data?.arguments ?? ev.data?.args
              if (rawArgs && typeof rawArgs === 'object') parsedArgs = rawArgs
              else if (typeof rawArgs === 'string') {
                try {
                  const obj = JSON.parse(rawArgs)
                  if (obj && typeof obj === 'object' && !Array.isArray(obj)) parsedArgs = obj
                } catch {}
              }
              const calls = new Map(context.state.calls)
              calls.set(String(ev.data?.callId ?? ''), { name, args: parsedArgs })
              return { ...context.state, calls }
            }
            if (ev.type !== 'tool/result') return context.state
            const message = ev.data?.message
            if (message?.isError === true) return context.state
            const callId = String(message?.source?.callId ?? ev.data?.callId ?? '')
            const call = context.state.calls.get(callId)
            if (!call) return context.state
            const content = Array.isArray(message?.content)
              ? message.content.filter(b => b?.type === 'text').map(b => b.text).join('\n')
              : ''
            if (extractToolTouchesMemorial(call.name, call.args, ev.data?.meta, ev.data?.file, content)) {
              markSyncedAndRefresh(callId || `seq:${ev.seq}`, context.sessionId ?? '')
            }
            return context.state
          },
        }

        ctx.inject?.(['uiConversation'], convCtx => {
          if (typeof convCtx.uiConversation?.userText?.register === 'function') {
            convCtx.effect(() => convCtx.uiConversation.userText.register(memorialSentRule), 'memorial: userText rule')
          }
          if (typeof convCtx.uiConversation?.events?.register === 'function') {
            convCtx.effect(() => convCtx.uiConversation.events.register(memorialFsEventDef), 'memorial: fs tool refresh')
          }
        })

        ctx.slots.inject('conversation.user.text.node', () => ctx.slots.register({
          name: 'conversation.user.text.node',
          key: 'memorial',
          priority: 100,
          locale: NS,
          inject: sessionId => ({ sessionId }),
        }, SentMemorialChip))

        function MemorialToolRow({ toolName, phase, block, inspect, sessionId, useDisclosure, t: stT }) {
          const tr = stT ?? t
          const { expanded, toggle } = useDisclosure()
          const settled = phase === 'result' && block && 'kind' in block
          const call = settled ? block.call : block
          let args = {}
          try {
            const parsed = JSON.parse(call?.argsRaw ?? '{}')
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) args = parsed
          } catch {}
          const text = settled && Array.isArray(block.content)
            ? block.content.filter(i => i.type === 'text').map(i => i.text).join('\n')
            : ''
          let payload = null
          if (text) { try { payload = JSON.parse(text) } catch {} }
          const isSubmit = toolName === 'memorial_submit' || toolName === 'mcp__memorial__memorial_submit'
          const isBoard = toolName === 'memorial_board' || toolName === 'mcp__memorial__memorial_board'
          const shouldRefresh = extractToolTouchesMemorial(toolName, args, block?.meta, block?.file, text)
          const st = phase === 'preparing' ? 'preparing'
            : !settled ? 'running'
              : block.error?.code === 'interrupted' ? 'stopped'
                : (block.isError || payload?.ok === false) ? 'error' : 'ok'

          React.useEffect(() => {
            if (!shouldRefresh || st !== 'ok') return
            const cid = call?.id || `${toolName}:${payload?.memorialId ?? ''}:${payload?.version ?? ''}`
            markSyncedAndRefresh(cid, sessionId ?? '')
          }, [shouldRefresh, st, call?.id, toolName, payload?.memorialId, payload?.version, sessionId])

          let summary = ''
          if (st === 'stopped') summary = tr('tvStopped')
          else if (st === 'error') summary = payload?.message || payload?.error || text.split('\n')[0] || ''
          else if (isSubmit) {
            const parts = []
            if (typeof args.title === 'string' && args.title) parts.push(args.title)
            if (typeof payload?.version === 'number') parts.push(tf(tr, 'tvVersion', { v: payload.version }))
            if (payload?.diffStats && (payload.diffStats.added > 0 || payload.diffStats.removed > 0)) {
              parts.push(`+${payload.diffStats.added} -${payload.diffStats.removed}`)
            }
            if (!parts.length && typeof args.summary?.conclusion === 'string') parts.push(args.summary.conclusion.slice(0, 80))
            summary = parts.join(' · ')
          } else if (isBoard) {
            const parts = []
            if (typeof args.action === 'string' && args.action) parts.push(args.action)
            if (typeof args.title === 'string' && args.title) parts.push(args.title)
            else if (typeof payload?.title === 'string' && payload.title) parts.push(payload.title)
            const bc = payload?.boardChanges
            if (bc) {
              const deltas = [
                bc.addedCount > 0 ? `+${bc.addedCount}` : '',
                bc.updatedCount > 0 ? `~${bc.updatedCount}` : '',
                bc.removedCount > 0 ? `-${bc.removedCount}` : '',
              ].filter(Boolean)
              if (deltas.length) parts.push(deltas.join(' '))
            }
            summary = parts.join(' · ')
          } else {
            const parts = []
            if (typeof args.action === 'string' && args.action) parts.push(args.action)
            if (typeof payload?.total === 'number') parts.push(tf(tr, 'tvCount', { n: payload.total }))
            else if (payload?.memorial?.title) parts.push(payload.memorial.title)
            summary = parts.join(' · ')
          }

          const memorialId = payload?.memorialId || payload?.memorial?.id || args.memorialId || null
          const inText = Object.keys(args).length ? JSON.stringify(args, null, 2) : ''
          const outText = payload !== null ? JSON.stringify(payload, null, 2) : text
          const expandable = st !== 'preparing' && Boolean(inText || outText)
          const open = expanded && expandable
          const srStatus = st === 'running' || st === 'preparing' ? tr('tvRunning') : st === 'error' ? tr('tvError') : st === 'stopped' ? tr('tvStopped') : ''

          return h('div', { className: 'mmc-c', 'data-inspect-scope': '', 'data-tool': toolName, 'data-state': st },
            srStatus ? h('span', { className: 'mmc-sr' }, srStatus) : null,
            h(DisclosureRow, {
              icon: isSubmit || isBoard ? h(IconEditOutlineRegular, { size: 16 }) : h(IconMemorial, { size: 16 }),
              title: tr(isSubmit ? 'tvSubmit' : (isBoard ? 'tvBoard' : 'tvRead')),
              running: st === 'preparing' || st === 'running',
              open,
              expandable,
              expandOnRowClick: true,
              keepContentWhenOpen: true,
              onToggle: toggle,
              collapsedContent: st === 'preparing' || !summary ? null : h(React.Fragment, null,
                h('span', { className: 'mmc-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
                h('span', { className: `mmc-sum mmc-e${st === 'error' ? ' is-e' : st === 'stopped' ? ' is-s' : ''}` }, h(TextShimmer, null, summary))),
            },
            open ? h('div', { className: 'mmc-tv-body' },
              memorialId ? h('div', { className: 'mmc-tv-actions' },
                h(Button, {
                  size: 'sm',
                  variant: 'outline',
                  icon: h(IconRightUpOutlineRegular, { size: 13 }),
                  onClick: e => {
                    e?.stopPropagation?.()
                    store.jumpToMemorial({
                      memorialId,
                      version: payload?.version,
                      sessionId: sessionId ?? '',
                      viewLabel: tr('view'),
                    })
                  },
                }, tr('tvOpen')),
                isSubmit && typeof payload?.version === 'number' && payload.version > 1 ? h(Button, {
                  size: 'sm',
                  variant: 'outline',
                  icon: IconFilesDiffOutlineRegular ? h(IconFilesDiffOutlineRegular, { size: 13 }) : null,
                  onClick: e => {
                    e?.stopPropagation?.()
                    store.jumpToMemorial({
                      memorialId,
                      version: payload.version,
                      diffFrom: payload.prevVersion ?? (payload.version - 1),
                      diffTo: payload.version,
                      sessionId: sessionId ?? '',
                      viewLabel: tr('view'),
                    })
                  },
                }, tr('tvViewDiff')) : null) : null,
              isBoard && payload?.boardChanges && (payload.boardChanges.added?.length || payload.boardChanges.updated?.length || payload.boardChanges.removed?.length)
                ? h('div', { className: 'mmc-io' },
                  h('span', { className: 'mmc-t' }, [
                    ...(payload.boardChanges.added ?? []).map(n => `+ ${n}`),
                    ...(payload.boardChanges.updated ?? []).map(n => `~ ${n}`),
                    ...(payload.boardChanges.removed ?? []).map(n => `- ${n}`),
                  ].join('\n')))
                : null,
              h('div', { className: 'mmc-io' },
                inText ? h('div', { className: 'mmc-is' }, h('span', { className: 'mmc-il' }, tr('tvIn')), h('span', { className: 'mmc-t' }, inText)) : null,
                inText && outText ? h('span', { className: 'mmc-idv', 'aria-hidden': true }) : null,
                outText ? h('div', { className: 'mmc-is' }, h('span', { className: 'mmc-il' }, tr('tvOut')), h('span', { className: 'mmc-t', 'data-error': st === 'error' || undefined }, outText)) : null),
              inspect ? (InspectButton
                ? h(InspectButton, { label: tr('tvInspect'), onClick: inspect })
                : h('button', { type: 'button', className: 'mmc-ins', onClick: inspect },
                  h(IconInspectOutlineRegular, { size: 14 }), tr('tvInspect'))) : null) : null))
        }

        ctx.inject?.(['commandUi'], scope => {
          const spec = {
            label: () => t('panel'),
            description: () => t('cmdDesc'),
            icon: IconMemorial,
            available: () => true,
            ui: {
              kind: 'action',
              run: session => {
                const sid = session?.sessionId ?? ''
                const cur = store.getSnapshot()
                const list = cur.state?.memorials ?? []
                const preferredId = sid ? cur.selectedBySession?.[sid] : null
                const hit = (preferredId ? list.find(m => m.id === preferredId) : null)
                  ?? (sid ? list.find(m => m.sessionId === sid) : null)
                store.openPanel(hit?.id ?? null)
              },
            },
          }
          scope.effect(() => {
            try { return scope.commandUi.register({ name: 'memorial', ...spec }) }
            catch (e) {
              if (!String(e?.message ?? e).includes('duplicate contribution')) throw e
              return scope.commandUi.register({ name: 'memorial-inbox', ...spec })
            }
          }, 'memorial: /memorial')
        })

        const resolveConversationStore = () => {
          try {
            return ctx.slots.entries?.('conversation.session')?.[0]?.store
              ?? ctx.slots.entries?.('conversation.session.header')?.[0]?.store
              ?? null
          } catch {
            return null
          }
        }

        function MemorialViewBridge({ sessionId, convActions }) {
          React.useEffect(() => {
            if (!sessionId || !convActions) return undefined
            return store.bindSessionViewActions(sessionId, convActions)
          }, [sessionId, convActions])
          return null
        }

        ctx.slots.inject('conversation.session.header.utilities', () => {
          const convStore = resolveConversationStore()
          if (!convStore) return () => {}
          store.registerViewBridge(true)
          const disposeSlot = ctx.slots.register({
            name: 'conversation.session.header.utilities',
            id: `${PANEL_ID}-view-bridge`,
            order: 999,
            store: convStore,
            inject: (sessionId, actions) => ({ sessionId, convActions: actions }),
          }, MemorialViewBridge)
          return () => {
            store.registerViewBridge(false)
            disposeSlot?.()
          }
        })

        for (const key of ['memorial_submit', 'memorial_read', 'memorial_board', 'mcp__memorial__memorial_submit', 'mcp__memorial__memorial_read', 'mcp__memorial__memorial_board']) {
          ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
            name: 'tool.call.toolview',
            key,
            locale: NS,
            priority: -10,
            inject: sessionId => ({ sessionId }),
          }, MemorialToolRow))
        }

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 36,
          locale: NS,
          label: () => t('panel'),
        }, ({ size }) => h(IconMemorial, { size: size ?? 16 })))

        ctx.slots.inject('sidebar.panellist.trailing', () => ctx.slots.register({
          name: 'sidebar.panellist.trailing',
          id: PANEL_ID,
          locale: NS,
        }, SidebarPendingBadge))

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
        }, LazyInboxPage))

        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view',
          id: VIEW_ID,
          order: 5,
          locale: NS,
          label: () => t('view'),
          inject: sessionId => ({ sessionId }),
        }, LazyConversationView))

        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: PANEL_ID,
          order: 149,
          locale: NS,
          label: () => t('panel'),
        }, LazySettingsSection))

        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: PANEL_ID,
        }, ({ size = 16 }) => h(IconMemorial, { size })))
      },
      _internal: { createMemorialStore, countPendingBreakdown, IconMemorial, memorialSentRule, extractToolTouchesMemorial, getDshFsEventsBus },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.mmc-c{display:flex;flex-direction:column;min-width:0}
.mmc-e{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.mmc-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.mmc-loading{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:24px;font-size:13px;color:var(--dsw-alias-label-secondary)}
.mmc-loading[data-error]{color:var(--dsw-alias-state-error-primary)}
.mmc-ref-wrap{display:inline-flex;vertical-align:middle}
.mmc-ref-btn{display:inline-flex;align-items:center;gap:5px;padding:1px 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer}
.mmc-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:50%;background:var(--dsw-alias-label-caption)}
.mmc-sum{flex:1 1 auto;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.mmc-sum.is-e,.mmc-t[data-error]{color:var(--dsw-alias-state-error-primary)}
.mmc-sum.is-s{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.mmc-tv-body{display:flex;flex-direction:column;gap:6px;margin:4px 0 4px 4px;min-width:0}
.mmc-tv-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.mmc-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}
.mmc-is{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto}
.mmc-is::-webkit-scrollbar{width:6px;height:6px}
.mmc-is::-webkit-scrollbar-track{margin:6px 0;background:transparent}
.mmc-is::-webkit-scrollbar-thumb{border-radius:999px;background:var(--dsw-alias-border-l2)}
.mmc-idv{grid-column:1/-1;height:.5px;background:var(--dsw-alias-border-l2)}
.mmc-il{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}
.mmc-t{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}
.mmc-ins{display:inline-flex;align-items:center;gap:4px;align-self:flex-start;height:24px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer;transition:opacity 120ms,background-color 120ms,color 120ms}
@media (prefers-reduced-motion:reduce){.mmc-ins{transition:none}}
@media (hover:hover){.mmc-ins{opacity:0}[data-inspect-scope]:hover .mmc-ins,[data-inspect-scope]:focus-within .mmc-ins,.mmc-ins:focus-visible{opacity:1}.mmc-ins:hover,.mmc-ref-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.mmc-ins:focus-visible,.mmc-ref-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.mmc-bd{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 5px;border-radius:999px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-weight:500;font-size:11px;line-height:1;font-variant-numeric:tabular-nums}
.mmc-bd:not([data-wide]){min-width:14px;height:14px;padding:0 3px;font-size:9.5px}
` },
    },
  }),
})
