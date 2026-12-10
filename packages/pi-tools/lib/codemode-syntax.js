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
const TDZ_GLOBAL_SHADOW_RE = /^Script error:\nReferenceError:\s*(?:Cannot access '([A-Za-z_$][A-Za-z0-9_$]*)' before initialization|([A-Za-z_$][A-Za-z0-9_$]*) is not initialized)/m
const CODEMODE_GLOBALS = new Set([
  'api', 'tools', 'console', 'store', 'load', 'text', 'image', 'exit',
  'ALL_TOOLS', 'searchTools', 'describeTool', 'describeNamespace',
])
const MISSING_TOOL_PROXY_RE = /^Script error:\nTypeError:\s*tools\.\S+\s+(?:does not exist|is a namespace, not a tool)/m
const RUNTIME_SHAPE_TYPEERROR_RE = /^Script error:\nTypeError:\s*(?:.+ is not a function|Cannot read properties of undefined)/m

export function withCodemodeSyntaxGuidance(result, attemptedCalls, signal, code = '') {
  if (!result.isError || signal?.aborted) return result
  const error = result.content.find(block => block.type === 'text' && /^Script error:\n/m.test(block.text))
  if (!error) return result
  const zeroCalls = attemptedCalls === 0 && result.details?.calls?.length === 0
  if (zeroCalls && /^Script error:\n(?:SyntaxError|ReferenceError):/m.test(error.text)) {
    if (NODE_GLOBAL_REFERENCE_RE.test(error.text)) {
      return {
        ...result,
        content: [...result.content, {
          type: 'text',
          text: 'Codemode sandbox environment recovery\n'
            + 'No nested tool calls were made. MoeJS codemode is a pure JavaScript sandbox with no Node or Web APIs (no require, import, fs, path, os, process, Buffer, fetch, or timers). '
            + 'Use await tools.read, tools.ls, tools.find, tools.grep, tools.edit, tools.write, or tools.bash for all I/O '
            + '(read/ls/find/grep/edit/write resolve to strings; bash resolves to { output, exit_code, truncated, full_output_path? }, not .stdout). '
            + 'Correct the cause before resubmitting codemode; do not repeat unchanged code, enable tools, or change permissions.',
        }],
      }
    }
    const tdzMatch = TDZ_GLOBAL_SHADOW_RE.exec(error.text)
    const shadowedName = tdzMatch?.[1] ?? tdzMatch?.[2]
    if (shadowedName && CODEMODE_GLOBALS.has(shadowedName)) {
      return {
        ...result,
        content: [...result.content, {
          type: 'text',
          text: 'Codemode global shadowing recovery\n'
            + `No nested tool calls were made. Your script declared its own const/let \`${shadowedName}\`, which shadows the top-level global \`${shadowedName}\` from the start of the block. `
            + `Rename the local variable (for example \`const ${shadowedName}Result = await ${shadowedName}(...)\`) and resubmit.`,
        }],
      }
    }
    const reference = /^Script error:\nReferenceError:/m.test(error.text)
    const rawBacktickHint = !reference && typeof code === 'string' && code.includes('String.raw`')
      ? 'Inner backticks (`) terminate String.raw`...` early and ${...} is still evaluated. Prefer tools.read/grep/find + pure JS over bash node -e, or avoid backticks inside embedded scripts and build multiline commands with [...].join("\\n"). '
      : ''
    return {
      ...result,
      content: [...result.content, {
        type: 'text',
        text: (reference ? 'Codemode JavaScript reference recovery\n' : 'Codemode JavaScript syntax recovery\n')
          + 'No nested tool calls were made. '
          + (reference
            ? 'Check undeclared JavaScript names. If ${...} was intended as literal tool input, prevent JavaScript interpolation; String.raw still evaluates it. '
            : `Use the reported location to correct the JavaScript source, or the input to JSON.parse/eval if the error arose there. ${rawBacktickHint}`)
          + 'Correct the cause before resubmitting codemode with its existing input; do not repeat unchanged code, enable tools, or change permissions.\n\n'
          + CODEMODE_STRING_GUIDANCE,
      }],
    }
  }
  if (MISSING_TOOL_PROXY_RE.test(error.text)) {
    return {
      ...result,
      content: [...result.content, {
        type: 'text',
        text: 'Codemode tool lookup recovery\n'
          + 'Reading a missing property on tools throws TypeError even with optional chaining (?.), and a namespace such as tools.mcp__<server> cannot be called directly as a function. '
          + 'Use await api("<name>") or await api({ query }) (or "name" in tools / ALL_TOOLS) to inspect callable tools and namespaces first. '
          + 'api, ALL_TOOLS, searchTools, describeTool, describeNamespace, store, load, text, image, and exit are top-level globals (not properties on tools).',
      }],
    }
  }
  if (RUNTIME_SHAPE_TYPEERROR_RE.test(error.text)) {
    return {
      ...result,
      content: [...result.content, {
        type: 'text',
        text: 'Codemode return-shape recovery\n'
          + 'Built-in return shapes: tools.read (text), tools.ls, tools.find, tools.grep, tools.edit, and tools.write resolve to strings (split ls/find/grep by "\\n"); '
          + 'tools.bash resolves to { output, exit_code, truncated, full_output_path? } (not .stdout); '
          + 'text() returns undefined. Use Promise.allSettled for speculative reads or paths.',
      }],
    }
  }
  return result
}
