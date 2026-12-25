import { sliceHead } from './pi.js'

const DIFF_LIMIT = 3000

export function labelImage(result, path) {
  const image = result.structuredContent
  const note = image.note.replace(/^Read image file (?:.+? )?(?=\[image\/[^\]]+\])/u, () => `Image ${path} `)
  result.content.find(block => block.type === 'text').text = note
  image.note = note
}

export function describeFileChange(path, file, edits, diff) {
  if (!edits) {
    const bytes = Buffer.byteLength(file.text)
    let lines = file.text && !file.text.endsWith('\n') ? 1 : 0
    for (let i = file.text.indexOf('\n'); i !== -1; i = file.text.indexOf('\n', i + 1)) lines++
    return `Wrote ${path} (${lines} line${lines === 1 ? '' : 's'}, ${bytes} bytes).`
  }
  const count = Array.isArray(edits) ? edits.length : Number(edits) || 1
  const summary = `Edited ${path} (${count} replacement${count === 1 ? '' : 's'}).`
  if (file.normalized) return `${summary} DSH normalized the file; read it for the saved text.`
  if (!diff) return summary
  const suffix = diff.length > DIFF_LIMIT ? '\n[… diff truncated; read the file for the rest]' : ''
  return `${summary}\n${sliceHead(diff, DIFF_LIMIT)}${suffix}`
}

export function describeMultiFileChange(entries, diff) {
  if (entries.length === 1) {
    const [only] = entries
    return describeFileChange(only.displayPath, only.file, only.count, diff)
  }
  const total = entries.reduce((sum, item) => sum + item.count, 0)
  const list = entries.map(item => `${item.displayPath} (${item.count})`).join(', ')
  const summary = `Edited ${entries.length} files (${total} replacement${total === 1 ? '' : 's'}): ${list}.`
  if (!diff) return summary
  const suffix = diff.length > DIFF_LIMIT ? '\n[… diff truncated; read the files for the rest]' : ''
  return `${summary}\n${sliceHead(diff, DIFF_LIMIT)}${suffix}`
}
