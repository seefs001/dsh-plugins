window.__ModuleLoader__.load({
  id: 'dsh-tool-lens',
  chunk: 'client.inspect.js',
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
      IconChevronDownOutlineRegular,
      IconChevronUpOutlineRegular,
      IconClockOutlineRegular,
      IconCodeOutlineRegular,
      IconCordisPluginOutlineRegular,
      IconEditOutlineRegular,
      IconGlobeOutlineRegular,
      IconGoalOutlineRegular,
      IconHubOutlineRegular,
      IconLayersOutlineRegular,
      InspectButton,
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

    function formatInputText(args, raw) {
      if (args !== null && Object.keys(args).length > 0) return JSON.stringify(args, null, 2)
      const trimmed = raw.trim()
      return trimmed && trimmed !== '{}' ? trimmed : null
    }

    function createInspectViews(api) {
      const {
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
        nonEmptyText,
        hostOf,
        fill,
        tt,
        ctx,
        Action,
        lookupSubagent,
        resolveSubagentAddress,
      } = api

      const IconChat = () => h('svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 16 16', fill: 'none', strokeWidth: 1, 'aria-hidden': true },
        h('path', { d: 'M3 3.5h10v7H7l-3 2.5v-2.5H3z', stroke: 'currentColor', strokeWidth: 1.1, strokeLinejoin: 'round' }))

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

      function nativeToolIcon(toolName) {
        const Icon = toolName === 'read' || toolName === 'web_fetch' || toolName.startsWith('document_') || toolName.startsWith('office_') ? IconBrowseOutlineRegular
          : toolName === 'write' || toolName === 'edit' || toolName === 'apply_patch' ? IconEditOutlineRegular
            : toolName === 'bash' || toolName === 'pwsh' ? IconApiOutlineRegular
              : toolName === 'grep' || toolName === 'glob' || toolName === 'lsp' || toolName.startsWith('session_') ? IconSearchOutlineRegular
                : toolName === 'web_search' ? IconGlobeOutlineRegular
                  : AGENT_TOOLS.has(toolName) ? IconUsersOutlineRegular
                    : toolName.startsWith('schedule_') ? IconClockOutlineRegular
                      : toolName.endsWith('_goal') ? IconGoalOutlineRegular
                        : toolName.startsWith('cordis_') ? IconCordisPluginOutlineRegular
                          : toolName.startsWith('terminal_') ? IconCodeOutlineRegular
                            : toolName.startsWith('job_') || toolName.startsWith('team_task_') ? IconChecklistOutlineRegular
                              : toolName === 'workflow' || toolName === 'ralph' ? IconBranchOutlineRegular
                                : IconSparkleRegular
        return h(Icon, { size: 14 })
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

      function SkillOutputView({ renderFactorySlot, output, path, isError }) {
        const [failed, setFailed] = React.useState(false)
        const onLoadFailure = React.useCallback(() => setFailed(true), [])
        const fallback = h('pre', { className: 'dtl-pre', 'data-error': isError || undefined }, output)
        if (isError || failed || typeof renderFactorySlot !== 'function' || typeof output !== 'string' || !output) {
          return fallback
        }
        return h('div', { className: 'dtl-code-view' },
          renderFactorySlot('code.viewer', {
            code: output,
            path: path || 'SKILL.md',
            wrap: true,
            partial: false,
            onLoadFailure,
          }, { fallback }))
      }

      function SkillRow(props) {
        const { phase, block, inspect, sessionId, t, openSkill, renderFactorySlot, useDisclosure, useContextMenu } = props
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
              h(SkillOutputView, { renderFactorySlot, output, path: skillFilePath || 'SKILL.md', isError: state === 'error' })),
            inspect === undefined ? null : h(InspectButton, { label: t('skill.inspect'), onClick: inspect })) : null))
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
        const job = (payload?.kind ?? args?.kind) === 'log'
          ? payload?.jobId ?? payload?.job_id ?? args?.jobId ?? args?.job_id : null
        const jobLabel = typeof job === 'string' || typeof job === 'number' ? String(job).trim() : ''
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
                typeof payload.title === 'string' && payload.title !== payload.summary ? payload.title : '',
                typeof payload.summary === 'string' && payload.summary ? payload.summary : '',
                jobLabel ? `${t('githubFetch.log')} #${jobLabel}` : '',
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

        return h('div', { className: 'dtl-card dtl-card-err', 'data-inspect-scope': '', 'data-tool': toolName, 'data-state': 'error' },
          h(DisclosureRow, {
            rowClassName: 'dtl-row dtl-row-err',
            leadingClassName: 'dtl-err-lead',
            titleClassName: 'dtl-err-title',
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
            item.secondary ? h('span', { className: 'dtl-item-secondary', title: item.secondary }, item.secondary) : null),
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

      function DetailPanel({ list, edits, files, links, cwd, home, sessionId, getTriggerProps, fileTrigger, triggerGitChange, openFile, openUrl }) {
        if (list === 'diffs' && edits.length > 0) {
          return h(ItemList, {
            items: edits.slice(0, LIST_CAP).map(file => {
              return {
                key: file.path,
                icon: h(FileTypeIcon, { path: file.path, size: 14 }),
                primary: displayPath(file.path, cwd, home) || file.path,
                title: `${file.path} · ${tt('lens.diffTitle')}`,
                contextProps: fileTrigger(file.path),
                onClick: () => triggerGitChange(file.path),
              }
            }),
            more: edits.length - LIST_CAP,
          })
        }
        if (list === 'files' && files.length > 0) {
          return h(ItemList, {
            items: files.slice(0, LIST_CAP).map(file => ({
              key: file.path,
              icon: h(FileTypeIcon, { path: file.path, size: 14 }),
              primary: file.path,
              secondary: file.count && !(file.lines?.length > 1) ? `${file.count}` : undefined,
              lines: file.lines?.length > 1 ? file.lines : undefined,
              onLineClick: line => openFile(file.path, { line }),
              contextProps: fileTrigger(file.path, file.line),
              onClick: () => openFile(file.path, file.line ? { line: file.line } : undefined),
            })),
            more: files.length - LIST_CAP,
          })
        }
        if (list === 'links' && links.length > 0) {
          return h(ItemList, {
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
        return null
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
            const btn = row.querySelector('[data-disclosure-row] > button[aria-expanded]')
              ?? row.querySelector('[data-disclosure-row][aria-expanded]')
              ?? row.querySelector('button[aria-expanded]:not([aria-haspopup])')
            if (btn) toggles.push(btn)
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

      return { SkillRow, GithubFetchRow, PaseoSyncRow, FailedToolRow, DetailPanel, SubagentAction, BatchTopView, BatchTailView }
    }

    return { createInspectViews }
  },
  meta: () => ({
    stylesheets: {
      'client.inspect.css': { text: () => `.dtl-card{display:flex;flex-direction:column}.dtl-row{min-width:0}.dtl-link,.dtl-batch-tag,.dtl-batch-err,.dtl-batch-toggle{border-radius:var(--dsw-radius-xs,4px)}.dtl-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:1px;background:var(--dsw-alias-label-caption)}.dtl-summary{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;flex:0 1 auto;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}.dtl-error{color:var(--dsw-alias-state-error-primary)}.dtl-stopped{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}.dtl-link{gap:4px;flex:0 1 auto;min-width:0}.dtl-link .dtl-summary{text-decoration:underline dotted currentColor 1px;text-underline-offset:3px}.dtl-link-icon{display:inline-flex;flex:none;opacity:0;transition:opacity 120ms ease}.dtl-link-icon svg{width:12px;height:12px}@media (hover:hover){.dtl-row:hover .dtl-link-icon{opacity:.7}.dtl-link:hover .dtl-summary{color:var(--dsw-alias-label-secondary)}.dtl-link:hover .dtl-link-icon{opacity:1;color:var(--dsw-alias-label-secondary)}.dtl-batch-tag:is(button):hover,.dtl-batch-toggle:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}.dtl-batch-err:hover{background:var(--dsw-alias-interactive-bg-hover-danger)}}@media (hover:none),(pointer:coarse){.dtl-link-icon{opacity:.7}}.dtl-link:focus-visible .dtl-link-icon{opacity:1}.dtl-batch-head,.dtl-batch-tail{display:flex;align-items:center;gap:6px;margin-left:2px;user-select:none}.dtl-batch-head{height:20px;margin-top:2px}.dtl-batch-tail{height:6px;margin-bottom:2px}.dtl-batch-corner{flex:none;width:6px;border-left:1px solid var(--dsw-alias-border-l3)}.dtl-batch-corner-top{height:8px;align-self:flex-end;border-top:1px solid var(--dsw-alias-border-l3);border-top-left-radius:4px}.dtl-batch-corner-bot{height:6px;align-self:flex-start;border-bottom:1px solid var(--dsw-alias-border-l3);border-bottom-left-radius:4px}.dtl-batch-tag{flex:none;padding:1px 5px;color:var(--dsw-alias-label-caption);font-size:11px;line-height:16px;font-variant-numeric:tabular-nums;transition:background-color 120ms ease,color 120ms ease}.dtl-batch-label{display:inline-flex;align-items:center;gap:4px;white-space:nowrap}.dtl-batch-err{flex:none;gap:4px;height:18px;padding:0 6px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary);font-size:11px;line-height:16px;font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap;transition:background-color 120ms ease}.dtl-batch-err-dot{flex:none;width:6px;height:6px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-state-error-primary)}.dtl-batch-toggle{flex:none;gap:3px;height:18px;padding:0 5px;color:var(--dsw-alias-label-caption);font-size:11px;line-height:16px;white-space:nowrap;transition:background-color 120ms ease,color 120ms ease}.dtl-batch-line{flex:1 1 auto;min-width:12px;height:1px;background:var(--dsw-alias-border-l1)}@container (max-width:460px){.dtl-batch-toggle-lbl{display:none}}@media (max-width:600px){.dtl-batch-toggle-lbl{display:none}}@media (prefers-reduced-motion:reduce){.dtl-link-icon,.dtl-batch-tag,.dtl-batch-err,.dtl-batch-toggle{transition:none}}.dtl-body,.dtl-diff-wrap,.dtl-panel,.dtl-list{display:flex;flex-direction:column;min-width:0}.dtl-card-err{border-left:2px solid var(--dsw-alias-state-error-primary);padding-left:4px;border-radius:var(--dsw-radius-xs,4px)}.dtl-err-lead,.dtl-err-title{color:var(--dsw-alias-state-error-primary)}.dtl-err-badge{flex:0 1 auto;min-width:0;max-width:min(45%,300px);margin-left:8px;gap:5px;background:var(--dsw-alias-interactive-bg-hover-danger);color:var(--dsw-alias-state-error-primary);font-variant-numeric:tabular-nums}.dtl-err-dot{flex:none;width:6px;height:6px;border-radius:50%;corner-shape:round;background:var(--dsw-alias-state-error-primary)}.dtl-err-text,.dtl-item-primary{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}.dtl-io,.dtl-panel,.dtl-list{margin:4px 0 4px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-markdown-code-block)}.dtl-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;font:var(--dsw-font-markdown-code-block-small)}.dtl-io-sec{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto;overscroll-behavior:contain}.dtl-io-sec::-webkit-scrollbar-thumb,.dtl-pre::-webkit-scrollbar-thumb{border:2px solid transparent;background-clip:padding-box;border-radius:var(--dsw-radius-sm)}.dtl-io-sec::-webkit-scrollbar-track,.dtl-pre::-webkit-scrollbar-track{margin:6px 0}.dtl-io-div{grid-column:1/-1;height:.5px;background:var(--dsw-alias-border-l1)}.dtl-io-label{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}.dtl-io-text{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}.dtl-io-text[data-error],.dtl-pre[data-error],.dtl-diff-del{color:var(--dsw-alias-state-error-primary)}.dtl-diff.dtl-diff{margin:4px 0 4px 4px}.dtl-diff-wrap{gap:2px}.dtl-diff-head{margin:2px 0 0 6px;font-size:11px;color:var(--dsw-alias-label-tertiary)}.dtl-diff-stat{flex:none;margin-left:8px;white-space:nowrap;font-family:var(--ds-font-family-code);font-size:calc(var(--dsh-content-font-size-secondary,13px) - 2px);font-variant-numeric:tabular-nums}.dtl-diff-add{color:var(--dsw-alias-state-success-primary)}.dtl-panel{max-height:260px;overflow:hidden}.dtl-panel-head{display:flex;flex:none;align-items:center;justify-content:space-between;gap:8px;padding:6px 8px 6px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-markdown-code-block-banner)}.dtl-panel-label{color:var(--dsw-alias-label-caption);font-size:11px;font-weight:500;line-height:16px;letter-spacing:.04em;text-transform:uppercase}.dtl-panel-action,.dtl-item-row{border-radius:var(--dsw-radius-sm,8px)}.dtl-panel-action{gap:4px;padding:2px 6px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;transition:background-color 120ms ease,color 120ms ease}.dtl-panel-action svg{width:12px;height:12px}.dtl-pre{min-height:0;margin:0;padding:10px 12px 12px;overflow:auto;overscroll-behavior:contain;white-space:pre-wrap;overflow-wrap:anywhere;font:var(--dsw-font-markdown-code-block-small);color:var(--dsw-alias-label-secondary)}.dtl-code-view{display:flex;flex-direction:column;min-height:0;flex:1 1 auto}.dtl-code-view:has([data-code-viewer],[data-code-viewer-loading]){height:220px}.dtl-list{container-type:inline-size;max-height:240px;padding:4px;overflow:auto;overscroll-behavior:contain;list-style:none}.dtl-item-row{display:flex;align-items:center;gap:6px;width:100%;padding:2px 6px;transition:background-color 120ms ease}.dtl-item{display:flex;flex:1 1 auto;align-items:center;gap:6px;min-width:0;padding:2px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary)}.dtl-item-primary{flex:1 1 auto}.dtl-item-secondary{flex:0 1 auto;min-width:0;max-width:40%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:var(--dsw-alias-label-caption);font-size:11px;font-variant-numeric:tabular-nums}.dtl-lines{display:inline-flex;flex:none;align-items:center;gap:3px;flex-wrap:nowrap}.dtl-line-btn{padding:0 5px;height:18px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-tertiary);font:11px/16px var(--ds-font-family-code,monospace);font-variant-numeric:tabular-nums;cursor:pointer;transition:background-color 120ms ease,border-color 120ms ease,color 120ms ease}.dtl-line-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}.dtl-item-more{padding:3px 8px;color:var(--dsw-alias-label-caption);font-size:11px;font-variant-numeric:tabular-nums}@media (hover:hover){.dtl-panel-action:hover,.dtl-item-row:hover{background:var(--dsw-alias-interactive-bg-hover-solid);color:var(--dsw-alias-label-primary)}.dtl-item-row:hover .dtl-item{color:var(--dsw-alias-label-primary)}.dtl-line-btn:hover{border-color:var(--dsw-alias-border-l4);color:var(--dsw-alias-label-primary);background:var(--dsw-alias-interactive-bg-hover)}}@container (max-width:460px){.dtl-item-row{flex-wrap:wrap;row-gap:4px}.dtl-item{flex:1 1 160px}.dtl-lines{flex-wrap:wrap;padding-left:20px}}@media (max-width:600px){.dtl-item-row{flex-wrap:wrap;row-gap:4px}.dtl-item{flex:1 1 160px}.dtl-lines{flex-wrap:wrap;padding-left:20px}}@media (max-width:768px){.dtl-err-badge{max-width:min(60%,220px)}.dtl-item-secondary{max-width:35%}}@media (pointer:coarse){.dtl-panel-action,.dtl-item,.dtl-line-btn{min-height:36px}.dtl-panel-action{padding:4px 10px}.dtl-item{padding:6px 4px}.dtl-line-btn{padding:0 10px;font-size:12px}}@media (prefers-reduced-motion:reduce){.dtl-panel-action,.dtl-item-row,.dtl-line-btn{transition:none}}` },
    },
  }),
})
