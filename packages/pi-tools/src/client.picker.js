window.__ModuleLoader__.load({
  id: 'dsh-pi-tools',
  chunk: 'client.picker.js',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const {
      Button, Checkbox, Input, Menu, Modal,
      IconChevronRightOutlineRegular, IconEllipsisOutlineRegular, IconSearchOutlineRegular,
    } = prim

    const dict = {
      en: {
        chooseTools: 'Tools for this conversation',
        toolsHint: 'Applies only to this conversation. The selection locks when its first turn starts.',
        defaults: 'Restore defaults', all: 'Select all', none: 'Clear', cancel: 'Cancel', close: 'Close', save: 'Save', saving: 'Saving…',
        searchTools: 'Filter tools', noMatches: 'No matching tools', unavailable: 'Tool options are unavailable.',
        noGateway: 'To use the selected MCP tools, enable script execution. Tool search alone only finds them.',
        needSearch: 'Enable tool search or script execution to use the selected MCP tools.',
        enableScript: 'Enable script execution', enableSearch: 'Enable tool search',
        more: 'More tool actions', retry: 'Retry',
        selectedCount: '{selected} of {total} selected', matchCount: '{count} matching', selectedOnly: 'Selected only',
        expandAll: 'Expand all', collapseAll: 'Collapse all', sectionCount: '{selected}/{total}',
        sectionToggle: '{section}: {selected} of {total} selected', filterExpanded: 'Shown expanded while filtering',
        selectSection: 'Select all in {section}', clearSection: 'Clear all in {section}',
        selectMatches: 'Select {count} shown in {section}', clearMatches: 'Clear {count} shown in {section}',
        familyPi: 'Pi', familyDsh: 'DSH', familyMcp: 'MCP', optInTag: 'opt-in',
        showDetails: 'Per-tool settings', showSimple: 'Simple view',
        saveDefaults: 'Set as default', resetDefaults: 'Use preset defaults', runScript: 'Run scripts',
        saveDefaultsTitle: 'Set as preset default?',
        saveDefaultsDesc: 'Immediately overwrites the global default toolset for this preset with the current selection ({selected} of {total} tools), even if you later cancel this dialog.',
        saveDefaultsNoDiff: 'Matches the current preset defaults.',
        saveDefaultsAdded: 'Added (+{count})',
        saveDefaultsRemoved: 'Removed (-{count})',
        resetDefaultsTitle: 'Use preset defaults?',
        resetDefaultsDesc: 'Permanently removes the saved custom default toolset for this preset globally. Cancelling this dialog will not undo it.',
        defaultsSaved: 'Saved as the default for new conversations of this preset.', defaultsReset: 'Defaults reset to the preset configuration.',
        refreshMcp: 'Refresh MCP', refreshingMcp: 'Refreshing MCP…', mcpRefreshed: 'MCP refreshed: {summary}', mcpNone: 'No MCP servers to refresh.',
        refreshMcpTitle: 'Refresh MCP servers?',
        refreshMcpDesc: 'Restarts all enabled MCP servers for this preset globally and may interrupt active MCP tool calls in other sessions.',
        simpleHint: 'Turn whole groups on or off. Open per-tool settings to pick single tools.',
        sectionPi: 'Coding tools', sectionAgents: 'Agents and delegation', sectionPlanning: 'Work, plans and goals',
        sectionJobs: 'Jobs and schedules', sectionWeb: 'Web, search and images', sectionFiles: 'Presentation and Office',
        sectionInteraction: 'Skills and questions', sectionPlugins: 'Plugins', sectionOther: 'Other DSH tools',
        sectionMcpResources: 'MCP resources', sectionMcpServer: 'Server {server}',
        clfLabel: 'Codemode classifier',
        clfAuto: 'Auto (local Qwen)',
        clfAutoActive: 'Auto ({name})',
        clfOff: 'Disabled',
        clfSaved: 'Codemode classifier model saved.',
      },
      zh: {
        chooseTools: '选择本对话的工具',
        toolsHint: '仅影响当前新对话。第一轮开始后，工具选择会锁定。',
        defaults: '恢复默认', all: '全选', none: '清空', cancel: '取消', close: '关闭', save: '保存', saving: '保存中…',
        searchTools: '筛选工具', noMatches: '没有匹配的工具', unavailable: '工具选项暂不可用。',
        noGateway: '请启用「运行脚本」来调用已选的 MCP 工具。「工具搜索」只能查找它们。',
        needSearch: '请启用「工具搜索」或「运行脚本」来调用已选的 MCP 工具。',
        enableScript: '启用运行脚本', enableSearch: '启用工具搜索',
        more: '更多工具操作', retry: '重试',
        selectedCount: '已保留 {selected}/{total}', matchCount: '匹配 {count} 个', selectedOnly: '只看已保留',
        expandAll: '全部展开', collapseAll: '全部折叠', sectionCount: '{selected}/{total}',
        sectionToggle: '{section}：已保留 {selected}/{total}', filterExpanded: '筛选时自动展开',
        selectSection: '全选{section}', clearSection: '清空{section}',
        selectMatches: '选中{section}中显示的 {count} 个', clearMatches: '清空{section}中显示的 {count} 个',
        familyPi: 'Pi', familyDsh: 'DSH', familyMcp: 'MCP', optInTag: '非默认',
        showDetails: '逐个设置', showSimple: '精简视图',
        saveDefaults: '设为默认', resetDefaults: '恢复预设默认', runScript: '运行脚本',
        saveDefaultsTitle: '设为预设默认工具？',
        saveDefaultsDesc: '将立即用当前选择（{selected}/{total} 个工具）覆盖此预设的全局默认工具集，即使稍后取消本弹窗也会生效。',
        saveDefaultsNoDiff: '与当前预设默认工具集一致。',
        saveDefaultsAdded: '新增（+{count}）',
        saveDefaultsRemoved: '移除（-{count}）',
        resetDefaultsTitle: '恢复预设默认工具？',
        resetDefaultsDesc: '将永久移除此预设在全局保存的自定义默认工具集，取消本弹窗无法撤销。',
        defaultsSaved: '已设为此预设新对话的默认工具。', defaultsReset: '默认工具已恢复为预设配置。',
        refreshMcp: '刷新 MCP', refreshingMcp: '正在刷新 MCP…', mcpRefreshed: 'MCP 已刷新：{summary}', mcpNone: '没有可刷新的 MCP 服务。',
        refreshMcpTitle: '刷新 MCP 服务？',
        refreshMcpDesc: '将在全局重启此预设下所有已启用的 MCP 服务，可能会中断其他会话中正在执行的 MCP 工具调用。',
        simpleHint: '按分组开关工具。需要单独挑选时，点「逐个设置」。',
        sectionPi: '编程工具', sectionAgents: '代理与委派', sectionPlanning: '工作、计划与目标',
        sectionJobs: '作业与定时', sectionWeb: '网页、搜索与画图', sectionFiles: '展示与 Office',
        sectionInteraction: '技能与提问', sectionPlugins: '插件', sectionOther: '其他 DSH 工具',
        sectionMcpResources: 'MCP 资源', sectionMcpServer: '服务 {server}',
        clfLabel: '脚本分类模型',
        clfAuto: '自动（本地 Qwen）',
        clfAutoActive: '自动（{name}）',
        clfOff: '停用',
        clfSaved: '脚本分类模型已保存。',
      },
    }

    function tr(lang, parentT, key, params) {
      const table = lang === 'zh' ? dict.zh : dict.en
      let text = table[key] ?? dict.en[key]
      if (text === undefined) return typeof parentT === 'function' ? parentT(key, params) : key
      if (params) {
        for (const [k, v] of Object.entries(params)) text = text.replaceAll(`{${k}}`, String(v))
      }
      return text
    }

    const PI_CALL_LABEL_KEYS = new Set(['read', 'edit', 'write', 'grep', 'find', 'ls', 'bash', 'tool_search', 'codemode'])

    const DSH_SECTIONS = [
      ['agents', ['subagent', 'subagent_fork', 'list_subagent_models', 'send_message', 'list_agents', 'wait_agent', 'interrupt_agent', 'workflow', 'list_providers', 'spawn_agent', 'read_agent_result']],
      ['planning', ['timeline_tree', 'timeline_tasks', 'timeline_pull', 'timeline_read', 'timeline_reply', 'create_goal', 'get_goal', 'update_goal', 'exit_plan_mode', 'todo_write']],
      ['jobs', ['job_list', 'job_output', 'job_kill', 'schedule_create', 'schedule_list', 'schedule_view', 'schedule_edit']],
      ['web', ['web_fetch', 'web_search', 'grok_search', 'openai_search', 'openai_image', 'grok_image']],
      ['files', ['present', 'document_render', 'document_convert', 'document_recalculate', 'office_render', 'office_convert', 'office_recalculate']],
      ['interaction', ['skill', 'ask_user_question']],
      ['plugins', ['plugin_manager', 'plugin_market', 'cordis_inspect']],
      ['other', ['session_search', 'session_event_search', 'session_trace', 'session_event_trace', 'session_event_read', 'session_send_message', 'list_workspace', 'list_session', 'enter_worktree', 'exit_worktree', 'lsp', 'load_workspace_dependencies', 'ralph']],
    ]
    const DSH_SECTION_OF = new Map(DSH_SECTIONS.flatMap(([id, names]) => names.map(name => [name, id])))
    const DSH_PREFIXES = [
      ['job_', 'jobs'],
      ['schedule_', 'jobs'],
      ['document_', 'files'],
      ['office_', 'files'],
      ['subagent', 'agents'],
      ['timeline_', 'planning'],
      ['team_task_', 'planning'],
      ['terminal_', 'other'],
      ['user_terminal_', 'other'],
      ['im_', 'other'],
    ]
    const DSH_ORDER = DSH_SECTIONS.map(([id]) => id)
    const LARGE_CATALOG = 16

    function sectionOf(tool) {
      if (tool.group === 'pi') return { id: 'pi', family: 'familyPi', key: 'sectionPi', rank: 0, sort: '' }
      if (tool.group === 'mcp') {
        const server = /^mcp__(.+?)__/.exec(tool.name)?.[1]
        return server
          ? { id: `mcp:${server}`, family: 'familyMcp', key: 'sectionMcpServer', params: { server }, rank: 100, sort: server }
          : { id: 'mcp:resources', family: 'familyMcp', key: 'sectionMcpResources', rank: 200, sort: '' }
      }
      const known = DSH_SECTION_OF.get(tool.name)
        ?? DSH_PREFIXES.find(([prefix]) => tool.name.startsWith(prefix))?.[1] ?? 'plugins'
      return {
        id: `dsh:${known}`,
        family: 'familyDsh',
        key: `section${known[0].toUpperCase()}${known.slice(1)}`,
        rank: 10 + DSH_ORDER.indexOf(known),
        sort: '',
      }
    }

    function buildSections(tools, t) {
      const sections = new Map()
      for (const tool of tools) {
        const section = sectionOf(tool)
        if (!sections.has(section.id)) {
          sections.set(section.id, { ...section, label: t(section.key, section.params), tools: [] })
        }
        sections.get(section.id).tools.push(tool)
      }
      return [...sections.values()].toSorted((a, b) => a.rank - b.rank || a.sort.localeCompare(b.sort))
    }

    function SectionCheckbox({ rows, selected, labels, disabled, onChange, label }) {
      const count = rows.filter(tool => selected.has(tool.name)).length
      const all = rows.length > 0 && count === rows.length
      const action = label ? undefined : all ? labels.clear : labels.select
      return h(Checkbox, {
        className: label ? 'pi-tools-simple-row' : 'pi-tools-check-wrap',
        label: label ?? h('span', { className: 'pi-tools-sr' }, action),
        title: label ? rows.map(tool => tool.name).join(', ') : action,
        checked: all, indeterminate: count > 0 && !all,
        disabled: disabled || !rows.length,
        onChange: () => onChange(rows.map(tool => tool.name), !all),
      })
    }

    const VIEW_KEY = 'dsh-pi-tools:picker-view'
    const prefStore = () => globalThis.__DSH_CLIENT_PREFS_API__ ?? (typeof localStorage !== 'undefined' ? localStorage : null)
    function readView() {
      try { return prefStore()?.getItem(VIEW_KEY) === 'detailed' ? 'detailed' : 'simple' } catch { return 'simple' }
    }
    function writeView(view) {
      try { prefStore()?.setItem(VIEW_KEY, view) } catch {}
    }

    function mcpSummary(servers, t) {
      if (!servers.length) return t('mcpNone')
      return t('mcpRefreshed', {
        summary: servers.map(server => server.state === 'connected'
          ? `${server.name} (${server.toolCount})`
          : `${server.name}: ${server.error ?? server.state}`).join(', '),
      })
    }

    function createPickerView() {
      return function PiToolPicker({ open, onClose, catalog, committed, reload, failed, save, act, t: parentT, formatCallName, lang }) {
        const resolvedLang = lang ?? (parentT?.('read') === '读取' ? 'zh' : 'en')
        const t = (key, params) => tr(resolvedLang, parentT, key, params)
        const [view, setViewState] = React.useState(readView)
        const setView = next => { setViewState(next); writeView(next) }
        const simple = view === 'simple'
        const [more, setMore] = React.useState(false)
        const [draft, setDraft] = React.useState(undefined)
        const [query, setQuery] = React.useState('')
        const [selectedOnly, setSelectedOnly] = React.useState(false)
        const [collapsed, setCollapsed] = React.useState({})
        const [saving, setSaving] = React.useState(false)
        const [error, setError] = React.useState(undefined)
        const [notice, setNotice] = React.useState(undefined)
        const [busy, setBusy] = React.useState(undefined)
        const [confirmAction, setConfirmAction] = React.useState(null)
        const [clfState, setClfState] = React.useState(null)
        const [clfOpen, setClfOpen] = React.useState(false)
        const [clfBusy, setClfBusy] = React.useState(false)
        const uid = React.useId()

        React.useEffect(() => {
          if (open) {
            setDraft(undefined)
            setQuery('')
            setSelectedOnly(false)
            setError(undefined)
            setNotice(undefined)
            setConfirmAction(null)
            setClfOpen(false)
            let alive = true
            fetch('pi-tools/codemode-models', { credentials: 'same-origin' })
              .then(r => (r.ok ? r.json() : null))
              .then(data => { if (alive && data?.ok) setClfState(data) })
              .catch(() => {})
            return () => { alive = false }
          }
          return undefined
        }, [open])

        if (!open || !Modal) return null

        const ready = Array.isArray(catalog?.tools) && Array.isArray(catalog?.defaults)
        const tools = ready ? catalog.tools : []
        const selected = draft ?? committed ?? (ready ? catalog.defaults : [])
        const selectedSet = new Set(selected)
        const defaults = new Set(ready ? catalog.defaults : [])
        const matchesDefaults = ready
          && selectedSet.size === defaults.size
          && [...defaults].every(name => selectedSet.has(name))
        const callName = name => (typeof formatCallName === 'function' ? formatCallName(name, parentT ?? t) : name)
        const toolLabel = name => name === 'codemode' ? t('runScript') : callName(name)
        const filter = query.trim().toLowerCase()
        const filtering = filter !== '' || selectedOnly
        const sections = buildSections(tools, t)
        const folded = section => !filtering
          && (collapsed[section.id] ?? (tools.length > LARGE_CATALOG && section.id !== 'pi'))
        const shown = sections.map(section => ({
          ...section,
          rows: section.tools.filter(tool => (!selectedOnly || selectedSet.has(tool.name))
            && (!filter || `${toolLabel(tool.name)} ${tool.name} ${tool.description ?? ''} ${section.label}`.toLowerCase().includes(filter))),
        })).filter(section => !filtering || section.rows.length)
        const matchCount = shown.reduce((sum, section) => sum + section.rows.length, 0)
        const anyFolded = sections.some(folded)
        const needsScript = catalog?.mcpExposure === 'codemode'
        const missing = ready && !selectedSet.has('codemode')
          && (needsScript || (catalog.mcpExposure === 'deferred' && !selectedSet.has('tool_search')))
          && tools.some(tool => tool.group === 'mcp' && selectedSet.has(tool.name))
        const required = needsScript ? 'codemode' : 'tool_search'
        const shownNames = () => shown.flatMap(section => section.rows.map(tool => tool.name))
        const setMany = (names, checked) => {
          const changed = new Set(names)
          setDraft(checked
            ? [...selected, ...names.filter(name => !selectedSet.has(name))]
            : selected.filter(name => !changed.has(name)))
        }
        const locked = saving || Boolean(busy)
        const close = () => { if (!locked) { setMore(false); setConfirmAction(null); onClose?.() } }
        const closeConfirm = () => { if (!locked) setConfirmAction(null) }
        const run = async (kind, body, describe) => {
          if (!ready || locked) return
          setBusy(kind)
          setError(undefined)
          setNotice(undefined)
          try {
            setNotice(describe(await act(body)))
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : String(cause))
          } finally {
            setBusy(undefined)
          }
        }
        const saveDefaults = () => run('defaults', { action: 'save-defaults', tools: [...selected] }, () => t('defaultsSaved'))
        const resetDefaults = () => run('defaults', { action: 'save-defaults', tools: null }, () => t('defaultsReset'))
        const saveClassifier = async body => {
          setClfOpen(false)
          if (clfBusy) return
          setClfBusy(true)
          setError(undefined)
          try {
            const res = await fetch('pi-tools/codemode-models', {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'content-type': 'application/json' },
              body: JSON.stringify(body),
            })
            const data = await res.json().catch(() => null)
            if (!res.ok || !data?.ok) throw new Error(data?.message || 'Save failed')
            setClfState(data)
            setNotice(t('clfSaved'))
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : String(cause))
          } finally {
            setClfBusy(false)
          }
        }
        const clfSettings = clfState?.settings ?? null
        const clfCatalog = Array.isArray(clfState?.catalogModels) ? clfState.catalogModels : []
        const clfAvail = Array.isArray(clfState?.availableClassifiers) ? clfState.availableClassifiers : []
        const clfBtnLabel = !clfSettings
          ? ''
          : clfSettings.mode === 'off'
            ? t('clfOff')
            : clfSettings.classifierModel
              ? `${clfSettings.classifierModel.model} · ${clfSettings.classifierModel.provider}`
              : (clfAvail[0] ? t('clfAutoActive', { name: clfAvail[0].id }) : t('clfAuto'))
        const clfMenuItems = [
          { id: '__auto__', label: t('clfAuto') },
          { id: '__off__', label: t('clfOff') },
          ...(clfCatalog.length > 0 ? [{ type: 'separator', id: '__sep__' }] : []),
          ...clfCatalog.map(m => ({
            id: JSON.stringify({ provider: m.provider, model: m.model }),
            label: `${m.name || m.model} · ${m.provider}`,
          })),
        ]
        const refreshMcp = () => run('mcp', { action: 'refresh-mcp' }, result => mcpSummary(result?.servers ?? [], t))
        const canSave = ready && !failed && !missing && !locked
        const runConfirmed = async () => {
          const action = confirmAction
          if (!action || !ready || locked || (action === 'saveDefaults' && !canSave)) return
          if (action === 'saveDefaults') await saveDefaults()
          else if (action === 'resetDefaults') await resetDefaults()
          else if (action === 'refreshMcp') await refreshMcp()
          setConfirmAction(null)
        }
        const extraActions = h(Menu, {
          open: more, onClose: () => setMore(false), portal: true, align: 'end', autoFocus: true,
          anchor: h(Button, {
            variant: 'ghost', size: 'sm', disabled: locked, 'aria-label': t('more'),
            'aria-expanded': more, 'aria-haspopup': 'menu', onClick: () => setMore(value => !value),
          }, h(IconEllipsisOutlineRegular, { size: 16 })),
          items: [
            { id: 'defaults', label: t('defaults'), disabled: matchesDefaults },
            { id: 'saveDefaults', label: t('saveDefaults'), disabled: !canSave },
            ...(catalog?.customDefaults ? [{ id: 'resetDefaults', label: t('resetDefaults'), danger: true }] : []),
            { type: 'separator', id: 'divider' },
            { id: 'refreshMcp', label: t('refreshMcp') },
          ],
          onSelect: id => {
            setMore(false)
            if (id === 'defaults') setDraft([...catalog.defaults])
            else setConfirmAction(id)
          },
        })
        const commit = async () => {
          if (!canSave) return
          setSaving(true)
          setError(undefined)
          try {
            const refusal = await save([...selected])
            if (refusal) setError(refusal)
            else onClose?.()
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : String(cause))
          } finally {
            setSaving(false)
          }
        }
        const renderSimpleRow = section => {
          const count = section.tools.filter(tool => selectedSet.has(tool.name)).length
          return h(SectionCheckbox, {
            key: section.id, rows: section.tools, selected: selectedSet, disabled: locked, onChange: setMany,
            label: h(React.Fragment, null,
              h('span', { className: 'pi-tools-section-family', 'aria-hidden': true }, t(section.family)),
              h('span', { className: 'pi-tools-section-label', title: section.label }, section.label),
              h('span', { className: 'pi-tools-section-count' }, t('sectionCount', { selected: count, total: section.tools.length }))),
          })
        }
        const changeLabel = name => PI_CALL_LABEL_KEYS.has(name) ? toolLabel(name) : name
        const selectedCount = tools.filter(tool => selectedSet.has(tool.name)).length
        const status = [t('selectedCount', { selected: selectedCount, total: tools.length }),
          filtering ? t('matchCount', { count: matchCount }) : ''].filter(Boolean).join(' · ')
        const renderSection = (section, index) => {
          const isFolded = folded(section)
          const headId = `${uid}-head-${index}`
          const bodyId = `${uid}-body-${index}`
          const count = section.tools.filter(tool => selectedSet.has(tool.name)).length
          const partial = filtering && section.rows.length !== section.tools.length
          return h('section', { key: section.id, className: 'pi-tools-section', 'aria-labelledby': headId },
            h('div', { className: 'pi-tools-section-head' },
              h(SectionCheckbox, {
                rows: section.rows, selected: selectedSet, disabled: locked, onChange: setMany,
                labels: partial
                  ? {
                      select: t('selectMatches', { count: section.rows.length, section: section.label }),
                      clear: t('clearMatches', { count: section.rows.length, section: section.label }),
                    }
                  : { select: t('selectSection', { section: section.label }), clear: t('clearSection', { section: section.label }) },
              }),
              h('button', {
                type: 'button', id: headId, className: 'pi-tools-section-toggle',
                'aria-expanded': !isFolded, 'aria-controls': bodyId, disabled: filtering,
                'aria-label': t('sectionToggle', { section: section.label, selected: count, total: section.tools.length }),
                title: filtering ? t('filterExpanded') : section.label,
                onClick: () => setCollapsed(state => ({ ...state, [section.id]: !isFolded })),
              },
              h(IconChevronRightOutlineRegular, { size: 14, className: 'pi-tools-section-chevron', 'aria-hidden': true }),
              h('span', { className: 'pi-tools-section-family', 'aria-hidden': true }, t(section.family)),
              h('span', { className: 'pi-tools-section-label', 'aria-hidden': true, title: filtering ? undefined : section.label }, section.label),
              h('span', { className: 'pi-tools-section-count', 'aria-hidden': true },
                t('sectionCount', { selected: count, total: section.tools.length })))),
            h('ul', { id: bodyId, className: 'pi-tools-section-list', hidden: isFolded },
              isFolded ? null : section.rows.map(tool => h('li', { key: tool.name, className: 'pi-tools-option' },
                h(Checkbox, {
                  className: 'pi-tools-option-label',
                  checked: selectedSet.has(tool.name),
                  disabled: locked,
                  onChange: checked => setMany([tool.name], checked),
                  label: h('span', { className: 'pi-tools-option-text' },
                    h('span', { className: 'pi-tools-option-name', title: tool.name }, toolLabel(tool.name),
                      defaults.has(tool.name) ? null : h('span', { className: 'pi-tools-option-tag' }, t('optInTag'))),
                    tool.group !== 'pi' && tool.description ? h('span', { className: 'pi-tools-option-description', title: tool.description },
                      tool.description) : null),
                })))))
        }
        const defaultAdded = confirmAction === 'saveDefaults' && ready
          ? tools.filter(tool => selectedSet.has(tool.name) && !defaults.has(tool.name)).map(tool => tool.name)
          : []
        const defaultRemoved = confirmAction === 'saveDefaults' && ready
          ? tools.filter(tool => !selectedSet.has(tool.name) && defaults.has(tool.name)).map(tool => tool.name)
          : []
        const confirmSpec = confirmAction === 'saveDefaults'
          ? { title: t('saveDefaultsTitle'), description: t('saveDefaultsDesc', { selected: selectedCount, total: tools.length }), confirmLabel: t('saveDefaults'), destructive: false }
          : confirmAction === 'resetDefaults'
            ? { title: t('resetDefaultsTitle'), description: t('resetDefaultsDesc'), confirmLabel: t('resetDefaults'), destructive: true }
            : confirmAction === 'refreshMcp'
              ? { title: t('refreshMcpTitle'), description: t('refreshMcpDesc'), confirmLabel: t(busy === 'mcp' ? 'refreshingMcp' : 'refreshMcp'), destructive: true }
              : null

        return h(React.Fragment, null,
          h(Modal, {
            open, onClose: close, title: t('chooseTools'), closeLabel: t('cancel'),
            description: t('toolsHint'), className: 'pi-tools-picker', contentClassName: 'pi-tools-picker-content',
            footer: h(React.Fragment, null,
              h(Button, { variant: 'ghost', onClick: close, disabled: locked }, t('cancel')),
              h(Button, { variant: 'primary', onClick: commit, disabled: !canSave },
                t(saving ? 'saving' : 'save'))),
          },
          failed ? h('div', { role: 'alert', className: 'pi-tools-error' }, t('unavailable'),
            h(Button, { variant: 'ghost', size: 'sm', disabled: locked, onClick: () => void reload?.() }, t('retry'))) : null,
          ready ? h(React.Fragment, null,
            !simple ? h('div', { className: 'pi-tools-options-toolbar' },
              h(Input, {
                type: 'search', className: 'pi-tools-options-filter', value: query,
                icon: h(IconSearchOutlineRegular, { size: 16 }),
                'aria-label': t('searchTools'), placeholder: t('searchTools'), 'data-modal-autofocus': true,
                onChange: event => setQuery(event.target.value),
              }),
              h(Checkbox, { label: t('selectedOnly'), checked: selectedOnly, disabled: locked, onChange: setSelectedOnly }))
              : h('p', { className: 'pi-tools-simple-hint' }, t('simpleHint')),
            h('div', { className: 'pi-tools-options-actions' },
              h(Button, {
                variant: 'ghost', size: 'sm', disabled: locked,
                onClick: () => { setQuery(''); setSelectedOnly(false); setView(simple ? 'detailed' : 'simple') },
              }, t(simple ? 'showDetails' : 'showSimple')),
              !simple ? h(React.Fragment, null,
                h(Button, {
                  variant: 'ghost', size: 'sm', disabled: locked || !matchCount,
                  onClick: () => setMany(shownNames(), true),
                }, t('all')),
                h(Button, {
                  variant: 'ghost', size: 'sm', disabled: locked || !matchCount,
                  onClick: () => setMany(shownNames(), false),
                }, t('none')),
                !filtering && sections.length > 1 ? h(Button, {
                  variant: 'ghost', size: 'sm', disabled: locked,
                  onClick: () => setCollapsed(Object.fromEntries(sections.map(section => [section.id, !anyFolded]))),
                },
                t(anyFolded ? 'expandAll' : 'collapseAll')) : null) : null,
              extraActions,
              h('span', { className: 'pi-tools-options-count', role: 'status' }, busy === 'mcp' ? t('refreshingMcp') : status)),
            missing ? h('div', { role: 'alert', className: 'pi-tools-options-warning' }, t(needsScript ? 'noGateway' : 'needSearch'),
              h(Button, { variant: 'ghost', size: 'sm', disabled: locked, onClick: () => setMany([required], true) },
                t(needsScript ? 'enableScript' : 'enableSearch'))) : null,
            h('div', { className: 'pi-tools-options-list' },
              shown.length ? shown.map(simple ? renderSimpleRow : renderSection) : h('p', { className: 'pi-tools-options-empty' }, t('noMatches'))),
            clfSettings && Menu ? h('div', { className: 'pi-tools-clf-row' },
              h('span', { className: 'pi-tools-clf-label' }, t('clfLabel')),
              h(Menu, {
                open: clfOpen,
                onClose: () => setClfOpen(false),
                portal: true,
                dense: true,
                align: 'end',
                anchor: h(Button, {
                  variant: 'outline',
                  size: 'sm',
                  disabled: locked || clfBusy,
                  'aria-haspopup': 'menu',
                  'aria-expanded': clfOpen,
                  onClick: () => setClfOpen(v => !v),
                }, clfBtnLabel),
                items: clfMenuItems,
                onSelect: id => {
                  if (id === '__auto__') void saveClassifier({ mode: 'auto', classifierModel: null })
                  else if (id === '__off__') void saveClassifier({ mode: 'off', classifierModel: null })
                  else {
                    try {
                      const picked = JSON.parse(id)
                      void saveClassifier({ mode: 'pinned', classifierModel: picked })
                    } catch {}
                  }
                },
              })) : null)
            : h('p', { role: 'status' }, t('unavailable')),
          notice ? h('p', { role: 'status', className: 'pi-tools-notice' }, notice) : null,
          error ? h('p', { role: 'alert', className: 'pi-tools-error' }, error) : null),
          confirmSpec ? h(Modal, {
            open: true,
            onClose: closeConfirm,
            title: confirmSpec.title,
            description: confirmSpec.description,
            closeLabel: t('close'),
            tone: 'warning',
            backdropBlur: false,
            className: 'pi-tools-confirm',
            footer: h(React.Fragment, null,
              h(Button, { variant: 'outline', disabled: locked, 'data-modal-autofocus': true, onClick: closeConfirm }, t('cancel')),
              h(Button, {
                variant: 'primary',
                className: confirmSpec.destructive ? 'pi-tools-danger-fill' : undefined,
                disabled: confirmAction === 'saveDefaults' ? !canSave : !ready || locked,
                'aria-busy': locked || undefined,
                onClick: () => void runConfirmed(),
              }, confirmSpec.confirmLabel)),
          },
          confirmAction === 'saveDefaults'
            ? h('div', { className: 'pi-tools-default-diff' },
              defaultAdded.length === 0 && defaultRemoved.length === 0
                ? h('p', { className: 'pi-tools-default-same' }, t('saveDefaultsNoDiff'))
                : h(React.Fragment, null,
                  defaultAdded.length > 0 ? h('div', { className: 'pi-tools-default-group' },
                    h('span', { className: 'pi-tools-default-head is-add' }, t('saveDefaultsAdded', { count: defaultAdded.length })),
                    h('div', { className: 'pi-tools-default-chips' },
                      defaultAdded.map(name => h('span', { key: name, className: 'pi-tools-default-chip is-add' }, `+${changeLabel(name)}`)))) : null,
                  defaultRemoved.length > 0 ? h('div', { className: 'pi-tools-default-group' },
                    h('span', { className: 'pi-tools-default-head is-del' }, t('saveDefaultsRemoved', { count: defaultRemoved.length })),
                    h('div', { className: 'pi-tools-default-chips' },
                      defaultRemoved.map(name => h('span', { key: name, className: 'pi-tools-default-chip is-del' }, `-${changeLabel(name)}`)))) : null))
            : null) : null)
      }
    }

    return { createPickerView }
  },
  meta: () => ({
    stylesheets: {
      'client.picker.css': { text: () => `
.pi-tools-default-diff{display:flex;flex-direction:column;gap:8px;max-height:220px;overflow-y:auto;overscroll-behavior:contain;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-card-fill))}
.pi-tools-default-same{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.pi-tools-default-group{display:flex;flex-direction:column;gap:5px}
.pi-tools-default-head{font-size:11px;font-weight:600;line-height:16px}
.pi-tools-default-head.is-add{color:var(--dsw-alias-state-success-primary)}
.pi-tools-default-head.is-del{color:var(--dsw-alias-state-error-primary)}
.pi-tools-default-chips{display:flex;flex-wrap:wrap;gap:4px}
.pi-tools-default-chip{padding:1px 6px;border-radius:var(--dsw-radius-xs,4px);border:.5px solid var(--dsw-alias-border-l2);font:11px/16px var(--ds-font-family-code,monospace);overflow-wrap:anywhere}
.pi-tools-default-chip.is-add{color:var(--dsw-alias-state-success-primary)}
.pi-tools-default-chip.is-del{color:var(--dsw-alias-state-error-primary)}
.pi-tools-picker.pi-tools-picker{width:min(720px,100%);max-height:100%}
.pi-tools-confirm.pi-tools-confirm{width:min(440px,100%)}
.pi-tools-danger-fill.pi-tools-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:color-mix(in srgb,var(--dsw-alias-state-error-primary) 86%,var(--dsw-alias-label-primary));--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color,#fff);color:var(--dsw-alias-label-on-color,#fff)}
.pi-tools-picker-content{min-height:0;overflow-y:auto;overscroll-behavior:contain}
.pi-tools-picker .pi-tools-error{margin:10px 0 0;font-size:13px}
.pi-tools-picker .pi-tools-notice{margin:10px 0 0;font-size:13px;color:var(--dsw-alias-label-secondary)}
.pi-tools-options-toolbar{display:flex;gap:8px 14px;align-items:center;flex-wrap:wrap}
.pi-tools-options-filter{flex:1 1 260px;min-width:0}
.pi-tools-options-actions{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:10px 0}
.pi-tools-options-count{margin-left:auto;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.pi-tools-options-warning{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin:0 0 10px;padding:8px 10px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-state-warn-label);font-size:12px;line-height:18px}
.pi-tools-options-list{max-height:min(52dvh,520px);overflow:auto;overscroll-behavior:contain;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md,12px)}
.pi-tools-options-empty{margin:0;padding:16px 12px;font-size:13px;color:var(--dsw-alias-label-secondary)}
.pi-tools-section+.pi-tools-section{border-top:0.5px solid var(--dsw-alias-border-l3)}
.pi-tools-section-head{position:sticky;top:0;z-index:1;display:flex;align-items:center;gap:8px;padding:0 12px;background:var(--dsw-alias-bg-layer-2)}
.pi-tools-check-wrap.pi-tools-check-wrap{flex:none;gap:0;justify-content:center}
.pi-tools-section-toggle:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px;border-radius:4px}
.pi-tools-section-toggle{flex:1;min-width:0;display:flex;align-items:center;gap:8px;min-height:40px;padding:0;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;font-weight:500;text-align:left;cursor:pointer}
.pi-tools-section-toggle:disabled{cursor:default}
.pi-tools-section-chevron{flex:none;color:var(--dsw-alias-label-tertiary);transition:transform var(--ds-transition-duration,150ms) var(--ds-ease-in-out,ease)}
.pi-tools-section-toggle[aria-expanded=true] .pi-tools-section-chevron{transform:rotate(90deg)}
.pi-tools-section-toggle:disabled .pi-tools-section-chevron{opacity:.4}
.pi-tools-section-family{flex:none;min-width:36px;padding:0 6px;box-sizing:border-box;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:18px;text-align:center}
.pi-tools-section-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pi-tools-section-count{margin-left:auto;flex:none;font-size:12px;font-weight:400;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.pi-tools-simple-row.pi-tools-simple-row{display:flex;align-items:center;gap:8px;min-height:40px;padding:0 12px;font-size:13px}
.pi-tools-simple-row>span:last-child{display:flex;align-items:center;gap:8px;flex:1;min-width:0}
.pi-tools-simple-row+.pi-tools-simple-row{border-top:0.5px solid var(--dsw-alias-border-l3)}
.pi-tools-simple-hint{margin:0 0 10px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.pi-tools-section-list{list-style:none;margin:0;padding:0 0 6px}
.pi-tools-option-label.pi-tools-option-label{display:flex;width:100%;box-sizing:border-box;gap:10px;align-items:flex-start;padding:6px 12px 6px 36px;cursor:pointer}
.pi-tools-option-label>span:first-child{margin-top:2px}
.pi-tools-option-label>span:last-child{flex:1;min-width:0}
.pi-tools-option-text{min-width:0;display:flex;flex-direction:column;gap:2px}
.pi-tools-option-name{display:flex;gap:6px;align-items:center;flex-wrap:wrap;color:var(--dsw-alias-label-primary);font:13px/20px var(--ds-font-family-code,monospace);overflow-wrap:anywhere}
.pi-tools-option-tag{padding:0 5px;border:0.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-xs,4px);color:var(--dsw-alias-label-tertiary);font:11px/16px var(--dsw-font-family,inherit)}
.pi-tools-option-description{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.pi-tools-clf-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:10px;padding:8px 12px;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-2)}
.pi-tools-clf-label{font-size:12.5px;font-weight:500;color:var(--dsw-alias-label-secondary);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
@media(hover:hover){.pi-tools-simple-row:hover,.pi-tools-option-label:hover{background:var(--dsw-alias-interactive-bg-hover)}}
@media(prefers-reduced-motion:reduce){.pi-tools-section-chevron{transition:none}}
@media(max-width:600px){.pi-tools-options-count{margin-left:0;flex-basis:100%}.pi-tools-option-label.pi-tools-option-label{padding-left:12px}.pi-tools-section-family{display:none}.pi-tools-options-list{max-height:min(46dvh,520px)}}
@media(pointer:coarse){.pi-tools-check-wrap{min-width:44px;min-height:44px;margin:0 0 0 -10px}.pi-tools-section-toggle,.pi-tools-simple-row.pi-tools-simple-row{min-height:44px}.pi-tools-option-label.pi-tools-option-label{min-height:44px;padding-top:8px;padding-bottom:8px}.pi-tools-options-filter input{font-size:16px}}
` },
    },
  }),
})
