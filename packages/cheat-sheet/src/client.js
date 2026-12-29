window.__ModuleLoader__.load({
  id: 'dsh-cheat-sheet',
  factory(require) {
    const React = require('react')
    const {
      Button, DisclosureRow, HoverCard, HoverCardGroup, InspectButton, Menu, TextShimmer, Tooltip,
      IconCheckOutlineRegular, IconChevronRightOutlineRegular, IconCloseOutlineRegular,
      IconEyeOutlineRegular, IconRightUpOutlineRegular, IconSkillOutlineRegular,
      IconSparkleRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'cheat-sheet'
    const PANEL_ID = 'cheat-sheet'
    const SKILL_SOURCE = 'skill'
    const STATE_PATH = 'cheat-sheet/state'
    const OP_PATH = 'cheat-sheet/op'
    const MANUAL_COUNTS_PATH = 'cheat-sheet/manual-counts'
    const SESSION_SKILLS_PATH = 'cheat-sheet/session-skills'
    const SKILL_DETAIL_PATH = 'cheat-sheet/skill'
    const CACHE_TTL_MS = 5000
    const SKILL_PATCH_RETRY_MS = 500
    const SKILL_PATCH_MAX_RETRIES = 60
    const PANEL_FOLD_LIMIT = 6
    const SKILL_CJK_PUNCT = '，。？！；：、（）【】「」『』《》〈〉“”‘’'
    const SKILL_LEAD = `(?<=^|[\\s,;!?([{${SKILL_CJK_PUNCT}])`
    const SKILL_TRAIL_CLASS = `[\\s,;!?)\\]}${SKILL_CJK_PUNCT}]`
    const SKILL_TRAIL = `(?=$|${SKILL_TRAIL_CLASS}|[.:](?=$|${SKILL_TRAIL_CLASS}))`
    const SKILL_TOKEN_RE = new RegExp(`${SKILL_LEAD}\\/([a-z0-9]+(?:-[a-z0-9]+)*)${SKILL_TRAIL}`, 'gu')

    const STAGE_DEFS = [
      { id: 'plan', order: 1 },
      { id: 'build', order: 2 },
      { id: 'debug', order: 3 },
      { id: 'docs', order: 4 },
      { id: 'ship', order: 5 },
      { id: 'custom', order: 6 },
    ]

    const STAGE_SKILL_MAP = {
      plan: ['grill-me', 'grill-with-docs', 'grilling', 'architect', 'figure-it-out', 'domain-modeling', 'codebase-design', 'state-modeling', 'prototype', 'arena', 'ask-matt'],
      build: ['poteto-mode', 'implement', 'implement-spec', 'tdd', 'improve-codebase-architecture', 'deslop', 'no-comments', 'correct', 'vercel-react-best-practices', 'shadcn-ui', 'install-anti-slop'],
      debug: ['diagnosing-bugs', 'code-review', 'blast-radius', 'security-audit', 'astrlink-debug', 'ego-browser', 'control-ui', 'control-cli', 'a11y-debugging', 'memory-leak-debugging', 'cookie-debugging', 'debug-optimize-lcp', 'troubleshooting', 'surge'],
      docs: ['research', 'research-depth', 'research-writing', 'research-figures', 'perfect-docs', 'humanizer', 'writing-for-agents', 'bro', 'how', 'in-your-own-words', 'pr', 'ui-diff', 'unslop', 'no-prose'],
      ship: ['verify-dsh-plugins', 'verify-acp-lifecycle-formal', 'create-verification-skill', 'create-formal-verification-skill', 'e2e', 'benchmark-checklist', 'handoff', 'claude-handoff', 'ketchup', 'chief-of-staff', 'automate-me', 'setup-pstack'],
    }

    const DEFAULT_RECIPES = [
      { id: 'builtin-grill', titleKey: 'recipeGrill', stage: 'plan', skills: ['grill-me'], builtin: true },
      { id: 'builtin-review', titleKey: 'recipeReview', stage: 'debug', skills: ['code-review'], builtin: true },
      { id: 'builtin-debug', titleKey: 'recipeDebug', stage: 'debug', skills: ['diagnosing-bugs'], builtin: true },
      { id: 'builtin-deslop', titleKey: 'recipeDeslop', stage: 'build', skills: ['deslop'], builtin: true },
      { id: 'builtin-handoff', titleKey: 'recipeHandoff', stage: 'ship', skills: ['handoff'], builtin: true },
    ]

    const INTENT_RULES = [
      { re: /(?:review|审查|评审|diff|pr\b|合并|改动)/iu, skills: ['code-review', 'blast-radius', 'pr'] },
      { re: /(?:bug|报错|失败|崩|异常|排查|诊断|慢|卡|泄漏|debug|crash|error|fail)/iu, skills: ['diagnosing-bugs', 'astrlink-debug', 'memory-leak-debugging'] },
      { re: /(?:架构|设计|接口|重构|状态机|规划|方案|refactor|architect|design|plan|spec)/iu, skills: ['architect', 'grill-me', 'codebase-design', 'state-modeling'] },
      { re: /(?:安全|漏洞|审计|权限|越权|security|audit|xss|csrf|vuln)/iu, skills: ['security-audit'] },
      { re: /(?:界面|样式|布局|按钮|弹窗|截图|浏览器|无障碍|css|ui|ux|a11y|screenshot)/iu, skills: ['ui-diff', 'control-ui', 'ego-browser', 'a11y-debugging'] },
      { re: /(?:文档|改写|润色|去\s*ai|大白话|通俗|prose|docs|readme|humanize)/iu, skills: ['humanizer', 'perfect-docs', 'bro', 'writing-for-agents'] },
      { re: /(?:清理|slop|注释|精简|重构收尾|cleanup|deslop)/iu, skills: ['deslop', 'no-comments', 'correct'] },
      { re: /(?:性能|基准|耗时|压测|benchmark|perf|latency|lcp)/iu, skills: ['benchmark-checklist', 'debug-optimize-lcp'] },
      { re: /(?:交接|总结给|接手|handoff|ketchup)/iu, skills: ['handoff', 'ketchup'] },
      { re: /(?:调研|研究|对比|查资料|research|compare)/iu, skills: ['research', 'arena'] },
      { re: /(?:验证|端到端|e2e|测试|形式化|tla|verify)/iu, skills: ['verify-dsh-plugins', 'e2e', 'tdd'] },
    ]

    const DICTS = {
      en: {
        title: 'Skill Hub',
        panel: 'Skills',
        dockAria: 'Active and suggested skills',
        stickyOnTip: 'Sticky in this session (auto-prepends /{name} on send). Click to pause here.',
        stickyPausedTip: 'Global sticky paused here. Click to resume.',
        stickySessionTip: 'Sticky for this session only. Click to turn off.',
        oneShotTip: 'Attached for next message. Click to remove.',
        suggestTip: 'Suggested from draft · click to attach /{name}',
        menuBtn: 'Skills',
        menuTip: 'Sticky skills, workflow recipes & Skill Hub',
        menuStickyGroup: 'Sticky in this session',
        menuRecipesGroup: 'Workflow recipes',
        menuOpenHub: 'Open Skill Hub',
        menuStickyOn: 'Active',
        menuStickyPaused: 'Paused',
        dockOpenHub: 'Skill Hub',
        recipeGrill: 'Stress-test Plan',
        recipeReview: 'Code Review',
        recipeDebug: 'Diagnose Bug',
        recipeDeslop: 'Clean & Deslop',
        recipeHandoff: 'Session Handoff',
        sessionPanelTitle: 'Skills',
        sessionOpenHub: 'Open Skill Hub',
        sessionStickyTag: 'Sticky',
        sessionManual: 'Manual',
        sessionAuto: 'Auto',
        sessionCount: '{n}x',
        sessionInspect: 'Inspect SKILL.md',
        sessionShowMore: 'Show {n} more',
        sessionShowLess: 'Show less',
        menuTagSticky: 'Sticky',
        menuTagPinned: 'Pinned',
        menuLoads: '{n}x',
        tvStopped: 'Stopped',
        tvInspect: 'Inspect',
        tvInput: 'IN',
        tvOutput: 'OUT',
        tvPinsCount: '{n} pinned',
        tvStickyCount: '{n} sticky',
        tvMuteCount: '{n} muted',
        tvRecipeCount: '{n} recipes',
        menuSkip: 'Skipping: {names}',
        retryPage: 'Retry loading this page',
        tvPinned: 'pinned',
        tvUnpinned: 'unpinned',
        tvStickyOn: 'sticky on',
        tvStickyOff: 'sticky off',
        tvMuted: 'muted',
        tvUnmuted: 'unmuted',
        loadingPage: 'Loading Skill Hub…',
        loadFailed: 'Could not load Skill Hub: {message}',
      },
      zh: {
        title: '技能中心',
        panel: '技能中心',
        dockAria: '常驻与建议技能',
        stickyOnTip: '本会话常驻（发送时自动附带 /{name}），点击在本会话暂停',
        stickyPausedTip: '全局常驻已在本会话暂停，点击恢复',
        stickySessionTip: '仅本会话常驻，点击关闭',
        oneShotTip: '仅下条消息附带，点击移除',
        suggestTip: '根据草稿建议 · 点击附带 /{name}',
        menuBtn: '技能',
        menuTip: '常驻开关、工作流配方与技能中心',
        menuStickyGroup: '本会话常驻',
        menuRecipesGroup: '工作流配方',
        menuOpenHub: '打开技能中心',
        menuStickyOn: '已开启',
        menuStickyPaused: '已暂停',
        dockOpenHub: '技能中心',
        recipeGrill: '方案拷问',
        recipeReview: '代码审查',
        recipeDebug: '根因排障',
        recipeDeslop: '代码清理',
        recipeHandoff: '上下文交接',
        sessionPanelTitle: '本会话技能',
        sessionOpenHub: '打开技能中心',
        sessionStickyTag: '常驻',
        sessionManual: '手动',
        sessionAuto: '自动',
        sessionCount: '{n} 次',
        sessionInspect: '查看 SKILL.md',
        sessionShowMore: '展开其余 {n} 项',
        sessionShowLess: '收起',
        menuTagSticky: '常驻',
        menuTagPinned: '置顶',
        menuLoads: '{n}次',
        tvStopped: '已中止',
        tvInspect: '查看',
        tvInput: '输入',
        tvOutput: '输出',
        tvPinsCount: '{n} 个置顶',
        tvStickyCount: '{n} 个常驻',
        tvMuteCount: '{n} 个静默',
        tvRecipeCount: '{n} 个配方',
        menuSkip: '将跳过：{names}',
        retryPage: '重试加载此页',
        tvPinned: '已置顶',
        tvUnpinned: '已取消置顶',
        tvStickyOn: '已设常驻',
        tvStickyOff: '已取消常驻',
        tvMuted: '已静默',
        tvUnmuted: '已取消静默',
        loadingPage: '正在加载技能中心…',
        loadFailed: '无法加载技能中心：{message}',
      },
    }

    function countOf(counts, name) {
      if (!counts || typeof name !== 'string' || !Object.hasOwn(counts, name)) return 0
      const value = counts[name]
      return Number.isFinite(value) && value > 0 ? value : 0
    }

    function effectiveSticky(state, sessionId) {
      const globalSticky = Array.isArray(state?.sticky) ? state.sticky : []
      const override = sessionId && state?.sessionSticky ? state.sessionSticky[sessionId] : null
      const off = new Set(override?.off ?? [])
      const out = []
      const seen = new Set()
      for (const name of globalSticky) {
        if (off.has(name) || seen.has(name)) continue
        seen.add(name)
        out.push(name)
      }
      for (const name of override?.on ?? []) {
        if (seen.has(name)) continue
        seen.add(name)
        out.push(name)
      }
      return out
    }

    function extractExplicitTokens(text) {
      const found = new Set()
      if (typeof text !== 'string' || !text) return found
      SKILL_TOKEN_RE.lastIndex = 0
      let match
      while ((match = SKILL_TOKEN_RE.exec(text)) !== null) {
        if (match[1]) found.add(match[1])
      }
      return found
    }

    function buildSendText(text, stickyList, oneShotList, catalogSet) {
      if (typeof text !== 'string' || !text.trim()) return text
      const existing = extractExplicitTokens(text)
      const toAdd = []
      const seen = new Set()
      for (const name of [...(stickyList ?? []), ...(oneShotList ?? [])]) {
        if (seen.has(name) || existing.has(name) || (catalogSet && !catalogSet.has(name))) continue
        seen.add(name)
        toAdd.push(name)
      }
      if (toAdd.length === 0) return text
      return `${toAdd.map(name => `/${name}`).join(' ')} ${text}`
    }

    function matchDraftSuggestions(draft, catalogSkills, excludeSet, descriptions) {
      if (typeof draft !== 'string') return []
      const text = draft.trim()
      if (text.length < 2 || !Array.isArray(catalogSkills) || catalogSkills.length === 0) return []
      const byName = new Map(catalogSkills.map(s => [s.name, s]))
      const hits = []
      const seen = new Set()
      for (const rule of INTENT_RULES) {
        if (!rule.re.test(text)) continue
        for (const name of rule.skills) {
          if (seen.has(name) || excludeSet.has(name) || !byName.has(name)) continue
          seen.add(name)
          hits.push({
            name,
            summary: descriptions && Object.hasOwn(descriptions, name) ? descriptions[name] : byName.get(name)?.description ?? '',
          })
          if (hits.length >= 2) return hits
        }
      }
      return hits
    }

    function matchTier(name, terms, summary) {
      if (terms.length === 0) return 0
      const lower = typeof name === 'string' ? name.toLowerCase() : ''
      if (terms.length === 1 && lower === terms[0]) return 5
      let score = 0
      const lowerSummary = typeof summary === 'string' ? summary.toLowerCase() : ''
      for (const term of terms) {
        if (lower.startsWith(term)) score += 4
        else if (lower.includes(term)) score += 3
        else if (lowerSummary && lowerSummary.includes(term)) score += 2
        else score += 1
      }
      return score
    }

    function sortSkillCandidates(rows, query, metaOrCounts) {
      if (!Array.isArray(rows) || rows.length <= 1 || !metaOrCounts) return rows
      const isRich = Object.hasOwn(metaOrCounts, 'manualCounts')
      const manualCounts = isRich ? (metaOrCounts.manualCounts ?? {}) : metaOrCounts
      const pinned = isRich && Array.isArray(metaOrCounts.pinned) ? metaOrCounts.pinned : []
      const sticky = new Set(isRich && Array.isArray(metaOrCounts.sticky) ? metaOrCounts.sticky : [])
      const muted = new Set(isRich && Array.isArray(metaOrCounts.muted) ? metaOrCounts.muted : [])
      const descriptions = isRich && metaOrCounts.descriptions ? metaOrCounts.descriptions : {}
      const pinnedIndex = new Map(pinned.map((n, i) => [n, i]))
      const terms = typeof query === 'string' ? query.trim().toLowerCase().split(/\s+/u).filter(Boolean) : []
      const filtered = terms.length === 0 && muted.size > 0
        ? rows.filter(row => !muted.has(row?.name))
        : rows
      const list = filtered.length > 0 ? filtered : rows
      return list
        .map((row, index) => {
          const name = row?.name ?? ''
          const isMuted = muted.has(name)
          const isSticky = sticky.has(name)
          const pinPos = pinnedIndex.has(name) ? pinnedIndex.get(name) : -1
          return {
            row,
            index,
            tier: matchTier(name, terms, descriptions[name]),
            muted: isMuted ? 1 : 0,
            sticky: isSticky ? 1 : 0,
            pinned: pinPos >= 0 ? 1 : 0,
            pinPos: pinPos >= 0 ? pinPos : 9999,
            count: countOf(manualCounts, name),
          }
        })
        .toSorted((a, b) => a.muted - b.muted
          || b.tier - a.tier
          || b.sticky - a.sticky
          || b.pinned - a.pinned
          || a.pinPos - b.pinPos
          || b.count - a.count
          || a.index - b.index)
        .map(item => item.row)
    }

    function enrichCandidateDescription(row, meta, t) {
      const name = row?.name
      if (!name || !meta) return row
      const sticky = Array.isArray(meta.sticky) && meta.sticky.includes(name)
      const pinned = Array.isArray(meta.pinned) && meta.pinned.includes(name)
      const count = countOf(meta.manualCounts, name)
      const zhSummary = meta.descriptions && Object.hasOwn(meta.descriptions, name) ? meta.descriptions[name] : ''
      const tags = []
      if (sticky) tags.push(t('menuTagSticky'))
      else if (pinned) tags.push(t('menuTagPinned'))
      if (count > 0) tags.push(t('menuLoads', { n: count }))
      const baseDesc = zhSummary || row.description || ''
      const description = tags.length > 0 ? `${tags.join(' · ')} · ${baseDesc}` : baseDesc
      return description === row.description ? row : { ...row, description }
    }

    function normalizeStateBody(body) {
      if (!body || typeof body !== 'object') return null
      return {
        pinned: Array.isArray(body.pinned) ? [...new Set(body.pinned)] : [],
        sticky: Array.isArray(body.sticky) ? [...new Set(body.sticky)] : [],
        muted: Array.isArray(body.muted) ? [...new Set(body.muted)] : [],
        recipes: Array.isArray(body.recipes) ? body.recipes : [],
        sessionSticky: body.sessionSticky && typeof body.sessionSticky === 'object' ? body.sessionSticky : {},
        counts: body.counts && typeof body.counts === 'object' ? body.counts : {},
        manualCounts: body.manualCounts && typeof body.manualCounts === 'object' ? body.manualCounts : {},
        lastUsedAt: body.lastUsedAt && typeof body.lastUsedAt === 'object' ? body.lastUsedAt : {},
        descriptions: body.descriptions && typeof body.descriptions === 'object' ? body.descriptions : {},
        descriptionsAvailable: body.descriptionsAvailable === true,
      }
    }

    function getPanelNavBus() {
      const root = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : null)
      if (!root) return null
      const key = Symbol.for('dsh-plugins.panel-nav.v1')
      if (!root[key]) {
        let seq = 0
        const latest = new Map()
        const listeners = new Map()
        root[key] = {
          version: 1,
          navigate(panelId, target = null) {
            if (typeof panelId !== 'string' || !panelId) return { seq: 0, handled: false }
            seq += 1
            const entry = { panelId, target: target && typeof target === 'object' ? { ...target } : null, seq, ts: Date.now() }
            latest.set(panelId, entry)
            let handled = false
            const set = listeners.get(panelId)
            if (set) {
              for (const fn of Array.from(set)) {
                try {
                  if (fn(entry) === true) handled = true
                } catch {}
              }
            }
            return { seq, handled }
          },
          peek(panelId) {
            return latest.get(panelId) ?? null
          },
          subscribe(panelId, fn) {
            if (typeof panelId !== 'string' || !panelId || typeof fn !== 'function') return () => {}
            let set = listeners.get(panelId)
            if (!set) { set = new Set(); listeners.set(panelId, set) }
            set.add(fn)
            return () => {
              set.delete(fn)
              if (set.size === 0) listeners.delete(panelId)
            }
          },
        }
      }
      return root[key]
    }

    function getDshFsEventsBus(getFetch) {
      const host = typeof window !== 'undefined' ? window : null
      if (!host) return null
      const key = Symbol.for('dsh-plugins.dsh-fs.client-events.v1')
      const cur = host[key]
      if (cur && cur.version === 1 && typeof cur.subscribe === 'function') {
        if (typeof getFetch === 'function' && typeof cur.setFetch === 'function') cur.setFetch(getFetch)
        return cur
      }
      const subs = new Map()
      let fp = typeof getFetch === 'function' ? getFetch : null
      let ac = null
      let tm = null
      let wait = 1000
      let bound = false
      const any = () => { for (const s of subs.values()) if (s.size) return true; return false }
      const vis = () => typeof document === 'undefined' || document.visibilityState === 'visible'
      const stop = () => {
        if (tm) { clearTimeout(tm); tm = null }
        if (ac) { try { ac.abort() } catch {} ac = null }
      }
      const emit = ev => {
        if (!ev || typeof ev.mount !== 'string') return
        for (const k of [ev.mount, '*']) {
          const s = subs.get(k)
          if (s) for (const fn of s) { try { fn(ev) } catch {} }
        }
      }
      const start = () => {
        if (ac || !any() || !vis()) return
        const fn = (typeof fp === 'function' ? fp() : null) ?? (typeof fetch === 'function' ? fetch : null)
        if (typeof fn !== 'function' || typeof AbortController !== 'function' || typeof TextDecoder !== 'function') return
        const c = new AbortController()
        ac = c
        void (async () => {
          try {
            const res = await fn('dsh-fs/events', { headers: { accept: 'text/event-stream' }, cache: 'no-store', signal: c.signal })
            if (!res?.ok || !res.body?.getReader) throw new Error('stream')
            wait = 1000
            const r = res.body.getReader()
            const dec = new TextDecoder()
            let buf = ''
            try {
              for (;;) {
                const { done, value } = await r.read()
                if (done || c.signal.aborted) break
                buf += dec.decode(value, { stream: true }).replaceAll('\r\n', '\n')
                if (buf.length > 65536) buf = buf.slice(-32768)
                for (let i = buf.indexOf('\n\n'); i >= 0; i = buf.indexOf('\n\n')) {
                  const blk = buf.slice(0, i)
                  buf = buf.slice(i + 2)
                  const data = blk.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).trimStart()).join('\n')
                  if (data) { try { emit(JSON.parse(data)) } catch {} }
                }
              }
            } finally { try { r.releaseLock() } catch {} }
          } catch {} finally {
            if (ac === c) {
              ac = null
              if (!c.signal.aborted && any() && vis() && !tm) {
                const d = wait
                wait = Math.min(wait * 2, 15000)
                tm = setTimeout(() => { tm = null; start() }, d)
              }
            }
          }
        })()
      }
      const onVis = () => { if (vis()) { wait = 1000; start() } else stop() }
      const sync = () => {
        if (any()) {
          if (!bound && typeof document !== 'undefined') { document.addEventListener?.('visibilitychange', onVis); bound = true }
          if (vis()) start()
          else stop()
        } else {
          stop()
          if (bound && typeof document !== 'undefined') { document.removeEventListener?.('visibilitychange', onVis); bound = false }
        }
      }
      const hub = {
        version: 1,
        setFetch(fn) { if (!fp && typeof fn === 'function') fp = fn },
        subscribe(mounts, fn) {
          if (typeof fn !== 'function') return () => {}
          const list = typeof mounts === 'string' ? (mounts ? [mounts] : []) : (Array.isArray(mounts) ? mounts.filter(m => typeof m === 'string' && m) : [])
          if (!list.length) return () => {}
          for (const m of list) {
            let s = subs.get(m)
            if (!s) { s = new Set(); subs.set(m, s) }
            s.add(fn)
          }
          sync()
          return () => {
            for (const m of list) {
              const s = subs.get(m)
              if (s) { s.delete(fn); if (!s.size) subs.delete(m) }
            }
            sync()
          }
        },
      }
      host[key] = hub
      return hub
    }

    function createHubStore(ctx) {
      let version = 0
      const listeners = new Set()
      const emit = () => {
        version += 1
        for (const fn of listeners) { try { fn() } catch {} }
      }
      const subscribe = fn => {
        listeners.add(fn)
        return () => { listeners.delete(fn) }
      }
      const getVersion = () => version

      let state = null
      let statePhase = 'idle'
      let stateError = null
      let stateFetchedAt = 0
      let stateDirty = true
      let stateInflight = null

      let menuMeta = { manualCounts: {}, pinned: [], sticky: [], muted: [], descriptions: {}, descriptionsAvailable: false }
      let menuFetchedAt = 0
      let menuDirty = true
      let menuInflight = null

      const oneShot = new Map()
      const catalogs = new Map()
      const sessionActivities = new Map()
      let lastActiveSessionId = null
      let pendingFocus = null

      const syncMenuFromState = next => {
        if (!next) return
        menuMeta = {
          manualCounts: next.manualCounts,
          pinned: next.pinned,
          sticky: next.sticky,
          muted: next.muted,
          descriptions: next.descriptions,
          descriptionsAvailable: next.descriptionsAvailable,
        }
        menuFetchedAt = Date.now()
        menuDirty = false
      }

      const loadState = (force = false) => {
        if (!force && !stateDirty && state && Date.now() - stateFetchedAt < CACHE_TTL_MS) {
          return Promise.resolve(state)
        }
        if (stateInflight) return stateInflight
        if (!state) {
          statePhase = 'loading'
          stateError = null
          emit()
        }
        stateInflight = fetch(STATE_PATH, { cache: 'no-store', headers: { accept: 'application/json' } })
          .then(res => (res.ok ? res.json() : Promise.reject(new Error(`HTTP ${res.status}`))))
          .then(body => {
            const parsed = normalizeStateBody(body)
            if (!parsed) throw new Error('Invalid state response')
            state = parsed
            statePhase = 'ready'
            stateError = null
            stateFetchedAt = Date.now()
            stateDirty = false
            syncMenuFromState(parsed)
            emit()
            return state
          })
          .catch(err => {
            statePhase = state ? 'ready' : 'error'
            stateError = err?.message ?? 'Load failed'
            stateFetchedAt = Date.now()
            emit()
            return state
          })
          .finally(() => { stateInflight = null })
        return stateInflight
      }

      const loadMenuMeta = () => {
        if (!menuDirty && menuFetchedAt > 0 && Date.now() - menuFetchedAt < CACHE_TTL_MS) {
          return Promise.resolve(menuMeta)
        }
        if (menuInflight) return menuInflight
        menuInflight = fetch(MANUAL_COUNTS_PATH, { cache: 'no-store', headers: { accept: 'application/json' } })
          .then(res => (res.ok ? res.json() : null))
          .then(body => {
            if (body && typeof body === 'object') {
              menuMeta = {
                manualCounts: body.manualCounts && typeof body.manualCounts === 'object' ? body.manualCounts : {},
                pinned: Array.isArray(body.pinned) ? body.pinned : [],
                sticky: Array.isArray(body.sticky) ? body.sticky : [],
                muted: Array.isArray(body.muted) ? body.muted : [],
                descriptions: body.descriptions && typeof body.descriptions === 'object' ? body.descriptions : {},
                descriptionsAvailable: body.descriptionsAvailable === true,
              }
            }
            menuFetchedAt = Date.now()
            menuDirty = false
            return menuMeta
          })
          .catch(() => {
            menuFetchedAt = Date.now()
            return menuMeta
          })
          .finally(() => { menuInflight = null })
        return menuInflight
      }

      const mutate = async op => {
        const res = await fetch(OP_PATH, {
          method: 'POST',
          headers: { accept: 'application/json', 'content-type': 'application/json' },
          body: JSON.stringify(op),
        })
        const body = await res.json().catch(() => null)
        if (!res.ok) throw new Error(body?.message || `HTTP ${res.status}`)
        const parsed = normalizeStateBody(body)
        if (!parsed) throw new Error('Invalid state response')
        state = parsed
        statePhase = 'ready'
        stateError = null
        stateFetchedAt = Date.now()
        stateDirty = false
        syncMenuFromState(parsed)
        emit()
        return parsed
      }

      const loadCatalog = (sessionId, force = false) => {
        if (!sessionId) return Promise.resolve([])
        const prev = catalogs.get(sessionId)
        if (!force && prev?.phase === 'ready' && Date.now() - prev.fetchedAt < 30000) {
          return Promise.resolve(prev.skills)
        }
        if (prev?.inflight) return prev.inflight
        const entry = {
          phase: prev?.skills?.length ? 'ready' : 'loading',
          skills: prev?.skills ?? [],
          error: null,
          fetchedAt: prev?.fetchedAt ?? 0,
          inflight: null,
        }
        const p = ctx.remote.skills.list({ sessionId })
          .then(result => {
            if (!result?.ok) throw new Error(result?.error?.message ?? 'Failed to list skills')
            const skills = Array.isArray(result.value?.skills) ? result.value.skills : []
            catalogs.set(sessionId, { phase: 'ready', skills, error: null, fetchedAt: Date.now(), inflight: null })
            if (catalogs.size > 60) {
              const firstKey = catalogs.keys().next().value
              if (firstKey !== undefined) catalogs.delete(firstKey)
            }
            emit()
            return skills
          })
          .catch(err => {
            catalogs.set(sessionId, {
              phase: entry.skills.length ? 'ready' : 'error',
              skills: entry.skills,
              error: err?.message ?? 'Failed',
              fetchedAt: Date.now(),
              inflight: null,
            })
            emit()
            return entry.skills
          })
        entry.inflight = p
        catalogs.set(sessionId, entry)
        emit()
        return p
      }

      const loadSessionActivity = (sessionId, force = false) => {
        if (!sessionId) return Promise.resolve(null)
        const prev = sessionActivities.get(sessionId)
        if (!force && prev && !prev.dirty && Date.now() - prev.fetchedAt < CACHE_TTL_MS) {
          return Promise.resolve(prev.data)
        }
        if (prev?.inflight) return prev.inflight
        const entry = {
          phase: prev?.data ? 'ready' : 'loading',
          data: prev?.data ?? null,
          fetchedAt: prev?.fetchedAt ?? 0,
          dirty: false,
          inflight: null,
        }
        const p = fetch(`${SESSION_SKILLS_PATH}?sessionId=${encodeURIComponent(sessionId)}`, {
          cache: 'no-store',
          headers: { accept: 'application/json' },
        })
          .then(res => (res.ok ? res.json() : null))
          .then(body => {
            sessionActivities.set(sessionId, {
              phase: 'ready',
              data: body,
              fetchedAt: Date.now(),
              dirty: false,
              inflight: null,
            })
            if (sessionActivities.size > 60) {
              const firstKey = sessionActivities.keys().next().value
              if (firstKey !== undefined) sessionActivities.delete(firstKey)
            }
            emit()
            return body
          })
          .catch(() => {
            sessionActivities.set(sessionId, {
              phase: entry.data ? 'ready' : 'error',
              data: entry.data,
              fetchedAt: Date.now(),
              dirty: false,
              inflight: null,
            })
            emit()
            return entry.data
          })
        entry.inflight = p
        sessionActivities.set(sessionId, entry)
        return p
      }

      const fetchSkillDetail = async (name, sessionId) => {
        const qs = new URLSearchParams({ name })
        if (sessionId) qs.set('sessionId', sessionId)
        const res = await fetch(`${SKILL_DETAIL_PATH}?${qs.toString()}`, {
          cache: 'no-store',
          headers: { accept: 'application/json' },
        })
        const body = await res.json().catch(() => null)
        if (!res.ok) throw new Error(body?.message || `HTTP ${res.status}`)
        return body
      }

      const getOneShot = sessionId => (sessionId ? (oneShot.get(sessionId) ?? []) : [])
      const addOneShot = (sessionId, names) => {
        if (!sessionId) return
        const list = Array.isArray(names) ? names : [names]
        const prev = oneShot.get(sessionId) ?? []
        const next = [...prev]
        let changed = false
        for (const name of list) {
          if (typeof name === 'string' && name && !next.includes(name)) {
            next.push(name)
            changed = true
          }
        }
        if (changed) {
          oneShot.set(sessionId, next)
          emit()
        }
      }
      const removeOneShot = (sessionId, name) => {
        if (!sessionId) return
        const prev = oneShot.get(sessionId)
        if (!prev || !prev.includes(name)) return
        const next = prev.filter(item => item !== name)
        if (next.length === 0) oneShot.delete(sessionId)
        else oneShot.set(sessionId, next)
        emit()
      }
      const clearOneShot = sessionId => {
        if (!sessionId || !oneShot.has(sessionId)) return
        oneShot.delete(sessionId)
        emit()
      }

      const markAllDirty = () => {
        stateDirty = true
        menuDirty = true
        for (const entry of sessionActivities.values()) entry.dirty = true
        emit()
      }

      const markSessionDirty = sessionId => {
        menuDirty = true
        stateDirty = true
        const entry = sessionActivities.get(sessionId)
        if (entry) entry.dirty = true
        emit()
      }

      const rememberSession = sessionId => {
        if (typeof sessionId === 'string' && sessionId) lastActiveSessionId = sessionId
      }

      const getActiveSessionId = () => {
        try {
          const id = ctx.get('sessions')?.activeSessionId?.getSnapshot?.()
          if (typeof id === 'string' && id) return id
        } catch {}
        return lastActiveSessionId
      }

      const insertPromptText = (sessionId, text) => {
        if (!sessionId || !text) return false
        try {
          const actx = ctx.get('sessions')?.scope?.(sessionId)
          const input = actx ? ctx.get('conversation')?.input?.for?.(actx) : null
          if (!input) return false
          const snap = input.state?.getSnapshot?.()
          const existing = typeof snap?.draft === 'string' ? snap.draft : ''
          const next = existing.trim() ? `${existing.trimEnd()}\n${text}` : text
          input.setDraft(next)
          input.focus?.()
          return true
        } catch {
          return false
        }
      }

      const focusSession = sessionId => {
        try {
          ctx.get('layout')?.selectPanel?.(null)
          const actx = sessionId ? ctx.get('sessions')?.scope?.(sessionId) : null
          const input = actx ? ctx.get('conversation')?.input?.for?.(actx) : null
          input?.focus?.()
        } catch {}
      }

      const previewRecipe = (sessionId, recipe) => {
        const catalog = catalogs.get(sessionId)
        if (catalog?.phase !== 'ready' || catalog.error || catalog.inflight) return null
        const available = []
        const missing = []
        for (const name of recipe.skills) {
          if (catalog.skills.some(skill => skill.name === name)) available.push(name)
          else missing.push(name)
        }
        return { available, missing }
      }

      const applyRecipe = (sessionId, recipe) => {
        const sid = sessionId || getActiveSessionId()
        if (!sid || !recipe) return false
        const preview = previewRecipe(sid, recipe)
        if (!preview?.available.length) return false
        const activeSticky = new Set(effectiveSticky(state, sid))
        const toAttach = preview.available.filter(name => !activeSticky.has(name))
        if (toAttach.length > 0) addOneShot(sid, toAttach)
        if (recipe.prompt) insertPromptText(sid, recipe.prompt)
        focusSession(sid)
        return true
      }

      const openHub = (opts, switchPanel = true) => {
        pendingFocus = opts ? { ...opts, seq: Date.now() } : { seq: Date.now() }
        emit()
        if (switchPanel) {
          try {
            ctx.get('layout')?.selectPanel?.(PANEL_ID)
          } catch {}
        }
      }

      const consumePendingFocus = () => {
        const cur = pendingFocus
        pendingFocus = null
        return cur
      }

      const openSkillFile = (sessionId, skillName, path) => {
        const sid = sessionId || getActiveSessionId()
        if (sid && skillName) {
          try {
            const src = ctx.inputTriggers.live?.sources?.find(s => s.trigger === '/' && s.name === SKILL_SOURCE)
            if (typeof src?.openReference === 'function' && src.openReference({ sessionId: sid }, { ref: `/${skillName}` })) {
              return true
            }
          } catch {}
        }
        if (path && sid) {
          try {
            const sr = ctx.get('sidebarRight')
            const norm = String(path).trim().replace(/\\/gu, '/')
            if (sr && typeof sr.openResource === 'function' && (norm.startsWith('/') || /^[A-Za-z]:\//u.test(norm))) {
              sr.openResource(`dsh-resource://file/session/${encodeURIComponent(sid)}/${norm.split('/').map(s => encodeURIComponent(s).replace(/%3A/gi, ':')).join('/')}`)
              return true
            }
          } catch {}
        }
        openHub({ tab: 'library', skillName, sessionId: sid })
        return false
      }

      return {
        subscribe,
        getVersion,
        getState: () => state,
        getStateMeta: () => ({ phase: statePhase, error: stateError }),
        loadState,
        loadMenuMeta,
        mutate,
        getCatalog: sessionId => catalogs.get(sessionId) ?? { phase: 'idle', skills: [], error: null },
        loadCatalog,
        getSessionActivity: sessionId => sessionActivities.get(sessionId) ?? { phase: 'idle', data: null },
        loadSessionActivity,
        fetchSkillDetail,
        getOneShot,
        addOneShot,
        removeOneShot,
        clearOneShot,
        markAllDirty,
        markSessionDirty,
        rememberSession,
        getActiveSessionId,
        insertPromptText,
        focusSession,
        previewRecipe,
        applyRecipe,
        openHub,
        consumePendingFocus,
        openSkillFile,
        STAGE_DEFS,
        STAGE_SKILL_MAP,
        DEFAULT_RECIPES,
        effectiveSticky,
        countOf,
      }
    }

    return {
      inject: ['slots', 'locale', 'remote', 'remote:skills', 'inputTriggers'],
      apply(ctx) {
        for (const [lang, dict] of Object.entries(DICTS)) {
          ctx.effect(() => ctx.locale.register(NS, lang, dict), `cheat-sheet: ${lang}`)
        }
        const t = ctx.locale.bind(NS)
        const store = createHubStore(ctx)
        const cleanups = []
        ctx.effect(() => () => {
          while (cleanups.length) cleanups.pop()?.()
        }, 'cheat-sheet: cleanup')

        const navBus = getPanelNavBus()
        if (navBus) {
          cleanups.push(navBus.subscribe(PANEL_ID, entry => {
            store.openHub(entry?.target ?? null)
            return true
          }))
          const pendingNav = navBus.peek(PANEL_ID)
          if (pendingNav && Date.now() - pendingNav.ts < 15000) {
            store.openHub(pendingNav.target ?? null, false)
          }
        }

        let PageComp = null
        let pagePromise = null
        const pageListeners = new Set()
        const loadPage = () => {
          if (PageComp) return Promise.resolve(PageComp)
          if (!pagePromise) {
            pagePromise = Promise.resolve().then(() => require.async('./client.page.js')).then(mod => {
              if (!PageComp) {
                const built = mod.createPage(ctx, store)
                PageComp = built.Page
                if (typeof built.dispose === 'function') cleanups.push(built.dispose)
              }
              for (const fn of pageListeners) fn()
              return PageComp
            }).catch(err => {
              pagePromise = null
              throw err
            })
          }
          return pagePromise
        }

        function LazyHubPage(props) {
          const [, setTick] = React.useState(0)
          const [err, setErr] = React.useState(null)
          const retry = React.useCallback(() => {
            setErr(null)
            loadPage().catch(e => setErr(e?.message || 'Error'))
          }, [])
          React.useEffect(() => {
            const onReady = () => setTick(n => n + 1)
            pageListeners.add(onReady)
            if (!PageComp) retry()
            return () => { pageListeners.delete(onReady) }
          }, [retry])
          if (PageComp) return h(PageComp, props)
          if (err) return h('div', { className: 'dcs-page-msg', 'data-error': true },
            h('p', { role: 'alert' }, t('loadFailed', { message: err })),
            h(Button, { variant: 'outline', onClick: retry }, t('retryPage')))
          return h('div', { className: 'dcs-page-msg' }, t('loadingPage'))
        }

        const useStoreTick = () => React.useSyncExternalStore(store.subscribe, store.getVersion)

        function SkillToolbarButton(props) {
          useStoreTick()
          const sessionId = props.sessionId ?? null
          const [menuOpen, setMenuOpen] = React.useState(false)
          const [busy, setBusy] = React.useState(false)

          React.useEffect(() => {
            if (!sessionId) return
            store.rememberSession(sessionId)
            void store.loadState()
            void store.loadCatalog(sessionId)
          }, [sessionId])

          if (!sessionId) return null
          const state = store.getState()
          const catalog = store.getCatalog(sessionId)
          const skills = catalog.skills ?? []
          const skillSet = new Set(skills.map(s => s.name))
          const muted = new Set(state?.muted ?? [])
          const globalSticky = state?.sticky ?? []
          const override = state?.sessionSticky?.[sessionId] ?? { on: [], off: [] }
          const pausedSet = new Set(override.off ?? [])
          const sessionOnSet = new Set(override.on ?? [])
          const activeStickyList = effectiveSticky(state, sessionId)
            .filter(name => skillSet.size === 0 || skillSet.has(name))
          const activeStickySet = new Set(activeStickyList)
          const oneShotList = store.getOneShot(sessionId)

          const toggleSessionSticky = async (name, nextActive) => {
            if (busy) return
            setBusy(true)
            try {
              await store.mutate({ action: 'session_sticky', sessionId, name, active: nextActive })
            } catch {} finally {
              setBusy(false)
            }
          }

          const stickyToggleCandidates = [...new Set([
            ...globalSticky,
            ...sessionOnSet,
            ...(state?.pinned ?? []),
          ])].filter(name => !muted.has(name) && (skillSet.size === 0 || skillSet.has(name))).slice(0, 6)

          const availableRecipes = [
            ...(state?.recipes ?? []).map(r => ({ ...r, label: r.title })),
            ...DEFAULT_RECIPES.map(r => ({ ...r, label: t(r.titleKey) })),
          ].map(r => ({ ...r, preview: store.previewRecipe(sessionId, r) }))
            .filter(r => r.preview?.available.length).slice(0, 5)

          const menuItems = []
          if (stickyToggleCandidates.length > 0) {
            menuItems.push({ type: 'label', id: 'grp-sticky', text: t('menuStickyGroup') })
            for (const name of stickyToggleCandidates) {
              const isOn = activeStickySet.has(name)
              const isPaused = !isOn && pausedSet.has(name)
              const statusTxt = isOn ? t('menuStickyOn') : isPaused ? t('menuStickyPaused') : ''
              menuItems.push({
                id: `sticky:${name}`,
                disabled: busy,
                icon: isOn
                  ? h('span', { className: 'dcs-mi-check is-on', 'aria-hidden': true }, h(IconCheckOutlineRegular, { size: 10 }))
                  : h('span', { className: 'dcs-mi-check', 'aria-hidden': true }),
                label: h('span', { className: `dcs-mi-row${isOn ? ' is-on' : ''}` },
                  h('span', { className: 'dcs-mi-mono', title: `/${name}` }, `/${name}`),
                  statusTxt ? h('span', { className: `dcs-mi-meta${isOn ? ' is-on' : ''}`, title: statusTxt }, statusTxt) : null),
              })
            }
          }
          if (availableRecipes.length > 0) {
            if (menuItems.length > 0) menuItems.push({ type: 'separator', id: 'sep-rec' })
            menuItems.push({ type: 'label', id: 'grp-recipes', text: t('menuRecipesGroup') })
            for (const recipe of availableRecipes) {
              const { available, missing } = recipe.preview
              const meta = missing.length
                ? t('menuSkip', { names: missing.map(s => `/${s}`).join(' ') })
                : available.map(s => `/${s}`).join(' ')
              menuItems.push({
                id: `recipe:${recipe.id}`,
                icon: h(IconRightUpOutlineRegular, { size: 14 }),
                label: h('span', { className: 'dcs-mi-row' },
                  h('span', { className: 'dcs-mi-txt', title: recipe.label }, recipe.label),
                  h('span', { className: `dcs-mi-meta dcs-mi-mono${missing.length ? ' is-skip' : ''}`, title: meta }, meta)),
              })
            }
          }

          const footerItems = [{
            id: 'open-hub',
            icon: h(IconSkillOutlineRegular, { size: 14 }),
            label: t('menuOpenHub'),
          }]

          const onMenuSelect = id => {
            setMenuOpen(false)
            if (id === 'open-hub') {
              store.openHub({ sessionId })
              return
            }
            if (id.startsWith('sticky:')) {
              const name = id.slice(7)
              void toggleSessionSticky(name, !activeStickySet.has(name))
              return
            }
            if (id.startsWith('recipe:')) {
              const rid = id.slice(7)
              const recipe = availableRecipes.find(r => r.id === rid)
              if (recipe) store.applyRecipe(sessionId, recipe)
            }
          }

          const activeCount = activeStickyList.length + oneShotList.length
          const triggerLabel = h(React.Fragment, null,
            h('span', { className: 'dcs-trigger-label' }, t('menuBtn')),
            activeCount > 0 ? h('span', { className: 'dcs-trigger-badge' }, activeCount) : null)

          const btnEl = Button
            ? h(Button, {
              variant: 'ghost',
              size: 'sm',
              className: `dcs-trigger${activeCount > 0 ? ' has-active' : ''}`,
              icon: h(IconSkillOutlineRegular, { size: 14 }),
              'aria-label': t('menuTip'),
              'aria-haspopup': 'menu',
              'aria-expanded': menuOpen,
              onMouseDown: e => e.preventDefault(),
              onClick: () => setMenuOpen(v => !v),
            }, triggerLabel)
            : h('button', {
              type: 'button',
              className: `dcs-trigger${activeCount > 0 ? ' has-active' : ''}`,
              'aria-label': t('menuTip'),
              'aria-haspopup': 'menu',
              'aria-expanded': menuOpen,
              onMouseDown: e => e.preventDefault(),
              onClick: () => setMenuOpen(v => !v),
            }, h(IconSkillOutlineRegular, { size: 14 }), triggerLabel)

          const wrappedBtn = Tooltip && !menuOpen
            ? h(Tooltip, { label: t('menuTip'), side: 'top', portal: true }, btnEl)
            : btnEl

          return Menu
            ? h(Menu, {
              open: menuOpen,
              onClose: () => setMenuOpen(false),
              anchor: wrappedBtn,
              items: menuItems,
              footer: footerItems,
              onSelect: onMenuSelect,
              side: 'top',
              align: 'start',
              portal: true,
              autoFocus: true,
              maxVisibleRows: 12,
            })
            : wrappedBtn
        }

        function SkillDock(props) {
          useStoreTick()
          const sessionId = props.sessionId ?? props.session?.sessionId ?? null
          const [busy, setBusy] = React.useState(false)
          const draft = typeof props.input?.draft === 'string' ? props.input.draft : ''

          React.useEffect(() => {
            if (!sessionId) return
            store.rememberSession(sessionId)
            void store.loadState()
            void store.loadCatalog(sessionId)
          }, [sessionId])

          if (!sessionId) return null
          const state = store.getState()
          const catalog = store.getCatalog(sessionId)
          const skills = catalog.skills ?? []
          const skillSet = new Set(skills.map(s => s.name))
          const descriptions = state?.descriptions ?? {}
          const muted = new Set(state?.muted ?? [])
          const globalSticky = state?.sticky ?? []
          const override = state?.sessionSticky?.[sessionId] ?? { on: [], off: [] }
          const pausedSet = new Set(override.off ?? [])
          const sessionOnSet = new Set(override.on ?? [])
          const activeStickyList = effectiveSticky(state, sessionId)
          const activeStickySet = new Set(activeStickyList)
          const oneShotList = store.getOneShot(sessionId)
          const oneShotSet = new Set(oneShotList)
          const draftTokens = extractExplicitTokens(draft)

          const stickyChips = []
          for (const name of globalSticky) {
            if (skillSet.size > 0 && !skillSet.has(name)) continue
            stickyChips.push({ name, scope: 'global', paused: pausedSet.has(name) })
          }
          for (const name of sessionOnSet) {
            if (globalSticky.includes(name)) continue
            if (skillSet.size > 0 && !skillSet.has(name)) continue
            stickyChips.push({ name, scope: 'session', paused: false })
          }

          const excludeSuggest = new Set([
            ...activeStickySet,
            ...oneShotSet,
            ...draftTokens,
            ...muted,
          ])
          const suggestions = matchDraftSuggestions(draft, skills, excludeSuggest, descriptions)

          if (stickyChips.length === 0 && oneShotList.length === 0 && suggestions.length === 0) {
            return null
          }

          const toggleSessionSticky = async (name, nextActive) => {
            if (busy) return
            setBusy(true)
            try {
              await store.mutate({ action: 'session_sticky', sessionId, name, active: nextActive })
            } catch {} finally {
              setBusy(false)
            }
          }

          const wrapTip = (label, el) => (Tooltip && label ? h(Tooltip, { label, side: 'top', portal: true }, el) : el)
          const hubBtn = wrapTip(t('menuOpenHub'), h('button', {
            type: 'button',
            className: 'dcs-dock-more',
            'aria-label': t('menuOpenHub'),
            onClick: () => store.openHub({ sessionId }),
          }, h('span', { className: 'dcs-dock-more-lbl' }, t('dockOpenHub')), h(IconChevronRightOutlineRegular, { size: 12 })))

          return h('div', { className: 'dcs-dock', role: 'toolbar', 'aria-label': t('dockAria') },
            h('span', { className: 'dcs-dock-lead', 'aria-hidden': true }, h(IconSkillOutlineRegular, { size: 14 })),
            h('div', { className: 'dcs-dock-scroll' },
              stickyChips.map(chip => {
                const tip = chip.paused
                  ? t('stickyPausedTip', { name: chip.name })
                  : chip.scope === 'session'
                    ? t('stickySessionTip', { name: chip.name })
                    : t('stickyOnTip', { name: chip.name })
                return wrapTip(tip, h('button', {
                  key: `st:${chip.name}`,
                  type: 'button',
                  className: `dcs-chip dcs-chip-sticky${chip.paused ? ' is-paused' : ''}`,
                  'aria-pressed': !chip.paused,
                  disabled: busy,
                  onClick: () => { void toggleSessionSticky(chip.name, chip.paused) },
                },
                h('span', { className: 'dcs-chip-dot', 'aria-hidden': true }),
                h('span', { className: 'dcs-chip-name' }, `/${chip.name}`)))
              }),
              oneShotList.map(name => wrapTip(t('oneShotTip', { name }), h('button', {
                key: `os:${name}`,
                type: 'button',
                className: 'dcs-chip dcs-chip-oneshot',
                onClick: () => store.removeOneShot(sessionId, name),
              },
              h('span', { className: 'dcs-chip-name' }, `/${name}`),
              h(IconCloseOutlineRegular, { size: 11 })))),
              suggestions.map(item => wrapTip(
                item.summary ? `${t('suggestTip', { name: item.name })} · ${item.summary}` : t('suggestTip', { name: item.name }),
                h('button', {
                  key: `sg:${item.name}`,
                  type: 'button',
                  className: 'dcs-chip dcs-chip-suggest',
                  onClick: () => store.addOneShot(sessionId, item.name),
                },
                h(IconSparkleRegular, { size: 11 }),
                h('span', { className: 'dcs-chip-name' }, `/${item.name}`)),
              ))),
            h('div', { className: 'dcs-dock-end' }, hubBtn))
        }

        function SessionPanelSection(props) {
          useStoreTick()
          const sessionId = props.sessionId
          const [expanded, setExpanded] = React.useState(false)
          const running = typeof props.useSessionStatus === 'function'
            ? props.useSessionStatus(statuses => Boolean(statuses?.get?.(sessionId)?.running))
            : false
          const prevRunning = React.useRef(running)

          React.useEffect(() => {
            if (!sessionId) return
            void store.loadState()
            void store.loadSessionActivity(sessionId)
            void store.loadCatalog(sessionId)
          }, [sessionId])

          React.useEffect(() => {
            if (prevRunning.current && !running && sessionId) {
              store.markSessionDirty(sessionId)
              void store.loadSessionActivity(sessionId, true)
            }
            prevRunning.current = running
          }, [running, sessionId])

          if (!sessionId) return null
          const state = store.getState()
          const activity = store.getSessionActivity(sessionId)
          const catalog = store.getCatalog(sessionId)
          const skillMap = new Map((catalog.skills ?? []).map(s => [s.name, s]))
          const descriptions = state?.descriptions ?? {}
          const stickyNames = effectiveSticky(state, sessionId)
          const events = activity.data?.events ?? []

          const rows = []
          for (const name of stickyNames) {
            rows.push({
              key: `sticky:${name}`,
              name,
              kind: 'sticky',
              detail: [t('sessionStickyTag'), descriptions[name] || skillMap.get(name)?.description || ''].filter(Boolean).join(' · '),
            })
          }
          for (const ev of events) {
            rows.push({
              key: `ev:${ev.name}:${ev.mode}`,
              name: ev.name,
              kind: ev.mode,
              count: ev.count,
              detail: [
                t(ev.mode === 'manual' ? 'sessionManual' : 'sessionAuto'),
                t('sessionCount', { n: ev.count }),
                descriptions[ev.name] || skillMap.get(ev.name)?.description || '',
              ].filter(Boolean).join(' · '),
            })
          }

          if (rows.length === 0) return null
          const foldable = rows.length > PANEL_FOLD_LIMIT + 1
          const visibleRows = foldable && !expanded ? rows.slice(0, PANEL_FOLD_LIMIT) : rows
          const hiddenCount = rows.length - visibleRows.length

          const openRow = name => {
            const sk = skillMap.get(name)
            store.openSkillFile(sessionId, name, sk?.path)
            props.dismissOverlay?.()
          }

          const listEl = h('ul', { className: 'dcs-sp-list' },
            visibleRows.map(row => {
              const dotCls = row.kind === 'sticky' ? 'is-sticky' : row.kind === 'manual' ? 'is-manual' : 'is-auto'
              const mainBtn = h('button', {
                type: 'button',
                className: 'dcs-sp-row',
                onClick: () => openRow(row.name),
              },
              h('span', { className: 'dcs-sp-icon', 'data-row-part': 'icon', 'aria-hidden': true },
                h('span', { className: `dcs-sp-dot ${dotCls}` })),
              h('span', { className: 'dcs-sp-lines', 'data-row-part': 'lines' },
                h('span', { className: 'dcs-sp-title', title: `/${row.name}` }, `/${row.name}`),
                row.detail ? h('span', { className: 'dcs-sp-detail' }, row.detail) : null))
              const hoverContent = descriptions[row.name] || skillMap.get(row.name)?.description
                ? h('div', { className: 'dcs-sp-tip' },
                  h('div', { className: 'dcs-sp-tip-name' }, `/${row.name}`),
                  h('div', { className: 'dcs-sp-tip-desc' }, descriptions[row.name] || skillMap.get(row.name)?.description))
                : null
              const rowEl = HoverCard && hoverContent
                ? h(HoverCard, {
                  grouped: true,
                  side: 'start',
                  gap: 16,
                  surface: 'theme',
                  anchor: mainBtn,
                  content: hoverContent,
                })
                : mainBtn
              return h('li', { key: row.key, className: 'dcs-sp-item' },
                rowEl,
                h('button', {
                  type: 'button',
                  className: 'dcs-sp-act',
                  'aria-label': t('sessionInspect'),
                  title: t('sessionInspect'),
                  onClick: e => {
                    e.stopPropagation()
                    store.openHub({ tab: 'library', skillName: row.name, sessionId })
                    props.dismissOverlay?.()
                  },
                }, h(IconEyeOutlineRegular, { size: 13 })))
            }))

          return h('div', { className: 'dcs-sp', 'data-cheat-sheet-section': '' },
            HoverCardGroup ? h(HoverCardGroup, null, listEl) : listEl,
            foldable
              ? h('button', {
                type: 'button',
                className: 'dcs-sp-fold',
                onClick: () => setExpanded(v => !v),
              }, expanded ? t('sessionShowLess') : t('sessionShowMore', { n: hiddenCount }))
              : null)
        }

        function SessionPanelActions(props) {
          const btn = h('button', {
            type: 'button',
            className: 'dcs-sp-head-btn',
            'aria-label': t('sessionOpenHub'),
            onClick: e => {
              e.stopPropagation()
              store.openHub({ tab: 'session', sessionId: props.sessionId })
              props.dismissOverlay?.()
            },
          }, h(IconChevronRightOutlineRegular, { size: 14 }))
          return Tooltip ? h(Tooltip, { label: t('sessionOpenHub'), side: 'top', portal: true }, btn) : btn
        }

        function CheatSheetToolRow({ phase, block, inspect, useDisclosure, t: tr }) {
          const { expanded, toggle } = useDisclosure()
          const settled = phase === 'result' && block && 'kind' in block
          const call = settled ? block.call : block
          let args = {}
          try {
            const parsed = JSON.parse(call?.argsRaw ?? '{}')
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) args = parsed
          } catch {}
          const text = settled && Array.isArray(block.content)
            ? block.content.filter(item => item.type === 'text').map(item => item.text).join('\n') : ''
          let payload = null
          if (text) { try { payload = JSON.parse(text) } catch {} }
          const state = phase === 'preparing' ? 'preparing'
            : !settled ? 'running'
              : block.error?.code === 'interrupted' ? 'stopped'
                : block.isError ? 'error' : 'ok'
          const running = state === 'preparing' || state === 'running'
          let detail = ''
          if (state === 'stopped') detail = tr('tvStopped')
          else if (state === 'error') detail = text.split('\n')[0] || ''
          else if (typeof args.name === 'string' && args.name) {
            const suffix = typeof args.pinned === 'boolean' ? tr(args.pinned ? 'tvPinned' : 'tvUnpinned')
              : typeof args.sticky === 'boolean' ? tr(args.sticky ? 'tvStickyOn' : 'tvStickyOff')
                : typeof args.muted === 'boolean' ? tr(args.muted ? 'tvMuted' : 'tvUnmuted')
                  : ''
            detail = suffix ? `${args.name} · ${suffix}` : args.name
          } else if (Array.isArray(payload?.pinned)) {
            detail = [['pinned', 'tvPinsCount'], ['sticky', 'tvStickyCount'], ['muted', 'tvMuteCount'], ['recipes', 'tvRecipeCount']]
              .filter(([key]) => Array.isArray(payload[key]))
              .map(([key, label]) => tr(label, { n: payload[key].length })).join(' · ')
          }
          const summary = detail
          const inputText = Object.keys(args).length > 0 ? JSON.stringify(args, null, 2) : ''
          const outputText = payload !== null ? JSON.stringify(payload, null, 2) : text
          const expandable = state !== 'preparing' && Boolean(inputText || outputText)
          const open = expanded && expandable
          return h('div', { className: 'dcs-tv', 'data-inspect-scope': '', 'data-tool': 'cheat_sheet', 'data-state': state },
            h(DisclosureRow, {
              rowClassName: 'dcs-tv-row',
              icon: h(IconSkillOutlineRegular, { size: 14 }),
              title: tr('title'),
              running,
              open,
              expandable,
              expandOnRowClick: true,
              keepContentWhenOpen: true,
              onToggle: toggle,
              collapsedContent: state === 'preparing' || !summary ? null : h(React.Fragment, null,
                h('span', { className: 'dcs-tv-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
                h('span', { className: `dcs-tv-summary${state === 'error' ? ' is-err' : state === 'stopped' ? ' is-stop' : ''}`, title: summary },
                  h(TextShimmer, null, summary))),
            },
            open ? h('div', { className: 'dcs-tv-body' },
              h('div', { className: 'dcs-tv-io' },
                inputText ? h('div', { className: 'dcs-tv-io-sec' },
                  h('span', { className: 'dcs-tv-io-label' }, tr('tvInput')),
                  h('span', { className: 'dcs-tv-io-text' }, inputText)) : null,
                inputText && outputText ? h('span', { className: 'dcs-tv-io-div', 'aria-hidden': true }) : null,
                outputText ? h('div', { className: 'dcs-tv-io-sec' },
                  h('span', { className: 'dcs-tv-io-label' }, tr('tvOutput')),
                  h('span', { className: 'dcs-tv-io-text', 'data-error': state === 'error' || undefined }, outputText)) : null),
              inspect ? h(InspectButton, { label: tr('tvInspect'), onClick: inspect }) : null) : null))
        }

        ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
          name: 'tool.call.toolview', key: 'cheat_sheet', locale: NS, priority: -10,
        }, CheatSheetToolRow))

        ctx.slots.inject('conversation.input.left', () => ctx.slots.register({
          name: 'conversation.input.left', id: PANEL_ID, order: 80, locale: NS,
        }, SkillToolbarButton))

        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
          name: 'conversation.input.dock', id: PANEL_ID, order: 25, locale: NS,
        }, SkillDock))

        ctx.slots.inject('conversation.session.panel.section', function* () {
          yield ctx.slots.register({
            name: 'conversation.session.panel.section',
            id: PANEL_ID,
            order: 155,
            locale: NS,
            label: () => t('sessionPanelTitle'),
          }, SessionPanelSection)
          yield ctx.slots.register({
            name: 'conversation.session.panel.section.actions',
            key: PANEL_ID,
            locale: NS,
          }, SessionPanelActions)
        })

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: PANEL_ID, locale: NS,
        }, LazyHubPage))

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist', id: PANEL_ID, order: 42, locale: NS, label: () => t('panel'),
        }, ({ size }) => h(IconSkillOutlineRegular, { size: size ?? 16 })))

        ctx.effect(() => {
          if (typeof window === 'undefined' || typeof document === 'undefined') return undefined
          const onWake = () => {
            if (!document.hidden) store.markAllDirty()
          }
          window.addEventListener('focus', onWake)
          document.addEventListener('visibilitychange', onWake)
          const unsubFs = getDshFsEventsBus()?.subscribe('prefs-cheat-sheet', () => {
            store.markAllDirty()
            void store.loadState(true)
          }) ?? null
          return () => {
            unsubFs?.()
            window.removeEventListener('focus', onWake)
            document.removeEventListener('visibilitychange', onWake)
          }
        }, 'cheat-sheet: wake & fs events')

        // external: Wrap conversation.sendSession to auto-prepend active sticky and one-shot skills cleanly on send.
        ctx.effect(() => {
          let patched = null
          const tryPatchSend = () => {
            if (patched) return true
            const conv = ctx.get('conversation')
            if (!conv || typeof conv.sendSession !== 'function') return false
            const originalSend = conv.sendSession
            conv.sendSession = function (session, text, attachmentIds, mode, signal, accept) {
              const sid = session?.sessionId ?? null
              const state = store.getState()
              const stickyList = effectiveSticky(state, sid)
              const oneShotList = store.getOneShot(sid)
              const catalog = store.getCatalog(sid)
              const catalogSet = catalog.phase === 'ready' ? new Set(catalog.skills.map(s => s.name)) : null
              const finalText = buildSendText(text, stickyList, oneShotList, catalogSet)
              const res = originalSend.call(this, session, finalText, attachmentIds, mode, signal, accept)
              if (res && typeof res.then === 'function') {
                return res.then(outcome => {
                  if (outcome?.kind === 'success' && sid) {
                    if (oneShotList.length > 0) store.clearOneShot(sid)
                    store.markSessionDirty(sid)
                  }
                  return outcome
                })
              }
              return res
            }
            patched = { conv, originalSend }
            return true
          }
          let tries = 0
          const timer = tryPatchSend() ? null : setInterval(() => {
            if (typeof document !== 'undefined' && document.hidden) return
            if (tryPatchSend() || ++tries >= SKILL_PATCH_MAX_RETRIES) clearInterval(timer)
          }, SKILL_PATCH_RETRY_MS)
          return () => {
            if (timer) clearInterval(timer)
            if (patched) {
              patched.conv.sendSession = patched.originalSend
              patched = null
            }
          }
        }, 'cheat-sheet: sticky send hook')

        // external: The host skill trigger can register after this plugin.
        ctx.effect(() => {
          let patched = null
          const tryPatch = () => {
            if (patched) return true
            const src = ctx.inputTriggers.live?.sources?.find(s => s.trigger === '/' && s.name === SKILL_SOURCE)
            if (!src) return false
            const originalCandidates = src.candidates
            const originalOnPick = src.onPick
            src.candidates = async function (session, req) {
              const query = req?.query ?? ''
              const [rows, meta] = await Promise.all([
                originalCandidates.call(this, session, req),
                store.loadMenuMeta(),
              ])
              if (req?.signal?.aborted || !Array.isArray(rows)) return rows
              let combined = rows
              const trimmed = query.trim().toLowerCase()
              if (trimmed && meta?.descriptions && Object.keys(meta.descriptions).length > 0) {
                const existingNames = new Set(rows.map(r => r?.name))
                const terms = trimmed.split(/\s+/u).filter(Boolean)
                const hasNonAscii = /[^\x20-\x7e]/u.test(trimmed)
                if (hasNonAscii || rows.length < 8) {
                  try {
                    const allRows = await originalCandidates.call(this, session, { ...req, query: '' })
                    if (!req?.signal?.aborted && Array.isArray(allRows)) {
                      const extras = allRows.filter(row => {
                        if (!row?.name || existingNames.has(row.name)) return false
                        const hay = `${row.name} ${meta.descriptions[row.name] ?? ''} ${row.description ?? ''}`.toLowerCase()
                        return terms.every(term => hay.includes(term))
                      })
                      if (extras.length > 0) combined = [...rows, ...extras]
                    }
                  } catch {}
                }
              }
              return sortSkillCandidates(combined, query, meta)
                .map(row => enrichCandidateDescription(row, meta, t))
            }
            if (typeof originalOnPick === 'function') {
              src.onPick = function (...args) {
                store.markAllDirty()
                return originalOnPick.apply(this, args)
              }
            }
            patched = { src, originalCandidates, originalOnPick }
            return true
          }
          let tries = 0
          const timer = tryPatch() ? null : setInterval(() => {
            if (typeof document !== 'undefined' && document.hidden) return
            if (tryPatch() || ++tries >= SKILL_PATCH_MAX_RETRIES) clearInterval(timer)
          }, SKILL_PATCH_RETRY_MS)
          return () => {
            if (timer) clearInterval(timer)
            if (patched) {
              patched.src.candidates = patched.originalCandidates
              if (typeof patched.originalOnPick === 'function') patched.src.onPick = patched.originalOnPick
              patched = null
            }
          }
        }, 'cheat-sheet: / skill order')
      },
      _internal: { sortSkillCandidates, buildSendText, matchDraftSuggestions, effectiveSticky },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.dcs-trigger.dcs-trigger{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:5px;height:28px;padding:0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:13px;line-height:20px;font-weight:500;white-space:nowrap;cursor:pointer;transition:background-color .15s,color .15s}
.dcs-trigger.has-active{color:var(--dsw-alias-state-business-primary)}
.dcs-trigger-badge{display:inline-flex;align-items:center;justify-content:center;flex:none;min-width:16px;height:16px;padding:0 5px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary);font-size:11px;line-height:16px;font-weight:600;font-variant-numeric:tabular-nums}
.dcs-mi-row{display:flex;align-items:center;justify-content:space-between;gap:14px;min-width:210px;max-width:300px;width:100%}
.dcs-mi-row.is-on .dcs-mi-mono{color:var(--dsw-alias-label-primary);font-weight:500}
.dcs-mi-txt{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dcs-mi-mono{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dcs-mi-meta{flex:0 1 auto;min-width:0;max-width:155px;margin-left:auto;overflow:hidden;text-overflow:ellipsis;font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.dcs-mi-meta.is-skip{white-space:normal;overflow-wrap:anywhere;color:var(--dsw-alias-state-warn-primary)}
.dcs-mi-meta.is-on{padding:1px 6px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary);font-weight:500}
.dcs-mi-check{display:inline-flex;align-items:center;justify-content:center;width:14px;height:14px;box-sizing:border-box;border-radius:var(--dsw-radius-xs,4px);border:1px solid var(--dsw-alias-border-l4);background:transparent;color:var(--dsw-alias-label-on-color)}
.dcs-mi-check.is-on{border-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-state-business-primary)}
.dcs-mi-check svg{width:10px;height:10px}
.dcs-dock{container-type:inline-size;box-sizing:border-box;flex:none;display:flex;align-items:center;gap:6px;margin:0 auto;width:calc(100% - 2 * var(--dsh-composer-side-clearance,16px) - 4 * var(--dsh-composer-dock-inset,8px));max-width:calc(var(--dsh-composer-card-max-width,760px) - 4 * var(--dsh-composer-dock-inset,8px));padding:5px 8px 5px 10px;border:0;border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-layer-1));--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-panel);font-size:12px;line-height:18px}
.dcs-dock-lead{flex:none;display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;color:var(--dsw-alias-label-tertiary)}
.dcs-dock-scroll{display:flex;align-items:center;gap:5px;flex:1 1 auto;min-width:0;overflow-x:auto;scrollbar-width:none}
.dcs-dock-scroll::-webkit-scrollbar{display:none}
.dcs-dock-end{flex:none;display:flex;align-items:center}
.dcs-chip{box-sizing:border-box;flex:none;display:inline-flex;align-items:center;gap:4px;height:22px;padding:0 7px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:16px;cursor:pointer;white-space:nowrap;transition:background-color .15s,border-color .15s,color .15s}
.dcs-chip-name{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:11.5px;font-weight:500}
.dcs-chip-dot{flex:none;width:6px;height:6px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-state-business-primary)}
.dcs-chip-sticky{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 26%,transparent);background:var(--dsw-alias-state-business-tertiary);color:var(--dsw-alias-state-business-primary)}
.dcs-chip-sticky.is-paused{border-color:var(--dsw-alias-border-l2);border-style:dashed;background:transparent;color:var(--dsw-alias-label-tertiary)}
.dcs-chip-sticky.is-paused .dcs-chip-dot{background:var(--dsw-alias-label-tertiary)}
.dcs-chip-oneshot{border-color:var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.dcs-chip-suggest{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 34%,transparent);border-style:dashed;background:transparent;color:var(--dsw-alias-state-business-primary)}
.dcs-dock-more{box-sizing:border-box;display:inline-flex;align-items:center;gap:2px;height:22px;padding:0 6px;border:0;border-radius:var(--dsw-radius-sm,6px);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:11.5px;cursor:pointer;white-space:nowrap;transition:background-color .15s,color .15s}
.dcs-trigger:focus-visible,.dcs-chip:focus-visible,.dcs-dock-more:focus-visible,.dcs-sp-row:focus-visible,.dcs-sp-act:focus-visible,.dcs-sp-fold:focus-visible,.dcs-sp-head-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
@media(hover:hover){.dcs-trigger:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.dcs-trigger.has-active:hover{color:var(--dsw-alias-state-business-primary)}.dcs-chip-sticky.is-paused:hover,.dcs-dock-more:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.dcs-chip-sticky:not(.is-paused):hover{background:var(--dsw-alias-interactive-bg-hover-accent,var(--dsw-alias-state-business-tertiary))}.dcs-chip-oneshot:hover{background:var(--dsw-alias-interactive-bg-hover-danger);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 40%,transparent);color:var(--dsw-alias-state-error-primary)}.dcs-chip-suggest:hover{background:var(--dsw-alias-state-business-tertiary)}.dcs-sp-item:hover{background:var(--dsw-alias-interactive-bg-hover)}.dcs-sp-item:hover .dcs-sp-act,.dcs-sp-item:focus-within .dcs-sp-act{opacity:1}.dcs-sp-act:hover,.dcs-sp-head-btn:hover,.dcs-sp-fold:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
[data-composer-compact] .dcs-trigger.dcs-trigger{width:28px;padding:0}
[data-composer-compact] .dcs-trigger-label,[data-composer-compact] .dcs-trigger-badge{display:none}
@media(max-width:768px){.dcs-trigger.dcs-trigger{width:28px;padding:0}.dcs-trigger-label,.dcs-trigger-badge{display:none}.dcs-dock{background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base))}.dcs-dock-more-lbl{display:none}}
@container (max-width:460px){.dcs-trigger.dcs-trigger{width:28px;padding:0}.dcs-trigger-label,.dcs-trigger-badge{display:none}.dcs-dock-more-lbl{display:none}}
@media(pointer:coarse){.dcs-trigger.dcs-trigger{width:auto;height:auto;min-height:32px;min-width:32px}.dcs-dock{padding:4px 8px;background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base))}.dcs-chip{min-height:28px;padding:0 9px}.dcs-dock-more{min-height:32px;min-width:32px;justify-content:center}.dcs-sp-act{opacity:1;min-width:36px;min-height:36px}}
.dcs-sp{display:flex;flex-direction:column;gap:2px}
.dcs-sp-list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:1px}
.dcs-sp-item{display:flex;align-items:center;gap:4px;border-radius:var(--dsw-radius-sm,8px);min-width:0}
.dcs-sp-row{flex:1 1 auto;min-width:0;display:grid;grid-template-columns:16px minmax(0,1fr);align-items:start;column-gap:8px;padding:5px 6px;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-primary);font:inherit;text-align:left;cursor:pointer}
.dcs-sp-icon{width:16px;height:16px;display:inline-flex;align-items:center;justify-content:center;margin-top:2px}
.dcs-sp-dot{width:7px;height:7px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-label-tertiary)}
.dcs-sp-dot.is-sticky{background:var(--dsw-alias-state-business-primary)}
.dcs-sp-dot.is-manual{background:var(--dsw-alias-label-primary)}
.dcs-sp-dot.is-auto{background:var(--dsw-alias-label-tertiary)}
.dcs-sp-lines{display:flex;flex-direction:column;min-width:0;gap:1px}
.dcs-sp-title{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:12.5px;font-weight:500;line-height:18px;color:var(--dsw-alias-label-primary)}
.dcs-sp-detail{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11.5px;line-height:16px;color:var(--dsw-alias-label-secondary)}
.dcs-sp-act{flex:none;display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;margin-right:4px;border:0;border-radius:var(--dsw-radius-xs,6px);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer;opacity:0;transition:opacity .12s,background-color .12s,color .12s}
.dcs-sp-fold{align-self:flex-start;margin:2px 0 0 24px;padding:2px 6px;border:0;border-radius:var(--dsw-radius-xs,6px);background:transparent;color:var(--dsw-alias-label-tertiary);font:inherit;font-size:11.5px;cursor:pointer}
.dcs-sp-head-btn{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border:0;border-radius:var(--dsw-radius-xs,6px);background:transparent;color:var(--dsw-alias-label-tertiary);cursor:pointer}
.dcs-sp-tip{display:flex;flex-direction:column;gap:4px;min-width:0;max-width:260px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary)}
.dcs-sp-tip-name{font-family:var(--ds-font-family-code,ui-monospace,SFMono-Regular,Menlo,monospace);font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.dcs-sp-tip-desc{color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.dcs-page-msg{padding:40px 24px;text-align:center;color:var(--dsw-alias-label-secondary);font-size:13px}
.dcs-page-msg[data-error]{color:var(--dsw-alias-state-error-primary)}
.dcs-tv{display:flex;flex-direction:column}
.dcs-tv-row{min-width:0}
.dcs-tv-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}
.dcs-tv-summary{flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.dcs-tv-summary.is-err{color:var(--dsw-alias-state-error-primary)}
.dcs-tv-summary.is-stop{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.dcs-tv-body{display:flex;flex-direction:column;min-width:0}
.dcs-tv-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}
.dcs-tv-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto;overscroll-behavior:contain}
.dcs-tv-io-sec::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-sm)}
.dcs-tv-io-sec::-webkit-scrollbar-track{margin:6px 0}
.dcs-tv-io-div{grid-column:1/-1;height:.5px;background:var(--dsw-alias-border-l2)}
.dcs-tv-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}
.dcs-tv-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}
.dcs-tv-io-text[data-error]{color:var(--dsw-alias-state-error-primary)}
@media (prefers-reduced-motion:reduce){.dcs-trigger,.dcs-chip,.dcs-dock-more,.dcs-sp-act{transition:none}}
` },
    },
  }),
})
