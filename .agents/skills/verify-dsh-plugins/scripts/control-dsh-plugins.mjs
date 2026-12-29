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

// Tier 1 core/host-coupled packages (Cal-2 12 packages + cheat-sheet + model-favorites)
const TIER1_PLUGINS = [
  'task-board',
  'chief-of-staff',
  'acp-workbench',
  'pi-tools',
  'artifacts',
  'roles',
  'session-groups',
  'github-panel',
  'herdr',
  'paseo-hub',
  'event-router',
  'workspace-manager',
  'cheat-sheet',
  'model-favorites',
]

const PRESETS = {
  default: DEFAULT_PLUGINS,
  tier1: TIER1_PLUGINS,
}

const STATE_ROUTE_BY_PLUGIN = {
  // Tier 1 (artifacts uses POST /artifacts/op via SPECIAL_PROBE_BY_PLUGIN)
  'task-board': '/task-board/state',
  'chief-of-staff': '/chief-of-staff/state',
  'acp-workbench': '/acp-workbench/state',
  'pi-tools': '/pi-tools/codemode-models',
  roles: '/roles/state',
  'session-groups': '/session-groups/state',
  'github-panel': '/github-panel/config',
  herdr: '/api/herdr/status',
  'paseo-hub': '/paseo-hub/state',
  'event-router': '/event-router/state',
  'workspace-manager': '/workspace-manager/check',
  'cheat-sheet': '/cheat-sheet/state',
  'model-favorites': '/model-favorites/state',
  // Default & Tier 2 plugins with parameterless GET health/state routes
  'prompt-shortcut': '/prompt-shortcut/state',
  'auto-review-model': '/auto-review-model/state',
  'bark-notify': '/bark-notify/state',
  'config-backup': '/config-backup/inventory',
  'image-gen': '/image-gen/state',
  'live-ui': '/live-ui/state',
  'model-reference': '/model-reference/state',
  'pi-mcp': '/pi-mcp/state',
  'service-tier': '/service-tier/state',
  'web-access': '/web-access/state',
}

const SPECIAL_PROBE_BY_PLUGIN = {
  artifacts: {
    method: 'POST',
    path: '/artifacts/op',
    body: { action: 'info' },
    validate: resp => resp.status === 200 && typeof resp.json?.connected === 'boolean',
  },
}

const FS_AREA_BY_PLUGIN = {
  'task-board': 'fs/board/_SCHEMA.md',
  roles: 'fs/roles/_SCHEMA.md',
  'prompt-shortcut': 'fs/snippets/_SCHEMA.md',
  'acp-workbench': 'ro/acp/templates.json',
  'session-groups': 'fs/prefs/session-groups.yaml',
  'cheat-sheet': 'fs/prefs/cheat-sheet.yaml',
  'model-favorites': 'fs/prefs/model-favorites.yaml',
  'event-router': 'fs/router/_SCHEMA.md',
  'paseo-hub': 'fs/paseo/_SCHEMA.md',
  'github-panel': 'ro/github/_SCHEMA.md',
  herdr: 'ro/herdr/_SCHEMA.md',
}

const VANILLA_SIM_OVERLAY_PKG = 'dsh-verify-vanilla-sim'
const VANILLA_SIM_STATUS_PATH = '/__vanilla-sim/status'
const VANILLA_SIM_CONTRACT = {
  enabled: true,
  disabledHostPlugins: ['client-preferences'],
  disabledClientServices: ['chatToolHighlights'],
  disabledClientGlobals: ['__DSH_CLIENT_PREFS__', '__DSH_CLIENT_PREFS_API__'],
  disabledSlots: [
    'sidebar.sections',
    'sidebar.session.search.meta',
    'sidebar.workspace.extra.rows',
    'conversation.chat.event-notice',
    'conversation.chat.markdown.inline',
  ],
  disabledSlotFactories: [
    'conversation.chat.event-notice.host',
    'conversation.chat.event-notice.shell',
  ],
}

const BOOLEAN_FLAGS = new Set(['vanilla-sim', 'help'])

function parseFlags(argv) {
  const flags = {}
  const positionals = []
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg.startsWith('--') && arg.length > 2 && arg !== '---' && !arg.startsWith('---')) {
      const eq = arg.indexOf('=')
      if (eq > 0) {
        const key = arg.slice(2, eq)
        const raw = arg.slice(eq + 1)
        if (BOOLEAN_FLAGS.has(key)) {
          flags[key] = raw === '' || /^(?:true|1|yes)$/i.test(raw)
        } else {
          flags[key] = raw
        }
      } else {
        const key = arg.slice(2)
        const next = argv[i + 1]
        if (BOOLEAN_FLAGS.has(key) || next === undefined || next.startsWith('--')) {
          flags[key] = true
        } else {
          flags[key] = next
          i += 1
        }
      }
    } else {
      positionals.push(arg)
    }
  }
  return { flags, positionals }
}

function listAllPackages() {
  const pkgsRoot = join(REPO_ROOT, 'packages')
  return readdirSync(pkgsRoot)
    .filter(name => existsSync(join(pkgsRoot, name, 'package.json')))
    .sort()
}

function resolvePlugins(flags) {
  const hasPreset = typeof flags.preset === 'string' && flags.preset.trim().length > 0
  const hasPlugins = typeof flags.plugins === 'string' && flags.plugins.trim().length > 0
  if (hasPreset && hasPlugins) {
    die('Cannot combine --preset and --plugins; specify one or the other')
  }
  if (hasPreset) {
    const key = flags.preset.trim().toLowerCase()
    if (key === 'all') {
      return { preset: 'all', plugins: listAllPackages() }
    }
    if (!Object.hasOwn(PRESETS, key)) {
      die(`Unknown --preset "${flags.preset}" (expected one of: default, tier1, all)`)
    }
    return { preset: key, plugins: [...PRESETS[key]] }
  }
  if (hasPlugins) {
    const raw = flags.plugins.trim()
    if (raw.toLowerCase() === 'all') {
      return { preset: 'all', plugins: listAllPackages() }
    }
    const seen = new Set()
    const list = []
    for (const part of raw.split(',')) {
      const name = part.trim()
      if (!name || seen.has(name)) continue
      seen.add(name)
      list.push(name)
    }
    if (!list.length) die('Empty --plugins list')
    return { preset: 'custom', plugins: list }
  }
  return { preset: 'default', plugins: [...DEFAULT_PLUGINS] }
}

function readPackageMeta(pkg) {
  const pkgPath = join(REPO_ROOT, 'packages', pkg, 'package.json')
  if (!existsSync(pkgPath)) {
    die(`Unknown plugin package "${pkg}" (expected ${pkgPath})`)
  }
  const meta = JSON.parse(readFileSync(pkgPath, 'utf8'))
  return {
    dir: pkg,
    name: meta.name,
    hasClient: Boolean(meta.dsh?.client),
  }
}

function createVanillaSimArtifacts(runDir) {
  const patchPath = join(runDir, 'vanilla-sim.patch.yml')
  const overlayDir = join(runDir, 'vanilla-sim-overlay')
  const overlayLibDir = join(overlayDir, 'lib')
  mkdirSync(overlayLibDir, { recursive: true })

  const patchYaml = [
    '# Generated by control-dsh-plugins.mjs --vanilla-sim',
    '# Disables fork-proprietary host services to simulate official vanilla DSH.',
    ...VANILLA_SIM_CONTRACT.disabledHostPlugins.flatMap(id => [
      `- id: ${id}`,
      '  disabled: true',
    ]),
    '',
  ].join('\n')
  writeFileSync(patchPath, patchYaml, 'utf8')

  const overlayPkg = {
    name: VANILLA_SIM_OVERLAY_PKG,
    version: '0.1.0',
    private: true,
    type: 'module',
    main: 'lib/index.js',
    exports: {
      '.': './lib/index.js',
      './client': './lib/client.js',
      './package.json': './package.json',
    },
    dsh: {
      bundle: {
        patch: './cordis.patch.yml',
      },
      client: {
        platform: 'web',
        inject: ['@deepseek-ai/dsh-client-ui-renderer'],
      },
    },
  }
  writeFileSync(join(overlayDir, 'package.json'), `${JSON.stringify(overlayPkg, null, 2)}\n`, 'utf8')
  writeFileSync(
    join(overlayDir, 'cordis.patch.yml'),
    '- insert:\n    - id: verify-vanilla-sim\n      name: dsh-verify-vanilla-sim\n',
    'utf8',
  )

  const contractJson = JSON.stringify(VANILLA_SIM_CONTRACT)
  const hostJs = `const CONTRACT = Object.freeze(${contractJson})
const STATUS_PATH = ${JSON.stringify(VANILLA_SIM_STATUS_PATH)}

export const name = 'verify-vanilla-sim'

export function apply(ctx) {
  ctx.on('webserver/index-inject', table => {
    if (!Array.isArray(table)) return
    for (let i = table.length - 1; i >= 0; i -= 1) {
      const row = table[i]
      if (row && row.kind === 'global' && row.name === '__DSH_CLIENT_PREFS__') {
        table.splice(i, 1)
      }
    }
    table.push({ kind: 'global', name: '__DSH_VANILLA_SIM__', value: CONTRACT })
  })

  ctx.inject(['webServer'], scope => {
    scope.effect(() => scope.webServer.register({
      kind: 'exact',
      path: STATUS_PATH,
      handler: (req, res, peer) => {
        if (peer?.principal?.kind !== 'owner') {
          res.statusCode = peer === undefined ? 401 : 403
          res.end()
          return
        }
        if (req.method !== 'GET') {
          res.statusCode = 405
          res.setHeader('allow', 'GET')
          res.end()
          return
        }
        res.statusCode = 200
        res.setHeader('content-type', 'application/json; charset=utf-8')
        res.setHeader('cache-control', 'no-store')
        res.end(JSON.stringify({ ok: true, ...CONTRACT }))
      },
    }), 'verify-vanilla-sim: status route')
  })
}
`
  writeFileSync(join(overlayLibDir, 'index.js'), hostJs, 'utf8')

  const clientJs = `window.__ModuleLoader__.load({
  id: ${JSON.stringify(VANILLA_SIM_OVERLAY_PKG)},
  factory() {
    const CONTRACT = Object.freeze(${contractJson})
    const DISABLED_SLOTS = new Set(CONTRACT.disabledSlots)
    const DISABLED_FACTORIES = new Set(CONTRACT.disabledSlotFactories)
    const DISABLED_SERVICES = new Set(CONTRACT.disabledClientServices)

    function stripDisabledChildren(options) {
      if (!options || typeof options !== 'object' || !options.children || typeof options.children !== 'object') {
        return options
      }
      let changed = false
      const nextChildren = {}
      for (const [k, v] of Object.entries(options.children)) {
        if (DISABLED_SLOTS.has(k)) {
          changed = true
        } else {
          nextChildren[k] = v
        }
      }
      return changed ? { ...options, children: nextChildren } : options
    }

    function clearClientGlobals() {
      for (const name of CONTRACT.disabledClientGlobals) {
        try {
          if (Object.prototype.hasOwnProperty.call(globalThis, name)) {
            if (!delete globalThis[name]) {
              globalThis[name] = undefined
            }
          }
        } catch {
          try { globalThis[name] = undefined } catch {}
        }
      }
    }

    return {
      inject: ['slots'],
      apply(ctx) {
        clearClientGlobals()
        const restorers = []

        const slots = ctx.slots
        if (slots && typeof slots === 'object') {
          const origSpec = typeof slots.spec === 'function' ? slots.spec.bind(slots) : null
          const origInject = typeof slots.inject === 'function' ? slots.inject.bind(slots) : null
          const origRegister = typeof slots.register === 'function' ? slots.register.bind(slots) : null
          const origRegisterFactory = typeof slots.registerFactory === 'function' ? slots.registerFactory.bind(slots) : null
          const origEntries = typeof slots.entries === 'function' ? slots.entries.bind(slots) : null
          const origEntriesOfSlot = typeof slots.entriesOfSlot === 'function' ? slots.entriesOfSlot.bind(slots) : null

          if (origSpec) {
            slots.spec = key => (DISABLED_SLOTS.has(key) ? undefined : origSpec(key))
            restorers.push(() => { delete slots.spec })
          }
          if (origInject) {
            slots.inject = (key, cb) => (DISABLED_SLOTS.has(key) ? (() => {}) : origInject(key, cb))
            restorers.push(() => { delete slots.inject })
          }
          if (origRegister) {
            slots.register = (options, component) => {
              if (DISABLED_SLOTS.has(options?.name)) return () => {}
              return origRegister(stripDisabledChildren(options), component)
            }
            restorers.push(() => { delete slots.register })
          }
          if (origRegisterFactory) {
            slots.registerFactory = (options, component) => {
              if (DISABLED_FACTORIES.has(options?.name)) return () => {}
              return origRegisterFactory(stripDisabledChildren(options), component)
            }
            restorers.push(() => { delete slots.registerFactory })
          }
          if (origEntries) {
            slots.entries = key => (DISABLED_SLOTS.has(key) ? [] : origEntries(key))
            restorers.push(() => { delete slots.entries })
          }
          if (origEntriesOfSlot) {
            slots.entriesOfSlot = key => (DISABLED_SLOTS.has(key) ? [] : origEntriesOfSlot(key))
            restorers.push(() => { delete slots.entriesOfSlot })
          }

          const core = slots._core
          if (core?.records instanceof Map) {
            for (const key of DISABLED_SLOTS) {
              const rec = core.records.get(key)
              if (rec) {
                rec.spec = undefined
                if (Array.isArray(rec.entries)) rec.entries.length = 0
                if (rec.declarationListeners instanceof Set) {
                  for (const fn of [...rec.declarationListeners]) {
                    try { fn() } catch {}
                  }
                }
              }
            }
          }
          if (core?.factories instanceof Map) {
            for (const name of DISABLED_FACTORIES) {
              core.factories.delete(name)
            }
          }
        }

        const root = ctx.root ?? ctx
        const proto = Object.getPrototypeOf(ctx)
        if (root && typeof root.set === 'function') {
          for (const svc of DISABLED_SERVICES) {
            try { root.set(svc, undefined) } catch {}
          }
        }
        if (proto && typeof proto.get === 'function') {
          const origGet = proto.get
          proto.get = function wrappedGet(name) {
            if (DISABLED_SERVICES.has(name)) return undefined
            return origGet.call(this, name)
          }
          restorers.push(() => { proto.get = origGet })
        }
        if (proto && typeof proto.inject === 'function') {
          const origCtxInject = proto.inject
          proto.inject = function wrappedInject(deps, callback) {
            const keys = Array.isArray(deps)
              ? deps
              : deps && typeof deps === 'object'
                ? Object.keys(deps)
                : []
            if (keys.some(k => DISABLED_SERVICES.has(k))) {
              return () => {}
            }
            return origCtxInject.call(this, deps, callback)
          }
          restorers.push(() => { proto.inject = origCtxInject })
        }
        if (proto && typeof proto.provide === 'function') {
          const origProvide = proto.provide
          proto.provide = function wrappedProvide(name, value) {
            if (DISABLED_SERVICES.has(name)) return
            return origProvide.call(this, name, value)
          }
          restorers.push(() => { proto.provide = origProvide })
        }

        ctx.effect(() => () => {
          for (let i = restorers.length - 1; i >= 0; i -= 1) {
            try { restorers[i]() } catch {}
          }
        })
      },
    }
  },
})
`
  writeFileSync(join(overlayLibDir, 'client.js'), clientJs, 'utf8')

  return { patchPath, overlayDir }
}

function extractInjectedGlobal(html, globalName) {
  const prefixes = [
    `<script>globalThis[${JSON.stringify(globalName)}] = `,
    `globalThis[${JSON.stringify(globalName)}] = `,
    `window.${globalName} = `,
    `globalThis.${globalName} = `,
  ]
  for (const prefix of prefixes) {
    const idx = html.indexOf(prefix)
    if (idx === -1) continue
    const valStart = idx + prefix.length
    const closeIdx = html.indexOf('</script>', valStart)
    const raw = (closeIdx === -1 ? html.slice(valStart) : html.slice(valStart, closeIdx)).trim()
    if (!raw || raw === 'undefined') return undefined
    try {
      return JSON.parse(raw)
    } catch {
      // Fallback to balanced brace scan if trailing statements exist
      const braceStart = raw.indexOf('{')
      if (braceStart === -1) return undefined
      let depth = 0
      let inString = false
      let escaped = false
      for (let i = braceStart; i < raw.length; i += 1) {
        const ch = raw[i]
        if (inString) {
          if (escaped) escaped = false
          else if (ch === '\\') escaped = true
          else if (ch === '"') inString = false
          continue
        }
        if (ch === '"') inString = true
        else if (ch === '{') depth += 1
        else if (ch === '}') {
          depth -= 1
          if (depth === 0) {
            try {
              return JSON.parse(raw.slice(braceStart, i + 1))
            } catch {
              return undefined
            }
          }
        }
      }
    }
  }
  return undefined
}

function extractBootPluginIds(html) {
  const graph = extractInjectedGlobal(html, '__DSH_BOOT__')
  if (!graph || typeof graph !== 'object') return null
  const rows = Array.isArray(graph.entries)
    ? graph.entries
    : Array.isArray(graph.plugins)
      ? graph.plugins
      : []
  return new Set(rows.map(r => (typeof r === 'string' ? r : r?.id)).filter(Boolean))
}

const FATAL_LOG_PATTERNS = [
  /Uncaught\s+\w*Error/i,
  /UnhandledPromiseRejection/i,
  /ERR_UNHANDLED_REJECTION/,
  /ClientPackageCompositionError/,
  /\[E\]\s+.*(?:failed to load|cannot find module|syntaxerror|referenceerror|typeerror)/i,
]

function scanServerLogForFatals(logFile) {
  if (!logFile || !existsSync(logFile)) return []
  const text = readFileSync(logFile, 'utf8').replace(ANSI_ESCAPE_RE, '')
  const hits = []
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue
    if (FATAL_LOG_PATTERNS.some(re => re.test(line))) {
      hits.push(line.slice(0, 300))
      if (hits.length >= 10) break
    }
  }
  return hits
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
  const vanillaSim = flags['vanilla-sim'] === true
  const { preset, plugins } = resolvePlugins(flags)
  const pluginMeta = plugins.map(readPackageMeta)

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

  let vanillaPatchPath = null
  let vanillaOverlayDir = null
  const linkArgs = []
  if (vanillaSim) {
    const artifacts = createVanillaSimArtifacts(runDir)
    vanillaPatchPath = artifacts.patchPath
    vanillaOverlayDir = artifacts.overlayDir
    linkArgs.push(`link:${vanillaOverlayDir}`)
  }
  for (const pkg of plugins) {
    linkArgs.push(`link:${join(REPO_ROOT, 'packages', pkg)}`)
  }
  runDshSync(['plugin', '--profile', profile, 'add', ...linkArgs], dshHome)

  const logFile = join(runDir, 'server.log')
  const logFd = spawnSync('sh', ['-c', `: > "${logFile}"`])
  if (logFd.status !== 0) die(`Failed to create log file ${logFile}`)

  const dshArgs = ['--profile', profile]
  if (vanillaPatchPath) {
    dshArgs.push('--patch', vanillaPatchPath)
  }
  dshArgs.push('--host', '127.0.0.1', '--port', '0', '--no-open')

  const child = spawn('dsh', dshArgs, {
    cwd: REPO_ROOT,
    env: isolatedDshEnv(dshHome),
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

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
    const startTimeoutMs = Number(flags.timeout) > 0
      ? Number(flags.timeout)
      : plugins.length > 10 ? 45_000 : 25_000
    const deadline = Date.now() + startTimeoutMs
    while (Date.now() < deadline) {
      if (!isPidAlive(child.pid)) {
        throw new Error(`Isolated dsh web exited before becoming ready. Log:\n${logBuf}`)
      }
      readyUrl = findReadyUrl(logBuf)
      if (readyUrl) break
      await sleep(150)
    }
    if (!readyUrl) {
      throw new Error(`Timed out waiting for dsh web ready URL (${startTimeoutMs}ms). Log:\n${logBuf}`)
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
      preset,
      vanillaSim,
      ...(vanillaSim
        ? {
            vanillaPatchPath,
            vanillaOverlayDir,
            vanillaSimContract: VANILLA_SIM_CONTRACT,
          }
        : {}),
      plugins,
      pluginMeta,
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

    const routeTimeoutMs = plugins.length > 10 ? 15_000 : 10_000

    if (vanillaSim) {
      let overlayReady = false
      const overlayDeadline = Date.now() + routeTimeoutMs
      while (Date.now() < overlayDeadline) {
        const r = await httpRequest(instance, 'GET', VANILLA_SIM_STATUS_PATH)
        if (r.status === 200 && r.json?.enabled === true) {
          overlayReady = true
          break
        }
        await sleep(150)
      }
      if (!overlayReady) {
        throw new Error(`Vanilla-sim overlay route ${VANILLA_SIM_STATUS_PATH} did not return HTTP 200`)
      }
      const prefsResp = await httpRequest(instance, 'GET', '/api/client-prefs')
      if (prefsResp.status !== 404) {
        throw new Error(`Expected /api/client-prefs to return HTTP 404 under --vanilla-sim, got HTTP ${prefsResp.status}`)
      }
    }

    for (const pkg of plugins) {
      const special = SPECIAL_PROBE_BY_PLUGIN[pkg]
      const route = STATE_ROUTE_BY_PLUGIN[pkg]
      if (!special && !route) continue
      let ready = false
      let lastStatus = null
      const routeDeadline = Date.now() + routeTimeoutMs
      while (Date.now() < routeDeadline) {
        const r = special
          ? await httpRequest(instance, special.method, special.path, special.body ?? null)
          : await httpRequest(instance, 'GET', route)
        lastStatus = r.status
        if (special ? special.validate(r) : r.status === 200) {
          ready = true
          break
        }
        await sleep(150)
      }
      if (!ready) {
        const label = special ? `${special.method} ${special.path}` : `GET ${route}`
        throw new Error(`Plugin probe ${label} (${pkg}) did not succeed within ${routeTimeoutMs}ms (last HTTP ${lastStatus})`)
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
    preset,
    vanillaSim,
    baseUrl: instance.baseUrl,
    authMode: instance.authMode,
    runDir,
    dshHome,
    proofDir,
    pluginCount: plugins.length,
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

  const shellResp = await httpRequest(instance, 'GET', '/')
  const shellHtml = shellResp.text || ''
  const bootIds = extractBootPluginIds(shellHtml)
  const pluginMeta = Array.isArray(instance.pluginMeta)
    ? instance.pluginMeta
    : instance.plugins.map(readPackageMeta)

  const probes = {
    web_shell_auth() {
      return { ok: shellResp.status === 200 && shellHtml.length > 1000, status: shellResp.status, bytes: shellHtml.length }
    },
    server_log_clean() {
      const fatals = scanServerLogForFatals(instance.logFile)
      return { ok: fatals.length === 0, fatalCount: fatals.length, ...(fatals.length ? { sample: fatals.slice(0, 3) } : {}) }
    },
    client_boot_graph() {
      if (!bootIds) return { ok: false, error: 'Missing or unparseable __DSH_BOOT__ in GET / HTML' }
      const expected = pluginMeta.filter(m => m.hasClient).map(m => m.name)
      const missing = expected.filter(id => !bootIds.has(id))
      return { ok: missing.length === 0, expectedCount: expected.length, ...(missing.length ? { missing } : {}) }
    },
  }

  if (instance.vanillaSim) {
    const injectedClientPrefs = extractInjectedGlobal(shellHtml, '__DSH_CLIENT_PREFS__')
    const injectedVanillaSim = extractInjectedGlobal(shellHtml, '__DSH_VANILLA_SIM__')
    probes['vanilla_sim:status'] = async () => {
      const r = await httpRequest(instance, 'GET', VANILLA_SIM_STATUS_PATH)
      return { path: VANILLA_SIM_STATUS_PATH, ok: r.status === 200 && r.json?.enabled === true, status: r.status }
    }
    probes['vanilla_sim:client_prefs_disabled'] = async () => {
      const r = await httpRequest(instance, 'GET', '/api/client-prefs')
      return { path: '/api/client-prefs', ok: r.status === 404, status: r.status }
    }
    probes['vanilla_sim:html_no_client_prefs'] = () => ({
      ok: injectedClientPrefs === undefined,
    })
    probes['vanilla_sim:html_marker'] = () => ({
      ok: injectedVanillaSim?.enabled === true,
      disabledSlots: injectedVanillaSim?.disabledSlots?.length ?? 0,
      disabledHostPlugins: injectedVanillaSim?.disabledHostPlugins ?? [],
    })
    probes['vanilla_sim:client_overlay'] = () => ({
      ok: Boolean(bootIds?.has(VANILLA_SIM_OVERLAY_PKG)),
      package: VANILLA_SIM_OVERLAY_PKG,
    })
  }

  for (const pkg of instance.plugins) {
    const special = SPECIAL_PROBE_BY_PLUGIN[pkg]
    if (special) {
      probes[`route:${pkg}`] = async () => {
        const r = await httpRequest(instance, special.method, special.path, special.body ?? null)
        return { method: special.method, path: special.path, ok: special.validate(r), status: r.status }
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
    preset: instance.preset ?? 'custom',
    vanillaSim: Boolean(instance.vanillaSim),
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
