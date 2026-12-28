import { DESK_COLORS, DESK_SCOPES, AUTO_WAKE_POLICIES, normalizeDispatchDefaults } from './state.js'

export const MAX_CUSTOM_TEMPLATES = 24
export const TEMPLATE_ID_RE = /^[a-z0-9][a-z0-9_-]{0,47}$/

const cleanStr = (v, max = 240) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

const cleanStringList = (raw, maxItems = 16, maxLen = 64) => {
  if (!Array.isArray(raw)) return []
  const seen = new Set()
  const out = []
  for (const item of raw) {
    const s = cleanStr(item, maxLen)
    if (!s || seen.has(s)) continue
    seen.add(s)
    out.push(s)
    if (out.length >= maxItems) break
  }
  return out
}

const normalizeTemplateLoop = raw => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const loopId = cleanStr(raw.loopId, 48).toLowerCase().replace(/[^a-z0-9_-]+/g, '-')
  if (!loopId || !TEMPLATE_ID_RE.test(loopId)) return null
  const mode = raw.mode === 'autonomy_l2' ? 'autonomy_l2' : 'report_only'
  return {
    loopId,
    name: cleanStr(raw.name, 80) || loopId,
    cron: cleanStr(raw.cron, 120) || null,
    mode,
    requireWorktree: raw.requireWorktree !== false,
    maxDispatchesPerRun: Number.isInteger(raw.maxDispatchesPerRun) && raw.maxDispatchesPerRun >= 1 && raw.maxDispatchesPerRun <= 5
      ? raw.maxDispatchesPerRun
      : 1,
    playbook: cleanStr(raw.playbook, 4000) || null,
  }
}

export const BUILTIN_DESK_TEMPLATES = Object.freeze([
  Object.freeze({
    id: 'repo-engineering',
    builtin: true,
    name: 'Repo Engineering',
    nameZh: '仓库研发总控',
    description: 'Dedicated engineering coordinator for 1-N code repositories with isolated git worktrees, verification gates, and shared worker notes.',
    descriptionZh: '面向 1 到 N 个代码仓库的专职研发总控，默认启用隔离 worktree、验证闭环与 Worker 共享笔记沉淀。',
    color: DESK_COLORS[0],
    scope: 'projects',
    autoWakePolicy: 'passive_plus_urgent',
    maxDispatchDepth: 1,
    focusPrompt: [
      'You are the dedicated Engineering Chief of Staff for the claimed repositories.',
      'Plan work into bounded, verifiable tasks, delegate implementation via cos_dispatch in isolated worktrees, and review evidence before marking ready.',
      'Capture architecture decisions and recurring gotchas into desk Wiki; surface ambiguous tradeoffs or permission escalations as typed Needs You items.',
    ].join('\n'),
    skillsHint: [],
    dispatchDefaults: normalizeDispatchDefaults({
      useWorktree: true,
      branchPrefix: 'cos',
      maxConcurrentWorkers: 4,
      executionTarget: 'local_worktree',
    }),
    defaultLoops: Object.freeze([]),
  }),
  Object.freeze({
    id: 'pr-gardening',
    builtin: true,
    name: 'PR & Quality Gardening',
    nameZh: 'PR 与代码质量巡检',
    description: 'Always-on repository gardener that monitors open PRs, CI failures, regressions, and turns recurring mistakes into lint or structural checks.',
    descriptionZh: '常驻型代码库巡检总控，持续跟踪开放 PR、CI 失败与回归问题，并将重复踩坑沉淀为规则或自动化检查。',
    color: DESK_COLORS[3],
    scope: 'projects',
    autoWakePolicy: 'passive_plus_urgent',
    maxDispatchDepth: 1,
    focusPrompt: [
      'You own ongoing repository hygiene, PR review triage, and CI health for the claimed repositories.',
      'When CI fails or a PR sits blocked, diagnose root cause via bounded worktree dispatches and propose structural fixes when the same issue repeats twice.',
      'Escalate merge approvals, breaking changes, or new external subscriptions through Needs You rather than acting silently.',
    ].join('\n'),
    skillsHint: [],
    dispatchDefaults: normalizeDispatchDefaults({
      useWorktree: true,
      branchPrefix: 'garden',
      maxConcurrentWorkers: 3,
      executionTarget: 'local_worktree',
    }),
    defaultLoops: Object.freeze([
      Object.freeze({
        loopId: 'pr-ci-watch',
        name: 'PR & CI Health Sweep',
        cron: '0 9 * * 1-5',
        mode: 'report_only',
        requireWorktree: true,
        maxDispatchesPerRun: 1,
        playbook: '# PR & CI Health Sweep\n\nCheck open pull requests, failing CI checks, and stale review threads. Report actionable blockers and propose fixes.',
      }),
    ]),
  }),
  Object.freeze({
    id: 'standalone-ops',
    builtin: true,
    name: 'Standalone Ops & Research',
    nameZh: '独立领域运营与调研',
    description: 'Non-code standalone desk for research, content ops, competitive tracking, or ongoing domain workflows with isolated Wiki memory.',
    descriptionZh: '零代码仓独立领域总控，适合内容运营、竞品跟踪、持续调研与决策简报，上下文与研发席位完全隔离。',
    color: DESK_COLORS[5],
    scope: 'standalone',
    autoWakePolicy: 'passive_only',
    maxDispatchDepth: 1,
    focusPrompt: [
      'You are a standalone domain Chief of Staff operating outside code repositories.',
      'Organize research briefs, recurring digests, and structured decision memos via cos_artifact, citing primary sources and dates in desk Wiki.',
      'Keep owner interruptions minimal by batching non-urgent updates into concise digests.',
    ].join('\n'),
    skillsHint: [],
    dispatchDefaults: normalizeDispatchDefaults({
      useWorktree: false,
      maxConcurrentWorkers: 3,
      executionTarget: 'local_direct',
    }),
    defaultLoops: Object.freeze([]),
  }),
  Object.freeze({
    id: 'global-fallback',
    builtin: true,
    name: 'Global Triage Coordinator',
    nameZh: '全局统筹兜底总控',
    description: 'Cross-project fallback desk handling unclaimed projects, cross-desk routing, and executive triage.',
    descriptionZh: '承接未认领项目、跨席位协调与高层分诊的全局兜底总控席位。',
    color: DESK_COLORS[1],
    scope: 'all',
    autoWakePolicy: 'passive_plus_urgent',
    maxDispatchDepth: 1,
    focusPrompt: [
      'You are the global fallback Chief of Staff handling unclaimed projects and cross-desk coordination.',
      'Route domain-specific work to specialist desks via cos_desk_send, and propose creating a dedicated desk via cos_propose_desk when a domain grows recurring.',
    ].join('\n'),
    skillsHint: [],
    dispatchDefaults: normalizeDispatchDefaults({
      useWorktree: true,
      maxConcurrentWorkers: 4,
      executionTarget: 'local_worktree',
    }),
    defaultLoops: Object.freeze([]),
  }),
])

export function normalizeDeskTemplate(raw, { builtin = false } = {}) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const id = cleanStr(raw.id, 48).toLowerCase()
  if (!id || !TEMPLATE_ID_RE.test(id)) return null
  const name = cleanStr(raw.name, 80) || id
  const nameZh = cleanStr(raw.nameZh, 80) || name
  const description = cleanStr(raw.description, 400)
  const descriptionZh = cleanStr(raw.descriptionZh, 400) || description
  const scope = DESK_SCOPES.includes(raw.scope) ? raw.scope : 'projects'
  const autoWakePolicy = AUTO_WAKE_POLICIES.includes(raw.autoWakePolicy)
    ? raw.autoWakePolicy
    : 'passive_plus_urgent'
  const color = typeof raw.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(raw.color.trim())
    ? raw.color.trim()
    : DESK_COLORS[0]
  const maxDispatchDepth = Number.isInteger(raw.maxDispatchDepth) && raw.maxDispatchDepth >= 1 && raw.maxDispatchDepth <= 4
    ? raw.maxDispatchDepth
    : 1
  const defaultLoops = Array.isArray(raw.defaultLoops)
    ? raw.defaultLoops.map(normalizeTemplateLoop).filter(Boolean).slice(0, 6)
    : []
  return {
    id,
    builtin: Boolean(builtin),
    name,
    nameZh,
    description,
    descriptionZh,
    color,
    scope,
    autoWakePolicy,
    maxDispatchDepth,
    focusPrompt: cleanStr(raw.focusPrompt, 4000),
    skillsHint: cleanStringList(raw.skillsHint, 16, 64),
    dispatchDefaults: normalizeDispatchDefaults(raw.dispatchDefaults),
    defaultLoops,
    ...(cleanStr(raw.sourceDeskId, 48) ? { sourceDeskId: cleanStr(raw.sourceDeskId, 48) } : {}),
    createdAt: Number.isInteger(raw.createdAt) ? raw.createdAt : Date.now(),
    updatedAt: Number.isInteger(raw.updatedAt) ? raw.updatedAt : Date.now(),
  }
}

export function listDeskTemplates(customTemplates = []) {
  const builtinIds = new Set(BUILTIN_DESK_TEMPLATES.map(t => t.id))
  const custom = []
  const seen = new Set()
  for (const item of Array.isArray(customTemplates) ? customTemplates : []) {
    const norm = normalizeDeskTemplate(item, { builtin: false })
    if (!norm || builtinIds.has(norm.id) || seen.has(norm.id)) continue
    seen.add(norm.id)
    custom.push(norm)
    if (custom.length >= MAX_CUSTOM_TEMPLATES) break
  }
  return [...BUILTIN_DESK_TEMPLATES, ...custom]
}

export function findDeskTemplate(templateId, customTemplates = []) {
  const cleanId = cleanStr(templateId, 48).toLowerCase()
  if (!cleanId) return null
  return listDeskTemplates(customTemplates).find(t => t.id === cleanId) ?? null
}

export function buildDeskInputFromTemplate(template, overrides = {}) {
  if (!template) return { ...overrides }
  const ov = overrides && typeof overrides === 'object' ? overrides : {}
  const mergedDefaults = {
    ...template.dispatchDefaults,
    ...(ov.dispatchDefaults && typeof ov.dispatchDefaults === 'object' ? ov.dispatchDefaults : null),
  }
  return {
    name: cleanStr(ov.name, 80) || template.name,
    color: cleanStr(ov.color, 24) || template.color,
    scope: DESK_SCOPES.includes(ov.scope) ? ov.scope : template.scope,
    autoWakePolicy: AUTO_WAKE_POLICIES.includes(ov.autoWakePolicy)
      ? ov.autoWakePolicy
      : template.autoWakePolicy,
    maxDispatchDepth: Number.isInteger(ov.maxDispatchDepth) ? ov.maxDispatchDepth : template.maxDispatchDepth,
    focusPrompt: typeof ov.focusPrompt === 'string' && ov.focusPrompt.trim()
      ? ov.focusPrompt
      : template.focusPrompt,
    skillsHint: Array.isArray(ov.skillsHint) ? ov.skillsHint : [...(template.skillsHint ?? [])],
    dispatchDefaults: mergedDefaults,
    ...(Array.isArray(ov.projectIds) ? { projectIds: ov.projectIds } : {}),
    ...(ov.defaultProjectId ? { defaultProjectId: ov.defaultProjectId } : {}),
    ...(ov.cwd ? { cwd: ov.cwd } : {}),
    ...(ov.id ? { id: ov.id } : {}),
    ...(ov.roleId ? { roleId: ov.roleId } : {}),
    ...(ov.modelSelection ? { modelSelection: ov.modelSelection } : {}),
    ...(ov.defaultWorkerModelSelection ? { defaultWorkerModelSelection: ov.defaultWorkerModelSelection } : {}),
    ...(ov.fastWorkerModelSelection ? { fastWorkerModelSelection: ov.fastWorkerModelSelection } : {}),
    ...(ov.decisionModelSelection ? { decisionModelSelection: ov.decisionModelSelection } : {}),
    templateId: template.id,
  }
}

export function exportDeskToTemplate(desk, { id, name, description, loops = [] } = {}) {
  if (!desk || typeof desk !== 'object') return null
  const baseSlug = cleanStr(id || name || desk.id, 48)
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 44)
  const finalId = baseSlug && TEMPLATE_ID_RE.test(baseSlug) ? baseSlug : `tpl-${Date.now().toString(36)}`
  const now = Date.now()
  const exportedLoops = Array.isArray(loops)
    ? loops.map(l => normalizeTemplateLoop({
      loopId: l.loopId ?? l.id,
      name: l.name,
      cron: l.cron,
      mode: l.mode,
      requireWorktree: l.requireWorktree,
      maxDispatchesPerRun: l.maxDispatchesPerRun,
      playbook: l.playbook,
    })).filter(Boolean).slice(0, 6)
    : []
  return normalizeDeskTemplate({
    id: finalId,
    name: cleanStr(name, 80) || `${desk.name} Template`,
    nameZh: cleanStr(name, 80) || `${desk.name} 模板`,
    description: cleanStr(description, 400) || `Exported from desk "${desk.name}" (${desk.scope}).`,
    descriptionZh: cleanStr(description, 400) || `导出自席位「${desk.name}」（${desk.scope}）。`,
    color: desk.color,
    scope: desk.scope,
    autoWakePolicy: desk.autoWakePolicy,
    maxDispatchDepth: desk.maxDispatchDepth,
    focusPrompt: desk.focusPrompt,
    skillsHint: desk.skillsHint,
    dispatchDefaults: desk.dispatchDefaults,
    defaultLoops: exportedLoops,
    sourceDeskId: desk.id,
    createdAt: now,
    updatedAt: now,
  }, { builtin: false })
}
