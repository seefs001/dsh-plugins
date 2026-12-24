import { Script } from 'node:vm'

export const CODEMODE_STRING_GUIDANCE = [
  'These JavaScript rules apply inside codemode to every string argument: shell commands, file contents, edit text, paths, regex/glob patterns, and MCP fields. Ordinary quoted strings cannot contain literal line breaks or unescaped matching quotes.',
  'Use String.raw template literals for literal backslashes or nested quotes when the text contains neither backticks nor ${...}. Ordinary JS strings interpret escapes: \\n becomes a newline, \\t a tab, and \\d loses its backslash. Use ordinary escapes only when that conversion is intended.',
  'String.raw still evaluates ${...}; escaping interpolation or backticks inside it retains extra backslashes. For literal ${...} or backticks, use correctly escaped ordinary strings or concatenate raw chunks with ordinary strings such as \'${HOME}\' or \'`\'. Do not guess variable values or blindly add backslashes.',
  'Literal line endings inside templates, including String.raw, normalize to LF. For exact CRLF/CR bytes, use explicit \\r\\n or \\r escapes in ordinary strings, or preserve an existing string value.',
  'Pass objects/arrays directly when the tool schema expects them. To produce JSON text, use JSON.stringify on structured values instead of assembling nested JSON by hand.',
  'Nested Python example JavaScript:',
  'text(await tools.bash({ command: String.raw`python3 -c \'print("\\n".join(["a", "b"]))\'` }));',
  'Literal shell expansion example JavaScript (the shell, not JavaScript, expands HOME):',
  'text(await tools.bash({ command: String.raw`printf \'%s\\n\' "` + \'${HOME}\' + \'"\' }));',
  'Multiline heredoc example JavaScript:',
  "const command = String.raw`node --input-type=module <<'JS'",
  "console.log('a\\nb');",
  'JS`;',
  'text(await tools.bash({ command }));',
  'For codemode JSON transport, code contains JavaScript source, not a JSON string literal of that source; JSON-encode the outer input once. For raw-JavaScript transport, send source directly. Double-encoding source can create an inert string literal that calls no tools.',
  'For a single operation with an already available direct tool, avoid an unnecessary codemode wrapper. Direct tool arguments are plain JSON values, not JavaScript literal syntax; do not add codemode escaping. Neither route permits enabling tools or changing permissions to work around a denial.',
].join('\n')

const NODE_GLOBAL_REFERENCE_RE = /^Script error:\nReferenceError:\s*(?:require|module|exports|process|Buffer|__dirname|__filename|setTimeout|setInterval|clearTimeout|clearInterval|fetch|fs|path|os)\s+is not defined/m
const SANDBOX_IMPORT_TYPEERROR_RE = /^Script error:\nTypeError:\s*Cannot import\b/m
const REGEX_SYNTAX_ERROR_RE = /^Script error:\nSyntaxError:\s*Invalid regular expression\b/m
const TDZ_GLOBAL_SHADOW_RE = /^Script error:\nReferenceError:\s*(?:Cannot access '([A-Za-z_$][A-Za-z0-9_$]*)' before initialization|([A-Za-z_$][A-Za-z0-9_$]*) is not initialized)/m
const CODEMODE_GLOBALS = new Set([
  'api', 'tools', 'console', 'store', 'load', 'text', 'image', 'exit',
  'ALL_TOOLS', 'searchTools', 'describeTool', 'describeNamespace',
])
const MISSING_TOOL_PROXY_RE = /^Script error:\nTypeError:\s*tools\.\S+\s+(?:does not exist|is a namespace, not a tool)/m
const RUNTIME_SHAPE_TYPEERROR_RE = /^Script error:\nTypeError:\s*(?:.+ is not a function|Cannot read properties of undefined|.+ is not iterable)/m
const JSON_PARSE_SYNTAX_RE = /^Script error:\nSyntaxError:[^\n]*\bJSON\b|at JSON\.parse\b/m
const NESTED_ESCAPE_ERROR_RE = /^Script error:\nError:\s*(?:rg: regex parse error:|failed to parse jq expression\b)/m
const UNTERMINATED_TEMPLATE_RE = /^Script error:\nSyntaxError:\s*Unterminated template literal\b/m
const UNEXPECTED_CLOSE_BRACE_RE = /^Script error:\nSyntaxError:\s*Unexpected token '\}'/m
const STACK_LOC_RE = /\bat codemode\.js:(\d+):(\d+)\b/
const STRING_METHOD_TYPEERROR_RE = /\b(?:includes|startsWith|endsWith|match|toLowerCase|toUpperCase|indexOf|slice|trim|split) is not a function\b/
const WRAPPER_PREFIX_LEN = '(async () => {'.length
const MAX_PARSE_CHECK_CHARS = 200_000
const EXCERPT_HALF_WINDOW = 80

function appendGuidance(result, text) {
  return {
    ...result,
    content: [...result.content, { type: 'text', text }],
  }
}

function compileAsyncBody(source) {
  return new Script(`(async () => {\n${source}\n})`)
}

function parseAsyncBodyError(source) {
  if (typeof source !== 'string' || source.length > MAX_PARSE_CHECK_CHARS) return null
  try {
    compileAsyncBody(source)
    return null
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

function formatSourceExcerpt(code, lineNo, colNo) {
  if (typeof code !== 'string' || !code || !Number.isInteger(lineNo) || lineNo < 1) return ''
  const lines = code.split(/\r?\n/)
  if (lineNo > lines.length) return ''
  const rawLine = lines[lineNo - 1]
  if (!rawLine) return ''
  const hasOptionsHeader = lines[0]?.trimStart().startsWith('// @options:')
  const adjustedCol = lineNo === 1 && !hasOptionsHeader ? Math.max(1, colNo - WRAPPER_PREFIX_LEN) : Math.max(1, colNo)
  const index = Math.min(rawLine.length, Math.max(0, adjustedCol - 1))
  const start = Math.max(0, index - EXCERPT_HALF_WINDOW)
  const end = Math.min(rawLine.length, index + EXCERPT_HALF_WINDOW)
  const prefix = start > 0 ? '…' : ''
  const suffix = end < rawLine.length ? '…' : ''
  const snippet = `${prefix}${rawLine.slice(start, end)}${suffix}`
  return `Near line ${lineNo}, col ${adjustedCol}: ${JSON.stringify(snippet)}. `
}

function diagnoseWrapperEofBrace(code, lineNo) {
  if (typeof code !== 'string' || !code) return ''
  const lines = code.split(/\r?\n/)
  const hitsSyntheticClose = Number.isInteger(lineNo)
    && (lineNo > lines.length || (lineNo === lines.length && lines[lineNo - 1].trim() === ''))
  if (!hitsSyntheticClose) return ''
  const trimmed = code.trimEnd()
  if (trimmed.endsWith('}') && parseAsyncBodyError(trimmed.slice(0, -1)) === null) {
    return 'The error landed on the sandbox wrapper closing `}` because your script ends with an extra stray `}`. Remove the extra trailing `}` and resubmit. '
  }
  const detail = parseAsyncBodyError(trimmed)
  if (detail && detail !== "Unexpected token '}'") {
    return `The error landed on the sandbox wrapper closing \`}\` after your script (${detail}). Close every open \`(\`, \`[\`, and \`{\` before resubmitting. `
  }
  return 'The error landed on the sandbox wrapper closing `}` after your script (unbalanced `{`/`}`, `(`, or `[`). Check matching delimiters at the end of your script. '
}

function isLikelyTruncatedTemplate(code, errorText) {
  if (typeof code !== 'string' || !code || !UNTERMINATED_TEMPLATE_RE.test(errorText)) return false
  const trimmed = code.trimEnd()
  return !/[;})\]]$/.test(trimmed)
}

function regexEscapeHint(errorText, errorLine) {
  if (!REGEX_SYNTAX_ERROR_RE.test(errorText)) return ''
  if (/\\\\[()[\]/]/.test(errorText) || /\\\\[()[\]/]/.test(errorLine) || errorText.includes('Unterminated group')) {
    return 'Inside a JavaScript /.../ regex literal, escape metacharacters once (for example /\\(/, not /\\\\(/; double-escaping turns \\\\ into a literal backslash and leaves ( unclosed), or pass a string to new RegExp(...). '
  }
  return ''
}

function templateBacktickHint(code, errorLine) {
  if (typeof code !== 'string' || !code.includes('`')) return ''
  if (code.includes('String.raw`')) {
    return 'Inner backticks (`) terminate String.raw`...` early and ${...} is still evaluated. Prefer tools.read/grep/find + pure JS over bash node -e, or avoid backticks inside embedded scripts and build multiline commands with [...].join("\\n"). '
  }
  const unescapedBackticks = code.match(/(?<!\\)`/g)?.length ?? 0
  if (errorLine.includes('`') || unescapedBackticks % 2 === 1) {
    return 'An unescaped backtick (`) inside a template literal terminates it early (note that `\\\\`` escapes the backslash and leaves the backtick unescaped). Escape inner backticks as `\\``, use ordinary quotes, or join lines with [...].join("\\n"). '
  }
  return ''
}

export function withCodemodeSyntaxGuidance(result, attemptedCalls, signal, code = '') {
  if (!result.isError || signal?.aborted) return result
  const error = result.content.find(block => block.type === 'text' && /^Script error:\n/m.test(block.text))
  if (!error) return result

  if (attemptedCalls > 0 && /^Script error:\nError: (?:ENOENT:|Path not found:)/m.test(error.text)) {
    return appendGuidance(result,
      'Locate the missing path with ls/find from a known directory. Use Promise.allSettled for independent reads and keep fulfilled values. Do not replay successful writes.',
    )
  }

  if (JSON_PARSE_SYNTAX_RE.test(error.text)) {
    return appendGuidance(
      result,
      'Codemode JSON parse recovery\n'
        + 'JSON.parse() failed on runtime data rather than JavaScript source syntax. '
        + 'Tool results may be plain text, truncated with a header/footer (tools.read truncates at 50 KB or 2000 lines with a trailing [...] notice, even when a file is under 50 KB), or partially sliced via offset/limit. A “Script completed” transcript is display text, not JSON. Use structuredContent when available; samples are previews, not the full value. '
        + 'Inspect the actual prefix (for example text(raw.slice(0, 300))) or read the complete file/output before calling JSON.parse().',
    )
  }

  if (NESTED_ESCAPE_ERROR_RE.test(error.text)) {
    const isJq = error.text.includes('failed to parse jq expression')
    return appendGuidance(
      result,
      'Codemode nested-tool escape recovery\n'
        + 'Ordinary JavaScript strings and template literals consume one level of backslashes before passing arguments to nested tools (for example "\\(" becomes "(" and "\\\\." becomes "\\."). '
        + (isJq
          ? 'Inside jq filters, use String.raw`...` (without inner backticks or ${...}) or double-escape regex backslashes (such as "\\\\\\\\.") so jq receives valid JSON string escapes.'
          : 'For tools.grep regex patterns, use String.raw`...` (without inner backticks or ${...}), double-escape regex metacharacters ("\\\\(", "\\\\{"), or pass literal: true when searching literal text.'),
    )
  }

  const zeroCalls = attemptedCalls === 0 && result.details?.calls?.length === 0
  if (zeroCalls && (NODE_GLOBAL_REFERENCE_RE.test(error.text) || SANDBOX_IMPORT_TYPEERROR_RE.test(error.text))) {
    return appendGuidance(
      result,
      'Codemode sandbox environment recovery\n'
        + 'No nested tool calls were made. MoeJS codemode is a pure JavaScript sandbox with no Node or Web APIs (no require, import, fs, path, os, process, Buffer, fetch, or timers). '
        + 'Use await tools.read, tools.ls, tools.find, tools.grep, tools.edit, tools.write, or tools.bash for all I/O '
        + '(read/ls/find/grep/edit/write resolve to strings; bash resolves to { output, exit_code, truncated, full_output_path? }, not .stdout). '
        + 'Correct the cause before resubmitting codemode; do not repeat unchanged code, enable tools, or change permissions.',
    )
  }
  if (zeroCalls && /^Script error:\n(?:SyntaxError|ReferenceError):/m.test(error.text)) {
    const tdzMatch = TDZ_GLOBAL_SHADOW_RE.exec(error.text)
    const shadowedName = tdzMatch?.[1] ?? tdzMatch?.[2]
    if (shadowedName && CODEMODE_GLOBALS.has(shadowedName)) {
      return appendGuidance(
        result,
        'Codemode global shadowing recovery\n'
          + `No nested tool calls were made. Your script declared its own const/let \`${shadowedName}\`, which shadows the top-level global \`${shadowedName}\` from the start of the block. `
          + `Rename the local variable (for example \`const ${shadowedName}Result = await ${shadowedName}(...)\`) and resubmit.`,
      )
    }
    const reference = /^Script error:\nReferenceError:/m.test(error.text)
    if (!reference && isLikelyTruncatedTemplate(code, error.text)) {
      const tail = JSON.stringify(code.slice(-120))
      return appendGuidance(
        result,
        'Codemode JavaScript syntax recovery\n'
          + `No nested tool calls were made. Your \`code\` argument appears truncated mid-template-literal (ending with ${tail}). `
          + 'Under JSON tool-call transport, an unescaped `"` inside `code` can terminate the JSON string early and drop the rest of the script. '
          + 'Re-emit the complete script cleanly, keep nested shell commands concise, and prefer tools.grep/find/read over complex shell quoting.',
      )
    }
    const locMatch = STACK_LOC_RE.exec(error.text)
    const lineNo = locMatch ? Number(locMatch[1]) : null
    const colNo = locMatch ? Number(locMatch[2]) : null
    const lines = typeof code === 'string' ? code.split(/\r?\n/) : []
    const errorLine = lineNo && lineNo >= 1 && lineNo <= lines.length ? lines[lineNo - 1] : ''
    const wrapperHint = !reference && UNEXPECTED_CLOSE_BRACE_RE.test(error.text)
      ? diagnoseWrapperEofBrace(code, lineNo)
      : ''
    if (wrapperHint) {
      return appendGuidance(
        result,
        'Codemode JavaScript syntax recovery\n'
          + `No nested tool calls were made. ${wrapperHint}`
          + 'Do not repeat unchanged code, enable tools, or change permissions.',
      )
    }
    const excerpt = !reference && lineNo !== null && colNo !== null
      ? formatSourceExcerpt(code, lineNo, colNo)
      : ''
    const backtickHint = !reference ? templateBacktickHint(code, errorLine) : ''
    const regexHint = !reference ? regexEscapeHint(error.text, errorLine) : ''
    return appendGuidance(
      result,
      (reference ? 'Codemode JavaScript reference recovery\n' : 'Codemode JavaScript syntax recovery\n')
        + 'No nested tool calls were made. '
        + (reference
          ? 'Check undeclared JavaScript names. If ${...} was intended as literal tool input, prevent JavaScript interpolation; String.raw still evaluates it. '
          : `${excerpt}${backtickHint}${regexHint}Use the reported location to correct the JavaScript source. `)
        + 'Correct the cause before resubmitting codemode with its existing input; do not repeat unchanged code, enable tools, or change permissions.\n\n'
        + CODEMODE_STRING_GUIDANCE,
    )
  }
  if (MISSING_TOOL_PROXY_RE.test(error.text)) {
    return appendGuidance(
      result,
      'Codemode tool lookup recovery\n'
        + 'Reading a missing property on tools throws TypeError even with optional chaining (?.), and a namespace such as tools.mcp__<server> cannot be called directly as a function. '
        + 'Use await api("<name>") or await api({ query }) (or "name" in tools / ALL_TOOLS) to inspect callable tools and namespaces first. '
        + 'api, ALL_TOOLS, searchTools, describeTool, describeNamespace, store, load, text, image, and exit are top-level globals (not properties on tools).',
    )
  }
  if (RUNTIME_SHAPE_TYPEERROR_RE.test(error.text)) {
    const loadHint = typeof code === 'string' && /\bload\s*\(/.test(code) && error.text.includes('Cannot read properties of undefined')
      ? 'load(key) returns undefined for missing keys. Check keys.filter(k => load(k) === undefined) before mapping or evaluating stored scripts. Restore missing inputs first. Failed scripts do not commit store() writes; do not repeat completed tool calls.\n'
      : ''
    const allToolsHint = typeof code === 'string' && code.includes('ALL_TOOLS') && STRING_METHOD_TYPEERROR_RE.test(error.text)
      ? ' ALL_TOOLS entries are { name, description } objects (not strings): filter on t.name (e.g. ALL_TOOLS.filter(t => t.name.includes(...))) or use await api({ query }).'
      : ''
    const allSettledHint = typeof code === 'string' && code.includes('allSettled')
      ? ' For Promise.allSettled(), verify item.status === "fulfilled" before reading item.value (rejected items have .reason and undefined .value).'
      : ''
    return appendGuidance(
      result,
      'Codemode return-shape recovery\n'
        + loadHint
        + 'Built-in return shapes: tools.read (text), tools.ls, tools.find, tools.grep, tools.edit, and tools.write resolve to strings (split ls/find/grep by "\\n"); '
        + 'tools.bash resolves to { output, exit_code, truncated, full_output_path? } (not .stdout); '
        + `text() returns undefined.${allToolsHint}${allSettledHint} Use Promise.allSettled for speculative reads or paths.`,
    )
  }
  return result
}
