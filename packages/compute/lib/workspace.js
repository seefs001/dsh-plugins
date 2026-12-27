import { createRequire } from 'node:module'
import { join, posix } from 'node:path'
import { pathToFileURL } from 'node:url'
import { REDACTION_MARKER } from './backend.js'
import { runtimePath } from './setup.js'
import { agentCommand, inDirectory, operateJob, validJobId } from './jobs.js'

const loadHostTextDetection = async () => {
  try { return await import('@deepseek-ai/dsh-util-text-detection') } catch {}
  const anchor = process.env.DSH_INSTALL_DIR ? join(process.env.DSH_INSTALL_DIR, 'package.json') : process.argv[1]
  if (!anchor) return null
  try {
    const req = createRequire(anchor)
    try { return await import(pathToFileURL(req.resolve('@deepseek-ai/dsh-util-text-detection')).href) } catch {}
    const hostReq = createRequire(req.resolve('@deepseek-ai/dsh-workspace-changes/package.json'))
    return await import(pathToFileURL(hostReq.resolve('@deepseek-ai/dsh-util-text-detection')).href)
  } catch { return null }
}
const hostTextDetection = await loadHostTextDetection()
const isBinaryBytes = bytes => (
  typeof hostTextDetection?.isBinary === 'function'
    ? hostTextDetection.isBinary(bytes)
    : bytes.subarray(0, 8000).includes(0)
)

const ACCESS = {
  files: ['ls', 'read', 'write', 'mkdir'],
  shell: ['cd', 'ls', 'read', 'write', 'mkdir', 'exec'],
  agent: ['cd', 'ls', 'read', 'agent', 'start', 'resume', 'jobs', 'job', 'stop'],
}

export const modes = Object.keys(ACCESS)
export const operations = new Set(Object.values(ACCESS).flat())

export class InputError extends Error {
  constructor(message, options = {}) {
    super(message)
    if (typeof options.code === 'string' && options.code) this.code = options.code
    if (Number.isInteger(options.status)) this.status = options.status
  }
}

export function requireInput(ok, reason, options) {
  if (!ok) throw new InputError(reason, options)
}

const READ_MAX_BYTES = 65536

function normalizeRead(raw) {
  if (typeof raw === 'string') return { text: raw, redacted: false, redactionCount: 0 }
  const count = Number.isInteger(raw?.redactionCount) && raw.redactionCount > 0 ? raw.redactionCount : 0
  return {
    text: typeof raw?.text === 'string' ? raw.text : '',
    redacted: Boolean(raw?.redacted),
    redactionCount: raw?.redacted ? Math.max(count, 1) : 0,
    ...(Number.isInteger(raw?.bytes) && { bytes: raw.bytes }),
    ...(typeof raw?.truncated === 'boolean' && { truncated: raw.truncated }),
    ...(typeof raw?.binary === 'boolean' && { binary: raw.binary }),
  }
}

function isNotFoundError(err) {
  if (!err) return false
  if (err.code === 'ENOENT' || err.status === 404) return true
  const msg = typeof err.message === 'string' ? err.message : String(err)
  return /\bENOENT\b|no such file|not found|does not exist|\(404\)/i.test(msg)
}

function redactedWriteError() {
  return new InputError(
    '目标文件包含已脱敏的密钥，禁止写入含 [redacted] 占位符的整文件覆盖以免破坏原密钥。请在终端或远程工作区中直接修改。',
    { code: 'redacted_file_write_blocked', status: 409 },
  )
}

export function resolvePath(input, cwd) {
  requireInput(typeof input === 'string' && input.trim() && !/[\0\r\n]/.test(input)
    && !input.split('/').includes('..'), '请指定远端路径，不允许 ..。')
  requireInput(input.startsWith('/') || cwd, '请使用远端绝对路径，或先设置远端工作目录。')
  const path = input.startsWith('/') ? posix.normalize(input) : posix.join(cwd, input)
  requireInput(Buffer.byteLength(path) <= 1024, '远端路径过长。')
  return path
}

function bounded(text) {
  return text.length > 16000 ? text.slice(0, 16000) + '\n[输出已截断]' : text
}

function readBounded(raw) {
  const buf = Buffer.from(raw, 'utf8')
  const bytes = buf.length
  if (isBinaryBytes(buf)) return { text: '', bytes, truncated: false, binary: true }
  if (bytes <= 65536) return { text: raw, bytes, truncated: false, binary: false }
  let end = 65536
  while (end > 0 && (buf[end] & 0xc0) === 0x80) end--
  return { text: buf.subarray(0, end).toString('utf8'), bytes, truncated: true, binary: false }
}

export function prepare(binding, args, enforceMode = true) {
  const { action, content, command, prompt, jobId } = args
  const { mode, cwd } = binding
  if (enforceMode) requireInput(ACCESS[mode]?.includes(action), '当前权限模式未授权此操作。请在概览中切换访问范围或使用 /compute mode。')
  if (['ls', 'read', 'write', 'mkdir', 'cd'].includes(action)) {
    const path = resolvePath(args.path || (action === 'ls' ? cwd || '/' : ''), action === 'cd' ? null : cwd)
    const label = { ls: '列出目录', read: '读取', write: '写入', mkdir: '创建目录', cd: '设置工作目录' }[action]
    if (action === 'write') {
      requireInput(typeof content === 'string' && Buffer.byteLength(content) <= 65536, '写入内容须为不超过 64 KiB 的文本。')
      if (args.redacted === true) throw redactedWriteError()
    }
    return {
      action,
      path,
      content,
      ...(args.redacted !== undefined && { redacted: Boolean(args.redacted) }),
      reason: label + ' ' + path + (action === 'write' ? ' (' + Buffer.byteLength(content) + ' bytes)' : ''),
    }
  }
  if (action === 'jobs') return { action, reason: '查询远端后台任务列表' }
  if (action === 'job' || action === 'stop') {
    requireInput(validJobId(jobId), '请先查询任务列表以获取有效的任务 ID。')
    return { action, jobId, reason: (action === 'stop' ? '请求终止任务 ' : '查询任务结果 ') + jobId }
  }
  if (action === 'resume') requireInput(validJobId(jobId), '续聊需要有效的任务 ID。')
  const input = action === 'exec' ? command : prompt
  requireInput(typeof input === 'string' && input.trim() && !input.includes('\0') && Buffer.byteLength(input) <= 8192, '命令或任务须为非空文本，最多 8 KiB。')
  const operation = { exec: '执行命令', agent: '调用远端 DSH，可能产生模型费用', start: '启动远端后台 DSH，断线后仍可能产生模型费用' }[action]
  if (action === 'resume') return { action, jobId, prompt, reason: '继续远端任务 ' + jobId + '，可能产生模型费用\n' + prompt }
  return { action, command, prompt, reason: operation + (cwd ? ' @ ' + cwd : '') + '\n' + input }
}

export async function operate(instance, args, sessionCwd = instance.cwd) {
  const { remote } = instance
  const { action, path } = args
  const effectiveCwd = sessionCwd ?? instance.cwd ?? null
  if (action === 'cd') {
    const result = await remote.exec(inDirectory(path, 'pwd -P'), 15000)
    requireInput(result.exitCode === 0, '远端工作目录不存在或无法访问。')
    const nextCwd = resolvePath(result.stdout.replace(/\r?\n$/, ''), null)
    return { cwd: nextCwd }
  }
  if (action === 'ls') return { path, ...await remote.ls(path) }
  if (action === 'read') {
    const file = normalizeRead(await remote.read(path, { maxBytes: READ_MAX_BYTES }))
    instance.redactedPaths ??= new Set()
    if (file.redacted) instance.redactedPaths.add(path)
    else instance.redactedPaths.delete(path)
    const boundedResult = file.bytes !== undefined && typeof file.truncated === 'boolean' && typeof file.binary === 'boolean'
      ? { text: file.text, bytes: file.bytes, truncated: file.truncated, binary: file.binary }
      : readBounded(file.text)
    return {
      path,
      ...boundedResult,
      redacted: file.redacted,
      redactionCount: file.redactionCount,
    }
  }
  if (action === 'write') {
    if (args.redacted) throw redactedWriteError()
    if (args.content.includes(REDACTION_MARKER)) {
      let targetRedacted = false
      let readFailed = false
      try {
        const existing = normalizeRead(await remote.read(path, { maxBytes: READ_MAX_BYTES }))
        targetRedacted = existing.redacted
      } catch (err) {
        if (!isNotFoundError(err)) readFailed = true
      }
      if (targetRedacted || (readFailed && instance.redactedPaths?.has(path))) {
        throw redactedWriteError()
      }
    }
    await remote.write(path, args.content)
    if (instance.redactedPaths && !args.content.includes(REDACTION_MARKER)) {
      instance.redactedPaths.delete(path)
    }
    return { path, bytes: Buffer.byteLength(args.content) }
  }
  if (action === 'mkdir') {
    await remote.mkdir(path)
    return { path }
  }
  if (action === 'agent') {
    const { stdout, stderr, exitCode } = await remote.exec(inDirectory(effectiveCwd, agentCommand(args.prompt)), 90000)
    return {
      exitCode,
      answer: bounded(stdout),
      ...(exitCode === 0 ? {} : {
        ...(stderr.trim() && { error: bounded(stderr.trim()) }),
        message: '远端 DSH 执行失败，请检查远端环境、模型配置和任务状态。',
      }),
    }
  }
  if (action === 'exec') {
    const { stdout, stderr, exitCode } = await remote.exec(inDirectory(effectiveCwd, runtimePath('shell') + '\n' + args.command), 60000)
    return { exitCode, stdout: bounded(stdout), stderr: bounded(stderr) }
  }
  return operateJob(remote, args, effectiveCwd)
}
