window.__ModuleLoader__.load({
  id: 'dsh-patch-preview',
  chunk: 'client.viewer.js',
  factory(require) {
    const React = require('react')
    const {
      Button,
      FileTypeIcon,
      Input,
      SegmentedTabs,
      Tooltip,
      languageForPath,
      useCodeHighlighter,
      writeClipboard,
      IconCheckOutlineRegular,
      IconChevronDownOutlineRegular,
      IconChevronRightOutlineRegular,
      IconCloseOutlineRegular,
      IconCopyOutlineRegular,
      IconFlatListOutlineRegular,
      IconNowrapFillRegular,
      IconRightUpOutlineRegular,
      IconSearchOutlineRegular,
      IconWrapFillRegular,
    } = require('@deepseek-ai/dsh-client-ui-primitives')
    const h = React.createElement

    const AUTO_COLLAPSE_FILE_LINES = 600
    const AUTO_COLLAPSE_AFTER_INDEX = 25
    const INITIAL_VISIBLE_LINES = 400
    const SHOW_MORE_STEP = 400
    const MAX_HIGHLIGHT_CHARS = 160000
    const HUNK_RE = /^@@\s+-(\d+)(?:,(\d+))?\s+\+(\d+)(?:,(\d+))?\s+@@(.*)$/

    const en = {
      filesCount: '{n} files',
      fileSingle: '1 file',
      filesButton: 'Files ({n})',
      viewMode: 'Diff layout',
      unified: 'Unified',
      split: 'Split',
      wrapLines: 'Wrap lines',
      unwrapLines: 'No wrap',
      collapseAll: 'Collapse all',
      expandAll: 'Expand all',
      copyPatch: 'Copy raw patch',
      copyFragment: 'Copy loaded fragment',
      fullScope: 'Full patch',
      partialScope: 'Partial patch',
      continueLoad: 'Load more',
      openSource: 'Open full source',
      sourceNote: 'Preview incomplete. Check the original changes for the full patch.',
      manualCopy: 'Copy failed. Select and copy manually.',
      copied: 'Copied',
      copyPath: 'Copy file path',
      openFile: 'Open file',
      filterPlaceholder: 'Filter files by path...',
      clearFilter: 'Clear filter',
      noMatches: 'No files match "{q}".',
      emptyPatch: 'Empty patch.',
      rawFallbackNote: 'No unified diff hunks detected; showing raw patch content.',
      partialLoadNote: 'Showing loaded portion of a large file. Scroll down or click Load more below for remaining content.',
      binaryFile: 'Binary file changed',
      renamedNoDiff: 'File renamed without content changes.',
      copiedNoDiff: 'File copied without content changes.',
      addedEmpty: 'Empty file created.',
      deletedEmpty: 'Empty file deleted.',
      modeOnly: 'File mode changed ({mode}).',
      noHunks: 'No text hunks in this file.',
      largeCollapsed: 'Large diff ({n} lines)',
      expandFile: 'Expand diff',
      collapseFile: 'Collapse diff',
      showingLines: 'Showing {shown} of {total} lines',
      showMoreLines: 'Show +{n} lines',
      showAllLines: 'Show all',
      patchHeader: 'Patch header',
      statusAdded: 'Added',
      statusModified: 'Modified',
      statusDeleted: 'Deleted',
      statusRenamed: 'Renamed',
      statusCopied: 'Copied',
      statusBinary: 'Binary',
      similarity: '{n}% similar',
    }

    const zh = {
      filesCount: '{n} 个文件',
      fileSingle: '1 个文件',
      filesButton: '文件列表 ({n})',
      viewMode: '对比视图',
      unified: '行内',
      split: '并排',
      wrapLines: '自动换行',
      unwrapLines: '单行滚动',
      collapseAll: '全部折叠',
      expandAll: '全部展开',
      copyPatch: '复制原始补丁',
      copyFragment: '复制已加载片段',
      fullScope: '完整补丁',
      partialScope: '部分补丁',
      continueLoad: '加载更多',
      openSource: '前往完整来源',
      sourceNote: '预览不完整，请到原始变更查看完整补丁。',
      manualCopy: '复制失败，请手动复制所选内容。',
      copied: '已复制',
      copyPath: '复制文件路径',
      openFile: '打开文件',
      filterPlaceholder: '按路径筛选文件...',
      clearFilter: '清除筛选',
      noMatches: '没有匹配「{q}」的文件。',
      emptyPatch: '补丁内容为空。',
      rawFallbackNote: '未识别到标准 Unified Diff 变更块，以下显示原始内容。',
      partialLoadNote: '当前仅加载大文件的部分内容，向下滚动或点击下方“加载更多”继续读取。',
      binaryFile: '二进制文件已变更',
      renamedNoDiff: '文件已重命名，内容无变更。',
      copiedNoDiff: '文件已复制，内容无变更。',
      addedEmpty: '新建空文件。',
      deletedEmpty: '删除空文件。',
      modeOnly: '文件权限已变更（{mode}）。',
      noHunks: '该文件没有文本变更块。',
      largeCollapsed: '大改动（{n} 行）',
      expandFile: '展开差异',
      collapseFile: '折叠差异',
      showingLines: '已显示 {shown} / {total} 行',
      showMoreLines: '再显示 {n} 行',
      showAllLines: '显示全部',
      patchHeader: '补丁头信息',
      statusAdded: '新增',
      statusModified: '修改',
      statusDeleted: '删除',
      statusRenamed: '重命名',
      statusCopied: '复制',
      statusBinary: '二进制',
      similarity: '相似度 {n}%',
    }

    const DICTS = { en, zh }

    function makeT(locale) {
      const lang = typeof locale === 'string' && locale.toLowerCase().startsWith('zh') ? 'zh' : 'en'
      const dict = DICTS[lang] ?? en
      return (key, vars) => {
        let out = dict[key] ?? en[key] ?? key
        if (vars && typeof vars === 'object') {
          for (const [k, v] of Object.entries(vars)) {
            out = out.replaceAll(`{${k}}`, String(v))
          }
        }
        return out
      }
    }

    function decodeGitOctal(raw) {
      const bytes = []
      for (let i = 0; i < raw.length; i += 1) {
        const ch = raw[i]
        if (ch === '\\' && i + 1 < raw.length) {
          const next = raw[i + 1]
          if (next >= '0' && next <= '7' && i + 3 < raw.length && /^[0-7]{3}$/.test(raw.slice(i + 1, i + 4))) {
            bytes.push(parseInt(raw.slice(i + 1, i + 4), 8))
            i += 3
            continue
          }
          const escMap = { n: 10, r: 13, t: 9, b: 8, f: 12, v: 11, '"': 34, '\\': 92 }
          if (Object.hasOwn(escMap, next)) {
            bytes.push(escMap[next])
            i += 1
            continue
          }
        }
        const encoded = new TextEncoder().encode(ch)
        for (let j = 0; j < encoded.length; j += 1) bytes.push(encoded[j])
      }
      try {
        return new TextDecoder('utf-8').decode(new Uint8Array(bytes))
      } catch {
        return raw
      }
    }

    function unquoteGitPath(raw) {
      const trimmed = String(raw ?? '').trim()
      if (trimmed.length >= 2 && trimmed.startsWith('"') && trimmed.endsWith('"')) {
        return decodeGitOctal(trimmed.slice(1, -1))
      }
      return trimmed
    }

    function stripHeaderTimestamp(raw) {
      const text = String(raw ?? '').trim()
      if (text.startsWith('"')) {
        let escaped = false
        for (let i = 1; i < text.length; i += 1) {
          const ch = text[i]
          if (escaped) { escaped = false; continue }
          if (ch === '\\') { escaped = true; continue }
          if (ch === '"') return text.slice(0, i + 1)
        }
        return text
      }
      const tabIdx = text.indexOf('\t')
      return tabIdx >= 0 ? text.slice(0, tabIdx).trim() : text
    }

    function cleanDiffPath(raw, prefix) {
      const noTs = stripHeaderTimestamp(raw)
      if (!noTs || noTs === '/dev/null') return ''
      const unquoted = unquoteGitPath(noTs)
      if (!unquoted || unquoted === '/dev/null') return ''
      if (prefix && unquoted.startsWith(prefix)) return unquoted.slice(prefix.length)
      return unquoted
    }

    function parseGitDiffPaths(rest) {
      const trimmed = rest.trim()
      if (!trimmed) return { oldPath: '', newPath: '' }
      const tokens = []
      let idx = 0
      while (idx < trimmed.length && tokens.length < 2) {
        while (idx < trimmed.length && trimmed[idx] === ' ') idx += 1
        if (idx >= trimmed.length) break
        if (trimmed[idx] === '"') {
          let end = idx + 1
          let esc = false
          while (end < trimmed.length) {
            const ch = trimmed[end]
            if (esc) { esc = false; end += 1; continue }
            if (ch === '\\') { esc = true; end += 1; continue }
            if (ch === '"') { end += 1; break }
            end += 1
          }
          tokens.push(trimmed.slice(idx, end))
          idx = end
        } else {
          break
        }
      }
      if (tokens.length === 2) {
        return {
          oldPath: cleanDiffPath(tokens[0], 'a/'),
          newPath: cleanDiffPath(tokens[1], 'b/'),
        }
      }
      if (tokens.length === 1) {
        const right = trimmed.slice(idx).trim()
        return {
          oldPath: cleanDiffPath(tokens[0], 'a/'),
          newPath: cleanDiffPath(right, 'b/'),
        }
      }
      const midCandidates = []
      let searchFrom = 0
      while (true) {
        const pos = trimmed.indexOf(' b/', searchFrom)
        if (pos < 0) break
        midCandidates.push(pos)
        searchFrom = pos + 1
      }
      for (const pos of midCandidates) {
        const left = cleanDiffPath(trimmed.slice(0, pos), 'a/')
        const right = cleanDiffPath(trimmed.slice(pos + 1), 'b/')
        if (left && left === right) return { oldPath: left, newPath: right }
      }
      if (midCandidates.length > 0) {
        const pos = midCandidates[midCandidates.length - 1]
        return {
          oldPath: cleanDiffPath(trimmed.slice(0, pos), 'a/'),
          newPath: cleanDiffPath(trimmed.slice(pos + 1), 'b/'),
        }
      }
      const spaceIdx = trimmed.indexOf(' ')
      if (spaceIdx > 0) {
        return {
          oldPath: cleanDiffPath(trimmed.slice(0, spaceIdx), 'a/'),
          newPath: cleanDiffPath(trimmed.slice(spaceIdx + 1), 'b/'),
        }
      }
      return { oldPath: cleanDiffPath(trimmed, 'a/'), newPath: '' }
    }

    function parsePreambleMeta(preamble) {
      if (!preamble) return null
      const lines = preamble.split('\n')
      let from = ''
      let date = ''
      let subject = ''
      for (let i = 0; i < Math.min(lines.length, 24); i += 1) {
        const line = lines[i]
        if (!from && line.startsWith('From: ')) from = line.slice(6).trim()
        else if (!date && line.startsWith('Date: ')) date = line.slice(6).trim()
        else if (!subject && line.startsWith('Subject: ')) {
          subject = line.slice(9).trim()
          while (i + 1 < lines.length && /^[ \t]+/.test(lines[i + 1])) {
            i += 1
            subject += ` ${lines[i].trim()}`
          }
        }
      }
      if (!from && !date && !subject) return null
      return { from, date, subject }
    }

    function createFileRecord(init) {
      return {
        key: '',
        path: init.path || '',
        oldPath: init.oldPath || '',
        newPath: init.newPath || '',
        status: init.status || 'modified',
        isBinary: Boolean(init.isBinary),
        similarity: null,
        oldMode: '',
        newMode: '',
        modeChange: '',
        additions: 0,
        deletions: 0,
        lineCount: 0,
        hunks: [],
      }
    }

    function parseUnifiedDiff(rawText) {
      const normalized = typeof rawText === 'string' ? rawText.replace(/\r\n/g, '\n') : ''
      if (!normalized) {
        return {
          files: [],
          fileCount: 0,
          totalAdditions: 0,
          totalDeletions: 0,
          binaryCount: 0,
          preamble: '',
          preambleMeta: null,
          isRawFallback: false,
        }
      }

      const rawLines = normalized.split('\n')
      if (rawLines.length > 0 && rawLines[rawLines.length - 1] === '') {
        rawLines.pop()
      }

      const files = []
      const preambleLines = []
      let current = null
      let currentHunk = null
      let oldNo = 0
      let newNo = 0
      let oldRem = 0
      let newRem = 0
      let skipBinaryBody = false

      const finalizeFile = () => {
        if (!current) return
        if (!current.newPath && !current.oldPath) {
          current.path = current.path || 'patch'
        } else {
          current.path = current.newPath || current.oldPath
        }
        if (current.oldMode && current.newMode && current.oldMode !== current.newMode) {
          current.modeChange = `${current.oldMode} -> ${current.newMode}`
        }
        if (current.isBinary && current.status === 'modified') {
          current.status = 'binary'
        }
        current.key = `${files.length}:${current.path}`
        files.push(current)
        current = null
        currentHunk = null
        skipBinaryBody = false
      }

      for (let i = 0; i < rawLines.length; i += 1) {
        const line = rawLines[i]
        const hunkDone = !currentHunk || (oldRem <= 0 && newRem <= 0)

        if (line.startsWith('diff --git ')) {
          finalizeFile()
          const { oldPath, newPath } = parseGitDiffPaths(line.slice(11))
          current = createFileRecord({ oldPath, newPath, path: newPath || oldPath })
          continue
        }

        if (hunkDone && line.startsWith('diff -')) {
          const nextA = rawLines[i + 1] ?? ''
          const nextB = rawLines[i + 2] ?? ''
          if (nextA.startsWith('--- ') && nextB.startsWith('+++ ')) {
            finalizeFile()
            current = createFileRecord({})
            continue
          }
        }

        if (hunkDone && line.startsWith('--- ') && (rawLines[i + 1] ?? '').startsWith('+++ ')) {
          const nextLine = rawLines[i + 1]
          const oldP = cleanDiffPath(line.slice(4), 'a/')
          const newP = cleanDiffPath(nextLine.slice(4), 'b/')
          const needNewFile = !current || current.hunks.length > 0 || skipBinaryBody
          if (needNewFile) {
            finalizeFile()
            current = createFileRecord({ oldPath: oldP, newPath: newP, path: newP || oldP })
          } else {
            if (oldP) current.oldPath = oldP
            if (newP) current.newPath = newP
            if (!oldP && newP) {
              current.oldPath = ''
              if (current.status === 'modified') current.status = 'added'
            } else if (oldP && !newP) {
              current.newPath = ''
              if (current.status === 'modified') current.status = 'deleted'
            }
          }
          if (!oldP && newP && current.status === 'modified') current.status = 'added'
          if (oldP && !newP && current.status === 'modified') current.status = 'deleted'
          i += 1
          continue
        }

        if (hunkDone && currentHunk && line === '-- ') {
          currentHunk = null
          continue
        }

        const hunkMatch = HUNK_RE.exec(line)
        if (hunkMatch && (hunkDone || !currentHunk)) {
          if (!current) {
            current = createFileRecord({ path: 'patch', oldPath: 'patch', newPath: 'patch' })
          }
          skipBinaryBody = false
          const oStart = parseInt(hunkMatch[1], 10)
          const oCount = hunkMatch[2] !== undefined ? parseInt(hunkMatch[2], 10) : 1
          const nStart = parseInt(hunkMatch[3], 10)
          const nCount = hunkMatch[4] !== undefined ? parseInt(hunkMatch[4], 10) : 1
          const heading = (hunkMatch[5] ?? '').trim()
          oldNo = oStart
          newNo = nStart
          oldRem = oCount
          newRem = nCount
          currentHunk = {
            header: line,
            oldStart: oStart,
            oldCount: oCount,
            newStart: nStart,
            newCount: nCount,
            heading,
            lines: [],
          }
          current.hunks.push(currentHunk)
          continue
        }

        if (!current) {
          preambleLines.push(line)
          continue
        }

        if (skipBinaryBody) {
          continue
        }

        if (currentHunk && (oldRem > 0 || newRem > 0 || line.startsWith('\\'))) {
          if (line.startsWith('\\')) {
            currentHunk.lines.push({ kind: 'meta', oldLine: null, newLine: null, text: line })
            current.lineCount += 1
            continue
          }
          const prefix = line[0]
          if (prefix === '+' && newRem > 0) {
            currentHunk.lines.push({ kind: 'add', oldLine: null, newLine: newNo, text: line.slice(1) })
            newNo += 1
            newRem -= 1
            current.additions += 1
            current.lineCount += 1
            continue
          }
          if (prefix === '-' && oldRem > 0) {
            currentHunk.lines.push({ kind: 'del', oldLine: oldNo, newLine: null, text: line.slice(1) })
            oldNo += 1
            oldRem -= 1
            current.deletions += 1
            current.lineCount += 1
            continue
          }
          if ((prefix === ' ' || line === '') && (oldRem > 0 || newRem > 0)) {
            currentHunk.lines.push({
              kind: 'context',
              oldLine: oldRem > 0 ? oldNo : null,
              newLine: newRem > 0 ? newNo : null,
              text: prefix === ' ' ? line.slice(1) : '',
            })
            if (oldRem > 0) { oldNo += 1; oldRem -= 1 }
            if (newRem > 0) { newNo += 1; newRem -= 1 }
            current.lineCount += 1
            continue
          }
        }

        if (!currentHunk) {
          if (line.startsWith('new file mode ')) {
            current.status = 'added'
            current.newMode = line.slice(14).trim()
            continue
          }
          if (line.startsWith('deleted file mode ')) {
            current.status = 'deleted'
            current.oldMode = line.slice(18).trim()
            continue
          }
          if (line.startsWith('old mode ')) {
            current.oldMode = line.slice(9).trim()
            continue
          }
          if (line.startsWith('new mode ')) {
            current.newMode = line.slice(9).trim()
            continue
          }
          if (line.startsWith('rename from ')) {
            current.status = 'renamed'
            current.oldPath = cleanDiffPath(line.slice(12), '')
            continue
          }
          if (line.startsWith('rename to ')) {
            current.status = 'renamed'
            current.newPath = cleanDiffPath(line.slice(10), '')
            continue
          }
          if (line.startsWith('copy from ')) {
            current.status = 'copied'
            current.oldPath = cleanDiffPath(line.slice(10), '')
            continue
          }
          if (line.startsWith('copy to ')) {
            current.status = 'copied'
            current.newPath = cleanDiffPath(line.slice(8), '')
            continue
          }
          const simMatch = /^similarity index (\d+)%/.exec(line)
          if (simMatch) {
            current.similarity = parseInt(simMatch[1], 10)
            continue
          }
          if (line.startsWith('Binary files ') || line === 'GIT binary patch') {
            current.isBinary = true
            if (line === 'GIT binary patch') skipBinaryBody = true
            continue
          }
        }
      }

      finalizeFile()

      let totalAdditions = 0
      let totalDeletions = 0
      let binaryCount = 0
      for (const f of files) {
        totalAdditions += f.additions
        totalDeletions += f.deletions
        if (f.isBinary) binaryCount += 1
      }

      const preamble = files.length > 0 ? preambleLines.join('\n').trim() : ''
      return {
        files,
        fileCount: files.length,
        totalAdditions,
        totalDeletions,
        binaryCount,
        preamble,
        preambleMeta: parsePreambleMeta(preamble),
        isRawFallback: files.length === 0 && normalized.trim().length > 0,
      }
    }

    function summarizePatch(rawText) {
      const parsed = parseUnifiedDiff(rawText)
      return {
        fileCount: parsed.fileCount,
        additions: parsed.totalAdditions,
        deletions: parsed.totalDeletions,
        binaryCount: parsed.binaryCount,
        files: parsed.files.map(f => ({
          path: f.path,
          oldPath: f.oldPath,
          newPath: f.newPath,
          status: f.status,
          additions: f.additions,
          deletions: f.deletions,
          isBinary: f.isBinary,
        })),
      }
    }

    function buildSplitRows(lines) {
      const rows = []
      let dels = []
      let adds = []

      const flush = () => {
        const count = Math.max(dels.length, adds.length)
        for (let i = 0; i < count; i += 1) {
          rows.push({
            left: dels[i] ?? null,
            right: adds[i] ?? null,
            meta: null,
          })
        }
        dels = []
        adds = []
      }

      for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i]
        if (line.kind === 'del') {
          dels.push({ kind: 'del', no: line.oldLine, text: line.text, lineIdx: i })
        } else if (line.kind === 'add') {
          adds.push({ kind: 'add', no: line.newLine, text: line.text, lineIdx: i })
        } else if (line.kind === 'meta') {
          flush()
          rows.push({ left: null, right: null, meta: line.text })
        } else {
          flush()
          rows.push({
            left: { kind: 'context', no: line.oldLine, text: line.text, lineIdx: i },
            right: { kind: 'context', no: line.newLine, text: line.text, lineIdx: i },
            meta: null,
          })
        }
      }
      flush()
      return rows
    }

    function splitPathParts(filePath) {
      const text = String(filePath ?? '')
      const slash = text.lastIndexOf('/')
      if (slash < 0) return { dir: '', base: text }
      return { dir: text.slice(0, slash + 1), base: text.slice(slash + 1) }
    }

    function statusMeta(file, t) {
      if (file.isBinary) return { code: 'BIN', attr: 'binary', title: t('statusBinary') }
      if (file.status === 'added') return { code: 'A', attr: 'added', title: t('statusAdded') }
      if (file.status === 'deleted') return { code: 'D', attr: 'deleted', title: t('statusDeleted') }
      if (file.status === 'renamed') return { code: 'R', attr: 'renamed', title: t('statusRenamed') }
      if (file.status === 'copied') return { code: 'C', attr: 'copied', title: t('statusCopied') }
      return { code: 'M', attr: 'modified', title: t('statusModified') }
    }

    function highlightHunkSide(lines, side, highlighter) {
      const entries = []
      let totalChars = 0
      for (let i = 0; i < lines.length; i += 1) {
        const line = lines[i]
        if (line.kind === 'meta') continue
        const match = side === 'old' ? line.kind !== 'add' : line.kind !== 'del'
        if (!match) continue
        totalChars += line.text.length + 1
        if (totalChars > MAX_HIGHLIGHT_CHARS) return null
        entries.push({ idx: i, text: line.text })
      }
      if (entries.length === 0) return new Map()
      const result = highlighter(entries.map(item => item.text).join('\n'))
      if (!Array.isArray(result)) return null
      const map = new Map()
      for (let i = 0; i < entries.length; i += 1) {
        map.set(entries[i].idx, result[i] ?? [])
      }
      return map
    }

    function highlightFileHunks(hunks, highlighter) {
      if (typeof highlighter !== 'function') return null
      return hunks.map(hunk => ({
        old: highlightHunkSide(hunk.lines, 'old', highlighter),
        new: highlightHunkSide(hunk.lines, 'new', highlighter),
      }))
    }

    function DiffText({ text, spans }) {
      if (!Array.isArray(spans) || spans.length === 0) {
        return h('span', { className: 'dsh-pp-code' }, text)
      }
      return h(
        'span',
        { className: 'dsh-pp-code', 'data-diff-code': '' },
        spans.map((span, idx) => h('span', { key: idx, style: span.style }, span.text)),
      )
    }

    function HunkHeaderBar({ hunk }) {
      const badge = `@@ -${hunk.oldStart},${hunk.oldCount} +${hunk.newStart},${hunk.newCount} @@`
      return h(
        'div',
        { className: 'dsh-pp-hunk-head', 'data-diff-hunk-header': '' },
        h('span', { className: 'dsh-pp-hunk-range' }, badge),
        hunk.heading ? h('span', { className: 'dsh-pp-hunk-ctx' }, hunk.heading) : null,
      )
    }

    function SplitSyncedColumns({ hunks, highlights }) {
      const paired = React.useMemo(
        () => hunks.map((hunk, hIdx) => ({ hunk, rows: buildSplitRows(hunk.lines), hIdx })),
        [hunks],
      )

      const colsRef = React.useRef({ left: null, right: null })
      const scrollLeftRef = React.useRef({ left: 0, right: 0 })

      const handleScroll = React.useCallback(side => event => {
        const peer = side === 'left' ? 'right' : 'left'
        const other = colsRef.current[peer]
        if (!other) return
        const next = event.currentTarget.scrollLeft
        if (scrollLeftRef.current[side] === next) return
        scrollLeftRef.current[side] = next
        other.scrollLeft = next
        scrollLeftRef.current[peer] = other.scrollLeft
      }, [])

      return h(
        'div',
        { className: 'dsh-pp-split-cols' },
        ['left', 'right'].map(side => h(
          'div',
          {
            key: side,
            className: 'dsh-pp-split-col',
            'data-diff-side': side,
            ref: el => { colsRef.current[side] = el },
            onScroll: handleScroll(side),
          },
          paired.map(({ hunk, rows, hIdx }) => {
            const hl = highlights ? highlights[hIdx] : null
            const sideMap = side === 'left' ? hl?.old : hl?.new
            return h(
              'div',
              { key: hIdx, className: 'dsh-pp-hunk' },
              h(HunkHeaderBar, { hunk }),
              rows.map((row, rIdx) => {
                if (row.meta !== null) {
                  return h(
                    'div',
                    { key: rIdx, className: 'dsh-pp-side-line dsh-pp-meta' },
                    h('span', { className: 'dsh-pp-num' }, ''),
                    h('span', { className: 'dsh-pp-code' }, side === 'left' ? row.meta : ''),
                  )
                }
                const cell = row[side]
                const rowClass = !cell
                  ? 'dsh-pp-empty-cell'
                  : cell.kind === 'add'
                    ? 'dsh-pp-add'
                    : cell.kind === 'del'
                      ? 'dsh-pp-del'
                      : 'dsh-pp-ctx'
                const spans = cell && sideMap ? sideMap.get(cell.lineIdx) : undefined
                return h(
                  'div',
                  { key: rIdx, className: `dsh-pp-side-line ${rowClass}` },
                  h('span', { className: 'dsh-pp-num' }, cell && cell.no !== null ? String(cell.no) : ''),
                  h(DiffText, { text: cell ? cell.text : '', spans }),
                )
              }),
            )
          }),
        )),
      )
    }

    function SplitWrappedBody({ hunks, highlights }) {
      const paired = React.useMemo(
        () => hunks.map((hunk, hIdx) => ({ hunk, rows: buildSplitRows(hunk.lines), hIdx })),
        [hunks],
      )

      return h(
        'div',
        { className: 'dsh-pp-split-wrap' },
        paired.map(({ hunk, rows, hIdx }) => {
          const hl = highlights ? highlights[hIdx] : null
          return h(
            'div',
            { key: hIdx, className: 'dsh-pp-hunk' },
            h(HunkHeaderBar, { hunk }),
            rows.map((row, rIdx) => {
              if (row.meta !== null) {
                return h(
                  'div',
                  { key: rIdx, className: 'dsh-pp-meta-row' },
                  h('span', { className: 'dsh-pp-code' }, row.meta),
                )
              }
              const leftCls = !row.left
                ? 'dsh-pp-empty-cell'
                : row.left.kind === 'del'
                  ? 'dsh-pp-del'
                  : 'dsh-pp-ctx'
              const rightCls = !row.right
                ? 'dsh-pp-empty-cell'
                : row.right.kind === 'add'
                  ? 'dsh-pp-add'
                  : 'dsh-pp-ctx'
              const leftSpans = row.left && hl?.old ? hl.old.get(row.left.lineIdx) : undefined
              const rightSpans = row.right && hl?.new ? hl.new.get(row.right.lineIdx) : undefined
              return h(
                'div',
                { key: rIdx, className: 'dsh-pp-split-row' },
                h(
                  'span',
                  { className: `dsh-pp-cell ${leftCls}` },
                  h('span', { className: 'dsh-pp-num' }, row.left && row.left.no !== null ? String(row.left.no) : ''),
                  h(DiffText, { text: row.left ? row.left.text : '', spans: leftSpans }),
                ),
                h(
                  'span',
                  { className: `dsh-pp-cell ${rightCls}` },
                  h('span', { className: 'dsh-pp-num' }, row.right && row.right.no !== null ? String(row.right.no) : ''),
                  h(DiffText, { text: row.right ? row.right.text : '', spans: rightSpans }),
                ),
              )
            }),
          )
        }),
      )
    }

    function UnifiedBody({ hunks, highlights, wrap }) {
      return h(
        'div',
        { className: `dsh-pp-unified${wrap ? ' is-wrap' : ''}` },
        hunks.map((hunk, hIdx) => {
          const hl = highlights ? highlights[hIdx] : null
          return h(
            'div',
            { key: hIdx, className: 'dsh-pp-hunk' },
            h(HunkHeaderBar, { hunk }),
            hunk.lines.map((line, lIdx) => {
              if (line.kind === 'meta') {
                return h(
                  'div',
                  { key: lIdx, className: 'dsh-pp-line dsh-pp-meta' },
                  h('span', { className: 'dsh-pp-num' }, ''),
                  h('span', { className: 'dsh-pp-num' }, ''),
                  h('span', { className: 'dsh-pp-sign' }, ''),
                  h('span', { className: 'dsh-pp-code' }, line.text),
                )
              }
              const cls = line.kind === 'add' ? 'dsh-pp-add' : line.kind === 'del' ? 'dsh-pp-del' : 'dsh-pp-ctx'
              const sign = line.kind === 'add' ? '+' : line.kind === 'del' ? '-' : ' '
              const spans = line.kind === 'add' ? hl?.new?.get(lIdx) : hl?.old?.get(lIdx)
              return h(
                'div',
                { key: lIdx, className: `dsh-pp-line ${cls}`, 'data-diff-line': line.kind },
                h('span', { className: 'dsh-pp-num' }, line.oldLine !== null ? String(line.oldLine) : ''),
                h('span', { className: 'dsh-pp-num' }, line.newLine !== null ? String(line.newLine) : ''),
                h('span', { className: 'dsh-pp-sign' }, sign),
                h(DiffText, { text: line.text, spans }),
              )
            }),
          )
        }),
      )
    }

    function ManualCopy({ text, t }) {
      const select = React.useCallback(node => {
        if (node) {
          node.focus()
          node.select()
        }
      }, [])
      return h('label', { className: 'dsh-pp-manual' },
        h('span', { role: 'alert' }, t('manualCopy')),
        h('textarea', { ref: select, value: text, readOnly: true, rows: 2, onClick: event => event.currentTarget.select() }),
      )
    }

    function PatchFileSection({
      file,
      mode,
      wrap,
      collapsed,
      autoCollapsedLarge,
      isActive,
      onToggle,
      onOpenFile,
      registerRef,
      t,
    }) {
      const displayPath = file.newPath || file.oldPath || file.path
      const lang = React.useMemo(() => languageForPath(displayPath), [displayPath])
      const highlighter = useCodeHighlighter(collapsed || file.isBinary ? undefined : lang)

      const [lineBudget, setLineBudget] = React.useState(INITIAL_VISIBLE_LINES)
      const [copiedPath, setCopiedPath] = React.useState(false)
      const [manualPath, setManualPath] = React.useState(null)
      const timerRef = React.useRef(null)

      React.useEffect(() => () => {
        if (timerRef.current !== null) clearTimeout(timerRef.current)
      }, [])

      const sliced = React.useMemo(() => {
        if (collapsed || file.isBinary || file.hunks.length === 0) {
          return { hunks: [], shown: 0, total: file.lineCount, truncated: false }
        }
        let remain = lineBudget
        const kept = []
        let shown = 0
        for (const hunk of file.hunks) {
          if (remain <= 0) break
          if (hunk.lines.length <= remain) {
            kept.push(hunk)
            shown += hunk.lines.length
            remain -= hunk.lines.length
          } else {
            kept.push({ ...hunk, lines: hunk.lines.slice(0, remain) })
            shown += remain
            remain = 0
          }
        }
        return {
          hunks: kept,
          shown,
          total: file.lineCount,
          truncated: shown < file.lineCount,
        }
      }, [collapsed, file.isBinary, file.hunks, file.lineCount, lineBudget])

      const highlights = React.useMemo(
        () => (sliced.hunks.length > 0 ? highlightFileHunks(sliced.hunks, highlighter) : null),
        [sliced.hunks, highlighter],
      )

      const handleCopyPath = React.useCallback(event => {
        event.stopPropagation()
        setCopiedPath(false)
        setManualPath(null)
        Promise.resolve().then(() => writeClipboard(displayPath)).then(ok => {
          if (ok === false) return setManualPath(displayPath)
          setCopiedPath(true)
          if (timerRef.current !== null) clearTimeout(timerRef.current)
          timerRef.current = setTimeout(() => {
            timerRef.current = null
            setCopiedPath(false)
          }, 1600)
        }).catch(() => setManualPath(displayPath))
      }, [displayPath])

      const handleOpen = React.useCallback(event => {
        event.stopPropagation()
        if (typeof onOpenFile === 'function') {
          const firstLine = file.hunks[0]?.newStart ?? 1
          onOpenFile(displayPath, firstLine)
        }
      }, [onOpenFile, displayPath, file.hunks])

      const handleShowMore = React.useCallback(() => {
        setLineBudget(prev => prev + SHOW_MORE_STEP)
      }, [])

      const handleShowAll = React.useCallback(() => {
        setLineBudget(Math.max(file.lineCount, INITIAL_VISIBLE_LINES))
      }, [file.lineCount])

      const badge = statusMeta(file, t)
      const parts = splitPathParts(displayPath)
      const isRenameDisplay = (file.status === 'renamed' || file.status === 'copied')
        && file.oldPath
        && file.newPath
        && file.oldPath !== file.newPath

      let emptyReason = ''
      if (file.isBinary) emptyReason = t('binaryFile')
      else if (file.hunks.length === 0) {
        if (file.status === 'renamed') emptyReason = t('renamedNoDiff')
        else if (file.status === 'copied') emptyReason = t('copiedNoDiff')
        else if (file.status === 'added') emptyReason = t('addedEmpty')
        else if (file.status === 'deleted') emptyReason = t('deletedEmpty')
        else if (file.modeChange) emptyReason = t('modeOnly', { mode: file.modeChange })
        else emptyReason = t('noHunks')
      }

      return h(
        'section',
        {
          className: `dsh-pp-file${isActive ? ' is-active' : ''}`,
          'data-patch-file': displayPath,
          ref: el => registerRef(file.key, el),
        },
        h(
          'div',
          { className: 'dsh-pp-file-head' },
          h(
            'button',
            {
              type: 'button',
              className: 'dsh-pp-file-toggle',
              'aria-expanded': !collapsed,
              'aria-label': `${collapsed ? t('expandFile') : t('collapseFile')}: ${displayPath}`,
              onClick: () => onToggle(file.key),
            },
            h(
              'span',
              { className: 'dsh-pp-chev', 'aria-hidden': 'true' },
              h(collapsed ? IconChevronRightOutlineRegular : IconChevronDownOutlineRegular, { size: 14 }),
            ),
            h(FileTypeIcon, { path: displayPath, size: 16, className: 'dsh-pp-file-icon' }),
            h(
              'span',
              { className: 'dsh-pp-path', title: isRenameDisplay ? `${file.oldPath} -> ${file.newPath}` : displayPath },
              isRenameDisplay
                ? h(
                  React.Fragment,
                  null,
                  h('span', { className: 'dsh-pp-path-dir' }, `${file.oldPath} → `),
                  h('span', { className: 'dsh-pp-path-base' }, file.newPath),
                )
                : h(
                  React.Fragment,
                  null,
                  parts.dir ? h('span', { className: 'dsh-pp-path-dir' }, parts.dir) : null,
                  h('span', { className: 'dsh-pp-path-base' }, parts.base),
                ),
            ),
            h(
              'span',
              { className: 'dsh-pp-badge', 'data-status': badge.attr, title: badge.title },
              badge.code,
            ),
            file.similarity !== null
              ? h('span', { className: 'dsh-pp-sim' }, t('similarity', { n: file.similarity }))
              : null,
            collapsed && autoCollapsedLarge
              ? h('span', { className: 'dsh-pp-large-pill' }, t('largeCollapsed', { n: file.lineCount }))
              : null,
          ),
          h(
            'div',
            { className: 'dsh-pp-file-right' },
            !file.isBinary && (file.additions > 0 || file.deletions > 0)
              ? h(
                'span',
                { className: 'dsh-pp-stats' },
                file.additions > 0 ? h('span', { className: 'dsh-pp-stat-add' }, `+${file.additions}`) : null,
                file.deletions > 0 ? h('span', { className: 'dsh-pp-stat-del' }, `-${file.deletions}`) : null,
              )
              : null,
            typeof onOpenFile === 'function'
              ? h(
                Tooltip,
                { label: t('openFile'), side: 'bottom', portal: true },
                h(Button, {
                  variant: 'ghost',
                  size: 'sm',
                  className: 'dsh-pp-icon-btn',
                  'aria-label': t('openFile'),
                  icon: h(IconRightUpOutlineRegular, { size: 14 }),
                  onClick: handleOpen,
                }),
              )
              : null,
            h(
              Tooltip,
              { label: copiedPath ? t('copied') : t('copyPath'), side: 'bottom', portal: true },
              h(Button, {
                variant: 'ghost',
                size: 'sm',
                className: 'dsh-pp-icon-btn',
                'aria-label': copiedPath ? t('copied') : t('copyPath'),
                icon: h(copiedPath ? IconCheckOutlineRegular : IconCopyOutlineRegular, { size: 14 }),
                onClick: handleCopyPath,
              }),
            ),
          ),
        ),
        manualPath === displayPath ? h(ManualCopy, { text: displayPath, t }) : null,
        !collapsed
          ? h(
            'div',
            { className: 'dsh-pp-file-body', 'data-review-view': mode, 'data-review-wrap': wrap ? '' : undefined },
            emptyReason
              ? h('p', { className: 'dsh-pp-file-note' }, emptyReason)
              : mode === 'split'
                ? wrap
                  ? h(SplitWrappedBody, { hunks: sliced.hunks, highlights })
                  : h(SplitSyncedColumns, { hunks: sliced.hunks, highlights })
                : h(UnifiedBody, { hunks: sliced.hunks, highlights, wrap }),
            sliced.truncated
              ? h(
                'div',
                { className: 'dsh-pp-more-bar' },
                h('span', { className: 'dsh-pp-more-info' }, t('showingLines', { shown: sliced.shown, total: sliced.total })),
                h(
                  'div',
                  { className: 'dsh-pp-more-actions' },
                  h(
                    Button,
                    { variant: 'outline', size: 'sm', onClick: handleShowMore },
                    t('showMoreLines', { n: Math.min(SHOW_MORE_STEP, sliced.total - sliced.shown) }),
                  ),
                  h(
                    Button,
                    { variant: 'ghost', size: 'sm', onClick: handleShowAll },
                    t('showAllLines'),
                  ),
                ),
              )
              : null,
          )
          : null,
      )
    }

    function PatchViewer({
      patch = '',
      title = '',
      subtitle = '',
      defaultMode = 'unified',
      wrap: wrapProp,
      defaultWrap = false,
      embedded = false,
      eof = true,
      paged = false,
      onLoadMore,
      onOpenFullSource,
      fullSourceHint,
      emptyMessage = '',
      locale = 'en',
      headerActions = null,
      onFileSelect = null,
      onOpenFile = null,
      className = '',
    }) {
      const uid = React.useId()
      const t = React.useMemo(() => makeT(locale), [locale])
      const parsed = React.useMemo(() => parseUnifiedDiff(patch), [patch])

      const [mode, setMode] = React.useState(defaultMode === 'split' ? 'split' : 'unified')
      const [narrow, setNarrow] = React.useState(false)
      const rootRef = React.useRef(null)
      const [internalWrap, setInternalWrap] = React.useState(Boolean(defaultWrap))
      const [filter, setFilter] = React.useState('')
      const [navOpen, setNavOpen] = React.useState(false)
      const [preambleOpen, setPreambleOpen] = React.useState(false)
      const [copiedText, setCopiedText] = React.useState(null)
      const [manualText, setManualText] = React.useState(null)
      const copiedPatch = copiedText === patch
      const archivedPartial = /^# Partial snapshot: \d+\/\d+/.test(patch)
      const partial = eof === false || archivedPartial
      const copyLabel = copiedPatch ? t('copied') : t(partial ? 'copyFragment' : 'copyPatch')
      const canPage = eof === false && (paged || typeof onLoadMore === 'function')
      const [activeFileKey, setActiveFileKey] = React.useState('')
      const [collapseOverrides, setCollapseOverrides] = React.useState(() => new Map())

      const sectionRefs = React.useRef(new Map())
      const copyTimerRef = React.useRef(null)

      React.useEffect(() => () => {
        if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current)
      }, [])

      React.useEffect(() => {
        const el = rootRef.current
        if (!el || typeof ResizeObserver !== 'function') return undefined
        const sync = width => {
          if (width > 0) setNarrow(width <= 460)
        }
        sync(el.clientWidth)
        const ro = new ResizeObserver(entries => {
          sync(entries[0]?.contentRect?.width ?? el.clientWidth)
        })
        ro.observe(el)
        return () => ro.disconnect()
      }, [])

      const wrapControlled = typeof wrapProp === 'boolean'
      const wrap = wrapControlled ? wrapProp : internalWrap

      const defaultCollapsedSet = React.useMemo(() => {
        const set = new Set()
        if (parsed.files.length >= 2) {
          for (let i = 0; i < parsed.files.length; i += 1) {
            const file = parsed.files[i]
            if (i >= AUTO_COLLAPSE_AFTER_INDEX || file.lineCount > AUTO_COLLAPSE_FILE_LINES) {
              set.add(file.key)
            }
          }
        }
        return set
      }, [parsed.files])

      const isFileCollapsed = React.useCallback(fileKey => {
        if (collapseOverrides.has(fileKey)) return collapseOverrides.get(fileKey)
        return defaultCollapsedSet.has(fileKey)
      }, [collapseOverrides, defaultCollapsedSet])

      const filteredFiles = React.useMemo(() => {
        const needle = filter.trim().toLowerCase()
        if (!needle) return parsed.files
        return parsed.files.filter(f => (
          f.path.toLowerCase().includes(needle)
          || f.oldPath.toLowerCase().includes(needle)
          || f.newPath.toLowerCase().includes(needle)
        ))
      }, [parsed.files, filter])

      const anyExpanded = React.useMemo(
        () => filteredFiles.some(f => !isFileCollapsed(f.key)),
        [filteredFiles, isFileCollapsed],
      )

      const panelId = `${uid}-panel`
      const modeTabs = React.useMemo(() => ([
        { value: 'unified', label: t('unified'), id: `${uid}-unified`, panelId },
        { value: 'split', label: t('split'), id: `${uid}-split`, panelId },
      ]), [t, uid, panelId])

      const registerSectionRef = React.useCallback((key, el) => {
        if (el) sectionRefs.current.set(key, el)
        else sectionRefs.current.delete(key)
      }, [])

      const handleToggleFile = React.useCallback(fileKey => {
        setCollapseOverrides(prev => {
          const next = new Map(prev)
          const cur = prev.has(fileKey) ? prev.get(fileKey) : defaultCollapsedSet.has(fileKey)
          next.set(fileKey, !cur)
          return next
        })
      }, [defaultCollapsedSet])

      const handleToggleAll = React.useCallback(() => {
        const targetCollapsed = anyExpanded
        setCollapseOverrides(prev => {
          const next = new Map(prev)
          for (const f of filteredFiles) next.set(f.key, targetCollapsed)
          return next
        })
      }, [anyExpanded, filteredFiles])

      const handleJumpFile = React.useCallback(file => {
        setActiveFileKey(file.key)
        setCollapseOverrides(prev => {
          const next = new Map(prev)
          next.set(file.key, false)
          return next
        })
        setNavOpen(false)
        if (typeof onFileSelect === 'function') {
          onFileSelect(file.path, file)
        }
        const el = sectionRefs.current.get(file.key)
        if (el && typeof el.scrollIntoView === 'function') {
          el.scrollIntoView({ behavior: 'auto', block: 'start' })
        }
      }, [onFileSelect])

      const handleCopyPatch = React.useCallback(() => {
        setCopiedText(null)
        setManualText(null)
        Promise.resolve().then(() => writeClipboard(patch)).then(ok => {
          if (ok === false) return setManualText(patch)
          setCopiedText(patch)
          if (copyTimerRef.current !== null) clearTimeout(copyTimerRef.current)
          copyTimerRef.current = setTimeout(() => {
            copyTimerRef.current = null
            setCopiedText(null)
          }, 1600)
        }).catch(() => setManualText(patch))
      }, [patch])

      const handleFilterKeyDown = React.useCallback(event => {
        if (event.nativeEvent?.isComposing || event.isComposing || event.keyCode === 229) return
        if (event.key === 'Escape' && filter) {
          event.preventDefault()
          event.stopPropagation()
          setFilter('')
        }
      }, [filter])

      const hasPatchText = typeof patch === 'string' && patch.length > 0
      const filesLabel = parsed.fileCount === 1
        ? t('fileSingle')
        : t('filesCount', { n: parsed.fileCount })

      const showToolbar = Boolean(hasPatchText || title || headerActions)
      const effectiveMode = narrow ? 'unified' : mode

      return h(
        'div',
        {
          ref: rootRef,
          className: `dsh-pp-root${embedded ? ' is-embedded' : ''}${className ? ` ${className}` : ''}`,
          'data-patch-viewer': '',
        },
        showToolbar ? h(
          'div',
          { className: 'dsh-pp-toolbar' },
          h(
            'div',
            { className: 'dsh-pp-bar-row' },
            h(
              'div',
              { className: 'dsh-pp-bar-left' },
              parsed.fileCount > 1
                ? h(
                  Button,
                  {
                    variant: 'ghost',
                    size: 'sm',
                    className: `dsh-pp-files-btn${navOpen ? ' is-open' : ''}`,
                    'aria-expanded': navOpen,
                    icon: h(IconFlatListOutlineRegular, { size: 14 }),
                    onClick: () => setNavOpen(v => !v),
                  },
                  h('span', null, t('filesButton', { n: parsed.fileCount })),
                )
                : null,
              title ? h('span', { className: 'dsh-pp-title', title }, title) : null,
              subtitle ? h('span', { className: 'dsh-pp-subtitle' }, subtitle) : null,
              parsed.fileCount > 0
                ? h(
                  'span',
                  { className: 'dsh-pp-summary' },
                  parsed.fileCount === 1 ? h('span', { className: 'dsh-pp-summary-files' }, filesLabel) : null,
                  h('span', { className: 'dsh-pp-stat-add' }, `+${parsed.totalAdditions}`),
                  h('span', { className: 'dsh-pp-stat-del' }, `-${parsed.totalDeletions}`),
                )
                : null,
            ),
            h(
              'div',
              { className: 'dsh-pp-bar-right' },
              parsed.fileCount > 0
                ? h(SegmentedTabs, {
                  items: modeTabs,
                  value: mode,
                  onChange: setMode,
                  label: t('viewMode'),
                  size: 'sm',
                  className: 'dsh-pp-mode-tabs',
                })
                : null,
              !wrapControlled && parsed.fileCount > 0
                ? h(
                  Tooltip,
                  { label: wrap ? t('unwrapLines') : t('wrapLines'), side: 'bottom', portal: true },
                  h(Button, {
                    variant: 'ghost',
                    size: 'sm',
                    className: `dsh-pp-icon-btn${wrap ? ' is-active' : ''}`,
                    'aria-label': wrap ? t('unwrapLines') : t('wrapLines'),
                    'aria-pressed': wrap,
                    icon: h(wrap ? IconWrapFillRegular : IconNowrapFillRegular, { size: 14 }),
                    onClick: () => setInternalWrap(v => !v),
                  }),
                )
                : null,
              parsed.fileCount > 1
                ? h(
                  Tooltip,
                  { label: anyExpanded ? t('collapseAll') : t('expandAll'), side: 'bottom', portal: true },
                  h(Button, {
                    variant: 'ghost',
                    size: 'sm',
                    className: 'dsh-pp-icon-btn',
                    'aria-label': anyExpanded ? t('collapseAll') : t('expandAll'),
                    icon: h(anyExpanded ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 14 }),
                    onClick: handleToggleAll,
                  }),
                )
                : null,
              hasPatchText && partial ? h('span', { className: 'dsh-pp-subtitle' }, t('partialScope')) : null,
              hasPatchText ? h(
                Tooltip,
                { label: copyLabel, side: 'bottom', portal: true },
                h(Button, {
                  variant: 'ghost',
                  size: 'sm',
                  'aria-label': copyLabel,
                  icon: h(copiedPatch ? IconCheckOutlineRegular : IconCopyOutlineRegular, { size: 14 }),
                  onClick: handleCopyPatch,
                }, partial ? copyLabel : null),
              ) : null,
              headerActions,
            ),
          ),
          manualText === patch ? h(ManualCopy, { text: patch, t }) : null,
          partial ? h('div', { className: 'dsh-pp-bar-row dsh-pp-partial-note' },
            canPage ? t('partialLoadNote') : fullSourceHint || t('sourceNote'),
            canPage && typeof onLoadMore === 'function'
              ? h(Button, { variant: 'outline', size: 'sm', onClick: () => onLoadMore() }, t('continueLoad'))
              : !canPage && typeof onOpenFullSource === 'function'
                ? h(Button, { variant: 'outline', size: 'sm', onClick: onOpenFullSource }, t('openSource'))
                : null,
          ) : null,
          parsed.fileCount >= 3
            ? h(
              'div',
              { className: 'dsh-pp-filter-row' },
              h(Input, {
                className: 'dsh-pp-filter-input',
                icon: h(IconSearchOutlineRegular, { size: 14 }),
                value: filter,
                onChange: event => setFilter(event.target.value),
                onKeyDown: handleFilterKeyDown,
                placeholder: t('filterPlaceholder'),
                'aria-label': t('filterPlaceholder'),
              }),
              filter
                ? h(
                  'div',
                  { className: 'dsh-pp-filter-meta' },
                  h('span', { className: 'dsh-pp-filter-count' }, `${filteredFiles.length}/${parsed.fileCount}`),
                  h(
                    Tooltip,
                    { label: t('clearFilter'), side: 'bottom', portal: true },
                    h(Button, {
                      variant: 'ghost',
                      size: 'sm',
                      className: 'dsh-pp-icon-btn',
                      'aria-label': t('clearFilter'),
                      icon: h(IconCloseOutlineRegular, { size: 14 }),
                      onClick: () => setFilter(''),
                    }),
                  ),
                )
                : null,
            )
            : null,
          navOpen && parsed.fileCount > 1
            ? h(
              'div',
              { className: 'dsh-pp-file-nav', role: 'list' },
              filteredFiles.map(file => {
                const badge = statusMeta(file, t)
                const parts = splitPathParts(file.path)
                return h(
                  'button',
                  {
                    key: file.key,
                    type: 'button',
                    role: 'listitem',
                    className: `dsh-pp-nav-item${activeFileKey === file.key ? ' is-active' : ''}`,
                    onClick: () => handleJumpFile(file),
                  },
                  h(FileTypeIcon, { path: file.path, size: 14, className: 'dsh-pp-file-icon' }),
                  h('span', { className: 'dsh-pp-badge', 'data-status': badge.attr }, badge.code),
                  h(
                    'span',
                    { className: 'dsh-pp-nav-path', title: file.path },
                    parts.dir ? h('span', { className: 'dsh-pp-path-dir' }, parts.dir) : null,
                    h('span', { className: 'dsh-pp-path-base' }, parts.base),
                  ),
                  !file.isBinary && (file.additions > 0 || file.deletions > 0)
                    ? h(
                      'span',
                      { className: 'dsh-pp-stats' },
                      file.additions > 0 ? h('span', { className: 'dsh-pp-stat-add' }, `+${file.additions}`) : null,
                      file.deletions > 0 ? h('span', { className: 'dsh-pp-stat-del' }, `-${file.deletions}`) : null,
                    )
                    : null,
                )
              }),
            )
            : null,
        ) : null,
        h(
          'div',
          { id: panelId, role: 'tabpanel', className: 'dsh-pp-scroll' },
          parsed.preamble
            ? h(
              'div',
              { className: 'dsh-pp-preamble' },
              h(
                'button',
                {
                  type: 'button',
                  className: 'dsh-pp-preamble-toggle',
                  'aria-expanded': preambleOpen,
                  onClick: () => setPreambleOpen(v => !v),
                },
                h(preambleOpen ? IconChevronDownOutlineRegular : IconChevronRightOutlineRegular, { size: 14 }),
                h('span', { className: 'dsh-pp-preamble-label', title: parsed.preambleMeta?.subject || t('patchHeader') }, parsed.preambleMeta?.subject || t('patchHeader')),
              ),
              preambleOpen
                ? h('pre', { className: 'dsh-pp-preamble-body' }, parsed.preamble)
                : null,
            )
            : null,
          !hasPatchText
            ? h('div', { className: 'dsh-pp-empty' }, emptyMessage || t('emptyPatch'))
            : parsed.isRawFallback
              ? h(
                'div',
                { className: 'dsh-pp-raw-fallback' },
                h('p', { className: 'dsh-pp-banner-note' }, t('rawFallbackNote')),
                h('pre', { className: `dsh-pp-raw-pre${wrap ? ' is-wrap' : ''}` }, patch),
              )
              : filteredFiles.length === 0
                ? h('div', { className: 'dsh-pp-empty' }, t('noMatches', { q: filter.trim() }))
                : h(
                  'div',
                  { className: 'dsh-pp-files' },
                  filteredFiles.map(file => h(PatchFileSection, {
                    key: file.key,
                    file,
                    mode: effectiveMode,
                    wrap,
                    collapsed: isFileCollapsed(file.key),
                    autoCollapsedLarge: defaultCollapsedSet.has(file.key),
                    isActive: activeFileKey === file.key,
                    onToggle: handleToggleFile,
                    onOpenFile,
                    registerRef: registerSectionRef,
                    t,
                  })),
                ),
        ),
      )
    }

    return {
      PatchViewer,
      parseUnifiedDiff,
      summarizePatch,
      buildSplitRows,
    }
  },
  meta: () => ({
    stylesheets: {
      'client.viewer.css': {
        text: () => `
.dsh-pp-root {
  --dsh-pp-empty-fill: color-mix(in srgb, var(--dsw-alias-interactive-bg-hover) 50%, transparent);
  --dsh-pp-hunk-bg: color-mix(in srgb, var(--dsw-alias-state-business-primary) 7%, var(--dsw-alias-card-fill));
  display: flex;
  flex-direction: column;
  width: 100%;
  min-width: 0;
  color: var(--dsw-alias-label-primary);
  font: var(--dsw-font-xs-13);
  container-type: inline-size;
}
.dsh-pp-root.is-embedded {
  height: 100%;
  min-height: 0;
  overflow: hidden;
  background: var(--dsw-alias-bg-document-preview, var(--dsw-alias-bg-base));
}
.dsh-pp-manual {
  display: grid;
  gap: 4px;
  padding: 6px;
  color: var(--dsw-alias-label-primary);
}
.dsh-pp-manual textarea {
  min-width: 0;
  user-select: text;
}
.dsh-pp-toolbar {
  position: sticky;
  top: 0;
  z-index: 6;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 8px 12px;
  background: var(--dsw-alias-bg-document-preview, var(--dsw-alias-bg-base));
  border-bottom: 0.5px solid var(--dsw-alias-border-l3);
}
.dsh-pp-bar-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  min-width: 0;
}
.dsh-pp-bar-left,
.dsh-pp-bar-right {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  flex-wrap: wrap;
}
.dsh-pp-files-btn.is-open {
  background: var(--dsw-alias-interactive-bg-active);
}
.dsh-pp-title {
  min-width: 0;
  max-width: 240px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.dsh-pp-subtitle {
  padding: 1px 6px;
  border-radius: var(--dsw-radius-xs, 4px);
  background: var(--dsw-alias-card-fill);
  color: var(--dsw-alias-label-secondary);
  font: var(--dsw-font-xxs-12);
  white-space: nowrap;
}
.dsh-pp-summary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font: var(--dsw-font-xxs-12);
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-secondary);
}
.dsh-pp-summary-files {
  color: var(--dsw-alias-label-secondary);
}
.dsh-pp-stat-add {
  color: var(--dsw-alias-file-diff-added-marker);
  font-weight: 500;
}
.dsh-pp-stat-del {
  color: var(--dsw-alias-file-diff-deleted-marker);
  font-weight: 500;
}
.dsh-pp-mode-tabs {
  flex: 0 0 auto;
}
.dsh-pp-icon-btn {
  flex: 0 0 auto;
  width: 28px;
  height: 28px;
  padding: 0;
  color: var(--dsw-alias-label-secondary);
}
.dsh-pp-icon-btn.is-active {
  background: var(--dsw-alias-interactive-bg-active);
  color: var(--dsw-alias-label-primary);
}
.dsh-pp-filter-row {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.dsh-pp-filter-input {
  flex: 1 1 auto;
  min-width: 0;
}
.dsh-pp-filter-meta {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: 0 0 auto;
}
.dsh-pp-filter-count {
  font: var(--dsw-font-xxs-12);
  font-variant-numeric: tabular-nums;
  color: var(--dsw-alias-label-tertiary);
}
.dsh-pp-file-nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
  max-height: 220px;
  overflow: auto;
  overscroll-behavior: contain;
  padding: 6px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-card-fill);
  border: 0.5px solid var(--dsw-alias-border-l3);
}
.dsh-pp-nav-item {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
  padding: 5px 8px;
  border: 0;
  border-radius: var(--dsw-radius-xs, 4px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: var(--dsw-font-xxs-12);
  text-align: left;
  cursor: pointer;
}
.dsh-pp-nav-item.is-active {
  background: var(--dsw-alias-interactive-bg-active);
}
.dsh-pp-nav-item:focus-visible,
.dsh-pp-file-toggle:focus-visible,
.dsh-pp-preamble-toggle:focus-visible {
  outline: 2px solid var(--dsw-alias-state-business-primary);
  outline-offset: -2px;
}
.dsh-pp-nav-path {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.dsh-pp-scroll {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 10px 12px 18px;
  min-width: 0;
}
.dsh-pp-root.is-embedded .dsh-pp-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}
.dsh-pp-preamble {
  border-radius: var(--dsw-radius-sm, 8px);
  border: 0.5px solid var(--dsw-alias-border-l3);
  background: var(--dsw-alias-card-fill);
  overflow: hidden;
}
.dsh-pp-preamble-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  min-width: 0;
  padding: 7px 10px;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: var(--dsw-font-xxs-12);
  text-align: left;
  cursor: pointer;
}
.dsh-pp-preamble-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 500;
  color: var(--dsw-alias-label-primary);
}
.dsh-pp-preamble-body {
  margin: 0;
  padding: 8px 12px 10px;
  border-top: 0.5px solid var(--dsw-alias-border-l3);
  font: var(--dsw-font-markdown-code-block);
  color: var(--dsw-alias-label-secondary);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  max-height: 240px;
  overflow: auto;
}
.dsh-pp-files {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}
.dsh-pp-file {
  display: flex;
  flex-direction: column;
  min-width: 0;
  border-radius: var(--dsw-radius-sm, 8px);
  border: 0.5px solid var(--dsw-alias-border-l3);
  background: var(--dsw-alias-bg-document-preview, var(--dsw-alias-bg-base));
  overflow: hidden;
  scroll-margin-top: 56px;
}
.dsh-pp-file.is-active {
  border-color: var(--dsw-alias-state-business-primary);
}
.dsh-pp-file-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  min-height: 36px;
  padding: 4px 6px 4px 4px;
  background: var(--dsw-alias-card-fill);
  border-bottom: 0.5px solid var(--dsw-alias-border-l3);
}
.dsh-pp-file-toggle {
  display: flex;
  align-items: center;
  gap: 6px;
  flex: 1 1 auto;
  min-width: 0;
  padding: 4px 6px;
  border: 0;
  border-radius: var(--dsw-radius-xs, 4px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: var(--dsw-font-xxs-12);
  text-align: left;
  cursor: pointer;
}
.dsh-pp-chev {
  display: inline-flex;
  align-items: center;
  color: var(--dsw-alias-label-tertiary);
  flex: 0 0 auto;
}
.dsh-pp-file-icon {
  flex: 0 0 auto;
}
.dsh-pp-path {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}
.dsh-pp-path-dir {
  color: var(--dsw-alias-label-tertiary);
}
.dsh-pp-path-base {
  color: var(--dsw-alias-label-primary);
  font-weight: 500;
}
.dsh-pp-badge {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 18px;
  height: 18px;
  padding: 0 4px;
  border-radius: var(--dsw-radius-xs, 4px);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 10px;
  font-weight: 600;
  line-height: 1;
}
.dsh-pp-badge[data-status="added"] {
  color: var(--dsw-alias-file-diff-added-marker);
  background: var(--dsw-alias-file-diff-added-bg);
}
.dsh-pp-badge[data-status="deleted"] {
  color: var(--dsw-alias-file-diff-deleted-marker);
  background: var(--dsw-alias-file-diff-deleted-bg);
}
.dsh-pp-badge[data-status="modified"] {
  color: var(--dsw-alias-state-warn-label, var(--dsw-alias-state-warn-primary));
  background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 14%, transparent);
}
.dsh-pp-badge[data-status="renamed"],
.dsh-pp-badge[data-status="copied"] {
  color: var(--dsw-alias-state-business-primary);
  background: color-mix(in srgb, var(--dsw-alias-state-business-primary) 14%, transparent);
}
.dsh-pp-badge[data-status="binary"] {
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-interactive-bg-hover);
}
.dsh-pp-sim,
.dsh-pp-large-pill {
  flex: 0 0 auto;
  padding: 1px 6px;
  border-radius: var(--dsw-radius-xs, 4px);
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-secondary);
  font: var(--dsw-font-xxs-12);
  white-space: nowrap;
}
.dsh-pp-file-right {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  flex: 0 0 auto;
}
.dsh-pp-stats {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 0 4px;
  font: var(--dsw-font-xxs-12);
  font-variant-numeric: tabular-nums;
}
.dsh-pp-file-body {
  min-width: 0;
  font: var(--dsw-font-markdown-code-block);
}
.dsh-pp-file-note {
  margin: 0;
  padding: 12px 14px;
  color: var(--dsw-alias-label-secondary);
  font: var(--dsw-font-xs-13);
}
.dsh-pp-unified {
  display: grid;
  grid-template-columns: minmax(max-content, 100%);
  overflow-x: auto;
  overscroll-behavior-x: contain;
  padding: 2px 0;
}
.dsh-pp-unified.is-wrap {
  display: block;
  overflow-x: visible;
}
.dsh-pp-hunk + .dsh-pp-hunk {
  border-top: 0.5px solid var(--dsw-alias-border-l3);
}
.dsh-pp-hunk-head {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 4px 12px;
  background: var(--dsh-pp-hunk-bg);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 18px;
  white-space: pre;
}
.dsh-pp-hunk-range {
  color: var(--dsw-alias-state-business-primary);
  font-weight: 500;
}
.dsh-pp-hunk-ctx {
  color: var(--dsw-alias-label-tertiary);
}
.dsh-pp-line {
  display: grid;
  grid-template-columns: 3.4em 3.4em 1.3em minmax(0, 1fr);
  box-sizing: border-box;
  min-height: 21px;
  line-height: 21px;
  white-space: pre;
}
.dsh-pp-split-cols {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  min-width: 0;
}
.dsh-pp-split-col {
  display: grid;
  grid-template-columns: minmax(max-content, 100%);
  align-content: start;
  min-width: 0;
  overflow-x: auto;
  overscroll-behavior-x: contain;
}
.dsh-pp-split-col + .dsh-pp-split-col {
  border-left: 0.5px solid var(--dsw-alias-border-l3);
}
.dsh-pp-side-line {
  display: grid;
  grid-template-columns: 3.4em max-content;
  box-sizing: border-box;
  min-width: 100%;
  width: max-content;
  min-height: 21px;
  line-height: 21px;
  white-space: pre;
}
.dsh-pp-split-wrap {
  min-width: 0;
}
.dsh-pp-split-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  min-height: 21px;
  line-height: 21px;
  white-space: pre-wrap;
}
.dsh-pp-cell {
  display: grid;
  grid-template-columns: 3.4em minmax(0, 1fr);
  box-sizing: border-box;
  min-width: 0;
}
.dsh-pp-cell + .dsh-pp-cell {
  border-left: 0.5px solid var(--dsw-alias-border-l3);
}
.dsh-pp-meta-row {
  padding: 2px 12px;
  color: var(--dsw-alias-label-tertiary);
  font-style: italic;
}
.dsh-pp-num {
  padding-right: 8px;
  color: var(--dsw-alias-label-tertiary);
  text-align: right;
  user-select: none;
  font-variant-numeric: tabular-nums;
}
.dsh-pp-sign {
  text-align: center;
  user-select: none;
}
.dsh-pp-code {
  padding-right: 14px;
}
.dsh-pp-file-body[data-review-wrap] .dsh-pp-line,
.dsh-pp-file-body[data-review-wrap] .dsh-pp-split-row {
  white-space: pre-wrap;
}
.dsh-pp-file-body[data-review-wrap] .dsh-pp-code {
  overflow-wrap: anywhere;
}
.dsh-pp-add {
  --dsh-pp-gutter: var(--dsw-alias-file-diff-added-gutter);
  --dsh-pp-marker: var(--dsw-alias-file-diff-added-marker);
  background: var(--dsw-alias-file-diff-added-bg);
}
.dsh-pp-del {
  --dsh-pp-gutter: var(--dsw-alias-file-diff-deleted-gutter);
  --dsh-pp-marker: var(--dsw-alias-file-diff-deleted-marker);
  background: var(--dsw-alias-file-diff-deleted-bg);
}
.dsh-pp-add .dsh-pp-num,
.dsh-pp-del .dsh-pp-num {
  background: var(--dsh-pp-gutter);
  color: var(--dsh-pp-marker);
}
.dsh-pp-add .dsh-pp-num:first-child,
.dsh-pp-del .dsh-pp-num:first-child {
  box-shadow: inset 3px 0 0 var(--dsh-pp-marker);
}
.dsh-pp-add .dsh-pp-sign,
.dsh-pp-del .dsh-pp-sign {
  color: var(--dsh-pp-marker);
}
.dsh-pp-ctx .dsh-pp-code {
  color: var(--dsw-alias-label-primary);
}
.dsh-pp-meta {
  color: var(--dsw-alias-label-tertiary);
  font-style: italic;
}
.dsh-pp-empty-cell {
  background: var(--dsh-pp-empty-fill);
}
.dsh-pp-more-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  padding: 8px 12px;
  border-top: 0.5px solid var(--dsw-alias-border-l3);
  background: var(--dsw-alias-card-fill);
}
.dsh-pp-more-info {
  font: var(--dsw-font-xxs-12);
  color: var(--dsw-alias-label-secondary);
}
.dsh-pp-more-actions {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.dsh-pp-empty {
  padding: 28px 16px;
  text-align: center;
  color: var(--dsw-alias-label-secondary);
  font: var(--dsw-font-xs-13);
}
.dsh-pp-raw-fallback {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.dsh-pp-banner-note {
  margin: 0;
  padding: 8px 12px;
  border-radius: var(--dsw-radius-sm, 8px);
  background: var(--dsw-alias-card-fill);
  border: 0.5px solid var(--dsw-alias-border-l3);
  color: var(--dsw-alias-label-secondary);
  font: var(--dsw-font-xxs-12);
}
.dsh-pp-partial-note {
  text-align: center;
}
.dsh-pp-raw-pre {
  margin: 0;
  padding: 12px;
  border-radius: var(--dsw-radius-sm, 8px);
  border: 0.5px solid var(--dsw-alias-border-l3);
  background: var(--dsw-alias-card-fill);
  color: var(--dsw-alias-label-primary);
  font: var(--dsw-font-markdown-code-block);
  overflow-x: auto;
  white-space: pre;
}
.dsh-pp-raw-pre.is-wrap {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
@media (hover: hover) {
  .dsh-pp-nav-item:hover,
  .dsh-pp-file-toggle:hover,
  .dsh-pp-preamble-toggle:hover {
    background: var(--dsw-alias-interactive-bg-hover);
  }
  .dsh-pp-icon-btn:hover {
    color: var(--dsw-alias-label-primary);
  }
}
@container (max-width: 460px) {
  .dsh-pp-toolbar {
    padding: 6px 8px;
  }
  .dsh-pp-scroll {
    padding: 8px 8px 16px;
  }
  .dsh-pp-title {
    max-width: 150px;
  }
  .dsh-pp-sim,
  .dsh-pp-large-pill,
  .dsh-pp-mode-tabs {
    display: none;
  }
  .dsh-pp-line {
    grid-template-columns: 2.8em 2.8em 1.1em minmax(0, 1fr);
  }
  .dsh-pp-side-line {
    grid-template-columns: 2.8em max-content;
  }
  .dsh-pp-cell {
    grid-template-columns: 2.8em minmax(0, 1fr);
  }
  .dsh-pp-split-cols,
  .dsh-pp-split-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
@media (max-width: 600px) {
  .dsh-pp-toolbar {
    padding: 6px 8px;
  }
  .dsh-pp-scroll {
    padding: 8px 8px 16px;
  }
  .dsh-pp-title {
    max-width: 150px;
  }
  .dsh-pp-large-pill {
    display: none;
  }
}
@media (pointer: coarse) {
  .dsh-pp-filter-input input {
    font-size: 16px;
  }
  .dsh-pp-icon-btn {
    min-width: 36px;
    min-height: 36px;
  }
  .dsh-pp-nav-item,
  .dsh-pp-file-toggle {
    min-height: 36px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .dsh-pp-root * {
    transition: none;
    animation: none;
  }
}
`,
      },
    },
  }),
})
