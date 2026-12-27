const ENV_ASSIGN_RE = /^[A-Za-z_][A-Za-z0-9_]*=(?:'[^']*'|"[^"\\]*(?:\\.[^"\\]*)*"|\\.|[^\s'"])*$/u
const GREP_COMPLEX_FLAG_RE = /(?:^|\s)(?:-[a-zA-Z]*[qlLcmoPvUw]|--(?:quiet|silent|files-with-matches|files-without-match|count|max-count|only-matching|files|json|pcre2|vimgrep|stats|invert-match|multiline|no-ignore|hidden|word-regexp))(?:\s|=|$)/u
const FIND_COMPLEX_FLAG_RE = /(?:^|\s)(?:-(?:exec|execdir|ok|okdir|delete|mtime|mmin|ctime|atime|size|perm|newer|printf|fls|fprint|prune|regex|maxdepth|mindepth|empty|not|type\s+l)|--(?:exec|exec-batch|changed-within|changed-before|size|owner|prune|max-depth|min-depth))(?:\s|$)/u
const TAIL_FOLLOW_RE = /^tail\s+(?:.*\s)?(?:-[a-zA-Z]*[fF]\b|--follow(?:=\S+)?)/u
const SED_INPLACE_RE = /^sed\s+(?:-[a-zA-Z]*i|--in-place)\b/u
const SED_PRINT_LINES_RE = /^sed\s+-n\s+(?:'[0-9,$;p\s]+'|[0-9,$;p]+|"[0-9,$;p\s]+")\s+\S+/u
const PERL_INPLACE_RE = /^perl\s+(?:-\S+\s+)*-[a-zA-Z]*i\b/u
const AWK_INPLACE_RE = /^awk\s+.*-i\s*inplace\b/u
const READ_CMD_RE = /^(?:cat|head|tail|less|more)\s+\S+/u
const GREP_CMD_RE = /^(?:grep|egrep|fgrep|rg|ripgrep|ag|ack)\s+\S+/u
const FIND_CMD_RE = /^(?:find|fd)\s+.*(?:-(?:name|iname|path|type)|--(?:glob|extension|type))\b/u
const LOOP_OPEN_RE = /^(?:for|while|until)\b/u
const LOOP_CLOSE_RE = /^(?:done|esac)\b/u
const LOOP_BODY_PREFIX_RE = /^do\s+/u
const HAS_HEREDOC_RE = /<</u
const HAS_STDOUT_REDIRECT_RE = /(?:^|[\s;|&(])(?:1?>|&>)(?!&)/u

function stripQuotes(text) {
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
  return stripped
}

function hasShellVarExpansion(text) {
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
    if (ch === '\\') {
      escaped = true
      continue
    }
    if (quote === '"') {
      if (ch === '"') {
        quote = null
        continue
      }
    } else if (ch === "'" || ch === '"') {
      quote = ch
      continue
    }
    if (ch === '$') {
      const next = text[i + 1]
      if (next === '{' || (next && /[A-Za-z_0-9@*#?$!]/u.test(next))) return true
    }
  }
  return false
}

function splitShellSegments(command) {
  const segments = []
  let current = ''
  let quote = null
  let escaped = false
  let pipedStdin = false
  let parenDepth = 0
  let loopDepth = 0

  const flush = (pipedStdout, nextPipedStdin) => {
    const trimmed = current.trim()
    if (trimmed) {
      const isClose = LOOP_CLOSE_RE.test(trimmed)
      if (isClose && loopDepth > 0) loopDepth--
      const startsLoop = LOOP_OPEN_RE.test(trimmed)
      const inLoop = loopDepth > 0
      const bodyText = inLoop && LOOP_BODY_PREFIX_RE.test(trimmed)
        ? trimmed.replace(LOOP_BODY_PREFIX_RE, '').trim()
        : trimmed
      segments.push({
        text: bodyText,
        pipedStdin,
        pipedStdout,
        inLoop,
      })
      if (startsLoop) loopDepth++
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
  let i = 0
  const len = segmentText.length
  while (i < len) {
    while (i < len && /\s/u.test(segmentText[i])) i++
    if (i >= len) return ''
    const tokenStart = i
    let quote = null
    let escaped = false
    while (i < len) {
      const ch = segmentText[i]
      if (escaped) {
        escaped = false
        i++
        continue
      }
      if (quote === "'") {
        if (ch === "'") quote = null
        i++
        continue
      }
      if (quote === '"') {
        if (ch === '\\') escaped = true
        else if (ch === '"') quote = null
        i++
        continue
      }
      if (ch === '\\') {
        escaped = true
        i++
        continue
      }
      if (ch === "'" || ch === '"') {
        quote = ch
        i++
        continue
      }
      if (/\s/u.test(ch)) break
      i++
    }
    const token = segmentText.slice(tokenStart, i)
    if (!ENV_ASSIGN_RE.test(token)) {
      return segmentText.slice(tokenStart).trim()
    }
  }
  return ''
}

function hasUnquotedRedirect(strippedText) {
  return HAS_HEREDOC_RE.test(strippedText) || HAS_STDOUT_REDIRECT_RE.test(strippedText)
}

function checkSegment(segment, available) {
  const cmd = stripLeadingEnv(segment.text)
  if (!cmd) return null
  if (segment.pipedStdin) return null
  if (segment.inLoop && hasShellVarExpansion(cmd)) return null
  const unquoted = stripQuotes(cmd)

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
    if (AWK_INPLACE_RE.test(unquoted)) {
      return {
        tool: 'edit',
        rule: 'awk-inplace',
        message: 'Use the `edit` tool instead of `awk -i inplace`. It preserves line endings, applies tolerant matching, and returns a diff.',
      }
    }
  }

  if (segment.pipedStdout || hasUnquotedRedirect(unquoted)) return null

  if (available.has('read')) {
    if (READ_CMD_RE.test(cmd) && !TAIL_FOLLOW_RE.test(unquoted)) {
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

  if (available.has('grep') && GREP_CMD_RE.test(cmd) && !GREP_COMPLEX_FLAG_RE.test(unquoted)) {
    return {
      tool: 'grep',
      rule: 'grep-search',
      message: 'Use the `grep` tool instead of standalone `grep`/`rg` (keep `bash` only for specialized flags like `rg -q`, `rg -l`, `rg -m`, or `ast-grep`).',
    }
  }

  if (available.has('find') && FIND_CMD_RE.test(cmd) && !FIND_COMPLEX_FLAG_RE.test(unquoted)) {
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
