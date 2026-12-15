window.__ModuleLoader__.load({
  id: 'dsh-github-panel',
  chunk: 'client.auth.js',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const {
      Button, Modal, StateDot, Tag, Toast,
      IconRefreshOutlineRegular, IconShieldOutlineRegular, IconWarningOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')

    const COPY = {
      en: {
        waiting: 'Waiting for 1Password approval · {caller} · {sec}s',
        waitingQueue: 'Waiting for 1Password approval · {caller} · +{n} queued · {sec}s',
        details: 'Details',
        succeeded: 'GitHub approved · {caller}',
        cancelled: '1Password approval cancelled, background calls paused for {sec}s ({caller})',
        cancelledNoSec: '1Password approval cancelled ({caller})',
        blocked: 'Background GitHub calls paused ({sec}s left, {n} skipped)',
        failed: 'GitHub command did not complete ({caller})',
        retry: 'Retry now',
        clearCooldown: 'Resume now',
        cleared: 'Background GitHub calls resumed',
        clearFailed: 'Could not resume cooldown',
        modalTitle: 'GitHub Authorization Status',
        close: 'Close',
        currentTitle: 'Active request',
        queueTitle: 'Queued ({n})',
        queueMore: '+{n} more queued',
        cooldownTitle: 'Cooldown active',
        cooldownDesc: 'Background calls are paused for {sec}s after a cancelled 1Password prompt.',
        cooldownBlockedNote: '{n} background calls skipped during cooldown',
        recentTitle: 'Recent calls',
        emptyRecent: 'No recent non-interactive GitHub CLI calls.',
        manual: 'Manual',
        auto: 'Auto',
        statusOk: 'Approved',
        statusCancelled: 'Cancelled',
        statusBlocked: 'Paused',
        statusAborted: 'Aborted',
        statusFailed: 'Failed',
        justNow: 'just now',
        minsAgo: '{n}m ago',
        secsAgo: '{n}s ago',
        hoursAgo: '{n}h ago',
        daysAgo: '{n}d ago',
      },
      zh: {
        waiting: '正在等待 1Password 授权 · 来源：{caller} · {sec}s',
        waitingQueue: '正在等待 1Password 授权 · 来源：{caller} · 另有 {n} 项排队 · {sec}s',
        details: '详情',
        succeeded: 'GitHub 授权已完成 · 来源：{caller}',
        cancelled: '1Password 授权已取消，后台请求暂停 {sec} 秒（来源：{caller}）',
        cancelledNoSec: '1Password 授权已取消（来源：{caller}）',
        blocked: '后台 GitHub 请求已暂停（剩余 {sec} 秒，已拦截 {n} 次）',
        failed: 'GitHub 请求未完成（来源：{caller}）',
        retry: '立即重试',
        clearCooldown: '解除冷却',
        cleared: '已解除冷却，可重新发起 GitHub 请求',
        clearFailed: '解除冷却失败',
        modalTitle: 'GitHub 授权状态与调用记录',
        close: '关闭',
        currentTitle: '正在等待授权',
        queueTitle: '排队中（{n}）',
        queueMore: '另有 {n} 项排队',
        cooldownTitle: '后台调用冷却中',
        cooldownDesc: '刚才取消了 1Password 授权，后台自动调用将暂停 {sec} 秒。',
        cooldownBlockedNote: '冷却期间已拦截 {n} 次后台调用',
        recentTitle: '最近调用记录',
        emptyRecent: '暂无最近的非交互 GitHub CLI 调用记录。',
        manual: '手动',
        auto: '自动',
        statusOk: '已完成',
        statusCancelled: '已取消',
        statusBlocked: '冷却拦截',
        statusAborted: '已中断',
        statusFailed: '失败',
        justNow: '刚刚',
        minsAgo: '{n} 分钟前',
        secsAgo: '{n} 秒前',
        hoursAgo: '{n} 小时前',
        daysAgo: '{n} 天前',
      },
    }

    const CALLER_LABELS = {
      'dsh-github-panel': { zh: 'GitHub 面板', en: 'GitHub panel' },
      'dsh-github-panel (手动刷新)': { zh: 'GitHub 面板 · 手动刷新', en: 'GitHub panel · manual refresh' },
      'dsh-github-panel (手动重试)': { zh: 'GitHub 面板 · 手动重试', en: 'GitHub panel · manual retry' },
      'dsh-github-panel (关联条目)': { zh: 'GitHub 面板 · 关联条目', en: 'GitHub panel · linked item' },
      'dsh-github-panel (CI检查)': { zh: 'GitHub 面板 · CI 检查', en: 'GitHub panel · CI checks' },
      'dsh-github-panel (按需读取)': { zh: 'GitHub 面板 · 按需读取', en: 'GitHub panel · on-demand read' },
      'dsh-github-panel (github_fetch)': { zh: 'GitHub 面板 · 工具拉取', en: 'GitHub panel · tool fetch' },
      DSH: { zh: 'DSH 后台调用', en: 'DSH background call' },
    }

    function fmt(template, vars) {
      return String(template).replace(/\{(\w+)\}/g, (_, k) => (vars?.[k] === undefined ? '' : String(vars[k])))
    }

    function pickLang(locale) {
      return typeof locale === 'string' && locale.toLowerCase().startsWith('zh') ? 'zh' : 'en'
    }

    function formatCaller(raw, lang) {
      const clean = typeof raw === 'string' ? raw.trim() : ''
      if (!clean) return lang === 'zh' ? '未知来源' : 'Unknown caller'
      const mapped = CALLER_LABELS[clean]
      if (mapped) return mapped[lang]
      return clean
    }

    function formatRelTime(ts, now, dict) {
      if (typeof ts !== 'number' || ts <= 0) return ''
      const diffSec = Math.max(0, Math.floor((now - ts) / 1000))
      if (diffSec < 5) return dict.justNow
      if (diffSec < 60) return fmt(dict.secsAgo, { n: diffSec })
      const diffMin = Math.floor(diffSec / 60)
      if (diffMin < 60) return fmt(dict.minsAgo, { n: diffMin })
      const diffHr = Math.floor(diffMin / 60)
      if (diffHr < 24) return fmt(dict.hoursAgo, { n: diffHr })
      return fmt(dict.daysAgo, { n: Math.floor(diffHr / 24) })
    }

    function formatDuration(ms) {
      if (typeof ms !== 'number' || ms <= 0) return '0ms'
      if (ms < 1000) return `${ms}ms`
      return `${(ms / 1000).toFixed(1)}s`
    }

    function statusMeta(status, dict) {
      if (status === 'succeeded') return { dot: 'done', label: dict.statusOk, tone: 'success' }
      if (status === 'auth_failed') return { dot: 'warning', label: dict.statusCancelled, tone: 'warning' }
      if (status === 'cooldown_blocked') return { dot: 'idle', label: dict.statusBlocked, tone: 'warning' }
      if (status === 'aborted') return { dot: 'idle', label: dict.statusAborted, tone: 'neutral' }
      return { dot: 'error', label: dict.statusFailed, tone: 'danger' }
    }

    function isPanelCaller(raw) {
      return typeof raw === 'string' && raw.startsWith('dsh-github-panel')
    }

    function GhAuthOverlay({ snapshot, locale, onRetryOverview, onClearCooldown }) {
      const lang = pickLang(locale)
      const dict = COPY[lang]
      const [modalOpen, setModalOpen] = React.useState(false)
      const [toast, setToast] = React.useState(null)
      const [busy, setBusy] = React.useState(false)
      const [now, setNow] = React.useState(() => Date.now())

      const seqRef = React.useRef(0)
      const initializedRef = React.useRef(false)
      const lastOutcomeIdRef = React.useRef('')
      const lastBlockedWindowRef = React.useRef(0)

      const isAuthorizing = snapshot?.phase === 'authorizing' && Boolean(snapshot.active)
      const cooldownUntil = snapshot?.cooldown?.active ? snapshot.cooldown.untilMs : 0
      const needTicker = isAuthorizing || modalOpen || cooldownUntil > now

      React.useEffect(() => {
        if (!needTicker) return undefined
        setNow(Date.now())
        const id = setInterval(() => {
          if (typeof document !== 'undefined' && document.hidden) return
          setNow(Date.now())
        }, 1000)
        return () => clearInterval(id)
      }, [needTicker])

      const showToast = React.useCallback(next => {
        seqRef.current += 1
        setToast({ ...next, seq: seqRef.current })
      }, [])

      const clearToast = React.useCallback(() => {
        setToast(null)
      }, [])

      const runRetry = React.useCallback(async sessionId => {
        if (busy) return
        setBusy(true)
        try {
          const ok = typeof onRetryOverview === 'function'
            ? await onRetryOverview(sessionId)
            : false
          if (ok) {
            clearToast()
          } else {
            showToast({ kind: 'warn', holdMs: 3200, text: dict.clearFailed })
          }
        } finally {
          setBusy(false)
        }
      }, [busy, clearToast, dict.clearFailed, onRetryOverview, showToast])

      const runClearCooldown = React.useCallback(async () => {
        if (busy) return
        setBusy(true)
        try {
          const ok = typeof onClearCooldown === 'function'
            ? await onClearCooldown()
            : false
          showToast(ok
            ? { kind: 'success', holdMs: 2200, text: dict.cleared }
            : { kind: 'warn', holdMs: 3200, text: dict.clearFailed })
        } finally {
          setBusy(false)
        }
      }, [busy, dict.clearFailed, dict.cleared, onClearCooldown, showToast])

      React.useEffect(() => {
        if (!snapshot) return
        const outcome = snapshot.lastOutcome
        const outcomeId = outcome?.requestId || ''

        if (!initializedRef.current) {
          initializedRef.current = true
          const fresh = outcome && typeof outcome.finishedAt === 'number' && (Date.now() - outcome.finishedAt) <= 5000
          if (!fresh) {
            lastOutcomeIdRef.current = outcomeId
            return
          }
        }

        if (isAuthorizing) {
          setToast(null)
          return
        }

        if (!outcome || !outcomeId || outcomeId === lastOutcomeIdRef.current) return
        lastOutcomeIdRef.current = outcomeId

        const caller = formatCaller(outcome.caller, lang)
        const detailsAction = {
          prefix: '·',
          label: dict.details,
          onClick: () => {
            clearToast()
            setModalOpen(true)
          },
        }

        if (outcome.status === 'succeeded') {
          if (!outcome.wasVisible) return
          showToast({
            kind: 'success',
            holdMs: 2200,
            text: fmt(dict.succeeded, { caller }),
          })
          return
        }

        if (outcome.status === 'auth_failed' || outcome.status === 'aborted') {
          const sec = outcome.cooldownSec || snapshot.cooldown?.remainingSec || 0
          const text = sec > 0
            ? fmt(dict.cancelled, { sec, caller })
            : fmt(dict.cancelledNoSec, { caller })
          const primaryAction = isPanelCaller(outcome.caller)
            ? {
              prefix: '·',
              label: dict.retry,
              onClick: () => { void runRetry(outcome.sessionId) },
            }
            : {
              prefix: '·',
              label: dict.clearCooldown,
              onClick: () => { void runClearCooldown() },
            }
          showToast({
            kind: 'warn',
            holdMs: 6000,
            text,
            actions: [primaryAction, detailsAction],
          })
          return
        }

        if (outcome.status === 'cooldown_blocked') {
          const win = snapshot.cooldown?.untilMs || 0
          if (win > 0 && win === lastBlockedWindowRef.current) return
          lastBlockedWindowRef.current = win
          const sec = snapshot.cooldown?.remainingSec || outcome.cooldownSec || 1
          const count = Math.max(1, snapshot.cooldown?.blockedCount || 1)
          showToast({
            kind: 'warn',
            holdMs: 4500,
            text: fmt(dict.blocked, { sec, n: count }),
            actions: [
              {
                prefix: '·',
                label: dict.clearCooldown,
                onClick: () => { void runClearCooldown() },
              },
              detailsAction,
            ],
          })
          return
        }

        if (outcome.status === 'failed' && outcome.wasVisible) {
          showToast({
            kind: 'warn',
            holdMs: 3000,
            text: fmt(dict.failed, { caller }),
            actions: [detailsAction],
          })
        }
      }, [snapshot, isAuthorizing, lang, dict, clearToast, showToast, runRetry, runClearCooldown])

      const active = snapshot?.active || null
      const queue = Array.isArray(snapshot?.queue) ? snapshot.queue : []
      const recent = Array.isArray(snapshot?.recent) ? snapshot.recent : []
      const cooldown = snapshot?.cooldown || null
      const cooldownLeft = cooldown?.active && cooldown.untilMs > now
        ? Math.max(1, Math.ceil((cooldown.untilMs - now) / 1000))
        : 0

      let pillNode = null
      if (isAuthorizing && active) {
        const elapsedSec = active.startedAt > 0 ? Math.max(0, Math.floor((now - active.startedAt) / 1000)) : 0
        const caller = formatCaller(active.caller, lang)
        const text = queue.length > 0
          ? fmt(dict.waitingQueue, { caller, n: queue.length, sec: elapsedSec })
          : fmt(dict.waiting, { caller, sec: elapsedSec })
        pillNode = h('div', { className: 'ghp-auth-wrap', role: 'status', 'aria-live': 'polite' },
          h('div', { className: 'ghp-auth-pill' },
            h('span', { className: 'ghp-auth-lead', 'aria-hidden': 'true' },
              h(StateDot, { state: 'ongoing', size: 14 }),
              h(IconShieldOutlineRegular, { size: 14 })),
            h('span', { className: 'ghp-auth-text', title: `${text} (${active.cmdSummary})` }, text),
            h('button', {
              type: 'button',
              className: 'ghp-auth-link',
              onClick: () => setModalOpen(true),
            }, dict.details)))
      }

      let toastNode = null
      if (!isAuthorizing && toast && Toast) {
        toastNode = h(Toast, {
          key: toast.seq,
          text: toast.text,
          tone: toast.kind === 'success' ? 'success' : undefined,
          icon: toast.kind === 'success' ? undefined : h(IconWarningOutlineRegular),
          holdMs: toast.holdMs,
          actions: toast.actions,
          onDone: clearToast,
        })
      }

      let modalNode = null
      if (modalOpen && Modal) {
        const activeSec = active?.startedAt > 0 ? Math.max(0, Math.floor((now - active.startedAt) / 1000)) : 0
        const visibleQueue = queue.slice(0, 5)
        const hiddenQueue = Math.max(0, queue.length - visibleQueue.length)
        const recentSlice = recent.slice(0, 15)

        modalNode = h(Modal, {
          open: true,
          onClose: () => setModalOpen(false),
          title: dict.modalTitle,
          closeLabel: dict.close,
          className: 'ghp-auth-modal',
          contentClassName: 'ghp-auth-mc',
        },
        h('div', { className: 'ghp-auth-body' },
          active && h('section', { className: 'ghp-auth-card ghp-auth-card-active' },
            h('div', { className: 'ghp-auth-card-head' },
              h('span', { className: 'ghp-auth-card-title' },
                h(StateDot, { state: 'ongoing', size: 12 }),
                dict.currentTitle),
              h(Tag, { tone: 'quiet' }, `${activeSec}s`)),
            h('div', { className: 'ghp-auth-row-main' }, formatCaller(active.caller, lang)),
            h('div', { className: 'ghp-auth-meta' },
              h('code', { className: 'ghp-auth-cmd' }, active.cmdSummary),
              h(Tag, { tone: 'quiet' }, active.manual ? dict.manual : dict.auto),
              active.repo && h(Tag, { tone: 'quiet' }, active.repo))),

          cooldownLeft > 0 && h('section', { className: 'ghp-auth-card ghp-auth-card-warn' },
            h('div', { className: 'ghp-auth-card-head' },
              h('span', { className: 'ghp-auth-card-title' },
                h(IconWarningOutlineRegular, { size: 14 }),
                dict.cooldownTitle),
              h(Button, {
                size: 'sm',
                variant: 'outline',
                disabled: busy,
                icon: h(IconRefreshOutlineRegular, { size: 13 }),
                onClick: () => {
                  if (isPanelCaller(cooldown?.caller)) void runRetry(snapshot?.lastOutcome?.sessionId || '')
                  else void runClearCooldown()
                },
              }, isPanelCaller(cooldown?.caller) ? dict.retry : dict.clearCooldown)),
            h('div', { className: 'ghp-auth-desc' }, fmt(dict.cooldownDesc, { sec: cooldownLeft })),
            cooldown?.blockedCount > 0 && h('div', { className: 'ghp-auth-sub' },
              fmt(dict.cooldownBlockedNote, { n: cooldown.blockedCount }))),

          visibleQueue.length > 0 && h('section', { className: 'ghp-auth-sec' },
            h('div', { className: 'ghp-auth-sec-title' }, fmt(dict.queueTitle, { n: queue.length })),
            h('ul', { className: 'ghp-auth-list' },
              ...visibleQueue.map(item => h('li', { key: item.requestId, className: 'ghp-auth-item' },
                h('div', { className: 'ghp-auth-item-top' },
                  h('span', { className: 'ghp-auth-item-caller' }, formatCaller(item.caller, lang)),
                  h(Tag, { tone: 'quiet' }, item.manual ? dict.manual : dict.auto)),
                h('div', { className: 'ghp-auth-item-sub' },
                  h('code', { className: 'ghp-auth-cmd' }, item.cmdSummary)))),
              hiddenQueue > 0 && h('li', { key: 'more', className: 'ghp-auth-more' },
                fmt(dict.queueMore, { n: hiddenQueue })))),

          h('section', { className: 'ghp-auth-sec' },
            h('div', { className: 'ghp-auth-sec-title' }, dict.recentTitle),
            recentSlice.length === 0
              ? h('div', { className: 'ghp-auth-empty' }, dict.emptyRecent)
              : h('ul', { className: 'ghp-auth-list' },
                ...recentSlice.map(item => {
                  const st = statusMeta(item.status, dict)
                  return h('li', { key: item.id, className: 'ghp-auth-item' },
                    h('div', { className: 'ghp-auth-item-top' },
                      h('span', { className: 'ghp-auth-item-caller' },
                        h(StateDot, { state: st.dot }),
                        formatCaller(item.caller, lang)),
                      h('span', { className: 'ghp-auth-item-right' },
                        h(Tag, { tone: st.tone }, st.label),
                        h('span', { className: 'ghp-auth-time' }, formatRelTime(item.ts, now, dict)))),
                    h('div', { className: 'ghp-auth-item-sub' },
                      h('code', { className: 'ghp-auth-cmd' }, item.cmdSummary),
                      h('span', { className: 'ghp-auth-dur' }, formatDuration(item.durationMs)),
                      item.repo && h('span', { className: 'ghp-auth-repo' }, item.repo)))
                })))))
      }

      if (!pillNode && !toastNode && !modalNode) return null
      return h(React.Fragment, null, pillNode, toastNode, modalNode)
    }

    return { GhAuthOverlay }
  },
  meta: () => ({
    stylesheets: {
      'client.auth.css': {
        text: () => `.ghp-auth-wrap{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:1100;pointer-events:none;max-width:min(640px,calc(100vw - 24px))}.ghp-auth-pill{pointer-events:auto;display:inline-flex;align-items:center;gap:8px;max-width:100%;padding:8px 14px;border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-toast-bg);color:var(--dsw-alias-toast-label);box-shadow:var(--dsw-shadow-lv3);font-size:13px;line-height:20px;font-variant-numeric:tabular-nums}.ghp-auth-lead{display:inline-flex;align-items:center;gap:6px;flex:none;color:var(--dsw-alias-state-warn-label)}.ghp-auth-text{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ghp-auth-link{flex:none;padding:0;border:0;background:0 0;color:var(--dsw-alias-toast-action);font:inherit;cursor:pointer}@media (hover:hover){.ghp-auth-link:hover{text-decoration:underline;text-underline-offset:2px}}.ghp-auth-link:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-toast-action));outline-offset:2px;border-radius:var(--dsw-radius-xs)}.ghp-auth-modal{width:min(540px,100%)}.ghp-auth-mc{padding-top:4px}.ghp-auth-body{display:flex;flex-direction:column;gap:12px;max-height:min(70vh,520px);overflow:auto}.ghp-auth-card{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:var(--dsw-radius-md);border:.5px solid var(--dsw-alias-border-l1)}.ghp-auth-card-active{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,transparent)}.ghp-auth-card-warn{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent)}.ghp-auth-card-head{display:flex;align-items:center;justify-content:space-between;gap:8px}.ghp-auth-card-title{display:inline-flex;align-items:center;gap:6px;color:var(--dsw-alias-label-primary);font-size:13px;font-weight:500}.ghp-auth-row-main{color:var(--dsw-alias-label-primary);font-size:13px;font-weight:500}.ghp-auth-meta{display:flex;align-items:center;flex-wrap:wrap;gap:6px}.ghp-auth-desc,.ghp-auth-sub,.ghp-auth-empty,.ghp-auth-more{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}.ghp-auth-sec{display:flex;flex-direction:column;gap:6px}.ghp-auth-sec-title{color:var(--dsw-alias-label-tertiary);font-size:12px;font-weight:500}.ghp-auth-list{display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none}.ghp-auth-item{display:flex;flex-direction:column;gap:4px;padding:8px 10px;border-radius:var(--dsw-radius-sm);border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2,transparent)}.ghp-auth-item-top{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}.ghp-auth-item-caller{display:inline-flex;align-items:center;gap:6px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary);font-size:12.5px;font-weight:500}.ghp-auth-item-right{display:inline-flex;align-items:center;gap:6px;flex:none}.ghp-auth-item-sub{display:flex;align-items:center;flex-wrap:wrap;gap:6px;color:var(--dsw-alias-label-tertiary);font-size:11.5px;font-variant-numeric:tabular-nums}.ghp-auth-cmd{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;color:var(--dsw-alias-label-secondary);word-break:break-all}.ghp-auth-time,.ghp-auth-dur,.ghp-auth-repo{color:var(--dsw-alias-label-tertiary);font-size:11.5px;font-variant-numeric:tabular-nums}`,
      },
    },
  }),
})
