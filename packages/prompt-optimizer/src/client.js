window.__ModuleLoader__.load({
  id: 'dsh-prompt-optimizer',
  factory(require) {
    const React = require('react')
    let prim = {}
    try { prim = require('@deepseek-ai/dsh-client-ui-primitives') ?? {} } catch {}
    const {
      Button,
      DiffBlock,
      Input,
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
      IconTrashOutlineRegular,
      IconEditOutlineRegular,
      IconStopFillRegular,
    } = prim

    const h = React.createElement
    const NS = 'promptOptimizer'
    const OP_PATH = '/prompt-optimizer/op'

    const EN = {
      title: 'Prompt Optimizer',
      settingsTitle: 'Prompt Optimizer',
      settingsDesc: 'Configure the default optimization style, model, and custom skill-backed presets.',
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
      missingLabel: 'Optional additions',
      addedTag: 'Added',
      openSettings: 'Modes & model settings…',
      defaultBehavior: 'Default behavior',
      defaultModeLabel: 'Default mode',
      defaultContextLabel: 'Include recent conversation context by default',
      defaultContextHint: 'Helps resolve references like “fix this bug” without writing anything to the main chat.',
      defaultToolsLabel: 'Allow read-only tools & local skills by default',
      defaultToolsHint: 'Lets Poteto, Sharpen, and skill-backed modes inspect workspace files, load skills, and read skill references (strictly read-only).',
      modelSection: 'Optimizer model',
      modelHint: 'Use the current chat model or pick a faster dedicated model for prompt rewriting.',
      followSession: 'Follow active session model',
      searchModels: 'Filter models…',
      reasoningEffort: 'Reasoning effort',
      modelDefault: 'Model default',
      unavailable: '(unavailable)',
      customModes: 'Custom modes',
      customModesHint: 'Bind any installed local skill or write your own optimization instructions.',
      newMode: 'New mode',
      editMode: 'Edit mode',
      modeName: 'Name',
      modeNamePlaceholder: 'e.g. Reframe / RFC Polish',
      modeDesc: 'Short description (optional)',
      modeDescPlaceholder: 'Shown in the mode menu',
      bindSkill: 'Local skill (optional)',
      noSkill: 'None (instructions only)',
      customInstruction: 'Optimization instructions',
      customInstructionPlaceholder: 'Describe how the prompt should be rewritten (optional if a skill is bound)',
      saveMode: 'Done',
      deleteMode: 'Delete',
      noCustomModes: 'No custom modes yet.',
      saveSettings: 'Save changes',
      saving: 'Saving…',
      saved: 'Settings saved',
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
      settingsDesc: '配置默认优化模式、专用模型，以及绑定本机 Skill 或自定义规则的优化预设。',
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
      missingLabel: '可点选补充',
      addedTag: '已添加',
      openSettings: '配置模式与模型…',
      defaultBehavior: '默认行为',
      defaultModeLabel: '默认一键模式',
      defaultContextLabel: '默认参考最近几轮对话',
      defaultContextHint: '让“把这个 bug 修了”这类省略表达也能被准确理解，不污染主会话。',
      defaultToolsLabel: '默认启用只读工具与 Skill 调用',
      defaultToolsHint: '让 Poteto、深度锐化等模式可真实加载 Skill、阅读引用文档并检索工作区代码（严格只读，不修改任何文件）。',
      modelSection: '优化模型',
      modelHint: '默认跟随当前会话模型，也可以单独指定更快的模型来重写提示词。',
      followSession: '跟随当前会话模型',
      searchModels: '筛选模型…',
      reasoningEffort: '推理强度',
      modelDefault: '模型默认',
      unavailable: '（不可用）',
      customModes: '自定义模式',
      customModesHint: '直接绑定本机已安装的任意 Skill，或填写自定义优化指令。',
      newMode: '新建模式',
      editMode: '编辑模式',
      modeName: '名称',
      modeNamePlaceholder: '例如：专业术语重构 / 文档润色',
      modeDesc: '简短说明（可选）',
      modeDescPlaceholder: '显示在模式切换菜单中',
      bindSkill: '绑定本机 Skill（可选）',
      noSkill: '不绑定（仅使用下方指令）',
      customInstruction: '优化指令',
      customInstructionPlaceholder: '描述希望如何重写提示词（已绑定 Skill 时可留空作为补充规则）',
      saveMode: '完成',
      deleteMode: '删除',
      noCustomModes: '暂无自定义模式。',
      saveSettings: '保存设置',
      saving: '保存中…',
      saved: '设置已保存',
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

    function toggleSkillPrefix(text, skill) {
      const current = String(text ?? '')
      if (!skill) return current
      const re = new RegExp(`^\\s*${escapeRegExp(skill)}(?:[ \\t]+|\\r?\\n)?`)
      if (re.test(current)) return current.replace(re, '')
      return `${skill} ${current.trimStart()}`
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
        if (!res.ok) throw new Error(text || `HTTP ${res.status}`)
        return JSON.parse(text)
      }
      const reader = res.body.getReader()
      const dec = new TextDecoder()
      let buf = ''
      let doneValue
      let errMsg = ''
      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buf += dec.decode(value, { stream: true })
          let nl = buf.indexOf('\n')
          while (nl >= 0) {
            const line = buf.slice(0, nl).trim()
            buf = buf.slice(nl + 1)
            if (line) {
              const msg = JSON.parse(line)
              if (msg.type === 'error') errMsg = msg.message || 'Request failed'
              else if (msg.type === 'done') doneValue = msg.value
              else if (onEvent) onEvent(msg)
            }
            nl = buf.indexOf('\n')
          }
        }
        const tail = buf.trim()
        if (tail) {
          const msg = JSON.parse(tail)
          if (msg.type === 'error') errMsg = msg.message || 'Request failed'
          else if (msg.type === 'done') doneValue = msg.value
          else if (onEvent) onEvent(msg)
        }
      } finally {
        try { reader.releaseLock() } catch {}
      }
      if (errMsg) throw new Error(errMsg)
      if (!res.ok && doneValue === undefined) throw new Error(`HTTP ${res.status}`)
      return doneValue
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
      const listeners = new Set()

      const notify = () => { listeners.forEach(fn => fn()) }

      const emptySession = () => ({
        open: false,
        phase: 'idle',
        modeId: config.settings.defaultMode || 'poteto',
        includeContext: config.settings.includeContext !== false,
        useTools: config.settings.useTools !== false,
        originalDraft: '',
        sourceText: '',
        selectionOnly: false,
        span: null,
        draftRev: 0,
        streamPreview: '',
        editedText: '',
        result: null,
        meta: null,
        toolTrace: [],
        traceOpen: false,
        showDiff: false,
        refineOpen: false,
        refineText: '',
        addedChecks: {},
        error: '',
        conflict: false,
        undo: null,
        seq: 0,
      })

      const getSession = sessionId => {
        if (!sessionId) return emptySession()
        let entry = sessions.get(sessionId)
        if (!entry) {
          entry = emptySession()
          sessions.set(sessionId, entry)
        }
        return entry
      }

      const patchSession = (sessionId, patch) => {
        if (!sessionId) return
        const prev = getSession(sessionId)
        const next = typeof patch === 'function' ? patch(prev) : { ...prev, ...patch }
        sessions.set(sessionId, next)
        notify()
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
        notify()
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
        notify()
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
        notify()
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
        })
      }

      const closeSession = sessionId => {
        abortSession(sessionId)
        patchSession(sessionId, {
          open: false,
          phase: 'idle',
          error: '',
          conflict: false,
          refineOpen: false,
          refineText: '',
        })
      }

      return {
        subscribe(fn) {
          listeners.add(fn)
          return () => listeners.delete(fn)
        },
        getConfig: () => config,
        getSession,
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
          notify()
        },
        closeSettingsModal() {
          settingsModalOpen = false
          notify()
        },
        disposeAll() {
          for (const ctrl of controllers.values()) {
            try { ctrl.abort() } catch {}
          }
          controllers.clear()
          sessions.clear()
        },
      }
    }

    let tmpModeCounter = 0
    function nextTmpModeId() {
      tmpModeCounter += 1
      return `mode-${Date.now().toString(36)}-${tmpModeCounter}`
    }

    function renderIcon(IconComp, size = 15, extra = {}) {
      return IconComp ? h(IconComp, { size, ...extra }) : null
    }

    function renderButton(props, ...children) {
      if (Button) return h(Button, props, ...children)
      const { variant: _variant, size: _size, icon, ...rest } = props
      return h('button', { type: 'button', ...rest }, icon || null, ...children)
    }

    function MenuSelect({ label, selectedId, items, onSelect, className = '', ariaLabel, disabled = false }) {
      const [open, setOpen] = React.useState(false)
      const anchorRef = React.useRef(null)
      return h(React.Fragment, null,
        renderButton({
          ref: anchorRef,
          variant: 'secondary',
          size: 'sm',
          disabled,
          className: `po-menu-trigger${className ? ` ${className}` : ''}`,
          'aria-label': ariaLabel || label,
          'aria-haspopup': 'menu',
          'aria-expanded': open,
          onClick: () => setOpen(v => !v),
        },
        h('span', { className: 'po-menu-trigger-text' }, label),
        renderIcon(IconChevronDownOutlineRegular, 12, { className: 'po-menu-trigger-chev' })),
        Menu
          ? h(Menu, {
            open: open && !disabled,
            portal: true,
            anchorRef,
            side: 'bottom',
            align: 'start',
            autoFocus: true,
            selectedId,
            items,
            onSelect: id => {
              setOpen(false)
              onSelect(id)
            },
            onClose: () => setOpen(false),
          })
          : null)
    }

    function renderTip(label, child, opts = {}) {
      if (!Tooltip || !label) return child
      return h(Tooltip, { label, side: opts.side || 'top', portal: true, disabled: Boolean(opts.disabled) }, child)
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
          return React.useSyncExternalStore(store.subscribe, store.getConfig)
        }

        function useSessionSnap(sessionId) {
          return React.useSyncExternalStore(
            store.subscribe,
            () => store.getSession(sessionId),
          )
        }

        function useModalOpen() {
          return React.useSyncExternalStore(store.subscribe, store.isModalOpen)
        }

        function SettingsPanel({ sessionId, onSaved }) {
          useLocaleSnap()
          const cfg = useStoreConfig()
          const [draft, setDraft] = React.useState(null)
          const [filter, setFilter] = React.useState('')
          const [editingMode, setEditingMode] = React.useState(null)
          const [saving, setSaving] = React.useState(false)
          const [error, setError] = React.useState('')
          const [notice, setNotice] = React.useState('')
          const loadedRef = React.useRef(false)

          React.useEffect(() => {
            if (loadedRef.current) return
            loadedRef.current = true
            void store.loadConfig({ includeCatalog: true, includeSkills: true, sessionId })
          }, [sessionId])

          React.useEffect(() => {
            if (cfg.loaded && !draft) {
              setDraft({
                ...cfg.settings,
                customModes: (cfg.settings.customModes || []).map(m => ({ ...m })),
              })
            }
          }, [cfg.loaded, cfg.settings, draft])

          const form = draft || cfg.settings
          const allModes = [
            ...DEFAULT_CLIENT_MODES,
            ...(form.customModes || []),
          ]
          const groups = cfg.groups || []
          const q = filter.trim().toLowerCase()
          const filteredGroups = React.useMemo(() => {
            if (!q) return groups
            return groups
              .map(g => ({
                ...g,
                models: (g.models || []).filter(m =>
                  `${g.name || g.id} ${m.name || m.id}`.toLowerCase().includes(q),
                ),
              }))
              .filter(g => g.models.length > 0)
          }, [groups, q])

          const selectedModel = React.useMemo(() => {
            if (!form.provider || !form.model) return null
            return groups.find(g => g.id === form.provider)?.models?.find(m => m.id === form.model) || null
          }, [groups, form.provider, form.model])

          const efforts = selectedModel?.reasoning?.efforts || []
          const dirty = React.useMemo(() => {
            if (!draft) return false
            return JSON.stringify(draft) !== JSON.stringify(cfg.settings)
          }, [draft, cfg.settings])

          const patch = fn => {
            setDraft(prev => {
              const base = prev || { ...cfg.settings, customModes: (cfg.settings.customModes || []).map(m => ({ ...m })) }
              return typeof fn === 'function' ? fn(base) : { ...base, ...fn }
            })
            setError('')
            setNotice('')
          }

          const commitCustomMode = () => {
            if (!editingMode) return
            const name = editingMode.name.trim()
            const skillName = editingMode.skillName.trim()
            const instruction = editingMode.instruction.trim()
            if (!name || (!skillName && !instruction)) return
            patch(prev => {
              const list = [...(prev.customModes || [])]
              const item = {
                id: editingMode.id || nextTmpModeId(),
                builtin: false,
                name,
                description: editingMode.description.trim(),
                skillName,
                instruction,
              }
              const idx = list.findIndex(m => m.id === item.id)
              if (idx >= 0) list[idx] = item
              else list.push(item)
              return { ...prev, customModes: list }
            })
            setEditingMode(null)
          }

          const removeCustomMode = id => {
            patch(prev => {
              const list = (prev.customModes || []).filter(m => m.id !== id)
              const nextDefault = prev.defaultMode === id ? 'poteto' : prev.defaultMode
              return { ...prev, defaultMode: nextDefault, customModes: list }
            })
          }

          const save = async () => {
            if (!draft || saving) return
            setSaving(true)
            setError('')
            setNotice('')
            try {
              const saved = await callOp({ action: 'save_settings', settings: draft })
              store.applySaved(saved)
              setDraft({
                ...saved.settings,
                customModes: (saved.settings.customModes || []).map(m => ({ ...m })),
              })
              setNotice(t('saved'))
              if (onSaved) onSaved()
            } catch (e) {
              setError(e?.message || String(e))
            } finally {
              setSaving(false)
            }
          }

          return h('div', { className: 'po-settings' },
            h('p', { className: 'po-set-desc' }, t('settingsDesc')),

            h('section', { className: 'po-set-card' },
              h('h4', { className: 'po-set-heading' }, t('defaultBehavior')),
              h('div', { className: 'po-set-row' },
                h('span', { className: 'po-set-label' }, t('defaultModeLabel')),
                h(MenuSelect, {
                  ariaLabel: t('defaultModeLabel'),
                  label: modeDisplayName(allModes.find(m => m.id === (form.defaultMode || 'poteto')) || allModes[0], t),
                  selectedId: form.defaultMode || 'poteto',
                  items: allModes.map(m => ({ id: m.id, label: modeDisplayName(m, t) })),
                  onSelect: id => patch({ defaultMode: id }),
                })),
              h('label', { className: 'po-check-row' },
                h('input', {
                  type: 'checkbox',
                  checked: form.includeContext !== false,
                  onChange: e => patch({ includeContext: e.target.checked }),
                }),
                h('span', { className: 'po-check-copy' },
                  h('span', { className: 'po-check-title' }, t('defaultContextLabel')),
                  h('span', { className: 'po-set-muted' }, t('defaultContextHint')))),
              h('label', { className: 'po-check-row' },
                h('input', {
                  type: 'checkbox',
                  checked: form.useTools !== false,
                  onChange: e => patch({ useTools: e.target.checked }),
                }),
                h('span', { className: 'po-check-copy' },
                  h('span', { className: 'po-check-title' }, t('defaultToolsLabel')),
                  h('span', { className: 'po-set-muted' }, t('defaultToolsHint'))))),

            h('section', { className: 'po-set-card' },
              h('h4', { className: 'po-set-heading' }, t('modelSection')),
              h('p', { className: 'po-set-muted' }, t('modelHint')),
              groups.length > 0
                ? h(React.Fragment, null,
                  Input
                    ? h(Input, {
                      value: filter,
                      onChange: e => setFilter(e.target.value),
                      placeholder: t('searchModels'),
                      className: 'po-filter-input',
                    })
                    : h('input', {
                      type: 'search',
                      value: filter,
                      onChange: e => setFilter(e.target.value),
                      placeholder: t('searchModels'),
                      className: 'po-text-input',
                    }),
                  h('div', { className: 'po-set-row' },
                    h(MenuSelect, {
                      className: 'po-menu-trigger-wide',
                      ariaLabel: t('modelSection'),
                      label: form.provider && form.model
                        ? (selectedModel ? `${selectedModel.name || selectedModel.id} (${form.provider})` : `${form.provider} / ${form.model} ${t('unavailable')}`)
                        : t('followSession'),
                      selectedId: form.provider && form.model ? JSON.stringify([form.provider, form.model]) : '__follow__',
                      items: [
                        { id: '__follow__', label: t('followSession') },
                        ...filteredGroups.flatMap(g => [
                          { type: 'label', id: `grp:${g.id}`, text: g.name || g.id },
                          ...(g.models || []).map(m => ({
                            id: JSON.stringify([g.id, m.id]),
                            label: m.name || m.id,
                          })),
                        ]),
                      ],
                      onSelect: id => {
                        if (id === '__follow__') {
                          patch({ provider: '', model: '', reasoningEffort: '' })
                          return
                        }
                        try {
                          const [provider, model] = JSON.parse(id)
                          patch({ provider, model, reasoningEffort: '' })
                        } catch {}
                      },
                    })),
                  efforts.length > 0
                    ? h('div', { className: 'po-set-row' },
                      h('span', { className: 'po-set-label' }, t('reasoningEffort')),
                      h(MenuSelect, {
                        ariaLabel: t('reasoningEffort'),
                        label: efforts.find(ef => ef.id === form.reasoningEffort)?.label || form.reasoningEffort || t('modelDefault'),
                        selectedId: form.reasoningEffort || '__default__',
                        items: [
                          { id: '__default__', label: t('modelDefault') },
                          ...efforts.map(ef => ({ id: ef.id, label: ef.label || ef.id })),
                        ],
                        onSelect: id => patch({ reasoningEffort: id === '__default__' ? '' : id }),
                      }))
                    : null)
                : h('p', { className: 'po-set-muted' }, cfg.loading ? t('loading') : t('followSession'))),

            h('section', { className: 'po-set-card' },
              h('div', { className: 'po-set-head-bar' },
                h('div', null,
                  h('h4', { className: 'po-set-heading' }, t('customModes')),
                  h('p', { className: 'po-set-muted' }, t('customModesHint'))),
                renderButton({
                  variant: 'secondary',
                  size: 'sm',
                  className: 'po-nowrap-btn',
                  icon: renderIcon(IconPlusOutlineRegular, 14),
                  onClick: () => setEditingMode({ id: '', name: '', description: '', skillName: '', instruction: '' }),
                }, t('newMode'))),

              editingMode
                ? h('div', { className: 'po-mode-editor' },
                  h('div', { className: 'po-field' },
                    h('label', { className: 'po-set-label' }, t('modeName')),
                    h('input', {
                      type: 'text',
                      className: 'po-text-input',
                      value: editingMode.name,
                      placeholder: t('modeNamePlaceholder'),
                      onChange: e => setEditingMode(v => ({ ...v, name: e.target.value })),
                    })),
                  h('div', { className: 'po-field' },
                    h('label', { className: 'po-set-label' }, t('modeDesc')),
                    h('input', {
                      type: 'text',
                      className: 'po-text-input',
                      value: editingMode.description,
                      placeholder: t('modeDescPlaceholder'),
                      onChange: e => setEditingMode(v => ({ ...v, description: e.target.value })),
                    })),
                  h('div', { className: 'po-field' },
                    h('span', { className: 'po-set-label' }, t('bindSkill')),
                    h(MenuSelect, {
                      className: 'po-menu-trigger-wide',
                      ariaLabel: t('bindSkill'),
                      label: editingMode.skillName ? `/${editingMode.skillName}` : t('noSkill'),
                      selectedId: editingMode.skillName || '__none__',
                      items: [
                        { id: '__none__', label: t('noSkill') },
                        ...(cfg.availableSkills || []).map(s => ({
                          id: s.name,
                          label: `/${s.name}${s.description ? ` · ${s.description.slice(0, 48)}` : ''}`,
                        })),
                      ],
                      onSelect: id => setEditingMode(v => ({ ...v, skillName: id === '__none__' ? '' : id })),
                    })),
                  h('div', { className: 'po-field' },
                    h('label', { className: 'po-set-label' }, t('customInstruction')),
                    h('textarea', {
                      className: 'po-set-textarea',
                      rows: 3,
                      value: editingMode.instruction,
                      placeholder: t('customInstructionPlaceholder'),
                      onChange: e => setEditingMode(v => ({ ...v, instruction: e.target.value })),
                    })),
                  h('div', { className: 'po-editor-actions' },
                    renderButton({ variant: 'ghost', size: 'sm', onClick: () => setEditingMode(null) }, t('cancel')),
                    renderButton({
                      variant: 'primary',
                      size: 'sm',
                      disabled: !editingMode.name.trim() || (!editingMode.skillName.trim() && !editingMode.instruction.trim()),
                      onClick: commitCustomMode,
                    }, t('saveMode'))))
                : null,

              (form.customModes || []).length === 0
                ? h('p', { className: 'po-set-muted' }, t('noCustomModes'))
                : h('div', { className: 'po-mode-list' },
                  (form.customModes || []).map(m =>
                    h('div', { key: m.id, className: 'po-mode-item' },
                      h('div', { className: 'po-mode-item-body' },
                        h('div', { className: 'po-mode-item-name' }, m.name),
                        h('div', { className: 'po-set-muted po-truncate' },
                          [m.skillName ? `/${m.skillName}` : '', m.description || m.instruction].filter(Boolean).join(' · '))),
                      h('div', { className: 'po-mode-item-ops' },
                        renderButton({
                          variant: 'ghost',
                          size: 'sm',
                          'aria-label': t('editMode'),
                          icon: renderIcon(IconEditOutlineRegular, 14),
                          onClick: () => setEditingMode({ ...m }),
                        }),
                        renderButton({
                          variant: 'ghost',
                          size: 'sm',
                          'aria-label': t('deleteMode'),
                          icon: renderIcon(IconTrashOutlineRegular, 14),
                          onClick: () => removeCustomMode(m.id),
                        })))))),

            error ? h('p', { className: 'po-error', role: 'alert' }, error) : null,
            notice ? h('p', { className: 'po-notice', role: 'status' }, notice) : null,
            h('div', { className: 'po-set-footer' },
              renderButton({
                variant: 'primary',
                size: 'sm',
                disabled: saving || !dirty,
                onClick: save,
              }, saving ? t('saving') : t('saveSettings'))))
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
                    store.openSettingsModal(sessionId)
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
                size: 'lg',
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
                e.preventDefault()
                e.stopPropagation()
                if (snap.phase === 'streaming') store.stopSession(sessionId)
                else store.closeSession(sessionId)
              }
            }
            document.addEventListener('keydown', onKeyDown, true)
            return () => document.removeEventListener('keydown', onKeyDown, true)
          }, [snap.open, snap.phase, sessionId])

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
          const suggestedSkill = snap.result?.suggestedSkill || ''
          const suggestedReason = snap.result?.suggestedSkillReason || ''
          const skillApplied = Boolean(suggestedSkill && hasSkillPrefix(snap.editedText, suggestedSkill))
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
                  traceItems.map(item =>
                    h('div', { key: item.id, className: 'po-trace-row' },
                      h('span', {
                        className: item.status === 'running'
                          ? 'po-trace-dot po-trace-dot-run'
                          : item.status === 'error' ? 'po-trace-dot po-trace-dot-err' : 'po-trace-dot po-trace-dot-ok',
                        'aria-hidden': true,
                      }),
                      h('span', { className: 'po-trace-act' }, toolActionLabel(item.name, t)),
                      formatTraceDetail(item, t) ? h('span', { className: 'po-trace-detail' }, formatTraceDetail(item, t)) : null,
                      formatTraceSummary(item, t) ? h('span', { className: 'po-trace-sum' }, formatTraceSummary(item, t)) : null)))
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
                      traceItems.map(item =>
                        h('div', { key: item.id, className: 'po-trace-row' },
                          h('span', {
                            className: item.status === 'error' ? 'po-trace-dot po-trace-dot-err' : 'po-trace-dot po-trace-dot-ok',
                            'aria-hidden': true,
                          }),
                          h('span', { className: 'po-trace-act' }, toolActionLabel(item.name, t)),
                          formatTraceDetail(item, t) ? h('span', { className: 'po-trace-detail' }, formatTraceDetail(item, t)) : null,
                          formatTraceSummary(item, t) ? h('span', { className: 'po-trace-sum' }, formatTraceSummary(item, t)) : null)))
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

          !streaming && (suggestedSkill || missingChecks.length > 0 || summary)
            ? h('div', { className: 'po-meta-strip' },
              suggestedSkill || missingChecks.length > 0
                ? h('div', { className: 'po-chips' },
                  suggestedSkill
                    ? renderTip(suggestedReason || t('suggestedPrefix'),
                      h('button', {
                        type: 'button',
                        className: skillApplied ? 'po-chip po-chip-active' : 'po-chip po-chip-skill',
                        'aria-pressed': skillApplied,
                        onClick: () => {
                          store.patchSession(sessionId, {
                            editedText: toggleSkillPrefix(snap.editedText, suggestedSkill),
                          })
                        },
                      },
                      renderIcon(skillApplied ? IconCheckOutlineRegular : IconPlusOutlineRegular, 12),
                      h('span', null, suggestedSkill)))
                    : null,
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
                      h('span', null, added ? `${item.label} · ${t('addedTag')}` : item.label)))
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
                variant: 'secondary',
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
                  variant: 'secondary',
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
                  onClick: () => store.openSettingsModal(sessionId),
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
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': {
        text: () => `
.po-split{display:inline-flex;align-items:center;height:28px;border-radius:var(--dsw-radius-sm,8px);transition:opacity .15s,background-color .15s}
.po-split[data-empty="true"]{opacity:.52}
.po-split[data-active="true"]{background:color-mix(in srgb,var(--dsw-alias-brand-primary,#3b82f6) 10%,transparent)}
.po-main-btn.po-main-btn,.po-drop-btn.po-drop-btn{display:inline-flex;align-items:center;justify-content:center;height:28px;min-width:24px;padding:0;border:0;background:transparent;color:var(--dsw-alias-label-secondary);border-radius:var(--dsw-radius-sm,8px);cursor:pointer}
.po-main-btn.po-main-btn{width:28px}
.po-drop-btn.po-drop-btn{width:16px;min-width:16px;margin-left:-3px;opacity:.75}
.po-split[data-active="true"] .po-main-btn,.po-split[data-busy="true"] .po-main-btn{color:var(--dsw-alias-brand-primary,#3b82f6)}
.po-stop-icon{color:var(--dsw-alias-state-error-primary,#dc2626)}
.po-split[data-busy="true"] .po-spark-icon{animation:po-pulse 1.2s ease-in-out infinite}
.po-menu-row{display:flex;flex-direction:column;gap:2px;min-width:0;max-width:260px}
.po-menu-name{font-size:13px;line-height:18px;font-weight:500;color:var(--dsw-alias-label-primary)}
.po-menu-desc{font-size:11px;line-height:15px;color:var(--dsw-alias-label-tertiary);white-space:normal;overflow-wrap:anywhere}
.po-dock{box-sizing:border-box;flex:none;margin:0 auto 8px;width:calc(100% - var(--dsh-composer-side-clearance,16px) * 2 - var(--dsh-composer-dock-inset,6px) * 4);max-width:calc(var(--dsh-composer-card-max-width,760px) - var(--dsh-composer-dock-inset,6px) * 4);border:0;border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-soft);overflow:hidden;display:flex;flex-direction:column}
@media (max-width:600px),(hover:none),(pointer:coarse){.po-dock,.po-undo-bar{width:calc(100% - 16px)}}
.po-dock-head{flex:none;display:flex;align-items:center;gap:6px 8px;padding:8px 10px 7px 12px;border-bottom:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);flex-wrap:wrap}
.po-dock-title-group{order:1;display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 auto}
.po-dock-status{font-size:12px;font-weight:500;color:var(--dsw-alias-label-primary);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.po-dot{width:7px;height:7px;border-radius:50%;corner-shape:round;flex:none;background:var(--dsw-alias-brand-primary,#3b82f6)}
.po-dot-err{background:var(--dsw-alias-state-error-primary,#dc2626)}
.po-dot-busy{animation:po-pulse 1s ease-in-out infinite}
.po-dock-pills{order:2;display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.po-dock-close{order:3;flex:none}
@media (max-width:560px){.po-dock-close{order:2}.po-dock-pills{order:3;flex-basis:100%}.po-trace-sum{max-width:34%}}
.po-pill{display:inline-flex;align-items:center;gap:4px;height:24px;padding:0 8px;border:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);border-radius:999px;corner-shape:round;background:transparent;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1;cursor:pointer;white-space:nowrap}
.po-pill-on{color:var(--dsw-alias-brand-primary,#3b82f6);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#3b82f6) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#3b82f6) 10%,transparent)}
.po-pill:disabled{opacity:.55;cursor:default}
.po-badge{display:inline-flex;align-items:center;height:20px;padding:0 6px;border-radius:var(--dsw-radius-xs,4px);background:color-mix(in srgb,var(--dsw-alias-brand-primary,#3b82f6) 12%,transparent);color:var(--dsw-alias-brand-primary,#3b82f6);font-size:11px;font-weight:500;flex:none}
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
.po-caret{display:inline-block;width:6px;height:14px;margin-left:2px;vertical-align:-2px;border-radius:1px;background:var(--dsw-alias-brand-primary,#3b82f6);animation:po-pulse .9s step-end infinite}
.po-skeleton{display:flex;flex-direction:column;gap:8px;padding:4px 0}
.po-skeleton span{display:block;height:12px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-border-l3);opacity:.55;animation:po-pulse 1.2s ease-in-out infinite}
.po-skeleton span:nth-child(2){width:82%}
.po-skeleton span:nth-child(3){width:56%}
.po-editor{box-sizing:border-box;width:100%;min-height:68px;max-height:240px;padding:6px 8px;border:var(--dsh-hairline-width,.5px) solid transparent;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1,transparent);color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:1.55;resize:vertical;outline:none;overscroll-behavior:contain}
.po-editor:focus{border-color:var(--dsw-alias-brand-primary,#3b82f6)}
.po-diff-wrap{max-height:240px;overflow-y:auto;overscroll-behavior:contain}
.po-meta-strip{flex:none;display:flex;flex-direction:column;gap:6px;padding:7px 12px;border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);background:color-mix(in srgb,var(--dsw-alias-bg-layer-1,transparent) 55%,transparent)}
.po-chips{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.po-chip{display:inline-flex;align-items:center;gap:4px;height:24px;max-width:100%;padding:0 9px;border:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-layer-2,transparent);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1;cursor:pointer;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.po-chip-skill{color:var(--dsw-alias-brand-primary,#3b82f6);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#3b82f6) 35%,transparent)}
.po-chip-active{background:color-mix(in srgb,var(--dsw-alias-brand-primary,#3b82f6) 14%,transparent);color:var(--dsw-alias-brand-primary,#3b82f6);border-color:color-mix(in srgb,var(--dsw-alias-brand-primary,#3b82f6) 45%,transparent)}
.po-chip:disabled{opacity:.72;cursor:default}
.po-meta-caption{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.po-summary{min-width:0;flex:1 1 auto}
.po-route-tag{flex:none;opacity:.85}
.po-refine-bar{flex:none;display:flex;align-items:center;gap:6px;padding:7px 12px;border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3)}
.po-refine-input{box-sizing:border-box;flex:1 1 auto;min-width:0;height:30px;padding:0 10px;border:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1,transparent);color:var(--dsw-alias-label-primary);font-size:12px;outline:none}
.po-refine-input:focus{border-color:var(--dsw-alias-brand-primary,#3b82f6)}
.po-conflict{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 12px;border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#d97706) 10%,transparent);color:var(--dsw-alias-label-primary);font-size:12px}
.po-conflict-ops{display:flex;align-items:center;gap:6px;flex:none}
.po-dock-foot{flex:none;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding:7px 10px 8px;border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3)}
.po-foot-left,.po-foot-right{display:flex;align-items:center;gap:4px;flex-wrap:wrap}
.po-undo-bar{box-sizing:border-box;flex:none;margin:0 auto 6px;width:calc(100% - var(--dsh-composer-side-clearance,16px) * 2 - var(--dsh-composer-dock-inset,6px) * 4);max-width:calc(var(--dsh-composer-card-max-width,760px) - var(--dsh-composer-dock-inset,6px) * 4);display:flex;align-items:center;justify-content:space-between;gap:8px;padding:5px 10px;border:0;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));--dsw-elevation-stroke-color:var(--dsw-alias-border-l3);box-shadow:var(--dsw-elevation-soft);font-size:12px;color:var(--dsw-alias-label-secondary)}
.po-undo-copy{display:inline-flex;align-items:center;gap:6px}
.po-undo-ops{display:inline-flex;align-items:center;gap:4px}
.po-dock-err{margin:0;padding:6px 12px;border-top:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3)}
.po-error{font-size:12px;line-height:18px;color:var(--dsw-alias-state-error-primary,#dc2626)}
.po-notice{font-size:12px;line-height:18px;color:var(--dsw-alias-brand-primary,#3b82f6)}
.po-settings{display:flex;flex-direction:column;gap:14px;padding:2px 0}
.po-set-desc{margin:0;font-size:13px;line-height:1.5;color:var(--dsw-alias-label-secondary)}
.po-set-card{display:flex;flex-direction:column;gap:10px;padding:12px 14px;border:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base))}
.po-set-heading{margin:0;font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary)}
.po-set-head-bar{display:flex;align-items:flex-start;justify-content:space-between;gap:10px}
.po-nowrap-btn.po-nowrap-btn{flex:none;white-space:nowrap}
.po-set-row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.po-set-label{font-size:12px;font-weight:500;color:var(--dsw-alias-label-primary)}
.po-set-muted{margin:0;font-size:12px;line-height:1.45;color:var(--dsw-alias-label-tertiary)}
.po-truncate{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.po-menu-trigger.po-menu-trigger{display:inline-flex;align-items:center;justify-content:space-between;gap:8px;min-width:180px;max-width:100%;border:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);background:var(--dsw-alias-bg-base)}
.po-menu-trigger-wide.po-menu-trigger-wide{width:100%}
.po-menu-trigger-text{min-width:0;flex:1 1 auto;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.po-menu-trigger-chev{flex:none;opacity:.72}
.po-text-input,.po-set-textarea{box-sizing:border-box;border:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-2,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;outline:none}
.po-text-input{width:100%;height:32px;padding:0 10px}
.po-set-textarea{width:100%;padding:8px 10px;line-height:1.5;resize:vertical}
.po-text-input:focus,.po-set-textarea:focus{border-color:var(--dsw-alias-brand-primary,#3b82f6)}
.po-check-row{display:flex;align-items:flex-start;gap:8px;cursor:pointer}
.po-check-row input{margin-top:3px;flex:none}
.po-check-copy{display:flex;flex-direction:column;gap:2px}
.po-check-title{font-size:13px;color:var(--dsw-alias-label-primary)}
.po-mode-editor{display:flex;flex-direction:column;gap:8px;padding:10px;border:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-2,transparent)}
.po-field{display:flex;flex-direction:column;gap:4px}
.po-editor-actions,.po-set-footer{display:flex;align-items:center;justify-content:flex-end;gap:8px}
.po-mode-list{display:flex;flex-direction:column;gap:6px}
.po-mode-item{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 10px;border:var(--dsh-hairline-width,.5px) solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-2,transparent)}
.po-mode-item-body{min-width:0;flex:1 1 auto;display:flex;flex-direction:column;gap:2px}
.po-mode-item-name{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary)}
.po-mode-item-ops{display:flex;align-items:center;gap:2px;flex:none}
@keyframes po-pulse{0%,100%{opacity:1}50%{opacity:.38}}
@media (hover:hover){
  .po-split[data-empty="true"]:hover{opacity:1}
  .po-main-btn.po-main-btn:hover,.po-drop-btn.po-drop-btn:hover{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.1))}
  .po-pill:hover:not(:disabled),.po-chip:hover:not(:disabled){border-color:var(--dsw-alias-brand-primary,#3b82f6);color:var(--dsw-alias-label-primary)}
}
@media (pointer:coarse){
  .po-main-btn.po-main-btn,.po-drop-btn.po-drop-btn,.po-pill,.po-chip{min-height:36px}
  .po-main-btn.po-main-btn{min-width:36px}
  .po-drop-btn.po-drop-btn{min-width:24px}
  .po-editor,.po-refine-input,.po-text-input,.po-set-textarea{font-size:16px}
}
@media (prefers-reduced-motion:reduce){
  .po-split,.po-dot-busy,.po-caret,.po-skeleton span,.po-split[data-busy="true"] .po-spark-icon,.po-trace-dot-run,.po-trace-chev{animation:none;transition:none}
}
`,
      },
    },
  }),
})
