import React from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { WebLinksAddon } from '@xterm/addon-web-links'
import { WebglAddon } from '@xterm/addon-webgl'

const h = React.createElement
const COMPOSITION_KEY_CODE = 229
const GESTURE_WINDOW_MS = 250
const INPUT_GESTURES = ['keydown', 'beforeinput', 'paste', 'compositionend', 'drop', 'mousedown', 'touchstart']
const FOCUS_REPORTS = new Set(['\x1b[I', '\x1b[O'])
const DEFAULT_FONT = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
const encoder = new TextEncoder()

function toHexChannel(n) {
  return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
}

function rgbStringToHex(raw, fallback) {
  if (typeof raw !== 'string') return fallback
  const trimmed = raw.trim()
  if (/^#[0-9a-f]{6}$/i.test(trimmed)) return trimmed.toLowerCase()
  const match = /rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(trimmed)
  if (!match) return fallback
  return `#${toHexChannel(Number(match[1]))}${toHexChannel(Number(match[2]))}${toHexChannel(Number(match[3]))}`
}

function resolvePalette(hostNode, isDark) {
  const style = hostNode ? window.getComputedStyle(hostNode) : null
  const bg = rgbStringToHex(style?.backgroundColor, isDark ? '#14161a' : '#ffffff')
  const fg = rgbStringToHex(style?.color, isDark ? '#e6e8ee' : '#1b1f24')
  const cursor = isDark ? '#7aa2f7' : '#2563eb'
  const selectionBackground = isDark ? 'rgba(122, 162, 247, 0.30)' : 'rgba(37, 99, 235, 0.20)'
  return {
    theme: {
      background: bg,
      foreground: fg,
      cursor,
      cursorAccent: bg,
      selectionBackground,
      black: isDark ? '#1e222a' : '#1b1f24',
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
    },
    display: { fg, bg, cursor },
  }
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

export function XtermSurface({
  store,
  terminalAddr,
  observe = false,
  resumed = false,
  autoFocus = false,
  fontSize = 13,
  isDark = true,
  onSizeControl,
  onClosed,
  onError,
  onReady,
}) {
  const hostRef = React.useRef(null)
  const termRef = React.useRef(null)
  const fitRef = React.useRef(null)
  const streamRef = React.useRef(null)
  const callbacksRef = React.useRef({ onSizeControl, onClosed, onError, onReady })
  callbacksRef.current = { onSizeControl, onClosed, onError, onReady }

  React.useEffect(() => {
    const host = hostRef.current
    if (!host || !store || !terminalAddr) return undefined
    let disposed = false
    let webglAddon = null
    let lastGestureAt = 0
    let serverControlledSize = false
    const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches
    const palette = resolvePalette(host, isDark)
    const xterm = new Terminal({
      fontFamily: DEFAULT_FONT,
      fontSize,
      lineHeight: 1.25,
      scrollback: 5000,
      cursorBlink: true,
      allowProposedApi: true,
      theme: palette.theme,
    })
    const fitAddon = new FitAddon()
    const linksAddon = new WebLinksAddon((event, uri) => {
      if (event && (event.metaKey || event.ctrlKey || coarse)) {
        window.open(uri, '_blank', 'noopener,noreferrer')
      }
    })
    xterm.loadAddon(fitAddon)
    xterm.loadAddon(linksAddon)
    xterm.open(host)
    if (!coarse) {
      try {
        webglAddon = new WebglAddon()
        webglAddon.onContextLoss(() => {
          try { webglAddon?.dispose() } catch {}
          webglAddon = null
        })
        xterm.loadAddon(webglAddon)
      } catch {
        webglAddon = null
      }
    }
    termRef.current = xterm
    fitRef.current = fitAddon
    try { fitAddon.fit() } catch {}

    const markGesture = () => { lastGestureAt = Date.now() }
    for (const evt of INPUT_GESTURES) {
      host.addEventListener(evt, markGesture, { capture: true, passive: true })
    }
    const imeDisposable = observeImeCommits(xterm, host)
    const dataDisposable = xterm.onData(data => {
      const handle = streamRef.current
      if (!handle || observe) return
      const bytes = encoder.encode(data)
      if (FOCUS_REPORTS.has(data)) {
        handle.sendAutomaticInput(bytes)
        return
      }
      const isHuman = Date.now() - lastGestureAt <= GESTURE_WINDOW_MS
      if (isHuman) handle.sendData(bytes)
      else handle.sendAutomaticInput(bytes)
    })
    const binDisposable = xterm.onBinary(data => {
      const handle = streamRef.current
      if (!handle || observe) return
      const bytes = new Uint8Array(data.length)
      for (let i = 0; i < data.length; i += 1) bytes[i] = data.charCodeAt(i) & 0xff
      handle.sendData(bytes)
    })

    const textarea = xterm.textarea
    const onFocus = () => {
      if (!observe) streamRef.current?.sendFocus(true)
    }
    const onBlur = () => {
      if (!observe) streamRef.current?.sendFocus(false)
    }
    if (textarea) {
      textarea.addEventListener('focus', onFocus)
      textarea.addEventListener('blur', onBlur)
    }

    const initialCols = Math.max(20, xterm.cols || 80)
    const initialRows = Math.max(5, xterm.rows || 24)
    const display = { ...palette.display, cell: measureCell(xterm) }

    const handle = store.attach(
      {
        terminal: terminalAddr,
        cols: initialCols,
        rows: initialRows,
        history: 4000,
        observe,
        resumed: Boolean(resumed || coarse),
        display,
      },
      {
        onReady(info) {
          if (disposed) return
          if (info.cols > 0 && info.rows > 0 && (info.cols !== xterm.cols || info.rows !== xterm.rows)) {
            xterm.resize(info.cols, info.rows)
          }
          callbacksRef.current.onReady?.(info)
          if (autoFocus && !coarse) {
            try { xterm.focus() } catch {}
          }
        },
        onData(bytes) {
          if (disposed) return
          const len = bytes.byteLength
          xterm.write(bytes, () => {
            if (!disposed) handle.sendCredit(len)
          })
        },
        onSizeControl(info) {
          if (disposed) return
          serverControlledSize = !info.leads
          if (info.cols > 0 && info.rows > 0 && (info.cols !== xterm.cols || info.rows !== xterm.rows)) {
            xterm.resize(info.cols, info.rows)
          }
          callbacksRef.current.onSizeControl?.(info)
        },
        onResize(info) {
          if (disposed) return
          if (info.cols > 0 && info.rows > 0 && (info.cols !== xterm.cols || info.rows !== xterm.rows)) {
            xterm.resize(info.cols, info.rows)
          }
        },
        onClosed(reason) {
          if (disposed) return
          callbacksRef.current.onClosed?.(reason)
        },
        onError(error) {
          if (disposed) return
          callbacksRef.current.onError?.(error)
        },
      },
    )
    streamRef.current = handle

    let resizeTimer = null
    const scheduleFit = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null
        if (disposed || !fitRef.current || !termRef.current) return
        const proposed = fitRef.current.proposeDimensions()
        if (!proposed || proposed.cols < 2 || proposed.rows < 1) return
        if (!observe && !serverControlledSize) {
          if (proposed.cols !== termRef.current.cols || proposed.rows !== termRef.current.rows) {
            termRef.current.resize(proposed.cols, proposed.rows)
          }
          streamRef.current?.sendResize(proposed.cols, proposed.rows)
        } else if (!observe) {
          const nextPalette = resolvePalette(host, isDark)
          streamRef.current?.sendFacts({
            ...nextPalette.display,
            cell: measureCell(termRef.current),
            size: { cols: proposed.cols, rows: proposed.rows },
          })
        }
      }, 60)
    }

    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(scheduleFit) : null
    if (observer) observer.observe(host)

    return () => {
      disposed = true
      if (resizeTimer !== null) window.clearTimeout(resizeTimer)
      observer?.disconnect()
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
      streamRef.current?.detach()
      streamRef.current = null
      try { webglAddon?.dispose() } catch {}
      webglAddon = null
      try { xterm.dispose() } catch {}
      termRef.current = null
      fitRef.current = null
    }
  }, [store, terminalAddr, observe, resumed, autoFocus])

  React.useEffect(() => {
    const xterm = termRef.current
    const host = hostRef.current
    if (!xterm || !host) return
    const nextPalette = resolvePalette(host, isDark)
    xterm.options.theme = nextPalette.theme
    if (xterm.options.fontSize !== fontSize) {
      xterm.options.fontSize = fontSize
      try { fitRef.current?.fit() } catch {}
    }
    if (!observe) {
      streamRef.current?.sendFacts({
        ...nextPalette.display,
        cell: measureCell(xterm),
      })
    }
  }, [isDark, fontSize, observe])

  return h('div', {
    ref: hostRef,
    className: 'hrd-xterm-host',
    'data-herdr-terminal': terminalAddr,
  })
}
