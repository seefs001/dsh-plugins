window.__ModuleLoader__.load({
  id: 'dsh-pi-tools',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const {
      Button, CodeBlock, DiffBlock, DisclosureRow, ReadBlock, SearchBlock, Tag, TerminalBlock, TextShimmer, Tooltip,
      diffTotals, languageForPath,
      IconApiOutlineRegular, IconBrowseOutlineRegular, IconChevronRightOutlineRegular, IconCodeOutlineRegular,
      IconEditOutlineRegular, InspectButton, IconSearchOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const NS = 'pi-tools'
    const DIRECT_KEYS = ['codemode', 'tool_search', 'find', 'ls']
    const WRAPPED_KEYS = ['edit', 'write', 'read', 'grep', 'bash']
    const KILOBYTE = 1024
    const en = {
      tools: 'Tools', customTools: 'Tools: {selected} of {total} enabled (customized)',
      unavailable: 'Tool options are unavailable.',
      noGateway: 'To use the selected MCP tools, enable script execution. Tool search alone only finds them.',
      needSearch: 'Enable tool search or script execution to use the selected MCP tools.',
      checkTools: 'Check tools',
      loading: 'Loading tools…', retry: 'Retry', readAgain: 'Already read, unchanged',
      lineTooLong: 'This line is too long to display.', scriptOutput: 'Script and output',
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
      tools: '工具', customTools: '工具：已启用 {selected}/{total}（已自定义）',
      unavailable: '工具选项暂不可用。',
      noGateway: '请启用「运行脚本」来调用已选的 MCP 工具。「工具搜索」只能查找它们。',
      needSearch: '请启用「工具搜索」或「运行脚本」来调用已选的 MCP 工具。',
      checkTools: '检查工具选择',
      loading: '正在加载工具…', retry: '重试', readAgain: '已读取，内容未变化',
      lineTooLong: '此行过长，无法显示。', scriptOutput: '脚本与输出',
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
      const dshUriMatch = /^dshfs:\/\/(fs|ro|run)(?:\/(.*))?$/u.exec(norm)
      if (dshUriMatch) {
        const [, area, rest = ''] = dshUriMatch
        if (area === 'run' && (rest === 'scratch' || rest.startsWith('scratch/') || rest === 'view' || rest.startsWith('view/'))) {
          candidates.push(`/.dsh/run/_/${rest}`)
        } else {
          candidates.push(rest ? `/.dsh/${area}/${rest}` : `/.dsh/${area}`)
        }
      }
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
      const raw = typeof snap === 'string' ? snap : snap?.active ?? snap?.locale ?? snap?.lang ?? ''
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
        ? (typeof args.code === 'string' ? args.code : (expanded || !running ? (toolArgs?.text?.('code') ?? '') : ''))
        : ''
      const codePreview = toolName === 'codemode' && !steps && !calls.length && state !== 'stopped' && !(state === 'error' && visibleText)
        ? ((running && !expanded ? toolArgs?.textPrefix?.('code', 2000) : '') || codeInput || toolArgs?.textPrefix?.('code', 2000) || '')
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
        || codeInput || codePreview || toolArgs?.has?.('code') || queryInput || loaded.length || typeof details.diff === 'string' || visibleText,
      )
      const open = expanded && hasBody
      const fileContextProps = isFileTool
        ? getTriggerProps(() => ({ kind: 'file', value: { sessionId, path, ...(line ? { line } : {}) } }))
        : undefined

      const fileLabel = isFileTool && displayPathLabel(path, cwd, home, resolvedLang)
      const documentTitle = meta.documentTitle || (toolName === 'read' && /(?:\/\.dsh|dshfs:\/)\/fs\/board\/tasks\//.test(path)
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

    let pickerCompCache = null
    let pickerLoadPromise = null
    function loadPickerView() {
      if (pickerCompCache) return Promise.resolve(pickerCompCache)
      if (typeof require.syncChunk === 'function') {
        try {
          const built = require.syncChunk('./client.picker.js')?.createPickerView?.() ?? null
          if (built) {
            pickerCompCache = built
            return Promise.resolve(built)
          }
        } catch {}
      }
      if (!pickerLoadPromise && typeof require.async === 'function') {
        pickerLoadPromise = require.async('./client.picker.js')
          .then(mod => {
            const built = mod?.createPickerView?.() ?? null
            if (built) pickerCompCache = built
            return built
          })
          .catch(() => null)
          .finally(() => { pickerLoadPromise = null })
      }
      return pickerLoadPromise ?? Promise.resolve(null)
    }

    function SessionOptions({ sessionId, t }) {
      const [state, setState] = React.useState({ status: 'loading' })
      const [open, setOpen] = React.useState(false)
      const [PickerComp, setPickerComp] = React.useState(() => pickerCompCache)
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
      React.useEffect(() => {
        if (!open || PickerComp) return undefined
        let alive = true
        void loadPickerView().then(comp => {
          if (alive && comp) setPickerComp(() => comp)
        })
        return () => { alive = false }
      }, [open, PickerComp])
      const toolsIcon = h('svg', {
        width: 14,
        height: 14,
        viewBox: '0 0 16 16',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.2,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
      h('line', { x1: 2.5, y1: 4.5, x2: 13.5, y2: 4.5 }),
      h('circle', { cx: 6, cy: 4.5, r: 1.5, fill: 'var(--dsw-alias-bg-base)' }),
      h('line', { x1: 2.5, y1: 11.5, x2: 13.5, y2: 11.5 }),
      h('circle', { cx: 10.5, cy: 11.5, r: 1.5, fill: 'var(--dsw-alias-bg-base)' }))
      const value = state.value
      if (!value) return state.status === 'failed'
        ? h(Button, { variant: 'ghost', size: 'sm', icon: toolsIcon, onClick: () => { setState({ status: 'loading' }); void load() } },
          t('unavailable'), ' ', t('retry'))
        : h(Button, { variant: 'ghost', size: 'sm', icon: toolsIcon, disabled: true, 'aria-busy': true }, t('loading'))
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
      const catalog = value.catalog
      const committed = value.tools
      const failed = state.status === 'failed'
      const ready = Array.isArray(catalog?.tools) && Array.isArray(catalog?.defaults)
      const tools = ready ? catalog.tools : []
      const defaults = new Set(ready ? catalog.defaults : [])
      const committedSet = Array.isArray(committed) ? new Set(committed) : null
      const customized = ready && committedSet !== null
        && (committedSet.size !== defaults.size || [...defaults].some(name => !committedSet.has(name)))
      const activeCount = customized ? tools.filter(tool => committedSet.has(tool.name)).length : 0
      const customLabel = customized ? t('customTools', { selected: activeCount, total: tools.length }) : undefined
      const selectedSet = new Set(committed ?? (ready ? catalog.defaults : []))
      const needsScript = catalog?.mcpExposure === 'codemode'
      const missing = ready && !selectedSet.has('codemode')
        && (needsScript || (catalog.mcpExposure === 'deferred' && !selectedSet.has('tool_search')))
        && tools.some(tool => tool.group === 'mcp' && selectedSet.has(tool.name))
      const triggerLabel = failed || missing ? t('checkTools') : customLabel
      const handleOpen = () => {
        setOpen(true)
        void load()
      }
      const triggerButton = h(Button, { variant: 'ghost', size: 'sm', icon: toolsIcon, 'aria-label': triggerLabel, onClick: handleOpen },
        failed || missing ? t('checkTools') : t('tools'),
        customized ? h('span', { className: 'pi-tools-trigger-count', 'aria-hidden': true }, `${activeCount}/${tools.length}`) : null)
      const tipLabel = missing ? t(needsScript ? 'noGateway' : 'needSearch') : failed ? t('unavailable') : triggerLabel ?? t('tools')
      return h(React.Fragment, null,
        Tooltip
          ? h(Tooltip, { label: tipLabel, side: 'top', delayMs: 400, disabled: open || !triggerLabel, portal: true }, triggerButton)
          : triggerButton,
        open && PickerComp
          ? h(PickerComp, {
              open,
              onClose: () => setOpen(false),
              catalog,
              committed,
              reload: load,
              failed,
              save,
              act,
              t,
              formatCallName,
            })
          : null)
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
        ctx.slots.inject('shell.overlay', () => ctx.slots.register({
          name: 'shell.overlay', id: 'pi-tools-context', order: 99, locale: NS,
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
.pi-tools-trigger-count{margin-left:6px;padding:0 5px;border-radius:999px;corner-shape:round;background:var(--dsw-alias-interactive-bg-active,var(--dsw-alias-interactive-bg-hover));color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums}
@media(hover:hover){.pi-tools-proposed-toggle:hover{background:var(--dsw-alias-interactive-bg-hover)}}
@media(prefers-reduced-motion:reduce){.pi-tools-proposed-chev{transition:none}}
.pi-tools-card[data-pi-tool=codemode]{container-type:inline-size}
@container(max-width:460px){.pi-tools-card[data-pi-tool=codemode] .pi-tools-suffix{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}}
` },
    },
  }),
})
