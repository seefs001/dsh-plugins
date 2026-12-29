window.__ModuleLoader__.load({
  id: 'dsh-artifacts',
  chunk: 'client.viewer.js',
  factory(require) {
    const React = require('react')
    const { createElement: h, useState, useRef, useEffect, useMemo, useCallback } = React
    const {
      Button, Modal, Checkbox, Menu, SegmentedControl, StateDot, Tag, Tooltip, fileSizeText,
      IconChevronDownOutlineRegular, IconChevronLeftOutlineRegular, IconCloseOutlineRegular,
      IconCopyOutlineRegular, IconDatabaseOutlineRegular, IconEllipsisOutlineRegular,
      IconFolderOpenOutlineRegular, IconFullscreenOutlineRegular, IconInfoOutlineRegular,
      IconLinkOutlineRegular, IconPanelLeftOutlineRegular, IconRefreshOutlineRegular,
      IconRightUpOutlineRegular, IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')

    const protocol = 'seefs-artifacts/v1'
    const isTheme = value => value === 'light' || value === 'dark'
    const isName = value => typeof value === 'string' && value.trim().length > 0

    function mountArtifact(container, options) {
      const { id, mode = 'compact', origin = location.origin, theme, title = '叠作 · 作品', onEvent, onClose } = options
      if (typeof container?.append !== 'function') throw new TypeError('请选择作品容器')
      const app = new URL(origin)
      if (origin !== app.origin || !/^https?:\/\/(?:[a-z0-9._-]+|\[[a-f0-9:]+\])(?::\d+)?$/.test(origin) || location.origin === 'null') {
        throw new TypeError('请使用完整的 HTTP 或 HTTPS 来源，不含路径')
      }
      if (!isName(id) || id === '.' || id === '..' || /[\\/]/.test(id)) throw new TypeError('请输入作品 ID，而非链接')
      if (!['compact', 'full', 'run'].includes(mode)) throw new TypeError('未知的嵌入模式')
      if (theme !== undefined && !isTheme(theme)) throw new TypeError('未知的主题')
      const { revision, readOnly = revision !== undefined } = options
      if (typeof readOnly !== 'boolean' || (revision !== undefined && (!readOnly || !Number.isSafeInteger(revision) || revision < 1))) {
        throw new TypeError('交付版本必须是正整数，且只能以只读模式打开')
      }
      const freshness = new Map()
      const data = new Map(Object.entries(structuredClone(options.data ?? {})))
      const actions = new Map(Object.entries(options.actions ?? {}))
      const targets = (options.targets ?? []).map(target => ({ id: target.id, label: target.label }))
      if (![...data.keys(), ...actions.keys()].every(isName) || [...actions.values()].some(fn => typeof fn !== 'function')) {
        throw new TypeError('请检查数据名称与动作处理函数')
      }
      if (targets.some(target => !isName(target.id) || !isName(target.label)) || new Set(targets.map(item => item.id)).size !== targets.length) {
        throw new TypeError('每个接收目标都需要唯一 ID 和名称')
      }
      const capabilities = { data: [...data.keys()], actions: [...actions.keys()], targets }
      const frame = document.createElement('iframe')
      frame.allowFullscreen = true
      frame.title = title
      frame.referrerPolicy = 'no-referrer'
      const sameOriginEmbed = app.origin === location.origin
      frame.setAttribute('sandbox', sameOriginEmbed
        ? 'allow-scripts allow-downloads allow-popups allow-popups-to-escape-sandbox'
        : 'allow-scripts allow-same-origin allow-downloads allow-popups allow-popups-to-escape-sandbox')
      frame.style.cssText = 'display:block;width:100%;height:100%;border:0'
      app.pathname = '/a/' + encodeURIComponent(id)
      app.search = new URLSearchParams({ embed: mode, hostOrigin: location.origin }).toString()
      if (readOnly) app.searchParams.set('revision', String(revision ?? 'latest'))
      frame.src = app.href

      const controller = new AbortController()
      const { signal } = controller
      const subscribed = new Set()
      let port
      let connected = false
      let resolveReady
      let rejectReady
      const ready = new Promise((resolve, reject) => { resolveReady = resolve; rejectReady = reject })
      const timeout = window.setTimeout(() => disconnect('嵌入超时，请检查作品地址和允许的宿主来源'), 15000)

      function disconnect(reason) {
        if (signal.aborted) return
        window.clearTimeout(timeout)
        controller.abort()
        port?.postMessage({ type: 'close' })
        port?.close()
        subscribed.clear()
        data.clear()
        actions.clear()
        frame.remove()
        if (!connected) rejectReady(new Error(reason))
        onClose?.(reason)
      }

      async function invoke({ name, id: requestId, payload }) {
        const handle = actions.get(name)
        const reply = { type: 'result', id: requestId }
        try {
          if (!handle) throw new Error('宿主未授权此操作')
          const value = await handle(payload, { signal, artifactId: id })
          if (!signal.aborted) port.postMessage({ ...reply, ok: true, value })
        } catch (error) {
          if (!signal.aborted) port.postMessage({ ...reply, ok: false, error: error instanceof Error ? error.message : '宿主未能完成操作' })
        }
      }

      function receive({ data: message }) {
        if (signal.aborted || !message) return
        if (message.type === 'close') return disconnect('作品已断开连接')
        if (!connected) {
          if (message.type !== 'connected') return
          connected = true
          window.clearTimeout(timeout)
          resolveReady()
          return
        }
        const { key } = message
        switch (message.type) {
          case 'subscribe':
            if (data.has(key)) {
              subscribed.add(key)
              port.postMessage({ type: 'data', key, value: data.get(key), ...freshness.get(key) })
            }
            break
          case 'unsubscribe':
            subscribed.delete(key)
            break
          case 'action':
            if (Number.isSafeInteger(message.id)) void invoke(message)
            break
          case 'event':
            if (isName(message.name)) onEvent?.(message.name, message.payload)
            break
        }
      }

      function handshake(event) {
        const originOk = sameOriginEmbed ? (event.origin === 'null' || event.origin === origin) : event.origin === origin
        if (event.source !== frame.contentWindow || !originOk || port) return
        const msg = event.data
        if (msg?.protocol !== protocol || msg.type !== 'hello' || msg.id !== id || msg.mode !== mode || (readOnly && msg.revision !== String(revision ?? 'latest'))) return
        window.removeEventListener('message', handshake)
        const channel = new MessageChannel()
        port = channel.port1
        port.addEventListener('message', receive)
        port.addEventListener('messageerror', () => disconnect('无法读取作品消息'))
        port.start()
        const targetOrigin = sameOriginEmbed && event.origin === 'null' ? '*' : origin
        frame.contentWindow.postMessage({ protocol, type: 'connect', id, mode, theme, capabilities }, targetOrigin, [channel.port2])
      }

      function send(message) {
        if (!connected || signal.aborted) throw new Error('作品尚未连接或已关闭')
        port.postMessage(message)
      }

      function destroy() { disconnect('已移除作品') }
      window.addEventListener('message', handshake, { signal })
      window.addEventListener('pagehide', destroy, { signal })
      try {
        container.append(frame)
      } catch (error) {
        window.clearTimeout(timeout)
        controller.abort()
        throw error
      }
      return {
        frame, ready, destroy,
        publish(key, value, { expiresAt } = {}) {
          if (expiresAt !== undefined && !Number.isFinite(Date.parse(expiresAt))) throw new TypeError('无效的过期时间')
          if (!data.has(key)) throw new Error('数据未声明或连接已关闭')
          data.set(key, structuredClone(value))
          freshness.set(key, { updatedAt: new Date().toISOString(), expiresAt })
          if (subscribed.has(key)) send({ type: 'data', key, value: data.get(key), ...freshness.get(key) })
        },
        setTheme(value) {
          if (!isTheme(value)) throw new TypeError('未知的主题')
          send({ type: 'theme', value })
        },
        select(ids) {
          if (!Array.isArray(ids) || !ids.every(isName)) throw new TypeError('请选择有效的卡片 ID')
          send({ type: 'select', ids: [...new Set(ids)] })
        },
      }
    }

    const zh = {
      title: '叠作 · 作品',
      back: '返回作品列表',
      close: '关闭',
      cancel: '取消',
      backStep: '上一步',
      once: '允许这一次',
      startSync: '开始同步',
      previewBtn: '预览数据',
      previewing: '正在读取…',
      retry: '重试',
      reload: '刷新作品',
      openOnWeb: '在网站打开',
      signInWeb: '前往 Foldwork 登录',
      signedInRetry: '已登录，重新加载',
      openLiveFallback: '尝试打开实时最新版',
      expandMain: '在主面板展开',
      dockRight: '在右侧并排查看',
      openSession: '查看来源会话',
      openTask: '查看关联任务',
      copyLink: '复制作品链接',
      copyId: '复制作品 ID',
      moreActions: '更多操作',
      viewModeLabel: '视图模式',
      modeCompact: '紧凑',
      modeFull: '完整',
      modeRun: '运行',
      deliveredVer: '交付版 v',
      liveVer: '实时最新',
      liveShort: '实时',
      connectData: '连接数据',
      switchAndConnect: '切实时连接',
      dataSyncing: '同步中',
      dataShared: '已共享',
      changeSources: '修改共享来源',
      stopSync: '停止同步并断开',
      disconnectData: '断开数据连接',
      appPermHint: '微应用需在作品「连接与收集 → 应用权限」授权当前版本。',
      switchToFull: '切到完整视图',
      dismiss: '知道了',
      syncPaused: '实时数据同步中断，当前画面保持不变。',
      retrySync: '立即重试',
      current: '当前会话',
      tasks: '任务清单',
      tasksDesc: '当前会话计划或当前项目任务板的任务状态',
      sessions: '同目录会话',
      sessionsDesc: '同一工作目录的会话标题、运行状态与接收目标',
      schedules: '会话日程',
      schedulesDesc: '发往当前会话的定时任务标题与触发时间',
      git: 'Git 变更摘要',
      gitDesc: '当前分支名称与相对基点的变更文件列表',
      dshBoard: '项目任务板',
      dshBoardDesc: '当前项目名称与任务板任务列表',
      dshAgents: '当前会话子代理',
      dshAgentsDesc: '当前会话直接子代理的编号与运行状态',
      dshGithub: 'GitHub 仓库摘要',
      dshGithubDesc: '关联仓库的 PR、CI 检查与议题摘要（可能访问 GitHub）',
      dshPulse: '全局路由态势',
      dshPulseDesc: '所有参谋桌名称、统计与全局路由模式（跨项目）',
      fileTitlePrefix: '本机文件 · ',
      globTitlePrefix: '匹配文件 · ',
      fileDescSingle: '手动选择单个本地文件（最大 512 KiB，不扫描目录）',
      fileDescGlob: '手动选择最多 12 份匹配文件（每份最大 512 KiB，不扫描目录）',
      requestedGroup: '作品请求的来源',
      otherGroup: '其他可共享来源',
      showOtherSources: '展开更多项目数据来源',
      hideOtherSources: '收起更多来源',
      requestedTag: '作品请求',
      unavailableTag: '不可用',
      useBoardLabel: '使用项目任务板',
      chooseFiles: '选择文件',
      rechooseFiles: '重新选择',
      needPickFile: '请先选择匹配文件再预览',
      share: '连接 DSH 数据到作品',
      shareNote: '所有来源须先预览并由你确认后才发送，文件仅读取你手动选中的那几份。',
      preview: '确认要共享的内容',
      previewNote: '请核对下方摘要和明细，确认后仅在本次查看期间有效。',
      rawJsonShow: '查看完整 JSON 明细',
      rawJsonHide: '收起 JSON 明细',
      followLabel: '持续同步所选来源的新变化，直到关闭或断开',
      summaryItems: ' 项',
      summaryFiles: ' 个文件',
      summaryBranch: '分支 ',
      summaryPrs: ' PR · ',
      summaryIssues: ' 议题',
      loading: '正在加载作品…',
      ready: '作品已加载',
      rendered: '已显示',
      'auth-required': '需要登录 Foldwork 才能查看这件作品。',
      'auth-required-desc': '请在同一浏览器登录 Foldwork 站点，完成后点击下方按钮重新加载。',
      'load-error': '无法加载这件作品',
      'load-error-desc': '请检查你的访问权限、网络连接或所选交付版本是否存在。',
      'render-error': '作品未能完整显示，你可以重试或在网站打开查看。',
      connect: '无法连接到 Foldwork 嵌入视图',
      'connect-desc': '请确认 Foldwork 服务可访问，且站点已将当前 DSH 来源加入 VITE_ARTIFACTS_EMBED_ORIGINS。',
      collect: '读取当前会话最近的助手答复、计划和交付物说明？不会打开本地文件。',
      pick: '选择要发送给作品的会话摘录',
      selectAll: '全选',
      clearAll: '清空',
      assistant: '助手答复',
      plan: '会话计划',
      files: '交付物清单',
      code: '代码片段',
      diff: '变更片段',
      send: '发送消息到会话',
      steer: '立即引导会话',
      feedback: '派发作品反馈到会话',
      run: '立即运行日程',
      invalid: '请求内容或目标不在本次授权范围内。',
      denied: '已取消或请求已过期。',
      busy: '请先处理上一项确认请求。',
      failed: 'DSH 操作未完成，请检查会话权限和服务状态。',
      noGit: '无法读取 Git 摘要。请确认当前目录已启用 Git/Forge 服务，或取消勾选。',
      noData: '当前没有可分享的材料。',
      stale: '日程内容已变更，请重新打开作品并确认。',
      errPickMissing: '请先选择要共享的文件。',
      errPickCount: '单次最多选择 12 份文件，单文件来源只能选 1 份。',
      errFileSize: '单个文件不能超过 512 KiB。',
      errFileName: '所选文件名与作品要求不匹配，请检查文件名或后缀。',
      errFileEncoding: '文件必须是有效的 UTF-8 文本，不能包含二进制内容。',
      errFileJson: 'JSON 文件格式无效，无法解析。',
      ctxArtifact: '作品',
      ctxSession: '关联会话',
    }

    const en = {
      title: 'Foldwork',
      back: 'Back to artifacts',
      close: 'Close',
      cancel: 'Cancel',
      backStep: 'Back',
      once: 'Allow once',
      startSync: 'Start syncing',
      previewBtn: 'Preview data',
      previewing: 'Reading…',
      retry: 'Retry',
      reload: 'Reload artifact',
      openOnWeb: 'Open on web',
      signInWeb: 'Sign in on Foldwork',
      signedInRetry: 'Signed in, reload',
      openLiveFallback: 'Open live version instead',
      expandMain: 'Expand to main panel',
      dockRight: 'Dock in right sidebar',
      openSession: 'Jump to source session',
      openTask: 'Open linked task',
      copyLink: 'Copy artifact link',
      copyId: 'Copy artifact ID',
      moreActions: 'More actions',
      viewModeLabel: 'View mode',
      modeCompact: 'Compact',
      modeFull: 'Full',
      modeRun: 'Run',
      deliveredVer: 'Delivered v',
      liveVer: 'Live version',
      liveShort: 'Live',
      connectData: 'Connect data',
      switchAndConnect: 'Live & connect',
      dataSyncing: 'Syncing',
      dataShared: 'Shared',
      changeSources: 'Change data sources',
      stopSync: 'Stop sync & disconnect',
      disconnectData: 'Disconnect data',
      appPermHint: 'Allow this micro-app version under Connections → App permissions inside the artifact.',
      switchToFull: 'Switch to Full view',
      dismiss: 'Dismiss',
      syncPaused: 'Live sync hit an error. Your current view is preserved.',
      retrySync: 'Retry sync',
      current: 'Current session',
      tasks: 'Task list',
      tasksDesc: 'Current session plan or matching project Task Board tasks',
      sessions: 'Project sessions',
      sessionsDesc: 'Session titles, status and recipients in the same directory',
      schedules: 'Session schedules',
      schedulesDesc: 'Scheduled runs targeting this session',
      git: 'Git summary',
      gitDesc: 'Current branch and files changed since the branch base',
      dshBoard: 'Project Task Board',
      dshBoardDesc: 'Current project name and Task Board items',
      dshAgents: 'Session subagents',
      dshAgentsDesc: 'Direct child agent IDs and status in this session',
      dshGithub: 'GitHub summary',
      dshGithubDesc: 'Linked repository PRs, checks and issues (may fetch from GitHub)',
      dshPulse: 'Global router pulse',
      dshPulseDesc: 'All desk names, counts and global router status (cross-project)',
      fileTitlePrefix: 'Local file · ',
      globTitlePrefix: 'Matching files · ',
      fileDescSingle: 'Pick one local file manually (max 512 KiB, no directory scan)',
      fileDescGlob: 'Pick up to 12 matching files manually (max 512 KiB each)',
      requestedGroup: 'Requested by this artifact',
      otherGroup: 'Other available sources',
      showOtherSources: 'Show more project sources',
      hideOtherSources: 'Hide extra sources',
      requestedTag: 'Requested',
      unavailableTag: 'Unavailable',
      useBoardLabel: 'Use project Task Board',
      chooseFiles: 'Choose files',
      rechooseFiles: 'Change files',
      needPickFile: 'Pick matching file(s) before previewing',
      share: 'Connect DSH data to artifact',
      shareNote: 'Preview and confirm before anything is sent. Only files you pick will be read.',
      preview: 'Confirm data to share',
      previewNote: 'Review the summary and payload below. Access stays scoped to this viewer.',
      rawJsonShow: 'Inspect raw JSON payload',
      rawJsonHide: 'Hide raw JSON',
      followLabel: 'Continuously sync updates from selected sources until closed or disconnected',
      summaryItems: ' items',
      summaryFiles: ' files',
      summaryBranch: 'Branch ',
      summaryPrs: ' PRs · ',
      summaryIssues: ' issues',
      loading: 'Loading artifact…',
      ready: 'Artifact loaded',
      rendered: 'Rendered',
      'auth-required': 'Sign in to Foldwork to view this artifact.',
      'auth-required-desc': 'Sign in on the Foldwork site in this browser, then reload below.',
      'load-error': 'Could not load this artifact',
      'load-error-desc': 'Check your access permissions, network, or whether this revision exists.',
      'render-error': 'The artifact could not render completely. Retry or open it on the web.',
      connect: 'Could not connect to the embedded artifact',
      'connect-desc': 'Verify the Foldwork server is reachable and includes this DSH origin in VITE_ARTIFACTS_EMBED_ORIGINS.',
      collect: 'Read recent assistant replies, plans and deliverables in this session? Local files will not be opened.',
      pick: 'Select excerpts to share with the artifact',
      selectAll: 'Select all',
      clearAll: 'Clear',
      assistant: 'Assistant reply',
      plan: 'Session plan',
      files: 'Deliverables',
      code: 'Code',
      diff: 'Changes',
      send: 'Send message to session',
      steer: 'Steer session now',
      feedback: 'Deliver artifact feedback',
      run: 'Run schedule now',
      invalid: 'Invalid request or unauthorized target.',
      denied: 'Canceled or expired.',
      busy: 'Finish the previous confirmation first.',
      failed: 'DSH could not complete this action. Check session permissions and services.',
      noGit: 'Cannot read Git summary. Check Forge/Git availability or deselect Git.',
      noData: 'No data available to share.',
      stale: 'The schedule changed. Reopen and review it again.',
      errPickMissing: 'Select the required file(s) first.',
      errPickCount: 'Select up to 12 files (or exactly 1 for a single-file source).',
      errFileSize: 'Each file must be 512 KiB or smaller.',
      errFileName: 'Selected file name does not match the requested name or extension.',
      errFileEncoding: 'File must be valid UTF-8 text without binary bytes.',
      errFileJson: 'Invalid JSON file format.',
      ctxArtifact: 'Artifact',
      ctxSession: 'Session',
    }

    class Refusal extends Error {}
    function check(condition, message) {
      if (!condition) throw new Refusal(message)
    }
    async function unwrap(call, t) {
      const response = await call
      check(response.ok, t('failed'))
      return response.value
    }

    async function projectSessions(remote, sessionId, signal, t) {
      const { items } = await unwrap(remote.sessionApi.list({}, signal), t)
      const cwd = items.find(item => item.sessionId === sessionId)?.cwd
      check(cwd, t('failed'))
      return items.filter(item => item.cwd === cwd && !item.blank && item.formatStatus !== 'migration-required').map(item => ({
        id: item.sessionId, title: item.projections?.values?.title || item.sessionId, cwd: '',
        status: item.running ? 'running' : 'idle', updatedAt: item.updatedAt,
      }))
    }

    async function schedules(remote, sessionId, signal, t) {
      signal.throwIfAborted()
      const rows = await unwrap(remote.schedule.catalog(), t)
      return rows.filter(row => row.target.kind === 'session' && row.target.sessionId === sessionId)
    }

    async function gitSnapshot(remote, sessionId, signal, t) {
      const stop = new AbortController()
      const stream = remote.forgePanel.follow(sessionId, AbortSignal.any([signal, stop.signal, AbortSignal.timeout(10000)]))
      try {
        for await (const panel of stream) {
          const { state, checkout } = panel.checkout
          if (state === 'pending') continue
          check(state === 'none' || (state === 'ready' && panel.local), t('noGit'))
          const files = (panel.local?.files ?? []).map(({ path }) => ({ status: 'changed', path }))
          return {
            isGit: state === 'ready', branch: checkout?.branch ?? '',
            dirtyCount: files.length, files, worktrees: [],
          }
        }
      } finally {
        stop.abort()
        stream.dispose?.()
      }
      throw new Refusal(t('noGit'))
    }

    async function snapshot(remote, sessionId, selected, signal, t) {
      const data = {}
      if (selected.tasks) {
        const projection = await unwrap(remote.sessionApi.projections({ sessionId }, signal), t)
        const { timeline, todos } = projection?.values ?? {}
        const tree = timeline?.trees.find(row => row.id === timeline.activeTreeId)
        const statuses = { pending: 'todo', active: 'in_progress', paused: 'blocked', completed: 'done' }
        const tasks = (tree?.tasks ?? todos ?? []).filter(task => task.status !== 'retired')
        check(tasks.length, t('noData'))
        data['project.tasks'] = tasks.map((task, i) => ({
          id: task.id ?? String(i + 1), title: task.title ?? task.content,
          status: statuses[task.status] ?? task.status,
        }))
      }
      if (selected.sessions) data['project.sessions'] = await projectSessions(remote, sessionId, signal, t)
      if (selected.schedules) {
        const rows = await schedules(remote, sessionId, signal, t)
        data['project.schedules'] = rows.map(({ id, title, status, scheduledAt }) => ({
          id, title, status, scheduledAt, scheduledAtLocal: new Date(scheduledAt).toLocaleString(),
          targetKind: 'session', targetSessionId: sessionId,
        }))
      }
      if (selected.git) {
        try { data['project.git'] = await gitSnapshot(remote, sessionId, signal, t) }
        catch { throw new Refusal(t('noGit')) }
      }
      return data
    }

    function excerpts(records, t) {
      const items = []
      function add(key, kind, text) {
        if (typeof text !== 'string' || !text.trim() || text.length > 32000 || items.some(i => i.text === text)) return
        items.push({ title: t(key), kind, text })
      }
      for (const { event } of records.toReversed()) {
        if (items.length >= 12) break
        const { type, data } = event
        if (type === 'plugin:timeline/tree' && !items.some(item => item.title === t('plan'))) {
          const tasks = data.tree.tasks.filter(task => task.status !== 'retired')
          add('plan', 'plan', [data.tree.title, ...tasks.map(task =>
            '- [' + (task.status === 'done' ? 'x' : ' ') + '] ' + task.title)].join('\n'))
        } else if (type === 'todo/write' && !items.some(item => item.title === t('tasks'))) {
          add('tasks', 'plan', data.todos.map(todo =>
            '- [' + (todo.status === 'completed' ? 'x' : ' ') + '] ' + todo.content).join('\n'))
        } else if (type === 'tool/call' && data.name === 'exit_plan_mode') {
          try { add('plan', 'plan', JSON.parse(data.arguments).plan) } catch {}
        } else if (type === 'deliverables/presented') {
          add('files', 'text', data.files.map(file => {
            const name = file.path.split(/[\\/]/).pop()
            return '- ' + name + (file.description ? ' · ' + file.description : '')
          }).join('\n'))
        } else if (type === 'assistant/message' && !data.interrupted) {
          const body = data.message.content.filter(b => b.type === 'text').map(b => b.text).join('\n').trim()
          const fence = /^```([\w+-]*)[^\n]*\n([\s\S]*?)\n```$/u.exec(body)
          if (!fence) add('assistant', 'text', body)
          else if (/^(diff|patch)$/i.test(fence[1])) add('diff', 'diff', fence[2])
          else add('code', 'code', fence[2])
        }
      }
      return items
    }

    function bindings(remote, sessionId, sessionTitle, url, data, review, t) {
      const id = url.pathname.slice(3)
      const targets = [{ id: sessionId, label: sessionTitle || t('current') }]
      for (const row of data['project.sessions'] ?? []) {
        if (row.id !== sessionId) targets.push({ id: row.id, label: row.title })
      }
      const recipient = target => {
        const match = targets.find(item => item.id === target)
        check(match, t('invalid'))
        return match.label + ' (' + target.slice(0, 12) + ')'
      }
      async function send(signal, title, target, prompt, mode) {
        check(isName(prompt) && prompt.length <= 16000 && ['steer', 'queue'].includes(mode), t('invalid'))
        await review(signal, title, recipient(target) + '\n\n' + prompt, null, mode === 'steer' ? 'warning' : undefined)
        signal.throwIfAborted()
        const result = await unwrap(remote.sessionApi.prompt({
          requestId: globalThis.crypto?.randomUUID?.() ?? 'artifacts:' + Date.now() + ':' + Math.random().toString(36).slice(2),
          sessionId: target, mode, content: [{ type: 'text', text: prompt }],
        }, signal), t)
        check(result.accepted, t('failed'))
        return { ok: true, mode }
      }
      const actions = {
        'session.ask': ({ prompt }, signal) => send(signal, t('send'), sessionId, prompt, 'queue'),
        'session.send': ({ sessionId: target, prompt, mode = 'queue' }, signal) =>
          send(signal, t(mode === 'steer' ? 'steer' : 'send'), target, prompt, mode),
        'session.feedback': (input, signal) => {
          const { spaceId, target, mode, text, url: link, id: dispatchId } = input
          check(spaceId === id && ['ask', 'side', 'revise'].includes(mode) && isName(text)
            && isName(dispatchId) && isName(link), t('invalid'))
          const destination = new URL(link)
          check(destination.origin === url.origin && destination.pathname === url.pathname &&
            !destination.username && !destination.password && destination.searchParams.get('dispatch') === dispatchId,
          t('invalid'))
          const params = JSON.stringify({ spaceId, dispatchId, target })
          const instruction = mode === 'revise' ? '修改作品后关联新 resultRev'
            : mode === 'side' ? '仅在侧聊回传 reply，不改作品' : '仅回答并回传 reply，不改作品'
          const message = [
            '叠作反馈通知 · ' + instruction,
            '通过 MCP anchor_thread 处理：' + params,
            '自行生成 UUID claimToken。先 claim 领取，再用同一令牌 consume。仅首次确认成功后处理，最后用同一令牌 complete 回写。',
            '作品提供的领取说明：', text,
          ].join('\n')
          return send(signal, t('feedback'), target, message, 'queue')
        },
        async 'session.collect'(_, signal) {
          await review(signal, t('collect'))
          const { records } = await unwrap(remote.sessionApi.events({
            address: { kind: 'session', sessionId }, maxMessages: 24,
          }, signal), t)
          const items = excerpts(records, t)
          check(items.length, t('noData'))
          return review(signal, t('pick'), null, items)
        },
      }
      if (data['project.schedules']) {
        actions['schedule.run'] = async ({ scheduleId }, signal) => {
          check(data['project.schedules'].some(s => s.id === scheduleId), t('invalid'))
          const current = async () => {
            const row = (await schedules(remote, sessionId, signal, t)).find(s => s.id === scheduleId)
            check(row, t('stale'))
            return row
          }
          const before = await current()
          await review(signal, t('run'), [
            before.title, scheduleId, before.status, recipient(sessionId), '', before.prompt,
          ].join('\n'), null, 'warning')
          const after = await current()
          check(['title', 'status', 'updatedAt', 'prompt'].every(key => before[key] === after[key]), t('stale'))
          signal.throwIfAborted()
          const result = await unwrap(remote.schedule.run({ id: scheduleId }, signal), t)
          check(!result.code, t('failed'))
          return { ok: true }
        }
      }

      for (const [key, fn] of Object.entries(actions)) {
        actions[key] = async (input, context) => {
          const signal = AbortSignal.any([context.signal, AbortSignal.timeout(56000)])
          try {
            check(input?.spaceId === undefined || input.spaceId === id, t('invalid'))
            return await fn(input ?? {}, signal)
          } catch (error) {
            if (error instanceof Refusal) throw error
            throw new Error(t(signal.aborted ? 'denied' : 'failed'), { cause: error })
          }
        }
      }
      return { id, origin: url.origin, mode: 'full', data, targets, actions }
    }

    function ContextStrip({ artifactTitle, artifactId, sessionTitle, sessionId, t }) {
      const artLabel = artifactTitle || artifactId
      const artSub = t('ctxArtifact') + ' · ' + artifactId
      const sesLabel = sessionTitle || t('current')
      const sesSub = t('ctxSession') + (sessionId ? ' · ' + sessionId.slice(0, 12) : '')
      return h('div', { className: 'sfa-ctx-strip' },
        h('div', { className: 'sfa-ctx-item' },
          h('strong', { title: artLabel }, artLabel),
          h('span', { title: artSub }, artSub)),
        h('span', { className: 'sfa-ctx-arrow', 'aria-hidden': true }, '⇄'),
        h('div', { className: 'sfa-ctx-item' },
          h('strong', { title: sesLabel }, sesLabel),
          h('span', { title: sesSub }, sesSub)))
    }

    function Approval({ artifactTitle, artifactId, sessionTitle, sessionId, question, t }) {
      const [selected, choose] = useState([])
      const { title, items, body, tone, finish } = question
      const allSelected = Boolean(items?.length && selected.length === items.length)
      return h(Modal, {
        open: true,
        title,
        tone,
        onClose: () => finish(null),
        closeLabel: t('close'),
        footer: h(React.Fragment, null,
          h(Button, { onClick: () => finish(null) }, t('cancel')),
          h(Button, {
            variant: 'primary',
            disabled: Boolean(items && !selected.length),
            onClick: () => finish(items ? selected : true),
          }, t('once'))),
      }, h('div', { className: 'sfa-modal-body' },
        h(ContextStrip, { artifactTitle, artifactId, sessionTitle, sessionId, t }),
        body && h('pre', { className: 'sfa-pre' }, body),
        items?.length > 1 && h('div', { className: 'sfa-group-label' },
          h('span', null, selected.length + ' / ' + items.length),
          h(Button, {
            variant: 'ghost', size: 'sm',
            onClick: () => choose(allSelected ? [] : [...items]),
          }, allSelected ? t('clearAll') : t('selectAll'))),
        items?.map((item, idx) => h('div', { key: idx + ':' + item.title, className: 'sfa-excerpt-card' },
          h('div', { className: 'sfa-excerpt-head' },
            h(Checkbox, {
              label: item.title,
              checked: selected.includes(item),
              onChange: checked => choose(checked ? [...selected, item] : selected.filter(x => x !== item)),
            }),
            item.kind && h(Tag, { tone: 'quiet' }, item.kind)),
          h('pre', { className: 'sfa-pre' }, item.text)))))
    }

    async function filesFor(key, chosen, t, prevCache) {
      const glob = key.startsWith('glob:')
      const name = key.split('://')[1]
      check(chosen?.length, t('errPickMissing'))
      check(chosen.length <= 12 && (glob || chosen.length === 1), t('errPickCount'))
      const resolvedFiles = []
      const sigParts = []
      for (const handle of chosen) {
        const file = handle.getFile ? await handle.getFile() : handle
        const path = file.name
        check(file.size <= 524288, t('errFileSize'))
        check(!path.startsWith('.') && (glob ? path.endsWith(name.slice(1)) : path === name), t('errFileName'))
        resolvedFiles.push(file)
        sigParts.push(`${path}\0${file.size}\0${file.lastModified}`)
      }
      const sig = sigParts.join('\n')
      const cached = prevCache?.get(key)
      if (cached && cached.sig === sig) {
        return cached.value
      }
      const entries = []
      for (const file of resolvedFiles) {
        const path = file.name
        let content
        try {
          content = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
        } catch {
          throw new Refusal(t('errFileEncoding'))
        }
        check(!content.includes('\0'), t('errFileEncoding'))
        let parsed = content
        if (path.endsWith('.json')) {
          try { parsed = JSON.parse(content) }
          catch { throw new Refusal(t('errFileJson')) }
        }
        entries.push({
          uri: 'workspace://' + path, relativePath: path, path, content, size: file.size,
          data: parsed, frontmatter: null, mtimeMs: file.lastModified, exists: true, error: '',
        })
      }
      const result = glob ? entries : entries[0]
      if (prevCache) prevCache.set(key, { sig, value: result })
      return result
    }

    const projection = key => key.startsWith('file:workspace://dsh/')
    const filePicker = key => !key.startsWith('project.') && !projection(key)

    function sourceMeta(key, t) {
      if (key === 'project.tasks') return { title: t('tasks'), desc: t('tasksDesc') }
      if (key === 'project.sessions') return { title: t('sessions'), desc: t('sessionsDesc') }
      if (key === 'project.schedules') return { title: t('schedules'), desc: t('schedulesDesc') }
      if (key === 'project.git') return { title: t('git'), desc: t('gitDesc') }
      if (key === 'file:workspace://dsh/board.json') return { title: t('dshBoard'), desc: t('dshBoardDesc') }
      if (key === 'file:workspace://dsh/agents.json') return { title: t('dshAgents'), desc: t('dshAgentsDesc') }
      if (key === 'file:workspace://dsh/github.json') return { title: t('dshGithub'), desc: t('dshGithubDesc') }
      if (key === 'file:workspace://dsh/pulse.json') return { title: t('dshPulse'), desc: t('dshPulseDesc') }
      const name = key.split('://')[1] || key
      if (key.startsWith('glob:')) return { title: t('globTitlePrefix') + name, desc: t('fileDescGlob') }
      return { title: t('fileTitlePrefix') + name, desc: t('fileDescSingle') }
    }

    function summarizePreview(key, value, t) {
      const meta = sourceMeta(key, t)
      const fmtSize = bytes => (typeof fileSizeText === 'function' ? fileSizeText(bytes) : bytes + ' B')
      if (key === 'project.tasks' && Array.isArray(value)) return { title: meta.title, detail: value.length + t('summaryItems') }
      if (key === 'project.sessions' && Array.isArray(value)) return { title: meta.title, detail: value.length + t('summaryItems') }
      if (key === 'project.schedules' && Array.isArray(value)) return { title: meta.title, detail: value.length + t('summaryItems') }
      if (key === 'project.git' && value && typeof value === 'object') {
        const branch = value.branch ? t('summaryBranch') + value.branch + ' · ' : ''
        return { title: meta.title, detail: branch + (value.dirtyCount ?? 0) + t('summaryFiles') }
      }
      if (projection(key) && value?.data) {
        const d = value.data
        if (key.endsWith('board.json')) return { title: d.project?.name || meta.title, detail: (d.tasks?.length ?? 0) + t('summaryItems') }
        if (key.endsWith('agents.json')) return { title: meta.title, detail: (Array.isArray(d) ? d.length : 0) + t('summaryItems') }
        if (key.endsWith('github.json')) {
          return { title: d.repo || meta.title, detail: (d.pullRequests?.length ?? 0) + t('summaryPrs') + (d.issues?.length ?? 0) + t('summaryIssues') }
        }
        if (key.endsWith('pulse.json')) return { title: meta.title, detail: (d.routerMode || '') + ' · ' + (d.desks?.length ?? 0) + t('summaryItems') }
      }
      if (Array.isArray(value)) {
        const total = value.reduce((sum, entry) => sum + (entry?.size || 0), 0)
        return { title: meta.title, detail: value.length + t('summaryFiles') + ' · ' + fmtSize(total) }
      }
      if (value && typeof value === 'object' && Number.isFinite(value.size)) {
        return { title: value.path || meta.title, detail: fmtSize(value.size) }
      }
      return { title: meta.title, detail: '' }
    }

    async function github(sessionId, signal, t) {
      const reply = await fetch('github-panel/overview?sessionId=' + encodeURIComponent(sessionId), { signal })
      const state = reply.ok && (await reply.json()).value
      check(state?.repo && state.linked, t('noData'))
      const summary = ({ number, title, state: status, checksState, updatedAt }) =>
        ({ number, title, status, checksState: checksState ?? null, updatedAt })
      return { repo: state.remote.fullName, issues: state.issues.map(summary), pullRequests: state.pullRequests.map(summary) }
    }

    function RawJsonPreview({ renderFactorySlot, value }) {
      const [failed, setFailed] = useState(false)
      const onLoadFailure = useCallback(() => setFailed(true), [])
      const code = useMemo(() => JSON.stringify(value, null, 2), [value])
      const fallback = h('pre', { className: 'sfa-pre' }, code)
      if (failed || typeof renderFactorySlot !== 'function') return fallback
      return h('div', { className: 'sfa-code-box' },
        renderFactorySlot('code.viewer', {
          code,
          path: 'preview.json',
          wrap: true,
          partial: false,
          onLoadFailure,
        }, { fallback }))
    }

    function Connection({ item, remote, capabilities, request, sessionId, sessionTitle, activeGrant, renderFactorySlot, t, cancel, grant }) {
      const requestedKeys = useMemo(() => [...new Set(item.sources || [])], [item.sources])
      const isAvailable = useCallback(key => {
        if (key === 'project.git') return Boolean(remote.forgePanel)
        if (key === 'project.schedules') return Boolean(remote.schedule)
        if (key === 'file:workspace://dsh/board.json') return Boolean(capabilities?.taskBoardProject)
        if (key === 'file:workspace://dsh/pulse.json') return Boolean(capabilities?.eventRouter)
        return true
      }, [remote, capabilities])

      const otherKeys = useMemo(() => {
        const base = [
          'project.tasks',
          'project.sessions',
          ...(remote.forgePanel ? ['project.git'] : []),
          ...(remote.schedule ? ['project.schedules'] : []),
          ...(capabilities?.taskBoardProject ? ['file:workspace://dsh/board.json'] : []),
          'file:workspace://dsh/agents.json',
          'file:workspace://dsh/github.json',
          ...(capabilities?.eventRouter ? ['file:workspace://dsh/pulse.json'] : []),
        ]
        return base.filter(k => !requestedKeys.includes(k))
      }, [requestedKeys, remote, capabilities])

      const [busy, wait] = useState(false)
      const [preview, show] = useState(null)
      const [showRaw, setShowRaw] = useState(false)
      const [showExtras, setShowExtras] = useState(requestedKeys.length === 0)
      const [error, report] = useState('')
      const [live, follow] = useState(Boolean(activeGrant?.follow))
      const [useBoard, setUseBoard] = useState(activeGrant?.useBoard ?? Boolean(capabilities?.taskBoardProject))
      const [selected, select] = useState(() => {
        if (activeGrant?.keys?.length) return activeGrant.keys.filter(key => isAvailable(key))
        return requestedKeys.filter(key => isAvailable(key) && !filePicker(key))
      })
      const [files, pick] = useState(() => activeGrant?.files || {})
      const fileMetaCacheRef = useRef(new Map())
      const scope = useRef(null)

      useEffect(() => {
        const controller = new AbortController()
        scope.current = controller
        return () => controller.abort()
      }, [])

      const missingFiles = selected.some(key => filePicker(key) && !files[key]?.length)
      const canFollow = selected.every(key => !filePicker(key) || files[key]?.every(f => f.getFile))

      async function read(signal) {
        const native = {}
        const data = {}
        for (const key of selected) {
          if (projection(key)) {
            const path = key.slice('file:workspace://'.length)
            const value = path === 'dsh/github.json'
              ? await github(sessionId, signal, t)
              : await request('snapshot', { id: item.id, sessionId, key }, signal)
            const content = JSON.stringify(value)
            data[key] = {
              uri: 'workspace://' + path, path, relativePath: path, content, data: value,
              frontmatter: null, mtimeMs: Date.now(), size: new TextEncoder().encode(content).length, exists: true, error: '',
            }
          } else if (useBoard && capabilities?.taskBoardProject && key === 'project.tasks') {
            data[key] = await request('snapshot', { id: item.id, sessionId, key }, signal)
          } else if (key.startsWith('project.')) {
            native[key.slice(8)] = true
          } else {
            data[key] = await filesFor(key, files[key], t, fileMetaCacheRef.current)
          }
        }
        return { ...data, ...await snapshot(remote, sessionId, native, signal, t) }
      }

      async function inspect() {
        const { signal } = scope.current
        wait(true)
        report('')
        try {
          const value = await read(signal)
          if (!signal.aborted) {
            show(value)
            setShowRaw(false)
          }
        } catch (err) {
          if (!signal.aborted) report(err.message)
        } finally {
          if (!signal.aborted) wait(false)
        }
      }

      const renderRow = key => {
        const enabled = selected.includes(key)
        const requested = requestedKeys.includes(key)
        const available = isAvailable(key)
        const meta = sourceMeta(key, t)
        const multiple = key.startsWith('glob:')
        const chosenNames = files[key]?.map(f => f.name).join(', ')
        return h('div', {
          key,
          className: 'sfa-src-row',
          'data-checked': enabled ? 'true' : undefined,
          'data-disabled': !available ? 'true' : undefined,
        },
        h('div', { className: 'sfa-src-top' },
          h(Checkbox, {
            label: meta.title,
            disabled: busy || !available,
            checked: enabled,
            onChange: on => {
              report('')
              select(on ? [...selected, key] : selected.filter(v => v !== key))
            },
          }),
          !available
            ? h(Tag, { tone: 'outline' }, t('unavailableTag'))
            : (requested ? h(Tag, { tone: 'info' }, t('requestedTag')) : null)),
        h('p', { className: 'sfa-src-desc' }, meta.desc),
        enabled && key === 'project.tasks' && capabilities?.taskBoardProject && h('div', { className: 'sfa-src-sub' },
          h(Checkbox, {
            label: t('useBoardLabel') + ' (' + capabilities.taskBoardProject.name + ')',
            checked: useBoard,
            disabled: busy,
            onChange: setUseBoard,
          })),
        enabled && filePicker(key) && h('div', { className: 'sfa-src-sub' },
          window.showOpenFilePicker
            ? h(Button, {
              variant: 'outline', size: 'sm', disabled: busy,
              icon: h(IconFolderOpenOutlineRegular, { size: 14 }),
              onClick: async () => {
                try {
                  report('')
                  pick({ ...files, [key]: await window.showOpenFilePicker({ multiple }) })
                } catch (err) {
                  if (err.name !== 'AbortError') report(t('failed'))
                }
              },
            }, chosenNames ? t('rechooseFiles') : t('chooseFiles'))
            : h('input', {
              className: 'sfa-file-input', type: 'file', disabled: busy, multiple,
              onChange: e => {
                report('')
                pick({ ...files, [key]: Array.from(e.target.files || []) })
              },
            }),
          chosenNames
            ? h(Tag, { tone: 'outline' }, chosenNames)
            : h('span', { className: 'sfa-modal-note' }, t('needPickFile'))))
      }

      const summaryCards = preview
        ? Object.entries(preview).map(([key, value]) => ({ key, ...summarizePreview(key, value, t) }))
        : []

      return h(Modal, {
        open: true,
        title: preview ? t('preview') : t('share'),
        closeLabel: t('close'),
        onClose: cancel,
        footer: h(React.Fragment, null,
          preview && h(Button, { variant: 'ghost', onClick: () => { show(null); report('') } }, t('backStep')),
          h(Button, { onClick: cancel }, t('cancel')),
          preview
            ? h(Button, {
              variant: 'primary',
              onClick: () => grant({ data: preview, keys: [...selected], files: { ...files }, useBoard, follow: live && canFollow ? read : null }),
            }, live && canFollow ? t('startSync') : t('once'))
            : h(Button, {
              variant: 'primary',
              disabled: busy || !selected.length || missingFiles,
              onClick: inspect,
            }, busy ? t('previewing') : t('previewBtn') + (selected.length ? ' (' + selected.length + ')' : ''))),
      }, h('div', { className: 'sfa-modal-body' },
        h(ContextStrip, { artifactTitle: item.title, artifactId: item.id, sessionTitle, sessionId, t }),
        preview
          ? h(React.Fragment, null,
            h('p', { className: 'sfa-modal-note' }, t('previewNote')),
            h('div', { className: 'sfa-summary-grid' },
              summaryCards.map(card => h('div', { key: card.key, className: 'sfa-summary-card' },
                h('strong', { title: card.title }, card.title),
                card.detail && h('span', null, card.detail)))),
            canFollow && h(Checkbox, { checked: live, onChange: follow, label: t('followLabel') }),
            h(Button, {
              variant: 'ghost', size: 'sm', className: 'sfa-more-btn',
              onClick: () => setShowRaw(v => !v),
            }, showRaw ? t('rawJsonHide') : t('rawJsonShow')),
            showRaw && h(RawJsonPreview, { renderFactorySlot, value: preview }))
          : h(React.Fragment, null,
            h('p', { className: 'sfa-modal-note' }, t('shareNote')),
            requestedKeys.length > 0 && h(React.Fragment, null,
              h('div', { className: 'sfa-group-label' }, h('span', null, t('requestedGroup'))),
              h('div', { className: 'sfa-src-list' }, requestedKeys.map(renderRow))),
            otherKeys.length > 0 && h(React.Fragment, null,
              requestedKeys.length > 0 && h(Button, {
                variant: 'ghost', size: 'sm', className: 'sfa-more-btn',
                onClick: () => setShowExtras(v => !v),
              }, showExtras ? t('hideOtherSources') : t('showOtherSources')),
              showExtras && h(React.Fragment, null,
                h('div', { className: 'sfa-group-label' }, h('span', null, t('otherGroup'))),
                h('div', { className: 'sfa-src-list' }, otherKeys.map(renderRow))))),
        error && h('div', { className: 'sfa-alert', role: 'alert' }, error)))
    }

    function Viewer({
      ctx, url, origin, sessionId, sessionTitle, activeSessionId, capabilities,
      item, rev, live, revision, compact, mode: initialMode, autoConnect, zh: chinese,
      request, tabActions, tabVisible, canDockRight, renderFactorySlot,
      onBack, onToggleLive, onSwitchLiveAndConnect, onOpenInMain, onOpenInRight,
      onOpenTask, onOpenSession, onCopyLink, onCopyId, onClose,
    }) {
      const canShare = Boolean(sessionId && revision === undefined)
      const container = useRef(null)
      const pending = useRef(null)
      const visibleRef = useRef(tabVisible !== false)
      visibleRef.current = tabVisible !== false

      const [question, ask] = useState(null)
      const [mode, changeMode] = useState(initialMode)
      const [choosing, choose] = useState(Boolean(autoConnect && canShare))
      const [grant, setGrant] = useState(null)
      const [permHintDismissed, dismissPermHint] = useState(false)
      const [modeMenuOpen, setModeMenuOpen] = useState(false)
      const [dataMenuOpen, setDataMenuOpen] = useState(false)
      const [moreMenuOpen, setMoreMenuOpen] = useState(false)
      const [{ phase, liveRev }, setStatus] = useState({ phase: 'loading', liveRev: undefined })
      const [retry, reload] = useState(0)
      const [syncError, setSyncError] = useState('')
      const syncTriggerRef = useRef(null)

      const t = useCallback(key => (chinese ? zh : en)[key], [chinese])
      const remote = useMemo(() => ({
        sessionApi: ctx.remote.session,
        schedule: ctx.get('remote:schedule'),
        forgePanel: ctx.get('remote:forgePanel'),
      }), [ctx])

      const triggerReload = useCallback(() => {
        setSyncError('')
        reload(x => x + 1)
      }, [])

      useEffect(() => {
        if (!tabActions?.bindCommands) return undefined
        return tabActions.bindCommands({ refresh: triggerReload })
      }, [tabActions, triggerReload])

      const review = useCallback((signal, title, body, items, tone) => {
        check(!signal.aborted && !pending.current, t('busy'))
        return new Promise((resolve, reject) => {
          const abort = () => finish(null)
          function finish(result) {
            if (pending.current !== finish) return
            pending.current = null
            signal.removeEventListener('abort', abort)
            ask(null)
            if (signal.aborted || !result) reject(new Refusal(t('denied')))
            else resolve(result)
          }
          pending.current = finish
          signal.addEventListener('abort', abort, { once: true })
          ask({ title, body, items, tone, finish })
        })
      }, [t])

      const sessionTitleRef = useRef(sessionTitle)
      sessionTitleRef.current = sessionTitle
      const itemTitleRef = useRef(item.title)
      itemTitleRef.current = item.title
      const entityIdRef = useRef(item.entityId)
      entityIdRef.current = item.entityId
      const reviewRef = useRef(review)
      reviewRef.current = review
      const tRef = useRef(t)
      tRef.current = t
      const appRef = useRef(null)

      useEffect(() => {
        if (appRef.current?.frame) {
          appRef.current.frame.title = item.title || item.id
        }
      }, [item.title, item.id])

      useEffect(() => {
        const controller = new AbortController()
        const { signal } = controller
        let stop = null
        let timer = null
        let syncInFlight = false
        let syncController = null
        const theme = () => ctx.theme.getTheme().active.colorScheme
        const link = new URL(url)
        const reviewBridge = (...args) => reviewRef.current(...args)
        const tBridge = key => tRef.current(key)
        const opts = canShare
          ? bindings(remote, sessionId, sessionTitleRef.current, link, grant?.data || {}, reviewBridge, tBridge)
          : { id: item.id, origin: link.origin, revision, readOnly: revision !== undefined }
        setStatus({ phase: 'loading', liveRev: undefined })
        const app = mountArtifact(container.current, {
          ...opts,
          mode,
          theme: theme(),
          title: itemTitleRef.current || item.id,
          onEvent(name, payload) {
            if (signal.aborted || payload?.id !== item.id) return
            if (!['loading', 'ready', 'rendered', 'auth-required', 'load-error', 'render-error'].includes(name)) return
            setStatus({ phase: name, liveRev: payload.rev })
            if (name === 'ready' && entityIdRef.current) app.select([entityIdRef.current])
          },
          onClose: () => {
            if (!signal.aborted) setStatus(prev => ({ ...prev, phase: 'connect' }))
            controller.abort()
          },
        })
        appRef.current = app
        const current = { ...grant?.data }
        async function refreshSync() {
          if (signal.aborted || !grant?.follow || syncInFlight) return
          clearTimeout(timer)
          timer = null
          syncInFlight = true
          const runController = new AbortController()
          syncController = runController
          const runSignal = typeof AbortSignal.any === 'function'
            ? AbortSignal.any([signal, runController.signal])
            : runController.signal
          try {
            if (!document.hidden && visibleRef.current && app.frame.getClientRects().length) {
              const data = await grant.follow(runSignal)
              if (signal.aborted || runController.signal.aborted) return
              setSyncError('')
              for (const [key, value] of Object.entries(data)) {
                const previous = current[key]
                const same = value === previous
                  || (projection(key)
                    ? value?.content === previous?.content
                    : JSON.stringify(value) === JSON.stringify(previous))
                if (same) continue
                app.publish(key, value)
                current[key] = value
              }
            }
            if (!signal.aborted && !runController.signal.aborted) {
              timer = setTimeout(refreshSync, 5000)
            }
          } catch (err) {
            if (!signal.aborted && !runController.signal.aborted) {
              setSyncError(err?.message || tRef.current('failed'))
            }
          } finally {
            if (syncController === runController) {
              syncController = null
              syncInFlight = false
            }
          }
        }
        syncTriggerRef.current = () => {
          clearTimeout(timer)
          timer = null
          if (syncInFlight) {
            syncController?.abort()
            syncController = null
            syncInFlight = false
          }
          setSyncError('')
          void refreshSync()
        }
        app.ready.then(() => {
          if (signal.aborted) return
          app.setTheme(theme())
          stop = ctx.on('theme/change', () => { if (!signal.aborted) app.setTheme(theme()) })
          if (grant?.follow) timer = setTimeout(refreshSync, 5000)
        }).catch(() => {
          if (!signal.aborted) setStatus(prev => ({ ...prev, phase: 'connect' }))
        })
        return () => {
          if (appRef.current === app) appRef.current = null
          syncTriggerRef.current = null
          syncController?.abort()
          syncController = null
          controller.abort()
          clearTimeout(timer)
          stop?.()
          app.destroy()
        }
      }, [url, sessionId, revision, mode, grant, retry, canShare, ctx, remote, item.id])

      const blockingError = ['connect', 'auth-required', 'load-error'].includes(phase)
      const dotState = blockingError ? (phase === 'auth-required' ? 'warning' : 'error')
        : (phase === 'render-error' || syncError ? 'warning' : (phase === 'loading' ? 'ongoing' : 'done'))

      const modeOptions = [
        { value: 'compact', label: t('modeCompact') },
        { value: 'full', label: t('modeFull') },
        { value: 'run', label: t('modeRun') },
      ]
      const currentModeLabel = mode === 'compact' ? t('modeCompact') : (mode === 'run' ? t('modeRun') : t('modeFull'))
      const requestedCount = item.sources?.length || 0
      const taskCode = item.task?.identifier || item.taskId

      const overflowItems = [
        compact
          ? { id: 'expand', label: t('expandMain'), icon: h(IconFullscreenOutlineRegular, { size: 14 }) }
          : (canDockRight ? { id: 'dock', label: t('dockRight'), icon: h(IconPanelLeftOutlineRegular, { size: 14 }) } : null),
        sessionId && (!compact || sessionId !== activeSessionId)
          ? { id: 'session', label: t('openSession') + (sessionTitle ? ' · ' + sessionTitle : ''), icon: h(IconChevronLeftOutlineRegular, { size: 14 }) }
          : null,
        (item.taskId || item.task)
          ? { id: 'task', label: t('openTask') + (taskCode ? ' · ' + taskCode : ''), icon: h(IconLinkOutlineRegular, { size: 14 }) }
          : null,
        { type: 'separator', id: 'sep-1' },
        { id: 'reload', label: t('reload'), icon: h(IconRefreshOutlineRegular, { size: 14 }) },
        { id: 'web', label: t('openOnWeb'), icon: h(IconRightUpOutlineRegular, { size: 14 }) },
        { id: 'copy-link', label: t('copyLink'), icon: h(IconCopyOutlineRegular, { size: 14 }) },
        { id: 'copy-id', label: t('copyId'), icon: h(IconCopyOutlineRegular, { size: 14 }) },
      ].filter(Boolean)

      const dataMenuItems = [
        { id: 'change', label: t('changeSources'), icon: h(IconDatabaseOutlineRegular, { size: 14 }) },
        { id: 'disconnect', label: grant?.follow ? t('stopSync') : t('disconnectData'), icon: h(IconCloseOutlineRegular, { size: 14 }), danger: true },
      ]

      return h(React.Fragment, null,
        h('header', { className: compact ? 'sfa-header sfa-header-compact' : 'sfa-header' },
          h('div', { className: 'sfa-header-left' },
            h(Tooltip, { label: t('back'), side: 'bottom', portal: true },
              h(Button, {
                variant: 'ghost', size: 'sm', className: 'sfa-icon-btn',
                'aria-label': t('back'),
                icon: h(IconChevronLeftOutlineRegular, { size: 15 }),
                onClick: onBack,
              })),
            h(StateDot, { state: dotState, size: dotState === 'ongoing' ? 12 : 8 }),
            h('strong', { className: 'sfa-header-title', title: item.title || item.id }, item.title || item.id),
            !rev && liveRev && h(Tag, { tone: 'quiet' }, 'v' + liveRev),
            item.reviewStatus === 'in-review' && h(Tag, { tone: 'warning' }, chinese ? '待审阅' : 'In review'),
            (item.taskId || item.task) && h('span', { className: 'sfa-task-inline' },
              h(Tooltip, { label: item.task?.title || t('openTask'), side: 'bottom', portal: true },
                h('button', {
                  type: 'button',
                  className: 'sfa-meta-chip',
                  onClick: () => onOpenTask(item.task?.id || item.taskId, taskCode),
                }, h(IconLinkOutlineRegular, { size: 11 }), h('span', null, taskCode))))),
          h('div', { className: 'sfa-header-right' },
            Number.isSafeInteger(rev) && rev > 0 && h('div', { className: 'sfa-ver-toggle', role: 'group', 'aria-label': t('deliveredVer') + rev },
              h('button', {
                type: 'button',
                className: 'sfa-ver-btn',
                'aria-pressed': !live,
                onClick: () => { if (live) onToggleLive(false) },
              }, compact ? 'v' + rev : t('deliveredVer') + rev),
              h('button', {
                type: 'button',
                className: 'sfa-ver-btn',
                'aria-pressed': live,
                onClick: () => { if (!live) onToggleLive(true) },
              }, compact ? t('liveShort') : t('liveVer'))),
            h('span', { className: 'sfa-mode-seg' },
              h(SegmentedControl, {
                id: 'sfa-mode',
                value: mode,
                options: modeOptions,
                onChange: changeMode,
                label: t('viewModeLabel'),
              })),
            h('span', { className: 'sfa-mode-compact' },
              h(Menu, {
                open: modeMenuOpen,
                onClose: () => setModeMenuOpen(false),
                align: 'end',
                portal: true,
                dense: true,
                selectedId: mode,
                items: modeOptions.map(o => ({ id: o.value, label: o.label })),
                onSelect: next => {
                  setModeMenuOpen(false)
                  changeMode(next)
                },
                anchor: h(Button, {
                  variant: 'ghost', size: 'sm',
                  onClick: () => setModeMenuOpen(v => !v),
                }, currentModeLabel, h(IconChevronDownOutlineRegular, { size: 12 })),
              })),
            canShare && (grant
              ? h(Menu, {
                open: dataMenuOpen,
                onClose: () => setDataMenuOpen(false),
                align: 'end',
                portal: true,
                dense: true,
                items: dataMenuItems,
                onSelect: action => {
                  setDataMenuOpen(false)
                  if (action === 'change') choose(true)
                  else {
                    setSyncError('')
                    setGrant(null)
                  }
                },
                anchor: h(Button, {
                  variant: 'outline', size: 'sm', className: 'sfa-data-btn', 'data-active': 'true',
                  onClick: () => setDataMenuOpen(v => !v),
                },
                h(StateDot, { state: syncError ? 'warning' : 'done', size: 8 }),
                h('span', { className: 'sfa-data-label' },
                  grant.follow ? t('dataSyncing') : t('dataShared') + ' ' + (grant.keys?.length || 1))),
              })
              : h(Tooltip, { label: t('connectData'), side: 'bottom', portal: true },
                h(Button, {
                  variant: requestedCount > 0 ? 'outline' : 'ghost',
                  size: 'sm',
                  className: 'sfa-data-btn',
                  disabled: Boolean(question),
                  icon: h(IconDatabaseOutlineRegular, { size: 14 }),
                  onClick: () => choose(true),
                },
                h('span', { className: 'sfa-data-label' }, t('connectData')),
                requestedCount > 0 && h('span', { className: 'sfa-data-badge' }, String(requestedCount))))),
            !canShare && sessionId && revision !== undefined && requestedCount > 0 && h(Tooltip, { label: t('switchAndConnect'), side: 'bottom', portal: true },
              h(Button, {
                variant: 'outline', size: 'sm', className: 'sfa-data-btn',
                icon: h(IconDatabaseOutlineRegular, { size: 14 }),
                onClick: onSwitchLiveAndConnect,
              }, h('span', { className: 'sfa-data-label' }, t('switchAndConnect')))),
            h(Menu, {
              open: moreMenuOpen,
              onClose: () => setMoreMenuOpen(false),
              align: 'end',
              portal: true,
              dense: true,
              items: overflowItems,
              onSelect: action => {
                setMoreMenuOpen(false)
                if (action === 'expand') onOpenInMain()
                else if (action === 'dock') onOpenInRight()
                else if (action === 'session') onOpenSession(sessionId)
                else if (action === 'task') onOpenTask(item.task?.id || item.taskId, taskCode)
                else if (action === 'reload') triggerReload()
                else if (action === 'web') window.open(url, '_blank', 'noopener,noreferrer')
                else if (action === 'copy-link') onCopyLink()
                else if (action === 'copy-id') onCopyId()
              },
              anchor: h(Tooltip, { label: t('moreActions'), side: 'bottom', portal: true },
                h(Button, {
                  variant: 'ghost', size: 'sm', className: 'sfa-icon-btn',
                  'aria-label': t('moreActions'),
                  icon: h(IconEllipsisOutlineRegular, { size: 15 }),
                  onClick: () => setMoreMenuOpen(v => !v),
                })),
            }),
            onClose && !compact && h(Tooltip, { label: t('close'), side: 'bottom', portal: true },
              h(Button, {
                variant: 'ghost', size: 'sm', className: 'sfa-icon-btn',
                'aria-label': t('close'),
                icon: h(IconCloseOutlineRegular, { size: 15 }),
                onClick: onClose,
              })))),
        grant && !permHintDismissed && h('div', { className: 'sfa-strip', role: 'status' },
          h('div', { className: 'sfa-strip-main' },
            h(IconInfoOutlineRegular, { size: 14 }),
            h('span', null, t('appPermHint'))),
          h('div', { className: 'sfa-strip-actions' },
            mode === 'run' && h(Button, { variant: 'outline', size: 'sm', onClick: () => changeMode('full') }, t('switchToFull')),
            h(Button, { variant: 'ghost', size: 'sm', onClick: () => dismissPermHint(true) }, t('dismiss')))),
        syncError && h('div', { className: 'sfa-strip', 'data-tone': 'warning', role: 'alert' },
          h('div', { className: 'sfa-strip-main' },
            h(IconWarningTriangleOutlineRegular, { size: 14 }),
            h('span', null, t('syncPaused') + ' (' + syncError + ')')),
          h('div', { className: 'sfa-strip-actions' },
            h(Button, { variant: 'outline', size: 'sm', onClick: () => syncTriggerRef.current?.() }, t('retrySync')),
            h(Button, { variant: 'ghost', size: 'sm', onClick: () => { setSyncError(''); setGrant(null) } }, t('disconnectData')))),
        phase === 'render-error' && h('div', { className: 'sfa-strip', 'data-tone': 'warning', role: 'alert' },
          h('div', { className: 'sfa-strip-main' },
            h(IconWarningTriangleOutlineRegular, { size: 14 }),
            h('span', null, t('render-error'))),
          h('div', { className: 'sfa-strip-actions' },
            h(Button, { variant: 'outline', size: 'sm', onClick: triggerReload }, t('retry')),
            h(Button, { variant: 'ghost', size: 'sm', onClick: () => window.open(url, '_blank', 'noopener,noreferrer') }, t('openOnWeb')))),
        h('div', { className: 'sfa-stage' },
          h('div', { ref: container, className: 'sfa-frame', 'data-hidden': blockingError ? 'true' : undefined }),
          blockingError && h('div', { className: 'sfa-overlay', role: 'alert' },
            h(IconWarningTriangleOutlineRegular, { size: 24 }),
            h('strong', null, t(phase)),
            h('p', null, t(phase + '-desc')),
            h('div', { className: 'sfa-overlay-actions' },
              phase === 'auth-required'
                ? h(React.Fragment, null,
                  h(Button, {
                    variant: 'primary', size: 'sm',
                    icon: h(IconRightUpOutlineRegular, { size: 14 }),
                    onClick: () => window.open(url, '_blank', 'noopener,noreferrer'),
                  }, t('signInWeb')),
                  h(Button, { variant: 'outline', size: 'sm', onClick: triggerReload }, t('signedInRetry')))
                : h(React.Fragment, null,
                  revision !== undefined && phase === 'load-error' && h(Button, {
                    variant: 'primary', size: 'sm', onClick: () => onToggleLive(true),
                  }, t('openLiveFallback')),
                  h(Button, {
                    variant: revision !== undefined && phase === 'load-error' ? 'outline' : 'primary',
                    size: 'sm', onClick: triggerReload,
                  }, t('retry')),
                  h(Button, {
                    variant: 'outline', size: 'sm',
                    icon: h(IconRightUpOutlineRegular, { size: 14 }),
                    onClick: () => window.open(url, '_blank', 'noopener,noreferrer'),
                  }, t('openOnWeb')))),
            h('span', { className: 'sfa-overlay-meta' }, origin + (liveRev ? ' · v' + liveRev : '')))),
        canShare && choosing && h(Connection, {
          item, remote, capabilities, request, sessionId, sessionTitle, activeGrant: grant, renderFactorySlot, t,
          cancel: () => choose(false),
          grant(value) {
            choose(false)
            dismissPermHint(false)
            setSyncError('')
            setGrant(value)
          },
        }),
        question && h(Approval, {
          artifactTitle: item.title, artifactId: item.id, sessionTitle, sessionId, question, t,
        }))
    }
    return { Viewer }
  },
  meta: () => ({
    stylesheets: {
      'viewer.css': {
        text: () => `
.sfa-stage{position:relative;flex:1;min-height:0;min-width:0;display:flex;flex-direction:column}
.sfa-frame{flex:1;min-height:0;width:100%}
.sfa-frame[data-hidden='true']{visibility:hidden}
.sfa-overlay{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;background:var(--dsw-alias-bg-base);text-align:center;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:1.6}
.sfa-overlay strong{font-size:14px;font-weight:500;color:var(--dsw-alias-label-primary)}
.sfa-overlay p{margin:0;max-width:440px;text-wrap:balance}
.sfa-overlay-actions{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px;margin-top:4px}
.sfa-overlay-meta{font-size:11px;font-family:var(--ds-font-family-code);color:var(--dsw-alias-label-tertiary);word-break:break-all;max-width:420px}
.sfa-strip{display:flex;flex:0 0 auto;align-items:center;justify-content:space-between;gap:8px;padding:6px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-card-fill);font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.sfa-strip[data-tone='warning']{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,var(--dsw-alias-bg-base));color:var(--dsw-alias-label-primary)}
.sfa-strip-main{display:flex;align-items:center;gap:6px;min-width:0;flex:1}
.sfa-strip-main span{min-width:0;overflow-wrap:anywhere}
.sfa-strip-actions{display:flex;align-items:center;gap:4px;flex:none}
.sfa-ver-toggle{display:inline-flex;align-items:center;box-sizing:border-box;height:28px;padding:2px;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-interactive-bg-hover);gap:2px}
.sfa-ver-btn{border:0;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;font-weight:500;line-height:16px;height:24px;padding:0 8px;border-radius:var(--dsw-radius-xs);cursor:pointer;white-space:nowrap;transition:background-color 120ms ease,color 120ms ease}
.sfa-ver-btn[aria-pressed='true']{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);box-shadow:var(--dsw-elevation-soft)}
.sfa-ver-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-1px}
.sfa-mode-seg{display:inline-flex;align-items:center}
.sfa-mode-seg [role='tablist']{padding:2px;border-radius:var(--dsw-radius-sm)}
.sfa-mode-seg [role='tab']{height:24px;padding:0 10px;font-size:12px;line-height:16px;border-radius:var(--dsw-radius-xs)}
.sfa-mode-seg [role='tablist'] > span[aria-hidden='true']{top:2px;left:2px;width:calc((100% - 4px - 2px * (var(--dsh-segment-count) - 1)) / var(--dsh-segment-count));height:calc(100% - 4px);border-radius:var(--dsw-radius-xs)}
.sfa-mode-compact{display:none}
.sfa-data-btn{gap:5px}
.sfa-data-btn[data-active='true']{color:var(--dsw-alias-state-success-primary)}
.sfa-data-badge{display:inline-flex;align-items:center;justify-content:center;min-width:16px;height:16px;padding:0 4px;border-radius:999px;corner-shape:round;background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 14%,transparent);color:var(--dsw-alias-state-business-primary);font-size:10px;font-weight:600;line-height:1}
.sfa-task-inline{display:inline-flex}
.sfa-modal-body{display:flex;flex-direction:column;gap:12px;overflow:auto;max-height:66dvh;padding-right:2px;overflow-wrap:anywhere}
.sfa-ctx-strip{display:flex;align-items:center;gap:8px;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-card-fill);font-size:12px;min-width:0}
.sfa-ctx-item{display:flex;flex-direction:column;gap:1px;min-width:0;flex:1}
.sfa-ctx-item strong{min-width:0;font-size:12px;font-weight:500;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sfa-ctx-item span{min-width:0;font-size:11px;color:var(--dsw-alias-label-tertiary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sfa-ctx-arrow{flex:none;color:var(--dsw-alias-label-tertiary)}
.sfa-group-label{display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:11px;font-weight:500;color:var(--dsw-alias-label-tertiary);margin-top:2px}
.sfa-src-list{display:flex;flex-direction:column;gap:6px}
.sfa-src-row{display:flex;flex-direction:column;gap:6px;padding:9px 11px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-card-fill);transition:border-color 120ms ease}
.sfa-src-row[data-checked='true']{border-color:var(--dsw-alias-border-l3)}
.sfa-src-row[data-disabled='true']{opacity:.58}
.sfa-src-top{display:flex;align-items:flex-start;justify-content:space-between;gap:8px}
.sfa-src-desc{margin:0 0 0 24px;font-size:11px;line-height:16px;color:var(--dsw-alias-label-tertiary)}
.sfa-src-sub{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-left:24px}
.sfa-file-input{font-size:12px;color:var(--dsw-alias-label-secondary);max-width:100%}
.sfa-summary-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(160px,100%),1fr));gap:8px}
.sfa-summary-card{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-card-fill);min-width:0}
.sfa-summary-card strong{min-width:0;font-size:12px;font-weight:500;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sfa-summary-card span{font-size:11px;color:var(--dsw-alias-label-secondary)}
.sfa-pre{white-space:pre-wrap;max-height:34dvh;overflow:auto;margin:0;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-card-fill));font-family:var(--ds-font-family-code);font-size:12px;line-height:18px;color:var(--dsw-alias-label-primary)}
.sfa-code-box{min-width:0}
.sfa-code-box:has([data-code-viewer],[data-code-viewer-loading]){display:flex;flex-direction:column;height:clamp(180px,34dvh,360px);border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-card-fill));overflow:hidden}
.sfa-excerpt-card{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-md);background:var(--dsw-alias-card-fill)}
.sfa-excerpt-head{display:flex;align-items:center;justify-content:space-between;gap:8px}
.sfa-alert{padding:8px 10px;border-radius:var(--dsw-radius-sm);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary);font-size:12px;line-height:18px}
.sfa-modal-note{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.sfa-more-btn{align-self:flex-start}
@container(max-width:560px){.sfa-mode-seg{display:none}.sfa-mode-compact{display:inline-flex}.sfa-task-inline{display:none}}
@container(max-width:440px){.sfa-data-label{display:none}}
@media(max-width:600px){.sfa-mode-seg{display:none}.sfa-mode-compact{display:inline-flex}.sfa-task-inline{display:none}.sfa-data-label{display:none}}
@media(prefers-reduced-motion:reduce){.sfa-ver-btn,.sfa-src-row{transition:none}}
` },
    },
  }),
})
