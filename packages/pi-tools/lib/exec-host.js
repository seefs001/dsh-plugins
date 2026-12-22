import { posix, win32 } from 'node:path'
import { detectImageMimeType } from './pi.js'
import { findPaths } from './search.js'

const MAX_TIMEOUT_MS = 2_147_483_647

const PASSTHROUGH_RESULT = {
  safeParse: value => ({ success: true, data: value }),
}

function remoteResolvePath(rawPath, cwd, platform) {
  const pathApi = platform === 'win32' ? win32 : posix
  if (typeof rawPath !== 'string' || !rawPath) return cwd
  return pathApi.isAbsolute(rawPath) ? pathApi.normalize(rawPath) : pathApi.resolve(cwd, rawPath)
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
    return pathApi.isAbsolute(raw) ? pathApi.normalize(raw) : pathApi.resolve(baseCwd, raw)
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
  const result = await env.exec(['/usr/bin/env', 'bash', '-c', request.command], { cwd })
  return {
    kind: 'exited',
    cwd,
    exitCode: result.exitCode,
    signal: result.signal,
    stdout: result.stdout,
    stderr: result.stderr,
    stdoutTruncated: result.stdoutTruncated,
    stderrTruncated: result.stderrTruncated,
  }
}

async function remoteSearchAction(request, env) {
  const workdir = request.cwd ?? env.cwd
  let executable
  if (request.kind === 'rg') {
    if (env.ripgrep) {
      executable = env.ripgrep
    } else {
      const probe = await env.exec(['/usr/bin/env', 'sh', '-c', 'command -v rg || true'], { cwd: workdir })
      executable = probe.stdout.trim().split('\n')[0] || ''
    }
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
      stdoutTruncated: result.stdoutTruncated,
    }
  }
  const probe = await env.exec(['/usr/bin/env', 'sh', '-c', 'command -v fd || command -v fdfind || true'], { cwd: workdir })
  const fdBin = probe.stdout.trim().split('\n')[0] || ''
  if (fdBin) {
    const result = await env.exec([fdBin, ...request.args], { cwd: workdir })
    return {
      kind: 'exited',
      exitCode: result.exitCode,
      signal: result.signal,
      stdout: result.stdout,
      stderr: result.stderr,
      stdoutTruncated: result.stdoutTruncated,
    }
  }
  const rgBin = env.ripgrep || (await env.exec(['/usr/bin/env', 'sh', '-c', 'command -v rg || true'], { cwd: workdir })).stdout.trim().split('\n')[0] || ''
  if (rgBin) {
    const rgArgs = ['--files', '--hidden', '--color=never', '--no-config']
    if (request.glob) {
      const normalized = String(request.glob).replace(/^(?:\.\/)+/, '')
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
      stdoutTruncated: result.stdoutTruncated,
      fallback: 'rg',
    }
  }
  const root = request.root || workdir
  const limit = Number.isInteger(request.limit) && request.limit > 0 ? request.limit : 1000
  const globToRegex = raw => {
    const cleaned = String(raw || '*').replace(/^(?:\.\/)+/, '')
    const caseInsensitive = cleaned === cleaned.toLowerCase()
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
    return { re, hasSlash: cleaned.includes('/') }
  }
  const { re, hasSlash } = globToRegex(request.glob)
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
      if (re.test(candidate)) found.push(isDir ? `${rel}/` : rel)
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
  return {
    cwd: target.cwd ?? caps.cwd,
    platform: caps.platform ?? 'linux',
    home: caps.home,
  }
}

export function resolveRemoteInputPath(rawPath, cwd, platform = 'linux', home) {
  if (typeof rawPath !== 'string' || !rawPath) return cwd
  const pathApi = platform === 'win32' ? win32 : posix
  let value = rawPath
  if (home) {
    if (value === '~') value = home
    else if (value.startsWith('~/') || (platform === 'win32' && value.startsWith('~\\'))) {
      value = pathApi.join(home, value.slice(2))
    }
  }
  return remoteResolvePath(value, cwd, platform)
}

export function createRemoteOperations(ctx, exec, remoteInfo, config = {}) {
  const target = exec.host
  const { execHosts, handle, runners } = requireExecHosts(ctx, target)
  const signal = exec.signal
  const cwd = remoteInfo.cwd
  const platform = remoteInfo.platform || 'linux'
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
      let limited = false
      if (res.stdout) {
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
      }
    })()
    pending.add(task)
    void task.then(() => pending.delete(task), () => pending.delete(task))
    return task
  }

  let listing
  let exitCode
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
        const runSignal = timeoutController
          ? AbortSignal.any([effectiveSignal, timeoutController.signal])
          : effectiveSignal
        const sandbox = await resolveSandbox()
        try {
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
