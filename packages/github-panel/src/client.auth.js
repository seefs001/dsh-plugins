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
        running: 'Running',
        checkSource: 'If 1Password prompts, check the source',
        remaining: 'DSH timeout in {n}s',
        overdue: 'DSH time limit reached',
        moreResults: '+{n} more',
        moreRunning: 'Details (+{n} more)',
        loading: 'Loading activity…',
        loadFailed: 'Could not load activity. Reopen to retry.',
        queueTag: '+{n} queued',
        details: 'Details',
        sessionLabel: 'Session: {name}',
        callerLabel: 'Source: {caller}',
        blocked: 'Background GitHub calls paused ({sec}s left, {n} skipped)',
        retry: 'Retry now',
        clearCooldown: 'Resume now',
        cleared: 'Background GitHub calls resumed',
        clearFailed: 'Could not resume background GitHub calls',
        modalTitle: 'GitHub, Git & SSH activity',
        close: 'Close',
        currentTitle: 'Running ({n})',
        queueTitle: 'Queued ({n})',
        cooldownTitle: 'Background calls paused',
        cooldownDesc: 'Background GitHub calls will resume in {sec}s.',
        cooldownSourceNote: 'Triggered by: {target}',
        cooldownBlockedNote: '{n} background calls skipped during cooldown',
        recentTitle: 'Recent calls',
        emptyRecent: 'No recent calls.',
        manual: 'Manual',
        auto: 'Auto',
        statusOk: 'Completed',
        statusAuthFailed: 'Authentication failed',
        statusTimeout: 'Timed out',
        exitCode: 'Exit code {n}',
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
        running: '运行中',
        checkSource: '如有 1Password 弹窗，请核对来源',
        remaining: 'DSH 超时还剩 {n} 秒',
        overdue: '已达 DSH 时限',
        moreResults: '另有 {n} 项',
        moreRunning: '详情（另有 {n} 项）',
        loading: '正在加载调用记录…',
        loadFailed: '调用记录加载失败，请重新打开。',
        queueTag: '+{n} 排队',
        details: '详情',
        sessionLabel: '会话：{name}',
        callerLabel: '来源：{caller}',
        blocked: '后台 GitHub 请求已暂停（剩余 {sec} 秒，已拦截 {n} 次）',
        retry: '立即重试',
        clearCooldown: '解除冷却',
        cleared: '已解除冷却，可重新发起 GitHub 请求',
        clearFailed: '解除冷却失败',
        modalTitle: 'GitHub、Git 与 SSH 调用记录',
        close: '关闭',
        currentTitle: '运行中（{n}）',
        queueTitle: '排队中（{n}）',
        cooldownTitle: '后台调用冷却中',
        cooldownDesc: '后台 GitHub 调用将在 {sec} 秒后恢复。',
        cooldownSourceNote: '触发来源：{target}',
        cooldownBlockedNote: '冷却期间已拦截 {n} 次后台调用',
        recentTitle: '最近调用记录',
        emptyRecent: '暂无最近调用记录。',
        manual: '手动',
        auto: '自动',
        statusOk: '已完成',
        statusAuthFailed: '认证失败',
        statusTimeout: '已超时',
        exitCode: '退出码 {n}',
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

    const ACTION_LABELS = {
      ssh: { zh: 'SSH', en: 'SSH' },
      'git-push-force': { zh: '强推', en: 'Force push' },
      'git-push': { zh: '推送', en: 'Push' },
      'git-commit-push': { zh: '提交并推送', en: 'Commit & push' },
      'git-commit': { zh: '提交', en: 'Commit' },
      'git-tag': { zh: '打标签', en: 'Tag' },
      'git-pull': { zh: '拉取', en: 'Pull' },
      'git-fetch': { zh: '获取远端', en: 'Fetch' },
      'git-clone': { zh: '克隆', en: 'Clone' },
      'git-remote': { zh: '远端查询', en: 'Remote' },
      'git-other': { zh: 'Git', en: 'Git' },
      'git-credential': { zh: 'Git 凭据', en: 'Git cred' },
      'gh-pr-merge': { zh: '合并 PR', en: 'Merge PR' },
      'gh-pr-create': { zh: '创建 PR', en: 'Create PR' },
      'gh-pr-write': { zh: '修改 PR', en: 'Update PR' },
      'gh-pr-read': { zh: '查看 PR', en: 'View PR' },
      'gh-issue-write': { zh: '修改 Issue', en: 'Update issue' },
      'gh-issue-read': { zh: '查看 Issue', en: 'View issue' },
      'gh-release-write': { zh: '发布版本', en: 'Release' },
      'gh-release-read': { zh: '查看版本', en: 'View release' },
      'gh-repo-write': { zh: '修改仓库', en: 'Modify repo' },
      'gh-repo-read': { zh: '查看仓库', en: 'View repo' },
      'gh-workflow-write': { zh: '操作 CI', en: 'CI action' },
      'gh-workflow-read': { zh: '查看 CI', en: 'View CI' },
      'gh-api-write': { zh: '写入 API', en: 'API write' },
      'gh-api-read': { zh: '查询 API', en: 'API read' },
      'gh-search': { zh: '搜索', en: 'Search' },
      'gh-auth': { zh: '认证', en: 'Auth' },
      'gh-write': { zh: '写操作', en: 'Write' },
      'gh-other': { zh: 'gh 命令', en: 'gh command' },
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

    function statusMeta(item, dict) {
      const { status } = item
      if (status === 'succeeded') return { dot: 'done', label: dict.statusOk, tone: 'success' }
      if (status === 'timed_out') return { dot: 'warning', label: dict.statusTimeout, tone: 'warning' }
      if (status === 'auth_failed' && item.action?.kind !== 'ssh') return { dot: 'warning', label: dict.statusAuthFailed, tone: 'warning' }
      if (status === 'cooldown_blocked') return { dot: 'idle', label: dict.statusBlocked, tone: 'warning' }
      if (status === 'aborted') return { dot: 'idle', label: dict.statusAborted, tone: 'neutral' }
      return { dot: 'error', label: dict.statusFailed, tone: 'danger' }
    }

    function isPanelCaller(raw) {
      return typeof raw === 'string' && raw.startsWith('dsh-github-panel')
    }

    function getAction(item) {
      if (item?.action && typeof item.action === 'object') {
        return {
          kind: typeof item.action.kind === 'string' ? item.action.kind : 'gh-other',
          risk: typeof item.action.risk === 'string' ? item.action.risk : 'read',
          displayCmd: typeof item.action.displayCmd === 'string' && item.action.displayCmd
            ? item.action.displayCmd
            : (item.parentCmd || item.cmdSummary || 'gh'),
        }
      }
      return {
        kind: 'gh-other',
        risk: 'read',
        displayCmd: item?.parentCmd || item?.cmdSummary || 'gh',
      }
    }

    function actionLabel(kind, lang) {
      const entry = ACTION_LABELS[kind]
      return entry ? entry[lang] : ACTION_LABELS['gh-other'][lang]
    }

    function actionTagTone(action) {
      if (action.kind === 'git-push-force') return 'danger'
      if (action.risk === 'write') return 'warning'
      return 'quiet'
    }

    function resolveItemSession(item, resolveSessionTitle) {
      const explicit = typeof item?.sessionTitle === 'string' ? item.sessionTitle.trim() : ''
      if (explicit) return explicit
      const sid = typeof item?.sessionId === 'string' ? item.sessionId.trim() : ''
      if (sid && typeof resolveSessionTitle === 'function') {
        const looked = resolveSessionTitle(sid)
        if (typeof looked === 'string' && looked.trim()) return looked.trim()
      }
      return sid.replace(/^session-/, '').slice(0, 8)
    }

    function formatSource(item, lang, dict, resolveSessionTitle) {
      const session = resolveItemSession(item, resolveSessionTitle)
      return [
        fmt(dict.callerLabel, { caller: formatCaller(item.caller, lang) }),
        session && fmt(dict.sessionLabel, { name: session }),
        item.repo,
      ].filter(Boolean).join(' · ')
    }

    function formatItemTarget(item, lang, dict, resolveSessionTitle) {
      const act = getAction(item)
      const cmd = act.risk === 'write' ? actionLabel(act.kind, lang) + ' ' + act.displayCmd : act.displayCmd
      return cmd + ' · ' + formatSource(item, lang, dict, resolveSessionTitle)
    }

    function timeLabel(item, now, dict) {
      const start = item.startedAt || item.enqueuedAt
      const elapsed = start > 0 ? Math.max(0, Math.floor((now - start) / 1000)) + 's' : ''
      if (!item.deadlineAt) return elapsed
      const n = Math.ceil((item.deadlineAt - now) / 1000)
      return [elapsed, n > 0 ? fmt(dict.remaining, { n }) : dict.overdue].filter(Boolean).join(' · ')
    }

    function cmdTooltip(item, act) {
      if (item?.cmdSummary && act.displayCmd && item.cmdSummary !== act.displayCmd) {
        return `${act.displayCmd} (${item.cmdSummary})`
      }
      return act.displayCmd
    }

    function ActivityToast({ toast, onDone }) {
      const [holdMs] = React.useState(() => Math.max(0, toast.expiresAt - Date.now()))
      return h(Toast, {
        text: toast.text,
        tone: toast.kind === 'success' ? 'success' : undefined,
        icon: toast.kind === 'success' ? undefined : h(IconWarningOutlineRegular),
        holdMs,
        actions: toast.actions,
        onDone,
      })
    }

    function GhAuthOverlay({ snapshot, modalOpen, setModalOpen, locale, resolveSessionTitle, onRetryOverview, onClearCooldown }) {
      const lang = pickLang(locale)
      const dict = COPY[lang]
      const [toast, setToast] = React.useState(null)
      const [busy, setBusy] = React.useState(false)
      const [now, setNow] = React.useState(() => Date.now())

      const seqRef = React.useRef(0)
      const seenRef = React.useRef(null)
      const lastBlockedWindowRef = React.useRef(0)
      const running = snapshot?.running ?? (snapshot?.active ? [snapshot.active] : [])
      const urgent = item => item.deadlineAt > 0 && item.deadlineAt - now <= 10000
      const promoted = running.filter(item => item.promoted).toSorted((a, b) => {
        if (urgent(a) && urgent(b)) return a.deadlineAt - b.deadlineAt
        if (urgent(a) !== urgent(b)) return urgent(a) ? -1 : 1
        return b.startedAt - a.startedAt
      })
      const queue = snapshot?.queue || []
      const cooldown = snapshot?.cooldown
      const cooldownLeft = cooldown?.active ? Math.max(0, Math.ceil((cooldown.untilMs - now) / 1000)) : 0
      const needTicker = Boolean(snapshot && (promoted.length > 0 || cooldownLeft > 0))
      const busyRef = React.useRef(false)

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
        setToast({ ...next, seq: seqRef.current, expiresAt: Date.now() + next.holdMs })
      }, [])

      const clearToast = React.useCallback(() => {
        setToast(null)
      }, [])

      const runRetry = React.useCallback(async sessionId => {
        if (busyRef.current) return
        busyRef.current = true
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
          busyRef.current = false
          setBusy(false)
        }
      }, [clearToast, dict.clearFailed, onRetryOverview, showToast])

      const runClearCooldown = React.useCallback(async () => {
        if (busyRef.current) return
        busyRef.current = true
        setBusy(true)
        try {
          const ok = typeof onClearCooldown === 'function'
            ? await onClearCooldown()
            : false
          showToast(ok
            ? { kind: 'success', holdMs: 2200, text: dict.cleared }
            : { kind: 'warn', holdMs: 3200, text: dict.clearFailed })
        } finally {
          busyRef.current = false
          setBusy(false)
        }
      }, [dict.clearFailed, dict.cleared, onClearCooldown, showToast])

      React.useEffect(() => {
        if (!snapshot) {
          clearToast()
          return
        }
        const seen = seenRef.current
        if (seen && typeof document !== 'undefined' && document.hasFocus?.() === false) return
        const recent = snapshot.recent || []
        const last = snapshot.lastOutcome
        const results = last?.requestId && !recent.some(item => item.id === last.requestId)
          ? [...recent, { ...last, id: last.requestId, ts: last.finishedAt }].toSorted((a, b) => b.ts - a.ts)
          : recent
        const ids = new Set(results.map(item => item.id))
        seenRef.current = {
          since: seen?.since ?? snapshot.now,
          ids: new Set([...ids, ...(seen?.ids || [])].slice(0, 48)),
        }
        if (!seen || modalOpen) {
          lastBlockedWindowRef.current = snapshot.cooldown?.untilMs || 0
          return
        }

        const until = snapshot.cooldown?.untilMs || 0
        const sec = Math.max(0, Math.ceil((until - Date.now()) / 1000))
        const fresh = results.filter(item => {
          if (seen.ids.has(item.id) || item.ts < seen.since) return false
          if (item.status === 'cooldown_blocked') return sec && until !== lastBlockedWindowRef.current
          return item.action?.kind === 'ssh' || item.wasVisible || (last?.requestId === item.id && last.wasVisible)
            || item.status === 'auth_failed' || item.status === 'aborted' || item.status === 'timed_out'
        })
        if (!fresh.length) return
        const result = fresh.find(item => item.status !== 'succeeded' && item.status !== 'cooldown_blocked') || fresh[0]
        const status = statusMeta(result, dict)
        const actions = [{
          prefix: '·',
          label: dict.details,
          onClick: () => {
            clearToast()
            setModalOpen(true)
          },
        }]
        if (sec && ['auth_failed', 'aborted', 'cooldown_blocked'].includes(result.status) && result.action?.kind !== 'ssh') {
          lastBlockedWindowRef.current = until
          const retry = isPanelCaller(result.caller)
          actions.unshift({
            prefix: '·',
            label: retry ? dict.retry : dict.clearCooldown,
            onClick: () => {
              clearToast()
              if (retry) void runRetry(result.sessionId)
              else void runClearCooldown()
            },
          })
        }
        const target = formatItemTarget(result, lang, dict, resolveSessionTitle)
        const summary = result.status === 'cooldown_blocked'
          ? fmt(dict.blocked, { sec, n: snapshot.cooldown.blockedCount || 1 })
          : [status.label, formatDuration(result.durationMs), target.length > 96 ? target.slice(0, 95) + '…' : target].join(' · ')
        const success = fresh.every(item => item.status === 'succeeded')
        showToast({
          kind: success ? 'success' : 'warn',
          holdMs: success ? 3500 : 6000,
          text: fresh.length === 1 ? summary : summary + ' · ' + fmt(dict.moreResults, { n: fresh.length - 1 }),
          actions,
        })
      }, [snapshot, modalOpen, lang, dict, resolveSessionTitle, setModalOpen, clearToast, showToast, runRetry, runClearCooldown])

      const hasPreview = promoted.length > 0 && !modalOpen
      React.useEffect(() => {
        if (!toast || !hasPreview) return undefined
        const timer = setTimeout(clearToast, Math.max(0, toast.expiresAt - Date.now()))
        return () => clearTimeout(timer)
      }, [toast, hasPreview, clearToast])

      let pillNode = null
      if (hasPreview) {
        const title = running.length > 1 ? fmt(dict.currentTitle, { n: running.length }) : dict.running
        const preview = promoted.slice(0, 2)
        const more = running.length - preview.length
        const tooltip = [title, dict.checkSource,
          ...preview.map(item => formatItemTarget(item, lang, dict, resolveSessionTitle)),
          more > 0 && fmt(dict.moreRunning, { n: more }),
          queue.length > 0 && fmt(dict.queueTitle, { n: queue.length }),
          toast?.text,
        ].filter(Boolean).join('\n')
        pillNode = h('div', { className: 'ghp-auth-wrap', role: 'status', 'aria-atomic': false },
          h('button', {
            type: 'button',
            className: 'ghp-auth-pill',
            title: tooltip,
            'aria-haspopup': 'dialog',
            onClick: () => {
              clearToast()
              setModalOpen(true)
            },
          },
          h('span', { className: 'ghp-auth-row1' },
            h('span', { className: 'ghp-auth-lead', 'aria-hidden': true },
              h(StateDot, { state: 'ongoing', size: 14 }),
              h(IconShieldOutlineRegular, { size: 14 })),
            h('span', { className: 'ghp-auth-title' }, title),
            h('span', { className: 'ghp-auth-hint' }, dict.checkSource),
            queue.length > 0 && h('span', { className: 'ghp-auth-sec-txt' }, fmt(dict.queueTag, { n: queue.length })),
            h('span', { className: 'ghp-auth-link' }, more > 0 ? fmt(dict.moreRunning, { n: more }) : dict.details)),
          ...preview.map(item => {
            const act = getAction(item)
            const source = formatSource(item, lang, dict, resolveSessionTitle)
            return h('span', { key: item.requestId, className: 'ghp-auth-preview' },
              h('span', { className: 'ghp-auth-row1' },
                h('span', { className: 'ghp-auth-act ghp-auth-act-' + actionTagTone(act) },
                  act.kind !== 'ssh' && h('span', { className: 'ghp-auth-act-tag' }, actionLabel(act.kind, lang)),
                  h('code', { className: 'ghp-auth-act-cmd' }, act.displayCmd)),
                h('span', { className: urgent(item) ? 'ghp-auth-hint' : 'ghp-auth-sec-txt', role: 'timer', 'aria-live': 'off' }, timeLabel(item, now, dict))),
              h('span', { className: 'ghp-auth-subline' }, source))
          }),
          toast && h('span', { className: 'ghp-auth-subline' }, toast.text)))
      }

      const toastNode = !hasPreview && toast && Toast
        ? h(ActivityToast, { key: toast.seq, toast, onDone: clearToast })
        : null

      let modalNode = null
      if (modalOpen && Modal) {
        const cooldownTarget = cooldownLeft > 0 && (cooldown?.action || cooldown?.caller || cooldown?.sessionId)
          ? formatItemTarget(cooldown, lang, dict, resolveSessionTitle)
          : ''
        const recent = snapshot?.recent || []
        const renderItem = item => {
          const act = getAction(item)
          const st = item.status && statusMeta(item, dict)
          const source = formatSource(item, lang, dict, resolveSessionTitle)
          return h('li', { key: item.id || item.requestId, className: 'ghp-auth-item' },
            h('div', { className: 'ghp-auth-item-top' },
              h(StateDot, { state: st ? st.dot : item.startedAt ? 'ongoing' : 'idle' }),
              h(Tag, { tone: actionTagTone(act) }, actionLabel(act.kind, lang)),
              h('code', { className: 'ghp-auth-cmd', title: cmdTooltip(item, act) }, act.displayCmd),
              st && h(Tag, { tone: st.tone }, st.label)),
            h('div', { className: 'ghp-auth-item-caller' }, source),
            h('div', { className: 'ghp-auth-item-sub' },
              item.manual && h(Tag, { tone: 'quiet' }, dict.manual),
              !st && !item.manual && act.kind !== 'ssh' && h(Tag, { tone: 'quiet' }, dict.auto),
              st && h('span', { title: item.ts > 0 ? new Date(item.ts).toLocaleString(lang) : undefined }, formatRelTime(item.ts, now, dict)),
              st && item.rc > 0 && h('span', null, fmt(dict.exitCode, { n: item.rc })),
              h('span', { className: urgent(item) ? 'ghp-auth-urgent' : undefined },
                st ? formatDuration(item.durationMs) : timeLabel(item, now, dict))))
        }
        const renderList = (title, items) => h('section', { className: 'ghp-auth-sec' },
          h('h3', { className: 'ghp-auth-sec-title' }, fmt(title, { n: items.length })),
          items.length
            ? h('ul', { className: 'ghp-auth-list' }, ...items.map(renderItem))
            : h('div', { className: 'ghp-auth-empty' }, dict.emptyRecent))

        modalNode = h(Modal, {
          open: true,
          onClose: () => setModalOpen(false),
          title: dict.modalTitle,
          closeLabel: dict.close,
          className: 'ghp-auth-modal',
          contentClassName: 'ghp-auth-mc',
        },
        h('div', { className: 'ghp-auth-body' },
          !snapshot && h('div', { role: 'status' }, snapshot === false ? dict.loadFailed : dict.loading),
          running.length > 0 && renderList(dict.currentTitle, running),
          queue.length > 0 && renderList(dict.queueTitle, queue),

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
                  if (isPanelCaller(cooldown?.caller)) void runRetry(cooldown?.sessionId || snapshot?.lastOutcome?.sessionId || '')
                  else void runClearCooldown()
                },
              }, isPanelCaller(cooldown?.caller) ? dict.retry : dict.clearCooldown)),
            h('div', { className: 'ghp-auth-desc' }, fmt(dict.cooldownDesc, { sec: cooldownLeft })),
            cooldownTarget && h('div', { className: 'ghp-auth-sub' },
              fmt(dict.cooldownSourceNote, { target: cooldownTarget })),
            cooldown?.blockedCount > 0 && h('div', { className: 'ghp-auth-sub' },
              fmt(dict.cooldownBlockedNote, { n: cooldown.blockedCount }))),

          snapshot && renderList(dict.recentTitle, recent)))
      }

      if (!pillNode && !toastNode && !modalNode) return null
      return h(React.Fragment, null, pillNode, toastNode, modalNode)
    }

    return { GhAuthOverlay }
  },
  meta: () => ({
    stylesheets: {
      'client.auth.css': {
        text: () => `.ghp-auth-wrap{position:fixed;top:max(12px,env(safe-area-inset-top));width:max-content;left:50%;transform:translateX(-50%);z-index:1100;max-width:min(640px,calc(100vw - 24px))}.ghp-auth-pill{box-sizing:border-box;cursor:pointer;text-align:start;font:inherit;border:0;width:100%;display:flex;flex-direction:column;gap:4px;max-width:100%;padding:8px 14px;border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-toast-bg);color:var(--dsw-alias-toast-label);box-shadow:var(--dsw-shadow-lv3);font-size:13px;line-height:20px;font-variant-numeric:tabular-nums}.ghp-auth-row1{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;min-width:0}.ghp-auth-lead{display:inline-flex;align-items:center;gap:6px;flex:none;color:var(--dsw-alias-state-warn-label)}.ghp-auth-title{flex:none;white-space:nowrap;font-weight:500}.ghp-auth-act{display:inline-flex;align-items:center;gap:4px;min-width:0;max-width:280px;overflow:hidden;padding:1px 7px;border-radius:var(--dsw-radius-xs);background:color-mix(in srgb,var(--dsw-alias-toast-label) 14%,transparent);color:var(--dsw-alias-toast-label);font-size:12px;line-height:18px;font-weight:500}.ghp-auth-act-warning{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 22%,transparent);border:.5px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 45%,transparent)}.ghp-auth-act-danger{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 24%,transparent);border:.5px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 52%,transparent)}.ghp-auth-act-tag{flex:none;white-space:nowrap}.ghp-auth-preview{min-width:0}.ghp-auth-preview+.ghp-auth-preview{padding-top:4px;border-top:1px solid color-mix(in srgb,var(--dsw-alias-toast-label) 16%,transparent)}.ghp-auth-hint{font-size:12px;font-weight:500}.ghp-auth-urgent{color:var(--dsw-alias-state-warn-label);font-weight:500}.ghp-auth-act-cmd{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11.5px;font-weight:400}.ghp-auth-sec-txt{flex:none;white-space:nowrap;font-size:12px;opacity:.78}.ghp-auth-subline{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:color-mix(in srgb,var(--dsw-alias-toast-label) 80%,transparent);font-size:12px;line-height:17px}.ghp-auth-link{flex:none;margin-left:auto;color:var(--dsw-alias-toast-action);white-space:nowrap}@media (hover:hover){.ghp-auth-pill:hover .ghp-auth-link{text-decoration:underline;text-underline-offset:2px}}.ghp-auth-pill:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-toast-action));outline-offset:2px}.ghp-auth-modal{width:min(540px,100%)}.ghp-auth-mc{padding-top:4px}.ghp-auth-body{display:flex;flex-direction:column;gap:12px;max-height:min(65dvh,520px);overflow:auto;overflow-wrap:anywhere}.ghp-auth-card{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:var(--dsw-radius-md);border:.5px solid var(--dsw-alias-border-l1)}.ghp-auth-card-warn{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent)}.ghp-auth-card-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}.ghp-auth-card-title{display:inline-flex;align-items:center;gap:6px;color:var(--dsw-alias-label-primary);font-size:13px;font-weight:500}.ghp-auth-desc,.ghp-auth-sub,.ghp-auth-empty,.ghp-auth-more{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}.ghp-auth-sec{display:flex;flex-direction:column;gap:6px}.ghp-auth-sec-title{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:500}.ghp-auth-list{display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none}.ghp-auth-item{display:flex;flex-direction:column;gap:4px;padding:8px 10px;border-radius:var(--dsw-radius-sm);border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2,transparent)}.ghp-auth-item-top,.ghp-auth-item-sub{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;font-size:12px;font-variant-numeric:tabular-nums}.ghp-auth-item-sub{color:var(--dsw-alias-label-secondary)}.ghp-auth-item-caller{color:var(--dsw-alias-label-primary);font-size:12.5px;line-height:18px}.ghp-auth-cmd{flex:1 1 120px;min-width:0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}@media(max-width:600px){.ghp-auth-pill{padding:6px 10px}.ghp-auth-row1{gap:3px 6px}.ghp-auth-row1>.ghp-auth-hint:not([role]){order:1;flex-basis:100%}.ghp-auth-act{max-width:100%}.ghp-auth-link{min-width:40px}}`,
      },
    },
  }),
})
