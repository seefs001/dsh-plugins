window.__ModuleLoader__.load({
  id: 'dsh-memorial',
  factory(require) {
    const React = require('react')
    const primitives = require('@deepseek-ai/dsh-client-ui-primitives')
    const {
      Button, DisclosureRow, InspectButton, ReferenceChip, TextShimmer, Tooltip,
      IconEditOutlineRegular, IconFilesDiffOutlineRegular, IconInspectOutlineRegular, IconRightUpOutlineRegular,
    } = primitives
    const HoverCard = primitives.HoverCard ?? null
    const Tag = primitives.Tag ?? null
    const IconEyeOutlineRegular = primitives.IconEyeOutlineRegular ?? null
    const IconEyeOffOutlineRegular = primitives.IconEyeOffOutlineRegular ?? null
    const h = React.createElement
    const NS = 'memorial'
    const PANEL_ID = 'memorial'
    const VIEW_ID = 'memorial'
    const CHANNEL_NAME = 'dsh-memorial'
    const STATE_URL = '/memorial/state'
    const OP_URL = '/memorial/op'
    const COLLECT_URL = '/memorial/collect'
    const ARTIFACT_URL = '/memorial/artifact'
    const UPLOAD_URL = '/memorial/upload'
    const DISPATCH_URL = '/memorial/dispatch'
    const SETTINGS_URL = '/memorial/settings'
    const GENERATE_URL = '/memorial/generate'
    const MEMORIAL_FS_PATH_RE = /\/\.dsh\/fs\/memorials\//
    const FS_WRITE_TOOLS = new Set(['write', 'edit', 'apply_patch', 'str_replace_editor', 'codemode'])

    const MEMORIAL_REF_RE = /\[\[memorial:([A-Za-z0-9_-]+)@v(\d+)(?:#([A-Za-z0-9_,.-]+))?\|([^\]\r\n]+?)\]\]/gu
    const MEMORIAL_INLINE_RE = /\b(mem_[a-zA-Z0-9][a-zA-Z0-9_-]{3,})\b/g

    const EN = {
      panel: 'Memorials',
      view: 'Memorial',
      loading: 'Loading Memorials…',
      loadFailed: 'Could not load Memorial view',
      retryLoad: 'Retry',
      cmdDesc: 'Open Memorial briefs inbox',
      badgePending: '{n} memorials to review',
      badgeDecision: '{n} need decision',
      badgeBoth: '{d} need decision · {u} unread',
      tvSubmit: 'Memorial submit',
      tvRead: 'Memorial read',
      tvBoard: 'Memorial board',
      tvRunning: 'Running',
      tvError: 'Error',
      tvStopped: 'Stopped',
      tvInspect: 'Inspect',
      tvIn: 'IN',
      tvOut: 'OUT',
      tvOpen: 'Open Memorial',
      tvViewDiff: 'View diff',
      tvVersion: 'v{v}',
      tvCount: '{n} memorials',
      chipPrefix: 'Memorial',
      chipTip: 'Open this memorial and its annotations',
      chipAnnotations: 'Annotations: {n}',
      cardBoardTag: 'Free Canvas',
      cardDocTag: 'Memorial',
      cardNodes: '{n} nodes',
      cardOpenBoard: 'Open Free Canvas',
      cardOpenMemorial: 'Open Memorial',
      cardShowPreview: 'Preview',
      cardHidePreview: 'Hide preview',
      cardCode: 'Code',
      cardView: 'Card',
      cardFrozen: 'Frozen',
      cardDecision: 'Needs decision',
      cardNotFound: 'Board not loaded yet. Click to open.',
      inlUnread: 'Unread',
      inlDecision: 'Needs decision',
      inlDone: 'Reviewed',
      inlOpen: 'Open brief',
      inlJustNow: 'Just now',
      inlMinsAgo: '{n}m ago',
      inlHoursAgo: '{n}h ago',
      inlDaysAgo: '{n}d ago',
    }

    const ZH = {
      panel: '奏折',
      view: '奏折',
      loading: '正在加载奏折…',
      loadFailed: '加载奏折视图失败',
      retryLoad: '重试',
      cmdDesc: '打开奏折箱',
      badgePending: '{n} 份奏折待阅',
      badgeDecision: '{n} 份待决策',
      badgeBoth: '{d} 份待决策 · {u} 份未阅',
      tvSubmit: '呈报奏折',
      tvRead: '查阅奏折',
      tvBoard: '奏折画布',
      tvRunning: '运行中',
      tvError: '出错',
      tvStopped: '已中止',
      tvInspect: '查看',
      tvIn: '输入',
      tvOut: '输出',
      tvOpen: '打开奏折',
      tvViewDiff: '查看差异',
      tvVersion: 'v{v}',
      tvCount: '{n} 份奏折',
      chipPrefix: '奏折',
      chipTip: '打开对应奏折与朱批位置',
      chipAnnotations: '{n} 条朱批',
      cardBoardTag: '自由画布',
      cardDocTag: '奏折',
      cardNodes: '{n} 个节点',
      cardOpenBoard: '打开自由画布',
      cardOpenMemorial: '打开奏折',
      cardShowPreview: '展开预览',
      cardHidePreview: '收起预览',
      cardCode: '源码',
      cardView: '卡片',
      cardFrozen: '已定稿',
      cardDecision: '待决策',
      cardNotFound: '画布尚未同步，点击打开查看。',
      inlUnread: '未阅',
      inlDecision: '待决策',
      inlDone: '已阅',
      inlOpen: '打开批复',
      inlJustNow: '刚刚',
      inlMinsAgo: '{n} 分钟前',
      inlHoursAgo: '{n} 小时前',
      inlDaysAgo: '{n} 天前',
    }

    const errMsg = err => (err && typeof err === 'object' && 'message' in err ? String(err.message) : String(err || 'Error'))
    const tf = (tr, key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), tr(key))
    const shallowEq = (a, b) => Object.is(a, b) || (Boolean(a && b) && typeof a === 'object' && typeof b === 'object' && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => Object.is(a[k], b[k])))

    const BOARD_ID_RE = /^[A-Za-z0-9_-]{2,80}$/

    function inlineBoundaryOk(text, start, end) {
      const prev = start > 0 ? text[start - 1] : ''
      const next = end < text.length ? text[end] : ''
      if (prev === '/' || prev === '-' || prev === '_' || prev === '\\') return false
      if (next === '-' || next === '_' || next === '/') return false
      let i = start - 1
      while (i >= 0 && !/[\s()[\]{}<>"'`]/.test(text[i])) i -= 1
      return !text.slice(i + 1, start).includes('://')
    }

    const memorialInlineRule = {
      id: 'memorial-inline',
      order: 25,
      sources: ['text', 'inlineCode'],
      match(text) {
        if (typeof text !== 'string' || !text) return []
        const out = []
        MEMORIAL_INLINE_RE.lastIndex = 0
        for (let m; (m = MEMORIAL_INLINE_RE.exec(text));) {
          const start = m.index
          const end = start + m[0].length
          if (!inlineBoundaryOk(text, start, end)) continue
          out.push({ start, end, kind: 'memorial', data: { memorialId: m[1] } })
        }
        return out
      },
    }

    function truncateInlineLabel(text, max) {
      const s = String(text ?? '').trim()
      if (s.length <= max) return s
      return `${s.slice(0, max - 1).trimEnd()}…`
    }

    function formatInlineTime(raw, tr) {
      if (raw == null || raw === '') return ''
      const ms = typeof raw === 'number' ? raw : Date.parse(String(raw))
      if (!Number.isFinite(ms) || ms <= 0) return ''
      const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000))
      if (diffSec < 60) return tr('inlJustNow')
      const diffMin = Math.floor(diffSec / 60)
      if (diffMin < 60) return tf(tr, 'inlMinsAgo', { n: diffMin })
      const diffHr = Math.floor(diffMin / 60)
      if (diffHr < 24) return tf(tr, 'inlHoursAgo', { n: diffHr })
      const diffDay = Math.floor(diffHr / 24)
      if (diffDay < 30) return tf(tr, 'inlDaysAgo', { n: diffDay })
      try { return new Date(ms).toISOString().slice(0, 10) } catch { return '' }
    }
    const REMOTE_ASSET_RE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i
    const boardTone = (c, fillPct, stickyPct) => ({
      stroke: c,
      fill: `color-mix(in srgb,${c} ${fillPct}%,transparent)`,
      sticky: `color-mix(in srgb,${c} ${stickyPct}%,transparent)`,
    })
    const BOARD_CARD_COLORS = {
      vermilion: boardTone('var(--dsw-alias-state-error-primary)', 10, 12),
      amber: boardTone('var(--dsw-alias-state-warn-primary)', 11, 15),
      blue: boardTone('var(--dsw-alias-state-business-primary)', 9, 12),
      emerald: boardTone('var(--dsw-alias-state-success-primary)', 9, 12),
      violet: boardTone('var(--dsw-alias-brand-primary)', 9, 12),
      slate: boardTone('var(--dsw-alias-label-secondary)', 9, 12),
    }

    function IconCodeAngle({ size = 13 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 16 16', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': 'true',
      },
      h('path', { d: 'M5.5 4.5 2 8l3.5 3.5' }),
      h('path', { d: 'M10.5 4.5 14 8l-3.5 3.5' }),
      h('path', { d: 'M9 3 7 13' }))
    }

    function charWidthFactor(cp) {
      if (
        (cp >= 0x1100 && cp <= 0x115f)
        || (cp >= 0x2e80 && cp <= 0xa4cf && cp !== 0x303f)
        || (cp >= 0xac00 && cp <= 0xd7a3)
        || (cp >= 0xf900 && cp <= 0xfaff)
        || (cp >= 0xfe10 && cp <= 0xfe19)
        || (cp >= 0xfe30 && cp <= 0xfe6f)
        || (cp >= 0xff00 && cp <= 0xff60)
        || (cp >= 0xffe0 && cp <= 0xffe6)
        || cp >= 0x1f000
      ) return 1.06
      if (cp === 0x20 || cp === 0x09) return 0.32
      if (cp === 0x2e || cp === 0x2c || cp === 0x3a || cp === 0x3b || cp === 0x21 || cp === 0x7c || cp === 0x27 || cp === 0x69 || cp === 0x6c || cp === 0x49) return 0.36
      if ((cp >= 0x41 && cp <= 0x5a) || (cp >= 0x30 && cp <= 0x39) || cp === 0x25 || cp === 0x40 || cp === 0x23 || cp === 0x6d || cp === 0x77) return 0.68
      return 0.56
    }

    function truncateSvgText(raw, maxWidth, fontSize, bold = false) {
      const text = String(raw ?? '').trim()
      if (!text || !(maxWidth > 0) || !(fontSize > 0)) return ''
      const scale = fontSize * (bold ? 1.07 : 1)
      if (maxWidth < scale * 1.15) return ''
      const ellipsisW = scale * 0.96
      let total = 0
      let cutIdx = 0
      let overflow = false
      for (const ch of text) {
        const w = charWidthFactor(ch.codePointAt(0) ?? 0) * scale
        if (total + w > maxWidth) {
          overflow = true
          break
        }
        total += w
        if (total + ellipsisW <= maxWidth) cutIdx += ch.length
      }
      if (!overflow) return text
      return cutIdx > 0 ? `${text.slice(0, cutIdx).trimEnd()}…` : ''
    }

    function resolveMiniAssetUrl(memorialId, value, workspacePath) {
      if (typeof value !== 'string') return ''
      const trimmed = value.trim()
      if (!trimmed) return ''
      if (/^https?:\/\//i.test(trimmed)) return trimmed
      const stripped = trimmed.split(/[?#]/u)[0] ?? ''
      let cleanPath
      try { cleanPath = decodeURIComponent(stripped) } catch { return '' }
      if (!cleanPath || REMOTE_ASSET_RE.test(cleanPath)) return ''
      const base = typeof document !== 'undefined' && document.baseURI ? document.baseURI : ''
      if (!base) return ''
      try {
        if (base.startsWith('dsh-app://app/')) {
          const isAbs = cleanPath.startsWith('/') || /^[A-Za-z]:[/\\]/.test(cleanPath)
          const abs = isAbs
            ? cleanPath
            : (workspacePath ? `${String(workspacePath).replace(/[/\\]+$/, '')}/${cleanPath.replace(/^\.\//, '')}` : '')
          return abs ? new URL(`api/file?path=${encodeURIComponent(abs)}`, base).href : ''
        }
        return memorialId
          ? new URL(`/memorial/asset?memorialId=${encodeURIComponent(memorialId)}&path=${encodeURIComponent(cleanPath)}`, base).href
          : ''
      } catch {
        return ''
      }
    }

    function previewBodyLines(n, maxWidth, fontSize, maxLines) {
      if (maxLines <= 0 || maxWidth <= fontSize * 2) return []
      const raw = n.type === 'canvas' ? (n.path || '') : (n.text || '')
      if (typeof raw !== 'string' || !raw.trim()) return []
      const out = []
      for (const line of raw.split(/\r?\n/)) {
        const trimmed = line.trim()
        if (!trimmed || /^!\[[^\]]*\]\([^)]+\)$/.test(trimmed) || /^\|?[\s:-]+\|[\s|:-]*$/.test(trimmed)) continue
        const clean = trimmed
          .replace(/^#{1,6}\s+/, '')
          .replace(/^>\s*/, '')
          .replace(/^[-*+]\s+/, '· ')
          .replace(/^\d+\.\s+/, '')
          .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
          .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
          .replace(/[*_`~]/g, '')
          .replace(/\|/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
        if (!clean) continue
        const fitted = truncateSvgText(clean, maxWidth, fontSize, false)
        if (fitted) out.push(fitted)
        if (out.length >= maxLines) break
      }
      return out
    }

    function resolveMiniAnchor(node, anchor, otherPt) {
      const cx = node.x + node.w / 2
      const cy = node.y + node.h / 2
      if (anchor === 'top') return [cx, node.y]
      if (anchor === 'bottom') return [cx, node.y + node.h]
      if (anchor === 'left') return [node.x, cy]
      if (anchor === 'right') return [node.x + node.w, cy]
      if (otherPt) {
        const dx = otherPt[0] - cx
        const dy = otherPt[1] - cy
        if (Math.abs(dx) * node.h >= Math.abs(dy) * node.w) return [dx >= 0 ? node.x + node.w : node.x, cy]
        return [cx, dy >= 0 ? node.y + node.h : node.y]
      }
      return [cx, cy]
    }

    function resolveMiniConnectorPts(n, x, y, w, nh, nodeById) {
      const rawPts = Array.isArray(n.points) && n.points.length >= 2
        ? n.points
        : [[x, y], [x + w, y + nh]]
      const fromNode = n.fromBinding?.nodeId ? nodeById.get(n.fromBinding.nodeId) : null
      const toNode = n.toBinding?.nodeId ? nodeById.get(n.toBinding.nodeId) : null
      const targetForFrom = toNode ? [toNode.x + toNode.w / 2, toNode.y + toNode.h / 2] : rawPts[1]
      const p0 = fromNode ? resolveMiniAnchor(fromNode, n.fromBinding.anchor, targetForFrom) : rawPts[0]
      const p1 = toNode ? resolveMiniAnchor(toNode, n.toBinding.anchor, p0) : rawPts[1]
      return [p0, p1]
    }

    function parseBoardCardSpec(raw, meta) {
      const text = String(raw ?? '').trim()
      if (!text && !meta) return null
      let obj = null
      if (text.startsWith('{')) {
        try {
          const parsed = JSON.parse(text)
          if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) obj = parsed
        } catch {}
      }
      if (!obj && text) {
        const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean)
        if (lines.length === 1 && !lines[0].includes(':')) {
          obj = { id: lines[0].replace(/^['"]|['"]$/g, '') }
        } else if (lines.length > 0) {
          const map = {}
          for (const line of lines) {
            const idx = line.indexOf(':')
            if (idx <= 0) continue
            const key = line.slice(0, idx).trim().toLowerCase()
            const val = line.slice(idx + 1).trim().replace(/^['"]|['"]$/g, '')
            if (key) map[key] = val
          }
          if (Object.keys(map).length > 0) obj = map
        }
      }
      if (!obj && typeof meta === 'string' && meta.trim()) {
        obj = { id: meta.trim().replace(/^['"]|['"]$/g, '') }
      }
      const id = String(obj?.id ?? obj?.memorialid ?? obj?.boardid ?? obj?.memorial ?? '').trim()
      if (!id || !BOARD_ID_RE.test(id)) return null
      const flRaw = obj?.frameless ?? obj?.bare ?? obj?.minimal
      const chromeRaw = obj?.chrome ?? obj?.shell
      const metaFrameless = typeof meta === 'string' && /(?:^|[\s,;])(?:frameless|bare|minimal|no-?shell)(?:$|[\s,;])/i.test(meta)
      const frameless = metaFrameless
        || flRaw === true
        || String(flRaw).toLowerCase() === 'true'
        || chromeRaw === false
        || String(chromeRaw).toLowerCase() === 'false'
      const expRaw = obj?.expanded ?? obj?.open ?? obj?.preview
      const expanded = expRaw === undefined ? true : !(expRaw === false || String(expRaw).toLowerCase() === 'false')
      return {
        id,
        title: typeof obj?.title === 'string' ? obj.title.trim() : '',
        summary: typeof obj?.summary === 'string' ? obj.summary.trim() : (typeof obj?.description === 'string' ? obj.description.trim() : ''),
        frameless,
        expanded,
      }
    }

    function nodeLabelOf(n) {
      if (typeof n.title === 'string' && n.title.trim()) return n.title.trim()
      if (typeof n.label === 'string' && n.label.trim()) return n.label.trim()
      if (typeof n.caption === 'string' && n.caption.trim()) return n.caption.trim()
      if (typeof n.alt === 'string' && n.alt.trim()) return n.alt.trim()
      if (typeof n.text === 'string' && n.text.trim()) {
        return n.text.trim().split(/\r?\n/)[0].replace(/^#+\s*/, '').trim()
      }
      if (typeof n.path === 'string' && n.path.trim()) return n.path.split('/').pop() || n.path
      return ''
    }

    function BoardMiniMap({ nodes, memorialId, workspacePath, label, onOpen }) {
      const uid = React.useId().replace(/[^A-Za-z0-9_-]/g, '')
      const markerId = `mm-arr-${uid}`
      const layout = React.useMemo(() => {
        if (!Array.isArray(nodes) || nodes.length === 0) return null
        let minX = Infinity
        let minY = Infinity
        let maxX = -Infinity
        let maxY = -Infinity
        const items = []
        const nodeById = new Map()
        for (const n of nodes) {
          if (!n || typeof n !== 'object') continue
          const x = Number.isFinite(n.x) ? n.x : 0
          const y = Number.isFinite(n.y) ? n.y : 0
          const w = Number.isFinite(n.w) && n.w > 0 ? n.w : 160
          const hPx = Number.isFinite(n.h) && n.h > 0 ? n.h : 80
          const entry = { n, x, y, w, h: hPx }
          items.push(entry)
          if (n.id) nodeById.set(n.id, entry)
        }
        const includePt = (px, py) => {
          if (!Number.isFinite(px) || !Number.isFinite(py)) return
          if (px < minX) minX = px
          if (py < minY) minY = py
          if (px > maxX) maxX = px
          if (py > maxY) maxY = py
        }
        for (const item of items) {
          const { n, x, y, w, h: nh } = item
          if (n.type === 'line' || n.type === 'arrow') {
            const [p0, p1] = resolveMiniConnectorPts(n, x, y, w, nh, nodeById)
            item.pts = [p0, p1]
            includePt(p0[0], p0[1])
            includePt(p1[0], p1[1])
          } else if (Array.isArray(n.points) && n.points.length >= 2) {
            for (const pt of n.points) {
              if (Array.isArray(pt) && pt.length >= 2) includePt(pt[0], pt[1])
            }
          } else {
            includePt(x, y)
            includePt(x + w, y + nh)
          }
        }
        if (!Number.isFinite(minX) || items.length === 0) return null
        const spanW = Math.max(120, maxX - minX)
        const spanH = Math.max(80, maxY - minY)
        const pad = Math.max(24, Math.min(72, Math.round(Math.max(spanW, spanH) * 0.055)))
        const vx = minX - pad
        const vy = minY - pad
        const vw = spanW + pad * 2
        const vh = spanH + pad * 2
        const order = type => (type === 'frame' ? 0 : (type === 'line' || type === 'arrow' || type === 'freehand' ? 2 : 1))
        items.sort((a, b) => order(a.n.type) - order(b.n.type) || (Number(a.n.zIndex) || 0) - (Number(b.n.zIndex) || 0))
        const unit = Math.max(vw / 580, vh / 230, 1)
        return { vx, vy, vw, vh, items, unit }
      }, [nodes])

      if (!layout) return null
      const { vx, vy, vw, vh, items, unit } = layout
      const strokeW = Math.max(1.2, 1.35 * unit)
      const hairline = Math.max(0.8, 0.9 * unit)
      const radius = Math.max(6, 7.5 * unit)
      const fontSize = Math.max(10, 10.5 * unit)
      const bodyFontSize = Math.max(8.5, 9 * unit)
      const padX = 10 * unit

      return h('button', {
        type: 'button',
        className: 'mmc-card-stage',
        'aria-label': label,
        onClick: onOpen,
      },
      h('svg', {
        className: 'mmc-card-svg',
        viewBox: `${vx} ${vy} ${vw} ${vh}`,
        preserveAspectRatio: 'xMidYMid meet',
        role: 'img',
        'aria-hidden': 'true',
      },
      h('defs', null,
        h('marker', {
          id: markerId,
          viewBox: '0 0 10 10',
          refX: 8,
          refY: 5,
          markerWidth: 6,
          markerHeight: 6,
          orient: 'auto-start-reverse',
        }, h('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: 'context-stroke' })),
        items.map(({ n, x, y, w, h: nh }, idx) => {
          if (n.type === 'line' || n.type === 'arrow' || n.type === 'freehand' || n.type === 'text') return null
          const clipId = `mm-c-${uid}-${idx}`
          const r = n.type === 'frame' ? radius * 1.15 : radius
          return h('clipPath', { key: clipId, id: clipId },
            n.type === 'ellipse'
              ? h('ellipse', { cx: x + w / 2, cy: y + nh / 2, rx: Math.max(1, w / 2), ry: Math.max(1, nh / 2) })
              : h('rect', { x, y, width: w, height: nh, rx: Math.min(r, w / 2, nh / 2) }))
        })),
      items.map(({ n, x, y, w, h: nh, pts }, idx) => {
        const pal = BOARD_CARD_COLORS[n.color] ?? BOARD_CARD_COLORS.slate
        const key = n.id || `n-${idx}`
        const clipUrl = `url(#mm-c-${uid}-${idx})`
        const lbl = nodeLabelOf(n)
        const boxRadius = Math.min(radius, w / 2, nh / 2)
        if (n.type === 'frame') {
          const frameRadius = Math.min(radius * 1.15, w / 2, nh / 2)
          const short = truncateSvgText(lbl, w - padX * 2, fontSize, true)
          return h('g', { key },
            h('rect', {
              x, y, width: w, height: nh, rx: frameRadius,
              fill: pal.fill, stroke: pal.stroke, strokeWidth: strokeW,
              strokeDasharray: `${6 * unit} ${4 * unit}`,
              opacity: 0.9,
            }),
            short && h('g', { clipPath: clipUrl },
              h('text', {
                x: x + padX, y: y + Math.min(nh / 2, 16 * unit),
                dominantBaseline: 'central',
                fontSize, fontWeight: 600, fill: pal.stroke,
              }, short)))
        }
        if (n.type === 'ellipse') {
          const short = truncateSvgText(lbl, w * 0.72, fontSize, false)
          return h('g', { key },
            h('ellipse', {
              cx: x + w / 2, cy: y + nh / 2, rx: w / 2, ry: nh / 2,
              fill: pal.fill, stroke: pal.stroke, strokeWidth: strokeW,
            }),
            short && h('g', { clipPath: clipUrl },
              h('text', {
                x: x + w / 2, y: y + nh / 2,
                textAnchor: 'middle', dominantBaseline: 'central',
                fontSize, fill: 'var(--dsw-alias-label-primary)',
              }, short)))
        }
        if (n.type === 'line' || n.type === 'arrow') {
          const [p0, p1] = pts ?? [[x, y], [x + w, y + nh]]
          const common = {
            key,
            fill: 'none',
            stroke: pal.stroke,
            strokeWidth: strokeW * 1.25,
            strokeLinecap: 'round',
            strokeDasharray: n.dashed ? `${6 * unit} ${4 * unit}` : undefined,
            markerEnd: n.type === 'arrow' ? `url(#${markerId})` : undefined,
          }
          if (n.curved) {
            const dx = p1[0] - p0[0]
            const dy = p1[1] - p0[1]
            const cx = (p0[0] + p1[0]) / 2 - dy * 0.18
            const cy = (p0[1] + p1[1]) / 2 + dx * 0.18
            return h('path', { ...common, d: `M ${p0[0]} ${p0[1]} Q ${cx} ${cy} ${p1[0]} ${p1[1]}` })
          }
          return h('line', { ...common, x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1] })
        }
        if (n.type === 'freehand' && Array.isArray(n.points) && n.points.length >= 2) {
          return h('polyline', {
            key,
            points: n.points.map(p => `${p[0]},${p[1]}`).join(' '),
            fill: 'none',
            stroke: pal.stroke,
            strokeWidth: strokeW * 1.3,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
          })
        }
        if (n.type === 'text') {
          const short = truncateSvgText(lbl, Math.max(w, 120 * unit), fontSize * 1.05, false)
          return short
            ? h('text', { key, x, y: y + fontSize * 1.1, fontSize: fontSize * 1.05, fontWeight: 500, fill: 'var(--dsw-alias-label-primary)' }, short)
            : null
        }
        if (n.type === 'sticky') {
          const lineH = bodyFontSize * 1.48
          const availH = Math.max(0, nh - 16 * unit)
          const lines = previewBodyLines(n, w - padX * 2, bodyFontSize, Math.min(5, Math.floor(availH / lineH)))
          return h('g', { key },
            h('rect', { x, y: y + 2 * unit, width: w, height: nh, rx: boxRadius, fill: 'rgba(15,23,42,.05)' }),
            h('g', { clipPath: clipUrl },
              h('rect', { x, y, width: w, height: nh, fill: pal.sticky }),
              lines.map((ln, li) => h('text', {
                key: li,
                x: x + padX,
                y: y + 10 * unit + li * lineH + bodyFontSize * 0.8,
                fontSize: bodyFontSize,
                fontWeight: li === 0 ? 600 : 400,
                fill: 'var(--dsw-alias-label-primary)',
              }, ln))),
            h('rect', { x, y, width: w, height: nh, rx: boxRadius, fill: 'none', stroke: pal.stroke, strokeOpacity: 0.72, strokeWidth: strokeW }))
        }
        const isCard = n.type === 'markdown' || n.type === 'canvas' || n.type === 'image'
        if (!isCard) {
          const short = truncateSvgText(lbl, w - padX * 2, fontSize, false)
          return h('g', { key },
            h('g', { clipPath: clipUrl },
              h('rect', { x, y, width: w, height: nh, fill: pal.fill }),
              short && h('text', {
                x: x + padX, y: y + Math.min(nh / 2, 16 * unit),
                dominantBaseline: 'central',
                fontSize, fontWeight: 500, fill: 'var(--dsw-alias-label-primary)',
              }, short)),
            h('rect', { x, y, width: w, height: nh, rx: boxRadius, fill: 'none', stroke: pal.stroke, strokeWidth: strokeW }))
        }
        const headerH = Math.min(nh, Math.max(22 * unit, fontSize * 2.1))
        const short = truncateSvgText(lbl, w - padX * 2, fontSize, true)
        const bodyY = y + headerH
        const bodyH = Math.max(0, nh - headerH)
        const lineH = bodyFontSize * 1.52
        const bodyPadY = 8 * unit
        const imgUrl = n.type === 'image' ? resolveMiniAssetUrl(memorialId, n.path, workspacePath) : ''
        const textLines = n.type === 'image'
          ? []
          : previewBodyLines(n, w - padX * 2, bodyFontSize, Math.min(5, Math.floor(Math.max(0, bodyH - bodyPadY * 2) / lineH)))
        return h('g', { key },
          h('rect', { x, y: y + 2 * unit, width: w, height: nh, rx: boxRadius, fill: 'rgba(15,23,42,.05)' }),
          h('g', { clipPath: clipUrl },
            h('rect', { x, y, width: w, height: nh, fill: 'var(--dsw-alias-bg-base)' }),
            h('rect', { x, y, width: w, height: headerH, fill: pal.fill }),
            bodyH > 2 * unit && h('line', {
              x1: x, y1: bodyY, x2: x + w, y2: bodyY,
              stroke: pal.stroke, strokeOpacity: 0.24, strokeWidth: hairline,
            }),
            short && h('text', {
              x: x + padX,
              y: y + headerH / 2,
              dominantBaseline: 'central',
              fontSize,
              fontWeight: 600,
              fill: 'var(--dsw-alias-label-primary)',
            }, short),
            n.type === 'image' && bodyH > 20 * unit && (imgUrl
              ? h('image', {
                href: imgUrl,
                x: x + 6 * unit,
                y: bodyY + 6 * unit,
                width: Math.max(1, w - 12 * unit),
                height: Math.max(1, bodyH - 12 * unit),
                preserveAspectRatio: 'xMidYMid meet',
              })
              : h('g', { opacity: 0.45 },
                h('rect', {
                  x: x + padX, y: bodyY + bodyPadY,
                  width: Math.max(1, w - padX * 2), height: Math.max(1, bodyH - bodyPadY * 2),
                  rx: boxRadius * 0.5, fill: pal.fill, stroke: pal.stroke, strokeOpacity: 0.35, strokeWidth: hairline,
                }),
                h('circle', { cx: x + padX + Math.min(w, bodyH) * 0.24, cy: bodyY + bodyPadY + Math.min(w, bodyH) * 0.24, r: Math.max(3 * unit, Math.min(w, bodyH) * 0.06), fill: pal.stroke }))),
            textLines.length > 0 && textLines.map((ln, li) => h('text', {
              key: li,
              x: x + padX,
              y: bodyY + bodyPadY + li * lineH + bodyFontSize * 0.85,
              fontSize: bodyFontSize,
              fill: 'var(--dsw-alias-label-secondary)',
            }, ln)),
            n.type !== 'image' && textLines.length === 0 && bodyH > 32 * unit && [0, 1, 2].map(li => h('rect', {
              key: `sk-${li}`,
              x: x + padX,
              y: bodyY + bodyPadY + li * 13 * unit,
              width: Math.max(0, (w - padX * 2) * (li === 2 ? 0.52 : li === 1 ? 0.84 : 0.72)),
              height: Math.max(3, 5 * unit),
              rx: Math.max(1.5, 2.5 * unit),
              fill: 'var(--dsw-alias-border-l2)',
              opacity: 0.55,
            }))),
          h('rect', {
            x, y, width: w, height: nh, rx: boxRadius,
            fill: 'none',
            stroke: pal.stroke,
            strokeOpacity: 0.78,
            strokeWidth: strokeW,
          }))
      })))
    }

    const isMemorialFsPath = raw => typeof raw === 'string' && MEMORIAL_FS_PATH_RE.test(raw.replace(/\\/g, '/'))

    function extractToolTouchesMemorial(toolName, args, meta, file, text) {
      if (toolName === 'memorial_submit' || toolName === 'mcp__memorial__memorial_submit') return true
      if (toolName === 'memorial_board' || toolName === 'mcp__memorial__memorial_board') return args?.action !== 'read'
      if (!FS_WRITE_TOOLS.has(toolName)) return false
      if (isMemorialFsPath(args?.path) || isMemorialFsPath(args?.file_path) || isMemorialFsPath(args?.filePath)) return true
      if (isMemorialFsPath(meta?.path) || isMemorialFsPath(file?.path)) return true
      if (typeof text === 'string' && text.includes('DSH_FS_COMMIT ') && MEMORIAL_FS_PATH_RE.test(text.replace(/\\/g, '/'))) return true
      return false
    }

    function getDshFsEventsBus(getFetch) {
      const host = typeof window !== 'undefined' ? window : null
      if (!host) return null
      const key = Symbol.for('dsh-plugins.dsh-fs.client-events.v1')
      const cur = host[key]
      if (cur && cur.version === 1 && typeof cur.subscribe === 'function') {
        if (typeof getFetch === 'function' && typeof cur.setFetch === 'function') cur.setFetch(getFetch)
        return cur
      }
      const subs = new Map()
      let fp = typeof getFetch === 'function' ? getFetch : null
      let ac = null
      let tm = null
      let wait = 1000
      let bound = false
      const any = () => { for (const s of subs.values()) if (s.size) return true; return false }
      const vis = () => typeof document === 'undefined' || document.visibilityState === 'visible'
      const stop = () => {
        if (tm) { clearTimeout(tm); tm = null }
        if (ac) { try { ac.abort() } catch {} ac = null }
      }
      const emit = ev => {
        if (!ev || typeof ev.mount !== 'string') return
        for (const k of [ev.mount, '*']) {
          const s = subs.get(k)
          if (s) for (const fn of s) { try { fn(ev) } catch {} }
        }
      }
      const start = () => {
        if (ac || !any() || !vis()) return
        const fn = (typeof fp === 'function' ? fp() : null) ?? (typeof fetch === 'function' ? fetch : null)
        if (typeof fn !== 'function' || typeof AbortController !== 'function' || typeof TextDecoder !== 'function') return
        const c = new AbortController()
        ac = c
        void (async () => {
          try {
            const res = await fn('dsh-fs/events', { headers: { accept: 'text/event-stream' }, cache: 'no-store', signal: c.signal })
            if (!res?.ok || !res.body?.getReader) throw new Error('stream')
            wait = 1000
            const r = res.body.getReader()
            const dec = new TextDecoder()
            let buf = ''
            try {
              for (;;) {
                const { done, value } = await r.read()
                if (done || c.signal.aborted) break
                buf += dec.decode(value, { stream: true }).replaceAll('\r\n', '\n')
                if (buf.length > 65536) buf = buf.slice(-32768)
                for (let i = buf.indexOf('\n\n'); i >= 0; i = buf.indexOf('\n\n')) {
                  const blk = buf.slice(0, i)
                  buf = buf.slice(i + 2)
                  const data = blk.split('\n').filter(l => l.startsWith('data:')).map(l => l.slice(5).trimStart()).join('\n')
                  if (data) { try { emit(JSON.parse(data)) } catch {} }
                }
              }
            } finally { try { r.releaseLock() } catch {} }
          } catch {} finally {
            if (ac === c) {
              ac = null
              if (!c.signal.aborted && any() && vis() && !tm) {
                const d = wait
                wait = Math.min(wait * 2, 15000)
                tm = setTimeout(() => { tm = null; start() }, d)
              }
            }
          }
        })()
      }
      const onVis = () => { if (vis()) { wait = 1000; start() } else stop() }
      const sync = () => {
        if (any()) {
          if (!bound && typeof document !== 'undefined') { document.addEventListener?.('visibilitychange', onVis); bound = true }
          if (vis()) start()
          else stop()
        } else {
          stop()
          if (bound && typeof document !== 'undefined') { document.removeEventListener?.('visibilitychange', onVis); bound = false }
        }
      }
      const hub = {
        version: 1,
        setFetch(fn) { if (!fp && typeof fn === 'function') fp = fn },
        subscribe(mounts, fn) {
          if (typeof fn !== 'function') return () => {}
          const list = typeof mounts === 'string' ? (mounts ? [mounts] : []) : (Array.isArray(mounts) ? mounts.filter(m => typeof m === 'string' && m) : [])
          if (!list.length) return () => {}
          for (const m of list) {
            let s = subs.get(m)
            if (!s) { s = new Set(); subs.set(m, s) }
            s.add(fn)
          }
          sync()
          return () => {
            for (const m of list) {
              const s = subs.get(m)
              if (s) { s.delete(fn); if (!s.size) subs.delete(m) }
            }
            sync()
          }
        },
      }
      host[key] = hub
      return hub
    }

    const memorialSentRule = {
      id: 'memorial',
      order: 25,
      match(text, index) {
        MEMORIAL_REF_RE.lastIndex = index
        const m = MEMORIAL_REF_RE.exec(text)
        if (!m) return undefined
        return {
          id: 'memorial',
          start: m.index,
          end: m.index + m[0].length,
          data: {
            memorialId: m[1],
            version: Number(m[2]) || 1,
            focusIds: m[3] ? m[3].split(',').filter(Boolean) : [],
            title: m[4],
          },
        }
      },
    }

    function IconMemorial({ size = 16, className }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.45, strokeLinecap: 'round', strokeLinejoin: 'round', className, 'aria-hidden': true,
      },
      h('path', { d: 'M5 4.5C5 3.67 5.67 3 6.5 3h11c.83 0 1.5.67 1.5 1.5v15c0 .83-.67 1.5-1.5 1.5h-11c-.83 0-1.5-.67-1.5-1.5v-15Z' }),
      h('path', { d: 'M9 3v18' }),
      h('path', { d: 'M12.5 8h4' }),
      h('path', { d: 'M12.5 12h4' }),
      h('path', { d: 'M12.5 16h1.5' }),
      h('circle', { cx: 16.2, cy: 16, r: 1.05 }))
    }

    function useSlice(store, sel, eq = Object.is) {
      const ref = React.useRef({ h: false, s: null, v: undefined })
      return React.useSyncExternalStore(store.subscribe, () => {
        const s = store.getSnapshot()
        const c = ref.current
        if (c.h && c.s === s) return c.v
        const v = sel(s)
        if (c.h && eq(c.v, v)) { c.s = s; return c.v }
        c.h = true; c.s = s; c.v = v
        return v
      })
    }

    function isAwaitingRevision(item) {
      return Boolean(
        item
        && item.reviewStatus !== 'done'
        && item.lastDispatch
        && item.lastDispatch.mode === 'revise'
        && item.lastDispatch.observedVersion >= (item.revisions?.at(-1)?.baseVersion ?? item.currentVersion),
      )
    }

    function countPendingBreakdown(snap) {
      const list = snap.state?.memorials ?? []
      let decision = 0
      let unread = 0
      for (const item of list) {
        if (isAwaitingRevision(item)) continue
        if (item.reviewStatus === 'needs-decision') decision += 1
        else if (item.reviewStatus === 'unread') unread += 1
      }
      return { total: decision + unread, decision, unread }
    }

    function createMemorialStore(ctx) {
      let snap = {
        loaded: false,
        loading: false,
        error: null,
        rev: 0,
        state: { version: 1, rev: 0, memorials: [] },
        runtime: {},
        selectedMemorialId: null,
        selectedBySession: {},
        focusTarget: null,
        generating: {},
      }
      const listeners = new Set()
      const genControllers = new Map()
      let channel = null
      let unsubFsEvents = null
      let lastWakeAt = 0
      let reqSeq = 0
      let focusSeq = 0
      let inFlight = null
      let inFlightKey = ''
      let refreshTimer = null
      let disposed = false

      const emit = next => { snap = next; for (const fn of listeners) fn() }
      const getFetch = () => (typeof fetch === 'function' ? fetch : (ctx.get?.('fetch') ?? globalThis.fetch))
      const broadcast = rev => {
        if (channel && typeof BroadcastChannel === 'function') {
          try { BroadcastChannel.prototype.postMessage.call(channel, { type: 'sync', rev }) } catch {}
        }
      }

      const applyJson = json => {
        if (!json || typeof json !== 'object' || (typeof json.rev === 'number' && json.rev < snap.rev)) return
        const nextState = !json.unchanged && json.state ? json.state : snap.state
        const memorials = nextState?.memorials ?? []
        const idSet = new Set(memorials.map(m => m.id))
        const keepSelected = snap.selectedMemorialId && (idSet.has(snap.selectedMemorialId) || snap.focusTarget?.navigate)
          ? snap.selectedMemorialId
          : (memorials[0]?.id ?? null)
        const prevBySession = snap.selectedBySession ?? {}
        let nextBySession = prevBySession
        for (const [sid, mid] of Object.entries(prevBySession)) {
          if (!idSet.has(mid) && !(snap.focusTarget?.navigate && snap.focusTarget.memorialId === mid)) {
            if (nextBySession === prevBySession) nextBySession = { ...prevBySession }
            delete nextBySession[sid]
          }
        }
        emit({
          ...snap,
          loaded: true,
          loading: false,
          error: null,
          rev: typeof json.rev === 'number' ? json.rev : (nextState?.rev ?? snap.rev),
          state: nextState,
          runtime: json.runtime && typeof json.runtime === 'object' ? json.runtime : snap.runtime,
          selectedMemorialId: keepSelected,
          selectedBySession: nextBySession,
        })
      }

      async function requestJson(url, options) {
        const fn = getFetch()
        if (typeof fn !== 'function') throw new Error('fetch unavailable')
        const res = await fn(url, options)
        const json = await res.json().catch(() => null)
        if (!res.ok || json?.ok === false) {
          const error = new Error(json?.message || json?.error || `HTTP ${res.status}`)
          error.status = res.status
          error.code = json?.code
          if (json?.code === 'board_conflict') error.board = json.board
          if (json?.code === 'review_conflict') void refresh({ force: true })
          if (json?.runtime) error.runtime = json.runtime
          throw error
        }
        return json
      }

      async function refresh({ force = false, sessionId = '' } = {}) {
        const fn = getFetch()
        if (typeof fn !== 'function') return snap
        const key = `${force ? 1 : 0}:${sessionId}`
        if (inFlight && inFlightKey === key && !force) return inFlight
        const seq = ++reqSeq
        if (!snap.loading) emit({ ...snap, loading: true, error: null })
        const params = new URLSearchParams()
        if (!force && snap.loaded && snap.rev > 0) params.set('sinceRev', String(snap.rev))
        if (sessionId) params.set('sessionId', sessionId)
        const qs = params.toString()
        const run = (async () => {
          try {
            const json = await requestJson(qs ? `${STATE_URL}?${qs}` : STATE_URL, { cache: 'no-store' })
            if (!disposed && seq >= reqSeq) applyJson(json)
            return json
          } catch (err) {
            if (!disposed && seq >= reqSeq) emit({ ...snap, loading: false, error: errMsg(err) })
            return null
          } finally {
            if (inFlight === run) { inFlight = null; inFlightKey = '' }
          }
        })()
        inFlight = run
        inFlightKey = key
        return run
      }

      function scheduleRefresh(sessionId = '') {
        if (disposed) return
        if (refreshTimer) clearTimeout(refreshTimer)
        refreshTimer = setTimeout(() => {
          refreshTimer = null
          if (!disposed && !(typeof document !== 'undefined' && document.hidden)) {
            void refresh({ force: true, sessionId })
          }
        }, 220)
      }

      async function operate(op, { keepalive = false } = {}) {
        const body = JSON.stringify(op ?? {})
        const json = await requestJson(OP_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body,
          ...(keepalive && new TextEncoder().encode(body).length <= 65536 ? { keepalive: true } : {}),
        })
        reqSeq += 1
        applyJson(json)
        broadcast(snap.rev)
        return json
      }

      async function collect(sessionId, options = {}) {
        const body = {
          sessionId,
          ...(options?.memorialId ? { memorialId: options.memorialId } : {}),
          ...(options?.createNew === true ? { createNew: true } : {}),
        }
        const json = await requestJson(COLLECT_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(body),
        })
        reqSeq += 1
        applyJson(json)
        if (json?.memorial?.id) selectSessionMemorial(sessionId, json.memorial.id)
        broadcast(snap.rev)
        return json
      }

      async function readArtifact(memorialId, attachmentId, version) {
        const params = new URLSearchParams({ memorialId, attachmentId })
        if (Number.isInteger(version) && version > 0) params.set('version', String(version))
        const json = await requestJson(`${ARTIFACT_URL}?${params.toString()}`, { cache: 'no-store' })
        return json.artifact
      }

      async function uploadAsset(payload) {
        const json = await requestJson(UPLOAD_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload ?? {}),
        })
        if (json.state) {
          reqSeq += 1
          applyJson(json)
          broadcast(snap.rev)
        }
        return json
      }

      async function dispatch(payload) {
        try {
          const json = await requestJson(DISPATCH_URL, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload ?? {}),
          })
          reqSeq += 1
          applyJson(json)
          broadcast(snap.rev)
          return json
        } catch (err) {
          if (err?.runtime && typeof err.runtime === 'object') {
            emit({ ...snap, runtime: { ...snap.runtime, ...err.runtime } })
          }
          throw err
        }
      }

      async function getSettings(sessionId = '') {
        const qs = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : ''
        return requestJson(`${SETTINGS_URL}${qs}`, { cache: 'no-store' })
      }

      async function saveSettings(payload) {
        const json = await requestJson(SETTINGS_URL, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload ?? {}),
        })
        reqSeq += 1
        applyJson(json)
        broadcast(snap.rev)
        return json
      }

      function setGenerating(key, value) {
        const next = { ...snap.generating }
        if (value) next[key] = value
        else delete next[key]
        emit({ ...snap, generating: next })
      }

      function cancelGenerate(key) {
        const raw = String(key || '')
        if (!raw) return
        const resolved = genControllers.has(raw) || raw in (snap.generating ?? {})
          ? raw
          : (genControllers.has(`new:${raw}`) || `new:${raw}` in (snap.generating ?? {}) ? `new:${raw}` : raw)
        const ctrl = genControllers.get(resolved)
        if (ctrl) {
          ctrl.abort()
          genControllers.delete(resolved)
        }
        setGenerating(resolved, null)
      }

      async function generate(payload) {
        const sid = String(payload?.sessionId || '')
        if (!sid) throw new Error('sessionId is required')
        const genKey = payload?.memorialId && !payload?.createNew ? String(payload.memorialId) : `new:${sid}`
        const prevCtrl = genControllers.get(genKey)
        if (prevCtrl) prevCtrl.abort()
        const ctrl = typeof AbortController === 'function' ? new AbortController() : null
        if (ctrl) genControllers.set(genKey, ctrl)
        setGenerating(genKey, { startedAt: Date.now(), error: null })
        try {
          const json = await requestJson(GENERATE_URL, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload ?? {}),
            ...(ctrl ? { signal: ctrl.signal } : {}),
          })
          reqSeq += 1
          applyJson(json)
          if (json?.memorial?.id) selectSessionMemorial(sid, json.memorial.id)
          broadcast(snap.rev)
          setGenerating(genKey, null)
          return json
        } catch (err) {
          const aborted = err?.name === 'AbortError'
          setGenerating(genKey, aborted ? null : { startedAt: 0, error: errMsg(err) })
          throw err
        } finally {
          if (ctrl && genControllers.get(genKey) === ctrl) genControllers.delete(genKey)
        }
      }

      function selectMemorial(id) {
        const nextId = id || null
        emit({ ...snap, selectedMemorialId: nextId, focusTarget: nextId ? { memorialId: nextId, seq: ++focusSeq } : null })
      }

      function selectSessionMemorial(sessionId, memorialId) {
        const sid = typeof sessionId === 'string' ? sessionId.trim() : ''
        const mid = memorialId || null
        if (!sid) {
          if (mid) selectMemorial(mid)
          return
        }
        const prevMid = snap.selectedBySession?.[sid] ?? null
        if (prevMid === mid && (!mid || snap.selectedMemorialId === mid)) return
        const nextBySession = { ...snap.selectedBySession }
        if (mid) nextBySession[sid] = mid
        else delete nextBySession[sid]
        emit({
          ...snap,
          ...(mid ? { selectedMemorialId: mid } : {}),
          selectedBySession: nextBySession,
          focusTarget: null,
        })
      }

      function setFocusTarget(target) {
        focusSeq += 1
        const mid = target?.memorialId || null
        const existing = mid ? (snap.state?.memorials ?? []).find(m => m.id === mid) : null
        const targetSid = (typeof target?.sessionId === 'string' && target.sessionId.trim())
          ? target.sessionId.trim()
          : (existing?.sessionId || '')
        const nextBySession = mid && targetSid
          ? { ...snap.selectedBySession, [targetSid]: mid }
          : snap.selectedBySession
        emit({
          ...snap,
          ...(mid ? { selectedMemorialId: mid } : {}),
          selectedBySession: nextBySession,
          focusTarget: target ? { ...target, seq: focusSeq } : null,
        })
      }

      const viewActionsBySession = new Map()
      let pendingViewSwitch = null
      let hasViewBridge = false

      function registerViewBridge(active) {
        hasViewBridge = Boolean(active)
      }

      function applyViewActions(sessionId, view, focus, actions) {
        try { ctx.get?.('uiConversation')?.binding?.(sessionId)?.activate?.(view) } catch {}
        if (typeof actions?.openView === 'function') {
          actions.openView(view, focus)
          return true
        }
        if (typeof actions?.setView === 'function') {
          actions.setView(view)
          return true
        }
        return false
      }

      function bindSessionViewActions(sessionId, actions) {
        if (!sessionId || !actions) return () => {}
        viewActionsBySession.set(sessionId, actions)
        if (pendingViewSwitch && pendingViewSwitch.sessionId === sessionId && Date.now() - pendingViewSwitch.ts < 4000) {
          const pending = pendingViewSwitch
          pendingViewSwitch = null
          applyViewActions(sessionId, pending.view, pending.focus, actions)
        }
        return () => {
          if (viewActionsBySession.get(sessionId) === actions) {
            viewActionsBySession.delete(sessionId)
          }
        }
      }

      function tryDomSelectView(viewLabel) {
        if (!viewLabel || typeof document === 'undefined') return false
        const tabs = document.querySelectorAll('[data-conversation-tabs] button[role="tab"]')
        for (const tab of tabs) {
          if ((tab.textContent || '').trim() === viewLabel) {
            tab.click()
            return true
          }
        }
        return false
      }

      function switchConversationView(sessionId, view, focus = '', directActions = null, viewLabel = '') {
        if (!sessionId || !view) return false
        const actions = directActions || viewActionsBySession.get(sessionId)
        if (actions && applyViewActions(sessionId, view, focus, actions)) return true
        try { ctx.get?.('uiConversation')?.binding?.(sessionId)?.activate?.(view) } catch {}
        if (hasViewBridge) {
          pendingViewSwitch = { sessionId, view, focus, ts: Date.now() }
          return true
        }
        if (viewLabel && tryDomSelectView(viewLabel)) return true
        return false
      }

      function openPanel(memorialId, target = null) {
        const nextId = memorialId || target?.memorialId || null
        if (nextId) setFocusTarget({ ...target, memorialId: nextId, navigate: true })
        else setFocusTarget(target ? { ...target, navigate: true } : null)
        ctx.layout?.selectPanel?.(PANEL_ID)
        void refresh({ force: true })
      }

      function openSession(sessionId, view = 'chat', viewLabel = '') {
        if (!sessionId) return
        const uiWorkspace = ctx.get?.('uiWorkspace')
        if (typeof uiWorkspace?.openSession !== 'function' || uiWorkspace.openSession(sessionId) === false) return false
        ctx.layout?.selectPanel?.(null)
        if (view) switchConversationView(sessionId, view, '', null, viewLabel)
        return true
      }

      function jumpToMemorial({ memorialId, version, focusIds = [], sessionId = '', convActions = null, viewLabel = '', diffFrom = null, diffTo = null, source = null }) {
        const existing = (snap.state?.memorials ?? []).find(m => m.id === memorialId)
        const targetSid = existing ? (existing.sessionId || '') : (sessionId || '')
        const baseTarget = {
          memorialId,
          version,
          focusIds,
          source: source ?? (sessionId ? { panelId: 'chat', target: { sessionId } } : null),
          navigate: true,
          ...(Number.isInteger(diffFrom) ? { diffFrom } : {}),
          ...(Number.isInteger(diffTo) ? { diffTo } : {}),
        }
        setFocusTarget({ ...baseTarget, ...(targetSid ? { sessionId: targetSid } : {}) })
        if (targetSid) {
          try {
            const uiWorkspace = ctx.get?.('uiWorkspace')
            if (typeof uiWorkspace?.openSession === 'function') uiWorkspace.openSession(targetSid)
            const switched = switchConversationView(targetSid, VIEW_ID, memorialId || '', convActions, viewLabel)
            if (switched) {
              ctx.layout?.selectPanel?.(null)
              const capturedSeq = focusSeq
              void refresh({ force: true, sessionId: targetSid }).then(nextSnap => {
                if (disposed || focusSeq !== capturedSeq || !memorialId) return
                const found = (nextSnap?.state?.memorials ?? []).find(m => m.id === memorialId)
                if (found && found.sessionId !== targetSid) {
                  if (found.sessionId) jumpToMemorial({ memorialId, version, focusIds, sessionId: found.sessionId, viewLabel, diffFrom, diffTo, source: baseTarget.source })
                  else openPanel(memorialId, baseTarget)
                }
              }).catch(() => {})
              return
            }
            if (typeof document === 'undefined' && ctx.get?.('uiConversation')?.binding) {
              ctx.layout?.selectPanel?.(null)
              void refresh({ force: true, sessionId: targetSid })
              return
            }
          } catch {}
        }
        openPanel(memorialId, baseTarget)
      }

      const onWake = () => {
        if (disposed || (typeof document !== 'undefined' && document.hidden)) return
        const now = Date.now()
        if (now - lastWakeAt < 3000) return
        lastWakeAt = now
        void refresh()
      }

      if (typeof BroadcastChannel === 'function') {
        try {
          channel = new BroadcastChannel(CHANNEL_NAME)
          channel.addEventListener('message', ev => {
            if (disposed) return
            const remoteRev = ev?.data?.rev
            if (typeof remoteRev === 'number' && remoteRev > snap.rev) scheduleRefresh()
          })
        } catch { channel = null }
      }

      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('focus', onWake)
      }
      if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
        document.addEventListener('visibilitychange', onWake)
      }

      return {
        subscribe(fn) {
          listeners.add(fn)
          if (!disposed && !unsubFsEvents && listeners.size === 1) {
            unsubFsEvents = getDshFsEventsBus(getFetch)?.subscribe(['memorials'], ev => {
              if (disposed) return
              if (typeof ev?.rev !== 'number' || ev.rev > snap.rev) scheduleRefresh()
            }) ?? null
          }
          return () => {
            listeners.delete(fn)
            if (listeners.size === 0 && unsubFsEvents) {
              unsubFsEvents()
              unsubFsEvents = null
            }
          }
        },
        getSnapshot: () => snap,
        refresh,
        scheduleRefresh,
        operate,
        collect,
        readArtifact,
        uploadAsset,
        dispatch,
        getSettings,
        saveSettings,
        generate,
        cancelGenerate,
        selectMemorial,
        selectSessionMemorial,
        setFocusTarget,
        registerViewBridge,
        bindSessionViewActions,
        openPanel,
        openSession,
        jumpToMemorial,
        dispose() {
          disposed = true
          viewActionsBySession.clear()
          pendingViewSwitch = null
          hasViewBridge = false
          for (const ctrl of genControllers.values()) ctrl.abort()
          genControllers.clear()
          if (refreshTimer) { clearTimeout(refreshTimer); refreshTimer = null }
          if (unsubFsEvents) { unsubFsEvents(); unsubFsEvents = null }
          if (channel) { try { channel.close() } catch {} channel = null }
          if (typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
            window.removeEventListener('focus', onWake)
          }
          if (typeof document !== 'undefined' && typeof document.removeEventListener === 'function') {
            document.removeEventListener('visibilitychange', onWake)
          }
          listeners.clear()
        },
      }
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

    return {
      name: 'dsh-memorial',
      inject: ['slots', 'locale', 'layout', 'sidebarRight'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'en', EN), 'memorial: en')
        ctx.effect(() => ctx.locale.register(NS, 'zh', ZH), 'memorial: zh')
        const t = ctx.locale.bind(NS)
        const cleanups = []
        const store = createMemorialStore(ctx)
        cleanups.push(() => store.dispose())
        const navBus = getPanelNavBus()
        const applyNavEntry = (entry, switchPanel) => {
          const target = entry?.target ?? {}
          const memorialId = typeof target.memorialId === 'string' && target.memorialId
            ? target.memorialId
            : (typeof target.id === 'string' && target.id ? target.id : null)
          const version = Number.isInteger(target.version) && target.version > 0 ? target.version : undefined
          const focusIds = Array.isArray(target.focusIds) ? target.focusIds : []
          const source = target.source ?? (target.sessionId && !target.inbox
            ? { panelId: 'chat', target: { sessionId: target.sessionId } } : null)
          if (target.conversation && target.sessionId && memorialId) {
            store.jumpToMemorial({ memorialId, version, sessionId: target.sessionId, focusIds, source, diffFrom: target.diffFrom, diffTo: target.diffTo })
            return true
          }
          const payload = memorialId
            ? { memorialId, version, focusIds, source, inbox: target.inbox, diffFrom: target.diffFrom, diffTo: target.diffTo, navigate: true }
            : null
          if (switchPanel) {
            store.openPanel(memorialId, payload)
          } else if (payload) {
            store.setFocusTarget(payload)
            void store.refresh({ force: true })
          }
          return true
        }
        if (navBus) {
          cleanups.push(navBus.subscribe(PANEL_ID, entry => applyNavEntry(entry, true)))
          const pendingNav = navBus.peek(PANEL_ID)
          if (pendingNav && Date.now() - pendingNav.ts < 15000) applyNavEntry(pendingNav, false)
        }
        const syncedCalls = new Set()
        const markSyncedAndRefresh = (cid, sid = '') => {
          if (!cid || syncedCalls.has(cid)) return
          syncedCalls.add(cid)
          if (syncedCalls.size > 120) {
            const first = syncedCalls.values().next().value
            if (first !== undefined) syncedCalls.delete(first)
          }
          store.scheduleRefresh(sid)
        }

        ctx.effect(() => () => {
          syncedCalls.clear()
          while (cleanups.length) cleanups.pop()?.()
        }, 'memorial: cleanup')

        const wrapTip = (label, child, side = 'bottom') => (Tooltip
          ? h(Tooltip, { label, side, portal: true, delayMs: 400 }, child)
          : child)

        let viewsObj = null
        let pagePromise = null
        const pageListeners = new Set()
        const api = { ctx, store, IconMemorial, useSlice, shallowEq }

        const initViews = mod => {
          if (!viewsObj) {
            const factory = typeof mod === 'function' ? mod : (mod?.createMemorialViews ?? mod?.createPage ?? mod?.default)
            const built = typeof factory === 'function' ? factory(api) : mod
            if (built && typeof built === 'object') {
              viewsObj = built
              if (typeof built.dispose === 'function') cleanups.push(built.dispose)
            }
          }
          return viewsObj
        }

        const loadViews = () => {
          if (viewsObj) return Promise.resolve(viewsObj)
          if (!pagePromise && typeof require.async === 'function') {
            pagePromise = require.async('./client.page.js').then(mod => {
              const built = initViews(mod)
              for (const fn of pageListeners) fn()
              return built
            }, err => { pagePromise = null; throw err })
          }
          return pagePromise
        }

        function createLazyView(pickName) {
          function ViewLoader(props) {
            const [err, setErr] = React.useState(null)
            const [, setTick] = React.useState(0)
            const load = () => {
              setErr(null)
              loadViews()?.catch(e => setErr(e?.message || t('loadFailed')))
            }
            React.useEffect(() => {
              const onReady = () => setTick(n => n + 1)
              pageListeners.add(onReady)
              if (!viewsObj) load()
              return () => { pageListeners.delete(onReady) }
            }, [])
            const Comp = viewsObj?.[pickName]
            if (Comp) return h(Comp, props)
            return h('div', { className: 'mmc-loading', 'data-error': err ? '' : undefined },
              h('span', { role: err ? 'alert' : 'status' }, err || t('loading')),
              err ? h(Button, { size: 'sm', variant: 'outline', onClick: load }, t('retryLoad')) : null)
          }
          return function LazyMemorialView(props) {
            if (typeof require.syncChunk === 'function') {
              const built = initViews(require.syncChunk('./client.page.js'))
              const Comp = built?.[pickName]
              return Comp ? Comp(props) : null
            }
            const Comp = viewsObj?.[pickName]
            return Comp ? h(Comp, props) : h(ViewLoader, props)
          }
        }

        const LazyInboxPage = createLazyView('InboxPage')
        const LazyConversationView = createLazyView('ConversationMemorialView')
        const LazySettingsSection = createLazyView('SettingsSection')

        function SidebarPendingBadge({ wide, t: stT }) {
          const tr = stT ?? t
          const counts = useSlice(store, countPendingBreakdown, shallowEq)
          React.useEffect(() => {
            if (!store.getSnapshot().loaded && !(typeof document !== 'undefined' && document.hidden)) {
              void store.refresh()
            }
          }, [])
          if (counts.total <= 0) return null
          const tipText = counts.decision > 0 && counts.unread > 0
            ? tf(tr, 'badgeBoth', { d: counts.decision, u: counts.unread })
            : counts.decision > 0
              ? tf(tr, 'badgeDecision', { n: counts.decision })
              : tf(tr, 'badgePending', { n: counts.unread })
          const badge = h('span', {
            className: 'mmc-bd', role: 'img', 'aria-label': tipText,
            'data-wide': wide ? '' : undefined,
          }, counts.total > 99 ? '99+' : String(counts.total))
          return wrapTip(tipText, badge, 'right')
        }

        function SentMemorialChip({ node, interactive, sessionId }) {
          const data = node?.data ?? {}
          const focusSuffix = Array.isArray(data.focusIds) && data.focusIds.length > 0
            ? ` · ${tf(t, 'chipAnnotations', { n: data.focusIds.length })}`
            : ''
          const label = `${t('chipPrefix')} · ${data.title || data.memorialId} v${data.version || 1}${focusSuffix}`
          const activate = () => store.jumpToMemorial({
            memorialId: data.memorialId,
            version: data.version || 1,
            focusIds: data.focusIds ?? [],
            sessionId: sessionId || '',
            viewLabel: t('view'),
          })
          if (ReferenceChip) {
            return h('span', { className: 'mmc-ref-wrap' },
              h(ReferenceChip, {
                label,
                title: t('chipTip'),
                onActivate: interactive === false ? undefined : activate,
              }))
          }
          return h('button', {
            type: 'button',
            className: 'mmc-ref-btn',
            title: t('chipTip'),
            disabled: interactive === false,
            onClick: activate,
          }, h(IconMemorial, { size: 12 }), label)
        }

        const memorialFsEventDef = {
          kind: 'memorial-fs-refresh',
          match(event) {
            if (event?.type === 'turn/start') return { id: String(event.data?.turn ?? 0), role: 'start' }
            if (event?.type === 'tool/call') return { id: String(event.data?.turn ?? 0), role: 'update' }
            if (event?.type === 'tool/result' && event.surfaceOp === 'append') {
              return { id: String(event.data?.turn ?? 0), role: 'update' }
            }
            return null
          },
          start(_context, match) {
            return { turn: match.event.data?.turn ?? 0, calls: new Map() }
          },
          update(context, match) {
            const ev = match.event
            if (ev.type === 'tool/call') {
              const name = ev.data?.name ?? ev.data?.toolName ?? ''
              if (!FS_WRITE_TOOLS.has(name) && name !== 'memorial_submit' && name !== 'memorial_board' && name !== 'mcp__memorial__memorial_submit' && name !== 'mcp__memorial__memorial_board') {
                return context.state
              }
              let parsedArgs = {}
              const rawArgs = ev.data?.arguments ?? ev.data?.args
              if (rawArgs && typeof rawArgs === 'object') parsedArgs = rawArgs
              else if (typeof rawArgs === 'string') {
                try {
                  const obj = JSON.parse(rawArgs)
                  if (obj && typeof obj === 'object' && !Array.isArray(obj)) parsedArgs = obj
                } catch {}
              }
              const calls = new Map(context.state.calls)
              calls.set(String(ev.data?.callId ?? ''), { name, args: parsedArgs })
              return { ...context.state, calls }
            }
            if (ev.type !== 'tool/result') return context.state
            const message = ev.data?.message
            if (message?.isError === true) return context.state
            const callId = String(message?.source?.callId ?? ev.data?.callId ?? '')
            const call = context.state.calls.get(callId)
            if (!call) return context.state
            const content = Array.isArray(message?.content)
              ? message.content.filter(b => b?.type === 'text').map(b => b.text).join('\n')
              : ''
            if (extractToolTouchesMemorial(call.name, call.args, ev.data?.meta, ev.data?.file, content)) {
              markSyncedAndRefresh(callId || `seq:${ev.seq}`, context.sessionId ?? '')
            }
            return context.state
          },
        }

        function InlineMemorialPill({ text, token, fallback, sessionId, t: slotT }) {
          const memorialId = token?.data?.memorialId || text || ''
          const selector = React.useMemo(() => {
            let last = null
            return () => {
              const s = store.getSnapshot()
              const mem = (s.state?.memorials ?? []).find(m => m.id === memorialId) ?? null
              const loaded = Boolean(s.loaded)
              if (last && last.memorial === mem && last.loaded === loaded) return last
              last = { memorial: mem, loaded }
              return last
            }
          }, [memorialId])
          const { memorial, loaded } = React.useSyncExternalStore(store.subscribe, selector)

          React.useEffect(() => {
            if (!loaded && !(typeof document !== 'undefined' && document.hidden)) void store.refresh()
          }, [loaded])

          if (!memorial) return fallback
          const tr = typeof slotT === 'function' ? slotT : t
          const latestRev = Array.isArray(memorial.revisions) && memorial.revisions.length > 0
            ? memorial.revisions[memorial.revisions.length - 1]
            : null
          const version = latestRev?.version || memorial.currentVersion || 1
          const fullTitle = memorial.title || memorial.id
          const shortTitle = truncateInlineLabel(fullTitle, 32)
          const summary = String(latestRev?.summary?.conclusion || latestRev?.summary?.tldr || memorial.summary || '').replace(/\s+/g, ' ').trim()
          const updatedText = formatInlineTime(memorial.updatedAt || latestRev?.createdAt || memorial.createdAt, tr)
          const statusInfo = memorial.frozen
            ? { tone: 'done', label: tr('cardFrozen') }
            : memorial.reviewStatus === 'needs-decision'
              ? { tone: 'decision', label: tr('inlDecision') }
              : memorial.reviewStatus === 'unread'
                ? { tone: 'unread', label: tr('inlUnread') }
                : { tone: 'done', label: tr('inlDone') }

          const openMemorial = e => {
            e?.stopPropagation?.()
            store.jumpToMemorial({
              memorialId: memorial.id,
              version,
              sessionId: sessionId || memorial.sessionId || '',
              viewLabel: tr('view'),
            })
          }

          const anchor = h('button', {
            type: 'button',
            className: 'mmc-inl',
            'aria-label': `${fullTitle} (${memorial.id})`,
            onClick: openMemorial,
          }, h('span', { className: 'mmc-inl-dot', 'data-tone': statusInfo.tone, 'aria-hidden': true }), shortTitle)

          if (!HoverCard) return anchor
          const content = h('div', { className: 'mmc-hc' },
            h('div', { className: 'mmc-hc-hd' },
              h('span', { className: 'mmc-hc-ttl', title: fullTitle }, fullTitle),
              h('span', { className: 'mmc-hc-st' },
                h('span', { className: 'mmc-inl-dot', 'data-tone': statusInfo.tone, 'aria-hidden': true }),
                h('span', null, statusInfo.label))),
            summary ? h('div', { className: 'mmc-hc-sum', title: summary }, summary) : null,
            h('div', { className: 'mmc-hc-meta' },
              h('span', { className: 'mmc-hc-id', title: memorial.id }, memorial.id),
              h('span', { 'aria-hidden': true }, '·'),
              h('span', null, tf(tr, 'tvVersion', { v: version })),
              updatedText ? h('span', { 'aria-hidden': true }, '·') : null,
              updatedText ? h('span', { className: 'mmc-hc-time' }, updatedText) : null),
            h('div', { className: 'mmc-hc-acts' },
              Button
                ? h(Button, { size: 'sm', variant: 'outline', onClick: openMemorial }, tr('inlOpen'))
                : h('button', { type: 'button', className: 'mmc-hc-btn', onClick: openMemorial }, tr('inlOpen'))))

          return h(HoverCard, { inline: true, fitContent: true, openDelayMs: 260, anchor, content })
        }

        ctx.inject?.(['uiConversation'], convCtx => {
          if (typeof convCtx.uiConversation?.userText?.register === 'function') {
            convCtx.effect(() => convCtx.uiConversation.userText.register(memorialSentRule), 'memorial: userText rule')
          }
          if (typeof convCtx.uiConversation?.markdownInline?.register === 'function') {
            convCtx.effect(() => convCtx.uiConversation.markdownInline.register(memorialInlineRule), 'memorial: markdown inline rule')
          }
          if (typeof convCtx.uiConversation?.events?.register === 'function') {
            convCtx.effect(() => convCtx.uiConversation.events.register(memorialFsEventDef), 'memorial: fs tool refresh')
          }
        })

        ctx.slots.inject('conversation.user.text.node', () => ctx.slots.register({
          name: 'conversation.user.text.node',
          key: 'memorial',
          priority: 100,
          locale: NS,
          inject: sessionId => ({ sessionId }),
        }, SentMemorialChip))

        ctx.slots.inject('conversation.chat.markdown.inline', () => ctx.slots.register({
          name: 'conversation.chat.markdown.inline',
          key: 'memorial',
          locale: NS,
        }, InlineMemorialPill))

        function MemorialToolRow({ toolName, phase, block, inspect, sessionId, useDisclosure, t: stT }) {
          const tr = stT ?? t
          const { expanded, toggle } = useDisclosure()
          const settled = phase === 'result' && block && 'kind' in block
          const call = settled ? block.call : block
          let args = {}
          try {
            const parsed = JSON.parse(call?.argsRaw ?? '{}')
            if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) args = parsed
          } catch {}
          const text = settled && Array.isArray(block.content)
            ? block.content.filter(i => i.type === 'text').map(i => i.text).join('\n')
            : ''
          let payload = null
          if (text) { try { payload = JSON.parse(text) } catch {} }
          const isSubmit = toolName === 'memorial_submit' || toolName === 'mcp__memorial__memorial_submit'
          const isBoard = toolName === 'memorial_board' || toolName === 'mcp__memorial__memorial_board'
          const shouldRefresh = extractToolTouchesMemorial(toolName, args, block?.meta, block?.file, text)
          const st = phase === 'preparing' ? 'preparing'
            : !settled ? 'running'
              : block.error?.code === 'interrupted' ? 'stopped'
                : (block.isError || payload?.ok === false) ? 'error' : 'ok'

          React.useEffect(() => {
            if (!shouldRefresh || st !== 'ok') return
            const cid = call?.id || `${toolName}:${payload?.memorialId ?? ''}:${payload?.version ?? ''}`
            markSyncedAndRefresh(cid, sessionId ?? '')
          }, [shouldRefresh, st, call?.id, toolName, payload?.memorialId, payload?.version, sessionId])

          let summary = ''
          if (st === 'stopped') summary = tr('tvStopped')
          else if (st === 'error') summary = payload?.message || payload?.error || text.split('\n')[0] || ''
          else if (isSubmit) {
            const parts = []
            if (typeof args.title === 'string' && args.title) parts.push(args.title)
            if (typeof payload?.version === 'number') parts.push(tf(tr, 'tvVersion', { v: payload.version }))
            if (payload?.diffStats && (payload.diffStats.added > 0 || payload.diffStats.removed > 0)) {
              parts.push(`+${payload.diffStats.added} -${payload.diffStats.removed}`)
            }
            if (!parts.length && typeof args.summary?.conclusion === 'string') parts.push(args.summary.conclusion.slice(0, 80))
            summary = parts.join(' · ')
          } else if (isBoard) {
            const parts = []
            if (typeof args.action === 'string' && args.action) parts.push(args.action)
            if (typeof args.title === 'string' && args.title) parts.push(args.title)
            else if (typeof payload?.title === 'string' && payload.title) parts.push(payload.title)
            const bc = payload?.boardChanges
            if (bc) {
              const deltas = [
                bc.addedCount > 0 ? `+${bc.addedCount}` : '',
                bc.updatedCount > 0 ? `~${bc.updatedCount}` : '',
                bc.removedCount > 0 ? `-${bc.removedCount}` : '',
              ].filter(Boolean)
              if (deltas.length) parts.push(deltas.join(' '))
            }
            summary = parts.join(' · ')
          } else {
            const parts = []
            if (typeof args.action === 'string' && args.action) parts.push(args.action)
            if (typeof payload?.total === 'number') parts.push(tf(tr, 'tvCount', { n: payload.total }))
            else if (payload?.memorial?.title) parts.push(payload.memorial.title)
            summary = parts.join(' · ')
          }

          const memorialId = payload?.memorialId || payload?.memorial?.id || args.memorialId || null
          const inText = Object.keys(args).length ? JSON.stringify(args, null, 2) : ''
          const outText = payload !== null ? JSON.stringify(payload, null, 2) : text
          const expandable = st !== 'preparing' && Boolean(inText || outText)
          const open = expanded && expandable
          const srStatus = st === 'running' || st === 'preparing' ? tr('tvRunning') : st === 'error' ? tr('tvError') : st === 'stopped' ? tr('tvStopped') : ''

          return h('div', { className: 'mmc-c', 'data-inspect-scope': '', 'data-tool': toolName, 'data-state': st },
            srStatus ? h('span', { className: 'mmc-sr' }, srStatus) : null,
            h(DisclosureRow, {
              icon: isSubmit || isBoard ? h(IconEditOutlineRegular, { size: 16 }) : h(IconMemorial, { size: 16 }),
              title: tr(isSubmit ? 'tvSubmit' : (isBoard ? 'tvBoard' : 'tvRead')),
              running: st === 'preparing' || st === 'running',
              open,
              expandable,
              expandOnRowClick: true,
              keepContentWhenOpen: true,
              onToggle: toggle,
              collapsedContent: st === 'preparing' || !summary ? null : h(React.Fragment, null,
                h('span', { className: 'mmc-sep', 'data-shimmer-decoration': true, 'aria-hidden': true }),
                h('span', { className: `mmc-sum mmc-e${st === 'error' ? ' is-e' : st === 'stopped' ? ' is-s' : ''}`, title: summary }, h(TextShimmer, null, summary))),
            },
            open ? h('div', { className: 'mmc-tv-body' },
              memorialId ? h('div', { className: 'mmc-tv-actions' },
                h(Button, {
                  size: 'sm',
                  variant: 'outline',
                  icon: h(IconRightUpOutlineRegular, { size: 13 }),
                  onClick: e => {
                    e?.stopPropagation?.()
                    store.jumpToMemorial({
                      memorialId,
                      version: payload?.version,
                      sessionId: sessionId ?? '',
                      viewLabel: tr('view'),
                    })
                  },
                }, tr('tvOpen')),
                isSubmit && typeof payload?.version === 'number' && payload.version > 1 ? h(Button, {
                  size: 'sm',
                  variant: 'outline',
                  icon: IconFilesDiffOutlineRegular ? h(IconFilesDiffOutlineRegular, { size: 13 }) : null,
                  onClick: e => {
                    e?.stopPropagation?.()
                    store.jumpToMemorial({
                      memorialId,
                      version: payload.version,
                      diffFrom: payload.prevVersion ?? (payload.version - 1),
                      diffTo: payload.version,
                      sessionId: sessionId ?? '',
                      viewLabel: tr('view'),
                    })
                  },
                }, tr('tvViewDiff')) : null) : null,
              isBoard && payload?.boardChanges && (payload.boardChanges.added?.length || payload.boardChanges.updated?.length || payload.boardChanges.removed?.length)
                ? h('div', { className: 'mmc-io' },
                  h('span', { className: 'mmc-t' }, [
                    ...(payload.boardChanges.added ?? []).map(n => `+ ${n}`),
                    ...(payload.boardChanges.updated ?? []).map(n => `~ ${n}`),
                    ...(payload.boardChanges.removed ?? []).map(n => `- ${n}`),
                  ].join('\n')))
                : null,
              h('div', { className: 'mmc-io' },
                inText ? h('div', { className: 'mmc-is' }, h('span', { className: 'mmc-il' }, tr('tvIn')), h('span', { className: 'mmc-t' }, inText)) : null,
                inText && outText ? h('span', { className: 'mmc-idv', 'aria-hidden': true }) : null,
                outText ? h('div', { className: 'mmc-is' }, h('span', { className: 'mmc-il' }, tr('tvOut')), h('span', { className: 'mmc-t', 'data-error': st === 'error' || undefined }, outText)) : null),
              inspect ? (InspectButton
                ? h(InspectButton, { label: tr('tvInspect'), onClick: inspect })
                : h('button', { type: 'button', className: 'mmc-ins', onClick: inspect },
                  h(IconInspectOutlineRegular, { size: 14 }), tr('tvInspect'))) : null) : null))
        }

        ctx.inject?.(['commandUi'], scope => {
          const spec = {
            label: () => t('panel'),
            description: () => t('cmdDesc'),
            icon: IconMemorial,
            available: () => true,
            ui: {
              kind: 'action',
              run: session => {
                const sid = session?.sessionId ?? ''
                const cur = store.getSnapshot()
                const list = cur.state?.memorials ?? []
                const preferredId = sid ? cur.selectedBySession?.[sid] : null
                const hit = (preferredId ? list.find(m => m.id === preferredId) : null)
                  ?? (sid ? list.find(m => m.sessionId === sid) : null)
                store.openPanel(hit?.id ?? null)
              },
            },
          }
          scope.effect(() => {
            try { return scope.commandUi.register({ name: 'memorial', ...spec }) }
            catch (e) {
              if (!String(e?.message ?? e).includes('duplicate contribution')) throw e
              return scope.commandUi.register({ name: 'memorial-inbox', ...spec })
            }
          }, 'memorial: /memorial')
        })

        const resolveConversationStore = () => {
          try {
            return ctx.slots.entries?.('conversation.session')?.[0]?.store
              ?? ctx.slots.entries?.('conversation.session.header')?.[0]?.store
              ?? null
          } catch {
            return null
          }
        }

        function MemorialViewBridge({ sessionId, convActions }) {
          React.useEffect(() => {
            if (!sessionId || !convActions) return undefined
            return store.bindSessionViewActions(sessionId, convActions)
          }, [sessionId, convActions])
          return null
        }

        ctx.slots.inject('conversation.session.header.utilities', () => {
          const convStore = resolveConversationStore()
          if (!convStore) return () => {}
          store.registerViewBridge(true)
          const disposeSlot = ctx.slots.register({
            name: 'conversation.session.header.utilities',
            id: `${PANEL_ID}-view-bridge`,
            order: 999,
            store: convStore,
            inject: (sessionId, actions) => ({ sessionId, convActions: actions }),
          }, MemorialViewBridge)
          return () => {
            store.registerViewBridge(false)
            disposeSlot?.()
          }
        })

        for (const key of ['memorial_submit', 'memorial_read', 'memorial_board', 'mcp__memorial__memorial_submit', 'mcp__memorial__memorial_read', 'mcp__memorial__memorial_board']) {
          ctx.slots.inject('tool.call.toolview', () => ctx.slots.register({
            name: 'tool.call.toolview',
            key,
            locale: NS,
            priority: -10,
            inject: sessionId => ({ sessionId }),
          }, MemorialToolRow))
        }

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 36,
          locale: NS,
          label: () => t('panel'),
        }, ({ size }) => h(IconMemorial, { size: size ?? 16 })))

        ctx.slots.inject('sidebar.panellist.trailing', () => ctx.slots.register({
          name: 'sidebar.panellist.trailing',
          id: PANEL_ID,
          locale: NS,
        }, SidebarPendingBadge))

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
        }, LazyInboxPage))

        ctx.slots.inject('conversation.view', () => ctx.slots.register({
          name: 'conversation.view',
          id: VIEW_ID,
          order: 5,
          locale: NS,
          label: () => t('view'),
          inject: sessionId => ({ sessionId }),
        }, LazyConversationView))

        ctx.slots.inject('settings.section', () => ctx.slots.register({
          name: 'settings.section',
          id: PANEL_ID,
          order: 149,
          locale: NS,
          label: () => t('panel'),
        }, LazySettingsSection))

        function BoardCardView({ spec, sessionId, children, t: tr }) {
          const [expanded, setExpanded] = React.useState(() => spec.expanded)
          const [showCode, setShowCode] = React.useState(false)
          const selector = React.useMemo(() => {
            let last = null
            return () => {
              const s = store.getSnapshot()
              const mem = (s.state?.memorials ?? []).find(m => m.id === spec.id) ?? null
              const loaded = Boolean(s.loaded)
              if (last && last.memorial === mem && last.loaded === loaded) return last
              last = { memorial: mem, loaded }
              return last
            }
          }, [spec.id])
          const { memorial, loaded } = React.useSyncExternalStore(store.subscribe, selector)

          React.useEffect(() => {
            if (!loaded) void store.refresh()
          }, [loaded])

          const isBoard = memorial ? memorial.kind === 'board' || Array.isArray(memorial.board?.nodes) : true
          const nodes = Array.isArray(memorial?.board?.nodes) ? memorial.board.nodes : []
          const displayTitle = spec.title || memorial?.title || spec.id
          const latestRev = Array.isArray(memorial?.revisions) && memorial.revisions.length > 0
            ? memorial.revisions[memorial.revisions.length - 1]
            : null
          const summary = spec.summary || latestRev?.summary?.conclusion || ''
          const openLabel = isBoard ? tr('cardOpenBoard') : tr('cardOpenMemorial')
          const openBoard = () => store.jumpToMemorial({
            memorialId: spec.id,
            sessionId: memorial?.sessionId || sessionId || '',
            viewLabel: tr('view'),
          })

          const tagBadge = (label, tone = 'neutral') => (Tag
            ? h(Tag, { tone }, label)
            : h('span', { className: 'mmc-card-pill', 'data-tone': tone }, label))

          const bareMode = Boolean(spec.frameless && !showCode)
          const codeLabel = tr(showCode ? 'cardView' : 'cardCode')
          const renderCodeBtn = compact => {
            const btn = h(Button, {
              size: 'sm',
              variant: showCode ? 'outline' : 'ghost',
              icon: h(IconCodeAngle, { size: 13 }),
              'aria-label': codeLabel,
              'aria-pressed': showCode || undefined,
              title: Tooltip ? undefined : codeLabel,
              onClick: () => setShowCode(v => !v),
            }, compact ? null : h('span', { className: 'mmc-card-code-lbl' }, codeLabel))
            return Tooltip ? h(Tooltip, { label: codeLabel, side: 'top', portal: true }, btn) : btn
          }

          return h('section', { className: bareMode ? 'mmc-card is-frameless' : 'mmc-card', 'aria-label': displayTitle },
            !bareMode && h('header', { className: 'mmc-card-head', 'data-text-interaction-exclude': '' },
              h('div', { className: 'mmc-card-info' },
                h(IconMemorial, { size: 15 }),
                h('span', { className: 'mmc-card-title mmc-e', title: displayTitle }, displayTitle),
                tagBadge(tr(isBoard ? 'cardBoardTag' : 'cardDocTag'), 'neutral'),
                nodes.length > 0 && tagBadge(tf(tr, 'cardNodes', { n: nodes.length }), 'neutral'),
                memorial?.frozen && tagBadge(tr('cardFrozen'), 'success'),
                !memorial?.frozen && memorial?.reviewStatus === 'needs-decision' && tagBadge(tr('cardDecision'), 'warning')),
              h('div', { className: 'mmc-card-actions' },
                !showCode && nodes.length > 0 && h(Button, {
                  size: 'sm',
                  variant: 'ghost',
                  icon: (expanded ? IconEyeOffOutlineRegular : IconEyeOutlineRegular)
                    ? h(expanded ? IconEyeOffOutlineRegular : IconEyeOutlineRegular, { size: 13 })
                    : undefined,
                  onClick: () => setExpanded(v => !v),
                }, tr(expanded ? 'cardHidePreview' : 'cardShowPreview')),
                h(Button, {
                  size: 'sm',
                  variant: 'outline',
                  icon: h(IconRightUpOutlineRegular, { size: 13 }),
                  onClick: openBoard,
                }, openLabel),
                renderCodeBtn(false))),
            bareMode && h('div', { className: 'mmc-card-float', 'data-text-interaction-exclude': '' },
              h(Button, {
                size: 'sm',
                variant: 'ghost',
                icon: h(IconRightUpOutlineRegular, { size: 13 }),
                'aria-label': openLabel,
                title: openLabel,
                onClick: openBoard,
              }),
              renderCodeBtn(true)),
            !bareMode && !showCode && summary && h('div', { className: 'mmc-card-sub', 'data-text-interaction-exclude': '' }, summary),
            !showCode && loaded && !memorial && (!summary || bareMode) && h('div', { className: 'mmc-card-sub', 'data-text-interaction-exclude': '' }, tr('cardNotFound')),
            showCode
              ? h('div', { className: 'mmc-card-code' }, children)
              : (expanded || bareMode) && nodes.length > 0 && h('div', { className: bareMode ? 'mmc-card-body is-frameless' : 'mmc-card-body', 'data-text-interaction-exclude': '' },
                h(BoardMiniMap, {
                  nodes,
                  memorialId: spec.id,
                  workspacePath: memorial?.workspacePath ?? '',
                  label: openLabel,
                  onOpen: openBoard,
                })))
        }

        function BoardFenceCard({ code, meta, streaming, children, sessionId, t: tr }) {
          const spec = React.useMemo(() => (streaming ? null : parseBoardCardSpec(code, meta)), [code, meta, streaming])
          if (!spec) return children
          return h(BoardCardView, { spec, sessionId, children, t: tr, key: `${spec.id}:${code}` })
        }

        ctx.slots.inject('conversation.chat.markdown.fence', () => ['board-card', 'dsh-board'].map(key => ctx.slots.register({
          name: 'conversation.chat.markdown.fence',
          key,
          id: PANEL_ID,
          locale: NS,
        }, BoardFenceCard)))

        ctx.slots.inject('settings.section.icon', () => ctx.slots.register({
          name: 'settings.section.icon',
          id: PANEL_ID,
        }, ({ size = 16 }) => h(IconMemorial, { size })))
      },
      _internal: { createMemorialStore, countPendingBreakdown, IconMemorial, memorialSentRule, memorialInlineRule, extractToolTouchesMemorial, getDshFsEventsBus },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.css': { text: () => `
.mmc-c{display:flex;flex-direction:column;min-width:0}
.mmc-e{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.mmc-sr{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}
.mmc-loading{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:24px;font-size:13px;color:var(--dsw-alias-label-secondary)}
.mmc-loading[data-error]{color:var(--dsw-alias-state-error-primary)}
.mmc-ref-wrap{display:inline-flex;vertical-align:baseline;max-width:100%;min-width:0}
.mmc-ref-btn{display:inline-flex;align-items:center;gap:5px;padding:1px 8px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:12px;cursor:pointer}
.mmc-sep{flex:none;width:2px;height:2px;margin:0 8px;border-radius:50%;background:var(--dsw-alias-label-caption)}
.mmc-sum{flex:1 1 auto;font-size:var(--dsh-content-font-size-secondary,13px);line-height:calc(24px + var(--dsh-content-font-delta,0px))}
.mmc-sum.is-e,.mmc-t[data-error]{color:var(--dsw-alias-state-error-primary)}
.mmc-sum.is-s{color:var(--dsw-alias-state-warn-label,var(--dsw-alias-state-warn-primary))}
.mmc-tv-body{display:flex;flex-direction:column;gap:6px;margin:4px 0 4px 4px;min-width:0}
.mmc-tv-actions{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.mmc-io{display:grid;grid-template-columns:max-content minmax(0,1fr);column-gap:14px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-markdown-code-block);font:var(--dsw-font-markdown-code-block-small)}
.mmc-is{display:grid;grid-column:1/-1;grid-template-columns:subgrid;align-items:baseline;padding:12px 16px;max-height:150px;overflow-y:auto}
.mmc-is::-webkit-scrollbar{width:6px;height:6px}
.mmc-is::-webkit-scrollbar-track{margin:6px 0;background:transparent}
.mmc-is::-webkit-scrollbar-thumb{border-radius:999px;background:var(--dsw-alias-border-l2)}
.mmc-idv{grid-column:1/-1;height:.5px;background:var(--dsw-alias-border-l2)}
.mmc-il{position:sticky;top:0;align-self:start;color:var(--dsw-alias-label-caption)}
.mmc-t{min-width:0;white-space:pre-wrap;word-break:break-word;color:var(--dsw-alias-label-secondary)}
.mmc-ins{display:inline-flex;align-items:center;gap:4px;align-self:flex-start;height:24px;padding:0 8px;border:.5px solid var(--dsw-alias-border-l3);border-radius:var(--dsw-radius-sm,8px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;cursor:pointer;transition:opacity 120ms,background-color 120ms,color 120ms}
@media (prefers-reduced-motion:reduce){.mmc-ins{transition:none}}
@media (hover:hover){.mmc-ins{opacity:0}[data-inspect-scope]:hover .mmc-ins,[data-inspect-scope]:focus-within .mmc-ins,.mmc-ins:focus-visible{opacity:1}.mmc-ins:hover,.mmc-ref-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}
.mmc-ins:focus-visible,.mmc-ref-btn:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}
.mmc-bd{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:16px;height:16px;padding:0 2px;border-radius:999px;background:transparent;color:var(--dsw-alias-label-tertiary);font-weight:500;font-size:12px;line-height:1;font-variant-numeric:tabular-nums}
.mmc-bd:not([data-wide]){min-width:14px;height:14px;padding:0 3.5px;background:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-primary-foreground);font-size:9.5px;font-weight:600;line-height:1;text-align:center}
.mmc-card{position:relative;margin:12px 0;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-lg,12px);background:var(--dsw-alias-card-fill);overflow:hidden;container-type:inline-size}
.mmc-card.is-frameless{margin:8px 0;border:0;border-radius:var(--dsw-radius-sm,8px);background:transparent}
.mmc-card-float{position:absolute;top:6px;right:6px;z-index:7;display:inline-flex;align-items:center;gap:2px;padding:2px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);box-shadow:inset 0 0 0 .5px var(--dsw-alias-border-l2);opacity:0;pointer-events:none;transition:opacity 120ms}
.mmc-card.is-frameless:focus-within>.mmc-card-float{opacity:1;pointer-events:auto}
.mmc-card-body.is-frameless{background:transparent}
.mmc-card-head{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:8px 10px 8px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-markdown-code-block-banner)}
.mmc-card-info{display:flex;align-items:center;gap:6px;min-width:0;flex:1 1 240px;overflow:hidden;color:var(--dsw-alias-label-primary)}
.mmc-card-info>svg{flex:none;color:var(--dsw-alias-label-secondary)}
.mmc-card-title{font-size:13px;font-weight:500;color:var(--dsw-alias-label-primary)}
.mmc-card-pill{flex:none;display:inline-flex;align-items:center;height:20px;padding:0 7px;border-radius:999px;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary);font-size:11px;font-weight:500;font-variant-numeric:tabular-nums;white-space:nowrap}
.mmc-card-actions{display:inline-flex;align-items:center;gap:4px;flex:none;flex-wrap:wrap}
.mmc-card-sub{padding:7px 12px;font-size:12px;line-height:18px;color:var(--dsw-alias-label-secondary);border-bottom:.5px solid var(--dsw-alias-border-l1)}
.mmc-card-sub:last-child{border-bottom:0}
.mmc-card-body{background:var(--dsw-alias-bg-base)}
.mmc-card-stage{display:block;width:100%;padding:14px 16px;margin:0;border:0;background-color:transparent;background-image:radial-gradient(circle,var(--dsw-alias-border-l2) 1px,transparent 1px);background-size:16px 16px;color:var(--dsw-alias-label-primary);cursor:pointer;text-align:left;transition:background-color 120ms}
.mmc-card-stage:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}
.mmc-card-svg{display:block;width:100%;height:auto;max-height:260px}
.mmc-card-code .md-code-block{margin:0!important;border-radius:0!important}.mmc-card-code [data-code-block-banner],.mmc-card-code .md-code-block>div:has(>[data-code-block-banner]){display:none!important}
@container (max-width:500px){.mmc-card-info{flex:1 0 100%}.mmc-card-actions{margin-left:auto}}
@container (max-width:480px){.mmc-card-code-lbl{display:none}}
.mmc-inl{display:inline-flex;align-items:center;gap:4px;box-sizing:border-box;height:20px;margin:0;padding:0 6px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-xs,4px);background-color:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);font:inherit;font-size:.875em;font-weight:500;line-height:20px;font-variant-numeric:tabular-nums;text-decoration:none;cursor:pointer;vertical-align:text-bottom;transition:background-color 120ms ease,border-color 120ms ease}
.mmc-inl:focus-visible{outline:none;box-shadow:0 0 0 2px var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary))}
.mmc-inl-dot{display:inline-block;flex:none;width:6px;height:6px;border-radius:50%;background:var(--dsw-alias-label-tertiary)}
.mmc-inl-dot[data-tone="unread"]{background:var(--dsw-alias-state-business-primary)}
.mmc-inl-dot[data-tone="decision"]{background:var(--dsw-alias-state-warn-primary)}
.mmc-inl-dot[data-tone="done"]{background:var(--dsw-alias-state-success-primary)}
.mmc-hc{display:flex;flex-direction:column;gap:6px;width:272px;max-width:100%;padding:2px;font-size:12px;line-height:17px;color:var(--dsw-alias-label-primary)}
.mmc-hc-hd{display:flex;align-items:flex-start;justify-content:space-between;gap:8px;min-width:0}
.mmc-hc-ttl{flex:1 1 auto;min-width:0;font-size:13px;font-weight:600;line-height:18px;color:var(--dsw-alias-label-primary);overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.mmc-hc-st{display:inline-flex;align-items:center;gap:4px;flex:0 0 auto;font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.mmc-hc-sum{font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary);overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow-wrap:anywhere}
.mmc-hc-meta{display:flex;align-items:center;gap:5px;min-width:0;font-size:11px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary)}
.mmc-hc-id{flex:0 1 auto;min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-family:var(--ds-font-family-code)}
.mmc-hc-time{flex:0 0 auto;white-space:nowrap}
.mmc-hc-acts{display:flex;align-items:center;gap:6px;padding-top:6px;border-top:0.5px solid var(--dsw-alias-border-l1)}
.mmc-hc-btn{height:24px;padding:0 8px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm);background:transparent;color:var(--dsw-alias-label-primary);font-size:12px;cursor:pointer}
@media (prefers-reduced-motion:reduce){.mmc-card-stage,.mmc-card-float,.mmc-inl{transition:none}}
@media (hover:hover){.mmc-card-stage:hover{background-color:var(--dsw-alias-interactive-bg-hover)}.mmc-card.is-frameless:hover>.mmc-card-float{opacity:1;pointer-events:auto}.mmc-inl:hover{background-color:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l2)}.mmc-hc-btn:hover{background-color:var(--dsw-alias-interactive-bg-hover)}}
@media (hover:none){.mmc-card-float{opacity:.78;pointer-events:auto}}
@media (pointer:coarse){.mmc-card-actions button{min-height:34px}}
` },
    },
  }),
})
