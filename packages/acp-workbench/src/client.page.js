window.__ModuleLoader__.load({
  id: 'dsh-acp-workbench',
  chunk: 'client.page.js',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const {
      Button, Checkbox, DiffBlock, DisclosureRow, Input, StateDot, Switch, Tag,
      IconChevronDownOutlineRegular, IconPlusOutlineRegular, IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')

    const PAGE_DICTS = {
      en: {
        dirtyBadge: 'Modified',
        catalog: 'Model picker · does not change the current session',
        catalogSummary: '{count} selectable · {pending} unsaved changes',
        saveConfig: 'Save connection settings',
        saveCatalog: 'Save visibility',
        cmdChangedNote: 'Changing command or arguments will clear cached probe results until re-probed.',
        templateApplied: 'Template "{label}" applied to command and arguments.',
        revertTemplate: 'Revert template',
        revertDraft: 'Revert changes',
        diffHeading: 'Pending changes',
        diffCmdPath: 'command & args',
        diffPromptPath: 'systemPromptAppend',
        modelDeltaShow: '+Show',
        modelDeltaHide: '-Hide',
        visibilityDelta: '+{shown} shown / -{hidden} hidden',
        visibilityShownOnly: '+{shown} shown',
        visibilityHiddenOnly: '-{hidden} hidden',
      },
      zh: {
        dirtyBadge: '已修改',
        catalog: '可选模型目录 · 不切换当前会话模型',
        catalogSummary: '可选 {count} · 待保存 {pending}',
        saveConfig: '保存连接设置',
        saveCatalog: '保存显隐',
        cmdChangedNote: '修改命令或参数后会清除缓存的探测结果，需重新检测。',
        templateApplied: '已将模板「{label}」应用到命令与参数。',
        revertTemplate: '撤销模板覆盖',
        revertDraft: '还原修改',
        diffHeading: '待保存变更',
        diffCmdPath: '命令与参数',
        diffPromptPath: '系统提示追加',
        modelDeltaShow: '+显示',
        modelDeltaHide: '-隐藏',
        visibilityDelta: '+{shown} 显示 / -{hidden} 隐藏',
        visibilityShownOnly: '+{shown} 显示',
        visibilityHiddenOnly: '-{hidden} 隐藏',
      },
    }

    function createPage({ ctx, EMPTY, useT, useDiffLabels, useOnline, subscribeLive, api, askConfirm, providerVisibleModels, Json, NativeSelect, knownMcpServers }) {
        const usePageT = () => {
          const tt = useT()
          const snap = ctx.locale?.getSnapshot?.()
          const raw = typeof snap === 'string' ? snap : (snap?.active ?? snap?.locale ?? snap?.lang ?? '')
          const lang = typeof raw === 'string' && raw.toLowerCase().startsWith('zh') ? 'zh' : 'en'
          return (key, params) => {
            const tpl = PAGE_DICTS[lang]?.[key] ?? PAGE_DICTS.en[key] ?? tt(key, params)
            if (!params) return tpl
            return tpl.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m))
          }
        }
        function useWorkbench() {
          const [data, setData] = React.useState({ providers: EMPTY, providerTemplates: EMPTY, activeByProvider: {}, authByProvider: {}, probeByProvider: {}, localUsageByProvider: {}, defaultCwd: '', storageError: null })
          const [ready, setReady] = React.useState(false)
          const [error, setError] = React.useState('')
          const kick = React.useRef(null)
          React.useEffect(() => {
            const controller = new AbortController()
            let loading = false
            let again = false
            const refresh = async () => {
              if (loading) { again = true; return }
              loading = true
              try {
                do {
                  again = false
                  try {
                    const response = await fetch('/acp-workbench/state', { signal: controller.signal })
                    if (!response.ok) throw new Error(`HTTP ${response.status}`)
                    const next = await response.json()
                    if (controller.signal.aborted) return
                    if (again) continue
                    setData(next)
                    setReady(true)
                    setError('')
                  } catch (failure) { if (!controller.signal.aborted) setError(failure.message) }
                } while (again && !controller.signal.aborted)
              } finally { loading = false }
            }
            kick.current = refresh
            void refresh()
            let debounceTimer = null
            let staleWhileHidden = false
            const onVisibility = () => {
              if (typeof document !== 'undefined' && !document.hidden && staleWhileHidden) {
                staleWhileHidden = false
                void refresh()
              }
            }
            if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVisibility)
            const unsubscribe = subscribeLive(change => {
              if (change && change.activityChanged === false && Array.isArray(change.conversations)) return
              if (typeof document !== 'undefined' && document.hidden) {
                staleWhileHidden = true
                return
              }
              if (debounceTimer) return
              debounceTimer = setTimeout(() => {
                debounceTimer = null
                void refresh()
              }, 250)
            })
            return () => {
              clearTimeout(debounceTimer)
              if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVisibility)
              controller.abort()
              unsubscribe()
              kick.current = null
            }
          }, [])
          const applyProvider = provider => setData(old => ({
            ...old,
            providers: old.providers.some(p => p.id === provider.id)
              ? old.providers.map(p => p.id === provider.id ? provider : p)
              : [...old.providers, provider],
          }))
          return { data, ready, error, applyProvider, refresh: () => kick.current?.() }
        }

        const defaultTimeContextFor = (providerId, command) => {
          const id = String(providerId ?? '').trim().toLowerCase()
          const cmd = String(command ?? '').trim().toLowerCase()
          const bin = cmd.split(/[\\/]/u).pop() ?? ''
          return !(id === 'antigravity' || bin === 'agy')
        }
        const normalizePolicyDraft = (policy, providerId, command) => ({
          agentInstructions: policy?.agentInstructions !== false,
          timeContext: typeof policy?.timeContext === 'boolean' ? policy.timeContext : defaultTimeContextFor(providerId, command),
          nowledgeContext: policy?.nowledgeContext !== false,
          systemPromptAppend: policy?.systemPromptAppend === true,
        })
        const argsToText = args => (Array.isArray(args) ? args : []).join('\n')
        const parseArgsText = text => {
          const raw = String(text ?? '').trim()
          if (raw.startsWith('[')) {
            try {
              const parsed = JSON.parse(raw)
              if (Array.isArray(parsed)) return parsed.every(item => typeof item === 'string') ? parsed : null
            } catch {}
          }
          return raw.split(/\r?\n/u).map(line => line.trim()).filter(Boolean)
        }
        const MCP_NAME_RE = /^[A-Za-z0-9_-]{1,64}$/u
        const providerToDraft = provider => provider ? ({
          ...provider,
          args: argsToText(provider.args),
          contextPolicy: normalizePolicyDraft(provider.contextPolicy, provider.id, provider.command),
          additionalDirectoriesText: Array.isArray(provider.additionalDirectories) ? provider.additionalDirectories.join('\n') : '',
          excludedMcpServers: Array.isArray(provider.excludedMcpServers) ? provider.excludedMcpServers : [],
          systemPromptAppend: typeof provider.systemPromptAppend === 'string' ? provider.systemPromptAppend : '',
        }) : blankProvider()
        const blankProvider = () => ({ id: '', label: '', command: '', args: 'acp', contextPolicy: normalizePolicyDraft(null), additionalDirectoriesText: '', excludedMcpServers: [], systemPromptAppend: '' })
        const FALLBACK_PROVIDER_TEMPLATES = [
          { id: 'grok-build', label: 'Grok Build', bin: 'grok', command: 'grok', args: ['agent', 'stdio'] },
          { id: 'antigravity', label: 'Antigravity', bin: 'agy', command: 'agy', args: ['acp'] },
          { id: 'claude-code', label: 'Claude Code', bin: 'claude-agent-acp', command: 'claude-agent-acp', args: [] },
          { id: 'pi', label: 'Pi', bin: 'pi', command: 'pi', args: ['--mode', 'rpc'] },
          { id: 'codex', label: 'Codex', bin: 'codex-acp', command: 'codex-acp', args: [] },
          { id: 'gemini', label: 'Gemini CLI', bin: 'gemini', command: 'gemini', args: ['--acp'] },
          { id: 'opencode', label: 'OpenCode', bin: 'opencode', command: 'opencode', args: ['acp'] },
          { id: 'copilot', label: 'GitHub Copilot', bin: 'copilot', command: 'copilot', args: ['--acp'] },
        ]
        const nextTemplateIdentity = (template, existingIds) => {
          if (!existingIds.has(template.id)) return { id: template.id, label: template.label }
          let suffix = 2
          while (existingIds.has(`${template.id}-${suffix}`)) suffix += 1
          return { id: `${template.id}-${suffix}`, label: `${template.label} ${suffix}` }
        }
        const templateMatchesDraft = (template, draft) => {
          const args = parseArgsText(draft.args)
          if (!args) return false
          const cmd = draft.command.trim()
          const cmdBase = cmd.split(/[\\/]/u).at(-1)
          const sameCmd = cmd === template.command || (template.bin && cmdBase === template.bin)
          return sameCmd && JSON.stringify(args) === JSON.stringify(template.args)
        }
        const formatTokenCount = n => {
          if (!Number.isFinite(n) || n <= 0) return ''
          if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`
          if (n >= 1_000) return `${Math.round(n / 1_000)}K`
          return String(n)
        }
        const authSummary = (status, tt) => {
          if (!status) return ''
          const first = status.accounts?.find(item => item?.active) ?? status.accounts?.[0]
          const identity = first?.email || first?.name || first?.label || ''
          const state = status.state === 'authenticated' || status.state === 'signed_in' ? tt('authSignedIn')
            : status.state === 'unauthenticated' || status.state === 'signed_out' ? tt('authSignedOut')
              : status.state
          return [state, identity].filter(Boolean).join(' · ')
        }

        const formatShortTime = iso => {
          if (!iso) return ''
          const date = new Date(iso)
          if (Number.isNaN(date.getTime())) return ''
          const sameDay = new Date().toDateString() === date.toDateString()
          return new Intl.DateTimeFormat(undefined, sameDay
            ? { hour: '2-digit', minute: '2-digit' }
            : { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }).format(date)
        }

        const formatQuotaWindowLabel = (win, tt) => {
          if (win.windowKind === 'five_hour') return tt('quotaLimit5h')
          if (win.windowKind === 'seven_day') return tt('quotaLimit7d')
          if (win.windowKind === 'monthly') return tt('quotaLimitMonthly')
          if (win.windowKind === 'model_weekly' && win.modelName) return tt('quotaLimitModel7d', { model: win.modelName })
          if (win.windowKind === 'extra_usage') return tt('quotaLimitExtra')
          if (win.windowKind === 'model_window' && win.modelName) {
            return win.windowMinutes ? `${win.modelName} (${+(win.windowMinutes / 60).toFixed(1)}h)` : win.modelName
          }
          if (win.windowKind === 'duration' && win.windowMinutes) {
            return tt('quotaLimitDuration', { hours: +(win.windowMinutes / 60).toFixed(1) })
          }
          return win.label || win.id
        }

        const formatQuotaReset = (win, tt) => {
          if (win.resetsAt) {
            const formatted = formatShortTime(win.resetsAt)
            if (formatted) return tt('quotaResetsAt', { time: formatted })
          }
          if (win.resetsText) return tt('quotaResetsAt', { time: win.resetsText })
          return ''
        }

        const quotaTone = win => {
          if (win.status === 'rejected' || (typeof win.usedPercent === 'number' && win.usedPercent >= 95)) return 'error'
          if (win.status === 'allowed_warning' || (typeof win.usedPercent === 'number' && win.usedPercent >= 80)) return 'warn'
          return 'accent'
        }

        const effectiveAccount = (provider, authStatus) => {
          const cached = provider?.subscription?.account
          const liveFirst = authStatus?.accounts?.find(item => item?.active) ?? authStatus?.accounts?.[0]
          const liveState = authStatus?.state === 'authenticated' || authStatus?.state === 'signed_in' ? 'authenticated'
            : authStatus?.state === 'unauthenticated' || authStatus?.state === 'signed_out' ? 'unauthenticated'
              : liveFirst ? 'authenticated' : undefined
          const tierName = provider?.advertised?.meta?.tier?.name
          const state = liveState ?? cached?.state ?? (tierName ? 'authenticated' : 'unknown')
          const email = liveFirst?.email ?? cached?.email
          const name = liveFirst?.name ?? cached?.name
          const label = liveFirst?.label ?? cached?.label
          const plan = cached?.plan ?? liveFirst?.subscriptionType ?? tierName
          const authDetail = cached?.authDetail ?? liveFirst?.description ?? liveFirst?.detail
          return { state, email, name, label, plan, authDetail }
        }

        const quotaNoteText = (sub, tt) => {
          if (!sub) return tt('quotaHintUnfetched')
          if (sub.quotaNote === 'signed_out') return tt('quotaNoteSignedOut')
          if (sub.quotaNote === 'cli_not_exposed') return tt('quotaNoteCliNotExposed')
          if (sub.quotaNote === 'acp_not_exposed') return tt('quotaNoteAcpNotExposed')
          if (sub.quotaNote === 'custom_endpoint_or_api') return tt('quotaNoteCustomOrApi')
          return ''
        }

        function SubscriptionCard({ provider, authStatus, localUsage, authMethods, canLogout, busy, refreshing, authBusy, onRefresh, onAuthenticate, onLogout }) {
          const tt = useT()
          const sub = provider?.subscription ?? null
          const account = effectiveAccount(provider, authStatus)
          const windows = sub?.windows ?? EMPTY
          const methods = Array.isArray(authMethods) ? authMethods : EMPTY
          const [selectedMethod, setSelectedMethod] = React.useState(methods[0]?.id ?? '')
          React.useEffect(() => {
            if (!methods.length) setSelectedMethod('')
            else if (!methods.some(item => item.id === selectedMethod)) setSelectedMethod(methods[0].id)
          }, [provider?.id, methods.length])
          const dotState = account.state === 'authenticated' ? 'done' : account.state === 'unauthenticated' ? 'warning' : 'idle'
          const stateLabel = account.state === 'authenticated' ? tt('authSignedIn')
            : account.state === 'unauthenticated' ? tt('authSignedOut')
              : tt('authUnknown')
          const identity = account.email || account.name || account.label || ''
          const updatedLabel = sub?.fetchedAt ? tt('usageUpdatedAt', { time: formatShortTime(sub.fetchedAt) }) : ''
          const noteText = windows.length === 0 ? quotaNoteText(sub, tt) : ''
          const credits = sub?.credits
          const extraUsage = sub?.extraUsage
          const activity = sub?.activity
          const hasLocal = localUsage && (localUsage.total.sessions > 0 || localUsage.total.turns > 0)

          return h('section', { className: 'aw-sub-card', 'aria-label': tt('subHeading') },
            h('div', { className: 'aw-sub-head' },
              h('h3', { className: 'aw-grow' }, tt('subHeading')),
              updatedLabel ? h('span', { className: 'aw-note' }, updatedLabel) : null,
              sub?.dashboardUrl ? h('a', { className: 'aw-url-link', href: sub.dashboardUrl, target: '_blank', rel: 'noopener noreferrer' }, tt('usageOpenDashboard')) : null,
              h(Button, { size: 'sm', variant: 'outline', disabled: busy || authBusy, onClick: onRefresh }, refreshing ? tt('refreshingUsage') : tt('refreshUsage'))),
            h('div', { className: 'aw-sub-account' },
              h(StateDot, { state: dotState, size: 7 }),
              h('span', { className: 'aw-strong' }, stateLabel),
              identity ? h('span', { className: 'aw-note' }, identity) : null,
              account.plan ? h(Tag, { tone: 'info' }, account.plan) : null,
              account.authDetail && account.authDetail !== identity && account.authDetail !== account.plan
                ? h(Tag, { tone: 'quiet' }, account.authDetail) : null,
              sub?.liveRateLimit?.status === 'rejected'
                ? h(Tag, { tone: 'danger' }, tt('quotaStatusRejected'))
                : sub?.liveRateLimit?.status === 'allowed_warning'
                  ? h(Tag, { tone: 'warning' }, tt('quotaStatusWarn')) : null),
            (methods.length > 0 || canLogout) ? h('div', { className: 'aw-row aw-auth-bar' },
              methods.length > 0 && onAuthenticate ? h(React.Fragment, null,
                h(NativeSelect, {
                  ariaLabel: tt('authMethodLabel'),
                  value: selectedMethod || methods[0].id,
                  disabled: busy || authBusy,
                  options: methods.map(method => ({ value: method.id, label: method.name || method.id })),
                  onChange: setSelectedMethod,
                }),
                h(Button, {
                  size: 'sm',
                  variant: 'outline',
                  disabled: busy || authBusy || !(selectedMethod || methods[0]?.id),
                  onClick: () => onAuthenticate(selectedMethod || methods[0].id),
                }, authBusy === 'login' ? tt('authSigningIn') : tt('authSignIn'))) : null,
              canLogout && onLogout ? h(Button, {
                size: 'sm',
                variant: 'outline',
                className: 'aw-logout',
                disabled: busy || authBusy,
                onClick: onLogout,
              }, authBusy === 'logout' ? tt('authSigningOut') : tt('authSignOut')) : null) : null,
            windows.length > 0 ? h('div', { className: 'aw-quota-grid' },
              windows.map(win => {
                const pct = typeof win.usedPercent === 'number' ? Math.max(0, Math.min(100, win.usedPercent)) : null
                const tone = quotaTone(win)
                const resetLabel = formatQuotaReset(win, tt)
                const statusBadge = win.status === 'rejected' ? tt('quotaStatusRejected')
                  : win.status === 'allowed_warning' ? tt('quotaStatusWarn') : ''
                return h('div', { key: win.id, className: 'aw-quota-item' },
                  h('div', { className: 'aw-quota-top' },
                    h('span', { className: 'aw-quota-label', title: formatQuotaWindowLabel(win, tt) }, formatQuotaWindowLabel(win, tt)),
                    pct !== null ? h('span', { className: 'aw-quota-pct', 'data-tone': tone }, `${pct}%`) : null),
                  pct !== null ? h('div', { className: 'aw-quota-track', role: 'progressbar', 'aria-label': formatQuotaWindowLabel(win, tt), 'aria-valuenow': pct, 'aria-valuemin': 0, 'aria-valuemax': 100 },
                    h('span', { className: 'aw-quota-fill', 'data-tone': tone, style: { width: `${pct}%` } })) : null,
                  (resetLabel || statusBadge) ? h('div', { className: 'aw-quota-meta' },
                    h('span', null, resetLabel),
                    statusBadge ? h(Tag, { tone: tone === 'error' ? 'danger' : 'warning' }, statusBadge) : null) : null)
              })) : null,
            (extraUsage?.enabled || credits?.unlimited || credits?.hasCredits || credits?.resetCreditsAvailable) ? h('div', { className: 'aw-pills' },
              extraUsage?.enabled ? h(Tag, { tone: extraUsage.active ? 'warning' : 'quiet' }, extraUsage.active ? tt('quotaExtraActive') : tt('quotaExtraEnabled')) : null,
              credits?.unlimited ? h(Tag, { tone: 'info' }, tt('quotaCreditsUnlimited')) : null,
              credits?.hasCredits && credits.balance ? h(Tag, { tone: 'quiet' }, tt('quotaCreditsBalance', { balance: credits.balance })) : null,
              credits?.resetCreditsAvailable ? h(Tag, { tone: 'quiet' }, tt('quotaResetCredits', { n: credits.resetCreditsAvailable })) : null) : null,
            noteText ? h('p', { className: 'aw-note' }, noteText) : null,
            (hasLocal || activity?.day || activity?.week) ? h('div', { className: 'aw-sub-stats' },
              hasLocal ? h(React.Fragment, null,
                h('strong', null, tt('localUsageLabel')),
                h('span', null, tt('localUsage24h', localUsage.last24h)),
                h('span', null, tt('localUsage7d', localUsage.last7d)),
                h('span', null, tt('localUsageTotal', localUsage.total))) : null,
              (activity?.day || activity?.week) ? h(React.Fragment, null,
                h('strong', null, tt('cliActivityLabel')),
                activity.day ? h('span', null, tt('cliActivityPeriod', { period: '24h', ...activity.day })) : null,
                activity.week ? h('span', null, tt('cliActivityPeriod', { period: '7d', ...activity.week })) : null) : null) : null)
        }

        const capabilityTags = info => {
          const agent = info.agentCapabilities ?? {}
          const sess = agent.sessionCapabilities ?? {}
          const grokBuild = Boolean(
            info.agentMeta?.grokBuild
            || agent._meta?.['x.ai/capabilities']
            || agent._meta?.['x.ai/fs_notify']
            || agent._meta?.['x.ai/session/turns/list']
            || info._meta?.modelState
            || info._meta?.agentVersion,
          )
          return [
            ['cap.loadSession', agent.loadSession],
            ['cap.resume', sess.resume],
            ['cap.fork', sess.fork ?? (info.agentMeta?.xaiFork || grokBuild ? true : undefined)],
            ['cap.close', sess.close],
            ['cap.options', sess.options],
            ['cap.list', sess.list],
            ['cap.additionalDirs', sess.additionalDirectories],
            ['cap.steering', info._meta?.steering?.supported],
            ['cap.authLogout', agent.auth?.logout],
            ['cap.systemPromptAppend', agent._meta?.antigravity?.systemPrompt?.append ?? agent._meta?.piRpc?.systemPrompt?.append ?? (info.agentMeta?.systemPromptAppend || grokBuild ? true : undefined)],
            ['cap.image', agent.promptCapabilities?.image],
            ['cap.audio', agent.promptCapabilities?.audio],
            ['cap.embeddedContext', agent.promptCapabilities?.embeddedContext],
            ['cap.mcpHttp', agent.mcpCapabilities?.http],
            ['cap.mcpSse', agent.mcpCapabilities?.sse],
          ].map(([key, value]) => ({ key, status: value == null ? 'unreported' : value === false ? 'unsupported' : 'supported' }))
        }

        const formatLatencyMs = ms => {
          if (!Number.isFinite(ms) || ms < 0) return ''
          if (ms < 1) return '<1 ms'
          if (ms < 1000) return `${Math.round(ms)} ms`
          return `${(ms / 1000).toFixed(ms >= 10_000 ? 0 : 1)} s`
        }
        const engineFamilyOf = provider => {
          const id = (provider?.id ?? '').toLowerCase()
          const cmd = (provider?.command ?? '').split(/[\\/]/u).at(-1)?.toLowerCase() ?? ''
          const label = (provider?.label ?? '').toLowerCase()
          if (id.includes('antigravity') || cmd === 'agy' || label.includes('antigravity')) return 'antigravity'
          if (id.includes('claude') || cmd.includes('claude') || label.includes('claude')) return 'claude-code'
          if (id.includes('grok') || cmd === 'grok' || cmd === 'agent' || cmd === 'agent-host' || label.includes('grok')) return 'grok-build'
          if (id.includes('codex') || cmd.includes('codex') || label.includes('codex')) return 'codex'
          if (id.includes('hermes') || cmd === 'hermes' || label.includes('hermes')) return 'hermes'
          if (id === 'pi' || id.startsWith('pi-') || cmd === 'pi' || label === 'pi' || label.startsWith('pi ')) return 'pi'
          if (id.includes('gemini') || cmd === 'gemini' || label.includes('gemini')) return 'gemini'
          if (id.includes('opencode') || cmd === 'opencode' || label.includes('opencode')) return 'opencode'
          if (id.includes('copilot') || cmd === 'copilot' || label.includes('copilot')) return 'copilot'
          return 'generic'
        }
        function EngineGlyph({ family, size = 13 }) {
          const svgProps = { width: size, height: size, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
          if (family === 'grok-build') return h('svg', svgProps, h('path', { d: 'M3.5 2.5 12.5 8l-4 1.2L7.3 13.5 3.5 2.5Z' }))
          if (family === 'antigravity') return h('svg', svgProps, h('path', { d: 'M8 2.2 13 13H9.8L8 9.2 6.2 13H3L8 2.2Z' }))
          if (family === 'claude-code') return h('svg', svgProps, h('path', { d: 'M8 2v12M2 8h12M3.8 3.8l8.4 8.4M12.2 3.8l-8.4 8.4' }))
          if (family === 'codex') return h('svg', svgProps, h('circle', { cx: 8, cy: 8, r: 5.5 }), h('path', { d: 'M6 6.2 8.2 8 6 9.8M9 9.8h1.8' }))
          if (family === 'hermes') return h('svg', svgProps, h('path', { d: 'M2.5 10.5c2.2-4.8 6.4-6.5 11-7-1.6 3.8-4.2 6.2-8.2 7.2M4 12.5h8' }))
          if (family === 'pi') return h('svg', svgProps, h('path', { d: 'M3 4.5h10M6 4.5v7.5M10.5 4.5v5.5a2 2 0 0 0 2 2' }))
          if (family === 'gemini') return h('svg', svgProps, h('path', { d: 'M8 2c.7 3.2 2.8 5.3 6 6-3.2.7-5.3 2.8-6 6-.7-3.2-2.8-5.3-6-6 3.2-.7 5.3-2.8 6-6Z' }))
          if (family === 'copilot') return h('svg', svgProps, h('rect', { x: 2.5, y: 4.5, width: 11, height: 7.5, rx: 3 }), h('path', { d: 'M6 8.2h.01M10 8.2h.01' }))
          return h('svg', svgProps, h('rect', { x: 2, y: 3, width: 12, height: 10, rx: 2 }), h('path', { d: 'm5 6.5 2 1.5-2 1.5M8.5 9.5H11' }))
        }
        const engineReadiness = (provider, active, probe, tt) => {
          if (active?.waiting > 0) return { dotState: 'warning', label: tt('activeWaiting', { n: active.waiting }), tone: 'warn' }
          if (active?.working > 0) return { dotState: 'ongoing', label: tt('activeWorking', { n: active.working }), tone: 'active' }
          if (active?.connected > 0) return { dotState: 'done', label: tt('engineConnected', { n: active.connected }), tone: 'ok' }
          if (probe?.status === 'error') return { dotState: 'error', label: tt('engineError'), tone: 'error' }
          if (probe?.status === 'ready') return { dotState: 'done', label: tt('engineReady'), tone: 'ok' }
          if (provider?.advertised?.models?.length > 0) return { dotState: 'idle', label: tt('engineConfigured'), tone: 'muted' }
          return { dotState: 'idle', label: tt('engineUnchecked'), tone: 'muted' }
        }
        const probeErrorLine = (active, probe) => active?.connected > 0 || probe?.status !== 'error' || typeof probe.error !== 'string' ? ''
          : probe.error.split(/\r?\n/u).find(line => line.trim())?.trim() ?? ''
        function EngineStatusRow({ provider, active, probe, detail = false }) {
          const tt = useT()
          const family = engineFamilyOf(provider)
          const readiness = engineReadiness(provider, active, probe, tt)
          const latencyText = probe?.status === 'ready' && Number.isFinite(probe.latencyMs) ? formatLatencyMs(probe.latencyMs) : ''
          return h('span', { className: detail ? 'aw-engine-meta' : 'aw-engine-row', 'data-engine': family, 'data-engine-status': readiness.tone },
            h('span', { className: 'aw-engine-rail' }, h(StateDot, { state: readiness.dotState, size: readiness.dotState === 'ongoing' ? undefined : 7 })),
            detail ? null : h('span', { className: 'aw-engine-badge', 'data-engine': family, title: provider.id }, h(EngineGlyph, { family, size: 13 })),
            h('span', { className: 'aw-engine-main' },
              detail ? null : h('span', { className: 'aw-strong aw-ellipsis', title: provider.label }, provider.label),
              detail ? null : h('span', { className: 'aw-engine-sep', 'aria-hidden': true }, '·'),
              h('span', { className: 'aw-engine-state', 'data-tone': readiness.tone, title: probe?.error || undefined }, readiness.label)),
            latencyText ? h('span', { className: 'aw-engine-latency', title: tt('probeLatency') }, latencyText) : null)
        }

        function CapabilityReport({ info, onClose }) {
          const tt = useT()
          const agentInfo = info.agentInfo ?? info.serverInfo
          const agentLabel = agentInfo
            ? [agentInfo.title ?? agentInfo.name, agentInfo.version].filter(Boolean).join(' ')
            : (info.agentMeta?.agentLabel || '')
          const authText = authSummary(info.authStatus, tt)
          const latencyText = Number.isFinite(info.latencyMs) ? formatLatencyMs(info.latencyMs) : ''
          return h('section', { className: 'aw-box', 'aria-label': tt('capabilities') },
            h('div', { className: 'aw-box-head' },
              h('h3', { className: 'aw-grow' }, tt('capabilities')),
              onClose ? h(Button, { size: 'sm', variant: 'ghost', onClick: onClose }, tt('closeDiag')) : null),
            h('dl', { className: 'aw-facts' },
              agentLabel ? h(React.Fragment, null, h('dt', null, tt('agent')), h('dd', null, agentLabel)) : null,
              h('dt', null, tt('protocol')), h('dd', null, info._meta?.piRpc?.supported ? 'Pi RPC (ACP v1)' : `ACP v${info.protocolVersion ?? '?'}`),
              latencyText ? h(React.Fragment, null, h('dt', null, tt('probeLatency')), h('dd', null, latencyText)) : null,
              info.agentMeta?.tier?.name ? h(React.Fragment, null, h('dt', null, tt('tierLabel')), h('dd', null, info.agentMeta.tier.name)) : null,
              authText ? h(React.Fragment, null, h('dt', null, tt('authLabel')), h('dd', null, authText)) : null,
              h('dt', null, tt('authMethods')), h('dd', null, info.authMethods?.length ? info.authMethods.map(method => method.name ?? method.id).join(', ') : tt('none'))),
            h('div', { className: 'aw-tags', 'aria-label': tt('capabilities') }, capabilityTags(info).map(item => h(Tag, { key: item.key, tone: item.status === 'supported' ? 'success' : 'quiet' }, `${tt(item.key)} · ${tt(item.status)}`))),
            h(Json, { label: tt('rawResult'), payload: info }))
        }

        function connectionChanges(savedDraft, draft) {
          const excluded = draft.excludedMcpServers
          const policy = normalizePolicyDraft(draft.contextPolicy, draft.id, draft.command)
          const savedPolicy = savedDraft ? normalizePolicyDraft(savedDraft.contextPolicy, savedDraft.id, savedDraft.command) : null
          if (!savedDraft) return {}
          const savedArgs = parseArgsText(savedDraft.args) ?? []
          const draftArgs = parseArgsText(draft.args)
          const normLines = text => String(text ?? '').split(/\r?\n/u).map(l => l.trim()).filter(Boolean).join('\n')
          return {
            label: draft.label !== savedDraft.label,
            command: draft.command.trim() !== savedDraft.command.trim(),
            args: draftArgs === null || JSON.stringify(draftArgs) !== JSON.stringify(savedArgs),
            extraDirs: normLines(draft.additionalDirectoriesText) !== normLines(savedDraft.additionalDirectoriesText),
            excludedMcp: JSON.stringify([...excluded].toSorted()) !== JSON.stringify([...(savedDraft.excludedMcpServers ?? [])].toSorted()),
            systemPromptAppend: String(draft.systemPromptAppend ?? '').trim() !== String(savedDraft.systemPromptAppend ?? '').trim(),
            policy: Boolean(savedPolicy && ['agentInstructions', 'timeContext', 'nowledgeContext', 'systemPromptAppend'].some(k => policy[k] !== savedPolicy[k])),
          }
        }

        function useProviderDraft(id, fallback) {
          const [drafts, setDrafts] = React.useState(() => new Map())
          const update = change => setDrafts(current => {
            const next = new Map(current)
            const value = typeof change === 'function' ? change(current.get(id) ?? fallback) : change
            if (value == null || value === fallback) next.delete(id)
            else next.set(id, value)
            return next
          })
          return [drafts.get(id) ?? fallback, update]
        }

        function ProviderForm({ saved, draft, dirtyFields = {}, templates, existingIds, busy, notice, probeCwd, defaultCwd, knownMcp = EMPTY, templateBackup, onToggleMcp, onApplyTemplate, onRevertTemplate, onRevertDraft, onResetBlank, onChange, onPolicyChange, onProbeCwd, onSave, onRemove, onCancel }) {
          const tt = useT()
          const pt = usePageT()
          const diffLabels = useDiffLabels?.()
          const [mcpName, setMcpName] = React.useState('')
          const [advancedOpen, setAdvancedOpen] = React.useState(false)
          const isBlank = !draft.id && !draft.label && !draft.command && draft.args === 'acp'
          const excluded = Array.isArray(draft.excludedMcpServers) ? draft.excludedMcpServers : EMPTY
          const mcpChoices = [...new Set([...knownMcp, ...excluded])]
          const addMcp = () => {
            const name = mcpName.trim()
            if (name && onToggleMcp?.(name, true)) setMcpName('')
          }
          const policy = normalizePolicyDraft(draft.contextPolicy, draft.id, draft.command)
          const savedDraft = React.useMemo(() => (saved ? providerToDraft(saved) : null), [saved])
          const cmdOrArgsDirty = Boolean(dirtyFields.command || dirtyFields.args)
          const anyDirty = Boolean(savedDraft && Object.values(dirtyFields).some(Boolean))
          const configDiffs = React.useMemo(() => {
            if (!savedDraft) return EMPTY
            const list = []
            if (cmdOrArgsDirty) {
              const savedArgs = parseArgsText(savedDraft.args) ?? []
              const draftArgs = parseArgsText(draft.args)
              const oldCmd = [savedDraft.command.trim(), ...savedArgs].filter(Boolean).join('\n')
              const newCmd = [draft.command.trim(), ...(draftArgs ?? [String(draft.args ?? '').trim()])].filter(Boolean).join('\n')
              if (oldCmd !== newCmd) list.push({ path: pt('diffCmdPath'), oldText: oldCmd, newText: newCmd })
            }
            if (dirtyFields.systemPromptAppend) {
              list.push({
                path: pt('diffPromptPath'),
                oldText: savedDraft.systemPromptAppend ?? '',
                newText: draft.systemPromptAppend ?? '',
              })
            }
            return list
          }, [savedDraft, cmdOrArgsDirty, dirtyFields.systemPromptAppend, draft.command, draft.args, draft.systemPromptAppend])
          const fieldHead = (labelText, dirty) => h('span', { className: 'aw-field-head' },
            h('span', null, labelText),
            dirty ? h(Tag, { tone: 'warning', className: 'aw-dirty-tag' }, pt('dirtyBadge')) : null)
          return h('form', { className: 'aw-box', onSubmit: onSave },
            h('div', { className: 'aw-box-head' },
              h('h3', { className: 'aw-grow' }, saved ? tt('editProvider') : tt('newProviderTitle')),
              onCancel ? h(Button, { type: 'button', size: 'sm', variant: 'ghost', disabled: busy, onClick: onCancel }, tt(saved ? 'hideConfig' : 'cancelNew')) : null),
            h('p', { className: 'aw-note' }, tt('providerHint'), ' ', tt('warning')),
            templates?.length ? h('div', { className: 'aw-templates' },
              h('div', { className: 'aw-templates-head' },
                h('span', { className: 'aw-templates-title' }, tt('providerTemplates')),
                h('span', { className: 'aw-note aw-grow' }, tt(saved ? 'providerTemplatesEditHint' : 'providerTemplatesHint')),
                !saved ? h(Button, { type: 'button', size: 'sm', variant: 'ghost', disabled: busy || isBlank, onClick: onResetBlank }, tt('templateBlank')) : null),
              h('div', { className: 'aw-template-grid', role: 'group', 'aria-label': tt('providerTemplates') },
                templates.map(template => {
                  const active = templateMatchesDraft(template, draft)
                  const added = !saved && existingIds?.has(template.id)
                  const preview = [template.bin || template.command, ...template.args].join(' ')
                  const fullCmd = [template.command, ...template.args].join(' ')
                  return h('button', {
                    key: template.id, type: 'button', className: 'aw-template',
                    'aria-pressed': active, disabled: busy, title: fullCmd,
                    onClick: () => onApplyTemplate(template),
                  },
                  h('span', { className: 'aw-template-top' },
                    h('span', { className: 'aw-strong aw-ellipsis aw-grow', title: template.label }, template.label),
                    added ? h(Tag, { tone: 'quiet' }, tt('templateAdded')) : null),
                  h('span', { className: 'aw-template-cmd aw-mono aw-ellipsis', title: preview }, preview))
                })),
              saved && templateBackup ? h('div', { className: 'aw-dirty', role: 'status' },
                h('span', { className: 'aw-grow' }, pt('templateApplied', { label: templateBackup.templateLabel })),
                h(Button, { type: 'button', size: 'sm', variant: 'outline', disabled: busy, onClick: onRevertTemplate }, pt('revertTemplate'))) : null) : null,
            h('div', { className: 'aw-form' },
              h('label', { className: 'aw-field', 'data-dirty': dirtyFields.label || undefined }, fieldHead(tt('fieldLabel'), dirtyFields.label), h(Input, { className: 'aw-input', value: draft.label, required: true, onChange: onChange('label') })),
              h('label', { className: 'aw-field' }, h('span', null, tt('fieldId')), h(Input, { className: 'aw-input aw-mono', value: draft.id, required: true, pattern: '[a-z][a-z0-9-]*', disabled: !!saved, onChange: onChange('id') })),
              h('label', { className: 'aw-field aw-wide', 'data-dirty': dirtyFields.command || undefined }, fieldHead(tt('fieldCommand'), dirtyFields.command), h(Input, { className: 'aw-input aw-mono', value: draft.command, required: true, onChange: onChange('command') }),
                h('span', { className: 'aw-note' }, tt('fieldCommandHint'))),
              h('label', { className: 'aw-field aw-wide', 'data-dirty': dirtyFields.args || undefined }, fieldHead(tt('fieldArgs'), dirtyFields.args), h('textarea', { className: 'aw-textarea aw-mono', value: draft.args, rows: 3, spellCheck: false, onChange: onChange('args') }),
                h('span', { className: 'aw-note' }, tt('fieldArgsHint'))),
              saved && cmdOrArgsDirty ? h('div', { className: 'aw-field aw-wide aw-cmd-warn', role: 'status' }, pt('cmdChangedNote')) : null,
              saved ? h('label', { className: 'aw-field aw-wide' }, h('span', null, tt('probeDirLabel')),
                h(Input, { className: 'aw-input aw-mono', value: probeCwd, disabled: busy, placeholder: defaultCwd || tt('cwdPlaceholder'), onChange: event => onProbeCwd(event.target.value) }),
                h('span', { className: 'aw-note' }, tt('probeDirHint'))) : null),
            h(DisclosureRow, {
              className: 'aw-advanced',
              icon: h(IconChevronDownOutlineRegular, { size: 14 }),
              title: tt('advancedOptions'),
              open: advancedOpen,
              expandable: true,
              expandOnRowClick: true,
              keepContentWhenOpen: true,
              onToggle: () => setAdvancedOpen(v => !v),
            },
            h('div', { className: 'aw-form aw-advanced-body' },
              h('label', { className: 'aw-field aw-wide', 'data-dirty': dirtyFields.extraDirs || undefined }, fieldHead(tt('fieldExtraDirs'), dirtyFields.extraDirs),
                h('textarea', { className: 'aw-textarea aw-mono', value: draft.additionalDirectoriesText ?? '', rows: 2, spellCheck: false, placeholder: tt('fieldExtraDirsPlaceholder'), disabled: busy, onChange: onChange('additionalDirectoriesText') }),
                h('span', { className: 'aw-note' }, tt('fieldExtraDirsHint'))),
              h('div', { className: 'aw-field aw-wide', role: 'group', 'aria-label': tt('fieldExcludedMcp'), 'data-dirty': dirtyFields.excludedMcp || undefined }, fieldHead(tt('fieldExcludedMcp'), dirtyFields.excludedMcp),
                mcpChoices.length ? h('div', { className: 'aw-checklist' },
                  mcpChoices.map(name => Checkbox
                    ? h(Checkbox, {
                      key: name,
                      className: 'aw-check',
                      checked: excluded.includes(name),
                      disabled: busy,
                      label: h('span', { className: 'aw-mono aw-ellipsis', title: name }, name),
                      onChange: checked => onToggleMcp?.(name, checked),
                    })
                    : h('label', { key: name, className: 'aw-check' },
                      h('input', { type: 'checkbox', checked: excluded.includes(name), disabled: busy, onChange: event => onToggleMcp?.(name, event.target.checked) }),
                      h('span', { className: 'aw-mono aw-ellipsis', title: name }, name)))) : null,
                h('div', { className: 'aw-check-add' },
                  h(Input, { className: 'aw-input aw-mono', value: mcpName, spellCheck: false, placeholder: tt('fieldExcludedMcpPlaceholder'), 'aria-label': tt('fieldExcludedMcpPlaceholder'), disabled: busy, onChange: event => setMcpName(event.target.value), onKeyDown: event => { if (event.key === 'Enter' && !event.nativeEvent?.isComposing && event.keyCode !== 229) { event.preventDefault(); addMcp() } } }),
                  h(Button, { type: 'button', size: 'sm', variant: 'ghost', disabled: busy || !mcpName.trim(), onClick: addMcp }, tt('excludedMcpAdd'))),
                h('span', { className: 'aw-note' }, tt('fieldExcludedMcpHint'))),
              h('label', { className: 'aw-field aw-wide', 'data-dirty': dirtyFields.systemPromptAppend || undefined }, fieldHead(tt('fieldSystemAppend'), dirtyFields.systemPromptAppend),
                h('textarea', { className: 'aw-textarea', value: draft.systemPromptAppend ?? '', rows: 2, placeholder: tt('fieldSystemAppendPlaceholder'), disabled: busy, onChange: onChange('systemPromptAppend') }),
                h('span', { className: 'aw-note' }, tt('fieldSystemAppendHint'))))),
            onPolicyChange ? h('div', { className: 'aw-ctx-scope', 'data-dirty': dirtyFields.policy || undefined },
              h('div', { className: 'aw-field-head' },
                h('strong', null, tt('ctxScopeTitle')),
                dirtyFields.policy ? h(Tag, { tone: 'warning', className: 'aw-dirty-tag' }, pt('dirtyBadge')) : null),
              h('p', { className: 'aw-note' }, tt('ctxScopeOwned')),
              h('div', { className: 'aw-ctx-switches' },
                h('div', { className: 'aw-ctx-switch-row' },
                  h('span', null, tt('ctxPolicyAgentInstructions')),
                  h(Switch, { checked: policy.agentInstructions, disabled: busy, label: tt('ctxPolicyAgentInstructions'), onChange: checked => onPolicyChange('agentInstructions', checked) })),
                h('div', { className: 'aw-ctx-switch-row' },
                  h('span', null, tt('ctxPolicyTimeContext')),
                  h(Switch, { checked: policy.timeContext, disabled: busy, label: tt('ctxPolicyTimeContext'), onChange: checked => onPolicyChange('timeContext', checked) })),
                h('div', { className: 'aw-ctx-switch-row' },
                  h('span', null, tt('ctxPolicyNowledge')),
                  h(Switch, { checked: policy.nowledgeContext, disabled: busy, label: tt('ctxPolicyNowledge'), onChange: checked => onPolicyChange('nowledgeContext', checked) })),
                h('div', { className: 'aw-ctx-switch-row' },
                  h('span', null, tt('ctxPolicySystemPromptAppend')),
                  h(Switch, { checked: policy.systemPromptAppend, disabled: busy, label: tt('ctxPolicySystemPromptAppend'), onChange: checked => onPolicyChange('systemPromptAppend', checked) })))) : null,
            saved && configDiffs.length > 0 && DiffBlock && diffLabels ? h('div', { className: 'aw-diff-preview' },
              h('span', { className: 'aw-templates-title' }, pt('diffHeading')),
              h(DiffBlock, { diffs: configDiffs, labels: diffLabels, maxLines: 10 })) : null,
            h('div', { className: 'aw-row aw-form-foot' },
              h(Button, { type: 'submit', size: 'sm', variant: 'primary', className: 'aw-primary', disabled: busy || (!!saved && !anyDirty) }, saved ? pt('saveConfig') : tt('save')),
              !saved && onCancel ? h(Button, { type: 'button', size: 'sm', variant: 'outline', disabled: busy, onClick: onCancel }, tt('cancelNew')) : null,
              saved && anyDirty && onRevertDraft ? h(Button, { type: 'button', size: 'sm', variant: 'outline', disabled: busy, onClick: onRevertDraft }, pt('revertDraft')) : null,
              saved ? h(Button, { type: 'button', size: 'sm', variant: 'ghost', className: 'aw-danger-text', disabled: busy, onClick: onRemove }, tt('remove')) : null,
              notice ? h('span', { className: notice === tt('saved') ? 'aw-note' : 'aw-error', role: notice === tt('saved') ? 'status' : 'alert' }, notice) : null))
        }

        function ModelRow({ model, hidden, delta, busy, onToggle }) {
          const tt = useT()
          const pt = usePageT()
          const contextOpt = model.options?.find(opt => opt.id === 'context' && opt.choices?.length)
          const fastOpt = model.options?.find(opt => opt.id === 'fast')
          const ultracodeOpt = model.options?.find(opt => opt.id === 'ultracode')
          const extraOpts = (model.options ?? EMPTY).filter(opt => opt.id !== 'context' && opt.id !== 'fast' && opt.id !== 'ultracode')
          const hasImage = model.inputModalities?.includes('image')
          const contextLabel = contextOpt
            ? contextOpt.choices.map(c => c.name ?? c.value).join(' / ')
            : model.contextWindow ? formatTokenCount(model.contextWindow) : ''
          const outputLabel = model.maxTokens ? formatTokenCount(model.maxTokens) : ''
          const efforts = model.reasoning?.efforts ?? EMPTY
          return h('div', { className: 'aw-model-row', 'data-hidden': hidden, 'data-delta': delta || undefined },
            h('div', { className: 'aw-model-body' },
              h('div', { className: 'aw-model-head' },
                h('span', { className: 'aw-model-name' }, model.name ?? model.id),
                delta === 'show' ? h(Tag, { tone: 'success', className: 'aw-delta-tag' }, pt('modelDeltaShow')) : null,
                delta === 'hide' ? h(Tag, { tone: 'danger', className: 'aw-delta-tag' }, pt('modelDeltaHide')) : null,
                model.name && model.name !== model.id ? h('span', { className: 'aw-model-id aw-mono' }, model.id) : null),
              model.description ? h('span', { className: 'aw-model-desc' }, model.description) : null,
              efforts.length || contextLabel || fastOpt || ultracodeOpt || extraOpts.length || hasImage || outputLabel ? h('div', { className: 'aw-pills' },
                efforts.length ? h(Tag, { tone: 'neutral' }, tt('modelEfforts', { levels: efforts.map(e => e.name ?? e.id).join(' · ') })) : null,
                contextLabel ? h(Tag, { tone: 'quiet' }, `${tt('context')}: ${contextLabel}`) : null,
                fastOpt ? h(Tag, { tone: 'warning', title: fastOpt.description || undefined }, `⚡ ${tt('modelFast')}`) : null,
                ultracodeOpt ? h(Tag, { tone: 'info', title: ultracodeOpt.description || undefined }, tt('modelUltracode')) : null,
                extraOpts.map(opt => h(Tag, { key: opt.id, tone: 'quiet', title: opt.description || undefined }, opt.name ?? opt.id)),
                hasImage ? h(Tag, { tone: 'quiet' }, tt('modalityImage')) : null,
                outputLabel ? h(Tag, { tone: 'quiet' }, `${tt('ctxOutput')}: ${outputLabel}`) : null) : null),
            h('div', {
              className: 'aw-model-toggle',
              onClick: e => {
                if (busy) return
                if (e.target instanceof HTMLElement && e.target.closest('[role="switch"]')) return
                onToggle(model.id, hidden)
              },
            },
            h(Switch, { checked: !hidden, disabled: busy, label: model.name ?? model.id, onChange: checked => onToggle(model.id, checked) })))
        }

        function ProviderWorkbench({ providers, providerTemplates, activeByProvider, authByProvider, probeByProvider, localUsageByProvider, defaultCwd, run, busy, creating, setCreating }) {
          const tt = useT()
          const pt = usePageT()
          const templates = providerTemplates?.length ? providerTemplates : FALLBACK_PROVIDER_TEMPLATES
          const existingIds = React.useMemo(() => new Set(providers.map(provider => provider.id)), [providers])
          const [editing, setEditing] = React.useState(providers[0]?.id ?? '')
          const [showConfig, setShowConfig] = React.useState(false)
          const [usageRefreshing, setUsageRefreshing] = React.useState(false)
          const [authBusy, setAuthBusy] = React.useState('')
          const [notice, setNotice] = React.useState('')
          const [statusBanner, setStatusBanner] = React.useState('')
          const [probeCwd, setProbeCwd] = React.useState('')
          const [report, setReport] = React.useState(null)
          const [modelQuery, setModelQuery] = React.useState('')
          const [modelFilter, setModelFilter] = React.useState('all')
          const saved = creating ? null : providers.find(provider => provider.id === editing) ?? providers[0] ?? null
          const draftKey = saved?.id ?? ''
          const savedDraft = React.useMemo(() => providerToDraft(saved), [saved])
          const [draft, setDraft] = useProviderDraft(draftKey, savedDraft)
          const [templateBackup, setTemplateBackup] = useProviderDraft(draftKey, null)
          const [hiddenModels, setHiddenModels] = useProviderDraft(draftKey, saved?.hiddenModels ?? EMPTY)
          const dirtyFields = React.useMemo(() => saved ? connectionChanges(savedDraft, draft) : {}, [saved, savedDraft, draft])
          const configChanges = Object.values(dirtyFields).filter(Boolean).length
          const activeWorkspacePath = ctx.workspaces?.list?.getSnapshot?.().items?.[0]?.path || ''
          const effectiveCwd = probeCwd.trim() || activeWorkspacePath || defaultCwd || ''

          const selectProvider = provider => {
            setCreating(false)
            setEditing(provider?.id ?? '')
            setShowConfig(false)
            setNotice(''); setStatusBanner(''); setReport(null)
            setModelQuery(''); setModelFilter('all')
          }

          React.useEffect(() => {
            if (creating) {
              setNotice(''); setStatusBanner(''); setReport(null)
            } else if (!editing && providers[0]) {
              selectProvider(providers[0])
            }
          }, [creating, providers.length])

          const allModels = React.useMemo(() => providerVisibleModels(saved ? { ...saved, hiddenModels: [] } : null), [saved])
          const hiddenSet = React.useMemo(() => new Set(hiddenModels), [hiddenModels])
          const savedHidden = saved?.hiddenModels ?? EMPTY
          const savedHiddenSet = React.useMemo(() => new Set(savedHidden), [savedHidden])
          const visibleCount = allModels.filter(model => !hiddenSet.has(model.id)).length
          const hiddenCount = allModels.length - visibleCount
          const thinkingCount = allModels.filter(model => !!model.reasoning?.efforts?.length).length
          const fastCount = allModels.filter(model => model.options?.some(opt => opt.id === 'fast')).length
          const ultracodeCount = allModels.filter(model => model.options?.some(opt => opt.id === 'ultracode')).length
          const multiCtxCount = allModels.filter(model => model.options?.some(opt => opt.id === 'context' && opt.choices?.length > 1)).length

          const visibilityDelta = React.useMemo(() => {
            let shown = 0
            let hidden = 0
            for (const model of allModels) {
              const nowHidden = hiddenSet.has(model.id)
              const wasHidden = savedHiddenSet.has(model.id)
              if (nowHidden !== wasHidden) {
                if (nowHidden) hidden += 1
                else shown += 1
              }
            }
            return { shown, hidden, total: shown + hidden }
          }, [allModels, hiddenSet, savedHiddenSet])
          const isDirty = !!saved && visibilityDelta.total > 0
          const deltaSummary = visibilityDelta.shown > 0 && visibilityDelta.hidden > 0
            ? pt('visibilityDelta', { shown: visibilityDelta.shown, hidden: visibilityDelta.hidden })
            : visibilityDelta.shown > 0
              ? pt('visibilityShownOnly', { shown: visibilityDelta.shown })
              : pt('visibilityHiddenOnly', { hidden: visibilityDelta.hidden })

          const needle = modelQuery.trim().toLowerCase()
          const filteredModels = allModels.filter(model => {
            if (modelFilter === 'visible' && hiddenSet.has(model.id)) return false
            if (modelFilter === 'hidden' && !hiddenSet.has(model.id)) return false
            if (modelFilter === 'thinking' && !model.reasoning?.efforts?.length) return false
            if (modelFilter === 'fast' && !model.options?.some(opt => opt.id === 'fast')) return false
            if (modelFilter === 'ultracode' && !model.options?.some(opt => opt.id === 'ultracode')) return false
            if (modelFilter === 'multictx' && !model.options?.some(opt => opt.id === 'context' && opt.choices?.length > 1)) return false
            if (!needle) return true
            return [model.id, model.name, model.description].some(text => text?.toLowerCase().includes(needle))
          })

          const changeField = key => event => { setDraft(old => ({ ...old, [key]: event.target.value })); setNotice('') }
          const changePolicy = (key, checked) => {
            setDraft(old => ({ ...old, contextPolicy: { ...normalizePolicyDraft(old.contextPolicy, old.id, old.command), [key]: checked } }))
            setNotice('')
          }
          const applyTemplate = template => {
            if (saved) {
              const nextArgs = argsToText(template.args)
              setTemplateBackup(prev => ({
                command: prev ? prev.command : draft.command,
                args: prev ? prev.args : draft.args,
                templateLabel: template.label,
              }))
              setDraft(old => ({ ...old, command: template.command, args: nextArgs }))
            } else {
              const { id, label } = nextTemplateIdentity(template, existingIds)
              setDraft({ ...blankProvider(), id, label, command: template.command, args: argsToText(template.args), contextPolicy: normalizePolicyDraft(null, id, template.command) })
            }
            setNotice('')
          }
          const revertTemplate = () => {
            if (!templateBackup) return
            setDraft(old => ({ ...old, command: templateBackup.command, args: templateBackup.args }))
            setTemplateBackup(null)
            setNotice('')
          }
          const revertDraft = () => {
            if (!saved) return
            setDraft(null)
            setTemplateBackup(null)
            setNotice('')
          }
          const resetBlank = () => { setDraft(blankProvider()); setNotice('') }
          const toggleExcludedMcp = (name, checked) => {
            if (!MCP_NAME_RE.test(name)) { setNotice(tt('excludedMcpInvalid')); return false }
            setDraft(old => {
              const current = Array.isArray(old.excludedMcpServers) ? old.excludedMcpServers : []
              return { ...old, excludedMcpServers: checked ? [...new Set([...current, name])] : current.filter(item => item !== name) }
            })
            setNotice('')
            return true
          }
          const saveProvider = async event => {
            event.preventDefault()
            const args = parseArgsText(draft.args)
            if (!args) { setNotice(tt('argsInvalid')); return }
            const extraDirs = String(draft.additionalDirectoriesText ?? '')
              .split(/\r?\n/u)
              .map(line => line.trim())
              .filter(Boolean)
            if (extraDirs.some(dir => !/^(\/|[a-zA-Z]:[\\/])/u.test(dir))) {
              setNotice(tt('extraDirsInvalid'))
              return
            }
            const excludedMcp = Array.isArray(draft.excludedMcpServers) ? draft.excludedMcpServers : []
            if (excludedMcp.some(name => !MCP_NAME_RE.test(name))) {
              setNotice(tt('excludedMcpInvalid'))
              return
            }
            const value = await run({
              action: 'provider-save',
              provider: {
                id: draft.id.trim(),
                label: draft.label,
                command: draft.command,
                args,
                models: saved?.models ?? [],
                contextPolicy: normalizePolicyDraft(draft.contextPolicy, draft.id, draft.command),
                additionalDirectories: extraDirs,
                excludedMcpServers: excludedMcp,
                systemPromptAppend: String(draft.systemPromptAppend ?? '').trim(),
              },
            })
            if (value) {
              setCreating(false)
              setEditing(value.id)
              setDraft(old => old === draft ? null : old)
              setTemplateBackup(null)
              setNotice(tt('saved'))
              setStatusBanner(tt('saved'))
            }
          }
          const removeProvider = async () => {
            if (!saved || !await askConfirm(tt('removeConfirm', { label: saved.label === saved.id ? saved.label : `${saved.label} (${saved.id})` }), { title: tt('remove'), confirmLabel: tt('remove'), danger: true })) return
            if (await run({ action: 'provider-remove', providerId: saved.id })) {
              setDraft(null); setTemplateBackup(null); setHiddenModels(null)
              selectProvider(providers.find(provider => provider.id !== saved.id) ?? null)
            }
          }
          const refreshModels = async () => {
            if (!saved) return
            setStatusBanner('')
            const value = await run({ action: 'models', providerId: saved.id, cwd: effectiveCwd })
            if (value) setStatusBanner(tt('modelsLoaded', { n: value.models.length }))
          }
          const checkCapabilities = async () => {
            if (!saved) return
            const value = await run({ action: 'diagnose', providerId: saved.id, cwd: effectiveCwd })
            if (value) setReport(value)
          }
          const refreshUsage = async () => {
            if (!saved) return
            setStatusBanner('')
            setUsageRefreshing(true)
            try {
              const value = await run({ action: 'usage', providerId: saved.id, cwd: effectiveCwd })
              if (value) setStatusBanner(tt('usageUpdated'))
            } finally {
              setUsageRefreshing(false)
            }
          }
          const authenticateProvider = async methodId => {
            if (!saved || !methodId) return
            setStatusBanner('')
            setAuthBusy('login')
            try {
              const value = await run({ action: 'auth-login', providerId: saved.id, methodId, cwd: effectiveCwd })
              if (value) setStatusBanner(tt('authSignedInDone', { method: methodId }))
            } finally {
              setAuthBusy('')
            }
          }
          const logoutProvider = async () => {
            if (!saved) return
            if (!await askConfirm(tt('authSignOutConfirm', { label: saved.label }), { title: tt('authSignOut'), confirmLabel: tt('authSignOut'), danger: true })) return
            setStatusBanner('')
            setAuthBusy('logout')
            try {
              const value = await run({ action: 'auth-logout', providerId: saved.id, cwd: effectiveCwd })
              if (value) setStatusBanner(tt('authSignedOutDone', { label: saved.label }))
            } finally {
              setAuthBusy('')
            }
          }
          const saveVisibility = async () => {
            if (!saved) return
            const value = await run({ action: 'provider-save', scope: 'visibility', provider: { id: saved.id, hiddenModels } })
            if (value) {
              setHiddenModels(old => old === hiddenModels ? null : old)
              setStatusBanner(tt('modelsSaved'))
            }
          }
          const toggleModel = (id, shown) => {
            setHiddenModels(old => shown ? old.filter(item => item !== id) : [...new Set([...old, id])])
          }
          const modes = saved?.advertised?.modes?.options ?? EMPTY
          const heroProbeError = saved ? probeErrorLine(activeByProvider?.[saved.id], probeByProvider?.[saved.id]) : ''
          const retryProbe = () => saved ? run({ action: 'diagnose', providerId: saved.id, cwd: effectiveCwd }) : null
          const knownMcp = [...new Set([...(knownMcpServers?.() ?? EMPTY), ...providers.flatMap(provider => provider.excludedMcpServers ?? EMPTY)])].filter(name => MCP_NAME_RE.test(name)).toSorted()
          const accountInfo = saved ? effectiveAccount(saved, authByProvider?.[saved.id]) : null
          const tierName = accountInfo?.plan || saved?.advertised?.meta?.tier?.name || ''
          const authText = authSummary(saved ? authByProvider?.[saved.id] : null, tt)

          const filterChips = [
            ['all', tt('filterAll'), allModels.length],
            ['visible', tt('filterVisible'), visibleCount],
            ['hidden', tt('filterHidden'), hiddenCount],
            ...(thinkingCount ? [['thinking', tt('filterThinking'), thinkingCount]] : []),
            ...(fastCount ? [['fast', tt('filterFast'), fastCount]] : []),
            ...(ultracodeCount ? [['ultracode', tt('filterUltracode'), ultracodeCount]] : []),
            ...(multiCtxCount ? [['multictx', tt('filterMultiCtx'), multiCtxCount]] : []),
          ]

          return h('div', { className: 'aw-hub' },
            h('nav', { className: 'aw-rail', 'data-compact': providers.length <= 6 ? 'wrap' : undefined, 'aria-label': tt('providerList') },
              providers.map(provider => {
                const total = providerVisibleModels({ ...provider, hiddenModels: [] }).length
                const shown = providerVisibleModels(provider).length
                const active = activeByProvider?.[provider.id]
                const probe = probeByProvider?.[provider.id]
                const railPlan = provider.subscription?.account?.plan || provider.advertised?.meta?.tier?.name || ''
                const railWindows = provider.subscription?.windows ?? EMPTY
                const peakPct = railWindows.reduce((max, item) => typeof item.usedPercent === 'number' ? Math.max(max, item.usedPercent) : max, -1)
                return h('button', {
                  key: provider.id, type: 'button', className: 'aw-prov',
                  'aria-current': !creating && saved?.id === provider.id,
                  disabled: busy,
                  onClick: () => selectProvider(provider),
                },
                h(EngineStatusRow, { provider, active, probe }),
                probeErrorLine(active, probe) ? h('span', { className: 'aw-prov-sub aw-engine-error', title: probe.error }, probeErrorLine(active, probe)) : null,
                h('span', { className: 'aw-prov-sub' },
                  h('span', null, total ? tt('modelsBadgeCount', { shown, total }) : tt('modelsNotFetched')),
                  railPlan ? h('span', null, `· ${railPlan}`) : null,
                  peakPct >= 0 ? h('span', null, `· ${peakPct}%`) : null),
                h('span', { className: 'aw-prov-sub aw-prov-cmd aw-mono aw-ellipsis', title: [provider.command, ...provider.args].join(' ') }, [provider.command.split(/[\\/]/u).at(-1), ...provider.args].join(' ')))
              })),
            h('div', { className: 'aw-stack' },
              creating || !saved
                ? h(ProviderForm, {
                  saved: null, draft, templates, existingIds, busy, notice, probeCwd, defaultCwd: activeWorkspacePath || defaultCwd, knownMcp, onToggleMcp: toggleExcludedMcp,
                  onApplyTemplate: applyTemplate, onResetBlank: resetBlank,
                  onChange: changeField, onPolicyChange: changePolicy, onProbeCwd: setProbeCwd, onSave: saveProvider,
                  onCancel: providers.length ? () => selectProvider(providers.find(p => p.id === editing) ?? providers[0]) : null,
                })
                : h(React.Fragment, null,
                  h('section', { className: 'aw-hero' },
                    h('div', { className: 'aw-hero-top' },
                      h('div', { className: 'aw-hero-title' },
                        h('h2', null, saved.label),
                        h('div', { className: 'aw-hero-meta' },
                          h('span', { className: 'aw-note' }, pt('catalogSummary', { count: visibleCount, pending: configChanges + visibilityDelta.total })),
                          h(EngineStatusRow, { provider: saved, active: activeByProvider?.[saved.id], probe: probeByProvider?.[saved.id], detail: true }))),
                      h('div', { className: 'aw-hero-actions' },
                        h(Button, { size: 'sm', variant: 'outline', disabled: busy, onClick: refreshModels }, tt('refreshModels')),
                        h(Button, { size: 'sm', variant: 'outline', disabled: busy, onClick: checkCapabilities }, tt('diagnose')),
                        h(Button, { size: 'sm', variant: 'outline', 'aria-expanded': showConfig, disabled: busy, onClick: () => setShowConfig(v => !v) }, tt(showConfig ? 'hideConfig' : 'providerConfig') + (configChanges ? ` (${configChanges})` : '')))),
                    h('code', { className: 'aw-hero-cmd aw-mono' }, [saved.command, ...saved.args].join(' ')),
                    heroProbeError ? h('div', { className: 'aw-engine-error-row', role: 'status' },
                      h('span', { className: 'aw-engine-error', title: probeByProvider?.[saved.id]?.error }, heroProbeError),
                      h(Button, { size: 'sm', variant: 'outline', disabled: busy, onClick: retryProbe }, tt('probeRetry'))) : null,
                    (tierName || authText || saved.advertised?.meta?.steering) ? h('div', { className: 'aw-pills' },
                      tierName ? h(Tag, { tone: 'info' }, tierName) : null,
                      authText ? h(Tag, { tone: 'quiet' }, `${tt('authLabel')}: ${authText}`) : null,
                      saved.advertised?.meta?.steering ? h(Tag, { tone: 'quiet' }, tt('cap.steering')) : null) : null,
                    modes.length ? h('div', { className: 'aw-pills' },
                      h('span', { className: 'aw-note' }, `${tt('modesLabel')}:`),
                      modes.map(mode => h(Tag, { key: mode.value, tone: 'quiet' }, mode.name ?? mode.value))) : null,
                    statusBanner ? h('p', { className: 'aw-note', role: 'status' }, statusBanner) : null),
                  h(SubscriptionCard, {
                    provider: saved,
                    authStatus: authByProvider?.[saved.id] ?? null,
                    localUsage: localUsageByProvider?.[saved.id] ?? null,
                    authMethods: report?.authMethods ?? saved.advertised?.meta?.authMethods ?? EMPTY,
                    canLogout: Boolean(report?.agentCapabilities?.auth?.logout ?? saved.advertised?.meta?.authLogout),
                    busy,
                    refreshing: usageRefreshing,
                    authBusy,
                    onRefresh: refreshUsage,
                    onAuthenticate: authenticateProvider,
                    onLogout: logoutProvider,
                  }),
                  showConfig ? h(ProviderForm, {
                    saved, draft, dirtyFields, templates, existingIds, busy, notice, probeCwd, defaultCwd: activeWorkspacePath || defaultCwd, knownMcp, templateBackup, onToggleMcp: toggleExcludedMcp,
                    onApplyTemplate: applyTemplate, onRevertTemplate: revertTemplate, onRevertDraft: revertDraft, onResetBlank: resetBlank,
                    onChange: changeField, onPolicyChange: changePolicy, onProbeCwd: setProbeCwd, onSave: saveProvider, onRemove: removeProvider,
                    onCancel: () => setShowConfig(false),
                  }) : null,
                  report ? h(CapabilityReport, { info: report, onClose: () => setReport(null) }) : null,
                  h('section', { className: 'aw-box', 'aria-label': tt('visibleModels') },
                    h('div', { className: 'aw-catalog-head' },
                      h('div', { className: 'aw-row' },
                        h('strong', { className: 'aw-grow' }, pt('catalog')),
                        allModels.length ? h('div', { className: 'aw-row', style: { gap: 6 } },
                          h('span', { className: 'aw-note', style: { whiteSpace: 'nowrap' } }, tt('modelCountShown', { shown: visibleCount, total: allModels.length })),
                          h(Button, { type: 'button', size: 'sm', variant: 'outline', disabled: busy || !hiddenCount, onClick: () => setHiddenModels([]) }, tt('showAllModels')),
                          h(Button, { type: 'button', size: 'sm', variant: 'outline', disabled: busy || !visibleCount, onClick: () => setHiddenModels(allModels.map(m => m.id)) }, tt('hideAllModels'))) : null),
                      allModels.length ? h('div', { className: 'aw-catalog-bar' },
                        allModels.length > 4 || modelQuery ? h(Input, { type: 'search', className: 'aw-input', value: modelQuery, placeholder: tt('modelSearch'), 'aria-label': tt('modelSearch'), onChange: event => setModelQuery(event.target.value) }) : null,
                        h('div', { className: 'aw-chips', role: 'group', 'aria-label': tt('visibleModels') },
                          filterChips.map(([key, label, count]) => h('button', {
                            key, type: 'button', className: 'aw-chip', 'aria-pressed': modelFilter === key,
                            onClick: () => setModelFilter(key),
                          }, label, h('span', { className: 'aw-muted' }, String(count)))))) : null,
                      isDirty ? h('div', { className: 'aw-dirty', role: 'status' },
                        h('span', { className: 'aw-grow aw-delta-summary' }, deltaSummary),
                        h(Button, { type: 'button', size: 'sm', variant: 'ghost', disabled: busy, onClick: () => setHiddenModels(null) }, tt('revertChanges')),
                        h(Button, { type: 'button', size: 'sm', variant: 'primary', className: 'aw-primary', disabled: busy, onClick: saveVisibility }, pt('saveCatalog'))) : null),
                    !allModels.length
                      ? h('div', { className: 'aw-empty-card' },
                        h('p', null, tt('noModelsYet')),
                        h('p', { className: 'aw-note' }, tt('modelsHint')),
                        h(Button, { size: 'sm', variant: 'primary', className: 'aw-primary', disabled: busy, onClick: refreshModels }, tt('fetchModelsNow')))
                      : !filteredModels.length
                        ? h('div', { className: 'aw-empty-card' },
                          h('p', null, tt('noMatchingModels')),
                          h(Button, { size: 'sm', variant: 'ghost', onClick: () => { setModelQuery(''); setModelFilter('all') } }, tt('resetFilters')))
                        : h('div', { className: 'aw-catalog' },
                          filteredModels.map(model => {
                            const nowHidden = hiddenSet.has(model.id)
                            const wasHidden = savedHiddenSet.has(model.id)
                            const delta = nowHidden === wasHidden ? null : (nowHidden ? 'hide' : 'show')
                            return h(ModelRow, {
                              key: model.id, model, hidden: nowHidden, delta, busy, onToggle: toggleModel,
                            })
                          }))),
                  h('p', { className: 'aw-note' }, tt('loginHint')))))
        }

        function Page() {
          const tt = useT()
          const online = useOnline()
          const [busy, setBusy] = React.useState(false)
          const [creating, setCreating] = React.useState(false)
          const inFlight = React.useRef(false)
          const [error, setError] = React.useState('')
          const view = useWorkbench()
          const run = async op => {
            if (inFlight.current) return null
            inFlight.current = true
            setBusy(true); setError('')
            try {
              const result = await api(op)
              if (op.action === 'provider-save' && result) view.applyProvider(result)
              view.refresh()
              return result
            }
            catch (failure) { setError(failure.message); return null }
            finally { inFlight.current = false; setBusy(false) }
          }
          const problem = error || view.error
          return h('div', { className: 'acpw aw-page' }, h('div', { className: 'aw-page-inner' },
            h('header', { className: 'aw-head' },
              h('div', { className: 'aw-grow' }, h('h1', null, tt('panel')), h('p', { className: 'aw-note' }, tt('panelHint'))),
              h('div', { className: 'aw-head-actions' },
                h('span', { className: 'aw-live', role: 'status' }, h(StateDot, { state: online === 'live' ? 'done' : 'warning', size: 8 }), tt(online)),
                h(Button, { size: 'sm', variant: 'primary', className: 'aw-primary', icon: h(IconPlusOutlineRegular, { size: 14 }), disabled: busy, onClick: () => setCreating(true) }, tt('addProvider')))),
            view.data.storageError ? h('div', { className: 'aw-banner', 'data-tone': 'error', role: 'alert' }, h(IconWarningTriangleOutlineRegular, { size: 14 }), tt('storageError', { message: view.data.storageError })) : null,
            problem ? h('div', { className: 'aw-banner', 'data-tone': 'error', role: 'alert' }, h(IconWarningTriangleOutlineRegular, { size: 14 }), problem, view.error ? h(Button, { size: 'sm', variant: 'ghost', onClick: view.refresh }, tt('retry')) : null) : null,
            !view.ready
              ? (view.error ? null : h('p', { className: 'aw-empty', role: 'status' }, tt('loading')))
              : h(ProviderWorkbench, {
                providers: view.data.providers,
                providerTemplates: view.data.providerTemplates,
                activeByProvider: view.data.activeByProvider,
                authByProvider: view.data.authByProvider,
                probeByProvider: view.data.probeByProvider,
                localUsageByProvider: view.data.localUsageByProvider,
                defaultCwd: view.data.defaultCwd,
                run, busy, creating, setCreating,
              })))
        }
      return { Page }
    }

    return { createPage }
  },
  meta: () => ({
    stylesheets: {
      'client.page.css': { text: () => `
.aw-head{display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap}
.aw-head h1{font-size:20px;line-height:28px;font-weight:600}
.aw-head .aw-note{margin-top:4px;font-size:13px;line-height:20px;color:var(--dsw-alias-label-secondary)}
.aw-head-actions{display:flex;align-items:center;gap:10px;flex:none}
.aw-page button:not(.aw-prov,.aw-template){white-space:nowrap;flex-shrink:0}
.aw-live{display:inline-flex;align-items:center;gap:6px;font-size:12px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.aw-banner{display:flex;gap:8px;align-items:flex-start;padding:10px 12px;border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-bg-layer-1);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.aw-banner[data-tone=error]{background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary)}
.aw-banner>svg{flex:none;margin-top:1px}
.aw-banner-text{display:flex;flex-direction:column;gap:4px;min-width:0}
.aw-hub{display:grid;grid-template-columns:minmax(220px,260px) minmax(0,1fr);gap:20px;align-items:start}
@container (max-width:768px){.aw-hub{grid-template-columns:minmax(0,1fr);gap:14px}}
.aw-rail{display:flex;flex-direction:column;gap:4px;min-width:0;position:sticky;top:16px;background:var(--dsw-alias-bg-base);border-radius:var(--dsw-radius-lg,12px)}
@container (max-width:768px){
.aw-rail{position:static;flex-direction:row;gap:6px;overflow-x:auto;padding:2px 20px 2px 2px;overscroll-behavior-x:contain;scrollbar-width:none;mask-image:linear-gradient(to right,#000 calc(100% - 24px),transparent);-webkit-mask-image:linear-gradient(to right,#000 calc(100% - 24px),transparent)}
.aw-rail[data-compact=wrap]{flex-wrap:wrap;overflow-x:visible;padding:2px;mask-image:none;-webkit-mask-image:none}
.aw-rail::-webkit-scrollbar{display:none}
.aw-rail .aw-prov{flex:0 0 auto;justify-content:center;width:auto;max-width:100%;border-color:var(--dsw-alias-border-l2);border-radius:999px;corner-shape:round;background:var(--dsw-alias-card-fill);padding:5px 12px}
.aw-rail .aw-prov[aria-current=true]{background:var(--dsw-specific-sidebar-nav-item-active);border-color:var(--dsw-alias-border-l3)}
.aw-rail :is(.aw-prov-sub,.aw-engine-state,.aw-engine-sep,.aw-engine-latency,.aw-engine-badge){display:none}
}
.aw-prov{display:flex;flex-direction:column;gap:4px;width:100%;padding:9px 10px;border:.5px solid transparent;border-radius:var(--dsw-radius-md,10px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer;min-width:0;transition:background-color 120ms ease}
@media (hover:hover){.aw-prov:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.aw-prov[aria-current=true]{background:var(--dsw-specific-sidebar-nav-item-active);border-color:var(--dsw-alias-border-l2)}
.aw-prov[aria-current=true] :is(.aw-prov-sub:not(.aw-engine-error),.aw-engine-latency,.aw-engine-state:not([data-tone])){color:var(--dsw-alias-label-secondary)}
.aw-prov-top{display:flex;align-items:center;gap:6px;min-width:0}
.aw-prov-meta{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.aw-engine-row{display:flex;align-items:center;gap:8px;min-width:0;width:100%;flex-wrap:nowrap}
.aw-engine-rail{display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;flex:none}
.aw-engine-badge{display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:var(--dsw-radius-sm,6px);background:var(--dsw-alias-bg-layer-1);border:.5px solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-secondary);flex:none}
.aw-engine-badge[data-engine=grok-build]{color:var(--dsw-alias-label-primary)}
.aw-engine-badge[data-engine=antigravity]{color:var(--dsw-alias-state-business-primary)}
.aw-engine-badge[data-engine=claude-code]{color:var(--dsw-alias-state-warn-primary)}
.aw-engine-badge[data-engine=codex],.aw-engine-badge[data-engine=pi]{color:var(--dsw-alias-state-success-primary)}
.aw-engine-badge[data-engine=hermes]{color:var(--dsw-alias-state-business-primary)}
.aw-engine-main{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto}
.aw-engine-sep{color:var(--dsw-alias-label-tertiary);flex:none;opacity:.6}
.aw-engine-state{font-size:11px;line-height:16px;color:var(--dsw-alias-label-secondary);white-space:nowrap;flex:none}
.aw-engine-state[data-tone=ok]{color:var(--dsw-alias-state-success-primary)}
.aw-engine-state[data-tone=active]{color:var(--dsw-alias-state-business-primary)}
.aw-engine-state[data-tone=warn]{color:var(--dsw-alias-state-warn-primary)}
.aw-engine-state[data-tone=error]{color:var(--dsw-alias-state-error-primary)}
.aw-engine-latency{margin-left:auto;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums;white-space:nowrap;flex:none}
.aw-prov-sub{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding-left:20px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.aw-prov-cmd{display:block;min-width:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.aw-hero-meta{display:flex;align-items:center;flex-wrap:wrap;gap:6px 10px;min-width:0}
.aw-engine-meta{display:inline-flex;align-items:center;gap:6px;align-self:flex-start;padding:2px 8px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-1);border:.5px solid var(--dsw-alias-border-l1)}
.aw-auth-bar{gap:10px}
.aw-logout.aw-logout{margin-inline-start:auto;color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 35%,var(--dsw-alias-border-l2))}
@media (hover:hover){.aw-logout.aw-logout:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover-danger);border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary)}}
.aw-engine-error{min-width:0;color:var(--dsw-alias-state-error-primary);overflow-wrap:anywhere}
.aw-engine-error-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;font-size:12px;line-height:18px}
.aw-advanced{min-width:0}
.aw-advanced-body{margin-top:10px}
.aw-checklist{display:flex;flex-wrap:wrap;gap:6px 14px;min-width:0}
.aw-check{display:inline-flex;align-items:center;gap:6px;min-width:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.aw-check-add{display:flex;align-items:center;gap:6px;min-width:0}
.aw-hero{display:flex;flex-direction:column;gap:12px;padding:16px 18px;border-radius:var(--dsw-radius-xl,16px);border:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-card-fill);min-width:0}
.aw-hero-top{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.aw-hero-title{display:flex;flex-direction:column;gap:4px;flex:1 1 200px;min-width:0}
.aw-hero-title h2{font-size:16px;font-weight:500;line-height:24px}
.aw-hero-cmd{max-width:100%;overflow-wrap:anywhere;font-size:12px;color:var(--dsw-alias-label-secondary)}
.aw-hero-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;max-width:100%}
.aw-hero-actions button[aria-expanded=true]{background:var(--dsw-specific-sidebar-nav-item-active);border-color:var(--dsw-alias-border-l3)}
.aw-catalog-head{display:flex;flex-direction:column;gap:10px}
.aw-catalog-bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.aw-catalog-bar .aw-input{flex:1 1 220px;min-width:0}
.aw-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.aw-chip{display:inline-flex;align-items:center;gap:4px;height:26px;padding:0 10px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;corner-shape:round;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}
@media (hover:hover){.aw-chip:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.aw-chip[aria-pressed=true]{background:var(--dsw-specific-sidebar-nav-item-active);border-color:var(--dsw-alias-border-l3);color:var(--dsw-alias-label-primary);font-weight:500}
.aw-dirty{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 12px;border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-state-warn-tertiary);border:.5px solid var(--dsw-alias-state-warn-secondary);color:var(--dsw-alias-label-primary);font-size:12px}
.aw-catalog{display:flex;flex-direction:column;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-card-fill);overflow:hidden;min-width:0}
.aw-box .aw-catalog{border:0;border-top:.5px solid var(--dsw-alias-border-l1);border-radius:0 0 var(--dsw-radius-xl,16px) var(--dsw-radius-xl,16px);margin:0 -16px -16px;background:transparent}
.aw-box .aw-empty-card{border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-bg-base)}
.aw-model-row{display:flex;align-items:center;gap:12px;padding:12px 16px;min-width:0;border-top:.5px solid var(--dsw-alias-border-l1);transition:background-color 120ms ease,opacity 120ms ease}
.aw-model-toggle{display:inline-flex;align-items:center;justify-content:center;min-height:24px;min-width:36px;flex:none;cursor:pointer}
.aw-model-toggle:has([role=switch]:disabled){cursor:default}
.aw-model-row:first-child{border-top:0}
@media (hover:hover){.aw-model-row:hover{background:var(--dsw-alias-interactive-bg-hover)}}
.aw-model-row[data-hidden=true] .aw-model-name{color:var(--dsw-alias-label-secondary)}
.aw-model-body{display:flex;flex-direction:column;gap:4px;flex:1 1 auto;min-width:0}
.aw-model-head{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;min-width:0}
.aw-model-name{font-size:14px;line-height:20px;font-weight:500;color:var(--dsw-alias-label-primary)}
.aw-model-id{font-size:11px;color:var(--dsw-alias-label-tertiary);overflow-wrap:anywhere}
.aw-model-desc{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.aw-pills{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:2px;min-width:0}
.aw-sub-card{display:flex;flex-direction:column;gap:12px;padding:14px 16px;border-radius:var(--dsw-radius-xl,16px);border:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-card-fill);min-width:0}
.aw-sub-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}
.aw-sub-head h3{font-size:13px;font-weight:500;line-height:20px}
.aw-sub-account{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;font-size:12px;line-height:18px}
.aw-quota-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:10px}
.aw-quota-item{display:flex;flex-direction:column;gap:6px;padding:12px 14px;border-radius:var(--dsw-radius-lg,12px);border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);min-width:0}
.aw-quota-top{display:flex;flex-direction:column;gap:4px;min-width:0}
.aw-quota-label{font-size:12px;color:var(--dsw-alias-label-secondary);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.aw-quota-pct{font-size:20px;line-height:28px;font-weight:600;font-variant-numeric:tabular-nums;white-space:nowrap}
.aw-quota-pct[data-tone=warn]{color:var(--dsw-alias-state-warn-primary)}
.aw-quota-pct[data-tone=error]{color:var(--dsw-alias-state-error-primary)}
.aw-quota-track{width:100%;height:6px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-border-l1);overflow:hidden}
.aw-quota-fill{display:block;height:100%;border-radius:inherit;background:var(--dsw-alias-state-business-primary);transition:width 180ms ease}
.aw-quota-fill[data-tone=warn]{background:var(--dsw-alias-state-warn-primary)}
.aw-quota-fill[data-tone=error]{background:var(--dsw-alias-state-error-primary)}
.aw-quota-meta{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.aw-sub-stats{display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap;padding-top:10px;border-top:.5px solid var(--dsw-alias-border-l1);font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.aw-sub-stats strong{font-weight:500;color:var(--dsw-alias-label-secondary)}
.aw-empty-card{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:36px 20px;border:.5px dashed var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-card-fill);text-align:center;color:var(--dsw-alias-label-secondary)}
.aw-stack{display:flex;flex-direction:column;gap:14px;min-width:0}
.aw-box{display:flex;flex-direction:column;gap:14px;padding:16px;border-radius:var(--dsw-radius-xl,16px);border:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-card-fill);min-width:0}
.aw-box-head{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}
.aw-box-head h2,.aw-box-head h3{font-size:14px;font-weight:500;line-height:20px}
.aw-templates{display:flex;flex-direction:column;gap:8px;min-width:0}
.aw-templates-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.aw-templates-title{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.aw-template-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(160px,100%),1fr));gap:8px}
.aw-template{display:flex;flex-direction:column;gap:3px;min-width:0;padding:8px 10px;border-radius:var(--dsw-radius-md,10px);border:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease}
@media (hover:hover){.aw-template:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l3)}}
.aw-template:disabled{opacity:.55;cursor:default}
.aw-template[aria-pressed=true]{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-tertiary)}
.aw-template-top{display:flex;align-items:center;gap:6px;min-width:0}
.aw-template-cmd{font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.aw-form{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.aw-form .aw-wide{grid-column:1/-1}
.aw-form-foot{position:sticky;bottom:0;z-index:2;margin:2px -16px -16px;padding:12px 16px max(12px,env(safe-area-inset-bottom,0px));border-top:.5px solid var(--dsw-alias-border-l1);border-radius:0 0 var(--dsw-radius-xl,16px) var(--dsw-radius-xl,16px);background:var(--dsw-alias-card-fill)}
@container (max-width:560px){.aw-form{grid-template-columns:minmax(0,1fr)}}
.aw-facts{display:grid;grid-template-columns:max-content minmax(0,1fr);gap:4px 16px;font-size:12px;line-height:18px}
.aw-facts dt{color:var(--dsw-alias-label-tertiary)}
.aw-facts dd{min-width:0;overflow-wrap:anywhere}
.aw-tags{display:flex;flex-wrap:wrap;gap:6px}
.aw-field-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.aw-dirty-tag{font-size:11px}
.aw-field[data-dirty=true]>.aw-input,.aw-field[data-dirty=true]>.aw-textarea{border-color:var(--dsw-alias-state-warn-primary)}
.aw-ctx-scope[data-dirty=true]{padding:10px 12px;border-radius:var(--dsw-radius-lg,12px);border:.5px solid var(--dsw-alias-state-warn-secondary);background:var(--dsw-alias-state-warn-tertiary)}
.aw-cmd-warn{padding:8px 10px;border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-state-warn-tertiary);border:.5px solid var(--dsw-alias-state-warn-secondary);color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));font-size:12px;line-height:18px}
.aw-diff-preview{display:flex;flex-direction:column;gap:6px;min-width:0}
.aw-model-row[data-delta=show]{box-shadow:inset 3px 0 0 var(--dsw-alias-state-success-primary)}
.aw-model-row[data-delta=hide]{box-shadow:inset 3px 0 0 var(--dsw-alias-state-error-primary)}
.aw-delta-tag{font-size:11px;font-variant-numeric:tabular-nums}
.aw-delta-summary{font-weight:500;font-variant-numeric:tabular-nums}
` },
    },
  }),
})
