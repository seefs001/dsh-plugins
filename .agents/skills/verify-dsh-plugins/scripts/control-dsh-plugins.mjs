#!/usr/bin/env node
import { spawn, spawnSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { collectChecks } from './collect-checks.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(__dirname, '../../../..')
const DEFAULT_PLUGINS = ['task-board', 'roles', 'artifacts', 'prompt-shortcut', 'acp-workbench']

const STATE_ROUTE_BY_PLUGIN = {
  'task-board': '/task-board/state',
  roles: '/roles/state',
  'prompt-shortcut': '/prompt-shortcut/state',
  'acp-workbench': '/acp-workbench/state',
}

const FS_AREA_BY_PLUGIN = {
  'task-board': 'fs/board/_SCHEMA.md',
  roles: 'fs/roles/_SCHEMA.md',
  'prompt-shortcut': 'fs/snippets/_SCHEMA.md',
  'acp-workbench': 'ro/acp/templates.json',
}

function parseFlags(argv) {
  const flags = {}
  const positionals = []
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg.startsWith('--') && arg.length > 2 && arg !== '---' && !arg.startsWith('---')) {
      const eq = arg.indexOf('=')
      if (eq > 0) {
        flags[arg.slice(2, eq)] = arg.slice(eq + 1)
      } else {
        const next = argv[i + 1]
        if (next === undefined) {
          flags[arg.slice(2)] = true
        } else {
          flags[arg.slice(2)] = next
          i += 1
        }
      }
    } else {
      positionals.push(arg)
    }
  }
  return { flags, positionals }
}

function die(message, code = 1) {
  process.stderr.write(`${message}\n`)
  process.exit(code)
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms))
}

function isPidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

function loadInstance(runDir) {
  if (!runDir) die('Missing --run <dir>')
  const file = join(resolve(runDir), 'instance.json')
  if (!existsSync(file)) die(`No instance.json found at ${file}`)
  return JSON.parse(readFileSync(file, 'utf8'))
}

function resolveDshPath(instance, relPath) {
  const full = resolve(instance.dshHome, relPath)
  const rel = relative(instance.dshHome, full)
  if (!rel || rel.startsWith('..')) {
    die(`Refusing path outside disposable DSH_HOME: ${relPath}`)
  }
  return full
}

function isolatedDshEnv(dshHome) {
  return {
    ...process.env,
    DSH_HOME: dshHome,
    DSH_AUTH_DIR: join(dshHome, 'auth'),
  }
}

function execDshSync(args, dshHome, options = {}) {
  const res = spawnSync('dsh', args, {
    cwd: REPO_ROOT,
    env: isolatedDshEnv(dshHome),
    encoding: 'utf8',
    ...options,
  })
  if (res.error) throw new Error(`Failed to execute dsh: ${res.error.message}`)
  if (res.status !== 0) {
    throw new Error(`dsh ${args.join(' ')} exited ${res.status}:\n${res.stderr || res.stdout}`)
  }
  return res.stdout
}

function runDshSync(args, dshHome, options = {}) {
  try {
    return execDshSync(args, dshHome, options)
  } catch (error) {
    die(error instanceof Error ? error.message : String(error))
  }
}

function killProcessGroup(pid, signal = 'SIGTERM') {
  try {
    process.kill(-pid, signal)
  } catch {
    try {
      process.kill(pid, signal)
    } catch {}
  }
}

const ANSI_ESCAPE_RE = new RegExp(`${String.fromCharCode(0x1b)}\\[[0-9;]*m`, 'g')

function findReadyUrl(logText) {
  const clean = logText.replace(ANSI_ESCAPE_RE, '')
  const entryMatch = clean.match(/(?:^|\r?\n)dsh web:\s+(https?:\/\/127\.0\.0\.1:\d+(?:\/[^\s]*)?)\s*\r?\n/)
  if (entryMatch) return entryMatch[1]
  const legacyMatch = clean.match(/(?:^|\s)(https?:\/\/127\.0\.0\.1:\d+\/\?token=\S+)\s*\r?\n/)
  return legacyMatch ? legacyMatch[1] : ''
}

async function httpRequest(instance, method, reqPath, body = null) {
  const url = `${instance.baseUrl}${reqPath.startsWith('/') ? reqPath : `/${reqPath}`}`
  const headers = {
    cookie: instance.cookieHeader,
  }
  if (method !== 'GET' && method !== 'HEAD') {
    headers.origin = instance.baseUrl
    headers['content-type'] = 'application/json'
  }
  const resp = await fetch(url, {
    method,
    headers,
    body: body === null ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
    redirect: 'manual',
  })
  const text = await resp.text()
  let json = null
  try {
    json = JSON.parse(text)
  } catch {}
  return { status: resp.status, headers: Object.fromEntries(resp.headers.entries()), text, json }
}

function extractCookieHeader(resp, contextLabel) {
  const rawSetCookie = typeof resp.headers.getSetCookie === 'function'
    ? resp.headers.getSetCookie()
    : [resp.headers.get('set-cookie')].filter(Boolean)
  const cookies = rawSetCookie
    .filter(line => !/;\s*max-age\s*=\s*0\b/i.test(line))
    .map(line => line.split(';')[0].trim())
    .filter(pair => {
      const eq = pair.indexOf('=')
      return eq > 0 && pair.slice(eq + 1).length > 0
    })
  if (!cookies.length) {
    throw new Error(`Expected non-empty Set-Cookie from ${contextLabel}, got HTTP ${resp.status}`)
  }
  return cookies.join('; ')
}

async function exchangeTokenAuthCookie(fullUrl) {
  const resp = await fetch(fullUrl, { redirect: 'manual' })
  return extractCookieHeader(resp, fullUrl)
}

async function loginSessionAuthCookie(baseUrl, username, password) {
  const loginUrl = `${baseUrl}/auth/login`
  const resp = await fetch(loginUrl, {
    method: 'POST',
    headers: {
      origin: baseUrl,
      'content-type': 'application/json',
    },
    body: JSON.stringify({ username, password }),
    redirect: 'manual',
  })
  const text = await resp.text()
  let json = null
  try {
    json = JSON.parse(text)
  } catch {}
  if (resp.status !== 200 || json?.status !== 'authenticated') {
    throw new Error(
      `Session login to ${loginUrl} failed (HTTP ${resp.status}): ${text.slice(0, 500)}`,
    )
  }
  return extractCookieHeader(resp, loginUrl)
}

function listTree(rootDir, baseDir = rootDir, depth = 4, out = []) {
  if (!existsSync(rootDir) || depth < 0) return out
  for (const name of readdirSync(rootDir).sort()) {
    const full = join(rootDir, name)
    const st = statSync(full)
    const rel = relative(baseDir, full)
    if (st.isDirectory()) {
      listTree(full, baseDir, depth - 1, out)
    } else {
      out.push({ path: rel, bytes: st.size })
    }
  }
  return out
}

async function cmdStart(flags) {
  const runId = typeof flags['run-id'] === 'string' && flags['run-id'].trim()
    ? flags['run-id'].trim()
    : `${Date.now()}-${randomBytes(3).toString('hex')}`
  const runDir = resolve(typeof flags.run === 'string' ? flags.run : `/tmp/dsh-plugins-verify-${runId}`)
  const proofDir = resolve(typeof flags.proof === 'string' ? flags.proof : `/tmp/dsh-plugins-proof-${runId}`)
  const dshHome = join(runDir, 'dsh-home')
  const profile = 'verify'
  const plugins = typeof flags.plugins === 'string' && flags.plugins.trim()
    ? flags.plugins.split(',').map(s => s.trim()).filter(Boolean)
    : DEFAULT_PLUGINS

  for (const pkg of plugins) {
    const pkgDir = join(REPO_ROOT, 'packages', pkg)
    if (!existsSync(join(pkgDir, 'package.json'))) {
      die(`Unknown plugin package "${pkg}" (expected ${pkgDir}/package.json)`)
    }
  }

  mkdirSync(dshHome, { recursive: true })
  mkdirSync(proofDir, { recursive: true })

  const gitHead = spawnSync('git', ['rev-parse', '--short', 'HEAD'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
  }).stdout.trim()

  const dumpedConfig = runDshSync(
    ['--profile', profile, '--from-default-profile', 'web', '--dump-config'],
    dshHome,
  )

  const authDir = join(dshHome, 'auth')
  const authUsername = 'verify'
  let authPassword = null

  function ensureSessionUser() {
    if (authPassword !== null) return
    authPassword = `DshVerify!${randomBytes(12).toString('base64url')}`
    execDshSync(
      ['auth', 'set-user', authUsername, '--password-stdin', '--data-dir', authDir],
      dshHome,
      { input: `${authPassword}\n` },
    )
  }

  if (/authentication-session/.test(dumpedConfig)) {
    try {
      ensureSessionUser()
    } catch (error) {
      die(error instanceof Error ? error.message : String(error))
    }
  }

  const linkArgs = plugins.map(pkg => `link:${join(REPO_ROOT, 'packages', pkg)}`)
  runDshSync(['plugin', '--profile', profile, 'add', ...linkArgs], dshHome)

  const logFile = join(runDir, 'server.log')
  const logFd = spawnSync('sh', ['-c', `: > "${logFile}"`])
  if (logFd.status !== 0) die(`Failed to create log file ${logFile}`)

  const child = spawn(
    'dsh',
    ['--profile', profile, '--host', '127.0.0.1', '--port', '0', '--no-open'],
    {
      cwd: REPO_ROOT,
      env: isolatedDshEnv(dshHome),
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )

  let logBuf = ''
  child.stdout.on('data', chunk => {
    const s = chunk.toString('utf8')
    logBuf += s
    writeFileSync(logFile, logBuf)
  })
  child.stderr.on('data', chunk => {
    const s = chunk.toString('utf8')
    logBuf += s
    writeFileSync(logFile, logBuf)
  })
  child.unref()

  let instance
  try {
    let readyUrl = ''
    const deadline = Date.now() + 25_000
    while (Date.now() < deadline) {
      if (!isPidAlive(child.pid)) {
        throw new Error(`Isolated dsh web exited before becoming ready. Log:\n${logBuf}`)
      }
      readyUrl = findReadyUrl(logBuf)
      if (readyUrl) break
      await sleep(150)
    }
    if (!readyUrl) {
      throw new Error(`Timed out waiting for dsh web ready URL. Log:\n${logBuf}`)
    }

    const parsedReadyUrl = new URL(readyUrl)
    const baseUrl = parsedReadyUrl.origin
    const hasLegacyToken = parsedReadyUrl.searchParams.has('token')
    let authMode
    let cookieHeader
    if (hasLegacyToken) {
      authMode = 'token'
      cookieHeader = await exchangeTokenAuthCookie(readyUrl)
    } else {
      authMode = 'session'
      ensureSessionUser()
      cookieHeader = await loginSessionAuthCookie(baseUrl, authUsername, authPassword)
    }

    instance = {
      runId,
      pid: child.pid,
      repoRoot: REPO_ROOT,
      gitHead,
      profile,
      plugins,
      runDir,
      dshHome,
      proofDir,
      logFile,
      baseUrl,
      authMode,
      ...(authMode === 'session' ? { authUsername } : {}),
      cookieHeader,
      startedAt: new Date().toISOString(),
    }

    for (const pkg of plugins) {
      const route = STATE_ROUTE_BY_PLUGIN[pkg]
      if (!route) continue
      let ready = false
      const routeDeadline = Date.now() + 10_000
      while (Date.now() < routeDeadline) {
        const r = await httpRequest(instance, 'GET', route)
        if (r.status === 200) {
          ready = true
          break
        }
        await sleep(150)
      }
      if (!ready) {
        throw new Error(`Plugin route ${route} did not return HTTP 200 within 10s`)
      }
    }

    for (const pkg of plugins) {
      const fsMarker = FS_AREA_BY_PLUGIN[pkg]
      if (!fsMarker) continue
      const markerPath = join(dshHome, fsMarker)
      const fsDeadline = Date.now() + 5_000
      while (Date.now() < fsDeadline && !existsSync(markerPath)) {
        await sleep(100)
      }
    }
  } catch (error) {
    killProcessGroup(child.pid, 'SIGTERM')
    die(error instanceof Error ? error.message : String(error))
  }

  writeFileSync(join(runDir, 'instance.json'), `${JSON.stringify(instance, null, 2)}\n`)
  chmodSync(join(runDir, 'instance.json'), 0o600)

  const summary = {
    ok: true,
    runId,
    pid: child.pid,
    gitHead,
    baseUrl: instance.baseUrl,
    authMode: instance.authMode,
    runDir,
    dshHome,
    proofDir,
    plugins,
  }
  process.stdout.write(`${JSON.stringify(summary, null, 2)}\n`)
  process.exit(0)
}

async function cmdDoctor(flags) {
  const instance = loadInstance(flags.run)
  const checks = []
  const alive = isPidAlive(instance.pid)
  checks.push({ name: 'process_alive', ok: alive, pid: instance.pid })
  if (!alive) {
    process.stdout.write(`${JSON.stringify({ ok: false, checks }, null, 2)}\n`)
    process.exit(1)
  }

  const probes = {
    async web_shell_auth() {
      const { status, text } = await httpRequest(instance, 'GET', '/')
      return { ok: status === 200 && text.length > 1000, status, bytes: text.length }
    },
  }
  for (const pkg of instance.plugins) {
    if (pkg === 'artifacts') {
      probes['route:artifacts'] = async () => {
        const { status, json } = await httpRequest(instance, 'POST', '/artifacts/op', { action: 'info' })
        return { path: '/artifacts/op', ok: status === 200 && typeof json?.connected === 'boolean', status }
      }
    }
    const route = STATE_ROUTE_BY_PLUGIN[pkg]
    if (route) {
      probes[`route:${pkg}`] = async () => {
        const { status } = await httpRequest(instance, 'GET', route)
        return { path: route, ok: status === 200, status }
      }
    }
    const marker = FS_AREA_BY_PLUGIN[pkg]
    if (marker) {
      probes[`dsh_fs:${pkg}`] = () => ({ path: marker, ok: existsSync(join(instance.dshHome, marker)) })
    }
  }
  checks.push(...await collectChecks(probes))

  const ok = checks.every(c => c.ok)
  process.stdout.write(`${JSON.stringify({
    ok,
    runId: instance.runId,
    gitHead: instance.gitHead,
    baseUrl: instance.baseUrl,
    dshHome: instance.dshHome,
    proofDir: instance.proofDir,
    checks,
  }, null, 2)}\n`)
  process.exit(ok ? 0 : 1)
}

async function cmdApi(flags) {
  const instance = loadInstance(flags.run)
  const method = String(flags.method || 'GET').toUpperCase()
  const reqPath = flags.path
  if (!reqPath) die('Missing --path <route>')
  let body = null
  if (typeof flags.body === 'string') {
    body = flags.body
  } else if (typeof flags['body-file'] === 'string') {
    body = readFileSync(resolve(flags['body-file']), 'utf8')
  }
  const resp = await httpRequest(instance, method, reqPath, body)
  const payload = {
    request: { method, path: reqPath, body: body ? (() => { try { return JSON.parse(body) } catch { return body } })() : null },
    status: resp.status,
    json: resp.json,
    ...(resp.json === null ? { text: resp.text.slice(0, 2000) } : {}),
  }
  if (typeof flags.out === 'string') {
    const outPath = resolve(instance.proofDir, flags.out)
    mkdirSync(dirname(outPath), { recursive: true })
    writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`)
  }
  process.stdout.write(`${JSON.stringify(payload, null, 2)}\n`)
  const expectStatus = flags['expect-status'] ? Number(flags['expect-status']) : null
  if (expectStatus !== null && resp.status !== expectStatus) {
    process.exit(1)
  }
}

async function cmdFsList(flags) {
  const instance = loadInstance(flags.run)
  const sub = typeof flags.path === 'string' ? flags.path : 'fs'
  const target = resolveDshPath(instance, sub)
  const entries = listTree(target, instance.dshHome)
  process.stdout.write(`${JSON.stringify({ ok: true, root: sub, files: entries }, null, 2)}\n`)
}

async function cmdFsRead(flags) {
  const instance = loadInstance(flags.run)
  if (!flags.path) die('Missing --path <rel-under-dsh-home>')
  const target = resolveDshPath(instance, flags.path)
  if (!existsSync(target)) die(`File not found: ${target}`)
  const content = readFileSync(target, 'utf8')
  if (typeof flags.out === 'string') {
    const outPath = resolve(instance.proofDir, flags.out)
    mkdirSync(dirname(outPath), { recursive: true })
    writeFileSync(outPath, content)
  }
  process.stdout.write(content)
}

async function cmdFsWrite(flags) {
  const instance = loadInstance(flags.run)
  if (!flags.path) die('Missing --path <rel-under-dsh-home>')
  const target = resolveDshPath(instance, flags.path)
  let content = ''
  if (typeof flags.content === 'string') {
    content = flags.content
  } else if (typeof flags['from-file'] === 'string') {
    content = readFileSync(resolve(flags['from-file']), 'utf8')
  } else {
    content = readFileSync(0, 'utf8')
  }
  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, content, 'utf8')
  process.stdout.write(`${JSON.stringify({ ok: true, path: flags.path, bytes: Buffer.byteLength(content, 'utf8') })}\n`)
}

async function cmdWaitFs(flags) {
  const instance = loadInstance(flags.run)
  if (!flags.path) die('Missing --path <rel-under-dsh-home>')
  const target = resolveDshPath(instance, flags.path)
  const timeoutMs = Number(flags.timeout || 5000)
  const mustContain = typeof flags.contains === 'string' ? flags.contains : null
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (existsSync(target)) {
      if (!mustContain) {
        process.stdout.write(`${JSON.stringify({ ok: true, path: flags.path })}\n`)
        return
      }
      const text = readFileSync(target, 'utf8')
      if (text.includes(mustContain)) {
        process.stdout.write(`${JSON.stringify({ ok: true, path: flags.path, matched: mustContain })}\n`)
        return
      }
    }
    await sleep(120)
  }
  die(`Timed out waiting for ${flags.path}${mustContain ? ` containing ${JSON.stringify(mustContain)}` : ''}`)
}

async function cmdStop(flags) {
  const runDir = resolve(flags.run || '')
  if (!flags.run || !existsSync(runDir)) {
    die('Missing or non-existent --run <dir>')
  }
  const instPath = join(runDir, 'instance.json')
  let pid = null
  let proofDir = null
  if (existsSync(instPath)) {
    const inst = JSON.parse(readFileSync(instPath, 'utf8'))
    pid = inst.pid
    proofDir = inst.proofDir
  }

  let stopped = false
  if (Number.isInteger(pid) && pid > 0 && isPidAlive(pid)) {
    killProcessGroup(pid, 'SIGTERM')
    const deadline = Date.now() + 5000
    while (Date.now() < deadline && isPidAlive(pid)) {
      await sleep(100)
    }
    if (isPidAlive(pid)) {
      killProcessGroup(pid, 'SIGKILL')
    }
    stopped = !isPidAlive(pid)
  } else {
    stopped = true
  }

  if (proofDir && (resolve(proofDir) === runDir || resolve(proofDir).startsWith(`${runDir}/`))) {
    die(`Refusing to delete runDir because proofDir (${proofDir}) is inside it`)
  }

  rmSync(runDir, { recursive: true, force: true })
  process.stdout.write(`${JSON.stringify({ ok: true, stopped, removedRunDir: runDir, preservedProofDir: proofDir }, null, 2)}\n`)
}

const [cmd, ...rest] = process.argv.slice(2)
const { flags } = parseFlags(rest)

switch (cmd) {
  case 'start': await cmdStart(flags); break
  case 'doctor': await cmdDoctor(flags); break
  case 'api': await cmdApi(flags); break
  case 'fs-list': await cmdFsList(flags); break
  case 'fs-read': await cmdFsRead(flags); break
  case 'fs-write': await cmdFsWrite(flags); break
  case 'wait-fs': await cmdWaitFs(flags); break
  case 'stop': await cmdStop(flags); break
  default:
    die('Usage: control-dsh-plugins.mjs <start|doctor|api|fs-list|fs-read|fs-write|wait-fs|stop> [flags]', 2)
}
