window.__ModuleLoader__.load({
  id: 'dsh-acp-workbench',
  chunk: 'client.trace.js',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const {
      Button, CodeBlock, DiffBlock, DisclosureRow, PathLabel, ReadBlock, SearchBlock, SegmentedTabs, StateDot, Switch, Tag, TerminalBlock, TextShimmer, WebBlock, diffTotals,
      IconBranchOutlineRegular, IconBrowseOutlineRegular, IconChecklistOutlineRegular, IconEditOutlineRegular, IconGlobeOutlineRegular, IconPlayOutlineRegular, IconSearchOutlineRegular, IconSparkleRegular,
      IconChevronDownOutlineRegular, IconChevronUpOutlineRegular, IconInfoOutlineRegular, IconWarningTriangleOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const kindIcons = new Map(Object.entries({
      read: IconBrowseOutlineRegular, search: IconSearchOutlineRegular,
      edit: IconEditOutlineRegular, delete: IconEditOutlineRegular, move: IconBranchOutlineRegular,
      execute: IconPlayOutlineRegular, fetch: IconGlobeOutlineRegular, think: IconSparkleRegular, switch_mode: IconBranchOutlineRegular,
    }))

    function createTraceViews(shell) {
      const {
        EMPTY, ACTIVE_RUN, DOT, TOOL_DOT, PLAN_DOT,
        t, useT, useDiffLabels, useToolLabels, stateText, api, prefStore,
        useNative,
        Json, NativeSelect, PreviewDisclosure, useQaViews,
        firstText, extractIssueText, cancelCauseText,
        foldMod,
      } = shell
      const fold = foldMod.createFold(kindIcons)
      const {
        uniqueEvents, updateOf, validDiff, clock, stamp, number, settle, eventLabel,
        cliParentOf, compactionFacts, noticeReceipt,
        timeline, unwrap, plainText, unfence, toolFace,
        callState, callKey, cliActivities, callPermissions, projectCallRuns,
        resultBody, webAddress, webSections, numberedRead, searchResult,
      } = fold

      function Status({ state, live = true }) {
        const dotState = settle(DOT[state] ?? 'idle', live)
        return h('span', { className: 'aw-row', style: { gap: 6, flexWrap: 'nowrap' } }, h(StateDot, { state: dotState, size: dotState === 'ongoing' ? undefined : 8 }), h('span', { className: 'aw-ellipsis', title: stateText(state) }, stateText(state)))
      }

      function patchInventory(tool, blocks, frame) {
        const files = new Map(), diffs = []
        const get = path => { if (!files.has(path)) files.set(path, { path, fragments: [] }); return files.get(path) }
        for (const b of blocks) if (validDiff(b)) {
          const diff = { path: b.path, oldText: b.oldText ?? null, newText: b.newText }
          get(b.path).fragments.push(diff); diffs.push(diff)
        }
        const raw = frame?.rawKey && tool[frame.rawKey], changes = raw?.changes
        if (tool.kind === 'edit' && tool.toolCallId && raw?.call_id === tool.toolCallId && changes && typeof changes === 'object' && !Array.isArray(changes)) {
          const paths = new Set([...files.keys(), ...(Array.isArray(tool.locations) ? tool.locations : EMPTY).map(l => l?.path)])
          for (const [from, op] of Object.entries(changes)) {
            const type = op?.type
            if (!from || !(type === 'update' ? typeof op.unified_diff === 'string' && (op.move_path == null || (typeof op.move_path === 'string' && op.move_path)) : ['add','delete'].includes(type) && typeof op.content === 'string')) continue
            const path = type === 'update' && op.move_path || from
            if (paths.size && !paths.has(path)) continue
            const file = get(path)
            if (file.op !== undefined) { file.op = null; continue }
            file.op = { kind: path !== from ? 'move' : type === 'update' ? 'updateFile' : type, from, ...(type === 'update' ? { diff: op.unified_diff } : { content: op.content }) }
          }
        }
        return { files, diffs }
      }

      function PatchPreview({ inventory, frame, targets, cwd, openFile }) {
        const labels = useDiffLabels(), [selection, select] = React.useState(null)
        const { files, diffs } = inventory
        if (!files.size) return null
        const all = selection === '' && files.size > 1, file = files.get(selection) ?? files.values().next().value
        const items = all ? diffs : file.fragments, stage = frame?.stage ?? 'recorded'
        const locations = files.size > 1 ? targets.filter(l => (all ? files.has(l.path) : l.path === file.path) && (l.line > 0 || (openFile && reportedPath(l.path, cwd)))) : EMPTY
        return h('section', { className: 'aw-section aw-patch', 'aria-label': t('patch.' + stage) },
          h('div', { className: 'aw-row' }, h(Tag, { tone: 'quiet' }, t('patch.' + stage)), files.size > 1 ? h('div', { className: 'aw-patch-select' }, h('span', null, t('patchFiles', { n: files.size })),
            h(NativeSelect, {
              value: all ? '' : file.path,
              ariaLabel: t('patchFiles', { n: files.size }),
              options: [
                { value: '', label: t('patchAll') },
                ...[...files.values()].map(f => ({ value: f.path, label: (f.op ? t('patch.' + f.op.kind) + ' · ' : '') + f.path })),
              ],
              onChange: select,
            })) : null,
            items.length > 1 ? h('span', { className: 'aw-note' }, t('patchParts', { n: items.length })) : null),
          !all && file.op ? h('div', { className: 'aw-row' }, h(Tag, { tone: 'quiet' }, t('patch.' + file.op.kind)), file.op.kind === 'move' ? h(React.Fragment, null, h(PathLabel, { path: file.op.from }), ' → ', h(PathLabel, { path: file.path })) : h(PathLabel, { path: file.path })) : null,
          items.length ? h(DiffBlock, { key: all ? 'all:' : 'file:' + file.path, labels, maxLines: 10, diffs: items })
            : !all && file.op?.diff ? h('div', { className: 'aw-code-window' }, h(CodeBlock, { code: file.op.diff, lang: 'diff', diff: true, copyLabel: labels.copy, copiedLabel: labels.copied, toolbarLabels: labels }))
            : !all && file.op?.content != null ? h('div', { className: 'aw-code-window' }, h(CodeBlock, { code: file.op.content, lang: file.path.match(/\.([a-z0-9]+)$/iu)?.[1].toLowerCase() ?? 'text', copyLabel: labels.copy, copiedLabel: labels.copied, toolbarLabels: labels }))
            : all && [...files.values()].some(f => f.op?.diff) ? h('div', { className: 'aw-code-window' }, h(CodeBlock, { code: [...files.values()].map(f => f.op?.diff).filter(Boolean).join('\n'), lang: 'diff', diff: true, copyLabel: labels.copy, copiedLabel: labels.copied, toolbarLabels: labels }))
            : h('p', { className: 'aw-note' }, t('patchNoParts')),
          locations.length ? h('div', { className: 'aw-section' }, openFile ? h('span', { className: 'aw-note' }, t('patchCurrent')) : null, h(ToolTargets, { key: all ? 'all:' : 'file:' + file.path, targets: locations, cwd, openFile })) : null)
      }

      function WritePreview({ write, inventory, frame, targets, cwd, openFile, labels }) {
        const [selection, select] = React.useState(null)
        const hasPatch = inventory.files.size > 0
        const view = hasPatch ? selection ?? (frame?.stage === 'launch' ? 'input' : 'patch') : 'input'
        return h('section', { className: 'aw-section aw-write', 'aria-label': t('writeView') },
          h('div', { className: 'aw-row' }, hasPatch ? h('span', { className: 'aw-sel-f' }, h('span', { className: 'aw-note' }, t('writeView')), h(NativeSelect, {
            value: view,
            ariaLabel: t('writeView'),
            options: [{ value: 'input', label: t('writeInput') }, { value: 'patch', label: t('writePatch') }],
            onChange: select,
          })) : h(Tag, { tone: 'quiet' }, t('writeInput')),
            view === 'input' && h(PathLabel, { path: write.path })),
          view === 'patch' ? h(PatchPreview, { inventory, frame, targets, cwd, openFile }) : write.content === '' ? h('p', { className: 'aw-note' }, t('writeEmpty')) :
            h('div', { className: 'aw-code-window' }, h(CodeBlock, { code: write.content, lang: write.path.match(/\.([a-z0-9]+)$/iu)?.[1].toLowerCase() ?? 'text', copyLabel: labels.copy, copiedLabel: labels.copied, toolbarLabels: labels })))
      }

      function Block({ block }) {
        const content = block.type === 'content' ? block.content : block
        if (block.type === 'terminal') return h('p', { className: 'aw-note' }, t('terminal', { id: block.terminalId ?? '' }))
        if (content?.type === 'text') return h('div', { className: 'aw-text' }, content.text)
        if (content?.type === 'image' && content.data && /^image\/(png|jpeg|webp|gif)$/.test(content.mimeType ?? '')) {
          return h('img', { className: 'aw-img', src: `data:${content.mimeType};base64,${content.data}`, alt: t('imageResult'), loading: 'lazy' })
        }
        if (content?.type === 'resource_link') return h('div', { className: 'aw-field' },
          /^https?:\/\//iu.test(content.uri) ? h('a', { href: content.uri, target: '_blank', rel: 'noopener noreferrer' }, content.name || content.uri) : h('span', { className: 'aw-mono' }, content.name || content.uri),
          content.description ? h('p', { className: 'aw-note' }, content.description) : null)
        if (content?.type === 'resource' && typeof content.resource?.text === 'string') {
          return h('div', { className: 'aw-field' }, h('span', { className: 'aw-mono' }, content.resource.uri ?? ''), h('pre', { className: 'aw-log' }, content.resource.text))
        }
        if (content?.type === 'audio' && typeof content.data === 'string' && /^audio\/(wav|mpeg|ogg|mp4|webm)$/u.test(content.mimeType)) return h('audio', { controls: true, preload: 'none', 'aria-label': content.mimeType, src: `data:${content.mimeType};base64,${content.data}` })
        if (content?.resource?.blob || content?.data) return h('p', { className: 'aw-note' }, [t('resource'), content.resource?.uri, content.resource?.mimeType || content.mimeType].filter(Boolean).join(' · '))
        return h(Json, { label: content?.type ?? block.type ?? 'content', payload: block })
      }

      function reportedPath(path, cwd) {
        if (typeof path !== 'string' || !path.trim() || /\p{Cc}/u.test(path) || /^~(?:[\\/]|$)/u.test(path)) return null
        const windows = p => /^(?:[A-Za-z]:[\\/]|\\\\[^\\/?.][^\\/]*[\\/][^\\/]+)/u.test(p)
        if (windows(path)) return cwd?.startsWith('/') && !cwd.startsWith('//') ? null : path.replace(/\\/gu, '/')
        if (/^(?:[a-z][\w.+-]*:|\\)/iu.test(path)) return null
        if (path.startsWith('/')) return path.includes('\\') || (windows(cwd) && !path.startsWith('//')) ? null : path
        if (!cwd || (!windows(cwd) && (!cwd.startsWith('/') || path.includes('\\')))) return null
        return cwd.replace(/\\/gu, '/').replace(/\/+$/u, '') + '/' + (windows(cwd) ? path.replace(/\\/gu, '/') : path)
      }
      function ToolTargets({ targets, openFile, cwd }) {
        const [limit, setLimit] = React.useState(8)
        return h('div', { className: 'aw-locs' }, targets.slice(0, limit).map(({ path, line }) => {
          const absolute = reportedPath(path, cwd), hasLine = Number.isSafeInteger(line) && line > 0
          const label = path + (hasLine ? ':' + line : '')
          return openFile && absolute ? h('button', { type: 'button', className: 'aw-file-link', key: JSON.stringify([path, line]), title: label, onClick: () => openFile(absolute, hasLine ? { line } : undefined) }, h(PathLabel, { path: label })) : h(PathLabel, { key: JSON.stringify([path, line]), path: label })
        }), targets.length > limit ? h(Button, { size: 'sm', variant: 'ghost', onClick: () => setLimit(n => n + 16) }, t('moreTargets')) : null)
      }
      function SearchLocations({ card, openFile, cwd }) {
        const [open, setOpen] = React.useState(false)
        const locations = React.useMemo(() => {
          const seen = new Set(), result = []
          const add = (path, line) => {
            const key = JSON.stringify([path, line]); if (seen.has(key) || !reportedPath(path, cwd)) return
            result.push({ path, line }); seen.add(key)
          }
          if (card.kind === 'paths') for (const path of card.paths) add(path)
          else for (const file of card.files) for (const match of file.matches) add(file.path, match.lineNumber)
          return result
        }, [card, cwd])
        return locations.length ? h('div', { className: 'aw-section' }, h(Button, { size: 'sm', variant: 'ghost', 'aria-expanded': open, onClick: () => setOpen(!open) }, t('reportedHits', { n: locations.length })), open ? h(ToolTargets, { targets: locations, cwd, openFile }) : null) : null
      }

      function FieldList({ value, omit = [], label }) {
        if (!value || typeof value !== 'object' || Array.isArray(value)) return null
        const fields = Object.entries(value).filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v) && !omit.includes(v)).slice(0, 8)
        return fields.length ? h('div', { className: 'aw-field' }, h('span', null, label), h('dl', { className: 'aw-params' }, fields.map(([key, v]) =>
          h('div', { key }, h('dt', null, key), h('dd', null, String(v).slice(0, 1000), String(v).length > 1000 ? '…' : ''))))) : null
      }

      function CommandReport({ term, face, final, cwd, labels, live, state }) {
        const [selected, select] = React.useState('stream'), gotStream = typeof term.text === 'string'
        const distinct = gotStream && final != null && final !== term.text, useFinal = !gotStream || (distinct && selected === 'final')
        const text = useFinal ? final : term.text, clipped = useFinal ? text?.length > 32768 : term.clipped
        const running = live && state === 'in_progress' && !term.exited, { exitCode, signal } = face
        return h('section', { className: 'aw-section aw-command-report', 'aria-label': t('outputView') },
          h('div', { className: 'aw-row' }, distinct ? h('span', { className: 'aw-sel-f' }, h('span', { className: 'aw-note' }, t('outputView')), h(NativeSelect, {
            value: useFinal ? 'final' : 'stream',
            ariaLabel: t('outputView'),
            options: [{ value: 'stream', label: t('streamReport') }, { value: 'final', label: t('finalReport') }],
            onChange: select,
          })) : h(Tag, { tone: 'quiet' }, t(useFinal && final != null ? 'finalReport' : 'streamReport')),
            exitCode === 0 && h(Tag, { tone: 'quiet' }, t('exitCode', { n: 0 })), !term.exited && exitCode === undefined && !running && h('span', { className: 'aw-note' }, t('awaitingExit'))),
          !useFinal && term.partial && h('span', { className: 'aw-note' }, t('outputPartial')), clipped && h('span', { className: 'aw-note' }, t('outputTail')),
          face.command ? h(TerminalBlock, { command: face.command, output: text?.slice(-32768), cwd, labels, maxLines: 10, running,
            signal, exitCode: exitCode ?? (term.exited && !signal ? null : undefined), runStateDot: running || (!!signal || exitCode !== undefined) && !(state === 'failed' && exitCode === 0) }) :
            h(React.Fragment, null, h('span', { className: 'aw-note' }, signal ? t('terminalSignal', { signal }) : exitCode !== undefined ? t('exitCode', { n: exitCode }) : term.exited ? t('noExit') : null),
              text ? h('pre', { className: 'aw-log' }, text.slice(-32768)) : null))
      }
      function McpValue({ value, root = false, hideRootLabel = false }) {
        const [open, setOpen] = React.useState(false), [limit, more] = React.useState(8)
        if (value === undefined) return h('span', { className: 'aw-note' }, t('mcpAbsent'))
        const array = Array.isArray(value), object = value !== null && typeof value === 'object'
        if (!object) {
          const str = value === '' ? '""' : String(value), cut = str.length > 480
          return h('span', { className: 'aw-mcp-value' }, cut && !open ? str.slice(0, 480) + '…' : str, cut && h(Button, { size: 'sm', variant: 'ghost', 'aria-expanded': open, onClick: () => setOpen(!open) }, t(open ? 'mcpLess' : 'mcpMore')))
        }
        const keys = array ? null : Object.keys(value), count = array ? value.length : keys.length, shown = Math.min(limit, count), label = t(array ? 'mcpItems' : 'mcpFields', { n: count })
        const plain = v => v !== null && typeof v === 'object' && !Array.isArray(v)
        const columns = array && (root || open) && count >= 2 && count <= 128 && plain(value[0]) ? Object.keys(value[0]) : EMPTY
        const table = columns.length > 0 && columns.length <= 5 && value.every(row => plain(row) && Object.keys(row).length === columns.length && columns.every(k => Object.hasOwn(row, k) && (row[k] == null || typeof row[k] !== 'object')))
        return h('div', { className: 'aw-mcp-data' }, hideRootLabel && root && count > 0 ? null : root || !count ? h('span', { className: 'aw-note' }, label) : h(Button, { size: 'sm', variant: 'ghost', 'aria-expanded': open, onClick: () => setOpen(!open) }, label),
          table ? h('div', { className: 'aw-mcp-grid' }, h('table', { 'aria-label': t('mcpTable') }, h('thead', null, h('tr', null, h('th', { scope: 'col' }, '#'), columns.map(k => h('th', { key: k, scope: 'col' }, k)))),
            h('tbody', null, value.slice(0, shown).map((row, i) => h('tr', { key: i }, h('th', { scope: 'row' }, i + 1), columns.map(k => h('td', { key: k }, h(McpValue, { value: row[k] })))))))) :
          (root || open) && count > 0 && h('dl', null, Array.from({ length: shown }, (_, i) => { const key = array ? i : keys[i]; return h('div', { key }, h('dt', null, array ? '#' + (i + 1) : key), h('dd', null, h(McpValue, { value: value[key] }))) })),
          (root || open) && count > shown && h(Button, { size: 'sm', variant: 'ghost', onClick: () => more(n => n + 12) }, t('mcpMore')))
      }
      function McpDisplayArgs({ entries }) {
        const [limit, more] = React.useState(8)
        return h('div', { className: 'aw-mcp-data' }, h('dl', null, entries.slice(0, limit).map((entry, i) => {
          const key = firstText(entry?.display_name, entry?.name), known = key && Object.hasOwn(entry, 'value')
          return h('div', { key: i }, h('dt', null, key || '#' + (i + 1), key && firstText(entry.name) && entry.name !== key && h('small', { className: 'aw-note' }, ' · ' + entry.name)),
            h('dd', null, h(McpValue, { value: known ? entry.value : entry })))
        })), entries.length > limit && h(Button, { size: 'sm', variant: 'ghost', onClick: () => more(n => n + 12) }, t('mcpMore')))
      }
      function McpReport({ tool, face, approval }) {
        const id = React.useId(), [chosen, choose] = React.useState(null), m = face.mcp, raw = tool.rawOutput
        // external: Codex ACP sends CallToolResult in rawOutput alongside projected ACP content blocks
        const envelope = !approval && m.source === 'codex' && Array.isArray(raw?.content)
        const hasStructure = envelope && Object.hasOwn(raw, 'structuredContent'), rawItems = envelope ? raw.content : null
        const display = face.blocks.filter(b => !validDiff(b)), hasDisplay = Array.isArray(tool.content)
        const content = rawItems ?? display, result = !approval && (content.length > 0 || raw != null)
        const tabs = [['args', 'mcpArgs']]
        if (result) tabs.push(['result', envelope || !display.length ? 'mcpOutput' : 'mcpContent'])
        if (envelope && hasDisplay && (display.length || rawItems.length)) tabs.push(['display', 'mcpContent'])
        const tab = tabs.some(([v]) => v === chosen) ? chosen : result ? 'result' : 'args'
        const section = (key, node) => h('div', { className: 'aw-mcp-content' }, h('span', { className: 'aw-note' }, t(key)), node)
        const part = (b, i) => {
          const c = unwrap(b)
          if (!c || typeof c !== 'object' || typeof c.type !== 'string' || (c.type === 'text' && typeof c.text !== 'string') ||
            (c.type === 'resource_link' && (typeof c.uri !== 'string' || typeof c.name !== 'string' || (c.description != null && typeof c.description !== 'string'))))
            return h(McpValue, { value: b, root: true, key: i })
          return h(Block, { block: b, key: i })
        }
        const serverPart = (b, i) => b && ['text','image','audio','resource','resource_link'].includes(b.type) ? part(b, i) : h(Json, { key: i, label: firstText(b?.type) || t('mcpOutput'), payload: b })
        return h('section', { className: 'aw-mcp', 'aria-label': t('call.mcp') },
          !approval ? h('div', { className: 'aw-mcp-head' }, h(Tag, { tone: 'quiet', title: t('mcpSource') }, m.server), m.name && h('strong', null, m.name), m.connector && h('span', { className: 'aw-note' }, m.connector)) : null,
          result ? h(SegmentedTabs, { size: 'sm', label: t('call.mcp'), value: tab, onChange: choose, items: tabs.map(([v,k]) => ({ id: id + v, panelId: id, value: v, label: t(k) })) }) : null,
          h('div', { id, className: 'aw-mcp-content', ...(result && { role: 'tabpanel', 'aria-labelledby': id + tab }) }, tab === 'display' ? (display.length ? display.map(part) : h('span', { className: 'aw-note' }, t('mcpEmptyDisplay'))) : tab === 'args' ? h(React.Fragment, null,
            approval
              ? (m.args !== undefined ? h(McpValue, { value: m.args, root: true, hideRootLabel: true }) : null)
              : section('mcpArgs', h(McpValue, { value: m.args, root: true })),
            Array.isArray(m.displayArgs) && section('mcpDisplayArgs', h(McpDisplayArgs, { entries: m.displayArgs })), approval && (content.length || m.message) ? section('mcpRequest', content.length ? content.map(part) : h('div', { className: 'aw-text' }, m.message)) : null) : h(React.Fragment, null,
            hasStructure && section('mcpStructured', h(McpValue, { value: raw.structuredContent, root: true })), content.length ? h('div', { className: 'aw-mcp-content' }, content.map(envelope ? serverPart : part)) : !envelope ? h(McpValue, { value: raw, root: true }) : !hasStructure && h('span', { className: 'aw-note' }, t('mcpEmpty')))))
      }
      function WebReport({ tool, face, frame, state, approval, display, labels }) {
        const w = face.web, [limit, more] = React.useState(8)
        const field = (label, value) => value != null && value !== '' ? h('div', { className: 'aw-field' }, h('span', { className: 'aw-note' }, t(label)), h('div', { className: 'aw-text' }, value)) : null
        const address = w.url && (webAddress(w.url) ? h('a', { href: w.url, target: '_blank', rel: 'noopener noreferrer' }, w.url) : w.url)
        const raw = tool.rawOutput, rb = Array.isArray(raw) ? raw : Array.isArray(raw?.content) ? raw.content : []
        const rawText = firstText(raw, raw?.error?.message, raw?.error, raw?.message, raw?.output, raw?.text, typeof raw?.content === 'string' && raw.content) || rb.filter(plainText).map(b => unfence(unwrap(b).text)).join('\n')
        const projected = frame !== 'launch' && (display !== w.prompt || frame === 'result' || frame === 'failure') ? display : null
        const preview = frame === 'launch' || approval, report = !approval && (projected || rawText)
        const failed = state === 'failed' || frame === 'failure'
        const sections = report && !failed && (w.mode === 'search' || (w.mode === 'unknown' && !w.url && w.query && !firstText(tool.name, tool._meta?.claudeCode?.toolName))) && projected && frame !== 'update' ? webSections(projected, w.mode === 'search') : []
        const sources = sections.reduce((n, s) => n + (s.sources?.length ?? 0), 0)
        let left = limit, hiddenSources = false
        const terms = [...new Set([...(w.queries ?? []), w.query].filter(Boolean))]
        const label = frame === 'failure' || failed && frame !== 'update' && frame !== 'result' ? 'webFailure' : !projected ? 'webRaw' : frame === 'update' ? 'webUpdate' : 'webResponse'
        return h('div', { className: 'aw-section aw-web-report' }, field('webQuery', terms.join('\n')), field('webAddress', address), field('webPattern', w.pattern), field('webPrompt', w.prompt),
          field('webOffset', w.offset), field('webAllow', w.allowed?.join(', ')), field('webDeny', w.blocked?.join(', ')),
          preview && display && display !== w.prompt ? field('webPreview', display) : null,
          report ? h('div', { className: 'aw-section' }, h('div', { className: 'aw-row' }, h('strong', { className: 'aw-strong' }, t(label)), sources > 0 && h(Tag, { tone: 'quiet' }, t('webSourceCount', { n: sources }))), sources ? sections.map((section, i) => {
            if (hiddenSources) return null
            if (!section.sources) return section.text && h('div', { key: i, className: 'aw-output aw-text' }, section.text)
            const visible = section.sources.slice(0, left); left -= visible.length; hiddenSources = visible.length < section.sources.length
            return visible.length ? h(WebBlock, { key: i, kind: 'search', sources: visible, truncated: false, labels }) : null
          }) : h('div', { className: 'aw-output aw-text' }, report), sources > limit && h(Button, { size: 'sm', variant: 'ghost', onClick: () => more(limit + 12) }, t('webMore', { n: sources - limit }))) :
            !approval && (state === 'completed' || state === 'failed') ? h('p', { className: 'aw-note' }, t('webNoReport')) : null)
      }

      function ToolDetails({ tool, face, live, approval, cwd, openFile, patchFrame, terminal, webFrame }) {
        const labels = useToolLabels()
        const { text, note, extras, terminalOutput, display } = React.useMemo(() => face.mcp ? { extras: face.blocks.filter(validDiff) } : resultBody(tool, face), [tool, face])
        const evidence = face.blocks.length || !extras.length ? patchFrame : undefined
        const patch = React.useMemo(() => patchInventory(tool, extras, evidence), [tool, extras, evidence])
        const { input, targets, kind, command, exitCode, signal } = face
        const description = terminal && firstText(input.description, input.command_description, input.toolSummary)
        const reportNote = terminal ? [description, display || (!terminalOutput && text)].filter((s, i, all) => s && s !== command && s !== terminal.text && s !== terminalOutput && all.indexOf(s) === i).join('\n') : note
        const base = !face.mcp && firstText(input.cwd, input.workdir, input.working_directory, input.Cwd, input.target_directory), directory = base ? reportedPath(base, cwd) : cwd
        const [inspect, setInspect] = React.useState(false)
        const state = callState(tool, face, live), pending = state === 'in_progress'
        const fileLang = kind === 'read' ? targets[0]?.path.match(/\.([a-z0-9]+)$/iu)?.[1]?.toLowerCase() : undefined
        let body, locations = targets
        if (face.mcp) {
          body = h(McpReport, { tool, face, approval })
        } else if (terminal && !approval) {
          body = h(CommandReport, { term: terminal, face, final: terminalOutput, labels, live, state, cwd: terminal.cwd ?? firstText(input.cwd, input.workdir, input.working_directory, input.Cwd, cwd) })
        } else if (kind === 'execute' && command) {
          const settled = ['completed', 'failed'].includes(tool.status) || exitCode !== undefined || !!signal
          body = !approval && (pending || settled) ? h(TerminalBlock, { labels, command, output: text || undefined,
            cwd: firstText(input.cwd, input.workdir, input.working_directory, input.Cwd, cwd), running: !!pending, exitCode, signal, maxLines: 8,
            runStateDot: pending || !!signal || (exitCode !== undefined && !(state === 'failed' && exitCode === 0)) }) :
            h(React.Fragment, null, h('pre', { className: approval ? 'aw-approval-command' : 'aw-log aw-command' }, command), text ? h('pre', { className: 'aw-log' }, text) : null)
        } else if (kind === 'read' && text && state !== 'failed') {
          const lines = numberedRead(text)
          if (lines && targets.length === 1 && targets[0].line == null) locations = [{ ...targets[0], line: lines[0].number }]
          body = lines ? h(ReadBlock, { labels, label: targets[0]?.path ?? tool.title, lines, lang: fileLang, maxLines: 8 }) : null
        } else if (kind === 'search' && !approval && state !== 'failed') {
          const card = searchResult(tool.rawOutput, text, input)
          const explicit = new Set(Array.isArray(tool.locations) ? tool.locations : [])
          locations = targets.filter(l => explicit.has(l) && (l.line > 0 || (l.path !== input.path && l.path !== input.file_path)))
          if (card) body = h(React.Fragment, null, h(SearchBlock, { ...card, labels, maxLines: 8 }), openFile && h(SearchLocations, { card, openFile, cwd: directory }))
        } else if (face.web) {
          body = h(WebReport, { tool, face, frame: webFrame, state, approval, display, labels })
        }
        if (!body && text) body = !approval && ['read', 'search', 'execute'].includes(kind) ? h('div', { className: 'aw-code-window' },
          h(CodeBlock, { code: text, lang: fileLang || 'text', copyLabel: labels.copy, copiedLabel: labels.copied, toolbarLabels: labels })) : h('div', { className: 'aw-output aw-text' }, text)
        if (patch.files.size > 1) locations = locations.filter(l => !patch.files.has(l.path))
        const pickStr = (o, ks) => { for (const k of ks) if (typeof o?.[k] === 'string') return o[k] }
        const oldKs = ['old_string', 'oldText', 'old_str', 'TargetContent', 'Target']
        const newKs = ['new_string', 'newText', 'new_str', 'ReplacementContent', 'Replacement', 'new_source']
        const propOld = pickStr(input, oldKs), propNew = pickStr(input, newKs)
        const rawEdits = Array.isArray(input.edits) ? input.edits : Array.isArray(input.Edits) ? input.Edits : Array.isArray(input.ReplacementChunks) ? input.ReplacementChunks : null
        const propDiffs = kind === 'edit' && !patch.files.size && targets.length === 1
          ? (propOld !== undefined && propNew !== undefined
            ? [{ path: targets[0].path, oldText: propOld, newText: propNew }]
            : rawEdits ? rawEdits.map(e => { const o = pickStr(e, oldKs), n = pickStr(e, newKs); return o !== undefined && n !== undefined ? { path: targets[0].path, oldText: o, newText: n } : null }).filter(Boolean) : [])
          : EMPTY
        const proposed = propDiffs.length > 0
        return h('div', { className: 'aw-detail aw-call-detail' },
          !approval && isClaudeCompactTool(tool) ? h(CompactionFacts, { facts: compactionFacts(tool.rawOutput) }) : null,
          locations.length ? h(ToolTargets, { targets: locations, cwd: directory, openFile }) : null,
          !face.mcp && (kind === 'other' || approval) ? h(FieldList, { value: input, label: t('input'), omit: [command, ...(face.web ? [face.web.url, face.web.query, face.web.prompt, face.web.offset] : []), ...targets.map(l => l.path), face.write?.content, ...(proposed || extras.some(validDiff) ? [propOld, propNew] : [])] }) : null,
          !text && !extras.length && kind === 'other' ? h(FieldList, { value: tool.rawOutput, label: t('output') }) : null,
          proposed ? h('div', { className: 'aw-section' }, h('span', { className: 'aw-note' }, state === 'failed' || state === 'completed' ? `${t('proposed')} · ${t('call.' + state)}` : t('proposed')),
            h(DiffBlock, { labels, maxLines: 8, diffs: propDiffs })) : null,
          !face.mcp && reportNote ? h('p', { className: 'aw-note aw-output' }, reportNote) : null, body,
          face.write?.content !== undefined ? h(WritePreview, { write: face.write, inventory: patch, frame: evidence, targets, cwd: directory, openFile, labels }) :
            h(PatchPreview, { inventory: patch, frame: evidence, targets, cwd: directory, openFile }),
          !face.mcp && extras.filter(b => !validDiff(b) && !(terminal && b.type === 'terminal' && b.terminalId === terminal.id)).map((block, i) => h(Block, { key: i, block })),
          tool.rawInput !== undefined || tool.rawOutput !== undefined ? h(DisclosureRow, {
            className: 'aw-tech',
            icon: h(IconChevronDownOutlineRegular, { size: 12 }),
            title: t('inspectData'),
            open: inspect,
            expandable: true,
            expandOnRowClick: true,
            keepContentWhenOpen: true,
            onToggle: () => setInspect(v => !v),
          },
          h('div', { className: 'aw-tech-b' },
            tool.rawInput !== undefined ? h(Json, { label: t('input'), payload: tool.rawInput, open: true }) : null,
            tool.rawOutput !== undefined ? h(Json, { label: t('output'), payload: tool.rawOutput, open: true }) : null)) : null)
      }

      function ToolRow({ tool, live, openFile, cwd, expanded, onExpand, permit, task, onTask, patchFrame, terminal, webFrame }) {
        const [ownOpen, setOpen] = React.useState(false)
        const open = expanded ?? ownOpen
        const toggle = () => onExpand ? onExpand() : setOpen(!ownOpen)
        const face = React.useMemo(() => toolFace(tool, terminal), [tool, terminal])
        const { kind, focus, targets, exitCode } = face, target = targets[0]
        const state = callState(tool, face, live)
        const webTitle = { search: 'webSearch', page: 'webPage', find: 'webFind' }[face.web?.mode]
        const title = task ? t('cliTask') : isClaudeCompactTool(tool) ? t('compact.title') : webTitle ? t(webTitle) : face.write ? t('call.write') : kind === 'other' ? tool.title || t('tool') : t('call.' + kind)
        const path = target && (cwd && target.path.startsWith(cwd + '/') ? target.path.slice(cwd.length + 1) : target.path)
        const summary = focus || (path && path + (target.line > 0 ? ':' + target.line : '')) || (tool.title !== title ? tool.title : null)
        const totals = React.useMemo(() => {
          const diffs = face.blocks.filter(validDiff)
          return diffs.length && !(face.write && patchFrame?.stage === 'launch' && diffs.every(b => b.oldText == null)) ? diffTotals(diffs.map(b => ({ ...b, oldText: b.oldText ?? null }))) : null
        }, [face, patchFrame])
        const expandable = !!(face.mcp || terminal || face.blocks.length || targets.length || focus || tool.rawInput !== undefined || tool.rawOutput !== undefined)
        const failed = state === 'failed'
        const exitLabel = face.signal ? t('terminalSignal', { signal: face.signal }) : exitCode !== undefined && exitCode !== 0 ? t('exitCode', { n: exitCode }) : null
        const countParts = [
          task ? t('cliCalls', { n: task.calls }) : '',
          targets.length > 1 ? t('pathMore', { n: targets.length - 1 }) : '',
        ].filter(Boolean).join(' · ')
        return h('div', { className: 'aw-call', 'data-state': state }, h(DisclosureRow, {
          rowClassName: 'aw-tv-row',
          icon: h(task ? IconBranchOutlineRegular : kindIcons.get(kind) ?? IconInfoOutlineRegular, { size: 14 }), title, open, expandable, onToggle: toggle,
          headerAccessory: task && onTask ? h(Button, { variant: 'ghost', size: 'sm', onClick: onTask, 'data-cli-open': task.row.seq, 'aria-label': `${t('cliOnly')}: ${task.title}` }, t('cliOnly')) : null,
          expandOnRowClick: expandable, keepContentWhenOpen: true, running: live && state === 'in_progress',
          collapsedContent: h(React.Fragment, null,
            summary ? h(React.Fragment, null,
              h('span', { className: 'aw-tv-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
              h('span', { className: `aw-tv-summary${failed && !exitLabel ? ' aw-tv-error' : ''}`, title: summary }, h(TextShimmer, null, summary))) : null,
            exitLabel ? h(Tag, { tone: 'neutral', className: 'aw-tv-exit' }, h('span', { className: 'aw-tv-exit-dot', 'aria-hidden': true }), exitLabel) : null,
            !failed && countParts ? h(TextShimmer, { className: 'aw-tv-suffix' }, `· ${countParts}`) : null,
            permit ? h(Tag, { className: 'aw-tv-tag', tone: ['permitDenied', 'permitLive'].includes(permit.label) ? 'warning' : 'quiet' }, t(permit.label)) : null,
            patchFrame?.stage === 'launch' && (totals || (face.write && face.blocks.some(validDiff))) ? h(Tag, { className: 'aw-tv-tag', tone: 'quiet' }, t('patch.launch')) : null,
            !failed && totals ? h(TextShimmer, { className: 'aw-tv-suffix aw-tv-diff-stat' },
              h('span', { className: 'aw-tv-diff-added' }, `+${totals.added}`), ' ',
              h('span', { className: 'aw-tv-diff-removed' }, `-${totals.removed}`)) : null,
            failed && !exitLabel && !summary ? h(TextShimmer, { className: 'aw-tv-suffix aw-tv-error' }, t('call.' + state)) : null),
        }, open ? h(ToolDetails, { tool, face, live, cwd, openFile, patchFrame, terminal, webFrame }) : null))
      }

      // external: older claude-agent-acp versions report compaction as a think tool named "compact"
      const isClaudeCompactTool = tool => tool.kind === 'think' && tool._meta?.claudeCode?.toolName === 'compact'
      function CompactionFacts({ facts }) {
        if (!facts) return null
        return h('div', { className: 'aw-row aw-usage-meta' }, facts.trigger && h(Tag, { tone: 'quiet' }, t('compact.' + facts.trigger)),
          ['preTokens', 'postTokens', 'durationMs'].filter(key => facts[key] != null).map(key => h('span', { key }, t('compact.' + key, { n: number(facts[key]) }))))
      }

      function SummaryMedia({ row, part, events, recordId }) {
        const [open, toggle] = React.useState(false), [block, setBlock] = React.useState(null), [error, fail] = React.useState('')
        React.useEffect(() => {
          if (!open) return
          const abort = new AbortController(), known = events.find(e => e.seq === part.seq)
          const read = async () => {
            const event = known ?? (await api({ action: 'events', sessionId: recordId, after: part.seq - 1, limit: 1 }, abort.signal)).events?.[0], update = updateOf(event)
            const value = part.index === -1 ? update?.sessionUpdate === 'compaction_summary_chunk' && update.content : update?.sessionUpdate === 'compaction_update' && update.summary?.[part.index]
            if (event?.seq !== part.seq || event.data.params?.sessionId !== row.sid || update?.compactionId !== row.id || !!event.data.replay !== row.replay || value?.type !== part.type || value.mimeType !== part.mimeType || typeof value.data !== 'string' || !value.data) throw new Error(t('compact.noMedia'))
            if (!abort.signal.aborted) setBlock(value)
          }
          read().catch(e => { if (!abort.signal.aborted) fail(e.message) })
          return () => abort.abort()
        }, [open, part.seq, part.index, part.type, part.mimeType, row.id, row.sid, row.replay, recordId, events])
        return h('div', { className: 'aw-section' }, h(Button, { size: 'sm', variant: 'ghost', 'aria-expanded': open, onClick: () => { toggle(!open); setBlock(null); fail('') } }, t('compact.attachment', { type: part.mimeType })),
          open ? block ? h(Block, { block }) : h('span', { className: error ? 'aw-error' : 'aw-note' }, error || t('loading')) : null)
      }

      function CompactionRow({ row, liveTurn, recordId, events }) {
        const [open, toggle] = React.useState(false)
        const known = ['in_progress', 'completed', 'failed', 'cancelled'].includes(row.status)
        const state = known ? t('compact.' + (row.status === 'in_progress' && !liveTurn ? 'unsettled' : row.status)) : row.status
        const dotState = row.status === 'in_progress' && liveTurn ? 'ongoing' : row.status === 'completed' ? 'done' : row.status === 'failed' ? 'error' : 'idle'
        return h(DisclosureRow, { icon: h(IconInfoOutlineRegular, { size: 14 }), title: t(row.replay ? 'compact.replay' : 'compact.title'), open, expandable: true, expandOnRowClick: true, keepContentWhenOpen: true, onToggle: () => toggle(!open),
          collapsedContent: h('span', { className: 'aw-call-meta' }, h(StateDot, { size: dotState === 'ongoing' ? undefined : 8, state: dotState }), state) },
          open ? h('div', { className: 'aw-detail aw-section' }, h('span', { className: 'aw-note aw-mono' }, row.id), row.late && h('small', { className: 'aw-note' }, t('compact.late')), h(CompactionFacts, { facts: row.facts }),
            row.error && h('p', { className: 'aw-error' }, row.error), row.parts.length ? h('div', { className: 'aw-compact-summary', 'aria-label': t('compact.summary') }, row.parts.map((b, i) => {
              if (b.type === 'text') return h('div', { key: i, className: 'aw-text' }, b.text)
              const key = b.seq + ':' + b.index, preview = b.type === 'image' ? /^image\/(png|jpeg|gif|webp)$/u.test(b.mimeType) : b.type === 'audio' && /^audio\/(wav|mpeg|ogg|mp4|webm)$/u.test(b.mimeType)
              return preview && (recordId || events.length) ? h(SummaryMedia, { key, row, part: b, events, recordId }) : h('div', { key, className: 'aw-field' }, h('span', { className: 'aw-mono' }, b.name || b.mimeType || b.type), b.uri && h('span', { className: 'aw-note' }, b.uri), b.description && h('span', null, b.description), b.text != null && h('pre', { className: 'aw-log' }, b.text))
            })) : h('small', { className: 'aw-note' }, t('compact.noSummary'))) : null)
      }

      function PlanDocument({ plan, openFile, cwd }) {
        const [open, toggle] = React.useReducer(v => !v, false), labels = useToolLabels()
        const firstLine = plan.content.trimStart().split('\n', 1)[0].replace(/^#{1,6}\s+/u, '').trim()
        const title = firstLine.length > 100 ? firstLine.slice(0, 100) + '…' : firstLine || t('planDocument')
        const absolute = plan.path && reportedPath(plan.path) && reportedPath(plan.path, cwd)
        return h(DisclosureRow, { icon: h(IconChecklistOutlineRegular, { size: 14 }), title, open, expandable: true, onToggle: toggle, expandOnRowClick: true, keepContentWhenOpen: true,
          collapsedContent: h('span', { className: 'aw-plan-id', title: plan.id }, t('planDocument'), ' · ', plan.id) },
          open ? h('div', { className: 'aw-detail aw-section' }, h('span', { className: 'aw-note' }, t('planRecorded')),
            plan.content ? h('div', { className: 'aw-code-window' }, h(CodeBlock, { code: plan.content, lang: 'markdown', copyLabel: labels.copy, copiedLabel: labels.copied, toolbarLabels: labels })) : null,
            plan.path && h('div', { className: 'aw-row' }, h(PathLabel, { path: plan.path }), absolute && openFile && h(Button, { size: 'sm', variant: 'ghost', onClick: () => openFile(absolute) }, t('planOpenFile')))) : null)
      }

      function PlanRow({ row, live, openFile, cwd }) {
        const plan = row.plan, [limit, show] = React.useState(12)
        if (plan?.type === 'markdown') return h(PlanDocument, { plan, openFile, cwd })
        if (plan?.type === 'removed') return h('div', { className: 'aw-row aw-note' }, h(IconChecklistOutlineRegular, { size: 14 }), t('planRemoved'), h('code', { className: 'aw-plan-id', title: plan.id }, plan.id))
        const entries = plan?.entries ?? row.entries ?? EMPTY, done = entries.filter(e => e.status === 'completed').length, name = t(plan ? 'planItems' : 'plan')
        return h('section', { className: 'aw-plan', 'aria-label': name },
          h('h3', { className: 'aw-row' }, h(IconChecklistOutlineRegular, { size: 14 }), name, plan && h('code', { className: 'aw-plan-id', title: plan.id }, plan.id), entries.length > 0 && h('span', { className: 'aw-count' }, t('planProgress', { done, total: entries.length }))),
          entries.length ? h('ol', null, entries.slice(0, limit).map((entry, index) => {
            const stepDot = settle(PLAN_DOT[entry.status] ?? 'idle', live)
            return h('li', { key: entry.id ?? index, 'data-status': entry.status },
              h(StateDot, { state: stepDot, appearance: 'step', size: stepDot === 'ongoing' ? undefined : 12 }),
              h('span', { className: 'aw-plan-text aw-grow' }, entry.content ?? entry.title ?? ''),
              entry.priority === 'high' ? h(Tag, { tone: 'warning' }, t('highPriority')) : null,
              h('small', { className: 'aw-note' }, entry.status === 'completed' ? t('planDone') : entry.status === 'in_progress' ? t('planDoing') : entry.status === 'pending' ? t('planPending') : typeof entry.status === 'string' ? entry.status : ''))
          })) : h('p', { className: 'aw-note' }, t('planEmpty')),
          entries.length > limit && h(Button, { size: 'sm', variant: 'ghost', onClick: () => show(n => n + 12) }, t('morePlanItems')))
      }

      function StderrRow({ text }) {
        const [open, setOpen] = React.useState(false)
        const toggle = React.useCallback(() => setOpen(value => !value), [])
        const lines = text.split('\n').filter(Boolean).length
        return h(DisclosureRow, {
          icon: h(IconInfoOutlineRegular, { size: 14 }), title: t('stderr'), open, expandable: true, onToggle: toggle, expandOnRowClick: true,
          collapsedContent: h('span', { className: 'aw-summary' }, String(lines)),
        }, open ? h('div', { className: 'aw-detail' }, h('pre', { className: 'aw-log' }, text)) : null)
      }

      function MessageRow({ row }) {
        const head = h('div', { className: 'aw-msg-head' }, h('span', null, t(row.role)), row.replay ? h(Tag, { tone: 'quiet' }, t('replay')) : null,
          row.at ? h('span', null, clock(row.at)) : null)
        return h('div', { className: 'aw-msg', 'data-role': row.role }, head, h('div', { className: row.role === 'thinking' ? 'aw-text aw-muted' : 'aw-text' }, row.text))
      }

      const CONVERSATION_EVENTS = new Set(['turn-error', 'configuration-error', 'interaction', 'interaction-result', 'interaction-expired'])
      const shownBesideReply = row => CONVERSATION_EVENTS.has(row.type) || (row.type === 'lifecycle' && !!row.data?.message)
      function EventRow({ row, live }) {
        const data = row.data ?? {}
        switch (row.type) {
          case 'lifecycle': {
            const evDot = settle(DOT[data.state] ?? 'idle', live)
            return h('div', { className: 'aw-event', 'data-tone': data.state === 'error' ? 'error' : undefined },
              h(StateDot, { state: evDot, size: evDot === 'ongoing' ? undefined : 8 }), h('span', null, stateText(data.state)),
              data.message || data.reason ? h('span', { className: 'aw-ellipsis', title: data.message ?? data.reason }, `· ${data.message ?? data.reason}`) : null)
          }
          case 'turn-result': return h('div', { className: 'aw-event' }, t('stopReason', { reason: data.stopReason ?? '—' }))
          case 'turn-error': return h('div', { className: 'aw-event', 'data-tone': 'error' },
            h('span', null, t('turnError', { message: data.message ?? '' })),
            typeof data.code === 'string' && data.code ? h(Tag, { tone: 'quiet' }, data.code) : null)
          case 'configuration-error': return h('div', { className: 'aw-event', 'data-tone': 'error' }, t('configError', { message: data.message ?? '' }))
          case 'interaction': return h('div', { className: 'aw-event' }, h(IconInfoOutlineRegular, { size: 14 }),
            h('span', { className: 'aw-ellipsis' }, t('event.interaction', { title: data.params?.toolCall?.title ?? data.params?.name ?? data.params?.title ?? data.params?.message ?? t(data.kind === 'plan' ? 'kind.plan' : data.kind ?? 'permission') })))
          case 'interaction-result': {
            const result = data.result?.outcome ?? {}
            const action = data.result?.action
            const decision = ['accept', 'decline', 'cancel'].includes(action) ? t('form.' + action) : data.optionName ?? result.optionId ?? (['answered', 'accepted', 'rejected', 'cancelled', 'skipped'].includes(result.outcome) ? t('decision.' + result.outcome) : result.outcome)
            return h('div', { className: 'aw-section' }, h('div', { className: 'aw-event' }, t(data.automatic === 'bypass-mode' ? 'answeredByBypass' : data.automatic === 'full-access' ? 'answeredByPreset' : 'answeredByUser'),
              decision ? h(Tag, { tone: 'quiet' }, decision) : null, result.reason ? h('span', null, result.reason) : null),
              data.answers?.map((answer, index) => h('div', { key: index, className: 'aw-note' }, answer.prompt, ': ', answer.choices.join(', '))))
          }
          case 'interaction-expired': return h('div', { className: 'aw-event' }, t('event.expired'), data.reason ? h('span', { className: 'aw-mono' }, data.reason === 'withdrawn' ? t('formWithdrawn') : data.reason) : null)
          default: return h(Json, { label: eventLabel(row), payload: row.data })
        }
      }

      const displayKey = 'dsh-acp-workbench:tool-detail', levelListeners = new Set()
      const normalizeLevel = level => level === 'detailed' ? 'detailed' : 'overview'
      let callLevel = 'overview'
      try { callLevel = normalizeLevel(prefStore()?.getItem(displayKey)) } catch {}
      const levelSnapshot = () => callLevel
      const setCallLevel = level => {
        callLevel = normalizeLevel(level)
        try { prefStore()?.setItem(displayKey, callLevel) } catch {}
        for (const listener of levelListeners) listener()
      }
      function watchLevel(listener) { levelListeners.add(listener); return () => levelListeners.delete(listener) }

      function CallRun({ run, open, toggle, renderTool }) {
        const tt = useT()
        const parts = [[run.reads, 'readCount'], [run.searches, 'searchCount'], [run.web, 'webCount']].filter(([n]) => n).map(([n, label]) => tt(label, { n }))
        return h('div', { className: 'aw-call-run' }, h(DisclosureRow, { title: tt('exploration'), icon: h(IconBrowseOutlineRegular, { size: 14 }), open, expandable: true, onToggle: toggle, expandOnRowClick: true, keepContentWhenOpen: true,
          collapsedContent: h('span', { className: 'aw-run-summary' }, h('span', null, parts.join(' · ')), run.last ? h('span', { className: 'aw-ellipsis', title: run.last }, run.last) : null) },
          open ? h('div', { className: 'aw-call-run-body' }, h('span', { className: 'aw-note' }, [tt('groupCalls', { n: run.rows.length }), run.paths.size ? tt('distinctPaths', { n: run.paths.size }) : null].filter(Boolean).join(' · ')), run.rows.map(renderTool)) : null))
      }

      function CliTaskIndex({ tasks, origin, live, interactions, onSelect }) {
        const [open, setOpen] = React.useState(false)
        const pending = new Set(live ? interactions.map(item => item.id) : EMPTY)
        const waiting = task => task.permissions.some(id => pending.has(id))
        const ordered = [...tasks.values()].toSorted((a, b) => a.row.seq - b.row.seq)
        return h(DisclosureRow, { icon: h(IconBranchOutlineRegular, { size: 14 }), title: t('cliTasks'), open, expandable: true, expandOnRowClick: true, keepContentWhenOpen: true, onToggle: () => setOpen(!open),
          collapsedContent: h('span', { className: 'aw-call-meta' }, t('cliTaskCount', { n: tasks.size }), ordered.some(waiting) ? h(Tag, { tone: 'warning' }, t('permitLive')) : null) },
          open ? h('div', { className: 'aw-call-run-body' }, ordered.map(task => {
            const launcher = task.row.tool, state = callState(launcher, toolFace(launcher), live), parent = origin.get(task.row.seq), taskDot = TOOL_DOT[state] ?? 'idle'
            return h('div', { key: task.row.seq, className: 'aw-task-nav' }, h(StateDot, { size: taskDot === 'ongoing' ? undefined : 8, state: taskDot }),
              h(Button, { size: 'sm', variant: 'ghost', onClick: () => onSelect(task.row.seq) }, task.title),
              h('span', { className: 'aw-note' }, [t('cliLaunchStatus', { status: t('call.' + state) }), t('cliCalls', { n: task.calls }), parent && t('cliOrigin', { task: parent.title })].filter(Boolean).join(' · ')), waiting(task) ? h(Tag, { tone: 'warning' }, t('permitLive')) : null)
          })) : null)
      }

      function TaskMedia({ row, recordId }) {
        const [block, setBlock] = React.useState(row.content), [failure, setFailure] = React.useState('')
        React.useEffect(() => {
          if (row.content || !recordId) return
          const abort = new AbortController()
          void api({ action: 'events', sessionId: recordId, after: row.seq - 1, limit: 1 }, abort.signal).then(page => {
            if (abort.signal.aborted) return
            const event = page.events?.[0], update = updateOf(event)
            if (event?.seq !== row.seq || cliParentOf(update) !== row.cliParent || update?.sessionUpdate !== (row.input ? 'user_message_chunk' : 'agent_message_chunk') || !update.content) setFailure(t('cliNoMedia'))
            else setBlock(update.content)
          }).catch(error => { if (!abort.signal.aborted) setFailure(error.message) })
          return () => abort.abort()
        }, [recordId, row.seq, row.cliParent, row.input, row.content])
        return block ? h(Block, { block }) : h('span', { className: failure ? 'aw-error' : 'aw-note' }, failure || t('loading'))
      }

      function TaskProgress({ row, recordId }) {
        const [open, setOpen] = React.useState(false)
        return h('div', { className: 'aw-task-progress' }, h('span', { className: 'aw-note' }, t(row.input ? 'cliInput' : 'cliProgress')),
          row.media ? (recordId || row.content ? h(Button, { size: 'sm', variant: 'ghost', 'aria-expanded': open, onClick: () => setOpen(!open) }, t('cliPreview', { type: row.media })) : h('span', { className: 'aw-note' }, t('cliMedia', { type: row.media }))) : h('div', { className: 'aw-text' }, row.text),
          open ? h(TaskMedia, { row, recordId }) : null, row.clipped ? h('span', { className: 'aw-note' }, t('cliLimit')) : null)
      }

      function TraceList({ events = EMPTY, folded, raw, live, conversation, openFile, cwd, interactions = EMPTY, recordId, activeTurnId, remoteId }) {
        const rows = React.useMemo(() => raw ? EMPTY : folded ?? timeline(events, remoteId), [events, folded, raw, remoteId])
        const { tasks, origin, receiptFor } = React.useMemo(() => cliActivities(rows), [rows])
        const [taskSeq, viewTask] = React.useState(null), scope = tasks.get(taskSeq)
        const traceNode = React.useRef(null), previousTask = React.useRef(null)
        React.useEffect(() => {
          if (previousTask.current === taskSeq) return
          const selector = taskSeq === null ? `[data-cli-open="${previousTask.current}"]` : '.aw-task-scope'
          traceNode.current?.querySelector(selector)?.focus({ preventScroll: true })
          previousTask.current = taskSeq
        }, [taskSeq])
        const visible = React.useMemo(() => scope ? rows.filter(row => row.seq === scope.row.seq || origin.get(row.seq) === scope || receiptFor.get(row.seq) === scope.row.seq) : rows, [rows, scope, origin, receiptFor])
        const approvals = React.useMemo(() => callPermissions(rows), [rows])
        const receipts = React.useMemo(() => new Map(rows.filter(r => r.kind === 'answered' || r.kind === 'expired' || r.type === 'interaction-result' || r.type === 'interaction-expired').map(r => [r.id ?? r.data?.id, r])), [rows])
        const qaRequestIds = React.useMemo(() => new Set(visible.filter(r => (r.kind === 'interaction' && (r.interaction === 'question' || r.interaction === 'form' || r.interaction === 'url')) || (r.type === 'interaction' && (r.data?.kind === 'question' || r.data?.kind === 'form' || r.data?.kind === 'url'))).map(r => r.id ?? r.data?.id).filter(Boolean)), [visible])
        const { items: compact, groups } = React.useMemo(() => projectCallRuns(visible, cwd, approvals, tasks), [visible, cwd, approvals, tasks])
        const level = React.useSyncExternalStore(watchLevel, levelSnapshot, levelSnapshot), tab = React.useId()
        const [opened, setOpened] = React.useState(() => new Set())
        const flip = key => setOpened(prev => { const next = new Set(prev); if (next.has(key)) next.delete(key); else next.add(key); return next })
        const renderTool = row => {
          const linked = row.replay ? null : approvals.get(callKey(row.tool.toolCallId, row.turnId))
          const pending = live && linked?.findLast(p => p.label === 'permitRequested' && interactions.some(item => item.id === p.id))
          const permit = pending ? { label: 'permitLive' } : linked?.at(-1)
          return h(ToolRow, { key: `tool:${row.seq}`, tool: row.tool, patchFrame: row.patchFrame, terminal: row.terminal, webFrame: row.webFrame, live: live && !row.replay, cwd, openFile, permit, task: tasks.get(row.seq), onTask: scope?.row.seq === row.seq ? null : () => viewTask(row.seq), expanded: opened.has(row.seq), onExpand: () => flip(row.seq) })
        }
        if (raw) {
          if (!events.length) return h('p', { className: 'aw-note' }, t('noEvents'))
          return h('div', { className: 'aw-list' }, events.map(event => h(Json, { key: event.seq, label: `#${event.seq} · ${eventLabel(event)} · ${clock(event.at)}`, payload: event })))
        }
        const renderRow = row => {
          const key = `${row.kind}:${row.seq}`
          if (row.kind === 'tool') return renderTool(row)
          if (row.kind === 'task-progress') return h(TaskProgress, { key, row, recordId })
          if (row.kind === 'call-run') {
            const open = opened.has(key) || row.rows.some(r => opened.has(r.seq))
            const toggle = () => open ? setOpened(prev => { const next = new Set(prev); next.delete(key); for (const r of row.rows) next.delete(r.seq); return next }) : flip(key)
            return h(CallRun, { key, run: row, open, toggle, renderTool })
          }
          if (row.kind === 'notice') return h(NoticeRow, { key, row })
          if (row.kind === 'compaction') return h(CompactionRow, { key, row, liveTurn: live && !row.replay && (conversation || (activeTurnId && row.turnId === activeTurnId)), recordId, events })
          if (row.kind === 'usage-window') return h(ContextReport, { key, report: row, title: t(row.replay ? 'contextReplay' : 'contextRecorded') })
          if (row.kind === 'usage-totals') return h(SessionTokens, { key, row })
          if (row.kind === 'plan') return h(PlanRow, { key, row, openFile, cwd, live: live && !row.replay })
          if (row.kind === 'stderr' || row.kind === 'log') return h(StderrRow, { key, text: row.text })
          if (row.kind === 'error') return h('div', { key, className: 'aw-event', 'data-tone': 'error' }, row.message)
          if ((row.kind === 'interaction' && row.interaction === 'permission') || (row.type === 'interaction' && row.data?.kind === 'permission')) return h(PermissionHistory, { key, row, sessionId: recordId, cwd, receipt: receipts.get(row.id ?? row.data?.id) })
          if ((row.kind === 'interaction' && (row.interaction === 'question' || row.interaction === 'form' || row.interaction === 'url')) || (row.type === 'interaction' && (row.data?.kind === 'question' || row.data?.kind === 'form' || row.data?.kind === 'url'))) {
            return h(QuestionHistory, { key, row, receipt: receipts.get(row.id ?? row.data?.id), live })
          }
          if ((row.kind === 'answered' || row.kind === 'expired' || row.type === 'interaction-result' || row.type === 'interaction-expired') && qaRequestIds.has(row.id ?? row.data?.id)) return null
          if (row.kind === 'interaction') return h(EventRow, { key, live, row: { type: 'interaction', data: { kind: row.interaction, params: { title: row.title } } } })
          if (row.kind === 'answered') return h(EventRow, { key, live, row: { type: 'interaction-result', data: { automatic: row.automatic, optionName: row.optionName, answers: row.answers, result: { action: row.formAction, outcome: { outcome: row.outcome, optionId: row.optionId, reason: row.reason } } } } })
          if (row.kind === 'expired') return h(EventRow, { key, live, row: { type: 'interaction-expired', data: { reason: row.reason } } })
          if (row.kind === 'message') return conversation ? null : h(MessageRow, { key, row })
          if (row.kind === 'content') return conversation ? null : h('div', { key, className: 'aw-msg' }, h(Block, { block: row.content }))
          return conversation && !shownBesideReply(row) ? null : h(EventRow, { key, row, live })
        }
        const items = (level === 'detailed' ? visible : compact).map(row => {
          const node = renderRow(row), source = origin.get(row.seq)
          if (!node || (!source && row.cliParent === undefined) || (scope && source === scope)) return node
          const label = source ? t('cliOrigin', { task: source.title }) : row.cliParent ? t('cliMissing', { task: row.cliParent }) : t('cliConflict')
          return h('div', { key: `origin:${row.seq}`, className: 'aw-task-lane' }, h('span', { className: 'aw-task-origin' }, label), node)
        }).filter(Boolean)
        if (!items.length) return conversation && !live ? null : h('p', { className: 'aw-note' }, t(conversation ? 'noActivity' : 'noEvents'))
        const id = value => `${tab}-${value}`, panel = `${tab}-calls`
        return h('div', { className: 'aw-list', ref: traceNode }, scope ? h('section', { className: 'aw-task-scope', tabIndex: -1, 'aria-label': t('cliTask') }, h('div', { className: 'aw-task-nav' }, h(Button, { size: 'sm', variant: 'ghost', onClick: () => viewTask(null) }, t('cliAll')),
          origin.get(scope.row.seq) ? h(Button, { size: 'sm', variant: 'ghost', onClick: () => viewTask(origin.get(scope.row.seq).row.seq) }, t('cliOrigin', { task: origin.get(scope.row.seq).title })) : null,
          h(IconBranchOutlineRegular, { size: 14 }), h('strong', { className: 'aw-strong' }, scope.title)), h('span', { className: 'aw-note' }, t('cliScope'))) : tasks.size > 1 ? h(CliTaskIndex, { tasks, origin, live, interactions, onSelect: viewTask }) : null,
          groups ? h('div', { className: 'aw-call-view' }, h(SegmentedTabs, { size: 'sm', label: t('callView'), value: level, onChange: setCallLevel, items: [
          { id: id('overview'), panelId: panel, value: 'overview', label: t('compactCalls') }, { id: id('detailed'), panelId: panel, value: 'detailed', label: t('detailedCalls') }] })) : null,
          h('div', { className: 'aw-list', id: panel, ...(groups ? { role: 'tabpanel', 'aria-labelledby': id(level) } : {}) }, items))
      }

      function PinnedPermissionEvent({ sessionId, seq, render }) {
        const [data, setData] = React.useState(null)
        React.useEffect(() => {
          const abort = new AbortController()
          void api({ action: 'events', sessionId, after: seq - 1, limit: 1 }, abort.signal).then(page => {
            if (!abort.signal.aborted) setData({ event: page.events?.find(event => event.seq === seq) })
          }).catch(error => { if (!abort.signal.aborted) setData({ error: error.message }) })
          return () => abort.abort()
        }, [sessionId, seq])
        return !data ? h('p', { className: 'aw-note' }, t('loading')) : (data.event && render(data.event)) || h('p', { className: 'aw-error', role: 'alert' }, data.error || t('permitUnavailable'))
      }
      function permissionScope(option) {
        if (!['allow_once','reject_once','allow_always','reject_always'].includes(option.kind)) return null
        return t(option.kind.startsWith('allow') ? 'permitGrant' : 'permitRefuse') + ' · ' + t(option.kind.endsWith('once') ? 'permitScopeOnce' : 'permitScopeRemember')
      }
      function PermissionBody({ item, sessionId, cwd, showCallId = false }) {
        const [previous, setPrevious] = React.useState(false), call = item.params?.toolCall ?? {}, face = toolFace(call, null, true)
        const seq = item.callStartSeq, earlier = sessionId && item.turnId && call.toolCallId && Number.isSafeInteger(seq) && seq > 0 && seq < item.requestSeq
        const input = call.rawInput, hasInput = input != null && (typeof input !== 'object' || Object.keys(input).length > 0)
        const backtickTitle = call.kind === 'execute' && typeof call.title === 'string' ? /^`([\s\S]+)`$/u.exec(call.title.trim())?.[1] : null
        const mcpHeading = face.mcp ? [face.mcp.server, face.mcp.name].filter(Boolean).join(' · ') : ''
        const heading = backtickTitle ? t('call.execute') : (mcpHeading || call.title || t('tool'))
        const inlineCommand = backtickTitle && !face.command ? backtickTitle : null
        const details = face.mcp || hasInput || call.rawOutput != null || face.targets.length || face.blocks.length
        const showCwd = Boolean(cwd && (showCallId || (!face.mcp && !face.web && ['execute', 'edit', 'read', 'search', 'delete', 'move'].includes(call.kind))))
        return h(React.Fragment, null,
          h('div', { className: 'aw-approval-headline' }, heading),
          showCwd || (showCallId && call.toolCallId) ? h('div', { className: 'aw-row aw-note' },
            showCwd ? h(PathLabel, { path: cwd }) : null,
            showCallId && call.toolCallId ? h('span', { className: 'aw-mono' }, `${t('permitCallId')}: ${call.toolCallId}`) : null) : null,
          inlineCommand ? h('pre', { className: 'aw-approval-command' }, inlineCommand) : null,
          details ? h(ToolDetails, { tool: call, face, cwd, approval: true, patchFrame: { stage: 'permission', rawKey: 'rawInput' } }) : !inlineCommand ? h('p', { className: 'aw-note' }, t('permitEmpty')) : null,
          earlier ? h('div', { className: 'aw-section' }, h('div', { className: 'aw-row' }, h(Button, { size: 'sm', variant: 'ghost', 'aria-expanded': previous, onClick: () => setPrevious(!previous) }, t('permitLaunch'))),
            previous ? h('div', { className: 'aw-section aw-permit-context' }, h('p', { className: 'aw-note' }, t('permitEarlier')), h(PinnedPermissionEvent, { key: `${sessionId}:${seq}`, sessionId, seq, render: event => {
              const update = updateOf(event)
              if (event.type !== 'notification' || event.data.replay || event.data.turnId !== item.turnId || update?.sessionUpdate !== 'tool_call' || update.toolCallId !== call.toolCallId || cliParentOf(update) !== cliParentOf(call)) return null
              return h(React.Fragment, null, update.title && h('span', { className: 'aw-strong aw-text' }, update.title), h(ToolDetails, { tool: update, face: toolFace(update), cwd, approval: true, patchFrame: { stage: 'launch', rawKey: 'rawInput' } }))
            } })) : null) : null)
      }
      function PermissionHistory({ row, receipt, sessionId, cwd }) {
        const [open, setOpen] = React.useState(false), id = row.id ?? row.data?.id, title = row.title ?? row.data?.params?.toolCall?.title
        const label = t('event.interaction', { title: title || t('permission') })
        const render = event => {
          const item = event.data, call = item?.params?.toolCall
          if (event.type !== 'interaction' || item?.kind !== 'permission' || !id || item.id !== id || (row.toolCallId != null && row.toolCallId !== call?.toolCallId)) return null
          const data = receipt?.data ?? receipt, outcome = data?.result?.outcome ?? data
          const options = Array.isArray(item.params?.options) ? item.params.options : EMPTY
          const chosen = options.find(option => option.optionId === outcome?.optionId)
          const choice = data?.optionName ?? chosen?.name ?? outcome?.optionId ?? (outcome?.outcome === 'cancelled' ? t('decision.cancelled') : null)
          return h('div', { className: 'aw-section aw-permit-context' },
            h('div', { className: 'aw-permit-context-head' }, h(Tag, { tone: 'quiet' }, t('permitReadOnly'))),
            h(PermissionBody, { item: { ...item, requestSeq: event.seq }, sessionId, cwd, showCallId: true }),
            h('div', { className: 'aw-row', role: 'group', 'aria-label': t('permitOptions') }, options.map(o => h(Tag, { key: o.optionId, tone: 'quiet' }, [o.name ?? o.optionId, permissionScope(o)].filter(Boolean).join(' · ')))),
            choice ? h('span', { className: 'aw-note' }, t(data.automatic === 'bypass-mode' ? 'permitBypassSelection' : data.automatic === 'full-access' ? 'permitAutoSelection' : 'permitSelection', { choice })) : receipt?.kind === 'expired' || receipt?.type === 'interaction-expired' ? h('span', { className: 'aw-note' }, t('event.expired')) : null)
        }
        return h('div', { className: 'aw-permit-history' },
          h('div', { className: 'aw-permit-row' },
            h('span', { className: 'aw-permit-icon', 'aria-hidden': true }, h(IconInfoOutlineRegular, { size: 14 })),
            h('span', { className: 'aw-permit-title', title: label }, label),
            id && (sessionId || row.data) ? h('button', { type: 'button', className: 'aw-permit-toggle', 'aria-expanded': open, onClick: () => setOpen(!open) },
              h('span', null, t('permitPast')),
              h(IconChevronDownOutlineRegular, { size: 12, className: 'aw-permit-chevron' })) : null),
          open ? row.data ? render(row) : h(PinnedPermissionEvent, { key: `${sessionId}:${row.seq}`, sessionId, seq: row.seq, render }) : null)
      }

      function QuestionHistory(props) {
        const views = useQaViews()
        if (views?.QuestionHistory) return h(views.QuestionHistory, props)
        const row = props.row
        return h(EventRow, { live: props.live, row: row.data ? row : { type: 'interaction', data: { kind: row.interaction, params: { title: row.title } } } })
      }

      function isImeComposing(event) {
        return Boolean(event.nativeEvent?.isComposing || event.keyCode === 229)
      }

      function QuestionCard(props) {
        const views = useQaViews()
        return views?.QuestionCard ? h(views.QuestionCard, props) : null
      }
      const costNumber = n => new Intl.NumberFormat(undefined, { maximumSignificantDigits: 21 }).format(n)
      const noticeLevel = severity => ['info', 'warning', 'error'].includes(severity) ? t('notice.' + severity) : severity
      const noticeIcon = severity => h(severity === 'warning' || severity === 'error' ? IconWarningTriangleOutlineRegular : IconInfoOutlineRegular, { size: 14 })

      function NoticeRow({ row, recordId, remoteId }) {
        const [open, toggle] = React.useState(false), [detail, setDetail] = React.useState(null), [failure, fail] = React.useState('')
        React.useEffect(() => {
          if (!open || !row.hasDetail || detail) return
          const controller = new AbortController()
          api({ action: 'events', sessionId: recordId, after: row.seq - 1, limit: 1 }, controller.signal).then(page => {
            if (controller.signal.aborted) return
            const receipt = noticeReceipt(page.events?.[0], remoteId)
            if (!receipt || receipt.seq !== row.seq || receipt.phase !== row.phase || receipt.severity !== row.severity) throw new Error(t('notice.unavailable'))
            setDetail(receipt); fail('')
          }).catch(e => { if (!controller.signal.aborted) fail(e.message) })
          return () => controller.abort()
        }, [open, detail, row.hasDetail, row.seq, row.phase, row.severity, recordId, remoteId])
        const notice = detail ?? row, tone = ['warning', 'error'].includes(row.severity) ? row.severity : 'info'
        return h('div', { className: 'aw-notice', 'data-level': tone }, h(DisclosureRow, { title: row.title, icon: noticeIcon(row.severity), open, expandable: true, expandOnRowClick: true, keepContentWhenOpen: true, onToggle: () => { fail(''); toggle(!open) },
          collapsedContent: h('span', { className: 'aw-call-meta' }, t('notice.level', { level: noticeLevel(row.severity) })) },
          open ? h('div', { className: 'aw-detail aw-section' }, h('small', { className: 'aw-note' }, t('notice.' + row.phase), row.at && h('time', { dateTime: row.at }, ' · ', stamp(row.at))),
            row.cliParent && h('span', { className: 'aw-note' }, t('notice.fromTask', { id: row.cliParent })),
            notice.title !== row.title && h('strong', { className: 'aw-text' }, notice.title), notice.description && h('div', { className: 'aw-text' }, notice.description),
            row.hasDetail && !detail && h('small', { className: failure ? 'aw-error' : 'aw-note' }, failure || t('loading'))) : null))
      }

      function ConnectionNotices({ report }) {
        const [open, toggle] = React.useState(false), latest = report.items[0]
        return h('section', { className: 'aw-connection-notices', 'aria-label': t('notice.feed') }, h(DisclosureRow, { title: t('notice.feed'), icon: noticeIcon(latest.severity), open, expandable: true, expandOnRowClick: true, keepContentWhenOpen: true, onToggle: () => toggle(!open),
          collapsedContent: h('span', { className: 'aw-call-meta aw-ellipsis' }, noticeLevel(latest.severity), ' · ', latest.title) },
          open ? h('div', { className: 'aw-section' }, h('small', { className: 'aw-note' }, t('notice.recent')), report.items.map(item => h(NoticeRow, { key: item.seq, row: item, recordId: report.externalId, remoteId: report.remoteId }))) : null))
      }

      function ContextReport({ report, title }) {
        const tt = useT(), [open, setOpen] = React.useState(false), w = report.window, percent = Math.round(w.used / w.size * 100)
        return h(DisclosureRow, { title, open, expandable: true, expandOnRowClick: true, keepContentWhenOpen: true, onToggle: () => setOpen(!open),
          collapsedContent: h('span', { className: 'aw-call-meta aw-usage-meta' }, h('span', { className: 'aw-usage-meter', 'aria-hidden': true }, h('i', { style: { width: Math.min(100, percent) + '%' } })), number(percent) + '%') },
          open ? h('div', { className: 'aw-usage-detail' }, h('strong', null, tt('usageContext', { used: number(w.used), size: number(w.size), percent: number(percent) })),
            w.model && h('span', null, tt('ctxModel', { model: w.model })), w.cost && h('span', null, tt('ctxCost', { amount: costNumber(w.cost.amount), unit: w.cost.currency })),
            report.at && h('span', { className: 'aw-note' }, tt('ctxAt', { time: stamp(report.at) })), h('small', { className: 'aw-note' }, tt('ctxScope'))) : null)
      }

      function SessionTokens({ row }) {
        const tt = useT(), [open, setOpen] = React.useState(false), v = row.totals
        const labels = { totalTokens: 'ctxTotal', inputTokens: 'ctxInput', outputTokens: 'ctxOutput', cachedReadTokens: 'ctxCacheRead', cachedWriteTokens: 'ctxCacheWrite', thoughtTokens: 'ctxThought' }
        return h(DisclosureRow, { title: tt('ctxTotals'), open, expandable: true, expandOnRowClick: true, keepContentWhenOpen: true, onToggle: () => setOpen(!open),
          collapsedContent: h('span', { className: 'aw-call-meta aw-usage-meta' }, number(v.totalTokens)) }, open ? h('div', { className: 'aw-usage-detail' },
            h('dl', null, Object.entries(labels).filter(([key]) => v[key] != null).map(([key, label]) => h(React.Fragment, { key }, h('dt', null, tt(label)), h('dd', null, number(v[key]))))),
            h('small', { className: 'aw-note' }, tt('ctxTotalsScope')), row.stopReason && h('small', { className: 'aw-note' }, tt('stopReason', { reason: row.stopReason }))) : null)
      }

      function usageText(usage) {
        if (!usage) return t('unknownUsage')
        const parts = []
        if (Number.isFinite(usage.used) && Number.isFinite(usage.size) && usage.size > 0) {
          parts.push(t('usageContext', { used: number(usage.used), size: number(usage.size), percent: Math.round(usage.used / usage.size * 100) }))
        }
        if (Number.isFinite(usage.cost?.amount)) parts.push(t('usageCost', { amount: costNumber(usage.cost.amount), currency: usage.cost.currency ?? '' }))
        return parts.length ? parts.join(' · ') : null
      }

      function NativeTrace({ sessionId, turn, step, messageId, reference, openFile, collapsible = false, defaultOpen = false }) {
        const tt = useT()
        const view = useNative(sessionId)
        const [open, setOpen] = React.useState(defaultOpen)
        const [fallback, setFallback] = React.useState(null)
        const [events, setEvents] = React.useState(EMPTY)
        const [ready, setReady] = React.useState(false)
        const [raw, setRaw] = React.useState(false)
        const [error, setError] = React.useState('')
        const [loadingOlder, setLoadingOlder] = React.useState(false)
        const after = React.useRef(0)
        const started = React.useRef(false)
        const generation = React.useRef(0)
        const traceRef = React.useRef(null)
        const matches = run => reference ? run.id === reference.turnId : messageId && run.messageId ? run.messageId === messageId : run.turn === turn && run.step === step
        const current = view.data?.sessions.find(s => (reference ? s.id === reference.sessionId : s.native.sessionId === sessionId) && s.native.runs.some(matches))
        const session = current ?? fallback
        const run = session?.native.runs.findLast(matches)
        const active = !!run && ACTIVE_RUN.has(run.state)
        const target = run?.to ?? session?.eventSeq ?? 0
        const traceTrigger = run?.traceVersion !== undefined ? `v:${run.traceVersion}:${run.state}` : `seq:${target}:${run?.state ?? ''}`
        const lateRevision = current ? run?.compactionRevision : view.data?.sessions.find(s => s.id === fallback?.id)?.native.compactionRevision
        const from = run?.from ?? 1
        const traceReady = !!fallback?.native.runs.some(matches)
        const readTrace = React.useRef(null)
        React.useEffect(() => {
          const controller = new AbortController()
          setFallback(previous => reference && previous?.id === reference.sessionId && previous.native.runs.some(r => r.id === reference.turnId) ? previous : null)
          let loading = false, again = false, throttleTimer = null, lastFetchedAt = 0
          const execute = async () => {
            if (loading) { again = true; return }
            loading = true
            try {
              do {
                again = false
                lastFetchedAt = Date.now()
                const value = await api({ action: 'native-trace', dshSessionId: sessionId, turn, step, messageId,
                  ...(reference ? { externalId: reference.sessionId, runId: reference.turnId } : {}) }, controller.signal)
                if (controller.signal.aborted) return
                setFallback(value); setError('')
              } while (again)
            } catch (failure) { if (!controller.signal.aborted) setError(failure.message) } finally { loading = false }
          }
          readTrace.current = immediate => {
            if (controller.signal.aborted) return
            const wait = immediate ? 0 : Math.max(0, 300 - (Date.now() - lastFetchedAt))
            if (wait === 0) {
              clearTimeout(throttleTimer)
              throttleTimer = null
              void execute()
              return
            }
            if (throttleTimer) return
            throttleTimer = setTimeout(() => {
              throttleTimer = null
              void execute()
            }, wait)
          }
          return () => { clearTimeout(throttleTimer); controller.abort(); readTrace.current = null }
        }, [sessionId, turn, step, messageId, reference?.sessionId, reference?.turnId])
        React.useEffect(() => {
          if (collapsible && !open) return
          void readTrace.current?.(!active)
        }, [sessionId, turn, step, messageId, reference?.sessionId, reference?.turnId, traceTrigger, lateRevision, collapsible, open, active])
        React.useEffect(() => {
          started.current = false
          generation.current++
          setLoadingOlder(false)
          setEvents(EMPTY)
          setReady(false)
        }, [session?.id, run?.id, raw])
        React.useEffect(() => {
          if (!raw || !session || !run) return
          if (!started.current) { after.current = Math.max(0, from - 1, target - 200); started.current = true }
          if (after.current >= target) { setReady(true); return }
          const controller = new AbortController()
          const own = generation.current
          void (async () => {
            try {
              while (after.current < target && !controller.signal.aborted) {
                const page = await api({ action: 'events', sessionId: session.id, after: after.current, limit: 200 }, controller.signal)
                if (controller.signal.aborted || own !== generation.current) return
                if (page.next <= after.current) break
                after.current = Math.min(page.next, target)
                setEvents(old => uniqueEvents([...old, ...page.events.filter(event => event.seq <= target && event.seq >= from)]))
              }
              setReady(true)
              setError('')
            } catch (failure) { if (!controller.signal.aborted) setError(failure.message) }
          })()
          return () => controller.abort()
        }, [session?.id, run?.id, target, raw])
        if (!session || !run) return error ? h('p', { className: 'aw-error', role: 'alert' }, error) : null
        const older = async () => {
          const own = generation.current
          const first = events[0]?.seq ?? target + 1
          setLoadingOlder(true)
          try {
            const page = await api({ action: 'events', sessionId: session.id, after: Math.max(from - 1, first - 201), limit: Math.min(200, first - from) })
            if (own === generation.current) setEvents(old => uniqueEvents([...page.events.filter(event => event.seq >= from && event.seq < first), ...old]))
          } catch (failure) { if (own === generation.current) setError(failure.message) } finally { if (own === generation.current) setLoadingOlder(false) }
        }
        const name = view.data?.providers.find(provider => provider.id === session.providerId)?.label ?? session.providerId
        const state = active ? (run.state === 'preparing' ? 'preparing' : session.state) : run.state
        const files = run.files?.length ?? 0
        const summary = [
          state === 'completed' ? null : stateText(state),
          run.tools ? (run.tools === 1 ? tt('traceTool') : tt('traceTools', { n: run.tools })) : null,
          files ? (files === 1 ? tt('traceFile') : tt('traceFiles', { n: files })) : null,
        ].filter(Boolean).join(' · ')
        const expanded = !collapsible || open
        const runErrorText = extractIssueText(run.error)
        const runCancelText = !runErrorText && run.state === 'interrupted' ? cancelCauseText(run.cancelCause, run.cancelReason, tt) : ''
        const headMeta = h(React.Fragment, null,
          h(StateDot, { state: settle(DOT[state] ?? 'idle', active) }),
          h('span', null, tt('trace', { name })),
          summary ? h('span', { className: 'aw-ellipsis', title: summary }, summary) : null)
        return h('section', { ref: traceRef, className: 'acpw aw-trace', 'aria-label': tt('trace', { name }) },
          h('div', { className: 'aw-trace-head' },
            collapsible
              ? h('button', { type: 'button', className: 'aw-trace-toggle', 'aria-expanded': open, 'aria-label': tt(open ? 'collapse' : 'expand') + ' · ' + tt('trace', { name }), onClick: () => setOpen(v => !v) },
                headMeta,
                h(open ? IconChevronUpOutlineRegular : IconChevronDownOutlineRegular, { size: 14, className: 'aw-trace-chevron' }))
              : h(React.Fragment, null, headMeta, h('span', { className: 'aw-grow' })),
            expanded ? h(Button, { size: 'sm', variant: 'ghost', 'aria-pressed': raw, onClick: () => setRaw(!raw) }, tt(raw ? 'viewTimeline' : 'viewRaw')) : null),
          expanded ? h('div', { className: 'aw-trace-body' },
            run.context ? h(ContextReceipt, { context: run.context, handoff: run.handoff }) : null,
            raw ? h('div', { className: 'aw-trace-meta' }, h(PathLabel, { path: session.cwd, className: 'aw-path' }),
              !run.context && run.handoff !== undefined ? h('span', null, tt(run.handoff ? 'handoff' : 'sameContext')) : null,
              events[0]?.seq > from ? h(Button, { size: 'sm', variant: 'ghost', disabled: loadingOlder, onClick: older }, tt('older')) : null) : null,
            run.stopReason && run.stopReason !== 'end_turn' ? h('p', { className: 'aw-note' }, tt('stopReason', { reason: run.stopReason })) : null,
            runCancelText ? h('p', { className: 'aw-note' }, runCancelText) : null,
            (raw ? ready || events.length : traceReady) ? h(TraceList, { key: `${session.id}:${run.id}`, recordId: session.id, remoteId: session.remoteId, events, folded: raw ? undefined : fallback.rows, raw, interactions: current?.interactions ?? EMPTY, live: active, conversation: true, openFile, cwd: session.cwd }) : h('p', { className: 'aw-note' }, tt('loading')),
            runErrorText ? h('p', { className: 'aw-error', role: 'alert' }, runErrorText) : null,
            error || view.error ? h('p', { className: 'aw-error', role: 'alert' }, error || view.error) : null,
            collapsible ? h('div', { className: 'aw-trace-foot' }, h(Button, { size: 'sm', variant: 'ghost', onClick: () => { setOpen(false); requestAnimationFrame(() => traceRef.current?.scrollIntoView({ block: 'nearest' })) } }, tt('collapseTrace'))) : null) : (
            (runErrorText || error || view.error) ? h('div', { className: 'aw-trace-body' },
              runErrorText ? h('p', { className: 'aw-error', role: 'alert' }, runErrorText) : null,
              error || view.error ? h('p', { className: 'aw-error', role: 'alert' }, error || view.error) : null) : null))
      }

      function formatChars(value) {
        if (!Number.isFinite(value) || value < 0) return '0'
        if (value >= 1000) return `${(value / 1000).toFixed(value >= 10_000 ? 0 : 1)}k`
        return String(Math.round(value))
      }

      function contextKindLabel(kind, tt) {
        switch (kind) {
          case 'system-prompt': return tt('ctxKindSystemPrompt')
          case 'host-bridge': return tt('ctxKindHostBridge')
          case 'runtime-context': return tt('ctxKindRuntimeContext')
          case 'skill-catalog': return tt('ctxKindSkillCatalog')
          case 'agent-instructions': return tt('ctxKindAgentInstructions')
          case 'time-context': return tt('ctxKindTimeContext')
          case 'nowledge-context': return tt('ctxKindNowledge')
          case 'dsh-history': return tt('ctxKindDshHistory')
          case 'skill-invocation': return tt('ctxKindSkillInvocation')
          case 'session-reference': return tt('ctxKindSessionReference')
          case 'developer':
          case 'tool-registry': return tt('ctxKindDeveloper')
          default: return kind || 'context'
        }
      }

      function contextActionMeta(action, tt) {
        if (action === 'sent') return { label: tt('ctxActionSent'), tone: 'success' }
        if (action === 'compacted') return { label: tt('ctxActionCompacted'), tone: 'warn' }
        if (action === 'ignored') return { label: tt('ctxActionIgnored'), tone: 'quiet' }
        return { label: tt('ctxActionDropped'), tone: 'quiet' }
      }

      function contextReasonLabel(reason, tt) {
        switch (reason) {
          case 'host-only': return tt('ctxReasonHostOnly')
          case 'cli-owned': return tt('ctxReasonCliOwned')
          case 'policy-off': return tt('ctxReasonPolicyOff')
          case 'empty': return tt('ctxReasonEmpty')
          case 'markdown-only': return tt('ctxReasonMarkdownOnly')
          case 'handoff': return tt('ctxReasonHandoff')
          case 'delta': return tt('ctxReasonDelta')
          case 'system-prompt-append': return tt('ctxReasonSystemPromptAppend')
          case 'dedup-workspace': return tt('ctxReasonDedupWorkspace')
          case 'budget-trim': return tt('ctxReasonBudgetTrim')
          default: return reason || ''
        }
      }

      function ContextReceipt({ context, handoff }) {
        const tt = useT()
        const [open, setOpen] = React.useState(false)
        if (!context) return null
        const items = Array.isArray(context.items) ? context.items : EMPTY
        const mcpServers = Array.isArray(context.mcp?.servers) ? context.mcp.servers : EMPTY
        const forwardedMcp = Array.isArray(context.mcp?.forwardedServers) ? context.mcp.forwardedServers : EMPTY
        if (!items.length && !mcpServers.length) return null
        const parts = [
          context.sentCount ? tt('ctxSummarySent', { n: context.sentCount }) : null,
          context.compactedCount ? tt('ctxSummaryCompacted', { n: context.compactedCount }) : null,
          context.droppedCount ? tt('ctxSummarySkipped', { n: context.droppedCount }) : null,
          mcpServers.length ? tt('ctxSummaryMcp', { n: mcpServers.length }) : null,
        ].filter(Boolean)
        return h('div', { className: 'aw-ctx-receipt' },
          h('button', {
            type: 'button',
            className: 'aw-ctx-toggle',
            'aria-expanded': open,
            onClick: () => setOpen(v => !v),
          },
          h('span', { className: 'aw-ctx-name' }, tt('ctxReceiptTitle')),
          parts.length ? h('span', { className: 'aw-ctx-meta' }, parts.join(' · ')) : null,
          handoff !== undefined ? h('span', { className: 'aw-ctx-meta' }, `· ${tt(handoff ? 'handoff' : 'sameContext')}`) : null,
          h(open ? IconChevronUpOutlineRegular : IconChevronDownOutlineRegular, { size: 13, className: 'aw-trace-chevron' })),
          open ? h('div', { className: 'aw-ctx-list' },
            items.map((item, idx) => {
              const action = contextActionMeta(item.action, tt)
              const reason = contextReasonLabel(item.reason, tt)
              const sizeText = item.beforeChars && item.beforeChars !== item.chars
                ? tt('ctxCharsReduced', { before: formatChars(item.beforeChars), after: formatChars(item.chars ?? 0) })
                : item.chars ? tt('ctxChars', { n: formatChars(item.chars) }) : ''
              return h('div', { key: `${item.kind}:${idx}`, className: 'aw-ctx-row' },
                h(Tag, { tone: action.tone }, action.label),
                h('span', { className: 'aw-ctx-name' }, contextKindLabel(item.kind, tt)),
                item.label ? h('span', { className: 'aw-ctx-label aw-mono aw-ellipsis', title: item.label }, item.label) : null,
                item.count ? h('span', { className: 'aw-ctx-meta' }, tt('ctxHistoryCount', { n: item.count })) : null,
                reason ? h('span', { className: 'aw-ctx-meta' }, reason) : null,
                sizeText ? h('span', { className: 'aw-ctx-meta' }, sizeText) : null)
            }),
            h('div', { className: 'aw-ctx-row' },
              h(Tag, { tone: mcpServers.length ? 'success' : 'quiet' }, tt(mcpServers.length ? 'ctxMcpMounted' : 'ctxMcpNone')),
              mcpServers.length ? h('span', { className: 'aw-ctx-label aw-mono' }, mcpServers.join(', ')) : null,
              forwardedMcp.length ? h('span', { className: 'aw-ctx-meta' }, tt('ctxMcpProxied', { names: forwardedMcp.join(', ') })) : null)) : null)
      }

      function ContextScopeSection({ context, disabled, onToggle }) {
        const tt = useT()
        if (!context) return null
        const policy = {
          agentInstructions: context.policy?.agentInstructions !== false,
          timeContext: context.policy?.timeContext !== false,
          nowledgeContext: context.policy?.nowledgeContext !== false,
          systemPromptAppend: context.policy?.systemPromptAppend === true,
        }
        const mcpServers = Array.isArray(context.mcpServers) ? context.mcpServers : EMPTY
        const forwardedMcp = Array.isArray(context.forwardedMcpServers) ? context.forwardedMcpServers : EMPTY
        const excludedMcp = Array.isArray(context.excludedMcpServers) ? context.excludedMcpServers : EMPTY
        const extraDirs = Array.isArray(context.additionalDirectories) ? context.additionalDirectories : EMPTY
        const plannedMcp = mcpServers.length
          ? mcpServers.map(item => item.name)
          : ['dsh_agents', ...(forwardedMcp.length ? (context.compactMcpBridge ? ['dsh_mcp'] : forwardedMcp) : [])]
        return h('div', { className: 'aw-ctx-scope' },
          h('strong', null, tt('ctxScopeTitle')),
          h('p', { className: 'aw-note' }, tt('ctxScopeOwned')),
          h('div', { className: 'aw-ctx-row' },
            h(Tag, { tone: 'quiet' }, tt('ctxMcpMounted')),
            h('span', { className: 'aw-ctx-label aw-mono' }, plannedMcp.join(', ')),
            forwardedMcp.length ? h('span', { className: 'aw-ctx-meta' }, tt('ctxMcpProxied', { names: forwardedMcp.join(', ') })) : null),
          excludedMcp.length ? h('div', { className: 'aw-ctx-row' },
            h(Tag, { tone: 'quiet' }, tt('ctxExcludedMcpLabel')),
            h('span', { className: 'aw-ctx-label aw-mono' }, excludedMcp.join(', '))) : null,
          extraDirs.length ? h('div', { className: 'aw-ctx-row' },
            h(Tag, { tone: 'quiet' }, tt('ctxExtraDirsLabel')),
            h('span', { className: 'aw-ctx-label aw-mono aw-ellipsis', title: extraDirs.join('\n') }, extraDirs.join(', '))) : null,
          h('div', { className: 'aw-ctx-switches' },
            h('div', { className: 'aw-ctx-switch-row' },
              h('span', null, tt('ctxPolicyAgentInstructions')),
              h(Switch, { checked: policy.agentInstructions, disabled, label: tt('ctxPolicyAgentInstructions'), onChange: checked => onToggle('agentInstructions', checked) })),
            h('div', { className: 'aw-ctx-switch-row' },
              h('span', null, tt('ctxPolicyTimeContext')),
              h(Switch, { checked: policy.timeContext, disabled, label: tt('ctxPolicyTimeContext'), onChange: checked => onToggle('timeContext', checked) })),
            h('div', { className: 'aw-ctx-switch-row' },
              h('span', null, tt('ctxPolicyNowledge')),
              h(Switch, { checked: policy.nowledgeContext, disabled, label: tt('ctxPolicyNowledge'), onChange: checked => onToggle('nowledgeContext', checked) })),
            (context.systemPromptAppendSupported || policy.systemPromptAppend) ? h('div', { className: 'aw-ctx-switch-row' },
              h('span', null, tt('ctxPolicySystemPromptAppend')),
              h(Switch, { checked: policy.systemPromptAppend, disabled, label: tt('ctxPolicySystemPromptAppend'), onChange: checked => onToggle('systemPromptAppend', checked) })) : null),
          h('p', { className: 'aw-note' }, tt('ctxScopeHint')))
      }


      return {
        fold,
        PreviewDisclosure,
        Status,
        ToolDetails,
        TraceList,
        PinnedPermissionEvent,
        permissionScope,
        PermissionBody,
        PermissionHistory,
        QuestionHistory,
        isImeComposing,
        QuestionCard,
        costNumber,
        NoticeRow,
        ConnectionNotices,
        ContextReport,
        SessionTokens,
        usageText,
        NativeTrace,
        ContextReceipt,
        ContextScopeSection,
      }
    }

    return { createTraceViews }
  },
})
