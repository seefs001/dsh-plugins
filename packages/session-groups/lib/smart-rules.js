export const MAX_RULES_PER_GROUP = 20
export const MAX_DESCRIPTION = 200
export const RULE_MATCH_MODES = ['all', 'any']
export const RULE_OPERATORS = ['=', '!=', 'in', 'contains', 'not_contains', '<=', '>=']

export const RULE_FIELD_DEFS = [
  { key: 'repo', namespace: 'host', type: 'enum', ops: ['=', '!=', 'in', 'contains'] },
  { key: 'title', namespace: 'host', type: 'string', ops: ['contains', 'not_contains'] },
  { key: 'origin', namespace: 'host', type: 'enum', ops: ['=', '!=', 'in'], options: ['main', 'side', 'schedule', 'paseo'] },
  { key: 'status.running', namespace: 'host', type: 'boolean', ops: ['='] },
  { key: 'status.pending', namespace: 'host', type: 'boolean', ops: ['='] },
  { key: 'status.pendingKind', namespace: 'host', type: 'enum', ops: ['=', 'in'], options: ['approval', 'plan', 'question'] },
  { key: 'updatedWithinHours', namespace: 'host', type: 'number', ops: ['<=', '>='] },
  { key: 'ungrouped', namespace: 'host', type: 'boolean', ops: ['='] },
  { key: 'agentPreset', namespace: 'host', type: 'enum', ops: ['=', '!=', 'in'] },
  { key: 'board.linked', namespace: 'board', type: 'boolean', ops: ['='] },
  { key: 'board.project', namespace: 'board', type: 'enum', ops: ['=', '!=', 'in'] },
  { key: 'board.stageCategory', namespace: 'board', type: 'enum', ops: ['=', '!=', 'in'], options: ['unstarted', 'started', 'completed', 'cancelled'] },
  { key: 'board.stage', namespace: 'board', type: 'enum', ops: ['=', '!=', 'in'] },
  { key: 'board.priority', namespace: 'board', type: 'enum', ops: ['=', '!=', 'in'], options: ['urgent', 'high', 'medium', 'low', 'none'] },
  { key: 'board.label', namespace: 'board', type: 'enum', ops: ['contains', 'in'] },
  { key: 'board.stale', namespace: 'board', type: 'boolean', ops: ['='] },
  { key: 'board.fromRoutine', namespace: 'board', type: 'boolean', ops: ['='] },
  { key: 'board.hasGithubLink', namespace: 'board', type: 'boolean', ops: ['='] },
  { key: 'github.linked', namespace: 'github', type: 'boolean', ops: ['='] },
  { key: 'github.repo', namespace: 'github', type: 'enum', ops: ['=', 'contains', 'in'] },
  { key: 'github.hasOpenPr', namespace: 'github', type: 'boolean', ops: ['='] },
  { key: 'github.hasOpenIssue', namespace: 'github', type: 'boolean', ops: ['='] },
  { key: 'github.ci', namespace: 'github', type: 'enum', ops: ['=', '!=', 'in'], options: ['failed', 'pending', 'passed', 'none'] },
  { key: 'annotations.hasPending', namespace: 'annotations', type: 'boolean', ops: ['='] },
  { key: 'roles.id', namespace: 'roles', type: 'enum', ops: ['=', '!=', 'in'] },
  { key: 'paseo.isRun', namespace: 'paseo', type: 'boolean', ops: ['='] },
  { key: 'paseo.trigger', namespace: 'paseo', type: 'enum', ops: ['=', 'contains', 'in'] },
  { key: 'paseo.outcome', namespace: 'paseo', type: 'enum', ops: ['=', '!=', 'in'], options: ['running', 'finished', 'failed', 'canceled'] },
]

export const RULE_FIELD_MAP = new Map(RULE_FIELD_DEFS.map(def => [def.key, def]))

export const SMART_PRESETS = [
  {
    id: 'inbox',
    nameEn: 'Needs my action',
    nameZh: '待我处理',
    descriptionEn: 'Waiting prompts, unsent annotations, stale specs, or failed PR checks.',
    descriptionZh: '汇聚待审批/待回答、未提交批注、过期规格与 CI 失败的 PR 会话。',
    ruleMatch: 'any',
    rules: [
      'status.pending = true',
      'annotations.hasPending = true',
      'board.stale = true',
      'github.ci = failed',
    ],
  },
  {
    id: 'automation',
    nameEn: 'Automation runs',
    nameZh: '自动化运行',
    descriptionEn: 'Scheduled jobs, Paseo Hub trigger runs, and board routine sessions.',
    descriptionZh: '自动聚合定时任务、Paseo Hub 远程触发与看板例行任务产生的会话。',
    ruleMatch: 'any',
    rules: [
      'origin in schedule,paseo',
      'board.fromRoutine = true',
    ],
  },
  {
    id: 'github-work',
    nameEn: 'PRs & Issues',
    nameZh: 'PR 与 Issue',
    descriptionEn: 'Conversations linked to open GitHub PRs, open issues, or board tasks with GitHub links.',
    descriptionZh: '自动汇总关联了开放 PR、Issue 或含 GitHub 外链看板任务的会话。',
    ruleMatch: 'any',
    rules: [
      'github.hasOpenPr = true',
      'github.hasOpenIssue = true',
      'board.hasGithubLink = true',
    ],
  },
  {
    id: 'cleanup',
    nameEn: 'Ready to clean up',
    nameZh: '待收尾会话',
    descriptionEn: 'Conversations whose board task is completed/cancelled or inactive for more than 7 days.',
    descriptionZh: '筛出关联任务已完结或超过 7 天未活跃的会话，便于定期归档整理。',
    ruleMatch: 'any',
    rules: [
      'board.stageCategory in completed,cancelled',
      'updatedWithinHours >= 168',
    ],
  },
]

const RULE_EXPR_RE = /^([a-zA-Z][a-zA-Z0-9_.]*)\s+(=|!=|in|contains|not_contains|<=|>=)\s+(.+)$/

export function parseRuleExpr(raw) {
  if (typeof raw === 'object' && raw !== null && !Array.isArray(raw)) {
    return normalizeRuleObject(raw)
  }
  if (typeof raw !== 'string') return { ok: false, error: 'Rule must be a string expression' }
  const trimmed = raw.trim()
  if (!trimmed || trimmed.length > 300 || trimmed.includes('\n') || trimmed.includes('\r')) {
    return { ok: false, error: 'Rule must be a single-line string (1..300 chars)' }
  }
  const match = RULE_EXPR_RE.exec(trimmed)
  if (!match) {
    return { ok: false, error: `Invalid rule syntax "${trimmed}". Expected "<field> <op> <value>"` }
  }
  return normalizeRuleObject({ field: match[1], op: match[2], value: match[3].trim() })
}

export function normalizeRuleObject(raw) {
  const field = typeof raw?.field === 'string' ? raw.field.trim() : ''
  const op = typeof raw?.op === 'string' ? raw.op.trim() : ''
  const value = raw?.value === undefined || raw?.value === null ? '' : String(raw.value).trim()
  const def = RULE_FIELD_MAP.get(field)
  if (!def) {
    return { ok: false, error: `Unknown rule field "${field}"` }
  }
  if (!def.ops.includes(op)) {
    return { ok: false, error: `Operator "${op}" is not supported for field "${field}" (allowed: ${def.ops.join(', ')})` }
  }
  if (!value || value.length > 200 || value.includes('\n') || value.includes('\r')) {
    return { ok: false, error: `Rule value for "${field}" must be a non-empty single-line value` }
  }
  if (def.type === 'boolean' && value !== 'true' && value !== 'false') {
    return { ok: false, error: `Field "${field}" requires "true" or "false"` }
  }
  if (def.type === 'number') {
    const num = Number(value)
    if (!Number.isFinite(num) || num < 0) {
      return { ok: false, error: `Field "${field}" requires a non-negative number` }
    }
  }
  if (def.options) {
    const parts = op === 'in' ? value.split(',').map(s => s.trim()).filter(Boolean) : [value]
    if (parts.length === 0) return { ok: false, error: `Field "${field}" requires at least one value` }
    for (const part of parts) {
      if (!def.options.includes(part)) {
        return { ok: false, error: `Value "${part}" is not allowed for "${field}" (allowed: ${def.options.join(', ')})` }
      }
    }
  }
  const canonicalValue = op === 'in'
    ? [...new Set(value.split(',').map(s => s.trim()).filter(Boolean))].join(',')
    : value
  if (!canonicalValue) {
    return { ok: false, error: `Rule value for "${field}" cannot be empty` }
  }
  return {
    ok: true,
    rule: { field, op, value: canonicalValue },
    expr: `${field} ${op} ${canonicalValue}`,
  }
}

export function formatRuleExpr(rule) {
  if (typeof rule === 'string') return rule.trim()
  return `${rule.field} ${rule.op} ${rule.value}`
}

export function normalizeRulesList(rawRules) {
  if (!Array.isArray(rawRules)) {
    return { ok: false, error: 'rules must be an array' }
  }
  if (rawRules.length === 0) {
    return { ok: false, error: 'Smart group requires at least 1 rule' }
  }
  if (rawRules.length > MAX_RULES_PER_GROUP) {
    return { ok: false, error: `At most ${MAX_RULES_PER_GROUP} rules are allowed per smart group` }
  }
  const exprs = []
  const parsed = []
  const seen = new Set()
  for (const item of rawRules) {
    const check = parseRuleExpr(item)
    if (!check.ok) return check
    if (seen.has(check.expr)) continue
    seen.add(check.expr)
    exprs.push(check.expr)
    parsed.push(check.rule)
  }
  return { ok: true, exprs, parsed }
}

function readFieldValues(field, session, facets, groupedIds, nowMs) {
  const b = facets?.board ?? null
  const g = facets?.github ?? null
  const a = facets?.annotations ?? null
  const r = facets?.roles ?? null
  const p = facets?.paseo ?? null
  const h = facets?.host ?? null

  switch (field) {
    case 'repo': {
      const vals = []
      if (h?.repo) vals.push(h.repo)
      if (Array.isArray(h?.extraRepos)) vals.push(...h.extraRepos)
      return vals
    }
    case 'title':
      return [session.displayTitle || session.title || '']
    case 'origin': {
      const out = []
      if (p?.isRun) out.push('paseo')
      if (h?.isScheduled) out.push('schedule')
      if (session.origin === 'side') out.push('side')
      if (out.length === 0) out.push('main')
      return out
    }
    case 'status.running':
      return [Boolean(session.running)]
    case 'status.pending':
      return [Boolean(session.pendingKind)]
    case 'status.pendingKind':
      return session.pendingKind ? [session.pendingKind] : []
    case 'updatedWithinHours': {
      const updated = Number(session.updatedAt ?? 0)
      if (!Number.isFinite(updated) || updated <= 0) return [Infinity]
      return [Math.max(0, (nowMs - updated) / 3_600_000)]
    }
    case 'ungrouped':
      return [!groupedIds.has(session.id)]
    case 'agentPreset':
      return h?.agentPreset ? [h.agentPreset] : []
    case 'board.linked':
      return [Boolean(b?.linked)]
    case 'board.project':
      return [b?.projectKey, b?.projectName].filter(Boolean)
    case 'board.stageCategory':
      return b?.stageCategory ? [b.stageCategory] : []
    case 'board.stage':
      return b?.stageName ? [b.stageName] : []
    case 'board.priority':
      return b?.priority ? [b.priority] : []
    case 'board.label':
      return Array.isArray(b?.labels) ? b.labels : []
    case 'board.stale':
      return [Boolean(b?.stale)]
    case 'board.fromRoutine':
      return [Boolean(b?.fromRoutine)]
    case 'board.hasGithubLink':
      return [Boolean(b?.hasGithubLink)]
    case 'github.linked':
      return [Boolean(g?.linked)]
    case 'github.repo':
      return Array.isArray(g?.repos) ? g.repos : []
    case 'github.hasOpenPr':
      return [Boolean(g?.hasOpenPr)]
    case 'github.hasOpenIssue':
      return [Boolean(g?.hasOpenIssue)]
    case 'github.ci':
      return [g?.ci || 'none']
    case 'annotations.hasPending':
      return [Boolean(a?.pendingCount > 0)]
    case 'roles.id':
      return [r?.roleId, r?.roleName].filter(Boolean)
    case 'paseo.isRun':
      return [Boolean(p?.isRun)]
    case 'paseo.trigger':
      return p?.trigger ? [p.trigger] : []
    case 'paseo.outcome':
      return p?.outcome ? [p.outcome] : []
    default:
      return []
  }
}

function compileRule(ruleObj) {
  const { field, op, value } = ruleObj
  const def = RULE_FIELD_MAP.get(field)
  if (!def) return null
  if (def.type === 'boolean') {
    return { field, op, type: 'boolean', expectedBool: value === 'true', expectedNum: NaN, lowerTarget: '', inSet: null }
  }
  if (def.type === 'number') {
    return { field, op, type: 'number', expectedBool: false, expectedNum: Number(value), lowerTarget: '', inSet: null }
  }
  const lowerTarget = value.toLowerCase()
  let inSet = null
  if (op === 'in') {
    inSet = new Set()
    const parts = lowerTarget.split(',')
    for (let i = 0; i < parts.length; i += 1) {
      const part = parts[i].trim()
      if (part) inSet.add(part)
    }
  }
  return { field, op, type: def.type, expectedBool: false, expectedNum: NaN, lowerTarget, inSet }
}

function matchStringSingle(op, rawVal, lowerTarget, inSet) {
  const v = String(rawVal).toLowerCase()
  switch (op) {
    case '=': return v === lowerTarget
    case '!=': return v !== lowerTarget
    case 'in': return inSet.has(v)
    case 'contains': return v.includes(lowerTarget)
    case 'not_contains': return !v.includes(lowerTarget)
    default: return false
  }
}

function matchStringList(op, values, lowerTarget, inSet) {
  const len = values.length
  switch (op) {
    case '=':
      for (let i = 0; i < len; i += 1) {
        if (String(values[i]).toLowerCase() === lowerTarget) return true
      }
      return false
    case '!=':
      if (len === 0) return false
      for (let i = 0; i < len; i += 1) {
        if (String(values[i]).toLowerCase() === lowerTarget) return false
      }
      return true
    case 'in':
      for (let i = 0; i < len; i += 1) {
        if (inSet.has(String(values[i]).toLowerCase())) return true
      }
      return false
    case 'contains':
      for (let i = 0; i < len; i += 1) {
        if (String(values[i]).toLowerCase().includes(lowerTarget)) return true
      }
      return false
    case 'not_contains':
      for (let i = 0; i < len; i += 1) {
        if (String(values[i]).toLowerCase().includes(lowerTarget)) return false
      }
      return true
    default:
      return false
  }
}

function evaluateCompiledRule(compiled, session, facets, groupedIds, nowMs) {
  const { field, op, type, expectedBool, expectedNum, lowerTarget, inSet } = compiled
  if (type === 'boolean') {
    let actual = false
    switch (field) {
      case 'status.running': actual = Boolean(session.running); break
      case 'status.pending': actual = Boolean(session.pendingKind); break
      case 'ungrouped': actual = !groupedIds.has(session.id); break
      case 'board.linked': actual = Boolean(facets?.board?.linked); break
      case 'board.stale': actual = Boolean(facets?.board?.stale); break
      case 'board.fromRoutine': actual = Boolean(facets?.board?.fromRoutine); break
      case 'board.hasGithubLink': actual = Boolean(facets?.board?.hasGithubLink); break
      case 'github.linked': actual = Boolean(facets?.github?.linked); break
      case 'github.hasOpenPr': actual = Boolean(facets?.github?.hasOpenPr); break
      case 'github.hasOpenIssue': actual = Boolean(facets?.github?.hasOpenIssue); break
      case 'annotations.hasPending': actual = Boolean(facets?.annotations?.pendingCount > 0); break
      case 'paseo.isRun': actual = Boolean(facets?.paseo?.isRun); break
      default: actual = Boolean(readFieldValues(field, session, facets, groupedIds, nowMs)[0]); break
    }
    return actual === expectedBool
  }
  if (type === 'number') {
    if (!Number.isFinite(expectedNum)) return false
    let actual
    if (field === 'updatedWithinHours') {
      const updated = Number(session.updatedAt ?? 0)
      actual = !Number.isFinite(updated) || updated <= 0 ? Infinity : Math.max(0, (nowMs - updated) / 3_600_000)
    } else {
      actual = Number(readFieldValues(field, session, facets, groupedIds, nowMs)[0])
    }
    if (!Number.isFinite(actual)) return false
    if (op === '<=') return actual <= expectedNum
    if (op === '>=') return actual >= expectedNum
    return false
  }

  switch (field) {
    case 'title':
      return matchStringSingle(op, session.displayTitle || session.title || '', lowerTarget, inSet)
    case 'status.pendingKind':
      return session.pendingKind ? matchStringSingle(op, session.pendingKind, lowerTarget, inSet) : op === 'not_contains'
    case 'agentPreset': {
      const v = facets?.host?.agentPreset
      return v ? matchStringSingle(op, v, lowerTarget, inSet) : op === 'not_contains'
    }
    case 'board.stageCategory': {
      const v = facets?.board?.stageCategory
      return v ? matchStringSingle(op, v, lowerTarget, inSet) : op === 'not_contains'
    }
    case 'board.stage': {
      const v = facets?.board?.stageName
      return v ? matchStringSingle(op, v, lowerTarget, inSet) : op === 'not_contains'
    }
    case 'board.priority': {
      const v = facets?.board?.priority
      return v ? matchStringSingle(op, v, lowerTarget, inSet) : op === 'not_contains'
    }
    case 'github.ci':
      return matchStringSingle(op, facets?.github?.ci || 'none', lowerTarget, inSet)
    case 'paseo.trigger': {
      const v = facets?.paseo?.trigger
      return v ? matchStringSingle(op, v, lowerTarget, inSet) : op === 'not_contains'
    }
    case 'paseo.outcome': {
      const v = facets?.paseo?.outcome
      return v ? matchStringSingle(op, v, lowerTarget, inSet) : op === 'not_contains'
    }
    case 'board.label':
      return matchStringList(op, Array.isArray(facets?.board?.labels) ? facets.board.labels : [], lowerTarget, inSet)
    case 'github.repo':
      return matchStringList(op, Array.isArray(facets?.github?.repos) ? facets.github.repos : [], lowerTarget, inSet)
    default: {
      const values = readFieldValues(field, session, facets, groupedIds, nowMs)
      return matchStringList(op, values, lowerTarget, inSet)
    }
  }
}

export function evaluateRule(rule, session, facets, groupedIds, nowMs = Date.now()) {
  const parsed = typeof rule === 'string' ? parseRuleExpr(rule) : { ok: true, rule }
  if (!parsed.ok) return false
  const compiled = compileRule(parsed.rule)
  if (!compiled) return false
  return evaluateCompiledRule(compiled, session, facets, groupedIds, nowMs)
}

export function evaluateSmartGroup(group, sessions, facetsBySession, groupedIds, nowMs = Date.now()) {
  if (!group || group.kind !== 'smart' || !Array.isArray(group.rules) || group.rules.length === 0) {
    return []
  }
  const compiledRules = []
  for (let i = 0; i < group.rules.length; i += 1) {
    const check = parseRuleExpr(group.rules[i])
    if (check.ok) {
      const compiled = compileRule(check.rule)
      if (compiled) compiledRules.push(compiled)
    }
  }
  if (compiledRules.length === 0) return []
  const ruleLen = compiledRules.length
  const matchAll = group.ruleMatch !== 'any'
  const matched = []
  for (let s = 0; s < sessions.length; s += 1) {
    const session = sessions[s]
    if (!session || !session.id || session.blank || session.origin === 'subagent') continue
    const facets = facetsBySession[session.id] ?? null
    let ok = matchAll
    if (matchAll) {
      for (let r = 0; r < ruleLen; r += 1) {
        if (!evaluateCompiledRule(compiledRules[r], session, facets, groupedIds, nowMs)) {
          ok = false
          break
        }
      }
    } else {
      for (let r = 0; r < ruleLen; r += 1) {
        if (evaluateCompiledRule(compiledRules[r], session, facets, groupedIds, nowMs)) {
          ok = true
          break
        }
      }
    }
    if (ok) matched.push(session.id)
  }
  return matched
}

export function groupUnavailableNamespaces(group, availableNamespaces) {
  if (!group || group.kind !== 'smart' || !Array.isArray(group.rules)) return []
  const avail = new Set(availableNamespaces ?? ['host'])
  const missing = new Set()
  for (const expr of group.rules) {
    const check = parseRuleExpr(expr)
    if (!check.ok) continue
    const def = RULE_FIELD_MAP.get(check.rule.field)
    if (def && def.namespace !== 'host' && !avail.has(def.namespace)) {
      missing.add(def.namespace)
    }
  }
  return [...missing]
}
