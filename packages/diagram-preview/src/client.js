window.__ModuleLoader__.load({
  id: 'dsh-diagram-preview',
  factory(require) {
    const React = require('react')
    let primitives = null
    try { primitives = require('@deepseek-ai/dsh-client-ui-primitives') } catch {}
    const h = React.createElement
    const slot = 'conversation.chat.markdown.fence'
    const ns = 'diagramPreview'
    const engines = { mermaid: 'mermaid', mmd: 'mermaid', dot: 'graphviz', graphviz: 'graphviz', echarts: 'echarts', svg: 'svg' }
    const titles = { mermaid: 'Mermaid', graphviz: 'Graphviz', echarts: 'ECharts', svg: 'SVG' }
    const ZOOM_MIN = 0.25
    const ZOOM_MAX = 4
    const ZOOM_STEP = 0.25
    const MAX_SVG_CACHE = 64
    const CODE_FOLD_THRESHOLD = 25
    const CODE_FOLD_PREVIEW_LINES = 12
    const JSON_LANGS = new Set(['json', 'jsonc'])
    const UI_LANGS = new Set(['dsh-ui', 'dsh-components'])
    const FRAMELESS_META_RE = /(?:^|[\s,;])(?:frameless|bare|minimal|no-?shell|chrome\s*[:=]\s*false|shell\s*[:=]\s*false)(?:$|[\s,;])/i
    const JSON_MAX_BYTES = 512 * 1024
    const JSON_CACHE_MAX = 32
    const jsonParseCache = new Map()
    const FOLD_SKIP_LANGS = new Set(['math', 'action-card', 'canvas-card', 'dsh-canvas', 'board-card', 'dsh-board', 'dsh-ui', 'dsh-components'])
    const TABLE_BR_HINT_RE = /<br\s*\/?>/i
    const TABLE_BR_TAG_RE = /^<br\s*\/?>$/i
    const TABLE_CONTAINER_TAGS = new Set(['div', 'blockquote', 'ul', 'ol', 'li', 'section'])
    const TABLE_SECTION_TAGS = new Set(['table', 'thead', 'tbody', 'tfoot', 'tr'])
    const TABLE_CELL_TAGS = new Set(['th', 'td'])
    const TABLE_BR_SKIP_TAGS = new Set(['code', 'pre', 'svg', 'math', 'script', 'style'])


    function resolveHostFont() {
      try {
        if (typeof document === 'undefined' || !document.body) return ''
        const v = getComputedStyle(document.body).getPropertyValue('--dsw-font-family').trim()
        if (v) return v
        return getComputedStyle(document.body).fontFamily || ''
      } catch {
        return ''
      }
    }

    function normalizeSvgString(raw) {
      if (typeof raw !== 'string') return ''
      const trimmed = raw.trim()
      if (!trimmed) return ''
      const patched = trimmed
        .replace(/&nbsp;/g, '&#160;')
        .replace(/<br\s*>/gi, '<br/>')
      if (typeof DOMParser === 'undefined' || typeof XMLSerializer === 'undefined') return patched
      try {
        const doc = new DOMParser().parseFromString(patched, 'image/svg+xml')
        if (doc.querySelector('parsererror')) return patched
        const root = doc.documentElement
        if (!root || root.localName.toLowerCase() !== 'svg') return patched
        if (!root.getAttribute('xmlns')) root.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
        const vb = root.getAttribute('viewBox')
        if (vb) {
          const parts = vb.trim().split(/[\s,]+/).map(Number)
          if (parts.length === 4 && parts[2] > 0 && parts[3] > 0 && parts.every(Number.isFinite)) {
            const curW = root.getAttribute('width')
            const curH = root.getAttribute('height')
            if (!curW || curW.endsWith('%')) root.setAttribute('width', String(Math.ceil(parts[2])))
            if (!curH || curH.endsWith('%')) root.setAttribute('height', String(Math.ceil(parts[3])))
            const st = root.getAttribute('style')
            if (st && /max-width\s*:/i.test(st)) {
              const cleaned = st.replace(/max-width\s*:[^;]+;?/gi, '').trim()
              if (cleaned) root.setAttribute('style', cleaned)
              else root.removeAttribute('style')
            }
          }
        }
        return new XMLSerializer().serializeToString(root)
      } catch {
        return patched
      }
    }

    const NAMED_RGB = {
      black: [0, 0, 0],
      white: [255, 255, 255],
      navy: [0, 0, 128],
      darkblue: [0, 0, 139],
      midnightblue: [25, 25, 112],
      darkgreen: [0, 100, 0],
      darkred: [139, 0, 0],
      maroon: [128, 0, 0],
      indigo: [75, 0, 130],
      darkslategray: [47, 79, 79],
      darkslategrey: [47, 79, 79],
      dimgray: [105, 105, 105],
      dimgrey: [105, 105, 105],
    }

    function parseCssColor(raw) {
      if (typeof raw !== 'string') return null
      const v = raw.trim().toLowerCase().replace(/\s*!important\s*$/, '')
      if (!v || v === 'none' || v === 'transparent' || v === 'inherit' || v === 'initial' || v === 'unset' || v === 'currentcolor' || v.startsWith('url(') || v.startsWith('var(')) {
        return null
      }
      if (Object.hasOwn(NAMED_RGB, v)) {
        const [r, g, b] = NAMED_RGB[v]
        return { r, g, b, a: 1 }
      }
      const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(v)
      if (hex) {
        const hHex = hex[1]
        if (hHex.length === 3 || hHex.length === 4) {
          const r = parseInt(hHex[0] + hHex[0], 16)
          const g = parseInt(hHex[1] + hHex[1], 16)
          const b = parseInt(hHex[2] + hHex[2], 16)
          const a = hHex.length === 4 ? parseInt(hHex[3] + hHex[3], 16) / 255 : 1
          return { r, g, b, a }
        }
        const r = parseInt(hHex.slice(0, 2), 16)
        const g = parseInt(hHex.slice(2, 4), 16)
        const b = parseInt(hHex.slice(4, 6), 16)
        const a = hHex.length === 8 ? parseInt(hHex.slice(6, 8), 16) / 255 : 1
        return { r, g, b, a }
      }
      const rgb = /^rgba?\(\s*([0-9.]+%?)\s*[,\s]\s*([0-9.]+%?)\s*[,\s]\s*([0-9.]+%?)(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/.exec(v)
      if (rgb) {
        const ch = s => (s.endsWith('%') ? (parseFloat(s) / 100) * 255 : parseFloat(s))
        const al = s => (!s ? 1 : s.endsWith('%') ? parseFloat(s) / 100 : parseFloat(s))
        const r = ch(rgb[1])
        const g = ch(rgb[2])
        const b = ch(rgb[3])
        const a = al(rgb[4])
        if ([r, g, b, a].every(Number.isFinite)) return { r, g, b, a }
      }
      const hsl = /^hsla?\(\s*([0-9.]+)(?:deg)?\s*[,\s]\s*([0-9.]+)%\s*[,\s]\s*([0-9.]+)%(?:\s*[,/]\s*([0-9.]+%?))?\s*\)$/.exec(v)
      if (hsl) {
        const hue = ((parseFloat(hsl[1]) % 360) + 360) % 360
        const sat = Math.max(0, Math.min(1, parseFloat(hsl[2]) / 100))
        const lit = Math.max(0, Math.min(1, parseFloat(hsl[3]) / 100))
        const al = !hsl[4] ? 1 : hsl[4].endsWith('%') ? parseFloat(hsl[4]) / 100 : parseFloat(hsl[4])
        if ([hue, sat, lit, al].every(Number.isFinite)) {
          const c = (1 - Math.abs(2 * lit - 1)) * sat
          const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
          const m = lit - c / 2
          const [r1, g1, b1] = hue < 60 ? [c, x, 0] : hue < 120 ? [x, c, 0] : hue < 180 ? [0, c, x] : hue < 240 ? [0, x, c] : hue < 300 ? [x, 0, c] : [c, 0, x]
          return { r: (r1 + m) * 255, g: (g1 + m) * 255, b: (b1 + m) * 255, a: al }
        }
      }
      return null
    }

    const colorLuma = c => 0.299 * c.r + 0.587 * c.g + 0.114 * c.b
    const isAdaptivePaint = raw => typeof raw === 'string' && /(?:currentcolor|var\(\s*--)/i.test(raw)
    const isTransparentPaint = raw => {
      if (typeof raw !== 'string') return true
      const v = raw.trim().toLowerCase().replace(/\s*!important\s*$/, '')
      if (!v || v === 'none' || v === 'transparent' || v === 'inherit' || v === 'initial' || v === 'unset') return true
      const c = parseCssColor(v)
      return c !== null && c.a <= 0.01
    }
    const isWhitePaint = raw => {
      const c = parseCssColor(raw)
      return c !== null && c.a >= 0.95 && c.r >= 252 && c.g >= 252 && c.b >= 252
    }
    const isDarkInkPaint = raw => {
      const c = parseCssColor(raw)
      return c !== null && c.a >= 0.45 && colorLuma(c) <= 56 && Math.max(c.r, c.g, c.b) <= 68
    }
    const isLightPaint = raw => {
      const c = parseCssColor(raw)
      return c !== null && c.a >= 0.45 && colorLuma(c) >= 165
    }

    function parseStyleDecls(text) {
      const map = {}
      if (typeof text !== 'string' || !text) return map
      for (const part of text.split(';')) {
        const colon = part.indexOf(':')
        if (colon <= 0) continue
        const prop = part.slice(0, colon).trim().toLowerCase()
        const val = part.slice(colon + 1).trim()
        if (prop && val) map[prop] = val
      }
      return map
    }

    function extractBackgroundPaint(decls) {
      const raw = (decls['background-color'] ?? decls.background ?? '').trim().replace(/\s*!important\s*$/i, '')
      if (!raw || /^(?:none|transparent|inherit|initial|unset)$/i.test(raw)) return ''
      if (/gradient\(/i.test(raw) || isAdaptivePaint(raw) || parseCssColor(raw) !== null || /^[a-z]+$/i.test(raw)) return raw
      const m = /(?:rgba?|hsla?)\([^)]*\)|#[0-9a-f]{3,8}\b/i.exec(raw)
      return m ? m[0] : ''
    }

    function parseSvgCssRules(root) {
      const rules = []
      const styles = root.querySelectorAll('style')
      for (const el of styles) {
        const css = (el.textContent || '').replace(/\/\*[\s\S]*?\*\//g, '')
        const re = /([^{}]+)\{([^{}]+)\}/g
        let m
        while ((m = re.exec(css)) !== null) {
          const selectors = m[1].split(',').map(s => s.trim()).filter(Boolean)
          const decls = parseStyleDecls(m[2])
          if (selectors.length && Object.keys(decls).length) rules.push({ selectors, decls })
        }
      }
      return rules
    }

    function selectorMatchesEl(sel, el) {
      if (typeof el.matches === 'function') {
        try {
          return el.matches(sel)
        } catch {}
      }
      const tag = el.localName.toLowerCase()
      const s = sel.trim().toLowerCase()
      if (s === tag) return true
      const id = el.getAttribute('id')
      if (id && (s === `#${id.toLowerCase()}` || s === `${tag}#${id.toLowerCase()}`)) return true
      const cls = (el.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).map(c => c.toLowerCase())
      for (const c of cls) {
        if (s === `.${c}` || s === `${tag}.${c}`) return true
      }
      return false
    }

    function styleDeclsForEl(el, rules) {
      const out = {}
      for (const rule of rules) {
        if (rule.selectors.some(sel => selectorMatchesEl(sel, el))) Object.assign(out, rule.decls)
      }
      Object.assign(out, parseStyleDecls(el.getAttribute('style') || ''))
      return out
    }

    function parseSvgLength(raw, ref) {
      if (typeof raw !== 'string') return NaN
      const s = raw.trim()
      if (!s) return NaN
      if (s.endsWith('%')) {
        const pct = parseFloat(s)
        return Number.isFinite(pct) && ref > 0 ? (pct / 100) * ref : NaN
      }
      const m = /^(-?[0-9.]+)(?:px|pt)?$/i.exec(s)
      if (!m) return NaN
      const val = parseFloat(m[1])
      return s.toLowerCase().endsWith('pt') ? val * (4 / 3) : val
    }

    function isFullCanvasRect(el, vb) {
      const wRaw = (el.getAttribute('width') || '').trim()
      const hRaw = (el.getAttribute('height') || '').trim()
      if (!wRaw || !hRaw) return false
      const wPct = wRaw.endsWith('%') ? parseFloat(wRaw) : NaN
      const hPct = hRaw.endsWith('%') ? parseFloat(hRaw) : NaN
      const w = parseSvgLength(wRaw, vb.w)
      const hPx = parseSvgLength(hRaw, vb.h)
      const coversW = (Number.isFinite(wPct) && wPct >= 85) || (vb.w > 0 && Number.isFinite(w) && w >= vb.w * 0.85)
      const coversH = (Number.isFinite(hPct) && hPct >= 85) || (vb.h > 0 && Number.isFinite(hPx) && hPx >= vb.h * 0.85)
      if (!coversW || !coversH) return false
      const x = parseSvgLength(el.getAttribute('x') || '0', vb.w)
      const y = parseSvgLength(el.getAttribute('y') || '0', vb.h)
      if (vb.w > 0 && Number.isFinite(x) && Math.abs(x - vb.x) > vb.w * 0.15) return false
      if (vb.h > 0 && Number.isFinite(y) && Math.abs(y - vb.y) > vb.h * 0.15) return false
      return true
    }

    const SVG_META_TAGS = new Set(['defs', 'style', 'title', 'desc', 'metadata', 'lineargradient', 'radialgradient', 'filter', 'clippath', 'mask'])
    const SVG_SHAPE_TAGS = new Set(['path', 'circle', 'ellipse', 'polygon', 'polyline', 'line', 'rect', 'text', 'tspan'])

    function isHiddenOpacity(el, decls, prop) {
      const o1 = decls.opacity ?? el.getAttribute('opacity')
      const o2 = decls[prop] ?? el.getAttribute(prop)
      if (o1 !== undefined && o1 !== null && parseFloat(o1) <= 0.01) return true
      if (o2 !== undefined && o2 !== null && parseFloat(o2) <= 0.01) return true
      return false
    }

    function svgNeedsPaper(svgText, engine) {
      if (engine !== 'svg' && engine !== 'graphviz') return false
      if (typeof svgText !== 'string' || !svgText.trim()) return engine === 'graphviz'
      if (typeof DOMParser === 'undefined') return engine === 'graphviz'
      try {
        const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml')
        if (doc.querySelector('parsererror')) return engine === 'graphviz'
        const root = doc.documentElement
        if (!root || root.localName.toLowerCase() !== 'svg') return engine === 'graphviz'
        const rules = parseSvgCssRules(root)
        const rootDecls = styleDeclsForEl(root, rules)
        const rootBg = extractBackgroundPaint(rootDecls)

        if (engine === 'graphviz') {
          if (rootBg && !isTransparentPaint(rootBg) && !isWhitePaint(rootBg)) return false
          const graphGroup = root.querySelector('g.graph, g#graph0') ?? root
          for (const child of graphGroup.children) {
            const tag = child.localName.toLowerCase()
            if (SVG_META_TAGS.has(tag)) continue
            if (tag === 'polygon' || tag === 'rect') {
              const decls = styleDeclsForEl(child, rules)
              const fill = decls.fill ?? child.getAttribute('fill') ?? ''
              if (fill && !isTransparentPaint(fill) && !isHiddenOpacity(child, decls, 'fill-opacity') && !isWhitePaint(fill)) {
                return false
              }
            }
            break
          }
          return true
        }

        if (rootBg && !isTransparentPaint(rootBg)) return false

        const vbAttr = root.getAttribute('viewBox')
        let vb = { x: 0, y: 0, w: 0, h: 0 }
        if (vbAttr) {
          const p = vbAttr.trim().split(/[\s,]+/).map(Number)
          if (p.length === 4 && p[2] > 0 && p[3] > 0 && p.every(Number.isFinite)) {
            vb = { x: p[0], y: p[1], w: p[2], h: p[3] }
          }
        }
        if (vb.w <= 0 || vb.h <= 0) {
          const rw = parseSvgLength(root.getAttribute('width') || '', 0)
          const rh = parseSvgLength(root.getAttribute('height') || '', 0)
          if (rw > 0 && rh > 0) vb = { x: 0, y: 0, w: rw, h: rh }
        }

        const bgCandidates = []
        let seenTop = 0
        for (const child of root.children) {
          const tag = child.localName.toLowerCase()
          if (SVG_META_TAGS.has(tag)) continue
          seenTop++
          if (tag === 'rect') bgCandidates.push(child)
          else if (tag === 'g' && seenTop === 1) {
            let seenInner = 0
            for (const sub of child.children) {
              const subTag = sub.localName.toLowerCase()
              if (SVG_META_TAGS.has(subTag)) continue
              seenInner++
              if (subTag === 'rect') bgCandidates.push(sub)
              if (seenInner >= 2) break
            }
          }
          if (seenTop >= 2) break
        }
        for (const rect of bgCandidates) {
          if (!isFullCanvasRect(rect, vb)) continue
          const decls = styleDeclsForEl(rect, rules)
          const fill = decls.fill ?? rect.getAttribute('fill') ?? ''
          if (fill && !isTransparentPaint(fill) && !isHiddenOpacity(rect, decls, 'fill-opacity')) {
            return false
          }
        }

        let hasDarkStroke = false
        let hasDarkInkFill = false
        let hasDarkRectFill = false
        let hasLight = false
        let hasAdaptive = false
        let hasExplicitPaint = false
        let hasShape = false

        const inspectPaint = (val, kind, tag) => {
          if (!val) return
          hasExplicitPaint = true
          if (isAdaptivePaint(val)) { hasAdaptive = true; return }
          if (isTransparentPaint(val)) return
          if (isLightPaint(val)) hasLight = true
          if (isDarkInkPaint(val)) {
            if (kind === 'stroke') hasDarkStroke = true
            else if (tag === 'rect') hasDarkRectFill = true
            else hasDarkInkFill = true
          }
        }

        const walk = el => {
          const tag = el.localName.toLowerCase()
          if (SVG_META_TAGS.has(tag)) return
          if (SVG_SHAPE_TAGS.has(tag)) hasShape = true
          const decls = styleDeclsForEl(el, rules)
          const fill = decls.fill ?? el.getAttribute('fill')
          const stroke = decls.stroke ?? el.getAttribute('stroke')
          const color = decls.color ?? el.getAttribute('color')
          if (color && isAdaptivePaint(color)) hasAdaptive = true
          if (fill && !isHiddenOpacity(el, decls, 'fill-opacity')) inspectPaint(fill, 'fill', tag)
          const sw = decls['stroke-width'] ?? el.getAttribute('stroke-width')
          if (stroke && !isHiddenOpacity(el, decls, 'stroke-opacity') && (sw === undefined || sw === null || parseFloat(sw) !== 0)) {
            inspectPaint(stroke, 'stroke', tag)
          }
          for (const child of el.children) walk(child)
        }
        walk(root)

        if (hasDarkStroke || hasDarkInkFill) return true
        if (hasDarkRectFill && !hasLight) return true
        if (hasAdaptive) return false
        if (!hasExplicitPaint && hasShape) return true
        return false
      } catch {
        return engine === 'graphviz'
      }
    }

    function copyTextFallback(text) {
      if (primitives?.writeClipboard) return primitives.writeClipboard(text)
      if (navigator.clipboard?.writeText) {
        return navigator.clipboard.writeText(text).then(() => true, () => false)
      }
      return Promise.resolve(false)
    }

    function renderPictureToPngBlob(picture, paper) {
      return new Promise((resolve, reject) => {
        const img = new Image()
        img.addEventListener('load', () => {
          const w = Math.max(1, img.naturalWidth || 800)
          const hPx = Math.max(1, img.naturalHeight || 600)
          const scale = Math.min(2, 4096 / Math.max(w, hPx))
          const canvas = document.createElement('canvas')
          canvas.width = Math.round(w * scale)
          canvas.height = Math.round(hPx * scale)
          const ctx2d = canvas.getContext('2d')
          if (!ctx2d) { reject(new Error('Canvas unavailable')); return }
          if (paper) {
            ctx2d.fillStyle = '#ffffff'
            ctx2d.fillRect(0, 0, canvas.width, canvas.height)
          }
          ctx2d.scale(scale, scale)
          ctx2d.drawImage(img, 0, 0, w, hPx)
          canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('PNG export failed'))), 'image/png')
        }, { once: true })
        img.addEventListener('error', () => reject(new Error('Image decode failed')), { once: true })
        img.src = picture
      })
    }

    function triggerDownload(blob, filename) {
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.append(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    }

    function WithTip({ label, disabled = false, side = 'top', children }) {
      const TooltipComp = primitives?.Tooltip
      if (TooltipComp && React.isValidElement(children)) {
        return h(TooltipComp, { label, disabled, side, portal: true }, children)
      }
      return children
    }

    function iconButton({ label, icon, onClick, disabled, tipDisabled = false, side = 'top', ...rest }) {
      const ButtonComp = primitives?.Button
      const buttonEl = ButtonComp
        ? h(ButtonComp, {
          variant: 'ghost',
          size: 'sm',
          className: 'dsh-diagram-icon-btn',
          icon,
          disabled,
          'aria-label': label,
          title: primitives?.Tooltip ? undefined : label,
          onClick,
          ...rest,
        })
        : h('button', {
          type: 'button',
          className: 'dsh-diagram-icon-btn',
          disabled,
          'aria-label': label,
          title: label,
          onClick,
          ...rest,
        }, icon)
      return h(WithTip, { label, disabled: tipDisabled, side }, buttonEl)
    }

    function renderToast(notice, onDone) {
      if (!notice) return null
      const ToastComp = primitives?.Toast
      if (ToastComp) {
        return h(ToastComp, {
          key: notice.id,
          text: notice.text,
          tone: notice.tone,
          icon: notice.tone === 'success' ? undefined : h(Glyph, { Comp: primitives?.IconWarningOutlineRegular, fallback: '!', size: 16 }),
          holdMs: 2200,
          onDone,
        })
      }
      return null
    }

    function countCodeLines(code) {
      if (typeof code !== 'string' || !code) return 0
      const end = code.endsWith('\n') ? code.length - 1 : code.length
      if (end <= 0) return 0
      let count = 1
      for (let i = 0; i < end; i++) {
        if (code.charCodeAt(i) === 10) count++
      }
      return count
    }

    function stripJsonc(raw) {
      let out = ''
      let i = 0
      let inStr = false
      let esc = false
      const n = raw.length
      while (i < n) {
        const ch = raw[i]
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
        if (ch === '/' && raw[i + 1] === '/') {
          i += 2
          while (i < n && raw[i] !== '\n') i++
          continue
        }
        if (ch === '/' && raw[i + 1] === '*') {
          i += 2
          while (i < n && !(raw[i] === '*' && raw[i + 1] === '/')) i++
          i += 2
          continue
        }
        out += ch
        i++
      }
      let clean = ''
      inStr = false
      esc = false
      const m = out.length
      for (let j = 0; j < m; j++) {
        const ch = out[j]
        if (inStr) {
          clean += ch
          if (esc) esc = false
          else if (ch === '\\') esc = true
          else if (ch === '"') inStr = false
          continue
        }
        if (ch === '"') {
          inStr = true
          clean += ch
          continue
        }
        if (ch === ',') {
          let k = j + 1
          while (k < m && /\s/.test(out[k])) k++
          if (out[k] === '}' || out[k] === ']') continue
        }
        clean += ch
      }
      return clean
    }

    function parseJsonFence(code, lang) {
      if (typeof code !== 'string' || !code || code.length > JSON_MAX_BYTES) return null
      const key = `${lang}\0${code}`
      if (jsonParseCache.has(key)) return jsonParseCache.get(key)
      let result = null
      try {
        const text = lang === 'jsonc' ? stripJsonc(code) : code
        const data = JSON.parse(text)
        if (data !== null && typeof data === 'object') {
          const isArr = Array.isArray(data)
          const count = isArr ? data.length : Object.keys(data).length
          if (count > 0) result = { data, kind: isArr ? 'array' : 'object', count }
        }
      } catch {
        result = null
      }
      if (jsonParseCache.size >= JSON_CACHE_MAX) {
        const oldest = jsonParseCache.keys().next().value
        if (oldest !== undefined) jsonParseCache.delete(oldest)
      }
      jsonParseCache.set(key, result)
      return result
    }

    function Glyph({ Comp, fallback, size = 14 }) {
      if (Comp) return h(Comp, { size, 'aria-hidden': 'true' })
      return h('span', { 'aria-hidden': 'true' }, fallback)
    }

    function LargePreview({ picture, svgText, engine, title, paper, natural, t, dismiss }) {
      const [mode, setMode] = React.useState('fit')
      const [scale, setScale] = React.useState(1)
      const [feedback, setFeedback] = React.useState(null)
      const [dragging, setDragging] = React.useState(false)
      const viewportRef = React.useRef(null)
      const dragRef = React.useRef(null)
      const toastSeqRef = React.useRef(0)
      const ModalComp = primitives?.Modal
      const ButtonComp = primitives?.Button
      const ZoomComp = primitives?.ZoomControls
      const ratio = natural.width > 0 && natural.height > 0 ? natural.width / natural.height : 1

      const showFeedback = React.useCallback((text, tone) => {
        setFeedback({ id: ++toastSeqRef.current, text, tone })
      }, [])
      const clearFeedback = React.useCallback(() => setFeedback(null), [])

      React.useEffect(() => {
        if (!feedback || primitives?.Toast) return undefined
        const timer = setTimeout(clearFeedback, 2500)
        return () => clearTimeout(timer)
      }, [feedback, clearFeedback])

      const applyZoom = React.useCallback(next => {
        const clamped = Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, next)) * 100) / 100
        setMode('scale')
        setScale(clamped)
      }, [])

      const resetFit = React.useCallback(() => {
        setMode('fit')
        setScale(1)
      }, [])

      React.useEffect(() => {
        const onKey = event => {
          if (event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.metaKey || event.ctrlKey || event.altKey) return
          const target = event.target
          if (target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select, [contenteditable="true"], .ProseMirror, .xterm'))) return
          const vp = viewportRef.current
          if (!vp || !vp.isConnected) return
          if (typeof primitives?.isBehindModal === 'function' && primitives.isBehindModal(vp)) return
          if (document.querySelector('[data-menu-popup], [role="menu"]')) return
          const ownModal = vp.closest('[role="dialog"][aria-modal="true"]')
          const modals = document.querySelectorAll('[role="dialog"][aria-modal="true"]')
          if (ownModal ? modals.length > 1 && modals[modals.length - 1] !== ownModal : modals.length > 0) return
          if (event.key === '+' || event.key === '=') {
            event.preventDefault()
            applyZoom((mode === 'fit' ? 1 : scale) + ZOOM_STEP)
          } else if (event.key === '-') {
            event.preventDefault()
            applyZoom((mode === 'fit' ? 1 : scale) - ZOOM_STEP)
          } else if (event.key === '0') {
            event.preventDefault()
            resetFit()
          }
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
      }, [applyZoom, resetFit, mode, scale])

      const copyPng = async () => {
        setFeedback(null)
        try {
          if (typeof ClipboardItem !== 'function' || !navigator.clipboard?.write) {
            throw new Error('Clipboard image unsupported')
          }
          const blob = await renderPictureToPngBlob(picture, paper)
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
          showFeedback(t('copiedImage'), 'success')
        } catch {
          showFeedback(t('copyFailed'))
        }
      }

      const downloadSvg = () => {
        if (!svgText) return
        triggerDownload(new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' }), `${engine}-diagram.svg`)
      }

      const downloadPng = async () => {
        setFeedback(null)
        try {
          const blob = await renderPictureToPngBlob(picture, paper)
          triggerDownload(blob, `${engine}-diagram.png`)
        } catch {
          showFeedback(t('copyFailed'))
        }
      }

      const onWheel = event => {
        if (!event.ctrlKey && !event.metaKey) return
        event.preventDefault()
        const delta = event.deltaY < 0 ? ZOOM_STEP : -ZOOM_STEP
        applyZoom((mode === 'fit' ? 1 : scale) + delta)
      }

      const onPointerDown = event => {
        if (event.button !== 0 || mode === 'fit') return
        const el = viewportRef.current
        if (!el) return
        if (el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight) return
        dragRef.current = { x: event.clientX, y: event.clientY, left: el.scrollLeft, top: el.scrollTop }
        setDragging(true)
        try { el.setPointerCapture(event.pointerId) } catch {}
      }

      const onPointerMove = event => {
        const drag = dragRef.current
        const el = viewportRef.current
        if (!drag || !el) return
        el.scrollLeft = drag.left - (event.clientX - drag.x)
        el.scrollTop = drag.top - (event.clientY - drag.y)
      }

      const endDrag = event => {
        if (!dragRef.current) return
        dragRef.current = null
        setDragging(false)
        try { viewportRef.current?.releasePointerCapture(event.pointerId) } catch {}
      }

      const imgStyle = mode === 'fit'
        ? { width: `min(calc(100cqw - 56px), calc((100cqh - 96px) * ${ratio}))` }
        : natural.width > 0
          ? { width: `${Math.round(natural.width * scale)}px` }
          : { width: `min(calc(${Math.round(scale * 100)}cqw - 56px), calc((${Math.round(scale * 100)}cqh - 96px) * ${ratio}))` }

      const actionBtn = (label, iconComp, fallback, onClick, shortLabel) => h(WithTip, { label, side: 'bottom' },
        ButtonComp
          ? h(ButtonComp, {
            variant: 'ghost',
            size: 'sm',
            icon: h(Glyph, { Comp: iconComp, fallback, size: 14 }),
            'aria-label': label,
            onClick,
          },
          h('span', { className: 'dsh-diagram-lightbox-btn-text' }, label),
          shortLabel ? h('span', { className: 'dsh-diagram-lightbox-btn-short', 'aria-hidden': 'true' }, shortLabel) : null)
          : h('button', { type: 'button', className: 'dsh-diagram-icon-btn', title: label, 'aria-label': label, onClick },
            h(Glyph, { Comp: iconComp, fallback, size: 14 }),
            shortLabel ? h('span', { className: 'dsh-diagram-lightbox-btn-short', 'aria-hidden': 'true' }, shortLabel) : null))

      const zoomLabels = React.useMemo(() => ({
        controls: t('zoom'),
        out: t('zoomOut'),
        into: t('zoomIn'),
        menu: t('zoom'),
        value: pct => `${Math.round(pct)}%`,
      }), [t])

      const zoomFit = React.useMemo(() => ({
        label: t('fit'),
        selected: mode === 'fit',
        onSelect: resetFit,
      }), [t, mode, resetFit])

      const noop = React.useCallback(() => {}, [])

      const content = h('div', { className: 'dsh-diagram-lightbox-shell' },
        h('div', { className: 'dsh-diagram-lightbox-bar' },
          h('h2', { className: 'dsh-diagram-lightbox-title', title }, title),
          h('div', { className: 'dsh-diagram-lightbox-tools' },
            actionBtn(t('copyImage'), primitives?.IconCopyOutlineRegular, 'PNG', copyPng),
            actionBtn(t('downloadPng'), primitives?.IconDownloadOutlineRegular, 'PNG', downloadPng, 'PNG'),
            svgText && actionBtn(t('downloadSvg'), primitives?.IconDownloadOutlineRegular, 'SVG', downloadSvg, 'SVG'),
            iconButton({
              label: t('close'),
              icon: h(Glyph, { Comp: primitives?.IconCloseOutlineRegular, fallback: '×', size: 16 }),
              side: 'bottom',
              onClick: dismiss,
            }))),
        h('div', { className: 'dsh-diagram-lightbox-stage' },
          h('div', {
            ref: viewportRef,
            className: 'dsh-diagram-viewport',
            'data-pannable': mode !== 'fit',
            'data-dragging': dragging,
            tabIndex: 0,
            role: 'region',
            'aria-label': `${title} · ${t('enlarge')}`,
            onWheel,
            onPointerDown,
            onPointerMove,
            onPointerUp: endDrag,
            onPointerCancel: endDrag,
          },
          h('div', { className: 'dsh-diagram-sheet' },
            h('div', { className: 'dsh-diagram-sheet-frame', 'data-paper': paper },
              h('img', { src: picture, alt: title, style: imgStyle, draggable: false })))),
          ZoomComp
            ? h(ZoomComp, {
              zoom: scale,
              fit: zoomFit,
              labels: zoomLabels,
              visible: true,
              onZoom: applyZoom,
              onActiveChange: noop,
            })
            : h('div', { className: 'dsh-diagram-zoom-fallback', role: 'toolbar', 'aria-label': t('zoom') },
              h('button', { type: 'button', className: 'dsh-diagram-icon-btn', 'aria-label': t('zoomOut'), onClick: () => applyZoom((mode === 'fit' ? 1 : scale) - ZOOM_STEP) }, '−'),
              h('button', { type: 'button', className: 'dsh-diagram-seg-btn', onClick: resetFit }, mode === 'fit' ? t('fit') : `${Math.round(scale * 100)}%`),
              h('button', { type: 'button', className: 'dsh-diagram-icon-btn', 'aria-label': t('zoomIn'), onClick: () => applyZoom((mode === 'fit' ? 1 : scale) + ZOOM_STEP) }, '+'))))

      const toastEl = renderToast(feedback, clearFeedback)
      if (ModalComp) {
        return h(React.Fragment, null,
          h(ModalComp, {
            open: true,
            headless: true,
            title: `${title} · ${t('enlarge')}`,
            rootClassName: 'dsh-diagram-lightbox-root',
            className: 'dsh-diagram-lightbox',
            onClose: dismiss,
          }, content),
          toastEl)
      }
      return h(React.Fragment, null, content, toastEl)
    }

    function startFrame() {
      const nonce = document.currentScript.nonce
      const normalizeSvg = raw => {
        if (typeof raw !== 'string') return ''
        const patched = raw.trim()
          .replace(/&nbsp;/g, '&#160;')
          .replace(/<br\s*>/gi, '<br/>')
        try {
          const doc = new DOMParser().parseFromString(patched, 'image/svg+xml')
          if (doc.querySelector('parsererror')) return patched
          const root = doc.documentElement
          if (!root || root.localName.toLowerCase() !== 'svg') return patched
          if (!root.getAttribute('xmlns')) root.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
          const vb = root.getAttribute('viewBox')
          if (vb) {
            const parts = vb.trim().split(/[\s,]+/).map(Number)
            if (parts.length === 4 && parts[2] > 0 && parts[3] > 0 && parts.every(Number.isFinite)) {
              const curW = root.getAttribute('width')
              const curH = root.getAttribute('height')
              if (!curW || curW.endsWith('%')) root.setAttribute('width', String(Math.ceil(parts[2])))
              if (!curH || curH.endsWith('%')) root.setAttribute('height', String(Math.ceil(parts[3])))
              const st = root.getAttribute('style')
              if (st && /max-width\s*:/i.test(st)) {
                const cleaned = st.replace(/max-width\s*:[^;]+;?/gi, '').trim()
                if (cleaned) root.setAttribute('style', cleaned)
                else root.removeAttribute('style')
              }
            }
          }
          return new XMLSerializer().serializeToString(root)
        } catch {
          return patched
        }
      }
      const mermaidPalette = (scheme, font) => {
        const fontFamily = font || '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
        if (scheme === 'dark') {
          return {
            darkMode: true,
            background: '#1b1b1c',
            fontFamily,
            fontSize: '13px',
            primaryColor: '#2c2c2e',
            primaryTextColor: '#f9fafb',
            primaryBorderColor: '#43454a',
            secondaryColor: '#283142',
            secondaryTextColor: '#f9fafb',
            secondaryBorderColor: '#4868b2',
            tertiaryColor: '#232324',
            tertiaryTextColor: '#cfd3d6',
            tertiaryBorderColor: '#353638',
            lineColor: '#81858c',
            textColor: '#f9fafb',
            mainBkg: '#2c2c2e',
            nodeBorder: '#43454a',
            clusterBkg: '#232324',
            clusterBorder: '#353638',
            edgeLabelBackground: '#1b1b1c',
            titleColor: '#f9fafb',
            actorBkg: '#2c2c2e',
            actorBorder: '#43454a',
            actorTextColor: '#f9fafb',
            actorLineColor: '#43454a',
            signalColor: '#adb2b8',
            signalTextColor: '#f9fafb',
            labelBoxBkgColor: '#232324',
            labelBoxBorderColor: '#43454a',
            labelTextColor: '#f9fafb',
            loopTextColor: '#cfd3d6',
            activationBkgColor: '#34415b',
            activationBorderColor: '#7aaaff',
            noteBkgColor: '#27241f',
            noteBorderColor: '#dd8629',
            noteTextColor: '#f9fafb',
            pie1: '#7aaaff',
            pie2: '#a78bfa',
            pie3: '#4ed17e',
            pie4: '#f7ad31',
            pie5: '#f25a5a',
            pie6: '#60a5fa',
            pie7: '#adb2b8',
          }
        }
        return {
          darkMode: false,
          background: '#f9fafb',
          fontFamily,
          fontSize: '13px',
          primaryColor: '#ffffff',
          primaryTextColor: '#0f1115',
          primaryBorderColor: '#cad2db',
          secondaryColor: '#edf3fe',
          secondaryTextColor: '#0f1115',
          secondaryBorderColor: '#b7c8fe',
          tertiaryColor: '#f1f3f5',
          tertiaryTextColor: '#61666b',
          tertiaryBorderColor: '#e1e5ee',
          lineColor: '#81858c',
          textColor: '#0f1115',
          mainBkg: '#ffffff',
          nodeBorder: '#cad2db',
          clusterBkg: '#f1f3f5',
          clusterBorder: '#cfd3d6',
          edgeLabelBackground: '#f9fafb',
          titleColor: '#0f1115',
          actorBkg: '#ffffff',
          actorBorder: '#cad2db',
          actorTextColor: '#0f1115',
          actorLineColor: '#cfd3d6',
          signalColor: '#61666b',
          signalTextColor: '#0f1115',
          labelBoxBkgColor: '#f1f3f5',
          labelBoxBorderColor: '#cad2db',
          labelTextColor: '#0f1115',
          loopTextColor: '#61666b',
          activationBkgColor: '#e4edfd',
          activationBorderColor: '#4176e6',
          noteBkgColor: '#fef5e7',
          noteBorderColor: '#f7ad31',
          noteTextColor: '#0f1115',
          pie1: '#4176e6',
          pie2: '#7c3aed',
          pie3: '#22c55e',
          pie4: '#f59e0b',
          pie5: '#ef4444',
          pie6: '#3b82f6',
          pie7: '#61666b',
        }
      }
      window.addEventListener('message', function init(event) {
        if (event.source !== window.parent || !event.ports[0]) return
        window.removeEventListener('message', init)
        const port = event.ports[0]
        const { library, engine } = event.data
        let vizPromise = null
        let lastConfigKey = null
        try {
          const script = document.createElement('script')
          script.nonce = nonce
          script.textContent = library
          document.head.append(script)
          port.postMessage({ ready: true })
        } catch (err) {
          port.postMessage({ ready: false, error: String(err?.message || err).slice(0, 360) })
          port.close()
          return
        }
        port.addEventListener('message', async ({ data }) => {
          const { id, code, scheme, font } = data
          try {
            let svg
            if (engine === 'mermaid') {
              const configKey = `${scheme}\0${font || ''}`
              if (lastConfigKey !== configKey) {
                window.mermaid.initialize({
                  startOnLoad: false,
                  securityLevel: 'strict',
                  htmlLabels: false,
                  suppressErrorRendering: true,
                  theme: 'base',
                  themeVariables: mermaidPalette(scheme, font),
                  flowchart: { useMaxWidth: true, padding: 16, nodeSpacing: 56, rankSpacing: 60, curve: 'basis' },
                  sequence: { useMaxWidth: true, actorMargin: 56, boxMargin: 12, messageMargin: 38 },
                  themeCSS: '.node rect,.node polygon{rx:8px;ry:8px}.cluster rect{rx:10px;ry:10px}.edgePath .path{stroke-width:1.5px}',
                })
                lastConfigKey = configKey
              }
              const renderId = `diagram-${id}`
              try {
                svg = (await window.mermaid.render(renderId, code, document.body)).svg
              } finally {
                document.getElementById(renderId)?.remove()
                document.getElementById(`d${renderId}`)?.remove()
              }
            } else if (engine === 'graphviz') {
              if (!vizPromise) vizPromise = window.Viz.instance()
              const viz = await vizPromise
              svg = viz.renderString(code, { format: 'svg' })
            } else {
              const option = JSON.parse(code)
              if (!option || typeof option !== 'object' || Array.isArray(option) || !('series' in option || 'baseOption' in option)) {
                throw new Error('Expected an ECharts option object with series or baseOption')
              }
              const chart = window.echarts.init(null, scheme === 'dark' ? 'dark' : undefined,
                { renderer: 'svg', ssr: true, width: 760, height: 420 })
              try {
                chart.setOption({ backgroundColor: 'transparent', ...option, animation: false })
                svg = chart.renderToSVGString()
              } finally { chart.dispose() }
            }
            port.postMessage({ id, svg: normalizeSvg(svg) })
          } catch (err) {
            port.postMessage({ id, error: String(err?.message || err).slice(0, 360) })
          }
        })
        port.start()
      })
    }

    function createRendererPool() {
      const svgCache = new Map()
      const workers = new Map()
      const libraryPromises = new Map()
      let host = null
      let nextJobId = 1
      let disposed = false

      const getHost = () => {
        if (host?.isConnected) return host
        host = document.createElement('div')
        host.className = 'dsh-diagram-stage'
        host.setAttribute('aria-hidden', 'true')
        document.body.append(host)
        return host
      }

      const getCached = key => {
        const value = svgCache.get(key)
        if (value === undefined) return undefined
        svgCache.delete(key)
        svgCache.set(key, value)
        return value
      }

      const setCached = (key, value) => {
        svgCache.delete(key)
        svgCache.set(key, value)
        if (svgCache.size > MAX_SVG_CACHE) {
          const oldest = svgCache.keys().next().value
          if (oldest !== undefined) svgCache.delete(oldest)
        }
      }

      const loadLibrary = engine => {
        let promise = libraryPromises.get(engine)
        if (!promise) {
          promise = require.async(`./client.${engine}.js`).catch(err => {
            libraryPromises.delete(engine)
            throw err
          })
          libraryPromises.set(engine, promise)
        }
        return promise
      }

      const destroyWorker = engine => {
        const worker = workers.get(engine)
        if (!worker) return
        workers.delete(engine)
        worker.destroyed = true
        worker.port1?.close()
        worker.port2?.close()
        worker.frame?.remove()
      }

      const createWorker = async (engine, timeoutText, entry) => {
        const library = await loadLibrary(engine)
        if (disposed || entry.destroyed) throw new Error(timeoutText)
        const frame = document.createElement('iframe')
        frame.sandbox = 'allow-scripts'
        frame.tabIndex = -1
        frame.setAttribute('aria-hidden', 'true')
        const nonce = Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('')
        const policy = `default-src 'none'; script-src 'nonce-${nonce}' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'`
        frame.srcdoc = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><body><script nonce="${nonce}">(${startFrame.toString()})();</script>`
        const { port1, port2 } = new MessageChannel()
        const worker = { frame, port1, port2 }
        await new Promise((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error(timeoutText)), 20_000)
          const onReady = ({ data }) => {
            clearTimeout(timer)
            if (disposed || entry.destroyed) reject(new Error(timeoutText))
            else if (data?.ready) resolve()
            else reject(new Error(data?.error || 'Renderer failed to initialize'))
          }
          port1.addEventListener('message', onReady, { once: true })
          port1.start()
          // external: sandboxed srcdoc iframe has opaque origin, so transfer a private MessagePort with '*'
          frame.addEventListener('load', () => {
            if (disposed || entry.destroyed) { clearTimeout(timer); reject(new Error(timeoutText)); return }
            try { frame.contentWindow.postMessage({ engine, library }, '*', [port2]) }
            catch (err) { clearTimeout(timer); reject(err) }
          }, { once: true })
          getHost().append(frame)
        }).catch(err => {
          port1.close()
          port2.close()
          frame.remove()
          throw err
        })
        return worker
      }

      const getWorker = (engine, timeoutText) => {
        let entry = workers.get(engine)
        if (!entry || entry.destroyed) {
          entry = { frame: null, port1: null, port2: null, pending: null, queue: Promise.resolve(), destroyed: false }
          workers.set(engine, entry)
          entry.pending = createWorker(engine, timeoutText, entry).then(w => {
            if (disposed || entry.destroyed || workers.get(engine) !== entry) {
              w.port1.close()
              w.port2.close()
              w.frame.remove()
              throw new Error(timeoutText)
            }
            entry.frame = w.frame
            entry.port1 = w.port1
            entry.port2 = w.port2
            entry.pending = null
            return entry
          }).catch(err => {
            if (workers.get(engine) === entry) workers.delete(engine)
            throw err
          })
        }
        return entry
      }

      const render = (engine, code, scheme, font, signal, timeoutText) => {
        const cacheKey = `${engine}\0${scheme}\0${font}\0${code}`
        const cached = getCached(cacheKey)
        if (cached !== undefined) return Promise.resolve(cached)
        const entry = getWorker(engine, timeoutText)
        const run = async () => {
          if (signal.aborted) throw signal.reason
          const worker = entry.pending ? await entry.pending : entry
          if (worker.destroyed) throw new Error(timeoutText)
          if (signal.aborted) throw signal.reason
          const id = nextJobId++
          return await new Promise((resolve, reject) => {
            const cleanup = () => {
              clearTimeout(timer)
              signal.removeEventListener('abort', onAbort)
              worker.port1.removeEventListener('message', onMessage)
            }
            const onAbort = () => {
              cleanup()
              reject(signal.reason)
            }
            const onMessage = ({ data }) => {
              if (data?.id !== id) return
              cleanup()
              if (typeof data.svg === 'string' && data.svg) {
                setCached(cacheKey, data.svg)
                resolve(data.svg)
              } else {
                reject(new Error(data?.error || 'Renderer failed'))
              }
            }
            const timer = setTimeout(() => {
              cleanup()
              destroyWorker(engine)
              reject(new Error(timeoutText))
            }, 20_000)
            signal.addEventListener('abort', onAbort, { once: true })
            worker.port1.addEventListener('message', onMessage)
            try {
              worker.port1.postMessage({ id, code, scheme, font })
            } catch (err) {
              cleanup()
              destroyWorker(engine)
              reject(err)
            }
          })
        }
        const job = entry.queue.then(run, run)
        entry.queue = job.catch(() => {})
        return job
      }

      const dispose = () => {
        disposed = true
        for (const engine of workers.keys()) destroyWorker(engine)
        workers.clear()
        svgCache.clear()
        host?.remove()
        host = null
      }

      return { getCached, render, dispose }
    }

    function cloneWithChildren(node, nextChildren) {
      if (Array.isArray(nextChildren) && nextChildren.length > 0) {
        return React.cloneElement(node, undefined, ...nextChildren)
      }
      return React.cloneElement(node, undefined, nextChildren)
    }

    function mapArray(list, fn) {
      let changed = false
      let out = null
      for (let i = 0; i < list.length; i += 1) {
        const item = list[i]
        const next = fn(item, i)
        if (next !== item && !changed) {
          changed = true
          out = list.slice(0, i)
        }
        if (changed) out.push(next)
      }
      return changed ? out : list
    }

    function transformTableCellChildren(node, cellCache, keyHint) {
      if (typeof node === 'string') {
        if (!TABLE_BR_TAG_RE.test(node)) return node
        return h(React.Fragment, keyHint !== undefined ? { key: keyHint } : null, h('br'), '\n')
      }
      if (Array.isArray(node)) {
        return mapArray(node, (item, i) => transformTableCellChildren(item, cellCache, `dsh-tbr-${i}`))
      }
      if (!React.isValidElement(node)) return node
      if (typeof node.type === 'string' && TABLE_BR_SKIP_TAGS.has(node.type)) return node
      if (node.props?.dangerouslySetInnerHTML != null || node.props?.children == null) return node
      if (cellCache.has(node)) return cellCache.get(node)
      const nextChildren = transformTableCellChildren(node.props.children, cellCache)
      const next = nextChildren === node.props.children ? node : cloneWithChildren(node, nextChildren)
      cellCache.set(node, next)
      return next
    }

    function transformTableSection(node, tableCache, cellCache) {
      if (Array.isArray(node)) {
        return mapArray(node, item => transformTableSection(item, tableCache, cellCache))
      }
      if (!React.isValidElement(node) || node.props?.children == null) return node
      if (tableCache.has(node)) return tableCache.get(node)
      let next = node
      if (typeof node.type === 'string' && TABLE_CELL_TAGS.has(node.type)) {
        const nextChildren = transformTableCellChildren(node.props.children, cellCache)
        if (nextChildren !== node.props.children) next = cloneWithChildren(node, nextChildren)
      } else if (node.type === React.Fragment || (typeof node.type === 'string' && TABLE_SECTION_TAGS.has(node.type))) {
        const nextChildren = transformTableSection(node.props.children, tableCache, cellCache)
        if (nextChildren !== node.props.children) next = cloneWithChildren(node, nextChildren)
      }
      tableCache.set(node, next)
      return next
    }

    function transformMarkdownBlock(node, blockCache, tableCache, cellCache) {
      if (Array.isArray(node)) {
        if (blockCache.has(node)) return blockCache.get(node)
        const result = mapArray(node, item => transformMarkdownBlock(item, blockCache, tableCache, cellCache))
        blockCache.set(node, result)
        return result
      }
      if (!React.isValidElement(node) || node.props?.children == null) return node
      if (blockCache.has(node)) return blockCache.get(node)
      let next = node
      if (node.type === 'table') {
        next = transformTableSection(node, tableCache, cellCache)
      } else if (node.type === React.Fragment || (typeof node.type === 'string' && TABLE_CONTAINER_TAGS.has(node.type))) {
        const nextChildren = transformMarkdownBlock(node.props.children, blockCache, tableCache, cellCache)
        if (nextChildren !== node.props.children) next = cloneWithChildren(node, nextChildren)
      }
      blockCache.set(node, next)
      return next
    }

    function installMarkdownTableBr(targetPrimitives) {
      const MarkdownText = targetPrimitives?.MarkdownText
      if (!MarkdownText || typeof MarkdownText !== 'object' || typeof MarkdownText.type !== 'function') return undefined
      const descriptor = Object.getOwnPropertyDescriptor(MarkdownText, 'type')
      if (descriptor && !descriptor.writable && !descriptor.set) return undefined
      const original = MarkdownText.type
      if (original.__dshTableBrPatched) return undefined
      const blockCache = new WeakMap()
      const tableCache = new WeakMap()
      const cellCache = new WeakMap()
      function PatchedMarkdownText(...args) {
        const props = args[0]
        const root = original.apply(this, args)
        if (props?.omitHtml) return root
        if (typeof props?.text === 'string' && (!props.text.includes('|') || !TABLE_BR_HINT_RE.test(props.text))) return root
        if (!React.isValidElement(root) || root.props?.children == null) return root
        const nextChildren = transformMarkdownBlock(root.props.children, blockCache, tableCache, cellCache)
        return nextChildren === root.props.children ? root : cloneWithChildren(root, nextChildren)
      }
      PatchedMarkdownText.__dshTableBrPatched = true
      if (original.displayName || original.name) {
        PatchedMarkdownText.displayName = original.displayName || original.name
      }
      MarkdownText.type = PatchedMarkdownText
      return () => {
        if (MarkdownText.type === PatchedMarkdownText) {
          MarkdownText.type = original
        }
      }
    }

    return {
      inject: ['slots', 'locale', 'theme'],
      apply(ctx) {
        ctx.effect(() => {
          if (typeof document === 'undefined') return undefined
          const syncHidden = () => {
            if (document.hidden) document.documentElement?.setAttribute?.('data-dsh-diagram-hidden', ''); else document.documentElement?.removeAttribute?.('data-dsh-diagram-hidden')
          }
          syncHidden()
          document.addEventListener('visibilitychange', syncHidden)
          return () => {
            document.removeEventListener('visibilitychange', syncHidden)
            document.documentElement?.removeAttribute('data-dsh-diagram-hidden')
          }
        }, 'diagram-preview: visibility')
        ctx.effect(() => ctx.locale.register(ns, {
          en: {
            preview: 'Preview',
            code: 'Code',
            loading: 'Rendering diagram…',
            failed: 'Preview unavailable.',
            timeout: 'Renderer timed out.',
            invalid: 'Invalid SVG image.',
            retry: 'Retry',
            copyCode: 'Copy code',
            copiedCode: 'Copied',
            export: 'Export',
            enlarge: 'View larger',
            zoom: 'Zoom',
            zoomIn: 'Zoom in',
            zoomOut: 'Zoom out',
            fit: 'Fit to window',
            close: 'Close',
            copyImage: 'Copy PNG',
            copiedImage: 'PNG copied',
            copyFailed: 'Export failed',
            downloadSvg: 'Download SVG',
            downloadPng: 'Download PNG',
            expandCode: 'Show {n} more lines',
            collapseCode: 'Collapse code',
            tree: 'Tree',
            jsonInspect: 'Inspect JSON',
            jsonArray: '{n} items',
            jsonObject: '{n} keys',
            copyValue: 'Copy value',
            copyJson: 'Copy JSON',
            copyPath: 'Copy path',
            copyPrettyJson: 'Copy formatted JSON',
            copyCompactJson: 'Copy compact JSON',
            copyFailedSimple: 'Copy failed',
            collapseNode: 'Collapse node',
            expandNode: 'Expand node',
            uiPreview: 'Component view',
            uiWrap: 'Wrap lines',
            uiUnwrap: 'Unwrap lines',
          },
          zh: {
            preview: '预览',
            code: '代码',
            loading: '正在渲染图表…',
            failed: '无法预览图表。',
            timeout: '渲染超时。',
            invalid: '无效的 SVG 图像。',
            retry: '重试',
            copyCode: '复制代码',
            copiedCode: '已复制',
            export: '导出',
            enlarge: '查看大图',
            zoom: '缩放',
            zoomIn: '放大',
            zoomOut: '缩小',
            fit: '适应窗口',
            close: '关闭',
            copyImage: '复制 PNG',
            copiedImage: '已复制 PNG',
            copyFailed: '导出失败',
            downloadSvg: '下载 SVG',
            downloadPng: '下载 PNG',
            expandCode: '展开其余 {n} 行',
            collapseCode: '收起代码',
            tree: '树视图',
            jsonInspect: '检查 JSON',
            jsonArray: '{n} 项',
            jsonObject: '{n} 键',
            copyValue: '复制值',
            copyJson: '复制 JSON',
            copyPath: '复制路径',
            copyPrettyJson: '复制格式化 JSON',
            copyCompactJson: '复制压缩 JSON',
            copyFailedSimple: '复制失败',
            collapseNode: '收起节点',
            expandNode: '展开节点',
            uiPreview: '组件视图',
            uiWrap: '自动换行',
            uiUnwrap: '取消换行',
          },
        }))
        const pool = createRendererPool()
        ctx.effect(() => () => pool.dispose(), 'diagram-preview: renderer pool')
        const sidebarRightRef = { current: null }
        ctx.inject?.(['sidebarRight'], scope => {
          sidebarRightRef.current = scope.sidebarRight
          scope.effect(() => () => {
            if (sidebarRightRef.current === scope.sidebarRight) sidebarRightRef.current = null
          }, 'diagram-preview: sidebarRight')
        })

        let uiModule = null
        let uiPromise = null
        const uiWaiters = new Set()
        const loadUiModule = () => {
          if (uiModule) return Promise.resolve(uiModule)
          if (typeof require.syncChunk === 'function') {
            const sync = require.syncChunk('./client.ui.js')
            if (sync) {
              uiModule = sync
              return Promise.resolve(uiModule)
            }
          }
          if (!uiPromise && typeof require.async === 'function') {
            uiPromise = require.async('./client.ui.js').then(mod => {
              uiModule = mod
              for (const fn of uiWaiters) fn()
              return mod
            }, () => {
              uiPromise = null
              return null
            })
          }
          return uiPromise
        }
        const useUiModule = active => {
          const [, bump] = React.useState(0)
          React.useEffect(() => {
            if (!active || uiModule) return undefined
            const onReady = () => bump(n => n + 1)
            uiWaiters.add(onReady)
            void loadUiModule()
            return () => { uiWaiters.delete(onReady) }
          }, [active])
          if (!uiModule && active && typeof require.syncChunk === 'function') {
            uiModule = require.syncChunk('./client.ui.js') ?? null
          }
          return uiModule
        }

        const encodeSeg = s => encodeURIComponent(s).replace(/%3A/gi, ':')
        const openSessionFile = (sessionId, cwd, target, opts) => {
          const sr = sidebarRightRef.current
          if (!sr || typeof sr.openResource !== 'function' || typeof target !== 'string') return false
          const clean = target.trim()
          if (!clean) return false
          const isAbs = clean.startsWith('/') || /^[a-zA-Z]:[\\/]/.test(clean)
          const resolved = isAbs ? clean : (cwd ? `${String(cwd).replace(/[\\/]+$/, '')}/${clean.replace(/^\.\//, '')}` : '')
          if (!resolved || !sessionId) return false
          const addr = `dsh-resource://file/session/${encodeSeg(sessionId)}/${resolved.replace(/\\/g, '/').split('/').map(encodeSeg).join('/')}`
          const openOpts = {}
          if (opts?.destination === 'sidebar' || opts?.destination === 'float') openOpts.destination = opts.destination
          if (Number.isInteger(opts?.line)) {
            openOpts.params = { line: opts.line, ...(Number.isInteger(opts?.column) ? { column: opts.column } : {}) }
          }
          sr.openResource(addr, Object.keys(openOpts).length ? openOpts : undefined)
          return true
        }
        ctx.effect(() => installMarkdownTableBr(primitives), 'diagram-preview: markdown table br')
        const themeSource = {
          getSnapshot: () => ctx.theme.getTheme(),
          subscribe: listener => ctx.on('theme/change', listener),
        }
        const toDataUrl = svg => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

        function diagramCodePath(lang, engine) {
          const key = typeof lang === 'string' ? lang.trim().toLowerCase() : ''
          if (engine === 'svg' || key === 'svg') return 'diagram.svg'
          if (engine === 'echarts' || key === 'echarts' || key === 'json') return 'diagram.json'
          if (key === 'jsonc' || key === 'json5') return 'diagram.jsonc'
          if (key === 'yaml' || key === 'yml') return 'diagram.yaml'
          if (key === 'dot' || engine === 'graphviz') return 'diagram.dot'
          return `diagram.${key || engine || 'txt'}`
        }

        function CodeViewerBox({ renderFactorySlot, code, path, fallback }) {
          const [failed, setFailed] = React.useState(false)
          const onLoadFailure = React.useCallback(() => setFailed(true), [])
          if (failed || typeof renderFactorySlot !== 'function' || typeof code !== 'string') {
            return h('div', { className: 'dsh-diagram-code' }, fallback)
          }
          return h('div', { className: 'dsh-diagram-code' },
            renderFactorySlot('code.viewer', {
              code,
              path,
              wrap: true,
              partial: false,
              onLoadFailure,
            }, { fallback }))
        }

        function Diagram({ lang, code, children, renderFactorySlot, t, scheme, themeRevision, reserveHeight }) {
          const engine = engines[lang]
          const reserve = reserveHeight > 0 ? Math.min(440, Math.max(112, Math.round(reserveHeight))) : undefined
          const [loaded, setLoaded] = React.useState(false)
          const font = React.useMemo(() => resolveHostFont(), [scheme, themeRevision])
          const [source, setSource] = React.useState(false)
          const [openNatural, setOpenNatural] = React.useState(null)
          const [exportOpen, setExportOpen] = React.useState(false)
          const [copiedCode, setCopiedCode] = React.useState(false)
          const [toast, setToast] = React.useState(null)
          const toastSeqRef = React.useRef(0)
          const image = React.useRef(null)
          const [svgText, setSvgText] = React.useState(() => {
            if (engine === 'svg') return normalizeSvgString(code)
            return pool.getCached(`${engine}\0${scheme}\0${font}\0${code}`) ?? ''
          })
          const picture = svgText ? toDataUrl(svgText) : ''
          const [error, setError] = React.useState('')
          const [attempt, retry] = React.useReducer(n => n + 1, 0)

          React.useEffect(() => {
            setError('')
            if (engine === 'svg') { setSvgText(normalizeSvgString(code)); return undefined }
            const cached = pool.getCached(`${engine}\0${scheme}\0${font}\0${code}`)
            if (cached !== undefined) { setSvgText(cached); return undefined }
            const controller = new AbortController()
            const { signal } = controller
            pool.render(engine, code, scheme, font, signal, t('timeout'))
              .then(svg => { if (!signal.aborted) setSvgText(svg) })
              .catch(err => { if (!signal.aborted) setError(err?.message || t('invalid')) })
            return () => controller.abort()
          }, [engine, code, scheme, font, attempt, t])

          React.useEffect(() => {
            if (!copiedCode) return undefined
            const timer = setTimeout(() => setCopiedCode(false), 1200)
            return () => clearTimeout(timer)
          }, [copiedCode])

          const showToast = React.useCallback((text, tone) => {
            setToast({ id: ++toastSeqRef.current, text, tone })
          }, [])
          const clearToast = React.useCallback(() => setToast(null), [])

          React.useEffect(() => {
            if (!toast || primitives?.Toast) return undefined
            const timer = setTimeout(clearToast, 2200)
            return () => clearTimeout(timer)
          }, [toast, clearToast])

          const showCode = source || Boolean(error)
          const title = titles[engine]
          const paper = React.useMemo(() => svgNeedsPaper(svgText, engine), [svgText, engine])
          const MenuComp = primitives?.Menu

          function preview() {
            setSource(false)
            if (error) { setError(''); setSvgText(''); retry() }
          }

          const openLightbox = () => {
            setOpenNatural({
              width: image.current?.naturalWidth || 0,
              height: image.current?.naturalHeight || 0,
            })
          }

          const handleCopyCode = () => {
            copyTextFallback(code).then(ok => {
              if (ok) setCopiedCode(true)
            })
          }

          const handleExport = async id => {
            setExportOpen(false)
            if (id === 'svg') {
              if (!svgText) return
              triggerDownload(new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' }), `${engine}-diagram.svg`)
              return
            }
            if (id === 'png') {
              try {
                const blob = await renderPictureToPngBlob(picture, paper)
                triggerDownload(blob, `${engine}-diagram.png`)
              } catch {
                showToast(t('copyFailed'))
              }
              return
            }
            if (id === 'copy-png') {
              try {
                if (typeof ClipboardItem !== 'function' || !navigator.clipboard?.write) {
                  throw new Error('Clipboard image unsupported')
                }
                const blob = await renderPictureToPngBlob(picture, paper)
                await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
                showToast(t('copiedImage'), 'success')
              } catch {
                showToast(t('copyFailed'))
              }
            }
          }

          const exportItems = React.useMemo(() => [
            { id: 'copy-png', label: t('copyImage'), icon: h(Glyph, { Comp: primitives?.IconCopyOutlineRegular, fallback: 'C', size: 14 }) },
            { id: 'png', label: t('downloadPng'), icon: h(Glyph, { Comp: primitives?.IconDownloadOutlineRegular, fallback: 'P', size: 14 }) },
            ...(svgText ? [{ id: 'svg', label: t('downloadSvg'), icon: h(Glyph, { Comp: primitives?.IconDownloadOutlineRegular, fallback: 'S', size: 14 }) }] : []),
          ], [t, svgText])

          const exportTrigger = iconButton({
            label: t('export'),
            icon: h(Glyph, { Comp: primitives?.IconDownloadOutlineRegular, fallback: '↓', size: 14 }),
            tipDisabled: exportOpen,
            'aria-haspopup': MenuComp ? 'menu' : undefined,
            'aria-expanded': MenuComp ? exportOpen : undefined,
            onClick: () => {
              if (MenuComp) setExportOpen(v => !v)
              else handleExport('svg')
            },
          })

          return h('section', { className: 'dsh-diagram', 'aria-label': title },
            h('header', { className: 'dsh-diagram-header' },
              h('span', { className: 'dsh-diagram-title' }, lang || title),
              h('div', { className: 'dsh-diagram-actions' },
                h('div', { className: 'dsh-diagram-segment', role: 'group', 'aria-label': title },
                  h('button', { type: 'button', className: 'dsh-diagram-seg-btn', 'aria-pressed': !showCode, onClick: preview }, t('preview')),
                  h('button', { type: 'button', className: 'dsh-diagram-seg-btn', 'aria-pressed': showCode, onClick: () => setSource(true) }, t('code'))),
                h('span', { className: 'dsh-diagram-sep', 'aria-hidden': 'true' }),
                !showCode && picture && (MenuComp
                  ? h(MenuComp, {
                    open: exportOpen,
                    anchor: exportTrigger,
                    items: exportItems,
                    side: 'bottom',
                    align: 'end',
                    portal: true,
                    compact: true,
                    onSelect: handleExport,
                    onClose: () => setExportOpen(false),
                  })
                  : exportTrigger),
                !showCode && picture && iconButton({
                  label: t('enlarge'),
                  icon: h(Glyph, { Comp: primitives?.IconFullscreenOutlineRegular, fallback: '⤢', size: 14 }),
                  'aria-haspopup': 'dialog',
                  onClick: openLightbox,
                }),
                iconButton({
                  label: copiedCode ? t('copiedCode') : t('copyCode'),
                  icon: h(Glyph, { Comp: copiedCode ? primitives?.IconCheckOutlineRegular : primitives?.IconCopyOutlineRegular, fallback: copiedCode ? '✓' : '⧉', size: 14 }),
                  onClick: handleCopyCode,
                }))),
            error && h('div', { className: 'dsh-diagram-error', role: 'status', 'data-failed': '' },
              h('div', { className: 'dsh-diagram-error-main' },
                h('span', { className: 'dsh-diagram-error-icon' },
                  h(Glyph, { Comp: primitives?.IconWarningOutlineRegular, fallback: '!', size: 14 })),
                h('span', { className: 'dsh-diagram-error-text' }, `${t('failed')} ${error}`)),
              iconButton({
                label: t('retry'),
                icon: h(Glyph, { Comp: primitives?.IconRefreshOutlineRegular, fallback: '↻', size: 14 }),
                onClick: preview,
              })),
            showCode
              ? h(CodeViewerBox, { renderFactorySlot, code, path: diagramCodePath(lang, engine), fallback: children })
              : picture
                ? h('div', { className: 'dsh-diagram-body', style: loaded || !reserve ? undefined : { minHeight: reserve, boxSizing: 'border-box' } },
                  h('button', {
                    type: 'button',
                    className: 'dsh-diagram-canvas',
                    'data-paper': paper,
                    'aria-label': `${title} · ${t('enlarge')}`,
                    'aria-haspopup': 'dialog',
                    onClick: openLightbox,
                  }, h('img', { ref: image, src: picture, alt: title, onLoad: () => setLoaded(true), onError: () => setError(t('invalid')) })))
                : h('div', { className: 'dsh-diagram-loading', role: 'status', style: reserve ? { minHeight: reserve, boxSizing: 'border-box' } : undefined },
                  primitives?.StateDot
                    ? h(primitives.StateDot, { state: 'ongoing' })
                    : h('span', { className: 'dsh-diagram-spin' },
                      h(Glyph, { Comp: primitives?.IconLoadingOutlineRegular, fallback: '◌', size: 14 })),
                  h('span', null, t('loading'))),
            openNatural !== null && h(LargePreview, {
              title,
              picture,
              svgText,
              engine,
              paper,
              natural: openNatural,
              t,
              dismiss: () => setOpenNatural(null),
            }),
            renderToast(toast, clearToast))
        }

        function Fence(props) {
          const themeKey = typeof props.useTheme === 'function'
            ? props.useTheme(s => `${s.active.colorScheme}\0${s.revision ?? 0}`)
            : `${ctx.theme.getTheme()?.active?.colorScheme ?? 'light'}\0${ctx.theme.getTheme()?.revision ?? 0}`
          const streamRef = React.useRef(null)
          const heightRef = React.useRef(0)
          const useMeasureEffect = React.useLayoutEffect ?? React.useEffect
          useMeasureEffect(() => {
            const height = streamRef.current?.offsetHeight
            if (props.streaming && height > 0) heightRef.current = height
          })
          if (props.streaming) return h('div', { ref: streamRef, className: 'dsh-diagram-stream' }, props.children)
          const sep = themeKey.indexOf('\0')
          const scheme = sep > 0 ? themeKey.slice(0, sep) : 'light'
          const themeRevision = sep > 0 ? themeKey.slice(sep + 1) : '0'
          return h(Diagram, { ...props, scheme, themeRevision, reserveHeight: heightRef.current, key: `${props.lang}:${props.code}` })
        }

        function JsonView({ lang, code, parsed, frameless = false, children, renderFactorySlot, t }) {
          const JsonTreeComp = primitives?.JsonTree
          const ModalComp = primitives?.Modal
          const ButtonComp = primitives?.Button
          const [source, setSource] = React.useState(false)
          const [expanded, setExpanded] = React.useState(false)
          const [copiedCode, setCopiedCode] = React.useState(false)

          React.useEffect(() => {
            if (!copiedCode) return undefined
            const timer = setTimeout(() => setCopiedCode(false), 1200)
            return () => clearTimeout(timer)
          }, [copiedCode])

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

          if (!JsonTreeComp) return children

          const summary = parsed.kind === 'array'
            ? t('jsonArray', { n: parsed.count })
            : t('jsonObject', { n: parsed.count })

          const handleCopy = () => {
            copyTextFallback(code).then(ok => {
              if (ok) setCopiedCode(true)
            })
          }

          const inspectModal = expanded && ModalComp && h(ModalComp, {
            open: true,
            title: `${lang.toUpperCase()} · ${summary}`,
            closeLabel: t('close'),
            className: 'dsh-diagram-json-modal',
            contentClassName: 'dsh-diagram-json-modal-body',
            onClose: () => setExpanded(false),
            footer: h('div', { className: 'dsh-diagram-json-modal-foot' },
              ButtonComp
                ? h(ButtonComp, { variant: 'outline', size: 'sm', onClick: handleCopy }, copiedCode ? t('copiedCode') : t('copyJson'))
                : h('button', { type: 'button', onClick: handleCopy }, copiedCode ? t('copiedCode') : t('copyJson')),
              ButtonComp
                ? h(ButtonComp, { variant: 'primary', size: 'sm', onClick: () => setExpanded(false) }, t('close'))
                : h('button', { type: 'button', onClick: () => setExpanded(false) }, t('close'))),
          }, h(JsonTreeComp, {
            data: parsed.data,
            label: `${lang} · ${summary}`,
            expandTopLevel: true,
            copyable: true,
            collapsedStringLines: 4,
            labels: jsonLabels,
          }))

          if (frameless && !source) {
            return h('div', { className: 'dsh-json-bare' },
              h('div', { className: 'dsh-json-bare-body', 'data-text-interaction-exclude': '' },
                h(JsonTreeComp, {
                  data: parsed.data,
                  label: `${lang} · ${summary}`,
                  expandTopLevel: true,
                  copyable: true,
                  collapsedStringLines: 3,
                  labels: jsonLabels,
                })),
              h('div', { className: 'dsh-json-bare-float', 'data-text-interaction-exclude': '' },
                ModalComp && iconButton({
                  label: t('jsonInspect'),
                  icon: h(Glyph, { Comp: primitives?.IconFullscreenOutlineRegular, fallback: '⤢', size: 13 }),
                  'aria-haspopup': 'dialog',
                  onClick: () => setExpanded(true),
                }),
                iconButton({
                  label: copiedCode ? t('copiedCode') : t('copyCode'),
                  icon: h(Glyph, { Comp: copiedCode ? primitives?.IconCheckOutlineRegular : primitives?.IconCopyOutlineRegular, fallback: copiedCode ? '✓' : '⧉', size: 13 }),
                  onClick: handleCopy,
                }),
                iconButton({
                  label: t('code'),
                  icon: h('svg', {
                    width: 13, height: 13, viewBox: '0 0 16 16', fill: 'none',
                    stroke: 'currentColor', strokeWidth: 1.15, strokeLinecap: 'round', strokeLinejoin: 'round',
                    'aria-hidden': 'true',
                  },
                  h('path', { d: 'M5.5 4.5 2 8l3.5 3.5' }),
                  h('path', { d: 'M10.5 4.5 14 8l-3.5 3.5' }),
                  h('path', { d: 'M9 3 7 13' })),
                  onClick: () => setSource(true),
                })),
              inspectModal)
          }

          return h('section', { className: 'dsh-diagram', 'aria-label': `${lang} · ${summary}` },
            h('header', { className: 'dsh-diagram-header', 'data-text-interaction-exclude': '' },
              h('div', { className: 'dsh-diagram-title-row' },
                h('span', { className: 'dsh-diagram-title' }, lang),
                h('span', { className: 'dsh-diagram-meta', title: summary }, summary)),
              h('div', { className: 'dsh-diagram-actions' },
                h('div', { className: 'dsh-diagram-segment', role: 'group', 'aria-label': t('jsonInspect') },
                  h('button', { type: 'button', className: 'dsh-diagram-seg-btn', 'aria-pressed': !source, onClick: () => setSource(false) }, t('tree')),
                  h('button', { type: 'button', className: 'dsh-diagram-seg-btn', 'aria-pressed': source, onClick: () => setSource(true) }, t('code'))),
                h('span', { className: 'dsh-diagram-sep', 'aria-hidden': 'true' }),
                !source && ModalComp && iconButton({
                  label: t('jsonInspect'),
                  icon: h(Glyph, { Comp: primitives?.IconFullscreenOutlineRegular, fallback: '⤢', size: 14 }),
                  'aria-haspopup': 'dialog',
                  onClick: () => setExpanded(true),
                }),
                iconButton({
                  label: copiedCode ? t('copiedCode') : t('copyCode'),
                  icon: h(Glyph, { Comp: copiedCode ? primitives?.IconCheckOutlineRegular : primitives?.IconCopyOutlineRegular, fallback: copiedCode ? '✓' : '⧉', size: 14 }),
                  onClick: handleCopy,
                }))),
            source
              ? h(CodeViewerBox, { renderFactorySlot, code, path: diagramCodePath(lang, ''), fallback: children })
              : h('div', { className: 'dsh-diagram-json-body', 'data-text-interaction-exclude': '' },
                h(JsonTreeComp, {
                  data: parsed.data,
                  label: `${lang} · ${summary}`,
                  expandTopLevel: true,
                  copyable: true,
                  collapsedStringLines: 3,
                  labels: jsonLabels,
                })),
            inspectModal)
        }

        function JsonFence({ lang, code, meta, streaming, children, renderFactorySlot, t }) {
          const lowerLang = typeof lang === 'string' ? lang.trim().toLowerCase() : ''
          const parsed = React.useMemo(
            () => (streaming || !primitives?.JsonTree ? null : parseJsonFence(code, lowerLang)),
            [code, lowerLang, streaming],
          )
          if (!parsed) return children
          const frameless = typeof meta === 'string' && FRAMELESS_META_RE.test(meta)
          return h(JsonView, { lang: lowerLang || 'json', code, parsed, frameless, children, renderFactorySlot, t, key: `${lowerLang}:${frameless ? 1 : 0}:${code}` })
        }

        function DshUiFence({ code, streaming, children, sessionId, useSessions, t }) {
          const ui = useUiModule(!streaming)
          const useReadSessions = typeof useSessions === 'function' ? useSessions : () => ''
          const cwd = useReadSessions(s => s.byId?.[sessionId]?.cwd ?? '') ?? ''
          if (streaming || !ui?.DshUiBlock) return children
          return h(ui.DshUiBlock, {
            code,
            children,
            cwd,
            openFile: (pathStr, opts) => openSessionFile(sessionId, cwd, pathStr, opts),
            t,
            key: code,
          })
        }

        function FoldableFence({ lang, code, streaming, children, t }) {
          const lowerLang = typeof lang === 'string' ? lang.trim().toLowerCase() : ''
          const [expanded, setExpanded] = React.useState(false)
          const rootRef = React.useRef(null)
          const lineCount = React.useMemo(() => countCodeLines(code), [code])
          if (FOLD_SKIP_LANGS.has(lowerLang) || Object.hasOwn(engines, lowerLang)) return children
          if (!streaming && JSON_LANGS.has(lowerLang) && primitives?.JsonTree && parseJsonFence(code, lowerLang)) return children
          const foldable = !streaming && lineCount > CODE_FOLD_THRESHOLD
          const collapsed = foldable && !expanded
          const hiddenLines = lineCount - CODE_FOLD_PREVIEW_LINES
          const onToggle = () => {
            if (expanded) {
              const el = rootRef.current
              if (el && typeof el.getBoundingClientRect === 'function') {
                const rect = el.getBoundingClientRect()
                if (rect.top < 0 && typeof el.scrollIntoView === 'function') {
                  el.scrollIntoView({ block: 'nearest' })
                }
              }
            }
            setExpanded(v => !v)
          }
          return h('div', {
            ref: rootRef,
            className: 'dsh-code-fold',
            'data-foldable': foldable ? 'true' : undefined,
            'data-collapsed': collapsed ? 'true' : undefined,
          },
            children,
            foldable && h('button', {
              type: 'button',
              className: 'dsh-code-fold-toggle',
              'aria-expanded': expanded,
              'data-text-interaction-exclude': '',
              onClick: onToggle,
            },
              h(Glyph, {
                Comp: expanded ? primitives?.IconChevronUpOutlineRegular : primitives?.IconChevronDownOutlineRegular,
                fallback: expanded ? '▴' : '▾',
                size: 14,
              }),
              h('span', null, expanded ? t('collapseCode') : t('expandCode', { n: hiddenLines }))))
        }

        ctx.slots.inject(slot, () => [
          ctx.slots.register({
            name: slot,
            id: 'dsh-diagram-preview',
            order: -10,
            locale: ns,
          }, FoldableFence),
          ...Object.keys(engines).map(key => ctx.slots.register({
            name: slot,
            key,
            id: 'dsh-diagram-preview',
            locale: ns,
            inject: () => ({ hooks: { theme: themeSource } }),
          }, Fence)),
          ...Array.from(JSON_LANGS, key => ctx.slots.register({
            name: slot,
            key,
            id: 'dsh-diagram-preview',
            locale: ns,
          }, JsonFence)),
          ...Array.from(UI_LANGS, key => ctx.slots.register({
            name: slot,
            key,
            id: 'dsh-diagram-preview',
            locale: ns,
          }, DshUiFence)),
        ])
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.dsh-diagram {
  min-width: 0;
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-markdown-code-block);
  color: var(--dsw-alias-label-primary);
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, .5px) var(--dsw-alias-border-l1);
  overflow: hidden;
  container-type: inline-size;
}
.dsh-diagram-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 36px;
  padding: 6px 10px 6px 14px;
  background: var(--dsw-alias-markdown-code-block-banner);
  border-bottom: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l1);
}
.dsh-diagram-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--ds-font-family-code);
  font-size: 12px;
  line-height: 18px;
  font-weight: 500;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-diagram-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: none;
}
.dsh-diagram-segment {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-markdown-code-segment-unselected);
}
.dsh-diagram-seg-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 22px;
  padding: 0 8px;
  border: 0;
  border-radius: calc(var(--dsw-radius-sm, 8px) - 2px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
  transition: color .12s, background-color .12s;
}
.dsh-diagram-seg-btn[aria-pressed=true] {
  background: var(--dsw-alias-markdown-code-segment-selected);
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
  box-shadow: inset 0 0 0 .5px var(--dsw-alias-border-l2);
}
@media (hover:hover) {
  .dsh-diagram-seg-btn:not([aria-pressed=true]):hover {
    color: var(--dsw-alias-label-primary);
  }
}
.dsh-diagram-sep {
  width: 1px;
  height: 12px;
  margin: 0 2px;
  background: var(--dsw-alias-border-l2);
  flex: none;
}
.dsh-diagram-icon-btn.dsh-diagram-icon-btn {
  width: 24px;
  height: 24px;
  padding: 0;
  color: var(--dsw-alias-label-secondary);
}
.dsh-diagram :is(button):focus-visible,
.dsh-diagram-lightbox :is(button):focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: 1px;
}
.dsh-diagram-body {
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 20px 16px;
  overflow-x: auto;
}
.dsh-diagram-canvas {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  max-width: 100%;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  border-radius: var(--dsw-radius-md, 10px);
  cursor: zoom-in;
}
.dsh-diagram-canvas[data-paper=true] {
  color-scheme: only light;
  background: var(--dsw-static-neutral-00);
  padding: 14px;
  box-shadow: inset 0 0 0 var(--dsh-hairline-width, .5px) var(--dsw-alias-border-l2);
}
.dsh-diagram-canvas img {
  display: block;
  width: auto;
  max-width: 100%;
  max-height: 440px;
  height: auto;
  object-fit: contain;
}
.dsh-diagram-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 112px;
  padding: 16px;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-diagram-spin {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  flex: none;
  transform-origin: center;
  will-change: transform;
  animation: dsh-diagram-spin 1s linear infinite;
}
@keyframes dsh-diagram-spin {
  to { transform: rotate(360deg); }
}
.dsh-diagram-error {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 12px 8px 14px;
  font-size: 12px;
  line-height: 18px;
  color: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warn-primary));
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, transparent);
  border-bottom: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l1);
}
.dsh-diagram-error-main {
  display: flex;
  align-items: flex-start;
  gap: 6px;
  min-width: 0;
  flex: 1;
}
.dsh-diagram-error-icon {
  flex: none;
  margin-top: 2px;
  color: var(--dsw-alias-state-warn-primary);
}
.dsh-diagram-error-text {
  min-width: 0;
  overflow-wrap: anywhere;
}
.dsh-diagram-code:has([data-code-viewer], [data-code-viewer-loading]) {
  display: flex;
  flex-direction: column;
  height: clamp(180px, 42dvh, 440px);
}
.dsh-diagram-code .md-code-block {
  margin: 0 !important;
  border-radius: 0 !important;
  background: transparent !important;
}
.dsh-diagram-code [data-code-block-banner] {
  display: none !important;
}
.dsh-diagram-code .md-code-block > div:has(> [data-code-block-banner]) {
  display: none !important;
}
.dsh-diagram-code .md-code-block pre {
  border-radius: 0 !important;
  background: transparent !important;
}
.dsh-code-fold {
  display: contents;
}
.dsh-code-fold[data-foldable=true] {
  display: block;
  position: relative;
  margin: 16px 0;
  border-radius: var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-markdown-code-block);
}
.dsh-code-fold[data-foldable=true] .md-code-block {
  margin: 0 !important;
  border-bottom-left-radius: 0 !important;
  border-bottom-right-radius: 0 !important;
}
.dsh-code-fold[data-foldable=true] .md-code-block :where(pre) {
  border-bottom-left-radius: 0 !important;
  border-bottom-right-radius: 0 !important;
}
.dsh-code-fold[data-collapsed=true] [data-code-block-content] {
  display: block;
  position: relative;
  max-height: calc(12 * var(--dsw-font-markdown-code-block-line-height, 19px) + 12px);
  overflow: hidden;
}
.dsh-code-fold[data-collapsed=true] [data-code-block-content]::after {
  content: '';
  position: absolute;
  inset-inline: 0;
  bottom: 0;
  height: 44px;
  pointer-events: none;
  background: linear-gradient(to bottom, transparent, var(--dsw-alias-markdown-code-block));
}
.dsh-code-fold-toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  width: 100%;
  min-height: 32px;
  padding: 6px 12px;
  border: 0;
  border-top: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l1);
  border-radius: 0 0 var(--dsw-radius-lg, 12px) var(--dsw-radius-lg, 12px);
  background: var(--dsw-alias-markdown-code-block);
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  line-height: 18px;
  cursor: pointer;
  transition: color .12s, background-color .12s;
}
@media (hover:hover) {
  .dsh-code-fold-toggle:hover {
    color: var(--dsw-alias-label-primary);
    background: var(--dsw-alias-interactive-bg-hover);
  }
}
.dsh-code-fold-toggle:active {
  background: var(--dsw-alias-interactive-bg-active);
}
.dsh-code-fold-toggle:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary));
  outline-offset: -2px;
}
.dsh-diagram-lightbox {
  width: min(92vw, 1280px) !important;
  height: min(86dvh, 880px);
  max-width: 100%;
  max-height: 100%;
  padding: 0 !important;
  gap: 0 !important;
  background: var(--dsw-alias-bg-layer-2);
  border: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l2);
}
.dsh-diagram-lightbox-shell {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-height: 0;
}
.dsh-diagram-lightbox-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex: none;
  padding: 10px 14px 10px 18px;
  border-bottom: var(--dsh-hairline-width, .5px) solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-2);
}
.dsh-diagram-lightbox-title {
  margin: 0;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 14px;
  font-weight: 500;
  line-height: 20px;
  color: var(--dsw-alias-label-primary);
}
.dsh-diagram-lightbox-tools {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: none;
}
.dsh-diagram-lightbox-btn-short {
  display: none;
}
.dsh-diagram-lightbox-stage {
  position: relative;
  flex: 1;
  min-height: 0;
  background: var(--dsw-alias-markdown-code-block);
  overflow: hidden;
}
.dsh-diagram-viewport {
  width: 100%;
  height: 100%;
  container-type: size;
  overflow: auto;
  overscroll-behavior: contain;
}
.dsh-diagram-viewport[data-pannable=true] {
  cursor: grab;
}
.dsh-diagram-viewport[data-dragging=true] {
  cursor: grabbing;
  user-select: none;
}
.dsh-diagram-sheet {
  display: grid;
  place-items: center;
  width: max-content;
  min-width: 100%;
  min-height: 100%;
  padding: 28px 28px 68px;
  box-sizing: border-box;
}
.dsh-diagram-sheet-frame {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--dsw-radius-md, 10px);
}
.dsh-diagram-sheet-frame[data-paper=true] {
  color-scheme: only light;
  background: var(--dsw-static-neutral-00);
  padding: 18px;
  border: 0;
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l2);
  box-shadow: var(--dsw-elevation-soft);
}
.dsh-diagram-sheet img {
  display: block;
  height: auto;
  max-width: none;
  pointer-events: none;
  user-select: none;
}
.dsh-diagram-zoom-fallback {
  position: absolute;
  left: 50%;
  bottom: 14px;
  transform: translateX(-50%);
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 6px;
  border-radius: var(--dsw-radius-lg, 12px);
  border: 0;
  --dsw-elevation-stroke-color: var(--dsw-alias-border-l3);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  box-shadow: var(--dsw-elevation-prominent);
}
.dsh-diagram-stage iframe {
  position: absolute;
  left: 0;
  top: 0;
  width: min(960px, 100%);
  max-width: 100%;
  height: 640px;
  border: 0;
  visibility: hidden;
  pointer-events: none;
}
.dsh-diagram-stage {
  position: relative;
  height: 0;
  overflow: hidden;
}
.dsh-diagram-title-row {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  overflow: hidden;
}
.dsh-diagram-meta {
  flex: none;
  font-size: 11px;
  line-height: 16px;
  color: var(--dsw-alias-label-tertiary);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.dsh-diagram-json-body {
  max-height: 440px;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 12px 14px;
}
.dsh-json-bare {
  position: relative;
  min-width: 0;
  margin: 8px 0;
}
.dsh-json-bare-body {
  max-height: 440px;
  overflow: auto;
  overscroll-behavior: contain;
}
.dsh-json-bare-float {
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
.dsh-json-bare:focus-within > .dsh-json-bare-float {
  opacity: 1;
  pointer-events: auto;
}
@media (hover: hover) {
  .dsh-json-bare:hover > .dsh-json-bare-float {
    opacity: 1;
    pointer-events: auto;
  }
}
@media (hover: none) {
  .dsh-json-bare-float {
    opacity: .78;
    pointer-events: auto;
  }
}
.dsh-diagram-json-modal {
  width: min(860px, 100%);
  max-height: 100%;
}
.dsh-diagram-json-modal-body {
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}
.dsh-diagram-json-modal-foot {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
}
@container (max-width: 420px) {
  .dsh-diagram-header { padding: 6px 8px 6px 10px; }
  .dsh-diagram-seg-btn { padding: 0 6px; }
  .dsh-diagram-meta { display: none; }
}
@media (max-width: 600px) {
  .dsh-diagram-lightbox-root {
    padding: 0;
  }
  .dsh-diagram-lightbox {
    width: 100% !important;
    max-width: 100%;
    height: 100%;
    max-height: 100%;
    border-radius: 0 !important;
    border: 0;
  }
  .dsh-diagram-lightbox-shell {
    padding-bottom: env(safe-area-inset-bottom);
    box-sizing: border-box;
  }
  .dsh-diagram-lightbox-bar {
    padding-top: max(10px, env(safe-area-inset-top));
  }
  .dsh-diagram-lightbox-btn-text { display: none; }
  .dsh-diagram-lightbox-btn-short { display: inline; font-size: 11px; font-weight: 500; }
  .dsh-diagram-body { padding: 14px 10px; }
}
@media (pointer: coarse) {
  .dsh-diagram-icon-btn.dsh-diagram-icon-btn { width: 36px; height: 36px; }
  .dsh-diagram-seg-btn { height: auto; min-height: 36px; }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-diagram-seg-btn { transition: none; }
  .dsh-diagram-spin { animation: none; }
  .dsh-json-bare-float { transition: none; }
}
html[data-dsh-diagram-hidden] .dsh-diagram-spin {
  animation-play-state: paused;
}
` },
    },
  }),
})
