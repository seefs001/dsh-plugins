import { accessSync, constants, readFileSync, statSync } from 'node:fs'
import os from 'node:os'
import path from 'node:path'

function expandTilde(input) {
  if (typeof input !== 'string') return ''
  const trimmed = input.trim()
  if (!trimmed) return ''
  if (trimmed === '~') return os.homedir()
  if (trimmed.startsWith('~/') || trimmed.startsWith('~\\')) {
    return path.join(os.homedir(), trimmed.slice(2))
  }
  return trimmed
}

function isDirectory(dirPath) {
  try {
    return statSync(dirPath).isDirectory()
  } catch {
    return false
  }
}

function isExecutableFile(filePath) {
  try {
    accessSync(filePath, constants.X_OK)
    return statSync(filePath).isFile()
  } catch {
    return false
  }
}

function resolveConfigHome() {
  if (process.platform === 'win32') {
    const appData = process.env.APPDATA?.trim()
    return appData || path.join(os.homedir(), 'AppData', 'Roaming')
  }
  const xdg = process.env.XDG_CONFIG_HOME?.trim()
  return xdg || path.join(os.homedir(), '.config')
}

function resolveStateHome() {
  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA?.trim()
    return localAppData || path.join(os.homedir(), 'AppData', 'Local')
  }
  const xdg = process.env.XDG_STATE_HOME?.trim()
  return xdg || path.join(os.homedir(), '.local', 'state')
}

function unescapeTomlString(raw) {
  return raw.replace(/\\(["\\ntr])/g, (_, ch) => {
    if (ch === 'n') return '\n'
    if (ch === 't') return '\t'
    if (ch === 'r') return '\r'
    return ch
  })
}

export function parseConfigSocket(tomlText) {
  if (typeof tomlText !== 'string' || !tomlText) return null
  const lines = tomlText.split(/\r?\n/)
  for (const line of lines) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    if (trimmed.startsWith('[')) break
    const match = /^socket\s*=\s*(?:"((?:[^"\\]|\\.)*)"|'([^']*)')\s*(?:#.*)?$/.exec(trimmed)
    if (!match) continue
    const raw = match[1] !== undefined ? unescapeTomlString(match[1]) : match[2]
    const expanded = expandTilde(raw)
    if (expanded) return expanded
  }
  return null
}

function readSocketFromConfig(configFile) {
  try {
    const text = readFileSync(configFile, 'utf8')
    return parseConfigSocket(text)
  } catch {
    return null
  }
}

export function resolveHerdrPaths(config = {}) {
  const session = String(config?.session || process.env.HC_SESSION || 'default').trim() || 'default'
  const configHome = resolveConfigHome()
  const stateHome = resolveStateHome()
  const configFile = path.join(configHome, 'herdr-core', 'config.toml')
  const stateDir = path.join(stateHome, 'herdr-core', session)

  let socketPath = expandTilde(config?.socketPath)
  if (!socketPath) socketPath = expandTilde(process.env.HC_SOCKET)
  if (!socketPath) socketPath = readSocketFromConfig(configFile) || ''
  if (!socketPath) {
    const runtimeDir = process.env.XDG_RUNTIME_DIR?.trim()
    if (runtimeDir) {
      socketPath = path.join(runtimeDir, 'herdr-core', `${session}.sock`)
    }
  }
  if (!socketPath && typeof process.getuid === 'function') {
    const runUserDir = `/run/user/${process.getuid()}`
    if (isDirectory(runUserDir)) {
      socketPath = path.join(runUserDir, 'herdr-core', `${session}.sock`)
    }
  }
  if (!socketPath) {
    socketPath = path.join(stateDir, `${session}.sock`)
  }

  return {
    session,
    socketPath,
    configHome,
    configFile,
    stateHome,
    stateDir,
  }
}

export function resolveHcBinary(config = {}) {
  const configured = expandTilde(config?.hcBin)
  if (configured) return configured

  const candidates = [
    path.join(os.homedir(), '.local', 'bin', 'hc'),
    '/usr/local/bin/hc',
    '/opt/homebrew/bin/hc',
  ]
  for (const candidate of candidates) {
    if (isExecutableFile(candidate)) return candidate
  }
  return 'hc'
}
