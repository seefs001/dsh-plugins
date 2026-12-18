import { BASH_PREVIEW_CHARS, sliceHead, sliceTail, writeOutputFile } from './pi.js'

const ERROR_PREVIEW_CHARS = 4000
const ERROR_LINE = /^(?:\s*[\w.]*Error(?: \[[\w_]+\])?:|\s*(?:fatal|error)(?:\[[\w-]+\])?:|.{1,200}:\d+(?::\d+)?: (?:fatal )?error\b)/i

export function bashStatus(result, input, processExit) {
  const raw = result.structuredContent
  const exitCode = processExit ?? raw?.exitCode ?? raw?.exit_code ?? null
  const isError = Boolean(result.isError) && !(Number.isInteger(exitCode) && exitCode !== 0)
  const retryOf = input.retryOf ?? raw?.retryOf
  const status = {
    exitCode,
    isError,
    expectedProbe: input.expectedProbe ?? raw?.expectedProbe ?? false,
    ...(retryOf ? { retryOf } : {}),
  }
  result.structuredContent = { ...raw, ...status }
  result.isError = isError
  return status
}

function collapseProgress(text) {
  if (!text.includes('\r')) return text
  return text.replaceAll('\r\n', '\n').split('\n').map(line => {
    if (!line.includes('\r')) return line
    return line.split('\r').findLast(frame => frame.length) ?? ''
  }).join('\n')
}

function preview(text, limit, failed) {
  if (failed) {
    const lines = text.split('\n')
    const index = lines.findLastIndex(line => ERROR_LINE.test(line))
    if (index >= 0) return lines.slice(index, index + 8).map(line => sliceHead(line, 360)).join('\n').trimEnd()
  }
  const budget = Math.floor(limit / 3)
  let head = sliceHead(text, budget)
  let tail = sliceTail(text, limit - budget)
  const end = head.lastIndexOf('\n')
  const start = tail.indexOf('\n')
  if (end >= head.length / 2) head = head.slice(0, end)
  if (start >= 0 && start < tail.length / 2) tail = tail.slice(start + 1)
  return `${head}\n[… middle omitted …]\n${tail}`
}

export async function formatBashOutput(result) {
  const raw = result.structuredContent
  if (!raw || result.details?.fullOutputError) return
  const failed = raw.exit_code !== 0
  const limit = failed ? ERROR_PREVIEW_CHARS : BASH_PREVIEW_CHARS
  const text = collapseProgress(raw.output)
  let path = result.details?.fullOutputPath
  let body = text || '(no output)'
  if (text.length > limit) {
    if (!path) {
      if (raw.truncated) return
      try {
        path = await writeOutputFile('pi-bash', '.log', raw.output)
        result.details = { ...result.details, fullOutputPath: path }
      } catch {
        return
      }
    }
    body = preview(text, limit, failed)
  }
  const notes = []
  if (failed) notes.push(`Command exited with code ${raw.exit_code}`)
  if (raw.wall_time_seconds >= 30) notes.push(`Took ${raw.wall_time_seconds}s`)
  if (path) notes.push(`Full output: ${path}`)
  if (notes.length) body += `${body.endsWith('\n') ? '\n' : '\n\n'}${notes.join('\n')}`
  result.content = [{ type: 'text', text: body }]
}
