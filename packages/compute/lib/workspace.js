import { posix } from 'node:path'
import { runtimePath } from './setup.js'
import { agentCommand, inDirectory, operateJob, validJobId } from './jobs.js'

const ACCESS = {
  files: ['ls', 'read', 'write', 'mkdir'],
  shell: ['cd', 'ls', 'read', 'write', 'mkdir', 'exec'],
  agent: ['cd', 'ls', 'read', 'agent', 'start', 'resume', 'jobs', 'job', 'stop'],
}

export const modes = Object.keys(ACCESS)
export const operations = new Set(Object.values(ACCESS).flat())

export class InputError extends Error {}

export function requireInput(ok, reason) {
  if (!ok) throw new InputError(reason)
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
  const bytes = Buffer.byteLength(raw, 'utf8')
  if (raw.includes('\0')) return { text: '', bytes, truncated: false, binary: true }
  if (bytes <= 65536) return { text: raw, bytes, truncated: false, binary: false }
  const buf = Buffer.from(raw, 'utf8')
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
    if (action === 'write') requireInput(typeof content === 'string' && Buffer.byteLength(content) <= 65536, '写入内容须为不超过 64 KiB 的文本。')
    return { action, path, content, reason: label + ' ' + path + (action === 'write' ? ' (' + Buffer.byteLength(content) + ' bytes)' : '') }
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

export async function operate(instance, args) {
  const { remote } = instance
  const { action, path } = args
  if (action === 'cd') {
    const result = await remote.exec(inDirectory(path, 'pwd -P'), 15000)
    requireInput(result.exitCode === 0, '远端工作目录不存在或无法访问。')
    instance.cwd = resolvePath(result.stdout.replace(/\r?\n$/, ''), null)
    return { cwd: instance.cwd }
  }
  if (action === 'ls') return { path, ...await remote.ls(path) }
  if (action === 'read') return { path, ...readBounded(await remote.read(path)) }
  if (action === 'write') {
    await remote.write(path, args.content)
    return { path, bytes: Buffer.byteLength(args.content) }
  }
  if (action === 'mkdir') {
    await remote.mkdir(path)
    return { path }
  }
  if (action === 'agent') {
    const { stdout, stderr, exitCode } = await remote.exec(inDirectory(instance.cwd, agentCommand(args.prompt)), 90000)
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
    const { stdout, stderr, exitCode } = await remote.exec(inDirectory(instance.cwd, runtimePath('shell') + '\n' + args.command), 60000)
    return { exitCode, stdout: bounded(stdout), stderr: bounded(stderr) }
  }
  return operateJob(remote, args, instance.cwd)
}
