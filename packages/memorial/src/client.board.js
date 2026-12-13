window.__ModuleLoader__.load({
  id: 'dsh-memorial',
  chunk: 'client.board.js',
  factory(require) {
    const React = require('react')
    const primitives = require('@deepseek-ai/dsh-client-ui-primitives')
    const {
      Button, Input, MarkdownText, Modal, Tooltip,
      IconCloseOutlineRegular, IconCodeOutlineRegular,
      IconEditOutlineRegular, IconEyeOutlineRegular,
      IconPaperPlaneOutlineRegular, IconQuestionOutlineRegular,
      IconRightUpOutlineRegular, IconTrashOutlineRegular,
    } = primitives
    const ImageLightbox = primitives.ImageLightbox ?? null
    const h = React.createElement

    const NS_BOARD = 'memorial-board'
    const BOARD_SCHEMA = 'dsh-board/v1'
    const COLORS = ['vermilion', 'amber', 'blue', 'emerald', 'violet', 'slate']
    const STROKE_WIDTHS = [2, 3.5, 6]
    const FONT_SIZES = [14, 18, 24, 32]
    const MAX_HISTORY = 50
    const MAX_BOARD_NODES = 240
    const MAX_BOARD_BYTES = 384 * 1024
    const nodeSizes = new WeakMap()
    const encoder = new TextEncoder()
    const jsonBytes = value => encoder.encode(JSON.stringify(value)).byteLength
    const boardFits = board => {
      if (board.nodes.length > MAX_BOARD_NODES) return false
      let size = jsonBytes({ ...board, nodes: [] }) + Math.max(0, board.nodes.length - 1)
      for (const node of board.nodes) {
        if (!nodeSizes.has(node)) nodeSizes.set(node, jsonBytes(node))
        size += nodeSizes.get(node)
      }
      return size <= MAX_BOARD_BYTES
    }
    const MIN_ZOOM = 0.15
    const MAX_ZOOM = 4

    const COLOR_META = {
      vermilion: { stroke: '#e03e3e', fill: 'rgba(224,62,62,.10)', stickyBg: '#fff1f0', stickyBorder: '#f4b4b0', stickyText: '#5c1818' },
      amber: { stroke: '#d97706', fill: 'rgba(217,119,6,.11)', stickyBg: '#fef9e7', stickyBorder: '#f2d388', stickyText: '#5c3c00' },
      blue: { stroke: '#2563eb', fill: 'rgba(37,99,235,.10)', stickyBg: '#eff6ff', stickyBorder: '#b6d2fd', stickyText: '#14346b' },
      emerald: { stroke: '#059669', fill: 'rgba(5,150,105,.10)', stickyBg: '#ecfdf5', stickyBorder: '#a7e8cc', stickyText: '#0a4a35' },
      violet: { stroke: '#7c3aed', fill: 'rgba(124,58,237,.10)', stickyBg: '#f5f3ff', stickyBorder: '#cfc2fb', stickyText: '#381b75' },
      slate: { stroke: '#64748b', fill: 'rgba(100,116,139,.10)', stickyBg: '#f8fafc', stickyBorder: '#cbd5e1', stickyText: '#1e293b' },
    }

    let mdLabelsCache = { key: '', value: null }
    const markdownLabels = t => {
      const key = `${t('mdCopyCode')}|${t('mdFootnotes')}`
      if (mdLabelsCache.key !== key) {
        mdLabelsCache = {
          key,
          value: {
            code: {
              copyLabel: t('mdCopyCode'),
              copiedLabel: t('mdCopiedCode'),
              toolbarLabels: { codeLabel: t('mdCodeLabel'), wrapLabel: t('mdWrap'), unwrapLabel: t('mdUnwrap') },
            },
            footnotes: t('mdFootnotes'),
          },
        }
      }
      return mdLabelsCache.value
    }

    const EN = {
      mdCopyCode: 'Copy code', mdCopiedCode: 'Copied', mdCodeLabel: 'Code', mdWrap: 'Wrap lines', mdUnwrap: 'Unwrap lines', mdFootnotes: 'Footnotes',
      toolSelect: 'Select & Box Select (V)',
      toolHand: 'Pan Canvas (H / Space)',
      toolFreehand: 'Freehand Pen (P)',
      toolArrow: 'Arrow Connector (A)',
      toolLine: 'Line (L)',
      toolRect: 'Rectangle (R)',
      toolEllipse: 'Ellipse (O)',
      toolSticky: 'Sticky Note (S)',
      toolText: 'Free Text (T)',
      toolMarkdown: 'Markdown Card (M)',
      toolFrame: 'Frame / Artboard (F)',
      toolImage: 'Add Images (I / Drop / Paste)',
      undo: 'Undo (Cmd/Ctrl+Z)',
      redo: 'Redo (Cmd/Ctrl+Shift+Z)',
      exportPng: 'Export PNG',
      zoomOut: 'Zoom out',
      zoomIn: 'Zoom in',
      zoomReset: 'Reset zoom to 100%',
      fitAll: 'Show whole board', fitAllTip: 'Center all items and fit them on screen (Shift+1)',
      focusSel: 'Focus selection', focusSelTip: 'Fit selected items on screen (Shift+2)',
      controls: 'Board controls', guide: 'Controls guide', guideTip: 'Show board controls (?)', closeGuide: 'Close controls guide',
      guideIntro: 'Click the board to use shortcuts. Shortcuts are off while you type.',
      navigation: 'Navigation', editing: 'Editing',
      panZoom: 'Hold Space and drag to pan. Pinch or use Ctrl/⌘ + scroll to zoom.',
      resetHint: 'Click the zoom percentage to return to 100%.',
      selectAll: 'Select all (Cmd/Ctrl+A)', clearSelection: 'Clear selection (Esc)',
      emptyTitle: 'Free Infinite Canvas',
      emptyDesc: 'Drop or paste multiple images side by side, draw lines and arrows that follow cards, drop sticky notes or Markdown cards, then select any area and send it to the Agent.',
      emptyAddImages: 'Add Images',
      emptyAddSticky: 'Add Sticky Note',
      emptyAddMd: 'Add Markdown Card',
      sendSelection: 'Send {n} selected',
      sendBoard: 'Send board',
      sendRevise: 'Send to Agent',
      sendAsk: 'Ask Only',
      promptPh: 'Optional note for Agent (Enter to send)…',
      frameSend: 'Send Frame',
      frameSendConfirmTitle: 'Send frame “{title}” to Agent?',
      frameSendConfirmDesc: 'This saves the board and dispatches a revision turn with this frame to the active Agent session.',
      frameDefault: 'Frame {n}',
      stickyPh: 'Write a note…',
      textPh: 'Type text…',
      mdTitlePh: 'Card title',
      mdBodyPh: 'Write Markdown…',
      labelPh: 'Add label…',
      alignLeft: 'Align left',
      alignTop: 'Align top',
      distributeH: 'Distribute horizontally',
      groupFrame: 'Wrap in Frame',
      bringFront: 'Bring to front',
      sendBack: 'Send to back',
      lock: 'Lock',
      unlock: 'Unlock',
      duplicate: 'Duplicate (Cmd/Ctrl+D)',
      deleteSel: 'Delete',
      dashed: 'Dashed',
      curved: 'Curved',
      openCanvas: 'Open file', openConversation: 'Open conversation', frameTitle: 'Frame title', boardTools: 'Board tools',
      vermilion: 'Vermilion', amber: 'Amber', blue: 'Blue', emerald: 'Emerald', violet: 'Violet', slate: 'Slate',
      thin: 'Thin stroke', medium: 'Medium stroke', thick: 'Thick stroke', fontSize: 'Font size: {n}', closeImage: 'Close image', lightboxDialog: 'Image preview', editNode: 'Edit', previewImage: 'Preview',
      dropImagesHint: 'Drop images onto canvas',
      uploading: 'Uploading…',
      fileTooLarge: '“{name}” exceeds the 10 MiB upload limit.',
      exportedToast: 'Board PNG exported',
      sentToast: 'Board sent to {title}',
      queuedToast: 'Board queued for {title}',
      needContent: 'Add an image, note, or drawing before sending',
      boardPathTip: 'Synced to {path}',
      saving: 'Saving…',
      saved: 'Synced',
      unsaved: 'Not synced',
      boardLimit: 'Board limit: 240 items or 384 KiB. Remove items or shorten text to continue.',
      remoteConflict: 'The board changed elsewhere. Conflicting edits were not applied.',
      done: 'Done',
      cancel: 'Cancel',
      addLabel: 'Label',
      connect: 'Connect these two cards',
      connectTip: 'Drag a box (or Shift-click) to select exactly two cards, then link them with an arrow that follows when either card moves.',
      nextStep: 'Add next step',
      nextStepTip: 'With one card selected, add a connected Markdown step beside it. Repeat to extend the flow; one undo removes each step.',
      nextStepTitle: 'Next step',
    }

    const ZH = {
      mdCopyCode: '复制代码', mdCopiedCode: '已复制', mdCodeLabel: '代码', mdWrap: '自动换行', mdUnwrap: '取消换行', mdFootnotes: '脚注',
      toolSelect: '选择与框选 (V)',
      toolHand: '拖动画布 (H / 空格)',
      toolFreehand: '自由画笔 (P)',
      toolArrow: '连接箭头 (A)',
      toolLine: '直线 (L)',
      toolRect: '矩形 (R)',
      toolEllipse: '圆形 (O)',
      toolSticky: '彩色便签 (S)',
      toolText: '自由文字 (T)',
      toolMarkdown: 'Markdown 卡片 (M)',
      toolFrame: '画板分组 Frame (F)',
      toolImage: '插入图片 (I / 拖入 / 粘贴)',
      undo: '撤销 (Cmd/Ctrl+Z)',
      redo: '重做 (Cmd/Ctrl+Shift+Z)',
      exportPng: '导出 PNG',
      zoomOut: '缩小',
      zoomIn: '放大',
      zoomReset: '重置 100%',
      fitAll: '回到全图', fitAllTip: '居中显示画布上的全部内容（Shift+1）',
      focusSel: '聚焦选中', focusSelTip: '居中放大选中的内容（Shift+2）',
      controls: '画布视图控制', guide: '操作提示', guideTip: '查看画布操作提示（?）', closeGuide: '关闭操作提示',
      guideIntro: '先点画布再用快捷键。输入文字时不会触发画布快捷键。',
      navigation: '移动与缩放', editing: '编辑',
      panZoom: '按住空格拖动可平移；双指捏合，或按住 Ctrl / ⌘ 滚动可缩放。',
      resetHint: '点缩放百分比可恢复 100%。',
      selectAll: '全选（Cmd/Ctrl+A）', clearSelection: '取消选择（Esc）',
      emptyTitle: '自由无限画布',
      emptyDesc: '直接拖入或粘贴多张图片并排对比，自由画线、拉吸附箭头、贴便签或 Markdown 卡片，框选任意区域即可一键截图发给 Agent 协同修改。',
      emptyAddImages: '插入图片',
      emptyAddSticky: '贴便签',
      emptyAddMd: '新建 Markdown 卡',
      sendSelection: '已选 {n} 项',
      sendBoard: '整块画布',
      sendRevise: '发给 Agent',
      sendAsk: '仅提问',
      promptPh: '补充修改要求，回车直接带图发回…',
      frameSend: '发给 Agent',
      frameSendConfirmTitle: '将画板「{title}」发给 Agent？',
      frameSendConfirmDesc: '将保存当前画布，并携带该画板内容向当前 Agent 会话发起一次修改回合。',
      frameDefault: '画板 {n}',
      stickyPh: '写点什么…',
      textPh: '输入文字…',
      mdTitlePh: '卡片标题',
      mdBodyPh: '输入 Markdown 内容…',
      labelPh: '输入标注文字…',
      alignLeft: '左对齐',
      alignTop: '顶对齐',
      distributeH: '水平等距排列',
      groupFrame: '打组为 Frame',
      bringFront: '置顶图层',
      sendBack: '置底图层',
      lock: '锁定',
      unlock: '解锁',
      duplicate: '复制 (Cmd/Ctrl+D)',
      deleteSel: '删除',
      dashed: '虚线',
      curved: '曲线',
      openCanvas: '打开文件', openConversation: '打开会话', frameTitle: '画板标题', boardTools: '画板工具',
      vermilion: '朱红色', amber: '琥珀色', blue: '蓝色', emerald: '翠绿色', violet: '紫色', slate: '灰蓝色',
      thin: '细线', medium: '中等线宽', thick: '粗线', fontSize: '字号：{n}', closeImage: '关闭图片', lightboxDialog: '图片预览', editNode: '编辑', previewImage: '预览',
      dropImagesHint: '松开即可将图片放到此处',
      uploading: '上传中…',
      fileTooLarge: '“{name}”超过 10 MiB 上传限制。',
      exportedToast: '已导出高清 PNG',
      sentToast: '画布已发至 {title}',
      queuedToast: '画布已排队，等待发送至 {title}',
      needContent: '请先在画布添加图片、标注或补充说明',
      boardPathTip: '已同步至 {path}',
      saving: '同步中…',
      saved: '已同步',
      unsaved: '未同步',
      boardLimit: '画布最多容纳 240 项、384 KiB。请删除部分项目或缩短文字。',
      remoteConflict: '画布已在其他位置修改。有冲突的更改未应用。',
      done: '完成',
      cancel: '取消',
      addLabel: '文字',
      connect: '连接这两张卡',
      connectTip: '拖框（或按住 Shift 点选）恰好选中两张卡后，用箭头把它们连起来，移动任意一张卡箭头都会跟随。',
      nextStep: '添加下一步',
      nextStepTip: '选中一张卡时，在旁边新建一张已连接的 Markdown 步骤卡；可连续添加，每一步都能一次撤销。',
      nextStepTitle: '下一步',
    }

    const tf = (tr, key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), tr(key))
    const isImeComposing = e => Boolean(e?.isComposing || e?.nativeEvent?.isComposing || e?.keyCode === 229)
    const makeId = (p = 'n') => `${p}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`
    const round2 = n => Math.round(n * 100) / 100
    const REMOTE_URL_RE = /^(?:https?|data|blob|mailto|javascript):/i

    function resolveAssetUrl(memorialId, value, workspacePath) {
      if (typeof value !== 'string') return ''
      const trimmed = value.trim()
      if (!trimmed) return ''
      if (/^https?:\/\//i.test(trimmed)) return trimmed
      const stripped = trimmed.split(/[?#]/u)[0] ?? ''
      let cleanPath
      try { cleanPath = decodeURIComponent(stripped) } catch { return '' }
      if (!cleanPath || REMOTE_URL_RE.test(cleanPath)) return ''
      const base = typeof document !== 'undefined' && document.baseURI ? document.baseURI : 'http://localhost/'
      try {
        if (base.startsWith('dsh-app://app/')) {
          const isAbs = cleanPath.startsWith('/') || /^[A-Za-z]:[/\\]/.test(cleanPath)
          const abs = isAbs
            ? cleanPath
            : (workspacePath ? `${String(workspacePath).replace(/[/\\]+$/, '')}/${cleanPath.replace(/^\.\//, '')}` : '')
          if (!abs) return ''
          return new URL(`api/file?path=${encodeURIComponent(abs)}`, base).href
        }
        if (!memorialId) return ''
        return new URL(`/memorial/asset?memorialId=${encodeURIComponent(memorialId)}&path=${encodeURIComponent(cleanPath)}`, base).href
      } catch {
        return ''
      }
    }

    function nextShortId(nodes) {
      let max = 0
      for (const n of nodes) {
        const m = /^Z(\d+)$/i.exec(n?.shortId ?? '')
        if (m) max = Math.max(max, Number(m[1]))
      }
      return `Z${max + 1}`
    }

    function isBindable(node) {
      return node && ['image', 'markdown', 'sticky', 'text', 'frame', 'canvas', 'rect', 'ellipse'].includes(node.type)
    }

    function isStepCard(node) {
      return Boolean(node) && isBindable(node) && node.type !== 'frame'
    }

    function findLink(nodes, aId, bId) {
      return nodes.some(n => (n.type === 'arrow' || n.type === 'line')
        && ((n.fromBinding?.nodeId === aId && n.toBinding?.nodeId === bId) || (n.fromBinding?.nodeId === bId && n.toBinding?.nodeId === aId)))
    }

    function boundArrow(from, to, props) {
      const conn = { ...props, type: 'arrow', fromBinding: { nodeId: from.id, anchor: 'auto' }, toBinding: { nodeId: to.id, anchor: 'auto' } }
      const pts = connectorEndpoints({ ...conn, points: [[from.x, from.y], [to.x, to.y]] }, from, to).map(p => [round2(p[0]), round2(p[1])])
      return {
        ...conn,
        points: pts,
        x: Math.min(pts[0][0], pts[1][0]),
        y: Math.min(pts[0][1], pts[1][1]),
        w: Math.max(8, round2(Math.abs(pts[1][0] - pts[0][0]))),
        h: Math.max(8, round2(Math.abs(pts[1][1] - pts[0][1]))),
      }
    }

    function findOpenSlot(source, size, nodes) {
      const gap = 96
      const pad = 24
      const blockers = nodes.filter(n => n.id !== source.id && n.type !== 'line' && n.type !== 'arrow'
        && !(n.type === 'frame' && isContainedInFrame(source, n)))
      const free = (x, y) => !blockers.some(n => rectsIntersect({ x: x - pad, y: y - pad, w: size.w + pad * 2, h: size.h + pad * 2 }, n))
      const rightX = source.x + source.w + gap
      const midY = source.y + (source.h - size.h) / 2
      const stepY = size.h + pad * 2
      for (let i = 0; i < 6; i += 1) {
        for (const y of i === 0 ? [midY] : [midY + i * stepY, midY - i * stepY]) {
          if (free(rightX, y)) return { x: round2(rightX), y: round2(y) }
        }
      }
      const belowY = source.y + source.h + gap
      const midX = source.x + (source.w - size.w) / 2
      if (free(midX, belowY)) return { x: round2(midX), y: round2(belowY) }
      const farX = blockers.reduce((acc, n) => Math.max(acc, n.x + n.w), rightX - gap) + gap
      return { x: round2(farX), y: round2(midY) }
    }

    function nextStepTitle(source, fallback) {
      const m = source.type === 'markdown' ? /^(.*?)(\d+)$/u.exec(String(source.title || '').trim()) : null
      return m ? `${m[1]}${Number(m[2]) + 1}` : fallback
    }

    function resolveAnchorPoint(node, anchor, otherPt) {
      const cx = node.x + node.w / 2
      const cy = node.y + node.h / 2
      if (anchor === 'top') return [cx, node.y]
      if (anchor === 'bottom') return [cx, node.y + node.h]
      if (anchor === 'left') return [node.x, cy]
      if (anchor === 'right') return [node.x + node.w, cy]
      if (anchor === 'center') return [cx, cy]
      const tx = otherPt ? otherPt[0] : cx + 1
      const ty = otherPt ? otherPt[1] : cy
      const dx = tx - cx
      const dy = ty - cy
      if (Math.abs(dx) * node.h >= Math.abs(dy) * node.w) {
        return dx >= 0 ? [node.x + node.w, cy] : [node.x, cy]
      }
      return dy >= 0 ? [cx, node.y + node.h] : [cx, node.y]
    }

    function resolveConnectorPts(conn, nodeById) {
      return connectorEndpoints(conn, nodeById.get(conn.fromBinding?.nodeId), nodeById.get(conn.toBinding?.nodeId))
    }

    function connectorEndpoints(conn, fromNode, toNode) {
      const rawPts = Array.isArray(conn.points) && conn.points.length >= 2
        ? conn.points
        : [[conn.x, conn.y], [conn.x + conn.w, conn.y + conn.h]]
      const targetForFrom = toNode ? [toNode.x + toNode.w / 2, toNode.y + toNode.h / 2] : rawPts[1]
      const p0 = fromNode ? resolveAnchorPoint(fromNode, conn.fromBinding.anchor, targetForFrom) : rawPts[0]
      const p1 = toNode ? resolveAnchorPoint(toNode, conn.toBinding.anchor, p0) : rawPts[1]
      return [p0, p1]
    }

    function findSnapTarget(worldX, worldY, nodes, excludeIds, zoom) {
      const pad = Math.max(14, 22 / Math.max(0.25, zoom))
      let best = null
      let bestDist = Infinity
      for (const n of nodes) {
        if (!isBindable(n) || n.type === 'frame' || excludeIds.has(n.id)) continue
        const inBox = worldX >= n.x - pad && worldX <= n.x + n.w + pad && worldY >= n.y - pad && worldY <= n.y + n.h + pad
        if (!inBox) continue
        const anchors = [
          ['top', n.x + n.w / 2, n.y],
          ['right', n.x + n.w, n.y + n.h / 2],
          ['bottom', n.x + n.w / 2, n.y + n.h],
          ['left', n.x, n.y + n.h / 2],
        ]
        for (const [anchor, ax, ay] of anchors) {
          const d = Math.hypot(worldX - ax, worldY - ay)
          if (d < bestDist) {
            bestDist = d
            best = { nodeId: n.id, anchor: d < pad * 1.4 ? anchor : 'auto', x: ax, y: ay, node: n }
          }
        }
      }
      return best
    }

    function smoothPath(points) {
      if (!Array.isArray(points) || points.length < 2) return ''
      if (points.length === 2) {
        return `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)} L ${points[1][0].toFixed(1)} ${points[1][1].toFixed(1)}`
      }
      let d = `M ${points[0][0].toFixed(1)} ${points[0][1].toFixed(1)}`
      for (let i = 1; i < points.length - 1; i += 1) {
        const [x1, y1] = points[i]
        const [x2, y2] = points[i + 1]
        d += ` Q ${x1.toFixed(1)} ${y1.toFixed(1)} ${((x1 + x2) / 2).toFixed(1)} ${((y1 + y2) / 2).toFixed(1)}`
      }
      const last = points[points.length - 1]
      return `${d} L ${last[0].toFixed(1)} ${last[1].toFixed(1)}`
    }

    function connectorPathData(p0, p1, curved) {
      if (!curved) {
        return {
          d: `M ${p0[0].toFixed(1)} ${p0[1].toFixed(1)} L ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`,
          mid: [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2],
          angle: Math.atan2(p1[1] - p0[1], p1[0] - p0[0]),
        }
      }
      const dx = p1[0] - p0[0]
      const dy = p1[1] - p0[1]
      const cx = (p0[0] + p1[0]) / 2 - dy * 0.18
      const cy = (p0[1] + p1[1]) / 2 + dx * 0.18
      return {
        d: `M ${p0[0].toFixed(1)} ${p0[1].toFixed(1)} Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`,
        mid: [0.25 * p0[0] + 0.5 * cx + 0.25 * p1[0], 0.25 * p0[1] + 0.5 * cy + 0.25 * p1[1]],
        angle: Math.atan2(p1[1] - cy, p1[0] - cx),
      }
    }

    function nodeBounds(node, nodeById) {
      if ((node.type === 'line' || node.type === 'arrow') && nodeById) {
        const [p0, p1] = resolveConnectorPts(node, nodeById)
        return {
          x: Math.min(p0[0], p1[0]),
          y: Math.min(p0[1], p1[1]),
          w: Math.max(8, Math.abs(p1[0] - p0[0])),
          h: Math.max(8, Math.abs(p1[1] - p0[1])),
        }
      }
      return { x: node.x, y: node.y, w: node.w, h: node.h }
    }

    function rectsIntersect(a, b) {
      return !(a.x + a.w < b.x || b.x + b.w < a.x || a.y + a.h < b.y || b.y + b.h < a.y)
    }

    function isContainedInFrame(node, frame) {
      if (!node || !frame || node.id === frame.id || node.type === 'frame') return false
      const cx = node.x + node.w / 2
      const cy = node.y + node.h / 2
      return cx >= frame.x && cx <= frame.x + frame.w && cy >= frame.y && cy <= frame.y + frame.h
    }

    function computeAlignmentGuides(movingRect, staticNodes, zoom) {
      const thresh = 6 / Math.max(0.25, zoom)
      let snapDx = 0
      let snapDy = 0
      let bestDx = thresh + 1
      let bestDy = thresh + 1
      const guides = []
      const mXs = [movingRect.x, movingRect.x + movingRect.w / 2, movingRect.x + movingRect.w]
      const mYs = [movingRect.y, movingRect.y + movingRect.h / 2, movingRect.y + movingRect.h]

      for (const n of staticNodes) {
        const nXs = [n.x, n.x + n.w / 2, n.x + n.w]
        const nYs = [n.y, n.y + n.h / 2, n.y + n.h]
        for (const mx of mXs) {
          for (const nx of nXs) {
            const d = nx - mx
            if (Math.abs(d) < Math.abs(bestDx) && Math.abs(d) <= thresh) {
              bestDx = d
              snapDx = d
            }
          }
        }
        for (const my of mYs) {
          for (const ny of nYs) {
            const d = ny - my
            if (Math.abs(d) < Math.abs(bestDy) && Math.abs(d) <= thresh) {
              bestDy = d
              snapDy = d
            }
          }
        }
      }

      const finalRect = { ...movingRect, x: movingRect.x + snapDx, y: movingRect.y + snapDy }
      const fXs = [finalRect.x, finalRect.x + finalRect.w / 2, finalRect.x + finalRect.w]
      const fYs = [finalRect.y, finalRect.y + finalRect.h / 2, finalRect.y + finalRect.h]

      for (const n of staticNodes) {
        const nXs = [n.x, n.x + n.w / 2, n.x + n.w]
        const nYs = [n.y, n.y + n.h / 2, n.y + n.h]
        for (const fx of fXs) {
          if (nXs.some(nx => Math.abs(nx - fx) < 0.8)) {
            guides.push({ kind: 'v', pos: fx, from: Math.min(finalRect.y, n.y) - 24, to: Math.max(finalRect.y + finalRect.h, n.y + n.h) + 24 })
          }
        }
        for (const fy of fYs) {
          if (nYs.some(ny => Math.abs(ny - fy) < 0.8)) {
            guides.push({ kind: 'h', pos: fy, from: Math.min(finalRect.x, n.x) - 24, to: Math.max(finalRect.x + finalRect.w, n.x + n.w) + 24 })
          }
        }
      }

      return { dx: snapDx, dy: snapDy, guides: guides.slice(0, 6) }
    }

    function IconBoard({ kind, size = 15 }) {
      const p = {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
      }
      if (kind === 'select') return h('svg', p, h('path', { d: 'M5 3l13 9-6 1.5-2.5 6.5L5 3z' }))
      if (kind === 'hand') return h('svg', p, h('path', { d: 'M18 11V6a2 2 0 0 0-4 0v4M14 10V4a2 2 0 0 0-4 0v6M10 10V5a2 2 0 0 0-4 0v9c0 4 3 7 7 7h1c3.5 0 6-2.5 6-6v-4a2 2 0 0 0-2-2Z' }))
      if (kind === 'freehand') return h('svg', p, h('path', { d: 'M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20z' }))
      if (kind === 'arrow') return h('svg', p, h('path', { d: 'M5 19L19 5M11 5h8v8' }))
      if (kind === 'line') return h('svg', p, h('path', { d: 'M5 19L19 5' }))
      if (kind === 'rect') return h('svg', p, h('rect', { x: 4, y: 5, width: 16, height: 14, rx: 2.5 }))
      if (kind === 'ellipse') return h('svg', p, h('ellipse', { cx: 12, cy: 12, rx: 8.5, ry: 6.5 }))
      if (kind === 'sticky') return h('svg', p, h('path', { d: 'M5 4h14v11l-5 5H5V4z' }), h('path', { d: 'M14 20v-5h5' }))
      if (kind === 'text') return h('svg', p, h('path', { d: 'M5 6h14M12 6v13M8.5 19h7' }))
      if (kind === 'markdown') return h('svg', p, h('rect', { x: 3.5, y: 5, width: 17, height: 14, rx: 2 }), h('path', { d: 'M7 15V9l2.5 3L12 9v6M16 9v6m0 0l-2-2m2 2l2-2' }))
      if (kind === 'frame') return h('svg', p, h('path', { d: 'M7 3v18M17 3v18M3 7h18M3 17h18' }))
      if (kind === 'image') return h('svg', p, h('rect', { x: 3.5, y: 4.5, width: 17, height: 15, rx: 2.5 }), h('circle', { cx: 9, cy: 9.5, r: 1.5 }), h('path', { d: 'M20.5 15l-4.5-4.5L7 19.5' }))
      if (kind === 'download') return h('svg', p, h('path', { d: 'M12 4v11m0 0l-4-4m4 4l4-4M4 19h16' }))
      if (kind === 'fit') return h('svg', p, h('path', { d: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5' }))
      if (kind === 'lock') return h('svg', p, h('rect', { x: 5, y: 11, width: 14, height: 9, rx: 2 }), h('path', { d: 'M8 11V8a4 4 0 0 1 8 0v3' }))
      if (kind === 'unlock') return h('svg', p, h('rect', { x: 5, y: 11, width: 14, height: 9, rx: 2 }), h('path', { d: 'M8 11V8a4 4 0 0 1 7.6-1.7' }))
      if (kind === 'copy') return h('svg', p, h('rect', { x: 9, y: 9, width: 11, height: 11, rx: 2 }), h('path', { d: 'M6 15H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v1' }))
      if (kind === 'front') return h('svg', p, h('rect', { x: 4, y: 4, width: 11, height: 11, rx: 2 }), h('path', { d: 'M15 9h3a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-3' }))
      if (kind === 'back') return h('svg', p, h('rect', { x: 9, y: 9, width: 11, height: 11, rx: 2 }), h('path', { d: 'M9 15H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v3' }))
      if (kind === 'align-left') return h('svg', p, h('path', { d: 'M4 4v16M8 7h10v3H8zM8 14h6v3H8z' }))
      if (kind === 'align-top') return h('svg', p, h('path', { d: 'M4 4h16M7 8v10h3V8zM14 8v6h3V8z' }))
      if (kind === 'dist-h') return h('svg', p, h('path', { d: 'M4 5v14M20 5v14M10 7h4v10h-4z' }))
      if (kind === 'connect') return h('svg', p, h('rect', { x: 2.5, y: 8, width: 6, height: 8, rx: 1.5 }), h('rect', { x: 15.5, y: 8, width: 6, height: 8, rx: 1.5 }), h('path', { d: 'M8.5 12h7m-2.5-2.5L15.5 12 13 14.5' }))
      if (kind === 'next-step') return h('svg', p, h('rect', { x: 2.5, y: 7, width: 8, height: 10, rx: 1.5 }), h('path', { d: 'M10.5 12H15m4-3v6m-3-3h6' }))
      if (kind === 'undo') return h('svg', p, h('path', { d: 'M9 14L4 9l5-5' }), h('path', { d: 'M4 9h10.5a5.5 5.5 0 0 1 0 11H11' }))
      if (kind === 'redo') return h('svg', p, h('path', { d: 'M15 14l5-5-5-5' }), h('path', { d: 'M20 9H9.5a5.5 5.5 0 0 0 0 11H13' }))
      return null
    }

    function drawWrappedText(ctx2d, text, x, y, maxW, lineH, maxLines = 12) {
      const paragraphs = String(text || '').split('\n')
      let cursorY = y
      let count = 0
      for (const para of paragraphs) {
        let line = ''
        for (const ch of para) {
          const test = line + ch
          if (ctx2d.measureText(test).width > maxW && line) {
            ctx2d.fillText(line, x, cursorY)
            cursorY += lineH
            count += 1
            if (count >= maxLines) return
            line = ch
          } else {
            line = test
          }
        }
        if (line || para === '') {
          ctx2d.fillText(line, x, cursorY)
          cursorY += lineH
          count += 1
          if (count >= maxLines) return
        }
      }
    }

    function renderBoardSnapshot(stageEl, allNodes, scopeIds) {
      if (typeof document === 'undefined' || !Array.isArray(allNodes) || allNodes.length === 0) return null
      const nodeById = new Map(allNodes.map(n => [n.id, n]))
      let picked = scopeIds && scopeIds.size > 0
        ? allNodes.filter(n => scopeIds.has(n.id))
        : allNodes.slice()
      if (picked.length === 0) picked = allNodes.slice()

      const expanded = new Set(picked.map(n => n.id))
      for (const n of picked) {
        if (n.type === 'frame') {
          for (const other of allNodes) {
            if (isContainedInFrame(other, n)) expanded.add(other.id)
          }
        }
        if (n.fromBinding?.nodeId && nodeById.has(n.fromBinding.nodeId)) expanded.add(n.fromBinding.nodeId)
        if (n.toBinding?.nodeId && nodeById.has(n.toBinding.nodeId)) expanded.add(n.toBinding.nodeId)
        if (['rect', 'ellipse', 'freehand', 'arrow', 'line'].includes(n.type)) {
          const nb = nodeBounds(n, nodeById)
          for (const other of allNodes) {
            if (other.type === 'image' && rectsIntersect(nb, other)) expanded.add(other.id)
          }
        }
      }

      const nodes = allNodes
        .filter(n => expanded.has(n.id))
        .toSorted((a, b) => (a.type === 'frame' ? -1 : 0) - (b.type === 'frame' ? -1 : 0) || (a.zIndex - b.zIndex))

      let minX = Infinity
      let minY = Infinity
      let maxX = -Infinity
      let maxY = -Infinity
      for (const n of nodes) {
        const b = nodeBounds(n, nodeById)
        minX = Math.min(minX, b.x)
        minY = Math.min(minY, b.y)
        maxX = Math.max(maxX, b.x + b.w)
        maxY = Math.max(maxY, b.y + b.h)
      }
      if (!Number.isFinite(minX) || !Number.isFinite(maxX)) return null
      const pad = 36
      const worldW = Math.max(120, (maxX - minX) + pad * 2)
      const worldH = Math.max(120, (maxY - minY) + pad * 2)
      const MAX_EDGE = 1600
      const scale = Math.min(2, MAX_EDGE / Math.max(worldW, worldH))
      const cw = Math.max(64, Math.round(worldW * scale))
      const ch = Math.max(64, Math.round(worldH * scale))

      const canvas = document.createElement('canvas')
      canvas.width = cw
      canvas.height = ch
      const ctx2d = canvas.getContext?.('2d')
      if (!ctx2d) return null

      ctx2d.fillStyle = '#f8fafc'
      ctx2d.fillRect(0, 0, cw, ch)
      ctx2d.save()
      ctx2d.scale(scale, scale)
      ctx2d.translate(-(minX - pad), -(minY - pad))

      const domImgs = new Map()
      if (stageEl) {
        for (const img of stageEl.querySelectorAll('img[data-board-node-id]')) {
          const nid = img.getAttribute('data-board-node-id')
          if (nid && img.complete && img.naturalWidth > 0) domImgs.set(nid, img)
        }
      }

      const roundRect = (x, y, w, hVal, r) => {
        const rad = Math.min(r, w / 2, hVal / 2)
        ctx2d.beginPath()
        ctx2d.moveTo(x + rad, y)
        ctx2d.arcTo(x + w, y, x + w, y + hVal, rad)
        ctx2d.arcTo(x + w, y + hVal, x, y + hVal, rad)
        ctx2d.arcTo(x, y + hVal, x, y, rad)
        ctx2d.arcTo(x, y, x + w, y, rad)
        ctx2d.closePath()
      }

      for (const n of nodes) {
        const cm = COLOR_META[n.color] || COLOR_META.vermilion
        ctx2d.save()
        if (n.type === 'frame') {
          roundRect(n.x, n.y, n.w, n.h, 12)
          ctx2d.fillStyle = 'rgba(255,255,255,0.75)'
          ctx2d.fill()
          ctx2d.strokeStyle = '#94a3b8'
          ctx2d.lineWidth = 1.5
          ctx2d.setLineDash([6, 4])
          ctx2d.stroke()
          ctx2d.setLineDash([])
          ctx2d.font = '600 13px system-ui, -apple-system, sans-serif'
          ctx2d.fillStyle = '#334155'
          ctx2d.fillText(n.title || 'Frame', n.x + 8, n.y - 8)
        } else if (n.type === 'image') {
          roundRect(n.x, n.y, n.w, n.h, 10)
          ctx2d.fillStyle = '#ffffff'
          ctx2d.fill()
          ctx2d.strokeStyle = '#cbd5e1'
          ctx2d.lineWidth = 1
          ctx2d.stroke()
          const imgEl = domImgs.get(n.id)
          if (imgEl) {
            try {
              ctx2d.save()
              roundRect(n.x, n.y, n.w, n.h, 10)
              ctx2d.clip()
              ctx2d.drawImage(imgEl, n.x, n.y, n.w, n.h)
              ctx2d.restore()
            } catch {}
          }
          if (n.caption || n.alt) {
            ctx2d.font = '500 12px system-ui, -apple-system, sans-serif'
            ctx2d.fillStyle = '#475569'
            ctx2d.fillText((n.caption || n.alt).slice(0, 60), n.x + 4, n.y + n.h + 16)
          }
        } else if (n.type === 'sticky') {
          roundRect(n.x, n.y, n.w, n.h, 10)
          ctx2d.fillStyle = cm.stickyBg
          ctx2d.fill()
          ctx2d.strokeStyle = cm.stickyBorder
          ctx2d.lineWidth = 1.2
          ctx2d.stroke()
          ctx2d.fillStyle = cm.stickyText
          ctx2d.font = '500 13px system-ui, -apple-system, sans-serif'
          drawWrappedText(ctx2d, n.text || '', n.x + 12, n.y + 24, n.w - 24, 18, Math.max(2, Math.floor((n.h - 24) / 18)))
        } else if (n.type === 'markdown' || n.type === 'canvas') {
          roundRect(n.x, n.y, n.w, n.h, 10)
          ctx2d.fillStyle = '#ffffff'
          ctx2d.fill()
          ctx2d.strokeStyle = '#cbd5e1'
          ctx2d.lineWidth = 1.2
          ctx2d.stroke()
          ctx2d.fillStyle = '#0f172a'
          ctx2d.font = '600 14px system-ui, -apple-system, sans-serif'
          ctx2d.fillText((n.title || (n.type === 'canvas' ? n.path : 'Markdown')).slice(0, 48), n.x + 14, n.y + 26)
          ctx2d.fillStyle = '#334155'
          ctx2d.font = '400 12.5px system-ui, -apple-system, sans-serif'
          const bodyTxt = n.type === 'canvas' ? `Canvas: ${n.path}` : (n.text || '')
          drawWrappedText(ctx2d, bodyTxt, n.x + 14, n.y + 48, n.w - 28, 17, Math.max(2, Math.floor((n.h - 54) / 17)))
        } else if (n.type === 'text') {
          ctx2d.fillStyle = cm.stroke === '#64748b' ? '#0f172a' : cm.stroke
          const fs = n.fontSize || 18
          ctx2d.font = `600 ${fs}px system-ui, -apple-system, sans-serif`
          drawWrappedText(ctx2d, n.text || '', n.x + 4, n.y + fs + 2, n.w - 8, Math.round(fs * 1.35), 10)
        } else if (n.type === 'rect') {
          roundRect(n.x, n.y, n.w, n.h, 8)
          ctx2d.fillStyle = cm.fill
          ctx2d.fill()
          ctx2d.strokeStyle = cm.stroke
          ctx2d.lineWidth = n.strokeWidth || 2.5
          if (n.dashed) ctx2d.setLineDash([7, 5])
          ctx2d.stroke()
          ctx2d.setLineDash([])
          if (n.label) {
            ctx2d.fillStyle = cm.stroke
            ctx2d.font = '600 13px system-ui, -apple-system, sans-serif'
            ctx2d.fillText(n.label, n.x + 10, n.y + 22)
          }
        } else if (n.type === 'ellipse') {
          ctx2d.beginPath()
          ctx2d.ellipse(n.x + n.w / 2, n.y + n.h / 2, Math.max(2, n.w / 2), Math.max(2, n.h / 2), 0, 0, Math.PI * 2)
          ctx2d.fillStyle = cm.fill
          ctx2d.fill()
          ctx2d.strokeStyle = cm.stroke
          ctx2d.lineWidth = n.strokeWidth || 2.5
          if (n.dashed) ctx2d.setLineDash([7, 5])
          ctx2d.stroke()
          ctx2d.setLineDash([])
        } else if (n.type === 'freehand' && Array.isArray(n.points) && n.points.length >= 2) {
          ctx2d.beginPath()
          ctx2d.moveTo(n.points[0][0], n.points[0][1])
          for (let i = 1; i < n.points.length; i += 1) ctx2d.lineTo(n.points[i][0], n.points[i][1])
          ctx2d.strokeStyle = cm.stroke
          ctx2d.lineWidth = n.strokeWidth || 3
          ctx2d.lineCap = 'round'
          ctx2d.lineJoin = 'round'
          ctx2d.stroke()
        } else if (n.type === 'line' || n.type === 'arrow') {
          const [p0, p1] = resolveConnectorPts(n, nodeById)
          const geom = connectorPathData(p0, p1, n.curved)
          ctx2d.strokeStyle = cm.stroke
          ctx2d.fillStyle = cm.stroke
          ctx2d.lineWidth = n.strokeWidth || 2.5
          ctx2d.lineCap = 'round'
          if (n.dashed) ctx2d.setLineDash([7, 5])
          ctx2d.beginPath()
          ctx2d.moveTo(p0[0], p0[1])
          if (n.curved) {
            const dx = p1[0] - p0[0]
            const dy = p1[1] - p0[1]
            ctx2d.quadraticCurveTo((p0[0] + p1[0]) / 2 - dy * 0.18, (p0[1] + p1[1]) / 2 + dx * 0.18, p1[0], p1[1])
          } else {
            ctx2d.lineTo(p1[0], p1[1])
          }
          ctx2d.stroke()
          ctx2d.setLineDash([])
          if (n.type === 'arrow') {
            const head = Math.max(10, (n.strokeWidth || 2.5) * 4)
            ctx2d.beginPath()
            ctx2d.moveTo(p1[0], p1[1])
            ctx2d.lineTo(p1[0] - head * Math.cos(geom.angle - Math.PI / 6), p1[1] - head * Math.sin(geom.angle - Math.PI / 6))
            ctx2d.lineTo(p1[0] - head * Math.cos(geom.angle + Math.PI / 6), p1[1] - head * Math.sin(geom.angle + Math.PI / 6))
            ctx2d.closePath()
            ctx2d.fill()
          }
          if (n.label) {
            ctx2d.font = '600 12px system-ui, -apple-system, sans-serif'
            const tw = ctx2d.measureText(n.label).width
            roundRect(geom.mid[0] - tw / 2 - 6, geom.mid[1] - 11, tw + 12, 22, 6)
            ctx2d.fillStyle = '#ffffff'
            ctx2d.fill()
            ctx2d.strokeStyle = cm.stroke
            ctx2d.lineWidth = 1
            ctx2d.stroke()
            ctx2d.fillStyle = cm.stroke
            ctx2d.fillText(n.label, geom.mid[0] - tw / 2, geom.mid[1] + 4)
          }
        }

        if (n.shortId) {
          const b = nodeBounds(n, nodeById)
          ctx2d.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace'
          const tw = ctx2d.measureText(n.shortId).width
          const bw = tw + 12
          const bh = 18
          roundRect(b.x, b.y - bh - 4, bw, bh, 9)
          ctx2d.fillStyle = cm.stroke
          ctx2d.fill()
          ctx2d.fillStyle = '#ffffff'
          ctx2d.fillText(n.shortId, b.x + 6, b.y - 9)
        }
        ctx2d.restore()
      }

      ctx2d.restore()

      try {
        let mediaType = 'image/png'
        let dataUrl = canvas.toDataURL('image/png')
        let b64 = dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : ''
        if (!b64 || b64.length > 1_200_000) {
          mediaType = 'image/jpeg'
          dataUrl = canvas.toDataURL('image/jpeg', 0.86)
          b64 = dataUrl.includes(',') ? dataUrl.slice(dataUrl.indexOf(',') + 1) : ''
        }
        if (!b64) return null
        return {
          mediaType,
          data: b64,
          dataUrl,
          ext: mediaType === 'image/jpeg' ? 'jpg' : 'png',
          shortIds: nodes.map(n => n.shortId).filter(Boolean),
          nodeIds: nodes.map(n => n.id),
        }
      } catch {
        return null
      }
    }

    function rebaseBoard(base, draft, remote) {
      const before = new Map(base.nodes.map(n => [n.id, n]))
      const after = new Map(draft.nodes.map(n => [n.id, n]))
      const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b)
      let conflict = false
      const nodes = remote.nodes.flatMap(node => {
        const old = before.get(node.id)
        const next = after.get(node.id)
        after.delete(node.id)
        if (same(next, old)) return [node]
        if (same(old, node)) return next ? [next] : []
        if (!old || !next) {
          if (!next || Object.keys(next).some(k => k in node && !same(next[k], node[k]))) conflict = true
          return [node]
        }
        const merged = { ...node }
        for (const field of new Set([...Object.keys(old), ...Object.keys(next)])) {
          if (same(old[field], next[field]) || same(node[field], next[field])) continue
          if (!same(old[field], node[field])) { conflict = true; continue }
          if (field in next) merged[field] = next[field]
          else delete merged[field]
        }
        return [merged]
      })
      for (const [id, node] of after) {
        if (!before.has(id)) nodes.push(node)
        else if (!same(before.get(id), node)) conflict = true
      }
      return { board: { ...remote, viewport: draft.viewport, nodes }, conflict }
    }

    function createBoardWriter(id, initial, store, release) {
      const key = `dsh.memorial.board-draft.${id}`
      const listeners = new Set()
      let base = initial
      let draft = null
      let journal = null
      let timer = null
      let running = null
      let newest = null
      let sent = null
      let durable = false
      let status = 'idle'
      let leaving = false
      let conflict = false
      try {
        journal = localStorage.getItem(key)
        const copy = journal && JSON.parse(journal)
        if (Array.isArray(copy?.draft?.nodes) && Array.isArray(copy?.base?.nodes)) {
          base = copy.base
          draft = copy.draft
          if (Array.isArray(copy.sent?.nodes) && initial.updatedAt > base.updatedAt) {
            const first = rebaseBoard(base, copy.sent, initial)
            const last = rebaseBoard(copy.sent, draft, first.board)
            base = initial
            draft = last.board
            conflict = last.conflict
          }
        }
      } catch {}
      const notify = (kind, error) => { for (const fn of listeners) fn(kind, error) }
      const checkpoint = () => {
        try {
          if (draft) {
            const data = JSON.stringify({ base, draft, ...(sent && sent !== draft ? { sent } : {}) })
            localStorage.setItem(key, data)
            journal = data
            durable = true
          } else if (journal) {
            if (localStorage.getItem(key) === journal) localStorage.removeItem(key)
            journal = null
          }
        } catch {}
      }
      const adopt = remote => {
        if (!remote || remote.updatedAt <= base.updatedAt) return
        if (draft) {
          const merged = rebaseBoard(base, draft, remote)
          conflict ||= merged.conflict
          draft = JSON.stringify(merged.board.nodes) === JSON.stringify(remote.nodes) ? null : merged.board
        }
        base = remote
        durable = false
        status = draft ? 'saving' : 'saved'
        notify('remote')
        if (conflict && listeners.size) { notify('conflict'); conflict = false }
      }
      adopt(initial)
      const writer = {
        get board() { return draft || base },
        get status() { return status },
        subscribe(fn) {
          listeners.add(fn)
          leaving = false
          if (conflict) { fn('conflict'); conflict = false }
          if (draft) void writer.flush()
          else if (journal) checkpoint()
          return () => { listeners.delete(fn) }
        },
        receive(remote) {
          if (running) {
            if (!newest || remote?.updatedAt > newest.updatedAt) newest = remote
          } else adopt(remote)
        },
        edit(board, owner) {
          draft = board
          leaving = false
          durable = false
          status = 'saving'
          notify('edit', owner)
          clearTimeout(timer)
          timer = setTimeout(() => { void writer.flush() }, 450)
        },
        leave() {
          leaving = true
          checkpoint()
          return writer.flush()
        },
        flush() {
          clearTimeout(timer)
          timer = null
          if (running) return running
          if (!draft) {
            if (!listeners.size) release(writer)
            return Promise.resolve(true)
          }
          const drain = async () => {
            status = 'saving'
            notify('saving')
            while (draft) {
              const sending = draft
              sent = sending
              try {
                const res = await store.operate({ action: 'update_board', memorialId: id, expectedBoardUpdatedAt: base.updatedAt, board: sending }, { keepalive: leaving })
                const server = res.result.memorial.board
                const byId = new Map(sending.nodes.map(n => [n.id, n]))
                base = { ...server, nodes: server.nodes.map(n => {
                  const known = byId.get(n.id)
                  return known && JSON.stringify(known) === JSON.stringify(n) ? known : n
                }) }
                draft = draft === sending ? null : rebaseBoard(sending, draft, base).board
                sent = null
                if (journal) checkpoint()
              } catch (err) {
                if (err?.code === 'board_conflict' && err.board?.updatedAt > base.updatedAt) {
                  adopt(err.board)
                } else {
                  status = 'error'
                  checkpoint()
                  notify('error', err)
                  return false
                }
              }
              if (newest) { adopt(newest); newest = null }
              if (conflict && listeners.size) { notify('conflict'); conflict = false }
            }
            status = 'saved'
            checkpoint()
            notify('saved')
            return true
          }
          running = drain().finally(() => {
            sent = null
            running = null
            if (!listeners.size && (!draft || durable)) release(writer)
          })
          return running
        },
      }
      return writer
    }

    function fitTextArea(el) {
      if (!el) return 0
      el.style.height = 'auto'
      const height = el.scrollHeight
      el.style.height = height + 'px'
      return Math.max(32, height + 8)
    }

    const mountTextArea = el => { fitTextArea(el) }

    function zoomAround(vp, factor, x, y) {
      const zoom = Math.round(Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, vp.zoom * factor)) * 1000) / 1000
      return { x: round2(x - (x - vp.x) * zoom / vp.zoom), y: round2(y - (y - vp.y) * zoom / vp.zoom), zoom }
    }

    function trackPointer(active, event, onMove, onEnd, everyMove = false) {
      active.current?.()
      const { pointerId } = event
      let frame = 0
      let latest = null
      const flush = () => {
        frame = 0
        if (latest) onMove(latest)
        latest = null
      }
      const move = e => {
        if (e.pointerId !== pointerId) return
        latest = e
        if (everyMove) flush()
        else if (!frame) frame = requestAnimationFrame(flush)
      }
      const finish = cancelled => {
        window.removeEventListener('pointermove', move)
        window.removeEventListener('pointerup', up)
        window.removeEventListener('pointercancel', interrupted)
        window.removeEventListener('blur', cancel)
        active.current = null
        if (frame) cancelAnimationFrame(frame)
        if (!cancelled) flush()
        onEnd(cancelled)
      }
      const up = e => { if (e.pointerId === pointerId) finish(false) }
      const interrupted = e => { if (e.pointerId === pointerId) finish(true) }
      const cancel = () => finish(true)
      active.current = cancel
      window.addEventListener('pointermove', move)
      window.addEventListener('pointerup', up)
      window.addEventListener('pointercancel', interrupted)
      window.addEventListener('blur', cancel)
    }

    function createBoardViews(api) {
      const { ctx, store, shouldIgnoreShortcut } = api
      const writers = new Map()
      const getWriter = memorial => {
        if (writers.has(memorial.id)) return writers.get(memorial.id)
        const initial = memorial.board || { schema: BOARD_SCHEMA, version: 1, title: memorial.title || 'Board', viewport: { x: 0, y: 0, zoom: 1 }, nodes: [], updatedAt: 0 }
        const writer = createBoardWriter(memorial.id, initial, store, old => {
          if (writers.get(memorial.id) === old) writers.delete(memorial.id)
        })
        writers.set(memorial.id, writer)
        return writer
      }
      const regEn = ctx.locale.register(NS_BOARD, 'en', EN)
      const regZh = ctx.locale.register(NS_BOARD, 'zh', ZH)

      const wrapTip = (label, child, side = 'top') => (Tooltip
        ? h(Tooltip, { key: child?.key ?? undefined, label, side, portal: true, delayMs: 360 }, child)
        : child)

      const BoardCard = React.memo(function BoardCard({ node: n, isSel, isEdit, actions, t, canDispatch, memorialId, workspacePath, onOpenCanvas }) {
        const cm = COLOR_META[n.color] || COLOR_META.slate

        if (n.type === 'frame') {
          return h('div', {
            key: n.id,
            className: `mmb-node mmb-frame${isSel ? ' is-sel' : ''}${n.locked ? ' is-locked' : ''}`,
            style: { left: `${n.x}px`, top: `${n.y}px`, width: `${n.w}px`, height: `${n.h}px`, zIndex: n.zIndex || 0 },
            onPointerDown: e => actions.current.startNodeMove(e, n),
          },
          h('div', { className: 'mmb-frame-head', onDoubleClick: e => { e.stopPropagation(); actions.current.beginEditing(n) } },
            isEdit
              ? h(Input, {
                  value: n.title || '',
                  className: 'mmb-frame-input',
                  autoFocus: true,
                  'aria-label': t('frameTitle'), maxLength: 120,
                  onChange: e => actions.current.editField(n, 'title', e.target.value),
                  onBlur: () => actions.current.finishEditing(n.id),
                  onKeyDown: e => { if (!isImeComposing(e) && (e.key === 'Enter' || e.key === 'Escape')) actions.current.finishEditing(n.id) },
                  onPointerDown: e => e.stopPropagation(),
                })
              : h('span', { className: 'mmb-frame-title', title: n.title || t('frameTitle') }, n.title || t('frameTitle')),
            canDispatch ? h('button', {
              type: 'button',
              className: 'mmb-frame-send',
              onPointerDown: e => e.stopPropagation(),
              onClick: e => { e.stopPropagation(); actions.current.requestSendFrame(n) },
            }, t('frameSend')) : null))
        }

        if (n.type === 'image') {
          const url = resolveAssetUrl(memorialId, n.path, workspacePath)
          return h('div', {
            key: n.id,
            className: `mmb-node mmb-image${isSel ? ' is-sel' : ''}${n.locked ? ' is-locked' : ''}`,
            style: { left: `${n.x}px`, top: `${n.y}px`, width: `${n.w}px`, height: `${n.h}px`, zIndex: n.zIndex || 1 },
            onPointerDown: e => actions.current.startNodeMove(e, n),
            onDoubleClick: e => { e.stopPropagation(); if (url) actions.current.setLightbox({ src: url, alt: n.caption || n.alt || '' }) },
          },
          url ? h('img', {
            src: url,
            alt: n.alt || '',
            draggable: false,
            'data-board-node-id': n.id,
            className: 'mmb-img-el',
          }) : h('div', { className: 'mmb-img-missing' }, n.path),
          (n.caption || n.alt) ? h('div', { className: 'mmb-img-cap mmp-ellip' }, n.caption || n.alt) : null)
        }

        if (n.type === 'sticky') {
          return h('div', {
            key: n.id,
            className: `mmb-node mmb-sticky${isSel ? ' is-sel' : ''}${n.locked ? ' is-locked' : ''}`,
            style: {
              left: `${n.x}px`, top: `${n.y}px`, width: `${n.w}px`, height: `${n.h}px`, zIndex: n.zIndex || 2,
              '--mmb-ink': cm.stroke,
            },
            onPointerDown: e => actions.current.startNodeMove(e, n),
            onDoubleClick: e => { e.stopPropagation(); actions.current.beginEditing(n) },
          },
          n.shortId ? h('span', { className: 'mmb-badge', style: { background: cm.stroke } }, n.shortId) : null,
          isEdit
            ? h('textarea', {
                className: 'mmb-sticky-ta',
                value: n.text || '',
                placeholder: t('stickyPh'), 'aria-label': t('stickyPh'), maxLength: 1200,
                autoFocus: true,
                onPointerDown: e => e.stopPropagation(),
                onChange: e => actions.current.editField(n, 'text', e.target.value),
                onKeyDown: e => { if (!isImeComposing(e) && e.key === 'Escape') actions.current.finishEditing(n.id) },
                onBlur: () => actions.current.finishEditing(n.id),
              })
            : h('div', { className: 'mmb-sticky-body' }, n.text || h('span', { className: 'mmb-ph' }, t('stickyPh'))))
        }

        if (n.type === 'text') {
          return h('div', {
            key: n.id,
            className: `mmb-node mmb-text${isSel ? ' is-sel' : ''}${n.locked ? ' is-locked' : ''}`,
            style: {
              left: `${n.x}px`, top: `${n.y}px`, width: `${n.w}px`, minHeight: `${n.h}px`, zIndex: n.zIndex || 3,
              fontSize: `${n.fontSize || 18}px`,
              color: n.color === 'slate' ? 'var(--dsw-alias-label-primary)' : cm.stroke,
            },
            onPointerDown: e => actions.current.startNodeMove(e, n),
            onDoubleClick: e => { e.stopPropagation(); actions.current.beginEditing(n) },
          },
          isEdit
            ? h('textarea', {
                className: 'mmb-text-ta',
                ref: mountTextArea,
                rows: 1,
                value: n.text || '',
                placeholder: t('textPh'), 'aria-label': t('textPh'), maxLength: 1200,
                autoFocus: true,
                onPointerDown: e => e.stopPropagation(),
                onChange: e => {
                  const el = e.currentTarget
                  actions.current.editField(n, 'text', el.value, { h: fitTextArea(el) })
                },
                onKeyDown: e => { if (!isImeComposing(e) && e.key === 'Escape') actions.current.finishEditing(n.id) },
                onBlur: () => actions.current.finishEditing(n.id),
              })
            : h('div', { className: 'mmb-text-body' }, n.text || h('span', { className: 'mmb-ph' }, t('textPh'))))
        }

        if (n.type === 'markdown') {
          return h('div', {
            key: n.id,
            className: `mmb-node mmb-md${isSel ? ' is-sel' : ''}${n.locked ? ' is-locked' : ''}`,
            onBlur: e => { if (isEdit && !e.currentTarget.contains(e.relatedTarget)) actions.current.finishEditing(n.id) },
            style: { left: `${n.x}px`, top: `${n.y}px`, width: `${n.w}px`, height: `${n.h}px`, zIndex: n.zIndex || 2 },
            onPointerDown: e => actions.current.startNodeMove(e, n),
            onDoubleClick: e => { e.stopPropagation(); actions.current.beginEditing(n) },
          },
          h('div', { className: 'mmb-md-head' },
            isEdit
              ? h(Input, {
                  value: n.title || '',
                  placeholder: t('mdTitlePh'), 'aria-label': t('mdTitlePh'), maxLength: 140,
                  onPointerDown: e => e.stopPropagation(),
                  onChange: e => actions.current.editField(n, 'title', e.target.value),
                  onKeyDown: e => { if (!isImeComposing(e) && e.key === 'Escape') actions.current.finishEditing(n.id) },
                })
              : h('span', { className: 'mmb-md-title mmp-ellip' }, n.title || t('mdTitlePh')),
            isEdit ? h(Button, { size: 'sm', variant: 'primary', onPointerDown: e => e.stopPropagation(), onClick: () => actions.current.finishEditing(n.id) }, t('done')) : null),
          isEdit
            ? h('textarea', {
                className: 'mmb-md-ta',
                value: n.text || '',
                placeholder: t('mdBodyPh'), 'aria-label': t('mdBodyPh'), maxLength: 8000,
                autoFocus: true,
                onPointerDown: e => e.stopPropagation(),
                onChange: e => actions.current.editField(n, 'text', e.target.value),
                onKeyDown: e => { if (!isImeComposing(e) && e.key === 'Escape') actions.current.finishEditing(n.id) },
              })
            : h('div', { className: 'mmb-md-body' },
                MarkdownText
                  ? h(MarkdownText, { text: n.text || '', labels: markdownLabels(t) })
                  : h('pre', { className: 'mmb-md-pre' }, n.text || '')))
        }

        if (n.type === 'canvas') {
          return h('div', {
            key: n.id,
            className: `mmb-node mmb-canvas${isSel ? ' is-sel' : ''}${n.locked ? ' is-locked' : ''}`,
            style: { left: `${n.x}px`, top: `${n.y}px`, width: `${n.w}px`, height: `${n.h}px`, zIndex: n.zIndex || 2 },
            onPointerDown: e => actions.current.startNodeMove(e, n),
          },
          h('div', { className: 'mmb-md-head' },
            h('span', { className: 'mmb-md-title mmp-ellip' }, h(IconCodeOutlineRegular, { size: 13 }), ' ', n.title || n.path),
            h(Button, {
              size: 'sm',
              variant: 'ghost',
              icon: h(IconRightUpOutlineRegular, { size: 12 }),
              onPointerDown: e => e.stopPropagation(),
              onClick: e => {
                e.stopPropagation()
                if (typeof onOpenCanvas === 'function') onOpenCanvas(n)
              },
            }, t('openCanvas'))),
          h('div', { className: 'mmb-canvas-body' },
            h('code', { className: 'mmb-canvas-path' }, n.path)))
        }
        return null
      })

      const BoardShape = React.memo(function BoardShape({ node: n, isSel, actions, fromNode, toNode, zoom }) {
        const cm = COLOR_META[n.color] || COLOR_META.vermilion
        const sw = n.strokeWidth || 2.5
        const dash = n.dashed ? '8 5' : undefined

        if (n.type === 'rect') {
          return h('g', { key: n.id, className: 'mmb-svg-item', onPointerDown: e => actions.current.startNodeMove(e, n) },
            h('rect', {
              x: n.x, y: n.y, width: n.w, height: n.h, rx: 8,
              fill: cm.fill, stroke: cm.stroke, strokeWidth: sw, strokeDasharray: dash,
              className: 'mmb-hit-shape',
            }),
            n.shortId ? h('g', { transform: `translate(${n.x}, ${n.y - 22})` },
              h('rect', { x: 0, y: 0, width: Math.max(24, n.shortId.length * 8 + 10), height: 18, rx: 9, fill: cm.stroke }),
              h('text', { x: 6, y: 12.5, fill: 'var(--dsw-alias-label-primary-foreground)', fontSize: 10.5, fontWeight: 700 }, n.shortId)) : null,
            isSel ? h('rect', { x: n.x - 2, y: n.y - 2, width: n.w + 4, height: n.h + 4, rx: 9, fill: 'none', stroke: 'var(--dsw-alias-state-business-primary)', vectorEffect: 'non-scaling-stroke', strokeWidth: 1.4, strokeDasharray: '4 3', pointerEvents: 'none' }) : null)
        }

        if (n.type === 'ellipse') {
          return h('g', { key: n.id, className: 'mmb-svg-item', onPointerDown: e => actions.current.startNodeMove(e, n) },
            h('ellipse', {
              cx: n.x + n.w / 2, cy: n.y + n.h / 2, rx: Math.max(2, n.w / 2), ry: Math.max(2, n.h / 2),
              fill: cm.fill, stroke: cm.stroke, strokeWidth: sw, strokeDasharray: dash,
              className: 'mmb-hit-shape',
            }),
            n.shortId ? h('g', { transform: `translate(${n.x}, ${n.y - 22})` },
              h('rect', { x: 0, y: 0, width: Math.max(24, n.shortId.length * 8 + 10), height: 18, rx: 9, fill: cm.stroke }),
              h('text', { x: 6, y: 12.5, fill: 'var(--dsw-alias-label-primary-foreground)', fontSize: 10.5, fontWeight: 700 }, n.shortId)) : null)
        }

        if (n.type === 'freehand') {
          const d = smoothPath(n.points)
          return h('g', { key: n.id, className: 'mmb-svg-item', onPointerDown: e => actions.current.startNodeMove(e, n) },
            h('path', { d, fill: 'none', stroke: 'transparent', strokeWidth: Math.max(14, sw * 4), className: 'mmb-hit-stroke' }),
            h('path', { d, fill: 'none', stroke: cm.stroke, strokeWidth: sw, strokeLinecap: 'round', strokeLinejoin: 'round', pointerEvents: 'none' }),
            n.shortId ? h('g', { transform: `translate(${n.x}, ${n.y - 22})` },
              h('rect', { x: 0, y: 0, width: Math.max(24, n.shortId.length * 8 + 10), height: 18, rx: 9, fill: cm.stroke }),
              h('text', { x: 6, y: 12.5, fill: 'var(--dsw-alias-label-primary-foreground)', fontSize: 10.5, fontWeight: 700 }, n.shortId)) : null)
        }

        if (n.type === 'line' || n.type === 'arrow') {
          const [p0, p1] = connectorEndpoints(n, fromNode, toNode)
          const geom = connectorPathData(p0, p1, n.curved)
          const handleR = 5.5 / Math.max(0.35, zoom)
          return h('g', { key: n.id, className: 'mmb-svg-item', onPointerDown: e => actions.current.startNodeMove(e, n), onDoubleClick: e => { e.stopPropagation(); actions.current.beginEditing(n) } },
            h('path', { d: geom.d, fill: 'none', stroke: 'transparent', strokeWidth: Math.max(16, sw * 4), className: 'mmb-hit-stroke' }),
            h('path', {
              d: geom.d, fill: 'none', stroke: cm.stroke, strokeWidth: sw, strokeLinecap: 'round', strokeDasharray: dash,
              markerEnd: n.type === 'arrow' ? `url(#mmb-arr-${n.color || 'vermilion'})` : undefined,
              pointerEvents: 'none',
            }),
            n.label ? h('g', { transform: `translate(${geom.mid[0]}, ${geom.mid[1]})`, pointerEvents: 'none' },
              h('rect', { x: -(n.label.length * 4.5 + 10), y: -11, width: n.label.length * 9 + 20, height: 22, rx: 6, fill: 'var(--dsw-alias-bg-layer-2)', stroke: cm.stroke, strokeWidth: 1 }),
              h('text', { x: 0, y: 4, textAnchor: 'middle', fill: cm.stroke, fontSize: 12, fontWeight: 600 }, n.label)) : null,
            n.shortId ? h('g', { transform: `translate(${geom.mid[0] - 12}, ${geom.mid[1] - (n.label ? 32 : 22)})`, pointerEvents: 'none' },
              h('rect', { x: 0, y: 0, width: Math.max(24, n.shortId.length * 8 + 10), height: 18, rx: 9, fill: cm.stroke }),
              h('text', { x: 6, y: 12.5, fill: 'var(--dsw-alias-label-primary-foreground)', fontSize: 10.5, fontWeight: 700 }, n.shortId)) : null,
            isSel && !n.locked ? h('circle', {
              cx: p0[0], cy: p0[1], r: handleR, className: 'mmb-end-handle',
              onPointerDown: e => actions.current.startConnectorEndDrag(e, n, 0),
            }) : null,
            isSel && !n.locked ? h('circle', {
              cx: p1[0], cy: p1[1], r: handleR, className: 'mmb-end-handle',
              onPointerDown: e => actions.current.startConnectorEndDrag(e, n, 1),
            }) : null)
        }
        return null
      })

      const subscribeLocale = fn => ctx.locale.subscribe(fn)
      const localeRevision = () => ctx.locale.getSnapshot().revision

      function BoardWorkspace({ memorial, onToast, onOpenCanvas, feedback }) {
        const revision = React.useSyncExternalStore(subscribeLocale, localeRevision)
        const t = React.useMemo(() => ctx.locale.bind(NS_BOARD), [revision])
        const writer = React.useMemo(() => getWriter(memorial), [memorial.id])
        const viewportKey = 'dsh.memorial.board-view.' + memorial.id
        const [nodes, setNodes] = React.useState(() => writer.board.nodes)
        const [viewport, setViewport] = React.useState(() => {
          try {
            const local = JSON.parse(sessionStorage.getItem(viewportKey))
            if (local && [local.x, local.y, local.zoom].every(Number.isFinite)) return local
          } catch {}
          return writer.board.viewport
        })
        const [tool, setTool] = React.useState('select')
        const [color, setColor] = React.useState('vermilion')
        const [strokeWidth, setStrokeWidth] = React.useState(2.5)
        const [selectedIds, setSelectedIds] = React.useState(() => new Set())
        const [editingId, setEditingId] = React.useState(null)
        const [marquee, setMarquee] = React.useState(null)
        const [drawing, setDrawing] = React.useState(null)
        const [preview, setPreview] = React.useState(null)
        const [pendingText, setPendingText] = React.useState(null)
        const editSession = React.useRef(null)
        const pointerGesture = React.useRef(null)
        const actions = React.useRef(null)
        const [snapTarget, setSnapTarget] = React.useState(null)
        const [guides, setGuides] = React.useState([])
        const [spaceDown, setSpaceDown] = React.useState(false)
        const [panning, setPanning] = React.useState(false)
        const [dragFiles, setDragFiles] = React.useState(false)
        const [uploading, setUploading] = React.useState(false)
        const [syncState, setSyncState] = React.useState('idle')
        const { replyText: promptText, setReplyText: setPromptText, clearReply, staleReply, targetLabel, recipient, stamp } = feedback
        const [sending, setSending] = React.useState(false)
        const [confirmSendFrame, setConfirmSendFrame] = React.useState(null)
        const [lightbox, setLightbox] = React.useState(null)
        const [guideOpen, setGuideOpen] = React.useState(false)

        const stageRef = React.useRef(null)
        const fileInputRef = React.useRef(null)
        const nodesRef = React.useRef(nodes)
        const viewportRef = React.useRef(viewport)
        const historyRef = React.useRef({ past: [], future: [] })
        const mounted = React.useRef(false)
        const message = React.useRef(null)
        message.current = (kind, err) => onToast?.(kind === 'conflict' ? t('remoteConflict') : err?.code === 'board_capacity' ? t('boardLimit') : err?.message || String(err))
        const [histTick, setHistTick] = React.useState(0)
        viewportRef.current = viewport

        React.useEffect(() => {
          mounted.current = true
          setConfirmSendFrame(null)
          writers.set(memorial.id, writer)
          const update = (kind, err) => {
            if (kind === 'error' || kind === 'conflict') message.current(kind, err)
            setSyncState(writer.status)
            if (kind === 'remote' || (kind === 'edit' && err !== mounted)) {
              pointerGesture.current?.()
              setPendingText(null)
              editSession.current = null
              historyRef.current = { past: [], future: [] }
              setHistTick(v => v + 1)
              setEditingId(null)
              setSelectedIds(new Set())
            }
            nodesRef.current = writer.board.nodes
            setNodes(nodesRef.current)
          }
          const unsub = writer.subscribe(update)
          update('open')
          const leave = () => {
            try { sessionStorage.setItem(viewportKey, JSON.stringify(viewportRef.current)) } catch {}
            void writer.leave()
          }
          window.addEventListener('pagehide', leave)
          return () => {
            mounted.current = false
            window.removeEventListener('pagehide', leave)
            unsub()
            leave()
          }
        }, [writer])

        React.useEffect(() => { writer.receive(memorial.board) }, [writer, memorial.board?.updatedAt])

        const commitNodes = React.useCallback((updater, { recordHistory = true, historyBase } = {}) => {
          const activeWriter = mounted.current ? writer : getWriter(store.getSnapshot().state.memorials.find(item => item.id === memorial.id) || memorial)
          const prev = activeWriter.board.nodes
          const next = typeof updater === 'function' ? updater(prev) : updater
          if (next === prev && !historyBase) return false
          const board = { ...activeWriter.board, nodes: next, viewport: viewportRef.current, updatedAt: Date.now() }
          if (!boardFits(board)) { message.current('error', { code: 'board_capacity' }); return false }
          if (mounted.current && recordHistory) {
            historyRef.current.past = [...historyRef.current.past.slice(-(MAX_HISTORY - 1)), historyBase || prev]
            historyRef.current.future = []
            setHistTick(v => v + 1)
          }
          nodesRef.current = next
          activeWriter.edit(board, mounted)
          if (!mounted.current) void activeWriter.leave()
          return true
        }, [writer])

        const undo = React.useCallback(() => {
          const hist = historyRef.current
          const current = nodesRef.current
          const prev = hist.past.at(-1)
          if (!prev || !commitNodes(prev, { recordHistory: false })) return
          hist.past.pop()
          hist.future = [current, ...hist.future.slice(0, MAX_HISTORY - 1)]
          setHistTick(v => v + 1)
        }, [commitNodes])

        const redo = React.useCallback(() => {
          const hist = historyRef.current
          const current = nodesRef.current
          const next = hist.future[0]
          if (!next || !commitNodes(next, { recordHistory: false })) return
          hist.future.shift()
          hist.past = [...hist.past.slice(-(MAX_HISTORY - 1)), current]
          setHistTick(v => v + 1)
        }, [commitNodes])

        const screenToWorld = React.useCallback((clientX, clientY) => {
          const rect = stageRef.current?.getBoundingClientRect()
          if (!rect) return { x: 0, y: 0 }
          const vp = viewportRef.current
          return {
            x: (clientX - rect.left - vp.x) / vp.zoom,
            y: (clientY - rect.top - vp.y) / vp.zoom,
          }
        }, [])

        const viewportCenterWorld = React.useCallback(() => {
          const rect = stageRef.current?.getBoundingClientRect()
          const vp = viewportRef.current
          if (!rect) return { x: 240, y: 180 }
          return {
            x: (rect.width / 2 - vp.x) / vp.zoom,
            y: (rect.height / 2 - vp.y) / vp.zoom,
          }
        }, [])

        const fitNodes = React.useCallback(targetList => {
          const rect = stageRef.current?.getBoundingClientRect()
          if (!rect) return
          const list = targetList && targetList.length > 0 ? targetList : nodesRef.current
          if (list.length === 0) {
            setViewport({ x: 0, y: 0, zoom: 1 })
            return
          }
          const map = new Map(nodesRef.current.map(n => [n.id, n]))
          let minX = Infinity
          let minY = Infinity
          let maxX = -Infinity
          let maxY = -Infinity
          for (const n of list) {
            const b = nodeBounds(n, map)
            minX = Math.min(minX, b.x)
            minY = Math.min(minY, b.y)
            maxX = Math.max(maxX, b.x + b.w)
            maxY = Math.max(maxY, b.y + b.h)
          }
          const pad = 72
          const bw = Math.max(120, maxX - minX)
          const bh = Math.max(120, maxY - minY)
          const zoom = Math.min(1.5, Math.max(MIN_ZOOM, Math.min((rect.width - pad * 2) / bw, (rect.height - pad * 2) / bh)))
          const cx = (minX + maxX) / 2
          const cy = (minY + maxY) / 2
          setViewport({
            x: round2(rect.width / 2 - cx * zoom),
            y: round2(rect.height / 2 - cy * zoom),
            zoom: Math.round(zoom * 1000) / 1000,
          })
        }, [])

        const zoomBy = React.useCallback((factor, anchorClient) => {
          const rect = stageRef.current?.getBoundingClientRect()
          if (!rect) return
          const ax = anchorClient ? anchorClient.x - rect.left : rect.width / 2
          const ay = anchorClient ? anchorClient.y - rect.top : rect.height / 2
          setViewport(prev => zoomAround(prev, factor, ax, ay))
        }, [])

        const uploadImagesAt = React.useCallback(async (files, dropWorld = null) => {
          const imgs = Array.from(files || []).filter(f => f && (/^image\//i.test(f.type) || /\.(?:png|jpe?g|webp|gif|avif|bmp|ico|svg)$/i.test(f.name)))
          if (imgs.length === 0 || !memorial?.id) return
          if (nodesRef.current.length + imgs.length > MAX_BOARD_NODES) { onToast?.(t('boardLimit')); return }
          setUploading(true)
          const origin = dropWorld || viewportCenterWorld()
          const added = []
          try {
            for (let i = 0; i < imgs.length; i += 1) {
              const file = imgs[i]
              if (file.size > 10 * 1024 * 1024) throw new Error(tf(t, 'fileTooLarge', { name: file.name }))
              const dataUrl = await new Promise((resolveUrl, rejectUrl) => {
                const reader = new FileReader()
                reader.addEventListener('load', () => resolveUrl(String(reader.result || '')))
                reader.addEventListener('error', () => rejectUrl(new Error('Failed to read image')))
                reader.readAsDataURL(file)
              })
              const dims = await new Promise(resolveDims => {
                const probe = new Image()
                probe.addEventListener('load', () => resolveDims({ w: probe.naturalWidth || 480, h: probe.naturalHeight || 320 }))
                probe.addEventListener('error', () => resolveDims({ w: 480, h: 320 }))
                probe.src = dataUrl
              })
              const res = await store.uploadAsset({
                memorialId: memorial.id,
                filename: file.name || 'board-image',
                mime: file.type,
                dataBase64: dataUrl,
                attach: false,
              })
              const savedPath = res?.asset?.path
              if (!savedPath) continue
              const maxW = 460
              const ratio = dims.w > 0 ? dims.h / dims.w : 0.68
              const w = Math.min(maxW, Math.max(180, dims.w))
              const hVal = Math.max(120, Math.round(w * ratio))
              const maxZ = nodesRef.current.reduce((acc, n) => Math.max(acc, n.zIndex || 0), 0) + added.length + 1
              added.push({
                id: makeId('img'),
                type: 'image',
                path: savedPath,
                alt: file.name || '',
                caption: file.name ? file.name.replace(/\.[^.]+$/, '') : '',
                naturalWidth: dims.w,
                naturalHeight: dims.h,
                x: round2(origin.x - w / 2 + i * (w + 36)),
                y: round2(origin.y - hVal / 2),
                w,
                h: hVal,
                zIndex: maxZ,
                color: 'blue',
              })
            }
          } catch (err) {
            onToast?.(err?.message || String(err))
          } finally {
            if (added.length > 0 && commitNodes(prev => [...prev, ...added])) {
              setSelectedIds(new Set(added.map(n => n.id)))
              setTool('select')
            }
            setUploading(false)
          }
        }, [memorial?.id, viewportCenterWorld, commitNodes, onToast, t])

        const finishEditing = React.useCallback((id = editSession.current?.id) => {
          const session = editSession.current
          if (!session || session.id !== id) return
          editSession.current = null
          const n = nodesRef.current.find(item => item.id === id)
          if (n?.type === 'text' && !n.text?.trim()) commitNodes(prev => prev.filter(item => item.id !== id), { recordHistory: !session.recorded })
          if (!n || (n.type === 'text' && !n.text?.trim())) setSelectedIds(ids => {
            const next = new Set(ids)
            next.delete(id)
            return next
          })
          setPendingText(null)
          setEditingId(null)
        }, [commitNodes])

        const beginEditing = n => {
          if (n.locked || editSession.current?.id === n.id) return
          finishEditing()
          editSession.current = { id: n.id, recorded: false }
          setEditingId(n.id)
        }

        const editField = (n, field, value, patch = {}) => {
          const session = editSession.current
          if (session?.id !== n.id) return
          const current = nodesRef.current.find(item => item.id === n.id)
          const next = { ...(current ?? n), [field]: value, ...patch }
          if (n.type === 'text' && !value.trim()) {
            if (current) {
              if (!commitNodes(prev => prev.filter(item => item.id !== n.id), { recordHistory: !session.recorded })) return
              session.recorded = true
            }
            setPendingText(next)
          } else if (commitNodes(prev => current ? prev.map(item => item.id === n.id ? next : item) : [...prev, next], { recordHistory: !session.recorded })) {
            setPendingText(null)
            session.recorded = true
          }
        }

        const deleteSelected = React.useCallback(() => {
          if (selectedIds.size === 0) return
          const drop = new Set(selectedIds)
          commitNodes(prev => prev.filter(n => !drop.has(n.id) || n.locked))
          setSelectedIds(new Set())
          finishEditing()
        }, [selectedIds, commitNodes, finishEditing])

        const duplicateSelected = React.useCallback(() => {
          if (selectedIds.size === 0) return
          const picked = nodesRef.current.filter(n => selectedIds.has(n.id))
          if (picked.length === 0) return
          let maxZ = nodesRef.current.reduce((acc, n) => Math.max(acc, n.zIndex || 0), 0)
          const clones = picked.map(n => {
            const copy = {
              ...n,
              id: makeId(n.type.slice(0, 3)),
              x: round2(n.x + 28),
              y: round2(n.y + 28),
              zIndex: ++maxZ,
              locked: false,
            }
            delete copy.fromBinding
            delete copy.toBinding
            if (Array.isArray(n.points)) copy.points = n.points.map(pt => [round2(pt[0] + 28), round2(pt[1] + 28)])
            if (copy.shortId) copy.shortId = nextShortId([...nodesRef.current, copy])
            return copy
          })
          if (commitNodes(prev => [...prev, ...clones])) setSelectedIds(new Set(clones.map(c => c.id)))
        }, [selectedIds, commitNodes])

        React.useEffect(() => {
          const el = stageRef.current
          if (!el) return undefined
          let frame = 0
          let next = null
          const touches = new Map()
          let pinch = null
          const show = vp => {
            next = vp
            if (!frame) frame = requestAnimationFrame(() => {
              frame = 0
              setViewport(next)
              next = null
            })
          }
          const onWheel = e => {
            if (e.defaultPrevented || e.target.closest?.('.mmb-inspector, .mmb-dock, .mmb-ai-bar, .mmb-lb')) return
            const zoom = e.ctrlKey || e.metaKey
            if (!zoom) {
              for (let scroll = e.target.closest?.('.mmb-md-body *, .mmb-md-body, .mmb-sticky-body, textarea'); scroll; scroll = scroll.parentElement) {
                if ((e.deltaY && scroll.scrollHeight > scroll.clientHeight) || (e.deltaX && scroll.scrollWidth > scroll.clientWidth)) return
                if (scroll.matches('.mmb-md-body, .mmb-sticky-body, textarea')) break
              }
            }
            e.preventDefault()
            const prev = next ?? viewportRef.current
            if (zoom) {
              const rect = el.getBoundingClientRect()
              show(zoomAround(prev, Math.exp(-e.deltaY * .008), e.clientX - rect.left, e.clientY - rect.top))
            } else {
              show({ ...prev, x: round2(prev.x - e.deltaX), y: round2(prev.y - e.deltaY) })
            }
          }
          const pair = () => {
            const [a, b] = touches.values()
            return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, distance: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)) }
          }
          const move = e => {
            if (!touches.has(e.pointerId)) return
            touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
            if (!pinch) return
            const p = pair()
            const base = zoomAround(pinch.vp, p.distance / pinch.distance, pinch.x - pinch.left, pinch.y - pinch.top)
            show({ ...base, x: round2(base.x + p.x - pinch.x), y: round2(base.y + p.y - pinch.y) })
          }
          const clear = () => {
            touches.clear()
            pinch = null
            window.removeEventListener('pointermove', move)
            window.removeEventListener('pointerup', end)
            window.removeEventListener('pointercancel', end)
            window.removeEventListener('blur', clear)
          }
          const end = e => {
            if (!touches.delete(e.pointerId)) return
            pinch = null
            if (!touches.size) clear()
          }
          const down = e => {
            if (e.pointerType !== 'touch' || e.target.closest?.('input, textarea, button, a, .mmb-inspector, .mmb-dock, .mmb-ai-bar, .mmb-lb')) return
            if (!touches.size) {
              window.addEventListener('pointermove', move)
              window.addEventListener('pointerup', end)
              window.addEventListener('pointercancel', end)
              window.addEventListener('blur', clear)
            }
            if (touches.size < 2) touches.set(e.pointerId, { x: e.clientX, y: e.clientY })
            if (touches.size < 2) return
            e.preventDefault()
            e.stopPropagation()
            if (pinch) return
            pointerGesture.current?.()
            const { left, top } = el.getBoundingClientRect()
            pinch = { ...pair(), left, top, vp: next ?? viewportRef.current }
          }
          el.addEventListener('wheel', onWheel, { passive: false })
          el.addEventListener('pointerdown', down, true)
          return () => {
            el.removeEventListener('wheel', onWheel)
            el.removeEventListener('pointerdown', down, true)
            clear()
            pointerGesture.current?.()
            if (frame) cancelAnimationFrame(frame)
          }
        }, [])

        React.useEffect(() => {
          if (typeof window === 'undefined') return undefined
          const el = stageRef.current
          if (!el) return undefined
          const onKeyDown = e => {
            if (shouldIgnoreShortcut(e) || lightbox) return
            if (e.code === 'Space') {
              e.preventDefault()
              setSpaceDown(true)
              return
            }
            const mod = e.metaKey || e.ctrlKey
            const k = e.key.toLowerCase()
            if (mod && k === 'z') {
              e.preventDefault()
              if (e.shiftKey) redo()
              else undo()
              return
            }
            if (mod && k === 'd') { e.preventDefault(); duplicateSelected(); return }
            if (mod && k === 'a') { e.preventDefault(); setSelectedIds(new Set(nodesRef.current.map(n => n.id))); return }
            if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); deleteSelected(); return }
            if (e.key === 'Escape') { setSelectedIds(new Set()); finishEditing(); setTool('select'); return }
            if (!mod && !e.altKey) {
              if (e.key === '?') { e.preventDefault(); setGuideOpen(true); return }
              if (e.shiftKey && (e.code === 'Digit1' || e.key === '!')) { e.preventDefault(); fitNodes(); return }
              if (e.shiftKey && (e.code === 'Digit2' || e.key === '@')) {
                e.preventDefault()
                if (selectedIds.size) fitNodes(nodesRef.current.filter(n => selectedIds.has(n.id)))
                return
              }
              const map = { v: 'select', h: 'hand', p: 'freehand', a: 'arrow', l: 'line', r: 'rect', o: 'ellipse', s: 'sticky', t: 'text', m: 'markdown', f: 'frame' }
              if (map[k]) { setTool(map[k]); finishEditing() }
              else if (k === 'i') fileInputRef.current?.click()
            }
          }
          const releaseSpace = () => setSpaceDown(false)
          const onKeyUp = e => { if (e.code === 'Space') releaseSpace() }
          const onPaste = e => {
            if (shouldIgnoreShortcut(e) || lightbox) return
            const items = e.clipboardData?.items
            if (!items) return
            const imgs = []
            for (const item of items) {
              if (item.kind === 'file' && /^image\//i.test(item.type)) {
                const f = item.getAsFile()
                if (f) imgs.push(f)
              }
            }
            if (imgs.length > 0) {
              e.preventDefault()
              void uploadImagesAt(imgs)
            }
          }
          el.addEventListener('keydown', onKeyDown)
          window.addEventListener('keyup', onKeyUp)
          window.addEventListener('blur', releaseSpace)
          el.addEventListener('paste', onPaste)
          return () => {
            el.removeEventListener('keydown', onKeyDown)
            window.removeEventListener('keyup', onKeyUp)
            window.removeEventListener('blur', releaseSpace)
            el.removeEventListener('paste', onPaste)
          }
        }, [undo, redo, duplicateSelected, deleteSelected, fitNodes, selectedIds, uploadImagesAt, lightbox, finishEditing])

        const nodeById = React.useMemo(() => new Map(nodes.map(n => [n.id, n])), [nodes])
        const selectedNodes = React.useMemo(() => [...selectedIds].map(id => preview?.get(id) ?? nodeById.get(id) ?? (pendingText?.id === id ? pendingText : null)).filter(Boolean), [nodeById, preview, pendingText, selectedIds])
        const sortedNodes = React.useMemo(() => (
          nodes.toSorted((a, b) => (a.type === 'frame' ? -1 : 0) - (b.type === 'frame' ? -1 : 0) || (a.zIndex - b.zIndex))
        ), [nodes])

        const connectPair = React.useMemo(() => {
          if (preview || selectedNodes.length !== 2) return null
          const [a, b] = selectedNodes
          if (!isStepCard(a) || !isStepCard(b) || !nodeById.has(a.id) || !nodeById.has(b.id) || findLink(nodes, a.id, b.id)) return null
          const dx = (b.x + b.w / 2) - (a.x + a.w / 2)
          const dy = (b.y + b.h / 2) - (a.y + a.h / 2)
          return (Math.abs(dx) >= Math.abs(dy) ? dx >= 0 : dy >= 0) ? [a, b] : [b, a]
        }, [preview, selectedNodes, nodeById, nodes])
        const stepSource = !preview && selectedNodes.length === 1 && isStepCard(selectedNodes[0]) && nodeById.has(selectedNodes[0].id) ? selectedNodes[0] : null

        const revealNode = node => {
          const rect = stageRef.current?.getBoundingClientRect()
          if (!rect) return
          const vp = viewportRef.current
          const left = node.x * vp.zoom + vp.x
          const top = node.y * vp.zoom + vp.y
          if (left >= 16 && top >= 16 && left + node.w * vp.zoom <= rect.width - 16 && top + node.h * vp.zoom <= rect.height - 16) return
          setViewport({
            ...vp,
            x: round2(rect.width / 2 - (node.x + node.w / 2) * vp.zoom),
            y: round2(rect.height / 2 - (node.y + node.h / 2) * vp.zoom),
          })
        }

        const connectSelected = () => {
          if (!connectPair) return
          const [from, to] = connectPair
          let link = null
          const ok = commitNodes(prev => {
            const a = prev.find(n => n.id === from.id)
            const b = prev.find(n => n.id === to.id)
            if (!a || !b || findLink(prev, a.id, b.id)) return prev
            const maxZ = prev.reduce((acc, n) => Math.max(acc, n.zIndex || 0), 0)
            link = boundArrow(a, b, { id: makeId('arr'), color, strokeWidth, zIndex: maxZ + 1 })
            return [...prev, link]
          })
          if (ok && link) {
            setSelectedIds(new Set([link.id]))
            stageRef.current?.focus({ preventScroll: true })
          }
        }

        const addNextStep = () => {
          if (!stepSource) return
          finishEditing()
          let step = null
          const ok = commitNodes(prev => {
            const source = prev.find(n => n.id === stepSource.id)
            if (!source) return prev
            const size = { w: 320, h: 200 }
            const slot = findOpenSlot(source, size, prev)
            const maxZ = prev.reduce((acc, n) => Math.max(acc, n.zIndex || 0), 0)
            step = {
              id: makeId('md'),
              type: 'markdown',
              x: slot.x,
              y: slot.y,
              w: size.w,
              h: size.h,
              zIndex: maxZ + 1,
              color: 'slate',
              title: nextStepTitle(source, t('nextStepTitle')),
              text: '',
            }
            const link = boundArrow(source, step, { id: makeId('arr'), color, strokeWidth, zIndex: maxZ + 2 })
            return [...prev, step, link]
          })
          if (ok && step) {
            setSelectedIds(new Set([step.id]))
            setTool('select')
            revealNode(step)
            stageRef.current?.focus({ preventScroll: true })
          }
        }

        const startPan = e => {
          e.preventDefault()
          const sx = e.clientX
          const sy = e.clientY
          const ox = viewportRef.current.x
          const oy = viewportRef.current.y
          setPanning(true)
          const onMove = ev => {
            setViewport(prev => ({ ...prev, x: round2(ox + (ev.clientX - sx)), y: round2(oy + (ev.clientY - sy)) }))
          }
          trackPointer(pointerGesture, e, onMove, () => setPanning(false))
        }

        const addQuickCard = (kind, worldPt) => {
          const maxZ = nodesRef.current.reduce((acc, n) => Math.max(acc, n.zIndex || 0), 0) + 1
          let created = null
          if (kind === 'sticky') {
            created = {
              id: makeId('stk'),
              type: 'sticky',
              x: round2(worldPt.x - 110),
              y: round2(worldPt.y - 80),
              w: 220,
              h: 160,
              zIndex: maxZ,
              color: color === 'slate' ? 'amber' : color,
              text: '',
              shortId: nextShortId(nodesRef.current),
            }
          } else if (kind === 'text') {
            created = {
              id: makeId('txt'),
              type: 'text',
              x: round2(worldPt.x - 10),
              y: round2(worldPt.y - 16),
              w: 220,
              h: 44,
              zIndex: maxZ,
              color,
              text: '',
              fontSize: 18,
            }
          } else if (kind === 'markdown') {
            created = {
              id: makeId('md'),
              type: 'markdown',
              x: round2(worldPt.x - 210),
              y: round2(worldPt.y - 140),
              w: 420,
              h: 280,
              zIndex: maxZ,
              color: 'slate',
              title: t('mdTitlePh'),
              text: '',
            }
          }
          if (!created) return
          if (kind === 'text') setPendingText(created)
          else if (!commitNodes(prev => [...prev, created])) return
          beginEditing(created)
          setSelectedIds(new Set([created.id]))
          setTool('select')
        }

        const onStagePointerDown = e => {
          if (e.button === 1 || (e.button === 0 && (spaceDown || tool === 'hand'))) {
            startPan(e)
            return
          }
          if (e.button !== 0) return
          const pt = screenToWorld(e.clientX, e.clientY)
          finishEditing()

          if (tool === 'sticky' || tool === 'text' || tool === 'markdown') {
            if (e.pointerType === 'touch') {
              trackPointer(pointerGesture, e, () => {}, cancelled => { if (!cancelled) addQuickCard(tool, pt) })
            } else addQuickCard(tool, pt)
            return
          }

          if (tool === 'select') {
            if (!e.shiftKey) setSelectedIds(new Set())
            const sx = pt.x
            const sy = pt.y
            const startMarquee = { x: sx, y: sy, w: 0, h: 0 }
            setMarquee(startMarquee)
            const onMove = ev => {
              const cur = screenToWorld(ev.clientX, ev.clientY)
              const box = {
                x: Math.min(sx, cur.x),
                y: Math.min(sy, cur.y),
                w: Math.abs(cur.x - sx),
                h: Math.abs(cur.y - sy),
              }
              setMarquee(box)
              const hits = new Set()
              for (const n of nodesRef.current) {
                if (rectsIntersect(box, nodeBounds(n, nodeById))) hits.add(n.id)
              }
              setSelectedIds(hits)
            }
            trackPointer(pointerGesture, e, onMove, cancelled => {
              setMarquee(null)
              if (cancelled) setSelectedIds(selectedIds)
            })
            return
          }

          e.preventDefault()
          const snapStart = (tool === 'arrow' || tool === 'line')
            ? findSnapTarget(pt.x, pt.y, nodesRef.current, new Set(), viewportRef.current.zoom)
            : null
          const startPt = snapStart ? [snapStart.x, snapStart.y] : [round2(pt.x), round2(pt.y)]
          let draft = {
            kind: tool,
            color,
            strokeWidth,
            startX: startPt[0],
            startY: startPt[1],
            x: startPt[0],
            y: startPt[1],
            w: 0,
            h: 0,
            points: [startPt, startPt],
            fromBinding: snapStart ? { nodeId: snapStart.nodeId, anchor: snapStart.anchor } : undefined,
            toBinding: undefined,
          }
          setDrawing(draft)
          if (snapStart) setSnapTarget(snapStart)

          const onMove = ev => {
            const cur = screenToWorld(ev.clientX, ev.clientY)
            if (draft.kind === 'freehand') {
              const last = draft.points[draft.points.length - 1]
              if (Math.hypot(cur.x - last[0], cur.y - last[1]) < 3 / Math.max(0.25, viewportRef.current.zoom)) return
              draft = { ...draft, points: [...draft.points, [round2(cur.x), round2(cur.y)]] }
              setDrawing(draft)
              return
            }
            if (draft.kind === 'arrow' || draft.kind === 'line') {
              const exclude = new Set(draft.fromBinding?.nodeId ? [draft.fromBinding.nodeId] : [])
              const snapEnd = findSnapTarget(cur.x, cur.y, nodesRef.current, exclude, viewportRef.current.zoom)
              setSnapTarget(snapEnd)
              const endPt = snapEnd ? [snapEnd.x, snapEnd.y] : [round2(cur.x), round2(cur.y)]
              draft = {
                ...draft,
                points: [draft.points[0], endPt],
                toBinding: snapEnd ? { nodeId: snapEnd.nodeId, anchor: snapEnd.anchor } : undefined,
              }
              setDrawing(draft)
              return
            }
            draft = {
              ...draft,
              x: round2(Math.min(draft.startX, cur.x)),
              y: round2(Math.min(draft.startY, cur.y)),
              w: round2(Math.abs(cur.x - draft.startX)),
              h: round2(Math.abs(cur.y - draft.startY)),
            }
            setDrawing(draft)
          }

          const onUp = cancelled => {
            setDrawing(null)
            setSnapTarget(null)
            if (cancelled) return
            const maxZ = nodesRef.current.reduce((acc, n) => Math.max(acc, n.zIndex || 0), 0) + 1
            let created = null
            if (draft.kind === 'freehand') {
              if (draft.points.length < 2) return
              const xs = draft.points.map(p => p[0])
              const ys = draft.points.map(p => p[1])
              created = {
                id: makeId('ink'),
                type: 'freehand',
                x: round2(Math.min(...xs)),
                y: round2(Math.min(...ys)),
                w: Math.max(8, round2(Math.max(...xs) - Math.min(...xs))),
                h: Math.max(8, round2(Math.max(...ys) - Math.min(...ys))),
                points: draft.points,
                color: draft.color,
                strokeWidth: draft.strokeWidth,
                zIndex: maxZ,
                shortId: nextShortId(nodesRef.current),
              }
            } else if (draft.kind === 'arrow' || draft.kind === 'line') {
              const [p0, p1] = draft.points
              if (Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) < 10) return
              created = {
                id: makeId(draft.kind === 'arrow' ? 'arr' : 'lin'),
                type: draft.kind,
                x: round2(Math.min(p0[0], p1[0])),
                y: round2(Math.min(p0[1], p1[1])),
                w: Math.max(8, round2(Math.abs(p1[0] - p0[0]))),
                h: Math.max(8, round2(Math.abs(p1[1] - p0[1]))),
                points: [p0, p1],
                color: draft.color,
                strokeWidth: draft.strokeWidth,
                ...(draft.fromBinding ? { fromBinding: draft.fromBinding } : {}),
                ...(draft.toBinding ? { toBinding: draft.toBinding } : {}),
                zIndex: maxZ,
                shortId: nextShortId(nodesRef.current),
              }
            } else if (draft.kind === 'frame') {
              if (draft.w < 40 && draft.h < 40) return
              const frameCount = nodesRef.current.filter(n => n.type === 'frame').length + 1
              created = {
                id: makeId('frm'),
                type: 'frame',
                title: tf(t, 'frameDefault', { n: frameCount }),
                x: draft.x,
                y: draft.y,
                w: Math.max(180, draft.w),
                h: Math.max(120, draft.h),
                color: 'slate',
                zIndex: 0,
              }
            } else if (draft.kind === 'rect' || draft.kind === 'ellipse') {
              if (draft.w < 10 && draft.h < 10) return
              created = {
                id: makeId(draft.kind.slice(0, 3)),
                type: draft.kind,
                x: draft.x,
                y: draft.y,
                w: Math.max(16, draft.w),
                h: Math.max(16, draft.h),
                color: draft.color,
                strokeWidth: draft.strokeWidth,
                fillOpacity: 0.08,
                zIndex: maxZ,
                shortId: nextShortId(nodesRef.current),
              }
            }
            if (created && commitNodes(prev => [...prev, created])) {
              setSelectedIds(new Set([created.id]))
              if (draft.kind !== 'freehand') setTool('select')
            }
          }

          trackPointer(pointerGesture, e, onMove, onUp, tool === 'freehand')
        }

        const finishPreview = (snapshot, changes, cancelled) => {
          setPreview(null)
          if (cancelled || !changes) return
          const current = nodesRef.current
          if (current === snapshot) {
            commitNodes(current.map(n => changes.get(n.id) ?? n))
            return
          }
          const original = new Map(snapshot.map(n => [n.id, n]))
          commitNodes(current.map(n => {
            const change = changes.get(n.id)
            if (!change) return n
            const next = { ...n }
            for (const key of ['x', 'y', 'w', 'h', 'points', 'fromBinding', 'toBinding']) {
              if (change[key] === original.get(n.id)?.[key]) continue
              if (key in change) next[key] = change[key]
              else delete next[key]
            }
            return next
          }))
        }

        const startNodeMove = (e, node) => {
          if (e.button !== 0 || spaceDown || tool !== 'select') return
          if (editingId === node.id) return
          e.stopPropagation()
          let activeSet
          if (e.shiftKey) {
            activeSet = new Set(selectedIds)
            if (activeSet.has(node.id)) activeSet.delete(node.id)
            else activeSet.add(node.id)
            setSelectedIds(activeSet)
            return
          }
          activeSet = selectedIds.has(node.id) ? new Set(selectedIds) : new Set([node.id])
          setSelectedIds(activeSet)

          if (node.locked) return
          const moveIds = new Set(activeSet)
          for (const id of activeSet) {
            const n = nodeById.get(id)
            if (n?.type === 'frame') {
              for (const child of nodesRef.current) {
                if (isContainedInFrame(child, n) && !child.locked) moveIds.add(child.id)
              }
            }
          }
          for (const id of moveIds) {
            if (nodeById.get(id)?.locked) moveIds.delete(id)
          }
          if (moveIds.size === 0) return

          const startPt = screenToWorld(e.clientX, e.clientY)
          const snapshot = nodesRef.current
          const origMap = new Map(snapshot.filter(n => moveIds.has(n.id)).map(n => [n.id, n]))
          const staticNodes = snapshot.filter(n => !moveIds.has(n.id) && n.type !== 'freehand' && n.type !== 'line' && n.type !== 'arrow')
          const anchorOrig = origMap.get(node.id)
          let moved = false
          let changes = null

          const onMove = ev => {
            const cur = screenToWorld(ev.clientX, ev.clientY)
            let dx = cur.x - startPt.x
            let dy = cur.y - startPt.y
            if (!moved && Math.hypot(dx, dy) < 2 / Math.max(0.25, viewportRef.current.zoom)) return
            moved = true
            if (anchorOrig && !ev.altKey && anchorOrig.type !== 'line' && anchorOrig.type !== 'arrow' && anchorOrig.type !== 'freehand') {
              const res = computeAlignmentGuides({ x: anchorOrig.x + dx, y: anchorOrig.y + dy, w: anchorOrig.w, h: anchorOrig.h }, staticNodes, viewportRef.current.zoom)
              dx += res.dx
              dy += res.dy
              setGuides(res.guides)
            } else {
              setGuides([])
            }
            changes = new Map()
            for (const [id, o] of origMap) {
              const next = { ...o, x: round2(o.x + dx), y: round2(o.y + dy) }
              if (Array.isArray(o.points)) next.points = o.points.map(pt => [round2(pt[0] + dx), round2(pt[1] + dy)])
              changes.set(id, next)
            }
            setPreview(changes)
          }

          trackPointer(pointerGesture, e, onMove, cancelled => {
            setGuides([])
            finishPreview(snapshot, changes, cancelled)
          })
        }

        const startResize = (e, node, handle) => {
          if (e.button !== 0 || node.locked) return
          e.stopPropagation()
          e.preventDefault()
          const startPt = screenToWorld(e.clientX, e.clientY)
          const snapshot = nodesRef.current
          const orig = node
          const ratio = orig.h > 0 ? orig.w / orig.h : 1
          let changes = null

          const onMove = ev => {
            const cur = screenToWorld(ev.clientX, ev.clientY)
            const dx = cur.x - startPt.x
            const dy = cur.y - startPt.y
            let left = orig.x
            let top = orig.y
            let right = orig.x + orig.w
            let bottom = orig.y + orig.h
            if (handle.includes('w')) left = Math.min(right - 24, orig.x + dx)
            if (handle.includes('e')) right = Math.max(left + 24, orig.x + orig.w + dx)
            if (handle.includes('n')) top = Math.min(bottom - 24, orig.y + dy)
            if (handle.includes('s')) bottom = Math.max(top + 24, orig.y + orig.h + dy)
            if (orig.type === 'image' && handle.length === 2 && !ev.shiftKey) {
              const newW = right - left
              const newH = Math.max(24, newW / ratio)
              if (handle.includes('n')) top = bottom - newH
              else bottom = top + newH
            }
            changes = new Map([[orig.id, {
              ...orig,
              x: round2(left),
              y: round2(top),
              w: round2(right - left),
              h: round2(bottom - top),
            }]])
            setPreview(changes)
          }

          trackPointer(pointerGesture, e, onMove, cancelled => finishPreview(snapshot, changes, cancelled))
        }

        const startConnectorEndDrag = (e, conn, endIdx) => {
          if (e.button !== 0 || conn.locked) return
          e.stopPropagation()
          e.preventDefault()
          const snapshot = nodesRef.current
          const map = new Map(snapshot.map(n => [n.id, n]))
          const [origP0, origP1] = resolveConnectorPts(conn, map)
          let changes = null

          const onMove = ev => {
            const cur = screenToWorld(ev.clientX, ev.clientY)
            const otherBind = endIdx === 0 ? conn.toBinding?.nodeId : conn.fromBinding?.nodeId
            const snap = findSnapTarget(cur.x, cur.y, snapshot, new Set(otherBind ? [otherBind] : []), viewportRef.current.zoom)
            setSnapTarget(snap)
            const pt = snap ? [snap.x, snap.y] : [round2(cur.x), round2(cur.y)]
            const nextPts = endIdx === 0 ? [pt, origP1] : [origP0, pt]
            const updated = {
              ...conn,
              points: nextPts,
              x: round2(Math.min(nextPts[0][0], nextPts[1][0])),
              y: round2(Math.min(nextPts[0][1], nextPts[1][1])),
              w: Math.max(8, round2(Math.abs(nextPts[1][0] - nextPts[0][0]))),
              h: Math.max(8, round2(Math.abs(nextPts[1][1] - nextPts[0][1]))),
            }
            if (endIdx === 0) {
              if (snap) updated.fromBinding = { nodeId: snap.nodeId, anchor: snap.anchor }
              else delete updated.fromBinding
            } else if (snap) {
              updated.toBinding = { nodeId: snap.nodeId, anchor: snap.anchor }
            } else {
              delete updated.toBinding
            }
            changes = new Map([[conn.id, updated]])
            setPreview(changes)
          }

          trackPointer(pointerGesture, e, onMove, cancelled => {
            setSnapTarget(null)
            finishPreview(snapshot, changes, cancelled)
          })
        }

        const updateSelected = patch => {
          if (selectedIds.size === 0) return
          commitNodes(prev => prev.map(n => (selectedIds.has(n.id) && !n.locked ? { ...n, ...patch } : n)))
        }

        const alignSelected = kind => {
          const picked = selectedNodes.filter(n => !n.locked)
          if (picked.length < 2) return
          const map = new Map(picked.map(n => [n.id, n]))
          if (kind === 'left') {
            const minX = Math.min(...picked.map(n => n.x))
            commitNodes(prev => prev.map(n => (map.has(n.id) ? { ...n, x: round2(minX) } : n)))
          } else if (kind === 'top') {
            const minY = Math.min(...picked.map(n => n.y))
            commitNodes(prev => prev.map(n => (map.has(n.id) ? { ...n, y: round2(minY) } : n)))
          } else if (kind === 'dist-h') {
            const ordered = picked.toSorted((a, b) => a.x - b.x)
            let cursor = ordered[0].x
            const posMap = new Map()
            for (const n of ordered) {
              posMap.set(n.id, round2(cursor))
              cursor += n.w + 36
            }
            commitNodes(prev => prev.map(n => (posMap.has(n.id) ? { ...n, x: posMap.get(n.id) } : n)))
          }
        }

        const wrapSelectedInFrame = () => {
          if (selectedNodes.length === 0) return
          const map = new Map(nodes.map(n => [n.id, n]))
          let minX = Infinity
          let minY = Infinity
          let maxX = -Infinity
          let maxY = -Infinity
          for (const n of selectedNodes) {
            const b = nodeBounds(n, map)
            minX = Math.min(minX, b.x)
            minY = Math.min(minY, b.y)
            maxX = Math.max(maxX, b.x + b.w)
            maxY = Math.max(maxY, b.y + b.h)
          }
          const frameCount = nodes.filter(n => n.type === 'frame').length + 1
          const frame = {
            id: makeId('frm'),
            type: 'frame',
            title: tf(t, 'frameDefault', { n: frameCount }),
            x: round2(minX - 28),
            y: round2(minY - 36),
            w: round2(Math.max(200, maxX - minX + 56)),
            h: round2(Math.max(140, maxY - minY + 64)),
            color: 'slate',
            zIndex: 0,
          }
          if (commitNodes(prev => [frame, ...prev])) setSelectedIds(new Set([frame.id]))
        }

        const shiftZOrder = dir => {
          if (selectedIds.size === 0) return
          const minZ = nodes.reduce((acc, n) => Math.min(acc, n.zIndex || 1), 1)
          const maxZ = nodes.reduce((acc, n) => Math.max(acc, n.zIndex || 1), 1)
          commitNodes(prev => prev.map(n => {
            if (!selectedIds.has(n.id) || n.type === 'frame') return n
            return { ...n, zIndex: dir === 'front' ? maxZ + 1 : Math.max(1, minZ - 1) }
          }))
        }

        const handleExportPng = () => {
          const snap = renderBoardSnapshot(stageRef.current, nodesRef.current, selectedIds)
          if (!snap) { onToast?.(t('needContent')); return }
          const a = document.createElement('a')
          a.href = snap.dataUrl
          a.download = `${(memorial?.title || 'board').replace(/[^\w\u4e00-\u9fa5-]+/g, '-').slice(0, 48)}.${snap.ext}`
          document.body.appendChild(a)
          a.click()
          a.remove()
          onToast?.(t('exportedToast'), 'success')
        }

        const handleDispatch = async (mode, overrideIds = null) => {
          if (!memorial?.sessionId) return
          const scopeSet = overrideIds ? new Set(overrideIds) : selectedIds
          if (staleReply) return onToast?.(staleReply)
          const hasAnyContent = nodesRef.current.length > 0 || promptText.trim().length > 0
          if (!hasAnyContent) {
            onToast?.(t('needContent'))
            return
          }
          setSending(true)
          try {
            if (!await writer.flush() || !mounted.current) return
            const snap = renderBoardSnapshot(stageRef.current, nodesRef.current, scopeSet)
            const snapshots = snap ? [{
              mediaType: snap.mediaType,
              data: snap.data,
              name: `${(memorial.title || 'board').replace(/[^\w-]+/g, '-').slice(0, 40) || 'board'}-snapshot.${snap.ext}`,
              annotationShortIds: snap.shortIds,
            }] : []
            const result = await store.dispatch({
              memorialId: memorial.id,
              ...stamp,
              expectedSessionId: memorial.sessionId,
              expectedBoardUpdatedAt: writer.board.updatedAt,
              mode,
              surface: 'board',
              extraNote: promptText.trim(),
              observedVersion: memorial.currentVersion || 1,
              selectedNodeIds: scopeSet.size > 0 ? [...scopeSet] : [],
              ...(snapshots.length > 0 ? { snapshots } : {}),
            })
            clearReply()
            onToast?.(tf(t, result.queued ? 'queuedToast' : 'sentToast', { title: recipient }), 'success', {
              label: t('openConversation'),
              onClick: () => store.openSession(memorial.sessionId, 'chat'),
            })
          } catch (err) {
            onToast?.(err?.message || String(err))
          } finally {
            setSending(false)
          }
        }

        const requestSendFrame = node => {
          if (!memorial?.sessionId || sending) return
          setConfirmSendFrame({ id: node.id, title: (node.title || '').trim() || t('frameTitle') })
        }

        const onPromptKeyDown = e => {
          if (isImeComposing(e)) return
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            if (!sending) void handleDispatch('revise')
          }
        }

        const onDropFiles = e => {
          e.preventDefault()
          setDragFiles(false)
          const files = e.dataTransfer?.files
          if (!files || files.length === 0) return
          const pt = screenToWorld(e.clientX, e.clientY)
          void uploadImagesAt(files, pt)
        }

        const gridStep = Math.max(12, Math.round(24 * viewport.zoom))
        const dotStyle = {
          backgroundSize: `${gridStep}px ${gridStep}px`,
          backgroundPosition: `${Math.round(viewport.x)}px ${Math.round(viewport.y)}px`,
        }
        const worldStyle = {
          transform: `translate3d(${viewport.x}px, ${viewport.y}px, 0) scale(${viewport.zoom})`,
        }

        const singleSel = selectedNodes.length === 1 ? selectedNodes[0] : null
        const singleCanEdit = Boolean(singleSel && !singleSel.locked && ['text', 'sticky', 'markdown', 'frame'].includes(singleSel.type))
        const singleImageUrl = singleSel?.type === 'image' ? resolveAssetUrl(memorial?.id, singleSel.path, memorial?.workspacePath) : ''
        const showStrokeOpts = selectedNodes.some(n => ['rect', 'ellipse', 'line', 'arrow', 'freehand'].includes(n.type))
        const showConnOpts = selectedNodes.some(n => n.type === 'line' || n.type === 'arrow')
        const showFontOpts = selectedNodes.some(n => n.type === 'text')
        const pressed = (test, list = selectedNodes) => list.every(test) || (list.some(test) ? 'mixed' : false)
        const connectors = selectedNodes.filter(n => n.type === 'line' || n.type === 'arrow')
        const dashed = pressed(n => n.dashed, connectors)
        const curved = pressed(n => n.curved, connectors)
        const anyLocked = selectedNodes.some(n => n.locked)
        const canUndo = histTick >= 0 && historyRef.current.past.length > 0
        const canRedo = histTick >= 0 && historyRef.current.future.length > 0

        React.useLayoutEffect(() => {
          actions.current = { startNodeMove, startConnectorEndDrag, handleDispatch, requestSendFrame, editField, beginEditing, finishEditing, setLightbox }
        })
        const connectorZoom = selectedNodes.some(n => n.type === 'line' || n.type === 'arrow') ? viewport.zoom : 1
        const layers = React.useMemo(() => {
          const cards = []
          const shapes = []
          for (const original of pendingText ? [...sortedNodes, pendingText] : sortedNodes) {
            const n = preview?.get(original.id) ?? original
            const isSel = selectedIds.has(n.id)
            if (['rect', 'ellipse', 'line', 'arrow', 'freehand'].includes(n.type)) {
              shapes.push(h(BoardShape, { key: n.id, node: n, isSel, actions,
                fromNode: preview?.get(n.fromBinding?.nodeId) ?? nodeById.get(n.fromBinding?.nodeId),
                toNode: preview?.get(n.toBinding?.nodeId) ?? nodeById.get(n.toBinding?.nodeId),
                zoom: isSel && (n.type === 'line' || n.type === 'arrow') ? connectorZoom : 1,
              }))
            } else {
              cards.push(h(BoardCard, { key: n.id, node: n, isSel, isEdit: n.id === editingId, actions, t,
                canDispatch: Boolean(memorial?.sessionId), memorialId: memorial?.id, workspacePath: memorial?.workspacePath, onOpenCanvas,
              }))
            }
          }
          return { cards, shapes }
        }, [sortedNodes, preview, pendingText, nodeById, selectedIds, editingId, t, memorial?.id, memorial?.workspacePath, memorial?.sessionId, connectorZoom, onOpenCanvas])

        const tools = [
          { id: 'select', label: t('toolSelect') },
          { id: 'hand', label: t('toolHand') },
          { id: 'freehand', label: t('toolFreehand') },
          { id: 'arrow', label: t('toolArrow') },
          { id: 'line', label: t('toolLine') },
          { id: 'rect', label: t('toolRect') },
          { id: 'ellipse', label: t('toolEllipse') },
          { id: 'sticky', label: t('toolSticky') },
          { id: 'text', label: t('toolText') },
          { id: 'markdown', label: t('toolMarkdown') },
          { id: 'frame', label: t('toolFrame') },
        ]

        const guideList = labels => h('ul', { className: 'mmb-guide-list' }, labels.map(label => h('li', { key: label }, label)))
        const viewBar = h('div', { className: 'mmb-viewbar', role: 'group', 'aria-label': t('controls') },
          wrapTip(t('fitAllTip'), h(Button, { size: 'sm', variant: 'outline', icon: h(IconBoard, { kind: 'fit', size: 14 }), 'aria-keyshortcuts': 'Shift+1', onClick: () => fitNodes() }, t('fitAll')), 'bottom'),
          h('div', { className: 'mmb-scale' },
            wrapTip(t('zoomOut'), h(Button, { size: 'sm', variant: 'ghost', 'aria-label': t('zoomOut'), onClick: () => zoomBy(0.8) }, '−'), 'bottom'),
            wrapTip(t('zoomReset'), h(Button, { size: 'sm', variant: 'ghost', 'aria-label': t('zoomReset'), onClick: () => zoomBy(1 / viewportRef.current.zoom) }, Math.round(viewport.zoom * 100) + '%'), 'bottom'),
            wrapTip(t('zoomIn'), h(Button, { size: 'sm', variant: 'ghost', 'aria-label': t('zoomIn'), onClick: () => zoomBy(1.25) }, '+'), 'bottom')),
          wrapTip(t('guideTip'), h(Button, { size: 'sm', variant: 'ghost', className: 'mmb-guide-trigger', 'aria-haspopup': 'dialog', 'aria-keyshortcuts': '?', onClick: () => setGuideOpen(true) }, t('guide')), 'bottom'))

        const stage = h('div', {
          ref: stageRef, role: 'region', tabIndex: 0, 'aria-label': t('emptyTitle'),
          onPointerDownCapture: e => {
            if (!e.target.closest?.('input, textarea, button, a, [contenteditable=true], .mmb-dock, .mmb-inspector, .mmb-ai-bar, .mmb-lb')) {
              e.currentTarget.focus({ preventScroll: true })
            }
          },
          className: `mmb-stage${panning ? ' is-panning' : ''}${spaceDown || tool === 'hand' ? ' is-hand' : ''}${tool !== 'select' && tool !== 'hand' ? ' is-draw' : ''}${dragFiles ? ' is-drag-files' : ''}`,
          style: dotStyle,
          onPointerDown: onStagePointerDown,
          onDragEnter: e => { if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); setDragFiles(true) } },
          onDragOver: e => { if (e.dataTransfer?.types?.includes('Files')) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy' } },
          onDragLeave: e => { if (e.currentTarget === e.target) setDragFiles(false) },
          onDrop: onDropFiles,
        },
        h('input', {
          ref: fileInputRef,
          type: 'file',
          accept: '.png,.jpg,.jpeg,.webp,.gif,.avif,.bmp,.ico,.svg',
          multiple: true,
          className: 'mmb-sr', tabIndex: -1, 'aria-label': t('toolImage'),
          onChange: e => {
            if (e.target.files?.length) void uploadImagesAt(e.target.files)
            e.target.value = ''
          },
        }),

        dragFiles ? h('div', { className: 'mmb-drop-banner' }, t('dropImagesHint')) : null,

        h('div', { className: 'mmb-status-pill', role: 'status' },
          h('span', { className: 'mmb-sync-tag', title: t('boardLimit') }, nodes.length + '/' + MAX_BOARD_NODES),
          syncState === 'error' ? h('span', { className: 'mmb-sync-tag' }, t('unsaved')) : null,
          memorial?.boardPath ? h('span', { className: 'mmb-path-chip mmp-ellip', title: memorial.boardPath }, memorial.boardPath) : null,
          uploading ? h('span', { className: 'mmb-sync-tag' }, t('uploading')) : null,
          syncState === 'saving' ? h('span', { className: 'mmb-sync-tag' }, t('saving')) : null,
          syncState === 'saved' ? h('span', { className: 'mmb-sync-tag is-ok' }, t('saved')) : null),

        selectedNodes.length > 0 ? h('div', {
          className: 'mmb-inspector',
          onPointerDown: e => e.stopPropagation(),
          onClick: e => e.stopPropagation(),
        },
        wrapTip(t('focusSelTip'), h(Button, { size: 'sm', variant: 'ghost', 'aria-keyshortcuts': 'Shift+2', onClick: () => fitNodes(selectedNodes) }, t('focusSel')), 'bottom'),
        singleCanEdit || singleImageUrl ? h('div', { className: 'mmb-insp-group' },
          singleCanEdit ? h(Button, {
            size: 'sm',
            variant: 'ghost',
            icon: IconEditOutlineRegular ? h(IconEditOutlineRegular, { size: 13 }) : undefined,
            onClick: () => beginEditing(singleSel),
          }, t('editNode')) : null,
          singleImageUrl ? h(Button, {
            size: 'sm',
            variant: 'ghost',
            icon: IconEyeOutlineRegular ? h(IconEyeOutlineRegular, { size: 13 }) : undefined,
            onClick: () => setLightbox({ src: singleImageUrl, alt: singleSel.caption || singleSel.alt || '' }),
          }, t('previewImage')) : null) : null,
        connectPair || stepSource ? h('div', { className: 'mmb-insp-group' },
          connectPair ? wrapTip(t('connectTip'), h(Button, { size: 'sm', variant: 'ghost', icon: h(IconBoard, { kind: 'connect', size: 13 }), onClick: connectSelected }, t('connect')), 'bottom') : null,
          stepSource ? wrapTip(t('nextStepTip'), h(Button, { size: 'sm', variant: 'ghost', icon: h(IconBoard, { kind: 'next-step', size: 13 }), onClick: addNextStep }, t('nextStep')), 'bottom') : null) : null,
        h('div', { className: 'mmb-insp-group' },
          COLORS.map(c => h('button', {
            key: c,
            type: 'button',
            className: `mmb-swatch${selectedNodes.every(n => n.color === c) ? ' is-on' : ''}`,
            style: { '--sw': COLOR_META[c].stroke },
            'aria-label': t(c), 'aria-pressed': pressed(n => n.color === c),
            onClick: () => { setColor(c); updateSelected({ color: c }) },
          }))),
        showStrokeOpts ? h('div', { className: 'mmb-insp-group' },
          STROKE_WIDTHS.map((sw, idx) => h(Button, {
            key: sw,
            size: 'sm',
            variant: pressed(n => n.strokeWidth === sw) === true ? 'primary' : 'ghost',
            'aria-pressed': pressed(n => n.strokeWidth === sw), 'aria-label': t(['thin', 'medium', 'thick'][idx]),
            onClick: () => { setStrokeWidth(sw); updateSelected({ strokeWidth: sw }) },
          }, idx === 0 ? 'S' : (idx === 1 ? 'M' : 'L')))) : null,
        showConnOpts ? h('div', { className: 'mmb-insp-group' },
          h(Button, {
            size: 'sm',
            variant: dashed === true ? 'primary' : 'ghost', 'aria-pressed': dashed,
            onClick: () => updateSelected({ dashed: dashed !== true }),
          }, t('dashed')),
          h(Button, {
            size: 'sm',
            variant: curved === true ? 'primary' : 'ghost', 'aria-pressed': curved,
            onClick: () => updateSelected({ curved: curved !== true }),
          }, t('curved')),
          singleSel ? h(Button, {
            size: 'sm',
            variant: 'ghost',
            disabled: singleSel.locked,
            onClick: () => beginEditing(singleSel),
          }, t('addLabel')) : null) : null,
        showFontOpts ? h('div', { className: 'mmb-insp-group' },
          FONT_SIZES.map(fs => h(Button, {
            key: fs,
            size: 'sm',
            variant: pressed(n => n.fontSize === fs) === true ? 'primary' : 'ghost',
            'aria-pressed': pressed(n => n.fontSize === fs), 'aria-label': tf(t, 'fontSize', { n: fs }),
            onClick: () => updateSelected({ fontSize: fs }),
          }, `${fs}`))) : null,
        selectedNodes.length >= 2 ? h('div', { className: 'mmb-insp-group' },
          wrapTip(t('alignLeft'), h(Button, { size: 'sm', variant: 'ghost', 'aria-label': t('alignLeft'), icon: h(IconBoard, { kind: 'align-left', size: 13 }), onClick: () => alignSelected('left') }), 'bottom'),
          wrapTip(t('alignTop'), h(Button, { size: 'sm', variant: 'ghost', 'aria-label': t('alignTop'), icon: h(IconBoard, { kind: 'align-top', size: 13 }), onClick: () => alignSelected('top') }), 'bottom'),
          wrapTip(t('distributeH'), h(Button, { size: 'sm', variant: 'ghost', 'aria-label': t('distributeH'), icon: h(IconBoard, { kind: 'dist-h', size: 13 }), onClick: () => alignSelected('dist-h') }), 'bottom'),
          wrapTip(t('groupFrame'), h(Button, { size: 'sm', variant: 'ghost', 'aria-label': t('groupFrame'), icon: h(IconBoard, { kind: 'frame', size: 13 }), onClick: wrapSelectedInFrame }), 'bottom')) : null,
        h('div', { className: 'mmb-insp-group' },
          wrapTip(t('bringFront'), h(Button, { size: 'sm', variant: 'ghost', 'aria-label': t('bringFront'), icon: h(IconBoard, { kind: 'front', size: 13 }), onClick: () => shiftZOrder('front') }), 'bottom'),
          wrapTip(t('sendBack'), h(Button, { size: 'sm', variant: 'ghost', 'aria-label': t('sendBack'), icon: h(IconBoard, { kind: 'back', size: 13 }), onClick: () => shiftZOrder('back') }), 'bottom'),
          wrapTip(anyLocked ? t('unlock') : t('lock'), h(Button, {
            size: 'sm', variant: anyLocked ? 'primary' : 'ghost', 'aria-label': t('lock'), 'aria-pressed': pressed(n => n.locked),
            icon: h(IconBoard, { kind: anyLocked ? 'lock' : 'unlock', size: 13 }),
            onClick: () => commitNodes(prev => prev.map(n => (selectedIds.has(n.id) ? { ...n, locked: !anyLocked } : n))),
          }), 'bottom'),
          wrapTip(t('duplicate'), h(Button, { size: 'sm', variant: 'ghost', 'aria-label': t('duplicate'), icon: h(IconBoard, { kind: 'copy', size: 13 }), onClick: duplicateSelected }), 'bottom'),
          wrapTip(t('deleteSel'), h(Button, { size: 'sm', variant: 'ghost', 'aria-label': t('deleteSel'), icon: h(IconTrashOutlineRegular, { size: 13 }), onClick: deleteSelected }), 'bottom'))) : null,

        h('div', { className: 'mmb-world', style: worldStyle },
          layers.cards,

          h('svg', { className: 'mmb-svg-layer' },
            h('defs', null,
              COLORS.map(c => h('marker', {
                key: c,
                id: `mmb-arr-${c}`,
                viewBox: '0 0 10 10', refX: 8.5, refY: 5, markerWidth: 6.5, markerHeight: 6.5, orient: 'auto-start-reverse',
              }, h('path', { d: 'M 0 1 L 10 5 L 0 9 z', fill: COLOR_META[c].stroke })))),

            layers.shapes,

            drawing ? (() => {
              const cm = COLOR_META[drawing.color] || COLOR_META.vermilion
              if (drawing.kind === 'freehand') {
                return h('path', { d: smoothPath(drawing.points), fill: 'none', stroke: cm.stroke, strokeWidth: drawing.strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', pointerEvents: 'none' })
              }
              if (drawing.kind === 'arrow' || drawing.kind === 'line') {
                const geom = connectorPathData(drawing.points[0], drawing.points[1], false)
                return h('path', {
                  d: geom.d, fill: 'none', stroke: cm.stroke, strokeWidth: drawing.strokeWidth, strokeLinecap: 'round',
                  markerEnd: drawing.kind === 'arrow' ? `url(#mmb-arr-${drawing.color || 'vermilion'})` : undefined,
                  pointerEvents: 'none',
                })
              }
              if (drawing.kind === 'ellipse') {
                return h('ellipse', { cx: drawing.x + drawing.w / 2, cy: drawing.y + drawing.h / 2, rx: drawing.w / 2, ry: drawing.h / 2, fill: cm.fill, stroke: cm.stroke, strokeWidth: drawing.strokeWidth, pointerEvents: 'none' })
              }
              return h('rect', {
                x: drawing.x, y: drawing.y, width: drawing.w, height: drawing.h, rx: drawing.kind === 'frame' ? 12 : 8,
                fill: drawing.kind === 'frame' ? 'color-mix(in srgb,var(--dsw-alias-label-secondary) 5%,transparent)' : cm.fill,
                stroke: drawing.kind === 'frame' ? 'var(--dsw-alias-label-tertiary)' : cm.stroke,
                strokeWidth: drawing.kind === 'frame' ? 1.5 : drawing.strokeWidth,
                strokeDasharray: drawing.kind === 'frame' ? '6 4' : undefined,
                pointerEvents: 'none',
              })
            })() : null,

            snapTarget ? h('g', { pointerEvents: 'none' },
              h('rect', {
                x: snapTarget.node.x - 3, y: snapTarget.node.y - 3, width: snapTarget.node.w + 6, height: snapTarget.node.h + 6, rx: 10,
                fill: 'none', stroke: 'var(--dsw-alias-state-business-primary)', strokeWidth: 2 / viewport.zoom, opacity: 0.75,
              }),
              h('circle', {
                cx: snapTarget.x, cy: snapTarget.y, r: 6 / viewport.zoom,
                fill: 'var(--dsw-alias-state-business-primary)', stroke: 'var(--dsw-alias-label-primary-foreground)', strokeWidth: 2 / viewport.zoom,
              })) : null,

            guides.map((g, i) => (g.kind === 'v'
              ? h('line', { key: `gv-${i}`, x1: g.pos, y1: g.from, x2: g.pos, y2: g.to, stroke: 'var(--dsw-alias-state-business-primary)', strokeWidth: 1 / viewport.zoom, strokeDasharray: `${4 / viewport.zoom} ${3 / viewport.zoom}`, pointerEvents: 'none' })
              : h('line', { key: `gh-${i}`, x1: g.from, y1: g.pos, x2: g.to, y2: g.pos, stroke: 'var(--dsw-alias-state-business-primary)', strokeWidth: 1 / viewport.zoom, strokeDasharray: `${4 / viewport.zoom} ${3 / viewport.zoom}`, pointerEvents: 'none' }))),

            marquee ? h('rect', {
              x: marquee.x, y: marquee.y, width: marquee.w, height: marquee.h,
              fill: 'color-mix(in srgb,var(--dsw-alias-state-business-primary) 8%,transparent)', stroke: 'var(--dsw-alias-state-business-primary)',
              strokeWidth: 1.2 / viewport.zoom, pointerEvents: 'none',
            }) : null),

          singleSel && !editingId && !singleSel.locked && !['line', 'arrow', 'freehand'].includes(singleSel.type) ? h('div', {
            className: 'mmb-sel-box',
            style: { left: `${singleSel.x}px`, top: `${singleSel.y}px`, width: `${singleSel.w}px`, height: `${singleSel.h}px` },
          },
          ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].map(dir => h('div', {
            key: dir,
            className: `mmb-handle is-${dir}`,
            style: { transform: `scale(${1 / Math.max(0.4, viewport.zoom)})` },
            onPointerDown: e => startResize(e, singleSel, dir),
          }))) : null,

          editingId && (() => {
            const target = nodeById.get(editingId)
            if (!target || (target.type !== 'arrow' && target.type !== 'line')) return null
            const [p0, p1] = resolveConnectorPts(target, nodeById)
            const geom = connectorPathData(p0, p1, target.curved)
            return h('div', {
              className: 'mmb-conn-label-edit',
              style: { left: `${geom.mid[0]}px`, top: `${geom.mid[1]}px` },
              onPointerDown: e => e.stopPropagation(),
            },
            h(Input, {
              value: target.label || '',
              placeholder: t('labelPh'), 'aria-label': t('labelPh'), maxLength: 200,
              autoFocus: true,
              onChange: e => editField(target, 'label', e.target.value),
              onBlur: () => finishEditing(target.id),
              onKeyDown: e => { if (!isImeComposing(e) && (e.key === 'Enter' || e.key === 'Escape')) finishEditing(target.id) },
            }))
          })()),

        !nodes.length && !pendingText ? h('div', { className: 'mmb-empty', onPointerDown: e => e.stopPropagation() },
          h('div', { className: 'mmb-empty-title' }, t('emptyTitle')),
          h('div', { className: 'mmb-empty-desc' }, t('emptyDesc')),
          h('div', { className: 'mmb-empty-acts' },
            h(Button, { size: 'sm', variant: 'primary', icon: h(IconBoard, { kind: 'image', size: 14 }), onClick: () => fileInputRef.current?.click() }, t('emptyAddImages')),
            h(Button, { size: 'sm', variant: 'outline', icon: h(IconBoard, { kind: 'sticky', size: 14 }), onClick: () => addQuickCard('sticky', viewportCenterWorld()) }, t('emptyAddSticky')),
            h(Button, { size: 'sm', variant: 'outline', icon: h(IconBoard, { kind: 'markdown', size: 14 }), onClick: () => addQuickCard('markdown', viewportCenterWorld()) }, t('emptyAddMd')))) : null,

        h('div', { className: 'mmb-dock', role: 'toolbar', 'aria-label': t('boardTools'), onPointerDown: e => e.stopPropagation(), onClick: e => e.stopPropagation() },
          tools.map(item => wrapTip(item.label, h(Button, {
            key: item.id,
            size: 'sm',
            variant: tool === item.id ? 'primary' : 'ghost',
            'aria-label': item.label,
            'aria-pressed': tool === item.id,
            icon: h(IconBoard, { kind: item.id, size: 15 }),
            onClick: () => { setTool(item.id); finishEditing() },
          }))),
          h('span', { className: 'mmb-sep', 'aria-hidden': true }),
          wrapTip(t('toolImage'), h(Button, {
            size: 'sm',
            variant: 'ghost',
            'aria-label': t('toolImage'),
            icon: h(IconBoard, { kind: 'image', size: 15 }),
            onClick: () => fileInputRef.current?.click(),
          })),
          h('span', { className: 'mmb-sep', 'aria-hidden': true }),
          wrapTip(t('undo'), h(Button, { size: 'sm', variant: 'ghost', disabled: !canUndo, 'aria-label': t('undo'), icon: h(IconBoard, { kind: 'undo', size: 14 }), onClick: undo })),
          wrapTip(t('redo'), h(Button, { size: 'sm', variant: 'ghost', disabled: !canRedo, 'aria-label': t('redo'), icon: h(IconBoard, { kind: 'redo', size: 14 }), onClick: redo })),
          wrapTip(t('exportPng'), h(Button, { size: 'sm', variant: 'ghost', 'aria-label': t('exportPng'), icon: h(IconBoard, { kind: 'download', size: 14 }), onClick: handleExportPng }))),

        memorial?.sessionId ? h('div', { className: 'mmb-ai-bar', onPointerDown: e => e.stopPropagation(), onClick: e => e.stopPropagation() },
          h('span', { className: 'mmb-ai-scope', title: selectedIds.size > 0 ? tf(t, 'sendSelection', { n: selectedIds.size }) : t('sendBoard') }, selectedIds.size > 0 ? tf(t, 'sendSelection', { n: selectedIds.size }) : t('sendBoard')),
          h('span', { className: 'mmb-ai-scope', title: targetLabel }, targetLabel),
          h('div', { className: 'mmb-ai-input' },
            h(Input, {
              value: promptText,
              placeholder: t('promptPh'),
              onChange: e => setPromptText(e.target.value),
              onKeyDown: onPromptKeyDown,
            })),
          h(Button, {
            size: 'sm',
            variant: 'ghost',
            disabled: sending,
            'aria-label': t('sendAsk'), icon: h(IconQuestionOutlineRegular, { size: 13 }),
            onClick: () => void handleDispatch('ask-only'),
          }, h('span', { className: 'mmb-send-label' }, t('sendAsk'))),
          h(Button, {
            size: 'sm',
            variant: 'primary',
            disabled: sending,
            'aria-label': t('sendRevise'), icon: h(IconPaperPlaneOutlineRegular, { size: 13 }),
            onClick: () => void handleDispatch('revise'),
          }, h('span', { className: 'mmb-send-label' }, t('sendRevise')))) : null,

        lightbox && ImageLightbox ? h(ImageLightbox, {
          src: lightbox.src,
          alt: lightbox.alt || '',
          labels: { dialog: t('lightboxDialog'), close: t('closeImage') },
          onClose: () => setLightbox(null),
        }) : null,
        lightbox && !ImageLightbox ? h('div', { className: 'mmb-lb', onClick: () => setLightbox(null) },
          h('button', { type: 'button', className: 'mmb-lb-close', 'aria-label': t('closeImage'), onClick: () => setLightbox(null) }, h(IconCloseOutlineRegular, { size: 16 })),
          h('img', { src: lightbox.src, alt: lightbox.alt || '', className: 'mmb-lb-img' })) : null)

        return h('div', { className: 'mmb-workspace' }, viewBar, stage,
          guideOpen && h(Modal, { open: true, className: 'mmp-modal', title: t('guide'), description: t('guideIntro'), closeLabel: t('closeGuide'), onClose: () => setGuideOpen(false) },
            h('div', { className: 'mmb-guide' },
              h('h3', null, t('navigation')),
              guideList([t('fitAllTip'), t('focusSelTip'), t('resetHint'), t('panZoom')]),
              h('h3', null, t('boardTools')),
              guideList([...tools.map(item => item.label), t('toolImage')]),
              h('h3', null, t('editing')),
              guideList([t('connectTip'), t('nextStepTip'), t('undo'), t('redo'), t('duplicate'), t('selectAll'), t('clearSelection'), t('deleteSel') + ' (Delete / Backspace)']))),
          confirmSendFrame ? h(Modal, {
            open: true,
            tone: 'warning',
            className: 'mmp-modal mmp-modal-sm',
            contentClassName: 'mmp-modal-body',
            title: tf(t, 'frameSendConfirmTitle', { title: confirmSendFrame.title }),
            description: t('frameSendConfirmDesc'),
            closeLabel: t('cancel'),
            onClose: () => { if (!sending) setConfirmSendFrame(null) },
            footer: h(React.Fragment, null,
              h(Button, { size: 'sm', variant: 'outline', disabled: sending, 'data-modal-autofocus': true, onClick: () => setConfirmSendFrame(null) }, t('cancel')),
              h(Button, {
                size: 'sm',
                variant: 'primary',
                disabled: sending,
                icon: h(IconPaperPlaneOutlineRegular, { size: 13 }),
                onClick: async () => {
                  const frameId = confirmSendFrame.id
                  setConfirmSendFrame(null)
                  await handleDispatch('revise', [frameId])
                },
              }, t('frameSend'))),
          }) : null)
      }

      return {
        BoardWorkspace,
        readyForReview(memorial) {
          const writer = writers.get(memorial.id)
          return (writer?.status === 'idle' || writer?.status === 'saved') && writer.board.updatedAt === memorial.board?.updatedAt
        },
        dispose() {
          regEn?.()
          regZh?.()
        },
      }
    }

    return { createBoardViews }
  },
  meta: () => ({
    stylesheets: {
      'client.board.css': {
        text: () => `
.mmb-stage{position:relative;flex:1 1 auto;width:100%;min-height:0;overflow:hidden;background-color:var(--dsw-alias-bg-base);background-image:radial-gradient(circle,var(--dsw-alias-border-l2) 1px,transparent 1px);user-select:none;-webkit-user-select:none;touch-action:none}
.mmb-stage:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:-2px}
.mmb-stage.is-hand{cursor:grab}
.mmb-stage.is-panning{cursor:grabbing !important}
.mmb-stage.is-draw{cursor:crosshair}
.mmb-stage.is-drag-files{outline:2px dashed var(--dsw-alias-state-business-primary);outline-offset:-6px}
.mmb-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
.mmb-world{position:absolute;top:0;left:0;transform-origin:0 0;will-change:transform}
.mmb-svg-layer{position:absolute;top:0;left:0;width:1px;height:1px;overflow:visible;pointer-events:none;z-index:30}
.mmb-svg-item{pointer-events:auto}
.mmb-hit-shape{pointer-events:all;cursor:grab}
.mmb-hit-stroke{pointer-events:stroke;cursor:grab}
.mmb-end-handle{fill:var(--dsw-alias-bg-base);stroke:var(--dsw-alias-state-business-primary);stroke-width:2;pointer-events:all;cursor:grab}

.mmb-node{position:absolute;box-sizing:border-box}
.mmb-node.is-locked{cursor:default}
.mmb-frame{border:1.5px dashed var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg);background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 58%,transparent);cursor:grab}
.mmb-frame.is-sel{border-color:var(--dsw-alias-state-business-primary);border-style:solid}
.mmb-frame-head{position:absolute;top:-28px;left:0;right:0;display:flex;align-items:center;justify-content:space-between;gap:8px;height:24px;padding:0 2px}
.mmb-frame-title{min-width:0;font-size:12px;font-weight:600;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mmb-frame-input{width:180px;height:24px;font-size:12px}
.mmb-frame-send{border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font:inherit;font-size:11px;font-weight:500;padding:2px 9px;cursor:pointer;white-space:nowrap}

.mmb-image{border:0;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-bg-layer-1);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-panel);cursor:grab;overflow:visible}
.mmb-image.is-sel{box-shadow:0 0 0 2px var(--dsw-alias-state-business-primary),0 8px 24px color-mix(in srgb,var(--dsw-alias-bg-mask-1) 50%,transparent)}
.mmb-img-el{display:block;width:100%;height:100%;object-fit:contain;border-radius:var(--dsw-radius-sm);pointer-events:none}
.mmb-img-missing{display:flex;align-items:center;justify-content:center;width:100%;height:100%;padding:12px;font-size:12px;color:var(--dsw-alias-label-tertiary);text-align:center;word-break:break-all}
.mmb-img-cap{position:absolute;left:2px;right:2px;bottom:-22px;font-size:11.5px;color:var(--dsw-alias-label-secondary);pointer-events:none}

.mmb-sticky{display:flex;flex-direction:column;padding:12px 13px;border:0;background:color-mix(in srgb,var(--mmb-ink) 14%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary);border-radius:var(--dsw-radius-md);--dsw-elevation-stroke-color:color-mix(in srgb,var(--mmb-ink) 50%,var(--dsw-alias-border-l2));box-shadow:var(--dsw-elevation-panel);cursor:grab}
.mmb-sticky.is-sel{box-shadow:0 0 0 2px var(--dsw-alias-state-business-primary),0 10px 24px color-mix(in srgb,var(--dsw-alias-bg-mask-1) 50%,transparent)}
.mmb-sticky-body{flex:1 1 auto;font-size:13px;line-height:1.5;white-space:pre-wrap;word-break:break-word;overflow:auto}
.mmb-sticky-ta{flex:1 1 auto;width:100%;height:100%;border:0;outline:0;resize:none;background:transparent;color:inherit;font:inherit;font-size:13px;line-height:1.5;user-select:text;-webkit-user-select:text}
.mmb-badge{position:absolute;top:-10px;left:10px;display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:18px;padding:0 6px;border-radius:999px;color:var(--dsw-alias-label-on-color);font:700 10.5px/1 var(--ds-font-family-code,ui-monospace,monospace);box-shadow:0 2px 6px color-mix(in srgb,var(--dsw-alias-bg-mask-1) 75%,transparent)}

.mmb-text{padding:4px 6px;border-radius:var(--dsw-radius-sm);cursor:grab;font-weight:600;line-height:1.35}
.mmb-text.is-sel{outline:1.5px solid var(--dsw-alias-state-business-primary)}
.mmb-text-body{white-space:pre-wrap;word-break:break-word}
.mmb-text-ta{display:block;box-sizing:border-box;width:100%;min-height:1.35em;padding:0;overflow:hidden;line-height:inherit;border:0;outline:0;resize:none;background:transparent;color:inherit;font:inherit;user-select:text;-webkit-user-select:text}
.mmb-ph{opacity:.45;font-weight:400}

.mmb-md,.mmb-canvas{display:flex;flex-direction:column;border:0;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-panel);overflow:hidden;cursor:grab}
.mmb-md.is-sel,.mmb-canvas.is-sel{box-shadow:0 0 0 2px var(--dsw-alias-state-business-primary),0 10px 26px color-mix(in srgb,var(--dsw-alias-bg-mask-1) 50%,transparent)}
.mmb-md-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);flex:none}
.mmb-md-title{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;min-width:0}
.mmb-md-body{flex:1 1 auto;padding:10px 14px;overflow:auto;font-size:13.5px;line-height:1.6;user-select:text;-webkit-user-select:text}
.mmb-md-ta{flex:1 1 auto;width:100%;padding:10px 14px;border:0;outline:0;resize:none;background:transparent;color:var(--dsw-alias-label-primary);font:12.5px/1.55 var(--ds-font-family-code,ui-monospace,monospace);user-select:text;-webkit-user-select:text}
.mmb-md-pre{margin:0;white-space:pre-wrap;font:inherit}
.mmb-canvas-body{flex:1 1 auto;display:flex;align-items:center;justify-content:center;padding:16px;text-align:center}
.mmb-canvas-path{font:12px/1.5 var(--ds-font-family-code,ui-monospace,monospace);color:var(--dsw-alias-label-secondary);word-break:break-all}

.mmb-sel-box{position:absolute;border:1.5px solid var(--dsw-alias-state-business-primary);border-radius:var(--dsw-radius-xs);pointer-events:none;z-index:40}
.mmb-handle{position:absolute;width:9px;height:9px;border:1.5px solid var(--dsw-alias-state-business-primary);border-radius:var(--dsw-radius-xs);background:var(--dsw-alias-bg-base);pointer-events:auto;box-sizing:border-box}
.mmb-handle.is-nw{top:-5px;left:-5px;cursor:nwse-resize}
.mmb-handle.is-n{top:-5px;left:calc(50% - 4.5px);cursor:ns-resize}
.mmb-handle.is-ne{top:-5px;right:-5px;cursor:nesw-resize}
.mmb-handle.is-e{top:calc(50% - 4.5px);right:-5px;cursor:ew-resize}
.mmb-handle.is-se{bottom:-5px;right:-5px;cursor:nwse-resize}
.mmb-handle.is-s{bottom:-5px;left:calc(50% - 4.5px);cursor:ns-resize}
.mmb-handle.is-sw{bottom:-5px;left:-5px;cursor:nesw-resize}
.mmb-handle.is-w{top:calc(50% - 4.5px);left:-5px;cursor:ew-resize}

.mmb-conn-label-edit{position:absolute;transform:translate(-50%,-50%);z-index:50;width:168px}

.mmb-status-pill{position:absolute;top:12px;left:14px;z-index:45;display:inline-flex;align-items:center;gap:8px;max-width:46%;pointer-events:none}
.mmb-path-chip{padding:3px 9px;border:.5px solid var(--dsw-alias-border-l1);border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 88%,transparent);font:11px/1.3 var(--ds-font-family-code,ui-monospace,monospace);color:var(--dsw-alias-label-tertiary);min-width:0}
.mmb-sync-tag{padding:2px 8px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);font-size:11px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.mmb-sync-tag.is-ok{color:var(--dsw-alias-state-success-primary)}

.mmb-inspector{position:absolute;top:12px;left:50%;transform:translateX(-50%);z-index:50;display:inline-flex;align-items:center;gap:6px;padding:4px 8px;border:0;border-radius:999px;background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);backdrop-filter:var(--dsw-menu-backdrop-filter);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);max-width:calc(100% - 24px);overflow-x:auto}
.mmb-insp-group{display:inline-flex;align-items:center;gap:3px;padding-right:6px;border-right:.5px solid var(--dsw-alias-border-l1)}
.mmb-insp-group:last-child{padding-right:0;border-right:0}
.mmb-swatch{width:16px;height:16px;padding:0;border:2px solid transparent;border-radius:999px;background:var(--sw);cursor:pointer}
.mmb-swatch.is-on{box-shadow:0 0 0 2px var(--dsw-alias-bg-base),0 0 0 3.5px var(--sw)}

.mmb-dock{position:absolute;left:50%;bottom:calc(16px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:50;display:inline-flex;align-items:center;gap:2px;padding:5px 7px;border:0;border-radius:var(--dsw-radius-lg);background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);backdrop-filter:var(--dsw-menu-backdrop-filter);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);max-width:calc(100% - 24px);overflow-x:auto}
.mmb-sep{width:1px;height:18px;margin:0 4px;background:var(--dsw-alias-border-l2);flex:none}

.mmb-workspace{display:flex;flex-direction:column;min-width:0;min-height:0}
.mmb-viewbar,.mmb-scale{display:flex;align-items:center;gap:2px}
.mmb-viewbar{flex:none;flex-wrap:wrap;gap:4px;padding:4px 8px;border-bottom:1px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1)}
.mmb-guide-trigger{margin-inline-start:auto}
.mmb-guide h3{margin:12px 0 4px;font-size:14px;color:var(--dsw-alias-label-primary)}
.mmb-guide-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:5px 16px;margin:0;padding:0;list-style:none;font-size:13px;color:var(--dsw-alias-label-secondary)}

.mmb-ai-bar{position:absolute;right:14px;top:12px;z-index:48;display:inline-flex;align-items:center;gap:6px;padding:5px 8px;border:0;border-radius:var(--dsw-radius-md);background:var(--dsw-specific-menu,var(--dsw-alias-bg-layer-2));-webkit-backdrop-filter:var(--dsw-menu-backdrop-filter);backdrop-filter:var(--dsw-menu-backdrop-filter);--dsw-elevation-stroke-color:var(--dsw-alias-border-l1);box-shadow:var(--dsw-elevation-prominent);max-width:min(460px,calc(100% - 28px))}
.mmb-ai-scope{min-width:0;max-width:18em;flex:0 1 auto;font-size:11.5px;font-weight:600;color:var(--dsw-alias-label-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mmb-ai-input{flex:1 1 150px;min-width:110px}
.mmb-ai-input>*{width:100%;min-width:0}

.mmb-empty{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);z-index:35;display:flex;flex-direction:column;align-items:center;gap:10px;width:min(440px,calc(100% - 24px));max-width:440px;box-sizing:border-box;padding:22px 26px;border:0;border-radius:var(--dsw-radius-lg);background:var(--dsw-alias-bg-layer-1);text-align:center;--dsw-elevation-stroke-color:var(--dsw-alias-border-l2);box-shadow:var(--dsw-elevation-panel)}
.mmb-empty-title{font-size:15.5px;font-weight:650;color:var(--dsw-alias-label-primary)}
.mmb-empty-desc{font-size:13px;line-height:1.55;color:var(--dsw-alias-label-secondary)}
.mmb-empty-acts{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:4px}

.mmb-drop-banner{position:absolute;inset:16px;z-index:60;display:flex;align-items:center;justify-content:center;border:2px dashed var(--dsw-alias-state-business-primary);border-radius:var(--dsw-radius-lg);background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 86%,transparent);color:var(--dsw-alias-state-business-primary);font-size:15px;font-weight:600;pointer-events:none}

.mmb-lb{position:fixed;inset:0;z-index:68;overscroll-behavior:contain;display:flex;align-items:center;justify-content:center;background:var(--dsw-alias-bg-mask-1);padding:24px 24px max(24px,env(safe-area-inset-bottom))}
.mmb-lb-close{position:absolute;top:16px;right:16px;width:34px;height:34px;border:0;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 85%,transparent);color:var(--dsw-alias-label-primary);display:inline-flex;align-items:center;justify-content:center;cursor:pointer}
.mmb-lb-img{max-width:92vw;max-height:88dvh;border-radius:var(--dsw-radius-sm);object-fit:contain}

@media (prefers-reduced-motion:reduce){
  .mmb-stage *,.mmb-viewbar *,.mmb-lb *{transition:none;animation:none}
}
@media (pointer:coarse){
  .mmb-dock button,.mmb-inspector button,.mmb-ai-bar button,.mmb-lb-close{min-width:36px;min-height:36px}
  .mmb-frame-input{font-size:16px;height:auto;min-height:32px}
}
@media (hover:hover){
  .mmb-frame-send:hover{background:var(--dsw-alias-interactive-bg-hover)}
}
@media (pointer:coarse),(max-width:600px){
  .mmb-inspector,.mmb-dock,.mmb-ai-bar{-webkit-backdrop-filter:none;backdrop-filter:none;background:var(--dsw-alias-bg-layer-2)}
  .mmb-ai-bar{top:auto;bottom:calc(68px + env(safe-area-inset-bottom));left:12px;right:12px;max-width:none}
  .mmb-viewbar button{min-height:36px}
  .mmb-status-pill{top:8px;left:8px;max-width:calc(100% - 16px);min-height:32px;gap:4px;flex-wrap:wrap}
  .mmb-status-pill .mmb-path-chip{display:none}
  .mmb-inspector{top:52px}
  .mmb-ai-input{min-width:0}
  .mmb-send-label{display:none}
  .mmb-ai-scope{max-width:7em;overflow:hidden;text-overflow:ellipsis}
  .mmb-dock,.mmb-inspector{touch-action:pan-x;overscroll-behavior:contain}
  .mmb-dock>*,.mmb-insp-group{flex:none}
  .mmb-sticky-ta,.mmb-md-ta,.mmb-md-head input,.mmb-frame-input,.mmb-ai-input input,.mmb-conn-label-edit input{font-size:16px}
  .mmb-frame-input{height:auto;min-height:32px}
  .mmb-text-ta{font-size:max(16px,1em)}
}
`,
      },
    },
  }),
})
