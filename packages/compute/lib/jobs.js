import { randomUUID } from 'node:crypto'
import { agentEnvPrefix, runtimePath } from './setup.js'

const jobIdPattern = /^\d{13}-[0-9a-f-]{36}$/
const root = 'root="${HOME:?}/.dsh-compute/jobs"'

export function quote(value) {
  return "'" + value.replaceAll("'", "'\\''") + "'"
}

export function inDirectory(cwd, command) {
  return cwd ? 'cd ' + quote(cwd) + ' || exit 1\n' + command : command
}

export function agentCommand(prompt) {
  return [
    runtimePath('agent'),
    agentEnvPrefix(),
    'patch_file="${HOME:?}/.dsh-compute/agent-patch.yml"',
    'if [ -r "$patch_file" ]; then',
    "  printf '%s' " + quote(prompt) + ' | dsh --profile headless --patch "$patch_file" --approval-policy never - 2>/dev/null',
    'else',
    "  printf '%s' " + quote(prompt) + ' | dsh --profile headless --approval-policy never - 2>/dev/null',
    'fi',
  ].join('\n')
}

export function validJobId(value) {
  return typeof value === 'string' && jobIdPattern.test(value)
}

function truncateUtf8(text, maxBytes = 16000) {
  const buf = Buffer.from(text, 'utf8')
  if (buf.length <= maxBytes) return text
  let end = maxBytes
  while (end > 0 && (buf[end] & 0xc0) === 0x80) end--
  return buf.subarray(0, end).toString('utf8') + '\n[输出已截断]'
}

function parseMeta(raw) {
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw)
    return {
      ...(typeof parsed.prompt === 'string' && { prompt: parsed.prompt.slice(0, 240) }),
      ...(typeof parsed.cwd === 'string' && { cwd: parsed.cwd }),
      ...(typeof parsed.createdAt === 'string' && { createdAt: parsed.createdAt }),
      ...(typeof parsed.parentJobId === 'string' && { parentJobId: parsed.parentJobId }),
    }
  } catch {
    return {}
  }
}

const runner = `import { spawn } from 'node:child_process'
import { existsSync, writeFileSync } from 'node:fs'
import { createInterface } from 'node:readline'
const [,dir,session] = process.argv
const patchFile = (process.env.HOME || '') + '/.dsh-compute/agent-patch.yml'
const args = ['--profile', 'headless']
if (process.env.HOME && existsSync(patchFile)) args.push('--patch', patchFile)
args.push('--json', '--approval-policy', 'never')
if (session) args.push('--session-id', session)
const child = spawn('dsh', [...args, '-'], { stdio: ['inherit', 'pipe', 'pipe'] })
let errBuf = ''
child.stderr.setEncoding('utf8')
child.stderr.on('data', chunk => { errBuf = (errBuf + chunk).slice(-4096) })
const exit = new Promise(resolve => child.on('close', code => resolve(code ?? 1)))
let result
let lastError = ''
for await (const line of createInterface({ input: child.stdout })) {
  let item
  try { item = JSON.parse(line) } catch { continue }
  if (item.type === 'final') result = item
  if (item.type === 'error' && typeof item.message === 'string') lastError = item.message
}
const code = await exit
if (result && typeof result.text === 'string') process.stdout.write(result.text)
if (code === 0 && result?.sessionId) {
  writeFileSync(dir + '/session', JSON.stringify({ session: result.sessionId, cwd: process.cwd() }))
}
if (code !== 0) {
  const msg = (lastError || errBuf).trim()
  if (msg) writeFileSync(dir + '/error', msg.slice(-4000))
}
process.exitCode = result ? code : 1`

async function previousSession(remote, jobId) {
  const result = await remote.exec(root + '\ncat "$root/' + jobId + '/session"', 15000)
  if (result.exitCode !== 0) return null
  let parsed
  try {
    parsed = JSON.parse(result.stdout)
  } catch {
    return null
  }
  const { session, cwd } = parsed ?? {}
  if (!/^session-[a-f0-9-]{36}$/.test(session) || typeof cwd !== 'string' || !cwd.startsWith('/') || /[\0\r\n]/.test(cwd)) return null
  return { session, cwd }
}

async function start(remote, prompt, cwd, session = '', parentJobId = '') {
  const now = Date.now()
  const jobId = now + '-' + randomUUID()
  const createdAt = new Date(now).toISOString()
  const meta = JSON.stringify({
    prompt: prompt.slice(0, 120),
    cwd: cwd || null,
    createdAt,
    ...(parentJobId && { parentJobId }),
  })
  const location = root + '\ndir="$root/' + jobId + '"'
  const ready = await remote.exec([
    runtimePath('agent'),
    'command -v dsh >/dev/null && command -v node >/dev/null || exit 127',
    location,
    'umask 077',
    'mkdir -p "$root" && mkdir "$dir"',
    "printf '%s' " + quote(meta) + ' > "$dir/meta.json"',
  ].join('\n'), 15000)
  if (ready.exitCode === 127) return { status: 'unavailable', message: '远端未安装 dsh 或不在 PATH 中，任务未启动。' }
  if (ready.exitCode !== 0) throw new Error('Remote job directory unavailable')
  try {
    const handle = await remote.start([
      location,
      'umask 077',
      'mkdir "$dir/started" || exit 1',
      '(',
      runtimePath('agent'),
      agentEnvPrefix(),
      inDirectory(cwd, "printf '%s' " + quote(prompt) + ' | node --input-type=module -e ' + quote(runner) + ' "$dir" ' + quote(session)),
      ') > "$dir/answer"',
      'rc=$?',
      'printf "%s" "$rc" > "$dir/exit.tmp" && mv "$dir/exit.tmp" "$dir/exit"',
      'exit "$rc"',
    ].join('\n'))
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(handle)) throw new Error('Invalid handle')
    const ack = await remote.exec(location + '\nprintf "%s" ' + quote(handle) + ' > "$dir/process"', 15000)
    if (ack.exitCode !== 0) throw new Error('Job registration failed')
    return { jobId, status: 'submitted', prompt: prompt.slice(0, 120), cwd: cwd || null, createdAt }
  } catch {
    return { jobId, status: 'unknown', prompt: prompt.slice(0, 120), createdAt, message: '未收到启动确认，任务可能已运行。请用 /compute job 查询，不要重复派发。' }
  }
}

export async function operateJob(remote, args, cwd) {
  if (args.action === 'start') return start(remote, args.prompt, cwd)
  if (args.action === 'jobs') {
    const result = await remote.exec([
      root,
      '[ -d "$root" ] || exit 0',
      'for d in "$root"/*; do',
      '  [ -d "$d" ] || continue',
      '  id="${d##*/}"',
      '  if [ -f "$d/exit" ]; then',
      '    st="exited"; code="$(cat "$d/exit")"',
      '    if [ -s "$d/session" ]; then res=1; else res=0; fi',
      '  elif [ -s "$d/process" ]; then',
      '    st="running"; code=""; res=0',
      '  else',
      '    st="unknown"; code=""; res=0',
      '  fi',
      '  meta=""',
      '  if [ -f "$d/meta.json" ]; then meta=$(tr "\\n\\r\\t" "   " < "$d/meta.json" | head -c 1024); fi',
      '  printf "%s\\t%s\\t%s\\t%s\\t%s\\n" "$id" "$st" "$code" "$res" "$meta"',
      'done | sort -r | head -n 50',
    ].join('\n'), 15000)
    if (result.exitCode !== 0) throw new Error('Job listing failed')
    const jobs = result.stdout.split('\n').map(line => {
      const [jobId, status, codeStr, resStr, ...rest] = line.split('\t')
      if (!validJobId(jobId)) return null
      const meta = parseMeta(rest.join('\t'))
      const exitCode = codeStr && /^\d{1,3}$/.test(codeStr) ? Number(codeStr) : undefined
      return {
        jobId,
        status: ['running', 'exited', 'unknown'].includes(status) ? status : 'unknown',
        ...(exitCode !== undefined && { exitCode }),
        resumable: resStr === '1',
        ...meta,
      }
    }).filter(Boolean)
    return { jobs }
  }
  const { jobId } = args
  if (!validJobId(jobId)) throw new Error('Invalid job id')
  if (args.action === 'resume') {
    const previous = await previousSession(remote, jobId)
    if (!previous) return { jobId, status: 'unavailable', message: '只有已完成并保留了 DSH 会话的任务可以续聊。' }
    return start(remote, args.prompt, previous.cwd, previous.session, jobId)
  }
  const record = await remote.exec([
    root,
    'dir="$root/' + jobId + '"',
    '[ -d "$dir" ] || exit 2',
    'meta=""',
    'if [ -f "$dir/meta.json" ]; then meta=$(tr "\\n\\r" "  " < "$dir/meta.json" | head -c 1024); fi',
    'printf "META:%s\\n" "$meta"',
    'if [ -f "$dir/exit" ]; then',
    '  if [ -s "$dir/session" ]; then resume=yes; else resume=no; fi',
    '  printf "EXIT:%s:%s\\n" "$(cat "$dir/exit")" "$resume"',
    '  if [ -s "$dir/error" ]; then printf "ERR_BEGIN\\n"; head -c 4000 "$dir/error"; printf "\\nERR_END\\n"; fi',
    '  printf "ANS_BEGIN\\n"',
    '  head -c 16004 "$dir/answer"',
    'elif [ -s "$dir/process" ]; then',
    '  printf "PROC:%s\\n" "$(cat "$dir/process")"',
    'fi',
  ].join('\n'), 15000)
  if (record.exitCode === 2) return { jobId, status: 'missing', message: '此实例上找不到任务。' }
  if (record.exitCode !== 0) throw new Error('Job lookup failed')

  const metaMatch = /^META:(.*)\n/.exec(record.stdout)
  const meta = parseMeta(metaMatch?.[1] || '')
  const body = metaMatch ? record.stdout.slice(metaMatch[0].length) : record.stdout

  const completed = /^EXIT:(\d{1,3}):(yes|no)\n/.exec(body)
  if (completed) {
    const afterExit = body.slice(completed[0].length)
    let errorText = ''
    let answerPart = afterExit
    const errMatch = /^ERR_BEGIN\n([\s\S]*?)\nERR_END\n/.exec(afterExit)
    if (errMatch) {
      errorText = errMatch[1].trim()
      answerPart = afterExit.slice(errMatch[0].length)
    }
    const answerRaw = answerPart.startsWith('ANS_BEGIN\n') ? answerPart.slice('ANS_BEGIN\n'.length) : answerPart
    return {
      jobId,
      status: 'exited',
      exitCode: Number(completed[1]),
      resumable: completed[2] === 'yes',
      answer: truncateUtf8(answerRaw, 16000),
      ...(errorText && { error: errorText }),
      ...meta,
    }
  }
  const procMatch = /^PROC:([A-Za-z0-9_-]{1,64})\n?/.exec(body)
  const unknown = { jobId, status: 'unknown', ...meta, message: '任务状态无法确认。进程记录可能已过期，未重新启动。' }
  if (!procMatch) return unknown
  try {
    const state = await remote.process(procMatch[1], args.action === 'stop')
    return { jobId, ...meta, ...state, ...(state.stopRequested ? { message: '已请求终止，请再查询任务状态。' } : {}) }
  } catch {
    return unknown
  }
}
