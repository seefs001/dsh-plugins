const DEFAULT_FUZZY_THRESHOLD = 0.95
const IDENT_SAFE_FUZZY_THRESHOLD = 0.92
const DOMINANT_FUZZY_MIN = 0.97
const DOMINANT_FUZZY_DELTA = 0.08
const MAX_FUZZY_SCAN_LINES = 20_000
const MAX_DIAGNOSTIC_FAILURES = 5
const MAX_DIFF_PREVIEW_LINES = 3
const MAX_OCCURRENCE_PREVIEWS = 4
const MAX_PREVIEW_LINE_CHARS = 140
const CLOSER_LINE_RE = /^[\]})]+/u
const CONTINUATION_CLOSER_RE = /^\}\s*(?:else\b|catch\b|finally\b|while\b)/u
const BARE_IDENT_RE = /^[\p{L}\p{N}_]+$/u
const IDENT_CHAR_RE = /[\p{L}\p{N}_]/u

export function normalizeLineEnding(text) {
  return String(text ?? '').replace(/\r\n/g, '\n')
}

export function normalizeUnicode(text) {
  return String(text ?? '')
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
  const starts = Array.from({ length: lines.length })
  const ends = Array.from({ length: lines.length })
  const trimmed = Array.from({ length: lines.length })
  let offset = 0
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    starts[i] = offset
    ends[i] = offset + line.length
    trimmed[i] = normalizeUnicode(line).trim()
    offset = ends[i] + 1
  }
  return { lines, starts, ends, trimmed }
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

function buildTier2Map(source) {
  const chunks = []
  const starts = []
  const ends = []
  const lineEndExtents = new Map()
  let offset = 0
  const lines = source.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmedLine = line.replace(/[ \t]+$/u, '')
    let local = 0
    for (const ch of trimmedLine) {
      const charStart = offset + local
      const charEnd = charStart + ch.length
      const norm = normalizeUnicode(ch)
      for (let k = 0; k < norm.length; k++) {
        chunks.push(norm[k])
        starts.push(charStart)
        ends.push(charEnd)
      }
      local += ch.length
    }
    const lineEndNoNl = offset + line.length
    if (trimmedLine.length < line.length) {
      lineEndExtents.set(chunks.length, lineEndNoNl)
    }
    if (i < lines.length - 1) {
      const nlPos = lineEndNoNl
      chunks.push('\n')
      starts.push(nlPos)
      ends.push(nlPos + 1)
    }
    offset = lineEndNoNl + 1
  }
  return { text: chunks.join(''), starts, ends, lineEndExtents }
}

function normalizeTier2String(text) {
  return normalizeUnicode(text)
    .split('\n')
    .map(line => line.replace(/[ \t]+$/u, ''))
    .join('\n')
}

function buildWhitespaceStrippedMap(source) {
  const chunks = []
  const starts = []
  const ends = []
  let offset = 0
  for (const ch of source) {
    const nextOffset = offset + ch.length
    if (ch === ' ' || ch === '\t' || ch === '\n' || ch === '\r' || ch === '\f' || ch === '\v') {
      offset = nextOffset
      continue
    }
    const norm = normalizeUnicode(ch)
    for (let k = 0; k < norm.length; k++) {
      const out = norm[k]
      if (out === ' ' || out === '\t' || out === '\n' || out === '\r' || out === '\f' || out === '\v') continue
      chunks.push(out)
      starts.push(offset)
      ends.push(nextOffset)
    }
    offset = nextOffset
  }
  return { text: chunks.join(''), starts, ends }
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
  let prev = new Int32Array(lenB + 1)
  let curr = new Int32Array(lenB + 1)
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

function lineSimilarity(a, b) {
  if (a === b) return 1
  const maxLen = Math.max(a.length, b.length)
  if (maxLen === 0) return 1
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
    if (upper > 0) {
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

function closesBlockMatch(content, openSpan, closeSpan, gapMeta) {
  if (!gapMeta || !gapMeta.isCloser) return true
  const openLineStart = lineStartAt(content, openSpan.end > openSpan.start ? openSpan.end - 1 : openSpan.start)
  const openLine = content.slice(openLineStart, lineEndAt(content, openLineStart))
  const closeLineStart = lineStartAt(content, closeSpan.start)
  const closeLine = content.slice(closeLineStart, lineEndAt(content, closeLineStart))
  const actualOpenIndent = indentWidth(leadingIndent(openLine))
  const actualCloseIndent = indentWidth(leadingIndent(closeLine))
  if (gapMeta.sameIndent && actualCloseIndent !== actualOpenIndent) return false
  if (!gapMeta.sameIndent && gapMeta.closeIndent <= gapMeta.openIndent && actualCloseIndent > actualOpenIndent) {
    return false
  }
  if (!gapMeta.authoredContinuation && CONTINUATION_CLOSER_RE.test(closeLine.trim())) return false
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
    return dedupeSpans(hits.map(pos => {
      const endIdx = pos + needle.length
      let end = map.ends[endIdx - 1]
      if (map.lineEndExtents.has(endIdx)) end = map.lineEndExtents.get(endIdx)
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
    const startsWithIdent = IDENT_CHAR_RE.test(segment.trimStart()[0] ?? '')
    const endsWithIdent = IDENT_CHAR_RE.test(segment.trimEnd().at(-1) ?? '')
    const hasLeadingWs = /^[ \t]/u.test(segment)
    const hasTrailingNewline = segment.endsWith('\n')
    const spans = []
    for (const pos of hits) {
      let start = map.starts[pos]
      let end = map.ends[pos + needle.length - 1]
      if (startsWithIdent && start > 0 && IDENT_CHAR_RE.test(content[start - 1])) continue
      if (endsWithIdent && end < content.length && IDENT_CHAR_RE.test(content[end])) continue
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
    const segHits = segments.map(seg => collectSegmentOccurrences(content, lineIndex, caches, seg, tier))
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
        let chosen = nextCandidates.find(cand => closesBlockMatch(content, prev, cand, blockGaps[g]))
        if (!chosen && nextCandidates.length > 0 && !blockGaps[g].isCloser) {
          chosen = nextCandidates[0]
        }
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
        let captured = content.slice(gapStart, gapEnd)
        if (captured.startsWith('\n')) captured = captured.slice(1)
        if (captured.endsWith('\n')) captured = captured.slice(0, -1)
        captures.push(captured)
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
  const scanFloor = Math.min(identFloor, threshold)
  const multiLine = rawPatternLines.length >= 2 && nonWsLen >= 24
  const limit = lineIndex.lines.length - patternTrimmed.length
  const candidates = []

  for (let i = 0; i <= limit; i++) {
    const score = windowSimilarity(lineIndex.trimmed, patternTrimmed, i, scanFloor)
    if (score < scanFloor) continue
    const span = computeSpanFromLines(content, lineIndex, i, patternTrimmed.length, hasTrailingNewline)
    const slice = content.slice(span.start, span.end)
    const sameSig = wordSignature(slice) === oldSig
    if (sameSig && score >= identFloor) {
      candidates.push({ ...span, tier: 'fuzzy-ident', confidence: score, line: i })
    } else if (multiLine && score >= threshold) {
      candidates.push({ ...span, tier: 'fuzzy', confidence: score, line: i })
    }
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
  for (let i = 0; i <= limit; i++) {
    const score = windowSimilarity(lineIndex.trimmed, patSlice, i, bestScore)
    if (score > bestScore) {
      bestScore = score
      bestLine = i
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
          if (cap.length > 0) chunks.push(cap)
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
        if (start === lineStartAt(normalizedContent, start) && end === lineEndAt(normalizedContent, end)) {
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
  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1]
    const curr = sorted[i]
    const prevEnd = prev.matchIndex + prev.matchLength
    const overlaps = prev.matchLength > 0 && curr.matchLength > 0
      ? curr.matchIndex < prevEnd
      : prev.matchLength > 0 && curr.matchLength === 0
        ? curr.matchIndex > prev.matchIndex && curr.matchIndex < prevEnd
        : false
    if (overlaps) {
      const lineNo = lineNumberAt(lineIndex.starts, curr.matchIndex)
      failures.push({
        index: curr.editIndex,
        matches: 1,
        overlaps: prev.editIndex,
        windows: [`line ${lineNo}: ${JSON.stringify(clipLine(lineIndex.lines[lineNo - 1] ?? ''))}`],
      })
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
