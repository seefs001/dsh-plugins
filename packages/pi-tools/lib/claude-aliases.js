const path = args => args.file_path ?? args.path ?? args.notebook_path

function compact(value) {
  return Object.fromEntries(Object.entries(value).filter(([, item]) => item !== undefined))
}

function editOf(item) {
  return { oldText: item.old_string ?? item.oldText, newText: item.new_string ?? item.newText }
}

function number(value) {
  if (value === undefined || value === null || value === '') return undefined
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : undefined
}

export const CLAUDE_CODE_ALIASES = {
  Bash: {
    target: 'bash',
    // external: Claude Code Bash timeout is in milliseconds whereas Pi bash uses seconds
    map: args => compact({
      command: args.command,
      timeout: number(args.timeout) === undefined ? undefined : Math.max(1, Math.ceil(number(args.timeout) / 1000)),
      expectedProbe: args.expectedProbe,
      retryOf: args.retryOf,
    }),
  },
  Read: {
    target: 'read',
    map: args => compact({ path: path(args), offset: number(args.offset), limit: number(args.limit) }),
  },
  Write: {
    target: 'write',
    map: args => compact({ path: path(args), content: args.content }),
  },
  Edit: {
    target: 'edit',
    map: args => compact({ path: path(args), edits: Array.isArray(args.edits) ? args.edits.map(editOf) : [editOf(args)] }),
  },
  MultiEdit: {
    target: 'edit',
    map: args => compact({ path: path(args), edits: Array.isArray(args.edits) ? args.edits.map(editOf) : undefined }),
  },
  Grep: {
    target: 'grep',
    map: args => {
      const around = [args['-C'], args.context, args['-A'], args['-B']].map(number).filter(value => value !== undefined)
      return compact({
        pattern: args.pattern,
        path: args.path,
        glob: args.glob ?? (typeof args.type === 'string' && args.type ? `*.${args.type}` : undefined),
        ignoreCase: args['-i'] ?? args.ignoreCase,
        context: around.length ? Math.max(...around) : undefined,
        limit: number(args.head_limit ?? args.limit),
      })
    },
  },
  Glob: {
    target: 'find',
    map: args => compact({ pattern: args.pattern, path: args.path }),
  },
  LS: {
    target: 'ls',
    map: args => compact({ path: args.path }),
  },
}

const fileAliases = { file_path: 'path', filePath: 'path', filename: 'path', file: 'path', absolute_path: 'path' }
const editAliases = { old_string: 'oldText', new_string: 'newText', old_str: 'oldText', new_str: 'newText', old: 'oldText', new: 'newText' }
const piAliases = {
  bash: { cmd: 'command', script: 'command', timeout_seconds: 'timeout', timeoutSeconds: 'timeout', timeout_sec: 'timeout' },
  read: { ...fileAliases, start_line: 'offset', line: 'offset', lines: 'limit', max_lines: 'limit' },
  write: { ...fileAliases, contents: 'content', text: 'content' },
  edit: { ...fileAliases, ...editAliases },
}

function renameFields(args, aliases) {
  if (!args || typeof args !== 'object' || Array.isArray(args)) return args
  let out = args
  for (const [from, to] of Object.entries(aliases)) {
    if (!Object.hasOwn(args, from)) continue
    if (out === args) out = { ...args }
    if (!Object.hasOwn(out, to)) out[to] = args[from]
    delete out[from]
  }
  return out
}

export function normalizePiArgs(name, args) {
  if (!Object.hasOwn(piAliases, name)) return args
  const fields = name === 'edit' && args?.edits !== undefined ? fileAliases : piAliases[name]
  const out = renameFields(args, fields)
  if (name === 'bash' && typeof out?.timeout === 'string' && /^\d+(?:\.\d+)?$/.test(out.timeout)) {
    return { ...out, timeout: Number(out.timeout) }
  }
  if (name === 'edit' && Array.isArray(out?.edits)) {
    const edits = out.edits.map(edit => renameFields(edit, editAliases))
    if (edits.some((edit, i) => edit !== out.edits[i])) return { ...out, edits }
  }
  return out
}

const TOOLS_PREFIX = 'tools.'

export function stripToolsPrefix(name) {
  return typeof name === 'string' && name.startsWith(TOOLS_PREFIX) && name.length > TOOLS_PREFIX.length
    ? name.slice(TOOLS_PREFIX.length)
    : undefined
}

export function aliasToolCall(block, available, ownNames) {
  const stripped = stripToolsPrefix(block.name)
  const candidate = stripped ?? block.name
  const alias = Object.hasOwn(CLAUDE_CODE_ALIASES, candidate) ? CLAUDE_CODE_ALIASES[candidate] : undefined
  const target = alias ? alias.target : candidate
  const renamed = target !== block.name
  if (renamed && !available(block.name, target)) return block
  const needsArgNormalize = !alias && ownNames.has(target) && Object.hasOwn(piAliases, target)
  if (!renamed && !needsArgNormalize) return block
  if (!alias && !needsArgNormalize) return { ...block, name: target }
  let args
  try {
    args = block.arguments ? JSON.parse(block.arguments) : {}
  } catch {
    return renamed ? { ...block, name: target } : block
  }
  if (!alias) {
    const normalized = normalizePiArgs(target, args)
    if (normalized === args) return renamed ? { ...block, name: target } : block
    return { ...block, name: target, arguments: JSON.stringify(normalized) }
  }
  if (!args || typeof args !== 'object' || Array.isArray(args)) return { ...block, name: target }
  return { ...block, name: target, arguments: JSON.stringify(alias.map(args)) }
}
