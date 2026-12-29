window.__ModuleLoader__.load({
  id: 'dsh-cheat-sheet',
  chunk: 'client.page.js',
  factory(require) {
    const React = require('react')
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const h = React.createElement
    const NS = 'cheat-sheet-page'

    const DICTS = {
      en: {
        title: 'Skill Hub',
        refresh: 'Refresh',
        newRecipe: 'New recipe',
        tabWorkflows: 'Workflows',
        tabLibrary: 'Library & Audit',
        tabSession: 'This Session',
        stagePlan: 'Plan & Design',
        stageBuild: 'Build & Refactor',
        stageDebug: 'Debug & Review',
        stageDocs: 'Research & Docs',
        stageShip: 'Verify & Handoff',
        stageCustom: 'Custom',
        recipeGrill: 'Stress-test Plan',
        recipeReview: 'Code Review',
        recipeDebug: 'Diagnose Bug',
        recipeDeslop: 'Clean & Deslop',
        recipeHandoff: 'Session Handoff',
        recipesTitle: 'Workflow Recipes',
        recipesEmpty: 'No recipes available for skills in this session.',
        recipeBuiltin: 'Built-in',
        recipeApply: 'Apply',
        recipeMissing: '/{name} is unavailable in this session.',
        recipeSkip: 'Will skip: {names}',
        recipeFix: 'Replace or remove in “{title}”',
        recipeBusy: 'Another change is being saved. Try again shortly.',
        catalogUnavailable: 'Skills unavailable. Refresh to try again.',
        recipeEdit: 'Edit',
        recipeDelete: 'Delete',
        stagesTitle: 'Skills by Stage',
        stagesEmpty: 'No mapped skills installed in this session.',
        searchPlaceholder: 'Search name, Chinese summary, or use case',
        sortManual: 'Manual',
        sortTotal: 'Total',
        sortRecent: 'Recent',
        sortName: 'Name',
        filterAll: 'All',
        filterSticky: 'Sticky',
        filterPinned: 'Pinned',
        filterManualOnly: 'Manual only',
        filterActive: 'Used',
        filterUnused: 'Unused',
        filterMuted: 'Muted',
        badgeSticky: 'Sticky',
        badgeManualOnly: 'Manual only',
        badgeAuto: 'Agent-invocable',
        badgeMuted: 'Muted',
        sourceUser: 'Personal',
        sourceProject: 'Project',
        sourceBuiltin: 'Built-in',
        sourceCustom: 'Custom',
        sourceRemote: 'Remote',
        sourcePlugin: 'Plugin',
        manualShort: 'M {n}',
        autoShort: 'A {n}',
        detailTitle: 'Skill details',
        selectHint: 'Select a skill to inspect its SKILL.md and controls.',
        backToList: 'Back',
        actionAttach: 'Attach once',
        actionStickyOn: 'Global sticky',
        actionStickyOff: 'Global sticky',
        actionSessionOn: 'This session',
        actionSessionOff: 'This session',
        actionPinOn: 'Pinned',
        actionPinOff: 'Pin',
        actionMuteOn: 'Unmute',
        actionMuteOff: 'Mute',
        copyPath: 'Copy path',
        copied: 'Copied',
        openSideFile: 'Open file',
        secSummary: 'Summary',
        secAbout: 'Description',
        secWhen: 'When to use',
        secBody: 'SKILL.md',
        viewRendered: 'Preview',
        viewRaw: 'Raw',
        bodyLoading: 'Loading SKILL.md…',
        bodyUnavailable: 'SKILL.md body is unavailable for this skill.',
        statsLine: 'Manual {manual} · Auto {auto} · Total {total}',
        lastUsed: 'Last used {time}',
        neverUsed: 'Never loaded',
        timeJustNow: 'just now',
        timeMinsAgo: '{n}m ago',
        timeHoursAgo: '{n}h ago',
        timeDaysAgo: '{n}d ago',
        noSession: 'Open a conversation session to inspect live skill activity and session overrides.',
        sessionStickyTitle: 'Sticky skills in this session',
        sessionStickyDesc: 'Pause a global sticky skill or enable an extra one for this session only.',
        sessionStickyEmpty: 'No sticky or pinned skills yet. Enable Global Sticky on any skill in the Library tab.',
        sessionInherited: 'Global default',
        sessionPaused: 'Paused here',
        sessionLocalOn: 'Session only',
        sessionEventsTitle: 'Loaded in this session',
        sessionEventsEmpty: 'No skills have been loaded in this session yet.',
        sessionModeManual: 'Manual /skill',
        sessionModeAuto: 'Agent auto',
        sessionTimes: '{n}x',
        loading: 'Loading skills…',
        emptyMatches: 'No skills match the current filters.',
        resetFilters: 'Clear filters',
        modalCreateTitle: 'New workflow recipe',
        modalEditTitle: 'Edit workflow recipe',
        fieldTitle: 'Title',
        fieldTitlePlaceholder: 'e.g. Pre-merge Review',
        fieldStage: 'Stage',
        fieldSkills: 'Skills',
        fieldSkillFilter: 'Filter skills…',
        fieldPrompt: 'Optional starter prompt',
        fieldPromptPlaceholder: 'Inserted into the composer draft without auto-sending…',
        save: 'Save recipe',
        cancel: 'Cancel',
        errNeedTitle: 'Enter a recipe title.',
        errNeedSkills: 'Select at least one skill.',
        mdCopy: 'Copy',
        mdCopied: 'Copied',
        mdWrap: 'Wrap',
        mdUnwrap: 'No wrap',
        feedbackAttached: 'Attached /{name} for next message.',
        feedbackRecipeApplied: 'Applied “{title}”.',
        feedbackSaved: 'Saved.',
      },
      zh: {
        title: '技能中心',
        refresh: '刷新',
        newRecipe: '新建配方',
        tabWorkflows: '工作流与配方',
        tabLibrary: '技能库与体检',
        tabSession: '当前会话',
        stagePlan: '规划与设计',
        stageBuild: '编码与重构',
        stageDebug: '排障与审查',
        stageDocs: '研究与文档',
        stageShip: '验证与交接',
        stageCustom: '自定义',
        recipeGrill: '方案拷问',
        recipeReview: '代码审查',
        recipeDebug: '根因排障',
        recipeDeslop: '代码清理',
        recipeHandoff: '上下文交接',
        recipesTitle: '工作流配方',
        recipesEmpty: '当前会话暂无可用的内置或自定义配方。',
        recipeBuiltin: '内置',
        recipeApply: '应用',
        recipeMissing: '当前会话没有技能 /{name}。',
        recipeSkip: '将跳过：{names}',
        recipeFix: '在「{title}」中替换或移除',
        recipeBusy: '正在保存其他修改，请稍后重试。',
        catalogUnavailable: '暂时无法获取技能，请刷新重试。',
        recipeEdit: '编辑',
        recipeDelete: '删除',
        stagesTitle: '按工作阶段浏览',
        stagesEmpty: '当前会话暂无已归类的技能。',
        searchPlaceholder: '搜索技能名、中文短说明或适用场景',
        sortManual: '手动频次',
        sortTotal: '总加载',
        sortRecent: '最近使用',
        sortName: '名称',
        filterAll: '全部',
        filterSticky: '常驻',
        filterPinned: '置顶',
        filterManualOnly: '仅手动',
        filterActive: '已活跃',
        filterUnused: '0次沉默',
        filterMuted: '已静默',
        badgeSticky: '常驻',
        badgeManualOnly: '仅手动',
        badgeAuto: '可自动',
        badgeMuted: '已静默',
        sourceUser: '个人技能',
        sourceProject: '项目',
        sourceBuiltin: '内置',
        sourceCustom: '自定义',
        sourceRemote: '远端',
        sourcePlugin: '插件',
        manualShort: '手 {n}',
        autoShort: '自 {n}',
        detailTitle: '技能详情',
        selectHint: '选择左侧任意技能，查看完整 SKILL.md 与快捷控制。',
        backToList: '返回列表',
        actionAttach: '附带下条消息',
        actionStickyOn: '全局常驻',
        actionStickyOff: '全局常驻',
        actionSessionOn: '本会话常驻',
        actionSessionOff: '本会话常驻',
        actionPinOn: '已置顶',
        actionPinOff: '置顶',
        actionMuteOn: '取消静默',
        actionMuteOff: '静默',
        copyPath: '复制路径',
        copied: '已复制',
        openSideFile: '打开文件',
        secSummary: '中文短说明',
        secAbout: '用途说明',
        secWhen: '适用场景',
        secBody: 'SKILL.md 正文',
        viewRendered: '预览',
        viewRaw: '源码',
        bodyLoading: '正在读取 SKILL.md…',
        bodyUnavailable: '暂无法读取该技能的 SKILL.md 正文。',
        statsLine: '手动 {manual} 次 · 自动 {auto} 次 · 总计 {total} 次',
        lastUsed: '最近使用 {time}',
        neverUsed: '从未加载',
        timeJustNow: '刚刚',
        timeMinsAgo: '{n} 分钟前',
        timeHoursAgo: '{n} 小时前',
        timeDaysAgo: '{n} 天前',
        noSession: '打开任意会话后，可在此查看本会话加载的技能并单独切换常驻开关。',
        sessionStickyTitle: '本会话常驻控制',
        sessionStickyDesc: '可临时暂停全局常驻技能，或仅为当前会话单独开启常驻。',
        sessionStickyEmpty: '暂无常驻或置顶技能，可在「技能库与体检」中开启全局常驻。',
        sessionInherited: '继承全局',
        sessionPaused: '已暂停',
        sessionLocalOn: '仅本会话',
        sessionEventsTitle: '本会话已加载技能',
        sessionEventsEmpty: '当前会话尚未加载任何技能。',
        sessionModeManual: '手动 /skill',
        sessionModeAuto: 'Agent 自动加载',
        sessionTimes: '{n} 次',
        loading: '正在加载技能…',
        emptyMatches: '当前筛选条件下没有匹配的技能。',
        resetFilters: '重置筛选',
        modalCreateTitle: '新建工作流配方',
        modalEditTitle: '编辑工作流配方',
        fieldTitle: '配方名称',
        fieldTitlePlaceholder: '例如：合入前深度审查',
        fieldStage: '所属阶段',
        fieldSkills: '包含技能',
        fieldSkillFilter: '筛选技能名或说明…',
        fieldPrompt: '可选起手提示词',
        fieldPromptPlaceholder: '应用时填入草稿，不直接发送…',
        save: '保存配方',
        cancel: '取消',
        errNeedTitle: '请填写配方名称。',
        errNeedSkills: '请至少选择一个技能。',
        mdCopy: '复制',
        mdCopied: '已复制',
        mdWrap: '自动换行',
        mdUnwrap: '不换行',
        feedbackAttached: '已为下条消息附带 /{name}。',
        feedbackRecipeApplied: '已应用配方「{title}」。',
        feedbackSaved: '已保存。',
      },
    }

    const STAGE_TITLE_KEY = {
      plan: 'stagePlan',
      build: 'stageBuild',
      debug: 'stageDebug',
      docs: 'stageDocs',
      ship: 'stageShip',
      custom: 'stageCustom',
    }

    function slugifyRecipeId(title) {
      const ascii = String(title ?? '').toLowerCase().replace(/[^a-z0-9]+/gu, '-').replace(/^-+|-+$/gu, '').slice(0, 28)
      const tail = (Date.now() % 100000).toString(36)
      return `${ascii || 'recipe'}-${tail}`
    }

    function createPage(ctx, store) {
      const disposes = Object.entries(DICTS).map(([lang, dict]) => ctx.locale.register(NS, lang, dict))
      const t = ctx.locale.bind(NS)

      const formatTimeAgo = ts => {
        if (!Number.isFinite(ts) || ts <= 0) return ''
        const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000))
        if (diffSec < 60) return t('timeJustNow')
        const mins = Math.floor(diffSec / 60)
        if (mins < 60) return t('timeMinsAgo', { n: mins })
        const hours = Math.floor(mins / 60)
        if (hours < 24) return t('timeHoursAgo', { n: hours })
        return t('timeDaysAgo', { n: Math.floor(hours / 24) })
      }

      const Glyph = ({ Comp, fallback, size = 14 }) => (Comp
        ? h(Comp, { size, 'aria-hidden': true })
        : h('span', { 'aria-hidden': true }, fallback))

      const actionBtn = ({ variant = 'outline', size = 'sm', icon, className, tip, ...rest }, ...children) => {
        const ButtonComp = prim.Button
        const el = ButtonComp
          ? h(ButtonComp, { variant, size, icon, className, title: !prim.Tooltip && tip ? tip : undefined, ...rest }, ...children)
          : h('button', { type: rest.type ?? 'button', className, title: tip, ...rest }, icon, ...children)
        return prim.Tooltip && tip ? h(prim.Tooltip, { label: tip, side: 'top', portal: true }, el) : el
      }

      function RecipeModal({ initial, skills, descriptions, busy, onSave, onClose }) {
        const [title, setTitle] = React.useState(initial?.title ?? '')
        const [stage, setStage] = React.useState(initial?.stage ?? 'plan')
        const [picked, setPicked] = React.useState(() => [...(initial?.skills ?? [])])
        const [prompt, setPrompt] = React.useState(initial?.prompt ?? '')
        const [filter, setFilter] = React.useState('')
        const [error, setError] = React.useState(null)
        const [saving, setSaving] = React.useState(false)
        const pending = React.useRef(false)
        const fallbackRef = React.useRef(null)
        const close = () => { if (!pending.current) onClose() }
        const closeRef = React.useRef(close)
        closeRef.current = close

        React.useEffect(() => {
          if (prim.Modal || typeof document === 'undefined') return undefined
          const prevFocus = document.activeElement
          const modalEl = fallbackRef.current
          const target = modalEl?.querySelector?.('[data-modal-autofocus]') || modalEl
          target?.focus?.({ preventScroll: true })
          const onKey = e => {
            if (e.isComposing || e.keyCode === 229 || e.defaultPrevented) return
            if (e.key === 'Escape') {
              e.preventDefault()
              closeRef.current()
            }
          }
          document.addEventListener('keydown', onKey)
          return () => {
            document.removeEventListener('keydown', onKey)
            if (prevFocus instanceof HTMLElement) prevFocus.focus({ preventScroll: true })
          }
        }, [])

        const filteredSkills = React.useMemo(() => {
          const q = filter.trim().toLowerCase()
          const list = skills.filter(s => {
            if (!q) return true
            const hay = `${s.name} ${descriptions[s.name] ?? ''} ${s.description ?? ''}`.toLowerCase()
            return hay.includes(q)
          })
          return list.slice(0, 48)
        }, [skills, filter, descriptions])

        const toggleSkill = name => {
          setPicked(prev => (prev.includes(name) ? prev.filter(n => n !== name) : prev.length < 8 ? [...prev, name] : prev))
        }

        const submit = async () => {
          if (pending.current || busy) return
          const cleanTitle = title.trim()
          if (!cleanTitle) { setError(t('errNeedTitle')); return }
          if (picked.length === 0) { setError(t('errNeedSkills')); return }
          pending.current = true
          setSaving(true)
          setError(null)
          try {
            const recipe = {
              id: initial?.id || slugifyRecipeId(cleanTitle),
              title: cleanTitle,
              stage,
              skills: picked,
              ...(prompt.trim() ? { prompt: prompt.trim() } : {}),
            }
            const result = await onSave(recipe)
            if (result?.ok === true) onClose()
            else setError(result?.error || t('recipeBusy'))
          } catch (err) {
            setError(err?.message ?? 'Error')
          } finally {
            pending.current = false
            setSaving(false)
          }
        }

        const onInputKey = e => {
          if (e.nativeEvent?.isComposing || e.keyCode === 229) return
          if (e.key === 'Escape') {
            e.preventDefault()
            close()
          }
        }

        const content = h('div', { className: 'dcs-rm-body' },
          h('div', { className: 'dcs-rm-head' },
            h('h3', { className: 'dcs-rm-title' }, t(initial ? 'modalEditTitle' : 'modalCreateTitle')),
            actionBtn({
              variant: 'ghost',
              className: 'dcs-icon-btn',
              icon: h(Glyph, { Comp: prim.IconCloseOutlineRegular, fallback: '×' }),
              'aria-label': t('cancel'),
              disabled: saving,
              onClick: close,
            })),
          h('fieldset', { className: 'dcs-rm-fields', disabled: saving },
            h('label', { className: 'dcs-rm-field' },
              h('span', { className: 'dcs-rm-label' }, t('fieldTitle')),
              prim.Input
                ? h(prim.Input, {
                  value: title,
                  placeholder: t('fieldTitlePlaceholder'),
                  'data-modal-autofocus': true,
                  onChange: e => setTitle(e.target.value),
                  onKeyDown: onInputKey,
                })
                : h('input', {
                  type: 'text',
                  className: 'dcs-raw-input',
                  value: title,
                  placeholder: t('fieldTitlePlaceholder'),
                  onChange: e => setTitle(e.target.value),
                  onKeyDown: onInputKey,
                })),
            h('div', { className: 'dcs-rm-field' },
              h('span', { className: 'dcs-rm-label' }, t('fieldStage')),
              h('div', { className: 'dcs-rm-stages' },
                store.STAGE_DEFS.map(st => h('button', {
                  key: st.id,
                  type: 'button',
                  className: `dcs-pill-btn${stage === st.id ? ' is-active' : ''}`,
                  'aria-pressed': stage === st.id,
                  onClick: () => setStage(st.id),
                }, t(STAGE_TITLE_KEY[st.id]))))),
            h('div', { className: 'dcs-rm-field' },
              h('span', { className: 'dcs-rm-label' }, `${t('fieldSkills')} (${picked.length}/8)`),
              picked.length > 0 ? h('div', { className: 'dcs-rm-picked' },
                picked.map(name => h('button', {
                  key: name,
                  type: 'button',
                  className: 'dcs-pill-btn is-active',
                  onClick: () => toggleSkill(name),
                }, `${skills.some(skill => skill.name === name) ? `/${name}` : t('recipeMissing', { name })} ×`))) : null,
              prim.Input
                ? h(prim.Input, {
                  icon: h(Glyph, { Comp: prim.IconSearchOutlineRegular, fallback: '⌕' }),
                  value: filter,
                  placeholder: t('fieldSkillFilter'),
                  onChange: e => setFilter(e.target.value),
                  onKeyDown: onInputKey,
                })
                : h('input', {
                  type: 'search',
                  className: 'dcs-raw-input',
                  value: filter,
                  placeholder: t('fieldSkillFilter'),
                  onChange: e => setFilter(e.target.value),
                  onKeyDown: onInputKey,
                }),
              h('div', { className: 'dcs-rm-skill-grid' },
                filteredSkills.map(s => {
                  const active = picked.includes(s.name)
                  return h('button', {
                    key: s.name,
                    type: 'button',
                    className: `dcs-pill-btn${active ? ' is-active' : ''}`,
                    'aria-pressed': active,
                    title: descriptions[s.name] || s.description,
                    onClick: () => toggleSkill(s.name),
                  }, `/${s.name}`)
                }))),
            h('label', { className: 'dcs-rm-field' },
              h('span', { className: 'dcs-rm-label' }, t('fieldPrompt')),
              h('textarea', {
                className: 'dcs-rm-textarea',
                rows: 3,
                value: prompt,
                placeholder: t('fieldPromptPlaceholder'),
                onChange: e => setPrompt(e.target.value),
                onKeyDown: onInputKey,
              }))),
          h('div', { className: 'dcs-rm-foot' },
            error ? h('p', { className: 'dcs-rm-err', role: 'alert' }, error) : null,
            actionBtn({ variant: 'outline', onClick: close, disabled: saving }, t('cancel')),
            actionBtn({ variant: 'primary', onClick: () => { void submit() }, disabled: saving || busy }, t('save'))))

        if (prim.Modal) {
          return h(prim.Modal, {
            open: true,
            headless: true,
            title: t(initial ? 'modalEditTitle' : 'modalCreateTitle'),
            rootClassName: 'dcs-rm-modal-root',
            className: 'dcs-rm-modal',
            onClose: close,
          }, content)
        }
        return h('div', {
          className: 'dcs-rm-backdrop',
          role: 'dialog',
          'aria-modal': true,
          onClick: e => { if (e.target === e.currentTarget) close() },
        },
        h('div', { className: 'dcs-rm-modal', ref: fallbackRef, tabIndex: -1 }, content))
      }

      function Page() {
        const tick = React.useSyncExternalStore(store.subscribe, store.getVersion)
        const activeSessionId = store.getActiveSessionId()
        const [tab, setTab] = React.useState('workflows')
        const [filter, setFilter] = React.useState('all')
        const [sort, setSort] = React.useState('manual')
        const [query, setQuery] = React.useState('')
        const [selected, setSelected] = React.useState(null)
        const [mobileView, setMobileView] = React.useState('list')
        const [bodyMode, setBodyMode] = React.useState('rendered')
        const [busyKey, setBusyKey] = React.useState(null)
        const mutating = React.useRef(false)
        const [feedback, setFeedback] = React.useState(null)
        const [copiedPath, setCopiedPath] = React.useState(false)
        const [recipeModal, setRecipeModal] = React.useState(null)
        const detailCacheRef = React.useRef(new Map())
        const [detailState, setDetailState] = React.useState({ name: null, phase: 'idle', data: null })

        React.useEffect(() => {
          void store.loadState()
          if (activeSessionId) {
            void store.loadCatalog(activeSessionId)
            void store.loadSessionActivity(activeSessionId)
          }
        }, [activeSessionId])

        React.useEffect(() => {
          const focus = store.consumePendingFocus()
          if (!focus) return
          const skillName = focus.skillName || focus.skill || focus.id || ''
          if (focus.tab) setTab(focus.tab)
          else if (skillName) setTab('library')
          if (skillName) {
            setQuery('')
            setFilter('all')
            setSelected(skillName)
            setMobileView('detail')
          }
        }, [tick])

        const state = store.getState()
        const stateMeta = store.getStateMeta()
        const catalog = activeSessionId ? store.getCatalog(activeSessionId) : { phase: 'ready', skills: [] }
        const sessionActivity = activeSessionId ? store.getSessionActivity(activeSessionId) : { phase: 'idle', data: null }
        const descriptions = state?.descriptions ?? {}
        const counts = state?.counts ?? {}
        const manualCounts = state?.manualCounts ?? {}
        const lastUsedAt = state?.lastUsedAt ?? {}
        const pinnedSet = new Set(state?.pinned ?? [])
        const stickySet = new Set(state?.sticky ?? [])
        const mutedSet = new Set(state?.muted ?? [])
        const sessionStickyList = store.effectiveSticky(state, activeSessionId)
        const sessionStickySet = new Set(sessionStickyList)
        const sessionOverride = activeSessionId && state?.sessionSticky?.[activeSessionId]
          ? state.sessionSticky[activeSessionId]
          : { on: [], off: [] }

        const skills = React.useMemo(() => {
          const map = new Map()
          for (const sk of catalog.skills ?? []) {
            map.set(sk.name, sk)
          }
          if (!activeSessionId && state) {
            const names = new Set([
              ...(state.pinned ?? []),
              ...(state.sticky ?? []),
              ...Object.keys(state.counts ?? {}),
              ...Object.keys(state.manualCounts ?? {}),
            ])
            for (const name of names) {
              map.set(name, { name, description: descriptions[name] ?? '', modelInvocable: true })
            }
          }
          return [...map.values()].map(sk => {
            const total = store.countOf(counts, sk.name)
            const manual = store.countOf(manualCounts, sk.name)
            const auto = Math.max(0, total - manual)
            return {
              ...sk,
              summary: Object.hasOwn(descriptions, sk.name) ? descriptions[sk.name] : null,
              total,
              manual,
              auto,
              lastAt: Object.hasOwn(lastUsedAt, sk.name) ? lastUsedAt[sk.name] : 0,
              pinned: pinnedSet.has(sk.name),
              sticky: stickySet.has(sk.name),
              sessionSticky: sessionStickySet.has(sk.name),
              muted: mutedSet.has(sk.name),
            }
          })
        }, [catalog.skills, state, descriptions, counts, manualCounts, lastUsedAt, activeSessionId])

        const skillMap = React.useMemo(() => new Map(skills.map(s => [s.name, s])), [skills])

        const defaultSkill = React.useMemo(() => {
          for (const name of sessionStickyList) {
            const hit = skillMap.get(name)
            if (hit) return hit
          }
          for (const name of state?.sticky ?? []) {
            const hit = skillMap.get(name)
            if (hit) return hit
          }
          for (const name of state?.pinned ?? []) {
            const hit = skillMap.get(name)
            if (hit) return hit
          }
          return skills[0] ?? null
        }, [skills, skillMap, sessionStickyList, state?.sticky, state?.pinned])

        const filterCounts = React.useMemo(() => {
          let sticky = 0
          let pinned = 0
          let manualOnly = 0
          let active = 0
          let unused = 0
          let muted = 0
          for (const s of skills) {
            if (s.muted) { muted += 1; continue }
            if (s.sticky || s.sessionSticky) sticky += 1
            if (s.pinned) pinned += 1
            if (s.modelInvocable === false) manualOnly += 1
            if (s.total > 0) active += 1
            else unused += 1
          }
          return { all: skills.length, sticky, pinned, manualOnly, active, unused, muted }
        }, [skills])

        const filteredLibrary = React.useMemo(() => {
          const terms = query.trim().toLowerCase().split(/\s+/u).filter(Boolean)
          return skills.filter(s => {
            if (filter === 'sticky' && !s.sticky && !s.sessionSticky) return false
            if (filter === 'pinned' && !s.pinned) return false
            if (filter === 'manualOnly' && s.modelInvocable !== false) return false
            if (filter === 'active' && s.total === 0) return false
            if (filter === 'unused' && s.total > 0) return false
            if (filter === 'muted' && !s.muted) return false
            if (filter !== 'muted' && filter !== 'all' && s.muted) return false
            if (terms.length === 0) return true
            const hay = `${s.name} /${s.name} ${s.summary ?? ''} ${s.description ?? ''} ${s.whenToUse ?? ''}`.toLowerCase()
            return terms.every(term => hay.includes(term))
          }).toSorted((a, b) => {
            if (sort === 'manual') {
              return Number(b.sticky) - Number(a.sticky)
                || Number(b.pinned) - Number(a.pinned)
                || b.manual - a.manual
                || b.total - a.total
                || a.name.localeCompare(b.name)
            }
            if (sort === 'total') return b.total - a.total || b.manual - a.manual || a.name.localeCompare(b.name)
            if (sort === 'recent') return b.lastAt - a.lastAt || b.total - a.total || a.name.localeCompare(b.name)
            return a.name.localeCompare(b.name)
          })
        }, [skills, filter, sort, query])

        const currentSkill = selected !== null
          ? skillMap.get(selected)
          : (tab === 'library' ? filteredLibrary[0] : null) ?? defaultSkill

        React.useEffect(() => {
          const name = currentSkill?.name
          if (!name) {
            setDetailState({ name: null, phase: 'idle', data: null })
            return
          }
          const cacheKey = `${activeSessionId ?? ''}:${name}`
          const cached = detailCacheRef.current.get(cacheKey)
          if (cached) {
            setDetailState({ name, phase: 'ready', data: cached })
            return
          }
          let cancelled = false
          setDetailState({ name, phase: 'loading', data: null })
          void store.fetchSkillDetail(name, activeSessionId).then(data => {
            if (cancelled) return
            detailCacheRef.current.set(cacheKey, data)
            if (detailCacheRef.current.size > 120) {
              const first = detailCacheRef.current.keys().next().value
              if (first !== undefined) detailCacheRef.current.delete(first)
            }
            setDetailState({ name, phase: 'ready', data })
          }).catch(() => {
            if (!cancelled) setDetailState({ name, phase: 'error', data: null })
          })
          return () => { cancelled = true }
        }, [currentSkill?.name, activeSessionId])

        const runMutate = async (key, op, fb) => {
          if (mutating.current) return { ok: false, error: t('recipeBusy') }
          mutating.current = true
          setBusyKey(key)
          try {
            await store.mutate(op)
            if (fb) setFeedback(fb)
            return { ok: true }
          } catch (err) {
            const error = err?.message || 'Error'
            if (op.action !== 'upsert_recipe') setFeedback(error)
            return { ok: false, error }
          } finally {
            mutating.current = false
            setBusyKey(null)
          }
        }

        const refreshAll = () => {
          detailCacheRef.current.clear()
          void store.loadState(true)
          if (activeSessionId) {
            void store.loadCatalog(activeSessionId, true)
            void store.loadSessionActivity(activeSessionId, true)
          }
        }

        const recipes = [
          ...(state?.recipes ?? []).map(r => ({ ...r, displayTitle: r.title, builtin: false })),
          ...store.DEFAULT_RECIPES.map(r => ({ ...r, displayTitle: t(r.titleKey), builtin: true })),
        ].map(r => ({ ...r, preview: store.previewRecipe(activeSessionId, r) }))
          .filter(r => !r.builtin || r.preview?.available.length)

        const stageGroups = store.STAGE_DEFS
          .filter(st => st.id !== 'custom')
          .map(st => {
            const mapped = (store.STAGE_SKILL_MAP[st.id] ?? [])
              .map(name => skillMap.get(name))
              .filter(s => s && !s.muted)
            return { ...st, items: mapped }
          })
          .filter(g => g.items.length > 0)

        const formatRowCounts = sk => {
          const parts = []
          if (sk.manual > 0) parts.push(t('manualShort', { n: sk.manual }))
          if (sk.auto > 0) parts.push(t('autoShort', { n: sk.auto }))
          return parts.join(' · ')
        }

        const renderWorkflowsTab = () => h('div', { className: 'dcs-pane-scroll' },
          h('div', { className: 'dcs-sec-head' },
            h('h3', { className: 'dcs-sec-title' }, t('recipesTitle')),
            actionBtn({
              variant: 'outline',
              size: 'sm',
              icon: h(Glyph, { Comp: prim.IconAppsAddOutlineRegular, fallback: '+' }),
              onClick: () => setRecipeModal({ mode: 'create', initial: null }),
            }, t('newRecipe'))),
          catalog.error ? h('p', { className: 'dcs-empty-txt', role: 'alert' }, t('catalogUnavailable')) : null,
          recipes.length === 0
            ? h('p', { className: 'dcs-empty-txt' }, t('recipesEmpty'))
            : h('div', { className: 'dcs-recipe-grid' },
              recipes.map(recipe => h('div', { key: recipe.id, className: 'dcs-recipe-card' },
                h('div', { className: 'dcs-recipe-top' },
                  h('span', { className: 'dcs-recipe-name', title: recipe.displayTitle }, recipe.displayTitle),
                  h('span', { className: 'dcs-tag' }, recipe.builtin ? t('recipeBuiltin') : t(STAGE_TITLE_KEY[recipe.stage] ?? 'stageCustom'))),
                h('div', { className: 'dcs-recipe-skills' },
                  recipe.skills.map(name => h('button', {
                    key: name,
                    type: 'button',
                    className: 'dcs-mini-chip',
                    onClick: () => { setSelected(name); setMobileView('detail') },
                  }, `/${name}`))),
                recipe.preview?.missing.length ? h('p', { className: 'dcs-recipe-skip' },
                  t('recipeSkip', { names: recipe.preview.missing.map(name => `/${name}`).join(' ') })) : null,
                recipe.prompt ? h('p', { className: 'dcs-recipe-prompt', title: recipe.prompt }, recipe.prompt) : null,
                h('div', { className: 'dcs-recipe-acts' },
                  actionBtn({
                    variant: 'outline',
                    size: 'sm',
                    className: 'dcs-recipe-apply',
                    icon: h(Glyph, { Comp: prim.IconRightUpOutlineRegular, fallback: '↗', size: 13 }),
                    disabled: !recipe.preview?.available.length,
                    onClick: () => {
                      if (store.applyRecipe(activeSessionId, recipe)) {
                        setFeedback(t('feedbackRecipeApplied', { title: recipe.displayTitle }))
                      }
                    },
                  }, t('recipeApply')),
                  !recipe.builtin ? h('div', { className: 'dcs-recipe-manage' },
                    actionBtn({
                      variant: 'ghost',
                      size: 'sm',
                      className: 'dcs-icon-btn',
                      icon: h(Glyph, { Comp: prim.IconEditOutlineRegular, fallback: '✎', size: 13 }),
                      'aria-label': t('recipeEdit'),
                      tip: t('recipeEdit'),
                      onClick: () => setRecipeModal({ mode: 'edit', initial: recipe }),
                    }),
                    actionBtn({
                      variant: 'ghost',
                      size: 'sm',
                      className: 'dcs-icon-btn',
                      icon: h(Glyph, { Comp: prim.IconTrashOutlineRegular, fallback: '⌫', size: 13 }),
                      'aria-label': t('recipeDelete'),
                      tip: t('recipeDelete'),
                      onClick: () => { void runMutate(`del:${recipe.id}`, { action: 'delete_recipe', id: recipe.id }, t('feedbackSaved')) },
                    })) : null)))),
          h('div', { className: 'dcs-sec-head dcs-sec-spaced' },
            h('h3', { className: 'dcs-sec-title' }, t('stagesTitle'))),
          stageGroups.length === 0
            ? h('p', { className: 'dcs-empty-txt' }, t('stagesEmpty'))
            : stageGroups.map(group => h('div', { key: group.id, className: 'dcs-stage-block' },
              h('h4', { className: 'dcs-stage-name' }, `${t(STAGE_TITLE_KEY[group.id])} · ${group.items.length}`),
              h('div', { className: 'dcs-stage-grid' },
                group.items.map(sk => {
                  const countStr = formatRowCounts(sk)
                  return h('div', {
                    key: sk.name,
                    className: `dcs-stage-card${currentSkill?.name === sk.name ? ' is-selected' : ''}`,
                  },
                  h('button', {
                    type: 'button',
                    className: 'dcs-stage-card-main',
                    onClick: () => { setSelected(sk.name); setMobileView('detail') },
                  },
                  h('div', { className: 'dcs-stage-card-head' },
                    h('span', { className: 'dcs-mono-name', title: `/${sk.name}` }, `/${sk.name}`),
                    sk.sticky ? h('span', { className: 'dcs-tag is-accent' }, t('badgeSticky')) : null,
                    countStr ? h('span', { className: 'dcs-stat-mini' }, countStr) : null),
                  h('p', { className: 'dcs-stage-card-desc' }, sk.summary || sk.description)),
                  activeSessionId ? h('button', {
                    type: 'button',
                    className: 'dcs-stage-attach',
                    'aria-label': t('actionAttach'),
                    title: t('actionAttach'),
                    onClick: () => {
                      store.addOneShot(activeSessionId, sk.name)
                      setFeedback(t('feedbackAttached', { name: sk.name }))
                    },
                  }, h(Glyph, { Comp: prim.IconRightUpOutlineRegular, fallback: '↗', size: 13 })) : null)
                })))))

        const filterPills = [
          ['all', 'filterAll', filterCounts.all],
          ['sticky', 'filterSticky', filterCounts.sticky],
          ['pinned', 'filterPinned', filterCounts.pinned],
          ['manualOnly', 'filterManualOnly', filterCounts.manualOnly],
          ['active', 'filterActive', filterCounts.active],
          ['unused', 'filterUnused', filterCounts.unused],
          ['muted', 'filterMuted', filterCounts.muted],
        ]
        const sortOptions = [
          { value: 'manual', label: t('sortManual') },
          { value: 'total', label: t('sortTotal') },
          { value: 'recent', label: t('sortRecent') },
          { value: 'name', label: t('sortName') },
        ]

        const onSearchKey = e => {
          if (e.nativeEvent?.isComposing || e.keyCode === 229) return
          if (e.key === 'Escape' && query) {
            e.preventDefault()
            setQuery('')
          }
        }

        const renderLibraryTab = () => h('div', { className: 'dcs-lib-wrap' },
          !(catalog.error || (skills.length === 0 && !query))
            ? h('div', { className: 'dcs-lib-controls' },
              prim.Input
                ? h(prim.Input, {
                  className: 'dcs-search',
                  icon: h(Glyph, { Comp: prim.IconSearchOutlineRegular, fallback: '⌕' }),
                  type: 'search',
                  value: query,
                  placeholder: t('searchPlaceholder'),
                  'aria-label': t('searchPlaceholder'),
                  onChange: e => setQuery(e.target.value),
                  onKeyDown: onSearchKey,
                })
                : h('input', {
                  type: 'search',
                  className: 'dcs-raw-input dcs-search',
                  value: query,
                  placeholder: t('searchPlaceholder'),
                  onChange: e => setQuery(e.target.value),
                  onKeyDown: onSearchKey,
                }),
              h('div', { className: 'dcs-lib-toolbar-row' },
                h('div', { className: 'dcs-filter-bar' },
                  filterPills.map(([key, labelKey, count]) => h('button', {
                    key,
                    type: 'button',
                    className: `dcs-pill-btn${filter === key ? ' is-active' : ''}`,
                    'aria-pressed': filter === key,
                    onClick: () => setFilter(key),
                  }, `${t(labelKey)} `, h('span', { className: 'dcs-pill-num' }, count)))),
                prim.SegmentedControl
                  ? h(prim.SegmentedControl, {
                    value: sort,
                    label: 'sort',
                    options: sortOptions,
                    onChange: setSort,
                  })
                  : h('div', { className: 'dcs-sort-row' }, sortOptions.map(o => h('button', {
                    key: o.value,
                    type: 'button',
                    className: `dcs-pill-btn${sort === o.value ? ' is-active' : ''}`,
                    onClick: () => setSort(o.value),
                  }, o.label)))))
            : null,
          h('div', { className: 'dcs-pane-scroll dcs-lib-scroll' },
            catalog.error
              ? h('div', { className: 'dcs-empty-box', role: 'alert' },
                h('p', null, t('catalogUnavailable')))
              : filteredLibrary.length === 0
                ? h('div', { className: 'dcs-empty-box' },
                  h('p', null, t('emptyMatches')),
                  filter !== 'all' || query
                    ? actionBtn({ variant: 'outline', onClick: () => { setFilter('all'); setQuery('') } }, t('resetFilters'))
                    : null)
                : h('ul', { className: 'dcs-lib-list' },
                filteredLibrary.map(sk => {
                  const countStr = formatRowCounts(sk)
                  return h('li', {
                    key: sk.name,
                    className: `dcs-lib-row${currentSkill?.name === sk.name ? ' is-selected' : ''}${sk.muted ? ' is-muted' : ''}`,
                  },
                  h('button', {
                    type: 'button',
                    className: 'dcs-lib-row-main',
                    onClick: () => { setSelected(sk.name); setMobileView('detail') },
                  },
                  h('div', { className: 'dcs-lib-row-top' },
                    h('span', { className: 'dcs-mono-name', title: `/${sk.name}` }, `/${sk.name}`),
                    sk.sticky ? h('span', { className: 'dcs-tag is-accent' }, t('badgeSticky')) : null,
                    sk.modelInvocable === false ? h('span', { className: 'dcs-tag' }, t('badgeManualOnly')) : null,
                    sk.muted ? h('span', { className: 'dcs-tag' }, t('badgeMuted')) : null,
                    countStr ? h('span', { className: 'dcs-lib-counts' }, countStr) : null),
                  h('div', { className: 'dcs-lib-row-desc', title: sk.summary || sk.description }, sk.summary || sk.description)),
                  h('div', { className: 'dcs-lib-row-acts' },
                    actionBtn({
                      variant: 'ghost',
                      className: `dcs-icon-btn${sk.sticky ? ' is-on' : ' is-subtle'}`,
                      icon: h(Glyph, { Comp: prim.IconSparkleRegular, fallback: '⚡' }),
                      'aria-pressed': sk.sticky,
                      'aria-label': t(sk.sticky ? 'actionStickyOn' : 'actionStickyOff'),
                      tip: t(sk.sticky ? 'actionStickyOn' : 'actionStickyOff'),
                      disabled: busyKey !== null,
                      onClick: () => { void runMutate(`st:${sk.name}`, { action: 'sticky', name: sk.name, sticky: !sk.sticky }) },
                    }),
                    actionBtn({
                      variant: 'ghost',
                      className: `dcs-icon-btn${sk.pinned ? ' is-on' : ' is-subtle'}`,
                      icon: h(Glyph, { Comp: sk.pinned ? prim.IconPinFillRegular : prim.IconPinOutlineRegular, fallback: '•' }),
                      'aria-pressed': sk.pinned,
                      'aria-label': t(sk.pinned ? 'actionPinOn' : 'actionPinOff'),
                      tip: t(sk.pinned ? 'actionPinOn' : 'actionPinOff'),
                      disabled: busyKey !== null,
                      onClick: () => { void runMutate(`pin:${sk.name}`, { action: 'pin', name: sk.name, pinned: !sk.pinned }) },
                    }),
                    actionBtn({
                      variant: 'ghost',
                      className: `dcs-icon-btn${sk.muted ? ' is-warn' : ' is-subtle'}`,
                      icon: h(Glyph, { Comp: sk.muted ? prim.IconEyeOutlineRegular : prim.IconEyeOffOutlineRegular, fallback: '⊘' }),
                      'aria-pressed': sk.muted,
                      'aria-label': t(sk.muted ? 'actionMuteOn' : 'actionMuteOff'),
                      tip: t(sk.muted ? 'actionMuteOn' : 'actionMuteOff'),
                      disabled: busyKey !== null,
                      onClick: () => { void runMutate(`mute:${sk.name}`, { action: 'mute', name: sk.name, muted: !sk.muted }) },
                    })))
                }))))

        const renderSessionTab = () => {
          if (!activeSessionId) {
            return h('div', { className: 'dcs-empty-box' }, h('p', null, t('noSession')))
          }
          const events = sessionActivity.data?.events ?? []
          const stickyCandidates = [...new Set([
            ...(state?.sticky ?? []),
            ...(sessionOverride.on ?? []),
            ...(state?.pinned ?? []),
          ])]
          return h('div', { className: 'dcs-pane-scroll' },
            h('div', { className: 'dcs-sec-head' },
              h('h3', { className: 'dcs-sec-title' }, t('sessionStickyTitle'))),
            h('p', { className: 'dcs-sec-sub' }, t('sessionStickyDesc')),
            stickyCandidates.length === 0
              ? h('p', { className: 'dcs-empty-txt' }, t('sessionStickyEmpty'))
              : h('div', { className: 'dcs-sess-list' },
                stickyCandidates.map(name => {
                  const isOn = sessionStickySet.has(name)
                  const isGlobal = stickySet.has(name)
                  const isPaused = isGlobal && (sessionOverride.off ?? []).includes(name)
                  const isLocalOn = !isGlobal && (sessionOverride.on ?? []).includes(name)
                  const statusLabel = isPaused ? t('sessionPaused') : isLocalOn ? t('sessionLocalOn') : isGlobal ? t('sessionInherited') : ''
                  return h('div', { key: name, className: `dcs-sess-row${currentSkill?.name === name ? ' is-selected' : ''}` },
                    h('button', {
                      type: 'button',
                      className: 'dcs-sess-row-main',
                      onClick: () => { setSelected(name); setMobileView('detail') },
                    },
                    h('span', { className: 'dcs-mono-name', title: `/${name}` }, `/${name}`),
                    statusLabel ? h('span', { className: `dcs-tag${isOn ? ' is-accent' : ''}` }, statusLabel) : null,
                    descriptions[name] ? h('span', { className: 'dcs-sess-desc', title: descriptions[name] }, descriptions[name]) : null),
                    prim.Switch
                      ? h(prim.Switch, {
                        checked: isOn,
                        disabled: busyKey !== null,
                        label: `/${name}`,
                        onChange: active => { void runMutate(`ss:${name}`, { action: 'session_sticky', sessionId: activeSessionId, name, active }) },
                      })
                      : h('button', {
                        type: 'button',
                        className: `dcs-pill-btn${isOn ? ' is-active' : ''}`,
                        onClick: () => { void runMutate(`ss:${name}`, { action: 'session_sticky', sessionId: activeSessionId, name, active: !isOn }) },
                      }, isOn ? 'ON' : 'OFF'))
                })),
            h('div', { className: 'dcs-sec-head dcs-sec-spaced' },
              h('h3', { className: 'dcs-sec-title' }, `${t('sessionEventsTitle')} · ${events.length}`)),
            events.length === 0
              ? h('p', { className: 'dcs-empty-txt' }, t('sessionEventsEmpty'))
              : h('ul', { className: 'dcs-lib-list' },
                events.map(ev => h('li', { key: `${ev.name}:${ev.mode}`, className: 'dcs-lib-row' },
                  h('button', {
                    type: 'button',
                    className: 'dcs-lib-row-main',
                    onClick: () => { setSelected(ev.name); setMobileView('detail') },
                  },
                  h('div', { className: 'dcs-lib-row-top' },
                    h('span', { className: 'dcs-mono-name', title: `/${ev.name}` }, `/${ev.name}`),
                    h('span', { className: `dcs-tag${ev.mode === 'manual' ? ' is-accent' : ''}` }, t(ev.mode === 'manual' ? 'sessionModeManual' : 'sessionModeAuto')),
                    h('span', { className: 'dcs-lib-counts' }, t('sessionTimes', { n: ev.count }))),
                  h('div', { className: 'dcs-lib-row-desc' },
                    [ev.lastAt ? formatTimeAgo(ev.lastAt) : '', descriptions[ev.name] || skillMap.get(ev.name)?.description || ''].filter(Boolean).join(' · ')))))))
        }

        const mdLabels = {
          copy: t('mdCopy'),
          copied: t('mdCopied'),
          wrap: t('mdWrap'),
          unwrap: t('mdUnwrap'),
        }

        const renderDetailPane = () => {
          const backBtn = actionBtn({
            variant: 'ghost',
            className: 'dcs-mobile-back',
            icon: h(Glyph, { Comp: prim.IconChevronLeftOutlineRegular, fallback: '‹' }),
            onClick: () => setMobileView('list'),
          }, t('backToList'))

          if (!currentSkill) {
            return h('section', { className: 'dcs-detail', 'aria-label': t('detailTitle') },
              backBtn,
              h('p', { className: 'dcs-empty-txt' }, selected === null ? t('selectHint')
                : catalog.error ? t('catalogUnavailable')
                  : catalog.phase !== 'ready' ? t('loading') : t('recipeMissing', { name: selected })),
              recipes.filter(recipe => !recipe.builtin && recipe.preview?.missing.includes(selected)).map(recipe =>
                actionBtn({ key: recipe.id, onClick: () => setRecipeModal({ mode: 'edit', initial: recipe }) },
                  t('recipeFix', { title: recipe.displayTitle }))))
          }

          const detail = detailState.name === currentSkill.name ? detailState.data : null
          const detailLoading = detailState.name === currentSkill.name && detailState.phase === 'loading'
          const filePath = detail?.path || currentSkill.path || null
          const rawSource = detail?.source || currentSkill.source || null
          const sourceKeyMap = {
            'user-agents': 'sourceUser',
            'user-dsh': 'sourceUser',
            user: 'sourceUser',
            project: 'sourceProject',
            workspace: 'sourceProject',
            builtin: 'sourceBuiltin',
            bundled: 'sourceBuiltin',
            custom: 'sourceCustom',
            remote: 'sourceRemote',
            plugin: 'sourcePlugin',
          }
          const sourceLabel = rawSource ? (sourceKeyMap[rawSource] ? t(sourceKeyMap[rawSource]) : rawSource) : null
          const contentText = detail?.found ? detail.content : ''
          const lastText = currentSkill.lastAt > 0
            ? t('lastUsed', { time: formatTimeAgo(currentSkill.lastAt) })
            : t('neverUsed')

          const copyPath = async () => {
            if (!filePath) return
            try {
              const ok = typeof prim.writeClipboard === 'function' ? await prim.writeClipboard(filePath) : false
              if (ok !== true) return
              setCopiedPath(true)
              setTimeout(() => setCopiedPath(false), 1600)
            } catch {}
          }

          return h('section', { className: 'dcs-detail', 'aria-label': t('detailTitle') },
            backBtn,
            h('div', { className: 'dcs-detail-head' },
              h('h2', { className: 'dcs-detail-name' }, `/${currentSkill.name}`),
              h('div', { className: 'dcs-detail-badges' },
                currentSkill.sticky ? h('span', { className: 'dcs-tag is-accent' }, t('badgeSticky')) : null,
                currentSkill.modelInvocable === false
                  ? h('span', { className: 'dcs-tag' }, t('badgeManualOnly'))
                  : h('span', { className: 'dcs-tag' }, t('badgeAuto')),
                sourceLabel ? h('span', { className: 'dcs-tag' }, sourceLabel) : null,
                currentSkill.muted ? h('span', { className: 'dcs-tag' }, t('badgeMuted')) : null)),
            h('p', { className: 'dcs-detail-stats' },
              `${t('statsLine', { manual: currentSkill.manual, auto: currentSkill.auto, total: currentSkill.total })} · ${lastText}`),
            h('div', { className: 'dcs-detail-actions' },
              activeSessionId ? actionBtn({
                variant: 'primary',
                icon: h(Glyph, { Comp: prim.IconRightUpOutlineRegular, fallback: '↗', size: 13 }),
                onClick: () => {
                  store.addOneShot(activeSessionId, currentSkill.name)
                  store.focusSession(activeSessionId)
                },
              }, t('actionAttach')) : null,
              actionBtn({
                variant: 'outline',
                className: `dcs-toggle-btn${currentSkill.sticky ? ' is-active' : ''}`,
                icon: h(Glyph, { Comp: prim.IconSparkleRegular, fallback: '⚡', size: 13 }),
                'aria-pressed': currentSkill.sticky,
                disabled: busyKey !== null,
                onClick: () => { void runMutate(`dst:${currentSkill.name}`, { action: 'sticky', name: currentSkill.name, sticky: !currentSkill.sticky }) },
              }, t(currentSkill.sticky ? 'actionStickyOn' : 'actionStickyOff')),
              activeSessionId ? actionBtn({
                variant: 'outline',
                className: `dcs-toggle-btn${currentSkill.sessionSticky ? ' is-active' : ''}`,
                'aria-pressed': currentSkill.sessionSticky,
                disabled: busyKey !== null,
                onClick: () => { void runMutate(`dss:${currentSkill.name}`, { action: 'session_sticky', sessionId: activeSessionId, name: currentSkill.name, active: !currentSkill.sessionSticky }) },
              }, t(currentSkill.sessionSticky ? 'actionSessionOn' : 'actionSessionOff')) : null,
              actionBtn({
                variant: 'outline',
                className: `dcs-toggle-btn${currentSkill.pinned ? ' is-active' : ''}`,
                icon: h(Glyph, { Comp: currentSkill.pinned ? prim.IconPinFillRegular : prim.IconPinOutlineRegular, fallback: '•', size: 13 }),
                'aria-pressed': currentSkill.pinned,
                disabled: busyKey !== null,
                onClick: () => { void runMutate(`dpin:${currentSkill.name}`, { action: 'pin', name: currentSkill.name, pinned: !currentSkill.pinned }) },
              }, t(currentSkill.pinned ? 'actionPinOn' : 'actionPinOff')),
              actionBtn({
                variant: 'outline',
                className: `dcs-toggle-btn${currentSkill.muted ? ' is-warn' : ''}`,
                icon: h(Glyph, { Comp: currentSkill.muted ? prim.IconEyeOutlineRegular : prim.IconEyeOffOutlineRegular, fallback: '⊘', size: 13 }),
                'aria-pressed': currentSkill.muted,
                disabled: busyKey !== null,
                onClick: () => { void runMutate(`dmute:${currentSkill.name}`, { action: 'mute', name: currentSkill.name, muted: !currentSkill.muted }) },
              }, t(currentSkill.muted ? 'actionMuteOn' : 'actionMuteOff'))),
            filePath ? h('div', { className: 'dcs-path-bar' },
              h('span', { className: 'dcs-path-txt', title: filePath }, filePath),
              h('div', { className: 'dcs-path-acts' },
                actionBtn({
                  variant: 'ghost',
                  size: 'sm',
                  className: 'dcs-path-btn',
                  icon: h(Glyph, { Comp: copiedPath ? prim.IconCheckOutlineRegular : prim.IconCopyOutlineRegular, fallback: '⧉', size: 13 }),
                  onClick: () => { void copyPath() },
                }, t(copiedPath ? 'copied' : 'copyPath')),
                activeSessionId ? actionBtn({
                  variant: 'ghost',
                  size: 'sm',
                  className: 'dcs-path-btn',
                  onClick: () => store.openSkillFile(activeSessionId, currentSkill.name, filePath),
                }, t('openSideFile')) : null)) : null,
            currentSkill.summary ? h('div', { className: 'dcs-dsec' },
              h('h4', null, t('secSummary')),
              h('p', null, currentSkill.summary)) : null,
            h('div', { className: 'dcs-dsec' },
              h('h4', null, t('secAbout')),
              h('p', null, detail?.description || currentSkill.description || '—')),
            (detail?.whenToUse || currentSkill.whenToUse) && (detail?.whenToUse || currentSkill.whenToUse) !== (detail?.description || currentSkill.description)
              ? h('div', { className: 'dcs-dsec' },
                h('h4', null, t('secWhen')),
                h('p', null, detail?.whenToUse || currentSkill.whenToUse))
              : null,
            h('div', { className: 'dcs-dsec' },
              h('div', { className: 'dcs-dsec-head' },
                h('h4', null, t('secBody')),
                contentText ? h('div', { className: 'dcs-view-toggle' },
                  h('button', {
                    type: 'button',
                    className: `dcs-pill-btn${bodyMode === 'rendered' ? ' is-active' : ''}`,
                    onClick: () => setBodyMode('rendered'),
                  }, t('viewRendered')),
                  h('button', {
                    type: 'button',
                    className: `dcs-pill-btn${bodyMode === 'raw' ? ' is-active' : ''}`,
                    onClick: () => setBodyMode('raw'),
                  }, t('viewRaw'))) : null),
              detailLoading
                ? h('p', { className: 'dcs-empty-txt' }, t('bodyLoading'))
                : !contentText
                  ? h('p', { className: 'dcs-empty-txt' }, t('bodyUnavailable'))
                  : bodyMode === 'rendered' && prim.MarkdownText
                    ? h('div', { className: 'dcs-md-box' }, h(prim.MarkdownText, { text: contentText, labels: mdLabels }))
                    : h('pre', { className: 'dcs-raw-body' }, contentText)))
        }

        const tabOptions = [
          { value: 'workflows', label: t('tabWorkflows') },
          { value: 'library', label: t('tabLibrary') },
          { value: 'session', label: t('tabSession') },
        ]

        return h('div', { className: 'dcs-hub' },
          h('header', { className: 'dcs-hub-head' },
            h('h1', { className: 'dcs-hub-title' }, t('title')),
            h('div', { className: 'dcs-hub-tabs' },
              prim.SegmentedControl
                ? h(prim.SegmentedControl, {
                  value: tab,
                  label: t('title'),
                  options: tabOptions,
                  onChange: next => { setTab(next); setMobileView('list') },
                })
                : h('div', { className: 'dcs-sort-row' }, tabOptions.map(o => h('button', {
                  key: o.value,
                  type: 'button',
                  className: `dcs-pill-btn${tab === o.value ? ' is-active' : ''}`,
                  onClick: () => { setTab(o.value); setMobileView('list') },
                }, o.label)))),
            h('div', { className: 'dcs-hub-head-acts' },
              feedback ? h('span', { className: 'dcs-hub-fb', role: 'status' }, feedback) : null,
              actionBtn({
                variant: 'outline',
                icon: h(Glyph, { Comp: prim.IconRefreshOutlineRegular, fallback: '↻' }),
                onClick: refreshAll,
              }, t('refresh')))),
          stateMeta.phase === 'loading' && !state
            ? h('div', { className: 'dcs-empty-box' }, h('p', null, t('loading')))
            : h('div', { className: 'dcs-hub-main', 'data-mobile-view': mobileView },
              h('div', { className: 'dcs-left-pane' },
                tab === 'workflows' ? renderWorkflowsTab() : tab === 'library' ? renderLibraryTab() : renderSessionTab()),
              renderDetailPane()),
          recipeModal ? h(RecipeModal, {
            initial: recipeModal.initial,
            busy: busyKey !== null,
            skills,
            descriptions,
            onClose: () => setRecipeModal(null),
            onSave: recipe => runMutate('save-recipe', { action: 'upsert_recipe', recipe }, t('feedbackSaved')),
          }) : null)
      }

      return {
        Page,
        dispose() {
          for (const d of disposes) d?.()
        },
      }
    }

    return { createPage }
  },
  meta: () => ({
    stylesheets: {
      'client.page.css': { text: () => `
.dcs-hub{container-type:inline-size;box-sizing:border-box;display:flex;flex-direction:column;height:100%;min-height:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13.5px;line-height:1.5;overflow:hidden}
.dcs-hub-head{flex:none;display:flex;align-items:center;flex-wrap:wrap;gap:10px 14px;padding:14px 24px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
[data-platform=darwin] .dcs-hub-head{padding-top:calc(14px + var(--dsh-frame-top-clearance,0px))}
.dcs-hub-tabs{display:flex;align-items:center;min-width:0;max-width:100%}
.dcs-hub-title{margin:0;font-size:17px;line-height:24px;font-weight:600;white-space:nowrap}
.dcs-hub-head-acts{flex:none;display:flex;align-items:center;gap:10px;margin-left:auto}
.dcs-hub-fb{font-size:12px;color:var(--dsw-alias-state-business-primary)}
.dcs-hub-main{flex:1 1 0;min-height:0;display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
.dcs-left-pane{display:flex;flex-direction:column;min-height:0;min-width:0;border-right:.5px solid var(--dsw-alias-border-l1)}
.dcs-pane-scroll{flex:1 1 0;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:16px 20px 28px}
.dcs-lib-scroll{padding-top:8px}
.dcs-sec-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.dcs-sec-spaced{margin-top:22px}
.dcs-sec-title{margin:0;font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary)}
.dcs-sec-sub{margin:-4px 0 12px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.dcs-recipe-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(220px,100%),1fr));gap:10px}
.dcs-recipe-card{display:flex;flex-direction:column;gap:8px;padding:12px 13px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-1);transition:border-color .15s,background-color .15s}
.dcs-recipe-top{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
.dcs-recipe-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;font-size:13px}
.dcs-recipe-skills{display:flex;flex-wrap:wrap;gap:4px}
.dcs-mini-chip{display:inline-flex;align-items:center;min-height:24px;padding:2px 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-secondary);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;line-height:18px;cursor:pointer;box-sizing:border-box}
.dcs-recipe-prompt{margin:0;font-size:12px;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.dcs-recipe-acts{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-top:auto;padding-top:2px}
.dcs-recipe-manage{display:flex;align-items:center;gap:2px}
.dcs-stage-block{margin-bottom:18px}
.dcs-stage-name{margin:0 0 8px;font-size:11.5px;font-weight:500;letter-spacing:.03em;color:var(--dsw-alias-label-tertiary);text-transform:uppercase}
.dcs-stage-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(210px,100%),1fr));gap:8px}
.dcs-stage-card{display:flex;align-items:stretch;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1);overflow:hidden;transition:border-color .15s,background-color .15s}
.dcs-stage-card.is-selected{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 55%,transparent);background:var(--dsw-alias-interactive-bg-active,var(--dsw-alias-bg-layer-2))}
.dcs-stage-card-main{flex:1 1 auto;min-width:0;padding:9px 10px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.dcs-stage-card-head{display:flex;align-items:center;gap:6px;min-width:0}
.dcs-mono-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12.5px;font-weight:500}
.dcs-stat-mini{flex:none;margin-left:auto;font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;white-space:nowrap}
.dcs-stage-card-desc{margin:3px 0 0;font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.dcs-stage-attach{flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;border:0;border-left:.5px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;opacity:.45;transition:opacity .15s,background-color .15s,color .15s}
.dcs-lib-wrap{display:flex;flex-direction:column;flex:1 1 0;min-height:0}
.dcs-lib-controls{flex:none;display:flex;flex-direction:column;gap:8px;padding:12px 20px 10px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.dcs-search{width:100%;min-width:0}
.dcs-lib-toolbar-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}
.dcs-filter-bar{display:flex;flex-wrap:wrap;gap:5px}
.dcs-pill-btn{display:inline-flex;align-items:center;gap:4px;padding:3px 9px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:18px;cursor:pointer;white-space:nowrap;transition:background-color .15s,border-color .15s,color .15s}
.dcs-pill-btn.is-active{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 34%,transparent);background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary);font-weight:500}
.dcs-pill-num{font-size:11px;opacity:.75;font-variant-numeric:tabular-nums}
.dcs-sort-row{display:flex;gap:6px;flex-wrap:wrap}
.dcs-lib-list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:2px}
.dcs-lib-row{display:flex;align-items:center;gap:4px;border-radius:var(--dsw-radius-sm,8px);min-width:0;transition:background-color .12s}
.dcs-lib-row.is-selected{background:var(--dsw-alias-interactive-bg-active,var(--dsw-alias-interactive-bg-hover))}
.dcs-lib-row.is-muted{opacity:.62}
.dcs-lib-row-main{flex:1 1 auto;min-width:0;padding:8px 8px 8px 10px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.dcs-lib-row-top{display:flex;align-items:center;gap:6px;min-width:0}
.dcs-lib-counts{flex:none;margin-left:auto;font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;white-space:nowrap}
.dcs-lib-row-desc{margin-top:2px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.dcs-lib-row-acts{flex:none;display:flex;align-items:center;gap:2px;padding-right:6px}
.dcs-icon-btn.dcs-icon-btn{width:28px;height:28px;padding:0;color:var(--dsw-alias-label-tertiary);transition:opacity .12s,color .12s,background-color .12s}
.dcs-icon-btn.is-subtle{opacity:0}
.dcs-icon-btn.is-on{color:var(--dsw-alias-state-business-primary);opacity:1}
.dcs-icon-btn.is-warn{color:var(--dsw-alias-state-warn-primary);opacity:1}
.dcs-tag{flex:none;display:inline-block;padding:0 6px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-xs,4px);font-size:11px;line-height:17px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.dcs-tag.is-accent{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 26%,transparent);background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary);font-weight:500}
.dcs-sess-list{display:flex;flex-direction:column;gap:6px}
.dcs-sess-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1)}
.dcs-sess-row.is-selected{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 45%,transparent)}
.dcs-sess-row-main{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:8px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.dcs-sess-desc{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:var(--dsw-alias-label-secondary)}
.dcs-detail{min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:18px 22px 28px;overflow-wrap:anywhere}
.dcs-detail-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.dcs-detail-name{margin:0;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:16px;font-weight:600;user-select:text}
.dcs-detail-badges{display:flex;flex-wrap:wrap;gap:6px}
.dcs-detail-stats{margin:6px 0 0;font-size:12px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.dcs-detail-actions{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:12px}
.dcs-toggle-btn.is-active{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 34%,transparent);background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary)}
.dcs-toggle-btn.is-warn{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 34%,transparent);background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.dcs-path-bar{display:flex;align-items:center;gap:8px;margin-top:12px;padding:5px 8px 5px 10px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1)}
.dcs-path-txt{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.dcs-path-acts{flex:none;display:flex;align-items:center;gap:2px}
.dcs-path-btn.dcs-path-btn{flex:none;white-space:nowrap}
.dcs-dsec{margin-top:16px}
.dcs-dsec-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px}
.dcs-dsec h4{margin:0 0 4px;font-size:11px;font-weight:500;letter-spacing:.04em;text-transform:uppercase;color:var(--dsw-alias-label-tertiary)}
.dcs-dsec p{margin:0;font-size:13px;line-height:21px;white-space:pre-wrap}
.dcs-view-toggle{display:flex;gap:4px}
.dcs-md-box{padding:12px 14px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-1);font-size:13px;line-height:1.6}
.dcs-raw-body{margin:0;padding:12px 14px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-bg-layer-1));font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;line-height:1.55;white-space:pre-wrap;word-break:break-word;overflow-x:auto}
.dcs-empty-txt{margin:8px 0;font-size:13px;color:var(--dsw-alias-label-secondary)}
.dcs-empty-box{display:flex;flex-direction:column;align-items:center;gap:10px;padding:36px 20px;text-align:center;color:var(--dsw-alias-label-secondary)}
.dcs-mobile-back.dcs-mobile-back{display:none;margin-bottom:10px}
.dcs-rm-modal{box-sizing:border-box;width:min(560px,100%);max-width:100%;max-height:100%;padding:0;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);overflow:hidden}
.dcs-rm-backdrop{position:fixed;inset:0;z-index:1000;display:flex;align-items:center;justify-content:center;padding:16px;background:var(--dsw-alias-bg-mask-1)}
.dcs-rm-body{display:flex;flex-direction:column;max-height:85dvh}
.dcs-rm-head{display:flex;align-items:center;justify-content:space-between;padding:16px 20px 10px}
.dcs-rm-title{margin:0;font-size:16px;font-weight:600}
.dcs-rm-fields{min-width:0;min-height:0;margin:0;border:0;display:flex;flex-direction:column;gap:12px;padding:4px 20px 16px;overflow-y:auto}
.dcs-rm-field{display:flex;flex-direction:column;gap:6px}
.dcs-rm-label{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.dcs-rm-stages,.dcs-rm-picked,.dcs-rm-skill-grid{display:flex;flex-wrap:wrap;gap:6px}
.dcs-rm-skill-grid{max-height:160px;overflow-y:auto;padding:8px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1)}
.dcs-raw-input,.dcs-rm-textarea{box-sizing:border-box;width:100%;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px}
.dcs-rm-textarea{resize:vertical;min-height:68px}
.dcs-recipe-skip{margin:0;overflow-wrap:anywhere;font-size:12px;color:var(--dsw-alias-state-warn-primary)}
.dcs-rm-err{flex:1;min-width:0;overflow-wrap:anywhere;margin:0;font-size:12px;color:var(--dsw-alias-state-error-primary)}
.dcs-rm-foot{display:flex;justify-content:flex-end;gap:8px;padding:12px 20px 16px;border-top:.5px solid var(--dsw-alias-border-l1)}
.dcs-hub :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.dcs-lib-row:focus-within .dcs-icon-btn.is-subtle,.dcs-lib-row.is-selected .dcs-icon-btn.is-subtle{opacity:1}
@media(hover:hover){.dcs-recipe-card:hover,.dcs-stage-card:hover{border-color:var(--dsw-alias-border-l3)}.dcs-stage-card:hover .dcs-stage-attach{opacity:1}.dcs-lib-row:hover{background:var(--dsw-alias-interactive-bg-hover)}.dcs-lib-row:hover .dcs-icon-btn.is-subtle{opacity:1}.dcs-pill-btn:hover,.dcs-mini-chip:hover,.dcs-stage-attach:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
@media(pointer:coarse){.dcs-icon-btn.is-subtle,.dcs-stage-attach{opacity:1}.dcs-pill-btn,.dcs-icon-btn.dcs-icon-btn,.dcs-stage-attach{min-height:36px;min-width:36px}.dcs-raw-input,.dcs-rm-textarea,.dcs-hub input{font-size:16px}}
@container (max-width:768px){.dcs-hub-head{padding:12px 14px;gap:10px 12px}.dcs-hub-title{order:1}.dcs-hub-head-acts{order:2;margin-left:auto}.dcs-hub-tabs{order:3;flex:1 0 100%;overflow-x:auto;scrollbar-width:none;overscroll-behavior-x:contain}.dcs-hub-tabs::-webkit-scrollbar{display:none}.dcs-pane-scroll{padding:12px 14px 24px}.dcs-lib-controls{padding:10px 14px}.dcs-hub-main{grid-template-columns:minmax(0,1fr)}.dcs-left-pane{border-right:0}.dcs-hub-main[data-mobile-view=list] .dcs-detail{display:none}.dcs-hub-main[data-mobile-view=detail] .dcs-left-pane{display:none}.dcs-mobile-back.dcs-mobile-back{display:inline-flex}.dcs-detail{padding:14px 14px 24px}}
@media(max-width:768px){.dcs-rm-modal-root{padding:calc(8px + env(safe-area-inset-top,0px)) 8px calc(8px + env(safe-area-inset-bottom,0px))}}
@media(prefers-reduced-motion:reduce){.dcs-recipe-card,.dcs-stage-card,.dcs-stage-attach,.dcs-pill-btn,.dcs-lib-row,.dcs-icon-btn.dcs-icon-btn{transition:none}}
` },
    },
  }),
})
