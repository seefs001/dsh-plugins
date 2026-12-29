import { posix, win32 } from 'node:path'
import {
  DEFAULT_MAX_BYTES,
  accessErrorText,
  applyReplacementsToOriginal,
  detectImageMimeType,
  formatSize,
  generateEditDiff,
  processImage,
  relativizeFindResultPath,
  truncateHead,
} from './pi.js'
import { resolveEditBatch } from './edit-matcher.js'
import { executeSloppyEdit } from './sloppy-edit.js'
import { applyReadSelector, formatDirectoryRead, parseReadSelector } from './read-selector.js'
import { findPaths } from './search.js'

const MAX_TIMEOUT_MS = 2_147_483_647
const remoteMutationQueues = new Map()
let remoteRegistrationQueue = Promise.resolve()

export async function withRemoteMutationQueues(keys, fn) {
  const unique = [...new Set(keys.filter(key => typeof key === 'string' && key.length > 0))].toSorted()
  if (unique.length === 0) return fn()
  const registration = remoteRegistrationQueue.then(() => {
    const currentQueues = unique.map(key => remoteMutationQueues.get(key) ?? Promise.resolve())
    let releaseNext
    const nextQueue = new Promise(resolveQueue => {
      releaseNext = resolveQueue
    })
    const currentQueue = Promise.all(currentQueues)
    const chainedQueue = currentQueue.then(() => nextQueue)
    for (const key of unique) remoteMutationQueues.set(key, chainedQueue)
    return { unique, currentQueue, chainedQueue, releaseNext }
  })
  remoteRegistrationQueue = registration.then(() => undefined, () => undefined)
  const { unique: lockedKeys, currentQueue, chainedQueue, releaseNext } = await registration
  await currentQueue
  try {
    return await fn()
  } finally {
    releaseNext()
    for (const key of lockedKeys) {
      if (remoteMutationQueues.get(key) === chainedQueue) {
        remoteMutationQueues.delete(key)
      }
    }
  }
}

export async function withRemoteMutationQueue(key, fn) {
  return withRemoteMutationQueues([key], fn)
}
withRemoteMutationQueue.withQueues = withRemoteMutationQueues

const PASSTHROUGH_RESULT = {
  safeParse: value => ({ success: true, data: value }),
}

function hasWindowsRoot(value) {
  return typeof value === 'string' && (/^[a-zA-Z]:[\\/]/.test(value) || value.startsWith('\\\\') || value.startsWith('//'))
}

function isWindowsStylePath(value) {
  return typeof value === 'string' && (/^[a-zA-Z]:(?:[\\/]|$)/.test(value) || value.startsWith('\\\\'))
}

export function resolveRemotePlatform(platform, cwd) {
  if (platform === 'win32') return 'win32'
  if (typeof platform === 'string' && platform) return platform
  return isWindowsStylePath(cwd) ? 'win32' : 'linux'
}

export function resolveRemotePathApi(platform, cwd) {
  return resolveRemotePlatform(platform, cwd) === 'win32' ? win32 : posix
}

function remoteResolvePath(rawPath, cwd, platform) {
  if (typeof rawPath !== 'string' || !rawPath) return cwd
  if (platform === 'win32') {
    if (hasWindowsRoot(rawPath)) return win32.resolve(rawPath)
    if (hasWindowsRoot(cwd)) {
      const driveRel = /^([a-zA-Z]):(.*)$/.exec(rawPath)
      if (driveRel && cwd.slice(0, 2).toLowerCase() !== `${driveRel[1].toLowerCase()}:`) {
        return win32.resolve(`${driveRel[1]}:\\`, driveRel[2])
      }
      return win32.resolve(cwd, rawPath)
    }
    return win32.normalize(win32.join(cwd, rawPath))
  }
  if (posix.isAbsolute(rawPath)) return posix.resolve(rawPath)
  if (posix.isAbsolute(cwd)) return posix.resolve(cwd, rawPath)
  return posix.normalize(posix.join(cwd, rawPath))
}

function isRemoteErrno(code) {
  return typeof code === 'string' && code.length > 0
}

function reviveRemoteError(error, fallback) {
  const remote = error?.remote
  if (!remote) return error
  const err = new Error(remote.message || fallback || error.message, { cause: error })
  if (remote.name) err.name = remote.name
  if (isRemoteErrno(remote.code)) err.code = remote.code
  return err
}

function createHostUnavailableError(hostId) {
  const error = new Error(`host "${hostId}" is unavailable: no execution host registry is loaded`)
  error.name = 'HostUnavailableError'
  error.code = 'HOST_UNAVAILABLE'
  return error
}

async function remoteSandboxPolicy(policy, directory, defaultDirectory) {
  if (!policy) return undefined
  if (directory !== undefined) return { mode: policy.mode, workspaceRoot: directory }
  if (policy.mode === 'danger-full-access') return undefined
  return { mode: policy.mode, workspaceRoot: await defaultDirectory() }
}

async function remoteFsAction(request, env) {
  const pathApi = env.path
  const baseCwd = request.cwd ?? env.cwd
  const resolveInput = input => {
    const raw = typeof input === 'string' && input ? input : '.'
    if (raw === '~' || raw.startsWith('~/') || (env.platform === 'win32' && raw.startsWith('~\\'))) {
      return raw
    }
    return pathApi.resolve(baseCwd, raw)
  }
  const toErrno = (code, message) => Object.assign(new Error(message), { code })

  if (request.op === 'stat') {
    const target = await env.files.resolve(resolveInput(request.path), { cwd: baseCwd, signal: env.signal })
    const info = await env.files.stat(target, env.signal)
    return {
      path: env.files.processPath(target),
      info: info ? { type: info.type, size: info.size, mode: info.mode } : null,
    }
  }

  if (request.op === 'readFile') {
    const target = await env.files.resolve(resolveInput(request.path), { cwd: baseCwd, signal: env.signal })
    const info = await env.files.stat(target, env.signal)
    if (!info) throw toErrno('ENOENT', `ENOENT: no such file, open '${request.path}'`)
    if (info.type !== 'file') throw toErrno('EISDIR', `Not a regular file: ${request.path}`)
    const bytes = await env.files.readBytes(target, env.signal, info.size)
    return { path: env.files.processPath(target), bytes, size: info.size }
  }

  if (request.op === 'readHeader') {
    const target = await env.files.resolve(resolveInput(request.path), { cwd: baseCwd, signal: env.signal })
    const resolvedPath = env.files.processPath(target)
    const fh = await env.fs.open(resolvedPath, 'r')
    try {
      const length = Math.max(0, Math.min(request.length ?? 4100, 65536))
      const buf = Buffer.alloc(length)
      const { bytesRead } = await fh.read(buf, 0, length, 0)
      return { bytes: new Uint8Array(buf.buffer, buf.byteOffset, bytesRead) }
    } finally {
      await fh.close()
    }
  }

  if (request.op === 'writeFile') {
    const target = await env.files.resolve(resolveInput(request.path), { cwd: baseCwd, signal: env.signal })
    await env.files.writeText(target, request.content, undefined, env.signal)
    return { path: env.files.processPath(target) }
  }

  if (request.op === 'listDir') {
    const target = await env.files.resolve(resolveInput(request.path), { cwd: baseCwd, signal: env.signal })
    const entries = await env.files.listDir(target, env.signal)
    return {
      path: env.files.processPath(target),
      entries: entries.map(entry => ({ name: entry.name, type: entry.type })),
    }
  }

  throw new Error(`Unknown remote fs op: ${request.op}`)
}

async function remoteBashAction(request, env) {
  if (env.platform === 'win32') return { kind: 'platform', platform: env.platform }
  const cwd = request.cwd ?? env.cwd
  let directory = false
  try {
    directory = (await env.fs.stat(cwd)).isDirectory()
  } catch {}
  if (!directory) return { kind: 'workdir', cwd }
  const maxMessageBytes = Number.isFinite(env.limits?.maxMessageBytes) ? env.limits.maxMessageBytes : 1024 * 1024
  const maxBytes = Number.isFinite(request.maxBytes) && request.maxBytes >= 0 ? request.maxBytes : maxMessageBytes
  const budget = Math.max(0, Math.min(maxBytes, Math.floor((maxMessageBytes - 4096 - 2 * cwd.length) / 4)))
  const tail = (text, discarded) => {
    const bytes = Buffer.from(text, 'utf8')
    if (bytes.length <= budget) return { text, truncated: Boolean(discarded) }
    let start = bytes.length - budget
    while (start < bytes.length && (bytes[start] & 0xc0) === 0x80) start++
    return { text: bytes.subarray(start).toString('utf8'), truncated: true }
  }
  const result = await env.exec(['/usr/bin/env', 'bash', '-c', request.command], { cwd })
  const stdout = tail(result.stdout, result.stdoutTruncated)
  const stderr = tail(result.stderr, result.stderrTruncated)
  return {
    kind: 'exited',
    cwd,
    exitCode: result.exitCode,
    signal: result.signal,
    stdout: stdout.text,
    stderr: stderr.text,
    stdoutTruncated: stdout.truncated,
    stderrTruncated: stderr.truncated,
  }
}

async function remoteSearchAction(request, env) {
  const workdir = request.cwd ?? env.cwd
  const findExecutable = async names => {
    if (env.platform === 'win32') {
      for (const name of names) {
        try {
          const probe = await env.exec(['where.exe', name], { cwd: workdir })
          if (probe.exitCode === 0) {
            const first = probe.stdout.trim().split(/\r?\n/)[0]?.trim() || ''
            if (first) return first
          }
        } catch {}
      }
      return ''
    }
    const expr = names.map(name => `command -v ${name}`).join(' || ')
    const probe = await env.exec(['/usr/bin/env', 'sh', '-c', `${expr} || true`], { cwd: workdir })
    return probe.stdout.trim().split(/\r?\n/)[0]?.trim() || ''
  }
  if (request.kind === 'rg') {
    const executable = env.ripgrep || await findExecutable(['rg'])
    if (!executable) {
      return { kind: 'missing', tool: 'rg', platform: env.platform }
    }
    const result = await env.exec([executable, ...request.args], { cwd: workdir })
    return {
      kind: 'exited',
      exitCode: result.exitCode,
      signal: result.signal,
      stdout: result.stdout,
      stderr: result.stderr,
      stdoutTruncated: Boolean(result.stdoutTruncated),
      stderrTruncated: Boolean(result.stderrTruncated),
    }
  }
  const fdBin = await findExecutable(['fd', 'fdfind'])
  if (fdBin) {
    const result = await env.exec([fdBin, ...request.args], { cwd: workdir })
    return {
      kind: 'exited',
      exitCode: result.exitCode,
      signal: result.signal,
      stdout: result.stdout,
      stderr: result.stderr,
      stdoutTruncated: Boolean(result.stdoutTruncated),
      stderrTruncated: Boolean(result.stderrTruncated),
    }
  }
  const rgBin = env.ripgrep || await findExecutable(['rg'])
  if (rgBin) {
    const rgArgs = ['--files', '--hidden', '--color=never', '--no-config']
    if (request.glob) {
      const rawGlob = env.platform === 'win32' ? String(request.glob).replaceAll('\\', '/') : String(request.glob)
      const normalized = rawGlob.replace(/^(?:\.\/)+/, '')
      const pattern = normalized.includes('/') && !normalized.startsWith('/') ? `/${normalized}` : normalized
      rgArgs.push(normalized === normalized.toLowerCase() ? '--iglob' : '--glob', pattern)
    }
    const root = request.root || workdir
    const result = await env.exec([rgBin, ...rgArgs, '.'], { cwd: root })
    return {
      kind: 'exited',
      exitCode: result.exitCode,
      signal: result.signal,
      stdout: result.stdout,
      stderr: result.stderr,
      stdoutTruncated: Boolean(result.stdoutTruncated),
      stderrTruncated: Boolean(result.stderrTruncated),
      fallback: 'rg',
    }
  }
  const root = request.root || workdir
  const limit = Number.isInteger(request.limit) && request.limit > 0 ? request.limit : 1000
  const globToRegex = raw => {
    const rawGlob = env.platform === 'win32' ? String(raw || '*').replaceAll('\\', '/') : String(raw || '*')
    const cleaned = rawGlob
      .replace(/^(?:\.\/)+/, '')
      .replace(/\*{2,}/g, '**')
      .replace(/(?:\*\*\/)+/g, '**/')
      .replace(/(?:\/\*\*)+/g, '/**')
    const caseInsensitive = cleaned === cleaned.toLowerCase()
    const doubleStarCount = cleaned.split('**').length - 1
    if (doubleStarCount > 4) {
      const targetPattern = caseInsensitive ? cleaned.toLowerCase() : cleaned
      const matchDp = input => {
        const str = caseInsensitive ? input.toLowerCase() : input
        const pLen = targetPattern.length
        const sLen = str.length
        let prev = new Uint8Array(sLen + 1)
        let curr = new Uint8Array(sLen + 1)
        prev[0] = 1
        for (let pi = 0; pi < pLen; pi++) {
          curr.fill(0)
          const ch = targetPattern[pi]
          if (ch === '*' && targetPattern[pi + 1] === '*') {
            pi++
            const skipSlash = targetPattern[pi + 1] === '/'
            if (skipSlash) pi++
            let seen = false
            for (let si = 0; si <= sLen; si++) {
              if (prev[si]) seen = true
              if (seen && (!skipSlash || si === 0 || str[si - 1] === '/' || prev[si])) curr[si] = 1
            }
          } else if (ch === '*') {
            for (let si = 0; si <= sLen; si++) {
              if (prev[si]) {
                curr[si] = 1
                for (let k = si; k < sLen && str[k] !== '/'; k++) curr[k + 1] = 1
              }
            }
          } else if (ch === '?') {
            for (let si = 0; si < sLen; si++) {
              if (prev[si] && str[si] !== '/') curr[si + 1] = 1
            }
          } else {
            for (let si = 0; si < sLen; si++) {
              if (prev[si] && str[si] === ch) curr[si + 1] = 1
            }
          }
          const swap = prev
          prev = curr
          curr = swap
        }
        return prev[sLen] === 1
      }
      return { test: matchDp, hasSlash: cleaned.includes('/') }
    }
    let out = ''
    for (let i = 0; i < cleaned.length; i++) {
      const ch = cleaned[i]
      if (ch === '*') {
        if (cleaned[i + 1] === '*') {
          if (cleaned[i + 2] === '/') { out += '(?:.*/)?'; i += 2 }
          else { out += '.*'; i += 1 }
        } else {
          out += '[^/]*'
        }
      } else if (ch === '?') {
        out += '[^/]'
      } else if ('\\^$.|+()[]{}'.includes(ch)) {
        out += '\\' + ch
      } else {
        out += ch
      }
    }
    const re = new RegExp(`^${out}$`, caseInsensitive ? 'i' : '')
    return { test: candidate => re.test(candidate), hasSlash: cleaned.includes('/') }
  }
  const { test: matchGlob, hasSlash } = globToRegex(request.glob)
  const skipped = new Set(['.git', 'node_modules'])
  const found = []
  const walk = async (dir, relPrefix) => {
    if (env.signal.aborted || found.length >= limit) return
    let entries
    try { entries = await env.fs.readdir(dir, { withFileTypes: true }) } catch { return }
    for (const entry of entries) {
      if (env.signal.aborted || found.length >= limit) return
      const name = entry.name
      if (skipped.has(name)) continue
      const rel = relPrefix ? `${relPrefix}/${name}` : name
      const full = env.path.join(dir, name)
      const isDir = entry.isDirectory()
      const candidate = hasSlash ? rel : name
      if (matchGlob(candidate)) found.push(isDir ? `${rel}/` : rel)
      if (isDir) await walk(full, rel)
    }
  }
  await walk(root, '')
  return {
    kind: 'exited',
    exitCode: 0,
    signal: null,
    stdout: found.join('\n'),
    stderr: '',
    stdoutTruncated: false,
    stderrTruncated: false,
    fallback: 'fs',
  }
}

const runnerCache = new WeakMap()

function getExecHostRunners(execHosts) {
  let cached = runnerCache.get(execHosts)
  if (!cached) {
    cached = {
      fs: execHosts.define(remoteFsAction, { result: PASSTHROUGH_RESULT }),
      bash: execHosts.define(remoteBashAction, { result: PASSTHROUGH_RESULT }),
      search: execHosts.define(remoteSearchAction, { result: PASSTHROUGH_RESULT }),
    }
    runnerCache.set(execHosts, cached)
  }
  return cached
}

function requireExecHosts(ctx, target) {
  const execHosts = ctx.get?.('execHosts')
  if (!execHosts || typeof execHosts.define !== 'function' || typeof execHosts.handle !== 'function') {
    throw createHostUnavailableError(target.id)
  }
  return { execHosts, handle: execHosts.handle(target.id), runners: getExecHostRunners(execHosts) }
}

export async function resolveRemoteCwd(ctx, exec) {
  const target = exec.host
  if (!target) return null
  const { execHosts, handle } = requireExecHosts(ctx, target)
  const caps = await execHosts.capabilities(handle, { signal: exec.signal })
  const cwd = target.cwd ?? caps.cwd
  return {
    cwd,
    platform: resolveRemotePlatform(caps.platform, cwd),
    home: caps.home,
  }
}

export function resolveRemoteInputPath(rawPath, cwd, platform, home) {
  const targetPlatform = resolveRemotePlatform(platform, cwd)
  if (typeof rawPath !== 'string' || !rawPath) return cwd
  const pathApi = targetPlatform === 'win32' ? win32 : posix
  let value = rawPath
  if (value === '~' || value.startsWith('~/') || (targetPlatform === 'win32' && value.startsWith('~\\'))) {
    if (!home) return value
    value = value === '~' ? home : pathApi.join(home, value.slice(2))
  }
  return remoteResolvePath(value, cwd, targetPlatform)
}

export function createRemoteOperations(ctx, exec, remoteInfo, config = {}) {
  const target = exec.host
  const { execHosts, handle, runners } = requireExecHosts(ctx, target)
  const signal = exec.signal
  const cwd = remoteInfo.cwd
  const platform = resolveRemotePlatform(remoteInfo.platform, cwd)
  const home = remoteInfo.home
  const pathApi = platform === 'win32' ? win32 : posix
  const policy = ctx.sandboxPolicy?.resolve({ session: exec.agent?.session })
  const resolveSandbox = () => remoteSandboxPolicy(
    policy,
    target.cwd ?? cwd,
    async () => (await execHosts.capabilities(handle, { signal })).cwd,
  )

  const mapPath = input => resolveRemoteInputPath(input, cwd, platform, home)

  async function runFs(request, withSandbox = false) {
    const sandbox = withSandbox ? await resolveSandbox() : undefined
    try {
      return await runners.fs(handle, { ...request, cwd }, {
        signal,
        ...(sandbox ? { sandbox } : {}),
      })
    } catch (error) {
      throw reviveRemoteError(error, `${request.op} failed on host "${target.id}"`)
    }
  }

  async function statInfo(path) {
    const res = await runFs({ op: 'stat', path: mapPath(path) })
    return res
  }

  async function readFile(path) {
    const res = await runFs({ op: 'readFile', path: mapPath(path) })
    return Buffer.from(res.bytes)
  }

  async function readTextBounded(path, maxBytes) {
    const res = await statInfo(path)
    if (!res.info || res.info.type !== 'file') return null
    if (!Number.isSafeInteger(res.info.size) || res.info.size < 0 || res.info.size > maxBytes) return null
    const buf = await readFile(path)
    if (buf.includes(0)) return null
    return buf.toString('utf8')
  }

  async function readTextForDiff(path, maxBytes) {
    let res
    try {
      res = await statInfo(path)
    } catch {
      return { status: 'unreadable', text: null }
    }
    if (!res.info) return { status: 'missing', text: null }
    if (res.info.type !== 'file') return { status: 'unreadable', text: null }
    if (!Number.isSafeInteger(res.info.size) || res.info.size < 0 || res.info.size > maxBytes) {
      return { status: 'too-large', text: null, size: res.info.size }
    }
    try {
      const buf = await readFile(path)
      if (buf.includes(0)) return { status: 'binary', text: null, size: res.info.size }
      return { status: 'ok', text: buf.toString('utf8'), size: res.info.size }
    } catch {
      return { status: 'unreadable', text: null }
    }
  }

  async function writeFile(path, content) {
    await runFs({ op: 'writeFile', path: mapPath(path), content }, true)
  }

  const exists = async path => (await statInfo(path)).info !== null
  const processPath = async input => (await statInfo(input)).path
  const stat = async input => {
    const res = await statInfo(input)
    if (!res.info) throw Object.assign(new Error(`Path not found: ${input}`), { code: 'ENOENT' })
    return res.info
  }
  const access = async path => {
    const res = await statInfo(path)
    if (!res.info) throw Object.assign(new Error(`ENOENT: no such file, open '${path}'`), { code: 'ENOENT' })
    if (res.info.type !== 'file') throw Object.assign(new Error(`Not a regular file: ${path}`), { code: 'EISDIR' })
  }

  const pending = new Set()
  const lines = (kind, args, onLine, workdir = cwd, extra = {}) => {
    const task = (async () => {
      let res
      try {
        res = await runners.search(handle, {
          kind,
          args,
          cwd: workdir ? mapPath(workdir) : cwd,
          ...(extra.glob ? { glob: extra.glob } : {}),
          ...(extra.root ? { root: mapPath(extra.root) } : {}),
          ...(extra.limit ? { limit: extra.limit } : {}),
        }, { signal })
      } catch (error) {
        throw reviveRemoteError(error, `${kind} failed on host "${target.id}"`)
      }
      if (res.kind === 'missing') {
        throw new Error(`${res.tool} is not installed on host "${target.id}" (${res.platform})`)
      }
      const stdoutTruncated = Boolean(res.stdoutTruncated)
      const stderrTruncated = Boolean(res.stderrTruncated)
      let limited = false
      if (!stdoutTruncated && res.stdout) {
        const rows = res.stdout.split(/\r?\n/)
        for (const row of rows) {
          if (onLine(row) === false) {
            limited = true
            break
          }
        }
      }
      return {
        exitCode: res.exitCode,
        signal: res.signal,
        stderr: (res.stderr || '').trim(),
        limited,
        stdoutTruncated,
        stderrTruncated,
      }
    })()
    pending.add(task)
    void task.then(() => pending.delete(task), () => pending.delete(task))
    return task
  }

  let listing
  let exitCode
  let hostTruncation = null
  const listedPaths = []

  return {
    remote: true,
    platform,
    cwd,
    drain: () => Promise.allSettled(pending),
    listedPaths,
    get listedTotal() { return listing?.size },
    ls: {
      exists,
      stat: async input => {
        const name = pathApi.basename(input)
        const known = listing?.get(name)
        const type = known && known !== 'other' ? known : (await stat(input)).type
        if (listing) listedPaths.push(type === 'directory' ? name + '/' : name)
        return { isDirectory: () => type === 'directory' }
      },
      readdir: async input => {
        const res = await runFs({ op: 'listDir', path: mapPath(input) })
        listing = new Map()
        for (const { name, type } of res.entries) listing.set(name, type)
        return [...listing.keys()]
      },
    },
    find: {
      exists,
      glob: async (pattern, root, options) => {
        const mappedRoot = await processPath(root)
        const findLines = (kind, args, onLine, workdir) => lines(kind, args, onLine, workdir, { glob: pattern, root: mappedRoot, limit: options.limit })
        return findPaths({ exists, lines: findLines }, pattern, mappedRoot, options.limit, platform)
      },
    },
    grep: {
      path: input => processPath(mapPath(input)),
      lines,
      isDirectory: async input => (await stat(input)).type === 'directory',
      platform,
    },
    read: {
      readFile,
      readTextBounded,
      readTextForDiff,
      stat: async path => (await statInfo(path)).info,
      listDir: async path => (await runFs({ op: 'listDir', path: mapPath(path) })).entries,
      access,
      detectImageMimeType: async path => {
        const res = await runFs({ op: 'readHeader', path: mapPath(path), length: 4100 })
        return detectImageMimeType(res.bytes)
      },
    },
    edit: { readFile, writeFile, access },
    write: {
      writeFile,
      mkdir: async () => {},
    },
    get exitCode() { return exitCode },
    get hostTruncation() { return hostTruncation },
    bash: {
      async exec(command, workdir, { signal: callSignal, timeout, onData }) {
        if (timeout !== undefined && (!Number.isFinite(timeout) || timeout <= 0)) {
          throw new Error('Invalid timeout: must be a finite number of seconds')
        }
        if (timeout !== undefined && timeout * 1000 > MAX_TIMEOUT_MS) {
          throw new Error(`Invalid timeout: maximum is ${MAX_TIMEOUT_MS / 1000} seconds`)
        }
        const effectiveSignal = callSignal ?? signal
        effectiveSignal?.throwIfAborted()
        let timedOut = false
        const timeoutController = timeout === undefined ? null : new AbortController()
        const timer = timeout === undefined ? undefined : setTimeout(() => {
          timedOut = true
          timeoutController.abort(new Error(`timeout:${timeout}`))
        }, timeout * 1000)
        try {
          const signals = [effectiveSignal, timeoutController?.signal].filter(Boolean)
          const runSignal = signals.length > 1
            ? AbortSignal.any(signals)
            : (signals[0] ?? undefined)
          const sandbox = await resolveSandbox()
          const outcome = await runners.bash(handle, {
            command,
            cwd: workdir ? mapPath(workdir) : cwd,
            maxBytes: config.remoteBashMaxBytes ?? 256 * 1024,
          }, {
            signal: runSignal,
            awaitStop: true,
            ...(sandbox ? { sandbox } : {}),
          })
          if (outcome.kind === 'platform') {
            throw new Error(`bash runs only on POSIX hosts; host "${target.id}" runs on ${outcome.platform}`)
          }
          if (outcome.kind === 'workdir') {
            throw new Error(`workdir "${outcome.cwd}" is not a directory on host "${target.id}"`)
          }
          const stdoutTruncated = Boolean(outcome.stdoutTruncated)
          const stderrTruncated = Boolean(outcome.stderrTruncated)
          hostTruncation = (stdoutTruncated || stderrTruncated)
            ? { stdoutTruncated, stderrTruncated }
            : null
          if (outcome.stdout) onData(Buffer.from(outcome.stdout, 'utf8'))
          if (outcome.stderr) onData(Buffer.from(outcome.stderr, 'utf8'))
          exitCode = outcome.exitCode
          return { exitCode: outcome.exitCode }
        } catch (error) {
          if (effectiveSignal?.aborted) throw new Error('aborted', { cause: error })
          if (timedOut) throw new Error(`timeout:${timeout}`, { cause: error })
          throw reviveRemoteError(error, `bash failed on host "${target.id}"`)
        } finally {
          clearTimeout(timer)
        }
      },
    },
  }
}

function throwIfRemoteAborted(signal) {
  if (signal?.aborted) throw new Error('Operation aborted')
}

function toReadOutput(content) {
  const text = content.find(block => block.type === 'text')?.text ?? ''
  const image = content.find(block => block.type === 'image')
  return image ? { type: 'image', data: image.data, mimeType: image.mimeType, note: text } : text
}

function mutationQueueKey(hostId, targetPath, platform) {
  const normalized = platform === 'win32' ? targetPath.toLowerCase() : targetPath
  return `remote:${hostId ?? ''}:${normalized}`
}

export async function executeRemoteTool(name, input, { operations, remoteInfo, hostId, signal, matchOptions, performWrite, formatValidationError }) {
  const cwd = remoteInfo.cwd
  const platform = resolveRemotePlatform(remoteInfo.platform, cwd)
  const pathApi = platform === 'win32' ? win32 : posix
  const resolveTarget = rawPath => resolveRemoteInputPath(rawPath, cwd, platform, remoteInfo.home)

  if (name === 'read') {
    throwIfRemoteAborted(signal)
    const parsed = parseReadSelector(input.path)
    let rawDisplayPath = input.path
    let targetPath = resolveTarget(input.path)
    let activeSelector = { kind: 'none' }
    const literalStat = operations.read.stat ? await operations.read.stat(targetPath) : null
    throwIfRemoteAborted(signal)
    if (literalStat?.type === 'directory' && operations.read.listDir) {
      const entries = await operations.read.listDir(targetPath)
      const listed = formatDirectoryRead(rawDisplayPath, targetPath, entries)
      return { content: listed.content, details: undefined, meta: listed.meta, structuredContent: listed.content[0].text }
    }
    if (!literalStat && parsed.selector.kind !== 'none') {
      const baseTarget = resolveTarget(parsed.basePath)
      const baseStat = operations.read.stat ? await operations.read.stat(baseTarget) : null
      throwIfRemoteAborted(signal)
      if (baseStat?.type === 'directory' && operations.read.listDir) {
        const entries = await operations.read.listDir(baseTarget)
        const listed = formatDirectoryRead(parsed.basePath, baseTarget, entries)
        return { content: listed.content, details: undefined, meta: listed.meta, structuredContent: listed.content[0].text }
      }
      if (baseStat?.type === 'file') {
        rawDisplayPath = parsed.basePath
        targetPath = baseTarget
        activeSelector = parsed.selector
      }
    }
    await operations.read.access(targetPath)
    throwIfRemoteAborted(signal)
    if (activeSelector.kind !== 'none') {
      const buffer = await operations.read.readFile(targetPath)
      throwIfRemoteAborted(signal)
      const applied = applyReadSelector(buffer, activeSelector, rawDisplayPath)
      if (applied.isError) return applied
      return {
        content: applied.content,
        details: applied.truncation ? { truncation: applied.truncation } : undefined,
        structuredContent: toReadOutput(applied.content),
        selectorTarget: { path: targetPath, displayPath: rawDisplayPath, firstLine: applied.firstLine ?? 1 },
      }
    }
    const mimeType = operations.read.detectImageMimeType
      ? await operations.read.detectImageMimeType(targetPath)
      : undefined
    throwIfRemoteAborted(signal)
    let content
    let details
    if (mimeType) {
      const buffer = await operations.read.readFile(targetPath)
      throwIfRemoteAborted(signal)
      const processed = await processImage(buffer, mimeType, { autoResizeImages: true })
      throwIfRemoteAborted(signal)
      if (!processed.ok) {
        content = [{ type: 'text', text: `Read image file ${input.path} [${mimeType}]\n${processed.message}` }]
      } else {
        let textNote = `Read image file ${input.path} [${processed.mimeType}]`
        if (processed.hints.length > 0) textNote += `\n${processed.hints.join('\n')}`
        content = [
          { type: 'text', text: textNote },
          { type: 'image', data: processed.data, mimeType: processed.mimeType },
        ]
      }
    } else {
      const buffer = await operations.read.readFile(targetPath)
      throwIfRemoteAborted(signal)
      const { offset, limit } = input
      const startLine = offset ? Math.max(0, offset - 1) : 0
      const startLineDisplay = startLine + 1
      const allLines = buffer.toString('utf-8').split('\n')
      const totalFileLines = allLines.length
      if (startLine >= totalFileLines) {
        throw new Error(`Offset ${offset} is beyond end of file (${totalFileLines} lines total)`)
      }
      const endLine = limit === undefined ? undefined : Math.min(startLine + limit, totalFileLines)
      const truncation = truncateHead(allLines.slice(startLine, endLine).join('\n'))
      const firstLineBytes = truncation.firstLineExceedsLimit ? Buffer.byteLength(allLines[startLine], 'utf-8') : 0
      const userLimitedLines = limit === undefined ? undefined : Math.min(startLine + limit, totalFileLines) - startLine
      let outputText
      if (truncation.firstLineExceedsLimit) {
        const firstLineSize = formatSize(firstLineBytes)
        outputText = `[Line ${startLineDisplay} is ${firstLineSize}, exceeds ${formatSize(DEFAULT_MAX_BYTES)} limit. Use bash: sed -n '${startLineDisplay}p' ${input.path} | head -c ${DEFAULT_MAX_BYTES}]`
        details = { truncation }
      } else if (truncation.truncated) {
        const endLineDisplay = startLineDisplay + truncation.outputLines - 1
        const nextOffset = endLineDisplay + 1
        outputText = truncation.content
        if (truncation.truncatedBy === 'lines') {
          outputText += `\n\n[Showing lines ${startLineDisplay}-${endLineDisplay} of ${totalFileLines}. Use offset=${nextOffset} to continue.]`
        } else {
          outputText += `\n\n[Showing lines ${startLineDisplay}-${endLineDisplay} of ${totalFileLines} (${formatSize(DEFAULT_MAX_BYTES)} limit). Use offset=${nextOffset} to continue.]`
        }
        details = { truncation }
      } else if (userLimitedLines !== undefined && startLine + userLimitedLines < totalFileLines) {
        const remaining = totalFileLines - (startLine + userLimitedLines)
        const nextOffset = startLine + userLimitedLines + 1
        outputText = `${truncation.content}\n\n[${remaining} more lines in file. Use offset=${nextOffset} to continue.]`
      } else {
        outputText = truncation.content
      }
      content = [{ type: 'text', text: outputText }]
    }
    return { content, details, structuredContent: toReadOutput(content) }
  }

  if (name === 'write') {
    const targetPath = resolveTarget(input.path)
    const dir = pathApi.dirname(targetPath)
    return withRemoteMutationQueue(mutationQueueKey(hostId, targetPath, platform), async () => {
      throwIfRemoteAborted(signal)
      await operations.write.mkdir(dir)
      throwIfRemoteAborted(signal)
      await operations.write.writeFile(targetPath, input.content)
      throwIfRemoteAborted(signal)
      return {
        content: [{ type: 'text', text: `Successfully wrote to ${input.path}` }],
        details: undefined,
      }
    })
  }

  if (name === 'edit') {
    if (typeof input.input === 'string' && !input.path && !input.edits) {
      return executeSloppyEdit({
        input: input.input,
        resolveFile: async rawPath => {
          const targetPath = resolveTarget(rawPath)
          try {
            await operations.edit.access(targetPath)
          } catch (error) {
            throwIfRemoteAborted(signal)
            return { error: `Could not edit file: ${rawPath}. ${accessErrorText(error)}.` }
          }
          return {
            shown: rawPath,
            absolutePath: targetPath,
            queueKey: mutationQueueKey(hostId, targetPath, platform),
          }
        },
        readFile: targetPath => operations.edit.readFile(targetPath),
        writeFile: async (target, finalContent, beforeBuf) => {
          const before = beforeBuf.length <= 2 * 1024 * 1024 && !beforeBuf.includes(0) ? beforeBuf.toString('utf8') : null
          if (typeof performWrite === 'function') {
            const outcome = await performWrite(target.absolutePath, finalContent, before)
            if (outcome.interceptedError) {
              return {
                error: { ok: false, ...outcome.interceptedError },
                errorText: typeof formatValidationError === 'function'
                  ? formatValidationError(outcome.interceptedError)
                  : String(outcome.interceptedError?.hint ?? outcome.interceptedError?.code ?? 'Write rejected'),
              }
            }
            return {
              committedFile: outcome.committedFile,
              capturedBefore: before,
              commitReceipt: outcome.commitReceipt,
            }
          }
          await operations.edit.writeFile(target.absolutePath, finalContent)
          return {
            committedFile: { path: target.absolutePath, text: finalContent, normalized: false },
            capturedBefore: before,
            commitReceipt: null,
          }
        },
        withQueue: withRemoteMutationQueue,
        generateEditDiff,
        applyReplacementsToOriginal,
        matchOptions,
        signal,
      })
    }
    if (!Array.isArray(input.edits) || input.edits.length === 0) {
      throw new Error('Edit tool input is invalid. edits must contain at least one replacement.')
    }
    const targetPath = resolveTarget(input.path)
    return withRemoteMutationQueue(mutationQueueKey(hostId, targetPath, platform), async () => {
      throwIfRemoteAborted(signal)
      try {
        await operations.edit.access(targetPath)
      } catch (error) {
        throwIfRemoteAborted(signal)
        throw new Error(`Could not edit file: ${input.path}. ${accessErrorText(error)}.`, { cause: error })
      }
      throwIfRemoteAborted(signal)
      const buffer = await operations.edit.readFile(targetPath)
      throwIfRemoteAborted(signal)
      const resolved = resolveEditBatch(buffer, input.edits, { ...matchOptions, path: input.path })
      if (!resolved.ok) return resolved.error
      const editDiff = generateEditDiff(input.path, resolved.normalizedContent, resolved.newContent, resolved.replacements)
      throwIfRemoteAborted(signal)
      const finalContent = resolved.bom + (
        resolved.originalContent === resolved.normalizedContent
          ? resolved.newContent
          : applyReplacementsToOriginal(resolved.originalContent, resolved.replacements)
      )
      await operations.edit.writeFile(targetPath, finalContent)
      throwIfRemoteAborted(signal)
      return {
        content: [{ type: 'text', text: `Successfully replaced ${input.edits.length} block(s) in ${input.path}.` }],
        details: editDiff,
      }
    })
  }

  if (name === 'find') {
    throwIfRemoteAborted(signal)
    const searchPath = resolveTarget(input.path || '.')
    const effectiveLimit = Math.max(1, Math.floor(input.limit ?? 1000))
    if (!(await operations.find.exists(searchPath))) {
      throw new Error(`Path not found: ${searchPath}`)
    }
    throwIfRemoteAborted(signal)
    const results = await operations.find.glob(input.pattern, searchPath, {
      ignore: ['**/node_modules/**', '**/.git/**'],
      limit: effectiveLimit + 1,
    })
    throwIfRemoteAborted(signal)
    if (results.length === 0) {
      return {
        content: [{ type: 'text', text: 'No files found matching pattern' }],
        details: undefined,
      }
    }
    const resultLimitReached = results.length > effectiveLimit
    const relativized = results
      .slice(0, effectiveLimit)
      .map(entry => relativizeFindResultPath(entry, searchPath, pathApi))
    const truncation = truncateHead(relativized.join('\n'), { maxLines: Number.MAX_SAFE_INTEGER })
    let resultOutput = truncation.content
    const details = {}
    const notices = []
    if (resultLimitReached) {
      notices.push(`${effectiveLimit} results limit reached`)
      details.resultLimitReached = effectiveLimit
    }
    if (truncation.truncated) {
      notices.push(`${formatSize(DEFAULT_MAX_BYTES)} limit reached`)
      details.truncation = truncation
    }
    if (notices.length > 0) {
      resultOutput += `\n\n[${notices.join('. ')}]`
    }
    return {
      content: [{ type: 'text', text: resultOutput }],
      details: Object.keys(details).length > 0 ? details : undefined,
    }
  }

  if (name === 'ls') {
    throwIfRemoteAborted(signal)
    const dirPath = resolveTarget(input.path || '.')
    const effectiveLimit = Math.max(1, Math.floor(input.limit ?? 500))
    if (!(await operations.ls.exists(dirPath))) {
      throw new Error(`Path not found: ${dirPath}`)
    }
    throwIfRemoteAborted(signal)
    const dirStat = await operations.ls.stat(dirPath)
    if (!dirStat.isDirectory()) {
      throw new Error(`Not a directory: ${dirPath}`)
    }
    let entries
    try {
      entries = await operations.ls.readdir(dirPath)
    } catch (error) {
      throw new Error(`Cannot read directory: ${error.message}`, { cause: error })
    }
    throwIfRemoteAborted(signal)
    entries.sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()))
    const results = []
    let entryLimitReached = false
    for (const entry of entries) {
      if (results.length >= effectiveLimit) {
        entryLimitReached = true
        break
      }
      const fullPath = pathApi.join(dirPath, entry)
      let suffix = ''
      try {
        const entryStat = await operations.ls.stat(fullPath)
        if (entryStat.isDirectory()) suffix = '/'
      } catch {
        continue
      }
      results.push(entry + suffix)
    }
    if (results.length === 0) {
      return { content: [{ type: 'text', text: '(empty directory)' }], details: undefined }
    }
    const truncation = truncateHead(results.join('\n'), { maxLines: Number.MAX_SAFE_INTEGER })
    let output = truncation.content
    const details = {}
    const notices = []
    if (entryLimitReached) {
      notices.push(`${effectiveLimit} entries limit reached. Use limit=${effectiveLimit * 2} for more`)
      details.entryLimitReached = effectiveLimit
    }
    if (truncation.truncated) {
      notices.push(`${formatSize(DEFAULT_MAX_BYTES)} limit reached`)
      details.truncation = truncation
    }
    if (notices.length > 0) {
      output += `\n\n[${notices.join('. ')}]`
    }
    return {
      content: [{ type: 'text', text: output }],
      details: Object.keys(details).length > 0 ? details : undefined,
    }
  }

  throw new Error(`Unsupported remote tool: ${name}`)
}
