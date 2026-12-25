import { constants } from 'node:os'
import { basename } from 'node:path'
import { detectImageMimeType, getShellConfig, resolveToCwd } from './pi.js'
import { findPaths, runLines } from './search.js'

const MAX_TIMEOUT_MS = 2_147_483_647

export function createOperations(ctx, exec, cwd, config = {}) {
  const signal = exec.signal
  const sessionId = exec.agent?.session?.header?.id || exec.agent?.session?.id || ''
  const policy = ctx.sandboxPolicy.resolve({ session: exec.agent?.session })
  const resolve = path => ctx.fs.resolve(path, { cwd, signal })

  async function file(path) {
    const target = await resolve(path)
    const info = await ctx.fs.stat(target, signal)
    if (!info) throw Object.assign(new Error(`ENOENT: no such file, open '${path}'`), { code: 'ENOENT' })
    if (info.type !== 'file') throw Object.assign(new Error(`Not a regular file: ${path}`), { code: 'EISDIR' })
    return { target, info }
  }

  async function readFile(path) {
    const { target, info } = await file(path)
    if (!Number.isSafeInteger(info.size) || info.size < 0) {
      throw new Error('Pi tools require a filesystem provider that reports regular-file sizes')
    }
    return Buffer.from(await ctx.fs.readBytes(target, signal, info.size))
  }

  async function readTextBounded(path, maxBytes) {
    const { target, info } = await file(path)
    if (!Number.isSafeInteger(info.size) || info.size < 0 || info.size > maxBytes) return null
    const buf = Buffer.from(await ctx.fs.readBytes(target, signal, info.size))
    if (buf.includes(0)) return null
    return buf.toString('utf8')
  }

  async function readTextForDiff(path, maxBytes) {
    let target
    let info
    try {
      ({ target, info } = await file(path))
    } catch (error) {
      if (error?.code === 'ENOENT') return { status: 'missing', text: null }
      return { status: 'unreadable', text: null }
    }
    if (!Number.isSafeInteger(info.size) || info.size < 0 || info.size > maxBytes) {
      return { status: 'too-large', text: null, size: info.size }
    }
    const buf = Buffer.from(await ctx.fs.readBytes(target, signal, info.size))
    if (buf.includes(0)) return { status: 'binary', text: null, size: info.size }
    return { status: 'ok', text: buf.toString('utf8'), size: info.size }
  }

  async function writeFile(path, content) {
    await ctx.fs.writeText(await resolve(path), content, undefined, signal, policy)
  }

  const exists = async path => (await ctx.fs.stat(await resolve(path), signal)) !== undefined
  const processPath = async input => ctx.fs.processPath(await resolve(input))
  const stat = async input => {
    const value = await ctx.fs.stat(await resolve(input), signal)
    if (!value) throw Object.assign(new Error(`Path not found: ${input}`), { code: 'ENOENT' })
    return value
  }
  const pending = new Set()
  const lines = (kind, args, onLine, workdir = cwd) => {
    const command = kind === 'fd' ? config.fdCommand ?? 'fd' : config.rgCommand ?? 'rg'
    const task = runLines(ctx, command, args, workdir, signal, policy, onLine)
    pending.add(task)
    void task.then(() => pending.delete(task), () => pending.delete(task))
    return task
  }
  let listing
  let exitCode
  const listedPaths = []
  return {
    drain: () => Promise.allSettled(pending),
    listedPaths,
    get listedTotal() { return listing?.size },
    ls: {
      exists,
      stat: async input => {
        const name = basename(input)
        const known = listing?.get(name)
        const type = known && known !== 'other' ? known : (await stat(input)).type
        if (listing) listedPaths.push(type === 'directory' ? name + '/' : name)
        return { isDirectory: () => type === 'directory' }
      },
      readdir: async input => {
        const entries = await ctx.fs.listDir(await resolve(input), signal)
        listing = new Map()
        for (const { name, type } of entries) listing.set(name, type)
        return [...listing.keys()]
      },
    },
    find: {
      exists,
      glob: async (pattern, root, options) => findPaths({ exists, lines }, pattern, await processPath(root), options.limit),
    },
    grep: {
      path: input => processPath(resolveToCwd(input, cwd)), lines,
      isDirectory: async input => (await stat(input)).type === 'directory',
    },
    read: {
      readFile,
      readTextBounded,
      readTextForDiff,
      stat: async path => ctx.fs.stat(await resolve(path), signal),
      listDir: async path => ctx.fs.listDir(await resolve(path), signal),
      access: async path => { await file(path) },
      detectImageMimeType: async path => detectImageMimeType(await ctx.fs.readByteRange(
        await resolve(path), { offset: 0, length: 4100 }, signal,
      )),
    },
    edit: { readFile, writeFile, access: async path => { await file(path) } },
    write: {
      writeFile,
      // external: DSH fs.writeText creates parent directories inside its sandbox fence; no-op mkdir avoids bypassing it
      mkdir: async () => {},
    },
    get exitCode() { return exitCode },
    bash: {
      async exec(command, workdir, options) {
        const result = await runShell(ctx, command, workdir, options, policy, sessionId)
        exitCode = result.exitCode
        return result
      },
    },
  }
}

async function runShell(ctx, command, cwd, { signal, timeout, onData }, policy, sessionId = '') {
  if (timeout !== undefined && (!Number.isFinite(timeout) || timeout <= 0)) {
    throw new Error('Invalid timeout: must be a finite number of seconds')
  }
  if (timeout !== undefined && timeout * 1000 > MAX_TIMEOUT_MS) {
    throw new Error(`Invalid timeout: maximum is ${MAX_TIMEOUT_MS / 1000} seconds`)
  }
  signal?.throwIfAborted()
  const shell = getShellConfig()
  const stdin = shell.commandTransport === 'stdin'
  let argv = [shell.shell, ...shell.args, ...(stdin ? [] : [command])]
  if (policy.mode !== 'danger-full-access') {
    argv = (await ctx.sandbox.confine(argv, policy, signal)).argv
  }
  signal?.throwIfAborted()
  const process = ctx.subprocess.spawn({
    argv,
    cwd,
    ...(sessionId ? {
      env: {
        GH_CALLER_SESSION: sessionId,
        ...(timeout === undefined ? {} : { DSH_BASH_DEADLINE_MS: String(Date.now() + Math.ceil(timeout * 1000)) }),
      },
    } : {}),
    stdio: { stdin: stdin ? { data: command } : 'ignore', stdout: 'pipe', stderr: 'pipe' },
    graceMs: 100,
    signal,
  })
  let timedOut = false
  const timer = timeout === undefined ? undefined : setTimeout(() => {
    timedOut = true
    process.terminate()
  }, timeout * 1000)
  process.stdout.on('data', onData)
  process.stderr.on('data', onData)
  try {
    const result = await process.done
    if (timedOut || signal?.aborted) await process.waitForExit()
    if (signal?.aborted) throw new Error('aborted')
    if (timedOut) throw new Error(`timeout:${timeout}`)
    return { exitCode: result.exitCode ?? (result.signal ? 128 + (constants.signals[result.signal] ?? 0) : null) }
  } finally {
    clearTimeout(timer)
    process.stdout.off('data', onData)
    process.stderr.off('data', onData)
  }
}
