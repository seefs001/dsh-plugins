window.__ModuleLoader__.load({
  id: 'dsh-prompt-shortcut',
  factory(require) {
    const React = require('react')
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const {
      Modal,
      Button,
      DiffBlock,
      Input,
      Tooltip,
      diffTotals,
      focusWithoutRing,
      IconSearchOutlineRegular,
      IconPlusOutlineRegular,
      IconEditOutlineRegular,
      IconTrashOutlineRegular,
      IconCloseOutlineRegular,
      IconEllipsisOutlineRegular,
      IconPinOutlineRegular,
      IconListPenOutlineRegular,
      IconUploadOutlineRegular,
      IconDownloadOutlineRegular,
      IconWarningTriangleOutlineRegular,
    } = prim
    const { createElement: h, useState, useRef, useLayoutEffect, useEffect, useId } = React
    const NS = 'prompt-shortcut'
    const KEY = 'dsh-prompt-shortcut:library:v1'
    const SAMPLE_HIDDEN_KEY = 'dsh-prompt-shortcut:sample-hidden:v1'
    const MIGRATED_KEY = 'dsh-prompt-shortcut:migrated:v1'
    const CHANNEL_NAME = 'dsh-prompt-shortcut-sync'
    const OPEN_EVENT = 'dsh-prompt-shortcut:open'

    const dicts = {
      zh: {
        title: '常用片段', new: '新建', edit: '编辑片段', close: '关闭', search: '搜索名称或正文', clear: '清除搜索',
        pinned: '置顶', recent: '最近使用', yours: '我的片段', more: '更多：{title}', pin: '置顶', unpin: '取消置顶',
        remove: '删除', removeConfirm: '确认删除「{title}」？', removeConfirmDesc: '删除后可在当前面板底部点击「撤销」恢复。', confirmRemove: '确认删除', removed: '已删除「{title}」。', undo: '撤销', save: '保存片段', cancel: '取消',
        name: '名称', nameHint: '默认使用正文首句', body: '片段正文', bodyHint: '写下你经常会说的话…',
        first: '写下我的第一条', fromDraft: '把这段话存下来', fromDraftShort: '从当前草稿保存', empty: '有些话不用每次重写。',
        removeSample: '移除示例', sampleRemoved: '已移除示例。', sample: '示例 · 点一下试试', sampleTitle: '先说结论', sampleBody: '先告诉我该不该改，再解释最重要的原因。',
        noMatches: '没找到匹配的片段。', insert: '插入光标处', replace: '替换选中文字', noSend: '不会自动发送',
        synced: '保存在本机 DSH Host（跨浏览器同步），不包含附件。',
        local: 'Host 存储不可用，当前仅保存在此浏览器。',
        failed: '无法读写片段，请稍后重试。',
        changed: '草稿已变化或暂不可编辑。请关闭面板，重新定位光标后再试。', missing: '这条片段已被移除，请重新打开面板。',
        shortcutHint: '↑ ↓ 选择 · Enter 插入', replaceHint: '↑ ↓ 选择 · Enter 替换选中文字', saved: '已保存「{title}」。',
        exportBtn: '导出', importBtn: '导入', imported: '已导入 {n} 条片段。', importedPartial: '已导入 {added} 条片段，跳过 {skipped} 条重复项。', importedNone: '未导入新片段（跳过 {skipped} 条重复项）。', importFailed: '导入文件格式无效。',
        diffShow: '改动对比', diffHide: '收起对比', diffCode: '差异', diffCopy: '复制', diffCopied: '已复制', diffWrap: '换行', diffUnwrap: '不换行',
        diffCollapse: '收起', diffExpand: '展开其余 {n} 行', diffCollapseAria: '收起差异', diffExpandAria: '展开其余 {n} 行',
        conflictBanner: '此片段在你编辑期间已在别处更新，保存将会覆盖最新内容。',
        conflictDeleted: '此片段在你编辑期间已被删除，保存将重新创建。',
        loadLatest: '载入最新',
        overwriteTitle: '覆盖外部最新修改？',
        overwriteDesc: '此片段在你开始编辑后已在别处更新。确认覆盖将会丢失外部修改。',
        overwriteConfirm: '覆盖并保存',
        diffLatestToDraft: '最新已保存 → 当前编辑',
        loading: '正在加载片段…',
        cmdDesc: '打开常用片段面板并插入到光标处',
      },
      en: {
        title: 'Prompt shortcuts', new: 'New', edit: 'Edit snippet', close: 'Close', search: 'Search names or text', clear: 'Clear search',
        pinned: 'Pinned', recent: 'Recently used', yours: 'My snippets', more: 'More: {title}', pin: 'Pin', unpin: 'Unpin',
        remove: 'Delete', removeConfirm: 'Delete “{title}”?', removeConfirmDesc: 'You can restore it using Undo at the bottom of this panel.', confirmRemove: 'Confirm delete', removed: 'Deleted “{title}”.', undo: 'Undo', save: 'Save snippet', cancel: 'Cancel',
        name: 'Name', nameHint: 'Defaults to the first sentence', body: 'Snippet text', bodyHint: 'Something you often say…',
        first: 'Write my first snippet', fromDraft: 'Save this draft as a snippet', fromDraftShort: 'Save from draft', empty: 'Keep a phrase for next time.',
        removeSample: 'Remove example', sampleRemoved: 'Example removed.', sample: 'Example · try it', sampleTitle: 'Start with the conclusion', sampleBody: 'Tell me whether to make the change, then explain the most important reason.',
        noMatches: 'No matching snippets.', insert: 'Insert at cursor', replace: 'Replace selected text', noSend: 'Nothing is sent',
        synced: 'Saved on this DSH Host (synced across browsers), without attachments.',
        local: 'Host storage unavailable; saved only in this browser.',
        failed: 'Could not read or save snippets. Please try again.',
        changed: 'The draft changed or is busy. Close this panel, place the cursor, then try again.', missing: 'This snippet was removed. Reopen the panel to refresh.',
        shortcutHint: '↑ ↓ choose · Enter to insert', replaceHint: '↑ ↓ choose · Enter to replace selection', saved: 'Saved “{title}”.',
        exportBtn: 'Export', importBtn: 'Import', imported: 'Imported {n} snippets.', importedPartial: 'Imported {added} snippets, skipped {skipped} duplicates.', importedNone: 'No new snippets imported ({skipped} duplicates skipped).', importFailed: 'Invalid snippet JSON file.',
        diffShow: 'Diff', diffHide: 'Hide diff', diffCode: 'Diff', diffCopy: 'Copy', diffCopied: 'Copied', diffWrap: 'Wrap', diffUnwrap: 'Unwrap',
        diffCollapse: 'Collapse', diffExpand: 'Show {n} more lines', diffCollapseAria: 'Collapse diff', diffExpandAria: 'Expand {n} more lines',
        conflictBanner: 'This snippet changed elsewhere while you were editing. Saving will overwrite it.',
        conflictDeleted: 'This snippet was deleted elsewhere while you were editing. Saving will recreate it.',
        loadLatest: 'Load latest',
        overwriteTitle: 'Overwrite newer changes?',
        overwriteDesc: 'This snippet was modified elsewhere after you started editing. Overwriting will replace those changes.',
        overwriteConfirm: 'Overwrite & save',
        diffLatestToDraft: 'Latest saved → Your draft',
        loading: 'Loading snippets…',
        cmdDesc: 'Open Prompt shortcuts and insert at cursor',
      },
    }


    function readLocalLibrary() {
      try {
        const rows = JSON.parse(localStorage.getItem(KEY) ?? '[]')
        if (!Array.isArray(rows)) return []
        return rows.filter(r => r && typeof r.id === 'string' && typeof r.title === 'string' && typeof r.body === 'string')
      } catch {
        return []
      }
    }

    function writeLocalLibrary(items, sampleHidden) {
      try {
        localStorage.setItem(KEY, JSON.stringify(items))
        if (sampleHidden) localStorage.setItem(SAMPLE_HIDDEN_KEY, '1')
        else localStorage.removeItem(SAMPLE_HIDDEN_KEY)
      } catch {}
    }

    function makeId() {
      return Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('')
    }

    function groupRows(rows, query) {
      const q = query.trim().toLocaleLowerCase()
      const matches = rows.filter(r => !q || `${r.title}\n${r.body}`.toLocaleLowerCase().includes(q))
      return [
        ['pinned', matches.filter(r => r.pinnedAt).toSorted((a, b) => a.pinnedAt - b.pinnedAt)],
        ['recent', matches.filter(r => !r.pinnedAt && r.usedAt).toSorted((a, b) => b.usedAt - a.usedAt)],
        ['yours', matches.filter(r => !r.pinnedAt && !r.usedAt)],
      ].filter(([, list]) => list.length)
    }

    function suggestTitle(body) {
      const first = body.trim().split(/[\n。！？!?]|\.\s/u, 1)[0]
      return Array.from(first || body.trim()).slice(0, 40).join('')
    }

    function normalizeText(value) {
      return String(value ?? '').replace(/\s+/g, ' ').trim()
    }

    function buildSnippetDiffs(oldTitle, oldBody, newTitle, newBody, snippetId) {
      const diffs = []
      const stem = snippetId || 'snippet'
      if ((oldTitle ?? '') !== (newTitle ?? '')) {
        diffs.push({ path: `${stem}.title`, oldText: oldTitle ?? '', newText: newTitle ?? '' })
      }
      if ((oldBody ?? '') !== (newBody ?? '')) {
        diffs.push({ path: `${stem}.md`, oldText: oldBody ?? '', newText: newBody ?? '' })
      }
      return diffs
    }

    function calcDiffTotals(diffs) {
      if (!diffs?.length || typeof diffTotals !== 'function') return null
      const tot = diffTotals(diffs)
      return { added: tot?.added ?? tot?.additions ?? 0, removed: tot?.removed ?? tot?.deletions ?? 0 }
    }

    function Tip({ label, side = 'top', disabled = false, children }) {
      if (Tooltip) return h(Tooltip, { label, side, portal: true, disabled }, children)
      return children
    }

    function renderBtn({ variant = 'ghost', size = 'sm', icon, ...rest }, ...children) {
      if (Button) return h(Button, { variant, size, icon, ...rest }, ...children)
      return h('button', { type: 'button', ...rest }, icon, ...children)
    }

    function renderInput({ icon, className, ...rest }) {
      if (Input) return h(Input, { icon, className, ...rest })
      return h('input', { className, ...rest })
    }

    function SnippetIcon({ size = 14 }) {
      if (IconListPenOutlineRegular) return h(IconListPenOutlineRegular, { size })
      return h('svg', { width: size, height: size, viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round', strokeLinecap: 'round', 'aria-hidden': true },
        h('path', { d: 'M5 3h10v14l-5-3-5 3z' }))
    }
    function SearchIcon({ size = 14 }) {
      if (IconSearchOutlineRegular) return h(IconSearchOutlineRegular, { size })
      return null
    }
    function PlusIcon({ size = 14 }) {
      if (IconPlusOutlineRegular) return h(IconPlusOutlineRegular, { size })
      return null
    }
    function EditIcon({ size = 14 }) {
      if (IconEditOutlineRegular) return h(IconEditOutlineRegular, { size })
      return null
    }
    function TrashIcon({ size = 14 }) {
      if (IconTrashOutlineRegular) return h(IconTrashOutlineRegular, { size })
      return null
    }
    function CloseIcon({ size = 14 }) {
      if (IconCloseOutlineRegular) return h(IconCloseOutlineRegular, { size })
      return null
    }
    function MoreIcon({ size = 14 }) {
      if (IconEllipsisOutlineRegular) return h(IconEllipsisOutlineRegular, { size })
      return null
    }
    function PinIcon({ size = 13 }) {
      if (IconPinOutlineRegular) return h(IconPinOutlineRegular, { size })
      return null
    }

    function dismissComposerMenus(el) {
      if (typeof document === 'undefined' || typeof KeyboardEvent !== 'function') return
      const card = el?.closest?.('[data-composer-card]') ?? null
      const dispatchEsc = target => {
        target?.dispatchEvent?.(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }))
      }
      if (document.querySelector('.mh-menu')) dispatchEsc(el ?? card ?? document)
      const modelMenu = document.querySelector('[data-model-menu]')
      if (modelMenu) dispatchEsc(modelMenu)
      else if (card?.querySelector('[role="listbox"]:not(.mh-viewport):not(.mh-menu), [role="menu"]')) dispatchEsc(card)
    }
    function ExportIcon({ size = 13 }) {
      if (IconDownloadOutlineRegular) return h(IconDownloadOutlineRegular, { size })
      return null
    }
    function ImportIcon({ size = 13 }) {
      if (IconUploadOutlineRegular) return h(IconUploadOutlineRegular, { size })
      return null
    }

    async function hostGetState() {
      const res = await fetch('prompt-shortcut/state', { cache: 'no-store' })
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      return res.json()
    }

    async function hostOp(payload) {
      const res = await fetch('prompt-shortcut/op', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = await res.json().catch(() => null)
      if (!res.ok) throw new Error(data?.message || `HTTP ${res.status}`)
      return data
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

    function matchSnippetByTarget(rows, target) {
      if (!target || !Array.isArray(rows) || rows.length === 0) return null
      const exact = rows.find(r => r.id === target)
      if (exact) return exact
      const lower = target.toLowerCase()
      const byLower = rows.find(r => typeof r.id === 'string' && r.id.toLowerCase() === lower)
      if (byLower) return byLower
      const stem = lower.replace(/-[0-9a-f]{8}$/, '')
      return rows.find(r => {
        if (typeof r.id !== 'string') return false
        const norm = r.id.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^[^a-zA-Z0-9]+|[-._]+$/g, '').toLowerCase()
        return norm === lower || (stem && norm === stem)
      }) ?? null
    }

    function Panel({ t, span, focusSnippetId, focusSeq, useInput, inputActions, dismiss }) {
      const primary = useRef(null)
      const bodyField = useRef(null)
      const fileInput = useRef(null)
      const cancelConfirmRef = useRef(null)
      const rowRefs = useRef(new Map())
      const moreRefs = useRef(new Map())
      const didInitialFocusRef = useRef(false)
      const channelRef = useRef(null)
      const aliveRef = useRef(true)
      const insertFrameRef = useRef(0)
      const formId = useId()
      const [modalOpen, setModalOpen] = useState(true)
      const [highlight, setHighlight] = useState(null)
      const draft = useInput(s => s.draft)
      const [rows, setRows] = useState(null)
      const [hostSynced, setHostSynced] = useState(true)
      const [error, setError] = useState('')
      const [query, setQuery] = useState('')
      const [form, setForm] = useState(null)
      const [more, setMore] = useState(null)
      const [confirmRemove, setConfirmRemove] = useState(null)
      const [confirmOverwrite, setConfirmOverwrite] = useState(false)
      const [deleted, setDeleted] = useState(null)
      const [sampleHidden, setSampleHidden] = useState(false)
      const [saved, setSaved] = useState('')
      const [statusMsg, setStatusMsg] = useState('')
      const editing = form !== null
      const ready = rows !== null
      const hasItems = Boolean(rows?.length)
      const replace = span.start !== span.end
      const insertLabel = t(replace ? 'replace' : 'insert')
      const sample = { title: t('sampleTitle'), body: t('sampleBody') }
      const groups = groupRows(rows ?? [], query)
      const visible = groups.flatMap(([, list]) => list)
      const active = visible.find(row => row.id === highlight) ?? visible[0]

      const broadcastState = (items, hidden) => {
        const ch = channelRef.current
        if (!ch) return
        try { BroadcastChannel.prototype.postMessage.call(ch, { items, sampleHidden: hidden }) } catch {}
      }

      const applySyncedState = (data, share = false) => {
        const nextItems = Array.isArray(data?.items) ? data.items : []
        const nextHidden = Boolean(data?.sampleHidden)
        if (share) broadcastState(nextItems, nextHidden)
        if (!aliveRef.current) return
        setRows(nextItems)
        setSampleHidden(nextHidden)
        setError('')
      }

      useLayoutEffect(() => {
        aliveRef.current = true
        const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(CHANNEL_NAME) : null
        channelRef.current = channel
        const onMsg = event => {
          if (!aliveRef.current || !event?.data) return
          applySyncedState(event.data, false)
        }
        channel?.addEventListener('message', onMsg)

        async function load() {
          try {
            let state = await hostGetState()
            if (!aliveRef.current) return
            const localItems = readLocalLibrary()
            const localHidden = localStorage.getItem(SAMPLE_HIDDEN_KEY) === '1'
            const alreadyMigrated = localStorage.getItem(MIGRATED_KEY) === '1'
            if (!alreadyMigrated && (localItems.length > 0 || localHidden) && (state.items?.length ?? 0) === 0) {
              state = await hostOp({ action: 'import', items: localItems, sampleHidden: localHidden })
              try { localStorage.setItem(MIGRATED_KEY, '1') } catch {}
            } else if (!alreadyMigrated && (state.items?.length ?? 0) > 0) {
              try { localStorage.setItem(MIGRATED_KEY, '1') } catch {}
            }
            if (!aliveRef.current) return
            setHostSynced(true)
            applySyncedState(state, false)
          } catch {
            if (!aliveRef.current) return
            setHostSynced(false)
            setSampleHidden(localStorage.getItem(SAMPLE_HIDDEN_KEY) === '1')
            setRows(readLocalLibrary())
          }
        }

        void load()
        return () => {
          aliveRef.current = false
          if (insertFrameRef.current) {
            cancelAnimationFrame(insertFrameRef.current)
            insertFrameRef.current = 0
          }
          channel?.removeEventListener('message', onMsg)
          try { channel?.close() } catch {}
          channelRef.current = null
        }
      }, [])

      useEffect(() => {
        if (!hostSynced) return undefined
        const hub = getDshFsEventsBus()
        if (!hub) return undefined
        let refreshTimer = null
        let inFlight = false
        let queued = false

        const runRefresh = async () => {
          if (!aliveRef.current || inFlight) {
            queued = true
            return
          }
          inFlight = true
          queued = false
          try {
            const state = await hostGetState()
            if (!aliveRef.current) return
            applySyncedState(state, false)
          } catch {
          } finally {
            inFlight = false
            if (queued && aliveRef.current) {
              queued = false
              scheduleRefresh()
            }
          }
        }

        const scheduleRefresh = () => {
          if (!aliveRef.current) return
          if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return
          if (refreshTimer) clearTimeout(refreshTimer)
          refreshTimer = setTimeout(() => {
            refreshTimer = null
            void runRefresh()
          }, 120)
        }

        const unsub = hub.subscribe('snippets', scheduleRefresh)
        const onVisible = () => {
          if (document.visibilityState === 'visible') scheduleRefresh()
        }
        if (typeof document !== 'undefined') {
          document.addEventListener('visibilitychange', onVisible)
        }
        return () => {
          unsub()
          if (typeof document !== 'undefined') {
            document.removeEventListener('visibilitychange', onVisible)
          }
          if (refreshTimer) {
            clearTimeout(refreshTimer)
            refreshTimer = null
          }
        }
      }, [hostSynced])

      const handledFocusRef = useRef(0)
      useEffect(() => {
        if (!focusSnippetId || !focusSeq || handledFocusRef.current === focusSeq || !ready) return
        const hit = matchSnippetByTarget(rows, focusSnippetId)
        if (!hit) return
        handledFocusRef.current = focusSeq
        setQuery('')
        setForm(null)
        setHighlight(hit.id)
        setMore(hit.id)
        requestAnimationFrame(() => {
          const el = rowRefs.current.get(hit.id)
          el?.scrollIntoView?.({ block: 'nearest' })
          el?.focus?.({ preventScroll: true })
        })
      }, [focusSnippetId, focusSeq, ready, rows])

      const focusQuiet = el => {
        if (!el) return
        if (typeof focusWithoutRing === 'function') focusWithoutRing(el, { preventScroll: true })
        else el.focus?.({ preventScroll: true })
      }
      const closeConfirmRemove = (rowId = confirmRemove) => {
        setConfirmRemove(null)
        if (!rowId) return
        const restore = () => {
          const btn = moreRefs.current.get(rowId)
          if (btn?.isConnected) focusQuiet(btn)
        }
        if (typeof requestAnimationFrame === 'function') requestAnimationFrame(restore)
        else restore()
      }
      const prevEditingRef = useRef(editing)
      useLayoutEffect(() => {
        const switchedToEditor = editing && !prevEditingRef.current
        const switchedFromEditor = !editing && prevEditingRef.current
        prevEditingRef.current = editing
        if (!ready || !modalOpen || focusSnippetId) return
        if (switchedToEditor) {
          focusQuiet(bodyField.current)
          return
        }
        if (switchedFromEditor) {
          focusQuiet(primary.current)
          return
        }
        if (didInitialFocusRef.current) return
        const target = editing ? bodyField.current : primary.current
        if (!target) return
        didInitialFocusRef.current = true
        const dialog = target.closest?.('[role="dialog"]')
        const activeEl = typeof document !== 'undefined' ? document.activeElement : null
        const alreadyInside = Boolean(dialog && activeEl instanceof HTMLElement && activeEl !== dialog && dialog.contains(activeEl))
        if (!alreadyInside) focusQuiet(target)
      }, [editing, hasItems, modalOpen, ready, focusSnippetId])

      useEffect(() => {
        if (!saved) return undefined
        const timer = setTimeout(() => setSaved(''), 3000)
        return () => clearTimeout(timer)
      }, [saved])

      useEffect(() => {
        if (!statusMsg) return undefined
        const timer = setTimeout(() => setStatusMsg(''), 3000)
        return () => clearTimeout(timer)
      }, [statusMsg])

      useEffect(() => {
        if (!Modal && confirmRemove) cancelConfirmRef.current?.focus()
      }, [confirmRemove])

      useEffect(() => {
        if (confirmRemove && (more !== confirmRemove || !(rows ?? []).some(r => r.id === confirmRemove))) {
          setConfirmRemove(null)
        }
      }, [confirmRemove, more, rows])

      useEffect(() => {
        if (Modal || !confirmRemove) return undefined
        const onKey = e => {
          if (e.isComposing || e.keyCode === 229) return
          if (e.key === 'Escape') {
            e.preventDefault()
            e.stopPropagation()
            e.stopImmediatePropagation()
            closeConfirmRemove(confirmRemove)
          }
        }
        window.addEventListener('keydown', onKey, true)
        return () => window.removeEventListener('keydown', onKey, true)
      }, [confirmRemove])

      async function mutate(payload, localTransform) {
        if (aliveRef.current) {
          setSaved('')
          setStatusMsg('')
        }
        if (hostSynced) {
          try {
            const next = await hostOp(payload)
            applySyncedState(next, true)
            return next
          } catch {
            if (aliveRef.current) setError('failed')
            return null
          }
        }
        try {
          const current = rows ?? readLocalLibrary()
          const next = localTransform(current, sampleHidden)
          if (!next) { if (aliveRef.current) setError('missing'); return null }
          writeLocalLibrary(next.items, next.sampleHidden)
          applySyncedState(next, true)
          return next
        } catch {
          if (aliveRef.current) setError('failed')
          return null
        }
      }

      function begin(row, text = '') {
        setMore(null); setConfirmRemove(null); setConfirmOverwrite(false); setSaved(''); setStatusMsg(''); setError('')
        setForm({
          id: row?.id,
          title: row?.title ?? null,
          body: row?.body ?? text,
          baseTitle: row?.id ? (row.title ?? '') : null,
          baseBody: row?.id ? (row.body ?? '') : null,
          baseUpdatedAt: row?.id ? (row.updatedAt ?? 0) : 0,
          showDiff: false,
        })
      }

      const liveRow = editing && form.id ? (rows ?? []).find(r => r.id === form.id) ?? null : null
      const externalChanged = Boolean(
        editing && form.id && liveRow
        && (liveRow.title !== form.baseTitle || liveRow.body !== form.baseBody || (liveRow.updatedAt ?? 0) !== (form.baseUpdatedAt ?? 0)),
      )
      const externalDeleted = Boolean(editing && form.id && ready && !liveRow)
      const effectiveDraftTitle = editing ? (form.title?.trim() || suggestTitle(form.body)) : ''
      const baseDiffs = editing && form.id
        ? buildSnippetDiffs(form.baseTitle ?? '', form.baseBody ?? '', effectiveDraftTitle, form.body, form.id)
        : []
      const conflictDiffs = externalChanged && liveRow
        ? buildSnippetDiffs(liveRow.title ?? '', liveRow.body ?? '', effectiveDraftTitle, form.body, form.id)
        : []
      const baseTotals = calcDiffTotals(baseDiffs)
      const diffLabels = {
        codeLabel: t('diffCode'),
        wrapLabel: t('diffWrap'),
        unwrapLabel: t('diffUnwrap'),
        copy: t('diffCopy'),
        copied: t('diffCopied'),
        collapseAria: t('diffCollapseAria'),
        expandAria: n => t('diffExpandAria', { n }),
        collapse: t('diffCollapse'),
        expand: n => t('diffExpand', { n }),
      }

      function loadLatestIntoForm() {
        if (!liveRow) return
        setConfirmOverwrite(false)
        setForm({
          id: liveRow.id,
          title: liveRow.title,
          body: liveRow.body,
          baseTitle: liveRow.title,
          baseBody: liveRow.body,
          baseUpdatedAt: liveRow.updatedAt ?? 0,
          showDiff: false,
        })
      }

      async function persistSave() {
        const title = form.title?.trim() || suggestTitle(form.body)
        if (!title || !form.body.trim()) return
        const body = form.body
        const item = { id: form.id || makeId(), title, body, pinnedAt: 0, usedAt: 0 }
        const ok = await mutate(
          { action: 'upsert', item },
          (items, hidden) => {
            const exists = items.some(r => r.id === item.id)
            return {
              items: exists ? items.map(r => (r.id === item.id ? { ...r, title, body } : r)) : [item, ...items],
              sampleHidden: hidden,
            }
          },
        )
        if (ok) { setConfirmOverwrite(false); setForm(null); setQuery(''); setSaved(title) }
      }

      async function save(e) {
        e?.preventDefault?.()
        const title = form.title?.trim() || suggestTitle(form.body)
        if (!title || !form.body.trim()) return
        if (externalChanged && !confirmOverwrite) {
          setConfirmOverwrite(true)
          return
        }
        await persistSave()
      }

      function insert(row) {
        setModalOpen(false)
        if (insertFrameRef.current) cancelAnimationFrame(insertFrameRef.current)
        insertFrameRef.current = requestAnimationFrame(() => {
          insertFrameRef.current = 0
          if (!aliveRef.current) return
          if (!inputActions.insertText(row.body, span)) {
            setModalOpen(true)
            setError('changed')
            return
          }
          if (row.id) {
            void mutate(
              { action: 'touch', id: row.id },
              (items, hidden) => ({ items: items.map(r => (r.id === row.id ? { ...r, usedAt: Date.now() } : r)), sampleHidden: hidden }),
            )
          }
          dismiss()
        })
      }

      async function remove(row) {
        const index = (rows ?? []).findIndex(r => r.id === row.id)
        if (index < 0) { setConfirmRemove(null); setError('missing'); return }
        const ok = await mutate(
          { action: 'remove', id: row.id },
          (items, hidden) => ({ items: items.filter(r => r.id !== row.id), sampleHidden: hidden }),
        )
        if (ok) { setConfirmRemove(null); setDeleted({ row, index }); setMore(null); primary.current?.focus() }
      }

      async function hideSample(hidden) {
        const ok = await mutate(
          { action: 'sample', hidden },
          items => ({ items, sampleHidden: hidden }),
        )
        if (ok) {
          setDeleted(hidden ? { sample: true } : null)
          primary.current?.focus()
        }
      }

      async function undoDelete() {
        if (deleted.sample) { await hideSample(false); return }
        const { row, index } = deleted
        const ok = await mutate(
          { action: 'restore', item: row, index },
          (items, hidden) => ({
            items: items.some(r => r.id === row.id) ? items : items.toSpliced(Math.min(index, items.length), 0, row),
            sampleHidden: hidden,
          }),
        )
        if (ok) { setDeleted(null); setQuery(''); primary.current?.focus() }
      }

      function exportJson() {
        const payload = JSON.stringify({ version: 1, items: rows ?? [] }, null, 2)
        const blob = new Blob([payload], { type: 'application/json;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'dsh-prompt-shortcuts.json'
        document.body.append(a)
        a.click()
        a.remove()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
      }

      async function handleImportFile(event) {
        const file = event.target.files?.[0]
        event.target.value = ''
        if (!file) return
        try {
          const parsed = JSON.parse(await file.text())
          const rawList = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.items) ? parsed.items : null
          if (!rawList) throw new Error('invalid')
          const incoming = rawList
            .filter(r => r && typeof r.body === 'string' && r.body.trim())
            .map(r => ({
              id: typeof r.id === 'string' && r.id.trim() ? r.id.trim() : makeId(),
              title: typeof r.title === 'string' && r.title.trim() ? r.title.trim() : suggestTitle(r.body),
              body: r.body,
              pinnedAt: Number.isSafeInteger(r.pinnedAt) ? r.pinnedAt : 0,
              usedAt: Number.isSafeInteger(r.usedAt) ? r.usedAt : 0,
            }))
          if (incoming.length === 0) throw new Error('empty')
          const res = await mutate(
            { action: 'import', items: incoming },
            (items, hidden) => {
              const seen = new Set(items.map(r => r.id))
              const toAdd = []
              let skipped = 0
              for (const item of incoming) {
                if (seen.has(item.id)) { skipped += 1; continue }
                seen.add(item.id)
                toAdd.push(item)
              }
              return { items: [...items, ...toAdd], sampleHidden: hidden, added: toAdd.length, skipped }
            },
          )
          if (res) {
            const added = Number.isInteger(res.added) ? res.added : incoming.length
            const skipped = Number.isInteger(res.skipped) ? res.skipped : 0
            if (added > 0 && skipped > 0) setStatusMsg(t('importedPartial', { added, skipped }))
            else if (added === 0 && skipped > 0) setStatusMsg(t('importedNone', { skipped }))
            else setStatusMsg(t('imported', { n: added }))
          }
        } catch {
          setError('importFailed')
        }
      }

      function onListKey(e) {
        if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229 || !active) return
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault(); e.stopPropagation()
          setConfirmRemove(null)
          const next = (visible.indexOf(active) + (e.key === 'ArrowDown' ? 1 : -1) + visible.length) % visible.length
          rowRefs.current.get(visible[next].id)?.focus()
        } else if (e.key === 'Enter') {
          e.preventDefault(); e.stopPropagation(); insert(active)
        }
      }

      function renderRow(row, example = false) {
        const normTitle = normalizeText(row.title)
        const normBody = normalizeText(row.body)
        const preview = normBody && normBody !== normTitle ? normBody : ''
        return h('div', { key: row.id || 'example' },
          h('div', {
            className: 'ps-item',
            'data-active': !example && row === active || undefined,
            onPointerMove: e => { if (!example && e.pointerType === 'mouse' && row.id !== highlight) setHighlight(row.id) },
            onFocus: () => { if (!example) setHighlight(row.id) },
          },
          h(Tip, { label: `${insertLabel}: ${row.title}`, side: 'top' },
            h('button', {
              type: 'button',
              className: 'ps-row',
              'aria-label': `${insertLabel}: ${row.title}${preview ? `. ${preview}` : ''}`,
              ref: el => { if (el) rowRefs.current.set(row.id, el); else rowRefs.current.delete(row.id) },
              onClick: () => insert(row),
              onKeyDown: example ? undefined : onListKey,
            },
            h('span', { className: 'ps-row-icon', 'aria-hidden': true }, row.pinnedAt ? h(PinIcon, { size: 13 }) : h(SnippetIcon, { size: 13 })),
            h('span', { className: 'ps-row-text' }, h('strong', null, row.title), preview && h('small', null, preview)))),
          example
            ? renderBtn({ variant: 'ghost', size: 'sm', icon: h(CloseIcon, { size: 13 }), onClick: () => void hideSample(true) }, t('removeSample'))
            : h(Tip, { label: t('more', { title: row.title }), side: 'top' },
              renderBtn({
                ref: el => { if (el) moreRefs.current.set(row.id, el); else moreRefs.current.delete(row.id) },
                variant: 'ghost', size: 'sm', className: 'ps-more',
                'aria-label': t('more', { title: row.title }), 'aria-expanded': more === row.id,
                onClick: () => { setConfirmRemove(null); setMore(more === row.id ? null : row.id) },
              }, h(MoreIcon, { size: 14 })))),
          !example && more === row.id && (!Modal && confirmRemove === row.id
            ? h('div', { className: 'ps-actions ps-confirm', role: 'group', 'aria-label': t('removeConfirm', { title: row.title }) },
              h('span', { className: 'ps-confirm-text' }, t('removeConfirm', { title: row.title })),
              h('div', { className: 'ps-confirm-btns' },
                renderBtn({ ref: cancelConfirmRef, variant: 'outline', size: 'sm', onClick: () => closeConfirmRemove(row.id) }, t('cancel')),
                renderBtn({ variant: 'primary', size: 'sm', className: 'ps-danger-fill', onClick: () => void remove(row) }, t('confirmRemove'))))
            : h('div', { className: 'ps-actions' },
              renderBtn({
                variant: 'ghost', size: 'sm', icon: h(PinIcon, { size: 13 }),
                onClick: async () => {
                  const pinned = !row.pinnedAt
                  const ok = await mutate(
                    { action: 'pin', id: row.id, pinned },
                    (items, hidden) => ({ items: items.map(r => (r.id === row.id ? { ...r, pinnedAt: pinned ? Date.now() : 0 } : r)), sampleHidden: hidden }),
                  )
                  if (ok) { setConfirmRemove(null); setMore(null); primary.current?.focus() }
                },
              }, t(row.pinnedAt ? 'unpin' : 'pin')),
              renderBtn({ variant: 'ghost', size: 'sm', icon: h(EditIcon, { size: 13 }), onClick: () => begin(row) }, t('edit')),
              renderBtn({ variant: 'ghost', size: 'sm', className: 'ps-danger', icon: h(TrashIcon, { size: 13 }), onClick: () => setConfirmRemove(row.id) }, t('remove')))))
      }

      const list = rows === null
        ? h('div', { className: 'ps-empty', role: 'status' }, h('p', null, t('loading')))
        : h('div', { className: 'ps-body' },
          hasItems && h('div', { className: 'ps-toolbar' },
            renderInput({
              ref: primary,
              type: 'search',
              icon: h(SearchIcon, { size: 14 }),
              className: 'ps-search-input',
              'data-modal-autofocus': '',
              value: query,
              placeholder: t('search'),
              'aria-label': t('search'),
              onChange: e => { setQuery(e.target.value); setMore(null); setConfirmRemove(null); setHighlight(null) },
              onKeyDown: onListKey,
            }),
            renderBtn({ variant: 'primary', size: 'sm', icon: h(PlusIcon, { size: 14 }), onClick: () => begin(null) }, t('new'))),
          h('div', { className: 'ps-scroll' }, hasItems
            ? (visible.length
              ? groups.map(([name, items]) => h('section', { key: name },
                h('h3', { className: 'ps-group' }, t(name)), items.map(r => renderRow(r))))
              : h('div', { className: 'ps-empty' }, h('p', null, t('noMatches')),
                renderBtn({ variant: 'outline', size: 'sm', onClick: () => { setQuery(''); primary.current?.focus() } }, t('clear'))))
            : h(React.Fragment, null,
              h('div', { className: 'ps-empty' }, h('p', null, t('empty')),
                renderBtn({
                  variant: 'primary', size: 'sm', icon: h(PlusIcon, { size: 14 }), ref: primary, 'data-modal-autofocus': '',
                  onClick: () => begin(null, draft),
                }, t(draft.trim() ? 'fromDraft' : 'first'))),
              !sampleHidden && h(React.Fragment, null, h('h3', { className: 'ps-group' }, t('sample')), renderRow(sample, true)))),
          error && h('p', { className: 'ps-error', role: 'alert' }, t(error)),
          saved && h('div', { className: 'ps-feedback', role: 'status' }, t('saved', { title: saved })),
          statusMsg && h('div', { className: 'ps-feedback', role: 'status' }, statusMsg),
          deleted && h('div', { className: 'ps-feedback' },
            h('span', { role: 'status' }, deleted.sample ? t('sampleRemoved') : t('removed', { title: deleted.row.title })),
            renderBtn({ variant: 'outline', size: 'sm', onClick: () => void undoDelete() }, t('undo'))))

      const editor = editing && h('form', { id: formId, className: 'ps-editor', onSubmit: e => void save(e) },
        externalChanged ? h('div', { className: 'ps-conflict', role: 'status' },
          h('div', { className: 'ps-conflict-head' },
            IconWarningTriangleOutlineRegular ? h(IconWarningTriangleOutlineRegular, { size: 14 }) : null,
            h('span', { className: 'ps-conflict-text' }, t('conflictBanner')),
            renderBtn({ variant: 'outline', size: 'sm', onClick: loadLatestIntoForm }, t('loadLatest'))),
          conflictDiffs.length > 0 && DiffBlock ? h('div', { className: 'ps-diff-box' },
            h('span', { className: 'ps-diff-cap' }, t('diffLatestToDraft')),
            h(DiffBlock, { diffs: conflictDiffs, labels: diffLabels, maxLines: 8 })) : null) : null,
        externalDeleted ? h('div', { className: 'ps-conflict', role: 'status' },
          h('div', { className: 'ps-conflict-head' },
            IconWarningTriangleOutlineRegular ? h(IconWarningTriangleOutlineRegular, { size: 14 }) : null,
            h('span', { className: 'ps-conflict-text' }, t('conflictDeleted')))) : null,
        h('label', null,
          h('span', { className: 'ps-label-row' },
            h('span', null, t('body')),
            baseDiffs.length > 0 && DiffBlock ? renderBtn({
              variant: form.showDiff ? 'outline' : 'ghost',
              size: 'sm',
              className: 'ps-diff-toggle',
              'aria-expanded': Boolean(form.showDiff),
              onClick: () => setForm(prev => (prev ? { ...prev, showDiff: !prev.showDiff } : prev)),
            },
            t(form.showDiff ? 'diffHide' : 'diffShow'),
            baseTotals ? h('span', { className: 'ps-diff-stat' },
              h('span', { className: 'ps-diff-add' }, `+${baseTotals.added}`), ' ',
              h('span', { className: 'ps-diff-rem' }, `-${baseTotals.removed}`)) : null) : null),
          h('textarea', {
            ref: bodyField, rows: 4, value: form.body, required: true, placeholder: t('bodyHint'), 'data-modal-autofocus': '',
            onChange: e => setForm({ ...form, body: e.target.value }),
            onKeyDown: e => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !e.nativeEvent.isComposing && e.nativeEvent.keyCode !== 229) {
                if (form.body.trim()) void save(e)
              }
            },
          })),
        h('label', null, t('name'), renderInput({
          className: 'ps-name-input',
          value: form.title ?? suggestTitle(form.body),
          placeholder: t('nameHint'),
          onChange: e => setForm({ ...form, title: e.target.value }),
        })),
        form.showDiff && baseDiffs.length > 0 && DiffBlock ? h('div', { className: 'ps-diff-box' },
          h(DiffBlock, { diffs: baseDiffs, labels: diffLabels, maxLines: 10 })) : null,
        h('small', null, t(hostSynced ? 'synced' : 'local')),
        error && h('p', { className: 'ps-error', role: 'alert' }, t(error)))

      const modalTitle = editing
        ? t(form.id ? 'edit' : 'new')
        : (ready && rows.length > 0 ? `${t('title')} (${rows.length})` : t('title'))

      const modalFooter = editing
        ? h(React.Fragment, null,
          renderBtn({ variant: 'outline', size: 'sm', onClick: () => { setConfirmOverwrite(false); setForm(null); setError('') } }, t('cancel')),
          h(Tip, { label: '⌘↵ / Ctrl+↵', side: 'top' },
            renderBtn({ type: 'submit', form: formId, variant: 'primary', size: 'sm', className: externalChanged ? 'ps-danger-fill' : undefined, disabled: !form.body.trim() }, externalChanged ? t('overwriteConfirm') : t('save'))))
        : (ready
          ? h('div', { className: 'ps-footer' },
            h('span', { className: 'ps-foot-note' }, `${insertLabel} · ${t('noSend')}`),
            h('div', { className: 'ps-foot-tools' },
              h('div', { className: 'ps-foot-actions' },
                hasItems && draft.trim() && renderBtn({ variant: 'outline', size: 'sm', onClick: () => begin(null, draft) }, t('fromDraftShort')),
                hasItems && renderBtn({ variant: 'outline', size: 'sm', icon: h(ExportIcon, { size: 13 }), onClick: exportJson }, t('exportBtn')),
                renderBtn({ variant: 'outline', size: 'sm', icon: h(ImportIcon, { size: 13 }), onClick: () => fileInput.current?.click() }, t('importBtn'))),
              h('input', { ref: fileInput, type: 'file', accept: 'application/json,.json', style: { display: 'none' }, onChange: e => void handleImportFile(e) }),
              hasItems && !draft.trim() && h('span', { className: 'ps-foot-sep', 'aria-hidden': true }),
              hasItems && !draft.trim() && h('span', { className: 'ps-keys ps-foot-note' }, t(replace ? 'replaceHint' : 'shortcutHint'))))
          : undefined)

      const confirmRow = confirmRemove ? (rows ?? []).find(r => r.id === confirmRemove) ?? null : null
      const handleClose = () => {
        if (confirmOverwrite) {
          setConfirmOverwrite(false)
          return
        }
        if (confirmRow) {
          closeConfirmRemove(confirmRow.id)
          return
        }
        if (editing) {
          setConfirmOverwrite(false)
          setForm(null)
          setError('')
        } else {
          dismiss()
        }
      }

      if (!Modal) {
        return h('div', { className: 'ps-modal', role: 'dialog', 'aria-label': modalTitle }, editing ? editor : list, modalFooter)
      }

      const wideModal = Boolean(editing && (form.showDiff || externalChanged))
      return h(React.Fragment, null,
        h(Modal, {
          open: modalOpen,
          onClose: handleClose,
          title: modalTitle,
          closeLabel: t('close'),
          className: wideModal ? 'ps-modal ps-modal-diff' : 'ps-modal',
          contentClassName: 'ps-modal-content',
          onKeyDownCapture: e => {
            if (e.key === 'Escape' && (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229)) {
              e.stopPropagation()
            }
          },
          footer: modalFooter,
        }, editing ? editor : list),
        confirmOverwrite && externalChanged ? h(Modal, {
          open: true,
          tone: 'warning',
          backdropBlur: false,
          className: 'ps-modal ps-modal-diff',
          contentClassName: 'ps-modal-content',
          onClose: () => setConfirmOverwrite(false),
          title: t('overwriteTitle'),
          description: t('overwriteDesc'),
          closeLabel: t('cancel'),
          footer: h(React.Fragment, null,
            renderBtn({ variant: 'outline', size: 'md', 'data-modal-autofocus': true, onClick: () => setConfirmOverwrite(false) }, t('cancel')),
            renderBtn({ variant: 'outline', size: 'md', onClick: loadLatestIntoForm }, t('loadLatest')),
            renderBtn({ variant: 'primary', size: 'md', className: 'ps-danger-fill', onClick: () => void persistSave() }, t('overwriteConfirm'))),
        }, conflictDiffs.length > 0 && DiffBlock ? h('div', { className: 'ps-diff-box' },
          h('span', { className: 'ps-diff-cap' }, t('diffLatestToDraft')),
          h(DiffBlock, { diffs: conflictDiffs, labels: diffLabels, maxLines: 10 })) : null) : null,
        confirmRow ? h(Modal, {
          open: true,
          tone: 'warning',
          backdropBlur: false,
          onClose: () => closeConfirmRemove(confirmRow.id),
          title: t('removeConfirm', { title: confirmRow.title }),
          description: t('removeConfirmDesc'),
          closeLabel: t('cancel'),
          footer: h(React.Fragment, null,
            renderBtn({ variant: 'outline', size: 'md', 'data-modal-autofocus': true, onClick: () => closeConfirmRemove(confirmRow.id) }, t('cancel')),
            renderBtn({ variant: 'primary', size: 'md', className: 'ps-danger-fill', onClick: () => void remove(confirmRow) }, t('confirmRemove'))),
        }) : null)
    }

    function Launcher(props) {
      const [span, setSpan] = useState(null)
      const [focusTarget, setFocusTarget] = useState({ id: '', seq: 0 })
      const anchor = useRef(null)
      const pressed = useRef(null)
      useEffect(() => {
        const onOpen = event => {
          if (event?.detail?.sessionId && event.detail.sessionId !== props.sessionId) return
          const snippetId = typeof event?.detail?.snippetId === 'string' ? event.detail.snippetId.trim() : ''
          dismissComposerMenus(anchor.current)
          setFocusTarget(prev => ({ id: snippetId, seq: snippetId ? prev.seq + 1 : 0 }))
          setSpan(props.inputActions.captureInsertion())
        }
        window.addEventListener(OPEN_EVENT, onOpen)
        return () => window.removeEventListener(OPEN_EVENT, onOpen)
      }, [props.sessionId, props.inputActions])
      return h(React.Fragment, null,
        h(Tip, { label: props.t('title'), side: 'top', disabled: Boolean(span) },
          renderBtn({
            ref: anchor,
            variant: 'ghost',
            size: 'sm',
            className: 'ps-trigger',
            icon: h(SnippetIcon, { size: 14 }),
            'aria-haspopup': 'dialog',
            'aria-expanded': Boolean(span),
            'aria-label': props.t('title'),
            onPointerDown: () => { pressed.current = props.inputActions.captureInsertion() },
            onMouseDown: e => e.preventDefault(),
            onClick: e => {
              setFocusTarget({ id: '', seq: 0 })
              if (!span) dismissComposerMenus(anchor.current)
              setSpan(span ? null : (e.detail > 0 && pressed.current) || props.inputActions.captureInsertion())
              pressed.current = null
            },
          }, h('span', { className: 'ps-trigger-label' }, props.t('title')))),
        span && h(Panel, { ...props, span, focusSnippetId: focusTarget.id, focusSeq: focusTarget.seq, dismiss: () => { setSpan(null); setFocusTarget({ id: '', seq: 0 }) } }))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        for (const [lang, dict] of Object.entries(dicts)) ctx.effect(() => ctx.locale.register(NS, lang, dict))
        const translate = ctx.locale.bind(NS)
        const navBus = getPanelNavBus()
        if (navBus) {
          ctx.effect(() => navBus.subscribe(NS, entry => {
            if (typeof window === 'undefined') return false
            const target = entry?.target ?? {}
            const snippetId = typeof target.snippetId === 'string' ? target.snippetId : (typeof target.id === 'string' ? target.id : '')
            window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { sessionId: target.sessionId, snippetId } }))
            return true
          }), 'prompt-shortcut: panel nav')
        }
        ctx.inject?.(['commandUi'], scope => scope.effect(() => scope.commandUi.register({
          name: 'snippets',
          label: () => translate('title'),
          description: () => translate('cmdDesc'),
          available: () => true,
          ui: {
            kind: 'action',
            run: session => {
              window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: { sessionId: session?.sessionId } }))
            },
          },
        })))
        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left', id: NS, locale: NS, order: 81,
        }, props => h(Launcher, { ...props, key: props.sessionId })))
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
      .ps-trigger.ps-trigger{height:28px;padding:0 8px;border-radius:var(--dsw-radius-sm,8px);font-size:13px;line-height:20px;font-weight:500;white-space:nowrap;color:var(--dsw-alias-label-secondary)}
      .ps-trigger.ps-trigger[aria-expanded=true]{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}
      [role="presentation"]:has(>.ps-modal){padding-bottom:max(24px,var(--dsh-frame-overlay-top,24px),env(safe-area-inset-bottom,0px))}
      .ps-modal.ps-modal{width:min(560px,100%);max-height:100%}
      .ps-modal.ps-modal-diff{width:min(680px,100%);max-height:100%}
      .ps-modal-content{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain}
      .ps-body{display:flex;flex-direction:column;gap:8px;min-height:0;flex:1 1 auto}
      .ps-toolbar{display:flex;align-items:center;gap:8px;flex:none}
      .ps-search-input{flex:1 1 auto;min-width:0}
      .ps-scroll{flex:1 1 auto;min-height:0;max-height:50dvh;overflow:auto;overscroll-behavior:contain;padding:2px 0}
      .ps-group{margin:8px 0 3px;padding-inline:8px;font-size:11px;font-weight:500;color:var(--dsw-alias-label-tertiary)}
      .ps-group:first-child{margin-top:0}
      .ps-item{display:flex;gap:4px;align-items:center;border-radius:var(--dsw-radius-sm,8px)}
      .ps-item[data-active]{background:var(--dsw-alias-interactive-bg-hover)}
      .ps-row{flex:1;min-width:0;width:100%;display:flex;align-items:center;justify-content:flex-start;gap:8px;min-height:32px;padding:4px 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;text-align:left;cursor:pointer;transition:background-color .12s ease}
      .ps-row:focus-visible,.ps-editor textarea:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
      .ps-row-icon{flex:none;display:inline-flex;align-items:center;color:var(--dsw-alias-label-tertiary)}
      .ps-row-text{display:flex;flex:1;flex-direction:column;align-items:flex-start;min-width:0;text-align:left;gap:1px}
      .ps-row-text>*{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
      .ps-row-text strong{font-size:13px;font-weight:500}
      .ps-row-text small{color:var(--dsw-alias-label-secondary);font-size:12px}
      .ps-more.ps-more{width:28px;height:28px;padding:0;flex:none;color:var(--dsw-alias-label-tertiary)}
      .ps-more svg{flex:none}
      .ps-actions{display:flex;align-items:center;flex-wrap:wrap;gap:4px;padding:2px 8px 6px 28px}
      .ps-confirm{justify-content:space-between;gap:8px;padding:6px 8px;margin:2px 8px 6px 28px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base)}
      .ps-confirm-text{flex:1 1 auto;min-width:0;font-size:12px;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
      .ps-confirm-btns{display:flex;align-items:center;gap:6px;flex:none}
      .ps-danger.ps-danger{color:var(--dsw-alias-state-error-primary)}
      .ps-danger-fill.ps-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:var(--dsw-alias-state-error-primary);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color);background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-on-color)}
      .ps-error{margin:4px 0 0;color:var(--dsw-alias-state-error-primary);font-size:12px;overflow-wrap:anywhere}
      .ps-empty{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:8px 4px;color:var(--dsw-alias-label-secondary);font-size:13px}
      .ps-empty p{margin:0}
      .ps-feedback{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:6px 10px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font-size:12px;overflow-wrap:anywhere}
      .ps-footer{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;width:100%;min-width:0}
      .ps-foot-note{margin-right:auto;min-width:0;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:1.4;overflow-wrap:anywhere}
      .ps-foot-tools{display:flex;align-items:center;gap:8px;flex:0 1 auto;min-width:0;flex-wrap:wrap}
      .ps-foot-actions{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap}
      .ps-foot-sep{flex:none;width:1px;height:14px;background:var(--dsw-alias-border-l2)}
      .ps-keys{margin-right:0}
      .ps-editor{display:flex;flex-direction:column;gap:10px}
      .ps-editor label{display:flex;flex-direction:column;gap:4px;color:var(--dsw-alias-label-secondary);font-size:12px}
      .ps-label-row{display:flex;align-items:center;justify-content:space-between;gap:8px}
      .ps-diff-toggle{height:24px;padding:0 8px;font-size:11.5px}
      .ps-diff-stat{display:inline-flex;align-items:center;gap:4px;margin-left:4px;font-variant-numeric:tabular-nums}
      .ps-diff-add{color:var(--dsw-alias-state-success-primary)}
      .ps-diff-rem{color:var(--dsw-alias-state-error-primary)}
      .ps-diff-box{display:flex;flex-direction:column;gap:6px;min-width:0}
      .ps-diff-cap{font-size:11.5px;color:var(--dsw-alias-label-secondary)}
      .ps-conflict{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:var(--dsw-radius-md,10px);border:.5px solid var(--dsw-alias-state-warn-secondary);background:var(--dsw-alias-state-warn-tertiary);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
      .ps-conflict-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      .ps-conflict-head>svg{flex:none;color:var(--dsw-alias-state-warn-primary)}
      .ps-conflict-text{flex:1 1 180px;min-width:0;overflow-wrap:anywhere}
      .ps-editor textarea{box-sizing:border-box;width:100%;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:1.5;resize:vertical}
      .ps-name-input{width:100%}
      .ps-editor small{color:var(--dsw-alias-label-tertiary);font-size:11px;font-variant-numeric:tabular-nums}
      @media(hover:hover){.ps-row:hover{background:var(--dsw-alias-interactive-bg-hover)}.ps-danger.ps-danger:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary)}.ps-danger-fill.ps-danger-fill:hover:not(:disabled){background:var(--dsw-alias-state-error-primary);opacity:.9}}
      @media(max-width:768px){.ps-trigger.ps-trigger{width:28px;padding:0}.ps-trigger-label{display:none}}
      @container (max-width:460px){.ps-trigger.ps-trigger{width:28px;padding:0}.ps-trigger-label{display:none}}
      @media(max-width:600px){.ps-keys,.ps-foot-sep{display:none}.ps-row{min-height:40px}.ps-footer{align-items:flex-start}.ps-foot-tools{margin-left:auto;justify-content:flex-end}}
      @media(hover:none),(pointer:coarse){.ps-keys,.ps-foot-sep{display:none}}
      @media(pointer:coarse){.ps-row{min-height:42px}.ps-more.ps-more{width:36px;height:36px}.ps-trigger.ps-trigger{width:auto;min-width:32px;min-height:32px}.ps-actions button,.ps-confirm-btns button{min-height:36px;height:auto}.ps-editor textarea,.ps-search-input,.ps-search-input input,.ps-name-input,.ps-name-input input{font-size:16px}}
      @media(prefers-reduced-motion:reduce){.ps-row,.ps-trigger.ps-trigger,.ps-danger.ps-danger{transition:none}}
    ` },
    },
  }),
})
