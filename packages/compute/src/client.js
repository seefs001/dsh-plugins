window.__ModuleLoader__.load({
  id: 'dsh-compute',
  factory(require) {
    const { Fragment, createElement: h, useState, useRef, useLayoutEffect, useSyncExternalStore } = require('react')
    const {
      Button, Modal, Tag, StateDot, SegmentedTabs, DisclosureRow, Tooltip,
      IconTerminalOutlineRegular, IconHubOutlineRegular, IconTrashOutlineRegular,
      IconSettingsOutlineRegular, IconWarningOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')

    const NS = 'compute'
    const SLOTS = ['conversation.composer.dock', 'conversation.hero.options']
    const SIDEBAR_HEADER_SLOT = 'sidebar.workspaces.header.action'
    const VALID_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/
    const MAX_SESSION_BADGES = 64
    const HAS_ASYNC_CHUNKS = typeof require.async === 'function'

    const EN = {
      title: 'Cloud Compute',
      short: 'Compute',
      addCloudWorkspace: 'Add cloud workspace',
      close: 'Close',
      cancel: 'Cancel',
      refresh: 'Refresh',
      existingTitle: 'Running instances',
      noInstances: 'No running instances found.',
      newInstance: 'New cloud machine',
      presetDev: 'Cloud Dev Workspace',
      presetFiles: 'Remote Files & Sandbox',
      presetAgent: 'Autonomous Cloud Agent',
      useInstance: 'Connect',
      reviewCreate: 'Review & create',
      confirmCreate: 'Create & start billing',
      billingNote: 'Creating a cloud machine incurs usage charges.',
      directNote: 'Direct Agent37 instances have no automatic timeout.',
      planDenied: 'No placement available right now.',
      noEstimate: 'Live price estimate unavailable.',
      cost: 'Est.',
      hold: 'Hold',
      spent: 'Spent',
      timeout: 'Auto-stop',
      minutes: 'min',
      hour: 'hr',
      minute: 'min',
      second: 's',
      sharedBadge: 'Native Host',
      inRemoteSession: 'This chat is already running on a remote host',
      tabOverview: 'Overview',
      tabFiles: 'Files',
      tabTerminal: 'Terminal',
      tabAgent: 'Agent',
      tabsLabel: 'Cloud machine sections',
      openWorkspaceBtn: 'Open remote dev chat',
      prepareDaemon: 'Prepare host runtime',
      envPending: 'Installing…',
      envReady: 'Ready',
      advancedTitle: 'Access & instance controls',
      destroy: 'Destroy machine…',
      confirmDestroy: 'Destroy permanently',
      destroyWarning: 'Permanently deletes {id} and all files on it.',
      missingKeyTitle: 'Compute credentials not configured',
      missingKeyHint: 'Set {key} in DSH Credentials and refresh.',
      errorGeneric: 'Operation failed. Check instance state and refresh.',
      errorCreate: 'Creation was not confirmed. Refresh running instances before creating another.',
    }

    const ZH = {
      title: '云端计算',
      short: '云端计算',
      addCloudWorkspace: '新建云端工作区',
      close: '关闭',
      cancel: '取消',
      refresh: '刷新',
      existingTitle: '运行中的实例',
      noInstances: '当前没有运行中的实例。',
      newInstance: '新建云主机',
      presetDev: '云端开发工作区',
      presetFiles: '轻量文件与沙箱',
      presetAgent: '云端托管智能体',
      useInstance: '连接',
      reviewCreate: '核对报价并创建',
      confirmCreate: '确认付费并创建',
      billingNote: '创建云主机将开始计费。',
      directNote: 'Agent37 直连实例没有自动超时销毁。',
      planDenied: '当前暂无可用算力方案。',
      noEstimate: '暂无法获取实时估价。',
      cost: '预估',
      hold: '预授权',
      spent: '已计费',
      timeout: '超时',
      minutes: '分钟',
      hour: '小时',
      minute: '分钟',
      second: '秒',
      sharedBadge: '已接入工作区',
      inRemoteSession: '当前会话已在远程执行主机上运行',
      tabOverview: '概览',
      tabFiles: '文件',
      tabTerminal: '终端',
      tabAgent: '托管',
      tabsLabel: '云主机功能切换',
      openWorkspaceBtn: '一键新建远程开发会话',
      prepareDaemon: '准备执行主机环境',
      envPending: '准备中…',
      envReady: '已就绪',
      advancedTitle: '权限与实例管理',
      destroy: '销毁实例…',
      confirmDestroy: '确认永久销毁',
      destroyWarning: '将永久删除 {id} 及其全部数据。',
      missingKeyTitle: '尚未配置计算凭据',
      missingKeyHint: '请在 DSH 凭据管理中配置 {key} 后刷新。',
      errorGeneric: '操作失败，请刷新核对实例状态后重试。',
      errorCreate: '未收到创建确认，请先刷新实例列表。',
    }

    const COPY = { en: EN, zh: ZH }

    function fmt(template, vars) {
      if (!vars) return template
      return Object.entries(vars).reduce((acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v ?? '')), template)
    }

    function formatPrice(info, t) {
      if (!info) return ''
      const parts = []
      if (Number.isFinite(info.rate?.usd) && ['hour', 'minute', 'second'].includes(info.rate.per)) {
        parts.push(`$${info.rate.usd}/${t(info.rate.per)}`)
      }
      if (Number.isFinite(info.costUsd)) parts.push(`${t('spent')} $${info.costUsd}`)
      if (Number.isFinite(info.estimatedCostUsd)) parts.push(`${t('cost')} $${info.estimatedCostUsd}`)
      if (Number.isFinite(info.requiredHoldUsd)) parts.push(`${t('hold')} $${info.requiredHoldUsd}`)
      if (Number.isFinite(info.timeoutMs)) parts.push(`${t('timeout')} ${Math.round(info.timeoutMs / 60000)} ${t('minutes')}`)
      return parts.join(' · ')
    }

    const sessionBadges = new Map()
    const badgeListeners = new Set()
    function emitBadges() {
      for (const fn of badgeListeners) fn()
    }
    function setBadge(sessionId, info) {
      const prev = sessionBadges.get(sessionId)
      const next = info ? {
        id: info.id,
        shared: Boolean(info.host),
        pending: info.components?.daemon?.state === 'pending' || info.components?.agent?.state === 'pending',
      } : null
      if (prev?.id === next?.id && prev?.shared === next?.shared && prev?.pending === next?.pending) return
      if (next) {
        sessionBadges.delete(sessionId)
        sessionBadges.set(sessionId, next)
        while (sessionBadges.size > MAX_SESSION_BADGES) {
          const oldest = sessionBadges.keys().next().value
          if (oldest === undefined) break
          sessionBadges.delete(oldest)
        }
      } else {
        sessionBadges.delete(sessionId)
      }
      emitBadges()
    }

    return {
      inject: ['slots', 'locale', 'sessions'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, COPY), 'compute: locale')

        async function callOp(sessionId, payload, signal) {
          const response = await fetch('compute/op', {
            method: 'POST',
            headers: { accept: 'application/json', 'content-type': 'application/json' },
            body: JSON.stringify(sessionId ? { sessionId, ...payload } : payload),
            signal,
          })
          let data
          try { data = await response.json() } catch { throw new Error(`HTTP ${response.status}`) }
          if (!response.ok || !data?.ok) throw new Error(data?.message || `HTTP ${response.status}`)
          return data.value
        }

        let panelApi = null
        let panelPromise = null
        function loadPanel() {
          if (panelApi) return Promise.resolve(panelApi)
          if (!HAS_ASYNC_CHUNKS) return Promise.resolve(null)
          if (!panelPromise) {
            panelPromise = Promise.resolve().then(() => require.async('./client.panel.js')).then(mod => {
              panelApi = mod.createPanel({ ctx, callOp, setBadge, VALID_ID_RE })
              return panelApi
            }, err => {
              panelPromise = null
              throw err
            })
          }
          return panelPromise
        }

        function CloudWorkspaceAction({ busy: headerBusy, addWorkspace, t }) {
          const [open, setOpen] = useState(false)
          const [panel, setPanel] = useState(() => panelApi)
          const [loadError, setLoadError] = useState(null)
          const live = useRef(false)

          useLayoutEffect(() => {
            live.current = true
            return () => { live.current = false }
          }, [])

          function openFlow() {
            setOpen(true)
            setLoadError(null)
            if (panelApi) {
              setPanel(panelApi)
              return
            }
            void loadPanel().then(
              api => { if (live.current && api) setPanel(api) },
              err => { if (live.current) setLoadError(err?.message || t('errorGeneric')) },
            )
          }

          return h(Fragment, null,
            h(Tooltip, { label: t('addCloudWorkspace'), side: 'bottom', delayMs: 500, portal: true },
              h(Button, {
                'aria-label': t('addCloudWorkspace'),
                disabled: Boolean(headerBusy),
                onClick: openFlow,
              }, h(IconHubOutlineRegular, { size: 16 }))),
            open && (panel
              ? h(panel.CloudWorkspaceModal, { addWorkspace, onClose: () => setOpen(false), t })
              : h(Modal, {
                open: true,
                onClose: () => setOpen(false),
                closeLabel: t('close'),
                title: t('addCloudWorkspace'),
              }, loadError
                ? h('div', { role: 'alert' }, loadError)
                : h('div', null, h(StateDot, { state: 'ongoing', size: 14 }), h('span', null, t('refresh'))))))
        }

        function ComputeLauncher({ sessionId, t, compact, canCreate }) {
          const [open, setOpen] = useState(false)
          const [panel, setPanel] = useState(() => panelApi)
          const [loadError, setLoadError] = useState(null)
          const [fb, setFb] = useState({
            status: null,
            instances: [],
            preset: 'dev',
            plan: null,
            confirm: null,
            confirmTarget: '',
            busy: false,
            error: null,
            advancedOpen: false,
          })
          const live = useRef(false)
          const activeReq = useRef(null)

          const badge = useSyncExternalStore(
            fn => { badgeListeners.add(fn); return () => badgeListeners.delete(fn) },
            () => sessionBadges.get(sessionId) ?? null,
          )

          useLayoutEffect(() => {
            live.current = true
            return () => {
              live.current = false
              activeReq.current?.abort()
              activeReq.current = null
            }
          }, [])

          const patchFb = updates => setFb(prev => (typeof updates === 'function' ? { ...prev, ...updates(prev) } : { ...prev, ...updates }))

          async function execFb(action, payload = {}) {
            if (!live.current || activeReq.current) return null
            const controller = new AbortController()
            activeReq.current = controller
            patchFb({ busy: true, error: null })
            try {
              const value = await callOp(sessionId, { action, ...payload }, controller.signal)
              return live.current && activeReq.current === controller ? value : null
            } catch (error) {
              if (live.current && activeReq.current === controller) {
                patchFb({ error: action === 'create' ? t('errorCreate') : (error?.message || t('errorGeneric')) })
              }
              return null
            } finally {
              if (live.current && activeReq.current === controller) {
                activeReq.current = null
                patchFb({ busy: false })
              }
            }
          }

          async function syncFb(alsoList = false) {
            const st = await execFb('status')
            if (!st || !live.current) return null
            setBadge(sessionId, st.binding)
            patchFb({ status: st })
            if ((alsoList || !st.binding) && st.configured && !st.busy) {
              const listed = await execFb('list')
              if (listed && live.current) {
                patchFb({ instances: (listed.instances || []).filter(item => VALID_ID_RE.test(item.id)) })
              }
            }
            return st
          }

          function openModal() {
            setOpen(true)
            setLoadError(null)
            if (HAS_ASYNC_CHUNKS) {
              if (panelApi) {
                setPanel(panelApi)
                return Promise.resolve(panelApi)
              }
              return loadPanel().then(
                api => { if (live.current && api) setPanel(api); return api },
                err => { if (live.current) setLoadError(err?.message || t('errorGeneric')); return null },
              )
            }
            patchFb({ error: null, confirm: null })
            return syncFb(false)
          }

          function closeModal() {
            activeReq.current?.abort()
            activeReq.current = null
            setOpen(false)
          }

          function renderFallbackModal() {
            const binding = fb.status?.binding ?? null
            const daemon = binding?.components?.daemon ?? { state: 'idle' }
            const direct = fb.status?.backend === 'agent37'
            const inThisHost = Boolean(binding?.host && fb.status?.currentHost?.id === binding.host)

            async function startCreate(preset) {
              patchFb({ preset, plan: null, confirm: null, error: null })
              if (fb.status?.backend === 'router') {
                const plan = await execFb('plan')
                if (plan) patchFb({ plan, confirm: 'create' })
              } else {
                patchFb({ confirm: 'create' })
              }
            }

            async function onConfirm() {
              if (fb.confirm === 'create') {
                const mode = fb.preset === 'files' ? 'files' : fb.preset === 'agent' ? 'agent' : 'shell'
                const res = await execFb('create', { mode, setup: mode !== 'files', vault: false })
                if (res) {
                  patchFb({ confirm: null })
                  await syncFb(false)
                }
              } else if (fb.confirm === 'destroy') {
                const res = await execFb('destroy', { id: fb.confirmTarget })
                if (res) {
                  patchFb({ confirm: null })
                  await syncFb(true)
                }
              }
            }

            const tabItems = [
              { value: 'overview', label: t('tabOverview'), id: 'dcompute-tab-overview', panelId: 'dcompute-panel-overview' },
              { value: 'files', label: t('tabFiles'), id: 'dcompute-tab-files', panelId: 'dcompute-panel-files' },
              { value: 'terminal', label: t('tabTerminal'), id: 'dcompute-tab-terminal', panelId: 'dcompute-panel-terminal' },
              { value: 'agent', label: t('tabAgent'), id: 'dcompute-tab-agent', panelId: 'dcompute-panel-agent' },
            ]

            let body
            if (fb.confirm) {
              const creating = fb.confirm === 'create'
              body = h('div', null,
                creating && h('div', null,
                  h('strong', null, t(fb.preset === 'dev' ? 'presetDev' : fb.preset === 'agent' ? 'presetAgent' : 'presetFiles')),
                  h('div', null, t('billingNote')),
                  direct ? h('div', null, t('directNote')) : fb.plan && h('div', null, formatPrice(fb.plan, t) || t('noEstimate')),
                  !direct && fb.plan && fb.plan.ok !== true && h('div', { role: 'alert' }, t('planDenied'))),
                fb.confirm === 'destroy' && h('div', { role: 'alert' }, fmt(t('destroyWarning'), { id: fb.confirmTarget })),
                h('div', null,
                  h(Button, { size: 'sm', variant: 'outline', disabled: fb.busy, onClick: () => patchFb({ confirm: null }) }, t('cancel')),
                  h(Button, {
                    size: 'sm',
                    variant: 'primary',
                    disabled: fb.busy || (creating && !direct && fb.plan?.ok !== true),
                    onClick: onConfirm,
                  }, creating ? t('confirmCreate') : t('confirmDestroy'))))
            } else if (!fb.status) {
              body = h('div', null, h(StateDot, { state: 'ongoing', size: 14 }), h('span', null, t('refresh')))
            } else if (!fb.status.configured) {
              body = h('div', null,
                h(IconWarningOutlineRegular, { size: 16 }),
                h('strong', null, t('missingKeyTitle')),
                h('div', null, fmt(t('missingKeyHint'), { key: fb.status.credential })))
            } else if (!binding) {
              body = h('div', null,
                fb.instances.map(item => h('div', { key: item.id },
                  h('code', null, item.id),
                  item.shared && h(Tag, { tone: 'success' }, t('sharedBadge')),
                  h(Button, { size: 'sm', variant: 'primary', disabled: fb.busy, onClick: async () => { if (await execFb('attach', { id: item.id, mode: 'shell' })) await syncFb(false) } }, t('useInstance')))),
                ['dev', 'files', 'agent'].map(id => h('button', {
                  key: id,
                  type: 'button',
                  disabled: fb.busy,
                  onClick: () => startCreate(id),
                }, t(id === 'dev' ? 'presetDev' : id === 'agent' ? 'presetAgent' : 'presetFiles'))))
            } else {
              body = h('div', null,
                h('code', null, binding.id),
                h(SegmentedTabs, { items: tabItems, value: 'overview', onChange: () => {}, label: t('tabsLabel'), size: 'sm' }),
                inThisHost && h('div', null, t('inRemoteSession')),
                canCreate && fb.status?.canShare && h(Button, {
                  size: 'sm',
                  variant: 'primary',
                  disabled: fb.busy || daemon.state === 'pending',
                  onClick: () => execFb('workspace', { id: binding.id }),
                }, daemon.state === 'pending' ? t('envPending') : daemon.state === 'ready' ? t('openWorkspaceBtn') : t('prepareDaemon')),
                h(DisclosureRow, {
                  icon: h(IconSettingsOutlineRegular, { size: 14 }),
                  title: t('advancedTitle'),
                  open: fb.advancedOpen,
                  expandable: true,
                  expandOnRowClick: true,
                  onToggle: () => patchFb(prev => ({ advancedOpen: !prev.advancedOpen })),
                },
                h(Button, {
                  size: 'sm',
                  variant: 'outline',
                  icon: h(IconTrashOutlineRegular, { size: 14 }),
                  disabled: fb.busy,
                  onClick: () => patchFb({ confirm: 'destroy', confirmTarget: binding.id }),
                }, t('destroy'))))
            }

            return h(Modal, {
              open: true,
              onClose: closeModal,
              closeLabel: t('close'),
              title: fb.confirm === 'create' ? t('reviewCreate') : fb.confirm === 'destroy' ? t('confirmDestroy') : t('title'),
              tone: fb.confirm ? 'warning' : undefined,
            },
            h('div', null,
              fb.error && h('div', { role: 'alert' }, fb.error),
              body))
          }

          const badgeClipped = Boolean(badge && badge.id.length > 14)
          const triggerLabel = badge ? (badgeClipped ? `${badge.id.slice(0, 12)}…` : badge.id) : t('short')
          const triggerIcon = badge
            ? h('span', { className: 'dcompute-trigger-icon' },
              h(IconTerminalOutlineRegular, { size: 14 }),
              h(StateDot, { state: badge.pending ? 'ongoing' : 'done', size: 6 }))
            : h(IconTerminalOutlineRegular, { size: 14 })

          const triggerBtn = h(Button, {
            size: 'sm',
            variant: 'ghost',
            className: compact ? 'dcompute-trigger dcompute-trigger-compact' : 'dcompute-trigger',
            icon: triggerIcon,
            'aria-label': t('title'),
            'aria-haspopup': 'dialog',
            'aria-expanded': open,
            onClick: openModal,
          }, h('span', { className: 'dcompute-trigger-lbl' }, triggerLabel))

          const trigger = (compact || badgeClipped)
            ? h(Tooltip, { label: badge ? `${t('title')} · ${badge.id}` : t('title'), side: 'top', portal: true }, triggerBtn)
            : triggerBtn

          return h('span', { 'data-composer-auxiliary': '' },
            trigger,
            open && (HAS_ASYNC_CHUNKS
              ? (panel
                ? h(panel.ComputeModal, { sessionId, t, canCreate, onClose: closeModal })
                : h(Modal, {
                  open: true,
                  onClose: closeModal,
                  closeLabel: t('close'),
                  title: t('title'),
                }, loadError
                  ? h('div', { role: 'alert' }, loadError)
                  : h('div', null, h(StateDot, { state: 'ongoing', size: 14 }), h('span', null, t('refresh')))))
              : renderFallbackModal()))
        }

        function Dock({ sessionId, t, compact, useAccess }) {
          const allowed = useAccess('commands/execute')
          const workspace = useAccess('workspace/create')
          const session = useAccess('session/create')
          const model = useAccess('session/selectModel')
          const canCreate = Boolean(workspace && session && model)
          if (!allowed || typeof sessionId !== 'string' || !sessionId.trim()) return null
          return h(ComputeLauncher, { key: sessionId, sessionId, t, compact, canCreate })
        }

        for (const slotName of SLOTS) {
          ctx.slots.inject(slotName, () => ctx.slots.register({ name: slotName, id: NS, locale: NS, order: 14 }, Dock))
        }
        ctx.slots.inject(SIDEBAR_HEADER_SLOT, () => ctx.slots.register({
          name: SIDEBAR_HEADER_SLOT, id: `${NS}-add-workspace`, locale: NS, order: 12,
        }, CloudWorkspaceAction))
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': {
        text: () => '.dcompute-trigger-icon{display:inline-flex;align-items:center;gap:4px}.dcompute-trigger.dcompute-trigger{height:auto;min-height:22px;padding:1px 8px;gap:5px;border-radius:var(--dsw-radius-sm,8px);font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px);line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px))}.dcompute-trigger-compact.dcompute-trigger-compact{padding:1px 5px}.dcompute-trigger-compact .dcompute-trigger-lbl{display:none}[data-hero-options-open] .dcompute-trigger-compact.dcompute-trigger-compact{padding:1px 8px}[data-hero-options-open] .dcompute-trigger-compact .dcompute-trigger-lbl{display:inline}@media (pointer:coarse){.dcompute-trigger.dcompute-trigger{min-height:32px}}',
      },
    },
  }),
})
