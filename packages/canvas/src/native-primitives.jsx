import React from 'react'
import { createPortal } from 'react-dom'
import { useCanvasAction, useCanvasHostBridge, useHostTheme } from './context.js'
import { Markdown } from './artifacts.jsx'
import { Button, Checkbox, IconButton, TextInput, Toggle, mergeStyle } from './components.jsx'
import { Icon } from './icons.jsx'

function isImeComposing(event) {
  return Boolean(event?.isComposing || event?.nativeEvent?.isComposing || event?.keyCode === 229)
}

function resolveTonePalette(tone, theme) {
  if (tone === 'success' || tone === 'positive') return theme.categories.green
  if (tone === 'warning' || tone === 'warn') return theme.categories.amber
  if (tone === 'error' || tone === 'danger' || tone === 'negative') return theme.categories.red
  if (tone === 'info' || tone === 'accent') return theme.categories.blue
  return { fg: theme.text.secondary, bg: theme.fill.secondary, border: theme.stroke.secondary }
}

const FILE_EXT_META = {
  ts: { icon: 'FileCode', lang: 'typescript', color: 'blue' },
  tsx: { icon: 'FileCode', lang: 'tsx', color: 'blue' },
  js: { icon: 'FileCode', lang: 'javascript', color: 'amber' },
  jsx: { icon: 'FileCode', lang: 'jsx', color: 'amber' },
  mjs: { icon: 'FileCode', lang: 'javascript', color: 'amber' },
  cjs: { icon: 'FileCode', lang: 'javascript', color: 'amber' },
  json: { icon: 'Code2', lang: 'json', color: 'teal' },
  yaml: { icon: 'Code2', lang: 'yaml', color: 'violet' },
  yml: { icon: 'Code2', lang: 'yaml', color: 'violet' },
  toml: { icon: 'Code2', lang: 'toml', color: 'violet' },
  md: { icon: 'BookOpen', lang: 'markdown', color: 'indigo' },
  mdx: { icon: 'BookOpen', lang: 'markdown', color: 'indigo' },
  css: { icon: 'Code2', lang: 'css', color: 'pink' },
  scss: { icon: 'Code2', lang: 'scss', color: 'pink' },
  html: { icon: 'Globe', lang: 'html', color: 'orange' },
  svg: { icon: 'Layers', lang: 'xml', color: 'orange' },
  py: { icon: 'FileCode', lang: 'python', color: 'green' },
  rs: { icon: 'FileCode', lang: 'rust', color: 'orange' },
  go: { icon: 'FileCode', lang: 'go', color: 'teal' },
  sh: { icon: 'Terminal', lang: 'bash', color: 'green' },
  bash: { icon: 'Terminal', lang: 'bash', color: 'green' },
  zsh: { icon: 'Terminal', lang: 'bash', color: 'green' },
  sql: { icon: 'Database', lang: 'sql', color: 'blue' },
  diff: { icon: 'GitCommit', lang: 'diff', color: 'amber' },
  patch: { icon: 'GitCommit', lang: 'diff', color: 'amber' },
  png: { icon: 'Eye', lang: 'image', color: 'pink' },
  jpg: { icon: 'Eye', lang: 'image', color: 'pink' },
  jpeg: { icon: 'Eye', lang: 'image', color: 'pink' },
  webp: { icon: 'Eye', lang: 'image', color: 'pink' },
  gif: { icon: 'Eye', lang: 'image', color: 'pink' },
  pdf: { icon: 'FileText', lang: 'pdf', color: 'red' },
}

function extOfPath(filePath) {
  const clean = String(filePath ?? '').split(/[?#]/)[0]
  const base = clean.split('/').pop() ?? ''
  const dot = base.lastIndexOf('.')
  return dot > 0 ? base.slice(dot + 1).toLowerCase() : ''
}

export function fileSizeText(bytes) {
  const value = Number(bytes)
  if (!Number.isFinite(value) || value < 0) return '0 B'
  if (value < 1024) return `${Math.round(value)} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let num = value / 1024
  let idx = 0
  while (num >= 1024 && idx < units.length - 1) {
    num /= 1024
    idx++
  }
  return `${num >= 100 ? Math.round(num) : num.toFixed(num >= 10 ? 1 : 2)} ${units[idx]}`
}

export function languageForPath(filePath) {
  const ext = extOfPath(filePath)
  return FILE_EXT_META[ext]?.lang ?? (ext || 'text')
}

export function FileTypeIcon({ path = '', size = 14, style }) {
  const theme = useHostTheme()
  const isDir = String(path ?? '').endsWith('/')
  const meta = isDir ? { icon: 'Folder', color: 'amber' } : (FILE_EXT_META[extOfPath(path)] ?? { icon: 'FileText', color: null })
  const color = meta.color ? (theme.categories[meta.color]?.fg ?? theme.text.secondary) : theme.text.secondary
  return <Icon name={meta.icon} size={size} color={color} style={mergeStyle({ flexShrink: 0 }, style)} />
}

export function PathLabel({ path = '', maxWidth, openOnClick = false, line, column, destination, onClick, style }) {
  const theme = useHostTheme()
  const bridge = useCanvasHostBridge()
  const normalized = String(path ?? '').replaceAll('\\', '/')
  const lastSlash = normalized.lastIndexOf('/')
  const dir = lastSlash >= 0 ? normalized.slice(0, lastSlash + 1) : ''
  const file = lastSlash >= 0 ? normalized.slice(lastSlash + 1) : normalized
  const clickable = Boolean(onClick || openOnClick)

  const content = (
    <span
      title={normalized}
      style={mergeStyle(
        {
          display: 'inline-flex',
          alignItems: 'baseline',
          minWidth: 0,
          maxWidth: maxWidth ?? '100%',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          fontFamily: theme.typography.mono,
          fontSize: 12,
        },
        style,
      )}
    >
      {dir ? (
        <span style={{ display: 'inline-flex', justifyContent: 'flex-end', color: theme.text.tertiary, overflow: 'hidden', minWidth: 0, flex: '0 1 auto', maskImage: 'linear-gradient(to right, transparent, black 12px)', WebkitMaskImage: 'linear-gradient(to right, transparent, black 12px)' }}>
          <span style={{ marginRight: 'auto' }}>{dir}</span>
        </span>
      ) : null}
      <span style={{ color: clickable ? theme.text.link : theme.text.primary, fontWeight: 500, minWidth: 0, flexShrink: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {file || normalized}
      </span>
      {Number.isInteger(line) ? (
        <span style={{ color: theme.text.tertiary, flexShrink: 0 }}>
          :{line}{Number.isInteger(column) ? `:${column}` : ''}
        </span>
      ) : null}
    </span>
  )

  if (!clickable) return content
  return (
    <button
      type="button"
      onClick={() => {
        if (onClick) onClick(normalized)
        else if (openOnClick && normalized) bridge.previewDocument(normalized, { line, column, destination })
      }}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        minWidth: 0,
        maxWidth: maxWidth ?? '100%',
        padding: 0,
        border: 0,
        background: 'transparent',
        cursor: 'pointer',
        textAlign: 'left',
      }}
    >
      {content}
    </button>
  )
}

export function DocumentLink({ path = '', label, line, column, destination, showIcon = true, style }) {
  const theme = useHostTheme()
  const bridge = useCanvasHostBridge()
  const clean = String(path ?? '').trim()
  return (
    <button
      type="button"
      disabled={!clean}
      onClick={() => clean && bridge.previewDocument(clean, { line, column, destination })}
      title={clean}
      style={mergeStyle(
        {
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          maxWidth: '100%',
          minWidth: 0,
          padding: '3px 8px',
          borderRadius: theme.radius.sm,
          border: `1px solid ${theme.stroke.secondary}`,
          background: theme.fill.tertiary,
          color: theme.text.primary,
          cursor: clean ? 'pointer' : 'default',
          font: 'inherit',
          fontSize: 12,
        },
        style,
      )}
    >
      {showIcon ? <FileTypeIcon path={clean} size={13} /> : null}
      {label ? (
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: theme.text.link, fontWeight: 500 }}>{label}</span>
      ) : (
        <PathLabel path={clean} line={line} column={column} />
      )}
      <Icon name="ExternalLink" size={11} color={theme.text.tertiary} style={{ flexShrink: 0 }} />
    </button>
  )
}

export function ImagePreview({ src = '', alt = '', caption, maxHeight = 280, style }) {
  const theme = useHostTheme()
  const bridge = useCanvasHostBridge()
  const clean = String(src ?? '').trim()
  if (!clean) return null
  return (
    <figure style={mergeStyle({ margin: 0, display: 'inline-flex', flexDirection: 'column', gap: 6, maxWidth: '100%' }, style)}>
      <button
        type="button"
        onClick={() => bridge.previewImage(clean, alt)}
        title={alt || 'Inspect image'}
        style={{
          padding: 0,
          border: `1px solid ${theme.stroke.secondary}`,
          borderRadius: theme.radius.md,
          overflow: 'hidden',
          background: theme.bg.chrome,
          cursor: 'zoom-in',
          display: 'inline-flex',
        }}
      >
        <img
          src={clean}
          alt={alt}
          style={{ display: 'block', maxWidth: '100%', maxHeight, objectFit: 'contain' }}
        />
      </button>
      {caption ? <figcaption style={{ fontSize: 11.5, color: theme.text.tertiary }}>{caption}</figcaption> : null}
    </figure>
  )
}

export function Tag({ tone = 'neutral', size = 'sm', icon, onRemove, style, children }) {
  const theme = useHostTheme()
  const palette = resolveTonePalette(tone, theme)
  return (
    <span
      style={mergeStyle(
        {
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          padding: size === 'md' ? '2px 8px' : '1px 6px',
          borderRadius: theme.radius.xs,
          fontSize: size === 'md' ? 12 : 11,
          lineHeight: '17px',
          fontWeight: 500,
          color: palette.fg,
          background: palette.bg,
          border: `1px solid ${palette.border}`,
          whiteSpace: 'nowrap',
        },
        style,
      )}
    >
      {icon ? <Icon name={icon} size={11} color={palette.fg} /> : null}
      <span>{children}</span>
      {onRemove ? (
        <button
          type="button"
          onClick={e => {
            e.stopPropagation()
            onRemove()
          }}
          aria-label="Remove"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: 0,
            marginLeft: 1,
            border: 0,
            background: 'transparent',
            color: palette.fg,
            cursor: 'pointer',
          }}
        >
          <Icon name="X" size={11} />
        </button>
      ) : null}
    </span>
  )
}

export function StateDot({ state = 'idle', size = 8, label, style }) {
  const theme = useHostTheme()
  const color = state === 'done' || state === 'success'
    ? theme.status.success
    : state === 'warning' || state === 'warn'
      ? theme.status.warn
      : state === 'error' || state === 'danger'
        ? theme.status.error
        : state === 'ongoing' || state === 'running'
          ? theme.accent.primary
          : theme.text.quaternary
  const active = state === 'ongoing' || state === 'running'
  return (
    <span style={mergeStyle({ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }, style)}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 12 12"
        role={label ? undefined : 'img'}
        aria-label={label ? undefined : state}
        aria-hidden={label ? 'true' : undefined}
        style={{ display: 'block', flexShrink: 0 }}
      >
        {active ? (
          <circle cx="6" cy="6" r="5" fill={color} opacity="0.28">
            <animate attributeName="r" values="3.5;5.8;3.5" dur="1.6s" repeatCount="indefinite" />
            <animate attributeName="opacity" values="0.45;0.1;0.45" dur="1.6s" repeatCount="indefinite" />
          </circle>
        ) : null}
        <circle cx="6" cy="6" r={active ? 3.2 : 4} fill={color} />
      </svg>
      {label ? <span style={{ fontSize: 12, color: theme.text.secondary }}>{label}</span> : null}
    </span>
  )
}

export function SegmentedControl({ value, onChange, items = [], size = 'sm', label, style }) {
  const theme = useHostTheme()
  const height = size === 'md' ? 30 : 25
  return (
    <div
      role="radiogroup"
      aria-label={label}
      style={mergeStyle(
        {
          display: 'inline-flex',
          alignItems: 'center',
          gap: 2,
          padding: 2,
          borderRadius: theme.radius.sm,
          background: theme.fill.secondary,
          border: `1px solid ${theme.stroke.tertiary}`,
          maxWidth: '100%',
          overflowX: 'auto',
        },
        style,
      )}
    >
      {items.map(item => {
        const active = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={item.disabled}
            onClick={() => !item.disabled && onChange?.(item.value)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              flexShrink: 0,
              height,
              padding: size === 'md' ? '0 11px' : '0 9px',
              borderRadius: theme.radius.xs,
              border: 0,
              font: 'inherit',
              fontSize: size === 'md' ? 12.5 : 11.5,
              fontWeight: active ? 600 : 500,
              cursor: item.disabled ? 'not-allowed' : 'pointer',
              opacity: item.disabled ? 0.45 : 1,
              background: active ? theme.bg.editor : 'transparent',
              color: active ? theme.text.primary : theme.text.secondary,
              boxShadow: active ? `0 1px 2px ${theme.stroke.tertiary}` : 'none',
              whiteSpace: 'nowrap',
            }}
          >
            {item.icon ? <Icon name={item.icon} size={12} /> : null}
            <span>{item.label}</span>
          </button>
        )
      })}
    </div>
  )
}

export function Switch(props) {
  return <Toggle {...props} />
}

export function Input({ icon, type = 'text', value, onChange, placeholder, label, disabled = false, style }) {
  const theme = useHostTheme()
  if (!icon && type === 'text') {
    return <TextInput value={value} onChange={onChange} placeholder={placeholder} label={label} disabled={disabled} style={style} />
  }
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 0, flex: '1 1 auto' }}>
      {label ? <span style={{ fontSize: 11, color: theme.text.tertiary, fontWeight: 500 }}>{label}</span> : null}
      <span
        className="cv-f"
        style={mergeStyle(
          {
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            height: 30,
            padding: '0 9px',
            borderRadius: theme.radius.sm,
            border: `1px solid ${theme.stroke.secondary}`,
            background: theme.bg.editor,
          },
          style,
        )}
      >
        {icon ? <Icon name={icon} size={13} color={theme.text.tertiary} /> : null}
        <input
          type={type}
          className="cv-fi"
          value={value ?? ''}
          disabled={disabled}
          placeholder={placeholder}
          onChange={e => onChange?.(e.target.value)}
          style={{
            flex: 1,
            minWidth: 0,
            border: 0,
            background: 'transparent',
            color: theme.text.primary,
            fontSize: 12.5,
            fontFamily: theme.typography.sans,
          }}
        />
      </span>
    </label>
  )
}

export function ShortcutKeys({ keys = [], style }) {
  const theme = useHostTheme()
  const list = Array.isArray(keys) ? keys : [keys]
  return (
    <span style={mergeStyle({ display: 'inline-flex', alignItems: 'center', gap: 2 }, style)} aria-hidden="true">
      {list.map((k, idx) => (
        <kbd
          key={`${k}-${idx}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            minWidth: 18,
            height: 18,
            padding: '0 4px',
            borderRadius: theme.radius.xs,
            border: `1px solid ${theme.stroke.secondary}`,
            background: theme.fill.secondary,
            color: theme.text.secondary,
            fontFamily: theme.typography.mono,
            fontSize: 10.5,
            lineHeight: '16px',
          }}
        >
          {k}
        </kbd>
      ))}
    </span>
  )
}

function computeFloatingPos(rect, side, maxWidth) {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 640
  const vh = typeof window !== 'undefined' ? window.innerHeight : 480
  const pad = 8
  const gap = 6
  const width = Math.min(maxWidth, Math.max(120, vw - pad * 2))
  if (side === 'right') {
    const canRight = rect.right + gap + width <= vw - pad
    const left = canRight ? rect.right + gap : Math.max(pad, Math.min(rect.left, vw - width - pad))
    const top = canRight
      ? Math.max(pad, Math.min(rect.top, vh - 120))
      : Math.min(vh - 80, rect.bottom + gap)
    return { left, top, maxWidth: width }
  }
  const preferTop = side === 'top'
  const showTop = preferTop ? rect.top > 56 : rect.bottom + 80 > vh && rect.top > 56
  const centerX = rect.left + rect.width / 2
  const left = Math.max(pad, Math.min(centerX - width / 2, vw - width - pad))
  if (showTop) {
    return { left, bottom: vh - rect.top + gap, maxWidth: width }
  }
  return { left, top: rect.bottom + gap, maxWidth: width }
}

export function Tooltip({ label, side = 'top', delayMs = 240, disabled = false, style, children }) {
  const theme = useHostTheme()
  const [open, setOpen] = React.useState(false)
  const [pos, setPos] = React.useState(null)
  const anchorRef = React.useRef(null)
  const timerRef = React.useRef(null)
  React.useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current) }, [])
  if (!label || disabled) return children
  const measure = () => {
    const el = anchorRef.current
    if (!el) return
    setPos(computeFloatingPos(el.getBoundingClientRect(), side, 260))
  }
  const show = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      measure()
      setOpen(true)
    }, delayMs)
  }
  const hide = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    setOpen(false)
  }
  const tipNode = open && pos ? (
    <span
      role="tooltip"
      style={{
        position: 'fixed',
        zIndex: 1200,
        pointerEvents: 'none',
        padding: '4px 8px',
        borderRadius: theme.radius.sm,
        background: theme.bg.elevated,
        border: `1px solid ${theme.stroke.primary}`,
        color: theme.text.primary,
        fontSize: 11.5,
        lineHeight: '16px',
        overflowWrap: 'anywhere',
        boxShadow: `0 6px 20px ${theme.palette.mask}`,
        ...pos,
      }}
    >
      {label}
    </span>
  ) : null
  return (
    <span
      ref={anchorRef}
      onPointerEnter={show}
      onPointerLeave={hide}
      onFocus={show}
      onBlur={hide}
      style={mergeStyle({ position: 'relative', display: 'inline-flex', alignItems: 'center' }, style)}
    >
      {children}
      {tipNode && typeof document !== 'undefined' ? createPortal(tipNode, document.body) : tipNode}
    </span>
  )
}

export function HoverCard({ anchor, content, openDelayMs = 350, disabled = false, side = 'bottom', width = 260, style }) {
  const theme = useHostTheme()
  const [open, setOpen] = React.useState(false)
  const [pos, setPos] = React.useState(null)
  const anchorRef = React.useRef(null)
  const timerRef = React.useRef(null)
  React.useEffect(() => () => { if (timerRef.current) clearTimeout(timerRef.current) }, [])
  if (disabled || !content) return anchor
  const scheduleOpen = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      const el = anchorRef.current
      if (el) setPos(computeFloatingPos(el.getBoundingClientRect(), side, Math.min(width, 340)))
      setOpen(true)
    }, openDelayMs)
  }
  const scheduleClose = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setOpen(false), 140)
  }
  const cardNode = open && pos ? (
    <div
      onPointerEnter={() => { if (timerRef.current) clearTimeout(timerRef.current) }}
      onPointerLeave={scheduleClose}
      style={{
        position: 'fixed',
        zIndex: 1200,
        width: pos.maxWidth,
        maxHeight: '60dvh',
        overflowY: 'auto',
        padding: '10px 12px',
        borderRadius: theme.radius.md,
        background: theme.bg.elevated,
        border: `1px solid ${theme.stroke.primary}`,
        color: theme.text.primary,
        fontSize: 12,
        lineHeight: '18px',
        boxShadow: `0 12px 30px ${theme.palette.mask}`,
        ...pos,
      }}
    >
      {content}
    </div>
  ) : null
  return (
    <span
      ref={anchorRef}
      onPointerEnter={scheduleOpen}
      onPointerLeave={scheduleClose}
      style={mergeStyle({ position: 'relative', display: 'inline-block', maxWidth: '100%' }, style)}
    >
      {anchor}
      {cardNode && typeof document !== 'undefined' ? createPortal(cardNode, document.body) : cardNode}
    </span>
  )
}

export function DisclosureRow({
  title,
  subtitle,
  icon,
  status,
  headerAccessory,
  defaultOpen = false,
  open: controlledOpen,
  onOpenChange,
  style,
  children,
}) {
  const theme = useHostTheme()
  const [innerOpen, setInnerOpen] = React.useState(Boolean(defaultOpen))
  const isOpen = controlledOpen !== undefined ? Boolean(controlledOpen) : innerOpen
  const toggle = () => {
    const next = !isOpen
    if (controlledOpen === undefined) setInnerOpen(next)
    onOpenChange?.(next)
  }
  return (
    <div style={mergeStyle({ borderRadius: theme.radius.sm, border: `1px solid ${theme.stroke.secondary}`, background: theme.bg.chrome, overflow: 'hidden', flexShrink: 0 }, style)}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 10px', minHeight: 34 }}>
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={toggle}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 7,
            flex: '1 1 auto',
            minWidth: 0,
            padding: 0,
            border: 0,
            background: 'transparent',
            color: theme.text.primary,
            font: 'inherit',
            textAlign: 'left',
            cursor: 'pointer',
          }}
        >
          <Icon name={isOpen ? 'ChevronDown' : 'ChevronRight'} size={13} color={theme.text.tertiary} style={{ flexShrink: 0 }} />
          {status ? <StateDot state={status} size={8} /> : null}
          {icon ? <Icon name={icon} size={13} color={theme.text.secondary} style={{ flexShrink: 0 }} /> : null}
          <span style={{ fontSize: 12.5, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</span>
          {subtitle ? <span style={{ fontSize: 11.5, color: theme.text.tertiary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{subtitle}</span> : null}
        </button>
        {headerAccessory ? <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>{headerAccessory}</div> : null}
      </div>
      {isOpen ? (
        <div style={{ padding: '10px 12px', borderTop: `1px solid ${theme.stroke.tertiary}`, background: theme.bg.editor }}>
          {children}
        </div>
      ) : null}
    </div>
  )
}

export function InlineEditor({
  value = '',
  onSave,
  onCancel,
  placeholder = '',
  multiline = false,
  saveLabel = 'Save',
  cancelLabel = 'Cancel',
  disabled = false,
  style,
}) {
  const theme = useHostTheme()
  const [draft, setDraft] = React.useState(String(value ?? ''))
  React.useEffect(() => { setDraft(String(value ?? '')) }, [value])

  const commit = () => {
    if (disabled) return
    onSave?.(draft)
  }
  const onKeyDown = e => {
    if (isImeComposing(e)) return
    if (e.key === 'Escape') {
      e.preventDefault()
      onCancel?.()
    } else if (e.key === 'Enter' && (!multiline || e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      commit()
    }
  }
  const fieldStyle = {
    width: '100%',
    padding: '6px 9px',
    borderRadius: theme.radius.sm,
    border: `1px solid ${theme.accent.control}`,
    background: theme.bg.editor,
    color: theme.text.primary,
    fontSize: 12.5,
    fontFamily: theme.typography.sans,
    resize: multiline ? 'vertical' : 'none',
  }

  return (
    <div style={mergeStyle({ display: 'flex', flexDirection: 'column', gap: 6, width: '100%', minWidth: 0 }, style)}>
      {multiline ? (
        <textarea rows={3} value={draft} disabled={disabled} placeholder={placeholder} onChange={e => setDraft(e.target.value)} onKeyDown={onKeyDown} style={fieldStyle} />
      ) : (
        <input type="text" value={draft} disabled={disabled} placeholder={placeholder} onChange={e => setDraft(e.target.value)} onKeyDown={onKeyDown} style={fieldStyle} />
      )}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
        {onCancel ? <Button size="sm" variant="ghost" disabled={disabled} onClick={onCancel}>{cancelLabel}</Button> : null}
        <Button size="sm" variant="primary" disabled={disabled} onClick={commit}>{saveLabel}</Button>
      </div>
    </div>
  )
}

export function RiskConfirmation({
  open,
  title,
  description,
  acknowledgeLabel = 'I understand this action cannot be undone.',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  busy = false,
  onConfirm,
  onCancel,
}) {
  const theme = useHostTheme()
  const [acked, setAcked] = React.useState(false)
  React.useEffect(() => {
    if (!open) setAcked(false)
  }, [open])
  React.useEffect(() => {
    if (!open) return undefined
    const onKey = e => {
      if (e.defaultPrevented || e.isComposing || e.keyCode === 229 || isImeComposing(e)) return
      if (e.key === 'Escape' && !busy) {
        e.preventDefault()
        onCancel?.()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, busy, onCancel])

  if (!open) return null
  const dialogNode = (
    <div
      onClick={e => { if (e.target === e.currentTarget && !busy) onCancel?.() }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 1100,
        background: theme.palette.mask,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={typeof title === 'string' && title ? title : 'Confirm action'}
        style={{
          width: '100%',
          maxWidth: 440,
          maxHeight: '85dvh',
          display: 'flex',
          flexDirection: 'column',
          borderRadius: theme.radius.lg,
          border: `1px solid ${theme.categories.red.border}`,
          background: theme.bg.editor,
          color: theme.text.primary,
          boxShadow: `0 20px 50px ${theme.palette.mask}`,
          overflow: 'hidden',
        }}
      >
        <div style={{ padding: '14px 16px 10px', display: 'flex', alignItems: 'flex-start', gap: 10, overflowY: 'auto', flex: '1 1 auto', minHeight: 0 }}>
          <Icon name="AlertTriangle" size={18} color={theme.status.error} style={{ marginTop: 2, flexShrink: 0 }} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 600 }}>{title}</div>
            {description ? <div style={{ fontSize: 12.5, color: theme.text.secondary, marginTop: 5, lineHeight: 1.5, overflowWrap: 'anywhere' }}>{description}</div> : null}
          </div>
        </div>
        <div style={{ padding: '6px 16px 12px', flexShrink: 0 }}>
          <Checkbox checked={acked} disabled={busy} onChange={setAcked} label={acknowledgeLabel} />
        </div>
        <div style={{ padding: '10px 16px', borderTop: `1px solid ${theme.stroke.secondary}`, display: 'flex', justifyContent: 'flex-end', gap: 8, flexShrink: 0 }}>
          <Button size="sm" variant="secondary" disabled={busy} onClick={onCancel}>{cancelLabel}</Button>
          <Button
            size="sm"
            variant="primary"
            disabled={busy || !acked}
            onClick={onConfirm}
            style={{ background: theme.palette.error, borderColor: theme.palette.error, color: theme.text.onColor }}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  )
  return typeof document !== 'undefined' ? createPortal(dialogNode, document.body) : dialogNode
}

export function Toast({ open, message, tone = 'info', durationMs = 2800, action, onDone, style }) {
  const theme = useHostTheme()
  const onDoneRef = React.useRef(onDone)
  onDoneRef.current = onDone
  React.useEffect(() => {
    if (!open || !durationMs) return undefined
    const id = setTimeout(() => onDoneRef.current?.(), durationMs)
    return () => clearTimeout(id)
  }, [open, message, durationMs])
  if (!open || !message) return null
  const palette = resolveTonePalette(tone, theme)
  return (
    <div
      role="status"
      aria-live="polite"
      style={mergeStyle(
        {
          position: 'fixed',
          left: '50%',
          bottom: 18,
          transform: 'translateX(-50%)',
          zIndex: 1050,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          maxWidth: 'min(92vw, 480px)',
          padding: '8px 12px',
          borderRadius: theme.radius.md,
          border: `1px solid ${palette.border}`,
          background: theme.bg.elevated,
          color: theme.text.primary,
          fontSize: 12.5,
          boxShadow: `0 10px 28px ${theme.palette.mask}`,
        },
        style,
      )}
    >
      {tone === 'info' ? <Icon name="Info" size={14} color={palette.fg} style={{ flexShrink: 0 }} /> : <StateDot state={tone} size={8} />}
      <span style={{ overflowWrap: 'anywhere' }}>{message}</span>
      {action ? (
        <Button size="sm" variant="ghost" onClick={action.onClick} style={{ color: palette.fg, height: 22, padding: '0 6px' }}>
          {action.label}
        </Button>
      ) : null}
    </div>
  )
}

function JsonNode({ name, value, depth, defaultExpandDepth, theme }) {
  const isArray = Array.isArray(value)
  const isObject = value !== null && typeof value === 'object'
  const [open, setOpen] = React.useState(depth < defaultExpandDepth)

  if (!isObject) {
    const valColor = typeof value === 'string'
      ? theme.categories.green.fg
      : typeof value === 'number'
        ? theme.categories.blue.fg
        : typeof value === 'boolean'
          ? theme.categories.amber.fg
          : theme.text.tertiary
    const rendered = typeof value === 'string' ? JSON.stringify(value) : String(value)
    return (
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, paddingLeft: depth * 14, lineHeight: '19px' }}>
        {name !== undefined ? <span style={{ color: theme.categories.violet.fg }}>{name}:</span> : null}
        <span style={{ color: valColor, overflowWrap: 'anywhere' }}>{rendered}</span>
      </div>
    )
  }

  const entries = isArray ? value.map((v, i) => [String(i), v]) : Object.entries(value)
  const summary = isArray ? `[${entries.length}]` : `{${entries.length}}`

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          padding: 0,
          paddingLeft: depth * 14,
          border: 0,
          background: 'transparent',
          color: theme.text.primary,
          font: 'inherit',
          lineHeight: '19px',
          cursor: 'pointer',
          textAlign: 'left',
        }}
      >
        <Icon name={open ? 'ChevronDown' : 'ChevronRight'} size={11} color={theme.text.tertiary} />
        {name !== undefined ? <span style={{ color: theme.categories.violet.fg }}>{name}:</span> : null}
        <span style={{ color: theme.text.tertiary }}>{summary}</span>
      </button>
      {open ? entries.map(([k, v]) => (
        <JsonNode key={k} name={k} value={v} depth={depth + 1} defaultExpandDepth={defaultExpandDepth} theme={theme} />
      )) : null}
    </div>
  )
}

export function JsonTree({
  data,
  label,
  expandTopLevel = true,
  defaultExpandDepth,
  copyable = true,
  inspectable = true,
  maxHeight = 360,
  style,
}) {
  const theme = useHostTheme()
  const dispatch = useCanvasAction()
  const bridge = useCanvasHostBridge()
  const [copied, setCopied] = React.useState(false)
  const depth = Number.isInteger(defaultExpandDepth) ? defaultExpandDepth : (expandTopLevel ? 1 : 0)

  const handleCopy = () => {
    try {
      dispatch({ type: 'copyText', text: JSON.stringify(data, null, 2) })
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch {}
  }

  return (
    <div style={mergeStyle({ borderRadius: theme.radius.md, border: `1px solid ${theme.stroke.secondary}`, background: theme.bg.chrome, overflow: 'hidden', flexShrink: 0 }, style)}>
      {(label || copyable || inspectable) ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '6px 10px', borderBottom: `1px solid ${theme.stroke.tertiary}`, background: theme.bg.elevated }}>
          <span style={{ fontSize: 11.5, fontWeight: 600, color: theme.text.secondary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {label || 'JSON'}
          </span>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
            {inspectable ? (
              <Button size="sm" variant="ghost" className="cv-cb" onClick={() => bridge.inspectJson(data, label || 'JSON')} style={{ height: 22, padding: '0 6px', fontSize: 11 }}>
                <Icon name="Maximize2" size={11} /> Inspect
              </Button>
            ) : null}
            {copyable ? (
              <Button size="sm" variant="ghost" className="cv-cb" onClick={handleCopy} style={{ height: 22, padding: '0 6px', fontSize: 11 }}>
                <Icon name={copied ? 'Check' : 'Copy'} size={11} /> {copied ? 'Copied' : 'Copy'}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
      <div style={{ padding: '8px 10px', overflow: 'auto', maxHeight, fontFamily: theme.typography.mono, fontSize: 12 }}>
        <JsonNode value={data} depth={0} defaultExpandDepth={depth} theme={theme} />
      </div>
    </div>
  )
}

export function DetailDocument({ content = '', title, subtitle, path, copyable = true, maxHeight, style }) {
  const theme = useHostTheme()
  const dispatch = useCanvasAction()
  const bridge = useCanvasHostBridge()
  const [copied, setCopied] = React.useState(false)

  const handleCopy = () => {
    dispatch({ type: 'copyText', text: String(content ?? '') })
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <section style={mergeStyle({ borderRadius: theme.radius.md, border: `1px solid ${theme.stroke.secondary}`, background: theme.bg.chrome, overflow: 'hidden', flexShrink: 0 }, style)}>
      {(title || path || copyable) ? (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '8px 12px', borderBottom: `1px solid ${theme.stroke.tertiary}`, background: theme.bg.elevated }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0, flex: 1 }}>
            {path ? <FileTypeIcon path={path} size={14} /> : <Icon name="BookOpen" size={14} color={theme.text.secondary} />}
            <div style={{ minWidth: 0 }}>
              {title ? <div style={{ fontSize: 12.5, fontWeight: 600, color: theme.text.primary, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{title}</div> : null}
              {subtitle ? <div style={{ fontSize: 11, color: theme.text.tertiary }}>{subtitle}</div> : null}
              {!title && path ? <PathLabel path={path} /> : null}
            </div>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
            {path ? (
              <Button size="sm" variant="ghost" onClick={() => bridge.previewDocument(path)} style={{ height: 24, padding: '0 7px', fontSize: 11.5 }}>
                <Icon name="ExternalLink" size={11} /> Preview
              </Button>
            ) : null}
            {copyable ? (
              <Button size="sm" variant="ghost" onClick={handleCopy} style={{ height: 24, padding: '0 7px', fontSize: 11.5 }}>
                <Icon name={copied ? 'Check' : 'Copy'} size={11} /> {copied ? 'Copied' : 'Copy'}
              </Button>
            ) : null}
          </div>
        </div>
      ) : null}
      <div style={{ padding: '12px 16px', overflow: 'auto', maxHeight: maxHeight ?? undefined, background: theme.bg.editor }}>
        <Markdown content={content} />
      </div>
    </section>
  )
}

export function ZoomControls({ zoom = 1, onZoom, min = 0.4, max = 3, step = 0.2, onReset, style }) {
  const theme = useHostTheme()
  const clamp = v => Math.max(min, Math.min(max, Math.round(v * 100) / 100))
  return (
    <div
      style={mergeStyle(
        {
          display: 'inline-flex',
          alignItems: 'center',
          gap: 2,
          padding: 2,
          borderRadius: theme.radius.sm,
          border: `1px solid ${theme.stroke.secondary}`,
          background: theme.bg.elevated,
          boxShadow: `0 4px 14px ${theme.palette.mask}`,
        },
        style,
      )}
    >
      <IconButton className="cv-cb" label="Zoom out" disabled={zoom <= min} onClick={() => onZoom?.(clamp(zoom - step))} style={{ width: 24, height: 24, border: 0 }}>
        <Icon name="Minus" size={12} />
      </IconButton>
      <button
        type="button"
        className="cv-cb"
        onClick={() => (onReset ? onReset() : onZoom?.(1))}
        style={{
          minWidth: 44,
          height: 24,
          padding: '0 4px',
          border: 0,
          borderRadius: theme.radius.xs,
          background: 'transparent',
          color: theme.text.primary,
          fontFamily: theme.typography.mono,
          fontSize: 11,
          cursor: 'pointer',
        }}
        title="Reset zoom"
      >
        {Math.round(zoom * 100)}%
      </button>
      <IconButton className="cv-cb" label="Zoom in" disabled={zoom >= max} onClick={() => onZoom?.(clamp(zoom + step))} style={{ width: 24, height: 24, border: 0 }}>
        <Icon name="Plus" size={12} />
      </IconButton>
    </div>
  )
}

export function Zoomable({ initialZoom = 1, min = 0.4, max = 3, height = 380, style, children }) {
  const theme = useHostTheme()
  const [zoom, setZoom] = React.useState(initialZoom)
  return (
    <div
      style={mergeStyle(
        {
          position: 'relative',
          height,
          borderRadius: theme.radius.md,
          border: `1px solid ${theme.stroke.secondary}`,
          background: theme.bg.chrome,
          overflow: 'hidden',
          flexShrink: 0,
        },
        style,
      )}
    >
      <div style={{ width: '100%', height: '100%', overflow: 'auto', padding: 12 }}>
        <div style={{ transform: `scale(${zoom})`, transformOrigin: 'top left', width: zoom < 1 ? `${100 / zoom}%` : '100%' }}>
          {children}
        </div>
      </div>
      <div style={{ position: 'absolute', right: 10, bottom: 10 }}>
        <ZoomControls zoom={zoom} min={min} max={max} onZoom={setZoom} onReset={() => setZoom(initialZoom)} />
      </div>
    </div>
  )
}

export function useVirtualList({ count, itemHeight = 36, gap = 0, overscan = 6, containerRef }) {
  const [scrollTop, setScrollTop] = React.useState(0)
  const [viewportHeight, setViewportHeight] = React.useState(360)
  const hasItems = count > 0

  React.useEffect(() => {
    const el = containerRef?.current
    if (!el) return undefined
    const syncSize = () => setViewportHeight(el.clientHeight || 360)
    const onScroll = () => setScrollTop(el.scrollTop)
    syncSize()
    onScroll()
    el.addEventListener('scroll', onScroll, { passive: true })
    let ro = null
    if (typeof ResizeObserver === 'function') {
      ro = new ResizeObserver(syncSize)
      ro.observe(el)
    }
    return () => {
      el.removeEventListener('scroll', onScroll)
      ro?.disconnect()
    }
  }, [containerRef, hasItems])

  const stride = Math.max(1, itemHeight + gap)
  const totalHeight = count > 0 ? count * stride - gap : 0
  const startIndex = Math.max(0, Math.floor(scrollTop / stride) - overscan)
  const endIndex = Math.min(count - 1, Math.ceil((scrollTop + viewportHeight) / stride) + overscan)

  const items = React.useMemo(() => {
    const out = []
    for (let i = startIndex; i <= endIndex; i++) {
      out.push({ index: i, start: i * stride, size: itemHeight })
    }
    return out
  }, [startIndex, endIndex, stride, itemHeight])

  const scrollToIndex = React.useCallback(index => {
    const el = containerRef?.current
    if (!el) return
    const clamped = Math.max(0, Math.min(count - 1, index))
    el.scrollTop = clamped * stride
  }, [containerRef, count, stride])

  return { items, totalHeight, scrollToIndex }
}

export function VirtualList({ items = [], itemHeight = 38, height = 360, gap = 4, overscan = 6, empty, renderItem, style }) {
  const theme = useHostTheme()
  const scrollRef = React.useRef(null)
  const { items: vItems, totalHeight } = useVirtualList({
    count: items.length,
    itemHeight,
    gap,
    overscan,
    containerRef: scrollRef,
  })

  if (items.length === 0) return empty ?? null
  return (
    <div
      ref={scrollRef}
      style={mergeStyle(
        {
          height,
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          borderRadius: theme.radius.sm,
          border: `1px solid ${theme.stroke.secondary}`,
          background: theme.bg.editor,
          padding: 4,
          flexShrink: 0,
        },
        style,
      )}
    >
      <div style={{ position: 'relative', width: '100%', height: totalHeight }}>
        {vItems.map(vRow => {
          const item = items[vRow.index]
          if (item === undefined) return null
          return (
            <div
              key={vRow.index}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: vRow.size,
                overflow: 'hidden',
                transform: `translateY(${vRow.start}px)`,
              }}
            >
              {renderItem(item, vRow.index)}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function DockTabs({ panes = [], initialActiveId, initialSecondaryId, initialSplit = false, allowSplit = true, height = 420, style }) {
  const theme = useHostTheme()
  const [split, setSplit] = React.useState(Boolean(initialSplit && panes.length > 1))
  const [wide, setWide] = React.useState(true)
  const [leftId, setLeftId] = React.useState(initialActiveId ?? panes[0]?.id ?? '')
  const [rightId, setRightId] = React.useState(initialSecondaryId ?? panes[1]?.id ?? panes[0]?.id ?? '')
  const [ratio, setRatio] = React.useState(0.5)
  const wrapRef = React.useRef(null)
  const dragCleanupRef = React.useRef(null)

  React.useLayoutEffect(() => {
    const el = wrapRef.current
    if (!el) return undefined
    const sync = () => {
      if (el.clientWidth > 0) setWide(el.clientWidth >= 520)
    }
    sync()
    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(sync)
      ro.observe(el)
      return () => ro.disconnect()
    }
    return undefined
  }, [])

  React.useEffect(() => () => { dragCleanupRef.current?.() }, [])

  React.useEffect(() => {
    if (!panes.some(p => p.id === leftId) && panes[0]) setLeftId(panes[0].id)
    if (!panes.some(p => p.id === rightId) && panes[1]) setRightId(panes[1].id)
  }, [panes, leftId, rightId])

  const leftPane = panes.find(p => p.id === leftId) ?? panes[0] ?? null
  const rightPane = panes.find(p => p.id === rightId) ?? panes[1] ?? panes[0] ?? null
  const isSplit = split && wide && panes.length > 1

  const startDrag = e => {
    const el = wrapRef.current
    if (!el) return
    e.preventDefault()
    dragCleanupRef.current?.()
    const rect = el.getBoundingClientRect()
    const onMove = ev => {
      if (rect.width <= 0) return
      const next = (ev.clientX - rect.left) / rect.width
      setRatio(Math.max(0.25, Math.min(0.75, next)))
    }
    const cleanup = () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', cleanup)
      window.removeEventListener('pointercancel', cleanup)
      dragCleanupRef.current = null
    }
    dragCleanupRef.current = cleanup
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', cleanup)
    window.addEventListener('pointercancel', cleanup)
  }

  const swapPanes = () => {
    setLeftId(rightId)
    setRightId(leftId)
  }

  const renderStrip = (activeId, onSelect, trailing) => (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, padding: '4px 6px', borderBottom: `1px solid ${theme.stroke.tertiary}`, background: theme.bg.chrome, flexShrink: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 2, overflowX: 'auto', minWidth: 0 }}>
        {panes.map(p => {
          const active = p.id === activeId
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelect(p.id)}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                height: 24,
                padding: '0 8px',
                border: 0,
                borderRadius: theme.radius.xs,
                background: active ? theme.bg.editor : 'transparent',
                color: active ? theme.text.primary : theme.text.secondary,
                font: 'inherit',
                fontSize: 11.5,
                fontWeight: active ? 600 : 500,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              {p.icon ? <Icon name={p.icon} size={12} /> : null}
              <span>{p.title}</span>
            </button>
          )
        })}
      </div>
      {trailing ? <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>{trailing}</div> : null}
    </div>
  )

  if (!leftPane) return null

  return (
    <div
      ref={wrapRef}
      style={mergeStyle(
        {
          display: 'flex',
          height,
          maxWidth: '100%',
          minWidth: 0,
          flexShrink: 0,
          borderRadius: theme.radius.md,
          border: `1px solid ${theme.stroke.secondary}`,
          background: theme.bg.editor,
          overflow: 'hidden',
        },
        style,
      )}
    >
      <div style={{ flex: isSplit ? `0 0 ${ratio * 100}%` : '1 1 100%', minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {renderStrip(
          leftPane.id,
          setLeftId,
          allowSplit && wide && panes.length > 1 ? (
            <>
              {isSplit ? (
                <IconButton className="cv-cb" label="Swap panes" onClick={swapPanes} style={{ width: 22, height: 22, border: 0 }}>
                  <Icon name="ArrowRight" size={11} />
                </IconButton>
              ) : null}
              <IconButton className="cv-cb" label={isSplit ? 'Single pane' : 'Split pane'} onClick={() => setSplit(v => !v)} style={{ width: 22, height: 22, border: 0 }}>
                <Icon name={isSplit ? 'Minimize2' : 'Columns3'} size={12} />
              </IconButton>
            </>
          ) : null,
        )}
        <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: 12 }}>{leftPane.content}</div>
      </div>
      {isSplit && rightPane ? (
        <>
          <div
            role="separator"
            aria-orientation="vertical"
            onPointerDown={startDrag}
            onDoubleClick={() => setRatio(0.5)}
            title="Drag to resize · Double-click to reset"
            style={{
              width: 5,
              flexShrink: 0,
              cursor: 'col-resize',
              background: theme.stroke.tertiary,
            }}
          />
          <div style={{ flex: '1 1 0%', minWidth: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            {renderStrip(rightPane.id, setRightId, null)}
            <div style={{ flex: 1, minHeight: 0, overflow: 'auto', padding: 12 }}>{rightPane.content}</div>
          </div>
        </>
      ) : null}
    </div>
  )
}
