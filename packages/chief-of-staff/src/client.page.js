window.__ModuleLoader__.load({
  id: 'dsh-chief-of-staff',
  chunk: 'client.page.js',
  factory(require) {
    const React = require('react')
    const {
      Button, Checkbox, Input, MarkdownText, Menu, Modal, SegmentedTabs, StateDot, Switch, Tag,
      IconChevronDownOutlineRegular, IconClockOutlineRegular, IconCloseOutlineRegular,
      IconEditOutlineRegular, IconEllipsisOutlineRegular, IconPlusOutlineRegular,
      IconSparkleRegular, IconTrashOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const PAGE_NS = 'chief-of-staff-page'
    const DESK_COLORS = ['#6366f1', '#0284c7', '#ca8a04', '#059669', '#dc2626', '#9333ea', '#ea580c', '#0d9488']

    const PAGE_COPY = {
      en: {
        empT: 'All quiet in this desk',
        empH: 'No blocked tasks, active runs, or unread updates.',
        chat: 'Open Desk Chat',
        editD: 'Edit Desk',
        delD: 'Delete Desk',
        active: 'On Duty',
        sc_all: 'Global Catch-all',
        sc_projects: 'Bound Projects',
        sc_standalone: 'Standalone Domain',
        sch_all: 'Handles projects not claimed by other desks.',
        sch_projects: 'Owns selected Task Board projects.',
        sch_standalone: 'Independent domain without a code repo.',
        dkDmA: 'Mark all read',
        inbT: 'Unread Updates',
        inbH: 'Send to the desk chat for triage, or mark read.',
        kAt: 'Attention',
        kRn: 'Running',
        kRt: 'Review',
        kUn: 'Unread',
        tOv: 'Overview',
        tWk: 'Wiki',
        tSt: 'Settings & Shifts',
        tLbl: 'Desk sections',
        wkIdx: 'Index',
        wkLt: 'Tidy-up Preview',
        wkBk: 'Back to Page',
        wkEmp: 'No Wiki content yet.',
        start: 'Start Desk Chat',
        focT: 'Focus & Scope',
        fpL: 'Focus Prompt',
        fpP: 'Domain persona, rules, and review bar...',
        skL: 'Preferred Skills (comma-separated)',
        skP: 'e.g. grok_search, humanizer',
        dnL: 'Desk Name',
        dnP: 'e.g. new-api, Content Ops',
        dcL: 'Color',
        dsL: 'Scope',
        dwL: 'Working Directory (optional)',
        dwP: 'Leave blank to isolate under desk folder',
        prL: 'Bound Projects',
        claim: '(owned by {name})',
        acP: 'Create dedicated Task Board project',
        noFoc: 'No custom focus prompt.',
        dutT: 'Duty & Automation',
        dutL: 'Active Duty',
        dutH: 'Pause to mute background relays and alerts.',
        polL: 'Background Relay',
        polH: 'When worker updates auto-wake the desk chat.',
        pol_passive_plus_urgent: 'Urgent / watched single-turn relay',
        pol_passive_only: 'Silent inbox only (no auto-wake)',
        pol_active_relay: 'Active single-turn relay (NO_REPLY)',
        depL: 'Max Dispatch Depth',
        depH: 'Host-enforced limit on nested dispatches.',
        schL: 'Scheduled Jobs',
        schH: 'Register Wiki tidy-up ({cron}) or patrol.',
        rLint: 'Wiki Tidy-up',
        rPat: 'Desk Patrol',
        hist: 'Previous Shifts',
        shLat: 'Previous shift',
        shOld: 'Shift #{n}',
        mdCp: 'Copy',
        mdCpd: 'Copied',
        mdFn: 'Footnotes',
        save: 'Save',
        create: 'Create Desk',
        okSv: 'Settings saved.',
        okCr: 'Created "{name}".',
        okDl: 'Desk deleted.',
        okSc: 'Schedule registered.',
      },
      zh: {
        empT: '当前席位一切正常',
        empH: '没有阻塞任务、运行中会话或待读动态。',
        chat: '进入总控对话',
        editD: '编辑席位',
        delD: '删除席位',
        active: '值班中',
        sc_all: '全局兜底',
        sc_projects: '绑定项目',
        sc_standalone: '独立领域',
        sch_all: '承接未被其他席位认领的全部项目。',
        sch_projects: '独占负责所选看板项目的调度与复盘。',
        sch_standalone: '不依赖代码仓的独立工作区与知识库。',
        dkDmA: '全部标为已读',
        inbT: '待读动态',
        inbH: '可发给总控对话汇总决策，或直接标为已读。',
        kAt: '待处理',
        kRn: '执行中',
        kRt: '待验收',
        kUn: '待读动态',
        tOv: '态势',
        tWk: 'Wiki 知识',
        tSt: '配置与班次',
        tLbl: '席位视图切换',
        wkIdx: '总览索引',
        wkLt: '整理预览',
        wkBk: '返回文档',
        wkEmp: '当前席位 Wiki 暂无记录。',
        start: '启动总控对话',
        focT: '职责范围与领域指南',
        fpL: '专属领域提示词',
        fpP: '填写该席位的领域规范、风格或验收标准…',
        skL: '偏好技能 / 工具（逗号分隔）',
        skP: '例：grok_search, humanizer',
        dnL: '席位名称',
        dnP: '例：new-api、内容运营',
        dcL: '标识色',
        dsL: '职责范围',
        dwL: '工作目录（可选）',
        dwP: '留空则隔离到席位独立目录',
        prL: '绑定项目',
        claim: '（归属「{name}」）',
        acP: '自动创建专属看板项目',
        noFoc: '尚未配置专属领域提示词。',
        dutT: '值班与自动化',
        dutL: '启用值班',
        dutH: '暂停后将静音后台自动唤醒与告警角标。',
        polL: '后台汇报策略',
        polH: '控制任务进展是否自动唤醒总控对话。',
        pol_passive_plus_urgent: '仅阻塞或重点盯梢时汇报（推荐）',
        pol_passive_only: '纯静默入队（不自动唤醒）',
        pol_active_relay: '主动单轮汇报（支持 NO_REPLY）',
        depL: '最大派发深度',
        depH: '宿主强制限制的递归派发上限。',
        schL: '定时任务',
        schH: '注册 Wiki 整理（{cron}）或例行巡检。',
        rLint: '注册 Wiki 整理',
        rPat: '注册席位巡检',
        hist: '历史班次',
        shLat: '上次班次',
        shOld: '历史班次 #{n}',
        mdCp: '复制',
        mdCpd: '已复制',
        mdFn: '脚注',
        save: '保存',
        create: '创建席位',
        okSv: '设置已保存。',
        okCr: '已创建「{name}」。',
        okDl: '席位已删除。',
        okSc: '定时任务已注册。',
      },
    }

    const shortSid = s => {
      const str = String(s || '')
      return str.length <= 20 ? str : `${str.slice(0, 15)}…${str.slice(-4)}`
    }

    const markdownLabels = tr => ({ code: { copyLabel: tr('mdCp'), copiedLabel: tr('mdCpd') }, footnotes: tr('mdFn') })

    function createDeskMainPage(api) {
      api.registerPageLocale(PAGE_NS, PAGE_COPY)
      const tPage = api.bindPageLocale(PAGE_NS)
      const {
        t: tCore, tf, trLookup, stageLabel, inboxTitle, inboxDetail, reviewDetail, retroDetail,
        wrapTip, colorDot, isFn, isStr, IconCompass, IconShift, IconBoardMini,
        useSlice, useRowContextMenu, CosToastHost, findViewById, deskBoardTarget,
        setSnap, refresh, fetchJson, enterActivePanel, toastOk, toastErr,
        openSession, openBoard, openBoardTask, openBoardRoutine, openItemTarget,
        openDeskChat, triggerShift, syncInbox, triggerRetro, togglePauseDesk,
      } = api
      const t = key => {
        const v = tPage(key)
        return v === key ? tCore(key) : v
      }
      const btn = (p, ...c) => h(Button, { size: 'sm', ...p }, ...c)

      function DeskEditorModal({ mode, desk, state, onClose, onSaved }) {
        const isEdit = mode === 'edit' && Boolean(desk)
        const [name, setName] = React.useState(isEdit ? desk.name : '')
        const [color, setColor] = React.useState(isEdit ? desk.color : DESK_COLORS[state.desks.length % DESK_COLORS.length])
        const [scope, setScope] = React.useState(isEdit ? desk.scope : 'standalone')
        const [scopeOpen, setScopeOpen] = React.useState(false)
        const [projectIds, setProjectIds] = React.useState(isEdit ? [...(desk.projectIds ?? [])] : [])
        const [autoCreateProject, setAutoCreateProject] = React.useState(!isEdit)
        const [cwd, setCwd] = React.useState(isEdit ? (desk.cwd ?? '') : '')
        const [focusPrompt, setFocusPrompt] = React.useState(isEdit ? (desk.focusPrompt ?? '') : '')
        const [skillsRaw, setSkillsRaw] = React.useState(isEdit ? (desk.skillsHint ?? []).join(', ') : '')
        const [confirmDel, setConfirmDel] = React.useState(false)
        const [busy, setBusy] = React.useState(false)
        const [errMsg, setErrMsg] = React.useState('')

        const toggleProj = pid => setProjectIds(prev => (prev.includes(pid) ? prev.filter(x => x !== pid) : [...prev, pid]))

        const submit = async e => {
          e?.preventDefault?.()
          if (!name.trim() || busy) return
          setBusy(true)
          setErrMsg('')
          try {
            const skillsHint = skillsRaw.split(',').map(s => s.trim()).filter(Boolean)
            const hasTransfer = scope === 'projects' && projectIds.some(pid => {
              const claim = state.projectClaimMap?.[pid]
              return claim && (!isEdit || claim.deskId !== desk.id)
            })
            const body = {
              action: isEdit ? 'update' : 'create',
              ...(isEdit ? { deskId: desk.id } : {}),
              name: name.trim(), color, scope,
              projectIds: scope === 'projects' ? projectIds : [],
              transferOwnership: hasTransfer,
              ...(!isEdit && scope === 'standalone' ? { autoCreateProject } : {}),
              cwd: cwd.trim() || null, focusPrompt: focusPrompt.trim(), skillsHint,
            }
            const res = await fetchJson('/chief-of-staff/desks', { method: 'POST', body })
            await refresh()
            toastOk(isEdit ? t('okSv') : tf(t, 'okCr', { name: res.desk?.name || name.trim() }))
            onSaved(res.desk?.id ?? desk?.id ?? null)
            onClose()
          } catch (err) {
            setErrMsg(err?.message ?? String(err))
          } finally {
            setBusy(false)
          }
        }

        const removeDesk = async () => {
          if (!isEdit || busy) return
          if (!confirmDel) { setConfirmDel(true); return }
          setBusy(true)
          try {
            await fetchJson('/chief-of-staff/desks', { method: 'POST', body: { action: 'delete', deskId: desk.id } })
            await refresh()
            toastOk(t('okDl'))
            onSaved(null)
            onClose()
          } catch (err) {
            setErrMsg(err?.message ?? String(err))
          } finally {
            setBusy(false)
          }
        }

        return h(Modal, {
          open: true, onClose: () => { if (!busy) onClose() },
          title: isEdit ? `${t('editD')} · ${desk.name}` : t('newD'),
          closeLabel: t('cancel'), className: 'cos-md-dlg',
          footer: h('div', { className: 'cos-mf' },
            isEdit && state.desks.length > 1
              ? btn({ variant: confirmDel ? 'primary' : 'ghost', className: confirmDel ? 'cos-db' : 'cos-dg', disabled: busy, onClick: () => void removeDesk() },
                h(IconTrashOutlineRegular, { size: 14 }), confirmDel ? t('delOk') : t('delD'))
              : h('span', null),
            h('div', { className: 'cos-mfr' },
              btn({ variant: 'outline', disabled: busy, onClick: onClose }, t('cancel')),
              btn({ variant: 'primary', disabled: busy || !name.trim(), onClick: () => void submit() }, isEdit ? t('save') : t('create')))),
        },
        h('form', { className: 'cos-fm', onSubmit: submit },
          errMsg ? h('div', { className: 'cos-er', role: 'alert' }, errMsg) : null,
          h('div', { className: 'cos-fd' },
            h('label', { className: 'cos-lb', htmlFor: 'cos-ed-name' }, t('dnL')),
            h(Input, { id: 'cos-ed-name', value: name, placeholder: t('dnP'), 'data-modal-autofocus': true, onChange: e => setName(e.target.value) })),
          h('div', { className: 'cos-fr' },
            h('div', { className: 'cos-fd cos-gw' },
              h('span', { className: 'cos-lb' }, t('dsL')),
              h(Menu, {
                open: scopeOpen, onClose: () => setScopeOpen(false), portal: true, dense: true, selectedId: scope,
                anchor: btn({ variant: 'outline', className: 'cos-sb', onClick: () => setScopeOpen(v => !v) }, h('span', null, t(`sc_${scope}`)), h(IconChevronDownOutlineRegular, { size: 13 })),
                items: ['standalone', 'projects', 'all'].map(sc => ({ id: sc, label: t(`sc_${sc}`) })),
                onSelect: id => { setScopeOpen(false); setScope(id) },
              }),
              h('span', { className: 'cos-ht2' }, t(`sch_${scope}`))),
            h('div', { className: 'cos-fd' },
              h('span', { className: 'cos-lb' }, t('dcL')),
              h('div', { className: 'cos-sws' }, DESK_COLORS.map(c =>
                h('button', { key: c, type: 'button', className: 'cos-swc', style: { background: c }, 'aria-pressed': color === c, 'aria-label': c, onClick: () => setColor(c) }))))),
          scope === 'projects' && state.allBoardProjects.length > 0 ? h('div', { className: 'cos-fd' },
            h('span', { className: 'cos-lb' }, t('prL')),
            h('div', { className: 'cos-pl' }, state.allBoardProjects.map(p => {
              const claim = state.projectClaimMap?.[p.id]
              const other = claim && (!isEdit || claim.deskId !== desk.id) ? claim : null
              return h(Checkbox, { key: p.id, checked: projectIds.includes(p.id), onChange: () => toggleProj(p.id), label: `${p.key} · ${p.name}${other ? ` ${tf(t, 'claim', { name: other.deskName })}` : ''}` })
            }))) : null,
          !isEdit && scope === 'standalone' ? h(Checkbox, { checked: autoCreateProject, onChange: setAutoCreateProject, label: t('acP') }) : null,
          h('div', { className: 'cos-fd' },
            h('label', { className: 'cos-lb', htmlFor: 'cos-ed-cwd' }, t('dwL')),
            h(Input, { id: 'cos-ed-cwd', value: cwd, placeholder: t('dwP'), onChange: e => setCwd(e.target.value) })),
          h('div', { className: 'cos-fd' },
            h('label', { className: 'cos-lb', htmlFor: 'cos-ed-focus' }, t('fpL')),
            h('textarea', { id: 'cos-ed-focus', className: 'cos-ta', rows: 4, value: focusPrompt, placeholder: t('fpP'), onChange: e => setFocusPrompt(e.target.value) })),
          h('div', { className: 'cos-fd' },
            h('label', { className: 'cos-lb', htmlFor: 'cos-ed-skills' }, t('skL')),
            h(Input, { id: 'cos-ed-skills', value: skillsRaw, placeholder: t('skP'), onChange: e => setSkillsRaw(e.target.value) }))))
      }

      return function DeskMainPage() {
        const state = useSlice(s => ({
          busy: s.busy,
          defaultDeskId: s.defaultDeskId,
          desks: s.desks,
          allBoardProjects: s.allBoardProjects,
          allBoardStages: s.allBoardStages,
          projectClaimMap: s.projectClaimMap,
          selectedDeskId: s.selectedDeskId,
          pendingOpenModal: s.pendingOpenModal,
          pendingOpenTab: s.pendingOpenTab,
          pendingWikiPage: s.pendingWikiPage,
        }))
        const view = findViewById(state, state.selectedDeskId)
        const activeDeskId = view?.desk?.id ?? state.defaultDeskId
        const [activeTab, setActiveTab] = React.useState('overview')
        const [wikiPage, setWikiPage] = React.useState('index.md')
        const [wikiContent, setWikiContent] = React.useState('')
        const [wikiLintPreview, setWikiLintPreview] = React.useState('')
        const [moreOpen, setMoreOpen] = React.useState(false)
        const [policyOpen, setPolicyOpen] = React.useState(false)
        const [depthOpen, setDepthOpen] = React.useState(false)
        const [modalMode, setModalMode] = React.useState(null)
        const [saving, setSaving] = React.useState(false)
        const rowCtx = useRowContextMenu({
          tr: t,
          desk: view?.desk ?? null,
          busy: state.busy,
          defaultDeskId: state.defaultDeskId,
          allBoardStages: state.allBoardStages,
        })

        const prevDeskIdRef = React.useRef(activeDeskId)

        React.useEffect(() => { const leave = enterActivePanel(); void refresh(); return leave }, [])

        React.useEffect(() => {
          if (prevDeskIdRef.current !== activeDeskId) {
            prevDeskIdRef.current = activeDeskId
            setWikiLintPreview('')
            if (!state.pendingWikiPage) setWikiPage('index.md')
          }
        }, [activeDeskId, state.pendingWikiPage])

        React.useEffect(() => {
          if (!state.pendingOpenModal && !state.pendingOpenTab && !state.pendingWikiPage) return
          const patch = {}
          if (state.pendingOpenModal) { setModalMode(state.pendingOpenModal); patch.pendingOpenModal = null }
          if (state.pendingOpenTab) { setActiveTab(state.pendingOpenTab); patch.pendingOpenTab = null }
          if (state.pendingWikiPage) { setWikiPage(state.pendingWikiPage); setWikiLintPreview(''); patch.pendingWikiPage = null }
          setSnap(patch)
        }, [state.pendingOpenModal, state.pendingOpenTab, state.pendingWikiPage])

        React.useEffect(() => {
          if (!activeDeskId) return
          const body = wikiPage === 'index.md' ? { deskId: activeDeskId, action: 'index' } : { deskId: activeDeskId, action: 'read', page: wikiPage }
          void fetchJson('/chief-of-staff/wiki', { method: 'POST', body }).then(d => setWikiContent(d.content || '')).catch(() => {})
        }, [activeDeskId, wikiPage, view?.wiki?.rev])

        const runSaving = async fn => {
          if (!activeDeskId) return
          setSaving(true)
          try { await fn() } catch (err) { toastErr(err) } finally { setSaving(false) }
        }

        const updateSettings = patch => runSaving(async () => {
          await fetchJson('/chief-of-staff/settings', { method: 'POST', body: { deskId: activeDeskId, ...patch } })
          await refresh()
          toastOk(t('okSv'))
        })

        const previewLint = () => {
          if (wikiLintPreview) { setWikiLintPreview(''); return }
          void runSaving(async () => {
            const res = await fetchJson('/chief-of-staff/wiki', { method: 'POST', body: { deskId: activeDeskId, action: 'lint_preview' } })
            setWikiLintPreview(res.numberedIndex || '')
          })
        }

        const registerSchedule = action => runSaving(async () => {
          await fetchJson('/chief-of-staff/schedule', { method: 'POST', body: { deskId: activeDeskId, action } })
          toastOk(t('okSc'))
        })

        if (!view) {
          return h('main', { className: 'cos-pg', 'data-cos-desk': '' },
            h(CosToastHost, null),
            h('div', { className: 'cos-in' }, h('p', { className: 'cos-mt' }, t('sub'))))
        }

        const { desk, buckets, retroQueue, unconsumedInbox, wiki } = view
        const awaitingReview = buckets.awaitingReview ?? []
        const reviewRows = [...buckets.ready, ...awaitingReview]
        const boundProjects = state.allBoardProjects.filter(p => (desk.scope === 'projects' && desk.projectIds.includes(p.id)) || (desk.scope === 'standalone' && desk.defaultProjectId === p.id))
        const tabs = [
          { value: 'overview', label: t('tOv'), id: 'cos-t-ov', panelId: 'cos-p-ov' },
          { value: 'wiki', label: t('tWk'), id: 'cos-t-wk', panelId: 'cos-p-wk' },
          { value: 'settings', label: t('tSt'), id: 'cos-t-st', panelId: 'cos-p-st' },
        ]
        const hasLive = buckets.needsAttention.length + buckets.running.length + reviewRows.length + retroQueue.length + buckets.idleTasks.length + buckets.dueRoutines.length > 0

        const pageRow = ({ icon, title, sub, tip, onClick, onContextMenu, action, warn = false }) => h('div', {
          className: `cos-pr${warn ? ' is-w' : ''}`,
          ...(onContextMenu ? { onContextMenu } : {}),
          ...(tip ? { title: tip } : {}),
        },
        h(onClick ? 'button' : 'div', { ...(onClick ? { type: 'button', onClick } : {}), className: `cos-pr-b${onClick ? '' : ' is-s'}` },
          h('span', { className: 'cos-pr-i', 'aria-hidden': true }, icon),
          h('span', { className: 'cos-pr-m' }, h('span', { className: 'cos-pr-t' }, title), sub ? h('span', { className: 'cos-pr-s' }, sub) : null)),
        action ? h('div', { className: 'cos-pr-a' }, action) : null)

        const card = (title, body, right = null, cls = '') => h('div', { className: `cos-cd${cls ? ` ${cls}` : ''}` },
          h('div', { className: 'cos-cdh' }, isStr(title) ? h('h2', { className: 'cos-ch' }, title) : title, right),
          body)

        const deskTarget = deskBoardTarget(desk)
        const boardActBtn = r => (r?.taskId || r?.identifier
          ? wrapTip(t('opBd'), btn({ variant: 'ghost', className: 'cos-ib', 'aria-label': t('opBd'), onClick: () => openBoardTask(r) }, h(IconBoardMini, { size: 14 })), 'left')
          : null)
        const moreItems = [
          { id: 'pause', label: desk.paused ? t('resume') : t('pause'), icon: h(StateDot, { state: desk.paused ? 'done' : 'idle', size: 10 }) },
          { id: 'board', label: t('board'), icon: h(IconBoardMini, { size: 14 }) },
          { id: 'create', label: t('newD'), icon: h(IconPlusOutlineRegular, { size: 14 }) },
        ]
        const wikiPages = Array.isArray(wiki?.pages) && wiki.pages.length > 0 ? wiki.pages : ['index.md']
        const mdText = wikiContent || wiki?.preview || ''

        return h('main', { className: 'cos-pg', 'data-cos-desk': desk.id },
          h(CosToastHost, null),
          h('div', { className: 'cos-in' },
            state.desks.length > 1 ? h('nav', { className: 'cos-db-bar', 'data-cos-desk-bar': '', 'aria-label': t('panel') },
              h('div', { className: 'cos-dts' }, state.desks.map(v => {
                const b = v.buckets?.needsAttention?.length ?? 0
                return h('button', {
                  key: v.desk.id, type: 'button',
                  className: `cos-dtab${v.desk.id === desk.id ? ' is-a' : ''}${v.desk.paused ? ' is-p' : ''}`,
                  'data-desk-tab': v.desk.id, onClick: () => setSnap({ selectedDeskId: v.desk.id }),
                },
                colorDot(v.desk.color),
                h('span', { className: 'cos-dtab-l' }, v.desk.name),
                v.desk.paused ? h('span', { className: 'cos-tm' }, t('paused')) : (b > 0 ? h('span', { className: 'cos-tc' }, String(b)) : null))
              })),
              btn({ variant: 'ghost', 'data-cos-create-btn': '', onClick: () => setModalMode('create') }, h(IconPlusOutlineRegular, { size: 14 }), t('newD'))) : null,
            h('header', { className: 'cos-phd' },
              h('div', { className: 'cos-pid' },
                h('div', { className: 'cos-ptr' },
                  colorDot(desk.color, 'cos-dt-l'),
                  h('h1', { className: 'cos-pt' }, desk.name),
                  h(Tag, { tone: 'neutral' }, t(`sc_${desk.scope}`)),
                  desk.paused ? h(Tag, { tone: 'warning' }, t('paused')) : (desk.activeSessionId ? h(Tag, { tone: 'success' }, t('active')) : null)),
                h('p', { className: 'cos-ps' }, desk.focusPrompt ? desk.focusPrompt.slice(0, 140) : t('sub'))),
              h('div', { className: 'cos-pa' },
                btn({ variant: 'primary', disabled: state.busy, onClick: () => void openDeskChat(desk.id) }, desk.activeSessionId ? t('chat') : t('start')),
                btn({ variant: 'outline', disabled: state.busy, onClick: () => void triggerShift(desk.id) }, h(IconShift, { size: 14 }), t('shift')),
                btn({ variant: 'outline', disabled: state.busy, onClick: () => setModalMode('edit') }, h(IconEditOutlineRegular, { size: 14 }), t('editD')),
                h(Menu, {
                  open: moreOpen, onClose: () => setMoreOpen(false), portal: true, dense: true, align: 'end',
                  anchor: btn({ variant: 'ghost', className: 'cos-ib', 'aria-label': t('more'), 'aria-haspopup': 'menu', 'aria-expanded': moreOpen, onClick: () => setMoreOpen(v => !v) },
                    IconEllipsisOutlineRegular ? h(IconEllipsisOutlineRegular, { size: 16 }) : h('span', null, '···')),
                  items: moreItems,
                  onSelect: id => {
                    setMoreOpen(false)
                    if (id === 'pause') void togglePauseDesk(desk)
                    else if (id === 'board') openBoard(deskTarget)
                    else if (id === 'create') setModalMode('create')
                  },
                }))),
            h('div', { className: 'cos-tw' },
              isFn(SegmentedTabs)
                ? h(SegmentedTabs, { size: 'sm', items: tabs, value: activeTab, onChange: setActiveTab, label: t('tLbl'), className: 'cos-seg' })
                : h('div', { className: 'cos-ftabs', role: 'tablist' }, tabs.map(tb => h('button', { key: tb.value, type: 'button', role: 'tab', 'aria-selected': activeTab === tb.value, onClick: () => setActiveTab(tb.value) }, tb.label)))),
            activeTab === 'overview' ? h('section', { id: 'cos-p-ov', role: 'tabpanel', className: 'cos-stk' },
              h('div', { className: 'cos-ks' },
                [
                  [buckets.needsAttention.length, t('kAt'), buckets.needsAttention.length > 0 ? ' is-w' : ''],
                  [buckets.running.length, t('kRn'), buckets.running.length > 0 ? ' is-a' : ''],
                  [reviewRows.length, t('kRt'), ''],
                  [unconsumedInbox.length, t('kUn'), unconsumedInbox.length > 0 ? ' is-a' : ''],
                ].map(([val, lbl, cls]) => h('div', { key: lbl, className: `cos-k${cls}` }, h('span', { className: 'cos-kv' }, String(val)), h('span', { className: 'cos-kl' }, lbl)))),
              unconsumedInbox.length > 0 ? card(
                h('div', { className: 'cos-cdhc' }, h('h2', { className: 'cos-ch' }, `${t('inbT')} (${unconsumedInbox.length})`), h('p', { className: 'cos-cs' }, t('inbH'))),
                h('div', { className: 'cos-pls' }, unconsumedInbox.toReversed().map(it => h('div', { key: it.id }, pageRow({
                  warn: it.kind === 'needs_attention',
                  icon: h(StateDot, { state: it.kind === 'needs_attention' ? 'warning' : 'done', size: 10 }),
                  title: inboxTitle(t, it), sub: inboxDetail(t, it),
                  onClick: () => openItemTarget(it, desk.id),
                  action: h('div', { className: 'cos-cda' },
                    it.sessionId ? boardActBtn(it) : null,
                    wrapTip(t('dkDmI'), btn({ variant: 'ghost', className: 'cos-ib', disabled: state.busy, 'aria-label': t('dkDmI'), onClick: () => void syncInbox(desk.id, { dismiss: true, ids: [it.id] }) }, h(IconCloseOutlineRegular, { size: 13 })), 'left')),
                })))),
                h('div', { className: 'cos-cda' },
                  btn({ variant: 'primary', disabled: state.busy, onClick: () => void syncInbox(desk.id, { dismiss: false }) }, t('dkSy')),
                  btn({ variant: 'outline', disabled: state.busy, onClick: () => void syncInbox(desk.id, { dismiss: true }) }, t('dkDmA'))),
                'cos-icd',
              ) : null,
              !hasLive && unconsumedInbox.length === 0 ? h('div', { className: 'cos-ec' },
                h(IconCompass, { size: 24 }),
                h('h2', { className: 'cos-et' }, t('empT')),
                h('p', { className: 'cos-eh' }, t('empH')),
                h('div', { className: 'cos-ea' },
                  btn({ variant: 'primary', disabled: state.busy, onClick: () => void openDeskChat(desk.id) }, desk.activeSessionId ? t('chat') : t('start')),
                  btn({ variant: 'outline', onClick: () => openBoard(deskTarget) }, t('board')))) : null,
              buckets.needsAttention.length > 0 ? card(`${t('attn')} (${buckets.needsAttention.length})`,
                h('div', { className: 'cos-pls' }, buckets.needsAttention.map(r => h('div', { key: `${r.taskId}:${r.sessionId}` }, pageRow({
                  warn: true, icon: h(StateDot, { state: r.reason === 'error' ? 'error' : 'warning', size: 10 }),
                  title: r.title, sub: [r.identifier, trLookup(t, 'rs_', r.reason)].filter(Boolean).join(' · '), tip: r.detail || undefined,
                  onClick: () => (r.sessionId ? openSession(r.sessionId) : openBoardTask(r)),
                  onContextMenu: e => rowCtx.openAt(e, 'task', r),
                  action: rowCtx.menuBtn('task', r),
                }))))) : null,
              buckets.running.length > 0 ? card(`${t('run')} (${buckets.running.length})`,
                h('div', { className: 'cos-pls' }, buckets.running.map(r => h('div', { key: `r:${r.taskId}:${r.sessionId}` }, pageRow({
                  icon: h(StateDot, { state: 'ongoing', size: 12 }), title: r.title,
                  sub: [r.identifier, stageLabel(t, r.stage)].filter(Boolean).join(' · '),
                  onClick: () => (r.sessionId ? openSession(r.sessionId) : openBoardTask(r)),
                  onContextMenu: e => rowCtx.openAt(e, 'task', r),
                  action: rowCtx.menuBtn('task', r),
                }))))) : null,
              reviewRows.length > 0 ? card(`${t('ready')} (${reviewRows.length})`,
                h('div', { className: 'cos-pls' }, reviewRows.map(r => h('div', { key: `rd:${r.taskId}:${r.sessionId || 'r'}` }, pageRow({
                  icon: r.state === 'ready' ? h(StateDot, { state: 'done', size: 10 }) : colorDot(r.stageColor || '#16a34a'),
                  title: r.title, sub: reviewDetail(t, r),
                  onClick: () => (r.sessionId ? openSession(r.sessionId) : openBoardTask(r)),
                  onContextMenu: e => rowCtx.openAt(e, 'task', r),
                  action: h('div', { className: 'cos-cda' }, rowCtx.doneBtn(r), rowCtx.menuBtn('task', r)),
                }))))) : null,
              retroQueue.length > 0 ? card(`${t('retQ')} (${retroQueue.length})`,
                h('div', { className: 'cos-pls' }, retroQueue.map(q => h('div', { key: `rq:${q.id}` }, pageRow({
                  icon: h(IconSparkleRegular, { size: 15 }), title: q.title || q.identifier || t('rTag'), sub: retroDetail(t, q),
                  onClick: () => void triggerRetro(desk.id, q),
                  onContextMenu: e => rowCtx.openAt(e, 'retro', q),
                  action: h('div', { className: 'cos-cda' },
                    btn({ variant: 'outline', disabled: state.busy, onClick: () => void triggerRetro(desk.id, q) }, t('rRun')),
                    rowCtx.menuBtn('retro', q)),
                }))))) : null,
              buckets.idleTasks.length > 0 ? card(`${t('idle')} (${buckets.idleTasks.length})`,
                h('div', { className: 'cos-pls' }, buckets.idleTasks.map(r => h('div', { key: `i:${r.taskId}` }, pageRow({
                  icon: colorDot(r.stageColor || '#6b7280'), title: r.title,
                  sub: [r.identifier, stageLabel(t, r.stage), t('idleD')].filter(Boolean).join(' · '),
                  onClick: () => openBoardTask(r),
                  onContextMenu: e => rowCtx.openAt(e, 'task', r),
                  action: rowCtx.menuBtn('task', r),
                }))))) : null,
              buckets.dueRoutines.length > 0 ? card(`${t('due')} (${buckets.dueRoutines.length})`,
                h('div', { className: 'cos-pls' }, buckets.dueRoutines.map(r => h('div', { key: `rt:${r.routineId}` }, pageRow({
                  icon: IconClockOutlineRegular ? h(IconClockOutlineRegular, { size: 15 }) : h(StateDot, { state: 'warning', size: 10 }),
                  title: r.title, sub: r.cadenceDays ? tf(t, 'cadD', { n: r.cadenceDays }) : t('kd_routine_due'),
                  onClick: () => openBoardRoutine(r),
                  onContextMenu: e => rowCtx.openAt(e, 'routine', r),
                  action: rowCtx.menuBtn('routine', r),
                })))),
                btn({ variant: 'ghost', onClick: () => openBoard({ layout: 'routines', ...deskTarget }) }, t('board'))) : null) : null,
            activeTab === 'wiki' ? h('section', { id: 'cos-p-wk', role: 'tabpanel', className: 'cos-stk' },
              card(
                h('div', { className: 'cos-wps' }, wikiPages.map(pg => h('button', {
                  key: pg, type: 'button', className: `cos-wp${!wikiLintPreview && wikiPage === pg ? ' is-a' : ''}`,
                  onClick: () => { setWikiLintPreview(''); setWikiPage(pg) },
                }, pg === 'index.md' ? t('wkIdx') : pg.replace(/\.md$/, '')))),
                h(React.Fragment, null,
                  wikiLintPreview ? h('pre', { className: 'cos-pre' }, wikiLintPreview)
                    : (mdText ? (isFn(MarkdownText) ? h('div', { className: 'cos-md' }, h(MarkdownText, { text: mdText, labels: markdownLabels(t), variant: 'body' })) : h('pre', { className: 'cos-pre' }, mdText))
                      : h('p', { className: 'cos-mt' }, t('wkEmp'))),
                  wiki?.root ? h('p', { className: 'cos-wf cos-mn' }, `${wiki.root}/${wikiPage}`) : null),
                btn({ variant: 'outline', disabled: saving, onClick: previewLint }, wikiLintPreview ? t('wkBk') : t('wkLt')))) : null,
            activeTab === 'settings' ? h('section', { id: 'cos-p-st', role: 'tabpanel', className: 'cos-stk' },
              card(t('focT'), h(React.Fragment, null,
                boundProjects.length > 0 ? h('div', { className: 'cos-tgs' }, boundProjects.map(p => h('button', { key: p.id, type: 'button', className: 'cos-ptg', onClick: () => openBoard({ projectId: p.id }) }, h(Tag, { tone: 'neutral' }, `${p.key} · ${p.name}`)))) : null,
                desk.skillsHint?.length > 0 ? h('div', { className: 'cos-tgs' }, desk.skillsHint.map(s => h(Tag, { key: s, tone: 'outline' }, s))) : null,
                h('p', { className: 'cos-fb' }, desk.focusPrompt || t('noFoc'))),
              btn({ variant: 'outline', onClick: () => setModalMode('edit') }, t('editD'))),
              card(t('dutT'), h('div', { className: 'cos-srl' },
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('dutL')), h('span', { className: 'cos-srh' }, t('dutH'))),
                  isFn(Switch)
                    ? h(Switch, { checked: !desk.paused, disabled: state.busy, label: t('dutL'), onChange: () => void togglePauseDesk(desk) })
                    : btn({ variant: 'outline', disabled: state.busy, onClick: () => void togglePauseDesk(desk) }, desk.paused ? t('resume') : t('pause'))),
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('polL')), h('span', { className: 'cos-srh' }, t('polH'))),
                  h(Menu, {
                    open: policyOpen, onClose: () => setPolicyOpen(false), portal: true, dense: true, align: 'end', selectedId: desk.autoWakePolicy,
                    anchor: btn({ variant: 'outline', className: 'cos-sb', disabled: saving, onClick: () => setPolicyOpen(v => !v) }, h('span', { className: 'cos-stxt' }, t(`pol_${desk.autoWakePolicy}`)), h(IconChevronDownOutlineRegular, { size: 13 })),
                    items: ['passive_plus_urgent', 'passive_only', 'active_relay'].map(p => ({ id: p, label: t(`pol_${p}`) })),
                    onSelect: id => { setPolicyOpen(false); if (id !== desk.autoWakePolicy) void updateSettings({ autoWakePolicy: id }) },
                  })),
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('depL')), h('span', { className: 'cos-srh' }, t('depH'))),
                  h(Menu, {
                    open: depthOpen, onClose: () => setDepthOpen(false), portal: true, dense: true, align: 'end', selectedId: String(desk.maxDispatchDepth),
                    anchor: btn({ variant: 'outline', className: 'cos-sb is-s', disabled: saving, onClick: () => setDepthOpen(v => !v) }, h('span', null, String(desk.maxDispatchDepth)), h(IconChevronDownOutlineRegular, { size: 13 })),
                    items: [1, 2, 3, 4].map(n => ({ id: String(n), label: String(n) })),
                    onSelect: id => { setDepthOpen(false); const d = Number(id); if (d !== desk.maxDispatchDepth) void updateSettings({ maxDispatchDepth: d }) },
                  })),
                h('div', { className: 'cos-sr' },
                  h('div', { className: 'cos-src' }, h('span', { className: 'cos-srlb' }, t('schL')), h('span', { className: 'cos-srh' }, tf(t, 'schH', { cron: desk.nightlyTidyUp?.cron || '0 3 * * 0' }))),
                  h('div', { className: 'cos-cda' },
                    btn({ variant: 'outline', disabled: saving, onClick: () => void registerSchedule('register_wiki_lint') }, t('rLint')),
                    btn({ variant: 'outline', disabled: saving, onClick: () => void registerSchedule('register_patrol') }, t('rPat')))))),
              desk.historySessionIds.length > 0 ? card(`${t('hist')} (${desk.historySessionIds.length})`,
                h('div', { className: 'cos-pls' }, desk.historySessionIds.slice(0, 8).map((sid, idx) => h('div', { key: sid }, pageRow({
                  icon: h(IconShift, { size: 14 }), title: idx === 0 ? t('shLat') : tf(t, 'shOld', { n: idx + 1 }), sub: shortSid(sid), onClick: () => openSession(sid),
                }))))) : null) : null),
          modalMode ? h(DeskEditorModal, { mode: modalMode, desk: modalMode === 'edit' ? desk : null, state, onClose: () => setModalMode(null), onSaved: nextId => { if (nextId) setSnap({ selectedDeskId: nextId }) } }) : null,
          rowCtx.overlay)
      }
    }

    return { createDeskMainPage }
  },
  meta: () => ({
    stylesheets: {
      'client.page.css': {
        text: () => `.cos-pg,.cos-md-dlg{--c1:var(--dsw-alias-label-primary);--c2:var(--dsw-alias-label-secondary);--c3:var(--dsw-alias-label-tertiary);--b1:var(--dsw-alias-border-l1);--b2:var(--dsw-alias-border-l2);--b3:var(--dsw-alias-border-l3);--bg0:var(--dsw-alias-bg-base);--bg1:var(--dsw-alias-bg-layer-1);--bg2:var(--dsw-alias-bg-layer-2);--hv:var(--dsw-alias-interactive-bg-hover);--act:var(--dsw-specific-sidebar-nav-item-active,var(--dsw-alias-interactive-bg-active));--pr:var(--dsw-alias-state-business-primary);--wn:var(--dsw-alias-state-warn-primary);--er:var(--dsw-alias-state-error-primary);--rs:var(--dsw-radius-sm,8px);--rm:var(--dsw-radius-md,10px);--rl:var(--dsw-radius-lg,12px);--rx:var(--dsw-radius-xs,6px);--rg:var(--dsw-focus-ring-color,var(--pr))}.cos-tc,.cos-kv{font-variant-numeric:tabular-nums}.cos-pr-i{display:inline-flex;align-items:center;justify-content:center}.cos-dtab,.cos-wp,.cos-pr-a,.cos-ftabs,.cos-ptg{display:inline-flex;align-items:center}.cos-dt-l{display:inline-block;border-radius:999px;flex:none;width:10px;height:10px}.cos-dtab-l,.cos-pr-t,.cos-pr-s,.cos-wf,.cos-stxt{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cos-pr-b{display:flex;align-items:center;flex:1 1 auto;min-width:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;gap:10px;padding:2px 0}.cos-pr-b.is-s{cursor:default}.cos-ptg:focus-visible,.cos-swc:focus-visible,.cos-ta:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--rg);outline-offset:-1px}.cos-ptg{padding:0;border:0;background:transparent;border-radius:var(--rx);cursor:pointer}.cos-in,.cos-pid,.cos-stk,.cos-cd,.cos-cdhc,.cos-pls,.cos-pr-m,.cos-srl,.cos-src,.cos-fd,.cos-pl{display:flex;flex-direction:column;min-width:0}.cos-pr.is-w{background:color-mix(in srgb,var(--wn) 7%,transparent)}.cos-pre,.cos-mn{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace)}.cos-pg{container-type:inline-size;height:100%;overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;background:var(--bg0);color:var(--c1);font-size:13px;line-height:20px}.cos-pg *,.cos-pg *::before,.cos-pg *::after{box-sizing:border-box}.cos-in{max-width:940px;margin:0 auto;padding:24px 28px 40px;gap:16px}.cos-db-bar,.cos-cdh,.cos-phd,.cos-sr{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.cos-phd{align-items:flex-start;gap:16px}.cos-dts,.cos-ptr,.cos-pa,.cos-cda,.cos-wps,.cos-tgs,.cos-fr,.cos-ea{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.cos-dts,.cos-wps{gap:4px}.cos-cda{gap:6px;flex:none}.cos-dtab,.cos-wp{gap:6px;height:30px;padding:0 10px;border:0;border-radius:var(--rs);background:transparent;color:var(--c2);font:inherit;font-size:13px;cursor:pointer;max-width:220px}.cos-wp{height:28px;font-size:12.5px}.cos-dtab.is-a,.cos-wp.is-a{background:var(--act);color:var(--c1);font-weight:500}.cos-dtab.is-p{opacity:.72}.cos-tc{font-size:11px;font-weight:600;color:var(--wn)}.cos-tm{font-size:11px;color:var(--c3)}.cos-pid{gap:4px;flex:1 1 280px}.cos-pt{margin:0;font-size:20px;line-height:28px;font-weight:600}.cos-ps{margin:0;color:var(--c2);max-width:620px}.cos-pa{flex:none}.cos-tw{display:flex;align-items:center}.cos-seg{width:min(360px,100%)}.cos-ftabs{gap:4px}.cos-stk{gap:14px}.cos-ks{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.cos-k{display:flex;flex-direction:column;gap:2px;padding:12px 14px;border-radius:var(--rm);border:.5px solid var(--b2);background:var(--bg1)}.cos-kv{font-size:20px;line-height:26px;font-weight:600}.cos-kl{font-size:12px;line-height:16px;color:var(--c3)}.cos-k.is-w .cos-kv{color:var(--wn)}.cos-k.is-a .cos-kv{color:var(--pr)}.cos-cd{gap:10px;padding:16px;border-radius:var(--rl);border:.5px solid var(--b2);background:var(--bg1)}.cos-icd{border-color:color-mix(in srgb,var(--pr) 28%,var(--b2))}.cos-cdhc{gap:2px}.cos-ch{margin:0;font-size:14px;line-height:20px;font-weight:600}.cos-cs{margin:0;font-size:12px;line-height:18px;color:var(--c2)}.cos-pls{gap:2px}.cos-pr{display:flex;align-items:center;gap:8px;min-height:40px;padding:4px 8px;margin:0 -8px;border-radius:var(--rs)}.cos-pr-i{width:18px;height:18px;flex:none;color:var(--c3)}.cos-pr-m{gap:1px;flex:1 1 auto}.cos-pr-t{font-size:13px;line-height:19px;font-weight:500}.cos-pr-s{font-size:12px;line-height:17px;color:var(--c3)}.cos-pr-a{gap:4px;flex:none}.cos-ec{display:flex;flex-direction:column;align-items:center;gap:8px;padding:36px 20px;border-radius:var(--rl);border:.5px solid var(--b2);background:var(--bg1);text-align:center;color:var(--c3)}.cos-et{margin:4px 0 0;font-size:15px;line-height:22px;font-weight:600;color:var(--c1)}.cos-eh{margin:0;max-width:420px;color:var(--c2)}.cos-ea{margin-top:6px;justify-content:center}.cos-md{padding:4px 2px;font-size:13.5px;line-height:1.65}.cos-wf{margin:0;padding-top:8px;border-top:.5px solid var(--b2);font-size:11.5px;color:var(--c3)}.cos-pre{margin:0;padding:12px;border-radius:var(--rs);background:var(--bg0);border:.5px solid var(--b2);font-size:12px;line-height:1.5;max-height:360px;overflow:auto;white-space:pre-wrap;word-break:break-word}.cos-mt{margin:0;color:var(--c3)}.cos-sr{gap:16px;padding:12px 0;border-top:.5px solid var(--b2)}.cos-sr:first-child{border-top:0;padding-top:2px}.cos-sr:last-child{padding-bottom:2px}.cos-src{gap:2px;flex:1 1 240px}.cos-srlb{font-weight:500}.cos-ht2{font-size:12px;line-height:17px;color:var(--c3)}.cos-sb{justify-content:space-between;gap:8px;max-width:280px}.cos-sb.is-s{min-width:72px}.cos-fr{align-items:flex-start;gap:12px}.cos-gw{flex:1 1 220px}.cos-fd{gap:6px}.cos-lb{font-size:12.5px;font-weight:500;color:var(--c2)}.cos-sws{display:flex;align-items:center;gap:6px;min-height:28px}.cos-swc{width:20px;height:20px;border-radius:999px;border:2px solid transparent;cursor:pointer;padding:0}.cos-swc[aria-pressed=true]{border-color:var(--c1);transform:scale(1.1)}.cos-pl{gap:8px;padding:10px 12px;border-radius:var(--rs);border:.5px solid var(--b2);background:var(--bg0);max-height:160px;overflow:auto}.cos-ta{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:var(--rs);border:.5px solid var(--b3);background:var(--bg0);color:var(--c1);font:inherit;font-size:13px;line-height:1.5;resize:vertical}.cos-dg{color:var(--er)}.cos-er{padding:8px 10px;border-radius:var(--rs);background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--er);font-size:12.5px}@media (hover:hover){.cos-dtab:hover,.cos-wp:hover,.cos-pr:has(button.cos-pr-b):hover{background:var(--hv)}.cos-dtab:hover,.cos-wp:hover{color:var(--c1)}.cos-dg:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--er)}}@media (max-width:600px){.cos-in{padding:16px 16px 32px}.cos-ks{grid-template-columns:repeat(2,minmax(0,1fr))}}@media (pointer:coarse){.cos-ta{font-size:16px}}`,
      },
    },
  }),
})
