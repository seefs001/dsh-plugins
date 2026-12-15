window.__ModuleLoader__.load({
  id: 'dsh-tool-lens',
  factory(require) {
    const React = require('react')
    const {
      FileTypeIcon,
      IconBranchOutlineRegular,
      IconBrowseOutlineRegular,
      IconChecklistOutlineRegular,
      IconChevronDownOutlineRegular,
      IconChevronUpOutlineRegular,
      IconCordisPluginOutlineRegular,
      IconEditOutlineRegular,
      IconFolderOpenOutlineRegular,
      IconGlobeOutlineRegular,
      IconGoalOutlineRegular,
      IconHubOutlineRegular,
      IconLayersOutlineRegular,
      IconUsersOutlineRegular,
      Tooltip,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS = 'toolLens'
    const PRIORITY = -10
    const AUGMENT_PRIORITY = -20
    const MISSING_MS = 2400


    const svg = (viewBox, children, extra) => h('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox, fill: 'none', strokeWidth: 1, 'aria-hidden': true, ...extra }, ...children)
    const IconSidePanel = () => svg('0 0 16 16', [
      h('rect', { key: 1, x: 2, y: 3, width: 12, height: 10, rx: 2, stroke: 'currentColor', strokeWidth: 1.2 }),
      h('path', { key: 2, d: 'M10 3.6V12.4', stroke: 'currentColor', strokeWidth: 1.2 }),
    ])

    const firstLine = text => { const i = text.indexOf('\n'); return i === -1 ? text : text.slice(0, i) }
    function firstNonEmptyLine(text) {
      if (typeof text !== 'string') return ''
      for (const line of text.split(/\r?\n/u)) {
        const trimmed = line.trim()
        if (trimmed) return trimmed
      }
      return ''
    }
    function hasNonEmptyInput(block) {
      const { raw, args } = parseArgs(block)
      if (args !== null) return Object.keys(args).length > 0
      const trimmed = raw.trim()
      return trimmed !== '' && trimmed !== '{}'
    }

    function resultText(block) {
      if (!('kind' in block)) return null
      const parts = []
      for (const item of block.content ?? []) parts.push(item.type === 'text' ? item.text : JSON.stringify(item, null, 2))
      if (parts.length === 0 && block.error !== undefined) parts.push(`${block.error.name}: ${block.error.code}`)
      return parts.join('\n') || null
    }

    function callState(block) {
      if (!('kind' in block)) return 'running'
      if (block.error?.code === 'interrupted') return 'stopped'
      return block.isError ? 'error' : 'ok'
    }

    function parseArgs(block) {
      const raw = ('kind' in block ? block.call?.argsRaw : block.argsRaw) ?? ''
      try {
        const parsed = JSON.parse(raw)
        if (typeof parsed === 'object' && parsed !== null) return { raw, args: parsed }
      } catch {}
      return { raw, args: null }
    }

    const decodeEntities = text => text.replaceAll('&lt;', '<').replaceAll('&gt;', '>').replaceAll('&amp;', '&')

    function baseDirectory(output) {
      const m = /^Base directory for this skill: (.+)$/m.exec(output ?? '')
      return m === null ? undefined : decodeEntities(m[1].trim())
    }

    function createSkillResolver(ctx) {
      const catalogs = new Map()
      const catalog = sessionId => {
        let entry = catalogs.get(sessionId)
        if (entry !== undefined) return entry
        entry = ctx.remote.skills.list({ sessionId }, new AbortController().signal)
          .then(result => (result.ok ? result.value.skills : []), () => [])
        catalogs.set(sessionId, entry)
        entry.then(list => { if (list.length === 0 && catalogs.get(sessionId) === entry) catalogs.delete(sessionId) })
        return entry
      }
      const clear = () => catalogs.clear()
      return { catalog, clear }
    }

    function parseJsonObject(text) {
      if (typeof text !== 'string' || !text.trim()) return null
      try {
        const parsed = JSON.parse(text)
        return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null
      } catch {
        return null
      }
    }

    function isWebUrl(url) {
      if (typeof url !== 'string' || !URL.canParse(url)) return false
      const { protocol } = new URL(url)
      return protocol === 'https:' || protocol === 'http:'
    }

    function openExternalUrl(url) {
      if (!isWebUrl(url)) return
      if (typeof window !== 'undefined' && typeof window.open === 'function') {
        window.open(url, '_blank', 'noopener,noreferrer')
      }
    }

    function normalizeGitHubRepo(raw) {
      if (typeof raw !== 'string') return ''
      const trimmed = raw.trim()
      if (!trimmed) return ''
      const urlMatch = /^https?:\/\/[^/]+\/([^/]+\/[^/?#]+)/i.exec(trimmed)
      if (urlMatch) return urlMatch[1].replace(/\.git$/i, '')
      const parts = trimmed.replace(/^\/+/, '').replace(/\/+$/, '').split('/').filter(Boolean)
      if (parts.length === 3) return `${parts[1]}/${parts[2]}`
      return trimmed
    }

    function githubFetchSummary(args, payload, t) {
      const kind = typeof payload?.kind === 'string' ? payload.kind
        : typeof args?.kind === 'string' ? args.kind : ''
      const num = positiveInt(payload?.number ?? args?.number)
      const repoName = normalizeGitHubRepo(nonEmptyText(payload?.repo, args?.repo))
      let head = ''
      let includeRepo = true
      if (kind === 'pr') head = num ? `PR #${num}` : 'PR'
      else if (kind === 'issue') head = num ? `Issue #${num}` : 'Issue'
      else if (kind === 'checks') head = num ? `${t('githubFetch.checks')} #${num}` : t('githubFetch.checks')
      else if (kind === 'overview') head = t('githubFetch.overview')
      else if (kind === 'diff' || kind === 'reviews') {
        head = `${num ? `PR #${num}` : 'PR'} ${t(kind === 'diff' ? 'githubFetch.diff' : 'githubFetch.reviews')}`
      } else if (kind === 'log') {
        head = [num ? `PR #${num}` : '', t('githubFetch.log')].filter(Boolean).join(' ')
      } else if (kind === 'releases') {
        const tag = nonEmptyText(payload?.tag, payload?.release, args?.tag, args?.release)?.trim()
        head = tag ? `${t('githubFetch.release')} ${tag}` : t('githubFetch.releases')
      } else if (kind === 'tree' || kind === 'file') {
        const ref = nonEmptyText(payload?.ref, args?.ref)?.trim()
        const repoRef = repoName && ref ? `${repoName}@${ref}` : (repoName || (ref ? `@${ref}` : ''))
        const sub = (nonEmptyText(payload?.repoPath, payload?.filePath, payload?.subPath, args?.path, args?.filePath, args?.subPath) ?? '').trim().replace(/^\/+/, '')
        const loc = repoRef && sub ? `${repoRef}:${sub}` : (repoRef || sub)
        head = kind === 'tree'
          ? (loc ? `${loc} ${t('githubFetch.tree')}` : t('githubFetch.tree'))
          : (sub ? loc : (repoRef ? `${repoRef} ${t('githubFetch.file')}` : t('githubFetch.file')))
        includeRepo = false
      } else head = kind
      let title = ''
      if (kind === 'pr' || kind === 'issue') {
        title = firstNonEmptyLine(nonEmptyText(payload?.title, payload?.summary))
        for (const prefix of [repoName, head, num && `#${num}`]) {
          if (prefix && title.startsWith(prefix) && !/\w/.test(title[prefix.length] || '')) {
            title = title.slice(prefix.length).replace(/^[\s:·–-]+/u, '')
          }
        }
        const chars = Array.from(title)
        if (chars.length > 60) title = chars.slice(0, 59).join('') + '…'
      }
      return [head, includeRepo ? repoName : '', title].filter(Boolean).join(' · ')
    }

    function shortPaseoPath(raw, cwd, home) {
      if (typeof raw !== 'string' || !raw.trim()) return ''
      const norm = firstLine(raw).trim().replace(/\\/g, '/')
      for (const marker of ['/.dsh/fs/paseo/', '/.dsh/ro/paseo/']) {
        const idx = norm.indexOf(marker)
        if (idx >= 0) return norm.slice(idx + marker.length)
      }
      return displayPath(norm, cwd, home)
    }

    const PASEO_ACTION_KEYS = {
      status: 'status',
      check: 'check',
      pull: 'pull',
      validate: 'validate',
      apply: 'apply',
      dispatch: 'dispatch',
      'rotate-webhook-secret': 'rotate',
    }

    function paseoSyncSummary(args, payload, cwd, home, t) {
      const action = typeof payload?.action === 'string' ? payload.action
        : typeof args?.action === 'string' ? args.action : ''
      const actionLabel = action && Object.hasOwn(PASEO_ACTION_KEYS, action) ? t(`paseoSync.action.${PASEO_ACTION_KEYS[action]}`) : action
      const trigger = typeof payload?.trigger === 'string' && payload.trigger.trim()
        ? payload.trigger.trim()
        : typeof payload?.trigger?.name === 'string' && payload.trigger.name.trim()
          ? payload.trigger.name.trim()
          : typeof args?.trigger === 'string' && args.trigger.trim() ? args.trigger.trim() : ''
      const projectSlug = nonEmptyText(payload?.projectSlug, args?.projectSlug)?.trim() ?? ''
      const runId = nonEmptyText(payload?.runId, args?.runId)?.trim() ?? ''
      const explicitPath = nonEmptyText(args?.path, payload?.path)
      let target = ''
      if (action === 'validate' || action === 'apply') {
        target = (explicitPath ? shortPaseoPath(explicitPath, cwd, home) : '') || trigger || projectSlug
      } else if (action === 'dispatch') {
        target = [projectSlug, trigger].filter(Boolean).join('/')
      } else if (action === 'rotate-webhook-secret') {
        target = trigger || nonEmptyText(payload?.triggerId, args?.triggerId)?.trim() || projectSlug
      } else if (action === 'pull') {
        if (trigger) target = trigger
        else if (runId) target = runId
        else if (projectSlug) target = projectSlug
        else if (Array.isArray(payload?.pulled)) target = fill(t('paseoSync.pulledCount'), payload.pulled.length)
        else target = nonEmptyText(payload?.target, args?.target)?.trim() ?? ''
      } else if (action === 'status' || action === 'check') {
        if (typeof args?.query === 'string' && args.query.trim()) target = args.query.trim()
        else if (payload?.configured === false) target = t('paseoSync.unconfigured')
        else if (typeof payload?.summary?.triggers?.total === 'number') target = fill(t('paseoSync.triggersTotal'), payload.summary.triggers.total)
      }
      return [actionLabel, target].filter(Boolean).join(' · ')
    }

    function paseoOpenablePath(payload) {
      if (!payload || typeof payload !== 'object') return ''
      const primary = typeof payload.path === 'string' ? payload.path.trim() : ''
      const isDir = payload.kind === 'configuration'
        || payload.code === 'unsupported_remote_bundle_pull'
        || /(?:^|[\\/])\.paseo[\\/]?$/.test(primary)
      if (primary && !isDir) return primary
      if (typeof payload.statusPath === 'string' && payload.statusPath.trim()) return payload.statusPath.trim()
      if (Array.isArray(payload.paths)) {
        const first = payload.paths.find(item => typeof item === 'string' && item.trim() !== '')
        if (first) return first.trim()
      }
      return ''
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

    function parseDshFsCommits(block) {
      const text = resultText(block)
      if (typeof text !== 'string' || !text.includes('DSH_FS_COMMIT ')) return []
      const commits = []
      for (const line of text.split(/\r?\n/u)) {
        const trimmed = line.trim()
        let idx = -1
        let source = line
        if (trimmed.startsWith('DSH_FS_COMMIT ')) {
          idx = 0
          source = trimmed
        } else {
          const pos = line.indexOf('DSH_FS_COMMIT ')
          if (pos > 0 && /\s/u.test(line[pos - 1])) idx = pos
        }
        if (idx < 0) continue
        const raw = source.slice(idx + 'DSH_FS_COMMIT '.length).trim()
        const parsed = parseJsonObject(raw)
        if (parsed) commits.push(parsed)
      }
      return commits
    }

    const NATIVE_TITLE_KEYS = {
      read: 'read', write: 'write', edit: 'edit', apply_patch: 'applyPatch',
      document_render: 'officeRender', document_convert: 'officeConvert', document_recalculate: 'officeRecalculate',
      office_render: 'officeRender', office_convert: 'officeConvert', office_recalculate: 'officeRecalculate',
      bash: 'bash', pwsh: 'pwsh', grep: 'grep', glob: 'glob', web_search: 'webSearch', web_fetch: 'webFetch',
      subagent: 'subagent', subagent_fork: 'subagentFork', spawn_teammate: 'spawnTeammate',
      wait_agent: 'waitAgent', send_message: 'sendMessage', session_send_message: 'sendMessage',
      interrupt_agent: 'interruptAgent', list_agents: 'listAgents', list_subagent_models: 'listModels',
      job_list: 'listJobs', job_output: 'readJob', job_kill: 'killJob',
      terminal_open: 'openTerminal', terminal_read: 'readTerminal', terminal_list: 'listTerminals',
      terminal_signal: 'signalTerminal', terminal_close: 'closeTerminal',
      workflow: 'workflow', ralph: 'ralph', lsp: 'lsp',
      cordis_inspect: 'inspect', cordis_inspect_list: 'inspectProviders',
      cordis_inspect_query: 'queryRuntime', cordis_inspect_self: 'inspectPlugins',
      session_event_read: 'readEvent', session_event_search: 'searchEvents',
      session_event_trace: 'traceEvent', session_search: 'searchSessions', session_trace: 'traceSession',
      create_goal: 'createGoal', get_goal: 'getGoal', update_goal: 'updateGoal',
      schedule_create: 'createSchedule', schedule_list: 'listSchedules', schedule_view: 'viewSchedule',
      schedule_edit: 'editSchedule', schedule_delete: 'deleteSchedule', schedule_update: 'updateSchedule',
      team_task_create: 'createTeamTask', team_task_get: 'getTeamTask',
      team_task_update: 'updateTeamTask', team_task_list: 'listTeamTasks',
    }
    const NATIVE_KEYS = Object.keys(NATIVE_TITLE_KEYS)
    const FILE_INJECT_TOOLS = new Set(NATIVE_KEYS.slice(0, 10))
    const AUGMENTED = [...NATIVE_KEYS, 'ls', 'find', 'grok_search', 'openai_search', 'read_agent_result']

    const AGENT_TOOLS = new Set([
      'subagent', 'subagent_fork', 'list_subagent_models', 'spawn_teammate',
      'list_agents', 'send_message', 'session_send_message', 'interrupt_agent', 'wait_agent',
    ])

    const positiveInt = value => (typeof value === 'number' && Number.isInteger(value) && value >= 1 ? value : undefined)
    const nonEmptyText = (...values) => values.find(v => typeof v === 'string' && v.trim() !== '')

    function displayPath(rawPath, cwd, home) {
      if (typeof rawPath !== 'string') return ''
      const path = firstLine(rawPath).trim()
      if (!path) return ''
      const normPath = path.replace(/\\/g, '/')
      if (typeof cwd === 'string' && cwd) {
        const normCwd = cwd.replace(/\\/g, '/').replace(/\/+$/, '')
        if (normPath === normCwd) return '.'
        if (normCwd && normPath.startsWith(`${normCwd}/`)) return normPath.slice(normCwd.length + 1)
      }
      if (typeof home === 'string' && home) {
        const normHome = home.replace(/\\/g, '/').replace(/\/+$/, '')
        if (normPath === normHome) return '~'
        if (normHome && normPath.startsWith(`${normHome}/`)) return `~/${normPath.slice(normHome.length + 1)}`
      }
      return path
    }

    function patchTargetsSummary(patchText, cwd, home) {
      if (typeof patchText !== 'string' || !patchText) return ''
      const targets = []
      for (const line of patchText.split(/\r?\n/u)) {
        const header = /^\*\*\* (?:Update|Add|Delete) File:\s*(.+)$/u.exec(line)
        if (header) {
          targets.push({ label: displayPath(header[1].trim(), cwd, home) })
          continue
        }
        const move = /^\*\*\* Move to:\s*(.+)$/u.exec(line)
        if (move && targets.length > 0) {
          const prev = targets[targets.length - 1]
          prev.label = `${prev.label} → ${displayPath(move[1].trim(), cwd, home)}`
        }
      }
      return targets.map(item => item.label).filter(Boolean).join(', ')
    }

    function fallbackArgText(block, keys) {
      const view = block?.args
      if (!view || typeof view.text !== 'function') return undefined
      for (const key of keys) {
        const value = view.text(key)
        if (typeof value === 'string' && value.trim() !== '') return value
      }
      return undefined
    }

    function failedToolSummary(toolName, block, cwd, home) {
      const { args } = parseArgs(block)
      const obj = args && !Array.isArray(args) ? args : null
      if (toolName === 'read') {
        const rawPath = nonEmptyText(
          obj?.file_path, obj?.path, obj?.Path, obj?.AbsolutePath, obj?.filePath, obj?.TargetFile, obj?.target_file,
          fallbackArgText(block, ['file_path', 'path', 'Path', 'AbsolutePath', 'filePath']),
        )
        if (!rawPath) {
          const desc = nonEmptyText(obj?.description, fallbackArgText(block, ['description']))
          return desc ? firstLine(desc).trim() : ''
        }
        const base = displayPath(rawPath, cwd, home)
        const offset = positiveInt(obj?.offset ?? obj?.start_line ?? obj?.StartLine)
        const endLine = positiveInt(obj?.end_line ?? obj?.EndLine)
        const limit = positiveInt(obj?.limit)
        if (offset !== undefined && endLine !== undefined) return `${base}:${offset}-${endLine}`
        if (offset !== undefined && limit !== undefined) return limit === 1 ? `${base}:${offset}` : `${base}:${offset}-${offset + limit - 1}`
        if (offset !== undefined) return `${base}:${offset}`
        if (endLine !== undefined) return `${base}:1-${endLine}`
        return base
      }
      if (toolName === 'write' || toolName === 'edit' || toolName.startsWith('document_') || toolName.startsWith('office_')) {
        const rawPath = nonEmptyText(obj?.file_path, obj?.path, obj?.input_path, fallbackArgText(block, ['file_path', 'path', 'input_path']))
        return rawPath ? displayPath(rawPath, cwd, home) : ''
      }
      if (toolName === 'apply_patch') {
        const patch = nonEmptyText(obj?.input, fallbackArgText(block, ['input']))
        return patch ? patchTargetsSummary(patch, cwd, home) : ''
      }
      if (toolName === 'bash' || toolName === 'pwsh') {
        const text = nonEmptyText(obj?.description, obj?.command, fallbackArgText(block, ['description', 'command']))
        return text ? firstLine(text).trim() : ''
      }
      if (toolName === 'grep' || toolName === 'glob') {
        const pattern = nonEmptyText(obj?.pattern, obj?.query, fallbackArgText(block, ['pattern', 'query']))
        const dir = nonEmptyText(obj?.path, obj?.file_path, fallbackArgText(block, ['path', 'file_path']))
        return [pattern ? firstLine(pattern).trim() : '', dir ? displayPath(dir, cwd, home) : ''].filter(Boolean).join(' · ')
      }
      if (toolName === 'web_fetch') {
        const url = nonEmptyText(obj?.url, fallbackArgText(block, ['url']))
        return url ? firstLine(url).trim() : ''
      }
      if (toolName === 'web_search') {
        if (Array.isArray(obj?.queries)) {
          const queries = obj.queries.filter(q => typeof q === 'string' && q.trim() !== '').map(q => firstLine(q).trim())
          if (queries.length > 0) return queries.join(', ')
        }
        const query = nonEmptyText(obj?.query, fallbackArgText(block, ['query']))
        return query ? firstLine(query).trim() : ''
      }
      if (toolName === 'subagent' || toolName === 'subagent_fork') {
        const text = nonEmptyText(obj?.description, obj?.prompt, fallbackArgText(block, ['description', 'prompt']))
        return text ? firstLine(text).trim() : ''
      }
      if (AGENT_TOOLS.has(toolName)) {
        const text = nonEmptyText(obj?.name, obj?.agent, obj?.target, obj?.description, fallbackArgText(block, ['name', 'agent', 'target', 'description']))
        return text ? firstLine(text).trim() : ''
      }
      if (toolName === 'lsp') {
        const file = nonEmptyText(obj?.file_path, obj?.path, fallbackArgText(block, ['file_path', 'path']))
        const symbol = nonEmptyText(obj?.symbol, obj?.query, fallbackArgText(block, ['symbol', 'query']))
        const line = positiveInt(obj?.line)
        const loc = file ? `${displayPath(file, cwd, home)}${line ? `:${line}` : ''}` : ''
        return [loc, symbol ? firstLine(symbol).trim() : ''].filter(Boolean).join(' · ')
      }
      if (toolName === 'cordis_inspect' || toolName === 'cordis_inspect_query') {
        const q = toolName === 'cordis_inspect' ? obj?.query : obj
        if (!q || typeof q !== 'object') return ''
        const parts = []
        const head = [q.platform, q.provider, q.method].filter(v => typeof v === 'string' && v).join('.')
        if (head) parts.push(head)
        const inp = q.input && typeof q.input === 'object' ? q.input : null
        if (inp) {
          const target = nonEmptyText(inp.service, inp.event, inp.entry, inp.name, inp.root)
          if (target) parts.push(target)
          for (const k of ['prefix', 'filter']) if (typeof inp[k] === 'string' && inp[k].trim()) parts.push(`${k}=${inp[k].trim()}`)
          for (const k of ['offset', 'limit']) if (Number.isInteger(inp[k]) && inp[k] > 0) parts.push(`${k}=${inp[k]}`)
        }
        return parts.join(' · ')
      }
      if (!obj) {
        const fallback = fallbackArgText(block, ['description', 'title', 'name', 'file_path', 'path', 'query', 'pattern', 'command', 'url'])
        return fallback ? firstLine(fallback).trim() : ''
      }
      const pathKey = nonEmptyText(obj.file_path, obj.path)
      if (pathKey) return displayPath(pathKey, cwd, home)
      const picked = nonEmptyText(
        obj.description, obj.title, obj.name, obj.query, obj.pattern,
        obj.job_id, obj.terminal_id, obj.session_id, obj.schedule_id, obj.goal_id, obj.task_id, obj.id,
        obj.command, obj.url,
      )
      if (picked) return firstLine(picked).trim()
      for (const value of Object.values(obj)) {
        if (typeof value === 'string' && value.trim() !== '') return firstLine(value).trim()
      }
      return ''
    }

    const LIST_CAP = 50
    const MAX_LINE_JUMPS = 6
    const SPILL_MARK = ' Full formatted result stored at: '
    const CLAUDE_SPILL_MARK = 'full output saved to '

    const settledText = block => ('kind' in block ? resultText(block) : null)
    const metaOf = block => (typeof block.meta === 'object' && block.meta !== null && !Array.isArray(block.meta) ? block.meta : undefined)

    function spillPath(block) {
      const text = settledText(block)
      if (text === null) return undefined
      const at = text.lastIndexOf(SPILL_MARK)
      if (at >= 0) {
        const rest = text.slice(at + SPILL_MARK.length)
        const end = rest.indexOf('. ')
        const path = (end < 0 ? rest.replace(/\)\s*$/, '') : rest.slice(0, end)).trim()
        if (/^(?:\/|[A-Za-z]:[\\/])/.test(path)) return path
      }
      const claudeAt = text.lastIndexOf(CLAUDE_SPILL_MARK)
      if (claudeAt >= 0) {
        const rest = text.slice(claudeAt + CLAUDE_SPILL_MARK.length)
        const end = rest.search(/[\]\r\n]/u)
        const path = (end < 0 ? rest : rest.slice(0, end)).trim()
        if (/^(?:\/|[A-Za-z]:[\\/])/.test(path)) return path
      }
      return undefined
    }

    function subagentChild(toolName, block) {
      if (!('kind' in block) || block.isError) return undefined
      if (toolName === 'subagent' || toolName === 'subagent_fork') {
        const reference = metaOf(block)?.name ?? parseArgs(block).args?.name
        return typeof reference === 'string' && reference !== '' ? reference : undefined
      }
      if (toolName === 'spawn_teammate') {
        const reference = metaOf(block)?.name ?? parseArgs(block).args?.name
        return typeof reference === 'string' && reference !== '' ? reference : undefined
      }
      if (toolName !== 'send_message' && toolName !== 'interrupt_agent' && toolName !== 'wait_agent' && toolName !== 'read_agent_result') return undefined
      const reference = parseArgs(block).args?.agent ?? parseArgs(block).args?.name
      return typeof reference === 'string' && reference !== '' ? reference : undefined
    }

    function lookupSubagent(sessions, parent, reference) {
      if (reference === 'lead') return undefined
      let current = parent
      const visited = new Set()
      for (let address = sessions.subagentAddress?.(current); address; address = sessions.subagentAddress?.(current)) {
        if (visited.has(current)) return undefined
        visited.add(current)
        current = address.parentSessionId
      }
      const list = sessions.list.getSnapshot()
      let target
      for (const name of reference.split('/')) {
        const catalog = list.projectionsBySession?.[current]?.values?.subagentCatalog
          ?? list.byId?.[current]?.projectionValues?.subagentCatalog
        const entry = Array.isArray(catalog) && catalog.find(item => item?.name === name)
        if (!entry?.id) return { parentSessionId: current }
        target = { parentSessionId: current, childSessionId: entry.id, mode: entry.mode }
        if (entry.mode === 'external') break
        current = entry.id
      }
      return target
    }

    async function resolveSubagentAddress(sessions, parent, reference, refresh = false) {
      const refreshed = new Set()
      let target = lookupSubagent(sessions, parent, reference)
      while (target && (refresh || !target.childSessionId) && !refreshed.has(target.parentSessionId)) {
        refreshed.add(target.parentSessionId)
        await sessions.refreshProjections(target.parentSessionId)
        target = lookupSubagent(sessions, parent, reference)
        refresh = false
      }
      return target
    }

    function searchFiles(block) {
      if (!('kind' in block) || block.isError) return []
      const meta = metaOf(block)
      if (meta?.shape === 'paths' && Array.isArray(meta.paths)) {
        return meta.paths.filter(path => typeof path === 'string').map(path => ({ path }))
      }
      if (meta?.shape === 'matches' && Array.isArray(meta.files)) {
        return meta.files
          .filter(file => typeof file?.path === 'string')
          .map(file => {
            const lines = [...new Set((file.matches ?? [])
              .map(match => match?.lineNumber)
              .filter(line => Number.isInteger(line) && line > 0))]
            return { path: file.path, line: lines[0], lines, count: file.matches?.length }
          })
      }
      return []
    }

    function lspLocations(block) {
      if (!('kind' in block) || block.isError) return []
      const text = settledText(block)
      if (text === null) return []
      const byFile = new Map()
      const pattern = /(?:^|[\s([{"'])((?:\/[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)*|[A-Za-z]:[\\/][A-Za-z0-9._\\/-]+|[A-Za-z0-9._-]+(?:\/[A-Za-z0-9._-]+)+)\.[A-Za-z0-9]{1,8}):(\d+)(?::\d+)?/g
      for (const rawLine of text.split('\n')) {
        let match
        while ((match = pattern.exec(rawLine)) !== null) {
          const path = match[1]
          const line = Number(match[2])
          if (!Number.isInteger(line) || line <= 0) continue
          let entry = byFile.get(path)
          if (!entry) {
            entry = { path, line, lines: [] }
            byFile.set(path, entry)
          }
          if (!entry.lines.includes(line)) entry.lines.push(line)
        }
      }
      return [...byFile.values()].map(entry => ({ ...entry, count: entry.lines.length }))
    }

    function webLinks(toolName, block) {
      if (!('kind' in block) || block.isError) return []
      const meta = metaOf(block)
      if ((toolName === 'web_search' || toolName === 'grok_search' || toolName === 'openai_search') && Array.isArray(meta?.sources)) {
        return meta.sources.filter(source => isWebUrl(source?.url)).map(source => ({ url: source.url, title: source.title }))
      }
      if (toolName === 'web_fetch') {
        const url = typeof meta?.url === 'string' ? meta.url : parseArgs(block).args?.url
        if (isWebUrl(url)) return [{ url }]
      }
      return []
    }

    const FILE_TARGET_TOOLS = new Set(['read', 'write', 'edit', 'grep', 'glob', 'ls', 'find'])

    function fileToolTargetPath(toolName, block) {
      if (toolName === 'apply_patch') {
        const { args } = parseArgs(block)
        const obj = args && !Array.isArray(args) ? args : null
        const patch = nonEmptyText(obj?.input, fallbackArgText(block, ['input']))
        if (!patch) return ''
        let target = ''
        for (const line of patch.split(/\r?\n/u)) {
          const header = /^\*\*\* (?:Update|Add|Delete) File:\s*(.+)$/u.exec(line)
          if (header) {
            target = header[1].trim()
            continue
          }
          const move = /^\*\*\* Move to:\s*(.+)$/u.exec(line)
          if (move && target) {
            target = move[1].trim()
            break
          }
          if (target) break
        }
        return target
      }
      if (!FILE_TARGET_TOOLS.has(toolName)) return ''
      const meta = metaOf(block)
      const fromMeta = nonEmptyText(meta?.piFile?.path, meta?.path)
      if (fromMeta) return firstLine(fromMeta).trim()
      const { args } = parseArgs(block)
      const obj = args && !Array.isArray(args) ? args : null
      const fromArgs = nonEmptyText(
        obj?.file_path, obj?.path, obj?.Path, obj?.AbsolutePath, obj?.filePath, obj?.target_file, obj?.TargetFile, obj?.dir, obj?.directory,
        fallbackArgText(block, ['file_path', 'path', 'Path', 'AbsolutePath', 'filePath']),
      )
      return fromArgs ? firstLine(fromArgs).trim() : ''
    }

    function lastMatchingCommit(commits, predicate) {
      if (!Array.isArray(commits) || commits.length === 0) return null
      for (let i = commits.length - 1; i >= 0; i -= 1) {
        if (predicate(commits[i])) return commits[i]
      }
      return null
    }

    function githubDshFsTarget(norm) {
      const m = /(?:^|\/)\.dsh\/ro\/github\/(.+?)\/*$/.exec(norm)
      if (!m) return null
      const segs = m[1].split('/')
      if (segs.length < 3 || segs.some(s => !s || s === '.' || s === '..') || segs.at(-1) === '_SCHEMA.md') return null
      const [host, owner, repo, ...rest] = segs
      if (!/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::\d+)?$/i.test(host) || host.includes('..') || !/^[a-z0-9][a-z0-9._-]*$/i.test(owner) || owner.includes('..')) return null
      const enc = encodeURIComponent
      const len = rest.length
      const [sec, a, b, c] = rest
      let suffix = ''
      let label = ''
      if (!len && repo === '_repos.json') {
        label = owner
      } else {
        if (!/^[a-z0-9._-]+$/i.test(repo) || repo[0] === '_' || repo.includes('..') || /\.(?:error\.json|conflict\.md)$/.test(repo)) return null
        const pre = `/${enc(repo)}`
        const pos = s => /^[1-9]\d*$/.test(s)
        if (!len || (len === 1 && (sec === 'overview.json' || sec === 'index.json'))) {
          suffix = pre
          label = `${owner}/${repo}`
        } else if (sec === 'prs') {
          if (len === 1 || (len === 2 && a === '_open.json')) {
            suffix = `${pre}/pulls`
            label = 'PRs'
          } else if (pos(a)) {
            const sub = len === 2 || (len === 3 && b === 'detail.md') ? ['', '']
              : len === 3 && b === 'diff.patch' ? ['/files', ' diff']
              : len === 3 && b === 'reviews.md' ? ['', ' reviews']
              : len === 3 && b === 'checks.json' ? ['/checks', ' checks']
              : null
            if (sub) {
              suffix = `${pre}/pull/${a}${sub[0]}`
              label = `PR #${a}${sub[1]}`
            } else if (len === 4 && b === 'logs' && /^[A-Za-z0-9][A-Za-z0-9_-]*\.log$/.test(c)) {
              suffix = `${pre}/actions/jobs/${enc(c.slice(0, -4))}`
              label = `PR #${a} log`
            }
          }
        } else if (sec === 'issues') {
          if (len === 1 || (len === 2 && a === '_open.json')) {
            suffix = `${pre}/issues`
            label = 'Issues'
          } else if (pos(a) && (len === 2 || (len === 3 && b === 'detail.md'))) {
            suffix = `${pre}/issues/${a}`
            label = `Issue #${a}`
          }
        } else if (sec === 'releases') {
          if (len === 1 || (len === 2 && a === '_index.json')) {
            suffix = `${pre}/releases`
            label = 'Releases'
          } else if (len === 2 && a.endsWith('.md')) {
            let tag = a.slice(0, -3)
            try { tag = decodeURIComponent(tag) } catch {}
            if (tag && tag !== '.' && tag !== '..' && !/(?:^|\/)\.\.(?:\/|$)/.test(tag)) {
              suffix = `${pre}/releases/tag/${enc(tag)}`
              label = tag
            }
          }
        } else if (sec === 'tree' && len >= 2) {
          let ref = ''
          try { ref = decodeURIComponent(a) } catch {}
          const parts = ref.split('/')
          if (ref && !parts.some(p => !p || p === '.' || p === '..')) {
            const refPath = parts.map(enc).join('/')
            suffix = len === 2
              ? `${pre}/tree/${refPath}`
              : `${pre}/blob/${refPath}/${rest.slice(2).map(enc).join('/')}`
            label = `${repo}@${ref}`
          }
        }
        if (!suffix) return null
      }
      const webUrl = `https://${host}/${enc(owner)}${suffix}`
      if (!URL.canParse(webUrl)) return null
      const parsed = new URL(webUrl)
      if (parsed.protocol !== 'https:' || parsed.hostname.toLowerCase() !== host.replace(/:\d+$/, '').toLowerCase()) return null
      return { kind: 'github', webUrl, label, title: `${label} · ${webUrl}` }
    }

    function dshPanelTarget(rawPath, commits = []) {
      if (typeof rawPath !== 'string' || !rawPath) return null
      const norm = rawPath.replace(/\\/g, '/')
      const str = v => (typeof v === 'string' && v ? v : '')
      const cleanId = (s, noNew = true) => (s && !s.startsWith('_') && (!noNew || !s.startsWith('new-')) && !s.endsWith('.conflict') && !s.endsWith('.conflict.md') && !s.endsWith('.error.json') ? s : '')
      const rel = /(?:^|\/)\.dsh\/(.+)$/.exec(norm)?.[1] ?? ''
      if (/^fs\/board\/chief-of-staff(?:\/|$)/.test(rel)) {
        const cm = /^fs\/board\/chief-of-staff\/desks\/([^/]+)(?:\/wiki\/(.+\.md))?/.exec(rel)
        const deskId = cleanId(cm?.[1] ?? '', false)
        const wikiPage = cm?.[2] ?? ''
        return { kind: 'cos', panelId: 'chief-of-staff', ...(deskId ? { deskId } : {}), ...(wikiPage ? { tab: 'wiki', wikiPage } : {}) }
      }
      if (/^fs\/board(?:\/|$)/.test(rel)) {
        const routineId = cleanId(/^fs\/board\/routines\/([^/]+?)\.md$/.exec(rel)?.[1] ?? '')
        const pathTaskId = cleanId(/^fs\/board\/tasks\/([^/]+?)(?:\.notes\.jsonl|\.md)$/.exec(rel)?.[1] ?? '')
        const commit = lastMatchingCommit(commits, c => str(c?.uid) || str(c?.id))
        const uid = str(commit?.uid)
        const taskId = str(commit?.id) || pathTaskId
        return { kind: 'board', panelId: 'task-board', ...(taskId ? { taskId } : {}), ...(uid ? { uid } : {}), ...(routineId ? { routineId } : {}) }
      }
      if (/^ro\/board(?:\/|$)/.test(rel)) return { kind: 'board', panelId: 'task-board' }
      if (/^fs\/memorials(?:\/|$)/.test(rel)) {
        const mm = /^fs\/memorials\/([^/]+)(?:\/(.*))?$/.exec(rel)
        const pathMemId = cleanId(mm?.[1] ?? '')
        const pathVersion = Number(/^revisions\/v(\d+)\.md$/.exec(mm?.[2] ?? '')?.[1] ?? 0)
        const commit = lastMatchingCommit(commits, c => str(c?.id))
        const memorialId = str(commit?.id) || pathMemId
        const version = Number.isInteger(commit?.version) && commit.version > 0 ? commit.version : (pathVersion > 0 ? pathVersion : 0)
        return { kind: 'memorial', panelId: 'memorial', ...(memorialId ? { memorialId } : {}), ...(version > 0 ? { version } : {}) }
      }
      if (/^(?:ro\/config\/memorial\.ya?ml|boards\/[^/]+\.board\.json)$/.test(rel)) return { kind: 'memorial', panelId: 'memorial' }
      if (/^canvases(?:\/|$)/.test(rel) || /\.canvas\.(?:tsx|html|svg)$/i.test(norm)) return { kind: 'canvas', tabId: 'dsh-canvas', path: rawPath }
      if (/^fs\/roles(?:\/|$)/.test(rel)) {
        const rm = /^fs\/roles\/([^/]+)(?:\/(?:ROLE\.md|skills\/([^/]+)\/SKILL\.md))?$/.exec(rel)
        const seg = rm?.[1] ?? ''
        const pathRoleId = seg === 'sessions' ? '' : cleanId(seg, false)
        const commit = lastMatchingCommit(commits, c => str(c?.roleId))
        const roleId = str(commit?.roleId) || pathRoleId
        const skill = str(commit?.skill) || (rm?.[2] ?? '')
        return { kind: 'roles', panelId: 'roles', ...(roleId ? { roleId } : {}), ...(skill ? { skill } : {}) }
      }
      if (/^fs\/snippets(?:\/|$)/.test(rel)) {
        const pathSnippetId = cleanId(/^fs\/snippets\/([^/]+)\.md$/.exec(rel)?.[1] ?? '', false)
        const commit = lastMatchingCommit(commits, c => str(c?.id) || str(c?.safeId))
        const snippetId = str(commit?.id) || str(commit?.safeId) || pathSnippetId
        return { kind: 'snippets', panelId: 'prompt-shortcut', ...(snippetId ? { snippetId } : {}) }
      }
      if (/^(?:fs|ro)\/paseo(?:\/|$)/.test(rel)) {
        const trigger = /^fs\/paseo\/triggers\/([^/]+)\.ya?ml$/.exec(rel)?.[1] ?? ''
        return { kind: 'paseo', panelId: 'paseo-hub', ...(trigger ? { trigger } : {}) }
      }
      if (/^fs\/prefs\/session-groups\.ya?ml$/.test(rel)) return { kind: 'session-groups', panelId: 'session-groups' }
      if (/^(?:ro\/acp|run\/[^/]+\/view\/agents)(?:\/|$)/.test(rel)) return { kind: 'acp', panelId: 'acp-workbench' }
      return githubDshFsTarget(norm)
    }

    const SB = 'sidebar.panellist'
    const pSpec = (Icon, labelKey, payload, slot = SB, needLayout = true) => ({
      Icon, slot, needLayout, labelKey: `lens.${labelKey}`, titleKey: `lens.${labelKey}Title`, payload,
    })
    const PANEL_SPECS = {
      board: pSpec(IconChecklistOutlineRegular, 'openBoard', (target, sid) => ({
        ...(target.uid ? { uid: target.uid } : {}),
        ...(target.taskId ? { taskId: target.taskId } : {}),
        ...(target.routineId ? { routineId: target.routineId, layout: 'routines' } : {}),
        ...(sid ? { sessionId: sid } : {}),
      })),
      cos: pSpec(IconGoalOutlineRegular, 'openCos', target => ({
        ...(target.deskId ? { deskId: target.deskId } : {}),
        ...(target.tab ? { tab: target.tab } : {}),
        ...(target.wikiPage ? { wikiPage: target.wikiPage } : {}),
      })),
      memorial: pSpec(IconBrowseOutlineRegular, 'openMemorial', (target, sid) => ({
        ...(target.memorialId ? { memorialId: target.memorialId } : {}),
        ...(target.version ? { version: target.version } : {}),
        ...(sid ? { sessionId: sid } : {}),
      })),
      roles: pSpec(IconUsersOutlineRegular, 'openRole', target => ({
        ...(target.roleId ? { roleId: target.roleId } : {}),
        ...(target.skill ? { skill: target.skill, tab: 'skills' } : {}),
      })),
      paseo: pSpec(IconHubOutlineRegular, 'openPaseo', target => ({
        tab: 'api',
        ...(target.trigger ? { trigger: target.trigger } : {}),
      })),
      snippets: pSpec(IconEditOutlineRegular, 'openSnippet', (target, sid) => ({
        ...(target.snippetId ? { snippetId: target.snippetId } : {}),
        ...(sid ? { sessionId: sid } : {}),
      }), 'conversation.input.left', false),
      'session-groups': pSpec(IconFolderOpenOutlineRegular, 'openGroups', () => null),
      acp: pSpec(IconCordisPluginOutlineRegular, 'openAcp', () => null),
      canvas: { Icon: IconLayersOutlineRegular, slot: 'sidebar.right.pane.tab', labelKey: 'lens.openCanvas', titleKey: 'lens.openCanvasTitle' },
      github: { Icon: IconBranchOutlineRegular, labelKey: 'lens.openGithub', titleKey: 'lens.openGithubTitle' },
    }

    function hasSlotKey(ctx, slotName, key) {
      const entries = ctx.slots?.entries?.(slotName)
      if (!Array.isArray(entries) || entries.length === 0) return true
      return entries.some(entry => (entry?.options?.id ?? entry?.options?.key ?? entry?.id ?? entry?.key) === key)
    }

    function resolvePanelAction(ctx, panelTarget, opts = {}) {
      if (!panelTarget) return null
      const spec = PANEL_SPECS[panelTarget.kind]
      if (!spec) return null
      const { sessionId, cwd, home, t } = opts
      const iconKey = `tool-lens.panel.${panelTarget.kind}`
      if (panelTarget.kind === 'github') {
        const webUrl = isWebUrl(panelTarget.webUrl) ? panelTarget.webUrl : ''
        if (!webUrl) return null
        const label = panelTarget.label || (typeof t === 'function' ? t(spec.labelKey) : spec.labelKey)
        const baseTitle = typeof t === 'function' ? t(spec.titleKey) : ''
        const title = baseTitle ? `${baseTitle} · ${webUrl}` : (panelTarget.title || webUrl)
        return {
          kind: panelTarget.kind,
          Icon: spec.Icon,
          iconKey,
          label,
          title,
          webUrl,
          run: () => openExternalUrl(webUrl),
        }
      }
      const key = panelTarget.kind === 'canvas' ? panelTarget.tabId : panelTarget.panelId
      if (!hasSlotKey(ctx, spec.slot, key)) return null
      const label = typeof t === 'function' ? t(spec.labelKey) : spec.labelKey
      const title = typeof t === 'function' ? t(spec.titleKey) : spec.titleKey
      if (panelTarget.kind === 'canvas') {
        const canOpenIn = Boolean(sessionId) && typeof ctx.sidebarRight?.openTabIn === 'function'
        const canOpen = typeof ctx.sidebarRight?.openTab === 'function'
        if (!canOpenIn && !canOpen) return null
        const normCanvas = panelTarget.path.replace(/\\/g, '/')
        const isMetaIndex = /(?:^|\/)\.dsh\/canvases\/(?:_SCHEMA\.md|\.meta\/(?:index\.json|\.gitignore)|\.meta\/?)$/.test(normCanvas)
        const resolved = isMetaIndex ? '' : resolveFilePathFor(cwd, panelTarget.path, home)
        const navOpts = resolved ? { params: { path: resolved } } : undefined
        return {
          kind: panelTarget.kind,
          Icon: spec.Icon,
          iconKey,
          label,
          title,
          run: () => {
            if (canOpenIn) ctx.sidebarRight.openTabIn(sessionId, panelTarget.tabId, navOpts)
            else ctx.sidebarRight.openTab(panelTarget.tabId, navOpts)
          },
        }
      }
      if (spec.needLayout && typeof ctx.get?.('layout')?.selectPanel !== 'function') return null
      return {
        kind: panelTarget.kind,
        Icon: spec.Icon,
        iconKey,
        label,
        title,
        run: () => {
          const res = getPanelNavBus()?.navigate(panelTarget.panelId, spec.payload(panelTarget, sessionId))
          if (spec.needLayout && !res?.handled) ctx.get?.('layout')?.selectPanel?.(panelTarget.panelId)
        },
      }
    }

    function parseFileResourcePath(address) {
      if (typeof address !== 'string' || !address.startsWith('dsh-resource://file/')) return null
      try {
        const end = address.search(/[?#]/)
        const [scope, ...rest] = address.slice('dsh-resource://file/'.length, end === -1 ? undefined : end).split('/')
        if (scope === 'session') {
          const [id, ...segments] = rest
          if (!id || segments.length === 0) return null
          const decoded = segments.map(decodeURIComponent)
          const joined = decoded.join('/')
          const path = /^[A-Za-z]:/.test(decoded[0]) || joined.startsWith('/') ? joined : `/${joined}`
          return { sessionId: decodeURIComponent(id), path }
        }
        if (scope === 'absolute') {
          const unc = rest[0] === '' && rest.length > 1
          const segments = (unc ? rest.slice(1) : rest).map(decodeURIComponent)
          if (segments.length === 0 || segments[0] === '') return null
          const path = unc
            ? `//${segments.join('/')}`
            : (/^[A-Za-z]:$/.test(segments[0]) ? segments.join('/') : `/${segments.join('/')}`)
          return { sessionId: undefined, path }
        }
      } catch {}
      return null
    }

    function editedFiles(toolName, block) {
      if (!('kind' in block) || block.isError) return []
      if (toolName === 'edit' || toolName === 'write') {
        const metaPath = metaOf(block)?.path
        if (typeof metaPath === 'string' && metaPath.trim() !== '') return [{ path: firstLine(metaPath).trim() }]
        const { args } = parseArgs(block)
        const obj = args && !Array.isArray(args) ? args : null
        const rawPath = nonEmptyText(
          obj?.file_path, obj?.path, obj?.Path, obj?.filePath, obj?.target_file, obj?.TargetFile, obj?.AbsolutePath,
          fallbackArgText(block, ['file_path', 'path', 'Path', 'filePath']),
        )
        return rawPath ? [{ path: firstLine(rawPath).trim() }] : []
      }
      if (toolName === 'apply_patch') {
        const { args } = parseArgs(block)
        const obj = args && !Array.isArray(args) ? args : null
        const patch = nonEmptyText(obj?.input, fallbackArgText(block, ['input']))
        if (!patch) return []
        const targets = []
        for (const line of patch.split(/\r?\n/u)) {
          const header = /^\*\*\* (?:Update|Add|Delete) File:\s*(.+)$/u.exec(line)
          if (header) {
            const path = header[1].trim()
            if (path) targets.push({ path })
            continue
          }
          const move = /^\*\*\* Move to:\s*(.+)$/u.exec(line)
          if (move && targets.length > 0) {
            const nextPath = move[1].trim()
            if (nextPath) targets[targets.length - 1] = { path: nextPath }
          }
        }
        const seen = new Set()
        const unique = []
        for (const item of targets) {
          const norm = item.path.replace(/\\/g, '/')
          if (seen.has(norm)) continue
          seen.add(norm)
          unique.push(item)
        }
        return unique
      }
      return []
    }

    function repoRelativePath(absPath, root) {
      if (typeof absPath !== 'string' || !absPath || typeof root !== 'string' || !root) return null
      const normPath = absPath.replace(/\\/g, '/')
      const normRoot = root.replace(/\\/g, '/').replace(/\/+$/, '')
      if (!normRoot) return null
      const prefix = `${normRoot}/`
      if (normPath.startsWith(prefix)) return normPath.slice(prefix.length) || null
      if (/^[A-Za-z]:\//.test(normRoot) && normPath.toLowerCase().startsWith(prefix.toLowerCase())) {
        return normPath.slice(prefix.length) || null
      }
      return null
    }

    const IconOutput = () => svg('0 0 16 16', [
      h('path', { key: 1, d: 'M3.5 2.5h6l3 3v8h-9z', stroke: 'currentColor', strokeWidth: 1.1, strokeLinejoin: 'round' }),
      h('path', { key: 2, d: 'M5.5 8h5M5.5 10.5h3.5', stroke: 'currentColor', strokeWidth: 1.1, strokeLinecap: 'round' }),
    ])
    const IconChat = () => svg('0 0 16 16', [
      h('path', { key: 1, d: 'M3 3.5h10v7H7l-3 2.5v-2.5H3z', stroke: 'currentColor', strokeWidth: 1.1, strokeLinejoin: 'round' }),
    ])
    const IconFiles = () => svg('0 0 16 16', [
      h('path', { key: 1, d: 'M5 2.5h5l2.5 2.5v6.5H5z', stroke: 'currentColor', strokeWidth: 1.1, strokeLinejoin: 'round' }),
      h('path', { key: 2, d: 'M3.5 5v8.5h6.5', stroke: 'currentColor', strokeWidth: 1.1, strokeLinejoin: 'round' }),
    ])
    const IconGitDiff = () => svg('0 0 16 16', [
      h('path', { key: 1, d: 'M3.5 2.5h6l3 3v8h-9z', stroke: 'currentColor', strokeWidth: 1.1, strokeLinejoin: 'round' }),
      h('path', { key: 2, d: 'M6 7.5h4M8 5.5v4M6 11h4', stroke: 'currentColor', strokeWidth: 1.1, strokeLinecap: 'round' }),
    ])
    const IconGlobe = () => h(IconGlobeOutlineRegular, { size: 12 })

    const fill = (text, n) => text.replace('{n}', String(n))
    const tail = path => path.replace(/\\/g, '/').split('/').filter(Boolean).slice(-2).join('/') || path
    const hostOf = url => { try { return new URL(url).host } catch { return url } }

    const MAX_CHECKOUT_CACHE = 32
    const CHECKOUT_PROBE_MS = 1500

    function createCheckoutResolver(ctx) {
      const cache = new Map()
      const remember = (key, entry) => {
        cache.delete(key)
        cache.set(key, entry)
        if (cache.size > MAX_CHECKOUT_CACHE) {
          const oldest = cache.keys().next().value
          if (oldest !== undefined) cache.delete(oldest)
        }
      }
      const probe = async (sessionId, cwd) => {
        const key = `${sessionId}\n${cwd ?? ''}`
        if (cache.has(key)) return cache.get(key)
        const forgePanel = typeof ctx.get === 'function' ? ctx.get('remote.forgePanel') : ctx.remote?.['forgePanel']
        if (typeof forgePanel?.follow !== 'function' || ctx.get?.('sessions')?.subagentAddress?.(sessionId) !== undefined) {
          return cwd ? { ready: true, root: cwd } : { ready: false, root: null }
        }
        const controller = new AbortController()
        let stream
        const timer = setTimeout(() => controller.abort(), CHECKOUT_PROBE_MS)
        try {
          stream = forgePanel.follow(sessionId, controller.signal)
          for await (const frame of stream) {
            const checkout = frame?.checkout
            if (!checkout || checkout.state === 'pending') continue
            const entry = checkout.state === 'ready' && typeof checkout.checkout?.root === 'string' && checkout.checkout.root
              ? { ready: true, root: checkout.checkout.root }
              : { ready: false, root: null }
            remember(key, entry)
            return entry
          }
        } catch {} finally {
          clearTimeout(timer)
          controller.abort()
          try { stream?.dispose?.() } catch {}
        }
        return cwd ? { ready: true, root: cwd } : { ready: false, root: null }
      }
      const clear = () => cache.clear()
      return { probe, clear }
    }

    function createAugmentLens(ctx, checkoutResolver, { FailedToolRow, DetailPanel }) {
      const tt = ctx.locale.bind(NS)
      const subscribeLocale = fn => ctx.locale.subscribe(fn)
      const localeSnapshot = () => ctx.locale.getSnapshot()

      const openUrl = (url, event) => {
        if (event?.metaKey || event?.ctrlKey) { window.open(url, '_blank', 'noopener'); return }
        try {
          ctx.sidebarRight.openTab('browser', { params: { url } })
        } catch (error) {
          console.warn('[dsh-tool-lens] side-panel browser unavailable, opening a tab:', error)
          window.open(url, '_blank', 'noopener')
        }
      }

      const subscribeCatalog = notify => ctx.sessions.list.subscribe(notify)
      function SubagentAction({ parent, reference }) {
        const [status, setStatus] = React.useState('')
        const [parentId, setParentId] = React.useState(parent)
        const active = React.useRef(true)
        React.useEffect(() => {
          active.current = true
          return () => { active.current = false }
        }, [])
        const external = React.useSyncExternalStore(subscribeCatalog, () =>
          lookupSubagent(ctx.sessions, parent, reference)?.mode === 'external')
        if (external) return h('span', { role: 'status', 'data-locate': status || undefined, className: 'dtl-chip' }, tt('lens.external'))

        const open = async () => {
          setStatus('locating')
          try {
            const address = await resolveSubagentAddress(ctx.sessions, parent, reference, status === 'failed')
            if (!active.current) return
            if (address) setParentId(address.parentSessionId)
            if (!address?.childSessionId || address.mode === 'external') {
              setStatus('failed')
              return
            }
            const query = new URLSearchParams({ parent: address.parentSessionId, mode: address.mode || 'unknown' })
            const opened = await ctx.sidebarRight.openResource(`dsh-resource://subagentchat/session/${encodeURIComponent(address.childSessionId)}?${query}`, {
              kind: 'subagentchat',
              preferNewPane: true,
            })
            setStatus(opened === false ? 'failed' : '')
          } catch {
            setStatus('failed')
          }
        }

        if (!status) return h(Action, { icon: IconChat, label: tt('lens.subagent'), title: tt('lens.subagentTitle'), onClick: open })
        const workspace = ctx.get?.('uiWorkspace')
        const back = async () => {
          try {
            const opened = await workspace.openSession(ctx.sessions.subagentAddress?.(parentId) ?? parentId)
            setStatus(opened === false ? 'parentFailed' : '')
          } catch {
            setStatus('parentFailed')
          }
        }
        return h(React.Fragment, null,
          h('span', { role: 'status', 'data-locate': status }, tt(`lens.${status}`)),
          status !== 'locating' ? h(Action, { label: tt('lens.refresh'), onClick: open }) : null,
          status !== 'locating' && workspace?.openSession ? h(Action, { label: tt('lens.parent'), onClick: back }) : null)
      }

      const openGitChange = async (sessionId, cwd, rawPath) => {
        const forgeChanges = ctx.get?.('forgeChanges')
        if (!forgeChanges || !sessionId || !rawPath) return false
        const absPath = resolveFilePathFor(cwd, rawPath)
        const checkout = await checkoutResolver.probe(sessionId, cwd)
        if (!checkout.ready || !checkout.root) return false
        const relPath = repoRelativePath(absPath, checkout.root)
        if (!relPath) return false
        const target = { sessionId, source: { kind: 'local' } }
        try {
          forgeChanges.open(target, { path: relPath })
          return true
        } catch {
          try {
            const address = typeof forgeChanges.address === 'function'
              ? forgeChanges.address(target)
              : `dsh-resource://forge-changes/${encodeURIComponent(sessionId)}/local`
            ctx.sidebarRight.openResource(address, { params: { path: relPath } })
            return true
          } catch (error) {
            console.error('[dsh-tool-lens] open git changes failed:', error)
            return false
          }
        }
      }

      const baseEntry = (key, self) => {
        let best
        for (const entry of ctx.slots.entries('tool.call.toolview')) {
          if (entry.options?.key !== key || entry.component === self) continue
          const priority = entry.options.priority ?? 0
          if (priority <= AUGMENT_PRIORITY) continue
          if (best === undefined || priority < (best.options.priority ?? 0)) best = entry
        }
        return best
      }

      function Action({ icon, label, title, pressed, contextProps, onClick }) {
        return h('button', {
          type: 'button',
          className: 'dtl-chip',
          title,
          'aria-pressed': pressed,
          ...contextProps,
          onClick: event => { event.stopPropagation(); onClick(event) },
        }, typeof icon === 'function' ? h(icon) : icon, label)
      }

      function AugmentedRow(props) {
        const localeSnap = React.useSyncExternalStore(subscribeLocale, localeSnapshot)
        const localeRev = localeSnap?.revision ?? localeSnap
        const { toolName, block, phase, cwd, home, openFile, sessionId, useContextMenu } = props
        const { getTriggerProps } = useContextMenu()
        const [list, setList] = React.useState(null)
        const [diffOutside, setDiffOutside] = React.useState(false)
        React.useEffect(() => {
          if (!diffOutside) return undefined
          const timer = setTimeout(() => setDiffOutside(false), MISSING_MS)
          return () => clearTimeout(timer)
        }, [diffOutside])
        const isNativeFailure = phase === 'result'
          && 'kind' in block
          && block.isError === true
          && block.error?.code !== 'interrupted'
          && block.error?.code !== 'AUTO_REVIEW_DENIED'
          && !(typeof block.meta?.piVersion === 'string' && block.meta.piVersion.length > 0)
          && Object.hasOwn(NATIVE_TITLE_KEYS, toolName)
        const isParsedFailure = isNativeFailure
          && (failedToolSummary(toolName, block, cwd, home) !== '' || hasNonEmptyInput(block))
        const base = isParsedFailure ? undefined : baseEntry(toolName, AugmentedRow)
        const baseInjected = React.useMemo(() => {
          if (base === undefined) return undefined
          const injectFn = base.inject ?? base.options?.inject
          const injected = typeof injectFn === 'function' ? injectFn(sessionId) : undefined
          return injected && typeof injected === 'object' ? injected : undefined
        }, [base, sessionId])
        const baseProps = React.useMemo(() => {
          if (base === undefined) return null
          const baseLocale = base.locale ?? base.options?.locale
          const boundT = baseLocale && baseLocale !== 'conversation' ? ctx.locale.bind(baseLocale) : undefined
          const baseT = boundT ? (key, params) => boundT(key, params) : undefined
          if (!baseInjected && !baseT) return null
          return {
            ...baseInjected,
            ...(baseT ? { t: baseT } : undefined),
          }
        }, [base, baseInjected, localeRev])
        const inner = isParsedFailure
          ? h(FailedToolRow, props)
          : (base === undefined ? null : h(base.component, baseProps ? { ...props, ...baseProps } : props))
        if (phase === 'preparing') return inner

        const spill = spillPath(block)
        const child = subagentChild(toolName, block)
        const files = toolName === 'grep' || toolName === 'glob' ? searchFiles(block)
          : toolName === 'lsp' ? lspLocations(block) : []
        const links = toolName === 'web_search' || toolName === 'web_fetch' || toolName === 'grok_search' || toolName === 'openai_search'
          ? webLinks(toolName, block) : []
        const hasForge = sessionId !== undefined && Boolean(ctx.get?.('forgeChanges'))
        const edits = hasForge && (toolName === 'edit' || toolName === 'write' || toolName === 'apply_patch')
          ? editedFiles(toolName, block) : []
        const fileTarget = fileToolTargetPath(toolName, block)
        const commits = fileTarget ? parseDshFsCommits(block) : []
        const panelAction = fileTarget
          ? resolvePanelAction(ctx, dshPanelTarget(fileTarget, commits), { sessionId, cwd, home, t: tt })
          : null
        const triggerGitChange = rawPath => {
          openGitChange(sessionId, cwd, rawPath).then(ok => {
            if (!ok) setDiffOutside(true)
          })
        }
        const actions = []
        if (panelAction) {
          actions.push(h(Action, {
            key: 'panel',
            icon: h(panelAction.Icon, { size: 12 }),
            label: panelAction.label,
            title: panelAction.title,
            contextProps: panelAction.webUrl
              ? getTriggerProps(() => ({ kind: 'url', value: { sessionId, url: panelAction.webUrl } }))
              : undefined,
            onClick: panelAction.run,
          }))
        }
        if (spill !== undefined) {
          actions.push(h(Action, {
            key: 'spill',
            icon: IconOutput,
            label: tt('lens.spill'),
            title: tt('lens.spillTitle'),
            contextProps: getTriggerProps(() => ({ kind: 'file', value: { sessionId, path: spill } })),
            onClick: () => openFile(spill),
          }))
        }
        if (edits.length === 1) {
          const targetPath = edits[0].path
          const resolved = resolveFilePathFor(cwd, targetPath)
          actions.push(h(Action, {
            key: 'diff',
            icon: IconGitDiff,
            label: tt('lens.diff'),
            title: tt('lens.diffTitle'),
            contextProps: resolved ? getTriggerProps(() => ({ kind: 'file', value: { sessionId, path: resolved } })) : undefined,
            onClick: () => triggerGitChange(targetPath),
          }))
        } else if (edits.length > 1) {
          actions.push(h(Action, {
            key: 'diffs',
            icon: IconGitDiff,
            label: fill(tt('lens.diffs'), edits.length),
            title: tt('lens.diffsTitle'),
            pressed: list === 'diffs',
            onClick: () => setList(v => (v === 'diffs' ? null : 'diffs')),
          }))
        }
        if (child !== undefined && child !== 'lead' && sessionId !== undefined) {
          actions.push(h(SubagentAction, { key: `sub:${sessionId}:${child}`, parent: sessionId, reference: child }))
        }
        if (files.length === 1 && !(files[0].lines?.length > 1)) {
          const single = files[0]
          actions.push(h(Action, {
            key: 'file',
            icon: h(FileTypeIcon, { path: single.path, size: 12 }),
            label: single.line ? `${tail(single.path)}:${single.line}` : tail(single.path),
            title: single.line ? `${single.path}:${single.line}` : single.path,
            contextProps: getTriggerProps(() => ({ kind: 'file', value: { sessionId, path: single.path, ...(single.line ? { line: single.line } : {}) } })),
            onClick: () => openFile(single.path, single.line ? { line: single.line } : undefined),
          }))
        } else if (files.length > 0) {
          const label = files.length === 1
            ? `${tail(files[0].path)} (${files[0].lines.length})`
            : fill(tt('lens.files'), files.length)
          actions.push(h(Action, { key: 'files', icon: IconFiles, label, title: tt('lens.filesTitle'), pressed: list === 'files', onClick: () => setList(v => (v === 'files' ? null : 'files')) }))
        }
        if (toolName === 'web_fetch' && links.length === 1) {
          actions.push(h(Action, {
            key: 'web',
            icon: IconGlobe,
            label: tt('lens.browse'),
            title: tt('lens.browseTitle'),
            contextProps: getTriggerProps(() => ({ kind: 'url', value: { sessionId, url: links[0].url } })),
            onClick: event => openUrl(links[0].url, event),
          }))
        } else if (links.length > 0) {
          actions.push(h(Action, { key: 'links', icon: IconGlobe, label: fill(tt('lens.sources'), links.length), title: tt('lens.browseTitle'), pressed: list === 'links', onClick: () => setList(v => (v === 'links' ? null : 'links')) }))
        }
        if (actions.length === 0) return inner

        const panel = list !== null
          ? h(DetailPanel, {
            list,
            edits,
            files,
            links,
            cwd,
            home,
            sessionId,
            getTriggerProps,
            triggerGitChange,
            openFile,
            openUrl,
          })
          : null

        return h('div', { className: 'dtl-wrap', 'data-tool-lens': toolName, 'data-open': list !== null || diffOutside || undefined },
          inner,
          h('div', { className: 'dtl-float', role: 'toolbar', 'aria-label': tt('lens.actions') },
            ...actions,
            diffOutside ? h('span', { key: 'diff-hint', className: 'dtl-hint', role: 'status' }, tt('lens.diffOutside')) : null),
          panel)
      }

      return AugmentedRow
    }

    const DICTS = {
      en: {
        'skill.title': 'Skill',
        'skill.preparing': 'Preparing to load a skill',
        'skill.running': 'Loading skill',
        'skill.failed': 'Skill load failed',
        'skill.stopped': 'Skill load stopped',
        'skill.instructions': 'Instructions',
        'skill.inspect': 'Inspect',
        'skill.open': 'Open SKILL.md in the side panel',
        'skill.openShort': 'Open in side panel',
        'skill.notFound': 'Skill file not found',
        'lens.actions': 'Tool lens actions',
        'lens.spill': 'Full output',
        'lens.spillTitle': 'The output was truncated. Open the full result in the side panel.',
        'lens.subagent': 'Conversation',
        'lens.external': 'External agent',
        'lens.locating': 'Locating conversation…',
        'lens.failed': 'Cannot open conversation',
        'lens.parentFailed': 'Cannot open parent session',
        'lens.refresh': 'Refresh catalog',
        'lens.parent': 'Back to parent',
        'lens.subagentTitle': "Open this subagent's conversation in the side panel",
        'lens.files': '{n} files',
        'lens.filesTitle': 'List the result files; click one to open it in the side panel',
        'lens.sources': '{n} sources',
        'lens.browse': 'Browse',
        'lens.browseTitle': 'Open in the side-panel browser (Cmd/Ctrl-click for a new tab)',
        'lens.diff': 'Git diff',
        'lens.diffTitle': 'Open and expand this file in the Git changes side panel',
        'lens.diffs': '{n} diffs',
        'lens.diffsTitle': 'List edited files; click one to expand it in the Git changes side panel',
        'lens.diffOutside': 'Outside Git repo',
        'lens.more': '{n} more not shown',
        'lens.openFile': 'Open file',
        'lens.openBoard': 'Board',
        'lens.openBoardTitle': 'Switch to the Task Board panel',
        'lens.openCos': 'Chief of Staff',
        'lens.openCosTitle': 'Switch to the Chief of Staff panel',
        'lens.openMemorial': 'Memorial',
        'lens.openMemorialTitle': 'Switch to the Memorials panel',
        'lens.openCanvas': 'Canvas',
        'lens.openCanvasTitle': 'Open the Canvas side panel',
        'lens.openRole': 'Role',
        'lens.openRoleTitle': 'Open in the Roles panel',
        'lens.openSnippet': 'Snippet',
        'lens.openSnippetTitle': 'Open in Prompt Shortcuts',
        'lens.openPaseo': 'Paseo Hub',
        'lens.openPaseoTitle': 'Open in the Paseo Hub panel',
        'lens.openGroups': 'Groups',
        'lens.openGroupsTitle': 'Switch to the Session Groups panel',
        'lens.openAcp': 'ACP',
        'lens.openAcpTitle': 'Switch to the ACP Workbench panel',
        'lens.openGithub': 'GitHub',
        'lens.openGithubTitle': 'Open on GitHub',
        'row.input': 'IN',
        'row.output': 'OUT',
        'row.inspect': 'Inspect',
        'row.proposedDiff': 'Proposed edit',
        'githubFetch.title': 'GitHub fetch',
        'githubFetch.overview': 'Overview',
        'githubFetch.checks': 'Checks',
        'githubFetch.diff': 'diff',
        'githubFetch.reviews': 'reviews',
        'githubFetch.log': 'job log',
        'githubFetch.releases': 'Releases',
        'githubFetch.release': 'Release',
        'githubFetch.tree': 'tree',
        'githubFetch.file': 'file',
        'githubFetch.stopped': 'GitHub fetch stopped',
        'githubFetch.cached': 'cached',
        'paseoSync.title': 'Paseo sync',
        'paseoSync.stopped': 'Paseo sync stopped',
        'paseoSync.action.status': 'Status',
        'paseoSync.action.check': 'Check',
        'paseoSync.action.pull': 'Pull',
        'paseoSync.action.validate': 'Validate',
        'paseoSync.action.apply': 'Apply',
        'paseoSync.action.dispatch': 'Dispatch',
        'paseoSync.action.rotate': 'Rotate secret',
        'paseoSync.pulledCount': '{n} triggers',
        'paseoSync.triggersTotal': '{n} triggers',
        'paseoSync.unconfigured': 'Not configured',
        'batch.label': 'Same request · {n} calls',
        'batch.inspect': 'Inspect this request in trajectory',
        'batch.errors': '{n} failed',
        'batch.expandAll': 'Expand all',
        'batch.collapseAll': 'Collapse all',
        'batch.jumpError': 'Jump to failed tool',
      },
      zh: {
        'skill.title': '加载技能',
        'skill.preparing': '准备加载技能',
        'skill.running': '正在加载技能',
        'skill.failed': '技能加载失败',
        'skill.stopped': '技能加载已中止',
        'skill.instructions': '说明',
        'skill.inspect': '查看',
        'skill.open': '在右侧打开 SKILL.md',
        'skill.openShort': '在右侧打开',
        'skill.notFound': '找不到技能文件',
        'lens.actions': '工具透镜操作',
        'lens.spill': '完整输出',
        'lens.spillTitle': '输出被截断，在右侧打开完整内容',
        'lens.subagent': '对话',
        'lens.external': '外部子代理',
        'lens.locating': '定位对话中…',
        'lens.failed': '无法打开对话',
        'lens.parentFailed': '无法打开父会话',
        'lens.refresh': '刷新目录',
        'lens.parent': '回父会话',
        'lens.subagentTitle': '在右侧打开这个子代理的对话',
        'lens.files': '{n} 个文件',
        'lens.filesTitle': '列出结果文件，点击在右侧打开',
        'lens.sources': '{n} 个来源',
        'lens.browse': '侧栏浏览',
        'lens.browseTitle': '在右侧浏览器打开（Cmd/Ctrl 点击用新标签页）',
        'lens.diff': '查看变更',
        'lens.diffTitle': '在右侧 Git 变更面板展开查看此文件',
        'lens.diffs': '{n} 个变更',
        'lens.diffsTitle': '列出编辑的文件，点击在右侧 Git 变更面板展开',
        'lens.diffOutside': '不在 Git 仓库内',
        'lens.more': '还有 {n} 个未列出',
        'lens.openFile': '打开文件',
        'lens.openBoard': '打开看板',
        'lens.openBoardTitle': '切换到任务看板面板',
        'lens.openCos': '打开总控',
        'lens.openCosTitle': '切换到总控 AI 面板',
        'lens.openMemorial': '打开奏折',
        'lens.openMemorialTitle': '切换到奏折面板',
        'lens.openCanvas': '打开画布',
        'lens.openCanvasTitle': '在右侧打开画布面板',
        'lens.openRole': '打开角色',
        'lens.openRoleTitle': '切换到角色面板并定位该角色',
        'lens.openSnippet': '打开话术',
        'lens.openSnippetTitle': '打开快捷话术并定位该条目',
        'lens.openPaseo': '打开 Paseo',
        'lens.openPaseoTitle': '切换到 Paseo Hub 面板',
        'lens.openGroups': '打开分组',
        'lens.openGroupsTitle': '切换到会话分组面板',
        'lens.openAcp': '打开 ACP',
        'lens.openAcpTitle': '切换到 ACP 工作台面板',
        'lens.openGithub': 'GitHub',
        'lens.openGithubTitle': '在 GitHub 打开',
        'row.input': '输入',
        'row.output': '输出',
        'row.inspect': '查看',
        'row.proposedDiff': '拟修改内容',
        'githubFetch.title': 'GitHub 拉取',
        'githubFetch.overview': '概览',
        'githubFetch.checks': '检查',
        'githubFetch.diff': '差异',
        'githubFetch.reviews': '评审',
        'githubFetch.log': '任务日志',
        'githubFetch.releases': '发布',
        'githubFetch.release': '发布',
        'githubFetch.tree': '目录树',
        'githubFetch.file': '文件',
        'githubFetch.stopped': 'GitHub 拉取已中止',
        'githubFetch.cached': '缓存',
        'paseoSync.title': 'Paseo 同步',
        'paseoSync.stopped': 'Paseo 同步已中止',
        'paseoSync.action.status': '状态',
        'paseoSync.action.check': '检查',
        'paseoSync.action.pull': '拉取',
        'paseoSync.action.validate': '校验',
        'paseoSync.action.apply': '应用',
        'paseoSync.action.dispatch': '派发',
        'paseoSync.action.rotate': '轮换密钥',
        'paseoSync.pulledCount': '{n} 个触发器',
        'paseoSync.triggersTotal': '{n} 个触发器',
        'paseoSync.unconfigured': '未配置',
        'batch.label': '同次请求 · 批量 {n} 次',
        'batch.inspect': '在轨迹中查看该次请求',
        'batch.errors': '{n} 项失败',
        'batch.expandAll': '展开全部',
        'batch.collapseAll': '折叠全部',
        'batch.jumpError': '定位失败工具',
      },
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'remote', 'remote.skills', 'sidebarRight'],
      apply(ctx) {
        for (const [lang, dict] of Object.entries(DICTS)) {
          ctx.effect(() => ctx.locale.register(NS, lang, dict), `tool-lens: ${lang}`)
        }


        const tt = ctx.locale.bind(NS)
        const subscribeLocale = fn => ctx.locale.subscribe(fn)
        const localeSnapshot = () => ctx.locale.getSnapshot()
        let inspectViews = null
        let inspectPromise = null
        const inspectListeners = new Set()
        const initInspect = mod => {
          if (!inspectViews && typeof mod?.createInspectViews === 'function') {
            inspectViews = mod.createInspectViews({
              MISSING_MS,
              LIST_CAP,
              MAX_LINE_JUMPS,
              NATIVE_TITLE_KEYS,
              AGENT_TOOLS,
              IconSidePanel,
              firstLine,
              firstNonEmptyLine,
              resultText,
              callState,
              parseArgs,
              baseDirectory,
              parseJsonObject,
              isWebUrl,
              openExternalUrl,
              githubFetchSummary,
              paseoSyncSummary,
              paseoOpenablePath,
              displayPath,
              failedToolSummary,
              dshPanelTarget,
              resolveFilePathFor,
              nonEmptyText,
              hostOf,
              fill,
              tt,
            })
          }
          return inspectViews
        }
        const loadInspect = () => {
          if (inspectViews) return Promise.resolve(inspectViews)
          if (typeof require.syncChunk === 'function') {
            try {
              const built = initInspect(require.syncChunk('./client.inspect.js'))
              if (built) return Promise.resolve(built)
            } catch {}
          }
          if (!inspectPromise && typeof require.async === 'function') {
            inspectPromise = require.async('./client.inspect.js').then(mod => {
              const built = initInspect(mod)
              for (const fn of inspectListeners) fn()
              return built
            }, () => {
              inspectPromise = null
              return null
            })
          }
          return inspectPromise ?? Promise.resolve(null)
        }
        const useInspectViews = () => {
          const [views, setViews] = React.useState(() => {
            if (inspectViews) return inspectViews
            if (typeof require.syncChunk === 'function') {
              try { initInspect(require.syncChunk('./client.inspect.js')) } catch {}
            }
            return inspectViews
          })
          React.useEffect(() => {
            if (inspectViews) { setViews(inspectViews); return undefined }
            let alive = true
            const onReady = () => { if (alive && inspectViews) setViews(inspectViews) }
            inspectListeners.add(onReady)
            void loadInspect().then(built => { if (alive && built) setViews(built) })
            return () => { alive = false; inspectListeners.delete(onReady) }
          }, [])
          return views
        }
        const makeLazyView = name => function LazyInspectView(props) {
          const views = useInspectViews()
          return views && views[name] ? h(views[name], props) : null
        }
        const LazySkillRow = makeLazyView('SkillRow')
        const LazyGithubFetchRow = makeLazyView('GithubFetchRow')
        const LazyPaseoSyncRow = makeLazyView('PaseoSyncRow')
        const LazyFailedToolRow = makeLazyView('FailedToolRow')
        const LazyDetailPanel = makeLazyView('DetailPanel')

        const resolver = createSkillResolver(ctx)
        const checkoutResolver = createCheckoutResolver(ctx)
        const convT = ctx.locale.bind('conversation')
        const PaseoSyncBound = props => {
          React.useSyncExternalStore(subscribeLocale, localeSnapshot)
          return h(LazyPaseoSyncRow, { ...props, ct: convT })
        }
        ctx.on('connection/reset', () => {
          resolver.clear()
          checkoutResolver.clear()
        })
        ctx.effect(() => {
          const onRemote = typeof ctx.remote.$on === 'function' ? (event, fn) => ctx.remote.$on(event, fn) : null
          const offs = onRemote
            ? [
                onRemote('agent-preset/selected', resolver.clear),
                onRemote('plugin-manager/changed', resolver.clear),
              ]
            : []
          return () => {
            for (const off of offs) { try { off?.() } catch {} }
            resolver.clear()
            checkoutResolver.clear()
          }
        }, 'tool-lens: skill catalog')

        const openLocalInject = sessionId => ({
          openLocalPath(path, cwd) {
            if (!path) return
            const dir = cwd || ctx.sessions.list?.getSnapshot?.().byId?.[sessionId]?.cwd
            try {
              ctx.sidebarRight.openResource(fileAddressFor(sessionId, dir, path))
            } catch (error) {
              console.error('[dsh-tool-lens] open file failed:', error)
            }
          },
        })

        const sessionInject = {
          skill: sessionId => ({
            async openSkill(name, baseDir) {
              const list = await resolver.catalog(sessionId)
              const path = list.find(skill => skill.name === name)?.path
                ?? (baseDir === undefined ? undefined : `${baseDir.replace(/[\\/]+$/, '')}/SKILL.md`)
              if (path === undefined) return false
              const cwd = ctx.sessions.list?.getSnapshot?.().byId?.[sessionId]?.cwd
              try {
                ctx.sidebarRight.openResource(fileAddressFor(sessionId, cwd, path))
                return true
              } catch (error) {
                console.error('[dsh-tool-lens] open skill failed:', error)
                return false
              }
            },
          }),
          github_fetch: openLocalInject,
          paseo_sync: sessionId => {
            const canOpenHub = hasSlotKey(ctx, 'sidebar.panellist', 'paseo-hub')
              && typeof ctx.get?.('layout')?.selectPanel === 'function'
            return {
              ...openLocalInject(sessionId),
              ...(canOpenHub ? {
                openPaseoHub(trigger) {
                  resolvePanelAction(ctx, { kind: 'paseo', panelId: 'paseo-hub', ...(trigger ? { trigger } : {}) }, { sessionId })?.run()
                },
              } : {}),
            }
          },
        }

        const LENSES = [
          { key: 'skill', component: LazySkillRow },
          { key: 'github_fetch', component: LazyGithubFetchRow },
          { key: 'paseo_sync', component: PaseoSyncBound },
        ]
        for (const lens of LENSES) {
          ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
            name: 'tool.call.toolview',
            key: lens.key,
            priority: PRIORITY,
            locale: NS,
            ...(sessionInject[lens.key] ? { inject: sessionInject[lens.key] } : {}),
          }, lens.component))
        }

        const sessionDir = sessionId => {
          const live = ctx.sessions.binding?.(sessionId)?.session?.projections?.faceOf?.('workingDirectory')?.getSnapshot?.()
          if (typeof live === 'string' && live) return live
          const snap = ctx.sessions.list?.getSnapshot?.()
          const projected = snap?.projectionsBySession?.[sessionId]?.values?.workingDirectory
            ?? snap?.byId?.[sessionId]?.projectionValues?.workingDirectory
          if (typeof projected === 'string' && projected) return projected
          return snap?.byId?.[sessionId]?.cwd
        }

        const fileInject = sessionId => ({
          resolveFilePath: path => resolveFilePathFor(sessionDir(sessionId), path),
        })

        const AugmentedRow = createAugmentLens(ctx, checkoutResolver, {
          FailedToolRow: LazyFailedToolRow,
          DetailPanel: LazyDetailPanel,
        })
        for (const key of AUGMENTED) {
          ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
            name: 'tool.call.toolview',
            key,
            priority: AUGMENT_PRIORITY,
            locale: 'conversation',
            ...(FILE_INJECT_TOOLS.has(key) ? { inject: fileInject } : {}),
          }, AugmentedRow))
        }

        function DocumentPanelAction({ absolutePath, sessionId, prominent = false }) {
          React.useSyncExternalStore(subscribeLocale, localeSnapshot)
          const target = dshPanelTarget(absolutePath)
          if (!target) return null
          const action = resolvePanelAction(ctx, target, {
            sessionId,
            cwd: sessionDir(sessionId),
            t: tt,
          })
          if (!action) return null
          const btn = h('button', {
            type: 'button',
            className: prominent ? 'dtl-doc-btn dtl-doc-btn-lg' : 'dtl-doc-btn',
            'data-tool-lens-panel': action.kind,
            'aria-label': action.title,
            title: Tooltip && !prominent ? undefined : action.title,
            onClick: event => {
              event.stopPropagation()
              action.run()
            },
          },
          h(action.Icon, { size: prominent ? 15 : 13 }),
          h('span', { className: 'dtl-doc-label' }, action.label))
          return Tooltip && !prominent
            ? h(Tooltip, { label: action.title, side: 'bottom', delayMs: 500, portal: true }, btn)
            : btn
        }

        function UnpreviewablePanelAction(props) {
          return h(DocumentPanelAction, { ...props, prominent: true })
        }

        ctx.slots.inject('sidebar.right.tab.document.actions', () => ctx.slots.register({
          name: 'sidebar.right.tab.document.actions',
          id: 'tool-lens-panel',
          order: -10,
          locale: NS,
        }, DocumentPanelAction))

        ctx.slots.inject('sidebar.right.tab.document.unpreviewable', () => ctx.slots.register({
          name: 'sidebar.right.tab.document.unpreviewable',
          id: 'tool-lens-panel',
          order: -10,
          locale: NS,
        }, UnpreviewablePanelAction))

        for (const [kind, spec] of Object.entries(PANEL_SPECS)) {
          ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({
            name: 'contextMenu.icon',
            key: `tool-lens.panel.${kind}`,
          }, () => h(spec.Icon, { size: 16 })))
        }

        const fileMenuAction = (sessionId, rawPath, separatorBefore) => {
          const cwd = sessionDir(sessionId)
          const resolved = resolveFilePathFor(cwd, rawPath)
          const target = dshPanelTarget(resolved || rawPath)
          const action = resolvePanelAction(ctx, target, { sessionId, cwd, t: tt })
          if (!action) return []
          return [{
            id: 'open-panel',
            label: action.label,
            icon: { key: action.iconKey },
            ...(separatorBefore ? { separatorBefore: true } : {}),
            run: action.run,
          }]
        }

        ctx.inject?.(['uiConversation'], scope => {
          const coord = v => (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : undefined)
          const extractBatchEvent = event => {
            const turn = coord(event?.data?.turn)
            const step = coord(event?.data?.step)
            if (turn === undefined || step === undefined) return null
            const id = `${turn}:${step}`
            if (event.type === 'tool/call') {
              const callId = event.data.callId == null ? '' : String(event.data.callId)
              return callId ? { id, role: 'start', kind: 'committed', turn, step, callId, seq: event.seq } : null
            }
            if (event.type === 'tool/result') {
              if (event.surfaceOp !== 'append') return null
              const msg = event.data.message
              const callId = msg?.source?.callId == null ? '' : String(msg.source.callId)
              const isError = Boolean(msg?.isError || event.data.isError) && msg?.error?.code !== 'interrupted'
              return callId ? { id, role: 'update', kind: 'committed', turn, step, callId, seq: event.seq, isError } : null
            }
            if (event.type === 'assistant/live-chunk') {
              const chunk = event.data.chunk
              if (chunk?.type === 'block-end' && chunk.block?.type === 'tool-call') {
                const callId = chunk.block.id == null ? '' : String(chunk.block.id)
                return callId ? { id, role: 'start', kind: 'live', visible: Boolean(chunk.block.name), turn, step, callId, seq: event.seq } : null
              }
              if (chunk?.type === 'tool-call-delta') {
                const callId = chunk.id == null ? '' : String(chunk.id)
                return callId ? { id, role: 'start', kind: 'live', visible: Boolean(chunk.name), turn, step, callId, seq: event.seq } : null
              }
              return null
            }
            if (event.type === 'llm/retry') return { id, role: 'update', kind: 'retry', turn, step, seq: event.seq }
            return null
          }
          const applyBatchEvent = (state, info) => {
            if (!info) return state
            const calls = new Map(state?.calls ?? [])
            if (info.kind === 'retry') {
              let changed = false
              for (const [k, v] of calls) {
                if (!v.committed) { calls.delete(k); changed = true }
              }
              return changed ? { turn: info.turn, step: info.step, calls } : state
            }
            const prev = calls.get(info.callId)
            const firstSeq = prev ? Math.min(prev.firstSeq, info.seq) : info.seq
            const committed = Boolean(prev?.committed || info.kind === 'committed')
            const named = Boolean(prev?.named || committed || info.visible)
            const failed = info.isError === true ? true : (info.kind === 'committed' && info.role === 'update' ? false : Boolean(prev?.failed))
            if (prev && prev.firstSeq === firstSeq && prev.committed === committed && prev.named === named && Boolean(prev.failed) === failed) return state
            calls.set(info.callId, { firstSeq, committed, named, failed })
            return { turn: info.turn, step: info.step, calls }
          }
          const makeBatchDef = (kind, edge) => {
            const match = event => {
              const info = extractBatchEvent(event)
              return info ? { id: info.id, role: info.role } : null
            }
            return {
              kind,
              target: 'chat',
              match: {
                'assistant/live-chunk': match,
                'tool/call': match,
                'tool/result': match,
                'llm/retry': match,
              },
              start: (_context, m) => applyBatchEvent(undefined, extractBatchEvent(m.event)),
              update: (context, m) => applyBatchEvent(context.state, extractBatchEvent(m.event)),
              publication: m => (m.event.type === 'assistant/live-chunk' ? 'animation-frame' : 'immediate'),
              buildViewNode: context => {
                const current = context.current?.get?.('chat') ?? null
                let state = context.state
                if (!state && Array.isArray(context.matches)) {
                  for (const m of context.matches) state = applyBatchEvent(state, extractBatchEvent(m.event))
                }
                const location = context.start?.location ?? context.matches?.[0]?.location ?? { kind: 'unresolved' }
                const closed = (location.kind === 'step' && location.step?.status === 'closed')
                  || ((location.kind === 'step' || location.kind === 'turn') && location.turn?.status === 'closed')
                const active = []
                if (state?.calls) {
                  for (const entry of state.calls.values()) {
                    if (closed ? entry.committed : (entry.committed || entry.named)) active.push(entry)
                  }
                }
                const count = active.length
                if (count < 2) {
                  return current == null ? null : current.visibility === 'hidden' ? current : { ...current, visibility: 'hidden' }
                }
                let anchorSeq = active[0].firstSeq
                let errors = 0
                for (let i = 0; i < active.length; i++) {
                  if (active[i].failed) errors += 1
                  if (i > 0) {
                    anchorSeq = edge === 'start'
                      ? Math.min(anchorSeq, active[i].firstSeq)
                      : Math.max(anchorSeq, active[i].firstSeq)
                  }
                }
                const data = current?.data?.turn === state.turn && current.data.step === state.step && current.data.count === count && (current.data.errors ?? 0) === errors
                  ? current.data
                  : { turn: state.turn, step: state.step, count, errors }
                if (current && current.visibility === 'visible' && current.anchorSeq === anchorSeq && current.location === location && current.data === data) {
                  return current
                }
                return { key: context.key, id: context.id, kind, target: 'chat', anchorSeq, location, visibility: 'visible', data }
              },
            }
          }
          scope.effect(() => scope.uiConversation.events.register(makeBatchDef('batch-top', 'start')), 'tool-lens: batch-top')
          scope.effect(() => scope.uiConversation.events.register(makeBatchDef('tool-tail', 'end')), 'tool-lens: tool-tail')
        })

        function BatchTopView({ node, inspectRequest, t }) {
          const { turn, step, count, errors = 0 } = node.data
          const headRef = React.useRef(null)
          const [allExpanded, setAllExpanded] = React.useState(false)
          const label = fill(t('batch.label'), count)
          const canInspect = typeof inspectRequest === 'function'
          const collectBatchNodes = () => {
            const el = headRef.current
            if (!el) return []
            let host = el
            while (host.parentElement && !host.nextElementSibling && !host.parentElement.hasAttribute('data-conversation-scroll')) {
              host = host.parentElement
            }
            const nodes = []
            for (let cur = host.nextElementSibling; cur; cur = cur.nextElementSibling) {
              if (cur.querySelector('[data-tool-batch-tail]') || cur.hasAttribute('data-tool-batch-tail')) break
              if (cur.querySelector('.dtl-batch-head') || cur.classList.contains('dtl-batch-head')) break
              nodes.push(cur)
            }
            return nodes
          }
          const toggleBatch = () => {
            const toggles = []
            for (const row of collectBatchNodes()) {
              for (const btn of row.querySelectorAll('button[aria-expanded]')) toggles.push(btn)
            }
            if (toggles.length === 0) return
            const anyOpen = toggles.some(btn => btn.getAttribute('aria-expanded') === 'true')
            const targetState = anyOpen ? 'true' : 'false'
            for (const btn of toggles) {
              if (btn.getAttribute('aria-expanded') === targetState) btn.click()
            }
            setAllExpanded(!anyOpen)
          }
          const jumpFirstError = () => {
            for (const row of collectBatchNodes()) {
              const failed = row.matches('[data-state="error"]') ? row : row.querySelector('[data-state="error"]')
              if (!failed) continue
              failed.scrollIntoView({ block: 'nearest' })
              const btn = failed.querySelector('button[aria-expanded="false"]')
              if (btn) btn.click()
              break
            }
          }
          const inner = h('span', { className: 'dtl-batch-label' }, h(IconLayersOutlineRegular, { size: 11 }), h('span', null, label))
          const badge = canInspect
            ? h('button', {
              type: 'button',
              className: 'dtl-btn dtl-batch-tag',
              'aria-label': `${label} · ${t('batch.inspect')}`,
              title: Tooltip ? undefined : t('batch.inspect'),
              onClick: () => inspectRequest(turn, step),
            }, inner)
            : h('span', { className: 'dtl-batch-tag' }, inner)
          const errLabel = errors > 0 ? fill(t('batch.errors'), errors) : ''
          const errBtn = errors > 0
            ? h('button', {
              type: 'button',
              className: 'dtl-btn dtl-batch-err',
              'aria-label': `${errLabel} · ${t('batch.jumpError')}`,
              title: Tooltip ? undefined : t('batch.jumpError'),
              onClick: jumpFirstError,
            }, h('span', { className: 'dtl-batch-err-dot', 'aria-hidden': true }), h('span', null, errLabel))
            : null
          const toggleLabel = t(allExpanded ? 'batch.collapseAll' : 'batch.expandAll')
          const toggleBtn = h('button', {
            type: 'button',
            className: 'dtl-btn dtl-batch-toggle',
            'aria-label': toggleLabel,
            'aria-pressed': allExpanded,
            title: Tooltip ? undefined : toggleLabel,
            onClick: toggleBatch,
          }, h(allExpanded ? IconChevronUpOutlineRegular : IconChevronDownOutlineRegular, { size: 11 }), h('span', { className: 'dtl-batch-toggle-lbl' }, toggleLabel))
          return h('div', { ref: headRef, className: 'dtl-batch-head', 'data-tool-batch-count': count, 'data-tool-batch-step': step },
            h('span', { className: 'dtl-batch-corner dtl-batch-corner-top', 'aria-hidden': true }),
            canInspect && Tooltip ? h(Tooltip, { label: t('batch.inspect'), side: 'top', delayMs: 400, portal: true }, badge) : badge,
            errBtn ? (Tooltip ? h(Tooltip, { label: t('batch.jumpError'), side: 'top', delayMs: 400, portal: true }, errBtn) : errBtn) : null,
            h('span', { className: 'dtl-batch-line', 'aria-hidden': true }),
            Tooltip ? h(Tooltip, { label: toggleLabel, side: 'top', delayMs: 400, portal: true }, toggleBtn) : toggleBtn)
        }

        function BatchTailView({ node }) {
          return h('div', { className: 'dtl-batch-tail', 'aria-hidden': true, 'data-tool-batch-tail': '', 'data-tool-batch-count': node.data.count },
            h('span', { className: 'dtl-batch-corner dtl-batch-corner-bot' }),
            h('span', { className: 'dtl-batch-line' }))
        }

        ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({
          name: 'conversation.chat.node',
          key: 'batch-top',
          locale: NS,
        }, BatchTopView))

        ctx.slots.inject('conversation.chat.node', () => ctx.slots.register({
          name: 'conversation.chat.node',
          key: 'tool-tail',
          locale: NS,
        }, BatchTailView))

        ctx.inject?.(['chatToolHighlights'], scope => {
          const reg = scope.chatToolHighlights
          if (typeof reg?.register !== 'function') return
          const settled = b => Boolean(b && 'kind' in b && !b.isError)
          const openTargetOrFile = (panel, filePath, callId) => ({ sessionId, openFile, revealCall }) => {
            const action = panel ? resolvePanelAction(ctx, panel, { sessionId }) : null
            if (action) action.run()
            else if (filePath) openFile(filePath)
            else revealCall(callId)
          }
          const COMMIT_PANELS = {
            task: ['board', 'task-board', 'taskId'],
            routine: ['board', 'task-board', 'taskId'],
            memorial: ['memorial', 'memorial', 'memorialId'],
            paseo: ['paseo', 'paseo-hub', 'trigger'],
            trigger: ['paseo', 'paseo-hub', 'trigger'],
            role: ['roles', 'roles', 'roleId'],
            snippet: ['snippets', 'prompt-shortcut', 'snippetId'],
          }
          const KIND_LABELS = {
            board: ['看板', 'Board', 'board'],
            memorial: ['奏折', 'Memorial', 'board'],
            canvas: ['画布', 'Canvas', 'edit'],
            roles: ['角色', 'Role', 'edit'],
            snippets: ['快捷词', 'Snippet', 'edit'],
            paseo: ['Paseo', 'Paseo', 'sync'],
            cos: ['幕僚', 'CoS', 'edit'],
          }
          const extractGithubFetch = ({ block }) => {
            if (!settled(block)) return null
            const payload = parseJsonObject(resultText(block))
            const summary = githubFetchSummary(parseArgs(block).args, payload, tt)
            if (!summary) return null
            const filePath = typeof payload?.path === 'string' ? payload.path.trim() : ''
            const label = summary.split(' · ')[0] || summary
            const detail = [summary, typeof payload?.title === 'string' ? payload.title : ''].filter(Boolean).join(' · ') || filePath || undefined
            return { id: `tl:gh:${block.callId}`, dedupeKey: `github:${label}`, priority: 2, tone: 'neutral', icon: 'github', label, detail, callId: block.callId, filePath: filePath || undefined }
          }
          const extractPaseoSync = ({ block, cwd, home }) => {
            if (!settled(block)) return null
            const { args } = parseArgs(block)
            const payload = parseJsonObject(resultText(block))
            const summary = paseoSyncSummary(args, payload, cwd, home, tt)
            if (!summary) return null
            const filePath = paseoOpenablePath(payload)
            const trigger = typeof args?.name === 'string' ? args.name.trim() : ''
            const panel = { kind: 'paseo', panelId: 'paseo-hub', ...(trigger ? { trigger } : {}) }
            return { id: `tl:paseo:${block.callId}`, dedupeKey: `paseo:${summary}`, priority: 2, tone: 'neutral', icon: 'sync', label: `Paseo ${summary}`, detail: filePath || undefined, callId: block.callId, filePath: filePath || undefined, onActivate: openTargetOrFile(panel, filePath, block.callId) }
          }
          const extractDshFs = ({ toolName, block, locale }) => {
            if (!settled(block)) return null
            const rawPath = fileToolTargetPath(toolName, block)
            const metaCommit = block.meta && typeof block.meta === 'object' ? block.meta.dshFsCommit : null
            const commits = toolName === 'read' ? [] : [...parseDshFsCommits(block), ...(metaCommit ? [metaCommit] : [])]
            const commit = commits[commits.length - 1]
            let panel = rawPath ? dshPanelTarget(rawPath, commits) : null
            if (!panel && toolName !== 'read' && commit && COMMIT_PANELS[commit.kind]) {
              const [kind, panelId, key] = COMMIT_PANELS[commit.kind]
              const id = commit.identifier || commit.id || ''
              panel = { kind, panelId, ...(id ? { [key]: id } : {}), ...(commit.uid ? { uid: commit.uid } : {}) }
            }
            if (!panel) return null
            if (toolName === 'read') {
              return panel.kind === 'github' && panel.label
                ? { id: `tl:ghread:${block.callId}`, dedupeKey: `github:${panel.label}`, priority: 2, tone: 'neutral', icon: 'github', label: panel.label, detail: panel.title || rawPath, callId: block.callId, filePath: rawPath }
                : null
            }
            const meta = KIND_LABELS[panel.kind]
            const entityId = panel.taskId || panel.memorialId || panel.routineId || panel.roleId || panel.snippetId || panel.trigger || panel.deskId || panel.label || ''
            const base = [meta ? meta[locale === 'zh' ? 0 : 1] : '', entityId].filter(Boolean).join(' ')
            if (!base) return null
            const ver = Number.isInteger(commit?.version ?? commit?.rev) ? ` · v${commit.version ?? commit.rev}` : ''
            const filePath = (typeof commit?.canonicalPath === 'string' && commit.canonicalPath) || rawPath || undefined
            return {
              id: `tl:dshfs:${block.callId}`, dedupeKey: `dshfs:${commit?.identifier || commit?.id || entityId || filePath || block.callId}`,
              priority: 1, tone: 'accent', icon: meta ? meta[2] : 'edit', label: `${base}${ver}`, detail: commit?.title || filePath,
              callId: block.callId, filePath, onActivate: openTargetOrFile(panel, filePath, block.callId),
            }
          }
          for (const [tool, fn] of [['github_fetch', extractGithubFetch], ['paseo_sync', extractPaseoSync], ['write', extractDshFs], ['edit', extractDshFs], ['read', extractDshFs]]) {
            scope.effect(() => reg.register(tool, fn), `tool-lens: highlight ${tool}`)
          }
        })

        ctx.inject?.(['contextMenus'], scope => {
          scope.effect(() => scope.contextMenus.register({
            id: 'tool-lens.panel.file',
            target: 'file',
            order: 50,
            observe: () => [ctx.locale],
            resolve: ({ sessionId, path }) => fileMenuAction(sessionId, path, false),
          }), 'tool-lens: file panel menu')
          scope.effect(() => scope.contextMenus.register({
            id: 'tool-lens.panel.tab',
            target: 'tab',
            order: 150,
            observe: () => [ctx.locale],
            resolve: ({ sessionId, tab }) => {
              const parsed = parseFileResourcePath(tab?.contentId)
              if (!parsed) return []
              return fileMenuAction(parsed.sessionId || sessionId, parsed.path, true)
            },
          }), 'tool-lens: tab panel menu')
        })
      },
      _internal: {
        AUGMENTED,
        baseDirectory,
        dshPanelTarget,
        editedFiles,
        failedToolSummary,
        fileAddressFor,
        fileToolTargetPath,
        githubFetchSummary,
        parseFileResourcePath,
        paseoOpenablePath,
        paseoSyncSummary,
        repoRelativePath,
        resolvePanelAction,
        spillPath,
        subagentChild,
        resolveSubagentAddress,
        searchFiles,
        lspLocations,
        webLinks,
      },
    }

    function encodeSegment(segment) { return encodeURIComponent(segment).replace(/%3A/gi, ':') }
    function sessionFileAddress(sessionId, path) {
      const normalized = path.replace(/\\/g, '/').replace(/^(?:\.\/)+/, '')
      return `dsh-resource://file/session/${encodeSegment(sessionId)}/${normalized.split('/').map(encodeSegment).join('/')}`
    }
    function joinCwd(cwd, rel) {
      const rawBase = typeof cwd === 'string' ? cwd.replace(/\\/g, '/') : ''
      const base = rawBase.replace(/\/+$/, '') || (rawBase.startsWith('/') ? '/' : '')
      if (!base) return rel.replace(/^(?:\.\/)+/, '')
      const joined = base.endsWith('/') ? `${base}${rel}` : `${base}/${rel}`
      const prefixMatch = /^(?:[A-Za-z]:\/|\/\/[^/]+\/[^/]+\/|\/)/.exec(joined)
      const prefix = prefixMatch ? prefixMatch[0] : ''
      const parts = []
      for (const segment of joined.slice(prefix.length).split('/')) {
        if (!segment || segment === '.') continue
        if (segment === '..') {
          if (parts.length > 0 && parts[parts.length - 1] !== '..') parts.pop()
          else if (!prefix) parts.push('..')
        } else {
          parts.push(segment)
        }
      }
      return `${prefix}${parts.join('/')}`
    }
    function resolveFilePathFor(cwd, path, home) {
      if (typeof path !== 'string' || !path) return ''
      const normalized = path.replace(/\\/g, '/')
      if (normalized.startsWith('~/')) {
        return typeof home === 'string' && home ? joinCwd(home, normalized.slice(2)) : normalized
      }
      const absolute = normalized.startsWith('/') || /^[A-Za-z]:\//.test(normalized) || normalized.startsWith('//')
      return absolute ? normalized : joinCwd(cwd, normalized)
    }
    function fileAddressFor(sessionId, cwd, path) {
      return sessionFileAddress(sessionId, resolveFilePathFor(cwd, path))
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `.dtl-card{display:flex;flex-direction:column}.dtl-row{min-width:0}.dtl-btn{display:inline-flex;align-items:center;min-width:0;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer;text-align:left}.dtl-btn:focus-visible,.dtl-chip:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}.dtl-btn:focus-visible,.dtl-link,.dtl-batch-tag,.dtl-batch-err,.dtl-batch-toggle{border-radius:var(--dsw-radius-xs,4px)}.dtl-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}.dtl-summary,.dtl-doc-label{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.dtl-summary{flex:0 1 auto;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}.dtl-error,.dtl-hint{color:var(--dsw-alias-state-error-primary)}.dtl-stopped{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}.dtl-link{gap:4px;flex:0 1 auto;min-width:0}.dtl-link .dtl-summary{text-decoration:underline dotted currentColor 1px;text-underline-offset:3px}.dtl-link-icon{display:inline-flex;flex:none;opacity:0;transition:opacity 120ms ease}.dtl-link-icon svg,.dtl-chip svg{width:12px;height:12px}@media (hover:hover){.dtl-row:hover .dtl-link-icon{opacity:.7}.dtl-link:hover .dtl-summary{color:var(--dsw-alias-label-secondary)}.dtl-link:hover .dtl-link-icon{opacity:1;color:var(--dsw-alias-label-secondary)}.dtl-chip:hover{background:var(--dsw-alias-interactive-bg-hover-solid);color:var(--dsw-alias-label-primary)}.dtl-wrap:hover>.dtl-float{opacity:1;pointer-events:auto}.dtl-wrap>.dtl-float:has([data-locate]){position:static;opacity:1;pointer-events:auto;flex-wrap:wrap;height:auto;background:none;font-size:12px}.dtl-float span.dtl-chip{cursor:default}.dtl-doc-btn:hover,.dtl-batch-tag:is(button):hover,.dtl-batch-toggle:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}.dtl-batch-err:hover{background:var(--dsw-alias-interactive-bg-hover-danger)}}@media (hover:none),(pointer:coarse){.dtl-link-icon{opacity:.7}}.dtl-link:focus-visible .dtl-link-icon{opacity:1}.dtl-hint{flex:none;margin-left:8px;font-size:12px;white-space:nowrap}.dtl-wrap{position:relative}.dtl-float{position:absolute;top:0;right:0;display:flex;align-items:center;gap:4px;height:calc(24px + var(--dsh-content-font-delta,0px));padding-left:20px;background:linear-gradient(to right,transparent,var(--dsw-alias-bg-base) 18px);opacity:0;pointer-events:none;transition:opacity 120ms ease}.dtl-wrap:focus-within>.dtl-float,.dtl-wrap[data-open]>.dtl-float{opacity:1;pointer-events:auto}.dtl-chip{display:inline-flex;align-items:center;gap:4px;max-width:220px;height:20px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}.dtl-chip svg,.dtl-doc-btn svg{flex:none}.dtl-chip[aria-pressed=true]{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover-solid)}.dtl-doc-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;align-self:center;flex:none;box-sizing:border-box;height:24px;max-width:136px;padding:0 8px;border:0;border-radius:var(--dsw-radius-sm,8px);box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l4,var(--dsw-alias-border-l3));background:none;color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family,inherit);font-size:11px;line-height:16px;white-space:nowrap;cursor:pointer;transition:background-color 120ms ease,color 120ms ease}.dtl-doc-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px;background:var(--dsw-alias-interactive-bg-hover)}[data-slot="sidebar.right.tab.document.actions"]>[data-slot-item]:has(>.dtl-doc-btn):has(~[data-slot-item]>*)>.dtl-doc-btn{margin-inline-end:6px}[data-slot="sidebar.right.tab.document.actions"]>[data-slot-item]:has(>*)~[data-slot-item]>.dtl-doc-btn{margin-inline-start:6px}.dtl-doc-btn-lg{height:32px;max-width:none;padding:0 14px 0 12px;gap:6px;border-radius:var(--dsw-radius-md,12px);font-size:13px;box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l2)}.dtl-batch-head,.dtl-batch-tail{display:flex;align-items:center;gap:6px;margin-left:2px;user-select:none}.dtl-batch-head{height:20px;margin-top:2px}.dtl-batch-tail{height:6px;margin-bottom:2px}.dtl-batch-corner{flex:none;width:6px;border-left:1px solid var(--dsw-alias-border-l3)}.dtl-batch-corner-top{height:8px;align-self:flex-end;border-top:1px solid var(--dsw-alias-border-l3);border-top-left-radius:4px}.dtl-batch-corner-bot{height:6px;align-self:flex-start;border-bottom:1px solid var(--dsw-alias-border-l3);border-bottom-left-radius:4px}.dtl-batch-tag{flex:none;padding:1px 5px;color:var(--dsw-alias-label-caption);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums;transition:background-color 120ms ease,color 120ms ease}.dtl-batch-label{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}.dtl-batch-err{flex:none;gap:4px;height:18px;padding:0 6px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary);font-size:11px;line-height:16px;font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap;transition:background-color 120ms ease}.dtl-batch-err-dot{flex:none;width:6px;height:6px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-state-error-primary)}.dtl-batch-toggle{flex:none;gap:3px;height:18px;padding:0 5px;color:var(--dsw-alias-label-caption);font-size:11px;line-height:16px;white-space:nowrap;transition:background-color 120ms ease,color 120ms ease}.dtl-batch-line{flex:1 1 auto;min-width:12px;height:1px;background:var(--dsw-alias-border-l1)}@container (max-width:460px){.dtl-doc-btn:not(.dtl-doc-btn-lg){padding:0 6px}.dtl-doc-btn:not(.dtl-doc-btn-lg) .dtl-doc-label,.dtl-batch-toggle-lbl{display:none}}@media (max-width:600px){.dtl-doc-btn:not(.dtl-doc-btn-lg){padding:0 6px}.dtl-doc-btn:not(.dtl-doc-btn-lg) .dtl-doc-label,.dtl-batch-toggle-lbl{display:none}}@media (max-width:768px),(hover:none),(pointer:coarse){.dtl-float{position:static;opacity:1;pointer-events:auto;height:auto;padding-left:0;background:none;margin-top:4px;flex-wrap:wrap}}@media (pointer:coarse){.dtl-chip,.dtl-doc-btn-lg{min-height:36px}.dtl-chip{padding:0 12px;font-size:12px}.dtl-doc-btn:not(.dtl-doc-btn-lg){height:auto;min-height:36px;min-width:36px}}@media (prefers-reduced-motion:reduce){.dtl-float,.dtl-link-icon,.dtl-chip,.dtl-doc-btn,.dtl-batch-tag,.dtl-batch-err,.dtl-batch-toggle{transition:none}}` },
    },
  }),
})
