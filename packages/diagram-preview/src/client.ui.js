window.__ModuleLoader__.load({
  id: 'dsh-diagram-preview',
  chunk: 'client.ui.js',
  factory(require) {
    const React = require('react')
    let primitives = null
    try { primitives = require('@deepseek-ai/dsh-client-ui-primitives') } catch {}
    const h = React.createElement

    const MAX_UI_BYTES = 128 * 1024
    const MAX_DEPTH = 6
    const MAX_NODES = 120
    const TAG_TONES = new Set(['outline', 'solid', 'neutral', 'quiet', 'success', 'info', 'warning', 'danger'])
    const STATE_VALUES = new Set(['ongoing', 'done', 'error', 'warning', 'idle', 'pending', 'interrupted'])
    const BTN_VARIANTS = new Set(['primary', 'ghost', 'outline', 'toolbar'])
    const CALLOUT_TONES = new Set(['info', 'success', 'warning', 'danger'])
    const METRIC_TONES = new Set(['neutral', 'accent', 'success', 'warning', 'danger'])

    function stripJsonc(src) {
      let out = ''
      let i = 0
      const len = src.length
      let inStr = false
      let esc = false
      while (i < len) {
        const ch = src[i]
        const next = src[i + 1]
        if (inStr) {
          out += ch
          if (esc) esc = false
          else if (ch === '\\') esc = true
          else if (ch === '"') inStr = false
          i++
          continue
        }
        if (ch === '"') {
          inStr = true
          out += ch
          i++
          continue
        }
        if (ch === '/' && next === '/') {
          i += 2
          while (i < len && src[i] !== '\n') i++
          continue
        }
        if (ch === '/' && next === '*') {
          i += 2
          while (i < len && !(src[i] === '*' && src[i + 1] === '/')) i++
          i += 2
          continue
        }
        out += ch
        i++
      }
      return out.replace(/,\s*([}\]])/g, '$1')
    }

    function parseUiSpec(code) {
      if (typeof code !== 'string') return null
      const trimmed = code.trim()
      if (!trimmed || trimmed.length > MAX_UI_BYTES) return null
      if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) return null
      try {
        const parsed = JSON.parse(stripJsonc(trimmed))
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(item => item && typeof item === 'object' && typeof item.type === 'string')
          return valid.length > 0 ? { nodes: valid } : null
        }
        if (parsed && typeof parsed === 'object') {
          if (typeof parsed.type === 'string') return { nodes: [parsed] }
          const list = Array.isArray(parsed.items) ? parsed.items : (Array.isArray(parsed.children) ? parsed.children : null)
          if (list) {
            const valid = list.filter(item => item && typeof item === 'object' && typeof item.type === 'string')
            return valid.length > 0 ? { nodes: valid } : null
          }
        }
      } catch {}
      return null
    }

    function safeCopy(text) {
      if (primitives?.writeClipboard) return primitives.writeClipboard(text)
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        return navigator.clipboard.writeText(text).then(() => true, () => false)
      }
      return Promise.resolve(false)
    }

    function normalizeState(raw) {
      const s = String(raw ?? '').trim().toLowerCase()
      if (s === 'running' || s === 'active' || s === 'loading') return 'ongoing'
      if (s === 'ok' || s === 'success' || s === 'passed' || s === 'completed') return 'done'
      if (s === 'fail' || s === 'failed' || s === 'danger') return 'error'
      if (s === 'warn') return 'warning'
      if (s === 'stopped') return 'interrupted'
      return STATE_VALUES.has(s) ? s : 'idle'
    }

    function normalizeTagTone(raw) {
      const s = String(raw ?? '').trim().toLowerCase()
      if (s === 'accent' || s === 'primary') return 'info'
      if (s === 'error') return 'danger'
      if (s === 'warn') return 'warning'
      return TAG_TONES.has(s) ? s : 'neutral'
    }

    function IconChevronCode({ size = 13 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.15, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': 'true',
      },
      h('path', { d: 'M5.5 4.5 2 8l3.5 3.5' }),
      h('path', { d: 'M10.5 4.5 14 8l-3.5 3.5' }),
      h('path', { d: 'M9 3 7 13' }))
    }

    function IconChevronSmall({ size = 14 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.15, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': 'true',
      }, h('path', { d: 'M6 4l4 4-4 4' }))
    }

    const UiErrorBoundary = typeof React.Component === 'function'
      ? class UiErrorBoundary extends React.Component {
        constructor(props) {
          super(props)
          this.state = { failed: false }
        }

        static getDerivedStateFromError() {
          return { failed: true }
        }

        render() {
          if (this.state.failed) return this.props.fallback ?? null
          return this.props.children
        }
      }
      : ({ children }) => children

    function renderTagBadge(spec, key) {
      const TagComp = primitives?.Tag
      const label = typeof spec === 'string' ? spec : String(spec?.label ?? spec?.text ?? '').trim()
      if (!label) return null
      const tone = typeof spec === 'object' && spec ? normalizeTagTone(spec.tone) : 'neutral'
      return TagComp
        ? h(TagComp, { key, tone }, label)
        : h('span', { key, className: 'dsh-ui-tag', 'data-tone': tone }, label)
    }

    function DisclosureNode({ node, renderChild, ctx }) {
      const [open, setOpen] = React.useState(() => Boolean(node.open ?? node.defaultOpen))
      const DisclosureRow = primitives?.DisclosureRow
      const StateDot = primitives?.StateDot
      const FileTypeIcon = primitives?.FileTypeIcon
      const PathLabel = primitives?.PathLabel
      const title = String(node.title ?? node.label ?? '').trim()
      if (!title) return null
      const summary = typeof node.summary === 'string' ? node.summary.trim() : (typeof node.subtitle === 'string' ? node.subtitle.trim() : '')
      const status = node.status ? normalizeState(node.status) : null
      const pathStr = typeof node.path === 'string' ? node.path.trim() : ''
      const rawChildren = node.children ?? node.content ?? node.body
      const hasBody = rawChildren != null && rawChildren !== '' && (!Array.isArray(rawChildren) || rawChildren.length > 0)

      const leadingIcon = status && StateDot
        ? h(StateDot, { state: status, size: status === 'ongoing' ? 14 : 9 })
        : pathStr && FileTypeIcon
          ? h(FileTypeIcon, { path: pathStr, size: 15 })
          : primitives?.IconChevronRightOutlineRegular
            ? h(primitives.IconChevronRightOutlineRegular, { size: 14 })
            : h(IconChevronSmall, { size: 14 })

      const accessoryParts = []
      if (node.tag) {
        const badge = renderTagBadge(node.tag, 'tag')
        if (badge) accessoryParts.push(badge)
      }
      if (pathStr) {
        const lineNum = Number.isInteger(node.line) ? node.line : undefined
        accessoryParts.push(h('button', {
          key: 'path',
          type: 'button',
          className: 'dsh-ui-path-btn',
          onClick: e => {
            e.stopPropagation()
            ctx.openFile(pathStr, { line: lineNum })
          },
        }, PathLabel ? h(PathLabel, { path: pathStr }) : h('span', null, pathStr), lineNum ? h('span', { className: 'dsh-ui-line' }, `:${lineNum}`) : null))
      }
      const accessory = accessoryParts.length > 0
        ? h('span', { className: 'dsh-ui-acc', 'data-text-interaction-exclude': '' }, accessoryParts)
        : undefined

      if (!DisclosureRow) {
        return h('div', { className: 'dsh-ui-details' },
          h('button', {
            type: 'button',
            className: 'dsh-ui-summary',
            'aria-expanded': hasBody ? open : undefined,
            disabled: !hasBody,
            onClick: () => { if (hasBody) setOpen(v => !v) },
          }, title, summary ? h('span', { className: 'dsh-ui-muted' }, ` · ${summary}`) : null),
          hasBody && open && h('div', { className: 'dsh-ui-disc-body' }, renderChild(rawChildren)))
      }

      return h(DisclosureRow, {
        icon: leadingIcon,
        title,
        open: hasBody ? open : false,
        expandable: hasBody,
        running: status === 'ongoing',
        expandOnRowClick: hasBody,
        previewChevron: !status && hasBody,
        keepContentWhenOpen: Boolean(summary),
        onToggle: () => { if (hasBody) setOpen(v => !v) },
        collapsedContent: summary
          ? h(React.Fragment, null,
            h('span', { className: 'dsh-ui-sep', 'aria-hidden': 'true' }),
            h('span', { className: 'dsh-ui-disc-sum', title: summary }, summary))
          : undefined,
        headerAccessory: accessory,
      }, hasBody && open ? h('div', { className: 'dsh-ui-disc-body' }, renderChild(rawChildren)) : null)
    }

    function TabsNode({ node, renderChild }) {
      const uid = React.useId().replace(/[^A-Za-z0-9_-]/g, '')
      const rawItems = Array.isArray(node.items) ? node.items : (Array.isArray(node.tabs) ? node.tabs : [])
      const items = rawItems
        .filter(item => item && typeof item === 'object')
        .map((item, idx) => {
          const val = String(item.value ?? item.id ?? idx)
          const label = String(item.label ?? item.title ?? val)
          return {
            value: val,
            label,
            id: `du-t-${uid}-${idx}`,
            panelId: `du-p-${uid}-${idx}`,
            content: item.content ?? item.children ?? item.body ?? item.text ?? null,
          }
        })
      const initial = items.some(it => it.value === String(node.defaultValue ?? node.value ?? ''))
        ? String(node.defaultValue ?? node.value)
        : (items[0]?.value ?? '')
      const [active, setActive] = React.useState(initial)
      if (items.length === 0) return null
      const current = items.find(it => it.value === active) ?? items[0]
      const useControl = node.type === 'segmented' || node.variant === 'control'
      const SegmentedTabs = primitives?.SegmentedTabs
      const SegmentedControl = primitives?.SegmentedControl

      const bar = useControl && SegmentedControl
        ? h(SegmentedControl, {
          id: `du-seg-${uid}`,
          value: current.value,
          label: String(node.label ?? 'Tabs'),
          options: items.map(it => ({ value: it.value, label: it.label })),
          onChange: setActive,
        })
        : SegmentedTabs
          ? h(SegmentedTabs, {
            items: items.map(it => ({ value: it.value, label: it.label, id: it.id, panelId: it.panelId })),
            value: current.value,
            label: String(node.label ?? 'Tabs'),
            onChange: setActive,
          })
          : h('div', { className: 'dsh-ui-tabs-fallback', role: 'tablist' },
            items.map(it => h('button', {
              key: it.value,
              type: 'button',
              role: 'tab',
              id: it.id,
              'aria-selected': it.value === current.value,
              'aria-controls': it.panelId,
              className: 'dsh-ui-tab-btn',
              onClick: () => setActive(it.value),
            }, it.label)))

      return h('div', { className: 'dsh-ui-tabs' },
        h('div', { className: 'dsh-ui-tabs-bar', 'data-text-interaction-exclude': '' }, bar),
        current.content != null && h('div', {
          id: current.panelId,
          role: 'tabpanel',
          'aria-labelledby': current.id,
          className: 'dsh-ui-tabs-panel',
        }, renderChild(current.content)))
    }

    function PillsNode({ node }) {
      const Pill = primitives?.Pill
      const rawItems = Array.isArray(node.items) ? node.items : []
      const [selected, setSelected] = React.useState(() => (typeof node.defaultValue === 'string' ? node.defaultValue : ''))
      if (rawItems.length === 0) return null
      const selectable = Boolean(node.selectable)
      return h('div', { className: 'dsh-ui-wrap', 'data-text-interaction-exclude': '' },
        rawItems.map((item, idx) => {
          const isObj = item && typeof item === 'object'
          const label = isObj ? String(item.label ?? item.text ?? '') : String(item ?? '')
          if (!label) return null
          const val = isObj ? String(item.value ?? label) : label
          const active = selectable ? selected === val : Boolean(isObj && item.active)
          const onClick = selectable ? () => setSelected(val) : undefined
          return Pill
            ? h(Pill, { key: `${val}-${idx}`, active, onClick }, label)
            : h('span', { key: `${val}-${idx}`, className: 'dsh-ui-tag', 'data-tone': active ? 'solid' : 'neutral' }, label)
        }))
    }

    function displayPath(path, cwd) {
      const normalized = path.replace(/\\/g, '/')
      const base = cwd && String(cwd).replace(/\\/g, '/').replace(/\/+$/, '') + '/'
      return base && normalized.startsWith(base) ? normalized.slice(base.length) || '.' : path
    }

    function FileRow({ item, ctx }) {
      const FileTypeIcon = primitives?.FileTypeIcon
      const PathLabel = primitives?.PathLabel
      const pathStr = typeof item === 'string' ? item.trim() : String(item?.path ?? '').trim()
      if (!pathStr) return null
      const isObj = item && typeof item === 'object'
      const lineNum = isObj && Number.isInteger(item.line) ? item.line : undefined
      const colNum = isObj && Number.isInteger(item.column) ? item.column : undefined
      const dest = isObj && (item.destination === 'sidebar' || item.destination === 'float') ? item.destination : undefined
      const label = isObj && typeof item.label === 'string' ? item.label.trim() : ''
      const summary = isObj && typeof item.summary === 'string' ? item.summary.trim() : ''
      const tagEl = isObj && item.tag ? renderTagBadge(item.tag, 'tag') : null
      const pathLabel = displayPath(pathStr, ctx.cwd)
      const location = lineNum == null ? '' : ':' + lineNum + (colNum == null ? '' : ':' + colNum)
      return h('div', { className: 'dsh-ui-file-row', 'data-text-interaction-exclude': '' },
        h('button', {
          type: 'button',
          className: 'dsh-ui-file-btn',
          title: pathStr + location,
          onClick: () => ctx.openFile(pathStr, { line: lineNum, column: colNum, destination: dest }),
        },
        FileTypeIcon ? h(FileTypeIcon, { path: pathStr, size: 15, className: 'dsh-ui-file-ic' }) : null,
        label && label !== pathLabel ? h('span', { className: 'dsh-ui-file-lbl', title: label }, label) : null,
        !label && PathLabel
          ? h(PathLabel, { path: pathLabel, className: 'dsh-ui-file-path' })
          : h('span', { className: 'dsh-ui-file-path' }, pathLabel),
        location ? h('span', { className: 'dsh-ui-line' }, location) : null),
        tagEl,
        summary ? h('span', { className: 'dsh-ui-file-sum' }, summary) : null)
    }

    function ReadNode({ node, ctx }) {
      const ReadBlock = primitives?.ReadBlock
      const raw = Array.isArray(node.lines)
        ? node.lines
        : (typeof node.content === 'string' ? node.content.split(/\r?\n/) : (typeof node.code === 'string' ? node.code.split(/\r?\n/) : []))
      if (raw.length === 0) return null
      const start = Number.isInteger(node.startLine) && node.startLine > 0 ? node.startLine : 1
      const lines = raw.map((item, idx) => (item && typeof item === 'object' && typeof item.text === 'string'
        ? { number: Number.isInteger(item.number) ? item.number : start + idx, text: item.text }
        : { number: start + idx, text: String(item ?? '') }))
      const totalLines = Number.isInteger(node.totalLines) && node.totalLines >= lines.length ? node.totalLines : lines.length
      if (!ReadBlock) {
        return h('pre', { className: 'dsh-ui-pre' }, lines.map(l => `${l.number}  ${l.text}`).join('\n'))
      }
      return h(ReadBlock, {
        label: typeof node.label === 'string' ? node.label : (typeof node.path === 'string' ? node.path : undefined),
        lines,
        totalLines,
        lang: typeof node.lang === 'string' ? node.lang : (typeof node.path === 'string' && primitives?.languageForPath ? primitives.languageForPath(node.path) : undefined),
        maxLines: Number.isInteger(node.maxLines) ? node.maxLines : undefined,
        labels: ctx.readLabels,
      })
    }

    function ButtonNode({ node, ctx }) {
      const Button = primitives?.Button
      const label = String(node.label ?? node.text ?? '').trim()
      if (!label) return null
      const variant = BTN_VARIANTS.has(node.variant) ? node.variant : 'outline'
      const size = node.size === 'md' ? 'md' : 'sm'
      const action = node.action && typeof node.action === 'object' ? node.action : null
      const onClick = () => ctx.runAction(action)
      if (!Button) {
        return h('button', { type: 'button', className: 'dsh-ui-btn-fallback', disabled: !action, onClick }, label)
      }
      return h(Button, { variant, size, disabled: !action, onClick }, label)
    }

    function HoverNode({ node, renderChild }) {
      const HoverCard = primitives?.HoverCard
      const anchor = node.anchor ?? node.trigger
      const content = node.content ?? node.body
      if (anchor == null || content == null) return null
      const anchorEl = typeof anchor === 'string'
        ? h('span', { className: 'dsh-ui-hover-anchor' }, anchor)
        : renderChild(anchor)
      if (!HoverCard) return anchorEl
      return h(HoverCard, {
        anchor: anchorEl,
        surface: 'theme',
        content: h('div', { className: 'dsh-ui-hover-body' }, renderChild(content)),
        openDelayMs: Number.isFinite(node.delayMs) ? node.delayMs : 250,
      })
    }

    function DshUiBlock({ code, children, cwd, openFile, t }) {
      const spec = React.useMemo(() => parseUiSpec(code), [code])
      const [showCode, setShowCode] = React.useState(false)
      const [copiedCode, setCopiedCode] = React.useState(false)
      const [toast, setToast] = React.useState(null)
      const [jsonModal, setJsonModal] = React.useState(null)
      const [lightbox, setLightbox] = React.useState(null)
      const toastIdRef = React.useRef(0)

      React.useEffect(() => {
        if (!copiedCode) return undefined
        const timer = setTimeout(() => setCopiedCode(false), 1200)
        return () => clearTimeout(timer)
      }, [copiedCode])

      const flash = React.useCallback((text, tone = 'success') => {
        setToast({ id: ++toastIdRef.current, text: String(text ?? ''), tone })
      }, [])

      const jsonLabels = React.useMemo(() => ({
        copyValue: t('copyValue'),
        copyJson: t('copyJson'),
        copyPath: t('copyPath'),
        copyPrettyJson: t('copyPrettyJson'),
        copyCompactJson: t('copyCompactJson'),
        copied: t('copiedCode'),
        copyFailed: t('copyFailedSimple'),
        collapseNode: t('collapseNode'),
        expandNode: t('expandNode'),
        copyButtonTitle: action => action,
      }), [t])

      const readLabels = React.useMemo(() => ({
        codeLabel: t('code'),
        wrapLabel: t('uiWrap'),
        unwrapLabel: t('uiUnwrap'),
        window: (shown, total) => `${shown}/${total}`,
        copy: t('copyCode'),
        copied: t('copiedCode'),
        collapseAria: t('collapseCode'),
        expandAria: n => t('expandCode', { n }),
        collapse: t('collapseCode'),
        expand: n => t('expandCode', { n }),
      }), [t])

      const lightboxLabels = React.useMemo(() => ({
        dialog: t('enlarge'),
        close: t('close'),
        zoom: t('zoom'),
        zoomIn: t('zoomIn'),
        zoomOut: t('zoomOut'),
        fit: t('fit'),
      }), [t])

      const handleOpenFile = React.useCallback((pathStr, opts) => {
        if (!pathStr) return
        if (typeof openFile === 'function' && openFile(pathStr, opts)) return
        safeCopy(pathStr).then(ok => {
          if (ok) flash(t('copiedCode'), 'success')
        })
      }, [openFile, flash, t])

      const runAction = React.useCallback(action => {
        if (!action || typeof action !== 'object') return
        if (action.type === 'copy' && typeof action.text === 'string') {
          safeCopy(action.text).then(ok => {
            flash(ok ? t('copiedCode') : t('copyFailedSimple'), ok ? 'success' : 'warning')
          })
        } else if (action.type === 'openFile' && typeof action.path === 'string') {
          handleOpenFile(action.path, {
            line: Number.isInteger(action.line) ? action.line : undefined,
            column: Number.isInteger(action.column) ? action.column : undefined,
            destination: action.destination === 'sidebar' || action.destination === 'float' ? action.destination : undefined,
          })
        } else if (action.type === 'inspectJson' && action.data != null && typeof action.data === 'object') {
          setJsonModal({ title: String(action.title ?? t('jsonInspect')), data: action.data })
        } else if (action.type === 'previewImage' && typeof action.src === 'string') {
          const src = action.src.trim()
          if (/^(?:data:image\/|https?:\/\/)/i.test(src)) setLightbox({ src, alt: String(action.alt ?? '') })
        } else if (action.type === 'toast' && typeof action.text === 'string') {
          flash(action.text.slice(0, 200), action.tone === 'warning' ? 'warning' : 'success')
        }
      }, [flash, handleOpenFile, t])

      const renderCtx = React.useMemo(() => ({
        cwd,
        openFile: handleOpenFile,
        runAction,
        jsonLabels,
        readLabels,
        t,
      }), [cwd, handleOpenFile, runAction, jsonLabels, readLabels, t])

      if (!spec) return children

      let count = 0
      const renderNode = (node, depth, key) => {
        if (node == null || depth > MAX_DEPTH || count >= MAX_NODES) return null
        if (typeof node === 'string' || typeof node === 'number') {
          return h('span', { key, className: 'dsh-ui-text' }, String(node))
        }
        if (Array.isArray(node)) {
          return node.map((item, idx) => renderNode(item, depth, `${key}-${idx}`))
        }
        if (typeof node !== 'object') return null
        count += 1
        const type = String(node.type ?? '').trim().toLowerCase()
        const renderChild = child => renderNode(child, depth + 1, `${key}-c`)

        if (type === 'disclosure') {
          return h(DisclosureNode, { key, node, renderChild, ctx: renderCtx })
        }
        if (type === 'disclosures' && Array.isArray(node.items)) {
          return h('div', { key, className: 'dsh-ui-stack', style: { gap: 4 } },
            node.items.map((item, idx) => renderNode({ ...item, type: 'disclosure' }, depth + 1, `${key}-d-${idx}`)))
        }
        if (type === 'tabs' || type === 'segmented') {
          return h(TabsNode, { key, node, renderChild })
        }
        if (type === 'json' && node.data != null && typeof node.data === 'object') {
          const JsonTree = primitives?.JsonTree
          if (!JsonTree) return h('pre', { key, className: 'dsh-ui-pre' }, JSON.stringify(node.data, null, 2))
          const label = String(node.label ?? 'JSON')
          return h('div', { key, className: 'dsh-ui-json', 'data-text-interaction-exclude': '' },
            h(JsonTree, {
              data: node.data,
              label,
              expandTopLevel: node.expandTopLevel !== false,
              copyable: node.copyable !== false,
              collapsedStringLines: Number.isInteger(node.collapsedStringLines) ? node.collapsedStringLines : 3,
              labels: jsonLabels,
            }))
        }
        if (type === 'file') {
          return h(FileRow, { key, item: node, ctx: renderCtx })
        }
        if (type === 'files' && Array.isArray(node.items)) {
          return h('div', { key, className: 'dsh-ui-files' },
            node.items.map((item, idx) => h(FileRow, { key: `${key}-f-${idx}`, item, ctx: renderCtx })))
        }
        if (type === 'tags' && Array.isArray(node.items)) {
          return h('div', { key, className: 'dsh-ui-wrap', 'data-text-interaction-exclude': '' },
            node.items.map((item, idx) => renderTagBadge(item, `${key}-t-${idx}`)))
        }
        if (type === 'tag') {
          return renderTagBadge(node, key)
        }
        if (type === 'pills') {
          return h(PillsNode, { key, node })
        }
        if (type === 'status') {
          const StateDot = primitives?.StateDot
          const state = normalizeState(node.state ?? node.status)
          const appearance = node.appearance === 'step' ? 'step' : 'dot'
          const label = String(node.label ?? node.title ?? '').trim()
          const detail = typeof node.detail === 'string' ? node.detail.trim() : ''
          return h('div', { key, className: 'dsh-ui-status' },
            StateDot
              ? h(StateDot, { state, appearance, size: state === 'ongoing' ? 14 : (appearance === 'step' ? 14 : 9) })
              : h('span', { className: 'dsh-ui-dot', 'data-state': state, 'aria-hidden': 'true' }),
            label ? h('span', { className: 'dsh-ui-status-lbl' }, label) : null,
            node.tag ? renderTagBadge(node.tag, `${key}-st`) : null,
            detail ? h('span', { className: 'dsh-ui-muted' }, detail) : null)
        }
        if (type === 'shortcuts' && Array.isArray(node.keys)) {
          const ShortcutKeys = primitives?.ShortcutKeys
          const keys = node.keys.map(k => String(k ?? '')).filter(Boolean)
          if (keys.length === 0) return null
          return ShortcutKeys
            ? h(ShortcutKeys, { key, keys, variant: node.variant === 'tooltip' ? 'tooltip' : 'plain' })
            : h('span', { key, className: 'dsh-ui-keys' }, keys.map((k, idx) => h('kbd', { key: idx }, k)))
        }
        if (type === 'read') {
          return h(ReadNode, { key, node, ctx: renderCtx })
        }
        if (type === 'button') {
          return h(ButtonNode, { key, node, ctx: renderCtx })
        }
        if (type === 'hover') {
          return h(HoverNode, { key, node, renderChild })
        }
        if (type === 'metrics' && Array.isArray(node.items)) {
          const items = node.items.filter(it => it && typeof it === 'object')
          if (items.length === 0) return null
          return h('div', { key, className: 'dsh-ui-metrics' },
            items.map((it, idx) => {
              const tone = METRIC_TONES.has(it.tone) ? it.tone : 'neutral'
              return h('div', { key: `${key}-m-${idx}`, className: 'dsh-ui-metric' },
                h('span', { className: 'dsh-ui-metric-lbl' }, String(it.label ?? '')),
                h('span', { className: 'dsh-ui-metric-val', 'data-tone': tone }, String(it.value ?? '')),
                it.detail ? h('span', { className: 'dsh-ui-metric-det' }, String(it.detail)) : null)
            }))
        }
        if (type === 'kv' && Array.isArray(node.items)) {
          const items = node.items.filter(it => it && typeof it === 'object')
          if (items.length === 0) return null
          return h('dl', { key, className: 'dsh-ui-kv' },
            items.map((it, idx) => h('div', { key: `${key}-kv-${idx}`, className: 'dsh-ui-kv-row' },
              h('dt', { className: 'dsh-ui-kv-k' }, String(it.key ?? it.label ?? '')),
              h('dd', { className: `dsh-ui-kv-v${it.mono ? ' is-mono' : ''}` }, String(it.value ?? '')))))
        }
        if (type === 'callout') {
          const tone = CALLOUT_TONES.has(node.tone) ? node.tone : 'info'
          const title = typeof node.title === 'string' ? node.title.trim() : ''
          const body = node.children ?? node.text ?? node.content
          return h('div', { key, className: 'dsh-ui-callout', 'data-tone': tone },
            title ? h('div', { className: 'dsh-ui-callout-title' }, title) : null,
            body != null ? h('div', { className: 'dsh-ui-callout-body' }, renderChild(body)) : null)
        }
        if (type === 'row' || type === 'stack') {
          const list = Array.isArray(node.children) ? node.children : (Array.isArray(node.items) ? node.items : [])
          const gap = Number.isFinite(node.gap) ? Math.min(24, Math.max(2, node.gap)) : (type === 'row' ? 8 : 8)
          return h('div', {
            key,
            className: type === 'row' ? 'dsh-ui-row' : 'dsh-ui-stack',
            style: { gap, ...(type === 'row' && node.wrap === false ? { flexWrap: 'nowrap' } : {}) },
          }, list.map((item, idx) => renderNode(item, depth + 1, `${key}-${idx}`)))
        }
        if (type === 'text' || type === 'markdown') {
          const text = String(node.text ?? node.content ?? '')
          if (!text) return null
          const tone = node.tone === 'secondary' || node.tone === 'tertiary' ? node.tone : 'primary'
          return h('p', { key, className: 'dsh-ui-p', 'data-tone': tone }, text)
        }
        return null
      }

      const rendered = spec.nodes.map((node, idx) => renderNode(node, 0, `n-${idx}`)).filter(Boolean)
      if (rendered.length === 0) return children

      const Tooltip = primitives?.Tooltip
      const Button = primitives?.Button
      const Modal = primitives?.Modal
      const JsonTree = primitives?.JsonTree
      const Toast = primitives?.Toast
      const ImageLightbox = primitives?.ImageLightbox
      const CopyIcon = copiedCode ? primitives?.IconCheckOutlineRegular : primitives?.IconCopyOutlineRegular
      const toggleLabel = t('code')
      const toggleBtn = Button
        ? h(Button, {
          size: 'sm',
          variant: 'ghost',
          className: 'dsh-ui-src-btn',
          icon: h(IconChevronCode, { size: 13 }),
          'aria-label': toggleLabel,
          title: Tooltip ? undefined : toggleLabel,
          onClick: () => setShowCode(true),
        })
        : h('button', {
          type: 'button',
          className: 'dsh-ui-src-btn',
          'aria-label': toggleLabel,
          title: toggleLabel,
          onClick: () => setShowCode(true),
        }, h(IconChevronCode, { size: 13 }))

      const handleCopySource = () => {
        safeCopy(code).then(ok => {
          if (ok) setCopiedCode(true)
        })
      }

      if (showCode) {
        return h('section', { className: 'dsh-diagram', 'aria-label': 'dsh-ui' },
          h('header', { className: 'dsh-diagram-header', 'data-text-interaction-exclude': '' },
            h('div', { className: 'dsh-diagram-title-row' },
              h('span', { className: 'dsh-diagram-title' }, 'dsh-ui')),
            h('div', { className: 'dsh-diagram-actions' },
              h('div', { className: 'dsh-diagram-segment', role: 'group', 'aria-label': t('uiPreview') },
                h('button', { type: 'button', className: 'dsh-diagram-seg-btn', 'aria-pressed': false, onClick: () => setShowCode(false) }, t('uiPreview')),
                h('button', { type: 'button', className: 'dsh-diagram-seg-btn', 'aria-pressed': true, onClick: () => setShowCode(true) }, t('code'))),
              h('span', { className: 'dsh-diagram-sep', 'aria-hidden': 'true' }),
              Button
                ? h(Button, {
                  size: 'sm',
                  variant: 'ghost',
                  className: 'dsh-diagram-icon-btn',
                  icon: CopyIcon ? h(CopyIcon, { size: 14 }) : h('span', { 'aria-hidden': 'true' }, copiedCode ? '✓' : '⧉'),
                  'aria-label': copiedCode ? t('copiedCode') : t('copyCode'),
                  title: copiedCode ? t('copiedCode') : t('copyCode'),
                  onClick: handleCopySource,
                })
                : h('button', {
                  type: 'button',
                  className: 'dsh-diagram-icon-btn',
                  'aria-label': copiedCode ? t('copiedCode') : t('copyCode'),
                  title: copiedCode ? t('copiedCode') : t('copyCode'),
                  onClick: handleCopySource,
                }, copiedCode ? '✓' : '⧉'))),
          h('div', { className: 'dsh-diagram-code' }, children))
      }

      return h('div', { className: 'dsh-ui-root' },
        h(UiErrorBoundary, { fallback: children }, h('div', { className: 'dsh-ui-flow' }, rendered)),
        h('div', { className: 'dsh-ui-float', 'data-text-interaction-exclude': '' },
          Tooltip ? h(Tooltip, { label: toggleLabel, side: 'top', portal: true }, toggleBtn) : toggleBtn),
        jsonModal && Modal && JsonTree && h(Modal, {
          open: true,
          title: jsonModal.title,
          closeLabel: t('close'),
          className: 'dsh-diagram-json-modal',
          contentClassName: 'dsh-diagram-json-modal-body',
          onClose: () => setJsonModal(null),
          footer: Button
            ? h(Button, { variant: 'primary', size: 'sm', onClick: () => setJsonModal(null) }, t('close'))
            : h('button', { type: 'button', onClick: () => setJsonModal(null) }, t('close')),
        }, h(JsonTree, {
          data: jsonModal.data,
          label: jsonModal.title,
          expandTopLevel: true,
          copyable: true,
          collapsedStringLines: 4,
          labels: jsonLabels,
        })),
        lightbox && ImageLightbox && h(ImageLightbox, {
          src: lightbox.src,
          alt: lightbox.alt,
          labels: lightboxLabels,
          onClose: () => setLightbox(null),
        }),
        toast && Toast && h(Toast, {
          key: `du-toast-${toast.id}`,
          text: toast.text,
          tone: toast.tone === 'warning' ? undefined : 'success',
          onDone: () => setToast(null),
        }))
    }

    return { DshUiBlock, parseUiSpec }
  },
  meta: () => ({
    stylesheets: {
      'client.ui.css': {
        text: () => `
.dsh-ui-root {
  position: relative;
  min-width: 0;
  margin: 8px 0;
}
.dsh-ui-flow {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.dsh-ui-float {
  position: absolute;
  top: 0;
  right: 0;
  z-index: 7;
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-base);
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, .5px) var(--dsw-alias-border-l2);
  opacity: 0;
  pointer-events: none;
  transition: opacity 120ms ease;
}
.dsh-ui-root:focus-within > .dsh-ui-float {
  opacity: 1;
  pointer-events: auto;
}
.dsh-ui-src-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-xs, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.dsh-ui-src-btn:focus-visible,
.dsh-ui-file-btn:focus-visible,
.dsh-ui-path-btn:focus-visible,
.dsh-ui-tab-btn:focus-visible,
.dsh-ui-btn-fallback:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}
.dsh-ui-stack {
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.dsh-ui-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  min-width: 0;
}
.dsh-ui-wrap {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}
.dsh-ui-sep {
  flex: none;
  width: 2px;
  height: 2px;
  margin: 0 8px;
  border-radius: 50%; corner-shape: round;
  background: var(--dsw-alias-label-caption);
}
.dsh-ui-disc-sum {
  font-size: var(--dsh-content-font-size-secondary, 13px);
  color: var(--dsw-alias-label-secondary);
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-ui-disc-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 4px 0 4px 22px;
  min-width: 0;
}
.dsh-ui-acc {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex-wrap: wrap;
}
.dsh-ui-tabs {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.dsh-ui-tabs-bar {
  display: flex;
  align-items: center;
  max-width: 100%;
  overflow-x: auto;
}
.dsh-ui-tabs-panel {
  display: flex;
  flex-direction: column;
  gap: 8px;
  min-width: 0;
}
.dsh-ui-tabs-fallback {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-interactive-bg-hover);
}
.dsh-ui-tab-btn {
  height: 26px;
  padding: 0 10px;
  border: 0;
  border-radius: var(--dsw-radius-xs, 6px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12.5px;
  cursor: pointer;
}
.dsh-ui-tab-btn[aria-selected="true"] {
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}
.dsh-ui-json {
  min-width: 0;
  overflow-x: auto;
}
.dsh-ui-files {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.dsh-ui-file-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  min-width: 0;
}
.dsh-ui-file-btn,
.dsh-ui-path-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  max-width: 100%;
  height: 24px;
  padding: 0 7px;
  border: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.dsh-ui-file-ic {
  flex: none;
}
.dsh-ui-file-path,
.dsh-ui-file-lbl {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-ui-file-lbl + .dsh-ui-file-path {
  color: var(--dsw-alias-label-secondary);
}
@media (pointer:coarse) {
  .dsh-ui-file-btn {
    height: auto;
    min-height: 36px;
    flex-wrap: wrap;
    text-align: start;
  }
  .dsh-ui-file-btn .dsh-ui-file-path {
    white-space: normal;
    overflow-wrap: anywhere;
  }
}
.dsh-ui-line {
  flex: none;
  font-family: var(--ds-font-family-code, ui-monospace, monospace);
  font-size: 11px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-ui-file-sum,
.dsh-ui-muted {
  font-size: 12.5px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-ui-status {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 7px;
  min-width: 0;
  font-size: 13px;
  line-height: 20px;
  color: var(--dsw-alias-label-primary);
}
.dsh-ui-status-lbl {
  font-weight: 500;
}
.dsh-ui-dot {
  flex: none;
  width: 8px;
  height: 8px;
  border-radius: 50%; corner-shape: round;
  background: var(--dsw-alias-label-tertiary);
}
.dsh-ui-dot[data-state="done"] { background: var(--dsw-alias-state-success-primary); }
.dsh-ui-dot[data-state="warning"] { background: var(--dsw-alias-state-warn-primary); }
.dsh-ui-dot[data-state="error"] { background: var(--dsw-alias-state-error-primary); }
.dsh-ui-dot[data-state="ongoing"] { background: var(--dsw-alias-state-business-primary); }
.dsh-ui-tag {
  display: inline-flex;
  align-items: center;
  height: 20px;
  padding: 0 7px;
  border-radius: 999px; corner-shape: round;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  font-weight: 500;
}
.dsh-ui-metrics {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(120px, 100%), 1fr));
  gap: 8px;
  min-width: 0;
}
.dsh-ui-metric {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px 10px;
  border: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-bg-layer-1);
  min-width: 0;
}
.dsh-ui-metric-lbl {
  font-size: 11.5px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-ui-metric-val {
  font-size: 16px;
  font-weight: 600;
  line-height: 22px;
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-primary);
}
.dsh-ui-metric-val[data-tone="accent"] { color: var(--dsw-alias-state-business-primary); }
.dsh-ui-metric-val[data-tone="success"] { color: var(--dsw-alias-state-success-primary); }
.dsh-ui-metric-val[data-tone="warning"] { color: var(--dsw-alias-state-warn-primary); }
.dsh-ui-metric-val[data-tone="danger"] { color: var(--dsw-alias-state-error-primary); }
.dsh-ui-metric-det {
  font-size: 11.5px;
  color: var(--dsw-alias-label-secondary);
}
.dsh-ui-kv {
  display: grid;
  grid-template-columns: max-content minmax(0, 1fr);
  column-gap: 14px;
  row-gap: 4px;
  margin: 0;
  font-size: 13px;
  line-height: 20px;
}
.dsh-ui-kv-row {
  display: contents;
}
.dsh-ui-kv-k {
  color: var(--dsw-alias-label-tertiary);
}
.dsh-ui-kv-v {
  margin: 0;
  color: var(--dsw-alias-label-primary);
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-ui-kv-v.is-mono {
  font-family: var(--ds-font-family-code, ui-monospace, monospace);
  font-size: 12px;
}
.dsh-ui-callout {
  display: flex;
  flex-direction: column;
  gap: 3px;
  padding: 8px 12px;
  border: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l1);
  border-left: 2px solid var(--dsw-alias-state-business-primary);
  border-radius: 0 var(--dsw-radius-sm, 8px) var(--dsw-radius-sm, 8px) 0;
  background: var(--dsw-alias-bg-layer-1);
  font-size: 13px;
  line-height: 20px;
}
.dsh-ui-callout[data-tone="success"] { border-left-color: var(--dsw-alias-state-success-primary); }
.dsh-ui-callout[data-tone="warning"] { border-left-color: var(--dsw-alias-state-warn-primary); }
.dsh-ui-callout[data-tone="danger"] { border-left-color: var(--dsw-alias-state-error-primary); }
.dsh-ui-callout-title {
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.dsh-ui-callout-body {
  color: var(--dsw-alias-label-secondary);
}
.dsh-ui-p {
  margin: 0;
  font-size: 13.5px;
  line-height: 21px;
  color: var(--dsw-alias-label-primary);
}
.dsh-ui-p[data-tone="secondary"] { color: var(--dsw-alias-label-secondary); }
.dsh-ui-p[data-tone="tertiary"] { color: var(--dsw-alias-label-tertiary); }
.dsh-ui-text {
  font-size: 13.5px;
  line-height: 21px;
  color: var(--dsw-alias-label-primary);
}
.dsh-ui-hover-anchor {
  display: inline-flex;
  align-items: center;
  border-bottom: 1px dashed var(--dsw-alias-border-l3);
  cursor: help;
}
.dsh-ui-hover-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
  max-width: 320px;
  color: var(--dsw-alias-label-primary);
}
.dsh-ui-pre {
  margin: 0;
  padding: 8px 10px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-markdown-code-block);
  font-family: var(--ds-font-family-code, ui-monospace, monospace);
  font-size: 12px;
  overflow-x: auto;
}
.dsh-ui-btn-fallback {
  height: 28px;
  padding: 0 10px;
  border: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-sm, 8px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12.5px;
  cursor: pointer;
}
@media (hover:hover) {
  .dsh-ui-root:hover > .dsh-ui-float {
    opacity: 1;
    pointer-events: auto;
  }
  .dsh-ui-file-btn:hover,
  .dsh-ui-path-btn:hover,
  .dsh-ui-src-btn:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
@media (hover:none) {
  .dsh-ui-float {
    opacity: .72;
    pointer-events: auto;
  }
}
@media (pointer:coarse) {
  .dsh-ui-file-btn,
  .dsh-ui-path-btn,
  .dsh-ui-src-btn {
    min-height: 34px;
    min-width: 34px;
  }
}
@media (prefers-reduced-motion:reduce) {
  .dsh-ui-float {
    transition: none;
  }
}
`,
      },
    },
  }),
})
