window.__ModuleLoader__.load({
  id: 'dsh-prompt-optimizer',
  factory(require) {
    const React = require('react')
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const {
      Button,
      DiffBlock,
      Menu,
      Modal,
      Tooltip,
      focusWithoutRing,
      writeClipboard,
      IconSparkleRegular,
      IconChevronDownOutlineRegular,
      IconCloseOutlineRegular,
      IconCompareSplitOutlineRegular,
      IconCopyOutlineRegular,
      IconCheckOutlineRegular,
      IconRefreshOutlineRegular,
      IconSettingsOutlineRegular,
      IconPlusOutlineRegular,
      IconEditOutlineRegular,
      IconStopFillRegular,
    } = prim

    const h = React.createElement
    const NS = 'promptOptimizer'
    const OP_PATH = '/prompt-optimizer/op'
    const MAX_CACHED_SESSIONS = 32

    const EN = {
      title: 'Prompt Optimizer',
      settingsTitle: 'Prompt Optimizer',
      trigger: 'Optimize prompt',
      triggerSelection: 'Optimize selected text',
      triggerEmpty: 'Type a prompt to optimize (Ctrl/Cmd+Shift+E)',
      triggerBusy: 'Optimizing… click to stop',
      chooseMode: 'Choose optimization mode',
      modeMenuLabel: 'Optimization modes',
      modePoteto: 'Poteto',
      modePotetoDesc: 'Goal, verifiable done check, proof, and skill routing (/poteto-help)',
      modeSharpen: 'Sharpen',
      modeSharpenDesc: 'Make the task deeper, not bigger (/sharpen)',
      modeClear: 'Clear & Direct',
      modeClearDesc: 'Tighten structure and clarity without expanding scope',
      optimizing: 'Optimizing…',
      runningTool: 'Running {tool}…',
      ready: 'Optimized prompt',
      failed: 'Optimization failed',
      openModelSettings: 'Model settings',
      selectionBadge: 'Selection',
      contextOn: 'Use recent chat',
      contextOff: 'Draft only',
      contextHint: 'Include the last few messages from this chat as reference',
      toolsOn: 'Tools & Skills',
      toolsOff: 'Text only',
      toolsHint: 'Allow read-only workspace lookup and skill loading (skill, read, search)',
      traceSummary: 'Used {n} read-only tool & skill steps',
      traceRunning: 'Gathering context with tools & skills…',
      toolSkill: 'Load skill',
      toolListSkills: 'List skills',
      toolReadFile: 'Read file',
      toolListDir: 'List folder',
      toolSearchFiles: 'Search workspace',
      traceAllSkills: 'all installed',
      traceLines: '{n} lines',
      traceMatches: '{n} matches',
      traceSkillsCount: '{n} skills',
      traceEntries: '{n} items',
      diff: 'Compare',
      edit: 'Edit',
      diffPath: 'Draft -> Optimized',
      copy: 'Copy',
      copied: 'Copied',
      copyFailed: 'Copy failed. Select the text and copy manually.',
      regenerate: 'Regenerate',
      refine: 'Refine',
      refinePlaceholder: 'Follow-up tweak, e.g. “shorter” or “keep existing tests”',
      refineSend: 'Apply tweak',
      stop: 'Stop',
      cancel: 'Cancel',
      close: 'Close',
      apply: 'Replace draft',
      applySelection: 'Replace selection',
      applyHint: 'Replace composer draft (Cmd/Ctrl+Enter · Shift+Enter to send)',
      append: 'Append instead',
      forceReplace: 'Replace anyway',
      draftChanged: 'The draft below changed while optimizing. Replace it anyway or append to the end?',
      selectionChanged: 'The draft changed since you selected text. Copy the result or replace the full draft instead.',
      undoBanner: 'Prompt replaced',
      undoAction: 'Undo to original',
      undoMenu: 'Undo last optimization',
      suggestedPrefix: 'Suggested skill',
      recommendedSkillsLabel: 'Recommended skills',
      skillRoleAlternative: 'Alternative',
      missingLabel: 'Optional additions',
      addedTag: 'Added',
      openSettings: 'Modes & model settings…',
      loading: 'Loading…',
      retry: 'Retry',
      emptyResult: 'No optimized text yet.',
      diffCopy: 'Copy',
      diffCopied: 'Copied',
      diffCollapse: 'Collapse',
      diffExpand: 'Show {n} unchanged lines',
      skillTag: 'Skill: /{name}',
      fallbackTag: 'Built-in rules',
      routeLabel: 'Model: {model}',
    }

    const ZH = {
      title: '提示词优化',
      settingsTitle: '提示词优化',
      trigger: '优化提示词',
      triggerSelection: '优化选中内容',
      triggerEmpty: '输入内容后即可优化（Ctrl/Cmd+Shift+E）',
      triggerBusy: '正在优化… 点击停止',
      chooseMode: '选择优化模式',
      modeMenuLabel: '优化模式菜单',
      modePoteto: 'Poteto',
      modePotetoDesc: '按 /poteto-help 补齐目标、完成标准、验收证据与技能建议',
      modeSharpen: '深度锐化',
      modeSharpenDesc: '按 /sharpen 做深不做大，补齐一手材料与外部验证',
      modeClear: '清晰表达',
      modeClearDesc: '理顺逻辑与结构，去口语废话且不扩需求',
      optimizing: '正在优化…',
      runningTool: '正在执行{tool}…',
      ready: '优化结果',
      failed: '优化失败',
      openModelSettings: '配置模型',
      selectionBadge: '选中片段',
      contextOn: '参考对话',
      contextOff: '仅看草稿',
      contextHint: '自动参考当前会话最近几轮对话，不写入主聊天记录',
      toolsOn: '工具与技能',
      toolsOff: '纯文本',
      toolsHint: '允许调用只读工具读取本机 Skill、引用文档与工作区代码',
      traceSummary: '已调用 {n} 次只读工具与 Skill',
      traceRunning: '正在通过工具与 Skill 核对上下文…',
      toolSkill: '加载 Skill',
      toolListSkills: '检索技能',
      toolReadFile: '读取文件',
      toolListDir: '查看目录',
      toolSearchFiles: '搜索代码',
      traceAllSkills: '全部技能',
      traceLines: '{n} 行',
      traceMatches: '{n} 处命中',
      traceSkillsCount: '{n} 个技能',
      traceEntries: '{n} 项',
      diff: '对比',
      edit: '编辑',
      diffPath: '原草稿 -> 优化后',
      copy: '复制',
      copied: '已复制',
      copyFailed: '复制失败，请手动选中后复制。',
      regenerate: '重生成',
      refine: '微调',
      refinePlaceholder: '追改一句，如“更简洁一点”或“加上不改测试文件”',
      refineSend: '按此微调',
      stop: '停止',
      cancel: '取消',
      close: '关闭',
      apply: '替换输入框',
      applySelection: '替换选中内容',
      applyHint: '替换输入框草稿（Cmd/Ctrl+Enter · Shift+Enter 直接发送）',
      append: '改为追加',
      forceReplace: '仍要替换',
      draftChanged: '优化期间下方输入框已变动，确认替换还是追加到末尾？',
      selectionChanged: '选中内容后的草稿已变动，你可以复制结果或改为替换整段草稿。',
      undoBanner: '已替换提示词',
      undoAction: '撤销恢复原文',
      undoMenu: '撤销上次优化',
      suggestedPrefix: '建议搭配',
      recommendedSkillsLabel: '推荐 Skills',
      skillRoleAlternative: '可选替代',
      missingLabel: '可点选补充',
      addedTag: '已添加',
      openSettings: '配置模式与模型…',
      loading: '加载中…',
      retry: '重试',
      emptyResult: '暂无优化结果。',
      diffCopy: '复制',
      diffCopied: '已复制',
      diffCollapse: '收起',
      diffExpand: '展开 {n} 行未改动内容',
      skillTag: '规则：/{name}',
      fallbackTag: '内置规则',
      routeLabel: '模型：{model}',
    }

    const DEFAULT_CLIENT_SETTINGS = {
      defaultMode: 'poteto',
      includeContext: true,
      useTools: true,
      provider: '',
      model: '',
      reasoningEffort: '',
      customModes: [],
    }

    const DEFAULT_CLIENT_MODES = [
      { id: 'poteto', builtin: true, name: '', description: '', skillName: 'poteto-help', instruction: '', defaultUseTools: true },
      { id: 'sharpen', builtin: true, name: '', description: '', skillName: 'sharpen', instruction: '', defaultUseTools: true },
      { id: 'clear', builtin: true, name: '', description: '', skillName: '', instruction: '', defaultUseTools: false },
    ]

    function toolActionLabel(name, t) {
      if (name === 'skill') return t('toolSkill')
      if (name === 'list_skills') return t('toolListSkills')
      if (name === 'read_file') return t('toolReadFile')
      if (name === 'list_dir') return t('toolListDir')
      if (name === 'search_files') return t('toolSearchFiles')
      return name
    }

    function formatTraceDetail(item, t) {
      if (item.detail) return item.detail
      if (item.name === 'list_skills') return t('traceAllSkills')
      return ''
    }

    function formatTraceSummary(item, t) {
      const m = item.meta
      if (m && typeof m === 'object') {
        if (m.kind === 'skill') return m.extraRef ? `+ ${m.extraRef}` : ''
        if (m.kind === 'lines' && typeof m.count === 'number') return t('traceLines', { n: m.count })
        if (m.kind === 'matches' && typeof m.count === 'number') return t('traceMatches', { n: m.count })
        if (m.kind === 'skills' && typeof m.count === 'number') return t('traceSkillsCount', { n: m.count })
        if (m.kind === 'entries' && typeof m.count === 'number') return t('traceEntries', { n: m.count })
      }
      if (item.summary && item.summary === item.detail) return ''
      return item.summary || ''
    }

    function escapeRegExp(str) {
      return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    }

    function hasSkillPrefix(text, skill) {
      if (!skill) return false
      return new RegExp(`^\\s*${escapeRegExp(skill)}(?=\\s|$)`).test(String(text ?? ''))
    }

    function hasSkillMention(text, skill) {
      if (!skill) return false
      return new RegExp(`(?:^|[^a-zA-Z0-9_./-])${escapeRegExp(skill)}(?![a-zA-Z0-9:_-])`).test(String(text ?? ''))
    }

    function toggleSkillPrefix(text, skill) {
      const current = String(text ?? '')
      if (!skill) return current
      const re = new RegExp(`^\\s*${escapeRegExp(skill)}(?:[ \\t]+|\\r?\\n)?`)
      if (re.test(current)) return current.replace(re, '')
      return `${skill} ${current.trimStart()}`
    }

    function toggleSkillInText(text, skill, role) {
      const current = String(text ?? '')
      if (!skill) return current
      if (hasSkillPrefix(current, skill)) return toggleSkillPrefix(current, skill)
      if (hasSkillMention(current, skill)) {
        const inlineRe = new RegExp(`(^|[^a-zA-Z0-9_./-])${escapeRegExp(skill)}(?![a-zA-Z0-9:_-])`)
        return current
          .replace(inlineRe, (_, lead) => lead)
          .replace(/[ \t]{2,}/g, ' ')
          .replace(/[ \t]+\n/g, '\n')
          .replace(/\n{3,}/g, '\n\n')
          .trim()
      }
      const trimmed = current.trimStart()
      const leadingCmdRe = /^(\/[a-zA-Z0-9][a-zA-Z0-9:_-]{0,63})(?=\s|$)/
      if (role === 'alternative' && leadingCmdRe.test(trimmed)) {
        return trimmed.replace(leadingCmdRe, skill)
      }
      if (role === 'primary' || !leadingCmdRe.test(trimmed)) {
        return trimmed ? `${skill} ${trimmed}` : skill
      }
      const endTrimmed = current.trimEnd()
      return endTrimmed.includes('\n') ? `${endTrimmed}\n${skill}` : `${endTrimmed} ${skill}`
    }

    async function copyText(text) {
      if (typeof writeClipboard === 'function') {
        try {
          if ((await writeClipboard(text)) !== false) return true
        } catch {}
      }
      if (typeof navigator !== 'undefined' && typeof navigator.clipboard?.writeText === 'function') {
        try {
          await navigator.clipboard.writeText(text)
          return true
        } catch {}
      }
      if (typeof document === 'undefined' || typeof document.execCommand !== 'function') return false
      const prev = document.activeElement
      const area = document.createElement('textarea')
      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.left = '-9999px'
      try {
        document.body.appendChild(area)
        area.select()
        return Boolean(document.execCommand('copy'))
      } catch {
        return false
      } finally {
        area.remove()
        if (typeof HTMLElement !== 'undefined' && prev instanceof HTMLElement) {
          prev.focus({ preventScroll: true })
        }
      }
    }

    function parseNdjsonLine(line) {
      try {
        return JSON.parse(line)
      } catch {
        return null
      }
    }

    async function callOp(body, signal, onEvent) {
      const res = await fetch(OP_PATH, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          accept: 'application/x-ndjson, application/json',
        },
        body: JSON.stringify(body),
        signal,
      })
      if (!res.body) {
        const text = await res.text()
        if (!res.ok) {
          const parsed = parseNdjsonLine(text.trim())
          throw new Error(parsed?.message || `HTTP ${res.status}`)
        }
        return JSON.parse(text)
      }
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      let buf = ''
      let doneValue
      let errMsg = ''
      const handleLine = rawLine => {
        const line = rawLine.trim()
        if (!line) return
        const msg = parseNdjsonLine(line)
        if (!msg || typeof msg !== 'object') return
        if (msg.type === 'error') errMsg = msg.message || 'Request failed'
        else if (msg.type === 'done') doneValue = msg.value
        else if (onEvent) onEvent(msg)
      }
      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buf += dec.decode(value, { stream: true })
          let nl = buf.indexOf('\n')
          while (nl >= 0) {
            handleLine(buf.slice(0, nl))
            buf = buf.slice(nl + 1)
            nl = buf.indexOf('\n')
          }
        }
        buf += dec.decode()
        let nl = buf.indexOf('\n')
        while (nl >= 0) {
          handleLine(buf.slice(0, nl))
          buf = buf.slice(nl + 1)
          nl = buf.indexOf('\n')
        }
        if (buf.trim()) handleLine(buf)
      } finally {
        try { reader.releaseLock() } catch {}
      }
      if (errMsg) throw new Error(errMsg)
      if (!res.ok && doneValue === undefined) throw new Error(`HTTP ${res.status}`)
      return doneValue
    }

    function resolveLang(snap) {
      const raw = typeof snap === 'string' ? snap : (snap?.active ?? snap?.locale ?? snap?.lang ?? '')
      return typeof raw === 'string' && raw.toLowerCase().startsWith('zh') ? 'zh' : 'en'
    }

    function modeDisplayName(mode, t) {
      if (!mode) return t('modePoteto')
      if (mode.id === 'poteto') return t('modePoteto')
      if (mode.id === 'sharpen') return t('modeSharpen')
      if (mode.id === 'clear') return t('modeClear')
      return mode.name || mode.id
    }

    function modeDisplayDesc(mode, t) {
      if (!mode) return ''
      if (mode.id === 'poteto') return t('modePotetoDesc')
      if (mode.id === 'sharpen') return t('modeSharpenDesc')
      if (mode.id === 'clear') return t('modeClearDesc')
      if (mode.description) return mode.description
      return mode.skillName ? t('skillTag', { name: mode.skillName }) : ''
    }

    const EMPTY_SESSION = Object.freeze({
      open: false,
      phase: 'idle',
      modeId: '',
      includeContext: true,
      useTools: true,
      originalDraft: '',
      sourceText: '',
      selectionOnly: false,
      span: null,
      draftRev: 0,
      streamPreview: '',
      editedText: '',
      result: null,
      meta: null,
      toolTrace: Object.freeze([]),
      traceOpen: false,
      showDiff: false,
      refineOpen: false,
      refineText: '',
      addedChecks: Object.freeze({}),
      error: '',
      conflict: false,
      undo: null,
      seq: 0,
    })

    function createStore() {
      let config = {
        loaded: false,
        loading: false,
        settings: DEFAULT_CLIENT_SETTINGS,
        modes: DEFAULT_CLIENT_MODES,
        availableSkills: [],
        groups: [],
        failures: [],
      }
      let settingsModalOpen = false
      let settingsSessionId = ''
      const sessions = new Map()
      const controllers = new Map()
      const globalListeners = new Set()
      const configListeners = new Set()
      const modalListeners = new Set()
      const sessionListeners = new Map()

      const notifyConfig = () => {
        configListeners.forEach(fn => fn())
        globalListeners.forEach(fn => fn())
      }

      const notifyModal = () => {
        modalListeners.forEach(fn => fn())
        globalListeners.forEach(fn => fn())
      }

      const notifySession = sessionId => {
        const set = sessionListeners.get(sessionId)
        if (set) set.forEach(fn => fn())
        globalListeners.forEach(fn => fn())
      }

      const getSession = sessionId => {
        if (!sessionId) return EMPTY_SESSION
        return sessions.get(sessionId) ?? EMPTY_SESSION
      }

      const patchSession = (sessionId, patch) => {
        if (!sessionId) return
        const prev = sessions.get(sessionId) ?? EMPTY_SESSION
        const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch }
        if (sessions.has(sessionId)) sessions.delete(sessionId)
        sessions.set(sessionId, next)
        while (sessions.size > MAX_CACHED_SESSIONS) {
          const oldest = sessions.keys().next().value
          if (oldest === undefined) break
          sessions.delete(oldest)
          const oldCtrl = controllers.get(oldest)
          if (oldCtrl) {
            controllers.delete(oldest)
            try { oldCtrl.abort() } catch {}
          }
        }
        notifySession(sessionId)
      }

      const abortSession = sessionId => {
        const ctrl = controllers.get(sessionId)
        if (ctrl) {
          controllers.delete(sessionId)
          try { ctrl.abort() } catch {}
        }
      }

      const loadConfig = async (opts = {}) => {
        const needFull = Boolean(opts.includeCatalog || opts.includeSkills)
        if (config.loading && !needFull) return config
        config = { ...config, loading: true }
        notifyConfig()
        try {
          const data = await callOp({
            action: 'get_state',
            includeCatalog: Boolean(opts.includeCatalog),
            includeSkills: Boolean(opts.includeSkills),
            sessionId: opts.sessionId || '',
          })
          if (data) {
            config = {
              loaded: true,
              loading: false,
              settings: data.settings ?? DEFAULT_CLIENT_SETTINGS,
              modes: Array.isArray(data.modes) && data.modes.length > 0 ? data.modes : DEFAULT_CLIENT_MODES,
              availableSkills: Array.isArray(data.availableSkills) ? data.availableSkills : config.availableSkills,
              groups: Array.isArray(data.groups) ? data.groups : config.groups,
              failures: Array.isArray(data.failures) ? data.failures : config.failures,
            }
          }
        } catch {
          config = { ...config, loading: false }
        }
        notifyConfig()
        return config
      }

      const applySaved = data => {
        if (!data) return
        config = {
          ...config,
          loaded: true,
          settings: data.settings ?? config.settings,
          modes: Array.isArray(data.modes) && data.modes.length > 0 ? data.modes : config.modes,
        }
        notifyConfig()
      }

      const startOptimize = async ({
        sessionId,
        draft,
        draftRev,
        span,
        modeId,
        includeContext,
        useTools,
        previousResult,
        refineInstruction,
        keepOrigin,
      }) => {
        if (!sessionId) return
        abortSession(sessionId)
        const prev = getSession(sessionId)
        const useOrigin = Boolean(keepOrigin && prev.originalDraft)
        const originalDraft = useOrigin ? prev.originalDraft : String(draft ?? '')
        const activeSpan = useOrigin ? prev.span : (span ?? null)
        const hasSelection = Boolean(
          activeSpan
          && typeof activeSpan.start === 'number'
          && typeof activeSpan.end === 'number'
          && activeSpan.start !== activeSpan.end
          && activeSpan.start >= 0
          && activeSpan.end <= originalDraft.length,
        )
        const sourceText = useOrigin
          ? prev.sourceText
          : (hasSelection ? originalDraft.slice(activeSpan.start, activeSpan.end) : originalDraft)
        if (!sourceText.trim()) return

        const effectiveModeId = modeId || prev.modeId || config.settings.defaultMode || 'poteto'
        const modeObj = (config.modes || DEFAULT_CLIENT_MODES).find(m => m.id === effectiveModeId)
        const modeDefaultTools = modeObj ? modeObj.defaultUseTools !== false : true
        const effectiveContext = typeof includeContext === 'boolean'
          ? includeContext
          : (prev.open ? prev.includeContext : config.settings.includeContext !== false)
        const effectiveUseTools = typeof useTools === 'boolean'
          ? useTools
          : (config.settings.useTools !== false && modeDefaultTools)
        const nextSeq = prev.seq + 1
        const ctrl = new AbortController()
        controllers.set(sessionId, ctrl)

        patchSession(sessionId, {
          open: true,
          phase: 'streaming',
          modeId: effectiveModeId,
          includeContext: effectiveContext,
          useTools: effectiveUseTools,
          originalDraft,
          sourceText,
          selectionOnly: hasSelection,
          span: activeSpan,
          draftRev: useOrigin ? prev.draftRev : (typeof draftRev === 'number' ? draftRev : prev.draftRev),
          streamPreview: '',
          editedText: previousResult ? prev.editedText : '',
          result: previousResult ? prev.result : null,
          meta: null,
          toolTrace: [],
          traceOpen: false,
          showDiff: false,
          addedChecks: {},
          error: '',
          conflict: false,
          seq: nextSeq,
        })

        try {
          const value = await callOp(
            {
              action: 'optimize',
              sessionId,
              draft: sourceText,
              selectionOnly: hasSelection,
              modeId: effectiveModeId,
              includeContext: effectiveContext,
              useTools: effectiveUseTools,
              previousResult: previousResult || '',
              refineInstruction: refineInstruction || '',
            },
            ctrl.signal,
            ev => {
              const cur = getSession(sessionId)
              if (cur.seq !== nextSeq) return
              if (ev.type === 'meta') {
                patchSession(sessionId, { meta: ev })
              } else if (ev.type === 'tool-start') {
                const nextTrace = [
                  ...cur.toolTrace.filter(item => item.id !== ev.id),
                  { id: ev.id, name: ev.name, detail: ev.detail || '', status: 'running', summary: '' },
                ]
                patchSession(sessionId, { toolTrace: nextTrace })
              } else if (ev.type === 'tool-end') {
                const exists = cur.toolTrace.some(item => item.id === ev.id)
                const nextTrace = exists
                  ? cur.toolTrace.map(item => (item.id === ev.id
                    ? { ...item, status: ev.ok ? 'done' : 'error', summary: ev.summary || '', meta: ev.meta }
                    : item))
                  : [...cur.toolTrace, { id: ev.id, name: ev.name, detail: ev.detail || '', status: ev.ok ? 'done' : 'error', summary: ev.summary || '', meta: ev.meta }]
                patchSession(sessionId, { toolTrace: nextTrace })
              } else if (ev.type === 'preview' && typeof ev.text === 'string') {
                patchSession(sessionId, { streamPreview: ev.text })
              }
            },
          )
          const cur = getSession(sessionId)
          if (cur.seq !== nextSeq) return
          const optimized = value?.optimizedPrompt || cur.streamPreview || ''
          const finalTrace = Array.isArray(value?.toolTrace) && value.toolTrace.length > 0
            ? value.toolTrace.map(item => ({
              id: item.id,
              name: item.name,
              detail: item.detail || '',
              status: item.ok === false ? 'error' : 'done',
              summary: item.summary || '',
              meta: item.meta,
            }))
            : cur.toolTrace
          patchSession(sessionId, {
            phase: 'ready',
            streamPreview: optimized,
            editedText: optimized,
            result: value ?? null,
            meta: value ? { modeId: value.modeId, route: value.route, contextUsed: value.contextUsed, toolsEnabled: value.toolsEnabled, skillLoaded: value.skillLoaded } : cur.meta,
            toolTrace: finalTrace,
            refineText: '',
            error: '',
          })
        } catch (error) {
          const cur = getSession(sessionId)
          if (cur.seq !== nextSeq) return
          if (error?.name === 'AbortError') {
            patchSession(sessionId, {
              phase: cur.editedText || cur.streamPreview ? 'ready' : 'idle',
              open: Boolean(cur.editedText || cur.streamPreview),
              editedText: cur.editedText || cur.streamPreview || '',
            })
            return
          }
          patchSession(sessionId, {
            phase: 'error',
            error: error?.message || String(error),
          })
        } finally {
          if (controllers.get(sessionId) === ctrl) {
            controllers.delete(sessionId)
          }
        }
      }

      const stopSession = sessionId => {
        abortSession(sessionId)
        const cur = getSession(sessionId)
        const keepText = cur.editedText || cur.streamPreview
        patchSession(sessionId, {
          phase: keepText ? 'ready' : 'idle',
          open: Boolean(keepText),
          editedText: keepText,
          seq: cur.seq + 1,
        })
      }

      const closeSession = sessionId => {
        abortSession(sessionId)
        const cur = getSession(sessionId)
        patchSession(sessionId, {
          open: false,
          phase: 'idle',
          streamPreview: '',
          editedText: '',
          error: '',
          conflict: false,
          refineOpen: false,
          refineText: '',
          seq: cur.seq + 1,
        })
      }

      return {
        subscribe(fn) {
          globalListeners.add(fn)
          return () => globalListeners.delete(fn)
        },
        subscribeConfig(fn) {
          configListeners.add(fn)
          return () => configListeners.delete(fn)
        },
        subscribeModal(fn) {
          modalListeners.add(fn)
          return () => modalListeners.delete(fn)
        },
        subscribeSession(sessionId, fn) {
          if (!sessionId) return () => {}
          let set = sessionListeners.get(sessionId)
          if (!set) {
            set = new Set()
            sessionListeners.set(sessionId, set)
          }
          set.add(fn)
          return () => {
            set.delete(fn)
            if (set.size === 0) sessionListeners.delete(sessionId)
          }
        },
        getConfig: () => config,
        getSession,
        sessionCount: () => sessions.size,
        patchSession,
        loadConfig,
        applySaved,
        startOptimize,
        stopSession,
        closeSession,
        isModalOpen: () => settingsModalOpen,
        getModalSessionId: () => settingsSessionId,
        openSettingsModal(sessionId) {
          settingsModalOpen = true
          settingsSessionId = sessionId || ''
          notifyModal()
        },
        closeSettingsModal() {
          settingsModalOpen = false
          notifyModal()
        },
        disposeAll() {
          for (const ctrl of controllers.values()) {
            try { ctrl.abort() } catch {}
          }
          controllers.clear()
          sessions.clear()
          sessionListeners.clear()
        },
      }
    }

    function renderIcon(IconComp, size = 15, extra = {}) {
      return IconComp ? h(IconComp, { size, ...extra }) : null
    }

    function renderButton(props, ...children) {
      if (Button) return h(Button, props, ...children)
      const { variant: _variant, size: _size, icon, ...rest } = props
      return h('button', { type: 'button', ...rest }, icon || null, ...children)
    }

    function renderTip(label, child, opts = {}) {
      if (!Tooltip || !label) return child
      return h(Tooltip, { label, side: opts.side || 'top', portal: true, disabled: Boolean(opts.disabled) }, child)
    }

    let settingsPanelCache = null
    let settingsPanelPromise = null
    function loadSettingsPanel() {
      if (settingsPanelCache) return Promise.resolve(settingsPanelCache)
      if (typeof require.syncChunk === 'function') {
        try {
          const built = require.syncChunk('./client.settings.js')?.createSettingsPanel?.() ?? null
          if (built) {
            settingsPanelCache = built
            return Promise.resolve(built)
          }
        } catch {}
      }
      if (!settingsPanelPromise && typeof require.async === 'function') {
        settingsPanelPromise = require.async('./client.settings.js')
          .then(mod => {
            const built = mod?.createSettingsPanel?.() ?? null
            if (built) settingsPanelCache = built
            return built
          })
          .catch(() => null)
          .finally(() => { settingsPanelPromise = null })
      }
      return settingsPanelPromise ?? Promise.resolve(null)
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'en', EN), 'prompt-optimizer: en')
        ctx.effect(() => ctx.locale.register(NS, 'zh', ZH), 'prompt-optimizer: zh')
        const t = ctx.locale.bind(NS)
        const store = createStore()
        ctx.effect(() => () => store.disposeAll(), 'prompt-optimizer: store cleanup')

        function useLocaleSnap() {
          return React.useSyncExternalStore(
            fn => ctx.locale.subscribe(fn),
            () => ctx.locale.getSnapshot(),
          )
        }

        function useStoreConfig() {
          return React.useSyncExternalStore(store.subscribeConfig, store.getConfig)
        }

        function useSessionSnap(sessionId) {
          const subscribe = React.useCallback(
            fn => store.subscribeSession(sessionId, fn),
            [sessionId],
          )
          return React.useSyncExternalStore(
            subscribe,
            () => store.getSession(sessionId),
          )
        }

        function useModalOpen() {
          return React.useSyncExternalStore(store.subscribeModal, store.isModalOpen)
        }

        function SettingsPanel(props) {
          const locSnap = useLocaleSnap()
          const [PanelComp, setPanelComp] = React.useState(() => settingsPanelCache)

          React.useEffect(() => {
            if (PanelComp) return undefined
            let alive = true
            void loadSettingsPanel().then(comp => {
              if (alive && comp) setPanelComp(() => comp)
            })
            return () => { alive = false }
          }, [PanelComp])

          if (!PanelComp) {
            return h('p', { className: 'po-set-loading', role: 'status' }, t('loading'))
          }
          return h(PanelComp, {
            ...props,
            store,
            callOp,
            useLocaleSnap,
            useStoreConfig,
            t,
            modeDisplayName,
            defaultModes: DEFAULT_CLIENT_MODES,
            lang: resolveLang(locSnap),
          })
        }

        function Trigger(props) {
          useLocaleSnap()
          const sessionId = props.sessionId || ''
          const compact = Boolean(props.compact)
          const draft = props.useInput ? props.useInput(s => s.draft ?? '') : ''
          const draftRev = props.useInput ? props.useInput(s => s.draftRev ?? 0) : 0
          const phase = props.useInput ? props.useInput(s => s.phase ?? 'plain') : 'plain'
          const cfg = useStoreConfig()
          const snap = useSessionSnap(sessionId)
          const modalOpen = useModalOpen()
          const [menuOpen, setMenuOpen] = React.useState(false)
          const anchorRef = React.useRef(null)
          const pressedSpanRef = React.useRef(null)
          const latestRef = React.useRef({ draft, draftRev, phase, cfg, snap, inputActions: props.inputActions })
          latestRef.current = { draft, draftRev, phase, cfg, snap, inputActions: props.inputActions }

          React.useEffect(() => {
            if (!cfg.loaded && !cfg.loading) {
              void store.loadConfig({ sessionId })
            }
          }, [cfg.loaded, cfg.loading, sessionId])

          React.useEffect(() => {
            if (!sessionId || typeof document === 'undefined') return undefined
            const onKeyDown = e => {
              if (e.isComposing || e.keyCode === 229) return
              if (!(e.metaKey || e.ctrlKey) || !e.shiftKey || e.altKey) return
              if (String(e.key || '').toLowerCase() !== 'e') return
              const root = anchorRef.current?.closest?.('[data-composer-card]')
              if (!root) return
              const activeEl = document.activeElement
              if (!activeEl || !root.contains(activeEl)) return
              const cur = latestRef.current
              if (!cur.draft.trim() || cur.phase !== 'plain') return
              e.preventDefault()
              e.stopPropagation()
              const captured = cur.inputActions?.captureInsertion?.() ?? null
              void store.startOptimize({
                sessionId,
                draft: cur.draft,
                draftRev: cur.draftRev,
                span: captured,
                modeId: cur.cfg.settings.defaultMode,
                includeContext: cur.cfg.settings.includeContext,
              })
            }
            document.addEventListener('keydown', onKeyDown, true)
            return () => document.removeEventListener('keydown', onKeyDown, true)
          }, [sessionId])

          const hasDraft = Boolean(draft.trim())
          const streaming = snap.phase === 'streaming'
          const disabledBySubmit = phase !== 'plain'

          const triggerRun = modeId => {
            if (!sessionId || disabledBySubmit) return
            if (!draft.trim()) {
              setMenuOpen(true)
              return
            }
            const span = pressedSpanRef.current || props.inputActions?.captureInsertion?.() || null
            pressedSpanRef.current = null
            void store.startOptimize({
              sessionId,
              draft,
              draftRev,
              span,
              modeId: modeId || snap.modeId || cfg.settings.defaultMode || 'poteto',
              includeContext: cfg.settings.includeContext,
            })
          }

          const handleMainClick = () => {
            if (streaming) {
              store.stopSession(sessionId)
              return
            }
            triggerRun()
          }

          const handleUndo = () => {
            if (!snap.undo || !props.inputActions?.setDraft) return
            props.inputActions.setDraft(snap.undo.previousDraft)
            props.inputActions.persistDraft?.()
            store.patchSession(sessionId, { undo: null })
          }

          if (compact && !hasDraft && !snap.open && !snap.undo) {
            return null
          }

          const preferredModeId = snap.modeId || cfg.settings.defaultMode || 'poteto'
          const defaultModeObj = (cfg.modes || DEFAULT_CLIENT_MODES).find(m => m.id === preferredModeId) || DEFAULT_CLIENT_MODES[0]
          const mainLabel = streaming
            ? t('triggerBusy')
            : hasDraft
              ? `${t('trigger')} · ${modeDisplayName(defaultModeObj, t)}`
              : t('triggerEmpty')

          const menuItems = [
            { type: 'label', id: 'header', text: t('chooseMode') },
            ...(cfg.modes || DEFAULT_CLIENT_MODES).map(m => ({
              id: `mode:${m.id}`,
              label: h('span', { className: 'po-menu-row' },
                h('span', { className: 'po-menu-name' }, modeDisplayName(m, t)),
                modeDisplayDesc(m, t) ? h('span', { className: 'po-menu-desc' }, modeDisplayDesc(m, t)) : null),
              disabled: disabledBySubmit,
            })),
            ...(snap.undo
              ? [
                { type: 'separator', id: 'sep-undo' },
                { id: 'action:undo', label: t('undoMenu'), icon: renderIcon(IconRefreshOutlineRegular, 14) },
              ]
              : []),
            { type: 'separator', id: 'sep-set' },
            { id: 'action:settings', label: t('openSettings'), icon: renderIcon(IconSettingsOutlineRegular, 14) },
          ]

          return h(React.Fragment, null,
            h('div', {
              ref: anchorRef,
              className: 'po-split',
              'data-empty': !hasDraft && !streaming ? 'true' : 'false',
              'data-busy': streaming ? 'true' : 'false',
              'data-active': snap.open ? 'true' : 'false',
            },
            renderTip(mainLabel,
              renderButton({
                variant: 'ghost',
                size: 'sm',
                className: 'po-main-btn',
                disabled: disabledBySubmit,
                'aria-label': mainLabel,
                'aria-busy': streaming,
                onPointerDown: () => {
                  pressedSpanRef.current = props.inputActions?.captureInsertion?.() ?? null
                },
                onPointerCancel: () => { pressedSpanRef.current = null },
                onBlur: () => { pressedSpanRef.current = null },
                onClick: handleMainClick,
              }, renderIcon(streaming ? IconStopFillRegular : IconSparkleRegular, 15, { className: streaming ? 'po-stop-icon' : 'po-spark-icon' })),
              { disabled: menuOpen }),
            renderTip(t('modeMenuLabel'),
              renderButton({
                variant: 'ghost',
                size: 'sm',
                className: 'po-drop-btn',
                'aria-label': t('modeMenuLabel'),
                'aria-haspopup': 'menu',
                'aria-expanded': menuOpen,
                onPointerDown: () => {
                  pressedSpanRef.current = props.inputActions?.captureInsertion?.() ?? null
                },
                onPointerCancel: () => { pressedSpanRef.current = null },
                onBlur: () => { pressedSpanRef.current = null },
                onClick: () => setMenuOpen(v => !v),
              }, renderIcon(IconChevronDownOutlineRegular, 11)),
              { disabled: menuOpen })),

            Menu
              ? h(Menu, {
                open: menuOpen,
                portal: true,
                anchorRef,
                side: 'top',
                align: 'end',
                autoFocus: true,
                selectedId: `mode:${preferredModeId}`,
                items: menuItems,
                onSelect: id => {
                  setMenuOpen(false)
                  if (id === 'action:settings') {
                    const nav = ctx.get?.('settingsNavigation')
                    if (typeof nav?.open === 'function') nav.open({ section: 'prompt-optimizer' })
                    else store.openSettingsModal(sessionId)
                  } else if (id === 'action:undo') {
                    handleUndo()
                  } else if (id.startsWith('mode:')) {
                    const picked = id.slice(5)
                    if (hasDraft) triggerRun(picked)
                    else store.patchSession(sessionId, { modeId: picked })
                  }
                },
                onClose: () => setMenuOpen(false),
              })
              : null,

            Modal && modalOpen && store.getModalSessionId() === sessionId
              ? h(Modal, {
                open: true,
                title: t('settingsTitle'),
                closeLabel: t('close'),
                onClose: () => store.closeSettingsModal(),
                className: 'po-settings-modal',
                contentClassName: 'po-settings-modal-content',
              }, h(SettingsPanel, { sessionId, onSaved: () => {} }))
              : null)
        }

        function ReviewDock(props) {
          useLocaleSnap()
          const sessionId = props.sessionId || ''
          const draft = props.useInput ? props.useInput(s => s.draft ?? '') : ''
          const draftRev = props.useInput ? props.useInput(s => s.draftRev ?? 0) : 0
          const phase = props.useInput ? props.useInput(s => s.phase ?? 'plain') : 'plain'
          const cfg = useStoreConfig()
          const snap = useSessionSnap(sessionId)
          const [modeMenuOpen, setModeMenuOpen] = React.useState(false)
          const [copied, setCopied] = React.useState(false)
          const [copyErr, setCopyErr] = React.useState('')
          const modeAnchorRef = React.useRef(null)
          const textareaRef = React.useRef(null)
          const refineRef = React.useRef(null)
          const dockRef = React.useRef(null)

          React.useEffect(() => {
            if (!copied) return undefined
            const timer = setTimeout(() => setCopied(false), 1800)
            return () => clearTimeout(timer)
          }, [copied])

          React.useEffect(() => {
            if (!snap.undo || snap.open) return
            if (!draft.trim()) {
              store.patchSession(sessionId, { undo: null })
            }
          }, [draft, snap.undo, snap.open, sessionId])

          React.useEffect(() => {
            if (!snap.open || typeof document === 'undefined') return undefined
            const onKeyDown = e => {
              if (e.isComposing || e.keyCode === 229) return
              if (e.key === 'Escape') {
                if (modeMenuOpen || store.isModalOpen()) return
                if (typeof document.querySelector === 'function' && document.querySelector('[role="dialog"], [role="menu"]')) return
                e.preventDefault()
                e.stopPropagation()
                if (snap.phase === 'streaming') store.stopSession(sessionId)
                else store.closeSession(sessionId)
              }
            }
            document.addEventListener('keydown', onKeyDown, true)
            return () => document.removeEventListener('keydown', onKeyDown, true)
          }, [snap.open, snap.phase, modeMenuOpen, sessionId])

          React.useEffect(() => {
            if (snap.refineOpen) {
              requestAnimationFrame(() => refineRef.current?.focus({ preventScroll: true }))
            }
          }, [snap.refineOpen])

          const focusComposer = () => {
            const card = dockRef.current?.parentElement?.parentElement?.querySelector?.('[data-composer-card] [contenteditable="true"], [data-composer-card] textarea')
              || document.querySelector('[data-composer-card] [contenteditable="true"], [data-composer-card] textarea')
            if (!card) return
            if (typeof focusWithoutRing === 'function') focusWithoutRing(card, { preventScroll: true })
            else card.focus?.({ preventScroll: true })
          }

          if (!snap.open) {
            if (!snap.undo) return null
            return h('div', { ref: dockRef, className: 'po-undo-bar', role: 'status' },
              h('span', { className: 'po-undo-copy' },
                renderIcon(IconCheckOutlineRegular, 14),
                h('span', null, t('undoBanner'))),
              h('div', { className: 'po-undo-ops' },
                renderButton({
                  variant: 'ghost',
                  size: 'sm',
                  onClick: () => {
                    if (!props.inputActions?.setDraft) return
                    props.inputActions.setDraft(snap.undo.previousDraft)
                    props.inputActions.persistDraft?.()
                    store.patchSession(sessionId, { undo: null })
                    requestAnimationFrame(focusComposer)
                  },
                }, t('undoAction')),
                renderButton({
                  variant: 'ghost',
                  size: 'sm',
                  'aria-label': t('close'),
                  icon: renderIcon(IconCloseOutlineRegular, 14),
                  onClick: () => store.patchSession(sessionId, { undo: null }),
                })))
          }

          const modes = cfg.modes || DEFAULT_CLIENT_MODES
          const activeMode = modes.find(m => m.id === snap.modeId) || modes[0]
          const modeName = modeDisplayName(activeMode, t)
          const streaming = snap.phase === 'streaming'
          const failed = snap.phase === 'error'
          const currentText = streaming ? snap.streamPreview : snap.editedText
          const hasText = Boolean(currentText && currentText.trim())
          const recommendedSkills = Array.isArray(snap.result?.recommendedSkills) && snap.result.recommendedSkills.length > 0
            ? snap.result.recommendedSkills
            : (snap.result?.suggestedSkill
              ? [{ name: snap.result.suggestedSkill, reason: snap.result.suggestedSkillReason || '', role: 'primary' }]
              : [])
          const missingChecks = Array.isArray(snap.result?.missingChecks) ? snap.result.missingChecks : []
          const summary = snap.result?.summary || ''
          const routeText = snap.meta?.route?.model ? snap.meta.route.model : ''
          const traceItems = Array.isArray(snap.toolTrace) ? snap.toolTrace : []
          const activeTool = traceItems.find(item => item.status === 'running')

          const rerun = (overrides = {}) => {
            void store.startOptimize({
              sessionId,
              draft: snap.originalDraft,
              draftRev: snap.draftRev,
              span: snap.span,
              modeId: overrides.modeId || snap.modeId,
              includeContext: typeof overrides.includeContext === 'boolean' ? overrides.includeContext : snap.includeContext,
              useTools: typeof overrides.useTools === 'boolean'
                ? overrides.useTools
                : (overrides.modeId ? undefined : snap.useTools),
              previousResult: overrides.previousResult || '',
              refineInstruction: overrides.refineInstruction || '',
              keepOrigin: true,
            })
          }

          const applyToComposer = (opts = {}) => {
            const text = snap.editedText.trim()
            if (!text || !props.inputActions || phase !== 'plain') return
            if (snap.selectionOnly && !opts.forceFull) {
              const ok = props.inputActions.insertText(text, snap.span)
              if (!ok) {
                store.patchSession(sessionId, { error: t('selectionChanged'), conflict: true })
                return
              }
              store.patchSession(sessionId, {
                open: false,
                phase: 'idle',
                conflict: false,
                error: '',
                undo: { previousDraft: snap.originalDraft, appliedText: text },
              })
              if (opts.submit) {
                requestAnimationFrame(() => props.inputActions.submit?.())
              } else {
                requestAnimationFrame(focusComposer)
              }
              return
            }

            if (opts.append) {
              const combined = draft.trim() ? `${draft.trimEnd()}\n\n${text}` : text
              props.inputActions.setDraft(combined)
              props.inputActions.persistDraft?.()
              store.patchSession(sessionId, {
                open: false,
                phase: 'idle',
                conflict: false,
                error: '',
                undo: { previousDraft: draft, appliedText: combined },
              })
              requestAnimationFrame(focusComposer)
              return
            }

            if (draftRev !== snap.draftRev && !opts.force) {
              store.patchSession(sessionId, { conflict: true })
              return
            }

            props.inputActions.setDraft(text)
            props.inputActions.persistDraft?.()
            store.patchSession(sessionId, {
              open: false,
              phase: 'idle',
              conflict: false,
              error: '',
              undo: { previousDraft: draft, appliedText: text },
            })
            if (opts.submit) {
              requestAnimationFrame(() => props.inputActions.submit?.())
            } else {
              requestAnimationFrame(focusComposer)
            }
          }

          const handleCopy = async () => {
            if (!currentText) return
            const ok = await copyText(currentText)
            if (ok) {
              setCopied(true)
              setCopyErr('')
            } else {
              setCopyErr(t('copyFailed'))
            }
          }

          const handleRefineSubmit = () => {
            const inst = snap.refineText.trim()
            if (!inst || streaming) return
            rerun({ previousResult: snap.editedText, refineInstruction: inst })
          }

          const diffLabels = {
            copy: t('diffCopy'),
            copied: t('diffCopied'),
            collapseAria: t('diffCollapse'),
            expandAria: n => t('diffExpand', { n }),
            collapse: t('diffCollapse'),
            expand: n => t('diffExpand', { n }),
          }

          return h('section', {
            ref: dockRef,
            className: 'po-dock',
            'aria-label': t('title'),
          },
          h('div', { className: 'po-dock-head' },
            h('div', { className: 'po-dock-title-group' },
              h('span', { className: streaming ? 'po-dot po-dot-busy' : failed ? 'po-dot po-dot-err' : 'po-dot', 'aria-hidden': true }),
              h('span', { className: 'po-dock-status' },
                streaming
                  ? (activeTool ? t('runningTool', { tool: toolActionLabel(activeTool.name, t) }) : t('optimizing'))
                  : failed ? t('failed') : t('ready')),
              h('button', {
                ref: modeAnchorRef,
                type: 'button',
                className: 'po-pill',
                disabled: streaming,
                'aria-haspopup': 'menu',
                'aria-expanded': modeMenuOpen,
                onClick: () => setModeMenuOpen(v => !v),
              }, h('span', null, modeName), renderIcon(IconChevronDownOutlineRegular, 11)),
              snap.selectionOnly ? h('span', { className: 'po-badge' }, t('selectionBadge')) : null),

            h('div', { className: 'po-dock-pills' },
              renderTip(t('toolsHint'),
                h('button', {
                  type: 'button',
                  className: snap.useTools ? 'po-pill po-pill-on' : 'po-pill',
                  disabled: streaming,
                  'aria-pressed': snap.useTools,
                  onClick: () => {
                    const nextTools = !snap.useTools
                    store.patchSession(sessionId, { useTools: nextTools })
                    rerun({ useTools: nextTools })
                  },
                }, snap.useTools ? t('toolsOn') : t('toolsOff'))),
              renderTip(t('contextHint'),
                h('button', {
                  type: 'button',
                  className: snap.includeContext ? 'po-pill po-pill-on' : 'po-pill',
                  disabled: streaming,
                  'aria-pressed': snap.includeContext,
                  onClick: () => {
                    const nextCtx = !snap.includeContext
                    store.patchSession(sessionId, { includeContext: nextCtx })
                    rerun({ includeContext: nextCtx })
                  },
                }, snap.includeContext ? t('contextOn') : t('contextOff'))),
              !streaming && hasText && DiffBlock
                ? h('button', {
                  type: 'button',
                  className: snap.showDiff ? 'po-pill po-pill-on' : 'po-pill',
                  'aria-pressed': snap.showDiff,
                  onClick: () => store.patchSession(sessionId, { showDiff: !snap.showDiff }),
                }, renderIcon(IconCompareSplitOutlineRegular, 13), h('span', null, snap.showDiff ? t('edit') : t('diff')))
                : null),
            renderButton({
              variant: 'ghost',
              size: 'sm',
              className: 'po-icon-btn po-dock-close',
              'aria-label': streaming ? t('stop') : t('close'),
              icon: renderIcon(IconCloseOutlineRegular, 14),
              onClick: () => {
                if (streaming) store.stopSession(sessionId)
                else store.closeSession(sessionId)
              },
            })),

          Menu
            ? h(Menu, {
              open: modeMenuOpen && !streaming,
              portal: true,
              anchorRef: modeAnchorRef,
              side: 'bottom',
              align: 'start',
              autoFocus: true,
              selectedId: snap.modeId,
              items: modes.map(m => ({
                id: m.id,
                label: h('span', { className: 'po-menu-row' },
                  h('span', { className: 'po-menu-name' }, modeDisplayName(m, t)),
                  modeDisplayDesc(m, t) ? h('span', { className: 'po-menu-desc' }, modeDisplayDesc(m, t)) : null),
              })),
              onSelect: id => {
                setModeMenuOpen(false)
                if (id !== snap.modeId) rerun({ modeId: id })
              },
              onClose: () => setModeMenuOpen(false),
            })
            : null,

          traceItems.length > 0
            ? h('div', { className: 'po-trace' },
              streaming
                ? h('div', { className: 'po-trace-list' },
                  traceItems.map(item => {
                    const detail = formatTraceDetail(item, t)
                    const sum = formatTraceSummary(item, t)
                    return h('div', { key: item.id, className: 'po-trace-row' },
                      h('span', {
                        className: item.status === 'running'
                          ? 'po-trace-dot po-trace-dot-run'
                          : item.status === 'error' ? 'po-trace-dot po-trace-dot-err' : 'po-trace-dot po-trace-dot-ok',
                        'aria-hidden': true,
                      }),
                      h('span', { className: 'po-trace-act' }, toolActionLabel(item.name, t)),
                      detail ? h('span', { className: 'po-trace-detail', title: detail }, detail) : null,
                      sum ? h('span', { className: 'po-trace-sum', title: sum }, sum) : null)
                  }))
                : h(React.Fragment, null,
                  h('button', {
                    type: 'button',
                    className: 'po-trace-toggle',
                    'aria-expanded': snap.traceOpen,
                    onClick: () => store.patchSession(sessionId, { traceOpen: !snap.traceOpen }),
                  },
                  renderIcon(IconChevronDownOutlineRegular, 12, { className: snap.traceOpen ? 'po-trace-chev po-trace-chev-open' : 'po-trace-chev' }),
                  h('span', null, t('traceSummary', { n: traceItems.length }))),
                  snap.traceOpen
                    ? h('div', { className: 'po-trace-list' },
                      traceItems.map(item => {
                        const detail = formatTraceDetail(item, t)
                        const sum = formatTraceSummary(item, t)
                        return h('div', { key: item.id, className: 'po-trace-row' },
                          h('span', {
                            className: item.status === 'error' ? 'po-trace-dot po-trace-dot-err' : 'po-trace-dot po-trace-dot-ok',
                            'aria-hidden': true,
                          }),
                          h('span', { className: 'po-trace-act' }, toolActionLabel(item.name, t)),
                          detail ? h('span', { className: 'po-trace-detail', title: detail }, detail) : null,
                          sum ? h('span', { className: 'po-trace-sum', title: sum }, sum) : null)
                      }))
                    : null))
            : null,

          streaming || hasText || !failed
            ? h('div', { className: 'po-dock-body' },
              streaming
                ? (currentText
                  ? h('div', { className: 'po-stream-box' }, currentText, h('span', { className: 'po-caret', 'aria-hidden': true }))
                  : h('div', { className: 'po-skeleton', 'aria-hidden': true }, h('span'), h('span'), h('span')))
                : snap.showDiff && DiffBlock
                  ? h('div', { className: 'po-diff-wrap' },
                    h(DiffBlock, {
                      diffs: [{ path: t('diffPath'), oldText: snap.sourceText, newText: snap.editedText }],
                      labels: diffLabels,
                      maxLines: 14,
                      className: 'po-diff',
                    }))
                  : h('textarea', {
                    ref: textareaRef,
                    className: 'po-editor',
                    rows: Math.min(10, Math.max(3, (snap.editedText || '').split('\n').length + 1)),
                    value: snap.editedText,
                    placeholder: t('emptyResult'),
                    onChange: e => store.patchSession(sessionId, { editedText: e.target.value, conflict: false }),
                    onKeyDown: e => {
                      if (e.isComposing || e.keyCode === 229) return
                      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                        e.preventDefault()
                        applyToComposer({ submit: e.shiftKey })
                      }
                    },
                  }))
            : null,

          !streaming && (recommendedSkills.length > 0 || missingChecks.length > 0 || summary)
            ? h('div', { className: 'po-meta-strip' },
              recommendedSkills.length > 0
                ? h('div', { className: 'po-skill-guide', 'aria-label': t('recommendedSkillsLabel') },
                  h('span', { className: 'po-skill-heading' }, t('recommendedSkillsLabel')),
                  h('div', { className: 'po-skill-list' },
                    recommendedSkills.map((item, idx) => {
                      const active = hasSkillMention(snap.editedText, item.name)
                      const role = item.role || (idx === 0 ? 'primary' : 'companion')
                      const reasonText = item.reason
                        ? (role === 'alternative' ? `${t('skillRoleAlternative')} · ${item.reason}` : item.reason)
                        : (role === 'alternative' ? t('skillRoleAlternative') : '')
                      return h('div', { key: item.name, className: 'po-skill-row' },
                        h('button', {
                          type: 'button',
                          className: active ? 'po-chip po-chip-active po-skill-chip' : 'po-chip po-chip-skill po-skill-chip',
                          'aria-pressed': active,
                          onClick: () => {
                            store.patchSession(sessionId, {
                              editedText: toggleSkillInText(snap.editedText, item.name, role),
                              showDiff: false,
                            })
                          },
                        },
                        renderIcon(active ? IconCheckOutlineRegular : IconPlusOutlineRegular, 12),
                        h('span', { className: 'po-chip-text' }, item.name)),
                        reasonText ? h('span', { className: 'po-skill-reason' }, reasonText) : null)
                    })))
                : null,
              missingChecks.length > 0
                ? h('div', { className: 'po-chips' },
                  missingChecks.map((item, idx) => {
                    const added = Boolean(snap.addedChecks[idx])
                    return renderTip(item.insertText,
                      h('button', {
                        key: `${idx}-${item.label}`,
                        type: 'button',
                        className: added ? 'po-chip po-chip-active' : 'po-chip',
                        disabled: added,
                        onClick: () => {
                          const nextText = snap.editedText.trimEnd()
                            ? `${snap.editedText.trimEnd()}\n${item.insertText}`
                            : item.insertText
                          store.patchSession(sessionId, {
                            editedText: nextText,
                            addedChecks: { ...snap.addedChecks, [idx]: true },
                            showDiff: false,
                          })
                          requestAnimationFrame(() => textareaRef.current?.focus({ preventScroll: true }))
                        },
                      },
                      renderIcon(added ? IconCheckOutlineRegular : IconPlusOutlineRegular, 12),
                      h('span', { className: 'po-chip-text' }, added ? `${item.label} · ${t('addedTag')}` : item.label)))
                  }))
                : null,
              summary || routeText
                ? h('div', { className: 'po-meta-caption' },
                  summary ? h('span', { className: 'po-summary' }, summary) : null,
                  routeText ? h('span', { className: 'po-route-tag' }, t('routeLabel', { model: routeText })) : null)
                : null)
            : null,

          snap.refineOpen && !streaming
            ? h('div', { className: 'po-refine-bar' },
              h('input', {
                ref: refineRef,
                type: 'text',
                className: 'po-refine-input',
                value: snap.refineText,
                placeholder: t('refinePlaceholder'),
                onChange: e => store.patchSession(sessionId, { refineText: e.target.value }),
                onKeyDown: e => {
                  if (e.isComposing || e.keyCode === 229) return
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleRefineSubmit()
                  } else if (e.key === 'Escape') {
                    e.preventDefault()
                    e.stopPropagation()
                    store.patchSession(sessionId, { refineOpen: false })
                  }
                },
              }),
              renderButton({
                variant: 'outline',
                size: 'sm',
                disabled: !snap.refineText.trim(),
                onClick: handleRefineSubmit,
              }, t('refineSend')))
            : null,

          snap.conflict
            ? h('div', { className: 'po-conflict', role: 'alert' },
              h('span', null, snap.selectionOnly ? t('selectionChanged') : t('draftChanged')),
              h('div', { className: 'po-conflict-ops' },
                renderButton({
                  variant: 'outline',
                  size: 'sm',
                  onClick: () => applyToComposer({ append: true, forceFull: true }),
                }, t('append')),
                renderButton({
                  variant: 'primary',
                  size: 'sm',
                  onClick: () => applyToComposer({ force: true, forceFull: true }),
                }, t('forceReplace'))))
            : null,

          snap.error && !snap.conflict ? h('p', { className: 'po-error po-dock-err', role: 'alert' }, snap.error) : null,
          copyErr ? h('p', { className: 'po-error po-dock-err', role: 'alert' }, copyErr) : null,

          h('div', { className: 'po-dock-foot' },
            h('div', { className: 'po-foot-left' },
              renderButton({
                variant: 'ghost',
                size: 'sm',
                disabled: streaming,
                icon: renderIcon(IconRefreshOutlineRegular, 14),
                onClick: () => rerun(),
              }, failed ? t('retry') : t('regenerate')),
              failed
                ? renderButton({
                  variant: 'ghost',
                  size: 'sm',
                  icon: renderIcon(IconSettingsOutlineRegular, 14),
                  onClick: () => {
                    const nav = ctx.get?.('settingsNavigation')
                    if (typeof nav?.open === 'function') nav.open({ section: 'prompt-optimizer' })
                    else store.openSettingsModal(sessionId)
                  },
                }, t('openModelSettings'))
                : null,
              renderButton({
                variant: 'ghost',
                size: 'sm',
                disabled: !hasText,
                icon: renderIcon(copied ? IconCheckOutlineRegular : IconCopyOutlineRegular, 14),
                onClick: handleCopy,
              }, copied ? t('copied') : t('copy')),
              !streaming && hasText
                ? renderButton({
                  variant: 'ghost',
                  size: 'sm',
                  icon: renderIcon(IconEditOutlineRegular, 14),
                  onClick: () => store.patchSession(sessionId, { refineOpen: !snap.refineOpen }),
                }, t('refine'))
                : null),
            h('div', { className: 'po-foot-right' },
              renderButton({
                variant: 'ghost',
                size: 'sm',
                onClick: () => {
                  if (streaming) store.stopSession(sessionId)
                  else store.closeSession(sessionId)
                },
              }, streaming ? t('stop') : t('cancel')),
              renderTip(t('applyHint'),
                renderButton({
                  variant: 'primary',
                  size: 'sm',
                  disabled: streaming || !hasText || phase !== 'plain',
                  onClick: () => applyToComposer(),
                }, snap.selectionOnly ? t('applySelection') : t('apply'))))))
        }

        function SettingsIcon({ size = 16 }) {
          return renderIcon(IconSparkleRegular, size)
        }

        ctx.slots.inject('conversation.input.right', () => ctx.slots.register({
          name: 'conversation.input.right',
          id: 'prompt-optimizer',
          order: 900,
          label: () => t('title'),
          locale: NS,
        }, Trigger))

        ctx.slots.inject('conversation.input.dock', () => ctx.slots.register({
          name: 'conversation.input.dock',
          id: 'prompt-optimizer',
          order: 15,
          label: () => t('title'),
          locale: NS,
        }, ReviewDock))

        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: 'prompt-optimizer',
          order: 125,
          label: () => t('settingsTitle'),
          locale: NS,
        }, SettingsPanel))

        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: 'prompt-optimizer',
        }, SettingsIcon))
      },
      _internal: { createStore, callOp, EMPTY_SESSION },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': {
        text: () => `
.po-split{display:inline-flex;align-items:center;height:28px;border-radius:var(--dsw-radius-sm,8px);transition:opacity .15s,background-color .15s}
.po-split[data-empty="true"]{opacity:.52}
.po-split[data-active="true"]{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent)}
.po-main-btn.po-main-btn,.po-drop-btn.po-drop-btn{display:inline-flex;align-items:center;justify-content:center;height:28px;min-width:24px;padding:0;border:0;background:transparent;color:var(--dsw-alias-label-secondary);border-radius:var(--dsw-radius-sm,8px);cursor:pointer}
.po-main-btn.po-main-btn{width:28px}
.po-drop-btn.po-drop-btn{width:24px;min-width:24px;opacity:.75}
.po-split[data-active="true"] .po-main-btn,.po-split[data-busy="true"] .po-main-btn{color:var(--dsw-alias-brand-primary)}
.po-stop-icon{color:var(--dsw-alias-state-error-primary)}
.po-split[data-busy="true"] .po-spark-icon{animation:po-pulse 1.2s ease-in-out infinite}
.po-menu-row{display:flex;flex-direction:column;gap:2px;min-width:0;max-width:260px}
.po-menu-name{font-size:13px;line-height:18px;font-weight:500;color:var(--dsw-alias-label-primary)}
.po-menu-desc{font-size:11px;line-height:15px;color:var(--dsw-alias-label-tertiary);white-space:normal;overflow-wrap:anywhere}
.po-settings-modal.po-settings-modal{width:min(760px,100%);max-height:100%}
.po-settings-modal-content{min-height:0;overflow-y:auto;overscroll-behavior:contain}
.po-dock{box-sizing:border-box;flex:none;margin:0 auto 8px;width:calc(100% - var(--dsh-composer-side-clearance,16px) * 2 - var(--dsh-composer-dock-inset,6px) * 4);max-width:calc(var(--dsh-composer-card-max-width,760px) - var(--dsh-composer-dock-inset,6px) * 4);border:0;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-soft);overflow:hidden;display:flex;flex-direction:column;container-type:inline-size}
@media (max-width:600px),(hover:none),(pointer:coarse){.po-dock,.po-undo-bar{width:calc(100% - 16px)}}
.po-dock-head{flex:none;display:flex;align-items:center;gap:6px 8px;padding:8px 10px 7px 12px;border-bottom:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);flex-wrap:wrap}
.po-dock-title-group{order:1;display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto}
.po-dock-status{font-size:12px;font-weight:500;color:var(--dsw-alias-label-primary);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.po-dot{width:7px;height:7px;border-radius:50%;corner-shape:round;flex:none;background:var(--dsw-alias-brand-primary)}
.po-dot-err{background:var(--dsw-alias-state-error-primary)}
.po-dot-busy{animation:po-pulse 1s ease-in-out infinite}
.po-dock-pills{order:2;display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.po-dock-close{order:3;flex:none}
@media (max-width:560px){.po-dock-close{order:2}.po-dock-pills{order:3;flex-basis:100%}.po-trace-sum{max-width:34%}}
@container (max-width:460px){.po-dock-close{order:2}.po-dock-pills{order:3;flex-basis:100%}.po-trace-sum{max-width:34%}}
.po-pill{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);border-radius:999px;corner-shape:round;background:transparent;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1;cursor:pointer;white-space:nowrap}
.po-pill-on{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 10%,transparent)}
.po-pill:disabled{opacity:.55;cursor:default}
.po-badge{display:inline-flex;align-items:center;height:20px;padding:0 6px;border-radius:var(--dsw-radius-xs,4px);background:color-mix(in srgb,var(--dsw-alias-brand-primary) 12%,transparent);color:var(--dsw-alias-brand-primary);font-size:11px;font-weight:500;flex:none}
.po-icon-btn.po-icon-btn{width:24px;height:24px;min-width:24px;padding:0}
.po-dock-body{flex:none;padding:10px 12px;max-height:min(38dvh,300px);overflow-y:auto;overscroll-behavior:contain}
.po-trace{flex:none;padding:6px 12px;border-bottom:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);background:color-mix(in srgb,var(--dsw-alias-bg-layer-1,transparent) 50%,transparent);display:flex;flex-direction:column;gap:5px}
.po-trace-toggle{display:inline-flex;align-items:center;gap:5px;align-self:flex-start;padding:0;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:11.5px;line-height:16px;cursor:pointer}
.po-trace-chev{flex:none;transform:rotate(-90deg);transition:transform .15s}
.po-trace-chev-open{transform:rotate(0deg)}
.po-trace-list{display:flex;flex-direction:column;gap:4px;max-height:128px;overflow-y:auto;overscroll-behavior:contain}
.po-trace-row{display:flex;align-items:center;gap:6px;font-size:11.5px;line-height:16px;min-width:0}
.po-trace-dot{width:6px;height:6px;border-radius:50%;corner-shape:round;flex:none}
.po-trace-dot-run{background:var(--dsw-alias-brand-primary,#3b82f6);animation:po-pulse 1s ease-in-out infinite}
.po-trace-dot-ok{background:var(--dsw-alias-state-success-primary,#16a34a)}
.po-trace-dot-err{background:var(--dsw-alias-state-error-primary,#dc2626)}
.po-trace-act{flex:none;font-weight:500;color:var(--dsw-alias-label-primary)}
.po-trace-detail{min-width:0;flex:1 1 auto;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.po-trace-sum{flex:none;max-width:44%;color:var(--dsw-alias-label-tertiary);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.po-stream-box{font-size:13px;line-height:1.55;color:var(--dsw-alias-label-primary);white-space:pre-wrap;overflow-wrap:anywhere}
.po-caret{display:inline-block;width:6px;height:14px;margin-left:2px;vertical-align:-2px;border-radius:1px;background:var(--dsw-alias-brand-primary);animation:po-pulse .9s step-end infinite}
.po-skeleton{display:flex;flex-direction:column;gap:8px;padding:4px 0}
.po-skeleton span{display:block;height:12px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-border-l3);opacity:.55;animation:po-pulse 1.2s ease-in-out infinite}
.po-skeleton span:nth-child(2){width:82%}
.po-skeleton span:nth-child(3){width:56%}
.po-editor{box-sizing:border-box;width:100%;min-height:68px;max-height:240px;padding:6px 8px;border:var(--dsh-hairline-width,.5px) solid transparent;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:1.55;resize:vertical;outline:none;overscroll-behavior:contain}
.po-editor:focus{border-color:var(--dsw-alias-brand-primary)}
.po-editor:focus-visible{border-color:var(--dsw-alias-brand-primary);outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px}
.po-diff-wrap{max-height:240px;overflow-y:auto;overscroll-behavior:contain}
.po-meta-strip{flex:none;display:flex;flex-direction:column;gap:6px;padding:7px 12px;border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);background:color-mix(in srgb,var(--dsw-alias-bg-layer-1,transparent) 55%,transparent)}
.po-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.po-skill-guide{display:flex;flex-direction:column;gap:5px}
.po-skill-heading{font-size:11px;line-height:14px;font-weight:500;color:var(--dsw-alias-label-tertiary)}
.po-skill-list{display:flex;flex-direction:column;gap:5px}
.po-skill-row{display:flex;align-items:flex-start;gap:8px;flex-wrap:wrap;min-width:0}
.po-skill-chip{flex:none}
.po-skill-reason{min-width:0;flex:1 1 180px;padding-top:3px;font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary);overflow-wrap:anywhere}
.po-chip{display:inline-flex;align-items:center;gap:4px;height:24px;max-width:100%;padding:0 9px;border:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-2,transparent);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1;cursor:pointer;min-width:0;overflow:hidden}
.po-chip svg{flex:none}
.po-chip-text{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.po-chip-skill{color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 35%,transparent)}
.po-chip-active{background:color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent);color:var(--dsw-alias-brand-primary);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary) 45%,transparent)}
.po-chip:disabled{opacity:.72;cursor:default}
.po-meta-caption{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.po-summary{min-width:0;flex:1 1 auto}
.po-route-tag{flex:none;opacity:.85}
.po-refine-bar{flex:none;display:flex;align-items:center;gap:6px;padding:7px 12px;border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3)}
.po-refine-input{box-sizing:border-box;flex:1 1 auto;min-width:0;height:30px;padding:0 10px;border:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-size:12px;outline:none}
.po-refine-input:focus{border-color:var(--dsw-alias-brand-primary)}
.po-refine-input:focus-visible{border-color:var(--dsw-alias-brand-primary);outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-brand-primary));outline-offset:1px}
.po-conflict{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 12px;border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 10%,transparent);color:var(--dsw-alias-label-primary);font-size:12px}
.po-conflict-ops{display:flex;align-items:center;gap:6px;flex:none}
.po-dock-foot{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 10px 8px;border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3)}
.po-foot-left,.po-foot-right{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.po-undo-bar{box-sizing:border-box;flex:none;margin:0 auto 6px;width:calc(100% - var(--dsh-composer-side-clearance,16px) * 2 - var(--dsh-composer-dock-inset,6px) * 4);max-width:calc(var(--dsh-composer-card-max-width,760px) - var(--dsh-composer-dock-inset,6px) * 4);display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 10px;border:0;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));--dsw-elevation-stroke-color:var(--dsw-alias-border-l3);box-shadow:var(--dsw-elevation-soft);font-size:12px;color:var(--dsw-alias-label-secondary)}
.po-undo-copy{display:inline-flex;align-items:center;gap:6px}
.po-undo-ops{display:inline-flex;align-items:center;gap:4px}
.po-dock-err{margin:0;padding:6px 12px;border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3)}
.po-error{font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary)}
.po-notice{font-size:12px;line-height:18px;color:var(--dsw-alias-brand-primary)}
.po-set-loading{margin:0;padding:8px 0;font-size:12px;color:var(--dsw-alias-label-tertiary)}
@keyframes po-pulse{0%,100%{opacity:1}50%{opacity:.38}}
@media (hover:hover){
  .po-split[data-empty="true"]:hover{opacity:1}
  .po-main-btn.po-main-btn:hover,.po-drop-btn.po-drop-btn:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}
  .po-pill:hover:not(:disabled),.po-chip:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-label-primary)}
}
@media (pointer:coarse){
  .po-main-btn.po-main-btn,.po-drop-btn.po-drop-btn,.po-pill,.po-chip{min-height:36px}
  .po-main-btn.po-main-btn{min-width:36px}
  .po-drop-btn.po-drop-btn{min-width:24px}
  .po-editor,.po-refine-input{font-size:16px}
}
@media (prefers-reduced-motion:reduce){
  .po-split,.po-dot-busy,.po-caret,.po-skeleton span,.po-split[data-busy="true"] .po-spark-icon,.po-trace-dot-run,.po-trace-chev{animation:none;transition:none}
}
`,
      },
    },
  }),
})
