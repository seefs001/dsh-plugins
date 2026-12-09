window.__ModuleLoader__.load({
  id: 'dsh-tool-lens',
  factory(require) {
    const React = require('react')
    const {
      DiffBlock,
      DisclosureRow,
      FileTypeIcon,
      IconApiOutlineRegular,
      IconBranchOutlineRegular,
      IconBrowseOutlineRegular,
      IconChecklistOutlineRegular,
      IconClockOutlineRegular,
      IconCodeOutlineRegular,
      IconCordisPluginOutlineRegular,
      IconEditOutlineRegular,
      IconFolderOpenOutlineRegular,
      IconGlobeOutlineRegular,
      IconGoalOutlineRegular,
      IconHubOutlineRegular,
      InspectButton,
      IconLayersOutlineRegular,
      IconSearchOutlineRegular,
      IconSkillOutlineRegular,
      IconSparkleRegular,
      IconUsersOutlineRegular,
      Tag,
      TextShimmer,
      Tooltip,
      diffTotals,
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

    const errorTag = text => h(Tag, { tone: 'neutral', className: 'dtl-err-badge', title: text },
      h('span', { className: 'dtl-err-dot', 'aria-hidden': true }),
      h('span', { className: 'dtl-err-text', title: text }, text))

    function diffLabelsOf(ct) {
      return {
        codeLabel: ct('codeBlock.title'),
        wrapLabel: ct('codeBlock.wrap'),
        unwrapLabel: ct('codeBlock.unwrap'),
        copy: ct('copy'),
        copied: ct('copied'),
        collapseAria: ct('diff.collapseAria'),
        expandAria: count => ct('diff.expandAria', { count }),
        collapse: ct('collapse'),
        expand: count => ct('diff.expandRest', { count }),
      }
    }

    function validDiffs(list) {
      if (!Array.isArray(list)) return []
      return list
        .filter(d => d && typeof d === 'object' && typeof d.path === 'string' && typeof d.newText === 'string' && (d.oldText === null || typeof d.oldText === 'string'))
        .map(d => ({ path: d.path, oldText: d.oldText ?? null, newText: d.newText }))
    }

    function proposedEditDiffs(toolName, args, cwd, home) {
      if (toolName !== 'edit' || !args || Array.isArray(args)) return null
      const rawPath = nonEmptyText(args.file_path, args.path, args.Path, args.filePath, args.target_file)
      const path = rawPath ? (displayPath(rawPath, cwd, home) || rawPath) : 'edit'
      const pairs = [['old_string', 'new_string'], ['oldText', 'newText'], ['old_str', 'new_str']]
      for (const [o, n] of pairs) {
        if (typeof args[o] === 'string' && typeof args[n] === 'string') return [{ path, oldText: args[o], newText: args[n] }]
      }
      if (Array.isArray(args.edits)) {
        const list = args.edits
          .map(e => {
            if (!e || typeof e !== 'object') return null
            const oldText = typeof e.old_string === 'string' ? e.old_string : typeof e.oldText === 'string' ? e.oldText : typeof e.old_str === 'string' ? e.old_str : null
            const newText = typeof e.new_string === 'string' ? e.new_string : typeof e.newText === 'string' ? e.newText : typeof e.new_str === 'string' ? e.new_str : null
            return oldText !== null && newText !== null ? { path, oldText, newText } : null
          })
          .filter(Boolean)
        if (list.length > 0) return list
      }
      return null
    }

    function preparingCard(tool, icon, title) {
      return h('div', { className: 'dtl-card', 'data-tool': tool, 'data-state': 'preparing' },
        h(DisclosureRow, { rowClassName: 'dtl-row', icon, title, running: true, open: false, expandable: false }))
    }

    function renderIoBody(inputText, outputBody, isError, inspect, t, extra = null) {
      return h('div', { className: 'dtl-body' },
        inputText !== null || outputBody !== null ? h('div', { className: 'dtl-io' },
          inputText !== null ? h('div', { className: 'dtl-io-sec' },
            h('span', { className: 'dtl-io-label' }, t('row.input')),
            h('span', { className: 'dtl-io-text' }, inputText)) : null,
          inputText !== null && outputBody !== null ? h('span', { className: 'dtl-io-div', 'aria-hidden': true }) : null,
          outputBody !== null ? h('div', { className: 'dtl-io-sec' },
            h('span', { className: 'dtl-io-label' }, t('row.output')),
            h('span', { className: 'dtl-io-text', 'data-error': isError || undefined }, outputBody)) : null) : null,
        extra,
        inspect === undefined ? null : h(InspectButton, { label: t('row.inspect'), onClick: inspect }))
    }

    function SkillRow(props) {
      const { phase, block, inspect, sessionId, t, openSkill, useDisclosure, useContextMenu } = props
      const { expanded, toggle } = useDisclosure()
      const { getTriggerProps } = useContextMenu()
      const [missing, setMissing] = React.useState(false)
      React.useEffect(() => {
        if (!missing) return undefined
        const timer = setTimeout(() => setMissing(false), MISSING_MS)
        return () => clearTimeout(timer)
      }, [missing])

      if (phase === 'preparing') return preparingCard('skill', h(IconSkillOutlineRegular, { size: 14 }), t('skill.title'))

      const state = callState(block)
      const { raw, args } = parseArgs(block)
      const hasParsedName = typeof args?.name === 'string' && args.name.trim() !== ''
      const name = hasParsedName ? firstLine(args.name) : (raw === '' ? block.callId : firstLine(raw))
      const output = resultText(block)
      const baseDir = baseDirectory(output)
      const skillFilePath = baseDir ? `${baseDir.replace(/[\\/]+$/, '')}/SKILL.md` : undefined
      const expandable = output !== null
      const open = expanded && expandable
      const running = state === 'running'
      const canOpen = state !== 'error' && hasParsedName
      const openFile = event => {
        event.stopPropagation()
        openSkill(args.name, baseDir).then(ok => { if (!ok) setMissing(true) })
      }
      const contextProps = skillFilePath
        ? getTriggerProps(() => ({ kind: 'file', value: { sessionId, path: skillFilePath } }))
        : {}

      const errorLine = state === 'error' && output !== null ? firstNonEmptyLine(output) : ''
      const showErrorBadge = state === 'error' && hasParsedName && errorLine !== ''
      let summary
      if (state === 'stopped') summary = h('span', { className: 'dtl-summary dtl-stopped' }, h(TextShimmer, null, t('skill.stopped')))
      else if (state === 'error' && !hasParsedName && errorLine !== '') summary = h('span', { className: 'dtl-summary dtl-error', title: errorLine }, h(TextShimmer, null, errorLine))
      else if (canOpen) {
        summary = h('button', {
          type: 'button',
          className: 'dtl-btn dtl-link',
          title: t('skill.open'),
          ...contextProps,
          onClick: openFile,
          onKeyDown: event => {
            if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
            contextProps?.onKeyDown?.(event)
          },
        },
        h('span', { className: 'dtl-summary' }, h(TextShimmer, null, name)),
        h('span', { className: 'dtl-link-icon' }, h(IconSidePanel)))
      } else {
        summary = h('span', { className: 'dtl-summary', title: name }, h(TextShimmer, null, name))
      }

      return h('div', { className: 'dtl-card', 'data-inspect-scope': '', 'data-tool': 'skill', 'data-state': state },
        h(DisclosureRow, {
          rowClassName: 'dtl-row',
          icon: h(IconSkillOutlineRegular, { size: 14 }),
          title: t('skill.title'),
          running,
          open,
          expandable,
          expandOnRowClick: true,
          keepContentWhenOpen: true,
          onToggle: toggle,
          collapsedContent: h(React.Fragment, null,
            h('span', { className: 'dtl-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
            summary,
            showErrorBadge ? errorTag(errorLine) : null,
            missing ? h('span', { className: 'dtl-hint', role: 'status' }, t('skill.notFound')) : null),
        },
        open ? h('div', { className: 'dtl-body' },
          h('section', { className: 'dtl-panel', 'aria-label': t('skill.instructions') },
            h('div', { className: 'dtl-panel-head' },
              h('span', { className: 'dtl-panel-label' }, t('skill.instructions')),
              canOpen ? h('button', { type: 'button', className: 'dtl-btn dtl-panel-action', ...contextProps, onClick: openFile }, h(IconSidePanel), t('skill.openShort')) : null),
            h('pre', { className: 'dtl-pre', 'data-error': state === 'error' || undefined }, output)),
          inspect === undefined ? null : h(InspectButton, { label: t('skill.inspect'), onClick: inspect })) : null))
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
      let includeRepo = typeof args?.repo === 'string' && args.repo.trim() !== ''
      if (kind === 'pr') head = num ? `PR #${num}` : 'PR'
      else if (kind === 'issue') head = num ? `Issue #${num}` : 'Issue'
      else if (kind === 'checks') head = num ? `${t('githubFetch.checks')} #${num}` : t('githubFetch.checks')
      else if (kind === 'overview') { head = t('githubFetch.overview'); includeRepo = true }
      else if (kind === 'diff' || kind === 'reviews') {
        head = `${num ? `PR #${num}` : 'PR'} ${t(kind === 'diff' ? 'githubFetch.diff' : 'githubFetch.reviews')}`
      } else if (kind === 'log') {
        const rawJob = payload?.jobId ?? payload?.job_id ?? args?.jobId ?? args?.job_id
        const jobId = positiveInt(rawJob) ? String(rawJob) : (typeof rawJob === 'string' ? rawJob.trim() : '')
        head = [num ? `PR #${num}` : '', t('githubFetch.log'), jobId ? `#${jobId}` : ''].filter(Boolean).join(' ')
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
      return [head, includeRepo ? repoName : ''].filter(Boolean).join(' · ')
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

    function formatInputText(args, raw) {
      if (args !== null && Object.keys(args).length > 0) return JSON.stringify(args, null, 2)
      const trimmed = raw.trim()
      return trimmed && trimmed !== '{}' ? trimmed : null
    }

    function GithubFetchRow(props) {
      const { phase, block, cwd, home, inspect, sessionId, openFile, openLocalPath, t, useDisclosure, useContextMenu } = props
      const { expanded, toggle } = useDisclosure()
      const { getTriggerProps } = useContextMenu()

      if (phase === 'preparing') return preparingCard('github_fetch', h(IconBranchOutlineRegular, { size: 14 }), t('githubFetch.title'))

      const state = callState(block)
      const { raw, args } = parseArgs(block)
      const output = resultText(block)
      const payload = parseJsonObject(output)
      const summary = githubFetchSummary(args, payload, t)
      const errorLine = state === 'error' && output !== null ? firstNonEmptyLine(output) : ''
      const displaySummary = state === 'stopped' ? t('githubFetch.stopped') : (summary || errorLine)
      const summaryIsError = state === 'error' && summary === '' && errorLine !== ''
      const showErrorBadge = state === 'error' && summary !== '' && errorLine !== ''
      const filePath = state !== 'error' && typeof payload?.path === 'string' ? payload.path.trim() : ''
      const inputText = formatInputText(args, raw)
      const outputBody = state === 'error'
        ? output
        : payload
          ? [
              typeof payload.summary === 'string' && payload.summary ? payload.summary : '',
              payload.cached === true ? `[${t('githubFetch.cached')}]` : '',
              filePath ? displayPath(filePath, cwd, home) : '',
            ].filter(Boolean).join('\n') || output
          : output
      const expandable = inputText !== null || outputBody !== null
      const open = expanded && expandable
      const running = state === 'running'
      const openReturned = event => {
        event.stopPropagation()
        if (!filePath) return
        if (typeof openFile === 'function') openFile(filePath)
        else openLocalPath?.(filePath, cwd)
      }
      const contextProps = filePath
        ? getTriggerProps(() => ({ kind: 'file', value: { sessionId, path: filePath } }))
        : undefined
      const summaryTitle = payload?.repo && summary && !summary.includes(payload.repo)
        ? `${summary} · ${payload.repo}`
        : displaySummary

      const card = h('div', { className: 'dtl-card', 'data-inspect-scope': '', 'data-tool': 'github_fetch', 'data-state': state },
        h(DisclosureRow, {
          rowClassName: 'dtl-row',
          icon: h(IconBranchOutlineRegular, { size: 14 }),
          title: t('githubFetch.title'),
          running,
          open,
          expandable,
          expandOnRowClick: true,
          keepContentWhenOpen: true,
          onToggle: toggle,
          collapsedContent: displaySummary ? h(React.Fragment, null,
            h('span', { className: 'dtl-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
            h('span', {
              className: `dtl-summary${state === 'stopped' ? ' dtl-stopped' : summaryIsError ? ' dtl-error' : ''}`,
              title: summaryTitle,
            }, h(TextShimmer, null, displaySummary)),
            showErrorBadge ? errorTag(errorLine) : null) : null,
        },
        open ? renderIoBody(inputText, outputBody, state === 'error', inspect, t) : null))

      const ghTarget = state !== 'error' && filePath ? dshPanelTarget(filePath) : null
      const webUrl = state !== 'error'
        ? (isWebUrl(payload?.url) ? payload.url : (ghTarget?.kind === 'github' ? ghTarget.webUrl : ''))
        : ''
      const webLabel = ghTarget?.kind === 'github' && ghTarget.label ? ghTarget.label : t('lens.openGithub')
      if (!filePath && !webUrl) return card
      return h('div', { className: 'dtl-wrap', 'data-tool-lens': 'github_fetch' },
        card,
        h('div', { className: 'dtl-float', role: 'toolbar', 'aria-label': t('lens.actions') },
          webUrl ? h('button', {
            type: 'button',
            className: 'dtl-chip',
            title: `${t('lens.openGithubTitle')} · ${webUrl}`,
            ...getTriggerProps(() => ({ kind: 'url', value: { sessionId, url: webUrl } })),
            onClick: event => {
              event.stopPropagation()
              openExternalUrl(webUrl)
            },
          }, h(IconBranchOutlineRegular, { size: 12 }), webLabel) : null,
          filePath ? h('button', {
            type: 'button',
            className: 'dtl-chip',
            title: `${t('lens.openFile')}: ${filePath}`,
            ...contextProps,
            onClick: openReturned,
          }, h(IconSidePanel), t('lens.openFile')) : null))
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

    function PaseoSyncRow(props) {
      const { phase, block, cwd, home, inspect, sessionId, openFile, openLocalPath, openPaseoHub, t, ct, useDisclosure, useContextMenu } = props
      const { expanded, toggle } = useDisclosure()
      const { getTriggerProps } = useContextMenu()

      if (phase === 'preparing') return preparingCard('paseo_sync', h(IconHubOutlineRegular, { size: 14 }), t('paseoSync.title'))

      const rawState = callState(block)
      const { raw, args } = parseArgs(block)
      const output = resultText(block)
      const payload = parseJsonObject(output)
      const state = rawState === 'ok' && payload?.ok === false ? 'error' : rawState
      const summary = paseoSyncSummary(args, payload, cwd, home, t)
      const errorLine = state === 'error'
        ? (nonEmptyText(payload?.message, payload?.error, payload?.code) || (output !== null ? firstNonEmptyLine(output) : ''))
        : ''
      const displaySummary = state === 'stopped' ? t('paseoSync.stopped') : (summary || errorLine)
      const summaryIsError = state === 'error' && summary === '' && errorLine !== ''
      const showErrorBadge = state === 'error' && summary !== '' && errorLine !== ''
      const filePath = state !== 'error' ? paseoOpenablePath(payload) : ''
      const diffs = validDiffs(payload?.diffs)
      const tot = diffs.length > 0 && typeof diffTotals === 'function' ? diffTotals(diffs) : null
      const added = tot ? (tot.added ?? tot.additions ?? 0) : 0
      const removed = tot ? (tot.removed ?? tot.deletions ?? 0) : 0
      const inputText = formatInputText(args, raw)
      const outputObj = payload !== null && diffs.length > 0 ? (({ diffs: _d, ...rest }) => rest)(payload) : payload
      const outputBody = outputObj !== null ? (Object.keys(outputObj).length > 0 ? JSON.stringify(outputObj, null, 2) : null) : output
      const expandable = inputText !== null || outputBody !== null || diffs.length > 0
      const open = expanded && expandable
      const running = state === 'running'
      const openReturned = event => {
        event.stopPropagation()
        if (!filePath) return
        if (typeof openFile === 'function') openFile(filePath)
        else openLocalPath?.(filePath, cwd)
      }
      const contextProps = filePath
        ? getTriggerProps(() => ({ kind: 'file', value: { sessionId, path: filePath } }))
        : undefined
      const diffNode = diffs.length > 0 && DiffBlock
        ? h(DiffBlock, { diffs, labels: diffLabelsOf(ct ?? t), maxLines: 12, className: 'dtl-diff' })
        : null

      const card = h('div', { className: 'dtl-card', 'data-inspect-scope': '', 'data-tool': 'paseo_sync', 'data-state': state },
        h(DisclosureRow, {
          rowClassName: 'dtl-row',
          icon: h(IconHubOutlineRegular, { size: 14 }),
          title: t('paseoSync.title'),
          running,
          open,
          expandable,
          expandOnRowClick: true,
          keepContentWhenOpen: true,
          onToggle: toggle,
          collapsedContent: (displaySummary || tot) ? h(React.Fragment, null,
            displaySummary ? h(React.Fragment, null,
              h('span', { className: 'dtl-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
              h('span', {
                className: `dtl-summary${state === 'stopped' ? ' dtl-stopped' : summaryIsError ? ' dtl-error' : ''}`,
                title: displaySummary,
              }, h(TextShimmer, null, displaySummary))) : null,
            tot && state !== 'stopped' ? h(TextShimmer, { className: 'dtl-diff-stat' },
              h('span', { className: 'dtl-diff-add' }, `+${added}`), ' ',
              h('span', { className: 'dtl-diff-del' }, `-${removed}`)) : null,
            showErrorBadge ? errorTag(errorLine) : null) : null,
        },
        open ? renderIoBody(inputText, outputBody, state === 'error', inspect, t, diffNode) : null))

      const triggerName = nonEmptyText(args?.trigger, args?.name, payload?.trigger?.name, payload?.trigger)
      const hasHubBtn = typeof openPaseoHub === 'function'
      if (!filePath && !hasHubBtn) return card
      return h('div', { className: 'dtl-wrap', 'data-tool-lens': 'paseo_sync' },
        card,
        h('div', { className: 'dtl-float', role: 'toolbar', 'aria-label': t('lens.actions') },
          hasHubBtn ? h('button', {
            type: 'button',
            className: 'dtl-chip',
            title: t('lens.openPaseoTitle'),
            onClick: event => {
              event.stopPropagation()
              openPaseoHub(triggerName)
            },
          }, h(IconHubOutlineRegular, { size: 12 }), t('lens.openPaseo')) : null,
          filePath ? h('button', {
            type: 'button',
            className: 'dtl-chip',
            title: `${t('lens.openFile')}: ${filePath}`,
            ...contextProps,
            onClick: openReturned,
          }, h(IconSidePanel), t('lens.openFile')) : null))
    }

    const LENSES = [
      { key: 'skill', component: SkillRow },
      { key: 'github_fetch', component: GithubFetchRow },
      { key: 'paseo_sync', component: PaseoSyncRow },
    ]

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

    const LSP_TITLE_KEYS = {
      goToDefinition: 'findDefinition',
      findReferences: 'findReferences',
      goToImplementation: 'findImplementation',
      hover: 'hoverSymbol',
    }

    const WEB_FETCH_FAILURE_KEYS = {
      WEB_FETCH_DNS_FAILED: 'dns',
      WEB_FETCH_CONNECTION_REFUSED: 'refused',
      WEB_FETCH_CONNECTION_TIMEOUT: 'connectionTimeout',
      WEB_FETCH_CERTIFICATE_INVALID: 'certificate',
      WEB_FETCH_CONNECTION_INTERRUPTED: 'interrupted',
      WEB_FETCH_NETWORK_UNREACHABLE: 'unreachable',
      WEB_FETCH_NETWORK_ERROR: 'network',
    }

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

    function nativeToolIcon(toolName) {
      if (toolName === 'read' || toolName === 'web_fetch' || toolName.startsWith('document_') || toolName.startsWith('office_')) return h(IconBrowseOutlineRegular, { size: 14 })
      if (toolName === 'write' || toolName === 'edit' || toolName === 'apply_patch') return h(IconEditOutlineRegular, { size: 14 })
      if (toolName === 'bash' || toolName === 'pwsh') return h(IconApiOutlineRegular, { size: 14 })
      if (toolName === 'grep' || toolName === 'glob' || toolName === 'lsp' || toolName.startsWith('session_')) return h(IconSearchOutlineRegular, { size: 14 })
      if (toolName === 'web_search') return h(IconGlobeOutlineRegular, { size: 14 })
      if (AGENT_TOOLS.has(toolName)) return h(IconUsersOutlineRegular, { size: 14 })
      if (toolName.startsWith('schedule_')) return h(IconClockOutlineRegular, { size: 14 })
      if (toolName.endsWith('_goal')) return h(IconGoalOutlineRegular, { size: 14 })
      if (toolName.startsWith('cordis_')) return h(IconCordisPluginOutlineRegular, { size: 14 })
      if (toolName.startsWith('terminal_')) return h(IconCodeOutlineRegular, { size: 14 })
      if (toolName.startsWith('job_') || toolName.startsWith('team_task_')) return h(IconChecklistOutlineRegular, { size: 14 })
      if (toolName === 'workflow' || toolName === 'ralph') return h(IconBranchOutlineRegular, { size: 14 })
      return h(IconSparkleRegular, { size: 14 })
    }

    function nativeToolTitleKey(toolName, args) {
      if (toolName === 'lsp' && typeof args?.operation === 'string' && Object.hasOwn(LSP_TITLE_KEYS, args.operation)) {
        return `tool.title.${LSP_TITLE_KEYS[args.operation]}`
      }
      if (toolName === 'cordis_inspect') {
        return args?.query === undefined ? 'tool.title.inspectProviders' : 'tool.title.queryRuntime'
      }
      return `tool.title.${NATIVE_TITLE_KEYS[toolName] ?? 'generic'}`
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

    async function resolveSubagentAddress(sessions, parent, reference) {
      if (reference === 'lead') return undefined
      let current = parent
      const visited = new Set()
      for (let address = sessions.subagentAddress(current); address !== undefined; address = sessions.subagentAddress(current)) {
        if (visited.has(current)) return undefined
        visited.add(current)
        current = address.parentSessionId
      }
      let target
      for (const name of reference.split('/')) {
        const catalog = () => sessions.list.getSnapshot().projectionsBySession?.[current]?.values?.subagentCatalog ?? []
        let entry = catalog().find(item => item.name === name)
        if (entry === undefined) {
          await sessions.refreshProjections(current)
          entry = catalog().find(item => item.name === name)
        }
        if (entry === undefined || entry.mode === 'external') return undefined
        target = { parentSessionId: current, childSessionId: entry.id, mode: entry.mode }
        current = entry.id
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
      if (/(?:^|\/)\.dsh\/fs\/board(?:\/|$)/.test(norm)) {
        const tm = /(?:^|\/)\.dsh\/fs\/board\/tasks\/([^/]+?)(?:\.notes\.jsonl|\.md)$/.exec(norm)
        const rawStem = tm?.[1] ?? ''
        const pathTaskId = rawStem && !rawStem.startsWith('_') && !rawStem.startsWith('new-') && !rawStem.endsWith('.conflict') ? rawStem : ''
        const commit = lastMatchingCommit(commits, c => (typeof c?.uid === 'string' && c.uid) || (typeof c?.id === 'string' && c.id))
        const uid = typeof commit?.uid === 'string' && commit.uid ? commit.uid : ''
        const taskId = (typeof commit?.id === 'string' && commit.id ? commit.id : '') || pathTaskId
        return {
          kind: 'board',
          panelId: 'task-board',
          ...(taskId ? { taskId } : {}),
          ...(uid ? { uid } : {}),
        }
      }
      if (/(?:^|\/)\.dsh\/ro\/board(?:\/|$)/.test(norm)) {
        return { kind: 'board', panelId: 'task-board' }
      }
      if (/(?:^|\/)\.dsh\/fs\/memorials(?:\/|$)/.test(norm)) {
        const mm = /(?:^|\/)\.dsh\/fs\/memorials\/([^/]+)(?:\/(.*))?$/.exec(norm)
        const seg = mm?.[1] ?? ''
        const sub = mm?.[2] ?? ''
        const pathMemId = seg && !seg.startsWith('_') && !seg.startsWith('new-') && !seg.endsWith('.error.json') && !seg.endsWith('.conflict.md') ? seg : ''
        const revMatch = /^revisions\/v(\d+)\.md$/.exec(sub)
        const pathVersion = revMatch ? Number(revMatch[1]) : 0
        const commit = lastMatchingCommit(commits, c => typeof c?.id === 'string' && c.id)
        const memorialId = (typeof commit?.id === 'string' && commit.id ? commit.id : '') || pathMemId
        const version = Number.isInteger(commit?.version) && commit.version > 0 ? commit.version : (pathVersion > 0 ? pathVersion : 0)
        return {
          kind: 'memorial',
          panelId: 'memorial',
          ...(memorialId ? { memorialId } : {}),
          ...(version > 0 ? { version } : {}),
        }
      }
      if (/(?:^|\/)\.dsh\/ro\/config\/memorial\.ya?ml$/.test(norm) || /(?:^|\/)\.dsh\/boards\/[^/]+\.board\.json$/.test(norm)) {
        return { kind: 'memorial', panelId: 'memorial' }
      }
      if (/(?:^|\/)\.dsh\/canvases(?:\/|$)/.test(norm) || /\.canvas\.(?:tsx|html|svg)$/i.test(norm)) {
        return { kind: 'canvas', tabId: 'dsh-canvas', path: rawPath }
      }
      if (/(?:^|\/)\.dsh\/fs\/roles(?:\/|$)/.test(norm)) {
        const rm = /(?:^|\/)\.dsh\/fs\/roles\/([^/]+)(?:\/(?:ROLE\.md|skills\/([^/]+)\/SKILL\.md))?$/.exec(norm)
        const seg = rm?.[1] ?? ''
        const pathRoleId = seg && seg !== 'sessions' && !seg.startsWith('_') && !seg.endsWith('.error.json') && !seg.endsWith('.conflict.md') ? seg : ''
        const pathSkill = rm?.[2] ?? ''
        const commit = lastMatchingCommit(commits, c => typeof c?.roleId === 'string' && c.roleId)
        const roleId = (typeof commit?.roleId === 'string' && commit.roleId ? commit.roleId : '') || pathRoleId
        const skill = (typeof commit?.skill === 'string' && commit.skill ? commit.skill : '') || pathSkill
        return {
          kind: 'roles',
          panelId: 'roles',
          ...(roleId ? { roleId } : {}),
          ...(skill ? { skill } : {}),
        }
      }
      if (/(?:^|\/)\.dsh\/fs\/snippets(?:\/|$)/.test(norm)) {
        const sm = /(?:^|\/)\.dsh\/fs\/snippets\/([^/]+)\.md$/.exec(norm)
        const rawStem = sm?.[1] ?? ''
        const pathSnippetId = rawStem && !rawStem.startsWith('_') && !rawStem.endsWith('.conflict') ? rawStem : ''
        const commit = lastMatchingCommit(commits, c => (typeof c?.id === 'string' && c.id) || (typeof c?.safeId === 'string' && c.safeId))
        const snippetId = (typeof commit?.id === 'string' && commit.id ? commit.id : '')
          || (typeof commit?.safeId === 'string' && commit.safeId ? commit.safeId : '')
          || pathSnippetId
        return {
          kind: 'snippets',
          panelId: 'prompt-shortcut',
          ...(snippetId ? { snippetId } : {}),
        }
      }
      if (/(?:^|\/)\.dsh\/(?:fs|ro)\/paseo(?:\/|$)/.test(norm)) {
        const pm = /(?:^|\/)\.dsh\/fs\/paseo\/triggers\/([^/]+)\.ya?ml$/.exec(norm)
        const trigger = pm?.[1] ?? ''
        return {
          kind: 'paseo',
          panelId: 'paseo-hub',
          ...(trigger ? { trigger } : {}),
        }
      }
      if (/(?:^|\/)\.dsh\/fs\/prefs\/session-groups\.ya?ml$/.test(norm)) {
        return { kind: 'session-groups', panelId: 'session-groups' }
      }
      if (/(?:^|\/)\.dsh\/ro\/acp(?:\/|$)/.test(norm) || /(?:^|\/)\.dsh\/run\/[^/]+\/view\/agents(?:\/|$)/.test(norm)) {
        return { kind: 'acp', panelId: 'acp-workbench' }
      }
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
        ...(sid ? { sessionId: sid } : {}),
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
          return { sessionId: decodeURIComponent(id), path: segments.map(decodeURIComponent).join('/') }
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
        const forgePanel = ctx.get?.('remote.forgePanel') ?? ctx.remote?.['forgePanel']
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

    function createAugmentLens(ctx, checkoutResolver) {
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

      const openSubagent = async (parent, reference) => {
        try {
          const address = await resolveSubagentAddress(ctx.sessions, parent, reference)
          if (address === undefined || address.mode === 'external') return
          const query = new URLSearchParams({ parent: address.parentSessionId, mode: address.mode })
          ctx.sidebarRight.openResource(`dsh-resource://subagentchat/session/${encodeURIComponent(address.childSessionId)}?${query}`, {
            kind: 'subagentchat',
            preferNewPane: true,
          })
        } catch (error) {
          console.error('[dsh-tool-lens] open subagent failed:', error)
        }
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

      function FailedToolRow({ toolName, block, cwd, home, inspect, useDisclosure, t }) {
        const { expanded, toggle } = useDisclosure()
        const { raw, args } = parseArgs(block)
        const summary = failedToolSummary(toolName, block, cwd, home)
        const output = resultText(block)
        const code = 'kind' in block ? block.error?.code : undefined
        const errorBadge = toolName === 'web_fetch' && typeof code === 'string' && Object.hasOwn(WEB_FETCH_FAILURE_KEYS, code)
          ? t(`tool.webFetch.failure.${WEB_FETCH_FAILURE_KEYS[code]}`)
          : output !== null ? firstNonEmptyLine(output) : ''
        const displaySummary = summary || errorBadge
        const summaryIsError = summary === '' && errorBadge !== ''
        const showErrorBadge = summary !== '' && errorBadge !== ''
        const proposed = proposedEditDiffs(toolName, args, cwd, home)
        const inputText = proposed && DiffBlock ? null : formatInputText(args, raw)
        const expandable = inputText !== null || output !== null || (proposed !== null && Boolean(DiffBlock))
        const open = expanded && expandable
        const title = t(nativeToolTitleKey(toolName, args))
        const proposedNode = proposed && DiffBlock
          ? h('div', { className: 'dtl-diff-wrap' },
            h('span', { className: 'dtl-diff-head' }, tt('row.proposedDiff')),
            h(DiffBlock, { diffs: proposed, labels: diffLabelsOf(t), maxLines: 10, className: 'dtl-diff' }))
          : null

        return h('div', { className: 'dtl-card', 'data-inspect-scope': '', 'data-tool': toolName, 'data-state': 'error' },
          h(DisclosureRow, {
            rowClassName: 'dtl-row',
            icon: nativeToolIcon(toolName),
            title,
            running: false,
            open,
            expandable,
            expandOnRowClick: true,
            keepContentWhenOpen: true,
            onToggle: toggle,
            collapsedContent: displaySummary ? h(React.Fragment, null,
              h('span', { className: 'dtl-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
              h('span', { className: `dtl-summary${summaryIsError ? ' dtl-error' : ''}`, title: displaySummary }, h(TextShimmer, null, displaySummary)),
              showErrorBadge ? errorTag(errorBadge) : null) : null,
          },
          open ? renderIoBody(inputText, output, true, inspect, t, proposedNode) : null))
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
          actions.push(h(Action, { key: 'sub', icon: IconChat, label: tt('lens.subagent'), title: tt('lens.subagentTitle'), onClick: () => openSubagent(sessionId, child) }))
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

        let panel = null
        if (list === 'diffs' && edits.length > 0) {
          panel = h(ItemList, {
            items: edits.slice(0, LIST_CAP).map(file => {
              const resolved = resolveFilePathFor(cwd, file.path)
              return {
                key: file.path,
                icon: h(FileTypeIcon, { path: file.path, size: 14 }),
                primary: displayPath(file.path, cwd, home) || file.path,
                title: tt('lens.diffTitle'),
                contextProps: resolved ? getTriggerProps(() => ({ kind: 'file', value: { sessionId, path: resolved } })) : undefined,
                onClick: () => triggerGitChange(file.path),
              }
            }),
            more: edits.length - LIST_CAP,
          })
        } else if (list === 'files' && files.length > 0) {
          panel = h(ItemList, {
            items: files.slice(0, LIST_CAP).map(file => ({
              key: file.path,
              icon: h(FileTypeIcon, { path: file.path, size: 14 }),
              primary: file.path,
              secondary: file.count && !(file.lines?.length > 1) ? `${file.count}` : undefined,
              lines: file.lines?.length > 1 ? file.lines : undefined,
              onLineClick: line => openFile(file.path, { line }),
              contextProps: getTriggerProps(() => ({ kind: 'file', value: { sessionId, path: file.path, ...(file.line ? { line: file.line } : {}) } })),
              onClick: () => openFile(file.path, file.line ? { line: file.line } : undefined),
            })),
            more: files.length - LIST_CAP,
          })
        } else if (list === 'links' && links.length > 0) {
          panel = h(ItemList, {
            items: links.slice(0, LIST_CAP).map((link, i) => ({
              key: `${i}:${link.url}`,
              icon: h(IconGlobeOutlineRegular, { size: 14 }),
              primary: link.title || link.url,
              secondary: hostOf(link.url),
              title: link.url,
              contextProps: getTriggerProps(() => ({ kind: 'url', value: { sessionId, url: link.url } })),
              onClick: event => openUrl(link.url, event),
            })),
            more: links.length - LIST_CAP,
          })
        }

        return h('div', { className: 'dtl-wrap', 'data-tool-lens': toolName, 'data-open': list !== null || diffOutside || undefined },
          inner,
          h('div', { className: 'dtl-float', role: 'toolbar', 'aria-label': tt('lens.actions') },
            ...actions,
            diffOutside ? h('span', { key: 'diff-hint', className: 'dtl-hint', role: 'status' }, tt('lens.diffOutside')) : null),
          panel)
      }

      function ItemList({ items, more }) {
        return h('ul', { className: 'dtl-list' },
          ...items.map(item => h('li', { key: item.key, className: 'dtl-item-row' },
            h('button', {
              type: 'button',
              className: 'dtl-btn dtl-item',
              title: item.title ?? item.primary,
              ...item.contextProps,
              onClick: item.onClick,
            },
            item.icon,
            h('span', { className: 'dtl-item-primary' }, item.primary),
            item.secondary ? h('span', { className: 'dtl-item-secondary' }, item.secondary) : null),
            item.lines ? h('span', { className: 'dtl-lines' },
              item.lines.slice(0, MAX_LINE_JUMPS).map(line => h('button', {
                key: line,
                type: 'button',
                className: 'dtl-line-btn',
                title: `${item.primary}:${line}`,
                onClick: event => { event.stopPropagation(); item.onLineClick(line) },
              }, `:${line}`)),
              item.lines.length > MAX_LINE_JUMPS ? h('span', { className: 'dtl-item-secondary' }, `+${item.lines.length - MAX_LINE_JUMPS}`) : null) : null)),
          more > 0 ? h('li', { key: 'more', className: 'dtl-item-more' }, fill(tt('lens.more'), more)) : null)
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
      },
    }

    return {
      inject: ['slots', 'locale', 'sessions', 'remote', 'remote.skills', 'sidebarRight'],
      apply(ctx) {
        for (const [lang, dict] of Object.entries(DICTS)) {
          ctx.effect(() => ctx.locale.register(NS, lang, dict), `tool-lens: ${lang}`)
        }


        const resolver = createSkillResolver(ctx)
        const checkoutResolver = createCheckoutResolver(ctx)
        const convT = ctx.locale.bind('conversation')
        const PaseoSyncBound = props => {
          React.useSyncExternalStore(subscribeLocale, localeSnapshot)
          return h(PaseoSyncRow, { ...props, ct: convT })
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

        for (const lens of LENSES) {
          ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
            name: 'tool.call.toolview',
            key: lens.key,
            priority: PRIORITY,
            locale: NS,
            ...(sessionInject[lens.key] ? { inject: sessionInject[lens.key] } : {}),
          }, lens.key === 'paseo_sync' ? PaseoSyncBound : lens.component))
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

        const AugmentedRow = createAugmentLens(ctx, checkoutResolver)
        for (const key of AUGMENTED) {
          ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
            name: 'tool.call.toolview',
            key,
            priority: AUGMENT_PRIORITY,
            locale: 'conversation',
            ...(FILE_INJECT_TOOLS.has(key) ? { inject: fileInject } : {}),
          }, AugmentedRow))
        }

        const tt = ctx.locale.bind(NS)
        const subscribeLocale = fn => ctx.locale.subscribe(fn)
        const localeSnapshot = () => ctx.locale.getSnapshot()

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
            title: Tooltip ? undefined : action.title,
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
              const callId = event.data.message?.source?.callId == null ? '' : String(event.data.message.source.callId)
              return callId ? { id, role: 'update', kind: 'committed', turn, step, callId, seq: event.seq } : null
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
            if (prev && prev.firstSeq === firstSeq && prev.committed === committed && prev.named === named) return state
            calls.set(info.callId, { firstSeq, committed, named })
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
                for (let i = 1; i < active.length; i++) {
                  anchorSeq = edge === 'start'
                    ? Math.min(anchorSeq, active[i].firstSeq)
                    : Math.max(anchorSeq, active[i].firstSeq)
                }
                const data = current?.data?.turn === state.turn && current.data.step === state.step && current.data.count === count
                  ? current.data
                  : { turn: state.turn, step: state.step, count }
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
          const { turn, step, count } = node.data
          const label = fill(t('batch.label'), count)
          const canInspect = typeof inspectRequest === 'function'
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
          return h('div', { className: 'dtl-batch-head', 'data-tool-batch-count': count, 'data-tool-batch-step': step },
            h('span', { className: 'dtl-batch-corner dtl-batch-corner-top', 'aria-hidden': true }),
            canInspect && Tooltip ? h(Tooltip, { label: t('batch.inspect'), side: 'top', delayMs: 400, portal: true }, badge) : badge,
            h('span', { className: 'dtl-batch-line', 'aria-hidden': true }))
        }

        function BatchTailView({ node }) {
          return h('div', { className: 'dtl-batch-tail', 'aria-hidden': true, 'data-tool-batch-count': node.data.count },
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
      'client.css': { text: () => `.dtl-card{display:flex;flex-direction:column}.dtl-row{min-width:0}.dtl-btn{display:inline-flex;align-items:center;min-width:0;margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;cursor:pointer;text-align:left}.dtl-btn:focus-visible,.dtl-chip:focus-visible,.dtl-line-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}.dtl-btn:focus-visible{border-radius:var(--dsw-radius-xs,4px)}.dtl-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}.dtl-summary{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}.dtl-error{color:var(--dsw-alias-state-error-primary)}.dtl-stopped{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}.dtl-err-badge{flex:0 1 auto;min-width:0;max-width:min(45%,300px);margin-left:8px;gap:5px}.dtl-err-dot{flex:none;width:4px;height:4px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-state-error-primary)}.dtl-err-text{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.dtl-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;margin:4px 0 4px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}.dtl-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto;overscroll-behavior:contain}.dtl-io-sec::-webkit-scrollbar-thumb,.dtl-pre::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-sm)}.dtl-io-sec::-webkit-scrollbar-track,.dtl-pre::-webkit-scrollbar-track{margin:6px 0}.dtl-io-div{grid-column:1/-1;height:.5px;background:var(--dsw-alias-border-l2)}.dtl-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}.dtl-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}.dtl-io-text[data-error],.dtl-pre[data-error]{color:var(--dsw-alias-state-error-primary)}.dtl-link{gap:4px;flex:0 1 auto;min-width:0;border-radius:var(--dsw-radius-xs,4px)}.dtl-link .dtl-summary{text-decoration:underline dotted;text-decoration-color:currentColor;text-decoration-thickness:1px;text-underline-offset:3px}.dtl-link-icon{display:inline-flex;flex:none;opacity:0;transition:opacity .1s}.dtl-link-icon svg,.dtl-panel-action svg,.dtl-chip svg{width:12px;height:12px}@media (hover:hover){.dtl-row:hover .dtl-link-icon{opacity:.7}.dtl-link:hover .dtl-summary{color:var(--dsw-alias-label-secondary)}.dtl-link:hover .dtl-link-icon{opacity:1;color:var(--dsw-alias-label-secondary)}.dtl-panel-action:hover,.dtl-chip:hover,.dtl-item-row:hover{background:var(--dsw-alias-interactive-bg-hover-solid);color:var(--dsw-alias-label-primary)}.dtl-wrap:hover>.dtl-float{opacity:1;pointer-events:auto}.dtl-item-row:hover .dtl-item{color:var(--dsw-alias-label-primary)}.dtl-line-btn:hover{border-color:var(--dsw-alias-border-l4);color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}.dtl-doc-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}.dtl-batch-tag:is(button):hover{color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-interactive-bg-hover)}}@media (hover:none),(pointer:coarse){.dtl-link-icon{opacity:.7}}.dtl-link:focus-visible .dtl-link-icon{opacity:1}.dtl-hint{flex:none;margin-left:8px;font-size:12px;color:var(--dsw-alias-state-error-primary);white-space:nowrap}.dtl-body{display:flex;flex-direction:column}.dtl-diff.dtl-diff{margin:4px 0 4px 4px}.dtl-diff-wrap{display:flex;flex-direction:column;gap:2px;min-width:0}.dtl-diff-head{margin:2px 0 0 6px;font-size:11px;color:var(--dsw-alias-label-tertiary)}.dtl-diff-stat{flex:none;margin-left:8px;white-space:nowrap;font-family:var(--ds-font-family-code);font-size:calc(var(--dsh-content-font-size-secondary,13px) - 2px);font-variant-numeric:tabular-nums}.dtl-diff-add{color:var(--dsw-alias-state-success-primary)}.dtl-diff-del{color:var(--dsw-alias-state-error-primary)}.dtl-panel{display:flex;flex-direction:column;max-height:260px;margin:4px 0 4px 4px;overflow:hidden;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block)}.dtl-panel-head{display:flex;flex:none;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px 6px 12px;border-bottom:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-markdown-code-block-banner)}.dtl-panel-label{color:var(--dsw-alias-label-caption);font-size:11px;font-weight:500;line-height:16px;letter-spacing:.04em;text-transform:uppercase}.dtl-panel-action{gap:4px;padding:2px 6px;border-radius:var(--dsw-radius-sm,6px);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px}.dtl-pre{min-height:0;margin:0;padding:10px 12px 12px;overflow:auto;overscroll-behavior:contain;white-space:pre-wrap;overflow-wrap:anywhere;font:var(--dsw-font-markdown-code-block-small);color:var(--dsw-alias-label-secondary)}.dtl-wrap{position:relative}.dtl-float{position:absolute;top:0;right:0;display:flex;align-items:center;gap:4px;height:calc(24px + var(--dsh-content-font-delta,0px));padding-left:20px;background:linear-gradient(to right,transparent,var(--dsw-alias-bg-base) 18px);opacity:0;pointer-events:none;transition:opacity 100ms ease}.dtl-wrap:focus-within>.dtl-float,.dtl-wrap[data-open]>.dtl-float{opacity:1;pointer-events:auto}.dtl-chip{display:inline-flex;align-items:center;gap:4px;max-width:220px;height:20px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:999px;corner-shape:round;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;cursor:pointer}.dtl-chip svg{flex:none}.dtl-chip[aria-pressed=true]{color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover-solid)}.dtl-list{container-type:inline-size;display:flex;flex-direction:column;max-height:240px;margin:4px 0 4px 4px;padding:4px;overflow:auto;overscroll-behavior:contain;list-style:none;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block)}.dtl-item-row{display:flex;align-items:center;gap:6px;width:100%;padding:2px 6px;border-radius:var(--dsw-radius-sm,6px)}.dtl-item{display:flex;flex:1 1 auto;align-items:center;gap:6px;min-width:0;padding:2px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}.dtl-item-primary{flex:1 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.dtl-item-secondary{flex:none;max-width:40%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--dsw-alias-label-caption);font-size:11px}.dtl-lines{display:inline-flex;flex:none;align-items:center;gap:3px;flex-wrap:nowrap}.dtl-line-btn{padding:0 5px;height:18px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-tertiary);font:11px/16px var(--ds-font-family-code,monospace);cursor:pointer}.dtl-item-more{padding:3px 8px;color:var(--dsw-alias-label-caption);font-size:11px}.dtl-doc-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;align-self:center;flex:none;box-sizing:border-box;height:24px;max-width:136px;padding:0 8px;border:0;box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l4,var(--dsw-alias-border-l3));border-radius:var(--dsw-radius-sm,6px);background:none;color:var(--dsw-alias-label-primary);font-family:var(--dsw-font-family,inherit);font-size:11px;line-height:16px;white-space:nowrap;cursor:pointer;transition:background-color .12s ease,color .12s ease}.dtl-doc-btn svg{flex:none}.dtl-doc-label{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.dtl-doc-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px;background:var(--dsw-alias-interactive-bg-hover)}[data-slot="sidebar.right.tab.document.actions"]>[data-slot-item]:has(>.dtl-doc-btn):has(~[data-slot-item]>*)>.dtl-doc-btn{margin-inline-end:6px}[data-slot="sidebar.right.tab.document.actions"]>[data-slot-item]:has(>*)~[data-slot-item]>.dtl-doc-btn{margin-inline-start:6px}.dtl-doc-btn-lg{height:32px;max-width:none;padding:0 14px 0 12px;gap:6px;border-radius:var(--dsw-radius-md,8px);font-size:13px;box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l2)}.dtl-batch-head,.dtl-batch-tail{display:flex;align-items:center;gap:6px;margin-left:2px;user-select:none}.dtl-batch-head{height:20px;margin-top:2px}.dtl-batch-tail{height:6px;margin-bottom:2px}.dtl-batch-corner{flex:none;width:6px;border-left:1px solid var(--dsw-alias-border-l3)}.dtl-batch-corner-top{height:8px;align-self:flex-end;border-top:1px solid var(--dsw-alias-border-l3);border-top-left-radius:4px}.dtl-batch-corner-bot{height:6px;align-self:flex-start;border-bottom:1px solid var(--dsw-alias-border-l3);border-bottom-left-radius:4px}.dtl-batch-tag{flex:none;padding:1px 5px;border-radius:var(--dsw-radius-xs,4px);color:var(--dsw-alias-label-caption);font-size:11px;line-height:16px;transition:background-color .12s ease,color .12s ease}.dtl-batch-label{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}.dtl-batch-line{flex:1 1 auto;min-width:12px;height:1px;background:var(--dsw-alias-border-l2)}@container (max-width:460px){.dtl-item-row{flex-wrap:wrap;row-gap:4px}.dtl-item{flex:1 1 160px}.dtl-lines{flex-wrap:wrap;padding-left:20px}.dtl-doc-btn:not(.dtl-doc-btn-lg){padding:0 6px}.dtl-doc-btn:not(.dtl-doc-btn-lg) .dtl-doc-label{display:none}}@media (max-width:600px){.dtl-item-row{flex-wrap:wrap;row-gap:4px}.dtl-item{flex:1 1 160px}.dtl-lines{flex-wrap:wrap;padding-left:20px}.dtl-doc-btn:not(.dtl-doc-btn-lg){padding:0 6px}.dtl-doc-btn:not(.dtl-doc-btn-lg) .dtl-doc-label{display:none}}@media (max-width:768px){.dtl-err-badge{max-width:min(60%,220px)}.dtl-item-secondary{max-width:35%}}@media (max-width:768px),(hover:none),(pointer:coarse){.dtl-float{position:static;opacity:1;pointer-events:auto;height:auto;padding-left:0;background:none;margin-top:4px;flex-wrap:wrap}}@media (pointer:coarse){.dtl-chip{min-height:36px;padding:0 12px;font-size:12px}.dtl-panel-action{min-height:36px;padding:4px 10px}.dtl-item{min-height:36px;padding:6px 4px}.dtl-line-btn{min-height:36px;padding:0 10px;font-size:12px}.dtl-doc-btn:not(.dtl-doc-btn-lg){height:auto;min-height:36px;min-width:36px}.dtl-doc-btn-lg{min-height:36px}}@media (prefers-reduced-motion:reduce){.dtl-float,.dtl-link-icon,.dtl-doc-btn,.dtl-batch-tag{transition:none}}` },
    },
  }),
})
