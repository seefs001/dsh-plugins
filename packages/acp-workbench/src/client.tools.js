window.__ModuleLoader__.load({
  id: 'dsh-acp-workbench',
  chunk: 'client.tools.js',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const {
      CodeBlock, DisclosureRow, InspectButton, MarkdownText, PathLabel, SearchBlock, StateDot, Tag, TerminalBlock, TextShimmer,
      IconBrowseOutlineRegular, IconChecklistOutlineRegular, IconClockOutlineRegular, IconCodeOutlineRegular, IconSearchOutlineRegular, IconSparkleRegular, IconUsersOutlineRegular,
      IconChevronDownOutlineRegular, IconChevronUpOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const WAIT_DELAY_MS = 2000
    const WAIT_CLOCK_MIN_S = 5

    function createToolsViews(shell) {
      const {
        ctx, EMPTY, ACTIVE_RUN,
        useT, useDiffLabels, useToolLabels, localeSnapshot, api, askConfirm, prefStore, settle,
        useNative, useNativeSelector, nativeSource, shallowEqual,
        makeOpenFile, firstText, extractIssueText, firstNonEmptyLine, cancelCauseText, stopReasonText,
        parseJsonSafe, openSubagentAside, isPlainObj, formatCompactDuration,
        sessionBackgroundBinding, sessionBackgroundTasks, isLiveBgTask, orderBackgroundTasks,
        LazyNativeTrace, findBaseToolView, GREP_PATHS_PRIORITY, grepSelfSlot,
      } = shell

      async function runRestartCliStop(sessionId, externalId, itemId, tt) {
        const ok = await askConfirm(tt('bgTaskRestartBody'), {
          title: tt('bgTaskRestartTitle'),
          confirmLabel: tt('bgTaskRestartAction'),
          danger: true,
        })
        if (!ok) return false
        await api({ action: 'native-task-stop', dshSessionId: sessionId, externalId, itemId, mode: 'reconnect' })
        void nativeSource(sessionId).refresh()
        return true
      }

      function AcpBackgroundTaskContent({ sessionId, itemId }) {
        const tt = useT()
        const termLabels = useToolLabels()
        const selected = useNativeSelector(
          sessionId,
          snap => {
            const binding = sessionBackgroundBinding(snap.data, sessionId)
            const task = binding?.backgroundTasks?.find(item => item.id === itemId) ?? null
            return {
              task,
              externalId: binding?.id ?? null,
              deferredEnd: Boolean(binding?.deferredEnd),
            }
          },
          shallowEqual,
        )
        const { task, externalId, deferredEnd } = selected
        const live = isLiveBgTask(task)
        const [polled, setPolled] = React.useState(null)
        const [busy, setBusy] = React.useState('')
        const [opError, setOpError] = React.useState('')
        const [tick, setTick] = React.useState(Date.now)
        const filePath = task?.outputFilePath || ''
        React.useEffect(() => { setPolled(null); setOpError('') }, [sessionId, itemId])
        React.useEffect(() => {
          if (!live) return undefined
          const timer = setInterval(() => {
            if (!document.hidden) setTick(Date.now())
          }, 5_000)
          return () => clearInterval(timer)
        }, [live])
        React.useEffect(() => {
          if (!live || !filePath || !externalId) return undefined
          let alive = true
          const load = async () => {
            if (document.hidden) return
            try {
              const res = await api({ action: 'native-task-output', dshSessionId: sessionId, externalId, itemId })
              if (alive && res && typeof res.output === 'string') setPolled(res)
            } catch {}
          }
          void load()
          const timer = setInterval(() => {
            if (!document.hidden) void load()
          }, 2_000)
          return () => { alive = false; clearInterval(timer) }
        }, [live, filePath, externalId, sessionId, itemId])
        if (!task) return null
        const command = task.command || task.label
        const output = polled?.output || task.output || ''
        const isTruncated = Boolean(polled?.outputTruncated ?? task.outputTruncated)
        const ageMs = Number.isFinite(task.lastActivityAt) ? Math.max(0, tick - task.lastActivityAt) : 0
        const ageLabel = live && ageMs >= 10_000 ? tt('bgTaskLastActive', { duration: formatCompactDuration(ageMs, tt) }) : ''
        const runAction = async (kind, fn) => {
          if (busy) return
          setBusy(kind)
          setOpError('')
          try {
            await fn()
            void nativeSource(sessionId).refresh()
          } catch (error) {
            setOpError(error?.message || String(error))
          } finally {
            setBusy('')
          }
        }
        const showMeta = Boolean(task.subActivity || task.subCallCount > 0 || task.taskId || ageLabel || task.detached)
        return h('div', { className: 'aw-bg-panel' },
          showMeta ? h('div', { className: 'aw-bg-meta' },
            task.subActivity ? h('span', null, tt('bgTaskSubStep', { step: task.subActivity })) : null,
            task.subCallCount > 0 ? h('span', null, tt('bgTaskSubCalls', { n: task.subCallCount })) : null,
            task.taskId ? h('span', null, task.taskId) : null,
            task.detached ? h('span', null, tt('bgTaskDetached')) : null,
            ageLabel ? h('span', null, ageLabel) : null) : null,
          live && !output ? h('div', { className: 'aw-bg-note' }, tt(task.canStop || filePath ? 'bgTaskRunningHint' : 'bgTaskRunningOpaque')) : null,
          task.uncertainStop ? h('div', { className: 'aw-bg-note' }, tt('bgTaskUncertainStop')) : null,
          isTruncated ? h('div', { className: 'aw-bg-note' }, tt('bgTaskTruncated')) : null,
          opError ? h('div', { className: 'aw-bg-note', 'data-error': true }, opError) : null,
          h('div', { className: 'aw-bg-actions' },
            live && deferredEnd ? h('button', {
              type: 'button',
              className: 'aw-bg-btn',
              disabled: Boolean(busy),
              onClick: () => { void runAction('detach', () => api({ action: 'native-detach', dshSessionId: sessionId, externalId })) },
            }, tt('bgTaskActionDetach')) : null,
            live && task.canStop ? h('button', {
              type: 'button',
              className: 'aw-bg-btn',
              'data-tone': 'danger',
              disabled: Boolean(busy),
              onClick: () => { void runAction('rpc', () => api({ action: 'native-task-stop', dshSessionId: sessionId, externalId, itemId, mode: 'rpc' })) },
            }, tt('waitStop')) : null,
            live && !task.canStop && task.taskId ? h('button', {
              type: 'button',
              className: 'aw-bg-btn',
              disabled: Boolean(busy),
              onClick: () => { void runAction('agent', () => api({ action: 'native-task-stop', dshSessionId: sessionId, externalId, itemId, mode: 'agent' })) },
            }, tt('bgTaskActionAgentStop')) : null,
            (live || task.uncertainStop) && !task.canStop ? h('button', {
              type: 'button',
              className: 'aw-bg-btn',
              'data-tone': 'danger',
              disabled: Boolean(busy),
              onClick: () => { void runAction('reconnect', () => runRestartCliStop(sessionId, externalId, itemId, tt)) },
            }, tt('bgTaskActionRestart')) : null,
            (!live || task.isDaemon || task.detached) ? h('button', {
              type: 'button',
              className: 'aw-bg-btn',
              disabled: Boolean(busy),
              onClick: () => { void runAction('dismiss', () => api({ action: 'native-task-dismiss', dshSessionId: sessionId, externalId, itemId })) },
            }, tt('bgTaskActionDismiss')) : null),
          task.wakeupSummary ? h('div', { className: 'aw-bg-wakeup' },
            h('strong', null, `${tt('bgTaskWakeupTitle')}: `),
            task.wakeupSummary) : null,
          h(TerminalBlock, {
            command,
            output: output || undefined,
            running: live,
            copyText: command,
            runStateDot: false,
            exitCode: Number.isInteger(task.exitCode) ? task.exitCode : undefined,
            maxLines: Number.POSITIVE_INFINITY,
            labels: termLabels,
          }))
      }

      function formatWaitDuration(seconds, tt) {
        const total = Math.max(1, Math.floor(seconds))
        if (total < 60) return tt('waitSec', { s: total })
        return tt('waitMinSec', { m: Math.floor(total / 60), s: total % 60 })
      }

      function AcpWaitNode(props) {
        const tt = useT()
        const running = typeof props.useSession === 'function' ? props.useSession(s => s.running) : true
        const view = useNative(props.sessionId)
        const data = props.node.data
        const activityKey = `${data.turn}:${data.lastSeq}:${data.lastActivityAt}`
        const sinceRef = React.useRef({
          key: activityKey,
          at: typeof data.lastActivityAt === 'number' && data.lastActivityAt <= Date.now() && Date.now() - data.lastActivityAt < 3_600_000
            ? data.lastActivityAt
            : Date.now(),
        })
        if (sinceRef.current.key !== activityKey) {
          sinceRef.current = { key: activityKey, at: Date.now() }
        }
        const since = sinceRef.current.at
        const [now, setNow] = React.useState(Date.now)
        const [busy, setBusy] = React.useState('')
        const route = view.data?.selected?.provider
        const isAcp = typeof route === 'string' && route.startsWith('acp-')
        const binding = isAcp ? sessionBackgroundBinding(view.data, props.sessionId) : null
        const activeRun = binding?.native?.runs?.at(-1)
        const waitingForInput = Boolean(binding?.interactions?.length)
        const pendingChildCount = React.useMemo(
          () => (view.data?.sessions ?? EMPTY).filter(s => s.native?.sessionId !== props.sessionId && (s.interactions?.length ?? 0) > 0).length,
          [view.data, props.sessionId],
        )
        const liveBgTasks = React.useMemo(
          () => orderBackgroundTasks(sessionBackgroundTasks(view.data, props.sessionId).filter(isLiveBgTask)),
          [view.data, props.sessionId],
        )
        const hasBgTasks = liveBgTasks.length > 0
        const active = Boolean(running && isAcp && !waitingForInput && (!activeRun || ACTIVE_RUN.has(activeRun.state)) && (hasBgTasks || pendingChildCount > 0 || data.phase === 'text'))
        React.useEffect(() => {
          if (!active) return undefined
          const elapsed = Date.now() - since
          let interval = null
          const startTick = () => {
            setNow(Date.now())
            interval = setInterval(() => {
              if (!document.hidden) setNow(Date.now())
            }, 1000)
          }
          if (hasBgTasks || pendingChildCount > 0 || elapsed >= WAIT_DELAY_MS) {
            startTick()
            return () => { if (interval) clearInterval(interval) }
          }
          const timer = setTimeout(startTick, WAIT_DELAY_MS - elapsed)
          return () => {
            clearTimeout(timer)
            if (interval) clearInterval(interval)
          }
        }, [active, since, hasBgTasks, pendingChildCount])
        if (!active) return null
        const elapsedMs = Math.max(0, now - since)
        if (!hasBgTasks && pendingChildCount === 0 && elapsedMs < WAIT_DELAY_MS) return null
        const lead = hasBgTasks ? liveBgTasks[0] : null
        let label = ''
        if (pendingChildCount > 0) {
          label = tt('waitChildApproval', { n: pendingChildCount })
        } else if (lead) {
          const rawLead = lead.subActivity ? `${lead.label} (${lead.subActivity})` : lead.label
          const leadLabel = rawLead.length > 56 ? `${rawLead.slice(0, 55)}…` : rawLead
          const bgStart = Math.min(...liveBgTasks.map(item => Number.isFinite(item.startedAt) ? item.startedAt : since))
          const bgElapsedSec = Math.floor(Math.max(0, now - bgStart) / 1000)
          const bgDuration = bgElapsedSec >= 1 ? formatCompactDuration(bgElapsedSec * 1000, tt) : ''
          label = liveBgTasks.length === 1
            ? (bgDuration ? tt('waitBgSingleElapsed', { label: leadLabel, duration: bgDuration }) : tt('waitBgSingle', { label: leadLabel }))
            : (bgDuration ? tt('waitBgManyElapsed', { n: liveBgTasks.length, label: leadLabel, duration: bgDuration }) : tt('waitBgMany', { n: liveBgTasks.length, label: leadLabel }))
          const latestBeat = Math.max(...liveBgTasks.map(item => Number.isFinite(item.lastActivityAt) ? item.lastActivityAt : bgStart))
          const silentMs = Math.max(0, now - latestBeat)
          if (silentMs >= 45_000) {
            label = `${label} · ${tt('waitSilent', { duration: formatCompactDuration(silentMs, tt) })}`
          }
        } else {
          const elapsedSec = Math.floor(elapsedMs / 1000)
          const providerLabel = view.data?.providers.find(p => p.route === route)?.label ?? ''
          const duration = elapsedSec >= WAIT_CLOCK_MIN_S ? formatWaitDuration(elapsedSec, tt) : ''
          label = providerLabel
            ? (duration ? tt('waitNextElapsed', { name: providerLabel, duration }) : tt('waitNext', { name: providerLabel }))
            : (duration ? tt('waitNextGenericElapsed', { duration }) : tt('waitNextGeneric'))
        }
        const canDetach = Boolean(binding?.id && binding.deferredEnd)
        const canStopLead = Boolean(binding?.id && lead)
        const onDetach = async () => {
          if (!binding?.id || busy) return
          setBusy('detach')
          try {
            await api({ action: 'native-detach', dshSessionId: props.sessionId, externalId: binding.id })
            void nativeSource(props.sessionId).refresh()
          } catch {} finally {
            setBusy('')
          }
        }
        const onStopLead = async () => {
          if (!binding?.id || !lead || busy) return
          setBusy('stop')
          try {
            if (lead.stopStrategy === 'reconnect') {
              await runRestartCliStop(props.sessionId, binding.id, lead.id, tt)
            } else {
              await api({ action: 'native-task-stop', dshSessionId: props.sessionId, externalId: binding.id, itemId: lead.id, mode: 'auto' })
              void nativeSource(props.sessionId).refresh()
            }
          } catch {} finally {
            setBusy('')
          }
        }
        return h('div', { className: 'acpw aw-wait', role: 'status', 'aria-live': 'polite' },
          h('span', { className: 'aw-wait-icon', 'aria-hidden': true }, h(IconSparkleRegular, { size: 14 })),
          h(TextShimmer, { active: true, className: 'aw-wait-text', title: label }, label),
          (canDetach || canStopLead) ? h('span', { className: 'aw-wait-actions' },
            canDetach ? h('button', {
              type: 'button',
              className: 'aw-wait-btn',
              disabled: Boolean(busy),
              onClick: () => { void onDetach() },
            }, tt('waitDetach')) : null,
            canStopLead ? h('button', {
              type: 'button',
              className: 'aw-wait-btn',
              disabled: Boolean(busy),
              onClick: () => { void onStopLead() },
            }, tt(lead.stopStrategy === 'reconnect' ? 'waitRestartCli' : 'waitStop')) : null) : null)
      }

      const collapsedRepliesKey = 'dsh-acp-workbench:collapsed-replies:v1'
      const MAX_COLLAPSED_REPLIES = 300
      let collapsedReplies = new Set()
      const collapsedReplyListeners = new Set()
      try {
        const stored = JSON.parse(prefStore()?.getItem(collapsedRepliesKey) ?? '[]')
        if (Array.isArray(stored)) collapsedReplies = new Set(stored.filter(item => typeof item === 'string').slice(-MAX_COLLAPSED_REPLIES))
      } catch {}
      const subscribeCollapsedReplies = listener => { collapsedReplyListeners.add(listener); return () => collapsedReplyListeners.delete(listener) }
      const isReplyCollapsed = key => collapsedReplies.has(key)
      const setReplyCollapsed = (key, value) => {
        if (collapsedReplies.has(key) === value) return
        const next = new Set(collapsedReplies)
        if (value) {
          next.add(key)
          while (next.size > MAX_COLLAPSED_REPLIES) next.delete(next.values().next().value)
        } else next.delete(key)
        collapsedReplies = next
        try { prefStore()?.setItem(collapsedRepliesKey, JSON.stringify([...next])) } catch {}
        for (const listener of collapsedReplyListeners) listener()
      }
      function replyPreviewLine(text) {
        for (const line of text.split(/\r?\n/u)) {
          const clean = line.trim().replace(/^#{1,6}\s+|^>\s*|^[-*+]\s+|`+/gu, '').trim()
          if (clean) return clean.length > 72 ? `${clean.slice(0, 71)}…` : clean
        }
        return ''
      }
      function AcpTurnReplyToggle({ sessionId, turn, seq, openFile }) {
        const tt = useT()
        const btnRef = React.useRef(null)
        const [traceOpen, setTraceOpen] = React.useState(false)
        const steps = (turn?.steps ?? EMPTY).map(step => step.data.get('assistant-step')).filter(Boolean)
        const acpStep = steps.findLast(step => step.finalNode?.source?.provider?.startsWith('acp-'))
        const acpProvider = acpStep?.finalNode?.source?.provider ?? null
        const turnNo = turn?.turn
        const turnMeta = useNativeSelector(
          sessionId,
          snap => {
            const data = snap.data
            if (!data) return null
            const matchedSession = acpProvider
              ? data.sessions.find(s => s.native?.route === acpProvider)
              : data.sessions.find(s => s.native?.sessionId === sessionId && s.native.runs.some(r => r.turn === turnNo))
            const matchedRun = matchedSession?.native?.runs.findLast(r => r.turn === turnNo) ?? null
            const route = acpProvider ?? matchedSession?.native?.route ?? null
            if (!route?.startsWith('acp-') || !matchedRun) return null
            const providerLabel = data.providers.find(p => p.route === route)?.label ?? route.slice(4)
            return {
              route,
              providerLabel,
              sessionId: matchedSession.id,
              cwd: matchedSession.cwd ?? null,
              runId: matchedRun.id,
              runState: matchedRun.state,
              runNativeVersion: matchedRun.nativeVersion ?? 1,
              runTools: matchedRun.tools ?? 0,
              runError: matchedRun.error ?? null,
              runCancelCause: matchedRun.cancelCause ?? null,
              runCancelReason: matchedRun.cancelReason ?? null,
              runStopReason: matchedRun.stopReason ?? null,
            }
          },
          shallowEqual,
        )
        const visibleBlocks = steps.flatMap(step => (step.blocks ?? EMPTY).filter(block =>
          block.kind !== 'reasoning' && block.kind !== 'tool-call' && (block.kind !== 'text' || block.text.trim() !== '')))
        const isV2AcpTurn = !!turnMeta && turnMeta.runNativeVersion >= 2
        const isAcpReply = !!turnMeta && !(turnMeta.runNativeVersion >= 2) && visibleBlocks.length > 0
        const messageId = acpStep?.finalNode?.messageId ?? steps.at(-1)?.finalNode?.messageId
        const replyKey = `${sessionId}:${turnNo ?? 0}:${messageId ?? seq}`
        const collapsed = React.useSyncExternalStore(
          subscribeCollapsedReplies,
          () => isAcpReply && isReplyCollapsed(replyKey),
          () => false,
        )
        React.useLayoutEffect(() => {
          const container = btnRef.current?.closest('[data-chat-flow-kind="turn-tail"]')?.parentElement
          if (!isAcpReply || turnNo == null || !container) return undefined
          const selector = `[data-chat-flow-kind="assistant-step"][data-chat-turn="${CSS.escape(String(turnNo))}"]:not([data-chat-group-part="reasoning"])`
          const targets = [...container.querySelectorAll(selector)]
          const reveal = () => setReplyCollapsed(replyKey, false)
          for (const element of targets) {
            if (collapsed) {
              element.setAttribute('hidden', 'until-found')
              element.setAttribute('data-acp-reply-hidden', 'true')
              element.addEventListener('beforematch', reveal)
            } else if (element.hasAttribute('data-acp-reply-hidden')) {
              element.removeAttribute('hidden')
              element.removeAttribute('data-acp-reply-hidden')
            }
          }
          return () => {
            for (const element of targets) {
              element.removeEventListener('beforematch', reveal)
              if (element.hasAttribute('data-acp-reply-hidden')) {
                element.removeAttribute('hidden')
                element.removeAttribute('data-acp-reply-hidden')
              }
            }
          }
        }, [isAcpReply, collapsed, replyKey, turnNo, steps.length])
        if (isV2AcpTurn) {
          const active = ACTIVE_RUN.has(turnMeta.runState)
          const errorFull = extractIssueText(turnMeta.runError)
          const errorLine = firstNonEmptyLine(errorFull)
          const hasAlert = Boolean(errorFull || turnMeta.runState === 'failed' || turnMeta.runState === 'interrupted')
          const dotState = active ? 'ongoing' : turnMeta.runState === 'failed' || (turnMeta.runState !== 'interrupted' && Boolean(errorFull)) ? 'error' : turnMeta.runState === 'interrupted' ? 'warning' : null
          const toolCount = turnMeta.runTools > 0 ? (turnMeta.runTools === 1 ? tt('traceTool') : tt('traceTools', { n: turnMeta.runTools })) : null
          const resolvedOpenFile = openFile ?? makeOpenFile(sessionId, turnMeta.cwd, turnMeta.hostId ?? turnMeta.host?.id)
          const cancelText = turnMeta.runState === 'interrupted' ? cancelCauseText(turnMeta.runCancelCause, turnMeta.runCancelReason, tt) : ''
          const stopText = turnMeta.runStopReason && turnMeta.runStopReason !== 'end_turn' ? stopReasonText(turnMeta.runStopReason, tt) : ''
          const alertText = hasAlert && !active ? errorLine || cancelText || stopText || tt(turnMeta.runState === 'interrupted' ? 'turnInterrupted' : 'turnFailed') : ''
          return h('div', { className: 'acpw aw-v2-trace' },
            h('button', {
              type: 'button',
              className: 'aw-v2-trace-btn',
              'aria-expanded': traceOpen,
              title: tt('turnTraceHint'),
              onClick: () => setTraceOpen(v => !v),
            },
            dotState ? (() => { const traceDot = settle(dotState, active); return h(StateDot, { state: traceDot, size: traceDot === 'ongoing' ? undefined : 7 }) })() : null,
            h('span', null, tt(traceOpen ? 'turnTraceHide' : 'turnTrace')),
            toolCount ? h('span', { className: 'aw-muted' }, `· ${toolCount}`) : null,
            hasAlert && !traceOpen && stopText && errorLine ? h('span', { className: 'aw-muted' }, `· ${stopText}`) : null,
            h(traceOpen ? IconChevronUpOutlineRegular : IconChevronDownOutlineRegular, { size: 12 })),
            alertText ? h('div', { className: 'aw-v2-alert', 'data-tone': turnMeta.runState === 'interrupted' && !errorLine ? 'warn' : undefined, role: 'status' },
              h('span', { className: 'aw-v2-alert-text', title: errorFull || undefined }, alertText),
              h('button', { type: 'button', className: 'aw-link-btn', 'aria-expanded': traceOpen, onClick: () => setTraceOpen(v => !v) }, tt(traceOpen ? 'turnHideTrace' : 'turnShowTrace'))) : null,
            traceOpen ? h(LazyNativeTrace, {
              sessionId,
              openFile: resolvedOpenFile,
              reference: { sessionId: turnMeta.sessionId, turnId: turnMeta.runId },
              collapsible: false,
              defaultOpen: true,
            }) : null)
        }
        if (!isAcpReply) return null
        const providerLabel = turnMeta.providerLabel
        const fullText = visibleBlocks.filter(b => b.kind === 'text').map(b => b.text).join('\n\n')
        const lineCount = fullText.trim() ? fullText.trim().split(/\r?\n/u).length : 0
        const imageCount = visibleBlocks.filter(b => b.kind === 'image').length
        const preview = replyPreviewLine(fullText)
        const meta = [
          lineCount ? tt('replyLines', { n: lineCount }) : null,
          imageCount ? tt('replyImages', { n: imageCount }) : null,
          preview || null,
        ].filter(Boolean).join(' · ')
        const toggle = () => {
          const next = !collapsed
          setReplyCollapsed(replyKey, next)
          if (next) requestAnimationFrame(() => btnRef.current?.scrollIntoView({ block: 'nearest' }))
        }
        if (!collapsed) {
          return h('button', {
            ref: btnRef, type: 'button', className: 'acpw aw-reply-toggle', 'data-open': 'true',
            'aria-expanded': true, 'aria-label': `${tt('collapseReply')} · ${providerLabel}`, onClick: toggle,
          }, h('span', null, tt('collapseReply')), h(IconChevronUpOutlineRegular, { size: 14 }))
        }
        const interrupted = steps.some(step => step.finalNode?.interrupted)
        return h('button', {
          ref: btnRef, type: 'button', className: 'acpw aw-reply-toggle',
          'aria-expanded': false, 'aria-label': `${tt('expandReply')} · ${providerLabel}`, onClick: toggle,
        },
          h(StateDot, { state: interrupted ? 'warning' : 'done', size: 8 }),
          h('span', null, tt('replyCollapsed', { name: providerLabel })),
          meta ? h('span', { className: 'aw-ellipsis', title: preview || meta }, meta) : null,
          h(IconChevronDownOutlineRegular, { size: 14, className: 'aw-trace-chevron' }))
      }
      function tvParseArgs(block) {
        const raw = ('kind' in block ? block.call?.argsRaw : block.argsRaw) ?? ''
        try {
          const parsed = JSON.parse(raw)
          if (isPlainObj(parsed)) return { raw, args: parsed }
        } catch {}
        return { raw, args: null }
      }
      function tvResultText(block) {
        if (!('kind' in block)) return null
        const parts = []
        for (const item of block.content ?? EMPTY) {
          if (item?.type === 'text' && typeof item.text === 'string') parts.push(item.text)
          else if (item) parts.push(JSON.stringify(item, null, 2))
        }
        if (!parts.length && block.error !== undefined) parts.push(`${block.error.name ?? 'Error'}: ${block.error.code ?? ''}`)
        return parts.join('\n') || null
      }
      function tvState(phase, block) {
        if (phase === 'preparing') return 'preparing'
        if (!('kind' in block)) return 'running'
        if (block.error?.code === 'interrupted') return 'stopped'
        return block.isError ? 'error' : 'ok'
      }
      function tvFirstLine(text) {
        if (typeof text !== 'string') return ''
        const lines = text.split(/\r?\n/u)
        let i = 0
        while (i < lines.length && !lines[i].trim()) i++
        if (i < lines.length && lines[i].trim() === '---') {
          let end = i + 1
          while (end < lines.length && lines[end].trim() !== '---') end++
          if (end < lines.length) i = end + 1
        }
        for (; i < lines.length; i++) {
          const raw = lines[i].trim()
          if (!raw || /^[-*_]{3,}$/u.test(raw) || /^(?:\/\/|#)\s*@options\b/iu.test(raw)) continue
          const clean = raw.replace(/^#{1,6}\s+/u, '').trim()
          if (clean) return clean.length > 100 ? `${clean.slice(0, 99)}…` : clean
        }
        return ''
      }

      function tvFirstCodeLine(text) {
        if (typeof text !== 'string') return ''
        for (const line of text.split(/\r?\n/u)) {
          const raw = line.trim()
          if (!raw || /^(?:\/\/|#)\s*@options\b/iu.test(raw) || raw.startsWith('#!') || /^['"]use strict['"];?$/u.test(raw) || raw.startsWith('//') || /^#(?!\s*include)/u.test(raw)) continue
          return raw.length > 100 ? `${raw.slice(0, 99)}…` : raw
        }
        return tvFirstLine(text)
      }

      function tvCodemodeSummary(args, block) {
        const counts = new Map()
        const pushName = raw => {
          if (typeof raw !== 'string' || !raw) return
          const mcp = /^mcp__[^_]+(?:_[^_]+)*__(.+)$/u.exec(raw)
          const label = mcp ? mcp[1] : raw
          counts.set(label, (counts.get(label) ?? 0) + 1)
        }
        if (Array.isArray(block?.subCalls) && block.subCalls.length > 0) {
          for (const sub of block.subCalls) pushName(sub?.call?.name ?? sub?.name)
        }
        if (counts.size > 0) {
          return [...counts].slice(0, 5).map(([k, n]) => (n > 1 ? `${k} × ${n}` : k)).join(', ')
        }
        const desc = firstText(args?.description)
        if (desc && !/^\/\/\s*@options\b/iu.test(desc)) return tvFirstLine(desc)
        const code = typeof args?.code === 'string' ? args.code : ''
        if (code) {
          const callRe = /\btools(?:\.([a-zA-Z_$][\w$]*)|\[['"]([a-zA-Z0-9_$-]+)['"]\])\s*\(/gu
          let m
          while ((m = callRe.exec(code)) !== null) pushName(m[1] ?? m[2])
          if (counts.size > 0) {
            return [...counts].slice(0, 5).map(([k, n]) => (n > 1 ? `${k} × ${n}` : k)).join(', ')
          }
          return tvFirstCodeLine(code)
        }
        return ''
      }

      function GrepPathsRow(props) {
        const tt = useT()
        const localeSnap = localeSnapshot()
        const localeRev = localeSnap?.revision ?? localeSnap
        const labels = useToolLabels()
        const { expanded, toggle } = props.useDisclosure()
        const { phase, block, inspect, sessionId } = props
        const meta = isPlainObj(block?.meta) ? block.meta : null
        const isPathsResult = phase === 'result' && 'kind' in block && !block.isError && meta?.shape === 'paths' && Array.isArray(meta.paths)
        const base = isPathsResult ? undefined : findBaseToolView('grep', grepSelfSlot, GREP_PATHS_PRIORITY)
        const baseInjected = React.useMemo(() => {
          if (!base) return undefined
          const injectFn = base.inject ?? base.options?.inject
          const injected = typeof injectFn === 'function' ? injectFn(sessionId) : undefined
          return injected && typeof injected === 'object' ? injected : undefined
        }, [base, sessionId])
        const baseProps = React.useMemo(() => {
          if (!base) return null
          const baseLocale = base.locale ?? base.options?.locale
          const boundT = baseLocale && baseLocale !== 'conversation' ? ctx.locale.bind(baseLocale) : undefined
          const baseT = boundT ? (key, params) => boundT(key, params) : undefined
          if (!baseInjected && !baseT) return null
          return {
            ...baseInjected,
            ...(baseT ? { t: baseT } : undefined),
          }
        }, [base, baseInjected, localeRev])
        if (!isPathsResult) {
          return base ? h(base.component, baseProps ? { ...props, ...baseProps } : props) : null
        }
        const { args } = tvParseArgs(block)
        const pattern = firstText(args?.pattern)
        const dir = firstText(args?.path)
        const summary = [pattern, dir].filter(Boolean).join(' · ')
        const paths = meta.paths.filter(p => typeof p === 'string')
        const total = Number.isInteger(meta.total) && meta.total >= 0 ? meta.total : paths.length
        return h('div', { className: 'acpw aw-tv-card', 'data-inspect-scope': '', 'data-tool': 'grep', 'data-state': 'ok' },
          h(DisclosureRow, {
            rowClassName: 'aw-tv-row',
            icon: h(IconSearchOutlineRegular, { size: 14 }),
            title: tt('tool.grepPaths'),
            running: false,
            open: expanded,
            expandable: true,
            expandOnRowClick: true,
            keepContentWhenOpen: true,
            onToggle: toggle,
            collapsedContent: summary ? h(React.Fragment, null,
              h('span', { className: 'aw-tv-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
              h('span', { className: 'aw-tv-summary', title: summary }, h(TextShimmer, null, summary))) : null,
          },
          expanded ? h('div', { className: 'aw-tv-body' },
            h(SearchBlock, { kind: 'paths', paths, total, truncated: meta.truncated === true, labels, maxLines: 8, className: 'aw-tv-block' }),
            inspect ? h(InspectButton, { label: tt('tool.inspect'), onClick: inspect }) : null) : null))
      }

      const ACP_TOOLVIEW_SPECS = {
        ExitPlanMode: { icon: IconChecklistOutlineRegular, titleKey: 'tool.exitPlanMode', mode: 'plan' },
        EnterPlanMode: { icon: IconChecklistOutlineRegular, titleKey: 'tool.enterPlanMode', mode: 'plan' },
        memory_recall: { icon: IconBrowseOutlineRegular, titleKey: 'tool.memoryRecall', mode: 'memory' },
        SemanticSearch: { icon: IconSearchOutlineRegular, titleKey: 'tool.semanticSearch', mode: 'search' },
        codebase_search: { icon: IconSearchOutlineRegular, titleKey: 'tool.semanticSearch', mode: 'search' },
        search_tool: { icon: IconSearchOutlineRegular, titleKey: 'tool.searchTool', mode: 'search' },
        tool_search: { icon: IconSearchOutlineRegular, titleKey: 'tool.toolSearch', mode: 'search', priority: 5 },
        codemode: { icon: IconCodeOutlineRegular, titleKey: 'tool.codemode', mode: 'codemode', priority: 5 },
        run_workflow: { icon: IconCodeOutlineRegular, titleKey: 'tool.workflow', mode: 'workflow' },
        manage_task: { icon: IconChecklistOutlineRegular, titleKey: 'tool.task', mode: 'task' },
        TaskCreate: { icon: IconChecklistOutlineRegular, titleKey: 'tool.TaskCreate', mode: 'task' },
        TaskUpdate: { icon: IconChecklistOutlineRegular, titleKey: 'tool.TaskUpdate', mode: 'task' },
        TaskList: { icon: IconChecklistOutlineRegular, titleKey: 'tool.TaskList', mode: 'task' },
        TaskGet: { icon: IconChecklistOutlineRegular, titleKey: 'tool.TaskGet', mode: 'task' },
        TaskStop: { icon: IconChecklistOutlineRegular, titleKey: 'tool.TaskStop', mode: 'task' },
        schedule: { icon: IconClockOutlineRegular, titleKey: 'tool.schedule', mode: 'schedule' },
        Monitor: { icon: IconClockOutlineRegular, titleKey: 'tool.monitor', mode: 'generic' },
        swarm: { icon: IconUsersOutlineRegular, titleKey: 'tool.swarm', mode: 'swarm' },
        manage_subagents: { icon: IconUsersOutlineRegular, titleKey: 'tool.subagents', mode: 'generic' },
        define_subagent: { icon: IconUsersOutlineRegular, titleKey: 'tool.defineSubagent', mode: 'subagent_def' },
        ListAgents: { icon: IconUsersOutlineRegular, titleKey: 'tool.subagents', mode: 'generic' },
        spawn_agent: { icon: IconUsersOutlineRegular, titleKey: 'tool.spawnAgent', mode: 'spawn_agent' },
        list_providers: { icon: IconSparkleRegular, titleKey: 'tool.listProviders', mode: 'generic' },
        read_agent_result: { icon: IconBrowseOutlineRegular, titleKey: 'tool.readAgentResult', mode: 'read_agent' },
      }

      function acpToolSummary(mode, args, block) {
        if (mode === 'codemode') return tvCodemodeSummary(args, block)
        if (!args) return ''
        if (mode === 'spawn_agent') {
          return [
            firstText(args.name, args.label),
            firstText(args.provider) || 'dsh',
            firstText(args.model),
            args.isolation === 'worktree' ? (firstText(args.branch) || 'worktree') : '',
          ].filter(Boolean).join(' · ')
        }
        if (mode === 'read_agent') return firstText(args.agent) || ''
        if (mode === 'plan') return tvFirstLine(args.plan) || firstText(args.planFilePath, args.reason) || ''
        if (mode === 'memory') {
          const paths = Array.isArray(args.paths) ? args.paths.filter(p => typeof p === 'string') : EMPTY
          return firstText(args.query) || paths.slice(0, 3).join(', ')
        }
        if (mode === 'search') return firstText(args.query, args.Query, args.pattern) || ''
        if (mode === 'workflow') return firstText(args.Description, args.ScriptPath) || tvFirstCodeLine(args.Script ?? args.code) || ''
        if (mode === 'schedule') {
          const timing = firstText(args.CronExpression)
            ?? (Number.isFinite(args.DurationSeconds) ? `${args.DurationSeconds}s` : undefined)
          const flags = [args.IsDaemon ? 'daemon' : '', Number.isInteger(args.MaxIterations) ? `×${args.MaxIterations}` : ''].filter(Boolean).join(' ')
          return [timing, flags, tvFirstLine(firstText(args.title, args.description, args.subject))].filter(Boolean).join(' · ')
        }
        if (mode === 'swarm') {
          const action = firstText(args.action)
          const count = Array.isArray(args.tasks) && args.tasks.length > 0 ? args.tasks.length
            : Number.isInteger(args.n) && args.n > 1 ? args.n : 0
          const name = firstText(args.name)
          const target = name && count > 0 ? `${name} × ${count}` : name
          const detail = firstText(args.title, args.model) || tvFirstLine(args.brief)
          return [action, target, detail].filter(Boolean).join(' · ')
        }
        if (mode === 'subagent_def') {
          return [firstText(args.Name, args.name), tvFirstLine(args.Description)].filter(Boolean).join(' · ')
        }
        const action = firstText(args.action, args.Action)
        const detail = firstText(args.subject, args.title, args.description, args.name, args.Name, args.CronExpression, args.command, args.status)
          ?? (Number.isFinite(args.DurationSeconds) ? `${args.DurationSeconds}s` : undefined)
        const inputPreview = tvFirstLine(args.Input)
        return [action, detail, inputPreview].filter(Boolean).join(' · ')
      }

      function omitKeys(obj, keys) {
        if (!obj || typeof obj !== 'object') return null
        const out = {}
        for (const [k, v] of Object.entries(obj)) {
          if (!keys.has(k) && v !== undefined && v !== '') out[k] = v
        }
        return Object.keys(out).length > 0 ? out : null
      }

      const taskNames = new Map()
      const taskListeners = new Map()

      function useCliTask(sessionId, toolName, args, output, state, tt) {
        const result = state === 'ok' ? parseJsonSafe(output) : null
        const task = result?.task ?? result
        const created = state === 'ok' ? /^Task #(\S+?)(?::| created successfully:)[ \t]*(.*)$/imu.exec(output ?? '') : null
        const rawId = args?.taskId ?? args?.TaskId ?? args?.task_id ?? task?.id ?? task?.taskId ?? created?.[1]
        const id = typeof rawId === 'string' || Number.isInteger(rawId) ? String(rawId) : null
        const key = sessionId && id != null ? JSON.stringify([sessionId, id]) : null
        const name = firstText(args?.subject, args?.title, args?.description, task?.subject, task?.title, task?.description, created?.[2])?.trim()
        const cached = React.useSyncExternalStore(React.useCallback(listener => {
          if (!key || name) return () => {}
          const listeners = taskListeners.get(key) ?? new Set()
          taskListeners.set(key, listeners)
          listeners.add(listener)
          return () => {
            listeners.delete(listener)
            if (!listeners.size) taskListeners.delete(key)
          }
        }, [key, name]), () => key ? taskNames.get(key) : undefined)
        React.useEffect(() => {
          if (!key || !name || state !== 'ok' || taskNames.get(key) === name) return
          taskNames.set(key, name)
          if (taskNames.size > 256) taskNames.delete(taskNames.keys().next().value)
          taskListeners.get(key)?.forEach(listener => listener())
        }, [key, name, state])
        const status = firstText(args?.status, task?.status, /^Status:[ \t]*(\w+)/imu.exec(output ?? '')?.[1])
        const change = ['pending', 'in_progress', 'completed', 'deleted', 'cancelled', 'failed'].includes(status)
          ? tt('task.' + status) : ''
        const label = name || cached
        const summary = [tvFirstLine(label) || id, change].filter(Boolean).join(toolName === 'TaskUpdate' ? ' → ' : ' · ')
        return { summary, hint: label && id != null ? label + ' · ' + id : label !== summary ? label : undefined }
      }

      function AcpCustomToolRow({ sessionId, toolName, phase, block, openFile, inspect, useDisclosure }) {
        const tt = useT()
        const labels = useDiffLabels()
        const { expanded, toggle } = useDisclosure()
        const spec = ACP_TOOLVIEW_SPECS[toolName]
        const IconComp = spec?.icon ?? IconSparkleRegular
        const state = tvState(phase, block)
        const running = state === 'preparing' || state === 'running'
        const { raw, args } = tvParseArgs(block)
        const output = tvResultText(block)
        const mode = spec?.mode ?? 'generic'
        const action = toolName === 'manage_task' ? firstText(args?.Action, args?.action)?.toLowerCase() : null
        const title = tt(action === 'kill' ? 'tool.TaskStop' : action === 'status' ? 'tool.TaskGet' : action === 'list' ? 'tool.TaskList' : spec?.titleKey ?? 'tool')
        const task = useCliTask(mode === 'task' ? sessionId : null, toolName, mode === 'task' ? args : null, mode === 'task' ? output : null, state, tt)
        const argSummary = mode === 'task' ? task.summary : acpToolSummary(mode, args, block)
        const errorLine = state === 'error' && output ? tvFirstLine(output) : ''
        const summaryBase = state === 'stopped' ? tt('tool.stopped')
          : argSummary || errorLine
        const showErrorBadge = state === 'error' && Boolean(argSummary && errorLine)
        const summaryIsError = state === 'error' && !argSummary && Boolean(errorLine)
        const planPath = mode === 'plan' ? firstText(args?.planFilePath) : undefined
        const planText = mode === 'plan' ? firstText(args?.plan) : undefined
        const memoryPaths = mode === 'memory' && Array.isArray(args?.paths) ? args.paths.filter(p => typeof p === 'string' && p.trim()) : EMPTY
        const workflowScript = mode === 'workflow' || mode === 'codemode' ? firstText(args?.Script, args?.code) : undefined
        const workflowPath = mode === 'workflow' ? firstText(args?.ScriptPath) : undefined
        const spawned = mode === 'spawn_agent' ? parseJsonSafe(output) : null
        const spawnedId = typeof spawned?.sessionId === 'string' && spawned.sessionId ? spawned.sessionId : null
        const spawnedParent = typeof spawned?.parentSessionId === 'string' && spawned.parentSessionId ? spawned.parentSessionId : null
        const spawnedLabel = firstText(spawned?.agent, args?.name, args?.label)
        const proseText = planText
          ?? (mode === 'swarm' ? firstText(args?.brief) : undefined)
          ?? (mode === 'subagent_def' ? firstText(args?.SystemPrompt) : undefined)
          ?? (mode === 'spawn_agent' ? firstText(args?.prompt) : undefined)
        const omitted = new Set(
          mode === 'plan' ? ['plan', 'planFilePath']
            : mode === 'codemode' ? ['code', 'description']
              : mode === 'workflow' ? ['Script', 'ScriptPath', 'code']
                : mode === 'swarm' ? ['brief']
                  : mode === 'subagent_def' ? ['SystemPrompt']
                    : mode === 'spawn_agent' ? ['prompt']
                      : [],
        )
        const remainingArgs = args ? omitKeys(args, omitted) : null
        const inputText = remainingArgs ? JSON.stringify(remainingArgs, null, 2)
          : (!proseText && !workflowScript && !workflowPath && raw && raw !== '{}' ? raw : '')
        const hasBody = Boolean(spawnedId || planPath || workflowPath || proseText || memoryPaths.length || workflowScript || output || inputText)
        const expandable = state !== 'preparing' && hasBody
        const open = expanded && expandable
        const mdLabels = React.useMemo(() => ({
          code: { copyLabel: labels.copy, copiedLabel: labels.copied, toolbarLabels: labels },
          footnotes: '',
        }), [labels])

        return h('div', { className: 'acpw aw-tv-card', 'data-inspect-scope': '', 'data-tool': toolName, 'data-state': state },
          h(DisclosureRow, {
            rowClassName: 'aw-tv-row',
            icon: h(IconComp, { size: 14 }),
            title,
            running,
            open,
            expandable,
            expandOnRowClick: true,
            keepContentWhenOpen: true,
            onToggle: toggle,
            collapsedContent: state === 'preparing' || !summaryBase ? null : h(React.Fragment, null,
              h('span', { className: 'aw-tv-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
              h('span', {
                className: `aw-tv-summary${summaryIsError ? ' aw-tv-error' : state === 'stopped' ? ' aw-tv-stopped' : ''}`,
                title: mode === 'task' ? task.hint : summaryBase,
              }, h(TextShimmer, null, summaryBase)),
              showErrorBadge ? h(Tag, { tone: 'neutral', className: 'aw-tv-err-badge', title: errorLine },
                h('span', { className: 'aw-tv-exit-dot', 'aria-hidden': true }),
                h('span', { className: 'aw-tv-err-text', title: errorLine }, errorLine)) : null),
          },
          open ? h('div', { className: 'aw-tv-body' },
            spawnedId ? h('div', { className: 'aw-tv-files' },
              h('button', { type: 'button', className: 'aw-tv-file', title: spawnedLabel || spawnedId, onClick: () => openSubagentAside(spawnedParent, spawnedId) },
                tt('openInSidebar'), spawnedLabel ? ` · ${spawnedLabel}` : ''),
              h('button', { type: 'button', className: 'aw-tv-file', onClick: () => ctx.uiWorkspace.openSession(spawnedParent ? { parentSessionId: spawnedParent, childSessionId: spawnedId, mode: 'continuable' } : spawnedId) },
                tt('openConversation'))) : null,
            planPath ? h('div', { className: 'aw-tv-files' },
              openFile
                ? h('button', { type: 'button', className: 'aw-tv-file', title: planPath, onClick: () => openFile(planPath) }, tt('tool.openPlanFile'), ' · ', planPath)
                : h(PathLabel, { path: planPath })) : null,
            workflowPath ? h('div', { className: 'aw-tv-files' },
              openFile
                ? h('button', { type: 'button', className: 'aw-tv-file', title: workflowPath, onClick: () => openFile(workflowPath) }, workflowPath)
                : h(PathLabel, { path: workflowPath })) : null,
            memoryPaths.length ? h('div', { className: 'aw-tv-files' },
              memoryPaths.map(path => openFile
                ? h('button', { key: path, type: 'button', className: 'aw-tv-file', title: path, onClick: () => openFile(path) }, path)
                : h(PathLabel, { key: path, path }))) : null,
            proseText ? h('div', { className: 'aw-tv-panel' },
              h('div', { className: 'aw-tv-prose' }, h(MarkdownText, { text: proseText, labels: mdLabels }))) : null,
            workflowScript ? h('div', { className: 'aw-code-window aw-tv-block' },
              h(CodeBlock, { code: workflowScript, lang: mode === 'codemode' ? 'javascript' : 'python', copyLabel: labels.copy, copiedLabel: labels.copied, toolbarLabels: labels })) : null,
            inputText || output ? h('div', { className: 'aw-tv-io' },
              inputText ? h('div', { className: 'aw-tv-io-sec' },
                h('span', { className: 'aw-tv-io-label' }, tt('input')),
                h('span', { className: 'aw-tv-io-text' }, inputText)) : null,
              inputText && output ? h('span', { className: 'aw-tv-io-div', 'aria-hidden': true }) : null,
              output ? h('div', { className: 'aw-tv-io-sec' },
                h('span', { className: 'aw-tv-io-label' }, tt('output')),
                h('span', { className: 'aw-tv-io-text', 'data-error': state === 'error' || undefined }, output)) : null) : null,
            inspect ? h(InspectButton, { label: tt('tool.inspect'), onClick: inspect }) : null) : null))
      }


      return {
        AcpBackgroundTaskContent,
        AcpWaitNode,
        AcpTurnReplyToggle,
        GrepPathsRow,
        AcpCustomToolRow,
      }
    }

    return { createToolsViews }
  },
})
