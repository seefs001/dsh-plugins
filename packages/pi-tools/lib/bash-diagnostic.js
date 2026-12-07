import { writeOutputFile } from './pi.js'

const DISPLAY_LIMIT = 4000
const ERROR_LINE = /^(?:\s*[\w.]*Error(?: \[[\w_]+\])?:|\s*(?:fatal|error)(?:\[[\w-]+\])?:|.{1,200}:\d+(?::\d+)?: (?:fatal )?error\b)/i

export async function compactBashFailure(result) {
  const raw = result.structuredContent
  if (!result.isError || !raw?.exit_code || result.content[0]?.text?.length <= DISPLAY_LIMIT) return
  let path = result.details?.fullOutputPath
  if (!path) {
    if (raw.truncated || result.details?.fullOutputError) return
    try {
      path = await writeOutputFile('pi-bash', '.log', raw.output)
    } catch {
      return
    }
  }

  const lines = raw.output.split('\n')
  const index = lines.findLastIndex(line => ERROR_LINE.test(line))
  const excerpt = index < 0
    ? `[No error line recognized in captured output; showing tail]\n${raw.output.slice(-1800)}`
    : lines.slice(index, index + 8).map(line => line.slice(0, 360)).join('\n').trimEnd()
  result.content = [{ type: 'text', text: `${excerpt}\n\nCommand exited with code ${raw.exit_code}\nCaptured output: ${path}` }]
}
