const CALLOUT_KINDS = new Set(['note', 'tip', 'warning', 'important', 'caution'])

function normalizeNewlines(value) {
  return String(value ?? '').replace(/\r\n?/g, '\n')
}

function isSafeLinkHref(raw) {
  const href = String(raw ?? '').trim()
  if (!href) return ''
  if (/^(?:javascript|vbscript|data):/i.test(href)) return ''
  return href
}

function addMark(marks, mark) {
  if (!marks || marks.length === 0) return [mark]
  if (marks.some(m => m.type === mark.type)) return marks
  return [...marks, mark]
}

function pushText(out, text, marks) {
  if (!text) return
  const prev = out[out.length - 1]
  if (prev && prev.type === 'text' && sameMarks(prev.marks, marks)) {
    prev.text += text
    return
  }
  const node = { type: 'text', text }
  if (marks && marks.length > 0) node.marks = marks
  out.push(node)
}

function sameMarks(a, b) {
  const la = a?.length ?? 0
  const lb = b?.length ?? 0
  if (la !== lb) return false
  for (let i = 0; i < la; i += 1) {
    if (a[i].type !== b[i].type) return false
    if (a[i].type === 'link' && a[i].attrs?.href !== b[i].attrs?.href) return false
  }
  return true
}

function findClosingDelimiter(str, start, delim) {
  const len = delim.length
  for (let i = start; i <= str.length - len; i += 1) {
    if (str[i] === '\\') { i += 1; continue }
    if (str.slice(i, i + len) === delim) {
      if (i > start) return i
    }
  }
  return -1
}

function findMatchingBracket(str, openIdx, openCh, closeCh) {
  let depth = 0
  for (let i = openIdx; i < str.length; i += 1) {
    if (str[i] === '\\') { i += 1; continue }
    if (str[i] === '`') {
      let ticks = 1
      while (str[i + ticks] === '`') ticks += 1
      const close = str.indexOf('`'.repeat(ticks), i + ticks)
      if (close >= 0) { i = close + ticks - 1; continue }
    }
    if (str[i] === openCh) depth += 1
    else if (str[i] === closeCh) {
      depth -= 1
      if (depth === 0) return i
    }
  }
  return -1
}

function parseLinkTarget(str, openParen) {
  let i = openParen + 1
  while (i < str.length && (str[i] === ' ' || str[i] === '\t')) i += 1
  let url = ''
  if (str[i] === '<') {
    const endAngle = str.indexOf('>', i + 1)
    if (endAngle < 0) return null
    url = str.slice(i + 1, endAngle)
    i = endAngle + 1
  } else {
    let depth = 0
    const start = i
    while (i < str.length) {
      const ch = str[i]
      if (ch === '\\') { i += 2; continue }
      if (ch === '(') depth += 1
      else if (ch === ')') {
        if (depth === 0) break
        depth -= 1
      } else if (ch === ' ' || ch === '\t' || ch === '\n') break
      i += 1
    }
    url = str.slice(start, i)
  }
  while (i < str.length && (str[i] === ' ' || str[i] === '\t')) i += 1
  let title = ''
  if (i < str.length && (str[i] === '"' || str[i] === "'")) {
    const quote = str[i]
    const endQuote = str.indexOf(quote, i + 1)
    if (endQuote >= 0) {
      title = str.slice(i + 1, endQuote)
      i = endQuote + 1
      while (i < str.length && (str[i] === ' ' || str[i] === '\t')) i += 1
    }
  }
  if (str[i] !== ')') return null
  return { url: url.trim(), title, end: i }
}

function parseInlineTokens(source, marks = [], out = []) {
  const s = String(source ?? '')
  let i = 0
  let buf = ''
  const flush = () => {
    if (buf) {
      pushText(out, buf, marks)
      buf = ''
    }
  }

  while (i < s.length) {
    const ch = s[i]

    if (ch === '\\' && i + 1 < s.length) {
      const next = s[i + 1]
      if (next === '\n') {
        flush()
        out.push({ type: 'hardBreak' })
        i += 2
        continue
      }
      if (/^[\\`*_{}[\]()#+\-.!~=|<>]$/.test(next)) {
        buf += next
        i += 2
        continue
      }
    }

    if (ch === '\n') {
      if (buf.endsWith('  ')) {
        buf = buf.slice(0, -2)
        flush()
        out.push({ type: 'hardBreak' })
      } else {
        buf += ' '
      }
      i += 1
      continue
    }

    if (ch === '`') {
      let ticks = 1
      while (s[i + ticks] === '`') ticks += 1
      const fence = '`'.repeat(ticks)
      const close = s.indexOf(fence, i + ticks)
      if (close >= 0) {
        flush()
        let code = s.slice(i + ticks, close)
        if (code.length >= 2 && code.startsWith(' ') && code.endsWith(' ') && /[^ ]/.test(code)) {
          code = code.slice(1, -1)
        }
        pushText(out, code, addMark(marks, { type: 'code' }))
        i = close + ticks
        continue
      }
    }

    if (ch === '!' && s[i + 1] === '[') {
      const closeBracket = findMatchingBracket(s, i + 1, '[', ']')
      if (closeBracket > i + 1 && s[closeBracket + 1] === '(') {
        const target = parseLinkTarget(s, closeBracket + 1)
        if (target) {
          buf += s.slice(i, target.end + 1)
          i = target.end + 1
          continue
        }
      }
    }

    if (ch === '[' && !marks.some(m => m.type === 'link')) {
      const closeBracket = findMatchingBracket(s, i, '[', ']')
      if (closeBracket > i && s[closeBracket + 1] === '(') {
        const target = parseLinkTarget(s, closeBracket + 1)
        if (target) {
          const href = isSafeLinkHref(target.url)
          const label = s.slice(i + 1, closeBracket)
          flush()
          if (href) {
            const linkMark = {
              type: 'link',
              attrs: { href, target: '_blank', rel: 'noopener noreferrer nofollow' },
            }
            const beforeLen = out.length
            parseInlineTokens(label, addMark(marks, linkMark), out)
            if (out.length === beforeLen) pushText(out, href, addMark(marks, linkMark))
          } else {
            parseInlineTokens(label, marks, out)
          }
          i = target.end + 1
          continue
        }
      }
    }

    if (s.startsWith('<mark>', i)) {
      const closeMark = s.indexOf('</mark>', i + 6)
      if (closeMark > i + 6) {
        flush()
        parseInlineTokens(s.slice(i + 6, closeMark), addMark(marks, { type: 'highlight' }), out)
        i = closeMark + 7
        continue
      }
    }

    if (s.startsWith('<br>', i) || s.startsWith('<br/>', i) || s.startsWith('<br />', i)) {
      const endTag = s.indexOf('>', i)
      flush()
      out.push({ type: 'hardBreak' })
      i = endTag + 1
      continue
    }

    if (s.startsWith('***', i) || s.startsWith('___', i)) {
      const delim = s.slice(i, i + 3)
      const close = findClosingDelimiter(s, i + 3, delim)
      if (close > i + 3) {
        flush()
        const innerMarks = addMark(addMark(marks, { type: 'bold' }), { type: 'italic' })
        parseInlineTokens(s.slice(i + 3, close), innerMarks, out)
        i = close + 3
        continue
      }
    }

    if (s.startsWith('**', i) || s.startsWith('__', i)) {
      const delim = s.slice(i, i + 2)
      const close = findClosingDelimiter(s, i + 2, delim)
      if (close > i + 2) {
        flush()
        parseInlineTokens(s.slice(i + 2, close), addMark(marks, { type: 'bold' }), out)
        i = close + 2
        continue
      }
    }

    if (s.startsWith('~~', i)) {
      const close = findClosingDelimiter(s, i + 2, '~~')
      if (close > i + 2) {
        flush()
        parseInlineTokens(s.slice(i + 2, close), addMark(marks, { type: 'strike' }), out)
        i = close + 2
        continue
      }
    }

    if (s.startsWith('==', i)) {
      const close = findClosingDelimiter(s, i + 2, '==')
      if (close > i + 2) {
        flush()
        parseInlineTokens(s.slice(i + 2, close), addMark(marks, { type: 'highlight' }), out)
        i = close + 2
        continue
      }
    }

    if ((ch === '*' || ch === '_') && s[i + 1] !== ch && s[i + 1] !== ' ' && s[i + 1] !== '\t') {
      const prevChar = i > 0 ? s[i - 1] : ''
      if (ch === '_' && /[A-Za-z0-9]/.test(prevChar)) {
        buf += ch
        i += 1
        continue
      }
      const close = findClosingDelimiter(s, i + 1, ch)
      if (close > i + 1 && s[close - 1] !== ' ' && s[close - 1] !== '\t') {
        const afterClose = close + 1 < s.length ? s[close + 1] : ''
        if (!(ch === '_' && /[A-Za-z0-9]/.test(afterClose))) {
          flush()
          parseInlineTokens(s.slice(i + 1, close), addMark(marks, { type: 'italic' }), out)
          i = close + 1
          continue
        }
      }
    }

    buf += ch
    i += 1
  }

  flush()
  return out
}

function makeParagraph(text) {
  const content = parseInlineTokens(text)
  return content.length > 0 ? { type: 'paragraph', content } : { type: 'paragraph' }
}

function splitTableCells(line) {
  let trimmed = line.trim()
  if (trimmed.startsWith('|')) trimmed = trimmed.slice(1)
  if (trimmed.endsWith('|') && !trimmed.endsWith('\\|')) trimmed = trimmed.slice(0, -1)
  const cells = []
  let cur = ''
  let inCode = false
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i]
    if (ch === '\\' && trimmed[i + 1] === '|') {
      cur += '|'
      i += 1
      continue
    }
    if (ch === '`') inCode = !inCode
    if (ch === '|' && !inCode) {
      cells.push(cur.trim())
      cur = ''
      continue
    }
    cur += ch
  }
  cells.push(cur.trim())
  return cells
}

function isTableSeparatorLine(line) {
  const trimmed = line.trim()
  if (!trimmed.includes('-')) return false
  const cells = splitTableCells(trimmed)
  if (cells.length === 0) return false
  return cells.every(cell => /^:?-{3,}:?$/.test(cell))
}

function isHorizontalRule(line) {
  return /^ {0,3}(?:(?:\*[ \t]*){3,}|(?:-[ \t]*){3,}|(?:_[ \t]*){3,})$/.test(line)
}

function matchListLine(line) {
  const taskMatch = /^([ \t]*)[-*+][ \t]+\[([ xX])\][ \t]+(.*)$/.exec(line)
  if (taskMatch) {
    return {
      kind: 'task',
      indent: taskMatch[1].replace(/\t/g, '  ').length,
      checked: taskMatch[2].toLowerCase() === 'x',
      text: taskMatch[3],
    }
  }
  const bulletMatch = /^([ \t]*)[-*+][ \t]+(.*)$/.exec(line)
  if (bulletMatch) {
    return {
      kind: 'bullet',
      indent: bulletMatch[1].replace(/\t/g, '  ').length,
      text: bulletMatch[2],
    }
  }
  const orderedMatch = /^([ \t]*)(\d+)[.)][ \t]+(.*)$/.exec(line)
  if (orderedMatch) {
    return {
      kind: 'ordered',
      indent: orderedMatch[1].replace(/\t/g, '  ').length,
      start: Number.parseInt(orderedMatch[2], 10) || 1,
      text: orderedMatch[3],
    }
  }
  return null
}

function matchStandaloneImage(line) {
  const m = /^[ \t]*!\[([^\]]*)\]\(([^)\n]+)\)[ \t]*$/.exec(line)
  if (!m) return null
  const parsed = parseLinkTarget(`(${m[2]})`, 0)
  if (!parsed || !parsed.url) return null
  return { alt: m[1] || '', src: parsed.url, title: parsed.title || '' }
}

function isBlockBoundary(lines, idx) {
  const line = lines[idx]
  if (line === undefined) return true
  if (!line.trim()) return true
  if (/^ {0,3}(`{3,}|~{3,})/.test(line)) return true
  if (/^ {0,3}#{1,6}[ \t]+/.test(line)) return true
  if (/^ {0,3}>/.test(line)) return true
  if (isHorizontalRule(line)) return true
  if (matchListLine(line)) return true
  if (matchStandaloneImage(line)) return true
  if (line.includes('|') && idx + 1 < lines.length && isTableSeparatorLine(lines[idx + 1])) return true
  return false
}

function parseListBlock(lines, startIdx, baseIndent, listKind, opts) {
  const items = []
  let i = startIdx
  let startNum = 1

  while (i < lines.length) {
    const m = matchListLine(lines[i])
    if (!m || m.indent < baseIndent) break
    if (m.indent > baseIndent) break
    if (m.kind !== listKind) break
    if (items.length === 0 && listKind === 'ordered') startNum = m.start

    const itemTextLines = [m.text]
    const nestedLines = []
    i += 1

    while (i < lines.length) {
      const next = lines[i]
      if (!next.trim()) {
        const peek = lines[i + 1]
        if (peek === undefined) break
        const peekList = matchListLine(peek)
        if (peekList && peekList.indent > baseIndent) {
          nestedLines.push('')
          i += 1
          continue
        }
        if (/^[ \t]{2,}\S/.test(peek) && !(peekList && peekList.indent <= baseIndent)) {
          nestedLines.push('')
          i += 1
          continue
        }
        break
      }
      const nextList = matchListLine(next)
      if (nextList) {
        if (nextList.indent <= baseIndent) break
        nestedLines.push(next)
        i += 1
        continue
      }
      const leadingSpaces = next.replace(/\t/g, '  ').match(/^ */)[0].length
      if (nestedLines.length > 0 && leadingSpaces >= baseIndent + 2) {
        nestedLines.push(next)
        i += 1
        continue
      }
      if (leadingSpaces >= baseIndent + 2 && !isBlockBoundary([next.slice(Math.min(next.length, baseIndent + 2))], 0)) {
        itemTextLines.push(next.trim())
        i += 1
        continue
      }
      if (leadingSpaces >= baseIndent + 2) {
        nestedLines.push(next)
        i += 1
        continue
      }
      break
    }

    const itemContent = [makeParagraph(itemTextLines.join('\n'))]
    if (nestedLines.length > 0) {
      const minNestedIndent = nestedLines.reduce((min, l) => {
        if (!l.trim()) return min
        const sp = l.replace(/\t/g, '  ').match(/^ */)[0].length
        return Math.min(min, sp)
      }, Infinity)
      const stripCount = Number.isFinite(minNestedIndent) ? minNestedIndent : baseIndent + 2
      const dedented = nestedLines.map(l => (l.trim() ? l.replace(/\t/g, '  ').slice(stripCount) : ''))
      const subBlocks = parseBlocks(dedented, opts)
      for (const blk of subBlocks) itemContent.push(blk)
    }

    if (listKind === 'task') {
      items.push({ type: 'taskItem', attrs: { checked: Boolean(m.checked) }, content: itemContent })
    } else {
      items.push({ type: 'listItem', content: itemContent })
    }
  }

  const node = listKind === 'task'
    ? { type: 'taskList', content: items }
    : listKind === 'ordered'
      ? { type: 'orderedList', attrs: { start: startNum }, content: items }
      : { type: 'bulletList', content: items }

  return { node, nextIdx: i }
}

function parseBlocks(lines, opts = {}) {
  const blocks = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i += 1
      continue
    }

    const fenceMatch = /^ {0,3}(`{3,}|~{3,})[ \t]*([^\s`~]*)?.*$/.exec(line)
    if (fenceMatch) {
      const fenceChar = fenceMatch[1][0]
      const fenceLen = fenceMatch[1].length
      const language = (fenceMatch[2] || '').trim()
      const codeLines = []
      i += 1
      while (i < lines.length) {
        const closeRe = new RegExp(`^ {0,3}${fenceChar}{${fenceLen},}[ \\t]*$`)
        if (closeRe.test(lines[i])) {
          i += 1
          break
        }
        codeLines.push(lines[i])
        i += 1
      }
      const codeText = codeLines.join('\n')
      const node = {
        type: 'codeBlock',
        attrs: { language: language || null },
      }
      if (codeText) node.content = [{ type: 'text', text: codeText }]
      blocks.push(node)
      continue
    }

    const headingMatch = /^ {0,3}(#{1,6})[ \t]+(.+?)[ \t]*#*$/.exec(line)
    if (headingMatch) {
      const level = Math.min(4, Math.max(1, headingMatch[1].length))
      const content = parseInlineTokens(headingMatch[2].trim())
      blocks.push(content.length > 0 ? { type: 'heading', attrs: { level }, content } : { type: 'heading', attrs: { level } })
      i += 1
      continue
    }

    if (isHorizontalRule(line)) {
      blocks.push({ type: 'horizontalRule' })
      i += 1
      continue
    }

    const img = matchStandaloneImage(line)
    if (img) {
      const displaySrc = typeof opts.resolveImageUrl === 'function' ? opts.resolveImageUrl(img.src) : img.src
      blocks.push({
        type: 'image',
        attrs: {
          src: displaySrc || img.src,
          alt: img.alt || '',
          title: img.title || null,
          mdSrc: img.src,
        },
      })
      i += 1
      continue
    }

    if (/^ {0,3}>/.test(line)) {
      const quoteLines = []
      while (i < lines.length && /^ {0,3}>/.test(lines[i])) {
        quoteLines.push(lines[i].replace(/^ {0,3}> ?/, ''))
        i += 1
      }
      const calloutHead = /^\[!([A-Za-z]+)\][ \t]*(.*)$/.exec((quoteLines[0] || '').trim())
      if (calloutHead && CALLOUT_KINDS.has(calloutHead[1].toLowerCase())) {
        const kind = calloutHead[1].toLowerCase()
        const restLines = calloutHead[2] ? [calloutHead[2], ...quoteLines.slice(1)] : quoteLines.slice(1)
        const inner = parseBlocks(restLines, opts)
        blocks.push({
          type: 'callout',
          attrs: { kind },
          content: inner.length > 0 ? inner : [{ type: 'paragraph' }],
        })
      } else {
        const inner = parseBlocks(quoteLines, opts)
        blocks.push({
          type: 'blockquote',
          content: inner.length > 0 ? inner : [{ type: 'paragraph' }],
        })
      }
      continue
    }

    if (line.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
      const headerCells = splitTableCells(line)
      const bodyRows = []
      i += 2
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) {
        bodyRows.push(splitTableCells(lines[i]))
        i += 1
      }
      const colCount = Math.max(headerCells.length, ...bodyRows.map(r => r.length), 1)
      const buildRow = (cells, cellType) => ({
        type: 'tableRow',
        content: Array.from({ length: colCount }, (_, colIdx) => ({
          type: cellType,
          attrs: { colspan: 1, rowspan: 1, colwidth: null },
          content: [makeParagraph(cells[colIdx] ?? '')],
        })),
      })
      blocks.push({
        type: 'table',
        content: [
          buildRow(headerCells, 'tableHeader'),
          ...bodyRows.map(row => buildRow(row, 'tableCell')),
        ],
      })
      continue
    }

    const listHit = matchListLine(line)
    if (listHit) {
      const { node, nextIdx } = parseListBlock(lines, i, listHit.indent, listHit.kind, opts)
      blocks.push(node)
      i = nextIdx
      continue
    }

    const paraLines = [line]
    i += 1
    while (i < lines.length && !isBlockBoundary(lines, i)) {
      paraLines.push(lines[i])
      i += 1
    }
    blocks.push(makeParagraph(paraLines.join('\n')))
  }

  return blocks
}

export function markdownToProseMirrorDoc(markdown, opts = {}) {
  const lines = normalizeNewlines(markdown).split('\n')
  const blocks = parseBlocks(lines, opts)
  return {
    type: 'doc',
    content: blocks.length > 0 ? blocks : [{ type: 'paragraph' }],
  }
}

function wrapCodeSpan(text) {
  let maxRun = 0
  const matches = text.match(/`+/g)
  if (matches) {
    for (const m of matches) maxRun = Math.max(maxRun, m.length)
  }
  const fence = '`'.repeat(maxRun + 1)
  const needsPad = text.startsWith('`') || text.endsWith('`') || (text.startsWith(' ') && text.endsWith(' ') && /[^ ]/.test(text))
  return needsPad ? `${fence} ${text} ${fence}` : `${fence}${text}${fence}`
}

function serializeInline(nodes, inTableCell = false) {
  if (!Array.isArray(nodes) || nodes.length === 0) return ''
  let out = ''
  for (const node of nodes) {
    if (!node) continue
    if (node.type === 'hardBreak') {
      out += inTableCell ? '<br>' : '  \n'
      continue
    }
    if (node.type === 'image') {
      const src = node.attrs?.mdSrc || node.attrs?.src || ''
      const alt = String(node.attrs?.alt ?? '').replace(/[[]]/g, '')
      out += `![${alt}](${src})`
      continue
    }
    if (node.type !== 'text') continue
    let chunk = String(node.text ?? '')
    if (!chunk) continue
    const marks = Array.isArray(node.marks) ? node.marks : []
    const hasCode = marks.some(m => m.type === 'code')
    if (hasCode) {
      chunk = wrapCodeSpan(chunk)
    } else {
      if (inTableCell) chunk = chunk.replace(/\|/g, '\\|').replace(/\n/g, '<br>')
      const hasBold = marks.some(m => m.type === 'bold')
      const hasItalic = marks.some(m => m.type === 'italic')
      const hasStrike = marks.some(m => m.type === 'strike')
      const hasHighlight = marks.some(m => m.type === 'highlight')
      const lead = /^(\s*)/.exec(chunk)?.[1] ?? ''
      const trail = /(\s*)$/.exec(chunk)?.[1] ?? ''
      let core = chunk.slice(lead.length, chunk.length - trail.length)
      if (core) {
        if (hasHighlight) core = `==${core}==`
        if (hasStrike) core = `~~${core}~~`
        if (hasBold && hasItalic) core = `***${core}***`
        else if (hasBold) core = `**${core}**`
        else if (hasItalic) core = `*${core}*`
        chunk = `${lead}${core}${trail}`
      }
    }
    const link = marks.find(m => m.type === 'link')
    if (link?.attrs?.href) {
      const href = String(link.attrs.href).trim()
      if (href) chunk = `[${chunk}](${href})`
    }
    out += chunk
  }
  return out
}

function serializeBlocks(nodes, indent = '') {
  if (!Array.isArray(nodes) || nodes.length === 0) return ''
  const parts = []
  for (const node of nodes) {
    if (!node) continue
    if (node.type === 'paragraph') {
      parts.push(serializeInline(node.content, false))
      continue
    }
    if (node.type === 'heading') {
      const level = Math.min(4, Math.max(1, Number(node.attrs?.level) || 1))
      parts.push(`${'#'.repeat(level)} ${serializeInline(node.content, false)}`)
      continue
    }
    if (node.type === 'horizontalRule') {
      parts.push('---')
      continue
    }
    if (node.type === 'image') {
      const src = node.attrs?.mdSrc || node.attrs?.src || ''
      const alt = String(node.attrs?.alt ?? '').replace(/[[]]/g, '')
      const title = node.attrs?.title ? ` "${String(node.attrs.title).replace(/"/g, '\\"')}"` : ''
      parts.push(`![${alt}](${src}${title})`)
      continue
    }
    if (node.type === 'codeBlock') {
      const lang = String(node.attrs?.language ?? '').trim()
      const text = (node.content ?? []).map(c => c.text ?? '').join('')
      let fence = '```'
      while (text.includes(fence)) fence += '`'
      parts.push(`${fence}${lang}\n${text}\n${fence}`)
      continue
    }
    if (node.type === 'blockquote') {
      const inner = serializeBlocks(node.content, '')
      parts.push(inner.split('\n').map(l => (l ? `> ${l}` : '>')).join('\n'))
      continue
    }
    if (node.type === 'callout') {
      const kind = String(node.attrs?.kind || 'note').toUpperCase()
      const inner = serializeBlocks(node.content, '')
      const bodyLines = inner ? inner.split('\n').map(l => (l ? `> ${l}` : '>')) : ['>']
      parts.push([`> [!${kind}]`, ...bodyLines].join('\n'))
      continue
    }
    if (node.type === 'bulletList' || node.type === 'orderedList' || node.type === 'taskList') {
      parts.push(serializeList(node, indent))
      continue
    }
    if (node.type === 'table') {
      parts.push(serializeTable(node))
      continue
    }
  }
  return parts.join('\n\n')
}

function serializeList(listNode, indent = '') {
  const items = listNode.content ?? []
  const start = Number(listNode.attrs?.start) || 1
  const lines = []
  items.forEach((item, idx) => {
    const marker = listNode.type === 'orderedList'
      ? `${start + idx}. `
      : listNode.type === 'taskList'
        ? `- [${item.attrs?.checked ? 'x' : ' '}] `
        : '- '
    const children = item.content ?? []
    const childIndent = `${indent}  `
    if (children.length === 0) {
      lines.push(`${indent}${marker}`)
      return
    }
    const first = children[0]
    const firstText = first.type === 'paragraph'
      ? serializeInline(first.content, false)
      : serializeBlocks([first], childIndent)
    const firstLines = firstText.split('\n')
    lines.push(`${indent}${marker}${firstLines[0] ?? ''}`)
    for (let k = 1; k < firstLines.length; k += 1) {
      lines.push(`${childIndent}${firstLines[k]}`)
    }
    for (let c = 1; c < children.length; c += 1) {
      const child = children[c]
      if (child.type === 'bulletList' || child.type === 'orderedList' || child.type === 'taskList') {
        lines.push(serializeList(child, childIndent))
      } else {
        const sub = serializeBlocks([child], childIndent)
        for (const sl of sub.split('\n')) lines.push(sl ? `${childIndent}${sl}` : '')
      }
    }
  })
  return lines.join('\n')
}

function serializeTable(tableNode) {
  const rows = (tableNode.content ?? []).filter(r => r.type === 'tableRow')
  if (rows.length === 0) return ''
  const matrix = rows.map(row => (row.content ?? []).map(cell => {
    const paragraphs = (cell.content ?? []).map(blk => {
      if (blk.type === 'paragraph') return serializeInline(blk.content, true)
      return serializeBlocks([blk], '').replace(/\|/g, '\\|').replace(/\n/g, '<br>')
    })
    return paragraphs.join('<br>').trim()
  }))
  const colCount = Math.max(...matrix.map(r => r.length), 1)
  const padRow = cells => `| ${Array.from({ length: colCount }, (_, i) => cells[i] ?? '').join(' | ')} |`
  const sep = `| ${Array.from({ length: colCount }, () => '---').join(' | ')} |`
  const lines = [padRow(matrix[0]), sep]
  for (let r = 1; r < matrix.length; r += 1) lines.push(padRow(matrix[r]))
  return lines.join('\n')
}

export function proseMirrorDocToMarkdown(doc) {
  if (!doc || !Array.isArray(doc.content)) return ''
  return serializeBlocks(doc.content, '').replace(/\n{3,}/g, '\n\n').trim()
}
