import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  MAX_RULES_PER_GROUP,
  evaluateRule,
  evaluateSmartGroup,
  formatRuleExpr,
  groupUnavailableNamespaces,
  normalizeRuleObject,
  normalizeRulesList,
  parseRuleExpr,
} from '../lib/smart-rules.js'

test('parseRuleExpr, normalizeRuleObject, and normalizeRulesList validate syntax, types, options, and limits', () => {
  const okBool = parseRuleExpr('status.pending = true')
  assert.equal(okBool.ok, true)
  assert.deepEqual(okBool.rule, { field: 'status.pending', op: '=', value: 'true' })
  assert.equal(formatRuleExpr(okBool.rule), 'status.pending = true')

  const okIn = parseRuleExpr('origin in schedule, paseo, schedule')
  assert.equal(okIn.ok, true)
  assert.equal(okIn.expr, 'origin in schedule,paseo')

  assert.equal(parseRuleExpr('unknown.field = true').ok, false)
  assert.equal(parseRuleExpr('status.pending != true').ok, false)
  assert.equal(parseRuleExpr('status.pending = maybe').ok, false)
  assert.equal(parseRuleExpr('updatedWithinHours <= -5').ok, false)
  assert.equal(parseRuleExpr('updatedWithinHours <= abc').ok, false)
  assert.equal(parseRuleExpr('board.priority = critical').ok, false)
  assert.equal(parseRuleExpr('title contains line1\nline2').ok, false)
  assert.equal(normalizeRuleObject({ field: 'origin', op: 'in', value: 'main,bogus' }).ok, false)

  assert.equal(normalizeRulesList([]).ok, false)
  const deduped = normalizeRulesList(['status.pending = true', 'status.pending = true', 'board.stale = true'])
  assert.equal(deduped.ok, true)
  assert.deepEqual(deduped.exprs, ['status.pending = true', 'board.stale = true'])

  const tooMany = Array.from({ length: MAX_RULES_PER_GROUP + 1 }, (_, i) => `title contains k${i}`)
  assert.equal(normalizeRulesList(tooMany).ok, false)
})

test('evaluateRule covers host, board, github, annotations, roles, and paseo facets with edge cases', () => {
  const now = 100 * 3_600_000
  const session = {
    id: 's-1',
    title: 'Fix Payment Race',
    origin: 'main',
    running: true,
    pendingKind: 'approval',
    updatedAt: now - 12 * 3_600_000,
  }
  const facets = {
    host: { repo: 'dsh-plugins', extraRepos: ['deepseek-harness'], isScheduled: false, agentPreset: 'dsh' },
    board: {
      linked: true,
      projectKey: 'DP',
      projectName: 'DSH Plugins',
      stageCategory: 'started',
      stageName: 'In Progress',
      priority: 'high',
      labels: ['backend', 'urgent-fix'],
      stale: true,
      fromRoutine: false,
      hasGithubLink: true,
    },
    github: {
      linked: true,
      repos: ['seefs001/dsh-plugins'],
      hasOpenPr: true,
      hasOpenIssue: false,
      ci: 'failed',
    },
    annotations: { pendingCount: 2 },
    roles: { roleId: 'code-reviewer', roleName: 'Code Reviewer' },
    paseo: { isRun: true, trigger: 'nightly-audit', outcome: 'failed' },
  }
  const groupedIds = new Set(['s-grouped'])

  assert.equal(evaluateRule('repo = DSH-PLUGINS', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('repo contains harness', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('title contains payment', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('title not_contains billing', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('origin in paseo,schedule', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('status.running = true', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('status.pending = true', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('status.pendingKind = approval', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('updatedWithinHours <= 24', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('updatedWithinHours >= 24', session, facets, groupedIds, now), false)
  assert.equal(evaluateRule('ungrouped = true', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('agentPreset = dsh', session, facets, groupedIds, now), true)

  assert.equal(evaluateRule('board.linked = true', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('board.project = DP', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('board.stageCategory in started,completed', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('board.priority = high', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('board.label contains urgent', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('board.stale = true', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('board.hasGithubLink = true', session, facets, groupedIds, now), true)

  assert.equal(evaluateRule('github.ci = failed', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('github.repo contains dsh-plugins', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('annotations.hasPending = true', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('roles.id = code-reviewer', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('paseo.isRun = true', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('paseo.trigger contains audit', session, facets, groupedIds, now), true)
  assert.equal(evaluateRule('paseo.outcome = failed', session, facets, groupedIds, now), true)

  const emptySession = { id: 's-empty', title: '', origin: 'main', updatedAt: 0 }
  assert.equal(evaluateRule('updatedWithinHours <= 10', emptySession, null, groupedIds, now), false)
  assert.equal(evaluateRule('github.ci = none', emptySession, null, groupedIds, now), true)
  assert.equal(evaluateRule('origin = main', emptySession, null, groupedIds, now), true)
  assert.equal(evaluateRule('repo != foo', emptySession, null, groupedIds, now), false)
})

test('evaluateSmartGroup applies all/any semantics, skips blank/subagent sessions, and detects missing namespaces', () => {
  const now = 50 * 3_600_000
  const sessions = [
    { id: 's-1', title: 'CI failure', updatedAt: now - 3_600_000, pendingKind: 'approval' },
    { id: 's-2', title: 'Plain chat', updatedAt: now - 3_600_000 },
    { id: 's-blank', title: 'Blank', blank: true, pendingKind: 'approval' },
    { id: 's-sub', title: 'Subagent', origin: 'subagent', pendingKind: 'approval' },
  ]
  const facetsBySession = {
    's-1': { github: { ci: 'failed' }, board: { stale: false } },
    's-2': { github: { ci: 'passed' }, board: { stale: true } },
  }

  const anyGroup = {
    kind: 'smart',
    ruleMatch: 'any',
    rules: ['status.pending = true', 'board.stale = true'],
  }
  assert.deepEqual(evaluateSmartGroup(anyGroup, sessions, facetsBySession, new Set(), now), ['s-1', 's-2'])

  const allGroup = {
    kind: 'smart',
    ruleMatch: 'all',
    rules: ['status.pending = true', 'github.ci = failed'],
  }
  assert.deepEqual(evaluateSmartGroup(allGroup, sessions, facetsBySession, new Set(), now), ['s-1'])
  assert.deepEqual(evaluateSmartGroup({ kind: 'manual', rules: ['status.pending = true'] }, sessions, facetsBySession, new Set(), now), [])

  assert.deepEqual(
    groupUnavailableNamespaces(
      { kind: 'smart', rules: ['status.pending = true', 'board.stale = true', 'github.ci = failed'] },
      ['host', 'board'],
    ),
    ['github'],
  )
})
