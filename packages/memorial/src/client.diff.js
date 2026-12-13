window.__ModuleLoader__.load({
  id: 'dsh-memorial',
  chunk: 'client.diff.js',
  factory(require) {
    const React = require('react')
    const {
      Button, Menu, Modal, SegmentedTabs, Tag, Tooltip, writeClipboard,
      IconCheckOutlineRegular, IconChevronDownOutlineRegular, IconChevronUpOutlineRegular,
      IconCodeOutlineRegular, IconCompareSplitOutlineRegular,
      IconCopyOutlineRegular, IconEyeOutlineRegular, IconFilesDiffOutlineRegular,
      IconFlatListOutlineRegular, IconRefreshOutlineRegular, IconWrapLinesOutlineRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement
    const NS_DIFF = 'memorial-diff'

    const EN = {
      diffRegionLabel: 'Version comparison',
      baseVersionLabel: 'Base version',
      targetVersionLabel: 'Target version',
      swapVersions: 'Swap versions',
      prevChange: 'Previous change',
      nextChange: 'Next change',
      changeCounter: '{cur} / {total}',
      copyDiff: 'Copy diff',
      copiedDiff: 'Copied',
      copyFailed: 'Could not copy',
      readVersion: 'Read v{v}',
      viewModeLabel: 'Comparison view mode',
      modeRendered: 'Rendered',
      modeUnified: 'Unified',
      modeSplit: 'Split',
      scopeLabel: 'Display scope',
      changesOnly: 'Changes only',
      fullText: 'Full text',
      wrapLines: 'Wrap',
      authorAgent: 'AI',
      authorUser: 'You',
      authorCollected: 'Collected',
      statsAdded: '+{n}',
      statsRemoved: '−{n}',
      expandLines: 'Show {n} unchanged lines',
      expandBlocks: 'Show {n} unchanged sections',
      sameVersionTitle: 'Both sides are v{v}',
      sameVersionDesc: 'Select two different versions to compare what changed.',
      compareLatestPair: 'Compare v{from} → v{to}',
      noBodyChanges: 'No document text changes between v{from} and v{to}.',
      noAnyChanges: 'Both versions have identical content and details.',
      metaTitle: 'Revision Details',
      addressedTitle: 'Addressed notes',
      summaryConclusion: 'Conclusion',
      summaryImpact: 'Impact',
      summaryUnverified: 'Unverified',
      summaryDecision: 'Decision prompt',
      decisionsTitle: 'Decision options',
      decisionOptionsTitle: 'Options',
      decisionAdded: 'Added decision',
      decisionRemoved: 'Removed decision',
      decisionChanged: 'Updated decision',
      optionAdded: 'Added option',
      optionRemoved: 'Removed option',
      optionUpdated: 'Updated option',
      optionRecommended: 'Recommended',
      attachmentsTitle: 'Attachments',
      attachmentAdded: 'Added',
      attachmentRemoved: 'Removed',
      emptyField: 'Empty',
      colFrom: 'v{v} (Base)',
      colTo: 'v{v} (Target)',
      codeBlockLabel: 'Code',
      quoteLabel: 'Quote',
      hrLabel: 'Divider',
      blockAdded: 'Added',
      blockRemoved: 'Removed',
      blockModified: 'Edited',
      diffCopiedToast: 'Version diff copied',
      justNow: 'just now',
      minsAgo: '{n}m',
      hoursAgo: '{n}h',
      daysAgo: '{n}d',
      restoreVersion: 'Restore v{v}',
      restoreConfirmTitle: 'Restore v{v} as a new revision?',
      restoreConfirmDesc: 'Creates v{next} using the document content from v{v}. Existing revisions remain in history.',
      restoreConfirmBtn: 'Restore v{v}',
      cancel: 'Cancel',
    }

    const ZH = {
      diffRegionLabel: '版本对比',
      baseVersionLabel: '基准版本',
      targetVersionLabel: '目标版本',
      swapVersions: '互换对比方向',
      prevChange: '上一处改动',
      nextChange: '下一处改动',
      changeCounter: '{cur} / {total}',
      copyDiff: '复制差异',
      copiedDiff: '已复制',
      copyFailed: '复制失败',
      readVersion: '阅读 v{v}',
      viewModeLabel: '对比视图模式',
      modeRendered: '阅读对比',
      modeUnified: '行级对比',
      modeSplit: '分栏对比',
      scopeLabel: '显示范围',
      changesOnly: '仅看改动',
      fullText: '显示全文',
      wrapLines: '自动换行',
      authorAgent: 'AI',
      authorUser: '你',
      authorCollected: '整理',
      statsAdded: '+{n}',
      statsRemoved: '−{n}',
      expandLines: '展开 {n} 行未改动内容',
      expandBlocks: '展开 {n} 段未改动内容',
      sameVersionTitle: '当前两侧均为 v{v}',
      sameVersionDesc: '请选择两个不同版本，查看具体增删与修订。',
      compareLatestPair: '对比 v{from} → v{to}',
      noBodyChanges: 'v{from} 与 v{to} 的正文内容无改动。',
      noAnyChanges: '这两个版本的正文与结构化信息完全一致。',
      metaTitle: '修订变更摘要',
      addressedTitle: '已回应批注',
      summaryConclusion: '结论',
      summaryImpact: '影响与边界',
      summaryUnverified: '尚未验证',
      summaryDecision: '待拍板问题',
      decisionsTitle: '待决策方案',
      decisionOptionsTitle: '待选方案',
      decisionAdded: '新增决策项',
      decisionRemoved: '移除决策项',
      decisionChanged: '调整决策项',
      optionAdded: '新增选项',
      optionRemoved: '移除选项',
      optionUpdated: '调整选项',
      optionRecommended: '推荐',
      attachmentsTitle: '关联附件',
      attachmentAdded: '新增',
      attachmentRemoved: '移除',
      emptyField: '无',
      colFrom: 'v{v}（原版）',
      colTo: 'v{v}（新版）',
      codeBlockLabel: '代码块',
      quoteLabel: '引用',
      hrLabel: '分隔线',
      blockAdded: '新增',
      blockRemoved: '删除',
      blockModified: '修改',
      diffCopiedToast: '已复制版本差异',
      justNow: '刚刚',
      minsAgo: '{n}分钟前',
      hoursAgo: '{n}小时前',
      daysAgo: '{n}天前',
      restoreVersion: '恢复 v{v}',
      restoreConfirmTitle: '将 v{v} 恢复为新版本？',
      restoreConfirmDesc: '将以 v{v} 的正文创建新版本 v{next}，原有历史版本仍会保留。',
      restoreConfirmBtn: '确认恢复 v{v}',
      cancel: '取消',
    }

    const tf = (t, key, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), t(key))

    function authorText(author, t) {
      if (author === 'user') return t('authorUser')
      if (author === 'collected') return t('authorCollected')
      return t('authorAgent')
    }

    function formatDiffRelTime(ts, t) {
      if (!ts) return ''
      const diff = Math.max(0, Date.now() - ts)
      const mins = Math.floor(diff / 60_000)
      if (mins < 1) return t('justNow')
      if (mins < 60) return tf(t, 'minsAgo', { n: mins })
      const hours = Math.floor(mins / 60)
      if (hours < 24) return tf(t, 'hoursAgo', { n: hours })
      return tf(t, 'daysAgo', { n: Math.floor(hours / 24) })
    }

    function IconSwap({ size = 14 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.4,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        'aria-hidden': true,
      },
      h('path', { d: 'M3 5.5h10M10.5 3L13 5.5 10.5 8' }),
      h('path', { d: 'M13 10.5H3M5.5 8L3 10.5 5.5 13' }))
    }

    function lcsExact(a, b, eq) {
      const n = a.length
      const m = b.length
      const cols = m + 1
      const dp = new Uint32Array((n + 1) * cols)
      for (let i = n - 1; i >= 0; i -= 1) {
        const row = i * cols
        const nextRow = (i + 1) * cols
        const ai = a[i]
        for (let j = m - 1; j >= 0; j -= 1) {
          if (eq(ai, b[j])) {
            dp[row + j] = dp[nextRow + j + 1] + 1
          } else {
            const down = dp[nextRow + j]
            const right = dp[row + j + 1]
            dp[row + j] = down >= right ? down : right
          }
        }
      }
      const ops = []
      let i = 0
      let j = 0
      while (i < n && j < m) {
        if (eq(a[i], b[j])) {
          ops.push({ kind: 'context', aIdx: i, bIdx: j, value: b[j] })
          i += 1
          j += 1
        } else if (dp[(i + 1) * cols + j] >= dp[i * cols + j + 1]) {
          ops.push({ kind: 'del', aIdx: i, value: a[i] })
          i += 1
        } else {
          ops.push({ kind: 'add', bIdx: j, value: b[j] })
          j += 1
        }
      }
      while (i < n) {
        ops.push({ kind: 'del', aIdx: i, value: a[i] })
        i += 1
      }
      while (j < m) {
        ops.push({ kind: 'add', bIdx: j, value: b[j] })
        j += 1
      }
      return ops
    }

    function findUniqueAnchors(a, b, keyFn) {
      const aCount = new Map()
      const bCount = new Map()
      const aPos = new Map()
      const bPos = new Map()
      for (let i = 0; i < a.length; i += 1) {
        const k = keyFn(a[i])
        aCount.set(k, (aCount.get(k) ?? 0) + 1)
        aPos.set(k, i)
      }
      for (let j = 0; j < b.length; j += 1) {
        const k = keyFn(b[j])
        bCount.set(k, (bCount.get(k) ?? 0) + 1)
        bPos.set(k, j)
      }
      const pairs = []
      for (let i = 0; i < a.length; i += 1) {
        const k = keyFn(a[i])
        if (aCount.get(k) === 1 && bCount.get(k) === 1) {
          pairs.push([i, bPos.get(k)])
        }
      }
      if (pairs.length === 0) return []
      const tails = []
      const tailIndices = []
      const prev = new Int32Array(pairs.length).fill(-1)
      for (let idx = 0; idx < pairs.length; idx += 1) {
        const val = pairs[idx][1]
        let lo = 0
        let hi = tails.length
        while (lo < hi) {
          const mid = (lo + hi) >> 1
          if (tails[mid] < val) lo = mid + 1
          else hi = mid
        }
        tails[lo] = val
        tailIndices[lo] = idx
        if (lo > 0) prev[idx] = tailIndices[lo - 1]
      }
      const lis = []
      let cur = tailIndices[tailIndices.length - 1]
      while (cur >= 0) {
        lis.push(pairs[cur])
        cur = prev[cur]
      }
      lis.reverse()
      return lis
    }

    function diffSequence(a, b, eq, keyFn, maxCells = 180_000) {
      let start = 0
      let endA = a.length
      let endB = b.length
      while (start < endA && start < endB && eq(a[start], b[start])) start += 1
      while (endA > start && endB > start && eq(a[endA - 1], b[endB - 1])) {
        endA -= 1
        endB -= 1
      }
      const out = []
      for (let i = 0; i < start; i += 1) {
        out.push({ kind: 'context', aIdx: i, bIdx: i, value: b[i] })
      }
      const midA = a.slice(start, endA)
      const midB = b.slice(start, endB)
      if (midA.length === 0) {
        for (let j = 0; j < midB.length; j += 1) out.push({ kind: 'add', bIdx: start + j, value: midB[j] })
      } else if (midB.length === 0) {
        for (let i = 0; i < midA.length; i += 1) out.push({ kind: 'del', aIdx: start + i, value: midA[i] })
      } else if (midA.length * midB.length <= maxCells) {
        const midOps = lcsExact(midA, midB, eq)
        for (const op of midOps) {
          out.push({
            kind: op.kind,
            ...(op.aIdx !== undefined ? { aIdx: start + op.aIdx } : {}),
            ...(op.bIdx !== undefined ? { bIdx: start + op.bIdx } : {}),
            value: op.value,
          })
        }
      } else {
        const anchors = typeof keyFn === 'function' ? findUniqueAnchors(midA, midB, keyFn) : []
        if (anchors.length === 0) {
          for (let i = 0; i < midA.length; i += 1) out.push({ kind: 'del', aIdx: start + i, value: midA[i] })
          for (let j = 0; j < midB.length; j += 1) out.push({ kind: 'add', bIdx: start + j, value: midB[j] })
        } else {
          let prevA = 0
          let prevB = 0
          for (const [ai, bi] of anchors) {
            const subA = midA.slice(prevA, ai)
            const subB = midB.slice(prevB, bi)
            if (subA.length || subB.length) {
              const subOps = subA.length * subB.length <= maxCells
                ? lcsExact(subA, subB, eq)
                : [
                    ...subA.map((v, idx) => ({ kind: 'del', aIdx: idx, value: v })),
                    ...subB.map((v, idx) => ({ kind: 'add', bIdx: idx, value: v })),
                  ]
              for (const op of subOps) {
                out.push({
                  kind: op.kind,
                  ...(op.aIdx !== undefined ? { aIdx: start + prevA + op.aIdx } : {}),
                  ...(op.bIdx !== undefined ? { bIdx: start + prevB + op.bIdx } : {}),
                  value: op.value,
                })
              }
            }
            out.push({ kind: 'context', aIdx: start + ai, bIdx: start + bi, value: midB[bi] })
            prevA = ai + 1
            prevB = bi + 1
          }
          const tailA = midA.slice(prevA)
          const tailB = midB.slice(prevB)
          if (tailA.length || tailB.length) {
            const tailOps = tailA.length * tailB.length <= maxCells
              ? lcsExact(tailA, tailB, eq)
              : [
                  ...tailA.map((v, idx) => ({ kind: 'del', aIdx: idx, value: v })),
                  ...tailB.map((v, idx) => ({ kind: 'add', bIdx: idx, value: v })),
                ]
            for (const op of tailOps) {
              out.push({
                kind: op.kind,
                ...(op.aIdx !== undefined ? { aIdx: start + prevA + op.aIdx } : {}),
                ...(op.bIdx !== undefined ? { bIdx: start + prevB + op.bIdx } : {}),
                value: op.value,
              })
            }
          }
        }
      }
      for (let k = 0; k < a.length - endA; k += 1) {
        out.push({ kind: 'context', aIdx: endA + k, bIdx: endB + k, value: b[endB + k] })
      }
      return out
    }

    const INLINE_TOKEN_RE = /[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]|[A-Za-z0-9_]+|\s+|[^\sA-Za-z0-9_\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff]+/gu

    function tokenizeInline(str) {
      if (!str) return []
      return str.match(INLINE_TOKEN_RE) ?? [str]
    }

    function computeInlineDiffRuns(oldStr, newStr) {
      const oldText = String(oldStr ?? '')
      const newText = String(newStr ?? '')
      if (oldText === newText) {
        return { runs: oldText ? [{ kind: 'eq', text: oldText }] : [], ratio: 1 }
      }
      if (!oldText) return { runs: [{ kind: 'add', text: newText }], ratio: 0 }
      if (!newText) return { runs: [{ kind: 'del', text: oldText }], ratio: 0 }
      const oldToks = tokenizeInline(oldText)
      const newToks = tokenizeInline(newText)
      const ops = diffSequence(oldToks, newToks, (x, y) => x === y, x => x, 36_000)
      const runs = []
      let eqChars = 0
      for (const op of ops) {
        const kind = op.kind === 'context' ? 'eq' : op.kind
        if (kind === 'eq' && op.value.trim()) eqChars += op.value.length
        const prev = runs[runs.length - 1]
        if (prev && prev.kind === kind) prev.text += op.value
        else runs.push({ kind, text: op.value })
      }
      const denom = Math.max(1, Math.min(oldText.trim().length, newText.trim().length))
      const ratio = eqChars / denom
      if (ratio < 0.35) {
        return {
          runs: [
            { kind: 'del', text: oldText },
            { kind: 'eq', text: ' ' },
            { kind: 'add', text: newText },
          ],
          ratio,
        }
      }
      return { runs, ratio }
    }

    function computeInlineSegments(oldLine, newLine) {
      const { runs, ratio } = computeInlineDiffRuns(oldLine, newLine)
      const oldSegs = []
      const newSegs = []
      const pushSeg = (arr, text, changed) => {
        if (!text) return
        const prev = arr[arr.length - 1]
        if (prev && prev.changed === changed) prev.text += text
        else arr.push({ text, changed })
      }
      for (const r of runs) {
        if (r.kind === 'eq') {
          pushSeg(oldSegs, r.text, false)
          pushSeg(newSegs, r.text, false)
        } else if (r.kind === 'del') {
          pushSeg(oldSegs, r.text, true)
        } else {
          pushSeg(newSegs, r.text, true)
        }
      }
      return { oldSegs, newSegs, ratio }
    }

    function splitLines(text) {
      const norm = String(text ?? '').replace(/\r\n?/g, '\n')
      if (!norm) return []
      return norm.split('\n')
    }

    function computeLineDiff(oldText, newText, contextLines = 3) {
      const oldLines = splitLines(oldText)
      const newLines = splitLines(newText)
      const rawOps = diffSequence(oldLines, newLines, (x, y) => x === y, x => x)
      let oldNo = 1
      let newNo = 1
      let added = 0
      let removed = 0
      const ops = rawOps.map(op => {
        if (op.kind === 'context') {
          return { kind: 'context', oldNo: oldNo++, newNo: newNo++, text: op.value, segs: null }
        }
        if (op.kind === 'del') {
          removed += 1
          return { kind: 'del', oldNo: oldNo++, newNo: undefined, text: op.value, segs: null }
        }
        added += 1
        return { kind: 'add', oldNo: undefined, newNo: newNo++, text: op.value, segs: null }
      })

      let idx = 0
      while (idx < ops.length) {
        if (ops[idx].kind === 'context') {
          idx += 1
          continue
        }
        const delIndices = []
        const addIndices = []
        while (idx < ops.length && ops[idx].kind !== 'context') {
          if (ops[idx].kind === 'del') delIndices.push(idx)
          else addIndices.push(idx)
          idx += 1
        }
        const pairCount = Math.min(delIndices.length, addIndices.length)
        if (pairCount > 0 && delIndices.length <= 24 && addIndices.length <= 24) {
          for (let p = 0; p < pairCount; p += 1) {
            const dOp = ops[delIndices[p]]
            const aOp = ops[addIndices[p]]
            if (!dOp.text.trim() && !aOp.text.trim()) continue
            const inline = computeInlineSegments(dOp.text, aOp.text)
            if (inline.ratio >= 0.25) {
              dOp.segs = inline.oldSegs
              aOp.segs = inline.newSegs
            }
          }
        }
      }

      const changeSpans = []
      let ci = 0
      while (ci < ops.length) {
        if (ops[ci].kind === 'context') {
          ci += 1
          continue
        }
        const start = ci
        while (ci < ops.length && ops[ci].kind !== 'context') ci += 1
        changeSpans.push({ start, end: ci - 1 })
      }

      const hunks = []
      for (const span of changeSpans) {
        const startIdx = Math.max(0, span.start - contextLines)
        const endIdx = Math.min(ops.length - 1, span.end + contextLines)
        const prev = hunks[hunks.length - 1]
        if (prev && startIdx <= prev.endIdx + 3) {
          prev.endIdx = endIdx
        } else {
          hunks.push({ id: `hunk-${hunks.length}`, startIdx, endIdx })
        }
      }

      const finalHunks = hunks.map((hunk, hIdx) => {
        const rows = ops.slice(hunk.startIdx, hunk.endIdx + 1)
        const firstOld = rows.find(r => r.oldNo !== undefined)?.oldNo
        const firstNew = rows.find(r => r.newNo !== undefined)?.newNo
        const oldCount = rows.filter(r => r.oldNo !== undefined).length
        const newCount = rows.filter(r => r.newNo !== undefined).length
        return {
          id: `hunk-${hIdx}`,
          changeIndex: hIdx,
          startIdx: hunk.startIdx,
          endIdx: hunk.endIdx,
          oldStart: firstOld ?? (oldCount === 0 ? 0 : 1),
          oldLines: oldCount,
          newStart: firstNew ?? (newCount === 0 ? 0 : 1),
          newLines: newCount,
          rows,
        }
      })

      return { ops, stats: { added, removed }, hunks: finalHunks, changeSpans }
    }

    function pairSplitRows(rows) {
      const out = []
      let dels = []
      let adds = []
      const flush = () => {
        const len = Math.max(dels.length, adds.length)
        for (let i = 0; i < len; i += 1) {
          out.push({
            left: dels[i] ?? null,
            right: adds[i] ?? null,
          })
        }
        dels = []
        adds = []
      }
      for (const row of rows) {
        if (row.kind === 'del') {
          dels.push({ no: row.oldNo, text: row.text, kind: 'del', segs: row.segs })
        } else if (row.kind === 'add') {
          adds.push({ no: row.newNo, text: row.text, kind: 'add', segs: row.segs })
        } else {
          flush()
          out.push({
            left: { no: row.oldNo, text: row.text, kind: 'context', segs: null },
            right: { no: row.newNo, text: row.text, kind: 'context', segs: null },
          })
        }
      }
      flush()
      return out
    }

    function parseTableRow(line) {
      const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '')
      const cells = []
      let cur = ''
      for (let i = 0; i < trimmed.length; i += 1) {
        if (trimmed[i] === '\\' && trimmed[i + 1] === '|') {
          cur += '|'
          i += 1
        } else if (trimmed[i] === '|') {
          cells.push(cur.trim())
          cur = ''
        } else {
          cur += trimmed[i]
        }
      }
      cells.push(cur.trim())
      return cells
    }

    function isTableSeparator(line) {
      const trimmed = line.trim()
      return /^\|?(?:\s*:?-+:?\s*\|)+\s*:?-+:?\s*\|?$/.test(trimmed) || /^\|?\s*:?-{3,}:?\s*\|?$/.test(trimmed)
    }

    const LIST_ITEM_RE = /^([ \t]*)([-*+]|\d+[.)])[ \t]+(.*)$/
    const HEADING_RE = /^(#{1,6})[ \t]+(.+?)\s*#*$/
    const HR_RE = /^(?:---+|\*\*\*+|___+)\s*$/
    const FENCE_RE = /^(`{3,}|~{3,})([^\n]*)$/

    function parseMarkdownBlocks(md) {
      const lines = splitLines(md)
      const blocks = []
      let i = 0
      while (i < lines.length) {
        const line = lines[i]
        const trimmed = line.trim()
        if (!trimmed) {
          i += 1
          continue
        }
        const fenceMatch = FENCE_RE.exec(trimmed)
        if (fenceMatch) {
          const fenceChar = fenceMatch[1][0]
          const fenceLen = fenceMatch[1].length
          const lang = fenceMatch[2].trim()
          const rawLines = [line]
          const bodyLines = []
          i += 1
          while (i < lines.length) {
            const cur = lines[i]
            rawLines.push(cur)
            const tCur = cur.trim()
            if (tCur.startsWith(fenceChar.repeat(fenceLen)) && tCur.replace(new RegExp(`\\${fenceChar}`, 'g'), '').trim() === '') {
              i += 1
              break
            }
            bodyLines.push(cur)
            i += 1
          }
          const raw = rawLines.join('\n')
          blocks.push({ type: 'code', lang, text: bodyLines.join('\n'), raw })
          continue
        }
        const headMatch = HEADING_RE.exec(trimmed)
        if (headMatch) {
          blocks.push({ type: 'heading', level: headMatch[1].length, text: headMatch[2].trim(), raw: line })
          i += 1
          continue
        }
        if (HR_RE.test(trimmed)) {
          blocks.push({ type: 'hr', text: '', raw: trimmed })
          i += 1
          continue
        }
        if (trimmed.startsWith('>')) {
          const rawLines = []
          const textLines = []
          while (i < lines.length && lines[i].trim().startsWith('>')) {
            rawLines.push(lines[i])
            textLines.push(lines[i].trim().replace(/^>\s?/, ''))
            i += 1
          }
          blocks.push({ type: 'quote', text: textLines.join('\n'), raw: rawLines.join('\n') })
          continue
        }
        if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
          const rawLines = [line, lines[i + 1]]
          const headers = parseTableRow(line)
          const rows = []
          i += 2
          while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
            rawLines.push(lines[i])
            rows.push(parseTableRow(lines[i]))
            i += 1
          }
          blocks.push({ type: 'table', headers, rows, text: rawLines.join('\n'), raw: rawLines.join('\n') })
          continue
        }
        const listMatch = LIST_ITEM_RE.exec(line)
        if (listMatch) {
          const indent = listMatch[1].length
          const marker = listMatch[2]
          const ordered = /^\d/.test(marker)
          const rawLines = [line]
          const textParts = [listMatch[3]]
          i += 1
          while (i < lines.length) {
            const nxt = lines[i]
            const tNxt = nxt.trim()
            if (!tNxt || LIST_ITEM_RE.test(nxt) || HEADING_RE.test(tNxt) || FENCE_RE.test(tNxt) || tNxt.startsWith('>') || HR_RE.test(tNxt)) {
              break
            }
            if (/^[ \t]{2,}/.test(nxt)) {
              rawLines.push(nxt)
              textParts.push(tNxt)
              i += 1
            } else {
              break
            }
          }
          blocks.push({
            type: 'list-item',
            indent: Math.min(3, Math.floor(indent / 2)),
            marker,
            ordered,
            text: textParts.join(' '),
            raw: rawLines.join('\n'),
          })
          continue
        }
        const rawLines = []
        while (i < lines.length) {
          const cur = lines[i]
          const tCur = cur.trim()
          if (!tCur || HEADING_RE.test(tCur) || FENCE_RE.test(tCur) || LIST_ITEM_RE.test(cur) || tCur.startsWith('>') || HR_RE.test(tCur)) {
            break
          }
          if (cur.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) break
          rawLines.push(cur)
          i += 1
        }
        const raw = rawLines.join('\n')
        blocks.push({ type: 'paragraph', text: rawLines.map(l => l.trim()).join(' '), raw })
      }
      return blocks
    }

    const PROSE_TYPES = new Set(['paragraph', 'heading', 'list-item', 'quote'])

    function computeDocumentBlocks(oldMd, newMd) {
      const oldBlocks = parseMarkdownBlocks(oldMd)
      const newBlocks = parseMarkdownBlocks(newMd)
      const ops = diffSequence(
        oldBlocks,
        newBlocks,
        (a, b) => a.type === b.type && a.raw === b.raw,
        b => `${b.type}\0${b.raw}`,
        60_000,
      )
      const items = []
      let i = 0
      while (i < ops.length) {
        if (ops[i].kind === 'context') {
          items.push({ kind: 'eq', block: ops[i].value })
          i += 1
          continue
        }
        const dels = []
        const adds = []
        while (i < ops.length && ops[i].kind !== 'context') {
          if (ops[i].kind === 'del') dels.push(ops[i].value)
          else adds.push(ops[i].value)
          i += 1
        }
        const matchedAdds = new Set()
        const pairs = []
        for (let di = 0; di < dels.length; di += 1) {
          const db = dels[di]
          let bestAi = -1
          let bestScore = 0
          for (let ai = 0; ai < adds.length; ai += 1) {
            if (matchedAdds.has(ai)) continue
            const ab = adds[ai]
            if (db.type !== ab.type) continue
            if (db.type === 'code' || db.type === 'table') {
              bestAi = ai
              bestScore = 1
              break
            }
            if (PROSE_TYPES.has(db.type)) {
              const { ratio } = computeInlineDiffRuns(db.text, ab.text)
              if (ratio >= 0.22 && ratio > bestScore) {
                bestScore = ratio
                bestAi = ai
              }
            }
          }
          if (bestAi >= 0) {
            matchedAdds.add(bestAi)
            pairs.push({ delIdx: di, addIdx: bestAi })
          }
        }
        const pairByDel = new Map(pairs.map(p => [p.delIdx, p.addIdx]))
        let addCursor = 0
        for (let di = 0; di < dels.length; di += 1) {
          const pairedAi = pairByDel.get(di)
          if (pairedAi !== undefined) {
            while (addCursor < pairedAi) {
              if (!matchedAdds.has(addCursor)) items.push({ kind: 'add', block: adds[addCursor] })
              addCursor += 1
            }
            const oldBlock = dels[di]
            const newBlock = adds[pairedAi]
            if (PROSE_TYPES.has(oldBlock.type)) {
              const { runs } = computeInlineDiffRuns(oldBlock.text, newBlock.text)
              items.push({ kind: 'mod', oldBlock, block: newBlock, runs })
            } else if (oldBlock.type === 'code') {
              items.push({ kind: 'mod-code', oldBlock, block: newBlock, codeDiff: computeLineDiff(oldBlock.text, newBlock.text, 2) })
            } else if (oldBlock.type === 'table') {
              items.push({ kind: 'mod-table', oldBlock, block: newBlock })
            } else {
              items.push({ kind: 'del', block: oldBlock })
              items.push({ kind: 'add', block: newBlock })
            }
            addCursor = Math.max(addCursor, pairedAi + 1)
          } else {
            items.push({ kind: 'del', block: dels[di] })
          }
        }
        for (let ai = addCursor; ai < adds.length; ai += 1) {
          if (!matchedAdds.has(ai)) items.push({ kind: 'add', block: adds[ai] })
        }
      }

      const changeGroups = []
      let gi = 0
      while (gi < items.length) {
        if (items[gi].kind === 'eq') {
          gi += 1
          continue
        }
        const groupIdx = changeGroups.length
        const start = gi
        while (gi < items.length && items[gi].kind !== 'eq') {
          items[gi].changeIndex = groupIdx
          gi += 1
        }
        changeGroups.push({ index: groupIdx, start, end: gi - 1 })
      }
      return { items, changeGroups }
    }

    function attachmentStableKey(att) {
      if (!att) return ''
      if (att.kind === 'diff') return `diff:${att.seq ?? ''}:${att.turn ?? ''}`
      return `${att.kind || 'file'}:${att.path || att.callId || att.label || att.id}`
    }

    function computeMetadataDelta(fromRev, toRev, allAnns) {
      const annById = new Map((allAnns ?? []).map(a => [a.id, a]))
      const addressed = (toRev?.addressedAnnotations ?? []).map(ref => {
        const full = annById.get(ref.id)
        return {
          id: ref.id,
          shortId: ref.shortId,
          note: (full?.note || full?.quote || '').trim(),
          annotation: full ?? null,
        }
      })

      const summaryFields = [
        ['conclusion', 'summaryConclusion'],
        ['impact', 'summaryImpact'],
        ['unverified', 'summaryUnverified'],
        ['decisionPrompt', 'summaryDecision'],
      ]
      const summaryChanges = []
      for (const [field, labelKey] of summaryFields) {
        const before = String(fromRev?.summary?.[field] ?? '').trim()
        const after = String(toRev?.summary?.[field] ?? '').trim()
        if (before !== after) {
          summaryChanges.push({
            field,
            labelKey,
            before,
            after,
            runs: computeInlineDiffRuns(before, after).runs,
          })
        }
      }

      const fromDecisions = (fromRev?.sections ?? []).filter(s => s.type === 'decision')
      const toDecisions = (toRev?.sections ?? []).filter(s => s.type === 'decision')
      const fromDecMap = new Map(fromDecisions.map(s => [s.id || s.title, s]))
      const toDecMap = new Map(toDecisions.map(s => [s.id || s.title, s]))
      const decisionChanges = []
      for (const sec of toDecisions) {
        const key = sec.id || sec.title
        const prev = fromDecMap.get(key)
        if (!prev) {
          decisionChanges.push({
            id: key,
            kind: 'added',
            title: sec.title,
            options: (sec.options ?? []).map(o => ({ id: o.id, kind: 'added', title: o.title, recommended: Boolean(o.recommended) })),
          })
          continue
        }
        const prevOptMap = new Map((prev.options ?? []).map(o => [o.id || o.title, o]))
        const nextOptMap = new Map((sec.options ?? []).map(o => [o.id || o.title, o]))
        const optDiffs = []
        for (const opt of sec.options ?? []) {
          const ok = opt.id || opt.title
          const po = prevOptMap.get(ok)
          if (!po) {
            optDiffs.push({ id: ok, kind: 'added', title: opt.title, recommended: Boolean(opt.recommended) })
          } else if (po.title !== opt.title || (po.description || '') !== (opt.description || '') || Boolean(po.recommended) !== Boolean(opt.recommended)) {
            optDiffs.push({
              id: ok,
              kind: 'updated',
              title: opt.title,
              prevTitle: po.title,
              recommended: Boolean(opt.recommended),
              prevRecommended: Boolean(po.recommended),
            })
          }
        }
        for (const po of prev.options ?? []) {
          const ok = po.id || po.title
          if (!nextOptMap.has(ok)) {
            optDiffs.push({ id: ok, kind: 'removed', title: po.title, recommended: Boolean(po.recommended) })
          }
        }
        if (prev.title !== sec.title || (prev.prompt || '') !== (sec.prompt || '') || optDiffs.length > 0) {
          decisionChanges.push({
            id: key,
            kind: 'changed',
            title: sec.title,
            prevTitle: prev.title,
            options: optDiffs,
          })
        }
      }
      for (const prev of fromDecisions) {
        const key = prev.id || prev.title
        if (!toDecMap.has(key)) {
          decisionChanges.push({
            id: key,
            kind: 'removed',
            title: prev.title,
            options: (prev.options ?? []).map(o => ({ id: o.id, kind: 'removed', title: o.title, recommended: Boolean(o.recommended) })),
          })
        }
      }

      const fromAtts = fromRev?.attachments ?? []
      const toAtts = toRev?.attachments ?? []
      const fromAttKeys = new Set(fromAtts.map(attachmentStableKey))
      const toAttKeys = new Set(toAtts.map(attachmentStableKey))
      const attachmentsAdded = toAtts.filter(a => !fromAttKeys.has(attachmentStableKey(a)))
      const attachmentsRemoved = fromAtts.filter(a => !toAttKeys.has(attachmentStableKey(a)))

      const hasAny = addressed.length > 0
        || summaryChanges.length > 0
        || decisionChanges.length > 0
        || attachmentsAdded.length > 0
        || attachmentsRemoved.length > 0
      return {
        hasAny,
        addressed,
        summaryChanges,
        decisionChanges,
        attachmentsAdded,
        attachmentsRemoved,
      }
    }

    function formatUnifiedPatch(title, fromRev, toRev, hunks) {
      const safeTitle = String(title || 'Memorial').replace(/[\r\n]+/g, ' ').trim()
      const lines = [
        `--- ${safeTitle} (v${fromRev?.version ?? '?'})`,
        `+++ ${safeTitle} (v${toRev?.version ?? '?'})`,
      ]
      for (const hunk of hunks ?? []) {
        lines.push(`@@ -${hunk.oldStart},${hunk.oldLines} +${hunk.newStart},${hunk.newLines} @@`)
        for (const row of hunk.rows) {
          const prefix = row.kind === 'add' ? '+' : (row.kind === 'del' ? '-' : ' ')
          lines.push(`${prefix}${row.text}`)
        }
      }
      return `${lines.join('\n')}\n`
    }

    function renderInlineMarkdown(text) {
      const src = String(text ?? '')
      if (!src) return null
      const out = []
      const re = /(`[^`]+`|\*\*[^*]+\*\*|~~[^~]+~~|\*[^*\n]+\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\))/g
      let last = 0
      let m
      let k = 0
      while ((m = re.exec(src)) !== null) {
        if (m.index > last) out.push(src.slice(last, m.index))
        const tok = m[0]
        if (tok.startsWith('`')) {
          out.push(h('code', { key: `ic-${k++}`, className: 'mmd-inline-code' }, tok.slice(1, -1)))
        } else if (tok.startsWith('**')) {
          out.push(h('strong', { key: `ib-${k++}` }, tok.slice(2, -2)))
        } else if (tok.startsWith('~~')) {
          out.push(h('s', { key: `is-${k++}` }, tok.slice(2, -2)))
        } else if (tok.startsWith('*')) {
          out.push(h('em', { key: `ie-${k++}` }, tok.slice(1, -1)))
        } else if (m[2] && m[3]) {
          out.push(h('a', {
            key: `il-${k++}`,
            className: 'mmd-inline-link',
            href: m[3],
            target: '_blank',
            rel: 'noopener noreferrer',
          }, m[2]))
        }
        last = m.index + tok.length
      }
      if (last < src.length) out.push(src.slice(last))
      return out
    }

    function renderDiffRuns(runs) {
      return runs.map((run, idx) => {
        if (run.kind === 'del') return h('del', { key: `d-${idx}`, className: 'mmd-del-span' }, run.text)
        if (run.kind === 'add') return h('ins', { key: `a-${idx}`, className: 'mmd-ins-span' }, run.text)
        return h('span', { key: `e-${idx}` }, renderInlineMarkdown(run.text))
      })
    }

    function renderLineSegments(text, segs, kind) {
      if (!segs || segs.length === 0) return text || '\u00a0'
      const markCls = kind === 'add' ? 'mmd-word-add' : 'mmd-word-del'
      return segs.map((s, idx) => (
        s.changed
          ? h('mark', { key: idx, className: markCls }, s.text)
          : h('span', { key: idx }, s.text)
      ))
    }

    function createDiffViews({ ctx, copyToClipboard, stripLeadingH1 }) {
      const disposeEn = ctx.locale.register(NS_DIFF, 'en', EN)
      const disposeZh = ctx.locale.register(NS_DIFF, 'zh', ZH)

      const copyText = async text => {
        if (typeof copyToClipboard === 'function') return copyToClipboard(text)
        if (typeof writeClipboard === 'function') {
          try { return (await writeClipboard(text)) !== false } catch {}
        }
        return false
      }

      const useDiffT = () => {
        React.useSyncExternalStore(
          fn => ctx.locale.subscribe(fn),
          () => ctx.locale.getSnapshot(),
        )
        return ctx.locale.bind(NS_DIFF)
      }

      const wrapTip = (label, child, side = 'bottom') => (Tooltip
        ? h(Tooltip, { label, side, portal: true, delayMs: 300 }, child)
        : child)

      function renderRenderedTable(block, oldBlock) {
        if (!oldBlock) {
          return h('div', { className: 'mmd-table-wrap' },
            h('table', { className: 'mmd-table' },
              h('thead', null,
                h('tr', null, block.headers.map((hd, hi) => h('th', { key: hi }, renderInlineMarkdown(hd))))),
              h('tbody', null,
                block.rows.map((row, ri) => h('tr', { key: ri },
                  row.map((cell, ci) => h('td', { key: ci }, renderInlineMarkdown(cell))))))))
        }
        const maxCols = Math.max(oldBlock.headers.length, block.headers.length)
        const headCells = []
        for (let ci = 0; ci < maxCols; ci += 1) {
          const oh = oldBlock.headers[ci] ?? ''
          const nh = block.headers[ci] ?? ''
          headCells.push(oh === nh
            ? h('th', { key: ci }, renderInlineMarkdown(nh))
            : h('th', { key: ci, className: 'is-cell-mod' }, renderDiffRuns(computeInlineDiffRuns(oh, nh).runs)))
        }
        const rowOps = diffSequence(
          oldBlock.rows,
          block.rows,
          (r1, r2) => r1.join('\0') === r2.join('\0'),
          r => r.join('\0'),
          8000,
        )
        const tableRows = []
        let rIdx = 0
        while (rIdx < rowOps.length) {
          if (rowOps[rIdx].kind === 'context') {
            tableRows.push({ kind: 'eq', cells: rowOps[rIdx].value })
            rIdx += 1
            continue
          }
          const rDels = []
          const rAdds = []
          while (rIdx < rowOps.length && rowOps[rIdx].kind !== 'context') {
            if (rowOps[rIdx].kind === 'del') rDels.push(rowOps[rIdx].value)
            else rAdds.push(rowOps[rIdx].value)
            rIdx += 1
          }
          const pairN = Math.min(rDels.length, rAdds.length)
          for (let p = 0; p < pairN; p += 1) {
            tableRows.push({ kind: 'mod', oldCells: rDels[p], cells: rAdds[p] })
          }
          for (let p = pairN; p < rDels.length; p += 1) tableRows.push({ kind: 'del', cells: rDels[p] })
          for (let p = pairN; p < rAdds.length; p += 1) tableRows.push({ kind: 'add', cells: rAdds[p] })
        }
        return h('div', { className: 'mmd-table-wrap' },
          h('table', { className: 'mmd-table' },
            h('thead', null, h('tr', null, headCells)),
            h('tbody', null,
              tableRows.map((tr, ri) => {
                if (tr.kind === 'mod') {
                  const cols = Math.max(maxCols, tr.oldCells.length, tr.cells.length)
                  const tds = []
                  for (let ci = 0; ci < cols; ci += 1) {
                    const oc = tr.oldCells[ci] ?? ''
                    const nc = tr.cells[ci] ?? ''
                    tds.push(oc === nc
                      ? h('td', { key: ci }, renderInlineMarkdown(nc))
                      : h('td', { key: ci, className: 'is-cell-mod' }, renderDiffRuns(computeInlineDiffRuns(oc, nc).runs)))
                  }
                  return h('tr', { key: ri, className: 'is-row-mod' }, tds)
                }
                const cols = Math.max(maxCols, tr.cells.length)
                const tds = []
                for (let ci = 0; ci < cols; ci += 1) {
                  tds.push(h('td', { key: ci }, renderInlineMarkdown(tr.cells[ci] ?? '')))
                }
                return h('tr', { key: ri, className: tr.kind === 'add' ? 'is-row-add' : (tr.kind === 'del' ? 'is-row-del' : undefined) }, tds)
              }))))
      }

      function renderProseBlock(item, idx, focused, t) {
        const block = item.block
        const isChanged = item.kind !== 'eq'
        const cls = [
          'mmd-blk',
          item.kind === 'add' ? 'is-add' : '',
          item.kind === 'del' ? 'is-del' : '',
          item.kind === 'mod' || item.kind === 'mod-code' || item.kind === 'mod-table' ? 'is-mod' : '',
          focused ? 'is-focused' : '',
        ].filter(Boolean).join(' ')
        const dataAttrs = isChanged && item.changeIndex !== undefined
          ? { 'data-diff-change': item.changeIndex }
          : {}
        const contentNode = (() => {
          if (item.kind === 'mod') {
            if (block.type === 'heading') {
              const tag = `h${Math.min(6, Math.max(2, block.level))}`
              return h(tag, { className: `mmd-prose-h mmd-prose-h${block.level}` }, renderDiffRuns(item.runs))
            }
            if (block.type === 'quote') {
              return h('blockquote', { className: 'mmd-prose-quote' }, renderDiffRuns(item.runs))
            }
            if (block.type === 'list-item') {
              return h('div', { className: 'mmd-prose-li', style: { paddingLeft: `${block.indent * 18}px` } },
                h('span', { className: 'mmd-prose-bullet', 'aria-hidden': true }, block.ordered ? block.marker : '•'),
                h('span', { className: 'mmd-prose-li-body' }, renderDiffRuns(item.runs)))
            }
            return h('p', { className: 'mmd-prose-p' }, renderDiffRuns(item.runs))
          }
          if (item.kind === 'mod-code') {
            return h('div', { className: 'mmd-code-box' },
              h('div', { className: 'mmd-code-head' }, block.lang || t('codeBlockLabel')),
              h('div', { className: 'mmd-code-diff' },
                item.codeDiff.ops.map((op, oi) => h('div', {
                  key: oi,
                  className: `mmd-code-line is-${op.kind}`,
                },
                h('span', { className: 'mmd-code-sign', 'aria-hidden': true }, op.kind === 'add' ? '+' : (op.kind === 'del' ? '−' : ' ')),
                h('span', { className: 'mmd-code-txt' }, renderLineSegments(op.text, op.segs, op.kind))))))
          }
          if (item.kind === 'mod-table') {
            return renderRenderedTable(block, item.oldBlock)
          }
          if (block.type === 'heading') {
            const tag = `h${Math.min(6, Math.max(2, block.level))}`
            return h(tag, { className: `mmd-prose-h mmd-prose-h${block.level}` }, renderInlineMarkdown(block.text))
          }
          if (block.type === 'quote') {
            return h('blockquote', { className: 'mmd-prose-quote' }, renderInlineMarkdown(block.text))
          }
          if (block.type === 'hr') {
            return h('hr', { className: 'mmd-prose-hr', 'aria-label': t('hrLabel') })
          }
          if (block.type === 'code') {
            return h('div', { className: 'mmd-code-box' },
              block.lang ? h('div', { className: 'mmd-code-head' }, block.lang) : null,
              h('pre', { className: 'mmd-code-pre' }, h('code', null, block.text)))
          }
          if (block.type === 'table') {
            return renderRenderedTable(block, null)
          }
          if (block.type === 'list-item') {
            return h('div', { className: 'mmd-prose-li', style: { paddingLeft: `${block.indent * 18}px` } },
              h('span', { className: 'mmd-prose-bullet', 'aria-hidden': true }, block.ordered ? block.marker : '•'),
              h('span', { className: 'mmd-prose-li-body' }, renderInlineMarkdown(block.text)))
          }
          return h('p', { className: 'mmd-prose-p' }, renderInlineMarkdown(block.text))
        })()
        return h('div', { key: `blk-${idx}`, className: cls, ...dataAttrs }, contentNode)
      }

      function SplitSyncedColumns({ chunks, fromLabel, toLabel, activeChangeIdx, onExpandGap, t }) {
        const leftRef = React.useRef(null)
        const rightRef = React.useRef(null)
        const offsetsRef = React.useRef({ left: 0, right: 0 })

        const handleScroll = side => e => {
          const other = side === 'left' ? rightRef.current : leftRef.current
          if (!other) return
          const val = e.currentTarget.scrollLeft
          if (offsetsRef.current[side] === val) return
          offsetsRef.current[side] = val
          other.scrollLeft = val
          offsetsRef.current[side === 'left' ? 'right' : 'left'] = other.scrollLeft
        }

        const renderSide = side => h('div', {
          ref: side === 'left' ? leftRef : rightRef,
          className: `mmd-split-col is-${side}`,
          'data-diff-side': side,
          onScroll: handleScroll(side),
        },
        h('div', { className: 'mmd-split-subhead' }, side === 'left' ? fromLabel : toLabel),
        chunks.map(chunk => {
          if (chunk.type === 'gap') {
            return h('button', {
              key: `${side}-${chunk.id}`,
              type: 'button',
              className: 'mmd-gap-btn is-split-gap',
              onClick: () => onExpandGap(chunk.id),
            }, side === 'left' ? `⋯ ${tf(t, 'expandLines', { n: chunk.count })}` : '\u00a0')
          }
          const isFocused = chunk.changeIndex !== undefined && chunk.changeIndex === activeChangeIdx
          return h('div', {
            key: `${side}-${chunk.id}`,
            className: `mmd-split-group${isFocused ? ' is-focused' : ''}`,
            ...(side === 'left' && chunk.changeIndex !== undefined ? { 'data-diff-change': chunk.changeIndex } : {}),
          },
          chunk.pairs.map((pair, pi) => {
            const cell = side === 'left' ? pair.left : pair.right
            const kindCls = cell ? `is-${cell.kind}` : 'is-empty'
            return h('div', { key: pi, className: `mmd-side-line ${kindCls}` },
              h('span', { className: 'mmd-ln' }, cell?.no ?? ''),
              h('span', { className: 'mmd-line-txt' }, cell ? renderLineSegments(cell.text, cell.segs, cell.kind) : '\u00a0'))
          }))
        }))

        return h('div', { className: 'mmd-split-cols' }, renderSide('left'), renderSide('right'))
      }

      function MemorialDiffView({
        memorial,
        fromVersion,
        toVersion,
        paperMaxWidth,
        isConvView,
        shellWidth,
        onChangePair,
        onExit,
        onRestoreVersion,
        onJumpAnnotation,
        onToast,
      }) {
        const t = useDiffT()
        const tabsId = React.useId()
        const rootRef = React.useRef(null)
        const scrollRef = React.useRef(null)
        const [containerWidth, setContainerWidth] = React.useState(shellWidth || 960)
        const [viewMode, setViewMode] = React.useState('rendered')
        const [changesOnly, setChangesOnly] = React.useState(true)
        const [wrapLines, setWrapLines] = React.useState(true)
        const [fromMenuOpen, setFromMenuOpen] = React.useState(false)
        const [toMenuOpen, setToMenuOpen] = React.useState(false)
        const [expandedLineGaps, setExpandedLineGaps] = React.useState(() => new Set())
        const [expandedBlockGaps, setExpandedBlockGaps] = React.useState(() => new Set())
        const [activeChangeIdx, setActiveChangeIdx] = React.useState(0)
        const [hasNavigated, setHasNavigated] = React.useState(false)
        const [copied, setCopied] = React.useState(false)
        const [confirmRestore, setConfirmRestore] = React.useState(false)
        const [restoring, setRestoring] = React.useState(false)
        const copyTimerRef = React.useRef(null)

        React.useEffect(() => {
          const el = rootRef.current
          if (!el) return undefined
          const measure = () => {
            const w = Math.round(el.clientWidth)
            if (w > 0) setContainerWidth(prev => (Math.abs(prev - w) >= 4 ? w : prev))
          }
          measure()
          if (typeof ResizeObserver === 'function') {
            const ro = new ResizeObserver(measure)
            ro.observe(el)
            return () => ro.disconnect()
          }
          return undefined
        }, [])

        React.useEffect(() => {
          setExpandedLineGaps(new Set())
          setExpandedBlockGaps(new Set())
          setActiveChangeIdx(0)
          setHasNavigated(false)
        }, [memorial.id, fromVersion, toVersion])

        React.useEffect(() => () => {
          if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
        }, [])

        const revisions = memorial.revisions ?? []
        const fromRev = revisions.find(r => r.version === fromVersion) ?? revisions[0]
        const toRev = revisions.find(r => r.version === toVersion) ?? revisions[revisions.length - 1]
        const sameVersion = fromRev?.version === toRev?.version

        const fromMd = React.useMemo(
          () => stripLeadingH1(fromRev?.body || fromRev?.summary?.conclusion || '', memorial.title),
          [fromRev?.body, fromRev?.summary?.conclusion, memorial.title],
        )
        const toMd = React.useMemo(
          () => stripLeadingH1(toRev?.body || toRev?.summary?.conclusion || '', memorial.title),
          [toRev?.body, toRev?.summary?.conclusion, memorial.title],
        )

        const lineDiff = React.useMemo(
          () => (sameVersion ? { ops: [], stats: { added: 0, removed: 0 }, hunks: [], changeSpans: [] } : computeLineDiff(fromMd, toMd, 3)),
          [sameVersion, fromMd, toMd],
        )
        const docDiff = React.useMemo(
          () => (sameVersion ? { items: [], changeGroups: [] } : computeDocumentBlocks(fromMd, toMd)),
          [sameVersion, fromMd, toMd],
        )
        const metaDelta = React.useMemo(
          () => (sameVersion ? { hasAny: false, addressed: [], summaryChanges: [], decisionChanges: [], attachmentsAdded: [], attachmentsRemoved: [] } : computeMetadataDelta(fromRev, toRev, memorial.annotations)),
          [sameVersion, fromRev, toRev, memorial.annotations],
        )

        const canSplit = containerWidth >= 680
        const effectiveMode = viewMode === 'split' && !canSplit ? 'unified' : viewMode
        const changeTotal = effectiveMode === 'rendered' ? docDiff.changeGroups.length : lineDiff.hunks.length

        React.useEffect(() => {
          setActiveChangeIdx(prev => (changeTotal === 0 ? 0 : Math.min(prev, changeTotal - 1)))
          setHasNavigated(false)
        }, [changeTotal, effectiveMode])

        const focusedChangeIdx = hasNavigated ? activeChangeIdx : -1

        const jumpToChange = delta => {
          if (changeTotal <= 0) return
          const next = hasNavigated
            ? (activeChangeIdx + delta + changeTotal) % changeTotal
            : (delta < 0 ? changeTotal - 1 : 0)
          setHasNavigated(true)
          setActiveChangeIdx(next)
          const container = scrollRef.current ?? rootRef.current
          const target = container?.querySelector?.(`[data-diff-change="${next}"]`)
          if (target && typeof target.scrollIntoView === 'function') {
            const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches
            target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'center' })
          }
        }

        const handleCopyDiff = async () => {
          const text = formatUnifiedPatch(memorial.title, fromRev, toRev, lineDiff.hunks)
          const ok = await copyText(text)
          if (ok) {
            setCopied(true)
            onToast?.(t('diffCopiedToast'), 'success')
            if (copyTimerRef.current) clearTimeout(copyTimerRef.current)
            copyTimerRef.current = setTimeout(() => setCopied(false), 1200)
          } else {
            onToast?.(t('copyFailed'))
          }
        }

        const revMenuLabel = rev => {
          const parts = [`v${rev.version}`, authorText(rev.author, t)]
          const rel = formatDiffRelTime(rev.capturedAt, t)
          if (rel) parts.push(rel)
          return parts.join(' · ')
        }

        const revButtonParts = rev => {
          const base = `v${rev?.version ?? '?'} · ${authorText(rev?.author, t)}`
          const rel = formatDiffRelTime(rev?.capturedAt, t)
          return rel
            ? [h('span', { key: 'b', className: 'mmd-ver-txt', title: base }, base), h('span', { key: 't', className: 'mmd-ver-rel mmd-hide-xs' }, `· ${rel}`)]
            : [h('span', { key: 'b', className: 'mmd-ver-txt', title: base }, base)]
        }

        const revItems = React.useMemo(
          () => revisions.toReversed().map(r => ({ id: String(r.version), label: revMenuLabel(r) })),
          [revisions, t],
        )

        const modeTabs = React.useMemo(() => {
          const base = [
            { id: `${tabsId}-rendered`, panelId: `${tabsId}-panel`, value: 'rendered', label: t('modeRendered') },
            { id: `${tabsId}-unified`, panelId: `${tabsId}-panel`, value: 'unified', label: t('modeUnified') },
          ]
          if (canSplit) {
            base.push({ id: `${tabsId}-split`, panelId: `${tabsId}-panel`, value: 'split', label: t('modeSplit') })
          }
          return base
        }, [tabsId, canSplit, t])

        const expandLineGap = gapId => {
          setExpandedLineGaps(prev => {
            const next = new Set(prev)
            next.add(gapId)
            return next
          })
        }

        const expandBlockGap = gapId => {
          setExpandedBlockGaps(prev => {
            const next = new Set(prev)
            next.add(gapId)
            return next
          })
        }

        const lineChunks = React.useMemo(() => {
          if (sameVersion || lineDiff.ops.length === 0) return []
          if (!changesOnly || lineDiff.hunks.length === 0) {
            if (lineDiff.hunks.length === 0) {
              return [{ type: 'rows', id: 'all', rows: lineDiff.ops, pairs: pairSplitRows(lineDiff.ops) }]
            }
            const out = []
            let cursor = 0
            for (const hunk of lineDiff.hunks) {
              if (hunk.startIdx > cursor) {
                const slice = lineDiff.ops.slice(cursor, hunk.startIdx)
                out.push({ type: 'rows', id: `ctx-${cursor}`, rows: slice, pairs: pairSplitRows(slice) })
              }
              out.push({
                type: 'rows',
                id: hunk.id,
                changeIndex: hunk.changeIndex,
                rows: hunk.rows,
                pairs: pairSplitRows(hunk.rows),
              })
              cursor = hunk.endIdx + 1
            }
            if (cursor < lineDiff.ops.length) {
              const tail = lineDiff.ops.slice(cursor)
              out.push({ type: 'rows', id: `ctx-${cursor}`, rows: tail, pairs: pairSplitRows(tail) })
            }
            return out
          }
          const out = []
          let cursor = 0
          for (const hunk of lineDiff.hunks) {
            if (hunk.startIdx > cursor) {
              const gapId = `lgap-${cursor}-${hunk.startIdx}`
              const slice = lineDiff.ops.slice(cursor, hunk.startIdx)
              if (expandedLineGaps.has(gapId) || slice.length <= 2) {
                out.push({ type: 'rows', id: gapId, rows: slice, pairs: pairSplitRows(slice) })
              } else {
                out.push({ type: 'gap', id: gapId, count: slice.length })
              }
            }
            out.push({
              type: 'rows',
              id: hunk.id,
              changeIndex: hunk.changeIndex,
              rows: hunk.rows,
              pairs: pairSplitRows(hunk.rows),
            })
            cursor = hunk.endIdx + 1
          }
          if (cursor < lineDiff.ops.length) {
            const gapId = `lgap-${cursor}-${lineDiff.ops.length}`
            const tail = lineDiff.ops.slice(cursor)
            if (expandedLineGaps.has(gapId) || tail.length <= 2) {
              out.push({ type: 'rows', id: gapId, rows: tail, pairs: pairSplitRows(tail) })
            } else {
              out.push({ type: 'gap', id: gapId, count: tail.length })
            }
          }
          return out
        }, [sameVersion, lineDiff, changesOnly, expandedLineGaps])

        const renderedItems = React.useMemo(() => {
          if (sameVersion) return []
          const items = docDiff.items
          if (!changesOnly || docDiff.changeGroups.length === 0) {
            return items.map((item, idx) => ({ type: 'block', item, idx }))
          }
          const keep = new Uint8Array(items.length)
          for (const grp of docDiff.changeGroups) {
            const lo = Math.max(0, grp.start - 1)
            const hi = Math.min(items.length - 1, grp.end + 1)
            for (let k = lo; k <= hi; k += 1) keep[k] = 1
          }
          const out = []
          let i = 0
          while (i < items.length) {
            if (keep[i]) {
              out.push({ type: 'block', item: items[i], idx: i })
              i += 1
              continue
            }
            const start = i
            while (i < items.length && !keep[i]) i += 1
            const count = i - start
            const gapId = `bgap-${start}-${i}`
            if (count <= 1 || expandedBlockGaps.has(gapId)) {
              for (let k = start; k < i; k += 1) out.push({ type: 'block', item: items[k], idx: k })
            } else {
              out.push({ type: 'gap', id: gapId, count })
            }
          }
          return out
        }, [sameVersion, docDiff, changesOnly, expandedBlockGaps])

        const latestRev = revisions[revisions.length - 1]
        const prevRev = revisions.length >= 2 ? revisions[revisions.length - 2] : latestRev
        const paperStyle = paperMaxWidth === 'full' ? undefined : { maxWidth: `${paperMaxWidth}px` }
        const codeStyle = effectiveMode === 'split'
          ? undefined
          : (paperMaxWidth === 'full' ? undefined : { maxWidth: `${Math.max(paperMaxWidth, 980)}px` })

        const renderMetadataStrip = () => {
          if (!metaDelta.hasAny) return null
          return h('section', { className: 'mmd-meta-card', style: effectiveMode === 'rendered' ? paperStyle : codeStyle, 'aria-label': t('metaTitle') },
            h('div', { className: 'mmd-meta-head' },
              h('span', { className: 'mmd-meta-title' }, t('metaTitle')),
              metaDelta.addressed.length > 0 ? h('div', { className: 'mmd-meta-chips' },
                h('span', { className: 'mmd-meta-lbl' }, t('addressedTitle')),
                metaDelta.addressed.map(item => (
                  item.annotation && typeof onJumpAnnotation === 'function'
                    ? h('button', {
                      key: item.id,
                      type: 'button',
                      className: 'mmd-ann-chip is-clickable',
                      title: item.note || item.shortId,
                      onClick: () => onJumpAnnotation(item.annotation),
                    }, item.shortId)
                    : h('span', { key: item.id, className: 'mmd-ann-chip', title: item.note || item.shortId }, item.shortId)
                ))) : null),
            metaDelta.summaryChanges.length > 0 ? h('div', { className: 'mmd-meta-list' },
              metaDelta.summaryChanges.map(sc => h('div', { key: sc.field, className: 'mmd-meta-row' },
                h('span', { className: 'mmd-meta-key' }, t(sc.labelKey)),
                h('span', { className: 'mmd-meta-val' },
                  sc.before || sc.after ? renderDiffRuns(sc.runs) : t('emptyField'))))) : null,
            metaDelta.decisionChanges.length > 0 ? h('div', { className: 'mmd-meta-block' },
              h('span', { className: 'mmd-meta-lbl' }, t('decisionsTitle')),
              h('div', { className: 'mmd-dec-list' },
                metaDelta.decisionChanges.map(dc => h('div', { key: dc.id, className: `mmd-dec-item is-${dc.kind}` },
                  h('div', { className: 'mmd-dec-head' },
                    h(Tag, { tone: dc.kind === 'added' ? 'success' : (dc.kind === 'removed' ? 'danger' : 'neutral') },
                      dc.kind === 'added' ? t('decisionAdded') : (dc.kind === 'removed' ? t('decisionRemoved') : t('decisionChanged'))),
                    h('span', { className: 'mmd-dec-title' }, !dc.title || String(dc.title).trim().toLowerCase() === 'options' ? t('decisionOptionsTitle') : dc.title)),
                  dc.options.length > 0 ? h('div', { className: 'mmd-dec-opts' },
                    dc.options.map(opt => h('div', {
                      key: opt.id,
                      className: `mmd-opt-chip is-${opt.kind}`,
                    },
                    h('span', { className: 'mmd-opt-sign', 'aria-hidden': true }, opt.kind === 'added' ? '+' : (opt.kind === 'removed' ? '−' : '~')),
                    h('span', { className: 'mmd-opt-body' }, opt.title),
                    opt.recommended ? h('span', { className: 'mmd-opt-rec' }, t('optionRecommended')) : null))) : null)))) : null,
            (metaDelta.attachmentsAdded.length > 0 || metaDelta.attachmentsRemoved.length > 0) ? h('div', { className: 'mmd-meta-block' },
              h('span', { className: 'mmd-meta-lbl' }, t('attachmentsTitle')),
              h('div', { className: 'mmd-att-chips' },
                metaDelta.attachmentsAdded.map(att => h('span', { key: `add-${att.id}`, className: 'mmd-att-chip is-add', title: att.path || att.label }, `+ ${att.label}`)),
                metaDelta.attachmentsRemoved.map(att => h('span', { key: `rem-${att.id}`, className: 'mmd-att-chip is-del', title: att.path || att.label }, `− ${att.label}`)))) : null)
        }

        const hasBodyChanges = lineDiff.stats.added > 0 || lineDiff.stats.removed > 0
        const fromSubLabel = tf(t, 'colFrom', { v: fromRev?.version ?? fromVersion })
        const toSubLabel = tf(t, 'colTo', { v: toRev?.version ?? toVersion })

        return h('div', {
          ref: rootRef,
          className: `mmd-root${isConvView ? ' is-conv' : ''}`,
          role: 'region',
          'aria-label': t('diffRegionLabel'),
        },
        h('div', { className: 'mmd-bar' },
          h('div', { className: 'mmd-bar-row' },
            h('div', { className: 'mmd-pair-grp' },
              h(Menu, {
                open: fromMenuOpen,
                onClose: () => setFromMenuOpen(false),
                portal: true,
                dense: true,
                selectedId: String(fromVersion),
                anchor: h(Button, {
                  size: 'sm',
                  variant: 'outline',
                  className: 'mmd-ver-btn',
                  'aria-label': t('baseVersionLabel'),
                  onClick: () => setFromMenuOpen(v => !v),
                },
                ...revButtonParts(fromRev),
                h(IconChevronDownOutlineRegular, { size: 12 })),
                items: revItems,
                onSelect: id => {
                  setFromMenuOpen(false)
                  const v = Number.parseInt(id, 10)
                  if (Number.isInteger(v)) onChangePair(v, toVersion)
                },
              }),
              wrapTip(t('swapVersions'), h(Button, {
                size: 'sm',
                variant: 'ghost',
                disabled: sameVersion,
                'aria-label': t('swapVersions'),
                icon: h(IconSwap, { size: 14 }),
                onClick: () => onChangePair(toVersion, fromVersion),
              })),
              h(Menu, {
                open: toMenuOpen,
                onClose: () => setToMenuOpen(false),
                portal: true,
                dense: true,
                selectedId: String(toVersion),
                anchor: h(Button, {
                  size: 'sm',
                  variant: 'outline',
                  className: 'mmd-ver-btn',
                  'aria-label': t('targetVersionLabel'),
                  onClick: () => setToMenuOpen(v => !v),
                },
                ...revButtonParts(toRev),
                h(IconChevronDownOutlineRegular, { size: 12 })),
                items: revItems,
                onSelect: id => {
                  setToMenuOpen(false)
                  const v = Number.parseInt(id, 10)
                  if (Number.isInteger(v)) onChangePair(fromVersion, v)
                },
              }),
              !sameVersion ? h('span', { className: 'mmd-stats', 'aria-live': 'polite' },
                h('span', { className: 'mmd-stat-add' }, tf(t, 'statsAdded', { n: lineDiff.stats.added })),
                h('span', { className: 'mmd-stat-del' }, tf(t, 'statsRemoved', { n: lineDiff.stats.removed }))) : null),
            h('div', { className: 'mmd-bar-acts' },
              !sameVersion && changeTotal > 0 ? h('div', { className: 'mmd-nav-grp' },
                h('span', { className: 'mmd-nav-cnt' }, tf(t, 'changeCounter', { cur: activeChangeIdx + 1, total: changeTotal })),
                wrapTip(t('prevChange'), h(Button, {
                  size: 'sm',
                  variant: 'ghost',
                  'aria-label': t('prevChange'),
                  icon: h(IconChevronUpOutlineRegular, { size: 14 }),
                  onClick: () => jumpToChange(-1),
                })),
                wrapTip(t('nextChange'), h(Button, {
                  size: 'sm',
                  variant: 'ghost',
                  'aria-label': t('nextChange'),
                  icon: h(IconChevronDownOutlineRegular, { size: 14 }),
                  onClick: () => jumpToChange(1),
                }))) : null,
              !sameVersion ? wrapTip(copied ? t('copiedDiff') : t('copyDiff'), h(Button, {
                size: 'sm',
                variant: 'ghost',
                disabled: !hasBodyChanges,
                'aria-label': t('copyDiff'),
                icon: h(copied ? IconCheckOutlineRegular : IconCopyOutlineRegular, { size: 14 }),
                onClick: () => void handleCopyDiff(),
              }, h('span', { className: 'mmd-hide-xs' }, copied ? t('copiedDiff') : t('copyDiff')))) : null,
              !sameVersion && onRestoreVersion && !memorial.frozen && fromVersion < memorial.currentVersion ? h(Button, {
                size: 'sm',
                variant: 'outline',
                disabled: restoring,
                icon: h(IconRefreshOutlineRegular, { size: 14 }),
                onClick: () => setConfirmRestore(true),
              }, h('span', { className: 'mmd-hide-xs' }, tf(t, 'restoreVersion', { v: fromVersion }))) : null,
              h(Button, {
                size: 'sm',
                variant: 'primary',
                icon: h(IconEyeOutlineRegular, { size: 14 }),
                onClick: () => onExit(toVersion),
              }, tf(t, 'readVersion', { v: toVersion })))),

          !sameVersion ? h('div', { className: 'mmd-bar-row mmd-bar-sub' },
            h(SegmentedTabs, {
              size: 'sm',
              label: t('viewModeLabel'),
              value: effectiveMode,
              items: modeTabs,
              onChange: setViewMode,
            }),
            h('div', { className: 'mmd-bar-toggles' },
              h('div', { className: 'mmd-toggle-grp', role: 'group', 'aria-label': t('scopeLabel') },
                h('button', {
                  type: 'button',
                  className: `mmd-seg-btn${changesOnly ? ' is-active' : ''}`,
                  'aria-pressed': changesOnly,
                  onClick: () => setChangesOnly(true),
                }, h(IconFlatListOutlineRegular, { size: 13 }), h('span', null, t('changesOnly'))),
                h('button', {
                  type: 'button',
                  className: `mmd-seg-btn${!changesOnly ? ' is-active' : ''}`,
                  'aria-pressed': !changesOnly,
                  onClick: () => setChangesOnly(false),
                }, h('span', null, t('fullText')))),
              effectiveMode !== 'rendered' ? h(Button, {
                size: 'sm',
                variant: wrapLines ? 'outline' : 'ghost',
                'aria-pressed': wrapLines,
                icon: h(IconWrapLinesOutlineRegular, { size: 14 }),
                onClick: () => setWrapLines(v => !v),
              }, t('wrapLines')) : null)) : null),

        h('div', {
          ref: scrollRef,
          id: `${tabsId}-panel`,
          role: 'tabpanel',
          'aria-labelledby': `${tabsId}-${effectiveMode}`,
          className: `mmd-scroll${isConvView ? ' is-conv' : ''}`,
        },
        sameVersion
          ? h('div', { className: 'mmd-empty' },
              h('div', { className: 'mmd-empty-ico', 'aria-hidden': true }, h(IconFilesDiffOutlineRegular, { size: 28 })),
              h('h3', { className: 'mmd-empty-title' }, tf(t, 'sameVersionTitle', { v: fromVersion })),
              h('p', { className: 'mmd-empty-desc' }, t('sameVersionDesc')),
              prevRev && latestRev && prevRev.version !== latestRev.version ? h(Button, {
                size: 'sm',
                variant: 'primary',
                icon: h(IconRefreshOutlineRegular, { size: 13 }),
                onClick: () => onChangePair(prevRev.version, latestRev.version),
              }, tf(t, 'compareLatestPair', { from: prevRev.version, to: latestRev.version })) : null)
          : h('div', { className: 'mmd-content' },
              renderMetadataStrip(),
              !hasBodyChanges
                ? h('div', { className: 'mmd-unchanged-banner', style: paperStyle, role: 'status' },
                    h(IconCheckOutlineRegular, { size: 15 }),
                    h('span', null, metaDelta.hasAny
                      ? tf(t, 'noBodyChanges', { from: fromVersion, to: toVersion })
                      : t('noAnyChanges')))
                : (effectiveMode === 'rendered'
                  ? h('article', { className: 'mmd-prose-paper', style: paperStyle },
                      h('header', { className: 'mmd-prose-head' },
                        h('h1', { className: 'mmd-prose-title' }, memorial.title),
                        h('div', { className: 'mmd-prose-legend' },
                          h('span', { className: 'mmd-leg-chip is-add' }, t('blockAdded')),
                          h('span', { className: 'mmd-leg-chip is-del' }, t('blockRemoved')),
                          h('span', { className: 'mmd-leg-chip is-mod' }, t('blockModified')))),
                      h('div', { className: 'mmd-prose-flow' },
                        renderedItems.map(entry => (
                          entry.type === 'gap'
                            ? h('button', {
                              key: entry.id,
                              type: 'button',
                              className: 'mmd-gap-btn is-prose',
                              onClick: () => expandBlockGap(entry.id),
                            }, `⋯ ${tf(t, 'expandBlocks', { n: entry.count })}`)
                            : renderProseBlock(entry.item, entry.idx, entry.item.changeIndex !== undefined && entry.item.changeIndex === focusedChangeIdx, t)
                        ))))
                  : (effectiveMode === 'unified'
                    ? h('div', {
                      className: `mmd-code-surface is-unified${wrapLines ? ' is-wrap' : ''}`,
                      style: codeStyle,
                    },
                    h('div', { className: 'mmd-code-surface-head' },
                      h(IconCodeOutlineRegular, { size: 13 }),
                      h('span', { className: 'mmd-ellip' }, `${memorial.title} · v${fromVersion} → v${toVersion}`)),
                    h('div', { className: 'mmd-unified-body' },
                      lineChunks.map(chunk => {
                        if (chunk.type === 'gap') {
                          return h('button', {
                            key: chunk.id,
                            type: 'button',
                            className: 'mmd-gap-btn',
                            onClick: () => expandLineGap(chunk.id),
                          }, `⋯ ${tf(t, 'expandLines', { n: chunk.count })}`)
                        }
                        const isFocused = chunk.changeIndex !== undefined && chunk.changeIndex === focusedChangeIdx
                        return h('div', {
                          key: chunk.id,
                          className: `mmd-hunk-group${isFocused ? ' is-focused' : ''}`,
                          ...(chunk.changeIndex !== undefined ? { 'data-diff-change': chunk.changeIndex } : {}),
                        },
                        chunk.rows.map((row, ri) => h('div', {
                          key: ri,
                          className: `mmd-line is-${row.kind}`,
                        },
                        h('span', { className: 'mmd-ln' }, row.oldNo ?? ''),
                        h('span', { className: 'mmd-ln' }, row.newNo ?? ''),
                        h('span', { className: 'mmd-sign' }, row.kind === 'add' ? '+' : (row.kind === 'del' ? '−' : ' ')),
                        h('span', { className: 'mmd-line-txt' }, renderLineSegments(row.text, row.segs, row.kind)))))
                      })))
                    : h('div', {
                      className: `mmd-code-surface is-split${wrapLines ? ' is-wrap' : ''}`,
                    },
                    h('div', { className: 'mmd-code-surface-head' },
                      h(IconCompareSplitOutlineRegular, { size: 13 }),
                      h('span', { className: 'mmd-ellip' }, `${memorial.title} · v${fromVersion} → v${toVersion}`)),
                    !wrapLines
                      ? h(SplitSyncedColumns, {
                        chunks: lineChunks,
                        fromLabel: fromSubLabel,
                        toLabel: toSubLabel,
                        activeChangeIdx: focusedChangeIdx,
                        onExpandGap: expandLineGap,
                        t,
                      })
                      : h('div', { className: 'mmd-split-wrapped' },
                        h('div', { className: 'mmd-split-head-row' },
                          h('div', { className: 'mmd-split-subhead' }, fromSubLabel),
                          h('div', { className: 'mmd-split-subhead is-right' }, toSubLabel)),
                        lineChunks.map(chunk => {
                          if (chunk.type === 'gap') {
                            return h('button', {
                              key: chunk.id,
                              type: 'button',
                              className: 'mmd-gap-btn',
                              onClick: () => expandLineGap(chunk.id),
                            }, `⋯ ${tf(t, 'expandLines', { n: chunk.count })}`)
                          }
                          const isFocused = chunk.changeIndex !== undefined && chunk.changeIndex === focusedChangeIdx
                          return h('div', {
                            key: chunk.id,
                            className: `mmd-hunk-group${isFocused ? ' is-focused' : ''}`,
                            ...(chunk.changeIndex !== undefined ? { 'data-diff-change': chunk.changeIndex } : {}),
                          },
                          chunk.pairs.map((pair, pi) => h('div', { key: pi, className: 'mmd-split-row' },
                            h('div', { className: `mmd-split-cell ${pair.left ? `is-${pair.left.kind}` : 'is-empty'}` },
                              h('span', { className: 'mmd-ln' }, pair.left?.no ?? ''),
                              h('span', { className: 'mmd-line-txt' }, pair.left ? renderLineSegments(pair.left.text, pair.left.segs, pair.left.kind) : '\u00a0')),
                            h('div', { className: `mmd-split-cell is-right ${pair.right ? `is-${pair.right.kind}` : 'is-empty'}` },
                              h('span', { className: 'mmd-ln' }, pair.right?.no ?? ''),
                              h('span', { className: 'mmd-line-txt' }, pair.right ? renderLineSegments(pair.right.text, pair.right.segs, pair.right.kind) : '\u00a0')))))
                        }))))))),
          confirmRestore && Modal ? h(Modal, {
            open: true,
            tone: 'warning',
            title: tf(t, 'restoreConfirmTitle', { v: fromVersion }),
            description: tf(t, 'restoreConfirmDesc', { v: fromVersion, next: memorial.currentVersion + 1 }),
            closeLabel: t('cancel'),
            onClose: () => { if (!restoring) setConfirmRestore(false) },
            footer: h(React.Fragment, null,
              h(Button, { size: 'sm', variant: 'outline', disabled: restoring, onClick: () => setConfirmRestore(false) }, t('cancel')),
              h(Button, {
                size: 'sm',
                variant: 'primary',
                disabled: restoring,
                onClick: async () => {
                  setRestoring(true)
                  try {
                    await onRestoreVersion(fromVersion)
                    setConfirmRestore(false)
                  } finally {
                    setRestoring(false)
                  }
                },
              }, tf(t, 'restoreConfirmBtn', { v: fromVersion }))),
          }) : null)
      }

      return {
        MemorialDiffView,
        dispose() {
          disposeEn?.()
          disposeZh?.()
        },
      }
    }

    return {
      createDiffViews,
      _internal: {
        computeLineDiff,
        computeInlineSegments,
        computeDocumentBlocks,
        computeMetadataDelta,
        formatUnifiedPatch,
      },
    }
  },
  meta: () => ({
    stylesheets: {
      'client.diff.css': {
        text: () => `
.mmd-root{container:mmd-root / inline-size;display:flex;flex-direction:column;flex:1 1 auto;min-height:0;min-width:0;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary)}
.mmd-root.is-conv{flex:1 0 auto;min-height:auto}
.mmd-ellip{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}

.mmd-bar{flex:none;display:flex;flex-direction:column;gap:8px;padding:10px 18px;border-bottom:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1)}
.mmd-bar-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;min-width:0}
.mmd-bar-sub{padding-top:2px}
.mmd-pair-grp{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}
.mmd-ver-btn{max-width:260px}
.mmd-ver-txt{min-width:0;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.mmd-ver-rel{flex:none;color:var(--dsw-alias-label-tertiary);font-size:11.5px;white-space:nowrap}
.mmd-stats{display:inline-flex;align-items:center;gap:6px;padding:3px 9px;border-radius:999px;border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-base);font:600 12px/1.2 var(--dsw-font-markdown-code-block-font-family,ui-monospace,SFMono-Regular,Menlo,monospace);font-variant-numeric:tabular-nums;white-space:nowrap}
.mmd-stat-add{color:var(--dsw-alias-file-diff-added-marker)}
.mmd-stat-del{color:var(--dsw-alias-file-diff-deleted-marker)}
.mmd-bar-acts{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap}
.mmd-nav-grp{display:inline-flex;align-items:center;gap:2px;padding:2px 4px;border:.5px solid var(--dsw-alias-border-l1);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base)}
.mmd-nav-cnt{padding:0 6px;font-size:12px;font-variant-numeric:tabular-nums;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.mmd-bar-toggles{display:inline-flex;align-items:center;gap:8px;flex-wrap:wrap}
.mmd-toggle-grp{display:inline-flex;align-items:center;gap:2px;padding:2px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base)}
.mmd-seg-btn{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 9px;border:.5px solid transparent;border-radius:var(--dsw-radius-xs,6px);background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:12px;font-weight:500;white-space:nowrap;cursor:pointer;transition:background-color 110ms,color 110ms,border-color 110ms}
.mmd-seg-btn.is-active{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary)}
.mmd-seg-btn:focus-visible,.mmd-gap-btn:focus-visible,.mmd-ann-chip:focus-visible{outline:var(--dsw-focus-ring-width,2px) solid var(--dsw-focus-ring-color,var(--dsw-alias-state-business-primary));outline-offset:1px}

.mmd-scroll{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:18px 24px calc(72px + env(safe-area-inset-bottom))}
.mmd-scroll.is-conv{flex:0 0 auto;overflow:visible;padding-bottom:calc(140px + env(safe-area-inset-bottom))}
.mmd-content{display:flex;flex-direction:column;gap:14px;min-width:0}

.mmd-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;max-width:440px;margin:48px auto;padding:28px 24px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-lg,16px);background:var(--dsw-alias-bg-layer-1);text-align:center}
.mmd-empty-ico{color:var(--dsw-alias-label-tertiary)}
.mmd-empty-title{margin:0;font-size:16px;font-weight:600;color:var(--dsw-alias-label-primary)}
.mmd-empty-desc{margin:0;font-size:13px;line-height:1.55;color:var(--dsw-alias-label-secondary)}

.mmd-unchanged-banner{width:100%;margin:0 auto;display:flex;align-items:center;gap:8px;padding:12px 16px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:13px;box-sizing:border-box}

.mmd-meta-card{width:100%;margin:0 auto;display:flex;flex-direction:column;gap:10px;padding:12px 16px;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-layer-1);box-sizing:border-box}
.mmd-meta-head{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.mmd-meta-title{font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-primary)}
.mmd-meta-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.mmd-meta-lbl{font-size:11.5px;font-weight:500;color:var(--dsw-alias-label-tertiary)}
.mmd-ann-chip{display:inline-flex;align-items:center;height:20px;padding:0 7px;border:.5px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:600 11px/1 var(--dsw-font-markdown-code-block-font-family,ui-monospace,SFMono-Regular,Menlo,monospace)}
.mmd-ann-chip.is-clickable{border-color:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-state-business-primary);cursor:pointer}
.mmd-meta-list{display:flex;flex-direction:column;gap:6px}
.mmd-meta-row{display:grid;grid-template-columns:84px minmax(0,1fr);gap:8px;font-size:12.5px;line-height:1.55}
.mmd-meta-key{color:var(--dsw-alias-label-tertiary);font-weight:500}
.mmd-meta-val{color:var(--dsw-alias-label-primary);overflow-wrap:anywhere}
.mmd-meta-block{display:flex;flex-direction:column;gap:6px;padding-top:6px;border-top:.5px solid var(--dsw-alias-border-l1)}
.mmd-dec-list{display:flex;flex-direction:column;gap:6px}
.mmd-dec-item{display:flex;flex-direction:column;gap:5px;padding:7px 10px;border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-bg-base);border:.5px solid var(--dsw-alias-border-l1)}
.mmd-dec-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.mmd-dec-title{font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-primary)}
.mmd-dec-opts{display:flex;flex-direction:column;gap:5px}
.mmd-att-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.mmd-opt-chip{display:flex;align-items:flex-start;gap:6px;width:100%;box-sizing:border-box;padding:6px 10px;border-radius:var(--dsw-radius-sm,8px);font-size:12px;line-height:1.5;text-align:left;overflow-wrap:anywhere;border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.mmd-opt-sign{flex:none;font-weight:600;line-height:1.5}
.mmd-opt-body{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}
.mmd-opt-rec{flex:none;display:inline-flex;align-items:center;height:18px;margin-top:1px;padding:0 6px;border-radius:999px;background:var(--dsw-alias-state-business-tertiary,var(--dsw-alias-interactive-bg-hover));color:var(--dsw-alias-state-business-primary);font-size:10.5px;font-weight:500;line-height:1;white-space:nowrap}
.mmd-att-chip{display:inline-flex;align-items:center;padding:2px 8px;border-radius:var(--dsw-radius-xs,6px);font-size:12px;line-height:1.4;border:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.mmd-opt-chip.is-added,.mmd-att-chip.is-add{background:var(--dsw-alias-file-diff-added-bg);border-color:var(--dsw-alias-file-diff-added-gutter);color:var(--dsw-alias-file-diff-added-marker)}
.mmd-opt-chip.is-removed,.mmd-att-chip.is-del{background:var(--dsw-alias-file-diff-deleted-bg);border-color:var(--dsw-alias-file-diff-deleted-gutter);color:var(--dsw-alias-file-diff-deleted-marker);text-decoration:line-through}
.mmd-opt-chip.is-updated{border-color:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-primary)}

.mmd-prose-paper{width:100%;margin:0 auto;padding:8px 16px 40px;box-sizing:border-box}
.mmd-prose-head{display:flex;align-items:flex-end;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:18px;padding-bottom:12px;border-bottom:.5px solid var(--dsw-alias-border-l1)}
.mmd-prose-title{margin:0;font-size:22px;font-weight:650;line-height:1.3;letter-spacing:-.015em;color:var(--dsw-alias-label-primary)}
.mmd-prose-legend{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap}
.mmd-leg-chip{display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:var(--dsw-radius-xs,4px);font-size:11px;font-weight:500}
.mmd-leg-chip.is-add{background:var(--dsw-alias-file-diff-added-bg);color:var(--dsw-alias-file-diff-added-marker)}
.mmd-leg-chip.is-del{background:var(--dsw-alias-file-diff-deleted-bg);color:var(--dsw-alias-file-diff-deleted-marker)}
.mmd-leg-chip.is-mod{background:var(--dsw-alias-state-business-tertiary,var(--dsw-alias-interactive-bg-hover));color:var(--dsw-alias-state-business-primary)}

.mmd-prose-flow{display:flex;flex-direction:column;gap:10px;font-size:15px;line-height:1.75;color:var(--dsw-alias-label-primary)}
.mmd-blk{position:relative;padding:6px 12px;border-radius:var(--dsw-radius-sm,8px);border-left:3px solid transparent;transition:box-shadow 140ms}
.mmd-blk.is-add{border-left-color:var(--dsw-alias-file-diff-added-marker);background:var(--dsw-alias-file-diff-added-bg)}
.mmd-blk.is-del{border-left-color:var(--dsw-alias-file-diff-deleted-marker);background:var(--dsw-alias-file-diff-deleted-bg);color:var(--dsw-alias-label-secondary)}
.mmd-blk.is-del .mmd-prose-p,.mmd-blk.is-del .mmd-prose-li-body,.mmd-blk.is-del .mmd-prose-h{text-decoration:line-through;text-decoration-color:var(--dsw-alias-file-diff-deleted-marker)}
.mmd-blk.is-mod{border-left-color:var(--dsw-alias-state-business-primary);background:var(--dsw-alias-bg-layer-1)}
.mmd-blk.is-focused,.mmd-hunk-group.is-focused,.mmd-split-group.is-focused{box-shadow:0 0 0 1.5px var(--dsw-alias-state-business-primary)}

.mmd-prose-h{margin:6px 0 2px;font-weight:650;line-height:1.35;color:var(--dsw-alias-label-primary)}
.mmd-prose-h1,.mmd-prose-h2{font-size:19px}
.mmd-prose-h3{font-size:16.5px}
.mmd-prose-h4,.mmd-prose-h5,.mmd-prose-h6{font-size:15px}
.mmd-prose-p{margin:0;overflow-wrap:anywhere}
.mmd-prose-quote{margin:0;padding:4px 12px;border-left:2px solid var(--dsw-alias-border-l3);color:var(--dsw-alias-label-secondary);white-space:pre-wrap;overflow-wrap:anywhere}
.mmd-prose-li{display:flex;align-items:baseline;gap:8px}
.mmd-prose-bullet{flex:none;color:var(--dsw-alias-label-tertiary);font-weight:600;user-select:none}
.mmd-prose-li-body{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}
.mmd-prose-hr{border:0;border-top:1px solid var(--dsw-alias-border-l2);margin:6px 0}
.mmd-inline-code{padding:1px 5px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-markdown-inline-code,var(--dsw-alias-bg-layer-2));font:13px/1.4 var(--dsw-font-markdown-code-block-font-family,ui-monospace,SFMono-Regular,Menlo,monospace)}
.mmd-inline-link{color:var(--dsw-alias-link);text-decoration:underline}

.mmd-ins-span{text-decoration:none;padding:1px 3px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-file-diff-added-bg);box-shadow:inset 0 -1.5px 0 var(--dsw-alias-file-diff-added-marker);color:var(--dsw-alias-label-primary)}
.mmd-del-span{padding:1px 3px;border-radius:var(--dsw-radius-xs,4px);background:var(--dsw-alias-file-diff-deleted-bg);color:var(--dsw-alias-file-diff-deleted-marker);text-decoration:line-through}

.mmd-code-box{border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);background:var(--dsw-alias-markdown-code-block,var(--dsw-alias-bg-layer-1));overflow:hidden}
.mmd-code-head{padding:5px 10px;border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-2);font-size:11.5px;font-weight:500;color:var(--dsw-alias-label-tertiary)}
.mmd-code-pre{margin:0;padding:10px 12px;overflow-x:auto;font:var(--dsw-font-markdown-code-block)}
.mmd-code-diff{padding:6px 0;overflow-x:auto;font:var(--dsw-font-markdown-code-block)}
.mmd-code-line{display:grid;grid-template-columns:22px minmax(0,1fr);padding:0 10px;min-height:22px;line-height:22px;white-space:pre-wrap;overflow-wrap:anywhere}
.mmd-code-line.is-add{background:var(--dsw-alias-file-diff-added-bg)}
.mmd-code-line.is-del{background:var(--dsw-alias-file-diff-deleted-bg)}
.mmd-code-sign{user-select:none;text-align:center;color:var(--dsw-alias-label-tertiary)}
.mmd-code-line.is-add .mmd-code-sign{color:var(--dsw-alias-file-diff-added-marker)}
.mmd-code-line.is-del .mmd-code-sign{color:var(--dsw-alias-file-diff-deleted-marker)}

.mmd-table-wrap{width:100%;overflow-x:auto}
.mmd-table{width:100%;border-collapse:collapse;font-size:13.5px;line-height:1.5}
.mmd-table th,.mmd-table td{padding:7px 10px;border:.5px solid var(--dsw-alias-border-l2);text-align:left;vertical-align:top}
.mmd-table th{background:var(--dsw-alias-bg-layer-2);font-weight:600;color:var(--dsw-alias-label-primary)}
.mmd-table tr.is-row-add td{background:var(--dsw-alias-file-diff-added-bg)}
.mmd-table tr.is-row-del td{background:var(--dsw-alias-file-diff-deleted-bg);text-decoration:line-through;color:var(--dsw-alias-label-secondary)}
.mmd-table td.is-cell-mod,.mmd-table th.is-cell-mod{background:var(--dsw-alias-bg-layer-1)}

.mmd-gap-btn{display:flex;align-items:center;justify-content:center;width:100%;min-height:30px;padding:4px 12px;border:0;border-top:.5px solid var(--dsw-alias-border-l1);border-bottom:.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-tertiary);font:inherit;font-size:12px;cursor:pointer;transition:background-color 110ms,color 110ms}
.mmd-gap-btn.is-prose{border:.5px dashed var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-sm,8px);margin:4px 0}
.mmd-gap-btn.is-split-gap{justify-content:flex-start;padding-left:14px;height:30px;box-sizing:border-box;min-width:100%;white-space:nowrap}

.mmd-code-surface{--mmd-empty-fill:color-mix(in srgb,var(--dsw-alias-interactive-bg-hover) 50%,transparent);width:100%;margin:0 auto;border:.5px solid var(--dsw-alias-border-l2);border-radius:var(--dsw-radius-md,12px);background:var(--dsw-alias-bg-base);overflow:hidden;box-sizing:border-box}
.mmd-code-surface-head{display:flex;align-items:center;gap:8px;padding:8px 14px;border-bottom:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-1);font-size:12.5px;font-weight:500;color:var(--dsw-alias-label-secondary);min-width:0}

.mmd-unified-body{font:var(--dsw-font-markdown-code-block);overflow-x:auto}
.mmd-code-surface.is-unified:not(.is-wrap) .mmd-unified-body{display:grid;grid-template-columns:minmax(max-content,100%)}
.mmd-line{display:grid;grid-template-columns:3.5em 3.5em 1.4em minmax(0,1fr);box-sizing:border-box;min-height:22px;line-height:22px;white-space:pre}
.mmd-code-surface.is-wrap .mmd-line,.mmd-code-surface.is-wrap .mmd-split-row{white-space:pre-wrap}
.mmd-code-surface.is-wrap .mmd-line-txt{overflow-wrap:anywhere}
.mmd-ln{padding-right:8px;color:var(--dsw-alias-label-tertiary);text-align:right;user-select:none;font-variant-numeric:tabular-nums}
.mmd-sign{text-align:center;user-select:none;color:var(--dsw-alias-label-tertiary)}
.mmd-line-txt{padding-right:16px;min-width:0}

.mmd-line.is-add,.mmd-side-line.is-add,.mmd-split-cell.is-add{background:var(--dsw-alias-file-diff-added-bg)}
.mmd-line.is-del,.mmd-side-line.is-del,.mmd-split-cell.is-del{background:var(--dsw-alias-file-diff-deleted-bg)}
.mmd-line.is-add .mmd-ln,.mmd-side-line.is-add .mmd-ln,.mmd-split-cell.is-add .mmd-ln{background:var(--dsw-alias-file-diff-added-gutter);color:var(--dsw-alias-file-diff-added-marker)}
.mmd-line.is-del .mmd-ln,.mmd-side-line.is-del .mmd-ln,.mmd-split-cell.is-del .mmd-ln{background:var(--dsw-alias-file-diff-deleted-gutter);color:var(--dsw-alias-file-diff-deleted-marker)}
.mmd-line.is-add .mmd-ln:first-child,.mmd-side-line.is-add .mmd-ln:first-child,.mmd-split-cell.is-add .mmd-ln:first-child{box-shadow:inset 3px 0 0 var(--dsw-alias-file-diff-added-marker)}
.mmd-line.is-del .mmd-ln:first-child,.mmd-side-line.is-del .mmd-ln:first-child,.mmd-split-cell.is-del .mmd-ln:first-child{box-shadow:inset 3px 0 0 var(--dsw-alias-file-diff-deleted-marker)}
.mmd-line.is-add .mmd-sign{color:var(--dsw-alias-file-diff-added-marker)}
.mmd-line.is-del .mmd-sign{color:var(--dsw-alias-file-diff-deleted-marker)}
.mmd-line.is-context .mmd-line-txt,.mmd-side-line.is-context .mmd-line-txt,.mmd-split-cell.is-context .mmd-line-txt{color:var(--dsw-alias-label-secondary)}
.mmd-side-line.is-empty,.mmd-split-cell.is-empty{background:var(--mmd-empty-fill)}

.mmd-word-add{background:var(--dsw-alias-code-diff-added,var(--dsw-alias-file-diff-added-gutter));color:inherit;border-radius:2px;padding:0 1px}
.mmd-word-del{background:var(--dsw-alias-code-diff-deleted,var(--dsw-alias-file-diff-deleted-gutter));color:inherit;border-radius:2px;padding:0 1px}

.mmd-split-cols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);font:var(--dsw-font-markdown-code-block)}
.mmd-split-col{display:grid;grid-template-columns:minmax(max-content,100%);align-content:start;min-width:0;overflow-x:auto;overscroll-behavior-x:none}
.mmd-split-col.is-right{border-left:.5px solid var(--dsw-alias-border-l3)}
.mmd-split-subhead{padding:5px 12px;border-bottom:.5px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-2);font:500 11.5px/1.3 var(--dsw-font-family,system-ui,sans-serif);color:var(--dsw-alias-label-secondary);white-space:nowrap}
.mmd-split-subhead.is-right{border-left:.5px solid var(--dsw-alias-border-l3)}
.mmd-side-line{display:grid;grid-template-columns:3.5em max-content;box-sizing:border-box;min-width:100%;width:max-content;height:22px;line-height:22px;white-space:pre}

.mmd-split-wrapped{font:var(--dsw-font-markdown-code-block)}
.mmd-split-head-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.mmd-split-row{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);min-height:22px;line-height:22px}
.mmd-split-cell{display:grid;grid-template-columns:3.5em minmax(0,1fr);box-sizing:border-box;min-width:0}
.mmd-split-cell.is-right{border-left:.5px solid var(--dsw-alias-border-l3)}

@media (hover:hover){
  .mmd-seg-btn:not(.is-active):hover,.mmd-gap-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
  .mmd-ann-chip.is-clickable:hover{background:var(--dsw-alias-state-business-tertiary,var(--dsw-alias-interactive-bg-hover))}
}
@container mmd-root (max-width:640px){
  .mmd-bar{padding:8px 10px;gap:6px}
  .mmd-scroll{padding:12px 10px calc(72px + env(safe-area-inset-bottom))}
  .mmd-prose-paper{padding:4px 6px 32px}
  .mmd-meta-row{grid-template-columns:minmax(0,1fr);gap:2px}
  .mmd-hide-xs{display:none}
  .mmd-ver-btn{max-width:160px}
}
@media (max-width:600px){
  .mmd-bar{padding:8px 10px}
  .mmd-scroll{padding:10px 8px calc(72px + env(safe-area-inset-bottom))}
  .mmd-line{grid-template-columns:2.8em 2.8em 1.2em minmax(0,1fr)}
  .mmd-hide-xs{display:none}
}
@media (pointer:coarse){
  .mmd-bar button,.mmd-seg-btn,.mmd-gap-btn,.mmd-ann-chip.is-clickable{min-height:36px}
  .mmd-bar button{min-width:36px}
}
@media (prefers-reduced-motion:reduce){
  .mmd-root *{transition:none;animation:none}
}
`,
      },
    },
  }),
})
