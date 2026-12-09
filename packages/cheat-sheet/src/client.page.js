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
        subtitle: 'Sticky modes, workflow recipes, live session observability, and SKILL.md asset manager.',
        refresh: 'Refresh',
        newRecipe: 'New recipe',
        kpiTotal: 'Available',
        kpiSticky: 'Global sticky',
        kpiActive: 'Active',
        kpiUnused: 'Unused (0)',
        tabWorkflows: 'Workflows',
        tabLibrary: 'Library & Audit',
        tabSession: 'This Session',
        stagePlan: 'Plan & Design',
        stageBuild: 'Build & Refactor',
        stageDebug: 'Debug & Review',
        stageDocs: 'Research & Docs',
        stageShip: 'Verify & Handoff',
        stageCustom: 'Custom',
        recipesTitle: 'Workflow Recipes',
        recipesEmpty: 'No recipes available for skills in this session.',
        recipeBuiltin: 'Built-in',
        recipeApply: 'Apply',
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
        badgePinned: 'Pinned',
        badgeManualOnly: 'Manual only',
        badgeAuto: 'Agent-invocable',
        badgeMuted: 'Muted',
        manualShort: 'M {n}',
        autoShort: 'A {n}',
        detailTitle: 'Skill details',
        selectHint: 'Select a skill to inspect its SKILL.md and controls.',
        backToList: 'Back',
        actionAttach: 'Attach to next send',
        actionStickyOn: 'Global sticky: On',
        actionStickyOff: 'Global sticky',
        actionSessionOn: 'This session: On',
        actionSessionOff: 'This session sticky',
        actionPinOn: 'Pinned',
        actionPinOff: 'Pin',
        actionMuteOn: 'Unmute',
        actionMuteOff: 'Mute',
        pathLabel: 'Source file',
        copyPath: 'Copy path',
        copied: 'Copied',
        openSideFile: 'Open in side panel',
        secSummary: 'Summary',
        secAbout: 'Description',
        secWhen: 'When to use',
        secBody: 'SKILL.md Content',
        viewRendered: 'Preview',
        viewRaw: 'Raw',
        bodyLoading: 'Loading SKILL.md…',
        bodyUnavailable: 'SKILL.md body is unavailable for this skill.',
        statsLine: 'Manual {manual} · Auto {auto} · Total {total}',
        lastUsed: 'Last used {time}',
        neverUsed: 'Never loaded',
        noSession: 'Open a conversation session to inspect live skill activity and session overrides.',
        sessionStickyTitle: 'Sticky skills in this session',
        sessionStickyDesc: 'Pause a global sticky skill or enable an extra one for this session only.',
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
        fieldSkills: 'Skills (click to toggle)',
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
        feedbackRecipeApplied: 'Applied recipe “{title}”.',
        feedbackSaved: 'Saved.',
      },
      zh: {
        title: '技能中心',
        subtitle: '常驻模式、工作流配方、本会话实时观测与 SKILL.md 全文资产管理。',
        refresh: '刷新',
        newRecipe: '新建配方',
        kpiTotal: '可用技能',
        kpiSticky: '全局常驻',
        kpiActive: '已活跃',
        kpiUnused: '0 次沉默',
        tabWorkflows: '工作流与配方',
        tabLibrary: '技能库与体检',
        tabSession: '当前会话',
        stagePlan: '规划与设计',
        stageBuild: '编码与重构',
        stageDebug: '排障与审查',
        stageDocs: '研究与文档',
        stageShip: '验证与交接',
        stageCustom: '自定义',
        recipesTitle: '工作流配方',
        recipesEmpty: '当前会话暂无可用的内置或自定义配方。',
        recipeBuiltin: '内置',
        recipeApply: '应用',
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
        filterActive: '已使用',
        filterUnused: '0次沉默',
        filterMuted: '已静默',
        badgeSticky: '常驻',
        badgePinned: '置顶',
        badgeManualOnly: '仅手动',
        badgeAuto: '可自动',
        badgeMuted: '已静默',
        manualShort: '手 {n}',
        autoShort: '自 {n}',
        detailTitle: '技能详情',
        selectHint: '选择左侧任意技能，查看完整 SKILL.md 与快捷控制。',
        backToList: '返回列表',
        actionAttach: '附带到下条消息',
        actionStickyOn: '全局常驻：开',
        actionStickyOff: '设为全局常驻',
        actionSessionOn: '本会话常驻：开',
        actionSessionOff: '本会话常驻',
        actionPinOn: '已置顶',
        actionPinOff: '置顶',
        actionMuteOn: '取消静默',
        actionMuteOff: '静默',
        pathLabel: '源文件',
        copyPath: '复制路径',
        copied: '已复制',
        openSideFile: '在右侧打开',
        secSummary: '中文短说明',
        secAbout: '用途说明',
        secWhen: '适用场景',
        secBody: 'SKILL.md 正文',
        viewRendered: '渲染预览',
        viewRaw: '源码',
        bodyLoading: '正在读取 SKILL.md…',
        bodyUnavailable: '暂无法读取该技能的 SKILL.md 正文。',
        statsLine: '手动 {manual} 次 · 自动 {auto} 次 · 总计 {total} 次',
        lastUsed: '最近使用 {time}',
        neverUsed: '从未加载',
        noSession: '打开任意会话后，可在此查看本会话加载的技能并单独切换常驻开关。',
        sessionStickyTitle: '本会话常驻控制',
        sessionStickyDesc: '可临时暂停全局常驻技能，或仅为当前会话单独开启常驻技能。',
        sessionInherited: '继承全局',
        sessionPaused: '本会话已暂停',
        sessionLocalOn: '仅本会话开启',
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
        fieldSkills: '包含技能（点击多选）',
        fieldSkillFilter: '筛选技能名或说明…',
        fieldPrompt: '可选起手提示词',
        fieldPromptPlaceholder: '应用时自动填入草稿，不直接发送…',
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

    function formatTimeAgo(ts, isZh) {
      if (!Number.isFinite(ts) || ts <= 0) return ''
      const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000))
      if (diffSec < 60) return isZh ? '刚刚' : 'just now'
      const mins = Math.floor(diffSec / 60)
      if (mins < 60) return isZh ? `${mins} 分钟前` : `${mins}m ago`
      const hours = Math.floor(mins / 60)
      if (hours < 24) return isZh ? `${hours} 小时前` : `${hours}h ago`
      const days = Math.floor(hours / 24)
      return isZh ? `${days} 天前` : `${days}d ago`
    }

    function createPage(ctx, store) {
      const disposes = Object.entries(DICTS).map(([lang, dict]) => ctx.locale.register(NS, lang, dict))
      const t = ctx.locale.bind(NS)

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

      function RecipeModal({ initial, skills, descriptions, onSave, onClose }) {
        const [title, setTitle] = React.useState(initial?.title ?? '')
        const [stage, setStage] = React.useState(initial?.stage ?? 'plan')
        const [picked, setPicked] = React.useState(() => [...(initial?.skills ?? [])])
        const [prompt, setPrompt] = React.useState(initial?.prompt ?? '')
        const [filter, setFilter] = React.useState('')
        const [error, setError] = React.useState(null)
        const [saving, setSaving] = React.useState(false)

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
          const cleanTitle = title.trim()
          if (!cleanTitle) { setError(t('errNeedTitle')); return }
          if (picked.length === 0) { setError(t('errNeedSkills')); return }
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
            await onSave(recipe)
            onClose()
          } catch (err) {
            setError(err?.message ?? 'Error')
          } finally {
            setSaving(false)
          }
        }

        const onInputKey = e => {
          if (e.nativeEvent?.isComposing || e.keyCode === 229) return
          if (e.key === 'Escape') {
            e.preventDefault()
            onClose()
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
              onClick: onClose,
            })),
          h('div', { className: 'dcs-rm-fields' },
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
              })),
            error ? h('p', { className: 'dcs-rm-err', role: 'alert' }, error) : null),
          h('div', { className: 'dcs-rm-foot' },
            actionBtn({ variant: 'outline', onClick: onClose, disabled: saving }, t('cancel')),
            actionBtn({ variant: 'primary', onClick: () => { void submit() }, disabled: saving }, t('save'))))

        if (prim.Modal) {
          return h(prim.Modal, {
            open: true,
            headless: true,
            title: t(initial ? 'modalEditTitle' : 'modalCreateTitle'),
            className: 'dcs-rm-modal',
            onClose,
          }, content)
        }
        return h('div', { className: 'dcs-rm-backdrop', role: 'dialog', 'aria-modal': true },
          h('div', { className: 'dcs-rm-modal' }, content))
      }

      function Page() {
        const tick = React.useSyncExternalStore(store.subscribe, store.getVersion)
        const localeLang = ctx.locale.getSnapshot?.()?.locale ?? 'en'
        const isZh = String(localeLang).toLowerCase().startsWith('zh')
        const activeSessionId = store.getActiveSessionId()
        const [tab, setTab] = React.useState('workflows')
        const [filter, setFilter] = React.useState('all')
        const [sort, setSort] = React.useState('manual')
        const [query, setQuery] = React.useState('')
        const [selected, setSelected] = React.useState(null)
        const [mobileView, setMobileView] = React.useState('list')
        const [bodyMode, setBodyMode] = React.useState('rendered')
        const [busyKey, setBusyKey] = React.useState(null)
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
          if (focus.tab) setTab(focus.tab)
          if (focus.skillName) {
            setSelected(focus.skillName)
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
          if (map.size === 0 && state) {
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

        const currentSkill = (selected && skillMap.get(selected))
          || (tab === 'library' ? filteredLibrary[0] : skills[0])
          || null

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
          if (busyKey) return
          setBusyKey(key)
          try {
            await store.mutate(op)
            if (fb) setFeedback(fb)
          } catch (err) {
            setFeedback(err?.message ?? 'Error')
          } finally {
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

        const kpiActive = skills.filter(s => s.total > 0).length
        const kpiUnused = skills.length - kpiActive
        const kpiSticky = (state?.sticky ?? []).length

        const jumpFilter = nextFilter => {
          setTab('library')
          setFilter(nextFilter)
          setMobileView('list')
        }

        const recipes = [
          ...(state?.recipes ?? []).map(r => ({ ...r, displayTitle: r.title, builtin: false })),
          ...store.DEFAULT_RECIPES.map(r => ({ ...r, displayTitle: isZh ? r.titleZh : r.titleEn, builtin: true })),
        ].filter(r => !r.builtin || r.skills.some(name => skillMap.has(name)))

        const stageGroups = store.STAGE_DEFS
          .filter(st => st.id !== 'custom')
          .map(st => {
            const mapped = (store.STAGE_SKILL_MAP[st.id] ?? [])
              .map(name => skillMap.get(name))
              .filter(s => s && !s.muted)
            return { ...st, items: mapped }
          })
          .filter(g => g.items.length > 0)

        const renderWorkflowsTab = () => h('div', { className: 'dcs-pane-scroll' },
          h('div', { className: 'dcs-sec-head' },
            h('h3', { className: 'dcs-sec-title' }, t('recipesTitle')),
            actionBtn({
              variant: 'outline',
              size: 'sm',
              icon: h(Glyph, { Comp: prim.IconAppsAddOutlineRegular, fallback: '+' }),
              onClick: () => setRecipeModal({ mode: 'create', initial: null }),
            }, t('newRecipe'))),
          recipes.length === 0
            ? h('p', { className: 'dcs-empty-txt' }, t('recipesEmpty'))
            : h('div', { className: 'dcs-recipe-grid' },
              recipes.map(recipe => h('div', { key: recipe.id, className: 'dcs-recipe-card' },
                h('div', { className: 'dcs-recipe-top' },
                  h('span', { className: 'dcs-recipe-name' }, recipe.displayTitle),
                  h('span', { className: 'dcs-tag' }, recipe.builtin ? t('recipeBuiltin') : t(STAGE_TITLE_KEY[recipe.stage] ?? 'stageCustom'))),
                h('div', { className: 'dcs-recipe-skills' },
                  recipe.skills.map(name => h('button', {
                    key: name,
                    type: 'button',
                    className: 'dcs-mini-chip',
                    onClick: () => { setSelected(name); setMobileView('detail') },
                  }, `/${name}`))),
                recipe.prompt ? h('p', { className: 'dcs-recipe-prompt' }, recipe.prompt) : null,
                h('div', { className: 'dcs-recipe-acts' },
                  actionBtn({
                    variant: 'primary',
                    size: 'sm',
                    icon: h(Glyph, { Comp: prim.IconRightUpOutlineRegular, fallback: '↗' }),
                    disabled: !activeSessionId,
                    onClick: () => {
                      if (store.applyRecipe(activeSessionId, recipe)) {
                        setFeedback(t('feedbackRecipeApplied', { title: recipe.displayTitle }))
                      }
                    },
                  }, t('recipeApply')),
                  !recipe.builtin ? actionBtn({
                    variant: 'ghost',
                    size: 'sm',
                    icon: h(Glyph, { Comp: prim.IconEditOutlineRegular, fallback: '✎' }),
                    'aria-label': t('recipeEdit'),
                    tip: t('recipeEdit'),
                    onClick: () => setRecipeModal({ mode: 'edit', initial: recipe }),
                  }) : null,
                  !recipe.builtin ? actionBtn({
                    variant: 'ghost',
                    size: 'sm',
                    icon: h(Glyph, { Comp: prim.IconTrashOutlineRegular, fallback: '⌫' }),
                    'aria-label': t('recipeDelete'),
                    tip: t('recipeDelete'),
                    onClick: () => { void runMutate(`del:${recipe.id}`, { action: 'delete_recipe', id: recipe.id }, t('feedbackSaved')) },
                  }) : null)))),
          h('div', { className: 'dcs-sec-head dcs-sec-spaced' },
            h('h3', { className: 'dcs-sec-title' }, t('stagesTitle'))),
          stageGroups.length === 0
            ? h('p', { className: 'dcs-empty-txt' }, t('stagesEmpty'))
            : stageGroups.map(group => h('div', { key: group.id, className: 'dcs-stage-block' },
              h('h4', { className: 'dcs-stage-name' }, `${t(STAGE_TITLE_KEY[group.id])} · ${group.items.length}`),
              h('div', { className: 'dcs-stage-grid' },
                group.items.map(sk => h('div', {
                  key: sk.name,
                  className: `dcs-stage-card${currentSkill?.name === sk.name ? ' is-selected' : ''}`,
                },
                h('button', {
                  type: 'button',
                  className: 'dcs-stage-card-main',
                  onClick: () => { setSelected(sk.name); setMobileView('detail') },
                },
                h('div', { className: 'dcs-stage-card-head' },
                  h('span', { className: 'dcs-mono-name' }, `/${sk.name}`),
                  sk.sticky ? h('span', { className: 'dcs-tag is-brand' }, t('badgeSticky')) : null,
                  sk.total > 0 ? h('span', { className: 'dcs-stat-mini' }, `${sk.manual}/${sk.auto}`) : null),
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
                }, h(Glyph, { Comp: prim.IconRightUpOutlineRegular, fallback: '↗', size: 13 })) : null))))))

        const filterPills = [
          ['all', 'filterAll'],
          ['sticky', 'filterSticky'],
          ['pinned', 'filterPinned'],
          ['manualOnly', 'filterManualOnly'],
          ['active', 'filterActive'],
          ['unused', 'filterUnused'],
          ['muted', 'filterMuted'],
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
          h('div', { className: 'dcs-lib-controls' },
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
              }, o.label)))),
          h('div', { className: 'dcs-filter-bar' },
            filterPills.map(([key, labelKey]) => h('button', {
              key,
              type: 'button',
              className: `dcs-pill-btn${filter === key ? ' is-active' : ''}`,
              'aria-pressed': filter === key,
              onClick: () => setFilter(key),
            }, t(labelKey)))),
          h('div', { className: 'dcs-pane-scroll' },
            filteredLibrary.length === 0
              ? h('div', { className: 'dcs-empty-box' },
                h('p', null, t('emptyMatches')),
                actionBtn({ variant: 'outline', onClick: () => { setFilter('all'); setQuery('') } }, t('resetFilters')))
              : h('ul', { className: 'dcs-lib-list' },
                filteredLibrary.map(sk => h('li', {
                  key: sk.name,
                  className: `dcs-lib-row${currentSkill?.name === sk.name ? ' is-selected' : ''}${sk.muted ? ' is-muted' : ''}`,
                },
                h('button', {
                  type: 'button',
                  className: 'dcs-lib-row-main',
                  onClick: () => { setSelected(sk.name); setMobileView('detail') },
                },
                h('div', { className: 'dcs-lib-row-top' },
                  h('span', { className: 'dcs-mono-name' }, `/${sk.name}`),
                  sk.sticky ? h('span', { className: 'dcs-tag is-brand' }, t('badgeSticky')) : null,
                  sk.modelInvocable === false ? h('span', { className: 'dcs-tag' }, t('badgeManualOnly')) : null,
                  sk.muted ? h('span', { className: 'dcs-tag' }, t('badgeMuted')) : null,
                  h('span', { className: 'dcs-lib-counts' },
                    `${t('manualShort', { n: sk.manual })} · ${t('autoShort', { n: sk.auto })}`)),
                h('div', { className: 'dcs-lib-row-desc' }, sk.summary || sk.description)),
                h('div', { className: 'dcs-lib-row-acts' },
                  actionBtn({
                    variant: 'ghost',
                    className: `dcs-icon-btn${sk.sticky ? ' is-on' : ''}`,
                    icon: h(Glyph, { Comp: prim.IconSparkleRegular, fallback: '⚡' }),
                    'aria-pressed': sk.sticky,
                    'aria-label': t(sk.sticky ? 'actionStickyOn' : 'actionStickyOff'),
                    tip: t(sk.sticky ? 'actionStickyOn' : 'actionStickyOff'),
                    disabled: busyKey !== null,
                    onClick: () => { void runMutate(`st:${sk.name}`, { action: 'sticky', name: sk.name, sticky: !sk.sticky }) },
                  }),
                  actionBtn({
                    variant: 'ghost',
                    className: `dcs-icon-btn${sk.pinned ? ' is-on' : ''}`,
                    icon: h(Glyph, { Comp: sk.pinned ? prim.IconPinFillRegular : prim.IconPinOutlineRegular, fallback: '•' }),
                    'aria-pressed': sk.pinned,
                    'aria-label': t(sk.pinned ? 'actionPinOn' : 'actionPinOff'),
                    tip: t(sk.pinned ? 'actionPinOn' : 'actionPinOff'),
                    disabled: busyKey !== null,
                    onClick: () => { void runMutate(`pin:${sk.name}`, { action: 'pin', name: sk.name, pinned: !sk.pinned }) },
                  }),
                  actionBtn({
                    variant: 'ghost',
                    className: `dcs-icon-btn${sk.muted ? ' is-warn' : ''}`,
                    icon: h(Glyph, { Comp: sk.muted ? prim.IconEyeOutlineRegular : prim.IconEyeOffOutlineRegular, fallback: '⊘' }),
                    'aria-pressed': sk.muted,
                    'aria-label': t(sk.muted ? 'actionMuteOn' : 'actionMuteOff'),
                    tip: t(sk.muted ? 'actionMuteOn' : 'actionMuteOff'),
                    disabled: busyKey !== null,
                    onClick: () => { void runMutate(`mute:${sk.name}`, { action: 'mute', name: sk.name, muted: !sk.muted }) },
                  })))))))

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
            h('div', { className: 'dcs-sess-list' },
              stickyCandidates.map(name => {
                const isOn = sessionStickySet.has(name)
                const isGlobal = stickySet.has(name)
                const isPaused = isGlobal && (sessionOverride.off ?? []).includes(name)
                const isLocalOn = !isGlobal && (sessionOverride.on ?? []).includes(name)
                const statusLabel = isPaused ? t('sessionPaused') : isLocalOn ? t('sessionLocalOn') : isGlobal ? t('sessionInherited') : ''
                return h('div', { key: name, className: 'dcs-sess-row' },
                  h('button', {
                    type: 'button',
                    className: 'dcs-sess-row-main',
                    onClick: () => { setSelected(name); setMobileView('detail') },
                  },
                  h('span', { className: 'dcs-mono-name' }, `/${name}`),
                  statusLabel ? h('span', { className: 'dcs-tag' }, statusLabel) : null,
                  descriptions[name] ? h('span', { className: 'dcs-sess-desc' }, descriptions[name]) : null),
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
                    h('span', { className: 'dcs-mono-name' }, `/${ev.name}`),
                    h('span', { className: `dcs-tag${ev.mode === 'manual' ? ' is-brand' : ''}` }, t(ev.mode === 'manual' ? 'sessionModeManual' : 'sessionModeAuto')),
                    h('span', { className: 'dcs-lib-counts' }, t('sessionTimes', { n: ev.count }))),
                  h('div', { className: 'dcs-lib-row-desc' },
                    [ev.lastAt ? formatTimeAgo(ev.lastAt, isZh) : '', descriptions[ev.name] || skillMap.get(ev.name)?.description || ''].filter(Boolean).join(' · ')))))))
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
              h('p', { className: 'dcs-empty-txt' }, t('selectHint')))
          }

          const detail = detailState.name === currentSkill.name ? detailState.data : null
          const detailLoading = detailState.name === currentSkill.name && detailState.phase === 'loading'
          const filePath = detail?.path || currentSkill.path || null
          const sourceLabel = detail?.source || currentSkill.source || null
          const contentText = detail?.found ? detail.content : ''
          const lastText = currentSkill.lastAt > 0
            ? t('lastUsed', { time: formatTimeAgo(currentSkill.lastAt, isZh) })
            : t('neverUsed')

          const copyPath = async () => {
            if (!filePath) return
            try {
              if (typeof prim.writeClipboard === 'function') await prim.writeClipboard(filePath)
              setCopiedPath(true)
              setTimeout(() => setCopiedPath(false), 1600)
            } catch {}
          }

          return h('section', { className: 'dcs-detail', 'aria-label': t('detailTitle') },
            backBtn,
            h('div', { className: 'dcs-detail-head' },
              h('h2', { className: 'dcs-detail-name' }, `/${currentSkill.name}`),
              h('div', { className: 'dcs-detail-badges' },
                currentSkill.modelInvocable === false
                  ? h('span', { className: 'dcs-tag' }, t('badgeManualOnly'))
                  : h('span', { className: 'dcs-tag' }, t('badgeAuto')),
                sourceLabel ? h('span', { className: 'dcs-tag' }, sourceLabel) : null,
                currentSkill.sticky ? h('span', { className: 'dcs-tag is-brand' }, t('badgeSticky')) : null,
                currentSkill.muted ? h('span', { className: 'dcs-tag' }, t('badgeMuted')) : null)),
            h('p', { className: 'dcs-detail-stats' },
              `${t('statsLine', { manual: currentSkill.manual, auto: currentSkill.auto, total: currentSkill.total })} · ${lastText}`),
            h('div', { className: 'dcs-detail-actions' },
              activeSessionId ? actionBtn({
                variant: 'primary',
                icon: h(Glyph, { Comp: prim.IconRightUpOutlineRegular, fallback: '↗' }),
                onClick: () => {
                  store.addOneShot(activeSessionId, currentSkill.name)
                  store.focusSession(activeSessionId)
                },
              }, t('actionAttach')) : null,
              actionBtn({
                variant: currentSkill.sticky ? 'primary' : 'outline',
                icon: h(Glyph, { Comp: prim.IconSparkleRegular, fallback: '⚡' }),
                disabled: busyKey !== null,
                onClick: () => { void runMutate(`dst:${currentSkill.name}`, { action: 'sticky', name: currentSkill.name, sticky: !currentSkill.sticky }) },
              }, t(currentSkill.sticky ? 'actionStickyOn' : 'actionStickyOff')),
              activeSessionId ? actionBtn({
                variant: 'outline',
                disabled: busyKey !== null,
                onClick: () => { void runMutate(`dss:${currentSkill.name}`, { action: 'session_sticky', sessionId: activeSessionId, name: currentSkill.name, active: !currentSkill.sessionSticky }) },
              }, t(currentSkill.sessionSticky ? 'actionSessionOn' : 'actionSessionOff')) : null,
              actionBtn({
                variant: 'outline',
                icon: h(Glyph, { Comp: currentSkill.pinned ? prim.IconPinFillRegular : prim.IconPinOutlineRegular, fallback: '•' }),
                disabled: busyKey !== null,
                onClick: () => { void runMutate(`dpin:${currentSkill.name}`, { action: 'pin', name: currentSkill.name, pinned: !currentSkill.pinned }) },
              }, t(currentSkill.pinned ? 'actionPinOn' : 'actionPinOff')),
              actionBtn({
                variant: 'ghost',
                icon: h(Glyph, { Comp: currentSkill.muted ? prim.IconEyeOutlineRegular : prim.IconEyeOffOutlineRegular, fallback: '⊘' }),
                disabled: busyKey !== null,
                onClick: () => { void runMutate(`dmute:${currentSkill.name}`, { action: 'mute', name: currentSkill.name, muted: !currentSkill.muted }) },
              }, t(currentSkill.muted ? 'actionMuteOn' : 'actionMuteOff'))),
            filePath ? h('div', { className: 'dcs-path-bar' },
              h('span', { className: 'dcs-path-txt', title: filePath }, filePath),
              actionBtn({
                variant: 'ghost',
                size: 'sm',
                icon: h(Glyph, { Comp: copiedPath ? prim.IconCheckOutlineRegular : prim.IconCopyOutlineRegular, fallback: '⧉', size: 13 }),
                onClick: () => { void copyPath() },
              }, t(copiedPath ? 'copied' : 'copyPath')),
              activeSessionId ? actionBtn({
                variant: 'ghost',
                size: 'sm',
                onClick: () => store.openSkillFile(activeSessionId, currentSkill.name, filePath),
              }, t('openSideFile')) : null) : null,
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
            h('div', { className: 'dcs-hub-title-wrap' },
              h('h1', { className: 'dcs-hub-title' }, t('title')),
              h('p', { className: 'dcs-hub-sub' }, t('subtitle'))),
            h('div', { className: 'dcs-hub-head-acts' },
              feedback ? h('span', { className: 'dcs-hub-fb', role: 'status' }, feedback) : null,
              actionBtn({
                variant: 'outline',
                icon: h(Glyph, { Comp: prim.IconRefreshOutlineRegular, fallback: '↻' }),
                onClick: refreshAll,
              }, t('refresh')))),
          h('div', { className: 'dcs-kpi-strip' },
            h('button', { type: 'button', className: 'dcs-kpi', onClick: () => jumpFilter('all') },
              h('span', { className: 'dcs-kpi-val' }, skills.length),
              h('span', { className: 'dcs-kpi-lbl' }, t('kpiTotal'))),
            h('button', { type: 'button', className: 'dcs-kpi is-brand', onClick: () => jumpFilter('sticky') },
              h('span', { className: 'dcs-kpi-val' }, kpiSticky),
              h('span', { className: 'dcs-kpi-lbl' }, t('kpiSticky'))),
            h('button', { type: 'button', className: 'dcs-kpi', onClick: () => jumpFilter('active') },
              h('span', { className: 'dcs-kpi-val' }, kpiActive),
              h('span', { className: 'dcs-kpi-lbl' }, t('kpiActive'))),
            h('button', { type: 'button', className: 'dcs-kpi', onClick: () => jumpFilter('unused') },
              h('span', { className: 'dcs-kpi-val' }, kpiUnused),
              h('span', { className: 'dcs-kpi-lbl' }, t('kpiUnused')))),
          h('div', { className: 'dcs-tab-bar' },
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
          stateMeta.phase === 'loading' && !state
            ? h('div', { className: 'dcs-empty-box' }, h('p', null, t('loading')))
            : h('div', { className: 'dcs-hub-main', 'data-mobile-view': mobileView },
              h('div', { className: 'dcs-left-pane' },
                tab === 'workflows' ? renderWorkflowsTab() : tab === 'library' ? renderLibraryTab() : renderSessionTab()),
              renderDetailPane()),
          recipeModal ? h(RecipeModal, {
            initial: recipeModal.initial,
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
.dcs-hub{box-sizing:border-box;display:flex;flex-direction:column;height:100%;min-height:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13.5px;line-height:1.5;overflow:hidden}
.dcs-hub-head{flex:none;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;padding:18px 24px 12px}
.dcs-hub-title-wrap{min-width:0}
.dcs-hub-title{margin:0;font-size:20px;line-height:28px;font-weight:600}
.dcs-hub-sub{margin:2px 0 0;font-size:13px;color:var(--dsw-alias-label-secondary)}
.dcs-hub-head-acts{flex:none;display:flex;align-items:center;gap:10px}
.dcs-hub-fb{font-size:12px;color:var(--dsw-alias-brand-primary)}
.dcs-kpi-strip{flex:none;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;padding:0 24px 12px}
.dcs-kpi{display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:10px 14px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-1);color:inherit;font:inherit;cursor:pointer;text-align:left;transition:background-color .15s,border-color .15s}
.dcs-kpi-val{font-size:18px;line-height:24px;font-weight:600;font-variant-numeric:tabular-nums}
.dcs-kpi.is-brand .dcs-kpi-val{color:var(--dsw-alias-brand-primary)}
.dcs-kpi-lbl{font-size:12px;color:var(--dsw-alias-label-secondary)}
.dcs-tab-bar{flex:none;display:flex;align-items:center;padding:0 24px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.dcs-hub-main{flex:1 1 0;min-height:0;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr)}
.dcs-left-pane{display:flex;flex-direction:column;min-height:0;min-width:0;border-right:.5px solid var(--dsw-alias-border-l1)}
.dcs-pane-scroll{flex:1 1 0;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:14px 20px 28px}
.dcs-sec-head{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px}
.dcs-sec-spaced{margin-top:20px}
.dcs-sec-title{margin:0;font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary)}
.dcs-sec-sub{margin:-4px 0 10px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.dcs-recipe-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:10px}
.dcs-recipe-card{display:flex;flex-direction:column;gap:8px;padding:12px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-1)}
.dcs-recipe-top{display:flex;align-items:center;justify-content:space-between;gap:6px;min-width:0}
.dcs-recipe-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600;font-size:13px}
.dcs-recipe-skills{display:flex;flex-wrap:wrap;gap:4px}
.dcs-mini-chip{padding:1px 7px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11px;cursor:pointer}
.dcs-recipe-prompt{margin:0;font-size:12px;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.dcs-recipe-acts{display:flex;align-items:center;gap:6px;margin-top:auto}
.dcs-stage-block{margin-bottom:16px}
.dcs-stage-name{margin:0 0 8px;font-size:11.5px;font-weight:500;letter-spacing:.03em;color:var(--dsw-alias-label-tertiary);text-transform:uppercase}
.dcs-stage-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:8px}
.dcs-stage-card{display:flex;align-items:stretch;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1);overflow:hidden;transition:border-color .15s,background-color .15s}
.dcs-stage-card.is-selected{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-interactive-bg-active,var(--dsw-alias-bg-layer-2))}
.dcs-stage-card-main{flex:1 1 auto;min-width:0;padding:8px 10px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.dcs-stage-card-head{display:flex;align-items:center;gap:6px;min-width:0}
.dcs-mono-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12.5px;font-weight:500}
.dcs-stat-mini{flex:none;margin-left:auto;font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.dcs-stage-card-desc{margin:3px 0 0;font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.dcs-stage-attach{flex:none;display:inline-flex;align-items:center;justify-content:center;width:28px;border:0;border-left:.5px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer}
.dcs-lib-wrap{display:flex;flex-direction:column;flex:1 1 0;min-height:0}
.dcs-lib-controls{flex:none;display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:12px 20px 8px}
.dcs-search{flex:1 1 200px;min-width:0}
.dcs-filter-bar{flex:none;display:flex;flex-wrap:wrap;gap:6px;padding:0 20px 10px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.dcs-pill-btn{padding:3px 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:18px;cursor:pointer;white-space:nowrap}
.dcs-pill-btn.is-active{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,transparent);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent);color:var(--dsw-alias-brand-primary);font-weight:500}
.dcs-sort-row{display:flex;gap:6px;flex-wrap:wrap}
.dcs-lib-list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:2px}
.dcs-lib-row{display:flex;align-items:center;gap:4px;border-radius:var(--dsw-radius-sm,8px);min-width:0}
.dcs-lib-row.is-selected{background:var(--dsw-alias-interactive-bg-active,var(--dsw-alias-interactive-bg-hover))}
.dcs-lib-row.is-muted{opacity:.65}
.dcs-lib-row-main{flex:1 1 auto;min-width:0;padding:8px 8px 8px 10px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.dcs-lib-row-top{display:flex;align-items:center;gap:6px;min-width:0}
.dcs-lib-counts{flex:none;margin-left:auto;font-size:11px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;white-space:nowrap}
.dcs-lib-row-desc{margin-top:2px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.dcs-lib-row-acts{flex:none;display:flex;align-items:center;gap:2px;padding-right:4px}
.dcs-icon-btn.dcs-icon-btn{width:28px;height:28px;padding:0;color:var(--dsw-alias-label-tertiary)}
.dcs-icon-btn.is-on{color:var(--dsw-alias-brand-primary)}
.dcs-icon-btn.is-warn{color:var(--dsw-alias-state-warn-primary)}
.dcs-tag{flex:none;display:inline-block;padding:0 6px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-xs,4px);font-size:11px;line-height:17px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.dcs-tag.is-brand{border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent);color:var(--dsw-alias-brand-primary)}
.dcs-sess-list{display:flex;flex-direction:column;gap:6px}
.dcs-sess-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 12px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1)}
.dcs-sess-row-main{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:8px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.dcs-sess-desc{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12px;color:var(--dsw-alias-label-secondary)}
.dcs-detail{min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:18px 22px 28px;overflow-wrap:anywhere}
.dcs-detail-head{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.dcs-detail-name{margin:0;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:16px;font-weight:600;user-select:text}
.dcs-detail-badges{display:flex;flex-wrap:wrap;gap:6px}
.dcs-detail-stats{margin:6px 0 0;font-size:12px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.dcs-detail-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.dcs-path-bar{display:flex;align-items:center;gap:8px;margin-top:12px;padding:6px 10px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1)}
.dcs-path-txt{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.dcs-dsec{margin-top:18px}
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
.dcs-rm-backdrop{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;padding:16px;background:var(--dsw-alias-bg-mask-1)}
.dcs-rm-body{display:flex;flex-direction:column;max-height:85dvh}
.dcs-rm-head{display:flex;align-items:center;justify-content:space-between;padding:16px 20px 10px}
.dcs-rm-title{margin:0;font-size:16px;font-weight:600}
.dcs-rm-fields{display:flex;flex-direction:column;gap:12px;padding:4px 20px 16px;overflow-y:auto}
.dcs-rm-field{display:flex;flex-direction:column;gap:6px}
.dcs-rm-label{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.dcs-rm-stages,.dcs-rm-skill-grid{display:flex;flex-wrap:wrap;gap:6px}
.dcs-rm-skill-grid{max-height:160px;overflow-y:auto;padding:8px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1)}
.dcs-raw-input,.dcs-rm-textarea{box-sizing:border-box;width:100%;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px}
.dcs-rm-textarea{resize:vertical;min-height:68px}
.dcs-rm-err{margin:0;font-size:12px;color:var(--dsw-alias-state-error-primary)}
.dcs-rm-foot{display:flex;justify-content:flex-end;gap:8px;padding:12px 20px 16px;border-top:.5px solid var(--dsw-alias-border-l1)}
.dcs-hub :focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@media(hover:hover){.dcs-kpi:hover,.dcs-stage-card:hover{border-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-interactive-bg-hover)}.dcs-lib-row:hover{background:var(--dsw-alias-interactive-bg-hover)}.dcs-pill-btn:hover,.dcs-mini-chip:hover,.dcs-stage-attach:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
@media(pointer:coarse){.dcs-pill-btn,.dcs-icon-btn.dcs-icon-btn,.dcs-stage-attach{min-height:36px;min-width:36px}.dcs-raw-input,.dcs-rm-textarea,.dcs-hub input{font-size:16px}}
@media(max-width:768px){[role="presentation"]:has(> .dcs-rm-modal){padding:calc(8px + env(safe-area-inset-top,0px)) 8px calc(8px + env(safe-area-inset-bottom,0px))}.dcs-hub-head{padding:14px 14px 10px}.dcs-hub-sub{display:none}.dcs-kpi-strip{grid-template-columns:repeat(2,minmax(0,1fr));padding:0 14px 10px}.dcs-tab-bar{padding:0 14px 10px}.dcs-pane-scroll{padding:12px 14px 24px}.dcs-lib-controls,.dcs-filter-bar{padding-left:14px;padding-right:14px}.dcs-hub-main{grid-template-columns:minmax(0,1fr)}.dcs-left-pane{border-right:0}.dcs-hub-main[data-mobile-view=list] .dcs-detail{display:none}.dcs-hub-main[data-mobile-view=detail] .dcs-left-pane{display:none}.dcs-mobile-back.dcs-mobile-back{display:inline-flex}.dcs-detail{padding:14px 14px 24px}}
@media(prefers-reduced-motion:reduce){.dcs-kpi,.dcs-stage-card{transition:none}}
` },
    },
  }),
})
