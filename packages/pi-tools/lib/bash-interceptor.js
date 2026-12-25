const ENV_ASSIGN_RE = /^[A-Za-z_][A-Za-z0-9_]*=(?:'[^']*'|"[^"]*"|[^\s])*$/u
const GREP_COMPLEX_FLAG_RE = /(?:^|\s)(?:-[a-zA-Z]*[qlLcmoP]|--(?:quiet|silent|files-with-matches|files-without-match|count|max-count|only-matching|files|json|pcre2|vimgrep|stats))(?:\s|=|$)/u
const FIND_COMPLEX_FLAG_RE = /(?:^|\s)(?:-(?:exec|execdir|ok|okdir|delete|mtime|mmin|ctime|atime|size|perm|newer|printf|fls|fprint|prune|regex|maxdepth\s+0)|--(?:exec|exec-batch|changed-within|changed-before|size|owner|prune))(?:\s|$)/u
const SED_INPLACE_RE = /^sed\s+(?:-[a-zA-Z]*i|--in-place)\b/u
const SED_PRINT_LINES_RE = /^sed\s+-n\s+(?:'[0-9,$;p\s]+'|[0-9,$;p]+|"[0-9,$;p\s]+")\s+\S+/u
const PERL_INPLACE_RE = /^perl\s+(?:-\S+\s+)*-[a-zA-Z]*i\b/u
const AWK_INPLACE_RE = /^awk\s+.*-i\s+inplace\b/u
const READ_CMD_RE = /^(?:cat|head|tail|less|more)\s+\S+/u
const GREP_CMD_RE = /^(?:grep|egrep|fgrep|rg|ripgrep|ag|ack)\s+\S+/u
const FIND_CMD_RE = /^(?:find|fd)\s+.*(?:-(?:name|iname|path|type)|--(?:glob|extension|type))\b/u
const HAS_HEREDOC_RE = /<</u
const HAS_STDOUT_REDIRECT_RE = /(?:^|[\s\w"'/.-])(?:1?>|&>)(?!&)/u

function splitShellSegments(command) {
  const segments = []
  let current = ''
  let quote = null
  let escaped = false
  let pipedStdin = false
  let parenDepth = 0

  const flush = (pipedStdout, nextPipedStdin) => {
    const trimmed = current.trim()
    if (trimmed) {
      segments.push({
        text: trimmed,
        pipedStdin,
        pipedStdout,
      })
    }
    current = ''
    pipedStdin = nextPipedStdin
  }

  for (let i = 0; i < command.length; i++) {
    const ch = command[i]
    const next = command[i + 1]
    if (escaped) {
      current += ch
      escaped = false
      continue
    }
    if (quote === "'") {
      current += ch
      if (ch === "'") quote = null
      continue
    }
    if (quote === '"') {
      current += ch
      if (ch === '\\') escaped = true
      else if (ch === '"') quote = null
      continue
    }
    if (ch === '\\') {
      current += ch
      escaped = true
      continue
    }
    if (ch === "'" || ch === '"') {
      quote = ch
      current += ch
      continue
    }
    if (ch === '(') {
      parenDepth++
      current += ch
      continue
    }
    if (ch === ')' && parenDepth > 0) {
      parenDepth--
      current += ch
      continue
    }
    if (parenDepth === 0) {
      if (ch === '|' && next === '|') {
        flush(false, false)
        i++
        continue
      }
      if (ch === '&' && next === '&') {
        flush(false, false)
        i++
        continue
      }
      if (ch === '|') {
        flush(true, true)
        continue
      }
      if (ch === ';' || ch === '\n') {
        flush(false, false)
        continue
      }
    }
    current += ch
  }
  flush(false, false)
  return segments
}

function stripLeadingEnv(segmentText) {
  const parts = segmentText.split(/\s+/u)
  let index = 0
  while (index < parts.length && ENV_ASSIGN_RE.test(parts[index])) index++
  return parts.slice(index).join(' ')
}

function hasUnquotedRedirect(text) {
  let stripped = ''
  let quote = null
  let escaped = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (escaped) {
      escaped = false
      continue
    }
    if (quote === "'") {
      if (ch === "'") quote = null
      continue
    }
    if (quote === '"') {
      if (ch === '\\') escaped = true
      else if (ch === '"') quote = null
      continue
    }
    if (ch === '\\') {
      escaped = true
      continue
    }
    if (ch === "'" || ch === '"') {
      quote = ch
      continue
    }
    stripped += ch
  }
  return HAS_HEREDOC_RE.test(stripped) || HAS_STDOUT_REDIRECT_RE.test(stripped)
}

function checkSegment(segment, available) {
  const cmd = stripLeadingEnv(segment.text)
  if (!cmd) return null
  if (segment.pipedStdin) return null

  if (available.has('edit')) {
    if (SED_INPLACE_RE.test(cmd)) {
      return {
        tool: 'edit',
        rule: 'sed-inplace',
        message: 'Use the `edit` tool instead of `sed -i`. It preserves line endings, applies tolerant matching, and returns a diff.',
      }
    }
    if (PERL_INPLACE_RE.test(cmd)) {
      return {
        tool: 'edit',
        rule: 'perl-inplace',
        message: 'Use the `edit` tool instead of `perl -i`. It preserves line endings, applies tolerant matching, and returns a diff.',
      }
    }
    if (AWK_INPLACE_RE.test(cmd)) {
      return {
        tool: 'edit',
        rule: 'awk-inplace',
        message: 'Use the `edit` tool instead of `awk -i inplace`. It preserves line endings, applies tolerant matching, and returns a diff.',
      }
    }
  }

  if (segment.pipedStdout || hasUnquotedRedirect(cmd)) return null

  if (available.has('read')) {
    if (READ_CMD_RE.test(cmd)) {
      return {
        tool: 'read',
        rule: 'read-file',
        message: 'Use the `read` tool instead of `cat`/`head`/`tail`/`less`/`more` (supports offset/limit and inline selectors like `path:10-50` or `path:tail=80`).',
      }
    }
    if (SED_PRINT_LINES_RE.test(cmd)) {
      return {
        tool: 'read',
        rule: 'sed-read',
        message: 'Use the `read` tool with `offset`/`limit` or `path:start-end` instead of `sed -n`.',
      }
    }
  }

  if (available.has('grep') && GREP_CMD_RE.test(cmd) && !GREP_COMPLEX_FLAG_RE.test(cmd)) {
    return {
      tool: 'grep',
      rule: 'grep-search',
      message: 'Use the `grep` tool instead of standalone `grep`/`rg` (keep `bash` only for specialized flags like `rg -q`, `rg -l`, `rg -m`, or `ast-grep`).',
    }
  }

  if (available.has('find') && FIND_CMD_RE.test(cmd) && !FIND_COMPLEX_FLAG_RE.test(cmd)) {
    return {
      tool: 'find',
      rule: 'find-files',
      message: 'Use the `find` tool instead of standalone `find`/`fd` name or type lookups.',
    }
  }

  return null
}

export function checkBashInterception(command, availableTools = []) {
  if (typeof command !== 'string' || !command.trim()) return { block: false }
  const available = availableTools instanceof Set ? availableTools : new Set(availableTools)
  const segments = splitShellSegments(command)
  for (const segment of segments) {
    const hit = checkSegment(segment, available)
    if (hit) {
      return {
        block: true,
        suggestedTool: hit.tool,
        rule: hit.rule,
        message: `Blocked by bash interceptor (${hit.rule}): ${hit.message}\nOriginal command: ${command}`,
      }
    }
  }
  return { block: false }
}
