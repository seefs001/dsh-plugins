window.__ModuleLoader__.load({
  id: 'dsh-cheat-sheet',
  chunk: 'client.page.js',
  factory(require) {
    const React = require('react')
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const h = React.createElement
    const NS = 'cheat-sheet-page'
    const STATE_PATH = 'cheat-sheet/state'
    const OP_PATH = 'cheat-sheet/op'
    const DICTS = {
      en: {
        title: 'Skill cheat sheet',
        intro: 'Shows manual-only skills by default. Pinned skills stay on top, followed by usage count.',
        usage: 'Insert places /name at the start of the composer without sending.',
        mobileUsage: 'Tap a skill for details, or tap ↗ to insert.',
        keyHint: '↑ ↓ select · Enter inserts · Esc closes',
        search: 'Search name, summary, or use case',
        count: '{shown} of {total} skills',
        loading: 'Loading skills…',
        loadFailed: 'Could not load skills: {message}',
        refresh: 'Refresh',
        retry: 'Retry',
        empty: 'No user-invocable skills in this session.',
        noMatches: 'No matching skills.',
        noDescription: 'No description.',
        about: 'What it does',
        when: 'When to use',
        userOnly: 'Manual only',
        userOnlyHint: 'Invoke explicitly with /name.',
        showAutomatic: 'Include Agent-invocable skills',
        filterHint: 'Hidden skills can still be invoked manually with /name.',
        hiddenAutomatic: '{count} Agent-invocable hidden',
        emptyManual: 'No manual-only skills in this session.',
        showOther: 'Show other skills',
        summaryMissing: 'Author description · no Chinese summary',
        summariesUnavailable: 'Chinese summaries are unavailable right now. Refresh to try again.',
        write: 'Insert /{name}',
        writeFailed: 'Could not insert command. Try again.',
        close: 'Close',
        sort: 'Sort',
        sortUsage: 'Most used',
        sortName: 'Name',
        groupPinned: 'Pinned',
        groupOther: 'Other skills',
        groupAll: 'All skills',
        pin: 'Pin',
        pinLabel: 'Pin /{name}',
        pinOnHint: 'Pinned across sessions. Click to unpin.',
        pinOffHint: 'Pin to top across sessions.',
        pinSaving: 'Saving…',
        pinDone: 'Pinned /{name}.',
        unpinDone: 'Unpinned /{name}.',
        pinFailed: 'Pin change failed for /{name}: {message}',
        pinUnavailable: 'Waiting for usage data.',
        loads: '{count} loads',
        loadsOne: '1 load',
        loadsHint: 'Actual /name and Agent skill loads (excludes browsing and inserting).',
        loadsDetail: 'Loaded {count} times.',
        loadsDetailOne: 'Loaded once.',
        countsNote: 'Counts and pins are shared across sessions on this device.',
        usageLoading: 'Loading pins and usage counts…',
        usageFailed: 'Pins and usage counts unavailable: {message}',
        usageRetry: 'Retry',
        httpError: 'Request failed (HTTP {status}).',
        badState: 'Unexpected server response.',
        networkError: 'Network error: {message}',
        details: 'Skill details',
        selectHint: 'Select a skill to view details.',
        countUnknown: 'Count unavailable',
        tvStopped: 'Stopped',
        tvInspect: 'Inspect',
        tvInput: 'IN',
        tvOutput: 'OUT',
        tvPinsCount: '{n} pinned',
        tvPinned: 'pinned',
        tvUnpinned: 'unpinned',
        backToList: 'Back to list',
      },
      zh: {
        title: '技能速查',
        intro: '默认只看手动触发技能，置顶在前，其余按使用次数排序。',
        usage: '点“写入”会把 /技能名 插到输入框开头，保留已有内容且不发送。',
        mobileUsage: '点按查看说明，点 ↗ 直接写入',
        keyHint: '↑ ↓ 选择 · Enter 写入 · Esc 关闭',
        search: '搜索名称、中文说明或适用场景',
        count: '{shown} / {total} 个技能',
        loading: '正在读取技能…',
        loadFailed: '读取技能失败：{message}',
        refresh: '刷新',
        retry: '重试',
        empty: '当前会话没有可调用的技能。',
        noMatches: '没有匹配的技能。',
        noDescription: '暂无说明。',
        about: '用途',
        when: '适用场景',
        userOnly: '仅手动',
        userOnlyHint: '需要用 /技能名 手动触发。',
        showAutomatic: '包含 Agent 可自动调用的技能',
        filterHint: '隐藏的技能同样支持手动 /调用。',
        hiddenAutomatic: '已隐藏 {count} 个 Agent 可调用技能',
        emptyManual: '当前会话没有仅限手动调用的技能。',
        showOther: '显示其他技能',
        summaryMissing: '作者原文 · 暂无中文短说明',
        summariesUnavailable: '暂未读取到中文短说明，可点击刷新重试。',
        write: '写入 /{name}',
        writeFailed: '写入失败，请稍后重试。',
        close: '关闭',
        sort: '排序',
        sortUsage: '最常用',
        sortName: '名称',
        groupPinned: '已置顶',
        groupOther: '其他技能',
        groupAll: '全部技能',
        pin: '置顶',
        pinLabel: '置顶 /{name}',
        pinOnHint: '已置顶，点击取消。',
        pinOffHint: '固定到顶部（跨会话共享）。',
        pinSaving: '保存中…',
        pinDone: '已置顶 /{name}。',
        unpinDone: '已取消置顶 /{name}。',
        pinFailed: '置顶 /{name} 失败：{message}',
        pinUnavailable: '使用数据尚未就绪。',
        loads: '{count} 次',
        loadsOne: '1 次',
        loadsHint: '统计实际 /技能名 与 Agent 调用次数（不含搜索和写入）。',
        loadsDetail: '已加载 {count} 次。',
        loadsDetailOne: '已加载 1 次。',
        countsNote: '置顶与加载次数在本机所有会话间共享。',
        usageLoading: '正在读取置顶和次数…',
        usageFailed: '置顶和次数暂不可用：{message}',
        usageRetry: '重试',
        httpError: '请求失败（HTTP {status}）。',
        badState: '服务端返回格式异常。',
        networkError: '网络错误：{message}',
        details: '技能详情',
        selectHint: '选择一项查看说明。',
        countUnknown: '次数暂不可用',
        tvStopped: '已中止',
        tvInspect: '查看',
        tvInput: '输入',
        tvOutput: '输出',
        tvPinsCount: '{n} 个置顶',
        tvPinned: '已置顶',
        tvUnpinned: '已取消置顶',
        backToList: '返回列表',
      },
    }


    const Glyph = ({ Comp, fallback, size = 14 }) => (Comp
      ? h(Comp, { size, 'aria-hidden': true })
      : h('span', { 'aria-hidden': true }, fallback))
    const withTip = (label, el, side = 'top') => (
      prim.Tooltip && label && React.isValidElement(el)
        ? h(prim.Tooltip, { label, side, portal: true }, el)
        : el
    )
    const actionBtn = ({ variant = 'outline', size = 'sm', icon, className, tip, side, ...rest }, ...children) => {
      const ButtonComp = prim.Button
      const buttonEl = ButtonComp
        ? h(ButtonComp, {
          variant,
          size,
          icon,
          className,
          title: !prim.Tooltip && tip ? tip : undefined,
          ...rest,
        }, ...children)
        : h('button', {
          type: rest.type ?? 'button',
          className,
          title: tip,
          ...rest,
        }, icon, ...children)
      return tip ? withTip(tip, buttonEl, side) : buttonEl
    }

    function normalizeState(body) {
      if (!Array.isArray(body?.pinned) || !body?.counts || typeof body.counts !== 'object' || Array.isArray(body.counts)) return null
      const descriptionsAvailable = body.descriptionsAvailable === true && body.descriptions !== null && typeof body.descriptions === 'object'
      return {
        pinned: [...new Set(body.pinned)],
        counts: body.counts,
        descriptions: descriptionsAvailable ? body.descriptions : {},
        descriptionsAvailable,
      }
    }

    async function requestState(t, path, init, signal) {
      let response
      try {
        response = await fetch(path, {
          ...init,
          signal,
          headers: { accept: 'application/json', ...(init?.body ? { 'content-type': 'application/json' } : {}) },
        })
      } catch (error) {
        if (signal.aborted) throw error
        throw new Error(t('networkError', { message: error.message }), { cause: error })
      }
      const body = await response.json().catch(() => null)
      if (!response.ok) throw new Error(typeof body?.message === 'string' && body.message ? body.message : t('httpError', { status: response.status }))
      const state = normalizeState(body)
      if (!state) throw new Error(t('badState'))
      return state
    }

    const byName = (a, b) => a.name.localeCompare(b.name)

    function buildSkillView(skills, shared, { query, sort, showAutomatic }) {
      const effectiveSort = shared === null ? 'name' : sort
      const counts = shared?.counts ?? {}
      const descriptions = shared?.descriptions ?? {}
      const pinned = new Set(shared?.pinned ?? [])
      const countOf = name => Object.hasOwn(counts, name) ? counts[name] : 0
      const scoped = skills.filter(skill => showAutomatic || skill.modelInvocable === false)
      const terms = query.trim().toLowerCase().split(/\s+/u).filter(Boolean)
      const rows = scoped.map(skill => ({
        ...skill,
        summary: Object.hasOwn(descriptions, skill.name) ? descriptions[skill.name] : null,
        loads: shared === null ? null : countOf(skill.name),
        pinned: pinned.has(skill.name),
      })).filter(row => {
        const haystack = `${row.name} /${row.name} ${row.summary ?? ''} ${row.description} ${row.whenToUse ?? ''}`.toLowerCase()
        return terms.every(term => haystack.includes(term))
      }).toSorted((a, b) => Number(b.pinned) - Number(a.pinned)
        || (effectiveSort === 'usage' ? countOf(b.name) - countOf(a.name) : 0)
        || byName(a, b))
      const pinnedRows = rows.filter(row => row.pinned)
      const otherRows = rows.filter(row => !row.pinned)
      const groups = []
      if (pinnedRows.length > 0) groups.push({ key: 'groupPinned', rows: pinnedRows })
      if (otherRows.length > 0) groups.push({ key: pinnedRows.length > 0 ? 'groupOther' : 'groupAll', rows: otherRows })
      const emptyKey = rows.length > 0 ? null
        : skills.length === 0 ? 'empty'
          : !showAutomatic && scoped.length === 0 ? 'emptyManual' : 'noMatches'
      return { rows, groups, effectiveSort, hiddenAutomatic: skills.length - scoped.length, emptyKey }
    }


    function createSheet(ctx) {
      const disposes = Object.entries(DICTS).map(([lang, dict]) => ctx.locale.register(NS, lang, dict))
      const pageT = ctx.locale.bind(NS)
      const focusComposer = sessionId => {
        try {
          const actx = ctx.get?.('sessions')?.scope(sessionId)
          const input = actx ? ctx.get?.('conversation')?.input?.for(actx) : null
          if (!input) return false
          input.focus()
          return true
        } catch {
          return false
        }
      }
      function Sheet({ sessionId, listSkills, inputActions, onDismiss, useDocumentPortal, subscribePrefs, getPrefsVersion }) {
        const Portal = useDocumentPortal?.()
        const t = pageT
        const prefsTick = React.useSyncExternalStore(
          fn => (typeof subscribePrefs === 'function' ? subscribePrefs(fn) : () => {}),
          () => (typeof getPrefsVersion === 'function' ? getPrefsVersion() : 0),
        )
        const dialog = React.useRef(null)
        const shell = React.useRef(null)
        const search = React.useRef(null)
        const ModalComp = prim.Modal
        const TagComp = prim.Tag
        const isCoarsePointer = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(pointer: coarse)')?.matches)
        const ops = React.useRef(new Set())
        const tRef = React.useRef(t)
        tRef.current = t
        const backdropPress = React.useRef(false)
        const inserted = React.useRef(false)
        const ids = { title: React.useId(), intro: React.useId(), detail: React.useId(), loads: React.useId(), sort: React.useId() }
        const [query, setQuery] = React.useState('')
        const [showAutomatic, setShowAutomatic] = React.useState(false)
        const [sort, setSort] = React.useState('usage')
        const [selected, setSelected] = React.useState(null)
        const [mobileView, setMobileView] = React.useState('list')
        const [revision, setRevision] = React.useState(0)
        const [usageRevision, setUsageRevision] = React.useState(0)
        const [catalog, setCatalog] = React.useState({ phase: 'loading', skills: [] })
        const [usage, setUsage] = React.useState({ phase: 'loading', data: null, retry: false })
        const [saving, setSaving] = React.useState(null)
        const [feedback, setFeedback] = React.useState(null)

        React.useLayoutEffect(() => {
          const node = dialog.current
          const opener = !ModalComp ? document.activeElement : null
          const controllers = ops.current
          if (!ModalComp && node) {
            node.showModal()
            if (!isCoarsePointer) search.current?.focus()
          }
          return () => {
            for (const controller of controllers) controller.abort()
            if (!ModalComp && node?.open) node.close()
            if (inserted.current) {
              if (ModalComp) {
                queueMicrotask(() => { focusComposer(sessionId) })
              } else if (focusComposer(sessionId)) return
            }
            if (!ModalComp && opener instanceof HTMLElement && opener.isConnected && document.activeElement !== opener) opener.focus()
          }
        }, [])
  
        React.useEffect(() => {
          const abort = new AbortController()
          setCatalog({ phase: 'loading', skills: [] })
          listSkills(sessionId, abort.signal).then(result => {
            if (abort.signal.aborted) return
            if (!result.ok) setCatalog({ phase: 'error', skills: [], error: result.error.message })
            else setCatalog({ phase: 'ready', skills: result.value.skills })
          }).catch(error => {
            if (!abort.signal.aborted) setCatalog({ phase: 'error', skills: [], error: error.message })
          })
          return () => abort.abort()
        }, [sessionId, listSkills, revision])
  
        React.useEffect(() => {
          const abort = new AbortController()
          requestState(tRef.current, STATE_PATH, { method: 'GET' }, abort.signal).then(data => {
            if (!abort.signal.aborted) setUsage({ phase: 'ready', data, retry: false })
          }).catch(error => {
            if (!abort.signal.aborted) setUsage({ phase: 'error', data: null, error: error.message, retry: false })
          })
          return () => abort.abort()
        }, [usageRevision, prefsTick])
  
        const refresh = () => {
          if (catalog.phase === 'loading' || saving) return
          setFeedback(null)
          setUsage({ phase: 'loading', data: null, retry: false })
          setRevision(v => v + 1)
          setUsageRevision(v => v + 1)
        }
        const retryUsage = () => {
          setUsage({ phase: 'loading', data: null, retry: true })
          setUsageRevision(v => v + 1)
        }
  
        const usageReady = usage.phase === 'ready'
        const shared = usageReady ? usage.data : null
        const view = React.useMemo(() => buildSkillView(catalog.skills, shared, { query, sort, showAutomatic }),
          [catalog.skills, shared, query, sort, showAutomatic])
        const { rows: shown, effectiveSort, hiddenAutomatic } = view
        const current = shown.find(skill => skill.name === selected) ?? shown[0] ?? null
  
        const write = name => {
          try {
            const { draftRev } = inputActions.captureInsertion()
            if (!inputActions.insertText(`/${name} `, { start: 0, end: 0, draftRev })) {
              setFeedback({ key: 'writeFailed', error: true })
              return
            }
          } catch {
            setFeedback({ key: 'writeFailed', error: true })
            return
          }
          inserted.current = true
          onDismiss()
        }
  
        const togglePin = async skill => {
          if (!usageReady || saving) return
          const { name } = skill
          const pinned = !skill.pinned
          const controller = new AbortController()
          ops.current.add(controller)
          setSaving(name)
          setFeedback(null)
          try {
            const data = await requestState(t, OP_PATH, {
              method: 'POST', body: JSON.stringify({ action: 'pin', name, pinned }),
            }, controller.signal)
            if (controller.signal.aborted) return
            setUsage({ phase: 'ready', data, retry: false })
            setFeedback({ key: pinned ? 'pinDone' : 'unpinDone', params: { name } })
          } catch (error) {
            if (!controller.signal.aborted) setFeedback({ key: 'pinFailed', params: { name, message: error.message }, error: true })
          } finally {
            ops.current.delete(controller)
            if (!controller.signal.aborted) setSaving(null)
          }
        }
  
        const lastPin = React.useRef(null)
        React.useLayoutEffect(() => {
          const node = shell.current
          if (!node || !lastPin.current || saving) return
          const active = document.activeElement
          if (!active || active === node || !node.contains(active)) {
            const target = [...node.querySelectorAll('[data-pin-row]')].find(el => el.dataset.pinRow === lastPin.current)
            target?.focus()
          }
          lastPin.current = null
        }, [saving, usage])

        const rowButtons = () => [...(shell.current?.querySelectorAll('.dcs-row-main') ?? [])]
        const focusRow = index => {
          const rows = rowButtons()
          if (rows.length === 0) return
          const target = rows[Math.max(0, Math.min(index, rows.length - 1))]
          target.focus()
          target.scrollIntoView({ block: 'nearest' })
        }
        const onSearchKey = event => {
          if (event.nativeEvent.isComposing || event.keyCode === 229) return
          if (event.key === 'ArrowDown') {
            event.preventDefault()
            focusRow(current ? shown.indexOf(current) : 0)
          } else if (event.key === 'Enter' && current) {
            event.preventDefault()
            write(current.name)
          } else if (event.key === 'Escape' && query) {
            event.preventDefault()
            event.stopPropagation()
            setQuery('')
          }
        }
        const onRowKey = (event, index, skill) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            write(skill.name)
            return
          }
          const moves = { ArrowDown: index + 1, ArrowUp: index - 1, Home: 0, End: shown.length - 1 }
          if (!(event.key in moves)) return
          event.preventDefault()
          if (moves[event.key] < 0) search.current.focus()
          else focusRow(moves[event.key])
        }
  
        const loadsText = count => t(count === 1 ? 'loadsOne' : 'loads', { count })
        const pinButton = (skill, compact) => {
          const pressed = skill.pinned
          const busy = saving === skill.name
          const unavailable = !usageReady || (saving !== null && !busy)
          const hint = !usageReady ? t('pinUnavailable') : busy ? t('pinSaving') : t(pressed ? 'pinOnHint' : 'pinOffHint')
          return actionBtn({
            variant: compact ? 'ghost' : 'outline',
            className: compact ? 'dcs-icon-button' : 'dcs-pin-btn',
            icon: h(Glyph, { Comp: prim.IconPinOutlineRegular, fallback: '•', size: 14 }),
            'aria-pressed': pressed,
            'aria-disabled': unavailable || busy || undefined,
            'aria-busy': busy || undefined,
            'aria-label': compact ? t('pinLabel', { name: skill.name }) : undefined,
            'data-busy': busy || undefined,
            'data-pin-row': compact ? skill.name : undefined,
            tip: hint,
            side: compact ? 'left' : 'top',
            onClick: () => {
              if (compact) lastPin.current = skill.name
              togglePin(skill)
            },
          }, compact ? null : busy ? t('pinSaving') : t('pin'))
        }
  
        const renderBadge = (label, tip) => (TagComp
          ? h(TagComp, { tone: 'quiet', title: tip }, label)
          : h('span', { className: 'dcs-badge', title: tip }, label))

        const insertButton = skill => actionBtn({
          variant: 'ghost',
          className: 'dcs-icon-button dcs-row-insert',
          icon: h(Glyph, { Comp: prim.IconRightUpOutlineRegular, fallback: '↗', size: 14 }),
          'aria-label': t('write', { name: skill.name }),
          tip: t('write', { name: skill.name }),
          side: 'left',
          onClick: () => write(skill.name),
        })

        const renderRow = skill => {
          const isCurrent = skill === current
          const count = skill.loads
          const summary = skill.summary
          return h('li', { key: skill.name, className: 'dcs-row', 'data-selected': isCurrent || undefined },
            h('button', {
              type: 'button', className: 'dcs-row-main', 'aria-current': isCurrent || undefined,
              'aria-controls': ids.detail,
              onClick: () => { setSelected(skill.name); setMobileView('detail') },
              onDoubleClick: () => write(skill.name),
              onFocus: () => setSelected(skill.name),
              onKeyDown: event => onRowKey(event, shown.indexOf(skill), skill),
            },
            h('span', { className: 'dcs-line' },
              h('span', { className: 'dcs-row-name', title: `/${skill.name}` }, `/${skill.name}`),
              showAutomatic && skill.modelInvocable === false ? renderBadge(t('userOnly'), t('userOnlyHint')) : null,
              usageReady
                ? h('span', { className: 'dcs-count', 'data-active': count > 0 || undefined, title: t('loadsHint') }, loadsText(count))
                : h('span', { className: 'dcs-count', title: t('countUnknown') }, h('span', { 'aria-hidden': true }, '—'), h('span', { className: 'dcs-sr' }, t('countUnknown')))),
            h('span', { className: 'dcs-row-desc', lang: summary ? 'zh-CN' : undefined, title: summary ?? skill.description },
              summary ?? h(React.Fragment, null,
                h('span', { className: 'dcs-summary-source' }, t('summaryMissing')),
                skill.description || t('noDescription')))),
            insertButton(skill),
            pinButton(skill, true))
        }
  
        const list = () => {
          if (view.emptyKey) return h('div', { className: 'dcs-empty' },
            h('p', null, t(view.emptyKey)),
            hiddenAutomatic > 0 ? actionBtn({ variant: 'outline', className: 'dcs-empty-btn', onClick: () => setShowAutomatic(true) }, t('showOther')) : null)
          return view.groups.map(({ key, rows }) => h(React.Fragment, { key },
            h('h3', { className: 'dcs-group', id: `${ids.title}-${key}` }, `${t(key)} · ${rows.length}`),
            h('ul', { className: 'dcs-list', 'aria-labelledby': `${ids.title}-${key}` }, ...rows.map(renderRow))))
        }
  
        const detail = () => {
          const backBtn = actionBtn({
            variant: 'ghost',
            className: 'dcs-mobile-back',
            icon: h(Glyph, { Comp: prim.IconChevronLeftOutlineRegular, fallback: '‹', size: 14 }),
            onClick: () => setMobileView('list'),
          }, t('backToList'))
          if (!current) return h('section', { id: ids.detail, className: 'dcs-detail', 'aria-label': t('details') }, backBtn, h('p', { className: 'dcs-empty' }, t('selectHint')))
          const count = current.loads
          return h('section', { id: ids.detail, className: 'dcs-detail', 'aria-labelledby': `${ids.detail}-name` },
            backBtn,
            h('h3', { id: `${ids.detail}-name`, className: 'dcs-detail-name' }, `/${current.name}`),
            h('div', { className: 'dcs-detail-meta' },
              current.modelInvocable === false ? renderBadge(t('userOnly')) : null,
              usageReady ? h('span', { id: ids.loads, title: t('loadsHint') }, t(count === 1 ? 'loadsDetailOne' : 'loadsDetail', { count })) : h('span', null, t('countUnknown'))),
            h('div', { className: 'dcs-actions' },
              actionBtn({
                variant: 'primary',
                icon: h(Glyph, { Comp: prim.IconRightUpOutlineRegular, fallback: '↗', size: 14 }),
                onClick: () => write(current.name),
              }, t('write', { name: current.name })),
              pinButton(current, false)),
            current.modelInvocable === false ? h('p', { className: 'dcs-note' }, t('userOnlyHint')) : null,
            h('div', { className: 'dcs-section' },
              h('h4', null, t('about')),
              h('p', null, current.description || t('noDescription'))),
            current.whenToUse && current.whenToUse !== current.description
              ? h('div', { className: 'dcs-section' }, h('h4', null, t('when')), h('p', null, current.whenToUse))
              : null)
        }
  
        const waiting = catalog.phase === 'loading' || (usage.phase === 'loading' && !usage.retry)
        let body
        if (catalog.phase === 'error') {
          body = h('div', { className: 'dcs-message', role: 'alert', 'data-error': true },
            h('div', null, t('loadFailed', { message: catalog.error })),
            actionBtn({ variant: 'outline', className: 'dcs-empty-btn', onClick: refresh }, t('retry')))
        } else if (waiting) {
          body = h('p', { className: 'dcs-message' }, t('loading'))
        } else {
          body = h('div', { className: 'dcs-main', 'data-mobile-view': mobileView },
            h('div', { className: 'dcs-list-pane' }, list()),
            detail())
        }
  
        const statusText = catalog.phase === 'ready' && !waiting
          ? t('count', { shown: shown.length, total: catalog.skills.length })
          : catalog.phase === 'loading' ? t('loading') : ''
        const refreshBusy = catalog.phase === 'loading' || saving !== null
        const InputComp = prim.Input
        const CheckboxComp = prim.Checkbox
        const SegmentedControlComp = prim.SegmentedControl
        const sortOptions = [
          { value: 'usage', label: t('sortUsage'), disabled: !usageReady, title: !usageReady ? t('pinUnavailable') : t('loadsHint') },
          { value: 'name', label: t('sortName') },
        ]
  
        const shellContent = h('div', { ref: shell, className: 'dcs-shell' },
          h('div', { className: 'dcs-head' },
            h('div', { className: 'dcs-heading' },
              h('h2', { id: ids.title, className: 'dcs-title' }, t('title')),
              h('p', { id: ids.intro, className: 'dcs-intro' }, t('intro'))),
            actionBtn({
              variant: 'ghost',
              className: 'dcs-icon-button',
              icon: h(Glyph, { Comp: prim.IconCloseOutlineRegular, fallback: '×', size: 15 }),
              'aria-label': t('close'),
              tip: t('close'),
              side: 'bottom',
              onClick: onDismiss,
            })),
          h('div', { className: 'dcs-toolbar' },
            InputComp
              ? h(InputComp, {
                ref: search,
                className: 'dcs-search-input',
                icon: h(Glyph, { Comp: prim.IconSearchOutlineRegular, fallback: '⌕', size: 14 }),
                type: 'search',
                value: query,
                placeholder: t('search'),
                'aria-label': t('search'),
                'aria-keyshortcuts': 'ArrowDown Enter',
                'data-modal-autofocus': !isCoarsePointer || undefined,
                autoComplete: 'off',
                spellCheck: false,
                onChange: event => { setQuery(event.target.value); setMobileView('list') },
                onKeyDown: onSearchKey,
              })
              : h('input', {
                ref: search, type: 'search', className: 'dcs-search-input', value: query, placeholder: t('search'), 'aria-label': t('search'),
                'aria-keyshortcuts': 'ArrowDown Enter', 'data-modal-autofocus': !isCoarsePointer || undefined, autoComplete: 'off', spellCheck: false,
                onChange: event => { setQuery(event.target.value); setMobileView('list') },
                onKeyDown: onSearchKey,
              }),
            h('div', { className: 'dcs-tools' },
              SegmentedControlComp
                ? h(SegmentedControlComp, {
                  id: ids.sort,
                  value: effectiveSort,
                  label: t('sort'),
                  options: sortOptions,
                  onChange: next => { if (next === 'name' || usageReady) setSort(next) },
                })
                : h('div', { role: 'tablist', 'aria-label': t('sort') }, sortOptions.map(opt => h('button', {
                  key: opt.value,
                  type: 'button',
                  role: 'tab',
                  'aria-selected': effectiveSort === opt.value,
                  disabled: opt.disabled,
                  title: opt.title,
                  onClick: () => { if (!opt.disabled) setSort(opt.value) },
                }, opt.label))),
              actionBtn({
                variant: 'outline',
                icon: h(Glyph, { Comp: prim.IconRefreshOutlineRegular, fallback: '↻', size: 14 }),
                'aria-disabled': refreshBusy || undefined,
                'data-busy': refreshBusy || undefined,
                tip: t('refresh'),
                side: 'bottom',
                onClick: refresh,
              }, t('refresh'))),
            h('div', { className: 'dcs-filters' },
              CheckboxComp
                ? h(CheckboxComp, {
                  className: 'dcs-filter',
                  checked: showAutomatic,
                  label: t('showAutomatic'),
                  title: t('filterHint'),
                  onChange: checked => setShowAutomatic(Boolean(checked)),
                })
                : h('label', { className: 'dcs-filter', title: t('filterHint') },
                  h('input', { type: 'checkbox', checked: showAutomatic, onChange: event => setShowAutomatic(event.target.checked) }),
                  t('showAutomatic')),
              !showAutomatic && catalog.phase === 'ready' ? h('span', { className: 'dcs-filter-count' }, t('hiddenAutomatic', { count: hiddenAutomatic })) : null)),
          usage.phase === 'error' && catalog.phase === 'ready'
            ? h('div', { className: 'dcs-banner', role: 'alert' },
              h('span', null, t('usageFailed', { message: usage.error })),
              actionBtn({ variant: 'outline', onClick: retryUsage }, t('usageRetry')))
            : usage.phase === 'loading' && usage.retry
              ? h('div', { className: 'dcs-banner', 'data-quiet': true, role: 'status' }, h('span', null, t('usageLoading')))
              : null,
          usageReady && !usage.data.descriptionsAvailable && catalog.phase === 'ready'
            ? h('div', { className: 'dcs-banner', 'data-quiet': true, role: 'status' }, t('summariesUnavailable'))
            : null,
          h('div', { style: { display: 'contents' }, 'aria-busy': waiting }, body),
          h('div', { className: 'dcs-foot' },
            h('div', { className: 'dcs-foot-main' },
              h('span', { className: 'dcs-foot-status', role: 'status', 'aria-live': 'polite', title: usageReady ? t('countsNote') : undefined }, statusText),
              feedback
                ? h('span', {
                  className: 'dcs-feedback',
                  role: feedback.error ? 'alert' : 'status',
                  'data-error': feedback.error || undefined,
                }, t(feedback.key, feedback.params))
                : h(React.Fragment, null,
                  h('span', { className: 'dcs-foot-usage' }, t('usage')),
                  h('span', { className: 'dcs-foot-mobile-usage' }, t('mobileUsage')))),
            h('span', { className: 'dcs-hint' }, t('keyHint'))))

        if (ModalComp) {
          return h(ModalComp, {
            open: true,
            headless: true,
            title: t('title'),
            className: 'dcs-dialog',
            onClose: onDismiss,
          }, shellContent)
        }

        const dialogEl = h('dialog', {
          ref: dialog, className: 'dcs-fallback', 'aria-labelledby': ids.title, 'aria-describedby': ids.intro,
          onCancel: event => { event.preventDefault(); onDismiss() },
          onPointerDown: event => { backdropPress.current = event.target === dialog.current },
          onClick: event => {
            if (backdropPress.current && event.target === dialog.current) onDismiss()
            backdropPress.current = false
          },
        }, shellContent)
        return Portal ? h(Portal, null, dialogEl) : dialogEl
      }
      return {
        Sheet,
        dispose() {
          for (const d of disposes) d?.()
        },
      }
    }

    return { createSheet }
  },
  meta: () => ({
    stylesheets: {
      'client.page.css': { text: () => `
.dcs-icon-button.dcs-icon-button{flex:none;width:30px;height:30px;padding:0;color:var(--dsw-alias-label-tertiary)}
.dcs-icon-button.dcs-icon-button[aria-pressed=true],.dcs-pin-btn.dcs-pin-btn[aria-pressed=true]{color:var(--dsw-alias-brand-primary)}
.dcs-shell [aria-disabled=true]{opacity:.5;cursor:default}
.dcs-shell [data-busy]{cursor:progress}
.dcs-shell :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dcs-search-input input:focus,.dcs-search-input input:focus-visible{outline:none;border:0;box-shadow:none}
.dcs-search-input:has(input):focus-within{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-1px}
.dcs-dialog{box-sizing:border-box;width:min(1080px,100%);max-width:100%;height:min(680px,100%);max-height:100%;padding:0;gap:0;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;line-height:1.5;overflow:hidden}
.dcs-shell{display:flex;flex-direction:column;flex:1 1 0;min-height:0;min-width:0;height:100%}
.dcs-fallback{box-sizing:border-box;width:min(1080px,calc(100vw - 32px));max-width:none;height:min(680px,calc(100dvh - 48px));max-height:none;margin:auto;padding:0;border:0;border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-prominent);font:inherit;font-size:14px;line-height:1.5;overflow:hidden}
[data-platform=darwin] .dcs-fallback{inset-block-start:var(--dsh-frame-top-clearance,0px);height:min(680px,calc(100dvh - 48px - var(--dsh-frame-top-clearance,0px)))}
.dcs-fallback[open]{display:flex;flex-direction:column}
.dcs-fallback::backdrop{background:var(--dsw-alias-bg-mask-1)}
.dcs-head{display:flex;align-items:flex-start;gap:16px;padding:18px 20px 12px}
.dcs-heading{flex:1;min-width:0}
.dcs-title{margin:0;font-size:20px;line-height:28px;font-weight:600}
.dcs-intro{margin:4px 0 0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.dcs-toolbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;padding:0 20px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.dcs-search-input{flex:1 1 260px;min-width:0}
.dcs-tools{display:flex;align-items:center;gap:8px}
.dcs-filters{display:flex;flex:1 0 100%;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 12px;min-height:26px;font-size:12px;line-height:20px}
.dcs-filter.dcs-filter{font-size:12px}
.dcs-filter-count{color:var(--dsw-alias-label-secondary)}
.dcs-banner{display:flex;align-items:center;gap:12px;margin:0;padding:8px 20px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-label-primary);font-size:12px;line-height:18px}
.dcs-banner[data-quiet]{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary)}
.dcs-banner span{flex:1;min-width:0;overflow-wrap:anywhere}
.dcs-main{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);grid-template-rows:minmax(0,1fr)}
.dcs-list-pane{min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:6px 8px 28px;scroll-padding-bottom:20px;border-right:.5px solid var(--dsw-alias-border-l1)}
.dcs-group{margin:10px 8px 4px;color:var(--dsw-alias-label-tertiary);font-size:11px;font-weight:500;line-height:16px;letter-spacing:.04em;text-transform:uppercase}
.dcs-list{margin:0;padding:0;list-style:none}
.dcs-row{display:flex;align-items:center;gap:2px;border-radius:var(--dsw-radius-sm,8px)}
.dcs-row[data-selected]{background:var(--dsw-alias-interactive-bg-active,var(--dsw-alias-interactive-bg-hover))}
.dcs-row-main{flex:1;min-width:0;display:block;margin:0;padding:7px 4px 7px 10px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.dcs-row-main:focus-visible{outline-offset:-2px}
.dcs-row .dcs-icon-button{margin-right:4px}
.dcs-row .dcs-row-insert.dcs-row-insert{display:none;margin-right:0;color:var(--dsw-alias-label-secondary)}
.dcs-line{display:flex;align-items:center;gap:6px;min-width:0}
.dcs-row-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:13px;font-weight:500;line-height:20px}
.dcs-row-desc{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere;margin-top:3px;white-space:normal;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}
.dcs-summary-source{display:block;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:18px}
.dcs-count{flex:none;margin-left:auto;padding-left:8px;color:var(--dsw-alias-label-tertiary);font-size:11px;line-height:18px;font-variant-numeric:tabular-nums;white-space:nowrap}
.dcs-count[data-active]{color:var(--dsw-alias-label-secondary)}
.dcs-badge{flex:none;display:inline-block;padding:0 6px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-xs,4px);color:var(--dsw-alias-label-secondary);font-size:11px;font-weight:400;line-height:17px;white-space:nowrap}
.dcs-detail{min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:18px 20px 20px;overflow-wrap:anywhere}
.dcs-detail-name{margin:0;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:15px;font-weight:500;line-height:22px;user-select:text}
.dcs-detail-meta{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:6px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.dcs-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.dcs-note{margin:12px 0 0;padding:8px 10px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.dcs-section{margin-top:18px}
.dcs-section h4{margin:0 0 4px;color:var(--dsw-alias-label-tertiary);font-size:11px;font-weight:500;line-height:16px;letter-spacing:.04em;text-transform:uppercase}
.dcs-section p{margin:0;white-space:pre-wrap;color:var(--dsw-alias-label-primary);font-size:13px;line-height:21px}
.dcs-message{flex:1;min-height:0;margin:0;padding:32px 20px;color:var(--dsw-alias-label-secondary);font-size:13px;text-align:center}
.dcs-message[data-error]{color:var(--dsw-alias-state-error-primary)}
.dcs-empty{margin:0;padding:28px 10px;color:var(--dsw-alias-label-secondary);font-size:13px;text-align:center}
.dcs-empty p{margin:0}
.dcs-empty-btn{margin-top:12px}
.dcs-foot{flex:none;display:flex;align-items:center;justify-content:space-between;gap:6px 16px;flex-wrap:wrap;padding:10px 20px;border-top:.5px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}
.dcs-foot-main{display:flex;align-items:center;gap:6px 10px;flex:1 1 240px;min-width:0;flex-wrap:wrap}
.dcs-foot-status{flex:none;font-weight:500;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums;white-space:nowrap}
.dcs-foot-usage{min-width:0;overflow-wrap:anywhere;color:var(--dsw-alias-label-secondary)}
.dcs-foot-mobile-usage{display:none;min-width:0;overflow-wrap:anywhere;color:var(--dsw-alias-label-secondary)}
.dcs-foot .dcs-hint{flex:none;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.dcs-feedback{min-width:0;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary)}
.dcs-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.dcs-feedback[data-error]{color:var(--dsw-alias-state-error-primary)}
@media(hover:hover){.dcs-row:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
@media(hover:none){.dcs-foot .dcs-hint{display:none}}
@media(pointer:coarse){.dcs-icon-button.dcs-icon-button{width:36px;height:36px}.dcs-shell button,.dcs-shell [role=tab]{min-height:36px}.dcs-shell input,.dcs-search-input,.dcs-search-input input{font-size:16px}}
.dcs-mobile-back.dcs-mobile-back{display:none;margin-bottom:10px}
@media(max-width:768px){[role="presentation"]:has(> .dcs-dialog){padding:calc(8px + env(safe-area-inset-top,0px)) 8px calc(8px + env(safe-area-inset-bottom,0px))}.dcs-dialog{width:100%;height:100%;max-height:100%}.dcs-fallback,[data-platform=darwin] .dcs-fallback{inset-block-start:0;width:calc(100vw - 16px);height:calc(100dvh - 24px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));margin:auto}.dcs-intro{display:none}.dcs-main{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr)}.dcs-list-pane{border-right:0;padding:6px 8px 28px}.dcs-detail{max-height:none;border-top:0;padding:12px 12px 24px}.dcs-main[data-mobile-view=list] .dcs-detail{display:none}.dcs-main[data-mobile-view=detail] .dcs-list-pane{display:none}.dcs-mobile-back.dcs-mobile-back{display:inline-flex}.dcs-row .dcs-row-insert.dcs-row-insert{display:inline-flex}.dcs-head{padding:8px 12px}.dcs-toolbar{padding:0 12px 8px}.dcs-banner{padding:8px 12px}.dcs-foot{padding:8px 12px}.dcs-foot-usage,.dcs-foot .dcs-hint{display:none}.dcs-foot-mobile-usage{display:inline}}
@media(prefers-reduced-motion:reduce){.dcs-shell *,.dcs-shell *::before,.dcs-shell *::after{transition:none!important;animation:none!important}}
` },
    },
  }),
})
