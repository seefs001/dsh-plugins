const DEFAULT_FUZZY_THRESHOLD = 0.95
const IDENT_SAFE_FUZZY_THRESHOLD = 0.92
const DOMINANT_FUZZY_MIN = 0.97
const DOMINANT_FUZZY_DELTA = 0.08
const MAX_FUZZY_SCAN_LINES = 20_000
const FULL_CLOSEST_SCAN_LIMIT = 2_000
const TOP_CLOSEST_CANDIDATES = 32
const LONG_LINE_CAP = 256
const MAX_POSTING_LIST = 512
const MAX_EXACT_LINE_HITS = 64
const MAX_LINE_TOKENS = 12
const MAX_DIAGNOSTIC_FAILURES = 5
const MAX_DIFF_PREVIEW_LINES = 3
const MAX_OCCURRENCE_PREVIEWS = 4
const MAX_PREVIEW_LINE_CHARS = 140
const CLOSER_LINE_RE = /^[\]})]+/u
const CONTINUATION_CLOSER_RE = /^\}\s*(?:else\b|catch\b|finally\b|while\b)/u
const BARE_IDENT_RE = /^[\p{L}\p{N}_]+$/u
const IDENT_CHAR_RE = /[\p{L}\p{N}_]/u
const LINE_SEARCH_INDEX_CACHE = new WeakMap()

let levPrevBuf = new Int32Array(512)
let levCurrBuf = new Int32Array(512)

const NON_ASCII_RE = /[\u0080-\uffff]/
const EMPTY_LINE_END_EXTENTS = new Map()

function hasTrailingAsciiWs(str) {
  const len = str.length
  if (len === 0) return false
  const last = str.charCodeAt(len - 1)
  if (last === 32 || last === 9) return true
  return str.indexOf(' \n') !== -1 || str.indexOf('\t\n') !== -1
}

function hasNonAscii(str) {
  return NON_ASCII_RE.test(str)
}

export function normalizeLineEnding(text) {
  return String(text ?? '').replace(/\r\n/g, '\n')
}

export function normalizeUnicode(text) {
  const str = String(text ?? '')
  if (!hasNonAscii(str)) return str
  return str
    .normalize('NFKC')
    .replace(/[\u2018\u2019\u201A\u201B]/gu, "'")
    .replace(/[\u201C\u201D\u201E\u201F]/gu, '"')
    .replace(/[\u2010\u2011\u2012\u2013\u2014\u2015\u2212]/gu, '-')
    .replace(/[\u00A0\u2002-\u200A\u202F\u205F\u3000]/gu, ' ')
}

export function wordSignature(text) {
  return (normalizeUnicode(text).match(/[\p{L}\p{N}_]+/gu) ?? []).join('\0')
}

function leadingIndent(line) {
  return /^[ \t]*/u.exec(line)?.[0] ?? ''
}

function indentWidth(indent) {
  let width = 0
  for (let i = 0; i < indent.length; i++) {
    width += indent[i] === '\t' ? 4 : 1
  }
  return width
}

function makeIndent(width, useTabs) {
  if (width <= 0) return ''
  if (!useTabs) return ' '.repeat(width)
  const tabs = Math.floor(width / 4)
  const spaces = width % 4
  return '\t'.repeat(tabs) + ' '.repeat(spaces)
}

export function lineStartAt(content, offset) {
  if (offset <= 0) return 0
  const idx = content.lastIndexOf('\n', offset - 1)
  return idx === -1 ? 0 : idx + 1
}

export function lineEndAt(content, offset) {
  const idx = content.indexOf('\n', offset)
  return idx === -1 ? content.length : idx
}

export function buildLineIndex(content) {
  const lines = content.split('\n')
  const count = lines.length
  const starts = []
  const ends = []
  const trimmed = []
  starts.length = count
  ends.length = count
  trimmed.length = count
  const asciiWhole = !NON_ASCII_RE.test(content)
  let offset = 0
  for (let i = 0; i < count; i++) {
    const line = lines[i]
    starts[i] = offset
    ends[i] = offset + line.length
    trimmed[i] = asciiWhole ? line.trim() : normalizeUnicode(line).trim()
    offset = ends[i] + 1
  }
  return { lines, starts, ends, trimmed, asciiOnly: asciiWhole }
}

export function lineNumberAt(starts, offset) {
  let lo = 0
  let hi = starts.length - 1
  while (lo <= hi) {
    const mid = (lo + hi) >>> 1
    if (starts[mid] <= offset) lo = mid + 1
    else hi = mid - 1
  }
  return Math.max(1, hi + 1)
}

function trimEndAsciiSpace(line) {
  let end = line.length
  while (end > 0) {
    const code = line.charCodeAt(end - 1)
    if (code === 32 || code === 9) end--
    else break
  }
  return end === line.length ? line : line.slice(0, end)
}

function isAsciiWsCode(code) {
  return code === 32 || code === 9 || code === 10 || code === 13 || code === 12 || code === 11
}

function growInt32(buf, needed) {
  let cap = buf.length || 64
  while (cap < needed) cap *= 2
  const next = new Int32Array(cap)
  next.set(buf)
  return next
}

function buildTier2Map(source) {
  const asciiWhole = !NON_ASCII_RE.test(source)
  if (asciiWhole && !hasTrailingAsciiWs(source)) {
    return {
      text: source,
      identity: true,
      starts: null,
      ends: null,
      lineEndExtents: EMPTY_LINE_END_EXTENTS,
    }
  }
  const parts = []
  let cap = source.length + 16
  let starts = new Int32Array(cap)
  let ends = new Int32Array(cap)
  let pos = 0
  const lineEndExtents = new Map()
  let offset = 0
  const lines = source.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmedLine = trimEndAsciiSpace(line)
    const trimmedLen = trimmedLine.length
    if (trimmedLen > 0) {
      const asciiOnly = asciiWhole || !hasNonAscii(trimmedLine)
      const normLine = asciiOnly ? trimmedLine : normalizeUnicode(trimmedLine)
      if (asciiOnly || normLine === trimmedLine) {
        if (pos + trimmedLen + 1 > cap) {
          starts = growInt32(starts, pos + trimmedLen + 1)
          ends = growInt32(ends, pos + trimmedLen + 1)
          cap = starts.length
        }
        parts.push(trimmedLine)
        for (let k = 0; k < trimmedLen; k++) {
          starts[pos] = offset + k
          ends[pos] = offset + k + 1
          pos++
        }
      } else {
        let local = 0
        for (const ch of trimmedLine) {
          const charStart = offset + local
          const charEnd = charStart + ch.length
          const norm = ch.charCodeAt(0) <= 0x7f ? ch : normalizeUnicode(ch)
          if (pos + norm.length + 1 > cap) {
            starts = growInt32(starts, pos + norm.length + 1)
            ends = growInt32(ends, pos + norm.length + 1)
            cap = starts.length
          }
          parts.push(norm)
          for (let k = 0; k < norm.length; k++) {
            starts[pos] = charStart
            ends[pos] = charEnd
            pos++
          }
          local += ch.length
        }
      }
    }
    const lineEndNoNl = offset + line.length
    if (trimmedLen < line.length) {
      lineEndExtents.set(pos, lineEndNoNl)
    }
    if (i < lines.length - 1) {
      if (pos + 1 > cap) {
        starts = growInt32(starts, pos + 1)
        ends = growInt32(ends, pos + 1)
        cap = starts.length
      }
      parts.push('\n')
      starts[pos] = lineEndNoNl
      ends[pos] = lineEndNoNl + 1
      pos++
    }
    offset = lineEndNoNl + 1
  }
  return {
    text: parts.join(''),
    starts: starts.subarray(0, pos),
    ends: ends.subarray(0, pos),
    lineEndExtents,
  }
}

function normalizeTier2String(text) {
  return normalizeUnicode(text)
    .split('\n')
    .map(line => trimEndAsciiSpace(line))
    .join('\n')
}

function buildWhitespaceStrippedMap(source) {
  const parts = []
  let cap = source.length + 16
  let starts = new Int32Array(cap)
  let pos = 0

  if (!NON_ASCII_RE.test(source)) {
    let runStart = -1
    for (let i = 0; i < source.length; i++) {
      if (isAsciiWsCode(source.charCodeAt(i))) {
        if (runStart !== -1) {
          parts.push(source.slice(runStart, i))
          runStart = -1
        }
        continue
      }
      if (runStart === -1) runStart = i
      starts[pos] = i
      pos++
    }
    if (runStart !== -1) parts.push(source.slice(runStart))
    return { text: parts.join(''), starts: starts.subarray(0, pos), ends: null, unitEnds: true }
  }

  let ends = new Int32Array(cap)

  let offset = 0
  const lines = source.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const asciiOnly = !hasNonAscii(line)
    const normLine = asciiOnly ? line : normalizeUnicode(line)
    if (asciiOnly || normLine === line) {
      let runStart = -1
      for (let k = 0; k < line.length; k++) {
        if (isAsciiWsCode(line.charCodeAt(k))) {
          if (runStart !== -1) {
            parts.push(line.slice(runStart, k))
            runStart = -1
          }
          continue
        }
        if (runStart === -1) runStart = k
        if (pos + 1 > cap) {
          starts = growInt32(starts, pos + 1)
          ends = growInt32(ends, pos + 1)
          cap = starts.length
        }
        starts[pos] = offset + k
        ends[pos] = offset + k + 1
        pos++
      }
      if (runStart !== -1) parts.push(line.slice(runStart))
    } else {
      let local = 0
      for (const ch of line) {
        const charStart = offset + local
        const charEnd = charStart + ch.length
        local += ch.length
        if (ch.length === 1 && isAsciiWsCode(ch.charCodeAt(0))) continue
        const norm = ch.charCodeAt(0) <= 0x7f ? ch : normalizeUnicode(ch)
        for (let k = 0; k < norm.length; k++) {
          const out = norm[k]
          if (isAsciiWsCode(out.charCodeAt(0))) continue
          if (pos + 1 > cap) {
            starts = growInt32(starts, pos + 1)
            ends = growInt32(ends, pos + 1)
            cap = starts.length
          }
          parts.push(out)
          starts[pos] = charStart
          ends[pos] = charEnd
          pos++
        }
      }
    }
    offset += line.length + 1
  }
  return { text: parts.join(''), starts: starts.subarray(0, pos), ends: ends.subarray(0, pos) }
}

function stripAsciiWhitespace(text) {
  return normalizeUnicode(text).replace(/[ \t\n\r\f\v]+/gu, '')
}

function levenshteinBounded(a, b, maxDist) {
  const lenA = a.length
  const lenB = b.length
  if (Math.abs(lenA - lenB) > maxDist) return maxDist + 1
  if (lenA === 0) return lenB
  if (lenB === 0) return lenA
  const needed = lenB + 1
  if (levPrevBuf.length < needed) {
    let cap = levPrevBuf.length
    while (cap < needed) cap *= 2
    levPrevBuf = new Int32Array(cap)
    levCurrBuf = new Int32Array(cap)
  }
  let prev = levPrevBuf
  let curr = levCurrBuf
  for (let j = 0; j <= lenB; j++) prev[j] = j
  for (let i = 1; i <= lenA; i++) {
    const startJ = Math.max(1, i - maxDist)
    const endJ = Math.min(lenB, i + maxDist)
    curr[0] = i
    if (startJ > 1) curr[startJ - 1] = maxDist + 1
    let rowMin = maxDist + 1
    const chA = a.charCodeAt(i - 1)
    for (let j = startJ; j <= endJ; j++) {
      const cost = chA === b.charCodeAt(j - 1) ? 0 : 1
      const del = prev[j] + 1
      const ins = curr[j - 1] + 1
      const sub = prev[j - 1] + cost
      const best = del < ins ? (del < sub ? del : sub) : (ins < sub ? ins : sub)
      curr[j] = best
      if (best < rowMin) rowMin = best
    }
    if (endJ < lenB) curr[endJ + 1] = maxDist + 1
    if (rowMin > maxDist) return maxDist + 1
    const swap = prev
    prev = curr
    curr = swap
  }
  return prev[lenB]
}

function longLineSimilarity(a, b) {
  if (a === b) return 1
  const maxLen = Math.max(a.length, b.length)
  if (maxLen === 0) return 1
  const minLen = Math.min(a.length, b.length)
  let prefix = 0
  while (prefix < minLen && a.charCodeAt(prefix) === b.charCodeAt(prefix)) prefix++
  let suffix = 0
  const rem = minLen - prefix
  while (suffix < rem && a.charCodeAt(a.length - 1 - suffix) === b.charCodeAt(b.length - 1 - suffix)) suffix++
  const affixRatio = (prefix + suffix) / maxLen
  const tokA = new Set(a.slice(0, 1024).match(/[\p{L}\p{N}_]{2,}/gu) ?? [])
  const tokB = new Set(b.slice(0, 1024).match(/[\p{L}\p{N}_]{2,}/gu) ?? [])
  if (tokA.size === 0 && tokB.size === 0) return affixRatio
  let inter = 0
  for (const tok of tokA) if (tokB.has(tok)) inter++
  const union = tokA.size + tokB.size - inter
  const jaccard = union > 0 ? inter / union : 0
  return Math.max(affixRatio, jaccard)
}

function lineSimilarity(a, b) {
  if (a === b) return 1
  const maxLen = Math.max(a.length, b.length)
  if (maxLen === 0) return 1
  if (maxLen > LONG_LINE_CAP) return longLineSimilarity(a, b)
  const dist = levenshteinBounded(a, b, maxLen)
  return Math.max(0, 1 - dist / maxLen)
}

function windowSimilarity(contentTrimmed, patternTrimmed, startIndex, minScore) {
  const count = patternTrimmed.length
  let total = 0
  for (let offset = 0; offset < count; offset++) {
    const line = contentTrimmed[startIndex + offset]
    const pat = patternTrimmed[offset]
    if (line === pat) {
      total += 1
      continue
    }
    const remaining = count - offset - 1
    const maxLen = Math.max(line.length, pat.length)
    const upper = maxLen === 0 ? 1 : 1 - Math.abs(line.length - pat.length) / maxLen
    if ((total + upper + remaining) / count < minScore) return 0
    if (maxLen > LONG_LINE_CAP) {
      total += longLineSimilarity(line, pat)
    } else if (upper > 0) {
      const maxAllowedDist = Math.floor(maxLen * (1 - Math.max(0, minScore * count - total - remaining)))
      if (maxAllowedDist < 0) return 0
      const dist = levenshteinBounded(line, pat, Math.min(maxLen, maxAllowedDist + 1))
      if (dist <= maxLen) total += Math.max(0, 1 - dist / maxLen)
    }
    if ((total + remaining) / count < minScore) return 0
  }
  return total / count
}

function exactPositions(haystack, needle, nonOverlapping) {
  const hits = []
  let pos = 0
  const step = nonOverlapping ? Math.max(1, needle.length) : 1
  while (pos <= haystack.length) {
    const found = haystack.indexOf(needle, pos)
    if (found === -1) break
    hits.push(found)
    pos = found + step
  }
  return hits
}

function wholeWordExactPositions(haystack, needle) {
  const hits = []
  let pos = 0
  while (pos <= haystack.length) {
    const found = haystack.indexOf(needle, pos)
    if (found === -1) break
    const leftOk = found === 0 || !IDENT_CHAR_RE.test(haystack[found - 1])
    const rightIdx = found + needle.length
    const rightOk = rightIdx >= haystack.length || !IDENT_CHAR_RE.test(haystack[rightIdx])
    if (leftOk && rightOk) {
      hits.push(found)
      pos = rightIdx
    } else {
      pos = found + 1
    }
  }
  return hits
}

function dedupeSpans(spans) {
  const seen = new Set()
  const out = []
  for (const span of spans) {
    const key = `${span.start}:${span.end}`
    if (seen.has(key)) continue
    seen.add(key)
    out.push(span)
  }
  return out
}

function filterNonOverlapping(spans) {
  const sorted = spans.toSorted((a, b) => a.start - b.start || a.end - b.end)
  const out = []
  let cursor = -1
  for (const span of sorted) {
    if (span.start >= cursor) {
      out.push(span)
      cursor = span.end
    }
  }
  return out
}

function firstNonEmptyLineInfo(text) {
  const lines = text.split('\n')
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().length > 0) {
      return { index: i, line: lines[i], indent: leadingIndent(lines[i]) }
    }
  }
  return null
}

function disambiguateByIndent(content, candidates, patternText) {
  const info = firstNonEmptyLineInfo(patternText)
  if (!info) return candidates
  const narrowed = candidates.filter(candidate => {
    const slice = content.slice(candidate.start, candidate.end)
    const sliceLines = slice.split('\n')
    const targetLine = sliceLines[info.index]
    if (targetLine === undefined) return false
    const actualLine = info.index === 0
      ? content.slice(lineStartAt(content, candidate.start), lineEndAt(content, candidate.start))
      : targetLine
    return leadingIndent(actualLine) === info.indent
  })
  return narrowed.length > 0 ? narrowed : candidates
}

function computeSpanFromLines(content, lineIndex, startLine, lineCount, hasTrailingNewline) {
  const start = lineIndex.starts[startLine]
  const lastEnd = lineIndex.ends[startLine + lineCount - 1]
  const end = hasTrailingNewline && lastEnd < content.length && content[lastEnd] === '\n'
    ? lastEnd + 1
    : lastEnd
  return { start, end }
}

function isEllipsisLine(line) {
  return line.trim() === '…'
}

function parseEllipsisPattern(oldText) {
  const lines = oldText.split('\n')
  if (!lines.some(isEllipsisLine)) return null
  const segments = []
  const gaps = []
  let current = []
  for (let i = 0; i < lines.length; i++) {
    if (isEllipsisLine(lines[i])) {
      segments.push(current.join('\n'))
      gaps.push({ index: gaps.length })
      current = []
    } else {
      current.push(lines[i])
    }
  }
  segments.push(current.join('\n'))
  if (segments.some(seg => seg.trim().length === 0)) {
    return { invalid: 'Ellipsis line "…" must have non-empty anchor text both before and after it.' }
  }
  const blockGaps = gaps.map((_, idx) => {
    const openLines = segments[idx].split('\n')
    const closeLines = segments[idx + 1].split('\n')
    const openLine = openLines.toReversed().find(l => l.trim().length > 0) ?? ''
    const closeLine = closeLines.find(l => l.trim().length > 0) ?? ''
    const openIndent = indentWidth(leadingIndent(openLine))
    const closeIndent = indentWidth(leadingIndent(closeLine))
    const closeTrimmed = closeLine.trim()
    return {
      openIndent,
      closeIndent,
      sameIndent: openIndent === closeIndent,
      isCloser: CLOSER_LINE_RE.test(closeTrimmed),
      authoredContinuation: CONTINUATION_CLOSER_RE.test(closeTrimmed),
    }
  })
  return { segments, blockGaps }
}

function braceDeltaOfLine(line) {
  let delta = 0
  let quote = 0
  let inBlockComment = false
  for (let i = 0; i < line.length; i++) {
    const code = line.charCodeAt(i)
    if (inBlockComment) {
      if (code === 42 && line.charCodeAt(i + 1) === 47) {
        inBlockComment = false
        i++
      }
      continue
    }
    if (quote !== 0) {
      if (code === 92) {
        i++
        continue
      }
      if (code === quote) quote = 0
      continue
    }
    if (code === 92) {
      i++
      continue
    }
    if (code === 47) {
      const next = line.charCodeAt(i + 1)
      if (next === 47) break
      if (next === 42) {
        inBlockComment = true
        i++
        continue
      }
    }
    if (code === 39 || code === 34 || code === 96) {
      quote = code
      continue
    }
    if (code === 123) delta++
    else if (code === 125) delta--
  }
  return delta
}

function braceDeltaOfLines(lines, startIdx, endIdx) {
  let delta = 0
  for (let i = startIdx; i <= endIdx; i++) {
    delta += braceDeltaOfLine(lines[i] ?? '')
  }
  return delta
}

function isCommentOnlyTrimmed(trimmed) {
  return trimmed.startsWith('//') || trimmed.startsWith('#') || trimmed.startsWith('/*') || trimmed.startsWith('*')
}

function isLineAlignedSpan(content, span, seg) {
  if (span.start !== lineStartAt(content, span.start)) return false
  if (seg.endsWith('\n')) {
    return span.end > span.start && content[span.end - 1] === '\n'
  }
  return span.end === lineEndAt(content, span.end)
}

function alignWhitespaceSpanToLine(content, span, seg) {
  let { start, end } = span
  const ls = lineStartAt(content, start)
  if (/^[ \t]*$/u.test(content.slice(ls, start))) start = ls
  if (!seg.endsWith('\n')) {
    const le = lineEndAt(content, end)
    if (/^[ \t]*$/u.test(content.slice(end, le))) end = le
  }
  return start === span.start && end === span.end ? span : { ...span, start, end }
}

function closesBlockMatch(content, lineIndex, openSpan, closeSpan, gapMeta) {
  const openFirstIdx = lineNumberAt(lineIndex.starts, openSpan.start) - 1
  const openLastPos = openSpan.end > openSpan.start ? openSpan.end - 1 : openSpan.start
  const openLastIdx = lineNumberAt(lineIndex.starts, openLastPos) - 1
  const closeIdx = lineNumberAt(lineIndex.starts, closeSpan.start) - 1
  const openFirstLine = lineIndex.lines[openFirstIdx] ?? ''
  const openLastLine = lineIndex.lines[openLastIdx] ?? ''
  const closeLine = lineIndex.lines[closeIdx] ?? ''
  const actualFirstIndent = indentWidth(leadingIndent(openFirstLine))
  const actualOpenIndent = indentWidth(leadingIndent(openLastLine))
  const actualCloseIndent = indentWidth(leadingIndent(closeLine))
  const closeTrimmed = closeLine.trim()
  const openLastTrimmed = openLastLine.trim()

  if (gapMeta?.isCloser) {
    const refIndent = gapMeta.sameIndent ? actualOpenIndent : Math.min(actualFirstIndent, actualOpenIndent)
    if (gapMeta.sameIndent && actualCloseIndent !== actualOpenIndent && actualCloseIndent !== actualFirstIndent) return false
    if (!gapMeta.sameIndent && gapMeta.closeIndent <= gapMeta.openIndent && actualCloseIndent > actualOpenIndent) {
      return false
    }
    if (!gapMeta.authoredContinuation && CONTINUATION_CLOSER_RE.test(closeTrimmed)) return false
    if (gapMeta.sameIndent && actualCloseIndent > refIndent) return false
  }

  const prevBraceDelta = braceDeltaOfLines(lineIndex.lines, openFirstIdx, openLastIdx)
  const prevOpensColon = openLastTrimmed.endsWith(':') && prevBraceDelta === 0
  const minBlockIndent = Math.min(actualFirstIndent, actualOpenIndent, actualCloseIndent)
  let depth = prevBraceDelta

  for (let l = openLastIdx + 1; l < closeIdx; l++) {
    const raw = lineIndex.lines[l] ?? ''
    const trimmed = raw.trim()
    if (trimmed.length === 0 || isCommentOnlyTrimmed(trimmed)) continue
    const ind = indentWidth(leadingIndent(raw))
    depth += braceDeltaOfLine(raw)
    if (prevBraceDelta > 0) {
      if (depth <= 0) return false
    } else if (prevOpensColon) {
      if (ind <= actualFirstIndent) return false
    } else {
      if (gapMeta && gapMeta.closeIndent >= gapMeta.openIndent && depth < 0) return false
      if (minBlockIndent > 0 && ind < minBlockIndent) return false
      if (minBlockIndent === 0 && CLOSER_LINE_RE.test(trimmed) && !CONTINUATION_CLOSER_RE.test(trimmed) && depth < 0) {
        return false
      }
    }
  }

  if (gapMeta && !gapMeta.isCloser) {
    if (prevBraceDelta === 0 && gapMeta.closeIndent <= gapMeta.openIndent && depth > 0) {
      return false
    }
    if (prevBraceDelta > 0 && depth <= 0) {
      return false
    }
  }

  return true
}

function collectSegmentOccurrences(content, lineIndex, caches, segment, mode) {
  if (mode === 'exact') {
    return exactPositions(content, segment, false).map(pos => ({
      start: pos,
      end: pos + segment.length,
      tier: 'exact',
      confidence: 1,
    }))
  }
  if (mode === 'normalized') {
    const map = caches.tier2 ?? (caches.tier2 = buildTier2Map(content))
    const needle = normalizeTier2String(segment)
    if (!needle) return []
    const hits = exactPositions(map.text, needle, false)
    if (map.identity) {
      return hits.map(pos => ({ start: pos, end: pos + needle.length, tier: 'normalized', confidence: 0.99 }))
    }
    const extendLineEnd = !needle.endsWith('\n')
    return dedupeSpans(hits.map(pos => {
      const endIdx = pos + needle.length
      let end = map.ends[endIdx - 1]
      if (extendLineEnd && map.lineEndExtents.has(endIdx)) end = map.lineEndExtents.get(endIdx)
      return { start: map.starts[pos], end, tier: 'normalized', confidence: 0.99 }
    }))
  }
  if (mode === 'indent') {
    const hasTrailingNewline = segment.endsWith('\n')
    const rawLines = hasTrailingNewline ? segment.slice(0, -1).split('\n') : segment.split('\n')
    const trimmedPat = rawLines.map(l => normalizeUnicode(l).trim())
    if (trimmedPat.every(l => l.length === 0)) return []
    const out = []
    const limit = lineIndex.lines.length - trimmedPat.length
    for (let i = 0; i <= limit; i++) {
      let ok = true
      for (let k = 0; k < trimmedPat.length; k++) {
        if (lineIndex.trimmed[i + k] !== trimmedPat[k]) {
          ok = false
          break
        }
      }
      if (ok) {
        const span = computeSpanFromLines(content, lineIndex, i, trimmedPat.length, hasTrailingNewline)
        out.push({ ...span, tier: 'indent', confidence: 0.98 })
      }
    }
    return out
  }
  if (mode === 'whitespace') {
    const needle = stripAsciiWhitespace(segment)
    if (needle.length < 4) return []
    const map = caches.ws ?? (caches.ws = buildWhitespaceStrippedMap(content))
    const hits = exactPositions(map.text, needle, false)
    const expectedWordSig = wordSignature(segment)
    const startsWithIdent = IDENT_CHAR_RE.test(segment.trimStart()[0] ?? '')
    const endsWithIdent = IDENT_CHAR_RE.test(segment.trimEnd().at(-1) ?? '')
    const hasLeadingWs = /^[ \t]/u.test(segment)
    const hasTrailingNewline = segment.endsWith('\n')
    const spans = []
    for (const pos of hits) {
      let start = map.starts[pos]
      const lastPos = pos + needle.length - 1
      let end = map.unitEnds ? map.starts[lastPos] + 1 : map.ends[lastPos]
      if (startsWithIdent && start > 0 && IDENT_CHAR_RE.test(content[start - 1])) continue
      if (endsWithIdent && end < content.length && IDENT_CHAR_RE.test(content[end])) continue
      if (wordSignature(content.slice(start, end)) !== expectedWordSig) continue
      if (hasLeadingWs || segment.includes('\n')) {
        const ls = lineStartAt(content, start)
        if (/^[ \t]*$/u.test(content.slice(ls, start))) start = ls
      }
      if (hasTrailingNewline && end < content.length && content[end] === '\n') end += 1
      spans.push({ start, end, tier: 'whitespace', confidence: 0.97 })
    }
    return dedupeSpans(spans)
  }
  return []
}

function locateEllipsisAnchor(content, lineIndex, caches, oldText, options) {
  const parsed = parseEllipsisPattern(oldText)
  if (parsed.invalid) return { kind: 'invalid', reason: parsed.invalid }
  const { segments, blockGaps } = parsed
  const tiers = options.allowFuzzy === false
    ? ['exact', 'normalized']
    : ['exact', 'normalized', 'indent', 'whitespace']
  let failedSegment = null

  for (const tier of tiers) {
    const segHits = segments.map(seg => {
      const raw = collectSegmentOccurrences(content, lineIndex, caches, seg, tier)
      const normalized = tier === 'whitespace'
        ? raw.map(span => alignWhitespaceSpanToLine(content, span, seg))
        : raw
      return dedupeSpans(normalized.filter(span => isLineAlignedSpan(content, span, seg)))
    })
    const missingIdx = segHits.findIndex(hits => hits.length === 0)
    if (missingIdx !== -1) {
      if (failedSegment === null) failedSegment = { index: missingIdx, text: segments[missingIdx] }
      continue
    }
    const assembled = []
    for (const first of segHits[0]) {
      let prev = first
      const chain = [first]
      let ok = true
      for (let g = 0; g < blockGaps.length; g++) {
        const nextCandidates = segHits[g + 1].filter(cand => cand.start >= prev.end)
        const chosen = nextCandidates.find(cand => closesBlockMatch(content, lineIndex, prev, cand, blockGaps[g]))
        if (!chosen) {
          ok = false
          break
        }
        chain.push(chosen)
        prev = chosen
      }
      if (!ok) continue
      const captures = []
      for (let g = 0; g < chain.length - 1; g++) {
        const gapStart = chain[g].end
        const gapEnd = chain[g + 1].start
        const prevEndedWithNl = gapStart > 0 && content[gapStart - 1] === '\n'
        const rawGap = content.slice(gapStart, gapEnd)
        let hasMiddleLines = false
        let captured = ''
        if (prevEndedWithNl) {
          if (rawGap.endsWith('\n')) {
            hasMiddleLines = true
            captured = rawGap.slice(0, -1)
          } else if (rawGap.length > 0) {
            hasMiddleLines = true
            captured = rawGap
          }
        } else if (rawGap.length >= 2 && rawGap.startsWith('\n') && rawGap.endsWith('\n')) {
          hasMiddleLines = true
          captured = rawGap.slice(1, -1)
        } else if (rawGap.length > 0 && rawGap !== '\n') {
          hasMiddleLines = true
          captured = rawGap.startsWith('\n') ? rawGap.slice(1) : rawGap
          if (captured.endsWith('\n')) captured = captured.slice(0, -1)
        }
        captures.push({ text: captured, hasMiddleLines })
      }
      assembled.push({
        start: chain[0].start,
        end: chain.at(-1).end,
        captures,
        tier: `ellipsis-${tier}`,
        confidence: chain[0].confidence,
      })
    }
    if (assembled.length === 0) continue
    const deduped = dedupeSpans(assembled)
    if (options.replaceAll) {
      return { kind: 'matched', tier: `ellipsis-${tier}`, matches: filterNonOverlapping(deduped) }
    }
    if (deduped.length === 1) {
      return { kind: 'matched', tier: `ellipsis-${tier}`, matches: deduped }
    }
    const narrowed = disambiguateByIndent(content, deduped, segments[0])
    if (narrowed.length === 1) {
      return { kind: 'matched', tier: `ellipsis-${tier}`, matches: narrowed }
    }
    return {
      kind: 'duplicate',
      tier: `ellipsis-${tier}`,
      count: narrowed.length,
      positions: narrowed.map(c => c.start),
    }
  }

  const probeText = failedSegment ? failedSegment.text : segments[0]
  const closest = findClosestBlock(content, lineIndex, probeText)
  return {
    kind: 'missing',
    reason: failedSegment
      ? `ellipsis segment ${failedSegment.index + 1} of ${segments.length} did not match`
      : 'could not pair ellipsis segments in order',
    closest,
    failedSegment,
  }
}

function extractLineTokens(line, knownAscii = false) {
  const capped = line.length > LONG_LINE_CAP ? line.slice(0, LONG_LINE_CAP) : line
  const out = []
  if (knownAscii || !NON_ASCII_RE.test(capped)) {
    let start = -1
    for (let i = 0; i <= capped.length; i++) {
      const c = i < capped.length ? capped.charCodeAt(i) : 0
      const isWord = (c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95
      if (isWord) {
        if (start === -1) start = i
      } else if (start !== -1) {
        if (i - start >= 3) {
          const tok = capped.slice(start, i)
          if (!out.includes(tok)) {
            out.push(tok)
            if (out.length >= MAX_LINE_TOKENS) break
          }
        }
        start = -1
      }
    }
    return out
  }
  const seen = new Set()
  const matches = capped.match(/[\p{L}\p{N}_]{3,}/gu)
  if (!matches) return out
  for (const tok of matches) {
    if (seen.has(tok)) continue
    seen.add(tok)
    out.push(tok)
    if (out.length >= MAX_LINE_TOKENS) break
  }
  return out
}

function getLineSearchIndex(lineIndex) {
  const cached = LINE_SEARCH_INDEX_CACHE.get(lineIndex)
  if (cached) return cached
  const postings = new Map()
  const exactLines = new Map()
  const trimmed = lineIndex.trimmed
  const asciiOnly = lineIndex.asciiOnly === true
  for (let i = 0; i < trimmed.length; i++) {
    const line = trimmed[i]
    if (line.length < 3) continue
    const exactKey = line.length > LONG_LINE_CAP ? line.slice(0, LONG_LINE_CAP) : line
    let exactList = exactLines.get(exactKey)
    if (exactList === undefined) {
      exactList = [i]
      exactLines.set(exactKey, exactList)
    } else if (exactList !== null) {
      if (exactList.length >= MAX_EXACT_LINE_HITS) exactLines.set(exactKey, null)
      else exactList.push(i)
    }
    const tokens = extractLineTokens(line, asciiOnly)
    for (let t = 0; t < tokens.length; t++) {
      const tok = tokens[t]
      const list = postings.get(tok)
      if (list === undefined) {
        postings.set(tok, [i])
      } else if (list !== null) {
        if (list.length >= MAX_POSTING_LIST) postings.set(tok, null)
        else list.push(i)
      }
    }
  }
  const built = { postings, exactLines }
  LINE_SEARCH_INDEX_CACHE.set(lineIndex, built)
  return built
}

function selectTopCandidateWindows(lineIndex, patSlice, limit) {
  const idx = getLineSearchIndex(lineIndex)
  const votes = new Map()
  const queryLists = []

  for (let offset = 0; offset < patSlice.length; offset++) {
    const pat = patSlice[offset]
    if (pat.length < 3) continue
    const exactKey = pat.length > LONG_LINE_CAP ? pat.slice(0, LONG_LINE_CAP) : pat
    const exactHits = idx.exactLines.get(exactKey)
    if (exactHits && exactHits.length > 0) {
      for (let h = 0; h < exactHits.length; h++) {
        const winStart = exactHits[h] - offset
        if (winStart < 0 || winStart > limit) continue
        votes.set(winStart, (votes.get(winStart) ?? 0) + 12)
      }
    }
    const tokens = extractLineTokens(pat)
    for (let t = 0; t < tokens.length; t++) {
      const list = idx.postings.get(tokens[t])
      if (list && list.length > 0) {
        queryLists.push({ list, offset })
      }
    }
  }

  queryLists.sort((a, b) => a.list.length - b.list.length)
  const capLists = Math.min(queryLists.length, 24)
  for (let q = 0; q < capLists; q++) {
    const { list, offset } = queryLists[q]
    const weight = Math.max(1, 10 - Math.floor(Math.log2(list.length + 1)))
    for (let h = 0; h < list.length; h++) {
      const winStart = list[h] - offset
      if (winStart < 0 || winStart > limit) continue
      votes.set(winStart, (votes.get(winStart) ?? 0) + weight)
    }
  }

  if (votes.size === 0) return []
  const top = []
  for (const [winStart, score] of votes) {
    if (top.length < TOP_CLOSEST_CANDIDATES) {
      top.push({ winStart, score })
      if (top.length === TOP_CLOSEST_CANDIDATES) {
        top.sort((a, b) => b.score - a.score || a.winStart - b.winStart)
      }
    } else if (score > top[TOP_CLOSEST_CANDIDATES - 1].score) {
      let pos = TOP_CLOSEST_CANDIDATES - 1
      while (pos > 0 && score > top[pos - 1].score) {
        top[pos] = top[pos - 1]
        pos--
      }
      top[pos] = { winStart, score }
    }
  }
  if (top.length < TOP_CLOSEST_CANDIDATES) {
    top.sort((a, b) => b.score - a.score || a.winStart - b.winStart)
  }
  return top.map(entry => entry.winStart)
}

function locateFuzzyLines(content, lineIndex, oldText, threshold) {
  const hasTrailingNewline = oldText.endsWith('\n')
  const rawPatternLines = hasTrailingNewline ? oldText.slice(0, -1).split('\n') : oldText.split('\n')
  const patternTrimmed = rawPatternLines.map(l => normalizeUnicode(l).trim())
  const nonWsLen = stripAsciiWhitespace(oldText).length
  if (nonWsLen < 12 || patternTrimmed.length === 0 || patternTrimmed.length > lineIndex.lines.length) {
    return null
  }
  if (lineIndex.lines.length > MAX_FUZZY_SCAN_LINES) return null
  const oldSig = wordSignature(oldText)
  const identFloor = Math.min(IDENT_SAFE_FUZZY_THRESHOLD, threshold)
  const limit = lineIndex.lines.length - patternTrimmed.length
  const candidates = []
  const oldTokens = oldSig ? oldSig.split('\0') : []
  let anchorToken = ''
  for (let t = 0; t < oldTokens.length; t++) {
    if (oldTokens[t].length > anchorToken.length) anchorToken = oldTokens[t]
  }
  const winCount = patternTrimmed.length

  for (let i = 0; i <= limit; i++) {
    if (anchorToken.length >= 2) {
      let hasAnchor = false
      for (let k = 0; k < winCount; k++) {
        if (lineIndex.trimmed[i + k].includes(anchorToken)) {
          hasAnchor = true
          break
        }
      }
      if (!hasAnchor) continue
    }
    const score = windowSimilarity(lineIndex.trimmed, patternTrimmed, i, identFloor)
    if (score < identFloor) continue
    const span = computeSpanFromLines(content, lineIndex, i, winCount, hasTrailingNewline)
    const slice = content.slice(span.start, span.end)
    if (wordSignature(slice) !== oldSig) continue
    candidates.push({ ...span, tier: 'fuzzy-ident', confidence: score, line: i })
  }

  if (candidates.length === 0) return null
  const ranked = candidates.toSorted((a, b) => b.confidence - a.confidence || a.start - b.start)
  const distinct = []
  for (const cand of ranked) {
    if (distinct.some(kept => cand.start < kept.end && kept.start < cand.end)) continue
    distinct.push(cand)
  }
  if (distinct.length === 1) {
    return { kind: 'matched', tier: distinct[0].tier, matches: [{ ...distinct[0], captures: [] }] }
  }
  const [best, second] = distinct
  if (best.confidence >= Math.max(threshold, DOMINANT_FUZZY_MIN) && best.confidence - second.confidence >= DOMINANT_FUZZY_DELTA) {
    return { kind: 'matched', tier: best.tier, matches: [{ ...best, captures: [] }] }
  }
  return {
    kind: 'duplicate',
    tier: 'fuzzy',
    count: distinct.length,
    positions: distinct.map(c => c.start),
  }
}

export function findClosestBlock(content, lineIndex, oldText) {
  if (!oldText || lineIndex.lines.length === 0) return null
  const hasTrailingNewline = oldText.endsWith('\n')
  const rawPatternLines = hasTrailingNewline ? oldText.slice(0, -1).split('\n') : oldText.split('\n')
  const patternTrimmed = rawPatternLines.map(l => normalizeUnicode(l).trim())
  if (patternTrimmed.length === 0) return null
  const winSize = Math.min(patternTrimmed.length, lineIndex.lines.length)
  if (lineIndex.lines.length > MAX_FUZZY_SCAN_LINES) return findHintClosest(content, lineIndex, rawPatternLines)
  const patSlice = patternTrimmed.slice(0, winSize)
  const limit = lineIndex.lines.length - winSize
  let bestScore = 0.35
  let bestLine = -1
  if (lineIndex.lines.length <= FULL_CLOSEST_SCAN_LIMIT) {
    for (let i = 0; i <= limit; i++) {
      const score = windowSimilarity(lineIndex.trimmed, patSlice, i, bestScore)
      if (score > bestScore) {
        bestScore = score
        bestLine = i
      }
    }
  } else {
    const candidateStarts = selectTopCandidateWindows(lineIndex, patSlice, limit)
    for (let c = 0; c < candidateStarts.length; c++) {
      const i = candidateStarts[c]
      const score = windowSimilarity(lineIndex.trimmed, patSlice, i, bestScore)
      if (score > bestScore) {
        bestScore = score
        bestLine = i
      }
    }
  }
  if (bestLine < 0) return findHintClosest(content, lineIndex, rawPatternLines)
  const actualLines = lineIndex.lines.slice(bestLine, bestLine + winSize)
  return {
    startLine: bestLine + 1,
    endLine: bestLine + winSize,
    confidence: bestScore,
    expectedLines: rawPatternLines.slice(0, winSize),
    actualLines,
  }
}

function findHintClosest(content, lineIndex, rawPatternLines) {
  const hints = []
  for (const line of rawPatternLines.slice(0, 6)) {
    const trimmed = line.trim()
    if (trimmed.length >= 3) hints.push(trimmed)
  }
  const firstTokens = (rawPatternLines[0]?.match(/[\p{L}\p{N}_]+/gu) ?? []).filter(t => t.length >= 3)
  hints.push(...firstTokens.slice(0, 4))
  for (const hint of hints) {
    const pos = content.indexOf(hint)
    if (pos < 0) continue
    const lineIdx = lineNumberAt(lineIndex.starts, pos) - 1
    const winSize = Math.min(rawPatternLines.length, lineIndex.lines.length - lineIdx)
    const actualLines = lineIndex.lines.slice(lineIdx, lineIdx + Math.max(1, winSize))
    const expectedLines = rawPatternLines.slice(0, actualLines.length)
    let score = 0
    for (let i = 0; i < actualLines.length; i++) {
      score += lineSimilarity(normalizeUnicode(actualLines[i]).trim(), normalizeUnicode(expectedLines[i]).trim())
    }
    return {
      startLine: lineIdx + 1,
      endLine: lineIdx + actualLines.length,
      confidence: score / actualLines.length,
      expectedLines,
      actualLines,
    }
  }
  return null
}

export function locateAnchor(content, oldText, options = {}, shared = {}) {
  if (typeof oldText !== 'string' || oldText.length === 0) {
    return { kind: 'invalid', reason: 'oldText must not be empty' }
  }
  const lineIndex = shared.lineIndex ?? buildLineIndex(content)
  const caches = shared.caches ?? {}
  if (oldText.split('\n').some(isEllipsisLine)) {
    return locateEllipsisAnchor(content, lineIndex, caches, oldText, options)
  }
  if (options.replaceAll && options.wholeWordBareIdentifier && BARE_IDENT_RE.test(oldText)) {
    const positions = wholeWordExactPositions(content, oldText)
    if (positions.length > 0) {
      return {
        kind: 'matched',
        tier: 'exact-word',
        matches: positions.map(pos => ({ start: pos, end: pos + oldText.length, captures: [], tier: 'exact-word', confidence: 1 })),
      }
    }
    return { kind: 'missing', reason: 'no whole-word match found', closest: findClosestBlock(content, lineIndex, oldText), failedSegment: null }
  }

  const exactHits = exactPositions(content, oldText, Boolean(options.replaceAll))
  if (exactHits.length > 0) {
    if (options.replaceAll || exactHits.length === 1) {
      return {
        kind: 'matched',
        tier: 'exact',
        matches: exactHits.map(pos => ({ start: pos, end: pos + oldText.length, captures: [], tier: 'exact', confidence: 1 })),
      }
    }
    return { kind: 'duplicate', tier: 'exact', count: exactHits.length, positions: exactHits }
  }

  const tier2Hits = collectSegmentOccurrences(content, lineIndex, caches, oldText, 'normalized')
  if (tier2Hits.length > 0) {
    const resolved = options.replaceAll ? filterNonOverlapping(tier2Hits) : tier2Hits
    if (options.replaceAll || resolved.length === 1) {
      return {
        kind: 'matched',
        tier: 'normalized',
        matches: resolved.map(item => ({ ...item, captures: [] })),
      }
    }
    return { kind: 'duplicate', tier: 'normalized', count: resolved.length, positions: resolved.map(c => c.start) }
  }

  if (options.allowFuzzy !== false) {
    const indentHits = collectSegmentOccurrences(content, lineIndex, caches, oldText, 'indent')
    if (indentHits.length > 0) {
      if (options.replaceAll) {
        return {
          kind: 'matched',
          tier: 'indent',
          matches: filterNonOverlapping(indentHits).map(item => ({ ...item, captures: [] })),
        }
      }
      if (indentHits.length === 1) {
        return { kind: 'matched', tier: 'indent', matches: [{ ...indentHits[0], captures: [] }] }
      }
      const narrowed = disambiguateByIndent(content, indentHits, oldText)
      if (narrowed.length === 1) {
        return { kind: 'matched', tier: 'indent', matches: [{ ...narrowed[0], captures: [] }] }
      }
      return { kind: 'duplicate', tier: 'indent', count: narrowed.length, positions: narrowed.map(c => c.start) }
    }

    const wsHits = collectSegmentOccurrences(content, lineIndex, caches, oldText, 'whitespace')
    if (wsHits.length > 0) {
      if (options.replaceAll) {
        return {
          kind: 'matched',
          tier: 'whitespace',
          matches: filterNonOverlapping(wsHits).map(item => ({ ...item, captures: [] })),
        }
      }
      if (wsHits.length === 1) {
        return { kind: 'matched', tier: 'whitespace', matches: [{ ...wsHits[0], captures: [] }] }
      }
      const narrowed = disambiguateByIndent(content, wsHits, oldText)
      if (narrowed.length === 1) {
        return { kind: 'matched', tier: 'whitespace', matches: [{ ...narrowed[0], captures: [] }] }
      }
      return { kind: 'duplicate', tier: 'whitespace', count: narrowed.length, positions: narrowed.map(c => c.start) }
    }

    if (!options.replaceAll) {
      const threshold = typeof options.fuzzyThreshold === 'number' ? options.fuzzyThreshold : DEFAULT_FUZZY_THRESHOLD
      const fuzzy = locateFuzzyLines(content, lineIndex, oldText, threshold)
      if (fuzzy) return fuzzy
    }
  }

  return {
    kind: 'missing',
    reason: 'no match found',
    closest: findClosestBlock(content, lineIndex, oldText),
    failedSegment: null,
  }
}

function shouldAutoReindent(tier, content, matchStart) {
  if (tier === 'exact' || tier === 'exact-word' || tier === 'normalized' || tier === 'ellipsis-exact' || tier === 'ellipsis-normalized') {
    return false
  }
  return matchStart === lineStartAt(content, matchStart)
}

function reindentBlock(text, oldIndent, targetIndent) {
  if (!text || oldIndent === targetIndent) return text
  const oldWidth = indentWidth(oldIndent)
  const targetWidth = indentWidth(targetIndent)
  const delta = targetWidth - oldWidth
  const useTabs = targetIndent.includes('\t')
  return text.split('\n').map(line => {
    if (line.trim().length === 0) return ''
    if (oldIndent.length > 0 && line.startsWith(oldIndent)) {
      return targetIndent + line.slice(oldIndent.length)
    }
    const currentIndent = leadingIndent(line)
    const nextWidth = Math.max(0, indentWidth(currentIndent) + delta)
    return makeIndent(nextWidth, useTabs) + line.slice(currentIndent.length)
  }).join('\n')
}

function materializeReplacement(content, edit, match) {
  const matchedText = content.slice(match.start, match.end)
  const oldInfo = firstNonEmptyLineInfo(edit.oldText)
  const matchedInfo = firstNonEmptyLineInfo(matchedText)
  const doReindent = shouldAutoReindent(match.tier, content, match.start) && oldInfo && matchedInfo && oldInfo.indent !== matchedInfo.indent
  const newText = normalizeLineEnding(edit.newText)

  if (match.captures && match.captures.length > 0) {
    const newLines = newText.split('\n')
    const hasEllipsisInNew = newLines.some(isEllipsisLine)
    if (hasEllipsisInNew) {
      const parts = []
      let current = []
      for (const line of newLines) {
        if (isEllipsisLine(line)) {
          parts.push(current.join('\n'))
          current = []
        } else {
          current.push(line)
        }
      }
      parts.push(current.join('\n'))
      if (parts.length - 1 !== match.captures.length) {
        return {
          error: `replacement has ${parts.length - 1} ellipsis "…" line(s), expected ${match.captures.length} to match oldText`,
        }
      }
      const chunks = []
      for (let i = 0; i < parts.length; i++) {
        const part = doReindent ? reindentBlock(parts[i], oldInfo.indent, matchedInfo.indent) : parts[i]
        if (i === 0) {
          chunks.push(part)
        } else {
          const cap = match.captures[i - 1]
          if (typeof cap === 'string') {
            if (cap.length > 0) chunks.push(cap)
          } else if (cap && cap.hasMiddleLines) {
            chunks.push(cap.text)
          }
          chunks.push(part)
        }
      }
      return { text: chunks.join('\n') }
    }
  }

  return { text: doReindent ? reindentBlock(newText, oldInfo.indent, matchedInfo.indent) : newText }
}

function clipLine(line) {
  return line.length > MAX_PREVIEW_LINE_CHARS ? `${line.slice(0, MAX_PREVIEW_LINE_CHARS - 1)}…` : line
}

function formatClosestDiff(closest) {
  if (!closest) return ''
  const pct = Math.round(closest.confidence * 100)
  const diffs = []
  const maxLen = Math.max(closest.expectedLines.length, closest.actualLines.length)
  for (let i = 0; i < maxLen && diffs.length < MAX_DIFF_PREVIEW_LINES * 2; i++) {
    const exp = closest.expectedLines[i]
    const act = closest.actualLines[i]
    if (exp === act) continue
    const lineNo = closest.startLine + i
    if (exp !== undefined) diffs.push(`  line ${lineNo} - ${clipLine(exp)}`)
    if (act !== undefined) diffs.push(`  line ${lineNo} + ${clipLine(act)}`)
  }
  if (diffs.length === 0) {
    const sample = closest.actualLines.slice(0, 2).map((l, idx) => `  line ${closest.startLine + idx}: ${clipLine(l)}`)
    return `closest match (${pct}% similar) at line ${closest.startLine}\n${sample.join('\n')}`
  }
  return `closest match (${pct}% similar) at line ${closest.startLine}:\n${diffs.join('\n')}`
}

function formatOccurrencePreviews(lineIndex, positions) {
  return positions.slice(0, MAX_OCCURRENCE_PREVIEWS).map(pos => {
    const lineNo = lineNumberAt(lineIndex.starts, pos)
    const idx = lineNo - 1
    const snippet = clipLine(lineIndex.lines[idx] ?? '')
    return `line ${lineNo}: ${JSON.stringify(snippet)}`
  })
}

export function applyResolvedReplacements(normalizedContent, replacements) {
  const parts = []
  let cursor = 0
  for (const item of replacements) {
    parts.push(normalizedContent.slice(cursor, item.matchIndex))
    parts.push(item.newText)
    cursor = item.matchIndex + item.matchLength
  }
  parts.push(normalizedContent.slice(cursor))
  return parts.join('')
}

export function resolveEditBatch(bufferOrText, edits, options = {}) {
  const raw = Buffer.isBuffer(bufferOrText) ? bufferOrText.toString('utf8') : String(bufferOrText ?? '')
  const bom = raw.startsWith('\uFEFF') ? '\uFEFF' : ''
  const originalContent = bom ? raw.slice(1) : raw
  const normalizedContent = normalizeLineEnding(originalContent)
  const lineIndex = buildLineIndex(normalizedContent)
  const caches = {}
  const shared = { lineIndex, caches }
  const label = options.labelPrefix ?? 'edits'
  const path = options.path ?? ''
  const failures = []
  const pending = []

  for (let index = 0; index < edits.length; index++) {
    const rawEdit = edits[index]
    if (!rawEdit || typeof rawEdit.oldText !== 'string' || typeof rawEdit.newText !== 'string') {
      failures.push({ index, matches: 0, reason: 'oldText and newText must be strings' })
      continue
    }
    const edit = {
      oldText: normalizeLineEnding(rawEdit.oldText),
      newText: normalizeLineEnding(rawEdit.newText),
      replaceAll: Boolean(rawEdit.replaceAll),
      wholeWordBareIdentifier: Boolean(rawEdit.wholeWordBareIdentifier),
      mode: rawEdit.mode ?? 'replace',
      delete: Boolean(rawEdit.delete),
    }
    const outcome = locateAnchor(normalizedContent, edit.oldText, {
      allowFuzzy: options.allowFuzzy,
      fuzzyThreshold: options.fuzzyThreshold,
      replaceAll: edit.replaceAll,
      wholeWordBareIdentifier: edit.wholeWordBareIdentifier,
    }, shared)

    if (outcome.kind === 'invalid') {
      failures.push({ index, matches: 0, reason: outcome.reason })
      continue
    }
    if (outcome.kind === 'missing') {
      failures.push({
        index,
        matches: 0,
        reason: outcome.reason,
        expected: edit.oldText.slice(0, 96),
        closest: outcome.closest,
        detail: formatClosestDiff(outcome.closest),
      })
      continue
    }
    if (outcome.kind === 'duplicate') {
      failures.push({
        index,
        matches: outcome.count,
        reason: 'anchor matched multiple locations; add surrounding lines to make it unique',
        windows: formatOccurrencePreviews(lineIndex, outcome.positions),
      })
      continue
    }

    for (const match of outcome.matches) {
      if (edit.mode === 'before') {
        const insertAt = lineStartAt(normalizedContent, match.start)
        const oldInfo = firstNonEmptyLineInfo(edit.oldText)
        const matchedInfo = firstNonEmptyLineInfo(normalizedContent.slice(match.start, match.end))
        const bodyText = shouldAutoReindent(match.tier, normalizedContent, match.start) && oldInfo && matchedInfo && oldInfo.indent !== matchedInfo.indent
          ? reindentBlock(edit.newText, oldInfo.indent, matchedInfo.indent)
          : edit.newText
        const payload = bodyText.endsWith('\n') ? bodyText : `${bodyText}\n`
        pending.push({
          editIndex: index,
          matchIndex: insertAt,
          matchLength: 0,
          newText: payload,
          tier: outcome.tier,
        })
        continue
      }
      if (edit.mode === 'after') {
        const lineEnd = lineEndAt(normalizedContent, match.end > match.start ? match.end - 1 : match.end)
        const hasNewline = lineEnd < normalizedContent.length && normalizedContent[lineEnd] === '\n'
        const insertAt = hasNewline ? lineEnd + 1 : lineEnd
        const oldInfo = firstNonEmptyLineInfo(edit.oldText)
        const matchedInfo = firstNonEmptyLineInfo(normalizedContent.slice(match.start, match.end))
        const reindented = shouldAutoReindent(match.tier, normalizedContent, match.start) && oldInfo && matchedInfo && oldInfo.indent !== matchedInfo.indent
          ? reindentBlock(edit.newText, oldInfo.indent, matchedInfo.indent)
          : edit.newText
        const body = reindented.endsWith('\n') ? reindented.slice(0, -1) : reindented
        const payload = hasNewline ? `${body}\n` : `\n${body}`
        pending.push({
          editIndex: index,
          matchIndex: insertAt,
          matchLength: 0,
          newText: payload,
          tier: outcome.tier,
        })
        continue
      }
      if (edit.delete) {
        let start = match.start
        let end = match.end
        if (!edit.oldText.endsWith('\n') && start === lineStartAt(normalizedContent, start) && end === lineEndAt(normalizedContent, end)) {
          if (end < normalizedContent.length && normalizedContent[end] === '\n') end += 1
          else if (start > 0 && normalizedContent[start - 1] === '\n') start -= 1
        }
        pending.push({
          editIndex: index,
          matchIndex: start,
          matchLength: end - start,
          newText: '',
          tier: outcome.tier,
        })
        continue
      }
      const materialized = materializeReplacement(normalizedContent, edit, match)
      if (materialized.error) {
        failures.push({ index, matches: 1, reason: materialized.error })
        continue
      }
      pending.push({
        editIndex: index,
        matchIndex: match.start,
        matchLength: match.end - match.start,
        newText: materialized.text,
        tier: outcome.tier,
      })
    }
  }

  const sorted = pending.toSorted((a, b) => a.matchIndex - b.matchIndex || a.matchLength - b.matchLength || a.editIndex - b.editIndex)
  let maxItem = sorted[0]
  let maxEnd = maxItem ? maxItem.matchIndex + maxItem.matchLength : 0
  for (let i = 1; i < sorted.length; i++) {
    const curr = sorted[i]
    const currEnd = curr.matchIndex + curr.matchLength
    const overlaps = maxItem.matchLength > 0 && curr.matchLength > 0
      ? curr.matchIndex < maxEnd
      : maxItem.matchLength > 0 && curr.matchLength === 0
        ? curr.matchIndex > maxItem.matchIndex && curr.matchIndex < maxEnd
        : false
    if (overlaps) {
      const lineNo = lineNumberAt(lineIndex.starts, curr.matchIndex)
      failures.push({
        index: curr.editIndex,
        matches: 1,
        overlaps: maxItem.editIndex,
        windows: [`line ${lineNo}: ${JSON.stringify(clipLine(lineIndex.lines[lineNo - 1] ?? ''))}`],
      })
    }
    if (currEnd > maxEnd || (currEnd === maxEnd && curr.matchLength > maxItem.matchLength)) {
      maxEnd = currEnd
      maxItem = curr
    }
  }

  if (failures.length > 0) {
    const diagnostics = failures.slice(0, MAX_DIAGNOSTIC_FAILURES)
    const lines = diagnostics.map(item => {
      const head = [
        `${label}[${item.index}]: ${item.matches} matches`,
        item.overlaps === undefined ? '' : `overlaps ${label}[${item.overlaps}]`,
        item.reason ? item.reason : '',
      ].filter(Boolean).join('; ')
      const body = [
        item.detail || '',
        ...(item.windows ?? []),
      ].filter(Boolean)
      return body.length ? `${head}\n${body.join('\n')}` : head
    })
    const prefix = path ? `No edits applied to ${path}.` : 'No edits applied.'
    return {
      ok: false,
      error: {
        isError: true,
        content: [{
          type: 'text',
          text: `${prefix} Fix ${failures.length} non-unique, missing, invalid or overlapping anchor${failures.length === 1 ? '' : 's'} against the original file.\n${lines.join('\n')}`,
        }],
        structuredContent: {
          ok: false,
          code: 'edit_anchor',
          ...(path ? { path } : {}),
          failed: failures.length,
          diagnostics: diagnostics.map(({ closest: _closest, ...rest }) => rest),
          truncated: diagnostics.length < failures.length,
        },
      },
    }
  }

  const newContent = applyResolvedReplacements(normalizedContent, sorted)
  if (newContent === normalizedContent) {
    const targetLabel = path || 'the file'
    return {
      ok: false,
      error: {
        isError: true,
        content: [{
          type: 'text',
          text: `No changes made to ${targetLabel}. The replacement produced identical content.`,
        }],
        structuredContent: {
          ok: false,
          code: 'edit_no_change',
          ...(path ? { path } : {}),
        },
      },
    }
  }

  return {
    ok: true,
    bom,
    originalContent,
    normalizedContent,
    newContent,
    replacements: sorted,
    tiers: [...new Set(sorted.map(item => item.tier))],
  }
}
