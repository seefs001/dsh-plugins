window.__ModuleLoader__.load({
  id: 'dsh-canvas',
  chunk: 'client.diff.js',
  factory(require) {
    const React = require('react')
    let primitives = null
    try { primitives = require('@deepseek-ai/dsh-client-ui-primitives') } catch {}
    let virtualMod = null
    try { virtualMod = require('@tanstack/react-virtual') } catch {}
    const useVirtualizer = typeof virtualMod?.useVirtualizer === 'function' ? virtualMod.useVirtualizer : null
    const h = React.createElement

    const MAX_DIFF_CELLS = 250000
    const MAX_INLINE_CELLS = 40000
    const MAX_INLINE_LEN = 500
    const MAX_RENDERED_LINES = 20000
    const VIRTUAL_THRESHOLD = 120
    const MAX_COMPARE_CACHE = 16
    const CONTEXT_LINES = 3
    const TOKEN_RE = /[A-Za-z0-9_$]+|\s+|[^\sA-Za-z0-9_$]/g

    const DIFF_DICTS = {
      en: {
        emptyBaseline: 'Empty baseline',
        emptyShort: 'Empty',
        unsavedDraft: 'Unsaved draft',
        latestTag: 'Latest',
        draftTag: 'Draft',
        baseLabel: 'Base version',
        targetLabel: 'Compare version',
        baseBadge: 'Base',
        targetBadge: 'Target',
        swap: 'Swap versions',
        unified: 'Unified',
        split: 'Split',
        changesOnly: 'Changes',
        fullFile: 'Full',
        wrapLines: 'Wrap lines',
        copyDiff: 'Copy diff',
        copied: 'Copied',
        expandDiff: 'Expand diff',
        close: 'Close',
        prevChange: 'Previous change',
        nextChange: 'Next change',
        viewMode: 'Diff layout',
        contextMode: 'Code scope',
        revisionsToggle: 'Versions ({n})',
        comparePrev: 'Compare previous',
        setAsBase: 'Set as base',
        restoreRev: 'Restore v{n}',
        restoreAction: 'Restore',
        revShort: 'v{n}',
        revItem: 'Rev {n}',
        expandLines: 'Show {n} unchanged lines',
        sameVersionTitle: 'Comparing the same version',
        sameVersionBody: 'Choose two different versions to inspect changes.',
        compareLatest: 'Compare latest changes',
        noChangesTitle: 'No differences',
        noChangesBody: 'These two versions have identical code.',
        loadingDiff: 'Comparing versions…',
        loadError: 'Could not load comparison',
        retry: 'Retry',
        useDisk: 'Keep draft; allow saving over this version',
        reason_disk: 'Synced from disk',
        reason_file: 'File edit',
        reason_agent: 'Agent update',
        reason_created: 'Created',
        reason_edited: 'Edited in Canvas',
        reason_restored: 'Restored revision {value}',
        reason_undeleted: 'Restored after deletion',
        reason_renamed: 'Renamed',
        reason_duplicated: 'Duplicated from {value}',
        reason_current: 'Current file',
        reason_draft: 'Unsaved draft',
        truncatedNote: 'Showing the first {n} lines.',
        coarseNote: 'Large change simplified for display.',
        errorsBadge: '{n} errors',
        draftReason: 'Local unsaved edits',
        initialCreated: 'Initial version',
        noHistoryTitle: 'No version history yet',
        noHistoryBody: 'Saved edits appear here so you can compare and restore anytime.',
      },
      zh: {
        emptyBaseline: '空白基线',
        emptyShort: '空白',
        unsavedDraft: '未保存草稿',
        latestTag: '最新',
        draftTag: '草稿',
        baseLabel: '基准版本',
        targetLabel: '目标版本',
        baseBadge: '基准',
        targetBadge: '目标',
        swap: '交换对比方向',
        unified: '行级',
        split: '分栏',
        changesOnly: '仅看改动',
        fullFile: '完整',
        wrapLines: '自动换行',
        copyDiff: '复制差异',
        copied: '已复制',
        expandDiff: '全屏对比',
        close: '关闭',
        prevChange: '上一处改动',
        nextChange: '下一处改动',
        viewMode: '对比视图',
        contextMode: '显示范围',
        revisionsToggle: '版本记录 ({n})',
        comparePrev: '对比上一版',
        setAsBase: '设为基准',
        restoreRev: '恢复 v{n}',
        restoreAction: '恢复',
        revShort: 'v{n}',
        revItem: '版本 {n}',
        expandLines: '展开 {n} 行未修改代码',
        sameVersionTitle: '当前选择的是同一版本',
        sameVersionBody: '请选择两个不同的版本查看改动。',
        compareLatest: '对比最新改动',
        noChangesTitle: '内容完全一致',
        noChangesBody: '所选两个版本的代码完全相同。',
        loadingDiff: '正在加载差异…',
        loadError: '无法加载版本对比',
        retry: '重试',
        useDisk: '保留草稿，允许保存时覆盖此版本',
        reason_disk: '从磁盘同步',
        reason_file: '文件编辑',
        reason_agent: '智能体更新',
        reason_created: '新建画布',
        reason_edited: '在画布中编辑',
        reason_restored: '恢复版本 {value}',
        reason_undeleted: '撤销删除',
        reason_renamed: '重命名',
        reason_duplicated: '复制自 {value}',
        reason_current: '当前文件',
        reason_draft: '未保存的草稿',
        truncatedNote: '仅展示前 {n} 行差异。',
        coarseNote: '改动较大，已简化展示。',
        errorsBadge: '{n} 处错误',
        draftReason: '本地未保存编辑',
        initialCreated: '初始创建',
        noHistoryTitle: '暂无版本记录',
        noHistoryBody: '保存改动后会记录历史版本，可随时对比或恢复。',
      },
    }

    const useHighlighter = typeof primitives?.useCodeHighlighter === 'function'
      ? primitives.useCodeHighlighter
      : () => null
    const resolveLanguage = typeof primitives?.languageForPath === 'function'
      ? primitives.languageForPath
      : () => undefined
    const writeClipboard = text => (typeof primitives?.writeClipboard === 'function'
      ? primitives.writeClipboard(text)
      : Promise.resolve(false))

    const compareCache = new Map()

    function hashString(str) {
      let hash = 2166136261
      for (let i = 0; i < str.length; i++) {
        hash ^= str.charCodeAt(i)
        hash = Math.imul(hash, 16777619)
      }
      return `${str.length}:${(hash >>> 0).toString(36)}`
    }

    function readCompareCache(key) {
      const hit = compareCache.get(key)
      if (!hit) return null
      compareCache.delete(key)
      compareCache.set(key, hit)
      return hit
    }

    function writeCompareCache(key, value) {
      compareCache.delete(key)
      compareCache.set(key, value)
      if (compareCache.size > MAX_COMPARE_CACHE) {
        const oldest = compareCache.keys().next().value
        if (oldest !== undefined) compareCache.delete(oldest)
      }
    }

    const ic = (name, fallback, size = 14) => {
      const C = primitives?.[`Icon${name}OutlineRegular`]
      return C ? h(C, { size, 'aria-hidden': 'true' }) : h('span', { 'aria-hidden': 'true' }, fallback)
    }

    function SwapIcon({ size = 14 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.25,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': 'true',
      },
      h('path', { d: 'M3 5.5h10M10.5 3 13 5.5 10.5 8' }),
      h('path', { d: 'M13 10.5H3M5.5 8 3 10.5 5.5 13' }))
    }

    const withTip = (label, el, opts) => {
      const TooltipComp = primitives?.Tooltip
      if (TooltipComp && label && React.isValidElement(el)) {
        return h(TooltipComp, { label, side: opts?.side ?? 'bottom', disabled: Boolean(opts?.disabled), portal: true }, el)
      }
      return el
    }

    function splitSourceLines(source) {
      if (!source) return []
      return String(source).replace(/\r\n?/g, '\n').split('\n')
    }

    function pushRange(ranges, start, end) {
      if (end <= start) return
      const prev = ranges[ranges.length - 1]
      if (prev && prev.end === start) prev.end = end
      else ranges.push({ start, end })
    }

    function computeInlineDiff(oldText, newText) {
      if (!oldText || !newText || oldText === newText) return null
      if (oldText.length > MAX_INLINE_LEN || newText.length > MAX_INLINE_LEN) return null
      const ta = oldText.match(TOKEN_RE) ?? []
      const tb = newText.match(TOKEN_RE) ?? []
      if (ta.length === 0 || tb.length === 0) return null

      let start = 0
      const minLen = Math.min(ta.length, tb.length)
      while (start < minLen && ta[start] === tb[start]) start++
      let endA = ta.length
      let endB = tb.length
      while (endA > start && endB > start && ta[endA - 1] === tb[endB - 1]) {
        endA--
        endB--
      }

      const m = endA - start
      const n = endB - start
      if (m === 0 && n === 0) return null

      const offA = new Uint32Array(ta.length + 1)
      offA[0] = 0
      for (let i = 0; i < ta.length; i++) offA[i + 1] = offA[i] + ta[i].length
      const offB = new Uint32Array(tb.length + 1)
      offB[0] = 0
      for (let i = 0; i < tb.length; i++) offB[i + 1] = offB[i] + tb[i].length

      const oldRanges = []
      const newRanges = []
      let sameNonWs = 0
      let totalNonWs = 0
      const countNonWs = s => {
        let c = 0
        for (let i = 0; i < s.length; i++) {
          const ch = s.charCodeAt(i)
          if (ch !== 32 && ch !== 9) c++
        }
        return c
      }
      for (let i = 0; i < ta.length; i++) totalNonWs += countNonWs(ta[i])
      for (let i = 0; i < tb.length; i++) totalNonWs += countNonWs(tb[i])
      for (let i = 0; i < start; i++) sameNonWs += countNonWs(ta[i]) * 2
      for (let i = endA; i < ta.length; i++) sameNonWs += countNonWs(ta[i]) * 2

      if (m * n > MAX_INLINE_CELLS) {
        if (sameNonWs * 4 < totalNonWs) return null
        if (m > 0) pushRange(oldRanges, offA[start], offA[endA])
        if (n > 0) pushRange(newRanges, offB[start], offB[endB])
        return { oldRanges, newRanges }
      }

      const stride = n + 1
      const dp = new Uint16Array((m + 1) * stride)
      for (let i = m - 1; i >= 0; i--) {
        const aTok = ta[start + i]
        const rowOff = i * stride
        const nextRow = (i + 1) * stride
        for (let j = n - 1; j >= 0; j--) {
          dp[rowOff + j] = aTok === tb[start + j]
            ? dp[nextRow + j + 1] + 1
            : Math.max(dp[nextRow + j], dp[rowOff + j + 1])
        }
      }

      let i = 0
      let j = 0
      while (i < m && j < n) {
        if (ta[start + i] === tb[start + j]) {
          sameNonWs += countNonWs(ta[start + i]) * 2
          i++
          j++
        } else if (dp[(i + 1) * stride + j] >= dp[i * stride + j + 1]) {
          pushRange(oldRanges, offA[start + i], offA[start + i + 1])
          i++
        } else {
          pushRange(newRanges, offB[start + j], offB[start + j + 1])
          j++
        }
      }
      while (i < m) {
        pushRange(oldRanges, offA[start + i], offA[start + i + 1])
        i++
      }
      while (j < n) {
        pushRange(newRanges, offB[start + j], offB[start + j + 1])
        j++
      }

      if (totalNonWs > 0 && sameNonWs * 4 < totalNonWs) return null
      if (oldRanges.length === 0 && newRanges.length === 0) return null
      return { oldRanges, newRanges }
    }

    function computeFullLineDiff(fromSource, toSource) {
      const a = splitSourceLines(fromSource)
      const b = splitSourceLines(toSource)
      let start = 0
      const prefixLimit = Math.min(a.length, b.length)
      while (start < prefixLimit && a[start] === b[start]) start++
      let hiA = a.length
      let hiB = b.length
      while (hiA > start && hiB > start && a[hiA - 1] === b[hiB - 1]) {
        hiA--
        hiB--
      }

      const rows = []
      for (let i = 0; i < start; i++) {
        rows.push({ kind: 'context', old: i + 1, new: i + 1, text: a[i] })
      }

      const m = hiA - start
      const n = hiB - start
      let added = 0
      let removed = 0
      let coarse = false

      if (m === 0 && n > 0) {
        for (let j = 0; j < n; j++) {
          rows.push({ kind: 'add', old: undefined, new: start + j + 1, text: b[start + j] })
          added++
        }
      } else if (n === 0 && m > 0) {
        for (let i = 0; i < m; i++) {
          rows.push({ kind: 'del', old: start + i + 1, new: undefined, text: a[start + i] })
          removed++
        }
      } else if (m > 0 && n > 0) {
        if (m * n <= MAX_DIFF_CELLS) {
          const stride = n + 1
          const dp = new Uint32Array((m + 1) * stride)
          for (let i = m - 1; i >= 0; i--) {
            const lineA = a[start + i]
            const rowOff = i * stride
            const nextRow = (i + 1) * stride
            for (let j = n - 1; j >= 0; j--) {
              dp[rowOff + j] = lineA === b[start + j]
                ? dp[nextRow + j + 1] + 1
                : Math.max(dp[nextRow + j], dp[rowOff + j + 1])
            }
          }
          let i = 0
          let j = 0
          while (i < m && j < n) {
            if (a[start + i] === b[start + j]) {
              rows.push({ kind: 'context', old: start + i + 1, new: start + j + 1, text: a[start + i] })
              i++
              j++
            } else if (dp[(i + 1) * stride + j] >= dp[i * stride + j + 1]) {
              rows.push({ kind: 'del', old: start + i + 1, new: undefined, text: a[start + i] })
              removed++
              i++
            } else {
              rows.push({ kind: 'add', old: undefined, new: start + j + 1, text: b[start + j] })
              added++
              j++
            }
          }
          while (i < m) {
            rows.push({ kind: 'del', old: start + i + 1, new: undefined, text: a[start + i] })
            removed++
            i++
          }
          while (j < n) {
            rows.push({ kind: 'add', old: undefined, new: start + j + 1, text: b[start + j] })
            added++
            j++
          }
        } else {
          coarse = true
          for (let i = 0; i < m; i++) {
            rows.push({ kind: 'del', old: start + i + 1, new: undefined, text: a[start + i] })
            removed++
          }
          for (let j = 0; j < n; j++) {
            rows.push({ kind: 'add', old: undefined, new: start + j + 1, text: b[start + j] })
            added++
          }
        }
      }

      for (let i = hiA; i < a.length; i++) {
        rows.push({ kind: 'context', old: i + 1, new: hiB + (i - hiA) + 1, text: a[i] })
      }

      let idx = 0
      while (idx < rows.length) {
        if (rows[idx].kind !== 'del') {
          idx++
          continue
        }
        const delStart = idx
        while (idx < rows.length && rows[idx].kind === 'del') idx++
        const delEnd = idx
        const addStart = idx
        while (idx < rows.length && rows[idx].kind === 'add') idx++
        const addEnd = idx
        const pairs = Math.min(delEnd - delStart, addEnd - addStart)
        for (let k = 0; k < pairs; k++) {
          const res = computeInlineDiff(rows[delStart + k].text, rows[addStart + k].text)
          if (res) {
            rows[delStart + k].inline = res.oldRanges
            rows[addStart + k].inline = res.newRanges
          }
        }
      }

      return { rows, added, removed, coarse }
    }

    function buildDisplayBlocks(rows, fullFile, expandedGaps) {
      const truncated = rows.length > MAX_RENDERED_LINES
      const list = truncated ? rows.slice(0, MAX_RENDERED_LINES) : rows
      const clusters = []
      const annotated = list.map(r => ({ ...r, changeIndex: undefined }))

      let i = 0
      while (i < annotated.length) {
        if (annotated[i].kind === 'context') {
          i++
          continue
        }
        const start = i
        while (i < annotated.length && annotated[i].kind !== 'context') i++
        const changeIndex = clusters.length
        annotated[start].changeIndex = changeIndex
        clusters.push({ start, end: i, changeIndex })
      }

      if (fullFile || clusters.length === 0) {
        return {
          blocks: annotated.length > 0 ? [{ type: 'section', id: 'full', rows: annotated }] : [],
          changeCount: clusters.length,
          truncated,
        }
      }

      const windows = []
      for (const c of clusters) {
        const winStart = Math.max(0, c.start - CONTEXT_LINES)
        const winEnd = Math.min(annotated.length, c.end + CONTEXT_LINES)
        const prev = windows[windows.length - 1]
        if (prev && winStart <= prev.end) prev.end = Math.max(prev.end, winEnd)
        else windows.push({ start: winStart, end: winEnd })
      }

      const rawBlocks = []
      let cursor = 0
      const pushGapOrSlice = (gStart, gEnd) => {
        if (gEnd <= gStart) return
        const id = `${gStart}:${gEnd}`
        if (expandedGaps.has(id)) {
          rawBlocks.push({ type: 'section', id: `exp:${id}`, rows: annotated.slice(gStart, gEnd) })
        } else {
          rawBlocks.push({ type: 'gap', id, start: gStart, end: gEnd, count: gEnd - gStart })
        }
      }

      for (const win of windows) {
        pushGapOrSlice(cursor, win.start)
        rawBlocks.push({ type: 'section', id: `sec:${win.start}:${win.end}`, rows: annotated.slice(win.start, win.end) })
        cursor = win.end
      }
      pushGapOrSlice(cursor, annotated.length)

      const blocks = []
      for (const blk of rawBlocks) {
        const prev = blocks[blocks.length - 1]
        if (blk.type === 'section' && prev?.type === 'section') {
          prev.rows = prev.rows.concat(blk.rows)
        } else {
          blocks.push(blk)
        }
      }

      return { blocks, changeCount: clusters.length, truncated }
    }

    function splitSectionRows(rows) {
      const out = []
      let dels = []
      let adds = []
      const flush = () => {
        const count = Math.max(dels.length, adds.length)
        for (let k = 0; k < count; k++) {
          const left = dels[k]
          const right = adds[k]
          const changeIndex = left?.changeIndex ?? right?.changeIndex
          out.push({ left, right, changeIndex })
        }
        dels = []
        adds = []
      }
      for (const row of rows) {
        if (row.kind === 'del') {
          dels.push({ no: row.old, text: row.text, kind: 'del', inline: row.inline, changeIndex: row.changeIndex })
        } else if (row.kind === 'add') {
          adds.push({ no: row.new, text: row.text, kind: 'add', inline: row.inline, changeIndex: row.changeIndex })
        } else {
          flush()
          out.push({
            left: { no: row.old, text: row.text, kind: 'context' },
            right: { no: row.new, text: row.text, kind: 'context' },
            changeIndex: undefined,
          })
        }
      }
      flush()
      return out
    }

    function formatUnifiedDiff(path, fromTag, toTag, rows) {
      const clusters = []
      let i = 0
      while (i < rows.length) {
        if (rows[i].kind === 'context') {
          i++
          continue
        }
        const start = i
        while (i < rows.length && rows[i].kind !== 'context') i++
        clusters.push({ start, end: i })
      }
      if (clusters.length === 0) return ''

      const windows = []
      for (const c of clusters) {
        const s = Math.max(0, c.start - CONTEXT_LINES)
        const e = Math.min(rows.length, c.end + CONTEXT_LINES)
        const prev = windows[windows.length - 1]
        if (prev && s <= prev.end) prev.end = Math.max(prev.end, e)
        else windows.push({ start: s, end: e })
      }

      const out = [`--- ${path} (${fromTag})`, `+++ ${path} (${toTag})`]
      for (const win of windows) {
        const slice = rows.slice(win.start, win.end)
        let oldStart = 0
        let oldCount = 0
        let newStart = 0
        let newCount = 0
        for (const r of slice) {
          if (r.kind !== 'add') {
            if (!oldStart) oldStart = r.old ?? 1
            oldCount++
          }
          if (r.kind !== 'del') {
            if (!newStart) newStart = r.new ?? 1
            newCount++
          }
        }
        out.push(`@@ -${oldStart},${oldCount} +${newStart},${newCount} @@`)
        for (const r of slice) {
          const prefix = r.kind === 'add' ? '+' : r.kind === 'del' ? '-' : ' '
          out.push(`${prefix}${r.text}`)
        }
      }
      return out.join('\n')
    }

    function renderCodeLine(text, syntaxSpans, inlineRanges) {
      const hasInline = Array.isArray(inlineRanges) && inlineRanges.length > 0
      const hasSyntax = Array.isArray(syntaxSpans) && syntaxSpans.length > 0
      if (!hasInline) {
        if (!hasSyntax) return text
        return syntaxSpans.map((span, idx) => h('span', { key: idx, style: span.style }, span.text))
      }

      const base = hasSyntax ? syntaxSpans : [{ text, style: undefined }]
      const parts = []
      let pos = 0
      let rIdx = 0
      let key = 0

      for (const span of base) {
        const spanText = span.text
        const spanStart = pos
        const spanEnd = pos + spanText.length
        let cur = spanStart

        while (rIdx < inlineRanges.length && inlineRanges[rIdx].end <= spanStart) rIdx++
        let scan = rIdx
        while (scan < inlineRanges.length && inlineRanges[scan].start < spanEnd) {
          const r = inlineRanges[scan]
          const hitStart = Math.max(cur, r.start)
          const hitEnd = Math.min(spanEnd, r.end)
          if (hitStart > cur) {
            parts.push(h('span', { key: key++, style: span.style }, spanText.slice(cur - spanStart, hitStart - spanStart)))
          }
          if (hitEnd > hitStart) {
            parts.push(h('span', { key: key++, style: span.style, className: 'cvd-mark' }, spanText.slice(hitStart - spanStart, hitEnd - spanStart)))
          }
          cur = hitEnd
          if (r.end <= spanEnd) scan++
          else break
        }
        if (cur < spanEnd) {
          parts.push(h('span', { key: key++, style: span.style }, spanText.slice(cur - spanStart)))
        }
        pos = spanEnd
      }
      return parts
    }

    function defaultPairFor(active, initialCompare, dirty) {
      if (!active) return null
      const revs = active.revisions ?? []
      if (initialCompare && (!initialCompare.path || initialCompare.path === active.path)) {
        const validFrom = initialCompare.fromRev === 0 || revs.some(r => r.revision === initialCompare.fromRev)
        const validTo = (initialCompare.toRev === 'draft' && dirty) || revs.some(r => r.revision === initialCompare.toRev)
        if (validFrom && validTo) {
          return { path: active.path, fromRev: initialCompare.fromRev, toRev: initialCompare.toRev }
        }
      }
      if (revs.length >= 2) {
        return { path: active.path, fromRev: revs[revs.length - 2].revision, toRev: revs[revs.length - 1].revision }
      }
      if (revs.length === 1) {
        return { path: active.path, fromRev: 0, toRev: revs[0].revision }
      }
      return null
    }

    function prevRevisionOf(revs, revNum) {
      const idx = revs.findIndex(r => r.revision === revNum)
      return idx > 0 ? revs[idx - 1].revision : 0
    }

    function flattenDiffItems(blocks, split) {
      const items = []
      const changeIndexMap = new Map()
      let maxUnifiedCols = 0
      let maxLeftCols = 0
      let maxRightCols = 0
      for (const blk of blocks) {
        if (blk.type === 'gap') {
          items.push({ type: 'gap', id: blk.id, count: blk.count })
          continue
        }
        const rows = split ? splitSectionRows(blk.rows) : blk.rows
        for (let idx = 0; idx < rows.length; idx++) {
          const row = rows[idx]
          if (row.changeIndex !== undefined && !changeIndexMap.has(row.changeIndex)) {
            changeIndexMap.set(row.changeIndex, items.length)
          }
          if (split) {
            if (row.left?.text) maxLeftCols = Math.max(maxLeftCols, row.left.text.length)
            if (row.right?.text) maxRightCols = Math.max(maxRightCols, row.right.text.length)
          } else if (row.text) {
            maxUnifiedCols = Math.max(maxUnifiedCols, row.text.length)
          }
          items.push({ type: 'row', id: `${blk.id}:${idx}`, row })
        }
      }
      return { items, changeIndexMap, maxUnifiedCols, maxLeftCols, maxRightCols }
    }

    function useCoarsePointer() {
      const [coarse, setCoarse] = React.useState(() => (
        typeof window !== 'undefined' && typeof window.matchMedia === 'function'
          ? window.matchMedia('(pointer: coarse)').matches
          : false
      ))
      React.useEffect(() => {
        if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
        const mq = window.matchMedia('(pointer: coarse)')
        const sync = () => setCoarse(mq.matches)
        sync()
        mq.addEventListener?.('change', sync)
        return () => mq.removeEventListener?.('change', sync)
      }, [])
      return coarse
    }

    function SplitColumnsVirtualView({ items, changeIndexMap, maxLeftCols, maxRightCols, oldHighlights, newHighlights, activeChangeIdx, onExpandGap, scrollToChangeRef, td }) {
      const columnsRef = React.useRef({ left: null, right: null })
      const offsetsRef = React.useRef({ left: { scrollLeft: 0, scrollTop: 0 }, right: { scrollLeft: 0, scrollTop: 0 } })
      const coarse = useCoarsePointer()
      const gapHeight = coarse ? 36 : 28
      const virtualizer = useVirtualizer({
        count: items.length,
        getScrollElement: () => columnsRef.current.left,
        getItemKey: index => items[index]?.id ?? index,
        estimateSize: index => (items[index]?.type === 'gap' ? gapHeight : 22),
        paddingStart: 4,
        paddingEnd: 16,
        overscan: 20,
      })

      React.useLayoutEffect(() => {
        virtualizer.measure()
      }, [items, gapHeight, virtualizer])

      React.useEffect(() => {
        if (!scrollToChangeRef) return undefined
        scrollToChangeRef.current = changeIdx => {
          const flatIdx = changeIndexMap.get(changeIdx)
          if (flatIdx !== undefined) virtualizer.scrollToIndex(flatIdx, { align: 'center' })
        }
        return () => { scrollToChangeRef.current = null }
      }, [scrollToChangeRef, changeIndexMap, virtualizer])

      const follow = side => event => {
        const peer = side === 'left' ? 'right' : 'left'
        const other = columnsRef.current[peer]
        if (!other) return
        for (const axis of ['scrollLeft', 'scrollTop']) {
          const val = event.currentTarget[axis]
          if (offsetsRef.current[side][axis] === val) continue
          offsetsRef.current[side][axis] = val
          other[axis] = val
          offsetsRef.current[peer][axis] = other[axis]
        }
      }

      const vItems = virtualizer.getVirtualItems()
      const totalSize = virtualizer.getTotalSize()

      return h('div', { className: 'cvd-columns' },
        ['left', 'right'].map(side => {
          const cols = side === 'left' ? maxLeftCols : maxRightCols
          const stageStyle = {
            height: totalSize,
            minWidth: cols > 0 ? `max(100%, calc(${cols}ch + 6em))` : '100%',
          }
          return h('div', {
            key: side,
            className: 'cvd-col cvd-col-virtual',
            'data-diff-side': side,
            ref: el => { columnsRef.current[side] = el },
            onScroll: follow(side),
          },
          h('div', { className: 'cvd-vstage', style: stageStyle },
            vItems.map(vRow => {
              const item = items[vRow.index]
              const rowStyle = { transform: `translateY(${vRow.start}px)` }
              if (item.type === 'gap') {
                const gapRefProps = side === 'left' ? { ref: virtualizer.measureElement, 'data-index': vRow.index } : {}
                return h('div', { key: vRow.key, className: 'cvd-vrow', style: rowStyle, ...gapRefProps },
                  h('button', {
                    type: 'button',
                    className: side === 'left' ? 'cvd-gap-btn' : 'cvd-gap-btn cvd-gap-mirror',
                    onClick: () => onExpandGap(item.id),
                  },
                  side === 'left' ? ic('ChevronsUpDown', '↕', 13) : null,
                  h('span', null, side === 'left' ? td('expandLines', { n: item.count }) : '\u00a0')))
              }
              const row = item.row
              const cell = row[side]
              const spans = cell?.no ? (side === 'left' ? oldHighlights?.[cell.no - 1] : newHighlights?.[cell.no - 1]) : undefined
              const rowKind = cell ? (cell.kind === 'del' ? 'del' : cell.kind === 'add' ? 'add' : 'context') : 'empty'
              const isFocus = row.changeIndex !== undefined && row.changeIndex === activeChangeIdx
              return h('div', {
                key: vRow.key,
                className: `cvd-vrow cvd-side-line cvd-${rowKind}${isFocus ? ' is-focus' : ''}`,
                style: rowStyle,
                'data-hunk-anchor': side === 'left' && row.changeIndex !== undefined ? String(row.changeIndex) : undefined,
              },
              h('span', { className: 'cvd-num' }, cell?.no ?? ''),
              h('span', { className: 'cvd-text' }, cell ? renderCodeLine(cell.text, spans, cell.inline) : ''))
            })))
        }))
    }

    function VirtualDiffList({ items, changeIndexMap, maxUnifiedCols, split, wrap, oldHighlights, newHighlights, activeChangeIdx, onExpandGap, scrollToChangeRef, td }) {
      const parentRef = React.useRef(null)
      const coarse = useCoarsePointer()
      const gapHeight = coarse ? 36 : 28
      const virtualizer = useVirtualizer({
        count: items.length,
        getScrollElement: () => parentRef.current,
        getItemKey: index => items[index]?.id ?? index,
        estimateSize: index => (items[index]?.type === 'gap' ? gapHeight : 22),
        paddingStart: 4,
        paddingEnd: 16,
        overscan: 24,
      })

      React.useLayoutEffect(() => {
        virtualizer.measure()
      }, [items, split, wrap, gapHeight, virtualizer])

      React.useEffect(() => {
        if (!scrollToChangeRef) return undefined
        scrollToChangeRef.current = changeIdx => {
          const flatIdx = changeIndexMap.get(changeIdx)
          if (flatIdx !== undefined) virtualizer.scrollToIndex(flatIdx, { align: 'center' })
        }
        return () => { scrollToChangeRef.current = null }
      }, [scrollToChangeRef, changeIndexMap, virtualizer])

      const vItems = virtualizer.getVirtualItems()
      const totalSize = virtualizer.getTotalSize()
      const stageStyle = {
        height: totalSize,
        minWidth: !wrap && !split && maxUnifiedCols > 0 ? `max(100%, calc(${maxUnifiedCols}ch + 11em))` : '100%',
      }

      return h('div', {
        ref: parentRef,
        className: 'cvd-body cvd-body-virtual',
        'data-view': split ? 'split' : 'unified',
        'data-wrap': wrap ? 'true' : undefined,
      },
      h('div', { className: 'cvd-vstage', style: stageStyle },
        vItems.map(vRow => {
          const item = items[vRow.index]
          const rowStyle = { transform: `translateY(${vRow.start}px)` }
          const measureProps = (wrap || item.type === 'gap') ? { ref: virtualizer.measureElement, 'data-index': vRow.index } : {}
          if (item.type === 'gap') {
            return h('div', { key: vRow.key, className: 'cvd-vrow', style: rowStyle, ...measureProps },
              h('button', {
                type: 'button',
                className: 'cvd-gap-btn',
                onClick: () => onExpandGap(item.id),
              }, ic('ChevronsUpDown', '↕', 13), h('span', null, td('expandLines', { n: item.count }))))
          }
          const row = item.row
          const isFocus = row.changeIndex !== undefined && row.changeIndex === activeChangeIdx
          if (split) {
            const lKind = row.left ? row.left.kind : 'empty'
            const rKind = row.right ? row.right.kind : 'empty'
            const lSpans = row.left?.no ? oldHighlights?.[row.left.no - 1] : undefined
            const rSpans = row.right?.no ? newHighlights?.[row.right.no - 1] : undefined
            return h('div', {
              key: vRow.key,
              className: `cvd-vrow cvd-split-line${isFocus ? ' is-focus' : ''}`,
              style: rowStyle,
              'data-hunk-anchor': row.changeIndex !== undefined ? String(row.changeIndex) : undefined,
              ...measureProps,
            },
            h('span', { className: `cvd-cell cvd-${lKind}` },
              h('span', { className: 'cvd-num' }, row.left?.no ?? ''),
              h('span', { className: 'cvd-text' }, row.left ? renderCodeLine(row.left.text, lSpans, row.left.inline) : '')),
            h('span', { className: `cvd-cell cvd-${rKind}` },
              h('span', { className: 'cvd-num' }, row.right?.no ?? ''),
              h('span', { className: 'cvd-text' }, row.right ? renderCodeLine(row.right.text, rSpans, row.right.inline) : '')))
          }
          const spans = row.kind === 'add'
            ? (row.new ? newHighlights?.[row.new - 1] : undefined)
            : (row.old ? oldHighlights?.[row.old - 1] : undefined)
          return h('div', {
            key: vRow.key,
            className: `cvd-vrow cvd-line cvd-${row.kind}${isFocus ? ' is-focus' : ''}`,
            style: rowStyle,
            'data-hunk-anchor': row.changeIndex !== undefined ? String(row.changeIndex) : undefined,
            ...measureProps,
          },
          h('span', { className: 'cvd-num' }, row.old ?? ''),
          h('span', { className: 'cvd-num' }, row.new ?? ''),
          h('span', { className: 'cvd-sign' }, row.kind === 'add' ? '+' : row.kind === 'del' ? '−' : ' '),
          h('span', { className: 'cvd-text' }, renderCodeLine(row.text, spans, row.inline)))
        })))
    }

    function SplitColumnsView({ blocks, oldHighlights, newHighlights, activeChangeIdx, onExpandGap, td }) {
      const prepared = React.useMemo(() => blocks.map(blk => (
        blk.type === 'section'
          ? { type: 'section', id: blk.id, rows: splitSectionRows(blk.rows) }
          : blk
      )), [blocks])
      const columnsRef = React.useRef({ left: null, right: null })
      const offsetsRef = React.useRef({ left: { scrollLeft: 0, scrollTop: 0 }, right: { scrollLeft: 0, scrollTop: 0 } })

      const follow = side => event => {
        const peer = side === 'left' ? 'right' : 'left'
        const other = columnsRef.current[peer]
        if (!other) return
        for (const axis of ['scrollLeft', 'scrollTop']) {
          const val = event.currentTarget[axis]
          if (offsetsRef.current[side][axis] === val) continue
          offsetsRef.current[side][axis] = val
          other[axis] = val
          offsetsRef.current[peer][axis] = other[axis]
        }
      }

      return h('div', { className: 'cvd-columns' },
        ['left', 'right'].map(side => h('div', {
          key: side,
          className: 'cvd-col',
          'data-diff-side': side,
          ref: el => { columnsRef.current[side] = el },
          onScroll: follow(side),
        },
        prepared.map(blk => {
          if (blk.type === 'gap') {
            return h('button', {
              key: blk.id,
              type: 'button',
              className: side === 'left' ? 'cvd-gap-btn' : 'cvd-gap-btn cvd-gap-mirror',
              onClick: () => onExpandGap(blk.id),
            },
            side === 'left' ? ic('ChevronsUpDown', '↕', 13) : null,
            h('span', null, side === 'left' ? td('expandLines', { n: blk.count }) : '\u00a0'))
          }
          return h('div', { key: blk.id, className: 'cvd-section' },
            blk.rows.map((row, idx) => {
              const cell = row[side]
              const spans = cell?.no ? (side === 'left' ? oldHighlights?.[cell.no - 1] : newHighlights?.[cell.no - 1]) : undefined
              const rowKind = cell ? (cell.kind === 'del' ? 'del' : cell.kind === 'add' ? 'add' : 'context') : 'empty'
              const isFocus = row.changeIndex !== undefined && row.changeIndex === activeChangeIdx
              return h('div', {
                key: idx,
                className: `cvd-side-line cvd-${rowKind}${isFocus ? ' is-focus' : ''}`,
                'data-hunk-anchor': side === 'left' && row.changeIndex !== undefined ? String(row.changeIndex) : undefined,
              },
              h('span', { className: 'cvd-num' }, cell?.no ?? ''),
              h('span', { className: 'cvd-text' }, cell ? renderCodeLine(cell.text, spans, cell.inline) : ''))
            }))
        }))))
    }

    function DiffSurface({
      inModal,
      active,
      revs,
      dirty,
      busy,
      pair,
      compareData,
      diffResult,
      display,
      oldHighlights,
      newHighlights,
      sameVersion,
      loading,
      error,
      split,
      setMode,
      fullFile,
      setFullFile,
      wrap,
      setWrap,
      activeChangeIdx,
      focusedChangeIdx,
      timelineOpen,
      setTimelineOpen,
      copied,
      viewportRef,
      scrollToChangeRef,
      updatePair,
      expandGap,
      jumpToChange,
      sideLabel,
      handleCopyDiff,
      handleRestoreFromDiff,
      onExpandModal,
      onRetry,
      useDisk,
      td,
      ago,
    }) {
      const [fromMenuOpen, setFromMenuOpen] = React.useState(false)
      const [toMenuOpen, setToMenuOpen] = React.useState(false)

      const ButtonComp = primitives?.Button
      const MenuComp = primitives?.Menu
      const TagComp = primitives?.Tag
      const flat = React.useMemo(() => flattenDiffItems(display.blocks, split), [display.blocks, split])
      const useVirtual = Boolean(useVirtualizer && flat.items.length > VIRTUAL_THRESHOLD)

      const renderTag = (text, tone = 'neutral', className) => (TagComp
        ? h(TagComp, { tone, className }, text)
        : h('span', { className: ['cvd-tag', className].filter(Boolean).join(' '), 'data-tone': tone }, text))

      const renderIconBtn = (label, icon, onClick, extra = {}) => {
        const { active: pressed, disabled, className, side, tipDisabled, ...rest } = extra
        const cls = ['cvd-icon-btn', pressed && 'is-active', className].filter(Boolean).join(' ')
        const el = ButtonComp
          ? h(ButtonComp, {
            variant: 'ghost',
            size: 'sm',
            icon,
            className: cls,
            disabled,
            'aria-label': label,
            'aria-pressed': pressed !== undefined ? Boolean(pressed) : undefined,
            title: primitives?.Tooltip ? undefined : label,
            onClick,
            ...rest,
          })
          : h('button', {
            type: 'button',
            className: cls,
            disabled,
            'aria-label': label,
            'aria-pressed': pressed !== undefined ? Boolean(pressed) : undefined,
            title: label,
            onClick,
            ...rest,
          }, icon)
        return withTip(label, el, { side: side ?? 'bottom', disabled: tipDisabled })
      }

      const renderActionBtn = (label, onClick, extra = {}) => {
        const { variant = 'outline', icon, disabled, className } = extra
        return ButtonComp
          ? h(ButtonComp, { variant, size: 'sm', icon, disabled, className, onClick }, label)
          : h('button', { type: 'button', disabled, className: ['cvd-text-btn', className].filter(Boolean).join(' '), onClick }, icon, label)
      }

      const revMap = React.useMemo(() => new Map(revs.map(r => [r.revision, r])), [revs])
      const latestRev = active?.revision ?? revs[revs.length - 1]?.revision ?? 0
      const reversedRevs = React.useMemo(() => revs.toReversed(), [revs])

      const fromMenuItems = React.useMemo(() => [
        ...reversedRevs.map(r => ({
          id: String(r.revision),
          label: `${td('revItem', { n: r.revision })}${r.revision === latestRev ? ` · ${td('latestTag')}` : ''}${r.reason ? ` · ${r.reason}` : ''}`,
        })),
        { type: 'separator', id: 'sep-empty' },
        { id: '0', label: td('emptyBaseline') },
      ], [reversedRevs, latestRev, td])

      const toMenuItems = React.useMemo(() => [
        ...(dirty ? [
          { id: 'draft', label: `${td('unsavedDraft')} · ${td('draftReason')}` },
          { type: 'separator', id: 'sep-draft' },
        ] : []),
        ...reversedRevs.map(r => ({
          id: String(r.revision),
          label: `${td('revItem', { n: r.revision })}${r.revision === latestRev ? ` · ${td('latestTag')}` : ''}${r.reason ? ` · ${r.reason}` : ''}`,
        })),
      ], [reversedRevs, latestRev, dirty, td])

      const canSwap = Boolean(pair && pair.fromRev !== pair.toRev && pair.fromRev !== 0 && pair.toRev !== 'draft')
      const handleSwap = () => {
        if (!canSwap || !pair) return
        updatePair(pair.toRev, pair.fromRev)
      }

      const restorableRev = pair
        ? (typeof pair.toRev === 'number' && pair.toRev !== latestRev
          ? pair.toRev
          : (typeof pair.fromRev === 'number' && pair.fromRev > 0 && pair.fromRev !== latestRev ? pair.fromRev : null))
        : null

      const statsAdded = diffResult?.added ?? compareData?.stats?.added ?? 0
      const statsRemoved = diffResult?.removed ?? compareData?.stats?.removed ?? 0
      const fromInfo = pair?.fromRev === 0
        ? { title: td('emptyBaseline'), reason: '' }
        : { title: sideLabel(pair?.fromRev, true), reason: compareData?.from?.reason || revMap.get(pair?.fromRev)?.reason || '' }
      const toInfo = pair?.toRev === 'draft'
        ? { title: td('unsavedDraft'), reason: td('draftReason') }
        : { title: sideLabel(pair?.toRev, true), reason: compareData?.to?.reason || revMap.get(pair?.toRev)?.reason || '' }

      const selectFromId = id => {
        setFromMenuOpen(false)
        if (!pair) return
        updatePair(id === '0' ? 0 : Number(id), pair.toRev)
      }
      const selectToId = id => {
        setToMenuOpen(false)
        if (!pair) return
        updatePair(pair.fromRev, id === 'draft' ? 'draft' : Number(id))
      }

      const renderFallbackMenu = (open, items, selectedId, onSelect, onClose) => {
        if (!open || MenuComp) return null
        return h('div', { className: 'cvd-menu-fallback', role: 'menu' },
          items.filter(it => it.type !== 'separator').map(it => h('button', {
            key: it.id,
            type: 'button',
            role: 'menuitem',
            className: 'cvd-menu-item',
            'aria-current': it.id === selectedId ? 'true' : undefined,
            onClick: () => onSelect(it.id),
          }, it.label)),
          h('button', { type: 'button', className: 'cvd-menu-item', onClick: onClose }, td('close')))
      }

      const fromPickerBtn = h('button', {
        type: 'button',
        className: 'cvd-picker',
        'aria-label': `${td('baseLabel')}: ${sideLabel(pair?.fromRev)}`,
        'aria-haspopup': 'menu',
        'aria-expanded': fromMenuOpen,
        onClick: () => { setToMenuOpen(false); setFromMenuOpen(v => !v) },
      },
      h('span', { className: 'cvd-picker-text', title: sideLabel(pair?.fromRev) }, sideLabel(pair?.fromRev, true)),
      ic('ChevronDown', '▾', 12))

      const toPickerBtn = h('button', {
        type: 'button',
        className: 'cvd-picker',
        'data-draft': pair?.toRev === 'draft' ? 'true' : undefined,
        'aria-label': `${td('targetLabel')}: ${sideLabel(pair?.toRev)}`,
        'aria-haspopup': 'menu',
        'aria-expanded': toMenuOpen,
        onClick: () => { setFromMenuOpen(false); setToMenuOpen(v => !v) },
      },
      h('span', { className: 'cvd-picker-text' },
        pair?.toRev === latestRev && latestRev > 0
          ? `${sideLabel(pair.toRev, true)} · ${td('latestTag')}`
          : sideLabel(pair?.toRev, true)),
      ic('ChevronDown', '▾', 12))

      const compareBar = h('div', { className: 'cvd-bar' },
        h('div', { className: 'cvd-bar-pickers' },
          MenuComp
            ? h(MenuComp, {
              open: fromMenuOpen,
              anchor: fromPickerBtn,
              items: fromMenuItems,
              selectedId: String(pair?.fromRev ?? ''),
              side: 'bottom',
              align: 'start',
              portal: true,
              compact: true,
              maxVisibleRows: 10,
              onSelect: selectFromId,
              onClose: () => setFromMenuOpen(false),
            })
            : h('div', { className: 'cvd-picker-wrap' },
              fromPickerBtn,
              renderFallbackMenu(fromMenuOpen, fromMenuItems, String(pair?.fromRev ?? ''), selectFromId, () => setFromMenuOpen(false))),

          renderIconBtn(td('swap'), h(SwapIcon, { size: 13 }), handleSwap, { disabled: !canSwap, className: 'cvd-swap-btn' }),

          MenuComp
            ? h(MenuComp, {
              open: toMenuOpen,
              anchor: toPickerBtn,
              items: toMenuItems,
              selectedId: String(pair?.toRev ?? ''),
              side: 'bottom',
              align: 'start',
              portal: true,
              compact: true,
              maxVisibleRows: 10,
              onSelect: selectToId,
              onClose: () => setToMenuOpen(false),
            })
            : h('div', { className: 'cvd-picker-wrap' },
              toPickerBtn,
              renderFallbackMenu(toMenuOpen, toMenuItems, String(pair?.toRev ?? ''), selectToId, () => setToMenuOpen(false))),

          !sameVersion && !loading && !error && diffResult && h('span', { className: 'cvd-stats', 'aria-label': `+${statsAdded} -${statsRemoved}` },
            h('span', { className: 'cvd-stat-add' }, `+${statsAdded}`),
            h('span', { className: 'cvd-stat-del' }, `−${statsRemoved}`))),

        h('div', { className: 'cvd-bar-controls' },
          display.changeCount > 0 && h('div', { className: 'cvd-nav' },
            renderIconBtn(td('prevChange'), ic('ChevronUp', '↑', 13), () => jumpToChange(activeChangeIdx - 1, inModal)),
            h('span', { className: 'cvd-nav-count' }, `${activeChangeIdx + 1} / ${display.changeCount}`),
            renderIconBtn(td('nextChange'), ic('ChevronDown', '↓', 13), () => jumpToChange(activeChangeIdx + 1, inModal))),

          h('div', { className: 'cvd-seg', role: 'group', 'aria-label': td('viewMode') },
            withTip(td('unified'), h('button', {
              type: 'button',
              className: 'cvd-seg-btn',
              'aria-label': td('unified'),
              'aria-pressed': !split,
              onClick: () => setMode('unified'),
            }, ic('FlatList', '', 12), h('span', null, td('unified')))),
            withTip(td('split'), h('button', {
              type: 'button',
              className: 'cvd-seg-btn',
              'aria-label': td('split'),
              'aria-pressed': split,
              onClick: () => setMode('split'),
            }, ic('CompareSplit', '', 12), h('span', null, td('split'))))),

          h('div', { className: 'cvd-seg', role: 'group', 'aria-label': td('contextMode') },
            h('button', {
              type: 'button',
              className: 'cvd-seg-btn',
              'aria-pressed': !fullFile,
              onClick: () => setFullFile(false),
            }, td('changesOnly')),
            h('button', {
              type: 'button',
              className: 'cvd-seg-btn',
              'aria-pressed': fullFile,
              onClick: () => setFullFile(true),
            }, td('fullFile'))),

          renderIconBtn(td('wrapLines'), ic('WrapLines', '↩', 14), () => setWrap(v => !v), { active: wrap }),
          renderIconBtn(copied ? td('copied') : td('copyDiff'), copied ? ic('Check', '✓', 14) : ic('Copy', '⧉', 14), handleCopyDiff, { disabled: loading || Boolean(error) || sameVersion || !diffResult || display.changeCount === 0 }),
          !inModal && renderIconBtn(td('expandDiff'), ic('Fullscreen', '⤢', 14), onExpandModal),
          restorableRev !== null && renderActionBtn(td('restoreRev', { n: restorableRev }), () => handleRestoreFromDiff(restorableRev), {
            variant: 'outline',
            disabled: busy,
            className: 'cvd-restore-btn',
          })))

      const timelineSection = h('div', { className: 'cvd-timeline-wrap' },
        h('button', {
          type: 'button',
          className: 'cvd-timeline-toggle',
          'aria-expanded': timelineOpen,
          onClick: () => setTimelineOpen(v => !v),
        },
        h('span', { className: 'cvd-timeline-title' },
          ic('Clock', '', 13),
          h('span', null, td('revisionsToggle', { n: revs.length + (dirty ? 1 : 0) }))),
        h('span', { className: 'cvd-timeline-summary' },
          h('span', null, `${sideLabel(pair?.fromRev, true)} → ${sideLabel(pair?.toRev, true)}`),
          h('span', { className: 'cvd-chev' }, ic('ChevronDown', '▾', 12)))),

        timelineOpen && h('ul', { className: 'cvd-rev-list' },
          dirty && h('li', {
            key: 'draft',
            className: 'cvd-rev-row',
            'data-active': pair?.toRev === 'draft' ? 'true' : undefined,
          },
          h('button', {
            type: 'button',
            className: 'cvd-rev-main',
            onClick: () => updatePair(latestRev, 'draft'),
          },
          renderTag(td('draftTag'), 'warning', 'cvd-rev-badge'),
          h('span', { className: 'cvd-rev-reason', title: td('draftReason') }, td('draftReason')),
          pair?.toRev === 'draft' && renderTag(td('targetBadge'), 'info', 'cvd-role-tag'))),

          reversedRevs.map(r => {
            const isFrom = pair?.fromRev === r.revision
            const isTo = pair?.toRev === r.revision
            const isLatest = r.revision === latestRev
            const prevRev = prevRevisionOf(revs, r.revision)
            return h('li', {
              key: r.revision,
              className: 'cvd-rev-row',
              'data-active': (isTo || isFrom) ? 'true' : undefined,
            },
            h('button', {
              type: 'button',
              className: 'cvd-rev-main',
              'aria-current': isTo ? 'true' : undefined,
              title: r.reason || td('revItem', { n: r.revision }),
              onClick: () => updatePair(prevRev, r.revision),
            },
            h('span', { className: 'cvd-rev-num' }, td('revShort', { n: r.revision })),
            h('span', { className: 'cvd-rev-reason' }, r.reason || td('initialCreated')),
            r.errorCount > 0 && h('span', { className: 'cvd-rev-err', title: td('errorsBadge', { n: r.errorCount }) },
              ic('Warning', '!', 12), r.errorCount),
            h('span', { className: 'cvd-rev-meta' },
              isFrom && renderTag(td('baseBadge'), 'outline', 'cvd-role-tag'),
              isTo && renderTag(td('targetBadge'), 'info', 'cvd-role-tag'),
              isLatest && !isTo && !isFrom && renderTag(td('latestTag'), 'neutral', 'cvd-role-tag'),
              h('span', { className: 'cvd-rev-time' }, ago(r.time)),
              h('span', { className: 'cvd-stat-add' }, `+${r.diff?.added ?? 0}`),
              h('span', { className: 'cvd-stat-del' }, `−${r.diff?.removed ?? 0}`))),

            h('span', { className: 'cvd-rev-acts' },
              !isFrom && renderActionBtn(td('setAsBase'), () => {
                const nextTo = pair?.toRev === r.revision
                  ? (dirty ? 'draft' : (r.revision !== latestRev ? latestRev : pair.toRev))
                  : (pair?.toRev ?? latestRev)
                updatePair(r.revision, nextTo)
              }, { variant: 'ghost', className: 'cvd-mini-btn' }),
              !isLatest && renderActionBtn(td('restoreAction'), () => handleRestoreFromDiff(r.revision), {
                variant: 'outline',
                disabled: busy,
                className: 'cvd-mini-btn',
              })))
          })))

      const renderDiffContent = () => {
        if (sameVersion) {
          const fallbackFrom = revs.length >= 2 ? revs[revs.length - 2].revision : 0
          const fallbackTo = dirty ? 'draft' : latestRev
          return h('div', { className: 'cvd-state' },
            ic('FilesDiff', '', 24),
            h('strong', null, td('sameVersionTitle')),
            h('p', null, td('sameVersionBody')),
            fallbackFrom !== fallbackTo && renderActionBtn(td('compareLatest'), () => updatePair(fallbackFrom, fallbackTo), { variant: 'primary' }))
        }
        if (loading) {
          return h('div', { className: 'cvd-state', role: 'status' },
            h('span', null, td('loadingDiff')))
        }
        if (error) {
          return h('div', { className: 'cvd-state', role: 'alert' },
            ic('Warning', '!', 22),
            h('strong', null, td('loadError')),
            h('p', null, error),
            renderActionBtn(td('retry'), onRetry, { variant: 'outline', icon: ic('Refresh', '', 13) }))
        }
        if (!diffResult) return null
        if (diffResult.added === 0 && diffResult.removed === 0) {
          return h('div', { className: 'cvd-state' },
            ic('Check', '✓', 22),
            h('strong', null, td('noChangesTitle')),
            h('p', null, td('noChangesBody')))
        }

        return h('div', { className: 'cvd-code-wrap', ref: viewportRef },
          (display.truncated || diffResult.coarse) && h('div', { className: 'cvd-notes' },
            diffResult.coarse && h('span', null, td('coarseNote')),
            display.truncated && h('span', null, td('truncatedNote', { n: MAX_RENDERED_LINES }))),

          split && h('div', { className: 'cvd-split-head' },
            h('div', { className: 'cvd-split-col-head' },
              h('strong', null, fromInfo.title),
              fromInfo.reason && h('span', { className: 'cvd-split-reason', title: fromInfo.reason }, fromInfo.reason)),
            h('div', { className: 'cvd-split-col-head' },
              h('strong', null, toInfo.title),
              toInfo.reason && h('span', { className: 'cvd-split-reason', title: toInfo.reason }, toInfo.reason))),

          useVirtual && split && !wrap
            ? h('div', {
              className: 'cvd-body',
              'data-view': 'split',
            }, h(SplitColumnsVirtualView, {
              items: flat.items,
              changeIndexMap: flat.changeIndexMap,
              maxLeftCols: flat.maxLeftCols,
              maxRightCols: flat.maxRightCols,
              oldHighlights,
              newHighlights,
              activeChangeIdx: focusedChangeIdx,
              onExpandGap: expandGap,
              scrollToChangeRef,
              td,
            }))
            : useVirtual
              ? h(VirtualDiffList, {
                items: flat.items,
                changeIndexMap: flat.changeIndexMap,
                maxUnifiedCols: flat.maxUnifiedCols,
                split,
                wrap,
                oldHighlights,
                newHighlights,
                activeChangeIdx: focusedChangeIdx,
                onExpandGap: expandGap,
                scrollToChangeRef,
                td,
              })
              : h('div', {
                className: 'cvd-body',
                'data-view': split ? 'split' : 'unified',
                'data-wrap': wrap ? 'true' : undefined,
              },
              split && !wrap
                ? h(SplitColumnsView, {
                  blocks: display.blocks,
                  oldHighlights,
                  newHighlights,
                  activeChangeIdx: focusedChangeIdx,
                  onExpandGap: expandGap,
                  td,
                })
                : display.blocks.map(blk => {
                  if (blk.type === 'gap') {
                    return h('button', {
                      key: blk.id,
                      type: 'button',
                      className: 'cvd-gap-btn',
                      onClick: () => expandGap(blk.id),
                    }, ic('ChevronsUpDown', '↕', 13), h('span', null, td('expandLines', { n: blk.count })))
                  }
                  if (split) {
                    return h('div', { key: blk.id, className: 'cvd-section' },
                      splitSectionRows(blk.rows).map((row, idx) => {
                        const isFocus = row.changeIndex !== undefined && row.changeIndex === focusedChangeIdx
                        const lKind = row.left ? row.left.kind : 'empty'
                        const rKind = row.right ? row.right.kind : 'empty'
                        const lSpans = row.left?.no ? oldHighlights?.[row.left.no - 1] : undefined
                        const rSpans = row.right?.no ? newHighlights?.[row.right.no - 1] : undefined
                        return h('div', {
                          key: idx,
                          className: `cvd-split-line${isFocus ? ' is-focus' : ''}`,
                          'data-hunk-anchor': row.changeIndex !== undefined ? String(row.changeIndex) : undefined,
                        },
                        h('span', { className: `cvd-cell cvd-${lKind}` },
                          h('span', { className: 'cvd-num' }, row.left?.no ?? ''),
                          h('span', { className: 'cvd-text' }, row.left ? renderCodeLine(row.left.text, lSpans, row.left.inline) : '')),
                        h('span', { className: `cvd-cell cvd-${rKind}` },
                          h('span', { className: 'cvd-num' }, row.right?.no ?? ''),
                          h('span', { className: 'cvd-text' }, row.right ? renderCodeLine(row.right.text, rSpans, row.right.inline) : '')))
                      }))
                  }
                  return h('div', { key: blk.id, className: 'cvd-section' },
                    blk.rows.map((row, idx) => {
                      const isFocus = row.changeIndex !== undefined && row.changeIndex === focusedChangeIdx
                      const spans = row.kind === 'add'
                        ? (row.new ? newHighlights?.[row.new - 1] : undefined)
                        : (row.old ? oldHighlights?.[row.old - 1] : undefined)
                      return h('div', {
                        key: idx,
                        className: `cvd-line cvd-${row.kind}${isFocus ? ' is-focus' : ''}`,
                        'data-hunk-anchor': row.changeIndex !== undefined ? String(row.changeIndex) : undefined,
                      },
                      h('span', { className: 'cvd-num' }, row.old ?? ''),
                      h('span', { className: 'cvd-num' }, row.new ?? ''),
                      h('span', { className: 'cvd-sign' }, row.kind === 'add' ? '+' : row.kind === 'del' ? '−' : ' '),
                      h('span', { className: 'cvd-text' }, renderCodeLine(row.text, spans, row.inline)))
                    }))
                })))
      }

      return h('div', { className: inModal ? 'cvd-surface cvd-in-modal' : 'cvd-surface' },
        compareBar,
        useDisk && !loading && !error && renderActionBtn(td('useDisk'), useDisk, { disabled: busy }),
        timelineSection,
        renderDiffContent())
    }

    function HistoryDiffView({
      active,
      dirty,
      draft,
      busy,
      initialCompare,
      onClearInitialCompare,
      compareRevisions,
      onRestore,
      onCopyNotice,
      edit,
      setEdit,
      onResume,
      t,
      ago,
    }) {
      const lang = t('title') === '画布' ? 'zh' : 'en'
      const td = React.useCallback((key, vars) => {
        const raw = DIFF_DICTS[lang]?.[key] ?? DIFF_DICTS.en[key] ?? key
        return vars ? raw.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? '')) : raw
      }, [lang])

      const localize = React.useCallback(item => {
        const key = 'reason_' + item?.reasonCode
        return item && DIFF_DICTS.en[key] ? { ...item, reason: td(key, { value: item.reasonValue }) } : item
      }, [td])
      const revs = React.useMemo(() => (active?.revisions ?? []).map(localize), [active?.revisions, localize])
      const [pair, setPair] = React.useState(() => defaultPairFor(active, initialCompare, dirty))
      const [compareData, setCompareData] = React.useState(null)
      const [loading, setLoading] = React.useState(false)
      const [error, setError] = React.useState('')
      const [reloadToken, setReloadToken] = React.useState(0)
      const [viewPref, setViewPref] = React.useState(null)
      const [modalViewPref, setModalViewPref] = React.useState(null)
      const [fullFile, setFullFile] = React.useState(false)
      const [wrap, setWrap] = React.useState(false)
      const [expandedGaps, setExpandedGaps] = React.useState(() => new Set())
      const [activeChangeIdx, setActiveChangeIdx] = React.useState(0)
      const [hasNavigated, setHasNavigated] = React.useState(false)
      const [timelineOpen, setTimelineOpen] = React.useState(false)
      const [expandedModal, setExpandedModal] = React.useState(false)
      const [copied, setCopied] = React.useState(false)
      const [containerWidth, setContainerWidth] = React.useState(520)

      const rootRef = React.useRef(null)
      const viewportRef = React.useRef(null)
      const modalViewportRef = React.useRef(null)
      const scrollToChangeRef = React.useRef(null)
      const modalScrollToChangeRef = React.useRef(null)
      const reqSeqRef = React.useRef(0)
      const copiedTimerRef = React.useRef(null)

      React.useEffect(() => () => {
        if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current)
      }, [])

      React.useEffect(() => {
        const node = rootRef.current
        if (!node || typeof ResizeObserver === 'undefined') return undefined
        const ro = new ResizeObserver(entries => {
          const width = entries[0]?.contentRect?.width
          if (typeof width === 'number' && width > 0) setContainerWidth(width)
        })
        ro.observe(node)
        return () => ro.disconnect()
      }, [])

      React.useEffect(() => {
        if (!active) {
          setPair(null)
          setCompareData(null)
          setError('')
          setExpandedModal(false)
          return
        }
        if (initialCompare) {
          if (initialCompare.path && initialCompare.path !== active.path) return
          const validFrom = initialCompare.fromRev === 0 || revs.some(r => r.revision === initialCompare.fromRev)
          const validTo = (initialCompare.toRev === 'draft' && dirty) || revs.some(r => r.revision === initialCompare.toRev)
          if (validFrom && validTo) {
            setPair({ path: active.path, fromRev: initialCompare.fromRev, toRev: initialCompare.toRev })
            setExpandedGaps(new Set())
            setActiveChangeIdx(0)
            setHasNavigated(false)
            onClearInitialCompare?.()
          }
          return
        }
        setPair(prev => {
          if (!prev || prev.path !== active.path) {
            setExpandedGaps(new Set())
            setActiveChangeIdx(0)
            setHasNavigated(false)
            return defaultPairFor(active, null, dirty)
          }
          const hasFrom = prev.fromRev === 0 || revs.some(r => r.revision === prev.fromRev)
          const hasTo = (prev.toRev === 'draft' && dirty) || revs.some(r => r.revision === prev.toRev)
          if (!hasFrom || !hasTo) {
            setExpandedGaps(new Set())
            setActiveChangeIdx(0)
            setHasNavigated(false)
            return defaultPairFor(active, null, dirty)
          }
          return prev
        })
      }, [active?.path, active?.revision, revs.length, dirty, initialCompare?.seq])

      const draftSig = pair?.toRev === 'draft' ? hashString(draft ?? '') : ''
      const sameVersion = Boolean(pair && pair.fromRev === pair.toRev)

      React.useEffect(() => {
        if (!active || !pair || sameVersion) {
          setLoading(false)
          setError('')
          if (sameVersion) setCompareData(null)
          return undefined
        }
        const cacheKey = `${pair.path}:${active.digest}:${pair.fromRev}:${pair.toRev}:${draftSig}`
        const cached = readCompareCache(cacheKey)
        if (cached) {
          setCompareData(cached)
          setLoading(false)
          setError('')
          return undefined
        }
        const seq = ++reqSeqRef.current
        setLoading(true)
        setError('')
        let canceled = false
        compareRevisions({
          path: pair.path,
          fromRevision: pair.fromRev,
          toRevision: pair.toRev,
          ...(pair.toRev === 'draft' ? { draftSource: draft ?? '' } : {}),
        }).then(result => {
          if (canceled || seq !== reqSeqRef.current) return
          writeCompareCache(cacheKey, result)
          setCompareData(result)
          setLoading(false)
        }).catch(err => {
          if (canceled || seq !== reqSeqRef.current) return
          setError(err?.message || td('loadError'))
          setLoading(false)
        })
        return () => { canceled = true }
      }, [active?.path, active?.digest, pair?.fromRev, pair?.toRev, draftSig, sameVersion, reloadToken, compareRevisions])

      const diffResult = React.useMemo(() => {
        if (!compareData) return null
        return computeFullLineDiff(compareData.fromSource ?? '', compareData.toSource ?? '')
      }, [compareData])

      const display = React.useMemo(() => {
        if (!diffResult) return { blocks: [], changeCount: 0, truncated: false }
        return buildDisplayBlocks(diffResult.rows, fullFile, expandedGaps)
      }, [diffResult, fullFile, expandedGaps])

      React.useEffect(() => {
        setActiveChangeIdx(prev => (display.changeCount === 0 ? 0 : Math.min(prev, display.changeCount - 1)))
      }, [display.changeCount])

      const language = React.useMemo(() => resolveLanguage(active?.relativePath ?? ''), [active?.relativePath])
      const highlighter = useHighlighter(language)
      const oldHighlights = React.useMemo(() => {
        if (!highlighter || !compareData?.fromSource) return undefined
        try { return highlighter(compareData.fromSource) } catch { return undefined }
      }, [highlighter, compareData?.fromSource])
      const newHighlights = React.useMemo(() => {
        if (!highlighter || !compareData?.toSource) return undefined
        try { return highlighter(compareData.toSource) } catch { return undefined }
      }, [highlighter, compareData?.toSource])

      const updatePair = (nextFrom, nextTo) => {
        if (!active) return
        if (initialCompare) onClearInitialCompare?.()
        setPair({ path: active.path, fromRev: nextFrom, toRev: nextTo })
        setExpandedGaps(new Set())
        setActiveChangeIdx(0)
        setHasNavigated(false)
      }

      const expandGap = gapId => {
        setExpandedGaps(prev => {
          const next = new Set(prev)
          next.add(gapId)
          return next
        })
      }

      const jumpToChange = (nextIdx, inModal) => {
        if (display.changeCount === 0) return
        const targetIdx = hasNavigated ? nextIdx : (nextIdx < activeChangeIdx ? display.changeCount - 1 : 0)
        const wrapped = ((targetIdx % display.changeCount) + display.changeCount) % display.changeCount
        setHasNavigated(true)
        setActiveChangeIdx(wrapped)
        const scrollFn = inModal ? modalScrollToChangeRef.current : scrollToChangeRef.current
        if (typeof scrollFn === 'function') {
          scrollFn(wrapped)
          return
        }
        const host = inModal ? modalViewportRef.current : viewportRef.current
        if (!host) return
        const target = host.querySelector(`[data-hunk-anchor="${wrapped}"]`)
        target?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
      }

      const sideLabel = (rev, short = false) => {
        if (rev === 0) return td(short ? 'emptyShort' : 'emptyBaseline')
        if (rev === 'draft') return td(short ? 'draftTag' : 'unsavedDraft')
        return td(short ? 'revShort' : 'revItem', { n: rev })
      }

      const handleCopyDiff = async () => {
        if (!diffResult || !active || !pair) return
        const text = formatUnifiedDiff(
          active.relativePath || active.name,
          sideLabel(pair.fromRev, true),
          sideLabel(pair.toRev, true),
          diffResult.rows,
        )
        if (!text) return
        let ok = false
        try { ok = await writeClipboard(text) } catch {}
        onCopyNotice?.(!!ok)
        if (ok) {
          setCopied(true)
          if (copiedTimerRef.current) clearTimeout(copiedTimerRef.current)
          copiedTimerRef.current = setTimeout(() => setCopied(false), 1800)
        }
      }

      const handleRestoreFromDiff = rev => {
        const latestRev = active?.revision ?? revs[revs.length - 1]?.revision ?? 0
        if (latestRev && rev !== latestRev) updatePair(latestRev, rev)
        setExpandedModal(false)
        onRestore(rev)
      }

      const ButtonComp = primitives?.Button
      const ModalComp = primitives?.Modal
      const PathLabelComp = primitives?.PathLabel
      const FileTypeIconComp = primitives?.FileTypeIcon
      const renderCloseBtn = (extra = {}) => {
        const icon = ic('Close', '×', 14)
        const el = ButtonComp
          ? h(ButtonComp, { variant: 'ghost', size: 'sm', icon, className: 'cvd-icon-btn', 'aria-label': td('close'), onClick: () => setExpandedModal(false), ...extra })
          : h('button', { type: 'button', className: 'cvd-icon-btn', 'aria-label': td('close'), onClick: () => setExpandedModal(false), ...extra }, icon)
        return withTip(td('close'), el)
      }

      if (!active || revs.length === 0) {
        return h('div', { className: 'cvd-root', ref: rootRef },
          h('div', { className: 'cvd-state' },
            ic('Clock', '', 24),
            h('strong', null, td('noHistoryTitle')),
            h('p', null, td('noHistoryBody'))))
      }

      const sharedSurfaceProps = {
        active,
        revs,
        dirty,
        busy,
        pair,
        compareData: compareData && { ...compareData, from: localize(compareData.from), to: localize(compareData.to) },
        useDisk: dirty && edit && (edit.conflict || edit.baseDigest !== active.digest)
          && pair?.fromRev === active.revision && pair?.toRev === 'draft'
          && compareData?.path === edit.path && compareData.fromSource === active.source && compareData.toSource === draft
          ? () => {
            setEdit(prev => prev === edit ? { ...edit, baseDigest: active.digest, conflict: false } : prev)
            setExpandedModal(false)
            onResume()
          } : null,
        diffResult,
        display,
        oldHighlights,
        newHighlights,
        sameVersion,
        loading,
        error,
        fullFile,
        setFullFile,
        wrap,
        setWrap,
        activeChangeIdx,
        focusedChangeIdx: hasNavigated ? activeChangeIdx : -1,
        timelineOpen,
        setTimelineOpen,
        copied,
        updatePair,
        expandGap,
        jumpToChange,
        sideLabel,
        handleCopyDiff,
        handleRestoreFromDiff,
        onExpandModal: () => setExpandedModal(true),
        onRetry: () => setReloadToken(n => n + 1),
        td,
        ago,
      }

      const inlineSplit = (viewPref ?? (containerWidth >= 860 ? 'split' : 'unified')) === 'split'
      const modalDefault = typeof window !== 'undefined' && window.innerWidth < 720 ? 'unified' : 'split'
      const modalSplit = (modalViewPref ?? modalDefault) === 'split'
      const modalTitle = `${active.title} · ${sideLabel(pair?.fromRev, true)} → ${sideLabel(pair?.toRev, true)}`

      const modalEl = expandedModal && (ModalComp
        ? h(ModalComp, {
          open: true,
          headless: true,
          title: modalTitle,
          className: 'cv cvd-modal',
          onClose: () => setExpandedModal(false),
        },
        h('div', { className: 'cvd-modal-shell' },
          h('header', { className: 'cvd-modal-head' },
            h('div', { className: 'cvd-modal-title-wrap' },
              FileTypeIconComp && active.relativePath ? h(FileTypeIconComp, { path: active.relativePath, size: 15 }) : ic('FilesDiff', '', 15),
              h('strong', { className: 'cvd-modal-title' }, active.title),
              active.relativePath && (PathLabelComp
                ? h(PathLabelComp, { path: active.relativePath, className: 'cvd-modal-path' })
                : h('span', { className: 'cvd-modal-path' }, active.relativePath))),
            renderCloseBtn({ 'data-modal-autofocus': true })),
          h(DiffSurface, {
            ...sharedSurfaceProps,
            inModal: true,
            split: modalSplit,
            setMode: setModalViewPref,
            viewportRef: modalViewportRef,
            scrollToChangeRef: modalScrollToChangeRef,
          })))
        : h('div', { className: 'cv cvd-overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': modalTitle },
          h('div', { className: 'cvd-modal-shell' },
            h('header', { className: 'cvd-modal-head' },
              h('strong', { className: 'cvd-modal-title' }, modalTitle),
              renderCloseBtn()),
            h(DiffSurface, {
              ...sharedSurfaceProps,
              inModal: true,
              split: modalSplit,
              setMode: setModalViewPref,
              viewportRef: modalViewportRef,
              scrollToChangeRef: modalScrollToChangeRef,
            }))))

      return h('div', { className: 'cvd-root', ref: rootRef },
        h(DiffSurface, {
          ...sharedSurfaceProps,
          inModal: false,
          split: inlineSplit,
          setMode: setViewPref,
          viewportRef,
          scrollToChangeRef,
        }),
        modalEl)
    }

    return { HistoryDiffView }
  },
  meta: () => ({
    stylesheets: {
      'client.diff.css': { text: () => `.cvd-root{display:flex;flex-direction:column;flex:1 1 0;min-height:0;min-width:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}.cvd-surface{display:flex;flex-direction:column;flex:1 1 0;min-height:0;min-width:0;container-type:inline-size}.cvd-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 8px;padding:8px 12px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);flex:none}.cvd-bar-pickers,.cvd-bar-controls{display:flex;align-items:center;gap:4px;min-width:0;flex-wrap:wrap}.cvd-nav,.cvd-stats{display:inline-flex;align-items:center;gap:4px;min-width:0;flex:none;flex-wrap:nowrap}.cvd-picker-wrap{position:relative;display:inline-flex;min-width:0}.cvd-picker{display:inline-flex;align-items:center;gap:5px;height:28px;max-width:168px;padding:0 8px;border-radius:var(--dsw-radius-sm);border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);font-size:12px;font-weight:500;font-variant-numeric:tabular-nums;cursor:pointer;min-width:0;white-space:nowrap;overflow:hidden;transition:background-color 120ms ease}.cvd-picker[data-draft=true]{border-color:var(--dsw-alias-state-warn-label);color:var(--dsw-alias-state-warn-label)}.cvd-picker-text{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cvd-picker:focus-visible,.cvd-seg-btn:focus-visible,.cvd-icon-btn:focus-visible,.cvd-timeline-toggle:focus-visible,.cvd-rev-main:focus-visible,.cvd-mini-btn:focus-visible,.cvd-gap-btn:focus-visible,.cvd-text-btn:focus-visible,.cvd-menu-item:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:-2px}.cvd-stats{font-size:11.5px;font-weight:500;font-variant-numeric:tabular-nums;padding-inline:4px;gap:6px}.cvd-stat-add{color:var(--dsw-alias-file-diff-added-marker)}.cvd-stat-del{color:var(--dsw-alias-file-diff-deleted-marker)}.cvd-nav{gap:2px}.cvd-nav-count{font-size:11.5px;color:var(--dsw-alias-label-secondary);font-variant-numeric:tabular-nums;padding:0 3px;white-space:nowrap}.cvd-vstage{position:relative;flex:none;width:100%;min-width:100%}.cvd-vrow{position:absolute;top:0;left:0;width:100%}.cvd-seg{display:inline-flex;align-items:center;height:28px;padding:2px;border-radius:var(--dsw-radius-sm);background:var(--dsw-alias-interactive-bg-hover);gap:2px;flex:none}.cvd-seg-btn{display:inline-flex;align-items:center;justify-content:center;gap:4px;height:24px;padding:0 8px;border:0;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-label-secondary);font-size:11.5px;line-height:16px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background-color 120ms ease,color 120ms ease}.cvd-seg-btn[aria-pressed=true]{background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);box-shadow:var(--dsw-shadow-lv1)}.cvd-icon-btn.cvd-icon-btn{width:28px;height:28px;padding:0;flex:none;display:inline-flex;align-items:center;justify-content:center;border-radius:var(--dsw-radius-sm);color:var(--dsw-alias-label-secondary)}.cvd-icon-btn.is-active{background:var(--dsw-alias-interactive-bg-active);color:var(--dsw-alias-label-primary)}.cvd-icon-btn:disabled{opacity:.4;cursor:default}.cvd-swap-btn.cvd-swap-btn{width:28px;height:28px}.cvd-text-btn{display:inline-flex;align-items:center;gap:5px;height:28px;padding:0 9px;border-radius:var(--dsw-radius-sm);border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-card-fill);color:var(--dsw-alias-label-primary);font-size:12px;cursor:pointer;white-space:nowrap;transition:background-color 120ms ease}.cvd-restore-btn{margin-left:2px;white-space:nowrap}.cvd-timeline-wrap{flex:none;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base)}.cvd-timeline-toggle{display:flex;align-items:center;justify-content:space-between;width:100%;height:32px;padding:0 12px;border:0;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;font-variant-numeric:tabular-nums;cursor:pointer;gap:8px}.cvd-timeline-title,.cvd-timeline-summary{display:inline-flex;align-items:center;gap:6px;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cvd-timeline-title>span,.cvd-timeline-summary>span:not(.cvd-chev){min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cvd-timeline-summary{font-size:11.5px;color:var(--dsw-alias-label-tertiary)}.cvd-chev{display:inline-flex;flex:none;transition:transform 120ms ease}.cvd-timeline-toggle[aria-expanded=true] .cvd-chev{transform:rotate(180deg)}.cvd-rev-list{list-style:none;margin:0;padding:4px 10px 8px;display:flex;flex-direction:column;gap:0;max-height:216px;overflow-y:auto;overscroll-behavior:contain;border-top:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-card-fill)}.cvd-rev-row{display:flex;align-items:center;gap:6px;padding:4px 6px 4px 4px;border-radius:var(--dsw-radius-sm);border-bottom:.5px solid var(--dsw-alias-border-l1);background:transparent;min-width:0;transition:background-color 120ms ease}.cvd-rev-row:last-child{border-bottom:0}.cvd-rev-row[data-active=true]{background:var(--dsw-alias-bg-layer-2);box-shadow:inset 2px 0 0 var(--dsw-alias-state-business-primary)}.cvd-rev-main{display:flex;align-items:center;gap:7px;flex:1 1 0;min-width:0;padding:3px 4px;border:0;background:transparent;border-radius:var(--dsw-radius-xs);cursor:pointer;color:var(--dsw-alias-label-primary);font-size:12px}.cvd-rev-num{flex:none;font-family:var(--ds-font-family-code,ui-monospace,monospace);font-size:11px;font-weight:600;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);min-width:24px}.cvd-rev-reason{flex:1 1 0;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-align:left}.cvd-rev-err{display:inline-flex;align-items:center;gap:2px;font-size:11px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-state-error-primary);flex:none}.cvd-rev-meta{display:inline-flex;align-items:center;gap:6px;flex:none;font-size:11px;font-variant-numeric:tabular-nums}.cvd-rev-time{color:var(--dsw-alias-label-tertiary)}.cvd-rev-badge,.cvd-role-tag{flex:none}.cvd-rev-acts{display:inline-flex;align-items:center;gap:4px;flex:none}.cvd-mini-btn.cvd-mini-btn{height:24px;padding:0 8px;font-size:11.5px;line-height:16px;white-space:nowrap}.cvd-tag{display:inline-flex;align-items:center;height:18px;padding:0 6px;border-radius:999px;font-size:10.5px;font-weight:500;background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-secondary)}.cvd-tag[data-tone=info]{color:var(--dsw-alias-state-business-primary)}.cvd-tag[data-tone=warning]{color:var(--dsw-alias-state-warn-label)}.cvd-code-wrap{display:flex;flex-direction:column;flex:1 1 0;min-height:0;min-width:0;background:var(--dsw-alias-bg-base)}.cvd-notes{display:flex;flex-wrap:wrap;gap:8px;padding:5px 14px;font-size:11.5px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-tertiary);border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);flex:none}.cvd-split-head{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);flex:none;font-size:11.5px}.cvd-split-col-head{display:flex;align-items:center;gap:6px;padding:5px 12px;min-width:0;white-space:nowrap;overflow:hidden}.cvd-split-col-head+.cvd-split-col-head{border-left:.5px solid var(--dsw-alias-border-l1)}.cvd-split-reason{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--dsw-alias-label-tertiary)}.cvd-body{--diff-empty-fill:color-mix(in srgb,var(--dsw-alias-interactive-bg-hover) 50%,transparent);display:flex;flex-direction:column;flex:1 1 0;min-height:0;overflow:auto;overscroll-behavior:contain;padding:4px 0 16px;font:var(--dsw-font-markdown-code-block)}.cvd-body[data-view=unified]:not([data-wrap=true]){display:grid;grid-template-columns:minmax(max-content,100%);align-content:start}.cvd-body[data-view=split]:not([data-wrap=true]){overflow:hidden;padding:0}.cvd-body.cvd-body-virtual,.cvd-body.cvd-body-virtual[data-view]{display:block;position:relative;overflow:auto;overscroll-behavior:contain;padding:0}.cvd-columns{display:grid;flex:1 1 0;grid-template-columns:minmax(0,1fr) minmax(0,1fr);min-height:0}.cvd-col{display:grid;grid-template-columns:minmax(max-content,100%);align-content:start;min-width:0;overflow-y:auto;overflow-x:scroll;overscroll-behavior:none;padding:4px 0 16px}.cvd-col.cvd-col-virtual{display:block;position:relative;overflow-y:auto;overflow-x:scroll;overscroll-behavior:none;padding:0}.cvd-col+.cvd-col{border-left:.5px solid var(--dsw-alias-border-l1)}.cvd-section{flex:none;min-width:0}.cvd-line{display:grid;grid-template-columns:3.5em 3.5em 1.2em minmax(0,1fr);box-sizing:border-box;min-height:22px;line-height:22px;white-space:pre}.cvd-side-line{display:grid;grid-template-columns:3.5em minmax(0,1fr);box-sizing:border-box;min-width:100%;min-height:22px;line-height:22px;white-space:pre}.cvd-split-line{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);min-height:22px;line-height:22px;white-space:pre}.cvd-cell{display:grid;grid-template-columns:3.5em minmax(0,1fr);box-sizing:border-box;min-width:0}.cvd-cell+.cvd-cell{border-left:.5px solid var(--dsw-alias-border-l1)}.cvd-num{padding-right:8px;color:var(--dsw-alias-label-tertiary);text-align:right;user-select:none;font-variant-numeric:tabular-nums}.cvd-sign{text-align:center;user-select:none}.cvd-text{padding-right:16px}.cvd-body[data-wrap=true] .cvd-line,.cvd-body[data-wrap=true] .cvd-split-line{white-space:pre-wrap}.cvd-body[data-wrap=true] .cvd-text{overflow-wrap:anywhere}.cvd-add{--diff-gutter-fill:var(--dsw-alias-file-diff-added-gutter);--diff-marker:var(--dsw-alias-file-diff-added-marker);background:var(--dsw-alias-file-diff-added-bg)}.cvd-del{--diff-gutter-fill:var(--dsw-alias-file-diff-deleted-gutter);--diff-marker:var(--dsw-alias-file-diff-deleted-marker);background:var(--dsw-alias-file-diff-deleted-bg)}.cvd-add .cvd-num,.cvd-del .cvd-num{background:var(--diff-gutter-fill);color:var(--diff-marker)}.cvd-add .cvd-num:first-child,.cvd-del .cvd-num:first-child{box-shadow:inset 3px 0 0 var(--diff-marker)}.cvd-add .cvd-sign,.cvd-del .cvd-sign{color:var(--diff-marker)}.cvd-context .cvd-text{color:var(--dsw-alias-label-secondary)}.cvd-empty{background:var(--diff-empty-fill)}.cvd-add .cvd-mark{background:var(--dsw-alias-code-diff-added);box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-file-diff-added-marker) 22%,transparent);border-radius:2px}.cvd-del .cvd-mark{background:var(--dsw-alias-code-diff-deleted);box-shadow:0 0 0 1px color-mix(in srgb,var(--dsw-alias-file-diff-deleted-marker) 22%,transparent);border-radius:2px}.cvd-line.is-focus,.cvd-side-line.is-focus,.cvd-split-line.is-focus{box-shadow:inset 0 1px 0 var(--dsw-alias-state-business-primary)}.cvd-gap-btn{display:flex;align-items:center;gap:6px;flex:none;min-width:0;width:100%;height:28px;padding:0 14px;border:0;border-block:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-tertiary);font-family:var(--dsw-font-family);font-size:11.5px;font-variant-numeric:tabular-nums;cursor:pointer;white-space:nowrap;overflow:hidden}.cvd-gap-btn span{min-width:0;overflow:hidden;text-overflow:ellipsis}.cvd-gap-mirror{justify-content:flex-start}.cvd-state{display:flex;flex-direction:column;align-items:center;justify-content:center;flex:1 1 0;gap:8px;padding:36px 20px;text-align:center;color:var(--dsw-alias-label-secondary)}.cvd-state strong{font-size:13.5px;color:var(--dsw-alias-label-primary)}.cvd-state p{margin:0;max-width:320px;font-size:12.5px;line-height:19px}.cvd-menu-fallback{position:absolute;top:100%;left:0;z-index:30;margin-top:4px;min-width:190px;max-height:240px;overflow-y:auto;padding:4px;border-radius:var(--dsw-radius-md);background:var(--dsw-alias-bg-layer-2);box-shadow:var(--dsw-elevation-panel);display:flex;flex-direction:column;gap:2px}.cvd-menu-item{padding:6px 8px;border:0;border-radius:var(--dsw-radius-xs);background:transparent;color:var(--dsw-alias-label-primary);font-size:12px;text-align:left;cursor:pointer}.cv.cvd-modal{width:min(1240px,100%);height:100%;max-height:100%;padding:0;gap:0;background:var(--dsw-alias-bg-base)}.cvd-overlay{position:fixed;inset:0;z-index:1000;display:flex;flex-direction:column;padding:24px;background:var(--dsw-alias-bg-mask-1)}.cvd-modal-shell{display:flex;flex-direction:column;flex:1 1 0;min-height:0;min-width:0;background:var(--dsw-alias-bg-base)}.cvd-modal-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);flex:none}.cvd-modal-title-wrap{display:flex;align-items:center;gap:8px;min-width:0;white-space:nowrap;overflow:hidden}.cvd-modal-title{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:13.5px;font-weight:600;color:var(--dsw-alias-label-primary)}.cvd-modal-path{font-size:12px;font-family:var(--ds-font-family-code,ui-monospace,monospace);color:var(--dsw-alias-label-tertiary);min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media (hover:hover){.cvd-picker:hover,.cvd-text-btn:hover{background:var(--dsw-alias-interactive-bg-hover)}.cvd-seg-btn:hover:not([aria-pressed=true]),.cvd-timeline-toggle:hover,.cvd-rev-main:hover,.cvd-menu-item:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}.cvd-gap-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}}@container (max-width:640px){.cvd-bar{padding:7px 10px}.cvd-picker{max-width:136px}.cvd-rev-time{display:none}.cvd-seg-btn span{display:none}}@container (max-width:500px){.cvd-rev-row{flex-wrap:wrap}.cvd-rev-main{flex:1 1 100%}.cvd-rev-acts{margin-left:auto}}@media (max-width:600px){[role="presentation"]:has(> .cvd-modal){padding:max(calc(8px + env(safe-area-inset-top)),var(--dsh-frame-overlay-top,8px)) 8px calc(8px + env(safe-area-inset-bottom))}.cvd-bar{padding:6px 8px}.cvd-picker{max-width:128px}.cvd-modal-path{display:none}}@media (pointer:coarse){.cvd-picker,.cvd-text-btn,.cvd-timeline-toggle,.cvd-restore-btn.cvd-restore-btn{min-height:36px;height:36px}.cvd-icon-btn.cvd-icon-btn,.cvd-swap-btn.cvd-swap-btn{width:36px;height:36px}.cvd-seg{height:36px}.cvd-seg-btn{height:30px;padding-inline:10px}.cvd-mini-btn.cvd-mini-btn{min-height:32px;height:32px;padding-inline:10px}.cvd-gap-btn{height:36px}.cvd-rev-main{min-height:36px}}@media (prefers-reduced-motion:reduce){.cvd-root *,.cvd-chev{transition:none!important;animation:none!important}}` },
    },
  }),
})
