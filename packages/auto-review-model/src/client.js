window.__ModuleLoader__.load({
  id: 'dsh-auto-review-model',
  factory(require) {
    const React = require('react')
    const {
      Button,
      CodeBlock,
      DiffBlock,
      IconChevronDownOutlineRegular,
      IconRefreshOutlineRegular,
      IconRightUpOutlineRegular,
      IconShieldOutlineRegular,
      Menu,
      MenuSurface,
      Modal,
      Tooltip,
      diffTotals,
      isBehindModal,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const MAX_LOG = 200
    const PAGE_SIZE = 20
    const PANEL_MAX_HEIGHT = 360
    const NS = 'auto-review-model'
    const PACKAGE = 'dsh-auto-review-model'
    const SEP = '\u0000'

    function modelLabels(groups) {
      const counts = new Map()
      const providers = new Map()
      for (const group of groups) {
        providers.set(group.name, (providers.get(group.name) ?? 0) + 1)
        for (const m of group.models) counts.set(m.name, (counts.get(m.name) ?? 0) + 1)
      }
      return (group, model) => {
        if (counts.get(model.name) < 2) return model.name
        const provider = group.name && providers.get(group.name) === 1 ? group.name : group.id
        return `${provider} · ${model.name}`
      }
    }

    const en = {
      title: 'Auto review model',
      modelGroup: 'Model selection',
      hint: 'Pick the model that judges Auto review tool calls. "Same as session" keeps the built-in behavior.',
      hintNative: 'Model selection follows DSH\'s built-in Auto review setting by default. Customize rule pre-check, review prompt, and session logs below.',
      model: 'Model',
      effort: 'Reasoning effort',
      sameAsSession: 'Same as session',
      followHostOption: 'Follow host Auto review (default)',
      followingHost: 'Following host Auto review',
      overrideActive: 'Custom model override',
      hostTargetNote: 'Active host target: {target}. Configure in Plugins → Auto review or Settings → Models.',
      nativeAuxModeAuxiliary: 'Shared auxiliary model',
      nativeAuxModePrimary: 'Session model',
      overrideToggle: 'Advanced: override review model',
      overrideHint: 'Override the host Auto review model only when this plugin needs a separate route or reasoning effort.',
      clearOverride: 'Follow host default',
      modelDefault: 'Model default',
      unavailable: '(unavailable)',
      loading: 'Loading models…',
      loadFailed: 'Could not load the model list.',
      configLoading: 'Loading review settings…',
      configFailed: 'Could not load review settings.',
      stale: 'Showing the last known settings. They may be out of date.',
      retrySave: 'Retry save',
      partial: 'Some providers failed to load their models.',
      retry: 'Retry',
      save: 'Save',
      saving: 'Saving…',
      saved: 'Saved.',
      saveFailed: 'Save failed: ',
      warning: 'The review model must support structured JSON output; invalid responses block tool calls.',
      nativeAuxConflict: 'Both Plugins → Auto review ({target}) and this override are set. If the built-in route fails pre-check, Auto review will error before this override runs.',
      promptTitle: 'Review prompt',
      promptMode: 'Mode',
      modeDefault: 'Built-in',
      modeAppend: 'Append rules',
      modeReplace: 'Replace',
      appendHint: 'Appended to the built-in policy while keeping risk levels and JSON output rules.',
      replaceHint: 'Replaces the built-in policy. The required JSON output format is appended automatically, so the reviewer still answers with a valid verdict.',
      appendPlaceholder: 'For example:\n- Treat git push as medium risk unless I named the branch.\n- Deleting files under /tmp is low risk.',
      loadDefault: 'Load built-in prompt',
      defaultUnknown: 'Available after Auto review runs once.',
      diffToggle: 'Diff',
      diffHide: 'Hide diff',
      diffSaved: 'Saved → Draft',
      diffDefault: 'Built-in → Draft',
      diffNoChanges: 'No differences.',
      loadDefaultConfirmTitle: 'Load built-in prompt?',
      loadDefaultConfirmDesc: 'Your current draft differs from the built-in prompt. Loading will replace the text in the editor.',
      loadDefaultConfirmAction: 'Load built-in',
      diffCode: 'Diff',
      diffWrap: 'Wrap lines',
      diffUnwrap: 'Unwrap lines',
      diffCopy: 'Copy',
      diffCopied: 'Copied',
      diffCollapse: 'Show less',
      diffExpand: 'Show {n} more lines',
      diffCollapseAria: 'Collapse diff',
      diffExpandAria: 'Expand {n} more lines',
      ruleTitle: 'Rule pre-check',
      ruleHint: 'Read-only operations inside the workspace (reading files, searching, and status checks) are treated as low risk.',
      ruleMode: 'Mode',
      ruleOff: 'Off',
      ruleShadow: 'Record only',
      ruleEnforce: 'Allow directly',
      ruleHint_off: 'Every call goes to the review model.',
      ruleHint_shadow: 'The review model still decides. The log marks calls the rule would allow, so you can compare before switching.',
      ruleHint_enforce: 'Matching calls skip the review model and run at once. Other calls still go to the review model.',
      chipRule: 'Read-only calls in the workspace skip the review model.',
      chipPrefix: 'Review',
      chipSession: 'Same as session',
      chipHostAux: 'Host auxiliary',
      chipTitle: 'Auto review model: {model}',
      chipTitleSession: 'Auto review uses this session\'s model.',
      chipTitleHost: 'Following host Auto review model: {target}',
      chipMissing: 'Provider "{provider}" is unavailable; falling back to the session model.',
      chipPrompt: 'Review prompt: {mode}',
      chipOpenLog: 'Click to inspect this session\'s reviews.',
      chipCount: '{denied} of {total} reviews blocked (denied or failed)',
      chipCountAll: '{total} reviews, all allowed',
      logTitle: 'Auto reviews in this session',
      logSummary: '{allow} allowed · {deny} denied · {fail} failed',
      logSettings: 'Review settings',
      logClear: 'Clear',
      logClearConfirm: 'Delete the stored review records of this session?',
      cancel: 'Cancel',
      logLoading: 'Loading…',
      logEmpty: 'No reviews yet.',
      logUnavailable: 'Review log unavailable.',
      logClearFailed: 'Could not clear the review log: ',
      logLimit: 'Keeps the latest {n} reviews per session locally.',
      logAllow: 'Allowed',
      logDeny: 'Denied',
      logFailed: 'Review failed',
      logInvalid: 'Invalid answer',
      logRaw: 'Reviewer said:',
      logSessionModel: 'session model',
      logRule: 'rule',
      logRuleMeta: 'Local rule: read-only call inside the workspace',
      logRuleShadow: 'rule would allow',
      logRuleDisagree: 'The rule would allow this call, but the review model did not.',
      logTokens: '{input} in / {output} out tokens',
      effective_allow: 'allowed',
      effective_ask: 'asked you',
      effective_deny: 'blocked',
      effective_cancel: 'cancelled',
      logMore: 'Show older ({n} more)',
      logJump: 'Jump to this tool call',
      logJumpPtc: 'Jump to the code execution that made this call',
      logJumpMissing: 'This call is not in the loaded conversation. Scroll up to load older messages, then try again.',
      risk_low: 'low',
      risk_medium: 'medium',
      risk_high: 'high',
    }
    const zh = {
      title: '自动审查模型',
      modelGroup: '模型选择',
      hint: '选择负责自动审查工具调用的模型；「跟随会话」沿用默认行为。',
      hintNative: '审查模型默认跟随宿主「插件 → 自动审查」设置；此处可配置规则预审、审查提示词并查看实时审查日志。',
      model: '模型',
      effort: '推理强度',
      sameAsSession: '跟随会话',
      followHostOption: '跟随宿主自动审查模型（默认）',
      followingHost: '跟随宿主自动审查模型',
      overrideActive: '已启用模型覆写',
      hostTargetNote: '当前宿主配置：{target}（可在「插件 → 自动审查」或「设置 → 模型」调整）。',
      nativeAuxModeAuxiliary: '宿主默认辅助模型',
      nativeAuxModePrimary: '当前会话主模型',
      overrideToggle: '高级：手动覆写审查模型',
      overrideHint: '仅在需要为本插件单独指定审查模型或推理强度时展开配置。',
      clearOverride: '恢复跟随宿主',
      modelDefault: '模型默认',
      unavailable: '（不可用）',
      loading: '正在加载模型…',
      loadFailed: '无法加载模型列表。',
      configLoading: '正在读取审查设置…',
      configFailed: '无法读取审查设置。',
      stale: '上次读取的设置可能已过期。',
      retrySave: '重试保存',
      partial: '部分供应商的模型加载失败。',
      retry: '重试',
      save: '保存',
      saving: '保存中…',
      saved: '已保存。',
      saveFailed: '保存失败：',
      warning: '审查模型需支持结构化 JSON 输出，回复格式异常时会拦截工具调用。',
      nativeAuxConflict: '「插件 → 自动审查」已配置 {target}，同时此处也设置了覆写模型。若原生路由在预检阶段失败，会在本插件接管前报错，建议仅保留一处配置。',
      promptTitle: '审查提示词',
      promptMode: '模式',
      modeDefault: '内置',
      modeAppend: '追加规则',
      modeReplace: '替换',
      appendHint: '追加到内置策略末尾，保留原有风险分级与输出格式要求。',
      replaceHint: '替换内置策略。系统会自动附带输出格式要求，确保审查结果可正常解析。',
      appendPlaceholder: '例如：\n- git push 一律视为中风险，除非我点名了分支。\n- 删除 /tmp 下的文件视为低风险。',
      loadDefault: '载入内置提示词',
      defaultUnknown: '自动审查运行过一次后即可载入。',
      diffToggle: '查看差异',
      diffHide: '收起差异',
      diffSaved: '已保存 → 当前草稿',
      diffDefault: '内置提示词 → 当前草稿',
      diffNoChanges: '无差异。',
      loadDefaultConfirmTitle: '载入内置提示词？',
      loadDefaultConfirmDesc: '当前草稿与内置提示词不同，载入后将替换编辑器中的内容。',
      loadDefaultConfirmAction: '确认载入',
      diffCode: '差异',
      diffWrap: '自动换行',
      diffUnwrap: '取消换行',
      diffCopy: '复制',
      diffCopied: '已复制',
      diffCollapse: '收起',
      diffExpand: '展开其余 {n} 行',
      diffCollapseAria: '收起差异',
      diffExpandAria: '展开其余 {n} 行',
      ruleTitle: '规则预审',
      ruleHint: '工作区内的只读操作（读取文件、搜索与状态查询）在内置策略中视为低风险。',
      ruleMode: '模式',
      ruleOff: '关闭',
      ruleShadow: '仅记录',
      ruleEnforce: '直接放行',
      ruleHint_off: '所有调用都交给审查模型。',
      ruleHint_shadow: '仍由审查模型判定。日志会标出规则可直接放行的调用，方便对比后再切换。',
      ruleHint_enforce: '命中的调用跳过审查模型直接执行，其余调用照常送审。',
      chipRule: '工作区内的只读调用跳过审查模型。',
      chipPrefix: '审查',
      chipSession: '跟随会话',
      chipHostAux: '宿主辅助模型',
      chipTitle: '自动审查模型：{model}',
      chipTitleSession: '自动审查使用当前会话的模型。',
      chipTitleHost: '跟随宿主自动审查模型：{target}',
      chipMissing: '供应商「{provider}」不可用，已回退到会话模型。',
      chipPrompt: '审查提示词：{mode}',
      chipOpenLog: '点击查看本会话的审查记录。',
      chipCount: '{total} 次审查中拦截 {denied} 次（拒绝或失败）',
      chipCountAll: '{total} 次审查，全部放行',
      logTitle: '本会话的自动审查',
      logSummary: '放行 {allow} · 拒绝 {deny} · 失败 {fail}',
      logSettings: '审查设置',
      logClear: '清空',
      logClearConfirm: '删除本会话已保存的审查记录？',
      cancel: '取消',
      logLoading: '加载中…',
      logEmpty: '暂无审查记录。',
      logUnavailable: '暂时无法读取审查记录。',
      logClearFailed: '未能清空审查记录：',
      logLimit: '每个会话本地保留最近 {n} 条。',
      logAllow: '放行',
      logDeny: '拒绝',
      logFailed: '审查失败',
      logInvalid: '回复不合规',
      logRaw: '审查模型回复：',
      logSessionModel: '会话模型',
      logRule: '规则',
      logRuleMeta: '本地规则：工作区内只读调用',
      logRuleShadow: '规则可放行',
      logRuleDisagree: '规则判定可放行，但审查模型没有放行。',
      logTokens: '输入 {input} / 输出 {output} tokens',
      effective_allow: '已放行',
      effective_ask: '转为询问',
      effective_deny: '已拦截',
      effective_cancel: '已取消',
      logMore: '显示更早的（还有 {n} 条）',
      logJump: '跳转到这次工具调用',
      logJumpPtc: '跳转到发起此次调用的代码执行',
      logJumpMissing: '这次调用不在已加载的对话里，向上滚动加载更早消息后再试。',
      risk_low: '低风险',
      risk_medium: '中风险',
      risk_high: '高风险',
    }


    async function getJson(path, init) {
      const r = await fetch(path, { ...init, headers: { accept: 'application/json', ...(init?.body ? { 'content-type': 'application/json' } : {}) } })
      let data = null
      try { data = await r.json() } catch {}
      if (!r.ok) throw new Error(data?.message ?? `HTTP ${r.status}`)
      return data
    }

    const MODES = ['default', 'append', 'replace']
    const RULE_MODES = ['off', 'shadow', 'enforce']
    function normalize(s) {
      if (!MODES.includes(s?.promptMode) || !RULE_MODES.includes(s?.ruleMode)
        || ['provider', 'model', 'reasoningEffort', 'prompt'].some(key => typeof s[key] !== 'string')) {
        throw new Error('Invalid review settings')
      }
      return s
    }


    return {
      inject: ['slots', 'locale', 'remote', 'remote:models'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'auto-review-model: dictionaries')
        const t = ctx.locale.bind(NS)

        let shared = { config: null, configStatus: 'loading', groups: [], modelLabel: modelLabels([]), catalogStatus: 'loading', partial: false }
        const listeners = new Set()
        const publish = next => { shared = { ...shared, ...next }; listeners.forEach(fn => fn()) }
        let configRead = 0
        let catalogRead = 0
        const refreshConfig = async () => {
          const id = ++configRead
          try {
            const raw = await getJson('auto-review-model/state')
            if (id === configRead) publish({ config: normalize(raw), configStatus: 'ready' })
          } catch {
            if (id === configRead) publish({ configStatus: 'error' })
          }
        }
        const refreshCatalog = async () => {
          const id = ++catalogRead
          try {
            const res = await ctx.remote.models.catalog()
            if (id !== catalogRead) return
            if (!res.ok) throw res.error ?? new Error('catalog')
            const { groups, failures } = res.value
            publish({ groups, modelLabel: modelLabels(groups), catalogStatus: 'ready', partial: failures.length > 0 })
          } catch {
            if (id === catalogRead) publish({ catalogStatus: 'error' })
          }
        }
        const refreshAll = () => { refreshConfig(); refreshCatalog() }
        const subscribe = fn => {
          if (listeners.size === 0) refreshAll()
          listeners.add(fn)
          return () => listeners.delete(fn)
        }
        const subscribeSettings = fn => {
          if (listeners.size > 0) refreshAll()
          return subscribe(fn)
        }
        ctx.effect(() => {
          const offs = [
            ctx.remote.$on('llm/adapters-updated', refreshCatalog),
            ctx.remote.$on('settings/document-updated', refreshAll),
          ]
          window.addEventListener('focus', refreshConfig)
          return () => { offs.forEach(off => { try { off() } catch {} }); window.removeEventListener('focus', refreshConfig) }
        }, 'auto-review-model: chip data')

        const LOG_CHANNEL = 'dsh-auto-review-model-log'
        const LOG_POLL_MS = 3_000
        const LOG_WAKE_THROTTLE_MS = 15_000

        function useReviewLog(sessionId, enabled, live, running) {
          const [log, setLog] = React.useState({ sessionId: null, status: 'loading', entries: [] })
          const controlRef = React.useRef({ fetchLog: null, applyEntries: null })
          const prevRunningRef = React.useRef(running)

          React.useEffect(() => {
            if (!enabled || !sessionId) {
              controlRef.current = { fetchLog: null, applyEntries: null }
              setLog(prev => (prev.sessionId === null && prev.status === 'loading' && prev.entries.length === 0
                ? prev
                : { sessionId: null, status: 'loading', entries: [] }))
              return undefined
            }
            setLog(prev => (prev.sessionId === sessionId ? prev : { sessionId, status: 'loading', entries: [] }))
            const controller = new AbortController()
            let lastFetchedAt = 0
            let inflight = false
            let pendingForce = false
            let seq = 0
            let channel = null
            if (typeof BroadcastChannel === 'function') {
              try { channel = new BroadcastChannel(LOG_CHANNEL) } catch {}
            }
            const applyEntries = (entries, broadcast = false) => {
              if (!Array.isArray(entries)) return
              pendingForce = false
              seq += 1
              lastFetchedAt = Date.now()
              setLog({ sessionId, status: 'ready', entries })
              if (broadcast && channel) {
                try { BroadcastChannel.prototype.postMessage.call(channel, { sessionId, entries }) } catch {}
              }
            }
            const fetchLog = (force = false, queue = false) => {
              if (inflight) {
                if (queue) pendingForce = true
                return
              }
              if (!force && Date.now() - lastFetchedAt < LOG_WAKE_THROTTLE_MS) return
              inflight = true
              lastFetchedAt = Date.now()
              const reqSeq = ++seq
              fetch(`auto-review-model/log?session=${encodeURIComponent(sessionId)}`, {
                headers: { accept: 'application/json' },
                cache: 'no-store',
                signal: controller.signal,
              })
                .then(r => r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`)))
                .then(data => {
                  if (!controller.signal.aborted && reqSeq === seq && data && Array.isArray(data.entries)) {
                    setLog({ sessionId, status: 'ready', entries: data.entries })
                  }
                })
                .catch(() => {
                  if (!controller.signal.aborted && reqSeq === seq) {
                    setLog(l => (l.sessionId === sessionId && l.status === 'ready' ? l : { sessionId, status: 'unavailable', entries: [] }))
                  }
                })
                .finally(() => {
                  inflight = false
                  if (pendingForce && !controller.signal.aborted) {
                    pendingForce = false
                    fetchLog(true)
                  }
                })
            }
            controlRef.current = { fetchLog, applyEntries }
            const onMessage = event => {
              const msg = event?.data
              if (msg && msg.sessionId === sessionId && Array.isArray(msg.entries)) applyEntries(msg.entries, false)
            }
            channel?.addEventListener?.('message', onMessage)
            fetchLog(true)
            const onWake = () => {
              if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
              fetchLog(false)
            }
            window.addEventListener('focus', onWake)
            document.addEventListener('visibilitychange', onWake)
            return () => {
              controller.abort()
              controlRef.current = { fetchLog: null, applyEntries: null }
              window.removeEventListener('focus', onWake)
              document.removeEventListener('visibilitychange', onWake)
              if (channel) {
                channel.removeEventListener?.('message', onMessage)
                try { channel.close() } catch {}
              }
            }
          }, [sessionId, enabled])

          React.useEffect(() => {
            if (!enabled || !sessionId || !live) return undefined
            controlRef.current.fetchLog?.(true)
            const onVisible = () => {
              if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
              controlRef.current.fetchLog?.(true)
            }
            document.addEventListener('visibilitychange', onVisible)
            const timer = setInterval(() => {
              if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
              controlRef.current.fetchLog?.(true)
            }, LOG_POLL_MS)
            return () => {
              clearInterval(timer)
              document.removeEventListener('visibilitychange', onVisible)
            }
          }, [sessionId, enabled, live])

          React.useEffect(() => {
            const wasRunning = prevRunningRef.current
            prevRunningRef.current = running
            if (enabled && sessionId && wasRunning && !running) controlRef.current.fetchLog?.(true, true)
          }, [sessionId, enabled, running])

          const applyEntries = React.useCallback(entries => {
            controlRef.current.applyEntries?.(entries, true)
          }, [])

          return {
            status: log.sessionId === sessionId ? log.status : 'loading',
            entries: log.sessionId === sessionId ? log.entries : [],
            applyEntries,
          }
        }

        const fmtTime = at => {
          const d = new Date(at)
          const p = n => String(n).padStart(2, '0')
          return `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
        }
        const fmtMs = ms => (ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${ms}ms`)

        function verdictOf(e) {
          const base = e.rule === 'applied' ? { tone: 'ok', text: `${t('logAllow')} · ${t('logRule')}` }
            : e.status === 'error' ? { tone: 'err', text: t('logFailed') }
            : e.status === 'invalid' ? { tone: 'err', text: t('logInvalid') }
            : { tone: e.decision === 'allow' ? (e.risk === 'low' ? 'ok' : 'warn') : 'err', text: `${t(e.decision === 'allow' ? 'logAllow' : 'logDeny')} · ${t(`risk_${e.risk}`)}` }
          return e.effective === undefined ? base : { tone: e.effective === 'allow' ? 'ok' : base.tone, text: `${base.text} → ${t(`effective_${e.effective}`)}` }
        }

        function reveal(el) {
          let changed = false
          for (let p = el.parentElement; p !== null; p = p.parentElement) {
            if (p.hidden || p.getAttribute('hidden') === 'until-found') { p.dispatchEvent(new Event('beforematch', { bubbles: true })); changed = true }
            if (p.tagName === 'DETAILS' && !p.open) { p.open = true; changed = true }
          }
          return changed
        }

        const findCard = id => document.querySelector(`[data-chat-call-id="${CSS.escape(id)}"]`)

        // external: Tail-follow can move the host scroll container as content grows.
        function land(card) {
          const scroller = card.closest('[data-conversation-scroll]')
          if (scroller !== null) {
            const rect = card.getBoundingClientRect()
            const box = scroller.getBoundingClientRect()
            scroller.scrollTop += rect.height > box.height * 0.6
              ? rect.top - box.top - 80
              : rect.top + rect.height / 2 - (box.top + box.height / 2)
          } else card.scrollIntoView({ block: 'center', behavior: 'instant' })
        }

        let flashed = null
        let flashTimer = null
        function jumpToCall(id) {
          let card = findCard(id)
          if (card === null) return false
          if (reveal(card)) card = findCard(id) ?? card
          land(card)
          setTimeout(() => { const again = findCard(id); if (again !== null) land(again) }, 150)
          if (flashed !== null) flashed.removeAttribute('data-arm-flash')
          if (flashTimer !== null) clearTimeout(flashTimer)
          flashed = card
          card.removeAttribute('data-arm-flash')
          void card.offsetWidth
          card.setAttribute('data-arm-flash', '')
          flashTimer = setTimeout(() => { card.removeAttribute('data-arm-flash'); flashed = null; flashTimer = null }, 1600)
          return true
        }

        function ReviewRow({ entry, onJump }) {
          const [open, setOpen] = React.useState(false)
          const [missing, setMissing] = React.useState(false)
          const v = verdictOf(entry)
          const detail = entry.reason ?? entry.error ?? (entry.raw !== undefined ? `${t('logRaw')} ${entry.raw}` : undefined)
          const target = entry.rootCallId || entry.callId
          const jump = () => {
            if (onJump(target)) setMissing(false)
            else setMissing(true)
          }
          const jumpLabel = t(entry.mode === 'ptc-inner' ? 'logJumpPtc' : 'logJump')
          const disagree = entry.rule === 'shadow' && !(entry.status === 'ok' && entry.decision === 'allow')
          const route = entry.rule === 'applied'
            ? t('logRuleMeta')
            : `${entry.provider}/${entry.model}${entry.effort ? ` (${entry.effort})` : ''}${entry.routed ? '' : ` · ${t('logSessionModel')}`}`
          return h('li', { className: 'arm-log-row' },
            h('div', { className: 'arm-log-line' },
              h('button', { type: 'button', className: 'arm-log-head', onClick: () => setOpen(!open), 'aria-expanded': open },
                h('span', { className: 'arm-log-time' }, fmtTime(entry.at)),
                h('span', { className: 'arm-log-tool', title: entry.tool || '?' }, entry.tool || '?', entry.mode === 'ptc-inner' ? h('span', { className: 'arm-log-dim' }, ' (PTC)') : null),
                h('span', { className: `arm-log-verdict ${v.tone}` }, v.text)),
              target ? h(Tooltip, { label: jumpLabel, side: 'top', portal: true },
                h(Button, {
                  variant: 'ghost',
                  size: 'sm',
                  className: 'arm-log-jump',
                  onClick: jump,
                  'aria-label': jumpLabel,
                  icon: h(IconRightUpOutlineRegular, { size: 13 }),
                })) : null),
            missing ? h('div', { className: 'arm-log-reason warn' }, t('logJumpMissing')) : null,
            disagree ? h('div', { className: 'arm-log-reason warn' }, t('logRuleDisagree')) : null,
            detail === undefined || open ? null : h('div', { className: 'arm-log-reason', title: detail }, detail),
            open ? h('div', { className: 'arm-log-detail' },
              detail === undefined ? null : h('div', { className: 'arm-log-reason full' }, detail),
              h('div', { className: 'arm-log-meta' },
                route,
                entry.rule === 'shadow' ? ` · ${t('logRuleShadow')}` : '',
                entry.rule === 'applied' ? '' : ` · ${fmtMs(entry.ms)}`,
                entry.usage ? ` · ${t('logTokens', { input: entry.usage.input, output: entry.usage.output })}` : ''),
              entry.args ? h(CodeBlock, { code: entry.args, lang: 'json', showHeader: false, className: 'arm-log-args' }) : null) : null)
        }

        function ReviewPanel({ anchor, log, sessionId, onClose, onEntries, Portal }) {
          const ref = React.useRef(null)
          const focusedRef = React.useRef(false)
          const [pos, setPos] = React.useState(null)
          const [clearing, setClearing] = React.useState(false)
          const [confirmClear, setConfirmClear] = React.useState(false)
          const [clearError, setClearError] = React.useState('')
          React.useLayoutEffect(() => {
            const place = () => {
              const r = anchor.current?.getBoundingClientRect()
              if (!r) return
              const width = Math.min(440, window.innerWidth - 16)
              const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8))
              const above = r.top - 16
              const below = window.innerHeight - r.bottom - 16
              const openBelow = above < 180 && below > above
              setPos(openBelow
                ? { left, top: r.bottom + 6, bottom: undefined, width, maxHeight: Math.min(PANEL_MAX_HEIGHT, Math.max(160, below)) }
                : { left, top: undefined, bottom: window.innerHeight - r.top + 6, width, maxHeight: Math.min(PANEL_MAX_HEIGHT, Math.max(160, above)) })
            }
            place()
            window.addEventListener('resize', place)
            let ro = null
            const anchorEl = anchor.current
            if (anchorEl && typeof ResizeObserver === 'function') {
              ro = new ResizeObserver(place)
              ro.observe(anchorEl)
              const dockParent = anchorEl.closest?.('[data-composer-dock]')?.parentElement || anchorEl.parentElement
              if (dockParent && dockParent !== anchorEl) ro.observe(dockParent)
              const mainEl = anchorEl.closest?.('main')
              if (mainEl && mainEl !== anchorEl && mainEl !== dockParent) ro.observe(mainEl)
            }
            return () => {
              window.removeEventListener('resize', place)
              ro?.disconnect()
            }
          }, [anchor])
          React.useEffect(() => {
            if (!pos || focusedRef.current) return
            focusedRef.current = true
            ref.current?.focus?.({ preventScroll: true })
          }, [pos])
          React.useEffect(() => {
            const anchorEl = anchor.current
            return () => {
              const active = document.activeElement
              if (!active || active === document.body || ref.current?.contains(active)) {
                anchorEl?.focus?.({ preventScroll: true })
              }
            }
          }, [anchor])
          React.useEffect(() => {
            if (confirmClear) return undefined
            const onDown = e => {
              if (ref.current?.contains(e.target) || anchor.current?.contains(e.target)) return
              onClose()
            }
            const onKey = e => {
              if (e.key !== 'Escape' || e.isComposing || e.keyCode === 229 || e.defaultPrevented) return
              if (typeof isBehindModal === 'function' && isBehindModal(ref.current)) return
              if (document.querySelector('[role="dialog"][aria-modal="true"], [data-menu-popup], [role="menu"]')) return
              e.preventDefault()
              onClose()
              anchor.current?.focus?.()
            }
            document.addEventListener('pointerdown', onDown, true)
            document.addEventListener('keydown', onKey)
            return () => { document.removeEventListener('pointerdown', onDown, true); document.removeEventListener('keydown', onKey) }
          }, [anchor, onClose, confirmClear])
          const nav = ctx.get('pluginNavigation')
          const [shown, setShown] = React.useState(PAGE_SIZE)
          const entries = log.entries.toReversed()
          const visible = entries.slice(0, shown)
          const hidden = entries.length - visible.length
          const counts = { allow: 0, deny: 0, fail: 0 }
          for (const e of log.entries) {
            if (e.status !== 'ok') counts.fail++
            else if (e.decision === 'allow') counts.allow++
            else counts.deny++
          }
          const runClear = async () => {
            setConfirmClear(false)
            setClearing(true); setClearError('')
            try {
              const cleared = await getJson(`auto-review-model/log/clear?session=${encodeURIComponent(sessionId)}`, { method: 'POST', body: '{}' })
              onEntries?.(Array.isArray(cleared?.entries) ? cleared.entries : [])
            }
            catch (error) { setClearError(error.message) }
            finally { setClearing(false) }
          }
          if (pos === null) return null
          const popProps = {
            ref,
            tabIndex: -1,
            className: MenuSurface ? 'arm-pop' : 'arm-pop is-fallback',
            role: 'dialog',
            'aria-label': t('logTitle'),
            style: { left: pos.left, top: pos.top, bottom: pos.bottom, width: pos.width, maxHeight: pos.maxHeight },
          }
          const panel = h(MenuSurface || 'div', popProps,
            h('div', { className: 'arm-pop-head' },
              h('div', { className: 'arm-pop-heading' },
                h('div', { className: 'arm-pop-title' }, t('logTitle')),
                log.status === 'ready' && entries.length > 0 ? h('div', { className: 'arm-pop-summary arm-log-dim' }, t('logSummary', { allow: counts.allow, deny: counts.deny, fail: counts.fail })) : null),
              h('div', { className: 'arm-pop-actions' },
                nav === undefined ? null : h(Button, { variant: 'outline', size: 'sm', className: 'arm-pop-btn', onClick: () => { onClose(); nav.openBundle(PACKAGE) } }, t('logSettings')),
                entries.length === 0 ? null : h(Button, { variant: 'outline', size: 'sm', className: 'arm-pop-btn', disabled: clearing, onClick: () => setConfirmClear(true) }, t('logClear')))),
            clearError ? h('div', { className: 'arm-pop-empty', role: 'alert' }, t('logClearFailed') + clearError) : null,
            log.status === 'unavailable' ? h('div', { className: 'arm-pop-empty', role: 'status' }, t('logUnavailable')) : null,
            log.status === 'loading' ? h('div', { className: 'arm-pop-empty' }, t('logLoading'))
              : entries.length === 0 ? log.status === 'ready' && h('div', { className: 'arm-pop-empty' }, t('logEmpty'))
              : h('ul', { className: 'arm-log' },
                visible.map(e => h(ReviewRow, { key: e.id, entry: e, onJump: id => { const ok = jumpToCall(id); if (ok) onClose(); return ok } })),
                hidden === 0 ? null : h('li', { className: 'arm-log-more' },
                  h(Button, { variant: 'outline', size: 'sm', className: 'arm-pop-btn', onClick: () => setShown(n => n + PAGE_SIZE) }, t('logMore', { n: hidden })))),
            entries.length > 0 ? h('div', { className: 'arm-pop-foot' }, t('logLimit', { n: MAX_LOG })) : null)
          return h(React.Fragment, null, Portal ? h(Portal, null, panel) : panel,
          confirmClear ? h(Modal, {
            open: true,
            tone: 'warning',
            onClose: () => setConfirmClear(false),
            title: t('logClear'),
            closeLabel: t('cancel'),
            description: t('logClearConfirm'),
            footer: h(React.Fragment, null,
              h(Button, { variant: 'outline', 'data-modal-autofocus': true, onClick: () => setConfirmClear(false) }, t('cancel')),
              h(Button, { variant: 'primary', className: 'arm-danger-fill', onClick: () => void runClear() }, t('logClear'))),
          }) : null)
        }

        function describeNativeAux(aux, groups, modelLabel) {
          if (!aux) return null
          let shortLabel = t('nativeAuxModePrimary')
          let fullLabel = shortLabel
          if (aux.mode === 'exact' && aux.provider && aux.model) {
            const group = groups.find(g => g.id === aux.provider)
            const found = group?.models.find(m => m.id === aux.model)
            shortLabel = found ? modelLabel(group, found) : `${aux.provider}/${aux.model}`
            fullLabel = found ? `${group?.name ?? aux.provider} / ${found.name}` : `${aux.provider}/${aux.model}`
          } else if (aux.mode === 'auxiliary') {
            shortLabel = t('nativeAuxModeAuxiliary')
            fullLabel = shortLabel
          }
          const effort = typeof aux.reasoningEffort === 'string' ? aux.reasoningEffort : ''
          return {
            chip: aux.mode === 'exact'
              ? shortLabel + (effort ? ` · ${effort}` : '')
              : aux.mode === 'auxiliary'
                ? t('chipHostAux') + (effort ? ` · ${effort}` : '')
                : t('chipSession') + (effort ? ` · ${effort}` : ''),
            short: shortLabel + (effort ? ` · ${effort}` : ''),
            full: fullLabel + (effort ? ` (${effort})` : ''),
          }
        }

        function ReviewChip({ useProjection, sessionId, useSession, useDocumentPortal }) {
          const Portal = useDocumentPortal?.()
          React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
          const data = React.useSyncExternalStore(subscribe, () => shared)
          const permissions = useProjection('permissions')
          const auto = permissions?.currentValue === 'auto'
          const useReadSession = typeof useSession === 'function' ? useSession : () => false
          const blank = Boolean(useReadSession(s => s?.blank))
          const running = Boolean(useReadSession(s => s?.running))
          const [open, setOpen] = React.useState(false)
          const log = useReviewLog(sessionId, auto && (!blank || open), open, running)
          const anchor = React.useRef(null)
          const close = React.useCallback(() => setOpen(false), [])
          if (!auto || data.config === null) return null
          const { provider, model, reasoningEffort, promptMode, ruleMode, nativeAuxiliary } = data.config
          const group = data.groups.find(g => g.id === provider)
          const found = group?.models.find(m => m.id === model)
          const missing = provider !== '' && data.groups.length > 0 && group === undefined
          const modelName = found ? data.modelLabel(group, found) : `${provider}/${model}`
          const nativeAuxInfo = provider === '' ? describeNativeAux(nativeAuxiliary, data.groups, data.modelLabel) : null
          const name = provider === ''
            ? (nativeAuxInfo ? nativeAuxInfo.chip : t('chipSession'))
            : modelName + (reasoningEffort ? ` · ${reasoningEffort}` : '')
          const lines = [provider === ''
            ? (nativeAuxInfo ? t('chipTitleHost', { target: nativeAuxInfo.full }) : t('chipTitleSession'))
            : t('chipTitle', { model: `${group?.name ?? provider} / ${found?.name ?? model}${reasoningEffort ? ` (${reasoningEffort})` : ''}` })]
          if (data.configStatus === 'error') lines.push(t('stale'))
          if (missing) lines.push(t('chipMissing', { provider }))
          if (promptMode !== 'default') lines.push(t('chipPrompt', { mode: t(promptMode === 'append' ? 'modeAppend' : 'modeReplace') }))
          if (ruleMode === 'enforce') lines.push(t('chipRule'))
          const total = log.entries.length
          const denied = log.entries.filter(e => e.status !== 'ok' || e.decision === 'deny').length
          const countLabel = total === 0 ? '' : denied > 0 ? t('chipCount', { denied, total }) : t('chipCountAll', { total })
          if (countLabel) lines.push(countLabel)
          lines.push(t('chipOpenLog'))
          return h(React.Fragment, null,
            h(Tooltip, { label: lines.join('\n'), side: 'top', portal: true, disabled: open },
              h('button', {
                ref: anchor, type: 'button', onClick: () => setOpen(!open), 'aria-expanded': open, 'aria-haspopup': 'dialog',
                className: missing || data.configStatus === 'error' ? 'arm-chip warn' : 'arm-chip', 'aria-label': lines.join(' '),
              },
              h('span', { className: 'arm-chip-prefix' }, t('chipPrefix')),
              h('b', null, name),
              total === 0 ? null : h('span', { className: denied > 0 ? 'arm-chip-count err' : 'arm-chip-count' }, denied > 0 ? `${denied}/${total}` : String(total)))),
            open ? h(ReviewPanel, { anchor, log, sessionId, onClose: close, onEntries: log.applyEntries, Portal }) : null)
        }

        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left',
          id: 'auto-review-model.chip',
          order: 100,
          locale: NS,
        }, props => h(ReviewChip, { ...props, key: props.sessionId })))

        function NativeSelect({ value, options, onChange, disabled, ariaLabel, placeholder, maxVisibleRows = 10 }) {
          const [open, setOpen] = React.useState(false)
          const triggerRef = React.useRef(null)
          const shown = open && !disabled
          const list = Array.isArray(options) ? options : []
          const items = list.map((opt, idx) => (
            opt.type === 'separator' || opt.type === 'label'
              ? { type: opt.type, id: opt.id ?? `${opt.type}-${idx}`, ...(opt.text !== undefined ? { text: opt.text } : {}) }
              : { id: String(opt.value), label: opt.label, ...(opt.disabled ? { disabled: true } : {}) }
          ))
          const selectedId = value == null ? '' : String(value)
          const active = list.find(opt => !opt.type && String(opt.value) === selectedId)
          const displayLabel = active ? active.label : (placeholder ?? selectedId)
          return h(Menu, {
            open: shown,
            onClose: () => setOpen(false),
            items,
            selectedId,
            onSelect: id => {
              setOpen(false)
              triggerRef.current?.focus({ preventScroll: true })
              if (id !== selectedId && typeof onChange === 'function') onChange(id)
            },
            portal: true,
            autoFocus: true,
            minWidthFromAnchor: true,
            maxVisibleRows,
            className: 'arm-select-menu',
            anchor: h(Button, {
              ref: triggerRef,
              variant: 'outline',
              size: 'sm',
              className: 'arm-select-btn',
              disabled: Boolean(disabled),
              'aria-label': `${ariaLabel}: ${displayLabel}`,
              'aria-haspopup': 'menu',
              'aria-expanded': shown,
              onClick: () => setOpen(prev => !prev),
            },
            h('span', { className: 'arm-select-label', title: displayLabel }, displayLabel),
            h(IconChevronDownOutlineRegular, { size: 14, className: 'arm-select-chev', 'aria-hidden': true })),
          })
        }

        function Settings() {
          React.useSyncExternalStore(fn => ctx.locale.subscribe(fn), () => ctx.locale.getSnapshot())
          const { config: saved, configStatus, groups, modelLabel, catalogStatus, partial } = React.useSyncExternalStore(subscribeSettings, () => shared)
          const [draft, setDraft] = React.useState(null)
          const [status, setStatus] = React.useState({ kind: 'idle' })
          const [showDiff, setShowDiff] = React.useState(false)
          const [diffBase, setDiffBase] = React.useState('saved')
          const [confirmLoadDefault, setConfirmLoadDefault] = React.useState(false)
          const [overrideOpen, setOverrideOpen] = React.useState(false)
          const overrideInitRef = React.useRef(false)
          React.useEffect(() => {
            if (saved !== null && !overrideInitRef.current) {
              overrideInitRef.current = true
              if (saved.provider !== '') setOverrideOpen(true)
            }
          }, [saved])

          const retry = action => h(Button, {
            variant: 'outline', size: 'sm', icon: h(IconRefreshOutlineRegular, { size: 14 }), onClick: action,
          }, t('retry'))
          const configNotice = configStatus === 'error'
            ? h('div', { className: 'arm-note err', role: 'alert' }, t('configFailed'), ' ', saved ? t('stale') : null, ' ', retry(refreshConfig))
            : null
          const catalogNotice = catalogStatus === 'error'
            ? h('div', { className: 'arm-note err', role: 'alert' }, t('loadFailed'), ' ', retry(refreshCatalog))
            : partial ? h('div', { className: 'arm-note warn' }, t('partial'), ' ', retry(refreshCatalog)) : null
          if (saved === null) return h('div', { className: 'arm' },
            h('h2', { className: 'arm-title' }, t('title')),
            configNotice ?? h('div', { className: 'arm-note', role: 'status' }, t('configLoading')),
            catalogNotice)

          const value = draft ?? saved
          const key = value.provider === '' ? '' : `${value.provider}${SEP}${value.model}`
          const selectedGroup = groups.find(g => g.id === value.provider)
          const found = selectedGroup?.models.find(m => m.id === value.model)
          const efforts = found?.reasoning?.efforts ?? []
          const dirty = ['provider', 'model', 'reasoningEffort', 'promptMode', 'prompt', 'ruleMode'].some(f => saved[f] !== value[f])
          const replaceEmpty = value.promptMode === 'replace' && value.prompt.trim() === ''
          const hasNativeAux = Boolean(saved.nativeAuxiliary)
          const nativeAuxInfo = hasNativeAux ? describeNativeAux(saved.nativeAuxiliary, groups, modelLabel) : null
          const hasOverride = value.provider !== ''
          const overrideSummary = hasOverride
            ? (found ? modelLabel(selectedGroup, found) : `${value.provider}/${value.model}`) + (value.reasoningEffort ? ` · ${value.reasoningEffort}` : '')
            : ''

          const onModel = next => {
            const [provider = '', model = ''] = next === '' ? [] : next.split(SEP)
            setDraft({ ...value, provider, model, reasoningEffort: '' })
            setStatus({ kind: 'idle' })
          }
          const clearOverride = () => {
            setDraft({ ...value, provider: '', model: '', reasoningEffort: '' })
            setStatus({ kind: 'idle' })
          }
          const onEffort = reasoningEffort => {
            setDraft({ ...value, reasoningEffort })
            setStatus({ kind: 'idle' })
          }
          const onMode = promptMode => {
            const prompt = promptMode === 'replace' && value.prompt.trim() === '' && saved?.defaultPrompt ? saved.defaultPrompt : value.prompt
            setDraft({ ...value, promptMode, prompt })
            setStatus({ kind: 'idle' })
          }
          const onPrompt = e => {
            setDraft({ ...value, prompt: e.target.value })
            setStatus({ kind: 'idle' })
          }
          const onRule = ruleMode => {
            setDraft({ ...value, ruleMode })
            setStatus({ kind: 'idle' })
          }
          const loadDefault = () => {
            if (!saved?.defaultPrompt) return
            if (value.prompt.trim() !== '' && value.prompt !== saved.defaultPrompt) {
              setConfirmLoadDefault(true)
              return
            }
            setDraft({ ...value, prompt: saved.defaultPrompt })
            setStatus({ kind: 'idle' })
          }
          const applyLoadDefault = () => {
            setConfirmLoadDefault(false)
            if (!saved?.defaultPrompt) return
            setDraft({ ...value, prompt: saved.defaultPrompt })
            setStatus({ kind: 'idle' })
          }
          const diffLabels = {
            codeLabel: t('diffCode'),
            wrapLabel: t('diffWrap'),
            unwrapLabel: t('diffUnwrap'),
            copy: t('diffCopy'),
            copied: t('diffCopied'),
            collapse: t('diffCollapse'),
            expand: n => t('diffExpand', { n }),
            collapseAria: t('diffCollapseAria'),
            expandAria: n => t('diffExpandAria', { n }),
          }
          const activeDiffBase = diffBase === 'default' && saved?.defaultPrompt ? 'default' : 'saved'
          const diffOldText = activeDiffBase === 'default' ? (saved?.defaultPrompt ?? '') : (saved?.prompt ?? '')
          const promptDiffs = showDiff && value.promptMode !== 'default' && diffOldText !== value.prompt
            ? [{ path: activeDiffBase === 'default' ? t('diffDefault') : t('diffSaved'), oldText: diffOldText, newText: value.prompt }]
            : null
          const promptTot = promptDiffs && typeof diffTotals === 'function' ? diffTotals(promptDiffs) : null
          const promptAdded = promptTot ? (promptTot.added ?? promptTot.additions ?? 0) : 0
          const promptRemoved = promptTot ? (promptTot.removed ?? promptTot.deletions ?? 0) : 0
          const save = async () => {
            setStatus({ kind: 'saving' })
            try {
              const body = {
                provider: value.provider,
                model: value.model,
                reasoningEffort: value.reasoningEffort,
                promptMode: value.promptMode,
                prompt: value.prompt,
                ruleMode: value.ruleMode,
              }
              const res = normalize(await getJson('auto-review-model/set', { method: 'POST', body: JSON.stringify(body) }))
              const nextConfig = saved?.nativeAuxiliary && !res.nativeAuxiliary ? { ...res, nativeAuxiliary: saved.nativeAuxiliary } : res
              setDraft(null)
              configRead++
              publish({ config: nextConfig, configStatus: 'ready' })
              setStatus({ kind: 'ok' })
            } catch (e) {
              setStatus({ kind: 'err', message: e.message })
            }
          }

          const modelOptions = [{ value: '', label: hasNativeAux ? t('followHostOption') : t('sameAsSession') }]
          for (const g of groups) {
            if (g.models.length === 0) continue
            modelOptions.push({ type: 'separator', id: `sep-${g.id}` })
            modelOptions.push({ type: 'label', id: `grp-${g.id}`, text: g.name })
            for (const m of g.models) modelOptions.push({ value: `${g.id}${SEP}${m.id}`, label: modelLabel(g, m) })
          }
          if (key !== '' && found === undefined) {
            modelOptions.push({ type: 'separator', id: 'sep-missing' })
            modelOptions.push({ value: key, label: `${value.provider}/${value.model} ${t('unavailable')}` })
          }
          const effortOptions = [{ value: '', label: t('modelDefault') }]
            .concat(efforts.map(ef => ({ value: ef.id, label: ef.name })))
          if (value.reasoningEffort !== '' && !efforts.some(ef => ef.id === value.reasoningEffort)) {
            effortOptions.push({ value: value.reasoningEffort, label: `${value.reasoningEffort} ${t('unavailable')}` })
          }
          const modeOptions = [
            { value: 'default', label: t('modeDefault') },
            { value: 'append', label: t('modeAppend') },
            { value: 'replace', label: t('modeReplace') },
          ]
          const ruleOptions = [
            { value: 'off', label: t('ruleOff') },
            { value: 'shadow', label: t('ruleShadow') },
            { value: 'enforce', label: t('ruleEnforce') },
          ]

          const busy = status.kind === 'saving' || configStatus !== 'ready'
          const auxConflict = hasNativeAux && hasOverride && saved.nativeAuxiliary.mode === 'exact'
            && (saved.nativeAuxiliary.provider !== value.provider || saved.nativeAuxiliary.model !== value.model)
          const overrideForm = h(React.Fragment, null,
            hasNativeAux ? h('div', { className: 'arm-hint' }, t('overrideHint')) : null,
            h('div', { className: 'arm-row' },
              h('span', null, t('model')),
              h(NativeSelect, { value: key, options: modelOptions, onChange: onModel, disabled: busy, ariaLabel: t('model') })),
            hasOverride ? h('div', { className: 'arm-row' },
              h('span', null, t('effort')),
              h(NativeSelect, { value: value.reasoningEffort, options: effortOptions, onChange: onEffort, disabled: busy || (efforts.length === 0 && value.reasoningEffort === ''), ariaLabel: t('effort') })) : null,
            catalogStatus === 'loading' ? h('div', { className: 'arm-note' }, t('loading')) : null,
            catalogNotice,
            hasOverride ? h('div', { className: 'arm-note warn' }, t('warning')) : null)
          return h('div', { className: 'arm' },
            h('header', { className: 'arm-header' },
              h('div', null,
                h('h2', { className: 'arm-title' }, t('title')),
                h('div', { className: 'arm-hint' }, t(hasNativeAux ? 'hintNative' : 'hint'))),
              h(Tooltip, { label: t('replaceHint'), side: 'top', portal: true, disabled: !replaceEmpty },
                h('span', { className: 'arm-tip-wrap' },
                  h(Button, { className: 'arm-save', variant: 'primary', size: 'sm', disabled: busy || !dirty || replaceEmpty, onClick: save },
                    status.kind === 'saving' ? t('saving') : status.kind === 'err' ? t('retrySave') : t('save'))))),
            configNotice,
            status.kind === 'ok' ? h('span', { className: 'arm-note ok', role: 'status' }, t('saved')) : null,
            status.kind === 'err' ? h('span', { className: 'arm-note err', role: 'alert' }, t('saveFailed') + status.message) : null,
            h('section', { className: 'arm-group' },
              h('h3', { className: 'arm-group-title' }, t('modelGroup')),
              h('div', { className: 'arm-card' },
                hasNativeAux
                  ? h(React.Fragment, null,
                    h('div', { className: 'arm-host-row' },
                      h('div', { className: 'arm-host-info' },
                        h('div', { className: 'arm-host-main' },
                          h('span', { className: 'arm-host-title' }, t(hasOverride ? 'overrideActive' : 'followingHost')),
                          h('span', { className: hasOverride ? 'arm-host-badge warn' : 'arm-host-badge' }, hasOverride ? overrideSummary : nativeAuxInfo.short)),
                        h('div', { className: 'arm-hint' }, t('hostTargetNote', { target: nativeAuxInfo.short }))),
                      hasOverride ? h(Button, { variant: 'outline', size: 'sm', disabled: busy, onClick: clearOverride }, t('clearOverride')) : null),
                    auxConflict
                      ? h('div', { className: 'arm-note warn' }, t('nativeAuxConflict', { target: `${saved.nativeAuxiliary.provider}/${saved.nativeAuxiliary.model}` }))
                      : null,
                    h('button', {
                      type: 'button',
                      className: 'arm-collapse-btn',
                      'aria-expanded': overrideOpen,
                      onClick: () => setOverrideOpen(prev => !prev),
                    },
                    h('span', { className: 'arm-collapse-label' }, t('overrideToggle')),
                    h(IconChevronDownOutlineRegular, {
                      size: 14,
                      className: overrideOpen ? 'arm-collapse-chev open' : 'arm-collapse-chev',
                      'aria-hidden': true,
                    })),
                    overrideOpen ? h('div', { className: 'arm-collapse-body' }, overrideForm) : null)
                  : overrideForm)),
            h('section', { className: 'arm-group' },
              h('h3', { className: 'arm-group-title' }, t('ruleTitle')),
              h('div', { className: 'arm-card' },
                h('div', { className: 'arm-hint' }, t('ruleHint')),
                h('div', { className: 'arm-row' },
                  h('span', null, t('ruleMode')),
                  h(NativeSelect, { value: value.ruleMode, options: ruleOptions, onChange: onRule, disabled: busy, ariaLabel: t('ruleTitle') })),
                h('div', { className: 'arm-hint' }, t(`ruleHint_${value.ruleMode}`)))),
            h('section', { className: 'arm-group' },
              h('h3', { className: 'arm-group-title' }, t('promptTitle')),
              h('div', { className: 'arm-card' },
                h('div', { className: 'arm-row' },
                  h('span', null, t('promptMode')),
                  h(NativeSelect, { value: value.promptMode, options: modeOptions, onChange: onMode, disabled: busy, ariaLabel: t('promptMode') })),
                value.promptMode === 'default' ? null : h('div', { className: value.promptMode === 'replace' ? 'arm-note warn' : 'arm-hint' },
                  t(value.promptMode === 'replace' ? 'replaceHint' : 'appendHint')),
                value.promptMode === 'default' ? null : h('textarea', {
                  value: value.prompt, onChange: onPrompt, disabled: busy, spellCheck: false,
                  'aria-label': t('promptTitle'),
                  'aria-invalid': replaceEmpty || undefined,
                  placeholder: value.promptMode === 'append' ? t('appendPlaceholder') : '',
                  rows: value.promptMode === 'replace' ? 18 : 8,
                }),
                value.promptMode === 'default' ? null : h('div', { className: 'arm-actions' },
                  h(Button, {
                    variant: 'outline',
                    size: 'sm',
                    disabled: busy,
                    'aria-pressed': showDiff,
                    onClick: () => setShowDiff(prev => !prev),
                  }, showDiff ? t('diffHide') : t('diffToggle')),
                  showDiff ? h(Button, {
                    variant: activeDiffBase === 'saved' ? 'primary' : 'outline',
                    size: 'sm',
                    disabled: busy,
                    onClick: () => setDiffBase('saved'),
                  }, t('diffSaved')) : null,
                  showDiff && saved?.defaultPrompt ? h(Button, {
                    variant: activeDiffBase === 'default' ? 'primary' : 'outline',
                    size: 'sm',
                    disabled: busy,
                    onClick: () => setDiffBase('default'),
                  }, t('diffDefault')) : null,
                  showDiff && promptTot ? h('span', { className: 'arm-diff-tot' },
                    h('span', { className: 'arm-diff-add' }, `+${promptAdded}`),
                    ' ',
                    h('span', { className: 'arm-diff-del' }, `-${promptRemoved}`)) : null,
                  value.promptMode === 'replace' ? h(Button, { variant: 'outline', size: 'sm', disabled: busy || !saved?.defaultPrompt, onClick: loadDefault }, t('loadDefault')) : null,
                  value.promptMode === 'replace' && !saved?.defaultPrompt ? h('span', { className: 'arm-note' }, t('defaultUnknown')) : null),
                value.promptMode !== 'default' && showDiff
                  ? (promptDiffs && DiffBlock
                    ? h(DiffBlock, { diffs: promptDiffs, labels: diffLabels, maxLines: 14, className: 'arm-diff' })
                    : h('div', { className: 'arm-note' }, t('diffNoChanges')))
                  : null)),
            confirmLoadDefault && saved?.defaultPrompt ? h(Modal, {
              open: true,
              tone: 'warning',
              onClose: () => setConfirmLoadDefault(false),
              title: t('loadDefaultConfirmTitle'),
              description: t('loadDefaultConfirmDesc'),
              closeLabel: t('cancel'),
              footer: h(React.Fragment, null,
                h(Button, { variant: 'outline', 'data-modal-autofocus': true, onClick: () => setConfirmLoadDefault(false) }, t('cancel')),
                h(Button, { variant: 'primary', onClick: applyLoadDefault }, t('loadDefaultConfirmAction'))),
            }, DiffBlock ? h(DiffBlock, {
              diffs: [{ path: t('promptTitle'), oldText: value.prompt, newText: saved.defaultPrompt }],
              labels: diffLabels,
              maxLines: 16,
              className: 'arm-diff',
            }) : null) : null)
        }

        function SettingsIcon({ size = 16 }) {
          return h(IconShieldOutlineRegular, { size })
        }

        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: NS,
          order: 110,
          label: () => t('title'),
          locale: NS,
        }, Settings))
        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: NS,
        }, SettingsIcon))
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.arm{--arm-line:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);--arm-r:var(--dsw-radius-sm,8px);display:flex;flex-direction:column;gap:12px;min-width:0;padding:4px 0;color:var(--dsw-alias-label-primary);font-size:13px;line-height:20px}
.arm-header{display:flex;align-items:center;justify-content:space-between;gap:12px}
.arm-header>div{min-width:0}
.arm-header .arm-hint{margin:4px 0 0}
.arm-save{flex-shrink:0;white-space:nowrap}
.arm-title{margin:0;font-size:18px;line-height:24px;font-weight:600}
.arm-group{min-width:0}
.arm-group-title{margin:4px 0 6px;font-size:13px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.arm-hint,.arm-note{color:var(--dsw-alias-label-secondary);line-height:20px;overflow-wrap:anywhere}
.arm-note.warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary)) 65%,var(--dsw-alias-label-primary))}
.arm-note.err{color:var(--dsw-alias-state-error-primary)}
.arm-note.ok{color:var(--dsw-alias-state-success-primary)}
.arm-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(140px,55%);gap:12px;align-items:center;min-width:0}
.arm-row>span{color:var(--dsw-alias-label-primary)}
.arm-select-menu{width:100%;min-width:0}
.arm-select-btn.arm-select-btn{width:100%;min-width:0;height:32px;padding:0 10px;justify-content:space-between;gap:8px;font-size:13px;font-weight:400;text-align:left}
.arm-select-label{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.arm-select-chev{flex:none;color:var(--dsw-alias-label-tertiary)}
.arm textarea:disabled{opacity:.6;cursor:default}
.arm textarea{min-height:160px;padding:8px 10px;border:var(--arm-line);border-radius:var(--arm-r);background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);font:12px/1.6 var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);resize:vertical}
.arm textarea:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.arm-card{display:flex;flex-direction:column;gap:12px;min-width:0;padding:14px 16px;border:.5px solid var(--dsw-alias-settings-card-stroke,var(--dsw-alias-border-l2));border-radius:var(--dsw-radius-xl,16px);background:var(--dsw-alias-settings-card-fill,var(--dsw-alias-card-fill))}
.arm-host-row{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;min-width:0;flex-wrap:wrap}
.arm-host-info{display:flex;flex-direction:column;gap:4px;min-width:0;flex:1 1 200px}
.arm-host-main{display:flex;align-items:center;gap:8px;min-width:0;flex-wrap:wrap}
.arm-host-title{font-weight:500;color:var(--dsw-alias-label-primary)}
.arm-host-badge{display:inline-flex;align-items:center;max-width:100%;padding:1px 8px;border-radius:var(--dsw-radius-xs,6px);background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.arm-host-badge.warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary)) 65%,var(--dsw-alias-label-primary))}
.arm-collapse-btn{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;padding:8px 0 2px;border:0;border-top:.5px solid var(--dsw-alias-border-l2);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:18px;text-align:left;cursor:pointer}
.arm-collapse-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px;border-radius:var(--dsw-radius-xs,6px)}
.arm-collapse-label{min-width:0;overflow-wrap:anywhere}
.arm-collapse-chev{flex:none;color:var(--dsw-alias-label-tertiary);transition:transform .15s ease}
.arm-collapse-chev.open{transform:rotate(180deg)}
.arm-collapse-body{display:flex;flex-direction:column;gap:12px;min-width:0}
.arm-row+.arm-row{border-top:.5px solid var(--dsw-alias-border-l2);padding-top:12px}
.arm-actions{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.arm-diff{min-width:0}
.arm-diff-tot{font-size:12px;font-variant-numeric:tabular-nums;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace)}
.arm-diff-add{color:var(--dsw-alias-state-success-primary)}
.arm-diff-del{color:var(--dsw-alias-state-error-primary)}
.arm-tip-wrap{display:inline-flex;flex-shrink:0}
.arm-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:color-mix(in srgb,var(--dsw-alias-state-error-primary) 86%,var(--dsw-alias-label-primary));--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color);color:var(--dsw-alias-label-on-color)}
@media (pointer:coarse){.arm textarea,.arm-select-btn.arm-select-btn{font-size:16px}.arm button{min-height:44px}button.arm-chip{min-height:32px}.arm-pop .arm-pop-btn.arm-pop-btn{min-height:36px;height:auto}.arm-pop .arm-log-head{min-height:36px}.arm-pop .arm-log-jump.arm-log-jump{width:36px;height:36px}}
@media (max-width:767px){.arm-header{flex-wrap:wrap}.arm-row{grid-template-columns:minmax(0,1fr);gap:6px}}

.arm-chip{display:inline-flex;align-items:center;gap:5px;max-width:220px;height:28px;padding:0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px;font-weight:500;white-space:nowrap;cursor:default;user-select:none}
button.arm-chip{background:transparent;font:inherit;font-size:13px;font-weight:500;cursor:pointer;transition:background-color .15s,color .15s}
button.arm-chip:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.arm-chip b{min-width:0;font-weight:500;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis}
.arm-chip-count{flex:none}
@media (max-width:768px){.arm-chip{max-width:120px}.arm-chip-prefix{display:none}}
@media (max-width:600px){.arm-chip{max-width:88px;padding:0 6px}}
@container (max-width:460px){.arm-chip{max-width:88px;padding:0 6px}.arm-chip-prefix{display:none}}
.arm-chip.warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary)) 65%,var(--dsw-alias-label-primary))}
.arm-chip.warn b{color:inherit}
.arm-chip-count{min-width:16px;padding:0 5px;border-radius:var(--dsw-radius-xl);corner-shape:round;background:var(--dsw-alias-interactive-bg-hover);font-size:11px;line-height:16px;text-align:center}
.arm-chip-count.err{background:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-label-on-color)}
.arm-pop{position:fixed;z-index:95;display:flex;flex-direction:column;border:0;border-radius:var(--dsw-radius-lg,16px);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);color:var(--dsw-alias-label-primary);font-size:12px;line-height:18px;overflow:hidden}
.arm-pop:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.arm-pop.is-fallback{background:var(--dsw-alias-bg-layer-2)}
@media (max-width:768px),(pointer:coarse){.arm-pop{--dsw-menu-surface-fill:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));--dsw-menu-backdrop-filter:none}.arm-pop.is-fallback{background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base))}}
.arm-pop-head{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;padding:8px 10px 8px 12px;border-bottom:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l1)}
.arm-pop-heading{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 auto}
.arm-pop-title{font-size:13px;font-weight:500;line-height:18px;min-width:0;overflow-wrap:anywhere}
.arm-pop-summary{font-size:11px;line-height:16px;min-width:0;overflow-wrap:anywhere}
.arm-pop-actions{display:flex;gap:4px;flex:none}
.arm-pop-btn.arm-pop-btn{height:24px;padding:0 10px;font-size:12px}
.arm-pop-empty{padding:16px 12px;color:var(--dsw-alias-label-secondary)}
.arm-pop-foot{padding:6px 12px max(6px,env(safe-area-inset-bottom));border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l1);color:var(--dsw-alias-label-tertiary,var(--dsw-alias-label-secondary));font-size:11px}
.arm-log{margin:0;padding:4px 0;list-style:none;overflow-y:auto;overscroll-behavior:contain;min-height:0;flex:1}
.arm-log-row{padding:0 4px}
.arm-log-line{display:flex;align-items:center;gap:2px}
.arm-log-more{display:flex;justify-content:center;padding:6px 0 4px}
.arm-log-detail .arm-log-args{max-height:96px}
.arm-log-line>.arm-log-head{flex:1;min-width:0}
.arm-log-jump.arm-log-jump{flex:none;width:24px;height:24px;padding:0;color:var(--dsw-alias-label-secondary)}
.arm-log-jump svg{flex:none}
.arm-log-reason.warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary)) 65%,var(--dsw-alias-label-primary))}
[data-arm-flash]{border-radius:var(--dsw-radius-sm,8px);animation:arm-flash 1600ms ease-out forwards}
@media (prefers-reduced-motion:reduce){[data-arm-flash]{animation:none;outline:2px solid var(--dsw-alias-state-business-primary)}button.arm-chip,.arm-collapse-chev{transition:none}}
@keyframes arm-flash{0%,40%{box-shadow:0 0 0 2px var(--dsw-alias-state-business-primary)}100%{box-shadow:0 0 0 2px transparent}}
.arm-log-head{display:grid;grid-template-columns:58px minmax(0,1fr) auto;gap:8px;align-items:center;width:100%;padding:5px 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.arm-log-time,.arm-log-dim{color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.arm-log-tool{min-width:0;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.arm-log-verdict{white-space:nowrap}
.arm-log-verdict.ok{color:var(--dsw-alias-state-success-primary)}
.arm-log-verdict.warn{color:color-mix(in srgb,var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary)) 65%,var(--dsw-alias-label-primary))}
.arm-log-verdict.err{color:var(--dsw-alias-state-error-primary)}
.arm-log-reason{min-width:0;padding:0 8px 4px 74px;color:var(--dsw-alias-label-secondary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.arm-log-reason.full{padding:0;white-space:pre-wrap;overflow-wrap:anywhere}
.arm-log-detail{display:flex;flex-direction:column;gap:4px;padding:2px 8px 8px 74px}
.arm-log-meta{color:var(--dsw-alias-label-secondary)}
.arm-log-args.arm-log-args,.arm-log-args.arm-log-args:not(:last-child){margin:0;max-height:160px;overflow:auto;overscroll-behavior:contain;font-size:11px}
.arm-log-args pre{margin:0;white-space:pre-wrap;overflow-wrap:anywhere}
@media (hover:hover){button.arm-chip:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.arm-log-head:hover{background:var(--dsw-alias-interactive-bg-hover)}.arm-collapse-btn:hover{color:var(--dsw-alias-label-primary)}}
@media (max-width:600px){.arm-pop-head{flex-wrap:wrap}.arm-log-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px}.arm-log-tool{flex:1 1 auto;min-width:0}.arm-log-verdict{flex:none}.arm-log-reason{padding:0 8px 4px;white-space:normal;overflow-wrap:anywhere}.arm-log-detail{padding:2px 8px 8px}}
` },
    },
  }),
})
