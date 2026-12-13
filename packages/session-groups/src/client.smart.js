window.__ModuleLoader__.load({
  id: 'dsh-session-groups',
  chunk: 'client.smart.js',
  factory(require) {
    const React = require('react')
    const {
      Button, Checkbox, Input, Menu, Modal, StateDot, Switch, Tag,
      IconCheckOutlineRegular, IconChevronDownOutlineRegular, IconChevronUpOutlineRegular,
      IconCloseOutlineRegular, IconPlusOutlineRegular,
      IconRefreshOutlineRegular, IconSearchOutlineRegular, IconSettingsOutlineRegular,
      IconSlidersTwoOutlineRegular, IconSparkleRegular, IconTrashOutlineRegular,
      IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'session-groups-smart'

    const EN = {
      smartSection: 'Smart views',
      newSmartView: 'New smart view',
      presetsMenu: 'From preset',
      smartSettings: 'Smart settings',
      editRules: 'Edit rules',
      editGroupMeta: 'Group settings',
      refreshSmart: 'Refresh',
      smartEmpty: 'No sessions match these rules right now.',
      smartEmptyHint: 'Adjust the conditions or refresh after linked plugins update.',
      matchAll: 'Match all rules',
      matchAny: 'Match any rule',
      addRule: 'Add rule',
      removeRule: 'Remove rule',
      ruleField: 'Property',
      ruleOp: 'Condition',
      ruleValue: 'Value',
      ruleValuePlaceholder: 'Enter value…',
      viewName: 'View name',
      viewNamePlaceholder: 'e.g. Needs my action',
      viewDesc: 'Description (optional)',
      viewDescPlaceholder: 'Short note about what belongs here…',
      manualDescLabel: 'AI triage description (optional)',
      manualDescPlaceholder: 'Describe what sessions belong in this group so AI can match accurately…',
      autoAssignLabel: 'Allow high-confidence AI auto-assignment',
      autoAssignHint: 'Only ungrouped sessions not manually edited can be auto-assigned when background auto mode is enabled.',
      save: 'Save',
      cancel: 'Cancel',
      saving: 'Saving…',
      unavailableBanner: 'Some conditions rely on plugins that are not active yet: {list}.',
      organizeBtn: 'Smart organize',
      organizing: 'Analyzing ungrouped sessions…',
      organizeTitle: 'Smart organize ungrouped sessions',
      organizeDesc: 'Review AI suggestions below before applying. Manual edits always take priority.',
      organizeAllowNew: 'Allow proposing new groups',
      organizeReRun: 'Re-analyze',
      organizeEmpty: 'No confident grouping suggestions for the remaining ungrouped sessions.',
      organizeApply: 'Apply selected ({n})',
      organizeAppliedToast: 'Organized {n} sessions',
      organizeNewGroupBadge: 'New group',
      organizeExistingBadge: 'Existing group',
      organizeEditNewName: 'New group name',
      bannerSuggestions: '{n} AI grouping suggestions ready',
      bannerReview: 'Review',
      bannerApplyAll: 'Apply all',
      bannerDismiss: 'Dismiss',
      aiBadge: 'AI',
      aiAssignedTitle: 'Auto-assigned by AI: {reason}',
      aiAssignedNoReason: 'Auto-assigned by AI',
      settingsTitle: 'Smart grouping settings',
      settingsDesc: 'Configure the classification model and background behavior. Manual choices are never overwritten.',
      modeLabel: 'AI workflow mode',
      modeManual: 'Manual only',
      modeSuggest: 'Background suggest',
      modeAuto: 'Auto assign',
      modeHintManual: 'Zero background model calls. Only runs when you click Smart organize.',
      modeHintSuggest: 'After a new session finishes a turn, propose a matching group for you to confirm.',
      modeHintAuto: 'High-confidence matches are placed into groups with auto-assign enabled; others remain suggestions.',
      modelLabel: 'Classification model',
      modelFollowTitle: 'Follow title model (recommended)',
      effortLabel: 'Reasoning effort',
      effortDefault: 'Default',
      unavailableValue: 'Unavailable · {value}',
      missingGroup: 'Unavailable group · {value}',
      completeRules: 'Choose at least one value for each rule.',
      'value.main': 'Main session',
      'value.side': 'Side chat',
      'value.schedule': 'Scheduled',
      'value.paseo': 'Paseo',
      'value.approval': 'Approval',
      'value.plan': 'Plan review',
      'value.question': 'Question',
      'value.unstarted': 'Not started',
      'value.started': 'In progress',
      'value.completed': 'Completed',
      'value.cancelled': 'Cancelled',
      'value.urgent': 'Urgent',
      'value.high': 'High',
      'value.medium': 'Medium',
      'value.low': 'Low',
      'value.none': 'None',
      'value.failed': 'Failed',
      'value.pending': 'Pending',
      'value.passed': 'Passed',
      'value.needs-decision': 'Needs decision',
      'value.unread': 'Unread',
      'value.done': 'Done',
      'value.running': 'Running',
      'value.finished': 'Finished',
      thresholdLabel: 'Auto-assign confidence threshold',
      opEq: 'is',
      opNeq: 'is not',
      opIn: 'in',
      opContains: 'contains',
      opNotContains: 'does not contain',
      opLte: 'at most',
      opGte: 'at least',
      boolTrue: 'Yes',
      boolFalse: 'No',
      nsHost: 'Session',
      nsBoard: 'Task board',
      nsGithub: 'GitHub',
      nsMemorial: 'Memorial',
      nsAnnotations: 'Annotations',
      nsRoles: 'Roles',
      nsPaseo: 'Paseo Hub',
      fRepo: 'Repository',
      fTitle: 'Title',
      fOrigin: 'Source',
      fRunning: 'Running',
      fPending: 'Waiting for me',
      fPendingKind: 'Waiting type',
      fUpdatedHours: 'Inactive hours',
      fUngrouped: 'Ungrouped',
      fAgentPreset: 'Agent engine / preset',
      fBoardLinked: 'Linked to task',
      fBoardProject: 'Board project',
      fBoardStageCategory: 'Task stage category',
      fBoardStage: 'Task stage',
      fBoardPriority: 'Task priority',
      fBoardLabel: 'Task label',
      fBoardStale: 'Spec stale',
      fBoardRoutine: 'From routine',
      fBoardGithub: 'Task has GitHub link',
      fGhLinked: 'Linked to GitHub',
      fGhRepo: 'GitHub repo',
      fGhOpenPr: 'Has open PR',
      fGhOpenIssue: 'Has open Issue',
      fGhCi: 'PR CI checks',
      fMemLinked: 'Has memorial',
      fMemStatus: 'Memorial review status',
      fAnnPending: 'Has pending annotations',
      fRoleId: 'Session role',
      fPaseoRun: 'Paseo Hub run',
      fPaseoTrigger: 'Paseo trigger',
      fPaseoOutcome: 'Paseo outcome',
      badgeCiFailed: 'CI failed',
      badgeCiPending: 'CI running',
      badgeOpenPr: 'Open PR',
      badgeOpenIssue: 'Issue',
      badgeMemDecision: 'Needs decision',
      badgeAnnotations: '{n} notes',
      badgeStale: 'Stale spec',
      badgeAuto: 'Auto',
      presetPromptHint: 'Or pick a built-in template',
      filterSmart: 'Filter matched sessions…',
      noFilterMatches: 'No sessions match the current filter.',
      resetFilters: 'Reset',
      errorEmptyName: 'Enter a name.',
      errorNeedRule: 'Add at least one complete rule.',
      previewImpactEdit: 'Current {prev} → After {next}',
      previewImpactNew: 'Matches {next} sessions',
      previewNoChange: 'No change in matched sessions',
      previewMore: '+{n} more',
      previewChecking: 'Previewing matches…',
      applyAllConfirmTitle: 'Apply all {n} suggestions?',
      applyAllConfirmDesc: 'Review the group count changes below. You can undo this immediately after applying.',
      applyAllConfirmAction: 'Apply all ({n})',
      applyAllDelta: '+{n} sessions',
    }

    const ZH = {
      smartSection: '智能视图',
      newSmartView: '新建智能视图',
      presetsMenu: '使用预设',
      smartSettings: '智能设置',
      editRules: '编辑规则',
      editGroupMeta: '分组设置',
      refreshSmart: '刷新',
      smartEmpty: '当前没有命中规则的会话。',
      smartEmptyHint: '可调整筛选条件，或等待关联插件状态更新后刷新。',
      matchAll: '满足全部条件',
      matchAny: '满足任一条件',
      addRule: '添加条件',
      removeRule: '删除条件',
      ruleField: '属性',
      ruleOp: '条件',
      ruleValue: '值',
      ruleValuePlaceholder: '输入值…',
      viewName: '视图名称',
      viewNamePlaceholder: '例如：待我处理',
      viewDesc: '说明（可选）',
      viewDescPlaceholder: '简述该视图的用途…',
      manualDescLabel: 'AI 归类说明（可选）',
      manualDescPlaceholder: '用一句话说明哪些会话应归入此组，帮助 AI 更准确归类…',
      autoAssignLabel: '允许高置信度 AI 自动归入',
      autoAssignHint: '开启后台自动模式后，仅对未分组且未经人工改动的会话生效。',
      save: '保存',
      cancel: '取消',
      saving: '保存中…',
      unavailableBanner: '部分条件依赖尚未启用的插件：{list}。',
      organizeBtn: '智能整理',
      organizing: '正在分析未分组会话…',
      organizeTitle: '智能整理未分组会话',
      organizeDesc: '确认下方 AI 归类建议后再应用，手动分组决策永远优先。',
      organizeAllowNew: '允许建议新建分组',
      organizeReRun: '重新分析',
      organizeEmpty: '剩余未分组会话暂无足够把握的归类建议。',
      organizeApply: '应用所选（{n}）',
      organizeAppliedToast: '已智能整理 {n} 个会话',
      organizeNewGroupBadge: '建议新组',
      organizeExistingBadge: '已有分组',
      organizeEditNewName: '新分组名称',
      bannerSuggestions: '有 {n} 条 AI 归类建议待确认',
      bannerReview: '查看建议',
      bannerApplyAll: '全部应用',
      bannerDismiss: '忽略',
      aiBadge: 'AI',
      aiAssignedTitle: 'AI 自动归入：{reason}',
      aiAssignedNoReason: '由 AI 自动归入',
      settingsTitle: '智能分组设置',
      settingsDesc: '配置分类所用模型与后台策略。人工拖拽与移出永远优先于 AI。',
      modeLabel: 'AI 归类模式',
      modeManual: '仅手动整理',
      modeSuggest: '后台生成建议',
      modeAuto: '高置信度自动归入',
      modeHintManual: '零后台模型消耗，仅在你主动点击“智能整理”时运行。',
      modeHintSuggest: '新会话完成对话后自动生成归类建议，由你一键确认。',
      modeHintAuto: '达到阈值且目标组已开启自动归入时直接落位，其余保留为建议。',
      modelLabel: '分类模型',
      modelFollowTitle: '跟随标题模型（推荐）',
      effortLabel: '推理强度',
      effortDefault: '默认',
      unavailableValue: '不可用 · {value}',
      missingGroup: '分组不可用 · {value}',
      completeRules: '请为每条规则至少选择一个值。',
      'value.main': '主会话',
      'value.side': '侧聊',
      'value.schedule': '定时任务',
      'value.paseo': 'Paseo',
      'value.approval': '待审批',
      'value.plan': '计划待审',
      'value.question': '待回答',
      'value.unstarted': '未开始',
      'value.started': '进行中',
      'value.completed': '已完成',
      'value.cancelled': '已取消',
      'value.urgent': '紧急',
      'value.high': '高',
      'value.medium': '中',
      'value.low': '低',
      'value.none': '无',
      'value.failed': '失败',
      'value.pending': '等待中',
      'value.passed': '通过',
      'value.needs-decision': '待拍板',
      'value.unread': '未读',
      'value.done': '已处理',
      'value.running': '运行中',
      'value.finished': '已结束',
      thresholdLabel: '自动归入置信度阈值',
      opEq: '等于',
      opNeq: '不等于',
      opIn: '属于',
      opContains: '包含',
      opNotContains: '不包含',
      opLte: '不超过',
      opGte: '不少于',
      boolTrue: '是',
      boolFalse: '否',
      nsHost: '会话',
      nsBoard: '看板',
      nsGithub: 'GitHub',
      nsMemorial: '奏折',
      nsAnnotations: '批注',
      nsRoles: '角色',
      nsPaseo: 'Paseo Hub',
      fRepo: '所属仓库',
      fTitle: '标题',
      fOrigin: '来源',
      fRunning: '运行中',
      fPending: '等待处理',
      fPendingKind: '等待类型',
      fUpdatedHours: '距上次活跃（小时）',
      fUngrouped: '未归入手动组',
      fAgentPreset: '引擎 / 预设',
      fBoardLinked: '关联看板任务',
      fBoardProject: '看板项目',
      fBoardStageCategory: '任务阶段大类',
      fBoardStage: '任务阶段',
      fBoardPriority: '任务优先级',
      fBoardLabel: '任务标签',
      fBoardStale: '规格已过期',
      fBoardRoutine: '来自例行任务',
      fBoardGithub: '任务含 GitHub 外链',
      fGhLinked: '关联 GitHub',
      fGhRepo: 'GitHub 仓库',
      fGhOpenPr: '有开放 PR',
      fGhOpenIssue: '有开放 Issue',
      fGhCi: 'PR CI 状态',
      fMemLinked: '关联奏折',
      fMemStatus: '奏折评审状态',
      fAnnPending: '有待发送批注',
      fRoleId: '会话角色',
      fPaseoRun: 'Paseo Hub 触发',
      fPaseoTrigger: 'Paseo 触发器',
      fPaseoOutcome: 'Paseo 运行状态',
      badgeCiFailed: 'CI 失败',
      badgeCiPending: 'CI 运行中',
      badgeOpenPr: 'PR',
      badgeOpenIssue: 'Issue',
      badgeMemDecision: '待拍板',
      badgeAnnotations: '{n} 批注',
      badgeStale: '规格过期',
      badgeAuto: '自动归入',
      presetPromptHint: '或直接套用内置预设',
      filterSmart: '筛选命中会话…',
      noFilterMatches: '没有符合当前筛选条件的会话。',
      resetFilters: '重置',
      errorEmptyName: '请输入名称。',
      errorNeedRule: '请至少保留一条完整的规则。',
      previewImpactEdit: '当前 {prev} → 修改后 {next}',
      previewImpactNew: '预计匹配 {next} 个会话',
      previewNoChange: '命中会话无变化',
      previewMore: '另有 {n} 项',
      previewChecking: '正在预览命中变化…',
      applyAllConfirmTitle: '应用全部 {n} 条归类建议？',
      applyAllConfirmDesc: '确认下方各分组的数量变化，应用后支持一键撤销。',
      applyAllConfirmAction: '全部应用（{n}）',
      applyAllDelta: '+{n} 个会话',
    }

    const FIELD_LABEL_KEYS = {
      repo: 'fRepo',
      title: 'fTitle',
      origin: 'fOrigin',
      'status.running': 'fRunning',
      'status.pending': 'fPending',
      'status.pendingKind': 'fPendingKind',
      updatedWithinHours: 'fUpdatedHours',
      ungrouped: 'fUngrouped',
      agentPreset: 'fAgentPreset',
      'board.linked': 'fBoardLinked',
      'board.project': 'fBoardProject',
      'board.stageCategory': 'fBoardStageCategory',
      'board.stage': 'fBoardStage',
      'board.priority': 'fBoardPriority',
      'board.label': 'fBoardLabel',
      'board.stale': 'fBoardStale',
      'board.fromRoutine': 'fBoardRoutine',
      'board.hasGithubLink': 'fBoardGithub',
      'github.linked': 'fGhLinked',
      'github.repo': 'fGhRepo',
      'github.hasOpenPr': 'fGhOpenPr',
      'github.hasOpenIssue': 'fGhOpenIssue',
      'github.ci': 'fGhCi',
      'memorial.linked': 'fMemLinked',
      'memorial.reviewStatus': 'fMemStatus',
      'annotations.hasPending': 'fAnnPending',
      'roles.id': 'fRoleId',
      'paseo.isRun': 'fPaseoRun',
      'paseo.trigger': 'fPaseoTrigger',
      'paseo.outcome': 'fPaseoOutcome',
    }

    const OP_LABEL_KEYS = {
      '=': 'opEq',
      '!=': 'opNeq',
      in: 'opIn',
      contains: 'opContains',
      not_contains: 'opNotContains',
      '<=': 'opLte',
      '>=': 'opGte',
    }

    const NS_LABEL_KEYS = {
      host: 'nsHost',
      board: 'nsBoard',
      github: 'nsGithub',
      memorial: 'nsMemorial',
      annotations: 'nsAnnotations',
      roles: 'nsRoles',
      paseo: 'nsPaseo',
    }

    const RULE_EXPR_RE = /^([a-zA-Z][a-zA-Z0-9_.]*)\s+(=|!=|in|contains|not_contains|<=|>=)\s+(.+)$/

    function parseExprClient(expr) {
      const m = RULE_EXPR_RE.exec(String(expr ?? '').trim())
      if (!m) return { field: 'status.pending', op: '=', value: 'true' }
      return { field: m[1], op: m[2], value: m[3].trim() }
    }

    function OptionMenu({ value, label, ariaLabel, items, disabled, align = 'start', onSelect }) {
      const [open, setOpen] = React.useState(false)
      const ref = React.useRef(null)
      const shown = open && !disabled
      return h(Menu, {
        open: shown,
        anchor: h(Button, {
          ref, variant: 'outline', size: 'sm', className: 'sgs-opt-btn', disabled,
          'aria-label': ariaLabel ? `${ariaLabel}: ${label}` : label,
          'aria-haspopup': 'menu', 'aria-expanded': shown,
          onClick: () => setOpen(v => !v),
        },
        h('span', { className: 'sgs-opt-lbl', title: label }, label),
        h('span', { className: 'sgs-opt-chev', 'aria-hidden': true }, h(IconChevronDownOutlineRegular, { size: 12 }))),
        items,
        selectedId: value,
        onSelect: id => { ref.current?.focus({ preventScroll: true }); setOpen(false); onSelect?.(id) },
        onClose: () => setOpen(false),
        align, side: 'bottom', portal: true, autoFocus: true, minWidthFromAnchor: true, maxVisibleRows: 10,
      })
    }

    function createSmartModule(env) {
      const {
        ctx, op, postSmartOp, refreshSmart, applyGroups, notifyUndo, removeWithUndo,
        dirName, relativeTime, countLabel, pendingKindOf, isFailedSession, statusDot, statusTag, store,
        TaskLink, sessionTitle, useMemberFilters,
      } = env

      ctx.effect(() => ctx.locale.register(NS, 'en', EN), 'session-groups-smart: en')
      ctx.effect(() => ctx.locale.register(NS, 'zh', ZH), 'session-groups-smart: zh')
      const t = ctx.locale.bind(NS)
      const tf = (key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, () => String(v)), t(key))

      const fieldLabel = key => (FIELD_LABEL_KEYS[key] ? t(FIELD_LABEL_KEYS[key]) : key)
      const opLabel = code => (OP_LABEL_KEYS[code] ? t(OP_LABEL_KEYS[code]) : code)
      const nsLabel = ns => (NS_LABEL_KEYS[ns] ? t(NS_LABEL_KEYS[ns]) : ns)
      const missingGroup = id => tf('missingGroup', { value: id.slice(-6) })
      const splitValues = value => value.split(',').map(v => v.trim()).filter(Boolean)
      function ruleChoices(def, catalog) {
        if (def.type === 'boolean') return [{ id: 'true', label: t('boolTrue') }, { id: 'false', label: t('boolFalse') }]
        if (def.options) return def.options.map(id => ({ id, label: EN[`value.${id}`] ? t(`value.${id}`) : id }))
        const items = catalog?.[def.key]
        return Array.isArray(items) ? items.map(item => typeof item === 'string'
          ? { id: item, label: item } : { id: item.value, label: item.label || item.value }) : []
      }

      function RuleSet({ choices, value, onChange }) {
        const [open, setOpen] = React.useState(false)
        const selected = new Set(splitValues(value))
        const labels = new Map(choices.map(c => [c.id, c.label]))
        for (const id of selected) if (!labels.has(id)) labels.set(id, tf('unavailableValue', { value: id }))
        const label = [...selected].map(id => labels.get(id)).join(', ') || t('ruleValue')
        return h('div', { className: 'sgs-rule-set' },
          h(Button, {
            variant: 'outline', size: 'sm', className: 'sgs-opt-btn',
            'aria-expanded': open, 'aria-label': `${t('ruleValue')}: ${label}`,
            onClick: () => setOpen(v => !v),
          },
          h('span', { className: 'sgs-opt-lbl', title: label }, label),
          h('span', { className: 'sgs-opt-chev', 'aria-hidden': true }, h(IconChevronDownOutlineRegular, { size: 12 }))),
          open && h('div', { role: 'group', 'aria-label': t('ruleValue') },
            [...labels].map(([id, name]) => h(Checkbox, {
              key: id, checked: selected.has(id), label: name,
              onChange: checked => {
                const next = new Set(selected)
                if (checked) next.add(id)
                else next.delete(id)
                onChange([...next].join(','))
              },
            }))))
      }

      function FacetBadges({ facets }) {
        if (!facets) return null
        const items = []
        if (facets.github?.ci === 'failed') items.push(h(Tag, { key: 'ci', tone: 'danger' }, t('badgeCiFailed')))
        else if (facets.github?.ci === 'pending') items.push(h(Tag, { key: 'ci', tone: 'info' }, t('badgeCiPending')))
        else if (facets.github?.hasOpenPr) items.push(h(Tag, { key: 'pr', tone: 'outline' }, t('badgeOpenPr')))
        else if (facets.github?.hasOpenIssue) items.push(h(Tag, { key: 'iss', tone: 'outline' }, t('badgeOpenIssue')))
        if (facets.memorial?.needsDecisionCount > 0) items.push(h(Tag, { key: 'mem', tone: 'warning' }, t('badgeMemDecision')))
        if (facets.annotations?.pendingCount > 0) items.push(h(Tag, { key: 'ann', tone: 'info' }, tf('badgeAnnotations', { n: facets.annotations.pendingCount })))
        if (facets.board?.stale) items.push(h(Tag, { key: 'stale', tone: 'warning' }, t('badgeStale')))
        if (facets.roles?.roleName) items.push(h(Tag, { key: 'role', tone: 'quiet' }, facets.roles.roleName))
        if (items.length === 0) return null
        return h(React.Fragment, null, items.slice(0, 3))
      }

      function AiOriginBadge({ triage }) {
        if (!triage || triage.origin !== 'ai') return null
        const tip = triage.reason ? tf('aiAssignedTitle', { reason: triage.reason }) : t('aiAssignedNoReason')
        return h('span', { className: 'sgs-ai-pill', title: tip },
          h(IconSparkleRegular, { size: 10 }),
          t('aiBadge'))
      }

      function SmartRuleModal({ open, initialGroup, smart, locale, onClose, onSaved }) {
        const isEdit = Boolean(initialGroup)
        const fieldDefs = smart?.fieldDefs ?? []
        const availNs = React.useMemo(() => new Set(smart?.availableNamespaces ?? ['host']), [smart?.availableNamespaces])
        const catalog = smart?.catalog ?? {}
        const presets = smart?.presets ?? []

        const [name, setName] = React.useState('')
        const [description, setDescription] = React.useState('')
        const [ruleMatch, setRuleMatch] = React.useState('all')
        const [rows, setRows] = React.useState([{ field: 'status.pending', op: '=', value: 'true' }])
        const [error, setError] = React.useState('')
        const [busy, setBusy] = React.useState(false)
        const [preview, setPreview] = React.useState({ status: 'idle', data: null })
        const previewSeq = React.useRef(0)

        React.useEffect(() => {
          if (!open) return
          setError('')
          setBusy(false)
          setPreview({ status: 'idle', data: null })
          if (initialGroup) {
            setName(initialGroup.name || '')
            setDescription(initialGroup.description || '')
            setRuleMatch(initialGroup.ruleMatch === 'any' ? 'any' : 'all')
            setRows(Array.isArray(initialGroup.rules) && initialGroup.rules.length
              ? initialGroup.rules.map(parseExprClient)
              : [{ field: 'status.pending', op: '=', value: 'true' }])
          } else {
            setName('')
            setDescription('')
            setRuleMatch('any')
            setRows([{ field: 'status.pending', op: '=', value: 'true' }])
          }
        }, [open, initialGroup])

        const draftExprs = React.useMemo(() => rows
          .filter(r => r.field && r.op && String(r.value ?? '').trim())
          .map(r => `${r.field} ${r.op} ${String(r.value).trim()}`), [rows])
        const previewKey = React.useMemo(() => JSON.stringify({
          groupId: initialGroup?.id ?? '',
          ruleMatch,
          rules: draftExprs,
        }), [initialGroup?.id, ruleMatch, draftExprs])

        React.useEffect(() => {
          if (!open) return undefined
          if (draftExprs.length === 0) {
            setPreview({ status: 'idle', data: null })
            return undefined
          }
          const reqId = ++previewSeq.current
          setPreview(prev => ({ status: 'loading', data: prev.data }))
          const timer = setTimeout(() => {
            postSmartOp({
              action: 'preview_smart_rules',
              ...(initialGroup?.id ? { groupId: initialGroup.id } : {}),
              ruleMatch,
              rules: draftExprs,
            }).then(res => {
              if (previewSeq.current !== reqId) return
              if (res?.ok) setPreview({ status: 'ready', data: res })
              else setPreview({ status: 'invalid', data: null, error: res?.error ?? '' })
            }).catch(() => {
              if (previewSeq.current === reqId) setPreview({ status: 'idle', data: null })
            })
          }, 220)
          return () => clearTimeout(timer)
        }, [open, previewKey])

        const visibleDefs = React.useMemo(() => {
          const usedFields = new Set(rows.map(r => r.field))
          return fieldDefs.filter(d => d.namespace === 'host' || availNs.has(d.namespace) || usedFields.has(d.key))
        }, [fieldDefs, availNs, rows])

        const defByKey = React.useMemo(() => new Map(fieldDefs.map(d => [d.key, d])), [fieldDefs])

        const fieldMenuItems = React.useMemo(() => visibleDefs.map(d => ({
          id: d.key,
          label: `${nsLabel(d.namespace)} · ${fieldLabel(d.key)}`,
        })), [visibleDefs, locale])

        const applyPreset = preset => {
          const isZh = String(locale || '').startsWith('zh')
          setName(isZh ? preset.nameZh : preset.nameEn)
          setDescription(isZh ? preset.descriptionZh : preset.descriptionEn)
          setRuleMatch(preset.ruleMatch === 'any' ? 'any' : 'all')
          setRows(preset.rules.map(parseExprClient))
          setError('')
        }

        const updateRow = (idx, patch) => {
          setRows(prev => prev.map((row, i) => {
            if (i !== idx) return row
            const next = { ...row, ...patch }
            if (patch.field) {
              const def = defByKey.get(patch.field)
              if (def) {
                next.op = def.ops[0]
                if (def.type === 'boolean') next.value = 'true'
                else if (def.options?.length) next.value = def.options[0]
                else if (def.type === 'number') next.value = '24'
                else {
                  const cat = catalog[def.key]
                  next.value = Array.isArray(cat) && cat.length > 0
                    ? (typeof cat[0] === 'string' ? cat[0] : cat[0].value)
                    : ''
                }
              }
            } else if (patch.op && patch.op !== 'in' && row.op === 'in') {
              next.value = splitValues(row.value)[0] ?? ''
            }
            return next
          }))
        }

        const submit = async () => {
          const trimmed = name.trim()
          if (!trimmed) { setError(t('errorEmptyName')); return }
          const exprs = rows
            .filter(r => r.field && r.op && String(r.value ?? '').trim())
            .map(r => `${r.field} ${r.op} ${String(r.value).trim()}`)
          if (exprs.length !== rows.length) { setError(t('completeRules')); return }
          if (exprs.length === 0) { setError(t('errorNeedRule')); return }
          setBusy(true)
          setError('')
          try {
            let groupId = initialGroup?.id
            if (isEdit) {
              await op({ action: 'update_group', groupId, name: trimmed, description: description.trim(), ruleMatch, rules: exprs })
            } else {
              const res = await op({ action: 'create', kind: 'smart', name: trimmed, description: description.trim(), ruleMatch, rules: exprs })
              groupId = res?.groupId
            }
            await refreshSmart(true)
            onSaved?.(groupId)
            onClose()
          } catch (err) {
            setError(err?.message ?? String(err))
          } finally {
            setBusy(false)
          }
        }

        if (!open) return null
        return h(Modal, {
          open: true,
          className: 'sgs-modal',
          onClose,
          title: isEdit ? t('editRules') : t('newSmartView'),
          closeLabel: t('cancel'),
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', onClick: onClose, disabled: busy }, t('cancel')),
            h(Button, { variant: 'primary', 'data-modal-autofocus': true, onClick: () => void submit(), disabled: busy }, busy ? t('saving') : t('save'))),
        },
        h('div', { className: 'sgs-form' },
          !isEdit && presets.length > 0 ? h('div', { className: 'sgs-preset-row' },
            h('span', { className: 'sgs-form-hint' }, t('presetPromptHint')),
            h('div', { className: 'sgs-preset-chips' },
              presets.map(p => h(Button, {
                key: p.id, size: 'sm', variant: 'outline',
                icon: h(IconSparkleRegular, { size: 12 }),
                onClick: () => applyPreset(p),
              }, String(locale || '').startsWith('zh') ? p.nameZh : p.nameEn)))) : null,
          h('label', { className: 'sgs-field' },
            h('span', { className: 'sgs-field-lbl' }, t('viewName')),
            h(Input, {
              value: name, maxLength: 80, placeholder: t('viewNamePlaceholder'),
              onChange: e => setName(e.target.value),
              onKeyDown: e => {
                if (e.nativeEvent.isComposing || e.keyCode === 229) return
                if (e.key === 'Enter') { e.preventDefault(); void submit() }
              },
            })),
          h('label', { className: 'sgs-field' },
            h('span', { className: 'sgs-field-lbl' }, t('viewDesc')),
            h(Input, {
              value: description, maxLength: 200, placeholder: t('viewDescPlaceholder'),
              onChange: e => setDescription(e.target.value),
            })),
          h('div', { className: 'sgs-seg', role: 'group', 'aria-label': t('matchAll') },
            ['all', 'any'].map(mode => h('button', {
              key: mode, type: 'button', className: 'sgs-seg-btn', 'aria-pressed': ruleMatch === mode,
              onClick: () => setRuleMatch(mode),
            }, mode === 'all' ? t('matchAll') : t('matchAny')))),
          h('div', { className: 'sgs-rules-list' },
            rows.map((row, idx) => {
              const def = defByKey.get(row.field) ?? { key: row.field, type: 'string', ops: ['='] }
              const opItems = def.ops.map(code => ({ id: code, label: opLabel(code) }))
              const valueChoices = ruleChoices(def, catalog)
              const useValueMenu = valueChoices.length > 0 && row.op !== 'contains' && row.op !== 'not_contains'
              return h('div', { key: idx, className: 'sgs-rule-row' },
                h(OptionMenu, {
                  value: row.field,
                  label: fieldLabel(row.field),
                  ariaLabel: t('ruleField'),
                  items: fieldMenuItems,
                  onSelect: f => updateRow(idx, { field: f }),
                }),
                h(OptionMenu, {
                  value: row.op,
                  label: opLabel(row.op),
                  ariaLabel: t('ruleOp'),
                  items: opItems,
                  onSelect: nextOp => updateRow(idx, { op: nextOp }),
                }),
                useValueMenu && row.op === 'in'
                  ? h(RuleSet, { choices: valueChoices, value: row.value, onChange: value => updateRow(idx, { value }) })
                  : useValueMenu
                  ? h(OptionMenu, {
                    value: row.value,
                    label: valueChoices.find(c => c.id === row.value)?.label ?? (row.value || t('ruleValue')),
                    ariaLabel: t('ruleValue'),
                    items: valueChoices,
                    onSelect: v => updateRow(idx, { value: v }),
                  })
                  : h(Input, {
                    className: 'sgs-val-input',
                    value: row.value,
                    placeholder: t('ruleValuePlaceholder'),
                    'aria-label': t('ruleValue'),
                    onChange: e => updateRow(idx, { value: e.target.value }),
                  }),
                h(Button, {
                  size: 'sm', variant: 'ghost',
                  icon: h(IconTrashOutlineRegular, { size: 13 }),
                  title: t('removeRule'), 'aria-label': t('removeRule'),
                  disabled: rows.length <= 1,
                  onClick: () => setRows(prev => prev.filter((_, i) => i !== idx)),
                }))
            })),
          rows.length < 20 ? h(Button, {
            size: 'sm', variant: 'outline', className: 'sgs-add-rule',
            icon: h(IconPlusOutlineRegular, { size: 13 }),
            onClick: () => setRows(prev => [...prev, { field: 'repo', op: '=', value: (catalog.repo?.[0] ?? '') }]),
          }, t('addRule')) : null,
          preview.status === 'invalid' && preview.error
            ? h('p', { className: 'sgs-form-hint' }, preview.error)
            : preview.data
              ? h('div', { className: 'sgs-preview-box', role: 'status', 'aria-live': 'polite' },
                h('div', { className: 'sgs-preview-head' },
                  h('span', { className: 'sgs-preview-summary' }, isEdit
                    ? tf('previewImpactEdit', { prev: preview.data.prevCount, next: preview.data.nextCount })
                    : tf('previewImpactNew', { next: preview.data.nextCount })),
                  preview.status === 'loading' ? h(StateDot, { state: 'ongoing', size: 10 }) : null,
                  isEdit && preview.data.addedTotal === 0 && preview.data.removedTotal === 0
                    ? h('span', { className: 'sgs-form-hint' }, t('previewNoChange'))
                    : h('span', { className: 'sgs-preview-counts' },
                      preview.data.addedTotal > 0 ? h('span', { className: 'sgs-delta-add' }, `+${preview.data.addedTotal}`) : null,
                      preview.data.removedTotal > 0 ? h('span', { className: 'sgs-delta-rem' }, `-${preview.data.removedTotal}`) : null)),
                (preview.data.added?.length > 0 || preview.data.removed?.length > 0) ? h('div', { className: 'sgs-preview-badges' },
                  (preview.data.added ?? []).map(item => h(Tag, { key: `+${item.id}`, tone: 'success', title: sessionTitle(item) }, `+ ${sessionTitle(item)}`)),
                  preview.data.addedTotal > (preview.data.added?.length ?? 0)
                    ? h(Tag, { tone: 'quiet' }, tf('previewMore', { n: preview.data.addedTotal - preview.data.added.length }))
                    : null,
                  (preview.data.removed ?? []).map(item => h(Tag, { key: `-${item.id}`, tone: 'danger', title: sessionTitle(item) }, `- ${sessionTitle(item)}`)),
                  preview.data.removedTotal > (preview.data.removed?.length ?? 0)
                    ? h(Tag, { tone: 'quiet' }, tf('previewMore', { n: preview.data.removedTotal - preview.data.removed.length }))
                    : null) : null)
              : preview.status === 'loading'
                ? h('div', { className: 'sgs-preview-box', role: 'status' },
                  h('div', { className: 'sgs-preview-head' },
                    h(StateDot, { state: 'ongoing', size: 10 }),
                    h('span', { className: 'sgs-form-hint' }, t('previewChecking'))))
                : null,
          error ? h('p', { className: 'sgs-error', role: 'alert' }, error) : null))
      }

      function ManualGroupEditModal({ open, group, onClose }) {
        const [description, setDescription] = React.useState('')
        const [autoAssign, setAutoAssign] = React.useState(false)
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState('')

        React.useEffect(() => {
          if (!open || !group) return
          setDescription(group.description || '')
          setAutoAssign(Boolean(group.autoAssign))
          setError('')
          setBusy(false)
        }, [open, group])

        const save = async () => {
          if (!group) return
          setBusy(true)
          setError('')
          try {
            await op({ action: 'update_group', groupId: group.id, description: description.trim(), autoAssign })
            onClose()
          } catch (err) {
            setError(err?.message ?? String(err))
          } finally {
            setBusy(false)
          }
        }

        if (!open || !group) return null
        return h(Modal, {
          open: true,
          className: 'sgs-modal',
          onClose,
          title: `${t('editGroupMeta')} · ${group.name}`,
          closeLabel: t('cancel'),
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', onClick: onClose, disabled: busy }, t('cancel')),
            h(Button, { variant: 'primary', 'data-modal-autofocus': true, onClick: () => void save(), disabled: busy }, busy ? t('saving') : t('save'))),
        },
        h('div', { className: 'sgs-form' },
          h('label', { className: 'sgs-field' },
            h('span', { className: 'sgs-field-lbl' }, t('manualDescLabel')),
            h(Input, {
              value: description, maxLength: 200, placeholder: t('manualDescPlaceholder'),
              onChange: e => setDescription(e.target.value),
              onKeyDown: e => {
                if (e.nativeEvent.isComposing || e.keyCode === 229) return
                if (e.key === 'Enter') { e.preventDefault(); void save() }
              },
            })),
          h('div', { className: 'sgs-switch-row' },
            h(Switch, {
              checked: autoAssign,
              label: t('autoAssignLabel'),
              onChange: next => setAutoAssign(Boolean(next)),
            }),
            h('p', { className: 'sgs-form-hint' }, t('autoAssignHint'))),
          error ? h('p', { className: 'sgs-error', role: 'alert' }, error) : null))
      }

      function OrganizeModal({ open, initialSuggestions, groups, list, locale, onClose }) {
        const [items, setItems] = React.useState([])
        const [selected, setSelected] = React.useState(() => new Set())
        const [renamedNew, setRenamedNew] = React.useState({})
        const [allowNewGroups, setAllowNewGroups] = React.useState(true)
        const [loading, setLoading] = React.useState(false)
        const [applying, setApplying] = React.useState(false)
        const [error, setError] = React.useState('')

        const hydrate = React.useCallback(listItems => {
          const arr = Array.isArray(listItems) ? listItems : []
          setItems(arr)
          setSelected(new Set(arr.map(x => x.sessionId)))
          setRenamedNew({})
        }, [])

        const runAnalyze = React.useCallback(async nextAllowNew => {
          setLoading(true)
          setError('')
          try {
            const res = await postSmartOp({ action: 'organize', allowNewGroups: nextAllowNew, locale })
            hydrate(res?.suggestions ?? [])
            await refreshSmart(false)
          } catch (err) {
            setError(err?.message ?? String(err))
          } finally {
            setLoading(false)
          }
        }, [hydrate, locale])

        React.useEffect(() => {
          if (!open) return
          if (Array.isArray(initialSuggestions) && initialSuggestions.length > 0) {
            hydrate(initialSuggestions)
            setError('')
          } else {
            void runAnalyze(allowNewGroups)
          }
        }, [open, initialSuggestions, hydrate, runAnalyze, allowNewGroups])

        const groupById = React.useMemo(() => new Map(groups.map(g => [g.id, g])), [groups])

        const buckets = React.useMemo(() => {
          const map = new Map()
          for (const item of items) {
            const key = item.targetGroupId ? `ex:${item.targetGroupId}` : `new:${item.proposedGroupName}`
            if (!map.has(key)) {
              map.set(key, {
                key,
                isNew: !item.targetGroupId,
                targetGroupId: item.targetGroupId || '',
                proposedGroupName: item.proposedGroupName || '',
                label: item.targetGroupId
                  ? (groupById.get(item.targetGroupId)?.name ?? missingGroup(item.targetGroupId))
                  : (renamedNew[item.proposedGroupName] ?? item.proposedGroupName),
                entries: [],
              })
            }
            map.get(key).entries.push(item)
          }
          return [...map.values()]
        }, [items, groupById, renamedNew])

        const chosen = items.filter(it => selected.has(it.sessionId))

        const applySelected = async () => {
          if (chosen.length === 0 || applying) return
          setApplying(true)
          setError('')
          try {
            const payloadItems = chosen.map(it => ({
              sessionId: it.sessionId,
              targetGroupId: it.targetGroupId || '',
              proposedGroupName: it.targetGroupId ? '' : (renamedNew[it.proposedGroupName] ?? it.proposedGroupName).trim(),
              reason: it.reason,
              confidence: it.confidence,
            }))
            const res = await postSmartOp({ action: 'apply_plan', items: payloadItems })
            if (Array.isArray(res?.groups)) applyGroups(res.groups, true)
            await refreshSmart(true)
            const appliedIds = res?.appliedSessionIds ?? []
            const createdGroupIds = res?.createdGroupIds ?? []
            if (appliedIds.length > 0) {
              notifyUndo(tf('organizeAppliedToast', { n: appliedIds.length }), async () => {
                await removeWithUndo(appliedIds)
                for (const gid of createdGroupIds) {
                  if (store.getSnapshot().groups.some(g => g.id === gid)) {
                    await op({ action: 'delete', groupId: gid }).catch(() => {})
                  }
                }
                await refreshSmart(true)
              })
            }
            onClose()
          } catch (err) {
            setError(err?.message ?? String(err))
          } finally {
            setApplying(false)
          }
        }

        if (!open) return null
        return h(Modal, {
          open: true,
          className: 'sgs-modal sgs-modal-wide',
          onClose,
          title: t('organizeTitle'),
          description: t('organizeDesc'),
          closeLabel: t('cancel'),
          footer: h(React.Fragment, null,
            h(Button, {
              size: 'sm', variant: 'ghost', disabled: loading || applying,
              icon: h(IconRefreshOutlineRegular, { size: 13 }),
              onClick: () => void runAnalyze(allowNewGroups),
            }, t('organizeReRun')),
            h('span', { className: 'sgs-spacer' }),
            h(Button, { variant: 'outline', onClick: onClose, disabled: applying }, t('cancel')),
            h(Button, {
              variant: 'primary', 'data-modal-autofocus': true,
              disabled: loading || applying || chosen.length === 0,
              onClick: () => void applySelected(),
            }, tf('organizeApply', { n: chosen.length }))),
        },
        h('div', { className: 'sgs-form' },
          h('div', { className: 'sgs-org-controls' },
            h(Switch, {
              checked: allowNewGroups,
              label: t('organizeAllowNew'),
              disabled: loading || applying,
              onChange: next => {
                const flag = Boolean(next)
                setAllowNewGroups(flag)
              },
            })),
          error ? h('p', { className: 'sgs-error', role: 'alert' }, error) : null,
          loading
            ? h('div', { className: 'sgs-loading', role: 'status' },
              h(StateDot, { state: 'ongoing', size: 14 }),
              h('span', null, t('organizing')))
            : buckets.length === 0
              ? h('p', { className: 'sgs-form-hint' }, t('organizeEmpty'))
              : h('div', { className: 'sgs-org-buckets' },
                buckets.map(bucket => {
                  const selectedCount = bucket.entries.filter(it => selected.has(it.sessionId)).length
                  const beforeCount = bucket.isNew ? 0 : (groupById.get(bucket.targetGroupId)?.sessionIds?.length ?? 0)
                  const afterCount = beforeCount + selectedCount
                  return h('div', { key: bucket.key, className: 'sgs-org-bucket' },
                    h('div', { className: 'sgs-org-bhead' },
                      h(Tag, { tone: bucket.isNew ? 'info' : 'neutral' },
                        bucket.isNew ? t('organizeNewGroupBadge') : t('organizeExistingBadge')),
                      bucket.isNew
                        ? h(Input, {
                          className: 'sgs-org-rename',
                          value: bucket.label,
                          maxLength: 80,
                          'aria-label': t('organizeEditNewName'),
                          onChange: e => setRenamedNew(prev => ({ ...prev, [bucket.proposedGroupName]: e.target.value })),
                        })
                        : h('strong', { className: 'sgs-org-bname', title: bucket.label }, bucket.label),
                      h('span', { className: 'sgs-org-bcount' },
                        `${beforeCount} → ${afterCount}`,
                        selectedCount > 0 ? h('span', { className: 'sgs-delta-add' }, ` (+${selectedCount})`) : null)),
                    h('div', { className: 'sgs-org-list' },
                      bucket.entries.map(entry => {
                        const s = list.byId[entry.sessionId]
                        const title = sessionTitle(s, entry.sessionId, entry.sessionTitle)
                        const context = dirName(s?.cwd) || (s?.updatedAt ? relativeTime(s.updatedAt, locale) : '')
                        const checked = selected.has(entry.sessionId)
                        return h('div', { key: entry.sessionId, className: 'sgs-org-item' },
                          h(Checkbox, {
                            checked,
                            label: h('span', { className: 'sgs-org-ititle', title }, context ? `${title} · ${context}` : title),
                            onChange: next => setSelected(prev => {
                              const copy = new Set(prev)
                              if (next) copy.add(entry.sessionId); else copy.delete(entry.sessionId)
                              return copy
                            }),
                          }),
                          entry.reason ? h('span', { className: 'sgs-org-reason' }, entry.reason) : null,
                          h(Tag, { tone: 'quiet' }, `${Math.round((entry.confidence ?? 0) * 100)}%`))
                      })))
                }))))
      }

      function SmartSettingsModal({ open, onClose }) {
        const [loading, setLoading] = React.useState(false)
        const [saving, setSaving] = React.useState(false)
        const [error, setError] = React.useState('')
        const [mode, setMode] = React.useState('manual')
        const [provider, setProvider] = React.useState('')
        const [model, setModel] = React.useState('')
        const [reasoningEffort, setReasoningEffort] = React.useState('')
        const [autoThreshold, setAutoThreshold] = React.useState(0.8)
        const [modelGroups, setModelGroups] = React.useState([])

        React.useEffect(() => {
          if (!open) return
          let alive = true
          setLoading(true)
          setError('')
          postSmartOp({ action: 'get_settings' })
            .then(data => {
              if (!alive) return
              const s = data?.settings ?? {}
              setMode(s.mode || 'manual')
              setProvider(s.provider || '')
              setModel(s.model || '')
              setReasoningEffort(s.reasoningEffort || '')
              setAutoThreshold(Number.isFinite(s.autoThreshold) ? s.autoThreshold : 0.8)
              setModelGroups(Array.isArray(data?.groups) ? data.groups : [])
            })
            .catch(err => { if (alive) setError(err?.message ?? String(err)) })
            .finally(() => { if (alive) setLoading(false) })
          return () => { alive = false }
        }, [open])

        const modelItems = React.useMemo(() => {
          const out = [{ id: '', label: t('modelFollowTitle') }]
          for (const grp of modelGroups) {
            for (const m of grp.models ?? []) {
              out.push({ id: `${grp.id}\0${m.id}`, label: `${grp.name || grp.id} / ${m.name || m.id}` })
            }
          }
          return out
        }, [modelGroups])

        const selectedModelObj = React.useMemo(() => {
          if (!provider || !model) return null
          return modelGroups.find(g => g.id === provider)?.models?.find(m => m.id === model) ?? null
        }, [modelGroups, provider, model])

        const efforts = selectedModelObj?.reasoning?.efforts ?? []
        const selectedEffort = efforts.find(e => e.id === reasoningEffort)
        const selectedRouteId = provider && model ? `${provider}\0${model}` : ''
        const selectedRouteLabel = modelItems.find(it => it.id === selectedRouteId)?.label
          ?? tf('unavailableValue', { value: `${provider} / ${model}` })

        const save = async () => {
          setSaving(true)
          setError('')
          try {
            await postSmartOp({ action: 'save_settings', mode, provider, model, reasoningEffort, autoThreshold })
            await refreshSmart(true)
            onClose()
          } catch (err) {
            setError(err?.message ?? String(err))
          } finally {
            setSaving(false)
          }
        }

        if (!open) return null
        const modeHint = mode === 'auto' ? t('modeHintAuto') : mode === 'suggest' ? t('modeHintSuggest') : t('modeHintManual')
        return h(Modal, {
          open: true,
          className: 'sgs-modal',
          onClose,
          title: t('settingsTitle'),
          description: t('settingsDesc'),
          closeLabel: t('cancel'),
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', onClick: onClose, disabled: saving }, t('cancel')),
            h(Button, { variant: 'primary', 'data-modal-autofocus': true, onClick: () => void save(), disabled: loading || saving }, saving ? t('saving') : t('save'))),
        },
        h('div', { className: 'sgs-form' },
          h('div', { className: 'sgs-field' },
            h('span', { className: 'sgs-field-lbl' }, t('modeLabel')),
            h('div', { className: 'sgs-match-bar', role: 'group', 'aria-label': t('modeLabel') },
              [['manual', 'modeManual'], ['suggest', 'modeSuggest'], ['auto', 'modeAuto']].map(([val, k]) => h('button', {
                key: val, type: 'button', className: 'sg-chip', 'aria-pressed': mode === val,
                onClick: () => setMode(val),
              }, t(k)))),
            h('p', { className: 'sgs-form-hint' }, modeHint)),
          h('div', { className: 'sgs-field' },
            h('span', { className: 'sgs-field-lbl' }, t('modelLabel')),
            h(OptionMenu, {
              value: selectedRouteId,
              label: selectedRouteLabel,
              ariaLabel: t('modelLabel'),
              items: modelItems,
              disabled: loading,
              onSelect: val => {
                if (!val) { setProvider(''); setModel(''); setReasoningEffort(''); return }
                const [p, m] = val.split('\0')
                setProvider(p || '')
                setModel(m || '')
                setReasoningEffort('')
              },
            })),
          efforts.length > 0 || reasoningEffort ? h('div', { className: 'sgs-field' },
            h('span', { className: 'sgs-field-lbl' }, t('effortLabel')),
            h(OptionMenu, {
              value: reasoningEffort,
              label: !reasoningEffort ? t('effortDefault')
                : selectedEffort ? selectedEffort.name || selectedEffort.id : tf('unavailableValue', { value: reasoningEffort }),
              ariaLabel: t('effortLabel'),
              items: [{ id: '', label: t('effortDefault') }, ...efforts.map(e => ({ id: e.id, label: e.name || e.id }))],
              onSelect: val => setReasoningEffort(val || ''),
            })) : null,
          mode === 'auto' ? h('div', { className: 'sgs-field' },
            h('span', { className: 'sgs-field-lbl' }, `${t('thresholdLabel')} · ${Math.round(autoThreshold * 100)}%`),
            h('div', { className: 'sgs-match-bar', role: 'group', 'aria-label': t('thresholdLabel') },
              [0.7, 0.8, 0.9].map(th => h('button', {
                key: th, type: 'button', className: 'sg-chip', 'aria-pressed': Math.abs(autoThreshold - th) < 0.01,
                onClick: () => setAutoThreshold(th),
              }, `${Math.round(th * 100)}%`)))) : null,
          error ? h('p', { className: 'sgs-error', role: 'alert' }, error) : null))
      }

      function SmartGroupWorkspace({ group, index, groups, list, statuses, locale, smart, taskBySession, onEditRules }) {
        const [refreshing, setRefreshing] = React.useState(false)

        const matchedIds = React.useMemo(() => {
          const raw = smart?.matchesByGroup?.[group.id] ?? []
          return raw
            .filter(id => Boolean(list.byId[id]))
            .toSorted((a, b) => (list.byId[b]?.updatedAt ?? 0) - (list.byId[a]?.updatedAt ?? 0))
        }, [smart, group.id, list.byId])

        const unavailable = smart?.unavailableByGroup?.[group.id] ?? []
        const { query, setQuery, reset, controls, filtered, hasFilters } =
          useMemberFilters(matchedIds, list, statuses, taskBySession)

        const handleRefresh = async () => {
          setRefreshing(true)
          try { await refreshSmart(true) } finally { setRefreshing(false) }
        }

        return h('div', { className: 'sg-stack' },
          h('section', { className: 'sg-hero' },
            h('div', { className: 'sg-hero-top' },
              h('div', { className: 'sg-hero-title' },
                h('div', { className: 'sgs-title-row' },
                  h(IconSparkleRegular, { size: 16 }),
                  h('h2', null, group.name)),
                group.description ? h('p', { className: 'sg-note' }, group.description) : null,
                h('div', { className: 'sg-pills' },
                  h(Tag, { tone: 'info' }, countLabel(matchedIds.length)),
                  h(Tag, { tone: 'outline' }, group.ruleMatch === 'any' ? t('matchAny') : t('matchAll')))),
              h('div', { className: 'sg-hero-actions' },
                h(Button, {
                  size: 'sm', variant: 'outline',
                  icon: h(IconSlidersTwoOutlineRegular, { size: 13 }),
                  onClick: () => onEditRules(group),
                }, t('editRules')),
                h(Button, {
                  size: 'sm', variant: 'ghost', disabled: refreshing,
                  icon: h(IconRefreshOutlineRegular, { size: 13 }),
                  title: t('refreshSmart'), 'aria-label': t('refreshSmart'),
                  onClick: () => void handleRefresh(),
                }),
                h(Button, {
                  size: 'sm', variant: 'ghost',
                  icon: h(IconChevronUpOutlineRegular, { size: 13 }),
                  disabled: index === 0,
                  'aria-label': 'Move up',
                  onClick: () => void op({ action: 'move_group', groupId: group.id, beforeGroupId: groups[index - 1]?.id }).catch(() => {}),
                }),
                h(Button, {
                  size: 'sm', variant: 'ghost',
                  icon: h(IconChevronDownOutlineRegular, { size: 13 }),
                  disabled: index === groups.length - 1,
                  'aria-label': 'Move down',
                  onClick: () => void op({ action: 'move_group', groupId: group.id, beforeGroupId: groups[index + 2]?.id }).catch(() => {}),
                }),
                h(Button, {
                  size: 'sm', variant: 'ghost', className: 'sg-danger-text',
                  icon: h(IconTrashOutlineRegular, { size: 13 }),
                  'aria-label': 'Delete',
                  onClick: () => store.setView({ pendingDelete: group }),
                }))),
            h('div', { className: 'sgs-rule-chips' },
              (group.rules ?? []).map((expr, i) => {
                const parsed = parseExprClient(expr)
                const def = smart?.fieldDefs?.find(d => d.key === parsed.field)
                const choices = def ? ruleChoices(def, smart?.catalog) : []
                const values = parsed.op === 'in' ? splitValues(parsed.value) : [parsed.value]
                const valLabel = values.map(v => choices.find(c => c.id === v)?.label ?? v).join(', ')
                return h(Tag, { key: `${expr}-${i}`, tone: 'quiet' }, `${fieldLabel(parsed.field)} ${opLabel(parsed.op)} ${valLabel}`)
              }))),

          unavailable.length > 0 ? h('div', { className: 'sg-banner', role: 'status' },
            h(IconWarningTriangleOutlineRegular, { size: 14 }),
            h('span', { className: 'sg-banner-text' }, tf('unavailableBanner', { list: unavailable.map(nsLabel).join(', ') }))) : null,

          matchedIds.length > 0 || hasFilters ? h('div', { className: 'sg-bar' },
            h(Input, {
              type: 'search', className: 'sg-bar-search',
              icon: h(IconSearchOutlineRegular, { size: 14 }),
              value: query,
              placeholder: t('filterSmart'),
              'aria-label': t('filterSmart'),
              onChange: e => setQuery(e.target.value),
            }), controls) : null,

          matchedIds.length === 0
            ? h('div', { className: 'sg-empty' },
              h(IconSparkleRegular, { size: 22 }),
              h('p', null, t('smartEmpty')),
              h('p', { className: 'sg-note' }, t('smartEmptyHint')))
            : filtered.length === 0
              ? h('div', { className: 'sg-empty' },
                h('p', null, t('noFilterMatches')),
                h(Button, { size: 'sm', variant: 'ghost', onClick: reset }, t('resetFilters')))
              : h('div', { className: 'sg-list' },
                filtered.map(id => {
                  const s = list.byId[id]
                  const st = statuses.get(id)
                  const title = sessionTitle(s, id)
                  const dir = dirName(s?.cwd)
                  const pendingKind = pendingKindOf(st)
                  const running = Boolean(st?.running ?? s?.running)
                  const task = taskBySession?.get(id) ?? null
                  const failed = isFailedSession(st, task)
                  const facets = smart?.facetsBySession?.[id] ?? null
                  return h('div', {
                    key: id, className: 'sg-row', role: 'button', tabIndex: 0, title,
                    onClick: () => ctx.uiWorkspace.openSession(id),
                    onKeyDown: e => { if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); ctx.uiWorkspace.openSession(id) } },
                  },
                  h('span', { className: 'sg-lead' }, statusDot(failed, pendingKind, running)),
                  h('div', { className: 'sg-row-body' },
                    h('div', { className: 'sg-row-top' },
                      h('span', { className: 'sg-rtitle' }, title),
                      task ? h(TaskLink, { task }) : null,
                      statusTag(failed, pendingKind),
                      h(FacetBadges, { facets }),
                      dir ? h(Tag, { tone: 'quiet' }, dir) : null),
                    s?.updatedAt ? h('div', { className: 'sg-row-sub' }, relativeTime(s.updatedAt, locale)) : null))
                })))
      }

      function SmartHeaderActions({ onNewSmart, onOpenSettings }) {
        return h(React.Fragment, null,
          h(Button, {
            size: 'sm', variant: 'outline',
            icon: h(IconSparkleRegular, { size: 13 }),
            onClick: onNewSmart,
          }, t('newSmartView')),
          h(Button, {
            size: 'sm', variant: 'ghost',
            icon: h(IconSettingsOutlineRegular, { size: 14 }),
            title: t('smartSettings'), 'aria-label': t('smartSettings'),
            onClick: onOpenSettings,
          }))
      }

      function ManualGroupMeta({ group, onEditMeta }) {
        return h('div', { className: 'sgs-meta-strip' },
          group.description ? h('span', { className: 'sg-note sgs-meta-desc' }, group.description) : null,
          group.autoAssign ? h(Tag, { tone: 'info' }, t('badgeAuto')) : null,
          h(Button, {
            size: 'sm', variant: 'ghost',
            icon: h(IconSlidersTwoOutlineRegular, { size: 12 }),
            onClick: () => onEditMeta(group),
          }, t('editGroupMeta')))
      }

      function UngroupedSmartBar({ ungroupedCount, smart, onOrganize, onReviewSuggestions, onDismissAll }) {
        const pending = React.useMemo(
          () => (smart?.suggestions ?? []).filter(s => s.targetGroupId || s.proposedGroupName),
          [smart?.suggestions],
        )
        const [confirmOpen, setConfirmOpen] = React.useState(false)
        const [applying, setApplying] = React.useState(false)
        const [applyError, setApplyError] = React.useState('')

        const deltaRows = React.useMemo(() => {
          if (!confirmOpen) return []
          const groups = store.getSnapshot().groups ?? []
          const groupById = new Map(groups.map(g => [g.id, g]))
          const buckets = new Map()
          for (const item of pending) {
            const key = item.targetGroupId ? `ex:${item.targetGroupId}` : `new:${item.proposedGroupName}`
            if (!buckets.has(key)) {
              const existing = item.targetGroupId ? groupById.get(item.targetGroupId) : null
              buckets.set(key, {
                key,
                isNew: !item.targetGroupId,
                label: item.targetGroupId ? (existing?.name ?? missingGroup(item.targetGroupId)) : item.proposedGroupName,
                before: existing?.sessionIds?.length ?? 0,
                added: 0,
              })
            }
            buckets.get(key).added += 1
          }
          return [...buckets.values()]
        }, [confirmOpen, pending])

        const confirmApplyAll = async () => {
          if (pending.length === 0 || applying) return
          setApplying(true)
          setApplyError('')
          try {
            const payloadItems = pending.map(it => ({
              sessionId: it.sessionId,
              targetGroupId: it.targetGroupId || '',
              proposedGroupName: it.targetGroupId ? '' : (it.proposedGroupName || '').trim(),
              reason: it.reason,
              confidence: it.confidence,
            }))
            const res = await postSmartOp({ action: 'apply_plan', items: payloadItems })
            if (Array.isArray(res?.groups)) applyGroups(res.groups, true)
            await refreshSmart(true)
            const appliedIds = res?.appliedSessionIds ?? []
            const createdGroupIds = res?.createdGroupIds ?? []
            if (appliedIds.length > 0) {
              notifyUndo(tf('organizeAppliedToast', { n: appliedIds.length }), async () => {
                await removeWithUndo(appliedIds)
                for (const gid of createdGroupIds) {
                  if (store.getSnapshot().groups.some(g => g.id === gid)) {
                    await op({ action: 'delete', groupId: gid }).catch(() => {})
                  }
                }
                await refreshSmart(true)
              })
            }
            setConfirmOpen(false)
          } catch (err) {
            setApplyError(err?.message ?? String(err))
          } finally {
            setApplying(false)
          }
        }

        if (ungroupedCount === 0 && pending.length === 0) return null
        return h('div', { className: 'sgs-ungrouped-bar' },
          pending.length > 0 ? h('div', { className: 'sgs-sug-banner', role: 'status' },
            h(IconSparkleRegular, { size: 14 }),
            h('span', { className: 'sgs-sug-text' }, tf('bannerSuggestions', { n: pending.length })),
            h('div', { className: 'sgs-sug-actions' },
              h(Button, { size: 'sm', variant: 'outline', onClick: () => onReviewSuggestions(pending) }, t('bannerReview')),
              h(Button, { size: 'sm', variant: 'primary', icon: h(IconCheckOutlineRegular, { size: 12 }), onClick: () => { setApplyError(''); setConfirmOpen(true) } }, t('bannerApplyAll')),
              h(Button, { size: 'sm', variant: 'ghost', icon: h(IconCloseOutlineRegular, { size: 12 }), 'aria-label': t('bannerDismiss'), title: t('bannerDismiss'), onClick: () => void onDismissAll() }))) : null,
          ungroupedCount > 0 ? h('div', { className: 'sgs-org-trigger' },
            h(Button, {
              size: 'sm', variant: 'outline',
              icon: h(IconSparkleRegular, { size: 13 }),
              onClick: () => onOrganize(),
            }, t('organizeBtn'))) : null,
          confirmOpen ? h(Modal, {
            open: true,
            className: 'sgs-modal',
            onClose: () => { if (!applying) setConfirmOpen(false) },
            title: tf('applyAllConfirmTitle', { n: pending.length }),
            description: t('applyAllConfirmDesc'),
            closeLabel: t('cancel'),
            footer: h(React.Fragment, null,
              h(Button, { variant: 'outline', disabled: applying, onClick: () => setConfirmOpen(false) }, t('cancel')),
              h(Button, { variant: 'primary', 'data-modal-autofocus': true, disabled: applying || pending.length === 0, onClick: () => void confirmApplyAll() }, tf('applyAllConfirmAction', { n: pending.length }))),
          },
          h('div', { className: 'sgs-form' },
            h('div', { className: 'sgs-delta-list' },
              deltaRows.map(row => h('div', { key: row.key, className: 'sgs-delta-row' },
                h(Tag, { tone: row.isNew ? 'info' : 'neutral' },
                  row.isNew ? t('organizeNewGroupBadge') : t('organizeExistingBadge')),
                h('strong', { className: 'sgs-org-bname', title: row.label }, row.label),
                h('span', { className: 'sgs-org-bcount' },
                  row.isNew
                    ? h('span', { className: 'sgs-delta-add' }, tf('applyAllDelta', { n: row.added }))
                    : h(React.Fragment, null,
                      `${row.before} → ${row.before + row.added} `,
                      h('span', { className: 'sgs-delta-add' }, `(+${row.added})`)))))),
            applyError ? h('p', { className: 'sgs-error', role: 'alert' }, applyError) : null)) : null)
      }

      return {
        t,
        SmartHeaderActions,
        SmartGroupWorkspace,
        ManualGroupMeta,
        UngroupedSmartBar,
        AiOriginBadge,
        SmartRuleModal,
        ManualGroupEditModal,
        OrganizeModal,
        SmartSettingsModal,
      }
    }

    return { createSmartModule }
  },
  meta: () => ({
    stylesheets: {
      'client.smart.css': {
        text: () => `
.sgs-modal{width:min(560px,100%);max-height:100%}
.sgs-modal-wide{width:min(680px,100%);max-height:100%}
.sgs-form{display:flex;flex-direction:column;gap:12px}
.sgs-field{display:flex;flex-direction:column;gap:6px}
.sgs-field-lbl{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.sgs-form-hint{margin:0;font-size:12px;color:var(--dsw-alias-label-tertiary);line-height:1.45}
.sgs-error{margin:0;font-size:12px;color:var(--dsw-alias-state-error-primary)}
.sgs-preset-row{display:flex;flex-direction:column;gap:6px}
.sgs-preset-chips{display:flex;flex-wrap:wrap;gap:6px}
.sgs-match-bar{display:flex;flex-wrap:wrap;gap:6px}
.sgs-seg{display:inline-flex;align-items:center;gap:2px;padding:3px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-1);align-self:flex-start;max-width:100%;flex-wrap:wrap}
.sgs-seg-btn{height:28px;padding:0 12px;border:.5px solid transparent;border-radius:var(--dsw-radius-sm,7px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;font-weight:500;cursor:pointer;transition:background-color .15s,color .15s,border-color .15s}
.sgs-seg-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
@media (hover:hover){.sgs-seg-btn:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}}
.sgs-seg-btn[aria-pressed=true]{background:var(--dsw-alias-bg-base);border-color:var(--dsw-alias-border-l3,var(--dsw-alias-border-l2));color:var(--dsw-alias-label-primary);box-shadow:0 1px 2px rgba(0,0,0,.08)}
body[data-ds-dark-theme] .sgs-seg-btn[aria-pressed=true]{background:var(--dsw-specific-sidebar-nav-item-active)}
.sgs-rules-list{display:flex;flex-direction:column;gap:8px}
.sgs-rule-row{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(88px,.75fr) minmax(0,1.25fr) auto;align-items:center;gap:6px}
.sgs-rule-row>*:not(:last-child){min-width:0;width:100%}
.sgs-opt-btn{max-width:210px;min-width:0;display:inline-flex;align-items:center;gap:6px}
.sgs-rule-row .sgs-opt-btn{width:100%;max-width:none;justify-content:space-between}
.sgs-opt-lbl{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sgs-opt-chev{flex:0 0 auto;display:inline-flex;color:var(--dsw-alias-label-tertiary)}
.sgs-val-input{flex:1 1 130px;min-width:0;width:100%}
.sgs-rule-set [aria-expanded=true] .sgs-opt-chev{transform:rotate(180deg)}
.sgs-rule-set>div{display:grid;gap:6px;max-height:180px;overflow:auto;padding:6px;overflow-wrap:anywhere}
.sgs-add-rule{align-self:flex-start}
@media (max-width:520px){.sgs-rule-row{grid-template-columns:minmax(0,1fr) minmax(0,1fr) auto}.sgs-rule-row>:nth-child(3){grid-column:1/3}}
@media (pointer:coarse){.sgs-seg-btn{min-height:36px}}
@media (prefers-reduced-motion:reduce){.sgs-seg-btn{transition:none}}
.sgs-switch-row{display:flex;flex-direction:column;gap:4px}
.sgs-title-row{display:flex;align-items:center;gap:6px;min-width:0}
.sgs-rule-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.sgs-meta-strip{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin-top:6px}
.sgs-meta-desc{min-width:0;flex:1 1 180px}
.sgs-ai-pill{display:inline-flex;align-items:center;gap:3px;padding:1px 6px;border-radius:999px;font-size:11px;font-weight:500;color:var(--dsw-alias-label-secondary);border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);flex:0 0 auto}
.sgs-ungrouped-bar{display:flex;flex-direction:column;gap:8px}
.sgs-sug-banner{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border-radius:10px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);font-size:13px}
.sgs-sug-text{flex:1 1 160px;min-width:0}
.sgs-sug-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.sgs-org-trigger{display:flex;justify-content:flex-end}
.sgs-org-controls{display:flex;align-items:center;justify-content:space-between;gap:8px}
.sgs-loading{display:flex;align-items:center;gap:8px;padding:16px 4px;font-size:13px;color:var(--dsw-alias-label-secondary)}
.sgs-org-buckets{display:flex;flex-direction:column;gap:10px;max-height:360px;overflow-y:auto;padding-right:2px}
.sgs-org-bucket{display:flex;flex-direction:column;gap:6px;padding:10px;border-radius:10px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1)}
.sgs-org-bhead{display:flex;align-items:center;gap:8px;min-width:0}
.sgs-org-bname{font-size:13px;font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sgs-org-rename{flex:1 1 140px;min-width:100px}
.sgs-org-bcount{margin-left:auto;font-size:12px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;white-space:nowrap}
.sgs-delta-add{color:var(--dsw-alias-state-success-primary);font-weight:500}
.sgs-delta-rem{color:var(--dsw-alias-state-error-primary);font-weight:500}
.sgs-delta-list{display:flex;flex-direction:column;gap:6px;max-height:260px;overflow-y:auto}
.sgs-delta-row{display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:var(--dsw-radius-md,10px);border:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);min-width:0}
.sgs-preview-box{display:flex;flex-direction:column;gap:8px;padding:10px 12px;border-radius:var(--dsw-radius-md,10px);border:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1)}
.sgs-preview-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;line-height:18px}
.sgs-preview-summary{font-weight:500;color:var(--dsw-alias-label-primary);font-variant-numeric:tabular-nums}
.sgs-preview-counts{display:inline-flex;align-items:center;gap:6px;margin-left:auto;font-variant-numeric:tabular-nums}
.sgs-preview-badges{display:flex;flex-wrap:wrap;gap:5px;max-height:110px;overflow-y:auto}
.sgs-org-list{display:flex;flex-direction:column;gap:6px}
.sgs-org-item{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:13px}
.sgs-org-ititle{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sgs-org-reason{font-size:12px;color:var(--dsw-alias-label-tertiary);flex:1 1 140px;min-width:0}
.sgs-spacer{flex:1 1 auto}
`,
      },
    },
  }),
})
