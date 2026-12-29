#!/usr/bin/env node
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { performance } from 'node:perf_hooks'
import { pathToFileURL } from 'node:url'
import vm from 'node:vm'
import { ROOT } from './dsh-contract.mjs'

const DEFAULT_BASELINE_PATH = join(ROOT, 'scripts', 'bench-micro.baseline.json')
const DEFAULT_THRESHOLD_PCT = 15
const DEFAULT_REPS = 7
const UPDATE_BASELINE_REPS = 11
const WALL_BUDGET_MS = 10_000
const BASELINE_SCHEMA_VERSION = 1
const FIXED_NOW = 1798470000000

function parseArgs(argv) {
  const options = {
    baselinePath: DEFAULT_BASELINE_PATH,
    thresholdPct: DEFAULT_THRESHOLD_PCT,
    reps: DEFAULT_REPS,
    repsSpecified: false,
    strict: false,
    updateBaseline: false,
    json: false,
    only: null,
  }
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--') continue
    if (arg === '--strict') options.strict = true
    else if (arg === '--update-baseline') options.updateBaseline = true
    else if (arg === '--json') options.json = true
    else if (arg === '--baseline' && argv[i + 1]) {
      options.baselinePath = resolve(argv[++i])
    } else if (arg === '--threshold' && argv[i + 1]) {
      const value = Number(argv[++i])
      if (!Number.isFinite(value) || value <= 0) {
        throw new Error(`Invalid --threshold value: ${argv[i]}`)
      }
      options.thresholdPct = value
    } else if (arg === '--reps' && argv[i + 1]) {
      const value = Number.parseInt(argv[++i], 10)
      if (!Number.isFinite(value) || value < 1 || value > 51) {
        throw new Error(`Invalid --reps value (expected 1..51): ${argv[i]}`)
      }
      options.reps = value
      options.repsSpecified = true
    } else if (arg === '--only' && argv[i + 1]) {
      options.only = new Set(
        argv[++i]
          .split(',')
          .map(s => s.trim())
          .filter(Boolean),
      )
    } else if (arg === '--help' || arg === '-h') {
      process.stdout.write(
        [
          'Usage: node scripts/bench-micro.mjs [options]',
          '',
          'Options:',
          '  --strict               Exit 1 on >threshold% regression or wall time >= 10s',
          '  --update-baseline      Measure (default 11 reps) and rewrite baseline JSON',
          `  --threshold <pct>      Regression warning threshold in % (default: ${DEFAULT_THRESHOLD_PCT})`,
          `  --reps <n>             Timed samples per metric (default: ${DEFAULT_REPS})`,
          '  --only <id1,id2>       Run only matching metric ids',
          '  --baseline <path>      Override baseline JSON path',
          '  --json                 Emit machine-readable JSON report',
          '',
        ].join('\n'),
      )
      process.exit(0)
    } else {
      throw new Error(`Unknown option: ${arg}`)
    }
  }
  if (options.updateBaseline && !options.repsSpecified) {
    options.reps = UPDATE_BASELINE_REPS
  }
  return options
}

function makeRng(seed = 0x5eed1234) {
  let x = seed >>> 0
  return () => {
    x ^= (x << 13) >>> 0
    x ^= x >>> 17
    x ^= (x << 5) >>> 0
    return (x >>> 0) / 0x100000000
  }
}

function stableStringify(val) {
  if (val === null || val === undefined) return String(val)
  if (typeof val === 'number') return String(val)
  if (typeof val !== 'object') return JSON.stringify(val)
  if (Array.isArray(val)) return '[' + val.map(stableStringify).join(',') + ']'
  if (val instanceof Set) return 'Set[' + [...val].map(stableStringify).toSorted().join(',') + ']'
  if (val instanceof Map) {
    return (
      'Map{'
      + [...val.entries()]
        .toSorted((a, b) => String(a[0]).localeCompare(String(b[0])))
        .map(([k, v]) => JSON.stringify(k) + ':' + stableStringify(v))
        .join(',')
      + '}'
    )
  }
  const keys = Object.keys(val).toSorted()
  return '{' + keys.map(k => JSON.stringify(k) + ':' + stableStringify(val[k])).join(',') + '}'
}

function sha256Short(str) {
  return createHash('sha256').update(str).digest('hex').slice(0, 16)
}

function round2(n) {
  return Math.round(n * 100) / 100
}

function median(values) {
  const sorted = values.toSorted((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2
}

async function importPkg(relPath) {
  return import(pathToFileURL(join(ROOT, relPath)).href)
}

function buildBoardFixture(taskCount = 500) {
  const rng = makeRng(0x1337c0de)
  const projectDefs = [
    { id: 'prj_dsh', key: 'DP', name: 'DSH Plugins', cwd: '/workspace/dsh-plugins', description: 'Plugin collection for DeepSeek Harness' },
    { id: 'prj_core', key: 'DSH', name: 'DeepSeek Harness', cwd: '/workspace/deepseek-harness', description: 'Core runtime and web GUI' },
    { id: 'prj_ops', key: 'OPS', name: 'Infra & Ops', cwd: '/workspace/ops', description: 'Deployment and monitoring scripts' },
    { id: 'prj_ui', key: 'UI', name: 'Frontend Kit', cwd: '/workspace/ui-kit', description: 'Design system components' },
    { id: 'prj_docs', key: 'DOC', name: 'Documentation', cwd: '/workspace/docs', description: 'User guides and references' },
    { id: 'prj_mob', key: 'MOB', name: 'Mobile Client', cwd: '/workspace/mobile', description: 'Mobile web wrapper' },
  ]
  const projects = projectDefs.map((p, idx) => ({
    ...p,
    position: idx,
    staleGate: idx === 0 ? 'block' : 'warn',
    requiredEvidences: idx === 0 ? ['check'] : [],
    createdAt: FIXED_NOW - 86400000 * 60 + idx * 1000,
    updatedAt: FIXED_NOW - 86400000 * 5 + idx * 1000,
  }))

  const stages = [
    { id: 'stg_todo', name: 'Todo', category: 'unstarted', position: 0, projectId: null },
    { id: 'stg_progress', name: 'In Progress', category: 'started', position: 1, projectId: null },
    { id: 'stg_waiting', name: 'Needs Me', category: 'started', position: 2, projectId: null },
    { id: 'stg_review', name: 'Review', category: 'started', position: 3, projectId: null },
    { id: 'stg_done', name: 'Done', category: 'completed', position: 4, projectId: null },
    { id: 'stg_cancelled', name: 'Cancelled', category: 'cancelled', position: 5, projectId: null },
  ]

  const labels = [
    { id: 'lbl_perf', name: 'performance', color: '#f59e0b', projectId: null },
    { id: 'lbl_bug', name: 'bug', color: '#ef4444', projectId: null },
    { id: 'lbl_ui', name: 'ui', color: '#3b82f6', projectId: null },
    { id: 'lbl_infra', name: 'infra', color: '#10b981', projectId: null },
    { id: 'lbl_docs', name: 'docs', color: '#8b5cf6', projectId: null },
    { id: 'lbl_sec', name: 'security', color: '#ec4899', projectId: null },
  ]

  const priorities = ['urgent', 'high', 'medium', 'low', 'none']
  const topicWords = [
    'latency', 'parser', 'frontmatter', 'cache', 'index', 'stream', 'worker', 'dispatch',
    'receipt', 'snapshot', 'reconcile', 'hydration', 'render', 'bundle', 'watcher', 'polling',
    'session', 'router', 'webhook', 'redaction', 'kanban', 'subagent', 'wiki', 'pipeline',
  ]

  const numByProj = new Map(projects.map(p => [p.id, 0]))
  const tasks = []
  for (let i = 0; i < taskCount; i += 1) {
    const proj = projects[i % projects.length]
    const num = (numByProj.get(proj.id) || 0) + 1
    numByProj.set(proj.id, num)
    const id = `tsk_${String(i + 1).padStart(6, '0')}`
    const r = rng()
    let statusId = 'stg_done'
    if (r < 0.2) statusId = 'stg_todo'
    else if (r < 0.32) statusId = 'stg_progress'
    else if (r < 0.42) statusId = 'stg_review'
    else if (r < 0.5) statusId = 'stg_waiting'
    else if (r < 0.55) statusId = 'stg_cancelled'

    const w1 = topicWords[Math.floor(rng() * topicWords.length)]
    const w2 = topicWords[Math.floor(rng() * topicWords.length)]
    const w3 = topicWords[Math.floor(rng() * topicWords.length)]
    const priority = priorities[Math.floor(rng() * priorities.length)]
    const lbls = []
    if (rng() < 0.65) lbls.push(labels[Math.floor(rng() * labels.length)].id)
    if (rng() < 0.3) {
      const l2 = labels[Math.floor(rng() * labels.length)].id
      if (!lbls.includes(l2)) lbls.push(l2)
    }

    const parentTaskId = i > 20 && i % 9 === 0 ? tasks[i - 5].id : null
    const dependsOn = []
    if (i > 10 && i % 4 === 0) dependsOn.push(tasks[i - 3].id)
    if (i > 25 && i % 11 === 0) dependsOn.push(tasks[i - 12].id)

    const sid = i < 150 ? `session-${String(i + 1).padStart(4, '0')}` : null
    const sessionIds = sid ? [sid] : []
    if (sid && i % 5 === 0) sessionIds.push(`session-aux-${String(i + 1).padStart(4, '0')}`)
    const sessionTitles = {}
    for (const s of sessionIds) sessionTitles[s] = `[${proj.key}-${num}] Optimize ${w1} ${w2} flow`

    const links = []
    if (i % 3 === 0) {
      links.push({
        id: `lnk_gh_${i}`,
        kind: 'github',
        subtype: 'pr',
        ref: `https://github.com/example/dsh-plugins/pull/${100 + i}`,
        title: `PR #${100 + i}: ${w1} ${w2}`,
        addedAt: FIXED_NOW - 100000 - i * 100,
      })
    }
    if (i % 5 === 0) {
      links.push({
        id: `lnk_art_${i}`,
        kind: 'artifact',
        ref: `art_${String(i + 1).padStart(5, '0')}`,
        title: `Design brief for ${w1}`,
        addedAt: FIXED_NOW - 90000 - i * 100,
      })
    }

    const evidences = []
    if (statusId === 'stg_review' || statusId === 'stg_done') {
      evidences.push({
        id: `evd_${i}_1`,
        kind: 'check',
        summary: `pnpm run check passed for ${proj.key}-${num} (${w1}/${w2})`,
        uri: `logs/${proj.key}-${num}-check.txt`,
        author: 'agent',
        verifiedAt: FIXED_NOW - 50000 - i * 50,
        attachments: i % 4 === 0 ? [{ kind: 'file', ref: `reports/${proj.key}-${num}.md`, title: 'Benchmark report', cwd: proj.cwd }] : [],
      })
    }

    const description = [
      '## Context',
      `Investigate and streamline ${w1} ${w2} handling in \`packages/${w3}/lib/state.js\`.`,
      `References: ${projects[(i + 1) % projects.length].key}-${Math.max(1, (i % 40) + 1)} and ${proj.key}-${Math.max(1, num - 1)}.`,
      '',
      '## Acceptance Criteria',
      '- Zero behavior change verified via canonical snapshot checksums.',
      '- Preserve original DSH compatibility without requiring fork-only APIs.',
      '',
      '## Notes',
      `Payload line: ${w1}:${w2}:${w3} iteration=${i} benchmark-fixture-padding-for-realistic-md-size.`,
    ].join('\n')

    const createdAt = FIXED_NOW - 86400000 * 30 + i * 30000
    const updatedAt = createdAt + 3600000 + (i % 17) * 60000
    tasks.push({
      id,
      projectId: proj.id,
      number: num,
      title: `Improve ${w1} ${w2} path for ${w3} (#${i + 1})`,
      description,
      statusId,
      priority,
      position: i * 10,
      labelIds: lbls,
      parentTaskId,
      dependsOn,
      version: (i % 6) + 1,
      specRev: (i % 3) + 1,
      publishedSpecRev: 1,
      primarySessionId: sid,
      sessionIds,
      sessionTitles,
      links,
      evidences,
      notes: i % 4 === 0 ? [{ id: `note_${i}_1`, text: `Checked ${w1} bottleneck and verified ${w2} trace`, author: 'agent', createdAt: updatedAt - 1000 }] : [],
      completedAt: statusId === 'stg_done' || statusId === 'stg_cancelled' ? updatedAt : null,
      createdAt,
      updatedAt,
    })
  }

  const routines = [
    { id: 'rtn_nightly', title: 'Nightly perf & wiki sweep', projectId: 'prj_dsh', priority: 'medium', labelIds: ['lbl_perf'], cadenceDays: 1, useWorktree: false, pinned: true, position: 0, runCount: 12, lastRunAt: FIXED_NOW - 86400000 * 2, createdAt: FIXED_NOW - 86400000 * 30, updatedAt: FIXED_NOW - 86400000 * 2 },
    { id: 'rtn_weekly', title: 'Weekly dependency audit', projectId: 'prj_core', priority: 'low', labelIds: ['lbl_infra'], cadenceDays: 7, useWorktree: true, pinned: false, position: 1, runCount: 4, lastRunAt: FIXED_NOW - 86400000 * 8, createdAt: FIXED_NOW - 86400000 * 40, updatedAt: FIXED_NOW - 86400000 * 8 },
    { id: 'rtn_docs', title: 'Docs sync check', projectId: 'prj_docs', priority: 'low', labelIds: ['lbl_docs'], cadenceDays: 3, useWorktree: false, pinned: false, position: 2, runCount: 9, lastRunAt: FIXED_NOW - 86400000 * 1, createdAt: FIXED_NOW - 86400000 * 30, updatedAt: FIXED_NOW - 86400000 * 1 },
  ]

  return {
    rev: 1200,
    settings: {
      turnEndMove: 'review',
      autoMoveToReviewOnTurnEnd: true,
      kickoffPromptTemplate: '',
      generateModel: null,
      generateSubtasks: false,
      snapshotPatchOnReview: false,
    },
    projects,
    stages,
    labels,
    tasks,
    routines,
    assets: {},
  }
}

function buildCosFixture(boardState) {
  const rng = makeRng(0xc055eed1)
  const desks = [
    { id: 'default', name: 'General', scope: 'global', projectIds: [], activeSessionId: 'cos-sess-default', archived: false, createdAt: FIXED_NOW - 86400000 * 20 },
    { id: 'dsh', name: 'DSH Control', scope: 'projects', projectIds: ['prj_dsh', 'prj_core'], activeSessionId: 'cos-sess-dsh', archived: false, createdAt: FIXED_NOW - 86400000 * 18 },
    { id: 'ops', name: 'Ops Desk', scope: 'projects', projectIds: ['prj_ops'], activeSessionId: 'cos-sess-ops', archived: false, createdAt: FIXED_NOW - 86400000 * 15 },
    { id: 'ui', name: 'UI Desk', scope: 'projects', projectIds: ['prj_ui', 'prj_mob'], activeSessionId: 'cos-sess-ui', archived: false, createdAt: FIXED_NOW - 86400000 * 12 },
    { id: 'docs', name: 'Docs Desk', scope: 'projects', projectIds: ['prj_docs'], activeSessionId: 'cos-sess-docs', archived: false, createdAt: FIXED_NOW - 86400000 * 10 },
  ]
  const registry = { version: 1, desks }

  const sessions = {}
  const dispatches = []
  const inbox = []
  const deskIds = desks.map(d => d.id)

  for (let i = 0; i < 150; i += 1) {
    const task = boardState.tasks[i]
    const sid = task.primarySessionId
    const deskId = task.projectId === 'prj_dsh' || task.projectId === 'prj_core'
      ? 'dsh'
      : task.projectId === 'prj_ops'
        ? 'ops'
        : task.projectId === 'prj_ui' || task.projectId === 'prj_mob'
          ? 'ui'
          : 'docs'
    const isRunning = i % 5 === 0
    const isError = !isRunning && i % 13 === 0
    sessions[sid] = {
      sessionId: sid,
      deskId,
      running: isRunning,
      state: isRunning ? 'running' : isError ? 'error' : i % 17 === 0 ? 'waiting' : 'idle',
      status: isRunning ? 'running' : isError ? 'error' : 'idle',
      lastActivityAt: FIXED_NOW - i * 15000,
      title: task.sessionTitles[sid],
      cwd: boardState.projects.find(p => p.id === task.projectId)?.cwd || '/workspace/dsh-plugins',
      pendingQuestion: i % 17 === 0 ? { id: `q_${i}`, text: 'Proceed with migration?' } : null,
      activeSubagents: i % 11 === 0 ? 1 : 0,
    }
    dispatches.push({
      dispatchId: `dsp_${String(i + 1).padStart(4, '0')}`,
      deskId,
      sessionId: sid,
      taskId: task.id,
      status: isRunning ? 'running' : isError ? 'failed' : i % 3 === 0 ? 'settled' : 'completed',
      grantTier: i % 2 === 0 ? 'edit_verify' : 'read_only',
      createdAt: FIXED_NOW - 3600000 * 4 + i * 20000,
      settledAt: isRunning ? null : FIXED_NOW - 1800000 + i * 10000,
      receipt: i % 3 === 0
        ? {
            v: 1,
            status: 'review',
            summary: `Completed ${task.title}`,
            mode: 'edit_uncommitted',
            changedFiles: ['packages/task-board/lib/state.js'],
            checks: [{ cmd: 'pnpm run check', status: 'pass', detail: '214 pass' }],
            unverified: [],
            commits: [],
            pushedRef: null,
            nextAction: 'review_diff',
          }
        : null,
    })
    if (i < 80) {
      inbox.push({
        id: `inb_${i}`,
        deskId,
        kind: i % 4 === 0 ? 'needs_attention' : i % 2 === 0 ? 'turn_ready' : 'desk_mail',
        sessionId: sid,
        taskId: task.id,
        reason: i % 4 === 0 ? 'worker_blocked' : 'turn_completed',
        summary: `Update from ${sid} on task ${task.id}`,
        ts: FIXED_NOW - 600000 + i * 3000,
        consumed: i % 3 === 0,
      })
    }
  }

  const prWatches = Array.from({ length: 30 }, (_, i) => ({
    id: `prw_${i}`,
    deskId: deskIds[(i % 4) + 1],
    repo: i % 2 === 0 ? 'example/dsh-plugins' : 'example/deepseek-harness',
    number: 100 + i * 3,
    url: `https://github.com/${i % 2 === 0 ? 'example/dsh-plugins' : 'example/deepseek-harness'}/pull/${100 + i * 3}`,
    title: `PR #${100 + i * 3}: optimize hot path ${i}`,
    status: i % 5 === 0 ? 'paused' : 'watching',
    ciState: i % 4 === 0 ? 'failure' : i % 3 === 0 ? 'pending' : 'success',
    reviewDecision: i % 6 === 0 ? 'CHANGES_REQUESTED' : 'APPROVED',
    taskId: boardState.tasks[i * 3]?.id || null,
    updatedAt: FIXED_NOW - i * 40000,
  }))

  const stallSnapshot = Object.fromEntries(
    Array.from({ length: 12 }, (_, idx) => {
      const sid = `session-${String(idx * 5 + 1).padStart(4, '0')}`
      return [sid, { sessionId: sid, tier: idx % 2 === 0 ? 'warn' : 'critical', silentMs: 180000 + idx * 30000, lastEventAt: FIXED_NOW - 200000 }]
    }),
  )

  const runtimeSnapshot = {
    sessions,
    dueRoutines: boardState.routines.slice(0, 2).map(r => ({ ...r, dueAt: FIXED_NOW - 3600000 })),
  }

  const artifacts = Array.from({ length: 60 }, (_, i) => ({
    id: `art_${String(i * 5 + 1).padStart(5, '0')}`,
    title: `Artifact Brief #${i + 1}`,
    kind: 'memorial',
    status: i % 3 === 0 ? 'submitted' : 'draft',
    updatedAt: FIXED_NOW - i * 50000,
  }))

  const actionItems = Array.from({ length: 80 }, (_, i) => ({
    id: `act_${i}`,
    deskId: 'dsh',
    kind: i % 4 === 0 ? 'grant_request' : i % 4 === 1 ? 'artifact_review' : i % 4 === 2 ? 'worker_question' : 'pr_attention',
    status: i % 6 === 0 ? 'snoozed' : 'pending',
    sourceKey: `src:${i % 4}:${i}`,
    title: `Review action item #${i + 1} for DP-${(i % 80) + 1}`,
    summary: `Detailed summary for action ${i} referencing art_${String((i % 20) * 5 + 1).padStart(5, '0')}`,
    taskId: boardState.tasks[i % 120].id,
    sessionId: boardState.tasks[i % 120].primarySessionId,
    artifactId: i % 4 === 1 ? `art_${String((i % 20) * 5 + 1).padStart(5, '0')}` : null,
    snoozeUntil: i % 6 === 0 ? FIXED_NOW + 3600000 : null,
    createdAt: FIXED_NOW - 1000000 + i * 5000,
    updatedAt: FIXED_NOW - 500000 + i * 2000,
  }))

  const retiredDomains = ['task-board', 'chief-of-staff', 'event-router', 'acp-workbench', 'paseo-hub', 'pi-tools', 'session-groups']
  const retiredVerbs = ['caches', 'persists', 'validates', 'routes', 'polls', 'parses', 'syncs', 'dispatches']
  const retiredObjects = ['frontmatter metadata', 'session lifecycle events', 'webhook audit logs', 'client bundle manifest', 'worktree lock files', 'runtime snapshots', 'pr watch state', 'desk overview buckets']
  const retiredLines = Array.from({ length: 250 }, (_, i) => {
    const d = retiredDomains[i % retiredDomains.length]
    const v = retiredVerbs[Math.floor(rng() * retiredVerbs.length)]
    const o = retiredObjects[Math.floor(rng() * retiredObjects.length)]
    return `[2026-11-${String((i % 28) + 1).padStart(2, '0')}] ${d} legacy handler ${v} ${o} synchronously via legacy-v${(i % 5) + 1} queue`
  })

  const candidateFacts = Array.from({ length: 100 }, (_, i) => {
    if (i % 10 === 0) return retiredLines[(i * 7) % retiredLines.length]
    if (i % 7 === 0) return retiredLines[(i * 11) % retiredLines.length].replace('synchronously', 'async')
    const d = retiredDomains[(i + 3) % retiredDomains.length]
    return `2026-12-28 ${d} now optimizes incremental batch processing #${i} with bounded memory pool`
  })

  const workerReplies = Array.from({ length: 200 }, (_, i) => {
    const padding = 'Analysis paragraph explaining benchmark results, module boundaries, and verification commands.\n'.repeat(12)
    if (i % 4 === 0) {
      return `Done without receipt.\n${padding}\n\`\`\`js\nconsole.log(${i})\n\`\`\`\n`
    }
    const receipt = JSON.stringify({
      v: 1,
      status: i % 2 === 0 ? 'review' : 'done',
      summary: `Optimized hot path #${i} with zero behavior change`,
      mode: 'edit_uncommitted',
      changedFiles: ['packages/task-board/lib/state.js', 'packages/chief-of-staff/lib/state.js'],
      checks: [{ cmd: 'pnpm run check', status: 'pass', detail: '214/214 passed' }],
      unverified: [],
      commits: [],
      pushedRef: null,
      nextAction: 'review_diff',
    })
    return `${padding}\n\`\`\`bash\npnpm run check\n\`\`\`\n${padding}\n\`\`\`cos-receipt\n${receipt}\n\`\`\`\n`
  })

  const ghPrefix = ['gh', 'p_'].join('')
  const skPrefix = ['sk', '-proj-'].join('')
  const inspectPayloads = Array.from({ length: 40 }, (_unused, i) => ({
    type: 'tool_result',
    seq: i + 1,
    ts: FIXED_NOW - i * 1000,
    tool: 'bash',
    input: {
      command: `curl -H "Authorization: Bearer bench_fixture_token_${i}" https://api.example.invalid/v1/items`,
      env: {
        GITHUB_TOKEN: `${ghPrefix}${'a1b2c3d4e5'.repeat(4)}`,
        OPENAI_API_KEY: `${skPrefix}${'z9y8x7w6v5'.repeat(4)}`,
        HOME: '/home/bench',
      },
    },
    output: [
      `Running check #${i} in /workspace/dsh-plugins`,
      `Authorization: Bearer fixture_bearer_val_${i}`,
      `email: bench${i}@example.invalid token=fixture_val_${i}_99999999`,
      'Normal log line with metrics elapsedMs=12.4 ops=500 status=ok\n'.repeat(25),
    ].join('\n'),
    nested: {
      headers: { cookie: `session_id=abc${i}def987654321`, 'x-api-key': `key_${i}_fixture12345` },
      items: Array.from({ length: 10 }, (_item, j) => ({ id: j, msg: `item ${j} log payload normal text ${i}` })),
    },
  }))

  return {
    desks,
    registry,
    runtimeSnapshot,
    dispatches,
    inbox,
    stallSnapshot,
    prWatches,
    artifacts,
    actionItems,
    retiredIndex: retiredLines,
    candidateFacts,
    workerReplies,
    inspectPayloads,
  }
}

function buildEditMatcherFixture() {
  const lines = ['export const BENCH_FIXTURE_VERSION = 1']
  for (let fn = 0; fn < 100; fn += 1) {
    lines.push(`export function processRecord_${fn}(state, item, options = {}) {`)
    lines.push(`  const id = item?.id ?? 'unknown_${fn}'`)
    lines.push('  const tags = Array.isArray(item?.tags) ? item.tags : []')
    lines.push(`  let score = ${fn} * 10`)
    lines.push('  for (let i = 0; i < tags.length; i++) {')
    lines.push('    const tag = String(tags[i]).trim().toLowerCase()')
    lines.push("    if (tag === 'urgent') score += 50")
    lines.push(`    else if (tag === 'perf_${fn}') score += 25`)
    lines.push('    else score += 1')
    lines.push('  }')
    lines.push(`  if (options.strict && score < ${fn}) {`)
    lines.push(`    return { ok: false, id, score, reason: 'below_threshold_${fn}' }`)
    lines.push('  }')
    lines.push('  const normalized = {')
    lines.push('    id,')
    lines.push(`    bucket: 'bucket_${fn % 7}',`)
    lines.push('    score,')
    lines.push('    updatedAt: options.now ?? 0,')
    lines.push('  }')
    lines.push('  return { ok: true, data: normalized }')
    lines.push('}')
    lines.push('')
  }
  const source = lines.join('\n')

  const edits = [
    {
      oldText: "  if (options.strict && score < 5) {\n    return { ok: false, id, score, reason: 'below_threshold_5' }\n  }",
      newText: "  if (options.strict && score < 5) {\n    return { ok: false, id, score, reason: 'threshold_failed_5' }\n  }",
    },
    {
      oldText: "    if (options.strict && score < 48) {\n      return { ok: false, id, score, reason: 'below_threshold_48' }\n    }",
      newText: "  if (options.strict && score < 48) {\n    return { ok: false, id, score, reason: 'threshold_failed_48' }\n  }",
    },
    {
      oldText: "export function processRecord_85(state, item, options = {}) {\n  const id = item?.id ?? 'unknown_85'\n…\n  return { ok: true, data: normalized }\n}",
      newText: "export function processRecord_85(state, item, options = {}) {\n  const id = item?.id ?? 'unknown_85'\n…\n  return { ok: true, data: normalized, audited: true }\n}",
    },
    {
      oldText: "  if (options.strict && score < 92) {\n    return { ok: false, id, score, reason: 'below_threshold_92' }\n  }",
      newText: "  if (options.strict && score < 92) {\n    return { ok: false, id, score, reason: 'threshold_failed_92' }\n  }",
    },
  ]

  const fuzzyEdits = [
    {
      oldText: "  if (options.strict && score <= 72) {\n    return { ok: false, id, score, reason: 'below_threshold_72_typo' }\n  }",
      newText: "  if (options.strict && score < 72) {\n    return { ok: false, id, score, reason: 'fixed_72' }\n  }",
    },
  ]

  return { source, edits, fuzzyEdits }
}

function buildEventRouterFixture() {
  const ghPrefix = ['gh', 'p_'].join('')
  const skPrefix = ['sk', '-test-'].join('')
  const rulesDoc = {
    version: 1,
    policy: {
      allowGrokDispatchL2: false,
      allowPaseoCosDispatchL2: true,
      defaultPaseoDeskId: 'dsh',
      allowedDispatchProjects: ['prj_dsh'],
      allowedCreateProjects: ['prj_dsh'],
      noticeBarkStrategy: 'dsh_first',
      dshFirstBarkDelaySec: 30,
      quietHours: { enabled: true, start: '01:00', end: '07:00', timezone: 'Asia/Shanghai' },
    },
    rules: [
      { id: 'r_paseo_fail', enabled: true, attention: 'wake_owner', match: { types: ['paseo.run.failed'], projectSlugs: ['dsh-plugins'] }, deskRoute: { deskId: 'dsh', delivery: 'wake_once', allowCosDispatchL2: true, allowedProjects: ['prj_dsh'], maxDispatchesPerTurn: 1, requireWorktree: true } },
      { id: 'r_paseo_all', enabled: true, attention: 'digest', match: { types: ['paseo.run.*'] } },
      { id: 'r_gh_pr', enabled: true, attention: 'auto_exec', match: { types: ['github.pr.*'], sources: ['github'] } },
      { id: 'r_gh_ci', enabled: true, attention: 'wake_owner', match: { types: ['github.check.failed'] } },
      { id: 'r_board_closed', enabled: true, attention: 'silent', match: { types: ['board.task.updated'], categories: ['completed'] } },
      ...Array.from({ length: 25 }, (_, i) => ({
        id: `r_custom_${i}`,
        enabled: true,
        attention: i % 3 === 0 ? 'digest' : i % 3 === 1 ? 'auto_exec' : 'silent',
        match: {
          types: [`custom.domain${i}.*`],
          triggers: [`trig_${i}`],
          projectSlugs: [`proj-${i % 5}`],
        },
      })),
    ],
  }
  const stateDoc = {
    version: 1,
    mode: 'normal',
    webhookPaused: false,
    snoozes: Array.from({ length: 15 }, (_, i) => ({
      id: `snz_${i}`,
      entityKey: `task:tsk_${String(i + 1).padStart(6, '0')}`,
      until: FIXED_NOW + 3600000 * (i + 1),
      reason: 'owner snoozed',
    })),
  }
  const rawEvents = Array.from({ length: 200 }, (_, i) => ({
    source: i % 3 === 0 ? 'paseo' : i % 3 === 1 ? 'github' : 'board',
    type: i % 5 === 0 ? 'paseo.run.failed' : i % 5 === 1 ? 'github.pr.review' : i % 5 === 2 ? 'github.check.failed' : i % 5 === 3 ? 'board.task.updated' : `custom.domain${i % 25}.fired`,
    title: `Event #${i} authorization bearer ${skPrefix}${i}-1234567890abcdef`,
    summary: `Run failed in /workspace/dsh-plugins with token ${ghPrefix}${'abcdef1234'.repeat(4)}`,
    projectSlug: i % 2 === 0 ? 'dsh-plugins' : `proj-${i % 5}`,
    triggerName: `trig_${i % 25}`,
    entity: { kind: 'task', id: `tsk_${String((i % 40) + 1).padStart(6, '0')}` },
    meta: {
      headers: { Authorization: `Bearer fixture_token_${i}_aaaaaaaaaaaa` },
      attempt: (i % 3) + 1,
      url: `https://user:pass${i}@github.com/example/dsh-plugins/pull/${100 + i}`,
    },
    ts: FIXED_NOW - i * 1000,
  }))
  return { rulesDoc, stateDoc, rawEvents }
}

function buildSmartGroupsFixture() {
  const rng = makeRng(0x5678abcd)
  const cwds = [
    '/workspace/dsh-plugins',
    '/workspace/deepseek-harness',
    '/workspace/ops',
    '/workspace/ui-kit',
    '/workspace/docs',
  ]
  const repos = ['dsh-plugins', 'deepseek-harness', 'ops', 'ui-kit', 'docs']
  const origins = ['main', 'side', 'schedule', 'paseo']
  const presets = ['pi', 'default', 'codex', 'claude']
  const pendingKinds = ['approval', 'plan', 'question']
  const sessions = Array.from({ length: 500 }, (_, i) => ({
    id: `sess_${String(i + 1).padStart(4, '0')}`,
    title: `${i % 4 === 0 ? `[DP-${i + 1}] ` : ''}Fix ${i % 2 === 0 ? 'perf' : 'ui'} bug in module ${i % 20}`,
    cwd: cwds[i % cwds.length],
    repo: repos[i % repos.length],
    origin: origins[i % origins.length],
    agentPreset: presets[i % presets.length],
    running: i % 5 === 0,
    pending: i % 9 === 0,
    pendingKind: i % 9 === 0 ? pendingKinds[i % 3] : null,
    createdAt: FIXED_NOW - Math.floor(rng() * 86400000 * 30),
    updatedAt: FIXED_NOW - Math.floor(rng() * 86400000 * 14),
    pinned: i % 15 === 0,
    archived: i % 20 === 0,
  }))
  const facetsBySession = {}
  const stageCats = ['unstarted', 'started', 'completed', 'cancelled']
  const prios = ['urgent', 'high', 'medium', 'low', 'none']
  const ciStates = ['failed', 'pending', 'passed', 'none']
  for (let i = 0; i < sessions.length; i += 1) {
    const sid = sessions[i].id
    facetsBySession[sid] = {
      host: {
        repo: sessions[i].repo,
        running: sessions[i].running,
        pending: sessions[i].pending,
        pendingKind: sessions[i].pendingKind,
      },
      board: {
        linked: i % 3 === 0,
        project: i % 2 === 0 ? 'DP' : 'DSH',
        stageCategory: stageCats[i % stageCats.length],
        stage: i % 6 === 0 ? 'Done' : 'In Progress',
        priority: prios[i % prios.length],
        label: i % 4 === 0 ? ['performance', 'bug'] : ['ui'],
        stale: i % 11 === 0,
        fromRoutine: i % 13 === 0,
        hasGithubLink: i % 5 === 0,
      },
      github: {
        linked: i % 4 === 0,
        repo: i % 2 === 0 ? 'example/dsh-plugins' : 'example/deepseek-harness',
        hasOpenPr: i % 4 === 0,
        hasOpenIssue: i % 7 === 0,
        ci: ciStates[i % ciStates.length],
      },
      annotations: { hasPending: i % 10 === 0 },
      roles: { id: i % 3 === 0 ? 'reviewer' : 'coder' },
      paseo: { isRun: i % 8 === 0, trigger: i % 8 === 0 ? 'nightly-audit' : '', outcome: i % 16 === 0 ? 'failed' : 'finished' },
    }
  }
  const groupedIds = new Set(sessions.slice(0, 120).map(s => s.id))
  const ruleExprs = [
    { match: 'any', rules: ['status.pending = true', 'annotations.hasPending = true', 'board.stale = true', 'github.ci = failed'] },
    { match: 'any', rules: ['origin in schedule,paseo', 'board.fromRoutine = true'] },
    { match: 'any', rules: ['github.hasOpenPr = true', 'github.hasOpenIssue = true', 'board.hasGithubLink = true'] },
    { match: 'any', rules: ['board.stageCategory in completed,cancelled', 'updatedWithinHours >= 168'] },
    { match: 'all', rules: ['repo = dsh-plugins', 'updatedWithinHours <= 168'] },
    { match: 'all', rules: ['title contains perf', 'board.linked = true'] },
    { match: 'all', rules: ['repo in dsh-plugins,deepseek-harness', 'ungrouped = true'] },
    { match: 'all', rules: ['board.priority in urgent,high', 'board.stageCategory != completed'] },
    { match: 'all', rules: ['github.repo contains dsh-plugins', 'github.ci != none'] },
    { match: 'all', rules: ['title not_contains ui', 'agentPreset = pi'] },
    { match: 'all', rules: ['board.label contains performance', 'roles.id = reviewer'] },
    { match: 'all', rules: ['paseo.isRun = true', 'paseo.outcome in running,failed'] },
  ]
  return { sessions, facetsBySession, groupedIds, ruleExprs }
}

function loadClientBundleSources() {
  const pkgsDir = join(ROOT, 'packages')
  const pkgNames = readdirSync(pkgsDir).toSorted()
  const files = []
  let firstPartyBytes = 0
  let vendorBytes = 0
  for (const pkg of pkgNames) {
    const libDir = join(pkgsDir, pkg, 'lib')
    if (!existsSync(libDir)) continue
    for (const file of readdirSync(libDir).toSorted()) {
      if (!file.startsWith('client') || !file.endsWith('.js')) continue
      const code = readFileSync(join(libDir, file), 'utf8')
      const bytes = Buffer.byteLength(code, 'utf8')
      const isVendor = pkg === 'diagram-preview' && (file.includes('mermaid') || file.includes('graphviz'))
      if (isVendor) {
        vendorBytes += bytes
        continue
      }
      firstPartyBytes += bytes
      const wrapped = `async function __m__() {\n${code.replace(/\bexport\s+(default\s+)?/g, ' ').replace(/^\s*import\s+[^;\n]+;?/gm, '')}\n}`
      files.push({ filename: `${pkg}/lib/${file}`, code, wrapped, bytes })
    }
  }
  return { files, firstPartyBytes, vendorBytes }
}

function measureMetric(id, workSummary, fn, { reps, batchSize = 1, warmup = 2, checkDigest = true }) {
  let expectedDigest = null
  for (let w = 0; w < warmup; w += 1) {
    let last = null
    for (let b = 0; b < batchSize; b += 1) last = fn()
    const digest = sha256Short(stableStringify(last))
    if (expectedDigest === null) expectedDigest = digest
    else if (checkDigest && digest !== expectedDigest) {
      throw new Error(`Non-deterministic output during warmup for ${id}: ${digest} !== ${expectedDigest}`)
    }
  }

  const samples = []
  for (let r = 0; r < reps; r += 1) {
    const t0 = performance.now()
    let last = null
    for (let b = 0; b < batchSize; b += 1) last = fn()
    const elapsedMs = performance.now() - t0
    const digest = sha256Short(stableStringify(last))
    if (checkDigest && digest !== expectedDigest) {
      throw new Error(`Non-deterministic output during sample ${r} for ${id}: ${digest} !== ${expectedDigest}`)
    }
    samples.push(round2(elapsedMs))
  }

  const sorted = samples.toSorted((a, b) => a - b)
  return {
    id,
    medianMs: round2(median(samples)),
    minMs: sorted[0],
    maxMs: sorted[sorted.length - 1],
    samplesMs: samples,
    digest: checkDigest ? expectedDigest : null,
    checkDigest,
    workSummary,
  }
}

function loadBaseline(baselinePath) {
  if (!existsSync(baselinePath)) return null
  const parsed = JSON.parse(readFileSync(baselinePath, 'utf8'))
  if (!parsed || typeof parsed !== 'object' || typeof parsed.metrics !== 'object') {
    throw new Error(`Malformed baseline JSON at ${baselinePath}`)
  }
  return parsed
}

function saveBaseline(baselinePath, measurements, reps) {
  const existing = loadBaseline(baselinePath)
  const metrics = existing?.metrics ? { ...existing.metrics } : {}
  for (const m of measurements) {
    metrics[m.id] = {
      medianMs: m.medianMs,
      digest: m.digest,
      workSummary: m.workSummary,
    }
  }
  const doc = {
    schemaVersion: BASELINE_SCHEMA_VERSION,
    updatedAt: new Date().toISOString(),
    platform: process.platform,
    arch: process.arch,
    nodeVersion: process.version,
    defaultReps: reps,
    metrics,
  }
  writeFileSync(baselinePath, JSON.stringify(doc, null, 2) + '\n', 'utf8')
}

function compareAgainstBaseline(measurements, baseline, thresholdPct) {
  return measurements.map((m) => {
    const base = baseline?.metrics?.[m.id]
    if (!base) {
      return {
        ...m,
        baselineMs: null,
        baselineDigest: null,
        deltaPct: null,
        status: 'no-baseline',
      }
    }
    const deltaPct = base.medianMs > 0 ? round2(((m.medianMs - base.medianMs) / base.medianMs) * 100) : 0
    let status = 'ok'
    if (m.checkDigest && base.digest && m.digest !== base.digest) status = 'digest-mismatch'
    else if (deltaPct > thresholdPct) status = 'regressed'
    return {
      ...m,
      baselineMs: base.medianMs,
      baselineDigest: base.digest,
      deltaPct,
      status,
    }
  })
}

function printHumanReport(report, strict) {
  console.log(
    `dsh-plugins micro-bench | Node ${process.version} | reps=${report.reps} | threshold=+${report.thresholdPct}% | wall=${report.wallTimeMs}ms (budget <${report.wallBudgetMs}ms)`,
  )
  if (report.baselineUpdated) {
    console.log(`Baseline updated: ${report.baselinePath}`)
  }
  console.log(
    'Metric'.padEnd(34)
    + 'Median'.padStart(10)
    + 'Base'.padStart(10)
    + 'Delta'.padStart(10)
    + 'Range(ms)'.padStart(18)
    + '  Status',
  )
  for (const c of report.comparisons) {
    const baseStr = c.baselineMs === null ? '-' : `${c.baselineMs.toFixed(2)}ms`
    const deltaStr = c.deltaPct === null ? '-' : `${c.deltaPct >= 0 ? '+' : ''}${c.deltaPct.toFixed(1)}%`
    const rangeStr = `[${c.minMs.toFixed(1)}..${c.maxMs.toFixed(1)}]`
    const tag = c.status === 'ok'
      ? 'OK'
      : c.status === 'regressed'
        ? `WARN (>+${report.thresholdPct}%)`
        : c.status === 'digest-mismatch'
          ? `FAIL (digest ${c.digest} != ${c.baselineDigest})`
          : 'NO_BASELINE'
    console.log(
      c.id.padEnd(34)
      + `${c.medianMs.toFixed(2)}ms`.padStart(10)
      + baseStr.padStart(10)
      + deltaStr.padStart(10)
      + rangeStr.padStart(18)
      + `  ${tag}`,
    )
  }
  if (report.parityErrorCount > 0) {
    console.error(`[FAIL] ${report.parityErrorCount} metric(s) drifted from locked parity digest.`)
  }
  if (report.regressionCount > 0) {
    const level = strict ? 'FAIL' : 'WARN'
    console.warn(`[${level}] ${report.regressionCount} metric(s) regressed by more than +${report.thresholdPct}% vs baseline.`)
  }
  if (report.wallExceeded) {
    const level = strict ? 'FAIL' : 'WARN'
    console.warn(`[${level}] Wall time ${report.wallTimeMs}ms exceeded budget ${report.wallBudgetMs}ms.`)
  }
}

async function main() {
  const wallStart = performance.now()
  const options = parseArgs(process.argv.slice(2))

  const [
    tbStateMod,
    tbFsMod,
    cosStateMod,
    cosNeedsYouMod,
    piEditMod,
    erEnvMod,
    erRulesMod,
    sgSmartMod,
  ] = await Promise.all([
    importPkg('packages/task-board/lib/state.js'),
    importPkg('packages/task-board/lib/fs-store.js'),
    importPkg('packages/chief-of-staff/lib/state.js'),
    importPkg('packages/chief-of-staff/lib/needs-you.js'),
    importPkg('packages/pi-tools/lib/edit-matcher.js'),
    importPkg('packages/event-router/lib/envelope.js'),
    importPkg('packages/event-router/lib/rules.js'),
    importPkg('packages/session-groups/lib/smart-rules.js'),
  ])

  const rawBoard = buildBoardFixture(500)
  const normBoard = tbStateMod.normalizeState(rawBoard)
  const serializedTaskDocs = normBoard.tasks.map(t => tbFsMod.serializeTaskMd(normBoard, t))
  const cosFix = buildCosFixture(normBoard)
  const editFix = buildEditMatcherFixture()
  const erFix = buildEventRouterFixture()
  const sgFix = buildSmartGroupsFixture()
  const clientBundles = loadClientBundleSources()

  const cosRetiredIndex = {
    version: 1,
    entries: cosFix.retiredIndex.map((line, i) => {
      const nf = cosStateMod.normalizeFactKey(line)
      return { factKey: nf.factKey, normalized: nf.normalized, line, retiredAt: FIXED_NOW - i * 1000 }
    }),
  }

  const smartGroups = sgFix.ruleExprs.map((spec, idx) => ({
    id: `sg_${idx}`,
    name: `Smart Group ${idx}`,
    kind: 'smart',
    ruleMatch: spec.match,
    rules: spec.rules,
  }))

  const normErRules = erRulesMod.normalizeRulesDoc(erFix.rulesDoc)
  const normErState = erRulesMod.normalizeStateDoc(erFix.stateDoc, FIXED_NOW)
  const projKeys = normBoard.projects.map(p => p.key)
  const bigTaskText = Array.from(
    { length: 120 },
    (_, i) => `Line ${i}: Discussing DP-${(i % 90) + 1} and DSH-${(i % 70) + 1}, blocked by OPS-${(i % 40) + 1}, see also UI-${(i % 30) + 1} and DOC-${(i % 20) + 1}. No match: HTTP-200 UTF-8 SHA-256.`,
  ).join('\n')

  const taskQueries = [
    {},
    { project: 'DP' },
    { project: 'DSH', query: 'parser' },
    { label: 'performance', includeClosed: true },
    { stage: 'Review' },
    { query: 'worker', includeClosed: true },
    { query: 'DP-12' },
    { category: 'completed' },
  ]
  const nextBoardForUnblock = {
    ...normBoard,
    tasks: normBoard.tasks.map((t, idx) => (idx === 10 ? { ...t, statusId: 'stg_done' } : t)),
  }
  const dshDesk = cosFix.desks[1]
  const dshDeskInbox = cosFix.inbox.filter(e => e.deskId === dshDesk.id && !e.consumed)

  let compileNonce = 0
  const suites = [
    {
      id: 'tb_frontmatter_500_ms',
      batchSize: 6,
      workSummary: '6x (500 parseFrontmatterDoc + 500 serializeTaskMd)',
      run: () => {
        let fieldCount = 0
        let totalLen = 0
        const sampleKeys = []
        for (let i = 0; i < serializedTaskDocs.length; i += 1) {
          const parsed = tbFsMod.parseFrontmatterDoc(serializedTaskDocs[i])
          const fm = parsed.frontmatter || parsed.data || {}
          fieldCount += Object.keys(fm).length
          const md = tbFsMod.serializeTaskMd(normBoard, normBoard.tasks[i])
          totalLen += md.length
          if (i === 0 || i === 250 || i === 499) {
            sampleKeys.push([fm.id, fm.stage, (fm.links || []).length, parsed.body.length, sha256Short(md)])
          }
        }
        return { fieldCount, totalLen, sampleKeys }
      },
    },
    {
      id: 'tb_query_and_deps_500_ms',
      batchSize: 16,
      workSummary: '16x (normalizeState + 8 queries + dep indexes + findTaskIds on 500 tasks)',
      run: () => {
        const res = tbStateMod.normalizeState(rawBoard)
        const counts = []
        for (const q of taskQueries) {
          counts.push(tbStateMod.queryTasks(normBoard, q, cosFix.runtimeSnapshot.sessions).length)
        }
        const indexes = tbStateMod.buildDependencyIndexes(normBoard)
        let blocked = 0
        for (const t of normBoard.tasks) {
          if (tbStateMod.getTaskDependencyState(normBoard, t, indexes).isBlockedByDeps) blocked += 1
        }
        const newly = tbStateMod.findNewlyUnblockedTasks(normBoard, nextBoardForUnblock)
        const ids = tbStateMod.findTaskIds(bigTaskText, projKeys)
        return { tasks: res.tasks.length, counts, blocked, newly: newly.length, ids: ids.length }
      },
    },
    {
      id: 'cos_overview_and_needs_you_ms',
      batchSize: 20,
      workSummary: '20x (5 desk overviews + display indexes + 80 action resolutions + needs-you queue + turn delta)',
      run: () => {
        const fps = []
        let dshBuckets = null
        for (const desk of cosFix.desks) {
          const b = cosStateMod.collectOverviewBucketsForDesk(
            desk,
            cosFix.registry,
            normBoard,
            cosFix.runtimeSnapshot,
            cosFix.dispatches,
            cosFix.inbox,
            cosFix.stallSnapshot,
            cosFix.prWatches,
          )
          if (desk.id === dshDesk.id) dshBuckets = b
          fps.push([desk.id, b.activeWorkers?.length || 0, b.awaitingReview?.length || 0, cosStateMod.computeWorkFingerprint(b)])
        }
        const idx = cosStateMod.buildDisplayIndexes({
          board: normBoard,
          artifacts: cosFix.artifacts,
          routines: normBoard.routines,
          schedules: [],
          now: FIXED_NOW,
          desk: dshDesk,
          desks: cosFix.desks,
          registry: cosFix.registry,
          dispatches: cosFix.dispatches,
          runtime: cosFix.runtimeSnapshot,
        })
        const resolved = cosFix.actionItems.map(item => cosStateMod.resolveActionDisplay(item, dshDesk, idx))
        const queue = cosNeedsYouMod.buildUnifiedNeedsYouQueue({
          deskId: dshDesk.id,
          storedItems: cosFix.actionItems,
          buckets: dshBuckets,
          githubPrs: [],
          prWatches: cosFix.prWatches,
          boardState: normBoard,
          now: FIXED_NOW,
        })
        const delta = cosStateMod.buildTurnContextDelta({
          desk: dshDesk,
          buckets: dshBuckets,
          inbox: dshDeskInbox,
          prevWorkKey: 'stale-key',
          prevIdleKey: 'stale-idle',
        })
        return {
          fps,
          resolvedHash: sha256Short(stableStringify(resolved)),
          active: queue.active?.length || 0,
          queueFp: cosNeedsYouMod.computeNeedsYouStateFingerprint(queue),
          deltaChanged: Boolean(delta?.changed),
        }
      },
    },
    {
      id: 'cos_retired_fact_and_receipt_ms',
      batchSize: 9,
      workSummary: '9x (100x250 retired fact match + 200 worker receipts + 40 redact payloads)',
      run: () => {
        let matched = 0
        for (const c of cosFix.candidateFacts) {
          if (cosStateMod.findRetiredFactMatch(c, cosRetiredIndex)) matched += 1
        }
        let validReceipts = 0
        for (const reply of cosFix.workerReplies) {
          if (cosStateMod.parseWorkerReceipt(reply)) validReceipts += 1
        }
        const redacted = cosFix.inspectPayloads.map(p => cosStateMod.redactWorkerInspectValue(p))
        return { matched, validReceipts, redactedHash: sha256Short(stableStringify(redacted)) }
      },
    },
    {
      id: 'pi_edit_matcher_batch_ms',
      batchSize: 12,
      workSummary: '12x (exact + ellipsis + fuzzy edit batches on 2,000-line JS module)',
      run: () => {
        const r1 = piEditMod.resolveEditBatch(editFix.source, editFix.edits, { path: 'sample.js', allowFuzzy: true })
        const r2 = piEditMod.resolveEditBatch(editFix.source, editFix.fuzzyEdits, { path: 'sample.js', allowFuzzy: true })
        return {
          r1Ok: r1.ok,
          r1Hash: r1.newContent ? sha256Short(r1.newContent) : null,
          r2Ok: r2.ok,
          r2Hash: r2.newContent ? sha256Short(r2.newContent) : sha256Short(stableStringify(r2.error?.structuredContent || null)),
        }
      },
    },
    {
      id: 'er_redact_and_rules_ms',
      batchSize: 50,
      workSummary: '50x (200 event envelopes redacted + evaluated against 30 rules)',
      run: () => {
        let wake = 0
        let autoExec = 0
        let digest = 0
        let silent = 0
        for (let i = 0; i < erFix.rawEvents.length; i += 1) {
          const env = erEnvMod.createEnvelope(erFix.rawEvents[i])
          const dec = erRulesMod.evaluateRules(env, normErRules, normErState, FIXED_NOW)
          const att = dec?.attention || 'silent'
          if (att === 'wake_owner') wake += 1
          else if (att === 'auto_exec') autoExec += 1
          else if (att === 'digest') digest += 1
          else silent += 1
        }
        return { wake, autoExec, digest, silent }
      },
    },
    {
      id: 'sg_smart_groups_500_ms',
      batchSize: 60,
      workSummary: '60x (12 smart groups x 500 sessions = 360,000 rule evaluations)',
      run: () => {
        const counts = []
        const heads = []
        for (const grp of smartGroups) {
          const matched = sgSmartMod.evaluateSmartGroup(grp, sgFix.sessions, sgFix.facetsBySession, sgFix.groupedIds, FIXED_NOW)
          const ids = Array.isArray(matched) ? matched : [...(matched || [])]
          counts.push(ids.length)
          heads.push(ids.slice(0, 2))
        }
        return { counts, heads }
      },
    },
    {
      id: 'client_bundles_compile_ms',
      batchSize: 1,
      checkDigest: false,
      workSummary: `V8 cold syntax compile across ${clientBundles.files.length} first-party client bundles`,
      run: () => {
        compileNonce += 1
        const suffix = `\nvoid ${compileNonce};`
        let compiled = 0
        for (const entry of clientBundles.files) {
          let script = null
          try {
            script = new vm.Script(`${entry.code}${suffix}`, { filename: `${entry.filename}#${compileNonce}` })
          } catch {
            script = new vm.Script(`${entry.wrapped}${suffix}`, { filename: `${entry.filename}#${compileNonce}` })
          }
          if (script) compiled += 1
        }
        if (compiled !== clientBundles.files.length || compiled === 0) {
          throw new Error(`Expected ${clientBundles.files.length} compiled bundles, got ${compiled}`)
        }
        return { compiled }
      },
    },
  ]

  const selected = options.only ? suites.filter(s => options.only.has(s.id)) : suites
  if (selected.length === 0) {
    throw new Error(`No benchmark metrics matched --only=${[...(options.only || [])].join(',')}`)
  }

  const measurements = selected.map(suite =>
    measureMetric(suite.id, suite.workSummary, suite.run, {
      reps: options.reps,
      batchSize: suite.batchSize,
      warmup: 2,
      checkDigest: suite.checkDigest !== false,
    }),
  )

  if (options.updateBaseline) {
    saveBaseline(options.baselinePath, measurements, options.reps)
  }

  const baseline = loadBaseline(options.baselinePath)
  const comparisons = compareAgainstBaseline(measurements, baseline, options.thresholdPct)
  const wallTimeMs = round2(performance.now() - wallStart)
  const wallExceeded = wallTimeMs >= WALL_BUDGET_MS
  const parityErrorCount = comparisons.filter(c => c.status === 'digest-mismatch').length
  const regressionCount = comparisons.filter(c => c.status === 'regressed').length

  let status = 'ok'
  if (parityErrorCount > 0) status = 'error'
  else if (regressionCount > 0 || wallExceeded) status = 'warn'

  const report = {
    status,
    wallTimeMs,
    wallBudgetMs: WALL_BUDGET_MS,
    wallExceeded,
    thresholdPct: options.thresholdPct,
    reps: options.reps,
    baselinePath: options.baselinePath,
    baselineUpdated: options.updateBaseline,
    regressionCount,
    parityErrorCount,
    comparisons,
  }

  if (options.json) {
    console.log(JSON.stringify(report, null, 2))
  } else {
    printHumanReport(report, options.strict)
  }

  if (parityErrorCount > 0) process.exit(1)
  if ((regressionCount > 0 || wallExceeded) && options.strict) process.exit(1)
}

main().catch((error) => {
  console.error(error instanceof Error ? error.stack ?? error.message : String(error))
  process.exit(1)
})
