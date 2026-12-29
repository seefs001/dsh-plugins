import React from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { WebLinksAddon } from '@xterm/addon-web-links'

const h = React.createElement
const COMPOSITION_KEY_CODE = 229
const GESTURE_WINDOW_MS = 250
const INPUT_GESTURES = ['keydown', 'beforeinput', 'paste', 'compositionend', 'drop', 'mousedown', 'touchstart']
const FOCUS_REPORTS = new Set(['\x1b[I', '\x1b[O'])
const DEFAULT_FONT = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
const MAX_PENDING_INPUT_BYTES = 4096
const ANSI_KEYS = [
  'black', 'red', 'green', 'yellow', 'blue', 'magenta', 'cyan', 'white',
  'brightBlack', 'brightRed', 'brightGreen', 'brightYellow', 'brightBlue', 'brightMagenta', 'brightCyan', 'brightWhite',
]
const SPECIAL_KEYS = ['foreground', 'background', 'cursor']
const encoder = new TextEncoder()

let colorProbeCtx = null
function getColorProbeCtx() {
  if (colorProbeCtx) return colorProbeCtx
  if (typeof document === 'undefined') return null
  try {
    const canvas = document.createElement('canvas')
    canvas.width = 1
    canvas.height = 1
    colorProbeCtx = canvas.getContext('2d', { willReadFrequently: true })
  } catch {
    colorProbeCtx = null
  }
  return colorProbeCtx
}

function toHexChannel(n) {
  return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
}

function cssColorToHex(raw, fallback) {
  if (typeof raw !== 'string') return fallback
  const trimmed = raw.trim()
  if (!trimmed || trimmed === 'transparent' || trimmed === 'none') return fallback
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.toLowerCase()
  const rgbaMatch = /^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)(?:[\s,/]+([\d.]+%?))?\s*\)$/i.exec(trimmed)
  if (rgbaMatch) {
    const alphaRaw = rgbaMatch[4]
    if (alphaRaw !== undefined) {
      const alpha = alphaRaw.endsWith('%') ? parseFloat(alphaRaw) / 100 : parseFloat(alphaRaw)
      if (!Number.isFinite(alpha) || alpha < 0.05) return fallback
    }
    return `#${toHexChannel(Number(rgbaMatch[1]))}${toHexChannel(Number(rgbaMatch[2]))}${toHexChannel(Number(rgbaMatch[3]))}`
  }
  const probe = getColorProbeCtx()
  if (!probe) return fallback
  try {
    probe.clearRect(0, 0, 1, 1)
    probe.fillStyle = 'rgba(0, 0, 0, 0)'
    probe.fillStyle = trimmed
    probe.fillRect(0, 0, 1, 1)
    const pixel = probe.getImageData(0, 0, 1, 1).data
    if (pixel[3] < 12) return fallback
    return `#${toHexChannel(pixel[0])}${toHexChannel(pixel[1])}${toHexChannel(pixel[2])}`
  } catch {
    return fallback
  }
}

function colorChannels(color) {
  if (typeof color !== 'string') return [0, 0, 0, 1]
  if (color.startsWith('#') && color.length >= 7) {
    return [
      Number.parseInt(color.slice(1, 3), 16),
      Number.parseInt(color.slice(3, 5), 16),
      Number.parseInt(color.slice(5, 7), 16),
      1,
    ]
  }
  const nums = color.match(/[\d.]+/g)
  if (!nums || nums.length < 3) return [0, 0, 0, 1]
  return [Number(nums[0]), Number(nums[1]), Number(nums[2]), nums[3] !== undefined ? Number(nums[3]) : 1]
}

function luminance(color) {
  const [r, g, b] = colorChannels(color).slice(0, 3).map(ch => {
    const v = ch / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function opaqueColor(color, getBg) {
  const ch = colorChannels(color)
  const alpha = ch[3] ?? 1
  if (alpha >= 0.999) return color
  const bg = colorChannels(getBg())
  const rgb = ch.slice(0, 3).map((v, i) => Math.round(v * alpha + bg[i] * (1 - alpha)))
  return `rgb(${rgb.join(', ')})`
}

function colorIndex(value) {
  return /^\d+$/.test(value) && Number(value) < 256 ? Number(value) : undefined
}

function oscColor(value) {
  const rgb = /^rgb:([\da-f]{1,4})\/([\da-f]{1,4})\/([\da-f]{1,4})$/i.exec(value)
  let channels
  if (rgb !== null) {
    channels = rgb.slice(1)
    if (!channels.every(ch => ch.length === channels[0].length)) return undefined
  } else {
    if (!/^#(?:[\da-f]{3}){1,4}$/i.test(value)) return undefined
    const width = (value.length - 1) / 3
    channels = [value.slice(1, width + 1), value.slice(width + 1, 2 * width + 1), value.slice(2 * width + 1)]
  }
  return `#${channels.map(ch => {
    const n = rgb === null
      ? Number.parseInt(ch.padEnd(2, '0').slice(0, 2), 16)
      : Math.round(Number.parseInt(ch, 16) * 255 / (16 ** ch.length - 1))
    return n.toString(16).padStart(2, '0')
  }).join('')}`
}

function resolveBaseColors(hostNode, isDark) {
  const defaultBg = isDark ? '#14161a' : '#ffffff'
  const defaultFg = isDark ? '#e6e8ee' : '#1b1f24'
  const hostStyle = hostNode ? window.getComputedStyle(hostNode) : null
  const bodyStyle = typeof document !== 'undefined' && document.body ? window.getComputedStyle(document.body) : null
  let bg = cssColorToHex(hostStyle?.backgroundColor, '')
  if (!bg) bg = cssColorToHex(bodyStyle?.getPropertyValue('--dsw-alias-bg-base'), '')
  if (!bg) bg = cssColorToHex(bodyStyle?.backgroundColor, defaultBg)
  let fg = cssColorToHex(hostStyle?.color, '')
  if (!fg) fg = cssColorToHex(bodyStyle?.getPropertyValue('--dsw-alias-label-primary'), '')
  if (!fg) fg = cssColorToHex(bodyStyle?.color, defaultFg)
  return { bg, fg }
}

function buildThemeDefaults(bg, fg, isDark) {
  return {
    background: bg,
    foreground: fg,
    cursor: fg,
    cursorAccent: bg,
    selectionBackground: isDark ? 'rgba(230, 232, 238, 0.24)' : 'rgba(27, 31, 36, 0.16)',
    selectionInactiveBackground: isDark ? 'rgba(230, 232, 238, 0.14)' : 'rgba(27, 31, 36, 0.10)',
    black: isDark ? '#1e222a' : '#24292f',
    red: isDark ? '#f7768e' : '#cf222e',
    green: isDark ? '#9ece6a' : '#1a7f37',
    yellow: isDark ? '#e0af68' : '#9a6700',
    blue: isDark ? '#7aa2f7' : '#0969da',
    magenta: isDark ? '#bb9af7' : '#8250df',
    cyan: isDark ? '#7dcfff' : '#1b7c83',
    white: isDark ? '#c0caf5' : '#6e7781',
    brightBlack: isDark ? '#565f89' : '#57606a',
    brightRed: isDark ? '#ff7a93' : '#a40e26',
    brightGreen: isDark ? '#b9f27c' : '#2da44e',
    brightYellow: isDark ? '#ff9e64' : '#bf8700',
    brightBlue: isDark ? '#7da6ff' : '#218bff',
    brightMagenta: isDark ? '#bb9af7' : '#a475f9',
    brightCyan: isDark ? '#0db9d7' : '#3192aa',
    brightWhite: isDark ? '#f0f4ff' : '#24292f',
  }
}

function createTerminalTheme(terminal) {
  let defaults = {}
  const indexed = new Map()
  const special = new Map()
  const observe = (code, change) => terminal.parser.registerOscHandler(code, data => {
    change(data)
    return false
  })
  const apply = () => {
    const theme = { ...defaults, ...Object.fromEntries(special) }
    for (const [idx, color] of indexed) {
      if (idx < ANSI_KEYS.length) theme[ANSI_KEYS[idx]] = color
      else {
        if (!theme.extendedAnsi) theme.extendedAnsi = []
        theme.extendedAnsi[idx - ANSI_KEYS.length] = color
      }
    }
    terminal.options.theme = theme
  }
  const subs = [
    observe(4, data => {
      const parts = data.split(';')
      for (let i = 0; i + 1 < parts.length; i += 2) {
        const idx = colorIndex(parts[i])
        const col = oscColor(parts[i + 1])
        if (idx !== undefined && col !== undefined) indexed.set(idx, col)
      }
    }),
    observe(104, data => {
      if (data === '') indexed.clear()
      else {
        for (const part of data.split(';')) {
          const idx = colorIndex(part)
          if (idx !== undefined) indexed.delete(idx)
        }
      }
      apply()
    }),
    ...SPECIAL_KEYS.flatMap((key, offset) => [
      observe(10 + offset, data => {
        for (const [i, part] of data.split(';').entries()) {
          const target = SPECIAL_KEYS[offset + i]
          const col = oscColor(part)
          if (target !== undefined && col !== undefined) special.set(target, col)
        }
      }),
      observe(110 + offset, () => {
        special.delete(key)
        apply()
      }),
    ]),
  ]
  return {
    update(bg, fg, isDark) {
      if (defaults.background === bg && defaults.foreground === fg) return
      defaults = buildThemeDefaults(bg, fg, isDark)
      apply()
    },
    get cursor() {
      return special.get('cursor') ?? defaults.cursor ?? '#1b1f24'
    },
    get display() {
      return {
        bg: special.get('background') ?? defaults.background ?? '#ffffff',
        fg: special.get('foreground') ?? defaults.foreground ?? '#1b1f24',
        cursor: special.get('cursor') ?? defaults.cursor ?? '#1b1f24',
      }
    },
    dispose() {
      for (const s of subs) s.dispose()
    },
  }
}

function observeTerminalCursor(terminal, node, getPreferredCursor) {
  return terminal.onRender(() => {
    const cursor = node.querySelector('.xterm-cursor')
    if (!cursor) return
    cursor.classList.remove('xterm-cursor')
    let background
    let foreground
    try {
      const style = window.getComputedStyle(cursor)
      foreground = style.color
      background = opaqueColor(style.backgroundColor, () => {
        const scrollEl = node.querySelector('.xterm-scrollable-element') || node
        return window.getComputedStyle(scrollEl).backgroundColor || '#ffffff'
      })
    } finally {
      cursor.classList.add('xterm-cursor')
    }
    const preferred = opaqueColor(getPreferredCursor(), () => background)
    const bgLum = luminance(background)
    const prefLum = luminance(preferred)
    const contrast = (Math.max(bgLum, prefLum) + 0.05) / (Math.min(bgLum, prefLum) + 0.05)
    const fill = contrast >= 3 ? preferred : (bgLum > 0.179 ? '#000000' : '#ffffff')
    node.style.setProperty('--hrd-terminal-cursor', fill)
    node.style.setProperty('--hrd-terminal-cursor-accent', luminance(fill) > 0.179 ? '#000000' : '#ffffff')
    node.style.setProperty('--hrd-terminal-cursor-cell-bg', background)
    node.style.setProperty('--hrd-terminal-cursor-cell-fg', foreground)
  })
}

function resolveFontStack(fontFamily) {
  const custom = typeof fontFamily === 'string' ? fontFamily.trim() : ''
  return custom ? `${custom}, ${DEFAULT_FONT}` : DEFAULT_FONT
}

function measureCell(xterm) {
  const dims = xterm?._core?._renderService?.dimensions?.css?.cell
  if (dims && dims.width > 0 && dims.height > 0) {
    return [Math.round(dims.width), Math.round(dims.height)]
  }
  return [8, 18]
}

function observeImeCommits(terminal, container) {
  let disposed = false
  let forwarding = false
  let sent = 0
  let pending = 0
  let typed
  const delivered = []
  const data = terminal.onData(payload => {
    if (forwarding) return
    sent += 1
    if (pending > 0) delivered.push({ at: sent, data: payload })
  })
  const keydown = event => {
    typed = event.keyCode === COMPOSITION_KEY_CODE ? sent : undefined
  }
  const keyup = () => { typed = undefined }
  const commit = event => {
    const mark = typed
    const text = event.data
    if (mark === undefined || event.isComposing || event.inputType !== 'insertText' || !text) return
    pending += 1
    window.setTimeout(() => {
      pending -= 1
      const handled = delivered.some(entry => entry.at > mark && entry.data.includes(text))
      if (pending === 0) delivered.length = 0
      if (disposed || handled) return
      forwarding = true
      try { terminal.input(text, true) } finally { forwarding = false }
    }, 0)
  }
  container.addEventListener('keydown', keydown, { capture: true })
  container.addEventListener('keyup', keyup, { capture: true })
  container.addEventListener('input', commit, { capture: true })
  return {
    dispose() {
      disposed = true
      container.removeEventListener('keydown', keydown, { capture: true })
      container.removeEventListener('keyup', keyup, { capture: true })
      container.removeEventListener('input', commit, { capture: true })
      data.dispose()
    },
  }
}

function computeDimensions(xterm, mount, fitAddon) {
  const width = Math.floor(mount.clientWidth)
  const height = Math.floor(mount.clientHeight)
  if (width < 40 || height < 30) return null
  const dims = xterm?._core?._renderService?.dimensions
  const cellW = dims?.css?.cell?.width || 0
  const cellH = dims?.css?.cell?.height || 0
  if (cellW > 0 && cellH > 0) {
    const viewport = mount.querySelector('.xterm-viewport')
    const nativeBar = viewport ? Math.max(0, viewport.offsetWidth - viewport.clientWidth) : 0
    const scrollbarEl = mount.querySelector('.xterm-scrollable-element > .scrollbar.vertical')
    const overlayBar = scrollbarEl ? Math.ceil(scrollbarEl.getBoundingClientRect().width) : 0
    const reserve = xterm.options.scrollback === 0
      ? 0
      : Math.max(14, xterm.options.overviewRuler?.width || 0, nativeBar, overlayBar)
    const availW = Math.max(0, width - reserve)
    let cols = Math.floor(availW / cellW)
    while (cols > 10 && Math.ceil(cols * cellW) > availW) cols -= 1
    let rows = Math.floor(height / cellH)
    while (rows > 3 && Math.ceil(rows * cellH) > height) rows -= 1
    if (cols >= 10 && rows >= 3) return { cols, rows }
  }
  const proposed = fitAddon.proposeDimensions()
  if (!proposed || proposed.cols < 10 || proposed.rows < 3) return null
  return proposed
}

export function XtermSurface({
  store,
  terminalAddr,
  observe = false,
  resumed = false,
  autoFocus = false,
  visible = true,
  readOnly = false,
  isReady = true,
  readyEpoch = 0,
  restartSeq = 0,
  retryKey = 0,
  fontSize = 13,
  fontFamily = '',
  isDark = true,
  onSizeControl,
  onClosed,
  onError,
  onReady,
}) {
  const hostRef = React.useRef(null)
  const mountRef = React.useRef(null)
  const termRef = React.useRef(null)
  const fitRef = React.useRef(null)
  const themeCtrlRef = React.useRef(null)
  const streamRef = React.useRef(null)
  const attachedRef = React.useRef(false)
  const serverControlledRef = React.useRef(false)
  const attachCountRef = React.useRef(0)
  const pendingInputRef = React.useRef([])
  const pendingBytesRef = React.useRef(0)
  const fitNowRef = React.useRef(null)
  const optsRef = React.useRef({
    observe, resumed, autoFocus, visible, readOnly, isDark, fontSize, fontFamily,
    onSizeControl, onClosed, onError, onReady,
  })
  optsRef.current = {
    observe, resumed, autoFocus, visible, readOnly, isDark, fontSize, fontFamily,
    onSizeControl, onClosed, onError, onReady,
  }

  React.useLayoutEffect(() => {
    const host = hostRef.current
    const mount = mountRef.current
    if (!host || !mount || !terminalAddr) return undefined
    let disposed = false
    let lastGestureAt = 0
    let resizeTimer = null
    let rafId = null
    attachCountRef.current = 0
    attachedRef.current = false
    serverControlledRef.current = false
    pendingInputRef.current = []
    pendingBytesRef.current = 0

    const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches
    const xterm = new Terminal({
      fontFamily: resolveFontStack(optsRef.current.fontFamily),
      fontSize: optsRef.current.fontSize,
      lineHeight: 1.25,
      minimumContrastRatio: 4.5,
      scrollback: 5000,
      cursorBlink: !optsRef.current.readOnly && !optsRef.current.observe,
      disableStdin: Boolean(optsRef.current.readOnly || optsRef.current.observe),
    })
    const fitAddon = new FitAddon()
    const linksAddon = new WebLinksAddon((event, uri) => {
      if (event && (event.metaKey || event.ctrlKey || coarse)) {
        try {
          const u = new URL(uri)
          if (u.protocol === 'http:' || u.protocol === 'https:') {
            window.open(u.href, '_blank', 'noopener,noreferrer')
          }
        } catch {}
      }
    })
    xterm.loadAddon(fitAddon)
    xterm.loadAddon(linksAddon)
    xterm.open(mount)

    const themeCtrl = createTerminalTheme(xterm)
    const initialColors = resolveBaseColors(host, optsRef.current.isDark)
    themeCtrl.update(initialColors.bg, initialColors.fg, optsRef.current.isDark)
    themeCtrlRef.current = themeCtrl
    const cursorDisposable = observeTerminalCursor(xterm, mount, () => themeCtrl.cursor)

    termRef.current = xterm
    fitRef.current = fitAddon

    const syncOverflowX = proposedCols => {
      const needsScroll = Boolean(serverControlledRef.current && proposedCols > 0 && xterm.cols > proposedCols)
      mount.classList.toggle('hrd-xterm-scroll-x', needsScroll)
    }

    const markGesture = () => { lastGestureAt = Date.now() }
    for (const evt of INPUT_GESTURES) {
      host.addEventListener(evt, markGesture, { capture: true, passive: true })
    }
    const onPointerFocus = () => {
      if (!coarse && !optsRef.current.observe && !optsRef.current.readOnly) {
        try { xterm.focus() } catch {}
      }
    }
    host.addEventListener('pointerdown', onPointerFocus)

    const queueInput = (kind, bytes) => {
      if (pendingBytesRef.current + bytes.byteLength > MAX_PENDING_INPUT_BYTES) return
      pendingBytesRef.current += bytes.byteLength
      pendingInputRef.current.push({ kind, bytes })
    }

    const imeDisposable = observeImeCommits(xterm, mount)
    const dataDisposable = xterm.onData(data => {
      if (optsRef.current.observe || optsRef.current.readOnly) return
      const bytes = encoder.encode(data)
      const isAuto = FOCUS_REPORTS.has(data) || Date.now() - lastGestureAt > GESTURE_WINDOW_MS
      const handle = streamRef.current
      if (!handle || !attachedRef.current) {
        if (!isAuto) queueInput('data', bytes)
        return
      }
      if (isAuto) handle.sendAutomaticInput(bytes)
      else handle.sendData(bytes)
    })
    const binDisposable = xterm.onBinary(data => {
      if (optsRef.current.observe || optsRef.current.readOnly) return
      const bytes = new Uint8Array(data.length)
      for (let i = 0; i < data.length; i += 1) bytes[i] = data.charCodeAt(i) & 0xff
      const handle = streamRef.current
      if (!handle || !attachedRef.current) {
        queueInput('data', bytes)
        return
      }
      handle.sendData(bytes)
    })

    const textarea = xterm.textarea
    const onFocus = () => {
      if (!optsRef.current.observe && !optsRef.current.readOnly && attachedRef.current) {
        streamRef.current?.sendFocus(true)
      }
    }
    const onBlur = () => {
      if (!optsRef.current.observe && !optsRef.current.readOnly && attachedRef.current) {
        streamRef.current?.sendFocus(false)
      }
    }
    if (textarea) {
      textarea.addEventListener('focus', onFocus)
      textarea.addEventListener('blur', onBlur)
    }

    const fitNow = () => {
      if (disposed || !fitRef.current || !termRef.current) return
      if (!optsRef.current.visible || mount.clientWidth < 40 || mount.clientHeight < 30) return
      const proposed = computeDimensions(termRef.current, mount, fitRef.current)
      if (!proposed) return
      if (!optsRef.current.observe && !serverControlledRef.current) {
        if (proposed.cols !== termRef.current.cols || proposed.rows !== termRef.current.rows) {
          termRef.current.resize(proposed.cols, proposed.rows)
        }
        syncOverflowX(proposed.cols)
        if (attachedRef.current && !optsRef.current.readOnly) {
          streamRef.current?.sendResize(proposed.cols, proposed.rows)
        }
      } else {
        syncOverflowX(proposed.cols)
        if (!optsRef.current.observe && attachedRef.current && !optsRef.current.readOnly) {
          const disp = themeCtrlRef.current?.display || { fg: '#1b1f24', bg: '#ffffff', cursor: '#1b1f24' }
          streamRef.current?.sendFacts({
            ...disp,
            cell: measureCell(termRef.current),
            size: { cols: proposed.cols, rows: proposed.rows },
          })
        }
      }
    }
    fitNowRef.current = fitNow
    try { fitNow() } catch {}

    const scheduleFit = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null
        fitNow()
      }, 60)
    }

    const onFontsDone = () => {
      if (disposed) return
      try { termRef.current?._core?._charSizeService?.measure?.() } catch {}
      scheduleFit()
    }
    const fonts = typeof document !== 'undefined' ? document.fonts : null
    if (fonts) {
      fonts.ready?.then(onFontsDone).catch(() => {})
      fonts.addEventListener?.('loadingdone', onFontsDone)
    }

    if (typeof window.requestAnimationFrame === 'function') {
      rafId = window.requestAnimationFrame(() => {
        rafId = null
        fitNow()
      })
    }

    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(scheduleFit) : null
    if (observer) observer.observe(mount)

    return () => {
      disposed = true
      fitNowRef.current = null
      if (rafId !== null && typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(rafId)
      if (resizeTimer !== null) window.clearTimeout(resizeTimer)
      if (fonts) fonts.removeEventListener?.('loadingdone', onFontsDone)
      observer?.disconnect()
      host.removeEventListener('pointerdown', onPointerFocus)
      for (const evt of INPUT_GESTURES) {
        host.removeEventListener(evt, markGesture, { capture: true })
      }
      if (textarea) {
        textarea.removeEventListener('focus', onFocus)
        textarea.removeEventListener('blur', onBlur)
      }
      imeDisposable.dispose()
      dataDisposable.dispose()
      binDisposable.dispose()
      cursorDisposable.dispose()
      themeCtrl.dispose()
      themeCtrlRef.current = null
      streamRef.current?.detach()
      streamRef.current = null
      attachedRef.current = false
      try { xterm.dispose() } catch {}
      termRef.current = null
      fitRef.current = null
    }
  }, [terminalAddr])

  React.useEffect(() => {
    const xterm = termRef.current
    const host = hostRef.current
    if (!store || !terminalAddr || !xterm || !host || !isReady || readOnly) {
      if (streamRef.current) {
        streamRef.current.detach()
        streamRef.current = null
      }
      attachedRef.current = false
      return undefined
    }

    let cancelled = false
    const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches
    fitNowRef.current?.()
    const disp = themeCtrlRef.current?.display || { fg: '#1b1f24', bg: '#ffffff', cursor: '#1b1f24' }
    const initialCols = Math.max(20, xterm.cols || 80)
    const initialRows = Math.max(5, xterm.rows || 24)
    const display = { ...disp, cell: measureCell(xterm) }

    const handle = store.attach(
      {
        terminal: terminalAddr,
        cols: initialCols,
        rows: initialRows,
        history: 4000,
        observe,
        resumed: Boolean(optsRef.current.resumed || coarse),
        display,
      },
      {
        onReady(info) {
          if (cancelled) return
          if (attachCountRef.current > 0) {
            try { xterm.reset() } catch {}
          }
          attachCountRef.current += 1
          attachedRef.current = true
          serverControlledRef.current = false
          if (info.cols > 0 && info.rows > 0 && (info.cols !== xterm.cols || info.rows !== xterm.rows)) {
            xterm.resize(info.cols, info.rows)
          }
          if (pendingInputRef.current.length > 0 && !optsRef.current.observe && !optsRef.current.readOnly) {
            const queued = pendingInputRef.current
            pendingInputRef.current = []
            pendingBytesRef.current = 0
            for (const item of queued) {
              handle.sendData(item.bytes)
            }
          }
          optsRef.current.onReady?.(info)
          if (optsRef.current.autoFocus && !coarse && !optsRef.current.readOnly) {
            try { xterm.focus() } catch {}
          }
          if (typeof window.requestAnimationFrame === 'function') {
            window.requestAnimationFrame(() => {
              if (!cancelled) fitNowRef.current?.()
            })
          }
        },
        onData(bytes) {
          if (cancelled) return
          const len = bytes.byteLength
          xterm.write(bytes, () => {
            if (!cancelled) handle.sendCredit(len)
          })
        },
        onSizeControl(info) {
          if (cancelled) return
          serverControlledRef.current = !info.leads
          if (info.cols > 0 && info.rows > 0 && (info.cols !== xterm.cols || info.rows !== xterm.rows)) {
            xterm.resize(info.cols, info.rows)
          }
          fitNowRef.current?.()
          optsRef.current.onSizeControl?.(info)
        },
        onResize(info) {
          if (cancelled) return
          if (info.cols > 0 && info.rows > 0 && (info.cols !== xterm.cols || info.rows !== xterm.rows)) {
            xterm.resize(info.cols, info.rows)
          }
          if (serverControlledRef.current) fitNowRef.current?.()
        },
        onClosed(reason) {
          if (cancelled) return
          attachedRef.current = false
          optsRef.current.onClosed?.(reason)
        },
        onError(error) {
          if (cancelled) return
          attachedRef.current = false
          optsRef.current.onError?.(error)
        },
      },
    )
    streamRef.current = handle

    return () => {
      cancelled = true
      attachedRef.current = false
      if (streamRef.current === handle) {
        streamRef.current = null
      }
      handle.detach()
    }
  }, [store, terminalAddr, observe, isReady, readyEpoch, restartSeq, retryKey, readOnly])

  React.useEffect(() => {
    if (!visible) return undefined
    if (typeof window.requestAnimationFrame !== 'function') {
      fitNowRef.current?.()
      return undefined
    }
    const id = window.requestAnimationFrame(() => fitNowRef.current?.())
    return () => window.cancelAnimationFrame(id)
  }, [visible])

  React.useEffect(() => {
    const xterm = termRef.current
    if (!xterm) return
    xterm.options.cursorBlink = !readOnly && !observe
    xterm.options.disableStdin = Boolean(readOnly || observe)
  }, [readOnly, observe])

  React.useLayoutEffect(() => {
    const xterm = termRef.current
    const host = hostRef.current
    const themeCtrl = themeCtrlRef.current
    if (!xterm || !host || !themeCtrl) return
    const colors = resolveBaseColors(host, isDark)
    themeCtrl.update(colors.bg, colors.fg, isDark)
    const stack = resolveFontStack(fontFamily)
    let needsFit = false
    if (xterm.options.fontFamily !== stack) {
      xterm.options.fontFamily = stack
      needsFit = true
    }
    if (xterm.options.fontSize !== fontSize) {
      xterm.options.fontSize = fontSize
      needsFit = true
    }
    if (needsFit) fitNowRef.current?.()
    if (!observe && !readOnly && attachedRef.current) {
      streamRef.current?.sendFacts({
        ...themeCtrl.display,
        cell: measureCell(xterm),
      })
    }
  }, [isDark, fontSize, fontFamily, observe, readOnly])

  return h('div', {
    ref: hostRef,
    className: 'hrd-xterm-host',
    'data-herdr-terminal': terminalAddr,
  }, h('div', {
    ref: mountRef,
    className: 'hrd-xterm-mount',
  }))
}
