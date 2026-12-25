window.__ModuleLoader__.load({
  id: 'dsh-compute',
  factory(require) {
    const { Fragment, createElement: h, useState, useRef, useEffect, useLayoutEffect, useSyncExternalStore } = require('react')
    const {
      Button, Input, Modal, Switch, Tag, StateDot, SegmentedTabs, DisclosureRow, Tooltip,
      IconTerminalOutlineRegular, IconFolderOpenOutlineRegular, IconRefreshOutlineRegular,
      IconPlusOutlineRegular, IconTrashOutlineRegular, IconHubOutlineRegular,
      IconAgentsOutlineRegular, IconCheckOutlineRegular, IconChevronLeftOutlineRegular,
      IconCloseOutlineRegular, IconPlayOutlineRegular, IconEditOutlineRegular,
      IconCopyOutlineRegular, IconWarningOutlineRegular, IconSettingsOutlineRegular,
      IconListPenOutlineRegular,
      writeClipboard,
    } = require('@deepseek-ai/dsh-client-ui-primitives')

    const NS = 'compute'
    const SLOTS = ['conversation.composer.dock', 'conversation.hero.options']
    const SIDEBAR_HEADER_SLOT = 'sidebar.workspaces.header.action'
    const VALID_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,199}$/
    const MODES = ['shell', 'files', 'agent']

    const EN = {
      title: 'Cloud Compute',
      short: 'Compute',
      addCloudWorkspace: 'Add cloud workspace',
      addCloudWorkspaceDesc: 'Create a cloud sandbox or pick a running one to mount directly as a native workspace in the sidebar.',
      createAndOpenWorkspace: 'Create & open cloud workspace',
      provisioningWorkspace: 'Creating machine & installing host runtime (about 15s)…',
      openAsWorkspace: 'Open workspace',
      openingExistingWorkspace: 'Connecting & mounting workspace…',
      destroyQuick: 'Destroy',
      close: 'Close',
      cancel: 'Cancel',
      refresh: 'Refresh',
      back: 'Back',
      copy: 'Copy',
      copied: 'Copied',

      unboundTitle: 'Run tools & files on a cloud sandbox',
      unboundHint: 'Keep your local model, keys, and chat history here. Spin up a cloud machine for isolated builds, files, or autonomous runs.',
      existingTitle: 'Running instances',
      noInstances: 'No running instances found.',
      newInstance: 'New cloud machine',
      presetDev: 'Cloud Dev Workspace',
      presetDevDesc: 'Keep this chat’s model locally; run files, shell, and native DSH tools remotely.',
      presetFiles: 'Remote Files & Sandbox',
      presetFilesDesc: 'Lightweight file storage and shell commands without installing a daemon.',
      presetAgent: 'Autonomous Cloud Agent',
      presetAgentDesc: 'Install headless DSH on the machine to run background tasks after you close the browser.',
      useInstance: 'Connect',
      reviewCreate: 'Review & create',
      confirmCreate: 'Create & start billing',
      billingNote: 'Creating a cloud machine incurs usage charges. Closing DSH or detaching does not stop billing.',
      directNote: 'Direct Agent37 instances have no automatic timeout. Destroy when done.',
      planDenied: 'No placement available right now. Check your provider and balance.',
      noEstimate: 'Live price estimate unavailable.',
      cost: 'Est.',
      hold: 'Hold',
      spent: 'Spent',
      timeout: 'Auto-stop',
      minutes: 'min',
      hour: 'hr',
      minute: 'min',
      second: 's',
      created: 'Created',
      sharedBadge: 'Native Host',
      recommendedBadge: 'Recommended',
      linkedCount: '{n} chat(s)',
      inRemoteSession: 'This chat is already running on a remote host',
      reconnectTitle: 'Remote host {id} disconnected (e.g. after DSH restart)',
      reconnectBtn: 'Reconnect host',
      stepInstance: 'Machine online',
      stepRuntime: 'Host runtime',
      stepWorkspace: 'Remote chat',

      tabOverview: 'Overview',
      tabFiles: 'Files',
      tabTerminal: 'Terminal',
      tabAgent: 'Agent',
      tabsLabel: 'Cloud machine sections',

      primaryWorkspaceTitle: 'Develop with your current model',
      primaryWorkspaceDesc: 'Opens a new DSH workspace session on this machine. Model calls stay local; files and commands run in the cloud.',
      openWorkspaceBtn: 'Open remote dev chat',
      openingWorkspace: 'Preparing & opening…',
      sharingHost: 'Share as native host',
      stopSharing: 'Stop sharing host',
      enableHostsHint: 'Enable the optional Hosts bundle in DSH to mount this machine as a native remote workspace.',
      localModelTag: 'Model: {model}',
      defaultModelNote: 'Uses your default local model.',
      workspaceOpened: 'Remote workspace session opened.',
      workspaceCreatedSidebar: 'Remote workspace created. Open the new chat from the sidebar.',

      envTitle: 'Runtime environment',
      envDaemon: 'Execution Host',
      envAgent: 'Headless DSH',
      envIdle: 'Not installed',
      envPending: 'Installing…',
      envReady: 'Ready',
      envFailed: 'Failed',
      prepareDaemon: 'Prepare host runtime',
      prepareAgent: 'Install headless DSH',
      retrySetup: 'Retry setup',
      viewLog: 'Install log',
      modelKeyOk: 'Remote model key detected',
      modelKeyMissing: 'No remote DEEPSEEK_API_KEY detected',
      autoSetupLabel: 'Install runtime on creation',
      vaultLabel: 'Inject DEEPSEEK_API_KEY from ComputeSDK vault',
      vaultHint: 'Only enable if configured on ComputeSDK. Processes on this machine can read it. Model usage is billed.',

      advancedTitle: 'Access & instance controls',
      toolAccessLabel: 'Chat tool (compute_remote) scope',
      toolAccessHint: 'Controls what the local AI may request via compute_remote (each call still asks approval).',
      modeFiles: 'Files only',
      modeShell: 'Files & Shell',
      modeAgent: 'Cloud Agent',
      workingDir: 'Working directory',
      setDir: 'Set',
      dirPlaceholder: '/home/node/workspace',
      switchInstance: 'Switch instance',
      detach: 'Disconnect chat',
      destroy: 'Destroy machine…',
      confirmDestroy: 'Destroy permanently',
      destroyWarning: 'Permanently deletes {id} and all files on it. Active remote workspaces using it will disconnect.',
      detachNote: 'Disconnecting only unlinks this chat. The cloud machine stays alive and keeps billing.',

      filesEmpty: 'Empty directory',
      filesTruncated: 'Showing first 200 items.',
      parentDir: 'Up',
      newFileBtn: 'New file',
      newFolderBtn: 'New folder',
      saveFile: 'Save',
      cancelEdit: 'Discard',
      savedFile: 'File saved.',
      fileNamePlaceholder: 'Relative path or /absolute/path',
      folderNamePlaceholder: 'Folder path',
      fileContentPlaceholder: 'File content (up to 64 KiB)',
      pathJumpPlaceholder: 'Jump to directory path…',
      goBtn: 'Go',
      editFile: 'Edit',
      editing: 'Editing',
      setAsCwd: 'Set as workdir',
      cwdUpdated: 'Working directory updated.',
      fileTruncatedHint: 'File exceeds 64 KiB (preview only). Edit in a remote workspace or terminal.',
      fileBinaryHint: 'Binary file cannot be edited as text.',
      fileRedactedTag: 'Redacted',
      fileRedactedHint: 'Secrets were redacted; whole-file edit disabled to protect originals. Edit in terminal.',
      noFileSelected: 'Select a file to preview or edit.',
      bytesUnit: 'B',

      quickCmdPlaceholder: 'Run a one-off shell command…',
      runCmd: 'Run',
      ptyTitle: 'Interactive Shell (PTY)',
      openPty: 'Start shell',
      closePty: 'Close shell',
      sendLine: 'Send',
      interrupt: 'Ctrl+C',
      ptyInputPlaceholder: 'Type a command and press Enter…',
      ptyHint: 'Stays alive across panel closes (5 min idle timeout). Do not type secrets.',
      ptyInvalidLine: 'Single line up to 4095 bytes, no control characters.',
      ptyEnded: 'Shell session ended.',
      exitCode: 'Exit {code}',

      agentPromptPlaceholder: 'Describe a task for autonomous cloud DSH…',
      startBg: 'Start in background',
      runNow: 'Run foreground',
      agentFeeNote: 'Autonomous tasks run on the cloud machine and may incur model fees.',
      jobsTitle: 'Background tasks',
      noJobs: 'No background tasks on this machine yet.',
      checkJob: 'View',
      stopJob: 'Stop',
      confirmStop: 'Request stop',
      stopWarning: 'Send SIGTERM to background task {id}?',
      followUpPlaceholder: 'Send a follow-up instruction in the same remote session…',
      resumeJob: 'Continue task',
      statusRunning: 'Running',
      statusSubmitted: 'Starting',
      statusExited: 'Finished',
      statusFailed: 'Failed',
      statusUnknown: 'Unknown',
      statusMissing: 'Missing',
      statusUnavailable: 'DSH unavailable',
      stopRequested: 'Stop signal sent.',

      missingKeyTitle: 'Compute credentials not configured',
      missingKeyHint: 'Set {key} in DSH Credentials (or host environment) and refresh. Never paste keys into chat.',
      busyHint: 'An operation is running on this instance…',
      errorGeneric: 'Operation failed. Check instance state and refresh.',
      errorCreate: 'Creation was not confirmed. Refresh running instances before creating another.',
      reasonNode: 'Unsupported Node.js / architecture',
      reasonNpm: 'npm not found on remote machine',
      reasonInstall: 'Package install failed',
      reasonWorkspace: 'Workspace directory permission denied',
      reasonNetwork: 'Network download failed',
      reasonRuntime: 'Runtime self-check failed',
      reasonUnknown: 'Unexpected error',
    }

    const ZH = {
      title: '云端计算',
      short: '云端计算',
      addCloudWorkspace: '新建云端工作区',
      addCloudWorkspaceDesc: '直接创建一台云主机并挂载到左侧工作区，像打开本地文件夹一样直接对话开发。模型与密钥留在你本机。',
      createAndOpenWorkspace: '确认计费并打开工作区',
      provisioningWorkspace: '正在创建云主机并准备执行主机环境（约 10–20 秒）…',
      openAsWorkspace: '打开工作区',
      openingExistingWorkspace: '正在连接并挂载工作区…',
      destroyQuick: '销毁',
      close: '关闭',
      cancel: '取消',
      refresh: '刷新',
      back: '返回',
      copy: '复制',
      copied: '已复制',

      unboundTitle: '用云主机承载文件、命令与开发工作区',
      unboundHint: '模型、密钥与对话记录留在你本机 DSH，按需将代码执行与长期任务放到隔离的云端环境。',
      existingTitle: '运行中的实例',
      noInstances: '当前没有运行中的实例。',
      newInstance: '新建云主机',
      presetDev: '云端开发工作区',
      presetDevDesc: '沿用本机模型与网关，只把文件读写、Shell 和原生工作区放到云端。',
      presetFiles: '轻量文件与沙箱',
      presetFilesDesc: '快速读写文件或运行临时命令，创建时不安装额外组件。',
      presetAgent: '云端托管智能体',
      presetAgentDesc: '在云端安装无界面 DSH，关闭浏览器后仍可在后台执行并续聊。',
      useInstance: '连接',
      reviewCreate: '核对报价并创建',
      confirmCreate: '确认付费并创建',
      billingNote: '创建云主机将开始计费。关闭窗口或断开会话不会停止计费。',
      directNote: 'Agent37 直连实例没有自动超时销毁，用完请手动销毁。',
      planDenied: '当前暂无可用算力方案，请检查服务商配置或余额。',
      noEstimate: '暂无法获取实时估价。',
      cost: '预估',
      hold: '预授权',
      spent: '已计费',
      timeout: '超时',
      minutes: '分钟',
      hour: '小时',
      minute: '分钟',
      second: '秒',
      created: '创建于',
      sharedBadge: '已接入工作区',
      recommendedBadge: '推荐',
      linkedCount: '{n} 个会话',
      inRemoteSession: '当前会话已在远程执行主机上运行',
      reconnectTitle: '此会话原关联的云主机 {id} 已断开（如宿主重启后）',
      reconnectBtn: '一键重连并恢复主机',
      stepInstance: '云主机在线',
      stepRuntime: '执行主机组件',
      stepWorkspace: '原生工作区',

      tabOverview: '概览',
      tabFiles: '文件',
      tabTerminal: '终端',
      tabAgent: '托管',
      tabsLabel: '云主机功能切换',

      primaryWorkspaceTitle: '用本机模型在云端开发',
      primaryWorkspaceDesc: '在云主机上创建原生远程工作区并打开新会话。模型与密钥不离开本机，工具在云端执行。',
      openWorkspaceBtn: '一键新建远程开发会话',
      openingWorkspace: '正在接入并创建会话…',
      sharingHost: '仅共享为执行主机',
      stopSharing: '停止共享主机',
      enableHostsHint: '在 DSH 中启用官方「主机」插件后，即可一键挂载为原生远程工作区。',
      localModelTag: '当前模型：{model}',
      defaultModelNote: '将沿用本机默认模型。',
      workspaceOpened: '已创建并打开远程开发会话。',
      workspaceCreatedSidebar: '已创建远程工作区，请在侧栏打开新会话。',

      envTitle: '远端运行环境',
      envDaemon: '执行主机组件',
      envAgent: '云端 DSH',
      envIdle: '未安装',
      envPending: '准备中…',
      envReady: '已就绪',
      envFailed: '安装失败',
      prepareDaemon: '准备执行主机环境',
      prepareAgent: '安装云端 DSH',
      retrySetup: '重试安装',
      viewLog: '查看安装日志',
      modelKeyOk: '已检测到远端模型凭据',
      modelKeyMissing: '未检测到远端 DEEPSEEK_API_KEY',
      autoSetupLabel: '创建时自动准备运行环境',
      vaultLabel: '注入 ComputeSDK 组织密钥库 DEEPSEEK_API_KEY',
      vaultHint: '仅在平台已配置该密钥时开启。实例内进程可读取，使用的不是本机密钥，模型调用另计费。',

      advancedTitle: '权限与实例管理',
      toolAccessLabel: '当前会话工具（compute_remote）权限范围',
      toolAccessHint: '控制本机 AI 通过 compute_remote 可申请的操作，每次调用仍需单次批准。',
      modeFiles: '仅文件',
      modeShell: '文件与终端',
      modeAgent: '托管智能体',
      workingDir: '工作目录',
      setDir: '切换',
      dirPlaceholder: '/home/node/workspace',
      switchInstance: '切换其他实例',
      detach: '断开当前会话',
      destroy: '销毁实例…',
      confirmDestroy: '确认永久销毁',
      destroyWarning: '将永久删除 {id} 及其全部数据，无法恢复。正在使用它的远程工作区会断开连接。',
      detachNote: '断开仅解除本会话关联，云主机仍在线并继续计费。',

      filesEmpty: '空目录',
      filesTruncated: '仅显示前 200 项。',
      parentDir: '上级',
      newFileBtn: '新建文件',
      newFolderBtn: '新建目录',
      saveFile: '保存',
      cancelEdit: '取消编辑',
      savedFile: '文件已保存。',
      fileNamePlaceholder: '相对路径或 /绝对/路径',
      folderNamePlaceholder: '目录路径',
      fileContentPlaceholder: '文件内容（最多 64 KiB）',
      pathJumpPlaceholder: '输入目录路径跳转…',
      goBtn: '前往',
      editFile: '编辑',
      editing: '编辑中',
      setAsCwd: '设为工作目录',
      cwdUpdated: '工作目录已更新。',
      fileTruncatedHint: '文件超过 64 KiB，仅支持预览，请在远程工作区或终端中编辑。',
      fileBinaryHint: '二进制文件无法以文本方式编辑。',
      fileRedactedTag: '已脱敏',
      fileRedactedHint: '含脱敏密钥，已禁用整文件编辑以防覆盖原值，请在终端中修改。',
      noFileSelected: '点击左侧或上方文件以查看或编辑。',
      bytesUnit: 'B',

      quickCmdPlaceholder: '执行单次远端 Shell 命令…',
      runCmd: '运行',
      ptyTitle: '持久化交互终端',
      openPty: '启动终端',
      closePty: '关闭终端',
      sendLine: '发送',
      interrupt: 'Ctrl+C',
      ptyInputPlaceholder: '输入命令后回车发送…',
      ptyHint: '关闭弹窗后终端保持运行（5 分钟无输入自动关闭）。请勿输入密钥。',
      ptyInvalidLine: '每次仅支持单行文本，最多 4095 字节，不可含控制字符。',
      ptyEnded: '终端已退出。',
      exitCode: '退出码 {code}',

      agentPromptPlaceholder: '输入交给云端独立 DSH 执行的任务…',
      startBg: '后台启动',
      runNow: '前台执行',
      agentFeeNote: '云端智能体在实例上独立调用模型，可能产生模型费用。',
      jobsTitle: '后台任务',
      noJobs: '该实例还没有后台任务记录。',
      checkJob: '查看',
      stopJob: '终止',
      confirmStop: '确认请求终止',
      stopWarning: '确定向后台任务 {id} 发送终止信号吗？',
      followUpPlaceholder: '在原目录与原会话中继续下达后续指令…',
      resumeJob: '继续任务',
      statusRunning: '运行中',
      statusSubmitted: '启动中',
      statusExited: '已完成',
      statusFailed: '失败',
      statusUnknown: '状态未知',
      statusMissing: '不存在',
      statusUnavailable: '未安装 DSH',
      stopRequested: '已发送终止信号。',

      missingKeyTitle: '尚未配置计算凭据',
      missingKeyHint: '请在 DSH 凭据管理或宿主环境中配置 {key} 后刷新。请勿在聊天中输入密钥。',
      busyHint: '该实例正在执行操作，请稍候…',
      errorGeneric: '操作失败，请刷新核对实例状态后重试。',
      errorCreate: '未收到创建确认。请先刷新运行中的实例列表，避免重复创建。',
      reasonNode: 'Node.js 版本或系统架构不支持',
      reasonNpm: '远端缺少 npm',
      reasonInstall: '组件包安装失败',
      reasonWorkspace: '工作目录权限不足',
      reasonNetwork: '下载组件时网络失败',
      reasonRuntime: '运行环境自检失败',
      reasonUnknown: '未知原因',
    }

    const COPY = { en: EN, zh: ZH }

    function fmt(template, vars) {
      if (!vars) return template
      return Object.entries(vars).reduce((acc, [k, v]) => acc.replaceAll(`{${k}}`, String(v ?? '')), template)
    }

    function formatPrice(info, t) {
      if (!info) return ''
      const parts = []
      if (Number.isFinite(info.rate?.usd) && ['hour', 'minute', 'second'].includes(info.rate.per)) {
        parts.push(`$${info.rate.usd}/${t(info.rate.per)}`)
      }
      if (Number.isFinite(info.costUsd)) parts.push(`${t('spent')} $${info.costUsd}`)
      if (Number.isFinite(info.estimatedCostUsd)) parts.push(`${t('cost')} $${info.estimatedCostUsd}`)
      if (Number.isFinite(info.requiredHoldUsd)) parts.push(`${t('hold')} $${info.requiredHoldUsd}`)
      if (Number.isFinite(info.timeoutMs)) parts.push(`${t('timeout')} ${Math.round(info.timeoutMs / 60000)} ${t('minutes')}`)
      return parts.join(' · ')
    }

    function setupReasonText(reason, t) {
      const map = {
        node: 'reasonNode',
        npm: 'reasonNpm',
        install: 'reasonInstall',
        workspace: 'reasonWorkspace',
        network: 'reasonNetwork',
        runtime: 'reasonRuntime',
      }
      return t(map[reason] || 'reasonUnknown')
    }

    function stateTone(state) {
      if (state === 'ready' || state === 'running' || state === 'exited') return 'success'
      if (state === 'pending' || state === 'submitted') return 'info'
      if (state === 'failed' || state === 'unavailable' || state === 'missing') return 'danger'
      if (state === 'unknown') return 'warning'
      return 'neutral'
    }

    function dotState(state) {
      if (state === 'ready') return 'done'
      if (state === 'pending') return 'ongoing'
      if (state === 'failed') return 'error'
      return 'idle'
    }

    function freshState() {
      return {
        open: false,
        view: 'main',
        tab: 'overview',
        status: null,
        instances: [],
        instancesLoaded: false,
        preset: 'dev',
        autoSetup: true,
        vault: false,
        plan: null,
        confirm: null,
        confirmTarget: '',
        busy: false,
        busyAction: '',
        error: null,
        notice: null,
        cwdInput: '',
        folder: null,
        jumpPath: '',
        previewFile: null,
        editing: false,
        editPath: '',
        editContent: '',
        creatingFolder: false,
        newFolderPath: '',
        cmdInput: '',
        cmdOutput: null,
        ptyLine: '',
        ptyText: '',
        agentInput: '',
        agentOutput: null,
        jobs: [],
        jobsLoaded: false,
        activeJob: null,
        followUp: '',
        copied: false,
        advancedOpen: false,
        daemonLogOpen: false,
        agentLogOpen: false,
      }
    }

    const sessionBadges = new Map()
    const badgeListeners = new Set()
    function emitBadges() {
      for (const fn of badgeListeners) fn()
    }
    function setBadge(sessionId, info) {
      const prev = sessionBadges.get(sessionId)
      const next = info ? { id: info.id, shared: Boolean(info.host), pending: info.components?.daemon?.state === 'pending' || info.components?.agent?.state === 'pending' } : null
      if (prev?.id === next?.id && prev?.shared === next?.shared && prev?.pending === next?.pending) return
      if (next) sessionBadges.set(sessionId, next)
      else sessionBadges.delete(sessionId)
      emitBadges()
    }

    return {
      inject: ['slots', 'locale', 'sessions'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, COPY), 'compute: locale')

        async function callOp(sessionId, payload, signal) {
          const response = await fetch('compute/op', {
            method: 'POST',
            headers: { accept: 'application/json', 'content-type': 'application/json' },
            body: JSON.stringify(sessionId ? { sessionId, ...payload } : payload),
            signal,
          })
          let data
          try { data = await response.json() } catch { throw new Error(`HTTP ${response.status}`) }
          if (!response.ok || !data?.ok) throw new Error(data?.message || `HTTP ${response.status}`)
          return data.value
        }

        function CloudWorkspaceAction({ busy: headerBusy, addWorkspace, t }) {
          const [open, setOpen] = useState(false)
          const [status, setStatus] = useState(null)
          const [instances, setInstances] = useState([])
          const [plan, setPlan] = useState(null)
          const [working, setWorking] = useState('')
          const [confirmDestroyId, setConfirmDestroyId] = useState('')
          const [error, setError] = useState(null)
          const live = useRef(false)
          const reqRef = useRef(null)

          useLayoutEffect(() => {
            live.current = true
            return () => {
              live.current = false
              reqRef.current?.abort()
              reqRef.current = null
            }
          }, [])

          async function runGlobal(action, payload = {}, workLabel = action) {
            if (!live.current || reqRef.current) return null
            const controller = new AbortController()
            reqRef.current = controller
            setWorking(workLabel)
            setError(null)
            try {
              const val = await callOp(null, { action, ...payload }, controller.signal)
              return live.current && reqRef.current === controller ? val : null
            } catch (err) {
              if (live.current && reqRef.current === controller) {
                setError(err?.message || t('errorGeneric'))
              }
              return null
            } finally {
              if (live.current && reqRef.current === controller) {
                reqRef.current = null
                setWorking('')
              }
            }
          }

          async function loadOverview() {
            const st = await runGlobal('status', {}, 'loading')
            if (!st || !live.current) return
            setStatus(st)
            if (!st.configured) return
            const controller = new AbortController()
            reqRef.current = controller
            setWorking('loading')
            try {
              const wantPlan = st.backend === 'router' && st.canShare
              const [listRes, planRes] = await Promise.allSettled([
                callOp(null, { action: 'list' }, controller.signal),
                wantPlan ? callOp(null, { action: 'plan' }, controller.signal) : Promise.resolve(null),
              ])
              if (!live.current || reqRef.current !== controller) return
              if (listRes.status === 'fulfilled' && listRes.value) {
                setInstances((listRes.value.instances || []).filter(item => VALID_ID_RE.test(item.id)))
              } else if (listRes.status === 'rejected') {
                setError(listRes.reason?.message || t('errorGeneric'))
              }
              if (planRes.status === 'fulfilled' && planRes.value) setPlan(planRes.value)
            } finally {
              if (live.current && reqRef.current === controller) {
                reqRef.current = null
                setWorking('')
              }
            }
          }

          function openFlow() {
            setOpen(true)
            setError(null)
            setConfirmDestroyId('')
            setPlan(null)
            return loadOverview()
          }

          function closeFlow() {
            if (working === 'provision') return
            reqRef.current?.abort()
            reqRef.current = null
            setOpen(false)
            setWorking('')
            setConfirmDestroyId('')
            setError(null)
          }

          async function provisionAndMount(existingId) {
            const res = await runGlobal('provision', existingId ? { id: existingId } : {}, 'provision')
            if (!res?.path || !live.current) return
            setWorking('mounting')
            try {
              const added = await addWorkspace(res.path)
              if (added && live.current) {
                setOpen(false)
              }
            } finally {
              if (live.current) setWorking('')
            }
          }

          async function confirmDestroy() {
            const target = confirmDestroyId
            if (!target) return
            const res = await runGlobal('destroy', { id: target }, 'destroy')
            if (res && live.current) {
              setConfirmDestroyId('')
              await loadOverview()
            }
          }

          const isProvisioning = working === 'provision' || working === 'mounting'
          const direct = status?.backend === 'agent37'
          const canCreateNew = Boolean(status?.configured && status?.canShare && (direct || plan?.ok === true))

          return h(Fragment, null,
            h(Tooltip, { label: t('addCloudWorkspace'), side: 'bottom', delayMs: 500, portal: true },
              h(Button, {
                'aria-label': t('addCloudWorkspace'),
                disabled: Boolean(headerBusy),
                onClick: openFlow,
              }, h(IconHubOutlineRegular, { size: 16 }))),
            open && h(Modal, {
              open: true,
              onClose: closeFlow,
              closeLabel: t('close'),
              className: 'dcompute-modal',
              contentClassName: 'dcompute-content',
              title: confirmDestroyId ? t('confirmDestroy') : t('addCloudWorkspace'),
              tone: confirmDestroyId ? 'warning' : undefined,
            },
            h('div', { className: 'dcompute-root' },
              error && h('div', { className: 'dcompute-alert', role: 'alert' }, error),
              confirmDestroyId
                ? h('div', { className: 'dcompute-stack' },
                  h('div', { className: 'dcompute-alert', role: 'alert' }, fmt(t('destroyWarning'), { id: confirmDestroyId })),
                  h('div', { className: 'dcompute-footer-row' },
                    h(Button, { size: 'sm', variant: 'outline', disabled: Boolean(working), onClick: () => setConfirmDestroyId('') }, t('cancel')),
                    h(Button, { size: 'sm', variant: 'primary', className: 'dcompute-danger-btn', disabled: Boolean(working), onClick: confirmDestroy }, t('confirmDestroy'))))
                : !status
                  ? h('div', { className: 'dcompute-loading' }, h(StateDot, { state: 'ongoing', size: 14 }), h('span', null, t('refresh')))
                  : !status.configured
                    ? h('div', { className: 'dcompute-card' },
                      h('div', { className: 'dcompute-card-head' }, h(IconWarningOutlineRegular, { size: 16 }), h('strong', null, t('missingKeyTitle'))),
                      h('div', { className: 'dcompute-hint' }, fmt(t('missingKeyHint'), { key: status.credential })),
                      h('div', { className: 'dcompute-row' }, h(Button, { size: 'sm', variant: 'outline', disabled: Boolean(working), onClick: loadOverview }, t('refresh'))))
                    : h('div', { className: 'dcompute-stack' },
                      h('div', { className: 'dcompute-hint' }, t('addCloudWorkspaceDesc')),
                      !status.canShare
                        ? h('div', { className: 'dcompute-banner-warn' }, h('span', null, t('enableHostsHint')))
                        : h('div', { className: 'dcompute-hero-card' },
                          h('div', { className: 'dcompute-card-head' },
                            h('div', { className: 'dcompute-hero-title' },
                              h(IconPlusOutlineRegular, { size: 15 }),
                              h('strong', null, t('presetDev'))),
                            h(Tag, { tone: 'info' }, plan?.provider || status.createProvider || 'compute')),
                          h('div', { className: 'dcompute-hint' }, t('billingNote')),
                          direct
                            ? h('div', { className: 'dcompute-hint' }, t('directNote'))
                            : plan
                              ? h('div', { className: 'dcompute-meta-line' }, formatPrice(plan, t) || t('noEstimate'))
                              : working === 'loading' && h('div', { className: 'dcompute-row' }, h(StateDot, { state: 'ongoing', size: 10 }), h('span', { className: 'dcompute-hint' }, t('refresh'))),
                          !direct && plan && plan.ok !== true && h('div', { className: 'dcompute-alert', role: 'alert' }, t('planDenied')),
                          isProvisioning
                            ? h('div', { className: 'dcompute-row' },
                              h(StateDot, { state: 'ongoing', size: 12 }),
                              h('span', { className: 'dcompute-hint' }, t('provisioningWorkspace')))
                            : h('div', { className: 'dcompute-row' },
                              h(Button, {
                                size: 'sm',
                                variant: 'primary',
                                disabled: Boolean(working) || !canCreateNew,
                                onClick: () => provisionAndMount(''),
                              }, t('createAndOpenWorkspace')))),
                      instances.length > 0 && h('div', { className: 'dcompute-section' },
                        h('div', { className: 'dcompute-section-head' },
                          h('span', { className: 'dcompute-section-label' }, t('existingTitle')),
                          h(Button, { size: 'sm', variant: 'ghost', icon: h(IconRefreshOutlineRegular, { size: 14 }), disabled: Boolean(working), onClick: loadOverview }, t('refresh'))),
                        h('div', { className: 'dcompute-list' },
                          instances.map(item => h('div', { key: item.id, className: 'dcompute-item-card' },
                            h('div', { className: 'dcompute-item-main' },
                              h('div', { className: 'dcompute-item-title-row' },
                                h(StateDot, { state: item.status === 'running' ? 'done' : 'idle', size: 8 }),
                                h('code', { className: 'dcompute-code-id' }, item.id),
                                item.shared && h(Tag, { tone: 'success' }, t('sharedBadge'))),
                              h('div', { className: 'dcompute-hint' }, [item.provider, formatPrice(item, t)].filter(Boolean).join(' · '))),
                            h('div', { className: 'dcompute-row' },
                              status.canShare && h(Button, {
                                size: 'sm', variant: 'primary', disabled: Boolean(working),
                                onClick: () => provisionAndMount(item.id),
                              }, t('openAsWorkspace')),
                              h(Button, {
                                size: 'sm', variant: 'outline', className: 'dcompute-danger-outline', disabled: Boolean(working),
                                onClick: () => setConfirmDestroyId(item.id),
                              }, t('destroyQuick')))))))))))
        }

        function ComputeLauncher({ sessionId, t, compact, canCreate }) {
          const [state, setState] = useState(freshState)
          const live = useRef(false)
          const activeReq = useRef(null)
          const ptyRef = useRef(null)
          const ptyAtEnd = useRef(true)

          const badge = useSyncExternalStore(
            fn => { badgeListeners.add(fn); return () => badgeListeners.delete(fn) },
            () => sessionBadges.get(sessionId) ?? null,
          )

          useLayoutEffect(() => {
            live.current = true
            return () => {
              live.current = false
              activeReq.current?.abort()
              activeReq.current = null
            }
          }, [])

          useLayoutEffect(() => {
            if (!ptyRef.current) ptyAtEnd.current = true
            else if (ptyAtEnd.current) ptyRef.current.scrollTop = ptyRef.current.scrollHeight
          }, [state.ptyText])

          const patch = updates => setState(prev => (typeof updates === 'function' ? { ...prev, ...updates(prev) } : { ...prev, ...updates }))

          const binding = state.status?.binding ?? null
          const components = binding?.components ?? { daemon: { state: 'idle' }, agent: { state: 'idle' } }
          const anyPending = components.daemon.state === 'pending' || components.agent.state === 'pending'
          const terminalOpen = Boolean(binding?.terminal)

          async function exec(action, payload = {}, opts = {}) {
            if (!live.current) return null
            if (!opts.silent && activeReq.current) return null
            const controller = new AbortController()
            if (!opts.silent) activeReq.current = controller
            const isActive = () => live.current && (opts.silent || activeReq.current === controller)

            if (!opts.silent) {
              patch({ busy: true, busyAction: action, error: null, notice: null })
            }
            try {
              const value = await callOp(sessionId, { action, ...payload }, controller.signal)
              if (!isActive()) return null
              return value
            } catch (error) {
              if (!isActive()) return null
              if (!opts.silent) {
                patch({
                  error: action === 'create' ? t('errorCreate') : (error?.message || t('errorGeneric')),
                })
              }
              return null
            } finally {
              if (isActive() && !opts.silent) {
                activeReq.current = null
                patch({ busy: false, busyAction: '' })
              }
            }
          }

          async function syncStatus(alsoList = false) {
            const st = await exec('status')
            if (!st || !live.current) return null
            setBadge(sessionId, st.binding)
            patch(prev => ({
              status: st,
              cwdInput: st.binding?.cwd ?? (prev.status?.binding?.id === st.binding?.id ? prev.cwdInput : ''),
              view: st.binding && prev.view === 'switch' ? 'switch' : 'main',
            }))
            if ((alsoList || !st.binding) && st.configured && !st.busy) {
              const listed = await exec('list')
              if (listed && live.current) {
                patch({ instances: (listed.instances || []).filter(item => VALID_ID_RE.test(item.id)), instancesLoaded: true })
              }
            } else if (st.binding && !st.busy
              && (st.binding.components?.daemon?.state === 'pending' || st.binding.components?.agent?.state === 'pending')) {
              const info = await exec('inspect', {}, { silent: true })
              if (info && live.current) {
                patch(prev => {
                  if (!prev.status?.binding) return {}
                  const nextBinding = {
                    ...prev.status.binding,
                    cwd: info.cwd ?? prev.status.binding.cwd,
                    components: info.components ?? prev.status.binding.components,
                    info,
                  }
                  setBadge(sessionId, nextBinding)
                  return {
                    status: { ...prev.status, binding: nextBinding },
                    cwdInput: nextBinding.cwd || prev.cwdInput,
                  }
                })
              }
            }
            return st
          }

          function openModal() {
            patch({ open: true, error: null, notice: null, confirm: null, view: 'main' })
            return syncStatus(false)
          }

          function closeModal() {
            activeReq.current?.abort()
            activeReq.current = null
            patch({ open: false, busy: false, busyAction: '', confirm: null, error: null, notice: null })
          }

          useEffect(() => {
            if (!state.open || !binding) return undefined
            const shouldPollSetup = anyPending
            const shouldPollTerminal = state.tab === 'terminal' && terminalOpen
            const shouldPollJobs = state.tab === 'agent' && (state.jobs.some(j => j.status === 'running') || state.activeJob?.status === 'running')
            if (!shouldPollSetup && !shouldPollTerminal && !shouldPollJobs) return undefined

            const intervalMs = shouldPollTerminal ? 1500 : 3500
            const timer = setInterval(async () => {
              if (typeof document !== 'undefined' && document.hidden) return
              if (activeReq.current) return
              if (shouldPollSetup) {
                const info = await exec('inspect', {}, { silent: true })
                if (info && live.current) {
                  patch(prev => {
                    if (!prev.status?.binding) return {}
                    const nextBinding = { ...prev.status.binding, cwd: info.cwd ?? prev.status.binding.cwd, components: info.components ?? prev.status.binding.components, info }
                    setBadge(sessionId, nextBinding)
                    return {
                      status: { ...prev.status, binding: nextBinding },
                      cwdInput: nextBinding.cwd || prev.cwdInput,
                    }
                  })
                }
              } else if (shouldPollTerminal) {
                const res = await exec('terminal', { id: binding.id, operation: 'read' }, { silent: true })
                if (res && live.current) {
                  patch(prev => ({
                    ptyText: res.text,
                    status: prev.status?.binding ? { ...prev.status, binding: { ...prev.status.binding, terminal: !res.ended } } : prev.status,
                    ...(res.ended ? { notice: t('ptyEnded') } : {}),
                  }))
                }
              } else if (shouldPollJobs) {
                if (state.activeJob?.status === 'running') {
                  const detail = await exec('job', { jobId: state.activeJob.jobId }, { silent: true })
                  if (detail && live.current) {
                    patch(prev => ({
                      activeJob: detail,
                      jobs: prev.jobs.map(item => (item.jobId === detail.jobId ? { ...item, ...detail } : item)),
                    }))
                  }
                } else {
                  const res = await exec('jobs', {}, { silent: true })
                  if (res && live.current) patch({ jobs: res.jobs || [], jobsLoaded: true })
                }
              }
            }, intervalMs)
            return () => clearInterval(timer)
          }, [state.open, binding?.id, anyPending, state.tab, terminalOpen, state.activeJob?.jobId, state.activeJob?.status, state.jobs.length])

          async function handleTabChange(nextTab) {
            patch({ tab: nextTab, error: null, notice: null })
            if (!binding) return
            if (nextTab === 'files' && !state.folder) {
              const res = await exec('ls', { path: binding.cwd || '/' })
              if (res) patch({ folder: res, jumpPath: res.path })
            } else if (nextTab === 'terminal' && terminalOpen && !state.ptyText) {
              const res = await exec('terminal', { id: binding.id, operation: 'read' })
              if (res) patch({ ptyText: res.text })
            } else if (nextTab === 'agent' && !state.jobsLoaded) {
              const res = await exec('jobs')
              if (res) patch({ jobs: res.jobs || [], jobsLoaded: true })
            }
          }

          async function handleStartCreate(preset) {
            const autoSetup = preset !== 'files'
            patch({ preset, autoSetup, vault: false, plan: null, confirm: null, error: null })
            if (state.status?.backend === 'router') {
              const plan = await exec('plan')
              if (plan) patch({ plan, confirm: 'create' })
            } else {
              patch({ confirm: 'create' })
            }
          }

          const clearInstanceState = () => ({
            cwdInput: '', folder: null, previewFile: null, jobs: [], jobsLoaded: false, activeJob: null, ptyText: '',
          })

          async function handleConfirmCreate() {
            const mode = state.preset === 'files' ? 'files' : state.preset === 'agent' ? 'agent' : 'shell'
            const setup = mode !== 'files' && (state.autoSetup || state.vault)
            const res = await exec('create', { mode, setup, vault: mode === 'agent' && state.vault })
            if (!res) return
            patch({ confirm: null, view: 'main', tab: mode === 'files' ? 'files' : mode === 'agent' ? 'agent' : 'overview', ...clearInstanceState() })
            await syncStatus(false)
          }

          async function handleAttach(id, mode = 'shell') {
            const res = await exec('attach', { id, mode })
            if (!res) return
            patch({ view: 'main', tab: 'overview', confirm: null, ...clearInstanceState() })
            await syncStatus(false)
          }

          async function handleOpenWorkspace() {
            if (!binding) return
            if (components.daemon.state === 'idle' || components.daemon.state === 'failed') {
              const s = await exec('setup', { id: binding.id, target: 'shell' })
              if (s) {
                await syncStatus(false)
                patch({ notice: t('envPending') })
              }
              return
            }
            if (components.daemon.state === 'pending') {
              await exec('inspect')
              await syncStatus(false)
              return
            }
            const res = await exec('workspace', { id: binding.id })
            if (!res) return
            const ui = ctx.get?.('uiWorkspace')
            await syncStatus(false)
            if (res.sessionId && ui?.openSession) {
              patch({ notice: t('workspaceOpened') })
              await ui.openSession(res.sessionId)
              if (live.current) closeModal()
            } else {
              patch({ notice: t('workspaceCreatedSidebar') })
            }
          }

          async function handleCopy(text) {
            if (!text) return
            try {
              await writeClipboard(text)
              patch({ copied: true })
              setTimeout(() => { if (live.current) patch({ copied: false }) }, 1500)
            } catch {}
          }

          function renderConfirmDialog() {
            const kind = state.confirm
            const creating = kind === 'create'
            const direct = state.status?.backend === 'agent37'
            const mode = state.preset === 'files' ? 'files' : state.preset === 'agent' ? 'agent' : 'shell'
            const vaultAllowed = !direct && mode === 'agent'

            const confirmBtnLabel = {
              create: t('confirmCreate'),
              destroy: t('confirmDestroy'),
              stop: t('confirmStop'),
            }[kind]

            const confirmDisabled = creating && !direct && state.plan?.ok !== true
            const isDanger = kind === 'destroy' || kind === 'stop'

            async function onConfirm() {
              if (kind === 'create') return handleConfirmCreate()
              if (kind === 'destroy') {
                const res = await exec('destroy', { id: state.confirmTarget })
                if (res) {
                  patch({ confirm: null, view: 'main', ...clearInstanceState() })
                  await syncStatus(true)
                }
              } else if (kind === 'stop') {
                const res = await exec('stop', { jobId: state.confirmTarget })
                if (res) {
                  patch(prev => ({
                    confirm: null,
                    notice: t('stopRequested'),
                    activeJob: prev.activeJob?.jobId === res.jobId ? { ...prev.activeJob, ...res } : prev.activeJob,
                  }))
                }
              }
            }

            return h('div', { className: 'dcompute-stack' },
              creating && h('div', { className: 'dcompute-card' },
                h('div', { className: 'dcompute-card-head' },
                  h('strong', null, t(state.preset === 'dev' ? 'presetDev' : state.preset === 'agent' ? 'presetAgent' : 'presetFiles')),
                  h(Tag, { tone: 'info' }, state.plan?.provider || state.status?.createProvider || 'compute')),
                h('div', { className: 'dcompute-hint' }, t('billingNote')),
                direct
                  ? h('div', { className: 'dcompute-hint' }, t('directNote'))
                  : state.plan && h('div', { className: 'dcompute-meta-line' },
                    formatPrice(state.plan, t) || t('noEstimate')),
                !direct && state.plan && state.plan.ok !== true && h('div', { className: 'dcompute-alert', role: 'alert' }, t('planDenied')),
                mode !== 'files' && h('div', { className: 'dcompute-divider' }),
                mode !== 'files' && h('div', { className: 'dcompute-switch-row' },
                  h('span', null, t('autoSetupLabel')),
                  h(Switch, {
                    label: t('autoSetupLabel'),
                    checked: state.autoSetup || state.vault,
                    disabled: state.busy || state.vault,
                    onChange: checked => patch({ autoSetup: checked }),
                  })),
                vaultAllowed && h('div', { className: 'dcompute-switch-row' },
                  h('span', null, t('vaultLabel')),
                  h(Switch, {
                    label: t('vaultLabel'),
                    checked: state.vault,
                    disabled: state.busy,
                    onChange: checked => patch({ vault: checked, autoSetup: checked || state.autoSetup }),
                  })),
                vaultAllowed && h('div', { className: 'dcompute-hint' }, t('vaultHint'))),

              kind === 'destroy' && h('div', { className: 'dcompute-alert', role: 'alert' },
                fmt(t('destroyWarning'), { id: state.confirmTarget })),

              kind === 'stop' && h('div', { className: 'dcompute-card' },
                fmt(t('stopWarning'), { id: state.confirmTarget })),

              h('div', { className: 'dcompute-footer-row' },
                h(Button, { size: 'sm', variant: 'outline', disabled: state.busy, onClick: () => patch({ confirm: null }) }, t('cancel')),
                h(Button, {
                  size: 'sm',
                  variant: 'primary',
                  className: isDanger ? 'dcompute-danger-btn' : undefined,
                  disabled: state.busy || confirmDisabled,
                  onClick: onConfirm,
                }, confirmBtnLabel)))
          }

          function renderUnboundOrSwitch() {
            const isSwitch = state.view === 'switch' && Boolean(binding)
            const presets = [
              { id: 'dev', icon: IconHubOutlineRegular, title: t('presetDev'), desc: t('presetDevDesc'), tag: state.status?.canShare ? t('recommendedBadge') : null },
              { id: 'files', icon: IconFolderOpenOutlineRegular, title: t('presetFiles'), desc: t('presetFilesDesc') },
              { id: 'agent', icon: IconAgentsOutlineRegular, title: t('presetAgent'), desc: t('presetAgentDesc') },
            ]

            return h('div', { className: 'dcompute-stack' },
              isSwitch && h('div', { className: 'dcompute-row-between' },
                h(Button, { size: 'sm', variant: 'ghost', icon: h(IconChevronLeftOutlineRegular, { size: 14 }), onClick: () => patch({ view: 'main' }) }, t('back')),
                h(Button, { size: 'sm', variant: 'ghost', icon: h(IconRefreshOutlineRegular, { size: 14 }), disabled: state.busy, onClick: () => syncStatus(true) }, t('refresh'))),

              !isSwitch && state.status?.reconnectHint && h('div', { className: 'dcompute-banner-warn' },
                h('span', null, fmt(t('reconnectTitle'), { id: state.status.reconnectHint.id })),
                h(Button, {
                  size: 'sm',
                  variant: 'primary',
                  disabled: state.busy,
                  onClick: async () => {
                    const r = await exec('reconnect', { id: state.status.reconnectHint.id })
                    if (r) await syncStatus(false)
                  },
                }, t('reconnectBtn'))),

              !isSwitch && h('div', { className: 'dcompute-intro' },
                h('div', { className: 'dcompute-intro-title' }, t('unboundTitle')),
                h('div', { className: 'dcompute-hint' }, t('unboundHint'))),

              h('div', { className: 'dcompute-section' },
                h('div', { className: 'dcompute-section-head' },
                  h('span', { className: 'dcompute-section-label dcompute-item-title-row' },
                    t('existingTitle'),
                    state.busyAction === 'list' && h(StateDot, { state: 'ongoing', size: 10 })),
                  !isSwitch && h(Button, {
                    size: 'sm', variant: 'ghost', icon: h(IconRefreshOutlineRegular, { size: 14 }),
                    disabled: state.busy, onClick: () => syncStatus(true),
                  }, t('refresh'))),
                state.instances.length > 0
                  ? h('div', { className: 'dcompute-list' },
                    state.instances.map(item => {
                      const isCurrent = binding?.id === item.id
                      return h('div', { key: item.id, className: `dcompute-item-card${isCurrent ? ' is-active' : ''}` },
                        h('div', { className: 'dcompute-item-main' },
                          h('div', { className: 'dcompute-item-title-row' },
                            h(StateDot, { state: item.status === 'running' ? 'done' : 'idle', size: 8 }),
                            h('code', { className: 'dcompute-code-id' }, item.id),
                            item.shared && h(Tag, { tone: 'success' }, t('sharedBadge')),
                            item.linkedSessions > 0 && h(Tag, { tone: 'neutral' }, fmt(t('linkedCount'), { n: item.linkedSessions }))),
                          h('div', { className: 'dcompute-hint' }, [item.provider, formatPrice(item, t)].filter(Boolean).join(' · '))),
                        h(Button, {
                          size: 'sm',
                          variant: isCurrent ? 'outline' : 'primary',
                          disabled: state.busy || isCurrent,
                          onClick: () => handleAttach(item.id, 'shell'),
                        }, isCurrent ? t('envReady') : t('useInstance')))
                    }))
                  : !state.busy && h('div', { className: 'dcompute-empty' }, t('noInstances'))),

              h('div', { className: 'dcompute-section' },
                h('span', { className: 'dcompute-section-label' }, t('newInstance')),
                h('div', { className: 'dcompute-presets' },
                  presets.map(p => h('button', {
                    key: p.id,
                    type: 'button',
                    className: 'dcompute-preset-card',
                    disabled: state.busy,
                    onClick: () => handleStartCreate(p.id),
                  },
                  h('span', { className: 'dcompute-preset-icon' }, h(p.icon, { size: 16 })),
                  h('span', { className: 'dcompute-preset-body' },
                    h('span', { className: 'dcompute-preset-head' },
                      h('strong', null, p.title),
                      p.tag && h(Tag, { tone: 'info' }, p.tag)),
                    h('span', { className: 'dcompute-hint' }, p.desc)),
                  h(IconPlusOutlineRegular, { size: 14, className: 'dcompute-preset-arrow' }))))))
          }

          function renderOverviewTab() {
            const daemon = components.daemon
            const agent = components.agent
            const modelInfo = state.status?.localModel
            const alreadyShared = Boolean(binding.host)
            const inThisHost = Boolean(binding.host && state.status?.currentHost?.id === binding.host)

            const envLabel = st => t({ idle: 'envIdle', pending: 'envPending', ready: 'envReady', failed: 'envFailed' }[st] || 'envIdle')

            return h('div', { className: 'dcompute-stack' },
              inThisHost && h('div', { className: 'dcompute-banner-info' },
                h(IconCheckOutlineRegular, { size: 14 }),
                h('span', null, t('inRemoteSession'))),

              canCreate && h('div', { className: 'dcompute-hero-card' },
                h('div', { className: 'dcompute-card-head' },
                  h('div', { className: 'dcompute-hero-title' },
                    h(IconHubOutlineRegular, { size: 16 }),
                    h('strong', null, t('primaryWorkspaceTitle'))),
                  alreadyShared && h(Tag, { tone: 'success' }, t('sharedBadge'))),
                h('div', { className: 'dcompute-hint' }, t('primaryWorkspaceDesc')),
                h('div', { className: 'dcompute-steps' },
                  h('span', { className: 'dcompute-step' }, h(StateDot, { state: 'done', size: 10, appearance: 'step' }), t('stepInstance')),
                  h('span', { className: 'dcompute-step' }, h(StateDot, { state: dotState(daemon.state), size: 10, appearance: 'step' }), t('stepRuntime')),
                  h('span', { className: 'dcompute-step' }, h(StateDot, { state: alreadyShared ? 'done' : 'idle', size: 10, appearance: 'step' }), t('stepWorkspace'))),
                h('div', { className: 'dcompute-meta-line' },
                  modelInfo ? fmt(t('localModelTag'), { model: modelInfo.model }) : t('defaultModelNote')),
                !state.status?.canShare
                  ? h('div', { className: 'dcompute-hint' }, t('enableHostsHint'))
                  : h('div', { className: 'dcompute-row' },
                    h(Button, {
                      size: 'sm',
                      variant: 'primary',
                      disabled: state.busy || daemon.state === 'pending',
                      onClick: handleOpenWorkspace,
                    }, daemon.state === 'pending'
                      ? t('envPending')
                      : daemon.state === 'idle' || daemon.state === 'failed'
                        ? t('prepareDaemon')
                        : state.busyAction === 'workspace'
                          ? t('openingWorkspace')
                          : t('openWorkspaceBtn')),
                    alreadyShared
                      ? h(Button, {
                        size: 'sm',
                        variant: 'outline',
                        disabled: state.busy,
                        onClick: async () => {
                          const r = await exec('unshare', { id: binding.id })
                          if (r) await syncStatus(false)
                        },
                      }, t('stopSharing'))
                      : daemon.state === 'ready' && h(Button, {
                        size: 'sm',
                        variant: 'outline',
                        disabled: state.busy,
                        onClick: async () => {
                          const r = await exec('share', { id: binding.id })
                          if (r) await syncStatus(false)
                        },
                      }, t('sharingHost')))),

              h('div', { className: 'dcompute-card' },
                h('span', { className: 'dcompute-section-label' }, t('envTitle')),
                h('div', { className: 'dcompute-env-row' },
                  h('div', { className: 'dcompute-env-info' },
                    h(StateDot, { state: dotState(daemon.state), size: 9 }),
                    h('span', null, t('envDaemon')),
                    h(Tag, { tone: stateTone(daemon.state) }, envLabel(daemon.state)),
                    daemon.state === 'failed' && h('span', { className: 'dcompute-err-inline' }, setupReasonText(daemon.reason, t))),
                  daemon.state !== 'ready' && daemon.state !== 'pending' && h(Button, {
                    size: 'sm', variant: 'outline', disabled: state.busy,
                    onClick: async () => {
                      const r = await exec('setup', { id: binding.id, target: 'shell' })
                      if (r) await syncStatus(false)
                    },
                  }, t(daemon.state === 'failed' ? 'retrySetup' : 'prepareDaemon'))),
                daemon.logTail && h(DisclosureRow, {
                  icon: h(IconListPenOutlineRegular, { size: 14 }),
                  title: t('viewLog'),
                  open: state.daemonLogOpen,
                  expandable: true,
                  expandOnRowClick: true,
                  onToggle: () => patch(prev => ({ daemonLogOpen: !prev.daemonLogOpen })),
                }, h('pre', { className: 'dcompute-log' }, daemon.logTail)),

                h('div', { className: 'dcompute-env-row' },
                  h('div', { className: 'dcompute-env-info' },
                    h(StateDot, { state: dotState(agent.state), size: 9 }),
                    h('span', null, t('envAgent')),
                    h(Tag, { tone: stateTone(agent.state) }, envLabel(agent.state)),
                    agent.state === 'ready' && h(Tag, { tone: agent.modelConfigured ? 'success' : 'warning' },
                      t(agent.modelConfigured ? 'modelKeyOk' : 'modelKeyMissing')),
                    agent.state === 'failed' && h('span', { className: 'dcompute-err-inline' }, setupReasonText(agent.reason, t))),
                  agent.state !== 'ready' && agent.state !== 'pending' && h(Button, {
                    size: 'sm', variant: 'outline', disabled: state.busy,
                    onClick: async () => {
                      const r = await exec('setup', { id: binding.id, target: 'agent' })
                      if (r) await syncStatus(false)
                    },
                  }, t(agent.state === 'failed' ? 'retrySetup' : 'prepareAgent'))),
                agent.logTail && h(DisclosureRow, {
                  icon: h(IconListPenOutlineRegular, { size: 14 }),
                  title: t('viewLog'),
                  open: state.agentLogOpen,
                  expandable: true,
                  expandOnRowClick: true,
                  onToggle: () => patch(prev => ({ agentLogOpen: !prev.agentLogOpen })),
                }, h('pre', { className: 'dcompute-log' }, agent.logTail))),

              h(DisclosureRow, {
                icon: h(IconSettingsOutlineRegular, { size: 14 }),
                title: t('advancedTitle'),
                open: state.advancedOpen,
                expandable: true,
                expandOnRowClick: true,
                onToggle: () => patch(prev => ({ advancedOpen: !prev.advancedOpen })),
              },
                h('div', { className: 'dcompute-stack dcompute-adv-body' },
                  h('div', { className: 'dcompute-field-group' },
                    h('span', { className: 'dcompute-field-label' }, t('workingDir')),
                    h('div', { className: 'dcompute-row' },
                      h(Input, {
                        className: 'dcompute-input',
                        value: state.cwdInput,
                        placeholder: t('dirPlaceholder'),
                        'aria-label': t('workingDir'),
                        disabled: state.busy,
                        onChange: e => patch({ cwdInput: e.target.value }),
                      }),
                      h(Button, {
                        size: 'sm', variant: 'outline',
                        disabled: state.busy || !state.cwdInput.trim().startsWith('/') || state.cwdInput.trim() === binding.cwd,
                        onClick: async () => {
                          const r = await exec('cd', { path: state.cwdInput.trim() })
                          if (r) {
                            patch({ folder: null })
                            await syncStatus(false)
                          }
                        },
                      }, t('setDir')))),

                  h('div', { className: 'dcompute-field-group' },
                    h('span', { className: 'dcompute-field-label' }, t('toolAccessLabel')),
                    h('div', { className: 'dcompute-row' },
                      MODES.map(m => h(Button, {
                        key: m,
                        size: 'sm',
                        variant: binding.mode === m ? 'primary' : 'outline',
                        'aria-pressed': binding.mode === m,
                        disabled: state.busy,
                        onClick: async () => {
                          const r = await exec('mode', { mode: m })
                          if (r) await syncStatus(false)
                        },
                      }, t({ files: 'modeFiles', shell: 'modeShell', agent: 'modeAgent' }[m])))),
                    h('div', { className: 'dcompute-hint' }, t('toolAccessHint'))),

                  h('div', { className: 'dcompute-divider' }),
                  h('div', { className: 'dcompute-hint' }, t('detachNote')),
                  h('div', { className: 'dcompute-row-between' },
                    h('div', { className: 'dcompute-row' },
                      h(Button, {
                        size: 'sm', variant: 'outline', disabled: state.busy,
                        onClick: () => { patch({ view: 'switch' }); void syncStatus(true) },
                      }, t('switchInstance')),
                      h(Button, {
                        size: 'sm', variant: 'outline', disabled: state.busy,
                        onClick: async () => {
                          const r = await exec('detach')
                          if (r) {
                            setBadge(sessionId, null)
                            patch(clearInstanceState())
                            await syncStatus(true)
                          }
                        },
                      }, t('detach'))),
                    h(Button, {
                      size: 'sm',
                      variant: 'outline',
                      className: 'dcompute-danger-outline',
                      icon: h(IconTrashOutlineRegular, { size: 14 }),
                      disabled: state.busy,
                      onClick: () => patch({ confirm: 'destroy', confirmTarget: binding.id }),
                    }, t('destroy'))))))
          }

          function renderFilesTab() {
            const folder = state.folder
            const base = folder?.path || binding.cwd || '/'
            const trimmedBase = base.replace(/\/+$/, '')
            const parent = trimmedBase.slice(0, trimmedBase.lastIndexOf('/')) || '/'

            async function browse(targetPath) {
              const res = await exec('ls', { path: targetPath })
              if (res) patch({ folder: res, jumpPath: res.path, creatingFolder: false })
            }

            async function openFile(targetPath) {
              const res = await exec('read', { path: targetPath })
              if (res) {
                patch({
                  previewFile: res,
                  editing: false,
                  editPath: res.redacted ? '' : res.path,
                  editContent: res.redacted ? '' : res.text,
                })
              }
            }

            const editTarget = state.editPath.trim()
            const blockedRedacted = Boolean(state.previewFile?.redacted && state.previewFile.path === editTarget)

            async function saveEdit() {
              if (!editTarget || blockedRedacted) return
              const res = await exec('write', { path: editTarget, content: state.editContent })
              if (res) {
                patch({ editing: false, previewFile: { path: res.path, text: state.editContent } })
                await browse(base)
                if (live.current) patch({ notice: t('savedFile') })
              }
            }

            async function createFolder() {
              const target = state.newFolderPath.trim()
              if (!target) return
              const full = target.startsWith('/') ? target : `${trimmedBase}/${target}`
              const res = await exec('mkdir', { path: full })
              if (res) {
                patch({ creatingFolder: false, newFolderPath: '' })
                await browse(base)
              }
            }

            return h('div', { className: 'dcompute-stack' },
              h('div', { className: 'dcompute-row' },
                h(Input, {
                  className: 'dcompute-input',
                  value: state.jumpPath,
                  placeholder: t('pathJumpPlaceholder'),
                  'aria-label': t('pathJumpPlaceholder'),
                  disabled: state.busy,
                  onKeyDown: e => {
                    if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return
                    e.preventDefault()
                    if (state.jumpPath.trim()) void browse(state.jumpPath.trim())
                  },
                  onChange: e => patch({ jumpPath: e.target.value }),
                }),
                h(Button, { size: 'sm', variant: 'outline', disabled: state.busy || !state.jumpPath.trim(), onClick: () => browse(state.jumpPath.trim()) }, t('goBtn')),
                trimmedBase && h(Button, { size: 'sm', variant: 'ghost', disabled: state.busy, onClick: () => browse(parent) }, t('parentDir')),
                h(Button, { size: 'sm', variant: 'ghost', icon: h(IconRefreshOutlineRegular, { size: 14 }), 'aria-label': t('refresh'), disabled: state.busy, onClick: () => browse(base) })),

              h('div', { className: 'dcompute-row' },
                h(Button, {
                  size: 'sm', variant: 'outline', icon: h(IconPlusOutlineRegular, { size: 14 }), disabled: state.busy,
                  onClick: () => patch({ editing: true, editPath: `${trimmedBase}/new.txt`, editContent: '', previewFile: null }),
                }, t('newFileBtn')),
                h(Button, {
                  size: 'sm', variant: 'outline', icon: h(IconFolderOpenOutlineRegular, { size: 14 }), disabled: state.busy,
                  onClick: () => patch({ creatingFolder: !state.creatingFolder, newFolderPath: '' }),
                }, t('newFolderBtn')),
                base !== binding.cwd && h(Button, {
                  size: 'sm', variant: 'ghost', disabled: state.busy,
                  onClick: async () => {
                    const r = await exec('cd', { path: base })
                    if (r) {
                      await syncStatus(false)
                      patch({ notice: t('cwdUpdated') })
                    }
                  },
                }, t('setAsCwd'))),

              state.creatingFolder && h('div', { className: 'dcompute-row' },
                h(Input, {
                  className: 'dcompute-input',
                  value: state.newFolderPath,
                  placeholder: t('folderNamePlaceholder'),
                  'aria-label': t('folderNamePlaceholder'),
                  disabled: state.busy,
                  onKeyDown: e => {
                    if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return
                    e.preventDefault()
                    void createFolder()
                  },
                  onChange: e => patch({ newFolderPath: e.target.value }),
                }),
                h(Button, { size: 'sm', variant: 'primary', disabled: state.busy || !state.newFolderPath.trim(), onClick: createFolder }, t('newFolderBtn'))),

              folder && h('div', { className: 'dcompute-file-list' },
                folder.truncated && h('div', { className: 'dcompute-hint' }, t('filesTruncated')),
                folder.entries.length === 0 && h('div', { className: 'dcompute-empty' }, t('filesEmpty')),
                folder.entries.map(({ name, type, size }) => {
                  const isDir = type === 'directory'
                  const target = `${trimmedBase}/${name}`
                  const valid = name && !/[\0\r\n/]/.test(name) && name !== '.' && name !== '..'
                  const isSelected = state.previewFile?.path === target
                  return h('button', {
                    key: name,
                    type: 'button',
                    className: `dcompute-file-row${isSelected ? ' is-selected' : ''}`,
                    disabled: state.busy || !valid || (!isDir && type !== 'file'),
                    onClick: () => (isDir ? browse(target) : openFile(target)),
                  },
                  h('span', { className: 'dcompute-file-name' }, isDir ? `${name}/` : name),
                  !isDir && Number.isFinite(size) && h('span', { className: 'dcompute-file-meta' }, `${size} ${t('bytesUnit')}`))
                })),

              state.editing
                ? h('div', { className: 'dcompute-card' },
                  h('div', { className: 'dcompute-card-head' },
                    h('strong', null, t('editing')),
                    h('div', { className: 'dcompute-row' },
                      h(Button, { size: 'sm', variant: 'outline', disabled: state.busy, onClick: () => patch({ editing: false }) }, t('cancelEdit')),
                      h(Button, {
                        size: 'sm',
                        variant: 'primary',
                        disabled: state.busy || !editTarget || blockedRedacted,
                        onClick: saveEdit,
                      }, t('saveFile')))),
                  h(Input, {
                    className: 'dcompute-input',
                    value: state.editPath,
                    placeholder: t('fileNamePlaceholder'),
                    'aria-label': t('fileNamePlaceholder'),
                    disabled: state.busy,
                    onChange: e => patch({ editPath: e.target.value }),
                  }),
                  h('textarea', {
                    className: 'dcompute-textarea',
                    rows: 8,
                    value: state.editContent,
                    placeholder: t('fileContentPlaceholder'),
                    disabled: state.busy,
                    onChange: e => patch({ editContent: e.target.value }),
                  }))
                : state.previewFile && h('div', { className: 'dcompute-card' },
                  h('div', { className: 'dcompute-card-head' },
                    h('div', { className: 'dcompute-item-title-row' },
                      h('code', { className: 'dcompute-code-id' }, state.previewFile.path),
                      state.previewFile.redacted && h(Tag, { tone: 'warning' }, t('fileRedactedTag'))),
                    h('div', { className: 'dcompute-row' },
                      !state.previewFile.binary && h(Button, {
                        size: 'sm', variant: 'ghost', icon: h(IconCopyOutlineRegular, { size: 13 }),
                        onClick: () => handleCopy(state.previewFile.text),
                      }, t(state.copied ? 'copied' : 'copy')),
                      !state.previewFile.binary && !state.previewFile.truncated && h(Button, {
                        size: 'sm', variant: 'outline', icon: h(IconEditOutlineRegular, { size: 13 }),
                        disabled: state.busy || Boolean(state.previewFile.redacted),
                        onClick: () => {
                          if (state.previewFile.redacted) return
                          patch({ editing: true, editPath: state.previewFile.path, editContent: state.previewFile.text })
                        },
                      }, t('editFile')))),
                  state.previewFile.redacted && h('div', { className: 'dcompute-banner-warn', role: 'status' }, h('span', null, t('fileRedactedHint'))),
                  state.previewFile.binary && h('div', { className: 'dcompute-hint' }, t('fileBinaryHint')),
                  state.previewFile.truncated && h('div', { className: 'dcompute-hint' }, t('fileTruncatedHint')),
                  !state.previewFile.binary && h('pre', { className: 'dcompute-code-view' }, state.previewFile.text || ' ')))
          }

          function renderTerminalTab() {
            const bytes = new TextEncoder().encode(state.ptyLine)
            const invalidLine = bytes.length > 4095 || bytes.some(b => b < 32 || b === 127)

            async function runQuickCmd() {
              const command = state.cmdInput.trim()
              if (!command) return
              const res = await exec('exec', { command })
              if (res) patch({ cmdOutput: res })
            }

            async function sendPty(op) {
              const payload = op === 'send'
                ? { id: binding.id, operation: 'send', line: state.ptyLine }
                : { id: binding.id, operation: op }
              const res = await exec('terminal', payload)
              if (!res) return
              patch(prev => ({
                ptyText: res.text,
                ptyLine: op === 'send' || res.ended ? '' : prev.ptyLine,
                status: prev.status?.binding ? { ...prev.status, binding: { ...prev.status.binding, terminal: !res.ended } } : prev.status,
                ...(res.ended && op !== 'close' ? { notice: t('ptyEnded') } : {}),
              }))
            }

            return h('div', { className: 'dcompute-stack' },
              h('div', { className: 'dcompute-card' },
                h('div', { className: 'dcompute-card-head' },
                  h('strong', null, t('ptyTitle')),
                  h('div', { className: 'dcompute-row' },
                    terminalOpen
                      ? h(Button, { size: 'sm', variant: 'outline', disabled: state.busy, onClick: () => sendPty('close') }, t('closePty'))
                      : h(Button, { size: 'sm', variant: 'primary', icon: h(IconPlayOutlineRegular, { size: 13 }), disabled: state.busy, onClick: () => sendPty('open') }, t('openPty')))),
                h('div', { className: 'dcompute-hint' }, t('ptyHint')),
                terminalOpen && h('pre', {
                  ref: ptyRef,
                  role: 'log',
                  className: 'dcompute-terminal-screen',
                  onScroll: ({ currentTarget: el }) => {
                    ptyAtEnd.current = el.scrollHeight - el.scrollTop - el.clientHeight < 4
                  },
                }, state.ptyText || '$ '),
                terminalOpen && h('div', { className: 'dcompute-row' },
                  h(Input, {
                    className: 'dcompute-input',
                    value: state.ptyLine,
                    placeholder: t('ptyInputPlaceholder'),
                    'aria-label': t('ptyInputPlaceholder'),
                    readOnly: state.busy,
                    onKeyDown: e => {
                      if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return
                      e.preventDefault()
                      if (!state.busy && !invalidLine && !e.repeat) void sendPty('send')
                    },
                    onChange: e => patch({ ptyLine: e.target.value }),
                  }),
                  h(Button, { size: 'sm', variant: 'primary', disabled: state.busy || invalidLine, onClick: () => sendPty('send') }, t('sendLine')),
                  h(Button, { size: 'sm', variant: 'outline', disabled: state.busy, onClick: () => sendPty('interrupt') }, t('interrupt')),
                  h(Button, { size: 'sm', variant: 'ghost', icon: h(IconRefreshOutlineRegular, { size: 14 }), 'aria-label': t('refresh'), disabled: state.busy, onClick: () => sendPty('read') })),
                terminalOpen && invalidLine && h('div', { className: 'dcompute-alert', role: 'alert' }, t('ptyInvalidLine'))),

              h('div', { className: 'dcompute-card' },
                h('div', { className: 'dcompute-row' },
                  h(Input, {
                    className: 'dcompute-input',
                    value: state.cmdInput,
                    placeholder: t('quickCmdPlaceholder'),
                    'aria-label': t('quickCmdPlaceholder'),
                    disabled: state.busy,
                    onKeyDown: e => {
                      if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return
                      e.preventDefault()
                      if (!state.busy && state.cmdInput.trim()) void runQuickCmd()
                    },
                    onChange: e => patch({ cmdInput: e.target.value }),
                  }),
                  h(Button, { size: 'sm', variant: 'outline', disabled: state.busy || !state.cmdInput.trim(), onClick: runQuickCmd }, t('runCmd'))),
                state.cmdOutput && h('div', { className: 'dcompute-stack' },
                  h('div', { className: 'dcompute-meta-line' },
                    h(Tag, { tone: state.cmdOutput.exitCode === 0 ? 'success' : 'danger' }, fmt(t('exitCode'), { code: state.cmdOutput.exitCode }))),
                  h('pre', { className: 'dcompute-code-view' }, [state.cmdOutput.stdout, state.cmdOutput.stderr].filter(Boolean).join('\n') || ' '))))
          }

          function renderAgentTab() {
            const agentSetup = components.agent
            const jobStatusLabel = job => {
              if (job.status === 'running') return t('statusRunning')
              if (job.status === 'submitted') return t('statusSubmitted')
              if (job.status === 'exited') return job.exitCode === 0 ? t('statusExited') : t('statusFailed')
              if (job.status === 'missing') return t('statusMissing')
              if (job.status === 'unavailable') return t('statusUnavailable')
              return t('statusUnknown')
            }

            async function submitTask(bg) {
              const prompt = state.agentInput.trim()
              if (!prompt) return
              const res = await exec(bg ? 'start' : 'agent', { prompt })
              if (!res) return
              if (bg) {
                patch(prev => ({
                  agentInput: '',
                  activeJob: res,
                  jobs: res.jobId ? [res, ...prev.jobs.filter(j => j.jobId !== res.jobId)] : prev.jobs,
                }))
              } else {
                patch({ agentOutput: res })
              }
            }

            async function resumeActive() {
              const prompt = state.followUp.trim()
              if (!prompt || !state.activeJob?.jobId) return
              const res = await exec('resume', { jobId: state.activeJob.jobId, prompt })
              if (!res) return
              patch(prev => ({
                followUp: '',
                activeJob: res,
                jobs: res.jobId ? [res, ...prev.jobs.filter(j => j.jobId !== res.jobId)] : prev.jobs,
              }))
            }

            return h('div', { className: 'dcompute-stack' },
              agentSetup.state !== 'ready' && h('div', { className: 'dcompute-banner-warn' },
                h('span', null, agentSetup.state === 'pending' ? t('envPending') : t('statusUnavailable')),
                agentSetup.state !== 'pending' && h(Button, {
                  size: 'sm', variant: 'outline', disabled: state.busy,
                  onClick: async () => {
                    const r = await exec('setup', { id: binding.id, target: 'agent' })
                    if (r) await syncStatus(false)
                  },
                }, t(agentSetup.state === 'failed' ? 'retrySetup' : 'prepareAgent'))),

              h('div', { className: 'dcompute-card' },
                h('textarea', {
                  className: 'dcompute-textarea',
                  rows: 3,
                  value: state.agentInput,
                  placeholder: t('agentPromptPlaceholder'),
                  disabled: state.busy,
                  onChange: e => patch({ agentInput: e.target.value }),
                }),
                h('div', { className: 'dcompute-row-between' },
                  h('span', { className: 'dcompute-hint' }, t('agentFeeNote')),
                  h('div', { className: 'dcompute-row' },
                    h(Button, { size: 'sm', variant: 'outline', disabled: state.busy || !state.agentInput.trim() || agentSetup.state === 'pending', onClick: () => submitTask(false) }, t('runNow')),
                    h(Button, { size: 'sm', variant: 'primary', disabled: state.busy || !state.agentInput.trim() || agentSetup.state === 'pending', onClick: () => submitTask(true) }, t('startBg'))))),

              state.agentOutput && h('div', { className: 'dcompute-card' },
                h('div', { className: 'dcompute-card-head' },
                  h(Tag, { tone: state.agentOutput.exitCode === 0 ? 'success' : 'danger' }, fmt(t('exitCode'), { code: state.agentOutput.exitCode }))),
                state.agentOutput.error && h('div', { className: 'dcompute-alert' }, state.agentOutput.error),
                h('pre', { className: 'dcompute-code-view' }, state.agentOutput.answer || state.agentOutput.message || ' ')),

              h('div', { className: 'dcompute-section' },
                h('div', { className: 'dcompute-section-head' },
                  h('span', { className: 'dcompute-section-label' }, t('jobsTitle')),
                  h(Button, {
                    size: 'sm', variant: 'ghost', icon: h(IconRefreshOutlineRegular, { size: 14 }),
                    disabled: state.busy,
                    onClick: async () => {
                      const res = await exec('jobs')
                      if (res) patch({ jobs: res.jobs || [], jobsLoaded: true })
                    },
                  }, t('refresh'))),
                state.jobs.length === 0
                  ? h('div', { className: 'dcompute-empty' }, t('noJobs'))
                  : h('div', { className: 'dcompute-list' },
                    state.jobs.map(job => {
                      const isActive = state.activeJob?.jobId === job.jobId
                      const tone = job.status === 'exited' && job.exitCode !== 0 ? 'danger' : stateTone(job.status)
                      return h('div', { key: job.jobId, className: `dcompute-item-card${isActive ? ' is-active' : ''}` },
                        h('div', { className: 'dcompute-item-main' },
                          h('div', { className: 'dcompute-item-title-row' },
                            h(Tag, { tone }, jobStatusLabel(job)),
                            h('span', { className: 'dcompute-job-prompt' }, job.prompt || job.jobId)),
                          job.createdAt && h('div', { className: 'dcompute-hint' }, new Date(job.createdAt).toLocaleString())),
                        h('div', { className: 'dcompute-row' },
                          h(Button, {
                            size: 'sm', variant: 'outline', disabled: state.busy,
                            onClick: async () => {
                              const detail = await exec('job', { jobId: job.jobId })
                              if (detail) patch({ activeJob: detail })
                            },
                          }, t('checkJob')),
                          job.status === 'running' && h(Button, {
                            size: 'sm', variant: 'outline', className: 'dcompute-danger-outline', disabled: state.busy,
                            onClick: () => patch({ confirm: 'stop', confirmTarget: job.jobId }),
                          }, t('stopJob'))))
                    }))),

              state.activeJob && h('div', { className: 'dcompute-card' },
                h('div', { className: 'dcompute-card-head' },
                  h('div', { className: 'dcompute-item-title-row' },
                    h(Tag, { tone: state.activeJob.status === 'exited' && state.activeJob.exitCode !== 0 ? 'danger' : stateTone(state.activeJob.status) }, jobStatusLabel(state.activeJob)),
                    h('code', { className: 'dcompute-code-id' }, state.activeJob.jobId)),
                  h(Button, { size: 'sm', variant: 'ghost', icon: h(IconCloseOutlineRegular, { size: 14 }), 'aria-label': t('close'), onClick: () => patch({ activeJob: null }) })),
                state.activeJob.error && h('div', { className: 'dcompute-alert' }, state.activeJob.error),
                (state.activeJob.answer || state.activeJob.message) && h('pre', { className: 'dcompute-code-view' }, state.activeJob.answer || state.activeJob.message),
                state.activeJob.resumable && h('div', { className: 'dcompute-row' },
                  h(Input, {
                    className: 'dcompute-input',
                    value: state.followUp,
                    placeholder: t('followUpPlaceholder'),
                    'aria-label': t('followUpPlaceholder'),
                    disabled: state.busy,
                    onKeyDown: e => {
                      if (e.key !== 'Enter' || e.nativeEvent.isComposing || e.keyCode === 229) return
                      e.preventDefault()
                      if (!state.busy && state.followUp.trim()) void resumeActive()
                    },
                    onChange: e => patch({ followUp: e.target.value }),
                  }),
                  h(Button, { size: 'sm', variant: 'primary', disabled: state.busy || !state.followUp.trim(), onClick: resumeActive }, t('resumeJob')))))
          }

          function renderBoundBody() {
            const tabItems = [
              { value: 'overview', label: t('tabOverview'), id: 'dcompute-tab-overview', panelId: 'dcompute-panel-overview' },
              { value: 'files', label: t('tabFiles'), id: 'dcompute-tab-files', panelId: 'dcompute-panel-files' },
              { value: 'terminal', label: t('tabTerminal'), id: 'dcompute-tab-terminal', panelId: 'dcompute-panel-terminal' },
              { value: 'agent', label: t('tabAgent'), id: 'dcompute-tab-agent', panelId: 'dcompute-panel-agent' },
            ]
            const priceText = formatPrice(binding.info, t)

            return h('div', { className: 'dcompute-stack' },
              h('div', { className: 'dcompute-instance-bar' },
                h('div', { className: 'dcompute-instance-meta' },
                  h('div', { className: 'dcompute-item-title-row' },
                    h(StateDot, { state: anyPending ? 'ongoing' : 'done', size: 9 }),
                    h('code', { className: 'dcompute-code-id' }, binding.id),
                    h(Tag, { tone: 'neutral' }, binding.provider),
                    binding.host && h(Tag, { tone: 'success' }, t('sharedBadge'))),
                  priceText && h('div', { className: 'dcompute-hint' }, priceText)),
                h(Button, {
                  size: 'sm', variant: 'ghost', icon: h(IconRefreshOutlineRegular, { size: 14 }),
                  'aria-label': t('refresh'), disabled: state.busy,
                  onClick: async () => {
                    await exec('inspect')
                    await syncStatus(false)
                  },
                })),

              h(SegmentedTabs, {
                items: tabItems,
                value: state.tab,
                onChange: handleTabChange,
                label: t('tabsLabel'),
                size: 'sm',
              }),

              h('div', { role: 'tabpanel', id: `dcompute-panel-${state.tab}`, 'aria-labelledby': `dcompute-tab-${state.tab}` },
                state.tab === 'overview' && renderOverviewTab(),
                state.tab === 'files' && renderFilesTab(),
                state.tab === 'terminal' && renderTerminalTab(),
                state.tab === 'agent' && renderAgentTab()))
          }

          function renderBody() {
            if (state.confirm) return renderConfirmDialog()
            if (!state.status) {
              return h('div', { className: 'dcompute-loading' },
                h(StateDot, { state: 'ongoing', size: 14 }),
                h('span', null, t('refresh')))
            }
            if (!state.status.configured) {
              return h('div', { className: 'dcompute-card' },
                h('div', { className: 'dcompute-card-head' },
                  h(IconWarningOutlineRegular, { size: 16 }),
                  h('strong', null, t('missingKeyTitle'))),
                h('div', { className: 'dcompute-hint' }, fmt(t('missingKeyHint'), { key: state.status.credential })),
                h('div', { className: 'dcompute-row' },
                  h(Button, { size: 'sm', variant: 'outline', disabled: state.busy, onClick: () => syncStatus(false) }, t('refresh'))))
            }
            if (!binding || state.view === 'switch') return renderUnboundOrSwitch()
            return renderBoundBody()
          }

          const triggerLabel = badge ? (badge.id.length > 14 ? `${badge.id.slice(0, 12)}…` : badge.id) : t('short')
          const triggerIcon = badge
            ? h('span', { className: 'dcompute-trigger-icon' },
              h(IconTerminalOutlineRegular, { size: 14 }),
              h(StateDot, { state: badge.pending ? 'ongoing' : 'done', size: 6 }))
            : h(IconTerminalOutlineRegular, { size: 14 })

          const triggerBtn = h(Button, {
            size: 'sm',
            variant: 'ghost',
            icon: triggerIcon,
            'aria-label': t('title'),
            'aria-haspopup': 'dialog',
            'aria-expanded': state.open,
            onClick: openModal,
          }, compact ? null : triggerLabel)

          const trigger = compact
            ? h(Tooltip, { label: badge ? `${t('title')} · ${badge.id}` : t('title'), side: 'top', portal: true }, triggerBtn)
            : triggerBtn

          const modalTitle = state.confirm === 'create'
            ? t('reviewCreate')
            : state.confirm === 'destroy'
              ? t('confirmDestroy')
              : state.confirm === 'stop'
                ? t('confirmStop')
                : t('title')

          return h('span', { 'data-composer-auxiliary': '' },
            trigger,
            state.open && h(Modal, {
              open: true,
              onClose: closeModal,
              closeLabel: t('close'),
              className: 'dcompute-modal',
              contentClassName: 'dcompute-content',
              title: modalTitle,
              tone: state.confirm ? 'warning' : undefined,
            },
            h('div', { className: 'dcompute-root' },
              state.error && h('div', { className: 'dcompute-alert', role: 'alert' }, state.error),
              state.notice && h('div', { className: 'dcompute-notice', role: 'status' }, state.notice),
              renderBody())))
        }

        function Dock({ sessionId, t, compact, useAccess }) {
          const allowed = useAccess('commands/execute')
          const workspace = useAccess('workspace/create')
          const session = useAccess('session/create')
          const model = useAccess('session/selectModel')
          const canCreate = Boolean(workspace && session && model)
          if (!allowed || typeof sessionId !== 'string' || !sessionId.trim()) return null
          return h(ComputeLauncher, { key: sessionId, sessionId, t, compact, canCreate })
        }

        for (const slotName of SLOTS) {
          ctx.slots.inject(slotName, () => ctx.slots.register({ name: slotName, id: NS, locale: NS, order: 14 }, Dock))
        }
        ctx.slots.inject(SIDEBAR_HEADER_SLOT, () => ctx.slots.register({
          name: SIDEBAR_HEADER_SLOT, id: `${NS}-add-workspace`, locale: NS, order: 12,
        }, CloudWorkspaceAction))
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': {
        text: () => `
.dcompute-modal[role=dialog]{width:min(620px,100%);max-height:100%}
.dcompute-modal .dcompute-content{min-height:0;overflow:auto}
.dcompute-root,.dcompute-stack,.dcompute-list,.dcompute-section,.dcompute-presets{display:flex;flex-direction:column;gap:12px;min-width:0;overflow-wrap:anywhere;font-size:14px;line-height:1.5;color:var(--dsw-alias-label-primary)}
.dcompute-section{gap:8px}
.dcompute-section-head,.dcompute-row-between,.dcompute-card-head,.dcompute-switch-row,.dcompute-env-row{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0;flex-wrap:wrap}
.dcompute-section-label,.dcompute-field-label{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.dcompute-row{display:flex;flex-wrap:wrap;align-items:center;gap:8px;min-width:0}
.dcompute-footer-row{display:flex;justify-content:flex-end;gap:8px;margin-top:4px}
.dcompute-row .dcompute-input{flex:1 1 180px;min-width:0}
.dcompute-hint,.dcompute-meta-line{font-size:12.5px;line-height:1.45;color:var(--dsw-alias-label-secondary)}
.dcompute-intro{display:flex;flex-direction:column;gap:4px}
.dcompute-intro-title{font-size:15px;font-weight:500;color:var(--dsw-alias-label-primary)}
.dcompute-card,.dcompute-hero-card{display:flex;flex-direction:column;gap:10px;padding:12px 14px;border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-card-fill);border:1px solid var(--dsw-alias-border-l2);min-width:0}
.dcompute-hero-card{background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 6%,var(--dsw-alias-card-fill));border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 28%,var(--dsw-alias-border-l2))}
.dcompute-hero-title{display:inline-flex;align-items:center;gap:6px;color:var(--dsw-alias-label-primary)}
.dcompute-instance-bar{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-card-fill);border:1px solid var(--dsw-alias-border-l2)}
.dcompute-instance-meta{display:flex;flex-direction:column;gap:2px;min-width:0}
.dcompute-item-card{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-card-fill);border:1px solid var(--dsw-alias-border-l2);min-width:0}
.dcompute-item-card.is-active{border-color:var(--dsw-alias-state-business-primary)}
.dcompute-item-main{display:flex;flex-direction:column;gap:3px;min-width:0;flex:1 1 auto}
.dcompute-item-title-row,.dcompute-env-info{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.dcompute-code-id{font-family:var(--dsw-font-markdown-code-block-small,monospace);font-size:12.5px;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.dcompute-job-prompt{font-size:13px;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1 1 160px}
.dcompute-preset-card{display:flex;align-items:center;gap:12px;width:100%;text-align:start;padding:11px 13px;border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-card-fill);border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary);cursor:pointer;transition:background .15s ease,border-color .15s ease}
@media(hover:hover){.dcompute-preset-card:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l3)}}
.dcompute-preset-card:disabled{opacity:.55;cursor:not-allowed}
.dcompute-preset-icon{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);flex:none}
.dcompute-preset-body{display:flex;flex-direction:column;gap:2px;flex:1 1 auto;min-width:0}
.dcompute-preset-head{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.dcompute-preset-arrow{flex:none;color:var(--dsw-alias-label-tertiary)}
.dcompute-file-list{display:flex;flex-direction:column;max-height:200px;overflow:auto;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-card-fill)}
.dcompute-file-row{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 11px;border:0;border-bottom:1px solid var(--dsw-alias-border-l1);background:transparent;color:var(--dsw-alias-label-primary);font-size:13px;text-align:start;cursor:pointer;min-width:0}
.dcompute-file-row:last-child{border-bottom:0}
.dcompute-file-row.is-selected{background:var(--dsw-alias-interactive-bg-active)}
@media(hover:hover){.dcompute-file-row:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}}
.dcompute-file-row:disabled{opacity:.5;cursor:not-allowed}
.dcompute-file-name{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;flex:1 1 auto}
.dcompute-file-meta{flex:none;font-size:12px;color:var(--dsw-alias-label-tertiary)}
.dcompute-code-view,.dcompute-log,.dcompute-terminal-screen{margin:0;padding:10px 12px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-card-fill);border:1px solid var(--dsw-alias-border-l1);font-family:var(--dsw-font-markdown-code-block-small,monospace);font-size:12.5px;line-height:1.45;white-space:pre-wrap;overflow:auto;max-height:220px;color:var(--dsw-alias-label-primary)}
.dcompute-terminal-screen{min-height:130px;max-height:260px}
.dcompute-textarea{width:100%;box-sizing:border-box;padding:8px 10px;border-radius:var(--dsw-radius-sm,8px);border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family,inherit);font-size:13.5px;line-height:1.45;resize:vertical}
.dcompute-alert{padding:9px 12px;border-radius:var(--dsw-radius-sm,8px);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary);font-size:13px}
.dcompute-notice{padding:9px 12px;border-radius:var(--dsw-radius-sm,8px);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 10%,transparent);color:var(--dsw-alias-state-success-primary);font-size:13px}
.dcompute-banner-info{display:flex;align-items:center;gap:8px;padding:9px 12px;border-radius:var(--dsw-radius-sm,8px);background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 10%,transparent);color:var(--dsw-alias-state-business-primary);font-size:13px}
.dcompute-banner-warn{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 12px;border-radius:var(--dsw-radius-sm,8px);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 12%,transparent);color:var(--dsw-alias-state-warn-primary);font-size:13px}
.dcompute-err-inline{font-size:12px;color:var(--dsw-alias-state-error-primary)}
.dcompute-empty{padding:14px;text-align:center;color:var(--dsw-alias-label-tertiary);font-size:13px}
.dcompute-loading{display:flex;align-items:center;justify-content:center;gap:8px;padding:28px 0;color:var(--dsw-alias-label-secondary)}
.dcompute-divider{height:1px;background:var(--dsw-alias-border-l2)}
.dcompute-field-group{display:flex;flex-direction:column;gap:6px}
.dcompute-adv-body{padding-top:8px}
.dcompute-trigger-icon{display:inline-flex;align-items:center;gap:4px}
.dcompute-steps{display:flex;flex-wrap:wrap;align-items:center;gap:12px;font-size:12px;color:var(--dsw-alias-label-secondary)}
.dcompute-step{display:inline-flex;align-items:center;gap:5px}
.dcompute-danger-btn{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:var(--dsw-alias-state-error-primary);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color)}
.dcompute-danger-outline{color:var(--dsw-alias-state-error-primary)}
@media(pointer:coarse){.dcompute-input input,.dcompute-textarea{font-size:16px}}
`,
      },
    },
  }),
})
