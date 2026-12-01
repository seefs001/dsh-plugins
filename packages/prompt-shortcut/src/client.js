window.__ModuleLoader__.load({
  id: 'dsh-prompt-shortcut',
  factory(require) {
    const React = require('react')
    const { createPortal } = require('react-dom')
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
        remove: '删除', removed: '已删除「{title}」。', undo: '撤销', save: '保存片段', cancel: '取消',
        name: '名称', nameHint: '默认使用正文首句', body: '片段正文', bodyHint: '写下你经常会说的话…',
        first: '写下我的第一条', fromDraft: '把这段话存下来', fromDraftShort: '从当前草稿保存', empty: '有些话不用每次重写。',
        removeSample: '移除示例', sampleRemoved: '已移除示例。', sample: '示例 · 点一下试试', sampleTitle: '先说结论', sampleBody: '先告诉我该不该改，再解释最重要的原因。',
        noMatches: '没找到匹配的片段。', insert: '插入光标处', replace: '替换选中文字', noSend: '不会自动发送',
        synced: '保存在本机 DSH Host（跨浏览器同步），不包含附件。',
        local: 'Host 存储不可用，当前仅保存在此浏览器。',
        failed: '无法读写片段，请稍后重试。',
        changed: '草稿已变化或暂不可编辑。请关闭面板，重新定位光标后再试。', missing: '这条片段已被移除，请重新打开面板。',
        shortcutHint: '↑ ↓ 选择 · Enter 插入', replaceHint: '↑ ↓ 选择 · Enter 替换选中文字', saved: '已保存「{title}」。',
        exportBtn: '导出', importBtn: '导入', imported: '已导入 {n} 条片段。', importFailed: '导入文件格式无效。',
        loading: '正在加载片段…',
        cmdDesc: '打开常用片段面板并插入到光标处',
      },
      en: {
        title: 'Prompt shortcuts', new: 'New', edit: 'Edit snippet', close: 'Close', search: 'Search names or text', clear: 'Clear search',
        pinned: 'Pinned', recent: 'Recently used', yours: 'My snippets', more: 'More: {title}', pin: 'Pin', unpin: 'Unpin',
        remove: 'Delete', removed: 'Deleted “{title}”.', undo: 'Undo', save: 'Save snippet', cancel: 'Cancel',
        name: 'Name', nameHint: 'Defaults to the first sentence', body: 'Snippet text', bodyHint: 'Something you often say…',
        first: 'Write my first snippet', fromDraft: 'Save this draft as a snippet', fromDraftShort: 'Save from draft', empty: 'Keep a phrase for next time.',
        removeSample: 'Remove example', sampleRemoved: 'Example removed.', sample: 'Example · try it', sampleTitle: 'Start with the conclusion', sampleBody: 'Tell me whether to make the change, then explain the most important reason.',
        noMatches: 'No matching snippets.', insert: 'Insert at cursor', replace: 'Replace selected text', noSend: 'Nothing is sent',
        synced: 'Saved on this DSH Host (synced across browsers), without attachments.',
        local: 'Host storage unavailable; saved only in this browser.',
        failed: 'Could not read or save snippets. Please try again.',
        changed: 'The draft changed or is busy. Close this panel, place the cursor, then try again.', missing: 'This snippet was removed. Reopen the panel to refresh.',
        shortcutHint: '↑ ↓ choose · Enter to insert', replaceHint: '↑ ↓ choose · Enter to replace selection', saved: 'Saved “{title}”.',
        exportBtn: 'Export', importBtn: 'Import', imported: 'Imported {n} snippets.', importFailed: 'Invalid snippet JSON file.',
        loading: 'Loading snippets…',
        cmdDesc: 'Open Prompt shortcuts and insert at cursor',
      },
    }

    const css = `
      .ps-trigger,.ps-panel{--ps-surface:var(--dsw-alias-bg-layer-1);--ps-ink:var(--dsw-alias-label-primary);--ps-muted:var(--dsw-alias-label-secondary);--ps-wash:var(--dsw-alias-interactive-bg-hover);--ps-line:var(--dsw-alias-border-l2)}
      .ps-trigger,.ps-panel button,.ps-panel input,.ps-panel textarea{box-sizing:border-box;font:inherit;color:inherit}
      .ps-trigger,.ps-panel button{border:0;background:transparent;cursor:pointer}
      .ps-trigger{display:inline-flex;align-items:center;gap:6px;height:28px;padding:0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);font-size:13px;line-height:20px;font-weight:500;white-space:nowrap;color:var(--ps-muted);transition:background-color .15s,color .15s}
      .ps-trigger[aria-expanded=true]{color:var(--ps-ink);background:var(--ps-wash)}
      .ps-glyph{width:14px;height:14px;flex:none;vertical-align:middle}
      .ps-trigger:focus-visible,.ps-panel :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
      .ps-seat{position:absolute;inset:0 0 auto;height:0;min-width:0;z-index:1}
      .ps-panel{position:absolute;inset:auto 0 calc(100% + 6px);box-sizing:border-box;width:100%;max-width:none;max-height:min(25rem,45dvh,var(--ps-headroom,100dvh));margin:0;padding:4px;overflow:auto;border:0;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter);-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);color:var(--ps-ink);font:inherit;font-size:12px;line-height:1.45;--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent)}
      @media (max-width:768px),(pointer:coarse){.ps-panel{background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));backdrop-filter:none;-webkit-backdrop-filter:none}}
      .ps-panel[open]{display:flex;flex-direction:column}.ps-panel[data-below]{inset:var(--ps-drop) 0 auto}
      @media(prefers-reduced-motion:no-preference){.ps-panel[open]{animation:ps-reveal 110ms ease-out}@keyframes ps-reveal{from{opacity:0;translate:0 3px}to{opacity:1;translate:0 0}}}
      .ps-panel::backdrop{background:transparent}.ps-panel[data-sheet]{position:fixed;inset:auto 0 var(--ps-mobile-bottom,0px);width:100%;max-height:var(--ps-mobile-height,75dvh);border-radius:16px 16px 0 0;padding-bottom:max(4px,env(safe-area-inset-bottom))}
      .ps-panel button{border-radius:var(--dsw-radius-sm,8px);padding:4px 7px}.ps-panel button:disabled{opacity:.45;cursor:default}
      .ps-head,.ps-actions,.ps-foot,.ps-feedback,.ps-foot-tools{display:flex;gap:6px;align-items:center;flex:none}.ps-head{min-height:28px;padding:0 3px;color:var(--ps-muted)}.ps-head h2{flex:1;margin:0;font:inherit;font-weight:500}.ps-head .ps-mark,.ps-head .ps-count{min-width:24px;text-align:center}.ps-count{font-variant-numeric:tabular-nums}.ps-panel .ps-close,.ps-panel .ps-more{display:grid;place-items:center;width:26px;height:26px;padding:0;color:var(--ps-muted)}
      .ps-searchbar{display:flex;align-items:center;gap:6px;margin:2px 4px;padding:0 6px;border-block:.5px solid var(--ps-line);color:var(--ps-muted)}.ps-panel .ps-search{width:100%;min-height:30px;min-width:0;padding:3px 2px;background:transparent;border:0;outline:none;color:var(--ps-ink)}.ps-searchbar:focus-within{border-bottom-color:var(--dsw-alias-state-business-primary)}
      .ps-scroll,.ps-editor{overflow:auto;overscroll-behavior:contain;min-height:0}.ps-scroll{padding:2px}.ps-group{margin:5px 0 1px;padding-inline:28px;font-size:11px;font-weight:500;color:var(--ps-muted)}
      .ps-item{display:flex;gap:2px;align-items:center;border-radius:var(--dsw-radius-sm,8px)}.ps-item[data-active]{background:var(--ps-wash)}.ps-panel .ps-row{flex:1;min-width:0;display:flex;align-items:center;gap:8px;min-height:28px;padding:3px 6px;text-align:start}.ps-row .ps-glyph{color:var(--ps-muted);width:13px}.ps-row strong,.ps-row span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ps-row strong{flex:0 1 auto;max-width:45%;font-size:12px;font-weight:500}.ps-row span{flex:1;min-width:0;color:var(--ps-muted)}
      .ps-actions{padding:2px 6px 4px 26px;flex-wrap:wrap}.ps-panel .ps-danger,.ps-panel .ps-error{color:var(--dsw-alias-state-error-primary)}.ps-panel .ps-error{margin:4px 8px}
      .ps-empty{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:6px;color:var(--ps-muted)}.ps-empty p{margin:0}.ps-panel .ps-primary{padding:4px 10px;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);font-weight:500}
      .ps-foot,.ps-feedback{justify-content:space-between;gap:8px;flex-wrap:wrap;padding:5px 8px 1px;border-top:.5px solid var(--ps-line);color:var(--ps-muted);font-size:11px}.ps-feedback{overflow-wrap:anywhere}.ps-foot button,.ps-feedback button{font-size:12px}
      .ps-editor{padding:8px 10px}.ps-editor label{display:block;margin:0 0 8px;color:var(--ps-muted)}.ps-editor input,.ps-editor textarea{display:block;width:100%;margin-top:3px;padding:6px 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--ps-ink);font-size:13px}.ps-editor textarea{resize:vertical}.ps-editor .ps-actions{justify-content:flex-end;padding:4px 0 0}.ps-editor small{color:var(--ps-muted)}
      @media(hover:hover){.ps-trigger:hover{color:var(--ps-ink);background:var(--ps-wash)}.ps-panel button:hover:not(:disabled){background:var(--ps-wash);color:var(--ps-ink)}.ps-panel .ps-primary:hover:not(:disabled){background:var(--dsw-alias-button-primary-hover);color:var(--dsw-alias-label-primary-foreground)}}
      @media(max-width:768px){.ps-trigger{padding:0 6px}.ps-trigger span{display:none}}
      @container (max-width:460px){.ps-trigger{padding:0 6px}.ps-trigger span{display:none}}
      @media(max-width:600px){.ps-keys{display:none}.ps-panel button,.ps-panel .ps-row,.ps-panel .ps-more,.ps-panel .ps-close{min-height:44px}.ps-panel .ps-more,.ps-panel .ps-close{min-width:44px}.ps-panel .ps-search,.ps-editor input,.ps-editor textarea{font-size:16px}.ps-group{margin-top:6px}}
    `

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

    function button(label, onClick, props = {}) {
      return h('button', { type: 'button', onClick, ...props }, label)
    }

    function Icon({ name = 'bookmark' }) {
      const paths = { bookmark: 'M5 3h10v14l-5-3-5 3z', file: 'M5 2.5h6l4 4V17H5zM11 2.5v4h4M7.5 10h5m-5 3h4', down: 'm5 8 5 5 5-5', search: 'M13 8.5a4.5 4.5 0 1 1-9 0 4.5 4.5 0 0 1 9 0Zm-1 3.5 4 4', more: 'M4 10h.2M10 10h.2M16 10h.2' }
      return h('svg', { className: 'ps-glyph', viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', strokeWidth: name === 'more' ? 2.8 : 1.6, strokeLinejoin: 'round', strokeLinecap: 'round', 'aria-hidden': true }, h('path', { d: paths[name] }))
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

    const seatId = sessionId => 'ps-stash-drawer-' + sessionId
    function DrawerSeat({ sessionId }) {
      return h('div', { id: seatId(sessionId), className: 'ps-seat' })
    }

    function Panel({ t, anchor, sessionId, span, useInput, inputActions, useDocumentPortal, dismiss }) {
      const Portal = useDocumentPortal?.()
      const dialog = useRef(null)
      const primary = useRef(null)
      const bodyField = useRef(null)
      const fileInput = useRef(null)
      const rowRefs = useRef(new Map())
      const channelRef = useRef(null)
      const headingId = useId()
      const seat = document.getElementById(seatId(sessionId))
      const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width:600px)').matches)
      const sheet = narrow || !seat
      const [highlight, setHighlight] = useState(null)
      const draft = useInput(s => s.draft)
      const [rows, setRows] = useState(null)
      const [hostSynced, setHostSynced] = useState(true)
      const [error, setError] = useState('')
      const [query, setQuery] = useState('')
      const [form, setForm] = useState(null)
      const [more, setMore] = useState(null)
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
        setRows(nextItems)
        setSampleHidden(nextHidden)
        setError('')
        if (share) broadcastState(nextItems, nextHidden)
      }

      useLayoutEffect(() => {
        let activeMount = true
        const channel = typeof BroadcastChannel === 'function' ? new BroadcastChannel(CHANNEL_NAME) : null
        channelRef.current = channel
        const onMsg = event => {
          if (!activeMount || !event?.data) return
          applySyncedState(event.data, false)
        }
        channel?.addEventListener('message', onMsg)

        async function load() {
          try {
            let state = await hostGetState()
            if (!activeMount) return
            const localItems = readLocalLibrary()
            const localHidden = localStorage.getItem(SAMPLE_HIDDEN_KEY) === '1'
            const alreadyMigrated = localStorage.getItem(MIGRATED_KEY) === '1'
            if (!alreadyMigrated && (localItems.length > 0 || localHidden) && (state.items?.length ?? 0) === 0) {
              state = await hostOp({ action: 'import', items: localItems, sampleHidden: localHidden })
              try { localStorage.setItem(MIGRATED_KEY, '1') } catch {}
            } else if (!alreadyMigrated && (state.items?.length ?? 0) > 0) {
              try { localStorage.setItem(MIGRATED_KEY, '1') } catch {}
            }
            if (!activeMount) return
            setHostSynced(true)
            applySyncedState(state, false)
          } catch {
            if (!activeMount) return
            setHostSynced(false)
            setSampleHidden(localStorage.getItem(SAMPLE_HIDDEN_KEY) === '1')
            setRows(readLocalLibrary())
          }
        }

        const media = window.matchMedia('(max-width:600px)')
        function resize() { setNarrow(media.matches) }
        void load()
        media.addEventListener('change', resize)
        return () => {
          activeMount = false
          media.removeEventListener('change', resize)
          channel?.removeEventListener('message', onMsg)
          try { channel?.close() } catch {}
          channelRef.current = null
        }
      }, [])

      useLayoutEffect(() => {
        const el = dialog.current
        if (!sheet) {
          function position() {
            const top = seat.getBoundingClientRect().top
            const viewport = window.visualViewport
            const viewTop = viewport?.offsetTop ?? 0
            const viewBottom = viewTop + (viewport?.height ?? window.innerHeight)
            const above = top - viewTop - 12
            const belowEdge = anchor.getBoundingClientRect().bottom + 8
            const below = viewBottom - belowEdge - 6
            const flip = above < 160 && below > above
            el.toggleAttribute('data-below', flip)
            el.style.setProperty('--ps-drop', (belowEdge - top) + 'px')
            el.style.setProperty('--ps-headroom', Math.max(0, flip ? below : above) + 'px')
          }
          el.show(); position()
          const resize = new ResizeObserver(position)
          resize.observe(seat)
          window.addEventListener('resize', position)
          return () => { resize.disconnect(); window.removeEventListener('resize', position); if (el.open) el.close() }
        }
        function fitKeyboard() {
          const viewport = window.visualViewport
          const height = viewport?.height ?? window.innerHeight
          el.style.setProperty('--ps-mobile-bottom', Math.max(0, window.innerHeight - (viewport?.offsetTop ?? 0) - height) + 'px')
          el.style.setProperty('--ps-mobile-height', Math.min(height * .85, 560) + 'px')
        }
        el.showModal(); fitKeyboard()
        window.visualViewport?.addEventListener('resize', fitKeyboard)
        window.visualViewport?.addEventListener('scroll', fitKeyboard)
        return () => {
          window.visualViewport?.removeEventListener('resize', fitKeyboard)
          window.visualViewport?.removeEventListener('scroll', fitKeyboard)
          if (el.open) el.close()
        }
      }, [anchor, seat, sheet])

      useLayoutEffect(() => {
        if (sheet || editing) return
        function outside(e) {
          const path = e.composedPath()
          if (!path.includes(dialog.current) && !path.includes(anchor)) dismiss()
        }
        document.addEventListener('pointerdown', outside, true)
        return () => document.removeEventListener('pointerdown', outside, true)
      }, [anchor, dismiss, editing, sheet])

      useLayoutEffect(() => {
        if (ready) (editing ? bodyField.current : primary.current)?.focus()
      }, [editing, hasItems, ready, sheet])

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

      async function mutate(payload, localTransform) {
        setSaved('')
        setStatusMsg('')
        if (hostSynced) {
          try {
            const next = await hostOp(payload)
            applySyncedState(next, true)
            return true
          } catch {
            setError('failed')
            return false
          }
        }
        try {
          const current = rows ?? readLocalLibrary()
          const next = localTransform(current, sampleHidden)
          if (!next) { setError('missing'); return false }
          writeLocalLibrary(next.items, next.sampleHidden)
          applySyncedState(next, true)
          return true
        } catch {
          setError('failed')
          return false
        }
      }

      function begin(row, text = '') {
        setMore(null); setSaved(''); setStatusMsg(''); setError('')
        setForm({ id: row?.id, title: row?.title ?? null, body: row?.body ?? text })
      }

      async function save(e) {
        e.preventDefault()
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
        if (ok) { setForm(null); setQuery(''); setSaved(title) }
      }

      function insert(row) {
        // external: close modal dialog before native editor sets selection, or top-layer focus traps it
        const el = dialog.current
        el.close()
        if (!inputActions.insertText(row.body, span)) {
          if (sheet) el.showModal(); else el.show()
          setError('changed'); primary.current?.focus(); return
        }
        if (row.id) {
          void mutate(
            { action: 'touch', id: row.id },
            (items, hidden) => ({ items: items.map(r => (r.id === row.id ? { ...r, usedAt: Date.now() } : r)), sampleHidden: hidden }),
          )
        }
        dismiss()
      }

      async function remove(row) {
        const index = (rows ?? []).findIndex(r => r.id === row.id)
        if (index < 0) { setError('missing'); return }
        const ok = await mutate(
          { action: 'remove', id: row.id },
          (items, hidden) => ({ items: items.filter(r => r.id !== row.id), sampleHidden: hidden }),
        )
        if (ok) { setDeleted({ row, index }); setMore(null); primary.current?.focus() }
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
          const ok = await mutate(
            { action: 'import', items: incoming },
            (items, hidden) => {
              const seen = new Set(items.map(r => r.id))
              return { items: [...items, ...incoming.filter(r => !seen.has(r.id))], sampleHidden: hidden }
            },
          )
          if (ok) setStatusMsg(t('imported', { n: incoming.length }))
        } catch {
          setError('importFailed')
        }
      }

      function onListKey(e) {
        if (e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229 || !active) return
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault(); e.stopPropagation()
          const next = (visible.indexOf(active) + (e.key === 'ArrowDown' ? 1 : -1) + visible.length) % visible.length
          rowRefs.current.get(visible[next].id)?.focus()
        } else if (e.key === 'Enter') {
          e.preventDefault(); e.stopPropagation(); insert(active)
        }
      }

      function renderRow(row, example = false) {
        return h('div', { key: row.id || 'example' }, h('div', { className: 'ps-item', 'data-active': !example && row === active || undefined,
          onPointerMove: e => { if (!example && e.pointerType === 'mouse' && row.id !== highlight) setHighlight(row.id) },
          onFocus: () => { if (!example) setHighlight(row.id) },
        }, button(h(React.Fragment, null, h(Icon, { name: 'file' }), h('strong', null, row.title), h('span', null, row.body)), () => insert(row), {
            className: 'ps-row', title: `${insertLabel}\n${row.body}`, 'aria-label': `${insertLabel}: ${row.title}. ${row.body}`,
            ref: el => { if (el) rowRefs.current.set(row.id, el); else rowRefs.current.delete(row.id) },
            onKeyDown: example ? undefined : onListKey,
          }),
          example ? button(t('removeSample'), () => void hideSample(true)) : button(h(Icon, { name: 'more' }), () => setMore(more === row.id ? null : row.id), {
            className: 'ps-more', 'aria-label': t('more', { title: row.title }), title: t('more', { title: row.title }), 'aria-expanded': more === row.id,
          })),
          !example && more === row.id && h('div', { className: 'ps-actions' },
            button(t(row.pinnedAt ? 'unpin' : 'pin'), async () => {
              const pinned = !row.pinnedAt
              const ok = await mutate(
                { action: 'pin', id: row.id, pinned },
                (items, hidden) => ({ items: items.map(r => (r.id === row.id ? { ...r, pinnedAt: pinned ? Date.now() : 0 } : r)), sampleHidden: hidden }),
              )
              if (ok) { setMore(null); primary.current?.focus() }
            }), button(t('edit'), () => begin(row)), button(t('remove'), () => void remove(row), { className: 'ps-danger' })))
      }

      const list = rows === null
        ? h('div', { className: 'ps-empty', role: 'status' }, h('p', null, t('loading')))
        : h(React.Fragment, null,
          hasItems && h('div', { className: 'ps-searchbar' }, h(Icon, { name: 'search' }), h('input', { type: 'search', className: 'ps-search', ref: primary, value: query, placeholder: t('search'), 'aria-label': t('search'),
            onChange: e => { setQuery(e.target.value); setMore(null); setHighlight(null) }, onKeyDown: onListKey })),
          h('div', { className: 'ps-scroll' }, hasItems ? (visible.length ? groups.map(([name, items]) => h('section', { key: name },
            h('h3', { className: 'ps-group' }, t(name)), items.map(r => renderRow(r)))) : h('div', { className: 'ps-empty' }, h('p', null, t('noMatches')),
            button(t('clear'), () => { setQuery(''); primary.current?.focus() }))) : h(React.Fragment, null,
            h('div', { className: 'ps-empty' }, h('p', null, t('empty')),
              button(t(draft.trim() ? 'fromDraft' : 'first'), () => begin(null, draft), { className: 'ps-primary', ref: primary })),
            !sampleHidden && h(React.Fragment, null, h('h3', { className: 'ps-group' }, t('sample')), renderRow(sample, true)))),
          h('footer', { className: 'ps-foot' }, h('span', null, `${insertLabel} · ${t('noSend')}`),
            h('div', { className: 'ps-foot-tools' },
              hasItems && draft.trim() && button(t('fromDraftShort'), () => begin(null, draft)),
              hasItems && button(t('exportBtn'), exportJson),
              button(t('importBtn'), () => fileInput.current?.click()),
              h('input', { ref: fileInput, type: 'file', accept: 'application/json,.json', style: { display: 'none' }, onChange: e => void handleImportFile(e) }),
              hasItems && !draft.trim() && h('span', { className: 'ps-keys' }, t(replace ? 'replaceHint' : 'shortcutHint')))))

      const editor = editing && h('form', { className: 'ps-editor', onSubmit: e => void save(e) },
        h('label', null, t('body'), h('textarea', {
          ref: bodyField, rows: 4, value: form.body, required: true, placeholder: t('bodyHint'),
          onChange: e => setForm({ ...form, body: e.target.value }),
          onKeyDown: e => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !e.nativeEvent.isComposing && e.nativeEvent.keyCode !== 229) {
              if (form.body.trim()) void save(e)
            }
          },
        })),
        h('label', null, t('name'), h('input', { value: form.title ?? suggestTitle(form.body), placeholder: t('nameHint'), onChange: e => setForm({ ...form, title: e.target.value }) })),
        h('small', null, t(hostSynced ? 'synced' : 'local')), h('div', { className: 'ps-actions' }, button(t('cancel'), () => { setForm(null); setError('') }),
          h('button', { type: 'submit', className: 'ps-primary', disabled: !form.body.trim(), title: '⌘↵ / Ctrl+↵' }, t('save'))))

      const dialogEl = h('dialog', { ref: dialog, className: 'ps-panel', 'data-sheet': sheet || undefined, 'aria-labelledby': headingId,
        onKeyDown: e => {
          if (sheet || e.key !== 'Escape' || e.nativeEvent.isComposing || e.nativeEvent.keyCode === 229) return
          e.preventDefault(); e.stopPropagation()
          if (editing) { setForm(null); setError('') } else dismiss()
        },
        onCancel: e => { e.preventDefault(); if (editing) { setForm(null); setError('') } else dismiss() },
        onClick: e => {
          if (sheet && !editing && e.target === dialog.current) {
            const r = dialog.current.getBoundingClientRect()
            if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dismiss()
          }
        },
      }, h('header', { className: 'ps-head' }, h('span', { className: 'ps-mark' }, h(Icon)), h('h2', { id: headingId }, t(editing ? (form.id ? 'edit' : 'new') : 'title')),
        !editing && hasItems && button(`＋ ${t('new')}`, () => begin(null)),
        !editing && ready && h('span', { className: 'ps-count' }, rows.length),
        !editing && button(h(Icon, { name: 'down' }), dismiss, { className: 'ps-close', title: t('close'), 'aria-label': t('close') })),
      editing ? editor : list,
      error && h('p', { className: 'ps-error', role: 'alert' }, t(error)),
      !editing && saved && h('div', { className: 'ps-feedback', role: 'status' }, t('saved', { title: saved })),
      !editing && statusMsg && h('div', { className: 'ps-feedback', role: 'status' }, statusMsg),
      !editing && deleted && h('div', { className: 'ps-feedback' },
        h('span', { role: 'status' }, deleted.sample ? t('sampleRemoved') : t('removed', { title: deleted.row.title })), button(t('undo'), () => void undoDelete())))
      return sheet ? (Portal ? h(Portal, null, dialogEl) : createPortal(dialogEl, document.body)) : createPortal(dialogEl, seat)
    }

    function Launcher(props) {
      const [span, setSpan] = useState(null)
      const anchor = useRef(null)
      const pressed = useRef(null)
      useEffect(() => {
        const onOpen = event => {
          if (event?.detail?.sessionId && event.detail.sessionId !== props.sessionId) return
          setSpan(props.inputActions.captureInsertion())
        }
        window.addEventListener(OPEN_EVENT, onOpen)
        return () => window.removeEventListener(OPEN_EVENT, onOpen)
      }, [props.sessionId, props.inputActions])
      return h(React.Fragment, null, button(h(React.Fragment, null,
        h(Icon), h('span', null, props.t('title'))),
      e => { setSpan(span ? null : (e.detail > 0 && pressed.current) || props.inputActions.captureInsertion()); pressed.current = null }, {
        ref: anchor, className: 'ps-trigger', 'aria-haspopup': 'dialog', 'aria-expanded': Boolean(span), 'aria-label': props.t('title'), title: props.t('title'),
        onPointerDown: () => { pressed.current = props.inputActions.captureInsertion() },
        onMouseDown: e => e.preventDefault(),
      }), span && h(Panel, { ...props, span, anchor: anchor.current, dismiss: () => setSpan(null) }))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        for (const [lang, dict] of Object.entries(dicts)) ctx.effect(() => ctx.locale.register(NS, lang, dict))
        const translate = ctx.locale.bind(NS)
        ctx.effect(() => {
          const style = document.createElement('style')
          style.textContent = css
          document.head.append(style)
          return () => style.remove()
        })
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
        ctx.slots.inject('conversation.input.overlay', () => ctx.slots.register({
          name: 'conversation.input.overlay', id: `${NS}.drawer`,
        }, DrawerSeat))
        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left', id: NS, locale: NS, order: 81,
        }, props => h(Launcher, { ...props, key: props.sessionId })))
      },
    }
  },
})
