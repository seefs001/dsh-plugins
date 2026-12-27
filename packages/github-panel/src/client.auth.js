window.__ModuleLoader__.load({
  id: 'dsh-github-panel',
  chunk: 'client.auth.js',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const {
      Button, Modal, StateDot, Switch, Tag, Toast, Tooltip,
      IconChevronLeftOutlineRegular, IconChevronRightOutlineRegular,
      IconCloseOutlineRegular, IconRefreshOutlineRegular,
      IconShieldOutlineRegular, IconWarningOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')

    const PREF_KEY = 'dsh-github-panel:auth-notice:prefs.v1'
    const VALID_CORNERS = new Set(['tr', 'tl', 'br', 'bl'])
    const NARROW_QUERY = '(max-width: 639px)'
    const TOP_SAFE_OFFSET = 56
    const EDGE_PAD = 16
    const BOTTOM_BASE_PAD = 20
    const DRAG_THRESHOLD_PX = 5

    const COPY = {
      en: {
        pillStatus: '1Password auth',
        pillStatusMulti: '1Password auth ({n})',
        pillRemaining: '{n}s left',
        pillOverdue: 'Overdue',
        checkSource: 'If 1Password prompts, verify the source below',
        remaining: 'Timeout in {n}s',
        overdue: 'Time limit reached',
        moreResults: '+{n} more',
        loading: 'Loading activity…',
        loadFailed: 'Could not load activity. Reopen to retry.',
        queueTag: '+{n} queued',
        details: 'Details',
        collapse: 'Collapse to badge',
        expand: 'Expand 1Password status',
        dragHint: 'Drag to snap to any corner',
        popoverTitle: '1Password authorization',
        fullHistory: 'Full history',
        startCollapsed: 'Start collapsed',
        startCollapsedHint: 'Open as a minimal corner badge next time',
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
        pillStatus: '1Password 授权中',
        pillStatusMulti: '1Password 授权中 ({n})',
        pillRemaining: '剩 {n}s',
        pillOverdue: '已超时',
        checkSource: '如有 1Password 弹窗，请核对下方来源',
        remaining: '剩余 {n} 秒超时',
        overdue: '已达时限',
        moreResults: '另有 {n} 项',
        loading: '正在加载调用记录…',
        loadFailed: '调用记录加载失败，请重新打开。',
        queueTag: '+{n} 排队',
        details: '详情',
        collapse: '折叠为角标',
        expand: '展开 1Password 授权提示',
        dragHint: '拖拽可吸附至任意安全角',
        popoverTitle: '1Password 授权详情',
        fullHistory: '完整记录',
        startCollapsed: '默认折叠启动',
        startCollapsedHint: '下次授权时默认收起为极简角标',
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
      if (/gh-op-tty/i.test(clean)) return CALLER_LABELS.DSH[lang]
      return clean.replace(/\s*\(pid\s*[:=]?\s*\d+\)/gi, '').trim() || CALLER_LABELS.DSH[lang]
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

    function compactTimeLabel(item, now, dict) {
      if (!item) return ''
      if (item.deadlineAt > 0 && item.deadlineAt - now <= 10000) {
        const n = Math.ceil((item.deadlineAt - now) / 1000)
        return n > 0 ? fmt(dict.pillRemaining, { n }) : dict.pillOverdue
      }
      const start = item.startedAt || item.enqueuedAt
      if (start > 0) return `${Math.max(0, Math.floor((now - start) / 1000))}s`
      return ''
    }

    function compactBadgeMetric(item, queueLen, now) {
      if (queueLen > 0) return `+${queueLen}`
      if (!item) return ''
      if (item.deadlineAt > 0 && item.deadlineAt - now <= 10000) {
        return `${Math.max(0, Math.ceil((item.deadlineAt - now) / 1000))}s`
      }
      const start = item.startedAt || item.enqueuedAt
      if (start > 0) return `${Math.max(0, Math.floor((now - start) / 1000))}s`
      return ''
    }

    function prefStore() {
      return globalThis.__DSH_CLIENT_PREFS_API__ ?? (typeof localStorage !== 'undefined' ? localStorage : null)
    }

    function readPrefs() {
      try {
        const raw = prefStore()?.getItem(PREF_KEY)
        if (!raw) return { version: 1, corner: 'tr', defaultCollapsed: false }
        const parsed = JSON.parse(raw)
        const corner = VALID_CORNERS.has(parsed?.corner) ? parsed.corner : 'tr'
        return { version: 1, corner, defaultCollapsed: parsed?.defaultCollapsed === true }
      } catch {
        return { version: 1, corner: 'tr', defaultCollapsed: false }
      }
    }

    function writePrefs(prefs) {
      try {
        prefStore()?.setItem(PREF_KEY, JSON.stringify({
          version: 1,
          corner: VALID_CORNERS.has(prefs?.corner) ? prefs.corner : 'tr',
          defaultCollapsed: prefs?.defaultCollapsed === true,
        }))
      } catch {}
    }

    function isNarrowViewport() {
      if (typeof window === 'undefined') return false
      if (typeof window.matchMedia === 'function') return window.matchMedia(NARROW_QUERY).matches === true
      return Number.isFinite(window.innerWidth) && window.innerWidth > 0 && window.innerWidth < 640
    }

    function hasOpenHostModal() {
      if (typeof document === 'undefined') return false
      return document.querySelector?.('[role="dialog"][aria-modal="true"]') !== null
    }

    function defaultSafeArea() {
      const vw = typeof window !== 'undefined' && Number.isFinite(window.innerWidth) && window.innerWidth > 0 ? window.innerWidth : 1280
      const vh = typeof window !== 'undefined' && Number.isFinite(window.innerHeight) && window.innerHeight > 0 ? window.innerHeight : 800
      return {
        vw,
        vh,
        leftInset: 0,
        rightInset: 0,
        safeTop: TOP_SAFE_OFFSET,
        safeLeft: EDGE_PAD,
        safeRight: EDGE_PAD,
        safeBottomBr: BOTTOM_BASE_PAD,
        safeBottomBl: BOTTOM_BASE_PAD,
      }
    }

    function measureSafeArea(node) {
      if (typeof window === 'undefined' || typeof document === 'undefined') return defaultSafeArea()
      const vw = window.innerWidth
      const vh = window.innerHeight
      if (!Number.isFinite(vw) || vw <= 0 || !Number.isFinite(vh) || vh <= 0) return defaultSafeArea()
      const frame = node?.closest?.('[data-shell-overlay]')?.parentElement ?? document

      let rightInset = 0
      const claimRight = el => {
        if (!el || typeof el.getBoundingClientRect !== 'function') return
        const rect = el.getBoundingClientRect()
        if (rect.width <= 0 || rect.height <= 0 || rect.left <= 0 || rect.left >= vw) return
        const occupied = vw - rect.left
        if (occupied > 0 && occupied < vw - 160) rightInset = Math.max(rightInset, occupied)
      }
      const rightCol = frame.querySelector?.('[data-rightbar-col]') ?? null
      if (rightCol) {
        claimRight(rightCol)
        claimRight(rightCol.querySelector?.('[data-sidebar-right-open][data-sidebar-right-panel="push"]'))
      }
      for (const sp of frame.querySelectorAll?.('[data-session-panel]:not([data-session-panel-motion="exit"])') ?? []) {
        claimRight(sp)
      }
      rightInset = Math.round(rightInset)

      let leftInset = 0
      const centerCol = rightCol?.previousElementSibling ?? null
      if (centerCol && typeof centerCol.getBoundingClientRect === 'function') {
        const rect = centerCol.getBoundingClientRect()
        if (rect.width >= 200 && rect.left > 0 && rect.left < vw - 200) {
          leftInset = Math.round(rect.left)
        }
      } else if (!frame.hasAttribute?.('data-sidebar-drawer')) {
        const sidebarEl = frame.querySelector?.('[data-sidebar], aside')
        if (sidebarEl && typeof sidebarEl.getBoundingClientRect === 'function') {
          const rect = sidebarEl.getBoundingClientRect()
          if (rect.left <= 2 && rect.right > 0 && rect.right < vw - 240 && rect.height > vh * 0.5) {
            leftInset = Math.round(rect.right)
          }
        }
      }
      if (vw - leftInset - rightInset < 220) leftInset = 0

      const safeRight = Math.max(EDGE_PAD, rightInset + EDGE_PAD)
      const safeLeft = Math.max(EDGE_PAD, leftInset + EDGE_PAD)

      let baseBottom = BOTTOM_BASE_PAD
      const bottomRow = frame.querySelector?.('[data-shell-bottom]')
      if (bottomRow && typeof bottomRow.getBoundingClientRect === 'function') {
        const rect = bottomRow.getBoundingClientRect()
        if (rect.height > 0 && rect.top < vh && vh - rect.top <= 160) {
          baseBottom = Math.max(baseBottom, Math.round(vh - rect.top) + 12)
        }
      }

      const isVisibleEl = el => {
        if (!el || typeof el.getBoundingClientRect !== 'function') return false
        if (el.getAttribute?.('data-occluded') === 'true') return false
        const cs = typeof window.getComputedStyle === 'function' ? window.getComputedStyle(el) : null
        if (cs && (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0')) return false
        return true
      }

      const maxBottom = Math.max(baseBottom, vh - 160)
      let safeBottomBr = baseBottom
      const avoidBr = (el, maxFromBottom) => {
        if (!isVisibleEl(el)) return
        const rect = el.getBoundingClientRect()
        if (rect.width <= 0 || rect.height <= 0) return
        const slotLeft = vw - safeRight - 300
        const slotRight = vw - safeRight + 8
        if (rect.right <= slotLeft || rect.left >= slotRight) return
        if (vh - rect.top > maxFromBottom) return
        safeBottomBr = Math.max(safeBottomBr, Math.round(vh - rect.top) + 12)
      }
      avoidBr(document.querySelector?.('.dsh-mascot'), 320)
      avoidBr(document.querySelector?.('.hrd-alert-wrap'), 180)
      avoidBr(document.querySelector?.('.er-dock'), 360)
      avoidBr(frame.querySelector?.('[data-composer-card]'), 240)
      safeBottomBr = Math.min(safeBottomBr, maxBottom)

      let safeBottomBl = baseBottom
      const avoidBl = (el, maxFromBottom) => {
        if (!isVisibleEl(el)) return
        const rect = el.getBoundingClientRect()
        if (rect.width <= 0 || rect.height <= 0) return
        const slotLeft = safeLeft - 8
        const slotRight = safeLeft + 300
        if (rect.right <= slotLeft || rect.left >= slotRight) return
        if (vh - rect.top > maxFromBottom) return
        safeBottomBl = Math.max(safeBottomBl, Math.round(vh - rect.top) + 12)
      }
      avoidBl(document.querySelector?.('.er-dock'), 360)
      avoidBl(frame.querySelector?.('[data-composer-card]'), 240)
      safeBottomBl = Math.min(safeBottomBl, maxBottom)

      return {
        vw,
        vh,
        leftInset,
        rightInset,
        safeTop: TOP_SAFE_OFFSET,
        safeLeft,
        safeRight,
        safeBottomBr,
        safeBottomBl,
      }
    }

    function sameSafeArea(a, b) {
      return a.vw === b.vw
        && a.vh === b.vh
        && a.leftInset === b.leftInset
        && a.rightInset === b.rightInset
        && a.safeTop === b.safeTop
        && a.safeLeft === b.safeLeft
        && a.safeRight === b.safeRight
        && a.safeBottomBr === b.safeBottomBr
        && a.safeBottomBl === b.safeBottomBl
    }

    function cornerAnchorStyle(corner, safe, narrow) {
      if (narrow) {
        return {
          top: `calc(${TOP_SAFE_OFFSET}px + env(safe-area-inset-top, 0px))`,
          right: 'max(12px, env(safe-area-inset-right, 0px))',
          left: 'auto',
          bottom: 'auto',
        }
      }
      if (corner === 'tl') {
        return {
          top: `calc(${safe.safeTop}px + env(safe-area-inset-top, 0px))`,
          left: `calc(${safe.safeLeft}px + env(safe-area-inset-left, 0px))`,
          right: 'auto',
          bottom: 'auto',
        }
      }
      if (corner === 'br') {
        return {
          bottom: `calc(${safe.safeBottomBr}px + env(safe-area-inset-bottom, 0px))`,
          right: `calc(${safe.safeRight}px + env(safe-area-inset-right, 0px))`,
          top: 'auto',
          left: 'auto',
        }
      }
      if (corner === 'bl') {
        return {
          bottom: `calc(${safe.safeBottomBl}px + env(safe-area-inset-bottom, 0px))`,
          left: `calc(${safe.safeLeft}px + env(safe-area-inset-left, 0px))`,
          top: 'auto',
          right: 'auto',
        }
      }
      return {
        top: `calc(${safe.safeTop}px + env(safe-area-inset-top, 0px))`,
        right: `calc(${safe.safeRight}px + env(safe-area-inset-right, 0px))`,
        left: 'auto',
        bottom: 'auto',
      }
    }

    function computeSnapCorner(left, top, width, height, safe) {
      const cx = left + width / 2
      const cy = top + height / 2
      const mainWidth = Math.max(160, safe.vw - safe.leftInset - safe.rightInset)
      const mainMidX = safe.leftInset + mainWidth / 2
      const mainMidY = safe.safeTop + Math.max(160, safe.vh - safe.safeTop) / 2
      return (cy < mainMidY ? 't' : 'b') + (cx < mainMidX ? 'l' : 'r')
    }

    function IconGrip() {
      return h('svg', {
        width: 8,
        height: 12,
        viewBox: '0 0 8 12',
        fill: 'currentColor',
        'aria-hidden': true,
      },
      h('circle', { cx: 2.2, cy: 3, r: 0.9 }),
      h('circle', { cx: 5.8, cy: 3, r: 0.9 }),
      h('circle', { cx: 2.2, cy: 6, r: 0.9 }),
      h('circle', { cx: 5.8, cy: 6, r: 0.9 }),
      h('circle', { cx: 2.2, cy: 9, r: 0.9 }),
      h('circle', { cx: 5.8, cy: 9, r: 0.9 }))
    }

    function wrapTooltip(label, node) {
      if (!Tooltip || !label) return node
      return h(Tooltip, { label, portal: true }, node)
    }

    function PrefSwitch({ checked, onChange, label }) {
      if (Switch) {
        return h(Switch, { checked, onChange, label })
      }
      return h('button', {
        type: 'button',
        role: 'switch',
        'aria-checked': checked,
        'aria-label': label,
        className: 'ghp-auth-switch-fb',
        onClick: () => onChange(!checked),
      }, h('span', { className: 'ghp-auth-switch-thumb' }))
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
      const [prefs, setPrefs] = React.useState(readPrefs)
      const [collapsed, setCollapsed] = React.useState(() => readPrefs().defaultCollapsed)
      const [popoverOpen, setPopoverOpen] = React.useState(false)
      const [narrow, setNarrow] = React.useState(isNarrowViewport)
      const [safeArea, setSafeArea] = React.useState(defaultSafeArea)
      const [dragState, setDragState] = React.useState(null)

      const wrapRef = React.useRef(null)
      const prefsRef = React.useRef(prefs)
      prefsRef.current = prefs
      const safeAreaRef = React.useRef(safeArea)
      safeAreaRef.current = safeArea
      const dragRef = React.useRef(null)
      const dragCleanupRef = React.useRef(null)
      const suppressClickRef = React.useRef(false)
      const wasActiveRef = React.useRef(false)
      const seqRef = React.useRef(0)
      const seenRef = React.useRef(null)
      const lastBlockedWindowRef = React.useRef(0)
      const busyRef = React.useRef(false)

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
      const hasPreview = promoted.length > 0 && !modalOpen
      const effectiveCorner = narrow ? 'tr' : prefs.corner

      const updatePrefs = React.useCallback(patch => {
        setPrefs(prev => {
          const next = { ...prev, ...patch }
          writePrefs(next)
          return next
        })
      }, [])

      const setDefaultCollapsed = React.useCallback(next => {
        updatePrefs({ defaultCollapsed: Boolean(next) })
      }, [updatePrefs])

      React.useEffect(() => {
        const activeNow = promoted.length > 0
        if (activeNow && !wasActiveRef.current) {
          setCollapsed(prefsRef.current.defaultCollapsed)
          setPopoverOpen(false)
        } else if (!activeNow && wasActiveRef.current) {
          setPopoverOpen(false)
          setDragState(null)
          dragRef.current = null
          dragCleanupRef.current?.()
          dragCleanupRef.current = null
        }
        wasActiveRef.current = activeNow
      }, [promoted.length])

      React.useEffect(() => {
        if (modalOpen) {
          setPopoverOpen(false)
          setDragState(null)
          dragRef.current = null
          dragCleanupRef.current?.()
          dragCleanupRef.current = null
        }
      }, [modalOpen])

      React.useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
        const mq = window.matchMedia(NARROW_QUERY)
        const sync = () => setNarrow(mq.matches === true)
        sync()
        if (typeof mq.addEventListener === 'function') {
          mq.addEventListener('change', sync)
          return () => mq.removeEventListener('change', sync)
        }
        mq.addListener?.(sync)
        return () => mq.removeListener?.(sync)
      }, [])

      React.useEffect(() => {
        if (narrow) {
          setDragState(null)
          dragRef.current = null
          dragCleanupRef.current?.()
          dragCleanupRef.current = null
        }
      }, [narrow])

      React.useEffect(() => {
        if (!hasPreview || typeof window === 'undefined' || typeof document === 'undefined') return undefined
        let rafId = 0
        let scheduled = false
        const observed = new Set()
        const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(() => schedule()) : null
        const syncTargets = frame => {
          if (!ro) return
          const targets = new Set()
          if (frame && frame !== document) targets.add(frame)
          const rightCol = frame.querySelector?.('[data-rightbar-col]')
          if (rightCol) {
            targets.add(rightCol)
            if (rightCol.previousElementSibling) targets.add(rightCol.previousElementSibling)
          }
          const bottomRow = frame.querySelector?.('[data-shell-bottom]')
          if (bottomRow) targets.add(bottomRow)
          const composer = frame.querySelector?.('[data-composer-card]')
          if (composer) targets.add(composer)
          for (const sp of frame.querySelectorAll?.('[data-session-panel]') ?? []) targets.add(sp)
          const mascot = document.querySelector?.('.dsh-mascot')
          if (mascot) targets.add(mascot)
          const herdrPill = document.querySelector?.('.hrd-alert-wrap')
          if (herdrPill) targets.add(herdrPill)
          const erDock = document.querySelector?.('.er-dock')
          if (erDock) targets.add(erDock)
          for (const el of observed) {
            if (!targets.has(el)) {
              ro.unobserve(el)
              observed.delete(el)
            }
          }
          for (const el of targets) {
            if (!observed.has(el)) {
              ro.observe(el)
              observed.add(el)
            }
          }
        }
        const measure = () => {
          rafId = 0
          scheduled = false
          const node = wrapRef.current
          const frame = node?.closest?.('[data-shell-overlay]')?.parentElement ?? document
          syncTargets(frame)
          const next = measureSafeArea(node)
          setSafeArea(prev => (sameSafeArea(prev, next) ? prev : next))
        }
        const schedule = () => {
          if (scheduled) return
          scheduled = true
          if (typeof requestAnimationFrame === 'function') rafId = requestAnimationFrame(measure)
          else measure()
        }
        measure()
        const node = wrapRef.current
        const frame = node?.closest?.('[data-shell-overlay]')?.parentElement ?? null
        const rightCol = frame?.querySelector?.('[data-rightbar-col]') ?? null
        const asideHost = frame?.querySelector?.('[data-session-panel-probe]')?.parentElement ?? null
        const frameMo = frame && typeof MutationObserver === 'function' ? new MutationObserver(schedule) : null
        const rightMo = rightCol && typeof MutationObserver === 'function' ? new MutationObserver(schedule) : null
        const asideMo = asideHost && asideHost !== frame && asideHost !== rightCol && typeof MutationObserver === 'function'
          ? new MutationObserver(schedule)
          : null
        frameMo?.observe(frame, {
          childList: true,
          attributes: true,
          attributeFilter: ['data-sidebar-collapsed', 'data-sidebar-drawer', 'data-rightbar-collapsed', 'data-rightbar-fullscreen', 'style'],
        })
        rightMo?.observe(rightCol, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['data-sidebar-right-open', 'data-sidebar-right-panel', 'data-session-panel', 'data-session-panel-motion', 'style'],
        })
        asideMo?.observe(asideHost, {
          childList: true,
          attributes: true,
          attributeFilter: ['data-session-panel', 'data-session-panel-motion'],
        })
        window.addEventListener('resize', schedule)
        return () => {
          if (scheduled && rafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(rafId)
          scheduled = false
          rafId = 0
          window.removeEventListener('resize', schedule)
          ro?.disconnect()
          frameMo?.disconnect()
          rightMo?.disconnect()
          asideMo?.disconnect()
        }
      }, [hasPreview])

      React.useEffect(() => {
        if (!popoverOpen || typeof document === 'undefined' || typeof window === 'undefined') return undefined
        const onPointerDown = e => {
          if (wrapRef.current && e.target && wrapRef.current.contains(e.target)) return
          setPopoverOpen(false)
        }
        const onKeyDown = e => {
          if (e.key !== 'Escape' || e.isComposing || hasOpenHostModal()) return
          e.stopPropagation()
          setPopoverOpen(false)
        }
        document.addEventListener('pointerdown', onPointerDown, true)
        window.addEventListener('keydown', onKeyDown)
        return () => {
          document.removeEventListener('pointerdown', onPointerDown, true)
          window.removeEventListener('keydown', onKeyDown)
        }
      }, [popoverOpen])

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

      React.useEffect(() => {
        if (!toast || !hasPreview) return undefined
        const timer = setTimeout(clearToast, Math.max(0, toast.expiresAt - Date.now()))
        return () => clearTimeout(timer)
      }, [toast, hasPreview, clearToast])

      const clearDragListeners = React.useCallback(() => {
        dragCleanupRef.current?.()
        dragCleanupRef.current = null
      }, [])

      React.useEffect(() => () => clearDragListeners(), [clearDragListeners])

      const onDragPointerMove = React.useCallback(e => {
        const cur = dragRef.current
        if (!cur || cur.pointerId !== e.pointerId) return
        const dx = e.clientX - cur.startX
        const dy = e.clientY - cur.startY
        if (!cur.moved) {
          if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return
          cur.moved = true
          suppressClickRef.current = true
          setPopoverOpen(false)
          try { cur.captureEl?.setPointerCapture?.(e.pointerId) } catch {}
        }
        const safe = safeAreaRef.current
        const maxLeft = Math.max(12, safe.vw - cur.width - 12)
        const maxTop = Math.max(52, safe.vh - cur.height - 12)
        const left = Math.max(12, Math.min(cur.originLeft + dx, maxLeft))
        const top = Math.max(52, Math.min(cur.originTop + dy, maxTop))
        const targetCorner = computeSnapCorner(left, top, cur.width, cur.height, safe)
        cur.targetCorner = targetCorner
        setDragState({ left, top, width: cur.width, height: cur.height, targetCorner })
      }, [])

      const finishDrag = React.useCallback((e, commit) => {
        const cur = dragRef.current
        if (!cur || (e?.pointerId !== undefined && cur.pointerId !== e.pointerId)) return
        dragRef.current = null
        clearDragListeners()
        try {
          if (cur.captureEl?.hasPointerCapture?.(cur.pointerId)) {
            cur.captureEl.releasePointerCapture(cur.pointerId)
          }
        } catch {}
        setDragState(null)
        if (cur.moved) {
          setTimeout(() => { suppressClickRef.current = false }, 0)
        }
        if (commit && cur.moved && VALID_CORNERS.has(cur.targetCorner)) {
          updatePrefs({ corner: cur.targetCorner })
        }
      }, [clearDragListeners, updatePrefs])

      const onDragPointerUp = React.useCallback(e => finishDrag(e, true), [finishDrag])
      const onDragPointerCancel = React.useCallback(e => finishDrag(e, false), [finishDrag])

      const onDragPointerDown = React.useCallback(e => {
        if (narrow || !e.isPrimary || e.button !== 0) return
        if (e.target?.closest?.('[data-no-drag]')) return
        const node = wrapRef.current
        if (!node || typeof node.getBoundingClientRect !== 'function') return
        const rect = node.getBoundingClientRect()
        if (rect.width <= 0 || rect.height <= 0) return
        e.preventDefault()
        clearDragListeners()
        suppressClickRef.current = false
        const freshSafe = measureSafeArea(node)
        safeAreaRef.current = freshSafe
        setSafeArea(prev => (sameSafeArea(prev, freshSafe) ? prev : freshSafe))
        dragRef.current = {
          pointerId: e.pointerId,
          captureEl: e.currentTarget,
          startX: e.clientX,
          startY: e.clientY,
          originLeft: rect.left,
          originTop: rect.top,
          width: rect.width,
          height: rect.height,
          moved: false,
          targetCorner: prefsRef.current.corner,
        }
        if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
          window.addEventListener('pointermove', onDragPointerMove)
          window.addEventListener('pointerup', onDragPointerUp)
          window.addEventListener('pointercancel', onDragPointerCancel)
          dragCleanupRef.current = () => {
            window.removeEventListener('pointermove', onDragPointerMove)
            window.removeEventListener('pointerup', onDragPointerUp)
            window.removeEventListener('pointercancel', onDragPointerCancel)
          }
        }
      }, [clearDragListeners, narrow, onDragPointerCancel, onDragPointerMove, onDragPointerUp])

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

      const renderCooldownCard = () => {
        if (cooldownLeft <= 0) return null
        const cooldownTarget = (cooldown?.action || cooldown?.caller || cooldown?.sessionId)
          ? formatItemTarget(cooldown, lang, dict, resolveSessionTitle)
          : ''
        return h('section', { className: 'ghp-auth-card ghp-auth-card-warn' },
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
            fmt(dict.cooldownBlockedNote, { n: cooldown.blockedCount })))
      }

      const renderStartCollapsedRow = () => h('div', { className: 'ghp-auth-pref-row' },
        h('div', { className: 'ghp-auth-pref-copy' },
          h('span', { className: 'ghp-auth-pref-label' }, dict.startCollapsed),
          h('span', { className: 'ghp-auth-pref-hint' }, dict.startCollapsedHint)),
        h(PrefSwitch, {
          checked: prefs.defaultCollapsed,
          onChange: setDefaultCollapsed,
          label: dict.startCollapsed,
        }))

      let pillNode = null
      let ghostNode = null
      if (hasPreview) {
        const primary = promoted[0]
        const primaryUrgent = Boolean(primary && urgent(primary))
        const statusTitle = running.length > 1
          ? fmt(dict.pillStatusMulti, { n: running.length })
          : dict.pillStatus
        const timeText = compactTimeLabel(primary, now, dict)
        const badgeMetric = compactBadgeMetric(primary, queue.length, now)
        const summaryTip = [
          statusTitle,
          primary && formatItemTarget(primary, lang, dict, resolveSessionTitle),
          queue.length > 0 && fmt(dict.queueTitle, { n: queue.length }),
          !narrow && dict.dragHint,
        ].filter(Boolean).join('\n')

        const wrapStyle = dragState
          ? {
              left: `${Math.round(dragState.left)}px`,
              top: `${Math.round(dragState.top)}px`,
              right: 'auto',
              bottom: 'auto',
            }
          : cornerAnchorStyle(effectiveCorner, safeArea, narrow)

        const dragHandlers = narrow
          ? {}
          : {
              onPointerDown: onDragPointerDown,
              onPointerMove: onDragPointerMove,
              onPointerUp: onDragPointerUp,
              onPointerCancel: onDragPointerCancel,
              onLostPointerCapture: onDragPointerCancel,
            }

        const collapseIcon = effectiveCorner[1] === 'l'
          ? (IconChevronLeftOutlineRegular ? h(IconChevronLeftOutlineRegular, { size: 13 }) : '‹')
          : (IconChevronRightOutlineRegular ? h(IconChevronRightOutlineRegular, { size: 13 }) : '›')

        const isTopCorner = effectiveCorner[0] === 't'
        const isRightCorner = effectiveCorner[1] === 'r'
        const activeBottom = effectiveCorner === 'bl' ? safeArea.safeBottomBl : safeArea.safeBottomBr
        const availW = narrow
          ? Math.max(240, safeArea.vw - 24)
          : Math.max(260, safeArea.vw - safeArea.safeLeft - safeArea.safeRight)
        const availH = isTopCorner
          ? safeArea.vh - safeArea.safeTop - 68
          : safeArea.vh - activeBottom - safeArea.safeTop - 52
        const popoverStyle = {
          width: `${Math.round(Math.min(376, availW))}px`,
          maxHeight: `${Math.round(Math.max(200, Math.min(460, availH)))}px`,
        }
        const recent = snapshot?.recent || []

        if (dragState && !narrow) {
          ghostNode = h('div', {
            className: 'ghp-auth-snap-ghost',
            'data-corner': dragState.targetCorner,
            'aria-hidden': true,
            style: {
              ...cornerAnchorStyle(dragState.targetCorner, safeArea, false),
              width: `${Math.round(dragState.width)}px`,
              height: `${Math.round(dragState.height)}px`,
            },
          })
        }

        pillNode = h('div', {
          ref: wrapRef,
          className: 'ghp-auth-wrap',
          role: 'status',
          'aria-live': 'polite',
          'aria-atomic': false,
          'data-corner': effectiveCorner,
          'data-collapsed': collapsed || undefined,
          'data-dragging': dragState ? 'true' : undefined,
          'data-narrow': narrow ? 'true' : undefined,
          'data-open': popoverOpen ? 'true' : undefined,
          style: wrapStyle,
        },
        collapsed
          ? wrapTooltip(dict.expand, h('button', {
              type: 'button',
              className: 'ghp-auth-badge',
              title: Tooltip ? undefined : summaryTip,
              'aria-label': `${dict.expand} · ${statusTitle}${badgeMetric ? ` (${badgeMetric})` : ''}`,
              'aria-expanded': false,
              ...dragHandlers,
              onClick: () => {
                if (suppressClickRef.current) {
                  suppressClickRef.current = false
                  return
                }
                setCollapsed(false)
              },
            },
            h('span', { className: `ghp-auth-dot${primaryUrgent ? ' is-urgent' : ''}`, 'aria-hidden': true }),
            h('span', { className: 'ghp-auth-badge-icon', 'aria-hidden': true },
              h(IconShieldOutlineRegular, { size: 14 })),
            badgeMetric && h('span', { className: `ghp-auth-badge-num${primaryUrgent ? ' is-urgent' : ''}` }, badgeMetric)))
          : h('div', {
              className: 'ghp-auth-pill',
              title: narrow ? undefined : dict.dragHint,
              ...dragHandlers,
              onClick: e => {
                if (e.target?.closest?.('[data-no-drag]')) return
                if (suppressClickRef.current) {
                  suppressClickRef.current = false
                  return
                }
                clearToast()
                setPopoverOpen(v => !v)
              },
            },
            !narrow && h('span', { className: 'ghp-auth-grip', 'aria-hidden': true }, h(IconGrip)),
            h('span', { className: `ghp-auth-dot${primaryUrgent ? ' is-urgent' : ''}`, 'aria-hidden': true }),
            h('span', { className: 'ghp-auth-status', title: summaryTip }, statusTitle),
            timeText && h('span', {
              className: `ghp-auth-meta${primaryUrgent ? ' is-urgent' : ''}`,
              role: 'timer',
              'aria-live': 'off',
            }, timeText),
            queue.length > 0 && h('span', { className: 'ghp-auth-queue' }, fmt(dict.queueTag, { n: queue.length })),
            h('span', { className: 'ghp-auth-actions', 'data-no-drag': 'true' },
              h('button', {
                type: 'button',
                className: `ghp-auth-btn${popoverOpen ? ' is-active' : ''}`,
                'aria-haspopup': 'dialog',
                'aria-expanded': popoverOpen,
                onClick: () => {
                  clearToast()
                  setPopoverOpen(v => !v)
                },
              }, dict.details),
              wrapTooltip(dict.collapse, h('button', {
                type: 'button',
                className: 'ghp-auth-icon-btn',
                title: Tooltip ? undefined : dict.collapse,
                'aria-label': dict.collapse,
                onClick: () => {
                  setPopoverOpen(false)
                  setCollapsed(true)
                },
              }, collapseIcon)))),
        popoverOpen && !collapsed && !dragState && h('section', {
          className: 'ghp-auth-popover',
          role: 'dialog',
          'aria-label': dict.popoverTitle,
          'data-side-y': isTopCorner ? 'below' : 'above',
          'data-side-x': isRightCorner ? 'left' : 'right',
          style: popoverStyle,
        },
        h('header', { className: 'ghp-auth-pop-head' },
          h('div', { className: 'ghp-auth-pop-title' },
            h('span', { className: `ghp-auth-dot${primaryUrgent ? ' is-urgent' : ''}`, 'aria-hidden': true }),
            h(IconShieldOutlineRegular, { size: 14 }),
            h('span', null, dict.popoverTitle)),
          h('div', { className: 'ghp-auth-pop-head-acts' },
            recent.length > 0 && Modal && h('button', {
              type: 'button',
              className: 'ghp-auth-pop-link',
              onClick: () => {
                setPopoverOpen(false)
                setModalOpen(true)
              },
            }, dict.fullHistory),
            h('button', {
              type: 'button',
              className: 'ghp-auth-icon-btn',
              'aria-label': dict.close,
              onClick: () => setPopoverOpen(false),
            }, IconCloseOutlineRegular ? h(IconCloseOutlineRegular, { size: 13 }) : '×'))),
        h('div', { className: 'ghp-auth-pop-tip' }, dict.checkSource),
        toast && h('div', { className: 'ghp-auth-pop-note' }, toast.text),
        h('div', { className: 'ghp-auth-pop-body' },
          running.length > 0 && renderList(dict.currentTitle, running),
          queue.length > 0 && renderList(dict.queueTitle, queue),
          renderCooldownCard(),
          recent.length > 0 && renderList(dict.recentTitle, recent.slice(0, 5))),
        h('footer', { className: 'ghp-auth-pop-foot' }, renderStartCollapsedRow())))
      }

      const toastNode = !hasPreview && toast && Toast
        ? h(ActivityToast, { key: toast.seq, toast, onDone: clearToast })
        : null

      let modalNode = null
      if (modalOpen && Modal) {
        const recent = snapshot?.recent || []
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
          renderCooldownCard(),
          snapshot && renderList(dict.recentTitle, recent),
          h('div', { className: 'ghp-auth-modal-pref' }, renderStartCollapsedRow())))
      }

      if (!pillNode && !ghostNode && !toastNode && !modalNode) return null
      return h(React.Fragment, null, ghostNode, pillNode, toastNode, modalNode)
    }

    return { GhAuthOverlay }
  },
  meta: () => ({
    stylesheets: {
      'client.auth.css': {
        text: () => `@keyframes ghp-auth-breathe{0%,100%{opacity:.95;transform:scale(1)}50%{opacity:.42;transform:scale(.84)}}.ghp-auth-wrap{position:fixed;z-index:50;max-width:calc(100vw - 24px);font-family:inherit;color:var(--dsw-alias-label-primary);transition:top .18s cubic-bezier(.4,0,.2,1),right .18s cubic-bezier(.4,0,.2,1),bottom .18s cubic-bezier(.4,0,.2,1),left .18s cubic-bezier(.4,0,.2,1),opacity .16s ease}.ghp-auth-wrap[data-dragging="true"]{z-index:52;transition:none}.ghp-auth-wrap[data-open="true"]{z-index:52}body:has([role="dialog"][aria-modal="true"]) .ghp-auth-wrap{opacity:0;visibility:hidden;pointer-events:none}.ghp-auth-snap-ghost{position:fixed;z-index:49;pointer-events:none;box-sizing:border-box;border-radius:999px;corner-shape:round;border:1.5px dashed var(--dsw-alias-state-business-primary);background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 10%,transparent);transition:top .14s ease,right .14s ease,bottom .14s ease,left .14s ease}.ghp-auth-pill,.ghp-auth-badge{box-sizing:border-box;display:inline-flex;align-items:center;height:32px;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter);-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);color:var(--dsw-alias-label-primary);--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-panel);font-size:12.5px;line-height:18px;font-variant-numeric:tabular-nums}.ghp-auth-pill{gap:6px;max-width:100%;padding:0 5px 0 9px;cursor:grab;touch-action:none;user-select:none}.ghp-auth-wrap[data-narrow="true"] .ghp-auth-pill,.ghp-auth-wrap[data-narrow="true"] .ghp-auth-badge{cursor:pointer;touch-action:auto}.ghp-auth-wrap[data-dragging="true"] .ghp-auth-pill,.ghp-auth-wrap[data-dragging="true"] .ghp-auth-badge{cursor:grabbing;box-shadow:var(--dsw-elevation-prominent)}.ghp-auth-badge{min-width:32px;padding:0 9px;gap:5px;font:inherit;font-size:12px;cursor:pointer;touch-action:none;user-select:none}.ghp-auth-badge-icon{display:inline-flex;align-items:center;color:var(--dsw-alias-label-secondary);flex:none}.ghp-auth-badge-num{flex:none;white-space:nowrap;font-weight:500;color:var(--dsw-alias-label-primary)}.ghp-auth-badge-num.is-urgent{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}.ghp-auth-grip{display:inline-flex;align-items:center;color:var(--dsw-alias-label-tertiary);opacity:.55;flex:none}.ghp-auth-dot{width:7px;height:7px;flex:none;border-radius:50%;corner-shape:round;background:var(--dsw-alias-state-warn-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-warn-primary) 20%,transparent);animation:ghp-auth-breathe 2.2s ease-in-out infinite}.ghp-auth-dot.is-urgent{background:var(--dsw-alias-state-error-primary);box-shadow:0 0 0 2px color-mix(in srgb,var(--dsw-alias-state-error-primary) 24%,transparent)}.ghp-auth-status{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:500;color:var(--dsw-alias-label-primary)}.ghp-auth-meta{flex:none;white-space:nowrap;font-size:11.5px;color:var(--dsw-alias-label-secondary)}.ghp-auth-meta.is-urgent{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));font-weight:500}.ghp-auth-queue{flex:none;white-space:nowrap;padding:1px 6px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;font-weight:500}.ghp-auth-actions{display:inline-flex;align-items:center;gap:2px;flex:none;margin-left:2px;padding-left:5px;border-left:.5px solid var(--dsw-alias-border-l1)}.ghp-auth-btn,.ghp-auth-icon-btn,.ghp-auth-pop-link{font:inherit;border:0;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;transition:background-color .12s,color .12s}.ghp-auth-btn{height:22px;padding:0 7px;border-radius:999px;corner-shape:round;font-size:11.5px;line-height:22px;font-weight:500;white-space:nowrap;flex:none}.ghp-auth-btn.is-active{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.ghp-auth-icon-btn{display:inline-grid;place-items:center;width:22px;height:22px;padding:0;border-radius:50%;corner-shape:round;flex:none}.ghp-auth-pop-link{padding:2px 6px;border-radius:var(--dsw-radius-xs);font-size:11.5px;line-height:16px;white-space:nowrap;color:var(--dsw-alias-state-business-primary)}.ghp-auth-badge:focus-visible,.ghp-auth-btn:focus-visible,.ghp-auth-icon-btn:focus-visible,.ghp-auth-pop-link:focus-visible,.ghp-auth-switch-fb:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px}.ghp-auth-popover{position:absolute;z-index:52;display:flex;flex-direction:column;box-sizing:border-box;border:0;border-radius:var(--dsw-radius-lg);background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));backdrop-filter:var(--dsw-menu-backdrop-filter);-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);color:var(--dsw-alias-label-primary);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);overflow:hidden}.ghp-auth-popover[data-side-y="below"]{top:calc(100% + 8px);bottom:auto}.ghp-auth-popover[data-side-y="above"]{bottom:calc(100% + 8px);top:auto}.ghp-auth-popover[data-side-x="left"]{right:0;left:auto}.ghp-auth-popover[data-side-x="right"]{left:0;right:auto}.ghp-auth-pop-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 10px 8px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);flex:none}.ghp-auth-pop-title{display:inline-flex;align-items:center;gap:6px;min-width:0;font-size:13px;font-weight:500;line-height:18px;color:var(--dsw-alias-label-primary)}.ghp-auth-pop-head-acts{display:inline-flex;align-items:center;gap:4px;flex:none}.ghp-auth-pop-tip{padding:7px 12px 0;font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary);flex:none}.ghp-auth-pop-note{margin:6px 12px 0;padding:5px 8px;border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-bg-layer-1);font-size:11.5px;line-height:16px;color:var(--dsw-alias-label-secondary);flex:none}.ghp-auth-pop-body{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:10px;padding:8px 12px 10px;overflow-wrap:anywhere}.ghp-auth-pop-foot{flex:none;padding:8px 12px;border-top:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}.ghp-auth-pref-row{display:flex;align-items:center;justify-content:space-between;gap:10px}.ghp-auth-pref-copy{display:flex;flex-direction:column;gap:1px;min-width:0}.ghp-auth-pref-label{font-size:12px;font-weight:500;line-height:17px;color:var(--dsw-alias-label-primary)}.ghp-auth-pref-hint{font-size:11px;line-height:15px;color:var(--dsw-alias-label-tertiary)}.ghp-auth-switch-fb{position:relative;display:inline-flex;align-items:center;width:30px;height:18px;padding:2px;border:0;border-radius:999px;corner-shape:round;background:var(--dsw-alias-border-l2);cursor:pointer;flex:none;transition:background-color .15s}.ghp-auth-switch-fb[aria-checked="true"]{background:var(--dsw-alias-state-business-primary)}.ghp-auth-switch-thumb{width:14px;height:14px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-bg-base);transition:transform .15s}.ghp-auth-switch-fb[aria-checked="true"] .ghp-auth-switch-thumb{transform:translateX(12px)}.ghp-auth-modal-pref{padding-top:10px;border-top:.5px solid var(--dsw-alias-border-l1)}.ghp-auth-urgent{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary));font-weight:500}.ghp-auth-modal{width:min(540px,100%)}.ghp-auth-mc{padding-top:4px}.ghp-auth-body{display:flex;flex-direction:column;gap:12px;max-height:min(65dvh,520px);overflow:auto;overflow-wrap:anywhere}.ghp-auth-card{display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:var(--dsw-radius-md);border:.5px solid var(--dsw-alias-border-l1)}.ghp-auth-card-warn{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent)}.ghp-auth-card-head{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px}.ghp-auth-card-title{display:inline-flex;align-items:center;gap:6px;color:var(--dsw-alias-label-primary);font-size:13px;font-weight:500}.ghp-auth-desc,.ghp-auth-sub,.ghp-auth-empty{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}.ghp-auth-sec{display:flex;flex-direction:column;gap:6px}.ghp-auth-sec-title{margin:0;color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:500}.ghp-auth-list{display:flex;flex-direction:column;gap:6px;margin:0;padding:0;list-style:none}.ghp-auth-item{display:flex;flex-direction:column;gap:4px;padding:8px 10px;border-radius:var(--dsw-radius-sm);border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}.ghp-auth-item-top,.ghp-auth-item-sub{display:flex;align-items:center;flex-wrap:wrap;gap:4px 6px;font-size:12px;font-variant-numeric:tabular-nums}.ghp-auth-item-sub{color:var(--dsw-alias-label-secondary)}.ghp-auth-item-caller{color:var(--dsw-alias-label-primary);font-size:12.5px;line-height:18px}.ghp-auth-cmd{flex:1 1 120px;min-width:0;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}@media (hover:hover){.ghp-auth-badge:hover{background:var(--dsw-alias-bg-layer-2)}.ghp-auth-btn:hover,.ghp-auth-icon-btn:hover,.ghp-auth-pop-link:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}@media (max-width:639px),(pointer:coarse){.ghp-auth-pill,.ghp-auth-badge,.ghp-auth-popover{backdrop-filter:none;-webkit-backdrop-filter:none;background:var(--dsw-alias-bg-layer-2)}}@media (max-width:639px){.ghp-auth-pill{padding:0 4px 0 8px;gap:5px;font-size:12px}.ghp-auth-meta{font-size:11px}.ghp-auth-queue{padding:0 5px;font-size:10.5px}.ghp-auth-btn{padding:0 6px;font-size:11px}}@media (prefers-reduced-motion:reduce){.ghp-auth-dot{animation:none}.ghp-auth-wrap,.ghp-auth-snap-ghost{transition:none}}`,
      },
    },
  }),
})
