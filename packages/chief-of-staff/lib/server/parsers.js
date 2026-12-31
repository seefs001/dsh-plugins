import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { isAbsolute, relative, resolve as resolvePath, sep } from 'node:path'
import { promisify } from 'node:util'
import { parsePrTargetInput } from '../pr-watch.js'
import { probeRemoteGitFact, resolveDaemonRegistry } from './remote-daemon.js'
import {
  ACP_FALLBACK_POLICIES,
  AUTO_DONE_POLICIES,
  cleanSingleLine,
  COMBO_GRANT_POLICIES,
  eventSeqOf,
  eventTsOf,
  EXECUTION_TARGET_VALUES,
  extractEventText,
  isArtifactId,
  LOOP_ID_RE,
  LOOP_MAX_DISPATCHES_CAP,
  LOOP_MODES,
  LOOP_SHIFT_MAX_EVENTS_CAP,
  LOOP_SHIFT_MAX_RUNS_CAP,
  LOOP_SHIFT_MIN_EVENTS,
  MAX_ACP_MODE_LEN,
  MAX_CONCURRENT_WORKERS_CAP,
  MAX_DISPATCHES_PER_RUN_CAP,
  MAX_ENGINE_LEN,
  MAX_LOOP_PLAYBOOK_CHARS,
  normalizeAcpModeId,
  normalizeAutoShift,
  normalizeDispatchDefaults,
  normalizeEngineRef,
  normalizeGitFact,
  normalizeLoopAllowedEngines,
  normalizeLoopAllowedProjects,
  normalizeModelSelection,
  parseDispatchGrantTier,
  parseDispatchSkills,
  parseSteerBehavior,
  parseWorkerTier,
  recommendWorkerTier,
  redactWorkerInspectText,
  SCHEDULE_KEY_RE,
  shortHash,
} from '../state.js'

const execFileAsync = promisify(execFile)

const GIT_PROBE_TIMEOUT_MS = 3000

const GIT_PROBE_MAX_BUFFER = 128 * 1024

async function runGitProbe(cwd, args) {
  try {
    const { stdout } = await execFileAsync('git', args, {
      cwd,
      timeout: GIT_PROBE_TIMEOUT_MS,
      maxBuffer: GIT_PROBE_MAX_BUFFER,
      windowsHide: true,
    })
    return { ok: true, stdout: typeof stdout === 'string' ? stdout.trim() : '' }
  } catch {
    return { ok: false, stdout: '' }
  }
}

export async function probeWorkerGitFact(cwd, baseHeadSha = null, executionTarget = null, opts = null) {
  const registry = resolveDaemonRegistry(opts?.daemonRegistry ?? opts?.ctx)
  const remoteMachineId = typeof opts?.machineId === 'string' && opts.machineId.trim()
    ? opts.machineId.trim()
    : (typeof opts?.targetHost === 'string' && opts.targetHost.trim() && (executionTarget === 'compute_cloud' || executionTarget === 'herdr_ssh')
        ? opts.targetHost.trim()
        : null)
  if (registry && remoteMachineId) {
    return probeRemoteGitFact(registry, {
      machineId: remoteMachineId,
      cwd,
      baseHeadSha,
      baseDirtyFingerprint: opts?.baseDirtyFingerprint ?? null,
      policyEnvelope: opts?.policyEnvelope ?? null,
    })
  }
  if (executionTarget === 'compute_cloud' || executionTarget === 'herdr_ssh') {
    return { available: false, reason: 'remote_host' }
  }
  const cleanCwd = typeof cwd === 'string' ? cwd.trim() : ''
  if (!cleanCwd) return { available: false, reason: 'no_cwd' }
  const inside = await runGitProbe(cleanCwd, ['rev-parse', '--is-inside-work-tree'])
  if (!inside.ok || inside.stdout !== 'true') {
    return { available: false, reason: 'not_git_repo' }
  }
  const [headRes, branchRes, statusRes, upstreamRes] = await Promise.all([
    runGitProbe(cleanCwd, ['rev-parse', 'HEAD']),
    runGitProbe(cleanCwd, ['rev-parse', '--abbrev-ref', 'HEAD']),
    runGitProbe(cleanCwd, ['status', '--porcelain=v1']),
    runGitProbe(cleanCwd, ['rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}']),
  ])
  if (!headRes.ok || !headRes.stdout) {
    return { available: false, reason: 'git_failed' }
  }
  const headSha = headRes.stdout.toLowerCase()
  const branch = branchRes.ok && branchRes.stdout && branchRes.stdout !== 'HEAD' ? branchRes.stdout : null
  const statusLines = statusRes.ok && statusRes.stdout
    ? statusRes.stdout.split(/\r?\n/).filter(Boolean)
    : []
  const dirty = statusLines.length > 0
  const dirtyFiles = statusLines.slice(0, 20)
  const dirtyFingerprint = dirty ? shortHash(statusLines.join('\n')) : null
  const upstream = upstreamRes.ok && upstreamRes.stdout ? upstreamRes.stdout : null
  let aheadCount = null
  let containedInRemote = false
  if (upstream) {
    const aheadRes = await runGitProbe(cleanCwd, ['rev-list', '--count', `${upstream}..HEAD`])
    if (aheadRes.ok && /^\d+$/.test(aheadRes.stdout)) {
      aheadCount = Number(aheadRes.stdout)
    }
  } else {
    const remoteRes = await runGitProbe(cleanCwd, ['branch', '-r', '--contains', 'HEAD'])
    containedInRemote = remoteRes.ok && Boolean(remoteRes.stdout)
  }
  let commitsSinceBase = []
  if (baseHeadSha && /^[0-9a-f]{7,40}$/i.test(baseHeadSha) && headSha !== baseHeadSha.toLowerCase()) {
    const logRes = await runGitProbe(cleanCwd, ['log', '--oneline', '-n', '10', `${baseHeadSha}..HEAD`])
    if (logRes.ok && logRes.stdout) {
      commitsSinceBase = logRes.stdout.split(/\r?\n/).filter(Boolean).slice(0, 10)
    }
  }
  return normalizeGitFact({
    available: true,
    headSha,
    branch,
    upstream,
    dirty,
    dirtyCount: statusLines.length,
    dirtyFiles,
    dirtyFingerprint,
    aheadCount,
    containedInRemote,
    commitsSinceBase,
  })
}

export const WATCH_VALUES = ['inbox', 'notify']

export const SOURCE_KIND = 'chief-of-staff'

export const AUTO_RELAY_SOURCE_KIND = 'chief-of-staff-auto-relay'

export const REPLY_ONLY_SOURCE_KIND = 'chief-of-staff-reply-only'

export const TASK_BOARD_BRIDGE_KEY = Symbol.for('dsh-plugins.task-board.v1')

export const ROLES_BRIDGE_KEY = Symbol.for('dsh-plugins.roles.v1')

export const ARTIFACTS_BRIDGE_KEY = Symbol.for('dsh-plugins.artifacts.v1')

export const EVENT_ROUTER_BRIDGE_KEY = Symbol.for('dsh-plugins.event-router.v1')

export const ACP_WORKBENCH_BRIDGE_KEY = Symbol.for('dsh-plugins.acp-workbench.v1')

export const MAX_DISPATCHED_SESSION_MAP = 400

export const COS_BOARD_WORKER_NOTE_REL_RE = /^chief-of-staff\/desks\/([a-z0-9][a-z0-9_-]{0,47})\/worker-notes\/([A-Za-z0-9][A-Za-z0-9._-]{0,127}\.md)$/

export const COS_BOARD_WIKI_REL_RE = /^chief-of-staff\/desks\/[a-z0-9][a-z0-9_-]{0,47}\/wiki(?:\/|$)/

export const COS_BOARD_WIKI_RO_HINT = 'Desk wiki files are managed by chief-of-staff and read-only via direct file writes. Use the cos_wiki tool to update the desk wiki, or write worker notes under worker-notes/*.md.'

export const COS_TOOLS = new Set([
  'cos_overview',
  'cos_dispatch',
  'cos_steer',
  'cos_shift',
  'cos_wiki',
  'cos_artifact',
  'cos_worker_inspect',
  'cos_desk_send',
  'cos_subscribe',
  'cos_adopt_session',
  'cos_pr_watch',
])

export const MAX_BODY_BYTES = 128 * 1024

export const PROMPT_TIMEOUT_MS = 30_000

export const DEDUPE_LIMIT = 400

export const MAX_SESSION_CACHE = 300

export const DISPATCH_STAGGER_MS = 300

export const ACTIVE_DISPATCH_WINDOW_MS = 120_000

export const NEW_TASK_IDEMPOTENCY_TTL_MS = 60_000

export const NEW_TASK_IDEMPOTENCY_MAX = 200

function normalizeTitleKey(title) {
  return String(title ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
}

export function hashTitleKey(title) {
  return createHash('sha256').update(normalizeTitleKey(title)).digest('hex').slice(0, 24)
}

export function dispatchPaths(raw, { baseCwd = null, fieldName = 'paths' } = {}) {
  if (raw === undefined) return undefined
  const label = cleanOptStr(fieldName, 32) || 'paths'
  if (!Array.isArray(raw) || raw.length > 32) {
    throw new CosHttpError(`${label} must be an array of up to 32 project-relative paths.`, 400, 'invalid_dispatch_paths')
  }
  const resolvedBase = typeof baseCwd === 'string' && baseCwd.trim() ? resolvePath(baseCwd.trim()) : null
  const out = []
  for (let idx = 0; idx < raw.length; idx += 1) {
    const rawPath = raw[idx]
    if (typeof rawPath !== 'string' || !rawPath.trim() || rawPath.length > 256 || /\p{Cc}/u.test(rawPath)) {
      throw new CosHttpError(`${label}[${idx}] must be a non-empty single-line path of at most 256 characters.`, 400, 'invalid_dispatch_paths')
    }
    let entry = rawPath.trim()
    if (resolvedBase && isAbsolute(entry)) {
      const rel = relative(resolvedBase, resolvePath(entry))
      if (rel === '') {
        entry = '.'
      } else if (!isAbsolute(rel) && rel !== '..' && !rel.startsWith(`..${sep}`) && !rel.startsWith('../') && !rel.startsWith('..\\')) {
        entry = rel
      } else {
        throw new CosHttpError(
          `${label}[${idx}] ("${cleanOptStr(entry, 120)}") is outside the project directory; use project-relative paths (e.g. "packages/foo") and put cross-repo or absolute paths in brief.`,
          400,
          'invalid_dispatch_paths',
        )
      }
    }
    if (/^(?:[\\/]|[a-z]:|~)|(?:^|[\\/])\.\.(?:$|[\\/])/i.test(entry)) {
      throw new CosHttpError(
        `${label}[${idx}] ("${cleanOptStr(entry, 120)}") must be a project-relative path (no leading "/", "~", or ".."); put cross-repo or absolute paths in brief.`,
        400,
        'invalid_dispatch_paths',
      )
    }
    const norm = entry.replaceAll('\\', '/').replace(/^\.\//, '') || '.'
    if (norm.length > 256) {
      throw new CosHttpError(`${label}[${idx}] exceeds 256 characters.`, 400, 'invalid_dispatch_paths')
    }
    out.push(norm)
  }
  return [...new Set(out)]
}

export function isSessionNotFoundError(err) {
  if (!err || typeof err !== 'object') return false
  const code = err.code ?? err.error?.code ?? null
  if (code === 'session/not-found' || code === 'SESSION_QUERY_SESSION_NOT_FOUND') return true
  return typeof err.message === 'string' && err.message.includes('session/not-found')
}

export class CosHttpError extends Error {
  constructor(message, status = 400, code = 'bad_request', extra = null) {
    super(message)
    this.status = status
    this.code = code
    this.extra = extra
  }
}

const COS_ACTION_OPS = new Set([
  'dispatch',
  'mark_done',
  'set_stage',
  'steer',
  'shift',
  'run_routine',
  'open_artifact',
  'upsert_schedule',
  'toggle_schedule',
  'upsert_loop',
  'toggle_loop',
  'delete_loop',
  'pr_comment',
  'pr_approve',
  'pr_merge',
  'pr_fix_ci',
])

export const HIGH_RISK_PR_OPS = new Set(['pr_approve', 'pr_merge'])

export const PR_ACTION_OPS = new Set(['pr_comment', 'pr_approve', 'pr_merge', 'pr_fix_ci'])

export const PR_WRITE_ACTION_OPS = new Set(['pr_comment', 'pr_approve', 'pr_merge'])

export const PR_SHA_40_RE = /^[0-9a-f]{40}$/i

const PR_ACCOUNT_RE = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,62}[A-Za-z0-9])?$/

export const PR_MERGE_METHODS = new Set(['squash', 'merge', 'rebase'])

const MAX_ACTION_CARD_ITEMS = 8

const SCHEDULE_TIMING_KINDS = new Set(['after', 'at', 'every', 'daily', 'weekly', 'cron', 'rrule'])

export function deepFreeze(value) {
  if (!value || typeof value !== 'object' || Object.isFrozen(value)) return value
  for (const v of Object.values(value)) deepFreeze(v)
  return Object.freeze(value)
}

export function toJsonClean(value) {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return value
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (Array.isArray(value)) return value.map(item => toJsonClean(item === undefined ? null : item))
  if (typeof value === 'object') {
    const out = {}
    for (const [k, v] of Object.entries(value)) {
      if (v !== undefined) out[k] = toJsonClean(v)
    }
    return out
  }
  return null
}

export function cleanOptStr(value, maxLen = 240) {
  if (typeof value !== 'string') return ''
  const trimmed = value.trim()
  return trimmed ? trimmed.slice(0, maxLen) : ''
}

export function parseScheduleTimingInput(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'timing must be an object' }
  }
  const kind = cleanOptStr(raw.kind, 24)
  if (!SCHEDULE_TIMING_KINDS.has(kind)) {
    return { ok: false, error: `unsupported timing kind "${kind}"` }
  }
  if (kind === 'cron') {
    const cron = raw.cron && typeof raw.cron === 'object' ? raw.cron : null
    const expression = cleanOptStr(cron?.expression, 120)
    const timeZone = cleanOptStr(cron?.time_zone ?? cron?.timeZone, 64)
    if (!expression) return { ok: false, error: 'cron timing requires cron.expression' }
    return { ok: true, timing: { kind: 'cron', cron: { expression, ...(timeZone ? { time_zone: timeZone } : {}) } } }
  }
  if (kind === 'every') {
    const secs = typeof raw.every_seconds === 'number' ? raw.every_seconds : Number.NaN
    if (!Number.isInteger(secs) || secs < 1) return { ok: false, error: 'every timing requires positive integer every_seconds' }
    return { ok: true, timing: { kind: 'every', every_seconds: secs } }
  }
  if (kind === 'after') {
    const secs = typeof raw.after_seconds === 'number' ? raw.after_seconds : Number.NaN
    if (!Number.isInteger(secs) || secs < 1) return { ok: false, error: 'after timing requires positive integer after_seconds' }
    return { ok: true, timing: { kind: 'after', after_seconds: secs } }
  }
  if (kind === 'daily') {
    const daily = raw.daily && typeof raw.daily === 'object' ? raw.daily : null
    const time = cleanOptStr(daily?.time, 32)
    const timeZone = cleanOptStr(daily?.time_zone ?? daily?.timeZone, 64)
    if (!time) return { ok: false, error: 'daily timing requires daily.time' }
    return { ok: true, timing: { kind: 'daily', daily: { time, ...(timeZone ? { time_zone: timeZone } : {}) } } }
  }
  if (kind === 'weekly') {
    const weekly = raw.weekly && typeof raw.weekly === 'object' ? raw.weekly : null
    const time = cleanOptStr(weekly?.time, 32)
    const timeZone = cleanOptStr(weekly?.time_zone ?? weekly?.timeZone, 64)
    const days = Array.isArray(weekly?.days) ? weekly.days.filter(d => typeof d === 'string' && d.trim()).map(d => d.trim()) : []
    if (!time || days.length === 0) return { ok: false, error: 'weekly timing requires weekly.days and weekly.time' }
    return { ok: true, timing: { kind: 'weekly', weekly: { days, time, ...(timeZone ? { time_zone: timeZone } : {}) } } }
  }
  if (kind === 'at') {
    if (typeof raw.at === 'string' && raw.at.trim()) {
      return { ok: true, timing: { kind: 'at', at: raw.at.trim().slice(0, 64) } }
    }
    if (raw.at && typeof raw.at === 'object' && !Array.isArray(raw.at)) {
      const date = cleanOptStr(raw.at.date, 32)
      const time = cleanOptStr(raw.at.time, 32)
      const timeZone = cleanOptStr(raw.at.time_zone ?? raw.at.timeZone, 64)
      if (!date || !time) return { ok: false, error: 'at object timing requires at.date and at.time' }
      return { ok: true, timing: { kind: 'at', at: { date, time, ...(timeZone ? { time_zone: timeZone } : {}) } } }
    }
    return { ok: false, error: 'at timing requires an ISO string or { date, time, time_zone }' }
  }
  const rrule = cleanOptStr(raw.rrule, 240)
  if (!rrule) return { ok: false, error: 'rrule timing requires rrule string' }
  return { ok: true, timing: { kind: 'rrule', rrule } }
}

export function summarizeScheduleTiming(item) {
  if (!item || typeof item !== 'object') return null
  const kind = typeof item.kind === 'string' ? item.kind : null
  if (!kind) return null
  if (kind === 'cron') {
    return { kind, expression: item.expression ?? null, timeZone: item.timeZone ?? null }
  }
  if (kind === 'daily') {
    return { kind, time: item.time ?? null, timeZone: item.timeZone ?? null }
  }
  if (kind === 'weekly') {
    return { kind, days: Array.isArray(item.days) ? item.days : [], time: item.time ?? null, timeZone: item.timeZone ?? null }
  }
  if (kind === 'every') {
    return { kind, everySeconds: item.everySeconds ?? null }
  }
  if (kind === 'after') {
    return { kind, afterSeconds: item.afterSeconds ?? null }
  }
  if (kind === 'rrule') {
    return { kind, rrule: item.rrule ?? null }
  }
  return { kind }
}

export function parseDispatchDefaultsInput(raw, existing = null) {
  if (raw === undefined) return undefined
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new CosHttpError('dispatchDefaults must be a plain object', 400, 'invalid_dispatch_defaults')
  }
  const base = existing ? normalizeDispatchDefaults(existing) : normalizeDispatchDefaults({})
  const merged = { ...base }
  if (raw.watch !== undefined) {
    if (!WATCH_VALUES.includes(raw.watch)) {
      throw new CosHttpError('dispatchDefaults.watch must be inbox or notify', 400, 'invalid_dispatch_defaults')
    }
    merged.watch = raw.watch
  }
  if (raw.useWorktree !== undefined) {
    if (typeof raw.useWorktree !== 'boolean') {
      throw new CosHttpError('dispatchDefaults.useWorktree must be a boolean', 400, 'invalid_dispatch_defaults')
    }
    merged.useWorktree = raw.useWorktree
  }
  if (raw.branchPrefix !== undefined) {
    if (raw.branchPrefix === null || raw.branchPrefix === '') {
      merged.branchPrefix = null
    } else if (typeof raw.branchPrefix !== 'string') {
      throw new CosHttpError('dispatchDefaults.branchPrefix must be a string or null', 400, 'invalid_dispatch_defaults')
    } else {
      const candidate = normalizeDispatchDefaults({ branchPrefix: raw.branchPrefix }).branchPrefix
      if (!candidate) {
        throw new CosHttpError('dispatchDefaults.branchPrefix contains invalid branch characters', 400, 'invalid_dispatch_defaults')
      }
      merged.branchPrefix = candidate
    }
  }
  if (raw.baseRef !== undefined) {
    if (raw.baseRef === null || raw.baseRef === '') {
      merged.baseRef = null
    } else if (typeof raw.baseRef !== 'string') {
      throw new CosHttpError('dispatchDefaults.baseRef must be a string or null', 400, 'invalid_dispatch_defaults')
    } else {
      const candidate = normalizeDispatchDefaults({ baseRef: raw.baseRef }).baseRef
      if (!candidate) {
        throw new CosHttpError('dispatchDefaults.baseRef contains invalid git ref characters', 400, 'invalid_dispatch_defaults')
      }
      merged.baseRef = candidate
    }
  }
  if (raw.maxConcurrentWorkers !== undefined) {
    if (raw.maxConcurrentWorkers === null || raw.maxConcurrentWorkers === '') {
      merged.maxConcurrentWorkers = null
    } else {
      const n = typeof raw.maxConcurrentWorkers === 'boolean' ? Number.NaN : Number(raw.maxConcurrentWorkers)
      if (!Number.isInteger(n) || n < 1 || n > MAX_CONCURRENT_WORKERS_CAP) {
        throw new CosHttpError(
          `dispatchDefaults.maxConcurrentWorkers must be an integer between 1 and ${MAX_CONCURRENT_WORKERS_CAP}`,
          400,
          'invalid_dispatch_defaults',
        )
      }
      merged.maxConcurrentWorkers = n
    }
  }
  if (raw.maxDispatchesPerRun !== undefined) {
    if (raw.maxDispatchesPerRun === null || raw.maxDispatchesPerRun === '') {
      merged.maxDispatchesPerRun = null
    } else {
      const n = typeof raw.maxDispatchesPerRun === 'boolean' ? Number.NaN : Number(raw.maxDispatchesPerRun)
      if (!Number.isInteger(n) || n < 1 || n > MAX_DISPATCHES_PER_RUN_CAP) {
        throw new CosHttpError(
          `dispatchDefaults.maxDispatchesPerRun must be an integer between 1 and ${MAX_DISPATCHES_PER_RUN_CAP}`,
          400,
          'invalid_dispatch_defaults',
        )
      }
      merged.maxDispatchesPerRun = n
    }
  }
  if (raw.executionTarget !== undefined) {
    if (raw.executionTarget === null || raw.executionTarget === '') {
      delete merged.executionTarget
    } else if (typeof raw.executionTarget !== 'string' || !EXECUTION_TARGET_VALUES.includes(raw.executionTarget.trim())) {
      throw new CosHttpError(
        `dispatchDefaults.executionTarget must be one of ${EXECUTION_TARGET_VALUES.join(', ')}`,
        400,
        'invalid_dispatch_defaults',
      )
    } else {
      merged.executionTarget = raw.executionTarget.trim()
    }
  }
  if (raw.targetHost !== undefined) {
    if (raw.targetHost === null || raw.targetHost === '') {
      delete merged.targetHost
    } else if (typeof raw.targetHost !== 'string') {
      throw new CosHttpError('dispatchDefaults.targetHost must be a string or null', 400, 'invalid_dispatch_defaults')
    } else {
      merged.targetHost = raw.targetHost.trim().slice(0, 120)
    }
  }
  if (raw.defaultEngine !== undefined) {
    if (raw.defaultEngine === null || raw.defaultEngine === '') {
      merged.defaultEngine = null
    } else if (typeof raw.defaultEngine !== 'string') {
      throw new CosHttpError('dispatchDefaults.defaultEngine must be a string or null', 400, 'invalid_dispatch_defaults')
    } else {
      const clean = normalizeEngineRef(raw.defaultEngine)
      if (!clean) {
        throw new CosHttpError('dispatchDefaults.defaultEngine must be a non-empty string or null', 400, 'invalid_dispatch_defaults')
      }
      merged.defaultEngine = clean
    }
  }
  if (raw.defaultAcpModeId !== undefined) {
    if (raw.defaultAcpModeId === null || raw.defaultAcpModeId === '') {
      merged.defaultAcpModeId = null
    } else if (typeof raw.defaultAcpModeId !== 'string') {
      throw new CosHttpError('dispatchDefaults.defaultAcpModeId must be a string or null', 400, 'invalid_dispatch_defaults')
    } else {
      const clean = normalizeAcpModeId(raw.defaultAcpModeId)
      if (!clean) {
        throw new CosHttpError('dispatchDefaults.defaultAcpModeId must be a non-empty string or null', 400, 'invalid_dispatch_defaults')
      }
      merged.defaultAcpModeId = clean
    }
  }
  if (raw.acpFallbackPolicy !== undefined) {
    if (raw.acpFallbackPolicy === null || raw.acpFallbackPolicy === '') {
      merged.acpFallbackPolicy = 'reject'
    } else if (typeof raw.acpFallbackPolicy !== 'string' || !ACP_FALLBACK_POLICIES.includes(raw.acpFallbackPolicy.trim())) {
      throw new CosHttpError(
        `dispatchDefaults.acpFallbackPolicy must be one of ${ACP_FALLBACK_POLICIES.join(', ')}`,
        400,
        'invalid_dispatch_defaults',
      )
    } else {
      merged.acpFallbackPolicy = raw.acpFallbackPolicy.trim()
    }
  }
  if (raw.allowAcpBypass !== undefined) {
    if (typeof raw.allowAcpBypass !== 'boolean') {
      throw new CosHttpError('dispatchDefaults.allowAcpBypass must be a boolean', 400, 'invalid_dispatch_defaults')
    }
    merged.allowAcpBypass = raw.allowAcpBypass
  }
  if (raw.autoDonePolicy !== undefined) {
    if (raw.autoDonePolicy === null || raw.autoDonePolicy === '') {
      merged.autoDonePolicy = 'auto'
    } else if (typeof raw.autoDonePolicy !== 'string' || !AUTO_DONE_POLICIES.includes(raw.autoDonePolicy.trim())) {
      throw new CosHttpError(
        `dispatchDefaults.autoDonePolicy must be one of ${AUTO_DONE_POLICIES.join(', ')}`,
        400,
        'invalid_dispatch_defaults',
      )
    } else {
      merged.autoDonePolicy = raw.autoDonePolicy.trim()
    }
  }
  if (raw.comboGrantPolicy !== undefined) {
    if (raw.comboGrantPolicy === null || raw.comboGrantPolicy === '') {
      merged.comboGrantPolicy = 'owner_turn_explicit'
    } else if (typeof raw.comboGrantPolicy !== 'string' || !COMBO_GRANT_POLICIES.includes(raw.comboGrantPolicy.trim())) {
      throw new CosHttpError(
        `dispatchDefaults.comboGrantPolicy must be one of ${COMBO_GRANT_POLICIES.join(', ')}`,
        400,
        'invalid_dispatch_defaults',
      )
    } else {
      merged.comboGrantPolicy = raw.comboGrantPolicy.trim()
    }
  }
  return normalizeDispatchDefaults(merged)
}

export function parseAutoShiftInput(raw, existing = null) {
  if (raw === undefined) return undefined
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new CosHttpError('autoShift must be a plain object', 400, 'invalid_auto_shift')
  }
  const base = existing ? normalizeAutoShift(existing) : normalizeAutoShift({})
  const merged = { ...base }
  if (raw.enabled !== undefined) {
    if (typeof raw.enabled !== 'boolean') {
      throw new CosHttpError('autoShift.enabled must be a boolean', 400, 'invalid_auto_shift')
    }
    merged.enabled = raw.enabled
  }
  if (raw.maxLoopRuns !== undefined) {
    if (raw.maxLoopRuns === null || raw.maxLoopRuns === '') {
      merged.maxLoopRuns = null
    } else {
      const n = typeof raw.maxLoopRuns === 'boolean' ? Number.NaN : Number(raw.maxLoopRuns)
      if (!Number.isInteger(n) || n < 1 || n > LOOP_SHIFT_MAX_RUNS_CAP) {
        throw new CosHttpError(
          `autoShift.maxLoopRuns must be an integer between 1 and ${LOOP_SHIFT_MAX_RUNS_CAP}`,
          400,
          'invalid_auto_shift',
        )
      }
      merged.maxLoopRuns = n
    }
  }
  if (raw.maxSessionEvents !== undefined) {
    if (raw.maxSessionEvents === null || raw.maxSessionEvents === '') {
      merged.maxSessionEvents = null
    } else {
      const n = typeof raw.maxSessionEvents === 'boolean' ? Number.NaN : Number(raw.maxSessionEvents)
      if (!Number.isInteger(n) || n < LOOP_SHIFT_MIN_EVENTS || n > LOOP_SHIFT_MAX_EVENTS_CAP) {
        throw new CosHttpError(
          `autoShift.maxSessionEvents must be an integer between ${LOOP_SHIFT_MIN_EVENTS} and ${LOOP_SHIFT_MAX_EVENTS_CAP}`,
          400,
          'invalid_auto_shift',
        )
      }
      merged.maxSessionEvents = n
    }
  }
  return normalizeAutoShift(merged)
}

export function parseLoopAllowedProjectsStrict(raw) {
  if (!Array.isArray(raw)) {
    throw new CosHttpError('allowedProjects must be an array of project keys, ids, or names', 400, 'invalid_allowed_projects')
  }
  for (const item of raw) {
    if (typeof item !== 'string') {
      throw new CosHttpError('allowedProjects entries must be non-empty strings', 400, 'invalid_allowed_projects')
    }
    if (item.trim() === '*') {
      throw new CosHttpError('Wildcard "*" is prohibited in loop allowedProjects', 400, 'invalid_allowed_projects')
    }
  }
  return normalizeLoopAllowedProjects(raw)
}

export function parseLoopAllowedEnginesStrict(raw) {
  if (!Array.isArray(raw)) {
    throw new CosHttpError('allowedEngines must be an array of engine ids or routes', 400, 'invalid_allowed_engines')
  }
  for (const item of raw) {
    if (typeof item !== 'string' || !item.trim()) {
      throw new CosHttpError('allowedEngines entries must be non-empty strings', 400, 'invalid_allowed_engines')
    }
    if (item.trim() === '*') {
      throw new CosHttpError('Wildcard "*" is prohibited in loop allowedEngines', 400, 'invalid_allowed_engines')
    }
  }
  return normalizeLoopAllowedEngines(raw)
}

export function parseCosActionDetails(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { success: false, error: new Error('details must be a plain object') }
  }
  let deskId
  if (raw.deskId !== undefined) {
    deskId = cleanOptStr(raw.deskId, 64)
    if (!deskId) return { success: false, error: new Error('deskId must be a non-empty string') }
  }
  if (!Array.isArray(raw.actions) || raw.actions.length < 1 || raw.actions.length > MAX_ACTION_CARD_ITEMS) {
    return { success: false, error: new Error(`actions must have 1 to ${MAX_ACTION_CARD_ITEMS} items`) }
  }
  const seenIds = new Set()
  const actions = []
  for (const item of raw.actions) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { success: false, error: new Error('each action item must be an object') }
    }
    const id = cleanOptStr(item.id, 64)
    if (!id || id === '__proto__' || seenIds.has(id)) {
      return { success: false, error: new Error('each action item requires a unique non-empty id') }
    }
    seenIds.add(id)
    const op = cleanOptStr(item.op, 32)
    if (!COS_ACTION_OPS.has(op)) {
      return { success: false, error: new Error(`unsupported action op "${op}"`) }
    }
    const label = cleanOptStr(item.label, 120)
    const reason = cleanOptStr(item.reason, 180)
    const group = cleanOptStr(item.group, 48)
    const watch = op === 'dispatch' || op === 'run_routine' ? item.watch : undefined
    if (watch !== undefined && !WATCH_VALUES.includes(watch)) {
      return { success: false, error: new Error('watch must be inbox or notify') }
    }
    const base = {
      id,
      op,
      ...(watch ? { watch } : {}),
      ...(label ? { label } : {}),
      ...(typeof item.recommended === 'boolean' ? { recommended: item.recommended } : {}),
      ...(reason ? { reason } : {}),
      ...(group ? { group } : {}),
    }
    if (op === 'dispatch') {
      const taskId = cleanOptStr(item.taskId, 128)
      const identifier = cleanOptStr(item.identifier, 64)
      const title = cleanOptStr(item.title, 200)
      if (!taskId && !identifier && !title) {
        return { success: false, error: new Error('dispatch requires taskId, identifier, or title') }
      }
      const description = cleanOptStr(item.description, 4000)
      const projectId = cleanOptStr(item.projectId ?? item.project, 128)
      if (typeof item.cwd === 'string' && /[\r\n\0]/.test(item.cwd)) {
        return { success: false, error: new Error('dispatch cwd must be a single-line path') }
      }
      const cwd = cleanOptStr(item.cwd, 512)
      const brief = cleanOptStr(item.brief ?? item.prompt, 4000)
      const priority = cleanOptStr(item.priority, 16)
      const branchName = cleanOptStr(item.branchName, 128)
      const baseRef = cleanOptStr(item.baseRef, 128)
      const idempotencyKey = cleanOptStr(item.idempotencyKey, 160)
      if (item.idempotencyKey !== undefined && (!idempotencyKey || item.idempotencyKey.trim().length > 160)) {
        return { success: false, error: new Error('dispatch idempotencyKey must be a non-empty string of up to 160 characters') }
      }
      let skills
      if (item.skills !== undefined) {
        const parsedSkills = parseDispatchSkills(item.skills)
        if (!parsedSkills.ok) {
          return { success: false, error: new Error(parsedSkills.error) }
        }
        skills = parsedSkills.skills
      }
      const parsedTier = parseWorkerTier(item.workerTier)
      if (!parsedTier.ok) {
        return { success: false, error: new Error(parsedTier.error) }
      }
      const workerTier = parsedTier.workerTier
      const engine = item.engine !== undefined && item.engine !== null && item.engine !== ''
        ? normalizeEngineRef(item.engine)
        : ''
      if (item.engine !== undefined && item.engine !== null && item.engine !== '' && (!engine || String(item.engine).trim().length > MAX_ENGINE_LEN)) {
        return { success: false, error: new Error(`dispatch engine must be a non-empty string of up to ${MAX_ENGINE_LEN} characters`) }
      }
      const acpModeId = item.acpModeId !== undefined && item.acpModeId !== null && item.acpModeId !== ''
        ? normalizeAcpModeId(item.acpModeId)
        : ''
      if (item.acpModeId !== undefined && item.acpModeId !== null && item.acpModeId !== '' && (!acpModeId || String(item.acpModeId).trim().length > MAX_ACP_MODE_LEN)) {
        return { success: false, error: new Error(`dispatch acpModeId must be a non-empty string of up to ${MAX_ACP_MODE_LEN} characters`) }
      }
      const roleId = cleanOptStr(item.roleId, 128)
      if (item.roleId !== undefined && !roleId) {
        return { success: false, error: new Error('dispatch roleId must be a non-empty string') }
      }
      let readPaths, writePaths
      try {
        readPaths = dispatchPaths(item.readPaths)
        writePaths = dispatchPaths(item.writePaths)
      } catch (error) {
        return { success: false, error }
      }
      let modelSelection
      if (item.modelSelection !== undefined && item.modelSelection !== null) {
        const normModel = normalizeModelSelection(item.modelSelection)
        if (!normModel) {
          return { success: false, error: new Error('dispatch modelSelection must include a non-empty provider and model') }
        }
        modelSelection = normModel
      }
      const parsedGrant = parseDispatchGrantTier(item.grantTier)
      if (!parsedGrant.ok) {
        return { success: false, error: new Error(parsedGrant.error) }
      }
      const grantTier = parsedGrant.grantTier
      const allowedBranch = cleanOptStr(item.allowedBranch, 128)
      const grantReason = cleanOptStr(item.grantReason, 320)
      const autoDonePolicy = item.autoDonePolicy !== undefined && item.autoDonePolicy !== null && item.autoDonePolicy !== ''
        ? cleanOptStr(item.autoDonePolicy, 32)
        : ''
      if (autoDonePolicy && !AUTO_DONE_POLICIES.includes(autoDonePolicy)) {
        return { success: false, error: new Error(`dispatch autoDonePolicy must be one of ${AUTO_DONE_POLICIES.join(', ')}`) }
      }
      const dispatch = {
        ...base,
        ...(taskId ? { taskId } : {}),
        ...(identifier ? { identifier } : {}),
        ...(title ? { title } : {}),
        ...(description ? { description } : {}),
        ...(projectId ? { projectId } : {}),
        ...(cwd ? { cwd } : {}),
        ...(brief ? { brief } : {}),
        ...(priority ? { priority } : {}),
        ...(typeof item.useWorktree === 'boolean' ? { useWorktree: item.useWorktree } : {}),
        ...(item.force === true ? { force: true } : {}),
        ...(item.allowDuplicate === true ? { allowDuplicate: true } : {}),
        ...(branchName ? { branchName } : {}),
        ...(baseRef ? { baseRef } : {}),
        ...(idempotencyKey ? { idempotencyKey } : {}),
        ...(skills !== undefined ? { skills } : {}),
        ...(workerTier ? { workerTier } : {}),
        ...(engine ? { engine } : {}),
        ...(acpModeId ? { acpModeId } : {}),
        ...(modelSelection ? { modelSelection } : {}),
        ...(roleId ? { roleId } : {}),
        ...(readPaths ? { readPaths } : {}),
        ...(writePaths ? { writePaths } : {}),
        ...(grantTier ? { grantTier } : {}),
        ...(allowedBranch ? { allowedBranch } : {}),
        ...(grantReason ? { grantReason } : {}),
        ...(autoDonePolicy ? { autoDonePolicy } : {}),
        ...(typeof item.allowCardReceipt === 'boolean' ? { allowCardReceipt: item.allowCardReceipt } : {}),
        ...(item.allowServiceRestart === true ? { allowServiceRestart: true } : {}),
      }
      actions.push({ ...dispatch, ...recommendWorkerTier(dispatch) })
    } else if (op === 'mark_done') {
      const taskId = cleanOptStr(item.taskId, 128)
      const identifier = cleanOptStr(item.identifier, 64)
      if (!taskId && !identifier) {
        return { success: false, error: new Error('mark_done requires taskId or identifier') }
      }
      actions.push({
        ...base,
        ...(taskId ? { taskId } : {}),
        ...(identifier ? { identifier } : {}),
      })
    } else if (op === 'set_stage') {
      const taskId = cleanOptStr(item.taskId, 128)
      const identifier = cleanOptStr(item.identifier, 64)
      const statusId = cleanOptStr(item.statusId, 128)
      const stage = cleanOptStr(item.stage, 64)
      if ((!taskId && !identifier) || (!statusId && !stage)) {
        return { success: false, error: new Error('set_stage requires taskId/identifier and statusId/stage') }
      }
      actions.push({
        ...base,
        ...(taskId ? { taskId } : {}),
        ...(identifier ? { identifier } : {}),
        ...(statusId ? { statusId } : {}),
        ...(stage ? { stage } : {}),
      })
    } else if (op === 'steer') {
      const sessionId = cleanOptStr(item.sessionId, 128)
      const taskId = cleanOptStr(item.taskId, 128)
      const identifier = cleanOptStr(item.identifier, 64)
      const parsedBehavior = parseSteerBehavior(item.behavior)
      if (!parsedBehavior.ok) {
        return { success: false, error: new Error(parsedBehavior.error) }
      }
      const behavior = parsedBehavior.behavior
      const message = cleanOptStr(item.message, 2000)
      if (!sessionId && !taskId && !identifier) {
        return { success: false, error: new Error('steer requires sessionId or taskId/identifier') }
      }
      if (behavior !== 'interrupt' && !message) {
        return { success: false, error: new Error('steer requires message unless behavior is "interrupt"') }
      }
      actions.push({
        ...base,
        ...(sessionId ? { sessionId } : {}),
        ...(taskId ? { taskId } : {}),
        ...(identifier ? { identifier } : {}),
        ...(message ? { message } : {}),
        ...(behavior !== 'followup' ? { behavior } : {}),
      })
    } else if (op === 'shift') {
      const handoffNote = cleanOptStr(item.handoffNote, 400)
      const modelSelection = normalizeModelSelection(item.modelSelection)
      actions.push({
        ...base,
        ...(handoffNote ? { handoffNote } : {}),
        ...(modelSelection ? { modelSelection } : {}),
      })
    } else if (op === 'run_routine') {
      const routineId = cleanOptStr(item.routineId, 128)
      if (!routineId) {
        return { success: false, error: new Error('run_routine requires routineId') }
      }
      if (item.autoStart !== undefined && typeof item.autoStart !== 'boolean') {
        return { success: false, error: new Error('run_routine autoStart must be boolean') }
      }
      actions.push({ ...base, routineId, ...(item.autoStart === true ? { autoStart: true } : {}) })
    } else if (op === 'open_artifact') {
      if (!isArtifactId(item.artifactId)) {
        return { success: false, error: new Error('open_artifact requires a bare artifactId') }
      }
      actions.push({ ...base, artifactId: item.artifactId })
    } else if (op === 'upsert_schedule') {
      const scheduleId = cleanOptStr(item.scheduleId, 128)
      const key = cleanOptStr(item.key ?? item.scheduleKey, 64)
      if (key && !SCHEDULE_KEY_RE.test(key)) {
        return { success: false, error: new Error('upsert_schedule key must match ^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$') }
      }
      const title = cleanOptStr(item.title, 120)
      const prompt = cleanOptStr(item.prompt, 4000)
      const cron = cleanOptStr(item.cron, 120)
      const timeZone = cleanOptStr(item.timeZone ?? item.time_zone, 64)
      let timing
      if (item.timing !== undefined) {
        const parsedTiming = parseScheduleTimingInput(item.timing)
        if (!parsedTiming.ok) {
          return { success: false, error: new Error(parsedTiming.error) }
        }
        timing = parsedTiming.timing
      }
      if (!scheduleId && !key && (!title || !prompt || (!cron && !timing))) {
        return { success: false, error: new Error('upsert_schedule requires scheduleId/key or title + prompt + cron/timing') }
      }
      actions.push({
        ...base,
        ...(scheduleId ? { scheduleId } : {}),
        ...(key ? { key } : {}),
        ...(title ? { title } : {}),
        ...(prompt ? { prompt } : {}),
        ...(cron ? { cron } : {}),
        ...(timeZone ? { timeZone } : {}),
        ...(timing ? { timing } : {}),
        ...(typeof item.active === 'boolean' ? { active: item.active } : {}),
      })
    } else if (op === 'toggle_schedule') {
      const scheduleId = cleanOptStr(item.scheduleId, 128)
      const key = cleanOptStr(item.key ?? item.scheduleKey, 64)
      if (!scheduleId && !key) {
        return { success: false, error: new Error('toggle_schedule requires scheduleId or key') }
      }
      const active = typeof item.active === 'boolean'
        ? item.active
        : (typeof item.paused === 'boolean' ? !item.paused : undefined)
      actions.push({
        ...base,
        ...(scheduleId ? { scheduleId } : {}),
        ...(key ? { key } : {}),
        ...(active !== undefined ? { active } : {}),
      })
    } else if (op === 'upsert_loop') {
      const loopId = cleanOptStr(item.loopId ?? item.id, 48)
      const explicitLoopId = cleanOptStr(item.loopId, 48)
      if (explicitLoopId && !LOOP_ID_RE.test(explicitLoopId)) {
        return { success: false, error: new Error('upsert_loop loopId must match ^[a-z0-9][a-z0-9_-]{0,47}$') }
      }
      const loopName = cleanOptStr(item.name ?? item.title, 80)
      const cron = cleanOptStr(item.cron, 120)
      const timeZone = cleanOptStr(item.timeZone ?? item.time_zone, 64)
      let timing
      if (item.timing !== undefined) {
        const parsedTiming = parseScheduleTimingInput(item.timing)
        if (!parsedTiming.ok) {
          return { success: false, error: new Error(parsedTiming.error) }
        }
        timing = parsedTiming.timing
      }
      const mode = item.mode !== undefined ? cleanOptStr(item.mode, 32) : ''
      if (mode && !LOOP_MODES.includes(mode)) {
        return { success: false, error: new Error(`upsert_loop mode must be one of ${LOOP_MODES.join(', ')}`) }
      }
      let allowedProjects
      if (item.allowedProjects !== undefined) {
        if (!Array.isArray(item.allowedProjects) || item.allowedProjects.some(p => typeof p !== 'string' || p.trim() === '*')) {
          return { success: false, error: new Error('upsert_loop allowedProjects must be an array of explicit project refs (no "*")') }
        }
        allowedProjects = normalizeLoopAllowedProjects(item.allowedProjects)
      }
      let allowedEngines
      if (item.allowedEngines !== undefined) {
        if (!Array.isArray(item.allowedEngines) || item.allowedEngines.some(e => typeof e !== 'string' || !e.trim() || e.trim() === '*')) {
          return { success: false, error: new Error('upsert_loop allowedEngines must be an array of explicit engine refs (no "*")') }
        }
        allowedEngines = normalizeLoopAllowedEngines(item.allowedEngines)
      }
      if (mode === 'autonomy_l2' && (!allowedProjects || allowedProjects.length === 0) && !explicitLoopId) {
        return { success: false, error: new Error('autonomy_l2 loop requires non-empty allowedProjects') }
      }
      let maxDispatchesPerRun
      if (item.maxDispatchesPerRun !== undefined) {
        const n = typeof item.maxDispatchesPerRun === 'boolean' ? Number.NaN : Number(item.maxDispatchesPerRun)
        if (!Number.isInteger(n) || n < 1 || n > LOOP_MAX_DISPATCHES_CAP) {
          return { success: false, error: new Error(`maxDispatchesPerRun must be 1..${LOOP_MAX_DISPATCHES_CAP}`) }
        }
        maxDispatchesPerRun = n
      }
      let autoShiftAfterRuns
      if (item.autoShiftAfterRuns !== undefined && item.autoShiftAfterRuns !== null && item.autoShiftAfterRuns !== '') {
        const n = typeof item.autoShiftAfterRuns === 'boolean' ? Number.NaN : Number(item.autoShiftAfterRuns)
        if (!Number.isInteger(n) || n < 1 || n > LOOP_SHIFT_MAX_RUNS_CAP) {
          return { success: false, error: new Error(`autoShiftAfterRuns must be 1..${LOOP_SHIFT_MAX_RUNS_CAP}`) }
        }
        autoShiftAfterRuns = n
      } else if (item.autoShiftAfterRuns === null) {
        autoShiftAfterRuns = null
      }
      let autoShiftAfterEvents
      if (item.autoShiftAfterEvents !== undefined && item.autoShiftAfterEvents !== null && item.autoShiftAfterEvents !== '') {
        const n = typeof item.autoShiftAfterEvents === 'boolean' ? Number.NaN : Number(item.autoShiftAfterEvents)
        if (!Number.isInteger(n) || n < LOOP_SHIFT_MIN_EVENTS || n > LOOP_SHIFT_MAX_EVENTS_CAP) {
          return { success: false, error: new Error(`autoShiftAfterEvents must be ${LOOP_SHIFT_MIN_EVENTS}..${LOOP_SHIFT_MAX_EVENTS_CAP}`) }
        }
        autoShiftAfterEvents = n
      } else if (item.autoShiftAfterEvents === null) {
        autoShiftAfterEvents = null
      }
      const playbookContent = typeof item.playbookContent === 'string'
        ? item.playbookContent.slice(0, MAX_LOOP_PLAYBOOK_CHARS)
        : undefined
      if (!explicitLoopId && (!loopName || (!cron && !timing))) {
        return { success: false, error: new Error('upsert_loop requires loopId or name + cron/timing') }
      }
      actions.push({
        ...base,
        ...(explicitLoopId ? { loopId: explicitLoopId } : (loopId && LOOP_ID_RE.test(loopId) && !loopName ? { loopId } : {})),
        ...(loopName ? { name: loopName } : {}),
        ...(cron ? { cron } : {}),
        ...(timeZone ? { timeZone } : {}),
        ...(timing ? { timing } : {}),
        ...(mode ? { mode } : {}),
        ...(allowedProjects !== undefined ? { allowedProjects } : {}),
        ...(allowedEngines !== undefined ? { allowedEngines } : {}),
        ...(maxDispatchesPerRun !== undefined ? { maxDispatchesPerRun } : {}),
        ...(typeof item.requireWorktree === 'boolean' ? { requireWorktree: item.requireWorktree } : {}),
        ...(typeof item.enabled === 'boolean' ? { enabled: item.enabled } : {}),
        ...(autoShiftAfterRuns !== undefined ? { autoShiftAfterRuns } : {}),
        ...(autoShiftAfterEvents !== undefined ? { autoShiftAfterEvents } : {}),
        ...(playbookContent !== undefined ? { playbookContent } : {}),
      })
    } else if (op === 'toggle_loop') {
      const loopId = cleanOptStr(item.loopId ?? item.key, 48)
      if (!loopId || !LOOP_ID_RE.test(loopId)) {
        return { success: false, error: new Error('toggle_loop requires a valid loopId') }
      }
      const enabled = typeof item.enabled === 'boolean'
        ? item.enabled
        : (typeof item.active === 'boolean' ? item.active : (typeof item.paused === 'boolean' ? !item.paused : undefined))
      actions.push({
        ...base,
        loopId,
        ...(enabled !== undefined ? { enabled } : {}),
      })
    } else if (op === 'delete_loop') {
      const loopId = cleanOptStr(item.loopId ?? item.key, 48)
      if (!loopId || !LOOP_ID_RE.test(loopId)) {
        return { success: false, error: new Error('delete_loop requires a valid loopId') }
      }
      actions.push({ ...base, loopId })
    } else if (op === 'pr_comment' || op === 'pr_approve' || op === 'pr_merge' || op === 'pr_fix_ci') {
      const parsedTarget = parsePrTargetInput({
        host: item.host,
        repo: item.repo,
        number: item.number,
        url: item.url,
      })
      if (!parsedTarget) {
        return { success: false, error: new Error(`${op} requires valid repo ("owner/repo") and positive integer number`) }
      }
      const expectedAccount = cleanOptStr(item.expectedAccount, 64).replace(/^@+/, '')
      if (item.expectedAccount !== undefined && item.expectedAccount !== '' && !PR_ACCOUNT_RE.test(expectedAccount)) {
        return { success: false, error: new Error(`${op} expectedAccount must be a valid GitHub login`) }
      }
      const rawSha = cleanOptStr(item.expectedHeadSha, 64)
      if (op === 'pr_approve' || op === 'pr_merge') {
        if (!PR_SHA_40_RE.test(rawSha)) {
          return { success: false, error: new Error(`${op} requires a 40-character expectedHeadSha`) }
        }
      } else if (rawSha && !PR_SHA_40_RE.test(rawSha)) {
        return { success: false, error: new Error(`${op} expectedHeadSha must be a 40-character commit SHA`) }
      }
      if (op === 'pr_comment') {
        const body = typeof item.body === 'string' ? item.body.trim() : ''
        if (!body || body.length > 8000) {
          return { success: false, error: new Error('pr_comment requires a non-empty body (up to 8000 characters)') }
        }
        actions.push({
          ...base,
          host: parsedTarget.host,
          repo: parsedTarget.repo,
          number: parsedTarget.number,
          body,
          ...(expectedAccount ? { expectedAccount } : {}),
          ...(rawSha ? { expectedHeadSha: rawSha.toLowerCase() } : {}),
        })
      } else if (op === 'pr_approve') {
        const body = typeof item.body === 'string' ? item.body.trim() : ''
        if (body.length > 4000) {
          return { success: false, error: new Error('pr_approve body must be at most 4000 characters') }
        }
        actions.push({
          ...base,
          host: parsedTarget.host,
          repo: parsedTarget.repo,
          number: parsedTarget.number,
          expectedHeadSha: rawSha.toLowerCase(),
          ...(body ? { body } : {}),
          ...(expectedAccount ? { expectedAccount } : {}),
          explicitSingleClickOnly: true,
        })
      } else if (op === 'pr_merge') {
        const mergeMethod = cleanOptStr(item.mergeMethod, 16).toLowerCase()
        if (!PR_MERGE_METHODS.has(mergeMethod)) {
          return { success: false, error: new Error('pr_merge requires mergeMethod: squash, merge, or rebase') }
        }
        const commitTitle = cleanOptStr(item.commitTitle, 256)
        const commitMessage = typeof item.commitMessage === 'string' ? item.commitMessage.trim().slice(0, 4000) : ''
        actions.push({
          ...base,
          host: parsedTarget.host,
          repo: parsedTarget.repo,
          number: parsedTarget.number,
          mergeMethod,
          expectedHeadSha: rawSha.toLowerCase(),
          ...(expectedAccount ? { expectedAccount } : {}),
          ...(commitTitle ? { commitTitle } : {}),
          ...(commitMessage ? { commitMessage } : {}),
          explicitSingleClickOnly: true,
        })
      } else {
        const projectId = cleanOptStr(item.projectId ?? item.project, 128)
        const taskId = cleanOptStr(item.taskId, 128)
        const brief = cleanOptStr(item.brief ?? item.prompt, 4000)
        const engine = item.engine !== undefined && item.engine !== null && item.engine !== ''
          ? normalizeEngineRef(item.engine)
          : ''
        if (item.engine !== undefined && item.engine !== null && item.engine !== '' && (!engine || String(item.engine).trim().length > MAX_ENGINE_LEN)) {
          return { success: false, error: new Error(`pr_fix_ci engine must be a non-empty string of up to ${MAX_ENGINE_LEN} characters`) }
        }
        const acpModeId = item.acpModeId !== undefined && item.acpModeId !== null && item.acpModeId !== ''
          ? normalizeAcpModeId(item.acpModeId)
          : ''
        if (item.acpModeId !== undefined && item.acpModeId !== null && item.acpModeId !== '' && (!acpModeId || String(item.acpModeId).trim().length > MAX_ACP_MODE_LEN)) {
          return { success: false, error: new Error(`pr_fix_ci acpModeId must be a non-empty string of up to ${MAX_ACP_MODE_LEN} characters`) }
        }
        actions.push({
          ...base,
          host: parsedTarget.host,
          repo: parsedTarget.repo,
          number: parsedTarget.number,
          useWorktree: typeof item.useWorktree === 'boolean' ? item.useWorktree : true,
          ...(rawSha ? { expectedHeadSha: rawSha.toLowerCase() } : {}),
          ...(projectId ? { projectId } : {}),
          ...(taskId ? { taskId } : {}),
          ...(engine ? { engine } : {}),
          ...(acpModeId ? { acpModeId } : {}),
          ...(brief ? { brief } : {}),
        })
      }
    }
  }
  return {
    success: true,
    data: {
      ...(deskId ? { deskId } : {}),
      actions,
    },
  }
}

export const cosActionDetailsSchema = { safeParse: parseCosActionDetails }

export function parseModelSelectionInput(raw, fieldName = 'modelSelection') {
  if (raw === undefined) return undefined
  if (raw === null) return null
  if (typeof raw !== 'object' || Array.isArray(raw)) {
    throw new CosHttpError(`${fieldName} must be an object or null`, 400, 'invalid_model_selection')
  }
  const provider = typeof raw.provider === 'string' ? raw.provider.trim() : ''
  const model = typeof raw.model === 'string' ? raw.model.trim() : ''
  if (!provider || !model) {
    throw new CosHttpError(`${fieldName} must include a non-empty provider and model`, 400, 'invalid_model_selection')
  }
  if (raw.reasoningEffort !== undefined && raw.reasoningEffort !== null && typeof raw.reasoningEffort !== 'string') {
    throw new CosHttpError(`${fieldName}.reasoningEffort must be a string`, 400, 'invalid_model_selection')
  }
  const effort = typeof raw.reasoningEffort === 'string' ? raw.reasoningEffort.trim() : ''
  return { provider, model, ...(effort ? { reasoningEffort: effort } : {}) }
}

export function isAcpProvider(provider) {
  return typeof provider === 'string' && provider.startsWith('acp-')
}

function sameModelSelection(a, b) {
  if (a === b) return true
  if (!a || !b) return false
  return a.provider === b.provider
    && a.model === b.model
    && (a.reasoningEffort ?? '') === (b.reasoningEffort ?? '')
}

export function extractSelectionFromEvents(events) {
  if (!Array.isArray(events) || events.length === 0) return null
  let lastUsed = null
  let pending = null
  for (const ev of events) {
    if (!ev || typeof ev !== 'object') continue
    if (ev.type === 'model/selection') {
      const sel = normalizeModelSelection(ev.data)
      if (sel) pending = sel
    } else if (ev.type === 'request/header') {
      const header = ev.data?.header
      const cfg = header?.config
      const effort = header?.adapterDefaults?.reasoningEffort === true ? undefined : cfg?.reasoningEffort
      const used = normalizeModelSelection(
        cfg ? { provider: cfg.provider, model: cfg.model, ...(effort ? { reasoningEffort: effort } : {}) } : null,
      )
      if (used) {
        lastUsed = used
        if (sameModelSelection(pending, used)) pending = null
      }
    }
  }
  return pending ?? lastUsed
}

export function sendJson(res, status, payload, extraHeaders = {}) {
  if (res.writableEnded || res.destroyed) return
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    ...extraHeaders,
  })
  res.end(JSON.stringify(payload))
}

export function matchesEtag(headerVal, etag) {
  if (typeof headerVal !== 'string' || !headerVal.trim()) return false
  return headerVal.split(',').some(tag => {
    const clean = tag.trim().replace(/^W\//, '')
    return clean === '*' || clean === etag
  })
}

export function sendError(res, err, fallbackStatus = 400) {
  const status = err instanceof CosHttpError ? err.status : fallbackStatus
  const code = err instanceof CosHttpError ? err.code : 'error'
  const extra = err instanceof CosHttpError && err.extra ? err.extra : {}
  sendJson(res, status, { ok: false, code, message: err?.message ?? String(err), ...extra })
}

export function requireOwner(res, peer) {
  if (peer?.principal?.kind === 'owner') return true
  sendJson(res, peer === undefined ? 401 : 403, { ok: false, code: 'forbidden', message: 'Owner access required' })
  return false
}

export function requireOwnerAnswer(res, peer) {
  if (peer?.principal?.kind === 'owner' && peer?.interactions === 'answer') return true
  sendJson(res, peer === undefined ? 401 : 403, {
    ok: false,
    code: 'forbidden',
    message: 'Interactive owner authorization required for GitHub PR write actions',
  })
  return false
}

export async function readRawBody(req, maxBytes = MAX_BODY_BYTES) {
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    total += buf.length
    if (total > maxBytes) return { tooLarge: true, bytes: total, rawBody: null }
    chunks.push(buf)
  }
  return { tooLarge: false, bytes: total, rawBody: Buffer.concat(chunks) }
}

export async function readJsonBody(req, res) {
  const chunks = []
  let total = 0
  for await (const chunk of req) {
    total += chunk.length
    if (total > MAX_BODY_BYTES) {
      sendJson(res, 413, { ok: false, code: 'body_too_large', message: 'Request body exceeds limit' })
      return null
    }
    chunks.push(chunk)
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim()
  if (!raw) return {}
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      sendJson(res, 400, { ok: false, code: 'invalid_json', message: 'JSON object required' })
      return null
    }
    return parsed
  } catch {
    sendJson(res, 400, { ok: false, code: 'invalid_json', message: 'Malformed JSON body' })
    return null
  }
}

export function extractLastAssistantText(event) {
  const blocks = event?.data?.message?.content ?? event?.data?.content ?? event?.data?.output ?? null
  if (typeof blocks === 'string') return blocks
  if (!Array.isArray(blocks)) return ''
  return blocks
    .filter(b => b && typeof b === 'object' && b.type === 'text' && typeof b.text === 'string')
    .map(b => b.text)
    .join('\n')
}

export function makeProjectKey(rawName, existingKeys) {
  const ascii = String(rawName ?? '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, 4)
  const base = ascii.length >= 2 ? ascii : 'DSK'
  if (!existingKeys.has(base)) return base
  for (let i = 2; i <= 99; i += 1) {
    const candidate = `${base.slice(0, 4)}${i}`
    if (!existingKeys.has(candidate)) return candidate
  }
  return `D${shortHash(String(Date.now())).toUpperCase()}`
}

export function normalizeDecisionOptions(options) {
  if (!Array.isArray(options)) return []
  const cleanOpt = (v, max) => {
    if (typeof v !== 'string') return ''
    const s = v.replace(/\s+/g, ' ').trim()
    if (!s || s === '[object Object]') return ''
    return s.slice(0, max)
  }
  return options
    .map((item, idx) => {
      if (typeof item === 'string') {
        const title = cleanOpt(item, 240)
        return title ? { id: `opt_${idx + 1}`, title, description: '', recommended: false } : null
      }
      if (!item || typeof item !== 'object' || Array.isArray(item)) return null
      const rawDesc = cleanOpt(item.description ?? item.summary, 480)
      const title = cleanOpt(item.title, 240)
        || cleanOpt(item.label, 240)
        || cleanOpt(item.name ?? item.value, 240)
        || rawDesc
      if (!title) return null
      const id = cleanOpt(item.id, 48) || `opt_${idx + 1}`
      return {
        id,
        title,
        description: rawDesc && rawDesc !== title ? rawDesc : '',
        recommended: Boolean(item.recommended),
      }
    })
    .filter(Boolean)
}

export function buildDecisionBrief({ title, summary, body, impact, unverified }, desk) {
  const text = value => typeof value === 'string' ? value.trim() : ''
  const brief = text(summary)
  const details = text(body)
  const sections = [details.startsWith(brief) ? '' : brief, details]
  if (!brief && !details) sections.push(title)
  if (text(impact)) sections.push('## Impact', text(impact))
  if (text(unverified)) sections.push('## Unverified', text(unverified))
  sections.push(`Submitted by Chief of Staff desk \`${desk.name}\` (${desk.id}).`)
  return sections.filter(Boolean).join('\n\n')
}

export function summarizeSessionEvent(ev, fallbackSeq) {
  const type = typeof ev?.type === 'string' ? ev.type : 'unknown'
  const seq = eventSeqOf(ev, fallbackSeq - 1)
  const ts = eventTsOf(ev)
  const data = ev?.data && typeof ev.data === 'object' ? ev.data : {}
  let summary = ''
  if (type === 'tool/call') {
    summary = String(data.toolName ?? data.name ?? '')
  } else if (type === 'tool/result') {
    const toolName = String(data.toolName ?? data.name ?? data.message?.source?.toolName ?? '')
    const isErr = Boolean(data.isError ?? data.message?.isError)
    summary = `${toolName}${isErr ? ' [error]' : ''}`.trim()
  } else if (type === 'turn/end') {
    const reason = data.reason && typeof data.reason === 'object' ? data.reason : {}
    summary = [reason.kind, reason.message || reason.detail || reason.error?.message].filter(Boolean).join(': ')
  } else if (type === 'assistant/message' || type === 'user/message') {
    summary = extractEventText(ev)
  } else if (type === 'agent/error' || type === 'error') {
    summary = String(data.message ?? data.error?.message ?? data.error ?? '')
  } else if (typeof data.summary === 'string') {
    summary = data.summary
  }
  const safeSummary = summary ? cleanSingleLine(redactWorkerInspectText(summary).text, 160) : ''
  const isErrBool = typeof data.isError === 'boolean'
    ? data.isError
    : (typeof data.message?.isError === 'boolean' ? data.message.isError : undefined)
  return {
    seq,
    type,
    ...(ts !== null ? { ts } : {}),
    ...(type === 'tool/result' ? {
      ...(Number.isInteger(data.exitCode) ? { exitCode: data.exitCode } : {}),
      ...(typeof isErrBool === 'boolean' ? { isError: isErrBool } : {}),
      ...(typeof data.expectedProbe === 'boolean' ? { expectedProbe: data.expectedProbe } : {}),
      ...(typeof data.retryOf === 'string' ? { retryOf: data.retryOf.slice(0, 128) } : {}),
    } : {}),
    ...(safeSummary ? { summary: safeSummary } : {}),
  }
}
