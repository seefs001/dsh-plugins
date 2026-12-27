import { createRequire } from 'node:module'

const fallbackVersion = '0.4.0-alpha.2'
const nodeVersion = '24.22.3'
const reasons = new Set(['npm', 'node', 'install', 'runtime', 'workspace', 'network'])

function detectVersion() {
  const require = createRequire(import.meta.url)
  for (const id of ['@deepseek-ai/dsh-exec-host/package.json', '@deepseek-ai/dsh/package.json']) {
    try {
      const pkg = require(id)
      if (typeof pkg?.version === 'string' && /^[0-9A-Za-z.+-]+$/.test(pkg.version)) return pkg.version
    } catch {}
  }
  return fallbackVersion
}

export const runtimeVersion = detectVersion()

function nodeDirectory() {
  return 'nodedir="${HOME:?}/.dsh-compute/node-' + nodeVersion + '"'
}

function directory(target) {
  return 'runtime="${HOME:?}/.dsh-compute/runtime-' + runtimeVersion + '/' + target + '"'
}

export function runtimePath(target = 'shell') {
  return [
    nodeDirectory(),
    directory(target),
    'if [ -x "$nodedir/bin/node" ]; then export PATH="$nodedir/bin:$PATH"; fi',
    'if [ -f "$runtime/ready" ]; then',
    '  export PATH="$runtime/node/bin:$runtime/node_modules/.bin:$PATH"',
    'fi',
  ].join('\n')
}

export function agentEnvPrefix() {
  return [
    'if [ -r "${HOME:?}/.dsh-compute/agent.env" ]; then',
    '  set -a',
    '  . "${HOME:?}/.dsh-compute/agent.env"',
    '  set +a',
    'fi',
  ].join('\n')
}

const nodeCheck = `node -e '
  const [major, minor, patch] = process.versions.node.split(".").map(Number)
  const supported = major > 26
    || (major === 26 && (minor > 13 || minor === 13 && patch >= 1))
    || (major === 24 && (minor > 22 || minor === 22 && patch >= 3))
  if (!supported) process.exit(1)
'`

function installer(target) {
  const install = target === 'shell' ? [
    `pack @deepseek-ai/dsh-exec-host@${runtimeVersion} package/lib/daemon.js > daemon.tmp || fail install`,
    'node --input-type=module --check < daemon.tmp || fail runtime',
    'mv daemon.tmp daemon.mjs || fail install',
  ] : [
    `npm install --prefix "$runtime" --no-save --no-package-lock --no-audit --no-fund --ignore-scripts @deepseek-ai/dsh@${runtimeVersion} || fail install`,
    'node_modules/.bin/dsh --version >/dev/null || fail runtime',
  ]
  return [
    'umask 077',
    nodeDirectory(),
    directory(target),
    'mkdir -p "$runtime" && cd "$runtime" || exit 1',
    'exec 9>setup.lock',
    'if command -v flock >/dev/null; then flock -n 9 || exit 1; fi',
    'mark() { printf "%s\\n" "$1" > state.tmp && mv state.tmp state; }',
    'fail() { mark "$1"; exit 1; }',
    'mkdir -p "$HOME/workspace" || fail workspace',
    'if [ -f ready ]; then mark ready; exit 0; fi',
    'mark "pending $$" || exit 1',
    'exec >install.log 2>&1',
    'command -v npm >/dev/null || fail npm',
    'export npm_config_registry=https://registry.npmjs.org npm_config_fetch_retries=1 npm_config_fetch_timeout=45000 npm_config_ignore_scripts=true',
    'pack() { file=$(npm pack --silent --ignore-scripts "$1") && tar -xOf "$file" "$2"; }',
    'if [ -x "$nodedir/bin/node" ]; then export PATH="$nodedir/bin:$PATH"; fi',
    `if ! ${nodeCheck}; then`,
    '  case "$(uname -sm)" in "Linux x86_64") arch=x64;; "Linux aarch64") arch=arm64;; *) fail node;; esac',
    '  mkdir -p "$nodedir/bin" || fail node',
    `  pack "node-linux-$arch@${nodeVersion}" package/bin/node > "$nodedir/bin/node.tmp" || fail network`,
    '  chmod 700 "$nodedir/bin/node.tmp" && mv "$nodedir/bin/node.tmp" "$nodedir/bin/node" || fail node',
    '  export PATH="$nodedir/bin:$PATH"',
    `  ${nodeCheck} || fail node`,
    'fi',
    ...install,
    'touch ready && mark ready || fail install',
  ].join('\n')
}

function parseComponent(rawState, rawLog, extra = {}) {
  if (!rawState || rawState === 'none') return { state: 'idle', ...extra }
  if (rawState === 'ready') return { state: 'ready', ...extra }
  if (rawState === 'pending') return { state: 'pending', ...extra }
  const logTail = rawLog ? rawLog.trim().slice(-1800) : undefined
  return {
    state: 'failed',
    reason: reasons.has(rawState) ? rawState : 'unknown',
    ...(logTail ? { logTail } : {}),
    ...extra,
  }
}

function parseAgentMeta(raw) {
  if (!raw || !raw.trim()) return null
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null
    return {
      ...(typeof parsed.provider === 'string' && { provider: parsed.provider }),
      ...(typeof parsed.model === 'string' && { model: parsed.model }),
      ...(typeof parsed.reasoningEffort === 'string' && parsed.reasoningEffort && { reasoningEffort: parsed.reasoningEffort }),
      ...(typeof parsed.baseURL === 'string' && parsed.baseURL && { baseURL: parsed.baseURL }),
      ...(typeof parsed.apiKeyEnv === 'string' && parsed.apiKeyEnv && { apiKeyEnv: parsed.apiKeyEnv }),
      ...(typeof parsed.authMode === 'string' && { authMode: parsed.authMode }),
      ...(Array.isArray(parsed.vaultSecrets) && { vaultSecrets: parsed.vaultSecrets.filter(v => typeof v === 'string') }),
      ...(Array.isArray(parsed.commonIds) && { commonIds: parsed.commonIds.filter(v => typeof v === 'string') }),
      ...(typeof parsed.agentsMdSynced === 'boolean' && { agentsMdSynced: parsed.agentsMdSynced }),
      ...(typeof parsed.updatedAt === 'string' && { updatedAt: parsed.updatedAt }),
    }
  } catch {
    return null
  }
}

export async function inspectSetup(instance) {
  const { remote } = instance
  const result = await remote.exec([
    'base="${HOME:?}/.dsh-compute/runtime-' + runtimeVersion + '"',
    'probe() {',
    '  d="$base/$1"',
    '  if [ ! -s "$d/state" ]; then printf "none\\n"; return; fi',
    '  read -r st pid < "$d/state" || { printf "unknown\\n"; return; }',
    '  if [ "$st" = pending ] && ! kill -0 "$pid" 2>/dev/null; then st=unknown; fi',
    '  printf "%s\\n" "$st"',
    '}',
    's_shell=$(probe shell)',
    's_agent=$(probe agent)',
    'if [ "$s_shell" = none ] && [ -r "$HOME/.dsh-compute/daemon.mjs" ]; then s_shell=ready; fi',
    'expected_env="DEEPSEEK_API_KEY"',
    'if [ -r "$HOME/.dsh-compute/agent-meta.json" ]; then',
    '  parsed_env=$(sed -n \'s/^[[:space:]]*"apiKeyEnv":[[:space:]]*"\\([A-Z_][A-Z0-9_]*\\)".*/\\1/p\' "$HOME/.dsh-compute/agent-meta.json" | head -n 1)',
    '  if [ -n "$parsed_env" ]; then expected_env="$parsed_env"; fi',
    'fi',
    'has_key=$( ( [ -r "$HOME/.dsh-compute/agent.env" ] && { set -a; . "$HOME/.dsh-compute/agent.env"; set +a; }; val=$(printenv "$expected_env" 2>/dev/null || true); [ -n "$val" ] && printf yes || printf no ) )',
    'has_patch=$([ -r "$HOME/.dsh-compute/agent-patch.yml" ] && printf yes || printf no)',
    'has_md=$([ -r "$HOME/.dsh/AGENTS.md" ] && printf yes || printf no)',
    'printf "SHELL=%s\\nAGENT=%s\\nWS=%s\\nKEY=%s\\nKEYENV=%s\\nPATCH=%s\\nAGENTSMD=%s\\n" "$s_shell" "$s_agent" "$HOME/workspace" "$has_key" "$expected_env" "$has_patch" "$has_md"',
    'if [ -r "$HOME/.dsh-compute/agent-meta.json" ]; then',
    '  printf -- "---AGENT_META---\\n"',
    '  head -c 4096 "$HOME/.dsh-compute/agent-meta.json"',
    '  printf "\\n"',
    'fi',
    'if [ "$s_shell" != none ] && [ "$s_shell" != ready ] && [ "$s_shell" != pending ] && [ -f "$base/shell/install.log" ]; then',
    '  printf -- "---SHELL_LOG---\\n"',
    '  tail -n 20 "$base/shell/install.log" | head -c 2000',
    '  printf "\\n"',
    'fi',
    'if [ "$s_agent" != none ] && [ "$s_agent" != ready ] && [ "$s_agent" != pending ] && [ -f "$base/agent/install.log" ]; then',
    '  printf -- "---AGENT_LOG---\\n"',
    '  tail -n 20 "$base/agent/install.log" | head -c 2000',
    '  printf "\\n"',
    'fi',
  ].join('\n'), 15000)

  if (result.exitCode !== 0) return instance.setup

  const sections = {}
  const markerRe = /^---(AGENT_META|SHELL_LOG|AGENT_LOG)---$/gm
  const matches = [...result.stdout.matchAll(markerRe)]
  const headerPart = matches.length ? result.stdout.slice(0, matches[0].index) : result.stdout
  for (let i = 0; i < matches.length; i++) {
    const start = matches[i].index + matches[i][0].length + 1
    const end = i + 1 < matches.length ? matches[i + 1].index : result.stdout.length
    sections[matches[i][1]] = result.stdout.slice(start, end)
  }

  const lines = headerPart.split('\n')
  const map = Object.fromEntries(lines.filter(line => line.includes('=')).map(line => {
    const idx = line.indexOf('=')
    return [line.slice(0, idx), line.slice(idx + 1)]
  }))

  const workspace = /^\/[^\r\n\0]+\/workspace$/.test(map.WS || '') ? map.WS : null
  const agentConfig = parseAgentMeta(sections.AGENT_META || '')
  const expectedApiKeyEnv = /^[A-Z_][A-Z0-9_]*$/.test(map.KEYENV || '') ? map.KEYENV : 'DEEPSEEK_API_KEY'
  const daemon = parseComponent(map.SHELL, sections.SHELL_LOG || '')
  const agent = parseComponent(map.AGENT, sections.AGENT_LOG || '', {
    modelConfigured: map.KEY === 'yes',
    expectedApiKeyEnv,
    configSynced: map.PATCH === 'yes',
    agentsMdPresent: map.AGENTSMD === 'yes',
    ...(agentConfig ? { agentConfig } : {}),
  })

  if ((daemon.state === 'ready' || agent.state === 'ready') && workspace) {
    instance.cwd ??= workspace
  }

  instance.setup = { daemon, agent }
  return instance.setup
}

export async function startSetup(instance, target = 'shell') {
  const kind = target === 'agent' ? 'agent' : 'shell'
  const key = kind === 'agent' ? 'agent' : 'daemon'
  try {
    const current = await inspectSetup(instance)
    const state = current?.[key]?.state
    if (state !== 'pending' && state !== 'ready') {
      await instance.remote.start(installer(kind))
      instance.setup = {
        ...instance.setup,
        [key]: { state: 'pending' },
      }
    }
  } catch {
    instance.setup = {
      ...instance.setup,
      [key]: { state: 'failed', reason: 'unknown' },
    }
  }
  return { setup: instance.setup, cwd: instance.cwd }
}

function waitTick(ms, signal) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason ?? new Error('Aborted'))
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort)
      resolve()
    }, ms)
    timer.unref?.()
    function onAbort() {
      clearTimeout(timer)
      reject(signal.reason ?? new Error('Aborted'))
    }
    signal?.addEventListener('abort', onAbort, { once: true })
  })
}

export async function ensureDaemonReady(instance, { signal, progress } = {}) {
  signal?.throwIfAborted()
  progress?.stage?.('node')
  let setup = await inspectSetup(instance)
  if (setup.daemon.state === 'ready') return setup
  if (setup.daemon.state !== 'pending') {
    progress?.log?.('info', 'Installing Node.js and DSH execution host daemon on cloud machine')
    await startSetup(instance, 'shell')
    setup = instance.setup
  }
  progress?.stage?.('daemon')
  const deadline = Date.now() + 90_000
  while (setup.daemon.state === 'pending' && Date.now() < deadline) {
    await waitTick(1500, signal)
    setup = await inspectSetup(instance)
  }
  if (setup.daemon.state !== 'ready') {
    const detail = setup.daemon.reason ? ` (${setup.daemon.reason})` : ''
    throw new Error('Cloud execution host setup failed' + detail)
  }
  return setup
}
