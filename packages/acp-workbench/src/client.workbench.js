window.__ModuleLoader__.load({
  id: 'dsh-acp-workbench',
  chunk: 'client.workbench.js',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const {
      Button, Input, MarkdownText, Menu, Modal, PathLabel, RiskConfirmation, StateDot, Switch, Tooltip, extractMarkdownPlainText,
      IconArchiveOutlineRegular, IconCheckOutlineRegular, IconChecklistOutlineRegular, IconCloseOutlineRegular, IconPlanOutlineRegular, IconRightUpOutlineRegular, IconUnarchiveOutlineRegular,
      IconChevronDownOutlineRegular, IconChevronLeftOutlineRegular, IconChevronRightOutlineRegular, IconChevronUpOutlineRegular, IconWarningTriangleOutlineRegular,
      PermissionIconAutoReviewMedium, PermissionIconAutoReviewRegular, PermissionIconFullAccessMedium, PermissionIconFullAccessRegular, PermissionIconReadOnlyMedium, PermissionIconReadOnlyRegular, PermissionIconWorkspaceWriteMedium, PermissionIconWorkspaceWriteRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const ArchiveGlyph = IconArchiveOutlineRegular ?? function ArchiveFallback({ size = 14 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, 'aria-hidden': true },
        h('rect', { x: 2, y: 3, width: 12, height: 3, rx: 1 }),
        h('path', { d: 'M3 6v6.5A1.5 1.5 0 0 0 4.5 14h7a1.5 1.5 0 0 0 1.5-1.5V6M6.5 9h3' }))
    }
    const UnarchiveGlyph = IconUnarchiveOutlineRegular ?? function UnarchiveFallback({ size = 14 }) {
      return h('svg', { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, 'aria-hidden': true },
        h('rect', { x: 2, y: 3, width: 12, height: 3, rx: 1 }),
        h('path', { d: 'M3 6v6.5A1.5 1.5 0 0 0 4.5 14h7a1.5 1.5 0 0 0 1.5-1.5V6M8 12V8.2M6.2 10 8 8.2 9.8 10' }))
    }

    function createWorkbenchViews(shell) {
      const {
        ctx, EMPTY, CONNECTED,
        t, useT, useDiffLabels, api,
        confirmStore, finishConfirm, askConfirm,
        getArchivedSet, useArchivedSessionIds,
        shallowEqual, registerAcpPending, publishedAcpPending, useCommandScope,
        nativeSource, useNative, useNativeSelector,
        NativeSelect, makeOpenFile, projectedModelOf,
        extractIssueText, isBypassOrFullAccessMode, formatCompactDuration,
        traceViews,
      } = shell
      const {
        updateOf, stamp, number, booleanSelectPair, localizeModeOption, configEntries,
      } = traceViews.fold
      const {
        Status, TraceList, PermissionBody, QuestionCard, isImeComposing,
        costNumber, ConnectionNotices, usageText, ContextScopeSection,
      } = traceViews

      const confirmBypassMode = async (nextMode, currentMode, modeName, tt) => {
        if (!isBypassOrFullAccessMode(nextMode) || nextMode === currentMode) return true
        const label = modeName || nextMode
        return askConfirm(tt('bypassModeConfirmBody', { mode: label }), {
          title: tt('bypassModeConfirmTitle', { mode: label }),
          description: tt('bypassModeConfirmDesc'),
          confirmLabel: tt('bypassModeConfirmAction'),
          acknowledgeLabel: tt('bypassModeConfirmAck'),
          danger: true,
          requireAck: true,
        })
      }
      function ConfirmModal() {
        const tt = useT()
        const item = React.useSyncExternalStore(
          fn => { confirmStore.listeners.add(fn); return () => confirmStore.listeners.delete(fn) },
          () => confirmStore.current,
        )
        const [acknowledged, setAcknowledged] = React.useState(false)
        React.useEffect(() => { setAcknowledged(false) }, [item])
        React.useEffect(() => () => finishConfirm(false), [])
        if (!item) return null
        if (item.requireAck && typeof RiskConfirmation === 'function') {
          const riskDescription = [item.description, item.body].filter(Boolean).join('\n\n')
          return h(RiskConfirmation, {
            open: true,
            title: item.title || tt('confirmTitle'),
            description: riskDescription || undefined,
            acknowledgeLabel: item.acknowledgeLabel || tt('bypassModeConfirmAck'),
            cancelLabel: tt('cancelAction'),
            closeLabel: tt('cancelAction'),
            confirmLabel: item.confirmLabel || tt('confirmAction'),
            acknowledged,
            onAcknowledgedChange: setAcknowledged,
            onCancel: () => finishConfirm(false),
            onConfirm: () => finishConfirm(true),
          })
        }
        if (!Modal) return null
        return h(Modal, {
          open: true,
          tone: item.danger ? 'warning' : undefined,
          onClose: () => finishConfirm(false),
          title: item.title || tt('confirmTitle'),
          description: item.description || undefined,
          closeLabel: tt('cancelAction'),
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', 'data-modal-autofocus': true, onClick: () => finishConfirm(false) }, tt('cancelAction')),
            h(Button, { variant: 'primary', className: item.danger ? 'aw-danger-fill' : undefined, onClick: () => finishConfirm(true) }, item.confirmLabel || tt('confirmAction'))),
        }, item.body ? h('p', { className: 'aw-confirm-body' }, item.body) : null)
      }

      function isActiveSessionRefusal(error) {
        if (!error || typeof error !== 'object') return false
        if (error.rpcError?.code === 'workspace/session-active' || error.code === 'workspace/session-active') return true
        return typeof error.message === 'string' && error.message.includes('workspace/session-active')
      }
      function canToggleSubagentArchive(targetId, archived) {
        if (!targetId) return false
        const fn = archived ? ctx.uiWorkspace?.unarchiveSession : ctx.uiWorkspace?.archiveSession
        if (typeof fn !== 'function') return false
        const action = archived ? 'workspace/unarchiveSession' : 'workspace/archiveSession'
        const source = ctx.get?.('remoteAccess')?.source?.('session', targetId, action)
        if (source && typeof source.getSnapshot === 'function') return source.getSnapshot() !== false
        return true
      }
      async function archiveSubagentSession(targetId, { label, returnToParentId } = {}) {
        if (!targetId || typeof ctx.uiWorkspace?.archiveSession !== 'function') return { ok: false, error: '' }
        const navigateBack = () => {
          if (!returnToParentId || typeof ctx.uiWorkspace?.openSession !== 'function') return
          if (getArchivedSet().has(returnToParentId)) return
          const parentTarget = ctx.sessions?.subagentAddress?.(returnToParentId) ?? returnToParentId
          try { ctx.uiWorkspace.openSession(parentTarget) } catch {}
        }
        try {
          await ctx.uiWorkspace.archiveSession(targetId)
          navigateBack()
          return { ok: true, error: '' }
        } catch (error) {
          if (!isActiveSessionRefusal(error)) {
            return { ok: false, error: t('archiveSubagentFailed', { message: extractIssueText(error) || t('state.error') }) }
          }
          const confirmed = await askConfirm(t('archiveSubagentActiveConfirm', { name: label || targetId }), {
            title: t('archiveSubagentActiveTitle'),
            confirmLabel: t('archiveSubagentStopAction'),
            danger: true,
          })
          if (!confirmed) return { ok: false, error: '' }
          try {
            await ctx.uiWorkspace.archiveSession(targetId, { stopActivity: true })
            navigateBack()
            return { ok: true, error: '' }
          } catch (stopError) {
            return { ok: false, error: t('archiveSubagentFailed', { message: extractIssueText(stopError) || t('state.error') }) }
          }
        }
      }
      async function unarchiveSubagentSession(targetId) {
        if (!targetId || typeof ctx.uiWorkspace?.unarchiveSession !== 'function') return { ok: false, error: '' }
        try {
          await ctx.uiWorkspace.unarchiveSession(targetId)
          return { ok: true, error: '' }
        } catch (error) {
          return { ok: false, error: t('restoreSubagentFailed', { message: extractIssueText(error) || t('state.error') }) }
        }
      }
      function ApprovalStrip({ className, label, disabled, headerMeta, onDismiss, tt }) {
        const hasEnd = Boolean(headerMeta?.total > 1 || headerMeta?.onOpenChild || headerMeta?.onToggleCollapse || onDismiss)
        return h('div', { className },
          h(StateDot, { state: disabled ? 'ongoing' : 'warning' }),
          h('span', { className: 'aw-approval-strip-title' }, label),
          headerMeta?.childName ? h('span', { className: 'aw-approval-strip-sub', title: headerMeta.childName }, `· ${headerMeta.childName}`) : null,
          hasEnd ? h('div', { className: 'aw-approval-strip-end' },
            headerMeta?.total > 1 ? h('div', { className: 'aw-approval-pager' },
              h('button', {
                type: 'button', className: 'aw-icon-btn',
                'aria-label': tt('prevRequest'), title: tt('prevRequest'),
                disabled: headerMeta.index <= 0,
                onClick: headerMeta.onPrev,
              }, h(IconChevronLeftOutlineRegular, { size: 14 })),
              h('span', { className: 'aw-approval-count' }, `${headerMeta.index + 1} / ${headerMeta.total}`),
              h('button', {
                type: 'button', className: 'aw-icon-btn',
                'aria-label': tt('nextRequest'), title: tt('nextRequest'),
                disabled: headerMeta.index >= headerMeta.total - 1,
                onClick: headerMeta.onNext,
              }, h(IconChevronRightOutlineRegular, { size: 14 }))) : null,
            headerMeta?.onOpenChild ? h(Tooltip, { label: headerMeta.openLabel || tt('openConversation'), side: 'top', align: 'end', delayMs: 400, portal: true },
              h('button', {
                type: 'button', className: 'aw-icon-btn',
                'aria-label': headerMeta.openLabel || tt('openConversation'),
                onClick: headerMeta.onOpenChild,
              }, h(IconRightUpOutlineRegular, { size: 14 }))) : null,
            headerMeta?.onToggleCollapse ? h(Tooltip, { label: tt(headerMeta.collapsed ? 'expandApproval' : 'collapseApproval'), side: 'top', align: 'end', delayMs: 400, portal: true },
              h('button', {
                type: 'button', className: 'aw-icon-btn',
                'aria-label': tt(headerMeta.collapsed ? 'expandApproval' : 'collapseApproval'),
                'aria-expanded': !headerMeta.collapsed,
                onClick: headerMeta.onToggleCollapse,
              }, h(headerMeta.collapsed ? IconChevronUpOutlineRegular : IconChevronDownOutlineRegular, { size: 15 }))) : null,
            onDismiss ? h('button', {
              type: 'button', className: 'aw-icon-btn',
              'aria-label': tt('dismiss'), title: tt('dismiss'),
              disabled, onClick: onDismiss,
            }, h(IconCloseOutlineRegular, { size: 15 })) : null) : null)
      }

      const SHORT_KIND_LABEL = {
        reject_always: 'permitRejectAlways',
        reject_once: 'permitReject',
        allow_once: 'permitAllowOnce',
        allow_always: 'permitAllowAlways',
      }

      function PermissionCard({ item, sessionId, cwd, send, disabled, inline, headerMeta }) {
        const tt = useT()
        const params = item.params ?? {}
        const options = params.options ?? EMPTY
        const allowOnceOptions = options.filter(o => o.kind === 'allow_once')
        const allowAlwaysOptions = options.filter(o => o.kind === 'allow_always')
        const singleAllow = allowOnceOptions.length === 1 ? allowOnceOptions[0] : null
        const singleAlways = allowAlwaysOptions.length === 1 ? allowAlwaysOptions[0] : null
        const rejectOnce = options.find(o => o.kind === 'reject_once') ?? options.find(o => o.kind?.startsWith('reject')) ?? null
        const kindCounts = new Map()
        for (const opt of options) {
          if (opt?.kind) kindCounts.set(opt.kind, (kindCounts.get(opt.kind) ?? 0) + 1)
        }
        const ordered = [...options].toSorted((a, b) => {
          const rank = kind => kind === 'reject_always' ? 0 : kind === 'reject_once' ? 1 : kind === 'allow_once' ? 3 : kind === 'allow_always' ? 4 : 2
          return rank(a.kind) - rank(b.kind)
        })
        const onKeyDown = event => {
          if (disabled || event.defaultPrevented || event.repeat || isImeComposing(event)) return
          const el = event.target
          if (el?.closest?.('input, textarea, select, [contenteditable="true"], [contenteditable=""]')) return
          if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return
          if (event.key === 'Enter' && singleAllow && !el?.closest?.('button, a[href], [role="button"], summary')) {
            event.preventDefault()
            event.stopPropagation()
            send({ optionId: singleAllow.optionId })
          } else if (event.key === 'Escape') {
            event.preventDefault()
            event.stopPropagation()
            if (rejectOnce) send({ optionId: rejectOnce.optionId })
            else send({ cancel: true })
          }
        }
        const collapsed = Boolean(headerMeta?.collapsed)
        return h('section', {
          className: 'aw-approval-card',
          'data-inline': inline || undefined,
          'data-collapsed': collapsed || undefined,
          'aria-label': tt('approvalWaiting'),
          'aria-busy': disabled || undefined,
          onKeyDown,
        },
        h(ApprovalStrip, {
          className: 'aw-approval-strip',
          label: tt('approvalWaiting'),
          disabled,
          headerMeta,
          onDismiss: rejectOnce ? undefined : () => send({ cancel: true }),
          tt,
        }),
        !collapsed ? h(React.Fragment, null,
          h('div', { className: 'aw-approval-body', tabIndex: 0, role: 'group', 'aria-label': tt('approvalDetailAria') },
            h(PermissionBody, { item, sessionId, cwd })),
          h('div', { className: 'aw-approval-actions' },
            ordered.map(option => {
              const isReject = option.kind?.startsWith('reject')
              const isPrimary = singleAlways
                ? option.optionId === singleAlways.optionId
                : singleAllow
                  ? option.optionId === singleAllow.optionId
                  : false
              const uniqueShortKey = kindCounts.get(option.kind) === 1 ? SHORT_KIND_LABEL[option.kind] : null
              const label = uniqueShortKey ? tt(uniqueShortKey) : (option.name ?? option.optionId)
              const rawName = typeof option.name === 'string' ? option.name.trim() : ''
              const showRawTip = Boolean(rawName && rawName.toLowerCase() !== label.toLowerCase() && !/^(?:yes,?\s*)?(?:allow once|always allow|reject once|always reject)$/iu.test(rawName))
              const tipParts = [
                showRawTip ? rawName : null,
                option.kind?.endsWith('always') ? tt('permanent') : null,
              ].filter(Boolean)
              const tip = tipParts.join(' · ')
              const button = h(Button, {
                key: option.optionId,
                variant: isPrimary ? 'primary' : 'outline',
                className: isReject ? 'aw-btn-reject aw-approval-opt-btn' : 'aw-approval-opt-btn',
                disabled,
                onClick: () => send({ optionId: option.optionId }),
              }, label)
              return tip
                ? h(Tooltip, { key: option.optionId, label: tip, side: 'top', delayMs: 400, portal: true }, button)
                : button
            }))) : null)
      }

      function PlanCard({ item, send, disabled, inline, headerMeta }) {
        const tt = useT()
        const labels = useDiffLabels()
        const [reason, setReason] = React.useState('')
        const params = item.params ?? {}
        const mdLabels = React.useMemo(() => ({
          code: { copyLabel: labels.copy, copiedLabel: labels.copied, toolbarLabels: labels },
          footnotes: '',
        }), [labels])
        const heading = params.name || (params.plan && extractMarkdownPlainText ? extractMarkdownPlainText(params.plan, { mode: 'first-line' }) : '') || tt('planReviewHeader')
        const collapsed = Boolean(headerMeta?.collapsed)
        return h('section', {
          className: 'aw-plan-card',
          'data-inline': inline || undefined,
          'data-collapsed': collapsed || undefined,
          'aria-label': tt('planReviewHeader'),
        },
        h(ApprovalStrip, {
          className: 'aw-plan-strip',
          label: tt('planReviewHeader'),
          disabled,
          headerMeta,
          tt,
        }),
        !collapsed ? h(React.Fragment, null,
          h('div', { className: 'aw-plan-body' },
            h('h3', { className: 'aw-plan-title' }, heading),
            params.overview ? h('p', { className: 'aw-plan-overview' }, params.overview) : null,
            params.plan ? h('div', { className: 'aw-tv-panel' },
              h('div', { className: 'aw-tv-prose' }, h(MarkdownText, { text: params.plan, labels: mdLabels }))) : null),
          h('div', { className: 'aw-plan-footer' },
            h(Input, { className: 'aw-reason', value: reason, disabled, placeholder: tt('rejectReason'), 'aria-label': tt('rejectReason'), onChange: event => setReason(event.target.value) }),
            h(Button, { variant: 'outline', className: 'aw-btn-reject', disabled, onClick: () => send({ accept: false, ...(reason.trim() ? { reason: reason.trim() } : {}) }) }, tt('planReject')),
            h(Button, { variant: 'primary', disabled, onClick: () => send({ accept: true }) }, tt('planApprove')))) : null)
      }

      function UrlCard({ item, send, disabled, inline, headerMeta }) {
        const tt = useT()
        const params = item.params ?? {}
        const href = item.urlInfo?.url ?? params.url
        const collapsed = Boolean(headerMeta?.collapsed)
        return h('section', {
          className: 'aw-approval-card',
          'data-inline': inline || undefined,
          'data-collapsed': collapsed || undefined,
          'aria-label': tt('urlElicitation'),
        },
        h(ApprovalStrip, {
          className: 'aw-approval-strip',
          label: tt('urlElicitation'),
          disabled,
          headerMeta,
          tt,
        }),
        !collapsed ? h(React.Fragment, null,
          h('div', { className: 'aw-approval-body' },
            h('div', { className: 'aw-approval-headline' }, item.urlInfo?.message ?? params.message),
            href ? h('div', { className: 'aw-log' },
              h('a', { className: 'aw-url-link aw-mono', href, target: '_blank', rel: 'noopener noreferrer' }, href)) : null),
          h('div', { className: 'aw-approval-actions' },
            h('span', { className: 'aw-approval-hint' }, tt('urlHelp')),
            h(Button, { variant: 'outline', className: 'aw-btn-reject', disabled, onClick: () => send({ formAction: 'decline' }) }, tt('urlDecline')),
            href ? h('a', { className: 'aw-url-link', href, target: '_blank', rel: 'noopener noreferrer' }, tt('urlOpen')) : null,
            h(Button, { variant: 'primary', disabled, onClick: () => send({ formAction: 'accept' }) }, tt('urlAccept')))) : null)
      }

      function InteractionCard({ item, sessionId, cwd, run, disabled, inline, headerMeta, allowAutoFocus = false }) {
        const send = response => run({ action: 'respond', sessionId, interactionId: item.id, ...response })
        if (item.kind === 'permission') return h(PermissionCard, { item, sessionId, cwd, send, disabled, inline, headerMeta })
        if (item.kind === 'plan') return h(PlanCard, { item, send, disabled, inline, headerMeta })
        if (item.kind === 'url') return h(UrlCard, { item, send, disabled, inline, headerMeta })
        return h(QuestionCard, { item, send, disabled, inline, headerMeta, allowAutoFocus })
      }

      function ConfigControl({ entry, disabled, onChange, compact }) {
        const tooltip = entry.description ? `${entry.label} — ${entry.description}` : entry.label
        if (entry.kind === 'boolean') {
          return h('span', { className: 'aw-switch', title: tooltip }, h(Switch, { checked: entry.value, disabled, label: entry.label, onChange: value => onChange(entry.op(value)) }), h('span', null, entry.label))
        }
        const known = entry.options.some(option => option.value === entry.value)
        const select = h(NativeSelect, {
          value: entry.value,
          options: known ? entry.options : [{ value: entry.value, label: entry.value || '—' }, ...entry.options],
          disabled, ariaLabel: entry.label, title: tooltip,
          onChange: value => onChange(entry.op(value)),
        })
        return compact ? select : h('div', { className: 'aw-field', title: tooltip }, h('span', null, entry.label), select)
      }

      function CommandForm({ session, onRun, disabled }) {
        const tt = useT()
        const [command, setCommand] = React.useState('')
        const [args, setArgs] = React.useState('')
        React.useEffect(() => { setCommand(''); setArgs('') }, [session.id, session.commandStamp])
        const chosen = session.commands.find(item => item.name === command)
        const submit = async event => {
          event.preventDefault()
          if (disabled || !chosen) return
          if (await onRun(command, args)) setArgs('')
        }
        return h('form', { className: 'aw-section', onSubmit: submit },
          h('div', { className: 'aw-row', style: { flexWrap: 'nowrap' } },
            h(NativeSelect, {
              value: command,
              placeholder: tt('commandPick'),
              disabled,
              ariaLabel: tt('commands'),
              options: [
                { value: '', label: tt('commandPick') },
                ...session.commands.map(item => ({ value: item.name, label: `/${item.name}` })),
              ],
              onChange: next => { setCommand(next); setArgs('') },
            }),
            h(Input, { className: 'aw-grow', value: args, disabled: disabled || !command, placeholder: chosen?.input?.hint || tt('commandArgs'), 'aria-label': tt('commandArgs'), onChange: event => setArgs(event.target.value) }),
            h(Button, { type: 'submit', size: 'sm', variant: 'outline', disabled: disabled || !chosen || session.state !== 'idle' }, tt('commandRun'))),
          h('p', { className: 'aw-note' }, chosen?.description || tt('commandHint')))
      }

      function conversationTarget(s) {
        return s.rootSessionId && s.sessionId !== s.rootSessionId
          ? s.parentSessionId ? { parentSessionId: s.parentSessionId, childSessionId: s.sessionId, mode: 'unknown' } : s.rootSessionId
          : s.sessionId
      }

      function OpenConversation({ session }) {
        const tt = useT()
        const [error, setError] = React.useState('')
        const s = session.native
        if (!s) return null
        const child = s.rootSessionId && s.sessionId !== s.rootSessionId
        const target = conversationTarget(s)
        return h(React.Fragment, null, h(Button, { size: 'sm', variant: 'ghost', onClick: () => {
          setError(''); try { ctx.uiWorkspace.openSession(target) } catch (failure) { setError(failure.message) }
        } }, tt(child && !s.parentSessionId ? 'openRoot' : 'openConversation')), error ? h('span', { role: 'alert', className: 'aw-error' }, error) : null)
      }
      function ChildAttentionDeck({ attentionChildren, view, canWrite }) {
        const tt = useT()
        const queue = React.useMemo(
          () => attentionChildren.flatMap(child => child.interactions.map(item => ({ child, item }))),
          [attentionChildren],
        )
        const [activeId, setActiveId] = React.useState(() => queue[0]?.item?.id ?? null)
        const [collapsed, setCollapsed] = React.useState(false)
        const prevCount = React.useRef(queue.length)
        React.useEffect(() => {
          if (queue.length > prevCount.current) setCollapsed(false)
          prevCount.current = queue.length
        }, [queue.length])
        if (!queue.length) return null
        const idx = Math.max(0, queue.findIndex(entry => entry.item.id === activeId))
        const current = queue[idx] ?? queue[0]
        const child = current.child
        const childName = child.native?.name ?? child.title
        const s = child.native
        const isNested = s?.rootSessionId && s.sessionId !== s.rootSessionId
        const openLabel = tt(isNested && !s.parentSessionId ? 'openRoot' : 'openConversation')
        const headerMeta = {
          childName,
          index: idx,
          total: queue.length,
          collapsed,
          onToggleCollapse: () => setCollapsed(v => !v),
          onPrev: () => { if (idx > 0) setActiveId(queue[idx - 1].item.id) },
          onNext: () => { if (idx < queue.length - 1) setActiveId(queue[idx + 1].item.id) },
          openLabel,
          onOpenChild: s ? () => { try { ctx.uiWorkspace.openSession(conversationTarget(s)) } catch {} } : undefined,
        }
        return h(InteractionCard, {
          key: current.item.id,
          item: current.item,
          sessionId: child.id,
          cwd: child.cwd,
          run: view.run,
          disabled: view.busy || !canWrite,
          headerMeta,
          allowAutoFocus: false,
        })
      }

      function AcpComposerInteraction(props) {
        const tt = useT()
        const canWrite = props.useAccess('session/prompt')
        const view = useNative(props.sessionId)
        const sessions = view.data?.sessions ?? EMPTY
        const queue = React.useMemo(
          () => sessions
            .filter(s => s.native.sessionId === props.sessionId && s.interactions.length)
            .flatMap(s => s.interactions.map(item => ({ session: s, item }))),
          [sessions, props.sessionId],
        )
        const [activeId, setActiveId] = React.useState(() => props.matched?.interactionId ?? null)
        if (!queue.length) {
          return h('div', { className: 'acpw aw-composer-takeover' },
            h('section', { className: 'aw-approval-card', 'aria-busy': true, 'aria-label': tt('approvalWaiting') },
              h('div', { className: 'aw-approval-strip' },
                h(StateDot, { state: 'ongoing' }),
                h('span', { className: 'aw-approval-strip-title' }, tt('approvalWaiting')))))
        }
        let idx = queue.findIndex(entry => entry.item.id === activeId)
        if (idx < 0 && props.matched?.interactionId) idx = queue.findIndex(entry => entry.item.id === props.matched.interactionId)
        if (idx < 0) idx = 0
        const current = queue[idx]
        const headerMeta = queue.length > 1
          ? {
              index: idx,
              total: queue.length,
              onPrev: () => { if (idx > 0) setActiveId(queue[idx - 1].item.id) },
              onNext: () => { if (idx < queue.length - 1) setActiveId(queue[idx + 1].item.id) },
            }
          : undefined
        return h('div', { className: 'acpw aw-composer-takeover' },
          h(InteractionCard, {
            key: current.item.id,
            item: current.item,
            sessionId: current.session.id,
            cwd: current.session.cwd,
            run: view.run,
            disabled: view.busy || !canWrite,
            headerMeta,
            allowAutoFocus: true,
          }),
          view.error ? h('p', { className: 'aw-error', role: 'alert' }, view.error) : null)
      }

      function PreviousMessages({ binding }) {
        const tt = useT()
        const [page, setPage] = React.useState(null)
        const [pending, setPending] = React.useState(false)
        const [error, setError] = React.useState('')
        const range = binding.native.replayRange
        if (!range || range.to < range.from) return null
        const earlier = async () => {
          const end = page ? page.from - 1 : range.to
          const from = Math.max(range.from, end - 39)
          setPending(true); setError('')
          try {
            const data = await api({ action: 'events', sessionId: binding.id, after: from - 1, limit: end - from + 1 })
            const messages = data.events.filter(e => e.data?.replay && ['user_message_chunk', 'agent_message_chunk', 'compaction_update', 'compaction_summary_chunk'].includes(updateOf(e)?.sessionUpdate))
            setPage(old => ({ from, events: [...messages, ...(old?.events ?? [])] }))
          } catch (failure) { setError(failure.message) } finally { setPending(false) }
        }
        return h('div', { className: 'aw-section' }, h('div', { className: 'aw-row' },
          h(Button, { size: 'sm', variant: 'ghost', disabled: pending, 'aria-expanded': !!page, onClick: () => page ? setPage(null) : earlier() }, tt(page ? 'hidePrevious' : pending ? 'loading' : 'previousMessages')),
          page && page.from > range.from ? h(Button, { size: 'sm', variant: 'ghost', disabled: pending, onClick: earlier }, tt('older')) : null),
          page ? h('div', { className: 'aw-previous', role: 'region', 'aria-label': tt('previousMessages'), tabIndex: 0 }, page.events.length ? h(TraceList, { key: binding.id, recordId: binding.id, remoteId: binding.remoteId, openFile: makeOpenFile(binding.native?.sessionId, binding.cwd, binding.hostId ?? binding.host?.id), events: page.events, cwd: binding.cwd, live: false, conversation: false }) : h('p', { className: 'aw-note' }, tt('noReplay'))) : null,
          error ? h('p', { className: 'aw-error', role: 'alert' }, error) : null)
      }

      function ForkOrigin({ binding }) {
        const tt = useT(), from = binding?.native.forkedFrom
        return from ? h('div', { className: 'aw-section' }, h('strong', { className: 'aw-note' }, tt('forkSource')), from.title && h('span', { className: 'aw-strong' }, from.title), h('code', { className: 'aw-note aw-wrap' }, from.remoteId)) : null
      }

      function CliHistory({ provider, view, sessionId, disabled }) {
        const tt = useT()
        const [page, setPage] = React.useState(null)
        const load = async cursor => {
          const next = await view.run({ action: 'native-discover', route: provider.route, dshSessionId: sessionId, cursor })
          if (next) setPage(old => ({ ...next, sessions: [...new Map([...(cursor && old?.cwd === next.cwd ? old.sessions : []), ...next.sessions.map(s => ({ ...s, cursor }))].map(s => [s.sessionId, s])).values()] }))
        }
        return h('div', { className: 'aw-section' },
          h('div', { className: 'aw-row' }, h(Button, { size: 'sm', variant: 'ghost', disabled, 'aria-expanded': !!page, onClick: () => page ? setPage(null) : load() }, tt(view.busy ? 'loading' : page ? 'closeHistory' : 'resumeExisting'))),
          page ? h(React.Fragment, null,
            h('p', { className: 'aw-note' }, tt('resumePick'), ' ', h(PathLabel, { path: page.cwd })), page.canFork && page.sessions.length > 0 && h('p', { className: 'aw-note' }, tt('forkHint')),
            page.sessions.length ? h('ul', { className: 'aw-found' }, page.sessions.map(s => h('li', { key: s.sessionId },
              h('div', { className: 'aw-grow aw-ellipsis' }, h('strong', { className: 'aw-strong', title: s.title || s.sessionId }, s.title || s.sessionId),
                s.updatedAt ? h('div', { className: 'aw-item-sub' }, stamp(s.updatedAt)) : null),
              s.native ? h(OpenConversation, { session: s }) : h(Button, { size: 'sm', variant: 'outline', disabled, title: tt('resumeHere') + ' · ' + (s.title || s.sessionId), onClick: () => view.run({ action: 'native-adopt', dshSessionId: sessionId, route: provider.route, cwd: page.cwd, remoteId: s.sessionId, title: s.title }) }, tt('resumeHere')),
              page.canFork && h(Button, { size: 'sm', variant: 'outline', disabled, title: tt('forkHere') + ' · ' + (s.title || s.sessionId), onClick: () => view.run({ action: 'native-fork', dshSessionId: sessionId, route: provider.route, cwd: page.cwd, remoteId: s.sessionId, cursor: s.cursor }) }, tt('forkHere'))))) : h('p', { className: 'aw-note', role: 'status' }, tt('noDiscovered')),
            page.nextCursor ? h(Button, { size: 'sm', variant: 'ghost', disabled, onClick: () => load(page.nextCursor) }, tt('more')) : null) : null)
      }

      function CliMenuOption({ sessionId, dismiss }) {
        const tt = useT()
        const provider = useNativeSelector(
          sessionId,
          snap => {
            const found = snap.data?.providers.find(p => p.route === snap.data.selected?.provider)
            return found ? { route: found.route, label: found.label } : null
          },
          shallowEqual,
        )
        if (!provider) return null
        return h('button', { type: 'button', role: 'menuitem', className: 'aw-menu-option', 'aria-haspopup': 'dialog', onClick: () => { dismiss(); nativeSource(sessionId).setOptions(provider.route) } },
          h('span', null, tt('cliOptions')), h('span', { className: 'aw-menu-value', title: provider.label }, provider.label),
          h(IconChevronRightOutlineRegular, { size: 12, 'aria-hidden': true }))
      }

      function WorkspaceTools({ sessionId }) {
        const tt = useT()
        const sidebar = ctx.get('sidebarRight'), tabs = ctx.get('sidebarRightTabs')
        if (!sidebar || !tabs) return null
        const entries = [['files', 'filesTab'], ['forge-changes', 'changesTab'], ['terminal', 'terminalTab']].filter(([kind]) => tabs.get(kind))
        if (!entries.length) return null
        return h('div', { className: 'aw-row', role: 'group', 'aria-label': tt('projectTools') }, entries.map(([kind, label]) => h(Button, { key: kind, size: 'sm', variant: 'outline', onClick: e => {
          const target = sidebar.commandTarget(e.currentTarget)
          if (target?.sessionId !== sessionId) return
          if (kind === 'forge-changes') sidebar.openResource('dsh-resource://forge-changes/' + encodeURIComponent(sessionId) + '/local')
          else sidebar.openTabFromTarget(kind, target)
        } }, tt(label))))
      }

      function CliSettingsOverlay({ sessionId, useAccess }) {
        const view = useNative(sessionId)
        const canWrite = useAccess('session/prompt')
        const data = view.data
        const provider = data?.providers.find(p => p.route === data.selected?.provider && p.route === view.optionsRoute)
        if (!provider) return null
        const binding = data.sessions.findLast(s => s.native.sessionId === sessionId && s.native.route === provider.route && !s.native.retired)
        return h(CliOptions, { key: `${sessionId}:${provider.route}`, sessionId, provider, binding, view, canWrite })
      }

      function CliOptions({ sessionId, provider, binding, view, canWrite }) {
        const tt = useT()
        const popup = React.useRef(null)
        const returnFocusTo = React.useRef(null)
        const fallbackTrigger = React.useRef(null)
        const anchorName = '--aw-cli-' + React.useId().replace(/[^\w-]/g, '')
        const [detail, setDetail] = React.useState(null)
        const [error, setError] = React.useState('')
        const info = detail?.id === binding?.id ? detail?.data : null
        const close = () => popup.current?.hidePopover()
        React.useLayoutEffect(() => {
          const panel = popup.current
          const prev = typeof document !== 'undefined' ? document.activeElement : null
          returnFocusTo.current = prev && prev !== document.body && prev !== panel && !panel?.contains?.(prev) && typeof prev.focus === 'function' ? prev : null
          fallbackTrigger.current = typeof document !== 'undefined'
            ? (panel?.closest?.('[data-composer-dock]')?.querySelector?.('[data-slot="conversation.input.model"] button')
              ?? document.querySelector('[data-slot="conversation.input.model"] button'))
            : null
          panel.showPopover()
          panel.focus({ preventScroll: true })
          return () => {
            try { panel.hidePopover() } catch {}
            const active = typeof document !== 'undefined' ? document.activeElement : null
            const shouldRestore = !active || active === document.body || active === panel || Boolean(panel?.contains?.(active))
            const saved = returnFocusTo.current
            const fallback = fallbackTrigger.current
            returnFocusTo.current = null
            fallbackTrigger.current = null
            const target = saved && saved.isConnected && !panel?.contains?.(saved) ? saved : fallback
            if (shouldRestore && target && target.isConnected && typeof target.focus === 'function') {
              try { target.focus({ preventScroll: true }) } catch {}
            }
          }
        }, [])
        const revision = binding?.state === 'idle' ? binding.eventSeq : null
        React.useEffect(() => {
          if (!binding) return
          const controller = new AbortController()
          api({ action: 'get', sessionId: binding.id }, controller.signal).then(data => { if (!controller.signal.aborted) { setDetail({ id: binding.id, data }); setError('') } }, failure => { if (!controller.signal.aborted) setError(failure.message) })
          return () => controller.abort()
        }, [binding?.id, revision])
        const blocked = !canWrite || view.busy || view.data.status !== 'idle'
        const enabled = !blocked && binding?.state === 'idle' && !binding.archived
        const controls = view.data?.controls
        const modeOptions = (controls?.modes?.options ?? EMPTY).map(item => localizeModeOption(item, tt))
        const composerMode = modeOptions.length > 1 || (controls?.options ?? EMPTY).some(option => option.category === 'mode' && option.type === 'select' && option.choices?.length > 1)
        const draftEntries = !enabled && controls ? (controls.options ?? []).filter(option => !composerMode || option.category !== 'mode').map(option => option.type === 'boolean'
            ? { id: `__draft_${option.id}`, label: option.name ?? option.id, description: option.description ?? '', category: option.category, kind: 'boolean', value: Boolean(controls.values?.[option.id]),
                op: value => ({ action: 'native-set-option', dshSessionId: sessionId, route: controls.route, configId: option.id, value }) }
            : { id: `__draft_${option.id}`, label: option.name ?? option.id, description: option.description ?? '', category: option.category, kind: 'select', value: controls.values?.[option.id] ?? option.defaultValue ?? '',
                options: (option.choices ?? []).map(item => ({ value: item.value, label: item.name ?? item.value, description: item.description ?? '' })),
                op: value => ({ action: 'native-set-option', dshSessionId: sessionId, route: controls.route, configId: option.id, value }) }) : []
        const entries = info ? configEntries(info, tt).filter(e => e.category !== 'model' && (!composerMode || e.category !== 'mode') && (e.category !== 'thought_level' || view.data.selected?.model === 'default')) : []
        const runConfigChange = async (entry, values) => {
          if (entry.category === 'mode') {
            const nextMode = values.modeId ?? values.value
            if (isBypassOrFullAccessMode(nextMode) && nextMode !== entry.value) {
              close()
              const picked = entry.options?.find(item => item.value === nextMode)
              if (!await confirmBypassMode(nextMode, entry.value, picked?.label, tt)) return
            }
          }
          view.run(values)
        }
        const title = `${provider.label} · ${tt('cliOptions')}`
        return h(React.Fragment, null, h('div', { style: { anchorName }, 'aria-hidden': true }),
          h('section', { ref: popup, className: 'acpw aw-options aw-section', style: { positionAnchor: anchorName },
            popover: 'auto', role: 'dialog', 'aria-label': title, tabIndex: -1,
            onToggle: e => { if (e.target === e.currentTarget && e.newState === 'closed') view.setOptions(null) } },
          h('div', { className: 'aw-row' }, h('strong', { className: 'aw-grow' }, title), binding ? h(Status, { state: binding.state }) : null,
            h('button', { type: 'button', className: 'aw-icon-btn', 'aria-label': tt('hideOptions'), title: tt('hideOptions'), onClick: close },
              h(IconCloseOutlineRegular, { size: 15 }))),
          binding ? h('p', { className: 'aw-note aw-ellipsis', title: binding.cwd }, binding.title, ' · ', binding.cwd) : null,
          h(WorkspaceTools, { sessionId }),
          h(ForkOrigin, { binding }), binding?.native.imported ? h(PreviousMessages, { binding }) : null,
          !binding || !CONNECTED.has(binding.state) ? h(React.Fragment, null,
            h('p', { className: 'aw-note' }, tt(!binding ? 'firstTurn' : binding.archived ? 'archivedHint' : 'noConfig')),
            draftEntries.length ? h(React.Fragment, null,
              h('div', { className: 'aw-config' }, draftEntries.map(entry => h(ConfigControl, { key: entry.id, entry, disabled: blocked, onChange: values => { void runConfigChange(entry, values) } }))),
              h('p', { className: 'aw-note' }, tt('draftOptionHint'))) : null,
            h('div', { className: 'aw-row' }, h(Button, { size: 'sm', variant: 'outline', disabled: blocked || binding?.archived, onClick: () => view.run({ action: 'native-connect', dshSessionId: sessionId, externalId: binding?.id, route: provider.route }) }, tt('connectOnly'))),
            !binding ? h(CliHistory, { key: sessionId + ':' + provider.route, sessionId, provider, view, disabled: blocked }) : null) : null,
          binding && !info && !error ? h('p', { className: 'aw-note', role: 'status' }, tt('loading')) : null,
          entries.length ? h('div', { className: 'aw-config' }, entries.map(entry => h(ConfigControl, { key: entry.id, entry, disabled: !enabled, onChange: values => { void runConfigChange(entry, values.action ? values : { action: 'configure', sessionId: binding.id, ...values }) } }))) : null,
          info?.commands?.length ? h(CommandForm, { session: info, disabled: !enabled, onRun: async (command, args) => {
            const result = await view.run({ action: 'native-command', dshSessionId: sessionId, externalId: binding.id, commandStamp: info.commandStamp, command, arguments: args })
            if (result) close()
            return !!result
          } }) : null,
          info?.usage && view.data?.contextReport?.externalId !== binding?.id ? h('p', { className: 'aw-note' }, usageText(info.usage)) : null,
          controls?.context ? h(ContextScopeSection, {
            context: {
              ...controls.context,
              mcpServers: info?.injectedMcp?.length ? info.injectedMcp : controls.context.mcpServers,
            },
            disabled: !canWrite || view.busy,
            onToggle: (key, checked) => view.run({ action: 'native-set-context-policy', dshSessionId: sessionId, route: provider.route, patch: { [key]: checked } }),
          }) : null,
          error || view.error ? h('p', { role: 'alert', className: 'aw-error' }, error || view.error) : null))
      }

      function NativeDock(props) {
        const canWrite = props.useAccess('session/prompt')
        const archivedIds = useArchivedSessionIds()
        const modelSelection = projectedModelOf(typeof props.useProjection === 'function' ? props.useProjection('modelSelection') : undefined)
        const modelKey = modelSelection ? `${modelSelection.provider ?? ''}/${modelSelection.model ?? ''}` : undefined
        const view = useNative(props.sessionId, modelKey)
        const data = view.data
        const sessions = data?.sessions ?? EMPTY
        const own = sessions
          .filter(s => s.native.sessionId === props.sessionId && s.interactions.length)
          .flatMap(s => s.interactions
            .filter(item => !(registerAcpPending && publishedAcpPending.has(`acp:${props.sessionId}:${item.id}`)))
            .map(item => ({ session: s, item })))
        const provider = data?.providers.find(p => p.route === data.selected?.provider)
        const binding = provider ? sessions.findLast(s => s.native.sessionId === props.sessionId && s.native.route === provider.route && !s.native.retired) : null
        useCommandScope(props.sessionId, canWrite && data?.status === 'idle' && !view.error && binding?.state === 'idle' && !binding.archived ? binding.id : null, data?.commandStamp, provider?.label)
        const attentionChildren = sessions.filter(s => s.native.sessionId !== props.sessionId && !s.native.retired && !s.archived && !archivedIds.has(s.native.sessionId) && s.interactions.length > 0)
        const notices = binding && !binding.archived && data.noticeFeed?.externalId === binding.id && data.noticeFeed.remoteId === binding.remoteId && data.noticeFeed.items.length ? data.noticeFeed : null
        const retry = binding && !binding.archived && binding.state === 'running' && binding.retryStatus ? binding.retryStatus : null
        if (!notices && !retry && !own.length && !attentionChildren.length && !view.error) return null
        return h('div', { className: 'acpw aw-dock' },
          own.length ? h(InteractionCard, { key: own[0].item.id, item: own[0].item, sessionId: own[0].session.id, cwd: own[0].session.cwd, run: view.run, disabled: view.busy || !canWrite }) : null,
          retry ? h(RetryBanner, { key: 'retry:' + binding.id, retry, providerLabel: provider?.label || '' }) : null,
          notices ? h(ConnectionNotices, { key: 'notice:' + binding.id + ':' + notices.connection, report: notices }) : null,
          attentionChildren.length ? h(ChildAttentionDeck, { key: props.sessionId, attentionChildren, view, canWrite }) : null,
          view.error ? h('p', { className: 'aw-error', role: 'alert' }, view.error) : null)
      }

      function RetryBanner({ retry, providerLabel }) {
        const tt = useT()
        const [nowMs, setNowMs] = React.useState(Date.now)
        const retryAt = typeof retry?.retryAt === 'number' ? retry.retryAt : 0
        React.useEffect(() => {
          setNowMs(Date.now())
          if (retryAt <= Date.now()) return undefined
          const timer = setInterval(() => {
            const current = Date.now()
            setNowMs(current)
            if (current >= retryAt) clearInterval(timer)
          }, 1000)
          return () => clearInterval(timer)
        }, [retryAt, retry?.attempt])
        const remainMs = Math.max(0, retryAt - nowMs)
        const duration = remainMs >= 1000 ? formatCompactDuration(remainMs, tt) : ''
        const name = providerLabel || tt('retryGeneric')
        const attempt = retry?.attempt ?? 1
        const detail = retry?.detail || (retry?.status ? `HTTP ${retry.status}` : 'retry')
        const text = retry?.kind === 'rate-limit'
          ? (retry.status
            ? (duration ? tt('retryRateLimit', { name, status: retry.status, attempt, duration }) : tt('retryRateLimitNow', { name, status: retry.status, attempt }))
            : (duration ? tt('retryRateLimitNoCode', { name, attempt, duration }) : tt('retryRateLimitNoCodeNow', { name, attempt })))
          : (duration ? tt('retryTransport', { name, detail, attempt, duration }) : tt('retryTransportNow', { name, detail, attempt }))
        return h('div', { className: 'aw-retry', role: 'status', 'aria-live': 'polite', title: retry?.detail || undefined },
          h('span', { className: 'aw-retry-icon', 'aria-hidden': true }, h(IconWarningTriangleOutlineRegular, { size: 14 })),
          h('span', { className: 'aw-retry-text' }, text))
      }

      function ChildSubagentHeaderAction({ sessionId, useSessions, useSession, useAccess }) {
        const tt = useT()
        const archivedIds = useArchivedSessionIds()
        const useReadSession = typeof useSession === 'function' ? useSession : () => undefined
        const address = useReadSession(snapshot => snapshot?.subagent?.address)
        const useReadSessions = typeof useSessions === 'function'
          ? useSessions
          : () => ({ parentId: address?.childSessionId === sessionId ? address.parentSessionId : undefined, displayName: sessionId, isSubagentOrigin: false })
        const resolved = useReadSessions(state => {
            const summary = state?.byId?.[sessionId]
            let resolvedParent = address?.childSessionId === sessionId ? address.parentSessionId : undefined
            if (!resolvedParent && summary?.origin === 'subagent') resolvedParent = summary.parentId
            const isSubagentCandidate = Boolean(address || resolvedParent || summary?.origin === 'subagent' || summary?.parentId)
            let catalogEntry = null
            const projections = isSubagentCandidate ? state?.projectionsBySession : null
            if (projections) {
              if (resolvedParent) {
                catalogEntry = projections[resolvedParent]?.values?.subagentCatalog?.find(entry => entry.id === sessionId) ?? null
              }
              if (!resolvedParent || !catalogEntry) {
                for (const [pid, snapshot] of Object.entries(projections)) {
                  const found = snapshot?.values?.subagentCatalog?.find(entry => entry.id === sessionId)
                  if (found) {
                    if (!resolvedParent) resolvedParent = pid
                    if (!catalogEntry) catalogEntry = found
                    break
                  }
                }
              }
            }
            return {
              parentId: resolvedParent,
              displayName: catalogEntry?.label || summary?.title || catalogEntry?.name || sessionId,
              isSubagentOrigin: summary?.origin === 'subagent',
            }
        }, shallowEqual)
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState('')

        const { parentId, displayName, isSubagentOrigin } = resolved
        const isChild = Boolean(address || isSubagentOrigin || parentId)
        const isArchived = archivedIds.has(sessionId)
        const useReadAccess = typeof useAccess === 'function' ? useAccess : () => true
        const accessAllowed = useReadAccess(isArchived ? 'workspace/unarchiveSession' : 'workspace/archiveSession') !== false
        if (!isChild || !accessAllowed || !canToggleSubagentArchive(sessionId, isArchived)) return null

        const onClick = async () => {
          if (busy) return
          setBusy(true)
          setError('')
          try {
            const res = isArchived
              ? await unarchiveSubagentSession(sessionId)
              : await archiveSubagentSession(sessionId, { label: displayName, returnToParentId: parentId })
            if (res.error) setError(res.error)
          } finally {
            setBusy(false)
          }
        }

        const label = tt(isArchived ? 'restoreSubagent' : 'archiveSubagent')
        const ariaLabel = tt(isArchived ? 'restoreSubagentAria' : 'archiveSubagentAria', { name: displayName })
        const btn = h('button', {
          type: 'button',
          className: 'aw-hdr-action-btn',
          'data-child-archive': isArchived ? 'restore' : 'archive',
          disabled: busy,
          'aria-label': ariaLabel,
          onClick: () => { void onClick() },
        },
        h(isArchived ? UnarchiveGlyph : ArchiveGlyph, { size: 14 }),
        h('span', null, label))

        return h('div', { className: 'acpw aw-hdr-sub' },
          Tooltip ? h(Tooltip, { label: error || label, side: 'bottom', align: 'end', delayMs: 400, portal: true }, btn) : btn)
      }

      function FastBolt({ on }) {
        return h('svg', { viewBox: '0 0 16 16', width: 15, height: 15, 'aria-hidden': true },
          h('path', {
            d: 'M9.2 1.5 3.5 9h4l-.8 5.5L12.5 7h-4z',
            fill: on ? 'currentColor' : 'none', stroke: 'currentColor', strokeWidth: 1.3, strokeLinejoin: 'round',
          }))
      }

      function modeGlyphOf(modeId, surface) {
        const key = typeof modeId === 'string' ? modeId.toLowerCase().replace(/[\s_]+/gu, '-') : ''
        const menu = surface === 'menu'
        if (key === 'plan') {
          const PlanIcon = IconPlanOutlineRegular ?? IconChecklistOutlineRegular
          return PlanIcon ? h(PlanIcon, { size: menu ? 16 : 14 }) : null
        }
        let Glyph = menu ? PermissionIconWorkspaceWriteRegular : PermissionIconWorkspaceWriteMedium
        if (key === 'bypass-permissions' || key === 'bypasspermissions' || key === 'bypass' || key === 'yolo' || key === 'full-access' || key === 'dontask' || key === 'agent') {
          Glyph = menu ? PermissionIconFullAccessRegular : PermissionIconFullAccessMedium
        } else if (key === 'ask' || key === 'read-only' || key === 'readonly') {
          Glyph = menu ? PermissionIconReadOnlyRegular : PermissionIconReadOnlyMedium
        } else if (key === 'auto' || key === 'auto-review') {
          Glyph = menu ? PermissionIconAutoReviewRegular : PermissionIconAutoReviewMedium
        }
        return Glyph ? h(Glyph) : null
      }

      function ToolbarSelect({ label, description, value, options, disabled, tone, kind, icon, optionIcon, onSelect }) {
        const [open, setOpen] = React.useState(false)
        const current = options.find(item => item.value === value) ?? options[0]
        const display = current?.name ?? value ?? ''
        const tooltip = description ? `${label}: ${display} — ${description}` : current?.description ? `${label}: ${display} — ${current.description}` : `${label}: ${display}`
        const items = options.map(option => {
          const itemIcon = typeof optionIcon === 'function' ? optionIcon(option.value) : null
          return {
            id: option.value,
            ...(itemIcon ? { icon: itemIcon } : {}),
            label: option.description
              ? h('span', { className: 'aw-menu-item-copy' },
                h('span', { className: 'aw-menu-item-label' }, option.name ?? option.value),
                h('span', { className: 'aw-menu-item-desc', title: option.description }, option.description))
              : (option.name ?? option.value),
          }
        })
        return h(Menu, {
          open: open && !disabled,
          items,
          selectedId: value,
          onSelect: id => { setOpen(false); if (id !== value) onSelect(id) },
          onClose: () => setOpen(false),
          side: 'top',
          portal: true,
          anchor: h('button', {
            type: 'button',
            className: 'aw-tb-btn',
            'data-kind': kind || undefined,
            'data-composer-auxiliary': kind === 'mode' ? undefined : '',
            'data-tone': tone || undefined,
            'data-has-icon': icon ? 'true' : undefined,
            disabled,
            'aria-label': `${label}: ${display}`,
            'aria-haspopup': 'menu',
            'aria-expanded': open && !disabled,
            title: tooltip,
            onClick: () => setOpen(v => !v),
          },
          icon ? h('span', { className: 'aw-tb-glyph', 'aria-hidden': true }, icon) : null,
          h('span', { className: 'aw-tb-label aw-ellipsis' }, display),
          h('span', { className: 'aw-tb-chev', 'data-open': open && !disabled, 'aria-hidden': true },
            h(IconChevronDownOutlineRegular, { size: 12 }))),
        })
      }

      const SESSION_ONLY_OPTIONS = new Set(['auto_compaction', 'auto_retry', 'steering_mode', 'follow_up_mode'])

      function useCompactComposer(nativeCompact) {
        const [node, ref] = React.useState(null)
        const [compact, setCompact] = React.useState(false)
        React.useLayoutEffect(() => {
          if (nativeCompact != null) return
          const host = node?.closest('[data-composer-card],[data-composer-dock]')
          if (!host) return
          const container = host.matches('[data-composer-dock]') ? host.parentElement : host
          const measure = () => setCompact(container?.clientWidth > 0 && container.clientWidth <= 760)
          const resize = new ResizeObserver(measure)
          const update = () => {
            const signal = node.closest('[data-dsh-compact]')?.dataset.dshCompact
            if (signal == null && container) {
              measure()
              resize.observe(container)
            } else {
              resize.disconnect()
              setCompact(signal === 'true')
            }
          }
          update()
          const attrs = new MutationObserver(update)
          attrs.observe(host, { attributes: true, attributeFilter: ['data-dsh-compact'] })
          return () => { attrs.disconnect(); resize.disconnect() }
        }, [node, nativeCompact])
        return [nativeCompact ?? compact, ref]
      }

      function MoreModelOptions({ options, controls, disabled, onChange }) {
        const tt = useT()
        const [open, setOpen] = React.useState(false)
        const items = options.flatMap(opt => {
          const current = controls.values?.[opt.id] ?? opt.defaultValue ?? opt.choices?.[0]?.value
          const label = opt.name || (opt.id === 'context' ? tt('context') : opt.id)
          const choices = opt.type === 'boolean' || !opt.choices?.length
            ? [{ value: !current, name: tt(current ? 'offLabel' : 'onLabel') }]
            : opt.choices
          return choices.map(choice => ({
            id: JSON.stringify([opt.id, choice.value]),
            label: label + ': ' + (choice.name ?? choice.value),
            icon: current === choice.value ? h(IconCheckOutlineRegular, { size: 14 }) : undefined,
          }))
        })
        return h(Menu, {
          items, open: open && !disabled, side: 'top', portal: true,
          onClose: () => setOpen(false),
          onSelect: id => { setOpen(false); onChange(...JSON.parse(id)) },
          anchor: h('button', {
            type: 'button', className: 'aw-tb-btn', disabled,
            'aria-haspopup': 'menu', 'aria-expanded': open && !disabled,
            onClick: () => setOpen(v => !v),
          }, tt('more') + ' ' + options.length),
        })
      }

      function NativeModelControls({ sessionId, useAccess, useProjection, compact: nativeCompact }) {
        const tt = useT()
        const useReadProjection = typeof useProjection === 'function' ? useProjection : () => undefined
        const modelSelection = projectedModelOf(useReadProjection('modelSelection'))
        const modelKey = modelSelection ? `${modelSelection.provider ?? ''}/${modelSelection.model ?? ''}` : undefined
        const view = useNative(sessionId, modelKey)
        const canWrite = useAccess('session/prompt')
        const controls = view.data?.controls
        const [compact, toolbarRef] = useCompactComposer(nativeCompact)
        if (!controls) return null
        const disabled = !canWrite || view.busy || view.data.status !== 'idle'
        const modes = controls.modes?.options?.length > 1
          ? { ...controls.modes, options: controls.modes.options.map(item => localizeModeOption(item, tt)) }
          : null
        const options = controls.options ?? EMPTY
        const contextOpt = options.find(item => item.id === 'context' && item.type === 'select' && item.choices?.length > 1)
        const fastOpt = options.find(item => item.id === 'fast')
        const modeOpt = modes ? null : options.find(item => item.category === 'mode' && item.type === 'select' && item.choices?.length > 1)
        const extraOptions = options.filter(item => item !== modeOpt && item.id !== 'context' && item.id !== 'fast' && item.category !== 'session_config' && !SESSION_ONLY_OPTIONS.has(item.id) && (item.type === 'boolean' || item.choices?.length > 1))
        if (!modes && !modeOpt && !contextOpt && !fastOpt && !extraOptions.length) return null

        const currentMode = modes ? (controls.mode ?? modes.options[0].value) : modeOpt ? (controls.values?.[modeOpt.id] ?? modeOpt.defaultValue ?? modeOpt.choices[0].value) : null
        const isPlanMode = typeof currentMode === 'string' && currentMode.toLowerCase() === 'plan'

        const renderToggle = (opt, iconOnly) => {
          const pair = opt.type === 'select' ? booleanSelectPair(opt.choices) : null
          const rawValue = controls.values?.[opt.id] ?? opt.defaultValue
          const active = opt.type === 'boolean' ? Boolean(rawValue) : pair ? rawValue === pair.on : rawValue === 'true' || rawValue === 'on'
          const nextValue = opt.type === 'boolean' ? !active : pair ? (active ? pair.off : pair.on) : (active ? 'false' : 'true')
          const name = opt.name || opt.id
          const statusText = `${name}: ${tt(active ? 'onLabel' : 'offLabel')}`
          const tooltip = opt.description ? `${statusText} · ${opt.description}` : statusText
          const btn = h('button', {
            type: 'button',
            className: iconOnly ? 'aw-tb-btn aw-tb-icon' : 'aw-tb-btn',
            'data-composer-auxiliary': '',
            disabled,
            'data-active': active,
            'data-tone': opt.id === 'fast' ? 'fast' : undefined,
            'aria-pressed': active,
            'aria-label': statusText,
            onClick: () => view.run({ action: 'native-set-option', dshSessionId: sessionId, route: controls.route, configId: opt.id, value: nextValue }),
          }, iconOnly ? h(FastBolt, { on: active }) : h('span', null, name))
          return Tooltip ? h(Tooltip, { key: opt.id, label: tooltip, side: 'top', portal: true }, btn) : React.cloneElement(btn, { key: opt.id, title: tooltip })
        }

        const selectMode = async (nextMode, op) => {
          if (nextMode === currentMode) return
          const optList = modes ? modes.options : (modeOpt?.choices ?? EMPTY)
          const picked = optList.find(item => item.value === nextMode)
          if (!await confirmBypassMode(nextMode, currentMode, picked?.name, tt)) return
          view.run(op)
        }

        const secondary = [contextOpt, fastOpt, ...extraOptions].filter(Boolean)
        return h('div', { ref: toolbarRef, className: 'acpw aw-tb' },
          modes ? h(ToolbarSelect, {
            label: tt('mode'),
            value: currentMode,
            options: modes.options,
            disabled,
            kind: 'mode',
            tone: isPlanMode ? 'plan' : undefined,
            icon: modeGlyphOf(currentMode, 'trigger'),
            optionIcon: id => modeGlyphOf(id, 'menu'),
            onSelect: modeId => { void selectMode(modeId, { action: 'native-set-option', dshSessionId: sessionId, route: controls.route, modeId }) },
          }) : modeOpt ? h(ToolbarSelect, {
            label: tt('mode'),
            description: modeOpt.description,
            value: currentMode,
            options: modeOpt.choices,
            disabled,
            kind: 'mode',
            tone: isPlanMode ? 'plan' : undefined,
            icon: modeGlyphOf(currentMode, 'trigger'),
            optionIcon: id => modeGlyphOf(id, 'menu'),
            onSelect: value => { void selectMode(value, { action: 'native-set-option', dshSessionId: sessionId, route: controls.route, configId: modeOpt.id, value }) },
          }) : null,
          nativeCompact == null && compact && secondary.length > 1 ? h(MoreModelOptions, {
            options: secondary, controls, disabled,
            onChange: (configId, value) => view.run({ action: 'native-set-option', dshSessionId: sessionId, route: controls.route, configId, value }),
          }) : secondary.map(opt => {
            const pair = opt.type === 'select' ? booleanSelectPair(opt.choices) : null
            if (opt === fastOpt || opt.type === 'boolean' || pair) return renderToggle(opt, opt === fastOpt)
            return h(ToolbarSelect, {
              key: opt.id,
              label: opt.name || (opt === contextOpt ? tt('context') : opt.id),
              description: opt.description,
              value: controls.values?.[opt.id] ?? opt.defaultValue ?? opt.choices[0].value,
              options: opt.choices,
              disabled,
              onSelect: value => view.run({ action: 'native-set-option', dshSessionId: sessionId, route: controls.route, configId: opt.id, value }),
            })
          }))
      }

      const CTX_RING_R = 5.5
      const CTX_RING_C = 2 * Math.PI * CTX_RING_R

      function NativeContextRing({ sessionId, useProjection, compact }) {
        const selection = projectedModelOf(useProjection('modelSelection'))
        if (selection?.provider && !selection.provider.startsWith('acp-')) return null
        return h(AcpDockContext, { sessionId, selection, useProjection, compact })
      }

      function AcpDockContext({ sessionId, selection, useProjection, compact }) {
        const modelKey = selection ? `${selection.provider}/${selection.model}` : undefined
        const report = useNativeSelector(sessionId, ({ data }) => {
          if (!data?.selected?.provider?.startsWith('acp-')) return null
          const rep = data.contextReport
          const w = rep?.window
          return {
            route: data.selected.provider, selectedModel: data.selected.model,
            externalId: rep?.externalId, at: rep?.at,
            used: w?.used, size: w?.size, model: w?.model,
            costAmount: w?.cost?.amount, costCurrency: w?.cost?.currency,
          }
        }, shallowEqual, modelKey)
        if (!selection && !report) return null
        if (!(report?.size > 0) || (selection && (report.route !== selection.provider || report.selectedModel !== selection.model))) {
          return h(EstimatedDockContext, { useProjection, compact })
        }
        return h(DockContextRing, { key: report.externalId, report, compact })
      }

      function EstimatedDockContext({ useProjection, compact }) {
        const pressure = useProjection('contextPressure')
        const used = pressure?.projectedTokens ?? pressure?.pressureTokens
        const size = pressure?.contextWindow
        if (!Number.isFinite(used) || !(size > 0)) return null
        return h(DockContextRing, { report: { used, size }, estimated: true, compact })
      }

      function DockContextRing({ report, estimated = false, compact: nativeCompact }) {
        const [compact, ringRef] = useCompactComposer(nativeCompact)
        const tt = useT()
        const [open, setOpen] = React.useState(false)
        const id = React.useId()
        const popRef = React.useRef(null)
        const returnFocusTo = React.useRef(null)
        const restoreFocus = React.useCallback(panel => {
          const active = typeof document !== 'undefined' ? document.activeElement : null
          const shouldRestore = !active || active === document.body || active === panel || Boolean(panel?.contains?.(active))
          const saved = returnFocusTo.current
          returnFocusTo.current = null
          const fallback = ringRef.current?.querySelector?.('.aw-ctx-btn') ?? null
          const target = saved && saved.isConnected && !panel?.contains?.(saved) ? saved : fallback
          if (shouldRestore && target && target.isConnected && typeof target.focus === 'function') {
            try { target.focus({ preventScroll: true }) } catch {}
          }
        }, [])
        React.useEffect(() => () => restoreFocus(popRef.current), [restoreFocus])

        const ratio = Math.min(1, Math.max(0, report.used / report.size))
        const percent = Math.round(ratio * 100)
        const dash = CTX_RING_C * ratio
        const tone = percent >= 95 ? 'danger' : percent >= 80 ? 'warn' : undefined
        const reading = `${estimated ? '≈' : ''}${number(percent)}%`
        const title = tt(estimated ? 'ctxEstimate' : 'contextRecent')
        const label = tt(estimated ? 'ctxEstimatedUsage' : 'ctxReportedUsage', { used: number(report.used), size: number(report.size), percent: number(percent) })

        const trigger = h('button', {
          popoverTarget: id,
          type: 'button',
          className: 'aw-ctx-btn',
          'data-tone': tone,
          'aria-label': label,
          'aria-haspopup': 'dialog',
          'aria-expanded': open,
          'aria-controls': id,
        },
        h('svg', { viewBox: '0 0 14 14', width: 14, height: 14, 'aria-hidden': true },
          h('circle', { className: 'aw-ctx-track', cx: 7, cy: 7, r: CTX_RING_R }),
          dash > 0 ? h('circle', {
            className: 'aw-ctx-fill', cx: 7, cy: 7, r: CTX_RING_R,
            strokeDasharray: `${dash} ${CTX_RING_C}`,
            transform: 'rotate(-90 7 7)',
          }) : null), compact ? null : h('span', null, reading))

        return h('span', { ref: ringRef, className: 'acpw aw-ctx-root' },
          Tooltip
            ? h(Tooltip, { label, side: 'top', delayMs: 200, disabled: open, portal: true }, trigger)
            : React.cloneElement(trigger, { title: label }),
          h('div', {
            ref: popRef,
            id,
            className: 'acpw aw-options aw-ctx-pop',
            'data-tone': tone,
            'data-composer-overlay': '',
            popover: 'auto',
            role: 'dialog',
            tabIndex: -1,
            'aria-label': title,
            onToggle: e => {
              if (e.target !== e.currentTarget) return
              const isOpen = e.newState === 'open'
              setOpen(isOpen)
              const panel = e.currentTarget
              if (isOpen) {
                const prev = typeof document !== 'undefined' ? document.activeElement : null
                returnFocusTo.current = prev && prev !== document.body && prev !== panel && !panel.contains(prev) && typeof prev.focus === 'function' ? prev : null
                panel.focus({ preventScroll: true })
              } else {
                restoreFocus(panel)
              }
            },
          },
          h('div', { className: 'aw-ctx-head' },
            h('span', { className: 'aw-ctx-title' }, title),
            h('span', { className: 'aw-ctx-pct' }, reading)),
          h('div', { className: 'aw-ctx-nums' }, `${number(report.used)} / ${number(report.size)}`),
          h('div', { className: 'aw-ctx-bar', 'aria-hidden': true },
            h('i', { style: { width: `${Math.min(100, ratio * 100)}%` } })),
          h('div', { className: 'aw-ctx-meta' },
            report.model ? h('span', null, tt('ctxModel', { model: report.model })) : null,
            report.costAmount != null && report.costCurrency ? h('span', null, tt('ctxCost', { amount: costNumber(report.costAmount), unit: report.costCurrency })) : null,
            report.at ? h('span', { className: 'aw-note' }, tt('ctxAt', { time: stamp(report.at) })) : null,
            h('small', { className: 'aw-note' }, tt('ctxScope')))))
      }


      return {
        ConfirmModal,
        CliMenuOption,
        CliSettingsOverlay,
        AcpComposerInteraction,
        NativeDock,
        ChildSubagentHeaderAction,
        NativeModelControls,
        NativeContextRing,
      }
    }

    return { createWorkbenchViews }
  },
})
