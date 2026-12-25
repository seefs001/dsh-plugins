window.__ModuleLoader__.load({
  id: 'dsh-pi-tools',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const {
      Button, Checkbox, CodeBlock, DiffBlock, DisclosureRow, Input, Menu, Modal, ReadBlock, SearchBlock, Tag, TerminalBlock, TextShimmer, Tooltip,
      diffTotals, languageForPath,
      IconApiOutlineRegular, IconBrowseOutlineRegular, IconChevronRightOutlineRegular, IconCodeOutlineRegular,
      IconEditOutlineRegular, IconEllipsisOutlineRegular, InspectButton, IconSearchOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const NS = 'pi-tools'
    const DIRECT_KEYS = ['codemode', 'tool_search', 'find', 'ls']
    const WRAPPED_KEYS = ['edit', 'write', 'read', 'grep', 'bash']
    const KILOBYTE = 1024
    const en = {
      tools: 'Tools', chooseTools: 'Tools for this conversation', customTools: 'Tools: {selected} of {total} enabled (customized)',
      toolsHint: 'Applies only to this conversation. The selection locks when its first turn starts.',
      defaults: 'Restore defaults', all: 'Select all', none: 'Clear', cancel: 'Cancel', close: 'Close', save: 'Save', saving: 'Saving…',
      searchTools: 'Filter tools', noMatches: 'No matching tools', unavailable: 'Tool options are unavailable.',
      noGateway: 'To use the selected MCP tools, enable script execution. Tool search alone only finds them.',
      needSearch: 'Enable tool search or script execution to use the selected MCP tools.',
      enableScript: 'Enable script execution', enableSearch: 'Enable tool search', checkTools: 'Check tools',
      more: 'More tool actions', loading: 'Loading tools…', retry: 'Retry', readAgain: 'Already read, unchanged',
      lineTooLong: 'This line is too long to display.', scriptOutput: 'Script and output',
      selectedCount: '{selected} of {total} selected', matchCount: '{count} matching', selectedOnly: 'Selected only',
      expandAll: 'Expand all', collapseAll: 'Collapse all', sectionCount: '{selected}/{total}',
      sectionToggle: '{section}: {selected} of {total} selected', filterExpanded: 'Shown expanded while filtering',
      selectSection: 'Select all in {section}', clearSection: 'Clear all in {section}',
      selectMatches: 'Select {count} shown in {section}', clearMatches: 'Clear {count} shown in {section}',
      familyPi: 'Pi', familyDsh: 'DSH', familyMcp: 'MCP', optInTag: 'opt-in',
      showDetails: 'Per-tool settings', showSimple: 'Simple view',
      saveDefaults: 'Set as default', resetDefaults: 'Use preset defaults', runScript: 'Run scripts',
      saveDefaultsTitle: 'Set as preset default?',
      saveDefaultsDesc: 'Immediately overwrites the global default toolset for this preset with the current selection ({selected} of {total} tools), even if you later cancel this dialog.',
      saveDefaultsNoDiff: 'Matches the current preset defaults.',
      saveDefaultsAdded: 'Added (+{count})',
      saveDefaultsRemoved: 'Removed (-{count})',
      resetDefaultsTitle: 'Use preset defaults?',
      resetDefaultsDesc: 'Permanently removes the saved custom default toolset for this preset globally. Cancelling this dialog will not undo it.',
      defaultsSaved: 'Saved as the default for new conversations of this preset.', defaultsReset: 'Defaults reset to the preset configuration.',
      refreshMcp: 'Refresh MCP', refreshingMcp: 'Refreshing MCP…', mcpRefreshed: 'MCP refreshed: {summary}', mcpNone: 'No MCP servers to refresh.',
      refreshMcpTitle: 'Refresh MCP servers?',
      refreshMcpDesc: 'Restarts all enabled MCP servers for this preset globally and may interrupt active MCP tool calls in other sessions.',
      simpleHint: 'Turn whole groups on or off. Open per-tool settings to pick single tools.',
      sectionPi: 'Coding tools', sectionAgents: 'Agents and delegation', sectionPlanning: 'Work, plans and goals',
      sectionJobs: 'Jobs and schedules', sectionWeb: 'Web, search and images', sectionFiles: 'Presentation and Office',
      sectionInteraction: 'Skills and questions', sectionPlugins: 'Plugins', sectionOther: 'Other DSH tools',
      sectionMcpResources: 'MCP resources', sectionMcpServer: 'Server {server}',
      codemode: 'Script', tool_search: 'Tool search', edit: 'Edit', write: 'Write', read: 'Read', grep: 'Search', find: 'Find files', ls: 'List directory', bash: 'Shell',
      input: 'IN', output: 'OUT', editDiff: 'Edit', diff: 'Applied diff', proposedDiff: 'Proposed edit', loaded: 'Loaded tools',
      diffFilesOne: '1 file', diffFiles: '{count} files',
      writeTooLarge: 'Overwrote existing file larger than 256 KB; inline diff omitted.',
      writeBinary: 'Overwrote existing binary file; inline diff omitted.',
      writeDiffOmitted: 'Overwrote existing file; inline diff omitted.',
      inspect: 'Inspect', open: 'Open file', noCalls: 'No tool calls',
      stepProgress: '{done}/{total} steps', stepsFailed: '{count} failed',
      streamingKb: '{kb} KB',
      ok: 'Succeeded', error: 'Failed', running: 'Running', stopped: 'Stopped',
      dshFsReadOnly: 'Read-only path cannot be modified',
      dshFsRevConflict: 'Revision conflict; re-read before editing',
      dshFsRevConflictRev: 'Revision conflict (current rev {rev}); re-read before editing',
      dshFsInvalidFieldAllowed: 'Invalid field "{field}" (allowed: {allowed})',
      dshFsInvalidField: 'Invalid field "{field}"',
      dshFsInvalidValueAllowed: 'Invalid value (allowed: {allowed})',
      dshFsInvalidValue: 'Invalid field value',
      dshFsInvalidYaml: 'Invalid YAML frontmatter',
      dshFsInvalidYamlLine: 'Invalid YAML frontmatter (line {line})',
      dshFsSizeLimitField: 'Field "{field}" exceeds size limit',
      dshFsSizeLimit: 'Content exceeds size limit',
      dshFsMissingField: 'Missing required field "{field}"',
      dshFsValidationFailed: 'Validation failed ({code})',
      dshFsCommitItems: '{count} items',
      contextCmd: 'Context',
      contextCmdDesc: 'Inspect session token breakdown',
    }
    const zh = {
      tools: '工具', chooseTools: '选择本对话的工具', customTools: '工具：已启用 {selected}/{total}（已自定义）',
      toolsHint: '仅影响当前新对话。第一轮开始后，工具选择会锁定。',
      defaults: '恢复默认', all: '全选', none: '清空', cancel: '取消', close: '关闭', save: '保存', saving: '保存中…',
      searchTools: '筛选工具', noMatches: '没有匹配的工具', unavailable: '工具选项暂不可用。',
      noGateway: '请启用「运行脚本」来调用已选的 MCP 工具。「工具搜索」只能查找它们。',
      needSearch: '请启用「工具搜索」或「运行脚本」来调用已选的 MCP 工具。',
      enableScript: '启用运行脚本', enableSearch: '启用工具搜索', checkTools: '检查工具选择',
      more: '更多工具操作', loading: '正在加载工具…', retry: '重试', readAgain: '已读取，内容未变化',
      lineTooLong: '此行过长，无法显示。', scriptOutput: '脚本与输出',
      selectedCount: '已保留 {selected}/{total}', matchCount: '匹配 {count} 个', selectedOnly: '只看已保留',
      expandAll: '全部展开', collapseAll: '全部折叠', sectionCount: '{selected}/{total}',
      sectionToggle: '{section}：已保留 {selected}/{total}', filterExpanded: '筛选时自动展开',
      selectSection: '全选{section}', clearSection: '清空{section}',
      selectMatches: '选中{section}中显示的 {count} 个', clearMatches: '清空{section}中显示的 {count} 个',
      familyPi: 'Pi', familyDsh: 'DSH', familyMcp: 'MCP', optInTag: '非默认',
      showDetails: '逐个设置', showSimple: '精简视图',
      saveDefaults: '设为默认', resetDefaults: '恢复预设默认', runScript: '运行脚本',
      saveDefaultsTitle: '设为预设默认工具？',
      saveDefaultsDesc: '将立即用当前选择（{selected}/{total} 个工具）覆盖此预设的全局默认工具集，即使稍后取消本弹窗也会生效。',
      saveDefaultsNoDiff: '与当前预设默认工具集一致。',
      saveDefaultsAdded: '新增（+{count}）',
      saveDefaultsRemoved: '移除（-{count}）',
      resetDefaultsTitle: '恢复预设默认工具？',
      resetDefaultsDesc: '将永久移除此预设在全局保存的自定义默认工具集，取消本弹窗无法撤销。',
      defaultsSaved: '已设为此预设新对话的默认工具。', defaultsReset: '默认工具已恢复为预设配置。',
      refreshMcp: '刷新 MCP', refreshingMcp: '正在刷新 MCP…', mcpRefreshed: 'MCP 已刷新：{summary}', mcpNone: '没有可刷新的 MCP 服务。',
      refreshMcpTitle: '刷新 MCP 服务？',
      refreshMcpDesc: '将在全局重启此预设下所有已启用的 MCP 服务，可能会中断其他会话中正在执行的 MCP 工具调用。',
      simpleHint: '按分组开关工具。需要单独挑选时，点「逐个设置」。',
      sectionPi: '编程工具', sectionAgents: '代理与委派', sectionPlanning: '工作、计划与目标',
      sectionJobs: '作业与定时', sectionWeb: '网页、搜索与画图', sectionFiles: '展示与 Office',
      sectionInteraction: '技能与提问', sectionPlugins: '插件', sectionOther: '其他 DSH 工具',
      sectionMcpResources: 'MCP 资源', sectionMcpServer: '服务 {server}',
      codemode: '脚本', tool_search: '工具搜索', edit: '编辑', write: '写入', read: '读取', grep: '搜索', find: '查找文件', ls: '列出目录', bash: '终端',
      input: '输入', output: '输出', editDiff: '编辑', diff: '实际差异', proposedDiff: '拟修改内容', loaded: '已加载工具',
      diffFilesOne: '1 个文件', diffFiles: '{count} 个文件',
      writeTooLarge: '已覆写超过 256 KB 的现有文件，省略内联差异。',
      writeBinary: '已覆写现有二进制文件，省略内联差异。',
      writeDiffOmitted: '已覆写现有文件，省略内联差异。',
      inspect: '查看', open: '打开文件', noCalls: '未调用工具',
      stepProgress: '{done}/{total} 步', stepsFailed: '{count} 步失败',
      streamingKb: '{kb} KB',
      ok: '成功', error: '失败', running: '运行中', stopped: '已中止',
      dshFsReadOnly: '只读路径不可修改',
      dshFsRevConflict: '版本冲突，请重新读取后再编辑',
      dshFsRevConflictRev: '版本冲突（当前版本 {rev}），请重新读取后再编辑',
      dshFsInvalidFieldAllowed: '字段「{field}」无效（可选值：{allowed}）',
      dshFsInvalidField: '字段「{field}」无效',
      dshFsInvalidValueAllowed: '字段值无效（可选值：{allowed}）',
      dshFsInvalidValue: '字段值无效',
      dshFsInvalidYaml: 'YAML 元数据格式无效',
      dshFsInvalidYamlLine: 'YAML 元数据格式无效（第 {line} 行）',
      dshFsSizeLimitField: '字段「{field}」超出大小限制',
      dshFsSizeLimit: '内容超出大小限制',
      dshFsMissingField: '缺少必填字段「{field}」',
      dshFsValidationFailed: '校验失败（{code}）',
      dshFsCommitItems: '{count} 项',
      contextCmd: '上下文透视',
      contextCmdDesc: '查看会话 Token 构成',
    }

    function isPiCall(owner) {
      if (DIRECT_KEYS.includes(owner.toolName)) return true
      if (owner.phase === 'result') {
        if (owner.block?.isError && DSH_FS_ENVELOPE_TOOLS.has(owner.toolName) && resultText(owner.block).includes(DSH_FS_ERROR_PREFIX)) return true
        return typeof owner.block?.meta?.piVersion === 'string' && owner.block.meta.piVersion.length > 0
      }
      const args = owner.block?.args
      if (!args) return false
      if (owner.toolName === 'edit') {
        return Boolean((args.has?.('path') && !args.has?.('file_path')) || args.has?.('input'))
      }
      if (owner.toolName === 'write' || owner.toolName === 'read') {
        return Boolean(args.has?.('path') && !args.has?.('file_path'))
      }
      return false
    }

    function parseJson(raw) {
      if (typeof raw !== 'string' || !raw) return {}
      try {
        const value = JSON.parse(raw)
        return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
      } catch {
        return {}
      }
    }

    function rowState(phase, block) {
      if (phase === 'preparing') return 'preparing'
      if (phase !== 'result' || !block || !('kind' in block)) return 'running'
      if (block.error?.code === 'interrupted') return 'stopped'
      return block.isError ? 'error' : 'ok'
    }

    function resultText(block) {
      if (!block || !('kind' in block) || !Array.isArray(block.content)) return ''
      return block.content.filter(item => item.type === 'text').map(item => item.text).join('\n')
    }

    function firstLine(text) {
      if (typeof text !== 'string') return ''
      for (const line of text.split(/\r?\n/u)) {
        const clean = line.trim()
        if (clean) return clean
      }
      return ''
    }

    function stripJsComments(source) {
      let out = ''
      let i = 0
      const len = source.length
      while (i < len) {
        const ch = source[i]
        const next = source[i + 1]
        if (ch === '/' && next === '/') {
          i += 2
          while (i < len && source[i] !== '\n') i++
          continue
        }
        if (ch === '/' && next === '*') {
          i += 2
          while (i < len && !(source[i] === '*' && source[i + 1] === '/')) {
            if (source[i] === '\n') out += '\n'
            i++
          }
          i += 2
          continue
        }
        if (ch === '\'' || ch === '"' || ch === '`') {
          const quote = ch
          out += ch
          i++
          while (i < len) {
            const cur = source[i]
            out += cur
            i++
            if (cur === '\\' && i < len) {
              out += source[i]
              i++
              continue
            }
            if (cur === quote) break
          }
          continue
        }
        out += ch
        i++
      }
      return out
    }

    function firstCodeLine(text, stripped) {
      for (const line of stripped.split(/\r?\n/u)) {
        const clean = line.trim()
        if (clean && !clean.startsWith('#!') && !/^['"]use strict['"];?$/u.test(clean)) return clean
      }
      for (const line of text.split(/\r?\n/u)) {
        const clean = line.trim()
        if (!clean || /^\/\/\s*@options\b/iu.test(clean) || clean.startsWith('#!')) continue
        const unwrapped = clean.replace(/^\/\/\s*/u, '').replace(/^\/\*\s*|\s*\*\/$/gu, '').trim()
        if (unwrapped) return unwrapped
      }
      return ''
    }

    function extractCodemodeTools(stripped) {
      const found = []
      const callRe = /\btools(?:\.([a-zA-Z_$][\w$]*)|\[['"]([a-zA-Z0-9_$-]+)['"]\])\s*\(/gu
      let match
      while ((match = callRe.exec(stripped)) !== null) {
        const name = match[1] ?? match[2]
        if (name) found.push({ name })
      }
      return found
    }

    const PI_CALL_LABEL_KEYS = new Set(['read', 'edit', 'write', 'grep', 'find', 'ls', 'bash', 'tool_search', 'codemode'])

    function formatCallName(raw, t) {
      const name = typeof raw === 'string' && raw ? raw : '?'
      if (PI_CALL_LABEL_KEYS.has(name)) return t(name)
      const mcp = /^mcp__[^_]+(?:_[^_]+)*__(.+)$/u.exec(name)
      return mcp ? mcp[1] : name
    }

    function duration(ms) {
      return typeof ms === 'number' && Number.isFinite(ms) && ms >= 0
        ? ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s` : ''
    }

    function countCall(counts, raw, t) {
      const name = formatCallName(raw, t)
      counts.set(name, (counts.get(name) ?? 0) + 1)
    }

    function formatCounts(counts) {
      return [...counts].map(([name, count]) => count > 1 ? `${name} × ${count}` : name).join(', ')
    }

    function callSummary(calls, t) {
      if (!calls.length) return t('noCalls')
      const counts = new Map()
      for (const call of calls) countCall(counts, call?.name, t)
      return formatCounts(counts)
    }

    function pathLabel(path, cwd, home) {
      if (cwd && path.startsWith(`${cwd}/`)) return path.slice(cwd.length + 1)
      if (home && path.startsWith(`${home}/`)) return `~/${path.slice(home.length + 1)}`
      return path
    }

    const DSH_FS_PATH_RULES = [
      [/^\/\.dsh\/fs\/board\/tasks\/([^/]+)\.md$/, (m, isZh) => `${isZh ? '看板' : 'Board'} · ${m[1]}`],
      [/^\/\.dsh\/fs\/board\/tasks\/([^/]+)\.notes\.jsonl$/, (m, isZh) => `${isZh ? '看板备注' : 'Board notes'} · ${m[1]}`],
      [/^\/\.dsh\/fs\/board\/schema\/(.+)$/, (m, isZh) => `${isZh ? '看板配置' : 'Board schema'} · ${m[1]}`],
      [/^\/\.dsh\/fs\/roles\/([^/]+)\/ROLE\.md$/, (m, isZh) => `${isZh ? '角色' : 'Role'} · ${m[1]}`],
      [/^\/\.dsh\/fs\/roles\/([^/]+)\/skills\/([^/]+)\/SKILL\.md$/, (m, isZh) => `${isZh ? '角色技能' : 'Role skill'} · ${m[1]}/${m[2]}`],
      [/^\/\.dsh\/fs\/snippets\/([^/]+)\.md$/, (m, isZh) => `${isZh ? '话术' : 'Snippet'} · ${m[1]}`],
      [/^\/\.dsh\/fs\/prefs\/(.+)$/, (m, isZh) => `${isZh ? '偏好' : 'Prefs'} · ${m[1]}`],
      [/^\/\.dsh\/fs\/paseo\/(.+)$/, m => `Paseo · ${m[1]}`],
      [/^\/\.dsh\/ro\/github\/[^/]+\/([^/]+)\/([^/]+)\/prs\/(\d+)\/checks\.json$/, (m, isZh) => `${isZh ? 'GitHub 检查' : 'GitHub checks'} · ${m[1]}/${m[2]}#${m[3]}`],
      [/^\/\.dsh\/ro\/github\/[^/]+\/([^/]+)\/([^/]+)\/(?:prs|issues)\/(\d+)\/detail\.md$/, m => `GitHub · ${m[1]}/${m[2]}#${m[3]}`],
      [/^\/\.dsh\/ro\/github\/[^/]+\/([^/]+)\/([^/]+)\/(?:overview|index)\.json$/, m => `GitHub · ${m[1]}/${m[2]}`],
      [/^\/\.dsh\/ro\/config\/(.+)$/, (m, isZh) => `${isZh ? '只读配置' : 'Config (RO)'} · ${m[1]}`],
      [/^\/\.dsh\/ro\/logs\/(.+)$/, (m, isZh) => `${isZh ? '日志' : 'Log'} · ${m[1]}`],
      [/^\/\.dsh\/run\/[^/]+\/view\/annotations\/turn-(\d+)(?:-[^/]+)?\.jsonl$/, (m, isZh) => (isZh ? `标注 · 第 ${m[1]} 轮` : `Annotations · turn ${m[1]}`)],
      [/^\/\.dsh\/run\/[^/]+\/view\/skills\/runtime\/([^/]+)\.md$/, (m, isZh) => `${isZh ? '技能' : 'Skill'} · ${m[1]}`],
      [/^\/\.dsh\/run\/[^/]+\/view\/skills\/index\.json$/, (_m, isZh) => (isZh ? '技能索引' : 'Skills index')],
      [/^\/\.dsh\/run\/[^/]+\/view\/agents\/([^/]+)\/.+$/, (m, isZh) => `${isZh ? '子代理' : 'Agent'} · ${m[1]}`],
      [/^\/\.dsh\/run\/[^/]+\/view\/side-chat\/thread\.md$/, (_m, isZh) => (isZh ? '侧聊归档' : 'Side chat')],
      [/^\/\.dsh\/run\/[^/]+\/view\/search-cache\/(.+)$/, (m, isZh) => `${isZh ? '搜索缓存' : 'Search cache'} · ${m[1]}`],
      [/^\/\.dsh\/run\/[^/]+\/scratch\/(.+)\.json$/, (m, isZh) => `${isZh ? '暂存' : 'Scratch'} · ${m[1]}`],
      [/^\/\.dsh\/shared\/([^/]+)\/([^/]+)\.md$/, (m, isZh) => `${isZh ? '协作黑板' : 'Shared'} · ${m[1]}/${m[2]}`],
      [/^\/\.dsh\/fs\/board(?:\/(.+))?$/, (m, isZh) => (m[1] ? `${isZh ? '看板' : 'Board'} · ${m[1]}` : (isZh ? '看板' : 'Board'))],
      [/^\/\.dsh\/fs\/roles(?:\/(.+))?$/, (m, isZh) => (m[1] ? `${isZh ? '角色' : 'Role'} · ${m[1]}` : (isZh ? '角色' : 'Roles'))],
      [/^\/\.dsh\/fs\/snippets(?:\/(.+))?$/, (m, isZh) => (m[1] ? `${isZh ? '话术' : 'Snippet'} · ${m[1]}` : (isZh ? '话术' : 'Snippets'))],
      [/^\/\.dsh\/fs\/prefs$/, (_m, isZh) => (isZh ? '偏好' : 'Prefs')],
      [/^\/\.dsh\/fs\/paseo$/, () => 'Paseo'],
      [/^\/\.dsh\/ro\/github\/[^/]+\/([^/]+)\/([^/]+)(?:\/(.+))?$/, m => `GitHub · ${m[1]}/${m[2]}${m[3] ? `/${m[3]}` : ''}`],
      [/^\/\.dsh\/ro\/github$/, () => 'GitHub'],
      [/^\/\.dsh\/ro\/config$/, (_m, isZh) => (isZh ? '只读配置' : 'Config (RO)')],
      [/^\/\.dsh\/ro\/logs$/, (_m, isZh) => (isZh ? '日志' : 'Log')],
      [/^\/\.dsh\/run\/[^/]+\/scratch(?:\/(.+))?$/, (m, isZh) => (m[1] ? `${isZh ? '暂存' : 'Scratch'} · ${m[1]}` : (isZh ? '暂存' : 'Scratch'))],
      [/^\/\.dsh\/run\/[^/]+\/view\/skills(?:\/(.+))?$/, (m, isZh) => (m[1] ? `${isZh ? '技能' : 'Skill'} · ${m[1]}` : (isZh ? '技能' : 'Skills'))],
      [/^\/\.dsh\/run\/[^/]+\/view\/agents(?:\/([^/]+)(?:\/.*)?)?$/, (m, isZh) => (m[1] ? `${isZh ? '子代理' : 'Agent'} · ${m[1]}` : (isZh ? '子代理' : 'Agents'))],
      [/^\/\.dsh\/run\/[^/]+\/view\/annotations(?:\/(.+))?$/, (m, isZh) => (m[1] ? `${isZh ? '标注' : 'Annotations'} · ${m[1]}` : (isZh ? '标注' : 'Annotations'))],
      [/^\/\.dsh\/run\/[^/]+\/view\/search-cache$/, (_m, isZh) => (isZh ? '搜索缓存' : 'Search cache')],
      [/^\/\.dsh\/shared(?:\/(.+))?$/, (m, isZh) => (m[1] ? `${isZh ? '协作黑板' : 'Shared'} · ${m[1]}` : (isZh ? '协作黑板' : 'Shared'))],
    ]

    function dshFsPathLabel(path, lang) {
      if (typeof path !== 'string' || !path) return null
      const norm = path.replace(/\\/g, '/').replace(/\/+$/, '')
      const candidates = []
      const lastIdx = norm.lastIndexOf('/.dsh/')
      if (lastIdx >= 0) candidates.push(norm.slice(lastIdx))
      const firstIdx = norm.indexOf('/.dsh/')
      if (firstIdx >= 0 && firstIdx !== lastIdx) candidates.push(norm.slice(firstIdx))
      if (norm.startsWith('.dsh/')) candidates.push(`/${norm}`)
      if (!candidates.length) return null
      const isZh = typeof lang === 'string' && lang.toLowerCase().startsWith('zh')
      for (const rel of candidates) {
        for (const [re, fmt] of DSH_FS_PATH_RULES) {
          const m = re.exec(rel)
          if (m) return fmt(m, isZh)
        }
      }
      return null
    }

    function displayPathLabel(path, cwd, home, lang) {
      return dshFsPathLabel(path, lang) ?? pathLabel(path, cwd, home)
    }

    function resolveLang(snap) {
      const raw = typeof snap === 'string' ? snap : snap?.locale ?? snap?.lang ?? ''
      return typeof raw === 'string' && raw.toLowerCase().startsWith('zh') ? 'zh' : 'en'
    }

    const DSH_FS_COMMIT_PREFIX = 'DSH_FS_COMMIT '
    const DSH_FS_ERROR_PREFIX = 'DSH_FS_ERROR '
    const DSH_FS_ERROR_HEADER_RE = /^(?:Error:\s*)?DSH-FS validation failed \([^)]+\):/
    const DSH_FS_ENVELOPE_TOOLS = new Set(['write', 'edit', 'codemode'])

    function parseEnvelopeLine(line, prefix) {
      const trimmed = line.trim()
      let idx = -1
      let source = line
      if (trimmed.startsWith(prefix)) {
        idx = 0
        source = trimmed
      } else {
        const pos = line.indexOf(prefix)
        if (pos > 0 && /\s/.test(line[pos - 1])) idx = pos
      }
      if (idx < 0) return null
      const payload = parseJson(source.slice(idx + prefix.length).trim())
      if (!Object.keys(payload).length) return null
      return { payload, before: idx > 0 ? source.slice(0, idx).trimEnd() : '' }
    }

    function parseDshFsEnvelopes(text) {
      if (typeof text !== 'string' || (!text.includes(DSH_FS_COMMIT_PREFIX) && !text.includes(DSH_FS_ERROR_PREFIX))) {
        return { cleaned: text, commits: [], errors: [] }
      }
      const commits = []
      const errors = []
      const kept = []
      for (const line of text.split(/\r?\n/)) {
        const commitHit = parseEnvelopeLine(line, DSH_FS_COMMIT_PREFIX)
        if (commitHit) {
          if (commitHit.before) kept.push(commitHit.before)
          commits.push(commitHit.payload)
          continue
        }
        const errorHit = parseEnvelopeLine(line, DSH_FS_ERROR_PREFIX)
        if (errorHit) {
          if (errorHit.before && !DSH_FS_ERROR_HEADER_RE.test(errorHit.before.trim())) {
            kept.push(errorHit.before)
          } else if (!errorHit.before && kept.length > 0 && DSH_FS_ERROR_HEADER_RE.test(kept[kept.length - 1].trim())) {
            kept.pop()
          }
          errors.push(errorHit.payload)
          continue
        }
        kept.push(line)
      }
      while (kept.length > 0 && kept[kept.length - 1].trim() === '') kept.pop()
      while (kept.length > 0 && kept[0].trim() === '') kept.shift()
      return { cleaned: kept.join('\n'), commits, errors }
    }

    function receiptTitle(commit, lang) {
      if (typeof commit?.title !== 'string' || !commit.title) return ''
      const isZh = lang?.startsWith('zh')
      const verb = {
        created: isZh ? '已创建' : 'Created',
        completed: isZh ? '已完成' : 'Completed',
        moved: isZh ? '已移至' : 'Moved to',
        renamed: isZh ? '已更名' : 'Renamed',
        updated: isZh ? '已更新' : 'Updated',
      }[commit.change]
      const id = commit.identifier || commit.id
      return [verb, commit.stageName, id, commit.title === id ? '' : commit.title].filter(Boolean).join(' · ')
    }

    function formatDshFsCommit(commit, lang, t) {
      if (!commit || typeof commit !== 'object') return ''
      const id = typeof commit.id === 'string' && commit.id ? commit.id
        : typeof commit.roleId === 'string' && commit.roleId
          ? (typeof commit.skill === 'string' && commit.skill ? `${commit.roleId}/${commit.skill}` : commit.roleId)
          : typeof commit.safeId === 'string' && commit.safeId ? commit.safeId : ''
      const ver = Number.isInteger(commit.version) ? commit.version
        : Number.isInteger(commit.rev) ? commit.rev : null
      const title = receiptTitle(commit, lang)
      if (title) return [title, ver === null ? '' : `v${ver}`, commit.renamedFrom ? `← ${[commit.renamedFrom, commit.previousTitle].filter(Boolean).join(' · ')}` : ''].filter(Boolean).join(' · ')
      if (id && ver !== null) return `${id} · v${ver}`
      if (ver !== null) return `rev ${ver}`
      if (id) return id
      if (Number.isInteger(commit.count)) return t('dshFsCommitItems', { count: String(commit.count) })
      if (typeof commit.canonicalPath === 'string' && commit.canonicalPath) {
        return dshFsPathLabel(commit.canonicalPath, lang) || ''
      }
      return ''
    }

    function allowedPreview(allowed) {
      if (!Array.isArray(allowed) || allowed.length === 0) return ''
      const items = allowed.slice(0, 4).map(value => String(value))
      return items.join(', ') + (allowed.length > 4 ? ` +${allowed.length - 4}` : '')
    }

    function formatDshFsError(err, t) {
      if (!err || typeof err !== 'object') return ''
      const code = typeof err.code === 'string' ? err.code : ''
      const field = typeof err.field === 'string' && err.field ? err.field : ''
      const allowed = allowedPreview(err.allowed)
      if (code === 'read_only_path') return t('dshFsReadOnly')
      if (code === 'rev_conflict') {
        const rev = err.currentRev ?? (Array.isArray(err.allowed) && err.allowed.length === 1 ? err.allowed[0] : undefined)
        return rev !== undefined && rev !== null && rev !== ''
          ? t('dshFsRevConflictRev', { rev: String(rev) })
          : t('dshFsRevConflict')
      }
      if (code === 'invalid_field') {
        if (field && allowed) return t('dshFsInvalidFieldAllowed', { field, allowed })
        if (field) return t('dshFsInvalidField', { field })
        if (allowed) return t('dshFsInvalidValueAllowed', { allowed })
        return t('dshFsInvalidValue')
      }
      if (code === 'invalid_yaml') {
        return Number.isInteger(err.line) && err.line > 0
          ? t('dshFsInvalidYamlLine', { line: String(err.line) })
          : t('dshFsInvalidYaml')
      }
      if (code === 'size_limit_exceeded') {
        return field ? t('dshFsSizeLimitField', { field }) : t('dshFsSizeLimit')
      }
      if (code === 'missing_field' && field) {
        return t('dshFsMissingField', { field })
      }
      if (typeof err.hint === 'string' && err.hint.trim()) return err.hint.trim()
      return t('dshFsValidationFailed', { code: code || 'error' })
    }

    function formatDshFsErrorBody(errors, cleaned, t) {
      const parts = []
      for (const err of errors) {
        const msg = formatDshFsError(err, t)
        if (msg) parts.push(msg)
        if (typeof err.hint === 'string' && err.hint.trim() && err.hint.trim() !== msg) {
          parts.push(err.hint.trim())
        }
      }
      if (cleaned) parts.push(cleaned)
      return parts.join('\n')
    }

    function streamingKb(block, fields) {
      const args = block?.args
      if (!args?.has || !args?.stringLength) return null
      let chars = 0
      let seen = false
      for (const key of fields) {
        if (!args.has(key)) continue
        seen = true
        chars += args.stringLength(key, { step: KILOBYTE }) ?? 0
      }
      return seen ? Math.max(1, Math.ceil(chars / KILOBYTE)) : null
    }

    function toolIcon(toolName) {
      if (toolName === 'codemode') return h(IconCodeOutlineRegular, { size: 14 })
      if (toolName === 'edit' || toolName === 'write') return h(IconEditOutlineRegular, { size: 14 })
      if (toolName === 'read') return h(IconBrowseOutlineRegular, { size: 14 })
      if (toolName === 'bash') return h(IconApiOutlineRegular, { size: 14 })
      return h(IconSearchOutlineRegular, { size: 14 })
    }

    function convLabels(ct) {
      const code = { codeLabel: ct('codeBlock.title'), wrapLabel: ct('codeBlock.wrap'), unwrapLabel: ct('codeBlock.unwrap') }
      return {
        code,
        diff: {
          ...code, copy: ct('copy'), copied: ct('copied'),
          collapseAria: ct('diff.collapseAria'), expandAria: count => ct('diff.expandAria', { count }),
          collapse: ct('collapse'), expand: count => ct('diff.expandRest', { count }),
        },
        read: {
          ...code, window: (shown, total) => ct('read.window', { shown, total }),
          copy: ct('copy'), copied: ct('copied'),
          collapseAria: ct('read.collapseAria'), expandAria: count => ct('read.expandAria', { count }),
          collapse: ct('collapse'), expand: count => ct('read.expandRest', { count }),
        },
        search: {
          pathsSummary: (shown, total, truncated) => ct(truncated ? 'search.paths.truncated' : 'search.paths', { shown, total }),
          matchesSummary: (shown, total, files, truncated) => ct(truncated ? 'search.matches.truncated' : 'search.matches', { shown, total, files }),
          copy: ct('copy'), copied: ct('copied'), noResults: ct('search.noResults'),
          collapseAria: ct('search.collapseAria'), expandAria: count => ct('search.expandAria', { count }),
          collapse: ct('collapse'), expand: count => ct('search.expandRest', { count }),
        },
        terminal: {
          commandLine: line => ct('terminal.commandLine', { n: line }),
          signal: signal => ct('terminal.signal', { signal }),
          exitCode: exitCode => ct('terminal.exitCode', { code: exitCode }),
          noExitCode: ct('terminal.noExitCode'),
          running: ct('terminal.running'), failed: ct('terminal.failed'), done: ct('terminal.done'),
          copy: ct('copy'), copied: ct('copied'), noOutput: ct('terminal.noOutput'),
          collapseAria: ct('terminal.collapseAria'), collapse: ct('collapse'),
          expandAria: hidden => ct('terminal.expandAria', { n: hidden }),
          expand: hidden => ct('terminal.expandRest', { n: hidden }),
        },
      }
    }

    function stepSuffix(steps, running, t) {
      if (!steps) return null
      const { done, total, failed } = steps
      const progress = running ? t('stepProgress', { done, total }) : ''
      if (!progress && !failed) return null
      return h(React.Fragment, null,
        progress ? h(TextShimmer, { className: 'pi-tools-suffix' }, `· ${progress}`) : null,
        failed ? h(TextShimmer, { className: 'pi-tools-suffix pi-tools-error' }, `· ${t('stepsFailed', { count: failed })}`) : null)
    }

    function ioCard(sections) {
      const visible = sections.filter(item => item && item.text)
      if (!visible.length) return null
      return h('div', { className: 'pi-tools-io' },
        visible.map((item, index) => h(React.Fragment, { key: item.label },
          index > 0 ? h('span', { className: 'pi-tools-io-div', 'aria-hidden': true }) : null,
          h('div', { className: 'pi-tools-io-sec' },
            h('span', { className: 'pi-tools-io-label' }, item.label),
            h('span', { className: 'pi-tools-io-text', 'data-error': item.isError || undefined }, item.text)))))
    }

    function proposedEditDiffs(args, path) {
      if (!args || typeof args !== 'object') return null
      const target = path || 'edit'
      const pairs = [['oldText', 'newText'], ['old_string', 'new_string'], ['old_str', 'new_str']]
      for (const [o, n] of pairs) {
        if (typeof args[o] === 'string' && typeof args[n] === 'string') return [{ path: target, oldText: args[o], newText: args[n] }]
      }
      if (Array.isArray(args.edits)) {
        const list = args.edits
          .map(e => {
            if (!e || typeof e !== 'object') return null
            const oldText = typeof e.oldText === 'string' ? e.oldText : typeof e.old_string === 'string' ? e.old_string : typeof e.old_str === 'string' ? e.old_str : null
            const newText = typeof e.newText === 'string' ? e.newText : typeof e.new_string === 'string' ? e.new_string : typeof e.new_str === 'string' ? e.new_str : null
            return oldText !== null && newText !== null ? { path: target, oldText, newText } : null
          })
          .filter(Boolean)
        if (list.length > 0) return list
      }
      return null
    }

    function PiRow({ toolName, phase, block, cwd, home, sessionId, openFile, loadImage, renderFactorySlot, inspect, expanded, toggle, useContextMenu, t, ct, lang }) {
      const { getTriggerProps } = useContextMenu()
      const [proposedOpen, setProposedOpen] = React.useState(true)
      const settled = phase === 'result' && block && 'kind' in block
      const state = rowState(phase, block)
      const running = state === 'preparing' || state === 'running'
      const toolArgs = state === 'preparing' ? undefined : block?.args
      const rawArgs = settled ? block.call?.argsRaw : block?.argsRaw
      const args = React.useMemo(() => parseJson(rawArgs), [rawArgs])
      const meta = settled && !block.isError && block.meta && typeof block.meta === 'object' ? block.meta : {}
      const details = meta.pi && typeof meta.pi === 'object' ? meta.pi : {}
      const file = meta.piFile && typeof meta.piFile === 'object' ? meta.piFile : undefined
      const text = settled ? resultText(block) : ''
      const resolvedLang = lang ?? (t('read') === '读取' ? 'zh' : 'en')
      const envelopes = settled && DSH_FS_ENVELOPE_TOOLS.has(toolName)
        ? parseDshFsEnvelopes(text)
        : { cleaned: text, commits: [], errors: [] }
      const dshFsErrorSummary = envelopes.errors.length > 0 ? formatDshFsError(envelopes.errors[0], t) : ''
      const visibleText = envelopes.errors.length > 0
        ? formatDshFsErrorBody(envelopes.errors, envelopes.cleaned, t)
        : envelopes.cleaned
      const nested = toolName === 'codemode' && block?.subCalls?.map(call => !call.isError && call.meta?.dshFsCommit).filter(Boolean)
      const commits = nested?.length ? nested : state === 'ok' && !envelopes.errors.length
        ? meta.dshFsCommit ? [meta.dshFsCommit] : envelopes.commits : []
      const receipts = commits.map(item => formatDshFsCommit(item, resolvedLang, t)).filter(Boolean)
      const receipt = commits[0]
      const entity = toolName !== 'codemode' && receiptTitle(receipt, resolvedLang)
      const version = receipt?.version ?? receipt?.rev
      const commitPill = [entity ? (Number.isInteger(version) ? `v${version}` : '') : receipts[0],
        receipts.length > 1 ? `+${receipts.length - 1}` : ''].filter(Boolean).join(' ')
      const receiptTip = receipts.join('\n')
      const labels = React.useMemo(() => convLabels(ct), [ct])

      const path = typeof file?.path === 'string' ? file.path
        : typeof meta.path === 'string' ? meta.path
          : typeof args.path === 'string' ? args.path
            : toolArgs?.complete?.('path') ? toolArgs.text('path') : ''
      const requestedLine = file?.line ?? details.firstChangedLine ?? (typeof args.offset === 'number' ? args.offset : undefined)
      const line = Number.isInteger(requestedLine) && requestedLine > 0 ? requestedLine : undefined
      const diffs = Array.isArray(meta.diffs) && meta.diffs.length > 0 ? meta.diffs : null
      const totals = React.useMemo(() => {
        if (!diffs) return null
        const tot = diffTotals(diffs)
        return tot ? { added: tot.added ?? tot.additions ?? 0, removed: tot.removed ?? tot.deletions ?? 0 } : null
      }, [diffs])
      const subCalls = toolName === 'codemode' ? block?.subCalls : null
      const steps = React.useMemo(() => {
        if (!subCalls?.length) return null
        const counts = new Map()
        const subDiffs = []
        const paths = new Set()
        let done = 0
        let failed = 0
        let failure
        for (const sub of subCalls) {
          const name = sub.call?.name ?? sub.name
          countCall(counts, name, t)
          if (sub.kind === 'tool-result') done++
          if (sub.isError) {
            if (!failure) {
              const reason = firstLine(resultText(sub)) || sub.error?.name || t('error')
              failure = [name && formatCallName(name, t), reason].filter(Boolean).join(' · ')
            }
            failed++
            continue
          }
          const list = sub.meta?.diffs
          if (!Array.isArray(list)) continue
          for (const d of list) {
            if (!d || typeof d.newText !== 'string') continue
            subDiffs.push(d)
            if (typeof d.path === 'string' && d.path) paths.add(d.path)
          }
        }
        const tot = subDiffs.length ? diffTotals(subDiffs) : null
        return {
          summary: formatCounts(counts), done, failed, failure, total: subCalls.length,
          diffStat: tot ? {
            added: tot.added ?? tot.additions ?? 0,
            removed: tot.removed ?? tot.deletions ?? 0,
            files: paths.size || subDiffs.length,
          } : null,
        }
      }, [subCalls, t])
      const codemodeDiffStat = steps?.diffStat
      const proposedDiffs = toolName === 'edit' && state === 'error' && !diffs && !envelopes.errors.length
        ? proposedEditDiffs(args, displayPathLabel(path || 'edit', cwd, home, resolvedLang))
        : null
      const diffOmittedNote = toolName === 'write' && typeof meta.diffOmitted === 'string'
        ? t(meta.diffOmitted === 'tooLarge' ? 'writeTooLarge' : meta.diffOmitted === 'binary' ? 'writeBinary' : 'writeDiffOmitted')
        : ''
      const readNote = toolName !== 'read' ? '' : meta.deduped ? t('readAgain')
        : details.truncation?.firstLineExceedsLimit ? t('lineTooLong') : ''
      const readLines = !readNote && Array.isArray(meta.lines) && typeof meta.totalLines === 'number' ? meta.lines : null
      const images = toolName === 'read' && state === 'ok' && loadImage && !readLines
        ? block.content.filter(item => item.type === 'image' && item.attachment)
        : null
      const searchMatches = meta.shape === 'matches' && Array.isArray(meta.files) ? meta.files : null
      const searchPaths = meta.shape === 'paths' && Array.isArray(meta.paths) ? meta.paths : null
      const hasCallList = Array.isArray(details.calls)
      const calls = hasCallList ? details.calls : []
      const loaded = Array.isArray(details.loaded) ? details.loaded.filter(name => typeof name === 'string') : []
      const elapsed = settled ? duration(block.time - block.callTime) : ''
      const kb = state === 'running'
        ? streamingKb(block, toolName === 'codemode' ? ['code'] : toolName === 'write' ? ['content'] : toolName === 'edit' ? ['oldText', 'newText', 'input'] : [])
        : null
      const codeInput = toolName === 'codemode'
        ? (typeof args.code === 'string' ? args.code : toolArgs?.text?.('code') ?? '')
        : ''
      const codePreview = toolName === 'codemode' && !steps && !calls.length && state !== 'stopped' && !(state === 'error' && visibleText)
        ? codeInput || toolArgs?.textPrefix?.('code', 2000) || ''
        : ''
      const preview = React.useMemo(() => {
        if (!codePreview) return null
        const stripped = stripJsComments(codePreview)
        const tools = extractCodemodeTools(stripped)
        return tools.length ? { tools: callSummary(tools, t) } : { line: firstCodeLine(codePreview, stripped) }
      }, [codePreview, t])
      const queryInput = toolName === 'tool_search'
        ? (typeof args.query === 'string' ? args.query : toolArgs?.text?.('query') ?? '')
        : ''
      const commandInput = toolName === 'bash'
        ? (typeof args.command === 'string' ? args.command : toolArgs?.text?.('command') ?? '')
        : ''

      let summary = ''
      let summaryTitle
      const status = state === 'ok' ? '' : ct(state === 'error' ? 'row.failed' : `row.${state}`)
      if (state === 'stopped') summary = status
      else if (state === 'error') {
        const scriptError = toolName === 'codemode' && /^Script error:\r?\n([^\r\n]+)/mu.exec(visibleText)
        summary = dshFsErrorSummary || scriptError?.[1]?.trim() || firstLine(visibleText) || steps?.failure || block.error?.name || status
        summaryTitle = path ? `${path}\n${summary}` : summary
      } else if (toolName === 'codemode') {
        const explicitDesc = typeof args.description === 'string' && args.description.trim() && !/^\/\/\s*@options\b/iu.test(args.description.trim())
          ? firstLine(args.description)
          : ''
        summaryTitle = steps?.failure
        summary = steps?.failure || steps?.summary || (calls.length ? callSummary(calls, t)
          : preview?.tools || explicitDesc || (settled && hasCallList ? t('noCalls') : preview?.line))
      } else if (toolName === 'tool_search') summary = settled && loaded.length ? loaded.slice(0, 4).join(', ') + (loaded.length > 4 ? ` +${loaded.length - 4}` : '') : firstLine(queryInput)
      else if (toolName === 'grep' || toolName === 'find') {
        const pattern = firstLine(typeof args.pattern === 'string' ? args.pattern : toolArgs?.text?.('pattern') ?? '')
        const dirLabel = path ? displayPathLabel(path, cwd, home, resolvedLang) : ''
        summary = [pattern, dirLabel].filter(Boolean).join(' · ')
        if (path) summaryTitle = [pattern, path].filter(Boolean).join(' · ')
      } else if (toolName === 'ls') {
        summary = path ? displayPathLabel(path, cwd, home, resolvedLang) : '.'
        if (path) summaryTitle = path
      } else if (toolName === 'bash') summary = firstLine(commandInput)

      const settledWithCue = state === 'error' || state === 'stopped'
      const isFileTool = (toolName === 'edit' || toolName === 'write' || toolName === 'read') && Boolean(path) && !settledWithCue
      const hasBody = state !== 'preparing' && Boolean(
        receipts.length || diffs || proposedDiffs || diffOmittedNote || readLines || images?.length || searchMatches || searchPaths || (toolName === 'bash' && (commandInput || text))
        || codeInput || queryInput || loaded.length || typeof details.diff === 'string' || visibleText,
      )
      const open = expanded && hasBody
      const fileContextProps = isFileTool
        ? getTriggerProps(() => ({ kind: 'file', value: { sessionId, path, ...(line ? { line } : {}) } }))
        : undefined

      const fileLabel = isFileTool && displayPathLabel(path, cwd, home, resolvedLang)
      const documentTitle = meta.documentTitle || (toolName === 'read' && /\/\.dsh\/fs\/board\/tasks\//.test(path)
        ? /^---\r?\n(?:(?!---)[^\n]*\n)*?title:[ \t]*["']?([^\n\r]+?)["']?\r?$/m.exec(text)?.[1] : '')
      const fileTip = isFileTool ? [receiptTip || documentTitle, `${t('open')}: ${path}${line ? `:${line}` : ''}`].filter(Boolean).join('\n') : ''
      const extraFiles = toolName === 'edit' && diffs && diffs.length > 1 ? ` +${diffs.length - 1}` : ''
      const fileButton = isFileTool ? h('button', {
        type: 'button',
        className: 'pi-tools-file',
        title: Tooltip ? undefined : fileTip,
        ...fileContextProps,
        onClick: event => { event.stopPropagation(); openFile(path, line ? { line } : undefined) },
        onKeyDown: event => {
          if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
          fileContextProps?.onKeyDown?.(event)
        },
      }, h(TextShimmer, null, entity || [`${fileLabel}${line && toolName !== 'write' ? `:${line}` : ''}${extraFiles}`, documentTitle].filter(Boolean).join(' · '))) : null

      const collapsedContent = state === 'preparing' ? null : h(React.Fragment, null,
        isFileTool ? h(React.Fragment, null,
          h('span', { className: 'pi-tools-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
          Tooltip ? h(Tooltip, { label: fileTip, side: 'top', delayMs: 400, portal: true }, fileButton) : fileButton)
          : summary ? h(React.Fragment, null,
            h('span', { className: 'pi-tools-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
            h('span', {
              className: `pi-tools-summary${state === 'error' ? ' pi-tools-error' : state === 'stopped' ? ' pi-tools-stopped' : ''}`,
              title: summaryTitle,
            },
            h(TextShimmer, null, summary))) : null,
        readNote && !open ? h(React.Fragment, null,
          h('span', { className: 'pi-tools-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
          h('span', { className: 'pi-tools-summary', title: readNote }, readNote)) : null,
        !settledWithCue && commitPill ? h(Tag, { tone: 'neutral', className: 'pi-tools-commit-tag', title: receiptTip }, commitPill) : null,
        !settledWithCue && kb !== null ? h(TextShimmer, { className: 'pi-tools-suffix' }, t('streamingKb', { kb })) : null,
        !settledWithCue && totals && state === 'ok' ? h(TextShimmer, { className: 'pi-tools-suffix pi-tools-diff-stat' },
          h('span', { className: 'pi-tools-diff-added' }, `+${totals.added}`), ' ',
          h('span', { className: 'pi-tools-diff-removed' }, `-${totals.removed}`)) : null,
        codemodeDiffStat ? h(TextShimmer, { className: 'pi-tools-suffix pi-tools-diff-stat' },
          h('span', { className: 'pi-tools-diff-added' }, `+${codemodeDiffStat.added}`), ' ',
          h('span', { className: 'pi-tools-diff-removed' }, `-${codemodeDiffStat.removed}`),
          ` · ${codemodeDiffStat.files === 1 ? t('diffFilesOne') : t('diffFiles', { count: codemodeDiffStat.files })}`) : null,
        toolName === 'codemode' && state !== 'stopped' ? stepSuffix(steps, running, t) : null,
        !settledWithCue && elapsed ? h(TextShimmer, { className: 'pi-tools-suffix' }, `· ${elapsed}`) : null)

      let body = null
      if (open) {
        if (diffs) {
          body = h(DiffBlock, { diffs, labels: labels.diff, maxLines: 9, className: 'pi-tools-block' })
        } else if (toolName === 'edit' && typeof details.diff === 'string') {
          body = h(CodeBlock, { code: details.diff, lang: 'diff', diff: true, copyLabel: ct('copy'), copiedLabel: ct('copied'), toolbarLabels: labels.code, className: 'pi-tools-block' })
        } else if (images?.length) {
          const extra = visibleText.replace(/^(?:Read image file|Image) [^\n]*\[[^\n]+\]\s*/u, '')
          body = h('div', { className: 'pi-tools-note' },
            renderFactorySlot('conversation.images.content', { images, loadImage, align: 'start' }),
            images.map(({ attachment }, i) => h('div', { key: i }, attachment.originalDimensions
              ? ct('row.imageSizeDownscaled', { ...attachment, originalWidth: attachment.originalDimensions.width, originalHeight: attachment.originalDimensions.height })
              : ct('row.imageSize', attachment))),
            extra ? h('div', null, extra) : null)
        } else if (readNote) {
          body = h('div', { className: 'pi-tools-note' }, readNote)
        } else if (toolName === 'read' && readLines) {
          body = h(ReadBlock, {
            label: displayPathLabel(meta.path || path, cwd, home, resolvedLang),
            lines: readLines,
            totalLines: meta.totalLines,
            lang: languageForPath(meta.path || path),
            labels: labels.read,
            maxLines: 8,
            className: 'pi-tools-block',
          })
        } else if (searchMatches) {
          body = h(SearchBlock, { kind: 'matches', files: searchMatches, total: meta.total ?? searchMatches.length, truncated: Boolean(meta.truncated), labels: labels.search, maxLines: 8, className: 'pi-tools-block' })
        } else if (searchPaths) {
          body = h(SearchBlock, { kind: 'paths', paths: searchPaths, total: meta.total ?? searchPaths.length, truncated: Boolean(meta.truncated), labels: labels.search, maxLines: 8, className: 'pi-tools-block' })
        } else if (toolName === 'bash') {
          body = h(TerminalBlock, {
            command: commandInput,
            cwd: meta.cwd || cwd,
            home,
            output: text,
            running,
            labels: labels.terminal,
            maxLines: Infinity,
            className: 'pi-tools-terminal',
          })
        } else if (toolName === 'codemode') {
          body = h(React.Fragment, null,
            visibleText ? ioCard([{ label: t('output'), text: visibleText, isError: state === 'error' }]) : null,
            codeInput ? h(CodeBlock, { code: codeInput, lang: 'javascript', copyLabel: ct('copy'), copiedLabel: ct('copied'), toolbarLabels: labels.code, className: 'pi-tools-block' }) : null)
        } else if (toolName === 'tool_search') {
          body = h(React.Fragment, null,
            loaded.length ? h('ul', { className: 'pi-tools-loaded' }, loaded.map(name => h('li', { key: name }, h(Tag, null, name)))) : null,
            ioCard([
              queryInput ? { label: t('input'), text: queryInput, isError: false } : null,
              visibleText ? { label: t('output'), text: visibleText, isError: state === 'error' } : null,
            ]))
        } else if (proposedDiffs) {
          body = h(React.Fragment, null,
            visibleText ? ioCard([{ label: t('output'), text: visibleText, isError: true }]) : null,
            h('div', { className: 'pi-tools-proposed' },
              h('button', {
                type: 'button',
                className: 'pi-tools-proposed-toggle',
                'aria-expanded': proposedOpen,
                onClick: () => setProposedOpen(prev => !prev),
              },
              h(IconChevronRightOutlineRegular, { size: 12, className: `pi-tools-proposed-chev${proposedOpen ? ' is-open' : ''}`, 'aria-hidden': true }),
              h('span', null, t('proposedDiff'))),
              proposedOpen ? h(DiffBlock, { diffs: proposedDiffs, labels: labels.diff, maxLines: 9, className: 'pi-tools-block' }) : null))
        } else if (diffOmittedNote) {
          body = h(React.Fragment, null,
            h('div', { className: 'pi-tools-note' }, diffOmittedNote),
            visibleText ? ioCard([{ label: t('output'), text: visibleText, isError: state === 'error' }]) : null)
        } else if (visibleText) {
          body = ioCard([{ label: t('output'), text: visibleText, isError: state === 'error' }])
        }
      }

      return h('div', {
        className: 'pi-tools-card',
        'data-inspect-scope': '',
        'data-pi-tool': toolName,
        'data-state': state,
      },
      status && status !== summary ? h('span', { className: 'pi-tools-sr' }, status) : null,
      h(DisclosureRow, {
        rowClassName: 'pi-tools-row',
        icon: toolIcon(toolName),
        title: t(toolName === 'codemode' && visibleText ? 'scriptOutput' : toolName),
        running,
        open,
        expandable: hasBody,
        expandOnRowClick: true,
        keepContentWhenOpen: true,
        onToggle: toggle,
        collapsedContent,
      },
      open ? h('div', { className: 'pi-tools-body' },
        receipts.length > 1 || receipt?.renamedFrom || settledWithCue ? receipts.map((item, key) => h('div', { key, className: 'pi-tools-note' }, item)) : null,
        body,
        inspect ? h(InspectButton, { label: t('inspect'), onClick: inspect }) : null) : null))
    }

    const OPTIONS_PATH = 'pi-tools/options'

    async function optionsRequest(init) {
      const response = await fetch(init?.body ? OPTIONS_PATH : init.url, {
        method: init?.body ? 'POST' : 'GET',
        headers: { accept: 'application/json', ...init?.body ? { 'content-type': 'application/json' } : {} },
        ...init?.body ? { body: JSON.stringify(init.body) } : {},
      })
      const value = await response.json().catch(() => ({}))
      if (!response.ok) throw new Error(value.message || `HTTP ${response.status}`)
      return value
    }

    function PiToolView({ nativeBase, nativeProps, ct, ...props }) {
      const disclosure = props.useDisclosure()
      if (nativeBase && !isPiCall(props)) {
        return h(nativeBase, { ...props, ...nativeProps, useDisclosure: () => disclosure })
      }
      return h(PiRow, { ...props, ...disclosure, ct })
    }

    function PiToolOptions({ sessionId, useSessions, t }) {
      const preset = useSessions(state => state.byId[sessionId]?.projectionValues?.agentPreset)
      return h(SessionOptions, { key: JSON.stringify([sessionId, preset]), sessionId, t })
    }

    function SessionOptions({ sessionId, t }) {
      const [state, setState] = React.useState({ status: 'loading' })
      const requestId = React.useRef(0)
      const load = React.useCallback(async () => {
        const id = ++requestId.current
        try {
          const value = await optionsRequest({ url: `${OPTIONS_PATH}?sessionId=${encodeURIComponent(sessionId)}` })
          if (id === requestId.current) setState({ status: 'live', value })
          return value
        } catch {
          if (id === requestId.current) setState(old => ({ ...old, status: 'failed' }))
          return undefined
        }
      }, [sessionId])
      React.useEffect(() => { void load(); return () => { requestId.current++ } }, [load])
      const value = state.value
      if (!value) return state.status === 'failed'
        ? h(Button, { variant: 'ghost', onClick: () => { setState({ status: 'loading' }); void load() } },
          t('unavailable'), ' ', t('retry'))
        : h(Button, { variant: 'ghost', disabled: true, 'aria-busy': true }, t('loading'))
      if (!value.applicable || !value.editable) return null
      const save = async tools => {
        try {
          await optionsRequest({ body: { sessionId, tools } })
          await load()
          return undefined
        } catch (failure) {
          return failure instanceof Error ? failure.message : String(failure)
        }
      }
      const act = async body => {
        const result = await optionsRequest({ body: { sessionId, ...body } })
        await load()
        return result
      }
      return h(PiToolPicker, { catalog: value.catalog, committed: value.tools, reload: load, failed: state.status === 'failed', save, act, t })
    }

    const DSH_SECTIONS = [
      ['agents', ['subagent', 'subagent_fork', 'list_subagent_models', 'send_message', 'list_agents', 'wait_agent', 'interrupt_agent', 'workflow', 'list_providers', 'spawn_agent', 'read_agent_result']],
      ['planning', ['timeline_tree', 'timeline_tasks', 'timeline_pull', 'timeline_read', 'timeline_reply', 'create_goal', 'get_goal', 'update_goal', 'exit_plan_mode', 'todo_write']],
      ['jobs', ['job_list', 'job_output', 'job_kill', 'schedule_create', 'schedule_list', 'schedule_view', 'schedule_edit']],
      ['web', ['web_fetch', 'web_search', 'grok_search', 'openai_search', 'openai_image', 'grok_image']],
      ['files', ['present', 'document_render', 'document_convert', 'document_recalculate', 'office_render', 'office_convert', 'office_recalculate']],
      ['interaction', ['skill', 'ask_user_question']],
      ['plugins', ['plugin_manager', 'plugin_market', 'cordis_inspect']],
      ['other', ['session_search', 'session_event_search', 'session_trace', 'session_event_trace', 'session_event_read', 'session_send_message', 'list_workspace', 'list_session', 'enter_worktree', 'exit_worktree', 'lsp', 'load_workspace_dependencies', 'ralph']],
    ]
    const DSH_SECTION_OF = new Map(DSH_SECTIONS.flatMap(([id, names]) => names.map(name => [name, id])))
    const DSH_PREFIXES = [
      ['job_', 'jobs'],
      ['schedule_', 'jobs'],
      ['document_', 'files'],
      ['office_', 'files'],
      ['subagent', 'agents'],
      ['timeline_', 'planning'],
      ['team_task_', 'planning'],
      ['terminal_', 'other'],
      ['user_terminal_', 'other'],
      ['im_', 'other'],
    ]
    const DSH_ORDER = DSH_SECTIONS.map(([id]) => id)
    const LARGE_CATALOG = 16

    function sectionOf(tool) {
      if (tool.group === 'pi') return { id: 'pi', family: 'familyPi', key: 'sectionPi', rank: 0, sort: '' }
      if (tool.group === 'mcp') {
        const server = /^mcp__(.+?)__/.exec(tool.name)?.[1]
        return server
          ? { id: `mcp:${server}`, family: 'familyMcp', key: 'sectionMcpServer', params: { server }, rank: 100, sort: server }
          : { id: 'mcp:resources', family: 'familyMcp', key: 'sectionMcpResources', rank: 200, sort: '' }
      }
      const known = DSH_SECTION_OF.get(tool.name)
        ?? DSH_PREFIXES.find(([prefix]) => tool.name.startsWith(prefix))?.[1] ?? 'plugins'
      return { id: `dsh:${known}`, family: 'familyDsh', key: `section${known[0].toUpperCase()}${known.slice(1)}`,
        rank: 10 + DSH_ORDER.indexOf(known), sort: '' }
    }

    function buildSections(tools, t) {
      const sections = new Map()
      for (const tool of tools) {
        const section = sectionOf(tool)
        if (!sections.has(section.id)) {
          sections.set(section.id, { ...section, label: t(section.key, section.params), tools: [] })
        }
        sections.get(section.id).tools.push(tool)
      }
      return [...sections.values()].toSorted((a, b) => a.rank - b.rank || a.sort.localeCompare(b.sort))
    }

    function SectionCheckbox({ rows, selected, labels, disabled, onChange, label }) {
      const count = rows.filter(tool => selected.has(tool.name)).length
      const all = rows.length > 0 && count === rows.length
      const action = label ? undefined : all ? labels.clear : labels.select
      return h(Checkbox, {
        className: label ? 'pi-tools-simple-row' : 'pi-tools-check-wrap',
        label: label ?? h('span', { className: 'pi-tools-sr' }, action),
        title: label ? rows.map(tool => tool.name).join(', ') : action,
        checked: all, indeterminate: count > 0 && !all,
        disabled: disabled || !rows.length,
        onChange: () => onChange(rows.map(tool => tool.name), !all),
      })
    }

    const VIEW_KEY = 'dsh-pi-tools:picker-view'
    function readView() {
      try { return localStorage.getItem(VIEW_KEY) === 'detailed' ? 'detailed' : 'simple' } catch { return 'simple' }
    }
    function writeView(view) {
      try { localStorage.setItem(VIEW_KEY, view) } catch {}
    }

    function mcpSummary(servers, t) {
      if (!servers.length) return t('mcpNone')
      return t('mcpRefreshed', { summary: servers.map(server => server.state === 'connected'
        ? `${server.name} (${server.toolCount})` : `${server.name}: ${server.error ?? server.state}`).join(', ') })
    }

    function PiToolPicker({ catalog, committed, reload, failed, save, act, t }) {
      const [view, setViewState] = React.useState(readView)
      const setView = next => { setViewState(next); writeView(next) }
      const simple = view === 'simple'
      const [open, setOpen] = React.useState(false)
      const [more, setMore] = React.useState(false)
      const [draft, setDraft] = React.useState(undefined)
      const [query, setQuery] = React.useState('')
      const [selectedOnly, setSelectedOnly] = React.useState(false)
      const [collapsed, setCollapsed] = React.useState({})
      const [saving, setSaving] = React.useState(false)
      const [error, setError] = React.useState(undefined)
      const [notice, setNotice] = React.useState(undefined)
      const [busy, setBusy] = React.useState(undefined)
      const [confirmAction, setConfirmAction] = React.useState(null)
      const uid = React.useId()
      const ready = Array.isArray(catalog?.tools) && Array.isArray(catalog?.defaults)
      const tools = ready ? catalog.tools : []
      const selected = (open ? draft : undefined) ?? committed ?? (ready ? catalog.defaults : [])
      const selectedSet = new Set(selected)
      const defaults = new Set(ready ? catalog.defaults : [])
      const matchesDefaults = ready
        && selectedSet.size === defaults.size
        && [...defaults].every(name => selectedSet.has(name))
      const committedSet = Array.isArray(committed) ? new Set(committed) : null
      const customized = ready && committedSet !== null
        && (committedSet.size !== defaults.size || [...defaults].some(name => !committedSet.has(name)))
      const activeCount = customized ? tools.filter(tool => committedSet.has(tool.name)).length : 0
      const customLabel = customized ? t('customTools', { selected: activeCount, total: tools.length }) : undefined
      const toolLabel = name => name === 'codemode' ? t('runScript') : formatCallName(name, t)
      const filter = query.trim().toLowerCase()
      const filtering = filter !== '' || selectedOnly
      const sections = buildSections(tools, t)
      const folded = section => !filtering
        && (collapsed[section.id] ?? (tools.length > LARGE_CATALOG && section.id !== 'pi'))
      const shown = sections.map(section => ({
        ...section,
        rows: section.tools.filter(tool => (!selectedOnly || selectedSet.has(tool.name))
          && (!filter || `${toolLabel(tool.name)} ${tool.name} ${tool.description ?? ''} ${section.label}`.toLowerCase().includes(filter))),
      })).filter(section => !filtering || section.rows.length)
      const matchCount = shown.reduce((sum, section) => sum + section.rows.length, 0)
      const anyFolded = sections.some(folded)
      const needsScript = catalog?.mcpExposure === 'codemode'
      const missing = ready && !selectedSet.has('codemode')
        && (needsScript || (catalog.mcpExposure === 'deferred' && !selectedSet.has('tool_search')))
        && tools.some(tool => tool.group === 'mcp' && selectedSet.has(tool.name))
      const required = needsScript ? 'codemode' : 'tool_search'
      const shownNames = () => shown.flatMap(section => section.rows.map(tool => tool.name))
      const setMany = (names, checked) => {
        const changed = new Set(names)
        setDraft(checked
          ? [...selected, ...names.filter(name => !selectedSet.has(name))]
          : selected.filter(name => !changed.has(name)))
      }
      const locked = saving || Boolean(busy)
      const close = () => { if (!locked) { setMore(false); setConfirmAction(null); setOpen(false) } }
      const closeConfirm = () => { if (!locked) setConfirmAction(null) }
      const run = async (kind, body, describe) => {
        if (!ready || locked) return
        setBusy(kind)
        setError(undefined)
        setNotice(undefined)
        try {
          setNotice(describe(await act(body)))
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : String(cause))
        } finally {
          setBusy(undefined)
        }
      }
      const saveDefaults = () => run('defaults', { action: 'save-defaults', tools: [...selected] }, () => t('defaultsSaved'))
      const resetDefaults = () => run('defaults', { action: 'save-defaults', tools: null }, () => t('defaultsReset'))
      const refreshMcp = () => run('mcp', { action: 'refresh-mcp' }, result => mcpSummary(result?.servers ?? [], t))
      const canSave = ready && !failed && !missing && !locked
      const runConfirmed = async () => {
        const action = confirmAction
        if (!action || !ready || locked || (action === 'saveDefaults' && !canSave)) return
        if (action === 'saveDefaults') await saveDefaults()
        else if (action === 'resetDefaults') await resetDefaults()
        else if (action === 'refreshMcp') await refreshMcp()
        setConfirmAction(null)
      }
      const extraActions = h(Menu, {
        open: more, onClose: () => setMore(false), portal: true, align: 'end', autoFocus: true,
        anchor: h(Button, {
          variant: 'ghost', size: 'sm', disabled: locked, 'aria-label': t('more'),
          'aria-expanded': more, 'aria-haspopup': 'menu', onClick: () => setMore(value => !value),
        }, h(IconEllipsisOutlineRegular, { size: 16 })),
        items: [
          { id: 'defaults', label: t('defaults'), disabled: matchesDefaults },
          { id: 'saveDefaults', label: t('saveDefaults'), disabled: !canSave },
          ...(catalog?.customDefaults ? [{ id: 'resetDefaults', label: t('resetDefaults'), danger: true }] : []),
          { type: 'separator', id: 'divider' },
          { id: 'refreshMcp', label: t('refreshMcp') },
        ],
        onSelect: id => {
          setMore(false)
          if (id === 'defaults') setDraft([...catalog.defaults])
          else setConfirmAction(id)
        },
      })
      const commit = async () => {
        if (!canSave) return
        setSaving(true)
        setError(undefined)
        try {
          const refusal = await save([...selected])
          if (refusal) setError(refusal)
          else setOpen(false)
        } catch (cause) {
          setError(cause instanceof Error ? cause.message : String(cause))
        } finally {
          setSaving(false)
        }
      }
      const renderSimpleRow = section => {
        const count = section.tools.filter(tool => selectedSet.has(tool.name)).length
        return h(SectionCheckbox, {
          key: section.id, rows: section.tools, selected: selectedSet, disabled: locked, onChange: setMany,
          label: h(React.Fragment, null,
            h('span', { className: 'pi-tools-section-family', 'aria-hidden': true }, t(section.family)),
            h('span', { className: 'pi-tools-section-label', title: section.label }, section.label),
            h('span', { className: 'pi-tools-section-count' }, t('sectionCount', { selected: count, total: section.tools.length }))),
        })
      }
      const changeLabel = name => PI_CALL_LABEL_KEYS.has(name) ? toolLabel(name) : name
      const selectedCount = tools.filter(tool => selectedSet.has(tool.name)).length
      const status = [t('selectedCount', { selected: selectedCount, total: tools.length }),
        filtering ? t('matchCount', { count: matchCount }) : ''].filter(Boolean).join(' · ')
      const renderSection = (section, index) => {
        const isFolded = folded(section)
        const headId = `${uid}-head-${index}`
        const bodyId = `${uid}-body-${index}`
        const count = section.tools.filter(tool => selectedSet.has(tool.name)).length
        const partial = filtering && section.rows.length !== section.tools.length
        return h('section', { key: section.id, className: 'pi-tools-section', 'aria-labelledby': headId },
          h('div', { className: 'pi-tools-section-head' },
            h(SectionCheckbox, {
              rows: section.rows, selected: selectedSet, disabled: locked, onChange: setMany,
              labels: partial
                ? { select: t('selectMatches', { count: section.rows.length, section: section.label }),
                    clear: t('clearMatches', { count: section.rows.length, section: section.label }) }
                : { select: t('selectSection', { section: section.label }), clear: t('clearSection', { section: section.label }) },
            }),
            h('button', {
              type: 'button', id: headId, className: 'pi-tools-section-toggle',
              'aria-expanded': !isFolded, 'aria-controls': bodyId, disabled: filtering,
              'aria-label': t('sectionToggle', { section: section.label, selected: count, total: section.tools.length }),
              title: filtering ? t('filterExpanded') : section.label,
              onClick: () => setCollapsed(state => ({ ...state, [section.id]: !isFolded })),
            },
            h(IconChevronRightOutlineRegular, { size: 14, className: 'pi-tools-section-chevron', 'aria-hidden': true }),
            h('span', { className: 'pi-tools-section-family', 'aria-hidden': true }, t(section.family)),
            h('span', { className: 'pi-tools-section-label', 'aria-hidden': true, title: filtering ? undefined : section.label }, section.label),
            h('span', { className: 'pi-tools-section-count', 'aria-hidden': true },
              t('sectionCount', { selected: count, total: section.tools.length })))),
          h('ul', { id: bodyId, className: 'pi-tools-section-list', hidden: isFolded },
            isFolded ? null : section.rows.map(tool => h('li', { key: tool.name, className: 'pi-tools-option' },
              h(Checkbox, {
                className: 'pi-tools-option-label',
                checked: selectedSet.has(tool.name),
                disabled: locked,
                onChange: checked => setMany([tool.name], checked),
                label: h('span', { className: 'pi-tools-option-text' },
                  h('span', { className: 'pi-tools-option-name', title: tool.name }, toolLabel(tool.name),
                    defaults.has(tool.name) ? null : h('span', { className: 'pi-tools-option-tag' }, t('optInTag'))),
                  tool.group !== 'pi' && tool.description ? h('span', { className: 'pi-tools-option-description', title: tool.description },
                    tool.description) : null),
              })))))
      }
      const triggerLabel = failed || missing ? t('checkTools') : customLabel
      const triggerButton = h(Button, { variant: 'ghost', 'aria-label': triggerLabel, onClick: () => {
        setDraft(undefined); setQuery(''); setSelectedOnly(false); setError(undefined); setNotice(undefined); setConfirmAction(null); setOpen(true); void reload()
      } }, failed || missing ? t('checkTools') : t('tools'), customized
        ? h('span', { className: 'pi-tools-trigger-count', 'aria-hidden': true }, `${activeCount}/${tools.length}`) : null)
      const defaultAdded = open && confirmAction === 'saveDefaults' && ready
        ? tools.filter(tool => selectedSet.has(tool.name) && !defaults.has(tool.name)).map(tool => tool.name)
        : []
      const defaultRemoved = open && confirmAction === 'saveDefaults' && ready
        ? tools.filter(tool => !selectedSet.has(tool.name) && defaults.has(tool.name)).map(tool => tool.name)
        : []
      const confirmSpec = open && confirmAction === 'saveDefaults'
        ? { title: t('saveDefaultsTitle'), description: t('saveDefaultsDesc', { selected: selectedCount, total: tools.length }), confirmLabel: t('saveDefaults'), destructive: false }
        : open && confirmAction === 'resetDefaults'
          ? { title: t('resetDefaultsTitle'), description: t('resetDefaultsDesc'), confirmLabel: t('resetDefaults'), destructive: true }
          : open && confirmAction === 'refreshMcp'
            ? { title: t('refreshMcpTitle'), description: t('refreshMcpDesc'), confirmLabel: t(busy === 'mcp' ? 'refreshingMcp' : 'refreshMcp'), destructive: true }
            : null
      return h(React.Fragment, null,
        h(Tooltip, { label: missing ? t(needsScript ? 'noGateway' : 'needSearch') : failed ? t('unavailable') : triggerLabel ?? t('tools'),
          side: 'top', delayMs: 400, disabled: open || !triggerLabel, portal: true }, triggerButton),
        h(Modal, {
          open, onClose: close, title: t('chooseTools'), closeLabel: t('cancel'),
          description: t('toolsHint'), className: 'pi-tools-picker', contentClassName: 'pi-tools-picker-content',
          footer: h(React.Fragment, null,
            h(Button, { variant: 'ghost', onClick: close, disabled: locked }, t('cancel')),
            h(Button, { variant: 'primary', onClick: commit, disabled: !canSave },
              t(saving ? 'saving' : 'save'))),
        },
        failed ? h('div', { role: 'alert', className: 'pi-tools-error' }, t('unavailable'),
          h(Button, { variant: 'ghost', size: 'sm', disabled: locked, onClick: () => void reload() }, t('retry'))) : null,
        ready ? h(React.Fragment, null,
          !simple ? h('div', { className: 'pi-tools-options-toolbar' },
            h(Input, { type: 'search', className: 'pi-tools-options-filter', value: query,
              icon: h(IconSearchOutlineRegular, { size: 16 }),
              'aria-label': t('searchTools'), placeholder: t('searchTools'), 'data-modal-autofocus': true,
              onChange: event => setQuery(event.target.value) }),
            h(Checkbox, { label: t('selectedOnly'), checked: selectedOnly, disabled: locked, onChange: setSelectedOnly }))
            : h('p', { className: 'pi-tools-simple-hint' }, t('simpleHint')),
          h('div', { className: 'pi-tools-options-actions' },
            h(Button, { variant: 'ghost', size: 'sm', disabled: locked,
              onClick: () => { setQuery(''); setSelectedOnly(false); setView(simple ? 'detailed' : 'simple') } }, t(simple ? 'showDetails' : 'showSimple')),
            !simple ? h(React.Fragment, null,
              h(Button, { variant: 'ghost', size: 'sm', disabled: locked || !matchCount,
                onClick: () => setMany(shownNames(), true) }, t('all')),
              h(Button, { variant: 'ghost', size: 'sm', disabled: locked || !matchCount,
                onClick: () => setMany(shownNames(), false) }, t('none')),
              !filtering && sections.length > 1 ? h(Button, { variant: 'ghost', size: 'sm', disabled: locked,
                onClick: () => setCollapsed(Object.fromEntries(sections.map(section => [section.id, !anyFolded]))) },
              t(anyFolded ? 'expandAll' : 'collapseAll')) : null) : null,
            extraActions,
            h('span', { className: 'pi-tools-options-count', role: 'status' }, busy === 'mcp' ? t('refreshingMcp') : status)),
          missing ? h('div', { role: 'alert', className: 'pi-tools-options-warning' }, t(needsScript ? 'noGateway' : 'needSearch'),
            h(Button, { variant: 'ghost', size: 'sm', disabled: locked, onClick: () => setMany([required], true) },
              t(needsScript ? 'enableScript' : 'enableSearch'))) : null,
          h('div', { className: 'pi-tools-options-list' },
            shown.length ? shown.map(simple ? renderSimpleRow : renderSection) : h('p', { className: 'pi-tools-options-empty' }, t('noMatches'))))
          : h('p', { role: 'status' }, t('unavailable')),
        notice ? h('p', { role: 'status', className: 'pi-tools-notice' }, notice) : null,
        error ? h('p', { role: 'alert', className: 'pi-tools-error' }, error) : null),
        confirmSpec ? h(Modal, {
          open: true,
          onClose: closeConfirm,
          title: confirmSpec.title,
          description: confirmSpec.description,
          closeLabel: t('close'),
          tone: 'warning',
          backdropBlur: false,
          className: 'pi-tools-confirm',
          footer: h(React.Fragment, null,
            h(Button, { variant: 'outline', disabled: locked, 'data-modal-autofocus': true, onClick: closeConfirm }, t('cancel')),
            h(Button, {
              variant: 'primary',
              className: confirmSpec.destructive ? 'pi-tools-danger-fill' : undefined,
              disabled: confirmAction === 'saveDefaults' ? !canSave : !ready || locked,
              'aria-busy': locked || undefined,
              onClick: () => void runConfirmed(),
            }, confirmSpec.confirmLabel)),
        },
        confirmAction === 'saveDefaults'
          ? h('div', { className: 'pi-tools-default-diff' },
            defaultAdded.length === 0 && defaultRemoved.length === 0
              ? h('p', { className: 'pi-tools-default-same' }, t('saveDefaultsNoDiff'))
              : h(React.Fragment, null,
                defaultAdded.length > 0 ? h('div', { className: 'pi-tools-default-group' },
                  h('span', { className: 'pi-tools-default-head is-add' }, t('saveDefaultsAdded', { count: defaultAdded.length })),
                  h('div', { className: 'pi-tools-default-chips' },
                    defaultAdded.map(name => h('span', { key: name, className: 'pi-tools-default-chip is-add' }, `+${changeLabel(name)}`)))) : null,
                defaultRemoved.length > 0 ? h('div', { className: 'pi-tools-default-group' },
                  h('span', { className: 'pi-tools-default-head is-del' }, t('saveDefaultsRemoved', { count: defaultRemoved.length })),
                  h('div', { className: 'pi-tools-default-chips' },
                    defaultRemoved.map(name => h('span', { key: name, className: 'pi-tools-default-chip is-del' }, `-${changeLabel(name)}`)))) : null))
          : null) : null)
    }

    let ctxModal = { open: false, id: '', Comp: null }
    let ctxLoading = false
    const ctxSubs = new Set()
    const subCtx = fn => (ctxSubs.add(fn), () => ctxSubs.delete(fn))
    const emitCtx = next => {
      ctxModal = next
      for (const fn of ctxSubs) fn()
    }
    const openCtx = id => {
      let Comp = ctxModal.Comp
      if (!Comp && typeof require.syncChunk === 'function') {
        try { Comp = require.syncChunk('./client.context.js')?.createContextView?.() ?? null } catch {}
      }
      emitCtx({ open: true, id, Comp })
      if (!Comp && !ctxLoading && typeof require.async === 'function') {
        ctxLoading = true
        require.async('./client.context.js').then(mod => {
          const built = mod?.createContextView?.() ?? null
          if (built) emitCtx({ ...ctxModal, Comp: built })
        }).catch(() => {}).finally(() => { ctxLoading = false })
      }
    }

    function ContextHost({ lang }) {
      const s = React.useSyncExternalStore(subCtx, () => ctxModal)
      return s.open && s.Comp
        ? h(s.Comp, { open: true, sessionId: s.id, lang, onClose: () => emitCtx({ ...ctxModal, open: false }) })
        : null
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }))
        ctx.slots.inject('conversation.hero.options', () => ctx.slots.register({
          name: 'conversation.hero.options', id: 'pi-tools', locale: NS,
          inject: sessionId => ({ sessionId }),
        }, PiToolOptions))
        const subLoc = typeof ctx.locale.subscribe === 'function' ? fn => ctx.locale.subscribe(fn) : () => () => {}
        const snapLoc = typeof ctx.locale.getSnapshot === 'function' ? () => ctx.locale.getSnapshot() : () => 'en'
        ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock', id: 'pi-tools-context', order: 99, locale: NS,
        }, function BoundContextHost() {
          return h(ContextHost, { lang: resolveLang(React.useSyncExternalStore(subLoc, snapLoc)) })
        }))
        ctx.inject?.(['commandUi'], scope => {
          scope.effect(() => {
            const spec = {
              label: () => ctx.locale.bind(NS)('contextCmd'),
              description: () => ctx.locale.bind(NS)('contextCmdDesc'),
              icon: IconBrowseOutlineRegular,
              available: s => Boolean(s?.sessionId),
              ui: { kind: 'action', run: s => openCtx(s.sessionId) },
            }
            try { return scope.commandUi.register({ name: 'context', ...spec }) } catch (e) {
              if (!String(e?.message ?? e).includes('duplicate contribution')) throw e
              return scope.commandUi.register({ name: 'pi-context', ...spec })
            }
          })
        })
        ctx.slots.inject('tool.call.toolview', function* () {
          const boundCt = ctx.locale.bind('conversation')
          const boundPiT = ctx.locale.bind(NS)
          const subscribeLocale = typeof ctx.locale.subscribe === 'function'
            ? fn => ctx.locale.subscribe(fn)
            : () => () => {}
          const localeSnapshot = typeof ctx.locale.getSnapshot === 'function'
            ? () => ctx.locale.getSnapshot()
            : () => 'en'

          function BoundPiToolView(props) {
            const localeSnap = React.useSyncExternalStore(subscribeLocale, localeSnapshot)
            const localeRev = localeSnap?.revision ?? localeSnap
            const ct = React.useMemo(() => {
              const fn = typeof props.ct === 'function' ? props.ct : boundCt
              return (key, params) => fn(key, params)
            }, [props.ct, localeRev])
            const t = React.useMemo(() => {
              if (typeof props.t === 'function') return props.t
              return (key, params) => boundPiT(key, params)
            }, [props.t, localeRev])
            const nativeBound = React.useMemo(() => {
              if (!props.nativeBase) return null
              const baseLocale = props.nativeBaseLocale ?? 'conversation'
              const boundBaseT = ctx.locale.bind(baseLocale)
              return {
                nativeBase: props.nativeBase,
                nativeProps: {
                  ...props.nativeProps,
                  t: (key, params) => boundBaseT(key, params),
                },
              }
            }, [props.nativeBase, props.nativeBaseLocale, props.nativeProps, localeRev])
            const fallbackBase = !props.nativeBase && WRAPPED_KEYS.includes(props.toolName)
              ? ctx.slots.entries('tool.call.toolview').find(entry =>
                entry.options.key === props.toolName && (entry.options.priority ?? 0) >= 0)
              : undefined
            const fallbackInjected = React.useMemo(() => {
              if (!fallbackBase) return undefined
              const injectFn = fallbackBase.inject ?? fallbackBase.options?.inject
              const injected = typeof injectFn === 'function' ? injectFn(props.sessionId) : undefined
              return injected && typeof injected === 'object' ? injected : undefined
            }, [fallbackBase, props.sessionId])
            const fallbackNative = React.useMemo(() => {
              if (!fallbackBase) return null
              const baseLocale = fallbackBase.locale ?? fallbackBase.options?.locale ?? 'conversation'
              const boundBaseT = ctx.locale.bind(baseLocale)
              return {
                nativeBase: fallbackBase.component,
                nativeProps: {
                  ...fallbackInjected,
                  t: (key, params) => boundBaseT(key, params),
                },
              }
            }, [fallbackBase, fallbackInjected, localeRev])
            const lang = resolveLang(localeSnap)
            return h(PiToolView, { ...props, ...(nativeBound ?? fallbackNative ?? undefined), t, ct, lang })
          }

          for (const key of DIRECT_KEYS) {
            yield ctx.slots.register({
              name: 'tool.call.toolview', key, locale: NS,
              inject: () => ({ ct: boundCt }),
            }, BoundPiToolView)
          }
          // external: DSH stock toolviews expect native tool meta shapes; priority -1 handles Pi calls and delegates others
          for (const key of WRAPPED_KEYS) {
            yield ctx.slots.register({
              name: 'tool.call.toolview', key, priority: -1, locale: NS,
              inject: sessionId => {
                const base = ctx.slots.entries('tool.call.toolview').find(entry =>
                  entry.options.key === key && (entry.options.priority ?? 0) >= 0)
                return {
                  ct: boundCt,
                  ...(base ? {
                    nativeBase: base.component,
                    nativeBaseLocale: base.locale ?? 'conversation',
                    nativeProps: { ...base.inject?.(sessionId) },
                  } : {}),
                }
              },
            }, BoundPiToolView)
          }
        })
      },
      _internal: {
        isPiCall, parseJson, rowState, duration, callSummary, pathLabel, dshFsPathLabel,
        parseDshFsEnvelopes, formatDshFsCommit, formatDshFsError, streamingKb, PiRow, PiToolView, DIRECT_KEYS, WRAPPED_KEYS,
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.pi-tools-card{display:flex;flex-direction:column;min-width:0}
.pi-tools-row{min-width:0}
.pi-tools-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.pi-tools-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}
.pi-tools-file{flex:0 1 auto;min-width:0;max-width:100%;margin:0;padding:0;border:0;background:transparent;color:inherit;font:inherit;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px));cursor:pointer;text-align:left;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;text-decoration:underline dotted;text-decoration-color:currentColor;text-decoration-thickness:1px;text-underline-offset:3px}
.pi-tools-file:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px;border-radius:var(--dsw-radius-xs,4px)}
.pi-tools-summary{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.pi-tools-commit-tag{flex:0 1 auto;min-width:0;max-width:180px;margin-left:6px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-variant-numeric:tabular-nums}
.pi-tools-suffix{flex:none;margin-left:4px;white-space:nowrap;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px));font-variant-numeric:tabular-nums}
.pi-tools-diff-stat{margin-left:10px;font-family:var(--ds-font-family-code);font-size:calc(var(--dsh-content-font-size-secondary,13px) - 2px);transform:translateY(.5px)}
.pi-tools-row[aria-expanded=true] .pi-tools-diff-added{color:var(--dsw-alias-state-success-primary)}
.pi-tools-row[aria-expanded=true] .pi-tools-diff-removed{color:var(--dsw-alias-state-error-primary)}
@media(hover:hover){.pi-tools-row:hover .pi-tools-diff-added{color:var(--dsw-alias-state-success-primary)}.pi-tools-row:hover .pi-tools-diff-removed{color:var(--dsw-alias-state-error-primary)}}
.pi-tools-error{color:var(--dsw-alias-state-error-primary)}
.pi-tools-stopped{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.pi-tools-body{display:flex;flex-direction:column;min-width:0}
.pi-tools-block.pi-tools-block,.pi-tools-block.pi-tools-block:not(:last-child){margin:4px 0 4px 4px}
.pi-tools-terminal{margin:4px 0 4px 4px;--dsl-terminal-font:var(--dsw-font-markdown-code-block-small);--dsl-terminal-line-height:18px;--dsl-terminal-output-max-height:224px;--dsl-terminal-command-whitespace:pre-wrap;border:.5px solid var(--dsw-alias-border-l1)}
.pi-tools-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}
.pi-tools-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto;overscroll-behavior:contain}
.pi-tools-io-sec::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-sm)}
.pi-tools-io-sec::-webkit-scrollbar-track{margin:6px 0}
.pi-tools-io-div{grid-column:1/-1;height:.5px;background:var(--dsw-alias-border-l2)}
.pi-tools-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}
.pi-tools-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}
.pi-tools-io-text[data-error]{color:var(--dsw-alias-state-error-primary)}
.pi-tools-loaded{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 4px 4px;padding:0;list-style:none}
.pi-tools-note{margin:4px 0 4px 4px;font:var(--dsw-font-xs-13);overflow-wrap:anywhere;color:var(--dsw-alias-label-tertiary)}
.pi-tools-proposed{display:flex;flex-direction:column;min-width:0}
.pi-tools-proposed-toggle{display:inline-flex;align-items:center;gap:4px;align-self:flex-start;margin:4px 0 0 4px;padding:2px 6px;border:0;border-radius:var(--dsw-radius-xs,4px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;line-height:18px;cursor:pointer}
.pi-tools-proposed-toggle:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.pi-tools-proposed-chev{flex:none;transition:transform 120ms ease}
.pi-tools-proposed-chev.is-open{transform:rotate(90deg)}
.pi-tools-default-diff{display:flex;flex-direction:column;gap:8px;max-height:220px;overflow-y:auto;overscroll-behavior:contain;padding:10px 12px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,10px);background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-card-fill))}
.pi-tools-default-same{margin:0;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.pi-tools-default-group{display:flex;flex-direction:column;gap:5px}
.pi-tools-default-head{font-size:11px;font-weight:600;line-height:16px}
.pi-tools-default-head.is-add{color:var(--dsw-alias-state-success-primary)}
.pi-tools-default-head.is-del{color:var(--dsw-alias-state-error-primary)}
.pi-tools-default-chips{display:flex;flex-wrap:wrap;gap:4px}
.pi-tools-default-chip{padding:1px 6px;border-radius:var(--dsw-radius-xs,4px);border:.5px solid var(--dsw-alias-border-l2);font:11px/16px var(--ds-font-family-code,monospace);overflow-wrap:anywhere}
.pi-tools-default-chip.is-add{color:var(--dsw-alias-state-success-primary)}
.pi-tools-default-chip.is-del{color:var(--dsw-alias-state-error-primary)}
.pi-tools-trigger-count{margin-left:6px;padding:0 5px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-interactive-bg-active,var(--dsw-alias-interactive-bg-hover));color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums}
[role="presentation"]:has(>.pi-tools-picker){padding-bottom:max(24px,var(--dsh-frame-overlay-top,24px),env(safe-area-inset-bottom,0px))}
.pi-tools-picker.pi-tools-picker{width:min(720px,100%);max-height:100%}
.pi-tools-confirm.pi-tools-confirm{width:min(440px,100%)}
.pi-tools-danger-fill.pi-tools-danger-fill{--dsw-alias-button-primary-fill:var(--dsw-alias-state-error-primary);--dsw-alias-button-primary-hover:var(--dsw-alias-state-error-primary);--dsw-alias-label-primary-foreground:var(--dsw-alias-label-on-color,#fff);color:var(--dsw-alias-label-on-color,#fff)}
.pi-tools-picker-content{min-height:0;overflow-y:auto;overscroll-behavior:contain}
.pi-tools-picker .pi-tools-error{margin:10px 0 0;font-size:13px}
.pi-tools-picker .pi-tools-notice{margin:10px 0 0;font-size:13px;color:var(--dsw-alias-label-secondary)}
.pi-tools-options-toolbar{display:flex;gap:8px 14px;align-items:center;flex-wrap:wrap}
.pi-tools-options-filter{flex:1 1 260px;min-width:0}
.pi-tools-options-actions{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:10px 0}
.pi-tools-options-count{margin-left:auto;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.pi-tools-options-warning{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin:0 0 10px;padding:8px 10px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-state-warn-tertiary);color:var(--dsw-alias-state-warn-label);font-size:12px;line-height:18px}
.pi-tools-options-list{max-height:min(52dvh,520px);overflow:auto;overscroll-behavior:contain;border:0.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-md,12px)}
.pi-tools-options-empty{margin:0;padding:16px 12px;font-size:13px;color:var(--dsw-alias-label-secondary)}
.pi-tools-section+.pi-tools-section{border-top:0.5px solid var(--dsw-alias-border-l3)}
.pi-tools-section-head{position:sticky;top:0;z-index:1;display:flex;align-items:center;gap:8px;padding:0 12px;background:var(--dsw-alias-bg-layer-2)}
.pi-tools-check-wrap.pi-tools-check-wrap{flex:none;gap:0;justify-content:center}
.pi-tools-section-toggle:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:2px;border-radius:4px}
.pi-tools-section-toggle{flex:1;min-width:0;display:flex;align-items:center;gap:8px;min-height:40px;padding:0;border:0;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:13px;line-height:20px;font-weight:500;text-align:left;cursor:pointer}
.pi-tools-section-toggle:disabled{cursor:default}
.pi-tools-section-chevron{flex:none;color:var(--dsw-alias-label-tertiary);transition:transform var(--ds-transition-duration,150ms) var(--ds-ease-in-out,ease)}
.pi-tools-section-toggle[aria-expanded=true] .pi-tools-section-chevron{transform:rotate(90deg)}
.pi-tools-section-toggle:disabled .pi-tools-section-chevron{opacity:.4}
.pi-tools-section-family{flex:none;min-width:36px;padding:0 6px;box-sizing:border-box;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:18px;text-align:center}
.pi-tools-section-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pi-tools-section-count{margin-left:auto;flex:none;font-size:12px;font-weight:400;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums}
.pi-tools-simple-row.pi-tools-simple-row{display:flex;align-items:center;gap:8px;min-height:40px;padding:0 12px;font-size:13px}
.pi-tools-simple-row>span:last-child{display:flex;align-items:center;gap:8px;flex:1;min-width:0}
.pi-tools-simple-row+.pi-tools-simple-row{border-top:0.5px solid var(--dsw-alias-border-l3)}
.pi-tools-simple-hint{margin:0 0 10px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.pi-tools-section-list{list-style:none;margin:0;padding:0 0 6px}
.pi-tools-option-label.pi-tools-option-label{display:flex;width:100%;box-sizing:border-box;gap:10px;align-items:flex-start;padding:6px 12px 6px 36px;cursor:pointer}
.pi-tools-option-label>span:first-child{margin-top:2px}
.pi-tools-option-label>span:last-child{flex:1;min-width:0}
.pi-tools-option-text{min-width:0;display:flex;flex-direction:column;gap:2px}
.pi-tools-option-name{display:flex;gap:6px;align-items:center;flex-wrap:wrap;color:var(--dsw-alias-label-primary);font:13px/20px var(--ds-font-family-code,monospace);overflow-wrap:anywhere}
.pi-tools-option-tag{padding:0 5px;border:0.5px solid var(--dsw-alias-border-l4);border-radius:var(--dsw-radius-xs,4px);color:var(--dsw-alias-label-tertiary);font:11px/16px var(--dsw-font-family,inherit)}
.pi-tools-option-description{font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
@media(hover:hover){.pi-tools-simple-row:hover,.pi-tools-option-label:hover,.pi-tools-proposed-toggle:hover{background:var(--dsw-alias-interactive-bg-hover)}}
@media(prefers-reduced-motion:reduce){.pi-tools-section-chevron,.pi-tools-proposed-chev{transition:none}}
@media(max-width:600px){.pi-tools-options-count{margin-left:0;flex-basis:100%}.pi-tools-option-label.pi-tools-option-label{padding-left:12px}.pi-tools-section-family{display:none}.pi-tools-options-list{max-height:min(46dvh,520px)}}
.pi-tools-card[data-pi-tool=codemode]{container-type:inline-size}
@container(max-width:460px){.pi-tools-card[data-pi-tool=codemode] .pi-tools-suffix{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}}
@media(pointer:coarse){.pi-tools-check-wrap{min-width:44px;min-height:44px;margin:0 0 0 -10px}.pi-tools-section-toggle,.pi-tools-simple-row.pi-tools-simple-row{min-height:44px}.pi-tools-option-label.pi-tools-option-label{min-height:44px;padding-top:8px;padding-bottom:8px}.pi-tools-options-filter input{font-size:16px}}
` },
    },
  }),
})
