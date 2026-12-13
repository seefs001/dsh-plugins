export function checkEditBatch(buffer, edits) {
  const text = buffer.toString('utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  const ranges = []
  const failures = []
  for (const [index, edit] of edits.entries()) {
    const anchor = edit.oldText.replace(/\r\n/g, '\n')
    const start = anchor ? text.indexOf(anchor) : -1
    const next = start < 0 ? -1 : text.indexOf(anchor, start + 1)
    if (start >= 0 && next < 0) {
      ranges.push({ index, start, end: start + anchor.length })
      continue
    }
    let matches = start < 0 ? 0 : 1
    for (let pos = next; pos !== -1; pos = text.indexOf(anchor, pos + 1)) matches++
    const positions = start < 0 ? [nearbyPosition(text, anchor)] : [start, next]
    failures.push({
      index, matches,
      ...(start < 0 ? { expected: anchor.slice(0, 96) } : {}),
      windows: positions.filter(pos => pos >= 0).map(pos => windowAt(text, pos)),
    })
  }
  ranges.sort((a, b) => a.start - b.start)
  for (let i = 1; i < ranges.length; i++) {
    const range = ranges[i]
    const previous = ranges[i - 1]
    if (range.start < previous.end) {
      failures.push({ index: range.index, matches: 1, overlaps: previous.index, windows: [windowAt(text, range.start)] })
    }
  }
  if (!failures.length) return
  const diagnostics = failures.slice(0, 5)
  const detail = diagnostics.map(({ index, matches, overlaps, expected, windows }) => [
    `edits[${index}]: ${matches} matches`,
    overlaps === undefined ? '' : `overlaps edits[${overlaps}]`,
    expected === undefined ? '' : `expected ${JSON.stringify(expected)}`,
    ...windows,
  ].filter(Boolean).join('; '))
  return {
    isError: true,
    content: [{ type: 'text', text: `No edits applied. Fix ${failures.length} non-unique, missing or overlapping anchors against the original file.\n${detail.join('\n')}` }],
    structuredContent: { ok: false, code: 'edit_anchor', failed: failures.length, diagnostics, truncated: diagnostics.length < failures.length },
  }
}

function nearbyPosition(text, anchor) {
  const lines = anchor.split('\n', 6).map(line => line.trim()).filter(Boolean)
  const hints = [...lines, ...(lines[0]?.match(/[\p{L}\p{N}_]+/gu) ?? []).slice(0, 4)]
  for (const hint of hints) {
    if (hint.length < 3) continue
    const position = text.indexOf(hint)
    if (position >= 0) return position
  }
  return -1
}

function windowAt(text, position) {
  let line = 1
  for (let i = text.indexOf('\n'); i >= 0 && i < position; i = text.indexOf('\n', i + 1)) line++
  return `line ${line}: ${JSON.stringify(text.slice(Math.max(0, position - 36), position + 100))}`
}
